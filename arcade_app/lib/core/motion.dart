import 'package:camera/camera.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';

/// Finds where movement is centered in mirrored camera frames, as the web game did.
class MotionTracker {
  static const columns = 80, rows = 60;
  Uint8List? _previous;

  /// Takes an upright, unmirrored 80×60 brightness grid. Returns the center of movement
  /// from 0 (the player's left) to 1, or null when too little or too much changed.
  double? feed(Uint8List pixels) {
    final previous = _previous;
    _previous = pixels;
    if (previous == null) return null;
    var sum = 0, count = 0;
    for (var i = 0; i < pixels.length; i++) {
      if ((pixels[i] - previous[i]).abs() > 32) {
        sum += columns - 1 - i % columns;
        count++;
      }
    }
    return count > 13 && count < 2800 ? sum / count / (columns - 1) : null;
  }
}

/// Watches the front camera. Frames are examined in memory and never stored or sent.
class MotionCamera {
  MotionCamera(this.onMotion);
  final void Function(double center) onMotion;
  final _tracker = MotionTracker();
  final _clock = Stopwatch()..start();
  CameraController? _controller;
  int _sampled = 0;
  bool _stopped = false;

  static bool get supported => !kIsWeb && (defaultTargetPlatform == TargetPlatform.android || defaultTargetPlatform == TargetPlatform.iOS);

  Future<void> start() async {
    final cameras = await availableCameras();
    final front = cameras.firstWhere((c) => c.lensDirection == CameraLensDirection.front, orElse: () => cameras.first);
    final controller = _controller = CameraController(
      front,
      ResolutionPreset.low,
      enableAudio: false,
      imageFormatGroup: defaultTargetPlatform == TargetPlatform.iOS ? ImageFormatGroup.bgra8888 : ImageFormatGroup.yuv420,
    );
    await controller.initialize();
    if (_stopped) return;
    await controller.startImageStream((image) {
      final now = _clock.elapsedMilliseconds;
      if (now - _sampled < 50) return;
      _sampled = now;
      final center = _tracker.feed(_grid(image, _turns(front, controller.value.deviceOrientation)));
      if (center != null) onMotion(center);
    });
  }

  /// Clockwise quarter turns that bring the sensor image upright.
  static int _turns(CameraDescription camera, DeviceOrientation orientation) {
    // iOS already delivers upright frames.
    if (defaultTargetPlatform == TargetPlatform.iOS) return 0;
    final device = switch (orientation) {
      DeviceOrientation.portraitUp => 0,
      DeviceOrientation.landscapeLeft => 90,
      DeviceOrientation.portraitDown => 180,
      DeviceOrientation.landscapeRight => 270,
    };
    final front = camera.lensDirection == CameraLensDirection.front;
    return (camera.sensorOrientation + (front ? device : 360 - device)) % 360 ~/ 90;
  }

  static Uint8List _grid(CameraImage image, int turns) {
    final plane = image.planes.first, bgra = image.format.group == ImageFormatGroup.bgra8888;
    final step = bgra ? 4 : plane.bytesPerPixel ?? 1;
    return sampleGrid(plane.bytes, image.width, image.height, plane.bytesPerRow, step, bgra ? 1 : 0, turns);
  }

  Future<void> stop() async {
    _stopped = true;
    final controller = _controller;
    _controller = null;
    try {
      await controller?.dispose();
    } on CameraException catch (error) {
      debugPrint('Camera did not close cleanly: $error');
    }
  }
}

/// Samples an image plane into an upright 80×60 grid after [turns] clockwise quarter turns.
@visibleForTesting
Uint8List sampleGrid(Uint8List bytes, int width, int height, int rowBytes, int pixelBytes, int channel, int turns) {
  const columns = MotionTracker.columns, rows = MotionTracker.rows;
  final grid = Uint8List(columns * rows);
  for (var r = 0; r < rows; r++) {
    for (var c = 0; c < columns; c++) {
      final u = (c + .5) / columns, v = (r + .5) / rows;
      final (x, y) = switch (turns) {
        1 => (v, 1 - u),
        2 => (1 - u, 1 - v),
        3 => (1 - v, u),
        _ => (u, v),
      };
      grid[r * columns + c] = bytes[(y * height).floor() * rowBytes + (x * width).floor() * pixelBytes + channel];
    }
  }
  return grid;
}
