// engine/intro.js: reusable "Safadi Animation Studio proudly presents" studio intro engine.
//
// Two visual styles from one unified, deterministic engine (100% Canvas 2D, SVG-export safe, zero Math.random):
//   - 'classic'   (default): Golden-Age Cartoon Crest (velvet plum, art-deco sunbeams, scalloped brass medallion, ribbon, bloom)
//   - 'storybook': Hand-Painted Picture-Book Crest (cold-press watercolor paper, botanical sage wreath, open storybook,
//                  gouache & colored-pencil hatch textures, parchment title card, sunlit chalk shafts)
//
// Works both as:
//   1. Standalone bumpers (`studio_intro`, `studio_intro_storybook`): 10 s pacing, optional title card (if provided via
//      Studio panel, URL `?title=...&subtitle=...`, or CLI `--intro-title=...`), and automatic optical cross-dissolve
//      into the next clip when placed in the Movie Composer.
//   2. Prepended to any scene via:
//        - scene({ intro: true | 'title' | 'storybook' | 'storybook-title' | { style, showTitle, title, subtitle, dur, transition }, ... })
//        - Studio UI selector on any scene panel
//        - URL `?intro=1|title|storybook|storybook-title`
//        - CLI `node render.mjs --scene=<id> --with-intro[=title|storybook|storybook-title] [--intro-title=...] [--intro-subtitle=...]`

const STUDIO_INTRO_DEFAULTS = {
  style: 'classic',       // 'classic' | 'storybook'
  durCrest: 6.0,
  durTitle: 10.0,
  durStandalone: 10.0,
  brandTop: 'SAFADI',
  brandBottom: 'ANIMATION STUDIO',
  presents: 'proudly presents',
  transition: 'dissolve', // 'dissolve' (smooth optical crossfade into shot 0) | 'iris' (iris-out → iris-in)
  transitionDur: 1.35,
};

// Optional Movie Composer context so standalone bumpers dissolve directly into the next clip.
let _INTRO_NEXT_CLIP = null;
function withIntroNextClip(nextScene, nextTime, fn) {
  const prev = _INTRO_NEXT_CLIP;
  _INTRO_NEXT_CLIP = nextScene ? { scene: nextScene, time: nextTime ?? 0 } : null;
  try { return fn(); } finally { _INTRO_NEXT_CLIP = prev; }
}

// Normalize an intro option (boolean, string, or object) into a concrete config object, or null when disabled.
function normalizeStudioIntro(opt, sc = null) {
  if (!opt || opt === '0' || opt === 'false' || opt === 'off') return null;
  let o;
  if (typeof opt === 'string') {
    const s = opt.toLowerCase();
    if (s === 'title') o = { showTitle: true };
    else if (s === 'storybook') o = { style: 'storybook' };
    else if (s === 'storybook-title' || s === 'storybook_title') o = { style: 'storybook', showTitle: true };
    else o = {};
  } else {
    o = typeof opt === 'object' ? opt : {};
  }
  const style = o.style === 'storybook' ? 'storybook' : STUDIO_INTRO_DEFAULTS.style;
  const showTitle = Boolean(o.showTitle || (o.title && String(o.title).trim()));
  const sid = sc?.id;
  const assetMeta = sid && typeof ASSETS !== 'undefined' ? ASSETS.scene?.[sid] : null;
  const seriesId = sid && typeof REGISTRY !== 'undefined' ? REGISTRY.sceneSeries?.[sid] : null;
  const seriesMeta = seriesId && typeof SERIES !== 'undefined' ? SERIES[seriesId] : null;
  const title = o.title !== undefined ? o.title : (showTitle ? (sc?.title || assetMeta?.title || '') : '');
  const subtitle = o.subtitle !== undefined ? o.subtitle : (showTitle ? (seriesMeta?.title || '') : '');
  const hasTitle = Boolean(showTitle && String(title || '').trim());
  const defaultDur = o.standalone
    ? STUDIO_INTRO_DEFAULTS.durStandalone
    : (hasTitle ? STUDIO_INTRO_DEFAULTS.durTitle : STUDIO_INTRO_DEFAULTS.durCrest);
  const dur = Number.isFinite(o.dur) && o.dur > 1.5 ? o.dur : defaultDur;
  const transition = o.transition || STUDIO_INTRO_DEFAULTS.transition;
  const transitionDur = Number.isFinite(o.transitionDur)
    ? clamp(o.transitionDur, 0.4, Math.min(2.2, dur * 0.3))
    : STUDIO_INTRO_DEFAULTS.transitionDur;
  return {
    style,
    standalone: Boolean(o.standalone),
    showTitle: hasTitle,
    title: String(title || '').trim(),
    subtitle: String(subtitle || '').trim(),
    brandTop: o.brandTop ?? STUDIO_INTRO_DEFAULTS.brandTop,
    brandBottom: o.brandBottom ?? STUDIO_INTRO_DEFAULTS.brandBottom,
    presents: o.presents ?? STUDIO_INTRO_DEFAULTS.presents,
    dur,
    transition,
    transitionDur,
    irisIn: o.irisIn !== false,
    irisOut: o.irisOut !== false,
    music: o.music !== false,
  };
}

// Compute phase timing markers cleanly for any duration (tuned for 10.0 s pacing).
function _introTiming(cfg, D) {
  if (!cfg.showTitle) {
    // 10 s standalone crest (or 6 s prepended crest-only): scale opening comfortably without feeling sluggish.
    const s = D <= 6.5 ? (D / 5.5) : (D / 8.2);
    return {
      irisInEnd: Math.min(0.70, 0.52 * s),
      crestAt: 0.30 * s,
      laurelA: 0.62 * s, laurelB: 1.55 * s,
      starAt: 0.68 * s,
      wordAt: 0.86 * s,
      ribbonA: 0.94 * s, ribbonB: 1.72 * s,
      ruleA: 1.66 * s, ruleB: 2.34 * s,
      presAt: 1.86 * s,
      glint1A: 2.05 * s, glint1B: 3.00 * s,
      glint2A: Math.min(D - 2.35, 3.65 * s), glint2B: Math.min(D - 1.45, 4.55 * s),
    };
  }
  const s = D / 10.0;
  return {
    irisInEnd: 0.58 * s,
    crestAt: 0.34 * s,
    laurelA: 0.68 * s, laurelB: 1.68 * s,
    starAt: 0.76 * s,
    wordAt: 0.94 * s,
    ribbonA: 1.02 * s, ribbonB: 1.85 * s,
    ruleA: 1.82 * s, ruleB: 2.48 * s,
    presAt: 2.00 * s,
    glint1A: 2.18 * s, glint1B: 3.12 * s,
    glint2A: 3.65 * s, glint2B: 4.50 * s,
    presOutA: 4.65 * s, presOutB: 5.02 * s,
    liftA: 4.78 * s, liftB: 5.58 * s,
    cardAt: 5.22 * s,
    cardGlintA: 5.95 * s, cardGlintB: 7.05 * s,
    cardGlint2A: 7.45 * s, cardGlint2B: 8.40 * s,
  };
}

// Procedural soundtrack spec for studio/music.js (Classic Golden-Age Fanfare OR Storybook Music-Box/Harp).
function studioIntroMusic(opt = {}) {
  const cfg = normalizeStudioIntro(opt === true ? {} : opt) || { style: 'classic', dur: STUDIO_INTRO_DEFAULTS.durCrest, showTitle: false };
  const D = cfg.dur, tm = _introTiming(cfg, D);
  const isStory = cfg.style === 'storybook';
  const cues = isStory
    ? [
      { at: Math.max(0.10, tm.crestAt - 0.12), type: 'harp' },
      { at: tm.ribbonA, type: 'plip' },
      { at: tm.ribbonB - 0.12, type: 'pop' },
      { at: tm.presAt + 0.12, type: 'ding' },
    ]
    : [
      { at: Math.max(0.08, tm.crestAt - 0.16), type: 'drumroll', dur: Math.max(0.65, tm.ribbonA - tm.crestAt + 0.15) },
      { at: tm.ribbonA, type: 'pop' },
      { at: tm.ribbonA + 0.08, type: 'harp' },
      { at: tm.presAt + 0.12, type: 'ding' },
    ];
  const sections = [
    { at: 0, energy: isStory ? 0.16 : 0.0 },
    { at: tm.ribbonA, energy: isStory ? 0.56 : 0.72 },
  ];
  if (cfg.showTitle) {
    sections.push({ at: tm.presOutA, energy: isStory ? 0.34 : 0.42 });
    sections.push({ at: tm.cardAt + 0.08, energy: isStory ? 0.58 : 0.74 });
    sections.push({ at: Math.max(tm.cardAt + 1.8, D - 1.55), energy: 0.22 });
    sections.push({ at: Math.max(tm.cardAt + 2.4, D - 0.95), energy: 0.0 });
    cues.push({ at: tm.liftA + 0.15, type: isStory ? 'plip' : 'whoosh' });
    cues.push({ at: tm.cardAt + 0.05, type: 'harp' });
    cues.push({ at: tm.cardAt + 0.42, type: 'ding' });
    cues.push({ at: Math.max(tm.cardAt + 2.2, D - 1.15), type: 'harp' });
  } else {
    sections.push({ at: Math.max(tm.presAt + 1.4, D - 1.75), energy: isStory ? 0.32 : 0.36 });
    sections.push({ at: Math.max(tm.presAt + 2.1, D - 0.95), energy: 0.0 });
    cues.push({ at: Math.max(tm.presAt + 1.5, D - 1.25), type: 'harp' });
  }
  return {
    dur: D,
    bpm: isStory ? 104 : 112,
    tonic: 62, // D major: warm, harmonious with both studio fanfares and Palm Pals storybook episodes
    chords: isStory ? [0, 3, 4, 0, 5, 3, 4, 0] : [0, 3, 4, 0],
    motif: isStory ? [0, 2, 4, 7, 5, 4, 2, 0] : [0, 2, 4, 7, 6, 4, 2, 4],
    sections,
    cues,
  };
}

