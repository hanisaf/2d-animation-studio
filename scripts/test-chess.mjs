import assert from 'node:assert/strict';
import { newPosition, professorMove } from '../games/chess/model.js';

const game = newPosition();
for (const move of ['f3', 'e5', 'g4']) game.move(move);
for (const level of ['beginner', 'intermediate', 'advanced', 'expert']) {
  assert.equal(professorMove(game, level).san, 'Qh4#');
}
assert.deepEqual(game.history(), ['f3', 'e5', 'g4']);

// Verify a forced mate in two against every legal defense.
const puzzle = newPosition('7k/8/5K2/8/8/8/8/3Q4 w - - 0 1');
puzzle.move(professorMove(puzzle, 'intermediate'));
assert(!puzzle.isGameOver());
for (const defense of puzzle.moves()) {
  puzzle.move(defense);
  puzzle.move(professorMove(puzzle, 'intermediate'));
  assert(puzzle.isCheckmate());
  puzzle.undo();
  puzzle.undo();
}

const repeated = newPosition();
const cycle = ['Nf3', 'Nf6', 'Ng1', 'Ng8'];
for (const move of cycle) repeated.move(move);
const before = repeated.fen();
for (const budget of [0, 10, 50]) {
  assert(repeated.moves().includes(professorMove(repeated, 'expert', budget).san));
  assert.equal(repeated.fen(), before);
  assert.deepEqual(repeated.history(), cycle);
}
for (const move of cycle) repeated.move(move);
assert(repeated.isThreefoldRepetition());
assert.equal(professorMove(repeated), null);
