import 'dart:convert';
import 'dart:math';
import 'dart:ui' as ui;

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import '../core/sheet.dart';
import '../core/sound.dart';
import '../core/stage.dart';
import '../core/theme.dart';
import '../models/family_fighter.dart';

/// Frame count, seconds and whether a move loops.
typedef _Clip = ({int count, double length, bool loops});

class FighterGame extends StatefulWidget {
  const FighterGame({super.key});

  @override
  State<FighterGame> createState() => _FighterGameState();
}

class _FighterGameState extends State<FighterGame> {
  final _game = Tournament(), _controls = Controls(), _text = CanvasText();
  String _hero = fighterNames.keys.first;
  Map<String, _Clip> _clips = const {};
  Sheet? _heroSheet, _rivalSheet;
  ui.Image? _arena;
  int _ready = -1;
  bool _loading = false;
  Object? _error;
  double _debt = 0;
  Object? _seen;

  @override
  void initState() {
    super.initState();
    _game.onEvent = (event) => Sound.play('fight_$event');
    Sound.warm([
      for (final s in ['punch', 'kick', 'special', 'hit', 'block', 'jump', 'start', 'win', 'lose', 'draw']) 'fight_$s',
    ]);
  }

  @override
  void dispose() {
    Sound.stop();
    Sheet.release(fighterNames.keys.map((id) => 'fighter_$id'));
    _arena?.dispose();
    super.dispose();
  }

  void _start() => setState(() {
    Sound.stop();
    _controls.clear();
    _debt = 0;
    _ready = -1;
    _error = null;
    _game.start(_hero);
  });

  /// Loads the rival and arena for the current match, dropping the previous rival's sheet.
  Future<void> _prepare() async {
    if (_loading) return;
    _loading = true;
    final index = _game.index, rival = _game.opponents[index], hero = _game.hero!, arena = _game.arena.id;
    try {
      if (_clips.isEmpty) {
        final data = jsonDecode(await rootBundle.loadString('assets/sheets/fighter_moves.json')) as Map<String, dynamic>;
        _clips = {
          for (final MapEntry(:key, value: [count as num, length as num, loops as num]) in data.entries.cast<MapEntry<String, dynamic>>())
            key: (count: count.toInt(), length: length.toDouble(), loops: loops == 1),
        };
      }
      Sheet.release(fighterNames.keys.where((id) => id != hero && id != rival).map((id) => 'fighter_$id'));
      final sheets = await Future.wait([Sheet.load('fighter_$hero'), Sheet.load('fighter_$rival')]);
      final image = await loadImage('assets/arenas/$arena.webp');
      if (!mounted) return image.dispose();
      setState(() {
        _heroSheet = sheets[0];
        _rivalSheet = sheets[1];
        _arena?.dispose();
        _arena = image;
        // A restart may have changed the match while this one was loading.
        if (_game.hero == hero && _game.index == index && _game.arena.id == arena) _ready = index;
      });
    } catch (error) {
      if (mounted) setState(() => _error = error);
    } finally {
      _loading = false;
    }
  }

  void _pause() => setState(() {
    Sound.stop();
    _game.pause();
  });

  void _frame(double dt) {
    final g = _game;
    if (!g.finished && _ready != g.index) {
      if (_error == null) _prepare();
      return;
    }
    if (g.state != FightState.paused) {
      _debt += dt;
      while (_debt >= 1 / 60 && !g.finished && _ready == g.index) {
        g.update(
          1 / 60,
          FighterInput(
            left: _controls['left'],
            right: _controls['right'],
            jump: _controls['up'],
            crouch: _controls['down'],
            block: _controls['block'],
            punch: _controls['punch'],
            kick: _controls['kick'],
            special: _controls['special'],
          ),
        );
        _debt -= 1 / 60;
      }
    }
    final now = (g.state, g.resultTime.ceil(), g.index);
    if (now == _seen) return;
    final before = (_seen as (FightState, int, int)?)?.$1;
    setState(() => _seen = now);
    if (before == g.state || before == FightState.paused) return;
    if (g.state == FightState.fight) Sound.play('fight_start');
    if (g.showingResult) {
      Sound.play(
        g.winner == 0
            ? 'fight_win'
            : g.winner == 1
            ? 'fight_lose'
            : 'fight_draw',
      );
    }
    if (g.finished) Sound.play(g.state == FightState.champion ? 'fight_champion' : 'fight_win');
  }

