// Pure DOM-free Master Match simulation, exact scoring, and constraint-based AI solver.
export const WIDTH = 960;
export const HEIGHT = 540;
export const CODE_LENGTH = 4;
export const MAX_TRIES = 10;

export const COLORS = [
  { id: 0, name: 'Red',    short: '1', fill: '#E84343', hi: '#FF9A9A', shade: '#8E1919', rim: '#4A0B0B' },
  { id: 1, name: 'Green',  short: '2', fill: '#2ECC71', hi: '#8BF5B6', shade: '#157A3F', rim: '#0A3E20' },
  { id: 2, name: 'Yellow', short: '3', fill: '#FFD447', hi: '#FFF3B0', shade: '#B5810C', rim: '#5A3D05' },
  { id: 3, name: 'Purple', short: '4', fill: '#9B5DE5', hi: '#D6B3FF', shade: '#522494', rim: '#2A104E' },
  { id: 4, name: 'Orange', short: '5', fill: '#FF8C42', hi: '#FFC69E', shade: '#B4480D', rim: '#5A2104' },
];

export const HEROES = [
  { id: 'sami',          name: 'Dr. Sami',         tagline: 'Prescribes logical deduction',       scale: 4.0,  yOff: 0 },
  { id: 'safadi',        name: 'Professor Safadi', tagline: 'Calculates every permutation',       scale: 4.0,  yOff: 0 },
  { id: 'alma',          name: 'Alma',             tagline: 'Spots patterns in every sparkle',    scale: 4.9,  yOff: 0 },
  { id: 'danny',         name: 'Danny',            tagline: 'Fast guesses, big laughs',           scale: 4.1,  yOff: 0 },
  { id: 'jenna',         name: 'Jenna',            tagline: 'Draws the winning pattern',          scale: 4.1,  yOff: 0 },
  { id: 'housam',        name: 'Housam',           tagline: 'Pure mathematical precision',        scale: 3.8,  yOff: 0 },
  { id: 'neptune',       name: 'Neptune',          tagline: 'Royal dolphin of the seven clues',   scale: 5.0,  yOff: 12 },
  { id: 'jester_fester', name: 'Jester Fester',    tagline: 'Always one trick ahead',             scale: 4.3,  yOff: 0 },
  { id: 'robo_safadi',   name: 'Robo-Safadi',      tagline: 'COMPUTING OPTIMAL CODE.',            scale: 4.1,  yOff: 0 },
  { id: 'dragon',        name: 'Dragon',           tagline: 'Curious mind, warm scales',          scale: 3.1,  yOff: 14 },
];

export const DIFFICULTIES = ['casual', 'clever', 'professor'];

/**
 * Exact Mastermind scoring:
 * - blue: correct color AND correct position
 * - white: correct color in wrong position (no double-counting duplicates)
 */
export function scoreGuess(secret, guess, colorCount = COLORS.length) {
  if (!Array.isArray(secret) || !Array.isArray(guess) || secret.length !== guess.length) {
    throw new Error('Secret and guess must be arrays of equal length.');
  }
  let blue = 0;
  const remSecret = new Array(colorCount).fill(0);
  const remGuess = new Array(colorCount).fill(0);
  for (let i = 0; i < secret.length; i++) {
    if (secret[i] === guess[i]) {
      blue++;
    } else {
      remSecret[secret[i]]++;
      remGuess[guess[i]]++;
    }
  }
  let white = 0;
  for (let c = 0; c < colorCount; c++) {
    white += Math.min(remSecret[c], remGuess[c]);
  }
  return { blue, white };
}

export function generateAllCodes(colorCount = COLORS.length, codeLength = CODE_LENGTH, allowDuplicates = false) {
  const results = [];
  const current = new Array(codeLength);
  const used = new Array(colorCount).fill(false);
  function build(depth) {
    if (depth === codeLength) {
      results.push(current.slice());
      return;
    }
    for (let c = 0; c < colorCount; c++) {
      if (!allowDuplicates && used[c]) continue;
      used[c] = true;
      current[depth] = c;
      build(depth + 1);
      used[c] = false;
    }
  }
  build(0);
  return results;
}

