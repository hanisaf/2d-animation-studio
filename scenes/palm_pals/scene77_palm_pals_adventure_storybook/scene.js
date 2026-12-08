// scenes/palm_pals/scene77_palm_pals_adventure_storybook/scene.js
// "Palm Pals: The Adventure (Storybook Edition)" — 180-second (3:00) Hybrid Storybook Animation!
// Combines 6 hand-painted gouache & colored-pencil 16:9 background plates with
// painterly-shaded articulated procedural Palm Pals rigs, warm parchment speech bubbles,
// cold-press watercolor paper grain, sunlit dust-mote shafts, and full 12-shot choreography.
(() => {
  const BASE = `${ASSETS.scene.scene77_palm_pals_adventure_storybook?.dir || 'scenes/palm_pals/scene77_palm_pals_adventure_storybook'}/art`;
  const INK = '#4A2A3B';
  const WARM_PLUM = '#6E3C54';
  const DEEP_PLUM = '#3B2030';
  const OCHRE = '#D99E46';
  const TERRACOTTA = '#BC4C3E';
  const SAGE_TEAL = '#427370';
  const easeInOut = u => { const k = clamp(u); return k * k * (3 - 2 * k); };
  const lines = ASSETS.scene.scene77_palm_pals_adventure_storybook.dialogue;

  function makeRng(seed = 771337) {
    let s = seed >>> 0;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  // ---------- Painted Background Preloader (awaited by engine/timeline.js requireScene) ----------
  const IMG = {};
  const MANIFEST = {
    bg_night: `${BASE}/bg_bedroom_night.jpg`,
    bg_day: `${BASE}/bg_bedroom_day.jpg`,
    bg_kitchen: `${BASE}/bg_kitchen.jpg`,
    bg_entryway: `${BASE}/bg_entryway.jpg`,
    bg_adventure: `${BASE}/bg_adventure_world.jpg`,
    bg_lawn: `${BASE}/bg_sunny_lawn.jpg`,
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
    return l.text.replace(/\*/g, '').length / (l.cps ?? 20) + (l.hold ?? 1.2);
  }
  function activeLine(t, who) {
    return lines.find(l => {
      if (l.speaker !== who || l.kind === 'think' || l.silent) return false;
      const len = l.text.replace(/\*/g, '').length;
      return t >= l.at + 0.14 && t <= l.at + 0.22 + len / (l.cps ?? 20);
    });
  }
  function visibleLines(t) {
    return lines.filter(l => t >= l.at && t <= l.at + lineDur(l));
  }
  function mouthFor(t, who, rest = 'smile', override = null) {
    if (override) return override;
    const hit = activeLine(t, who);
    return hit ? lipFlap(t, { line: hit }, rest, ['grin', 'open', 'o', 'O', 'smile']) : rest;
  }

  // ---------- Cached Cold-Press Paper Tooth & Dry-Brush Colored-Pencil Patterns ----------
  const CACHE = {};

  function getPaperGrainCanvas() {
    if (CACHE.paperGrain) return CACHE.paperGrain;
    const cv = document.createElement('canvas');
    cv.width = 480; cv.height = 270;
    const c = cv.getContext('2d');
    const id = c.createImageData(cv.width, cv.height);
    const d = id.data;
    const rnd = makeRng(77421);
    for (let i = 0; i < d.length; i += 4) {
      const n = (rnd() - 0.5) * 48;
      d[i] = 150 + n; d[i + 1] = 130 + n; d[i + 2] = 124 + n; d[i + 3] = 20;
    }
    c.putImageData(id, 0, 0);
    for (let i = 0; i < 320; i++) {
      c.fillStyle = rnd() > 0.5 ? 'rgba(255,248,236,0.18)' : 'rgba(68,36,52,0.10)';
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
    const rnd = makeRng(5192);
    for (let i = 0; i < 200; i++) {
      const x = rnd() * 128, y = rnd() * 128, len = 9 + rnd() * 24;
      c.strokeStyle = rnd() > 0.48 ? 'rgba(255,246,232,0.13)' : 'rgba(62,32,48,0.14)';
      c.lineWidth = 0.9 + rnd() * 1.6;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + len * 0.64, y - len * 0.76);
      c.stroke();
    }
    for (let i = 0; i < 140; i++) {
      c.fillStyle = rnd() > 0.5 ? 'rgba(255,245,230,0.10)' : 'rgba(60,30,46,0.09)';
      c.fillRect(rnd() * 128, rnd() * 128, 1.8, 1.8);
    }
    CACHE.hatchCv = cv;
    return cv;
  }

  // Reusable scratch canvas for painterly `source-atop` gouache shading on procedural Palm Pals!
  function getPalScratch() {
    if (CACHE.palCv) return CACHE.palCv;
    const cv = document.createElement('canvas');
    cv.width = 900; cv.height = 900;
    CACHE.palCv = cv;
    CACHE.palCtx = cv.getContext('2d');
    CACHE.palHatch = CACHE.palCtx.createPattern(getPencilHatchCanvas(), 'repeat');
    return cv;
  }

  // ---------- Low-Level Storybook Card & Typography Helpers ----------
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
      c.globalAlpha *= 0.38;
      rrect(x + 2, y + 1.5, w - 4, h - 3, Math.max(4, r - 2), { fill: null, stroke: o.stroke, lwPx: 1.4 }, c);
      c.restore();
    }
  }

  function label(txt, x, y, size = 36, col = INK, strokeCol = null, sw = 0, align = 'center', font = 'Georgia, "Palatino Linotype", serif', weight = '700') {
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

  function drawSparkle(x, y, r, col = '#FFF2C8', alpha = 1) {
    X.save();
    X.globalAlpha = alpha;
    X.translate(x, y);
    X.fillStyle = col;
    X.beginPath();
    X.moveTo(0, -r);
    X.quadraticCurveTo(r * 0.14, -r * 0.14, r, 0);
    X.quadraticCurveTo(r * 0.14, r * 0.14, 0, r);
    X.quadraticCurveTo(-r * 0.14, r * 0.14, -r, 0);
    X.quadraticCurveTo(-r * 0.14, -r * 0.14, 0, -r);
    X.closePath(); X.fill();
    X.restore();
  }

  function storyBanner(txt, x, y, k = 1, fill = 'rgba(253, 246, 232, 0.95)', col = INK, size = 34) {
    if (k < 0.02) return;
    X.save();
    X.font = `700 ${size}px Georgia, "Palatino Linotype", serif`;
    const tw = X.measureText(txt).width + 64, th = size + 32;
    const sc = 0.88 + 0.12 * backOut(clamp(k));
    X.translate(x, y);
    X.scale(sc, sc);
    X.globalAlpha = clamp(k);
    rrect(-tw / 2 + 5, -th / 2 + 7, tw, th, 20, { fill: 'rgba(54, 28, 42, 0.22)' });
    sketchCard(-tw / 2, -th / 2, tw, th, 20, { fill, stroke: '#B8843F', lwPx: 3.4 });
    drawSparkle(-tw / 2 + 20, 0, 8, '#C9903F', 0.8);
    drawSparkle(tw / 2 - 20, 0, 8, '#C9903F', 0.8);
    label(txt, 0, 1, size, col);
    X.restore();
  }

  function storyBurst(txt, x, y, size, fillCol, age, rot = -0.07) {
    if (age < 0 || age > 1.35) return;
    const pop = backOut(clamp(age / 0.18)) * (1 - easeIn(seg(age, 1.0, 1.35)));
    if (pop < 0.02) return;
    X.save();
    X.translate(x, y);
    X.rotate(rot);
    X.scale(pop, pop);
    const rad = Math.max(size * 2.1, txt.length * size * 0.34);
    const pts = starPts(0, 0, rad, 0.72, 12);
    shape(pts, { fill: '#FDF3D7', stroke: INK, lwPx: 3.6, closed: true });
    label(txt, 0, 2, size, fillCol, '#FFFBF2', 7, 'center', 'Georgia, serif', '900');
    X.restore();
  }

  // ---------- Painted Background Renderer (Ken Burns Pan / Zoom / Shake / Cross-fade) ----------
  function drawBackdrop(img, opts = {}) {
    if (!img) {
      X.fillStyle = '#8C6278';
      X.fillRect(0, 0, W, H);
      return;
    }
    const zoom = opts.zoom ?? 1.0;
    const panX = opts.panX ?? 0;
    const panY = opts.panY ?? 0;
    const sx = opts.shakeX ?? 0;
    const sy = opts.shakeY ?? 0;
    const alpha = opts.alpha ?? 1;

    const baseScale = Math.max(W / img.width, H / img.height);
    const dw = img.width * baseScale * zoom;
    const dh = img.height * baseScale * zoom;

    X.save();
    X.globalAlpha = alpha;
    X.translate(W / 2 + panX + sx, H / 2 + panY + sy);
    X.drawImage(img, -dw / 2, -dh / 2, dw, dh);
    X.restore();

    if (opts.tint) {
      X.save();
      X.fillStyle = opts.tint;
      X.fillRect(0, 0, W, H);
      X.restore();
    }
  }

  // ---------- Atmospheric Storybook Light Shafts, Dust Motes & Cold-Press Paper Finish ----------
  function storybookFinish(t, opts = {}) {
    const strength = opts.beamStrength ?? 0.85;
    if (strength > 0) {
      X.save();
      const g = X.createLinearGradient(W, 0, W * 0.28, H);
      g.addColorStop(0, `rgba(255, 245, 224, ${0.18 * strength})`);
      g.addColorStop(0.5, `rgba(255, 236, 206, ${0.06 * strength})`);
      g.addColorStop(1, 'rgba(255, 236, 206, 0)');
      X.fillStyle = g;
      X.beginPath();
      X.moveTo(W * 0.72, 0); X.lineTo(W, 0); X.lineTo(W, H * 0.64);
      X.lineTo(W * 0.24, H); X.lineTo(W * 0.10, H); X.closePath();
      X.fill();

      for (let i = 0; i < 24; i++) {
        const mx = ((i * 197.3 + t * (10 + (i % 5) * 4)) % (W + 80)) - 40;
        const my = ((i * 113.7 + Math.sin(t * 0.9 + i * 1.4) * 30 + t * 5) % (H + 60)) - 30;
        const pulse = 0.24 + 0.36 * (0.5 + 0.5 * Math.sin(t * 2.1 + i * 2.3));
        X.fillStyle = `rgba(255, 247, 226, ${pulse * strength})`;
        X.beginPath(); X.arc(mx, my, 1.6 + (i % 4) * 1.1, 0, Math.PI * 2); X.fill();
      }
      X.restore();
    }

    X.save();
    X.globalAlpha = opts.grainAlpha ?? 0.46;
    X.drawImage(getPaperGrainCanvas(), 0, 0, W, H);
    X.restore();

    X.save();
    const vg = X.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, W * 0.66);
    vg.addColorStop(0, 'rgba(54, 28, 42, 0)');
    vg.addColorStop(1, `rgba(54, 28, 42, ${opts.vignette ?? 0.25})`);
    X.fillStyle = vg;
    X.fillRect(0, 0, W, H);
    X.restore();
  }

  // ---------- Painterly Gouache-Shaded Palm Pals Rig Wrapper (`source-atop` shader!) ----------
  // Renders the genuine articulated procedural Palm Pals rig (live lip-sync, blinks, arms, feet,
  // giggle, mustache!) onto a scratch canvas, applies directional window-lit gouache shading &
  // colored-pencil tooth inside its silhouette, and grounds it onto the painted background!
  function drawStoryPal(pal, x, y, s, opts = {}) {
    const t = opts.t ?? 0;
    const isNight = !!opts.night;
    const jump = opts.jump ?? 0;

    // Grounded soft painterly contact shadow on the painted floor/rug/meadow
    if (!opts.noShadow) {
      const shScale = clamp(1 - jump / 5, 0.35, 1.0);
      const rx = s * 4.4 * shScale;
      const ry = Math.max(10, s * 1.05 * shScale);
      X.save();
      const sg = X.createRadialGradient(x, y + 4, 2, x, y + 4, rx);
      sg.addColorStop(0, `rgba(46, 22, 36, ${0.34 * shScale})`);
      sg.addColorStop(0.65, `rgba(46, 22, 36, ${0.14 * shScale})`);
      sg.addColorStop(1, 'rgba(46, 22, 36, 0)');
      X.fillStyle = sg;
      X.beginPath(); X.ellipse(x, y + 4, rx, ry, 0, 0, Math.PI * 2); X.fill();
      X.restore();
    }

    const cv = getPalScratch();
    const pc = CACHE.palCtx;
    const cx = 450, cy = 620;
    pc.setTransform(1, 0, 0, 1, 0, 0);
    pc.clearRect(0, 0, cv.width, cv.height);

    const palOpts = {
      t,
      pal,
      mouth: mouthFor(t, pal, opts.restMouth ?? 'smile', opts.mouth),
      noShadow: true,
      ...opts,
    };

    const outer = X;
    let rawA = null;
    X = pc;
    try {
      rawA = palmPals(cx, cy, s, palOpts);
    } finally {
      X = outer;
    }

    // Apply gouache dry-brush colored-pencil grain + directional window light INSIDE the plushie silhouette!
    pc.save();
    pc.globalCompositeOperation = 'source-atop';
    // 1. Colored-pencil hatch & tooth
    pc.globalAlpha = 0.78;
    pc.fillStyle = CACHE.palHatch;
    pc.fillRect(0, 0, cv.width, cv.height);
    // 2. Warm top-right sunlit wash -> soft lower-left mauve-plum ambient shadow
    pc.globalAlpha = 1.0;
    const lg = pc.createLinearGradient(cx + s * 5, cy - s * 11, cx - s * 5, cy + s * 1);
    if (isNight) {
      lg.addColorStop(0, 'rgba(182, 212, 255, 0.24)');
      lg.addColorStop(0.55, 'rgba(56, 48, 102, 0.06)');
      lg.addColorStop(1, 'rgba(34, 24, 68, 0.34)');
    } else {
      lg.addColorStop(0, 'rgba(255, 246, 224, 0.26)');
      lg.addColorStop(0.52, 'rgba(255, 238, 210, 0.02)');
      lg.addColorStop(1, 'rgba(78, 40, 58, 0.22)');
    }
    pc.fillStyle = lg;
    pc.fillRect(0, 0, cv.width, cv.height);
    pc.restore();

    // Composite shaded plushie cleanly onto main canvas with subtle storybook paper-cut drop shadow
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

    // Optional character overlays (hat, scuffs, heart eyes, deadpan, laugh tears, angry cloud, spatula)
    if (opts.scuffed) drawScuffs(A, s);
    if (opts.hat && A.top) drawBrownHat(A.top[0], A.top[1] - s * 0.22, s * 0.092, opts.hatRot ?? 0);
    if (opts.heartEyes) drawHeartEyes(A, s, opts.heartPulse ?? 1);
    if (opts.deadpan) drawDeadpanOverlay(A, s);
    if (opts.laughTears) drawLaughTears(A, s, t);
    if (opts.angryCloud && A.top) drawAngryCloud(A.top[0], A.top[1] - s * 2.1, s * 0.068, t);
    if (opts.spatula && A.handR) drawSpatula(A.handR[0] + s * 0.4, A.handR[1] - s * 0.4, s * 0.068, 0.22);

    return A;
  }

  // ---------- Storybook Parchment Speech & Thought Bubbles (Zero Clipping!) ----------
  // Groups attached punctuation (like *Zelie*!) with the preceding word so punctuation never wraps orphaned onto a new line.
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

    const isShout = l.kind === 'shout';
    const isThink = l.kind === 'think';
    const fontSize = cfg.size ?? (isShout ? 33 : 29);
    const maxW = cfg.maxW ?? 500;
    const fontBase = `${isThink ? 'italic ' : ''}600 ${fontSize}px Georgia, "Palatino Linotype", serif`;
    const fontEmph = `${isThink ? 'italic ' : ''}700 ${fontSize + 1}px Georgia, "Palatino Linotype", serif`;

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
    let by = cfg.y ?? (ay + (cfg.dy ?? -175));
    bx = clamp(bx, bw / 2 + 28, W - bw / 2 - 28);
    by = clamp(by, bh / 2 + 24, H - bh / 2 - 24);

    X.save();
    X.globalAlpha = clamp(k);
    X.translate(bx, by);
    const popSc = 0.86 + 0.14 * fadeIn;
    X.scale(popSc, popSc);

    const x0 = -bw / 2, y0 = -bh / 2;
    const rad = isThink ? 36 : (isShout ? 22 : 28);
    const strokeCol = isShout ? TERRACOTTA : (isThink ? '#6D5472' : INK);
    const bg = X.createLinearGradient(0, y0, 0, y0 + bh);
    bg.addColorStop(0, isShout ? '#FFF5E0' : (isThink ? '#FAF6FE' : '#FFFDF7'));
    bg.addColorStop(1, isShout ? '#F9E3C4' : (isThink ? '#EFE6F7' : '#F7EEDB'));

    const cr = Math.min(rad, bw / 2, bh / 2);
    const halfW = Math.min(15, Math.max(6, (bw - cr * 2 - 4) * 0.4));
    const minTx = x0 + cr + halfW + 2, maxTx = x0 + bw - cr - halfW - 2;
    const tx = minTx <= maxTx ? clamp((ax - bx) / popSc, minTx, maxTx) : x0 + bw * 0.5;
    const ty = (ay - by) / popSc;
    const tailDown = ty > 0;
    const edgeY = tailDown ? y0 + bh : y0;

    if (isThink) {
      rrect(x0 + 5, y0 + 8, bw, bh, rad, { fill: 'rgba(54, 28, 42, 0.18)' });
      // Soft storybook thought dots trailing to speaker
      const baseY = tailDown ? y0 + bh - 3 : y0 + 3;
      for (let i = 1; i <= 3; i++) {
        const u = i / 4;
        const dotX = lerp(tx, (ax - bx) / popSc * 0.82, u);
        const dotY = lerp(baseY + (tailDown ? 10 : -10), tailDown ? Math.min(baseY + 56, ty - 14) : Math.max(baseY - 56, ty + 14), u);
        circle(dotX, dotY, 11 - i * 2.4, { fill: '#F6EFFB', stroke: strokeCol, lwPx: 2.2 });
      }
      sketchCard(x0, y0, bw, bh, rad, { fill: bg, stroke: strokeCol, lwPx: 2.6 });
    } else {
      const tipX = clamp((ax - bx) / popSc * 0.76, x0 - 46, x0 + bw + 46);
      const tipY = tailDown
        ? Math.max(edgeY + 16, Math.min(edgeY + 48, ty - 12))
        : Math.min(edgeY - 16, Math.max(edgeY - 48, ty + 12));
      const lw = isShout ? 3.4 : 2.8;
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
      X.strokeStyle = strokeCol;
      X.lineWidth = lw;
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
      X.strokeStyle = strokeCol;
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
        X.fillStyle = tok.emph ? (isShout ? '#9E2334' : '#9E384E') : '#3D2230';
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

  // ---------- Painterly Story Props & Comic Gags ----------
  function drawBrownHat(x, y, s = 1, rot = 0) {
    X.save();
    X.translate(x, y);
    X.rotate(rot);
    X.scale(s, s);
    const crown = [[-34, 4], [-28, -32], [-14, -44], [0, -47], [14, -44], [28, -32], [34, 4]];
    X.save();
    tracePath(crown, true, 0.45);
    X.fillStyle = linGrad(-20, -45, 22, 5, [[0, '#C89468'], [0.5, '#9A6740'], [1, '#6E4226']]);
    X.fill();
    X.clip();
    for (let gx = -26; gx <= 26; gx += 13) line([[gx, -48], [gx, 8]], { stroke: '#5B3720', lwPx: 2.6 });
    for (let gy = -34; gy <= 0; gy += 12) line([[-38, gy], [38, gy]], { stroke: '#5B3720', lwPx: 2.6 });
    X.restore();
    shape(crown, { fill: null, stroke: INK, lwPx: 3.4, smooth: 0.45 });
    shape(rectPts(-34, -8, 68, 10), { fill: '#5C3822', stroke: INK, lwPx: 2.6 });
    ellipse(0, 6, 54, 14, { fill: '#A8744B', stroke: INK, lwPx: 3.4 });
    line([[-38, 6], [-14, 11], [14, 11], [38, 6]], { stroke: '#6E4528', lwPx: 2.2, smooth: true });
    X.restore();
  }

  function drawGoldKey(x, y, s = 1, rot = 0, glow = 0) {
    X.save();
    X.translate(x, y);
    X.rotate(rot);
    X.scale(s, s);
    if (glow > 0.02) {
      const g = X.createRadialGradient(14, 0, 4, 14, 0, 56);
      g.addColorStop(0, `rgba(255, 232, 132, ${0.65 * glow})`);
      g.addColorStop(1, 'rgba(255, 232, 132, 0)');
      X.fillStyle = g;
      X.beginPath(); X.arc(14, 0, 56, 0, Math.PI * 2); X.fill();
    }
    shape(rectPts(8, -5.5, 46, 11), { fill: '#E8B848', stroke: INK, lwPx: 3.0 });
    shape(rectPts(32, 4, 8, 13), { fill: '#E8B848', stroke: INK, lwPx: 2.8 });
    shape(rectPts(43, 4, 8, 17), { fill: '#E8B848', stroke: INK, lwPx: 2.8 });
    circle(-4, 0, 16, { fill: '#F5CE62', stroke: INK, lwPx: 3.2 });
    circle(-4, 0, 6.8, { fill: '#FFFDF7', stroke: INK, lwPx: 2.6 });
    circle(-9, -6, 2.8, { fill: '#FFFFFF', stroke: null });
    X.restore();
  }

  function drawPancake(x, y, s = 1, rot = 0, stack = 1) {
    X.save();
    X.translate(x, y);
    X.rotate(rot);
    X.scale(s, s);
    for (let i = 0; i < stack; i++) {
      const oy = -i * 10;
      ellipse(0, oy + 5, 36, 19, { fill: '#BD7434', stroke: INK, lwPx: 2.8 });
      ellipse(0, oy, 35, 18, { fill: '#E4A050', stroke: INK, lwPx: 2.8 });
      ellipse(-5, oy - 3, 24, 10, { fill: '#F4C47C', stroke: null });
    }
    const topY = -(stack - 1) * 10;
    shape([[-9, topY - 9], [9, topY - 9], [11, topY - 1], [-7, topY - 1]], { fill: '#FBE894', stroke: INK, lwPx: 2.0 });
    X.restore();
  }

  function drawFloppyPancake(x, y, s = 1) {
    X.save();
    X.translate(x, y);
    X.scale(s, s);
    shape([[-34, 24], [-30, 4], [-14, -12], [12, -13], [32, -3], [28, 10], [10, 12], [-8, 10], [-18, 28], [-28, 30]],
      { fill: '#BD7434', stroke: INK, lwPx: 3.0, smooth: 0.48 });
    shape([[-32, 20], [-28, 1], [-13, -14], [12, -15], [31, -5], [26, 6], [8, 7], [-10, 5], [-19, 23], [-27, 25]],
      { fill: '#E4A050', stroke: INK, lwPx: 2.6, smooth: 0.48 });
    ellipse(4, -7, 16, 5.5, { fill: '#F4C47C', stroke: null, rot: 0.08 });
    X.restore();
  }

  function drawBittenPancake(x, y, s = 1, rot = 0) {
    X.save();
    X.translate(x, y);
    X.rotate(rot);
    X.scale(s, s);
    const pts = [[-18, -10], [4, -14], [24, -8], [28, 2], [20, 12], [0, 14], [-14, 10], [-10, 4], [-16, 0], [-11, -5]];
    shape(pts, { fill: '#BD7434', stroke: INK, lwPx: 2.6, smooth: 0.35 });
    X.translate(0, -3);
    shape(pts, { fill: '#E4A050', stroke: INK, lwPx: 2.4, smooth: 0.35 });
    ellipse(6, -2, 12, 5.5, { fill: '#F4C47C', stroke: null });
    X.restore();
  }

  function drawSkillet(x, y, s = 1, hasPancake = true, t = 0) {
    X.save();
    X.translate(x, y);
    X.scale(s, s);
    shape(rectPts(-64, -6, 38, 11), { fill: '#4E444D', stroke: INK, lwPx: 2.8 });
    ellipse(0, 4, 35, 13, { fill: '#372E38', stroke: INK, lwPx: 2.8 });
    ellipse(0, 0, 33, 11, { fill: '#574E5B', stroke: INK, lwPx: 2.4 });
    if (hasPancake) {
      ellipse(0, -1, 23, 7.5, { fill: '#E4A050', stroke: INK, lwPx: 2.0 });
      ellipse(-3, -2, 13, 4, { fill: '#F5C882', stroke: null });
    }
    for (let i = 0; i < 3; i++) {
      const sx = (i - 1) * 14, ph = t * 2.8 + i * 1.4;
      line([[sx, -14], [sx + Math.sin(ph) * 4, -26], [sx + Math.cos(ph) * 4, -38]],
        { stroke: 'rgba(255, 250, 240, 0.72)', lwPx: 3, smooth: true });
    }
    X.restore();
  }

  function drawSpatula(x, y, s = 1, rot = 0) {
    X.save();
    X.translate(x, y);
    X.rotate(rot);
    X.scale(s, s);
    shape(rectPts(-4, -34, 8, 36), { fill: '#7A5B4E', stroke: INK, lwPx: 2.6 });
    shape(rectPts(-15, -54, 30, 22), { fill: '#B8C0C8', stroke: INK, lwPx: 2.8 });
    line([[-6, -48], [-6, -38]], { stroke: INK, lwPx: 2.0 });
    line([[6, -48], [6, -38]], { stroke: INK, lwPx: 2.0 });
    X.restore();
  }

  function drawAngryCloud(x, y, s = 1, t = 0) {
    X.save();
    X.translate(x + Math.sin(t * 16) * 3, y + Math.cos(t * 13) * 2);
    X.scale(s, s);
    ellipse(0, 0, 44, 21, { fill: 'rgba(54, 32, 48, 0.30)', stroke: null });
    X.strokeStyle = '#382234';
    X.lineWidth = 4.2;
    X.lineCap = 'round'; X.lineJoin = 'round';
    X.beginPath();
    const pts = [[-36, 7], [-18, -12], [30, -9], [-28, 1], [34, -2], [-22, 9], [28, 7], [-12, -16], [20, -13], [-5, 11]];
    X.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) X.lineTo(pts[i][0], pts[i][1]);
    X.stroke();
    X.restore();
  }

  function drawHeartEyes(A, s, pulseAmt = 1) {
    if (!A?.eyeL || !A?.eyeR) return;
    for (const pt of [A.eyeL, A.eyeR]) {
      const r = s * 0.98 * pulseAmt;
      X.save();
      X.translate(pt[0], pt[1]);
      X.beginPath();
      X.moveTo(0, r * 0.82);
      X.bezierCurveTo(-r * 1.15, r * 0.15, -r * 1.05, -r * 0.78, -r * 0.45, -r * 0.78);
      X.bezierCurveTo(-r * 0.12, -r * 0.78, 0, -r * 0.38, 0, -r * 0.28);
      X.bezierCurveTo(0, -r * 0.38, r * 0.12, -r * 0.78, r * 0.45, -r * 0.78);
      X.bezierCurveTo(r * 1.05, -r * 0.78, r * 1.15, r * 0.15, 0, r * 0.82);
      X.closePath();
      X.fillStyle = '#E85A8B'; X.fill();
      X.strokeStyle = INK; X.lineWidth = Math.max(2.2, s * 0.12); X.stroke();
      circle(-r * 0.34, -r * 0.32, r * 0.16, { fill: 'rgba(255,255,255,0.8)', stroke: null });
      X.restore();
    }
  }

  function drawDeadpanOverlay(A, s) {
    if (!A?.eyeL || !A?.eyeR || !A?.mouth) return;
    for (const pt of [A.eyeL, A.eyeR]) {
      circle(pt[0], pt[1], s * 0.95, { fill: '#FFFDF8', stroke: INK, lwPx: clamp(s * 0.14, 2.4, 4.2) });
      circle(pt[0], pt[1], s * 0.28, { fill: INK, stroke: null });
    }
    shape(rectPts(A.mouth[0] - s * 1.1, A.mouth[1] - s * 0.42, s * 2.2, s * 0.9), { fill: '#E57AA5', stroke: null });
    line([[A.mouth[0] - s * 0.68, A.mouth[1]], [A.mouth[0] + s * 0.68, A.mouth[1]]], { stroke: INK, lwPx: clamp(s * 0.16, 2.4, 4.2) });
  }

  function drawScuffs(A, s) {
    if (!A?.center) return;
    const [cx, cy] = A.center;
    for (const [dx, dy, ang] of [[-2.3, -1.1, -0.3], [2.4, -0.6, 0.25], [-1.3, 2.1, 0.15]]) {
      X.save();
      X.translate(cx + dx * s, cy + dy * s);
      X.rotate(ang);
      line([[-s * 0.48, -s * 0.16], [s * 0.48, -s * 0.16]], { stroke: '#7D5B47', lwPx: 2.4 });
      line([[-s * 0.35, s * 0.14], [s * 0.35, s * 0.14]], { stroke: '#7D5B47', lwPx: 2.1 });
      X.restore();
    }
    X.save();
    X.translate(cx + s * 1.5, cy - s * 1.9);
    X.rotate(-0.24);
    shape(rectPts(-s * 0.95, -s * 0.38, s * 1.9, s * 0.76), { fill: '#F7DCBC', stroke: INK, lwPx: 2.2 });
    shape(rectPts(-s * 0.3, -s * 0.34, s * 0.6, s * 0.68), { fill: '#FFF5EA', stroke: null });
    X.restore();
  }

  function drawLaughTears(A, s, t) {
    if (!A?.eyeL || !A?.eyeR) return;
    const j = Math.sin(t * 18) * 3;
    for (const [pt, sd] of [[A.eyeL, -1], [A.eyeR, 1]]) {
      ellipse(pt[0] + sd * s * 1.85, pt[1] + j * 0.4, s * 0.56, s * 0.28, { fill: '#88CFEB', stroke: INK, lwPx: 2, rot: sd * 0.35 });
      ellipse(pt[0] + sd * s * 3.0, pt[1] + s * 0.55 - j * 0.5, s * 0.36, s * 0.2, { fill: '#88CFEB', stroke: INK, lwPx: 1.6, rot: sd * 0.5 });
    }
  }

  function drawSpeedLines(x0, y0, x1, y1, count = 5, col = 'rgba(255, 246, 228, 0.78)') {
    const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    X.save();
    X.strokeStyle = col; X.lineWidth = 4.5; X.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const off = (i - (count - 1) / 2) * 26;
      const trim = (i % 2) * 0.16;
      X.beginPath();
      X.moveTo(x0 + nx * off + dx * trim, y0 + ny * off + dy * trim);
      X.lineTo(x1 + nx * off - dx * trim * 0.4, y1 + ny * off - dy * trim * 0.4);
      X.stroke();
    }
    X.restore();
  }

  function drawPortal(x, y, rx, ry, variant = 'blue', t = 0, openK = 1) {
    const sc = backOut(clamp(openK));
    if (sc < 0.02) return;
    X.save();
    X.translate(x, y);
    X.scale(sc, sc);
    if (variant === 'locked') {
      ellipse(0, 0, rx, ry, { fill: '#575262', stroke: INK, lwPx: 4.5 });
      ellipse(0, 0, rx * 0.84, ry * 0.84, { fill: '#3A3444', stroke: INK, lwPx: 3.4 });
      for (let i = 0; i < 3; i++) {
        ellipse(0, 0, rx * (0.64 - i * 0.16), ry * (0.64 - i * 0.16), { fill: null, stroke: 'rgba(195, 212, 228, 0.28)', lwPx: 2.8 });
      }
      sketchCard(-rx * 0.76, -ry * 0.36, rx * 1.52, ry * 0.72, 14, { fill: '#F6EAD2', stroke: '#7A543E', lwPx: 3.8 });
      circle(0, ry * 0.18, 14, { fill: '#E8B848', stroke: INK, lwPx: 2.8 });
      circle(0, ry * 0.15, 4.5, { fill: '#34222D', stroke: null });
      shape([[-3, ry * 0.16], [3, ry * 0.16], [4.5, ry * 0.27], [-4.5, ry * 0.27]], { fill: '#34222D', stroke: null });
      label('FIND THE KEY', 0, -ry * 0.16, Math.round(rx * 0.17), INK);
      label('TO OPEN PORTAL', 0, 1, Math.round(rx * 0.16), WARM_PLUM);
      X.restore();
      return;
    }

    const isGold = variant === 'gold';
    const outer = isGold ? '#D99636' : '#3263A8';
    const mid = isGold ? '#F2C763' : '#5E98DA';
    const core = isGold ? '#FFF7D6' : '#D6EDFA';

    const g = X.createRadialGradient(0, 0, rx * 0.2, 0, 0, rx * 1.48);
    g.addColorStop(0, isGold ? 'rgba(255, 224, 122, 0.56)' : 'rgba(116, 178, 240, 0.52)');
    g.addColorStop(1, 'rgba(255, 224, 122, 0)');
    X.fillStyle = g;
    X.beginPath(); X.ellipse(0, 0, rx * 1.48, ry * 1.42, 0, 0, Math.PI * 2); X.fill();

    ellipse(0, 0, rx, ry, { fill: outer, stroke: INK, lwPx: 4.5 });
    ellipse(0, 0, rx * 0.78, ry * 0.78, { fill: mid, stroke: null });
    ellipse(0, 0, rx * 0.48, ry * 0.48, { fill: core, stroke: null });

    X.strokeStyle = isGold ? '#FFFBEB' : '#EBF6FF';
    X.lineWidth = 4.4; X.lineCap = 'round';
    for (let k = 0; k < 4; k++) {
      X.beginPath();
      const a0 = k * (Math.PI / 2) + t * (isGold ? 3.8 : 3.2);
      for (let step = 0; step <= 24; step++) {
        const u = step / 24, ang = a0 + u * 3.8, rFrac = 0.16 + u * 0.76;
        const px = Math.cos(ang) * rx * rFrac, py = Math.sin(ang) * ry * rFrac;
        if (step === 0) X.moveTo(px, py); else X.lineTo(px, py);
      }
      X.stroke();
    }
    for (let i = 0; i < 7; i++) {
      const a = i * (TAU / 7) + t * 1.1;
      drawSparkle(Math.cos(a) * rx * 1.08, Math.sin(a) * ry * 1.06, 12 + 4 * Math.sin(t * 5 + i), '#FFFDF5', 0.92);
    }
    X.restore();
  }

  function drawRainbowHeart(x, y, r = 90, t = 0) {
    const pulse = 1 + 0.05 * Math.sin(t * 5.2);
    const drawH = sc => {
      const rr = r * sc;
      X.beginPath();
      X.moveTo(0, rr * 0.85);
      X.bezierCurveTo(-rr * 1.2, rr * 0.16, -rr * 1.12, -rr * 0.82, -rr * 0.48, -rr * 0.82);
      X.bezierCurveTo(-rr * 0.14, -rr * 0.82, 0, -rr * 0.42, 0, -rr * 0.32);
      X.bezierCurveTo(0, -rr * 0.42, rr * 0.14, -rr * 0.82, rr * 0.48, -rr * 0.82);
      X.bezierCurveTo(rr * 1.12, -rr * 0.82, rr * 1.2, rr * 0.16, 0, rr * 0.85);
      X.closePath();
    };
    X.save();
    X.translate(x, y);
    X.scale(pulse, pulse);
    ['#E57396', '#E8A55A', '#F2D674', '#7AB87A', '#73B2D9', '#B28AC9'].forEach((col, i) => {
      drawH(1 - i * 0.13);
      X.fillStyle = col; X.fill();
      if (i === 0) { X.strokeStyle = INK; X.lineWidth = 5; X.lineJoin = 'round'; X.stroke(); }
    });
    circle(-r * 0.36, -r * 0.34, r * 0.13, { fill: 'rgba(255,255,255,0.75)', stroke: null });
    X.restore();
  }

  function drawCartoonBear(x, y, s, t) {
    const bob = Math.abs(Math.sin(t * 11)) * 18 * s;
    const stride = Math.sin(t * 11);
    X.save();
    X.translate(x, y - bob);
    X.scale(s, s);
    ellipse(0, 12 + bob / s, 110, 22, { fill: 'rgba(48, 24, 38, 0.24)', stroke: null });
    ellipse(-44 + stride * 24, -14, 34, 24, { fill: '#6E4630', stroke: INK, lwPx: 4.2, rot: stride * 0.3 });
    ellipse(44 - stride * 24, -14, 34, 24, { fill: '#6E4630', stroke: INK, lwPx: 4.2, rot: -stride * 0.3 });
    ellipse(0, -108, 108, 96, { fill: '#8B5A3C', stroke: INK, lwPx: 4.6 });
    ellipse(12, -92, 62, 56, { fill: '#BA8862', stroke: null });
    ellipse(-98, -118, 42, 24, { fill: '#8B5A3C', stroke: INK, lwPx: 4.2, rot: 0.45 + stride * 0.25 });
    ellipse(104, -124, 44, 24, { fill: '#8B5A3C', stroke: INK, lwPx: 4.2, rot: -0.35 - stride * 0.25 });
    circle(-56, -214, 28, { fill: '#8B5A3C', stroke: INK, lwPx: 4.2 });
    circle(-56, -214, 15, { fill: '#C99670', stroke: null });
    circle(56, -214, 28, { fill: '#8B5A3C', stroke: INK, lwPx: 4.2 });
    circle(56, -214, 15, { fill: '#C99670', stroke: null });
    ellipse(0, -178, 76, 66, { fill: '#8B5A3C', stroke: INK, lwPx: 4.6 });
    ellipse(16, -162, 36, 26, { fill: '#DBB08B', stroke: INK, lwPx: 3.2 });
    ellipse(20, -172, 14, 9, { fill: '#352028', stroke: null });
    ellipse(18, -148, 22, 14, { fill: '#75293D', stroke: INK, lwPx: 3.0 });
    circle(-14, -188, 9, { fill: '#352028', stroke: null });
    circle(32, -188, 9, { fill: '#352028', stroke: null });
    circle(-17, -191, 3, { fill: '#FFFFFF', stroke: null });
    circle(29, -191, 3, { fill: '#FFFFFF', stroke: null });
    line([[-30, -206], [-2, -196]], { stroke: INK, lwPx: 5.0 });
    line([[48, -206], [20, -196]], { stroke: INK, lwPx: 5.0 });
    X.restore();
  }

  // ============================================================================
  // SHOT 1 (0–15s): Cover Title Splash & Animated Storybook Character Bios
  // ============================================================================
  function shot01_title_and_bios(t, lt) {
    if (lt < 5.5) {
      drawBackdrop(IMG.bg_adventure, {
        zoom: lerp(1.01, 1.07, easeInOut(lt / 5.5)),
        panX: lerp(-18, 16, easeInOut(lt / 5.5)),
      });

      // Glowing blue storybook diamond crest embedded in the golden dirt clearing!
      const px = W / 2, py = 860;
      X.save();
      const g = X.createRadialGradient(px, py, 10, px, py, 115);
      g.addColorStop(0, 'rgba(130, 214, 248, 0.56)');
      g.addColorStop(1, 'rgba(130, 214, 248, 0)');
      X.fillStyle = g;
      X.beginPath(); X.arc(px, py, 115, 0, Math.PI * 2); X.fill();
      shape([[px, py - 74], [px + 54, py], [px, py + 74], [px - 54, py]], { fill: '#6CC4EA', stroke: '#2B5580', lwPx: 4.5 });
      shape([[px, py - 42], [px + 30, py], [px, py + 42], [px - 30, py]], { fill: '#E8F8FF', stroke: null });
      X.restore();

      drawStoryPal('eve', 730, 905, 25, {
        t, eyes: 'wide', brows: 'worried', restMouth: 'o', lookX: 0.25, hat: true, bounce: 0.35, sway: 0.3, armL: 0.5, armR: -0.45,
      });
      drawStoryPal('zelie', 1190, 910, 23, {
        t, eyes: 'open', restMouth: 'grin', bounce: 0.65, sway: 0.4, giggle: 0.35, armL: 0.35, armR: -0.65,
      });

      const tk = backOut(seg(lt, 0.25, 1.05)) * (1 - easeIn(seg(lt, 4.9, 5.5)));
      if (tk > 0.02) {
        X.save();
        X.translate(W / 2, 168);
        X.scale(0.88 + 0.12 * tk, 0.88 + 0.12 * tk);
        X.globalAlpha = clamp(tk);
        rrect(-465, -86, 938, 178, 30, { fill: 'rgba(54, 28, 42, 0.22)' });
        sketchCard(-470, -92, 940, 178, 30, { fill: 'rgba(253, 246, 232, 0.94)', stroke: '#B8843F', lwPx: 4 });
        drawSparkle(-430, -52, 11, '#C9903F', 0.85);
        drawSparkle(430, -52, 11, '#C9903F', 0.85);
        label('THE ADVENTURE', 0, -18, 76, '#395A82', '#FFFDF8', 8);
        label('Palm Pals Adventures #1  ·  Storybook Edition  ·  By Jenna Safadi', 0, 52, 24, '#7A465C', null, 0, 'center', 'Georgia, serif', 'italic 600');
        X.restore();
      }
      storybookFinish(t, { beamStrength: 0.95 });
      return;
    }

    // Storybook Character Bio Pages (5.5–10.2s Eve · 10.2–15.0s Zelie)
    const isEve = lt < 10.2;
    const segT = isEve ? lt - 5.5 : lt - 10.2;
    const pop = backOut(seg(segT, 0, 0.55));

    // Soft painted parchment-pastel storybook backdrop
    const bg = X.createLinearGradient(0, 0, W, H);
    if (isEve) { bg.addColorStop(0, '#DCEAEF'); bg.addColorStop(1, '#F6EFE1'); }
    else { bg.addColorStop(0, '#F0DCE5'); bg.addColorStop(1, '#F8EFE3'); }
    X.fillStyle = bg; X.fillRect(0, 0, W, H);

    // Ornate double storybook page border
    sketchCard(54, 48, W - 108, H - 96, 28, { fill: null, stroke: isEve ? '#8AB2C2' : '#CFA0B4', lwPx: 4 });
    for (let i = 0; i < 12; i++) {
      const sx = 120 + hash(i * 5.3 + (isEve ? 1 : 9)) * (W - 240);
      const sy = 140 + hash(i * 7.7 + (isEve ? 2 : 8)) * (H - 280) + Math.sin(t * 2 + i) * 14;
      drawSparkle(sx, sy, 14 + (i % 3) * 6, isEve ? '#D9A64C' : '#D47B9C', 0.65);
    }

    // Circular gouache portrait medallion
    circle(W * 0.5, H * 0.56, 315 * (0.92 + 0.08 * pop), { fill: '#FFFDF7', stroke: isEve ? '#73B2D4' : '#DD8AA8', lwPx: 11 });
    circle(W * 0.5, H * 0.56, 298 * (0.92 + 0.08 * pop), { fill: null, stroke: '#D9AE68', lwPx: 2.5 });

    const anchors = {};
    if (isEve) {
      anchors.eve = drawStoryPal('eve', W * 0.5, H * 0.75, 42 * (0.82 + 0.18 * pop), {
        t, restMouth: 'grin', bounce: 0.55, sway: 0.3, armL: 0.35, armR: -0.75 + Math.sin(t * 10) * 0.28,
      });
    } else {
      anchors.zelie = drawStoryPal('zelie', W * 0.5, H * 0.77, 38 * (0.82 + 0.18 * pop), {
        t, eyes: segT > 2.2 ? 'happy' : 'open', restMouth: 'laugh',
        bounce: 0.85, giggle: 0.85, armL: 0.45 + Math.sin(t * 11) * 0.22, armR: -0.82 + Math.cos(t * 11) * 0.22,
      });
    }

    storyBanner(isEve ? 'EVE EARTH  ·  10 years old' : 'ZELIE PINK LEMONADE  ·  6 years old', W * 0.5, 132, pop, '#FDF6E8', INK, 38);
    storybookFinish(t, { beamStrength: 0.45, vignette: 0.18 });
    showBubbles(t, anchors, {
      eve: { x: 1380, y: 390, size: 34, maxW: 480 },
      zelie: { x: 1390, y: 380, size: 32, maxW: 500 },
    });
  }

  // ============================================================================
  // SHOT 2 (15–30s): Starry Night → Morning Sunlight Wake-Up & Pancake Dash
  // ============================================================================
  function shot02_wakeup(t, lt) {
    const sunrise = easeInOut(seg(lt, 4.2, 6.2));
    const zoom = lerp(1.01, 1.07, easeInOut(seg(lt, 0, 10))) - easeInOut(seg(lt, 11.5, 15)) * 0.04;
    const panX = lerp(-14, 14, easeInOut(lt / 15));

    // Seamless storybook night-to-morning cross-fade between our two matching bedroom plates!
    drawBackdrop(IMG.bg_night, { zoom, panX });
    if (sunrise > 0.01) drawBackdrop(IMG.bg_day, { zoom, panX, alpha: sunrise });

    const anchors = {};
    const inBed = lt < 11.0;

    if (inBed) {
      const yawn = seg(lt, 5.2, 7.6);
      const sniff = seg(lt, 8.6, 10.6);
      const stretch = Math.sin(yawn * Math.PI);
      const sleepyEyes = lt < 5.0 ? 'closed' : lt < 7.8 ? 'sleepy' : sniff > 0.2 ? 'sparkle' : 'open';
      const restM = lt < 5.0 ? 'smile' : lt < 7.2 ? 'O' : 'grin';

      // Snuggled right on top of the painted bed pillow at (575, 650)!
      anchors.eve = drawStoryPal('eve', 575, 650 - stretch * 18, 22, {
        t, night: sunrise < 0.45,
        eyes: sleepyEyes, restMouth: restM,
        noFeet: true, noArms: lt < 4.9, noShadow: true,
        armL: 0.3 + stretch * 0.75, armR: -0.3 - stretch * 0.75,
        emote: lt < 4.8 ? 'zzz' : sniff > 0.35 ? 'spark' : undefined,
        emoteK: lt < 4.8 ? 1 : sniff,
      });

      // Soft matching painted patchwork blanket fold tucked gently over Eve's lower tummy
      X.save();
      rrect(510, 626, 178, 42, 18, { fill: sunrise < 0.5 ? '#7BA2BC' : '#9CC4D6', stroke: INK, lwPx: 2.2 });
      rrect(516, 626, 166, 14, 10, { fill: sunrise < 0.5 ? '#C4D2D8' : '#ECF2F0', stroke: '#6A5B6B', lwPx: 1.5 });
      X.restore();
    } else {
      // Hops right off the bed onto the cozy plum rug and rockets out the right door!
      const hop = seg(lt, 11.0, 12.6);
      const dash = easeIn(seg(lt, 13.0, 14.9));
      const ex = lerp(690, 920, easeInOut(hop)) + dash * 960;
      const ey = lerp(740, 945, easeInOut(hop));
      const jump = Math.sin(hop * Math.PI) * 3.0 + (dash > 0.05 ? Math.abs(Math.sin(t * 22)) * 0.9 : 0);

      anchors.eve = drawStoryPal('eve', ex, ey, 24, {
        t, eyes: dash > 0.1 ? 'happy' : 'sparkle', restMouth: 'grin',
        jump, rot: dash * 0.22, bounce: 0.6, armL: 0.75, armR: -0.75,
      });
      if (dash > 0.08) drawSpeedLines(ex - 360, ey - 90, ex - 70, ey - 90, 5);
    }

    // Floating warm golden pancake aroma ribbons drifting in from the right bedroom door!
    if (lt > 7.8 && lt < 13.4) {
      const wk = seg(lt, 7.8, 8.8) * (1 - seg(lt, 12.6, 13.4));
      X.save();
      X.globalAlpha = 0.78 * wk;
      for (let i = 0; i < 3; i++) {
        const oy = 470 + i * 48, ph = t * 3.5 + i;
        line([
          [1690, oy + Math.sin(ph) * 16],
          [1350, oy - 24 + Math.cos(ph) * 22],
          [980, oy - 12 + Math.sin(ph + 1) * 18],
          [730, oy + 14 + Math.cos(ph + 0.5) * 14],
        ], { stroke: '#E9B14C', lwPx: 7, smooth: true });
      }
      X.restore();
    }

    if (lt >= 5.3 && lt <= 7.2) storyBurst('YAWN!', 840, 390, 34, '#4E82B5', lt - 5.3, -0.06);
    if (lt >= 13.3 && lt <= 14.8) storyBurst('ZOOM!', 1020, 440, 40, OCHRE, lt - 13.3, 0.08);

    storybookFinish(t, { beamStrength: lerp(0.30, 0.95, sunrise), vignette: lerp(0.36, 0.24, sunrise) });
    showBubbles(t, anchors, { eve: { x: 960, y: 295, maxW: 520 } });
  }

  // ============================================================================
  // SHOT 3 (30–47s): Sizzling Pancakes, High Flip Toss & Doorbell!
  // ============================================================================
  function shot03_pancakes_and_doorbell(t, lt) {
    drawBackdrop(IMG.bg_kitchen, {
      zoom: lerp(1.01, 1.07, easeInOut(seg(lt, 0, 12))),
      panX: lerp(-12, 14, easeInOut(lt / 17)),
    });

    // Sizzling skillet sitting on the dark painted stove once Dad zooms off (`lt >= 15.8`)
    if (lt >= 15.8) drawSkillet(655, 470, 1.55, true, t);

    const anchors = {};
    const eveIn = easeOut(seg(lt, 0, 0.9));
    const eveX = lerp(-180, 1185, eveIn);
    const dadZoom = easeIn(seg(lt, 15.4, 16.9));
    const dadX = 765 + dadZoom * 1280;
    const tossPhase = seg(lt, 6.2, 8.8);
    const tossArc = tossPhase > 0 && tossPhase < 1 ? Math.sin(tossPhase * Math.PI) : 0;
    const ding = lt >= 11.0;

    anchors.eve_dad = drawStoryPal('eve_dad', dadX, 900, 29, {
      t,
      eyes: ding && lt < 15.2 ? 'happy' : tossArc > 0.1 ? 'happy' : 'open',
      restMouth: ding ? 'grin' : 'smile',
      bounce: 0.35, sway: 0.25, rot: dadZoom * 0.22,
      armL: 0.22, armR: -0.38 - tossArc * 0.65,
      spatula: ding && lt < 15.6,
    });
    if (!ding && anchors.eve_dad.handR) {
      drawSkillet(anchors.eve_dad.handR[0] + 62, anchors.eve_dad.handR[1] - 10, 1.65, tossArc < 0.04, t);
    }

    anchors.eve = drawStoryPal('eve', eveX, 925, 25, {
      t,
      eyes: ding ? 'open' : tossPhase > 0.1 ? 'sparkle' : 'open',
      brows: ding && lt > 13.5 ? 'worried' : 'none',
      restMouth: ding && lt > 13.5 ? 'flat' : 'grin',
      lookX: ding ? -0.3 : -0.65,
      lookY: tossArc > 0.1 ? -0.65 : 0,
      bounce: 0.45, jump: (1 - eveIn) * 0.8,
      armL: 0.55, armR: -0.35,
    });

    if (tossArc > 0.01) {
      drawPancake(835, 620 - tossArc * 340, 1.85, tossPhase * TAU * 1.5, 1);
    }
    if (dadZoom > 0.08) drawSpeedLines(dadX - 360, 770, dadX - 70, 770, 5);

    if (lt >= 11.0 && lt <= 12.6) storyBurst('DING DONG!', 1510, 260, 34, OCHRE, lt - 11.0, 0.06);
    if (lt >= 6.4 && lt <= 8.5) storyBanner('Up and down!', 920, 130, seg(lt, 6.4, 6.8) * (1 - seg(lt, 8.1, 8.5)));

    storybookFinish(t, { beamStrength: 0.9 });
    showBubbles(t, anchors, {
      eve: { x: 1320, y: 500, maxW: 480 },
      eve_dad: { x: 560, y: 450, maxW: 480 },
    });
  }

  // ============================================================================
  // SHOT 4 (47–65s): Sneaking a Pancake Bite, Heart Eyes Daydream & "Shoot!"
  // ============================================================================
  function shot04_sneak_pancake(t, lt) {
    const inDream = lt >= 8.5 && lt < 13.5;
    const snap = lt >= 13.5;

    drawBackdrop(IMG.bg_kitchen, {
      zoom: lerp(1.06, 1.14, easeInOut(seg(lt, 0, 7))) - (snap ? 0.05 : 0),
      panX: lerp(35, 85, easeInOut(seg(lt, 0, 5))),
    });
    if (lt < 4.8) drawSkillet(695, 480, 1.65, lt < 4.6, t);

    const anchors = {};

    if (inDream) {
      // Soft rose-parchment storybook daydream haze + fluffy hand-painted cloud!
      X.save();
      X.fillStyle = 'rgba(248, 228, 236, 0.86)';
      X.fillRect(0, 0, W, H);
      for (let i = 0; i < 10; i++) {
        const hx = 160 + hash(i * 4.3) * (W - 320);
        const hy = H - ((t * 72 + i * 165) % (H + 140));
        label('♥', hx, hy, 28, 'rgba(222, 114, 146, 0.45)');
      }
      for (const [cx, cy, rx, ry] of [[W * 0.5, H * 0.48, 460, 225], [W * 0.31, H * 0.50, 220, 158], [W * 0.69, H * 0.50, 220, 158], [W * 0.5, H * 0.34, 265, 138]]) {
        ellipse(cx, cy, rx, ry, { fill: '#FFFDF7', stroke: '#DA9BB2', lwPx: 5 });
      }
      const b = Math.abs(Math.sin(t * 5.2));
      drawPancake(W * 0.59, H * 0.50 - b * 36, 3.2, Math.sin(t * 4) * 0.08, 2);
      anchors.eve = drawStoryPal('eve', W * 0.38, H * 0.64, 30, {
        t, eyes: 'open', restMouth: 'laugh', jump: b * 1.4, armL: 0.75, armR: -0.75,
        noShadow: true, heartEyes: true, heartPulse: 1 + 0.1 * Math.sin(t * 11),
      });
      X.restore();
    } else {
      const creep = easeInOut(seg(lt, 0, 4.4));
      const dashOut = easeIn(seg(lt, 16.5, 17.9));
      const ex = lerp(1120, 815, creep) + dashOut * 1240;
      const flipMoment = lt >= 4.7 && lt < 6.7;
      const munchMoment = lt >= 6.7 && lt < 8.5;
      const shoveMoment = lt >= 14.5 && lt < 16.8;

      anchors.eve = drawStoryPal('eve', ex, 915, 28, {
        t,
        eyes: flipMoment || snap ? 'wide' : munchMoment ? 'happy' : 'open',
        brows: flipMoment ? 'up' : snap ? 'worried' : 'none',
        restMouth: flipMoment ? 'o' : munchMoment || shoveMoment ? 'O' : 'smile',
        lookX: flipMoment ? -0.65 : snap ? 0.75 : -0.55,
        bounce: 0.4, rot: dashOut * 0.22,
        armL: flipMoment ? 0.15 : shoveMoment ? 0.7 : 0.35,
        armR: flipMoment ? -0.55 : shoveMoment ? -0.85 : -0.35,
        jump: dashOut > 0.05 ? Math.abs(Math.sin(t * 22)) * 0.7 : 0,
      });

      if (flipMoment && anchors.eve.handL) {
        drawFloppyPancake(anchors.eve.handL[0] - 12, anchors.eve.handL[1] + 8, 1.65);
      } else if ((munchMoment || shoveMoment) && anchors.eve.mouth) {
        drawBittenPancake(anchors.eve.mouth[0] + 14, anchors.eve.mouth[1], 1.55, -0.14);
        for (let i = 0; i < 4; i++) {
          const cx = anchors.eve.mouth[0] + (i - 1.5) * 32 + Math.sin(t * 18 + i) * 10;
          const cy = anchors.eve.mouth[1] - 16 - (i % 2) * 18;
          circle(cx, cy, 5.5, { fill: '#E4A050', stroke: INK, lwPx: 1.8 });
        }
      }
      if (dashOut > 0.08) drawSpeedLines(ex - 340, 795, ex - 60, 795, 5);
    }

    if (lt >= 13.4 && lt < 15.8) anchors.eve_dad = { mouth: [W - 40, 260] };
    if (lt >= 4.8 && lt <= 6.2) storyBurst('FLIP!', 690, 470, 38, OCHRE, lt - 4.8, -0.08);
    if (lt >= 6.8 && lt <= 8.2) storyBurst('MUNCH!', 980, 410, 40, TERRACOTTA, lt - 6.8, 0.07);

    storybookFinish(t, { beamStrength: inDream ? 0.4 : 0.9 });
    showBubbles(t, anchors, {
      eve: { x: inDream ? 1020 : 1090, y: inDream ? 210 : 480, maxW: 520 },
      eve_dad: { x: 1520, y: 240, maxW: 500 },
    });
  }

  // ============================================================================
  // SHOT 5 (65–82s): Meeting the "Enemy" Zelie & Rival Glare-Off!
  // ============================================================================
  function shot05_meet_enemy(t, lt) {
    const dadsLeave = easeInOut(seg(lt, 9.2, 11.2));
    const zoomIn = easeInOut(seg(lt, 10.6, 13.0));
    // Zoom >= 1.07 cleanly crops the thin paper margin of bg_entryway.jpg!
    drawBackdrop(IMG.bg_entryway, { zoom: lerp(1.07, 1.15, zoomIn), panX: lerp(0, -10, zoomIn) });

    const stare = lt >= 10.2;
    const eveX = lerp(475, 690, zoomIn);
    const zelieX = lerp(1415, 1235, zoomIn);
    const floorY = 930;

    // Dramatic pulsing terracotta spotlight ring around Zelie during reveal (67.2–70.6s)!
    const spotK = seg(lt, 2.2, 2.6) * (1 - seg(lt, 5.2, 5.7));
    if (spotK > 0.02) {
      X.save();
      X.globalAlpha = spotK;
      circle(zelieX, floorY - 115, 195 * (1 + 0.05 * Math.sin(t * 14)), {
        fill: 'rgba(248, 220, 128, 0.26)', stroke: TERRACOTTA, lwPx: 6, dash: [18, 10],
      });
      X.restore();
    }

    const anchors = {};
    const palScale = lerp(25, 29, zoomIn);

    anchors.eve = drawStoryPal('eve', eveX, floorY, palScale, {
      t,
      eyes: lt < 10.2 ? 'wide' : 'open',
      brows: stare ? 'angry' : lt > 2.2 ? 'worried' : 'none',
      restMouth: stare ? 'frown' : 'flat',
      lookX: 0.8, bounce: 0.25, armL: stare ? 0.45 : 0.2, armR: stare ? -0.55 : -0.2,
    });

    if (dadsLeave < 0.98) {
      const shift = dadsLeave * -1050;
      anchors.eve_dad = drawStoryPal('eve_dad', 820 + shift, floorY - 12, 28, {
        t, eyes: 'happy', restMouth: 'grin', bounce: 0.35, armL: 0.22, armR: -0.45,
      });
      anchors.zelie_papa = drawStoryPal('zelie_papa', 1115 + shift, floorY - 12, 27, {
        t, eyes: 'open', restMouth: 'smile', bounce: 0.35, armL: 0.2, armR: -0.25,
      });
    }

    anchors.zelie = drawStoryPal('zelie', zelieX, floorY, palScale * 0.94, {
      t,
      eyes: stare ? 'wide' : 'open',
      brows: stare ? 'angry' : 'none',
      restMouth: stare ? 'frown' : 'smile',
      lookX: stare ? -0.85 : -0.25, bounce: stare ? 0.5 : 0.35,
      armL: stare ? 0.65 : 0.22, armR: stare ? -0.55 : -0.22,
    });

    storybookFinish(t, { beamStrength: 0.85 });
    showBubbles(t, anchors, {
      eve: { x: 520, y: 465, maxW: 500 },
      zelie: { x: 1380, y: 465, maxW: 500 },
      eve_dad: { x: 760, y: 390, maxW: 460 },
      zelie_papa: { x: 1180, y: 390, maxW: 480 },
    });
  }

  // ============================================================================
  // SHOT 6 (82–101s): Rival Showdown, Angry Clouds & Warp-Speed Breakfast Table!
  // ============================================================================
  function shot06_showdown_and_breakfast(t, lt) {
    const atTable = lt >= 11.0;
    const anchors = {};

    if (!atTable) {
      const shout = lt >= 4.4 && lt < 7.6;
      const eveZoom = easeIn(seg(lt, 9.0, 10.6));
      const sx = shout ? Math.sin(t * 58) * 7 : 0;
      const sy = shout ? Math.cos(t * 64) * 5 : 0;

      drawBackdrop(IMG.bg_entryway, { zoom: shout ? 1.17 : 1.13, shakeX: sx, shakeY: sy });

      const ex = 695 + eveZoom * 1380;
      anchors.eve = drawStoryPal('eve', ex, 935, 29, {
        t,
        eyes: eveZoom > 0.05 ? 'sparkle' : 'open',
        brows: lt < 7.6 ? 'angry' : 'none',
        restMouth: shout ? 'O' : eveZoom > 0.05 ? 'grin' : 'frown',
        lookX: 0.8, rot: shout ? 0.1 : eveZoom * 0.24,
        armL: shout ? 0.8 : 0.65, armR: shout ? -0.9 : -0.6,
        angryCloud: lt < 7.5, bounce: 0.7,
      });

      anchors.zelie = drawStoryPal('zelie', 1235, 935, 27, {
        t,
        eyes: lt >= 8.5 ? 'wide' : 'open',
        brows: lt < 7.6 ? 'angry' : 'up',
        restMouth: shout ? 'O' : lt >= 8.5 ? 'o' : 'frown',
        lookX: lt >= 8.5 ? 0.6 : -0.8, rot: shout ? -0.1 : 0,
        armL: shout ? 0.9 : 0.45, armR: shout ? -0.8 : -0.35,
        angryCloud: lt < 7.5, bounce: 0.6,
      });

      if (eveZoom > 0.08) drawSpeedLines(ex - 360, 810, ex - 70, 810, 5);
      if (lt >= 7.5 && lt < 9.8) anchors.eve_dad = { mouth: [W - 40, 250] };

      storybookFinish(t, { beamStrength: 0.85 });
      showBubbles(t, anchors, {
        eve: { x: 540, y: 440, maxW: 500 },
        zelie: { x: 1380, y: 440, maxW: 500 },
        eve_dad: { x: 1520, y: 240, maxW: 500 },
      });
      return;
    }

    // 93–101s: Storybook Breakfast Table — NOM NOM NOM & "Done! Going to my room!"
    const tblT = lt - 11.0;
    const eveDone = easeIn(seg(tblT, 6.2, 7.8));
    drawBackdrop(IMG.bg_kitchen, {
      zoom: lerp(1.01, 1.05, easeInOut(tblT / 8)),
      panX: lerp(-10, 14, easeInOut(tblT / 8)),
    });

    // Cozy hand-painted wooden chairs behind the breakfast table
    const seats = [480, 800, 1120, 1440];
    seats.forEach((sx, idx) => {
      const tilt = idx === 3 && eveDone > 0.08 ? -0.28 * easeOut(seg(tblT, 6.3, 7.0)) : 0;
      X.save();
      X.translate(sx, 955);
      X.rotate(tilt);
      sketchCard(-66, -242, 132, 128, 14, { fill: '#9E6E4A', stroke: INK, lwPx: 3.4 });
      rrect(-60, -114, 22, 114, 4, { fill: '#7F5336', stroke: INK, lwPx: 2.8 });
      rrect(38, -114, 22, 114, 4, { fill: '#7F5336', stroke: INK, lwPx: 2.8 });
      X.restore();
    });

    // All 4 Palm Pals seated cleanly behind the wooden breakfast table!
    anchors.zelie = drawStoryPal('zelie', 480, 835, 24, {
      t, eyes: 'happy', restMouth: 'smile', noFeet: true, noShadow: true, bounce: 0.35,
    });
    anchors.zelie_papa = drawStoryPal('zelie_papa', 800, 845, 27, {
      t, eyes: 'happy', restMouth: 'smile', lookX: tblT > 5.2 ? 0.7 : 0, noFeet: true, noShadow: true, bounce: 0.25,
    });
    anchors.eve_dad = drawStoryPal('eve_dad', 1120, 845, 28, {
      t, eyes: tblT < 5.2 ? 'wide' : 'happy', brows: tblT < 5.2 ? 'worried' : 'none',
      restMouth: 'open', lookX: tblT < 5.2 ? 0.8 : -0.7, noFeet: true, noShadow: true, bounce: 0.3,
    });
    if (eveDone < 0.98) {
      const nom = tblT < 5.6;
      anchors.eve = drawStoryPal('eve', 1440 + eveDone * 820, 835, 25, {
        t, eyes: 'happy', restMouth: nom ? (Math.sin(t * 24) > 0 ? 'O' : 'grin') : 'grin',
        sq: nom ? 0.1 * Math.sin(t * 20) : 0, rot: eveDone * 0.2,
        armL: nom ? 0.75 + Math.sin(t * 22) * 0.2 : 0.5,
        armR: nom ? -0.75 - Math.sin(t * 22) * 0.2 : -0.5,
        noFeet: eveDone < 0.05, noShadow: true,
      });
    }

    // Painterly wooden breakfast table & plates of golden pancakes in front!
    rrect(280, 965, 1360, 26, 12, { fill: 'rgba(48, 24, 38, 0.24)' });
    rrect(325, 868, 42, 118, 6, { fill: '#8B5B3B', stroke: INK, lwPx: 3.4 });
    rrect(1553, 868, 42, 118, 6, { fill: '#8B5B3B', stroke: INK, lwPx: 3.4 });
    sketchCard(278, 826, 1364, 46, 12, { fill: '#C9905B', stroke: INK, lwPx: 4 });
    seats.forEach((px, idx) => {
      ellipse(px, 824, 78, 18, { fill: '#FCF6EA', stroke: INK, lwPx: 2.6 });
      const stack = idx === 3 ? (tblT < 2.5 ? 3 : tblT < 4.5 ? 1 : 0) : 2;
      if (stack > 0) drawPancake(px, 814, 1.08, 0, stack);
    });

    if (eveDone > 0.08) drawSpeedLines(1440 + eveDone * 820 - 300, 740, 1440 + eveDone * 820 - 60, 740, 4);
    if (tblT > 0.6 && tblT < 4.6) storyBurst('NOM NOM NOM!', 1580, 315, 28, OCHRE, (tblT - 0.6) % 1.4, 0.08);

    storybookFinish(t, { beamStrength: 0.85 });
    showBubbles(t, anchors, {
      zelie_papa: { x: 640, y: 400, maxW: 460 },
      eve_dad: { x: 1120, y: 390, maxW: 520 },
      eve: { x: 1410, y: 420, maxW: 500 },
    });
  }

  // ============================================================================
  // SHOT 7 (101–120s): Mysterious Button → Swirling Blue Portal & Zelie's Leap!
  // ============================================================================
  function shot07_blue_portal(t, lt) {
    const portalOpen = seg(lt, 4.3, 5.4);
    const slapAge = lt - 11.4;
    const shake = slapAge > 0 && slapAge < 0.45 ? 12 * (1 - slapAge / 0.45) : 0;

    drawBackdrop(IMG.bg_day, {
      zoom: 1.03 + (portalOpen > 0.1 ? 0.025 * Math.sin(t * 3) : 0),
      panX: lerp(-12, 16, easeInOut(lt / 19)),
      shakeX: Math.sin(t * 60) * shake,
      shakeY: Math.cos(t * 54) * shake * 0.7,
    });

    // Mysterious glowing storybook portal button pedestal on the left!
    const bx = 560, by = 925;
    const pressed = lt >= 3.2;
    sketchCard(bx - 56, by - 116, 112, 116, 10, { fill: '#6E7585', stroke: INK, lwPx: 3.4 });
    ellipse(bx, by - (pressed ? 116 : 128), 38, 16, { fill: '#4280CE', stroke: INK, lwPx: 3.0 });
    if (pressed && lt < 5.0) {
      const g = X.createRadialGradient(bx, by - 122, 8, bx, by - 122, 82);
      g.addColorStop(0, 'rgba(110, 178, 255, 0.56)');
      g.addColorStop(1, 'rgba(110, 178, 255, 0)');
      X.fillStyle = g;
      X.beginPath(); X.arc(bx, by - 122, 82, 0, Math.PI * 2); X.fill();
    }

    // Swirling cobalt-blue portal hovering over the sunlit plum rug!
    const px = 1365, py = 745;
    if (portalOpen > 0.01) drawPortal(px, py, 190, 232, 'blue', t, portalOpen);

    const anchors = {};
    const eveDive = easeIn(seg(lt, 17.5, 18.85));
    const evePush = slapAge > 0 && slapAge < 2.2 ? Math.sin(Math.min(1, slapAge / 0.6) * Math.PI) * -95 : 0;
    const eveX = lerp(740, px, eveDive) + evePush;
    const eveY = 935 - Math.sin(eveDive * Math.PI) * 190;
    const eveScale = 26 * (1 - easeIn(seg(lt, 18.2, 18.9)) * 0.85);

    if (lt < 18.9) {
      anchors.eve = drawStoryPal('eve', eveX, eveY, eveScale, {
        t,
        eyes: lt > 14.5 ? 'open' : portalOpen > 0.1 ? 'wide' : 'open',
        brows: lt > 14.5 ? 'angry' : portalOpen > 0.1 ? 'up' : 'none',
        restMouth: lt > 14.5 || portalOpen > 0.1 ? 'O' : 'smile',
        lookX: 0.75,
        rot: eveDive * 1.1 + (evePush < -10 ? -0.25 : 0),
        armL: lt >= 2.8 && lt < 4.2 ? 0.95 : 0.55,
        armR: -0.7, bounce: 0.4,
      });
    }

    if (lt >= 9.4 && lt < 14.7) {
      const runIn = easeInOut(seg(lt, 9.4, 12.6));
      const leap = easeInOut(seg(lt, 12.6, 14.5));
      const zx = lerp(-120, 990, runIn) + leap * (px - 990);
      const zy = 945 - Math.sin(leap * Math.PI) * 230;
      const zScale = 24 * (1 - easeIn(seg(lt, 13.8, 14.65)) * 0.88);
      anchors.zelie = drawStoryPal('zelie', zx, zy, zScale, {
        t, eyes: 'sparkle', restMouth: 'laugh', rot: leap * 0.85 + 0.12, giggle: 0.8, armL: 0.85, armR: -0.85,
      });
    } else if (lt >= 14.7 && lt < 15.8) {
      anchors.zelie = { mouth: [px, py - 45] };
    }

    if (eveDive > 0.1) drawSpeedLines(px - 360, py, px - 60, py, 5, 'rgba(130, 195, 255, 0.82)');
    if (lt >= 3.2 && lt <= 4.3) storyBurst('CLICK!', bx + 40, by - 210, 32, OCHRE, lt - 3.2, -0.06);
    if (lt >= 11.4 && lt <= 12.6) storyBurst('SLAP!', 920, 520, 40, TERRACOTTA, lt - 11.4, 0.09);

    storybookFinish(t, { beamStrength: 0.85 });
    if (lt >= 18.4) {
      X.fillStyle = `rgba(255, 252, 244, ${clamp(seg(lt, 18.4, 18.95))})`;
      X.fillRect(0, 0, W, H);
    }
    showBubbles(t, anchors, {
      eve: { x: 560, y: 450, maxW: 500 },
      zelie: { x: 1320, y: 375, maxW: 480 },
    });
  }

  // ============================================================================
  // SHOT 8 (120–139s): Adventure World, Locked Portal & "10 HOURS LATER" Bear Chase!
  // ============================================================================
  function shot08_adventure_world(t, lt) {
    const inTimelapse = lt >= 11.5 && lt < 15.2;
    const exhausted = lt >= 15.2;
    const lateWarmth = inTimelapse ? easeInOut((lt - 11.5) / 3.7) : exhausted ? 1 : 0;
    const shake = inTimelapse && lt > 12.8 && lt < 15.0 ? 8 : 0;

    drawBackdrop(IMG.bg_adventure, {
      zoom: lerp(1.01, 1.07, easeInOut(lt / 19)),
      panX: lerp(-16, 18, easeInOut(lt / 19)),
      shakeX: Math.sin(t * 58) * shake,
      shakeY: Math.cos(t * 52) * shake * 0.7,
      tint: lateWarmth > 0.02 ? `rgba(232, 146, 78, ${0.18 * lateWarmth})` : null,
    });

    const px = 1475, py = 705;
    const locked = lt >= 5.5;
    drawPortal(px, py, 182, 224, locked ? 'locked' : 'blue', t, 1);

    const anchors = {};
    if (inTimelapse) {
      const chase = seg(lt, 12.0, 15.1);
      const runX = lerp(2180, -340, chase);
      drawStoryPal('eve', runX - 240, 885, 25, {
        t, eyes: 'wide', brows: 'worried', restMouth: 'O', hat: true, flip: true,
        jump: Math.abs(Math.sin(t * 20)) * 1.6, rot: -0.2, armL: 0.95, armR: -0.95,
      });
      drawStoryPal('zelie', runX - 30, 895, 23, {
        t, eyes: 'wide', brows: 'worried', restMouth: 'O', flip: true,
        jump: Math.abs(Math.sin(t * 20 + 1.2)) * 1.6, rot: -0.22, armL: 0.95, armR: -0.95,
      });
      drawCartoonBear(runX + 320, 910, 1.38, t);
      drawSpeedLines(runX + 480, 770, runX + 740, 770, 5);
    } else {
      const popIn = easeOut(seg(lt, 0, 0.9));
      const ex = exhausted ? 670 : lerp(1280, 710, popIn);
      const ey = 905 - (1 - popIn) * 185;
      anchors.eve = drawStoryPal('eve', ex, ey, 26, {
        t,
        eyes: exhausted ? 'sleepy' : locked ? 'open' : 'wide',
        brows: exhausted ? 'worried' : locked ? 'angry' : 'none',
        restMouth: exhausted ? 'frown' : 'open',
        hat: true, hatRot: exhausted ? -0.12 : 0, scuffed: exhausted,
        sq: exhausted ? 0.12 : 0, bounce: exhausted ? 0.1 : 0.45,
        armL: exhausted ? -0.25 : 0.5, armR: exhausted ? 0.25 : -0.5,
      });

      anchors.zelie = drawStoryPal('zelie', exhausted ? 1020 : 1055, 910, 24, {
        t,
        eyes: exhausted ? 'sleepy' : 'happy',
        brows: exhausted ? 'worried' : 'none',
        restMouth: exhausted ? 'frown' : 'grin',
        scuffed: exhausted, sq: exhausted ? 0.1 : 0,
        bounce: exhausted ? 0.12 : 0.55,
        armL: exhausted ? -0.2 : 0.65, armR: exhausted ? 0.2 : -0.45,
      });
    }

    if (lt >= 5.5 && lt <= 6.8) storyBurst('CLANG!', px - 40, py - 245, 36, '#5C6474', lt - 5.5, -0.07);
    if (inTimelapse) {
      storyBanner('10 HOURS LATER...', W / 2, 118, seg(lt, 11.5, 11.9), '#FDF3D6', INK, 42);
      if (lt >= 12.8 && lt <= 14.6) storyBurst('ROAR!!', 1240, 320, 42, TERRACOTTA, lt - 12.8, 0.08);
    }

    storybookFinish(t, { beamStrength: 0.9 });
    if (lt < 0.45) {
      X.fillStyle = `rgba(255, 252, 244, ${clamp(1 - lt / 0.45)})`;
      X.fillRect(0, 0, W, H);
    }
    showBubbles(t, anchors, {
      eve: { x: 560, y: 420, maxW: 500 },
      zelie: { x: 1030, y: 380, maxW: 520 },
    });
  }

  // ============================================================================
  // SHOT 9 (139–156s): Laughing, Forgiving & "Under My Hat" / Deadpan "bro."
  // ============================================================================
  function shot09_laugh_and_key(t, lt) {
    const broZoom = easeInOut(seg(lt, 13.8, 14.4));
    drawBackdrop(IMG.bg_adventure, {
      zoom: lerp(1.06, 1.24, broZoom),
      panX: lerp(10, -145, broZoom),
      tint: 'rgba(232, 146, 78, 0.18)',
    });

    const laughing = lt < 2.4;
    const apologizing = lt >= 2.4 && lt < 5.6;
    const itchy = lt >= 5.6 && lt < 8.1;
    const reveal = lt >= 8.1;
    const holdKey = lt >= 11.8;

    const palSc = lerp(28, 36, broZoom);
    const ex = lerp(740, 460, broZoom);
    const zx = lerp(1165, 1085, broZoom);
    const fy = lerp(915, 955, broZoom);

    const anchors = {};
    anchors.eve = drawStoryPal('eve', ex, fy, palSc, {
      t,
      eyes: laughing || apologizing ? 'happy' : reveal && !holdKey ? 'wide' : 'open',
      brows: itchy ? 'worried' : 'none',
      restMouth: laughing ? 'laugh' : reveal && !holdKey ? 'O' : 'smile',
      hat: !reveal,
      hatRot: itchy ? Math.sin(t * 22) * 0.12 : 0,
      laughTears: laughing, scuffed: lt < 6.0,
      bounce: laughing ? 0.95 : 0.35,
      armL: itchy ? 0.95 : holdKey ? 0.5 : 0.35,
      armR: apologizing ? -0.22 : reveal ? -0.95 : -0.35,
    });

    if (reveal && !holdKey && anchors.eve.top) {
      const liftK = easeOut(seg(lt, 8.1, 8.7));
      drawGoldKey(anchors.eve.top[0] - 8, anchors.eve.top[1] - 12, palSc * 0.09, -0.08, liftK);
      if (anchors.eve.handR) {
        drawBrownHat(anchors.eve.handR[0] + 24 * liftK, anchors.eve.handR[1] - 24 * liftK, palSc * 0.085, 0.42 * liftK);
      }
    } else if (holdKey && anchors.eve.handR) {
      drawGoldKey(anchors.eve.handR[0] + 18, anchors.eve.handR[1] - 8, palSc * 0.088, -0.32, 0.85);
    }

    anchors.zelie = drawStoryPal('zelie', zx, fy, palSc * 0.94, {
      t,
      eyes: laughing || apologizing ? 'happy' : 'open',
      restMouth: laughing ? 'laugh' : 'smile',
      laughTears: laughing, deadpan: lt >= 13.6, scuffed: lt < 6.0,
      bounce: lt >= 13.6 ? 0 : laughing ? 0.95 : 0.4,
      armL: apologizing ? 0.22 : lt >= 13.6 ? -0.12 : 0.35,
      armR: lt >= 13.6 ? 0.12 : -0.35,
    });

    if (lt >= 0.2 && lt <= 2.2) storyBurst('HAHAHA!', W / 2, 240, 42, OCHRE, lt - 0.2, -0.05);
    if (lt >= 8.2 && lt <= 9.6) storyBurst('DING!', 760, 290, 36, '#D99E38', lt - 8.2, 0.07);

    storybookFinish(t, { beamStrength: 0.9 });
    showBubbles(t, anchors, {
      eve: { x: 540, y: 400, maxW: 520 },
      zelie: { x: broZoom > 0.5 ? 1480 : 1380, y: broZoom > 0.5 ? 540 : 410, size: lt >= 13.6 ? 44 : 30, maxW: 480 },
    });
  }

  // ============================================================================
  // SHOT 10 (156–164s): Turning the Key → Radiant Golden Portal Home!
  // ============================================================================
  function shot10_golden_portal(t, lt) {
    const backHome = lt >= 5.2;
    const anchors = {};

    if (!backHome) {
      const goldOpen = seg(lt, 1.5, 2.5);
      const dive = easeIn(seg(lt, 3.6, 5.0));
      drawBackdrop(IMG.bg_adventure, {
        zoom: lerp(1.04, 1.10, easeInOut(lt / 5.2)),
        panX: lerp(-12, -45, easeInOut(lt / 5.2)),
        tint: 'rgba(232, 146, 78, 0.18)',
      });

      const px = 1410, py = 710;
      if (goldOpen > 0.01) {
        drawPortal(px, py, 200, 240, 'gold', t, goldOpen);
      } else {
        drawPortal(px, py, 184, 224, 'locked', t, 1);
        const turnRot = easeInOut(seg(lt, 0.6, 1.35)) * Math.PI * 0.5;
        drawGoldKey(px - 34, py + 32, 2.0, turnRot, 0.85);
      }

      const ex = lerp(890, px, dive), zx = lerp(650, px, dive);
      const sc = 26 * (1 - easeIn(seg(lt, 4.3, 5.1)) * 0.85);
      anchors.eve = drawStoryPal('eve', ex, 905 - Math.sin(dive * Math.PI) * 185, sc, {
        t, eyes: 'sparkle', restMouth: 'grin', rot: dive * 0.85, armL: 0.8, armR: -0.85,
      });
      anchors.zelie = drawStoryPal('zelie', zx, 915 - Math.sin(dive * Math.PI) * 185, sc * 0.94, {
        t, eyes: 'happy', restMouth: 'laugh', rot: dive * 0.85, armL: 0.85, armR: -0.8,
      });

      if (dive > 0.1) drawSpeedLines(px - 380, py, px - 60, py, 5, 'rgba(248, 198, 92, 0.86)');
      if (lt >= 0.8 && lt <= 1.8) storyBurst('TURN!', 1210, 350, 36, OCHRE, lt - 0.8, -0.07);

      storybookFinish(t, { beamStrength: 0.95 });
      if (lt >= 4.6) {
        X.fillStyle = `rgba(255, 250, 232, ${clamp(seg(lt, 4.6, 5.18))})`;
        X.fillRect(0, 0, W, H);
      }
      showBubbles(t, anchors, { eve: { x: 640, y: 420, maxW: 500 } });
      return;
    }

    // 161.2–164s: Pop back onto Eve's sunlit bedroom rug ("Home!")
    const homeT = lt - 5.2;
    drawBackdrop(IMG.bg_day, { zoom: lerp(1.03, 1.07, easeInOut(homeT / 2.8)) });
    const px = 1380, py = 740;
    drawPortal(px, py, 175, 212, 'gold', t, 1 - seg(homeT, 1.8, 2.8) * 0.4);
    const land = easeOut(seg(homeT, 0, 0.8));

    anchors.eve = drawStoryPal('eve', lerp(1280, 740, land), 940 - (1 - land) * 165, 26, {
      t, eyes: 'happy', restMouth: 'grin', bounce: 0.65, armL: 0.8, armR: -0.8,
    });
    anchors.zelie = drawStoryPal('zelie', lerp(1320, 1055, land), 945 - (1 - land) * 145, 24, {
      t, eyes: 'sparkle', restMouth: 'laugh', bounce: 0.75, armL: 0.8, armR: -0.8,
    });

    if (homeT >= 0.2 && homeT <= 1.4) storyBurst('GASP!', 880, 330, 36, OCHRE, homeT - 0.2, 0.06);
    storybookFinish(t, { beamStrength: 0.9 });
    if (homeT < 0.4) {
      X.fillStyle = `rgba(255, 250, 232, ${clamp(1 - homeT / 0.4)})`;
      X.fillRect(0, 0, W, H);
    }
    showBubbles(t, anchors, { zelie: { x: 1320, y: 450, maxW: 480 } });
  }

  // ============================================================================
  // SHOT 11 (164–174s): Busted! Time Out & Best Friends on the Sunny Lawn
  // ============================================================================
  function shot11_timeout_and_friends(t, lt) {
    const inYard = lt >= 3.5;
    const anchors = {};

    if (!inYard) {
      drawBackdrop(IMG.bg_day, { zoom: lerp(1.02, 1.06, easeInOut(lt / 3.5)) });
      drawPortal(W / 2, 700, 145, 176, 'gold', t, Math.max(0.1, 1 - lt / 3.5));

      // Stern mustachioed Dads towering behind the guilty kids!
      anchors.eve_dad = drawStoryPal('eve_dad', 735, 885, 29, {
        t, eyes: 'open', brows: 'angry', restMouth: 'flat', bounce: 0.1, armL: -0.18, armR: 0.18,
      });
      anchors.zelie_papa = drawStoryPal('zelie_papa', 1190, 885, 28, {
        t, eyes: 'open', brows: 'angry', restMouth: 'flat', bounce: 0.1, armL: -0.18, armR: 0.18,
      });
      anchors.eve = drawStoryPal('eve', 805, 975, 25, {
        t, eyes: 'sleepy', brows: 'worried', restMouth: 'frown', sq: 0.08, armL: -0.35, armR: 0.35,
      });
      anchors.zelie = drawStoryPal('zelie', 1125, 975, 23, {
        t, eyes: 'sleepy', brows: 'worried', restMouth: 'frown', sq: 0.08, armL: -0.35, armR: 0.35,
      });

      storybookFinish(t, { beamStrength: 0.85 });
      showBubbles(t, anchors, {
        eve_dad: { x: 540, y: 420, size: 36, maxW: 360 },
        eve: { x: 460, y: 630, maxW: 340 },
      });
      return;
    }

    // 167.5–174s: Sunny Backyard Lawn → "1 HOUR LATER" best friends giggling while Dads peek over hedge!
    const yt = lt - 3.5;
    const hourLater = yt >= 2.1;
    drawBackdrop(IMG.bg_lawn, {
      zoom: lerp(1.01, 1.05, easeInOut(yt / 6.5)),
      panX: lerp(-12, 16, easeInOut(yt / 6.5)),
    });

    if (hourLater) {
      const peek = easeOut(seg(yt, 2.1, 2.7));
      const py = lerp(695, 610, peek);
      anchors.zelie_papa = drawStoryPal('zelie_papa', 1295, py, 24, {
        t, eyes: 'happy', restMouth: 'smile', lookX: -0.65, noFeet: true, noShadow: true, bounce: 0.2,
      });
      anchors.eve_dad = drawStoryPal('eve_dad', 1515, py + 8, 25, {
        t, eyes: 'happy', restMouth: 'grin', lookX: -0.75, noFeet: true, noShadow: true, bounce: 0.2,
      });
      // Soft sage-green gouache garden hedge tucked cleanly across the Dads' lower bellies!
      X.save();
      X.translate(1410, 680);
      shape([[-245, 0], [-250, -48], [-185, -88], [-90, -82], [0, -98], [92, -82], [186, -88], [250, -48], [245, 0]],
        { fill: '#6E936D', stroke: INK, lwPx: 3.4, smooth: 0.52 });
      ellipse(-80, -56, 56, 22, { fill: 'rgba(182, 214, 162, 0.45)', stroke: null });
      ellipse(76, -54, 60, 22, { fill: 'rgba(182, 214, 162, 0.45)', stroke: null });
      X.restore();
    }

    anchors.eve = drawStoryPal('eve', 595, 920, 27, {
      t, eyes: 'happy', restMouth: hourLater ? 'laugh' : 'grin',
      lookX: 0.55, bounce: hourLater ? 0.75 : 0.35, sway: 0.4,
      emote: hourLater ? 'heart' : undefined, emoteK: hourLater ? 1 : 0,
      armL: 0.45, armR: -0.55,
    });
    anchors.zelie = drawStoryPal('zelie', 855, 925, 25, {
      t, eyes: 'happy', restMouth: hourLater ? 'laugh' : 'grin',
      lookX: -0.55, bounce: hourLater ? 0.8 : 0.45, giggle: hourLater ? 0.85 : 0.2,
      armL: 0.55, armR: -0.45,
    });

    storyBanner(hourLater ? '1 HOUR LATER' : 'TIME OUT', 240, 108, 1, '#FDF6E8', INK, 34);
    if (hourLater && yt < 4.5) storyBurst('HA HA HA!', 725, 455, 32, OCHRE, yt - 2.1, -0.06);

    storybookFinish(t, { beamStrength: 0.95 });
    showBubbles(t, anchors, {
      zelie: { x: 1020, y: 470, maxW: 480 },
      zelie_papa: { x: 1120, y: 240, maxW: 480 },
      eve_dad: { x: 1520, y: 230, maxW: 480 },
    });
  }

  // ============================================================================
  // SHOT 12 (174–180s): "The End" → "...or is it?" → "JUST KIDDING!" Finale
  // ============================================================================
  function shot12_epilogue(t, lt) {
    if (lt < 1.6) {
      X.fillStyle = linGrad(0, 0, 0, H, [[0, '#FAF1E2'], [1, '#EEDAC0']]);
      X.fillRect(0, 0, W, H);
      sketchCard(84, 74, W - 168, H - 148, 28, { fill: null, stroke: '#C69148', lwPx: 6 });
      const k = backOut(seg(lt, 0, 0.55));
      X.save();
      X.translate(W / 2, H / 2);
      X.scale(0.84 + 0.16 * k, 0.84 + 0.16 * k);
      label('The End', 0, 0, 138, '#532F44', '#FFFDF8', 12);
      X.restore();
      storybookFinish(t, { beamStrength: 0.25, vignette: 0.24 });
      return;
    }

    if (lt < 3.2) {
      const dt = lt - 1.6;
      X.fillStyle = '#191020';
      X.fillRect(0, 0, W, H);
      bloom(() => {
        shape([[W * 0.5 - 155, H * 0.40], [W * 0.5 - 48, H * 0.44], [W * 0.5 - 120, H * 0.49]], { fill: '#E8304A', stroke: null });
        shape([[W * 0.5 + 155, H * 0.40], [W * 0.5 + 48, H * 0.44], [W * 0.5 + 120, H * 0.49]], { fill: '#E8304A', stroke: null });
        line([[W * 0.5 - 140, H * 0.58], [W * 0.5, H * 0.65], [W * 0.5 + 140, H * 0.58]], { stroke: '#F25A78', lwPx: 10, smooth: true });
      }, { radius: 24, strength: 0.72 });
      label('...or is it?', W / 2, H * 0.78, 66, '#FBE4EC', '#2B0A18', 8, 'center', 'Georgia, serif', 'italic 700');
      storybookFinish(t, { beamStrength: 0, vignette: 0.40 });
      if (dt < 0.18) {
        X.fillStyle = `rgba(255, 245, 248, ${0.45 * (1 - dt / 0.18)})`;
        X.fillRect(0, 0, W, H);
      }
      return;
    }

    const et = lt - 3.2;
    const pop = backOut(seg(et, 0, 0.45));
    X.fillStyle = linGrad(0, 0, W, H, [[0, '#FAF2E6'], [0.55, '#F8EAF0'], [1, '#E5F0F5']]);
    X.fillRect(0, 0, W, H);
    sketchCard(54, 48, W - 108, H - 96, 28, { fill: null, stroke: '#CFA16A', lwPx: 4 });

    for (let i = 0; i < 16; i++) {
      const sx = 95 + hash(i * 6.1) * (W - 190);
      const sy = 95 + hash(i * 8.3) * (H - 190) + Math.sin(t * 4 + i) * 14;
      drawSparkle(sx, sy, 14 + (i % 3) * 6, ['#E57396', '#E5A352', '#73B2D9', '#7AB87A'][i % 4], 0.78);
    }
    drawRainbowHeart(W * 0.5, H * 0.42, 124 * (0.82 + 0.18 * pop), t);

    const anchors = {};
    anchors.eve = drawStoryPal('eve', W * 0.35, H * 0.82, 34 * (0.85 + 0.15 * pop), {
      t, eyes: 'happy', restMouth: 'grin', bounce: 0.65, sway: 0.3, armL: 0.65, armR: -0.55,
    });
    anchors.zelie = drawStoryPal('zelie', W * 0.65, H * 0.83, 31 * (0.85 + 0.15 * pop), {
      t, eyes: 'happy', restMouth: 'grin', bounce: 0.7, giggle: 0.6, armL: 0.55, armR: -0.65,
    });

    label("JUST KIDDING — IT'S THE END SO... THE END!", W / 2, 126, 48, '#B8395C', '#FFFDF7', 10);
    label('Eve Earth & Zelie  ·  Storybook Edition  ·  By Jenna Safadi  ·  جنى صفدي', W / 2, H - 98, 28, '#445C7E', '#FFFDF7', 6);
    storybookFinish(t, { beamStrength: 0.45, vignette: 0.18 });
    if (et < 0.25) {
      X.fillStyle = `rgba(255, 252, 244, ${0.55 * (1 - et / 0.25)})`;
      X.fillRect(0, 0, W, H);
    }
    showBubbles(t, anchors, {
      eve: { x: 430, y: 520, size: 42, maxW: 220 },
      zelie: { x: 1490, y: 520, size: 42, maxW: 220 },
    });
  }

  scene({
    intro: { style: 'storybook', showTitle: true, title: 'Palm Pals: The Adventure', subtitle: 'Storybook Edition · By Jenna Safadi', dur: 12 },
    duration: 180,
    fps: 24,
    bpm: 112,
    ready: READY,
    shots: [
      [0, shot01_title_and_bios],
      [15, shot02_wakeup],
      [30, shot03_pancakes_and_doorbell],
      [47, shot04_sneak_pancake],
      [65, shot05_meet_enemy],
      [82, shot06_showdown_and_breakfast],
      [101, shot07_blue_portal],
      [120, shot08_adventure_world],
      [139, shot09_laugh_and_key],
      [156, shot10_golden_portal],
      [164, shot11_timeout_and_friends],
      [174, shot12_epilogue],
    ],
  });
})();
