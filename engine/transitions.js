// engine/transitions.js: deterministic shot-to-shot transitions for Safadi Animation Studio.
//
// Supports real physical "storybook" page-flipping alongside classic cinema transitions:
//   - 'cut'       (default): instant hard cut between shots (zero overhead)
//   - 'storybook' (alias 'page-flip' / 'book-flip'): open hardcover 2-page spread turning across a
//                 center book spine with flexible multi-strip 3D paper curl, moving gutter & cast shadows,
//                 clothbound hardcover edges, fanned cream page stacks, and soft paper-turn SFX
//   - 'page-curl' (alias 'curl' / 'corner-curl'): full-page diagonal corner peel with warm watercolor
//                 parchment reverse side, translucent mirrored artwork bleed-through, specular ridge, and shadow
//   - 'comic'     (alias 'comics' / 'comic-page'): zoom out from the shot to reveal a big hand-inked
//                 comic book page (2x2 panels with real neighboring shot art, Ben-Day halftone paper,
//                 bold ink frames & page header), glide across the gutter, and zoom into the next shot
//   - 'dissolve'  : smooth optical cross-dissolve
//   - 'fade'      : warm fade through deep plum
//
// Enable per-scene via `scene({ transition: 'storybook' | 'page-curl' | 'comic' | { type, dur, direction, sound, ... } })`,
// per-shot via `[t0, fn, { transition: ... }]`, in the Studio UI dropdown, via URL `?transition=...`, or via
// CLI `node render.mjs --scene=<id> --transition=storybook|page-curl|comic [--transition-dur=0.95] [--transition-dir=ltr|rtl]`.
//
// 100% pure function of t (no Math.random(), parallel chunk-render safe, SVG-export safe).

const SHOT_TRANSITIONS = [
  { id: 'cut', label: 'Off (Hard cut)' },
  { id: 'storybook', label: 'Storybook page flip' },
  { id: 'page-curl', label: 'Page curl (Corner)' },
  { id: 'comic', label: 'Comic book page' },
  { id: 'dissolve', label: 'Cross-dissolve' },
  { id: 'fade', label: 'Warm fade' },
];

const TRANSITION_DEFAULTS = {
  type: 'storybook',
  dur: 1.10,               // seconds per page flip
  direction: 'ltr',        // 'ltr' (turn right -> left) | 'rtl' (turn left -> right)
  sound: true,             // synthesize soft paper-turn / comic zoom SFX in studio/music.js
  bookFrame: 'turn',       // 'turn' (gently reveal book edges during turn) | 'always' | 'none'
  coverColor: '#5B2438',   // deep storybook burgundy-plum clothbound cover
  coverDark: '#3A1524',    // shaded spine / cover border
  goldTrim: '#DFB664',     // antique gold foil corner accents
  deskColor: '#23151B',    // warm dark walnut reading-nook margin
  paperBack: '#F5EBD6',    // warm cold-press parchment back color (page-curl)
  bleedAlpha: 0.16,        // translucent artwork bleed-through on reverse paper (page-curl)
  comicCols: 2,            // panels per row on each comic page
  comicRows: 2,            // rows of panels on each comic page
  comicPaper: '#FBF3E2',   // warm comic book newsprint/ivory stock
  comicInk: '#241620',     // bold comic panel ink border
  comicAccent: '#E5A93B',  // classic golden comic accent badge/highlight
  skipIntro: false,        // when false, the studio intro title card transitions cleanly into Shot 1
};

const COMIC_GRID_PRESETS = [
  { id: '2x1', label: '2×1 (2 panels)', cols: 2, rows: 1 },
  { id: '2x2', label: '2×2 (4 panels)', cols: 2, rows: 2 },
  { id: '3x2', label: '3×2 (6 panels)', cols: 3, rows: 2 },
  { id: '2x3', label: '2×3 (6 tall)', cols: 2, rows: 3 },
  { id: '4x2', label: '4×2 (8 panels)', cols: 4, rows: 2 },
  { id: '3x3', label: '3×3 (9 panels)', cols: 3, rows: 3 },
];

function _parseComicGrid(raw) {
  if (!raw) return null;
  const m = String(raw).toLowerCase().trim().match(/^(\d+)\s*[x×]\s*(\d+)$/);
  if (!m) return null;
  return { cols: clamp(parseInt(m[1], 10), 2, 4), rows: clamp(parseInt(m[2], 10), 1, 3) };
}

function _normalizeTransitionType(raw) {
  if (raw === false || raw === null || raw === undefined) return null;
  if (raw === true) return 'storybook';
  const s = String(raw).toLowerCase().trim();
  if (!s || s === '0' || s === 'false' || s === 'off' || s === 'none' || s === 'cut' || s === 'hard') return null;
  if (s === 'storybook' || s === 'page-flip' || s === 'pageflip' || s === 'page_flip' || s === 'book' || s === 'book-flip' || s === 'bookflip' || s === 'flip' || s === '1') return 'storybook';
  if (s === 'page-curl' || s === 'pagecurl' || s === 'page_curl' || s === 'curl' || s === 'corner' || s === 'corner-curl' || s === 'peel') return 'page-curl';
  if (s === 'comic' || s === 'comics' || s === 'comic-page' || s === 'comic_page' || s === 'comicpage' || s === 'comic-book' || s === 'comicbook' || s === 'panels' || s === 'panel') return 'comic';
  if (s === 'dissolve' || s === 'crossfade' || s === 'xfade') return 'dissolve';
  if (s === 'fade' || s === 'dip') return 'fade';
  return null;
}

function normalizeSceneTransition(opt) {
  if (opt === false || opt === null || opt === undefined) return null;
  const o = typeof opt === 'object' ? opt : { type: opt };
  const type = _normalizeTransitionType(o.type ?? opt);
  if (!type) return null;
  const defaultDur = type === 'comic' ? 1.30 : type === 'dissolve' ? 0.85 : type === 'fade' ? 0.95 : TRANSITION_DEFAULTS.dur;
  const dur = Number.isFinite(+o.dur) && +o.dur > 0.08 ? clamp(+o.dur, 0.15, 3.0) : defaultDur;
  const dirRaw = String(o.direction ?? TRANSITION_DEFAULTS.direction).toLowerCase();
  const direction = dirRaw === 'rtl' ? 'rtl' : 'ltr';
  const bfRaw = String(o.bookFrame ?? TRANSITION_DEFAULTS.bookFrame).toLowerCase();
  const bookFrame = (bfRaw === 'always' || bfRaw === 'none') ? bfRaw : 'turn';
  const hasDefaultSfx = type === 'storybook' || type === 'page-curl' || type === 'comic';
  const parsedGrid = _parseComicGrid(o.grid ?? o.comicGrid);
  const comicCols = parsedGrid ? parsedGrid.cols : (Number.isFinite(+o.comicCols) ? clamp(Math.round(+o.comicCols), 2, 4) : TRANSITION_DEFAULTS.comicCols);
  const comicRows = parsedGrid ? parsedGrid.rows : (Number.isFinite(+o.comicRows) ? clamp(Math.round(+o.comicRows), 1, 3) : TRANSITION_DEFAULTS.comicRows);
  return {
    type,
    dur,
    direction,
    sound: o.sound !== undefined ? Boolean(o.sound) : hasDefaultSfx,
    bookFrame,
    coverColor: o.coverColor || TRANSITION_DEFAULTS.coverColor,
    coverDark: o.coverDark || TRANSITION_DEFAULTS.coverDark,
    goldTrim: o.goldTrim || TRANSITION_DEFAULTS.goldTrim,
    deskColor: o.deskColor || TRANSITION_DEFAULTS.deskColor,
    paperBack: o.paperBack || TRANSITION_DEFAULTS.paperBack,
    bleedAlpha: Number.isFinite(o.bleedAlpha) ? clamp(o.bleedAlpha, 0, 0.5) : TRANSITION_DEFAULTS.bleedAlpha,
    comicCols,
    comicRows,
    comicPaper: o.comicPaper || TRANSITION_DEFAULTS.comicPaper,
    comicInk: o.comicInk || TRANSITION_DEFAULTS.comicInk,
    comicAccent: o.comicAccent || TRANSITION_DEFAULTS.comicAccent,
    skipIntro: Boolean(o.skipIntro),
  };
}

// Configure or toggle a scene's shot transitions (idempotent).
function applySceneTransition(def, opt) {
  if (!def) return def;
  if (def._baseTransition === undefined) def._baseTransition = def.transition ?? null;
  const cfg = normalizeSceneTransition(opt);
  def.transitionConfig = cfg;
  clearTransitionCache();
  return def;
}