export function generateSecret(rng = Math.random, options = {}) {
  const { colorCount = COLORS.length, codeLength = CODE_LENGTH, allowDuplicates = false } = options;
  const pool = generateAllCodes(colorCount, codeLength, allowDuplicates);
  const idx = Math.min(pool.length - 1, Math.floor(rng() * pool.length));
  return pool[idx].slice();
}

export class MasterMatchAI {
  constructor(options = {}) {
    this.colorCount = options.colorCount ?? COLORS.length;
    this.codeLength = options.codeLength ?? CODE_LENGTH;
    this.allowDuplicates = options.allowDuplicates ?? false;
    this.difficulty = options.difficulty ?? 'clever';
    this.allCodes = generateAllCodes(this.colorCount, this.codeLength, this.allowDuplicates);
    this.reset();
  }

  reset() {
    this.candidates = this.allCodes.slice();
    this.history = [];
  }

  observe(guess, feedback) {
    this.history.push({ guess: guess.slice(), feedback: { ...feedback } });
    this.candidates = this.candidates.filter(code => {
      const s = scoreGuess(code, guess, this.colorCount);
      return s.blue === feedback.blue && s.white === feedback.white;
    });
  }

  chooseGuess(rng = Math.random) {
    const pool = this.candidates.length > 0 ? this.candidates : this.allCodes;
    if (pool.length === 1) return pool[0].slice();

    // First turn opening guess: varied strong start.
    if (this.history.length === 0) {
      if (this.difficulty === 'professor' && this.allowDuplicates) {
        // Classic Knuth-style two-pair opener [a, a, b, b] with shuffled colors.
        const palette = Array.from({ length: this.colorCount }, (_, i) => i);
        for (let i = palette.length - 1; i > 0; i--) {
          const j = Math.floor(rng() * (i + 1));
          [palette[i], palette[j]] = [palette[j], palette[i]];
        }
        return [palette[0], palette[0], palette[1], palette[1]];
      }
      const idx = Math.min(pool.length - 1, Math.floor(rng() * pool.length));
      return pool[idx].slice();
    }

    if (this.difficulty === 'casual') {
      // Casual AI: mostly consistent, occasionally picks a near-miss from earlier space so races stay lively.
      if (pool.length > 2 && rng() < 0.32) {
        const tried = new Set(this.history.map(h => h.guess.join(',')));
        const fresh = this.allCodes.filter(c => !tried.has(c.join(',')));
        if (fresh.length > 0) {
          return fresh[Math.min(fresh.length - 1, Math.floor(rng() * fresh.length))].slice();
        }
      }
      const idx = Math.min(pool.length - 1, Math.floor(rng() * pool.length));
      return pool[idx].slice();
    }

    if (this.difficulty === 'clever') {
      const idx = Math.min(pool.length - 1, Math.floor(rng() * pool.length));
      return pool[idx].slice();
    }

    // Professor difficulty: minimax over consistent candidates (and full pool when small enough).
    const evalSet = pool.length <= 40 ? this.allCodes : pool;
    const candidateKeys = new Set(pool.map(c => c.join(',')));
    let bestScore = Infinity;
    let bestGuesses = [];
    const buckets = new Map();

    for (const guess of evalSet) {
      buckets.clear();
      let worst = 0;
      for (const secret of pool) {
        const { blue, white } = scoreGuess(secret, guess, this.colorCount);
        const key = (blue << 4) | white;
        const count = (buckets.get(key) || 0) + 1;
        buckets.set(key, count);
        if (count > worst) {
          worst = count;
          if (worst > bestScore) break;
        }
      }
      const inCandidates = candidateKeys.has(guess.join(','));
      const rank = worst * 2 + (inCandidates ? 0 : 1);
      if (rank < bestScore * 2 + (bestGuesses[0]?.inCandidates ? 0 : 1) || bestGuesses.length === 0) {
        bestScore = worst;
        bestGuesses = [{ guess, inCandidates }];
      } else if (rank === bestScore * 2 + (bestGuesses[0].inCandidates ? 0 : 1)) {
        bestGuesses.push({ guess, inCandidates });
      }
    }

    const pick = bestGuesses[Math.min(bestGuesses.length - 1, Math.floor(rng() * bestGuesses.length))];
    return pick.guess.slice();
  }
}

