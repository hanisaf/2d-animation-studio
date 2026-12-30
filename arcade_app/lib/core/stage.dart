// The shared frame around every real-time game: a fixed-size field scaled to the screen,
// thumb controls beside or below it, a frame loop, keyboard input and automatic pausing.
import 'dart:math';

import 'package:flutter/scheduler.dart';
import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import 'sheet.dart';
import 'sound.dart';
import 'theme.dart';

/// Every action currently held on the joystick, buttons or keyboard.
class Controls {
  final Map<Object, Set<String>> _held = {};

  bool operator [](String action) => _held.values.any((actions) => actions.contains(action));
  void hold(Object source, Set<String> actions) => _held[source] = actions;
  void release(Object source) => _held.remove(source);
  void clear() => _held.clear();
}

final moveKeys = <LogicalKeyboardKey, String>{
  LogicalKeyboardKey.arrowLeft: 'left',
  LogicalKeyboardKey.keyA: 'left',
  LogicalKeyboardKey.arrowRight: 'right',
  LogicalKeyboardKey.keyD: 'right',
  LogicalKeyboardKey.arrowUp: 'up',
  LogicalKeyboardKey.keyW: 'up',
  LogicalKeyboardKey.arrowDown: 'down',
  LogicalKeyboardKey.keyS: 'down',
};

class Stage extends StatefulWidget {
  const Stage({
    super.key,
    required this.size,
    required this.controls,
    required this.paint,
    required this.onFrame,
    required this.playing,
    required this.onPause,
    this.canPause = true,
    this.steering,
    this.actions,
    required this.keys,
    this.overlay,
    this.onFieldPointer,
  });

  /// The game's logical field, which is scaled to fit the screen.
  final Size size;
  final Controls controls;
  final void Function(Canvas canvas) paint;

  /// Called every frame with the elapsed seconds, capped after stalls.
  final void Function(double dt) onFrame;
  final bool playing, canPause;
  final VoidCallback onPause;
  final Widget? steering, actions, overlay;
  final Map<LogicalKeyboardKey, String> keys;

  /// Receives field positions while a finger is down, and null when it lifts.
  final void Function(Offset? position)? onFieldPointer;

  @override
  State<Stage> createState() => _StageState();
}

class _Repaint extends ChangeNotifier {
  void now() => notifyListeners();
}