// True when the scene's active shot transition should flip directly off the studio intro title card.
function sceneTransitionHandlesIntro(sc) {
  const cfg = sc?.transitionConfig;
  if (!cfg || cfg.skipIntro) return false;
  return Boolean(sc.introOffset > 0 && sc.shots?.length > 1);
}

// Resolve the effective transition config for shot index `idx` (> 0), allowing per-shot overrides via
// `sc.shots[idx][2] = { transition: ... }` (or `transition: false` to force a hard cut on one cut).
function transitionForShot(sc, idx) {
  if (!sc || idx <= 0 || !sc.shots || idx >= sc.shots.length) return null;
  const entry = sc.shots[idx];
  const meta = entry && typeof entry[2] === 'object' ? entry[2] : null;
  if (meta && 'transition' in meta) {
    if (!meta.transition) return null;
    if (typeof meta.transition === 'object' && sc.transitionConfig) {
      return normalizeSceneTransition({ ...sc.transitionConfig, ...meta.transition });
    }
    return normalizeSceneTransition(meta.transition);
  }
  const cfg = sc.transitionConfig;
  if (!cfg) return null;
  if (cfg.skipIntro && sc.introOffset > 0 && idx === 1) return null;
  return cfg;
}

// List every transition boundary for audio synthesis (studio/music.js) and UI inspection.
function sceneTransitionEvents(sc) {
  if (!sc || !sc.shots || sc.shots.length < 2) return [];
  const out = [];
  for (let i = 1; i < sc.shots.length; i++) {
    const cfg = transitionForShot(sc, i);
    if (!cfg) continue;
    const t0 = sc.shots[i][0];
    const nextEnd = i + 1 < sc.shots.length ? sc.shots[i + 1][0] : sc.duration;
    const prevStart = sc.shots[i - 1][0];
    const maxDur = Math.max(0.15, Math.min(cfg.dur, (nextEnd - t0) * 0.85, (t0 - prevStart) * 0.95));
    out.push({ index: i, at: t0, dur: maxDur, cfg });
  }
  return out;
}

// ---------- Reusable offscreen buffers & deterministic outgoing-frame cache ----------
let _transBufA = null, _transBufB = null, _transBufScratch = null;
let _transCacheKeyA = null;
let _transPaperTile = null, _comicHalftoneTile = null;
const _COMIC_THUMBS = new Map(), _COMIC_THUMB_MAX = 24;

function _ensureTransBuf(slot) {
  let cv = slot === 'A' ? _transBufA : slot === 'B' ? _transBufB : _transBufScratch;
  if (!cv) {
    cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    cv._ctx = _trackCtx(cv.getContext('2d'));
    if (slot === 'A') _transBufA = cv;
    else if (slot === 'B') _transBufB = cv;
    else _transBufScratch = cv;
  } else if (cv.width !== W || cv.height !== H) {
    cv.width = W; cv.height = H;
    if (cv._ctx?.[_MTRACK]) cv._ctx[_MTRACK].sp = 0;
  }
  return cv;
}

function clearTransitionCache() {
  _transCacheKeyA = null;
  for (const cv of _COMIC_THUMBS.values()) { cv.width = 0; cv.height = 0; }
  _COMIC_THUMBS.clear();
}

function disposeTransitionBuffers() {
  clearTransitionCache();
  for (const cv of [_transBufA, _transBufB, _transBufScratch, _transPaperTile, _comicHalftoneTile]) {
    if (cv) { cv.width = 0; cv.height = 0; }
  }
  _transBufA = _transBufB = _transBufScratch = _transPaperTile = _comicHalftoneTile = null;
}

// Subtle warm cold-press parchment fiber tile for the reverse side of curled storybook pages.
function _getPaperBackPattern(ctx) {
  if (!_transPaperTile) {
    const sz = 160;
    const cv = document.createElement('canvas');
    cv.width = sz; cv.height = sz;
    const c = cv.getContext('2d');
    c.fillStyle = '#F6ECD8';
    c.fillRect(0, 0, sz, sz);
    const r = mulberry(4271);
    for (let i = 0; i < 420; i++) {
      const x = r() * sz, y = r() * sz, len = 4 + r() * 14, ang = (r() - 0.5) * 0.45;
      c.strokeStyle = r() < 0.55 ? 'rgba(148,118,86,0.065)' : 'rgba(255,252,244,0.14)';
      c.lineWidth = 0.7 + r() * 0.8;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      c.stroke();
    }
    for (let i = 0; i < 180; i++) {
      c.fillStyle = r() < 0.5 ? 'rgba(122,88,68,0.055)' : 'rgba(255,250,238,0.12)';
      c.fillRect(r() * sz, r() * sz, 1.4, 1.4);
    }
    _transPaperTile = cv;
  }
  return ctx.createPattern(_transPaperTile, 'repeat');
}

function _renderShotToBuffer(cv, t, sh) {
  const c = cv._ctx;
  const savedX = X, savedT = T, savedCAM = CAM, savedJIT = JIT, savedLIGHT = LIGHT, savedGRADE = GRADE, savedOV = OVERLAYS, savedRnd = _rnd;
  X = c;
  T = t;
  CAM = null;
  JIT = 0;
  LIGHT = null;
  GRADE = null;
  OVERLAYS = [];
  boilSeed(t);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
  c.fillStyle = '#1E1418';
  c.fillRect(0, 0, W, H);
  try {
    c.save();
    sh.fn(t, Math.max(0, t - sh.t0), Math.max(1e-4, sh.end - sh.t0));
    c.restore();
    CAM = null; JIT = 0; LIGHT = null;
    c.setTransform(1, 0, 0, 1, 0, 0);
    applyGrade();
    flushOverlays();
  } finally {
    X = savedX;
    T = savedT;
    CAM = savedCAM;
    JIT = savedJIT;
    LIGHT = savedLIGHT;
    GRADE = savedGRADE;
    OVERLAYS = savedOV;
    _rnd = savedRnd;
  }
}

function _introSig(sc) {
  const ic = sc?.introConfig;
  if (!ic) return '';
  return `${ic.style}:${ic.showTitle ? 1 : 0}:${ic.title}:${ic.subtitle}:${ic.dur}`;
}

function _fxSig(sc) {
  if (typeof fxEnabled !== 'function') return '';
  const st = typeof fxStyle === 'function' ? fxStyle(sc) : (fxEnabled('clay', sc) ? 'clay' : 'hand-drawn');
  return `${st}:${fxEnabled('lighting', sc) ? 1 : 0}:${fxEnabled('shadows', sc) ? 1 : 0}:${fxEnabled('motion', sc) ? 1 : 0}`;
}

function _prepareBuffers(sc, t, sh, prevSh) {
  const fps = sc?.fps || 24;
  const prevT = Math.max(prevSh.t0, prevSh.end - 1 / fps);
  const bufA = _ensureTransBuf('A');
  const bufB = _ensureTransBuf('B');
  const keyA = `${sc.id}|${prevSh.index}|${prevT.toFixed(5)}|${_fxSig(sc)}|${_introSig(sc)}`;
  if (_transCacheKeyA !== keyA) {
    _renderShotToBuffer(bufA, prevT, prevSh);
    _transCacheKeyA = keyA;
  }
  _renderShotToBuffer(bufB, t, sh);
  return { bufA, bufB };
}

// Smooth luxurious storybook turn curve (blends cosine ease with smoothstep so mid-turn reads gracefully).
function _easePage(u) {
  const k = clamp(u);
  const cosE = 0.5 - 0.5 * Math.cos(k * Math.PI);
  const smE = k * k * (3 - 2 * k);
  return cosE * 0.65 + smE * 0.35;
}

// =====================================================================================
// MODE 1: 'storybook' — REAL OPEN HARDCOVER STORYBOOK SPREAD (CENTER-SPINE 3D TURN)
// =====================================================================================

