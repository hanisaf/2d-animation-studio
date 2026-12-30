import 'package:material_ui/material_ui.dart';

/// The web arcade's palette.
abstract final class Palette {
  static const night = Color(0xFF181324);
  static const plum = Color(0xFF211B23);
  static const ink = Color(0xFF0E0B16);
  static const line = Color(0xFF51434F);
  static const gold = Color(0xFFFFE066);
  static const cream = Color(0xFFFFE6A0);
  static const paper = Color(0xFFF1F0E7);
  static const mist = Color(0xFFB7CCCA);
  static const red = Color(0xFFFF5A5A);
  static const sky = Color(0xFF7CC6FF);
  static const espresso = Color(0xFF271B21);
}

const display = TextStyle(fontFamily: 'Anton', letterSpacing: .8, height: 1.15);

ThemeData arcadeTheme() {
  const scheme = ColorScheme.dark(
    primary: Palette.cream,
    onPrimary: Palette.espresso,
    secondary: Palette.gold,
    onSecondary: Palette.espresso,
    surface: Palette.night,
    onSurface: Palette.paper,
    outline: Palette.line,
    error: Palette.red,
  );
  final shape = RoundedRectangleBorder(borderRadius: BorderRadius.circular(8));
  const label = TextStyle(fontFamily: 'DM Sans', fontWeight: FontWeight.w800, fontSize: 15);
  return ThemeData(
    colorScheme: scheme,
    scaffoldBackgroundColor: Palette.plum,
    fontFamily: 'DM Sans',
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(shape: shape, minimumSize: const Size(48, 48), padding: const EdgeInsets.symmetric(horizontal: 12), textStyle: label),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        shape: shape,
        minimumSize: const Size(48, 48),
        padding: const EdgeInsets.symmetric(horizontal: 12),
        textStyle: label,
        foregroundColor: Palette.paper,
        side: const BorderSide(color: Palette.line, width: 1.5),
      ),
    ),
    dialogTheme: DialogThemeData(
      backgroundColor: Palette.night,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14),
        side: const BorderSide(color: Palette.line, width: 1.5),
      ),
    ),
  );
}

/// A compact row of mutually exclusive choices.
class Choices<T> extends StatelessWidget {
  const Choices({super.key, required this.label, required this.options, required this.value, required this.onChanged});
  final String label;
  final Map<T, String> options;
  final T value;
  final ValueChanged<T> onChanged;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Text(label, style: const TextStyle(color: Palette.mist, fontSize: 13)),
      const SizedBox(height: 6),
      Wrap(
        spacing: 8,
        runSpacing: 8,
        children: [
          for (final MapEntry(:key, value: name) in options.entries)
            Semantics(
              selected: key == value,
              button: true,
              child: Material(
                color: key == value ? Palette.cream : Palette.ink,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(8),
                  side: BorderSide(color: key == value ? Palette.cream : Palette.line, width: 1.5),
                ),
                clipBehavior: Clip.antiAlias,
                child: InkWell(
                  onTap: () => onChanged(key),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
                    child: Text(
                      name,
                      style: TextStyle(fontWeight: FontWeight.w800, fontSize: 14, color: key == value ? Palette.espresso : Palette.paper),
                    ),
                  ),
                ),
              ),
            ),
        ],
      ),
    ],
  );
}

/// Paints short strings on game canvases, keeping their laid-out paragraphs.
class CanvasText {
  final Map<(String, double, int, bool, double), TextPainter> _cache = {};

  TextPainter _layout(String text, double size, Color color, bool arcade, double stroke) {
    if (_cache.length > 240) _cache.clear();
    return _cache.putIfAbsent((text, size, color.toARGB32(), arcade, stroke), () {
      final style = TextStyle(
        fontFamily: arcade ? 'Anton' : 'DM Sans',
        fontWeight: arcade ? FontWeight.w400 : FontWeight.w800,
        fontSize: size,
        height: 1.2,
        letterSpacing: arcade ? size * .03 : 0,
        color: stroke > 0 ? null : color,
        foreground: stroke > 0
            ? (Paint()
                ..style = PaintingStyle.stroke
                ..strokeWidth = stroke
                ..strokeJoin = StrokeJoin.round
                ..color = color)
            : null,
      );
      return TextPainter(
        text: TextSpan(text: text, style: style),
        textDirection: TextDirection.ltr,
      )..layout();
    });
  }

  /// Draws text vertically centered on [y]. [align] is -1 left, 0 center or 1 right of [x].
  void paint(Canvas canvas, String text, double x, double y, double size, Color color, {int align = 0, bool arcade = false, double outline = 0}) {
    final fill = _layout(text, size, color, arcade, 0);
    final at = Offset(x - fill.width * (align + 1) / 2, y - fill.height / 2);
    if (outline > 0) _layout(text, size, Palette.ink, arcade, outline).paint(canvas, at);
    fill.paint(canvas, at);
  }
}
