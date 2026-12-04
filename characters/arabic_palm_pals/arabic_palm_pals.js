// characters/arabic_palm_pals/arabic_palm_pals.js: Separate collection of squishy Arabic Palm Pals plushies in one character rig & panel:
//   - Layalina ('layalina' | 'layalina_cake' | 'cake') — 2×2 alternating yellow & pink square sponge cake wrapped in dark-chocolate topping (top, sides & bottom) with brown arms & feet
//   - Mashi    ('mashi' | 'microbus' | 'bus' | 'mashi_bus') — cheerful white microbus with roof rack, teal windshield banner, chrome grille & headlights
//
// arabicPalmPals(x, y, s, o) → anchors. (x, y) = floor point beneath the plushie (screen px), s = px per local unit.
// Convenience wrappers: layalinaCake, mashiBus.
// Local units: each plush is ~8.5–9.4 wide and ~8.4–9.6 tall (bean-filled base on y = 0).
// In a perspective set use s = ARABIC_PALM_PALS_UNIT * P.k(Z) (ARABIC_PALM_PALS_UNIT = 4.5 → ~40 world units tall).
//
// Options:
//   pal:    'layalina' | 'mashi' | 'all'  (aliases supported; grows as more Arabic Palm Pals join the group)
//   seed:   number (picks a pal when pal is omitted, and staggers auto-blink / bob phase)
//   Pose:   dy (+ down) · jump (units up) · sq (squash; − stretches) · rot · flip · sx · bounce (0..1 idle bob) · sway (0..1 gentle rock)
//   Limbs:  armL / armR (rad; +armL lifts left hand up, −armR lifts right hand up) · footL / footR (rad) · noArms · noFeet
//   Face:   eyes: 'open' | 'happy' | 'closed' | 'wink' | 'wide' | 'sparkle' | 'star' | 'sleepy'
//           lookX / lookY (−1..1) · blink (0..1 or false) · brows: 'none' | 'up' | 'worried' | 'angry'
//           mouth: 'smile' | 'grin' | 'laugh' | 'open' | 'o' | 'O' | 'flat' | 'frown' | 'cat' (works with lipFlap)
//           blush: true (default) | false | 0..1
//   Extras: emote: 'crescent' | 'heart' | 'spark' | '!' | '?' | 'music' | 'zzz' with emoteK (0..1)
//           sugar: 0..1 (Layalina: soft floating powdered-sugar / bakery sparkles)
//           jiggle: 0..1 (Layalina: squishy sponge wiggle)
//           drive: 0..1 (Mashi: glowing headlights & motion puff clouds)
//
// Returns screen anchors: { head, mouth, top, eyeL, eyeR, handL, handR, footL, footR, chest, center, bottom }

const ARABIC_PALM_PALS_UNIT = 4.5;
const ARABIC_PALM_PALS_LIST = ['layalina', 'mashi'];

const APP = {
  ink: '#352333',
  bead: '#1E1624',
  blush: '#F48996',
  mouthIn: '#7A2540',
  tongue: '#F58AA6',
  cream: '#FFFBF4',
  crescent: '#FFE27A',
  crescentDk: '#E8B641',
  // Layalina Square Cake (2×2 checkerboard golden-yellow & pink sponge with rich dark-chocolate caramelized top & bottom crust)
  layalinaSpongeLt: '#FBD772',
  layalinaSponge: '#F2B53E',
  layalinaSpongeDk: '#D68C22',
  layalinaPinkLt: '#FFB8D0',
  layalinaPink: '#F482AA',
  layalinaPinkDk: '#D45D88',
  layalinaPinkCrumb: '#C44874',
  layalinaPinkCrumbLt: '#FFD9E6',
  layalinaCrumb: '#C27419',
  layalinaCrumbLt: '#FFF0B8',
  layalinaCaramel: '#B56322',
  layalinaSeam: '#FFF4DF',
  layalinaTopLt: '#643725',
  layalinaTop: '#412015',
  layalinaTopDk: '#2B130C',
  layalinaBaseLt: '#6D3D27',
  layalinaBase: '#4B2516',
  layalinaBaseDk: '#31160C',
  // Mashi White Microbus
  mashiBodyLt: '#FFFFFF',
  mashiBody: '#F4F4F0',
  mashiBodyDk: '#D9D8D2',
  mashiWindowLt: '#D8F2FF',
  mashiWindow: '#AEE0FA',
  mashiWindowDk: '#7EC3E8',
  mashiBanner: '#36B38B',
  mashiBannerLt: '#68D4AF',
  mashiRack: '#AEB6C2',
  mashiRackDk: '#7E8796',
  mashiGrill: '#D6DBE2',
  mashiGrillDk: '#9DA5B2',
  mashiPlate: '#272230',
  mashiWheel: '#352E3C',
  mashiHub: '#8F889B',
  mashiLight: '#FFF099',
  mashiLightOff: '#F2F4F8',
};

function appResolvePal(pal, seed) {
  const list = ARABIC_PALM_PALS_LIST;
  if (!pal && seed != null) return list[((Math.floor(seed) % list.length) + list.length) % list.length];
  const key = String(pal || 'layalina').toLowerCase().trim().replace(/[\s-]+/g, '_');
  const map = {
    layalina: 'layalina',
    layalina_cake: 'layalina',
    layalina_square_cake: 'layalina',
    square_cake: 'layalina',
    cake: 'layalina',
    mashi: 'mashi',
    mashi_bus: 'mashi',
    mashi_microbus: 'mashi',
    microbus: 'mashi',
    micro_bus: 'mashi',
    white_bus: 'mashi',
    bus: 'mashi',
    all: 'all',
    group: 'all',
    squad: 'all',
  };
  return map[key] || 'layalina';
}