function makeBoard(secret) {
  return {
    secret: secret.slice(),
    rows: [],
    draft: new Array(CODE_LENGTH).fill(null),
    cursor: 0,
    solved: false,
    flashSlot: -1,
    flashTimer: 0,
  };
}

export class MasterMatchGame {
  constructor(options = {}) {
    this.rng = options.rng ?? Math.random;
    this.codeLength = options.codeLength ?? CODE_LENGTH;
    this.colorCount = options.colorCount ?? COLORS.length;
    this.maxTries = options.maxTries ?? MAX_TRIES;
    this.mode = options.mode ?? 'versus';
    this.difficulty = options.difficulty ?? 'clever';
    this.allowDuplicates = options.allowDuplicates ?? false;
    this.playerId = options.playerId ?? 'sami';
    this.rivalId = options.rivalId ?? 'safadi';
    this.onEvent = options.onEvent ?? null;

    this.state = 'selecting';
    this.turn = 'player';
    this.elapsed = 0;
    this.score = 0;
    this.wins = 0;
    this.losses = 0;
    this.draws = 0;
    this.streak = 0;
    this.playerCoverOpen = 0;
    this.rivalCoverOpen = 0;

    this.playerBoard = makeBoard([0, 1, 2, 3]);
    this.rivalBoard = makeBoard([1, 2, 3, 4]);
    this.rivalSecretDraft = new Array(CODE_LENGTH).fill(null);
    this.rivalSecretCursor = 0;
    this.rivalSecretFlashSlot = -1;
    this.rivalSecretFlashTimer = 0;
    this.ai = null;
    this.aiPendingGuess = null;
    this.aiRevealCount = 0;
    this.aiTimer = 0;
    this.equalizerActive = false;

    this.playerMood = 'idle';
    this.rivalMood = 'idle';
    this.playerMoodTimer = 0;
    this.rivalMoodTimer = 0;
    this.banner = '';
    this.bannerTimer = 0;
  }

  emit(type, payload = {}) {
    if (this.onEvent) this.onEvent(type, payload);
  }

  configure(opts = {}) {
    if (opts.mode === 'versus' || opts.mode === 'solo') this.mode = opts.mode;
    if (DIFFICULTIES.includes(opts.difficulty)) this.difficulty = opts.difficulty;
    if (typeof opts.allowDuplicates === 'boolean') this.allowDuplicates = opts.allowDuplicates;
    if (opts.playerId && HEROES.some(h => h.id === opts.playerId)) this.playerId = opts.playerId;
    if (opts.rivalId && HEROES.some(h => h.id === opts.rivalId)) this.rivalId = opts.rivalId;
    if (this.playerId === this.rivalId) {
      const alt = HEROES.find(h => h.id !== this.playerId);
      if (alt) this.rivalId = alt.id;
    }
  }

