// Family Fighter tournament and combat, ported from games/family-fighter/model.js.
import 'dart:math';

typedef Arena = ({String id, String name});

const arenas = <Arena>[
  (id: 'damascus', name: 'Old Damascus Courtyard'),
  (id: 'hama', name: 'Hama Waterwheels'),
  (id: 'palmyra', name: 'Palmyra Colonnade'),
  (id: 'throne_room', name: 'Pearl’s Throne Room'),
  (id: 'safadi_study', name: 'Safadi’s Study'),
  (id: 'school_gym', name: 'Dove Creek Gym'),
  (id: 'ancient_athens', name: 'Ancient Athens'),
  (id: 'soccer_field', name: 'County Soccer Field'),
  (id: 'sami_clinic', name: 'Sami’s Clinic'),
  (id: 'roman_bath', name: 'Roman Bath'),
  (id: 'science_room', name: 'Science Room'),
  (id: 'alma_bedroom', name: 'Alma’s Bedroom'),
  (id: 'housam_bedroom', name: 'Housam’s Bedroom'),
  (id: 'school_library', name: 'School Library'),
  (id: 'house', name: 'Family House'),
];

const fighterNames = <String, String>{
  'jester_fester': 'Jester Fester',
  'princess_pearl': 'Princess Pearl',
  'safadi': 'Professor Safadi',
  'alma': 'Alma',
  'dragon': 'Dragon',
  'housam': 'Housam',
  'danny': 'Danny',
  'sami': 'Doctor Sami',
  'jenna': 'Jenna',
  'robo_safadi': 'Robo Safadi',
  'clawd': 'Clawd',
  'neptune': 'Neptune',
  'sarah': 'Sarah',
};

enum Strike {
  special('special', 1.2, 235, 23),
  kick('heavy kick', .8, 142, 15),
  punch('light punch', .55, 108, 9);

  const Strike(this.move, this.duration, this.range, this.damage);
  final String move;
  final double duration;
  final int range, damage;
}

enum FightState { select, intro, fight, paused, roundEnd, matchWin, matchLost, champion, complete }

class FighterInput {
  FighterInput({this.left = false, this.right = false, this.jump = false, this.crouch = false, this.block = false, this.punch = false, this.kick = false, this.special = false, this.approach = false});
  bool left, right, jump, crouch, block, punch, kick, special, approach;

  bool wants(Strike strike) => switch (strike) {
    Strike.special => special,
    Strike.kick => kick,
    Strike.punch => punch,
  };
}

class Fighter {
  Fighter(this.id, this.x, this.facing);
  final String id;
  double x, y = 0, vy = 0, moveTime = 0, stun = 0, energy = 100;
  int facing, hp = 100;
  String move = 'stance';
  Strike? attack;
  bool attackHit = false, block = false, crouch = false;
}

class Tournament {
  Tournament([double Function()? random]) : random = random ?? Random().nextDouble;

  final double Function() random;
  FightState state = FightState.select;
  FightState? previous;
  double elapsed = 0, timer = 60, phaseTime = 0, aiTime = 0, flash = 0, resultTime = 0;
  int routeOffset = 0, index = 0, matchVictories = 0, round = 1, winner = -1;
  List<Arena> route = const [];
  String? hero;
  List<String> opponents = const [];
  List<int> wins = [0, 0];
  List<Fighter> fighters = const [];
  FighterInput ai = FighterInput();
  String message = '';
  ({double x, double y, bool blocked})? lastHit;
  void Function(String event)? onEvent;

  bool get showingResult => state == FightState.roundEnd || state == FightState.matchWin || state == FightState.matchLost;
  bool get finished => state == FightState.champion || state == FightState.complete;

