// Replays playthroughs recorded from the original JavaScript games (tool/golden.mjs)
// and checks that the Dart ports produce the same states.
import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:safadi_arcade/models/backgammon.dart' as gammon;
import 'package:safadi_arcade/models/balloon.dart';
import 'package:safadi_arcade/models/chess.dart';
import 'package:safadi_arcade/models/family_fighter.dart';
import 'package:safadi_arcade/models/master_match.dart';
import 'package:safadi_arcade/models/robo_invaders.dart';
import 'package:safadi_arcade/models/world_champion.dart';

double Function() rng(int seed) {
  var s = seed;
  return () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
}

void same(List<Object?> actual, List<dynamic> expected, String where) {
  expect(actual.length, expected.length, reason: where);
  for (var i = 0; i < actual.length; i++) {
    final a = actual[i], e = expected[i];
    if (a is num && e is num) {
      expect(a.toDouble(), closeTo(e, 1e-3), reason: '$where, column $i');
    } else {
      expect(a, e, reason: '$where, column $i');
    }
  }
}

int perft(Chess c, int depth) {
  if (depth == 0) return 1;
  var count = 0;
  for (final m in c.moves()) {
    c.push(m);
    count += perft(c, depth - 1);
    c.pop();
  }
  return count;
}

void main() {
  final golden = jsonDecode(File('test/golden.json').readAsStringSync()) as Map<String, dynamic>;

  test('Robo Invader matches the web game', () {
    final game = RoboGame(rng(7))..reset(), rows = golden['robo'] as List;
    var row = 0;
    for (var i = 0; i < 120 * 60 && game.state == RoboState.playing; i++) {
      final sweep = (i ~/ 150).isEven;
      game.update(1 / 120, left: sweep, right: !sweep, fire: i % 7 < 5);
      if (i % 60 == 0) {
        same([game.player.x, game.score, game.lives, game.wave, game.invaders.length, game.bolts.length, game.drops.length, game.fireTimer], rows[row++], 'step $i');
      }
    }
    same([game.state.name, game.score, game.wave], rows[row++], 'end');
    expect(row, rows.length);
  });

  for (final team in [0, 1]) {
    test('World Champion matches the web game for team $team', () {
      final m = SoccerMatch('sami', team)..start(), rows = golden['soccer'][team] as List, random = rng(11 + team);
      var input = const SoccerInput(), row = 0;
      for (var i = 0; i < 60 * 120 && m.state == MatchState.playing; i++) {
        if (i % 20 == 0) {
          final [l, r, u, d, sprint, pass, chip, shoot] = [
            for (final p in [.3, .45, .3, .3, .4, .1, .1, .2]) random() < p,
          ];
          input = SoccerInput(left: l, right: r, up: u, down: d, sprint: sprint, pass: pass, chip: chip, shoot: shoot);
        }
        m.update(1 / 60, input);
        if (i % 60 == 0) {
          same([m.player.id, m.player.x, m.player.y, m.ball.x, m.ball.y, m.ball.z, m.stamina, ...m.score, m.drainEvents().join(',')], rows[row++], 'step $i');
        }
      }
      same([m.state.name, m.notice, ...m.score], rows[row], 'full time');
    });
  }

  test('Family Fighter matches the web game', () {
    final g = Tournament(rng(3))..start('sami'), rows = golden['fight'] as List, random = rng(5);
    var input = FighterInput(), row = 0;
    for (var i = 0; i < 60 * 300; i++) {
      if (i % 15 == 0) {
        final [l, r, jump, crouch, block, punch, kick, special] = [
          for (final p in [.2, .5, .08, .08, .15, .3, .3, .2]) random() < p,
        ];
        input = FighterInput(left: l, right: r, jump: jump, crouch: crouch, block: block, punch: punch, kick: kick, special: special);
      }
      g.update(1 / 60, input);
      if (i % 30 == 0) {
        final [a, b] = g.fighters;
        same([g.state.name, g.index, g.round, ...g.wins, a.hp, a.x, a.y, a.energy, a.move, b.id, b.hp, b.x, b.y, b.move, g.arena.id], rows[row++], 'step $i');
      }
    }
  });

  test('Family Fighter tournament reaches a champion, and pause freezes it', () {
    final g = Tournament(() => .5)..start('sami');
    for (var i = 0; i < 80; i++) {
      g.update(1 / 60);
    }
    g.pause();
    final timer = g.timer;
    g.update(1);
    expect(g.timer, timer);
    g.pause();
    for (var match = 0; match < 12; match++) {
      for (var r = 0; r < 2; r++) {
        g.fighters[1].hp = 0;
        g.endRound();
        for (var i = 0; i < 302 && g.showingResult; i++) {
          g.update(1 / 60);
        }
      }
    }
    expect(g.state, FightState.champion);
  });

  test('Balloon Club matches the web game', () {
    final s = BalloonRound(), rows = golden['balloon'] as List;
    var row = 0;
    for (var i = 0; i < 3600 && !s.finished; i++) {
      final hit = s.step(1 / 60, i < 1500 ? s.x - 30 : 480);
      if (hit != null || i % 60 == 0) same([hit, s.x, s.y, s.vx, s.lives, s.score], rows[row++], 'step $i');
    }
    expect(row, rows.length);
  });

  test('Backgammon legal turns and rival choices match the web game', () {
    for (final (index, game) in (golden['gammon'] as List).indexed) {
      var p = gammon.Position.start(), side = 1;
      for (final (t, [dice, count, played]) in (game['log'] as List).cast<List>().indexed) {
        final lines = gammon.turns(p, side, [for (final d in (dice as String).split('')) int.parse(d)]);
        expect(lines.length, count, reason: 'game $index turn $t');
        final line = gammon.choose(p, side, lines, style: const ['safadi', 'sami', 'sarah'][(index + t) % 3]);
        expect(line.map((m) => '${m.from}/${m.to}/${m.die}').join(' '), played, reason: 'game $index turn $t');
        p = line.fold(p, (q, m) => gammon.move(q, side, m));
        side = -side;
      }
      expect([gammon.pips(p, 1), gammon.pips(p, -1)], game['pips']);
      expect(gammon.multiplier(p, -side), game['multiplier']);
    }
  });

  test('Master Match rivals guess like the web game', () {
    final runs = golden['master'] as List;
    for (final run in runs) {
      final difficulty = Difficulty.values.byName(run['difficulty']), duplicates = run['allowDuplicates'] as bool;
      final random = rng(23 + difficulty.index);
      final secrets = [
        [0, 1, 2, 3],
        [4, 2, 0, 1],
        duplicates ? [3, 3, 1, 0] : [3, 4, 1, 0],
      ];
      for (final (i, secret) in secrets.indexed) {
        final ai = MasterMatchAI(difficulty: difficulty, duplicates: duplicates);
        for (final expected in run['games'][i]) {
          final guess = ai.chooseGuess(random);
          expect(guess.join(), expected, reason: '$difficulty, duplicates $duplicates, game $i');
          ai.observe(guess, scoreGuess(secret, guess));
        }
      }
    }
  });

  test('Master Match round flow', () {
    final g = MasterMatchGame(rng: rng(1))..start();
    expect(g.state, MasterState.pickSecret);
    expect(g.place(2), true);
    expect(g.place(2), false, reason: 'unique secrets block repeats');
    g.randomSecret();
    g.lockSecret();
    expect(g.playerCanAct, true);
    for (final c in g.player.secret) {
      g.place(c);
    }
    expect(g.submit()!.blue, 4);
    expect(g.rivalTurn, true, reason: 'the rival gets a last try');
    for (var i = 0; i < 60; i++) {
      g.step(1 / 30);
    }
    expect(g.finished, true);
    if (g.state == MasterState.won) expect(g.score, ((300 + 1200) * 1.2).round());

    g.versus = false;
    g.start(playerSecret: [0, 1, 2, 3]);
    for (var t = 0; t < 10; t++) {
      for (var i = 0; i < 4; i++) {
        expect(g.place(4), true, reason: 'guesses may repeat colors');
      }
      g.submit();
    }
    expect(g.state, MasterState.lost);
  });

  test('Chess legal moves and results match chess.js over 40 random games', () {
    for (final (index, game) in (golden['chess'] as List).indexed) {
      final c = Chess();
      for (final (ply, [legal, san]) in (game['log'] as List).cast<List>().indexed) {
        final named = {for (final m in c.moves()) c.san(m): m};
        expect((named.keys.toList()..sort()).join(' '), legal, reason: 'game $index ply $ply');
        c.push(named[san]!);
      }
      expect(c.result, game['result'], reason: 'game $index');
    }
  });

  test('Chess perft counts', () {
    expect(perft(Chess(), 4), 197281);
    // Kiwipete covers castling, pins, promotions and en passant.
    expect(perft(Chess('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1'), 3), 97862);
    expect(perft(Chess('8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1'), 4), 43238);
  });

  test('The professor finds mates, takes free pieces and restores the board', () {
    final mate = Chess('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1');
    expect(mate.san(professorMove(mate, 'Intermediate')!), 'Rd8#');
    final free = Chess('4k3/8/8/3q4/4P3/8/8/4K3 w - - 0 1'), key = free.key;
    expect(free.san(professorMove(free, 'Advanced')!), 'exd5');
    expect(free.key, key);
    expect(
      professorReply((
        [
          [squareIndex('e2'), squareIndex('e4'), 0],
        ],
        'Beginner',
        null,
      )),
      hasLength(3),
    );
  });

  test('Chess repetition draw', () {
    final c = Chess();
    for (final uci in ['g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1', 'f6g8']) {
      expect(c.result, '');
      c.push(c.moves(squareIndex(uci.substring(0, 2))).firstWhere((m) => squareName(m.to) == uci.substring(2)));
    }
    expect(c.result, 'Draw · Threefold repetition');
  });
}