// ---------- shared typography & geometry helpers (pure, SVG-safe, zero Math.random) ----------
function _introTrackedText(text, cx, cy, spacing, drawGlyph) {
  const s = String(text);
  if (!s.length) return;
  if (/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(s)) {
    drawGlyph(s, cx, cy, 0, 1);
    return;
  }
  const chars = [...s];
  const widths = chars.map(ch => X.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * Math.max(0, chars.length - 1);
  let x = cx - total / 2;
  for (let i = 0; i < chars.length; i++) {
    drawGlyph(chars[i], x + widths[i] / 2, cy, i, chars.length);
    x += widths[i] + spacing;
  }
}

function _introWrapTitle(text, maxWidth, font) {
  X.save();
  X.font = font;
  const words = String(text).trim().split(/\s+/).filter(Boolean);
  if (!words.length) { X.restore(); return []; }
  const lines = [];
  let cur = words[0];
  for (let i = 1; i < words.length; i++) {
    const test = cur + ' ' + words[i];
    if (X.measureText(test).width <= maxWidth) cur = test;
    else { lines.push(cur); cur = words[i]; }
  }
  lines.push(cur);
  if (lines.length === 2 && words.length >= 3) {
    let best = lines, bestDiff = Math.abs(X.measureText(lines[0]).width - X.measureText(lines[1]).width);
    for (let cut = 1; cut < words.length; cut++) {
      const a = words.slice(0, cut).join(' '), b = words.slice(cut).join(' ');
      const wa = X.measureText(a).width, wb = X.measureText(b).width;
      if (wa <= maxWidth && wb <= maxWidth && Math.abs(wa - wb) < bestDiff) {
        best = [a, b]; bestDiff = Math.abs(wa - wb);
      }
    }
    X.restore();
    return best;
  }
  X.restore();
  return lines;
}

function _introSparkle(x, y, r, rot = 0, alpha = 1, col = '#FFF8D6', ink = PAL.ink) {
  if (r <= 0.5 || alpha <= 0.01) return;
  X.save();
  X.translate(x, y);
  X.rotate(rot);
  X.globalAlpha *= clamp(alpha);
  const pts = [];
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, rad = i % 2 === 0 ? r : r * 0.24;
    pts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
  }
  withBoil(0, () => shape(pts, { fill: col, stroke: ink, lwPx: Math.max(1.2, r * 0.08) }));
  X.restore();
}

// =====================================================================================
// STYLE 1: CLASSIC GOLDEN-AGE CARTOON CREST
// =====================================================================================

function _introLaurelSide(side, openK) {
  if (openK <= 0.01) return;
  X.save();
  X.scale(side, 1);
  const spread = lerp(0.55, 1, openK);
  const stem = [
    [125 * spread, 152],
    [198 * spread, 110],
    [244 * spread, 34],
    [248 * spread, -58],
    [214 * spread, -138],
    [152 * spread, -184],
  ];
  taperStroke(stem, { w0: 9, wMid: 6.5, w1: 3, fill: '#E2A93B', stroke: PAL.ink, outlinePx: 2.2, smooth: true });
  const leaves = [
    { x: 162, y: 126, a: -0.35, s: 1.0 },
    { x: 210, y: 78, a: -0.62, s: 1.05 },
    { x: 238, y: 16, a: -1.05, s: 1.1 },
    { x: 242, y: -48, a: -1.48, s: 1.05 },
    { x: 222, y: -110, a: -1.92, s: 0.96 },
    { x: 180, y: -158, a: -2.32, s: 0.86 },
  ];
  for (let i = 0; i < leaves.length; i++) {
    const lf = leaves[i];
    const lk = backOut(clamp((openK * 1.45) - i * 0.12, 0, 1));
    if (lk <= 0.02) continue;
    for (const pair of [-1, 1]) {
      X.save();
      X.translate(lf.x * spread, lf.y);
      X.rotate(lf.a + pair * 0.56);
      X.scale(lf.s * lk, lf.s * lk);
      const pts = [[0, 0], [16, -12], [38, -6], [48, 0], [38, 6], [16, 12]];
      shape(pts, {
        fill: pair > 0 ? '#F7D57A' : '#DCA034',
        stroke: PAL.ink,
        lwPx: 2.2,
        smooth: 0.7,
      });
      X.restore();
    }
  }
  X.restore();
}

function _introDrawCrest(lt, cfg, tm, crestPop, ribbonOpen, glintK) {
  const breath = 1 + 0.012 * Math.sin(lt * 3.1) * ease(seg(lt, tm.ribbonB, tm.ribbonB + 0.7));
  X.save();
  X.scale(crestPop * breath, crestPop * (2 - breath));

  const glow = radGrad(0, 0, 20, 340, [[0, 'rgba(255,224,118,.34)'], [0.6, 'rgba(226,169,59,.10)'], [1, 'rgba(226,169,59,0)']]);
  X.fillStyle = glow;
  X.beginPath(); X.arc(0, 0, 340, 0, TAU); X.fill();

  const laurelK = ease(seg(lt, tm.laurelA, tm.laurelB));
  withBoil(0.35, () => {
    _introLaurelSide(-1, laurelK);
    _introLaurelSide(1, laurelK);
  }, 'intro_laurels');

  const starPop = spring(lt, tm.starAt, { freq: 2.8, damp: 0.44 });
  if (starPop > 0.01) {
    X.save();
    X.translate(0, -238);
    X.scale(starPop, starPop);
    X.rotate(Math.sin(lt * 1.8) * 0.04);
    const sFill = linGrad(0, -48, 0, 48, [[0, '#FFFAD4'], [0.45, '#FFE066'], [1, '#CF8F22']]);
    withBoil(0.35, () => {
      shape(starPts(0, 0, 46, 0.44, 5, -Math.PI / 2), { fill: sFill, stroke: PAL.ink, lwPx: 4.5 });
      shape(starPts(0, 0, 23, 0.44, 5, -Math.PI / 2), { fill: 'rgba(255,253,240,.55)', stroke: null });
    }, 'intro_crown_star');
    X.restore();
  }

  withBoil(0.45, () => {
    const outerPts = [];
    const lobes = 32;
    for (let i = 0; i < lobes * 2; i++) {
      const a = (i / (lobes * 2)) * TAU - Math.PI / 2;
      const r = i % 2 === 0 ? 214 : 204;
      outerPts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    const brassOuter = linGrad(-190, -210, 190, 210, [[0, '#FCE398'], [0.35, '#E4AD3F'], [0.7, '#B97E1F'], [1, '#F5CE6E']]);
    shape(outerPts, { fill: brassOuter, stroke: PAL.ink, lwPx: 6, smooth: 0.45 });

    const ringGrad = linGrad(0, -195, 0, 195, [[0, '#FFF2BE'], [0.5, '#D89A2E'], [1, '#8F5F14']]);
    circle(0, 0, 190, { fill: ringGrad, stroke: PAL.ink, lwPx: 4.5 });

    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      circle(Math.cos(a) * 174, Math.sin(a) * 174, 5.2, { fill: '#FFF3C4', stroke: PAL.ink, lwPx: 1.8 });
    }

    const velvet = radGrad(0, -28, 15, 168, [[0, '#A82A4F'], [0.55, '#6F1937'], [1, '#3B0D20']]);
    circle(0, 0, 158, { fill: velvet, stroke: PAL.ink, lwPx: 4.5 });
    circle(0, 0, 144, { fill: null, stroke: 'rgba(247,213,122,.58)', lwPx: 2.2 });
  }, 'intro_medallion');

  X.save();
  X.beginPath(); X.arc(0, 0, 142, 0, TAU); X.clip();
  X.globalAlpha *= 0.24;
  for (let i = 0; i < 12; i++) {
    const a0 = (i / 12) * TAU + lt * 0.14;
    X.beginPath();
    X.moveTo(0, -35);
    X.arc(0, -35, 190, a0, a0 + TAU / 24);
    X.closePath();
    X.fillStyle = '#FFE699';
    X.fill();
  }
  X.globalAlpha = 1;
  const reelY = -78;
  for (const sx of [-42, 42]) {
    X.save();
    X.translate(sx, reelY);
    X.rotate(lt * (sx < 0 ? 1.1 : -1.1));
    circle(0, 0, 26, { fill: '#E2A93B', stroke: PAL.ink, lwPx: 3.2 });
    circle(0, 0, 7, { fill: '#4A1226', stroke: PAL.ink, lwPx: 2 });
    for (let h = 0; h < 5; h++) {
      const a = (h / 5) * TAU;
      circle(Math.cos(a) * 15, Math.sin(a) * 15, 4.6, { fill: '#4A1226', stroke: null });
    }
    X.restore();
  }
  shape([[-24, reelY + 12], [24, reelY + 12], [18, reelY + 26], [-18, reelY + 26]], { fill: '#F7D57A', stroke: PAL.ink, lwPx: 2.6 });
  X.restore();

  X.save();
  const wordPop = spring(lt, tm.wordAt, { freq: 2.7, damp: 0.46 });
  const ws = lerp(0.55, 1, wordPop);
  X.scale(ws, ws);
  X.font = '700 104px "Luckiest Guy", Impact, sans-serif';
  X.textAlign = 'center';
  X.textBaseline = 'middle';
  const wy = 14;
  X.fillStyle = '#2A111D';
  for (let d = 9; d >= 1; d--) X.fillText(cfg.brandTop, d * 0.65, wy + d * 1.05);
  X.lineJoin = 'round';
  X.lineWidth = 14;
  X.strokeStyle = PAL.ink;
  X.strokeText(cfg.brandTop, 0, wy);
  const goldText = linGrad(0, wy - 48, 0, wy + 46, [[0, '#FFFBE0'], [0.38, '#FFE066'], [0.72, '#E2A93B'], [1, '#C98A1F']]);
  X.fillStyle = goldText;
  X.fillText(cfg.brandTop, 0, wy);
  X.restore();

  if (ribbonOpen > 0.01) {
    const rw = lerp(70, 326, ribbonOpen);
    const ry = 104, rh = 34;
    withBoil(0.4, () => {
      for (const side of [-1, 1]) {
        const tailOut = ease(seg(ribbonOpen, 0.35, 1));
        if (tailOut <= 0.01) continue;
        const tx0 = side * (rw - 36);
        const tx1 = side * (rw + 72 * tailOut);
        const tailPts = [[tx0, ry + 8], [tx1, ry + 16], [tx1 - side * 24 * tailOut, ry + 40], [tx1, ry + 64], [tx0, ry + 56]];
        shape(tailPts, { fill: linGrad(0, ry + 8, 0, ry + 64, [[0, '#D49428'], [1, '#9E6614']]), stroke: PAL.ink, lwPx: 4.5 });
        shape([[tx0, ry + rh - 2], [tx0 - side * 26, ry + rh + 14], [tx0, ry + 56]], { fill: '#5B142C', stroke: PAL.ink, lwPx: 3.5 });
      }
      const arch = 14;
      const topEdge = [[-rw, ry - rh + arch], [-rw * 0.5, ry - rh + arch * 0.2], [0, ry - rh], [rw * 0.5, ry - rh + arch * 0.2], [rw, ry - rh + arch]];
      const botEdge = [[rw, ry + rh + arch], [rw * 0.5, ry + rh + arch * 0.2], [0, ry + rh], [-rw * 0.5, ry + rh + arch * 0.2], [-rw, ry + rh + arch]];
      shape([...topEdge, ...botEdge], { fill: linGrad(0, ry - rh, 0, ry + rh + arch, [[0, '#FFF2B8'], [0.45, '#F5C85C'], [1, '#D69527']]), stroke: PAL.ink, lwPx: 5, smooth: 0.4 });
      line(topEdge.map(([x, y]) => [x * 0.94, y + 7]), { stroke: '#8C2042', lwPx: 2.2, smooth: 0.4 });
      line(botEdge.slice().reverse().map(([x, y]) => [x * 0.94, y - 7]), { stroke: '#8C2042', lwPx: 2.2, smooth: 0.4 });
    }, 'intro_ribbon');

    const txtA = ease(seg(ribbonOpen, 0.48, 0.95));
    if (txtA > 0.01) {
      X.save();
      X.globalAlpha *= txtA;
      X.font = '700 38px Fredoka, "Arial Rounded MT Bold", sans-serif';
      X.textAlign = 'center';
      X.textBaseline = 'middle';
      _introTrackedText(cfg.brandBottom, 0, ry + 5, 4.5, (ch, gx, gy) => {
        const u = clamp(gx / 310, -1, 1);
        const yCurve = gy + u * u * 11;
        X.fillStyle = 'rgba(255,250,224,.65)';
        X.fillText(ch, gx, yCurve + 2.2);
        X.fillStyle = '#3B1E2B';
        X.fillText(ch, gx, yCurve);
      });
      X.restore();
    }
  }

  if (glintK > 0 && glintK < 1) {
    X.save();
    X.beginPath();
    X.arc(0, 0, 205, 0, TAU);
    if (ribbonOpen > 0.01) {
      const rw = lerp(70, 326, ribbonOpen), ry = 104, rh = 34, arch = 14;
      X.moveTo(-rw, ry - rh + arch);
      X.quadraticCurveTo(0, ry - rh - 4, rw, ry - rh + arch);
      X.lineTo(rw, ry + rh + arch);
      X.quadraticCurveTo(0, ry + rh - 4, -rw, ry + rh + arch);
      X.closePath();
    }
    X.clip();
    const gx = lerp(-360, 360, glintK);
    const band = linGrad(gx - 78, -140, gx + 78, 140, [
      [0, 'rgba(255,255,240,0)'], [0.44, 'rgba(255,252,220,.30)'],
      [0.5, 'rgba(255,255,255,.56)'], [0.56, 'rgba(255,252,220,.30)'], [1, 'rgba(255,255,240,0)'],
    ]);
    X.globalCompositeOperation = 'screen';
    X.fillStyle = band;
    X.fillRect(-380, -230, 760, 460);
    X.restore();
  }

  X.restore();
}