// Subtle plush velvet fuzz flecks clipped inside a vertical band of the body (deterministic, non-boiling).
function appFuzz(count, rx, h, seed, lightAlpha = .22, darkAlpha = .09, yMin = -6.2, yMax = -1.25) {
  withBoil(0, () => {
    for (let i = 0; i < count; i++) {
      const u = hash(i * 3.17 + seed) * 2 - 1;
      const v = hash(i * 5.41 + seed);
      const px = u * rx * .84;
      const py = lerp(yMax, yMin, v);
      const ang = (hash(i * 7.13 + seed) - .5) * 1.4 - .5;
      line([[px, py], [px + Math.cos(ang) * .32, py + Math.sin(ang) * .32]], {
        stroke: i % 3 ? `rgba(255,250,230,${lightAlpha})` : `rgba(85,42,16,${darkAlpha})`,
        lw: .075,
      });
    }
  });
}

// Shared kawaii Palm Pals embroidered face (bead eyes, rosy cheeks, sweet stitched smile).
function appFace(o, t, lw, A, cfg = {}) {
  const cy = cfg.cy ?? -4.05;
  const eyeDX = cfg.eyeDX ?? 1.48;
  const eyeR = cfg.eyeR ?? .54;
  const cheekDX = cfg.cheekDX ?? eyeDX + .86;
  const cheekY = cfg.cheekY ?? cy + .62;
  const mouthY = cfg.mouthY ?? cy + .74;
  const blushCol = cfg.blushCol ?? APP.blush;
  const blinkSeed = (o.seed ?? cfg.seed ?? 0) * 1.37;
  const eKind = o.eyes || 'open';
  const lx = clamp(o.lookX || 0, -1, 1) * .18;
  const ly = clamp(o.lookY || 0, -1, 1) * .16;

  // Rosy cheeks
  const blushAmt = o.blush === false ? 0 : (typeof o.blush === 'number' ? clamp(o.blush) : 1);
  if (blushAmt > .01) {
    for (const sd of [-1, 1]) {
      ellipse(sd * cheekDX, cheekY, .66, .38, { fill: rgba(blushCol, .7 * blushAmt), stroke: null });
    }
  }

  // Auto-blink phase (only for open / wide / sparkle eyes)
  const ph = (t + 1.1 + blinkSeed) % 3.6;
  const autoBlink = (eKind === 'open' || eKind === 'wide' || eKind === 'sparkle') && ph < .15
    ? Math.sin(ph / .15 * Math.PI)
    : 0;
  const blinkAmt = o.blink === false ? 0 : (typeof o.blink === 'number' ? clamp(o.blink) : autoBlink);

  // Eyes
  for (const sd of [-1, 1]) {
    const ex = sd * eyeDX, ey = cy;
    const isWinkClosed = eKind === 'wink' && sd > 0;
    if (eKind === 'happy' || isWinkClosed) {
      line([[ex - .56, ey + .18], [ex, ey - .32], [ex + .56, ey + .18]], { stroke: APP.bead, lw: lw * 1.45, smooth: true });
    } else if (eKind === 'closed' || blinkAmt > .72) {
      line([[ex - .54, ey + .04], [ex, ey + .24], [ex + .54, ey + .04]], { stroke: APP.bead, lw: lw * 1.35, smooth: true });
    } else if (eKind === 'star') {
      shape(starPts(ex, ey, eyeR * 1.55, .48, 5), { fill: '#FFE15A', stroke: APP.ink, lw: lw * .75 });
    } else {
      const r = eKind === 'wide' ? eyeR * 1.18 : eyeR;
      const ry = r * (1 - blinkAmt * .75);
      ellipse(ex + lx, ey + ly, r, Math.max(.12, ry), { fill: APP.bead, stroke: null });
      withBoil(0, () => {
        if (ry > .26) {
          circle(ex + lx - r * .3, ey + ly - ry * .32, r * .32, { fill: '#FFFFFF', stroke: null });
          circle(ex + lx + r * .3, ey + ly + ry * .28, r * .14, { fill: 'rgba(255,255,255,.8)', stroke: null });
          if (eKind === 'sparkle') {
            shape(starPts(ex + lx + r * .22, ey + ly - ry * .2, r * .55, .28, 4), { fill: '#FFFFFF', stroke: null });
          }
        }
      });
      if (eKind === 'sleepy') {
        line([[ex - r * 1.15, ey - r * .15], [ex + r * 1.15, ey - r * .15]], { stroke: APP.bead, lw: lw * 1.3 });
      }
    }
    const bk = o.brows || 'none';
    if (bk !== 'none') {
      const by = ey - eyeR - .55;
      const bPts = {
        up: [[ex - .48, by - .05], [ex, by - .26], [ex + .48, by - .05]],
        worried: [[ex - .48, by + (sd < 0 ? .18 : -.16)], [ex + .48, by + (sd < 0 ? -.16 : .18)]],
        angry: [[ex - .48, by + (sd < 0 ? -.18 : .22)], [ex + .48, by + (sd < 0 ? .22 : -.18)]],
      }[bk] || [[ex - .46, by], [ex, by - .12], [ex + .46, by]];
      line(bPts, { stroke: APP.ink, lw: lw * 1.15, smooth: true });
    }
    A[sd < 0 ? 'eyeL' : 'eyeR'] = toPx(ex, ey);
  }

  // Mouth
  const mk = o.mouth || 'smile';
  if (mk === 'smile') {
    line([[-.64, mouthY - .14], [0, mouthY + .28], [.64, mouthY - .14]], { stroke: APP.bead, lw: lw * 1.25, smooth: true });
  } else if (mk === 'cat') {
    line([[-.74, mouthY - .1], [-.35, mouthY + .24], [0, mouthY - .06], [.35, mouthY + .24], [.74, mouthY - .1]], { stroke: APP.bead, lw: lw * 1.15, smooth: true });
  } else if (mk === 'flat') {
    line([[-.55, mouthY + .06], [.55, mouthY + .06]], { stroke: APP.bead, lw: lw * 1.2 });
  } else if (mk === 'frown') {
    line([[-.6, mouthY + .24], [0, mouthY - .14], [.6, mouthY + .24]], { stroke: APP.bead, lw: lw * 1.2, smooth: true });
  } else if (mk === 'o') {
    ellipse(0, mouthY + .12, .32, .38, { fill: APP.mouthIn, stroke: APP.bead, lw: lw * .85 });
  } else if (mk === 'O') {
    ellipse(0, mouthY + .18, .54, .64, { fill: APP.mouthIn, stroke: APP.bead, lw: lw * .9 });
    ellipse(0, mouthY + .52, .32, .2, { fill: APP.tongue, stroke: null });
  } else {
    const mw = mk === 'laugh' ? .96 : mk === 'grin' ? .82 : .68;
    const mh = mk === 'laugh' ? .88 : mk === 'grin' ? .64 : .52;
    shape([[-mw, mouthY - .12], [0, mouthY - .02], [mw, mouthY - .12], [mw * .75, mouthY + mh], [0, mouthY + mh * 1.15], [-mw * .75, mouthY + mh]],
      { fill: APP.mouthIn, stroke: APP.bead, lw: lw * .9, smooth: .65 });
    ellipse(0, mouthY + mh * .78, mw * .48, mh * .3, { fill: APP.tongue, stroke: null });
  }

  A.head = toPx(0, cy - .3);
  A.mouth = toPx(0, mouthY + .1);
}

