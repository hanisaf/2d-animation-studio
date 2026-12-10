import {
  WIDTH, HEIGHT, CODE_LENGTH, MAX_TRIES, COLORS, HEROES, MasterMatchGame, scoreGuess,
} from './model.js';

const $ = id => document.getElementById(id);
const canvas = $('game');
const ctx = canvas.getContext('2d');
const screenEl = $('screen');
const overlayEl = $('overlay');
const touchDockEl = $('touch-dock');
const setupScreenEl = $('setup-screen');

const RENDER_SCALE = 2;
const PORTRAIT_RIG_SCALE = 3;
const PORTRAIT_W = 540;
const PORTRAIT_H = 520;

const game = new MasterMatchGame();
let portraitMode = false;
let peekRival = false;
let logicalW = WIDTH;
let logicalH = HEIGHT;
let animTime = 0;
let lastFrame = 0;
let dragState = null; // { pointerId, source: 'bin'|'slot', colorId, fromSlot, startX, startY, x, y, moved }
let hoverHit = null;
let bgCache = null;
let rivalRemark = '';
let rivalRemarkUntil = 0;

// Prevent unwanted text selection & context menu during touch gameplay.
document.addEventListener('selectstart', e => {
  if (document.body.classList.contains('play-session')) e.preventDefault();
});
document.addEventListener('dragstart', e => e.preventDefault());
document.addEventListener('contextmenu', e => {
  if (document.body.classList.contains('play-session')) e.preventDefault();
});

// ---------------- Local Web Audio Synthesizer ----------------
let audioCtx = null;
let masterGain = null;
let soundEnabled = true;

function unlockAudio() {
  if (!soundEnabled) return;
  try {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    if (!audioCtx) {
      audioCtx = new AudioCtor();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = 0.18;
      masterGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  } catch { /* Gameplay continues cleanly without audio support. */ }
}

function tone(fromHz, toHz, duration, type = 'triangle', delay = 0, vol = 0.35) {
  if (!soundEnabled || audioCtx?.state !== 'running') return;
  const now = audioCtx.currentTime + delay;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(fromHz, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, toHz), now + duration);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(vol, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(masterGain);
  osc.onended = () => { osc.disconnect(); gain.disconnect(); };
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function playSound(kind, payload = {}) {
  if (!soundEnabled || audioCtx?.state !== 'running') return;
  if (kind === 'place') {
    const base = 320 + (payload.colorId ?? 0) * 55;
    tone(base, base * 1.35, 0.065, 'triangle', 0, 0.34);
  } else if (kind === 'remove') {
    tone(320, 170, 0.07, 'sine', 0, 0.28);
  } else if (kind === 'duplicateBlocked') {
    tone(190, 130, 0.11, 'sawtooth', 0, 0.24);
  } else if (kind === 'rivalPeg') {
    tone(420 + (payload.slot ?? 0) * 45, 520, 0.05, 'sine', 0, 0.18);
  } else if (kind === 'guess') {
    const blues = payload.blue || 0;
    const whites = payload.white || 0;
    for (let i = 0; i < blues; i++) tone(587 + i * 75, 660 + i * 75, 0.09, 'triangle', i * 0.065, 0.32);
    for (let i = 0; i < whites; i++) tone(392, 415, 0.08, 'sine', (blues + i) * 0.065, 0.24);
    if (blues === 0 && whites === 0) tone(210, 155, 0.16, 'sawtooth', 0, 0.22);
  } else if (kind === 'win') {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, f * 1.02, 0.18, 'triangle', i * 0.09, 0.36));
  } else if (kind === 'lose') {
    [349, 311, 261, 207].forEach((f, i) => tone(f, f * 0.96, 0.2, 'sawtooth', i * 0.11, 0.24));
  } else if (kind === 'draw') {
    [440, 440, 523].forEach((f, i) => tone(f, f, 0.15, 'triangle', i * 0.11, 0.28));
  } else if (kind === 'start') {
    [392, 523, 659].forEach((f, i) => tone(f, f, 0.1, 'triangle', i * 0.06, 0.24));
  }
}

document.addEventListener('pointerdown', unlockAudio, { capture: true });
document.addEventListener('keydown', unlockAudio, { capture: true });

function stopRivalSpeech() {
  window.speechSynthesis?.cancel();
}

function speakRivalLine(text) {
  const speech = window.speechSynthesis;
  if (!text || !soundEnabled || !speech || !window.SpeechSynthesisUtterance) return;

  const line = new window.SpeechSynthesisUtterance(text);
  line.lang = 'en-US';
  const localVoice = speech.getVoices().find(voice => voice.localService && voice.lang === line.lang);
  if (localVoice) line.voice = localVoice;
  stopRivalSpeech();
  speech.speak(line);
}

// ---------------- Rig Drawing & Portraits ----------------
const RIGS = {
  sami:          (x, y, s, o) => sami(x, y, s, o),
  safadi:        (x, y, s, o) => safadi(x, y, s, o),
  alma:          (x, y, s, o) => alma(x, y, s, o),
  danny:         (x, y, s, o) => danny(x, y, s, o),
  jenna:         (x, y, s, o) => jenna(x, y, s, o),
  housam:        (x, y, s, o) => housam(x, y, s, o),
  neptune:       (x, y, s, o) => neptune(x, y, s, { sit: 1, ...o }),
  jester_fester: (x, y, s, o) => jester(x, y, s, o),
  robo_safadi:   (x, y, s, o) => roboSafadi(x, y, s, { hum: false, ...o }),
  dragon:        (x, y, s, o) => dragon(x, y, s, { wings: 0.32, ...o }),
};

function moodPose(heroId, mood, t, lookDir) {
  const blinkPhase = t % 3.8;
  const blink = blinkPhase > 3.62 ? Math.max(0, 1 - Math.abs(blinkPhase - 3.71) / 0.09) : 0;
  const base = {
    t, boil: 0, noShadow: true, blink,
    lookX: lookDir * 0.45, lookY: 0,
    eyes: 'open', brows: 'normal', mouth: 'smile',
  };
  if (mood === 'think') {
    return {
      ...base,
      eyes: heroId === 'robo_safadi' ? 'squint' : 'narrow',
      brows: 'quizzical',
      mouth: 'flat',
      tilt: lookDir * 0.08,
      lookX: lookDir * 0.85,
      lookY: 0.25,
    };
  }
  if (mood === 'happy') {
    return { ...base, eyes: 'happy', brows: 'up', mouth: 'grin', jump: Math.abs(Math.sin(t * 7)) * 0.7 };
  }
  if (mood === 'shock') {
    return { ...base, eyes: 'wide', brows: 'up', mouth: 'o', red: heroId === 'robo_safadi' ? 0.8 : 0 };
  }
  if (mood === 'win') {
    return {
      ...base,
      eyes: 'happy', brows: 'up', mouth: 'grin',
      jump: Math.abs(Math.sin(t * 8.5)) * 1.1,
      tilt: Math.sin(t * 6) * 0.09,
    };
  }
  if (mood === 'lose') {
    return {
      ...base,
      eyes: heroId === 'robo_safadi' ? 'x' : 'narrow',
      brows: 'worried',
      mouth: 'frown',
      tilt: -lookDir * 0.1,
    };
  }
  return { ...base, tilt: Math.sin(t * 1.4) * 0.04 };
}

function drawHeroInto(targetCtx, heroId, cx, footY, scale, pose) {
  const saved = { X, T, OVERLAYS, CAM, JIT };
  try {
    X = targetCtx;
    T = pose.t ?? 0;
    boilSeed(0);
    OVERLAYS = [];
    CAM = null;
    JIT = 0;
    const fn = RIGS[heroId] || RIGS.sami;
    fn(cx, footY, scale, pose);
    OVERLAYS = [];
  } finally {
    X = saved.X;
    T = saved.T;
    OVERLAYS = saved.OVERLAYS;
    CAM = saved.CAM;
    JIT = saved.JIT;
  }
}

const portraitBuffer = document.createElement('canvas');
const portraitCtx = portraitBuffer.getContext('2d');

function drawGamePortrait(c, hero, rect, footY, scale, pose) {
  // Render at a fixed rig scale so pixel-width ink shrinks with the portrait.
  const ratio = PORTRAIT_RIG_SCALE / scale;
  const width = rect.w * ratio;
  const height = rect.h * ratio;
  if (portraitBuffer.width !== Math.ceil(width)) portraitBuffer.width = Math.ceil(width);
  if (portraitBuffer.height !== Math.ceil(height)) portraitBuffer.height = Math.ceil(height);
  portraitCtx.clearRect(0, 0, portraitBuffer.width, portraitBuffer.height);
  drawHeroInto(portraitCtx, hero.id, width / 2, (footY - rect.y) * ratio, hero.scale * PORTRAIT_RIG_SCALE, pose);
  c.imageSmoothingQuality = 'high';
  c.drawImage(portraitBuffer, 0, 0, width, height, rect.x, rect.y, rect.w, rect.h);
}

// Pre-render crisp setup portrait PNG data URLs offline.
const heroMeta = id => HEROES.find(h => h.id === id) || HEROES[0];
const portraitURLs = {};
for (const hero of HEROES) {
  const pCanvas = document.createElement('canvas');
  pCanvas.width = 240;
  pCanvas.height = 280;
  const pCtx = pCanvas.getContext('2d');
  drawHeroInto(pCtx, hero.id, 120, 260 + (hero.yOff || 0), hero.scale * 2.05, {
    t: 0, eyes: 'open', mouth: 'grin', boil: 0, noShadow: true,
  });
  portraitURLs[hero.id] = pCanvas.toDataURL();
}

// ---------------- Accessibility Announcements ----------------
function announce(text) {
  const el = $('announcement');
  el.textContent = '';
  requestAnimationFrame(() => { el.textContent = text; });
}

// ---------------- Setup Screen Wiring ----------------
function buildRosterGrid(containerId, which) {
  const grid = $(containerId);
  grid.innerHTML = '';
  for (const hero of HEROES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'hero-card';
    btn.dataset[which] = hero.id;
    const img = document.createElement('img');
    img.src = portraitURLs[hero.id];
    img.alt = '';
    img.draggable = false;
    const span = document.createElement('span');
    span.textContent = hero.name.replace('Professor ', 'Prof. ');
    btn.append(img, span);
    btn.onclick = () => {
      if (which === 'hero') {
        game.configure({ playerId: hero.id });
      } else {
        game.configure({ rivalId: hero.id });
      }
      syncSetupUI();
      announce(`${which === 'hero' ? 'Your hero' : 'Rival'}: ${hero.name}.`);
    };
    grid.append(btn);
  }
}

buildRosterGrid('player-grid', 'hero');
buildRosterGrid('rival-grid', 'rival');

function showRoster(role) {
  const choosingRival = role === 'rival';
  $('choose-player').setAttribute('aria-pressed', String(!choosingRival));
  $('choose-rival').setAttribute('aria-pressed', String(choosingRival));
  $('player-grid').hidden = choosingRival;
  $('rival-grid').hidden = !choosingRival;
}

$('choose-player').onclick = () => showRoster('player');
$('choose-rival').onclick = () => showRoster('rival');

