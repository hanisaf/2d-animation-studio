// Chess rules and Professor Safadi's engine. The search and evaluation are ported from
// games/chess/model.js; the rules replace the chess.js library it relied on.
import 'dart:math';

const _letters = '.pnbrqk';
const pawn = 1, knight = 2, bishop = 3, rook = 4, queen = 5, king = 6;
const startFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

/// Squares use a 0x88 board: a8 is 0, h1 is 119.
String squareName(int s) => '${'abcdefgh'[s & 7]}${8 - (s >> 4)}';
int squareIndex(String name) => (8 - int.parse(name[1])) * 16 + 'abcdefgh'.indexOf(name[0]);

class ChessMove {
  const ChessMove(this.from, this.to, this.piece, this.captured, this.promotion, this.flag);
  final int from, to;

  /// Unsigned piece types; 0 means none.
  final int piece, captured, promotion;

  /// 0 normal, 1 double push, 2 en passant, 3 castling.
  final int flag;

  bool same(ChessMove other) => from == other.from && to == other.to && promotion == other.promotion;
}

class _Undo {
  _Undo(this.move, this.castling, this.ep, this.halfmoves, this.h1, this.h2);
  final ChessMove move;
  final int castling, ep, halfmoves, h1, h2;
}

// Two 32-bit Zobrist hashes, so the arithmetic is also exact on the web.
final _zobrist = () {
  final r = Random(20260719);
  int word() => (r.nextInt(1 << 16) << 16 | r.nextInt(1 << 16)) & 0xFFFFFFFF;
  return ([for (var i = 0; i < 13 * 128; i++) (word(), word())], [for (var i = 0; i < 16; i++) (word(), word())], [for (var i = 0; i < 128; i++) (word(), word())], (word(), word()));
}();

class Chess {
  Chess([String fen = startFen]) {
    load(fen);
  }

  /// Positive pieces are White, negative are Black.
  final List<int> board = List.filled(128, 0);
  final List<_Undo> _history = [];
  final Map<int, int> _counts = {};
  int turn = 1, _castling = 0, _ep = -1, _halfmoves = 0, _h1 = 0, _h2 = 0;
  final List<int> _kings = [-1, -1];

  int get key => _h1 * 0x100000 + (_h2 & 0xFFFFF);
  int _kingOf(int side) => _kings[side == 1 ? 0 : 1];

  void load(String fen) {
    final parts = fen.split(' ');
    board.fillRange(0, 128, 0);
    _history.clear();
    _counts.clear();
    var s = 0;
    for (final c in parts[0].split('')) {
      if (c == '/') {
        s = (s & 0x70) + 16;
        continue;
      }
      final digit = int.tryParse(c);
      if (digit != null) {
        s += digit;
        continue;
      }
      final type = _letters.indexOf(c.toLowerCase()), side = c == c.toUpperCase() ? 1 : -1;
      if (type == king) _kings[side == 1 ? 0 : 1] = s;
      board[s++] = type * side;
    }
    turn = parts[1] == 'w' ? 1 : -1;
    _castling = 0;
    for (var i = 0; i < 4; i++) {
      if (parts[2].contains('KQkq'[i])) _castling |= 1 << i;
    }
    _ep = parts[3] == '-' ? -1 : _usableEp(squareIndex(parts[3]), turn);
    _halfmoves = parts.length > 4 ? int.parse(parts[4]) : 0;
    _h1 = 0;
    _h2 = 0;
    for (var i = 0; i < 128; i++) {
      if (board[i] != 0) _hashPiece(board[i], i);
    }
    _hash(_zobrist.$2[_castling]);
    if (_ep >= 0) _hash(_zobrist.$3[_ep]);
    if (turn == -1) _hash(_zobrist.$4);
    _counts[key] = 1;
  }

  void _hash((int, int) z) {
    _h1 ^= z.$1;
    _h2 ^= z.$2;
  }

  void _hashPiece(int piece, int square) => _hash(_zobrist.$1[(piece + 6) * 128 + square]);

  /// En passant only matters when an enemy pawn stands ready to use it.
  int _usableEp(int target, int capturer) {
    for (final d in const [-1, 1]) {
      final s = target + capturer * 16 + d;
      if (s & 0x88 == 0 && board[s] == pawn * capturer) return target;
    }
    return -1;
  }

  static const _knightSteps = [-33, -31, -18, -14, 14, 18, 31, 33];
  static const _diagonals = [-17, -15, 15, 17];
  static const _straights = [-16, -1, 1, 16];
  static const _allSteps = [-17, -16, -15, -1, 1, 15, 16, 17];

