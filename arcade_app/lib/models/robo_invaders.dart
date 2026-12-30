// Robo Invader simulation, ported from games/robo-invaders/model.js.
import 'dart:math';

enum RoboState { ready, playing, paused, over }

class RoboPlayer {
  double x = RoboGame.width / 2, y = 516, immune = 1.5;
}

class Invader {
  Invader(this.x, this.y, this.row, this.col);
  double x, y;
  final int row, col;
}

class Bolt {
  Bolt(this.x, this.y);
  double x, y;
}

class RobotDrop {
  RobotDrop(this.x, this.y, this.speed);
  double x, y;
  final double speed;
}

class Spark {
  Spark(this.x, this.y, this.vx, this.vy, this.color);
  double x, y, life = .5;
  final double vx, vy;
  final int color;
}

class RoboGame {
  RoboGame([double Function()? random]) : random = random ?? Random().nextDouble {
    reset();
    state = RoboState.ready;
  }

  static const double width = 960, height = 540;
  final double Function() random;

  RoboState state = RoboState.ready;
  int score = 0, lives = 3, wave = 1, direction = 1;
  double time = 0, cooldown = 0, nextWave = 0, fireTimer = 1.2;
  RoboPlayer player = RoboPlayer();
  List<String> events = [];
  List<Invader> invaders = [];
  List<Bolt> bolts = [];
  List<RobotDrop> drops = [];
  List<Spark> sparks = [];

  void reset() {
    state = RoboState.playing;
    score = 0;
    lives = 3;
    wave = 1;
    time = 0;
    player = RoboPlayer();
    cooldown = 0;
    events = [];
    bolts = [];
    drops = [];
    sparks = [];
    spawn();
  }

  void spawn() {
    invaders = [
      for (var row = 0; row < 3; row++)
        for (var col = 0; col < 6; col++) Invader(240 + col * 96, 150 + row * 84, row, col),
    ];
    direction = 1;
    fireTimer = 1.2;
    nextWave = 0;
    player.immune = max(player.immune, 1.5);
  }

  void burst(double x, double y, int color) {
    for (var i = 0; i < 12; i++) {
      final angle = i / 12 * pi * 2;
      sparks.add(Spark(x, y, cos(angle) * 110, sin(angle) * 110, color));
    }
  }

  void hurt() {
    if (player.immune > 0 || state != RoboState.playing) return;
    events.add('hurt');
    lives--;
    player.immune = 2;
    burst(player.x, 473, 0xFFFF8B9C);
    if (lives == 0) state = RoboState.over;
  }

  void togglePause() {
    if (state == RoboState.playing) {
      state = RoboState.paused;
    } else if (state == RoboState.paused) {
      state = RoboState.playing;
    }
  }

  void update(double dt, {bool left = false, bool right = false, bool fire = false}) {
    if (state != RoboState.playing) return;
    time += dt;
    player.immune = max(0, player.immune - dt);
    player.x = (player.x + ((right ? 1 : 0) - (left ? 1 : 0)) * 360 * dt).clamp(60, width - 60).toDouble();
    cooldown -= dt;
    if (fire && cooldown <= 0) {
      events.add('shot');
      bolts.add(Bolt(player.x + 38, player.y - 122));
      cooldown = .22;
    }
    for (final bolt in bolts) {
      bolt.y -= 650 * dt;
      final hit = invaders.indexWhere((e) => (e.x - bolt.x).abs() < 26 && bolt.y > e.y - 78 && bolt.y < e.y + 5);
      if (hit >= 0) {
        final target = invaders.removeAt(hit);
        bolt.y = -100;
        events.add('hit');
        score += 350;
        burst(target.x, target.y - 28, 0xFFFFE066);
      }
    }
    bolts.removeWhere((b) => b.y <= -20);
    if (invaders.isNotEmpty) {
      final speed = 21 + (wave - 1) * 8 + (18 - invaders.length) * 2.6;
      final movement = direction * speed * dt;
      if (invaders.any((e) => e.x + movement < 50 || e.x + movement > width - 50)) {
        direction *= -1;
        for (final e in invaders) {
          e.y += 22;
        }
      } else {
        for (final e in invaders) {
          e.x += movement;
        }
      }
      if (invaders.any((e) => e.y >= 414)) state = RoboState.over;
      fireTimer -= dt;
      if (fireTimer <= 0) {
        // Only the lowest surviving robot in each column can fire.
        final front = invaders.where((e) => !invaders.any((o) => o.col == e.col && o.y > e.y)).toList();
        final shooter = front[(random() * front.length).floor()];
        drops.add(RobotDrop(shooter.x, shooter.y, min(350, 175 + wave * 14)));
        fireTimer = max(.24, 1.05 - wave * .065) * (.7 + random() * .6);
      }
    } else {
      nextWave += dt;
      if (nextWave > 1.8) {
        wave++;
        drops = [];
        bolts = [];
        spawn();
      }
    }
    for (final drop in drops) {
      drop.y += drop.speed * dt;
      if ((drop.x - player.x).abs() < 29 && drop.y > 433 && drop.y < 516) {
        hurt();
        drop.y = height + 30;
      }
    }
    drops.removeWhere((d) => d.y >= height + 20);
    for (final p in sparks) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    sparks.removeWhere((p) => p.life <= 0);
  }
}