// Cute stubby bean-stuffed plushie feet (resting on y = 0, tucked beneath the lower base).
function appDrawFeet(o, t, lw, A, cfg) {
  if (o.noFeet) return;
  const cols = cfg.footCols || cfg.cols;
  const sc = cfg.footScale ?? 1;
  const fx = cfg.footX ?? 1.75;
  const fy = cfg.footY ?? -.62 * sc;
  const seedOff = (o.seed ?? cfg.seed ?? 0) * .85;
  const jumpKick = clamp(o.jump || 0, 0, 1.4) * .22;
  const bounceKick = (o.bounce || 0) * Math.max(0, Math.sin(t * 3.8 + seedOff)) * .08;
  const basePts = [
    [-.86, -.34], [-.30, -.62], [.42, -.58], [.98, -.26],
    [1.08, .12], [.88, .50], [.26, .62], [-.38, .60], [-.90, .42], [-1.00, .06],
  ];

  for (const sd of [-1, 1]) {
    const custom = sd < 0 ? o.footL : o.footR;
    const ang = custom != null ? custom : sd * (jumpKick + bounceKick);
    const pts = basePts.map(([px, py]) => [px * sd * sc, py * sc]);
    X.save();
    X.translate(sd * fx, fy);
    X.rotate(ang);
    X.save();
    tracePath(pts, true, .78);
    X.fillStyle = linGrad(0, -.62 * sc, 0, .62 * sc, [[0, cols.lt], [.42, cols.base], [1, cols.dk]]);
    X.fill();
    X.clip();
    withBoil(0, () => {
      ellipse(0, -.52 * sc, 1.05 * sc, .36 * sc, { fill: 'rgba(38,18,34,.22)', stroke: null });
      ellipse(.42 * sd * sc, -.06 * sc, .36 * sc, .15 * sc, { fill: 'rgba(255,244,225,.24)', stroke: null, rot: sd * .18 });
    });
    X.restore();
    shape(pts, { fill: null, stroke: APP.ink, lw: lw * .95, smooth: .78 });
    A[sd < 0 ? 'footL' : 'footR'] = toPx(.22 * sd * sc, .44 * sc);
    X.restore();
  }
}

// Cute stubby bean-stuffed plushie arms / mitten-hands (tucked cleanly behind the body sides).
// Angle convention: +armL lifts the left hand up, −armR lifts the right hand up.
function appDrawArms(o, t, lw, A, cfg) {
  if (o.noArms) return;
  const cols = cfg.armCols || cfg.cols;
  const sc = cfg.armScale ?? 1;
  const ax = cfg.armX ?? 4.15;
  const ay = cfg.armY ?? -3.75;
  const seedOff = (o.seed ?? cfg.seed ?? 0) * .85;
  const wiggle = (o.bounce || 0) * Math.sin(t * 3.8 + seedOff) * .16
    + (o.sway || 0) * Math.sin(t * 2.2 + seedOff) * .12
    + (o.jiggle || 0) * Math.sin(t * 13.5) * .26;
  const jumpLift = clamp(o.jump || 0, 0, 1.5) * .42;
  const defL = cfg.defArmL ?? .24;
  const defR = cfg.defArmR ?? -.24;
  const basePts = [
    [0, -.42], [.55, -.50], [1.18, -.58], [1.56, -.30],
    [1.64, .06], [1.44, .44], [.92, .56], [.32, .48], [0, .40],
  ];

  for (const sd of [-1, 1]) {
    const custom = sd < 0 ? o.armL : o.armR;
    const ang = custom != null
      ? custom
      : (sd < 0 ? defL + jumpLift + wiggle : defR - jumpLift + wiggle);
    const pts = basePts.map(([px, py]) => [px * sd * sc, py * sc]);
    X.save();
    X.translate(sd * ax, ay);
    X.rotate(ang);
    X.save();
    tracePath(pts, true, .78);
    X.fillStyle = linGrad(0, -.6 * sc, 0, .6 * sc, [[0, cols.lt], [.44, cols.base], [1, cols.dk]]);
    X.fill();
    X.clip();
    withBoil(0, () => {
      ellipse(.06 * sd * sc, 0, .34 * sc, .52 * sc, { fill: 'rgba(65,30,18,.18)', stroke: null });
      ellipse(.92 * sd * sc, -.24 * sc, .46 * sc, .17 * sc, { fill: 'rgba(255,255,255,.32)', stroke: null });
    });
    X.restore();
    shape(pts, { fill: null, stroke: APP.ink, lw: lw * .95, smooth: .78 });
    A[sd < 0 ? 'handL' : 'handR'] = toPx(1.44 * sd * sc, 0);
    X.restore();
  }
}