function _drawBookBackdrop(bx, by, bw, bh, bookK, pageRatio, cfg) {
  if (bookK <= 0.002) return;
  const cx = bx + bw * 0.5;
  const padX = lerp(0, 26, bookK);
  const padY = lerp(0, 18, bookK);
  const coverX = bx - padX, coverY = by - padY, coverW = bw + padX * 2, coverH = bh + padY * 2;
  const r = 12 * bookK;

  // 1. Cozy warm dark walnut reading-table background with soft reading-lamp glow
  const bg = radGrad(W * 0.5, H * 0.45, H * 0.15, W * 0.72, [
    [0, mixCol(cfg.deskColor, '#432833', 0.35)],
    [1, mixCol(cfg.deskColor, '#10090D', 0.65)],
  ]);
  X.fillStyle = bg;
  X.fillRect(0, 0, W, H);

  // 2. Soft ambient shadow of the open hardcover resting on the table
  X.save();
  X.globalAlpha = 0.58 * bookK;
  X.shadowColor = 'rgba(8, 3, 6, 0.85)';
  X.shadowBlur = 34 * bookK;
  X.shadowOffsetY = 14 * bookK;
  X.fillStyle = cfg.coverDark;
  _roundRectPath(X, coverX, coverY, coverW, coverH, r);
  X.fill();
  X.restore();

  // 3. Clothbound hardcover boards with subtle center leather spine hump
  X.save();
  const coverGrad = linGrad(coverX, coverY, coverX + coverW, coverY, [
    [0, cfg.coverDark],
    [0.08, cfg.coverColor],
    [0.47, cfg.coverColor],
    [0.5, cfg.coverDark],
    [0.53, cfg.coverColor],
    [0.92, cfg.coverColor],
    [1, cfg.coverDark],
  ]);
  X.fillStyle = coverGrad;
  _roundRectPath(X, coverX, coverY, coverW, coverH, r);
  X.fill();

  // Antique gold-foil cover hairline & corner brackets
  X.strokeStyle = rgba(cfg.goldTrim, 0.62 * bookK);
  X.lineWidth = Math.max(1.2, 2.2 * bookK);
  _roundRectPath(X, coverX + 5 * bookK, coverY + 5 * bookK, coverW - 10 * bookK, coverH - 10 * bookK, Math.max(4, r - 3));
  X.stroke();

  // Subtle rounded spine caps top & bottom
  const capW = 36 * bookK, capH = 7 * bookK;
  X.fillStyle = cfg.coverDark;
  X.fillRect(cx - capW * 0.5, coverY - 1, capW, capH);
  X.fillRect(cx - capW * 0.5, coverY + coverH - capH + 1, capW, capH);
  X.strokeStyle = rgba(cfg.goldTrim, 0.5 * bookK);
  X.lineWidth = 1.6 * bookK;
  X.beginPath();
  X.moveTo(cx - capW * 0.36, coverY + 2 * bookK); X.lineTo(cx + capW * 0.36, coverY + 2 * bookK);
  X.moveTo(cx - capW * 0.36, coverY + coverH - 2 * bookK); X.lineTo(cx + capW * 0.36, coverY + coverH - 2 * bookK);
  X.stroke();

  // 4. Fanned cream watercolor paper stacks on both left and right fore-edges
  // Left stack grows thicker as the story advances; right stack thins!
  const leftSheets = Math.round(lerp(3, 7, clamp(pageRatio)));
  const rightSheets = Math.round(lerp(7, 3, clamp(pageRatio)));
  const maxStackW = 15 * bookK;
  const drawStack = (side, count) => {
    const stackW = maxStackW * (0.45 + 0.55 * (count / 7));
    for (let i = count; i >= 1; i--) {
      const f = i / count;
      const off = f * stackW;
      const yInset = f * 4.5 * bookK;
      const shade = mixCol('#F7EEDB', '#CBB89A', f * 0.72);
      X.fillStyle = shade;
      if (side === 'left') {
        X.fillRect(bx - off, by + yInset, off + 2, bh - yInset * 2);
        X.strokeStyle = 'rgba(72, 46, 42, 0.24)';
        X.lineWidth = 0.9;
        X.beginPath(); X.moveTo(bx - off, by + yInset); X.lineTo(bx - off, by + bh - yInset); X.stroke();
      } else {
        X.fillRect(bx + bw - 2, by + yInset, off + 2, bh - yInset * 2);
        X.strokeStyle = 'rgba(72, 46, 42, 0.24)';
        X.lineWidth = 0.9;
        X.beginPath(); X.moveTo(bx + bw + off, by + yInset); X.lineTo(bx + bw + off, by + bh - yInset); X.stroke();
      }
    }
  };
  drawStack('left', leftSheets);
  drawStack('right', rightSheets);
  X.restore();
}

function _roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w * 0.5, h * 0.5));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

// Subtle realistic center-spine binding crease shadow & paper crest highlight across the open spread.
function _drawSpineGutter(bx, by, bw, bh, alpha) {
  if (alpha <= 0.005) return;
  const sx = bx + bw * 0.5;
  const gutterW = bw * 0.052;
  X.save();
  // Left gutter curve dipping into spine
  const gL = linGrad(sx - gutterW, 0, sx, 0, [
    [0, 'rgba(38, 18, 28, 0)'],
    [0.52, `rgba(38, 18, 28, ${(0.07 * alpha).toFixed(3)})`],
    [0.86, `rgba(34, 15, 24, ${(0.22 * alpha).toFixed(3)})`],
    [1, `rgba(24, 10, 18, ${(0.40 * alpha).toFixed(3)})`],
  ]);
  X.fillStyle = gL;
  X.fillRect(sx - gutterW, by, gutterW, bh);

  // Right gutter curve rising out of spine
  const gR = linGrad(sx, 0, sx + gutterW, 0, [
    [0, `rgba(24, 10, 18, ${(0.34 * alpha).toFixed(3)})`],
    [0.16, `rgba(34, 15, 24, ${(0.18 * alpha).toFixed(3)})`],
    [0.50, `rgba(38, 18, 28, ${(0.055 * alpha).toFixed(3)})`],
    [1, 'rgba(38, 18, 28, 0)'],
  ]);
  X.fillStyle = gR;
  X.fillRect(sx, by, gutterW, bh);

  // Delicate warm light crest on the gently bowed right/left paper near spine
  const crestW = bw * 0.036;
  const cL = linGrad(sx - gutterW - crestW, 0, sx - gutterW * 0.55, 0, [
    [0, 'rgba(255, 248, 232, 0)'],
    [0.5, `rgba(255, 248, 232, ${(0.075 * alpha).toFixed(3)})`],
    [1, 'rgba(255, 248, 232, 0)'],
  ]);
  X.fillStyle = cL;
  X.fillRect(sx - gutterW - crestW, by, crestW + gutterW * 0.45, bh);

  // Crisp 1.5px dark binding crease line right down the center
  X.strokeStyle = `rgba(22, 9, 16, ${(0.46 * alpha).toFixed(3)})`;
  X.lineWidth = 1.5;
  X.beginPath();
  X.moveTo(sx, by);
  X.lineTo(sx, by + bh);
  X.stroke();
  X.restore();
}