function syncSetupUI() {
  const isVersus = game.mode === 'versus';
  document.querySelectorAll('[data-mode]').forEach(btn => {
    btn.setAttribute('aria-pressed', String(btn.dataset.mode === game.mode));
  });
  document.querySelectorAll('[data-difficulty]').forEach(btn => {
    btn.setAttribute('aria-pressed', String(btn.dataset.difficulty === game.difficulty));
  });
  $('difficulty-group').hidden = !isVersus;
  $('roster-roles').hidden = !isVersus;
  if (!isVersus) showRoster('player');
  document.querySelector('.setup-matchup').classList.toggle('solo-only', !isVersus);

  const dupBtn = $('toggle-dupes');
  dupBtn.setAttribute('aria-pressed', String(game.allowDuplicates));
  dupBtn.textContent = game.allowDuplicates ? 'On (Allowed)' : 'Off (Unique Code)';

  const pHero = heroMeta(game.playerId);
  const rHero = heroMeta(game.rivalId);
  $('player-preview').src = portraitURLs[pHero.id];
  $('player-preview').alt = pHero.name;
  $('player-name').textContent = pHero.name;
  $('player-tagline').textContent = pHero.tagline;

  $('rival-preview').src = portraitURLs[rHero.id];
  $('rival-preview').alt = rHero.name;
  $('rival-name').textContent = rHero.name;
  $('rival-tagline').textContent = rHero.tagline;

  document.querySelectorAll('#player-grid .hero-card').forEach(btn => {
    const active = btn.dataset.hero === game.playerId;
    btn.setAttribute('aria-pressed', String(active));
  });
  document.querySelectorAll('#rival-grid .hero-card').forEach(btn => {
    const active = btn.dataset.rival === game.rivalId;
    btn.setAttribute('aria-pressed', String(active));
    btn.disabled = btn.dataset.rival === game.playerId;
  });
}

document.querySelectorAll('[data-mode]').forEach(btn => {
  btn.onclick = () => {
    game.configure({ mode: btn.dataset.mode });
    syncSetupUI();
    announce(`Mode: ${game.mode === 'versus' ? 'VS Rival' : 'Solo'}.`);
  };
});

document.querySelectorAll('[data-difficulty]').forEach(btn => {
  btn.onclick = () => {
    game.configure({ difficulty: btn.dataset.difficulty });
    syncSetupUI();
    announce(`Rival AI: ${game.difficulty}.`);
  };
});

$('toggle-dupes').onclick = () => {
  game.configure({ allowDuplicates: !game.allowDuplicates });
  syncSetupUI();
  announce(`Duplicate colors ${game.allowDuplicates ? 'allowed' : 'off'}.`);
};

const practiceCode = [0, 1, 2, 3];
const practiceGuess = [0, 2, 4, 4];

function makeRevealPeg(colorId) {
  const peg = document.createElement('span');
  peg.className = `reveal-peg c${colorId}`;
  peg.title = COLORS[colorId].name;
  peg.setAttribute('role', 'img');
  peg.setAttribute('aria-label', COLORS[colorId].name);
  return peg;
}

$('open-practice').onclick = () => {
  $('practice-guess').replaceChildren(...practiceGuess.map(makeRevealPeg));
  $('practice-code').replaceChildren(...practiceCode.map(makeRevealPeg));
  $('practice-code-row').hidden = true;
  $('practice-result').hidden = true;
  $('check-practice').hidden = false;
  $('practice').showModal();
  $('check-practice').focus();
};

$('check-practice').onclick = () => {
  const { blue, white } = scoreGuess(practiceCode, practiceGuess);
  $('practice-score').textContent = `${blue} blue · ${white} white`;
  $('practice-blue').textContent = 'Red is in the first slot of both rows. It earns one blue clue.';
  $('practice-white').textContent = 'Yellow is in slot 2 of the guess and slot 3 of the code. It earns one white clue.';
  $('practice-code').children[0].dataset.clue = 'blue';
  $('practice-guess').children[0].dataset.clue = 'blue';
  $('practice-code').children[2].dataset.clue = 'white';
  $('practice-guess').children[1].dataset.clue = 'white';
  $('practice-code-row').hidden = false;
  $('practice-result').hidden = false;
  $('check-practice').hidden = true;
  $('practice-score').focus();
};

function focusCanvas() {
  canvas.focus({ preventScroll: true });
}

function updateViewportMode() {
  const isPortraitNarrow = window.innerWidth <= 600 && window.innerHeight > window.innerWidth;
  if (isPortraitNarrow !== portraitMode) {
    portraitMode = isPortraitNarrow;
    if (!portraitMode) peekRival = false;
    logicalW = portraitMode ? PORTRAIT_W : WIDTH;
    logicalH = portraitMode ? PORTRAIT_H : HEIGHT;
    canvas.width = logicalW * RENDER_SCALE;
    canvas.height = logicalH * RENDER_SCALE;
    bgCache = null;
  }
}

function startMatch() {
  cancelDrag();
  peekRival = false;
  updateViewportMode();
  game.start();
  document.body.classList.add('play-session');
  screenEl.classList.remove('selecting');
  setupScreenEl.hidden = true;
  canvas.hidden = false;
  touchDockEl.hidden = false;
  syncGameUI();
  focusCanvas();
  if (game.state === 'pickSecret') {
    announce(`Pick 4 ${game.allowDuplicates ? '' : 'unique '}colors for ${heroMeta(game.rivalId).name} to guess, then press Lock Code.`);
  } else {
    announce('Solo match started! Place 4 pegs and press Match.');
  }
}

$('start-match').onclick = startMatch;

$('sound').onclick = () => {
  soundEnabled = !soundEnabled;
  if (masterGain) masterGain.gain.value = soundEnabled ? 0.18 : 0;
  $('sound').textContent = `Sound: ${soundEnabled ? 'on' : 'off'}`;
  $('sound').setAttribute('aria-pressed', String(soundEnabled));
  if (soundEnabled) unlockAudio();
  else stopRivalSpeech();
  if (game.state === 'playing') focusCanvas();
};

$('setup-btn').onclick = () => {
  cancelDrag();
  stopRivalSpeech();
  peekRival = false;
  game.returnToSelect();
  document.body.classList.remove('play-session');
  screenEl.classList.add('selecting');
  setupScreenEl.hidden = false;
  canvas.hidden = true;
  touchDockEl.hidden = true;
  overlayEl.hidden = true;
  syncSetupUI();
  syncGameUI();
  $('start-match').focus({ preventScroll: true });
};

$('pause').onclick = () => {
  cancelDrag();
  game.togglePause();
  syncGameUI();
  if (game.state === 'playing') focusCanvas();
};

$('restart').onclick = () => {
  cancelDrag();
  peekRival = false;
  game.restart();
  syncGameUI();
  focusCanvas();
  announce('New round started.');
};

$('overlay-primary').onclick = () => {
  if (game.state === 'paused') {
    game.resume();
    syncGameUI();
    focusCanvas();
  } else {
    peekRival = false;
    game.restart();
    syncGameUI();
    focusCanvas();
    announce('New round started.');
  }
};

$('overlay-secondary').onclick = () => {
  $('setup-btn').click();
};

// ---------------- Touch Dock Controls ----------------
function placeColorAction(colorId) {
  if (game.state === 'pickSecret') {
    game.placeSecretPeg(colorId);
  } else if (game.state === 'playing' && game.turn === 'player') {
    peekRival = false;
    game.placePeg(colorId);
  }
  syncGameUI();
}

for (const btn of document.querySelectorAll('.peg-btn')) {
  const colorId = Number(btn.dataset.color);
  btn.addEventListener('pointerdown', e => {
    const allowed = game.state === 'pickSecret' || (game.state === 'playing' && game.turn === 'player');
    if (e.button !== 0 || !allowed) return;
    e.preventDefault();
    btn.classList.add('active');
    placeColorAction(colorId);
    focusCanvas();
  });
  const unpress = () => btn.classList.remove('active');
  btn.addEventListener('pointerup', unpress);
  btn.addEventListener('pointercancel', unpress);
  btn.addEventListener('pointerleave', unpress);
  btn.addEventListener('keydown', e => {
    if (e.code === 'Enter' || e.code === 'Space') {
      e.preventDefault();
      placeColorAction(colorId);
    }
  });
}

function handleClear() {
  if (game.state === 'pickSecret') {
    game.clearSecretSlot();
  } else if (game.state === 'playing' && game.turn === 'player') {
    peekRival = false;
    game.clearSlot();
  } else {
    return;
  }
  syncGameUI();
  focusCanvas();
}
$('btn-clear').onclick = handleClear;
$('btn-clear-mobile').onclick = handleClear;

$('btn-random').onclick = () => {
  if (game.state !== 'pickSecret') return;
  game.randomizeRivalSecret();
  syncGameUI();
  focusCanvas();
  announce(`Random code filled for ${heroMeta(game.rivalId).name}. Press Lock Code to begin.`);
};

$('btn-submit').onclick = () => {
  if (game.state === 'pickSecret') {
    if (!game.canLockRivalSecret()) return;
    peekRival = false;
    game.lockRivalSecret();
    syncGameUI();
    focusCanvas();
    return;
  }
  if (!game.canSubmit()) return;
  peekRival = false;
  game.submitPlayerGuess();
  syncGameUI();
  focusCanvas();
};

$('btn-peek').onclick = () => {
  if (game.mode !== 'versus') return;
  peekRival = !peekRival;
  syncGameUI();
  announce(peekRival ? `Viewing ${heroMeta(game.rivalId).name}'s board.` : 'Viewing your board.');
};

// ---------------- Game Event Bridge ----------------
const RIVAL_LINES = {
  sami: {
    miss: 'Time for a second opinion.',
    strong: 'The clues are looking healthy.',
    near: 'Three in place. One stubborn symptom.',
    lastWin: 'Just in time. That was a close call.',
  },
  safadi: {
    miss: 'A useful result. Cross those colors off.',
    strong: 'That narrows the possibilities.',
    near: 'Three positions confirmed. One to resolve.',
    lastWin: 'The final trial confirms it.',
  },
  alma: {
    miss: 'No sparkle in that one.',
    strong: 'There it is. The pattern is starting to sparkle!',
    near: 'Three stars lined up. One more!',
    lastWin: 'One last sparkle and the whole thing clicked!',
  },
  danny: {
    miss: 'Well, that guess tripped over its own feet.',
    strong: 'Now we’re cooking!',
    near: 'Three! That last peg is dodging me.',
    lastWin: 'Ha! Right at the buzzer!',
  },
  jenna: {
    miss: 'Back to the sketchbook.',
    strong: 'The outline is coming together.',
    near: 'Three inked in. One still in pencil.',
    lastWin: 'One final brushstroke did it.',
  },
  housam: {
    miss: 'Zero matches. I’ll eliminate that set.',
    strong: 'Good. I can work with those constraints.',
    near: 'Three exact. One variable remains.',
    lastWin: 'Solved on the tenth try. Just enough.',
  },
  neptune: {
    miss: 'Nothing in that net.',
    strong: 'I’ve picked up the current!',
    near: 'Three caught. One slipped the net.',
    lastWin: 'Snagged it just before the tide turned!',
  },
  jester_fester: {
    miss: 'That was the rehearsal. Obviously.',
    strong: 'Aha! Now for the next trick.',
    near: 'Three pegs in place. Who taught the fourth to vanish?',
    lastWin: 'A grand finale! I meant to leave it that late.',
  },
  robo_safadi: {
    miss: 'ZERO MATCHES. RECALCULATING.',
    strong: 'PATTERN DETECTED.',
    near: 'THREE POSITIONS CONFIRMED. ONE UNRESOLVED.',
    lastWin: 'CODE SOLVED. TRIES REMAINING: ZERO.',
  },
  dragon: {
    miss: 'Well, that one went up in smoke.',
    strong: 'Now we’re getting warm.',
    near: 'Three in place. I can almost smell the last one.',
    lastWin: 'Got it with my last puff!',
  },
};

