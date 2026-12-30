import 'package:audioplayers/audioplayers.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_tts/flutter_tts.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// Arcade sound effects and the rivals' voices. Games stay playable if audio fails.
abstract final class Sound {
  static final ValueNotifier<bool> enabled = ValueNotifier(true);
  static final Map<String, Future<AudioPool?>> _pools = {};
  static final List<Future<void> Function()> _playing = [];
  static FlutterTts? _voice;

  /// Set by tests, where no audio plugins exist.
  @visibleForTesting
  static bool silent = false;

  static Future<void> init() async {
    if (silent) return;
    await _guard(() async {
      enabled.value = (await SharedPreferences.getInstance()).getBool('sound') ?? true;
      // Let the player's own music keep playing underneath.
      await AudioPlayer.global.setAudioContext(AudioContextConfig(focus: AudioContextConfigFocus.mixWithOthers).build());
    });
  }

  static Future<void> _guard(Future<void> Function() work) async {
    try {
      await work();
    } catch (error) {
      debugPrint('Audio unavailable: $error');
    }
  }

  static Future<AudioPool?> _pool(String name) => _pools[name] ??= () async {
    try {
      return await AudioPool.createFromAsset(path: 'sounds/$name.wav', maxPlayers: 3);
    } catch (error) {
      debugPrint('Sound $name unavailable: $error');
      return null;
    }
  }();

  /// Prepares effects so their first use is not late.
  static void warm(Iterable<String> names) {
    if (!silent) names.forEach(_pool);
  }

  static void play(String name) {
    if (silent || !enabled.value) return;
    _guard(() async {
      final pool = await _pool(name);
      if (pool == null || !enabled.value) return;
      final stop = await pool.start();
      _playing.add(stop);
      if (_playing.length > 12) _playing.removeAt(0);
    });
  }

  static void speak(String line) {
    if (silent || !enabled.value) return;
    _guard(() async {
      final voice = _voice ??= FlutterTts();
      await voice.setLanguage('en-US');
      await voice.stop();
      await voice.speak(line);
    });
  }

  static void stop() {
    final playing = _playing.toList();
    _playing.clear();
    for (final stop in playing) {
      _guard(stop);
    }
    final voice = _voice;
    if (voice != null) _guard(() async => voice.stop());
  }

  static void toggle() {
    enabled.value = !enabled.value;
    if (!enabled.value) stop();
    if (!silent) _guard(() async => (await SharedPreferences.getInstance()).setBool('sound', enabled.value));
  }
}