class _StageState extends State<Stage> with SingleTickerProviderStateMixin, WidgetsBindingObserver {
  late final Ticker _ticker;
  final _repaint = _Repaint();
  final _focus = FocusNode();
  Duration _last = Duration.zero;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _ticker = createTicker((now) {
      final dt = min(.1, (now - _last).inMicroseconds / 1e6);
      _last = now;
      widget.onFrame(dt);
      _repaint.now();
    })..start();
  }

  @override
  void didUpdateWidget(Stage old) {
    super.didUpdateWidget(old);
    if (old.playing && !widget.playing) widget.controls.clear();
    if (!old.playing && widget.playing) _focus.requestFocus();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) return;
    widget.controls.clear();
    if (widget.playing) widget.onPause();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _ticker.dispose();
    _repaint.dispose();
    _focus.dispose();
    super.dispose();
  }

  KeyEventResult _key(FocusNode node, KeyEvent event) {
    if (event is KeyDownEvent && (event.logicalKey == LogicalKeyboardKey.keyP || event.logicalKey == LogicalKeyboardKey.escape) && widget.canPause) {
      widget.onPause();
      return KeyEventResult.handled;
    }
    final action = widget.keys[event.logicalKey];
    if (action == null || !widget.playing) return KeyEventResult.ignored;
    if (event is KeyUpEvent) {
      widget.controls.release(event.logicalKey);
    } else {
      widget.controls.hold(event.logicalKey, {action});
    }
    return KeyEventResult.handled;
  }

  Widget _field() {
    final canvas = CustomPaint(size: Size.infinite, painter: _FieldPainter(widget.size, widget.paint, _repaint));
    Widget field = canvas;
    final onPointer = widget.onFieldPointer;
    if (onPointer != null) {
      field = LayoutBuilder(
        builder: (context, box) {
          void send(PointerEvent e) => onPointer(e.localPosition * (widget.size.width / box.maxWidth));
          return Listener(onPointerDown: send, onPointerMove: send, onPointerUp: (_) => onPointer(null), onPointerCancel: (_) => onPointer(null), child: canvas);
        },
      );
    }
    return RepaintBoundary(child: field);
  }

  @override
  Widget build(BuildContext context) {
    final back = _RoundButton(icon: Icons.arrow_back, label: 'Back to the arcade', onTap: () => Navigator.maybePop(context));
    final sound = ValueListenableBuilder(
      valueListenable: Sound.enabled,
      builder: (context, on, _) => _RoundButton(icon: on ? Icons.volume_up : Icons.volume_off, label: on ? 'Mute' : 'Unmute', onTap: Sound.toggle),
    );
    final pause = _RoundButton(icon: widget.playing ? Icons.pause : Icons.play_arrow, label: widget.playing ? 'Pause' : 'Resume', onTap: widget.canPause ? widget.onPause : null);
    return Scaffold(
      backgroundColor: Palette.ink,
      body: Focus(
        focusNode: _focus,
        autofocus: true,
        onKeyEvent: _key,
        child: SafeArea(
          child: LayoutBuilder(
            builder: (context, box) {
              final aspect = widget.size.aspectRatio;
              if (box.maxHeight > box.maxWidth) {
                return Column(
                  children: [
                    Padding(
                      padding: const EdgeInsets.all(8),
                      child: Row(children: [back, const Spacer(), sound, const SizedBox(width: 8), pause]),
                    ),
                    Expanded(
                      child: Stack(
                        children: [
                          Column(
                            children: [
                              AspectRatio(aspectRatio: aspect, child: _field()),
                              Expanded(
                                child: Padding(
                                  padding: const EdgeInsets.all(20),
                                  child: FittedBox(
                                    fit: BoxFit.scaleDown,
                                    child: SizedBox(
                                      width: max(320, box.maxWidth - 40),
                                      child: Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [widget.steering ?? const SizedBox(), widget.actions ?? const SizedBox()]),
                                    ),
                                  ),
                                ),
                              ),
                            ],
                          ),
                          if (widget.overlay != null) Positioned.fill(child: widget.overlay!),
                        ],
                      ),
                    ),
                  ],
                );
              }
              // Leave the corner buttons clear of the field's own score line.
              final width = min(box.maxWidth - 116, box.maxHeight * aspect);
              return Stack(
                children: [
                  Center(
                    child: SizedBox(
                      width: width,
                      height: width / aspect,
                      child: ClipRect(child: _field()),
                    ),
                  ),
                  if (widget.steering != null) Positioned(left: 6, bottom: 14, child: widget.steering!),
                  if (widget.actions != null) Positioned(right: 6, bottom: 14, child: widget.actions!),
                  if (widget.overlay != null) Positioned.fill(child: widget.overlay!),
                  Positioned(left: 6, top: 6, child: back),
                  Positioned(right: 6, top: 6, child: Column(children: [pause, const SizedBox(height: 8), sound])),
                ],
              );
            },
          ),
        ),
      ),
    );
  }
}

class _FieldPainter extends CustomPainter {
  _FieldPainter(this.size, this.draw, Listenable repaint) : super(repaint: repaint);
  final Size size;
  final void Function(Canvas) draw;

  @override
  void paint(Canvas canvas, Size box) {
    canvas.clipRect(Offset.zero & box);
    canvas.scale(box.width / size.width);
    draw(canvas);
  }

  @override
  bool shouldRepaint(_FieldPainter old) => true;
}

class _RoundButton extends StatelessWidget {
  const _RoundButton({required this.icon, required this.label, required this.onTap});
  final IconData icon;
  final String label;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) => IconButton(
    tooltip: label,
    onPressed: onTap,
    style: IconButton.styleFrom(
      backgroundColor: Palette.night,
      foregroundColor: Palette.cream,
      minimumSize: const Size(46, 46),
      side: const BorderSide(color: Palette.line),
    ),
    icon: Icon(icon, size: 22),
  );
}

/// A thumb pad that follows the finger. Steering direction and drift stay independent of the buttons.
class Joystick extends StatefulWidget {
  const Joystick(this.controls, {super.key, this.horizontal = false, this.enabled = true, this.size = 136});
  final Controls controls;
  final bool horizontal, enabled;
  final double size;

  @override
  State<Joystick> createState() => _JoystickState();
}

class _JoystickState extends State<Joystick> {
  int? _pointer;
  Offset _knob = Offset.zero;

  void _steer(PointerEvent e) {
    final radius = widget.size / 2;
    var d = e.localPosition - Offset(radius, radius);
    if (widget.horizontal) d = Offset(d.dx, 0);
    final length = d.distance, travel = radius * .5;
    widget.controls.hold(this, {
      if (length > radius * .18) ...[if (d.dx.abs() > length * .38) d.dx < 0 ? 'left' : 'right', if (d.dy.abs() > length * .38) d.dy < 0 ? 'up' : 'down'],
    });
    setState(() => _knob = length > travel ? d * (travel / length) : d);
  }

  void _end(PointerEvent e) {
    if (e.pointer != _pointer) return;
    widget.controls.release(this);
    setState(() {
      _pointer = null;
      _knob = Offset.zero;
    });
  }

