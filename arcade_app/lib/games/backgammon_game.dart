import 'dart:async';
import 'dart:math';
import 'dart:ui' as ui;

import 'package:material_ui/material_ui.dart' hide Step;

import '../core/sheet.dart';
import '../core/sound.dart';
import '../core/table.dart';
import '../core/theme.dart';
import '../models/backgammon.dart' as rules;
import '../models/backgammon.dart' show Position, Step, entry, pips;

const _color = Color(0xFF86DDBF);

typedef _Rival = ({String name, String style, List<String> lines});

const _rivals = <String, _Rival>{
  'sami': (
    name: 'Dr. Sami',
    style: 'Defensive. Keeps checkers paired to avoid hits.',
    lines: [
      'My prescription? A little friendly competition.',
      'Checking the pulse of this position…',
      'I like my checkers in pairs.',
      'A clean bill of health for your game!',
      'A rematch might be just the cure.',
    ],
  ),
  'safadi': (
    name: 'Prof. Safadi',
    style: 'Balanced. Builds blocks and takes chances to hit.',
    lines: ['One quick game. Then we both go outside.', 'Give me a moment to count…', 'A lone checker is an invitation.', 'Well played. Class dismissed!', 'Shall we review the evidence?'],
  ),
  'sarah': (
    name: 'Sarah',
    style: 'Aggressive. Goes after lone checkers, even at a risk.',
    lines: ['Your serve. Let’s see that roll.', 'Where can I land a hit?', 'Leaving that one alone? Bold.', 'Okay, that was a nice finish.', 'Game point! Up for another?'],
  ),
  'local': (name: 'Wine', style: 'Take turns on this phone. Player one is ivory and player two is wine.', lines: []),
};

enum _Phase { opening, roll, move, offer, over }

class BackgammonGame extends StatefulWidget {
  const BackgammonGame({super.key});

  @override
  State<BackgammonGame> createState() => _BackgammonGameState();
}

class _BackgammonGameState extends State<BackgammonGame> with SingleTickerProviderStateMixin, WidgetsBindingObserver {
  final _random = Random();
  late final AnimationController _slide = AnimationController(vsync: this);
  Timer? _timer;

  String _mode = 'sami';
  bool _easy = false;
  int _target = 1;

  Position _p = Position.start();
  int _side = 1, _cube = 1, _owner = 0;
  _Phase _phase = _Phase.opening;
  bool _openingRoll = false, _crawford = false, _usedCrawford = false, _dialog = false, _away = false;
  List<int> _dice = [], _remaining = [];
  final List<({Position p, List<int> remaining})> _undo = [];
  int? _selected;
  Map<int, int> _scores = {1: 0, -1: 0};
  String _result = '', _lastStep = '';
  Step? _hint;

  /// The checker in flight, for the board painter.
  ({Step step, int side})? _flight;

