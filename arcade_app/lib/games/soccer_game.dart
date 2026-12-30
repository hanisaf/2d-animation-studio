import 'dart:math';
import 'dart:ui' show Picture, PictureRecorder;

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import '../core/sheet.dart';
import '../core/sound.dart';
import '../core/stage.dart';
import '../core/theme.dart';
import '../models/world_champion.dart';

const _names = {'sami': 'Dr. Sami', 'safadi': 'Professor Safadi', 'housam': 'Housam', 'alma': 'Alma', 'jenna': 'Jenna', 'danny': 'Danny'};

class SoccerGame extends StatefulWidget {
  const SoccerGame({super.key});

  @override
  State<SoccerGame> createState() => _SoccerGameState();
}

class _SoccerGameState extends State<SoccerGame> {
  final _match = SoccerMatch(), _controls = Controls(), _text = CanvasText();
  Sheet? _sheet;
  double _debt = 0;
  MatchState? _seen;

  @override
  void initState() {
    super.initState();
    Sound.warm([
      for (final s in ['kickoff', 'shot', 'chip', 'steal', 'tackle', 'save', 'bounce', 'goal', 'kids-goal', 'fulltime']) 'soccer_$s',
    ]);
  }

  @override
  void dispose() {
    Sound.stop();
    super.dispose();
  }

  Future<void> _start(int team) async {
    final sheet = await Sheet.load('soccer');
    if (!mounted) return;
    Sound.stop();
    setState(() {
      _sheet = sheet;
      _controls.clear();
      _debt = 0;
      _match
        ..reset('sami', team)
        ..start();
    });
  }

  void _pause() => setState(() {
    if (_match.state == MatchState.playing) {
      Sound.stop();
      _match.pause();
    } else {
      _match.resume();
    }
  });

  void _frame(double dt) {
    if (_match.state == MatchState.playing) {
      _debt += dt;
      while (_debt >= 1 / 60) {
        _match.update(
          1 / 60,
          SoccerInput(
            left: _controls['left'],
            right: _controls['right'],
            up: _controls['up'],
            down: _controls['down'],
            sprint: _controls['sprint'],
            pass: _controls['pass'],
            chip: _controls['chip'],
            shoot: _controls['shoot'],
          ),
        );
        for (final event in _match.drainEvents()) {
          Sound.play('soccer_$event');
        }
        _debt -= 1 / 60;
      }
    }
    if (_seen != _match.state) setState(() => _seen = _match.state);
  }

  // Everything that never moves is recorded once.
  late final _pitch = _recordPitch();

  Picture _recordPitch() {
    final recorder = PictureRecorder(), canvas = Canvas(recorder);
    final p = Paint(),
        line = Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2
          ..color = const Color(0xFFC3E5AA);
    void rect(double x, double y, double w, double h, int color) => canvas.drawRect(Rect.fromLTWH(x, y, w, h), p..color = Color(color));
    rect(38, 148, 884, 340, 0xFF1D7460);
    for (var i = 0; i < 10; i++) {
      rect(70 + i * 82, 160, 82, 310, i.isOdd ? 0xFF328A67 : 0xFF2C805D);
    }
    canvas.drawRect(const Rect.fromLTWH(70, 160, 820, 310), line);
    canvas.drawLine(const Offset(480, 160), const Offset(480, 470), line);
    canvas.drawOval(Rect.fromCenter(center: const Offset(480, 315), width: 150, height: 128), line);
    for (final x in [480.0, 160.0, 800.0]) {
      canvas.drawCircle(Offset(x, 315), 3, p..color = const Color(0xFFD7EDC2));
    }
    for (final r in const [Rect.fromLTWH(70, 224, 120, 182), Rect.fromLTWH(770, 224, 120, 182), Rect.fromLTWH(70, 268, 45, 90), Rect.fromLTWH(845, 268, 45, 90)]) {
      canvas.drawRect(r, line);
    }
    final net = Paint()
      ..strokeWidth = 1
      ..color = const Color(0x55D7F1EC);
    final post = Paint()
      ..strokeWidth = 4
      ..color = const Color(0xFFF7F4D9);
    for (final x in [38.0, 890.0]) {
      rect(x, 244, 32, 148, 0x20D7F1EC);
      for (var y = 246.0; y < 393; y += 12) {
        canvas.drawLine(Offset(x, y), Offset(x + 32, y), net);
      }
      for (var xx = x; xx <= x + 32; xx += 8) {
        canvas.drawLine(Offset(xx, 244), Offset(xx, 392), net);
      }
      canvas.drawLine(Offset(x, 244), Offset(x + 32, 244), post);
      canvas.drawLine(Offset(x, 244), Offset(x, 392), post);
      canvas.drawLine(Offset(x + 32, 244), Offset(x + 32, 392), post);
    }
    return recorder.endRecording();
  }

