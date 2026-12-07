// scenes/sami_shorts/scene78_palm_pals_syria_clay/scene.js
// "Palm Pals Adventures in Syria (Claymation Pilot)" — 33.5-second 2-shot Hybrid 2.5D Claymation Pilot!
// Pairs two macro-photographed plasticine miniature diorama plates of Damascus International Airport with:
//   - Fluid 24 fps procedural JS character rigs rendered as tactile 2.5D clay figurines via clayify()
//   - Tier A plate-locked miniature studio lighting, skylight beams, dust motes & heavy-clay frond warps
//   - Tier B physically integrated JS clay objects (DoF-blurred 3D clay clouds, climbing clay airliner with
//     puffing clay contrail beads, tarmac clay luggage tug occluded behind 3D clay flag pedestals & mullions
//     via withPlateOccluders(), rolling clay carousel suitcase, and near-DoF 2.5D foreground clay palm fronds)
//   - Tactile beveled plasticine speech plaques, sculpted clay title/SFX medallions & studio macro finish.
(() => {
  const SCENE_ID = 'scene78_palm_pals_syria_clay';
  const BASE = `scenes/sami_shorts/${SCENE_ID}/art`;
  const CLAY_UMBER = '#3A212C';
  const DAMASCUS_TEAL = '#1E5D59';
  const TERRACOTTA = '#B84B39';
  const CLAY_GOLD = '#DCA544';
  const easeInOut = u => { const k = clamp(u); return k * k * (3 - 2 * k); };
  const metaAsset = ASSETS.scene[SCENE_ID];
  const lines = metaAsset.dialogue;

  // ---------- Clay Diorama Plate Preloader (supports both HTTP paths & embedded standalone JS data URLs) ----------
  const IMG = {};
  const MANIFEST = {
    wide: metaAsset?.artData?.wide || `${BASE}/bg_damascus_airport_wide.jpg`,
    welcome: metaAsset?.artData?.welcome || `${BASE}/bg_damascus_airport_welcome.jpg`,
  };

  function loadImage(src) {
    return new Promise((ok, bad) => {
      const im = new Image();
      im.onload = () => (im.decode ? im.decode().then(() => ok(im), () => ok(im)) : ok(im));
      im.onerror = () => bad(new Error('Failed to load claymation plate: ' + src));
      im.src = src;
    });
  }

  const READY = Promise.all(
    Object.entries(MANIFEST).map(([k, src]) => loadImage(src).then(im => { IMG[k] = im; }))
  );

  // ---------- Per-Plate Physical Calibration Metadata (Drives Characters AND Tier-B JS Clay Props!) ----------
  function mullionBand(u, v0, v1, hw = 0.005) {
    return [[u - hw, v0], [u + hw, v0], [u + hw, v1], [u - hw, v1]];
  }

  const PLATE_META = {
    wide: {
      light: {
        dir: [0.58, -0.81], // Warm upper-right skylight softbox key light
        hiCol: '#FFF8EA',
        hiAmt: 0.25,
        shCol: '#291521',
        shAmt: 0.27,
        rim: 'rgba(255, 247, 224, 0.34)',
        rimPx: 6.5,
        rimBlur: 4.2,
        shade: 'rgba(40, 20, 30, 0.27)',
        shadePx: 16,
        shadeBlur: 7,
        bounce: 'rgba(222, 188, 146, 0.16)',
        shadowColor: 'rgba(36, 20, 26, 0.25)',
        shadowSkew: 0.36,
        shadowScaleY: 0.24,
        shadowBlur: 6.5,
      },
      dofZones: { far: 2.1, tarmac: 1.35, mid: 0, near: 3.3 },
      lamps: [
        [0.111, 0.165, 96, 1, 0.36, 0.12, 0.72],
        [0.214, 0.248, 74, 2, 0.32, 0.23, 0.68],
        [0.793, 0.248, 74, 3, 0.32, 0.78, 0.68],
        [0.893, 0.160, 98, 4, 0.36, 0.88, 0.72],
      ],
      // Occluders punched out via evenodd clip so tarmac JS clay vehicles pass BEHIND 3D clay pedestals & mullions!
      tarmacOccluders: [
        // Left sculpted clay Syrian flag & stone pedestal
        [[0.274, 0.305], [0.414, 0.432], [0.382, 0.582], [0.327, 0.556], [0.327, 0.660], [0.281, 0.660], [0.281, 0.475]],
        // Right sculpted clay Syrian flag & stone pedestal
        [[0.712, 0.305], [0.824, 0.430], [0.802, 0.565], [0.742, 0.542], [0.742, 0.660], [0.695, 0.660], [0.695, 0.470]],
        // Wooden clay window mullions & lower horizontal transom
        mullionBand(0.347, 0.10, 0.65, 0.0055),
        mullionBand(0.449, 0.08, 0.65, 0.0055),
        mullionBand(0.556, 0.08, 0.65, 0.0055),
        mullionBand(0.658, 0.10, 0.65, 0.0055),
        [[0.210, 0.538], [0.790, 0.538], [0.790, 0.553], [0.210, 0.553]],
      ],
      skyOccluders: [
        mullionBand(0.347, 0.10, 0.65, 0.0055),
        mullionBand(0.449, 0.08, 0.65, 0.0055),
        mullionBand(0.556, 0.08, 0.65, 0.0055),
        mullionBand(0.658, 0.10, 0.65, 0.0055),
        [[0.210, 0.254], [0.790, 0.254], [0.790, 0.268], [0.210, 0.268]],
      ],
    },
    welcome: {
      light: {
        dir: [-0.36, -0.93], // Overhead-left bright skylight softbox key light
        hiCol: '#FFF9EC',
        hiAmt: 0.25,
        shCol: '#291521',
        shAmt: 0.27,
        rim: 'rgba(255, 248, 228, 0.35)',
        rimPx: 6.5,
        rimBlur: 4.2,
        shade: 'rgba(40, 20, 30, 0.27)',
        shadePx: 16,
        shadeBlur: 7,
        bounce: 'rgba(224, 192, 150, 0.16)',
        shadowColor: 'rgba(36, 20, 26, 0.26)',
        shadowSkew: -0.24,
        shadowScaleY: 0.24,
        shadowBlur: 6.5,
      },
      dofZones: { far: 2.3, tarmac: 1.5, mid: 0, near: 3.4 },
      lamps: [
        [0.418, 0.272, 60, 1, 0.30, 0.42, 0.66],
        [0.524, 0.214, 74, 2, 0.34, 0.52, 0.67],
        [0.753, 0.116, 102, 3, 0.38, 0.74, 0.70],
        [0.565, 0.445, 78, 4, 0.40, 0.57, 0.71],
        [0.858, 0.430, 90, 5, 0.42, 0.85, 0.73],
      ],
      tarmacOccluders: [
        // Left sculpted clay Syrian flag & pedestal
        [[0.310, 0.312], [0.408, 0.432], [0.396, 0.562], [0.354, 0.542], [0.354, 0.676], [0.313, 0.676], [0.313, 0.482]],
        // Left panoramic window wooden clay mullions & lower horizontal transom
        mullionBand(0.029, 0.0, 0.70, 0.006),
        mullionBand(0.171, 0.0, 0.68, 0.0055),
        mullionBand(0.276, 0.08, 0.66, 0.005),
        mullionBand(0.350, 0.22, 0.65, 0.0045),
        [[0.0, 0.538], [0.385, 0.546], [0.385, 0.560], [0.0, 0.554]],
      ],
      skyOccluders: [
        mullionBand(0.029, 0.0, 0.70, 0.006),
        mullionBand(0.171, 0.0, 0.68, 0.0055),
        mullionBand(0.276, 0.08, 0.66, 0.005),
        [[0.0, 0.170], [0.35, 0.258], [0.35, 0.272], [0.0, 0.186]],
      ],
    },
  };

  // ---------- Dialogue & Syllable Lip-Sync ----------
  function lineDur(l) {
    const clip = typeof voiceClipFor === 'function' ? voiceClipFor(SCENE_ID, l) : null;
    if (clip?.dur) return 0.2 + clip.dur + (l.hold ?? 0.45);
    return l.text.replace(/\*/g, '').length / (l.cps ?? 13) + (l.hold ?? 0.85);
  }
  function activeLine(t, who) {
    return lines.find(l => {
      if (l.speaker !== who || l.kind === 'think' || l.silent) return false;
      const clip = typeof voiceClipFor === 'function' ? voiceClipFor(SCENE_ID, l) : null;
      const speakEnd = clip?.dur ? (l.at + 0.2 + clip.dur) : (l.at + 0.22 + l.text.replace(/\*/g, '').length / (l.cps ?? 13));
      return t >= l.at + 0.15 && t <= speakEnd;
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

  // ---------- Motivated Tabletop Camera Helper (Smooth Push + Physical Thump Micro-Impulses) ----------
  function computeShotCam(t, lt, dur, cfg = {}) {
    const p = easeInOut(seg(lt, 0, dur));
    const zoom = lerp(cfg.z0 ?? 1.02, cfg.z1 ?? 1.08, p);
    const breathX = Math.sin(t * 0.48 + (cfg.seed ?? 0)) * (cfg.breath ?? 3.0);
    const breathY = Math.cos(t * 0.39 + (cfg.seed ?? 0) * 1.7) * ((cfg.breath ?? 3.0) * 0.55);
    const panX = lerp(cfg.x0 ?? 0, cfg.x1 ?? 0, p) + breathX;
    const panY = lerp(cfg.y0 ?? 0, cfg.y1 ?? 0, p) + breathY;
    let shakeX = 0, shakeY = 0, punchZoom = 0;
    for (const imp of cfg.impulses || []) {
      const age = lt - imp.at;
      if (age >= 0 && age < (imp.len ?? 0.58)) {
        const decay = Math.exp(-age * (imp.damp ?? 7.4));
        const amp = (imp.amp ?? 7.5) * decay;
        shakeX += Math.sin(age * (imp.freq ?? 36)) * amp * 0.65;
        shakeY += Math.cos(age * (imp.freq ?? 36) * 1.15) * amp;
        punchZoom += (imp.zoom ?? 0.012) * Math.sin(clamp(age / 0.20) * Math.PI) * decay;
      }
    }
    return { zoom: zoom + punchZoom, panX: panX + shakeX, panY: panY + shakeY, shakeX, shakeY };
  }

  // ---------- Tier A: Heavy-Clay-Tuned Pixel Strip-Warping & Practical Miniature Tungsten Lamps ----------
  function warpImgWaveH(img, dw, dh, u0, v0, u1, v1, t, opts = {}) {
    const strips = opts.strips ?? 16;
    const amp = opts.amp ?? 2.6;       // Low amplitude so thick sculpted clay fronds feel heavy & malleable
    const freq = opts.freq ?? 2.8;
    const speed = opts.speed ?? 1.5;
    const phase = opts.phase ?? 0;
    const anchor = opts.anchor ?? 'bottom';
    const padU = opts.padU ?? 0.008;
    const iw = img.width, ih = img.height;
    const uMin = Math.max(0, u0 - padU), uMax = Math.min(1, u1 + padU);
    const sX = uMin * iw, sW = (uMax - uMin) * iw;
    const dX0 = -dw / 2 + uMin * dw, dW = (uMax - uMin) * dw;

    X.save();
    X.beginPath();
    X.rect(dX0, -dh / 2 + v0 * dh, dW, (v1 - v0) * dh);
    X.clip();
    for (let i = 0; i < strips; i++) {
      const k0 = i / strips, k1 = (i + 1) / strips, km = (k0 + k1) * 0.5;
      const sv0 = lerp(v0, v1, k0), sv1 = lerp(v0, v1, k1);
      const sy = sv0 * ih, sh = Math.max(1, (sv1 - sv0) * ih);
      const dy = -dh / 2 + sv0 * dh, stripH = (sv1 - sv0) * dh + 1.2;
      const weight = anchor === 'bottom' ? Math.pow(1 - km, 1.4) : Math.pow(km, 1.4);
      const dx = Math.sin(t * speed - km * freq + phase) * amp * weight;
      X.drawImage(img, sX, sy, sW, sh, dX0 + dx, dy, dW, stripH);
    }
    X.restore();
  }

  function drawTungstenGlow(cx, cy, r, t, seed = 0, strength = 0.36, colCore = '255, 244, 202', colEdge = '246, 178, 72') {
    const flick = 0.88 + 0.12 * Math.sin(t * 3.8 + seed * 2.1) * Math.cos(t * 2.3 + seed);
    const rr = r * (0.96 + 0.04 * Math.sin(t * 2.7 + seed));
    X.save();
    X.globalCompositeOperation = 'screen';
    const g = X.createRadialGradient(cx, cy, rr * 0.05, cx, cy, rr);
    g.addColorStop(0, `rgba(${colCore}, ${(strength * flick).toFixed(3)})`);
    g.addColorStop(0.45, `rgba(${colEdge}, ${(strength * 0.46 * flick).toFixed(3)})`);
    g.addColorStop(1, `rgba(${colEdge}, 0)`);
    X.fillStyle = g;
    X.beginPath(); X.arc(cx, cy, rr, 0, TAU); X.fill();
    X.restore();
  }

  // ---------- Tier B: Physically Integrated JS Clay Background Objects (5-Rule Integration Contract!) ----------

  // 1. Plump sculpted 3D plasticine cloud puff cluster (never flat airbrush gradients!)
  function drawClayCloudCluster(cx, cy, sc, t, seed = 0) {
    const bob = Math.sin(t * 1.1 + seed) * 2.2;
    clayObject(() => {
      X.save();
      X.translate(cx, cy + bob);
      X.scale(sc, sc);
      ellipse(0, 7, 54, 18, { fill: '#FBF4E6', stroke: CLAY_UMBER, lwPx: 2.2 });
      circle(-28, 3, 22, { fill: '#FDF8EE', stroke: CLAY_UMBER, lwPx: 2.0 });
      circle(27, 4, 20, { fill: '#FAF2E2', stroke: CLAY_UMBER, lwPx: 2.0 });
      circle(-7, -9, 25, { fill: '#FFFBF2', stroke: CLAY_UMBER, lwPx: 2.2 });
      circle(16, -6, 19, { fill: '#FDF7EA', stroke: CLAY_UMBER, lwPx: 2.0 });
      X.restore();
    }, {
      x: cx, y: cy + bob, s: 12 * sc,
      pad: [95 * sc + 30, 65 * sc + 30, 50 * sc + 30],
      shadow: false, dropShadow: false,
    });
  }

  // 2. Climbing miniature clay Syrian airliner + puffing chain of round white clay contrail beads
  function drawClayClimbingJet(jx, jy, sc, t) {
    clayObject(() => {
      // Chain of 7 plump white plasticine contrail spheres trailing & gently expanding behind the clay jet
      for (let i = 1; i <= 7; i++) {
        const age = frac(t * 1.6 - i * 0.14);
        const dist = i * 24 + age * 14;
        const bx = jx - dist * 0.88 * sc;
        const by = jy + dist * 0.30 * sc + Math.sin(t * 3.2 + i) * 1.8;
        const r = lerp(7.5, 3.2, i / 8) * sc * (0.85 + 0.15 * Math.sin(t * 4 + i));
        circle(bx, by, r, { fill: '#FDF8EE', stroke: CLAY_UMBER, lwPx: 1.5, alpha: clamp(1.05 - i * 0.12, 0.18, 0.92) });
      }
      X.save();
      X.translate(jx, jy);
      X.rotate(-0.26);
      X.scale(sc, sc);
      // Far wing
      shape([[-10, -4], [10, -3], [-2, -16], [-14, -15]], { fill: '#D5E2E6', stroke: CLAY_UMBER, lwPx: 1.8, smooth: 0.25 });
      // Damascus-teal sculpted clay tail fin
      shape([[-24, -3], [-38, -22], [-22, -22], [-12, -4]], { fill: '#287973', stroke: CLAY_UMBER, lwPx: 2.0, smooth: 0.25 });
      circle(-27, -14, 3.4, { fill: '#F7D36F', stroke: null });
      // Chunky rounded plasticine fuselage
      ellipse(0, 0, 38, 9.5, { fill: '#FBF6EC', stroke: CLAY_UMBER, lwPx: 2.2 });
      line([[-26, 2], [28, 1]], { stroke: '#287973', lwPx: 3.2 });
      // Clay cockpit & tiny pressed windows
      ellipse(25, -2.5, 6.5, 3.5, { fill: '#334C5E', stroke: null, rot: 0.18 });
      for (let wx = -16; wx <= 14; wx += 7.5) circle(wx, -2, 1.7, { fill: '#3A586E', stroke: null });
      // Near swept clay wing & engine pod
      shape([[-6, 2], [11, 2], [-6, 17], [-19, 16]], { fill: '#E8EFEF', stroke: CLAY_UMBER, lwPx: 1.9, smooth: 0.28 });
      ellipse(2, 9.5, 7, 3.8, { fill: '#287973', stroke: CLAY_UMBER, lwPx: 1.6 });
      X.restore();
    }, {
      x: jx - 55 * sc, y: jy + 15 * sc, s: 12 * sc,
      pad: [160 * sc + 36, 85 * sc + 36, 85 * sc + 36],
      shadow: false, dropShadow: false,
    });
  }

  // 3. Miniature sculpted clay airport luggage tug pulling 2 clay baggage carts across the tarmac apron!
  function drawClayLuggageTug(tx, ty, sc, t, light) {
    const chug = Math.sin(t * 16) * 0.9;
    const wheelRot = t * 7.5;
    clayObject(() => {
      X.save();
      X.translate(tx, ty);
      X.scale(sc, sc);

      // Tow bars connecting tug -> cart 1 -> cart 2
      line([[-26, -9], [-44, -9]], { stroke: '#544B4E', lwPx: 3.2 });
      line([[-94, -9], [-110, -9]], { stroke: '#544B4E', lwPx: 3.2 });

      // Helper for little chunky clay wheels
      const wheel = (wx, wy, r) => {
        circle(wx, wy, r, { fill: '#352C32', stroke: CLAY_UMBER, lwPx: 1.6 });
        circle(wx, wy, r * 0.44, { fill: '#D8C7B2', stroke: null });
        line([[wx + Math.cos(wheelRot) * r * 0.4, wy + Math.sin(wheelRot) * r * 0.4],
              [wx - Math.cos(wheelRot) * r * 0.4, wy - Math.sin(wheelRot) * r * 0.4]], { stroke: '#6E5F58', lwPx: 1.4 });
      };

      // Baggage Cart 1 & Cart 2 with colorful chunky clay suitcases
      const carts = [
        [-69, '#D95B48', '#4E968E'],
        [-135, '#E4A83E', '#728CC4'],
      ];
      for (const [cx, c1, c2] of carts) {
        // Stacked clay suitcases
        shape(rectPts(cx - 20, -28 + chug * 0.4, 21, 15), { fill: c1, stroke: CLAY_UMBER, lwPx: 1.8, smooth: 0.25 });
        shape(rectPts(cx + 2, -26 - chug * 0.4, 18, 13), { fill: c2, stroke: CLAY_UMBER, lwPx: 1.8, smooth: 0.25 });
        // Flatbed clay tray
        shape(rectPts(cx - 24, -13, 48, 6), { fill: '#6C737E', stroke: CLAY_UMBER, lwPx: 1.8, smooth: 0.22 });
        wheel(cx - 14, -6, 6.2);
        wheel(cx + 14, -6, 6.2);
      }

      // Lead Yellow-Ochre & Damascus-Teal Clay Airport Tug Tractor
      X.save();
      X.translate(0, chug);
      // Cab roof & pillars
      shape([[-16, -34], [10, -34], [16, -19], [-18, -19]], { fill: '#F6EFE2', stroke: CLAY_UMBER, lwPx: 2.0, smooth: 0.22 });
      shape([[-12, -31], [7, -31], [12, -21], [-14, -21]], { fill: '#9CD2E6', stroke: CLAY_UMBER, lwPx: 1.5, smooth: 0.18 });
      // Main tractor body
      shape([[-25, -20], [18, -20], [26, -13], [26, -7], [-25, -7]], { fill: '#E5A63C', stroke: CLAY_UMBER, lwPx: 2.1, smooth: 0.26 });
      line([[-23, -13], [24, -13]], { stroke: DAMASCUS_TEAL, lwPx: 3.0 });
      // Little flashing amber clay beacon on cab roof
      circle(-3, -37, 3.4, { fill: Math.sin(t * 8) > 0 ? '#FFE26A' : '#D88B28', stroke: CLAY_UMBER, lwPx: 1.4 });
      X.restore();
      wheel(-14, -6.5, 7.2);
      wheel(15, -6.2, 6.5);
      X.restore();
    }, {
      x: tx - 55 * sc, y: ty, s: 11 * sc,
      pad: [145 * sc + 30, 65 * sc + 30, 35 * sc + 30],
      light, shadow: 'floor', contactRx: 88 * sc, contactRy: 8 * sc, contactAlpha: 0.38,
      shadowBlur: 5, shadowScaleY: 0.18,
    });
  }

  // 4. Rolling turquoise clay suitcase gliding gently along the left baggage carousel belt (Shot 1)
  function drawCarouselClayBag(bx, by, sc, rot, light) {
    clayObject(() => {
      X.save();
      X.translate(bx, by);
      X.rotate(rot);
      X.scale(sc, sc);
      shape(rectPts(-24, -26, 48, 26), { fill: '#3D8E88', stroke: CLAY_UMBER, lwPx: 2.4, smooth: 0.30 });
      shape([[-9, -32], [9, -32], [9, -25], [-9, -25]], { fill: null, stroke: '#5C463B', lwPx: 3.6, smooth: 0.2 });
      line([[-11, -24], [-11, -2]], { stroke: '#F4DFB6', lwPx: 3.0 });
      line([[11, -24], [11, -2]], { stroke: '#F4DFB6', lwPx: 3.0 });
      circle(0, -13, 3.6, { fill: '#E8B64C', stroke: CLAY_UMBER, lwPx: 1.4 });
      X.restore();
    }, {
      x: bx, y: by, s: 10 * sc,
      pad: [55 * sc + 24, 55 * sc + 24, 28 * sc + 24],
      light, shadow: 'table', contactRx: 24 * sc, contactRy: 5.5 * sc, contactAlpha: 0.44, shadowScaleY: 0.18,
    });
  }

  // ---------- Location-Specific Living Clay Backdrop Painter (Runs INSIDE Plate Camera Transform!) ----------
  function paintLivingClayBackdrop(key, img, dw, dh, t) {
    const meta = PLATE_META[key];
    const px = u => -dw / 2 + u * dw;
    const py = v => -dh / 2 + v * dh;

    if (key === 'wide') {
      // 1. Exterior Arched Glass Window: Far-DoF 3D Clay Clouds + Climbing Clay Jet + Occluded Tarmac Clay Luggage Tug!
      X.save();
      X.beginPath();
      X.moveTo(px(0.215), py(0.635));
      X.lineTo(px(0.215), py(0.365));
      X.quadraticCurveTo(px(0.50), py(-0.06), px(0.785), py(0.365));
      X.lineTo(px(0.785), py(0.635));
      X.closePath();
      X.clip();

      // Far DoF zone (blur: 2.1px): sculpted clay clouds + climbing clay Syrian airliner behind window mullions
      withPlateOccluders(dw, dh, meta.skyOccluders, () => {
        layer(() => {
          for (let i = 0; i < 3; i++) {
            const u = frac(t * (0.011 + i * 0.003) + i * 0.33);
            drawClayCloudCluster(px(lerp(0.20, 0.80, u)), py(0.17 + (i % 2) * 0.055), 0.72 + (i % 2) * 0.22, t, i * 2.1);
          }
          const jetU = frac(t * 0.045 + 0.14);
          drawClayClimbingJet(px(lerp(0.26, 0.76, jetU)), py(lerp(0.28, 0.145, jetU)), 0.80, t);
        }, { blur: meta.dofZones.far });
      });

      // Tarmac DoF zone (blur: 1.25px): clay luggage tug driving BEHIND both 3D clay Syrian flag pedestals & mullions!
      withPlateOccluders(dw, dh, meta.tarmacOccluders, () => {
        layer(() => {
          const tugU = frac(t * 0.042 + 0.12);
          drawClayLuggageTug(px(lerp(0.20, 0.84, tugU)), py(0.602), 0.96, t, meta.light);
        }, { blur: 1.25 });
      });

      // Blinking aviation strobe on the parked clay airliner's tail & wingtip
      const strobe = Math.pow(Math.max(0, Math.sin(t * 4.6)), 6);
      if (strobe > 0.05) {
        drawTungstenGlow(px(0.675), py(0.432), 24, t, 7, 0.62 * strobe, '255, 168, 128', '238, 72, 56');
        drawTungstenGlow(px(0.548), py(0.538), 18, t, 8, 0.52 * strobe, '255, 248, 214', '250, 210, 110');
      }
      X.restore();

      // 2. Animated clay suitcase gliding gently along the left baggage carousel straightaway
      const beltU = frac(t * 0.065 + 0.18);
      if (beltU < 0.72) {
        const k = beltU / 0.72;
        const fade = Math.sin(k * Math.PI);
        X.save();
        X.globalAlpha = clamp(fade * 2.2);
        drawCarouselClayBag(px(lerp(0.215, 0.065, k)), py(lerp(0.665, 0.742, k)), lerp(0.76, 1.05, k), -0.14, meta.light);
        X.restore();
      }

      // 3. Heavy-clay gentle frond sway on left & right potted palms
      warpImgWaveH(img, dw, dh, 0.0, 0.23, 0.118, 0.53, t, { strips: 14, amp: 2.5, freq: 2.6, speed: 1.45, anchor: 'bottom' });
      warpImgWaveH(img, dw, dh, 0.875, 0.24, 1.0, 0.54, t, { strips: 14, amp: 2.5, freq: 2.6, speed: 1.55, phase: 1.3, anchor: 'bottom' });
    } else if (key === 'welcome') {
      // 1. Left Panoramic Window: Far-DoF 3D Clay Clouds + Tarmac Clay Luggage Tug Occluded Behind Flag Pedestal & Mullions!
      X.save();
      X.beginPath();
      X.moveTo(px(0.0), py(0.0));
      X.lineTo(px(0.19), py(0.0));
      X.quadraticCurveTo(px(0.365), py(0.14), px(0.380), py(0.34));
      X.lineTo(px(0.380), py(0.655));
      X.lineTo(px(0.0), py(0.702));
      X.closePath();
      X.clip();

      withPlateOccluders(dw, dh, meta.skyOccluders, () => {
        layer(() => {
          for (let i = 0; i < 2; i++) {
            const u = frac(t * (0.014 + i * 0.004) + i * 0.48);
            drawClayCloudCluster(px(lerp(-0.06, 0.36, u)), py(0.22 + i * 0.08), 0.76 + i * 0.18, t, i + 4);
          }
        }, { blur: meta.dofZones.far });
      });

      withPlateOccluders(dw, dh, meta.tarmacOccluders, () => {
        layer(() => {
          const tugU = frac(t * 0.038 + 0.36);
          drawClayLuggageTug(px(lerp(-0.04, 0.42, tugU)), py(0.622), 1.04, t, meta.light);
        }, { blur: 1.35 });
      });
      X.restore();

      // 2. Subtle warm golden shimmer on the sculpted 8-point Damascene clay star medallion inside the ablaq arch
      drawTungstenGlow(px(0.736), py(0.460), 74, t, 9, 0.22, '255, 242, 188', '228, 172, 68');

      // 3. Heavy-clay gentle frond sway on the potted palms flanking the ablaq welcome arch
      warpImgWaveH(img, dw, dh, 0.468, 0.365, 0.558, 0.565, t, { strips: 12, amp: 1.9, freq: 2.5, speed: 1.4, anchor: 'bottom' });
      warpImgWaveH(img, dw, dh, 0.878, 0.280, 1.0, 0.585, t, { strips: 16, amp: 2.7, freq: 2.6, speed: 1.55, phase: 1.1, anchor: 'bottom' });
    }

    // Shared Tier A: Practical miniature tungsten brass lamp glows + warm breathing floor reflection pools!
    for (const [lu, lv, lr, sd, st, pu, pv] of meta.lamps) {
      drawTungstenGlow(px(lu), py(lv), lr, t, sd, st);
      const flick = 0.85 + 0.15 * Math.sin(t * 3.6 + sd * 1.9);
      X.save();
      X.globalCompositeOperation = 'screen';
      const pg = X.createRadialGradient(px(pu), py(pv), 4, px(pu), py(pv), lr * 1.15);
      pg.addColorStop(0, `rgba(255, 222, 148, ${(0.11 * flick).toFixed(3)})`);
      pg.addColorStop(1, 'rgba(255, 206, 120, 0)');
      X.fillStyle = pg;
      X.beginPath(); X.ellipse(px(pu), py(pv), lr * 1.15, lr * 0.36, 0, 0, TAU); X.fill();
      X.restore();
    }
  }

  function drawClayBackdrop(key, img, opts = {}) {
    if (!img) {
      X.fillStyle = '#DFC9B2';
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
    if (opts.t !== undefined) paintLivingClayBackdrop(key, img, dw, dh, opts.t);
    X.restore();
  }

  // ---------- Near-DoF 2.5D Foreground Clay Corner Parallax (Macro Bokeh Blur + 1.48x Pan!) ----------
  function drawClayForegroundParallax(key, t, cam = {}) {
    const meta = PLATE_META[key];
    const pxOff = (cam.panX ?? 0) * 1.48;
    const pyOff = (cam.panY ?? 0) * 1.35;
    layer(() => {
      withLight(meta.light, () => {
        clayObject(() => {
          X.save();
          X.translate(pxOff, pyOff);
          for (const side of [-1, 1]) {
            const sway = Math.sin(t * 1.35 + (side > 0 ? 1.4 : 0)) * 0.032;
            X.save();
            X.translate(side < 0 ? -18 : W + 18, -14);
            X.scale(side < 0 ? 1 : -1, 1);
            X.rotate(sway);
            for (let f = 0; f < 3; f++) {
              const ang = 0.20 + f * 0.25;
              const len = 158 - f * 18;
              X.save();
              X.rotate(ang);
              shape([
                [0, 0], [len * 0.42, -17], [len * 0.85, -7], [len, 5], [len * 0.72, 16], [len * 0.35, 13],
              ], { fill: f % 2 === 0 ? '#356E44' : '#488654', stroke: CLAY_UMBER, lwPx: 2.6, smooth: 0.38 });
              X.restore();
            }
            X.restore();
          }
          X.restore();
        }, { shadow: false, dropShadow: false });
      });
    }, { blur: meta.dofZones.near, alpha: 0.82 });
  }

  // ---------- Fluid 24 fps Clay Character Wrapper (Uses Engine clayify() + Dual Studio Grounding!) ----------
  const ARABIC_SET = new Set(['layalina', 'mashi', 'zaatar']);
  const PALM_SET = new Set(['eve', 'zelie', 'kringle', 'crumble', 'bertie']);

  function drawClayActor(id, x, y, s, opts = {}, lightCfg = PLATE_META.wide.light) {
    const t = opts.t ?? 0;
    const isHuman = id === 'jenna' || id === 'danny';
    const jump = opts.jump ?? 0;
    const useClay = fxEnabled('clay');

    const rigOpts = {
      t,
      mouth: mouthFor(t, id, opts.restMouth ?? 'smile', opts.mouth, isHuman),
      noShadow: useClay || !!opts.noShadow,
      ...opts,
    };

    return withLight(lightCfg, () => clayify(() => {
      if (id === 'jenna') return jenna(x, y, s, rigOpts);
      if (id === 'danny') return danny(x, y, s, rigOpts);
      if (ARABIC_SET.has(id)) return arabicPalmPals(x, y, s, { ...rigOpts, pal: id });
      return palmPals(x, y, s, { ...rigOpts, pal: id });
    }, {
      x, y, s, jump,
      flip: !!opts.flip,
      shadow: opts.noShadow ? false : 'floor',
      contactRx: isHuman ? s * 3.1 : s * 4.2,
      contactRy: isHuman ? s * 0.68 : s * 0.94,
      contactAlpha: 0.52,
      reflect: 0.06, // Subtle satin terrazzo floor sheen
      reflectBlur: 3.5,
    }));
  }

  function renderStage(items, anchors, lightCfg) {
    items.sort((a, b) => a.y - b.y);
    for (const it of items) {
      if (it.custom) it.custom(lightCfg);
      else anchors[it.id] = drawClayActor(it.id, it.x, it.y, it.s, it.opts, lightCfg);
    }
  }

  // ---------- Sculpted Midground Clay Hero Props (Jenna's Rolling Clay Suitcase & Welcome Plaque!) ----------
  function drawClaySuitcase(x, y, sc = 1, lightCfg) {
    withLight(lightCfg, () => clayObject(() => {
      X.save();
      X.translate(x, y);
      X.scale(sc, sc);
      // Chunky telescoping handle
      shape([[-12, -88], [12, -88], [12, -55], [-12, -55]], { fill: null, stroke: '#5C535A', lwPx: 5.2, smooth: 0.15 });
      line([[-16, -88], [16, -88]], { stroke: '#3E333A', lwPx: 8.0 });
      // Clay wheels
      circle(-16, -3, 6.5, { fill: '#352C32', stroke: CLAY_UMBER, lwPx: 1.8 });
      circle(16, -3, 6.5, { fill: '#352C32', stroke: CLAY_UMBER, lwPx: 1.8 });
      // Rounded pink plasticine suitcase shell
      shape(rectPts(-27, -60, 54, 56), { fill: '#EE86AC', stroke: CLAY_UMBER, lwPx: 3.2, smooth: 0.26 });
      line([[-11, -55], [-11, -8]], { stroke: '#FFF0F5', lwPx: 3.6 });
      line([[11, -55], [11, -8]], { stroke: '#FFF0F5', lwPx: 3.6 });
      // Little yellow clay luggage tag
      shape(rectPts(-9, -42, 18, 13), { fill: '#F6CF65', stroke: CLAY_UMBER, lwPx: 2.0, smooth: 0.2 });
      X.restore();
    }, {
      x, y, s: 12 * sc,
      pad: [64 * sc + 28, 125 * sc + 28, 34 * sc + 28],
      shadow: 'floor', contactRx: 32 * sc, contactRy: 7.5 * sc, contactAlpha: 0.48,
    }));
  }

  function drawClayWelcomeSign(x, y, sc = 1, rot = 0, lightCfg) {
    if (sc < 0.04) return;
    withLight(lightCfg, () => clayObject(() => {
      X.save();
      X.translate(x, y);
      X.rotate(rot);
      X.scale(sc, sc);
      // Rolled wooden clay post
      line([[0, 0], [0, -68]], { stroke: '#845331', lwPx: 9.0 });
      // Chunky cream plasticine welcome slab with teal & gold clay trim
      shape(rectPts(-120, -142, 240, 82), { fill: '#FAF0DC', stroke: DAMASCUS_TEAL, lwPx: 5.2, smooth: 0.20 });
      shape(rectPts(-110, -133, 220, 64), { fill: null, stroke: CLAY_GOLD, lwPx: 2.6, smooth: 0.16 });
      for (const sx of [-96, 96]) circle(sx, -101, 4.5, { fill: CLAY_GOLD, stroke: CLAY_UMBER, lwPx: 1.4 });
      X.textAlign = 'center';
      X.textBaseline = 'middle';
      X.font = `700 23px ${FONT_TALK}`;
      X.fillStyle = 'rgba(255,252,244,0.65)';
      X.fillText('أهلاً وسهلاً!', 0, -112);
      X.fillStyle = DAMASCUS_TEAL;
      X.fillText('أهلاً وسهلاً!', 0, -113);
      X.font = `700 13.5px ${FONT_TALK}`;
      X.fillStyle = TERRACOTTA;
      X.fillText('WELCOME TO DAMASCUS!', 0, -86);
      X.restore();
    }, {
      x, y, s: 13 * sc,
      pad: [155 * sc + 32, 175 * sc + 32, 36 * sc + 32],
      shadow: 'floor', contactRx: 28 * sc, contactRy: 6.5 * sc, contactAlpha: 0.44,
    }));
  }

  // ---------- Tactile Beveled Plasticine Plaques, Speech Bubbles & SFX Medallions ----------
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

  function drawClayPlaque(x, y, w, h, r, opts = {}) {
    const topCol = opts.topCol || '#FCF6E9';
    const botCol = opts.botCol || '#E7D5BC';
    const rimCol = opts.rimCol || 'rgba(255, 252, 245, 0.78)';
    const shCol = opts.shCol || 'rgba(134, 98, 68, 0.42)';
    const borderCol = opts.borderCol || null;

    X.save();
    // Soft studio tabletop drop shadow
    X.save();
    X.shadowColor = 'rgba(34, 18, 26, 0.28)';
    X.shadowBlur = 14;
    X.shadowOffsetX = -3;
    X.shadowOffsetY = 7;
    rrectPath(X, x, y, w, h, r);
    const bg = X.createLinearGradient(x, y, x + w * 0.25, y + h);
    bg.addColorStop(0, topCol);
    bg.addColorStop(0.55, mixCol(topCol, botCol, 0.42));
    bg.addColorStop(1, botCol);
    X.fillStyle = bg;
    X.fill();
    X.restore();

    // Inner 3D beveled plasticine rim (top-left satin highlight + bottom-right clay bevel shadow)
    X.save();
    rrectPath(X, x, y, w, h, r);
    X.clip();
    X.lineWidth = opts.bevelW ?? 4.5;
    X.strokeStyle = rimCol;
    rrectPath(X, x + 1.5, y + 1.5, w, h, r);
    X.stroke();
    X.strokeStyle = shCol;
    rrectPath(X, x - 2, y - 2, w, h, r);
    X.stroke();
    X.restore();

    if (borderCol) {
      X.lineWidth = opts.borderW ?? 4.2;
      X.strokeStyle = borderCol;
      rrectPath(X, x, y, w, h, r);
      X.stroke();
    }
    X.restore();
  }

  function stampedText(txt, x, y, size, col, align = 'center', font = FONT_TALK, weight = '700') {
    X.save();
    X.font = `${weight} ${size}px ${font}`;
    X.textAlign = align;
    X.textBaseline = 'middle';
    // Debossed light catch underneath so letters look gently stamped into the plasticine slab
    X.fillStyle = 'rgba(255, 252, 244, 0.72)';
    X.fillText(txt, x + 0.8, y + 1.4);
    X.fillStyle = col;
    X.fillText(txt, x, y);
    X.restore();
  }

  function drawClayPellet(x, y, r, col = CLAY_GOLD) {
    const g = X.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    g.addColorStop(0, mixCol(col, '#FFF9EC', 0.38));
    g.addColorStop(0.55, col);
    g.addColorStop(1, mixCol(col, '#2B1520', 0.34));
    X.fillStyle = g;
    X.beginPath(); X.arc(x, y, r, 0, TAU); X.fill();
  }

  function clayTitleCard(k, title = 'Palm Pals Adventures in Syria', subtitle = 'Claymation Pilot · Jenna, Danny & Friends in Damascus') {
    if (k < 0.02) return;
    X.save();
    const sc = 0.86 + 0.14 * backOut(clamp(k));
    X.translate(W * 0.5, 212);
    X.scale(sc, sc);
    X.globalAlpha = clamp(k);
    const w = 1090, h = 198;
    drawClayPlaque(-w / 2, -h / 2, w, h, 34, {
      topCol: '#FDF6E8', botCol: '#E6D2B5', borderCol: DAMASCUS_TEAL, borderW: 7, bevelW: 6,
    });
    // Rolled gold-clay inner trim & corner clay rivets
    X.strokeStyle = CLAY_GOLD;
    X.lineWidth = 3.2;
    rrectPath(X, -w / 2 + 15, -h / 2 + 15, w - 30, h - 30, 24);
    X.stroke();
    for (const [rx, ry] of [[-w / 2 + 34, -h / 2 + 34], [w / 2 - 34, -h / 2 + 34], [-w / 2 + 34, h / 2 - 34], [w / 2 - 34, h / 2 - 34]]) {
      drawClayPellet(rx, ry, 7.5, CLAY_GOLD);
    }
    stampedText(title, 0, -22, 54, DAMASCUS_TEAL, 'center', FONT_SFX, '700');
    stampedText(subtitle, 0, 42, 26, TERRACOTTA, 'center', FONT_TALK, '700');
    X.restore();
  }

  function clayLocationBanner(title, subtitle, k) {
    if (k < 0.02) return;
    X.save();
    X.font = `700 29px ${FONT_TALK}`;
    const w1 = X.measureText(title).width;
    X.font = `700 19px ${FONT_TALK}`;
    const w2 = subtitle ? X.measureText(subtitle).width : 0;
    const tw = Math.max(w1, w2) + 116;
    const th = subtitle ? 86 : 58;
    const sc = 0.88 + 0.12 * backOut(clamp(k));
    X.translate(W * 0.5, 76);
    X.scale(sc, sc);
    X.globalAlpha = clamp(k);
    drawClayPlaque(-tw / 2, -th / 2, tw, th, 24, {
      topCol: '#276E69', botCol: '#174845',
      rimCol: 'rgba(176, 236, 228, 0.38)', shCol: 'rgba(12, 32, 30, 0.52)',
      borderCol: CLAY_GOLD, borderW: 4.5,
    });
    drawClayPellet(-tw / 2 + 26, 0, 7, '#F5C95B');
    drawClayPellet(tw / 2 - 26, 0, 7, '#F5C95B');
    X.font = `700 29px ${FONT_TALK}`;
    X.textAlign = 'center'; X.textBaseline = 'middle';
    X.fillStyle = '#FFF9EC';
    X.fillText(title, 0, subtitle ? -13 : 1);
    if (subtitle) {
      X.font = `700 19px ${FONT_TALK}`;
      X.fillStyle = '#FFE08A';
      X.fillText(subtitle, 0, 19);
    }
    X.restore();
  }

  function clayBurst(txt, x, y, size, fillCol, age, rot = -0.06) {
    if (age < 0 || age > 1.35) return;
    const pop = backOut(clamp(age / 0.18)) * (1 - easeIn(seg(age, 1.0, 1.35)));
    if (pop < 0.02) return;
    const rad = Math.max(size * 2.05, txt.length * size * 0.35);
    clayObject(() => {
      X.save();
      X.translate(x, y);
      X.rotate(rot);
      X.scale(pop, pop);
      shape(starPts(0, 0, rad, 0.74, 12), { fill: '#FBF0D6', stroke: fillCol, lwPx: 4.5, smooth: 0.22 });
      stampedText(txt, 0, 2, size, fillCol, 'center', FONT_SFX, '700');
      X.restore();
    }, { x, y, s: 14, pad: [rad + 30, rad + 30, rad + 30], shadow: false });
  }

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
      if (/^\s+$/.test(tok.text)) groups.push({ space: true, parts: [tok] });
      else if (groups.length && !groups[groups.length - 1].space) groups[groups.length - 1].parts.push(tok);
      else groups.push({ space: false, parts: [tok] });
    }
    return groups;
  }

  function drawClayBubble(l, t, anchor, cfg = {}) {
    const age = t - l.at;
    const total = lineDur(l);
    if (age < 0 || age > total) return;
    const fadeIn = backOut(clamp(age / 0.20));
    const fadeOut = 1 - easeIn(seg(age, total - 0.22, total));
    const k = fadeIn * fadeOut;
    if (k < 0.02) return;

    const fontSize = cfg.size ?? 30;
    const maxW = cfg.maxW ?? 520;
    const fontBase = `600 ${fontSize}px ${FONT_TALK}`;
    const fontEmph = `700 ${fontSize + 1}px ${FONT_TALK}`;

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
    const padX = 34, padY = 22;
    const bw = maxLineW + padX * 2;
    const bh = wrapped.length * lineH + padY * 2;

    const ax = anchor[0], ay = anchor[1];
    const defaultDx = ax < W * 0.5 ? 210 : -210;
    let bx = cfg.x ?? (ax + (cfg.dx ?? defaultDx));
    let by = cfg.y ?? (ay + (cfg.dy ?? -225));
    bx = clamp(bx, bw / 2 + 28, W - bw / 2 - 28);
    by = clamp(by, bh / 2 + 28, H - bh / 2 - 28);

    X.save();
    X.globalAlpha = clamp(k);
    X.translate(bx, by);
    const popSc = 0.86 + 0.14 * fadeIn;
    X.scale(popSc, popSc);

    const x0 = -bw / 2, y0 = -bh / 2, rad = 30;
    const tx = clamp((ax - bx) / popSc, x0 + 38, x0 + bw - 38);
    const ty = (ay - by) / popSc;
    const tailDown = ty > 0;
    const baseY = tailDown ? y0 + bh - 4 : y0 + 4;
    const tipX = clamp((ax - bx) / popSc * 0.78, x0 - 44, x0 + bw + 44);
    const tipY = tailDown ? Math.min(y0 + bh + 50, ty - 14) : Math.max(y0 - 50, ty + 14);

    // Sculpted conical plasticine pointer tail
    X.save();
    X.shadowColor = 'rgba(34, 18, 26, 0.22)';
    X.shadowBlur = 10;
    X.shadowOffsetY = 5;
    const tg = X.createLinearGradient(tx - 16, baseY, tx + 16, tipY);
    tg.addColorStop(0, '#F6EAD5');
    tg.addColorStop(1, '#DFCBAE');
    X.fillStyle = tg;
    X.beginPath();
    X.moveTo(tx - 15, baseY);
    X.quadraticCurveTo(tx - 4, (baseY + tipY) * 0.52, tipX, tipY);
    X.quadraticCurveTo(tx + 12, (baseY + tipY) * 0.56, tx + 16, baseY);
    X.closePath();
    X.fill();
    X.restore();

    drawClayPlaque(x0, y0, bw, bh, rad, {
      topCol: '#FDF7EA', botCol: '#E7D5BC', borderCol: 'rgba(138, 102, 74, 0.45)', borderW: 2.4, bevelW: 5,
    });
    drawClayPellet(x0 + 17, 0, 4.2, '#D9A64E');
    drawClayPellet(x0 + bw - 17, 0, 4.2, '#D9A64E');

    X.textBaseline = 'middle';
    X.textAlign = 'left';
    wrapped.forEach((row, idx) => {
      let rx = -row.w / 2;
      const ry = y0 + padY + lineH * (idx + 0.5);
      for (const tok of row.tokens) {
        X.font = tok.emph ? fontEmph : fontBase;
        X.fillStyle = 'rgba(255, 253, 246, 0.72)';
        X.fillText(tok.text, rx + 0.7, ry + 1.2);
        X.fillStyle = tok.emph ? TERRACOTTA : CLAY_UMBER;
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
      drawClayBubble(l, t, a.mouth, layout[l.speaker] || {});
    }
  }

  // ---------- Miniature Studio Skylight Shafts, Dust Motes & Macro Lens Vignette ----------
  function drawClayStudioFinish(t, opts = {}) {
    const strength = opts.beamStrength ?? 0.72;
    const fromLeft = !!opts.fromLeft;
    if (strength > 0) {
      X.save();
      X.globalCompositeOperation = 'screen';
      const beamPulse = 0.88 + 0.12 * Math.sin(t * 0.82);
      const beamShift = Math.sin(t * 0.44) * 22;
      const xStart = fromLeft ? W * 0.34 : W * 0.86;
      const xEnd = fromLeft ? W * 0.72 : W * 0.24;
      const g = X.createLinearGradient(xStart, 0, xEnd, H);
      g.addColorStop(0, `rgba(255, 246, 218, ${(0.14 * strength * beamPulse).toFixed(3)})`);
      g.addColorStop(0.58, `rgba(255, 234, 192, ${(0.05 * strength * beamPulse).toFixed(3)})`);
      g.addColorStop(1, 'rgba(255, 234, 192, 0)');
      X.fillStyle = g;
      X.beginPath();
      if (fromLeft) {
        X.moveTo(W * 0.18 + beamShift * 0.3, 0); X.lineTo(W * 0.56, 0);
        X.lineTo(W * 0.92 + beamShift, H); X.lineTo(W * 0.44 + beamShift, H);
      } else {
        X.moveTo(W * 0.68 + beamShift * 0.3, 0); X.lineTo(W, 0); X.lineTo(W, H * 0.55);
        X.lineTo(W * 0.28 + beamShift, H); X.lineTo(W * 0.08 + beamShift, H);
      }
      X.closePath();
      X.fill();

      // Tiny warm studio dust motes floating lazily through the skylight softbox beam
      for (let i = 0; i < 18; i++) {
        const mx = ((i * 211.7 + t * (7 + (i % 4) * 2.8)) % (W + 80)) - 40;
        const my = ((i * 127.3 + Math.sin(t * 0.8 + i * 1.5) * 24 + t * 3.8) % (H + 60)) - 30;
        const pulse = 0.22 + 0.36 * (0.5 + 0.5 * Math.sin(t * 2.0 + i * 2.3));
        X.fillStyle = `rgba(255, 245, 218, ${(pulse * strength).toFixed(3)})`;
        X.beginPath();
        X.arc(mx, my, 1.4 + (i % 3) * 0.9, 0, TAU);
        X.fill();
      }
      X.restore();
    }

    // Soft warm macro studio lens vignette
    X.save();
    const vg = X.createRadialGradient(W / 2, H / 2, H * 0.46, W / 2, H / 2, W * 0.70);
    vg.addColorStop(0, 'rgba(38, 20, 28, 0)');
    vg.addColorStop(1, `rgba(38, 20, 28, ${opts.vignette ?? 0.22})`);
    X.fillStyle = vg;
    X.fillRect(0, 0, W, H);
    X.restore();
  }

  // Dedicated opaque black bar BELOW the 1920×1080 frame (y = 1080..1192) for Arabic subtitles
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
      const alpha = clamp(easeOut(clamp(age / 0.15)) * (1 - easeIn(seg(age, total - 0.16, total))));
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

  // =========================================================================
  // SHOT 1 (0–12.5 s): Claymation Title Plaque & Arrival at Damascus Airport
  // =========================================================================
  function shot01_arrival(t, lt, dur) {
    const cam = computeShotCam(t, lt, dur, { z0: 1.02, z1: 1.08, x0: -10, x1: 12, y0: 0, y1: -12, breath: 2.8, seed: 1 });
    drawClayBackdrop('wide', IMG.wide, { ...cam, t });

    const anchors = {};
    const walkIn = easeOut(seg(lt, 0.7, 4.0));
    const walkBob = lt < 4.0 ? Math.abs(Math.sin(t * 7)) * 1.0 : 0;
    const jx = lerp(250, 575, walkIn);
    const dx = lerp(1670, 1345, walkIn);

    const items = [
      {
        id: 'jenna', x: jx, y: 918, s: 12.2,
        opts: {
          t, giraffe: false, jump: walkBob, lean: 0.03 * wob(t, 0.8),
          handL: [-3.8, -9.8], handR: [2.8, -15.6 + wob(t, 2.2) * 0.6], handPoseR: 'wave',
          eyes: lt > 3.6 ? 'happy' : 'open', lookX: 0.25,
        },
      },
      { y: 924, custom: lightCfg => drawClaySuitcase(jx - 115, 922, 1.52, lightCfg) },
      {
        id: 'danny', x: dx, y: 920, s: 10.6,
        opts: {
          t, jump: walkBob + (lt > 4.5 ? Math.max(0, Math.sin(t * 5)) * 0.7 : 0),
          handL: [-3.8, -16.8], handR: [3.8, -14.8], eyes: 'happy', restMouth: 'grin', lookX: -0.2,
        },
      },
    ];

    const pals = [
      ['bertie', 735, 974, 0],
      ['eve', 855, 986, 0.5],
      ['zelie', 975, 980, 1.1],
      ['kringle', 1095, 988, 1.7],
      ['crumble', 1205, 974, 2.3],
    ];
    for (const [id, px0, py0, ph] of pals) {
      const isEveTalk = id === 'eve' && lt > 7.1;
      items.push({
        id, x: px0, y: lerp(py0 + 125, py0, walkIn), s: 14.5,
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

    renderStage(items, anchors, PLATE_META.wide.light);
    drawClayForegroundParallax('wide', t, cam);
    drawClayStudioFinish(t, { beamStrength: 0.80, fromLeft: false });

    clayTitleCard(seg(lt, 0.2, 0.9) * (1 - seg(lt, 3.0, 3.8)));
    clayLocationBanner('Damascus International Airport · مطار دمشق الدولي', 'Claymation Pilot · Touchdown in Syria', seg(lt, 3.6, 4.4) * (1 - seg(lt, 11.2, 12.0)));

    showBubbles(t, anchors, {
      jenna: { dx: 215, dy: -235, maxW: 470 },
      eve: { dx: 115, dy: -295, maxW: 510 },
    });
  }

  // =========================================================================
  // SHOT 2 (12.5–33.5 s): Airport Surprise at the Ablaq Welcome Arch!
  // =========================================================================
  function shot02_airport_surprise(t, lt, dur) {
    const cam = computeShotCam(t, lt, dur, {
      z0: 1.03, z1: 1.09, x0: -10, x1: 12, y0: -6, y1: -18, breath: 3.0, seed: 2,
      impulses: [
        { at: 0.35, amp: 7.5, freq: 34, zoom: 0.013 }, // Tabletop thump on Arabic Palm Pals surprise pop!
        { at: 12.5, amp: 6.5, freq: 40, zoom: 0.011 }, // Bertie BEEP-BEEP!
        { at: 16.2, amp: 6.5, freq: 38, zoom: 0.011 }, // Mashi TOOT-TOOT!
      ],
    });
    drawClayBackdrop('welcome', IMG.welcome, { ...cam, t });

    const anchors = {};
    const popK = backOut(seg(lt, 0.2, 0.9));
    const shock = lt >= 0.4 && lt < 4.4;
    const busDuel = lt >= 12.2 && lt < 20.5;

    const items = [
      {
        id: 'jenna', x: 335, y: 922, s: 12.8,
        opts: {
          t, giraffe: false, jump: shock ? kick(lt, 0.45, 5) * 1.4 : 0,
          handL: [-3.2, shock ? -16.8 : -11.8], handR: [3.2, shock ? -16.8 : -14.8],
          eyes: shock ? 'wide' : 'happy', brows: shock ? 'up' : 'none',
          restMouth: shock ? 'o' : 'smile', lookX: 0.55,
        },
      },
      {
        id: 'danny', x: 520, y: 928, s: 11.2,
        opts: {
          t, jump: shock ? kick(lt, 0.55, 5) * 1.3 : Math.max(0, Math.sin(t * 4.5)) * 0.35,
          handL: [-3.5, -14.8], handR: [3.5, -16.2],
          eyes: shock ? 'wide' : 'happy', restMouth: shock ? 'o' : 'grin', lookX: 0.6,
        },
      },
    ];

    const orig = [
      ['eve', 408, 992],
      ['zelie', 530, 985],
      ['bertie', 662, 1002],
      ['kringle', 788, 978],
      ['crumble', 898, 994],
    ];
    for (const [id, px0, py0] of orig) {
      const isBertie = id === 'bertie';
      const hop = isBertie && busDuel ? Math.abs(Math.sin(t * 10)) * 1.1 : (shock ? kick(lt, 0.5, 4.5) * 1.3 : 0);
      items.push({
        id, x: px0 + (isBertie && busDuel ? Math.sin(t * 8) * 14 : 0), y: py0, s: 15.4,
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

    const riseY = lerp(112, 0, popK);
    const arabic = [
      ['layalina', 1155, 990],
      ['mashi', 1335, 1000],
      ['zaatar', 1510, 990],
    ];
    for (const [id, px0, py0] of arabic) {
      const speaking = !!activeLine(t, id);
      const isMashi = id === 'mashi';
      const isZaatar = id === 'zaatar';
      const isLayalina = id === 'layalina';
      items.push({
        id, x: px0 + (isMashi && busDuel ? -Math.sin(t * 8) * 14 : 0), y: py0 + riseY, s: 16.0,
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

    // Sculpted clay welcome plaque beside Zaatar in front of the ablaq archway
    items.push({
      y: 968,
      custom: lightCfg => drawClayWelcomeSign(1718, 968 + riseY, 1.06 * clamp(popK), wob(t, 1.8) * 0.045, lightCfg),
    });

    X.save(); X.translate(cam.shakeX, cam.shakeY);
    renderStage(items, anchors, PLATE_META.welcome.light);
    X.restore();

    drawClayForegroundParallax('welcome', t, cam);
    drawClayStudioFinish(t, { beamStrength: 0.74, fromLeft: true });

    if (lt >= 0.35 && lt < 1.55) clayBurst('SURPRISE!', 1355, 435, 42, TERRACOTTA, lt - 0.35, -0.06);
    if (lt >= 12.5 && lt < 13.7) clayBurst('BEEP-BEEP!', 865, 465, 38, '#C93848', lt - 12.5, 0.05);
    if (lt >= 16.2 && lt < 17.4) clayBurst('TOOT-TOOT!', 1320, 450, 40, DAMASCUS_TEAL, lt - 16.2, -0.05);

    showBubbles(t, anchors, {
      layalina: { dx: 115, dy: -258, maxW: 510 },
      jenna: { dx: 235, dy: -235, maxW: 490 },
      zaatar: { dx: -95, dy: -262, maxW: 520 },
      bertie: { dx: 215, dy: -285, maxW: 480 },
      mashi: { dx: -45, dy: -268, maxW: 510 },
    });
  }

  scene({
    clay: true,
    grain: 0.7,     // Softens to subtle 24fps photographic studio sensor grain via fxEnabled('clay')
    vignette: 0,    // Handled by drawClayStudioFinish macro lens vignette
    duration: 33.5,
    fps: 24,
    bpm: 108,
    extraBottom: 112,
    drawFooter: drawArabicFooter,
    ready: READY,
    shots: [
      [0, shot01_arrival],
      [12.5, shot02_airport_surprise],
    ],
  });
})();