  start(opts = {}) {
    this.configure(opts);
    const ruleOpts = {
      colorCount: this.colorCount,
      codeLength: this.codeLength,
      allowDuplicates: this.allowDuplicates,
    };
    const playerSecret = opts.playerSecret ? opts.playerSecret.slice() : generateSecret(this.rng, ruleOpts);
    const hasExplicitRivalSecret = Array.isArray(opts.rivalSecret);
    const rivalSecret = hasExplicitRivalSecret ? opts.rivalSecret.slice() : generateSecret(this.rng, ruleOpts);

    this.playerBoard = makeBoard(playerSecret);
    this.rivalBoard = makeBoard(rivalSecret);
    this.rivalSecretDraft = new Array(this.codeLength).fill(null);
    this.rivalSecretCursor = 0;
    this.rivalSecretFlashSlot = -1;
    this.rivalSecretFlashTimer = 0;
    this.ai = new MasterMatchAI({ ...ruleOpts, difficulty: this.difficulty });
    this.aiPendingGuess = null;
    this.aiRevealCount = 0;
    this.aiTimer = 0;
    this.equalizerActive = false;

    this.turn = 'player';
    this.elapsed = 0;
    this.playerCoverOpen = 0;
    this.playerMood = 'idle';
    this.rivalMood = 'idle';
    this.playerMoodTimer = 0;
    this.rivalMoodTimer = 0;

    if (this.mode === 'versus' && !hasExplicitRivalSecret) {
      this.state = 'pickSecret';
      this.rivalCoverOpen = 1;
      this.banner = this.allowDuplicates
        ? 'PICK 4 COLORS FOR YOUR RIVAL TO GUESS!'
        : 'PICK 4 UNIQUE COLORS FOR YOUR RIVAL!';
      this.bannerTimer = 3.0;
      this.emit('pickSecret', { mode: this.mode });
    } else {
      this.state = 'playing';
      this.rivalCoverOpen = 0;
      this.banner = this.mode === 'versus' ? 'YOUR TURN · CRACK THE CODE!' : 'CRACK THE 4-PEG CODE!';
      this.bannerTimer = 2.2;
      this.emit('start', { mode: this.mode });
    }
  }

  get coverOpen() {
    return this.playerCoverOpen;
  }

  restart() {
    this.start();
  }

  returnToSelect() {
    this.state = 'selecting';
    this.aiPendingGuess = null;
    this.aiRevealCount = 0;
    this.aiTimer = 0;
  }

  pause() {
    if (this.state === 'playing') {
      this.state = 'paused';
      this.emit('pause');
    }
  }

  resume() {
    if (this.state === 'paused') {
      this.state = 'playing';
      this.emit('resume');
    }
  }

  togglePause() {
    if (this.state === 'playing') this.pause();
    else if (this.state === 'paused') this.resume();
  }

  isColorUsedInDraft(colorId) {
    return this.playerBoard.draft.includes(colorId);
  }

  isColorUsedInRivalSecret(colorId) {
    return this.rivalSecretDraft.includes(colorId);
  }

  nextOpenSecretSlot(startFrom = 0) {
    for (let offset = 0; offset < this.codeLength; offset++) {
      const idx = (startFrom + offset) % this.codeLength;
      if (this.rivalSecretDraft[idx] === null) return idx;
    }
    return this.rivalSecretCursor;
  }

  moveSecretCursor(delta) {
    if (this.state !== 'pickSecret') return false;
    this.rivalSecretCursor = (this.rivalSecretCursor + delta + this.codeLength) % this.codeLength;
    return true;
  }

  setSecretCursor(slotIndex) {
    if (this.state !== 'pickSecret') return false;
    if (slotIndex < 0 || slotIndex >= this.codeLength) return false;
    this.rivalSecretCursor = slotIndex;
    return true;
  }

  placeSecretPeg(colorId, slotIndex = null) {
    if (this.state !== 'pickSecret') return false;
    if (colorId < 0 || colorId >= this.colorCount) return false;
    const target = slotIndex === null ? this.rivalSecretCursor : slotIndex;
    if (target < 0 || target >= this.codeLength) return false;

    if (!this.allowDuplicates) {
      const existing = this.rivalSecretDraft.indexOf(colorId);
      if (existing !== -1 && existing !== target) {
        this.rivalSecretFlashSlot = existing;
        this.rivalSecretFlashTimer = 0.45;
        this.emit('duplicateBlocked', { colorId, existing, phase: 'pickSecret' });
        return false;
      }
    }

    this.rivalSecretDraft[target] = colorId;
    this.bannerTimer = 0;
    this.banner = '';
    const nextEmpty = this.nextOpenSecretSlot((target + 1) % this.codeLength);
    this.rivalSecretCursor = this.rivalSecretDraft[nextEmpty] === null ? nextEmpty : target;
    this.emit('place', { colorId, slot: target, phase: 'pickSecret' });
    return true;
  }

