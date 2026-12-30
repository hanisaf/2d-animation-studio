// Opens every game at phone and tablet sizes and plays a little of each. Any layout
// overflow or exception fails the test.
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:safadi_arcade/core/motion.dart';
import 'package:safadi_arcade/core/sheet.dart';
import 'package:safadi_arcade/core/sound.dart';
import 'package:safadi_arcade/core/stage.dart';
import 'package:safadi_arcade/games/backgammon_game.dart';
import 'package:safadi_arcade/games/balloon_game.dart';
import 'package:safadi_arcade/games/chess_game.dart';
import 'package:safadi_arcade/games/fighter_game.dart';
import 'package:safadi_arcade/games/master_match_game.dart';
import 'package:safadi_arcade/games/robo_game.dart';
import 'package:safadi_arcade/games/soccer_game.dart';
import 'package:safadi_arcade/main.dart';
import 'package:safadi_arcade/core/theme.dart';

const small = Size(320, 568), phone = Size(390, 844), tablet = Size(820, 1180);

Future<void> open(WidgetTester tester, Widget screen, Size size) async {
  tester.view
    ..physicalSize = size
    ..devicePixelRatio = 1;
  addTearDown(tester.view.reset);
  await tester.pumpWidget(MaterialApp(theme: arcadeTheme(), home: screen));
  await settle(tester);
}

/// Image decoding needs real time, which the test clock does not provide.
Future<void> settle(WidgetTester tester) async {
  for (var i = 0; i < 16; i++) {
    await tester.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 25)));
    await tester.pump(const Duration(milliseconds: 16));
  }
}

Future<void> run(WidgetTester tester, double seconds) async {
  for (var i = 0; i < seconds * 30; i++) {
    await tester.pump(const Duration(microseconds: 33333));
  }
}

Future<void> tapText(WidgetTester tester, String text) async {
  await tester.ensureVisible(find.text(text).last);
  await tester.pump();
  await tester.tap(find.text(text).last);
  await tester.pump();
}

