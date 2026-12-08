// scenes/palm_pals/scene78_palm_pals_syria_clay/scene.js
// "Palm Pals Adventures in Syria (Claymation Edition)" — Full 214-second (3:34) 10-shot Hybrid 2.5D Claymation Short!
// Pairs nine macro-photographed plasticine miniature diorama plates across Damascus with:
//   - Fluid 24 fps procedural JS character rigs rendered as tactile 2.5D clay figurines via clayify()
//     (Jenna — with modest Damascene headscarf at the Umayyad Mosque — Danny, 5 Palm Pals & 3 Arabic Palm Pals)
//   - Tier A plate-locked miniature studio lighting, skylight beams, dust motes & heavy-clay foliage/silk/water warps
//   - Tier B physically integrated JS clay objects (DoF-blurred 3D clay clouds, climbing clay airliner with
//     contrail beads, occluded tarmac clay luggage tug, rolling carousel bag, wheeling 3D clay doves behind
//     Umayyad Mosque minarets & Dome of the Treasury, sculpted glossy-clay fountains, fluttering clay orange
//     blossoms, occluded clouds & shooting stars behind the Roman Temple of Jupiter, and near-DoF 2.5D foreground
//     clay parallax palms, bitter-orange branches, silk banners & swaying Ottoman brass lanterns)
//   - Sculpted clay hero props (rolling suitcase, welcome plaque, spiral sketchbook, Minecraft block, bitter orange,
//     stretchy Bakdash pistachio booza cones), beveled plasticine speech plaques, clay SFX medallions & Arabic footer.
(() => {
  const SCENE_ID = 'scene78_palm_pals_syria_clay';
  const BASE = `${ASSETS.scene[SCENE_ID]?.dir || `scenes/palm_pals/${SCENE_ID}`}/art`;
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
    umayyad_court: metaAsset?.artData?.umayyad_court || `${BASE}/bg_umayyad_courtyard.jpg`,
    umayyad_in: metaAsset?.artData?.umayyad_in || `${BASE}/bg_umayyad_interior.jpg`,
    azm_court: metaAsset?.artData?.azm_court || `${BASE}/bg_azm_courtyard.jpg`,
    azm_qaa: metaAsset?.artData?.azm_qaa || `${BASE}/bg_azm_qaa.jpg`,
    souq_day: metaAsset?.artData?.souq_day || `${BASE}/bg_souq_afternoon.jpg`,
    bakdash: metaAsset?.artData?.bakdash || `${BASE}/bg_bakdash_booza.jpg`,
    souq_eve: metaAsset?.artData?.souq_eve || `${BASE}/bg_souq_evening.jpg`,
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
        hiAmt: 0.11,
        shCol: '#291521',
        shAmt: 0.13,
        rim: 'rgba(255, 247, 224, 0.18)',
        rimPx: 5.0,
        rimBlur: 3.5,
        shade: 'rgba(40, 20, 30, 0.15)',
        shadePx: 12,
        shadeBlur: 6,
        bounce: 'rgba(222, 188, 146, 0.06)',
        texAlpha: 0.56,
        shadowColor: 'rgba(36, 20, 26, 0.24)',
        shadowSkew: 0.42,
        shadowScaleY: -0.20, // Backlit tarmac window + upper-right skylight casts shadows forward-left
        shadowBlur: 5.5,
      },
      dofZones: { far: 2.1, tarmac: 1.35, mid: 0, near: 3.3 },
      lamps: [
        [0.111, 0.165, 96, 1, 0.36, 0.12, 0.72],
        [0.214, 0.248, 74, 2, 0.32, 0.23, 0.68],
        [0.793, 0.248, 74, 3, 0.32, 0.78, 0.68],
        [0.893, 0.160, 98, 4, 0.36, 0.88, 0.72],
      ],
      tarmacOccluders: [
        [[0.274, 0.305], [0.414, 0.432], [0.382, 0.582], [0.327, 0.556], [0.327, 0.660], [0.281, 0.660], [0.281, 0.475]],
        [[0.712, 0.305], [0.824, 0.430], [0.802, 0.565], [0.742, 0.542], [0.742, 0.660], [0.695, 0.660], [0.695, 0.470]],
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
        hiAmt: 0.11,
        shCol: '#291521',
        shAmt: 0.13,
        rim: 'rgba(255, 248, 228, 0.18)',
        rimPx: 5.0,
        rimBlur: 3.5,
        shade: 'rgba(40, 20, 30, 0.15)',
        shadePx: 12,
        shadeBlur: 6,
        bounce: 'rgba(224, 192, 150, 0.06)',
        texAlpha: 0.56,
        shadowColor: 'rgba(36, 20, 26, 0.24)',
        shadowSkew: -0.45,
        shadowScaleY: -0.20, // Back-left window & skylight casts shadows forward-right across floor
        shadowBlur: 5.5,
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
        [[0.310, 0.312], [0.408, 0.432], [0.396, 0.562], [0.354, 0.542], [0.354, 0.676], [0.313, 0.676], [0.313, 0.482]],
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
    umayyad_court: {
      light: {
        dir: [0.68, -0.73], // Bright morning Damascus sunlight from upper-right
        hiCol: '#FFFDF2',
        hiAmt: 0.12,
        shCol: '#2B1B2A',
        shAmt: 0.13,
        rim: 'rgba(255, 250, 228, 0.22)',
        rimPx: 5.2,
        rimBlur: 3.5,
        shade: 'rgba(42, 24, 36, 0.15)',
        shadePx: 12,
        shadeBlur: 6,
        bounce: 'rgba(240, 218, 178, 0.09)',
        texAlpha: 0.56,
        shadowColor: 'rgba(42, 26, 36, 0.22)',
        shadowSkew: 1.25,    // Long low-angle morning throw to the left matching Dome of the Treasury
        shadowScaleY: -0.16, // Negative = projects forward (down-left) for backlit upper-right sun
        shadowBlur: 6.5,
      },
      dofZones: { far: 2.0, mid: 0, near: 3.0 },
      lamps: [],
      // Minarets, central dome & gable, and Dome of the Treasury so clay clouds & doves fly cleanly BEHIND them!
      skyOccluders: [
        [[0.060, 0.280], [0.060, 0.195], [0.072, 0.030], [0.092, 0.030], [0.102, 0.195], [0.102, 0.280]],
        [[0.290, 0.460], [0.290, 0.220], [0.348, 0.105], [0.405, 0.220], [0.442, 0.245], [0.502, 0.318], [0.502, 0.460]],
        [[0.508, 0.410], [0.515, 0.255], [0.525, 0.255], [0.532, 0.410]],
        [[0.556, 0.430], [0.566, 0.215], [0.578, 0.215], [0.588, 0.430]],
        [[0.750, 0.755], [0.750, 0.330], [0.740, 0.295], [0.760, 0.255], [0.785, 0.165], [0.836, 0.075], [0.892, 0.165], [0.925, 0.255], [0.942, 0.295], [0.930, 0.330], [0.930, 0.755]],
      ],
    },
    umayyad_in: {
      light: {
        dir: [0.42, -0.91], // Serene upper-right clerestory daylight + warm overhead chandeliers
        hiCol: '#FFF1D2',
        hiAmt: 0.11,
        shCol: '#241422',
        shAmt: 0.15,
        rim: 'rgba(255, 238, 198, 0.19)',
        rimPx: 5.0,
        rimBlur: 3.8,
        shade: 'rgba(36, 18, 30, 0.17)',
        shadePx: 13,
        shadeBlur: 6.5,
        bounce: 'rgba(186, 108, 72, 0.08)',
        texAlpha: 0.56,
        shadowColor: 'rgba(30, 14, 24, 0.26)',
        shadowSkew: 0.18,
        shadowScaleY: 0.18,
        shadowBlur: 6.5,
      },
      dofZones: { far: 2.0, mid: 0, near: 3.4 },
      lamps: [
        [0.500, 0.135, 168, 1, 0.48, 0.500, 0.78],
        [0.384, 0.345, 112, 2, 0.42, 0.365, 0.75],
        [0.616, 0.345, 112, 3, 0.42, 0.635, 0.75],
      ],
    },
    azm_court: {
      light: {
        dir: [0.62, -0.78], // Bright warm sun over the ablaq palace courtyard from upper-right
        hiCol: '#FFF8E6',
        hiAmt: 0.12,
        shCol: '#281822',
        shAmt: 0.13,
        rim: 'rgba(255, 248, 224, 0.20)',
        rimPx: 5.0,
        rimBlur: 3.5,
        shade: 'rgba(40, 22, 32, 0.15)',
        shadePx: 12,
        shadeBlur: 6,
        bounce: 'rgba(226, 188, 136, 0.08)',
        texAlpha: 0.56,
        shadowColor: 'rgba(36, 20, 28, 0.24)',
        shadowSkew: 0.38,
        shadowScaleY: -0.16, // High backlit courtyard sun casts short forward-left shadows
        shadowBlur: 5.5,
      },
      dofZones: { far: 2.0, mid: 0, near: 3.2 },
      lamps: [
        [0.230, 0.418, 52, 1, 0.26, 0.230, 0.65],
        [0.365, 0.418, 52, 2, 0.26, 0.365, 0.65],
        [0.500, 0.418, 54, 3, 0.28, 0.500, 0.65],
        [0.636, 0.418, 52, 4, 0.26, 0.636, 0.65],
        [0.772, 0.418, 52, 5, 0.26, 0.772, 0.65],
      ],
      skyOccluders: [
        [[0.375, 0.250], [0.382, 0.095], [0.412, 0.000], [0.432, 0.000], [0.456, 0.140], [0.460, 0.250]],
        [[0.538, 0.250], [0.562, 0.175], [0.608, 0.125], [0.652, 0.175], [0.678, 0.250]],
        [[0.696, 0.250], [0.696, 0.115], [0.716, 0.025], [0.728, 0.025], [0.742, 0.115], [0.742, 0.250]],
      ],
    },
    azm_qaa: {
      light: {
        dir: [0.66, -0.75], // Warm right doorway sun + filigree brass lanterns
        hiCol: '#FFF4DC',
        hiAmt: 0.11,
        shCol: '#291722',
        shAmt: 0.14,
        rim: 'rgba(255, 240, 206, 0.19)',
        rimPx: 5.0,
        rimBlur: 3.6,
        shade: 'rgba(38, 19, 28, 0.16)',
        shadePx: 12.5,
        shadeBlur: 6.2,
        bounce: 'rgba(222, 184, 134, 0.07)',
        texAlpha: 0.56,
        shadowColor: 'rgba(34, 18, 26, 0.25)',
        shadowSkew: 0.42,
        shadowScaleY: -0.14, // Bright right doorway casts shadows left and slightly forward
        shadowBlur: 6.0,
      },
      dofZones: { far: 2.0, mid: 0, near: 3.2 },
      lamps: [
        [0.500, 0.172, 135, 1, 0.46, 0.500, 0.62],
        [0.288, 0.195, 98, 2, 0.38, 0.285, 0.65],
        [0.712, 0.195, 98, 3, 0.38, 0.715, 0.65],
        [0.114, 0.258, 72, 4, 0.32, 0.120, 0.68],
        [0.888, 0.258, 76, 5, 0.34, 0.875, 0.68],
        [0.336, 0.334, 62, 6, 0.28, 0.336, 0.56],
        [0.664, 0.334, 62, 7, 0.28, 0.664, 0.56],
      ],
    },
    souq_day: {
      light: {
        dir: [0.48, -0.88], // Golden afternoon sunbeams pouring from vaulted pinholes & exit arch
        hiCol: '#FFF6DE',
        hiAmt: 0.12,
        shCol: '#2B1822',
        shAmt: 0.14,
        rim: 'rgba(255, 244, 212, 0.20)',
        rimPx: 5.0,
        rimBlur: 3.5,
        shade: 'rgba(40, 20, 30, 0.15)',
        shadePx: 12,
        shadeBlur: 6,
        bounce: 'rgba(224, 180, 124, 0.08)',
        texAlpha: 0.56,
        shadowColor: 'rgba(36, 20, 28, 0.24)',
        shadowSkew: 0.30,
        shadowScaleY: -0.18, // Backlit souq exit arch + upper-right sunbeam casts forward-left shadows
        shadowBlur: 5.5,
      },
      dofZones: { far: 2.2, mid: 0, near: 3.3 },
      lamps: [
        [0.175, 0.358, 68, 1, 0.32, 0.20, 0.72],
        [0.278, 0.428, 52, 2, 0.28, 0.29, 0.68],
        [0.345, 0.468, 40, 3, 0.24, 0.35, 0.66],
        [0.382, 0.495, 30, 4, 0.20, 0.39, 0.65],
        [0.825, 0.358, 68, 5, 0.32, 0.80, 0.72],
        [0.722, 0.428, 52, 6, 0.28, 0.71, 0.68],
        [0.655, 0.468, 40, 7, 0.24, 0.65, 0.66],
        [0.618, 0.495, 30, 8, 0.20, 0.61, 0.65],
      ],
      skyOccluders: [
        // Ancient Roman Temple of Jupiter pediment & Corinthian columns so clay clouds pass cleanly BEHIND!
        [[0.465, 0.625], [0.465, 0.390], [0.556, 0.352], [0.576, 0.415], [0.576, 0.625]],
      ],
    },
    bakdash: {
      light: {
        dir: [-0.46, -0.89], // Warm afternoon souq skylight from upper-left + brass parlor wall lamps
        hiCol: '#FFF7E4',
        hiAmt: 0.11,
        shCol: '#2A1822',
        shAmt: 0.13,
        rim: 'rgba(255, 246, 222, 0.20)',
        rimPx: 5.0,
        rimBlur: 3.5,
        shade: 'rgba(40, 20, 30, 0.15)',
        shadePx: 12,
        shadeBlur: 6,
        bounce: 'rgba(226, 192, 146, 0.08)',
        texAlpha: 0.56,
        shadowColor: 'rgba(36, 20, 26, 0.24)',
        shadowSkew: -0.26,
        shadowScaleY: 0.24,
        shadowBlur: 5.5,
      },
      dofZones: { far: 2.0, mid: 0, near: 3.2 },
      lamps: [
        [0.125, 0.425, 68, 1, 0.34, 0.13, 0.72],
        [0.352, 0.405, 86, 2, 0.42, 0.35, 0.72],
        [0.588, 0.392, 64, 3, 0.36, 0.59, 0.66],
        [0.856, 0.366, 108, 4, 0.46, 0.85, 0.76],
      ],
    },
    souq_eve: {
      light: {
        dir: [-0.25, -0.97], // Rich warm Ottoman lantern glow from both colonnades + cool indigo dusk
        hiCol: '#FFE5B2',
        hiAmt: 0.14,
        shCol: '#1E1228',
        shAmt: 0.18,
        rim: 'rgba(255, 224, 152, 0.24)',
        rimPx: 5.2,
        rimBlur: 3.8,
        shade: 'rgba(28, 16, 44, 0.20)',
        shadePx: 13.5,
        shadeBlur: 6.5,
        bounce: 'rgba(232, 166, 86, 0.10)',
        texAlpha: 0.56,
        shadowColor: 'rgba(24, 12, 34, 0.30)',
        shadowSkew: -0.12,
        shadowScaleY: -0.16,
        shadowBlur: 6.5,
      },
      dofZones: { far: 2.2, mid: 0, near: 3.4 },
      lamps: [
        [0.184, 0.404, 138, 1, 0.60, 0.24, 0.74],
        [0.278, 0.454, 96, 2, 0.52, 0.31, 0.69],
        [0.332, 0.480, 70, 3, 0.44, 0.36, 0.66],
        [0.818, 0.404, 138, 4, 0.60, 0.76, 0.74],
        [0.724, 0.454, 96, 5, 0.52, 0.69, 0.69],
        [0.670, 0.480, 70, 6, 0.44, 0.64, 0.66],
      ],
      skyOccluders: [
        // Illuminated Roman Temple of Jupiter columns & ruins so stars/shooting star stay BEHIND!
        [[0.460, 0.630], [0.465, 0.368], [0.602, 0.340], [0.604, 0.630]],
        [[0.398, 0.630], [0.405, 0.485], [0.455, 0.485], [0.458, 0.630]],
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
    const amp = opts.amp ?? 2.6;       // Low amplitude so thick sculpted clay fronds/silks feel heavy & malleable
    const freq = opts.freq ?? 2.8;
    const speed = opts.speed ?? 1.5;
    const phase = opts.phase ?? 0;
    const anchor = opts.anchor ?? 'bottom'; // 'bottom' | 'top' | 'water'
    const padU = opts.padU ?? 0.008;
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
        ? Math.pow(1 - km, 1.4)
        : anchor === 'water'
          ? Math.sin(km * Math.PI)
          : Math.pow(km, 1.4);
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

  function drawSparkleStar(x, y, r, col = 'rgba(255, 248, 212, 0.85)') {
    X.save();
    X.fillStyle = col;
    X.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      const rad = i % 2 === 0 ? r : r * 0.34;
      const sx = x + Math.cos(a) * rad, sy = y + Math.sin(a) * rad;
      if (i === 0) X.moveTo(sx, sy); else X.lineTo(sx, sy);
    }
    X.closePath();
    X.fill();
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
      shape([[-10, -4], [10, -3], [-2, -16], [-14, -15]], { fill: '#D5E2E6', stroke: CLAY_UMBER, lwPx: 1.8, smooth: 0.25 });
      shape([[-24, -3], [-38, -22], [-22, -22], [-12, -4]], { fill: '#287973', stroke: CLAY_UMBER, lwPx: 2.0, smooth: 0.25 });
      circle(-27, -14, 3.4, { fill: '#F7D36F', stroke: null });
      ellipse(0, 0, 38, 9.5, { fill: '#FBF6EC', stroke: CLAY_UMBER, lwPx: 2.2 });
      line([[-26, 2], [28, 1]], { stroke: '#287973', lwPx: 3.2 });
      ellipse(25, -2.5, 6.5, 3.5, { fill: '#334C5E', stroke: null, rot: 0.18 });
      for (let wx = -16; wx <= 14; wx += 7.5) circle(wx, -2, 1.7, { fill: '#3A586E', stroke: null });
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

      line([[-26, -9], [-44, -9]], { stroke: '#544B4E', lwPx: 3.2 });
      line([[-94, -9], [-110, -9]], { stroke: '#544B4E', lwPx: 3.2 });

      const wheel = (wx, wy, r) => {
        circle(wx, wy, r, { fill: '#352C32', stroke: CLAY_UMBER, lwPx: 1.6 });
        circle(wx, wy, r * 0.44, { fill: '#D8C7B2', stroke: null });
        line([[wx + Math.cos(wheelRot) * r * 0.4, wy + Math.sin(wheelRot) * r * 0.4],
              [wx - Math.cos(wheelRot) * r * 0.4, wy - Math.sin(wheelRot) * r * 0.4]], { stroke: '#6E5F58', lwPx: 1.4 });
      };

      const carts = [
        [-69, '#D95B48', '#4E968E'],
        [-135, '#E4A83E', '#728CC4'],
      ];
      for (const [cx, c1, c2] of carts) {
        shape(rectPts(cx - 20, -28 + chug * 0.4, 21, 15), { fill: c1, stroke: CLAY_UMBER, lwPx: 1.8, smooth: 0.25 });
        shape(rectPts(cx + 2, -26 - chug * 0.4, 18, 13), { fill: c2, stroke: CLAY_UMBER, lwPx: 1.8, smooth: 0.25 });
        shape(rectPts(cx - 24, -13, 48, 6), { fill: '#6C737E', stroke: CLAY_UMBER, lwPx: 1.8, smooth: 0.22 });
        wheel(cx - 14, -6, 6.2);
        wheel(cx + 14, -6, 6.2);
      }

      X.save();
      X.translate(0, chug);
      shape([[-16, -34], [10, -34], [16, -19], [-18, -19]], { fill: '#F6EFE2', stroke: CLAY_UMBER, lwPx: 2.0, smooth: 0.22 });
      shape([[-12, -31], [7, -31], [12, -21], [-14, -21]], { fill: '#9CD2E6', stroke: CLAY_UMBER, lwPx: 1.5, smooth: 0.18 });
      shape([[-25, -20], [18, -20], [26, -13], [26, -7], [-25, -7]], { fill: '#E5A63C', stroke: CLAY_UMBER, lwPx: 2.1, smooth: 0.26 });
      line([[-23, -13], [24, -13]], { stroke: DAMASCUS_TEAL, lwPx: 3.0 });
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

  // 5. Sculpted 3D plasticine white dove wheeling across the Umayyad Mosque sky (Shot 3!)
  function drawClayDove(dx, dy, sc, flap, flipX = false) {
    clayObject(() => {
      X.save();
      X.translate(dx, dy);
      X.scale(flipX ? -sc : sc, sc);
      // Far wing
      shape([[-4, -2], [-18, -14 * flap - 6], [-26, -7 * flap - 2], [-8, 3]], {
        fill: '#EAE1D4', stroke: CLAY_UMBER, lwPx: 1.6, smooth: 0.32,
      });
      // Plump sculpted white plasticine dove body & tail
      ellipse(0, 1, 14, 6.5, { fill: '#FCF7EE', stroke: CLAY_UMBER, lwPx: 1.8 });
      shape([[-12, 0], [-23, -3], [-21, 5], [-11, 4]], { fill: '#F4ECE0', stroke: CLAY_UMBER, lwPx: 1.5, smooth: 0.28 });
      // Tiny clay head & ochre beak
      circle(12, -2, 5.2, { fill: '#FFFDF7', stroke: CLAY_UMBER, lwPx: 1.6 });
      shape([[16, -2.5], [21.5, -1], [16, 0.5]], { fill: '#E5A342', stroke: null });
      // Near flapping clay wing
      shape([[2, -1], [-8, -19 * flap - 5], [10, -14 * flap - 4], [12, 2]], {
        fill: '#FFFBF2', stroke: CLAY_UMBER, lwPx: 1.8, smooth: 0.34,
      });
      X.restore();
    }, {
      x: dx, y: dy, s: 8 * sc,
      pad: [42 * sc + 24, 40 * sc + 24, 32 * sc + 24],
      shadow: false, dropShadow: false,
    });
  }

  // 6. Sculpted Glossy-Clay Turquoise Fountain (Shots 5 & 6 — hopping round clay water beads & foam rings!)
  function drawClayFountain(cx, cy, rx, ry, jetH, t, opts = {}) {
    const droplets = opts.droplets ?? 14;
    const arcs = opts.arcs ?? 6;
    const spoutY = opts.spoutY ?? cy;
    const peakY = spoutY - jetH * (0.94 + 0.08 * Math.sin(t * 8.5));

    X.save();
    // 1. Expanding concentric glossy white-foam clay rings across the turquoise basin
    for (let i = 0; i < 5; i++) {
      const u = frac(t * 0.58 + i / 5);
      const a = Math.sin(u * Math.PI) * 0.56;
      X.strokeStyle = `rgba(244, 253, 252, ${a.toFixed(3)})`;
      X.lineWidth = lerp(3.4, 1.3, u);
      X.beginPath();
      X.ellipse(cx, cy, lerp(rx * 0.14, rx * 0.90, u), lerp(ry * 0.14, ry * 0.90, u), 0, 0, TAU);
      X.stroke();
    }
    // 2. Shimmering glazed-resin surface glints
    for (let i = 0; i < 10; i++) {
      const ang = i * 2.39 + t * 0.25;
      const rad = 0.25 + (hash(i * 7.1) * 0.60);
      const gx = cx + Math.cos(ang) * rx * rad;
      const gy = cy + Math.sin(ang) * ry * rad;
      const tw = Math.pow(0.5 + 0.5 * Math.sin(t * 5.2 + i * 3.1), 2);
      X.fillStyle = `rgba(255, 254, 246, ${(0.58 * tw).toFixed(3)})`;
      X.beginPath();
      X.ellipse(gx, gy, 6.0 * tw + 1.8, 2.0, 0, 0, TAU);
      X.fill();
    }
    // 3. Sculpted central twisted-water clay column + parabolic glossy-teal/white clay water ropes
    const jetGrad = X.createLinearGradient(cx, spoutY, cx, peakY);
    jetGrad.addColorStop(0, 'rgba(182, 238, 236, 0.84)');
    jetGrad.addColorStop(0.55, 'rgba(248, 254, 254, 0.92)');
    jetGrad.addColorStop(1, 'rgba(255, 255, 255, 0.56)');
    X.strokeStyle = jetGrad;
    X.lineWidth = opts.jetW ?? 7.2;
    X.lineCap = 'round';
    X.beginPath();
    X.moveTo(cx, spoutY);
    X.quadraticCurveTo(cx + Math.sin(t * 7.2) * 2.5, (spoutY + peakY) * 0.5, cx + Math.sin(t * 6.4) * 2.0, peakY);
    X.stroke();

    for (let i = 0; i < arcs; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const spread = (0.38 + (Math.floor(i / 2) / Math.max(1, Math.floor(arcs / 2))) * 0.52) * side;
      const landX = cx + spread * rx * (opts.arcSpread ?? 0.50);
      const landY = cy + Math.sin(i * 1.9) * ry * 0.20;
      const apexY = peakY - (5 + (i % 3) * 4.5) + Math.sin(t * 7 + i * 1.4) * 3.5;
      X.strokeStyle = 'rgba(224, 250, 248, 0.66)';
      X.lineWidth = 3.0;
      X.beginPath();
      X.moveTo(cx, peakY + 7);
      X.quadraticCurveTo((cx + landX) * 0.5, apexY, landX, landY);
      X.stroke();
    }

    // 4. Plump stop-motion glossy round plasticine water beads hopping along parabolic arcs
    for (let i = 0; i < droplets; i++) {
      const u = frac(t * (1.12 + (i % 4) * 0.15) + i / droplets);
      const dir = (hash(i * 5.3) - 0.5) * 2;
      const spanX = dir * rx * (opts.arcSpread ?? 0.56);
      const bx = cx + spanX * u;
      const arcH = jetH * (0.85 + hash(i * 9.1) * 0.26);
      const by = lerp(spoutY, cy + (hash(i * 2.7) - 0.5) * ry * 0.28, u) - Math.sin(u * Math.PI) * arcH;
      const a = Math.sin(u * Math.PI) * 0.92;
      const r = 3.0 + (1 - u) * 2.2;
      const bg = X.createRadialGradient(bx - r * 0.3, by - r * 0.3, r * 0.1, bx, by, r);
      bg.addColorStop(0, `rgba(255, 255, 255, ${a.toFixed(3)})`);
      bg.addColorStop(0.65, `rgba(176, 236, 234, ${(a * 0.92).toFixed(3)})`);
      bg.addColorStop(1, `rgba(74, 158, 158, ${(a * 0.72).toFixed(3)})`);
      X.fillStyle = bg;
      X.beginPath(); X.arc(bx, by, r, 0, TAU); X.fill();
    }

    // 5. Optional upper-bowl spillover cascades (Al-Azm Qa'a tiered fasqiya)
    if (opts.bowlSpill) {
      const { bowlY, bowlRx } = opts.bowlSpill;
      for (let i = 0; i < 6; i++) {
        const bx = cx + lerp(-bowlRx, bowlRx, (i + 0.5) / 6);
        const phase = frac(t * 1.7 + i * 0.27);
        const dropY = lerp(bowlY, cy - 2, phase);
        X.strokeStyle = 'rgba(226, 250, 248, 0.58)';
        X.lineWidth = 2.4;
        X.beginPath();
        X.moveTo(bx, bowlY);
        X.quadraticCurveTo(bx + (bx - cx) * 0.12, (bowlY + cy) * 0.5, bx + (bx - cx) * 0.18, cy - 2);
        X.stroke();
        const a = Math.sin(phase * Math.PI) * 0.90;
        X.fillStyle = `rgba(255, 255, 255, ${a.toFixed(3)})`;
        X.beginPath(); X.arc(bx + (bx - cx) * 0.18 * phase, dropY, 2.8, 0, TAU); X.fill();
      }
    }
    X.restore();
  }

  // ---------- Location-Specific Living Clay Backdrop Painter (Runs INSIDE Plate Camera Transform!) ----------
  function paintLivingClayBackdrop(key, img, dw, dh, t) {
    const meta = PLATE_META[key];
    const px = u => -dw / 2 + u * dw;
    const py = v => -dh / 2 + v * dh;

    if (key === 'wide') {
      X.save();
      X.beginPath();
      X.moveTo(px(0.215), py(0.635));
      X.lineTo(px(0.215), py(0.365));
      X.quadraticCurveTo(px(0.50), py(-0.06), px(0.785), py(0.365));
      X.lineTo(px(0.785), py(0.635));
      X.closePath();
      X.clip();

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

      withPlateOccluders(dw, dh, meta.tarmacOccluders, () => {
        layer(() => {
          const tugU = frac(t * 0.042 + 0.12);
          drawClayLuggageTug(px(lerp(0.20, 0.84, tugU)), py(0.602), 0.96, t, meta.light);
        }, { blur: 1.25 });
      });

      const strobe = Math.pow(Math.max(0, Math.sin(t * 4.6)), 6);
      if (strobe > 0.05) {
        drawTungstenGlow(px(0.675), py(0.432), 24, t, 7, 0.62 * strobe, '255, 168, 128', '238, 72, 56');
        drawTungstenGlow(px(0.548), py(0.538), 18, t, 8, 0.52 * strobe, '255, 248, 214', '250, 210, 110');
      }
      X.restore();

      const beltU = frac(t * 0.065 + 0.18);
      if (beltU < 0.72) {
        const k = beltU / 0.72;
        const fade = Math.sin(k * Math.PI);
        X.save();
        X.globalAlpha = clamp(fade * 2.2);
        drawCarouselClayBag(px(lerp(0.215, 0.065, k)), py(lerp(0.665, 0.742, k)), lerp(0.76, 1.05, k), -0.14, meta.light);
        X.restore();
      }

      warpImgWaveH(img, dw, dh, 0.0, 0.23, 0.118, 0.53, t, { strips: 14, amp: 2.5, freq: 2.6, speed: 1.45, anchor: 'bottom' });
      warpImgWaveH(img, dw, dh, 0.875, 0.24, 1.0, 0.54, t, { strips: 14, amp: 2.5, freq: 2.6, speed: 1.55, phase: 1.3, anchor: 'bottom' });
    } else if (key === 'welcome') {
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

      drawTungstenGlow(px(0.736), py(0.460), 74, t, 9, 0.22, '255, 242, 188', '228, 172, 68');
      warpImgWaveH(img, dw, dh, 0.468, 0.365, 0.558, 0.565, t, { strips: 12, amp: 1.9, freq: 2.5, speed: 1.4, anchor: 'bottom' });
      warpImgWaveH(img, dw, dh, 0.878, 0.280, 1.0, 0.585, t, { strips: 16, amp: 2.7, freq: 2.6, speed: 1.55, phase: 1.1, anchor: 'bottom' });
    } else if (key === 'umayyad_court') {
      // 1. Far-DoF clay clouds + wheeling flock of 3D plasticine doves flying cleanly BEHIND minarets & Dome of the Treasury!
      X.save();
      X.beginPath();
      X.rect(px(0), py(0), dw, dh * 0.48);
      X.clip();
      withPlateOccluders(dw, dh, meta.skyOccluders, () => {
        withLight(meta.light, () => {
          layer(() => {
            for (let i = 0; i < 3; i++) {
              const u = frac(t * (0.008 + i * 0.002) + i * 0.34);
              drawClayCloudCluster(px(lerp(-0.08, 1.08, u)), py(0.08 + (i % 2) * 0.06), 0.72 + (i % 2) * 0.22, t, i * 1.9);
            }
            for (let i = 0; i < 5; i++) {
              const u = frac(t * (0.028 + i * 0.005) + i * 0.19);
              const dx = px(lerp(-0.05, 1.05, u));
              const dy = py(0.09 + i * 0.038) + Math.sin(t * 1.8 + i * 2.1) * 14;
              drawClayDove(dx, dy, 0.54 + (i % 2) * 0.14, Math.sin(t * 11.2 + i * 2.0), false);
            }
          }, { blur: meta.dofZones.far });
        });
      });
      X.restore();

      // 2. Closer mid-sky sculpted clay doves gliding across the sunlit courtyard
      withLight(meta.light, () => {
        for (let i = 0; i < 4; i++) {
          const u = frac(t * (0.044 + i * 0.007) + i * 0.24 + 0.11);
          const dx = px(lerp(1.06, -0.06, u));
          const dy = py(0.11 + i * 0.045) + Math.sin(t * 2.4 + i * 1.7) * 20;
          drawClayDove(dx, dy, 0.84 + (i % 3) * 0.18, Math.sin(t * 9.5 + i * 2.3), true);
        }
      });

      // 3. Slowly drifting studio cloud-shadow band gliding across the gleaming marble courtyard
      const shU = frac(t * 0.032 + 0.15);
      const shX = px(lerp(-0.35, 1.35, shU));
      X.save();
      const sg = X.createLinearGradient(shX - 240, py(0.66), shX + 240, py(1.0));
      sg.addColorStop(0, 'rgba(54, 38, 60, 0)');
      sg.addColorStop(0.5, 'rgba(54, 38, 60, 0.09)');
      sg.addColorStop(1, 'rgba(54, 38, 60, 0)');
      X.fillStyle = sg;
      X.fillRect(px(0), py(0.66), dw, dh * 0.34);
      X.restore();

      // 4. Golden mosaic relief sparkles on Dome of the Treasury palm-tree panels + sunlit marble glints
      for (let i = 0; i < 10; i++) {
        const gx = px(0.758 + hash(i * 4.1) * 0.162);
        const gy = py(0.305 + hash(i * 6.7) * 0.175);
        const tw = Math.pow(0.5 + 0.5 * Math.sin(t * 3.8 + i * 2.4), 3);
        if (tw > 0.18) drawSparkleStar(gx, gy, 5.5 + tw * 6.5, `rgba(255, 248, 200, ${(tw * 0.88).toFixed(3)})`);
      }
      for (let i = 0; i < 8; i++) {
        const mx = px(0.12 + hash(i * 8.3) * 0.72);
        const my = py(0.72 + hash(i * 5.9) * 0.22);
        const tw = Math.pow(0.5 + 0.5 * Math.sin(t * 2.9 + i * 3.2), 3);
        X.fillStyle = `rgba(255, 250, 232, ${(tw * 0.42).toFixed(3)})`;
        X.beginPath(); X.ellipse(mx, my, 18 * tw + 6, 3.0, 0, 0, TAU); X.fill();
      }
    } else if (key === 'umayyad_in') {
      // 1. Breathing golden clerestory sunbeams from the upper-right arched windows
      X.save();
      X.globalCompositeOperation = 'screen';
      const pulse = 0.84 + 0.16 * Math.sin(t * 0.9);
      for (let i = 0; i < 3; i++) {
        const su = 0.695 + i * 0.048;
        const sv = 0.19 - i * 0.055;
        const drift = Math.sin(t * 0.65 + i * 1.4) * 16;
        const bg = X.createLinearGradient(px(su), py(sv), px(su - 0.34), py(0.76));
        bg.addColorStop(0, `rgba(255, 242, 200, ${(0.15 * pulse).toFixed(3)})`);
        bg.addColorStop(0.65, `rgba(255, 232, 178, ${(0.05 * pulse).toFixed(3)})`);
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

      // 2. Twinkling brass crystal glints on the 3 golden chandeliers
      for (const [cu, cv, cr, sd] of meta.lamps) {
        for (let c = -2; c <= 2; c++) {
          const tw = Math.pow(0.5 + 0.5 * Math.sin(t * 6.0 + sd * 3.1 + c * 1.9), 2);
          X.fillStyle = `rgba(255, 252, 224, ${(0.42 + 0.48 * tw).toFixed(3)})`;
          X.beginPath();
          X.arc(px(cu) + c * (cr * 0.14), py(cv) + Math.abs(c) * 3 - 4, 2.0 + tw * 2.2, 0, TAU);
          X.fill();
        }
      }
      // 3. Soft emerald-gold breathing glow over Prophet Yahya's shrine dome
      drawTungstenGlow(px(0.500), py(0.355), 118, t, 5, 0.16, '182, 245, 212', '86, 178, 140');
    } else if (key === 'azm_court') {
      // 1. Far-DoF clay clouds drifting BEHIND the sculpted cypress tree, dome & minaret!
      X.save();
      X.beginPath(); X.rect(px(0), py(0), dw, dh * 0.250); X.clip();
      withPlateOccluders(dw, dh, meta.skyOccluders, () => {
        withLight(meta.light, () => {
          layer(() => {
            for (let i = 0; i < 3; i++) {
              const u = frac(t * (0.009 + i * 0.002) + i * 0.34);
              drawClayCloudCluster(px(lerp(-0.08, 1.08, u)), py(0.085 + i * 0.032), 0.72 + (i % 2) * 0.22, t, i + 2);
            }
          }, { blur: meta.dofZones.far });
        });
      });
      X.restore();

      // 2. Heavy-clay gentle breeze sway on cypress & bitter-orange tree crowns
      warpImgWaveH(img, dw, dh, 0.372, 0.0, 0.462, 0.245, t, { strips: 14, amp: 2.4, freq: 2.6, speed: 1.5, anchor: 'bottom' });
      warpImgWaveH(img, dw, dh, 0.805, 0.195, 1.0, 0.525, t, { strips: 16, amp: 2.8, freq: 2.8, speed: 1.7, phase: 0.9, anchor: 'bottom' });

      // 3. Living Glossy-Clay Turquoise Octagonal Fountain (Bahra): water shimmer warp + clay droplets!
      warpImgWaveH(img, dw, dh, 0.0, 0.720, 0.255, 0.875, t, {
        strips: 16, amp: 2.6, freq: 8.0, speed: 3.0, anchor: 'water', padU: 0.006,
        ellipseClip: [0.095, 0.795, 0.148, 0.066],
      });
      drawClayFountain(px(0.092), py(0.792), dw * 0.125, dh * 0.052, dh * 0.135, t, {
        spoutY: py(0.776), jetW: 6.5, droplets: 15, arcs: 6, arcSpread: 0.48,
      });

      // 4. Fluttering sculpted plasticine white Damascus orange-blossom petals drifting from the naranj tree
      for (let i = 0; i < 14; i++) {
        const u = frac(t * (0.080 + (i % 4) * 0.016) + i * 0.19);
        const bx = px(lerp(0.95 - (i % 3) * 0.06, 0.28 + (i % 5) * 0.11, u)) + Math.sin(t * 2.5 + i * 2.1) * 22;
        const by = py(lerp(0.25 + (i % 4) * 0.055, 0.78 + (i % 3) * 0.06, u)) + Math.cos(t * 3.0 + i) * 12;
        const alpha = Math.sin(u * Math.PI) * 0.88;
        X.save();
        X.translate(bx, by);
        X.rotate(t * (1.7 + (i % 3) * 0.65) + i);
        X.globalAlpha *= alpha;
        X.fillStyle = i % 4 === 0 ? '#7FA256' : '#FFFBF0';
        X.strokeStyle = 'rgba(58, 33, 44, 0.35)';
        X.lineWidth = 1.2;
        X.beginPath();
        X.ellipse(0, 0, i % 4 === 0 ? 7.8 : 5.8, i % 4 === 0 ? 3.8 : 4.2, 0, 0, TAU);
        X.fill(); X.stroke();
        X.restore();
      }
    } else if (key === 'azm_qaa') {
      // 1. Living Sculpted Indoor Marble Fountain (Fasqiya) in center of the Qa'a!
      warpImgWaveH(img, dw, dh, 0.395, 0.568, 0.605, 0.655, t, {
        strips: 14, amp: 2.2, freq: 8.5, speed: 2.8, anchor: 'water', padU: 0.005,
        ellipseClip: [0.500, 0.614, 0.098, 0.036],
      });
      drawClayFountain(px(0.500), py(0.614), dw * 0.088, dh * 0.030, dh * 0.044, t, {
        spoutY: py(0.530), jetW: 4.4, droplets: 10, arcs: 4, arcSpread: 0.32,
        bowlSpill: { bowlY: py(0.564), bowlRx: dw * 0.028 },
      });

      // 2. Soft breathing stained-glass (qamariya) jewel sparkles along upper alcoves
      const jewelCols = ['255,212,110', '238,118,128', '118,214,192', '142,178,248'];
      for (let i = 0; i < 12; i++) {
        const jx = px(0.24 + (i % 6) * 0.105 + Math.sin(t * 0.7 + i) * 0.008);
        const jy = py(0.18 + Math.floor(i / 6) * 0.10 + Math.cos(t * 0.8 + i * 1.3) * 0.008);
        const tw = 0.22 + 0.36 * (0.5 + 0.5 * Math.sin(t * 2.4 + i * 1.7));
        X.fillStyle = `rgba(${jewelCols[i % jewelCols.length]}, ${tw.toFixed(3)})`;
        X.beginPath(); X.arc(jx, jy, 4.5 + (i % 3) * 2.4, 0, TAU); X.fill();
      }
    } else if (key === 'souq_day') {
      // 1. Far-DoF clay clouds drifting BEHIND the ancient Roman Temple of Jupiter columns!
      X.save();
      X.beginPath();
      X.moveTo(px(0.422), py(0.62));
      X.lineTo(px(0.422), py(0.35));
      X.quadraticCurveTo(px(0.50), py(0.16), px(0.578), py(0.35));
      X.lineTo(px(0.578), py(0.62));
      X.closePath();
      X.clip();
      withPlateOccluders(dw, dh, meta.skyOccluders, () => {
        withLight(meta.light, () => {
          layer(() => {
            for (let i = 0; i < 2; i++) {
              const u = frac(t * 0.015 + i * 0.52);
              drawClayCloudCluster(px(lerp(0.39, 0.61, u)), py(0.285 + i * 0.055), 0.44 + i * 0.12, t, i + 3);
            }
          }, { blur: meta.dofZones.far });
        });
      });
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

      // 3. Heavy-clay gentle sway on hanging Damascus silk textiles
      warpImgWaveH(img, dw, dh, 0.045, 0.345, 0.160, 0.720, t, { strips: 18, amp: 2.6, freq: 3.4, speed: 1.7, phase: 0.4, anchor: 'top' });
      warpImgWaveH(img, dw, dh, 0.840, 0.345, 0.955, 0.720, t, { strips: 18, amp: 2.6, freq: 3.4, speed: 1.6, phase: 2.1, anchor: 'top' });
    } else if (key === 'bakdash') {
      // 1. Twinkling corrugated souq roof pinholes + delicate sunbeam dust
      X.save();
      X.globalCompositeOperation = 'screen';
      const bakPinholes = [[0.09, 0.04], [0.16, 0.07], [0.22, 0.05], [0.26, 0.06], [0.18, 0.14], [0.31, 0.08]];
      for (let i = 0; i < bakPinholes.length; i++) {
        const [pu, pv] = bakPinholes[i];
        const tw = 0.60 + 0.40 * Math.sin(t * 2.8 + i * 2.1);
        X.fillStyle = `rgba(255, 252, 232, ${(0.55 + 0.45 * tw).toFixed(3)})`;
        X.beginPath(); X.arc(px(pu), py(pv), 2.2 + tw * 1.8, 0, TAU); X.fill();
      }
      X.restore();

      // 2. Subtle satin glints over the hammered-steel clay booza tub & crushed pistachio bowls
      const glintPts = [[0.500, 0.478], [0.618, 0.522], [0.674, 0.522], [0.730, 0.524]];
      glintPts.forEach(([gu, gv], i) => {
        const tw = Math.pow(0.5 + 0.5 * Math.sin(t * 3.4 + i * 2.2), 3);
        if (tw > 0.2) drawSparkleStar(px(gu), py(gv), 4.5 + tw * 5.0, `rgba(255, 253, 234, ${(tw * 0.80).toFixed(3)})`);
      });

      // 3. Heavy-clay gentle sway on hanging souq silk drapes
      warpImgWaveH(img, dw, dh, 0.0, 0.205, 0.130, 0.380, t, { strips: 12, amp: 2.2, freq: 3.0, speed: 1.5, anchor: 'top' });
      warpImgWaveH(img, dw, dh, 0.860, 0.0, 1.0, 0.210, t, { strips: 10, amp: 2.0, freq: 2.8, speed: 1.4, phase: 1.4, anchor: 'top' });
    } else if (key === 'souq_eve') {
      // 1. Glowing Damascus Crescent Moon + Twinkling Night Stars + Delicate Shooting Star BEHIND Roman Columns!
      X.save();
      X.beginPath();
      X.moveTo(px(0.398), py(0.64));
      X.lineTo(px(0.398), py(0.36));
      X.quadraticCurveTo(px(0.50), py(0.11), px(0.602), py(0.36));
      X.lineTo(px(0.602), py(0.64));
      X.closePath();
      X.clip();

      withPlateOccluders(dw, dh, meta.skyOccluders, () => {
        drawTungstenGlow(px(0.493), py(0.282), 92, t, 1, 0.36, '255, 248, 214', '214, 200, 152');
        const stars = [
          [0.43, 0.26], [0.45, 0.31], [0.42, 0.35], [0.46, 0.23], [0.53, 0.24], [0.56, 0.28],
          [0.57, 0.33], [0.54, 0.31], [0.44, 0.39], [0.58, 0.38], [0.48, 0.22], [0.52, 0.34],
        ];
        stars.forEach(([su, sv], i) => {
          const tw = Math.pow(0.5 + 0.5 * Math.sin(t * (2.8 + (i % 4) * 0.7) + i * 2.1), 2);
          drawSparkleStar(px(su), py(sv), 1.8 + tw * 4.0, `rgba(255, 250, 224, ${(0.35 + 0.65 * tw).toFixed(3)})`);
        });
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
      });
      X.restore();

      // 2. Heavy-clay gentle sway on evening silk drapes
      warpImgWaveH(img, dw, dh, 0.0, 0.335, 0.118, 0.600, t, { strips: 14, amp: 2.2, freq: 3.2, speed: 1.5, anchor: 'top' });
      warpImgWaveH(img, dw, dh, 0.885, 0.335, 1.0, 0.600, t, { strips: 14, amp: 2.2, freq: 3.2, speed: 1.6, phase: 1.5, anchor: 'top' });

      // 3. Drifting warm golden evening fireflies / lantern glow motes
      for (let i = 0; i < 16; i++) {
        const u = frac(t * (0.045 + (i % 4) * 0.012) + i * 0.17);
        const fx = px(0.14 + hash(i * 4.7) * 0.72) + Math.sin(t * 2.1 + i * 2.4) * 24;
        const fy = py(lerp(0.84, 0.26, u));
        const glow = Math.sin(u * Math.PI) * (0.45 + 0.55 * Math.sin(t * 4.6 + i * 3.1));
        if (glow > 0.08) drawTungstenGlow(fx, fy, 16 + (i % 3) * 6, t, i, glow * 0.52);
      }
    }

    // Shared Tier A: Practical miniature tungsten brass lamp glows + warm breathing floor reflection pools!
    for (const [lu, lv, lr, sd, st, pu, pv] of meta.lamps || []) {
      drawTungstenGlow(px(lu), py(lv), lr, t, sd, st);
      const flick = 0.85 + 0.15 * Math.sin(t * 3.6 + sd * 1.9);
      X.save();
      X.globalCompositeOperation = 'screen';
      const pg = X.createRadialGradient(px(pu), py(pv), 4, px(pu), py(pv), lr * 1.15);
      const poolAlpha = key === 'souq_eve' ? 0.16 : 0.11;
      pg.addColorStop(0, `rgba(255, 220, 142, ${(poolAlpha * flick).toFixed(3)})`);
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

    if (key === 'wide' || key === 'welcome') {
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
    } else if (key === 'azm_court') {
      // Softly defocused overhanging sculpted clay bitter-orange branch in extreme top-right corner
      layer(() => {
        withLight(meta.light, () => {
          clayObject(() => {
            const sway = Math.sin(t * 1.45) * 0.035;
            X.save();
            X.translate(W + 26 + pxOff, -18 + pyOff);
            X.rotate(sway);
            line([[10, 10], [-108, 60], [-228, 94]], { stroke: '#6A4432', lwPx: 11, smooth: 0.3 });
            const leaves = [[-68, 42, -0.5], [-115, 56, 0.4], [-152, 74, -0.4], [-196, 86, 0.3], [-226, 96, -0.2], [-96, 82, 0.8]];
            for (const [lx, ly, la] of leaves) {
              X.save();
              X.translate(lx, ly); X.rotate(la);
              ellipse(0, 0, 32, 14, { fill: '#45763F', stroke: CLAY_UMBER, lwPx: 2.2 });
              X.restore();
            }
            // Two plump sculpted plasticine bitter oranges + clay blossom petals
            circle(-134, 86, 18, { fill: '#EC8422', stroke: CLAY_UMBER, lwPx: 2.4 });
            circle(-196, 118, 15, { fill: '#F08E2A', stroke: CLAY_UMBER, lwPx: 2.2 });
            for (const [bx, by] of [[-82, 58], [-168, 66]]) {
              for (let p = 0; p < 5; p++) {
                const a = (p / 5) * TAU;
                circle(bx + Math.cos(a) * 6, by + Math.sin(a) * 6, 4.5, { fill: '#FFFBF0', stroke: CLAY_UMBER, lwPx: 1.2 });
              }
              circle(bx, by, 3.4, { fill: '#E8B642', stroke: null });
            }
            X.restore();
          }, { shadow: false, dropShadow: false });
        });
      }, { blur: meta.dofZones.near, alpha: 0.88 });
    } else if (key === 'souq_day') {
      // Softly defocused hanging sculpted clay silk banners at extreme top corners
      layer(() => {
        withLight(meta.light, () => {
          clayObject(() => {
            X.save();
            X.translate(pxOff, pyOff);
            for (const side of [-1, 1]) {
              const sw = Math.sin(t * 1.8 + (side > 0 ? 1.6 : 0)) * 7;
              const pts = side < 0
                ? [[-24, -18], [92, -18], [64 + sw, 108], [22 + sw * 1.3, 206], [-24, 222]]
                : [[W + 24, -18], [W - 92, -18], [W - 64 + sw, 108], [W - 22 + sw * 1.3, 206], [W + 24, 222]];
              shape(pts, { fill: side < 0 ? '#91303E' : '#245E5B', stroke: CLAY_UMBER, lwPx: 2.6, smooth: 0.25 });
            }
            X.restore();
          }, { shadow: false, dropShadow: false });
        });
      }, { blur: meta.dofZones.near, alpha: 0.72 });
    } else if (key === 'souq_eve') {
      // Two softly defocused pendulum-swaying sculpted clay Ottoman brass lanterns in extreme upper corners!
      layer(() => {
        withLight(meta.light, () => {
          X.save();
          X.translate(pxOff, pyOff);
          for (const [lx, ph] of [[92, 0], [W - 92, 1.9]]) {
            const swing = Math.sin(t * 1.45 + ph) * 0.068;
            X.save();
            X.translate(lx, -8);
            X.rotate(swing);
            drawTungstenGlow(0, 144, 132, t, ph + 3, 0.44);
            clayObject(() => {
              line([[0, 0], [0, 102]], { stroke: '#4A2B36', lwPx: 4.0 });
              shape([[-22, 114], [0, 90], [22, 114]], { fill: '#64413A', stroke: CLAY_UMBER, lwPx: 2.4, smooth: 0.28 });
              shape([[-20, 114], [-14, 168], [14, 168], [20, 114]], { fill: '#F4BE52', stroke: CLAY_UMBER, lwPx: 2.4, smooth: 0.16 });
              line([[0, 114], [0, 168]], { stroke: '#5C3934', lwPx: 2.4 });
              line([[-17, 140], [17, 140]], { stroke: '#5C3934', lwPx: 2.4 });
              shape([[-14, 168], [0, 185], [14, 168]], { fill: '#64413A', stroke: CLAY_UMBER, lwPx: 2.2, smooth: 0.2 });
            }, { x: 0, y: 140, s: 12, pad: [70, 160, 70], shadow: false, dropShadow: false });
            X.restore();
          }
          X.restore();
        });
      }, { blur: meta.dofZones.near * 0.78, alpha: 0.90 });
    } else if (key === 'umayyad_in' || key === 'azm_qaa') {
      // Soft macro-vignetted architectural archway depth framing along extreme left/right edges
      X.save();
      X.translate(pxOff * 0.5, 0);
      const lgL = X.createLinearGradient(-30, 0, 88, 0);
      lgL.addColorStop(0, 'rgba(38, 18, 28, 0.40)'); lgL.addColorStop(1, 'rgba(38, 18, 28, 0)');
      X.fillStyle = lgL; X.fillRect(-40, -30, 128, H + 60);
      const lgR = X.createLinearGradient(W + 30, 0, W - 88, 0);
      lgR.addColorStop(0, 'rgba(38, 18, 28, 0.40)'); lgR.addColorStop(1, 'rgba(38, 18, 28, 0)');
      X.fillStyle = lgR; X.fillRect(W - 88, -30, 128, H + 60);
      X.restore();
    }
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
      noShadow: useClay || fxEnabled('shadows') || !!opts.noShadow,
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
      ...(opts.reflect ? { reflect: typeof opts.reflect === 'number' ? opts.reflect : 0.16, reflectBlur: 2.2 } : {}),
    }));
  }

  function renderStage(items, anchors, lightCfg) {
    items.sort((a, b) => a.y - b.y);
    for (const it of items) {
      if (it.custom) it.custom(lightCfg);
      else anchors[it.id] = drawClayActor(it.id, it.x, it.y, it.s, it.opts, lightCfg);
    }
  }

  // ---------- Sculpted Midground Clay Hero Props ----------
  function drawClaySuitcase(x, y, sc = 1, lightCfg) {
    withLight(lightCfg, () => clayObject(() => {
      X.save();
      X.translate(x, y);
      X.scale(sc, sc);
      shape([[-12, -88], [12, -88], [12, -55], [-12, -55]], { fill: null, stroke: '#5C535A', lwPx: 5.2, smooth: 0.15 });
      line([[-16, -88], [16, -88]], { stroke: '#3E333A', lwPx: 8.0 });
      circle(-16, -3, 6.5, { fill: '#352C32', stroke: CLAY_UMBER, lwPx: 1.8 });
      circle(16, -3, 6.5, { fill: '#352C32', stroke: CLAY_UMBER, lwPx: 1.8 });
      shape(rectPts(-27, -60, 54, 56), { fill: '#EE86AC', stroke: CLAY_UMBER, lwPx: 3.2, smooth: 0.26 });
      line([[-11, -55], [-11, -8]], { stroke: '#FFF0F5', lwPx: 3.6 });
      line([[11, -55], [11, -8]], { stroke: '#FFF0F5', lwPx: 3.6 });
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
      line([[0, 0], [0, -68]], { stroke: '#845331', lwPx: 9.0 });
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

  function drawClaySketchbook(x, y, sc = 1, rot = 0, finished = false, lightCfg) {
    withLight(lightCfg, () => clayObject(() => {
      X.save();
      X.translate(x, y);
      X.rotate(rot);
      X.scale(sc, sc);
      // Thick hand-molded cream plasticine sketchbook slab
      shape(rectPts(-48, -36, 96, 72), { fill: '#FAF2E1', stroke: CLAY_UMBER, lwPx: 3.4, smooth: 0.18 });
      // Rolled metallic-clay spiral rings along spine
      for (let sy = -24; sy <= 24; sy += 12) {
        ellipse(-48, sy, 6.5, 3.6, { fill: '#948692', stroke: CLAY_UMBER, lwPx: 1.6 });
      }
      if (finished) {
        shape(rectPts(-35, -25, 31, 22), { fill: '#BFE0F2', stroke: CLAY_UMBER, lwPx: 1.8, smooth: 0.12 });
        shape(rectPts(3, -25, 34, 22), { fill: '#FCE4A6', stroke: CLAY_UMBER, lwPx: 1.8, smooth: 0.12 });
        shape(rectPts(-35, 2, 72, 23), { fill: '#F6CFE0', stroke: CLAY_UMBER, lwPx: 1.8, smooth: 0.12 });
        circle(-19, -13, 5.8, { fill: '#E2B454', stroke: null });
        circle(14, -14, 4.8, { fill: '#7AC3EB', stroke: null });
        circle(26, -14, 4.8, { fill: '#F482AA', stroke: null });
        for (const [px, col] of [[-24, '#7AC3EB'], [-12, '#F682B0'], [0, '#F2B53E'], [12, '#FFFFFF'], [24, '#E69226']]) {
          circle(px, 13, 4.4, { fill: col, stroke: CLAY_UMBER, lwPx: 1.1 });
        }
      } else {
        line([[-28, 12], [-28, -8], [-12, -20], [4, -8], [4, 12]], { stroke: '#6A4F5A', lwPx: 2.6, smooth: 0.3 });
        circle(22, -8, 10, { fill: null, stroke: '#D68C22', lwPx: 2.6 });
        line([[-24, 18], [30, 18]], { stroke: '#8B7B6B', lwPx: 2.4 });
      }
      X.restore();
    }, {
      x, y, s: 11 * sc,
      pad: [72 * sc + 24, 62 * sc + 24, 62 * sc + 24],
      shadow: false,
    }));
  }

  function drawClayMinecraftBlock(x, y, sc = 26, ang = 0, lightCfg) {
    withLight(lightCfg, () => clayObject(() => {
      dannyBlock(x, y, sc, { ang });
    }, {
      x, y, s: 10,
      pad: [sc * 2.2 + 24, sc * 2.2 + 24, sc * 2.2 + 24],
      shadow: false,
    }));
  }

  function drawClayBitterOrange(x, y, sc = 1, lightCfg) {
    withLight(lightCfg, () => clayObject(() => {
      X.save();
      X.translate(x, y);
      X.scale(sc, sc);
      circle(0, 0, 14.5, { fill: '#EF8720', stroke: CLAY_UMBER, lwPx: 2.6 });
      ellipse(-4.5, -4.5, 4.4, 2.8, { fill: '#FFD584', stroke: null, rot: -0.4 });
      shape([[0, -14], [9, -22], [14, -14], [3, -10]], { fill: '#4E8E40', stroke: CLAY_UMBER, lwPx: 2.0, smooth: 0.32 });
      X.restore();
    }, {
      x, y, s: 9 * sc,
      pad: [28 * sc + 20, 34 * sc + 20, 26 * sc + 20],
      shadow: false,
    }));
  }

  function drawClayBoozaCone(x, y, sc = 1, stretch = 0, lightCfg) {
    withLight(lightCfg, () => clayObject(() => {
      X.save();
      X.translate(x, y);
      X.scale(sc, sc);
      // Chunky waffle clay cone
      shape([[-13, 0], [13, 0], [0, 35]], { fill: '#DDA152', stroke: CLAY_UMBER, lwPx: 2.6, smooth: 0.14 });
      line([[-7, 8], [7, 14]], { stroke: '#A86E28', lwPx: 1.8 });
      line([[7, 8], [-5, 18]], { stroke: '#A86E28', lwPx: 1.8 });
      // Stretchy swirled creamy white mastic plasticine ice cream!
      const h = 19 + stretch * 40;
      shape([[-15, 2], [-16, -10], [-10, -h], [0, -h - 9], [10, -h], [16, -10], [15, 2]],
        { fill: '#FFFBF0', stroke: CLAY_UMBER, lwPx: 2.8, smooth: 0.52 });
      // Pressed bright-green clay Aleppo pistachio nuggets
      for (const [dx, dy] of [[-8, -6], [6, -8], [-2, -15], [7, -18], [-6, -h * 0.65], [4, -h * 0.72], [0, -h * 0.9]]) {
        circle(dx, dy, 3.1, { fill: '#5B9842', stroke: '#345C24', lwPx: 0.9 });
      }
      X.restore();
    }, {
      x, y, s: 10 * sc,
      pad: [36 * sc + 24, (78 + stretch * 44) * sc + 24, 48 * sc + 24],
      shadow: false,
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

  function drawClayPellet(x, y, r, col = CLAY_GOLD) {
    const g = X.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    g.addColorStop(0, mixCol(col, '#FFF9EC', 0.38));
    g.addColorStop(0.55, col);
    g.addColorStop(1, mixCol(col, '#2B1520', 0.34));
    X.fillStyle = g;
    X.beginPath(); X.arc(x, y, r, 0, TAU); X.fill();
  }

  function clayTitleCard(k, title = 'Palm Pals Adventures in Syria', subtitle = 'Claymation Edition · Jenna, Danny & Friends in Damascus') {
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
    const cr = Math.min(rad, bw / 2, bh / 2);
    const halfW = Math.min(16, Math.max(6, (bw - cr * 2 - 4) * 0.4));
    const minTx = x0 + cr + halfW + 2, maxTx = x0 + bw - cr - halfW - 2;
    const tx = minTx <= maxTx ? clamp((ax - bx) / popSc, minTx, maxTx) : x0 + bw * 0.5;
    const ty = (ay - by) / popSc;
    const tailDown = ty > 0;
    const edgeY = tailDown ? y0 + bh : y0;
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

    // Unified drop shadow + sculpted plasticine body & tail gradient fill
    X.save();
    X.shadowColor = 'rgba(34, 18, 26, 0.28)';
    X.shadowBlur = 14;
    X.shadowOffsetX = -3;
    X.shadowOffsetY = 7;
    traceClayBubble();
    const bg = X.createLinearGradient(x0, Math.min(y0, tipY), x0 + bw * 0.25, Math.max(y0 + bh, tipY));
    bg.addColorStop(0, '#FDF7EA');
    bg.addColorStop(0.55, mixCol('#FDF7EA', '#E7D5BC', 0.42));
    bg.addColorStop(1, '#E7D5BC');
    X.fillStyle = bg;
    X.fill();
    X.restore();

    // Unified clipped inner bevel (satin highlight + warm clay underside rim)
    X.save();
    traceClayBubble();
    X.clip();
    X.lineWidth = 5;
    X.lineJoin = 'round';
    X.save();
    X.translate(1.5, 1.5);
    traceClayBubble();
    X.strokeStyle = 'rgba(255, 252, 245, 0.78)';
    X.stroke();
    X.restore();
    X.save();
    X.translate(-2, -2);
    traceClayBubble();
    X.strokeStyle = 'rgba(134, 98, 68, 0.42)';
    X.stroke();
    X.restore();
    X.restore();

    // Unified subtle outer border (flows seamlessly around plaque and tail)
    X.save();
    traceClayBubble();
    X.lineWidth = 2.4;
    X.lineJoin = 'round';
    X.lineCap = 'round';
    X.strokeStyle = 'rgba(138, 102, 74, 0.45)';
    X.stroke();
    X.restore();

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
    const evening = !!opts.evening;
    if (strength > 0) {
      X.save();
      X.globalCompositeOperation = 'screen';
      if (!evening) {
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
      }

      // Tiny warm studio dust motes (or evening golden lantern motes) floating lazily
      for (let i = 0; i < 18; i++) {
        const mx = ((i * 211.7 + t * (7 + (i % 4) * 2.8)) % (W + 80)) - 40;
        const my = ((i * 127.3 + Math.sin(t * 0.8 + i * 1.5) * 24 + t * 3.8) % (H + 60)) - 30;
        const pulse = 0.22 + 0.36 * (0.5 + 0.5 * Math.sin(t * 2.0 + i * 2.3));
        X.fillStyle = evening
          ? `rgba(255, 222, 138, ${(pulse * strength).toFixed(3)})`
          : `rgba(255, 245, 218, ${(pulse * strength).toFixed(3)})`;
        X.beginPath();
        X.arc(mx, my, (evening ? 1.8 : 1.4) + (i % 3) * 0.9, 0, TAU);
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
    clayLocationBanner('Damascus International Airport · مطار دمشق الدولي', 'Touchdown in Syria · Welcome to Damascus', seg(lt, 3.6, 4.4) * (1 - seg(lt, 11.2, 12.0)));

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
        { at: 0.35, amp: 7.5, freq: 34, zoom: 0.013 },
        { at: 12.5, amp: 6.5, freq: 40, zoom: 0.011 },
        { at: 16.2, amp: 6.5, freq: 38, zoom: 0.011 },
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

  // =========================================================================
  // SHOT 3 (33.5–59.5 s): Umayyad Mosque Courtyard — Doves, Gold & 3,000 Years
  // =========================================================================
  function shot03_umayyad_courtyard(t, lt, dur) {
    const cam = computeShotCam(t, lt, dur, { z0: 1.02, z1: 1.09, x0: 22, x1: -26, y0: -6, y1: -18, breath: 3.4, seed: 3 });
    drawClayBackdrop('umayyad_court', IMG.umayyad_court, { ...cam, t });

    const anchors = {};
    const dannySlide = easeOut(seg(lt, 0.4, 3.2));
    const dannyX = lerp(490, 1085, dannySlide);

    const items = [
      // Jenna wearing her graceful modest headscarf at the Umayyad Mosque + clay sketchbook!
      {
        id: 'jenna', x: 325, y: 920, s: 12.6,
        opts: {
          t, giraffe: false, headscarf: true, reflect: 0.16,
          handL: [-2.4, -12.6], handR: [2.2, -13.4],
          eyes: 'sparkle', lookX: 0.5, lookY: -0.25,
        },
      },
      { y: 925, custom: lightCfg => drawClaySketchbook(375, 775, 1.02, -0.10, false, lightCfg) },
      {
        id: 'danny', x: dannyX, y: 922, s: 11.0,
        opts: {
          t, reflect: 0.16,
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
          t, reflect: 0.16, bounce: speaking ? 0.95 : 0.45, sway: 0.28,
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

    renderStage(items, anchors, PLATE_META.umayyad_court.light);
    drawClayStudioFinish(t, { beamStrength: 0.82, fromLeft: false });
    clayLocationBanner('The Umayyad Mosque · الجامع الأموي', 'Built 706–715 CE · Dome of the Treasury & Golden Mosaics', seg(lt, 0.3, 1.0) * (1 - seg(lt, 5.2, 6.0)));

    showBubbles(t, anchors, {
      danny: { dx: 180, dy: -210, maxW: 500 },
      layalina: { dx: 105, dy: -310, maxW: 540 },
      eve: { dx: 65, dy: -280, maxW: 510 },
      zaatar: { dx: -140, dy: -295, maxW: 540 },
      crumble: { dx: -40, dy: -295, maxW: 500 },
    });
  }

  // =========================================================================
  // SHOT 4 (59.5–80.0 s): Inside the Umayyad Mosque Prayer Hall
  // =========================================================================
  function shot04_umayyad_interior(t, lt, dur) {
    const cam = computeShotCam(t, lt, dur, { z0: 1.02, z1: 1.08, x0: -10, x1: 10, y0: 4, y1: -14, breath: 2.6, seed: 4 });
    drawClayBackdrop('umayyad_in', IMG.umayyad_in, { ...cam, t });

    const anchors = {};
    const items = [
      {
        id: 'jenna', x: 345, y: 928, s: 12.8,
        opts: {
          t, giraffe: false, headscarf: true,
          handL: [-2.2, -12.8], handR: [2.4, -14.2],
          eyes: 'sparkle', lookY: -0.35,
        },
      },
      {
        id: 'danny', x: 1575, y: 930, s: 11.2,
        opts: {
          t,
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
          t, bounce: speaking ? 0.65 : 0.25, sway: 0.22,
          sugar: id === 'layalina' ? 0.55 : 0,
          eyes: speaking ? 'happy' : 'open', lookY: -0.3,
          emote: id === 'zelie' && lt > 14.6 ? 'heart' : undefined, emoteK: 1,
        },
      });
    }

    renderStage(items, anchors, PLATE_META.umayyad_in.light);
    drawClayForegroundParallax('umayyad_in', t, cam);
    drawClayStudioFinish(t, { beamStrength: 0.65, fromLeft: false, vignette: 0.28 });
    clayLocationBanner('Inside the Prayer Hall · حرم الجامع الأموي', 'Shrine of Prophet Yahya (John the Baptist)', seg(lt, 0.3, 1.0) * (1 - seg(lt, 4.4, 5.2)));

    showBubbles(t, anchors, {
      jenna: { dx: 215, dy: -185, maxW: 500 },
      layalina: { dx: -80, dy: -268, maxW: 540 },
      kringle: { dx: 40, dy: -268, maxW: 510 },
      zelie: { dx: 70, dy: -268, maxW: 500 },
    });
  }

  // =========================================================================
  // SHOT 5 (80.0–108.0 s): Al-Azm Palace Courtyard — Ablaq, Fountain & Orange!
  // =========================================================================
  function shot05_azm_courtyard(t, lt, dur) {
    const orangeDropT = 22.0;
    const cam = computeShotCam(t, lt, dur, {
      z0: 1.03, z1: 1.09, x0: 18, x1: -26, y0: 0, y1: -12, breath: 3.4, seed: 5,
      impulses: [{ at: orangeDropT + 0.42, amp: 9.5, freq: 44, zoom: 0.014 }],
    });
    drawClayBackdrop('azm_court', IMG.azm_court, { ...cam, t });

    const anchors = {};
    const orangeLanded = lt >= orangeDropT + 0.45;

    // All 10 characters stand on the wide sunlit stone plaza to the right of the turquoise clay fountain (x > 640)!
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
        custom: lightCfg => {
          const a = anchors.danny;
          if (a?.handR) drawClayMinecraftBlock(a.handR[0] + 10, a.handR[1] - 20, 26, wob(t, 1.5) * 0.18, lightCfg);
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
      ['mashi', 1615, 992], // Right underneath the overhanging sculpted clay bitter-orange tree!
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

    // Sculpted clay bitter orange dropping from the naranj tree onto Mashi's roof rack!
    if (lt >= orangeDropT) {
      items.push({
        y: 1005,
        custom: lightCfg => {
          const dropK = easeIn(seg(lt, orangeDropT, orangeDropT + 0.45));
          const bounceH = orangeLanded ? Math.abs(Math.sin((lt - orangeDropT - 0.45) * 10)) * Math.exp(-(lt - orangeDropT - 0.45) * 4.5) * 28 : 0;
          const targetY = 992 - 14.8 * 10.2;
          const oy = lerp(490, targetY, dropK) - bounceH;
          drawClayBitterOrange(1608, oy, 1.45, lightCfg);
        },
      });
    }

    X.save(); X.translate(cam.shakeX, cam.shakeY);
    renderStage(items, anchors, PLATE_META.azm_court.light);
    X.restore();

    drawClayForegroundParallax('azm_court', t, cam);
    drawClayStudioFinish(t, { beamStrength: 0.80, fromLeft: false });

    if (lt >= orangeDropT + 0.42 && lt < orangeDropT + 1.5) {
      clayBurst('PLOP!', 1605, 735, 38, '#D96B1E', lt - (orangeDropT + 0.42), 0.08);
    }

    clayLocationBanner('Al-Azm Palace · قصر العظم', 'Built 1749 · Ablaq Masonry, Fountains & Bitter-Orange Gardens', seg(lt, 0.3, 1.0) * (1 - seg(lt, 4.8, 5.6)));

    showBubbles(t, anchors, {
      danny: { dx: 185, dy: -185, maxW: 520 },
      zaatar: { dx: -175, dy: -268, maxW: 530 },
      layalina: { dx: -145, dy: -268, maxW: 540 },
      zelie: { dx: -95, dy: -268, maxW: 510 },
      mashi: { dx: -210, dy: -275, maxW: 500 },
    });
  }

  // =========================================================================
  // SHOT 6 (108.0–128.5 s): Inside Al-Azm Palace Qa'a Reception Hall
  // =========================================================================
  function shot06_azm_qaa(t, lt, dur) {
    const cam = computeShotCam(t, lt, dur, { z0: 1.04, z1: 1.10, x0: -12, x1: 12, y0: 4, y1: -12, breath: 2.8, seed: 6 });
    drawClayBackdrop('azm_qaa', IMG.azm_qaa, { ...cam, t });

    const anchors = {};
    const items = [
      {
        id: 'jenna', x: 350, y: 925, s: 12.6,
        opts: {
          t, giraffe: false,
          handL: [-2.2, -13.0], handR: [2.6, -14.8 + wob(t, 4) * 0.4],
          eyes: 'sparkle', lookY: -0.35,
        },
      },
      { y: 930, custom: lightCfg => drawClaySketchbook(402, 775, 1.05, -0.08, false, lightCfg) },
      {
        id: 'danny', x: 1570, y: 928, s: 11.2,
        opts: {
          t,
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
          t, bounce: speaking ? 0.85 : 0.38, sway: 0.26,
          jump: speaking ? Math.abs(Math.sin(t * 7)) * 0.75 : 0,
          steam: id === 'zaatar' ? 0.85 : 0,
          sugar: id === 'layalina' ? 0.6 : 0,
          eyes: id === 'kringle' && speaking ? 'happy' : (speaking ? 'sparkle' : 'open'),
          emote: id === 'eve' && lt > 5.5 && lt < 10.5 ? 'spark' : (id === 'kringle' && lt > 10.5 && lt < 14.5 ? 'heart' : undefined),
          emoteK: 1,
        },
      });
    }

    renderStage(items, anchors, PLATE_META.azm_qaa.light);
    drawClayForegroundParallax('azm_qaa', t, cam);
    drawClayStudioFinish(t, { beamStrength: 0.68, fromLeft: false, vignette: 0.26 });
    clayLocationBanner("Al-Azm Palace · Qa'a Reception Hall", 'Hand-Painted Ajami Woodwork & Indoor Marble Fountain', seg(lt, 0.3, 1.0) * (1 - seg(lt, 4.4, 5.2)));

    showBubbles(t, anchors, {
      jenna: { dx: 215, dy: -185, maxW: 520 },
      eve: { dx: 85, dy: -268, maxW: 500 },
      kringle: { dx: 40, dy: -268, maxW: 490 },
      zaatar: { dx: -110, dy: -268, maxW: 530 },
    });
  }

  // =========================================================================
  // SHOT 7 (128.5–161.5 s): Souq al-Hamidiyah — Starry Roof, Spices & Columns!
  // =========================================================================
  function shot07_souq_afternoon(t, lt, dur) {
    const cam = computeShotCam(t, lt, dur, { z0: 1.02, z1: 1.09, x0: -14, x1: 14, y0: 6, y1: -14, breath: 3.2, seed: 7 });
    drawClayBackdrop('souq_day', IMG.souq_day, { ...cam, t });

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

    renderStage(items, anchors, PLATE_META.souq_day.light);
    drawClayForegroundParallax('souq_day', t, cam);
    drawClayStudioFinish(t, { beamStrength: 0.86, fromLeft: false });
    clayLocationBanner('Souq al-Hamidiyah · سوق الحميدية', 'Damascus Silk, Spices & Ancient Roman Temple of Jupiter', seg(lt, 0.3, 1.0) * (1 - seg(lt, 4.8, 5.6)));

    showBubbles(t, anchors, {
      zelie: { dx: 110, dy: -268, maxW: 510 },
      layalina: { dx: -95, dy: -268, maxW: 540 },
      eve: { dx: 60, dy: -268, maxW: 530 },
      zaatar: { dx: -120, dy: -268, maxW: 510 },
      crumble: { dx: 30, dy: -268, maxW: 500 },
      jenna: { dx: 215, dy: -185, maxW: 480 },
    });
  }

  // =========================================================================
  // SHOT 8 (161.5–184.5 s): Bakdash Booza — Stretchy Pistachio Ice Cream!
  // =========================================================================
  function shot08_bakdash_booza(t, lt, dur) {
    const cam = computeShotCam(t, lt, dur, {
      z0: 1.02, z1: 1.08, x0: 14, x1: -14, y0: -4, y1: -16, breath: 3.0, seed: 8,
      impulses: [
        { at: 4.4, amp: 8.5, freq: 44, zoom: 0.014 },
        { at: 4.85, amp: 7.5, freq: 44, zoom: 0.012 },
      ],
    });
    drawClayBackdrop('bakdash', IMG.bakdash, { ...cam, t });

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
        custom: lightCfg => {
          const a = anchors.jenna;
          if (a?.handR) drawClayBoozaCone(a.handR[0] + 6, a.handR[1] - 10, 1.15, 0.25, lightCfg);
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
        custom: lightCfg => {
          const a = anchors.danny;
          if (a?.handR) drawClayBoozaCone(a.handR[0] + 6, a.handR[1] - 8, 1.28, stretchK, lightCfg);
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

    // Mini sculpted clay pistachio booza cones right beside Zelie & Eve!
    items.push({
      y: 1008,
      custom: lightCfg => {
        drawClayBoozaCone(712, 912, 0.92, 0.22, lightCfg);
        drawClayBoozaCone(874, 916, 0.92, 0.18, lightCfg);
      },
    });

    X.save(); X.translate(cam.shakeX, cam.shakeY);
    renderStage(items, anchors, PLATE_META.bakdash.light);
    X.restore();

    drawClayStudioFinish(t, { beamStrength: 0.76, fromLeft: true });

    if (lt >= 4.4 && lt < 5.6) clayBurst('THUMP! THUMP!', 950, 505, 38, TERRACOTTA, lt - 4.4, -0.05);

    clayLocationBanner('Bakdash Ice Cream · بوظة بكداش', 'Hand-Pounded Mastic & Aleppo Pistachio Booza', seg(lt, 0.3, 1.0) * (1 - seg(lt, 4.4, 5.2)));

    showBubbles(t, anchors, {
      layalina: { dx: 155, dy: -272, maxW: 520 },
      danny: { dx: -175, dy: -195, maxW: 490 },
      zelie: { dx: 90, dy: -275, maxW: 480 },
      eve: { dx: 70, dy: -275, maxW: 480 },
      bertie: { dx: -80, dy: -275, maxW: 480 },
    });
  }

  // =========================================================================
  // SHOT 9 (184.5–208.0 s): Evening Lanterns Finale — One Big Family in Syria
  // =========================================================================
  function shot09_evening_finale(t, lt, dur) {
    const cam = computeShotCam(t, lt, dur, { z0: 1.03, z1: 1.09, x0: -12, x1: 12, y0: 4, y1: -14, breath: 3.0, seed: 9 });
    drawClayBackdrop('souq_eve', IMG.souq_eve, { ...cam, t });

    const anchors = {};
    const partyBounce = lt >= 19.2;

    const items = [
      {
        id: 'jenna', x: 375, y: 926, s: 12.8,
        opts: {
          t, giraffe: false,
          jump: partyBounce ? Math.abs(Math.sin(t * 7)) * 0.9 : 0,
          handL: [-2.8, -14.8], handR: [3.2, -16.0],
          eyes: 'happy', restMouth: 'grin',
        },
      },
      {
        y: 932,
        custom: lightCfg => drawClaySketchbook(442, 748, 1.28, -0.05 + wob(t, 1.6) * 0.04, true, lightCfg),
      },
      {
        id: 'danny', x: 1550, y: 928, s: 11.4,
        opts: {
          t,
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
          t,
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

    // Mashi still proudly carries his souvenir clay Damascus bitter orange!
    items.push({
      y: 1004,
      custom: lightCfg => drawClayBitterOrange(1284, 992 - 15.2 * 10.2, 1.32, lightCfg),
    });

    renderStage(items, anchors, PLATE_META.souq_eve.light);
    drawClayForegroundParallax('souq_eve', t, cam);
    drawClayStudioFinish(t, { evening: true, beamStrength: 0.88, vignette: 0.32 });

    showBubbles(t, anchors, {
      eve: { dx: 40, dy: -275, maxW: 540 },
      jenna: { dx: 215, dy: -195, maxW: 500 },
      mashi: { dx: -145, dy: -275, maxW: 500 },
      danny: { dx: -210, dy: -190, maxW: 520 },
      layalina: { dx: 0, dy: -275, maxW: 460 },
    });
  }

  // =========================================================================
  // SHOT 10 (208.0–214.0 s): Closing Clay Plaque, Group Wave & Warm Iris-Out
  // =========================================================================
  function shot10_closing(t, lt, dur) {
    const cam = computeShotCam(t, lt, dur, { z0: 1.08, z1: 1.04, x0: 8, x1: -6, y0: -12, y1: -10, breath: 2.6, seed: 10 });
    drawClayBackdrop('souq_eve', IMG.souq_eve, { ...cam, t });

    const anchors = {};
    const items = [
      {
        id: 'jenna', x: 375, y: 926, s: 12.8,
        opts: {
          t, giraffe: false,
          jump: Math.abs(Math.sin(t * 6.5)) * 0.8,
          handL: [-2.8, -14.8], handR: [3.0, -16.8 + wob(t, 4) * 0.6], handPoseR: 'wave',
          eyes: 'happy', restMouth: 'grin',
        },
      },
      {
        id: 'danny', x: 1550, y: 928, s: 11.4,
        opts: {
          t,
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
          t, bounce: 1, sway: 0.4, jump: wave * 1.1,
          sugar: id === 'layalina' ? 1 : 0,
          steam: id === 'zaatar' ? 0.9 : 0,
          drive: (id === 'mashi' || id === 'bertie') ? 0.9 : 0,
          eyes: 'happy', restMouth: 'grin',
          emote: id === 'layalina' ? 'crescent' : (id === 'eve' ? 'heart' : undefined),
          emoteK: 1,
        },
      });
    });

    items.push({
      y: 1004,
      custom: lightCfg => drawClayBitterOrange(1284, 992 - 15.2 * 10.2, 1.32, lightCfg),
    });

    renderStage(items, anchors, PLATE_META.souq_eve.light);
    drawClayForegroundParallax('souq_eve', t, cam);
    drawClayStudioFinish(t, { evening: true, beamStrength: 0.86, vignette: 0.32 });

    clayTitleCard(seg(lt, 0.2, 0.9), 'Palm Pals Adventures in Syria', 'شكراً دمشق! · The End!');

    if (lt > 4.0) {
      const r = lerp(1280, 0, easeIn(seg(lt, 4.0, 5.85)));
      iris(W * 0.5, H * 0.56, r);
    }
  }

  scene({
    style: 'clay',
    clay: true,
    fx: { lighting: true, shadows: true },
    grain: 0.7,     // Softens to subtle 24fps photographic studio sensor grain via fxEnabled('clay')
    vignette: 0,    // Handled by drawClayStudioFinish macro lens vignette
    transition: { type: 'dissolve', dur: 0.65 },
    duration: 214,
    fps: 24,
    bpm: 108,
    extraBottom: 112,
    drawFooter: drawArabicFooter,
    ready: READY,
    shots: [
      [0, shot01_arrival],
      [12.5, shot02_airport_surprise, { transition: 'cut' }],
      [33.5, shot03_umayyad_courtyard],
      [59.5, shot04_umayyad_interior],
      [80, shot05_azm_courtyard],
      [108, shot06_azm_qaa],
      [128.5, shot07_souq_afternoon],
      [161.5, shot08_bakdash_booza],
      [184.5, shot09_evening_finale],
      [208, shot10_closing, { transition: 'cut' }],
    ],
  });
})();