  clearSecretSlot(slotIndex = null) {
    if (this.state !== 'pickSecret') return false;
    const draft = this.rivalSecretDraft;
    if (slotIndex !== null) {
      if (slotIndex < 0 || slotIndex >= this.codeLength) return false;
      this.rivalSecretCursor = slotIndex;
      if (draft[slotIndex] === null) return false;
      const removed = draft[slotIndex];
      draft[slotIndex] = null;
      this.emit('remove', { colorId: removed, slot: slotIndex, phase: 'pickSecret' });
      return true;
    }
    let target = this.rivalSecretCursor;
    if (draft[target] === null) {
      for (let i = this.codeLength - 1; i >= 0; i--) {
        if (draft[i] !== null) { target = i; break; }
      }
    }
    if (draft[target] === null) return false;
    const removed = draft[target];
    draft[target] = null;
    this.rivalSecretCursor = target;
    this.emit('remove', { colorId: removed, slot: target, phase: 'pickSecret' });
    return true;
  }

  swapSecretSlots(fromIndex, toIndex) {
    if (this.state !== 'pickSecret') return false;
    if (fromIndex < 0 || fromIndex >= this.codeLength || toIndex < 0 || toIndex >= this.codeLength) return false;
    if (fromIndex === toIndex) return false;
    const draft = this.rivalSecretDraft;
    const tmp = draft[fromIndex];
    draft[fromIndex] = draft[toIndex];
    draft[toIndex] = tmp;
    this.rivalSecretCursor = toIndex;
    this.emit('place', { colorId: draft[toIndex], slot: toIndex, phase: 'pickSecret' });
    return true;
  }

  randomizeRivalSecret() {
    if (this.state !== 'pickSecret') return false;
    const secret = generateSecret(this.rng, {
      colorCount: this.colorCount,
      codeLength: this.codeLength,
      allowDuplicates: this.allowDuplicates,
    });
    this.rivalSecretDraft = secret.slice();
    this.rivalSecretCursor = this.codeLength - 1;
    this.bannerTimer = 0;
    this.banner = '';
    this.emit('place', { colorId: secret[secret.length - 1], slot: secret.length - 1, phase: 'pickSecret' });
    return true;
  }

  canLockRivalSecret() {
    if (this.state !== 'pickSecret') return false;
    if (this.rivalSecretDraft.some(v => v === null)) return false;
    if (!this.allowDuplicates && new Set(this.rivalSecretDraft).size !== this.codeLength) return false;
    return true;
  }

  lockRivalSecret() {
    if (!this.canLockRivalSecret()) return false;
    this.rivalBoard.secret = this.rivalSecretDraft.slice();
    this.rivalSecretDraft.fill(null);
    this.rivalSecretCursor = 0;
    this.state = 'playing';
    this.turn = 'player';
    this.banner = 'CODE LOCKED! YOUR TURN!';
    this.bannerTimer = 2.0;
    this.emit('secretLocked', { secret: this.rivalBoard.secret.slice() });
    this.emit('start', { mode: this.mode });
    return true;
  }

  nextOpenSlot(startFrom = 0) {
    for (let offset = 0; offset < this.codeLength; offset++) {
      const idx = (startFrom + offset) % this.codeLength;
      if (this.playerBoard.draft[idx] === null) return idx;
    }
    return this.playerBoard.cursor;
  }

  moveCursor(delta) {
    if (this.state !== 'playing' || this.turn !== 'player') return false;
    this.playerBoard.cursor = (this.playerBoard.cursor + delta + this.codeLength) % this.codeLength;
    return true;
  }