void main() {
  tearDown(Sheet.reset);
  setUpAll(() async {
    Sound.silent = true;
    // Measure layouts with the app's real fonts rather than the test font's wide blocks.
    for (final (family, files) in [
      ('Anton', ['Anton-Regular']),
      ('DM Sans', ['DMSans-Medium', 'DMSans-ExtraBold']),
    ]) {
      final loader = FontLoader(family);
      for (final file in files) {
        loader.addFont(rootBundle.load('assets/fonts/$file.ttf'));
      }
      await loader.load();
    }
  });

  testWidgets('the menu lists seven games', (tester) async {
    for (final size in [small, phone, phone.flipped, tablet]) {
      tester.view
        ..physicalSize = size
        ..devicePixelRatio = 1;
      await tester.pumpWidget(const ArcadeApp());
      await settle(tester);
      for (final title in ['Damascus Balloon Club', 'Backgammon', 'Chess Club', 'Master Match', 'Family Fighter', 'Robo Invader', 'World Champion']) {
        expect(find.text(title), findsOneWidget);
      }
    }
    tester.view.reset();
    await tester.pumpWidget(const SizedBox());
  });

  for (final size in [small, phone, small.flipped, phone.flipped, tablet, tablet.flipped]) {
    final at = '${size.width.toInt()}×${size.height.toInt()}';

    testWidgets('action games run at $at', (tester) async {
      await open(tester, const RoboGameScreen(), size);
      await tapText(tester, 'Play as Neptune');
      await settle(tester);
      final fire = await tester.startGesture(tester.getCenter(find.text('ZAP!')));
      final stick = await tester.startGesture(tester.getCenter(find.byType(Joystick)));
      await stick.moveBy(const Offset(40, 0));
      await run(tester, 2);
      await fire.up();
      await stick.up();
      await tester.tap(find.byTooltip('Pause'));
      await tester.pump();
      expect(find.text('On a little break.'), findsOneWidget);
      await tapText(tester, 'Resume');
      expect(find.text('On a little break.'), findsNothing);

      await open(tester, const SoccerGame(), size);
      await tapText(tester, 'Kids');
      await settle(tester);
      await run(tester, 1);
      await tester.tap(find.byTooltip('Pause'));
      await tester.pump();
      await tapText(tester, 'Choose team');

      await open(tester, const FighterGame(), size);
      await tapText(tester, 'Fight as Jester Fester');
      await settle(tester);
      await run(tester, 2);
      final punch = await tester.startGesture(tester.getCenter(find.text('Punch')));
      await run(tester, 2);
      await punch.up();
      await tester.tap(find.byTooltip('Pause'));
      await tester.pump();
      expect(find.text('Take a breather'), findsOneWidget);

      await open(tester, const BalloonGame(), size);
      await tapText(tester, 'Play by touch');
      await settle(tester);
      await run(tester, 14);
      expect(find.text('Down it goes!'), findsOneWidget, reason: 'an unattended balloon is lost three times');
    });

    testWidgets('table games run at $at', (tester) async {
      await open(tester, const ChessGame(), size);
      await tapText(tester, 'Two players');
      for (final square in ['f2', 'f3', 'e7', 'e5', 'g2', 'g4', 'd8', 'h4']) {
        await tester.ensureVisible(find.byKey(ValueKey(square)));
        await tester.pump();
        await tester.tap(find.byKey(ValueKey(square)));
        await tester.pump();
      }
      expect(find.text('Checkmate · Black wins'), findsOneWidget);
      expect(find.text('Qh4#'), findsOneWidget);
      await tapText(tester, 'Undo');
      expect(find.text('Black to move'), findsOneWidget);

      await open(tester, const BackgammonGame(), size);
      await tapText(tester, 'Roll to start');
      await run(tester, 8);
      await tester.pumpWidget(const SizedBox());

      await open(tester, const MasterMatchScreen(), size);
      await tapText(tester, 'Start match');
      await tapText(tester, 'Random');
      await tapText(tester, 'Lock code');
      for (final color in ['Red', 'Red', 'Green', 'Green']) {
        await tester.ensureVisible(find.bySemanticsLabel(color));
        await tester.tap(find.bySemanticsLabel(color));
        await tester.pump();
      }
      await tapText(tester, 'Match?');
      await run(tester, 3);
      expect(find.textContaining('Rival · Try 1'), findsOneWidget, reason: 'the rival answered');
    });
  }

  testWidgets('Family Fighter keeps going across a whole match', (tester) async {
    await open(tester, const FighterGame(), phone.flipped);
    await tapText(tester, 'Fight as Jester Fester');
    await settle(tester);
    // Never fight back: the rival wins two rounds, then the next rival has to load.
    var sawNext = false;
    for (var i = 0; i < 260 && !sawNext; i++) {
      await run(tester, 1);
      sawNext = find.textContaining('Next rival in').evaluate().isNotEmpty;
    }
    expect(sawNext, true);
    await run(tester, 5);
    await settle(tester);
    await run(tester, 2);
    expect(find.byType(CircularProgressIndicator), findsNothing);
    await tester.tap(find.byTooltip('Pause'));
    await tester.pump();
    expect(find.textContaining('Rival 2 of 12'), findsOneWidget);
  });

  testWidgets('every fighter sheet has the frames the game asks for', (tester) async {
    await tester.runAsync(() async {
      for (final id in ['clawd', 'dragon', 'sarah']) {
        final sheet = await Sheet.load('fighter_$id');
        expect(sheet.frames, containsPair('hit body/5', anything));
        expect(sheet.frames.length, 113);
      }
    });
  });

  test('motion tracking follows a moving hand, mirrored', () {
    final tracker = MotionTracker(), still = Uint8List(80 * 60);
    expect(tracker.feed(still), null);
    final moved = Uint8List(80 * 60);
    for (var row = 10; row < 20; row++) {
      for (var column = 5; column < 15; column++) {
        moved[row * 80 + column] = 200;
      }
    }
    expect(tracker.feed(moved), closeTo(.88, .01), reason: 'the camera’s left is the player’s right');
    expect(tracker.feed(moved), null, reason: 'nothing moved');
  });

  test('camera frames are turned upright', () {
    // A 160×120 frame that is bright only in its top-left corner.
    final frame = Uint8List(160 * 120);
    for (var y = 0; y < 30; y++) {
      frame.fillRange(y * 160, y * 160 + 40, 255);
    }
    const corners = [0, 79, 59 * 80 + 79, 59 * 80];
    for (var turns = 0; turns < 4; turns++) {
      final grid = sampleGrid(frame, 160, 120, 160, 1, 0, turns);
      expect([for (final c in corners) grid[c] == 255], [for (var i = 0; i < 4; i++) i == turns], reason: '$turns turns');
    }
  });
}
