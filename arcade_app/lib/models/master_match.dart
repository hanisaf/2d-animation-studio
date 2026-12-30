// Master Match rules, rivals and round flow, ported from games/master-match/model.js.
import 'dart:math';

const codeLength = 4, maxTries = 10, colorCount = 5;
const pegNames = ['Red', 'Green', 'Yellow', 'Purple', 'Orange'];

typedef Hero = ({String id, String name, String tagline});

const heroes = <Hero>[
  (id: 'sami', name: 'Dr. Sami', tagline: 'Prescribes logical deduction'),
  (id: 'safadi', name: 'Professor Safadi', tagline: 'Calculates every permutation'),
  (id: 'alma', name: 'Alma', tagline: 'Spots patterns in every sparkle'),
  (id: 'danny', name: 'Danny', tagline: 'Fast guesses, big laughs'),
  (id: 'jenna', name: 'Jenna', tagline: 'Draws the winning pattern'),
  (id: 'housam', name: 'Housam', tagline: 'Pure mathematical precision'),
  (id: 'neptune', name: 'Neptune', tagline: 'Royal dolphin of the seven clues'),
  (id: 'jester_fester', name: 'Jester Fester', tagline: 'Always one trick ahead'),
  (id: 'robo_safadi', name: 'Robo-Safadi', tagline: 'COMPUTING OPTIMAL CODE.'),
  (id: 'dragon', name: 'Dragon', tagline: 'Curious mind, warm scales'),
];

Hero heroById(String id) => heroes.firstWhere((h) => h.id == id);

typedef RivalLines = ({String miss, String strong, String near, String lastWin});

const rivalLines = <String, RivalLines>{
  'sami': (miss: 'Time for a second opinion.', strong: 'The clues are looking healthy.', near: 'Three in place. One stubborn symptom.', lastWin: 'Just in time. That was a close call.'),
  'safadi': (miss: 'A useful result. Cross those colors off.', strong: 'That narrows the possibilities.', near: 'Three positions confirmed. One to resolve.', lastWin: 'The final trial confirms it.'),
  'alma': (
    miss: 'No sparkle in that one.',
    strong: 'There it is. The pattern is starting to sparkle!',
    near: 'Three stars lined up. One more!',
    lastWin: 'One last sparkle and the whole thing clicked!',
  ),
  'danny': (miss: 'Well, that guess tripped over its own feet.', strong: 'Now we’re cooking!', near: 'Three! That last peg is dodging me.', lastWin: 'Ha! Right at the buzzer!'),
  'jenna': (miss: 'Back to the sketchbook.', strong: 'The outline is coming together.', near: 'Three inked in. One still in pencil.', lastWin: 'One final brushstroke did it.'),
  'housam': (
    miss: 'Zero matches. I’ll eliminate that set.',
    strong: 'Good. I can work with those constraints.',
    near: 'Three exact. One variable remains.',
    lastWin: 'Solved on the tenth try. Just enough.',
  ),
  'neptune': (miss: 'Nothing in that net.', strong: 'I’ve picked up the current!', near: 'Three caught. One slipped the net.', lastWin: 'Snagged it just before the tide turned!'),
  'jester_fester': (
    miss: 'That was the rehearsal. Obviously.',
    strong: 'Aha! Now for the next trick.',
    near: 'Three pegs in place. Who taught the fourth to vanish?',
    lastWin: 'A grand finale! I meant to leave it that late.',
  ),
  'robo_safadi': (miss: 'ZERO MATCHES. RECALCULATING.', strong: 'PATTERN DETECTED.', near: 'THREE POSITIONS CONFIRMED. ONE UNRESOLVED.', lastWin: 'CODE SOLVED. TRIES REMAINING: ZERO.'),
  'dragon': (miss: 'Well, that one went up in smoke.', strong: 'Now we’re getting warm.', near: 'Three in place. I can almost smell the last one.', lastWin: 'Got it with my last puff!'),
};

enum Difficulty { casual, clever, professor }

/// Blue counts the right color in the right slot; white the right color elsewhere.
typedef Clue = ({int blue, int white});

Clue scoreGuess(List<int> secret, List<int> guess) {
  var blue = 0, white = 0;
  final left = List.filled(colorCount, 0), tried = List.filled(colorCount, 0);
  for (var i = 0; i < secret.length; i++) {
    if (secret[i] == guess[i]) {
      blue++;
    } else {
      left[secret[i]]++;
      tried[guess[i]]++;
    }
  }
  for (var c = 0; c < colorCount; c++) {
    white += min(left[c], tried[c]);
  }
  return (blue: blue, white: white);
}