  bool get _local => _mode == 'local';
  String _name(int side) => side == 1 ? (_local ? 'Ivory' : 'You') : _rivals[_mode]!.name;
  int get _actor => _phase == _Phase.offer ? -_side : _side;
  bool get _auto => !_local && _actor == -1 && _phase != _Phase.opening && _phase != _Phase.over;
  int _advantage(int side) => pips(_p, -side) - pips(_p, side) + 6 * (_p.bar[-side] - _p.bar[side]);
  bool get _canDouble => _target > 1 && !_crawford && (_owner == 0 || _owner == _side) && _scores[_side]! + _cube < _target;
  List<List<Step>> get _lines => rules.turns(_p, _side, _remaining);
  List<Step> get _moves => _phase == _Phase.move && !_auto
      ? {
          for (final l in _lines)
            if (l.isNotEmpty) l.first,
        }.toList()
      : const [];

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    Sound.warm(const ['dice']);
    _slide.addStatusListener((status) {
      if (status == AnimationStatus.completed) setState(() => _flight = null);
    });
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _timer?.cancel();
    _slide.dispose();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    _away = state != AppLifecycleState.resumed;
    _schedule();
  }

  /// Queues the rival's next action. Dialogs and backgrounding hold it.
  void _schedule() {
    _timer?.cancel();
    if (!_auto || _dialog || _away) return;
    _timer = Timer(const Duration(milliseconds: 720), () {
      switch (_phase) {
        case _Phase.offer:
          _advantage(-_side) < -30 ? _finish(0) : _accept();
        case _Phase.roll:
          _canDouble && _advantage(_side) > 18 ? _offer() : _roll();
        case _Phase.move:
          final lines = _lines;
          lines.first.isEmpty ? _pass() : _play(rules.choose(_p, _side, lines, easy: _easy, style: _mode).first);
        case _Phase.opening || _Phase.over:
          break;
      }
    });
  }

  void _update(VoidCallback change) {
    setState(change);
    _schedule();
  }

  void _turn(_Phase phase) {
    _phase = phase;
    _dice = [];
    _remaining = [];
    _undo.clear();
    _selected = null;
    _hint = null;
    _lastStep = '';
  }

  void _restart() {
    _scores = {1: 0, -1: 0};
    _usedCrawford = false;
    _nextGame();
  }

  void _nextGame() => _update(() {
    _crawford = _target > 1 && !_usedCrawford && _scores.values.contains(_target - 1);
    _usedCrawford |= _crawford;
    _p = Position.start();
    _cube = 1;
    _owner = 0;
    _side = 1;
    _turn(_Phase.opening);
  });

  void _roll() {
    Sound.play('dice');
    _update(() {
      _openingRoll = _phase == _Phase.opening;
      final a = _random.nextInt(6) + 1;
      var b = _random.nextInt(6) + 1;
      if (_openingRoll) {
        while (a == b) {
          b = _random.nextInt(6) + 1;
        }
        _side = a > b ? 1 : -1;
      }
      _dice = a == b ? [a, a, a, a] : [a, b];
      _remaining = _dice.toList();
      _phase = _Phase.move;
    });
  }

  String _notation(Step m) => '${m.from == entry(_side) ? 'Bar' : m.from} → ${m.to == entry(-_side) ? 'Off' : m.to}';

  void _play(Step m) {
    _update(() {
      _undo.add((p: _p, remaining: _remaining.toList()));
      _lastStep = _notation(m);
      _p = rules.move(_p, _side, m);
      _remaining.remove(m.die);
      _selected = null;
      _hint = null;
      _flight = (step: m, side: _side);
      _slide
        ..duration = Duration(
          milliseconds: MediaQuery.disableAnimationsOf(context)
              ? 1
              : _auto
              ? 400
              : 240,
        )
        ..forward(from: 0);
    });
    if (_p.off[_side] == 15) _finish(rules.multiplier(_p, _side));
  }

  void _finish(int factor) {
    final points = _cube * max<int>(1, factor);
    _update(() {
      _scores[_side] = _scores[_side]! + points;
      final winner = _side == 1 && !_local ? 'You win!' : '${_name(_side)} wins!';
      _result = '$winner ${const ['Double declined', 'All checkers off', 'Gammon', 'Backgammon'][factor]} · +$points ${points == 1 ? 'point' : 'points'}';
      _turn(_Phase.over);
    });
  }

  void _pass() => _update(() {
    _side = -_side;
    _turn(_Phase.roll);
  });
  void _accept() => _update(() {
    _owner = -_side;
    _cube *= 2;
    _turn(_Phase.roll);
  });
  void _offer() => _update(() => _turn(_Phase.offer));

  void _tapPoint(int point) {
    final moves = _moves;
    final landing = moves.where((m) => m.from == _selected && m.to == point).toList();
    if (landing.isNotEmpty) {
      // When either die bears a checker off, spend the smaller one first.
      landing.sort((a, b) => a.die - b.die);
      return _play(landing.first);
    }
    if (!moves.any((m) => m.from == point)) return;
    setState(() {
      _hint = null;
      _selected = _selected == point ? null : point;
    });
  }

  Future<void> _setup() async {
    _dialog = true;
    _timer?.cancel();
    final choice = await showDialog<(String, bool, int)>(context: context, builder: (_) => _SetupDialog(_mode, _easy, _target));
    _dialog = false;
    if (!mounted) return;
    if (choice == null) return _schedule();
    final (mode, easy, target) = choice;
    _mode = mode;
    _easy = easy;
    _target = target;
    _restart();
  }

  Future<void> _help() async {
    _dialog = true;
    _timer?.cancel();
    await showDialog<void>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text('How to play', style: display.copyWith(fontSize: 24)),
        content: const SingleChildScrollView(
          child: Text(
            'Ivory moves from 24 down to 1. Wine moves the other way.\n\n'
            'Tap a highlighted checker, then a highlighted landing point. Each die is one move, and doubles give you four. You must use both dice when you can.\n\n'
            'Land on a lone rival checker to send it to the bar. A checker on the bar has to come back in before anything else moves.\n\n'
            'Once all your checkers are in your last six points, bear them off into the tray on the right. First to clear all 15 wins. A gammon counts double and a backgammon triple.\n\n'
            'In a match, you can offer to double the stakes before you roll. Declining gives up the game at the current stakes.',
            style: TextStyle(fontSize: 15, height: 1.45),
          ),
        ),
        actions: [FilledButton(onPressed: () => Navigator.pop(context), child: const Text('Got it'))],
      ),
    );
    _dialog = false;
    if (mounted) _schedule();
  }

  String get _message {
    final who = _name(_side) == 'You' ? 'Your turn' : _name(_side);
    switch (_phase) {
      case _Phase.opening:
        return _local ? 'High die starts. Roll one die each.' : 'You play ivory. High die starts.';
      case _Phase.over:
        return _result;
      case _Phase.offer:
        return '${_name(_side)} offered ×${_cube * 2}. ${_name(-_side)} to decide.';
      case _Phase.roll:
        return '$who · ${_side == 1 ? 'Ivory moves 24 → 1' : 'Wine moves 1 → 24'}';
      case _Phase.move:
        if (_auto) return _lastStep.isEmpty ? '$who is thinking…' : '$who played $_lastStep';
        final hint = _hint;
        if (hint != null) return 'Try ${_notation(hint)}, using the ${hint.die}.';
        if (_moves.isEmpty) return _remaining.isEmpty ? '$who · Turn complete' : '$who · No legal moves left';
        return '$who · ${_selected != null
            ? 'Choose where to land'
            : _p.bar[_side] > 0
            ? 'Come in from the bar'
            : 'Tap a checker'}';
    }
  }

  List<Widget> get _buttons {
    Widget main(String label, VoidCallback onTap) => FilledButton(onPressed: onTap, child: Text(label));
    Widget other(String label, VoidCallback onTap) => OutlinedButton(onPressed: onTap, child: Text(label));
    if (_auto) return const [];
    switch (_phase) {
      case _Phase.opening:
        return [main('Roll to start', _roll), if (_scores[1] == 0 && _scores[-1] == 0) other('Choose opponent', _setup)];
      case _Phase.over:
        final won = _scores[_side]! >= _target;
        return [main(won ? 'Play again' : 'Next game', won ? _restart : _nextGame), if (won) other('Choose opponent', _setup)];
      case _Phase.offer:
        return [main('Accept', _accept), other('Decline', () => _finish(0))];
      case _Phase.roll:
        return [main('Roll dice', _roll), if (_canDouble) other('Double to ×${_cube * 2}', _offer)];
      case _Phase.move:
        return [
          if (_moves.isEmpty) main('End turn', _pass),
          if (_moves.isNotEmpty)
            other(
              'Hint',
              () => setState(() {
                final step = rules.choose(_p, _side, _lines).first;
                _hint = step;
                _selected = step.from;
              }),
            ),
          if (_undo.isNotEmpty)
            other(
              'Undo',
              () => _update(() {
                final last = _undo.removeLast();
                _p = last.p;
                _remaining = last.remaining;
                _selected = null;
                _hint = null;
                _flight = null;
              }),
            ),
        ];
    }
  }

  Widget _player(int side) {
    final active = _phase != _Phase.opening && _phase != _Phase.over && _actor == side;
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
        decoration: BoxDecoration(
          color: Palette.night,
          borderRadius: BorderRadius.circular(8),
          border: Border.all(color: active ? _color : Palette.line, width: active ? 2 : 1),
        ),
        child: Row(
          children: [
            Container(
              width: 18,
              height: 18,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: side == 1 ? _ivory : _wine,
                border: Border.all(color: Palette.paper, width: 1.5),
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    _name(side),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 15),
                  ),
                  Text('${pips(_p, side)} pips · ${_p.off[side]} off', style: const TextStyle(color: Palette.mist, fontSize: 12.5)),
                ],
              ),
            ),
            if (_target > 1) Text('${_scores[side]}', style: display.copyWith(fontSize: 24)),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final moves = _moves, rival = _rivals[_mode]!;
    final line = _phase == _Phase.opening
        ? 0
        : _phase == _Phase.over
        ? (_side == 1 ? 3 : 4)
        : _auto
        ? 1
        : 2;
    return TablePage(
      title: 'Backgammon',
      color: _color,
      sound: true,
      boardAspect: MediaQuery.orientationOf(context) == Orientation.portrait ? .85 : null,
      actions: [
        IconButton(tooltip: 'How to play', onPressed: _help, icon: const Icon(Icons.help_outline)),
        IconButton(tooltip: 'New game', onPressed: _setup, icon: const Icon(Icons.tune)),
      ],
      board: LayoutBuilder(
        builder: (context, box) {
          final layout = _Layout(Size(box.maxWidth, min(box.maxHeight, box.maxWidth * 1.18)));
          final painter = _BoardPainter(
            layout: layout,
            p: _p,
            sources: {for (final m in moves) m.from},
            targets: {
              for (final m in moves)
                if (m.from == _selected) m.to,
            },
            selected: _selected,
            side: _side,
            dice: _phase == _Phase.opening ? const [5, 3] : _dice,
            remaining: _phase == _Phase.opening ? const [5, 3] : _remaining,
            faded: _phase == _Phase.opening,
            splitDice: _phase == _Phase.opening || _openingRoll,
            flight: _flight,
            slide: _slide,
          );
          return Align(
            alignment: Alignment.topCenter,
            child: GestureDetector(
              onTapUp: (tap) {
                final point = layout.hit(tap.localPosition, _side);
                if (point != null) _tapPoint(point);
              },
              child: Semantics(
                label: 'Backgammon board. $_message',
                child: RepaintBoundary(
                  child: CustomPaint(size: layout.size, painter: painter),
                ),
              ),
            ),
          );
        },
      ),
      panel: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Semantics(
            liveRegion: true,
            child: Text(_message, style: display.copyWith(fontSize: 19, color: _phase == _Phase.over ? Palette.gold : Palette.paper)),
          ),
          const SizedBox(height: 10),
          SizedBox(
            height: 48,
            child: Row(
              children: [
                for (final (i, b) in _buttons.indexed) ...[if (i > 0) const SizedBox(width: 10), Expanded(child: b)],
              ],
            ),
          ),
          const SizedBox(height: 12),
          Row(children: [_player(1), const SizedBox(width: 10), _player(-1)]),
          if (_target > 1)
            Padding(
              padding: const EdgeInsets.only(top: 8),
              child: Text(
                'First to $_target · ${_crawford ? 'Crawford game, no doubling' : 'Cube ×$_cube${_owner == 0 ? '' : ', held by ${_name(_owner)}'}'}',
                style: const TextStyle(color: Palette.mist, fontSize: 14),
              ),
            ),
          if (!_local) ...[
            const SizedBox(height: 12),
            Row(
              children: [
                Bust('portraits', 'table/$_mode/${_auto ? 1 : 0}'),
                const SizedBox(width: 12),
                Expanded(
                  child: Text('“${line == 2 && _p.bar[1] > 0 ? 'First, back in from the bar.' : rival.lines[line]}”', style: const TextStyle(fontSize: 15, height: 1.35, color: Palette.cream)),
                ),
              ],
            ),
          ],
        ],
      ),
    );
  }
}