  bool attacked(int square, int by) {
    for (final d in const [-1, 1]) {
      final s = square + by * 16 + d;
      if (s & 0x88 == 0 && board[s] == pawn * by) return true;
    }
    for (final step in _knightSteps) {
      final s = square + step;
      if (s & 0x88 == 0 && board[s] == knight * by) return true;
    }
    for (final step in _allSteps) {
      var s = square + step;
      if (s & 0x88 == 0 && board[s] == king * by) return true;
      final straight = step == 1 || step == -1 || step == 16 || step == -16;
      for (; s & 0x88 == 0; s += step) {
        final piece = board[s];
        if (piece == 0) continue;
        if (piece == queen * by || piece == (straight ? rook : bishop) * by) return true;
        break;
      }
    }
    return false;
  }

  bool get isCheck => attacked(_kingOf(turn), -turn);

  List<ChessMove> _pseudoMoves() {
    final moves = <ChessMove>[];
    void add(int from, int to, int type, int captured, [int flag = 0]) {
      if (type == pawn && (to >> 4 == 0 || to >> 4 == 7)) {
        for (final promotion in const [knight, bishop, rook, queen]) {
          moves.add(ChessMove(from, to, type, captured, promotion, flag));
        }
      } else {
        moves.add(ChessMove(from, to, type, captured, 0, flag));
      }
    }

    for (var from = 0; from < 120; from++) {
      if (from & 8 != 0) continue;
      final piece = board[from] * turn;
      if (piece <= 0) continue;
      if (piece == pawn) {
        final one = from - turn * 16;
        if (one & 0x88 == 0 && board[one] == 0) {
          add(from, one, pawn, 0);
          final two = one - turn * 16;
          if (from >> 4 == (turn == 1 ? 6 : 1) && board[two] == 0) add(from, two, pawn, 0, 1);
        }
        for (final d in const [-1, 1]) {
          final to = one + d;
          if (to & 0x88 != 0) continue;
          if (board[to] * turn < 0) {
            add(from, to, pawn, -board[to] * turn);
          } else if (to == _ep) {
            add(from, to, pawn, pawn, 2);
          }
        }
        continue;
      }
      final steps = switch (piece) {
        knight => _knightSteps,
        bishop => _diagonals,
        rook => _straights,
        _ => _allSteps,
      };
      for (final step in steps) {
        for (var to = from + step; to & 0x88 == 0; to += step) {
          final target = board[to] * turn;
          if (target > 0) break;
          add(from, to, piece, -target);
          if (target < 0 || piece == knight || piece == king) break;
        }
      }
    }
    // Castling: the king may not start on, cross or land on an attacked square.
    final home = turn == 1 ? 116 : 4, shift = turn == 1 ? 0 : 2;
    if (_castling >> shift & 3 != 0 && !attacked(home, -turn)) {
      if (_castling & (1 << shift) != 0 && board[home + 1] == 0 && board[home + 2] == 0 && !attacked(home + 1, -turn) && !attacked(home + 2, -turn)) {
        moves.add(ChessMove(home, home + 2, king, 0, 0, 3));
      }
      if (_castling & (2 << shift) != 0 && board[home - 1] == 0 && board[home - 2] == 0 && board[home - 3] == 0 && !attacked(home - 1, -turn) && !attacked(home - 2, -turn)) {
        moves.add(ChessMove(home, home - 2, king, 0, 0, 3));
      }
    }
    return moves;
  }

  List<ChessMove> moves([int? from]) {
    final legal = <ChessMove>[];
    for (final m in _pseudoMoves()) {
      if (from != null && m.from != from) continue;
      _make(m);
      if (!attacked(_kingOf(-turn), turn)) legal.add(m);
      _unmake();
    }
    return legal;
  }

  static int _rightsLost(int square) => switch (square) {
    116 => 3,
    119 => 1,
    112 => 2,
    4 => 12,
    7 => 4,
    0 => 8,
    _ => 0,
  };

  void _place(int square, int piece) {
    if (board[square] != 0) _hashPiece(board[square], square);
    board[square] = piece;
    if (piece != 0) _hashPiece(piece, square);
  }

