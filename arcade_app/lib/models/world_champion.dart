// World Champion soccer simulation, ported from games/world-champion/model.js.
import 'dart:math';

enum MatchState { ready, playing, paused, finished }

class Footballer {
  Footballer(this.id, this.team, this.x, this.y, this.face);
  final String id;
  final int team;
  double x, y;
  int face;
  bool moving = false;
}

class SoccerBall {
  SoccerBall({required this.x, required this.y, this.z = 0, this.vx = 0, this.vy = 0, this.vz = 0, this.owner, this.lock = 0});
  double x, y, z, vx, vy, vz, lock;
  String? owner;
}

class SoccerInput {
  const SoccerInput({this.left = false, this.right = false, this.up = false, this.down = false, this.sprint = false, this.pass = false, this.chip = false, this.shoot = false});
  final bool left, right, up, down, sprint, pass, chip, shoot;
}

double _distance(double ax, double ay, double bx, double by) => sqrt((ax - bx) * (ax - bx) + (ay - by) * (ay - by));

class SoccerMatch {
  SoccerMatch([this.hero = 'sami', this.team = 0]) {
    reset();
  }

  static const double width = 960, height = 496;
  String hero;
  int team;
  List<String> events = [];
  MatchState state = MatchState.ready;
  double time = 90, clock = 0, cooldown = 0, stamina = 1, celebration = 0;
  List<int> score = [0, 0];
  String notice = '';
  late List<Footballer> grownups, kids;
  late Footballer player;
  late SoccerBall ball;

  void reset([String? hero, int? team]) {
    this.hero = hero ?? this.hero;
    this.team = team ?? this.team;
    events = [];
    state = MatchState.ready;
    time = 90;
    clock = 0;
    score = [0, 0];
    cooldown = 0;
    stamina = 1;
    notice = '';
    celebration = 0;
    kickoff();
  }

  void kickoff() {
    grownups = [Footballer(hero, 0, 235, 320, 1), Footballer(hero == 'sami' ? 'safadi' : 'sami', 0, 165, 235, 1)];
    kids = [Footballer('housam', 1, 510, 270, -1), Footballer('danny', 1, 615, 390, -1), Footballer('jenna', 1, 700, 225, -1), Footballer('alma', 1, 850, 315, -1)];
    player = team == 0 ? grownups[0] : kids[0];
    ball = SoccerBall(x: player.x + (team == 0 ? 20 : -20), y: player.y, owner: player.id);
    cooldown = .4;
    if (state == MatchState.playing) events.add('kickoff');
  }

  List<String> drainEvents() {
    final drained = events;
    events = [];
    return drained;
  }

  void start() {
    state = MatchState.playing;
    events.add('kickoff');
  }

  void pause() {
    if (state == MatchState.playing) state = MatchState.paused;
  }

  void resume() {
    if (state == MatchState.paused) state = MatchState.playing;
  }

  void goal(int team) {
    events.add(team == 0 ? 'goal' : 'kids-goal');
    score[team]++;
    celebration = 1.8;
    notice = team == 0 ? 'GROWN-UPS SCORE!' : 'KIDS’ TEAM SCORES!';
    ball
      ..owner = null
      ..vx = 0
      ..vy = 0;
  }

  bool shoot(bool chip, [double aim = 0]) {
    final b = ball;
    if (b.owner != player.id || cooldown > 0) return false;
    b
      ..owner = null
      ..vx = (player.team == 0 ? 1 : -1) * (chip ? 440 : 620)
      ..vy = (315 - b.y) * .68 + aim * 105
      ..vz = chip ? 260 : 0
      ..z = chip ? 5 : 0
      ..lock = .22;
    cooldown = .4;
    events.add(chip ? 'chip' : 'shot');
    notice = chip ? 'CHIP SHOT!' : 'SHOT!';
    return true;
  }

  List<Footballer> get actors => [...grownups, ...kids];

  /// The nearest actor to a point; ties keep roster order, as a stable sort would.
  Footballer? _nearest(Iterable<Footballer> from, double x, double y) {
    Footballer? best;
    var bestDistance = double.infinity;
    for (final a in from) {
      final d = _distance(a.x, a.y, x, y);
      if (d < bestDistance) {
        best = a;
        bestDistance = d;
      }
    }
    return best;
  }

  bool pass() {
    final b = ball, p = player;
    if (b.owner != p.id || cooldown > 0) return false;
    final target = _nearest(actors.where((a) => a.team == p.team && a != p), p.x, p.y)!;
    final dx = target.x - b.x, dy = target.y - b.y;
    var length = _distance(dx, dy, 0, 0);
    if (length == 0) length = 1;
    b
      ..owner = null
      ..vx = dx / length * 360
      ..vy = dy / length * 360
      ..z = 0
      ..vz = 0
      ..lock = .12;
    cooldown = .35;
    events.add('shot');
    notice = 'PASS!';
    return true;
  }

  void takeBall(Footballer actor) {
    ball.owner = actor.id;
    if (actor.team == team) player = actor;
    ball.lock = .6;
    cooldown = .25;
    notice = actor.team == team ? 'TEAMMATE ON THE BALL!' : 'POSSESSION CHANGES!';
  }