function _renderStorybookFlip(bufA, bufB, p, cfg, pageRatio) {
  const rtl = cfg.direction === 'rtl';
  // Gently ease back to show the open hardcover edges & stacked pages, then glide seamlessly back to 100% full-bleed.
  const bookK = cfg.bookFrame === 'always'
    ? 1
    : cfg.bookFrame === 'none'
      ? 0
      : ease(seg(p, 0.0, 0.22)) * (1 - ease(seg(p, 0.78, 1.0)));

  const scale = lerp(1, 0.892, bookK);
  const bw = W * scale, bh = H * scale;
  const bx = (W - bw) * 0.5;
  const by = (H - bh) * 0.5 + 8 * bookK;
  const sx = bx + bw * 0.5;
  const hw = bw * 0.5;

  // 1. Reading table + clothbound hardcover + fanned cream page stacks
  _drawBookBackdrop(bx, by, bw, bh, bookK, pageRatio, cfg);

  // 2. Static open spread underneath the turning leaf:
  //    LTR (right -> left): Left static = A left half; Right static = B right half.
  //    RTL (left -> right): Left static = B left half; Right static = A right half.
  const staticLeft = rtl ? bufB : bufA;
  const staticRight = rtl ? bufA : bufB;
  X.drawImage(staticLeft, 0, 0, W * 0.5, H, bx, by, hw + 0.5, bh);
  X.drawImage(staticRight, W * 0.5, 0, W * 0.5, H, sx - 0.5, by, hw + 0.5, bh);

  // Turn progress u (slightly cushioned at ends when bookFrame === 'turn' so anticipate & settle feel tactile)
  const u = cfg.bookFrame === 'turn' ? _easePage(seg(p, 0.04, 0.96)) : _easePage(p);
  const sinU = Math.sin(u * Math.PI);
  const gutterAlpha = cfg.bookFrame === 'always' ? 0.92 : clamp(bookK * 0.95 + sinU * 0.65);

  // Spine crease on the static spread
  _drawSpineGutter(bx, by, bw, bh, gutterAlpha);

  // 3. Build flexible 3D turning leaf mesh (N = 32 equal arc-length strips conserving exact paper width!)
  const N = 32;
  const ds = hw / N;
  const dirSign = rtl ? -1 : 1; // +1 starts on right (+hw) -> moves to left (-hw)
  // Flexible paper physics:
  //   First half (u < 0.5): thumb lifts the outer edge slightly ahead of the spine (concave peel)
  //   Second half (u > 0.5): air cushion holds the outer edge slightly behind as the spine settles (domed float)
  const flexLead = Math.sin(u * Math.PI) * Math.cos(u * Math.PI) * 0.42;
  const archBow = Math.sin(u * Math.PI) * 0.11;
  const baseTheta = u * Math.PI;
  const camD = bw * 3.55;

  const vx = new Float64Array(N + 1);
  const vz = new Float64Array(N + 1);
  const vpx = new Float64Array(N + 1);
  const vTop = new Float64Array(N + 1);
  const vBot = new Float64Array(N + 1);
  const vPhi = new Float64Array(N);

  vx[0] = 0; vz[0] = 0;
  for (let i = 0; i < N; i++) {
    const s = (i + 0.5) / N;
    const phi = clamp(baseTheta + flexLead * (s * s) - archBow * Math.sin(s * Math.PI) * Math.cos(baseTheta), 0.0001, Math.PI - 0.0001);
    vPhi[i] = phi;
    vx[i + 1] = vx[i] + Math.cos(phi) * ds * dirSign;
    vz[i + 1] = vz[i] + Math.sin(phi) * ds;
  }

  // Project 3D curve (x, z) to screen trapezoids with gentle overhead reading perspective
  const cy = by + bh * 0.5;
  const halfH = bh * 0.5;
  // Subtle natural diagonal thumb-lift twist: bottom edge lifts a touch ahead of top edge during mid-turn
  const cornerSkew = Math.sin(u * Math.PI) * 0.016 * bh;
  for (let k = 0; k <= N; k++) {
    const z = vz[k];
    const persp = camD / Math.max(camD * 0.45, camD - z);
    const s = k / N;
    vpx[k] = sx + vx[k] * persp;
    const liftY = -z * 0.032; // slight downward reading vantage point (keeps arch comfortably inside frame!)
    const twist = cornerSkew * s * Math.cos(baseTheta);
    vTop[k] = cy - halfH * persp + liftY + twist * 0.45;
    vBot[k] = cy + halfH * persp + liftY - twist * 0.55;
  }

  // 4. Dynamic soft cast shadow thrown by the turning leaf onto the flat pages underneath
  if (sinU > 0.01) {
    const tipX = vpx[N];
    const spreadSpan = Math.max(24, Math.abs(tipX - sx));
    const shadowAlpha = clamp(sinU * 0.44, 0, 0.44);
    X.save();
    X.beginPath();
    X.rect(bx, by, bw, bh);
    X.clip();

    // Shadow under the lifting side (falls from the leaf edge across the revealed page)
    const onRight = tipX >= sx;
    if (onRight) {
      const shW = Math.min(hw, spreadSpan * 0.45 + 135 * sinU);
      const xStart = clamp(tipX - 24, sx, bx + bw);
      const xEnd = Math.min(bx + bw, xStart + shW);
      if (xEnd > xStart + 1) {
        const sg = linGrad(xStart, 0, xEnd, 0, [
          [0, `rgba(26, 12, 20, ${(shadowAlpha * 0.92).toFixed(3)})`],
          [0.35, `rgba(32, 16, 24, ${(shadowAlpha * 0.42).toFixed(3)})`],
          [1, 'rgba(32, 16, 24, 0)'],
        ]);
        X.fillStyle = sg;
        X.fillRect(xStart, by, xEnd - xStart, bh);
      }
      // Subtle spine occlusion on the covered side
      const innerW = Math.min(hw, 95 * sinU);
      const ig = linGrad(sx, 0, sx + innerW, 0, [
        [0, `rgba(24, 10, 18, ${(shadowAlpha * 0.65).toFixed(3)})`],
        [1, 'rgba(24, 10, 18, 0)'],
      ]);
      X.fillStyle = ig;
      X.fillRect(sx, by, innerW, bh);
    } else {
      const shW = Math.min(hw, spreadSpan * 0.45 + 135 * sinU);
      const xEnd = clamp(tipX + 24, bx, sx);
      const xStart = Math.max(bx, xEnd - shW);
      if (xEnd > xStart + 1) {
        const sg = linGrad(xEnd, 0, xStart, 0, [
          [0, `rgba(26, 12, 20, ${(shadowAlpha * 0.92).toFixed(3)})`],
          [0.35, `rgba(32, 16, 24, ${(shadowAlpha * 0.42).toFixed(3)})`],
          [1, 'rgba(32, 16, 24, 0)'],
        ]);
        X.fillStyle = sg;
        X.fillRect(xStart, by, xEnd - xStart, bh);
      }
      const innerW = Math.min(hw, 95 * sinU);
      const ig = linGrad(sx, 0, sx - innerW, 0, [
        [0, `rgba(24, 10, 18, ${(shadowAlpha * 0.65).toFixed(3)})`],
        [1, 'rgba(24, 10, 18, 0)'],
      ]);
      X.fillStyle = ig;
      X.fillRect(sx - innerW, by, innerW, bh);
    }
    X.restore();
  }

  // 5. Render turning leaf strips sorted back-to-front by z_mid for exact self-occlusion
  const order = [];
  for (let i = 0; i < N; i++) order.push(i);
  order.sort((a, b) => (vz[a] + vz[a + 1]) - (vz[b] + vz[b + 1]));

  const srcHalfW = W * 0.5;
  const lightX = -0.34, lightZ = 0.94; // warm overhead-left reading lamp

  for (let m = 0; m < N; m++) {
    const i = order[m];
    const x0 = vpx[i], x1 = vpx[i + 1];
    const dx = x1 - x0;
    if (Math.abs(dx) < 0.08) continue;

    const t0 = vTop[i], b0 = vBot[i], t1 = vTop[i + 1], b1 = vBot[i + 1];
    const isFront = rtl ? (dx < 0) : (dx > 0);
    const s0 = i / N, s1 = (i + 1) / N;

    // Select source canvas and exact horizontal slice with zero mirroring!
    let srcCanvas, srcX, srcW, leftX, rightX, ltY, lbY, rtY, rbY;
    if (!rtl) {
      if (isFront) {
        // Front of leaf = Right half of Outgoing Shot A (s=0 at spine W/2 -> s=1 at right edge W)
        srcCanvas = bufA;
        srcX = srcHalfW + s0 * srcHalfW;
        srcW = (s1 - s0) * srcHalfW;
        leftX = x0; rightX = x1; ltY = t0; lbY = b0; rtY = t1; rbY = b1;
      } else {
        // Back of leaf = Left half of Incoming Shot B (s=1 at left edge 0 -> s=0 at spine W/2)
        srcCanvas = bufB;
        srcX = srcHalfW * (1 - s1);
        srcW = (s1 - s0) * srcHalfW;
        leftX = x1; rightX = x0; ltY = t1; lbY = b1; rtY = t0; rbY = b0;
      }
    } else {
      if (isFront) {
        // Front of RTL leaf = Left half of Outgoing Shot A (s=0 at spine W/2 -> s=1 at left edge 0)
        srcCanvas = bufA;
        srcX = srcHalfW * (1 - s1);
        srcW = (s1 - s0) * srcHalfW;
        leftX = x1; rightX = x0; ltY = t1; lbY = b1; rtY = t0; rbY = b0;
      } else {
        // Back of RTL leaf = Right half of Incoming Shot B (s=0 at spine W/2 -> s=1 at right edge W)
        srcCanvas = bufB;
        srcX = srcHalfW + s0 * srcHalfW;
        srcW = (s1 - s0) * srcHalfW;
        leftX = x0; rightX = x1; ltY = t0; lbY = b0; rtY = t1; rbY = b1;
      }
    }

    const w = rightX - leftX;
    if (w < 0.08) continue;
    const pad = 0.65; // tiny sub-pixel kiss eliminates hairline seams between strips
    const hL = lbY - ltY;
    const hR = rbY - rtY;
    const hAvg = (hL + hR) * 0.5;
    if (hAvg <= 1) continue;

    X.save();
    // Clip to exact trapezoid quad for razor-sharp top & bottom curved paper silhouettes
    X.beginPath();
    X.moveTo(leftX - pad * 0.5, ltY);
    X.lineTo(rightX + pad, rtY);
    X.lineTo(rightX + pad, rbY);
    X.lineTo(leftX - pad * 0.5, lbY);
    X.closePath();
    X.clip();

    // Affine transform centered vertically so every strip covers 100% of its trapezoid with zero seams
    const cyL = (ltY + lbY) * 0.5;
    const cyR = (rtY + rbY) * 0.5;
    const slopeC = (cyR - cyL) / w;
    const maxH = Math.max(hL, hR) + 1;
    const scaleY = maxH / H;
    X.transform(1, slopeC, 0, scaleY, leftX - pad * 0.5, cyL - maxH * 0.5);
    X.drawImage(srcCanvas, srcX, 0, srcW, H, 0, 0, w + pad * 1.5, H);

    // Realistic cylindrical paper shading (Lambertian warm shadow + sunlit paper sheen)
    const phi = vPhi[i];
    let nx = -Math.sin(phi) * dirSign;
    let nz = Math.cos(phi);
    if (!isFront) { nx = -nx; nz = -nz; }
    const ndotl = clamp(nx * lightX + nz * lightZ, -1, 1);

    // Extra binding-gutter dip on strips right next to the spine (s < 0.14)
    const spineDip = Math.max(0, 1 - ((s0 + s1) * 0.5) / 0.14) * 0.24 * gutterAlpha;
    if (ndotl < 0.86 || spineDip > 0.005) {
      const shadeA = clamp((Math.max(0, 0.86 - ndotl) * 0.44 + spineDip) * (0.25 + 0.75 * sinU), 0, 0.58);
      if (shadeA > 0.004) {
        X.fillStyle = `rgba(38, 18, 28, ${shadeA.toFixed(3)})`;
        X.fillRect(0, 0, w + pad * 1.5, H);
      }
    }
    if (ndotl > 0.86 && sinU > 0.02) {
      const specA = clamp((ndotl - 0.86) * 1.45 * sinU, 0, 0.22);
      if (specA > 0.004) {
        X.fillStyle = `rgba(255, 248, 230, ${specA.toFixed(3)})`;
        X.fillRect(0, 0, w + pad * 1.5, H);
      }
    }
    X.restore();
  }

  // 6. Crisp tactile paper thickness edge along the turning leaf's top, bottom, and fore-edge
  if (sinU > 0.015) {
    X.save();
    X.lineCap = 'round';
    X.lineJoin = 'round';
    // Warm ivory paper rim along the lifted top & bottom edges
    X.strokeStyle = `rgba(248, 238, 218, ${(0.72 * sinU).toFixed(3)})`;
    X.lineWidth = Math.max(1.2, 2.6 * sinU);
    X.beginPath();
    X.moveTo(vpx[0], vTop[0]);
    for (let k = 1; k <= N; k++) X.lineTo(vpx[k], vTop[k]);
    X.stroke();

    X.beginPath();
    X.moveTo(vpx[0], vBot[0]);
    for (let k = 1; k <= N; k++) X.lineTo(vpx[k], vBot[k]);
    X.stroke();

    // Thick cream fore-edge (outer turning edge of the sheet)
    X.strokeStyle = `rgba(246, 235, 212, ${(0.88 * sinU).toFixed(3)})`;
    X.lineWidth = Math.max(1.6, 3.6 * sinU);
    X.beginPath();
    X.moveTo(vpx[N], vTop[N]);
    X.lineTo(vpx[N], vBot[N]);
    X.stroke();

    // Hairline dark ink definition just outside the cream edge for storybook crispness
    X.strokeStyle = `rgba(62, 32, 42, ${(0.34 * sinU).toFixed(3)})`;
    X.lineWidth = 1.2;
    X.beginPath();
    X.moveTo(vpx[N] + (vpx[N] >= sx ? 2 : -2), vTop[N]);
    X.lineTo(vpx[N] + (vpx[N] >= sx ? 2 : -2), vBot[N]);
    X.stroke();
    X.restore();
  }
}