  @override
  void dispose() {
    widget.controls.release(this);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final active = _pointer != null, knob = widget.size * .42;
    return Semantics(
      label: widget.horizontal ? 'Slide left or right to steer' : 'Slide to steer',
      child: Listener(
        behavior: HitTestBehavior.opaque,
        onPointerDown: (e) {
          if (_pointer != null || !widget.enabled) return;
          _pointer = e.pointer;
          _steer(e);
        },
        onPointerMove: (e) {
          if (e.pointer == _pointer) _steer(e);
        },
        onPointerUp: _end,
        onPointerCancel: _end,
        child: Container(
          width: widget.size,
          height: widget.size,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            color: Palette.night.withValues(alpha: .55),
            border: Border.all(color: active ? Palette.gold : Palette.cream.withValues(alpha: .45), width: 2),
          ),
          child: Stack(
            alignment: Alignment.center,
            children: [
              for (final (icon, at) in [
                (Icons.arrow_left, Alignment.centerLeft),
                (Icons.arrow_right, Alignment.centerRight),
                if (!widget.horizontal) (Icons.arrow_drop_up, Alignment.topCenter),
                if (!widget.horizontal) (Icons.arrow_drop_down, Alignment.bottomCenter),
              ])
                Align(
                  alignment: at,
                  child: Icon(icon, size: 30, color: Palette.cream.withValues(alpha: .7)),
                ),
              Transform.translate(
                offset: _knob,
                child: Container(
                  width: knob,
                  height: knob,
                  decoration: BoxDecoration(shape: BoxShape.circle, color: active ? Palette.gold : Palette.cream.withValues(alpha: .8)),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// A button that acts for as long as it is held.
class HoldButton extends StatefulWidget {
  const HoldButton(this.controls, this.action, this.label, {super.key, this.color = Palette.cream, this.size = 68, this.enabled = true, this.icon});
  final IconData? icon;
  final Controls controls;
  final String action, label;
  final Color color;
  final double size;
  final bool enabled;

  @override
  State<HoldButton> createState() => _HoldButtonState();
}

class _HoldButtonState extends State<HoldButton> {
  int? _pointer;

  void _end(PointerEvent e) {
    if (e.pointer != _pointer) return;
    widget.controls.release(this);
    setState(() => _pointer = null);
  }

  @override
  void dispose() {
    widget.controls.release(this);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final active = _pointer != null;
    return Semantics(
      button: true,
      label: widget.label,
      excludeSemantics: true,
      child: Listener(
        behavior: HitTestBehavior.opaque,
        onPointerDown: (e) {
          if (_pointer != null || !widget.enabled) return;
          widget.controls.hold(this, {widget.action});
          setState(() => _pointer = e.pointer);
        },
        onPointerUp: _end,
        onPointerCancel: _end,
        child: Container(
          width: widget.size,
          height: widget.size,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            color: active ? widget.color : Palette.night.withValues(alpha: .5),
            border: Border.all(color: widget.color, width: 2.5),
          ),
          child: widget.icon != null
              ? Icon(widget.icon, size: widget.size * .6, color: active ? Palette.espresso : widget.color)
              : Text(
                  widget.label,
                  style: display.copyWith(fontSize: widget.size * .23, color: active ? Palette.espresso : widget.color),
                ),
        ),
      ),
    );
  }
}

/// Four action buttons in a thumb-friendly diamond-ish grid.
class ActionPad extends StatelessWidget {
  const ActionPad(this.buttons, {super.key});
  final List<Widget> buttons;

  @override
  Widget build(BuildContext context) => SizedBox(width: 148, child: Wrap(spacing: 10, runSpacing: 10, children: buttons));
}

/// A dimmed panel for pauses and results.
class StageCard extends StatelessWidget {
  const StageCard({super.key, required this.title, required this.copy, this.buttons = const [], this.child});
  final String title, copy;
  final List<Widget> buttons;
  final Widget? child;

  @override
  Widget build(BuildContext context) => ColoredBox(
    color: Palette.ink.withValues(alpha: .72),
    child: Center(
      child: SingleChildScrollView(
        padding: const EdgeInsets.symmetric(horizontal: 64, vertical: 12),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              title,
              textAlign: TextAlign.center,
              style: display.copyWith(fontSize: 34, color: Palette.gold),
            ),
            const SizedBox(height: 8),
            Text(copy, textAlign: TextAlign.center, style: const TextStyle(fontSize: 16, height: 1.45)),
            if (child != null) Padding(padding: const EdgeInsets.only(top: 14), child: child),
            if (buttons.isNotEmpty) const SizedBox(height: 18),
            Wrap(spacing: 10, runSpacing: 10, alignment: WrapAlignment.center, children: buttons),
          ],
        ),
      ),
    ),
  );
}

/// Turns the phone sideways and hides system bars for as long as a game is open.
class Sideways extends StatefulWidget {
  const Sideways({super.key, required this.child});
  final Widget child;

  @override
  State<Sideways> createState() => _SidewaysState();
}

class _SidewaysState extends State<Sideways> {
  @override
  void initState() {
    super.initState();
    SystemChrome.setPreferredOrientations([DeviceOrientation.landscapeLeft, DeviceOrientation.landscapeRight]);
    SystemChrome.setEnabledSystemUIMode(SystemUiMode.immersiveSticky);
  }

  @override
  void dispose() {
    SystemChrome.setPreferredOrientations([]);
    SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => widget.child;
}

typedef Pick = ({String id, String name, String sheet, String frame});

/// Character selection: a large preview beside a grid of everyone.
class PickerScreen extends StatelessWidget {
  const PickerScreen({
    super.key,
    required this.title,
    required this.subtitle,
    required this.picks,
    required this.selected,
    required this.onSelect,
    required this.buttons,
    this.color = Palette.gold,
    this.note,
  });
  final String title, subtitle;
  final List<Pick> picks;
  final String selected;
  final ValueChanged<String> onSelect;
  final List<Widget> buttons;
  final Color color;
  final String? note;

  @override
  Widget build(BuildContext context) {
    final hero = picks.firstWhere((p) => p.id == selected);
    final heading = Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(title, style: display.copyWith(fontSize: 28, color: color)),
        Text(subtitle, style: const TextStyle(color: Palette.mist, fontSize: 14, height: 1.35)),
        if (note != null)
          Padding(
            padding: const EdgeInsets.only(top: 4),
            child: Text(note!, style: const TextStyle(color: Palette.gold, fontSize: 14)),
          ),
      ],
    );
    final preview = Column(
      children: [
        Expanded(child: Sprite(hero.sheet, hero.frame, label: hero.name)),
        const SizedBox(height: 6),
        Text(hero.name, style: display.copyWith(fontSize: 22)),
      ],
    );
    Widget grid(bool scrolls) => GridView.extent(
      maxCrossAxisExtent: 94,
      mainAxisSpacing: 8,
      crossAxisSpacing: 8,
      childAspectRatio: .86,
      shrinkWrap: !scrolls,
      physics: scrolls ? null : const NeverScrollableScrollPhysics(),
      children: [
        for (final p in picks)
          Semantics(
            selected: p.id == selected,
            button: true,
            child: Material(
              color: p.id == selected ? const Color(0xFF3B2F45) : Palette.night,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(8),
                side: BorderSide(color: p.id == selected ? color : Palette.line, width: p.id == selected ? 2.5 : 1),
              ),
              clipBehavior: Clip.antiAlias,
              child: InkWell(
                onTap: () => onSelect(p.id),
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(4, 6, 4, 5),
                  child: Column(
                    children: [
                      Expanded(child: ExcludeSemantics(child: Sprite(p.sheet, p.frame))),
                      const SizedBox(height: 3),
                      Text(
                        p.name.replaceFirst('Professor', 'Prof.').replaceFirst('Doctor', 'Dr.'),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w800),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
      ],
    );
    final actions = Wrap(spacing: 10, runSpacing: 10, children: buttons);
    final back = IconButton(
      tooltip: 'Back to the arcade',
      onPressed: () => Navigator.maybePop(context),
      icon: const Icon(Icons.arrow_back, color: Palette.cream),
    );
    return Scaffold(
      body: SafeArea(
        child: LayoutBuilder(
          builder: (context, box) {
            if (box.maxWidth > box.maxHeight) {
              return Padding(
                padding: const EdgeInsets.fromLTRB(4, 8, 16, 10),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    back,
                    SizedBox(width: box.maxWidth * .24, child: preview),
                    const SizedBox(width: 18),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          heading,
                          const SizedBox(height: 10),
                          Expanded(child: grid(true)),
                          const SizedBox(height: 10),
                          actions,
                        ],
                      ),
                    ),
                  ],
                ),
              );
            }
            return Column(
              children: [
                Expanded(
                  child: ListView(
                    padding: const EdgeInsets.fromLTRB(16, 4, 16, 16),
                    children: [
                      Align(alignment: Alignment.centerLeft, child: back),
                      heading,
                      const SizedBox(height: 12),
                      SizedBox(height: 210, child: preview),
                      const SizedBox(height: 14),
                      grid(false),
                    ],
                  ),
                ),
                Padding(padding: const EdgeInsets.fromLTRB(16, 8, 16, 12), child: actions),
              ],
            );
          },
        ),
      ),
    );
  }
}