function _introDrawTitleCard(lt, cfg, tm) {
  const tStart = tm.cardAt, age = lt - tStart;
  if (age < 0) return;
  const cardPop = spring(lt, tStart, { freq: 2.25, damp: 0.56 });
  const alpha = clamp(ease(seg(age, 0, 0.34)));
  if (alpha <= 0.01) return;

  X.save();
  X.translate(W / 2, 642);
  const sc = lerp(0.82, 1, cardPop);
  X.scale(sc, sc);
  X.globalAlpha *= alpha;

  const boxW = 1340, boxH = 440;
  const x0 = -boxW / 2, y0 = -boxH / 2;

  withBoil(0.45, () => {
    X.save();
    X.fillStyle = 'rgba(12,5,12,.45)';
    X.beginPath(); X.roundRect(x0 + 10, y0 + 14, boxW, boxH, 34); X.fill();
    X.restore();

    const frameBg = radGrad(0, -24, 30, boxW * 0.62, [[0, '#5A1B35'], [0.65, '#341224'], [1, '#210B18']]);
    X.fillStyle = frameBg;
    X.beginPath(); X.roundRect(x0, y0, boxW, boxH, 30); X.fill();
    X.lineWidth = 8; X.strokeStyle = PAL.ink; X.stroke();

    const goldStroke = linGrad(x0, y0, x0 + boxW, y0 + boxH, [[0, '#FFF0B2'], [0.5, '#E2A93B'], [1, '#FCE08B']]);
    X.beginPath(); X.roundRect(x0 + 14, y0 + 14, boxW - 28, boxH - 28, 22);
    X.lineWidth = 4.5; X.strokeStyle = goldStroke; X.stroke();

    X.beginPath(); X.roundRect(x0 + 26, y0 + 26, boxW - 52, boxH - 52, 15);
    X.lineWidth = 1.8; X.strokeStyle = 'rgba(247,213,122,.45)'; X.stroke();

    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        const cx = sx * (boxW / 2 - 26), cy = sy * (boxH / 2 - 26);
        shape([[cx, cy - 11], [cx + 11, cy], [cx, cy + 11], [cx - 11, cy]], { fill: '#FFE066', stroke: PAL.ink, lwPx: 2.5 });
      }
    }
  }, 'intro_title_frame');

  const hasSub = Boolean(cfg.subtitle);
  if (hasSub) {
    X.save();
    X.globalAlpha *= ease(seg(age, 0.14, 0.45));
    X.font = '700 30px Fredoka, sans-serif';
    X.textAlign = 'center';
    X.textBaseline = 'middle';
    _introTrackedText(cfg.subtitle.toUpperCase(), 0, -118, 5, (ch, gx, gy) => {
      X.lineWidth = 6; X.strokeStyle = PAL.ink; X.lineJoin = 'round';
      X.strokeText(ch, gx, gy);
      X.fillStyle = '#F7D57A';
      X.fillText(ch, gx, gy);
    });
    X.restore();
  }

  const maxW = boxW - 140;
  let fontSize = 86;
  let lines = _introWrapTitle(cfg.title, maxW, `700 ${fontSize}px "Luckiest Guy", Impact, sans-serif`);
  while (lines.length > 2 && fontSize > 52) {
    fontSize -= 6;
    lines = _introWrapTitle(cfg.title, maxW, `700 ${fontSize}px "Luckiest Guy", Impact, sans-serif`);
  }
  X.font = `700 ${fontSize}px "Luckiest Guy", Impact, sans-serif`;
  for (const ln of lines) {
    const w = X.measureText(ln).width;
    if (w > maxW) {
      fontSize = Math.max(46, Math.floor(fontSize * (maxW / w)));
      X.font = `700 ${fontSize}px "Luckiest Guy", Impact, sans-serif`;
    }
  }

  const lineH = fontSize * 1.18, centerY = hasSub ? 10 : -4;
  const titlePop = spring(lt, tStart + 0.12, { freq: 2.5, damp: 0.5 });
  X.save();
  const ts = lerp(0.84, 1, titlePop);
  X.scale(ts, ts);
  X.textAlign = 'center';
  X.textBaseline = 'middle';
  X.lineJoin = 'round';
  for (let i = 0; i < lines.length; i++) {
    const ly = centerY + (i - (lines.length - 1) / 2) * lineH;
    X.fillStyle = '#240E1A';
    for (let d = 7; d >= 1; d--) X.fillText(lines[i], d * 0.6, ly + d * 1.05);
    X.lineWidth = 12; X.strokeStyle = PAL.ink; X.strokeText(lines[i], 0, ly);
    X.fillStyle = linGrad(0, ly - fontSize * 0.5, 0, ly + fontSize * 0.45, [[0, '#FFFDF0'], [0.48, '#FFE588'], [1, '#E2A93B']]);
    X.fillText(lines[i], 0, ly);
  }
  X.restore();

  const ruleK = ease(seg(age, 0.25, 0.72));
  if (ruleK > 0.01) {
    const ry = 142, half = 260 * ruleK;
    taperStroke([[-half, ry], [0, ry], [half, ry]], { w0: 1.5, wMid: 6, w1: 1.5, fill: '#F7D57A', stroke: PAL.ink, outlinePx: 1.6 });
    shape([[0, ry - 9], [10, ry], [0, ry + 9], [-10, ry]], { fill: '#FFF6D0', stroke: PAL.ink, lwPx: 2.2 });
  }

  const tg1 = seg(lt, tm.cardGlintA, tm.cardGlintB);
  const tg2 = seg(lt, tm.cardGlint2A, tm.cardGlint2B);
  const tGlint = tg1 > 0 && tg1 < 1 ? tg1 : (tg2 > 0 && tg2 < 1 ? tg2 : -1);
  if (tGlint > 0 && tGlint < 1) {
    X.save();
    X.beginPath(); X.roundRect(x0 + 14, y0 + 14, boxW - 28, boxH - 28, 22); X.clip();
    const gx = lerp(x0 - 200, x0 + boxW + 200, tGlint);
    X.globalCompositeOperation = 'screen';
    X.fillStyle = linGrad(gx - 120, y0, gx + 120, y0 + boxH, [[0, 'rgba(255,255,240,0)'], [0.5, 'rgba(255,250,210,.36)'], [1, 'rgba(255,255,240,0)']]);
    X.fillRect(x0, y0, boxW, boxH);
    X.restore();
  }

  X.restore();
}

