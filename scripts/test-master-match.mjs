import assert from 'node:assert/strict';
import {
  COLORS, CODE_LENGTH, MAX_TRIES, HEROES,
  scoreGuess, generateAllCodes, generateSecret, MasterMatchAI, MasterMatchGame,
} from '../games/master-match/model.js';

function makeRng(seed = 42) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

// 1. Exact scoring edge cases (blue = place & color, white = color only)
assert.deepEqual(scoreGuess([0, 1, 2, 3], [0, 1, 2, 3]), { blue: 4, white: 0 });
assert.deepEqual(scoreGuess([0, 1, 2, 3], [3, 2, 1, 0]), { blue: 0, white: 4 });
assert.deepEqual(scoreGuess([0, 1, 2, 3], [4, 4, 4, 4]), { blue: 0, white: 0 });
assert.deepEqual(scoreGuess([0, 1, 2, 3], [0, 2, 1, 4]), { blue: 1, white: 2 });
// Duplicate handling: never double-count a single secret peg
assert.deepEqual(scoreGuess([0, 1, 2, 3], [0, 0, 0, 0]), { blue: 1, white: 0 });
assert.deepEqual(scoreGuess([0, 0, 1, 2], [0, 3, 0, 0]), { blue: 1, white: 1 });
assert.deepEqual(scoreGuess([0, 0, 1, 1], [1, 1, 0, 0]), { blue: 0, white: 4 });
assert.deepEqual(scoreGuess([0, 0, 1, 1], [0, 1, 0, 1]), { blue: 2, white: 2 });
assert.deepEqual(scoreGuess([2, 2, 2, 1], [1, 2, 4, 2]), { blue: 1, white: 2 });

// 2. Code pool sizes for 5 colors x 4 slots
assert.equal(COLORS.length, 5);
assert.equal(CODE_LENGTH, 4);
assert.equal(MAX_TRIES, 10);
assert.equal(generateAllCodes(5, 4, false).length, 120);
assert.equal(generateAllCodes(5, 4, true).length, 625);

// 3. Default rules: versus mode, duplicates OFF by default
const game = new MasterMatchGame({ rng: makeRng(101) });
assert.equal(game.mode, 'versus');
assert.equal(game.allowDuplicates, false);
assert.notEqual(game.playerId, game.rivalId);

// Verify generated secrets respect allowDuplicates=false
for (let i = 0; i < 30; i++) {
  const sec = generateSecret(makeRng(i + 1), { allowDuplicates: false });
  assert.equal(new Set(sec).size, 4, 'Unique secret must have 4 distinct colors');
}

// 4. VS mode starts in pickSecret so player sets the AI's secret code
game.start();
assert.equal(game.state, 'pickSecret');
assert.equal(game.rivalCoverOpen, 1);
assert.equal(game.placeSecretPeg(4), true);
assert.equal(game.placeSecretPeg(4), false, 'Duplicate blocked when setting unique AI secret');
assert.equal(game.placeSecretPeg(3), true);
assert.equal(game.placeSecretPeg(2), true);
assert.equal(game.canLockRivalSecret(), false);
assert.equal(game.placeSecretPeg(1), true);
assert.equal(game.canLockRivalSecret(), true);
assert.equal(game.lockRivalSecret(), true);
assert.equal(game.state, 'playing');
assert.deepEqual(game.rivalBoard.secret, [4, 3, 2, 1]);

// Duplicate guesses MUST be allowed even when allowDuplicates === false!
assert.equal(game.allowDuplicates, false);
assert.equal(game.placePeg(0), true);
assert.equal(game.placePeg(0), true, 'Duplicate colors are allowed when guessing even if secret is unique');
assert.deepEqual(game.playerBoard.draft.slice(0, 2), [0, 0]);
game.clearDraft();

// 4b. Draft placement, swap, clear, and explicit secret start
game.start({ playerSecret: [0, 1, 2, 3], rivalSecret: [4, 3, 2, 1] });
assert.equal(game.state, 'playing');
assert.equal(game.placePeg(0), true);
assert.equal(game.placePeg(1), true);
assert.equal(game.placePeg(2), true);
assert.equal(game.canSubmit(), false);
assert.equal(game.placePeg(3), true);
assert.equal(game.canSubmit(), true);