// ---------- 1. Layalina (2×2 Yellow & Pink Square Sponge Cake Wrapped in Dark-Chocolate Topping with Brown Arms & Feet) ----------
function appDrawLayalina(o, t, lw, A) {
  const h = 7.85;
  const lift = o.noFeet ? 0 : .62;
  const armCols = { lt: APP.layalinaBaseLt, base: APP.layalinaBase, dk: APP.layalinaBaseDk };
  const footCols = { lt: APP.layalinaBaseLt, base: APP.layalinaBase, dk: APP.layalinaBaseDk };
  const sugar = clamp(o.sugar || 0);
  const jig = (o.jiggle || 0) * Math.sin(t * 13.5) * .055;

  appDrawFeet(o, t, lw, A, { footCols, footX: 1.78, seed: 1 });

  X.save();
  X.translate(0, -lift);
  if (jig) X.scale(1 + jig, 1 - jig * .85);
  appDrawArms(o, t, lw, A, { armCols, armX: 4.18, armY: -3.72, defArmL: .24, defArmR: -.24, seed: 1 });

  // Pillowy bean-weighted square cake silhouette (rounded plush corners, plump sides, cozy flat-ish base on y = 0)
  const cake = [
    [-3.45, -7.85], [0, -7.98], [3.45, -7.85],
    [4.12, -7.45], [4.34, -6.35], [4.42, -3.95], [4.38, -1.65], [3.95, -.45],
    [2.75, -.05], [0, 0], [-2.75, -.05],
    [-3.95, -.45], [-4.38, -1.65], [-4.42, -3.95], [-4.34, -6.35], [-4.12, -7.45],
  ];

  // Rich dark-chocolate / caramelized cocoa outer wrap covering top, sides, and bottom
  X.save();
  tracePath(cake, true, .45);
  X.fillStyle = linGrad(-2.2, -8.05, 2.4, .05, [
    [0, APP.layalinaTopLt],
    [.45, APP.layalinaTop],
    [1, APP.layalinaTopDk],
  ]);
  X.fill();
  X.clip();

  withBoil(0, () => {
    // Soft glossy cocoa sheen along the upper crown and left side of the chocolate wrap
    ellipse(-1.15, -7.42, 2.55, .36, { fill: 'rgba(255,232,208,.24)', stroke: null, rot: -.04 });
    ellipse(2.35, -7.36, .85, .20, { fill: 'rgba(255,232,208,.16)', stroke: null, rot: .06 });
    ellipse(-3.98, -4.15, .24, 1.95, { fill: 'rgba(255,232,208,.14)', stroke: null, rot: .03 });

    // Inset 2×2 yellow & pink sponge cross-section framed by the chocolate coating on all 4 sides
    const sponge = [
      [-2.78, -6.66], [0, -6.74], [2.78, -6.66],
      [3.36, -6.34], [3.50, -5.50], [3.54, -3.82], [3.48, -2.10], [3.28, -1.26],
      [2.68, -.96], [0, -.90], [-2.68, -.96],
      [-3.28, -1.26], [-3.48, -2.10], [-3.54, -3.82], [-3.50, -5.50], [-3.36, -6.34],
    ];
    const yMid = -3.82;

    X.save();
    tracePath(sponge, true, .42);
    X.fillStyle = linGrad(-2.0, -6.74, 2.2, -.90, [
      [0, APP.layalinaSpongeLt],
      [.42, APP.layalinaSponge],
      [.9, APP.layalinaSpongeDk],
      [1, APP.layalinaCaramel],
    ]);
    X.fill();
    X.clip();

    // 2×2 alternating yellow and pink sponge squares (top-left yellow, top-right pink, bottom-left pink, bottom-right yellow)
    const pinkGradTR = linGrad(0, -6.74, 3.6, yMid, [[0, APP.layalinaPinkLt], [.45, APP.layalinaPink], [1, APP.layalinaPinkDk]]);
    const pinkGradBL = linGrad(-3.6, yMid, 0, -.9, [[0, APP.layalinaPinkLt], [.42, APP.layalinaPink], [1, APP.layalinaPinkDk]]);
    shape([[0, -6.8], [3.8, -6.8], [3.8, yMid], [0, yMid]], { fill: pinkGradTR, stroke: null });
    shape([[-3.8, yMid], [0, yMid], [0, -.8], [-3.8, -.8]], { fill: pinkGradBL, stroke: null });

    // Soft cream filling & subtle stitched seam separating the 4 small squares
    line([[0, -6.78], [0, -.86]], { stroke: rgba(APP.layalinaSeam, .72), lw: lw * 1.15 });
    line([[-3.6, yMid], [3.6, yMid]], { stroke: rgba(APP.layalinaSeam, .72), lw: lw * 1.15 });
    line([[0, -6.78], [0, -.86]], { stroke: rgba(APP.ink, .28), lw: lw * .42 });
    line([[-3.6, yMid], [3.6, yMid]], { stroke: rgba(APP.ink, .28), lw: lw * .42 });

    // Warm sunlit plush highlight across upper-left sponge
    ellipse(-1.45, -5.25, 1.75, 1.02, { fill: 'rgba(255,248,220,.22)', stroke: null, rot: -.14 });

    // Soft warm caramelized transition around the inner perimeter where sponge meets the brown wrap
    shape(sponge, { fill: null, stroke: rgba(APP.layalinaCaramel, .36), lw: .42, smooth: .42 });

    // Subtle airy sponge cake crumb pores & soft lighter flecks matched to each yellow/pink square (kept clear of center face)
    const crumbs = [
      // Upper left (yellow) & upper right (pink) corners
      [-2.85, -5.92, .15, 0], [-2.35, -5.52, .11, 1], [-3.05, -4.72, .13, 0], [-2.75, -4.18, .10, 1],
      [2.82, -5.88, .14, 0], [2.38, -5.45, .11, 1], [3.02, -4.62, .14, 0], [2.78, -4.05, .10, 1],
      // Top band above eyes
      [-1.45, -5.88, .12, 0], [-.52, -6.02, .13, 1], [.92, -5.85, .12, 0], [1.95, -5.94, .13, 0],
      // Lower left (pink) & lower right (yellow) perimeter above bottom crust
      [-2.92, -2.55, .15, 0], [-2.45, -1.85, .12, 1], [-1.72, -1.62, .13, 0], [-.82, -1.55, .11, 1],
      [.58, -1.60, .13, 0], [1.58, -1.68, .12, 1], [2.42, -1.92, .14, 0], [2.95, -2.58, .13, 0],
      // Tiny extra texture pinpoints
      [-3.12, -3.18, .09, 0], [3.12, -3.15, .09, 0], [-.48, -1.98, .10, 0], [1.28, -6.12, .09, 1],
    ];
    for (const [cx, cy, cr, kind] of crumbs) {
      const isPink = (cx >= 0) !== (cy >= yMid);
      const col = isPink
        ? (kind ? rgba(APP.layalinaPinkCrumbLt, .46) : rgba(APP.layalinaPinkCrumb, .34))
        : (kind ? rgba(APP.layalinaCrumbLt, .42) : rgba(APP.layalinaCrumb, .35));
      ellipse(cx, cy, cr * 1.18, cr * .82, {
        fill: col,
        stroke: null,
        rot: (cx * .35) % 1.2,
      });
    }

    // Plush velvet fuzz texture over the inner sponge
    appFuzz(28, 3.25, h, 19, .22, .08, -6.38, -1.25);
    X.restore();

    // Delicate stitched / caramelized seam dividing the dark-chocolate outer wrap from the 2×2 sponge
    shape(sponge, { fill: null, stroke: rgba(APP.ink, .6), lw: lw * .6, smooth: .42 });
  });
  X.restore();

  // Crisp outer plushie outline
  shape(cake, { fill: null, stroke: APP.ink, lw, smooth: .45 });

  // Optional gentle powdered-sugar / bakery sparkles floating around Layalina
  if (sugar > .05) {
    withBoil(0, () => {
      const specks = [
        [-4.95, -6.9, .18, 0], [-5.35, -5.2, .12, .25], [4.95, -6.7, .17, .5],
        [5.25, -4.9, .13, .75], [-3.1, -8.55, .15, .35], [2.8, -8.65, .16, .65],
      ];
      for (const [sx, sy, sr, ph] of specks) {
        const u = frac(t * .55 + ph);
        const a = Math.sin(u * Math.PI) * sugar;
        const py = sy - u * .85;
        if (a > .05) {
          shape(starPts(sx, py, sr * 1.9, .38, 4), { fill: rgba('#FFFDF5', .9 * a), stroke: rgba(APP.layalinaCaramel, .35 * a), lw: lw * .35 });
        }
      }
    });
  }

  // Kawaii Palm Pals face centered cleanly in the middle
  appFace(o, t, lw, A, { cy: -4.05, eyeDX: 1.42, cheekDX: 2.24, cheekY: -3.42, mouthY: -3.28, blushCol: '#FF5C8D', seed: 1 });

  A.top = toPx(0, -7.98);
  A.chest = toPx(0, -2.55);
  A.center = toPx(0, -4.0);
  X.restore();
  A.bottom = toPx(0, 0);
}

