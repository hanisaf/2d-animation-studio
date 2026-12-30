import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:material_ui/material_ui.dart';

import '../core/sheet.dart';
import '../core/table.dart';
import '../core/theme.dart';
import '../models/chess.dart';

const _color = Color(0xFFF3C679);
const _pieceNames = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
String _art(int piece) => '${piece > 0 ? 'w' : 'b'}${'.pnbrqk'[piece.abs()]}';

class ChessGame extends StatefulWidget {
  const ChessGame({super.key});

  @override
  State<ChessGame> createState() => _ChessGameState();
}

class _ChessGameState extends State<ChessGame> {
  Chess _chess = Chess();
  final List<(ChessMove, String)> _played = [];
  final _history = ScrollController();
  bool _solo = true, _flipped = false;
  String _level = 'Advanced', _outcome = '';
  int? _selected;
  List<ChessMove> _targets = const [];
  int _search = 0;
  Timer? _reply;

  bool get _thinking => _solo && _chess.turn == -1 && _outcome.isEmpty;

  @override
  void dispose() {
    _reply?.cancel();
    _search++;
    _history.dispose();
    super.dispose();
  }

  void _sync() {
    _selected = null;
    _targets = const [];
    _outcome = _chess.result;
    _reply?.cancel();
    final search = ++_search;
    if (_thinking) _reply = Timer(const Duration(milliseconds: 250), () => _think(search));
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_history.hasClients) _history.jumpTo(_history.position.maxScrollExtent);
    });
  }

  Future<void> _think(int search) async {
    final played = [
      for (final (m, _) in _played) [m.from, m.to, m.promotion],
    ];
    // The web has no isolates, so keep its searches short enough not to freeze the page.
    final reply = await compute(professorReply, (played, _level, kIsWeb ? 300 : null));
    if (!mounted || search != _search || reply == null) return;
    final [from, to, promotion] = reply;
    _commit(_chess.moves(from).firstWhere((m) => m.to == to && m.promotion == promotion));
  }

  void _commit(ChessMove move) => setState(() {
    _played.add((move, _chess.san(move)));
    _chess.push(move);
    _sync();
  });

  Future<void> _tap(int square) async {
    if (_outcome.isNotEmpty || _thinking) return;
    final options = _targets.where((m) => m.to == square).toList();
    if (options.isEmpty) {
      return setState(() {
        final own = _chess.board[square] * _chess.turn > 0 && _selected != square;
        _selected = own ? square : null;
        _targets = own ? _chess.moves(square) : const [];
      });
    }
    var move = options.first;
    if (options.length > 1) {
      final search = _search;
      final choice = await showDialog<ChessMove>(
        context: context,
        builder: (context) => AlertDialog(
          title: Text('Promote your pawn', style: display.copyWith(fontSize: 24)),
          content: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              for (final m in options.reversed)
                Semantics(
                  button: true,
                  label: _pieceNames[m.promotion],
                  child: InkWell(
                    onTap: () => Navigator.pop(context, m),
                    child: SizedBox.square(dimension: 62, child: Sprite('chess', _art(m.promotion * _chess.turn))),
                  ),
                ),
            ],
          ),
        ),
      );
      if (choice == null || search != _search) return;
      move = choice;
    }
    _commit(move);
  }

  void _undo() => setState(() {
    void takeBack() {
      _chess.pop();
      _played.removeLast();
    }

    takeBack();
    // Against the professor, take back both the reply and the move before it.
    if (_solo && _chess.turn == -1) takeBack();
    _sync();
  });

  Future<bool> _mayReset() async => _played.isEmpty || _outcome.isNotEmpty || await confirm(context, 'Start a new game and clear the move history?', 'New game');

  void _reset() {
    _chess = Chess();
    _played.clear();
    _sync();
  }

  Widget _square(int index) {
    final row = index ~/ 8, column = index % 8;
    final square = _flipped ? (7 - row) * 16 + 7 - column : row * 16 + column;
    final piece = _chess.board[square], last = _played.lastOrNull?.$1;
    final target = _targets.any((m) => m.to == square), dark = (row + column).isOdd;
    final checked = piece == king * _chess.turn && _chess.isCheck;
    final name = squareName(square), labels = TextStyle(fontSize: 10, height: 1, fontWeight: FontWeight.w800, color: dark ? const Color(0xFFF0D9B5) : const Color(0xFF7A4F3A));
    return Semantics(
      button: true,
      selected: _selected == square,
      label: '$name${piece != 0 ? ', ${piece > 0 ? 'White' : 'Black'} ${_pieceNames[piece.abs()]}' : ''}${checked ? ', in check' : ''}${target ? ', legal move' : ''}',
      excludeSemantics: true,
      child: GestureDetector(
        key: ValueKey(name),
        behavior: HitTestBehavior.opaque,
        onTap: () => _tap(square),
        child: ColoredBox(
          color: checked
              ? const Color(0xFFE2574C)
              : _selected == square
              ? const Color(0xFFF2C94C)
              : last?.from == square || last?.to == square
              ? (dark ? const Color(0xFFB08A3E) : const Color(0xFFE9CF7E))
              : dark
              ? const Color(0xFF9A6446)
              : const Color(0xFFF0D9B5),
          child: Stack(
            fit: StackFit.expand,
            children: [
              if (column == 0) Positioned(left: 2, top: 2, child: Text(name[1], style: labels)),
              if (row == 7) Positioned(right: 2, bottom: 2, child: Text(name[0], style: labels)),
              if (piece != 0) Padding(padding: const EdgeInsets.all(2), child: Sprite('chess', _art(piece))),
              if (target)
                Center(
                  child: FractionallySizedBox(
                    widthFactor: piece != 0 ? .92 : .32,
                    heightFactor: piece != 0 ? .92 : .32,
                    child: DecoratedBox(
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: piece != 0 ? null : const Color(0xAA2D5B52),
                        border: piece != 0 ? Border.all(color: const Color(0xDD2D5B52), width: 4) : null,
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final side = _chess.turn == 1 ? 'White' : 'Black';
    final toMove = _thinking
        ? 'Professor Safadi is thinking…'
        : _solo
        ? 'Your move'
        : '$side to move';
    final status = _outcome.isNotEmpty
        ? _outcome
        : _chess.isCheck
        ? 'Check · $toMove'
        : toMove;
    return TablePage(
      title: 'Chess Club',
      color: _color,
      boardAspect: 1,
      actions: [IconButton(tooltip: 'Flip board', onPressed: () => setState(() => _flipped = !_flipped), icon: const Icon(Icons.swap_vert))],
      board: DecoratedBox(
        decoration: BoxDecoration(
          border: Border.all(color: const Color(0xFF5B3527), width: 4),
          borderRadius: BorderRadius.circular(6),
        ),
        child: Padding(
          padding: const EdgeInsets.all(4),
          child: Column(
            children: [
              for (var row = 0; row < 8; row++)
                Expanded(
                  child: Row(children: [for (var column = 0; column < 8; column++) Expanded(child: _square(row * 8 + column))]),
                ),
            ],
          ),
        ),
      ),
      panel: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              if (_solo) Bust('portraits', 'table/safadi/${_thinking ? 1 : 0}'),
              if (_solo) const SizedBox(width: 12),
              Expanded(
                child: Semantics(
                  liveRegion: true,
                  child: Text(status, style: display.copyWith(fontSize: 20, color: _outcome.isNotEmpty ? Palette.gold : Palette.paper)),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: FilledButton(
                  onPressed: () async {
                    if (await _mayReset() && mounted) setState(_reset);
                  },
                  child: const Text('New game'),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: OutlinedButton(onPressed: _played.isEmpty ? null : _undo, child: const Text('Undo')),
              ),
            ],
          ),
          if (_played.isNotEmpty) ...[
            const SizedBox(height: 14),
            SizedBox(
              height: 30,
              child: ListView(
                controller: _history,
                scrollDirection: Axis.horizontal,
                children: [
                  for (final (i, (_, san)) in _played.indexed)
                    Padding(
                      padding: EdgeInsets.only(right: i.isOdd ? 16 : 7),
                      child: Text(
                        i.isEven ? '${i ~/ 2 + 1}. $san' : san,
                        style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: i == _played.length - 1 ? _color : Palette.mist),
                      ),
                    ),
                ],
              ),
            ),
          ],
          const SizedBox(height: 14),
          Choices(
            label: 'Opponent',
            options: const {true: 'Professor Safadi', false: 'Two players'},
            value: _solo,
            onChanged: (solo) async {
              if (solo != _solo && await _mayReset() && mounted) {
                setState(() {
                  _solo = solo;
                  _flipped = false;
                  _reset();
                });
              }
            },
          ),
          if (_solo) ...[
            const SizedBox(height: 14),
            Choices(label: 'Difficulty', options: {for (final level in chessLevels.keys) level: level}, value: _level, onChanged: (level) => setState(() => _level = level)),
          ],
        ],
      ),
    );
  }
}