List<List<int>> allCodes({bool duplicates = false}) {
  final codes = <List<int>>[];
  void build(List<int> code) {
    if (code.length == codeLength) {
      codes.add(code);
      return;
    }
    for (var c = 0; c < colorCount; c++) {
      if (duplicates || !code.contains(c)) build([...code, c]);
    }
  }

  build(const []);
  return codes;
}

T _pick<T>(List<T> from, double Function() rng) => from[min(from.length - 1, (rng() * from.length).floor())];

class MasterMatchAI {
  MasterMatchAI({this.duplicates = false, this.difficulty = Difficulty.clever}) : codes = allCodes(duplicates: duplicates) {
    candidates = codes.toList();
  }

  final bool duplicates;
  final Difficulty difficulty;
  final List<List<int>> codes;
  late List<List<int>> candidates;
  final Set<String> tried = {};

  void observe(List<int> guess, Clue clue) {
    tried.add(guess.join(','));
    candidates = candidates.where((code) => scoreGuess(code, guess) == clue).toList();
  }

  List<int> chooseGuess(double Function() rng) {
    final pool = candidates.isNotEmpty ? candidates : codes;
    if (pool.length == 1) return pool[0].toList();
    if (tried.isEmpty) {
      if (difficulty == Difficulty.professor && duplicates) {
        // Classic Knuth-style two-pair opener with shuffled colors.
        final palette = List.generate(colorCount, (i) => i);
        for (var i = palette.length - 1; i > 0; i--) {
          final j = (rng() * (i + 1)).floor(), swap = palette[i];
          palette[i] = palette[j];
          palette[j] = swap;
        }
        return [palette[0], palette[0], palette[1], palette[1]];
      }
      return _pick(pool, rng).toList();
    }
    if (difficulty == Difficulty.casual && pool.length > 2 && rng() < .32) {
      // Mostly consistent, with an occasional loose guess so races stay lively.
      final fresh = codes.where((c) => !tried.contains(c.join(','))).toList();
      if (fresh.isNotEmpty) return _pick(fresh, rng).toList();
    }
    if (difficulty != Difficulty.professor) return _pick(pool, rng).toList();

    // Professor: minimize the worst case, preferring guesses that could be right.
    final keys = {for (final c in pool) c.join(',')};
    var bestRank = 1 << 30;
    var best = <List<int>>[];
    for (final guess in pool.length <= 40 ? codes : pool) {
      final buckets = <Clue, int>{};
      var worst = 0;
      for (final secret in pool) {
        worst = max(worst, buckets.update(scoreGuess(secret, guess), (n) => n + 1, ifAbsent: () => 1));
      }
      final rank = worst * 2 + (keys.contains(guess.join(',')) ? 0 : 1);
      if (rank < bestRank) {
        bestRank = rank;
        best = [guess];
      } else if (rank == bestRank) {
        best.add(guess);
      }
    }
    return _pick(best, rng).toList();
  }
}

class GuessRow {
  GuessRow(this.guess, this.clue);
  final List<int> guess;
  final Clue clue;
}

/// Four editable slots with a cursor; used for guesses and for the rival's secret.
class Draft {
  final List<int?> slots = List.filled(codeLength, null);
  int cursor = 0;

  bool get full => !slots.contains(null);
  bool get empty => slots.every((s) => s == null);

  void clear() {
    slots.fillRange(0, codeLength, null);
    cursor = 0;
  }

  void place(int color, [int? slot]) {
    final target = slot ?? cursor;
    slots[target] = color;
    cursor = target;
    for (var i = 1; i <= codeLength; i++) {
      final next = (target + i) % codeLength;
      if (slots[next] == null) {
        cursor = next;
        break;
      }
    }
  }

  /// Clears a slot, or the selected (else last filled) one.
  bool remove([int? slot]) {
    var target = slot ?? cursor;
    if (slot == null && slots[target] == null) target = slots.lastIndexWhere((s) => s != null);
    if (target < 0) return false;
    cursor = target;
    if (slots[target] == null) return false;
    slots[target] = null;
    return true;
  }

  void swap(int from, int to) {
    final held = slots[from];
    slots[from] = slots[to];
    slots[to] = held;
    cursor = to;
  }
}

class Board {
  Board(this.secret);
  List<int> secret;
  final List<GuessRow> rows = [];
  bool solved = false;
}

enum MasterState { selecting, pickSecret, playing, paused, won, lost, draw }

