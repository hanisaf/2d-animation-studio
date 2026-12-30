import 'dart:async';
import 'dart:convert';
import 'dart:ui' as ui;

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

/// One trimmed frame. [origin] is its top-left corner relative to the character's feet.
typedef Frame = ({Rect source, Offset origin});

final _paint = Paint()..filterQuality = FilterQuality.medium;

/// Decodes a bundled image.
Future<ui.Image> loadImage(String path) async {
  final buffer = await rootBundle.loadBuffer(path);
  final codec = await ui.instantiateImageCodecFromBuffer(buffer);
  try {
    return (await codec.getNextFrame()).image;
  } finally {
    codec.dispose();
  }
}

/// A sprite sheet painted by the original character rigs (see tool/export_assets.mjs).
class Sheet {
  Sheet._(this.image, this.density, this.frames);

  final ui.Image image;
  final double density;
  final Map<String, Frame> frames;

  static final Map<String, Future<Sheet>> _loading = {};

  static Future<Sheet> load(String name) => _loading[name] ??= _load(name).onError((Object error, StackTrace stack) {
    _loading.remove(name);
    Error.throwWithStackTrace(error, stack);
  });

  static Future<Sheet> _load(String name) async {
    final data = jsonDecode(await rootBundle.loadString('assets/sheets/$name.json', cache: false)) as Map<String, dynamic>;
    final image = await loadImage('assets/sheets/$name.webp');
    return Sheet._(image, (data['density'] as num).toDouble(), {
      for (final MapEntry(:key, :value) in (data['frames'] as Map<String, dynamic>).entries)
        key: () {
          final [x, y, w, h, ox, oy] = [for (final n in value as List) (n as num).toDouble()];
          return (source: Rect.fromLTWH(x, y, w, h), origin: Offset(ox, oy));
        }(),
    });
  }

  /// Frees large sheets that only one game uses.
  static void release(Iterable<String> names) {
    for (final name in names.toList()) {
      unawaited(_loading.remove(name)?.then((sheet) => sheet.image.dispose(), onError: (_) {}));
    }
  }

  /// Forgets every sheet, so each test loads its own on its own clock.
  @visibleForTesting
  static void reset() => _loading.clear();

  /// Draws a frame with the character's feet at ([x], [y]).
  void draw(Canvas canvas, String frame, double x, double y, {double scale = 1, bool flip = false}) {
    final f = frames[frame]!;
    canvas.save();
    canvas.translate(x, y);
    canvas.scale(flip ? -scale : scale, scale);
    canvas.drawImageRect(image, f.source, f.origin & (f.source.size / density), _paint);
    canvas.restore();
  }
}

/// Shows one sprite frame, scaled to fit the space it is given.
class Sprite extends StatelessWidget {
  const Sprite(this.sheet, this.frame, {super.key, this.fit = BoxFit.contain, this.alignment = Alignment.bottomCenter, this.flip = false, this.label});
  final String sheet, frame;
  final BoxFit fit;
  final Alignment alignment;
  final bool flip;
  final String? label;

  @override
  Widget build(BuildContext context) => Semantics(
    label: label,
    image: label != null,
    child: FutureBuilder(
      future: Sheet.load(sheet),
      builder: (context, snapshot) => CustomPaint(size: Size.infinite, painter: snapshot.hasData ? _SpritePainter(snapshot.data!, frame, fit, alignment, flip) : null),
    ),
  );
}

/// A head-and-shoulders portrait in a frame.
class Bust extends StatelessWidget {
  const Bust(this.sheet, this.frame, {super.key, this.flip = false, this.border = const Color(0xFF51434F)});
  final String sheet, frame;
  final bool flip;
  final Color border;

  @override
  Widget build(BuildContext context) => Container(
    width: 62,
    height: 70,
    clipBehavior: Clip.antiAlias,
    padding: const EdgeInsets.fromLTRB(9, 5, 9, 0),
    decoration: BoxDecoration(
      color: const Color(0xFF3A3154),
      borderRadius: BorderRadius.circular(8),
      border: Border.all(color: border, width: 2),
    ),
    child: Sprite(sheet, frame, fit: BoxFit.cover, alignment: Alignment.topCenter, flip: flip),
  );
}

class _SpritePainter extends CustomPainter {
  _SpritePainter(this.sheet, this.frame, this.fit, this.alignment, this.flip);
  final Sheet sheet;
  final String frame;
  final BoxFit fit;
  final Alignment alignment;
  final bool flip;

  @override
  void paint(Canvas canvas, Size size) {
    if (size.isEmpty) return;
    final source = sheet.frames[frame]!.source, fitted = applyBoxFit(fit, source.size, size);
    final from = alignment.inscribe(fitted.source, source), to = alignment.inscribe(fitted.destination, Offset.zero & size);
    canvas.save();
    if (flip) {
      canvas.translate(size.width, 0);
      canvas.scale(-1, 1);
    }
    canvas.drawImageRect(sheet.image, from, to, _paint);
    canvas.restore();
  }

  @override
  bool shouldRepaint(_SpritePainter old) => old.sheet != sheet || old.frame != frame || old.fit != fit || old.flip != flip || old.alignment != alignment;
}
