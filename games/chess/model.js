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

function evaluate(position, color) {
  let score = 0;
  for (const [rank, row] of position.board().entries()) {
    for (const [file, piece] of row.entries()) {
      if (!piece) continue;
      const center = 7 - Math.abs(file - 3.5) - Math.abs(rank - 3.5);
      const advance = piece.color === 'w' ? 6 - rank : rank - 1;
      let value = pieceValue[piece.type];
      if (piece.type === 'p') value += advance * 5 + center * 3;
      if (piece.type === 'n' || piece.type === 'b') value += center * 9;
      score += piece.color === color ? value : -value;
    }
  }
  return score;
}

function priority(move) {
  const capture = move.captured ? 10 * pieceValue[move.captured] - pieceValue[move.piece] : 0;
  return capture + (move.promotion ? pieceValue[move.promotion] : 0);
}

// The Professor looks at each legal move and the opponent's strongest reply.
export function professorMove(position) {
  const color = position.turn();
  let best = null;
  let bestScore = -Infinity;
  for (const move of position.moves({ verbose: true }).sort((a, b) => priority(b) - priority(a))) {
    position.move(move);
    const replies = position.moves({ verbose: true });
    let score = Infinity;
    if (replies.length === 0) {
      score = position.isCheck() ? 100000 : 0;
    } else if (position.isInsufficientMaterial() || position.isThreefoldRepetition() || position.isDrawByFiftyMoves()) {
      score = 0;
    } else {
      for (const reply of replies.sort((a, b) => priority(b) - priority(a))) {
        position.move(reply);
        let replyScore = evaluate(position, color);
        if (position.isCheckmate()) replyScore = -100000;
        else if (position.isDraw()) replyScore = 0;
        position.undo();
        score = Math.min(score, replyScore);
        if (score <= bestScore) break;
      }
    }
    position.undo();
    if (score > bestScore) {
      bestScore = score;
      best = move;
    }
  }
  return best;
}
