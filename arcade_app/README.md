# Safadis' Arcade (Flutter)

All seven arcade games as one native app, built for Android phones first. The web games in `../games` are unchanged.

```sh
cd arcade_app
flutter run                  # on a connected phone
flutter build apk --release  # build/app/outputs/flutter-apk/app-release.apk
flutter test
```

Built with Flutter 3.50.4. Release builds use the debug signing key until you add your own, which the Play Store requires.

## How it fits together

- `lib/models/`: game rules, ported from each web game's `model.js`. Plain Dart, no Flutter. `chess.dart` also replaces the chess.js library.
- `lib/games/`: one screen per game.
- `lib/core/`: sprite sheets, sound, the joystick and button stage used by the action games, the board game page, and camera motion tracking.
- `assets/`: character art, arenas and sounds **generated from the original JavaScript**. Don't edit these by hand.

## After changing the web games

- Changed a rig, arena, pose or sound recipe: `node arcade_app/tool/export_assets.mjs` (needs Playwright). Add a group name such as `fighters` to redo only part of it. Sound recipes are copied into that script, so change them there too.
- Changed a `model.js`: port the change to `lib/models/`, run `npm install` and `node arcade_app/tool/golden.mjs`, then `flutter test`. The tests replay recorded web playthroughs and compare the Dart version step by step.

## Differences from the web versions

- Characters are pre-drawn frames (about 12 per second) instead of live drawings.
- Master Match rivals speak with the phone's own voice.
- World Champion shows its score and clock on the field.
- Backgammon has a bearing-off tray to tap instead of a button.
- Camera play in Balloon Club is offered on Android and iOS only. Frames are examined in memory and never saved or sent.

Fonts: Anton and DM Sans, both under the SIL Open Font License.