function reactToRivalGuess({ blue, white, row }) {
  if (blue === CODE_LENGTH || game.playerBoard.solved || row === game.maxTries) return '';
  const lines = RIVAL_LINES[game.rivalId];
  if (blue === CODE_LENGTH - 1) {
    game.setMood('rival', 'shock', 1.6);
    return lines.near;
  }
  if (blue >= 2 || blue + white >= 3) {
    game.setMood('rival', 'happy', 1.6);
    return lines.strong;
  }
  if (blue + white === 0) return lines.miss;
  return '';
}

function rivalVictoryQuote() {
  return game.mode === 'versus' && game.rivalBoard.rows.length === game.maxTries
    ? RIVAL_LINES[game.rivalId].lastWin
    : '';
}

game.onEvent = (type, payload) => {
  playSound(type, payload);
  if (type === 'start' || type === 'pickSecret') {
    stopRivalSpeech();
    rivalRemark = '';
  } else if (type === 'pause') {
    stopRivalSpeech();
  } else if (type === 'guess') {
    const isRival = payload.who === 'rival';
    rivalRemark = isRival ? reactToRivalGuess(payload) : '';
    rivalRemarkUntil = animTime + 3.5;
    speakRivalLine(rivalRemark);
    const whoLabel = isRival ? `${heroMeta(game.rivalId).name}'s` : 'Your';
    const clueText = `${whoLabel} row ${payload.row}: ${payload.blue} blue (correct place and color), ${payload.white} white (correct color only).`;
    announce(rivalRemark ? `${clueText} ${rivalRemark}` : clueText);
  } else if (type === 'secretLocked') {
    announce(`Secret code locked for ${heroMeta(game.rivalId).name}! Your turn to guess.`);
  } else if (type === 'duplicateBlocked') {
    announce(`${COLORS[payload.colorId].name} is already in the rival's secret code. Unique secret colors are enabled.`);
  } else if (type === 'win') {
    announce(`You cracked the code in ${payload.triesUsed} tries! Score ${game.score}.`);
  } else if (type === 'lose') {
    speakRivalLine(rivalVictoryQuote());
    announce(game.mode === 'versus' ? `${heroMeta(game.rivalId).name} cracked the code first.` : 'Out of tries! Secret code revealed.');
  } else if (type === 'draw') {
    announce(game.playerBoard.solved ? 'Draw! Both players cracked their codes on the same turn.' : 'Stalemate! Neither player cracked the code.');
  }
  syncGameUI();
};

function renderRevealCodes() {
  const container = $('reveal-codes');
  container.innerHTML = '';
  const boards = game.mode === 'versus'
    ? [
        { label: `${heroMeta(game.playerId).name}'s Code`, secret: game.playerBoard.secret },
        { label: `${heroMeta(game.rivalId).name}'s Code`, secret: game.rivalBoard.secret },
      ]
    : [{ label: 'Secret Code', secret: game.playerBoard.secret }];

  for (const item of boards) {
    const row = document.createElement('div');
    row.className = 'reveal-row';
    const label = document.createElement('span');
    label.textContent = item.label;
    const pegs = document.createElement('div');
    pegs.className = 'reveal-pegs';
    pegs.append(...item.secret.map(makeRevealPeg));
    row.append(label, pegs);
    container.append(row);
  }
  container.hidden = false;
}

function syncGameUI() {
  const activeTry = Math.min(game.maxTries, game.playerBoard.rows.length + (game.state === 'playing' ? 1 : 0));
  $('hud-try').textContent = `${String(activeTry).padStart(2, '0')} / ${game.maxTries}`;
  $('hud-rules').textContent = `${game.mode === 'versus' ? 'VS' : 'SOLO'} · ${game.allowDuplicates ? 'DUPES' : 'UNIQUE'}`;
  $('hud-score').textContent = String(game.score).padStart(4, '0');
  $('hud-streak').textContent = String(game.streak);

  const inSession = game.state !== 'selecting';
  const picking = game.state === 'pickSecret';
  $('pause').disabled = !(game.state === 'playing' || game.state === 'paused');
  $('pause').textContent = game.state === 'paused' ? 'Resume' : 'Pause';
  $('restart').disabled = !inSession;

  const canInteract = picking || (game.state === 'playing' && game.turn === 'player');
  $('btn-submit').textContent = picking ? 'LOCK CODE' : 'MATCH?';
  $('btn-submit').disabled = picking ? !game.canLockRivalSecret() : !game.canSubmit();
  const clearDisabled = !canInteract || (picking
    ? game.rivalSecretDraft.every(v => v === null)
    : game.playerBoard.draft.every(v => v === null));
  $('btn-clear').disabled = clearDisabled;
  $('btn-clear-mobile').disabled = clearDisabled;
  $('btn-random').hidden = !picking;
  $('btn-peek').hidden = !(portraitMode && game.mode === 'versus' && !picking);
  $('btn-peek').setAttribute('aria-pressed', String(peekRival));
  $('btn-peek').textContent = peekRival ? 'My Board' : 'Rival';

  // Only mark colors as used during secret-picking when unique secrets are enforced;
  // guessing always allows duplicates.
  for (const btn of document.querySelectorAll('.peg-btn')) {
    const colorId = Number(btn.dataset.color);
    const used = picking && !game.allowDuplicates && game.isColorUsedInRivalSecret(colorId);
    btn.classList.toggle('used', used);
    btn.disabled = !canInteract;
  }

  overlayEl.classList.toggle('round-complete', ['won', 'lost', 'draw'].includes(game.state));
  if (game.state === 'selecting') {
    $('state-label').textContent = 'CHOOSE YOUR MATCH';
    overlayEl.hidden = true;
  } else if (picking) {
    $('state-label').textContent = game.canLockRivalSecret()
      ? `PRESS LOCK CODE TO START VS ${heroMeta(game.rivalId).name.toUpperCase()}`
      : `SET 4 ${game.allowDuplicates ? '' : 'UNIQUE '}COLORS FOR ${heroMeta(game.rivalId).name.toUpperCase()}`;
    overlayEl.hidden = true;
  } else if (game.state === 'playing') {
    $('state-label').textContent = game.turn === 'rival'
      ? `${heroMeta(game.rivalId).name.toUpperCase()} IS THINKING…`
      : `SLOT ${game.playerBoard.cursor + 1} SELECTED · ${game.canSubmit() ? 'EDIT OR PRESS MATCH?' : 'CHOOSE A COLOR'}`;
    overlayEl.hidden = true;
  } else if (game.state === 'paused') {
    $('state-label').textContent = 'GAME PAUSED';
    $('overlay-label').textContent = 'PAUSED';
    $('overlay-title').textContent = 'TAKE A BREATHER';
    $('overlay-copy').textContent = 'Dr. Sami approves of this brief screen pause.';
    $('reveal-codes').hidden = true;
    $('overlay-primary').textContent = 'Resume ↗';
    $('overlay-secondary').textContent = 'Change Setup';
    overlayEl.hidden = false;
  } else {
    const finished = game.state === 'won' ? 'VICTORY!' : game.state === 'lost' ? 'RIVAL WINS!' : 'DRAW!';
    $('state-label').textContent = finished;
    $('overlay-label').textContent = game.mode === 'versus'
      ? `${heroMeta(game.playerId).name.toUpperCase()} VS ${heroMeta(game.rivalId).name.toUpperCase()}`
      : 'SOLO CHALLENGE';
    if (game.state === 'won') {
      $('overlay-title').textContent = 'CODE CRACKED!';
      $('overlay-copy').textContent = `Solved in ${game.playerBoard.rows.length} ${game.playerBoard.rows.length === 1 ? 'try' : 'tries'}! Total score: ${game.score} (Streak: ${game.streak}).`;
    } else if (game.state === 'lost') {
      $('overlay-title').textContent = game.mode === 'versus' ? `${heroMeta(game.rivalId).name.toUpperCase()} WON!` : 'OUT OF TRIES!';
      const quote = rivalVictoryQuote();
      $('overlay-copy').textContent = game.mode === 'versus'
        ? quote
          ? `“${quote}”`
          : `${heroMeta(game.rivalId).name} cracked their code in ${game.rivalBoard.rows.length} tries. Ready for a rematch?`
        : 'All 10 tries used! Study the revealed code and try again.';
    } else {
      $('overlay-title').textContent = game.playerBoard.solved ? 'DEAD HEAT!' : 'STALEMATE!';
      $('overlay-copy').textContent = game.playerBoard.solved
        ? `Both players cracked their codes on try ${game.playerBoard.rows.length}!`
        : 'Neither player cracked the code in 10 tries.';
    }
    renderRevealCodes();
    $('overlay-primary').textContent = 'Play Again ↗';
    $('overlay-secondary').textContent = 'Change Setup';
    overlayEl.hidden = false;
  }
}

// ---------------- Keyboard Controls ----------------
window.addEventListener('keydown', e => {
  if (game.state === 'selecting') return;
  const inControl = Boolean(e.target.closest('button, a, input, select'));
  if (e.code === 'KeyP' && (game.state === 'playing' || game.state === 'paused')) {
    e.preventDefault();
    if (!e.repeat) { cancelDrag(); game.togglePause(); syncGameUI(); }
    return;
  }
  if (inControl) return;
  if (game.state === 'pickSecret') {
    const digitMatch = /^Digit([1-5])$|^Numpad([1-5])$/.exec(e.code);
    if (digitMatch) {
      e.preventDefault();
      game.placeSecretPeg(Number(digitMatch[1] || digitMatch[2]) - 1);
      syncGameUI();
      return;
    }
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      e.preventDefault();
      game.moveSecretCursor(-1);
    } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      e.preventDefault();
      game.moveSecretCursor(1);
    } else if (e.code === 'Backspace' || e.code === 'Delete') {
      e.preventDefault();
      game.clearSecretSlot();
      syncGameUI();
    } else if (e.code === 'Enter' || e.code === 'Space') {
      e.preventDefault();
      if (game.canLockRivalSecret()) {
        game.lockRivalSecret();
        syncGameUI();
      }
    }
    return;
  }
  if (game.state !== 'playing' || game.turn !== 'player') return;

  const digitMatch = /^Digit([1-5])$|^Numpad([1-5])$/.exec(e.code);
  if (digitMatch) {
    e.preventDefault();
    peekRival = false;
    game.placePeg(Number(digitMatch[1] || digitMatch[2]) - 1);
    syncGameUI();
    return;
  }
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
    e.preventDefault();
    peekRival = false;
    game.moveCursor(-1);
    syncGameUI();
  } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
    e.preventDefault();
    peekRival = false;
    game.moveCursor(1);
    syncGameUI();
  } else if (e.code === 'Backspace' || e.code === 'Delete') {
    e.preventDefault();
    game.clearSlot();
    syncGameUI();
  } else if (e.code === 'Enter' || e.code === 'Space') {
    e.preventDefault();
    if (game.canSubmit()) {
      peekRival = false;
      game.submitPlayerGuess();
      syncGameUI();
    }
  }
});