// =====================================================================================
// MODE 2: 'page-curl' — DIAGONAL CORNER PAGE PEEL WITH PARCHMENT BACK & BLEED-THROUGH
// =====================================================================================

function _renderPageCurl(bufA, bufB, p, cfg) {
  const rtl = cfg.direction === 'rtl';
  const u = _easePage(p);
  const sinU = Math.sin(u * Math.PI);

  // If RTL, mirror horizontally around W/2 so the bottom-left corner peels up-right!
  X.save();
  if (rtl) {
    X.translate(W, 0);
    X.scale(-1, 1);
  }

  // Fold line normal n = (cos a, sin a) pointing toward bottom-right (peeled region).
  // Starts angled ~27 deg (thumb lifting bottom-right corner), straightens to ~6 deg near spine.
  const ang = lerp(0.47, 0.09, ease(u));
  const nx = Math.cos(ang), ny = Math.sin(ang);

  // Compute projection range of page rectangle [0, W] x [0, H] onto normal n:
  // At u = 0, fold touches bottom-right corner (dMax = W*nx + H*ny).
  // At u = 1, fold moves past 0 far enough that the entire reflected sheet exits x < 0!
  const dMax = W * nx + H * ny;
  const dMin = -dMax * 0.36;
  const dFold = lerp(dMax + 2, dMin, u);
  const px = nx * dFold, py = ny * dFold;
  const BIG = Math.hypot(W, H) * 2.2;

  // Helper to draw a buffer un-mirrored if RTL is active
  const drawBuf = (buf) => {
    if (!rtl) { X.drawImage(buf, 0, 0); return; }
    X.save();
    X.translate(W, 0);
    X.scale(-1, 1);
    X.drawImage(buf, 0, 0);
    X.restore();
  };

  // 1. Incoming Shot B revealed full-frame underneath
  drawBuf(bufB);

  // Cast soft shadow from the curling page onto Incoming Shot B (on the +n side of fold line)
  if (sinU > 0.005) {
    const shW = lerp(36, 190, sinU);
    X.save();
    X.translate(px, py);
    X.rotate(ang);
    const sg = linGrad(0, 0, shW, 0, [
      [0, `rgba(26, 12, 20, ${(0.44 * sinU).toFixed(3)})`],
      [0.24, `rgba(34, 16, 24, ${(0.24 * sinU).toFixed(3)})`],
      [0.62, `rgba(40, 20, 28, ${(0.08 * sinU).toFixed(3)})`],
      [1, 'rgba(40, 20, 28, 0)'],
    ]);
    X.fillStyle = sg;
    X.fillRect(0, -BIG, shW, BIG * 2);
    X.restore();
  }

  // 2. Remaining flat Outgoing Shot A clipped to the -n (top-left) side of the fold line
  X.save();
  X.translate(px, py);
  X.rotate(ang);
  X.beginPath();
  X.rect(-BIG, -BIG, BIG, BIG * 2);
  X.clip();
  X.rotate(-ang);
  X.translate(-px, -py);

  drawBuf(bufA);

  // Subtle concave curl highlight & valley right before the fold ridge on Shot A
  if (sinU > 0.01) {
    X.save();
    X.translate(px, py);
    X.rotate(ang);
    const ridgeW = lerp(34, 92, sinU);
    const rg = linGrad(-ridgeW, 0, 0, 0, [
      [0, 'rgba(34, 16, 24, 0)'],
      [0.45, `rgba(34, 16, 24, ${(0.14 * sinU).toFixed(3)})`],
      [0.82, `rgba(255, 248, 232, ${(0.18 * sinU).toFixed(3)})`],
      [1, `rgba(42, 20, 30, ${(0.28 * sinU).toFixed(3)})`],
    ]);
    X.fillStyle = rg;
    X.fillRect(-ridgeW, -BIG, ridgeW, BIG * 2);
    X.restore();
  }

  // Soft shadow cast by the folded-over flap onto the flat Outgoing Shot A page
  // (Layer 3 immediately covers the exact same reflected rect with opaque parchment, leaving only the outer shadow.)
  if (sinU > 0.01) {
    X.save();
    X.translate(px, py);
    X.rotate(ang);
    X.scale(-1, 1);
    X.rotate(-ang);
    X.translate(-px, -py);
    X.shadowColor = `rgba(26, 12, 20, ${(0.36 * sinU).toFixed(3)})`;
    X.shadowBlur = 44 * sinU;
    X.shadowOffsetX = -18 * sinU * (rtl ? -1 : 1);
    X.shadowOffsetY = 14 * sinU;
    X.fillStyle = '#2A141E';
    X.fillRect(0, 0, W, H);
    X.restore();
  }
  X.restore();

  // 3. Curled-Back Page Flap (reflected across the fold line L, clipped cleanly to the -n side of L)
  X.save();
  // First clip to the -n side of the fold line so only the peeled portion renders
  X.translate(px, py);
  X.rotate(ang);
  X.beginPath();
  X.rect(-BIG, -BIG, BIG, BIG * 2);
  X.clip();

  // Reflect across fold line (x -> -x in fold-aligned space)
  X.scale(-1, 1);
  X.rotate(-ang);
  X.translate(-px, -py);

  // Clip to the original page rectangle [0, W] x [0, H] (intersected with -n half-plane = exact peeled polygon!)
  X.beginPath();
  X.rect(0, 0, W, H);
  X.clip();

  // Warm cold-press watercolor paper back
  const pat = _getPaperBackPattern(X);
  X.fillStyle = pat || cfg.paperBack;
  X.fillRect(0, 0, W, H);

  // Subtle warm paper tint overlay to harmonize with cfg.paperBack
  X.fillStyle = rgba(cfg.paperBack, 0.32);
  X.fillRect(0, 0, W, H);

  // Translucent mirrored artwork bleed-through (like real sunlight shining through thick storybook paper!)
  if (cfg.bleedAlpha > 0.005) {
    X.save();
    X.globalAlpha = cfg.bleedAlpha;
    drawBuf(bufA);
    X.restore();
  }

  // Realistic 3D cylindrical lighting gradient across the curled flap back
  X.save();
  X.translate(px, py);
  X.rotate(ang);
  const curlSpan = lerp(90, 340, sinU);
  const cg = linGrad(0, 0, curlSpan, 0, [
    [0, `rgba(68, 40, 38, ${(0.28 * sinU).toFixed(3)})`],
    [0.14, `rgba(255, 250, 238, ${(0.56 * sinU).toFixed(3)})`],
    [0.36, `rgba(255, 246, 228, ${(0.22 * sinU).toFixed(3)})`],
    [0.72, `rgba(118, 84, 68, ${(0.12 * sinU).toFixed(3)})`],
    [1, `rgba(88, 56, 48, ${(0.22 * sinU).toFixed(3)})`],
  ]);
  X.fillStyle = cg;
  X.fillRect(0, -BIG, BIG, BIG * 2);
  X.restore();

  // Crisp ivory deckle paper border along the outer peeled edges
  X.strokeStyle = `rgba(255, 252, 244, ${(0.82 * sinU).toFixed(3)})`;
  X.lineWidth = 4;
  X.strokeRect(1.5, 1.5, W - 3, H - 3);
  X.strokeStyle = `rgba(75, 43, 58, ${(0.28 * sinU).toFixed(3)})`;
  X.lineWidth = 1.4;
  X.strokeRect(0.7, 0.7, W - 1.4, H - 1.4);
  X.restore();

  // Subtle left book-binding gutter shadow anchoring the turning page to the spine
  if (sinU > 0.01) {
    const gut = linGrad(0, 0, 58, 0, [
      [0, `rgba(34, 16, 24, ${(0.28 * sinU).toFixed(3)})`],
      [0.45, `rgba(34, 16, 24, ${(0.09 * sinU).toFixed(3)})`],
      [1, 'rgba(34, 16, 24, 0)'],
    ]);
    X.fillStyle = gut;
    X.fillRect(0, 0, 58, H);
  }

  X.restore();
}