function _paintClassicIntroBody(lt, D, cfg, tm, hasTitle, extraZoom = 0) {
  const camZoom = lerp(0.97, 1.038, ease(seg(lt, 0, D))) + extraZoom;
  camBegin(W / 2, H / 2, camZoom, Math.sin(lt * 0.6) * 0.004);

  const bg = radGrad(W / 2, H * 0.46, 40, W * 0.68, [[0, '#4E2440'], [0.42, '#2D1629'], [0.82, '#1A0C19'], [1, '#100710']]);
  X.fillStyle = bg;
  X.fillRect(-100, -100, W + 200, H + 200);

  const rayFade = ease(seg(lt, 0.05, Math.max(0.85, tm.irisInEnd + 0.35)));
  const rayCx = W / 2, rayCy = hasTitle ? lerp(445, 360, ease(seg(lt, tm.liftA, tm.liftB))) : 445;
  X.save();
  X.translate(rayCx, rayCy);
  X.rotate(lt * 0.08);
  const rayCount = 24;
  for (let i = 0; i < rayCount; i++) {
    const a0 = (i / rayCount) * TAU;
    const width = (i % 2 === 0 ? 0.42 : 0.24) * (TAU / rayCount);
    const rg = radGrad(0, 0, 40, 1280, [
      [0, i % 2 === 0 ? `rgba(255,226,125,${0.22 * rayFade})` : `rgba(255,244,200,${0.12 * rayFade})`],
      [0.55, i % 2 === 0 ? `rgba(226,169,59,${0.09 * rayFade})` : `rgba(226,169,59,${0.04 * rayFade})`],
      [1, 'rgba(226,169,59,0)'],
    ]);
    X.beginPath(); X.moveTo(0, 0); X.arc(0, 0, 1280, a0, a0 + width); X.closePath();
    X.fillStyle = rg; X.fill();
  }
  X.restore();

  const borderA = 0.28 * ease(seg(lt, 0.4, 1.15));
  if (borderA > 0.01) {
    X.save(); X.globalAlpha *= borderA; X.strokeStyle = '#F7D57A';
    X.lineWidth = 2.5; X.strokeRect(48, 44, W - 96, H - 88);
    X.lineWidth = 1.2; X.strokeRect(58, 54, W - 116, H - 108);
    X.restore();
  }

  for (let i = 0; i < 28; i++) {
    const seed = i + 1;
    const bx = hash(seed * 3.7) * W;
    const by = ((hash(seed * 7.3) * H - lt * (16 + hash(seed * 11.1) * 24)) % H + H) % H;
    const br = 2.5 + hash(seed * 5.9) * 6.5;
    const twinkle = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(lt * (2.2 + hash(seed * 2.3) * 3) + seed * 1.9), 2);
    const ma = (0.14 + hash(seed * 13.7) * 0.24) * twinkle * rayFade;
    X.fillStyle = `rgba(255,235,165,${ma.toFixed(3)})`;
    X.beginPath(); X.arc(bx, by, br, 0, TAU); X.fill();
  }

  const liftK = hasTitle ? ease(seg(lt, tm.liftA, tm.liftB)) : 0;
  const crestY = lerp(438, 198, liftK), crestScale = lerp(1.0, 0.43, liftK);
  const crestPop = spring(lt, tm.crestAt, { freq: 2.3, damp: 0.48 });
  const ribbonOpen = backOut(seg(lt, tm.ribbonA, tm.ribbonB));
  const glint1 = seg(lt, tm.glint1A, tm.glint1B), glint2 = seg(lt, tm.glint2A, tm.glint2B);
  const glintK = glint1 > 0 && glint1 < 1 ? glint1 : (glint2 > 0 && glint2 < 1 ? glint2 : -1);

  if (crestPop > 0.01) {
    bloom(() => {
      X.save(); X.translate(W / 2, crestY); X.scale(crestScale, crestScale);
      _introDrawCrest(lt, cfg, tm, crestPop, ribbonOpen, glintK);
      X.restore();
    }, { radius: 22, strength: 0.36 });
  }

  const presIn = spring(lt, tm.presAt, { freq: 2.4, damp: 0.55 });
  const presOut = hasTitle ? 1 - ease(seg(lt, tm.presOutA, tm.presOutB)) : 1;
  const presA = clamp(ease(seg(lt, tm.presAt - 0.04, tm.presAt + 0.36)) * presOut);
  if (presA > 0.01) {
    const ruleK = ease(seg(lt, tm.ruleA, tm.ruleB)) * presOut;
    const ruleY = 762;
    if (ruleK > 0.01) {
      const half = 310 * ruleK;
      withBoil(0.3, () => {
        taperStroke([[W / 2 - half, ruleY], [W / 2, ruleY], [W / 2 + half, ruleY]], {
          w0: 1.5, wMid: 6.5, w1: 1.5, fill: '#F7D57A', stroke: PAL.ink, outlinePx: 1.8,
        });
        const ds = 11 * ruleK;
        shape([[W / 2, ruleY - ds], [W / 2 + ds * 1.15, ruleY], [W / 2, ruleY + ds], [W / 2 - ds * 1.15, ruleY]], {
          fill: '#FFF7D4', stroke: PAL.ink, lwPx: 2.4,
        });
      }, 'intro_divider');
    }
    X.save();
    const py = 842 + (1 - presIn) * 34 + (1 - presOut) * 42;
    const pScale = lerp(0.88, 1, presIn) * lerp(0.86, 1, presOut);
    X.translate(W / 2, py);
    X.transform(1, 0, -0.10, 1, 0, 0);
    X.scale(pScale, pScale);
    X.globalAlpha *= presA;
    X.font = '600 62px Fredoka, "Arial Rounded MT Bold", sans-serif';
    X.textAlign = 'center'; X.textBaseline = 'middle'; X.lineJoin = 'round';
    X.fillStyle = '#240E1A'; X.fillText(cfg.presents, 3, 6);
    X.lineWidth = 10; X.strokeStyle = PAL.ink; X.strokeText(cfg.presents, 0, 0);
    X.fillStyle = linGrad(0, -28, 0, 28, [[0, '#FFFDF2'], [0.55, '#FFE8A0'], [1, '#E5B24C']]);
    X.fillText(cfg.presents, 0, 0);
    X.restore();
  }

  if (hasTitle) _introDrawTitleCard(lt, cfg, tm);

  const sparkles = [
    { at: tm.ribbonA + 0.04, x: 645, y: 292, r: 28 },
    { at: tm.ribbonA + 0.22, x: 1292, y: 318, r: 24 },
    { at: tm.ribbonB - 0.14, x: 560, y: 540, r: 22 },
    { at: tm.ribbonB, x: 1364, y: 532, r: 25 },
    { at: tm.presAt + 0.14, x: 960, y: 186, r: 34 },
    { at: tm.presAt + 0.55, x: 690, y: 818, r: 19 },
    { at: tm.presAt + 0.72, x: 1235, y: 826, r: 21 },
  ];
  if (hasTitle) {
    sparkles.push(
      { at: tm.cardAt + 0.22, x: 345, y: 446, r: 30 },
      { at: tm.cardAt + 0.42, x: 1575, y: 446, r: 28 },
      { at: tm.cardAt + 0.72, x: 1560, y: 836, r: 24 },
      { at: tm.cardAt + 0.94, x: 360, y: 836, r: 24 },
      { at: tm.cardGlint2A + 0.25, x: 960, y: 404, r: 26 },
    );
  }
  for (let i = 0; i < sparkles.length; i++) {
    const sp = sparkles[i], age = lt - sp.at;
    if (age < 0 || age > 1.35) continue;
    const pop = Math.pow(Math.sin(clamp(age / 1.35) * Math.PI), 0.65);
    _introSparkle(sp.x, sp.y, sp.r * pop, age * 1.4 + i, pop * 0.95);
  }

  camEnd();
}

// =====================================================================================
// STYLE 2: HAND-DRAWN GOUACHE STORYBOOK EDITION (1:1 Mirror of the Classic Crest)
// Same iconic composition, emblem, laurels, film reels, ribbon, typography, title card,
// and 10 s choreography — rendered in matte opaque gouache pigments, sketchy double-pass
// colored-pencil linework, clipped dry-brush hatch tooth, and cold-press watercolor paper.
// =====================================================================================

const SB_PAL = {
  ink: '#482937',        // warm colored-pencil plum-brown
  inkSoft: '#633C4D',
  bgCenter: '#60384C',   // dusty velvet plum gouache
  bgMid: '#432537',
  bgDeep: '#2D1826',
  bgEdge: '#20101B',
  velvetLt: '#A9465D',   // matte dusty crimson-berry gouache
  velvetMid: '#7D2E44',
  velvetDk: '#521C2E',
  ochreLt: '#F6DF9C',    // warm buttercream-ochre gouache
  ochreMid: '#DFAF58',
  ochreDk: '#B07D34',
  ochreDeep: '#8A5E25',
  cream: '#FBF1D6',
  ribbonTop: '#F7E3AC',
  ribbonMid: '#E4B865',
  ribbonBot: '#C5903D',
  trimBerry: '#8C334B',
  cardLt: '#683047',     // matte plum-berry gouache title card
  cardMid: '#492035',
  cardDk: '#311425',
};

let _SB_PAPER_CV = null, _SB_HATCH_CV = null;
const _SB_HATCH_PATS = new WeakMap();

function _sbPaperCanvas() {
  if (_SB_PAPER_CV) return _SB_PAPER_CV;
  const cv = document.createElement('canvas');
  cv.width = 480; cv.height = 270;
  const c = cv.getContext('2d'), id = c.createImageData(480, 270), d = id.data, r = mulberry(77);
  for (let y = 0; y < 270; y++) {
    for (let x = 0; x < 480; x++) {
      const i = (y * 480 + x) * 4;
      const tooth = (r() - 0.5) * 34 + Math.sin(x * 0.19 + y * 0.11) * 7;
      const warm = tooth > 0 ? 1 : 0;
      d[i] = warm ? 250 : 62;
      d[i + 1] = warm ? 238 : 42;
      d[i + 2] = warm ? 214 : 48;
      d[i + 3] = Math.min(42, Math.abs(Math.round(tooth)));
    }
  }
  c.putImageData(id, 0, 0);
  // Subtle dry-brush horizontal watercolor paper fibers
  c.strokeStyle = 'rgba(248, 232, 204, 0.07)';
  c.lineWidth = 1;
  for (let i = 0; i < 80; i++) {
    const x = r() * 480, y = r() * 270, len = 18 + r() * 58;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + len, y + (r() - 0.5) * 4); c.stroke();
  }
  _SB_PAPER_CV = cv;
  return cv;
}

function _sbHatchPattern() {
  if (_isVectorCtx()) return null;
  if (!_SB_HATCH_CV) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    const c = cv.getContext('2d'), r = mulberry(131);
    for (let i = 0; i < 185; i++) {
      const x = r() * 128, y = r() * 128, len = 10 + r() * 24;
      c.strokeStyle = i % 3 === 0 ? 'rgba(255,248,228,0.18)' : 'rgba(56,28,42,0.13)';
      c.lineWidth = 0.9 + r() * 1.4;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + len * 0.85, y - len * 0.50); c.stroke();
    }
    _SB_HATCH_CV = cv;
  }
  let pat = _SB_HATCH_PATS.get(X);
  if (!pat) { pat = X.createPattern(_SB_HATCH_CV, 'repeat'); _SB_HATCH_PATS.set(X, pat); }
  return pat;
}