  void _make(ChessMove m) {
    _history.add(_Undo(m, _castling, _ep, _halfmoves, _h1, _h2));
    _place(m.from, 0);
    _place(m.to, (m.promotion != 0 ? m.promotion : m.piece) * turn);
    if (m.flag == 2) _place(m.to + turn * 16, 0);
    if (m.flag == 3) {
      final kingside = m.to > m.from;
      _place(kingside ? m.to + 1 : m.to - 2, 0);
      _place(kingside ? m.to - 1 : m.to + 1, rook * turn);
    }
    if (m.piece == king) _kings[turn == 1 ? 0 : 1] = m.to;
    _hash(_zobrist.$2[_castling]);
    _castling &= ~(_rightsLost(m.from) | _rightsLost(m.to)) & 15;
    _hash(_zobrist.$2[_castling]);
    if (_ep >= 0) _hash(_zobrist.$3[_ep]);
    _ep = m.flag == 1 ? _usableEp(m.from - turn * 16, -turn) : -1;
    if (_ep >= 0) _hash(_zobrist.$3[_ep]);
    _halfmoves = m.piece == pawn || m.captured != 0 ? 0 : _halfmoves + 1;
    turn = -turn;
    _hash(_zobrist.$4);
  }

  void _unmake() {
    final u = _history.removeLast(), m = u.move;
    turn = -turn;
    board[m.from] = m.piece * turn;
    board[m.to] = m.flag == 2 ? 0 : -m.captured * turn;
    if (m.flag == 2) board[m.to + turn * 16] = -pawn * turn;
    if (m.flag == 3) {
      final kingside = m.to > m.from;
      board[kingside ? m.to - 1 : m.to + 1] = 0;
      board[kingside ? m.to + 1 : m.to - 2] = rook * turn;
    }
    if (m.piece == king) _kings[turn == 1 ? 0 : 1] = m.from;
    _castling = u.castling;
    _ep = u.ep;
    _halfmoves = u.halfmoves;
    _h1 = u.h1;
    _h2 = u.h2;
  }

  void push(ChessMove m) {
    _make(m);
    _counts[key] = (_counts[key] ?? 0) + 1;
  }

  void pop() {
    final k = key, count = _counts[k]!;
    if (count == 1) {
      _counts.remove(k);
    } else {
      _counts[k] = count - 1;
    }
    _unmake();
  }

  /// Standard algebraic notation for a legal move in the current position.
  String san(ChessMove m) {
    var text = '';
    if (m.flag == 3) {
      text = m.to > m.from ? 'O-O' : 'O-O-O';
    } else {
      if (m.piece == pawn) {
        if (m.captured != 0) text = squareName(m.from)[0];
      } else {
        text = _letters[m.piece].toUpperCase();
        final rivals = moves().where((o) => o.piece == m.piece && o.to == m.to && o.from != m.from).toList();
        if (rivals.isNotEmpty) {
          final name = squareName(m.from);
          if (!rivals.any((o) => o.from & 7 == m.from & 7)) {
            text += name[0];
          } else if (!rivals.any((o) => o.from >> 4 == m.from >> 4)) {
            text += name[1];
          } else {
            text += name;
          }
        }
      }
      if (m.captured != 0) text += 'x';
      text += squareName(m.to);
      if (m.promotion != 0) text += '=${_letters[m.promotion].toUpperCase()}';
    }
    _make(m);
    if (isCheck) text += moves().isEmpty ? '#' : '+';
    _unmake();
    return text;
  }

  bool get isThreefoldRepetition => (_counts[key] ?? 0) >= 3;
  bool get isDrawByFiftyMoves => _halfmoves >= 100;

  bool get isInsufficientMaterial {
    var knights = 0, bishops = 0;
    final colors = <int>{};
    for (var i = 0; i < 120; i++) {
      if (i & 8 != 0) continue;
      switch (board[i].abs()) {
        case 0 || king:
          break;
        case knight:
          knights++;
        case bishop:
          bishops++;
          colors.add(((i >> 4) + (i & 7)) & 1);
        default:
          return false;
      }
    }
    return knights + bishops <= 1 || (knights == 0 && colors.length == 1);
  }

  /// A finished game's result, or an empty string while play continues.
  String get result {
    if (moves().isEmpty) return isCheck ? 'Checkmate · ${turn == 1 ? 'Black' : 'White'} wins' : 'Draw · Stalemate';
    if (isInsufficientMaterial) return 'Draw · Insufficient material';
    if (isThreefoldRepetition) return 'Draw · Threefold repetition';
    if (isDrawByFiftyMoves) return 'Draw · Fifty-move rule';
    return '';
  }
}

const _value = [0, 100, 320, 335, 500, 900, 0];

/// Search depth and time budget in milliseconds.
const chessLevels = <String, (int, int)>{'Beginner': (2, 200), 'Intermediate': (3, 500), 'Advanced': (5, 1500), 'Expert': (8, 3000)};