// Auto-pause on blur / tab hidden.
function handleInactive() {
  cancelDrag();
  if (game.state === 'playing') {
    game.pause();
    syncGameUI();
  }
}
window.addEventListener('blur', handleInactive);
document.addEventListener('visibilitychange', () => { if (document.hidden) handleInactive(); });
window.addEventListener('resize', () => {
  const prev = portraitMode;
  updateViewportMode();
  if (prev !== portraitMode) syncGameUI();
});

// ---------------- Layout Geometry ----------------
function getBoardMetrics(x, y, w, h) {
  const padX = Math.round(w * 0.045);
  const shield = { x: x + padX, y: y + 10, w: w - padX * 2, h: Math.round(h * 0.095) };
  const headerY = shield.y + shield.h + 6;
  const headerH = 24;
  const rowsTop = headerY + headerH + 4;
  const rowsAreaH = h - (rowsTop - y) - 10;
  const rowStep = rowsAreaH / MAX_TRIES;
  const rowH = Math.max(24, rowStep - 4);
  const pegTrackW = Math.round((w - padX * 2) * 0.64);
  const fbGap = 6;
  const fbTotalW = w - padX * 2 - pegTrackW - fbGap;
  const fbBoxW = Math.floor((fbTotalW - 4) / 2);
  const pegR = Math.min(13.5, rowH * 0.37, (pegTrackW - 28) / (CODE_LENGTH * 2.4));

  const rowRect = index => {
    // Row 0 is at the bottom, Row 9 at the top (matching classic Master Match).
    const visualIdx = MAX_TRIES - 1 - index;
    const ry = rowsTop + visualIdx * rowStep + (rowStep - rowH) / 2;
    const trackX = x + padX;
    const fbX = trackX + pegTrackW + fbGap;
    const slots = [];
    const slotLead = 18;
    const slotSpan = (pegTrackW - slotLead - 8) / CODE_LENGTH;
    for (let s = 0; s < CODE_LENGTH; s++) {
      slots.push({
        cx: trackX + slotLead + slotSpan * (s + 0.5),
        cy: ry + rowH / 2,
        r: pegR,
      });
    }
    return {
      index,
      y: ry,
      h: rowH,
      track: { x: trackX, y: ry, w: pegTrackW, h: rowH },
      slots,
      matchBtn: { x: fbX, y: ry + 1, w: fbTotalW, h: rowH - 2 },
      blueBox: { x: fbX, y: ry + 1, w: fbBoxW, h: rowH - 2 },
      whiteBox: { x: fbX + fbBoxW + 4, y: ry + 1, w: fbTotalW - fbBoxW - 4, h: rowH - 2 },
    };
  };

  return { x, y, w, h, padX, shield, headerY, headerH, rowsTop, rowStep, rowH, pegTrackW, fbGap, fbTotalW, fbBoxW, pegR, rowRect };
}

function getLayout() {
  if (portraitMode) {
    return {
      portrait: true,
      topStrip: { x: 14, y: 6, w: logicalW - 28, h: 52 },
      board: getBoardMetrics(18, 64, logicalW - 36, logicalH - 72),
      bins: [],
    };
  }
  if (game.mode === 'solo') {
    const bins = [];
    const binX = 56, binW = 132, binY0 = 212, binH = 56, binGap = 8;
    for (let c = 0; c < COLORS.length; c++) {
      bins.push({ colorId: c, x: binX, y: binY0 + c * (binH + binGap), w: binW, h: binH });
    }
    return {
      portrait: false,
      solo: true,
      playerCard: { x: 52, y: 18, w: 140, h: 178 },
      playerBoard: getBoardMetrics(242, 14, 360, 512),
      legendCard: { x: 642, y: 20, w: 266, h: 498 },
      bins,
      rivalBins: [],
    };
  }
  // Versus mode (default — dual side-by-side boards like the reference image).
  const bins = [];
  const rivalBins = [];
  const binW = 122, binY0 = 186, binH = 58, binGap = 9;
  for (let c = 0; c < COLORS.length; c++) {
    bins.push({ colorId: c, x: 20, y: binY0 + c * (binH + binGap), w: binW, h: binH });
    rivalBins.push({ colorId: c, x: 818, y: binY0 + c * (binH + binGap), w: binW, h: binH });
  }
  return {
    portrait: false,
    solo: false,
    playerCard: { x: 16, y: 14, w: 130, h: 158 },
    rivalCard: { x: 814, y: 14, w: 130, h: 158 },
    playerBoard: getBoardMetrics(164, 14, 306, 512),
    rivalBoard: getBoardMetrics(490, 14, 306, 512),
    bins,
    rivalBins,
  };
}

// ---------------- Pointer & Drag-and-Drop on Canvas ----------------
function canvasCoords(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) / r.width) * logicalW,
    y: ((e.clientY - r.top) / r.height) * logicalH,
  };
}

function inRect(px, py, rect) {
  return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
}

function getSecretPickerMetrics(m) {
  const sh = m.shield;
  const slots = [];
  const slotW = sh.w / CODE_LENGTH;
  const r = Math.min(14, sh.h * 0.35);
  for (let s = 0; s < CODE_LENGTH; s++) {
    slots.push({ cx: sh.x + slotW * (s + 0.5), cy: sh.y + sh.h / 2, r });
  }
  const cardX = m.x + m.padX + 4;
  const cardW = m.w - (m.padX + 4) * 2;
  const cardY = m.rowsTop + 34;
  const cardH = 148;
  const btnGap = 10;
  const btnY = cardY + cardH - 46;
  const btnH = 34;
  const randomW = Math.round((cardW - 28 - btnGap) * 0.42);
  const lockW = cardW - 28 - btnGap - randomW;
  return {
    slots,
    card: { x: cardX, y: cardY, w: cardW, h: cardH },
    randomBtn: { x: cardX + 14, y: btnY, w: randomW, h: btnH },
    lockBtn: { x: cardX + 14 + randomW + btnGap, y: btnY, w: lockW, h: btnH },
  };
}

function hitTest(px, py) {
  const lay = getLayout();
  if (game.state === 'pickSecret') {
    for (const bin of lay.bins) {
      if (inRect(px, py, bin)) return { kind: 'bin', colorId: bin.colorId, rect: bin };
    }
    for (const bin of lay.rivalBins || []) {
      if (inRect(px, py, bin)) return { kind: 'bin', colorId: bin.colorId, rect: bin };
    }
    const targetBoard = lay.portrait ? lay.board : lay.rivalBoard;
    if (targetBoard) {
      const sp = getSecretPickerMetrics(targetBoard);
      if (inRect(px, py, sp.randomBtn)) return { kind: 'secretRandom', rect: sp.randomBtn };
      if (inRect(px, py, sp.lockBtn) && game.canLockRivalSecret()) return { kind: 'secretLock', rect: sp.lockBtn };
      for (let s = 0; s < CODE_LENGTH; s++) {
        const slot = sp.slots[s];
        const hitR = Math.max(slot.r + 8, 20);
        if (Math.hypot(px - slot.cx, py - slot.cy) <= hitR) {
          return { kind: 'secretSlot', slot: s, cx: slot.cx, cy: slot.cy };
        }
      }
    }
    return null;
  }

  for (const bin of lay.bins) {
    if (inRect(px, py, bin)) return { kind: 'bin', colorId: bin.colorId, rect: bin };
  }
  const showPlayerBoard = !lay.portrait || !peekRival;
  if (!showPlayerBoard) return null;
  const boardMetrics = lay.portrait ? lay.board : lay.playerBoard;
  const activeRowIndex = game.playerBoard.rows.length;
  if (activeRowIndex < MAX_TRIES && game.state === 'playing' && game.turn === 'player') {
    const row = boardMetrics.rowRect(activeRowIndex);
    if (inRect(px, py, row.matchBtn) && game.canSubmit()) {
      return { kind: 'match', rect: row.matchBtn };
    }
    for (let s = 0; s < CODE_LENGTH; s++) {
      const slot = row.slots[s];
      const hitR = Math.max(slot.r + 7, 18);
      if (Math.hypot(px - slot.cx, py - slot.cy) <= hitR) {
        return { kind: 'slot', slot: s, cx: slot.cx, cy: slot.cy };
      }
    }
  }
  return null;
}

function cancelDrag() {
  if (dragState && canvas.hasPointerCapture?.(dragState.pointerId)) {
    try { canvas.releasePointerCapture(dragState.pointerId); } catch { /* ignore */ }
  }
  dragState = null;
}

canvas.addEventListener('pointerdown', e => {
  const picking = game.state === 'pickSecret';
  const playing = game.state === 'playing' && game.turn === 'player';
  if (e.button !== 0 || (!picking && !playing)) return;
  const pt = canvasCoords(e);
  const hit = hitTest(pt.x, pt.y);
  focusCanvas();
  if (!hit) return;
  e.preventDefault();
  if (hit.kind === 'match') {
    game.submitPlayerGuess();
    syncGameUI();
    return;
  }
  if (hit.kind === 'secretRandom') {
    game.randomizeRivalSecret();
    syncGameUI();
    return;
  }
  if (hit.kind === 'secretLock') {
    peekRival = false;
    game.lockRivalSecret();
    syncGameUI();
    return;
  }
  if (hit.kind === 'bin') {
    canvas.setPointerCapture(e.pointerId);
    dragState = {
      pointerId: e.pointerId,
      source: 'bin',
      phase: picking ? 'pickSecret' : 'playing',
      colorId: hit.colorId,
      fromSlot: -1,
      startX: pt.x, startY: pt.y, x: pt.x, y: pt.y, moved: false,
    };
    return;
  }
  if (hit.kind === 'secretSlot') {
    const existing = game.rivalSecretDraft[hit.slot];
    if (existing !== null) {
      canvas.setPointerCapture(e.pointerId);
      dragState = {
        pointerId: e.pointerId,
        source: 'secretSlot',
        phase: 'pickSecret',
        colorId: existing,
        fromSlot: hit.slot,
        startX: pt.x, startY: pt.y, x: pt.x, y: pt.y, moved: false,
      };
    } else {
      game.setSecretCursor(hit.slot);
    }
    return;
  }
  if (hit.kind === 'slot') {
    game.setCursor(hit.slot);
    syncGameUI();
    announce(`Slot ${hit.slot + 1} selected. Choose a color to place or replace the peg.`);
    const existing = game.playerBoard.draft[hit.slot];
    if (existing !== null) {
      canvas.setPointerCapture(e.pointerId);
      dragState = {
        pointerId: e.pointerId,
        source: 'slot',
        phase: 'playing',
        colorId: existing,
        fromSlot: hit.slot,
        startX: pt.x, startY: pt.y, x: pt.x, y: pt.y, moved: false,
      };
    }
  }
});