// Hand-drawn gouache shape: fills with opaque pigment + clipped dry-brush hatch tooth + double-pass sketchy pencil ink.
function _sbGouacheShape(pts, { fill, stroke = SB_PAL.ink, lwPx = 3.5, smooth = false, closed = true, hatch = true, sketch = true } = {}) {
  if (!pts || pts.length < 2) return;
  tracePath(pts, closed, smooth);
  if (fill) {
    X.fillStyle = fill;
    X.fill();
    if (hatch) {
      const pat = _sbHatchPattern();
      if (pat) {
        X.save(); X.clip(); X.fillStyle = pat;
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (const [px, py] of pts) {
          if (px < minX) minX = px; if (px > maxX) maxX = px;
          if (py < minY) minY = py; if (py > maxY) maxY = py;
        }
        X.fillRect(minX - 12, minY - 12, (maxX - minX) + 24, (maxY - minY) + 24);
        X.restore();
      }
    }
  }
  if (stroke !== null) {
    const sc = pxScale();
    X.save();
    X.strokeStyle = stroke; X.lineJoin = 'round'; X.lineCap = 'round';
    X.lineWidth = lwPx / sc;
    X.stroke();
    if (sketch) {
      // Secondary slightly offset hand-drawn colored-pencil sketch pass
      X.globalAlpha *= 0.36;
      X.lineWidth = (lwPx * 0.62) / sc;
      X.translate(1.8 / sc, -1.3 / sc);
      X.stroke();
    }
    X.restore();
  }
}

function _sbGouacheCircle(cx, cy, r, { fill, stroke = SB_PAL.ink, lwPx = 3.5, hatch = true, sketch = true } = {}) {
  // Use a 28-point hand-wobbled polygon instead of a mathematically sterile arc so it feels hand-drawn!
  const pts = [];
  const n = 28;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const wobR = r + (hash(i * 13.7 + r * 0.31) - 0.5) * Math.min(3.2, r * 0.022);
    pts.push([cx + Math.cos(a) * wobR, cy + Math.sin(a) * wobR]);
  }
  _sbGouacheShape(pts, { fill, stroke, lwPx, smooth: 0.85, closed: true, hatch, sketch });
}

function _sbLaurelSide(side, openK) {
  if (openK <= 0.01) return;
  X.save();
  X.scale(side, 1);
  const spread = lerp(0.55, 1, openK);
  const stem = [
    [125 * spread, 152],
    [198 * spread, 110],
    [244 * spread, 34],
    [248 * spread, -58],
    [214 * spread, -138],
    [152 * spread, -184],
  ];
  taperStroke(stem, { w0: 9.5, wMid: 6.8, w1: 3.2, fill: SB_PAL.ochreDk, stroke: SB_PAL.ink, outlinePx: 2.3, smooth: true });
  const leaves = [
    { x: 162, y: 126, a: -0.35, s: 1.0 },
    { x: 210, y: 78, a: -0.62, s: 1.05 },
    { x: 238, y: 16, a: -1.05, s: 1.1 },
    { x: 242, y: -48, a: -1.48, s: 1.05 },
    { x: 222, y: -110, a: -1.92, s: 0.96 },
    { x: 180, y: -158, a: -2.32, s: 0.86 },
  ];
  for (let i = 0; i < leaves.length; i++) {
    const lf = leaves[i];
    const lk = backOut(clamp((openK * 1.45) - i * 0.12, 0, 1));
    if (lk <= 0.02) continue;
    for (const pair of [-1, 1]) {
      X.save();
      X.translate(lf.x * spread, lf.y);
      X.rotate(lf.a + pair * 0.56);
      X.scale(lf.s * lk, lf.s * lk);
      const pts = [[0, 0], [16, -12], [38, -6], [48, 0], [38, 6], [16, 12]];
      _sbGouacheShape(pts, {
        fill: pair > 0 ? SB_PAL.ochreLt : SB_PAL.ochreMid,
        stroke: SB_PAL.ink, lwPx: 2.3, smooth: 0.7,
      });
      line([[6, 0], [38, 0]], { stroke: 'rgba(72,41,55,0.38)', lwPx: 1.2 });
      X.restore();
    }
  }
  X.restore();
}

function _sbDrawCrest(lt, cfg, tm, crestPop, ribbonOpen, glintK) {
  const breath = 1 + 0.012 * Math.sin(lt * 3.1) * ease(seg(lt, tm.ribbonB, tm.ribbonB + 0.7));
  X.save();
  X.scale(crestPop * breath, crestPop * (2 - breath));

  // Chalky warm gouache halo behind crest
  const glow = radGrad(0, 0, 20, 340, [[0, 'rgba(246,223,156,.30)'], [0.6, 'rgba(223,175,88,.10)'], [1, 'rgba(223,175,88,0)']]);
  X.fillStyle = glow; X.beginPath(); X.arc(0, 0, 340, 0, TAU); X.fill();

  // Identical laurel wreaths in matte ochre gouache & sketchy pencil ink
  const laurelK = ease(seg(lt, tm.laurelA, tm.laurelB));
  withBoil(0.85, () => {
    _sbLaurelSide(-1, laurelK);
    _sbLaurelSide(1, laurelK);
  }, 'sb_laurels');

  // Identical top crown star in hand-drawn matte ochre gouache
  const starPop = spring(lt, tm.starAt, { freq: 2.8, damp: 0.44 });
  if (starPop > 0.01) {
    X.save();
    X.translate(0, -238);
    X.scale(starPop, starPop);
    X.rotate(Math.sin(lt * 1.8) * 0.04);
    const sFill = linGrad(0, -48, 0, 48, [[0, SB_PAL.cream], [0.45, SB_PAL.ochreLt], [1, SB_PAL.ochreDk]]);
    withBoil(0.85, () => {
      _sbGouacheShape(starPts(0, 0, 46, 0.44, 5, -Math.PI / 2), { fill: sFill, stroke: SB_PAL.ink, lwPx: 4.6 });
      _sbGouacheShape(starPts(0, 0, 22, 0.44, 5, -Math.PI / 2), { fill: 'rgba(251,241,214,.55)', stroke: null, hatch: false, sketch: false });
    }, 'sb_crown_star');
    X.restore();
  }

  // Identical outer scalloped medallion, bezel ring, 16 rivets, and inner crimson velvet shield — hand-drawn in gouache!
  withBoil(0.95, () => {
    const outerPts = [];
    const lobes = 32;
    for (let i = 0; i < lobes * 2; i++) {
      const a = (i / (lobes * 2)) * TAU - Math.PI / 2;
      const r = (i % 2 === 0 ? 214 : 204) + (hash(i * 7.3) - 0.5) * 2.4;
      outerPts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    const brassOuter = linGrad(-190, -210, 190, 210, [[0, SB_PAL.ochreLt], [0.38, SB_PAL.ochreMid], [0.72, SB_PAL.ochreDk], [1, SB_PAL.ochreLt]]);
    _sbGouacheShape(outerPts, { fill: brassOuter, stroke: SB_PAL.ink, lwPx: 5.8, smooth: 0.45 });

    const ringGrad = linGrad(0, -195, 0, 195, [[0, SB_PAL.cream], [0.48, SB_PAL.ochreMid], [1, SB_PAL.ochreDeep]]);
    _sbGouacheCircle(0, 0, 190, { fill: ringGrad, stroke: SB_PAL.ink, lwPx: 4.5 });

    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      _sbGouacheCircle(Math.cos(a) * 174, Math.sin(a) * 174, 5.4, { fill: SB_PAL.cream, stroke: SB_PAL.ink, lwPx: 1.9, hatch: false, sketch: false });
    }

    const velvet = radGrad(0, -28, 15, 168, [[0, SB_PAL.velvetLt], [0.55, SB_PAL.velvetMid], [1, SB_PAL.velvetDk]]);
    _sbGouacheCircle(0, 0, 158, { fill: velvet, stroke: SB_PAL.ink, lwPx: 4.5 });
    _sbGouacheCircle(0, 0, 144, { fill: null, stroke: 'rgba(246,223,156,.58)', lwPx: 2.3, hatch: false, sketch: true });
  }, 'sb_medallion');

  // Identical inner sunburst + twin spinning film-reel sprockets & projector bridge in matte gouache
  X.save();
  X.beginPath(); X.arc(0, 0, 142, 0, TAU); X.clip();
  X.globalAlpha *= 0.20;
  for (let i = 0; i < 12; i++) {
    const a0 = (i / 12) * TAU + lt * 0.14;
    X.beginPath(); X.moveTo(0, -35); X.arc(0, -35, 190, a0, a0 + TAU / 24); X.closePath();
    X.fillStyle = SB_PAL.ochreLt; X.fill();
  }
  X.globalAlpha = 1;
  const reelY = -78;
  withBoil(0.7, () => {
    for (const sx of [-42, 42]) {
      X.save();
      X.translate(sx, reelY);
      X.rotate(lt * (sx < 0 ? 1.1 : -1.1));
      _sbGouacheCircle(0, 0, 26, { fill: SB_PAL.ochreMid, stroke: SB_PAL.ink, lwPx: 3.3 });
      _sbGouacheCircle(0, 0, 7, { fill: SB_PAL.velvetDk, stroke: SB_PAL.ink, lwPx: 2, hatch: false, sketch: false });
      for (let h = 0; h < 5; h++) {
        const a = (h / 5) * TAU;
        circle(Math.cos(a) * 15, Math.sin(a) * 15, 4.6, { fill: SB_PAL.velvetDk, stroke: null });
      }
      X.restore();
    }
    _sbGouacheShape([[-24, reelY + 12], [24, reelY + 12], [18, reelY + 26], [-18, reelY + 26]], { fill: SB_PAL.ochreLt, stroke: SB_PAL.ink, lwPx: 2.7 });
  }, 'sb_reels');
  X.restore();

  // Identical "SAFADI" bold wordmark with matte gouache warmth & sketchy double-pass contour
  X.save();
  const wordPop = spring(lt, tm.wordAt, { freq: 2.7, damp: 0.46 });
  const ws = lerp(0.55, 1, wordPop);
  X.scale(ws, ws);
  X.font = '700 104px "Luckiest Guy", Impact, sans-serif';
  X.textAlign = 'center'; X.textBaseline = 'middle'; X.lineJoin = 'round';
  const wy = 14;
  X.fillStyle = '#361A28';
  for (let d = 8; d >= 1; d--) X.fillText(cfg.brandTop, d * 0.65, wy + d * 1.0);
  X.lineWidth = 14; X.strokeStyle = SB_PAL.ink; X.strokeText(cfg.brandTop, 0, wy);
  X.fillStyle = linGrad(0, wy - 48, 0, wy + 46, [[0, SB_PAL.cream], [0.42, SB_PAL.ochreLt], [0.76, SB_PAL.ochreMid], [1, SB_PAL.ochreDk]]);
  X.fillText(cfg.brandTop, 0, wy);
  // Subtle offset pencil hatch edge on wordmark
  X.save();
  X.globalAlpha *= 0.24;
  X.lineWidth = 2.4; X.strokeStyle = SB_PAL.ink;
  X.strokeText(cfg.brandTop, 2.2, wy - 1.8);
  X.restore();
  X.restore();

  // Identical sweeping curved swallowtail ribbon ("ANIMATION STUDIO") in hand-drawn gouache
  if (ribbonOpen > 0.01) {
    const rw = lerp(70, 326, ribbonOpen), ry = 104, rh = 34;
    withBoil(0.9, () => {
      for (const side of [-1, 1]) {
        const tailOut = ease(seg(ribbonOpen, 0.35, 1));
        if (tailOut <= 0.01) continue;
        const tx0 = side * (rw - 36), tx1 = side * (rw + 72 * tailOut);
        const tailPts = [[tx0, ry + 8], [tx1, ry + 16], [tx1 - side * 24 * tailOut, ry + 40], [tx1, ry + 64], [tx0, ry + 56]];
        _sbGouacheShape(tailPts, { fill: linGrad(0, ry + 8, 0, ry + 64, [[0, SB_PAL.ochreMid], [1, SB_PAL.ochreDeep]]), stroke: SB_PAL.ink, lwPx: 4.5 });
        _sbGouacheShape([[tx0, ry + rh - 2], [tx0 - side * 26, ry + rh + 14], [tx0, ry + 56]], { fill: SB_PAL.velvetDk, stroke: SB_PAL.ink, lwPx: 3.5 });
      }
      const arch = 14;
      const topEdge = [[-rw, ry - rh + arch], [-rw * 0.5, ry - rh + arch * 0.2], [0, ry - rh], [rw * 0.5, ry - rh + arch * 0.2], [rw, ry - rh + arch]];
      const botEdge = [[rw, ry + rh + arch], [rw * 0.5, ry + rh + arch * 0.2], [0, ry + rh], [-rw * 0.5, ry + rh + arch * 0.2], [-rw, ry + rh + arch]];
      _sbGouacheShape([...topEdge, ...botEdge], {
        fill: linGrad(0, ry - rh, 0, ry + rh + arch, [[0, SB_PAL.ribbonTop], [0.48, SB_PAL.ribbonMid], [1, SB_PAL.ribbonBot]]),
        stroke: SB_PAL.ink, lwPx: 5, smooth: 0.4,
      });
      line(topEdge.map(([x, y]) => [x * 0.94, y + 7]), { stroke: SB_PAL.trimBerry, lwPx: 2.3, smooth: 0.4 });
      line(botEdge.slice().reverse().map(([x, y]) => [x * 0.94, y - 7]), { stroke: SB_PAL.trimBerry, lwPx: 2.3, smooth: 0.4 });
    }, 'sb_ribbon');

    const txtA = ease(seg(ribbonOpen, 0.48, 0.95));
    if (txtA > 0.01) {
      X.save();
      X.globalAlpha *= txtA;
      X.font = '700 38px Fredoka, "Arial Rounded MT Bold", sans-serif';
      X.textAlign = 'center'; X.textBaseline = 'middle';
      _introTrackedText(cfg.brandBottom, 0, ry + 5, 4.5, (ch, gx, gy) => {
        const u = clamp(gx / 310, -1, 1);
        const yCurve = gy + u * u * 11;
        X.fillStyle = 'rgba(251,241,214,.62)'; X.fillText(ch, gx, yCurve + 2.2);
        X.fillStyle = SB_PAL.ink; X.fillText(ch, gx, yCurve);
      });
      X.restore();
    }
  }

  // Soft chalky dry-brush sheen sweep (softer, warmer than digital metallic glint)
  if (glintK > 0 && glintK < 1) {
    X.save();
    X.beginPath();
    X.arc(0, 0, 205, 0, TAU);
    if (ribbonOpen > 0.01) {
      const rw = lerp(70, 326, ribbonOpen), ry = 104, rh = 34, arch = 14;
      X.moveTo(-rw, ry - rh + arch);
      X.quadraticCurveTo(0, ry - rh - 4, rw, ry - rh + arch);
      X.lineTo(rw, ry + rh + arch);
      X.quadraticCurveTo(0, ry + rh - 4, -rw, ry + rh + arch);
      X.closePath();
    }
    X.clip();
    const gx = lerp(-360, 360, glintK);
    const band = linGrad(gx - 85, -140, gx + 85, 140, [
      [0, 'rgba(251,241,214,0)'], [0.44, 'rgba(251,241,214,.22)'],
      [0.5, 'rgba(255,250,235,.40)'], [0.56, 'rgba(251,241,214,.22)'], [1, 'rgba(251,241,214,0)'],
    ]);
    X.globalCompositeOperation = 'screen';
    X.fillStyle = band;
    X.fillRect(-380, -230, 760, 460);
    X.restore();
  }

  X.restore();
}

