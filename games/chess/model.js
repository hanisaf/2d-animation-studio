import { Chess } from 'chess.js';

export const colorNames = { w: 'White', b: 'Black' };

export function newPosition(fen) {
  return new Chess(fen);
}

export function result(position) {
  if (position.isCheckmate()) return `Checkmate · ${colorNames[position.turn() === 'w' ? 'b' : 'w']} wins`;
  if (position.isStalemate()) return 'Draw · Stalemate';
  if (position.isInsufficientMaterial()) return 'Draw · Insufficient material';
  if (position.isThreefoldRepetition()) return 'Draw · Threefold repetition';
  if (position.isDrawByFiftyMoves()) return 'Draw · Fifty-move rule';
  return '';
}

const pieceValue = { p: 100, n: 320, b: 335, r: 500, q: 900, k: 0 };

const levels = {
  beginner: [2, 200],
  intermediate: [3, 500],
  advanced: [5, 1500],
  expert: [8, 3000],
};

// chess.js 1.4 uses 0x88 squares. Search its raw legal moves to avoid
// constructing SAN and before/after FEN strings for every candidate.
function evaluate(position) {
  const board = position._board;
  let score = 0;
  let material = 0;
  let safety = 0;
  for (let i = 0; i < 120; i++) {
    if (i & 8) continue;
    const piece = board[i];
    if (!piece) continue;
    const sign = piece.color === 'w' ? 1 : -1;
    const rank = i >> 4;
    const file = i & 7;
    const center = 7 - Math.abs(file - 3.5) - Math.abs(rank - 3.5);
    const advance = sign > 0 ? 6 - rank : rank - 1;
    let value = pieceValue[piece.type];
    if (piece.type === 'p') {
      value += advance * 5 + center * 3;
      let passed = true;
      for (let j = i - sign * 16; !(j & 0x88); j -= sign * 16) {
        for (let k = j - 1; k <= j + 1; k++) {
          if (board[k]?.type === 'p' && board[k].color !== piece.color) passed = false;
        }
      }
      if (passed) value += 12 + advance ** 2 * 4;
    } else if (piece.type === 'k') {
      const sheltered = advance === -1 && (file <= 2 || file >= 6);
      safety += sign * (sheltered ? 38 : -center * 8);
      for (let j = i - sign * 16 - 1; j <= i - sign * 16 + 1; j++) {
        if (board[j]?.type === 'p' && board[j].color === piece.color) safety += sign * 12;
      }
    } else {
      material += value;
      if (piece.type === 'n' || piece.type === 'b') value += center * 9;
      // Count accessible squares for sliding pieces without generating another turn.
      const rays = piece.type === 'b' ? [15,17,-15,-17] : piece.type === 'r' ? [1,-1,16,-16] : [];
      for (const step of rays) {
        for (let j = i + step; !(j & 0x88) && !board[j]; j += step) value += 3;
      }
    }
    score += sign * value;
  }
  score += Math.round(safety * Math.min(1, material / 4000));
  return position.turn() === 'w' ? score : -score;
}

function priority(move) {
  const capture = move.captured ? 10 * pieceValue[move.captured] - pieceValue[move.piece] : 0;
  return capture + (move.promotion ? pieceValue[move.promotion] : 0);
}

export function professorMove(position, level = 'advanced', budget) {
  if (position.isGameOver()) return null;
  const [limit, milliseconds] = levels[level];
  const deadline = performance.now() + (budget ?? milliseconds);
  const timeout = Symbol();
  const mate = 100000;
  // Cache moves only. Scores can depend on the path through repeated positions.
  const preferred = new Map();
  let best = position._moves()[0];
  let nodes = 0;

  function search(depth, alpha, beta, ply) {
    if ((nodes++ & 63) === 0 && performance.now() >= deadline) throw timeout;
    const checked = position.isCheck();
    let moves = position._moves();
    if (!moves.length) return checked ? ply - mate : 0;
    if (position.isThreefoldRepetition() || position.isDrawByFiftyMoves() ||
        position.isInsufficientMaterial()) return 0;

    // Resolve exchanges beyond the horizon. In check, search every evasion.
    let score = -Infinity;
    if (depth <= 0 && (!checked || depth <= -10)) {
      score = evaluate(position);
      if (level === 'beginner' || depth <= -8 || score >= beta) return score;
      alpha = Math.max(alpha, score);
      moves = moves.filter(move => move.captured || move.promotion);
    }
    const key = position._hash;
    const hint = preferred.get(key);
    function order(move) {
      return hint && hint.from === move.from && hint.to === move.to &&
        hint.promotion === move.promotion ? mate : priority(move);
    }
    moves.sort((a, b) => order(b) - order(a));
    let winner;
    for (const move of moves) {
      position._makeMove(move);
      position._incPositionCount();
      let value;
      try {
        value = -search(depth - 1, -beta, -alpha, ply + 1);
      } finally {
        position._decPositionCount(position._hash);
        position._undoMove();
      }
      if (value > score) {
        score = value;
        winner = move;
      }
      alpha = Math.max(alpha, score);
      if (alpha >= beta) break;
    }
    if (winner && depth > 0) preferred.set(key, winner);
    return score;
  }

  try {
    for (let depth = 1; depth <= limit; depth++) {
      const score = search(depth, -Infinity, Infinity, 0);
      best = preferred.get(position._hash);
      if (Math.abs(score) >= mate - 100) break;
    }
  } catch (error) {
    if (error !== timeout) throw error;
  }
  // Return the public move object from the last fully completed iteration.
  const square = index => 'abcdefgh'[index & 7] + (8 - (index >> 4));
  return position.moves({ square: square(best.from), verbose: true })
    .find(move => move.to === square(best.to) && move.promotion === best.promotion);
}