  String _frameFor(Fighter f) {
    final clip = _clips[f.move]!;
    final i = clip.loops ? (f.moveTime % clip.length / clip.length * clip.count).floor() : (f.moveTime / clip.length * (clip.count - 1)).round();
    return '${f.move}/${min(i, clip.count - 1)}';
  }

  void _paint(Canvas canvas) {
    final g = _game, arena = _arena;
    if (arena == null || _clips.isEmpty) return;
    final p = Paint();
    void rect(double x, double y, double w, double h, int color) => canvas.drawRect(Rect.fromLTWH(x, y, w, h), p..color = Color(color));
    canvas.drawImageRect(arena, Rect.fromLTWH(0, 0, arena.width.toDouble(), arena.height.toDouble()), const Rect.fromLTWH(0, 0, 960, 540), Paint()..filterQuality = FilterQuality.medium);
    const cream = Color(0xFFFFF3DB), gold = Color(0xFFFFE096);
    _text.paint(canvas, g.arena.name.toUpperCase(), 480, 18, 14, cream, outline: 3);
    if (_ready != g.index && !g.finished) return;
    for (final (i, f) in g.fighters.indexed) {
      final x = i == 1 ? 550.0 : 40.0, edge = i == 1 ? 920.0 : 40.0, align = i == 1 ? 1 : -1;
      rect(x - 3, 63, 376, 30, 0xFF131222);
      final health = 370 * f.hp / 100;
      rect(
        i == 1 ? x + 370 - health : x,
        66,
        health,
        24,
        f.hp < 25
            ? 0xFFFF706A
            : i == 1
            ? 0xFFFA9472
            : 0xFF74DFCC,
      );
      _text.paint(canvas, fighterNames[f.id]!, edge, 46, 20, cream, align: align, arcade: true, outline: 4);
      rect(x, 97, 370, 7, 0xFF131222);
      rect(i == 1 ? x + 370 * (1 - f.energy / 100) : x, 97, 370 * f.energy / 100, 7, f.energy >= 40 ? 0xFFA18BFF : 0xFF5D5385);
      for (var w = 0; w < 2; w++) {
        final center = Offset(i == 1 ? 911.0 - w * 24 : 49.0 + w * 24, 119);
        canvas.drawCircle(center, 9, p..color = Palette.ink);
        canvas.drawCircle(center, 6.5, p..color = w < g.wins[i] ? gold : const Color(0xFF4A4660));
      }
      (i == 0 ? _heroSheet! : _rivalSheet!).draw(canvas, _frameFor(f), f.x, 420 - f.y, flip: f.facing < 0);
    }
    _text.paint(canvas, '${g.timer.ceil()}'.padLeft(2, '0'), 480, 76, 40, gold, arcade: true, outline: 6);
    _text.paint(canvas, 'ROUND ${g.round}', 480, 112, 13, cream, outline: 3);
    final hit = g.lastHit;
    if (g.flash > 0 && hit != null) {
      final color = hit.blocked ? const Color(0xFF80E9FF) : gold;
      canvas.drawCircle(
        Offset(hit.x, 330 - hit.y),
        max(4, 32 * (1 - g.flash / .16)),
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 5
          ..color = color,
      );
      _text.paint(canvas, hit.blocked ? 'BLOCK' : 'POW!', hit.x, 278 - hit.y, 26, color, arcade: true, outline: 5);
    }
    if (g.state == FightState.intro) {
      rect(190, 195, 580, 112, 0xDD17172B);
      _text.paint(canvas, 'ROUND ${g.round}', 480, 234, 46, gold, arcade: true);
      _text.paint(canvas, '${fighterNames[g.hero]}  vs  ${fighterNames[g.opponents[g.index]]}', 480, 280, 20, cream);
    }
  }