enum Mood { idle, think, happy, shock, win, lose }

class MasterMatchGame {
  MasterMatchGame({double Function()? rng}) : rng = rng ?? Random().nextDouble;

  final double Function() rng;
  bool versus = true, allowDuplicates = false;
  Difficulty difficulty = Difficulty.clever;
  String playerId = 'sami', rivalId = 'safadi';

  MasterState state = MasterState.selecting;
  bool rivalTurn = false;
  int score = 0, wins = 0, losses = 0, draws = 0, streak = 0;
  Board player = Board([0, 1, 2, 3]), rival = Board([1, 2, 3, 4]);
  final Draft guess = Draft(), secret = Draft();
  late MasterMatchAI ai;
  List<int>? pendingGuess;
  int revealed = 0;
  double _aiTimer = 0, _playerMoodTimer = 0, _rivalMoodTimer = 0, _bannerTimer = 0;
  Mood playerMood = Mood.idle, rivalMood = Mood.idle;
  String banner = '';
  bool bannerIsRemark = false;

  /// Called with a line for the rival to say aloud.
  void Function(String line)? onRemark;

  bool get finished => state == MasterState.won || state == MasterState.lost || state == MasterState.draw;
  bool get playerCanAct => state == MasterState.playing && !rivalTurn;
  Draft? get activeDraft => state == MasterState.pickSecret
      ? secret
      : playerCanAct
      ? guess
      : null;

  void choosePlayer(String id) {
    playerId = id;
    if (rivalId == id) rivalId = heroes.firstWhere((h) => h.id != id).id;
  }

  List<int> _randomCode() => _pick(allCodes(duplicates: allowDuplicates), rng).toList();

  void _say(String text, double seconds, {bool remark = false}) {
    banner = text;
    _bannerTimer = seconds;
    bannerIsRemark = remark;
  }

  void start({List<int>? playerSecret, List<int>? rivalSecret}) {
    player = Board(playerSecret ?? _randomCode());
    rival = Board(rivalSecret ?? _randomCode());
    guess.clear();
    secret.clear();
    ai = MasterMatchAI(duplicates: allowDuplicates, difficulty: difficulty);
    pendingGuess = null;
    revealed = 0;
    rivalTurn = false;
    playerMood = rivalMood = Mood.idle;
    _playerMoodTimer = _rivalMoodTimer = 0;
    if (versus && rivalSecret == null) {
      state = MasterState.pickSecret;
      _say('', 0);
    } else {
      state = MasterState.playing;
      _say(versus ? 'YOUR TURN · CRACK THE CODE!' : 'CRACK THE 4-PEG CODE!', 2.2);
    }
  }

  void returnToSelect() {
    state = MasterState.selecting;
    pendingGuess = null;
  }

  void togglePause() {
    if (state == MasterState.playing) {
      state = MasterState.paused;
    } else if (state == MasterState.paused) {
      state = MasterState.playing;
    }
  }

  /// Returns false when unique secrets block a repeated color.
  bool place(int color, [int? slot]) {
    final draft = activeDraft;
    if (draft == null) return false;
    // Guesses may always repeat colors, even when secrets may not.
    if (draft == secret && !allowDuplicates) {
      final existing = draft.slots.indexOf(color);
      if (existing >= 0 && existing != (slot ?? draft.cursor)) return false;
    }
    draft.place(color, slot);
    if (!bannerIsRemark) banner = '';
    return true;
  }

  void randomSecret() {
    if (state != MasterState.pickSecret) return;
    final code = _randomCode();
    for (final (i, c) in code.indexed) {
      secret.slots[i] = c;
    }
    secret.cursor = codeLength - 1;
  }

  bool get canLock => state == MasterState.pickSecret && secret.full && (allowDuplicates || secret.slots.toSet().length == codeLength);

  void lockSecret() {
    if (!canLock) return;
    rival.secret = secret.slots.cast<int>().toList();
    secret.clear();
    state = MasterState.playing;
    _say('CODE LOCKED! YOUR TURN!', 2);
  }

  bool get canSubmit => playerCanAct && player.rows.length < maxTries && guess.full;

  void _mood(bool isPlayer, Mood mood, double seconds) {
    if (isPlayer) {
      playerMood = mood;
      _playerMoodTimer = seconds;
    } else {
      rivalMood = mood;
      _rivalMoodTimer = seconds;
    }
  }