class _SetupDialog extends StatefulWidget {
  const _SetupDialog(this.mode, this.easy, this.target);
  final String mode;
  final bool easy;
  final int target;

  @override
  State<_SetupDialog> createState() => _SetupDialogState();
}

class _SetupDialogState extends State<_SetupDialog> {
  late String _mode = widget.mode;
  late bool _easy = widget.easy;
  late int _target = widget.target;

  @override
  Widget build(BuildContext context) => AlertDialog(
    title: Text('New game', style: display.copyWith(fontSize: 26)),
    content: SingleChildScrollView(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Choices(
            label: 'Opponent',
            options: {for (final MapEntry(:key, :value) in _rivals.entries) key: key == 'local' ? 'Two players' : value.name},
            value: _mode,
            onChanged: (v) => setState(() => _mode = v),
          ),
          const SizedBox(height: 8),
          Text(_rivals[_mode]!.style, style: const TextStyle(color: Palette.cream, fontSize: 14)),
          const SizedBox(height: 16),
          if (_mode != 'local') ...[
            Choices(label: 'Level', options: const {true: 'Easy', false: 'Regular'}, value: _easy, onChanged: (v) => setState(() => _easy = v)),
            const SizedBox(height: 16),
          ],
          Choices(label: 'Length', options: const {1: 'Single game', 3: 'To 3', 5: 'To 5', 7: 'To 7'}, value: _target, onChanged: (v) => setState(() => _target = v)),
        ],
      ),
    ),
    actions: [
      TextButton(onPressed: () => Navigator.pop(context), child: const Text('Cancel')),
      FilledButton(onPressed: () => Navigator.pop(context, (_mode, _easy, _target)), child: const Text('Start')),
    ],
  );
}

