// scenes/palm_pals/scene78_palm_pals_syria_storybook/scene.js
// "Palm Pals Adventures in Syria (Storybook Edition)" — 214-second (3:34) Hybrid Storybook Animation with character TTS voices!
// Combines 7 hand-painted dry-brush gouache & colored-pencil 16:9 background plates with
// painterly gouache-shaded articulated procedural rigs (Jenna with headscarf at the Umayyad Mosque,
// Danny, all 5 Palm Pals, and all 3 Arabic Palm Pals), warm parchment serif speech bubbles,
// starburst SFX, sunlit dust motes, animated doves, and unified cold-press watercolor paper grain.
(() => {
  const BASE = `${ASSETS.scene.scene78_palm_pals_syria_storybook?.dir || 'scenes/palm_pals/scene78_palm_pals_syria_storybook'}/art`;
  const INK = '#4A2A3B';
  const DEEP_PLUM = '#3B2030';
  const OCHRE = '#D49A42';
  const TERRACOTTA = '#B94A3C';
  const DAMASCUS_TEAL = '#235E5B';
  const easeInOut = u => { const k = clamp(u); return k * k * (3 - 2 * k); };
  const lines = ASSETS.scene.scene78_palm_pals_syria_storybook.dialogue;

  function makeRng(seed = 782026) {
    let s = seed >>> 0;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  // ---------- Painted Background Preloader (awaited by engine/timeline.js requireScene) ----------
  const IMG = {};
  const MANIFEST = {
    airport: `${BASE}/bg_damascus_airport.jpg`,
    umayyad_court: `${BASE}/bg_umayyad_courtyard.jpg`,
    umayyad_in: `${BASE}/bg_umayyad_interior.jpg`,
    azm_court: `${BASE}/bg_azm_courtyard.jpg`,
    azm_qaa: `${BASE}/bg_azm_qaa.jpg`,
    souq_day: `${BASE}/bg_souq_afternoon.jpg`,
    souq_eve: `${BASE}/bg_souq_evening.jpg`,
  };

  function loadImage(src) {
    return new Promise((ok, bad) => {
      const im = new Image();
      im.onload = () => (im.decode ? im.decode().then(() => ok(im), () => ok(im)) : ok(im));
      im.onerror = () => bad(new Error('Failed to load storybook background: ' + src));
      im.src = src;
    });
  }

  const READY = Promise.all(
    Object.entries(MANIFEST).map(([k, src]) => loadImage(src).then(im => { IMG[k] = im; }))
  );

  // ---------- Dialogue & Syllable Lip-Sync ----------
  function lineDur(l) {
    return l.text.replace(/\*/g, '').length / (l.cps ?? 21) + (l.hold ?? 1.25);
  }
  function activeLine(t, who) {
    return lines.find(l => {
      if (l.speaker !== who || l.kind === 'think' || l.silent) return false;
      const len = l.text.replace(/\*/g, '').length;
      return t >= l.at + 0.14 && t <= l.at + 0.22 + len / (l.cps ?? 21);
    });
  }
  function visibleLines(t) {
    return lines.filter(l => t >= l.at && t <= l.at + lineDur(l));
  }
  function mouthFor(t, who, rest = 'smile', override = null, isHuman = false) {
    if (override) return override;
    const hit = activeLine(t, who);
    if (!hit) return rest;
    const shapes = isHuman ? ['open', 'grin', 'o', 'smile'] : ['grin', 'open', 'o', 'O', 'smile'];
    return lipFlap(t, { line: hit }, rest, shapes);
  }

  // ---------- Cached Cold-Press Paper Tooth & Colored-Pencil Hatch Patterns ----------
  const CACHE = {};

  function getPaperGrainCanvas() {
    if (CACHE.paperGrain) return CACHE.paperGrain;
    const cv = document.createElement('canvas');
    cv.width = 480; cv.height = 270;
    const c = cv.getContext('2d');
    const id = c.createImageData(cv.width, cv.height);
    const d = id.data;
    const rnd = makeRng(78421);
    for (let i = 0; i < d.length; i += 4) {
      const n = (rnd() - 0.5) * 46;
      d[i] = 152 + n; d[i + 1] = 132 + n; d[i + 2] = 122 + n; d[i + 3] = 20;
    }
    c.putImageData(id, 0, 0);
    for (let i = 0; i < 320; i++) {
      c.fillStyle = rnd() > 0.5 ? 'rgba(255,248,234,0.18)' : 'rgba(68,36,52,0.10)';
      c.fillRect(rnd() * cv.width, rnd() * cv.height, 1 + rnd() * 2.4, 1 + rnd() * 1.4);
    }
    CACHE.paperGrain = cv;
    return cv;
  }

  function getPencilHatchCanvas() {
    if (CACHE.hatchCv) return CACHE.hatchCv;
    const cv = document.createElement('canvas');
    cv.width = 128; cv.height = 128;
    const c = cv.getContext('2d');
    const rnd = makeRng(7892);
    for (let i = 0; i < 210; i++) {
      const x = rnd() * 128, y = rnd() * 128, len = 9 + rnd() * 24;
      c.strokeStyle = rnd() > 0.48 ? 'rgba(255,246,232,0.14)' : 'rgba(64,34,48,0.13)';
      c.lineWidth = 0.9 + rnd() * 1.5;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + len * 0.64, y - len * 0.76);
      c.stroke();
    }
    for (let i = 0; i < 140; i++) {
      c.fillStyle = rnd() > 0.5 ? 'rgba(255,245,230,0.10)' : 'rgba(62,32,46,0.09)';
      c.fillRect(rnd() * 128, rnd() * 128, 1.8, 1.8);
    }
    CACHE.hatchCv = cv;
    return cv;
  }

  // Reusable scratch canvas for `source-atop` painterly gouache shading on ALL 10 characters!
  function getCharScratch() {
    if (CACHE.charCv) return CACHE.charCv;
    const cv = document.createElement('canvas');
    cv.width = 1100; cv.height = 1100;
    CACHE.charCv = cv;
    CACHE.charCtx = cv.getContext('2d');
    CACHE.charHatch = CACHE.charCtx.createPattern(getPencilHatchCanvas(), 'repeat');
    return cv;
  }

  // ---------- Storybook Card, Typography & Burst Helpers ----------
  function rrectPath(c, x, y, w, h, r) {
    const cr = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + cr, y);
    c.arcTo(x + w, y, x + w, y + h, cr);
    c.arcTo(x + w, y + h, x, y + h, cr);
    c.arcTo(x, y + h, x, y, cr);
    c.arcTo(x, y, x + w, y, cr);
    c.closePath();
  }

  function rrect(x, y, w, h, r, o = {}, c = X) {
    c.save();
    rrectPath(c, x, y, w, h, r);
    if (o.fill) { c.fillStyle = o.fill; c.fill(); }
    if (o.stroke) {
      c.strokeStyle = o.stroke;
      c.lineWidth = o.lwPx ?? 2.5;
      c.lineJoin = 'round';
      c.stroke();
    }
    c.restore();
  }

  function sketchCard(x, y, w, h, r, o = {}, c = X) {
    rrect(x, y, w, h, r, { fill: o.fill, stroke: o.stroke, lwPx: o.lwPx ?? 2.8 }, c);
    if (o.stroke) {
      c.save();
      c.globalAlpha *= 0.36;
      rrect(x + 2, y + 1.5, w - 4, h - 3, Math.max(4, r - 2), { fill: null, stroke: o.stroke, lwPx: 1.4 }, c);
      c.restore();
    }
  }

  function label(txt, x, y, size = 34, col = INK, strokeCol = null, sw = 0, align = 'center', font = 'Georgia, "Palatino Linotype", serif', weight = '700') {
    X.save();
    X.font = `${weight} ${size}px ${font}`;
    X.textAlign = align;
    X.textBaseline = 'middle';
    if (strokeCol && sw > 0) {
      X.lineJoin = 'round';
      X.lineWidth = sw;
      X.strokeStyle = strokeCol;
      X.strokeText(txt, x, y);
    }
    X.fillStyle = col;
    X.fillText(txt, x, y);
    X.restore();
  }

  function drawStarFlair(x, y, r, col = '#E4B858') {
    shape(starPts(x, y, r, 0.46, 8), { fill: col, stroke: INK, lwPx: 1.8 });
  }

  function storyLocationBanner(title, subtitle, k) {
    if (k < 0.02) return;
    X.save();
    X.font = '700 30px Georgia, "Palatino Linotype", serif';
    const w1 = X.measureText(title).width;
    X.font = 'italic 600 20px Georgia, "Palatino Linotype", serif';
    const w2 = subtitle ? X.measureText(subtitle).width : 0;
    const tw = Math.max(w1, w2) + 108;
    const th = subtitle ? 86 : 58;
    const sc = 0.88 + 0.12 * backOut(clamp(k));
    X.translate(W * 0.5, 76);
    X.scale(sc, sc);
    X.globalAlpha = clamp(k);
    rrect(-tw / 2 + 5, -th / 2 + 7, tw, th, 20, { fill: 'rgba(52, 26, 40, 0.24)' });
    sketchCard(-tw / 2, -th / 2, tw, th, 20, { fill: 'rgba(254, 248, 236, 0.95)', stroke: '#B8843F', lwPx: 3.4 });
    drawStarFlair(-tw / 2 + 28, 0, 11, '#E6B753');
    drawStarFlair(tw / 2 - 28, 0, 11, '#E6B753');
    label(title, 0, subtitle ? -13 : 1, 30, DAMASCUS_TEAL);
    if (subtitle) label(subtitle, 0, 19, 20, '#8A4E36', null, 0, 'center', 'Georgia, "Palatino Linotype", serif', 'italic 600');
    X.restore();
  }

  function storyTitleCard(k, title = 'Palm Pals Adventures in Syria', subtitle = 'Storybook Edition · Jenna, Danny & Friends Discover Damascus') {
    if (k < 0.02) return;
    X.save();
    const sc = 0.86 + 0.14 * backOut(clamp(k));
    X.translate(W * 0.5, 215);
    X.scale(sc, sc);
    X.globalAlpha = clamp(k);
    const w = 1080, h = 198;
    rrect(-w / 2 + 8, -h / 2 + 10, w, h, 28, { fill: 'rgba(48, 24, 38, 0.28)' });
    sketchCard(-w / 2, -h / 2, w, h, 28, { fill: 'rgba(255, 249, 238, 0.96)', stroke: DAMASCUS_TEAL, lwPx: 5.5 });
    rrect(-w / 2 + 13, -h / 2 + 13, w - 26, h - 26, 20, { fill: null, stroke: '#D8A64B', lwPx: 2.4 });
    drawStarFlair(-w / 2 + 58, -14, 22, '#F0C55A');
    drawStarFlair(w / 2 - 58, -14, 22, '#F0C55A');
    label(title, 0, -24, 56, DAMASCUS_TEAL, '#FFFDF8', 7);
    label(subtitle, 0, 42, 26, TERRACOTTA, null, 0, 'center', 'Georgia, "Palatino Linotype", serif', 'italic 700');
    X.restore();
  }

  function storyBurst(txt, x, y, size, fillCol, age, rot = -0.06) {
    if (age < 0 || age > 1.35) return;
    const pop = backOut(clamp(age / 0.18)) * (1 - easeIn(seg(age, 1.0, 1.35)));
    if (pop < 0.02) return;
    X.save();
    X.translate(x, y);
    X.rotate(rot);
    X.scale(pop, pop);
    const rad = Math.max(size * 2.0, txt.length * size * 0.34);
    shape(starPts(0, 0, rad, 0.72, 12), { fill: '#FDF3D7', stroke: INK, lwPx: 3.4, closed: true });
    label(txt, 0, 2, size, fillCol, '#FFFBF2', 7, 'center', 'Georgia, serif', '900');
    X.restore();
  }

  // ---------- Expressive Motivated Camera Helper (Organic Breathing + Beat Micro-Impulses) ----------
  function computeShotCam(t, lt, dur, cfg = {}) {
    const p = easeInOut(seg(lt, 0, dur));
    const zoom = lerp(cfg.z0 ?? 1.02, cfg.z1 ?? 1.08, p);
    const breathX = Math.sin(t * 0.52 + (cfg.seed ?? 0)) * (cfg.breath ?? 3.8);
    const breathY = Math.cos(t * 0.41 + (cfg.seed ?? 0) * 1.7) * ((cfg.breath ?? 3.8) * 0.58);
    let panX = lerp(cfg.x0 ?? 0, cfg.x1 ?? 0, p) + breathX;
    let panY = lerp(cfg.y0 ?? 0, cfg.y1 ?? 0, p) + breathY;
    let shakeX = 0, shakeY = 0, punchZoom = 0;
    for (const imp of cfg.impulses || []) {
      const age = lt - imp.at;
      if (age >= 0 && age < (imp.len ?? 0.65)) {
        const decay = Math.exp(-age * (imp.damp ?? 6.8));
        const amp = (imp.amp ?? 8) * decay;
        shakeX += Math.sin(age * (imp.freq ?? 44)) * amp * 0.75;
        shakeY += Math.cos(age * (imp.freq ?? 44) * 1.18) * amp;
        punchZoom += (imp.zoom ?? 0.012) * Math.sin(clamp(age / 0.22) * Math.PI) * decay;
      }
    }
    return { zoom: zoom + punchZoom, panX: panX + shakeX, panY: panY + shakeY, shakeX, shakeY };
  }

  // ---------- Strip-Warp Helper (Animate Actual Painted Pixels Seamlessly!) ----------
  // Horizontal-displacement breeze/water warp (anchored at top for hanging silks, bottom for trees, or center for water).
  function warpImgWaveH(img, dw, dh, u0, v0, u1, v1, t, opts = {}) {
    const strips = opts.strips ?? 22;
    const amp = opts.amp ?? 6.0;
    const freq = opts.freq ?? 4.2;
    const speed = opts.speed ?? 2.6;
    const phase = opts.phase ?? 0;
    const anchor = opts.anchor ?? 'top'; // 'top' | 'bottom' | 'water'
    const padU = opts.padU ?? 0.012;
    const iw = img.width, ih = img.height;
    const uMin = Math.max(0, u0 - padU), uMax = Math.min(1, u1 + padU);
    const sX = uMin * iw, sW = (uMax - uMin) * iw;
    const dX0 = -dw / 2 + uMin * dw, dW = (uMax - uMin) * dw;

    X.save();
    if (opts.ellipseClip) {
      const [cu, cv, ru, rv] = opts.ellipseClip;
      X.beginPath();
      X.ellipse(-dw / 2 + cu * dw, -dh / 2 + cv * dh, ru * dw, rv * dh, 0, 0, TAU);
      X.clip();
    } else {
      X.beginPath();
      X.rect(dX0, -dh / 2 + v0 * dh, dW, (v1 - v0) * dh);
      X.clip();
    }
    for (let i = 0; i < strips; i++) {
      const k0 = i / strips, k1 = (i + 1) / strips, km = (k0 + k1) * 0.5;
      const sv0 = lerp(v0, v1, k0), sv1 = lerp(v0, v1, k1);
      const sy = sv0 * ih, sh = Math.max(1, (sv1 - sv0) * ih);
      const dy = -dh / 2 + sv0 * dh, stripH = (sv1 - sv0) * dh + 1.2;
      const weight = anchor === 'bottom'
        ? Math.pow(1 - km, 1.35)
        : anchor === 'water'
          ? Math.sin(km * Math.PI)
          : Math.pow(km, 1.35);
      const dx = Math.sin(t * speed - km * freq + phase) * amp * weight;
      X.drawImage(img, sX, sy, sW, sh, dX0 + dx, dy, dW, stripH);
    }
    X.restore();
  }

  // Soft storybook gouache cloud (painted in plate coordinates)
  function drawGouacheCloud(cx, cy, sc, alpha = 0.68) {
    X.save();
    X.translate(cx, cy);
    X.scale(sc, sc);
    X.globalAlpha *= alpha;
    X.fillStyle = '#FFF9EC';
    X.beginPath();
    X.ellipse(0, 6, 62, 22, 0, 0, TAU);
    X.ellipse(-34, 4, 34, 20, 0, 0, TAU);
    X.ellipse(34, 6, 36, 18, 0, 0, TAU);
    X.ellipse(-8, -10, 34, 24, 0, 0, TAU);
    X.ellipse(20, -6, 26, 20, 0, 0, TAU);
    X.fill();
    X.fillStyle = 'rgba(222, 198, 178, 0.35)';
    X.beginPath();
    X.ellipse(0, 14, 58, 11, 0, 0, TAU);
    X.fill();
    X.restore();
  }

  // Soft warm flickering lantern / chandelier halo
  function drawWarmGlow(cx, cy, r, t, seed = 0, strength = 0.42, colCore = '255, 244, 196', colEdge = '248, 182, 74') {
    const flick = 0.84 + 0.16 * Math.sin(t * 4.3 + seed * 2.1) * Math.cos(t * 2.7 + seed);
    const rr = r * (0.95 + 0.06 * Math.sin(t * 3.1 + seed));
    X.save();
    X.globalCompositeOperation = 'screen';
    const g = X.createRadialGradient(cx, cy, rr * 0.05, cx, cy, rr);
    g.addColorStop(0, `rgba(${colCore}, ${(strength * flick).toFixed(3)})`);
    g.addColorStop(0.42, `rgba(${colEdge}, ${(strength * 0.48 * flick).toFixed(3)})`);
    g.addColorStop(1, `rgba(${colEdge}, 0)`);
    X.fillStyle = g;
    X.beginPath();
    X.arc(cx, cy, rr, 0, TAU);
    X.fill();
    X.restore();
  }

  // Lively animated turquoise fountain plume + concentric water ripples + splashing droplets
  function drawAnimatedFountain(cx, cy, rx, ry, jetH, t, opts = {}) {
    const droplets = opts.droplets ?? 14;
    const arcs = opts.arcs ?? 6;
    X.save();
    // 1. Expanding concentric water ripples
    for (let i = 0; i < 5; i++) {
      const u = frac(t * 0.58 + i / 5);
      const a = Math.sin(u * Math.PI) * 0.52;
      X.strokeStyle = `rgba(240, 252, 250, ${a.toFixed(3)})`;
      X.lineWidth = lerp(2.8, 1.0, u);
      X.beginPath();
      X.ellipse(cx, cy, lerp(rx * 0.12, rx * 0.92, u), lerp(ry * 0.12, ry * 0.92, u), 0, 0, TAU);
      X.stroke();
    }
    // 2. Shimmering surface glints inside basin
    for (let i = 0; i < 10; i++) {
      const ang = i * 2.39 + t * 0.25;
      const rad = 0.25 + (hash(i * 7.1) * 0.62);
      const gx = cx + Math.cos(ang) * rx * rad;
      const gy = cy + Math.sin(ang) * ry * rad;
      const tw = Math.pow(0.5 + 0.5 * Math.sin(t * 5.2 + i * 3.1), 2);
      X.fillStyle = `rgba(255, 253, 244, ${(0.55 * tw).toFixed(3)})`;
      X.beginPath();
      X.ellipse(gx, gy, 5.5 * tw + 1.5, 1.8, 0, 0, TAU);
      X.fill();
    }
    // 3. Central bubbling vertical jet + curving parabolic spray arcs
    const spoutY = opts.spoutY ?? cy;
    const peakY = spoutY - jetH * (0.94 + 0.08 * Math.sin(t * 8.5));
    const jetGrad = X.createLinearGradient(cx, spoutY, cx, peakY);
    jetGrad.addColorStop(0, 'rgba(225, 250, 248, 0.78)');
    jetGrad.addColorStop(0.6, 'rgba(252, 255, 255, 0.88)');
    jetGrad.addColorStop(1, 'rgba(255, 255, 255, 0.45)');
    X.strokeStyle = jetGrad;
    X.lineWidth = opts.jetW ?? 6.5;
    X.lineCap = 'round';
    X.beginPath();
    X.moveTo(cx, spoutY);
    X.quadraticCurveTo(cx + Math.sin(t * 7.2) * 3, (spoutY + peakY) * 0.5, cx + Math.sin(t * 6.4) * 2.5, peakY);
    X.stroke();

    // Parabolic arching water streams + animated spray pearls
    for (let i = 0; i < arcs; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const spread = (0.38 + (Math.floor(i / 2) / Math.max(1, Math.floor(arcs / 2))) * 0.52) * side;
      const landX = cx + spread * rx * (opts.arcSpread ?? 0.52);
      const landY = cy + Math.sin(i * 1.9) * ry * 0.22;
      const apexY = peakY - (6 + (i % 3) * 5) + Math.sin(t * 7 + i * 1.4) * 4;
      X.strokeStyle = 'rgba(244, 253, 252, 0.58)';
      X.lineWidth = 2.4;
      X.beginPath();
      X.moveTo(cx, peakY + 8);
      X.quadraticCurveTo((cx + landX) * 0.5, apexY, landX, landY);
      X.stroke();
    }
    for (let i = 0; i < droplets; i++) {
      const u = frac(t * (1.15 + (i % 4) * 0.16) + i / droplets);
      const dir = (hash(i * 5.3) - 0.5) * 2;
      const spanX = dir * rx * (opts.arcSpread ?? 0.58);
      const px = cx + spanX * u;
      const arcH = jetH * (0.85 + hash(i * 9.1) * 0.28);
      const py = lerp(spoutY, cy + (hash(i * 2.7) - 0.5) * ry * 0.3, u) - Math.sin(u * Math.PI) * arcH;
      const a = Math.sin(u * Math.PI) * 0.88;
      X.fillStyle = `rgba(255, 254, 248, ${a.toFixed(3)})`;
      X.beginPath();
      X.arc(px, py, 2.2 + (1 - u) * 1.8, 0, TAU);
      X.fill();
    }
    // Optional upper-bowl spillover cascades (Al-Azm Qa'a tiered fasqiya)
    if (opts.bowlSpill) {
      const { bowlY, bowlRx } = opts.bowlSpill;
      for (let i = 0; i < 6; i++) {
        const bx = cx + lerp(-bowlRx, bowlRx, (i + 0.5) / 6);
        const phase = frac(t * 1.8 + i * 0.27);
        const dropY = lerp(bowlY, cy - 2, phase);
        X.strokeStyle = 'rgba(240, 252, 250, 0.52)';
        X.lineWidth = 2.0;
        X.beginPath();
        X.moveTo(bx, bowlY);
        X.quadraticCurveTo(bx + (bx - cx) * 0.12, (bowlY + cy) * 0.5, bx + (bx - cx) * 0.18, cy - 2);
        X.stroke();
        X.fillStyle = `rgba(255, 255, 255, ${(Math.sin(phase * Math.PI) * 0.85).toFixed(3)})`;
        X.beginPath();
        X.arc(bx + (bx - cx) * 0.18 * phase, dropY, 2.2, 0, TAU);
        X.fill();
      }
    }
    X.restore();
  }

  // ---------- Location-Specific Living Backdrop Painter (Runs INSIDE Plate Camera Transform!) ----------
  function paintLivingBackdropDetails(key, img, dw, dh, t) {
    const px = u => -dw / 2 + u * dw;
    const py = v => -dh / 2 + v * dh;

    if (key === 'airport') {
      // 1. Clipped arched window sky: drifting clouds + distant climbing Damascus airliner + contrail
      X.save();
      X.beginPath();
      X.moveTo(px(0.215), py(0.64));
      X.lineTo(px(0.215), py(0.36));
      X.quadraticCurveTo(px(0.50), py(-0.07), px(0.785), py(0.36));
      X.lineTo(px(0.785), py(0.64));
      X.closePath();
      X.clip();

      // Drifting sunlit clouds outside the terminal glass (high above the flags)
      for (let i = 0; i < 4; i++) {
        const u = frac(t * (0.011 + i * 0.0025) + i * 0.27);
        drawGouacheCloud(px(lerp(0.18, 0.82, u)), py(0.15 + (i % 3) * 0.052), 0.72 + (i % 2) * 0.30, 0.52);
      }

      // Distant airliner climbing smoothly high above Mount Qasioun and both flags
      const jetU = frac(t * 0.042 + 0.12);
      const jx = px(lerp(0.24, 0.78, jetU));
      const jy = py(lerp(0.285, 0.135, jetU));
      // Soft chalky contrail behind distant jet
      const trailGrad = X.createLinearGradient(jx - 210, jy + 72, jx - 12, jy + 4);
      trailGrad.addColorStop(0, 'rgba(255, 250, 236, 0)');
      trailGrad.addColorStop(1, 'rgba(255, 250, 236, 0.52)');
      X.strokeStyle = trailGrad;
      X.lineWidth = 4.2;
      X.lineCap = 'round';
      X.beginPath();
      X.moveTo(jx - 210, jy + 72);
      X.lineTo(jx - 14, jy + 5);
      X.stroke();

      X.save();
      X.translate(jx, jy);
      X.rotate(-0.27);
      X.scale(0.68, 0.68);
      X.fillStyle = '#FBF6EA';
      X.strokeStyle = 'rgba(74, 42, 59, 0.55)';
      X.lineWidth = 2.0;
      X.beginPath();
      X.ellipse(0, 0, 34, 7.5, 0, 0, TAU);
      X.fill(); X.stroke();
      // Teal tail fin & swept wing matching the Syrian airliner aesthetic
      X.fillStyle = '#3E8D86';
      X.beginPath(); X.moveTo(-26, -3); X.lineTo(-37, -18); X.lineTo(-22, -18); X.lineTo(-15, -4); X.closePath(); X.fill();
      X.beginPath(); X.moveTo(-6, 1); X.lineTo(-18, 15); X.lineTo(-4, 13); X.lineTo(8, 2); X.closePath(); X.fill();
      X.restore();

      // Re-stroke thin architectural glass mullions softly in front so clouds & climbing jet sit OUTSIDE the window
      X.strokeStyle = 'rgba(130, 86, 56, 0.48)';
      X.lineWidth = 5;
      for (const mu of [0.348, 0.448, 0.558, 0.658]) {
        X.beginPath(); X.moveTo(px(mu), py(0.08)); X.lineTo(px(mu), py(0.64)); X.stroke();
      }
      X.beginPath(); X.moveTo(px(0.21), py(0.258)); X.lineTo(px(0.79), py(0.258)); X.stroke();
      X.restore();

      // Blinking aviation beacons on the parked airliner (wingtip & tail strobe)
      const strobe = Math.pow(Math.max(0, Math.sin(t * 4.8)), 6);
      if (strobe > 0.05) {
        drawWarmGlow(px(0.676), py(0.434), 22, t, 1, 0.65 * strobe, '255, 160, 120', '235, 70, 56');
        drawWarmGlow(px(0.552), py(0.546), 18, t, 2, 0.55 * strobe, '255, 250, 220', '255, 220, 120');
      }

      // 2. Gently swaying indoor palm fronds on left & right walls
      warpImgWaveH(img, dw, dh, 0.0, 0.24, 0.115, 0.54, t, { strips: 16, amp: 4.8, freq: 3.2, speed: 1.9, anchor: 'bottom', padU: 0.008 });
      warpImgWaveH(img, dw, dh, 0.885, 0.25, 1.0, 0.55, t, { strips: 16, amp: 4.8, freq: 3.2, speed: 2.0, phase: 1.3, anchor: 'bottom', padU: 0.008 });

      // 4. Warm breathing glow on the 4 brass globe pendant lamps
      for (const [lu, lv, lr, sd] of [[0.111, 0.138, 95, 1], [0.215, 0.244, 72, 2], [0.793, 0.246, 72, 3], [0.895, 0.136, 95, 4]]) {
        drawWarmGlow(px(lu), py(lv), lr, t, sd, 0.34);
      }
      return;
    }

    if (key === 'umayyad_court') {
      // 1. Drifting painted clouds in the upper turquoise Damascus sky
      X.save();
      X.beginPath();
      X.rect(px(0), py(0), dw, dh * 0.34);
      X.clip();
      for (let i = 0; i < 4; i++) {
        const u = frac(t * (0.009 + i * 0.002) + i * 0.26);
        drawGouacheCloud(px(lerp(-0.08, 1.08, u)), py(0.08 + (i % 3) * 0.055), 0.85 + (i % 2) * 0.35, 0.42);
      }
      X.restore();

      // 2. Slowly drifting sunlit cloud-shadow band gliding across the polished marble courtyard
      const shU = frac(t * 0.032 + 0.15);
      const shX = px(lerp(-0.35, 1.35, shU));
      X.save();
      const sg = X.createLinearGradient(shX - 240, py(0.66), shX + 240, py(1.0));
      sg.addColorStop(0, 'rgba(64, 48, 72, 0)');
      sg.addColorStop(0.5, 'rgba(64, 48, 72, 0.11)');
      sg.addColorStop(1, 'rgba(64, 48, 72, 0)');
      X.fillStyle = sg;
      X.fillRect(px(0), py(0.66), dw, dh * 0.34);
      X.restore();

      // 3. Golden mosaic shimmer on the Dome of the Treasury & sunlit marble sparkles
      for (let i = 0; i < 10; i++) {
        const gx = px(0.765 + hash(i * 4.1) * 0.155);
        const gy = py(0.30 + hash(i * 6.7) * 0.175);
        const tw = Math.pow(0.5 + 0.5 * Math.sin(t * 3.8 + i * 2.4), 3);
        if (tw > 0.2) drawStarFlair(gx, gy, 4.5 + tw * 5.5, `rgba(255, 246, 198, ${(tw * 0.85).toFixed(3)})`);
      }
      for (let i = 0; i < 8; i++) {
        const mx = px(0.12 + hash(i * 8.3) * 0.72);
        const my = py(0.71 + hash(i * 5.9) * 0.22);
        const tw = Math.pow(0.5 + 0.5 * Math.sin(t * 2.9 + i * 3.2), 3);
        X.fillStyle = `rgba(255, 250, 232, ${(tw * 0.42).toFixed(3)})`;
        X.beginPath(); X.ellipse(mx, my, 18 * tw + 6, 3.2, 0, 0, TAU); X.fill();
      }
      return;
    }

    if (key === 'umayyad_in') {
      // 1. Breathing golden clerestory sunbeams from the upper-right arched windows
      X.save();
      X.globalCompositeOperation = 'screen';
      const pulse = 0.82 + 0.18 * Math.sin(t * 0.9);
      for (let i = 0; i < 3; i++) {
        const su = 0.695 + i * 0.048;
        const sv = 0.19 - i * 0.055;
        const drift = Math.sin(t * 0.65 + i * 1.4) * 18;
        const bg = X.createLinearGradient(px(su), py(sv), px(su - 0.34), py(0.76));
        bg.addColorStop(0, `rgba(255, 242, 200, ${(0.16 * pulse).toFixed(3)})`);
        bg.addColorStop(0.65, `rgba(255, 232, 178, ${(0.06 * pulse).toFixed(3)})`);
        bg.addColorStop(1, 'rgba(255, 232, 178, 0)');
        X.fillStyle = bg;
        X.beginPath();
        X.moveTo(px(su) - 18, py(sv));
        X.lineTo(px(su) + 22, py(sv));
        X.lineTo(px(su - 0.26) + drift, py(0.78));
        X.lineTo(px(su - 0.38) + drift, py(0.78));
        X.closePath();
        X.fill();
      }
      X.restore();

      // 2. Three glowing, gently flickering Golden Chandeliers + twinkling crystal drops
      const chandeliers = [
        [0.500, 0.132, 165, 1, 0.50],
        [0.384, 0.342, 110, 2, 0.44],
        [0.615, 0.342, 110, 3, 0.44],
      ];
      for (const [cu, cv, cr, sd, st] of chandeliers) {
        drawWarmGlow(px(cu), py(cv), cr, t, sd, st);
        for (let c = -2; c <= 2; c++) {
          const tw = Math.pow(0.5 + 0.5 * Math.sin(t * 6.2 + sd * 3.1 + c * 1.9), 2);
          X.fillStyle = `rgba(255, 252, 224, ${(0.45 + 0.5 * tw).toFixed(3)})`;
          X.beginPath();
          X.arc(px(cu) + c * (cr * 0.14), py(cv) + Math.abs(c) * 3 - 4, 2.2 + tw * 2.2, 0, TAU);
          X.fill();
        }
      }
      // Subtle emerald glow breathing across the Shrine of Prophet Yahya dome
      drawWarmGlow(px(0.500), py(0.345), 115, t, 5, 0.16, '182, 245, 212', '86, 178, 140');
      return;
    }

    if (key === 'azm_court') {
      // 1. Drifting sky clouds + gently swaying cypress & bitter-orange tree crown
      X.save();
      X.beginPath(); X.rect(px(0), py(0), dw, dh * 0.245); X.clip();
      for (let i = 0; i < 3; i++) {
        const u = frac(t * (0.010 + i * 0.002) + i * 0.34);
        drawGouacheCloud(px(lerp(-0.08, 1.08, u)), py(0.08 + i * 0.035), 0.78 + (i % 2) * 0.28, 0.45);
      }
      X.restore();
      warpImgWaveH(img, dw, dh, 0.372, 0.0, 0.466, 0.246, t, { strips: 14, amp: 4.5, freq: 2.8, speed: 1.7, anchor: 'bottom', padU: 0.010 });
      warpImgWaveH(img, dw, dh, 0.805, 0.185, 1.0, 0.520, t, { strips: 18, amp: 5.8, freq: 3.4, speed: 2.1, phase: 0.9, anchor: 'bottom', padU: 0.012 });

      // 2. Warm breathing shimmer on the 5 courtyard arcade lanterns
      for (let i = 0; i < 5; i++) {
        drawWarmGlow(px(0.228 + i * 0.136), py(0.418), 54, t, i + 1, 0.30);
      }

      // 3. Living Turquoise Octagonal Fountain (Bahra): water shimmer warp + ripples + lively jet & droplets!
      warpImgWaveH(img, dw, dh, 0.0, 0.730, 0.245, 0.880, t, {
        strips: 18, amp: 3.4, freq: 8.5, speed: 3.4, anchor: 'water', padU: 0.006,
        ellipseClip: [0.092, 0.805, 0.145, 0.068],
      });
      drawAnimatedFountain(px(0.089), py(0.806), dw * 0.125, dh * 0.052, dh * 0.145, t, {
        spoutY: py(0.794), jetW: 6.2, droplets: 16, arcs: 6, arcSpread: 0.50,
      });

      // 4. Drifting white Damascus orange-blossom petals fluttering lazily from the naranj tree
      for (let i = 0; i < 14; i++) {
        const u = frac(t * (0.085 + (i % 4) * 0.018) + i * 0.19);
        const bx = px(lerp(0.95 - (i % 3) * 0.06, 0.28 + (i % 5) * 0.11, u)) + Math.sin(t * 2.6 + i * 2.1) * 24;
        const by = py(lerp(0.26 + (i % 4) * 0.055, 0.78 + (i % 3) * 0.06, u)) + Math.cos(t * 3.1 + i) * 12;
        const alpha = Math.sin(u * Math.PI) * 0.86;
        X.save();
        X.translate(bx, by);
        X.rotate(t * (1.8 + (i % 3) * 0.7) + i);
        X.globalAlpha *= alpha;
        X.fillStyle = i % 4 === 0 ? '#96B56A' : '#FFFDF5';
        X.strokeStyle = 'rgba(74, 42, 59, 0.35)';
        X.lineWidth = 1.1;
        X.beginPath();
        X.ellipse(0, 0, i % 4 === 0 ? 7.5 : 5.5, i % 4 === 0 ? 3.5 : 4.0, 0, 0, TAU);
        X.fill(); X.stroke();
        X.restore();
      }
      return;
    }

    if (key === 'azm_qaa') {
      // 1. Living Indoor Marble Fountain (Fasqiya) in center of the Qa'a!
      warpImgWaveH(img, dw, dh, 0.395, 0.568, 0.605, 0.650, t, {
        strips: 16, amp: 2.8, freq: 9.0, speed: 3.1, anchor: 'water', padU: 0.005,
        ellipseClip: [0.500, 0.610, 0.098, 0.036],
      });
      drawAnimatedFountain(px(0.500), py(0.612), dw * 0.088, dh * 0.030, dh * 0.044, t, {
        spoutY: py(0.542), jetW: 4.0, droplets: 10, arcs: 4, arcSpread: 0.32,
        bowlSpill: { bowlY: py(0.565), bowlRx: dw * 0.028 },
      });

      // 2. Flickering brass ceiling & alcove lanterns
      const qaaLanterns = [
        [0.500, 0.168, 130, 1, 0.48],
        [0.288, 0.195, 96, 2, 0.40],
        [0.712, 0.195, 96, 3, 0.40],
        [0.114, 0.258, 72, 4, 0.34],
        [0.886, 0.258, 72, 5, 0.34],
        [0.336, 0.334, 62, 6, 0.30],
        [0.664, 0.334, 62, 7, 0.30],
      ];
      for (const [lu, lv, lr, sd, st] of qaaLanterns) drawWarmGlow(px(lu), py(lv), lr, t, sd, st);

      // 3. Soft breathing stained-glass (qamariya) jewel sparkles & sunlit shafts on the right arches
      const jewelCols = ['255,212,110', '238,118,128', '118,214,192', '142,178,248'];
      for (let i = 0; i < 12; i++) {
        const jx = px(0.62 + (i % 4) * 0.07 + Math.sin(t * 0.7 + i) * 0.015);
        const jy = py(0.26 + Math.floor(i / 4) * 0.10 + Math.cos(t * 0.8 + i * 1.3) * 0.015);
        const tw = 0.22 + 0.38 * (0.5 + 0.5 * Math.sin(t * 2.4 + i * 1.7));
        X.fillStyle = `rgba(${jewelCols[i % jewelCols.length]}, ${tw.toFixed(3)})`;
        X.beginPath(); X.arc(jx, jy, 4.5 + (i % 3) * 2.5, 0, TAU); X.fill();
      }
      return;
    }

    if (key === 'souq_day') {
      // 1. Drifting clouds in the bright exit arch behind the Roman Temple of Jupiter
      X.save();
      X.beginPath();
      X.moveTo(px(0.422), py(0.62));
      X.lineTo(px(0.422), py(0.35));
      X.quadraticCurveTo(px(0.50), py(0.16), px(0.578), py(0.35));
      X.lineTo(px(0.578), py(0.62));
      X.closePath();
      X.clip();
      for (let i = 0; i < 2; i++) {
        const u = frac(t * 0.016 + i * 0.52);
        drawGouacheCloud(px(lerp(0.40, 0.60, u)), py(0.29 + i * 0.055), 0.42 + i * 0.14, 0.52);
      }
      X.restore();

      // 2. Twinkling starry roof pinholes + drifting diagonal golden pinhole sunbeams!
      X.save();
      X.globalCompositeOperation = 'screen';
      const pinholes = [
        [0.42, 0.07], [0.48, 0.04], [0.55, 0.06], [0.61, 0.05], [0.66, 0.11], [0.52, 0.12], [0.58, 0.15],
      ];
      for (let i = 0; i < pinholes.length; i++) {
        const [pu, pv] = pinholes[i];
        const tw = 0.65 + 0.35 * Math.sin(t * 2.6 + i * 1.9);
        const sway = Math.sin(t * 0.55 + i) * 14;
        const bg = X.createLinearGradient(px(pu), py(pv), px(pu - 0.18), py(0.68));
        bg.addColorStop(0, `rgba(255, 248, 214, ${(0.20 * tw).toFixed(3)})`);
        bg.addColorStop(0.55, `rgba(255, 236, 178, ${(0.07 * tw).toFixed(3)})`);
        bg.addColorStop(1, 'rgba(255, 236, 178, 0)');
        X.fillStyle = bg;
        X.beginPath();
        X.moveTo(px(pu) - 6, py(pv));
        X.lineTo(px(pu) + 8, py(pv));
        X.lineTo(px(pu - 0.14) + sway, py(0.68));
        X.lineTo(px(pu - 0.21) + sway, py(0.68));
        X.closePath();
        X.fill();
        X.fillStyle = `rgba(255, 253, 238, ${(0.55 + 0.45 * tw).toFixed(3)})`;
        X.beginPath(); X.arc(px(pu), py(pv), 2.4 + tw * 1.8, 0, TAU); X.fill();
      }
      X.restore();

      // 3. Breeze-swaying painted Damascus hanging silks on left & right shopfronts!
      warpImgWaveH(img, dw, dh, 0.044, 0.340, 0.160, 0.720, t, { strips: 22, amp: 6.5, freq: 4.2, speed: 2.3, phase: 0.4, anchor: 'top', padU: 0.010 });
      warpImgWaveH(img, dw, dh, 0.840, 0.340, 0.956, 0.715, t, { strips: 22, amp: 6.5, freq: 4.2, speed: 2.1, phase: 2.1, anchor: 'top', padU: 0.010 });

      // 4. Warm pulsing glow on the hanging bazaar lanterns along both sides
      const dayLanterns = [
        [0.173, 0.356, 68], [0.275, 0.425, 52], [0.345, 0.466, 40], [0.382, 0.495, 32],
        [0.826, 0.356, 68], [0.723, 0.425, 52], [0.655, 0.466, 40], [0.618, 0.495, 32],
      ];
      dayLanterns.forEach(([lu, lv, lr], idx) => drawWarmGlow(px(lu), py(lv), lr, t, idx + 1, 0.30));
      return;
    }

    if (key === 'souq_eve') {
      // 1. Glowing Damascus Crescent Moon + Twinkling Night Stars + Delicate Shooting Star inside the arch!
      X.save();
      X.beginPath();
      X.moveTo(px(0.398), py(0.64));
      X.lineTo(px(0.398), py(0.36));
      X.quadraticCurveTo(px(0.50), py(0.11), px(0.602), py(0.36));
      X.lineTo(px(0.602), py(0.64));
      X.closePath();
      X.clip();
      drawWarmGlow(px(0.495), py(0.282), 92, t, 1, 0.36, '255, 248, 214', '214, 200, 152');
      const stars = [
        [0.43, 0.26], [0.45, 0.31], [0.42, 0.35], [0.46, 0.23], [0.53, 0.24], [0.56, 0.28],
        [0.57, 0.33], [0.54, 0.31], [0.44, 0.39], [0.58, 0.38], [0.48, 0.22], [0.52, 0.34],
      ];
      stars.forEach(([su, sv], i) => {
        const tw = Math.pow(0.5 + 0.5 * Math.sin(t * (2.8 + (i % 4) * 0.7) + i * 2.1), 2);
        const r = 1.6 + tw * 3.8;
        drawStarFlair(px(su), py(sv), r, `rgba(255, 250, 224, ${(0.35 + 0.65 * tw).toFixed(3)})`);
      });
      // Occasional delicate shooting star gliding across the twilight Damascus sky
      const shootPhase = frac(t * 0.14 + 0.35);
      if (shootPhase < 0.16) {
        const k = shootPhase / 0.16;
        const sx = px(lerp(0.58, 0.42, k)), sy = py(lerp(0.23, 0.33, k));
        const a = Math.sin(k * Math.PI) * 0.85;
        const stg = X.createLinearGradient(sx, sy, sx + 75, sy - 42);
        stg.addColorStop(0, `rgba(255, 252, 232, ${a.toFixed(3)})`);
        stg.addColorStop(1, 'rgba(255, 252, 232, 0)');
        X.strokeStyle = stg; X.lineWidth = 2.6; X.lineCap = 'round';
        X.beginPath(); X.moveTo(sx, sy); X.lineTo(sx + 75, sy - 42); X.stroke();
      }
      X.restore();

      // 2. Gently swaying evening silk drapes
      warpImgWaveH(img, dw, dh, 0.0, 0.330, 0.115, 0.620, t, { strips: 18, amp: 5.2, freq: 3.8, speed: 1.9, anchor: 'top', padU: 0.008 });
      warpImgWaveH(img, dw, dh, 0.888, 0.330, 1.0, 0.620, t, { strips: 18, amp: 5.2, freq: 3.8, speed: 2.0, phase: 1.5, anchor: 'top', padU: 0.008 });

      // 3. Rich flickering Ottoman Wall Lanterns + warm pulsing cobblestone light pools!
      const eveLanterns = [
        [0.183, 0.402, 138, 0.64, 0.24, 0.72],
        [0.280, 0.452, 98, 0.56, 0.31, 0.68],
        [0.333, 0.478, 72, 0.48, 0.36, 0.66],
        [0.818, 0.402, 138, 0.64, 0.76, 0.72],
        [0.724, 0.452, 98, 0.56, 0.69, 0.68],
        [0.670, 0.478, 72, 0.48, 0.64, 0.66],
      ];
      eveLanterns.forEach(([lu, lv, lr, st, pu, pv], i) => {
        drawWarmGlow(px(lu), py(lv), lr, t, i * 1.7 + 1, st);
        // Subtle warm cobblestone lantern reflection breathing on the bazaar floor
        const flick = 0.8 + 0.2 * Math.sin(t * 4.1 + i * 2.3);
        X.save();
        X.globalCompositeOperation = 'screen';
        const pg = X.createRadialGradient(px(pu), py(pv), 4, px(pu), py(pv), lr * 0.95);
        pg.addColorStop(0, `rgba(255, 204, 112, ${(0.16 * flick).toFixed(3)})`);
        pg.addColorStop(1, 'rgba(255, 186, 84, 0)');
        X.fillStyle = pg;
        X.beginPath(); X.ellipse(px(pu), py(pv), lr * 0.95, lr * 0.32, 0, 0, TAU); X.fill();
        X.restore();
      });

      // 4. Drifting warm golden evening fireflies / lantern glow motes
      for (let i = 0; i < 16; i++) {
        const u = frac(t * (0.045 + (i % 4) * 0.012) + i * 0.17);
        const fx = px(0.14 + hash(i * 4.7) * 0.72) + Math.sin(t * 2.1 + i * 2.4) * 26;
        const fy = py(lerp(0.84, 0.26, u));
        const glow = Math.sin(u * Math.PI) * (0.45 + 0.55 * Math.sin(t * 4.6 + i * 3.1));
        if (glow > 0.08) drawWarmGlow(fx, fy, 16 + (i % 3) * 6, t, i, glow * 0.55);
      }
    }
  }

  // ---------- 2.5D Foreground Parallax Framing (Draws Softly in Extreme Frame Corners AFTER Characters!) ----------
  function drawForegroundParallax(key, t, cam = {}) {
    const pxOff = (cam.panX ?? 0) * 1.55;
    const pyOff = (cam.panY ?? 0) * 1.40;
    X.save();
    X.translate(pxOff, pyOff);

    if (key === 'airport') {
      // Soft foreground swaying palm frond tips framing the extreme top-left & top-right corners
      for (const side of [-1, 1]) {
        const sway = Math.sin(t * 1.65 + (side > 0 ? 1.4 : 0)) * 0.045;
        X.save();
        X.translate(side < 0 ? -24 : W + 24, -12);
        X.scale(side < 0 ? 1 : -1, 1);
        X.rotate(sway);
        X.globalAlpha = 0.62;
        for (let f = 0; f < 4; f++) {
          const ang = 0.22 + f * 0.24;
          const len = 185 - f * 18;
          X.save();
          X.rotate(ang);
          X.fillStyle = f % 2 === 0 ? '#2D5852' : '#3C6D63';
          X.strokeStyle = 'rgba(59, 32, 48, 0.45)';
          X.lineWidth = 2.2;
          X.beginPath();
          X.moveTo(0, 0);
          X.quadraticCurveTo(len * 0.55, -24, len, 6);
          X.quadraticCurveTo(len * 0.52, 16, 0, 0);
          X.fill(); X.stroke();
          X.restore();
        }
        X.restore();
      }
    } else if (key === 'azm_court') {
      // Painterly overhanging bitter-orange branch swaying softly in the extreme top-right corner
      const sway = Math.sin(t * 1.55) * 0.04;
      X.save();
      X.translate(W + 30, -18);
      X.rotate(sway);
      X.strokeStyle = '#5B3A2C';
      X.lineWidth = 10;
      X.lineCap = 'round';
      X.beginPath(); X.moveTo(10, 10); X.quadraticCurveTo(-110, 62, -230, 96); X.stroke();
      const leaves = [[-68, 42, -0.5], [-115, 56, 0.4], [-152, 74, -0.4], [-196, 86, 0.3], [-228, 96, -0.2], [-96, 82, 0.8]];
      for (const [lx, ly, la] of leaves) {
        X.save();
        X.translate(lx, ly); X.rotate(la);
        X.fillStyle = '#4B7843'; X.strokeStyle = 'rgba(59, 32, 48, 0.55)'; X.lineWidth = 2.2;
        X.beginPath(); X.ellipse(0, 0, 34, 15, 0, 0, TAU); X.fill(); X.stroke();
        X.restore();
      }
      // Two bright gouache bitter oranges + white blossoms hanging from the foreground branch
      drawBitterOrange(-134, 86, 1.35);
      drawBitterOrange(-198, 118, 1.12);
      for (const [bx, by] of [[-82, 58], [-168, 66]]) {
        X.fillStyle = '#FFFDF5'; X.strokeStyle = 'rgba(74, 42, 59, 0.4)'; X.lineWidth = 1.4;
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * TAU;
          X.beginPath(); X.arc(bx + Math.cos(a) * 6, by + Math.sin(a) * 6, 4.5, 0, TAU); X.fill(); X.stroke();
        }
        X.fillStyle = '#E8B642'; X.beginPath(); X.arc(bx, by, 3.2, 0, TAU); X.fill();
      }
      X.restore();
    } else if (key === 'souq_eve') {
      // Two softly glowing pendulum-swaying foreground Ottoman brass lanterns in extreme upper corners!
      for (const [lx, ph] of [[92, 0], [W - 92, 1.9]]) {
        const swing = Math.sin(t * 1.45 + ph) * 0.075;
        X.save();
        X.translate(lx, -8);
        X.rotate(swing);
        X.strokeStyle = '#3B2030'; X.lineWidth = 3.2;
        X.beginPath(); X.moveTo(0, 0); X.lineTo(0, 102); X.stroke();
        // Warm glow halo around foreground brass lantern
        drawWarmGlow(0, 144, 130, t, ph + 3, 0.44);
        // Brass dome cap, glowing pierced body, and finial
        X.fillStyle = '#4B2B3A'; X.strokeStyle = '#2B1422'; X.lineWidth = 2.4;
        X.beginPath(); X.moveTo(-22, 114); X.quadraticCurveTo(0, 88, 22, 114); X.closePath(); X.fill(); X.stroke();
        const lg = X.createRadialGradient(0, 140, 4, 0, 140, 28);
        lg.addColorStop(0, '#FFF8D4'); lg.addColorStop(0.6, '#F4BE52'); lg.addColorStop(1, '#B86A28');
        X.fillStyle = lg;
        X.beginPath(); X.moveTo(-20, 114); X.lineTo(-14, 168); X.lineTo(14, 168); X.lineTo(20, 114); X.closePath(); X.fill(); X.stroke();
        // Lattice ribs
        X.strokeStyle = 'rgba(75, 43, 58, 0.65)'; X.lineWidth = 2;
        X.beginPath(); X.moveTo(0, 114); X.lineTo(0, 168); X.moveTo(-17, 140); X.lineTo(17, 140); X.stroke();
        X.fillStyle = '#4B2B3A';
        X.beginPath(); X.moveTo(-14, 168); X.lineTo(0, 184); X.lineTo(14, 168); X.closePath(); X.fill();
        X.restore();
      }
    } else if (key === 'souq_day') {
      // Subtle sunlit silk banner corner silhouettes swaying gently at extreme top edges
      for (const side of [-1, 1]) {
        const sw = Math.sin(t * 2.0 + (side > 0 ? 1.6 : 0)) * 9;
        X.save();
        X.globalAlpha = 0.50;
        X.fillStyle = side < 0 ? '#8B2E3C' : '#245A58';
        X.strokeStyle = 'rgba(59, 32, 48, 0.5)';
        X.lineWidth = 2.5;
        X.beginPath();
        if (side < 0) {
          X.moveTo(-28, -20); X.lineTo(95, -20);
          X.quadraticCurveTo(68 + sw, 115, 22 + sw * 1.4, 215);
          X.lineTo(-28, 235);
        } else {
          X.moveTo(W + 28, -20); X.lineTo(W - 95, -20);
          X.quadraticCurveTo(W - 68 + sw, 115, W - 22 + sw * 1.4, 215);
          X.lineTo(W + 28, 235);
        }
        X.closePath(); X.fill(); X.stroke();
        X.restore();
      }
    } else if (key === 'umayyad_in' || key === 'azm_qaa') {
      // Soft shadowed architectural edge framing for rich 2.5D cathedral/palace depth
      X.save();
      const lgL = X.createLinearGradient(-30, 0, 88, 0);
      lgL.addColorStop(0, 'rgba(42, 20, 32, 0.42)'); lgL.addColorStop(1, 'rgba(42, 20, 32, 0)');
      X.fillStyle = lgL; X.fillRect(-40, -30, 128, H + 60);
      const lgR = X.createLinearGradient(W + 30, 0, W - 88, 0);
      lgR.addColorStop(0, 'rgba(42, 20, 32, 0.42)'); lgR.addColorStop(1, 'rgba(42, 20, 32, 0)');
      X.fillStyle = lgR; X.fillRect(W - 88, -30, 128, H + 60);
      X.restore();
    }

    X.restore();
  }

  // ---------- Painted Background Renderer (Ken Burns + Pixel-Locked Living Details!) ----------
  function drawBackdrop(img, opts = {}) {
    if (!img) {
      X.fillStyle = '#8C6278';
      X.fillRect(0, 0, W, H);
      return;
    }
    const zoom = opts.zoom ?? 1.02;
    const panX = opts.panX ?? 0;
    const panY = opts.panY ?? 0;
    const baseScale = Math.max(W / img.width, H / img.height);
    const dw = img.width * baseScale * zoom;
    const dh = img.height * baseScale * zoom;

    X.save();
    X.translate(W / 2 + panX, H / 2 + panY);
    X.drawImage(img, -dw / 2, -dh / 2, dw, dh);
    if (opts.liveKey && opts.t !== undefined) {
      paintLivingBackdropDetails(opts.liveKey, img, dw, dh, opts.t);
    }
    X.restore();

    if (opts.tint) {
      X.save();
      X.fillStyle = opts.tint;
      X.fillRect(0, 0, W, H);
      X.restore();
    }
  }

  // ---------- Atmospheric Storybook Light Shafts, Dust Motes & Cold-Press Paper Grain ----------
  function storybookFinish(t, opts = {}) {
    const strength = opts.beamStrength ?? 0.78;
    const evening = !!opts.evening;
    if (strength > 0) {
      X.save();
      if (!evening) {
        const beamPulse = 0.86 + 0.14 * Math.sin(t * 0.85);
        const beamShift = Math.sin(t * 0.48) * 26;
        const g = X.createLinearGradient(W, 0, W * 0.25, H);
        g.addColorStop(0, `rgba(255, 245, 220, ${(0.18 * strength * beamPulse).toFixed(3)})`);
        g.addColorStop(0.55, `rgba(255, 236, 200, ${(0.06 * strength * beamPulse).toFixed(3)})`);
        g.addColorStop(1, 'rgba(255, 236, 200, 0)');
        X.fillStyle = g;
        X.beginPath();
        X.moveTo(W * 0.70 + beamShift * 0.4, 0); X.lineTo(W, 0); X.lineTo(W, H * 0.65);
        X.lineTo(W * 0.22 + beamShift, H); X.lineTo(W * 0.08 + beamShift, H); X.closePath();
        X.fill();
      }
      for (let i = 0; i < 24; i++) {
        const mx = ((i * 197.3 + t * (9 + (i % 5) * 3.5)) % (W + 80)) - 40;
        const my = ((i * 113.7 + Math.sin(t * 0.9 + i * 1.4) * 28 + t * 4.5) % (H + 60)) - 30;
        const pulse = 0.26 + 0.42 * (0.5 + 0.5 * Math.sin(t * 2.2 + i * 2.3));
        X.fillStyle = evening
          ? `rgba(255, 224, 146, ${pulse * strength})`
          : `rgba(255, 247, 226, ${pulse * strength})`;
        X.beginPath();
        X.arc(mx, my, (evening ? 2.1 : 1.5) + (i % 4) * 1.0, 0, Math.PI * 2);
        X.fill();
      }
      X.restore();
    }

    // Unified cold-press watercolor paper grain
    X.save();
    X.globalAlpha = opts.grainAlpha ?? 0.46;
    X.drawImage(getPaperGrainCanvas(), 0, 0, W, H);
    X.restore();

    // Soft dusty-plum storybook edge vignette
    X.save();
    const vg = X.createRadialGradient(W / 2, H / 2, H * 0.44, W / 2, H / 2, W * 0.68);
    vg.addColorStop(0, 'rgba(54, 28, 42, 0)');
    vg.addColorStop(1, `rgba(54, 28, 42, ${opts.vignette ?? 0.24})`);
    X.fillStyle = vg;
    X.fillRect(0, 0, W, H);
    X.restore();
  }

  // ---------- Animated Storybook Doves (Umayyad Courtyard — Multi-Depth Wheeling Flock!) ----------
  function drawStoryDoves(t) {
    for (let i = 0; i < 9; i++) {
      const far = i >= 5;
      const u = frac(t * (far ? 0.028 + (i - 5) * 0.005 : 0.048 + i * 0.007) + i * 0.17);
      const dx = far ? lerp(-60, W + 60, u) : lerp(W + 80, -80, u);
      const dy = (far ? 78 + (i - 5) * 34 : 132 + i * 42) + Math.sin(t * (far ? 1.8 : 2.5) + i * 1.8) * (far ? 14 : 24);
      const flap = Math.sin(t * (far ? 11.5 : 9.4) + i * 2.1);
      const sc = far ? (0.36 + (i % 2) * 0.14) : (0.68 + (i % 3) * 0.24);
      X.save();
      X.translate(dx, dy);
      X.scale(far ? -sc : sc, sc);
      X.strokeStyle = far ? 'rgba(74, 42, 59, 0.36)' : 'rgba(74, 42, 59, 0.58)';
      X.fillStyle = far ? 'rgba(255, 252, 246, 0.76)' : 'rgba(255, 252, 246, 0.94)';
      X.lineWidth = 2.2;
      X.beginPath();
      X.moveTo(-22, -6 * flap);
      X.quadraticCurveTo(-8, -18 * flap - 4, 0, 0);
      X.quadraticCurveTo(8, -18 * flap - 4, 22, -6 * flap);
      X.quadraticCurveTo(8, 4, 0, 5);
      X.quadraticCurveTo(-8, 4, -22, -6 * flap);
      X.fill();
      X.stroke();
      X.restore();
    }
  }

  // ---------- Universal Painterly Gouache Character Wrapper (`source-atop` shader!) ----------
  // Renders Jenna, Danny, any Palm Pal, or any Arabic Palm Pal onto a scratch canvas, applies
  // colored-pencil hatch tooth + directional sunlit/evening gouache wash inside the silhouette,
  // grounds it with a soft radial contact shadow (plus optional marble reflection), and remaps anchors!
  const ARABIC_SET = new Set(['layalina', 'mashi', 'zaatar']);
  const PALM_SET = new Set(['eve', 'zelie', 'kringle', 'crumble', 'bertie']);

  function drawStoryChar(id, x, y, s, opts = {}) {
    const t = opts.t ?? 0;
    const isHuman = id === 'jenna' || id === 'danny';
    const jump = opts.jump ?? 0;
    const mode = opts.light || 'day'; // 'day' | 'interior' | 'evening'

    // Soft radial painterly contact shadow on the painted floor
    if (!opts.noShadow) {
      const shScale = clamp(1 - jump / 7, 0.38, 1.0);
      const rx = (isHuman ? s * 3.4 : s * 4.5) * shScale;
      const ry = Math.max(9, (isHuman ? s * 0.78 : s * 1.05) * shScale);
      X.save();
      const sg = X.createRadialGradient(x, y + 4, 2, x, y + 4, rx);
      sg.addColorStop(0, `rgba(46, 22, 36, ${0.36 * shScale})`);
      sg.addColorStop(0.65, `rgba(46, 22, 36, ${0.14 * shScale})`);
      sg.addColorStop(1, 'rgba(46, 22, 36, 0)');
      X.fillStyle = sg;
      X.beginPath();
      X.ellipse(x, y + 4, rx, ry, 0, 0, Math.PI * 2);
      X.fill();
      X.restore();
    }

    const cv = getCharScratch();
    const pc = CACHE.charCtx;
    const cx = 550, cy = 820;
    pc.setTransform(1, 0, 0, 1, 0, 0);
    pc.clearRect(0, 0, cv.width, cv.height);

    const rigOpts = {
      t,
      mouth: mouthFor(t, id, opts.restMouth ?? 'smile', opts.mouth, isHuman),
      noShadow: true,
      ...opts,
      emote: undefined, // Rendered in screen space after anchor remap so overlay() uses true screen coords
    };

    const outer = X;
    let rawA = null;
    X = pc;
    try {
      if (id === 'jenna') rawA = jenna(cx, cy, s, rigOpts);
      else if (id === 'danny') rawA = danny(cx, cy, s, rigOpts);
      else if (ARABIC_SET.has(id)) rawA = arabicPalmPals(cx, cy, s, { ...rigOpts, pal: id });
      else if (PALM_SET.has(id)) rawA = palmPals(cx, cy, s, { ...rigOpts, pal: id });
    } finally {
      X = outer;
    }

    // Apply gouache colored-pencil hatch tooth + directional storybook lighting INSIDE silhouette
    pc.save();
    pc.globalCompositeOperation = 'source-atop';
    pc.globalAlpha = isHuman ? 0.62 : 0.76;
    pc.fillStyle = CACHE.charHatch;
    pc.fillRect(0, 0, cv.width, cv.height);

    pc.globalAlpha = 1.0;
    const hSpan = isHuman ? s * 28 : s * 11;
    const wSpan = isHuman ? s * 8 : s * 5.5;
    const lg = pc.createLinearGradient(cx + wSpan, cy - hSpan, cx - wSpan, cy + s * 1.5);
    if (mode === 'evening') {
      lg.addColorStop(0, 'rgba(255, 220, 148, 0.28)');
      lg.addColorStop(0.55, 'rgba(64, 42, 74, 0.06)');
      lg.addColorStop(1, 'rgba(38, 22, 58, 0.30)');
    } else if (mode === 'interior') {
      lg.addColorStop(0, 'rgba(255, 232, 178, 0.25)');
      lg.addColorStop(0.55, 'rgba(84, 52, 42, 0.04)');
      lg.addColorStop(1, 'rgba(62, 32, 40, 0.22)');
    } else {
      lg.addColorStop(0, 'rgba(255, 246, 222, 0.25)');
      lg.addColorStop(0.52, 'rgba(255, 238, 210, 0.02)');
      lg.addColorStop(1, 'rgba(78, 40, 58, 0.20)');
    }
    pc.fillStyle = lg;
    pc.fillRect(0, 0, cv.width, cv.height);
    pc.restore();

    // Subtle soft marble reflection in the Umayyad Mosque courtyard
    if (opts.reflect) {
      X.save();
      X.translate(x, y + 6);
      X.scale(1, -0.34);
      X.globalAlpha = 0.16;
      X.drawImage(cv, -cx, -cy);
      X.restore();
    }

    // Composite painterly shaded character onto main canvas with gentle storybook drop shadow
    X.save();
    X.shadowColor = 'rgba(48, 24, 38, 0.22)';
    X.shadowBlur = 11;
    X.shadowOffsetX = -3;
    X.shadowOffsetY = 5;
    X.drawImage(cv, x - cx, y - cy);
    X.restore();

    // Remap anchors from scratch space (cx, cy) back to screen space (x, y)
    const A = {};
    if (rawA) {
      for (const [k, v] of Object.entries(rawA)) {
        if (Array.isArray(v) && v.length === 2) A[k] = [v[0] - cx + x, v[1] - cy + y];
        else A[k] = v;
      }
    }

    // Draw plushie emotes in true screen space right above the character's head
    if (opts.emote && (opts.emoteK ?? 1) > 0.02 && A.top) {
      if (ARABIC_SET.has(id) && typeof appEmote === 'function') {
        appEmote(opts.emote, A, s, opts.emoteK ?? 1, t);
      } else if (PALM_SET.has(id) && typeof plpEmote === 'function') {
        plpEmote(opts.emote, A, s, opts.emoteK ?? 1, t);
      }
    }
    return A;
  }

  // ---------- Painterly Storybook Props ----------
  function drawSuitcase(x, y, s = 1, col = '#E888A8', trim = '#FFF2F6') {
    X.save();
    X.translate(x, y);
    X.scale(s, s);
    shape([[-12, -88], [12, -88], [12, -56], [-12, -56]], { fill: null, stroke: '#5B4E5C', lwPx: 4.5 });
    line([[-15, -88], [15, -88]], { stroke: INK, lwPx: 6.5 });
    circle(-16, -2, 6, { fill: '#3E2E38', stroke: null });
    circle(16, -2, 6, { fill: '#3E2E38', stroke: null });
    shape(rectPts(-26, -60, 52, 56), { fill: col, stroke: INK, lwPx: 3.2, smooth: 0.14 });
    line([[-11, -56], [-11, -8]], { stroke: trim, lwPx: 3 });
    line([[11, -56], [11, -8]], { stroke: trim, lwPx: 3 });
    shape(rectPts(-9, -42, 18, 13), { fill: '#F7D47A', stroke: INK, lwPx: 2 });
    X.restore();
  }

  function drawWelcomeSign(x, y, s = 1, rot = 0) {
    X.save();
    X.translate(x, y);
    X.rotate(rot);
    X.scale(s, s);
    line([[0, 0], [0, -64]], { stroke: '#7A4E2D', lwPx: 6.5 });
    sketchCard(-118, -134, 236, 78, 14, { fill: '#FFF9EC', stroke: DAMASCUS_TEAL, lwPx: 3.8 });
    rrect(-110, -126, 220, 62, 10, { fill: null, stroke: '#D8A64B', lwPx: 1.8 });
    label('أهلاً وسهلاً!', 0, -108, 22, DAMASCUS_TEAL);
    label('WELCOME TO DAMASCUS!', 0, -82, 13.5, TERRACOTTA);
    X.restore();
  }

  function drawSketchbook(x, y, s = 1, rot = 0, finished = false) {
    X.save();
    X.translate(x, y);
    X.rotate(rot);
    X.scale(s, s);
    sketchCard(-46, -34, 92, 68, 8, { fill: '#FFFDF5', stroke: INK, lwPx: 3.0 });
    for (let sy = -24; sy <= 24; sy += 12) {
      ellipse(-46, sy, 6, 3.2, { fill: '#8B7D88', stroke: INK, lwPx: 1.5 });
    }
    if (finished) {
      shape(rectPts(-34, -24, 31, 21), { fill: '#C5E3F5', stroke: INK, lwPx: 1.7 });
      shape(rectPts(3, -24, 33, 21), { fill: '#FDE8B0', stroke: INK, lwPx: 1.7 });
      shape(rectPts(-34, 2, 70, 22), { fill: '#F7D5E0', stroke: INK, lwPx: 1.7 });
      circle(-18, -12, 5.5, { fill: '#E2B454', stroke: null });
      circle(14, -13, 4.5, { fill: '#7AC3EB', stroke: null });
      circle(26, -13, 4.5, { fill: '#F482AA', stroke: null });
      for (const [px, col] of [[-23, '#7AC3EB'], [-11, '#F682B0'], [1, '#F2B53E'], [13, '#FFFFFF'], [25, '#E69226']]) {
        circle(px, 13, 4.2, { fill: col, stroke: INK, lwPx: 1 });
      }
    } else {
      line([[-28, 12], [-28, -8], [-12, -20], [4, -8], [4, 12]], { stroke: '#5C4854', lwPx: 2.2, smooth: 0.3 });
      circle(22, -8, 10, { fill: null, stroke: '#D68C22', lwPx: 2.2 });
      line([[-24, 18], [30, 18]], { stroke: '#8B7B6B', lwPx: 2 });
    }
    X.restore();
  }

  function drawBoozaCone(x, y, s = 1, stretch = 0) {
    X.save();
    X.translate(x, y);
    X.scale(s, s);
    shape([[-12, 0], [12, 0], [0, 34]], { fill: '#DFA354', stroke: INK, lwPx: 2.6 });
    line([[-7, 8], [7, 14]], { stroke: '#AD722A', lwPx: 1.6 });
    line([[7, 8], [-5, 18]], { stroke: '#AD722A', lwPx: 1.6 });
    const h = 18 + stretch * 38;
    shape([[-14, 2], [-15, -10], [-9, -h], [0, -h - 8], [9, -h], [15, -10], [14, 2]],
      { fill: '#FFFDF5', stroke: INK, lwPx: 2.8, smooth: 0.55 });
    for (const [dx, dy] of [[-8, -6], [6, -8], [-2, -15], [7, -18], [-6, -h * 0.65], [4, -h * 0.72], [0, -h * 0.9]]) {
      circle(dx, dy, 2.8, { fill: '#5B9444', stroke: '#365E28', lwPx: 0.8 });
    }
    X.restore();
  }

  function drawBitterOrange(x, y, s = 1) {
    X.save();
    X.translate(x, y);
    X.scale(s, s);
    circle(0, 0, 14, { fill: '#ED8722', stroke: INK, lwPx: 2.6 });
    ellipse(-4, -4, 4.2, 2.6, { fill: '#FFD17A', stroke: null, rot: -0.4 });
    shape([[0, -14], [8, -21], [13, -14], [3, -10]], { fill: '#4E8E40', stroke: INK, lwPx: 2, smooth: 0.3 });
    X.restore();
  }

  // ---------- Storybook Parchment Speech Bubbles (Zero Text Clipping!) ----------
  function parseSpans(text) {
    const raw = [];
    for (const part of text.split(/(\*[^*]+\*)/g)) {
      if (!part) continue;
      const emph = part.startsWith('*') && part.endsWith('*');
      const clean = emph ? part.slice(1, -1) : part;
      for (const word of clean.split(/(\s+)/)) {
        if (word) raw.push({ text: word, emph });
      }
    }
    const groups = [];
    for (const tok of raw) {
      if (/^\s+$/.test(tok.text)) {
        groups.push({ space: true, parts: [tok] });
      } else if (groups.length && !groups[groups.length - 1].space) {
        groups[groups.length - 1].parts.push(tok);
      } else {
        groups.push({ space: false, parts: [tok] });
      }
    }
    return groups;
  }

  function drawStoryBubble(l, t, anchor, cfg = {}) {
    const age = t - l.at;
    const total = lineDur(l);
    if (age < 0 || age > total) return;
    const fadeIn = backOut(clamp(age / 0.20));
    const fadeOut = 1 - easeIn(seg(age, total - 0.22, total));
    const k = fadeIn * fadeOut;
    if (k < 0.02) return;

    const fontSize = cfg.size ?? 29;
    const maxW = cfg.maxW ?? 520;
    const fontBase = `600 ${fontSize}px Georgia, "Palatino Linotype", serif`;
    const fontEmph = `700 ${fontSize + 1}px Georgia, "Palatino Linotype", serif`;

    const groups = parseSpans(l.text);
    const wrapped = [];
    let cur = [], curW = 0;

    X.save();
    for (const grp of groups) {
      let gw = 0;
      for (const p of grp.parts) {
        X.font = p.emph ? fontEmph : fontBase;
        gw += X.measureText(p.text).width;
      }
      if (cur.length === 0 && grp.space) continue;
      if (cur.length > 0 && curW + gw > maxW && !grp.space) {
        if (cur.length && /^\s+$/.test(cur[cur.length - 1].text)) {
          X.font = fontBase; curW -= X.measureText(cur.pop().text).width;
        }
        wrapped.push({ tokens: cur, w: curW });
        cur = [...grp.parts]; curW = gw;
      } else {
        cur.push(...grp.parts); curW += gw;
      }
    }
    if (cur.length) {
      if (/^\s+$/.test(cur[cur.length - 1].text)) {
        X.font = fontBase; curW -= X.measureText(cur.pop().text).width;
      }
      wrapped.push({ tokens: cur, w: curW });
    }
    X.restore();

    const lineH = fontSize * 1.32;
    const maxLineW = Math.max(...wrapped.map(r => r.w), 96);
    const padX = 32, padY = 20;
    const bw = maxLineW + padX * 2;
    const bh = wrapped.length * lineH + padY * 2;

    const ax = anchor[0], ay = anchor[1];
    const defaultDx = ax < W * 0.5 ? 210 : -210;
    let bx = cfg.x ?? (ax + (cfg.dx ?? defaultDx));
    let by = cfg.y ?? (ay + (cfg.dy ?? -220));
    bx = clamp(bx, bw / 2 + 28, W - bw / 2 - 28);
    by = clamp(by, bh / 2 + 26, H - bh / 2 - 26);

    X.save();
    X.globalAlpha = clamp(k);
    X.translate(bx, by);
    const popSc = 0.86 + 0.14 * fadeIn;
    X.scale(popSc, popSc);

    const x0 = -bw / 2, y0 = -bh / 2, rad = 28;
    const bg = X.createLinearGradient(0, y0, 0, y0 + bh);
    bg.addColorStop(0, '#FFFDF7');
    bg.addColorStop(1, '#F7EEDB');

    const cr = Math.min(rad, bw / 2, bh / 2);
    const halfW = Math.min(15, Math.max(6, (bw - cr * 2 - 4) * 0.4));
    const minTx = x0 + cr + halfW + 2, maxTx = x0 + bw - cr - halfW - 2;
    const tx = minTx <= maxTx ? clamp((ax - bx) / popSc, minTx, maxTx) : x0 + bw * 0.5;
    const ty = (ay - by) / popSc;
    const tailDown = ty > 0;
    const edgeY = tailDown ? y0 + bh : y0;
    const tipX = clamp((ax - bx) / popSc * 0.78, x0 - 46, x0 + bw + 46);
    const tipY = tailDown
      ? Math.max(edgeY + 16, Math.min(edgeY + 52, ty - 14))
      : Math.min(edgeY - 16, Math.max(edgeY - 52, ty + 14));
    const tail = {
      down: tailDown,
      leftX: tx - halfW,
      rightX: tx + halfW,
      ctrlLX: tx - 3,
      ctrlLY: (edgeY + tipY) * 0.52,
      ctrlRX: tx + 12,
      ctrlRY: (edgeY + tipY) * 0.56,
      tipX,
      tipY,
    };

    const traceBubble = (x, y, w, h, r, tl) => {
      const rr = Math.min(r, w / 2, h / 2);
      X.beginPath();
      X.moveTo(x + rr, y);
      if (tl && !tl.down) {
        X.lineTo(tl.leftX, y);
        X.quadraticCurveTo(tl.ctrlLX, tl.ctrlLY, tl.tipX, tl.tipY);
        X.quadraticCurveTo(tl.ctrlRX, tl.ctrlRY, tl.rightX, y);
      }
      X.lineTo(x + w - rr, y);
      X.arcTo(x + w, y, x + w, y + rr, rr);
      X.lineTo(x + w, y + h - rr);
      X.arcTo(x + w, y + h, x + w - rr, y + h, rr);
      if (tl && tl.down) {
        X.lineTo(tl.rightX, y + h);
        X.quadraticCurveTo(tl.ctrlRX, tl.ctrlRY, tl.tipX, tl.tipY);
        X.quadraticCurveTo(tl.ctrlLX, tl.ctrlLY, tl.leftX, y + h);
      }
      X.lineTo(x + rr, y + h);
      X.arcTo(x, y + h, x, y + h - rr, rr);
      X.lineTo(x, y + rr);
      X.arcTo(x, y, x + rr, y, rr);
      X.closePath();
    };

    // Unified drop shadow (body + tail)
    X.save();
    X.translate(5, 8);
    traceBubble(x0, y0, bw, bh, rad, tail);
    X.fillStyle = 'rgba(54, 28, 42, 0.18)';
    X.fill();
    X.restore();

    // Single unified fill + outer ink outline (no border crossing the tail base)
    traceBubble(x0, y0, bw, bh, rad, tail);
    X.fillStyle = bg;
    X.fill();
    X.strokeStyle = INK;
    X.lineWidth = 2.8;
    X.lineJoin = 'round';
    X.lineCap = 'round';
    X.stroke();

    // Subtle inset sketchy double contour following the unified silhouette
    X.save();
    X.globalAlpha *= 0.38;
    traceBubble(x0 + 2, y0 + 1.5, bw - 4, bh - 3, Math.max(4, rad - 2), {
      down: tailDown,
      leftX: tail.leftX + 1.5,
      rightX: tail.rightX - 1.5,
      ctrlLX: tail.ctrlLX + 1,
      ctrlLY: tail.ctrlLY + (tailDown ? -1.5 : 1.5),
      ctrlRX: tail.ctrlRX - 1,
      ctrlRY: tail.ctrlRY + (tailDown ? -1.5 : 1.5),
      tipX: lerp(tx, tipX, 0.9),
      tipY: lerp(edgeY, tipY, 0.9),
    });
    X.strokeStyle = INK;
    X.lineWidth = 1.4;
    X.lineJoin = 'round';
    X.stroke();
    X.restore();

    X.textBaseline = 'middle';
    X.textAlign = 'left';
    wrapped.forEach((row, idx) => {
      let rx = -row.w / 2;
      const ry = y0 + padY + lineH * (idx + 0.5);
      for (const tok of row.tokens) {
        X.font = tok.emph ? fontEmph : fontBase;
        X.fillStyle = tok.emph ? '#9E384E' : '#3D2230';
        X.fillText(tok.text, rx, ry);
        rx += X.measureText(tok.text).width;
      }
    });
    X.restore();
  }

  // Dedicated opaque black bar BELOW the 1920×1080 video (y = 1080..1192) — zero overlap!
  function drawArabicFooter(t, x, y, w, h) {
    X.save();
    X.fillStyle = '#000000';
    X.fillRect(x, y, w, h);
    X.fillStyle = 'rgba(223, 178, 87, 0.55)';
    X.fillRect(x, y, w, 2);

    const active = visibleLines(t);
    const l = active[active.length - 1];
    if (l && l.ar) {
      const age = t - l.at;
      const total = lineDur(l);
      const fadeIn = easeOut(clamp(age / 0.15));
      const fadeOut = 1 - easeIn(seg(age, total - 0.16, total));
      const alpha = clamp(fadeIn * fadeOut);
      if (alpha > 0.02) {
        X.globalAlpha = alpha;
        X.direction = 'rtl';
        X.textAlign = 'center';
        X.textBaseline = 'middle';
        let fontSize = 46;
        X.font = `700 ${fontSize}px "Geeza Pro", "SF Arabic", "Arial", sans-serif`;
        const maxW = w - 96;
        while (fontSize > 30 && X.measureText(l.ar).width > maxW) {
          fontSize -= 2;
          X.font = `700 ${fontSize}px "Geeza Pro", "SF Arabic", "Arial", sans-serif`;
        }
        X.fillStyle = '#FFFFFF';
        X.fillText(l.ar, x + w * 0.5, y + h * 0.5 + 2);
      }
    }
    X.restore();
  }

  function showBubbles(t, anchors, layout = {}) {
    for (const l of visibleLines(t)) {
      const a = anchors[l.speaker];
      if (!a?.mouth) continue;
      drawStoryBubble(l, t, a.mouth, layout[l.speaker] || {});
    }
  }

  // Helper to sort & draw an array of character specs by baseline y (far → near)
  function renderStage(items, anchors) {
    items.sort((a, b) => a.y - b.y);
    for (const it of items) {
      if (it.custom) it.custom();
      else anchors[it.id] = drawStoryChar(it.id, it.x, it.y, it.s, it.opts);
    }
  }

  // =========================================================================
  // SHOT 1 (0–10 s): Title Splash & Arrival at Damascus Airport
  // =========================================================================
  function shot01_arrival(t, lt, dur) {
    const cam = computeShotCam(t, lt, dur, { z0: 1.02, z1: 1.08, x0: -10, x1: 12, y0: 0, y1: -14, breath: 3.6, seed: 1 });
    drawBackdrop(IMG.airport, { ...cam, liveKey: 'airport', t });

    const anchors = {};
    const walkIn = easeOut(seg(lt, 0.7, 4.0));
    const walkBob = lt < 4.0 ? Math.abs(Math.sin(t * 7)) * 1.0 : 0;
    const jx = lerp(240, 580, walkIn);
    const dx = lerp(1680, 1345, walkIn);

    const items = [
      {
        id: 'jenna', x: jx, y: 920, s: 12.2,
        opts: {
          t, giraffe: false, jump: walkBob, lean: 0.03 * wob(t, 0.8),
          handL: [-3.8, -9.8], handR: [2.8, -15.6 + wob(t, 2.2) * 0.6], handPoseR: 'wave',
          eyes: lt > 3.6 ? 'happy' : 'open', lookX: 0.25,
        },
      },
      { y: 926, custom: () => drawSuitcase(jx - 115, 922, 1.55) },
      {
        id: 'danny', x: dx, y: 922, s: 10.6,
        opts: {
          t, jump: walkBob + (lt > 4.5 ? Math.max(0, Math.sin(t * 5)) * 0.7 : 0),
          handL: [-3.8, -16.8], handR: [3.8, -14.8], eyes: 'happy', restMouth: 'grin', lookX: -0.2,
        },
      },
    ];

    const pals = [
      ['bertie', 735, 976, 0],
      ['eve', 855, 988, 0.5],
      ['zelie', 975, 982, 1.1],
      ['kringle', 1095, 990, 1.7],
      ['crumble', 1205, 976, 2.3],
    ];
    for (const [id, px0, py0, ph] of pals) {
      const isEveTalk = id === 'eve' && lt > 7.1;
      items.push({
        id, x: px0, y: lerp(py0 + 130, py0, walkIn), s: 14.5,
        opts: {
          t, bounce: 0.85, sway: 0.35,
          jump: isEveTalk ? Math.abs(Math.sin(t * 7)) * 0.8 : 0,
          drive: id === 'bertie' ? 0.85 : 0,
          giggle: id === 'zelie' ? 0.55 : 0,
          eyes: isEveTalk ? 'sparkle' : 'open',
          emote: isEveTalk ? 'spark' : (id === 'zelie' && lt > 5 ? 'heart' : undefined),
          emoteK: 1, seed: ph,
        },
      });
    }

    renderStage(items, anchors);
    drawForegroundParallax('airport', t, cam);
    storybookFinish(t, { beamStrength: 0.85 });

    storyTitleCard(seg(lt, 0.2, 0.9) * (1 - seg(lt, 3.0, 3.8)));
    storyLocationBanner('Damascus International Airport · مطار دمشق الدولي', 'Act 1 · Touchdown in Syria', seg(lt, 3.6, 4.4) * (1 - seg(lt, 9.0, 9.8)));

    showBubbles(t, anchors, {
      jenna: { dx: 185, dy: -225, maxW: 480 },
      eve: { dx: 20, dy: -265, maxW: 540 },
    });
  }

  // =========================================================================
  // SHOT 2 (10–28 s): The Airport Surprise — Meet Layalina, Mashi & Zaatar!
  // =========================================================================
  function shot02_airport_surprise(t, lt, dur) {
    const cam = computeShotCam(t, lt, dur, {
      z0: 1.09, z1: 1.15, x0: -12, x1: 16, y0: -24, y1: -40, breath: 4.0, seed: 2,
      impulses: [
        { at: 0.35, amp: 8, freq: 38, zoom: 0.014 },
        { at: 12.5, amp: 7, freq: 44, zoom: 0.012 },
        { at: 16.2, amp: 7, freq: 42, zoom: 0.012 },
      ],
    });
    drawBackdrop(IMG.airport, { ...cam, liveKey: 'airport', t });

    const anchors = {};
    const popK = backOut(seg(lt, 0.2, 0.9));
    const shock = lt >= 0.4 && lt < 4.4;
    const busDuel = lt >= 12.2 && lt < 20.5;

    const items = [
      {
        id: 'jenna', x: 350, y: 925, s: 13.0,
        opts: {
          t, giraffe: false, jump: shock ? kick(lt, 0.45, 5) * 1.4 : 0,
          handL: [-3.2, shock ? -16.8 : -11.8], handR: [3.2, shock ? -16.8 : -14.8],
          eyes: shock ? 'wide' : 'happy', brows: shock ? 'up' : 'none',
          restMouth: shock ? 'o' : 'smile', lookX: 0.55,
        },
      },
      {
        id: 'danny', x: 535, y: 932, s: 11.4,
        opts: {
          t, jump: shock ? kick(lt, 0.55, 5) * 1.3 : Math.max(0, Math.sin(t * 4.5)) * 0.35,
          handL: [-3.5, -14.8], handR: [3.5, -16.2],
          eyes: shock ? 'wide' : 'happy', restMouth: shock ? 'o' : 'grin', lookX: 0.6,
        },
      },
    ];

    const orig = [
      ['eve', 420, 995],
      ['zelie', 540, 988],
      ['bertie', 670, 1005],
      ['kringle', 795, 982],
      ['crumble', 905, 996],
    ];
    for (const [id, px0, py0] of orig) {
      const isBertie = id === 'bertie';
      const hop = isBertie && busDuel ? Math.abs(Math.sin(t * 10)) * 1.1 : (shock ? kick(lt, 0.5, 4.5) * 1.3 : 0);
      items.push({
        id, x: px0 + (isBertie && busDuel ? Math.sin(t * 8) * 14 : 0), y: py0, s: 15.6,
        opts: {
          t, bounce: 0.65, jump: hop,
          drive: isBertie && busDuel ? 1 : (isBertie ? 0.3 : 0),
          giggle: id === 'zelie' && !shock ? 0.75 : 0,
          eyes: shock ? 'wide' : (isBertie && busDuel ? 'star' : 'happy'),
          restMouth: shock ? 'o' : 'smile',
          emote: shock && id === 'eve' ? '!' : (isBertie && busDuel ? 'music' : undefined),
          emoteK: 1,
        },
      });
    }

    const riseY = lerp(110, 0, popK);
    const arabic = [
      ['layalina', 1175, 992],
      ['mashi', 1355, 1002],
      ['zaatar', 1530, 992],
    ];
    for (const [id, px0, py0] of arabic) {
      const speaking = !!activeLine(t, id);
      const isMashi = id === 'mashi';
      const isZaatar = id === 'zaatar';
      const isLayalina = id === 'layalina';
      items.push({
        id, x: px0 + (isMashi && busDuel ? -Math.sin(t * 8) * 14 : 0), y: py0 + riseY, s: 16.2,
        opts: {
          t, bounce: 0.85, sway: 0.4,
          jump: speaking ? Math.abs(Math.sin(t * 8)) * 0.95 : 0,
          sugar: isLayalina ? 0.85 : 0,
          drive: isMashi && busDuel ? 1 : (isMashi ? 0.45 : 0),
          steam: isZaatar ? 0.9 : 0,
          jiggle: isZaatar && speaking ? 0.55 : 0,
          eyes: speaking ? 'sparkle' : 'happy',
          restMouth: 'grin',
          emote: isLayalina && lt < 4.5 ? 'crescent' : (isZaatar && lt > 7.8 && lt < 12.4 ? 'heart' : (isMashi && lt > 16.0 ? 'spark' : undefined)),
          emoteK: 1,
        },
      });
    }

    // Festive handheld welcome sign tucked cleanly inside right frame
    items.push({
      y: 970,
      custom: () => drawWelcomeSign(1742, 972 + riseY, 1.08 * clamp(popK), wob(t, 1.8) * 0.05),
    });

    X.save(); X.translate(cam.shakeX, cam.shakeY);
    renderStage(items, anchors);
    X.restore();
    drawForegroundParallax('airport', t, cam);
    storybookFinish(t, { beamStrength: 0.72 });

    if (lt >= 0.35 && lt < 1.55) storyBurst('SURPRISE!', 1350, 610, 42, TERRACOTTA, lt - 0.35, -0.06);
    if (lt >= 12.5 && lt < 13.7) storyBurst('BEEP-BEEP!', 690, 670, 38, '#C93848', lt - 12.5, 0.06);
    if (lt >= 16.2 && lt < 17.4) storyBurst('TOOT-TOOT!', 1355, 650, 40, DAMASCUS_TEAL, lt - 16.2, -0.05);

    showBubbles(t, anchors, {
      layalina: { dx: 110, dy: -260, maxW: 520 },
      jenna: { dx: 230, dy: -160, maxW: 480 },
      zaatar: { dx: -120, dy: -265, maxW: 520 },
      bertie: { dx: 40, dy: -280, maxW: 490 },
      mashi: { dx: -40, dy: -275, maxW: 500 },
    });
  }

  // =========================================================================
  // SHOT 3 (28–48 s): Umayyad Mosque Courtyard — Doves, Gold & 3,000 Years
  // =========================================================================
  function shot03_umayyad_courtyard(t, lt, dur) {
    const cam = computeShotCam(t, lt, dur, { z0: 1.02, z1: 1.09, x0: 24, x1: -28, y0: -8, y1: -22, breath: 4.2, seed: 3 });
    drawBackdrop(IMG.umayyad_court, { ...cam, liveKey: 'umayyad_court', t });
    drawStoryDoves(t);

    const anchors = {};
    const dannySlide = easeOut(seg(lt, 0.4, 3.2));
    const dannyX = lerp(490, 1085, dannySlide);

    const items = [
      // Jenna wearing her graceful modest headscarf at the Umayyad Mosque + sketching!
      {
        id: 'jenna', x: 325, y: 920, s: 12.6,
        opts: {
          t, giraffe: false, headscarf: true, reflect: true,
          handL: [-2.4, -12.6], handR: [2.2, -13.4],
          eyes: 'sparkle', lookX: 0.5, lookY: -0.25,
        },
      },
      { y: 925, custom: () => drawSketchbook(375, 775, 1.02, -0.1, false) },
      {
        id: 'danny', x: dannyX, y: 922, s: 11.0,
        opts: {
          t, reflect: true,
          lean: lt < 3.2 ? -0.22 : 0.04 * wob(t, 1.2),
          jump: lt < 3.2 ? 0.6 : 0,
          handL: [-4.2, -16.4], handR: [4.2, -15.8],
          eyes: 'happy', restMouth: 'grin', lookY: -0.2,
        },
      },
    ];

    const crew = [
      ['bertie', 475, 988],
      ['eve', 610, 996],
      ['zelie', 740, 986],
      ['kringle', 870, 998],
      ['crumble', 1005, 990],
      ['layalina', 1145, 996],
      ['zaatar', 1290, 992],
      ['mashi', 1445, 998],
    ];
    for (const [id, px0, py0] of crew) {
      const speaking = !!activeLine(t, id);
      items.push({
        id, x: px0, y: py0, s: 14.8,
        opts: {
          t, reflect: true, bounce: speaking ? 0.95 : 0.45, sway: 0.28,
          jump: speaking ? Math.abs(Math.sin(t * 7.5)) * 0.85 : 0,
          sugar: id === 'layalina' ? 0.65 : 0,
          steam: id === 'zaatar' ? 0.7 : 0,
          eyes: speaking ? 'sparkle' : 'open',
          lookY: id === 'eve' || id === 'crumble' ? -0.45 : -0.15,
          emote: id === 'eve' && lt > 10.8 && lt < 16.3 ? 'spark' : (id === 'crumble' && lt > 21.0 ? '!' : undefined),
          emoteK: 1,
        },
      });
    }

    renderStage(items, anchors);
    storybookFinish(t, { beamStrength: 0.88 });
    storyLocationBanner('The Umayyad Mosque · الجامع الأموي', 'Built 706–715 CE · Dome of the Treasury & Golden Mosaics', seg(lt, 0.3, 1.0) * (1 - seg(lt, 5.2, 6.0)));

    showBubbles(t, anchors, {
      danny: { dx: 180, dy: -200, maxW: 500 },
      layalina: { dx: 110, dy: -315, maxW: 540 },
      eve: { dx: 60, dy: -280, maxW: 510 },
      zaatar: { dx: -140, dy: -295, maxW: 540 },
      crumble: { dx: -40, dy: -295, maxW: 500 },
    });
  }

  // =========================================================================
  // SHOT 4 (48–64 s): Inside the Umayyad Mosque Prayer Hall
  // =========================================================================
  function shot04_umayyad_interior(t, lt, dur) {
    const cam = computeShotCam(t, lt, dur, { z0: 1.02, z1: 1.08, x0: -10, x1: 10, y0: 4, y1: -14, breath: 2.8, seed: 4 });
    drawBackdrop(IMG.umayyad_in, { ...cam, liveKey: 'umayyad_in', t });

    const anchors = {};
    const items = [
      // Jenna wearing her headscarf inside the serene Prayer Hall
      {
        id: 'jenna', x: 345, y: 928, s: 12.8,
        opts: {
          t, light: 'interior', giraffe: false, headscarf: true,
          handL: [-2.2, -12.8], handR: [2.4, -14.2],
          eyes: 'sparkle', lookY: -0.35,
        },
      },
      {
        id: 'danny', x: 1575, y: 930, s: 11.2,
        opts: {
          t, light: 'interior',
          handL: [-3.0, -10.8], handR: [3.0, -10.8],
          eyes: 'wide', lookY: -0.35,
        },
      },
    ];

    const crew = [
      ['bertie', 515, 995],
      ['eve', 640, 988],
      ['zelie', 765, 996],
      ['kringle', 895, 990],
      ['crumble', 1020, 996],
      ['layalina', 1150, 988],
      ['zaatar', 1280, 994],
      ['mashi', 1410, 990],
    ];
    for (const [id, px0, py0] of crew) {
      const speaking = !!activeLine(t, id);
      items.push({
        id, x: px0, y: py0, s: 14.8,
        opts: {
          t, light: 'interior', bounce: speaking ? 0.65 : 0.25, sway: 0.22,
          sugar: id === 'layalina' ? 0.55 : 0,
          eyes: speaking ? 'happy' : 'open', lookY: -0.3,
          emote: id === 'zelie' && lt > 14.6 ? 'heart' : undefined, emoteK: 1,
        },
      });
    }

    renderStage(items, anchors);
    drawForegroundParallax('umayyad_in', t, cam);
    storybookFinish(t, { beamStrength: 0.68, vignette: 0.30 });
    storyLocationBanner('Inside the Prayer Hall · حرم الجامع الأموي', 'Shrine of Prophet Yahya (John the Baptist)', seg(lt, 0.3, 1.0) * (1 - seg(lt, 4.4, 5.2)));

    showBubbles(t, anchors, {
      jenna: { dx: 215, dy: -165, maxW: 500 },
      layalina: { dx: -80, dy: -265, maxW: 540 },
      kringle: { dx: 40, dy: -265, maxW: 510 },
      zelie: { dx: 70, dy: -265, maxW: 500 },
    });
  }

  // =========================================================================
  // SHOT 5 (64–86 s): Al-Azm Palace Courtyard — Ablaq Stripes, Fountain & Orange!
  // =========================================================================
  function shot05_azm_courtyard(t, lt, dur) {
    const orangeDropT = 22.0;
    const cam = computeShotCam(t, lt, dur, {
      z0: 1.03, z1: 1.09, x0: 20, x1: -30, y0: 0, y1: -14, breath: 4.0, seed: 5,
      impulses: [{ at: orangeDropT + 0.42, amp: 10, freq: 48, zoom: 0.015 }],
    });
    drawBackdrop(IMG.azm_court, { ...cam, liveKey: 'azm_court', t });

    const anchors = {};
    const orangeLanded = lt >= orangeDropT + 0.45;

    // All characters stand on the wide sunlit stone plaza to the right of the turquoise fountain (x > 640)!
    const items = [
      {
        id: 'jenna', x: 710, y: 905, s: 12.2,
        opts: {
          t, giraffe: false,
          handL: [-2.6, -12.6], handR: [2.8, -14.0],
          eyes: 'happy', lookX: 0.35,
        },
      },
      {
        id: 'danny', x: 910, y: 905, s: 10.8,
        opts: {
          t, jump: lt < 4.5 ? Math.abs(Math.sin(t * 7)) * 0.95 : 0,
          handL: [-3.4, -14.2], handR: [3.2, -16.2],
          eyes: lt < 5 ? 'wide' : 'happy', restMouth: 'grin', lookY: -0.25,
        },
      },
      {
        y: 912,
        custom: () => {
          const a = anchors.danny;
          if (a?.handR) dannyBlock(a.handR[0] + 10, a.handR[1] - 20, 26, { ang: wob(t, 1.5) * 0.18 });
        },
      },
    ];

    const crew = [
      ['bertie', 675, 982],
      ['crumble', 805, 992],
      ['eve', 935, 985],
      ['zelie', 1065, 994],
      ['kringle', 1195, 986],
      ['layalina', 1325, 992],
      ['zaatar', 1465, 986],
      ['mashi', 1615, 992], // Right underneath the overhanging bitter-orange tree!
    ];
    for (const [id, px0, py0] of crew) {
      const speaking = !!activeLine(t, id);
      const isMashi = id === 'mashi';
      const bonkSq = isMashi ? kick(lt, orangeDropT + 0.42, 7) * 0.22 : 0;
      items.push({
        id, x: px0, y: py0, s: 14.8,
        opts: {
          t, bounce: speaking ? 0.95 : 0.48, sway: 0.3, sq: bonkSq,
          jump: speaking ? Math.abs(Math.sin(t * 7.5)) * 0.85 : 0,
          giggle: id === 'zelie' && lt > 17.2 ? 1 : 0.35,
          sugar: id === 'layalina' ? 0.7 : 0,
          steam: id === 'zaatar' ? 0.8 : 0,
          drive: isMashi && orangeLanded ? 0.85 : 0,
          eyes: isMashi && lt >= orangeDropT + 0.42 && lt < orangeDropT + 1.1 ? 'wide' : (speaking ? 'sparkle' : 'happy'),
          emote: id === 'zelie' && lt > 17.3 && lt < 22.4 ? 'music' : (isMashi && orangeLanded ? 'spark' : undefined),
          emoteK: 1,
        },
      });
    }

    // Bitter orange dropping from the painted naranj tree onto Mashi's roof rack!
    if (lt >= orangeDropT) {
      items.push({
        y: 1005,
        custom: () => {
          const dropK = easeIn(seg(lt, orangeDropT, orangeDropT + 0.45));
          const bounceH = orangeLanded ? Math.abs(Math.sin((lt - orangeDropT - 0.45) * 10)) * Math.exp(-(lt - orangeDropT - 0.45) * 4.5) * 28 : 0;
          const targetY = 992 - 14.8 * 10.2;
          const oy = lerp(490, targetY, dropK) - bounceH;
          drawBitterOrange(1608, oy, 1.45);
        },
      });
    }

    X.save(); X.translate(cam.shakeX, cam.shakeY);
    renderStage(items, anchors);
    X.restore();
    drawForegroundParallax('azm_court', t, cam);
    storybookFinish(t, { beamStrength: 0.85 });

    if (lt >= orangeDropT + 0.42 && lt < orangeDropT + 1.5) {
      storyBurst('PLOP!', 1605, 740, 38, '#D96B1E', lt - (orangeDropT + 0.42), 0.08);
    }

    storyLocationBanner('Al-Azm Palace · قصر العظم', 'Built 1749 · Ablaq Masonry, Fountains & Bitter-Orange Gardens', seg(lt, 0.3, 1.0) * (1 - seg(lt, 4.8, 5.6)));

    showBubbles(t, anchors, {
      danny: { dx: 185, dy: -165, maxW: 520 },
      zaatar: { dx: -175, dy: -265, maxW: 530 },
      layalina: { dx: -145, dy: -265, maxW: 540 },
      zelie: { dx: -95, dy: -265, maxW: 510 },
      mashi: { dx: -210, dy: -275, maxW: 500 },
    });
  }

  // =========================================================================
  // SHOT 6 (86–102 s): Inside Al-Azm Palace Qa'a Reception Hall
  // =========================================================================
  function shot06_azm_qaa(t, lt, dur) {
    // Zoom >= 1.06 cleanly keeps the painted plate full-bleed edge-to-edge
    const cam = computeShotCam(t, lt, dur, { z0: 1.06, z1: 1.12, x0: -12, x1: 12, y0: 6, y1: -12, breath: 3.0, seed: 6 });
    drawBackdrop(IMG.azm_qaa, { ...cam, liveKey: 'azm_qaa', t });

    const anchors = {};
    const items = [
      {
        id: 'jenna', x: 350, y: 925, s: 12.6,
        opts: {
          t, light: 'interior', giraffe: false,
          handL: [-2.2, -13.0], handR: [2.6, -14.8 + wob(t, 4) * 0.4],
          eyes: 'sparkle', lookY: -0.35,
        },
      },
      { y: 930, custom: () => drawSketchbook(402, 775, 1.05, -0.08, false) },
      {
        id: 'danny', x: 1570, y: 928, s: 11.2,
        opts: {
          t, light: 'interior',
          handL: [-3.2, -13.5], handR: [3.2, -13.5],
          eyes: 'happy', restMouth: 'grin', lookY: -0.25,
        },
      },
    ];

    const crew = [
      ['bertie', 520, 994],
      ['eve', 645, 988],
      ['zelie', 770, 996],
      ['kringle', 900, 988],
      ['crumble', 1025, 996],
      ['layalina', 1155, 988],
      ['zaatar', 1285, 994],
      ['mashi', 1415, 988],
    ];
    for (const [id, px0, py0] of crew) {
      const speaking = !!activeLine(t, id);
      items.push({
        id, x: px0, y: py0, s: 14.8,
        opts: {
          t, light: 'interior', bounce: speaking ? 0.85 : 0.38, sway: 0.26,
          jump: speaking ? Math.abs(Math.sin(t * 7)) * 0.75 : 0,
          steam: id === 'zaatar' ? 0.85 : 0,
          sugar: id === 'layalina' ? 0.6 : 0,
          eyes: id === 'kringle' && speaking ? 'happy' : (speaking ? 'sparkle' : 'open'),
          emote: id === 'eve' && lt > 5.5 && lt < 10.5 ? 'spark' : (id === 'kringle' && lt > 10.5 && lt < 14.5 ? 'heart' : undefined),
          emoteK: 1,
        },
      });
    }

    renderStage(items, anchors);
    drawForegroundParallax('azm_qaa', t, cam);
    storybookFinish(t, { beamStrength: 0.70, vignette: 0.28 });
    storyLocationBanner("Al-Azm Palace · Qa'a Reception Hall", 'Hand-Painted Ajami Woodwork & Indoor Marble Fountain', seg(lt, 0.3, 1.0) * (1 - seg(lt, 4.4, 5.2)));

    showBubbles(t, anchors, {
      jenna: { dx: 215, dy: -165, maxW: 520 },
      eve: { dx: 85, dy: -265, maxW: 500 },
      kringle: { dx: 40, dy: -265, maxW: 490 },
      zaatar: { dx: -110, dy: -265, maxW: 530 },
    });
  }

  // =========================================================================
  // SHOT 7 (102–126 s): Souq al-Hamidiyah — Starry Roof, Spices & Roman Columns!
  // =========================================================================
  function shot07_souq_afternoon(t, lt, dur) {
    const cam = computeShotCam(t, lt, dur, { z0: 1.02, z1: 1.09, x0: -14, x1: 14, y0: 6, y1: -14, breath: 3.8, seed: 7 });
    drawBackdrop(IMG.souq_day, { ...cam, liveKey: 'souq_day', t });

    const anchors = {};
    const items = [
      {
        id: 'jenna', x: 430, y: 922, s: 12.6,
        opts: {
          t, giraffe: false,
          handL: [-2.8, -12.6], handR: [2.8, -16.0],
          eyes: 'sparkle', lookY: lt < 6 ? -0.5 : -0.15,
        },
      },
      {
        id: 'danny', x: 1495, y: 924, s: 11.2,
        opts: {
          t, handL: [-3.2, -14.8], handR: [3.2, -16.0],
          eyes: 'happy', restMouth: 'grin', lookY: -0.25,
        },
      },
    ];

    const crew = [
      ['bertie', 530, 992],
      ['zelie', 650, 986],
      ['eve', 775, 994],
      ['crumble', 895, 986],
      ['kringle', 1015, 994],
      ['layalina', 1140, 986],
      ['zaatar', 1265, 992],
      ['mashi', 1390, 988],
    ];
    for (const [id, px0, py0] of crew) {
      const speaking = !!activeLine(t, id);
      items.push({
        id, x: px0, y: py0, s: 14.6,
        opts: {
          t, bounce: speaking ? 1.0 : 0.55, sway: 0.35,
          jump: speaking ? Math.abs(Math.sin(t * 8)) * 0.9 : 0,
          giggle: id === 'zelie' ? 0.8 : 0,
          sugar: id === 'layalina' ? 0.75 : 0,
          steam: id === 'zaatar' ? 1.0 : 0,
          drive: (id === 'mashi' || id === 'bertie') ? 0.55 : 0,
          eyes: speaking ? 'sparkle' : 'happy',
          lookY: id === 'zelie' && lt < 5 ? -0.65 : -0.1,
          emote: id === 'zaatar' && lt > 17.0 && lt < 22.8 ? 'heart' : (id === 'zelie' && lt < 5.9 ? 'spark' : (id === 'crumble' && lt > 22.9 ? '!' : undefined)),
          emoteK: 1,
        },
      });
    }

    renderStage(items, anchors);
    drawForegroundParallax('souq_day', t, cam);
    storybookFinish(t, { beamStrength: 0.92 });
    storyLocationBanner('Souq al-Hamidiyah · سوق الحميدية', 'Damascus Silk, Spices & Ancient Roman Temple of Jupiter', seg(lt, 0.3, 1.0) * (1 - seg(lt, 4.8, 5.6)));

    showBubbles(t, anchors, {
      zelie: { dx: 110, dy: -265, maxW: 510 },
      layalina: { dx: -95, dy: -265, maxW: 540 },
      eve: { dx: 60, dy: -265, maxW: 530 },
      zaatar: { dx: -120, dy: -265, maxW: 510 },
      crumble: { dx: 30, dy: -265, maxW: 500 },
      jenna: { dx: 215, dy: -165, maxW: 480 },
    });
  }

  // =========================================================================
  // SHOT 8 (126–146 s): Bakdash Booza — Stretchy Pistachio Ice Cream Party!
  // =========================================================================
  function shot08_bakdash_booza(t, lt, dur) {
    const cam = computeShotCam(t, lt, dur, {
      z0: 1.13, z1: 1.20, x0: 24, x1: -14, y0: -24, y1: -38, breath: 3.6, seed: 8,
      impulses: [
        { at: 4.4, amp: 9, freq: 46, zoom: 0.015 },
        { at: 4.85, amp: 8, freq: 46, zoom: 0.013 },
      ],
    });
    drawBackdrop(IMG.souq_day, { ...cam, liveKey: 'souq_day', t });

    const anchors = {};
    const stretchK = easeOut(seg(lt, 5.4, 8.6)) * (0.65 + 0.35 * Math.sin(t * 4));

    const items = [
      {
        id: 'jenna', x: 375, y: 938, s: 13.4,
        opts: {
          t, giraffe: false,
          handL: [-2.6, -13.0], handR: [2.8, -14.8],
          eyes: 'happy', restMouth: 'grin',
        },
      },
      {
        y: 944,
        custom: () => {
          const a = anchors.jenna;
          if (a?.handR) drawBoozaCone(a.handR[0] + 6, a.handR[1] - 10, 1.15, 0.25);
        },
      },
      {
        id: 'danny', x: 1270, y: 942, s: 11.8,
        opts: {
          t, jump: lt > 5.4 && lt < 10.1 ? Math.abs(Math.sin(t * 7)) * 0.95 : 0,
          handL: [-3.4, -14.0], handR: [3.4, -17.0],
          eyes: lt > 5.4 && lt < 10.0 ? 'star' : 'happy', restMouth: 'grin',
        },
      },
      {
        y: 948,
        custom: () => {
          const a = anchors.danny;
          if (a?.handR) drawBoozaCone(a.handR[0] + 6, a.handR[1] - 8, 1.28, stretchK);
        },
      },
    ];

    const crew = [
      ['kringle', 320, 1005],
      ['layalina', 485, 996],
      ['zelie', 645, 990],
      ['eve', 805, 996],
      ['crumble', 960, 1002],
      ['bertie', 1110, 994],
      ['zaatar', 1435, 996],
      ['mashi', 1605, 1002],
    ];
    for (const [id, px0, py0] of crew) {
      const speaking = !!activeLine(t, id);
      items.push({
        id, x: px0, y: py0, s: 16.0,
        opts: {
          t, bounce: speaking ? 1.0 : 0.65, sway: 0.35,
          jump: speaking ? Math.abs(Math.sin(t * 8.5)) * 1.05 : 0,
          giggle: id === 'zelie' ? 1 : 0,
          sugar: id === 'layalina' ? 0.9 : 0,
          steam: id === 'zaatar' ? 0.8 : 0,
          drive: id === 'bertie' && lt > 18.2 ? 0.95 : 0,
          eyes: speaking ? 'star' : 'happy', restMouth: 'grin',
          emote: id === 'zelie' && lt > 10.1 && lt < 13.8 ? 'heart' : (id === 'eve' && lt > 13.9 && lt < 18.2 ? 'spark' : undefined),
          emoteK: 1,
        },
      });
    }

    // Mini pistachio booza cones held right beside Zelie & Eve!
    items.push({
      y: 1008,
      custom: () => {
        drawBoozaCone(712, 912, 0.92, 0.22);
        drawBoozaCone(874, 916, 0.92, 0.18);
      },
    });

    X.save(); X.translate(cam.shakeX, cam.shakeY);
    renderStage(items, anchors);
    X.restore();
    drawForegroundParallax('souq_day', t, cam);
    storybookFinish(t, { beamStrength: 0.85 });

    if (lt >= 4.4 && lt < 5.6) storyBurst('THUMP! THUMP!', 950, 560, 38, TERRACOTTA, lt - 4.4, -0.05);

    storyLocationBanner('Bakdash Ice Cream · بوظة بكداش', 'Hand-Pounded Mastic & Aleppo Pistachio Booza', seg(lt, 0.3, 1.0) * (1 - seg(lt, 4.4, 5.2)));

    showBubbles(t, anchors, {
      layalina: { dx: 155, dy: -270, maxW: 520 },
      danny: { dx: -175, dy: -180, maxW: 490 },
      zelie: { dx: 90, dy: -275, maxW: 480 },
      eve: { dx: 70, dy: -275, maxW: 480 },
      bertie: { dx: -80, dy: -275, maxW: 480 },
    });
  }

  // =========================================================================
  // SHOT 9 (146–164 s): Evening Lantern Glow — One Big Family Under Damascus Stars
  // =========================================================================
  function shot09_evening_finale(t, lt, dur) {
    const cam = computeShotCam(t, lt, dur, { z0: 1.03, z1: 1.09, x0: -12, x1: 12, y0: 4, y1: -14, breath: 3.4, seed: 9 });
    drawBackdrop(IMG.souq_eve, { ...cam, liveKey: 'souq_eve', t });

    const anchors = {};
    const partyBounce = lt >= 19.2;

    const items = [
      {
        id: 'jenna', x: 375, y: 926, s: 12.8,
        opts: {
          t, light: 'evening', giraffe: false,
          jump: partyBounce ? Math.abs(Math.sin(t * 7)) * 0.9 : 0,
          handL: [-2.8, -14.8], handR: [3.2, -16.0],
          eyes: 'happy', restMouth: 'grin',
        },
      },
      {
        y: 932,
        custom: () => drawSketchbook(442, 748, 1.28, -0.05 + wob(t, 1.6) * 0.04, true),
      },
      {
        id: 'danny', x: 1550, y: 928, s: 11.4,
        opts: {
          t, light: 'evening',
          jump: partyBounce ? Math.abs(Math.sin(t * 7 + 0.8)) * 1.1 : 0,
          handL: [-3.4, -15.4], handR: [3.6, -16.8], handPoseR: 'thumb',
          eyes: 'happy', restMouth: 'grin',
        },
      },
    ];

    const lineup = [
      ['bertie', 495, 998],
      ['kringle', 625, 990],
      ['zelie', 755, 986],
      ['eve', 885, 984],
      ['layalina', 1020, 984],
      ['zaatar', 1155, 986],
      ['mashi', 1290, 992],
      ['crumble', 1425, 998],
    ];
    lineup.forEach(([id, px0, py0], idx) => {
      const speaking = !!activeLine(t, id);
      const wave = partyBounce ? Math.max(0, Math.sin((t * 1.7 - idx / 8) * TAU)) : 0;
      items.push({
        id, x: px0, y: py0, s: 15.2,
        opts: {
          t, light: 'evening',
          bounce: partyBounce ? 1.0 : (speaking ? 0.9 : 0.55), sway: 0.38,
          jump: speaking ? Math.abs(Math.sin(t * 7.5)) * 0.85 : wave * 1.15,
          giggle: id === 'zelie' ? 0.85 : 0,
          sugar: id === 'layalina' ? 1.0 : 0,
          steam: id === 'zaatar' ? 0.9 : 0,
          drive: (id === 'mashi' || id === 'bertie') ? 0.9 : 0,
          eyes: (speaking || partyBounce) ? 'sparkle' : 'happy',
          restMouth: 'grin',
          emote: id === 'layalina' ? 'crescent' : (id === 'eve' && lt < 7.3 ? 'heart' : (id === 'zaatar' && partyBounce ? 'heart' : (id === 'mashi' && partyBounce ? 'music' : undefined))),
          emoteK: 1,
        },
      });
    });

    // Mashi still proudly carries his souvenir Damascus bitter orange!
    items.push({
      y: 1004,
      custom: () => drawBitterOrange(1284, 992 - 15.2 * 10.2, 1.32),
    });

    renderStage(items, anchors);
    drawForegroundParallax('souq_eve', t, cam);
    storybookFinish(t, { evening: true, beamStrength: 0.9, vignette: 0.34 });

    showBubbles(t, anchors, {
      eve: { dx: 40, dy: -275, maxW: 540 },
      jenna: { dx: 215, dy: -185, maxW: 500 },
      mashi: { dx: -145, dy: -275, maxW: 500 },
      danny: { dx: -210, dy: -175, maxW: 520 },
      layalina: { dx: 0, dy: -275, maxW: 460 },
    });
  }

  // =========================================================================
  // SHOT 10 (164–170 s): Closing Card, Group Wave & Storybook Iris-Out
  // =========================================================================
  function shot10_closing(t, lt, dur) {
    const cam = computeShotCam(t, lt, dur, { z0: 1.08, z1: 1.04, x0: 8, x1: -6, y0: -12, y1: -10, breath: 2.8, seed: 10 });
    drawBackdrop(IMG.souq_eve, { ...cam, liveKey: 'souq_eve', t });

    const anchors = {};
    const items = [
      {
        id: 'jenna', x: 375, y: 926, s: 12.8,
        opts: {
          t, light: 'evening', giraffe: false,
          jump: Math.abs(Math.sin(t * 6.5)) * 0.8,
          handL: [-2.8, -14.8], handR: [3.0, -16.8 + wob(t, 4) * 0.6], handPoseR: 'wave',
          eyes: 'happy', restMouth: 'grin',
        },
      },
      {
        id: 'danny', x: 1550, y: 928, s: 11.4,
        opts: {
          t, light: 'evening',
          jump: Math.abs(Math.sin(t * 6.5 + 0.9)) * 0.9,
          handL: [-3.4, -16.8 + wob(t, 4) * 0.6], handR: [3.4, -16.8],
          eyes: 'happy', restMouth: 'grin',
        },
      },
    ];

    const lineup = [
      ['bertie', 495, 998], ['kringle', 625, 990], ['zelie', 755, 986], ['eve', 885, 984],
      ['layalina', 1020, 984], ['zaatar', 1155, 986], ['mashi', 1290, 992], ['crumble', 1425, 998],
    ];
    lineup.forEach(([id, px0, py0], idx) => {
      const wave = Math.max(0, Math.sin((t * 1.8 - idx / 8) * TAU));
      items.push({
        id, x: px0, y: py0, s: 15.2,
        opts: {
          t, light: 'evening', bounce: 1, sway: 0.4, jump: wave * 1.1,
          sugar: id === 'layalina' ? 1 : 0,
          steam: id === 'zaatar' ? 0.9 : 0,
          drive: (id === 'mashi' || id === 'bertie') ? 0.9 : 0,
          eyes: 'happy', restMouth: 'grin',
          emote: id === 'layalina' ? 'crescent' : (id === 'eve' ? 'heart' : undefined),
          emoteK: 1,
        },
      });
    });

    items.push({ y: 1004, custom: () => drawBitterOrange(1284, 992 - 15.2 * 10.2, 1.32) });

    renderStage(items, anchors);
    drawForegroundParallax('souq_eve', t, cam);
    storybookFinish(t, { evening: true, beamStrength: 0.88, vignette: 0.34 });

    storyTitleCard(seg(lt, 0.2, 0.9), 'Palm Pals Adventures in Syria', 'شكراً دمشق! · The End!');

    if (lt > 4.0) {
      const r = lerp(1280, 0, easeIn(seg(lt, 4.0, 5.85)));
      iris(W * 0.5, H * 0.56, r);
    }
  }

  scene({
    intro: { style: 'storybook', showTitle: true, title: 'Palm Pals Adventures in Syria', subtitle: 'By Jenna Safadi. Starring Jenna & Danny Safadi', tune: 'fanfare', dur: 12 },
    transition: {
      type: 'storybook',
      dur: 1.10,
      direction: 'ltr',
      sound: true,
      bookFrame: 'turn',
      coverColor: '#5B2438',
      coverDark: DEEP_PLUM,
      goldTrim: '#DFB664',
    },
    duration: 214,
    fps: 24,
    bpm: 108,
    extraBottom: 112,
    drawFooter: drawArabicFooter,
    ready: READY,
    shots: [
      [0, shot01_arrival],
      [12.5, shot02_airport_surprise],
      [33.5, shot03_umayyad_courtyard],
      [59.5, shot04_umayyad_interior],
      [80, shot05_azm_courtyard],
      [108, shot06_azm_qaa],
      [128.5, shot07_souq_afternoon],
      [161.5, shot08_bakdash_booza],
      [184.5, shot09_evening_finale],
      [208, shot10_closing],
    ],
  });
})();
