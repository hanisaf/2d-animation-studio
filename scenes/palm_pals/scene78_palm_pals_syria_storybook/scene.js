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

  function storyLocationBanner(title, subtitle, k, opts = {}) {
    if (k < 0.02) return;
    let titleSize = opts.titleSize ?? 38;
    let subSize = opts.subSize ?? 27;
    const scaleBoost = opts.scale ?? 1;
    X.save();
    X.font = `700 ${titleSize}px Georgia, "Palatino Linotype", serif`;
    let w1 = X.measureText(title).width;
    X.font = `italic 600 ${subSize}px Georgia, "Palatino Linotype", serif`;
    let w2 = subtitle ? X.measureText(subtitle).width : 0;
    let padX = Math.round(108 * (titleSize / 30));
    const maxW = W - 120;
    if (Math.max(w1, w2) + padX > maxW) {
      const fit = (maxW - padX) / Math.max(w1, w2);
      titleSize = Math.round(titleSize * fit);
      subSize = Math.round(subSize * fit);
      X.font = `700 ${titleSize}px Georgia, "Palatino Linotype", serif`;
      w1 = X.measureText(title).width;
      X.font = `italic 600 ${subSize}px Georgia, "Palatino Linotype", serif`;
      w2 = subtitle ? X.measureText(subtitle).width : 0;
      padX = Math.round(108 * (titleSize / 30));
    }
    const tw = Math.max(w1, w2) + padX;
    const th = subtitle ? Math.round(titleSize * 1.45 + subSize * 1.45 + 14) : Math.round(titleSize * 1.9);
    const sc = (0.88 + 0.12 * backOut(clamp(k))) * scaleBoost;
    X.translate(W * 0.5, opts.y ?? (subtitle ? Math.max(76, th / 2 + 26) : 76));
    X.scale(sc, sc);
    X.globalAlpha = clamp(k);
    rrect(-tw / 2 + 5, -th / 2 + 7, tw, th, 22, { fill: 'rgba(52, 26, 40, 0.24)' });
    sketchCard(-tw / 2, -th / 2, tw, th, 22, { fill: 'rgba(254, 248, 236, 0.95)', stroke: '#B8843F', lwPx: 3.6 });
    const starInset = Math.round(28 * (titleSize / 30));
    drawStarFlair(-tw / 2 + starInset, 0, Math.round(11 * (titleSize / 30)), '#E6B753');
    drawStarFlair(tw / 2 - starInset, 0, Math.round(11 * (titleSize / 30)), '#E6B753');
    const titleY = subtitle ? -Math.round(subSize * 0.72) : 1;
    const subY = Math.round(titleSize * 0.68);
    label(title, 0, titleY, titleSize, DAMASCUS_TEAL);
    if (subtitle) label(subtitle, 0, subY, subSize, '#8A4E36', null, 0, 'center', 'Georgia, "Palatino Linotype", serif', 'italic 600');
    X.restore();
  }

  function storyTitleCard(k, title = 'Palm Pals Adventures in Syria', subtitle = 'Storybook Edition · Jenna, Danny & Friends Discover Damascus', opts = {}) {
    if (k < 0.02) return;
    X.save();
    const sc = 0.86 + 0.14 * backOut(clamp(k));
    X.translate(W * 0.5, 215);
    X.scale(sc, sc);
    X.globalAlpha = clamp(k);
    const w = 1180, h = 222;
    rrect(-w / 2 + 8, -h / 2 + 10, w, h, 30, { fill: 'rgba(48, 24, 38, 0.28)' });
    sketchCard(-w / 2, -h / 2, w, h, 30, { fill: 'rgba(255, 249, 238, 0.96)', stroke: DAMASCUS_TEAL, lwPx: 5.5 });
    rrect(-w / 2 + 13, -h / 2 + 13, w - 26, h - 26, 22, { fill: null, stroke: '#D8A64B', lwPx: 2.6 });
    drawStarFlair(-w / 2 + 62, -16, 24, '#F0C55A');
    drawStarFlair(w / 2 - 62, -16, 24, '#F0C55A');
    label(title, 0, -28, opts.titleSize ?? 62, DAMASCUS_TEAL, '#FFFDF8', 7);
    const subSize = opts.subSize ?? 30;
    const subFont = opts.subFont ?? 'Georgia, "Palatino Linotype", serif';
    const subWeight = opts.subWeight ?? 'italic 700';
    label(subtitle, 0, 46, subSize, TERRACOTTA, null, 0, 'center', subFont, subWeight);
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

  // ---------- Plate-to-Screen Coordinate Bridge & Seamless Depth-Occlusion Masks ----------
  function plateMetrics(img, cam = {}) {
    const zoom = cam.zoom ?? 1.02;
    const panX = cam.panX ?? 0;
    const panY = cam.panY ?? 0;
    const iw = img?.width || W;
    const ih = img?.height || H;
    const baseScale = Math.max(W / iw, H / ih);
    const dw = iw * baseScale * zoom;
    const dh = ih * baseScale * zoom;
    const cx = W / 2 + panX;
    const cy = H / 2 + panY;
    return {
      dw, dh, cx, cy,
      x: u => cx - dw / 2 + u * dw,
      y: v => cy - dh / 2 + v * dh,
    };
  }

  // Clips and re-paints an exact polygon from the background plate ON TOP of midground characters
  // so characters can physically emerge from chutes, stand behind fountains/columns, or sit on ledges!
  function drawPlatePatch(img, cam, polyUV, afterFn = null) {
    if (!img || !polyUV?.length) return;
    const m = plateMetrics(img, cam);
    X.save();
    X.translate(m.cx, m.cy);
    X.beginPath();
    polyUV.forEach(([u, v], i) => {
      const px = -m.dw / 2 + u * m.dw;
      const py = -m.dh / 2 + v * m.dh;
      if (i === 0) X.moveTo(px, py);
      else X.lineTo(px, py);
    });
    X.closePath();
    X.clip();
    X.drawImage(img, -m.dw / 2, -m.dh / 2, m.dw, m.dh);
    if (afterFn) afterFn(m.dw, m.dh);
    X.restore();
  }

  // Smooth dialogue/event envelope helper: returns 0..1 bell curve over [t0, t1]
  function beatWindow(lt, t0, t1, ramp = 0.45) {
    if (lt === undefined || lt < t0 || lt > t1) return 0;
    const up = easeOut(clamp((lt - t0) / ramp));
    const dn = 1 - easeIn(clamp((lt - (t1 - ramp)) / ramp));
    return clamp(Math.min(up, dn));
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

  // ---------- Interactive Prop & Effect Painters (Pixel-Locked to Painted Plates!) ----------
  // Painterly storybook suitcase gliding on the Damascus Airport baggage carousel
  function drawBeltSuitcase(x, y, s, col, trim, tilt = 0) {
    X.save();
    X.translate(x, y);
    X.rotate(tilt);
    X.scale(s, s);
    X.fillStyle = 'rgba(46, 22, 36, 0.28)';
    X.beginPath(); X.ellipse(2, 11, 24, 6, 0, 0, TAU); X.fill();
    X.fillStyle = col;
    X.strokeStyle = INK;
    X.lineWidth = 2.4;
    rrectPath(X, -22, -16, 44, 26, 6);
    X.fill(); X.stroke();
    // Straps & brass latch
    X.strokeStyle = trim; X.lineWidth = 2.4;
    X.beginPath(); X.moveTo(-10, -15); X.lineTo(-10, 9); X.moveTo(10, -15); X.lineTo(10, 9); X.stroke();
    X.strokeStyle = INK; X.lineWidth = 2.2;
    X.beginPath(); X.moveTo(-6, -16); X.quadraticCurveTo(0, -23, 6, -16); X.stroke();
    X.fillStyle = '#F5CF6E';
    X.fillRect(-4, -5, 8, 5);
    X.restore();
  }

  // Animated Bakdash Booza stall tucked cleanly inside the open right-side Souq archway for Shot 8 (THUMP! THUMP!)
  function drawBakdashStall(px, py, t, beat = {}) {
    const thump = beat.thump ?? 0;
    const hitAge = beat.hitAge ?? 99;
    // Overhead brass & parchment Bakdash stall sign tucked inside the open right-mid archway
    const sx = px(0.722), sy = py(0.478);
    const swing = Math.sin(t * 2.4) * 0.03 + thump * 0.14 * Math.sin(t * 32);
    X.save();
    X.translate(sx, sy);
    X.rotate(swing);
    // Hanging chains
    X.strokeStyle = '#5B3926'; X.lineWidth = 2.2;
    X.beginPath(); X.moveTo(-36, -24); X.lineTo(-36, 0); X.moveTo(36, -24); X.lineTo(36, 0); X.stroke();
    rrect(-56, 0, 112, 36, 7, { fill: '#FDF3DB', stroke: '#9B5A2C', lwPx: 2.6 });
    rrect(-51, 4, 102, 28, 5, { fill: null, stroke: '#D6A146', lwPx: 1.4 });
    label('بوظة بكداش', 0, 14, 13, DAMASCUS_TEAL);
    label('BAKDASH', 0, 27, 10, TERRACOTTA);
    X.restore();

    // Brass pounding mortar & stretchy white mastic booza + rhythmic wooden pestle
    const mx = px(0.722), my = py(0.635);
    X.save();
    X.translate(mx, my);
    // Warm counter shadow
    X.fillStyle = 'rgba(42, 20, 32, 0.25)';
    X.beginPath(); X.ellipse(0, 26, 36, 9, 0, 0, TAU); X.fill();
    // Brass cauldron / mortar
    const mg = X.createLinearGradient(-28, 0, 28, 0);
    mg.addColorStop(0, '#9B6524'); mg.addColorStop(0.45, '#F0C66B'); mg.addColorStop(1, '#7D4C1B');
    X.fillStyle = mg; X.strokeStyle = INK; X.lineWidth = 2.4;
    X.beginPath();
    X.moveTo(-26, -2); X.lineTo(-20, 24); X.quadraticCurveTo(0, 30, 20, 24); X.lineTo(26, -2); X.closePath();
    X.fill(); X.stroke();
    // Creamy stretchy white booza mound inside mortar (squishes on thump!)
    const poundWave = Math.max(0, Math.sin(t * 7.2));
    const lift = thump > 0.05 ? (1 - thump) * 34 : poundWave * 22;
    const stretch = 1 + (thump > 0.05 ? thump * 0.45 : (1 - poundWave) * 0.2);
    X.fillStyle = '#FFFDF5'; X.strokeStyle = INK; X.lineWidth = 2.0;
    X.beginPath();
    X.ellipse(0, -3, 24 * stretch, 10 / Math.sqrt(stretch), 0, 0, TAU);
    X.fill(); X.stroke();
    // Wooden Bakdash pounding mallet rising & slamming down!
    X.save();
    X.translate(4, -18 - lift);
    X.rotate(-0.18 + lift * 0.008);
    X.fillStyle = '#9C5E30'; X.strokeStyle = INK; X.lineWidth = 2.2;
    rrectPath(X, -5, -48, 10, 56, 4); X.fill(); X.stroke();
    X.fillStyle = '#B8743E';
    rrectPath(X, -11, -2, 22, 16, 6); X.fill(); X.stroke();
    X.restore();

    // Flying crushed green Aleppo pistachio flecks & frosty chill mist on each THUMP!
    if (hitAge >= 0 && hitAge < 1.1) {
      const k = hitAge / 1.1;
      for (let i = 0; i < 12; i++) {
        const ang = -Math.PI * (0.15 + (i / 11) * 0.70);
        const spd = 48 + (i % 4) * 22;
        const px2 = Math.cos(ang) * spd * k;
        const py2 = Math.sin(ang) * spd * k + 54 * k * k - 6;
        const a = (1 - k) * 0.92;
        X.fillStyle = i % 3 === 0 ? `rgba(255, 253, 245, ${a.toFixed(3)})` : `rgba(92, 152, 68, ${a.toFixed(3)})`;
        X.beginPath();
        X.arc(px2, py2, i % 3 === 0 ? 4.2 * (1 - k * 0.4) : 3.2, 0, TAU);
        X.fill();
      }
    }
    X.restore();
  }

  // ---------- Location-Specific Living Backdrop Painter (Runs INSIDE Plate Camera Transform!) ----------
  function paintLivingBackdropDetails(key, img, dw, dh, t, beat = {}) {
    const px = u => -dw / 2 + u * dw;
    const py = v => -dh / 2 + v * dh;

    if (key === 'airport') {
      const honk = beat.honk ?? 0;
      const welcomePulse = beat.welcome ?? 0;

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

      // Sunlit glass glint sweep when Jenna greets Damascus or Bertie/Mashi honk!
      if (honk > 0.02 || welcomePulse > 0.02) {
        const gPow = Math.max(honk * 0.28, welcomePulse * 0.18);
        const sweepU = frac(t * 0.7);
        const gx = px(lerp(0.22, 0.78, sweepU));
        X.save();
        X.globalCompositeOperation = 'screen';
        const gl = X.createLinearGradient(gx - 90, py(0.15), gx + 90, py(0.62));
        gl.addColorStop(0, 'rgba(255, 250, 224, 0)');
        gl.addColorStop(0.5, `rgba(255, 250, 224, ${gPow.toFixed(3)})`);
        gl.addColorStop(1, 'rgba(255, 250, 224, 0)');
        X.fillStyle = gl;
        X.fillRect(px(0.21), py(0.08), dw * 0.58, dh * 0.56);
        X.restore();
      }

      // Re-stroke thin architectural glass mullions softly in front so clouds & climbing jet sit OUTSIDE the window
      X.strokeStyle = 'rgba(130, 86, 56, 0.48)';
      X.lineWidth = 5;
      for (const mu of [0.348, 0.448, 0.558, 0.658]) {
        X.beginPath(); X.moveTo(px(mu), py(0.08)); X.lineTo(px(mu), py(0.64)); X.stroke();
      }
      X.beginPath(); X.moveTo(px(0.21), py(0.258)); X.lineTo(px(0.79), py(0.258)); X.stroke();
      X.restore();

      // Blinking aviation beacons on the parked airliner — double-flashes cheerfully back on BEEP-BEEP / TOOT-TOOT!
      const strobe = Math.max(Math.pow(Math.max(0, Math.sin(t * 4.8)), 6), honk * (0.55 + 0.45 * Math.sin(t * 28)));
      if (strobe > 0.05) {
        drawWarmGlow(px(0.676), py(0.434), 22 + honk * 18, t, 1, (0.65 + honk * 0.35) * strobe, '255, 160, 120', '235, 70, 56');
        drawWarmGlow(px(0.552), py(0.546), 18 + honk * 16, t, 2, (0.55 + honk * 0.40) * strobe, '255, 250, 220', '255, 220, 120');
        if (honk > 0.1) {
          // Friendly nose-gear landing-light flash back at Bertie & Mashi!
          drawWarmGlow(px(0.495), py(0.558), 44 * honk, t, 9, 0.72 * strobe, '255, 254, 232', '255, 224, 130');
        }
      }

      // 2. Live rolling suitcases riding out of the left baggage chute along the curved conveyor belt!
      X.save();
      X.beginPath();
      X.moveTo(px(0.068), py(0.51));
      X.lineTo(px(0.258), py(0.51));
      X.lineTo(px(0.258), py(0.74));
      X.lineTo(px(0.0), py(0.84));
      X.lineTo(px(0.0), py(0.63));
      X.lineTo(px(0.068), py(0.60));
      X.closePath();
      X.clip();
      const beltBags = [
        ['#D97762', '#F8E7D2', 0.00],
        ['#5E9599', '#F4E8C6', 0.33],
        ['#D8A84C', '#FFF4DA', 0.66],
      ];
      for (const [col, trim, off] of beltBags) {
        const u = frac(t * 0.11 + off);
        let bx, by, sc, tilt;
        if (u < 0.42) {
          const k = u / 0.42;
          bx = px(lerp(0.082, 0.222, k));
          by = py(lerp(0.625, 0.652, k));
          sc = lerp(0.58, 0.80, k);
          tilt = 0.06;
        } else if (u < 0.56) {
          const k = (u - 0.42) / 0.14;
          const ang = lerp(-Math.PI * 0.45, Math.PI * 0.55, k);
          bx = px(0.214 + Math.cos(ang) * 0.024);
          by = py(0.666 + Math.sin(ang) * 0.018);
          sc = lerp(0.80, 0.92, k);
          tilt = lerp(0.06, -0.22, k);
        } else {
          const k = (u - 0.56) / 0.44;
          bx = px(lerp(0.218, -0.02, k));
          by = py(lerp(0.684, 0.805, k));
          sc = lerp(0.92, 1.24, k);
          tilt = -0.24;
        }
        drawBeltSuitcase(bx, by, sc, col, trim, tilt);
      }
      X.restore();

      // 3. Gently swaying indoor palm fronds on left & right walls (extra flutter on honks!)
      const palmAmp = 4.8 + honk * 5.2;
      warpImgWaveH(img, dw, dh, 0.0, 0.24, 0.115, 0.54, t, { strips: 16, amp: palmAmp, freq: 3.2, speed: 1.9 + honk * 2.5, anchor: 'bottom', padU: 0.008 });
      warpImgWaveH(img, dw, dh, 0.885, 0.25, 1.0, 0.55, t, { strips: 16, amp: palmAmp, freq: 3.2, speed: 2.0 + honk * 2.5, phase: 1.3, anchor: 'bottom', padU: 0.008 });

      // 4. Warm breathing glow on the 4 brass globe pendant lamps (pulses on BEEP-BEEP / TOOT-TOOT!)
      for (const [lu, lv, lr, sd] of [[0.111, 0.138, 95, 1], [0.215, 0.244, 72, 2], [0.793, 0.246, 72, 3], [0.895, 0.136, 95, 4]]) {
        const swayPx = honk * Math.sin(t * 14 + sd) * 8;
        drawWarmGlow(px(lu) + swayPx, py(lv), lr * (1 + honk * 0.24), t, sd, 0.34 + honk * 0.24);
      }
      return;
    }

    if (key === 'umayyad_court') {
      const mosaicGlow = beat.mosaic ?? 0;
      const facadeGlow = beat.facade ?? 0;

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

      // 3. Dialogue-triggered Golden Palm-Tree Mosaic Spotlight on the Dome of the Treasury!
      if (mosaicGlow > 0.02) {
        drawWarmGlow(px(0.840), py(0.382), 185, t, 7, 0.46 * mosaicGlow, '255, 246, 184', '238, 188, 62');
        // Sweeping golden diagonal sheen across the exact painted palm-tree panels
        X.save();
        X.beginPath();
        X.rect(px(0.752), py(0.285), dw * 0.178, dh * 0.200);
        X.clip();
        X.globalCompositeOperation = 'screen';
        const swU = frac(t * 0.65);
        const sx = px(lerp(0.72, 0.96, swU));
        const mg = X.createLinearGradient(sx - 55, py(0.28), sx + 55, py(0.49));
        mg.addColorStop(0, 'rgba(255, 246, 194, 0)');
        mg.addColorStop(0.5, `rgba(255, 246, 194, ${(0.52 * mosaicGlow).toFixed(3)})`);
        mg.addColorStop(1, 'rgba(255, 246, 194, 0)');
        X.fillStyle = mg;
        X.fillRect(px(0.74), py(0.28), dw * 0.20, dh * 0.21);
        X.restore();
      }
      if (facadeGlow > 0.02) {
        // Warm history glow over the central Prayer Hall golden Barada mosaics
        drawWarmGlow(px(0.436), py(0.390), 180, t, 11, 0.36 * facadeGlow, '255, 242, 188', '234, 178, 68');
      }

      // 4. Golden mosaic shimmer on the Dome of the Treasury & sunlit marble sparkles
      const sparkCount = mosaicGlow > 0.1 ? 18 : 10;
      for (let i = 0; i < sparkCount; i++) {
        const gx = px(0.760 + hash(i * 4.1) * 0.165);
        const gy = py(0.295 + hash(i * 6.7) * 0.185);
        const tw = Math.pow(0.5 + 0.5 * Math.sin(t * (3.8 + mosaicGlow * 2.5) + i * 2.4), 3);
        const r = (4.5 + tw * 5.5) * (1 + mosaicGlow * 0.55);
        if (tw > 0.15) drawStarFlair(gx, gy, r, `rgba(255, 246, 198, ${(tw * (0.85 + mosaicGlow * 0.15)).toFixed(3)})`);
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
      const chandBoost = beat.chandeliers ?? 0;
      const shrineBoost = beat.shrine ?? 0;
      const beamSweep = beat.beamSweep ?? 0;

      // 1. Breathing golden clerestory sunbeams from the upper-right arched windows + warm carpet pools!
      X.save();
      X.globalCompositeOperation = 'screen';
      const pulse = (0.82 + 0.18 * Math.sin(t * 0.9)) * (1 + beamSweep * 0.45);
      for (let i = 0; i < 3; i++) {
        const su = 0.695 + i * 0.048;
        const sv = 0.19 - i * 0.055;
        const drift = Math.sin(t * 0.65 + i * 1.4) * 18 + beamSweep * 28;
        const bg = X.createLinearGradient(px(su), py(sv), px(su - 0.34), py(0.84));
        bg.addColorStop(0, `rgba(255, 242, 200, ${(0.16 * pulse).toFixed(3)})`);
        bg.addColorStop(0.65, `rgba(255, 232, 178, ${(0.07 * pulse).toFixed(3)})`);
        bg.addColorStop(1, 'rgba(255, 232, 178, 0)');
        X.fillStyle = bg;
        X.beginPath();
        X.moveTo(px(su) - 18, py(sv));
        X.lineTo(px(su) + 22, py(sv));
        X.lineTo(px(su - 0.24) + drift, py(0.86));
        X.lineTo(px(su - 0.38) + drift, py(0.86));
        X.closePath();
        X.fill();
        // Warm sunlit pool dancing on the terracotta Persian carpet where the beam lands!
        const poolX = px(su - 0.31) + drift;
        const poolY = py(0.82 + i * 0.03);
        const pg = X.createRadialGradient(poolX, poolY, 8, poolX, poolY, 130);
        pg.addColorStop(0, `rgba(255, 236, 176, ${(0.14 * pulse).toFixed(3)})`);
        pg.addColorStop(1, 'rgba(255, 236, 176, 0)');
        X.fillStyle = pg;
        X.beginPath(); X.ellipse(poolX, poolY, 130, 32, 0, 0, TAU); X.fill();
      }
      X.restore();

      // 2. Three glowing, gently flickering Golden Chandeliers + twinkling crystal drops (swells on Jenna's line!)
      const chandeliers = [
        [0.500, 0.132, 165, 1, 0.50],
        [0.384, 0.342, 110, 2, 0.44],
        [0.615, 0.342, 110, 3, 0.44],
      ];
      for (const [cu, cv, cr, sd, st] of chandeliers) {
        drawWarmGlow(px(cu), py(cv), cr * (1 + chandBoost * 0.28), t, sd, st + chandBoost * 0.26);
        for (let c = -2; c <= 2; c++) {
          const tw = Math.pow(0.5 + 0.5 * Math.sin(t * (6.2 + chandBoost * 3.0) + sd * 3.1 + c * 1.9), 2);
          const cx2 = px(cu) + c * (cr * 0.14);
          const cy2 = py(cv) + Math.abs(c) * 3 - 4;
          X.fillStyle = `rgba(255, 252, 224, ${(0.45 + 0.5 * tw).toFixed(3)})`;
          X.beginPath(); X.arc(cx2, cy2, 2.2 + tw * (2.2 + chandBoost * 2.0), 0, TAU); X.fill();
          if (chandBoost > 0.15 && tw > 0.45) {
            drawStarFlair(cx2, cy2, 4 + tw * 6 * chandBoost, `rgba(255, 252, 224, ${(0.75 * chandBoost).toFixed(3)})`);
          }
        }
      }
      // 3. Reverent emerald-and-gold glow breathing across the Shrine of Prophet Yahya dome (blooms on Layalina's line!)
      drawWarmGlow(px(0.500), py(0.345), 115 + shrineBoost * 65, t, 5, 0.16 + shrineBoost * 0.34, '182, 245, 212', '86, 178, 140');
      if (shrineBoost > 0.05) {
        for (let i = 0; i < 10; i++) {
          const u = frac(t * (0.14 + (i % 3) * 0.04) + i * 0.19);
          const sx = px(0.43 + hash(i * 5.1) * 0.14) + Math.sin(t * 2.2 + i) * 14;
          const sy = py(lerp(0.68, 0.26, u));
          const a = Math.sin(u * Math.PI) * 0.72 * shrineBoost;
          X.fillStyle = `rgba(235, 252, 220, ${a.toFixed(3)})`;
          X.beginPath(); X.arc(sx, sy, 2.4 + (i % 3) * 1.2, 0, TAU); X.fill();
        }
      }
      return;
    }

    if (key === 'azm_court') {
      const ablaqGlint = beat.ablaq ?? 0;
      const coolMist = beat.coolMist ?? 0;
      const treeShake = beat.treeShake ?? 0;
      const leafBurstAge = beat.leafBurstAge ?? -1;

      // 1. Drifting sky clouds + gently swaying cypress & bitter-orange tree crown (shakes right before orange drops!)
      X.save();
      X.beginPath(); X.rect(px(0), py(0), dw, dh * 0.245); X.clip();
      for (let i = 0; i < 3; i++) {
        const u = frac(t * (0.010 + i * 0.002) + i * 0.34);
        drawGouacheCloud(px(lerp(-0.08, 1.08, u)), py(0.08 + i * 0.035), 0.78 + (i % 2) * 0.28, 0.45);
      }
      X.restore();
      warpImgWaveH(img, dw, dh, 0.372, 0.0, 0.466, 0.246, t, { strips: 14, amp: 4.5, freq: 2.8, speed: 1.7, anchor: 'bottom', padU: 0.010 });
      warpImgWaveH(img, dw, dh, 0.805, 0.185, 1.0, 0.520, t, {
        strips: 18,
        amp: 5.8 + treeShake * 11.5,
        freq: 3.4 + treeShake * 2.4,
        speed: 2.1 + treeShake * 11.0,
        phase: 0.9,
        anchor: 'bottom',
        padU: 0.012,
      });

      // 2. Dialogue-reactive Ablaq "Minecraft Blocks" playful outline shimmer on Danny's line!
      if (ablaqGlint > 0.02) {
        X.save();
        X.globalCompositeOperation = 'screen';
        for (let row = 0; row < 3; row++) {
          for (let col = 0; col < 7; col++) {
            const wave = Math.sin(t * 7.5 - col * 0.75 - row * 0.9);
            if (wave <= 0.1) continue;
            const bu = 0.20 + col * 0.082;
            const bv = 0.256 + row * 0.024;
            const a = ablaqGlint * wave * 0.46;
            X.strokeStyle = `rgba(255, 246, 186, ${a.toFixed(3)})`;
            X.fillStyle = `rgba(255, 242, 168, ${(a * 0.22).toFixed(3)})`;
            X.lineWidth = 2.2;
            X.fillRect(px(bu), py(bv), dw * 0.072, dh * 0.020);
            X.strokeRect(px(bu), py(bv), dw * 0.072, dh * 0.020);
          }
        }
        X.restore();
      }

      // 3. Warm breathing shimmer on the 5 courtyard arcade lanterns
      for (let i = 0; i < 5; i++) {
        drawWarmGlow(px(0.228 + i * 0.136), py(0.418), 54, t, i + 1, 0.30);
      }

      // 4. Living Turquoise Octagonal Fountain (Bahra): surges taller + emits cooling mist on Layalina/Zelie's lines!
      warpImgWaveH(img, dw, dh, 0.0, 0.730, 0.245, 0.880, t, {
        strips: 18, amp: 3.4 + coolMist * 2.2, freq: 8.5, speed: 3.4 + coolMist * 1.4, anchor: 'water', padU: 0.006,
        ellipseClip: [0.092, 0.805, 0.145, 0.068],
      });
      drawAnimatedFountain(px(0.089), py(0.806), dw * 0.125, dh * 0.052, dh * (0.145 + coolMist * 0.048), t, {
        spoutY: py(0.794), jetW: 6.2 + coolMist * 1.8, droplets: coolMist > 0.1 ? 24 : 16, arcs: 6, arcSpread: 0.50 + coolMist * 0.10,
      });

      // Refreshing turquoise cooling breeze ribbons drifting from the fountain across the plaza!
      if (coolMist > 0.03) {
        X.save();
        for (let i = 0; i < 6; i++) {
          const u = frac(t * (0.28 + (i % 3) * 0.06) + i * 0.18);
          const rx = px(lerp(0.11, 0.68, u));
          const ry = py(0.68 - (i % 3) * 0.06 + Math.sin(u * TAU + i) * 0.025);
          const a = Math.sin(u * Math.PI) * 0.36 * coolMist;
          X.strokeStyle = `rgba(218, 250, 246, ${a.toFixed(3)})`;
          X.lineWidth = 3.2;
          X.lineCap = 'round';
          X.beginPath();
          X.moveTo(rx - 44, ry);
          X.quadraticCurveTo(rx, ry - 14, rx + 44, ry - 3);
          X.stroke();
        }
        X.restore();
      }

      // 5. Drifting white Damascus orange-blossom petals fluttering lazily from the naranj tree
      const petalCount = coolMist > 0.1 ? 22 : 14;
      for (let i = 0; i < petalCount; i++) {
        const u = frac(t * (0.085 + (i % 4) * 0.018 + coolMist * 0.04) + i * 0.19);
        const bx = px(lerp(0.95 - (i % 3) * 0.06, 0.22 + (i % 5) * 0.11, u)) + Math.sin(t * 2.6 + i * 2.1) * 24;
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

      // 6. Localized leaf & blossom burst right where the bitter orange detaches onto Mashi!
      if (leafBurstAge >= 0 && leafBurstAge < 2.2) {
        const k = leafBurstAge / 2.2;
        for (let i = 0; i < 10; i++) {
          const side = (hash(i * 3.7) - 0.5) * 2;
          const lx = px(0.842) + side * (35 + i * 11) * k + Math.sin(t * 5 + i) * 14;
          const ly = py(0.445) + (18 + (i % 4) * 34) * k + 110 * k * k;
          const a = (1 - easeIn(k)) * 0.92;
          X.save();
          X.translate(lx, ly);
          X.rotate(t * 3.2 + i * 1.4);
          X.globalAlpha *= a;
          X.fillStyle = i % 3 === 0 ? '#FFFDF5' : '#588948';
          X.strokeStyle = 'rgba(59, 32, 48, 0.45)';
          X.lineWidth = 1.3;
          X.beginPath();
          X.ellipse(0, 0, i % 3 === 0 ? 6 : 9, i % 3 === 0 ? 4.5 : 4.2, 0, 0, TAU);
          X.fill(); X.stroke();
          X.restore();
        }
      }
      return;
    }

    if (key === 'azm_qaa') {
      const ceilingGlow = beat.ceiling ?? 0;
      const fountainBoost = beat.fountain ?? 0;
      const cushionGlow = beat.cushions ?? 0;

      // 1. Hand-painted Ajami cedar ceiling golden highlight sweep on Jenna's line!
      if (ceilingGlow > 0.02) {
        X.save();
        X.globalCompositeOperation = 'screen';
        const swU = frac(t * 0.45);
        const cx2 = px(lerp(0.18, 0.82, swU));
        const cg = X.createRadialGradient(cx2, py(0.065), 16, cx2, py(0.065), 290);
        cg.addColorStop(0, `rgba(255, 240, 186, ${(0.42 * ceilingGlow).toFixed(3)})`);
        cg.addColorStop(1, 'rgba(255, 224, 140, 0)');
        X.fillStyle = cg;
        X.fillRect(px(0.12), py(0), dw * 0.76, dh * 0.16);
        X.restore();
      }

      // 2. Living Indoor Marble Fountain (Fasqiya) — bubbles taller + casts turquoise caustics on Eve's line!
      warpImgWaveH(img, dw, dh, 0.395, 0.568, 0.605, 0.650, t, {
        strips: 16, amp: 2.8 + fountainBoost * 1.8, freq: 9.0, speed: 3.1 + fountainBoost * 1.2, anchor: 'water', padU: 0.005,
        ellipseClip: [0.500, 0.610, 0.098, 0.036],
      });
      drawAnimatedFountain(px(0.500), py(0.612), dw * 0.088, dh * 0.030, dh * (0.044 + fountainBoost * 0.022), t, {
        spoutY: py(0.542), jetW: 4.0 + fountainBoost * 1.4, droplets: fountainBoost > 0.1 ? 18 : 10, arcs: 4, arcSpread: 0.32 + fountainBoost * 0.08,
        bowlSpill: { bowlY: py(0.565), bowlRx: dw * 0.028 },
      });
      if (fountainBoost > 0.03) {
        // Shimmering turquoise water caustic glow dancing on the marble floor around the fountain
        drawWarmGlow(px(0.500), py(0.690), 210, t, 8, 0.24 * fountainBoost, '196, 250, 244', '92, 204, 194');
      }

      // 3. Cozy warm spotlight on the left crimson diwan cushions on Kringle's line!
      if (cushionGlow > 0.02) {
        drawWarmGlow(px(0.128), py(0.615), 140, t, 9, 0.32 * cushionGlow, '255, 228, 178', '214, 96, 98');
      }

      // 4. Flickering brass ceiling & alcove lanterns
      const qaaLanterns = [
        [0.500, 0.168, 130, 1, 0.48],
        [0.288, 0.195, 96, 2, 0.40],
        [0.712, 0.195, 96, 3, 0.40],
        [0.114, 0.258, 72, 4, 0.34],
        [0.886, 0.258, 72, 5, 0.34],
        [0.336, 0.334, 62, 6, 0.30],
        [0.664, 0.334, 62, 7, 0.30],
      ];
      for (const [lu, lv, lr, sd, st] of qaaLanterns) drawWarmGlow(px(lu), py(lv), lr * (1 + ceilingGlow * 0.18), t, sd, st + ceilingGlow * 0.12);

      // 5. Soft breathing stained-glass (qamariya) jewel sparkles & sunlit shafts on the right arches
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
      const starsBoost = beat.stars ?? 0;
      const silkBoost = beat.silk ?? 0;
      const spiceBoost = beat.spice ?? 0;
      const templeBoost = beat.temple ?? 0;
      const thump = beat.thump ?? 0;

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
      // Golden sunlit halo behind the Roman Temple of Jupiter columns on Crumble & Jenna's lines!
      if (templeBoost > 0.02) {
        drawWarmGlow(px(0.515), py(0.455), 180, t, 14, 0.48 * templeBoost, '255, 248, 204', '244, 198, 92');
      }
      X.restore();

      // 2. Twinkling starry roof pinholes + drifting diagonal golden pinhole sunbeams (surges on Zelie's line!)
      X.save();
      X.globalCompositeOperation = 'screen';
      const pinholes = [
        [0.42, 0.07], [0.48, 0.04], [0.55, 0.06], [0.61, 0.05], [0.66, 0.11], [0.52, 0.12], [0.58, 0.15],
      ];
      for (let i = 0; i < pinholes.length; i++) {
        const [pu, pv] = pinholes[i];
        const tw = (0.65 + 0.35 * Math.sin(t * (2.6 + starsBoost * 2.2) + i * 1.9)) * (1 + starsBoost * 0.65);
        const sway = Math.sin(t * 0.55 + i) * 14;
        const bg = X.createLinearGradient(px(pu), py(pv), px(pu - 0.18), py(0.68));
        bg.addColorStop(0, `rgba(255, 248, 214, ${Math.min(0.42, 0.20 * tw).toFixed(3)})`);
        bg.addColorStop(0.55, `rgba(255, 236, 178, ${Math.min(0.18, 0.07 * tw).toFixed(3)})`);
        bg.addColorStop(1, 'rgba(255, 236, 178, 0)');
        X.fillStyle = bg;
        X.beginPath();
        X.moveTo(px(pu) - 6, py(pv));
        X.lineTo(px(pu) + 8, py(pv));
        X.lineTo(px(pu - 0.14) + sway, py(0.68));
        X.lineTo(px(pu - 0.21) + sway, py(0.68));
        X.closePath();
        X.fill();
        X.fillStyle = `rgba(255, 253, 238, ${Math.min(1, 0.55 + 0.45 * tw).toFixed(3)})`;
        X.beginPath(); X.arc(px(pu), py(pv), 2.4 + tw * 1.8, 0, TAU); X.fill();
        if (starsBoost > 0.1) {
          drawStarFlair(px(pu), py(pv), 4 + tw * 5 * starsBoost, `rgba(255, 252, 224, ${(0.85 * starsBoost).toFixed(3)})`);
        }
      }
      X.restore();

      // 3. Breeze-swaying painted Damascus hanging silks (billows wider + golden satin glint on Eve's "damask" line!)
      const silkAmp = 6.5 + silkBoost * 7.5 + thump * 4.5;
      const silkSpd = 2.3 + silkBoost * 1.3;
      warpImgWaveH(img, dw, dh, 0.044, 0.340, 0.160, 0.720, t, { strips: 22, amp: silkAmp, freq: 4.2, speed: silkSpd, phase: 0.4, anchor: 'top', padU: 0.010 });
      warpImgWaveH(img, dw, dh, 0.840, 0.340, 0.956, 0.715, t, { strips: 22, amp: silkAmp, freq: 4.2, speed: silkSpd - 0.2, phase: 2.1, anchor: 'top', padU: 0.010 });
      if (silkBoost > 0.05) {
        drawWarmGlow(px(0.105), py(0.51), 130, t, 2, 0.34 * silkBoost, '255, 242, 192', '238, 178, 86');
        drawWarmGlow(px(0.895), py(0.51), 130, t, 3, 0.34 * silkBoost, '255, 242, 192', '238, 178, 86');
      }

      // 4. Fragrant swirling spice clouds rising directly out of the painted burlap sacks on Zaatar's line!
      if (spiceBoost > 0.02) {
        const spiceSacks = [
          [0.036, 0.72, '185, 58, 66'],   // Left crimson sumac
          [0.095, 0.75, '232, 178, 56'],  // Left golden turmeric
          [0.142, 0.755, '98, 146, 68'],  // Left aromatic green zaatar
          [0.962, 0.72, '185, 58, 66'],   // Right crimson sumac
          [0.904, 0.75, '232, 178, 56'],  // Right golden turmeric
          [0.958, 0.81, '98, 146, 68'],   // Right aromatic green zaatar
        ];
        X.save();
        spiceSacks.forEach(([su, sv, rgb], si) => {
          for (let p = 0; p < 5; p++) {
            const u = frac(t * (0.32 + (p % 3) * 0.07) + si * 0.17 + p * 0.21);
            const sx = px(su) + Math.sin(t * 2.8 + si + p * 1.9) * (16 + u * 26) + (su < 0.5 ? u * 36 : -u * 36);
            const sy = py(sv) - u * 165;
            const r = lerp(14, 40, u);
            const a = Math.sin(u * Math.PI) * 0.46 * spiceBoost;
            const pg = X.createRadialGradient(sx, sy, 2, sx, sy, r);
            pg.addColorStop(0, `rgba(${rgb}, ${a.toFixed(3)})`);
            pg.addColorStop(1, `rgba(${rgb}, 0)`);
            X.fillStyle = pg;
            X.beginPath(); X.arc(sx, sy, r, 0, TAU); X.fill();
            // Tiny floating spice grains
            X.fillStyle = `rgba(${rgb}, ${(Math.sin(u * Math.PI) * 0.85 * spiceBoost).toFixed(3)})`;
            X.beginPath(); X.arc(sx + Math.cos(p * 4) * 10, sy - 6, 2.6, 0, TAU); X.fill();
          }
        });
        X.restore();
      }

      // 5. Animated Bakdash Booza stall inside left archway (Shot 8)
      if (beat.bakdash) {
        drawBakdashStall(px, py, t, beat);
      }

      // 6. Warm pulsing glow on the hanging bazaar lanterns along both sides (pulses on THUMP!)
      const dayLanterns = [
        [0.173, 0.356, 68], [0.275, 0.425, 52], [0.345, 0.466, 40], [0.382, 0.495, 32],
        [0.826, 0.356, 68], [0.723, 0.425, 52], [0.655, 0.466, 40], [0.618, 0.495, 32],
      ];
      dayLanterns.forEach(([lu, lv, lr], idx) => {
        drawWarmGlow(px(lu), py(lv), lr * (1 + thump * 0.25), t, idx + 1, 0.30 + thump * 0.22);
      });
      return;
    }

    if (key === 'souq_eve') {
      const party = beat.party ?? 0;
      const moonTemple = beat.moonTemple ?? 0;

      // 1. Glowing Damascus Crescent Moon + Twinkling Night Stars + Delicate Shooting Star inside the exact souq exit arch!
      X.save();
      X.beginPath();
      X.moveTo(px(0.422), py(0.62));
      X.lineTo(px(0.422), py(0.35));
      X.quadraticCurveTo(px(0.50), py(0.16), px(0.578), py(0.35));
      X.lineTo(px(0.578), py(0.62));
      X.closePath();
      X.clip();
      drawWarmGlow(px(0.495), py(0.312), 92 + moonTemple * 38, t, 1, 0.36 + moonTemple * 0.24, '255, 248, 214', '214, 200, 152');
      if (moonTemple > 0.02) {
        drawWarmGlow(px(0.515), py(0.465), 145, t, 12, 0.34 * moonTemple, '246, 244, 212', '186, 198, 232');
      }
      const stars = [
        [0.44, 0.28], [0.46, 0.34], [0.44, 0.38], [0.48, 0.25], [0.53, 0.27], [0.55, 0.31],
        [0.56, 0.36], [0.53, 0.34], [0.45, 0.42], [0.56, 0.41], [0.49, 0.24], [0.52, 0.35],
      ];
      stars.forEach(([su, sv], i) => {
        const tw = Math.pow(0.5 + 0.5 * Math.sin(t * (2.8 + (i % 4) * 0.7) + i * 2.1), 2);
        const r = (1.6 + tw * 3.6) * (1 + party * 0.35);
        drawStarFlair(px(su), py(sv), r, `rgba(255, 250, 224, ${(0.35 + 0.65 * tw).toFixed(3)})`);
      });
      // Occasional delicate shooting star gliding across the twilight Damascus sky
      const shootPhase = frac(t * 0.14 + 0.35);
      if (shootPhase < 0.16) {
        const k = shootPhase / 0.16;
        const sx = px(lerp(0.57, 0.43, k)), sy = py(lerp(0.25, 0.34, k));
        const a = Math.sin(k * Math.PI) * 0.85;
        const stg = X.createLinearGradient(sx, sy, sx + 70, sy - 38);
        stg.addColorStop(0, `rgba(255, 252, 232, ${a.toFixed(3)})`);
        stg.addColorStop(1, 'rgba(255, 252, 232, 0)');
        X.strokeStyle = stg; X.lineWidth = 2.6; X.lineCap = 'round';
        X.beginPath(); X.moveTo(sx, sy); X.lineTo(sx + 70, sy - 38); X.stroke();
      }
      X.restore();

      // Subtle starlight twinkle through the corrugated barrel-vault roof pinholes (matching souq_day!)
      const evePinholes = [
        [0.42, 0.07], [0.48, 0.04], [0.55, 0.06], [0.61, 0.05], [0.66, 0.11], [0.52, 0.12], [0.58, 0.15],
      ];
      evePinholes.forEach(([pu, pv], i) => {
        const tw = Math.pow(0.5 + 0.5 * Math.sin(t * 2.4 + i * 2.3), 2);
        X.fillStyle = `rgba(224, 234, 255, ${(0.32 + 0.52 * tw).toFixed(3)})`;
        X.beginPath(); X.arc(px(pu), py(pv), 1.6 + tw * 1.4, 0, TAU); X.fill();
      });

      // 2. Gently swaying evening silk drapes (exact same coordinates as souq_day!)
      warpImgWaveH(img, dw, dh, 0.044, 0.340, 0.160, 0.720, t, { strips: 22, amp: 5.2 + party * 2.4, freq: 4.0, speed: 1.9, phase: 0.4, anchor: 'top', padU: 0.010 });
      warpImgWaveH(img, dw, dh, 0.840, 0.340, 0.956, 0.715, t, { strips: 22, amp: 5.2 + party * 2.4, freq: 4.0, speed: 2.0, phase: 2.1, anchor: 'top', padU: 0.010 });

      // 3. Rich flickering Ottoman Hanging Lanterns + warm pulsing cobblestone light pools (exact 8 lanterns matching souq_day!)
      const eveLanterns = [
        [0.173, 0.356, 134, 0.62, 0.22, 0.72],
        [0.275, 0.425, 94, 0.54, 0.29, 0.68],
        [0.345, 0.466, 68, 0.46, 0.35, 0.66],
        [0.382, 0.495, 50, 0.40, 0.38, 0.64],
        [0.826, 0.356, 134, 0.62, 0.78, 0.72],
        [0.723, 0.425, 94, 0.54, 0.71, 0.68],
        [0.655, 0.466, 68, 0.46, 0.65, 0.66],
        [0.618, 0.495, 50, 0.40, 0.62, 0.64],
      ];
      eveLanterns.forEach(([lu, lv, lr, st, pu, pv], i) => {
        drawWarmGlow(px(lu), py(lv), lr * (1 + party * 0.22), t, i * 1.7 + 1, st + party * 0.20);
        // Subtle warm cobblestone lantern reflection breathing on the bazaar floor
        const flick = (0.8 + 0.2 * Math.sin(t * 4.1 + i * 2.3)) * (1 + party * 0.35);
        X.save();
        X.globalCompositeOperation = 'screen';
        const pg = X.createRadialGradient(px(pu), py(pv), 4, px(pu), py(pv), lr * 0.95);
        pg.addColorStop(0, `rgba(255, 204, 112, ${(0.16 * flick).toFixed(3)})`);
        pg.addColorStop(1, 'rgba(255, 186, 84, 0)');
        X.fillStyle = pg;
        X.beginPath(); X.ellipse(px(pu), py(pv), lr * 0.95, lr * 0.32, 0, 0, TAU); X.fill();
        X.restore();
      });

      // 4. Drifting warm golden evening fireflies / lantern glow motes (extra festive fireflies on finale cheer!)
      const flyCount = party > 0.1 ? 26 : 16;
      for (let i = 0; i < flyCount; i++) {
        const u = frac(t * (0.045 + (i % 4) * 0.012 + party * 0.025) + i * 0.17);
        const fx = px(0.14 + hash(i * 4.7) * 0.72) + Math.sin(t * 2.1 + i * 2.4) * 26;
        const fy = py(lerp(0.84, 0.26, u));
        const glow = Math.sin(u * Math.PI) * (0.45 + 0.55 * Math.sin(t * 4.6 + i * 3.1));
        if (glow > 0.08) drawWarmGlow(fx, fy, 16 + (i % 3) * 6, t, i, glow * (0.55 + party * 0.22));
      }
    }
  }

  // ---------- 2.5D Foreground Parallax Framing (Draws Softly in Extreme Frame Corners AFTER Characters!) ----------
  function drawForegroundParallax(key, t, cam = {}, beat = {}) {
    const pxOff = (cam.panX ?? 0) * 1.55;
    const pyOff = (cam.panY ?? 0) * 1.40;
    X.save();
    X.translate(pxOff, pyOff);

    if (key === 'airport') {
      // Soft foreground swaying palm frond tips framing the extreme top-left & top-right corners
      const honk = beat.honk ?? 0;
      for (const side of [-1, 1]) {
        const sway = Math.sin(t * (1.65 + honk * 2.0) + (side > 0 ? 1.4 : 0)) * (0.045 + honk * 0.04);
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
      // Painterly overhanging bitter-orange branch swaying softly in the extreme top-right corner (rustles on treeShake!)
      const shake = beat.treeShake ?? 0;
      const sway = Math.sin(t * (1.55 + shake * 10)) * (0.04 + shake * 0.08);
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
      const party = beat.party ?? 0;
      for (const [lx, ph] of [[92, 0], [W - 92, 1.9]]) {
        const swing = Math.sin(t * (1.45 + party * 1.1) + ph) * (0.075 + party * 0.055);
        X.save();
        X.translate(lx, -8);
        X.rotate(swing);
        X.strokeStyle = '#3B2030'; X.lineWidth = 3.2;
        X.beginPath(); X.moveTo(0, 0); X.lineTo(0, 102); X.stroke();
        // Warm glow halo around foreground brass lantern
        drawWarmGlow(0, 144, 130 * (1 + party * 0.22), t, ph + 3, 0.44 + party * 0.20);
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
      // Subtle sunlit silk banner corner silhouettes swaying gently at extreme top edges (billows on damask/thump!)
      const extra = (beat.silk ?? 0) * 10 + (beat.thump ?? 0) * 8;
      for (const side of [-1, 1]) {
        const sw = Math.sin(t * 2.0 + (side > 0 ? 1.6 : 0)) * (9 + extra);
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
      paintLivingBackdropDetails(opts.liveKey, img, dw, dh, opts.t, opts.beat || {});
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

  // ---------- Animated Storybook Doves (Umayyad Courtyard — Multi-Depth Wheeling + Reactive Perched Doves!) ----------
  function drawFlyingDove(dx, dy, sc, flap, flip = false, alpha = 1) {
    X.save();
    X.translate(dx, dy);
    X.scale(flip ? -sc : sc, sc);
    X.globalAlpha *= alpha;
    X.strokeStyle = 'rgba(74, 42, 59, 0.58)';
    X.fillStyle = 'rgba(255, 252, 246, 0.96)';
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

  function drawPerchedDove(x, y, sc, t, opts = {}) {
    const face = opts.face ?? 1;
    const peck = opts.peck ? Math.max(0, Math.sin(t * 4.2 + (opts.seed ?? 0))) * 0.28 : Math.sin(t * 2.5 + (opts.seed ?? 0)) * 0.06;
    X.save();
    X.translate(x, y);
    if (opts.reflect) {
      X.save();
      X.scale(1, -0.35);
      X.globalAlpha *= 0.16;
      X.fillStyle = '#FFF9EE';
      X.beginPath(); X.ellipse(0, -10 * sc, 16 * sc, 10 * sc, 0, 0, TAU); X.fill();
      X.restore();
    }
    // Soft ground shadow
    X.fillStyle = 'rgba(54, 28, 42, 0.22)';
    X.beginPath(); X.ellipse(0, 2, 16 * sc, 4 * sc, 0, 0, TAU); X.fill();
    X.scale(face * sc, sc);
    // Tiny coral legs
    X.strokeStyle = '#B86258'; X.lineWidth = 2.0;
    X.beginPath(); X.moveTo(-4, -1); X.lineTo(-4, -9); X.moveTo(4, -1); X.lineTo(4, -9); X.stroke();
    // Plump white storybook dove body
    X.rotate(peck);
    X.fillStyle = '#FFFDF8'; X.strokeStyle = INK; X.lineWidth = 2.2;
    X.beginPath();
    X.ellipse(-1, -15, 16, 11, -0.15, 0, TAU);
    X.fill(); X.stroke();
    // Tail feathers
    X.beginPath();
    X.moveTo(-14, -12); X.lineTo(-27, -7); X.lineTo(-23, -15); X.closePath();
    X.fill(); X.stroke();
    // Folded wing line
    X.strokeStyle = 'rgba(138, 118, 128, 0.55)'; X.lineWidth = 1.6;
    X.beginPath(); X.arc(-2, -15, 10, 0.2, 2.4); X.stroke();
    // Head + tiny golden beak & dot eye
    X.fillStyle = '#FFFDF8'; X.strokeStyle = INK; X.lineWidth = 2.1;
    X.beginPath(); X.arc(12, -25, 7.5, 0, TAU); X.fill(); X.stroke();
    X.fillStyle = '#E49D3A';
    X.beginPath(); X.moveTo(18.5, -26); X.lineTo(25, -24); X.lineTo(18.5, -22); X.closePath(); X.fill();
    X.fillStyle = INK;
    X.beginPath(); X.arc(14, -26, 1.8, 0, TAU); X.fill();
    X.restore();
  }

  function drawStoryDoves(t, layer = 'all') {
    for (let i = 0; i < 9; i++) {
      const far = i >= 5;
      if (layer === 'far' && !far) continue;
      if (layer === 'near' && far) continue;
      const u = frac(t * (far ? 0.028 + (i - 5) * 0.005 : 0.048 + i * 0.007) + i * 0.17);
      const dx = far ? lerp(-60, W + 60, u) : lerp(W + 80, -80, u);
      const dy = (far ? 78 + (i - 5) * 34 : 132 + i * 42) + Math.sin(t * (far ? 1.8 : 2.5) + i * 1.8) * (far ? 14 : 24);
      const flap = Math.sin(t * (far ? 11.5 : 9.4) + i * 2.1);
      const sc = far ? (0.36 + (i % 2) * 0.14) : (0.68 + (i % 3) * 0.24);
      drawFlyingDove(dx, dy, sc, flap, far, far ? 0.78 : 0.96);
    }
  }

  // Glossy marble glide trail & sparkle wisps behind Danny's slide in Shot 3
  function drawMarbleGlideTrail(x0, x1, y, lt) {
    if (lt < 0.35 || lt > 4.2) return;
    const fade = 1 - easeIn(seg(lt, 2.8, 4.2));
    if (fade < 0.02) return;
    X.save();
    X.globalAlpha *= fade;
    const grad = X.createLinearGradient(x0, y, x1, y);
    grad.addColorStop(0, 'rgba(255, 250, 232, 0)');
    grad.addColorStop(0.55, 'rgba(255, 250, 232, 0.55)');
    grad.addColorStop(1, 'rgba(255, 244, 198, 0.80)');
    X.strokeStyle = grad;
    X.lineWidth = 7;
    X.lineCap = 'round';
    X.beginPath();
    X.moveTo(x0, y - 4); X.lineTo(x1 - 14, y - 4);
    X.moveTo(x0 + 24, y + 6); X.lineTo(x1 - 2, y + 6);
    X.stroke();
    for (let i = 0; i < 6; i++) {
      const k = i / 5;
      const sx = lerp(x0 + 40, x1 - 18, k);
      const sy = y - 8 + Math.sin(i * 3.1) * 10;
      const tw = 0.5 + 0.5 * Math.sin(lt * 9 + i * 2.3);
      drawStarFlair(sx, sy, 3.5 + tw * 4.5, `rgba(255, 246, 192, ${(0.85 * tw).toFixed(3)})`);
    }
    X.restore();
  }

  // Soft landing sparkle puff when characters leap onto the floor (e.g., off the airport baggage carousel)
  function drawLandingPuff(x, y, age, col = '255, 244, 196') {
    if (age < 0 || age > 0.75) return;
    const k = age / 0.75;
    X.save();
    for (let i = 0; i < 8; i++) {
      const ang = lerp(-Math.PI * 0.92, -Math.PI * 0.08, i / 7);
      const dist = (26 + (i % 3) * 16) * easeOut(k);
      const px2 = x + Math.cos(ang) * dist;
      const py2 = y + Math.sin(ang) * dist * 0.45;
      const a = (1 - easeIn(k)) * 0.85;
      X.fillStyle = `rgba(${col}, ${a.toFixed(3)})`;
      X.beginPath(); X.arc(px2, py2, 4.5 * (1 - k * 0.6), 0, TAU); X.fill();
    }
    X.restore();
  }

  // Warm golden fireflies gently orbiting Jenna's finished sketchbook in Shot 9!
  function drawOrbitFireflies(cx, cy, t, strength = 1) {
    if (strength < 0.02) return;
    X.save();
    for (let i = 0; i < 6; i++) {
      const ang = t * (1.3 + (i % 3) * 0.35) + i * (TAU / 6);
      const rx = 68 + (i % 3) * 18;
      const ry = 46 + (i % 2) * 16;
      const fx = cx + Math.cos(ang) * rx;
      const fy = cy + Math.sin(ang) * ry;
      const tw = 0.45 + 0.55 * Math.sin(t * 5.2 + i * 2.1);
      drawWarmGlow(fx, fy, 15 + tw * 8, t, i + 20, 0.72 * tw * strength);
      X.fillStyle = `rgba(255, 253, 224, ${(0.9 * tw * strength).toFixed(3)})`;
      X.beginPath(); X.arc(fx, fy, 2.4 + tw * 1.4, 0, TAU); X.fill();
    }
    X.restore();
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
  // SHOT 1 (0–12.5 s): Title Splash & Arrival at Damascus Airport
  // =========================================================================
  function shot01_arrival(t, lt, dur) {
    const cam = computeShotCam(t, lt, dur, { z0: 1.02, z1: 1.08, x0: -10, x1: 12, y0: 0, y1: -14, breath: 3.6, seed: 1 });
    const beat = { welcome: beatWindow(lt, 3.6, 9.2) };
    drawBackdrop(IMG.airport, { ...cam, liveKey: 'airport', t, beat });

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
    drawForegroundParallax('airport', t, cam, beat);
    storybookFinish(t, { beamStrength: 0.85 });

    storyTitleCard(seg(lt, 0.2, 0.9) * (1 - seg(lt, 3.0, 3.8)));
    storyLocationBanner('Damascus International Airport · مطار دمشق الدولي', 'Touchdown in Syria', seg(lt, 3.6, 4.4) * (1 - seg(lt, 9.0, 9.8)));

    showBubbles(t, anchors, {
      jenna: { dx: 185, dy: -225, maxW: 480 },
      eve: { dx: 20, dy: -265, maxW: 540 },
    });
  }

  // =========================================================================
  // SHOT 2 (12.5–33.5 s): The Airport Surprise — Baggage Carousel Leap & Honk Duel!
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
    const honk = Math.max(beatWindow(lt, 12.4, 15.6, 0.25), beatWindow(lt, 16.1, 19.6, 0.25));
    const beat = { honk };
    drawBackdrop(IMG.airport, { ...cam, liveKey: 'airport', t, beat });

    const m = plateMetrics(IMG.airport, cam);
    const anchors = {};
    const popK = backOut(seg(lt, 0.2, 0.9));
    const shock = lt >= 0.4 && lt < 4.4;
    const busDuel = lt >= 12.2 && lt < 20.5;
    // Jenna & Danny glance left at the baggage carousel right as the pals vault off it, then track them right!
    const lookAtCarousel = lt < 1.35;

    const items = [
      {
        id: 'jenna', x: 350, y: 925, s: 13.0,
        opts: {
          t, giraffe: false, jump: shock ? kick(lt, 0.45, 5) * 1.4 : 0,
          handL: [-3.2, shock ? -16.8 : -11.8], handR: [3.2, shock ? -16.8 : -14.8],
          eyes: shock ? 'wide' : 'happy', brows: shock ? 'up' : 'none',
          restMouth: shock ? 'o' : 'smile', lookX: lookAtCarousel ? -0.55 : 0.55,
        },
      },
      {
        id: 'danny', x: 535, y: 932, s: 11.4,
        opts: {
          t, jump: shock ? kick(lt, 0.55, 5) * 1.3 : Math.max(0, Math.sin(t * 4.5)) * 0.35,
          handL: [-3.5, -14.8], handR: [3.5, -16.2],
          eyes: shock ? 'wide' : 'happy', restMouth: shock ? 'o' : 'grin', lookX: lookAtCarousel ? -0.45 : 0.6,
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

    // Arabic Palm Pals ride out of the left baggage carousel right after the page turn and spring-vault across the hall!
    const arabic = [
      ['layalina', 1175, 992, 0.55, 1.35, 240],
      ['mashi', 1355, 1002, 0.68, 1.48, 270],
      ['zaatar', 1530, 992, 0.80, 1.60, 250],
    ];
    const beltX = m.x(0.210);
    const beltY = m.y(0.685);
    for (const [id, px0, py0, hopStart, hopEnd, arcH] of arabic) {
      const speaking = !!activeLine(t, id);
      const isMashi = id === 'mashi';
      const isZaatar = id === 'zaatar';
      const isLayalina = id === 'layalina';
      const hopU = easeInOut(seg(lt, hopStart, hopEnd));
      const inAir = lt < hopEnd;
      const curX = inAir ? lerp(beltX, px0, hopU) : (px0 + (isMashi && busDuel ? -Math.sin(t * 8) * 14 : 0));
      const curY = inAir ? lerp(beltY, py0, hopU) - Math.sin(hopU * Math.PI) * arcH : py0;
      const curS = inAir ? lerp(11.4, 16.2, hopU) : 16.2;
      const landSq = kick(lt, hopEnd, 8) * 0.20;
      items.push({
        id, x: curX, y: curY, s: curS,
        opts: {
          t, bounce: 0.85, sway: 0.4, sq: landSq,
          noShadow: inAir && hopU > 0.1 && hopU < 0.9,
          jump: speaking ? Math.abs(Math.sin(t * 8)) * 0.95 : 0,
          sugar: isLayalina ? 0.85 : 0,
          drive: isMashi && busDuel ? 1 : (isMashi ? 0.45 : 0),
          steam: isZaatar ? 0.9 : 0,
          jiggle: isZaatar && speaking ? 0.55 : 0,
          eyes: speaking ? 'sparkle' : 'happy',
          restMouth: 'grin',
          emote: isLayalina && lt < 4.5 ? 'crescent' : (isZaatar && lt > 7.8 && lt < 12.4 ? 'heart' : (isMashi && lt > 16.0 ? 'spark' : undefined)),
          emoteK: inAir ? 0 : 1,
        },
      });
      if (lt >= hopEnd && lt < hopEnd + 0.75) {
        items.push({ y: py0 + 2, custom: () => drawLandingPuff(px0, py0, lt - hopEnd) });
      }
    }

    // Wooden baggage carousel front apron occluder so leaping pals emerge cleanly from inside the carousel!
    if (lt < 1.05) {
      items.push({
        y: beltY + 12,
        custom: () => drawPlatePatch(IMG.airport, cam, [
          [0.0, 0.74], [0.255, 0.675], [0.260, 0.76], [0.0, 0.90],
        ]),
      });
    }

    // Festive handheld welcome sign tucked cleanly inside right frame
    const riseY = lerp(110, 0, popK);
    items.push({
      y: 970,
      custom: () => drawWelcomeSign(1742, 972 + riseY, 1.08 * clamp(popK), wob(t, 1.8) * 0.05),
    });

    X.save(); X.translate(cam.shakeX, cam.shakeY);
    renderStage(items, anchors);
    X.restore();
    drawForegroundParallax('airport', t, cam, beat);
    storybookFinish(t, { beamStrength: 0.72 });

    showBubbles(t, anchors, {
      layalina: { dx: 110, dy: -260, maxW: 520 },
      jenna: { dx: 230, dy: -160, maxW: 480 },
      zaatar: { dx: -120, dy: -265, maxW: 520 },
      bertie: { dx: 40, dy: -280, maxW: 490 },
      mashi: { dx: -40, dy: -275, maxW: 500 },
    });
  }

  // =========================================================================
  // SHOT 3 (33.5–59.5 s): Umayyad Mosque Courtyard — Reactive Doves, Depth Pavilion & Golden Mosaic!
  // =========================================================================
  function shot03_umayyad_courtyard(t, lt, dur) {
    const cam = computeShotCam(t, lt, dur, { z0: 1.02, z1: 1.09, x0: 24, x1: -28, y0: -8, y1: -22, breath: 4.2, seed: 3 });
    const beat = {
      mosaic: beatWindow(lt, 10.8, 16.2),
      facade: beatWindow(lt, 16.4, 24.5),
    };
    drawBackdrop(IMG.umayyad_court, { ...cam, liveKey: 'umayyad_court', t, beat });

    // True 2.5D depth: far doves fly BEHIND the painted Dome of the Treasury, near doves wheel in front!
    drawStoryDoves(t, 'far');
    drawPlatePatch(IMG.umayyad_court, cam, [
      [0.736, 0.285], [0.838, 0.062], [0.942, 0.285], [0.935, 0.765], [0.742, 0.765],
    ], (dw, dh) => {
      if (beat.mosaic > 0.02) {
        drawWarmGlow(-dw / 2 + 0.840 * dw, -dh / 2 + 0.382 * dh, 185, t, 7, 0.42 * beat.mosaic, '255, 246, 184', '238, 188, 62');
      }
    });
    drawStoryDoves(t, 'near');

    const anchors = {};
    const dannySlide = easeOut(seg(lt, 0.4, 3.2));
    const dannyX = lerp(490, 1085, dannySlide);

    const items = [
      // Glossy marble glide trail behind Danny's slide!
      { y: 916, custom: () => drawMarbleGlideTrail(490, dannyX, 922, lt) },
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

    // 4 Perched Courtyard Doves on the marble floor that scatter upward with drifting feathers when Danny slides past!
    const perchedDoves = [
      { x: 635, y: 904, spookAt: 0.95, dir: -1, face: -1 },
      { x: 765, y: 920, spookAt: 1.35, dir: 1, face: 1 },
      { x: 895, y: 906, spookAt: 1.75, dir: -1, face: -1 },
      { x: 1020, y: 924, spookAt: 2.20, dir: 1, face: 1 },
    ];
    perchedDoves.forEach((dv, idx) => {
      items.push({
        y: dv.y,
        custom: () => {
          if (lt < dv.spookAt) {
            drawPerchedDove(dv.x, dv.y, 1.02, t, { face: dv.face, peck: true, reflect: true, seed: idx * 2.1 });
          } else {
            const age = lt - dv.spookAt;
            if (age < 4.2) {
              const u = clamp(age / 3.4);
              const fx = dv.x + dv.dir * (u * 380 + Math.sin(age * 4 + idx) * 28);
              const fy = dv.y - easeOut(u) * 840 - Math.sin(u * Math.PI) * 90;
              const flap = Math.sin(age * 22 + idx * 1.7);
              drawFlyingDove(fx, fy, lerp(1.05, 0.52, u), flap, dv.dir > 0, 1 - easeIn(seg(u, 0.78, 1)));
              // 2 tiny drifting white feathers left behind on the marble breeze
              for (let f = 0; f < 2; f++) {
                const fk = clamp(age / 2.2 - f * 0.14);
                if (fk <= 0 || fk >= 1) continue;
                const fpx = dv.x + dv.dir * (25 + f * 30) + Math.sin(age * 3.5 + f * 2 + idx) * 26;
                const fpy = dv.y - 38 - Math.sin(fk * Math.PI) * 26 + fk * 34;
                X.save();
                X.translate(fpx, fpy); X.rotate(Math.sin(age * 4 + f) * 0.7);
                X.globalAlpha *= (1 - fk) * 0.85;
                X.fillStyle = '#FFFDF7'; X.strokeStyle = 'rgba(74, 42, 59, 0.35)'; X.lineWidth = 1.1;
                X.beginPath(); X.ellipse(0, 0, 7.5, 2.6, 0, 0, TAU); X.fill(); X.stroke();
                X.restore();
              }
            }
          }
        },
      });
    });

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

    // One friendly courtyard dove swoops down and perches right on Mashi's roof rack (lt = 6..21s)!
    const mashiRoofX = 1442, mashiRoofY = 998 - 14.8 * 9.8;
    items.push({
      y: 1004,
      custom: () => {
        if (lt >= 5.5 && lt < 8.4) {
          const u = easeInOut(seg(lt, 5.5, 8.4));
          const dx = lerp(1960, mashiRoofX, u);
          const dy = lerp(240, mashiRoofY, u) - Math.sin(u * Math.PI) * 95;
          drawFlyingDove(dx, dy, lerp(0.75, 1.0, u), Math.sin(t * 14), false, 0.96);
        } else if (lt >= 8.4 && lt < 19.2) {
          drawPerchedDove(mashiRoofX, mashiRoofY + Math.sin(t * 3.8) * 1.5, 1.0, t, { face: -1, peck: false, seed: 9 });
        } else if (lt >= 19.2 && lt < 22.4) {
          const u = easeInOut(seg(lt, 19.2, 22.4));
          const dx = lerp(mashiRoofX, 1980, u);
          const dy = lerp(mashiRoofY, 160, u) - Math.sin(u * Math.PI) * 75;
          drawFlyingDove(dx, dy, lerp(1.0, 0.62, u), Math.sin(t * 18), true, 1 - easeIn(seg(u, 0.8, 1)));
        }
      },
    });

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
  // SHOT 4 (59.5–80.0 s): Inside the Umayyad Mosque Prayer Hall
  // =========================================================================
  function shot04_umayyad_interior(t, lt, dur) {
    const cam = computeShotCam(t, lt, dur, { z0: 1.02, z1: 1.08, x0: -10, x1: 10, y0: 4, y1: -14, breath: 2.8, seed: 4 });
    const beat = {
      chandeliers: beatWindow(lt, 0.9, 5.2),
      shrine: beatWindow(lt, 5.4, 10.2),
      beamSweep: beatWindow(lt, 10.5, 19.5),
    };
    drawBackdrop(IMG.umayyad_in, { ...cam, liveKey: 'umayyad_in', t, beat });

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
    drawForegroundParallax('umayyad_in', t, cam, beat);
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
  // SHOT 5 (80–108 s): Al-Azm Palace Courtyard — Fountain Perch, Ablaq Glint & Orange Shake!
  // =========================================================================
  function shot05_azm_courtyard(t, lt, dur) {
    const orangeDropT = 22.0;
    const cam = computeShotCam(t, lt, dur, {
      z0: 1.03, z1: 1.09, x0: 20, x1: -30, y0: 0, y1: -14, breath: 4.0, seed: 5,
      impulses: [{ at: orangeDropT + 0.42, amp: 10, freq: 48, zoom: 0.015 }],
    });
    const beat = {
      ablaq: beatWindow(lt, 0.9, 5.7),
      coolMist: beatWindow(lt, 12.2, 21.8),
      treeShake: beatWindow(lt, orangeDropT - 0.85, orangeDropT + 0.65, 0.25),
      leafBurstAge: lt - (orangeDropT - 0.15),
    };
    drawBackdrop(IMG.azm_court, { ...cam, liveKey: 'azm_court', t, beat });

    const m = plateMetrics(IMG.azm_court, cam);
    const anchors = {};
    const orangeLanded = lt >= orangeDropT + 0.45;

    // Zelie perches solidly right on the turquoise octagonal fountain's flat white marble rim!
    const zelieX = m.x(0.232);
    const zelieY = m.y(0.858);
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
      {
        id: 'zelie', x: zelieX, y: zelieY, s: 13.8,
        opts: {
          t, bounce: activeLine(t, 'zelie') ? 1.0 : 0.65, sway: 0.45,
          jump: activeLine(t, 'zelie') ? Math.abs(Math.sin(t * 8.5)) * 0.75 : (beat.coolMist > 0.1 ? Math.abs(Math.sin(t * 6)) * 0.4 : 0),
          giggle: lt > 12.5 ? 1 : 0.45,
          eyes: activeLine(t, 'zelie') ? 'sparkle' : 'happy',
          lookX: -0.25,
          emote: lt > 17.3 && lt < 22.4 ? 'music' : undefined,
          emoteK: 1,
        },
      },
    ];

    // Playful water splash arc leaping beside Zelie on the fountain rim during the cooling breeze beat!
    if (beat.coolMist > 0.05) {
      items.push({
        y: zelieY + 8,
        custom: () => {
          X.save();
          for (let i = 0; i < 6; i++) {
            const u = frac(t * 1.45 + i * 0.17);
            const sx = lerp(m.x(0.18), zelieX - 18, u);
            const sy = lerp(m.y(0.80), zelieY - 38, u) - Math.sin(u * Math.PI) * 52;
            X.fillStyle = `rgba(232, 253, 252, ${(Math.sin(u * Math.PI) * 0.85 * beat.coolMist).toFixed(3)})`;
            X.beginPath(); X.arc(sx, sy, 3.2, 0, TAU); X.fill();
          }
          X.restore();
        },
      });
    }

    const crew = [
      ['bertie', 675, 982],
      ['crumble', 815, 992],
      ['eve', 960, 985],
      ['kringle', 1110, 990],
      ['layalina', 1275, 992],
      ['zaatar', 1445, 986],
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
          sugar: id === 'layalina' ? 0.7 : 0,
          steam: id === 'zaatar' ? 0.8 : 0,
          drive: isMashi && orangeLanded ? 0.85 : 0,
          eyes: isMashi && lt >= orangeDropT + 0.42 && lt < orangeDropT + 1.1 ? 'wide' : (speaking ? 'sparkle' : 'happy'),
          emote: isMashi && orangeLanded ? 'spark' : undefined,
          emoteK: 1,
        },
      });
    }

    // Bitter orange detaching from the shaking painted naranj canopy onto Mashi's roof rack!
    if (lt >= orangeDropT) {
      items.push({
        y: 1005,
        custom: () => {
          const dropK = easeIn(seg(lt, orangeDropT, orangeDropT + 0.45));
          const bounceH = orangeLanded ? Math.abs(Math.sin((lt - orangeDropT - 0.45) * 10)) * Math.exp(-(lt - orangeDropT - 0.45) * 4.5) * 28 : 0;
          const targetY = 992 - 14.8 * 10.2;
          const oy = lerp(m.y(0.445), targetY, dropK) - bounceH;
          drawBitterOrange(1608, oy, 1.45);
        },
      });
    }

    X.save(); X.translate(cam.shakeX, cam.shakeY);
    renderStage(items, anchors);
    X.restore();
    drawForegroundParallax('azm_court', t, cam, beat);
    storybookFinish(t, { beamStrength: 0.85 });

    if (lt >= orangeDropT + 0.42 && lt < orangeDropT + 1.5) {
      storyBurst('PLOP!', 1605, 740, 38, '#D96B1E', lt - (orangeDropT + 0.42), 0.08);
    }

    storyLocationBanner('Al-Azm Palace · قصر العظم', 'Built 1749 · Ablaq Masonry, Fountains & Bitter-Orange Gardens', seg(lt, 0.3, 1.0) * (1 - seg(lt, 4.8, 5.6)));

    showBubbles(t, anchors, {
      danny: { dx: 185, dy: -165, maxW: 520 },
      zaatar: { dx: -175, dy: -265, maxW: 530 },
      layalina: { dx: -145, dy: -265, maxW: 540 },
      zelie: { dx: 135, dy: -235, maxW: 500 },
      mashi: { dx: -210, dy: -275, maxW: 500 },
    });
  }

  // =========================================================================
  // SHOT 6 (108–128.5 s): Inside Al-Azm Palace Qa'a — Behind the Fountain & On the Crimson Diwan!
  // =========================================================================
  function shot06_azm_qaa(t, lt, dur) {
    // Zoom >= 1.06 cleanly keeps the painted plate full-bleed edge-to-edge
    const cam = computeShotCam(t, lt, dur, { z0: 1.06, z1: 1.12, x0: -12, x1: 12, y0: 10, y1: -12, breath: 3.0, seed: 6 });
    const beat = {
      ceiling: beatWindow(lt, 0.9, 5.4),
      fountain: beatWindow(lt, 5.6, 10.5),
      cushions: beatWindow(lt, 10.6, 14.6),
    };
    drawBackdrop(IMG.azm_qaa, { ...cam, liveKey: 'azm_qaa', t, beat });

    const m = plateMetrics(IMG.azm_qaa, cam);
    const anchors = {};

    // Midground 2.5D characters interacting directly with the painted room!
    // 1. Eve stands BEHIND the central indoor marble fountain (occluded cleanly by its front marble rim & water!)
    const eveX = m.x(0.436), eveY = m.y(0.614);
    // 2. Kringle sits & bounces right ON the painted left crimson diwan cushions!
    const kringleX = m.x(0.118), kringleY = m.y(0.648);
    const kringleTalk = !!activeLine(t, 'kringle');
    const eveTalk = !!activeLine(t, 'eve');

    const items = [
      // Eve admiring the indoor marble fountain from right behind its turquoise basin!
      {
        id: 'eve', x: eveX, y: eveY, s: 11.8,
        opts: {
          t, light: 'interior', bounce: eveTalk ? 0.95 : 0.45, sway: 0.28,
          jump: eveTalk ? Math.abs(Math.sin(t * 7.5)) * 0.7 : 0,
          eyes: eveTalk ? 'sparkle' : 'open', lookX: 0.45,
          emote: lt > 5.5 && lt < 10.5 ? 'spark' : undefined, emoteK: 1,
        },
      },
      // True 2.5D Depth Occluder: re-paint the carved marble front walls + turquoise water of the fasqiya IN FRONT of Eve!
      {
        y: m.y(0.665),
        custom: () => drawPlatePatch(IMG.azm_qaa, cam, [
          [0.372, 0.592], [0.422, 0.578], [0.578, 0.578], [0.628, 0.592],
          [0.626, 0.698], [0.578, 0.748], [0.422, 0.748], [0.374, 0.698],
        ], (dw, dh) => {
          warpImgWaveH(IMG.azm_qaa, dw, dh, 0.395, 0.568, 0.605, 0.650, t, {
            strips: 16, amp: 2.8 + beat.fountain * 1.8, freq: 9.0, speed: 3.1 + beat.fountain * 1.2, anchor: 'water', padU: 0.005,
            ellipseClip: [0.500, 0.610, 0.098, 0.036],
          });
          drawAnimatedFountain(-dw / 2 + 0.500 * dw, -dh / 2 + 0.612 * dh, dw * 0.088, dh * 0.030, dh * (0.044 + beat.fountain * 0.022), t, {
            spoutY: -dh / 2 + 0.542 * dh, jetW: 4.0 + beat.fountain * 1.4, droplets: beat.fountain > 0.1 ? 18 : 10, arcs: 4, arcSpread: 0.32 + beat.fountain * 0.08,
            bowlSpill: { bowlY: -dh / 2 + 0.565 * dh, bowlRx: dw * 0.028 },
          });
        }),
      },
      // Kringle bouncing cozily right ON the painted crimson diwan cushions!
      {
        y: kringleY - 1,
        custom: () => {
          // Soft cushion-dimple shadow underneath Kringle as he bounces on the crimson velvet!
          const squish = kringleTalk ? 0.55 + 0.45 * Math.abs(Math.cos(t * 7.2)) : 0.65;
          X.save();
          X.fillStyle = `rgba(48, 12, 24, ${(0.36 * squish).toFixed(3)})`;
          X.beginPath(); X.ellipse(kringleX, kringleY + 4, 48 * squish, 11, 0, 0, TAU); X.fill();
          X.restore();
        },
      },
      {
        id: 'kringle', x: kringleX, y: kringleY, s: 12.2,
        opts: {
          t, light: 'interior', noShadow: true,
          bounce: kringleTalk ? 1.0 : 0.5, sway: 0.32,
          jump: kringleTalk ? Math.abs(Math.sin(t * 7.2)) * 1.05 : Math.abs(Math.sin(t * 3.2)) * 0.25,
          sq: kringleTalk ? Math.max(0, -Math.sin(t * 7.2)) * 0.14 : 0,
          eyes: kringleTalk ? 'happy' : 'open', lookX: 0.4,
          emote: lt > 10.5 && lt < 14.6 ? 'heart' : undefined, emoteK: 1,
        },
      },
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
      ['bertie', 560, 992],
      ['zelie', 715, 996],
      ['crumble', 875, 992],
      ['layalina', 1040, 988],
      ['zaatar', 1205, 994],
      ['mashi', 1375, 988],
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
          eyes: speaking ? 'sparkle' : 'open',
        },
      });
    }

    renderStage(items, anchors);
    drawForegroundParallax('azm_qaa', t, cam, beat);
    storybookFinish(t, { beamStrength: 0.70, vignette: 0.28 });
    storyLocationBanner("Al-Azm Palace · Qa'a Reception Hall", 'Hand-Painted Ajami Woodwork & Indoor Marble Fountain', seg(lt, 0.3, 1.0) * (1 - seg(lt, 4.4, 5.2)));

    showBubbles(t, anchors, {
      jenna: { dx: 215, dy: -165, maxW: 520 },
      eve: { dx: 130, dy: -215, maxW: 500 },
      kringle: { dx: 205, dy: -175, maxW: 480 },
      zaatar: { dx: -110, dy: -265, maxW: 530 },
    });
  }

  // =========================================================================
  // SHOT 7 (128.5–161.5 s): Souq al-Hamidiyah — Starry Roof, Silks, Fragrant Spices & Roman Columns!
  // =========================================================================
  function shot07_souq_afternoon(t, lt, dur) {
    const cam = computeShotCam(t, lt, dur, { z0: 1.02, z1: 1.09, x0: -14, x1: 14, y0: 6, y1: -14, breath: 3.8, seed: 7 });
    const beat = {
      stars: beatWindow(lt, 0.9, 5.8),
      silk: beatWindow(lt, 11.5, 16.9),
      spice: beatWindow(lt, 17.0, 23.0),
      temple: beatWindow(lt, 22.9, 32.3),
    };
    drawBackdrop(IMG.souq_day, { ...cam, liveKey: 'souq_day', t, beat });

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
    // Subtle foreground depth spice-sack corners wrapping cleanly around extreme bottom-left & bottom-right edges
    drawPlatePatch(IMG.souq_day, cam, [[0.0, 0.76], [0.092, 0.79], [0.088, 1.0], [0.0, 1.0]]);
    drawPlatePatch(IMG.souq_day, cam, [[0.908, 0.79], [1.0, 0.76], [1.0, 1.0], [0.912, 1.0]]);
    drawForegroundParallax('souq_day', t, cam, beat);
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
  // SHOT 8 (161.5–184.5 s): Bakdash Booza — Live Pounding Stall & Stretchy Pistachio Party!
  // =========================================================================
  function shot08_bakdash_booza(t, lt, dur) {
    const cam = computeShotCam(t, lt, dur, {
      z0: 1.13, z1: 1.20, x0: 24, x1: -14, y0: -24, y1: -38, breath: 3.6, seed: 8,
      impulses: [
        { at: 4.4, amp: 9, freq: 46, zoom: 0.015 },
        { at: 4.85, amp: 8, freq: 46, zoom: 0.013 },
      ],
    });
    const thump = Math.max(kick(lt, 4.4, 8), kick(lt, 4.85, 8));
    const hitAge = lt >= 4.85 ? lt - 4.85 : (lt >= 4.4 ? lt - 4.4 : 99);
    const beat = { bakdash: true, thump, hitAge };
    drawBackdrop(IMG.souq_day, { ...cam, liveKey: 'souq_day', t, beat });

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
    drawForegroundParallax('souq_day', t, cam, beat);
    storybookFinish(t, { beamStrength: 0.85 });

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
  // SHOT 9 (184.5–208.0 s): Evening Lantern Glow — Orbiting Fireflies & Celebratory Lanterns!
  // =========================================================================
  function shot09_evening_finale(t, lt, dur) {
    const cam = computeShotCam(t, lt, dur, { z0: 1.03, z1: 1.09, x0: -12, x1: 12, y0: 4, y1: -14, breath: 3.4, seed: 9 });
    const partyBounce = lt >= 19.2;
    const beat = {
      moonTemple: beatWindow(lt, 0.9, 7.2),
      party: easeOut(seg(lt, 19.0, 20.0)),
    };
    drawBackdrop(IMG.souq_eve, { ...cam, liveKey: 'souq_eve', t, beat });

    const anchors = {};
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
        custom: () => {
          drawSketchbook(442, 748, 1.28, -0.05 + wob(t, 1.6) * 0.04, true);
          drawOrbitFireflies(442, 748, t, beatWindow(lt, 7.3, 23.5, 0.7));
        },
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
    drawPlatePatch(IMG.souq_eve, cam, [[0.0, 0.76], [0.092, 0.79], [0.088, 1.0], [0.0, 1.0]]);
    drawPlatePatch(IMG.souq_eve, cam, [[0.908, 0.79], [1.0, 0.76], [1.0, 1.0], [0.912, 1.0]]);
    drawForegroundParallax('souq_eve', t, cam, beat);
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
  // SHOT 10 (208–214 s): Closing Card, Group Wave & Storybook Iris-Out
  // =========================================================================
  function shot10_closing(t, lt, dur) {
    const cam = computeShotCam(t, lt, dur, { z0: 1.08, z1: 1.04, x0: 8, x1: -6, y0: -12, y1: -10, breath: 2.8, seed: 10 });
    const beat = { party: 1 };
    drawBackdrop(IMG.souq_eve, { ...cam, liveKey: 'souq_eve', t, beat });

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
    drawPlatePatch(IMG.souq_eve, cam, [[0.0, 0.76], [0.092, 0.79], [0.088, 1.0], [0.0, 1.0]]);
    drawPlatePatch(IMG.souq_eve, cam, [[0.908, 0.79], [1.0, 0.76], [1.0, 1.0], [0.912, 1.0]]);
    drawForegroundParallax('souq_eve', t, cam, beat);
    storybookFinish(t, { evening: true, beamStrength: 0.88, vignette: 0.34 });

    storyTitleCard(seg(lt, 0.2, 0.9), 'Palm Pals Adventures in Syria', 'شكراً دمشق', { subSize: 40, subFont: '"Geeza Pro", "SF Arabic", Georgia, serif', subWeight: '700' });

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
