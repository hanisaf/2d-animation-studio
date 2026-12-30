import 'dart:math';

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import '../core/sheet.dart';
import '../core/sound.dart';
import '../core/stage.dart';
import '../core/theme.dart';
import '../models/robo_invaders.dart';

const _heroes = <String, (String, String)>{
  'neptune': ('Neptune', 'Ruler of the seven seas'),
  'jester_fester': ('Jester Fester', 'The last laugh is yours'),
  'safadi': ('Professor Safadi', 'Knowledge is power'),
  'sami': ('Dr. Sami', 'A healthy dose of heroism'),
  'housam': ('Housam', 'Quick feet. Brilliant mind.'),
  'alma': ('Alma', 'Let your rainbow powers shine'),
  'danny': ('Danny', 'Small hero. Big adventure.'),
  'jenna': ('Jenna', 'Creativity takes the crown'),
};
const _rainbow = [Color(0xFFFF5A5A), Color(0xFFFFAF49), Color(0xFFFFE066), Color(0xFF7CFF9B), Color(0xFF7FD3FF), Color(0xFFC9A0FF)];

class RoboGameScreen extends StatefulWidget {
  const RoboGameScreen({super.key});

  @override
  State<RoboGameScreen> createState() => _RoboGameScreenState();
}

class _RoboGameScreenState extends State<RoboGameScreen> {
  final _game = RoboGame(), _controls = Controls(), _text = CanvasText();
  String _hero = 'neptune';
  Sheet? _heroSheet, _robots;
  double _debt = 0;
  Object? _seen;

