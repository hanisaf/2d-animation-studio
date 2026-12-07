// scenes/sami_shorts/scene78_palm_pals_syria_storybook/scene.js
// "Palm Pals Adventures in Syria (Storybook Edition)" — 214-second (3:34) Hybrid Storybook Animation with character TTS voices!
// Combines 7 hand-painted dry-brush gouache & colored-pencil 16:9 background plates with
// painterly gouache-shaded articulated procedural rigs (Jenna with headscarf at the Umayyad Mosque,
// Danny, all 5 Palm Pals, and all 3 Arabic Palm Pals), warm parchment serif speech bubbles,
// starburst SFX, sunlit dust motes, animated doves, and unified cold-press watercolor paper grain.
(() => {
  const BASE = 'scenes/sami_shorts/scene78_palm_pals_syria_storybook/art';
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

  // ---------- Painted Background Renderer (Ken Burns Pan & Zoom) ----------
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
        const g = X.createLinearGradient(W, 0, W * 0.25, H);
        g.addColorStop(0, `rgba(255, 245, 220, ${0.18 * strength})`);
        g.addColorStop(0.55, `rgba(255, 236, 200, ${0.06 * strength})`);
        g.addColorStop(1, 'rgba(255, 236, 200, 0)');
        X.fillStyle = g;
        X.beginPath();
        X.moveTo(W * 0.70, 0); X.lineTo(W, 0); X.lineTo(W, H * 0.65);
        X.lineTo(W * 0.22, H); X.lineTo(W * 0.08, H); X.closePath();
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

  // ---------- Animated Storybook Doves (Umayyad Courtyard) ----------
  function drawStoryDoves(t) {
    for (let i = 0; i < 5; i++) {
      const u = frac(t * (0.045 + i * 0.008) + i * 0.21);
      const dx = lerp(W + 80, -80, u);
      const dy = 135 + i * 44 + Math.sin(t * 2.4 + i * 1.8) * 22;
      const flap = Math.sin(t * 9.5 + i * 2.1);
      const sc = 0.65 + (i % 3) * 0.22;
      X.save();
      X.translate(dx, dy);
      X.scale(sc, sc);
      X.strokeStyle = 'rgba(74, 42, 59, 0.55)';
      X.fillStyle = 'rgba(255, 252, 246, 0.92)';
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

    rrect(x0 + 5, y0 + 8, bw, bh, rad, { fill: 'rgba(54, 28, 42, 0.18)' });

    const tx = clamp((ax - bx) / popSc, x0 + 34, x0 + bw - 34);
    const ty = (ay - by) / popSc;
    const tailDown = ty > 0;
    const baseY = tailDown ? y0 + bh - 3 : y0 + 3;
    const tipX = clamp((ax - bx) / popSc * 0.78, x0 - 46, x0 + bw + 46);
    const tipY = tailDown ? Math.min(y0 + bh + 52, ty - 14) : Math.max(y0 - 52, ty + 14);

    X.fillStyle = '#F7EEDB';
    X.strokeStyle = INK;
    X.lineWidth = 2.8;
    X.lineJoin = 'round';
    X.beginPath();
    X.moveTo(tx - 14, baseY);
    X.quadraticCurveTo(tx - 3, (baseY + tipY) * 0.52, tipX, tipY);
    X.quadraticCurveTo(tx + 12, (baseY + tipY) * 0.56, tx + 15, baseY);
    X.closePath(); X.fill(); X.stroke();

    sketchCard(x0, y0, bw, bh, rad, { fill: bg, stroke: INK, lwPx: 2.8 });
    X.fillStyle = '#F8F0DF';
    X.fillRect(tx - 15, tailDown ? baseY - 6 : baseY - 1, 32, 8);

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
    const p = easeInOut(seg(lt, 0, dur));
    drawBackdrop(IMG.airport, { zoom: lerp(1.01, 1.07, p), panY: lerp(0, -12, p) });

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
    const p = easeInOut(seg(lt, 0, dur));
    drawBackdrop(IMG.airport, { zoom: lerp(1.09, 1.15, p), panY: lerp(-24, -40, p) });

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

    renderStage(items, anchors);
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
    const p = easeInOut(seg(lt, 0, dur));
    drawBackdrop(IMG.umayyad_court, { zoom: lerp(1.02, 1.09, p), panX: lerp(22, -26, p), panY: lerp(-8, -22, p) });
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
    const p = easeInOut(seg(lt, 0, dur));
    drawBackdrop(IMG.umayyad_in, { zoom: lerp(1.02, 1.08, p), panY: lerp(4, -14, p) });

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
    const p = easeInOut(seg(lt, 0, dur));
    drawBackdrop(IMG.azm_court, { zoom: lerp(1.02, 1.08, p), panX: lerp(18, -28, p), panY: lerp(0, -14, p) });

    const anchors = {};
    const orangeDropT = 22.0;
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

    renderStage(items, anchors);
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
    const p = easeInOut(seg(lt, 0, dur));
    // Zoom >= 1.06 cleanly keeps the painted plate full-bleed edge-to-edge
    drawBackdrop(IMG.azm_qaa, { zoom: lerp(1.06, 1.12, p), panY: lerp(6, -12, p) });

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
    const p = easeInOut(seg(lt, 0, dur));
    drawBackdrop(IMG.souq_day, { zoom: lerp(1.02, 1.09, p), panY: lerp(6, -14, p) });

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
    const p = easeInOut(seg(lt, 0, dur));
    drawBackdrop(IMG.souq_day, { zoom: lerp(1.13, 1.20, p), panX: lerp(24, -12, p), panY: lerp(-24, -38, p) });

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

    renderStage(items, anchors);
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
    const p = easeInOut(seg(lt, 0, dur));
    drawBackdrop(IMG.souq_eve, { zoom: lerp(1.02, 1.08, p), panY: lerp(4, -14, p) });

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
    drawBackdrop(IMG.souq_eve, { zoom: lerp(1.08, 1.04, easeInOut(seg(lt, 0, dur))), panY: -12 });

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
    storybookFinish(t, { evening: true, beamStrength: 0.88, vignette: 0.34 });

    storyTitleCard(seg(lt, 0.2, 0.9), 'Palm Pals Adventures in Syria', 'شكراً دمشق! · The End!');

    if (lt > 4.0) {
      const r = lerp(1280, 0, easeIn(seg(lt, 4.0, 5.85)));
      iris(W * 0.5, H * 0.56, r);
    }
  }

  scene({
    intro: { style: 'storybook', showTitle: true, title: 'Palm Pals Adventures in Syria', subtitle: 'By Jenna Safadi. Starring Jenna & Danny Safadi', tune: 'fanfare', dur: 12 },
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
