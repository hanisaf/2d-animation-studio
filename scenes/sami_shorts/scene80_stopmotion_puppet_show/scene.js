// scenes/sami_shorts/scene80_stopmotion_puppet_show/scene.js
// Hybrid 2.5D Diorama + Articulated Cutout Puppet Stop-Motion Showcase (15s, 24fps timeline stepped on twos at 12fps).
(() => {
  const BASE = 'scenes/sami_shorts/scene80_stopmotion_puppet_show/art';
  const LINES = ASSETS.scene.scene80_stopmotion_puppet_show.dialogue;
  const SM_FPS = 12;

  let ART = null;
  let SAMI = null;
  let JENNA = null;

  const READY = smLoadAssets({
    sceneId: 'scene80_stopmotion_puppet_show',
    baseDir: BASE,
    sets: {
      wide_back: 'sets/wide_back.jpg',
    },
    props: {
      side_table: 'props/side_table.png',
      clay_apple: 'props/clay_apple.png',
      felt_fern: 'props/felt_fern.png',
      felt_books: 'props/felt_books.png',
    },
    puppets: {
      sami_clay: 'puppets/sami_clay',
      jenna_felt: 'puppets/jenna_felt',
    },
  }).then(loaded => {
    ART = loaded;

    SAMI = definePuppet({
      id: 'sami',
      assets: ART.puppets.sami_clay,
      material: 'clay',
      unitHeight: 185,
      partScale: 0.16,
      contactRadius: 34,
      bones: {
        pelvis:    { part: 'pelvis',    parent: null,        attach: [0, -74],   z: 0 },
        leg_l_up:  { part: 'leg_up',    parent: 'pelvis',    attach: [-10, 2],   len: 33, z: -2 },
        leg_l_low: { part: 'leg_low',   parent: 'leg_l_up',  attach: [0, 33],    len: 30, z: -2 },
        foot_l:    { part: 'foot',      parent: 'leg_l_low', attach: [0, 30],    z: -1 },
        leg_r_up:  { part: 'leg_up',    parent: 'pelvis',    attach: [10, 2],    len: 33, z: -1 },
        leg_r_low: { part: 'leg_low',   parent: 'leg_r_up',  attach: [0, 33],    len: 30, z: -1 },
        foot_r:    { part: 'foot',      parent: 'leg_r_low', attach: [0, 30],    z: 0 },
        arm_l_up:  { part: 'arm_up',    parent: 'torso',     attach: [-18, -54], len: 32, z: -3 },
        arm_l_low: { part: 'arm_low',   parent: 'arm_l_up',  attach: [0, 32],    len: 29, z: -3 },
        hand_l:    { part: 'hand_open', parent: 'arm_l_low', attach: [0, 29],    z: -2 },
        torso:     { part: 'torso',     parent: 'pelvis',    attach: [0, -4],    z: 1 },
        head:      { part: 'head',      parent: 'torso',     attach: [0, -64],   z: 2 },
        arm_r_up:  { part: 'arm_up',    parent: 'torso',     attach: [18, -54],  len: 32, z: 3 },
        arm_r_low: { part: 'arm_low',   parent: 'arm_r_up',  attach: [0, 32],    len: 29, z: 3 },
        hand_r:    { part: 'hand_open', parent: 'arm_r_low', attach: [0, 29],    z: 4 },
      },
      ikChains: {
        handL: { upper: 'arm_l_up', lower: 'arm_l_low', pref: [-0.8, 0.5] },
        handR: { upper: 'arm_r_up', lower: 'arm_r_low', pref: [ 0.8, 0.5] },
      },
      face: {
        bone: 'head',
        eyesOffset:  [0, -23.5],
        browsOffset: [0, -32.5],
        mouthOffset: [0, -8.5],
        mouths: {
          closed: 'mouth_closed',
          smile:  'mouth_smile',
          open:   'mouth_open',
          o:      'mouth_o',
          wide:   'mouth_wide',
        },
        eyes: {
          open:   'eyes_open',
          half:   'eyes_half',
          closed: 'eyes_closed',
        },
        brows: {
          normal: 'brows_normal',
          up:     'brows_up',
        },
      },
    });

    JENNA = definePuppet({
      id: 'jenna',
      assets: ART.puppets.jenna_felt,
      material: 'felt',
      unitHeight: 155,
      partScale: 0.153,
      contactRadius: 29,
      bones: {
        pelvis:    { part: 'pelvis',    parent: null,        attach: [0, -64],   z: 0 },
        leg_l_up:  { part: 'leg_up',    parent: 'pelvis',    attach: [-8, 2],    len: 28, z: -2 },
        leg_l_low: { part: 'leg_low',   parent: 'leg_l_up',  attach: [0, 28],    len: 26, z: -2 },
        foot_l:    { part: 'foot',      parent: 'leg_l_low', attach: [0, 26],    z: -1 },
        leg_r_up:  { part: 'leg_up',    parent: 'pelvis',    attach: [8, 2],     len: 28, z: -1 },
        leg_r_low: { part: 'leg_low',   parent: 'leg_r_up',  attach: [0, 28],    len: 26, z: -1 },
        foot_r:    { part: 'foot',      parent: 'leg_r_low', attach: [0, 26],    z: 0 },
        arm_l_up:  { part: 'arm_up',    parent: 'torso',     attach: [-14, -37], len: 27, z: -3 },
        arm_l_low: { part: 'arm_low',   parent: 'arm_l_up',  attach: [0, 27],    len: 24, z: -3 },
        hand_l:    { part: 'hand_open', parent: 'arm_l_low', attach: [0, 24],    z: -2 },
        torso:     { part: 'torso',     parent: 'pelvis',    attach: [0, -2],    z: 1 },
        head:      { part: 'head',      parent: 'torso',     attach: [0, -42],   z: 2 },
        arm_r_up:  { part: 'arm_up',    parent: 'torso',     attach: [14, -37],  len: 27, z: 3 },
        arm_r_low: { part: 'arm_low',   parent: 'arm_r_up',  attach: [0, 27],    len: 24, z: 3 },
        hand_r:    { part: 'hand_open', parent: 'arm_r_low', attach: [0, 24],    z: 4 },
      },
      ikChains: {
        handL: { upper: 'arm_l_up', lower: 'arm_l_low', pref: [-0.8, 0.5] },
        handR: { upper: 'arm_r_up', lower: 'arm_r_low', pref: [ 0.8, 0.5] },
      },
      face: {
        bone: 'head',
        eyesOffset:  [0, -21.0],
        browsOffset: [0, -29.2],
        mouthOffset: [0, -7.2],
        mouths: {
          closed: 'mouth_closed',
          smile:  'mouth_smile',
          open:   'mouth_open',
          o:      'mouth_o',
          wide:   'mouth_wide',
        },
        eyes: {
          open:   'eyes_open',
          half:   'eyes_half',
          closed: 'eyes_closed',
        },
        brows: {
          normal: 'brows_normal',
          up:     'brows_up',
        },
      },
    });
  });

  // Render active dialogue bubble anchored cleanly above the puppet's crown at any lens focal length
  function emitBubbles(t, anchorsBySpeaker) {
    for (const l of LINES) {
      const a = anchorsBySpeaker[l.speaker];
      if (!a) continue;
      const crownGap = Math.max(95, (a.mouth[1] - a.top[1]) + 95);
      callout(l.text, a.mouth[0], a.mouth[1], t - l.at, {
        speaker: l.speaker,
        cps: l.cps ?? 19,
        hold: l.hold ?? 1.0,
        size: 45,
        maxW: 650,
        dx: l.speaker === 'sami' ? -135 : 135,
        dy: -crownGap,
        fill: '#FFF8EC',
        accent: l.speaker === 'sami' ? '#B94A3C' : '#C24B82',
      });
    }
  }

  // Warm sunlit dust motes drifting lazily through the left miniature window beam
  function drawWindowDust(t, alpha = 1) {
    const clk = smClock(t, { fps: SM_FPS });
    X.save();
    // Diagonal warm key-light shaft from upper-left miniature window
    const beam = X.createLinearGradient(120, 40, 1180, 920);
    beam.addColorStop(0, `rgba(255,232,182,${(0.16 * alpha).toFixed(3)})`);
    beam.addColorStop(0.55, `rgba(255,224,168,${(0.06 * alpha).toFixed(3)})`);
    beam.addColorStop(1, 'rgba(255,224,168,0)');
    X.globalCompositeOperation = 'screen';
    X.fillStyle = beam;
    X.beginPath();
    X.moveTo(0, 0); X.lineTo(740, 0); X.lineTo(1480, H); X.lineTo(140, H);
    X.closePath();
    X.fill();

    for (let i = 0; i < 16; i++) {
      const bx = (hash(i * 7.3 + 1) * 1150 + clk.t * (14 + (i % 5) * 3)) % 1320 + 80;
      const by = (hash(i * 13.1 + 4) * 760 + Math.sin(clk.t * 1.1 + i) * 18) % 860 + 80;
      const r = 1.6 + hash(i * 3.9) * 2.4;
      X.fillStyle = `rgba(255,244,214,${((0.20 + 0.18 * hash(i * 9.1)) * alpha).toFixed(3)})`;
      X.beginPath();
      X.arc(bx, by, r, 0, TAU);
      X.fill();
    }
    X.restore();
  }

  const PS = 0.76; // World-units per puppet-unit so Sami (~141 tall) & Jenna (~118 tall) match the miniature room scale

  // ==================== SHOT 1 (0.0s – 5.2s): Wide Miniature Diorama Establish ====================
  function shotWideEstablish(t, lt) {
    const clk = smClock(t, { fps: SM_FPS });
    // Stepped miniature motion-control dolly in
    const camZ = lerp(18, 65, ease(lt / 5.2));
    const camX = lerp(-10, 4, ease(lt / 5.2));
    const P = persp({ x: camX, y: 115, z: camZ, f: 1060, hy: 560 });

    const walkU = seg(clk.t, 0.15, 1.85);
    const samiX = lerp(-148, -78, easeOut(walkU));
    const walkPhase = walkU < 0.99 ? Math.sin(clk.t * 5.2 * TAU * 0.5) : 0;
    const waveAng = -2.15 + Math.sin(clk.t * 2.4 * TAU) * 0.24;

    const jennaHop = lt > 1.55 && lt < 2.55 ? Math.max(0, Math.sin((clk.t - 1.55) * Math.PI * 2.0)) * 16 : 0;
    const jennaWave = -2.15 + Math.sin(clk.t * 2.8 * TAU + 0.8) * 0.28;

    const anchors = {};

    withLight(SM_LIGHTS.tabletopWarm, () => {
      drawDiorama(P, {
        focusZ: 430,
        dofPerUnit: 0.011,
        planes: [
          { id: 'back',  img: ART.sets.wide_back,   z: 740, cover: true, overscan: 1.12, blur: 1.6 },
          { id: 'table', img: ART.props.side_table, z: 452, x: 0,    y: 0,   h: 62, shadow: true, blur: 0 },
          { id: 'apple', img: ART.props.clay_apple, z: 449, x: 0,    y: 59,  h: 25, shadow: false, blur: 0 },
          { id: 'fern',  img: ART.props.felt_fern,  z: 225, x: -168, y: -16, h: 105, blur: 5.5 },
          { id: 'books', img: ART.props.felt_books, z: 235, x: 170,  y: -14, h: 74,  blur: 5.0 },
        ],
        actors: [
          {
            pos: [samiX, 0, 425],
            draw: () => P.billboard(samiX, 0, 425, () => {
              anchors.sami = drawPuppet(SAMI, 0, 0, PS, {
                t, fps: SM_FPS, faceDir: 1, speaker: 'sami',
                jump: Math.abs(walkPhase) * 6,
                tilt: walkPhase * 0.03,
                parts: { hand_r: 'hand_open' },
                expr: { brows: 'up' },
                rot: {
                  torso: 0.03 + Math.sin(clk.t * 1.6 * TAU) * 0.02,
                  head: -0.04 + Math.sin(clk.t * 1.3 * TAU) * 0.03,
                  leg_l_up: walkPhase * 0.36,
                  leg_l_low: Math.max(0, -walkPhase) * 0.32,
                  leg_r_up: -walkPhase * 0.36,
                  leg_r_low: Math.max(0, walkPhase) * 0.32,
                  arm_l_up: 0.25 - walkPhase * 0.25,
                  arm_l_low: -0.35,
                  arm_r_up: waveAng,
                  arm_r_low: -0.45 + Math.sin(clk.t * 2.4 * TAU) * 0.18,
                },
              });
            }),
          },
          {
            pos: [82, 0, 430],
            draw: () => P.billboard(82, 0, 430, () => {
              anchors.jenna = drawPuppet(JENNA, 0, 0, PS, {
                t, fps: SM_FPS, faceDir: -1, speaker: 'jenna',
                jump: jennaHop,
                parts: { hand_r: 'hand_wave' },
                expr: { restMouth: 'smile', brows: lt > 1.5 ? 'up' : 'normal' },
                rot: {
                  torso: 0.04,
                  head: 0.05 + Math.sin(clk.t * 1.8 * TAU) * 0.04,
                  arm_l_up: 0.28,
                  arm_l_low: -0.38,
                  arm_r_up: lt > 1.3 ? jennaWave : -0.35,
                  arm_r_low: lt > 1.3 ? -0.42 : -0.50,
                  leg_l_up: jennaHop > 1 ? -0.22 : 0.04,
                  leg_r_up: jennaHop > 1 ? 0.20 : -0.04,
                },
              });
            }),
          },
        ],
      });
    });

    drawWindowDust(t, 0.95);
    smCameraFinish(t, { fps: SM_FPS, material: 'clay', flicker: 0.015, grain: 0.26, vignette: 0.42, tiltShift: 0.22 });
    emitBubbles(t, anchors);
  }

  // ==================== SHOT 2 (5.2s – 10.4s): Medium Tabletop Prop Pickup (`ik2`) ====================
  function shotMediumPickup(t, lt) {
    const clk = smClock(t, { fps: SM_FPS });
    const camZ = lerp(155, 180, ease(lt / 5.2));
    const P = persp({ x: 2, y: 105, z: camZ, f: 1180, hy: 530 });

    // Sami reaches with 2-bone IK to pick up the clay apple off the miniature balsa table at t = 8.05s
    const reachIn = ease(seg(clk.t, 7.35, 8.05));
    const liftUp = ease(seg(clk.t, 8.05, 8.75));
    const pickedUp = clk.t >= 8.05;

    const anchors = {};

    withLight(SM_LIGHTS.tabletopWarm, () => {
      drawDiorama(P, {
        focusZ: 428,
        dofPerUnit: 0.015,
        planes: [
          { id: 'back',  img: ART.sets.wide_back,   z: 740, cover: true, overscan: 1.14, blur: 4.5 },
          { id: 'table', img: ART.props.side_table, z: 445, x: 0, y: 0,  h: 62, shadow: true, blur: 0 },
          ...(pickedUp ? [] : [
            { id: 'apple', img: ART.props.clay_apple, z: 442, x: 0, y: 59, h: 25, shadow: false, blur: 0 },
          ]),
          { id: 'fern',  img: ART.props.felt_fern,  z: 245, x: -138, y: -22, h: 98, blur: 6.5 },
        ],
        actors: [
          {
            pos: [-54, 0, 426],
            draw: () => P.billboard(-54, 0, 426, () => {
              // Target in puppet-local units (Sami at x = -54, table apple at x = 0, y = 59 => dx = 54/0.76 = 71, dy = -59/0.76 = -78)
              const restHand = [34, -98];
              const tableApple = [64, -84];
              const heldHigh = [48, -132];
              const targetX = lerp(lerp(restHand[0], tableApple[0], reachIn), heldHigh[0], liftUp);
              const targetY = lerp(lerp(restHand[1], tableApple[1], reachIn), heldHigh[1], liftUp);

              anchors.sami = drawPuppet(SAMI, 0, 0, PS, {
                t, fps: SM_FPS, faceDir: 1, speaker: 'sami',
                ikSpace: 'local',
                ik: reachIn > 0.02 ? { handR: [targetX, targetY] } : null,
                parts: { hand_l: 'hand_point', hand_r: 'hand_open' },
                expr: { restMouth: 'smile', brows: pickedUp ? 'up' : 'normal' },
                rot: {
                  torso: lerp(0.02, 0.11, reachIn * (1 - liftUp * 0.7)),
                  head: lerp(0.04, -0.06, liftUp),
                  arm_l_up: -0.55 + Math.sin(clk.t * 1.5 * TAU) * 0.08,
                  arm_l_low: -0.75,
                  arm_r_up: -0.50,
                  arm_r_low: -0.65,
                },
              });
              if (pickedUp) {
                drawSmProp(ART.props.clay_apple, (targetX + 5) * PS, (targetY - 2) * PS, PS, {
                  t, fps: SM_FPS, partScale: 0.115, shadow: false, moving: true, seed: 'held_apple',
                });
              }
            }),
          },
          {
            pos: [62, 0, 428],
            draw: () => P.billboard(62, 0, 428, () => {
              anchors.jenna = drawPuppet(JENNA, 0, 0, PS, {
                t, fps: SM_FPS, faceDir: -1, speaker: 'jenna',
                parts: { hand_r: 'hand_wave' },
                expr: { restMouth: pickedUp ? 'o' : 'smile', brows: 'up' },
                rot: {
                  torso: 0.05 + Math.sin(clk.t * 2.0 * TAU) * 0.03,
                  head: 0.06 + Math.sin(clk.t * 1.7 * TAU) * 0.04,
                  arm_r_up: -1.55 + Math.sin(clk.t * 2.6 * TAU) * 0.22,
                  arm_r_low: -0.60,
                  arm_l_up: 0.32,
                  arm_l_low: -0.45,
                },
              });
            }),
          },
        ],
      });
    });

    if (t >= 8.05 && t <= 9.05) {
      sfx('PLOP!', 975, 430, 52, '#F7D57A', t - 8.05, { life: 0.95 });
    }

    drawWindowDust(t, 0.85);
    smCameraFinish(t, { fps: SM_FPS, material: 'clay', flicker: 0.016, grain: 0.28, vignette: 0.45, tiltShift: 0.18 });
    emitBubbles(t, anchors);
  }

  // ==================== SHOT 3 (10.4s – 15.0s): Macro Close-Up (85mm Creamy Bokeh + Replacement Faces) ====================
  function shotMacroCloseup(t, lt) {
    const clk = smClock(t, { fps: SM_FPS });
    const camZ = lerp(244, 260, ease(lt / 4.6));
    const P = persp({ x: 2, y: 102, z: camZ, f: 1280, hy: 625 });

    const anchors = {};

    withLight(SM_LIGHTS.tabletopWarm, () => {
      drawDiorama(P, {
        focusZ: 420,
        dofPerUnit: 0.022,
        planes: [
          { id: 'back',  img: ART.sets.wide_back,   z: 740, cover: true, overscan: 1.18, blur: 7.5 },
          { id: 'fern',  img: ART.props.felt_fern,  z: 295, x: -98, y: 14, h: 80, blur: 8.0, alpha: 0.85 },
          { id: 'books', img: ART.props.felt_books, z: 300, x: 104, y: 12, h: 56, blur: 7.5, alpha: 0.85 },
        ],
        actors: [
          {
            pos: [-46, 0, 420],
            draw: () => P.billboard(-46, 0, 420, () => {
              anchors.sami = drawPuppet(SAMI, 0, 0, PS, {
                t, fps: SM_FPS, faceDir: 1, speaker: 'sami',
                ikSpace: 'local',
                ik: { handR: [42, -124] },
                parts: { hand_l: 'hand_open', hand_r: 'hand_open' },
                expr: { restMouth: 'smile', brows: 'up' },
                rot: {
                  torso: 0.03,
                  head: -0.05 + Math.sin(clk.t * 1.4 * TAU) * 0.03,
                  arm_l_up: 0.36 + Math.sin(clk.t * 1.4 * TAU) * 0.05,
                  arm_l_low: -0.52,
                },
              });
              // Held clay apple right in macro focus!
              drawSmProp(ART.props.clay_apple, 45 * PS, -126 * PS, PS, {
                t, fps: SM_FPS, partScale: 0.115, shadow: false, moving: true, seed: 'closeup_apple',
              });
            }),
          },
          {
            pos: [48, 0, 422],
            draw: () => P.billboard(48, 0, 422, () => {
              const excited = t >= 13.0;
              anchors.jenna = drawPuppet(JENNA, 0, 0, PS, {
                t, fps: SM_FPS, faceDir: -1, speaker: 'jenna',
                jump: excited ? Math.max(0, Math.sin((clk.t - 13.0) * Math.PI * 2.2)) * 8 : 0,
                parts: { hand_r: 'hand_wave', hand_l: 'hand_wave' },
                expr: { restMouth: excited ? 'wide' : 'smile', brows: 'up' },
                rot: {
                  torso: -0.03,
                  head: 0.06 + Math.sin(clk.t * 1.9 * TAU) * 0.04,
                  arm_r_up: excited ? -2.15 + Math.sin(clk.t * 3.2 * TAU) * 0.22 : -1.35,
                  arm_r_low: -0.50,
                  arm_l_up: excited ? 2.05 - Math.sin(clk.t * 3.2 * TAU) * 0.20 : 0.35,
                  arm_l_low: excited ? 0.45 : -0.45,
                },
              });
            }),
          },
        ],
      });
    });

    drawWindowDust(t, 0.75);
    smCameraFinish(t, { fps: SM_FPS, material: 'clay', flicker: 0.015, grain: 0.30, vignette: 0.48, tiltShift: 0.25 });
    emitBubbles(t, anchors);

    // Final mechanical Bolex camera shutter wink at 14.55s
    if (t >= 14.55) {
      const u = seg(t, 14.55, 15.0);
      const r = lerp(W * 0.68, 0, easeIn(u));
      iris(W * 0.5, H * 0.48, Math.max(0, r), '#1A0F16');
    }
  }

  scene({
    duration: 15.0,
    fps: 24,
    bpm: 104,
    grain: 0.35,
    vignette: 0.35,
    ready: READY,
    shots: [
      [0.0,  shotWideEstablish],
      [5.2,  shotMediumPickup],
      [10.4, shotMacroCloseup],
    ],
  });
})();
