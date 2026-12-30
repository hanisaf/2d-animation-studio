import 'dart:async';

import 'package:material_ui/material_ui.dart';

import '../core/sheet.dart';
import '../core/theme.dart';
import '../games/backgammon_game.dart';
import '../games/balloon_game.dart';
import '../games/chess_game.dart';
import '../games/fighter_game.dart';
import '../games/master_match_game.dart';
import '../games/robo_game.dart';
import '../games/soccer_game.dart';

class GameEntry {
  const GameEntry(this.title, this.edition, this.blurb, this.color, this.art, this.open);
  final String title, edition, blurb;
  final Color color;

  /// Sprites shown on the card, as (sheet, frame).
  final List<(String, String)> art;
  final Widget Function() open;
}

final games = <GameEntry>[
  GameEntry('Damascus Balloon Club', 'Camera play · Solo', 'Keep the balloon flying through Al-Azm Palace. Wave at the camera or drag to move.', const Color(0xFFFFAC97), const [
    ('balloon', 'alma/1'),
    ('balloon', 'danny/1'),
  ], () => const BalloonGame()),
  GameEntry('Backgammon', '3 opponents · Two players', 'Race Professor Safadi, Dr. Sami, Sarah or a friend to bear off all 15 checkers.', const Color(0xFF86DDBF), const [
    ('portraits', 'table/sami/0'),
    ('portraits', 'table/sarah/0'),
  ], () => const BackgammonGame()),
  GameEntry('Chess Club', 'Vs. Professor · Two players', 'Take on Professor Safadi at four difficulty levels, or play a friend.', const Color(0xFFF3C679), const [
    ('chess', 'wk'),
    ('chess', 'bn'),
  ], () => const ChessGame()),
  GameEntry('Master Match', '5 colors · 4 slots · VS Rival & Solo', 'Crack the hidden 4-peg code in 10 tries, before your rival cracks theirs.', const Color(0xFF7CC6FF), const [
    ('moods', 'jester_fester/happy'),
    ('moods', 'dragon/think'),
  ], () => const MasterMatchScreen()),
  GameEntry('Family Fighter', '13 fighters · Best of three', 'Choose your fighter and take on all twelve rivals, from Old Damascus to Palmyra.', const Color(0xFF80DFCF), const [
    ('portraits', 'fight/princess_pearl'),
    ('portraits', 'fight/sarah'),
  ], () => const FighterGame()),
  GameEntry('Robo Invader', 'The Ultimate Edition · Eight heroes', 'Eight heroes. Rainbow bolts. One robot invasion.', const Color(0xFFFF5A5A), const [
    ('robots', '0'),
    ('robots', '1'),
  ], () => const RoboGameScreen()),
  GameEntry('World Champion', 'Safadis’ Cup · Grown-ups vs. kids', 'Pick a side, pass, chip and score in a 90-second football match.', const Color(0xFFE9CB73), const [
    ('soccer', 'housam/1'),
    ('soccer', 'jenna/2'),
  ], () => const SoccerGame()),
];

class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context) => Scaffold(
    body: DecoratedBox(
      decoration: const BoxDecoration(
        gradient: RadialGradient(center: Alignment(0, -.8), radius: 1.1, colors: [Color(0xFF43323A), Palette.plum]),
      ),
      child: SafeArea(
        child: LayoutBuilder(
          builder: (context, box) {
            final wide = box.maxWidth >= 720;
            return SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(16, 14, 16, 28),
              child: Center(
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 1080),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Text('Safadis’ Arcade', style: display.copyWith(fontSize: 38, color: Palette.gold)),
                      const SizedBox(height: 4),
                      const Text('Presented under mild academic protest.', style: TextStyle(color: Palette.mist, fontSize: 15)),
                      const SizedBox(height: 16),
                      const Hosts(),
                      const SizedBox(height: 18),
                      Wrap(
                        spacing: 14,
                        runSpacing: 14,
                        children: [for (final game in games) SizedBox(width: wide ? (box.maxWidth.clamp(0, 1112) - 46.5) / 2 : double.infinity, child: GameCard(game))],
                      ),
                    ],
                  ),
                ),
              ),
            );
          },
        ),
      ),
    ),
  );
}

class GameCard extends StatelessWidget {
  const GameCard(this.game, {super.key});
  final GameEntry game;

  @override
  Widget build(BuildContext context) => Semantics(
    button: true,
    child: Material(
      color: Palette.night,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14),
        side: const BorderSide(color: Palette.line, width: 1.5),
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => game.open())),
        child: SizedBox(
          height: 148,
          child: Row(
            children: [
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(16, 12, 4, 12),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      FittedBox(
                        fit: BoxFit.scaleDown,
                        child: Text(game.title, style: display.copyWith(fontSize: 25, color: game.color)),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        game.edition,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(color: Palette.cream, fontSize: 12),
                      ),
                      const SizedBox(height: 6),
                      Text(
                        game.blurb,
                        maxLines: 3,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(color: Palette.mist, fontSize: 14, height: 1.35),
                      ),
                    ],
                  ),
                ),
              ),
              Container(
                width: 122,
                height: double.infinity,
                padding: const EdgeInsets.fromLTRB(6, 14, 6, 0),
                color: game.color.withValues(alpha: .16),
                child: ExcludeSemantics(
                  child: Row(
                    children: [for (final (sheet, frame) in game.art) Expanded(child: Sprite(sheet, frame, alignment: Alignment.bottomCenter))],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    ),
  );
}

/// Dr. Sami and Professor Safadi, who would rather you went outside.
class Hosts extends StatefulWidget {
  const Hosts({super.key});

  @override
  State<Hosts> createState() => _HostsState();
}

class _HostsState extends State<Hosts> {
  late final Timer _timer;
  int _beat = 0;

  @override
  void initState() {
    super.initState();
    _timer = Timer.periodic(const Duration(milliseconds: 200), (_) => setState(() => _beat++));
  }

  @override
  void dispose() {
    _timer.cancel();
    super.dispose();
  }

  /// Skeptical at rest, a short reaction every six seconds, and blinks in between.
  int _face(int host) {
    if (MediaQuery.disableAnimationsOf(context)) return 0;
    final t = _beat + host * 9, phase = t % 30;
    if (phase == 6 || phase == 20 || phase == 29) return 1;
    return phase > 20 ? 2 + (t ~/ 30 + host * 2) % 4 : 0;
  }

  Widget _host(int i, String id, String quote) => Expanded(
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.end,
      children: [
        SizedBox(
          width: 74,
          height: 118,
          child: Sprite('portraits', 'host/$id/${_face(i)}', fit: BoxFit.cover, alignment: Alignment.topCenter),
        ),
        const SizedBox(width: 6),
        Expanded(
          child: Container(
            margin: const EdgeInsets.only(bottom: 22),
            padding: const EdgeInsets.all(10),
            decoration: const BoxDecoration(
              color: Palette.cream,
              borderRadius: BorderRadius.only(topLeft: Radius.circular(12), topRight: Radius.circular(12), bottomRight: Radius.circular(12)),
            ),
            child: Text(
              quote,
              style: const TextStyle(color: Palette.espresso, fontSize: 13, height: 1.3, fontWeight: FontWeight.w800),
            ),
          ),
        ),
      ],
    ),
  );

  @override
  Widget build(BuildContext context) =>
      Row(crossAxisAlignment: CrossAxisAlignment.end, children: [_host(0, 'sami', 'My prescription is a screen break.'), const SizedBox(width: 10), _host(1, 'safadi', 'Go investigate a tree.')]);
}