// ---------- 2. Mashi (White Microbus with Roof Rack, Teal Windshield Banner & Headlights) ----------
function appDrawMashi(o, t, lw, A) {
  const drive = clamp(o.drive || 0);
  const cols = { lt: APP.mashiBodyLt, base: APP.mashiBody, dk: APP.mashiBodyDk };

  // Cute exhaust puff clouds when driving
  if (drive > .05) {
    withBoil(0, () => {
      for (let i = 0; i < 3; i++) {
        const u = frac(t * 1.4 + i / 3);
        const px = -5.6 - u * 2.1;
        const py = -1.15 - u * 1.35 - Math.sin(u * Math.PI) * .32;
        const pr = (.32 + u * .36) * Math.sin(u * Math.PI) * drive;
        if (pr > .06) circle(px, py, pr, { fill: 'rgba(255,253,248,.86)', stroke: rgba(APP.ink, .32), lw: lw * .52 });
      }
    });
  }

  // Soft stubby plush wheels tucked under the bottom corners (resting on y = 0)
  for (const sd of [-1, 1]) {
    const wx = sd * 2.88, wy = -.72;
    ellipse(wx, wy, 1.04, .72, { fill: APP.mashiWheel, stroke: APP.ink, lw: lw * .9 });
    circle(wx, wy, .34, { fill: APP.mashiHub, stroke: null });
    A[sd < 0 ? 'footL' : 'footR'] = toPx(wx, 0);
  }

  // Cute stubby white plushie arms matching the Palm Pals pack
  appDrawArms(o, t, lw, A, {
    cols,
    armX: 4.35,
    armY: -3.55,
    armScale: .95,
    defArmL: .22 + drive * .3,
    defArmR: -.22 - drive * .3,
    seed: 2,
  });

  // Cute metallic luggage roof rack perched on top of the high roof (with a tiny spare tire tucked on the rack)
  withBoil(0, () => {
    // Rack legs
    for (const rx of [-2.45, 0, 2.45]) {
      line([[rx, -8.72], [rx, -9.58]], { stroke: APP.ink, lw: lw * .95 });
      line([[rx, -8.75], [rx, -9.55]], { stroke: APP.mashiRack, lw: lw * .45 });
    }
    // Tiny plush spare tire resting on the right side of the roof rack
    shape(rectPts(.25, -9.85, 2.15, .62), { fill: APP.mashiWheel, stroke: APP.ink, lw: lw * .72, smooth: .22 });
    // Horizontal roof rack rail
    shape(rectPts(-2.85, -9.68, 5.7, .34), { fill: APP.mashiRack, stroke: APP.ink, lw: lw * .72, smooth: .15 });
    line([[-2.65, -9.2], [2.65, -9.2]], { stroke: APP.mashiRackDk, lw: lw * .55 });
  });

  // Cute plush side wing mirrors perched beside the windshield
  for (const sd of [-1, 1]) {
    line([[sd * 4.22, -5.65], [sd * 4.78, -5.82]], { stroke: APP.ink, lw: lw * .85 });
    ellipse(sd * 4.88, -5.92, .36, .52, { fill: APP.mashiBodyLt, stroke: APP.ink, lw: lw * .82 });
  }

  // Pillowy high-roof white microbus body (gently tapered crown, plump rounded bumper)
  const bus = [
    [-3.45, -8.75], [0, -8.95], [3.45, -8.75],
    [4.22, -7.85], [4.52, -5.1], [4.58, -2.0],
    [4.05, -.82], [0, -.68], [-4.05, -.82],
    [-4.58, -2.0], [-4.52, -5.1], [-4.22, -7.85],
  ];
  X.save();
  tracePath(bus, true, .52);
  X.fillStyle = linGrad(-2.4, -8.95, 2.6, -.65, [
    [0, APP.mashiBodyLt],
    [.52, APP.mashiBody],
    [1, APP.mashiBodyDk],
  ]);
  X.fill();
  X.clip();
  withBoil(0, () => {
    // Soft high-roof top highlight
    ellipse(-1.1, -8.15, 2.55, .62, { fill: 'rgba(255,255,255,.85)', stroke: null });
    // Subtle bumper crease line & lower shade
    shape(rectPts(-5, -1.32, 10, .85), { fill: 'rgba(130,136,148,.22)', stroke: null });
    appFuzz(28, 4.2, 8.2, 41, .35, .07, -8.3, -1.3);
  });
  X.restore();
  shape(bus, { fill: null, stroke: APP.ink, lw, smooth: .52 });

  // Wide panoramic front windshield (with teal-green top sun-strip banner)
  const win = [
    [-3.48, -7.55], [0, -7.68], [3.48, -7.55],
    [3.88, -6.95], [3.95, -5.45], [3.62, -5.08],
    [0, -5.02], [-3.62, -5.08], [-3.95, -5.45], [-3.88, -6.95],
  ];
  X.save();
  tracePath(win, true, .32);
  X.fillStyle = linGrad(0, -7.7, 0, -5.0, [[0, APP.mashiWindowLt], [.55, APP.mashiWindow], [1, APP.mashiWindowDk]]);
  X.fill();
  X.clip();
  withBoil(0, () => {
    // Diagonal glossy glass reflections
    shape([[-2.9, -7.8], [-1.75, -7.8], [-3.1, -4.9], [-4.0, -4.9]], { fill: 'rgba(255,255,255,.48)', stroke: null });
    shape([[-1.1, -7.8], [-.55, -7.8], [-1.9, -4.9], [-2.45, -4.9]], { fill: 'rgba(255,255,255,.32)', stroke: null });
    // Iconic vibrant teal-green sun-strip banner across the top of the windshield
    shape(rectPts(-4.2, -7.85, 8.4, .82), { fill: APP.mashiBanner, stroke: null });
    line([[-3.6, -7.25], [3.6, -7.25]], { stroke: rgba(APP.mashiBannerLt, .85), lw: .14 });
    // Subtle decorative tiny stars on the banner
    for (const sx of [-2.4, 0, 2.4]) {
      circle(sx, -7.32, .11, { fill: '#FFFDF5', stroke: null });
    }
  });
  X.restore();
  shape(win, { fill: null, stroke: APP.ink, lw: lw * .85, smooth: .32 });

  // Bright headlights flanking the sleek chrome front grille & tiny dark license plate
  for (const sd of [-1, 1]) {
    const hx = sd * 3.18, hy = -2.02;
    if (drive > .05) {
      circle(hx, hy, .98, { fill: rgba('#FFF099', .42 * drive), stroke: null });
    }
    ellipse(hx, hy, .64, .46, { fill: drive > .05 ? APP.mashiLight : APP.mashiLightOff, stroke: APP.ink, lw: lw * .78 });
    withBoil(0, () => circle(hx - .16, hy - .12, .15, { fill: '#FFFFFF', stroke: null }));
  }

  // Sleek chrome-slat front radiator grille
  shape(rectPts(-1.75, -2.28, 3.5, .74), { fill: APP.mashiGrill, stroke: APP.ink, lw: lw * .68, smooth: .18 });
  withBoil(0, () => {
    for (const gy of [-2.05, -1.78]) {
      line([[-1.52, gy], [1.52, gy]], { stroke: rgba(APP.ink, .55), lw: lw * .45 });
    }
    circle(0, -1.91, .20, { fill: APP.mashiBodyLt, stroke: APP.ink, lw: lw * .48 });
  });

  // Tiny dark front license plate centered on the lower bumper
  shape(rectPts(-.95, -1.32, 1.9, .46), { fill: APP.mashiPlate, stroke: APP.ink, lw: lw * .52, smooth: .12 });
  withBoil(0, () => {
    line([[-.6, -1.09], [.6, -1.09]], { stroke: '#FFF7DF', lw: lw * .35, dash: [.22, .18] });
  });

  // Kawaii Palm Pals face centered cleanly on the white nose below the windshield
  appFace(o, t, lw, A, { cy: -3.82, eyeDX: 1.48, cheekDX: 2.34, cheekY: -3.22, mouthY: -3.08, blushCol: APP.blush, seed: 2 });

  A.top = toPx(0, -9.85);
  A.chest = toPx(0, -2.55);
  A.center = toPx(0, -4.7);
  A.bottom = toPx(0, 0);
}