  setCursor(slotIndex) {
    if (this.state !== 'playing' || this.turn !== 'player') return false;
    if (slotIndex < 0 || slotIndex >= this.codeLength) return false;
    this.playerBoard.cursor = slotIndex;
    return true;
  }

  placePeg(colorId, slotIndex = null) {
    if (this.state !== 'playing' || this.turn !== 'player') return false;
    if (colorId < 0 || colorId >= this.colorCount) return false;
    const target = slotIndex === null ? this.playerBoard.cursor : slotIndex;
    if (target < 0 || target >= this.codeLength) return false;

    // Duplicate colors are always allowed in guesses, even when secret codes have no duplicates.
    this.playerBoard.draft[target] = colorId;
    this.bannerTimer = 0;
    this.banner = '';
    const nextEmpty = this.nextOpenSlot((target + 1) % this.codeLength);
    this.playerBoard.cursor = this.playerBoard.draft[nextEmpty] === null ? nextEmpty : target;
    this.emit('place', { colorId, slot: target });
    return true;
  }

  clearSlot(slotIndex = null) {
    if (this.state !== 'playing' || this.turn !== 'player') return false;
    const draft = this.playerBoard.draft;
    if (slotIndex !== null) {
      if (slotIndex < 0 || slotIndex >= this.codeLength) return false;
      this.playerBoard.cursor = slotIndex;
      if (draft[slotIndex] === null) return false;
      const removed = draft[slotIndex];
      draft[slotIndex] = null;
      this.emit('remove', { colorId: removed, slot: slotIndex });
      return true;
    }
    // Backspace semantics: clear current slot if filled, else previous filled slot.
    let target = this.playerBoard.cursor;
    if (draft[target] === null) {
      for (let i = this.codeLength - 1; i >= 0; i--) {
        if (draft[i] !== null) { target = i; break; }
      }
    }
    if (draft[target] === null) return false;
    const removed = draft[target];
    draft[target] = null;
    this.playerBoard.cursor = target;
    this.emit('remove', { colorId: removed, slot: target });
    return true;
  }

  clearDraft() {
    if (this.state !== 'playing' || this.turn !== 'player') return false;
    if (this.playerBoard.draft.every(v => v === null)) return false;
    this.playerBoard.draft.fill(null);
    this.playerBoard.cursor = 0;
    this.emit('remove', { colorId: null, slot: -1 });
    return true;
  }

  swapSlots(fromIndex, toIndex) {
    if (this.state !== 'playing' || this.turn !== 'player') return false;
    if (fromIndex < 0 || fromIndex >= this.codeLength || toIndex < 0 || toIndex >= this.codeLength) return false;
    if (fromIndex === toIndex) return false;
    const draft = this.playerBoard.draft;
    const tmp = draft[fromIndex];
    draft[fromIndex] = draft[toIndex];
    draft[toIndex] = tmp;
    this.playerBoard.cursor = toIndex;
    this.emit('place', { colorId: draft[toIndex], slot: toIndex });
    return true;
  }

  canSubmit() {
    return (
      this.state === 'playing' &&
      this.turn === 'player' &&
      this.playerBoard.rows.length < this.maxTries &&
      this.playerBoard.draft.every(v => v !== null)
    );
  }

  setMood(who, mood, duration = 1.6) {
    if (who === 'player') {
      this.playerMood = mood;
      this.playerMoodTimer = duration;
    } else {
      this.rivalMood = mood;
      this.rivalMoodTimer = duration;
    }
  }