function _sbDrawTitleCard(lt, cfg, tm) {
  const tStart = tm.cardAt, age = lt - tStart;
  if (age < 0) return;
  const cardPop = spring(lt, tStart, { freq: 2.25, damp: 0.56 });
  const alpha = clamp(ease(seg(age, 0, 0.34)));
  if (alpha <= 0.01) return;

  X.save();
  X.translate(W / 2, 642);
  const sc = lerp(0.82, 1, cardPop);
  X.scale(sc, sc);
  X.globalAlpha *= alpha;

  const boxW = 1340, boxH = 440;
  const x0 = -boxW / 2, y0 = -boxH / 2;

  withBoil(0.9, () => {
    X.save();
    X.fillStyle = 'rgba(26,12,22,.38)';
    X.beginPath(); X.roundRect(x0 + 10, y0 + 14, boxW, boxH, 34); X.fill();
    X.restore();

    // Matte plum-berry gouache card interior with clipped colored-pencil hatch tooth
    const frameBg = radGrad(0, -24, 30, boxW * 0.62, [[0, SB_PAL.cardLt], [0.65, SB_PAL.cardMid], [1, SB_PAL.cardDk]]);
    X.fillStyle = frameBg;
    X.beginPath(); X.roundRect(x0, y0, boxW, boxH, 30); X.fill();
    const pat = _sbHatchPattern();
    if (pat) {
      X.save(); X.clip(); X.fillStyle = pat; X.fillRect(x0, y0, boxW, boxH); X.restore();
    }
    // Sketchy double-pass colored-pencil borders
    X.lineWidth = 7.5; X.strokeStyle = SB_PAL.ink; X.stroke();
    X.save(); X.globalAlpha *= 0.35; X.lineWidth = 4; X.translate(2.2, -1.6); X.stroke(); X.restore();

    const goldStroke = linGrad(x0, y0, x0 + boxW, y0 + boxH, [[0, SB_PAL.ochreLt], [0.5, SB_PAL.ochreMid], [1, SB_PAL.ochreLt]]);
    X.beginPath(); X.roundRect(x0 + 14, y0 + 14, boxW - 28, boxH - 28, 22);
    X.lineWidth = 4.6; X.strokeStyle = goldStroke; X.stroke();
    X.save(); X.globalAlpha *= 0.38; X.lineWidth = 2.4; X.translate(-1.8, 1.5); X.stroke(); X.restore();

    X.beginPath(); X.roundRect(x0 + 26, y0 + 26, boxW - 52, boxH - 52, 15);
    X.lineWidth = 1.9; X.strokeStyle = 'rgba(246,223,156,.46)'; X.stroke();

    // Identical 4 Art-Deco corner diamonds rendered in gouache
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        const cx = sx * (boxW / 2 - 26), cy = sy * (boxH / 2 - 26);
        _sbGouacheShape([[cx, cy - 11], [cx + 11, cy], [cx, cy + 11], [cx - 11, cy]], { fill: SB_PAL.ochreLt, stroke: SB_PAL.ink, lwPx: 2.5, hatch: false });
      }
    }
  }, 'sb_title_frame');

  const hasSub = Boolean(cfg.subtitle);
  if (hasSub) {
    X.save();
    X.globalAlpha *= ease(seg(age, 0.14, 0.45));
    X.font = '700 30px Fredoka, sans-serif';
    X.textAlign = 'center'; X.textBaseline = 'middle';
    _introTrackedText(cfg.subtitle.toUpperCase(), 0, -118, 5, (ch, gx, gy) => {
      X.lineWidth = 6; X.strokeStyle = SB_PAL.ink; X.lineJoin = 'round';
      X.strokeText(ch, gx, gy);
      X.fillStyle = SB_PAL.ochreLt;
      X.fillText(ch, gx, gy);
    });
    X.restore();
  }

  const maxW = boxW - 140;
  let fontSize = 86;
  let lines = _introWrapTitle(cfg.title, maxW, `700 ${fontSize}px "Luckiest Guy", Impact, sans-serif`);
  while (lines.length > 2 && fontSize > 52) {
    fontSize -= 6;
    lines = _introWrapTitle(cfg.title, maxW, `700 ${fontSize}px "Luckiest Guy", Impact, sans-serif`);
  }
  X.font = `700 ${fontSize}px "Luckiest Guy", Impact, sans-serif`;
  for (const ln of lines) {
    const w = X.measureText(ln).width;
    if (w > maxW) {
      fontSize = Math.max(46, Math.floor(fontSize * (maxW / w)));
      X.font = `700 ${fontSize}px "Luckiest Guy", Impact, sans-serif`;
    }
  }

  const lineH = fontSize * 1.18, centerY = hasSub ? 10 : -4;
  const titlePop = spring(lt, tStart + 0.12, { freq: 2.5, damp: 0.5 });
  X.save();
  const ts = lerp(0.84, 1, titlePop);
  X.scale(ts, ts);
  X.textAlign = 'center'; X.textBaseline = 'middle'; X.lineJoin = 'round';
  for (let i = 0; i < lines.length; i++) {
    const ly = centerY + (i - (lines.length - 1) / 2) * lineH;
    X.fillStyle = '#321626';
    for (let d = 6; d >= 1; d--) X.fillText(lines[i], d * 0.6, ly + d * 1.0);
    X.lineWidth = 12; X.strokeStyle = SB_PAL.ink; X.strokeText(lines[i], 0, ly);
    X.fillStyle = linGrad(0, ly - fontSize * 0.5, 0, ly + fontSize * 0.45, [[0, SB_PAL.cream], [0.5, SB_PAL.ochreLt], [1, SB_PAL.ochreMid]]);
    X.fillText(lines[i], 0, ly);
  }
  X.restore();

  const ruleK = ease(seg(age, 0.25, 0.72));
  if (ruleK > 0.01) {
    const ry = 142, half = 260 * ruleK;
    withBoil(0.75, () => {
      taperStroke([[-half, ry], [0, ry], [half, ry]], { w0: 1.5, wMid: 6, w1: 1.5, fill: SB_PAL.ochreLt, stroke: SB_PAL.ink, outlinePx: 1.7 });
      _sbGouacheShape([[0, ry - 9], [10, ry], [0, ry + 9], [-10, ry]], { fill: SB_PAL.cream, stroke: SB_PAL.ink, lwPx: 2.3, hatch: false });
    }, 'sb_card_rule');
  }

  const tg1 = seg(lt, tm.cardGlintA, tm.cardGlintB);
  const tg2 = seg(lt, tm.cardGlint2A, tm.cardGlint2B);
  const tGlint = tg1 > 0 && tg1 < 1 ? tg1 : (tg2 > 0 && tg2 < 1 ? tg2 : -1);
  if (tGlint > 0 && tGlint < 1) {
    X.save();
    X.beginPath(); X.roundRect(x0 + 14, y0 + 14, boxW - 28, boxH - 28, 22); X.clip();
    const gx = lerp(x0 - 200, x0 + boxW + 200, tGlint);
    X.globalCompositeOperation = 'screen';
    X.fillStyle = linGrad(gx - 120, y0, gx + 120, y0 + boxH, [[0, 'rgba(251,241,214,0)'], [0.5, 'rgba(251,241,214,.28)'], [1, 'rgba(251,241,214,0)']]);
    X.fillRect(x0, y0, boxW, boxH);
    X.restore();
  }

  X.restore();
}