const _ivory = Color(0xFFF6EAD0), _wine = Color(0xFF8E2A44);

/// Board geometry: twelve columns, the bar in the middle and a bearing-off tray at the right.
class _Layout {
  _Layout(this.size) {
    column = (size.width - rim * 2) / 13.9;
    radius = min(column * .47, (size.height - rim * 2) * .039);
  }
  final Size size;
  late final double column, radius;
  double get rim => 7;
  double get barWidth => column * .85;
  double get mid => size.height / 2;
  double get right => rim + column * 12 + barWidth;

  double pointX(int point) {
    final col = point > 12 ? point - 13 : 12 - point;
    return rim + (col + .5) * column + (col >= 6 ? barWidth : 0);
  }

  bool isTop(int point) => point > 12;

  /// The center of checker [n] on a point, on the bar, or in the tray.
  Offset checker(int point, int n, int side, {bool off = false}) {
    if (off) return Offset(right + column * .53, side == 1 ? size.height - rim - radius - 4 : rim + radius + 4);
    if (point == 0 || point == 25) return Offset(rim + column * 6 + barWidth / 2, side == 1 ? mid + size.height * .16 : mid - size.height * .16);
    final edge = rim + radius + 13, step = min(n, 4) * radius * 2;
    return Offset(pointX(point), isTop(point) ? edge + step : size.height - edge - step);
  }