  void update(double dt, [SoccerInput input = const SoccerInput()]) {
    if (state != MatchState.playing) return;
    clock += dt;
    if (celebration > 0) {
      celebration -= dt;
      if (celebration <= 0) {
        kickoff();
        notice = 'KICK OFF!';
      }
      return;
    }
    time = max(0, time - dt);
    if (time <= 0) {
      events.add('fulltime');
      state = MatchState.finished;
      notice = score[team] > score[1 - team]
          ? 'WORLD CHAMPION!'
          : score[0] == score[1]
          ? 'HONORS EVEN!'
          : '${team == 0 ? 'KIDS' : 'GROWN-UPS'}’ TEAM WINS!';
      return;
    }
    cooldown = max(0, cooldown - dt);
    final b = ball;
    Footballer? byId(String? id) => id == null ? null : actors.firstWhere((a) => a.id == id);
    final owner = byId(b.owner);
    player = owner?.team == team ? owner! : _nearest(actors.where((a) => a.team == team), b.x, b.y)!;
    final p = player;
    final dx = (input.right ? 1 : 0) - (input.left ? 1 : 0), dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    final mag = sqrt(dx * dx + dy * dy);
    final sprint = input.sprint && stamina > .03 && mag > 0;
    stamina = (stamina + (sprint ? -.38 : .23) * dt).clamp(0, 1).toDouble();
    p.moving = mag > 0;
    if (mag > 0) {
      final speed = sprint ? 240 : 163;
      p.x = (p.x + dx / mag * speed * dt).clamp(85, 865).toDouble();
      p.y = (p.y + dy / mag * speed * dt).clamp(174, 462).toDouble();
      if (dx != 0) p.face = dx.sign;
    }
    if (input.chip || input.shoot) shoot(input.chip, dy.toDouble());
    if (input.pass) pass();
    // Opposing carriers dribble toward their goal and shoot within range.
    if (owner != null && owner.team != team) {
      final direction = owner.team == 0 ? 1 : -1, target = owner.team == 0 ? 865 : 95;
      final dx = target - owner.x, dy = 315 - owner.y;
      var length = _distance(dx, dy, 0, 0);
      if (length == 0) length = 1;
      owner
        ..x += dx / length * 114 * dt
        ..y += dy / length * 114 * dt
        ..face = direction
        ..moving = true;
      if ((owner.team == 0 ? owner.x > 650 : owner.x < 310) && b.lock == 0) {
        b
          ..owner = null
          ..vx = direction * 440
          ..vy = (315 - owner.y) * 1.4
          ..vz = 0
          ..z = 0
          ..lock = .25;
        events.add('shot');
        notice = 'OPPONENT SHOOTS!';
      }
    }
    // Every off-ball actor supports, marks, or chases a loose ball.
    for (final side in [0, 1]) {
      final others = actors.where((a) => a.team == side && a != p && a != owner).toList();
      final nearest = _nearest(others, b.x, b.y);
      for (final (i, a) in others.indexed) {
        final direction = side == 0 ? 1 : -1;
        double tx, ty, speed = 112;
        if (b.owner == null || side != (owner?.team ?? p.team)) {
          if (a == nearest) {
            tx = b.x;
            ty = b.y;
            speed = 138;
          } else {
            tx = (b.x - direction * (100 + i * 45)).clamp(105, 850).toDouble();
            ty = (b.y + (i.isOdd ? 85 : -85)).clamp(190, 445).toDouble();
          }
        } else {
          final carrier = owner ?? p;
          tx = (carrier.x + direction * (110 + i * 45)).clamp(110, 850).toDouble();
          ty = (carrier.y + (i.isOdd ? 90 : -90)).clamp(190, 445).toDouble();
          speed = 132;
        }
        if (a.id == 'alma' && a != nearest) {
          tx = 850;
          ty = b.y.clamp(264, 378).toDouble();
        }
        final dx = tx - a.x, dy = ty - a.y, length = _distance(dx, dy, 0, 0);
        a.moving = length > 4;
        if (dx != 0) a.face = dx.sign.toInt();
        if (length > 4) {
          final move = min(length, speed * dt);
          a.x += dx / length * move;
          a.y += dy / length * move;
        }
      }
    }
    b.lock = max(0, b.lock - dt);
    final carrier = byId(b.owner);
    if (carrier != null) {
      b
        ..x = carrier.x + (carrier.team == 0 ? 20 : -20)
        ..y = carrier.y
        ..z = 0;
      if (b.lock == 0 && cooldown == 0) {
        final tackler = actors.where((a) => a.team != carrier.team && _distance(a.x, a.y, b.x, b.y) < 24).firstOrNull;
        if (tackler != null) {
          takeBall(tackler);
          events.add('steal');
        }
      }
      return;
    }
    b
      ..x += b.vx * dt
      ..y += b.vy * dt
      ..z = max(0, b.z + b.vz * dt)
      ..vz -= 490 * dt;
    if (b.z == 0) {
      b
        ..vz = 0
        ..vx *= pow(.83, dt)
        ..vy *= pow(.83, dt);
    }
    if (b.y < 168 || b.y > 470) {
      b
        ..y = b.y.clamp(168, 470).toDouble()
        ..vy *= -.8;
      events.add('bounce');
    }
    if (b.x > 890 || b.x < 70) {
      if (b.y > 252 && b.y < 390 && b.z < 65) {
        goal(b.x > 890 ? 0 : 1);
        return;
      }
      b
        ..x = b.x.clamp(70, 890).toDouble()
        ..vx *= -.7;
      events.add('bounce');
      notice = b.z >= 65 ? 'OVER THE BAR!' : 'OFF THE BOARDS!';
    }
    if (b.lock == 0 && b.z < 23) {
      final receiver = _nearest(actors.where((a) => _distance(a.x, a.y, b.x, b.y) < (a.id == 'alma' ? 30 : 26)), b.x, b.y);
      if (receiver != null) {
        takeBall(receiver);
        events.add(receiver.id == 'alma' ? 'save' : 'tackle');
      }
    }
  }
}
