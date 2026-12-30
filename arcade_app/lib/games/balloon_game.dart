import 'dart:math';
import 'dart:ui' as ui;

import 'package:material_ui/material_ui.dart';

import '../core/motion.dart';
import '../core/sheet.dart';
import '../core/stage.dart';
import '../core/theme.dart';
import '../models/balloon.dart';

const _players = {'sami': 'Dr. Sami', 'safadi': 'Professor Safadi', 'housam': 'Housam', 'jenna': 'Jenna', 'alma': 'Alma', 'danny': 'Danny', 'sarah': 'Sarah'};

enum _State { menu, playing, paused, over }

class BalloonGame extends StatefulWidget {
  const BalloonGame({super.key});

  @override
  State<BalloonGame> createState() => _BalloonGameState();
}

class _BalloonGameState extends State<BalloonGame> {
  final _controls = Controls(), _text = CanvasText();
  BalloonRound _round = BalloonRound();
  _State _state = _State.menu;
  String _hero = 'sami';
  String? _note;
  Sheet? _sheet;
  List<ui.Image> _rooms = const [];
  MotionCamera? _camera;
  double _target = 480, _debt = 0;
  bool _dragging = false, _starting = false;

  @override
  void dispose() {
    _camera?.stop();
    for (final room in _rooms) {
      room.dispose();
    }
    super.dispose();
  }

  Future<void> _begin({required bool camera}) async {
    if (_starting) return;
    _starting = true;
    try {
      _sheet = await Sheet.load('balloon');
      if (_rooms.isEmpty) _rooms = await Future.wait([loadImage('assets/arenas/palace_courtyard.webp'), loadImage('assets/arenas/palace_interior.webp')]);
      if (camera && _camera == null) {
        final motion = _camera = MotionCamera((center) {
          if (_state == _State.playing && !_dragging) _target += (64 + center * 832 - _target) * .55;
        });
        try {
          await motion.start();
        } catch (error) {
          debugPrint('Camera unavailable: $error');
          await _stopCamera();
          if (mounted) setState(() => _note = 'The camera isn’t available. Check its permission, or play by touch.');
          return;
        }
      } else if (!camera) {
        await _stopCamera();
      }
      if (!mounted) return await _stopCamera();
      setState(() {
        _note = null;
        _round = BalloonRound();
        _target = 480;
        _debt = 0;
        _controls.clear();
        _state = _State.playing;
      });
    } finally {
      _starting = false;
    }
  }

  Future<void> _stopCamera() async {
    final camera = _camera;
    _camera = null;
    await camera?.stop();
  }

  void _pause() => setState(() => _state = _state == _State.playing ? _State.paused : _State.playing);

  void _menu() {
    _stopCamera();
    setState(() => _state = _State.menu);
  }

  void _frame(double dt) {
    if (_state != _State.playing) return;
    _debt += dt;
    while (_debt >= 1 / 60) {
      final direction = (_controls['right'] ? 1 : 0) - (_controls['left'] ? 1 : 0);
      if (direction != 0) _target = _round.player + direction * 9;
      _round.step(1 / 60, _target);
      _debt -= 1 / 60;
      if (_round.finished) {
        setState(() => _state = _State.over);
        break;
      }
    }
  }