  submitPlayerGuess() {
    if (!this.canSubmit()) return null;
    const guess = this.playerBoard.draft.slice();
    const feedback = scoreGuess(this.playerBoard.secret, guess, this.colorCount);
    const rowNumber = this.playerBoard.rows.length + 1;

    this.playerBoard.rows.push({ guess, blue: feedback.blue, white: feedback.white, anim: 0 });
    this.playerBoard.draft.fill(null);
    this.playerBoard.cursor = 0;

    const solved = feedback.blue === this.codeLength;
    this.playerBoard.solved = solved;

    if (solved) {
      this.setMood('player', 'win', 4);
      this.setMood('rival', 'shock', 2.4);
    } else if (feedback.blue >= 2 || feedback.blue + feedback.white >= 3) {
      this.setMood('player', 'happy', 1.4);
    } else if (feedback.blue === 0 && feedback.white === 0) {
      this.setMood('player', 'shock', 1.4);
    } else {
      this.setMood('player', 'think', 1.0);
    }

    this.emit('guess', { who: 'player', row: rowNumber, guess, ...feedback });

    if (this.mode === 'solo') {
      if (solved) {
        this.finishRound('won', rowNumber);
      } else if (this.playerBoard.rows.length >= this.maxTries) {
        this.finishRound('lost', rowNumber);
      }
      return feedback;
    }

    // Versus mode: rival always gets to match the current row number (fair equalizer if player solved).
    this.equalizerActive = solved;
    this.turn = 'rival';
    this.aiPendingGuess = this.ai.chooseGuess(this.rng);
    this.aiRevealCount = 0;
    this.aiTimer = 0.28;
    this.setMood('rival', 'think', 2.0);
    if (solved) {
      this.banner = 'CODE CRACKED! RIVAL GETS ONE LAST TRY!';
      this.bannerTimer = 2.0;
    }
    return feedback;
  }

  commitRivalGuess() {
    if (!this.aiPendingGuess) return null;
    const guess = this.aiPendingGuess.slice();
    const feedback = scoreGuess(this.rivalBoard.secret, guess, this.colorCount);
    const rowNumber = this.rivalBoard.rows.length + 1;

    this.rivalBoard.rows.push({ guess, blue: feedback.blue, white: feedback.white, anim: 0 });
    this.ai.observe(guess, feedback);
    this.aiPendingGuess = null;
    this.aiRevealCount = 0;

    const rivalSolved = feedback.blue === this.codeLength;
    this.rivalBoard.solved = rivalSolved;

    if (this.playerBoard.solved && rivalSolved) {
      this.emit('guess', { who: 'rival', row: rowNumber, guess, ...feedback });
      this.finishRound('draw', rowNumber);
    } else if (this.playerBoard.solved) {
      this.emit('guess', { who: 'rival', row: rowNumber, guess, ...feedback });
      this.finishRound('won', this.playerBoard.rows.length);
    } else if (rivalSolved) {
      this.emit('guess', { who: 'rival', row: rowNumber, guess, ...feedback });
      this.finishRound('lost', rowNumber);
    } else if (this.playerBoard.rows.length >= this.maxTries && this.rivalBoard.rows.length >= this.maxTries) {
      this.emit('guess', { who: 'rival', row: rowNumber, guess, ...feedback });
      this.finishRound('draw', rowNumber);
    } else {
      if (feedback.blue >= 2) this.setMood('rival', 'happy', 1.2);
      else if (feedback.blue === 0 && feedback.white === 0) this.setMood('rival', 'shock', 1.2);
      this.turn = 'player';
      this.emit('guess', { who: 'rival', row: rowNumber, guess, ...feedback });
    }
    return feedback;
  }