function _paintStorybookIntroBody(lt, D, cfg, tm, hasTitle, extraZoom = 0) {
  const camZoom = lerp(0.97, 1.038, ease(seg(lt, 0, D))) + extraZoom;
  camBegin(W / 2, H / 2, camZoom, Math.sin(lt * 0.6) * 0.004);

  // 1. Matte dusty velvet-plum gouache backdrop (warmer, chalkier, softer than classic's glossy dark plum)
  const bg = radGrad(W / 2, H * 0.46, 40, W * 0.68, [
    [0, SB_PAL.bgCenter], [0.42, SB_PAL.bgMid], [0.82, SB_PAL.bgDeep], [1, SB_PAL.bgEdge],
  ]);
  X.fillStyle = bg;
  X.fillRect(-100, -100, W + 200, H + 200);
  const bgPat = _sbHatchPattern();
  if (bgPat) {
    X.save(); X.globalAlpha *= 0.55; X.fillStyle = bgPat; X.fillRect(-100, -100, W + 200, H + 200); X.restore();
  }

  // 2. Identical 24 rotating Art-Deco Sunbeams painted in soft matte buttercream-ochre gouache
  const rayFade = ease(seg(lt, 0.05, Math.max(0.85, tm.irisInEnd + 0.35)));
  const rayCx = W / 2, rayCy = hasTitle ? lerp(445, 360, ease(seg(lt, tm.liftA, tm.liftB))) : 445;
  X.save();
  X.translate(rayCx, rayCy);
  X.rotate(lt * 0.08);
  const rayCount = 24;
  for (let i = 0; i < rayCount; i++) {
    const a0 = (i / rayCount) * TAU;
    const width = (i % 2 === 0 ? 0.42 : 0.24) * (TAU / rayCount);
    const rg = radGrad(0, 0, 40, 1280, [
      [0, i % 2 === 0 ? `rgba(246,223,156,${0.22 * rayFade})` : `rgba(251,241,214,${0.13 * rayFade})`],
      [0.55, i % 2 === 0 ? `rgba(223,175,88,${0.10 * rayFade})` : `rgba(223,175,88,${0.05 * rayFade})`],
      [1, 'rgba(223,175,88,0)'],
    ]);
    X.beginPath(); X.moveTo(0, 0); X.arc(0, 0, 1280, a0, a0 + width); X.closePath();
    X.fillStyle = rg; X.fill();
  }
  X.restore();

  // Hand-sketched double art-deco framing border (with subtle boil)
  const borderA = 0.34 * ease(seg(lt, 0.4, 1.15));
  if (borderA > 0.01) {
    withBoil(0.9, () => {
      X.save(); X.globalAlpha *= borderA;
      shape([[48, 44], [W - 48, 44], [W - 48, H - 44], [48, H - 44]], { fill: null, stroke: SB_PAL.ochreLt, lwPx: 2.6 });
      shape([[58, 54], [W - 58, 54], [W - 58, H - 54], [58, H - 54]], { fill: null, stroke: SB_PAL.ochreLt, lwPx: 1.3 });
      X.restore();
    }, 'sb_frame_border');
  }

  // 3. Soft chalky painted dust motes
  for (let i = 0; i < 28; i++) {
    const seed = i + 1;
    const bx = hash(seed * 3.7) * W;
    const by = ((hash(seed * 7.3) * H - lt * (16 + hash(seed * 11.1) * 24)) % H + H) % H;
    const br = 2.8 + hash(seed * 5.9) * 6.5;
    const twinkle = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(lt * (2.2 + hash(seed * 2.3) * 3) + seed * 1.9), 2);
    const ma = (0.16 + hash(seed * 13.7) * 0.24) * twinkle * rayFade;
    X.fillStyle = `rgba(251,241,214,${ma.toFixed(3)})`;
    X.beginPath(); X.arc(bx, by, br, 0, TAU); X.fill();
  }

  // 4. Identical Centerpiece Crest (lifted into top hallmark when revealing episode title)
  const liftK = hasTitle ? ease(seg(lt, tm.liftA, tm.liftB)) : 0;
  const crestY = lerp(438, 198, liftK), crestScale = lerp(1.0, 0.43, liftK);
  const crestPop = spring(lt, tm.crestAt, { freq: 2.3, damp: 0.48 });
  const ribbonOpen = backOut(seg(lt, tm.ribbonA, tm.ribbonB));
  const glint1 = seg(lt, tm.glint1A, tm.glint1B), glint2 = seg(lt, tm.glint2A, tm.glint2B);
  const glintK = glint1 > 0 && glint1 < 1 ? glint1 : (glint2 > 0 && glint2 < 1 ? glint2 : -1);

  if (crestPop > 0.01) {
    // Softer matte chalky glow (lighter bloom than classic's glossy sheen)
    bloom(() => {
      X.save(); X.translate(W / 2, crestY); X.scale(crestScale, crestScale);
      _sbDrawCrest(lt, cfg, tm, crestPop, ribbonOpen, glintK);
      X.restore();
    }, { radius: 20, strength: 0.22 });
  }

  // 5. Identical Filigree divider + "proudly presents" rendered in hand-drawn matte gouache
  const presIn = spring(lt, tm.presAt, { freq: 2.4, damp: 0.55 });
  const presOut = hasTitle ? 1 - ease(seg(lt, tm.presOutA, tm.presOutB)) : 1;
  const presA = clamp(ease(seg(lt, tm.presAt - 0.04, tm.presAt + 0.36)) * presOut);
  if (presA > 0.01) {
    const ruleK = ease(seg(lt, tm.ruleA, tm.ruleB)) * presOut;
    const ruleY = 762;
    if (ruleK > 0.01) {
      const half = 310 * ruleK;
      withBoil(0.8, () => {
        taperStroke([[W / 2 - half, ruleY], [W / 2, ruleY], [W / 2 + half, ruleY]], {
          w0: 1.6, wMid: 6.5, w1: 1.6, fill: SB_PAL.ochreLt, stroke: SB_PAL.ink, outlinePx: 1.9,
        });
        const ds = 11 * ruleK;
        _sbGouacheShape([[W / 2, ruleY - ds], [W / 2 + ds * 1.15, ruleY], [W / 2, ruleY + ds], [W / 2 - ds * 1.15, ruleY]], {
          fill: SB_PAL.cream, stroke: SB_PAL.ink, lwPx: 2.5, hatch: false,
        });
      }, 'sb_divider');
    }
    X.save();
    const py = 842 + (1 - presIn) * 34 + (1 - presOut) * 42;
    const pScale = lerp(0.88, 1, presIn) * lerp(0.86, 1, presOut);
    X.translate(W / 2, py);
    X.transform(1, 0, -0.10, 1, 0, 0);
    X.scale(pScale, pScale);
    X.globalAlpha *= presA;
    X.font = '600 62px Fredoka, "Arial Rounded MT Bold", sans-serif';
    X.textAlign = 'center'; X.textBaseline = 'middle'; X.lineJoin = 'round';
    X.fillStyle = '#321626'; X.fillText(cfg.presents, 3, 6);
    X.lineWidth = 10; X.strokeStyle = SB_PAL.ink; X.strokeText(cfg.presents, 0, 0);
    X.fillStyle = linGrad(0, -28, 0, 28, [[0, SB_PAL.cream], [0.55, SB_PAL.ochreLt], [1, SB_PAL.ochreMid]]);
    X.fillText(cfg.presents, 0, 0);
    X.restore();
  }

  // 6. Identical Episode Title Card in hand-drawn gouache
  if (hasTitle) _sbDrawTitleCard(lt, cfg, tm);

  // 7. Identical beat-timed Sparkle Pops rendered with warm pencil ink & gouache buttercream
  const sparkles = [
    { at: tm.ribbonA + 0.04, x: 645, y: 292, r: 28 },
    { at: tm.ribbonA + 0.22, x: 1292, y: 318, r: 24 },
    { at: tm.ribbonB - 0.14, x: 560, y: 540, r: 22 },
    { at: tm.ribbonB, x: 1364, y: 532, r: 25 },
    { at: tm.presAt + 0.14, x: 960, y: 186, r: 34 },
    { at: tm.presAt + 0.55, x: 690, y: 818, r: 19 },
    { at: tm.presAt + 0.72, x: 1235, y: 826, r: 21 },
  ];
  if (hasTitle) {
    sparkles.push(
      { at: tm.cardAt + 0.22, x: 345, y: 446, r: 30 },
      { at: tm.cardAt + 0.42, x: 1575, y: 446, r: 28 },
      { at: tm.cardAt + 0.72, x: 1560, y: 836, r: 24 },
      { at: tm.cardAt + 0.94, x: 360, y: 836, r: 24 },
      { at: tm.cardGlint2A + 0.25, x: 960, y: 404, r: 26 },
    );
  }
  for (let i = 0; i < sparkles.length; i++) {
    const sp = sparkles[i], age = lt - sp.at;
    if (age < 0 || age > 1.35) continue;
    const pop = Math.pow(Math.sin(clamp(age / 1.35) * Math.PI), 0.65);
    _introSparkle(sp.x, sp.y, sp.r * pop, age * 1.4 + i, pop * 0.92, SB_PAL.cream, SB_PAL.ink);
  }

  camEnd();

  // Global cold-press watercolor paper tooth + soft matte painterly vignette
  if (!_isVectorCtx()) {
    X.save();
    X.globalAlpha *= 0.55;
    X.drawImage(_sbPaperCanvas(), 0, 0, W, H);
    X.restore();
  }
  const vig = radGrad(W / 2, H / 2, H * 0.46, W * 0.68, [[0, 'rgba(56,28,44,0)'], [1, 'rgba(42,20,34,0.28)']]);
  X.fillStyle = vig; X.fillRect(0, 0, W, H);
}