canvas.addEventListener('pointermove', e => {
  const pt = canvasCoords(e);
  if (dragState && dragState.pointerId === e.pointerId) {
    e.preventDefault();
    dragState.x = pt.x;
    dragState.y = pt.y;
    if (Math.hypot(pt.x - dragState.startX, pt.y - dragState.startY) > 7) {
      dragState.moved = true;
    }
    return;
  }
  if (game.state === 'pickSecret' || (game.state === 'playing' && game.turn === 'player')) {
    hoverHit = hitTest(pt.x, pt.y);
    canvas.style.cursor = hoverHit ? 'pointer' : 'default';
  } else {
    hoverHit = null;
    canvas.style.cursor = 'default';
  }
});

function finishDrag(e, cancelled = false) {
  if (!dragState || dragState.pointerId !== e.pointerId) return;
  const drag = dragState;
  cancelDrag();
  if (cancelled) return;
  const pt = canvasCoords(e);
  const dropHit = hitTest(pt.x, pt.y);

  if (drag.phase === 'pickSecret' && game.state === 'pickSecret') {
    if (drag.source === 'bin') {
      if (drag.moved) {
        if (dropHit?.kind === 'secretSlot') game.placeSecretPeg(drag.colorId, dropHit.slot);
      } else {
        game.placeSecretPeg(drag.colorId);
      }
    } else if (drag.source === 'secretSlot') {
      if (drag.moved && dropHit?.kind === 'secretSlot' && dropHit.slot !== drag.fromSlot) {
        game.swapSecretSlots(drag.fromSlot, dropHit.slot);
      } else if (!drag.moved) {
        game.clearSecretSlot(drag.fromSlot);
      }
    }
    syncGameUI();
    return;
  }

  if (game.state !== 'playing' || game.turn !== 'player') return;
  if (drag.source === 'bin') {
    if (drag.moved) {
      if (dropHit?.kind === 'slot') {
        game.placePeg(drag.colorId, dropHit.slot);
      }
    } else {
      game.placePeg(drag.colorId);
    }
  } else if (drag.source === 'slot') {
    if (drag.moved && dropHit?.kind === 'slot' && dropHit.slot !== drag.fromSlot) {
      game.swapSlots(drag.fromSlot, dropHit.slot);
    }
  }
  syncGameUI();
}

canvas.addEventListener('pointerup', e => finishDrag(e, false));
canvas.addEventListener('pointercancel', e => finishDrag(e, true));
canvas.addEventListener('lostpointercapture', e => finishDrag(e, true));
canvas.addEventListener('pointerleave', () => { hoverHit = null; canvas.style.cursor = 'default'; });

// ---------------- Drawing Primitives ----------------
function roundRectPath(c, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + rr, y);
  c.arcTo(x + w, y, x + w, y + h, rr);
  c.arcTo(x + w, y + h, x, y + h, rr);
  c.arcTo(x, y + h, x, y, rr);
  c.arcTo(x, y, x + w, y, rr);
  c.closePath();
}

function buildBackdropCache() {
  const off = document.createElement('canvas');
  off.width = logicalW * RENDER_SCALE;
  off.height = logicalH * RENDER_SCALE;
  const c = off.getContext('2d');
  c.scale(RENDER_SCALE, RENDER_SCALE);

  // Rich striped arcade velvet curtain inspired by the classic Master Match lounge.
  c.fillStyle = '#110c16';
  c.fillRect(0, 0, logicalW, logicalH);

  const stripes = ['#2d121d', '#0f2321', '#1a152e', '#341a18', '#152418', '#2a1326'];
  const stripeW = 46;
  for (let x = -40, i = 0; x < logicalW + 80; x += stripeW, i++) {
    const grad = c.createLinearGradient(x, 0, x + stripeW, 0);
    const col = stripes[i % stripes.length];
    grad.addColorStop(0, '#0a070d');
    grad.addColorStop(0.5, col);
    grad.addColorStop(1, '#08060c');
    c.fillStyle = grad;
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x + stripeW, 0);
    c.lineTo(x + stripeW + 24, logicalH);
    c.lineTo(x + 24, logicalH);
    c.closePath();
    c.fill();
  }

  // Subtle decorative arcade bokeh rings.
  c.save();
  c.strokeStyle = 'rgba(255, 224, 102, 0.045)';
  c.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    const rx = ((i * 137) % logicalW);
    const ry = ((i * 89) % logicalH);
    c.beginPath();
    c.arc(rx, ry, 18 + (i % 4) * 10, 0, Math.PI * 2);
    c.stroke();
  }
  c.restore();

  // Warm overhead theatrical spotlight glow.
  const spot = c.createRadialGradient(logicalW * 0.5, logicalH * 0.42, 40, logicalW * 0.5, logicalH * 0.48, logicalW * 0.62);
  spot.addColorStop(0, 'rgba(255, 214, 130, 0.14)');
  spot.addColorStop(0.55, 'rgba(90, 40, 75, 0.08)');
  spot.addColorStop(1, 'rgba(6, 5, 12, 0.72)');
  c.fillStyle = spot;
  c.fillRect(0, 0, logicalW, logicalH);

  return off;
}

function drawPeg(c, cx, cy, r, colorId, { alpha = 1, scale = 1, glow = false } = {}) {
  const col = COLORS[colorId];
  if (!col) return;
  c.save();
  c.globalAlpha = alpha;
  c.translate(cx, cy);
  c.scale(scale, scale);

  if (glow) {
    c.shadowColor = col.hi;
    c.shadowBlur = 12 * RENDER_SCALE;
  }

  // Soft drop shadow on board
  c.beginPath();
  c.arc(0, r * 0.14, r * 1.02, 0, Math.PI * 2);
  c.fillStyle = 'rgba(0, 0, 0, 0.42)';
  c.fill();
  c.shadowBlur = 0;

  // Glossy 3D sphere gradient
  const grad = c.createRadialGradient(-r * 0.34, -r * 0.36, r * 0.12, 0, 0, r * 1.05);
  grad.addColorStop(0, col.hi);
  grad.addColorStop(0.45, col.fill);
  grad.addColorStop(0.88, col.shade);
  grad.addColorStop(1, col.rim);
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fillStyle = grad;
  c.fill();

  // Crisp outer rim
  c.lineWidth = 1.4;
  c.strokeStyle = 'rgba(255,255,255,0.35)';
  c.stroke();

  // Top-left glossy highlight bead
  c.beginPath();
  c.ellipse(-r * 0.32, -r * 0.34, r * 0.3, r * 0.18, -0.55, 0, Math.PI * 2);
  c.fillStyle = 'rgba(255, 255, 255, 0.58)';
  c.fill();

  c.restore();
}

function drawPegTray(c, bins, interactive) {
  for (const bin of bins) {
    const col = COLORS[bin.colorId];
    // Only mark colors used while picking a unique secret code for the AI; guessing always permits duplicates.
    const used = interactive && game.state === 'pickSecret' && !game.allowDuplicates && game.isColorUsedInRivalSecret(bin.colorId);
    const hovered = interactive && hoverHit?.kind === 'bin' && hoverHit.colorId === bin.colorId;
    const rivalPulse = !interactive && game.turn === 'rival' && game.aiPendingGuess &&
      game.aiRevealCount > 0 && game.aiPendingGuess[game.aiRevealCount - 1] === bin.colorId;

    c.save();
    // Molded metallic tray compartment
    roundRectPath(c, bin.x, bin.y, bin.w, bin.h, 7);
    const rimGrad = c.createLinearGradient(bin.x, bin.y, bin.x, bin.y + bin.h);
    rimGrad.addColorStop(0, hovered || rivalPulse ? '#ffe699' : '#c6cbd9');
    rimGrad.addColorStop(1, hovered || rivalPulse ? '#c78c28' : '#6e7488');
    c.fillStyle = rimGrad;
    c.fill();

    // Inner dark well
    roundRectPath(c, bin.x + 4, bin.y + 4, bin.w - 8, bin.h - 8, 5);
    c.fillStyle = '#181a24';
    c.fill();

    // Clip clustered 3D plastic pegs inside the compartment (echoing the screenshot!)
    c.save();
    roundRectPath(c, bin.x + 4, bin.y + 4, bin.w - 8, bin.h - 8, 5);
    c.clip();
    const pileOffsets = [
      [0.24, 0.62, 12.5], [0.46, 0.36, 12.5], [0.70, 0.60, 12.5],
      [0.34, 0.56, 13.5], [0.58, 0.52, 13.5], [0.80, 0.42, 12],
    ];
    for (const [fx, fy, pr] of pileOffsets) {
      drawPeg(c, bin.x + bin.w * fx, bin.y + bin.h * fy, pr, bin.colorId, {
        alpha: used ? 0.32 : 1,
      });
    }
    // Soft inner top shadow
    const shade = c.createLinearGradient(0, bin.y + 4, 0, bin.y + 20);
    shade.addColorStop(0, 'rgba(0,0,0,0.45)');
    shade.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = shade;
    c.fillRect(bin.x + 4, bin.y + 4, bin.w - 8, 16);
    c.restore();

    // Key shortcut badge (1-5) on interactive tray
    if (interactive) {
      roundRectPath(c, bin.x + 7, bin.y + 7, 20, 18, 4);
      c.fillStyle = used ? 'rgba(20, 22, 32, 0.85)' : 'rgba(12, 14, 24, 0.88)';
      c.fill();
      c.strokeStyle = used ? '#5b6175' : 'rgba(255, 230, 140, 0.75)';
      c.lineWidth = 1;
      c.stroke();
      c.font = '900 11px ui-monospace, monospace';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = used ? '#868da3' : '#FFE066';
      c.fillText(col.short, bin.x + 17, bin.y + 16.5);

      if (used) {
        roundRectPath(c, bin.x + bin.w - 46, bin.y + bin.h - 21, 39, 15, 3);
        c.fillStyle = 'rgba(15, 18, 28, 0.88)';
        c.fill();
        c.font = '700 8.5px monospace';
        c.fillStyle = '#b9c2d6';
        c.fillText('USED', bin.x + bin.w - 26.5, bin.y + bin.h - 13);
      }
    }

    if (hovered || rivalPulse) {
      roundRectPath(c, bin.x + 1, bin.y + 1, bin.w - 2, bin.h - 2, 7);
      c.lineWidth = 2.5;
      c.strokeStyle = hovered ? '#FFE066' : '#7cc6ff';
      c.stroke();
    }
    c.restore();
  }
}