// Emotes (pure vector / text overlays, SVG-export safe)
function appEmote(kind, A, s, k, t) {
  const p = backOut(k);
  if (p < .02 || !A.top) return;
  const [tx, ty] = A.top;
  overlay(() => {
    X.save();
    X.translate(tx + s * 4.35, ty - s * 1.15 + wob(t, 1.4) * s * .22);
    X.scale(p, p);
    if (kind === 'crescent') {
      // Golden crescent moon & tiny star — poetic nod to "Layalina" ("Our Nights")
      const moon = [
        [.35 * s, -1.12 * s], [-.42 * s, -1.02 * s], [-1.02 * s, -.45 * s], [-1.08 * s, .35 * s],
        [-.55 * s, 1.02 * s], [.32 * s, 1.12 * s], [.92 * s, .72 * s], [.32 * s, .68 * s],
        [-.18 * s, .28 * s], [-.20 * s, -.35 * s], [.24 * s, -.76 * s], [.82 * s, -.82 * s],
      ];
      shape(moon, { fill: APP.crescent, stroke: APP.ink, lwPx: 2.2, smooth: .55 });
      shape(starPts(.88 * s, -.18 * s, .52 * s, .42, 5), { fill: '#FFF7C2', stroke: APP.ink, lwPx: 1.8 });
    } else if (kind === 'heart') {
      shape([
        [0, 1.0 * s], [-1.15 * s, -.05 * s], [-.95 * s, -.85 * s], [-.35 * s, -1.0 * s],
        [0, -.45 * s], [.35 * s, -1.0 * s], [.95 * s, -.85 * s], [1.15 * s, -.05 * s],
      ], { fill: '#F26B94', stroke: APP.ink, lwPx: 2.4, smooth: .5 });
    } else if (kind === 'spark') {
      shape(starPts(0, 0, 1.35 * s, .34, 4), { fill: '#FFF08A', stroke: APP.ink, lwPx: 2.2 });
    } else if (kind === 'zzz') {
      X.font = `700 ${1.8 * s}px ${FONT_TALK}`;
      X.textAlign = 'center';
      X.fillStyle = '#5B7296';
      for (let i = 0; i < 3; i++) {
        const u = frac(t * .45 + i / 3);
        X.globalAlpha *= Math.sin(u * Math.PI);
        X.fillText('z', u * 1.6 * s, -u * 2.6 * s);
      }
    } else {
      const txt = kind === 'music' ? '♪' : kind, sz = s * 2.5;
      X.rotate(.1);
      X.font = `${sz}px ${FONT_SFX}`;
      X.textAlign = 'center';
      X.textBaseline = 'middle';
      X.lineJoin = 'round';
      X.lineWidth = sz * .14;
      X.strokeStyle = APP.ink;
      X.strokeText(txt, 0, 0);
      X.fillStyle = kind === '?' ? '#7DC6F0' : '#FFE066';
      X.fillText(txt, 0, 0);
    }
    X.restore();
  });
}