// =====================================================================================
// UNIFIED DISPATCHER & SCENE PREPENDER
// =====================================================================================

function _paintIntroByStyle(lt, D, cfg, tm, hasTitle, extraZoom = 0) {
  if (cfg.style === 'storybook') _paintStorybookIntroBody(lt, D, cfg, tm, hasTitle, extraZoom);
  else _paintClassicIntroBody(lt, D, cfg, tm, hasTitle, extraZoom);
}

// Main shot painter: renders one full 1920x1080 frame of either Classic or Storybook intro.
// When `nextShotFn` is supplied (prepended scene) OR `_INTRO_NEXT_CLIP` is set (Movie Composer),
// performs a smooth optical cross-dissolve directly into the main scene's opening frame!
function drawStudioIntro(t, lt, dur, opt = {}, nextShotFn = null, nextShotDur = 10) {
  const cfg = normalizeStudioIntro(opt === true ? {} : { ...opt, dur }) || { ...STUDIO_INTRO_DEFAULTS, dur: dur || STUDIO_INTRO_DEFAULTS.durCrest, showTitle: false, irisIn: true, irisOut: true };
  const D = dur || cfg.dur;
  const hasTitle = cfg.showTitle && Boolean(cfg.title);
  const tm = _introTiming(cfg, D);
  const isStory = cfg.style === 'storybook';

  // If running as a standalone bumper inside Movie Composer, dissolve directly into the next clip!
  let targetFn = nextShotFn, targetDur = nextShotDur, targetT = 0;
  if (!targetFn && _INTRO_NEXT_CLIP?.scene) {
    const nsc = _INTRO_NEXT_CLIP.scene;
    const nt = clamp(_INTRO_NEXT_CLIP.time ?? 0, 0, Math.max(0, nsc.duration - 1e-6));
    const nsh = shotAt(nsc, nt);
    targetFn = () => nsh.fn(nt, nt - nsh.t0, nsh.end - nsh.t0);
    targetDur = nsh.end - nsh.t0;
    targetT = nt;
  }

  const useDissolve = Boolean(targetFn) && cfg.transition === 'dissolve';
  const transDur = cfg.transitionDur ?? STUDIO_INTRO_DEFAULTS.transitionDur;
  const xfade = useDissolve ? ease(seg(lt, D - transDur, D)) : 0;

  if (xfade > 0.001) {
    // 1. Paint Shot 0 of the main scene underneath with a gentle welcoming settle zoom (1.026 → 1.000).
    const settleZoom = lerp(1.026, 1.0, easeOut(xfade));
    const savedT = T;
    T = targetT;
    X.save();
    camBegin(W / 2, H / 2, settleZoom, 0);
    try { targetFn(targetT, 0, targetDur); } finally { camEnd(); X.restore(); T = savedT; }
    applyGrade();
    flushOverlays();

    // Gentle warm exposure veil lifting off the main scene as it blooms into view.
    const veil = (1 - easeOut(xfade)) * 0.26;
    if (veil > 0.005) {
      X.save();
      X.fillStyle = isStory ? `rgba(38,20,32,${veil.toFixed(3)})` : `rgba(26,12,24,${veil.toFixed(3)})`;
      X.fillRect(0, 0, W, H);
      X.restore();
    }

    // 2. Dissolve the entire intro cleanly as one flattened offscreen layer with subtle forward drift.
    const introAlpha = clamp(1 - xfade);
    if (introAlpha > 0.005) {
      layer(() => _paintIntroByStyle(lt, D, cfg, tm, hasTitle, xfade * 0.05), { alpha: introAlpha, scale: 1 });
    }

    // 3. Soft golden optical-dissolve sheen peaking gracefully at mid-transition.
    const sheen = Math.sin(xfade * Math.PI) * (isStory ? 0.14 : 0.16);
    if (sheen > 0.005) {
      X.save();
      X.globalCompositeOperation = 'screen';
      X.fillStyle = radGrad(W / 2, H / 2, 40, W * 0.65, [
        [0, isStory ? `rgba(251,241,214,${sheen.toFixed(3)})` : `rgba(255,238,180,${sheen.toFixed(3)})`],
        [1, 'rgba(255,238,180,0)'],
      ]);
      X.fillRect(0, 0, W, H);
      X.restore();
    }
    grade({ warmth: (isStory ? 0.16 : 0.22) * (1 - xfade) });
    return;
  }

  _paintIntroByStyle(lt, D, cfg, tm, hasTitle, 0);
  grade({ warmth: isStory ? 0.16 : 0.22 });

  const irisCol = isStory ? '#20101B' : '#120810';
  // Classic cartoon iris-in & (when not dissolving) iris-out in screen space
  if (cfg.irisIn && lt < tm.irisInEnd + 0.04) {
    const k = easeOut(seg(lt, 0, tm.irisInEnd));
    iris(W / 2, H / 2, k * 1220, irisCol);
  }
  if (!useDissolve && cfg.irisOut && lt > D - 0.74) {
    const k = 1 - easeIn(seg(lt, D - 0.72, D - 0.06));
    iris(W / 2, H / 2, Math.max(0, k * 1220), irisCol);
  }
}

// Configure a standalone bumper scene's dynamic options (title, subtitle, dur) and refresh its duration/music.
function configureStandaloneIntro(sc, opt = {}) {
  if (!sc || !sc.isIntroScene) return sc;
  const merged = {
    style: sc.introStyle || 'classic',
    standalone: true,
    dur: STUDIO_INTRO_DEFAULTS.durStandalone,
    ...(sc._standaloneBase || {}),
    ...opt,
  };
  const cfg = normalizeStudioIntro(merged, null);
  sc.introConfig = cfg;
  sc.duration = cfg.dur;
  sc.music = cfg.music ? studioIntroMusic(cfg) : null;
  sc.bpm = sc.music?.bpm ?? (cfg.style === 'storybook' ? 104 : 112);
  sc.shots = [[0, function studioCrest(t, lt, dur) { drawStudioIntro(t, lt, dur, cfg); }]];
  return sc;
}

// Wrap a scene definition with the Studio intro (idempotent: stores original in def._base so toggling never double-wraps).
function applySceneIntro(def, opt) {
  if (!def) return def;
  if (!def._base) {
    def._base = {
      duration: def.duration,
      shots: def.shots.map(([t0, fn]) => [t0, fn]),
      drawFooter: def.drawFooter,
      intro: def.intro,
    };
  }
  const base = def._base;
  const cfg = normalizeStudioIntro(opt, def);
  if (!cfg) {
    def.duration = base.duration;
    def.shots = base.shots.map(([t0, fn]) => [t0, fn]);
    def.drawFooter = base.drawFooter;
    def.introOffset = 0;
    def.introMusic = null;
    def.introConfig = null;
    return def;
  }
  const offset = cfg.dur;
  const firstShot = base.shots[0];
  const firstShotFn = firstShot ? firstShot[1] : null;
  const firstShotDur = base.shots.length > 1 ? (base.shots[1][0] - firstShot[0]) : base.duration;
  const introShot = function studioIntro(t, lt, dur) {
    drawStudioIntro(t, lt, dur, cfg, firstShotFn, firstShotDur);
  };
  const useIrisIn = cfg.transition === 'iris' && cfg.irisOut;
  const isStory = cfg.style === 'storybook';
  const shiftedShots = base.shots.map(([t0, fn], idx) => {
    const wrapped = function (t, lt, dur) {
      const savedT = T;
      T = t - offset;
      let res;
      try { res = fn(t - offset, lt, dur); } finally { T = savedT; }
      if (idx === 0 && useIrisIn && lt < 0.72) {
        const k = easeOut(seg(lt, 0.04, 0.70));
        iris(W / 2, H / 2, k * 1220, isStory ? '#20101B' : '#120810');
      }
      return res;
    };
    try { Object.defineProperty(wrapped, 'name', { value: fn.name || 'shot' }); } catch {}
    return [t0 + offset, wrapped];
  });
  def.shots = [[0, introShot], ...shiftedShots];
  def.duration = +(base.duration + offset).toFixed(4);
  def.introOffset = offset;
  def.introConfig = cfg;
  def.introMusic = cfg.music ? studioIntroMusic(cfg) : null;
  if (typeof base.drawFooter === 'function') {
    def.drawFooter = (t, x, y, w, h) => {
      if (t >= offset) base.drawFooter(t - offset, x, y, w, h);
    };
  }
  return def;
}