function drawPortraitCard(c, rect, heroId, mood, isActiveTurn, accentColor, subtitle) {
  const hero = heroMeta(heroId);
  c.save();
  // Outer plaque
  roundRectPath(c, rect.x, rect.y, rect.w, rect.h, 10);
  c.fillStyle = '#0e0c18';
  c.fill();
  c.lineWidth = isActiveTurn ? 3 : 2;
  c.strokeStyle = isActiveTurn ? accentColor : '#4f4a63';
  c.stroke();

  if (isActiveTurn) {
    c.save();
    c.shadowColor = accentColor;
    c.shadowBlur = 12 * RENDER_SCALE;
    roundRectPath(c, rect.x, rect.y, rect.w, rect.h, 10);
    c.strokeStyle = accentColor;
    c.lineWidth = 1.5;
    c.stroke();
    c.restore();
  }

  // Portrait window
  const win = { x: rect.x + 6, y: rect.y + 6, w: rect.w - 12, h: rect.h - 46 };
  c.save();
  roundRectPath(c, win.x, win.y, win.w, win.h, 7);
  const bg = c.createRadialGradient(
    win.x + win.w / 2, win.y + win.h * 0.45, 10,
    win.x + win.w / 2, win.y + win.h * 0.5, win.w * 0.78
  );
  bg.addColorStop(0, isActiveTurn ? '#3f3859' : '#262338');
  bg.addColorStop(1, '#12101e');
  c.fillStyle = bg;
  c.fill();
  c.clip();

  const lookDir = accentColor === '#FFE066' ? 1 : -1;
  const pose = moodPose(heroId, mood, animTime, lookDir);
  const scale = win.h / 118;
  const footY = win.y + win.h * 1.16 + (hero.yOff || 0) * scale;
  drawGamePortrait(c, hero, win, footY, scale, pose);
  c.restore();

  // Nameplate bar
  const plateY = rect.y + rect.h - 36;
  roundRectPath(c, rect.x + 6, plateY, rect.w - 12, 30, 6);
  c.fillStyle = '#181526';
  c.fill();
  c.strokeStyle = isActiveTurn ? accentColor : '#3e3952';
  c.lineWidth = 1.2;
  c.stroke();

  c.font = '800 12px system-ui, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = '#f5f0e6';
  c.fillText(hero.name.replace('Professor ', 'Prof. '), rect.x + rect.w / 2, plateY + 11);

  c.font = '700 8.5px monospace';
  c.fillStyle = isActiveTurn ? accentColor : '#9fa8ba';
  c.fillText(subtitle, rect.x + rect.w / 2, plateY + 23);
  c.restore();
}