// =====================================================================================
// MODE 3: 'comic' — COMIC BOOK PAGE ZOOM-OUT -> PAN ACROSS PANELS -> ZOOM-IN
// =====================================================================================

function _getComicHalftonePattern(ctx) {
  if (!_comicHalftoneTile) {
    const sz = 28;
    const cv = document.createElement('canvas');
    cv.width = sz; cv.height = sz;
    const c = cv.getContext('2d');
    c.fillStyle = 'rgba(130, 96, 78, 0.095)';
    for (const [x, y] of [[7, 7], [21, 21]]) {
      c.beginPath(); c.arc(x, y, 2.4, 0, TAU); c.fill();
    }
    c.fillStyle = 'rgba(130, 96, 78, 0.05)';
    for (const [x, y] of [[21, 7], [7, 21]]) {
      c.beginPath(); c.arc(x, y, 1.5, 0, TAU); c.fill();
    }
    _comicHalftoneTile = cv;
  }
  return ctx.createPattern(_comicHalftoneTile, 'repeat');
}

// Deterministic cached 960x540 thumbnail of any neighbor shot on the same comic page.
function _getComicPanelThumb(sc, shotIdx, isPast) {
  if (!sc || shotIdx < 0 || shotIdx >= sc.shots.length) return null;
  const entry = sc.shots[shotIdx];
  const t0 = entry[0];
  const tEnd = shotIdx + 1 < sc.shots.length ? sc.shots[shotIdx + 1][0] : sc.duration;
  const fps = sc.fps || 24;
  const sampleT = isPast
    ? Math.max(t0, tEnd - 1 / fps)
    : Math.min(Math.max(t0, tEnd - 1 / fps), t0 + Math.min(0.28, (tEnd - t0) * 0.12));
  const key = `${sc.id}|${shotIdx}|${sampleT.toFixed(4)}|${_fxSig(sc)}|${_introSig(sc)}`;
  let cv = _COMIC_THUMBS.get(key);
  if (cv) {
    _COMIC_THUMBS.delete(key); _COMIC_THUMBS.set(key, cv);
    return cv;
  }
  const tw = 960, th = 540;
  if (_COMIC_THUMBS.size >= _COMIC_THUMB_MAX) {
    const oldestKey = _COMIC_THUMBS.keys().next().value;
    cv = _COMIC_THUMBS.get(oldestKey);
    _COMIC_THUMBS.delete(oldestKey);
    if (cv.width !== tw || cv.height !== th) { cv.width = tw; cv.height = th; }
  } else {
    cv = document.createElement('canvas');
    cv.width = tw; cv.height = th;
  }
  const scratch = _ensureTransBuf('S');
  _renderShotToBuffer(scratch, sampleT, { index: shotIdx, t0, end: tEnd, fn: entry[1] });
  const tc = cv.getContext('2d');
  tc.setTransform(1, 0, 0, 1, 0, 0);
  tc.clearRect(0, 0, tw, th);
  tc.drawImage(scratch, 0, 0, W, H, 0, 0, tw, th);
  _COMIC_THUMBS.set(key, cv);
  return cv;
}

// Decorative classic comic colophon box for any trailing empty panel slot on the final page.
function _drawComicFillerPanel(px, py, pw, ph, cfg, title) {
  X.save();
  X.beginPath();
  X.rect(px, py, pw, ph);
  X.clip();

  // Warm comic sunburst radial backdrop
  const bg = radGrad(px + pw * 0.5, py + ph * 0.5, 40, pw * 0.72, [
    [0, '#FFF6DA'],
    [0.55, '#F5DFA9'],
    [1, '#E2B86B'],
  ]);
  X.fillStyle = bg;
  X.fillRect(px, py, pw, ph);

  // Subtle retro comic sunburst rays
  const cx = px + pw * 0.5, cy = py + ph * 0.5, rad = Math.hypot(pw, ph) * 0.65;
  X.fillStyle = 'rgba(255, 250, 232, 0.34)';
  for (let i = 0; i < 16; i++) {
    const a0 = (i / 16) * TAU, a1 = ((i + 0.45) / 16) * TAU;
    X.beginPath();
    X.moveTo(cx, cy);
    X.lineTo(cx + Math.cos(a0) * rad, cy + Math.sin(a0) * rad);
    X.lineTo(cx + Math.cos(a1) * rad, cy + Math.sin(a1) * rad);
    X.closePath();
    X.fill();
  }

  // Halftone dot tint
  const ht = _getComicHalftonePattern(X);
  if (ht) { X.fillStyle = ht; X.fillRect(px, py, pw, ph); }

  // Hand-inked comic emblem ribbon
  X.fillStyle = cfg.comicPaper;
  X.strokeStyle = cfg.comicInk;
  X.lineWidth = 10;
  _roundRectPath(X, cx - 560, cy - 185, 1120, 370, 26);
  X.fill(); X.stroke();

  // Flanking comic accent stars
  for (const sx of [cx - 430, cx + 430]) {
    const pts = starPts(sx, cy - 42, 42, 0.46, 5);
    shape(pts, { fill: cfg.comicAccent, stroke: cfg.comicInk, lw: 6 });
  }

  X.textAlign = 'center';
  X.textBaseline = 'middle';
  X.fillStyle = cfg.comicInk;
  X.font = `700 84px ${FONT_SFX}`;
  X.fillText('SAFADI COMICS', cx, cy - 40);

  X.fillStyle = '#B94A3C';
  X.font = `700 46px ${FONT_TALK}`;
  let sub = title || 'THE END!';
  while (sub.length > 8 && X.measureText(sub).width > 1000) sub = sub.slice(0, -2).trimEnd() + '…';
  X.fillText(sub, cx, cy + 66);
  X.restore();
}