  finishRound(outcome, triesUsed) {
    this.state = outcome;
    this.turn = 'player';
    this.aiPendingGuess = null;
    this.aiRevealCount = 0;

    if (outcome === 'won') {
      const bonus = (this.maxTries - triesUsed + 1) * 120;
      const diffMult = this.difficulty === 'professor' ? 1.5 : this.difficulty === 'clever' ? 1.2 : 1;
      const dupMult = this.allowDuplicates ? 1.25 : 1;
      const earned = Math.round((300 + bonus) * (this.mode === 'versus' ? diffMult : 1) * dupMult);
      this.score += earned;
      this.wins++;
      this.streak++;
      this.setMood('player', 'win', 99);
      this.setMood('rival', 'lose', 99);
      this.banner = `YOU CRACKED IT IN ${triesUsed}! +${earned}`;
      this.bannerTimer = 4;
      this.emit('win', { triesUsed, earned });
    } else if (outcome === 'lost') {
      this.losses++;
      this.streak = 0;
      this.setMood('player', 'lose', 99);
      this.setMood('rival', 'win', 99);
      this.banner = this.mode === 'versus' ? 'RIVAL CRACKED IT FIRST!' : 'OUT OF TRIES!';
      this.bannerTimer = 4;
      this.emit('lose', { triesUsed });
    } else {
      this.draws++;
      this.setMood('player', 'shock', 99);
      this.setMood('rival', 'shock', 99);
      this.banner = this.playerBoard.solved ? 'DEAD HEAT! BOTH CRACKED IT!' : 'STALEMATE! NO ONE CRACKED IT!';
      this.bannerTimer = 4;
      this.emit('draw', { triesUsed });
    }
  }

  step(dt) {
    const clamped = Math.min(Math.max(dt, 0), 0.1);
    if (this.state === 'selecting' || this.state === 'paused') return;

    if (this.state === 'pickSecret') {
      this.rivalCoverOpen = 1;
      this.playerCoverOpen = 0;
      if (this.rivalSecretFlashTimer > 0) {
        this.rivalSecretFlashTimer = Math.max(0, this.rivalSecretFlashTimer - clamped);
        if (this.rivalSecretFlashTimer === 0) this.rivalSecretFlashSlot = -1;
      }
      if (this.bannerTimer > 0) {
        this.bannerTimer = Math.max(0, this.bannerTimer - clamped);
        if (this.bannerTimer === 0) this.banner = '';
      }
      return;
    }

    if (this.state === 'playing') {
      this.elapsed += clamped;
      if (this.rivalCoverOpen > 0) {
        this.rivalCoverOpen = Math.max(0, this.rivalCoverOpen - clamped * 3.8);
      }
    } else {
      // Smoothly open both MASTER MATCH shields once the round finishes.
      this.playerCoverOpen = Math.min(1, this.playerCoverOpen + clamped * 2.4);
      this.rivalCoverOpen = Math.min(1, this.rivalCoverOpen + clamped * 2.4);
    }

    for (const board of [this.playerBoard, this.rivalBoard]) {
      for (const row of board.rows) {
        if (row.anim < 1) row.anim = Math.min(1, row.anim + clamped * 4.5);
      }
      if (board.flashTimer > 0) {
        board.flashTimer = Math.max(0, board.flashTimer - clamped);
        if (board.flashTimer === 0) board.flashSlot = -1;
      }
    }

    if (this.playerMoodTimer > 0) {
      this.playerMoodTimer = Math.max(0, this.playerMoodTimer - clamped);
      if (this.playerMoodTimer === 0 && this.state === 'playing') this.playerMood = 'idle';
    }
    if (this.rivalMoodTimer > 0) {
      this.rivalMoodTimer = Math.max(0, this.rivalMoodTimer - clamped);
      if (this.rivalMoodTimer === 0 && this.state === 'playing') this.rivalMood = 'idle';
    }
    if (this.bannerTimer > 0) {
      this.bannerTimer = Math.max(0, this.bannerTimer - clamped);
      if (this.bannerTimer === 0) this.banner = '';
    }

    // Staggered rival peg placement for tactile tabletop feel.
    if (this.state === 'playing' && this.turn === 'rival' && this.aiPendingGuess) {
      this.aiTimer -= clamped;
      if (this.aiTimer <= 0) {
        if (this.aiRevealCount < this.codeLength) {
          this.aiRevealCount++;
          this.emit('rivalPeg', { slot: this.aiRevealCount - 1, colorId: this.aiPendingGuess[this.aiRevealCount - 1] });
          this.aiTimer = this.aiRevealCount < this.codeLength ? 0.14 : 0.22;
        } else {
          this.commitRivalGuess();
        }
      }
    }
  }
}