// Group portrait of all Arabic Palm Pals (scales cleanly as new characters are added to ARABIC_PALM_PALS_LIST).
function appDrawGroup(x, y, s, o = {}) {
  const list = ARABIC_PALM_PALS_LIST;
  if (list.length === 1) return arabicPalmPals(x, y, s, { ...o, pal: list[0] });
  const t = o.t ?? T;
  const party = !!o.party;
  const n = list.length;
  const sub = s * (n <= 2 ? .52 : n <= 3 ? .46 : .37);
  const anchors = {};
  list.forEach((pal, i) => {
    const ph = i / n;
    const dx = n <= 3
      ? (i - (n - 1) / 2) * (n === 2 ? 5.6 : 4.1)
      : (i < Math.floor(n / 2)
        ? (i - (Math.floor(n / 2) - 1) / 2) * 5.0
        : (i - Math.floor(n / 2) - (Math.ceil(n / 2) - 1) / 2) * 4.5);
    const dy = n <= 3 ? 0 : (i < Math.floor(n / 2) ? -3.85 : .1);
    const wave = party ? Math.max(0, Math.sin((t * 1.45 - ph) * TAU)) : 0;
    const opts = {
      t,
      bounce: party ? .9 : .32,
      sway: party ? .6 : .25,
      jump: party ? wave * 1.1 : 0,
      sq: party ? -.08 * wave + .09 * Math.max(0, -Math.sin((t * 1.45 - ph) * TAU)) : 0,
      armL: party ? .28 + wave * .55 : undefined,
      armR: party ? -.28 - wave * .55 : undefined,
      eyes: party && wave > .45 ? 'happy' : (o.eyes || 'open'),
      mouth: party ? (wave > .35 ? 'grin' : 'smile') : (o.mouth || 'smile'),
      emote: party && i === 0 ? 'crescent' : (party && pal === 'mashi' ? 'music' : undefined),
      emoteK: party ? .85 : 0,
      drive: pal === 'mashi' && party ? .9 : 0,
      sugar: pal === 'layalina' && party ? .8 : 0,
      seed: i + 1,
      boil: o.boil,
      noShadow: o.noShadow,
    };
    anchors[pal] = arabicPalmPals(x + dx * s, y + dy * s, sub, { ...opts, pal });
  });
  return { ...anchors[list[0]], pals: anchors };
}