function _renderComicTransition(sc, t, sh, prevSh, bufA, bufB, p, cfg) {
  const rtl = cfg.direction === 'rtl';
  const cols = cfg.comicCols || 2;
  const rows = cfg.comicRows || 2;
  const perPage = cols * rows;

  // World geometry: 1 comic panel === W x H (1920 x 1080) so zoom = 1.0 is pixel-exact full-bleed!
  const PW = W, PH = H;
  const gridScale = clamp(Math.max(cols / 2, rows / 2), 0.9, 1.55);
  const GX = Math.round(115 * gridScale), GY = Math.round(115 * gridScale);
  const ML = Math.round(155 * gridScale), MR = Math.round(155 * gridScale);
  const MT = Math.round(225 * gridScale), MB = Math.round(155 * gridScale);
  const PAGE_W = ML + cols * PW + (cols - 1) * GX + MR;
  const PAGE_H = MT + rows * PH + (rows - 1) * GY + MB;
  const SPREAD_GAP = Math.round(140 * gridScale);

  const pageA = Math.floor(prevSh.index / perPage);
  const slotA = prevSh.index % perPage;
  const pageB = Math.floor(sh.index / perPage);
  const slotB = sh.index % perPage;
  const samePage = pageA === pageB;

  // Place pages in comic-world coordinates
  // When crossing a page boundary, place Page A and Page B side-by-side as an open 2-page comic spread!
  const pagesToDraw = [];
  if (samePage) {
    pagesToDraw.push({ pageIdx: pageA, x: 0, y: 0 });
  } else {
    const xA = rtl ? (PAGE_W + SPREAD_GAP) : 0;
    const xB = rtl ? 0 : (PAGE_W + SPREAD_GAP);
    pagesToDraw.push({ pageIdx: pageA, x: xA, y: 0 });
    pagesToDraw.push({ pageIdx: pageB, x: xB, y: 0 });
  }

  const panelRect = (pageOriginX, pageOriginY, slot) => {
    const rawCol = slot % cols;
    const col = rtl ? (cols - 1 - rawCol) : rawCol;
    const row = Math.floor(slot / cols);
    const x = pageOriginX + ML + col * (PW + GX);
    const y = pageOriginY + MT + row * (PH + GY);
    return { x, y, w: PW, h: PH, cx: x + PW * 0.5, cy: y + PH * 0.5 };
  };

  const pageOriginOf = (pageIdx) => {
    const found = pagesToDraw.find(pg => pg.pageIdx === pageIdx);
    return found ? { x: found.x, y: found.y } : { x: 0, y: 0 };
  };

  const origA = pageOriginOf(pageA);
  const origB = pageOriginOf(pageB);
  const rectA = panelRect(origA.x, origA.y, slotA);
  const rectB = panelRect(origB.x, origB.y, slotB);

  // Compute full-page / full-spread overview framing at mid-transition
  const fitPageZoom = Math.min((W * 0.91) / PAGE_W, (H * 0.89) / PAGE_H);
  let midX, midY, midZoom;
  if (samePage) {
    midX = origA.x + PAGE_W * 0.5;
    midY = origA.y + PAGE_H * 0.5;
    midZoom = fitPageZoom;
  } else {
    const spreadW = PAGE_W * 2 + SPREAD_GAP;
    midX = spreadW * 0.5;
    midY = PAGE_H * 0.5;
    // Frame the open two-page comic spread cleanly while keeping panels bold and legible
    midZoom = Math.max(Math.min((W * 0.92) / spreadW, (H * 0.88) / PAGE_H), fitPageZoom * 0.62);
  }

  // Smooth 3-stage cinema camera curve:
  //   0.00 -> 0.36 : zoom out smoothly from Panel A to reveal the big comic page
  //   0.32 -> 0.68 : linger on the comic page while gently gliding toward Panel B
  //   0.64 -> 1.00 : zoom smoothly into Panel B until 100% full-bleed (zero jump at p=0 & p=1!)
  const zOut = ease(seg(p, 0.0, 0.36));
  const zIn = ease(seg(p, 0.64, 1.0));
  const zoomK = zOut * (1 - zIn);
  const drift = ease(seg(p, 0.28, 0.72));

  // Logarithmic zoom gives constant perceptual speed between 1.0 and midZoom
  const camZoom = Math.exp(lerp(0, Math.log(midZoom), zoomK));
  const holdBias = samePage ? 0.10 : 0.16;
  const holdAx = lerp(midX, rectA.cx, holdBias), holdAy = lerp(midY, rectA.cy, holdBias);
  const holdBx = lerp(midX, rectB.cx, holdBias), holdBy = lerp(midY, rectB.cy, holdBias);
  const holdX = lerp(holdAx, holdBx, drift), holdY = lerp(holdAy, holdBy, drift);
  const fromAx = lerp(rectA.cx, holdX, zOut), fromAy = lerp(rectA.cy, holdY, zOut);
  const camX = lerp(fromAx, rectB.cx, zIn), camY = lerp(fromAy, rectB.cy, zIn);

  // Subtle dynamic comic tilt peaking softly during the overview glide (0 at p=0 & p=1)
  const dirTilt = rectB.cx >= rectA.cx ? -1 : 1;
  const camRot = Math.sin(p * Math.PI) * zoomK * 0.014 * dirTilt;

  // 1. Warm studio drawing-desk background behind the comic page(s)
  if (zoomK > 0.002) {
    const deskBg = radGrad(W * 0.5, H * 0.46, H * 0.12, W * 0.75, [
      [0, mixCol(cfg.deskColor, '#3E2B38', 0.42)],
      [1, mixCol(cfg.deskColor, '#110B10', 0.72)],
    ]);
    X.fillStyle = deskBg;
    X.fillRect(0, 0, W, H);
  }

  // Enter Comic World camera space
  X.save();
  X.translate(W * 0.5, H * 0.5);
  if (Math.abs(camRot) > 1e-5) X.rotate(camRot);
  X.scale(camZoom, camZoom);
  X.translate(-camX, -camY);

  const htPat = _getComicHalftonePattern(X);
  const totalPages = Math.max(1, Math.ceil(sc.shots.length / perPage));
  const cleanTitle = (sc.introConfig?.title || sc.title || ASSETS.scene?.[sc.id]?.title || 'Safadi Comics').trim();
  const hdrFontPx = Math.round(66 * gridScale);
  const pillW = Math.round(310 * gridScale), pillH = Math.round(76 * gridScale);
  const maxHeaderW = PAGE_W - ML - MR - pillW - Math.round(60 * gridScale);
  X.font = `700 ${hdrFontPx}px ${FONT_SFX}`;
  let headerTitle = cleanTitle.toUpperCase();
  while (headerTitle.length > 8 && X.measureText(headerTitle).width > maxHeaderW) headerTitle = headerTitle.slice(0, -2).trimEnd() + '…';

  // 2. Paint each visible comic page (paper sheet, stacked edge, Ben-Day margin dots, header & panels)
  for (const pg of pagesToDraw) {
    const ox = pg.x, oy = pg.y;

    // Stacked comic book pages underneath + warm desk drop shadow
    X.save();
    X.shadowColor = 'rgba(8, 4, 10, 0.55)';
    X.shadowBlur = 75 * gridScale;
    X.shadowOffsetX = 18 * gridScale;
    X.shadowOffsetY = 28 * gridScale;
    X.fillStyle = mixCol(cfg.comicPaper, '#C7B69B', 0.45);
    X.fillRect(ox + 26 * gridScale, oy + 24 * gridScale, PAGE_W, PAGE_H);
    X.restore();

    // Second subtle fanned comic sheet under the top page
    X.fillStyle = mixCol(cfg.comicPaper, '#DECDB3', 0.55);
    X.fillRect(ox + 13 * gridScale, oy + 12 * gridScale, PAGE_W, PAGE_H);
    X.strokeStyle = rgba(cfg.comicInk, 0.32);
    X.lineWidth = 4 * gridScale;
    X.strokeRect(ox + 13 * gridScale, oy + 12 * gridScale, PAGE_W, PAGE_H);

    // Main creamy comic book page sheet
    X.fillStyle = cfg.comicPaper;
    X.fillRect(ox, oy, PAGE_W, PAGE_H);

    // Subtle vintage Ben-Day halftone dot wash across the paper margins
    if (htPat) {
      X.save();
      X.fillStyle = htPat;
      X.fillRect(ox, oy, PAGE_W, PAGE_H);
      X.restore();
    }

    // Crisp outer comic page paper edge
    X.strokeStyle = rgba(cfg.comicInk, 0.55);
    X.lineWidth = 6 * gridScale;
    X.strokeRect(ox, oy, PAGE_W, PAGE_H);

    // Comic Page Header Strip (Title + Issue/Page badge)
    const hdrY = oy + Math.round(112 * gridScale);
    X.save();
    X.fillStyle = cfg.comicInk;
    X.font = `700 ${hdrFontPx}px ${FONT_SFX}`;
    X.textAlign = 'left';
    X.textBaseline = 'middle';
    X.fillText(headerTitle, ox + ML, hdrY);

    // Golden comic page-number pill on the right of the header
    const pillTxt = `PAGE ${pg.pageIdx + 1} / ${totalPages}`;
    const pillX = ox + PAGE_W - MR - pillW, pillY = hdrY - pillH * 0.5 - 4 * gridScale;
    X.fillStyle = cfg.comicAccent;
    X.strokeStyle = cfg.comicInk;
    X.lineWidth = 8 * gridScale;
    _roundRectPath(X, pillX, pillY, pillW, pillH, 16 * gridScale);
    X.fill(); X.stroke();
    X.fillStyle = cfg.comicInk;
    X.font = `700 ${Math.round(44 * gridScale)}px ${FONT_TALK}`;
    X.textAlign = 'center';
    X.fillText(pillTxt, pillX + pillW * 0.5, hdrY - 2 * gridScale);

    // Thin decorative ink header rule
    X.strokeStyle = rgba(cfg.comicInk, 0.45);
    X.lineWidth = 5 * gridScale;
    X.beginPath();
    X.moveTo(ox + ML, oy + MT - 42 * gridScale);
    X.lineTo(ox + PAGE_W - MR, oy + MT - 42 * gridScale);
    X.stroke();
    X.restore();

    // 3. Draw every panel box on this comic page
    for (let s = 0; s < perPage; s++) {
      const shotIdx = pg.pageIdx * perPage + s;
      // Leave extra trailing empty slots beyond the single colophon panel as clean halftone paper
      if (shotIdx > sc.shots.length) continue;
      const r = panelRect(ox, oy, s);
      const isA = shotIdx === prevSh.index;
      const isB = shotIdx === sh.index;
      const isEmpty = shotIdx === sc.shots.length;

      // Subtle comic pop-lift on the target incoming panel as the camera locks onto it
      const focusB = isB ? ease(seg(p, 0.34, 0.66)) * zoomK : 0;
      const panelScale = 1 + focusB * 0.016;

      X.save();
      if (panelScale > 1.0001) {
        X.translate(r.cx, r.cy);
        X.scale(panelScale, panelScale);
        X.translate(-r.cx, -r.cy);
      }

      // Crisp comic gutter offset shadow behind each panel box
      if (zoomK > 0.005) {
        X.fillStyle = isB && focusB > 0.05
          ? rgba(cfg.comicInk, 0.34 * zoomK)
          : rgba(cfg.comicInk, 0.22 * zoomK);
        const shOff = (14 + focusB * 12) * gridScale;
        X.fillRect(r.x + shOff, r.y + shOff, r.w, r.h);
      }

      // Subtle warm golden focus aura around the incoming panel while on the big page
      if (isB && focusB > 0.02) {
        X.save();
        X.strokeStyle = rgba(cfg.comicAccent, 0.85 * focusB);
        const glowW = 28 * gridScale;
        X.lineWidth = glowW;
        X.strokeRect(r.x - glowW * 0.56, r.y - glowW * 0.56, r.w + glowW * 1.12, r.h + glowW * 1.12);
        X.restore();
      }

      // Panel Artwork
      if (isA) {
        X.drawImage(bufA, 0, 0, W, H, r.x, r.y, r.w, r.h);
      } else if (isB) {
        X.drawImage(bufB, 0, 0, W, H, r.x, r.y, r.w, r.h);
      } else if (!isEmpty) {
        const thumb = _getComicPanelThumb(sc, shotIdx, shotIdx < prevSh.index);
        if (thumb) X.drawImage(thumb, 0, 0, thumb.width, thumb.height, r.x, r.y, r.w, r.h);
      } else {
        _drawComicFillerPanel(r.x, r.y, r.w, r.h, cfg, cleanTitle);
      }

      // Gentle focus vignette dimming on inactive neighboring panels so the eye tracks A -> B clearly
      if (zoomK > 0.02) {
        const activeAmt = isA ? (1 - drift * 0.72) : isB ? (0.35 + drift * 0.65) : 0;
        const dimA = (1 - activeAmt) * 0.16 * zoomK;
        if (dimA > 0.004) {
          X.fillStyle = `rgba(34, 20, 28, ${dimA.toFixed(3)})`;
          X.fillRect(r.x, r.y, r.w, r.h);
        }
      }

      // Bold hand-inked comic panel border drawn strictly OUTSIDE [r.x, r.y, r.w, r.h]
      // so full-bleed frames at p=0 and p=1 are 100% pixel-identical with zero edge encroachment!
      const bw = 16 * gridScale;
      X.strokeStyle = cfg.comicInk;
      X.lineWidth = bw;
      X.lineJoin = 'miter';
      X.strokeRect(r.x - bw * 0.5, r.y - bw * 0.5, r.w + bw, r.h + bw);
      X.restore();
    }
  }

  // If displaying a 2-page comic spread, draw a subtle realistic centerfold binding crease between the two pages
  if (!samePage && zoomK > 0.02) {
    const foldX = PAGE_W + SPREAD_GAP * 0.5;
    const g = linGrad(foldX - 110, 0, foldX + 110, 0, [
      [0, 'rgba(20, 10, 16, 0)'],
      [0.45, `rgba(20, 10, 16, ${(0.34 * zoomK).toFixed(3)})`],
      [0.5, `rgba(12, 5, 10, ${(0.52 * zoomK).toFixed(3)})`],
      [0.55, `rgba(20, 10, 16, ${(0.34 * zoomK).toFixed(3)})`],
      [1, 'rgba(20, 10, 16, 0)'],
    ]);
    X.fillStyle = g;
    X.fillRect(foldX - 110, 0, 220, PAGE_H);
  }

  X.restore();
}

