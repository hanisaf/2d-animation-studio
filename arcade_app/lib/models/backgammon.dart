// Backgammon rules and rivals, ported from games/backgammon/model.js.
// Ivory (+1) moves from 24 to 1. Wine (-1) moves in reverse.
// 0 and 25 serve as entry or exit depending on the side.
import 'dart:math';

/// Checkers per side, indexed by +1 (ivory) or -1 (wine).
class Tally {
  const Tally([this.ivory = 0, this.wine = 0]);
  final int ivory, wine;
  int operator [](int side) => side == 1 ? ivory : wine;
  Tally add(int side, int n) => side == 1 ? Tally(ivory + n, wine) : Tally(ivory, wine + n);
}

class Position {
  const Position(this.board, [this.bar = const Tally(), this.off = const Tally()]);

  factory Position.start() {
    final board = List.filled(26, 0);
    for (final (i, n) in const [(24, 2), (13, 5), (8, 3), (6, 5)]) {
      board[i] = n;
      board[25 - i] = -n;
    }
    return Position(board);
  }

  final List<int> board;
  final Tally bar, off;
}

class Step {
  const Step(this.from, this.to, this.die);
  final int from, to, die;
  @override
  bool operator ==(Object other) => other is Step && other.from == from && other.to == to && other.die == die;
  @override
  int get hashCode => Object.hash(from, to, die);
  @override
  String toString() => '$from/$to($die)';
}

int entry(int side) => side == 1 ? 25 : 0;
int distance(int point, int side) => side == 1 ? point : 25 - point;

int pips(Position p, int side) {
  var sum = 25 * p.bar[side];
  for (final (i, n) in p.board.indexed) {
    sum += max(n * side, 0) * distance(i, side);
  }
  return sum;
}

Position move(Position p, int side, Step step) {
  final board = p.board.toList();
  var bar = p.bar, off = p.off;
  if (step.from == entry(side)) {
    bar = bar.add(side, -1);
  } else {
    board[step.from] -= side;
  }
  if (step.to == entry(-side)) {
    off = off.add(side, 1);
  } else {
    if (board[step.to] == -side) {
      bar = bar.add(-side, 1);
      board[step.to] = 0;
    }
    board[step.to] += side;
  }
  return Position(board, bar, off);
}

List<Step> _singles(Position p, int side, int die) {
  if (p.bar[side] > 0) {
    final from = entry(side), to = from - side * die;
    return p.board[to] * side >= -1 ? [Step(from, to, die)] : const [];
  }
  final moves = <Step>[];
  var far = 0;
  for (var r = 24; r > 0; r--) {
    final from = distance(r, side);
    if (p.board[from] * side <= 0) continue;
    if (far == 0) far = r;
    final to = from - side * die;
    if (r > die && p.board[to] * side >= -1) moves.add(Step(from, to, die));
    if (far <= 6 && (r == die || (r < die && far == r))) moves.add(Step(from, entry(-side), die));
  }
  return moves;
}

/// Every longest legal line for the dice. Searches both die orders.
/// A turn with no legal move is a single empty line.
List<List<Step>> turns(Position p, int side, List<int> dice) {
  var lines = <List<Step>>[], longest = 0;
  for (final die in dice.toSet()) {
    final rest = dice.toList()..remove(die);
    for (final step in _singles(p, side, die)) {
      for (final tail in turns(move(p, side, step), side, rest)) {
        if (tail.length + 1 > longest) {
          lines = [];
          longest = tail.length + 1;
        }
        if (tail.length + 1 == longest) lines.add([step, ...tail]);
      }
    }
  }
  if (longest == 1) {
    final high = lines.map((l) => l[0].die).reduce(max);
    return lines.where((l) => l[0].die == high).toList();
  }
  return longest > 0 ? lines : [[]];
}

/// 1 for a normal win, 2 for a gammon and 3 for a backgammon.
int multiplier(Position p, int side) {
  if (p.off[-side] > 0) return 1;
  var deep = p.bar[-side] > 0;
  for (final (i, n) in p.board.indexed) {
    if (n * side < 0 && distance(i, side) <= 6) deep = true;
  }
  return deep ? 3 : 2;
}

List<Step> choose(Position p, int side, List<List<Step>> lines, {bool easy = false, String style = 'safadi', double Function()? random}) {
  final rng = random ?? Random().nextDouble;
  if (easy && rng() < .55) return lines[(rng() * lines.length).floor()];
  late List<Step> best;
  var top = double.negativeInfinity;
  for (final line in lines) {
    final q = line.fold(p, (b, m) => move(b, side, m));
    double score = (pips(q, -side) - pips(q, side) + q.off[side] * 7 + q.bar[-side] * 6).toDouble();
    // Sarah targets blots. Sami pays a premium to keep checkers paired.
    if (style == 'sarah') score += 14 * q.bar[-side];
    var run = 0;
    for (final (i, n) in q.board.indexed) {
      final r = distance(i, side);
      if (n * side == 1) {
        score -= style == 'sami'
            ? 10
            : style == 'sarah'
            ? 1
            : r <= 6
            ? 4
            : 2;
      }
      run = n * side >= 2 ? run + 1 : 0;
      if (run > 0) score += run * 1.7 + (r <= 6 ? 3 : 0) - max(0, n * side - 4);
    }
    if (score > top) {
      best = line;
      top = score;
    }
  }
  return best;
}