// Main rig function: draws any of the Arabic Palm Pals (or 'all' for the full group).
function arabicPalmPals(x, y, s, o = {}) {
  const pal = appResolvePal(o.pal, o.seed);
  if (pal === 'all') return appDrawGroup(x, y, s, o);

  const t = o.t ?? T;
  const A = {};
  const lw = clamp(s * .15, 1.3, 4.8) / s;
  const seedOff = (o.seed ?? ARABIC_PALM_PALS_LIST.indexOf(pal)) * .85;
  const bouncePhase = Math.sin(t * 3.8 + seedOff);
  const bob = (o.bounce || 0) * Math.abs(bouncePhase) * .36;
  const bounceSq = (o.bounce || 0) * .045 * (1 - Math.abs(bouncePhase));
  const swayRot = (o.sway || 0) * Math.sin(t * 2.2 + seedOff) * .065;
  const air = (o.jump || 0) + bob;

  X.save();
  X.translate(x, y);
  X.scale(s * (o.flip ? -1 : 1), s);
  if (o.alpha != null) X.globalAlpha *= clamp(o.alpha);

  // Ground shadow
  if (!o.noShadow) {
    const f = 1 - clamp(air / 9) * .45;
    const shRx = 4.35;
    ellipse(0, .18, shRx * f, .78 * f, { fill: 'rgba(42,24,38,.22)', stroke: null });
  }

  X.translate(0, (o.dy || 0) - air);
  const totalRot = (o.rot || 0) + swayRot;
  if (totalRot) {
    X.translate(0, -4.0);
    X.rotate(totalRot);
    X.translate(0, 4.0);
  }
  const sq = (o.sq || 0) + bounceSq;
  X.scale((o.sx ?? 1) * (1 + sq * .55), 1 - sq);

  withBoil(o.boil ?? .55, () => {
    if (pal === 'mashi') appDrawMashi(o, t, lw, A);
    else appDrawLayalina(o, t, lw, A);
  }, 'arabic_palm_pal_' + pal);

  X.restore();
  if (o.emote && (o.emoteK ?? 1) > .02) appEmote(o.emote, A, s, o.emoteK ?? 1, t);
  return A;
}

// Convenience single-character wrappers for scenes and comics
const layalinaCake = (x, y, s, o = {}) => arabicPalmPals(x, y, s, { ...o, pal: 'layalina' });
const mashiBus = (x, y, s, o = {}) => arabicPalmPals(x, y, s, { ...o, pal: 'mashi' });

// Registration: separate Studio character panel for the Arabic Palm Pals collection.
CHARACTERS.arabic_palm_pals = {
  draw: arabicPalmPals,
  unit: ARABIC_PALM_PALS_UNIT,
  palette: APP,
  size: [12, 11.5],
  poses: {
    'all': (x, y, s, t) => arabicPalmPals(x, y, s, { t, pal: 'all' }),
    'Layalina': (x, y, s, t) => layalinaCake(x, y, s, { t, sway: .45, bounce: .3 }),
    'Mashi': (x, y, s, t) => mashiBus(x, y, s, { t, bounce: .38, sway: .25 }),
    'party bounce': (x, y, s, t) => arabicPalmPals(x, y, s, { t, pal: 'all', party: true }),
    'Layalina · giggle': (x, y, s, t) => layalinaCake(x, y, s, { t, eyes: 'sparkle', mouth: 'laugh', jiggle: 1, sugar: .9, bounce: .9, sq: .07 * Math.abs(Math.sin(t * 9)), emote: 'music', emoteK: 1 }),
    'Layalina · night': (x, y, s, t) => layalinaCake(x, y, s, { t, eyes: 'happy', mouth: 'smile', sway: .65, bounce: .2, sugar: .65, emote: 'crescent', emoteK: .82 + .18 * Math.sin(t * 2.2) }),
    'Mashi · drive': (x, y, s, t) => mashiBus(x, y, s, { t, drive: 1, eyes: 'happy', mouth: 'grin', bounce: .85, rot: .05 * Math.sin(t * 7.5), sq: .06 * Math.abs(Math.sin(t * 7.5)) }),
    'Mashi · talk': (x, y, s, t) => mashiBus(x, y, s, { t, mouth: lipFlap(t + .22, true, 'smile', ['open', 'o', 'grin', 'smile']), armL: .22 + .28 * Math.sin(t * 5.2), armR: -.22 + .24 * Math.cos(t * 4.4), lookX: .38 * Math.cos(t * 1.8), bounce: .45 }),
  },
};