function drawMasterBoard(c, m, board, { isPlayer, isInteractive, coverOpen = 0, secretPickMode = false, pendingGuess = null, revealCount = 0 }) {
  c.save();

  // Board drop shadow
  c.save();
  c.shadowColor = 'rgba(0, 0, 0, 0.58)';
  c.shadowBlur = 18 * RENDER_SCALE;
  c.shadowOffsetY = 8 * RENDER_SCALE;
  roundRectPath(c, m.x, m.y, m.w, m.h, 11);
  c.fillStyle = '#adb3c2';
  c.fill();
  c.restore();

  // Marbled silver-slate tabletop casing
  roundRectPath(c, m.x, m.y, m.w, m.h, 11);
  const bodyGrad = c.createLinearGradient(m.x, m.y, m.x + m.w, m.y + m.h);
  bodyGrad.addColorStop(0, '#cfd3df');
  bodyGrad.addColorStop(0.45, '#b6bccb');
  bodyGrad.addColorStop(1, '#99a0b2');
  c.fillStyle = bodyGrad;
  c.fill();

  // Subtle diagonal marble veins
  c.save();
  roundRectPath(c, m.x, m.y, m.w, m.h, 11);
  c.clip();
  c.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  c.lineWidth = 10;
  for (let d = -m.h; d < m.w + m.h; d += 44) {
    c.beginPath();
    c.moveTo(m.x + d, m.y);
    c.lineTo(m.x + d - m.h * 0.4, m.y + m.h);
    c.stroke();
  }
  c.restore();

  // Molded outer bevel highlight & dark edge
  roundRectPath(c, m.x + 1, m.y + 1, m.w - 2, m.h - 2, 10);
  c.strokeStyle = 'rgba(255,255,255,0.6)';
  c.lineWidth = 1.6;
  c.stroke();
  roundRectPath(c, m.x, m.y, m.w, m.h, 11);
  c.strokeStyle = '#3d4152';
  c.lineWidth = 2;
  c.stroke();

  // ---- Top Secret Code Well + Sliding MASTER MATCH Shield ----
  const sh = m.shield;
  roundRectPath(c, sh.x, sh.y, sh.w, sh.h, 6);
  c.fillStyle = secretPickMode ? '#1b2238' : '#24293d';
  c.fill();
  c.strokeStyle = secretPickMode ? '#FFE066' : '#47506e';
  c.lineWidth = secretPickMode ? 2.4 : 1.5;
  c.stroke();

  if (secretPickMode) {
    const sp = getSecretPickerMetrics(m);
    for (let s = 0; s < CODE_LENGTH; s++) {
      const slot = sp.slots[s];
      c.beginPath();
      c.arc(slot.cx, slot.cy, slot.r * 0.45, 0, Math.PI * 2);
      c.fillStyle = '#0e1222';
      c.fill();
      c.lineWidth = 1.2;
      c.strokeStyle = 'rgba(255,255,255,0.28)';
      c.stroke();

      const isCursor = game.rivalSecretCursor === s;
      const isFlashing = game.rivalSecretFlashSlot === s && game.rivalSecretFlashTimer > 0;
      if (isCursor || isFlashing) {
        const pulse = 0.6 + 0.4 * Math.sin(animTime * 6.5);
        c.beginPath();
        c.arc(slot.cx, slot.cy, slot.r + 3, 0, Math.PI * 2);
        c.lineWidth = isFlashing ? 3 : 2.2;
        c.strokeStyle = isFlashing ? '#ff6b6b' : `rgba(255, 224, 102, ${pulse})`;
        c.stroke();
      }

      const colId = game.rivalSecretDraft[s];
      if (colId !== null) {
        const beingDragged = dragState?.source === 'secretSlot' && dragState.fromSlot === s && dragState.moved;
        drawPeg(c, slot.cx, slot.cy, slot.r, colId, { alpha: beingDragged ? 0.35 : 1, glow: true });
      }
    }
  } else {
    // Draw the secret code pegs inside the well (visible as shield opens)
    if (coverOpen > 0.01) {
      const slotW = sh.w / CODE_LENGTH;
      for (let s = 0; s < CODE_LENGTH; s++) {
        drawPeg(c, sh.x + slotW * (s + 0.5), sh.y + sh.h / 2, Math.min(14, sh.h * 0.34), board.secret[s], {
          alpha: Math.min(1, coverOpen * 1.4),
          glow: board.solved,
        });
      }
    }

    // Sliding cover plate
    if (coverOpen < 0.99) {
      c.save();
      roundRectPath(c, sh.x, sh.y, sh.w, sh.h, 6);
      c.clip();
      const liftY = -coverOpen * (sh.h + 4);
      const shieldGrad = c.createLinearGradient(sh.x, sh.y + liftY, sh.x, sh.y + liftY + sh.h);
      shieldGrad.addColorStop(0, '#c6d2e6');
      shieldGrad.addColorStop(0.22, '#7d92b8');
      shieldGrad.addColorStop(0.78, '#4c5f87');
      shieldGrad.addColorStop(1, '#263457');
      c.fillStyle = shieldGrad;
      c.fillRect(sh.x, sh.y + liftY, sh.w, sh.h);

      // Metallic bevel inset
      c.strokeStyle = 'rgba(255,255,255,0.45)';
      c.lineWidth = 1.4;
      c.strokeRect(sh.x + 2, sh.y + liftY + 2, sh.w - 4, sh.h - 4);

      c.font = `900 ${Math.round(sh.h * 0.42)}px 'Arial Black', Impact, sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = 'rgba(10, 16, 36, 0.55)';
      c.fillText('MASTER MATCH', sh.x + sh.w / 2 + 1, sh.y + liftY + sh.h / 2 + 1.5);
      c.fillStyle = '#eef4ff';
      c.fillText('MASTER MATCH', sh.x + sh.w / 2, sh.y + liftY + sh.h / 2);
      c.restore();
    }
  }

  // ---- Column Headers (Blue = Correct Place & Color, White = Correct Color) ----
  const firstRow = m.rowRect(0);
  const bHead = firstRow.blueBox;
  const wHead = firstRow.whiteBox;
  const hY = m.headerY;
  const hH = m.headerH;

  // Player / Rival label above peg track
  c.font = '800 10px monospace';
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.fillStyle = '#2d3145';
  const ownerText = isPlayer
    ? `${heroMeta(game.playerId).name.toUpperCase()} · ${board.rows.length}/${MAX_TRIES}`
    : `${heroMeta(game.rivalId).name.toUpperCase()} · ${board.rows.length}/${MAX_TRIES}`;
  c.fillText(ownerText, m.x + m.padX + 4, hY + hH / 2);

  // Blue column header pill
  roundRectPath(c, bHead.x, hY, bHead.w, hH, 4);
  c.fillStyle = '#d8e3ff';
  c.fill();
  c.strokeStyle = '#3f5cc4';
  c.lineWidth = 1.2;
  c.stroke();
  c.font = '900 7.2px system-ui, sans-serif';
  c.textAlign = 'center';
  c.fillStyle = '#142ca8';
  c.fillText('PLACE', bHead.x + bHead.w / 2, hY + 8);
  c.fillText('& COLOR', bHead.x + bHead.w / 2, hY + 17.5);

  // White column header pill
  roundRectPath(c, wHead.x, hY, wHead.w, hH, 4);
  c.fillStyle = '#4c5163';
  c.fill();
  c.strokeStyle = '#d8dce8';
  c.lineWidth = 1.2;
  c.stroke();
  c.fillStyle = '#ffffff';
  c.fillText('CORRECT', wHead.x + wHead.w / 2, hY + 8);
  c.fillText('COLOR', wHead.x + wHead.w / 2, hY + 17.5);

  // ---- 10 Guess Rows (bottom-to-top) ----
  const activeIdx = board.rows.length;
  for (let i = 0; i < MAX_TRIES; i++) {
    const r = m.rowRect(i);
    const guessed = i < board.rows.length ? board.rows[i] : null;
    const isActive = i === activeIdx && game.state === 'playing' && !board.solved;
    const isPlayerActive = isActive && isInteractive && game.turn === 'player';
    const isRivalThinkingRow = isActive && !isPlayer && pendingGuess !== null;

    // Dark inset peg bar
    roundRectPath(c, r.track.x, r.track.y, r.track.w, r.track.h, 5);
    c.fillStyle = isPlayerActive ? '#4a475c' : '#5f5c6e';
    c.fill();
    c.strokeStyle = isPlayerActive ? '#FFE066' : '#3a3847';
    c.lineWidth = isPlayerActive ? 2 : 1.2;
    c.stroke();

    // Row number or golden active arrow
    if (isPlayerActive || isRivalThinkingRow) {
      c.fillStyle = isPlayerActive ? '#FFE066' : '#7cc6ff';
      c.beginPath();
      c.moveTo(r.track.x + 5, r.track.y + r.track.h * 0.28);
      c.lineTo(r.track.x + 13, r.track.y + r.track.h * 0.5);
      c.lineTo(r.track.x + 5, r.track.y + r.track.h * 0.72);
      c.closePath();
      c.fill();
    } else {
      c.font = '700 9px monospace';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = guessed ? '#d7dbe8' : '#9699ab';
      c.fillText(String(i + 1), r.track.x + 9.5, r.track.y + r.track.h / 2);
    }

    // 4 Peg holes & pegs
    for (let s = 0; s < CODE_LENGTH; s++) {
      const slot = r.slots[s];
      // Recessed dark peg hole
      c.beginPath();
      c.arc(slot.cx, slot.cy, slot.r * 0.42, 0, Math.PI * 2);
      c.fillStyle = '#1d1b26';
      c.fill();
      c.lineWidth = 1;
      c.strokeStyle = 'rgba(255,255,255,0.22)';
      c.stroke();

      if (guessed) {
        const pop = Math.min(1, guessed.anim * 1.15);
        drawPeg(c, slot.cx, slot.cy, slot.r, guessed.guess[s], {
          scale: 0.78 + 0.22 * pop,
          glow: guessed.blue === CODE_LENGTH,
        });
      } else if (isPlayerActive) {
        // Active draft peg and selected slot outline
        const draftColor = board.draft[s];
        const isCursor = board.cursor === s;
        const isFlashing = board.flashSlot === s && board.flashTimer > 0;
        if (draftColor !== null) {
          const beingDragged = dragState?.source === 'slot' && dragState.fromSlot === s && dragState.moved;
          drawPeg(c, slot.cx, slot.cy, slot.r, draftColor, { alpha: beingDragged ? 0.35 : 1 });
        }
        if (isCursor || isFlashing) {
          c.beginPath();
          c.arc(slot.cx, slot.cy, slot.r + 2.5, 0, Math.PI * 2);
          c.lineWidth = 3;
          c.strokeStyle = isFlashing ? '#ff6b6b' : '#ffe066';
          c.stroke();
        }
      } else if (isRivalThinkingRow && s < revealCount) {
        drawPeg(c, slot.cx, slot.cy, slot.r, pendingGuess[s]);
      }
    }

    // ---- Right Feedback / MATCH? Zone ----
    if (guessed) {
      // Blue feedback well (Correct Place & Color)
      roundRectPath(c, r.blueBox.x, r.blueBox.y, r.blueBox.w, r.blueBox.h, 4);
      c.fillStyle = guessed.blue > 0 ? '#97abed' : '#7f8cb8';
      c.fill();
      c.strokeStyle = '#384c8f';
      c.lineWidth = 1.2;
      c.stroke();

      if (guessed.blue > 0) {
        c.font = `900 ${Math.round(r.h * 0.66)}px 'Arial Black', Impact, sans-serif`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.lineWidth = 3;
        c.strokeStyle = 'rgba(255,255,255,0.65)';
        c.strokeText(String(guessed.blue), r.blueBox.x + r.blueBox.w / 2, r.blueBox.y + r.blueBox.h / 2 + 1);
        c.fillStyle = '#1228b8';
        c.fillText(String(guessed.blue), r.blueBox.x + r.blueBox.w / 2, r.blueBox.y + r.blueBox.h / 2 + 1);
      }

      // White feedback well (Correct Color Only)
      roundRectPath(c, r.whiteBox.x, r.whiteBox.y, r.whiteBox.w, r.whiteBox.h, 4);
      c.fillStyle = guessed.white > 0 ? '#797d8f' : '#6b6e7d';
      c.fill();
      c.strokeStyle = '#404352';
      c.lineWidth = 1.2;
      c.stroke();

      if (guessed.white > 0) {
        c.font = `900 ${Math.round(r.h * 0.66)}px 'Arial Black', Impact, sans-serif`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.lineWidth = 2.6;
        c.strokeStyle = 'rgba(15, 18, 30, 0.72)';
        c.strokeText(String(guessed.white), r.whiteBox.x + r.whiteBox.w / 2, r.whiteBox.y + r.whiteBox.h / 2 + 1);
        c.fillStyle = '#ffffff';
        c.fillText(String(guessed.white), r.whiteBox.x + r.whiteBox.w / 2, r.whiteBox.y + r.whiteBox.h / 2 + 1);
      }
    } else if (isPlayerActive) {
      const ready = game.canSubmit();
      const hovered = hoverHit?.kind === 'match' && ready;
      roundRectPath(c, r.matchBtn.x, r.matchBtn.y, r.matchBtn.w, r.matchBtn.h, 4);
      const btnGrad = c.createLinearGradient(0, r.matchBtn.y, 0, r.matchBtn.y + r.matchBtn.h);
      if (ready) {
        btnGrad.addColorStop(0, hovered ? '#fff4b8' : '#ffe699');
        btnGrad.addColorStop(1, hovered ? '#e8a835' : '#cf922a');
      } else {
        btnGrad.addColorStop(0, '#adc0d6');
        btnGrad.addColorStop(1, '#798da6');
      }
      c.fillStyle = btnGrad;
      c.fill();
      c.strokeStyle = ready ? '#fff5c4' : '#4a5769';
      c.lineWidth = ready ? 1.8 : 1.2;
      c.stroke();

      c.font = `900 ${Math.round(r.h * 0.42)}px system-ui, sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = ready ? '#21170a' : '#2a3342';
      c.fillText('MATCH?', r.matchBtn.x + r.matchBtn.w / 2, r.matchBtn.y + r.matchBtn.h / 2 + 0.5);
    } else {
      // Closed metallic shutter bar on future rows (matches reference board)
      roundRectPath(c, r.matchBtn.x, r.matchBtn.y + 1, r.matchBtn.w, r.matchBtn.h - 2, 3);
      const barGrad = c.createLinearGradient(0, r.matchBtn.y, 0, r.matchBtn.y + r.matchBtn.h);
      barGrad.addColorStop(0, '#b9cce0');
      barGrad.addColorStop(0.5, '#90a9c4');
      barGrad.addColorStop(1, '#6f87a3');
      c.fillStyle = barGrad;
      c.fill();
      c.strokeStyle = '#4e5d70';
      c.lineWidth = 1;
      c.stroke();
    }
  }

  // In-board floating prompt while choosing the AI rival's secret code
  if (secretPickMode) {
    const sp = getSecretPickerMetrics(m);
    const card = sp.card;
    c.save();
    c.shadowColor = 'rgba(0,0,0,0.55)';
    c.shadowBlur = 16 * RENDER_SCALE;
    roundRectPath(c, card.x, card.y, card.w, card.h, 10);
    c.fillStyle = 'rgba(16, 17, 32, 0.95)';
    c.fill();
    c.shadowBlur = 0;
    c.lineWidth = 2;
    c.strokeStyle = '#FFE066';
    c.stroke();

    // Upward pointer arrow toward the open secret slots
    c.fillStyle = '#FFE066';
    c.beginPath();
    c.moveTo(card.x + card.w / 2 - 10, card.y);
    c.lineTo(card.x + card.w / 2, card.y - 10);
    c.lineTo(card.x + card.w / 2 + 10, card.y);
    c.closePath();
    c.fill();

    const rName = heroMeta(game.rivalId).name.replace('Professor ', 'Prof. ').toUpperCase();
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = "900 15px Impact, 'Arial Black', sans-serif";
    c.fillStyle = '#FFE066';
    c.fillText(`SET ${rName}'S CODE`, card.x + card.w / 2, card.y + 28);

    c.font = '700 11px system-ui, sans-serif';
    c.fillStyle = '#d3dceb';
    c.fillText(
      game.allowDuplicates ? 'Pick 4 colors above (duplicates allowed)' : 'Pick 4 unique colors above for the AI to crack',
      card.x + card.w / 2, card.y + 54
    );

    c.font = '700 10px monospace';
    c.fillStyle = '#8cc8ff';
    c.fillText('TAP PEGS · DRAG TO SLOTS · OR KEYS 1–5', card.x + card.w / 2, card.y + 76);

    // Random button
    const rBtn = sp.randomBtn;
    const rHover = hoverHit?.kind === 'secretRandom';
    roundRectPath(c, rBtn.x, rBtn.y, rBtn.w, rBtn.h, 6);
    c.fillStyle = rHover ? '#3c3468' : '#282348';
    c.fill();
    c.strokeStyle = '#9080db';
    c.lineWidth = 1.5;
    c.stroke();
    c.font = '800 11px system-ui, sans-serif';
    c.fillStyle = '#e6e0ff';
    c.fillText('RANDOM', rBtn.x + rBtn.w / 2, rBtn.y + rBtn.h / 2 + 0.5);

    // Lock Code button
    const lBtn = sp.lockBtn;
    const ready = game.canLockRivalSecret();
    const lHover = hoverHit?.kind === 'secretLock' && ready;
    roundRectPath(c, lBtn.x, lBtn.y, lBtn.w, lBtn.h, 6);
    const lg = c.createLinearGradient(0, lBtn.y, 0, lBtn.y + lBtn.h);
    if (ready) {
      lg.addColorStop(0, lHover ? '#fff4b8' : '#ffe699');
      lg.addColorStop(1, lHover ? '#e8a835' : '#cf922a');
    } else {
      lg.addColorStop(0, '#3a465c');
      lg.addColorStop(1, '#263042');
    }
    c.fillStyle = lg;
    c.fill();
    c.strokeStyle = ready ? '#fff5c4' : '#55637a';
    c.lineWidth = ready ? 1.8 : 1.2;
    c.stroke();
    c.font = '900 11.5px system-ui, sans-serif';
    c.fillStyle = ready ? '#21170a' : '#96a4ba';
    c.fillText('LOCK CODE ↗', lBtn.x + lBtn.w / 2, lBtn.y + lBtn.h / 2 + 0.5);

    c.restore();
  }

  c.restore();
}