  Clue? submit() {
    if (!canSubmit) return null;
    final code = guess.slots.cast<int>().toList(), clue = scoreGuess(player.secret, code);
    player.rows.add(GuessRow(code, clue));
    guess.clear();
    banner = '';
    final solved = player.solved = clue.blue == codeLength;
    if (solved) {
      _mood(true, Mood.win, 4);
      _mood(false, Mood.shock, 2.4);
    } else if (clue.blue >= 2 || clue.blue + clue.white >= 3) {
      _mood(true, Mood.happy, 1.4);
    } else if (clue.blue + clue.white == 0) {
      _mood(true, Mood.shock, 1.4);
    } else {
      _mood(true, Mood.think, 1);
    }
    if (!versus) {
      if (solved) {
        _finish(MasterState.won, player.rows.length);
      } else if (player.rows.length >= maxTries) {
        _finish(MasterState.lost, player.rows.length);
      }
      return clue;
    }
    // The rival always gets to match the current row number.
    rivalTurn = true;
    pendingGuess = ai.chooseGuess(rng);
    revealed = 0;
    _aiTimer = .28;
    _mood(false, Mood.think, 2);
    if (solved) _say('CODE CRACKED! RIVAL GETS ONE LAST TRY!', 2);
    return clue;
  }

  void _commitRival() {
    final code = pendingGuess!, clue = scoreGuess(rival.secret, code);
    rival.rows.add(GuessRow(code, clue));
    ai.observe(code, clue);
    pendingGuess = null;
    revealed = 0;
    final solved = rival.solved = clue.blue == codeLength, row = rival.rows.length;
    if (player.solved && solved) return _finish(MasterState.draw, row);
    if (player.solved) return _finish(MasterState.won, player.rows.length);
    if (solved) return _finish(MasterState.lost, row);
    if (player.rows.length >= maxTries && row >= maxTries) return _finish(MasterState.draw, row);
    rivalTurn = false;
    final lines = rivalLines[rivalId]!;
    String? remark;
    if (clue.blue == codeLength - 1) {
      _mood(false, Mood.shock, 1.6);
      remark = lines.near;
    } else if (clue.blue >= 2 || clue.blue + clue.white >= 3) {
      _mood(false, Mood.happy, 1.6);
      remark = lines.strong;
    } else if (clue.blue + clue.white == 0) {
      _mood(false, Mood.shock, 1.2);
      remark = lines.miss;
    }
    if (remark != null) {
      _say(remark, 3.5, remark: true);
      onRemark?.call(remark);
    }
  }

  /// The rival's closing line when they solve on the very last try.
  String get victoryQuote => versus && rival.solved && rival.rows.length == maxTries ? rivalLines[rivalId]!.lastWin : '';

  void _finish(MasterState outcome, int tries) {
    state = outcome;
    rivalTurn = false;
    pendingGuess = null;
    banner = '';
    if (outcome == MasterState.won) {
      final bonus = (maxTries - tries + 1) * 120;
      final skill = !versus
          ? 1.0
          : switch (difficulty) {
              Difficulty.professor => 1.5,
              Difficulty.clever => 1.2,
              Difficulty.casual => 1.0,
            };
      score += ((300 + bonus) * skill * (allowDuplicates ? 1.25 : 1)).round();
      wins++;
      streak++;
      _mood(true, Mood.win, 99);
      _mood(false, Mood.lose, 99);
    } else if (outcome == MasterState.lost) {
      losses++;
      streak = 0;
      _mood(true, Mood.lose, 99);
      _mood(false, Mood.win, 99);
      if (victoryQuote.isNotEmpty) onRemark?.call(victoryQuote);
    } else {
      draws++;
      _mood(true, Mood.shock, 99);
      _mood(false, Mood.shock, 99);
    }
  }

  void step(double dt) {
    if (state == MasterState.selecting || state == MasterState.paused) return;
    if (_playerMoodTimer > 0 && (_playerMoodTimer -= dt) <= 0 && !finished) playerMood = Mood.idle;
    if (_rivalMoodTimer > 0 && (_rivalMoodTimer -= dt) <= 0 && !finished) rivalMood = Mood.idle;
    if (_bannerTimer > 0 && (_bannerTimer -= dt) <= 0) banner = '';
    // Staggered rival pegs, for a tabletop feel.
    if (state != MasterState.playing || pendingGuess == null) return;
    _aiTimer -= dt;
    if (_aiTimer > 0) return;
    if (revealed < codeLength) {
      revealed++;
      _aiTimer = revealed < codeLength ? .14 : .22;
    } else {
      _commitRival();
    }
  }
}