  int? hit(Offset at, int side) {
    if (at.dx > right) return entry(-side);
    final x = at.dx - rim;
    if (x < 0) return null;
    if (x > column * 6 && x < column * 6 + barWidth) return entry(side);
    final col = ((x > column * 6 ? x - barWidth : x) / column).floor().clamp(0, 11);
    return at.dy < mid ? 13 + col : 12 - col;
  }
}

class _BoardPainter extends CustomPainter {
  _BoardPainter({
    required this.layout,
    required this.p,
    required this.sources,
    required this.targets,
    required this.selected,
    required this.side,
    required this.dice,
    required this.remaining,
    required this.faded,
    required this.splitDice,
    required this.flight,
    required this.slide,
  }) : super(repaint: slide);
  final _Layout layout;
  final Position p;
  final Set<int> sources, targets;
  final int? selected;
  final int side;
  final List<int> dice, remaining;
  final bool faded, splitDice;
  final ({Step step, int side})? flight;
  final Animation<double> slide;

  static final _text = CanvasText();

  void _checker(Canvas canvas, Offset at, int side, {int count = 0, bool ring = false}) {
    final r = layout.radius, base = side == 1 ? _ivory : _wine;
    canvas.drawCircle(at + const Offset(0, 1.5), r, Paint()..color = const Color(0x66000000));
    canvas.drawCircle(
      at,
      r - .5,
      Paint()..shader = ui.Gradient.radial(at - Offset(r * .3, r * .4), r * 1.5, [Color.lerp(base, Colors.white, .35)!, base, Color.lerp(base, Colors.black, .28)!], const [0, .5, 1]),
    );
    canvas.drawCircle(
      at,
      r * .62,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.2
        ..color = side == 1 ? const Color(0x55704A35) : const Color(0x55FFFFFF),
    );
    if (ring) {
      canvas.drawCircle(
        at,
        r,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 3
          ..color = Palette.gold,
      );
    }
    if (count > 1) _text.paint(canvas, '$count', at.dx, at.dy, r * 1.05, side == 1 ? Palette.espresso : Colors.white);
  }