function drawSoloLegendCard(c, rect) {
  c.save();
  roundRectPath(c, rect.x, rect.y, rect.w, rect.h, 11);
  c.fillStyle = 'rgba(16, 14, 28, 0.88)';
  c.fill();
  c.strokeStyle = '#534c6b';
  c.lineWidth = 2;
  c.stroke();

  c.font = "900 18px Impact, 'Arial Black', sans-serif";
  c.textAlign = 'center';
  c.fillStyle = '#FFE066';
  c.fillText('HOW CLUES WORK', rect.x + rect.w / 2, rect.y + 34);

  // Blue legend
  roundRectPath(c, rect.x + 18, rect.y + 58, 48, 36, 5);
  c.fillStyle = '#97abed';
  c.fill();
  c.strokeStyle = '#384c8f';
  c.lineWidth = 1.5;
  c.stroke();
  c.font = "900 22px 'Arial Black', Impact, sans-serif";
  c.textBaseline = 'middle';
  c.fillStyle = '#1228b8';
  c.fillText('2', rect.x + 42, rect.y + 77);

  c.textAlign = 'left';
  c.font = '800 12px system-ui, sans-serif';
  c.fillStyle = '#9ac0ff';
  c.fillText('BLUE = PLACE & COLOR', rect.x + 78, rect.y + 69);
  c.font = '600 11px system-ui, sans-serif';
  c.fillStyle = '#c8d1e0';
  c.fillText('Right peg in exact slot.', rect.x + 78, rect.y + 86);

  // White legend
  roundRectPath(c, rect.x + 18, rect.y + 114, 48, 36, 5);
  c.fillStyle = '#797d8f';
  c.fill();
  c.strokeStyle = '#404352';
  c.stroke();
  c.font = "900 22px 'Arial Black', Impact, sans-serif";
  c.textAlign = 'center';
  c.fillStyle = '#ffffff';
  c.fillText('1', rect.x + 42, rect.y + 133);

  c.textAlign = 'left';
  c.font = '800 12px system-ui, sans-serif';
  c.fillStyle = '#ffffff';
  c.fillText('WHITE = COLOR ONLY', rect.x + 78, rect.y + 125);
  c.font = '600 11px system-ui, sans-serif';
  c.fillStyle = '#c8d1e0';
  c.fillText('Right color, wrong slot.', rect.x + 78, rect.y + 142);

  // Rules & Stats box
  roundRectPath(c, rect.x + 18, rect.y + 178, rect.w - 36, 134, 8);
  c.fillStyle = '#1b182e';
  c.fill();
  c.strokeStyle = '#3f3959';
  c.stroke();

  const stats = [
    ['COLORS', '5 Glossy Pegs'],
    ['CODE SIZE', '4 Slots'],
    ['DUPLICATES', game.allowDuplicates ? 'Allowed' : 'Off (Unique)'],
    ['WIN STREAK', String(game.streak)],
  ];
  stats.forEach(([k, v], idx) => {
    const sy = rect.y + 202 + idx * 29;
    c.font = '700 10px monospace';
    c.fillStyle = '#9aa8b8';
    c.textAlign = 'left';
    c.fillText(k, rect.x + 32, sy);
    c.font = '800 12px system-ui, sans-serif';
    c.fillStyle = '#FFE066';
    c.textAlign = 'right';
    c.fillText(v, rect.x + rect.w - 32, sy);
  });

  // 5-Color Quick Key Guide
  c.textAlign = 'center';
  c.font = '700 10px monospace';
  c.fillStyle = '#aeb7c9';
  c.fillText('5-COLOR PALETTE', rect.x + rect.w / 2, rect.y + 344);
  for (let i = 0; i < COLORS.length; i++) {
    const px = rect.x + 38 + i * 47.5;
    drawPeg(c, px, rect.y + 380, 16, i);
    c.font = '700 9.5px system-ui, sans-serif';
    c.fillStyle = '#d8dce8';
    c.fillText(COLORS[i].name, px, rect.y + 408);
  }

  c.font = '700 11px system-ui, sans-serif';
  c.fillStyle = '#9ec7b9';
  c.fillText('Tip: Drag pegs directly onto', rect.x + rect.w / 2, rect.y + 452);
  c.fillText('any slot or press keys 1–5!', rect.x + rect.w / 2, rect.y + 468);
  c.restore();
}

function drawPortraitTopStrip(c, strip) {
  c.save();
  roundRectPath(c, strip.x, strip.y, strip.w, strip.h, 8);
  c.fillStyle = 'rgba(16, 14, 28, 0.92)';
  c.fill();
  c.strokeStyle = peekRival ? '#7cc6ff' : '#FFE066';
  c.lineWidth = 2;
  c.stroke();

  const pHero = heroMeta(game.playerId);
  const rHero = heroMeta(game.rivalId);

  // Left mini portrait (You)
  const playerWin = { x: strip.x + 5, y: strip.y + 5, w: 42, h: 42 };
  c.save();
  roundRectPath(c, playerWin.x, playerWin.y, playerWin.w, playerWin.h, 6);
  c.fillStyle = '#241f38';
  c.fill();
  c.clip();
  drawGamePortrait(c, pHero, playerWin, strip.y + 54 + (pHero.yOff || 0) * 0.35,
    0.42, moodPose(pHero.id, game.playerMood, animTime, 1));
  c.restore();

  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.font = '800 12px system-ui, sans-serif';
  c.fillStyle = '#FFE066';
  c.fillText(pHero.name.replace('Professor ', 'Prof. '), strip.x + 54, strip.y + 19);
  c.font = '700 10px monospace';
  c.fillStyle = '#cfd6e6';
  const pLast = game.playerBoard.rows.at(-1);
  c.fillText(pLast ? `TRY ${game.playerBoard.rows.length} · B:${pLast.blue} W:${pLast.white}` : 'YOUR BOARD', strip.x + 54, strip.y + 36);

  if (game.mode === 'versus') {
    // Right mini portrait (Rival)
    const rivalWin = { x: strip.x + strip.w - 47, y: strip.y + 5, w: 42, h: 42 };
    c.save();
    roundRectPath(c, rivalWin.x, rivalWin.y, rivalWin.w, rivalWin.h, 6);
    c.fillStyle = '#1a2740';
    c.fill();
    c.clip();
    drawGamePortrait(c, rHero, rivalWin, strip.y + 54 + (rHero.yOff || 0) * 0.35,
      0.42, moodPose(rHero.id, game.rivalMood, animTime, -1));
    c.restore();

    c.textAlign = 'right';
    c.font = '800 12px system-ui, sans-serif';
    c.fillStyle = '#7cc6ff';
    c.fillText(rHero.name.replace('Professor ', 'Prof. '), strip.x + strip.w - 54, strip.y + 19);
    c.font = '700 10px monospace';
    c.fillStyle = '#cfd6e6';
    const rLast = game.rivalBoard.rows.at(-1);
    c.fillText(rLast ? `TRY ${game.rivalBoard.rows.length} · B:${rLast.blue} W:${rLast.white}` : `${game.difficulty.toUpperCase()} AI`, strip.x + strip.w - 54, strip.y + 36);
  }
  c.restore();
}

function drawBanner(c) {
  if (game.state !== 'playing') return;
  const showingRemark = !game.banner;
  const timeLeft = showingRemark ? rivalRemarkUntil - animTime : game.bannerTimer;
  const text = showingRemark ? rivalRemark : game.banner;
  if (!text || timeLeft <= 0) return;
  const alpha = Math.min(1, timeLeft * 1.6);
  c.save();
  c.globalAlpha = alpha;
  const bw = Math.min(logicalW - 40, showingRemark ? 490 : 340);
  const bh = showingRemark ? 44 : 32;
  const bx = (logicalW - bw) / 2;
  // Place banner over the top shield area so Row 1 at the bottom is never obscured.
  const by = portraitMode ? 72 : 24;
  roundRectPath(c, bx, by, bw, bh, 16);
  c.fillStyle = 'rgba(15, 13, 28, 0.94)';
  c.fill();
  c.strokeStyle = showingRemark ? '#7cc6ff' : '#ffe066';
  c.lineWidth = 2;
  c.stroke();
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  if (showingRemark) {
    c.font = `800 ${portraitMode ? 16 : 12}px system-ui, sans-serif`;
    c.fillStyle = '#7cc6ff';
    c.fillText(heroMeta(game.rivalId).name, logicalW / 2, by + 12);
    c.font = `700 ${portraitMode ? 19 : 15}px system-ui, sans-serif`;
    c.fillStyle = '#f1f0e7';
    c.fillText(text, logicalW / 2, by + 31, bw - 20);
  } else {
    c.font = '900 11.5px system-ui, sans-serif';
    c.fillStyle = '#ffe066';
    c.fillText(text, logicalW / 2, by + bh / 2, bw - 20);
  }
  c.restore();
}

// ---------------- Main Render Loop ----------------
function render() {
  if (game.state === 'selecting') return;
  if (!bgCache) bgCache = buildBackdropCache();

  ctx.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0);
  ctx.drawImage(bgCache, 0, 0, logicalW, logicalH);

  const lay = getLayout();
  const picking = game.state === 'pickSecret';

  if (lay.portrait) {
    drawPortraitTopStrip(ctx, lay.topStrip);
    if ((picking || peekRival) && game.mode === 'versus') {
      drawMasterBoard(ctx, lay.board, game.rivalBoard, {
        isPlayer: false,
        isInteractive: false,
        coverOpen: game.rivalCoverOpen,
        secretPickMode: picking,
        pendingGuess: game.aiPendingGuess,
        revealCount: game.aiRevealCount,
      });
    } else {
      drawMasterBoard(ctx, lay.board, game.playerBoard, {
        isPlayer: true,
        isInteractive: true,
        coverOpen: game.playerCoverOpen,
      });
    }
  } else if (lay.solo) {
    drawPortraitCard(ctx, lay.playerCard, game.playerId, game.playerMood, game.state === 'playing', '#FFE066', 'SOLO CODEBREAKER');
    drawPegTray(ctx, lay.bins, true);
    drawMasterBoard(ctx, lay.playerBoard, game.playerBoard, {
      isPlayer: true,
      isInteractive: true,
      coverOpen: game.playerCoverOpen,
    });
    drawSoloLegendCard(ctx, lay.legendCard);
  } else {
    drawPortraitCard(
      ctx, lay.playerCard, game.playerId, game.playerMood,
      picking || (game.state === 'playing' && game.turn === 'player'),
      '#FFE066',
      picking ? 'PICK AI CODE' : game.turn === 'player' ? 'YOUR TURN' : 'WAITING…'
    );
    drawPegTray(ctx, lay.bins, true);
    drawMasterBoard(ctx, lay.playerBoard, game.playerBoard, {
      isPlayer: true,
      isInteractive: true,
      coverOpen: game.playerCoverOpen,
    });
    drawMasterBoard(ctx, lay.rivalBoard, game.rivalBoard, {
      isPlayer: false,
      isInteractive: false,
      coverOpen: game.rivalCoverOpen,
      secretPickMode: picking,
      pendingGuess: game.aiPendingGuess,
      revealCount: game.aiRevealCount,
    });
    drawPortraitCard(
      ctx, lay.rivalCard, game.rivalId, game.rivalMood,
      game.state === 'playing' && game.turn === 'rival',
      '#7cc6ff',
      picking ? 'AWAITING CODE' : game.turn === 'rival' ? 'THINKING…' : `${game.difficulty.toUpperCase()} AI`
    );
    drawPegTray(ctx, lay.rivalBins, picking);
  }

  // Draw floating dragged peg above everything
  if (dragState && dragState.moved) {
    drawPeg(ctx, dragState.x, dragState.y, 16, dragState.colorId, { glow: true, scale: 1.08 });
  }

  drawBanner(ctx);
}

function frame(now) {
  if (!lastFrame) lastFrame = now;
  const dt = Math.min(0.1, Math.max(0, (now - lastFrame) / 1000));
  lastFrame = now;
  if (game.state !== 'paused') animTime += dt;
  game.step(dt);
  render();
  requestAnimationFrame(frame);
}

// Expose a clean read-only diagnostic hook for automated browser checks.
window.__masterMatch = {
  getState: () => ({
    state: game.state,
    mode: game.mode,
    difficulty: game.difficulty,
    allowDuplicates: game.allowDuplicates,
    turn: game.turn,
    playerRows: game.playerBoard.rows.length,
    rivalRows: game.rivalBoard.rows.length,
    draft: game.playerBoard.draft.slice(),
    rivalSecretDraft: game.rivalSecretDraft.slice(),
    playerSecret: game.playerBoard.secret.slice(),
    rivalSecret: game.rivalBoard.secret.slice(),
    score: game.score,
    wins: game.wins,
    portraitMode,
    logicalSize: [logicalW, logicalH],
  }),
};

updateViewportMode();
syncSetupUI();
syncGameUI();
requestAnimationFrame(frame);