  void start(String id) {
    // Keep the three Syrian stops and rotate nine of the original twelve per run.
    final originals = arenas.sublist(3);
    route = [for (var i = 0; i < 12; i++) i % 4 == 0 ? arenas[i ~/ 4] : originals[(routeOffset + i - 1 - i ~/ 4) % originals.length]];
    routeOffset = (routeOffset + 9) % originals.length;
    hero = id;
    opponents = fighterNames.keys.where((x) => x != id).toList();
    index = 0;
    matchVictories = 0;
    match();
  }

  Arena get arena => route.isEmpty ? arenas[0] : route[min(index, 11)];

  void match() {
    wins = [0, 0];
    round = 1;
    newRound();
  }

  void newRound() {
    fighters = [Fighter(hero!, 300, 1), Fighter(opponents[index], 660, -1)];
    timer = 60;
    phaseTime = 1.3;
    state = FightState.intro;
    ai = FighterInput();
    aiTime = .5;
    flash = 0;
    message = 'ROUND $round';
  }

  void pause() {
    if (state == FightState.paused) {
      state = previous!;
    } else if (state == FightState.fight || state == FightState.intro || showingResult) {
      previous = state;
      state = FightState.paused;
    }
  }

  void next() {
    if (resultTime > 0) return;
    if (state == FightState.roundEnd) {
      if (winner != -1) round++;
      newRound();
    } else if (state == FightState.matchWin || state == FightState.matchLost) {
      if (state == FightState.matchWin) matchVictories++;
      index++;
      if (index == opponents.length) {
        state = matchVictories == opponents.length ? FightState.champion : FightState.complete;
        message = state == FightState.champion ? 'FAMILY CHAMPION!' : 'TOURNAMENT COMPLETE!';
      } else {
        match();
      }
    }
  }

  void endRound() {
    // A tied timer is a draw: replay the round without awarding either fighter a win.
    final [a, b] = fighters;
    winner = a.hp == b.hp
        ? -1
        : a.hp > b.hp
        ? 0
        : 1;
    if (winner >= 0) wins[winner]++;
    message = winner < 0
        ? 'DRAW · REPLAY ROUND'
        : winner == 0
        ? 'YOU WIN THE ROUND'
        : 'RIVAL WINS THE ROUND';
    state = wins[0] == 2
        ? FightState.matchWin
        : wins[1] == 2
        ? FightState.matchLost
        : FightState.roundEnd;
    resultTime = state == FightState.roundEnd ? 5 : 4;
    if (state == FightState.matchWin) message = 'MATCH WON!';
    if (state == FightState.matchLost) message = 'RIVAL WINS THE MATCH';
    for (final (i, f) in fighters.indexed) {
      f
        ..attack = null
        ..move = i == winner ? 'victory' : 'defeat'
        ..moveTime = 0;
    }
  }