int evaluate(Chess position) {
  final board = position.board;
  double score = 0, material = 0, safety = 0;
  for (var i = 0; i < 120; i++) {
    if (i & 8 != 0) continue;
    final piece = board[i];
    if (piece == 0) continue;
    final sign = piece.sign, type = piece.abs(), rank = i >> 4, file = i & 7;
    final center = 7 - (file - 3.5).abs() - (rank - 3.5).abs();
    final advance = sign > 0 ? 6 - rank : rank - 1;
    double value = _value[type].toDouble();
    if (type == pawn) {
      value += advance * 5 + center * 3;
      var passed = true;
      for (var j = i - sign * 16; j & 0x88 == 0; j -= sign * 16) {
        for (var k = j - 1; k <= j + 1; k++) {
          if (k & 0x88 == 0 && board[k] == -pawn * sign) passed = false;
        }
      }
      if (passed) value += 12 + advance * advance * 4;
    } else if (type == king) {
      final sheltered = advance == -1 && (file <= 2 || file >= 6);
      safety += sign * (sheltered ? 38 : -center * 8);
      for (var j = i - sign * 16 - 1; j <= i - sign * 16 + 1; j++) {
        if (j & 0x88 == 0 && board[j] == pawn * sign) safety += sign * 12;
      }
    } else {
      material += value;
      if (type == knight || type == bishop) value += center * 9;
      // Count accessible squares for sliding pieces without generating another turn.
      final rays = type == bishop
          ? Chess._diagonals
          : type == rook
          ? Chess._straights
          : const <int>[];
      for (final step in rays) {
        for (var j = i + step; j & 0x88 == 0 && board[j] == 0; j += step) {
          value += 3;
        }
      }
    }
    score += sign * value;
  }
  score += (safety * min(1, material / 4000)).round();
  return (score * position.turn).round();
}

class _Timeout implements Exception {}

/// The professor's reply, or null when the game is over.
ChessMove? professorMove(Chess position, String level, {int? budget}) {
  if (position.result.isNotEmpty) return null;
  final (limit, milliseconds) = chessLevels[level]!;
  final clock = Stopwatch()..start();
  final deadline = budget ?? milliseconds;
  const mate = 100000;
  // Cache moves only. Scores can depend on the path through repeated positions.
  final preferred = <int, ChessMove>{};
  var best = position.moves().first;
  var nodes = 0;
  final beginner = level == 'Beginner';

  int search(int depth, int alpha, int beta, int ply) {
    if (nodes++ & 63 == 0 && clock.elapsedMilliseconds >= deadline) throw _Timeout();
    final checked = position.isCheck;
    var moves = position.moves();
    if (moves.isEmpty) return checked ? ply - mate : 0;
    if (position.isThreefoldRepetition || position.isDrawByFiftyMoves || position.isInsufficientMaterial) return 0;
    // Resolve exchanges beyond the horizon. In check, search every evasion.
    var score = -mate * 10;
    if (depth <= 0 && (!checked || depth <= -10)) {
      score = evaluate(position);
      if (beginner || depth <= -8 || score >= beta) return score;
      alpha = max(alpha, score);
      moves = moves.where((m) => m.captured != 0 || m.promotion != 0).toList();
    }
    final key = position.key, hint = preferred[key];
    int order(ChessMove m) {
      if (hint != null && hint.same(m)) return mate;
      return (m.captured != 0 ? 10 * _value[m.captured] - _value[m.piece] : 0) + (m.promotion != 0 ? _value[m.promotion] : 0);
    }

    final ranked = [for (final m in moves) (order(m), m)]..sort((a, b) => b.$1 - a.$1);
    ChessMove? winner;
    for (final (_, m) in ranked) {
      position.push(m);
      int value;
      try {
        value = -search(depth - 1, -beta, -alpha, ply + 1);
      } finally {
        position.pop();
      }
      if (value > score) {
        score = value;
        winner = m;
      }
      alpha = max(alpha, score);
      if (alpha >= beta) break;
    }
    if (winner != null && depth > 0) preferred[key] = winner;
    return score;
  }

  try {
    for (var depth = 1; depth <= limit; depth++) {
      final score = search(depth, -mate * 10, mate * 10, 0);
      best = preferred[position.key] ?? best;
      if (score.abs() >= mate - 100) break;
    }
  } on _Timeout {
    // Keep the move from the last fully completed iteration.
  }
  return best;
}

/// Isolate entry point: replays [from, to, promotion] triples, then searches.
List<int>? professorReply((List<List<int>>, String, int?) request) {
  final (played, level, budget) = request;
  final position = Chess();
  for (final [from, to, promotion] in played) {
    position.push(position.moves(from).firstWhere((m) => m.to == to && m.promotion == promotion));
  }
  final reply = professorMove(position, level, budget: budget);
  return reply == null ? null : [reply.from, reply.to, reply.promotion];
}
