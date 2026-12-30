import 'dart:math';

import 'package:flutter/scheduler.dart';
import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import '../core/sheet.dart';
import '../core/sound.dart';
import '../core/theme.dart';
import '../models/master_match.dart';

const _color = Color(0xFF7CC6FF);
const _pegFill = [Color(0xFFE84343), Color(0xFF2ECC71), Color(0xFFFFD447), Color(0xFF9B5DE5), Color(0xFFFF8C42)];
const _pegShine = [Color(0xFFFF9A9A), Color(0xFF8BF5B6), Color(0xFFFFF3B0), Color(0xFFD6B3FF), Color(0xFFFFC69E)];
const _pegShade = [Color(0xFF8E1919), Color(0xFF157A3F), Color(0xFFB5810C), Color(0xFF522494), Color(0xFFB4480D)];

String _short(String name) => name.replaceFirst('Professor ', 'Prof. ');

/// A peg being dragged: its color, and the slot it came from if it was already placed.
typedef _Carried = ({int color, int? slot});

class MasterMatchScreen extends StatefulWidget {
  const MasterMatchScreen({super.key});

  @override
  State<MasterMatchScreen> createState() => _MasterMatchScreenState();
}

class _MasterMatchScreenState extends State<MasterMatchScreen> with SingleTickerProviderStateMixin, WidgetsBindingObserver {
  final _game = MasterMatchGame();
  late final Ticker _ticker;
  final _clock = ValueNotifier<double>(0);
  Duration _last = Duration.zero;
  Object? _seen;
  bool _pickRival = false, _peek = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _game.onRemark = Sound.speak;
    _ticker = createTicker((now) {
      final dt = min(.1, (now - _last).inMicroseconds / 1e6);
      _last = now;
      if (_game.state == MasterState.paused || _game.state == MasterState.selecting) return;
      _clock.value += dt;
      _game.step(dt);
      final g = _game, view = (g.state, g.rivalTurn, g.revealed, g.rival.rows.length, g.banner, g.playerMood, g.rivalMood);
      if (view != _seen) setState(() => _seen = view);
    })..start();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    Sound.stop();
    _ticker.dispose();
    _clock.dispose();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state != AppLifecycleState.resumed && _game.state == MasterState.playing) _pause();
  }

  void _pause() => setState(() {
    Sound.stop();
    _game.togglePause();
  });

  void _start() => setState(() {
    Sound.stop();
    _peek = false;
    _game.start();
  });

  void _place(int color, [int? slot]) {
    final placed = _game.place(color, slot);
    HapticFeedback.selectionClick();
    setState(() {});
    if (!placed && _game.state == MasterState.pickSecret) {
      ScaffoldMessenger.of(context)
        ..clearSnackBars()
        ..showSnackBar(SnackBar(content: Text('${pegNames[color]} is already in the code.'), duration: const Duration(seconds: 2)));
    }
  }

  void _drop(_Carried peg, int slot) {
    if (peg.slot == null) return _place(peg.color, slot);
    if (peg.slot != slot) setState(() => _game.activeDraft?.swap(peg.slot!, slot));
  }

  @override
  Widget build(BuildContext context) {
    final playing = _game.state != MasterState.selecting;
    return PopScope(
      canPop: !playing,
      onPopInvokedWithResult: (popped, _) {
        if (popped) return;
        Sound.stop();
        setState(_game.returnToSelect);
      },
      child: Scaffold(
        appBar: AppBar(
          backgroundColor: Palette.plum,
          surfaceTintColor: Colors.transparent,
          foregroundColor: Palette.cream,
          titleSpacing: 0,
          leading: BackButton(onPressed: () => Navigator.maybePop(context)),
          title: Text('Master Match', style: display.copyWith(fontSize: 24, color: _color)),
          actions: [
            if (!playing) IconButton(tooltip: 'Practice a guess', onPressed: _practice, icon: const Icon(Icons.help_outline)),
            ValueListenableBuilder(
              valueListenable: Sound.enabled,
              builder: (context, on, _) => IconButton(tooltip: on ? 'Mute rival' : 'Unmute rival', onPressed: Sound.toggle, icon: Icon(on ? Icons.volume_up : Icons.volume_off)),
            ),
            if (_game.state == MasterState.playing) IconButton(tooltip: 'Pause', onPressed: _pause, icon: const Icon(Icons.pause)),
          ],
        ),
        body: SafeArea(child: playing ? _table() : _setup()),
      ),
    );
  }

  // ---------------- Setup ----------------

  Widget _setup() {
    final g = _game, choosing = _pickRival && g.versus ? g.rivalId : g.playerId;
    return Column(
      children: [
        Expanded(
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 720),
              child: ListView(
                padding: const EdgeInsets.fromLTRB(16, 6, 16, 16),
                children: [
                  Row(
                    children: [
                      _contender('You', g.playerId, Palette.gold, !_pickRival, () => setState(() => _pickRival = false)),
                      if (g.versus) ...[
                        Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 10),
                          child: Text('VS', style: display.copyWith(fontSize: 22, color: Palette.red)),
                        ),
                        _contender('Rival', g.rivalId, _color, _pickRival, () => setState(() => _pickRival = true)),
                      ],
                    ],
                  ),
                  const SizedBox(height: 14),
                  Text(_pickRival && g.versus ? 'Choose your rival' : 'Choose your player', style: const TextStyle(color: Palette.mist, fontSize: 14)),
                  const SizedBox(height: 8),
                  GridView.extent(
                    maxCrossAxisExtent: 84,
                    mainAxisSpacing: 8,
                    crossAxisSpacing: 8,
                    childAspectRatio: .82,
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    children: [
                      for (final hero in heroes)
                        Opacity(
                          opacity: _pickRival && hero.id == g.playerId ? .3 : 1,
                          child: Material(
                            color: hero.id == choosing ? const Color(0xFF3B2F45) : Palette.night,
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(8),
                              side: BorderSide(color: hero.id == choosing ? (_pickRival ? _color : Palette.gold) : Palette.line, width: hero.id == choosing ? 2.5 : 1),
                            ),
                            child: InkWell(
                              onTap: _pickRival && hero.id == g.playerId ? null : () => setState(() => _pickRival && g.versus ? g.rivalId = hero.id : g.choosePlayer(hero.id)),
                              child: Semantics(
                                label: hero.name,
                                button: true,
                                selected: hero.id == choosing,
                                child: Padding(padding: const EdgeInsets.all(5), child: Sprite('moods', '${hero.id}/idle')),
                              ),
                            ),
                          ),
                        ),
                    ],
                  ),
                  const SizedBox(height: 18),
                  Choices(
                    label: 'Mode',
                    options: const {true: 'Vs. rival', false: 'Solo'},
                    value: g.versus,
                    onChanged: (v) => setState(() {
                      g.versus = v;
                      _pickRival = _pickRival && v;
                    }),
                  ),
                  if (g.versus) ...[
                    const SizedBox(height: 14),
                    Choices(
                      label: 'Rival skill',
                      options: const {Difficulty.casual: 'Casual', Difficulty.clever: 'Clever', Difficulty.professor: 'Professor'},
                      value: g.difficulty,
                      onChanged: (v) => setState(() => g.difficulty = v),
                    ),
                  ],
                  const SizedBox(height: 14),
                  Choices(label: 'Repeated colors in the code', options: const {false: 'Never', true: 'Allowed'}, value: g.allowDuplicates, onChanged: (v) => setState(() => g.allowDuplicates = v)),
                ],
              ),
            ),
          ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 14),
          child: Row(
            children: [
              Expanded(
                child: OutlinedButton(onPressed: _practice, child: const Text('Practice a guess')),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: FilledButton(onPressed: _start, child: const Text('Start match')),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _contender(String role, String id, Color color, bool active, VoidCallback onTap) {
    final hero = heroById(id);
    return Expanded(
      child: Material(
        color: Palette.night,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
          side: BorderSide(color: active ? color : Palette.line, width: active ? 2.5 : 1),
        ),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.all(10),
            child: Column(
              children: [
                SizedBox(height: 122, child: Sprite('moods', '$id/happy', flip: role == 'Rival')),
                const SizedBox(height: 6),
                Text(
                  role,
                  style: TextStyle(color: color, fontSize: 13, fontWeight: FontWeight.w800),
                ),
                Text(_short(hero.name), maxLines: 1, style: display.copyWith(fontSize: 20)),
                Text(
                  hero.tagline,
                  textAlign: TextAlign.center,
                  maxLines: 2,
                  style: const TextStyle(color: Palette.mist, fontSize: 12.5, height: 1.3),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Future<void> _practice() => showDialog<void>(context: context, builder: (_) => const _PracticeDialog());

  // ---------------- Table ----------------

  Widget _table() {
    final g = _game, picking = g.state == MasterState.pickSecret;
    return Stack(
      children: [
        LayoutBuilder(
          builder: (context, box) {
            final wide = box.maxWidth >= 640, sideways = box.maxWidth > box.maxHeight && box.maxHeight < 560;
            final Widget boards;
            if (picking) {
              boards = _secretPicker();
            } else if (g.versus && wide) {
              boards = Row(
                children: [
                  Expanded(child: _board(true)),
                  const SizedBox(width: 12),
                  Expanded(child: _board(false)),
                ],
              );
            } else {
              boards = _board(!(_peek && g.versus));
            }
            if (sideways) {
              return Padding(
                padding: const EdgeInsets.fromLTRB(12, 0, 12, 10),
                child: Row(
                  children: [
                    Expanded(flex: 3, child: boards),
                    const SizedBox(width: 14),
                    Expanded(
                      flex: 2,
                      child: SingleChildScrollView(child: Column(children: [_contenders(), const SizedBox(height: 10), _dock()])),
                    ),
                  ],
                ),
              );
            }
            return Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 860),
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(12, 0, 12, 10),
                  child: Column(
                    children: [
                      _contenders(),
                      const SizedBox(height: 8),
                      Expanded(child: boards),
                      const SizedBox(height: 10),
                      _dock(),
                    ],
                  ),
                ),
              ),
            );
          },
        ),
        if (g.state == MasterState.paused || g.finished) Positioned.fill(child: _result()),
      ],
    );
  }

  Widget _face(String id, Mood mood, bool rival, bool active) {
    final frame = switch (mood) {
      Mood.win => 'happy',
      _ => mood.name,
    };
    return ValueListenableBuilder(
      valueListenable: _clock,
      builder: (context, t, _) {
        final still = MediaQuery.disableAnimationsOf(context);
        final lively = !still && (mood == Mood.happy || mood == Mood.win), blink = !still && mood == Mood.idle && (t + (rival ? 1.7 : 0)) % 3.8 > 3.66;
        return Transform.translate(
          offset: Offset(0, lively ? -4 * sin(t * 8).abs() : 0),
          child: Bust('moods', '$id/${blink ? 'blink' : frame}', flip: rival, border: active ? (rival ? _color : Palette.gold) : Palette.line),
        );
      },
    );
  }

  Widget _contenders() {
    final g = _game, picking = g.state == MasterState.pickSecret;
    String clue(Board b) => b.rows.isEmpty ? 'No guesses yet' : 'Try ${b.rows.length}: ${b.rows.last.clue.blue} blue, ${b.rows.last.clue.white} white';
    final headline = g.banner.isNotEmpty
        ? g.banner
        : picking
        ? 'Set a code for ${_short(heroById(g.rivalId).name)}'
        : g.rivalTurn
        ? '${_short(heroById(g.rivalId).name)} is thinking…'
        : 'Try ${min(maxTries, g.player.rows.length + 1)} of $maxTries';
    return Row(
      children: [
        _face(g.playerId, g.playerMood, false, !g.rivalTurn),
        const SizedBox(width: 10),
        Expanded(
          child: SizedBox(
            height: 78,
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Semantics(
                  liveRegion: true,
                  child: Text(
                    g.bannerIsRemark && g.banner.isNotEmpty ? '“$headline”' : headline,
                    maxLines: 2,
                    textAlign: TextAlign.center,
                    style: TextStyle(fontWeight: FontWeight.w800, fontSize: 15, height: 1.25, color: g.bannerIsRemark && g.banner.isNotEmpty ? _color : Palette.gold),
                  ),
                ),
                if (g.versus && !picking)
                  Text(
                    'Rival · ${clue(g.rival)}',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(color: Palette.mist, fontSize: 12.5),
                  ),
                if (!picking)
                  Text(
                    'Score ${g.score} · Streak ${g.streak}',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(color: Palette.mist, fontSize: 12.5),
                  ),
              ],
            ),
          ),
        ),
        if (g.versus) ...[const SizedBox(width: 10), _face(g.rivalId, g.rivalMood, true, g.rivalTurn)],
      ],
    );
  }

  Widget _secretPicker() => Center(
    child: Container(
      constraints: const BoxConstraints(maxWidth: 440),
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: Palette.night,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: _color, width: 2),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text('The secret code', style: display.copyWith(fontSize: 24, color: _color)),
          const SizedBox(height: 4),
          Text(_game.allowDuplicates ? 'Pick four colors. Repeats are fine.' : 'Pick four different colors.', style: const TextStyle(color: Palette.mist, fontSize: 15)),
          const SizedBox(height: 16),
          Row(mainAxisAlignment: MainAxisAlignment.spaceEvenly, children: [for (var i = 0; i < codeLength; i++) _slot(i, _game.secret, 54)]),
        ],
      ),
    ),
  );

  /// An editable slot: tap to select, tap a selected peg to lift it out, or drag.
  Widget _slot(int i, Draft draft, double size) => DragTarget<_Carried>(
    onAcceptWithDetails: (details) => _drop(details.data, i),
    builder: (context, incoming, _) {
      final color = draft.slots[i], current = draft.cursor == i;
      final hole = Container(
        width: size,
        height: size,
        padding: const EdgeInsets.all(2.5),
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          color: const Color(0xFF1D1B26),
          border: Border.all(
            color: incoming.isNotEmpty
                ? Colors.white
                : current
                ? Palette.gold
                : const Color(0xFF8A869C),
            width: current || incoming.isNotEmpty ? 2.5 : 1.2,
          ),
        ),
        child: color == null ? null : Peg(color),
      );
      return Semantics(
        button: true,
        selected: current,
        label: 'Slot ${i + 1}, ${color == null ? 'empty' : pegNames[color]}',
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: () => setState(() => current && color != null ? draft.remove(i) : draft.cursor = i),
          child: color == null
              ? hole
              : Draggable<_Carried>(
                  data: (color: color, slot: i),
                  feedback: SizedBox.square(dimension: 52, child: Peg(color)),
                  childWhenDragging: Opacity(opacity: .4, child: hole),
                  child: hole,
                ),
        ),
      );
    },
  );

  Widget _board(bool mine) {
    final g = _game, board = mine ? g.player : g.rival, accent = mine ? Palette.gold : _color;
    return Container(
      padding: const EdgeInsets.fromLTRB(8, 7, 8, 8),
      decoration: BoxDecoration(
        gradient: const LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [Color(0xFFCFD3DF), Color(0xFF99A0B2)]),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: accent, width: 2),
      ),
      child: Column(
        children: [
          SizedBox(
            height: 22,
            child: Row(
              children: [
                Expanded(
                  flex: 64,
                  child: Text(
                    mine ? 'Your guesses' : '${_short(heroById(g.rivalId).name)}’s guesses',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(color: Color(0xFF23283B), fontWeight: FontWeight.w800, fontSize: 13),
                  ),
                ),
                const Expanded(
                  flex: 18,
                  child: Text(
                    'Blue',
                    textAlign: TextAlign.center,
                    style: TextStyle(color: Color(0xFF142CA8), fontWeight: FontWeight.w800, fontSize: 13),
                  ),
                ),
                const Expanded(
                  flex: 18,
                  child: Text(
                    'White',
                    textAlign: TextAlign.center,
                    style: TextStyle(color: Color(0xFF23283B), fontWeight: FontWeight.w800, fontSize: 13),
                  ),
                ),
              ],
            ),
          ),
          // Row 1 sits at the bottom, as on the tabletop game.
          for (var i = maxTries - 1; i >= 0; i--) Expanded(child: _row(i, board, mine)),
        ],
      ),
    );
  }

  Widget _row(int i, Board board, bool mine) {
    final g = _game, done = i < board.rows.length ? board.rows[i] : null;
    final current = i == board.rows.length && g.state == MasterState.playing && !board.solved;
    final editing = current && mine && !g.rivalTurn, pending = current && !mine ? g.pendingGuess : null;
    Widget clue(int n, Color on, Color off, Color text) => Expanded(
      flex: 18,
      child: Container(
        margin: const EdgeInsets.only(left: 4),
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: done == null
              ? const Color(0x3323283B)
              : n > 0
              ? on
              : off,
          borderRadius: BorderRadius.circular(5),
        ),
        child: done == null || n == 0
            ? null
            : FittedBox(
                child: Text('$n', style: display.copyWith(fontSize: 22, color: text)),
              ),
      ),
    );
    return Padding(
      padding: const EdgeInsets.only(top: 3),
      child: LayoutBuilder(
        builder: (context, box) {
          final size = min(box.maxHeight - 4, box.maxWidth * .13);
          return Row(
            children: [
              Expanded(
                flex: 64,
                child: Container(
                  decoration: BoxDecoration(
                    color: editing ? const Color(0xFF4A475C) : const Color(0xFF5F5C6E),
                    borderRadius: BorderRadius.circular(6),
                    border: Border.all(
                      color: editing
                          ? Palette.gold
                          : pending != null
                          ? _color
                          : const Color(0xFF3A3847),
                      width: editing || pending != null ? 2 : 1,
                    ),
                  ),
                  child: Row(
                    children: [
                      SizedBox(
                        width: 22,
                        child: Text(
                          '${i + 1}',
                          textAlign: TextAlign.center,
                          style: const TextStyle(fontSize: 11, color: Color(0xFFD7DBE8)),
                        ),
                      ),
                      for (var s = 0; s < codeLength; s++)
                        Expanded(
                          child: Center(
                            child: editing
                                ? _slot(s, g.guess, size)
                                : SizedBox.square(
                                    dimension: size - 2,
                                    child: done != null
                                        ? Peg(done.guess[s])
                                        : pending != null && s < g.revealed
                                        ? Peg(pending[s])
                                        : const FractionallySizedBox(
                                            widthFactor: .42,
                                            heightFactor: .42,
                                            child: DecoratedBox(
                                              decoration: BoxDecoration(shape: BoxShape.circle, color: Color(0xFF1D1B26)),
                                            ),
                                          ),
                                  ),
                          ),
                        ),
                    ],
                  ),
                ),
              ),
              clue(done?.clue.blue ?? 0, const Color(0xFF97ABED), const Color(0xFF7F8CB8), const Color(0xFF1228B8)),
              clue(done?.clue.white ?? 0, const Color(0xFF5E6274), const Color(0xFF7A7E90), Colors.white),
            ],
          );
        },
      ),
    );
  }

  Widget _dock() {
    final g = _game, picking = g.state == MasterState.pickSecret, draft = g.activeDraft, wide = MediaQuery.sizeOf(context).width >= 640;
    return Column(
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceEvenly,
          children: [
            for (var c = 0; c < colorCount; c++)
              Flexible(
                child: Opacity(
                  opacity: draft == null || (picking && !g.allowDuplicates && draft.slots.contains(c)) ? .35 : 1,
                  child: Draggable<_Carried>(
                    data: (color: c, slot: null),
                    maxSimultaneousDrags: draft == null ? 0 : 1,
                    feedback: SizedBox.square(dimension: 56, child: Peg(c)),
                    child: Semantics(
                      button: true,
                      label: pegNames[c],
                      child: GestureDetector(
                        behavior: HitTestBehavior.opaque,
                        onTap: draft == null ? null : () => _place(c),
                        child: ConstrainedBox(
                          constraints: const BoxConstraints(maxWidth: 52),
                          child: AspectRatio(
                            aspectRatio: 1,
                            child: Padding(padding: const EdgeInsets.all(2), child: Peg(c)),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
          ],
        ),
        const SizedBox(height: 10),
        Row(
          children: [
            Expanded(
              child: OutlinedButton(onPressed: draft == null || draft.empty ? null : () => setState(draft.remove), child: const Text('Clear')),
            ),
            if (picking) ...[
              const SizedBox(width: 8),
              Expanded(
                child: OutlinedButton(onPressed: () => setState(g.randomSecret), child: const Text('Random')),
              ),
            ],
            if (!picking && g.versus && !wide) ...[
              const SizedBox(width: 8),
              Expanded(
                child: OutlinedButton(onPressed: () => setState(() => _peek = !_peek), child: Text(_peek ? 'My board' : 'Rival')),
              ),
            ],
            const SizedBox(width: 8),
            Expanded(
              flex: 2,
              child: FilledButton(
                onPressed: picking
                    ? (g.canLock ? () => setState(g.lockSecret) : null)
                    : g.canSubmit
                    ? () => setState(() {
                        _peek = false;
                        g.submit();
                      })
                    : null,
                child: Text(picking ? 'Lock code' : 'Match?'),
              ),
            ),
          ],
        ),
      ],
    );
  }

  Widget _result() {
    final g = _game, rival = _short(heroById(g.rivalId).name), tries = g.player.rows.length;
    final paused = g.state == MasterState.paused;
    final (title, copy) = switch (g.state) {
      MasterState.paused => ('Take a breather', 'Dr. Sami approves of this brief screen pause.'),
      MasterState.won => ('Code cracked!', 'Solved in $tries ${tries == 1 ? 'try' : 'tries'}. Score ${g.score}, streak ${g.streak}.'),
      MasterState.draw => g.player.solved ? ('Dead heat!', 'You both cracked it on try $tries.') : ('Stalemate!', 'Nobody cracked the code in 10 tries.'),
      _ when !g.versus => ('Out of tries!', 'Study the code and try again.'),
      _ => ('$rival won!', g.victoryQuote.isNotEmpty ? '“${g.victoryQuote}”' : 'They cracked your code in ${g.rival.rows.length} tries.'),
    };
    Widget code(String label, List<int> secret) => Padding(
      padding: const EdgeInsets.only(top: 12),
      child: Row(
        children: [
          Expanded(child: Text(label, style: const TextStyle(fontSize: 14))),
          for (final c in secret)
            Padding(
              padding: const EdgeInsets.only(left: 6),
              child: SizedBox.square(dimension: 32, child: Peg(c)),
            ),
        ],
      ),
    );
    return ColoredBox(
      color: Palette.ink.withValues(alpha: .7),
      child: Center(
        child: SingleChildScrollView(
          child: Container(
            width: 340,
            margin: const EdgeInsets.all(16),
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: Palette.night,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: Palette.gold, width: 2),
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  title,
                  textAlign: TextAlign.center,
                  style: display.copyWith(fontSize: 32, color: Palette.gold),
                ),
                const SizedBox(height: 6),
                Text(copy, textAlign: TextAlign.center, style: const TextStyle(fontSize: 16, height: 1.4)),
                if (!paused) code('Your code to crack', g.player.secret),
                if (!paused && g.versus) code('$rival’s code', g.rival.secret),
                const SizedBox(height: 18),
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton(onPressed: () => setState(g.returnToSelect), child: const Text('Setup')),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: FilledButton(onPressed: paused ? _pause : _start, child: Text(paused ? 'Resume' : 'Play again')),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// A glossy plastic peg.
class Peg extends StatelessWidget {
  const Peg(this.color, {super.key});
  final int color;

  @override
  Widget build(BuildContext context) => DecoratedBox(
    decoration: BoxDecoration(
      shape: BoxShape.circle,
      border: Border.all(color: const Color(0x59FFFFFF)),
      gradient: RadialGradient(center: const Alignment(-.35, -.4), radius: .85, colors: [_pegShine[color], _pegFill[color], _pegShade[color]], stops: const [0, .45, 1]),
    ),
    child: const SizedBox.expand(),
  );
}

class _PracticeDialog extends StatefulWidget {
  const _PracticeDialog();

  @override
  State<_PracticeDialog> createState() => _PracticeDialogState();
}

class _PracticeDialogState extends State<_PracticeDialog> {
  bool _checked = false;

  Widget _pegs(String label, List<int> code, Map<int, Color> marks) => Padding(
    padding: const EdgeInsets.only(top: 12),
    child: Row(
      children: [
        Expanded(child: Text(label)),
        for (final (i, c) in code.indexed)
          Container(
            width: 38,
            height: 38,
            margin: const EdgeInsets.only(left: 4),
            padding: const EdgeInsets.all(3),
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              border: Border.all(width: 2.5, color: _checked ? marks[i] ?? Colors.transparent : Colors.transparent),
            ),
            child: Peg(c),
          ),
      ],
    ),
  );

  @override
  Widget build(BuildContext context) => AlertDialog(
    title: Text('Practice a guess', style: display.copyWith(fontSize: 24)),
    content: SingleChildScrollView(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text('Blue means the right color in the right slot. White means the right color in the wrong slot.', style: TextStyle(height: 1.4)),
          if (_checked) _pegs('Code', const [0, 1, 2, 3], const {0: _color, 2: Colors.white}),
          _pegs('Guess', const [0, 2, 4, 4], const {0: _color, 1: Colors.white}),
          if (_checked)
            const Padding(
              padding: EdgeInsets.only(top: 14),
              child: Text(
                'That scores 1 blue and 1 white. Red is in the first slot of both rows. Yellow is in the code, but in slot 3.\n\nIn a match you only see the counts, so you work out which pegs earned them.',
                style: TextStyle(height: 1.4),
              ),
            ),
        ],
      ),
    ),
    actions: [
      if (_checked)
        FilledButton(onPressed: () => Navigator.pop(context), child: const Text('Got it'))
      else
        FilledButton(onPressed: () => setState(() => _checked = true), child: const Text('Check the guess')),
    ],
  );
}