  static final _stars = () {
    final r = Random(8);
    return [for (var i = 0; i < 65; i++) (r.nextDouble() * 960, r.nextDouble() * 540, .6 + r.nextDouble() * 1.2)];
  }();
  static final _sky = Paint()
    ..shader = const LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0xFF070A1C), Color(0xFF1B1240)]).createShader(const Rect.fromLTWH(0, 0, 960, 540));
  static final _shade = Paint()
    ..shader = const RadialGradient(radius: 1.06, colors: [Color(0x00000000), Color(0x00000000), Color(0x88000000)], stops: [0, .4, 1]).createShader(const Rect.fromLTWH(0, 0, 960, 540));
  static final _glow = Paint()
    ..color = const Color(0xAA7FD3FF)
    ..strokeWidth = 16
    ..strokeCap = StrokeCap.round
    ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 6);

  @override
  void initState() {
    super.initState();
    Sound.warm(const ['robo_shot', 'robo_hit', 'robo_hurt']);
  }

  @override
  void dispose() {
    Sound.stop();
    Sheet.release(_heroes.keys.map((id) => 'hero_$id'));
    super.dispose();
  }

  Future<void> _start() async {
    final sheets = await Future.wait([Sheet.load('hero_$_hero'), Sheet.load('robots')]);
    if (!mounted) return;
    setState(() {
      _heroSheet = sheets[0];
      _robots = sheets[1];
      _controls.clear();
      _game.reset();
      _debt = 0;
    });
  }

  void _pause() => setState(_game.togglePause);

  void _frame(double dt) {
    if (_game.state == RoboState.playing) {
      _debt += dt;
      while (_debt >= 1 / 120) {
        _game.update(1 / 120, left: _controls['left'], right: _controls['right'], fire: _controls['fire']);
        for (final event in _game.events) {
          Sound.play('robo_$event');
        }
        _game.events.clear();
        _debt -= 1 / 120;
      }
    }
    if (_seen != _game.state) setState(() => _seen = _game.state);
  }

  void _paint(Canvas canvas) {
    const field = Rect.fromLTWH(0, 0, 960, 540);
    final g = _game, p = Paint();
    canvas.drawRect(field, _sky);
    for (final (x, y, r) in _stars) {
      canvas.drawCircle(Offset(x, (y + g.time * 12 * r) % 540), r, p..color = Colors.white.withValues(alpha: .4 + r * .2));
    }
    _text.paint(canvas, 'SCORE ${'${g.score}'.padLeft(6, '0')}', 22, 26, 22, Colors.white, align: -1, arcade: true, outline: 4);
    _text.paint(canvas, 'ROBO INVASION', 480, 26, 27, Palette.red, arcade: true, outline: 5);
    _text.paint(canvas, 'WAVE ${'${g.wave}'.padLeft(2, '0')}', 938, 26, 22, Palette.gold, align: 1, arcade: true, outline: 4);
    for (var i = 0; i < 3; i++) {
      _crown(canvas, 26.0 + i * 30, 50, i < g.lives ? Palette.gold : const Color(0x44FFFFFF));
    }
    for (final e in g.invaders) {
      _robots!.draw(canvas, '${((g.time * 7).floor() + e.col) % 4}', e.x, e.y);
    }
    _heroSheet!.draw(canvas, '${(g.time * 12).floor() % 48}', g.player.x, g.player.y);
    p.strokeWidth = 2;
    for (final bolt in g.bolts) {
      canvas.drawLine(Offset(bolt.x, bolt.y + 18), Offset(bolt.x, bolt.y - 9), _glow);
      for (final (i, color) in _rainbow.indexed) {
        final x = bolt.x + (i - 2.5) * 2;
        canvas.drawLine(Offset(x, bolt.y + 21), Offset(x, bolt.y - 12), p..color = color);
      }
    }
    p
      ..style = PaintingStyle.stroke
      ..strokeWidth = 3
      ..color = const Color(0xFFFF4A4A);
    for (final d in g.drops) {
      canvas.drawPath(
        Path()
          ..moveTo(d.x - 4, d.y - 12)
          ..lineTo(d.x + 4, d.y - 5)
          ..lineTo(d.x - 4, d.y + 2)
          ..lineTo(d.x + 4, d.y + 9),
        p,
      );
    }
    if (g.player.immune > 0 && g.state == RoboState.playing) {
      canvas.drawOval(
        Rect.fromCenter(center: Offset(g.player.x, 471), width: 98, height: 96),
        p
          ..strokeWidth = 2
          ..color = const Color(0x667FD3FF),
      );
    }
    p.style = PaintingStyle.fill;
    for (final s in g.sparks) {
      canvas.drawRect(Rect.fromCenter(center: Offset(s.x, s.y), width: 4, height: 4), p..color = Color(s.color).withValues(alpha: min(1, s.life * 2)));
    }
    if (g.invaders.isEmpty && g.state == RoboState.playing) {
      _text.paint(canvas, 'WAVE CLEARED', 480, 250, 44, Palette.gold, arcade: true, outline: 7);
    }
    p.color = const Color(0x16000000);
    for (var y = 0.0; y < 540; y += 4) {
      canvas.drawRect(Rect.fromLTWH(0, y, 960, 1), p);
    }
    canvas.drawRect(field, _shade);
  }

  void _crown(Canvas canvas, double x, double y, Color color) => canvas.drawPath(
    Path()..addPolygon([Offset(x, y + 16), Offset(x - 2, y + 3), Offset(x + 6, y + 9), Offset(x + 11, y), Offset(x + 16, y + 9), Offset(x + 24, y + 3), Offset(x + 22, y + 16)], true),
    Paint()..color = color,
  );

  @override
  Widget build(BuildContext context) {
    final state = _game.state, playing = state == RoboState.playing;
    return Sideways(
      child: state == RoboState.ready
          ? PickerScreen(
              title: 'Robo Invader',
              subtitle: _heroes[_hero]!.$2,
              color: Palette.red,
              picks: [for (final MapEntry(:key, :value) in _heroes.entries) (id: key, name: value.$1, sheet: 'moods', frame: '$key/idle')],
              selected: _hero,
              onSelect: (id) => setState(() => _hero = id),
              buttons: [FilledButton(onPressed: _start, child: Text('Play as ${_heroes[_hero]!.$1}'))],
            )
          : Stage(
              size: const Size(960, 540),
              controls: _controls,
              paint: _paint,
              onFrame: _frame,
              playing: playing,
              canPause: state != RoboState.over,
              onPause: _pause,
              keys: {...moveKeys, LogicalKeyboardKey.space: 'fire'},
              steering: Joystick(_controls, horizontal: true, enabled: playing, size: 116),
              actions: HoldButton(_controls, 'fire', 'ZAP!', color: Palette.gold, size: 84, enabled: playing),
              overlay: playing
                  ? null
                  : StageCard(
                      title: state == RoboState.paused ? 'On a little break.' : 'The robots win. For now.',
                      copy: state == RoboState.paused ? 'Your wave is waiting right here.' : 'You scored ${_game.score} points and reached wave ${_game.wave}.',
                      buttons: [
                        FilledButton(onPressed: state == RoboState.paused ? _pause : _start, child: Text(state == RoboState.paused ? 'Resume' : 'Play again')),
                        if (state == RoboState.paused) OutlinedButton(onPressed: _start, child: const Text('Restart')),
                        OutlinedButton(onPressed: () => setState(() => _game.state = RoboState.ready), child: const Text('Choose hero')),
                      ],
                    ),
            ),
    );
  }
}