  @override
  void paint(Canvas canvas, Size size) {
    final l = layout, h = size.height, w = size.width, paint = Paint();
    canvas.drawRRect(RRect.fromRectAndRadius(Offset.zero & size, const Radius.circular(8)), paint..color = const Color(0xFF5B3527));
    final inner = Rect.fromLTRB(l.rim, l.rim, l.right, h - l.rim);
    canvas.drawRect(inner, paint..color = const Color(0xFF1F4B45));
    canvas.drawRect(Rect.fromLTWH(l.rim + l.column * 6, 0, l.barWidth, h), paint..color = const Color(0xFF5B3527));
    final reach = h * .41;
    for (var i = 1; i <= 24; i++) {
      final x = l.pointX(i), top = l.isTop(i), edge = top ? l.rim : h - l.rim, tip = top ? edge + reach : edge - reach;
      final glow = targets.contains(i);
      canvas.drawPath(
        Path()
          ..moveTo(x - l.column / 2, edge)
          ..lineTo(x + l.column / 2, edge)
          ..lineTo(x, tip)
          ..close(),
        paint
          ..color = glow
              ? const Color(0xFFFFE066)
              : i.isOdd
              ? const Color(0xFFB4533F)
              : const Color(0xFFD9C08E),
      );
      _text.paint(canvas, '$i', x, top ? edge + 7 : edge - 7, min(11, l.column * .42), glow || i.isEven ? Palette.espresso : Colors.white);
    }
    // Bearing-off tray.
    for (final s in const [1, -1]) {
      final tray = Rect.fromLTRB(l.right + 4, s == 1 ? l.mid + 5 : l.rim, w - 4, s == 1 ? h - l.rim : l.mid - 5);
      final open = targets.contains(entry(-side)) && s == side;
      canvas.drawRRect(RRect.fromRectAndRadius(tray, const Radius.circular(4)), paint..color = open ? Palette.gold : const Color(0xFF3B2018));
      final slab = (tray.height - 26) / 15;
      for (var n = 0; n < p.off[s]; n++) {
        final y = s == 1 ? tray.bottom - 3 - (n + 1) * slab : tray.top + 3 + n * slab;
        canvas.drawRRect(RRect.fromRectAndRadius(Rect.fromLTWH(tray.left + 3, y, tray.width - 6, slab - 1.5), const Radius.circular(2)), paint..color = s == 1 ? _ivory : _wine);
      }
      _text.paint(canvas, p.off[s] > 0 ? '${p.off[s]}' : 'OFF', tray.center.dx, s == 1 ? tray.top + 11 : tray.bottom - 11, p.off[s] > 0 ? 14 : 9, open ? Palette.espresso : Palette.cream);
    }

    final flying = flight, moving = flying != null && slide.value < 1;
    final landing = moving ? flying.step.to : -1, off = moving && landing == entry(-flying.side);
    for (var i = 0; i <= 25; i++) {
      final bar = i == 0 || i == 25;
      final owner = bar ? (i == 25 ? 1 : -1) : p.board[i].sign;
      var count = bar ? p.bar[owner] : p.board[i].abs();
      if (moving && !off && !bar && i == landing) count--;
      if (count <= 0) {
        if (targets.contains(i) && !bar) _landing(canvas, l.checker(i, 0, side));
        continue;
      }
      final shown = min(count, bar ? 1 : 5);
      for (var n = 0; n < shown; n++) {
        final top = n == shown - 1;
        _checker(canvas, l.checker(i, n, owner), owner, count: top && (bar || count > 5) ? count : 0, ring: top && owner == side && sources.contains(i));
      }
      if (selected == i) {
        canvas.drawCircle(l.checker(i, shown - 1, owner), l.radius * .42, paint..color = Palette.gold);
      }
      if (targets.contains(i) && !bar) _landing(canvas, l.checker(i, min(count, 4), side));
    }
    if (moving) {
      final s = flying.side, stack = off ? 0 : p.board[landing].abs() - 1;
      final from = l.checker(flying.step.from, 0, s), to = l.checker(landing, stack, s, off: off);
      _checker(canvas, Offset.lerp(from, to, Curves.easeOutCubic.transform(slide.value))!, s);
    }

    // Dice, in the half that belongs to whoever is rolling.
    final left = remaining.toList(), d = min(l.column * 1.25, h * .085), gap = d * .28, total = dice.length * d + (dice.length - 1) * gap;
    var x = l.rim + l.column * 9 + l.barWidth - total / 2;
    for (final (i, value) in dice.indexed) {
      final used = !left.remove(value);
      _die(
        canvas,
        Rect.fromLTWH(x, l.mid - d / 2, d, d),
        value,
        splitDice ? i == 1 : side < 0,
        used
            ? .3
            : faded
            ? .55
            : 1,
      );
      x += d + gap;
    }
  }

  void _landing(Canvas canvas, Offset at) => canvas.drawCircle(
    at,
    layout.radius * .85,
    Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 3
      ..color = Palette.gold,
  );

  void _die(Canvas canvas, Rect box, int value, bool dark, double alpha) {
    final r = Radius.circular(box.width * .2), paint = Paint();
    canvas.drawRRect(RRect.fromRectAndRadius(box.shift(const Offset(0, 2)), r), paint..color = Colors.black.withValues(alpha: .4 * alpha));
    canvas.drawRRect(RRect.fromRectAndRadius(box, r), paint..color = (dark ? _wine : _ivory).withValues(alpha: alpha));
    paint.color = (dark ? Colors.white : Palette.espresso).withValues(alpha: alpha);
    for (final n in const ['', '5', '19', '159', '1379', '13579', '134679'][value].split('').map(int.parse)) {
      canvas.drawCircle(box.topLeft + Offset(((n - 1) % 3 + 1) * .25, ((n - 1) ~/ 3 + 1) * .25) * box.width, box.width * .085, paint);
    }
  }

  @override
  bool shouldRepaint(_BoardPainter old) => true;
}
