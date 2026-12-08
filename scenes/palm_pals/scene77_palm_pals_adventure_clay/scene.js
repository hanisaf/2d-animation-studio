// scenes/palm_pals/scene77_palm_pals_adventure_clay/scene.js
// "Palm Pals: The Adventure (Claymation Edition)" — 180-second (3:00) 12-Shot Hybrid 2.5D Stop-Motion Claymation Short!
// Pairs 6 macro-photographed plasticine miniature diorama plates with:
//   - Fluid 24 fps procedural JS Palm Pals rigs rendered as tactile 2.5D clay figurines via clayify()
//   - Per-plate PLATE_META softbox lighting, cast shadows, macro DoF blur zones, practical tungsten lamp halos & occluders
//   - True 2.5D plate-pixel depth layering (Eve tucked under the real clay patchwork quilt in Shot 2, Dads walking
//     through the clay kitchen archway in Shot 5, and Dads peeking behind the real blossoming clay garden hedge in Shot 11!)
//   - Sculpted clayObject() hero props (explorer hat, gold key, sizzling skillet & clay steam beads, floppy/bitten
//     pancakes, swirling clay portals, chunky plasticine bear, rainbow clay heart) & beveled plasticine speech plaques.
(() => {
  const SCENE_ID = 'scene77_palm_pals_adventure_clay';
  const BASE = `${ASSETS.scene[SCENE_ID]?.dir || `scenes/palm_pals/${SCENE_ID}`}/art`;
  const CLAY_UMBER = '#3A212C';
  const WARM_PLUM = '#6E3C54';
  const OCHRE = '#D89638';
  const TERRACOTTA = '#BD4739';
  const SAGE_TEAL = '#246662';
  const easeInOut = u => { const k = clamp(u); return k * k * (3 - 2 * k); };
  const metaAsset = ASSETS.scene[SCENE_ID];
  const lines = metaAsset.dialogue;

  // ---------- Clay Diorama Plate Preloader (supports both HTTP paths & standalone data URLs) ----------
  const IMG = {};
  const MANIFEST = {
    bg_night: metaAsset?.artData?.bg_night || `${BASE}/bg_bedroom_night.jpg`,
    bg_day: metaAsset?.artData?.bg_day || `${BASE}/bg_bedroom_day.jpg`,
    bg_kitchen: metaAsset?.artData?.bg_kitchen || `${BASE}/bg_kitchen.jpg`,
    bg_entryway: metaAsset?.artData?.bg_entryway || `${BASE}/bg_entryway.jpg`,
    bg_adventure: metaAsset?.artData?.bg_adventure || `${BASE}/bg_adventure_world.jpg`,
    bg_lawn: metaAsset?.artData?.bg_lawn || `${BASE}/bg_sunny_lawn.jpg`,
  };

  function loadImage(src) {
    return new Promise((ok, bad) => {
      const im = new Image();
      im.onload = () => (im.decode ? im.decode().then(() => ok(im), () => ok(im)) : ok(im));
      im.onerror = () => bad(new Error('Failed to load claymation diorama plate: ' + src));
      im.src = src;
    });
  }

  const READY = Promise.all(
    Object.entries(MANIFEST).map(([k, src]) => loadImage(src).then(im => { IMG[k] = im; }))
  );

  // ---------- Per-Plate Physical Calibration Metadata ----------
  function mullionBand(u, v0, v1, hw = 0.008) {
    return [[u - hw, v0], [u + hw, v0], [u + hw, v1], [u - hw, v1]];
  }

  const PLATE_META = {
    bg_night: {
      light: {
        dir: [-0.46, -0.89], // Warm glowing bedside lamp on left + cool indigo moonlight from right window
        hiCol: '#FFE6B6',
        hiAmt: 0.13,
        shCol: '#1B1536',
        shAmt: 0.19,
        rim: 'rgba(182, 212, 255, 0.24)',
        rimPx: 5.0,
        rimBlur: 3.8,
        shade: 'rgba(22, 16, 46, 0.22)',
        shadePx: 13,
        shadeBlur: 6.5,
        bounce: 'rgba(210, 152, 92, 0.08)',
        texAlpha: 0.56,
        shadowColor: 'rgba(16, 12, 36, 0.34)',
        shadowSkew: -0.35,
        shadowScaleY: -0.16,
        shadowBlur: 6.5,
      },
      dofZones: { far: 2.2, mid: 0, near: 3.2 },
      lamps: [
        [0.132, 0.475, 118, 1, 0.56, 0.132, 0.68],
      ],
      windowOccluders: [
        mullionBand(0.645, 0.04, 0.39, 0.011),
      ],
    },
    bg_day: {
      light: {
        dir: [0.64, -0.77], // Bright morning sun streaming from upper-right arched window & doorway
        hiCol: '#FFF8EA',
        hiAmt: 0.12,
        shCol: '#2A1822',
        shAmt: 0.14,
        rim: 'rgba(255, 248, 226, 0.21)',
        rimPx: 5.0,
        rimBlur: 3.5,
        shade: 'rgba(42, 22, 32, 0.15)',
        shadePx: 12,
        shadeBlur: 6,
        bounce: 'rgba(226, 192, 150, 0.08)',
        texAlpha: 0.56,
        shadowColor: 'rgba(38, 22, 28, 0.25)',
        shadowSkew: 0.55,
        shadowScaleY: -0.18,
        shadowBlur: 5.5,
      },
      dofZones: { far: 2.2, mid: 0, near: 3.2 },
      lamps: [
        [0.132, 0.475, 48, 1, 0.14, 0.132, 0.64],
      ],
      windowOccluders: [
        mullionBand(0.645, 0.04, 0.39, 0.011),
      ],
    },
    bg_kitchen: {
      light: {
        dir: [0.60, -0.80], // Sunny kitchen window on upper-right + warm brass ceiling pendant lamp
        hiCol: '#FFF9EC',
        hiAmt: 0.12,
        shCol: '#291820',
        shAmt: 0.14,
        rim: 'rgba(255, 247, 222, 0.21)',
        rimPx: 5.0,
        rimBlur: 3.5,
        shade: 'rgba(40, 22, 30, 0.15)',
        shadePx: 12,
        shadeBlur: 6,
        bounce: 'rgba(226, 178, 120, 0.08)',
        texAlpha: 0.56,
        shadowColor: 'rgba(36, 20, 24, 0.25)',
        shadowSkew: 0.48,
        shadowScaleY: -0.18,
        shadowBlur: 5.5,
      },
      dofZones: { far: 2.1, mid: 0, near: 3.2 },
      lamps: [
        [0.502, 0.132, 114, 1, 0.40, 0.500, 0.78],
      ],
    },
    bg_entryway: {
      light: {
        dir: [0.46, -0.89], // Sunlit right front door sidelights + center brass pendant lantern
        hiCol: '#FFF7E4',
        hiAmt: 0.12,
        shCol: '#291722',
        shAmt: 0.14,
        rim: 'rgba(255, 245, 218, 0.20)',
        rimPx: 5.0,
        rimBlur: 3.5,
        shade: 'rgba(38, 20, 28, 0.16)',
        shadePx: 12,
        shadeBlur: 6,
        bounce: 'rgba(224, 180, 126, 0.08)',
        texAlpha: 0.56,
        shadowColor: 'rgba(36, 20, 26, 0.26)',
        shadowSkew: 0.36,
        shadowScaleY: -0.16,
        shadowBlur: 5.8,
      },
      dofZones: { far: 2.0, mid: 0, near: 3.2 },
      lamps: [
        [0.500, 0.195, 118, 1, 0.46, 0.500, 0.82],
        [0.136, 0.305, 84, 2, 0.34, 0.165, 0.78],
      ],
    },
    bg_adventure: {
      light: {
        dir: [0.65, -0.76], // Bright golden upper-right sun over Adventure World clearing
        hiCol: '#FFFDF0',
        hiAmt: 0.13,
        shCol: '#241820',
        shAmt: 0.14,
        rim: 'rgba(255, 250, 224, 0.23)',
        rimPx: 5.2,
        rimBlur: 3.5,
        shade: 'rgba(38, 22, 30, 0.15)',
        shadePx: 12,
        shadeBlur: 6,
        bounce: 'rgba(224, 188, 126, 0.09)',
        texAlpha: 0.56,
        shadowColor: 'rgba(38, 24, 22, 0.26)',
        shadowSkew: 0.58,
        shadowScaleY: -0.18,
        shadowBlur: 5.8,
      },
      dofZones: { far: 2.1, mid: 0, near: 3.3 },
      lamps: [],
      // Gnarled clay oak canopy & trunk so drifting 3D clay clouds pass cleanly BEHIND!
      skyOccluders: [
        [[0.0, 0.0], [0.58, 0.0], [0.615, 0.275], [0.525, 0.320], [0.415, 0.315], [0.355, 0.620], [0.160, 0.620], [0.0, 0.420]],
      ],
    },
    bg_lawn: {
      light: {
        dir: [0.68, -0.73], // Golden afternoon backyard sun from upper-right (matches baked hedge shadow!)
        hiCol: '#FFFDF2',
        hiAmt: 0.13,
        shCol: '#22241E',
        shAmt: 0.14,
        rim: 'rgba(255, 250, 226, 0.22)',
        rimPx: 5.2,
        rimBlur: 3.5,
        shade: 'rgba(30, 34, 24, 0.15)',
        shadePx: 12,
        shadeBlur: 6,
        bounce: 'rgba(156, 198, 114, 0.09)',
        texAlpha: 0.56,
        shadowColor: 'rgba(28, 38, 22, 0.28)',
        shadowSkew: 0.65,
        shadowScaleY: -0.16,
        shadowBlur: 6.0,
      },
      dofZones: { far: 2.1, mid: 0, near: 3.2 },
      lamps: [],
      skyOccluders: [
        // Butter-cream clay cottage & terracotta roof on left so drifting clay clouds pass cleanly behind!
        [[0.0, 0.0], [0.140, 0.0], [0.208, 0.165], [0.205, 0.660], [0.0, 0.660]],
      ],
    },
  };

  // ---------- Plate-to-Screen Coordinate Bridge & Seamless Depth-Occlusion Masks ----------
  function plateMetrics(img, cam = {}) {
    const zoom = cam.zoom ?? 1.02;
    const panX = (cam.panX ?? 0) + (cam.shakeX ?? 0);
    const panY = (cam.panY ?? 0) + (cam.shakeY ?? 0);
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

  function drawPlatePatch(img, cam, polyUV, alpha = 1) {
    if (!img || !polyUV?.length || alpha < 0.01) return;
    const m = plateMetrics(img, cam);
    X.save();
    X.globalAlpha *= alpha;
    X.translate(m.cx, m.cy);
    X.beginPath();
    polyUV.forEach(([u, v], i) => {
      const px = -m.dw / 2 + u * m.dw;
      const py = -m.dh / 2 + v * m.dh;
      if (i === 0) X.moveTo(px, py); else X.lineTo(px, py);
    });
    X.closePath();
    X.clip();
    X.drawImage(img, -m.dw / 2, -m.dh / 2, m.dw, m.dh);
    X.restore();
  }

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

  // ---------- Motivated Tabletop Camera Helper ----------
  function computeShotCam(t, lt, dur, cfg = {}) {
    const p = easeInOut(seg(lt, 0, dur));
    const zoom = lerp(cfg.z0 ?? 1.02, cfg.z1 ?? 1.07, p);
    const breathX = Math.sin(t * 0.48 + (cfg.seed ?? 0)) * (cfg.breath ?? 2.8);
    const breathY = Math.cos(t * 0.39 + (cfg.seed ?? 0) * 1.7) * ((cfg.breath ?? 2.8) * 0.55);
    const panX = lerp(cfg.x0 ?? 0, cfg.x1 ?? 0, p) + breathX;
    const panY = lerp(cfg.y0 ?? 0, cfg.y1 ?? 0, p) + breathY;
    let shakeX = cfg.shakeX ?? 0, shakeY = cfg.shakeY ?? 0, punchZoom = 0;
    for (const imp of cfg.impulses || []) {
      const age = lt - imp.at;
      if (age >= 0 && age < (imp.len ?? 0.55)) {
        const decay = Math.exp(-age * (imp.damp ?? 7.4));
        const amp = (imp.amp ?? 8) * decay;
        shakeX += Math.sin(age * (imp.freq ?? 38)) * amp * 0.7;
        shakeY += Math.cos(age * (imp.freq ?? 38) * 1.15) * amp;
        punchZoom += (imp.zoom ?? 0.012) * Math.sin(clamp(age / 0.20) * Math.PI) * decay;
      }
    }
    return { zoom: zoom + punchZoom, panX, panY, shakeX, shakeY };
  }

  // ---------- Tier A: Heavy-Clay Strip-Warp, Tungsten Lamp Glows & Sparkles ----------
  function warpImgWaveH(img, dw, dh, u0, v0, u1, v1, t, opts = {}) {
    const strips = opts.strips ?? 14;
    const amp = opts.amp ?? 2.4;
    const freq = opts.freq ?? 2.8;
    const speed = opts.speed ?? 1.45;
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

  function drawSparkleStar(x, y, r, col = '#FFF2C8', alpha = 1) {
    X.save();
    X.globalAlpha *= alpha;
    X.translate(x, y);
    X.fillStyle = col;
    X.beginPath();
    X.moveTo(0, -r);
    X.quadraticCurveTo(r * 0.14, -r * 0.14, r, 0);
    X.quadraticCurveTo(r * 0.14, r * 0.14, 0, r);
    X.quadraticCurveTo(-r * 0.14, r * 0.14, -r, 0);
    X.quadraticCurveTo(-r * 0.14, -r * 0.14, 0, -r);
    X.closePath();
    X.fill();
    X.restore();
  }

  // ---------- Tier B: Physically Integrated JS Clay Background Objects ----------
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

  // ---------- Location-Specific Living Clay Backdrop Painter (Runs INSIDE Plate Camera Transform!) ----------
  function paintLivingClayBackdrop(key, img, dw, dh, t) {
    const meta = PLATE_META[key];
    if (!meta) return;
    const px = u => -dw / 2 + u * dw;
    const py = v => -dh / 2 + v * dh;

    if (key === 'bg_night') {
      // Twinkling night stars + glowing crescent moon halo inside the arched bedroom window (occluded by mullion!)
      X.save();
      X.beginPath();
      X.moveTo(px(0.562), py(0.380));
      X.lineTo(px(0.562), py(0.185));
      X.quadraticCurveTo(px(0.646), py(-0.02), px(0.730), py(0.185));
      X.lineTo(px(0.730), py(0.380));
      X.closePath();
      X.clip();
      withPlateOccluders(dw, dh, meta.windowOccluders, () => {
        drawTungstenGlow(px(0.688), py(0.155), 76, t, 5, 0.36, '255, 246, 196', '224, 192, 118');
        const stars = [[0.588, 0.14], [0.616, 0.10], [0.605, 0.21], [0.628, 0.26], [0.668, 0.09], [0.708, 0.23], [0.674, 0.27]];
        stars.forEach(([su, sv], i) => {
          const tw = Math.pow(0.5 + 0.5 * Math.sin(t * (2.6 + (i % 3) * 0.7) + i * 2.1), 2);
          drawSparkleStar(px(su), py(sv), 3.0 + tw * 4.5, '#FFF8D4', 0.4 + 0.6 * tw);
        });
      });
      X.restore();
    }

    if (key === 'bg_day') {
      // Subtle DoF-blurred sculpted clay cloud puff drifting outside the sunny bedroom window!
      X.save();
      X.beginPath();
      X.moveTo(px(0.562), py(0.380));
      X.lineTo(px(0.562), py(0.185));
      X.quadraticCurveTo(px(0.646), py(-0.02), px(0.730), py(0.185));
      X.lineTo(px(0.730), py(0.380));
      X.closePath();
      X.clip();
      withPlateOccluders(dw, dh, meta.windowOccluders, () => {
        layer(() => {
          withLight(meta.light, () => {
            const u = frac(t * 0.015 + 0.22);
            drawClayCloudCluster(px(lerp(0.54, 0.76, u)), py(0.165), 0.44, t, 3);
          });
        }, { blur: meta.dofZones.far, alpha: 0.72 });
      });
      X.restore();
    }

    if (key === 'bg_kitchen') {
      // Breathing sunlit morning rays pouring diagonally from the arched kitchen window
      X.save();
      X.globalCompositeOperation = 'screen';
      const pulse = 0.84 + 0.16 * Math.sin(t * 0.9);
      const drift = Math.sin(t * 0.55) * 16;
      const g = X.createLinearGradient(px(0.67), py(0.18), px(0.32), py(0.86));
      g.addColorStop(0, `rgba(255, 246, 206, ${(0.20 * pulse).toFixed(3)})`);
      g.addColorStop(0.6, `rgba(255, 236, 184, ${(0.07 * pulse).toFixed(3)})`);
      g.addColorStop(1, 'rgba(255, 236, 184, 0)');
      X.fillStyle = g;
      X.beginPath();
      X.moveTo(px(0.60), py(0.15)); X.lineTo(px(0.75), py(0.18));
      X.lineTo(px(0.46) + drift, py(0.92)); X.lineTo(px(0.22) + drift, py(0.92));
      X.closePath();
      X.fill();
      X.restore();
    }

    if (key === 'bg_entryway') {
      // Warm sunlit sidelight bloom next to the arched front door
      drawTungstenGlow(px(0.592), py(0.395), 76, t, 4, 0.24, '255, 250, 224', '255, 234, 178');
      drawTungstenGlow(px(0.798), py(0.395), 76, t, 5, 0.24, '255, 250, 224', '255, 234, 178');
    }

    if (key === 'bg_adventure') {
      // Tier B: Drifting DoF-blurred sculpted 3D clay clouds passing BEHIND the gnarled clay oak canopy!
      withPlateOccluders(dw, dh, meta.skyOccluders, () => {
        layer(() => {
          withLight(meta.light, () => {
            for (let i = 0; i < 3; i++) {
              const u = frac(t * (0.008 + i * 0.0022) + i * 0.34);
              drawClayCloudCluster(px(lerp(-0.08, 1.08, u)), py(0.10 + (i % 2) * 0.11), 0.72 + (i % 2) * 0.22, t, i + 1);
            }
          });
        }, { blur: meta.dofZones.far, alpha: 0.78 });
      });
      // Subtle heavy-clay breeze sway on the overhanging oak bough
      warpImgWaveH(img, dw, dh, 0.405, 0.105, 0.620, 0.315, t, { strips: 12, amp: 2.2, freq: 2.6, speed: 1.4, anchor: 'top', padU: 0.006 });
    }

    if (key === 'bg_lawn') {
      // Tier B: Drifting DoF-blurred 3D clay clouds behind the terracotta clay cottage roof!
      withPlateOccluders(dw, dh, meta.skyOccluders, () => {
        layer(() => {
          withLight(meta.light, () => {
            for (let i = 0; i < 2; i++) {
              const u = frac(t * (0.009 + i * 0.002) + i * 0.48);
              drawClayCloudCluster(px(lerp(-0.08, 1.08, u)), py(0.12 + i * 0.09), 0.68 + i * 0.18, t, i + 7);
            }
          });
        }, { blur: meta.dofZones.far, alpha: 0.76 });
      });
    }

    // Shared Tier A: Practical miniature tungsten lamp halos + breathing floor pools!
    for (const [lu, lv, lr, sd, st, pu, pv] of meta.lamps || []) {
      drawTungstenGlow(px(lu), py(lv), lr, t, sd, st);
      const flick = 0.85 + 0.15 * Math.sin(t * 3.6 + sd * 1.9);
      X.save();
      X.globalCompositeOperation = 'screen';
      const pg = X.createRadialGradient(px(pu), py(pv), 4, px(pu), py(pv), lr * 1.15);
      pg.addColorStop(0, `rgba(255, 222, 146, ${(0.12 * flick).toFixed(3)})`);
      pg.addColorStop(1, 'rgba(255, 200, 114, 0)');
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
    const panX = (opts.panX ?? 0) + (opts.shakeX ?? 0);
    const panY = (opts.panY ?? 0) + (opts.shakeY ?? 0);
    const alpha = opts.alpha ?? 1;
    const baseScale = Math.max(W / img.width, H / img.height);
    const dw = img.width * baseScale * zoom;
    const dh = img.height * baseScale * zoom;

    X.save();
    X.globalAlpha *= alpha;
    X.translate(W / 2 + panX, H / 2 + panY);
    X.drawImage(img, -dw / 2, -dh / 2, dw, dh);
    if (opts.t !== undefined && !opts.skipLive) paintLivingClayBackdrop(key, img, dw, dh, opts.t);
    X.restore();

    if (opts.tint) {
      X.save();
      X.fillStyle = opts.tint;
      X.fillRect(0, 0, W, H);
      X.restore();
    }
  }

  // ---------- Near-DoF 2.5D Foreground Corner Clay Parallax ----------
  function drawClayForegroundParallax(key, t, cam = {}) {
    const meta = PLATE_META[key];
    if (!meta) return;
    const pxOff = (cam.panX ?? 0) * 1.45;
    const pyOff = (cam.panY ?? 0) * 1.32;

    if (key === 'bg_adventure' || key === 'bg_lawn') {
      // Softly defocused overhanging sculpted clay foliage tucked cleanly in extreme top corners!
      layer(() => {
        withLight(meta.light, () => {
          clayObject(() => {
            const sway = Math.sin(t * 1.35) * 0.032;
            X.save();
            X.translate(-22 + pxOff, -16 + pyOff);
            X.rotate(sway);
            const leaves = [[58, 44, 0.35], [108, 62, -0.25], [156, 82, 0.25], [46, 98, 0.72]];
            for (const [lx, ly, la] of leaves) {
              X.save();
              X.translate(lx, ly); X.rotate(la);
              ellipse(0, 0, 38, 18, { fill: key === 'bg_adventure' ? '#497B47' : '#588B4E', stroke: CLAY_UMBER, lwPx: 2.4 });
              X.restore();
            }
            X.restore();
          }, { shadow: false, dropShadow: false });
        });
      }, { blur: meta.dofZones.near, alpha: 0.78 });
    }
  }

  // ---------- Macro Studio Lighting Finish (Softbox Shafts, Studio Dust Motes & Lens Vignette) ----------
  function drawClayStudioFinish(t, opts = {}) {
    const strength = opts.beamStrength ?? 0.75;
    const night = !!opts.night;
    if (strength > 0) {
      X.save();
      if (!night) {
        const pulse = 0.88 + 0.12 * Math.sin(t * 0.8);
        const shift = Math.sin(t * 0.42) * 20;
        const g = X.createLinearGradient(W, 0, W * 0.25, H);
        g.addColorStop(0, `rgba(255, 246, 222, ${(0.15 * strength * pulse).toFixed(3)})`);
        g.addColorStop(0.55, `rgba(255, 236, 200, ${(0.05 * strength * pulse).toFixed(3)})`);
        g.addColorStop(1, 'rgba(255, 236, 200, 0)');
        X.fillStyle = g;
        X.beginPath();
        X.moveTo(W * 0.72 + shift * 0.4, 0); X.lineTo(W, 0); X.lineTo(W, H * 0.62);
        X.lineTo(W * 0.24 + shift, H); X.lineTo(W * 0.08 + shift, H); X.closePath();
        X.fill();
      }
      for (let i = 0; i < 20; i++) {
        const mx = ((i * 203.7 + t * (8 + (i % 5) * 3.0)) % (W + 80)) - 40;
        const my = ((i * 119.3 + Math.sin(t * 0.85 + i * 1.4) * 24 + t * 4.0) % (H + 60)) - 30;
        const pulse = 0.24 + 0.38 * (0.5 + 0.5 * Math.sin(t * 2.0 + i * 2.3));
        X.fillStyle = night
          ? `rgba(220, 234, 255, ${(pulse * strength * 0.85).toFixed(3)})`
          : `rgba(255, 248, 228, ${(pulse * strength).toFixed(3)})`;
        X.beginPath(); X.arc(mx, my, 1.5 + (i % 4) * 0.9, 0, TAU); X.fill();
      }
      X.restore();
    }

    // Authentic miniature macro lens edge vignette
    X.save();
    const vg = X.createRadialGradient(W / 2, H / 2, H * 0.44, W / 2, H / 2, W * 0.68);
    vg.addColorStop(0, 'rgba(38, 20, 30, 0)');
    vg.addColorStop(1, `rgba(38, 20, 30, ${opts.vignette ?? 0.24})`);
    X.fillStyle = vg;
    X.fillRect(0, 0, W, H);
    X.restore();
  }

  // ---------- Fluid 24 fps Clay Character Wrapper (Uses Engine clayify()!) ----------
  function drawClayPal(pal, x, y, s, opts = {}, lightCfg = PLATE_META.bg_day.light) {
    const t = opts.t ?? 0;
    const jump = opts.jump ?? 0;
    const useClay = fxEnabled('clay');
    const rigOpts = {
      t,
      pal,
      mouth: mouthFor(t, pal, opts.restMouth ?? 'smile', opts.mouth),
      noShadow: useClay || fxEnabled('shadows') || !!opts.noShadow,
      ...opts,
    };

    const A = withLight(lightCfg, () => clayify(() => palmPals(x, y, s, rigOpts), {
      x, y, s, jump,
      flip: !!opts.flip,
      shadow: opts.noShadow ? false : 'floor',
      contactRx: s * 3.8,
      contactRy: Math.max(9, s * 0.86),
      contactAlpha: 0.48,
      ...(opts.reflect ? { reflect: typeof opts.reflect === 'number' ? opts.reflect : 0.08, reflectBlur: 2.0 } : {}),
    }));

    // Optional tactile sculpted clay character overlays
    if (opts.scuffed) drawClayScuffs(A, s, lightCfg);
    if (opts.hat && A?.top) drawClayHat(A.top[0], A.top[1] - s * 0.20, s * 0.095, opts.hatRot ?? 0, lightCfg);
    if (opts.heartEyes) drawClayHeartEyes(A, s, opts.heartPulse ?? 1, lightCfg);
    if (opts.deadpan) drawDeadpanOverlay(A, s);
    if (opts.laughTears) drawClayLaughTears(A, s, t, lightCfg);
    if (opts.angryCloud && A?.top) drawClayAngryCloud(A.top[0], A.top[1] - s * 2.15, s * 0.072, t, lightCfg);
    if (opts.spatula && A?.handR) drawClaySpatula(A.handR[0] + s * 0.42, A.handR[1] - s * 0.38, s * 0.072, 0.22, lightCfg);

    return A;
  }

  // ---------- Sculpted Clay Hero Props & Comic Gags (All via clayObject()!) ----------
  function drawClayHat(x, y, sc = 1, rot = 0, lightCfg = PLATE_META.bg_adventure.light) {
    withLight(lightCfg, () => clayObject(() => {
      X.save();
      X.translate(x, y);
      X.rotate(rot);
      X.scale(sc, sc);
      const crown = [[-35, 5], [-29, -32], [-14, -45], [0, -48], [14, -45], [29, -32], [35, 5]];
      shape(crown, { fill: '#9C6840', stroke: CLAY_UMBER, lwPx: 3.4, smooth: 0.46 });
      for (let gx = -22; gx <= 22; gx += 14) line([[gx, -42], [gx, 4]], { stroke: '#633C22', lwPx: 2.6 });
      for (let gy = -32; gy <= -6; gy += 13) line([[-30, gy], [30, gy]], { stroke: '#633C22', lwPx: 2.6 });
      shape(rectPts(-35, -9, 70, 11), { fill: '#5B3720', stroke: CLAY_UMBER, lwPx: 2.4, smooth: 0.22 });
      ellipse(0, 6, 56, 15, { fill: '#AD774D', stroke: CLAY_UMBER, lwPx: 3.4 });
      X.restore();
    }, { x, y, s: 12 * sc, pad: [72 * sc + 26, 68 * sc + 26, 36 * sc + 26], shadow: false }));
  }

  function drawClayKey(x, y, sc = 1, rot = 0, glow = 0, lightCfg = PLATE_META.bg_adventure.light) {
    if (glow > 0.02) {
      drawTungstenGlow(x + 12 * sc, y, 56 * sc, rot * 2, 1, 0.62 * glow, '255, 242, 168', '242, 188, 62');
    }
    withLight(lightCfg, () => clayObject(() => {
      X.save();
      X.translate(x, y);
      X.rotate(rot);
      X.scale(sc, sc);
      shape(rectPts(8, -6, 48, 12), { fill: '#EDBC44', stroke: CLAY_UMBER, lwPx: 3.0, smooth: 0.28 });
      shape(rectPts(32, 4, 9, 14), { fill: '#EDBC44', stroke: CLAY_UMBER, lwPx: 2.6, smooth: 0.24 });
      shape(rectPts(43, 4, 9, 18), { fill: '#EDBC44', stroke: CLAY_UMBER, lwPx: 2.6, smooth: 0.24 });
      circle(-4, 0, 17, { fill: '#F7D262', stroke: CLAY_UMBER, lwPx: 3.2 });
      circle(-4, 0, 6.8, { fill: '#4A3122', stroke: CLAY_UMBER, lwPx: 2.0 });
      X.restore();
    }, { x, y, s: 11 * sc, pad: [70 * sc + 26, 46 * sc + 26, 46 * sc + 26], shadow: false }));
  }

  function drawClayPancake(x, y, sc = 1, rot = 0, stack = 1, lightCfg = PLATE_META.bg_kitchen.light) {
    withLight(lightCfg, () => clayObject(() => {
      X.save();
      X.translate(x, y);
      X.rotate(rot);
      X.scale(sc, sc);
      for (let i = 0; i < stack; i++) {
        const oy = -i * 11;
        ellipse(0, oy + 5, 37, 19, { fill: '#BC7132', stroke: CLAY_UMBER, lwPx: 2.8 });
        ellipse(0, oy, 36, 18, { fill: '#E8A352', stroke: CLAY_UMBER, lwPx: 2.6 });
        ellipse(-5, oy - 3, 24, 10, { fill: '#F6C782', stroke: null });
      }
      const topY = -(stack - 1) * 11;
      shape([[-10, topY - 10], [10, topY - 10], [12, topY - 1], [-8, topY - 1]], { fill: '#FCEB96', stroke: CLAY_UMBER, lwPx: 2.0, smooth: 0.25 });
      X.restore();
    }, { x, y, s: 11 * sc, pad: [54 * sc + 24, (32 + stack * 14) * sc + 24, 34 * sc + 24], shadow: false }));
  }

  function drawClayFloppyPancake(x, y, sc = 1, lightCfg = PLATE_META.bg_kitchen.light) {
    withLight(lightCfg, () => clayObject(() => {
      X.save();
      X.translate(x, y);
      X.scale(sc, sc);
      shape([[-34, 24], [-30, 4], [-14, -12], [12, -13], [32, -3], [28, 10], [10, 12], [-8, 10], [-18, 28], [-28, 30]],
        { fill: '#BD7434', stroke: CLAY_UMBER, lwPx: 3.0, smooth: 0.48 });
      shape([[-32, 20], [-28, 1], [-13, -14], [12, -15], [31, -5], [26, 6], [8, 7], [-10, 5], [-19, 23], [-27, 25]],
        { fill: '#E6A250', stroke: CLAY_UMBER, lwPx: 2.6, smooth: 0.48 });
      ellipse(4, -7, 16, 5.5, { fill: '#F5C982', stroke: null, rot: 0.08 });
      X.restore();
    }, { x, y, s: 11 * sc, pad: [50 * sc + 24, 42 * sc + 24, 46 * sc + 24], shadow: false }));
  }

  function drawClayBittenPancake(x, y, sc = 1, rot = 0, lightCfg = PLATE_META.bg_kitchen.light) {
    withLight(lightCfg, () => clayObject(() => {
      X.save();
      X.translate(x, y);
      X.rotate(rot);
      X.scale(sc, sc);
      const pts = [[-18, -10], [4, -14], [24, -8], [28, 2], [20, 12], [0, 14], [-14, 10], [-10, 4], [-16, 0], [-11, -5]];
      shape(pts, { fill: '#BD7434', stroke: CLAY_UMBER, lwPx: 2.6, smooth: 0.35 });
      X.translate(0, -3);
      shape(pts, { fill: '#E8A352', stroke: CLAY_UMBER, lwPx: 2.4, smooth: 0.35 });
      ellipse(6, -2, 12, 5.5, { fill: '#F5C982', stroke: null });
      X.restore();
    }, { x, y, s: 10 * sc, pad: [44 * sc + 22, 32 * sc + 22, 32 * sc + 22], shadow: false }));
  }

  function drawClaySkillet(x, y, sc = 1, hasPancake = true, t = 0, lightCfg = PLATE_META.bg_kitchen.light) {
    withLight(lightCfg, () => clayObject(() => {
      X.save();
      X.translate(x, y);
      X.scale(sc, sc);
      shape(rectPts(-66, -6, 40, 12), { fill: '#4E444D', stroke: CLAY_UMBER, lwPx: 2.8, smooth: 0.25 });
      ellipse(0, 5, 36, 13.5, { fill: '#372E38', stroke: CLAY_UMBER, lwPx: 2.8 });
      ellipse(0, 0, 34, 11.5, { fill: '#574E5B', stroke: CLAY_UMBER, lwPx: 2.4 });
      if (hasPancake) {
        ellipse(0, -1, 24, 8, { fill: '#E6A250', stroke: CLAY_UMBER, lwPx: 2.0 });
        ellipse(-3, -2, 13, 4.2, { fill: '#F6CB84', stroke: null });
      }
      // Stop-motion rising cream-white sculpted clay steam beads (Rule 1 material translation!)
      for (let i = 0; i < 6; i++) {
        const u = frac(t * 0.72 + i / 6);
        const bx = (i % 3 - 1) * 14 + Math.sin(t * 3.2 + i * 1.9) * 5;
        const by = -12 - u * 44;
        const r = lerp(4.8, 2.2, u);
        circle(bx, by, r, { fill: '#FFFBF2', stroke: CLAY_UMBER, lwPx: 1.2, alpha: Math.sin(u * Math.PI) * 0.85 });
      }
      X.restore();
    }, { x, y, s: 11 * sc, pad: [82 * sc + 28, 72 * sc + 28, 30 * sc + 28], shadow: 'table', contactRx: 34 * sc, contactRy: 8 * sc, contactAlpha: 0.36 }));
  }

  function drawClaySpatula(x, y, sc = 1, rot = 0, lightCfg = PLATE_META.bg_kitchen.light) {
    withLight(lightCfg, () => clayObject(() => {
      X.save();
      X.translate(x, y);
      X.rotate(rot);
      X.scale(sc, sc);
      shape(rectPts(-4.5, -34, 9, 36), { fill: '#865F4A', stroke: CLAY_UMBER, lwPx: 2.6, smooth: 0.25 });
      shape(rectPts(-16, -55, 32, 23), { fill: '#BCC5CE', stroke: CLAY_UMBER, lwPx: 2.8, smooth: 0.22 });
      line([[-6, -49], [-6, -38]], { stroke: CLAY_UMBER, lwPx: 2.2 });
      line([[6, -49], [6, -38]], { stroke: CLAY_UMBER, lwPx: 2.2 });
      X.restore();
    }, { x, y, s: 10 * sc, pad: [36 * sc + 20, 68 * sc + 20, 24 * sc + 20], shadow: false }));
  }

  function drawClayAngryCloud(x, y, sc = 1, t = 0, lightCfg = PLATE_META.bg_entryway.light) {
    const jx = Math.sin(t * 15) * 3, jy = Math.cos(t * 13) * 2;
    withLight(lightCfg, () => clayObject(() => {
      X.save();
      X.translate(x + jx, y + jy);
      X.scale(sc, sc);
      ellipse(0, 4, 46, 20, { fill: '#4C3B4E', stroke: CLAY_UMBER, lwPx: 2.4 });
      circle(-24, -4, 18, { fill: '#5B485E', stroke: CLAY_UMBER, lwPx: 2.2 });
      circle(22, -3, 17, { fill: '#4A394D', stroke: CLAY_UMBER, lwPx: 2.2 });
      circle(0, -12, 20, { fill: '#644F68', stroke: CLAY_UMBER, lwPx: 2.2 });
      // Sculpted yellow lightning bolt popping out!
      shape([[-4, 6], [6, 6], [0, 18], [9, 18], [-6, 36], [-2, 22], [-10, 22]], { fill: '#F7CE54', stroke: CLAY_UMBER, lwPx: 1.8, smooth: 0.12 });
      X.restore();
    }, { x: x + jx, y: y + jy, s: 11 * sc, pad: [64 * sc + 24, 48 * sc + 24, 52 * sc + 24], shadow: false }));
  }

  function drawClayHeartEyes(A, s, pulseAmt = 1, lightCfg = PLATE_META.bg_kitchen.light) {
    if (!A?.eyeL || !A?.eyeR) return;
    withLight(lightCfg, () => clayObject(() => {
      for (const pt of [A.eyeL, A.eyeR]) {
        const r = s * 1.0 * pulseAmt;
        X.save();
        X.translate(pt[0], pt[1]);
        X.beginPath();
        X.moveTo(0, r * 0.82);
        X.bezierCurveTo(-r * 1.15, r * 0.15, -r * 1.05, -r * 0.78, -r * 0.45, -r * 0.78);
        X.bezierCurveTo(-r * 0.12, -r * 0.78, 0, -r * 0.38, 0, -r * 0.28);
        X.bezierCurveTo(0, -r * 0.38, r * 0.12, -r * 0.78, r * 0.45, -r * 0.78);
        X.bezierCurveTo(r * 1.05, -r * 0.78, r * 1.15, r * 0.15, 0, r * 0.82);
        X.closePath();
        X.fillStyle = '#EB5C8E'; X.fill();
        X.strokeStyle = CLAY_UMBER; X.lineWidth = Math.max(2.2, s * 0.12); X.stroke();
        circle(-r * 0.34, -r * 0.32, r * 0.17, { fill: 'rgba(255,255,255,0.85)', stroke: null });
        X.restore();
      }
    }, { x: (A.eyeL[0] + A.eyeR[0]) * 0.5, y: A.eyeL[1], s, pad: [s * 5, s * 3, s * 3], shadow: false }));
  }

  function drawDeadpanOverlay(A, s) {
    if (!A?.eyeL || !A?.eyeR || !A?.mouth) return;
    for (const pt of [A.eyeL, A.eyeR]) {
      circle(pt[0], pt[1], s * 0.96, { fill: '#FFFDF8', stroke: CLAY_UMBER, lwPx: clamp(s * 0.14, 2.4, 4.2) });
      circle(pt[0], pt[1], s * 0.28, { fill: CLAY_UMBER, stroke: null });
    }
    shape(rectPts(A.mouth[0] - s * 1.1, A.mouth[1] - s * 0.42, s * 2.2, s * 0.9), { fill: '#E57AA5', stroke: null });
    line([[A.mouth[0] - s * 0.68, A.mouth[1]], [A.mouth[0] + s * 0.68, A.mouth[1]]], { stroke: CLAY_UMBER, lwPx: clamp(s * 0.16, 2.4, 4.2) });
  }

  function drawClayScuffs(A, s, lightCfg) {
    if (!A?.center) return;
    const [cx, cy] = A.center;
    for (const [dx, dy, ang] of [[-2.3, -1.1, -0.3], [2.4, -0.6, 0.25], [-1.3, 2.1, 0.15]]) {
      X.save();
      X.translate(cx + dx * s, cy + dy * s);
      X.rotate(ang);
      line([[-s * 0.48, -s * 0.16], [s * 0.48, -s * 0.16]], { stroke: '#7D5B47', lwPx: 2.5 });
      line([[-s * 0.35, s * 0.14], [s * 0.35, s * 0.14]], { stroke: '#7D5B47', lwPx: 2.2 });
      X.restore();
    }
    withLight(lightCfg, () => clayObject(() => {
      X.save();
      X.translate(cx + s * 1.5, cy - s * 1.9);
      X.rotate(-0.24);
      shape(rectPts(-s * 0.98, -s * 0.40, s * 1.96, s * 0.80), { fill: '#F7DCBC', stroke: CLAY_UMBER, lwPx: 2.2, smooth: 0.25 });
      shape(rectPts(-s * 0.3, -s * 0.34, s * 0.6, s * 0.68), { fill: '#FFF5EA', stroke: null });
      X.restore();
    }, { x: cx + s * 1.5, y: cy - s * 1.9, s: s * 0.45, pad: [s * 2.5, s * 2, s * 2], shadow: false }));
  }

  function drawClayLaughTears(A, s, t, lightCfg) {
    if (!A?.eyeL || !A?.eyeR) return;
    const j = Math.sin(t * 18) * 3;
    withLight(lightCfg, () => clayObject(() => {
      for (const [pt, sd] of [[A.eyeL, -1], [A.eyeR, 1]]) {
        ellipse(pt[0] + sd * s * 1.85, pt[1] + j * 0.4, s * 0.56, s * 0.28, { fill: '#88CFEB', stroke: CLAY_UMBER, lwPx: 2, rot: sd * 0.35 });
        ellipse(pt[0] + sd * s * 3.0, pt[1] + s * 0.55 - j * 0.5, s * 0.36, s * 0.2, { fill: '#88CFEB', stroke: CLAY_UMBER, lwPx: 1.6, rot: sd * 0.5 });
      }
    }, { x: (A.eyeL[0] + A.eyeR[0]) * 0.5, y: A.eyeL[1], s, pad: [s * 6, s * 3, s * 3], shadow: false }));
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

  // Sculpted Plasticine Portal (Rolled-Clay Ring + Swirling Vortex + Orbiting Clay Beads!)
  function drawClayPortal(x, y, rx, ry, variant = 'blue', t = 0, openK = 1, lightCfg = PLATE_META.bg_day.light) {
    const sc = backOut(clamp(openK));
    if (sc < 0.02) return;

    if (variant === 'locked') {
      withLight(lightCfg, () => clayObject(() => {
        X.save();
        X.translate(x, y);
        X.scale(sc, sc);
        ellipse(0, 0, rx, ry, { fill: '#5C5668', stroke: CLAY_UMBER, lwPx: 4.5 });
        ellipse(0, 0, rx * 0.84, ry * 0.84, { fill: '#3E384A', stroke: CLAY_UMBER, lwPx: 3.4 });
        for (let i = 0; i < 3; i++) {
          ellipse(0, 0, rx * (0.64 - i * 0.16), ry * (0.64 - i * 0.16), { fill: null, stroke: 'rgba(198, 214, 230, 0.30)', lwPx: 3.2 });
        }
        // Sculpted wooden clay sign plaque + golden clay keyhole
        shape(rectPts(-rx * 0.76, -ry * 0.36, rx * 1.52, ry * 0.72), { fill: '#F3E3C4', stroke: '#7B533B', lwPx: 4.4, smooth: 0.16 });
        circle(0, ry * 0.19, 15, { fill: '#ECBC48', stroke: CLAY_UMBER, lwPx: 2.8 });
        circle(0, ry * 0.16, 4.6, { fill: '#34222D', stroke: null });
        shape([[-3, ry * 0.17], [3, ry * 0.17], [4.8, ry * 0.28], [-4.8, ry * 0.28]], { fill: '#34222D', stroke: null });
        stampedText('FIND THE KEY', 0, -ry * 0.16, Math.round(rx * 0.17), CLAY_UMBER, 'center', FONT_TALK, '700');
        stampedText('TO OPEN PORTAL', 0, 1, Math.round(rx * 0.16), WARM_PLUM, 'center', FONT_TALK, '700');
        X.restore();
      }, { x, y, s: 16, pad: [rx * 1.2 + 30, ry * 1.2 + 30, ry * 1.2 + 30], shadow: 'floor', contactRx: rx * 0.85, contactRy: 18, contactAlpha: 0.34 }));
      return;
    }

    const isGold = variant === 'gold';
    const outer = isGold ? '#DC9834' : '#3064AD';
    const mid = isGold ? '#F4C960' : '#5B9BE0';
    const core = isGold ? '#FFF8DA' : '#D9F0FC';

    X.save();
    X.translate(x, y);
    X.scale(sc, sc);
    // Warm volumetric portal glow onto room
    X.save();
    X.globalCompositeOperation = 'screen';
    const g = X.createRadialGradient(0, 0, rx * 0.18, 0, 0, rx * 1.52);
    g.addColorStop(0, isGold ? 'rgba(255, 224, 122, 0.56)' : 'rgba(116, 178, 240, 0.54)');
    g.addColorStop(1, 'rgba(255, 224, 122, 0)');
    X.fillStyle = g;
    X.beginPath(); X.ellipse(0, 0, rx * 1.52, ry * 1.44, 0, 0, TAU); X.fill();
    X.restore();
    X.restore();

    withLight(lightCfg, () => clayObject(() => {
      X.save();
      X.translate(x, y);
      X.scale(sc, sc);
      ellipse(0, 0, rx, ry, { fill: outer, stroke: CLAY_UMBER, lwPx: 5.0 });
      ellipse(0, 0, rx * 0.78, ry * 0.78, { fill: mid, stroke: null });
      ellipse(0, 0, rx * 0.48, ry * 0.48, { fill: core, stroke: null });
      X.strokeStyle = isGold ? '#FFFBEB' : '#EBF6FF';
      X.lineWidth = 5.0; X.lineCap = 'round';
      for (let k = 0; k < 4; k++) {
        X.beginPath();
        const a0 = k * (Math.PI / 2) + t * (isGold ? 3.8 : 3.2);
        for (let step = 0; step <= 24; step++) {
          const u = step / 24, ang = a0 + u * 3.8, rFrac = 0.16 + u * 0.76;
          const sx = Math.cos(ang) * rx * rFrac, sy = Math.sin(ang) * ry * rFrac;
          if (step === 0) X.moveTo(sx, sy); else X.lineTo(sx, sy);
        }
        X.stroke();
      }
      // Orbiting sculpted glowing clay beads around the rim!
      for (let i = 0; i < 8; i++) {
        const a = i * (TAU / 8) + t * 1.2;
        const r = 6.5 + 2.5 * Math.sin(t * 5 + i);
        circle(Math.cos(a) * rx * 1.04, Math.sin(a) * ry * 1.03, r, {
          fill: isGold ? '#FFF2B2' : '#CFEFFF', stroke: CLAY_UMBER, lwPx: 1.4,
        });
      }
      X.restore();
    }, { x, y, s: 16, pad: [rx * 1.3 + 30, ry * 1.3 + 30, ry * 1.3 + 30], shadow: 'floor', contactRx: rx * 0.85, contactRy: 18, contactAlpha: 0.30 }));
  }

  // Sculpted Chunky Clay Bear (Shot 8 Bear Chase!)
  function drawClayBear(x, y, sc, t, lightCfg = PLATE_META.bg_adventure.light) {
    const bob = Math.abs(Math.sin(t * 11)) * 18 * sc;
    const stride = Math.sin(t * 11);
    withLight(lightCfg, () => clayObject(() => {
      X.save();
      X.translate(x, y - bob);
      X.scale(sc, sc);
      ellipse(-44 + stride * 24, -14, 34, 24, { fill: '#6E4630', stroke: CLAY_UMBER, lwPx: 4.2, rot: stride * 0.3 });
      ellipse(44 - stride * 24, -14, 34, 24, { fill: '#6E4630', stroke: CLAY_UMBER, lwPx: 4.2, rot: -stride * 0.3 });
      ellipse(0, -108, 108, 96, { fill: '#8B5A3C', stroke: CLAY_UMBER, lwPx: 4.6 });
      ellipse(12, -92, 62, 56, { fill: '#BA8862', stroke: null });
      ellipse(-98, -118, 42, 24, { fill: '#8B5A3C', stroke: CLAY_UMBER, lwPx: 4.2, rot: 0.45 + stride * 0.25 });
      ellipse(104, -124, 44, 24, { fill: '#8B5A3C', stroke: CLAY_UMBER, lwPx: 4.2, rot: -0.35 - stride * 0.25 });
      circle(-56, -214, 28, { fill: '#8B5A3C', stroke: CLAY_UMBER, lwPx: 4.2 });
      circle(-56, -214, 15, { fill: '#C99670', stroke: null });
      circle(56, -214, 28, { fill: '#8B5A3C', stroke: CLAY_UMBER, lwPx: 4.2 });
      circle(56, -214, 15, { fill: '#C99670', stroke: null });
      ellipse(0, -178, 76, 66, { fill: '#8B5A3C', stroke: CLAY_UMBER, lwPx: 4.6 });
      ellipse(16, -162, 36, 26, { fill: '#DBB08B', stroke: CLAY_UMBER, lwPx: 3.2 });
      ellipse(20, -172, 14, 9, { fill: '#352028', stroke: null });
      ellipse(18, -148, 22, 14, { fill: '#75293D', stroke: CLAY_UMBER, lwPx: 3.0 });
      circle(-14, -188, 9, { fill: '#352028', stroke: null });
      circle(32, -188, 9, { fill: '#352028', stroke: null });
      circle(-17, -191, 3.2, { fill: '#FFFFFF', stroke: null });
      circle(29, -191, 3.2, { fill: '#FFFFFF', stroke: null });
      line([[-30, -206], [-2, -196]], { stroke: CLAY_UMBER, lwPx: 5.5 });
      line([[48, -206], [20, -196]], { stroke: CLAY_UMBER, lwPx: 5.5 });
      X.restore();
    }, {
      x, y, s: 24 * sc, jump: bob / (24 * sc),
      pad: [165 * sc + 36, 280 * sc + 36, 40 * sc + 36],
      shadow: 'floor', contactRx: 112 * sc, contactRy: 22 * sc, contactAlpha: 0.44,
    }));
  }

  function drawClayRainbowHeart(x, y, r = 90, t = 0, lightCfg = PLATE_META.bg_adventure.light) {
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
    withLight(lightCfg, () => clayObject(() => {
      X.save();
      X.translate(x, y);
      X.scale(pulse, pulse);
      ['#E87094', '#ECA556', '#F4D870', '#78BA78', '#70B2DC', '#B488CC'].forEach((col, i) => {
        drawH(1 - i * 0.13);
        X.fillStyle = col; X.fill();
        if (i === 0) { X.strokeStyle = CLAY_UMBER; X.lineWidth = 5; X.lineJoin = 'round'; X.stroke(); }
      });
      circle(-r * 0.36, -r * 0.34, r * 0.14, { fill: 'rgba(255,255,255,0.8)', stroke: null });
      X.restore();
    }, { x, y, s: 18, pad: [r * 1.5, r * 1.3, r * 1.3], shadow: false }));
  }

  // ---------- Tactile Beveled Plasticine Plaques, Speech/Thought Bubbles & SFX Medallions ----------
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
    X.fillStyle = 'rgba(255, 252, 244, 0.72)';
    X.fillText(txt, x + 0.8, y + 1.4);
    X.fillStyle = col;
    X.fillText(txt, x, y);
    X.restore();
  }

  function drawClayPellet(x, y, r, col = '#DCA544') {
    const g = X.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    g.addColorStop(0, mixCol(col, '#FFF9EC', 0.38));
    g.addColorStop(0.55, col);
    g.addColorStop(1, mixCol(col, '#2B1520', 0.34));
    X.fillStyle = g;
    X.beginPath(); X.arc(x, y, r, 0, TAU); X.fill();
  }

  function drawClayBanner(txt, x, y, k = 1, opts = {}) {
    if (k < 0.02) return;
    const size = opts.size ?? 36;
    X.save();
    X.font = `700 ${size}px ${FONT_TALK}`;
    const tw = X.measureText(txt).width + 88;
    const th = size + 36;
    const sc = 0.88 + 0.12 * backOut(clamp(k));
    X.translate(x, y);
    X.scale(sc, sc);
    X.globalAlpha = clamp(k);
    drawClayPlaque(-tw / 2, -th / 2, tw, th, 24, {
      topCol: opts.topCol || '#FDF6E8',
      botCol: opts.botCol || '#E6D2B5',
      borderCol: opts.borderCol || '#C28A3E',
      borderW: 4.2,
    });
    drawClayPellet(-tw / 2 + 24, 0, 6.5, '#E4AE48');
    drawClayPellet(tw / 2 - 24, 0, 6.5, '#E4AE48');
    stampedText(txt, 0, 1, size, opts.col || CLAY_UMBER, 'center', FONT_TALK, '700');
    X.restore();
  }

  function drawClayBurst(txt, x, y, size, fillCol, age, rot = -0.06) {
    if (age < 0 || age > 1.35) return;
    const pop = backOut(clamp(age / 0.18)) * (1 - easeIn(seg(age, 1.0, 1.35)));
    if (pop < 0.02) return;
    const rad = Math.max(size * 2.05, txt.length * size * 0.35);
    clayObject(() => {
      X.save();
      X.translate(x, y);
      X.rotate(rot);
      X.scale(pop, pop);
      shape(starPts(0, 0, rad, 0.74, 12), { fill: '#FBF0D6', stroke: fillCol, lwPx: 4.6, smooth: 0.22 });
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

    const isShout = l.kind === 'shout';
    const isThink = l.kind === 'think';
    const fontSize = cfg.size ?? (isShout ? 33 : 29);
    const maxW = cfg.maxW ?? 510;
    const fontBase = `${isThink ? 'italic ' : ''}600 ${fontSize}px ${FONT_TALK}`;
    const fontEmph = `${isThink ? 'italic ' : ''}700 ${fontSize + 1}px ${FONT_TALK}`;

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
    const padX = 36, padY = 22;
    const bw = maxLineW + padX * 2;
    const bh = wrapped.length * lineH + padY * 2;

    const ax = anchor[0], ay = anchor[1];
    const defaultDx = ax < W * 0.5 ? 210 : -210;
    let bx = cfg.x ?? (ax + (cfg.dx ?? defaultDx));
    let by = cfg.y ?? (ay + (cfg.dy ?? -195));
    bx = clamp(bx, bw / 2 + 28, W - bw / 2 - 28);
    by = clamp(by, bh / 2 + 28, H - bh / 2 - 28);

    X.save();
    X.globalAlpha = clamp(k);
    X.translate(bx, by);
    const popSc = 0.86 + 0.14 * fadeIn;
    X.scale(popSc, popSc);

    const x0 = -bw / 2, y0 = -bh / 2;
    const rad = isThink ? 36 : (isShout ? 24 : 30);
    const cr = Math.min(rad, bw / 2, bh / 2);
    const halfW = Math.min(16, Math.max(6, (bw - cr * 2 - 4) * 0.4));
    const minTx = x0 + cr + halfW + 2, maxTx = x0 + bw - cr - halfW - 2;
    const tx = minTx <= maxTx ? clamp((ax - bx) / popSc, minTx, maxTx) : x0 + bw * 0.5;
    const ty = (ay - by) / popSc;
    const tailDown = ty > 0;
    const edgeY = tailDown ? y0 + bh : y0;
    const topCol = isShout ? '#FFF2D6' : (isThink ? '#F7F1FC' : '#FDF7EA');
    const botCol = isShout ? '#F4CFA0' : (isThink ? '#E5D9F2' : '#E7D5BC');
    const borderCol = isShout ? TERRACOTTA : (isThink ? '#7F6794' : 'rgba(138, 102, 74, 0.48)');

    if (isThink) {
      // Sculpted clay thought-bubble beads trailing down to speaker!
      const baseY = tailDown ? y0 + bh - 2 : y0 + 2;
      for (let i = 1; i <= 3; i++) {
        const u = i / 4;
        const dotX = lerp(tx, (ax - bx) / popSc * 0.82, u);
        const dotY = lerp(baseY + (tailDown ? 12 : -12), tailDown ? Math.min(baseY + 58, ty - 14) : Math.max(baseY - 58, ty + 14), u);
        drawClayPellet(dotX, dotY, 11.5 - i * 2.4, '#ECE2F6');
      }
      drawClayPlaque(x0, y0, bw, bh, rad, { topCol, botCol, borderCol, borderW: 2.8 });
    } else {
      const tipX = clamp((ax - bx) / popSc * 0.78, x0 - 44, x0 + bw + 44);
      const tipY = tailDown
        ? Math.max(edgeY + 16, Math.min(edgeY + 50, ty - 14))
        : Math.min(edgeY - 16, Math.max(edgeY - 50, ty + 14));
      const leftX = tx - halfW, rightX = tx + halfW;
      const ctrlLX = tx - 4, ctrlLY = (edgeY + tipY) * 0.52;
      const ctrlRX = tx + 12, ctrlRY = (edgeY + tipY) * 0.56;

      const traceClayBubble = () => {
        X.beginPath();
        X.moveTo(x0 + cr, y0);
        if (!tailDown) {
          X.lineTo(leftX, y0);
          X.quadraticCurveTo(ctrlLX, ctrlLY, tipX, tipY);
          X.quadraticCurveTo(ctrlRX, ctrlRY, rightX, y0);
        }
        X.lineTo(x0 + bw - cr, y0);
        X.arcTo(x0 + bw, y0, x0 + bw, y0 + cr, cr);
        X.lineTo(x0 + bw, y0 + bh - cr);
        X.arcTo(x0 + bw, y0 + bh, x0 + bw - cr, y0 + bh, cr);
        if (tailDown) {
          X.lineTo(rightX, y0 + bh);
          X.quadraticCurveTo(ctrlRX, ctrlRY, tipX, tipY);
          X.quadraticCurveTo(ctrlLX, ctrlLY, leftX, y0 + bh);
        }
        X.lineTo(x0 + cr, y0 + bh);
        X.arcTo(x0, y0 + bh, x0, y0 + bh - cr, cr);
        X.lineTo(x0, y0 + cr);
        X.arcTo(x0, y0, x0 + cr, y0, cr);
        X.closePath();
      };

      X.save();
      X.shadowColor = 'rgba(34, 18, 26, 0.28)';
      X.shadowBlur = 14;
      X.shadowOffsetX = -3;
      X.shadowOffsetY = 7;
      traceClayBubble();
      const bg = X.createLinearGradient(x0, Math.min(y0, tipY), x0 + bw * 0.25, Math.max(y0 + bh, tipY));
      bg.addColorStop(0, topCol);
      bg.addColorStop(0.55, mixCol(topCol, botCol, 0.42));
      bg.addColorStop(1, botCol);
      X.fillStyle = bg;
      X.fill();
      X.restore();

      X.save();
      traceClayBubble();
      X.clip();
      X.lineWidth = 5;
      X.lineJoin = 'round';
      X.save(); X.translate(1.5, 1.5); traceClayBubble(); X.strokeStyle = 'rgba(255, 252, 245, 0.78)'; X.stroke(); X.restore();
      X.save(); X.translate(-2, -2); traceClayBubble(); X.strokeStyle = 'rgba(134, 98, 68, 0.42)'; X.stroke(); X.restore();
      X.restore();

      X.save();
      traceClayBubble();
      X.lineWidth = isShout ? 3.4 : 2.4;
      X.lineJoin = 'round'; X.lineCap = 'round';
      X.strokeStyle = borderCol;
      X.stroke();
      X.restore();

      drawClayPellet(x0 + 17, 0, 4.2, isShout ? TERRACOTTA : '#D9A64E');
      drawClayPellet(x0 + bw - 17, 0, 4.2, isShout ? TERRACOTTA : '#D9A64E');
    }

    X.textBaseline = 'middle';
    X.textAlign = 'left';
    wrapped.forEach((row, idx) => {
      let rx = -row.w / 2;
      const ry = y0 + padY + lineH * (idx + 0.5);
      for (const tok of row.tokens) {
        X.font = tok.emph ? fontEmph : fontBase;
        X.fillStyle = tok.emph ? (isShout ? '#9E2334' : '#9E384E') : '#3A212C';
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

  // ============================================================================
  // SHOT 1 (0–15s): Cover Title Splash & Sculpted Clay Character Bio Medallions
  // ============================================================================
  function shot01_title_and_bios(t, lt) {
    if (lt < 5.5) {
      const cam = computeShotCam(t, lt, 5.5, { z0: 1.02, z1: 1.08, x0: -18, x1: 16, breath: 2.6, seed: 1 });
      drawClayBackdrop('bg_adventure', IMG.bg_adventure, { ...cam, t });

      // Glowing sculpted blue plasticine diamond crest embedded in the dirt clearing!
      const px = W * 0.5, py = 860;
      drawTungstenGlow(px, py, 118, t, 2, 0.52, '182, 236, 255', '84, 178, 232');
      withLight(PLATE_META.bg_adventure.light, () => clayObject(() => {
        shape([[px, py - 74], [px + 54, py], [px, py + 74], [px - 54, py]], { fill: '#6CC4EA', stroke: '#2B5580', lwPx: 4.8, smooth: 0.14 });
        shape([[px, py - 42], [px + 30, py], [px, py + 42], [px - 30, py]], { fill: '#E8F8FF', stroke: null, smooth: 0.14 });
      }, { x: px, y: py, s: 14, pad: [90, 95, 95], shadow: false }));

      drawClayPal('eve', 725, 905, 25, {
        t, eyes: 'wide', brows: 'worried', restMouth: 'o', lookX: 0.25, hat: true, bounce: 0.35, sway: 0.3, armL: 0.5, armR: -0.45,
      }, PLATE_META.bg_adventure.light);
      drawClayPal('zelie', 1195, 910, 23, {
        t, eyes: 'open', restMouth: 'grin', bounce: 0.65, sway: 0.4, giggle: 0.35, armL: 0.35, armR: -0.65,
      }, PLATE_META.bg_adventure.light);

      drawClayForegroundParallax('bg_adventure', t, cam);

      const tk = backOut(seg(lt, 0.25, 1.05)) * (1 - easeIn(seg(lt, 4.9, 5.5)));
      if (tk > 0.02) {
        X.save();
        X.translate(W * 0.5, 168);
        X.scale(0.88 + 0.12 * tk, 0.88 + 0.12 * tk);
        X.globalAlpha = clamp(tk);
        drawClayPlaque(-485, -94, 970, 188, 34, {
          topCol: '#FDF6E8', botCol: '#E6D2B5', borderCol: SAGE_TEAL, borderW: 6.5, bevelW: 6,
        });
        for (const [rx, ry] of [[-445, -56], [445, -56], [-445, 56], [445, 56]]) drawClayPellet(rx, ry, 8, '#E0A842');
        stampedText('THE ADVENTURE', 0, -20, 74, '#2A537C', 'center', FONT_SFX, '700');
        stampedText('Palm Pals Adventures #1  ·  Claymation Edition  ·  By Jenna Safadi', 0, 50, 24, WARM_PLUM, 'center', FONT_TALK, '700');
        X.restore();
      }
      drawClayStudioFinish(t, { beamStrength: 0.85 });
      return;
    }

    // Tactile Plasticine Portrait Medallion Bio Cards (5.5–10.2s Eve · 10.2–15.0s Zelie)
    const isEve = lt < 10.2;
    const segT = isEve ? lt - 5.5 : lt - 10.2;
    const pop = backOut(seg(segT, 0, 0.55));

    const bg = X.createLinearGradient(0, 0, W, H);
    if (isEve) { bg.addColorStop(0, '#D4E6EE'); bg.addColorStop(1, '#F2E7D3'); }
    else { bg.addColorStop(0, '#EED6E2'); bg.addColorStop(1, '#F5E7D7'); }
    X.fillStyle = bg; X.fillRect(0, 0, W, H);

    drawClayPlaque(48, 44, W - 96, H - 88, 34, {
      topCol: isEve ? '#E4EFF4' : '#F6E5ED',
      botCol: isEve ? '#D5E2E6' : '#EBD4DE',
      borderCol: isEve ? '#73A8BE' : '#CC8EA8',
      borderW: 6,
    });
    for (let i = 0; i < 12; i++) {
      const sx = 120 + hash(i * 5.3 + (isEve ? 1 : 9)) * (W - 240);
      const sy = 140 + hash(i * 7.7 + (isEve ? 2 : 8)) * (H - 280) + Math.sin(t * 2 + i) * 14;
      drawClayPellet(sx, sy, 6 + (i % 3) * 3, isEve ? '#D9A64C' : '#D47B9C');
    }

    // Sculpted circular clay portrait frame
    withLight(PLATE_META.bg_day.light, () => clayObject(() => {
      circle(W * 0.5, H * 0.56, 318 * (0.92 + 0.08 * pop), { fill: '#FCF7EC', stroke: isEve ? '#6AAED2' : '#DC85A4', lwPx: 14 });
      circle(W * 0.5, H * 0.56, 294 * (0.92 + 0.08 * pop), { fill: null, stroke: '#DCA544', lwPx: 3.4 });
    }, { x: W * 0.5, y: H * 0.56, s: 20, pad: [360, 360, 360], shadow: false }));

    const anchors = {};
    if (isEve) {
      anchors.eve = drawClayPal('eve', W * 0.5, H * 0.75, 42 * (0.82 + 0.18 * pop), {
        t, restMouth: 'grin', bounce: 0.55, sway: 0.3, armL: 0.35, armR: -0.75 + Math.sin(t * 10) * 0.28,
      }, PLATE_META.bg_day.light);
    } else {
      anchors.zelie = drawClayPal('zelie', W * 0.5, H * 0.77, 38 * (0.82 + 0.18 * pop), {
        t, eyes: segT > 2.2 ? 'happy' : 'open', restMouth: 'laugh',
        bounce: 0.85, giggle: 0.85, armL: 0.45 + Math.sin(t * 11) * 0.22, armR: -0.82 + Math.cos(t * 11) * 0.22,
      }, PLATE_META.bg_day.light);
    }

    drawClayBanner(isEve ? 'EVE EARTH  ·  10 years old' : 'ZELIE PINK LEMONADE  ·  6 years old', W * 0.5, 130, pop, { size: 38 });
    drawClayStudioFinish(t, { beamStrength: 0.42, vignette: 0.18 });
    showBubbles(t, anchors, {
      eve: { x: 1380, y: 390, size: 33, maxW: 480 },
      zelie: { x: 1390, y: 380, size: 31, maxW: 500 },
    });
  }

  // ============================================================================
  // SHOT 2 (15–30s): Starry Clay Night → Morning Sunlight Wake-Up & Pancake Dash!
  // ============================================================================
  function shot02_wakeup(t, lt) {
    const sunrise = easeInOut(seg(lt, 4.2, 6.2));
    const cam = {
      zoom: lerp(1.01, 1.07, easeInOut(seg(lt, 0, 10))) - easeInOut(seg(lt, 11.5, 15)) * 0.04,
      panX: lerp(-12, 14, easeInOut(lt / 15)),
      panY: Math.cos(t * 0.42) * 2.0,
    };

    // Pixel-locked night-to-morning cross-fade between our matching plasticine bedroom twins!
    drawClayBackdrop('bg_night', IMG.bg_night, { ...cam, t });
    if (sunrise > 0.01) drawClayBackdrop('bg_day', IMG.bg_day, { ...cam, t, alpha: sunrise });

    const m = plateMetrics(IMG.bg_day, cam);
    const lightCfg = sunrise < 0.5 ? PLATE_META.bg_night.light : PLATE_META.bg_day.light;
    const anchors = {};
    const inBed = lt < 11.0;

    if (inBed) {
      const yawn = seg(lt, 5.2, 7.6);
      const sniff = seg(lt, 8.6, 10.6);
      const stretch = Math.sin(yawn * Math.PI);
      const sleepyEyes = lt < 5.0 ? 'closed' : lt < 7.8 ? 'sleepy' : sniff > 0.2 ? 'sparkle' : 'open';
      const restM = lt < 5.0 ? 'smile' : lt < 7.2 ? 'O' : 'grin';

      // Snuggled directly on the real sculpted puffy white pillow at (u=0.278, v=0.518)!
      const bedX = m.x(0.276);
      const bedY = m.y(0.516) - stretch * 18;
      anchors.eve = drawClayPal('eve', bedX, bedY, 21.5, {
        t, eyes: sleepyEyes, restMouth: restM,
        noFeet: true, noArms: lt < 4.9, noShadow: true,
        armL: 0.3 + stretch * 0.75, armR: -0.3 - stretch * 0.75,
        emote: lt < 4.8 ? 'zzz' : sniff > 0.35 ? 'spark' : undefined,
        emoteK: lt < 4.8 ? 1 : sniff,
      }, lightCfg);

      // True 2.5D Depth Occluder: re-paint the REAL sculpted sky-blue & cream clay patchwork quilt over Eve's lower tummy!
      const quiltPoly = [
        [0.232, 0.525], [0.275, 0.458], [0.355, 0.432], [0.460, 0.448],
        [0.545, 0.482], [0.525, 0.720], [0.230, 0.675],
      ];
      drawPlatePatch(IMG.bg_night, cam, quiltPoly, 1);
      if (sunrise > 0.01) drawPlatePatch(IMG.bg_day, cam, quiltPoly, sunrise);
    } else {
      // Hops right off the clay bed onto the woven clay-bead rug and rockets out the open right hallway door!
      const hop = seg(lt, 11.0, 12.6);
      const dash = easeIn(seg(lt, 13.0, 14.9));
      const ex = lerp(m.x(0.36), 940, easeInOut(hop)) + dash * 960;
      const ey = lerp(m.y(0.68), 940, easeInOut(hop));
      const jump = Math.sin(hop * Math.PI) * 3.0 + (dash > 0.05 ? Math.abs(Math.sin(t * 22)) * 0.9 : 0);

      anchors.eve = drawClayPal('eve', ex, ey, 24, {
        t, eyes: dash > 0.1 ? 'happy' : 'sparkle', restMouth: 'grin',
        jump, rot: dash * 0.22, bounce: 0.6, armL: 0.75, armR: -0.75,
      }, PLATE_META.bg_day.light);
      if (dash > 0.08) drawSpeedLines(ex - 360, ey - 90, ex - 70, ey - 90, 5);
    }

    // Floating warm golden pancake-aroma clay ribbons & puffs drifting in from the open right hallway door!
    if (lt > 7.8 && lt < 13.4) {
      const wk = seg(lt, 7.8, 8.8) * (1 - seg(lt, 12.6, 13.4));
      X.save();
      X.globalAlpha = 0.78 * wk;
      for (let i = 0; i < 3; i++) {
        const oy = 465 + i * 44, ph = t * 3.5 + i;
        line([
          [m.x(0.87), oy + Math.sin(ph) * 14],
          [m.x(0.68), oy - 22 + Math.cos(ph) * 20],
          [m.x(0.49), oy - 10 + Math.sin(ph + 1) * 16],
          [m.x(0.34), oy + 12 + Math.cos(ph + 0.5) * 12],
        ], { stroke: '#EBB34E', lwPx: 7.5, smooth: true });
      }
      X.restore();
    }

    if (lt >= 5.3 && lt <= 7.2) drawClayBurst('YAWN!', 780, 385, 34, '#4E82B5', lt - 5.3, -0.06);
    if (lt >= 13.3 && lt <= 14.8) drawClayBurst('ZOOM!', 1020, 440, 40, OCHRE, lt - 13.3, 0.08);

    drawClayStudioFinish(t, { night: sunrise < 0.4, beamStrength: lerp(0.32, 0.90, sunrise), vignette: lerp(0.38, 0.24, sunrise) });
    showBubbles(t, anchors, { eve: { x: 890, y: 265, maxW: 510 } });
  }

  // ============================================================================
  // SHOT 3 (30–47s): Sizzling Pancakes, High Flip Toss & Doorbell!
  // ============================================================================
  function shot03_pancakes_and_doorbell(t, lt) {
    const cam = computeShotCam(t, lt, 17, {
      z0: 1.01, z1: 1.07, x0: -12, x1: 14, breath: 2.6, seed: 3,
      impulses: [{ at: 11.0, amp: 7, freq: 42, zoom: 0.010 }],
    });
    drawClayBackdrop('bg_kitchen', IMG.bg_kitchen, { ...cam, t });

    const m = plateMetrics(IMG.bg_kitchen, cam);
    // Sizzling sculpted clay skillet resting directly on the clay stove burner once Dad zooms off (`lt >= 15.8`)!
    if (lt >= 15.8) drawClaySkillet(m.x(0.315), m.y(0.510), 1.55, true, t, PLATE_META.bg_kitchen.light);

    const anchors = {};
    const eveIn = easeOut(seg(lt, 0, 0.9));
    const eveX = lerp(-180, 1195, eveIn);
    const dadZoom = easeIn(seg(lt, 15.4, 16.9));
    const dadX = 765 + dadZoom * 1280;
    const tossPhase = seg(lt, 6.2, 8.8);
    const tossArc = tossPhase > 0 && tossPhase < 1 ? Math.sin(tossPhase * Math.PI) : 0;
    const ding = lt >= 11.0;

    anchors.eve_dad = drawClayPal('eve_dad', dadX, 900, 29, {
      t,
      eyes: ding && lt < 15.2 ? 'happy' : tossArc > 0.1 ? 'happy' : 'open',
      restMouth: ding ? 'grin' : 'smile',
      bounce: 0.35, sway: 0.25, rot: dadZoom * 0.22,
      armL: 0.22, armR: -0.38 - tossArc * 0.65,
      spatula: ding && lt < 15.6,
    }, PLATE_META.bg_kitchen.light);
    if (!ding && anchors.eve_dad?.handR) {
      drawClaySkillet(anchors.eve_dad.handR[0] + 62, anchors.eve_dad.handR[1] - 10, 1.62, tossArc < 0.04, t, PLATE_META.bg_kitchen.light);
    }

    anchors.eve = drawClayPal('eve', eveX, 925, 25, {
      t,
      eyes: ding ? 'open' : tossPhase > 0.1 ? 'sparkle' : 'open',
      brows: ding && lt > 13.5 ? 'worried' : 'none',
      restMouth: ding && lt > 13.5 ? 'flat' : 'grin',
      lookX: ding ? -0.3 : -0.65,
      lookY: tossArc > 0.1 ? -0.65 : 0,
      bounce: 0.45, jump: (1 - eveIn) * 0.8,
      armL: 0.55, armR: -0.35,
    }, PLATE_META.bg_kitchen.light);

    if (tossArc > 0.01) {
      drawClayPancake(835, 620 - tossArc * 340, 1.85, tossPhase * TAU * 1.5, 1, PLATE_META.bg_kitchen.light);
    }
    if (dadZoom > 0.08) drawSpeedLines(dadX - 360, 770, dadX - 70, 770, 5);

    if (lt >= 11.0 && lt <= 12.6) drawClayBurst('DING DONG!', 1520, 250, 34, OCHRE, lt - 11.0, 0.06);
    if (lt >= 6.4 && lt <= 8.5) drawClayBanner('Up and down!', 920, 126, seg(lt, 6.4, 6.8) * (1 - seg(lt, 8.1, 8.5)));

    drawClayStudioFinish(t, { beamStrength: 0.84 });
    showBubbles(t, anchors, {
      eve: { x: 1320, y: 500, maxW: 480 },
      eve_dad: { x: 560, y: 450, maxW: 480 },
    });
  }

  // ============================================================================
  // SHOT 4 (47–65s): Sneaking a Clay Pancake Bite, Heart Eyes Daydream & "Shoot!"
  // ============================================================================
  function shot04_sneak_pancake(t, lt) {
    const inDream = lt >= 8.5 && lt < 13.5;
    const snap = lt >= 13.5;
    const cam = {
      zoom: lerp(1.06, 1.14, easeInOut(seg(lt, 0, 7))) - (snap ? 0.05 : 0),
      panX: lerp(35, 85, easeInOut(seg(lt, 0, 5))),
      panY: Math.cos(t * 0.45) * 2.0,
    };

    drawClayBackdrop('bg_kitchen', IMG.bg_kitchen, { ...cam, t });
    const m = plateMetrics(IMG.bg_kitchen, cam);
    if (lt < 4.8) drawClaySkillet(m.x(0.315), m.y(0.510), 1.62, lt < 4.6, t, PLATE_META.bg_kitchen.light);

    const anchors = {};

    if (inDream) {
      // Soft rose-plasticine daydream haze + plump sculpted clay daydream cloud!
      X.save();
      X.fillStyle = 'rgba(248, 224, 234, 0.86)';
      X.fillRect(0, 0, W, H);
      for (let i = 0; i < 10; i++) {
        const hx = 160 + hash(i * 4.3) * (W - 320);
        const hy = H - ((t * 72 + i * 165) % (H + 140));
        drawClayPellet(hx, hy, 8 + (i % 3) * 3, '#E8769C');
      }
      withLight(PLATE_META.bg_kitchen.light, () => clayObject(() => {
        for (const [cx, cy, rx, ry] of [[W * 0.5, H * 0.49, 465, 228], [W * 0.31, H * 0.51, 224, 160], [W * 0.69, H * 0.51, 224, 160], [W * 0.5, H * 0.35, 268, 140]]) {
          ellipse(cx, cy, rx, ry, { fill: '#FFFDF7', stroke: '#DC98B0', lwPx: 5.5 });
        }
      }, { x: W * 0.5, y: H * 0.48, s: 22, pad: [720, 380, 320], shadow: false }));
      const b = Math.abs(Math.sin(t * 5.2));
      drawClayPancake(W * 0.59, H * 0.50 - b * 36, 3.2, Math.sin(t * 4) * 0.08, 2, PLATE_META.bg_kitchen.light);
      anchors.eve = drawClayPal('eve', W * 0.38, H * 0.64, 30, {
        t, eyes: 'open', restMouth: 'laugh', jump: b * 1.4, armL: 0.75, armR: -0.75,
        noShadow: true, heartEyes: true, heartPulse: 1 + 0.1 * Math.sin(t * 11),
      }, PLATE_META.bg_kitchen.light);
      X.restore();
    } else {
      const creep = easeInOut(seg(lt, 0, 4.4));
      const dashOut = easeIn(seg(lt, 16.5, 17.9));
      const ex = lerp(1120, 815, creep) + dashOut * 1240;
      const flipMoment = lt >= 4.7 && lt < 6.7;
      const munchMoment = lt >= 6.7 && lt < 8.5;
      const shoveMoment = lt >= 14.5 && lt < 16.8;

      anchors.eve = drawClayPal('eve', ex, 915, 28, {
        t,
        eyes: flipMoment || snap ? 'wide' : munchMoment ? 'happy' : 'open',
        brows: flipMoment ? 'up' : snap ? 'worried' : 'none',
        restMouth: flipMoment ? 'o' : munchMoment || shoveMoment ? 'O' : 'smile',
        lookX: flipMoment ? -0.65 : snap ? 0.75 : -0.55,
        bounce: 0.4, rot: dashOut * 0.22,
        armL: flipMoment ? 0.15 : shoveMoment ? 0.7 : 0.35,
        armR: flipMoment ? -0.55 : shoveMoment ? -0.85 : -0.35,
        jump: dashOut > 0.05 ? Math.abs(Math.sin(t * 22)) * 0.7 : 0,
      }, PLATE_META.bg_kitchen.light);

      if (flipMoment && anchors.eve?.handL) {
        drawClayFloppyPancake(anchors.eve.handL[0] - 12, anchors.eve.handL[1] + 8, 1.65, PLATE_META.bg_kitchen.light);
      } else if ((munchMoment || shoveMoment) && anchors.eve?.mouth) {
        drawClayBittenPancake(anchors.eve.mouth[0] + 14, anchors.eve.mouth[1], 1.55, -0.14, PLATE_META.bg_kitchen.light);
        for (let i = 0; i < 4; i++) {
          const cx = anchors.eve.mouth[0] + (i - 1.5) * 32 + Math.sin(t * 18 + i) * 10;
          const cy = anchors.eve.mouth[1] - 16 - (i % 2) * 18;
          drawClayPellet(cx, cy, 5.5, '#E4A050');
        }
      }
      if (dashOut > 0.08) drawSpeedLines(ex - 340, 795, ex - 60, 795, 5);
    }

    if (lt >= 13.4 && lt < 15.8) anchors.eve_dad = { mouth: [W - 40, 260] };
    if (lt >= 4.8 && lt <= 6.2) drawClayBurst('FLIP!', 690, 470, 38, OCHRE, lt - 4.8, -0.08);
    if (lt >= 6.8 && lt <= 8.2) drawClayBurst('MUNCH!', 980, 410, 40, TERRACOTTA, lt - 6.8, 0.07);

    drawClayStudioFinish(t, { beamStrength: inDream ? 0.38 : 0.82 });
    showBubbles(t, anchors, {
      eve: { x: inDream ? 1020 : 1090, y: inDream ? 210 : 480, maxW: 520 },
      eve_dad: { x: 1520, y: 240, maxW: 500 },
    });
  }

  // ============================================================================
  // SHOT 5 (65–82s): Meeting the "Enemy" Zelie & Rival Glare-Off in the Clay Foyer!
  // ============================================================================
  function shot05_meet_enemy(t, lt) {
    const dadsLeave = easeInOut(seg(lt, 9.2, 11.2));
    const zoomIn = easeInOut(seg(lt, 10.6, 13.0));
    const cam = { zoom: lerp(1.03, 1.12, zoomIn), panX: lerp(0, -10, zoomIn), panY: Math.cos(t * 0.42) * 2.0 };
    drawClayBackdrop('bg_entryway', IMG.bg_entryway, { ...cam, t });

    const stare = lt >= 10.2;
    const eveX = lerp(475, 690, zoomIn);
    const zelieX = lerp(1415, 1235, zoomIn);
    const floorY = 930;

    // Dramatic pulsing terracotta clay ring around Zelie during reveal (67.2–70.6s)!
    const spotK = seg(lt, 2.2, 2.6) * (1 - seg(lt, 5.2, 5.7));
    if (spotK > 0.02) {
      X.save();
      X.globalAlpha = spotK;
      circle(zelieX, floorY - 115, 195 * (1 + 0.05 * Math.sin(t * 14)), {
        fill: 'rgba(248, 220, 128, 0.24)', stroke: TERRACOTTA, lwPx: 6.5, dash: [18, 10],
      });
      X.restore();
    }

    const anchors = {};
    const palScale = lerp(25, 29, zoomIn);

    anchors.eve = drawClayPal('eve', eveX, floorY, palScale, {
      t,
      eyes: lt < 10.2 ? 'wide' : 'open',
      brows: stare ? 'angry' : lt > 2.2 ? 'worried' : 'none',
      restMouth: stare ? 'frown' : 'flat',
      lookX: 0.8, bounce: 0.25, armL: stare ? 0.45 : 0.2, armR: stare ? -0.55 : -0.2,
    }, PLATE_META.bg_entryway.light);

    if (dadsLeave < 0.98) {
      const shift = dadsLeave * -1050;
      anchors.eve_dad = drawClayPal('eve_dad', 820 + shift, floorY - 12, 28, {
        t, eyes: 'happy', restMouth: 'grin', bounce: 0.35, armL: 0.22, armR: -0.45,
      }, PLATE_META.bg_entryway.light);
      anchors.zelie_papa = drawClayPal('zelie_papa', 1115 + shift, floorY - 12, 27, {
        t, eyes: 'open', restMouth: 'smile', bounce: 0.35, armL: 0.2, armR: -0.25,
      }, PLATE_META.bg_entryway.light);

      // True 2.5D Depth Occluder: left kitchen archway pillar overlaps the Dads as they stroll into the kitchen!
      if (dadsLeave > 0.25) {
        drawPlatePatch(IMG.bg_entryway, cam, [[0.0, 0.0], [0.118, 0.0], [0.118, 0.86], [0.0, 0.90]]);
      }
    }

    anchors.zelie = drawClayPal('zelie', zelieX, floorY, palScale * 0.94, {
      t,
      eyes: stare ? 'wide' : 'open',
      brows: stare ? 'angry' : 'none',
      restMouth: stare ? 'frown' : 'smile',
      lookX: stare ? -0.85 : -0.25, bounce: stare ? 0.5 : 0.35,
      armL: stare ? 0.65 : 0.22, armR: stare ? -0.55 : -0.22,
    }, PLATE_META.bg_entryway.light);

    drawClayStudioFinish(t, { beamStrength: 0.78 });
    showBubbles(t, anchors, {
      eve: { x: 520, y: 465, maxW: 500 },
      zelie: { x: 1380, y: 465, maxW: 500 },
      eve_dad: { x: 760, y: 390, maxW: 460 },
      zelie_papa: { x: 1180, y: 390, maxW: 480 },
    });
  }

  // ============================================================================
  // SHOT 6 (82–101s): Rival Showdown, Sculpted Storm Clouds & Warp-Speed Breakfast!
  // ============================================================================
  function shot06_showdown_and_breakfast(t, lt) {
    const atTable = lt >= 11.0;
    const anchors = {};

    if (!atTable) {
      const shout = lt >= 4.4 && lt < 7.6;
      const eveZoom = easeIn(seg(lt, 9.0, 10.6));
      const sx = shout ? Math.sin(t * 58) * 7 : 0;
      const sy = shout ? Math.cos(t * 64) * 5 : 0;

      drawClayBackdrop('bg_entryway', IMG.bg_entryway, { zoom: shout ? 1.15 : 1.11, shakeX: sx, shakeY: sy, t });

      const ex = 695 + eveZoom * 1380;
      anchors.eve = drawClayPal('eve', ex, 935, 29, {
        t,
        eyes: eveZoom > 0.05 ? 'sparkle' : 'open',
        brows: lt < 7.6 ? 'angry' : 'none',
        restMouth: shout ? 'O' : eveZoom > 0.05 ? 'grin' : 'frown',
        lookX: 0.8, rot: shout ? 0.1 : eveZoom * 0.24,
        armL: shout ? 0.8 : 0.65, armR: shout ? -0.9 : -0.6,
        angryCloud: lt < 7.5, bounce: 0.7,
      }, PLATE_META.bg_entryway.light);

      anchors.zelie = drawClayPal('zelie', 1235, 935, 27, {
        t,
        eyes: lt >= 8.5 ? 'wide' : 'open',
        brows: lt < 7.6 ? 'angry' : 'up',
        restMouth: shout ? 'O' : lt >= 8.5 ? 'o' : 'frown',
        lookX: lt >= 8.5 ? 0.6 : -0.8, rot: shout ? -0.1 : 0,
        armL: shout ? 0.9 : 0.45, armR: shout ? -0.8 : -0.35,
        angryCloud: lt < 7.5, bounce: 0.6,
      }, PLATE_META.bg_entryway.light);

      if (eveZoom > 0.08) drawSpeedLines(ex - 360, 810, ex - 70, 810, 5);
      if (lt >= 7.5 && lt < 9.8) anchors.eve_dad = { mouth: [W - 40, 250] };

      drawClayStudioFinish(t, { beamStrength: 0.78 });
      showBubbles(t, anchors, {
        eve: { x: 540, y: 440, maxW: 500 },
        zelie: { x: 1380, y: 440, maxW: 500 },
        eve_dad: { x: 1520, y: 240, maxW: 500 },
      });
      return;
    }

    // 93–101s: Sculpted Clay Breakfast Table — NOM NOM NOM & "Done! Going to my room!"
    const tblT = lt - 11.0;
    const eveDone = easeIn(seg(tblT, 6.2, 7.8));
    drawClayBackdrop('bg_kitchen', IMG.bg_kitchen, {
      zoom: lerp(1.01, 1.05, easeInOut(tblT / 8)),
      panX: lerp(-10, 14, easeInOut(tblT / 8)),
      t,
    });

    // Chunky sculpted wooden clay chairs behind the breakfast table!
    const seats = [480, 800, 1120, 1440];
    withLight(PLATE_META.bg_kitchen.light, () => clayObject(() => {
      seats.forEach((sx, idx) => {
        const tilt = idx === 3 && eveDone > 0.08 ? -0.28 * easeOut(seg(tblT, 6.3, 7.0)) : 0;
        X.save();
        X.translate(sx, 955);
        X.rotate(tilt);
        shape(rectPts(-66, -242, 132, 128), { fill: '#A2704A', stroke: CLAY_UMBER, lwPx: 3.4, smooth: 0.18 });
        shape(rectPts(-60, -114, 22, 114), { fill: '#815436', stroke: CLAY_UMBER, lwPx: 2.8, smooth: 0.16 });
        shape(rectPts(38, -114, 22, 114), { fill: '#815436', stroke: CLAY_UMBER, lwPx: 2.8, smooth: 0.16 });
        X.restore();
      });
    }, { x: W * 0.5, y: 840, s: 18, pad: [640, 260, 150], shadow: false }));

    anchors.zelie = drawClayPal('zelie', 480, 835, 24, {
      t, eyes: 'happy', restMouth: 'smile', noFeet: true, noShadow: true, bounce: 0.35,
    }, PLATE_META.bg_kitchen.light);
    anchors.zelie_papa = drawClayPal('zelie_papa', 800, 845, 27, {
      t, eyes: 'happy', restMouth: 'smile', lookX: tblT > 5.2 ? 0.7 : 0, noFeet: true, noShadow: true, bounce: 0.25,
    }, PLATE_META.bg_kitchen.light);
    anchors.eve_dad = drawClayPal('eve_dad', 1120, 845, 28, {
      t, eyes: tblT < 5.2 ? 'wide' : 'happy', brows: tblT < 5.2 ? 'worried' : 'none',
      restMouth: 'open', lookX: tblT < 5.2 ? 0.8 : -0.7, noFeet: true, noShadow: true, bounce: 0.3,
    }, PLATE_META.bg_kitchen.light);
    if (eveDone < 0.98) {
      const nom = tblT < 5.6;
      anchors.eve = drawClayPal('eve', 1440 + eveDone * 820, 835, 25, {
        t, eyes: 'happy', restMouth: nom ? (Math.sin(t * 24) > 0 ? 'O' : 'grin') : 'grin',
        sq: nom ? 0.1 * Math.sin(t * 20) : 0, rot: eveDone * 0.2,
        armL: nom ? 0.75 + Math.sin(t * 22) * 0.2 : 0.5,
        armR: nom ? -0.75 - Math.sin(t * 22) * 0.2 : -0.5,
        noFeet: eveDone < 0.05, noShadow: true,
      }, PLATE_META.bg_kitchen.light);
    }

    // Sculpted plasticine wooden breakfast table & ceramic plates in front!
    withLight(PLATE_META.bg_kitchen.light, () => clayObject(() => {
      shape(rectPts(325, 868, 42, 118), { fill: '#8B5B3B', stroke: CLAY_UMBER, lwPx: 3.4, smooth: 0.16 });
      shape(rectPts(1553, 868, 42, 118), { fill: '#8B5B3B', stroke: CLAY_UMBER, lwPx: 3.4, smooth: 0.16 });
      shape(rectPts(278, 826, 1364, 48), { fill: '#CE945C', stroke: CLAY_UMBER, lwPx: 4.0, smooth: 0.18 });
      seats.forEach(px => {
        ellipse(px, 824, 78, 18, { fill: '#FCF6EA', stroke: CLAY_UMBER, lwPx: 2.6 });
      });
    }, { x: W * 0.5, y: 920, s: 20, pad: [740, 140, 100], shadow: 'floor', contactRx: 680, contactRy: 18, contactAlpha: 0.34 }));

    seats.forEach((px, idx) => {
      const stack = idx === 3 ? (tblT < 2.5 ? 3 : tblT < 4.5 ? 1 : 0) : 2;
      if (stack > 0) drawClayPancake(px, 814, 1.08, 0, stack, PLATE_META.bg_kitchen.light);
    });

    if (eveDone > 0.08) drawSpeedLines(1440 + eveDone * 820 - 300, 740, 1440 + eveDone * 820 - 60, 740, 4);
    if (tblT > 0.6 && tblT < 4.6) drawClayBurst('NOM NOM NOM!', 1580, 290, 28, OCHRE, (tblT - 0.6) % 1.4, 0.08);

    drawClayStudioFinish(t, { beamStrength: 0.82 });
    showBubbles(t, anchors, {
      zelie_papa: { x: 640, y: 400, maxW: 460 },
      eve_dad: { x: 1120, y: 390, maxW: 520 },
      eve: { x: 1410, y: 420, maxW: 500 },
    });
  }

  // ============================================================================
  // SHOT 7 (101–120s): Sculpted Button Pedestal → Swirling Blue Clay Portal!
  // ============================================================================
  function shot07_blue_portal(t, lt) {
    const portalOpen = seg(lt, 4.3, 5.4);
    const slapAge = lt - 11.4;
    const shake = slapAge > 0 && slapAge < 0.45 ? 12 * (1 - slapAge / 0.45) : 0;

    drawClayBackdrop('bg_day', IMG.bg_day, {
      zoom: 1.03 + (portalOpen > 0.1 ? 0.025 * Math.sin(t * 3) : 0),
      panX: lerp(-12, 16, easeInOut(lt / 19)),
      shakeX: Math.sin(t * 60) * shake,
      shakeY: Math.cos(t * 54) * shake * 0.7,
      t,
    });

    // Sculpted plasticine portal button pedestal on the left!
    const bx = 560, by = 925;
    const pressed = lt >= 3.2;
    if (pressed && lt < 5.0) {
      drawTungstenGlow(bx, by - 122, 92, t, 4, 0.62, '166, 224, 255', '64, 146, 238');
    }
    withLight(PLATE_META.bg_day.light, () => clayObject(() => {
      shape(rectPts(bx - 56, by - 116, 112, 116), { fill: '#6E7585', stroke: CLAY_UMBER, lwPx: 3.6, smooth: 0.18 });
      ellipse(bx, by - (pressed ? 116 : 128), 38, 17, { fill: '#4280CE', stroke: CLAY_UMBER, lwPx: 3.0 });
    }, { x: bx, y: by, s: 14, pad: [90, 165, 36], shadow: 'floor', contactRx: 62, contactRy: 14, contactAlpha: 0.42 }));

    // Swirling cobalt-blue clay portal hovering over the sunlit woven rug!
    const px = 1365, py = 745;
    if (portalOpen > 0.01) drawClayPortal(px, py, 190, 232, 'blue', t, portalOpen, PLATE_META.bg_day.light);

    const anchors = {};
    const eveDive = easeIn(seg(lt, 17.5, 18.85));
    const evePush = slapAge > 0 && slapAge < 2.2 ? Math.sin(Math.min(1, slapAge / 0.6) * Math.PI) * -95 : 0;
    const eveX = lerp(740, px, eveDive) + evePush;
    const eveY = 935 - Math.sin(eveDive * Math.PI) * 190;
    const eveScale = 26 * (1 - easeIn(seg(lt, 18.2, 18.9)) * 0.85);

    if (lt < 18.9) {
      anchors.eve = drawClayPal('eve', eveX, eveY, eveScale, {
        t,
        eyes: lt > 14.5 ? 'open' : portalOpen > 0.1 ? 'wide' : 'open',
        brows: lt > 14.5 ? 'angry' : portalOpen > 0.1 ? 'up' : 'none',
        restMouth: lt > 14.5 || portalOpen > 0.1 ? 'O' : 'smile',
        lookX: 0.75,
        rot: eveDive * 1.1 + (evePush < -10 ? -0.25 : 0),
        armL: lt >= 2.8 && lt < 4.2 ? 0.95 : 0.55,
        armR: -0.7, bounce: 0.4,
      }, PLATE_META.bg_day.light);
    }

    if (lt >= 9.4 && lt < 14.7) {
      const runIn = easeInOut(seg(lt, 9.4, 12.6));
      const leap = easeInOut(seg(lt, 12.6, 14.5));
      const zx = lerp(-120, 990, runIn) + leap * (px - 990);
      const zy = 945 - Math.sin(leap * Math.PI) * 230;
      const zScale = 24 * (1 - easeIn(seg(lt, 13.8, 14.65)) * 0.88);
      anchors.zelie = drawClayPal('zelie', zx, zy, zScale, {
        t, eyes: 'sparkle', restMouth: 'laugh', rot: leap * 0.85 + 0.12, giggle: 0.8, armL: 0.85, armR: -0.85,
      }, PLATE_META.bg_day.light);
    } else if (lt >= 14.7 && lt < 15.8) {
      anchors.zelie = { mouth: [px, py - 45] };
    }

    if (eveDive > 0.1) drawSpeedLines(px - 360, py, px - 60, py, 5, 'rgba(130, 195, 255, 0.82)');
    if (lt >= 3.2 && lt <= 4.3) drawClayBurst('CLICK!', bx + 40, by - 210, 32, OCHRE, lt - 3.2, -0.06);
    if (lt >= 11.4 && lt <= 12.6) drawClayBurst('SLAP!', 920, 520, 40, TERRACOTTA, lt - 11.4, 0.09);

    drawClayStudioFinish(t, { beamStrength: 0.82 });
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
  // SHOT 8 (120–139s): Adventure World, Locked Clay Portal & "10 HOURS LATER" Bear Chase!
  // ============================================================================
  function shot08_adventure_world(t, lt) {
    const inTimelapse = lt >= 11.5 && lt < 15.2;
    const exhausted = lt >= 15.2;
    const lateWarmth = inTimelapse ? easeInOut((lt - 11.5) / 3.7) : exhausted ? 1 : 0;
    const shake = inTimelapse && lt > 12.8 && lt < 15.0 ? 8 : 0;
    const cam = {
      zoom: lerp(1.01, 1.07, easeInOut(lt / 19)),
      panX: lerp(-16, 18, easeInOut(lt / 19)),
      shakeX: Math.sin(t * 58) * shake,
      shakeY: Math.cos(t * 52) * shake * 0.7,
    };

    drawClayBackdrop('bg_adventure', IMG.bg_adventure, {
      ...cam, t,
      tint: lateWarmth > 0.02 ? `rgba(232, 146, 78, ${0.18 * lateWarmth})` : null,
    });

    const px = 1475, py = 705;
    const locked = lt >= 5.5;
    drawClayPortal(px, py, 182, 224, locked ? 'locked' : 'blue', t, 1, PLATE_META.bg_adventure.light);

    const anchors = {};
    if (inTimelapse) {
      const chase = seg(lt, 12.0, 15.1);
      const runX = lerp(2180, -340, chase);
      drawClayPal('eve', runX - 240, 885, 25, {
        t, eyes: 'wide', brows: 'worried', restMouth: 'O', hat: true, flip: true,
        jump: Math.abs(Math.sin(t * 20)) * 1.6, rot: -0.2, armL: 0.95, armR: -0.95,
      }, PLATE_META.bg_adventure.light);
      drawClayPal('zelie', runX - 30, 895, 23, {
        t, eyes: 'wide', brows: 'worried', restMouth: 'O', flip: true,
        jump: Math.abs(Math.sin(t * 20 + 1.2)) * 1.6, rot: -0.22, armL: 0.95, armR: -0.95,
      }, PLATE_META.bg_adventure.light);
      drawClayBear(runX + 320, 910, 1.38, t, PLATE_META.bg_adventure.light);
      drawSpeedLines(runX + 480, 770, runX + 740, 770, 5);
    } else {
      const popIn = easeOut(seg(lt, 0, 0.9));
      const ex = exhausted ? 670 : lerp(1280, 710, popIn);
      const ey = 905 - (1 - popIn) * 185;
      anchors.eve = drawClayPal('eve', ex, ey, 26, {
        t,
        eyes: exhausted ? 'sleepy' : locked ? 'open' : 'wide',
        brows: exhausted ? 'worried' : locked ? 'angry' : 'none',
        restMouth: exhausted ? 'frown' : 'open',
        hat: true, hatRot: exhausted ? -0.12 : 0, scuffed: exhausted,
        sq: exhausted ? 0.12 : 0, bounce: exhausted ? 0.1 : 0.45,
        armL: exhausted ? -0.25 : 0.5, armR: exhausted ? 0.25 : -0.5,
      }, PLATE_META.bg_adventure.light);

      anchors.zelie = drawClayPal('zelie', exhausted ? 1020 : 1055, 910, 24, {
        t,
        eyes: exhausted ? 'sleepy' : 'happy',
        brows: exhausted ? 'worried' : 'none',
        restMouth: exhausted ? 'frown' : 'grin',
        scuffed: exhausted, sq: exhausted ? 0.1 : 0,
        bounce: exhausted ? 0.12 : 0.55,
        armL: exhausted ? -0.2 : 0.65, armR: exhausted ? 0.2 : -0.45,
      }, PLATE_META.bg_adventure.light);
    }

    drawClayForegroundParallax('bg_adventure', t, cam);

    if (lt >= 5.5 && lt <= 6.8) drawClayBurst('CLANG!', px - 40, py - 245, 36, '#5C6474', lt - 5.5, -0.07);
    if (inTimelapse) {
      drawClayBanner('10 HOURS LATER...', W * 0.5, 118, seg(lt, 11.5, 11.9), { size: 42 });
      if (lt >= 12.8 && lt <= 14.6) drawClayBurst('ROAR!!', 1240, 320, 42, TERRACOTTA, lt - 12.8, 0.08);
    }

    drawClayStudioFinish(t, { beamStrength: 0.86 });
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
    const cam = {
      zoom: lerp(1.06, 1.24, broZoom),
      panX: lerp(10, -145, broZoom),
      panY: Math.cos(t * 0.4) * 2.0,
    };
    drawClayBackdrop('bg_adventure', IMG.bg_adventure, {
      ...cam, t,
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
    anchors.eve = drawClayPal('eve', ex, fy, palSc, {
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
    }, PLATE_META.bg_adventure.light);

    if (reveal && !holdKey && anchors.eve?.top) {
      const liftK = easeOut(seg(lt, 8.1, 8.7));
      drawClayKey(anchors.eve.top[0] - 8, anchors.eve.top[1] - 12, palSc * 0.09, -0.08, liftK, PLATE_META.bg_adventure.light);
      if (anchors.eve.handR) {
        drawClayHat(anchors.eve.handR[0] + 24 * liftK, anchors.eve.handR[1] - 24 * liftK, palSc * 0.085, 0.42 * liftK, PLATE_META.bg_adventure.light);
      }
    } else if (holdKey && anchors.eve?.handR) {
      drawClayKey(anchors.eve.handR[0] + 18, anchors.eve.handR[1] - 8, palSc * 0.088, -0.32, 0.85, PLATE_META.bg_adventure.light);
    }

    anchors.zelie = drawClayPal('zelie', zx, fy, palSc * 0.94, {
      t,
      eyes: laughing || apologizing ? 'happy' : 'open',
      restMouth: laughing ? 'laugh' : 'smile',
      laughTears: laughing, deadpan: lt >= 13.6, scuffed: lt < 6.0,
      bounce: lt >= 13.6 ? 0 : laughing ? 0.95 : 0.4,
      armL: apologizing ? 0.22 : lt >= 13.6 ? -0.12 : 0.35,
      armR: lt >= 13.6 ? 0.12 : -0.35,
    }, PLATE_META.bg_adventure.light);

    drawClayForegroundParallax('bg_adventure', t, cam);

    if (lt >= 0.2 && lt <= 2.2) drawClayBurst('HAHAHA!', W * 0.5, 240, 42, OCHRE, lt - 0.2, -0.05);
    if (lt >= 8.2 && lt <= 9.6) drawClayBurst('DING!', 760, 290, 36, '#D99E38', lt - 8.2, 0.07);

    drawClayStudioFinish(t, { beamStrength: 0.86 });
    showBubbles(t, anchors, {
      eve: { x: 540, y: 400, maxW: 520 },
      zelie: { x: broZoom > 0.5 ? 1480 : 1380, y: broZoom > 0.5 ? 540 : 410, size: lt >= 13.6 ? 44 : 30, maxW: 480 },
    });
  }

  // ============================================================================
  // SHOT 10 (156–164s): Turning the Clay Key → Radiant Golden Portal Home!
  // ============================================================================
  function shot10_golden_portal(t, lt) {
    const backHome = lt >= 5.2;
    const anchors = {};

    if (!backHome) {
      const goldOpen = seg(lt, 1.5, 2.5);
      const dive = easeIn(seg(lt, 3.6, 5.0));
      const cam = {
        zoom: lerp(1.04, 1.10, easeInOut(lt / 5.2)),
        panX: lerp(-12, -45, easeInOut(lt / 5.2)),
      };
      drawClayBackdrop('bg_adventure', IMG.bg_adventure, {
        ...cam, t,
        tint: 'rgba(232, 146, 78, 0.18)',
      });

      const px = 1410, py = 710;
      if (goldOpen > 0.01) {
        drawClayPortal(px, py, 200, 240, 'gold', t, goldOpen, PLATE_META.bg_adventure.light);
      } else {
        drawClayPortal(px, py, 184, 224, 'locked', t, 1, PLATE_META.bg_adventure.light);
        const turnRot = easeInOut(seg(lt, 0.6, 1.35)) * Math.PI * 0.5;
        drawClayKey(px - 34, py + 32, 2.0, turnRot, 0.85, PLATE_META.bg_adventure.light);
      }

      const ex = lerp(890, px, dive), zx = lerp(650, px, dive);
      const sc = 26 * (1 - easeIn(seg(lt, 4.3, 5.1)) * 0.85);
      anchors.eve = drawClayPal('eve', ex, 905 - Math.sin(dive * Math.PI) * 185, sc, {
        t, eyes: 'sparkle', restMouth: 'grin', rot: dive * 0.85, armL: 0.8, armR: -0.85,
      }, PLATE_META.bg_adventure.light);
      anchors.zelie = drawClayPal('zelie', zx, 915 - Math.sin(dive * Math.PI) * 185, sc * 0.94, {
        t, eyes: 'happy', restMouth: 'laugh', rot: dive * 0.85, armL: 0.85, armR: -0.8,
      }, PLATE_META.bg_adventure.light);

      drawClayForegroundParallax('bg_adventure', t, cam);

      if (dive > 0.1) drawSpeedLines(px - 380, py, px - 60, py, 5, 'rgba(248, 198, 92, 0.86)');
      if (lt >= 0.8 && lt <= 1.8) drawClayBurst('TURN!', 1210, 350, 36, OCHRE, lt - 0.8, -0.07);

      drawClayStudioFinish(t, { beamStrength: 0.90 });
      if (lt >= 4.6) {
        X.fillStyle = `rgba(255, 250, 232, ${clamp(seg(lt, 4.6, 5.18))})`;
        X.fillRect(0, 0, W, H);
      }
      showBubbles(t, anchors, { eve: { x: 640, y: 420, maxW: 500 } });
      return;
    }

    // 161.2–164s: Pop back onto Eve's sunlit clay bedroom rug ("Home!")
    const homeT = lt - 5.2;
    drawClayBackdrop('bg_day', IMG.bg_day, { zoom: lerp(1.03, 1.07, easeInOut(homeT / 2.8)), t });
    const px = 1380, py = 740;
    drawClayPortal(px, py, 175, 212, 'gold', t, 1 - seg(homeT, 1.8, 2.8) * 0.4, PLATE_META.bg_day.light);
    const land = easeOut(seg(homeT, 0, 0.8));

    anchors.eve = drawClayPal('eve', lerp(1280, 740, land), 940 - (1 - land) * 165, 26, {
      t, eyes: 'happy', restMouth: 'grin', bounce: 0.65, armL: 0.8, armR: -0.8,
    }, PLATE_META.bg_day.light);
    anchors.zelie = drawClayPal('zelie', lerp(1320, 1055, land), 945 - (1 - land) * 145, 24, {
      t, eyes: 'sparkle', restMouth: 'laugh', bounce: 0.75, armL: 0.8, armR: -0.8,
    }, PLATE_META.bg_day.light);

    if (homeT >= 0.2 && homeT <= 1.4) drawClayBurst('GASP!', 880, 330, 36, OCHRE, homeT - 0.2, 0.06);
    drawClayStudioFinish(t, { beamStrength: 0.86 });
    if (homeT < 0.4) {
      X.fillStyle = `rgba(255, 250, 232, ${clamp(1 - homeT / 0.4)})`;
      X.fillRect(0, 0, W, H);
    }
    showBubbles(t, anchors, { zelie: { x: 1320, y: 450, maxW: 480 } });
  }

  // ============================================================================
  // SHOT 11 (164–174s): Busted! Time Out & Best Friends Behind the REAL Clay Hedge!
  // ============================================================================
  function shot11_timeout_and_friends(t, lt) {
    const inYard = lt >= 3.5;
    const anchors = {};

    if (!inYard) {
      drawClayBackdrop('bg_day', IMG.bg_day, { zoom: lerp(1.02, 1.06, easeInOut(lt / 3.5)), t });
      drawClayPortal(W * 0.5, 700, 145, 176, 'gold', t, Math.max(0.1, 1 - lt / 3.5), PLATE_META.bg_day.light);

      anchors.eve_dad = drawClayPal('eve_dad', 735, 885, 29, {
        t, eyes: 'open', brows: 'angry', restMouth: 'flat', bounce: 0.1, armL: -0.18, armR: 0.18,
      }, PLATE_META.bg_day.light);
      anchors.zelie_papa = drawClayPal('zelie_papa', 1190, 885, 28, {
        t, eyes: 'open', brows: 'angry', restMouth: 'flat', bounce: 0.1, armL: -0.18, armR: 0.18,
      }, PLATE_META.bg_day.light);
      anchors.eve = drawClayPal('eve', 805, 975, 25, {
        t, eyes: 'sleepy', brows: 'worried', restMouth: 'frown', sq: 0.08, armL: -0.35, armR: 0.35,
      }, PLATE_META.bg_day.light);
      anchors.zelie = drawClayPal('zelie', 1125, 975, 23, {
        t, eyes: 'sleepy', brows: 'worried', restMouth: 'frown', sq: 0.08, armL: -0.35, armR: 0.35,
      }, PLATE_META.bg_day.light);

      drawClayStudioFinish(t, { beamStrength: 0.82 });
      showBubbles(t, anchors, {
        eve_dad: { x: 540, y: 420, size: 36, maxW: 360 },
        eve: { x: 460, y: 630, maxW: 340 },
      });
      return;
    }

    // 167.5–174s: Sunny Backyard Clay Lawn → "1 HOUR LATER" Dads peek directly behind the REAL plasticine hedge!
    const yt = lt - 3.5;
    const hourLater = yt >= 2.1;
    const cam = {
      zoom: lerp(1.01, 1.05, easeInOut(yt / 6.5)),
      panX: lerp(-12, 16, easeInOut(yt / 6.5)),
      panY: Math.cos(t * 0.4) * 2.0,
    };
    drawClayBackdrop('bg_lawn', IMG.bg_lawn, { ...cam, t });

    const m = plateMetrics(IMG.bg_lawn, cam);
    if (hourLater) {
      const peek = easeOut(seg(yt, 2.1, 2.7));
      const py = lerp(m.y(0.56), m.y(0.390), peek);
      anchors.zelie_papa = drawClayPal('zelie_papa', m.x(0.708), py, 26, {
        t, eyes: 'happy', restMouth: 'smile', lookX: -0.65, noFeet: true, noShadow: true, bounce: 0.2,
      }, PLATE_META.bg_lawn.light);
      anchors.eve_dad = drawClayPal('eve_dad', m.x(0.838), py + 8, 27, {
        t, eyes: 'happy', restMouth: 'grin', lookX: -0.75, noFeet: true, noShadow: true, bounce: 0.2,
      }, PLATE_META.bg_lawn.light);

      // True 2.5D Depth Occluder: re-paint the REAL blossoming sage-green plasticine hedge IN FRONT of the two Dads!
      drawPlatePatch(IMG.bg_lawn, cam, [
        [0.594, 0.560], [0.606, 0.432], [0.645, 0.362], [0.730, 0.338],
        [0.838, 0.342], [0.905, 0.378], [0.946, 0.485], [0.946, 0.655],
        [0.604, 0.658],
      ]);
    }

    anchors.eve = drawClayPal('eve', 595, 920, 27, {
      t, eyes: 'happy', restMouth: hourLater ? 'laugh' : 'grin',
      lookX: 0.55, bounce: hourLater ? 0.75 : 0.35, sway: 0.4,
      emote: hourLater ? 'heart' : undefined, emoteK: hourLater ? 1 : 0,
      armL: 0.45, armR: -0.55,
    }, PLATE_META.bg_lawn.light);
    anchors.zelie = drawClayPal('zelie', 855, 925, 25, {
      t, eyes: 'happy', restMouth: hourLater ? 'laugh' : 'grin',
      lookX: -0.55, bounce: hourLater ? 0.8 : 0.45, giggle: hourLater ? 0.85 : 0.2,
      armL: 0.55, armR: -0.45,
    }, PLATE_META.bg_lawn.light);

    drawClayForegroundParallax('bg_lawn', t, cam);

    drawClayBanner(hourLater ? '1 HOUR LATER' : 'TIME OUT', 240, 108, 1, { size: 34 });
    if (hourLater && yt < 4.5) drawClayBurst('HA HA HA!', 725, 455, 32, OCHRE, yt - 2.1, -0.06);

    drawClayStudioFinish(t, { beamStrength: 0.88 });
    showBubbles(t, anchors, {
      zelie: { x: 1020, y: 470, maxW: 480 },
      zelie_papa: { x: 1120, y: 125, maxW: 480 },
      eve_dad: { x: 1520, y: 120, maxW: 480 },
    });
  }

  // ============================================================================
  // SHOT 12 (174–180s): "The End" → "...or is it?" → "JUST KIDDING!" Clay Finale
  // ============================================================================
  function shot12_epilogue(t, lt) {
    if (lt < 1.6) {
      X.fillStyle = linGrad(0, 0, 0, H, [[0, '#F7ECDA'], [1, '#E6D0B4']]);
      X.fillRect(0, 0, W, H);
      drawClayPlaque(78, 68, W - 156, H - 136, 36, {
        topCol: '#FDF6E8', botCol: '#E7D4B7', borderCol: '#C89246', borderW: 7,
      });
      const k = backOut(seg(lt, 0, 0.55));
      X.save();
      X.translate(W * 0.5, H * 0.5);
      X.scale(0.84 + 0.16 * k, 0.84 + 0.16 * k);
      stampedText('The End', 0, 0, 138, '#532F44', 'center', FONT_SFX, '700');
      X.restore();
      drawClayStudioFinish(t, { beamStrength: 0.24, vignette: 0.24 });
      return;
    }

    if (lt < 3.2) {
      const dt = lt - 1.6;
      X.fillStyle = '#170E1E';
      X.fillRect(0, 0, W, H);
      bloom(() => {
        shape([[W * 0.5 - 155, H * 0.40], [W * 0.5 - 48, H * 0.44], [W * 0.5 - 120, H * 0.49]], { fill: '#E8304A', stroke: null });
        shape([[W * 0.5 + 155, H * 0.40], [W * 0.5 + 48, H * 0.44], [W * 0.5 + 120, H * 0.49]], { fill: '#E8304A', stroke: null });
        line([[W * 0.5 - 140, H * 0.58], [W * 0.5, H * 0.65], [W * 0.5 + 140, H * 0.58]], { stroke: '#F25A78', lwPx: 10, smooth: true });
      }, { radius: 24, strength: 0.72 });
      X.save();
      X.font = `italic 700 66px ${FONT_TALK}`;
      X.textAlign = 'center'; X.textBaseline = 'middle';
      X.fillStyle = '#FBE4EC';
      X.fillText('...or is it?', W * 0.5, H * 0.78);
      X.restore();
      drawClayStudioFinish(t, { night: true, beamStrength: 0, vignette: 0.40 });
      if (dt < 0.18) {
        X.fillStyle = `rgba(255, 245, 248, ${0.45 * (1 - dt / 0.18)})`;
        X.fillRect(0, 0, W, H);
      }
      return;
    }

    const et = lt - 3.2;
    const pop = backOut(seg(et, 0, 0.45));
    X.fillStyle = linGrad(0, 0, W, H, [[0, '#FAF0E2'], [0.55, '#F6E6EE'], [1, '#E2EEF4']]);
    X.fillRect(0, 0, W, H);
    drawClayPlaque(48, 44, W - 96, H - 88, 34, {
      topCol: '#FDF7EC', botCol: '#EDE0CF', borderCol: '#CFA16A', borderW: 5,
    });

    for (let i = 0; i < 16; i++) {
      const sx = 95 + hash(i * 6.1) * (W - 190);
      const sy = 95 + hash(i * 8.3) * (H - 190) + Math.sin(t * 4 + i) * 14;
      drawClayPellet(sx, sy, 7 + (i % 3) * 3, ['#E57396', '#E5A352', '#73B2D9', '#7AB87A'][i % 4]);
    }
    drawClayRainbowHeart(W * 0.5, H * 0.42, 124 * (0.82 + 0.18 * pop), t, PLATE_META.bg_adventure.light);

    const anchors = {};
    anchors.eve = drawClayPal('eve', W * 0.35, H * 0.82, 34 * (0.85 + 0.15 * pop), {
      t, eyes: 'happy', restMouth: 'grin', bounce: 0.65, sway: 0.3, armL: 0.65, armR: -0.55,
    }, PLATE_META.bg_adventure.light);
    anchors.zelie = drawClayPal('zelie', W * 0.65, H * 0.83, 31 * (0.85 + 0.15 * pop), {
      t, eyes: 'happy', restMouth: 'grin', bounce: 0.7, giggle: 0.6, armL: 0.55, armR: -0.65,
    }, PLATE_META.bg_adventure.light);

    stampedText("JUST KIDDING — IT'S THE END SO... THE END!", W * 0.5, 126, 48, '#B8395C', 'center', FONT_SFX, '700');
    stampedText('Eve Earth & Zelie  ·  Claymation Edition  ·  By Jenna Safadi  ·  جنى صفدي', W * 0.5, H - 98, 28, '#445C7E', 'center', FONT_TALK, '700');
    drawClayStudioFinish(t, { beamStrength: 0.42, vignette: 0.18 });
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
    style: 'clay',
    clay: true,
    fx: { lighting: true, shadows: true },
    grain: 0.7,
    vignette: 0,
    transition: { type: 'dissolve', dur: 0.55 },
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