  void update(double dt, [FighterInput? input]) {
    if (showingResult) {
      elapsed += dt;
      for (final f in fighters) {
        f.moveTime += dt;
      }
      resultTime = max(0, resultTime - dt);
      if (resultTime == 0) next();
      return;
    }
    if (state != FightState.fight && state != FightState.intro) return;
    elapsed += dt;
    flash = max(0, flash - dt);
    if (state == FightState.intro) {
      phaseTime -= dt;
      if (phaseTime <= 0) state = FightState.fight;
      return;
    }
    timer = max(0, timer - dt);
    final [a, b] = fighters;
    final gap = (a.x - b.x).abs();
    aiTime -= dt;
    if (aiTime <= 0) {
      aiTime = .48 + random() * .35;
      final r = random();
      ai = FighterInput(block: a.attack != null && r < .22, crouch: r > .94, jump: r > .9 && r <= .94);
      if (b.attack == null && b.stun == 0 && !ai.block) {
        ai.punch = gap <= 108 && r < .42;
        ai.kick = gap <= 142 && r >= .42 && r < .72;
        ai.special = gap <= 230 && r >= .72 && r < .8;
      }
      ai.approach = gap > 100;
    }
    final advance = ai.approach && gap > 100;
    _control(a, input ?? FighterInput(), dt);
    ai
      ..left = advance && b.x > a.x
      ..right = advance && b.x < a.x;
    _control(b, ai, dt);
    // A rival chooses one strike per decision. Players can still hold to repeat.
    ai.punch = ai.kick = ai.special = false;
    // Preserve readable spacing and prevent fighters walking through one another.
    if ((a.x - b.x).abs() < 74) {
      final direction = a.x < b.x ? 1 : -1, mid = (a.x + b.x) / 2;
      a.x = mid - 37 * direction;
      b.x = mid + 37 * direction;
    }
    for (final f in fighters) {
      f.x = f.x.clamp(100, 860).toDouble();
    }
    if ((a.x - b.x).abs() < 74) {
      final (left, right) = a.x < b.x ? (a, b) : (b, a);
      if (left.x == 100) {
        right.x = 174;
      } else {
        left.x = right.x - 74;
      }
    }
    a.facing = a.x < b.x ? 1 : -1;
    b.facing = -a.facing;
    // Resolve both strikes before deciding the round, allowing a double knockout draw.
    for (final (attacker, target) in [(a, b), (b, a)]) {
      final attack = attacker.attack;
      if (attack == null || attacker.attackHit || attacker.moveTime < attack.duration * .4) continue;
      attacker.attackHit = true;
      if ((attacker.x - target.x).abs() > attack.range || (attacker.y - target.y).abs() >= 100) continue;
      final blocked = target.block && target.stun <= 0;
      final power = attacker == b ? (attack.damage * .7).round() : attack.damage;
      final damage = blocked ? (power * .15).ceil() : power;
      target
        ..hp = max(0, target.hp - damage)
        ..stun = blocked ? .17 : .3
        ..move = blocked ? (target.crouch ? 'block recoil low' : 'block recoil high') : 'hit body'
        ..moveTime = 0;
      if (!blocked) target.attack = null;
      target.x = (target.x + attacker.facing * (blocked ? 7 : 20)).clamp(100, 860).toDouble();
      onEvent?.call(blocked ? 'block' : 'hit');
      flash = .12;
      lastHit = (x: (attacker.x + target.x) / 2, y: target.y, blocked: blocked);
    }
    if (a.hp <= 0 || b.hp <= 0 || timer <= 0) endRound();
  }

  void _control(Fighter f, FighterInput i, double dt) {
    f
      ..moveTime += dt
      ..stun = max(0, f.stun - dt)
      ..energy = min(100, f.energy + dt * 10);
    if (f.y > 0 || f.vy > 0) {
      f.vy -= 850 * dt;
      f.y = max(0, f.y + f.vy * dt);
      if (f.y == 0) f.vy = 0;
    }
    if (f.attack != null && f.moveTime >= f.attack!.duration) {
      f
        ..attack = null
        ..moveTime = 0;
    }
    if (f.stun > 0) return;
    f.block = i.block && f.attack == null && f.y == 0;
    f.crouch = i.crouch && f.y == 0;
    if (f.attack != null) return;
    if (!f.block) {
      for (final strike in Strike.values) {
        if (!i.wants(strike) || (strike == Strike.special && f.energy < 40)) continue;
        onEvent?.call(strike.name);
        f
          ..attack = strike
          ..attackHit = false
          ..move = strike.move
          ..moveTime = 0;
        if (strike == Strike.special) f.energy -= 40;
        return;
      }
    }
    if (i.jump && f.y == 0 && !f.crouch && !f.block) {
      onEvent?.call('jump');
      f
        ..vy = 410
        ..y = 1
        ..moveTime = 0;
    }
    final direction = (i.right ? 1 : 0) - (i.left ? 1 : 0);
    if (!f.block && !f.crouch) f.x += direction * 190 * dt;
    f.move = f.block
        ? (f.crouch ? 'block low' : 'block high')
        : f.y > 0
        ? 'jump'
        : f.crouch
        ? 'crouch'
        : direction != 0
        ? (direction == f.facing ? 'walk forward' : 'walk backward')
        : 'stance';
  }
}
