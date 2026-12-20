// scenes/palm_pals/scene79_palm_pals_visiting_syria/scene.js
// "Palm Pals Visiting Syria (Storybook Edition)" — 46-second Hybrid Storybook Animation.
// Adapts the opening 7 hand-drawn comic panels: Eve Earth, Bertie Red Bus, Zelie Pink Lemonade,
// Kringle Cookie (pushing a stacked luggage cart), and Crumble Cookie (carrying two bags)
// arrive at Damascus International Airport, exit into the Syrian sunshine, hit a hilarious
// hotel mix-up, and head down an Old Damascus lane toward Great-Grandpa & Great-Grandma's house.
(() => {
  const BASE = `${ASSETS.scene.scene79_palm_pals_visiting_syria?.dir || 'scenes/palm_pals/scene79_palm_pals_visiting_syria'}/art`;
  const INK = '#4A2A3B';
  const OCHRE = '#D49A42';
  const TERRACOTTA = '#B94A3C';
  const DAMASCUS_TEAL = '#235E5B';
  const easeInOut = u => { const k = clamp(u); return k * k * (3 - 2 * k); };
  const lines = ASSETS.scene.scene79_palm_pals_visiting_syria.dialogue;

  function makeRng(seed = 792026) {
    let s = seed >>> 0;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  // ---------- Painted Background Preloader (awaited by engine/timeline.js requireScene) ----------
  const IMG = {};
  const MANIFEST = {
    airport: `${BASE}/bg_damascus_airport.jpg`,
    exit: `${BASE}/bg_airport_exit.jpg`,
    lane: `${BASE}/bg_damascus_lane.jpg`,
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

  // ---------- Dialogue Timing & Syllable Lip-Sync ----------
  function lineDur(l) {
    return l.text.replace(/\*/g, '').length / (l.cps ?? 19) + (l.hold ?? 1.2);
  }
  function activeLine(t, who) {
    return lines.find(l => {
      if (l.speaker !== who || l.kind === 'think' || l.silent) return false;
      const len = l.text.replace(/\*/g, '').length;
      return t >= l.at + 0.14 && t <= l.at + 0.22 + len / (l.cps ?? 19);
    });
  }
  function visibleLines(t) {
    return lines.filter(l => t >= l.at && t <= l.at + lineDur(l));
  }
  function mouthFor(t, who, rest = 'smile', override = null) {
    if (override) return override;
    const hit = activeLine(t, who);
    if (!hit) return rest;
    const shapes = hit.kind === 'shout'
      ? ['O', 'laugh', 'O', 'open']
      : ['grin', 'open', 'o', 'O', 'smile'];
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
    const rnd = makeRng(79421);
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
    const rnd = makeRng(7992);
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

  function storyTitleCard(k, title = 'Palm Pals Visiting Syria', subtitle = 'Storybook Edition · Arriving in Damascus') {
    if (k < 0.02) return;
    X.save();
    const sc = 0.86 + 0.14 * backOut(clamp(k));
    X.translate(W * 0.5, 200);
    X.scale(sc, sc);
    X.globalAlpha = clamp(k);
    const w = 960, h = 188;
    rrect(-w / 2 + 8, -h / 2 + 10, w, h, 28, { fill: 'rgba(48, 24, 38, 0.28)' });
    sketchCard(-w / 2, -h / 2, w, h, 28, { fill: 'rgba(255, 249, 238, 0.96)', stroke: DAMASCUS_TEAL, lwPx: 5.5 });
    rrect(-w / 2 + 13, -h / 2 + 13, w - 26, h - 26, 20, { fill: null, stroke: '#D8A64B', lwPx: 2.4 });
    drawStarFlair(-w / 2 + 58, -14, 22, '#F0C55A');
    drawStarFlair(w / 2 - 58, -14, 22, '#F0C55A');
    label(title, 0, -24, 56, DAMASCUS_TEAL, '#FFFDF8', 7);
    label(subtitle, 0, 40, 26, TERRACOTTA, null, 0, 'center', 'Georgia, "Palatino Linotype", serif', 'italic 700');
    X.restore();
  }

  function storyRibbon(title, subtitle, k, yPos = 104) {
    if (k < 0.02) return;
    X.save();
    X.font = '700 32px Georgia, "Palatino Linotype", serif';
    const w1 = X.measureText(title).width;
    X.font = 'italic 600 22px Georgia, "Palatino Linotype", serif';
    const w2 = subtitle ? X.measureText(subtitle).width : 0;
    const tw = Math.max(w1, w2) + 116;
    const th = subtitle ? 92 : 62;
    const sc = 0.88 + 0.12 * backOut(clamp(k));
    X.translate(W * 0.5, yPos);
    X.scale(sc, sc);
    X.globalAlpha = clamp(k);
    rrect(-tw / 2 + 5, -th / 2 + 7, tw, th, 22, { fill: 'rgba(52, 26, 40, 0.24)' });
    sketchCard(-tw / 2, -th / 2, tw, th, 22, { fill: 'rgba(254, 248, 236, 0.95)', stroke: '#B8843F', lwPx: 3.6 });
    drawStarFlair(-tw / 2 + 30, 0, 12, '#E6B753');
    drawStarFlair(tw / 2 - 30, 0, 12, '#E6B753');
    label(title, 0, subtitle ? -15 : 1, 32, DAMASCUS_TEAL);
    if (subtitle) label(subtitle, 0, 21, 22, TERRACOTTA, null, 0, 'center', 'Georgia, "Palatino Linotype", serif', 'italic 600');
    X.restore();
  }

  function storyBurst(txt, x, y, size, fillCol, age, rot = -0.08) {
    if (age < 0 || age > 1.35) return;
    const pop = backOut(clamp(age / 0.16)) * (1 - easeIn(seg(age, 0.95, 1.35)));
    if (pop < 0.02) return;
    X.save();
    X.translate(x, y);
    X.rotate(rot);
    X.scale(pop, pop);
    const rad = Math.max(size * 2.45, txt.length * size * 0.48);
    shape(starPts(0, 0, rad, 0.76, 12), { fill: '#FDF3D7', stroke: INK, lwPx: 3.4, closed: true });
    label(txt, 0, 2, size, fillCol, '#FFFBF2', 7, 'center', 'Georgia, serif', '900');
    X.restore();
  }

  // ---------- Painted Background Renderer (Ken Burns Pan & Zoom) ----------
  function drawBackdrop(img, opts = {}) {
    if (!img) {
      X.fillStyle = '#8C6278';
      X.fillRect(0, 0, W, H);
      return;
    }
    const zoom = opts.zoom ?? 1.03;
    const panX = opts.panX ?? 0;
    const panY = opts.panY ?? 0;
    const baseScale = Math.max(W / img.width, H / img.height);
    const dw = img.width * baseScale * zoom;
    const dh = img.height * baseScale * zoom;

    X.save();
    X.translate(W / 2 + panX, H / 2 + panY);
    X.drawImage(img, -dw / 2, -dh / 2, dw, dh);
    X.restore();

    if (opts.tint) {
      X.save();
      X.fillStyle = opts.tint;
      X.fillRect(0, 0, W, H);
      X.restore();
    }
  }

  // ---------- Atmospheric Light Shafts, Dust Motes & Cold-Press Paper Grain ----------
  function storybookFinish(t, opts = {}) {
    const strength = opts.beamStrength ?? 0.78;
    if (strength > 0) {
      X.save();
      const g = X.createLinearGradient(W, 0, W * 0.22, H);
      g.addColorStop(0, `rgba(255, 245, 220, ${0.18 * strength})`);
      g.addColorStop(0.55, `rgba(255, 236, 200, ${0.06 * strength})`);
      g.addColorStop(1, 'rgba(255, 236, 200, 0)');
      X.fillStyle = g;
      X.beginPath();
      X.moveTo(W * 0.68, 0); X.lineTo(W, 0); X.lineTo(W, H * 0.65);
      X.lineTo(W * 0.20, H); X.lineTo(W * 0.06, H); X.closePath();
      X.fill();

      for (let i = 0; i < 22; i++) {
        const mx = ((i * 197.3 + t * (9 + (i % 5) * 3.2)) % (W + 80)) - 40;
        const my = ((i * 113.7 + Math.sin(t * 0.9 + i * 1.4) * 26 + t * 4.2) % (H + 60)) - 30;
        const pulse = 0.24 + 0.40 * (0.5 + 0.5 * Math.sin(t * 2.1 + i * 2.3));
        X.fillStyle = `rgba(255, 247, 226, ${pulse * strength})`;
        X.beginPath();
        X.arc(mx, my, 1.5 + (i % 4) * 0.95, 0, Math.PI * 2);
        X.fill();
      }
      X.restore();
    }

    // Unified cold-press watercolor paper grain
    X.save();
    X.globalAlpha = opts.grainAlpha ?? 0.45;
    X.drawImage(getPaperGrainCanvas(), 0, 0, W, H);
    X.restore();

    // Soft dusty-plum storybook edge vignette
    X.save();
    const vg = X.createRadialGradient(W / 2, H / 2, H * 0.44, W / 2, H / 2, W * 0.68);
    vg.addColorStop(0, 'rgba(54, 28, 42, 0)');
    vg.addColorStop(1, `rgba(54, 28, 42, ${opts.vignette ?? 0.22})`);
    X.fillStyle = vg;
    X.fillRect(0, 0, W, H);
    X.restore();
  }

  // ---------- Comic Motion Effects (Speed Lines & Skid Dust Cloud) ----------
  function drawSpeedLines(x, y, s, k = 1, t = 0) {
    if (k < 0.02) return;
    X.save();
    X.globalAlpha = 0.72 * clamp(k);
    X.lineCap = 'round';
    const rows = [
      [-5.6, -6.2, 7.2, 4.2],
      [-6.8, -4.4, 9.6, 5.0],
      [-5.8, -2.5, 6.8, 3.8],
      [-7.2, -1.2, 8.2, 3.2],
    ];
    for (let i = 0; i < rows.length; i++) {
      const [ox, oy, len, lw] = rows[i];
      const wobble = Math.sin(t * 24 + i * 2.1) * 0.6;
      const sx = x + (ox + wobble) * s;
      const sy = y + oy * s;
      X.strokeStyle = i % 2 === 0 ? '#FFFBF0' : INK;
      X.lineWidth = lw;
      X.beginPath();
      X.moveTo(sx, sy);
      X.lineTo(sx - len * s, sy);
      X.stroke();
    }
    X.restore();
  }

  function drawSkidDust(x, y, s, age) {
    if (age < 0 || age > 1.8) return;
    const p = clamp(age / 1.4);
    const alpha = clamp(easeOut(age / 0.14) * (1 - easeIn(seg(age, 0.85, 1.75))));
    if (alpha < 0.02) return;
    X.save();
    X.globalAlpha = alpha * 0.85;
    const puffs = [
      [1.8, -0.8, 1.35],
      [3.1, -1.7, 1.75],
      [4.5, -1.0, 1.15],
      [2.4, -2.6, 1.1],
      [0.8, -0.5, 0.95],
    ];
    for (let i = 0; i < puffs.length; i++) {
      const [dx, dy, r] = puffs[i];
      const px = x + (dx + p * (1.8 + i * 0.5)) * s;
      const py = y + (dy - p * (0.9 + (i % 3) * 0.45)) * s;
      const rad = r * s * (0.72 + 0.55 * p);
      circle(px, py, rad, { fill: '#F8EFE0', stroke: 'rgba(74,42,59,0.45)', lwPx: 2.2 });
    }
    X.restore();
  }

  // ---------- Painterly Comic Props (Eve's Backpack, Kringle's Luggage Cart, Crumble's Two Bags) ----------
  // Eve Earth's cute round travel backpack/sling (seen behind Eve in Panels 2–5 of the hand-drawn comic!)
  function drawEveBackpack(x, y, s, opts = {}) {
    const side = opts.side ?? -1; // -1 = left/back when running right; +1 = right/back when facing left
    const jump = opts.jump ?? 0;
    const rot = opts.rot ?? 0;
    const bob = Math.sin((opts.t ?? 0) * 6 + 0.5) * (opts.bounce ?? 0.3) * 0.16;

    X.save();
    X.translate(x, y - jump * s);
    X.rotate(rot);
    X.scale(side < 0 ? 1 : -1, 1);

    // Strap loop curving to Eve's shoulder
    X.strokeStyle = '#9E5438';
    X.lineWidth = Math.max(3, s * 0.34);
    X.lineCap = 'round';
    X.beginPath();
    X.moveTo(-2.2 * s, (-6.2 + bob) * s);
    X.quadraticCurveTo(-5.0 * s, (-5.8 + bob) * s, -4.6 * s, (-3.6 + bob) * s);
    X.quadraticCurveTo(-4.4 * s, (-1.8 + bob) * s, -2.0 * s, (-1.9 + bob) * s);
    X.stroke();

    // Main plump storybook backpack pouch
    const bx = -4.2 * s, by = (-3.7 + bob) * s;
    X.save();
    X.translate(bx, by);
    X.rotate(-0.18);
    // Warm gouache shadow + body
    const bg = X.createLinearGradient(1.4 * s, -2.2 * s, -1.8 * s, 2.2 * s);
    bg.addColorStop(0, '#F0B66A');
    bg.addColorStop(0.55, '#DF8B4C');
    bg.addColorStop(1, '#B86238');
    ellipse(0, 0, 1.85 * s, 2.25 * s, { fill: bg, stroke: INK, lwPx: Math.max(2.2, s * 0.16) });
    // Top flap
    shape([
      [-1.55 * s, -0.6 * s], [-1.35 * s, -2.0 * s], [0, -2.25 * s],
      [1.35 * s, -1.9 * s], [1.55 * s, -0.5 * s], [0, 0.05 * s],
    ], { fill: '#F7D794', stroke: INK, lwPx: Math.max(2.0, s * 0.13), smooth: 0.45 });
    // Brass buckle clasp
    rrect(-0.34 * s, -0.25 * s, 0.68 * s, 0.68 * s, 0.16 * s, { fill: '#F5CB5C', stroke: INK, lwPx: Math.max(1.6, s * 0.1) });
    // Soft pencil highlight dot
    ellipse(-0.65 * s, -1.15 * s, 0.38 * s, 0.22 * s, { fill: 'rgba(255,250,238,0.55)', stroke: null, rot: -0.35 });
    X.restore();
    X.restore();
  }

  // Kringle Cookie's wheeled luggage trolley stacked with 4 colorful suitcases (Panels 3–4!)
  function drawLuggageCart(x, y, s, t = 0, rollPhase = 0, parking = null) {
    const motion = parking ? Math.sin(Math.PI * parking.park) : 1;
    const wobY = Math.abs(Math.sin(t * 7.5)) * 0.14 * s * motion;
    const tilt = Math.sin(t * 6.5) * 0.025;

    // Soft contact shadow
    X.save();
    const sg = X.createRadialGradient(x + 1.8 * s, y + 3, 2, x + 1.8 * s, y + 3, 5.2 * s);
    sg.addColorStop(0, 'rgba(46, 22, 36, 0.32)');
    sg.addColorStop(0.65, 'rgba(46, 22, 36, 0.12)');
    sg.addColorStop(1, 'rgba(46, 22, 36, 0)');
    X.fillStyle = sg;
    X.beginPath();
    X.ellipse(x + 1.8 * s, y + 3, 5.2 * s, Math.max(8, 0.9 * s), 0, 0, Math.PI * 2);
    X.fill();
    X.restore();

    X.save();
    X.translate(x, y);

    // Trolley flat bed & push bar (handle on left side where Kringle pushes!)
    const lw = Math.max(2.2, s * 0.16);
    // Wheels (spin with rollPhase)
    for (const wx of [-1.2 * s, 4.6 * s]) {
      circle(wx, -0.78 * s, 0.78 * s, { fill: '#3E2E3A', stroke: INK, lwPx: lw * 0.9 });
      circle(wx, -0.78 * s, 0.34 * s, { fill: '#D9C8B8', stroke: INK, lwPx: lw * 0.55 });
      const ang = rollPhase;
      line([
        [wx + Math.cos(ang) * 0.55 * s, -0.78 * s + Math.sin(ang) * 0.55 * s],
        [wx - Math.cos(ang) * 0.55 * s, -0.78 * s - Math.sin(ang) * 0.55 * s],
      ], { stroke: '#6E5B66', lwPx: lw * 0.5 });
    }

    // Brass-wood flatbed
    rrect(-2.0 * s, -1.75 * s - wobY * 0.4, 7.6 * s, 0.85 * s, 0.25 * s, { fill: '#D2A154', stroke: INK, lwPx: lw });
    const handleY = parking ? -4.8 : -7.2;
    // Upright push-bar on left
    line([
      [-1.7 * s, -1.7 * s - wobY * 0.4],
      [-2.1 * s, handleY * s - wobY * 0.5],
      [-3.1 * s, handleY * s - wobY * 0.5],
    ], { stroke: '#B88940', lwPx: Math.max(3.6, s * 0.28) });
    line([
      [-1.7 * s, -1.7 * s - wobY * 0.4],
      [-2.1 * s, handleY * s - wobY * 0.5],
      [-3.1 * s, handleY * s - wobY * 0.5],
    ], { stroke: INK, lwPx: lw * 0.55 });
    // Front curved bumper on right
    line([
      [5.3 * s, -1.7 * s - wobY * 0.4],
      [5.6 * s, -5.2 * s - wobY * 0.4],
    ], { stroke: '#B88940', lwPx: Math.max(3.0, s * 0.22) });

    // Set the stack down toward the camera before rolling the empty cart away.
    if (parking) {
      const u = parking.unload;
      X.translate(lerp(0, parking.dropX - x, u), 100 * u - 55 * Math.sin(Math.PI * u));
    }
    // Stack of 4 storybook suitcases wobbling slightly!
    const cases = [
      { cx: 1.8, cy: -2.85, w: 6.1, h: 2.15, col: '#489396', trim: '#EBF7F5', rot: tilt * 0.5 },
      { cx: 1.9, cy: -4.95, w: 5.3, h: 1.95, col: '#E47E9E', trim: '#FFF0F5', rot: -0.04 + tilt * 0.9 },
      { cx: 1.6, cy: -6.85, w: 4.4, h: 1.78, col: '#F1C664', trim: '#FFF8E2', rot: 0.05 + tilt * 1.3 },
      { cx: 1.9, cy: -8.50, w: 3.3, h: 1.50, col: '#9B82C4', trim: '#F4EEFA', rot: -0.06 + tilt * 1.8 },
    ];
    const carried = 1 - (parking?.unload ?? 0);
    for (const c of cases) {
      X.save();
      X.translate(c.cx * s, c.cy * s - wobY * carried);
      X.rotate(c.rot * carried);
      const cw = c.w * s, ch = c.h * s;
      // Handle on top of topmost bag
      if (c.w < 3.6) {
        rrect(-0.55 * s, -ch / 2 - 0.52 * s, 1.1 * s, 0.58 * s, 0.2 * s, { fill: null, stroke: INK, lwPx: lw * 0.85 });
      }
      rrect(-cw / 2, -ch / 2, cw, ch, 0.34 * s, { fill: c.col, stroke: INK, lwPx: lw });
      // Luggage straps
      line([[-cw * 0.26, -ch / 2 + 2], [-cw * 0.26, ch / 2 - 2]], { stroke: c.trim, lwPx: Math.max(2.2, s * 0.16) });
      line([[cw * 0.26, -ch / 2 + 2], [cw * 0.26, ch / 2 - 2]], { stroke: c.trim, lwPx: Math.max(2.2, s * 0.16) });
      // Brass latch
      rrect(-0.32 * s, -0.22 * s, 0.64 * s, 0.44 * s, 0.12 * s, { fill: '#F7D778', stroke: INK, lwPx: lw * 0.55 });
      X.restore();
    }

    X.restore();
  }

  // Crumble Cookie's dangling hand-carried travel bag (Panels 3–4!)
  function drawTravelBag(x, y, s, col = '#E4849E', trim = '#FFF2F6', swing = 0) {
    X.save();
    X.translate(x, y);
    X.rotate(swing);
    const lw = Math.max(2.0, s * 0.15);
    // Handle loop held by Crumble's hand at (0, 0)
    X.strokeStyle = INK;
    X.lineWidth = lw;
    X.beginPath();
    X.arc(0, 0.45 * s, 0.65 * s, Math.PI, 0);
    X.stroke();
    // Hanging vertical tote / travel case body
    rrect(-1.15 * s, 0.55 * s, 2.3 * s, 3.1 * s, 0.42 * s, { fill: col, stroke: INK, lwPx: lw });
    // Vertical cream stripe & tag
    line([[0, 0.72 * s], [0, 3.45 * s]], { stroke: trim, lwPx: Math.max(2.0, s * 0.15) });
    rrect(-0.42 * s, 1.55 * s, 0.84 * s, 0.55 * s, 0.12 * s, { fill: '#F7D47A', stroke: INK, lwPx: lw * 0.6 });
    X.restore();
  }

  // ---------- Painterly Gouache Character Wrapper (`source-atop` shader) ----------
  function drawStoryChar(id, x, y, s, opts = {}) {
    const t = opts.t ?? 0;
    const jump = opts.jump ?? 0;

    // Optional Eve backpack drawn BEHIND Eve's silhouette
    if (id === 'eve' && opts.backpack) {
      drawEveBackpack(x, y, s, {
        side: opts.backpackSide ?? -1,
        jump,
        rot: opts.rot ?? 0,
        bounce: opts.bounce ?? 0.5,
        t,
      });
    }

    // Soft radial painterly contact shadow on the sunlit ground
    if (!opts.noShadow) {
      const shScale = clamp(1 - jump / 7, 0.38, 1.0);
      const rx = s * 4.5 * shScale;
      const ry = Math.max(9, s * 1.02 * shScale);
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
      mouth: mouthFor(t, id, opts.restMouth ?? 'smile', opts.mouth),
      noShadow: true,
      ...opts,
      emote: undefined,
    };

    const outer = X;
    let rawA = null;
    X = pc;
    try {
      rawA = palmPals(cx, cy, s, { ...rigOpts, pal: id });
    } finally {
      X = outer;
    }

    // Apply gouache colored-pencil hatch tooth + warm golden-morning directional wash
    pc.save();
    pc.globalCompositeOperation = 'source-atop';
    pc.globalAlpha = 0.74;
    pc.fillStyle = CACHE.charHatch;
    pc.fillRect(0, 0, cv.width, cv.height);

    pc.globalAlpha = 1.0;
    const hSpan = s * 11;
    const wSpan = s * 5.5;
    const lg = pc.createLinearGradient(cx + wSpan, cy - hSpan, cx - wSpan, cy + s * 1.5);
    lg.addColorStop(0, 'rgba(255, 246, 222, 0.26)');
    lg.addColorStop(0.52, 'rgba(255, 238, 210, 0.02)');
    lg.addColorStop(1, 'rgba(78, 40, 58, 0.20)');
    pc.fillStyle = lg;
    pc.fillRect(0, 0, cv.width, cv.height);
    pc.restore();

    // Composite onto main canvas with soft storybook drop shadow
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

    // Keep each suitcase attached to its animated mitten.
    if (opts.bags) {
      const [left, right] = opts.caseColors ?? ['#E4849E', '#4F9DA0'];
      const swing = Math.sin(t * 7.2 + (opts.bagPhase ?? 0)) * (opts.bagSwing ?? 0.16);
      const lh = A.handL || [x - 4.4 * s, y - 3.6 * s];
      const rh = A.handR || [x + 4.4 * s, y - 3.6 * s];
      drawTravelBag(lh[0] - 0.4 * s, lh[1] + 0.1 * s, s * 0.92, left, '#FFF2F6', swing);
      drawTravelBag(rh[0] + 0.4 * s, rh[1] + 0.1 * s, s * 0.92, right, '#EAF7F6', -swing * 0.9);
    }

    // Draw plushie emotes in screen space right above the character's head
    if (opts.emote && (opts.emoteK ?? 1) > 0.02 && A.top && typeof plpEmote === 'function') {
      plpEmote(opts.emote, A, s, opts.emoteK ?? 1, t);
    }
    return A;
  }

  // ---------- Storybook Parchment Speech Bubbles (Standard + Jagged Comic Shout!) ----------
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

  // Hand-drawn jagged starburst cloud path for dramatic comic shout bubbles!
  function jaggedBubblePts(bw, bh, spikes = 22) {
    const rx = bw * 0.64, ry = bh * 0.70;
    const pts = [];
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i / (spikes * 2)) * Math.PI * 2;
      const isOuter = i % 2 === 0;
      const jitter = 0.95 + 0.10 * hash(i * 7.31 + 11);
      const rScale = (isOuter ? 1.13 : 0.90) * jitter;
      pts.push([Math.cos(a) * rx * rScale, Math.sin(a) * ry * rScale]);
    }
    return pts;
  }

  function drawStoryBubble(l, t, anchor, cfg = {}) {
    const age = t - l.at;
    const total = lineDur(l);
    if (age < 0 || age > total) return;
    const isShout = l.kind === 'shout';
    const fadeIn = backOut(clamp(age / (isShout ? 0.16 : 0.20)));
    const fadeOut = 1 - easeIn(seg(age, total - 0.22, total));
    const k = fadeIn * fadeOut;
    if (k < 0.02) return;

    const fontSize = cfg.size ?? (isShout ? 42 : 32);
    const maxW = cfg.maxW ?? (isShout ? 680 : 520);
    const fontBase = `${isShout ? 900 : 600} ${fontSize}px Georgia, "Palatino Linotype", serif`;
    const fontEmph = `${isShout ? 900 : 700} ${fontSize + (isShout ? 3 : 1)}px Georgia, "Palatino Linotype", serif`;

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
    const maxLineW = Math.max(...wrapped.map(r => r.w), 110);
    const padX = isShout ? 54 : 34;
    const padY = isShout ? 34 : 22;
    const bw = maxLineW + padX * 2;
    const bh = wrapped.length * lineH + padY * 2;

    const ax = anchor[0], ay = anchor[1];
    const defaultDx = ax < W * 0.5 ? 200 : -200;
    let bx = cfg.x ?? (ax + (cfg.dx ?? defaultDx));
    let by = cfg.y ?? (ay + (cfg.dy ?? -220));
    const marginX = isShout ? bw * 0.64 + 28 : bw / 2 + 28;
    const marginY = isShout ? bh * 0.68 + 26 : bh / 2 + 26;
    bx = clamp(bx, marginX, W - marginX);
    by = clamp(by, marginY, H - marginY);

    X.save();
    X.globalAlpha = clamp(k);
    const vibX = isShout && age < 1.8 ? Math.sin(t * 54) * 3.5 * (1 - age / 1.8) : 0;
    const vibY = isShout && age < 1.8 ? Math.cos(t * 47) * 2.8 * (1 - age / 1.8) : 0;
    X.translate(bx + vibX, by + vibY);
    const popSc = 0.84 + 0.16 * fadeIn;
    X.scale(popSc, popSc);

    const x0 = -bw / 2, y0 = -bh / 2, rad = 28;

    if (isShout) {
      // Jagged comic shout burst with unified spliced tail toward speaker (no border crossing the tail base)
      const basePts = jaggedBubblePts(bw, bh, 24);
      const rx = bw * 0.64, ry = bh * 0.70;
      const tipX = clamp((ax - bx) / popSc * 0.78, -rx * 0.85, rx * 0.85);
      const tipY = Math.min(ry * 1.15 + 95, Math.max(ry * 1.15 + 24, (ay - by) / popSc - 26));
      const targetAng = Math.atan2(tipY / ry, tipX / rx);
      let bestIdx = 0, bestDiff = Infinity;
      for (let i = 0; i < basePts.length; i += 2) {
        const a = (i / basePts.length) * Math.PI * 2;
        const diff = Math.abs(Math.atan2(Math.sin(a - targetAng), Math.cos(a - targetAng)));
        if (diff < bestDiff) { bestDiff = diff; bestIdx = i; }
      }
      const n = basePts.length;
      const vPrev = basePts[(bestIdx - 1 + n) % n];
      const vNext = basePts[(bestIdx + 1) % n];
      const midBase = [(vPrev[0] + vNext[0]) * 0.5, (vPrev[1] + vNext[1]) * 0.5];
      const side1 = [lerp(lerp(vPrev[0], midBase[0], 0.35), tipX, 0.42), lerp(lerp(vPrev[1], midBase[1], 0.35), tipY, 0.42)];
      const side2 = [lerp(lerp(vNext[0], midBase[0], 0.35), tipX, 0.42), lerp(lerp(vNext[1], midBase[1], 0.35), tipY, 0.42)];
      const pts = [
        ...basePts.slice(0, bestIdx),
        side1, [tipX, tipY], side2,
        ...basePts.slice(bestIdx + 1),
      ];

      // Unified drop shadow
      X.save();
      X.translate(7, 10);
      shape(pts, { fill: 'rgba(54, 24, 38, 0.24)', stroke: null, closed: true });
      X.restore();

      const bg = X.createLinearGradient(0, -bh * 0.65, 0, Math.max(bh * 0.65, tipY));
      bg.addColorStop(0, '#FFFBF0');
      bg.addColorStop(1, '#FDE7B2');
      shape(pts, { fill: bg, stroke: INK, lwPx: 4.0, closed: true });
      // Sketchy double contour pass (follows unified burst + tail)
      X.save();
      X.globalAlpha *= 0.34;
      X.scale(0.97, 0.96);
      shape(pts, { fill: null, stroke: TERRACOTTA, lwPx: 2.0, closed: true });
      X.restore();
    } else {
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
        ? Math.max(edgeY + 16, Math.min(edgeY + 54, ty - 14))
        : Math.min(edgeY - 16, Math.max(edgeY - 54, ty + 14));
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
      X.globalAlpha *= 0.36;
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
    }

    X.textBaseline = 'middle';
    X.textAlign = 'left';
    wrapped.forEach((row, idx) => {
      let rx = -row.w / 2;
      const ry = y0 + padY + lineH * (idx + 0.5);
      for (const tok of row.tokens) {
        X.font = tok.emph ? fontEmph : fontBase;
        X.fillStyle = tok.emph ? (isShout ? '#B82A2E' : '#9E384E') : '#3D2230';
        X.fillText(tok.text, rx, ry);
        rx += X.measureText(tok.text).width;
      }
    });
    X.restore();
  }

  function showBubbles(t, anchors, layout = {}) {
    for (const l of visibleLines(t)) {
      const a = anchors[l.speaker];
      if (!a?.mouth) continue;
      drawStoryBubble(l, t, a.mouth, layout[l.speaker] || {});
    }
  }

  function renderStage(items, anchors) {
    items.sort((a, b) => a.y - b.y);
    for (const it of items) {
      if (it.custom) it.custom();
      else anchors[it.id] = drawStoryChar(it.id, it.x, it.y, it.s, it.opts);
    }
  }

  // =========================================================================
  // SHOT 1 (0–9.0 s): Touchdown in Damascus Airport! (Panels 1 & 2)
  // =========================================================================
  function shot01_airport_arrival(t, lt, dur) {
    const p = easeInOut(seg(lt, 0, dur));
    drawBackdrop(IMG.airport, { zoom: lerp(1.02, 1.09, p), panY: lerp(0, -14, p) });

    const anchors = {};
    const groupWalk = easeOut(seg(lt, 0.8, 6.2));
    const bertieArrive = easeOut(seg(lt, 4.4, 6.4));
    const eveHop = easeOut(seg(lt, 2.2, 3.6));
    const kringleX = lerp(420, 650, groupWalk);
    const eveX = lerp(960, 1135, easeInOut(seg(lt, 4.6, 6.4)));
    const eveJump = Math.abs(Math.sin(t * 7.2)) * (lt >= 2.8 && lt <= 8.2 ? 0.72 : 0.25);

    const items = [
      // Back row: Zelie, Kringle with stacked luggage cart, Crumble with two bags
      {
        id: 'zelie', x: lerp(290, 445, groupWalk), y: 838, s: 13.5,
        opts: { t, bounce: 0.9, giggle: 0.6, eyes: 'happy', seed: 1.1 },
      },
      {
        id: 'kringle', x: kringleX, y: 852, s: 14.2,
        opts: {
          t, bounce: 0.7, armR: -0.75, armL: 0.25,
          eyes: 'open', lookX: 0.5, seed: 2.3,
        },
      },
      {
        y: 855,
        custom: () => drawLuggageCart(kringleX + 86, 854, 14.2, t, kringleX * 0.04),
      },
      {
        id: 'crumble', x: lerp(180, 330, groupWalk), y: 882, s: 15.2,
        opts: {
          t, bounce: 0.65, armL: 0.18, armR: -0.18,
          bags: true, bagSwing: 0.14, eyes: 'open', lookX: 0.4, seed: 3.1,
        },
      },
      // Foreground heroes: Bertie glides up beside Eve Earth!
      {
        id: 'bertie', x: lerp(520, 815, bertieArrive), y: 974, s: 23.2,
        opts: {
          t, bounce: 0.55, drive: lt < 6.5 ? 0.95 : 0.35,
          eyes: lt > 5.4 ? 'happy' : 'open', lookX: 0.55,
          restMouth: 'smile', seed: 0.2,
        },
      },
      {
        id: 'eve', x: eveX, y: lerp(1035, 976, eveHop), s: 24.0,
        opts: {
          t, backpack: true, backpackSide: -1,
          jump: eveJump, bounce: 0.85,
          armL: 0.75 + Math.sin(t * 7) * 0.2,
          armR: -0.85 - Math.sin(t * 7) * 0.2,
          eyes: lt > 5.6 ? 'sparkle' : 'happy',
          restMouth: 'laugh',
          emote: lt > 5.8 ? 'spark' : undefined,
          emoteK: seg(lt, 5.8, 6.2),
          seed: 0.7,
        },
      },
    ];

    renderStage(items, anchors);
    storybookFinish(t, { beamStrength: 0.84 });

    storyTitleCard(seg(lt, 0.2, 0.85) * (1 - seg(lt, 2.4, 3.05)));

    showBubbles(t, anchors, {
      eve: { x: eveX + 20, y: 550, size: 36, maxW: 360 },
    });
  }

  // =========================================================================
  // SHOT 2 (9.0–17.0 s): Exiting Damascus Airport — "I wanna see the hotel!!" (Panel 3)
  // =========================================================================
  function shot02_airport_exit(t, lt, dur) {
    const p = easeInOut(seg(lt, 0, dur));
    drawBackdrop(IMG.exit, { zoom: lerp(1.03, 1.08, p), panX: lerp(22, -40, p), panY: lerp(0, -10, p) });

    const anchors = {};
    const exitWalk = easeOut(seg(lt, 0.0, 7.6));
    const kringleX = lerp(700, 960, exitWalk);
    const eveSprint = easeOut(seg(lt, 0.4, 7.6));
    const eveX = lerp(1035, 1630, eveSprint);
    const sprinting = lt > 0.6 && lt < 7.6;

    const items = [
      // Back row stepping out of the airport doors: Zelie + Kringle pushing stacked luggage cart!
      {
        id: 'zelie', x: lerp(455, 610, exitWalk), y: 806, s: 13.6,
        opts: { t, bounce: 0.9, giggle: 0.55, eyes: 'happy', lookX: 0.4, seed: 1.4 },
      },
      {
        id: 'kringle', x: kringleX, y: 814, s: 14.2,
        opts: {
          t, bounce: 0.75, armR: -0.78, armL: 0.22,
          eyes: 'open', lookX: 0.55, seed: 2.6,
        },
      },
      {
        y: 817,
        custom: () => drawLuggageCart(kringleX + 86, 816, 14.2, t, kringleX * 0.045),
      },
      // Front row: Crumble with two bags, Bertie looking worried, and Eve ZOOMING right!
      {
        id: 'crumble', x: lerp(405, 595, exitWalk), y: 956, s: 19.8,
        opts: {
          t, bounce: 0.7, armL: 0.22, armR: -0.22,
          bags: true, bagSwing: 0.18,
          brows: 'worried', eyes: 'open', lookX: 0.65, restMouth: 'o', seed: 3.3,
        },
      },
      {
        id: 'bertie', x: lerp(695, 910, exitWalk), y: 960, s: 20.6,
        opts: {
          t, bounce: 0.5, drive: 0.4,
          brows: 'worried', eyes: 'open', lookX: 0.85,
          restMouth: 'frown', armR: -0.55, seed: 0.3,
        },
      },
      {
        y: 963,
        custom: () => {
          if (sprinting) drawSpeedLines(eveX, 966, 21.6, seg(lt, 1.0, 1.7), t);
        },
      },
      {
        id: 'eve', x: eveX, y: 966, s: 21.6,
        opts: {
          t, backpack: true, backpackSide: -1,
          jump: Math.abs(Math.sin(t * 11.5)) * 0.95,
          rot: 0.14 + Math.sin(t * 11.5) * 0.04,
          armL: 0.65, armR: -0.95,
          eyes: 'happy', restMouth: 'grin', lookX: 0.4, seed: 0.8,
        },
      },
    ];

    renderStage(items, anchors);
    storybookFinish(t, { beamStrength: 0.85 });

    storyBurst('ZOOM!', eveX - 245, 765, 32, TERRACOTTA, lt - 1.5, -0.10);

    showBubbles(t, anchors, {
      eve: { x: Math.min(eveX - 40, 1520), y: 545, size: 36, maxW: 440 },
    });
  }

  // =========================================================================
  // SHOT 3 (17.0–24.5 s): Tracking Shot — "Eve Earth, wait!" / "No! I'm too excited!" (Panel 4)
  // =========================================================================
  function shot03_chase(t, lt, dur) {
    const p = easeInOut(seg(lt, 0, dur));
    drawBackdrop(IMG.exit, { zoom: lerp(1.13, 1.20, p), panX: lerp(-24, -105, p), panY: -36 });

    const anchors = {};
    const trailWalk = easeOut(seg(lt, 0, dur));
    const kringleX = lerp(775, 885, trailWalk);
    const bertieX = lerp(540, 655, easeOut(seg(lt, 0, 5.5)));
    const eveX = lerp(1160, 1545, easeInOut(seg(lt, 0.3, dur)));

    const items = [
      // Mid-back row: Zelie & Kringle with luggage cart (clean separation from Bertie!)
      {
        id: 'zelie', x: lerp(375, 445, trailWalk), y: 814, s: 14.2,
        opts: { t, bounce: 0.8, eyes: 'wide', lookX: 0.7, restMouth: 'o', seed: 1.5 },
      },
      {
        id: 'kringle', x: kringleX, y: 826, s: 14.8,
        opts: { t, bounce: 0.7, armR: -0.78, armL: 0.2, eyes: 'open', lookX: 0.75, seed: 2.7 },
      },
      {
        y: 829,
        custom: () => drawLuggageCart(kringleX + 90, 828, 14.8, t, kringleX * 0.045),
      },
      // Foreground left: Crumble holding both bags & Bertie leaning forward waving urgently!
      {
        id: 'crumble', x: lerp(235, 305, trailWalk), y: 958, s: 21.0,
        opts: {
          t, bounce: 0.65, armL: 0.24, armR: -0.24,
          bags: true, bagSwing: 0.22,
          brows: 'worried', eyes: 'open', lookX: 0.85, restMouth: 'frown', seed: 3.4,
        },
      },
      {
        id: 'bertie', x: bertieX, y: 972, s: 24.0,
        opts: {
          t, bounce: 0.75, drive: 0.85,
          rot: 0.08 + Math.sin(t * 10) * 0.03,
          jump: Math.abs(Math.sin(t * 8.5)) * 0.45,
          armL: 0.85 + Math.sin(t * 12) * 0.25,
          armR: -0.95 - Math.sin(t * 12) * 0.25,
          brows: 'worried', eyes: 'wide', lookX: 0.9,
          restMouth: 'o',
          emote: lt < 3.6 ? '!' : undefined,
          emoteK: seg(lt, 0.3, 0.65),
          seed: 0.4,
        },
      },
      // Foreground right: Eve Earth zooming even faster, glancing back grinning!
      {
        y: 970,
        custom: () => drawSpeedLines(eveX, 974, 24.0, 0.95, t),
      },
      {
        id: 'eve', x: eveX, y: 974, s: 24.0,
        opts: {
          t, backpack: true, backpackSide: -1,
          jump: Math.abs(Math.sin(t * 12.5)) * 1.05,
          rot: 0.16 + Math.sin(t * 12.5) * 0.04,
          armL: 0.8, armR: -0.9,
          eyes: 'happy', restMouth: 'laugh', lookX: -0.45, seed: 0.9,
        },
      },
    ];

    renderStage(items, anchors);
    storybookFinish(t, { beamStrength: 0.82 });

    showBubbles(t, anchors, {
      bertie: { x: bertieX + 45, y: 520, size: 35, maxW: 400 },
      eve: { x: Math.min(eveX - 50, 1480), y: 530, size: 35, maxW: 420 },
    });
  }

  // =========================================================================
  // SHOT 4 (24.5–30.0 s): Showstopper Shout! "THERE'S NO HOTELS IN SYRIA!!" (Panel 5)
  // =========================================================================
  function shot04_no_hotels(t, lt, dur) {
    const shoutOn = lt >= 0.5 && lt < 4.2;
    const shakeAmt = shoutOn ? Math.max(0, 1 - (lt - 0.5) / 1.45) * 14 : 0;
    const shX = Math.sin(t * 62) * shakeAmt;
    const shY = Math.cos(t * 53) * shakeAmt * 0.75;

    const zoomP = easeOut(seg(lt, 0, 1.0));
    drawBackdrop(IMG.exit, {
      zoom: lerp(1.20, 1.26, zoomP),
      panX: -68 + shX * 0.6,
      panY: -54 + shY * 0.6,
    });

    X.save();
    X.translate(shX, shY);

    const anchors = {};
    // Bertie anticipation crouch (0..0.5s) then explosive squeeze-eye shout!
    const crouch = lt < 0.5 ? easeInOut(lt / 0.5) : 0;
    const shoutKick = kick(lt, 0.5, 4.5);
    const bertieSq = lt < 0.5 ? crouch * 0.14 : -shoutKick * 0.14 + (shoutOn ? Math.sin(t * 36) * 0.025 : 0);

    // Eve skids to a sudden startled halt right after Bertie shouts!
    const skidP = easeOut(seg(lt, 0.0, 1.45));
    const eveX = lerp(1285, 1455, skidP);
    const skidding = lt >= 0.55 && lt < 1.75;
    const eveRot = skidding ? lerp(-0.20, 0, seg(lt, 0.8, 1.65)) : 0;
    const eveStartled = lt >= 0.65;

    const items = [
      {
        id: 'bertie', x: 545, y: 980, s: 27.6,
        opts: {
          t, bounce: 0.25, drive: shoutOn ? 1.0 : 0.2,
          sq: bertieSq,
          jump: shoutKick * 0.9,
          rot: shoutOn ? Math.sin(t * 38) * 0.045 : -crouch * 0.05,
          armL: shoutOn ? 1.15 : 0.2,
          armR: shoutOn ? -1.15 : -0.2,
          eyes: shoutOn ? 'squeeze' : 'open',
          brows: shoutOn ? 'angry' : 'worried',
          mouth: shoutOn ? 'laugh' : 'flat',
          lookX: 0.85, seed: 0.5,
        },
      },
      {
        y: 974,
        custom: () => {
          if (lt >= 0.65) drawSkidDust(eveX, 978, 26.5, lt - 0.65);
        },
      },
      {
        id: 'eve', x: eveX, y: 978, s: 26.5,
        opts: {
          t, backpack: true, backpackSide: -1,
          jump: eveStartled ? kick(lt, 0.68, 5.5) * 1.15 : Math.abs(Math.sin(t * 11)) * 0.4,
          rot: eveRot,
          sq: eveStartled ? kick(lt, 0.68, 6) * 0.12 : 0,
          armL: eveStartled ? 0.95 : 0.5,
          armR: eveStartled ? -0.95 : -0.5,
          eyes: eveStartled ? 'wide' : 'happy',
          brows: eveStartled ? 'up' : 'none',
          restMouth: eveStartled ? 'o' : 'grin',
          lookX: eveStartled ? -0.95 : 0.4,
          emote: eveStartled ? '!' : undefined,
          emoteK: seg(lt, 0.68, 1.0),
          seed: 1.0,
        },
      },
    ];

    renderStage(items, anchors);
    X.restore();

    storybookFinish(t, { beamStrength: 0.80 });
    storyBurst('SKID!', eveX - 55, 675, 34, DAMASCUS_TEAL, lt - 0.72, 0.08);

    showBubbles(t, anchors, {
      bertie: { x: 960, y: 290, size: 42, maxW: 660 },
    });
  }

  // =========================================================================
  // SHOT 5 (30.0–40.0 s): Staying at Great-Grandpa & Great-Grandma's! (Panels 6 & 7)
  // =========================================================================
  function shot05_family_reveal(t, lt, dur) {
    const p = easeInOut(seg(lt, 0, dur));
    drawBackdrop(IMG.exit, { zoom: lerp(1.22, 1.14, p), panX: -54, panY: -40 });

    const anchors = {};
    // Background friends gently catch up in the sunlit mid-distance
    const catchUp = easeOut(seg(lt, 0, 5.5));
    const unload = easeInOut(seg(lt, 1.1, 2.1));
    const park = easeInOut(seg(lt, 2.4, 6.4));
    const returnWalk = easeInOut(seg(lt, 6.8, 9.8));
    const cartX = lerp(965, 1730, park);
    const kringleX = lerp(cartX - 112, 890, returnWalk);
    const stepping = 0.24 * Math.sin(Math.PI * park) + Math.sin(Math.PI * returnWalk);

    // Airport cart return beside the promenade.
    line([[1780, 812], [1780, 580]], { stroke: INK, lwPx: 8 });
    rrect(1665, 545, 230, 63, 14, { fill: DAMASCUS_TEAL, stroke: INK, lwPx: 4 });
    X.save();
    X.textAlign = 'center';
    X.font = 'bold 30px Georgia, serif';
    X.fillStyle = '#FFF8E2';
    X.fillText('Cart Return', 1780, 587);
    X.restore();

    // Phase beats inside Shot 5:
    //   0.0–2.6s: Eve asks "Then where are we going?" (puzzled)
    //   2.6–5.2s: Bertie explains "We're going to stay at family."
    //   5.2–7.9s: Bertie beams "At Great-Grandpa and Great-Grandma!"
    //   7.9–10.0s: Eve realizes bashfully "Oh... yeah."
    const evePuzzled = lt < 2.8;
    const bertieWarm = lt >= 5.1;
    const eveRealize = lt >= 7.7;

    const items = [
      // Background pals catching up calmly
      {
        id: 'crumble', x: lerp(330, 410, catchUp), y: 830, s: 13.6,
        opts: { t, bounce: 0.45, bags: true, bagSwing: 0.08, eyes: 'open', lookX: 0.5, seed: 3.5 },
      },
      {
        id: 'zelie', x: lerp(655, 735, catchUp), y: 822, s: 13.2,
        opts: { t, bounce: 0.65, giggle: bertieWarm ? 0.6 : 0.2, eyes: bertieWarm ? 'happy' : 'open', seed: 1.6 },
      },
      {
        id: 'kringle', x: kringleX, y: 828, s: 13.6,
        opts: { t, bounce: 0.25, armR: lerp(-0.85, -0.15, returnWalk),
          jump: stepping * Math.abs(Math.sin(lt * 9)) * 0.65,
          lookX: lt < 6.7 ? 0.65 : -0.65, eyes: bertieWarm ? 'happy' : 'open', seed: 2.8 },
      },
      {
        y: 831,
        custom: () => drawLuggageCart(cartX, 830, 13.6, t, cartX * 0.09, { unload, park, dropX: 965 }),
      },
      // Foreground two-shot: Bertie & Eve facing each other!
      {
        id: 'bertie', x: 605, y: 976, s: 26.2,
        opts: {
          t, bounce: 0.55, sway: 0.35, drive: bertieWarm ? 0.55 : 0.15,
          jump: bertieWarm ? kick(lt, 5.25, 5) * 0.55 : 0,
          armL: bertieWarm ? 0.55 : 0.1,
          armR: bertieWarm ? -0.65 : -0.25,
          eyes: bertieWarm ? 'happy' : 'open',
          restMouth: bertieWarm ? 'grin' : 'smile',
          lookX: 0.72,
          emote: bertieWarm && lt < 8.4 ? 'heart' : undefined,
          emoteK: seg(lt, 5.3, 5.7),
          seed: 0.6,
        },
      },
      {
        id: 'eve', x: 1305, y: 976, s: 25.5,
        opts: {
          t, backpack: true, backpackSide: 1,
          bounce: 0.55, sway: eveRealize ? 0.45 : 0.2,
          rot: eveRealize ? -0.06 : (evePuzzled ? 0.05 : 0),
          armL: evePuzzled ? 0.65 : (eveRealize ? 0.4 : 0.1),
          armR: evePuzzled ? -0.45 : -0.2,
          eyes: eveRealize ? 'happy' : 'open',
          brows: evePuzzled ? 'worried' : 'none',
          restMouth: eveRealize ? 'smile' : (evePuzzled ? 'flat' : 'o'),
          lookX: -0.82,
          emote: evePuzzled ? '?' : (eveRealize ? 'spark' : undefined),
          emoteK: evePuzzled ? seg(lt, 0.35, 0.7) : seg(lt, 7.9, 8.3),
          seed: 1.1,
        },
      },
    ];

    renderStage(items, anchors);
    storybookFinish(t, { beamStrength: 0.84 });

    showBubbles(t, anchors, {
      eve: { x: 1300, y: 505, size: 35, maxW: 440 },
      bertie: { x: 640, y: 485, size: 35, maxW: 500 },
    });
  }

  // =========================================================================
  // SHOT 6 (40.0–46.0 s): Heading Down Old Damascus Lane Toward Great-Grandpa & Great-Grandma's!
  // =========================================================================
  function shot06_heading_to_grandparents(t, lt, dur) {
    const p = easeInOut(seg(lt, 0, dur));
    // Zoom >= 1.05 cleanly frames the cobblestones and pushes gently toward the arched family doorway!
    drawBackdrop(IMG.lane, {
      zoom: lerp(1.05, 1.14, p),
      panX: lerp(16, -42, p),
      panY: lerp(6, -18, p),
    });

    const anchors = {};
    const walk = easeInOut(seg(lt, 0, dur));

    // All five Palm Pals strolling happily down the sunlit lane toward the arched doorway (x≈1280, y≈710)
    const bertieX = lerp(1410, 1430, walk);
    const bertieY = lerp(880, 772, walk);
    const bertieS = lerp(17.8, 12.2, walk);

    const eveX = lerp(1100, 1215, walk);
    const eveY = lerp(906, 792, walk);
    const eveS = lerp(18.8, 13.0, walk);

    const zelieX = lerp(835, 1020, walk);
    const zelieY = lerp(932, 816, walk);
    const zelieS = lerp(19.4, 13.6, walk);

    const crumbleX = lerp(545, 820, walk);
    const crumbleY = lerp(958, 840, walk);
    const crumbleS = lerp(20.0, 14.2, walk);

    const kringleX = lerp(215, 580, walk);
    const kringleY = lerp(984, 868, walk);
    const kringleS = lerp(20.4, 14.6, walk);

    const cheer = Math.sin(Math.PI * seg(lt, 4.6, 5.3));
    const carrying = { bags: true, armL: 0.32, armR: -0.32 };
    const items = [
      {
        id: 'bertie', x: bertieX, y: bertieY, s: bertieS,
        opts: {
          t, ...carrying, bagPhase: 3, caseColors: ['#489396', '#F1C664'], bounce: 0.75, drive: 0.9,
          jump: Math.abs(Math.sin(t * 7.0)) * 0.45,
          eyes: 'happy', restMouth: 'grin', lookX: 0.55, seed: 0.2,
        },
      },
      {
        id: 'eve', x: eveX, y: eveY, s: eveS,
        opts: {
          t, backpack: true, backpackSide: -1,
          jump: Math.abs(Math.sin(t * 8.4 + 0.5)) * 0.95,
          rot: Math.sin(t * 4.2) * 0.06,
          ...carrying, bagPhase: 2, caseColors: ['#9B82C4', '#E47E9E'],
          eyes: 'sparkle', restMouth: 'laugh', lookX: 0.5,
          emote: lt > 1.2 ? 'spark' : undefined,
          emoteK: seg(lt, 1.2, 1.7),
          seed: 0.9,
        },
      },
      {
        id: 'zelie', x: zelieX, y: zelieY, s: zelieS,
        opts: {
          t, bounce: 0.95, giggle: 0.85,
          armL: 0.25 + cheer, armR: -0.25 - cheer,
          jump: 2.3 * cheer + Math.abs(Math.sin(t * 7.8 + 1.1)) * 0.65,
          eyes: 'happy', restMouth: 'grin', lookX: 0.45,
          emote: lt > 4.55 ? 'heart' : undefined,
          emoteK: seg(lt, 4.55, 4.8),
          seed: 1.7,
        },
      },
      {
        id: 'crumble', x: crumbleX, y: crumbleY, s: crumbleS,
        opts: {
          t, ...carrying, bagPhase: 1, bounce: 0.75,
          eyes: 'happy', restMouth: 'smile', lookX: 0.45, seed: 3.6,
        },
      },
      {
        id: 'kringle', x: kringleX, y: kringleY, s: kringleS,
        opts: {
          t, ...carrying, caseColors: ['#F1C664', '#9B82C4'], bounce: 0.75,
          eyes: 'happy', restMouth: 'grin', lookX: 0.5, seed: 2.9,
        },
      },
    ];

    renderStage(items, anchors);
    storybookFinish(t, { beamStrength: 0.90 });

    storyRibbon(
      "Off to Great-Grandpa & Great-Grandma's!",
      'To Be Continued…',
      seg(lt, 1.0, 1.8) * (1 - seg(lt, 5.2, 5.9)),
      118
    );

    showBubbles(t, anchors, {
      kringle: { x: kringleX + 110, y: 475, size: 39, maxW: 520 },
      zelie: { x: zelieX + 135, y: 450, size: 46 },
    });

    // Gentle warm parchment-plum fade out in the last 0.75 s
    const fadeOut = easeIn(seg(lt, dur - 0.75, dur));
    if (fadeOut > 0.01) {
      X.save();
      X.fillStyle = `rgba(42, 22, 34, ${fadeOut})`;
      X.fillRect(0, 0, W, H);
      X.restore();
    }
  }

  scene({
    duration: 46,
    fps: 24,
    bpm: 108,
    ready: READY,
    shots: [
      [0.0,  shot01_airport_arrival],
      [9.0,  shot02_airport_exit],
      [17.0, shot03_chase],
      [24.5, shot04_no_hotels],
      [30.0, shot05_family_reveal],
      [40.0, shot06_heading_to_grandparents],
    ],
  });
})();