  Widget? _overlay() {
    final g = _game,
        again = [OutlinedButton(onPressed: _start, child: const Text('Restart')), OutlinedButton(onPressed: () => setState(() => g.state = FightState.select), child: const Text('Choose fighter'))];
    if (_error != null) {
      return StageCard(
        title: 'The arena didn’t load.',
        copy: 'Try again, or pick another fighter.',
        buttons: [
          FilledButton(onPressed: () => setState(() => _error = null), child: const Text('Try again')),
          again.last,
        ],
      );
    }
    if (g.state == FightState.paused) {
      return StageCard(
        title: 'Take a breather',
        copy: 'Rival ${g.index + 1} of 12. Special attacks cost 40 energy, and blocking cuts damage.',
        buttons: [
          FilledButton(onPressed: _pause, child: const Text('Resume')),
          ...again,
        ],
      );
    }
    if (g.finished) {
      return StageCard(
        title: g.state == FightState.champion ? 'Family champion!' : 'Tournament complete!',
        copy: '${g.matchVictories} wins and ${12 - g.matchVictories} losses against all twelve rivals.',
        buttons: [
          FilledButton(onPressed: _start, child: const Text('Fight again')),
          again.last,
        ],
      );
    }
    if (_ready != g.index) return const Center(child: CircularProgressIndicator(color: Palette.gold));
    if (!g.showingResult) return null;
    final next = g.state == FightState.roundEnd
        ? (g.winner == -1 ? 'Replay' : 'Next round')
        : g.index == 11
        ? 'Results'
        : 'Next rival';
    // Kept to the top so the victory and defeat poses stay visible.
    return IgnorePointer(
      child: Align(
        alignment: const Alignment(0, -.28),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 10),
          decoration: BoxDecoration(color: Palette.ink.withValues(alpha: .86), borderRadius: BorderRadius.circular(10)),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(g.message, style: display.copyWith(fontSize: 26, color: Palette.gold)),
              Text('$next in ${g.resultTime.ceil()}…', style: const TextStyle(fontSize: 15)),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final g = _game, active = !g.finished && g.state != FightState.paused && g.state != FightState.select;
    return Sideways(
      child: g.state == FightState.select
          ? PickerScreen(
              title: 'Family Fighter',
              subtitle: 'Win two rounds to take a match. Twelve rivals are waiting.',
              color: const Color(0xFF80DFCF),
              picks: [for (final MapEntry(:key, :value) in fighterNames.entries) (id: key, name: value, sheet: 'portraits', frame: 'fight/$key')],
              selected: _hero,
              onSelect: (id) => setState(() => _hero = id),
              buttons: [FilledButton(onPressed: _start, child: Text('Fight as ${fighterNames[_hero]}'))],
            )
          : Stage(
              size: const Size(960, 540),
              controls: _controls,
              paint: _paint,
              onFrame: _frame,
              playing: active,
              canPause: !g.finished,
              onPause: _pause,
              keys: {
                ...moveKeys,
                for (final k in [LogicalKeyboardKey.keyJ, LogicalKeyboardKey.keyZ]) k: 'punch',
                for (final k in [LogicalKeyboardKey.keyK, LogicalKeyboardKey.keyX]) k: 'kick',
                for (final k in [LogicalKeyboardKey.keyL, LogicalKeyboardKey.keyC]) k: 'special',
                LogicalKeyboardKey.space: 'block',
              },
              steering: Joystick(_controls, enabled: active),
              actions: ActionPad([
                HoldButton(_controls, 'special', 'Special', color: const Color(0xFFBBA9FF), enabled: active),
                HoldButton(_controls, 'block', 'Block', color: Palette.sky, enabled: active),
                HoldButton(_controls, 'punch', 'Punch', enabled: active),
                HoldButton(_controls, 'kick', 'Kick', color: const Color(0xFFFA9472), enabled: active),
              ]),
              overlay: _overlay(),
            ),
    );
  }
}