  void _paint(Canvas canvas) {
    final s = _round, p = Paint();
    const field = Rect.fromLTWH(0, 0, 960, 540);
    void oval(double x, double y, double rx, double ry, Paint paint) => canvas.drawOval(Rect.fromCenter(center: Offset(x, y), width: rx * 2, height: ry * 2), paint);
    final room = _rooms[s.time <= 30 ? 1 : 0];
    canvas.drawImageRect(room, Rect.fromLTWH(0, 0, room.width.toDouble(), room.height.toDouble()), field, Paint()..filterQuality = FilterQuality.medium);
    canvas.drawRect(field, p..color = const Color(0x33FFEFD5));
    oval(s.player, 505, 68, 10, p..color = const Color(0x66291634));
    _sheet!.draw(canvas, '$_hero/${s.flash > 0 ? 1 : 0}', s.player, 504.5 - 55 * sin(s.flash / .42 * pi));
    if (s.flash > 0) _text.paint(canvas, '+1', s.player, 262 + s.flash * 70, 40, const Color(0xFFFFDC74), arcade: true, outline: 6);
    canvas.save();
    canvas.translate(s.x, s.y);
    canvas.drawPath(
      Path()
        ..moveTo(0, 40)
        ..cubicTo(18, 62, -20, 61, 0, 84),
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 3
        ..color = Colors.white,
    );
    oval(0, 43, 7, 5, p..color = const Color(0xFFC21641));
    oval(0, 0, 38, 44, Paint()..shader = ui.Gradient.radial(const Offset(-15, -21), 58, const [Color(0xFFFF9382), Color(0xFFFF354B), Color(0xFFB50648)], const [0, .6, 1]));
    oval(
      0,
      0,
      38,
      44,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 3
        ..color = Colors.white,
    );
    oval(-16, -21, 6, 10, p..color = const Color(0x99FFFFFF));
    canvas.restore();
    canvas.drawRRect(RRect.fromLTRBR(12, 12, 322, 62, const Radius.circular(25)), p..color = const Color(0xEF092838));
    _text.paint(canvas, '${s.score}', 62, 37, 30, const Color(0xFFFFDC74), arcade: true);
    _text.paint(canvas, '${s.time.ceil()}s', 148, 37, 28, Palette.paper, arcade: true);
    for (var i = 0; i < 3; i++) {
      final x = 214.0 + i * 34;
      canvas.drawPath(
        Path()
          ..moveTo(x, 49)
          ..cubicTo(x - 22, 34, x - 10, 20, x, 30)
          ..cubicTo(x + 10, 20, x + 22, 34, x, 49),
        p..color = i < s.lives ? const Color(0xFFFF7781) : const Color(0x33FFFFFF),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_state == _State.menu) {
      return Sideways(
        child: PickerScreen(
          title: 'Damascus Balloon Club',
          subtitle: 'Keep the balloon off the floor for 60 seconds.${MotionCamera.supported ? ' Wave at the camera to move; the picture stays on this phone.' : ''}',
          note: _note,
          color: const Color(0xFFFFAC97),
          picks: [for (final MapEntry(:key, :value) in _players.entries) (id: key, name: value, sheet: 'balloon', frame: '$key/0')],
          selected: _hero,
          onSelect: (id) => setState(() => _hero = id),
          buttons: [
            FilledButton(onPressed: () => _begin(camera: false), child: const Text('Play by touch')),
            if (MotionCamera.supported) OutlinedButton(onPressed: () => _begin(camera: true), child: const Text('Play with camera')),
          ],
        ),
      );
    }
    final playing = _state == _State.playing, paused = _state == _State.paused;
    return Sideways(
      child: Stage(
        size: const Size(960, 540),
        controls: _controls,
        paint: _paint,
        onFrame: _frame,
        playing: playing,
        canPause: !(_state == _State.over),
        onPause: _pause,
        keys: moveKeys,
        onFieldPointer: (at) {
          _dragging = at != null;
          if (at != null && playing) _target = at.dx;
        },
        steering: _camera == null ? HoldButton(_controls, 'left', 'Move left', icon: Icons.chevron_left, size: 84, enabled: playing) : null,
        actions: _camera == null ? HoldButton(_controls, 'right', 'Move right', icon: Icons.chevron_right, size: 84, enabled: playing) : null,
        overlay: playing
            ? null
            : StageCard(
                title: paused
                    ? 'Paused'
                    : _round.lives > 0
                    ? 'Time’s up!'
                    : 'Down it goes!',
                copy: paused ? 'The balloon is holding its breath.' : '${_players[_hero]} made ${_round.score} saves.',
                buttons: [
                  FilledButton(
                    onPressed: paused ? _pause : () => _begin(camera: _camera != null),
                    child: Text(paused ? 'Resume' : 'Play again'),
                  ),
                  OutlinedButton(onPressed: _menu, child: const Text('Choose player')),
                ],
              ),
      ),
    );
  }
}
