// Damascus Balloon Club simulation, ported from games/balloon/model.js.
import 'dart:math';

class BalloonRound {
  double x = 480, y = 60, vx = 95, vy = 0, player = 480, time = 60, flash = 0;
  int lives = 3, score = 0;

  bool get finished => lives == 0 || time == 0;

  /// Advances the round and returns 'hit', 'miss' or null.
  String? step(double dt, double target) {
    time = max(0, time - dt);
    flash = max(0, flash - dt);
    player = target.clamp(64, 896).toDouble();
    x += vx * dt;
    if (x < 48 || x > 912) {
      vx *= -1;
      x = x.clamp(48, 912).toDouble();
    }
    vy += 330 * dt;
    y += vy * dt;
    if (vy > 0 && y >= 304 && y < 420 && (player - x).abs() < 94) {
      vy = -sqrt(660 * (y - 64));
      final side = x > 650
          ? -1
          : x < 310
          ? 1
          : -vx.sign;
      vx = side * min(235.0, 130.0 + score * 8);
      score++;
      flash = .42;
      return 'hit';
    }
    if (y >= 475) {
      lives--;
      x = 480;
      y = 60;
      vy = 0;
      vx = lives == 1 ? -110 : 110;
      return 'miss';
    }
    return null;
  }
}