// =====================================================================================
// MODES 4 & 5: 'dissolve' & 'fade' — CLASSIC CINEMA TRANSITIONS
// =====================================================================================

function _renderDissolve(bufA, bufB, p) {
  const k = ease(p);
  X.drawImage(bufA, 0, 0);
  X.save();
  X.globalAlpha = k;
  X.drawImage(bufB, 0, 0);
  X.restore();
}

function _renderFade(bufA, bufB, p, cfg) {
  const col = cfg.deskColor || '#23151B';
  if (p < 0.5) {
    const k = ease(p * 2);
    X.drawImage(bufA, 0, 0);
    X.save();
    X.globalAlpha = k;
    X.fillStyle = col;
    X.fillRect(0, 0, W, H);
    X.restore();
  } else {
    const k = 1 - ease((p - 0.5) * 2);
    X.drawImage(bufB, 0, 0);
    X.save();
    X.globalAlpha = k;
    X.fillStyle = col;
    X.fillRect(0, 0, W, H);
    X.restore();
  }
}

// =====================================================================================
// MAIN DISPATCHER (CALLED BY drawFrame() IN engine/timeline.js)
// =====================================================================================

// Returns true if a transition was painted for time `t`, or false if normal shot rendering should proceed.
function drawShotTransitionIfActive(sc, t, sh) {
  if (!sc || !sh || sh.index <= 0 || _isVectorCtx()) return false;
  const cfg = transitionForShot(sc, sh.index);
  if (!cfg) return false;
  const lt = t - sh.t0;
  const prevEntry = sc.shots[sh.index - 1];
  if (!prevEntry) return false;
  const prevSh = { index: sh.index - 1, t0: prevEntry[0], end: sh.t0, fn: prevEntry[1] };
  const shotDur = sh.end - sh.t0;
  const prevDur = prevSh.end - prevSh.t0;
  const effDur = Math.max(0.12, Math.min(cfg.dur, shotDur * 0.85, prevDur * 0.95));
  if (lt < 0 || lt >= effDur) return false;

  const p = clamp(lt / effDur, 0, 1);
  const { bufA, bufB } = _prepareBuffers(sc, t, sh, prevSh);
  const pageRatio = (sh.index - 1) / Math.max(1, sc.shots.length - 1);

  X.save();
  X.setTransform(1, 0, 0, 1, 0, 0);
  X.globalAlpha = 1;
  X.globalCompositeOperation = 'source-over';
  if (cfg.type === 'storybook') _renderStorybookFlip(bufA, bufB, p, cfg, pageRatio);
  else if (cfg.type === 'page-curl') _renderPageCurl(bufA, bufB, p, cfg);
  else if (cfg.type === 'comic') _renderComicTransition(sc, t, sh, prevSh, bufA, bufB, p, cfg);
  else if (cfg.type === 'dissolve') _renderDissolve(bufA, bufB, p);
  else if (cfg.type === 'fade') _renderFade(bufA, bufB, p, cfg);
  else X.drawImage(bufB, 0, 0);
  X.restore();
  return true;
}
