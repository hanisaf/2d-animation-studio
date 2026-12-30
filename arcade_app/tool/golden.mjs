// Records reference playthroughs from the original JavaScript models, so the Dart ports
// can be checked against them: node arcade_app/tool/golden.mjs   (needs npm install)
import { writeFile } from 'node:fs/promises';
import { Game } from '../../games/robo-invaders/model.js';
import { Match } from '../../games/world-champion/model.js';
import { Tournament } from '../../games/family-fighter/model.js';
import { round, step } from '../../games/balloon/model.js';
import * as gammon from '../../games/backgammon/model.js';
import { scoreGuess, MasterMatchAI } from '../../games/master-match/model.js';
import { newPosition, result } from '../../games/chess/model.js';

const rng = seed => { let s = seed; return () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296; };
const n = x => +x.toFixed(5);
const golden = {};

{ // Robo Invader: hold fire and sweep, sampled every half second.
  const game = new Game(rng(7)); game.reset(); golden.robo = [];
  for (let i = 0; i < 120 * 60 && game.state === 'playing'; i++) {
    const sweep = Math.floor(i / 150) % 2 === 0;
    game.update(1 / 120, { left: sweep, right: !sweep, fire: i % 7 < 5 });
    if (i % 60 === 0) golden.robo.push([n(game.player.x), game.score, game.lives, game.wave, game.invaders.length, game.bolts.length, game.drops.length, n(game.fireTimer)]);
  }
  golden.robo.push([game.state, game.score, game.wave]);
}
golden.soccer = [0, 1].map(team => { // A full match for each side.
  const m = new Match('sami', team), rows = []; m.start();
  const random = rng(11 + team); let input = {};
  for (let i = 0; i < 60 * 120 && m.state === 'playing'; i++) {
    if (i % 20 === 0) input = Object.fromEntries(['left', 'right', 'up', 'down', 'sprint', 'pass', 'chip', 'shoot'].map((k, j) => [k, random() < [.3, .45, .3, .3, .4, .1, .1, .2][j]]));
    m.update(1 / 60, input);
    if (i % 60 === 0) rows.push([m.player.id, n(m.player.x), n(m.player.y), n(m.ball.x), n(m.ball.y), n(m.ball.z), n(m.stamina), ...m.score, m.drainEvents().join()]);
  }
  rows.push([m.state, m.notice, ...m.score]); return rows;
});
{ // Family Fighter: five minutes of a tournament.
  const g = new Tournament(rng(3)), random = rng(5); g.start('sami'); golden.fight = [];
  let input = {};
  for (let i = 0; i < 60 * 300; i++) {
    if (i % 15 === 0) input = Object.fromEntries(['left', 'right', 'jump', 'crouch', 'block', 'punch', 'kick', 'special'].map((k, j) => [k, random() < [.2, .5, .08, .08, .15, .3, .3, .2][j]]));
    g.update(1 / 60, input);
    if (i % 30 === 0) { const [a, b] = g.fighters; golden.fight.push([g.state, g.index, g.round, ...g.wins, a.hp, n(a.x), n(a.y), n(a.energy), a.move, b.id, b.hp, n(b.x), n(b.y), b.move, g.arena.id]); }
  }
}
{ // Balloon: track the balloon until it gets away.
  const s = round(); golden.balloon = [];
  for (let i = 0; i < 3600 && s.lives && s.time; i++) {
    const hit = step(s, 1 / 60, i < 1500 ? s.x - 30 : 480);
    if (hit || i % 60 === 0) golden.balloon.push([hit ?? null, n(s.x), n(s.y), n(s.vx), s.lives, s.score]);
  }
}
{ // Backgammon: rivals play each other; record legal line counts and choices.
  const random = rng(19), die = () => 1 + Math.floor(random() * 6), styles = ['safadi', 'sami', 'sarah']; golden.gammon = [];
  for (let game = 0; game < 6; game++) {
    let p = gammon.start(), side = 1; const log = [];
    for (let t = 0; t < 400 && p.off[1] < 15 && p.off[-1] < 15; t++) {
      const a = die(), b = die(), dice = a === b ? [a, a, a, a] : [a, b], lines = gammon.turns(p, side, dice);
      const line = gammon.choose(p, side, lines, false, styles[(game + t) % 3]);
      log.push([dice.join(''), lines.length, line.map(m => [m.from, m.to, m.d].join('/')).join(' ')]);
      p = line.reduce((q, m) => gammon.move(q, side, m), p); side = -side;
    }
    golden.gammon.push({ log, pips: [gammon.pips(p, 1), gammon.pips(p, -1)], multiplier: gammon.multiplier(p, -side) });
  }
}
golden.master = ['casual', 'clever', 'professor'].flatMap((difficulty, d) => [false, true].map(allowDuplicates => { // Full solves.
  const random = rng(23 + d), games = [];
  for (const secret of [[0, 1, 2, 3], [4, 2, 0, 1], allowDuplicates ? [3, 3, 1, 0] : [3, 4, 1, 0]]) {
    const ai = new MasterMatchAI({ difficulty, allowDuplicates }), guesses = [];
    for (let i = 0; i < 10; i++) {
      const guess = ai.chooseGuess(random), clue = scoreGuess(secret, guess); guesses.push(guess.join('')); ai.observe(guess, clue);
      if (clue.blue === 4) break;
    }
    games.push(guesses);
  }
  return { difficulty, allowDuplicates, games };
}));
{ // Chess: random games against chess.js, with every legal move at each ply.
  const random = rng(31); golden.chess = [];
  for (let game = 0; game < 40; game++) {
    const position = newPosition(), log = [];
    for (let ply = 0; ply < 220 && !result(position); ply++) {
      const legal = position.moves().sort(), san = legal[Math.floor(random() * legal.length)];
      log.push([legal.join(' '), san]); position.move(san);
    }
    golden.chess.push({ log, fen: position.fen().split(' ')[0], result: result(position) });
  }
}
await writeFile(new URL('../test/golden.json', import.meta.url), JSON.stringify(golden));