  static final _crowd = () {
    final r = Random(4);
    return [
      for (var i = 0; i < 140; i++) const [Color(0xFFDFB58C), Color(0xFFE0C565), Color(0xFF62BFA8), Color(0xFFA3BACA), Color(0xFFC57583)][r.nextInt(5)],
    ];
  }();

  void _paint(Canvas canvas) {
    final m = _match, p = Paint();
    void rect(double x, double y, double w, double h, int color) => canvas.drawRect(Rect.fromLTWH(x, y, w, h), p..color = Color(color));
    void oval(double x, double y, double rx, double ry, Color color) => canvas.drawOval(Rect.fromCenter(center: Offset(x, y), width: rx * 2, height: ry * 2), p..color = color);
    canvas.translate(0, -44);
    rect(0, 44, 960, 496, 0xFF102F38);
    for (var row = 0; row < 2; row++) {
      rect(0, 64 + row * 22, 960, 18, row.isOdd ? 0xFF224550 : 0xFF193B46);
      for (var i = 0; i < 70; i++) {
        oval(8 + i * 14, 73 + row * 22 + sin(m.clock * 3 + i) * 1.3, 3.5, 4, _crowd[row * 70 + i]);
      }
    }
    // The scoreboard fills the band that carried stadium signs on the web.
    rect(0, 106, 960, 38, 0xFF09282D);
    final seconds = m.time.ceil();
    _text.paint(canvas, 'GROWN-UPS', 392, 125, 18, const Color(0xFF9EE5FF), align: 1, arcade: true);
    _text.paint(canvas, 'KIDS', 568, 125, 18, const Color(0xFFFFBBB8), align: -1, arcade: true);
    _text.paint(canvas, '${m.score[0]}  –  ${m.score[1]}', 480, 124, 28, const Color(0xFFF6D57B), arcade: true);
    _text.paint(canvas, '${seconds ~/ 60}:${'${seconds % 60}'.padLeft(2, '0')}', 740, 125, 22, Palette.paper, arcade: true);
    _text.paint(canvas, 'SPRINT', 130, 125, 12, Palette.mist, align: -1);
    rect(184, 120, 90, 10, 0xFF102F38);
    rect(184, 120, 90 * m.stamina, 10, m.stamina > .25 ? 0xFF62BFA8 : 0xFFFF7F6E);
    canvas.drawPicture(_pitch);
    _text.paint(canvas, m.team == 0 ? 'YOU ATTACK RIGHT' : 'YOU ATTACK LEFT', 480, 507, 13, const Color(0xFFE0CC8C));

    final way = m.team == 0 ? 1.0 : -1.0;
    canvas.drawPath(Path()..addPolygon([Offset(480 + way * 76, 501), Offset(480 + way * 86, 507), Offset(480 + way * 76, 513)], true), p..color = const Color(0xFFE0CC8C));

    for (final a in m.actors..sort((a, b) => a.y.compareTo(b.y))) {
      final mine = a == m.player;
      oval(a.x, a.y + 2, 20, 6, const Color(0x45092C35));
      if (mine) {
        canvas.drawOval(
          Rect.fromCenter(center: Offset(a.x, a.y), width: 48, height: 18),
          Paint()
            ..style = PaintingStyle.stroke
            ..strokeWidth = 2.5
            ..color = const Color(0xFFFFE58E),
        );
      }
      _sheet!.draw(canvas, '${a.id}/${a.moving ? (m.clock * 9).floor() % 4 : 0}', a.x, a.y, flip: a.face < 0);
      final top =
          a.y -
          (a.id == 'alma'
              ? 72
              : a.id == 'danny'
              ? 74
              : 92);
      if (mine) {
        _text.paint(canvas, 'YOU', a.x, top - 2, 13, const Color(0xFFFFE58E), outline: 3);
      } else {
        _text.paint(canvas, _names[a.id]!.split(' ').last.toUpperCase(), a.x, top, 10, a.team == 0 ? const Color(0xFF9EE5FF) : const Color(0xFFFFBBB8), outline: 2);
      }
    }
    final b = m.ball;
    oval(b.x, b.y + 4, 9 + b.z * .02, 3, const Color(0x66092C35));
    canvas.save();
    canvas.translate(b.x, b.y - 8 - b.z);
    canvas.rotate(b.x * .08);
    oval(0, 0, 8.5, 8.5, const Color(0xFF172C35));
    oval(0, 0, 7.5, 7.5, const Color(0xFFFFF9E6));
    for (var i = 0; i < 5; i++) {
      oval(cos(i * pi * 2 / 5) * 5, sin(i * pi * 2 / 5) * 5, 2, 2, const Color(0xFF172C35));
    }
    oval(0, 0, 2.7, 2.7, const Color(0xFF172C35));
    canvas.restore();
    if (m.celebration > 0) {
      rect(200, 195, 560, 105, 0xED082B32);
      _text.paint(canvas, m.notice, 480, 247, 40, const Color(0xFFFFE18A), arcade: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final m = _match, playing = m.state == MatchState.playing, paused = m.state == MatchState.paused;
    return Sideways(
      child: m.state == MatchState.ready
          ? _TeamScreen(onPick: _start)
          : Stage(
              size: const Size(SoccerMatch.width, SoccerMatch.height),
              controls: _controls,
              paint: _paint,
              onFrame: _frame,
              playing: playing,
              canPause: playing || paused,
              onPause: _pause,
              keys: {
                ...moveKeys,
                LogicalKeyboardKey.keyC: 'pass',
                LogicalKeyboardKey.space: 'shoot',
                LogicalKeyboardKey.keyX: 'chip',
                LogicalKeyboardKey.shiftLeft: 'sprint',
                LogicalKeyboardKey.shiftRight: 'sprint',
              },
              steering: Joystick(_controls, enabled: playing),
              actions: ActionPad([
                HoldButton(_controls, 'sprint', 'Sprint', color: const Color(0xFF8FE0C8), enabled: playing),
                HoldButton(_controls, 'pass', 'Pass', color: Palette.sky, enabled: playing),
                HoldButton(_controls, 'chip', 'Chip', enabled: playing),
                HoldButton(_controls, 'shoot', 'Shoot', color: Palette.gold, enabled: playing),
              ]),
              overlay: playing
                  ? null
                  : StageCard(
                      title: paused ? 'Half-time breather' : m.notice,
                      copy: paused
                          ? 'The ball will wait.'
                          : 'Grown-ups ${m.score[0]} – ${m.score[1]} Kids. ${m.score[m.team] > m.score[1 - m.team] ? 'The trophy is yours! Now go play outside.' : 'Time for a rematch?'}',
                      buttons: [
                        FilledButton(onPressed: paused ? _pause : () => _start(m.team), child: Text(paused ? 'Resume' : 'Play again')),
                        if (paused) OutlinedButton(onPressed: () => _start(m.team), child: const Text('Restart')),
                        OutlinedButton(onPressed: () => setState(m.reset), child: const Text('Choose team')),
                      ],
                    ),
            ),
    );
  }
}

class _TeamScreen extends StatelessWidget {
  const _TeamScreen({required this.onPick});
  final void Function(int team) onPick;

  Widget _team(int team, String name, String members, List<String> ids, Color color) => Material(
    color: Palette.night,
    shape: RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(14),
      side: BorderSide(color: color, width: 2),
    ),
    clipBehavior: Clip.antiAlias,
    child: InkWell(
      onTap: () => onPick(team),
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          children: [
            Expanded(
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [for (final id in ids) Flexible(child: Sprite('moods', '$id/happy', flip: team == 1))],
              ),
            ),
            const SizedBox(height: 8),
            Text(name, style: display.copyWith(fontSize: 24, color: color)),
            Text(
              members,
              textAlign: TextAlign.center,
              style: const TextStyle(color: Palette.mist, fontSize: 14),
            ),
          ],
        ),
      ),
    ),
  );

  @override
  Widget build(BuildContext context) => Scaffold(
    body: SafeArea(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(12, 6, 20, 14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                IconButton(
                  tooltip: 'Back to the arcade',
                  onPressed: () => Navigator.maybePop(context),
                  icon: const Icon(Icons.arrow_back, color: Palette.cream),
                ),
                Expanded(
                  child: Text('World Champion', style: display.copyWith(fontSize: 28, color: const Color(0xFFE9CB73))),
                ),
              ],
            ),
            const Padding(
              padding: EdgeInsets.only(left: 12, bottom: 10),
              child: Text('Tap a team to kick off. You control whoever is nearest the ball.', style: TextStyle(color: Palette.mist)),
            ),
            Expanded(
              child: LayoutBuilder(
                builder: (context, box) {
                  final teams = [
                    _team(0, 'Grown-ups', 'Dr. Sami and Professor Safadi', const ['sami', 'safadi'], const Color(0xFF9EE5FF)),
                    _team(1, 'Kids', 'Housam, Danny, Jenna and Alma', const ['housam', 'danny', 'jenna', 'alma'], const Color(0xFFFFBBB8)),
                  ];
                  return Flex(
                    direction: box.maxWidth > box.maxHeight ? Axis.horizontal : Axis.vertical,
                    children: [
                      const SizedBox(width: 12),
                      Expanded(child: SizedBox.expand(child: teams[0])),
                      const SizedBox.square(dimension: 14),
                      Expanded(child: SizedBox.expand(child: teams[1])),
                    ],
                  );
                },
              ),
            ),
          ],
        ),
      ),
    ),
  );
}