// Slot swap & clear
assert.equal(game.swapSlots(0, 3), true);
assert.deepEqual(game.playerBoard.draft, [3, 1, 2, 0]);
assert.equal(game.clearSlot(3), true);
assert.equal(game.canSubmit(), false);
assert.equal(game.placePeg(0, 3), true);
assert.equal(game.swapSlots(0, 3), true);
assert.deepEqual(game.playerBoard.draft, [0, 1, 2, 3]);

// 5. Equalizer rule in Versus mode: player solves on try 1 -> rival gets try 1 -> player wins if rival misses
const fb = game.submitPlayerGuess();
assert.deepEqual(fb, { blue: 4, white: 0 });
assert.equal(game.state, 'playing', 'Waiting for rival equalizer turn');
assert.equal(game.turn, 'rival');

// Pause must freeze elapsed and AI timer completely
const elapsedBefore = game.elapsed;
const aiTimerBefore = game.aiTimer;
game.pause();
assert.equal(game.state, 'paused');
for (let i = 0; i < 30; i++) game.step(0.05);
assert.equal(game.elapsed, elapsedBefore);
assert.equal(game.aiTimer, aiTimerBefore);
game.resume();
assert.equal(game.state, 'playing');

// Force rival to miss equalizer
game.aiPendingGuess = [0, 1, 2, 3];
for (let i = 0; i < 40 && game.state === 'playing'; i++) game.step(0.05);
assert.equal(game.state, 'won');
assert.equal(game.wins, 1);
assert.equal(game.streak, 1);
assert.ok(game.score > 0);
assert.equal(game.rivalBoard.rows.length, 1);

// 6. Draw when both crack on same row
game.start({ playerSecret: [0, 1, 2, 3], rivalSecret: [4, 3, 2, 1] });
[0, 1, 2, 3].forEach(c => game.placePeg(c));
game.submitPlayerGuess();
game.aiPendingGuess = [4, 3, 2, 1];
for (let i = 0; i < 40 && game.state === 'playing'; i++) game.step(0.05);
assert.equal(game.state, 'draw');

// 7. Solo mode win & defeat after 10 tries, with duplicates ON
game.configure({ mode: 'solo', allowDuplicates: true });
game.start({ playerSecret: [2, 2, 4, 4] });
assert.equal(game.allowDuplicates, true);
assert.equal(game.placePeg(2), true);
assert.equal(game.placePeg(2), true, 'Duplicate allowed when allowDuplicates=true');
assert.equal(game.placePeg(4), true);
assert.equal(game.placePeg(4), true);
game.submitPlayerGuess();
assert.equal(game.state, 'won');

game.start({ playerSecret: [0, 0, 0, 0] });
for (let t = 0; t < MAX_TRIES; t++) {
  [1, 2, 3, 4].forEach(c => game.placePeg(c));
  game.submitPlayerGuess();
}
assert.equal(game.state, 'lost');
assert.equal(game.playerBoard.rows.length, MAX_TRIES);

// 8. AI solver convergence across both unique and duplicate modes
for (const allowDuplicates of [false, true]) {
  for (const difficulty of ['clever', 'professor']) {
    const rng = makeRng(allowDuplicates ? 999 : 777);
    let maxSteps = 0;
    for (let trial = 0; trial < 20; trial++) {
      const secret = generateSecret(rng, { allowDuplicates });
      const ai = new MasterMatchAI({ allowDuplicates, difficulty });
      let solved = false;
      for (let step = 1; step <= MAX_TRIES; step++) {
        const guess = ai.chooseGuess(rng);
        const res = scoreGuess(secret, guess);
        if (res.blue === CODE_LENGTH) {
          solved = true;
          maxSteps = Math.max(maxSteps, step);
          break;
        }
        ai.observe(guess, res);
      }
      assert.ok(solved, `AI (${difficulty}, dupes=${allowDuplicates}) failed to solve ${secret}`);
    }
    assert.ok(maxSteps <= 8, `AI (${difficulty}, dupes=${allowDuplicates}) took ${maxSteps} tries`);
  }
}

assert.ok(HEROES.length >= 8);
console.log('All Master Match model & AI tests passed!');
