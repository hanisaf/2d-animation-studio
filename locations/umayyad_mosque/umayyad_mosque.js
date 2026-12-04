// locations/umayyad_mosque/umayyad_mosque.js: The Umayyad Mosque (Great Mosque of Damascus), Syria.
//
// A 3D one-point perspective set (engine/persp.js) with both the open-air marble courtyard (sahn) and the
// Prayer Hall interior (haram).
//
// Courtyard (default, o.interior falsy):
//   Looking forward (dir: 1, toward +Z): gleaming marble courtyard floor with soft reflections, the iconic
//   Dome of the Treasury (Qubbat al-Khazna) on eight Corinthian columns with gold-and-emerald mosaics on the
//   right, the Ablution Fountain pavilion with ablaq arches on the left, flanking stone riwaqs, and ahead the
//   grand Prayer Hall facade with its mosaic gabled transept, the Dome of the Eagle (Qubbat al-Nasr), and the
//   Minaret of Jesus (Madhanat Isa).
//   Looking back (dir: -1, toward -Z): the two-story North Riwaq with white marble-clad piers and the tall
//   Minaret of the Bride (Madhanat al-Arus) with its projecting wooden eaves balcony.
//
// Interior (o.interior: true):
//   The Prayer Hall (Haram): patterned red-and-gold prayer carpets, two-tiered Corinthian colonnades, dark
//   coffered wooden ceiling, hanging brass-and-crystal chandeliers with warm glow, and the ornate marble-and-gold
//   Shrine of John the Baptist (Prophet Yahya).
//
//   umayyadMosque.back(P, t, o)    sky/ceiling, backdrops, floor, walls and pieces farther than o.splitZ.
//   umayyadMosque.front(P, t, o)   pieces nearer than o.splitZ (stops at o.toZ if given). Call after characters.
// o: { splitZ, toZ, interior: false, birds: 0..1 (courtyard doves, default 1) }.

const umayyadMosque = (() => {
  const COURT_X = 960, COURT_Z0 = -850, COURT_Z1 = 1550;
  const TREASURY = { x: 280, z: 540, r: 95, colH: 155, bodyH: 135, domeH: 72 };
  const FOUNTAIN = { x: -310, z: 960, r: 78, h: 120 };
  const SHRINE = { x: 0, z: 680, w: 190, d: 250, h: 175 };
  const INT_X = 760, INT_Z0 = -400, INT_Z1 = 1550, INT_H = 520;

  const C = {
    // Sky & atmosphere
    sky: '#2D8EC4', skyMid: '#68B9DF', skyLo: '#D6EEF8', cloud: 'rgba(255,255,255,.92)',
    // Courtyard marble & reflections
    marble: '#EAE6DF', marbleLt: '#F6F4EE', marbleDk: '#CFC8BC', marbleBl: '#C5D8E2', joint: '#B9B2A6',
    // Damascene limestone & sandstone
    stone: '#DFC9A8', stoneLt: '#EFE0C6', stoneDk: '#BFA582', stoneSh: '#9E8566',
    pier: '#EFECE6', pierSh: '#D6D0C5', ablaqDk: '#3B3938', ablaqLt: '#F2EFE9',
    // Roofs & domes (lead-grey)
    lead: '#6F7B82', leadLt: '#93A0A8', leadDk: '#4B555B',
    // Umayyad mosaics (gold, ochre, emerald green)
    gold: '#D8A43C', goldLt: '#F2CA6B', goldDk: '#9C6D1E',
    mosaicGrn: '#2C5C48', mosaicGrnLt: '#468265', mosaicBg: '#B8842E',
    // Wood & bronze
    wood: '#4A2F20', woodLt: '#6B4631', woodDk: '#2E1C12',
    bronze: '#A87D36', bronzeLt: '#D9B15E',
    // Interior
    carpet: '#8E282A', carpetDk: '#681B1D', carpetGold: '#D6AE5A', carpetIvory: '#E8DAC0',
    intWall: '#D9CCB5', intWallSh: '#B8A98F', ceiling: '#2A1F18', ceilingBeam: '#3E2E23',
    glow: '#FFE6A3', water: '#6CB8D4',
    line: '#5C493A',
  };

  const S = (pts, o) => shape(pts, { stroke: C.line, lwPx: 1.15, ...o });
  const px = (P, w) => clamp(w * P.cam.f / 1000, .6, 4.2);

  function box(P, x0, x1, y0, y1, z0, z1, col, o = {}) {
    const c = typeof col === 'string' ? { top: mixCol(col, '#ffffff', .18), nz: col, pz: col, side: mixCol(col, '#000000', .1) } : col;
    const cam = P.cam, lw = o.lwPx ?? px(P, 1.1);
    const face = (pts, fill) => { const q = P.poly(pts); if (q) S(q, { fill, lwPx: lw }); };
    if (cam.z < z0) face([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], c.nz);
    if (cam.z > z1) face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], c.pz);
    if (cam.x < x0) face([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], c.side);
    if (cam.x > x1) face([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], c.side);
    if (cam.y > y1) face([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], c.top);
    if (cam.y < y0) face([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], c.bottom ?? c.side);
  }

  function sprite(P, x, y, z, fn) {
    if (!P.visible(z)) return;
    const [sx, sy, k] = P.p(x, y, z);
    X.save(); X.translate(sx, sy); X.scale(k, k); fn(k); X.restore();
  }

  function shadow(P, x, z, r, a = .16) {
    const q = P.floorCircle(x, z, r, .3, 20);
    if (q) shape(q, { fill: `rgba(70,58,45,${a})`, stroke: null });
  }

  const cloud = (x, y, s) => {
    shape(ellPts(x, y, 270 * s, 68 * s, 18), { fill: C.cloud, stroke: null, smooth: true });
    shape(ellPts(x + 145 * s, y - 34 * s, 180 * s, 64 * s, 18), { fill: C.cloud, stroke: null, smooth: true });
    shape(ellPts(x - 130 * s, y - 18 * s, 150 * s, 50 * s, 16), { fill: C.cloud, stroke: null, smooth: true });
  };

  // Semicircular arch path helper in 2D plane coordinates (y goes up = negative in plane space)
  function archRect(x, yBase, w, h, fill, stroke = C.line, lw = 1.1) {
    const r = w / 2, ySpring = yBase - (h - r);
    const pts = [[x, yBase], [x, ySpring]];
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI + i * Math.PI / 10;
      pts.push([x + r + Math.cos(a) * r, ySpring + Math.sin(a) * r]);
    }
    pts.push([x + w, yBase]);
    shape(pts, { fill, stroke, lwPx: lw });
  }

  function finial(x, y, s = 1) {
    line([[x, y], [x, y - 34 * s]], { stroke: C.bronze, lwPx: 2.2 * s });
    circle(x, y - 14 * s, 4.5 * s, { fill: C.bronzeLt, stroke: C.line, lwPx: .8 });
    circle(x, y - 24 * s, 3.2 * s, { fill: C.bronzeLt, stroke: C.line, lwPx: .8 });
    // Crescent
    X.save(); X.strokeStyle = C.bronzeLt; X.lineWidth = 2.4 * s;
    X.beginPath(); X.arc(x, y - 38 * s, 8 * s, .25 * Math.PI, 1.75 * Math.PI); X.stroke();
    X.restore();
  }

  function dome2D(cx, yBase, rx, ry, fill = C.lead) {
    const pts = [];
    for (let i = 0; i <= 16; i++) {
      const a = Math.PI + i * Math.PI / 16;
      pts.push([cx + Math.cos(a) * rx, yBase + Math.sin(a) * ry]);
    }
    shape(pts, {
      fill: linGrad(cx - rx, yBase - ry, cx + rx, yBase, [[0, C.leadLt], [.45, fill], [1, C.leadDk]]),
      stroke: C.line, lwPx: 1.4,
    });
    // Subtle lead ribs
    for (const f of [-.55, -.2, .2, .55]) {
      line([[cx + rx * f * .9, yBase], [cx + rx * f * .35, yBase - ry * .86], [cx, yBase - ry]], { stroke: rgba(C.leadDk, .45), lwPx: 1 });
    }
  }

  // ==================== COURTYARD (SAHN) ====================

  function sky(P, t) {
    const hy = P.cam.hy;
    X.fillStyle = linGrad(0, Math.min(0, hy - 860), 0, hy, [[0, C.sky], [.55, C.skyMid], [1, C.skyLo]]);
    X.fillRect(0, 0, W, H);
  }

  function doves(P, t, o) {
    const n = Math.round(7 * (o.birds ?? 1));
    if (!n) return;
    P.plane(P.dir > 0 ? COURT_Z1 - 150 : COURT_Z0 + 150, () => {
      for (let i = 0; i < n; i++) {
        const bx = ((i * 390 + t * (75 + (i % 3) * 18)) % 2800) - 1400;
        const by = -680 - (i % 4) * 110 + Math.sin(t * 2.2 + i * 1.7) * 28;
        const flap = Math.sin(t * 9 + i * 2.1) * 12;
        line([[bx - 22, by + flap], [bx, by], [bx + 22, by + flap]], { stroke: '#F7F5F0', lwPx: 2.2 });
      }
    });
  }

  function courtyardFloor(P) {
    const q = P.poly([[-COURT_X, 0, COURT_Z0], [COURT_X, 0, COURT_Z0], [COURT_X, 0, COURT_Z1], [-COURT_X, 0, COURT_Z1]]);
    if (!q) return;
    // Polished marble with sky-blue sheen
    const hy = P.cam.hy;
    S(q, {
      fill: linGrad(0, hy, 0, H, [[0, C.marbleBl], [.32, C.marbleLt], [.7, C.marble], [1, C.marbleDk]]),
      stroke: null,
    });
    // Soft vertical reflections on the polished marble
    const refl = P.poly([[-760, 0, COURT_Z1 - 620], [760, 0, COURT_Z1 - 620], [760, 0, COURT_Z1], [-760, 0, COURT_Z1]]);
    if (refl) shape(refl, { fill: rgba(C.stoneDk, .14), stroke: null });
    const reflN = P.poly([[-760, 0, COURT_Z0], [760, 0, COURT_Z0], [760, 0, COURT_Z0 + 520], [-760, 0, COURT_Z0 + 520]]);
    if (reflN) shape(reflN, { fill: rgba(C.pierSh, .18), stroke: null });

    // Marble paving grid
    for (let x = -COURT_X; x <= COURT_X; x += 160) {
      const l = P.poly([[x, 0, COURT_Z0], [x, 0, COURT_Z1]]);
      if (l) line(l, { stroke: rgba(C.joint, .42), lwPx: px(P, .9) });
    }
    for (let z = COURT_Z0; z <= COURT_Z1; z += 160) {
      const l = P.poly([[-COURT_X, 0, z], [COURT_X, 0, z]]);
      if (l) line(l, { stroke: rgba(C.joint, .42), lwPx: px(P, .9) });
    }
  }

  // South Prayer Hall Facade (Z = COURT_Z1, visible when dir > 0)
  function southFacade(P, t) {
    if (P.dir < 0) return;
    P.plane(COURT_Z1, () => {
      // Drifting clouds behind the mosque
      [[-1100, -1080, 1.05], [220, -1180, .95], [1150, -1040, .85], [-420, -1240, .75]].forEach(([x, y, s], i) =>
        cloud(x + 45 * Math.sin(t * .05 + i), y, s));

      // Minaret of Jesus (Madhanat Isa) rising behind the left (eastern) wing
      X.save(); X.translate(-680, -430);
      shape(rectPts(-46, -240, 92, 240), { fill: C.stone, stroke: C.line, lwPx: 1.3 });
      archRect(-18, -120, 36, 56, C.woodDk, C.line, 1);
      shape(rectPts(-54, -256, 108, 16), { fill: C.stoneLt, stroke: C.line, lwPx: 1.1 });
      shape(rectPts(-34, -390, 68, 134), { fill: C.stoneLt, stroke: C.line, lwPx: 1.2 });
      shape(rectPts(-42, -404, 84, 14), { fill: C.stone, stroke: C.line, lwPx: 1.1 });
      shape(rectPts(-22, -485, 44, 81), { fill: C.stoneLt, stroke: C.line, lwPx: 1.1 });
      shape([[-24, -485], [0, -595], [24, -485]], { fill: C.lead, stroke: C.line, lwPx: 1.2 });
      finial(0, -595, .75);
      X.restore();

      // Dome of the Eagle (Qubbat al-Nasr) behind the central transept
      X.save(); X.translate(0, -540);
      shape(rectPts(-195, -155, 390, 155), { fill: C.stoneLt, stroke: C.line, lwPx: 1.4 });
      for (const wx of [-125, -45, 35, 115]) archRect(wx - 18, -32, 36, 78, C.woodDk, C.line, 1);
      shape(rectPts(-205, -172, 410, 17), { fill: C.stone, stroke: C.line, lwPx: 1.2 });
      dome2D(0, -172, 185, 165, C.lead);
      finial(0, -337, 1.05);
      X.restore();

      // Flanking pitched lead roofs (left & right wings)
      shape([[-1350, -365], [-260, -365], [-260, -485], [-1350, -485]], {
        fill: linGrad(0, -485, 0, -365, [[0, C.leadLt], [1, C.lead]]), stroke: C.line, lwPx: 1.3,
      });
      shape([[260, -365], [1350, -365], [1350, -485], [260, -485]], {
        fill: linGrad(0, -485, 0, -365, [[0, C.leadLt], [1, C.lead]]), stroke: C.line, lwPx: 1.3,
      });

      // Flanking stone walls & two-tier arcades
      const drawWing = (x0, x1) => {
        shape(rectPts(x0, -365, x1 - x0, 365), { fill: C.stone, stroke: C.line, lwPx: 1.3 });
        // Upper cornice band
        shape(rectPts(x0, -365, x1 - x0, 22), { fill: C.stoneLt, stroke: C.line, lwPx: 1 });
        // Lower tall arches with dark wooden doors + marble piers
        const bayW = 135;
        for (let x = x0 + 18; x + bayW - 14 <= x1; x += bayW) {
          // Pier
          shape(rectPts(x - 16, -195, 28, 195), { fill: C.pier, stroke: C.line, lwPx: 1 });
          // Arch opening & dark cedar door
          archRect(x + 12, 0, bayW - 28, 228, C.wood, C.line, 1.2);
          // Door panels
          line([[x + 12 + (bayW - 28) / 2, 0], [x + 12 + (bayW - 28) / 2, -165]], { stroke: C.woodDk, lwPx: 1.3 });
          // Upper paired clerestory arched windows
          archRect(x + 16, -248, 42, 74, C.woodDk, C.line, 1);
          archRect(x + 68, -248, 42, 74, C.woodDk, C.line, 1);
        }
      };
      drawWing(-1340, -260);
      drawWing(260, 1340);

      // Central Gabled Transept (Mosaic Facade)
      shape(rectPts(-260, -460, 520, 460), { fill: C.stoneLt, stroke: C.line, lwPx: 1.5 });
      // Gable pediment with gold & emerald Umayyad mosaics
      shape([[-280, -460], [0, -610], [280, -460]], { fill: C.mosaicBg, stroke: C.line, lwPx: 1.6 });
      shape([[-240, -468], [0, -586], [240, -468]], { fill: C.gold, stroke: C.goldDk, lwPx: 1.2 });
      // Mosaic foliage/cypress motifs in the gable
      for (const mx of [-130, -55, 55, 130]) {
        shape([[mx, -525], [mx + 18, -472], [mx - 18, -472]], { fill: C.mosaicGrn, stroke: null });
      }
      circle(0, -522, 26, { fill: C.mosaicGrn, stroke: C.goldLt, lwPx: 2 });

      // Upper mosaic band & triple arched windows
      shape(rectPts(-242, -455, 484, 175), { fill: C.mosaicBg, stroke: C.goldDk, lwPx: 1.2 });
      archRect(-165, -295, 86, 128, C.woodDk, C.goldLt, 1.4);
      archRect(-52, -295, 104, 148, C.woodDk, C.goldLt, 1.5);
      archRect(79, -295, 86, 128, C.woodDk, C.goldLt, 1.4);

      // Lower grand triple-arched portal
      for (const [ax, aw] of [[-215, 122], [-72, 144], [93, 122]]) {
        archRect(ax, 0, aw, 255, C.woodDk, C.line, 1.3);
      }
      // Portal columns
      for (const cx of [-82, 82]) {
        shape(rectPts(cx - 12, -210, 24, 210), { fill: C.pier, stroke: C.line, lwPx: 1.1 });
        shape(rectPts(cx - 18, -228, 36, 18), { fill: C.goldLt, stroke: C.line, lwPx: 1 });
      }
    });
  }

  // North Riwaq & Minaret of the Bride (Z = COURT_Z0, visible when dir < 0)
  function northFacade(P, t) {
    if (P.dir > 0) return;
    P.plane(COURT_Z0, () => {
      [[-1050, -1060, 1], [380, -1160, .9], [1100, -1020, .85]].forEach(([x, y, s], i) =>
        cloud(x - 45 * Math.sin(t * .05 + i), y, s));

      // Minaret of the Bride (Madhanat al-Arus) rising above the north arcade
      X.save(); X.translate(40, -370);
      // Square pale-limestone lower shaft
      shape(rectPts(-95, -310, 190, 310), { fill: C.stoneLt, stroke: C.line, lwPx: 1.5 });
      for (let y = -40; y > -300; y -= 45) line([[-95, y], [95, y]], { stroke: rgba(C.stoneDk, .45), lwPx: .9 });
      archRect(-55, -125, 42, 78, C.woodDk, C.line, 1.1);
      archRect(13, -125, 42, 78, C.woodDk, C.line, 1.1);
      // Projecting dark-wooden eaves balcony
      shape([[-145, -310], [-110, -345], [110, -345], [145, -310]], { fill: C.woodDk, stroke: C.line, lwPx: 1.4 });
      shape(rectPts(-115, -310, 230, 18), { fill: C.wood, stroke: C.line, lwPx: 1.1 });
      // Slender tiered upper spire
      shape(rectPts(-58, -480, 116, 135), { fill: C.pier, stroke: C.line, lwPx: 1.3 });
      archRect(-16, -375, 32, 65, C.woodDk, C.line, 1);
      shape(rectPts(-68, -496, 136, 16), { fill: C.stone, stroke: C.line, lwPx: 1.1 });
      shape(rectPts(-40, -610, 80, 114), { fill: C.pier, stroke: C.line, lwPx: 1.2 });
      shape(rectPts(-48, -624, 96, 14), { fill: C.stone, stroke: C.line, lwPx: 1.1 });
      dome2D(0, -624, 34, 42, C.leadLt);
      finial(0, -666, .85);
      X.restore();

      // Long two-story stone North Riwaq
      shape(rectPts(-1350, -370, 2700, 370), { fill: C.stone, stroke: C.line, lwPx: 1.4 });
      shape(rectPts(-1350, -370, 2700, 18), { fill: C.stoneDk, stroke: C.line, lwPx: 1.1 });
      const bayW = 145;
      for (let x = -1300; x <= 1160; x += bayW) {
        // White marble-clad square pier
        shape(rectPts(x, -210, 36, 210), { fill: C.pier, stroke: C.line, lwPx: 1.1 });
        shape(rectPts(x + 7, -170, 22, 140), { fill: C.marbleLt, stroke: C.joint, lwPx: .8 });
        // Lower semicircular arch opening
        archRect(x + 36, 0, bayW - 36, 225, C.stoneSh, C.line, 1.2);
        // Inner dark door/wall shadow
        shape(rectPts(x + 48, -145, bayW - 60, 145), { fill: C.woodDk, stroke: null });
        // Upper gallery double arches
        archRect(x + 14, -245, 50, 92, C.woodDk, C.line, 1);
        archRect(x + 78, -245, 50, 92, C.woodDk, C.line, 1);
      }
    });
  }

  // Side Riwaqs enclosing West (X = -COURT_X) and East (X = +COURT_X)
  function sideRiwaqs(P) {
    for (const side of [-1, 1]) {
      const wx = side * COURT_X;
      const wall = P.poly([[wx, 0, COURT_Z0], [wx, 0, COURT_Z1], [wx, 360, COURT_Z1], [wx, 360, COURT_Z0]]);
      if (wall) S(wall, { fill: side < 0 ? C.stone : C.stoneDk, lwPx: px(P, 1.2) });
      // Arcade bays along the side wall
      for (let z = COURT_Z0 + 120; z < COURT_Z1 - 120; z += 220) {
        const arch = P.poly([[wx, 0, z], [wx, 0, z + 150], [wx, 210, z + 150], [wx, 210, z]]);
        if (arch) S(arch, { fill: C.stoneSh, lwPx: px(P, .9) });
        const win = P.poly([[wx, 245, z + 20], [wx, 245, z + 130], [wx, 325, z + 130], [wx, 325, z + 20]]);
        if (win) S(win, { fill: C.woodDk, lwPx: px(P, .8) });
      }
    }
  }

  // Dome of the Treasury (Qubbat al-Khazna) — iconic octagonal mosaic chamber on 8 Corinthian columns
  function treasuryDome(P) {
    const { x, z, r, colH, bodyH, domeH } = TREASURY;
    shadow(P, x, z, r * 1.15, .18);
    sprite(P, x, 0, z, () => {
      // 4 visible Corinthian columns (back pair slightly darker, front pair brighter)
      const cols = [[-r * .88, .85, C.stoneDk], [-r * .36, 1, C.stone], [r * .36, 1, C.stone], [r * .88, .85, C.stoneDk]];
      for (const [cx, sc, col] of cols) {
        const cw = 20 * sc;
        // Column base
        shape(rectPts(cx - cw * .8, -14, cw * 1.6, 14), { fill: C.stoneDk, stroke: C.line, lwPx: 1 });
        // Shaft
        shape(rectPts(cx - cw / 2, -colH, cw, colH - 14), {
          fill: linGrad(cx - cw / 2, 0, cx + cw / 2, 0, [[0, C.stoneSh], [.4, col], [1, C.stoneLt]]),
          stroke: C.line, lwPx: 1.1,
        });
        // Corinthian capital
        shape([[cx - cw * .95, -colH - 22], [cx + cw * .95, -colH - 22], [cx + cw * .6, -colH], [cx - cw * .6, -colH]], {
          fill: C.stoneDk, stroke: C.line, lwPx: 1.1,
        });
      }

      const yB = -colH - 22;
      // Molded octagonal base cornice
      shape(rectPts(-r - 8, yB - 14, (r + 8) * 2, 14), { fill: C.stoneSh, stroke: C.line, lwPx: 1.2 });

      // Three visible octagonal mosaic facets (left, center, right)
      const yTop = yB - 14 - bodyH;
      // Left facet
      shape([[-r - 2, yB - 14], [-r * .44, yB - 14], [-r * .44, yTop], [-r - 2, yTop]], { fill: C.goldDk, stroke: C.line, lwPx: 1.2 });
      // Center facet (bright gold with iconic Damascus palm tree mosaic!)
      shape(rectPts(-r * .44, yTop, r * .88, bodyH), {
        fill: linGrad(-r * .44, yTop, r * .44, yB, [[0, C.goldLt], [.5, C.gold], [1, C.mosaicBg]]),
        stroke: C.line, lwPx: 1.3,
      });
      // Right facet
      shape([[r * .44, yB - 14], [r + 2, yB - 14], [r + 2, yTop], [r * .44, yTop]], { fill: C.mosaicBg, stroke: C.line, lwPx: 1.2 });

      // Emerald-green mosaic border & stylized palm tree in the center panel
      shape(rectPts(-r * .36, yTop + 10, r * .72, bodyH - 20), { fill: 'none', stroke: C.mosaicGrn, lwPx: 3.5 });
      // Palm trunk
      line([[0, yB - 28], [0, yTop + 42]], { stroke: C.wood, lwPx: 4.5 });
      // Palm fronds
      for (const a of [-2.5, -2.1, -1.7, -1.4, -1.0, -.6]) {
        line([[0, yTop + 44], [Math.cos(a) * 32, yTop + 44 + Math.sin(a) * 26]], { stroke: C.mosaicGrn, lwPx: 2.6 });
      }
      // Architectural motifs on side facets
      for (const sx of [-r * .73, r * .73]) {
        shape(rectPts(sx - 18, yTop + 22, 36, bodyH - 44), { fill: rgba(C.mosaicGrn, .65), stroke: C.goldLt, lwPx: 1.1 });
      }

      // Upper cornice eaves
      shape([[-r - 12, yTop], [r + 12, yTop], [r + 4, yTop - 16], [-r - 4, yTop - 16]], { fill: C.stoneSh, stroke: C.line, lwPx: 1.3 });
      // Lead-grey octagonal dome + crescent finial
      dome2D(0, yTop - 16, r * .92, domeH, C.lead);
      finial(0, yTop - 16 - domeH, .85);
    });
  }

  // Ablution Fountain Pavilion (Qubbat al-Nofara) — ablaq arches, dark wooden eaves, lead dome
  function ablutionFountain(P, t) {
    const { x, z, r, h } = FOUNTAIN;
    shadow(P, x, z, r * 1.1, .16);
    sprite(P, x, 0, z, () => {
      // Octagonal marble water basin
      shape(rectPts(-r * .75, -28, r * 1.5, 28), { fill: C.pier, stroke: C.line, lwPx: 1.2 });
      const shim = 2 * Math.sin(t * 3);
      shape(ellPts(0, -28, r * .62, 7, 16), { fill: C.water, stroke: C.marbleLt, lwPx: 1 });
      line([[-16 + shim, -28], [16 + shim, -28]], { stroke: rgba('#ffffff', .7), lwPx: 1.4 });

      // Ablaq columns & arches
      for (const cx of [-r * .82, -r * .28, r * .28, r * .82]) {
        shape(rectPts(cx - 7, -h, 14, h), { fill: C.ablaqLt, stroke: C.line, lwPx: 1 });
        for (let y = -18; y > -h + 12; y -= 22) {
          shape(rectPts(cx - 7, y - 9, 14, 9), { fill: C.ablaqDk, stroke: null });
        }
      }
      // Arch spandrel band
      shape(rectPts(-r * .9, -h - 22, r * 1.8, 22), { fill: C.ablaqDk, stroke: C.line, lwPx: 1.2 });
      for (let ax = -r * .72; ax < r * .72; ax += 26) {
        shape(rectPts(ax, -h - 17, 13, 12), { fill: C.ablaqLt, stroke: null });
      }
      // Projecting dark-wooden roof eaves
      shape([[-r * 1.25, -h - 22], [r * 1.25, -h - 22], [r * .88, -h - 54], [-r * .88, -h - 54]], {
        fill: C.woodDk, stroke: C.line, lwPx: 1.3,
      });
      // Small lead cupola & finial
      dome2D(0, -h - 54, r * .46, 44, C.leadDk);
      finial(0, -h - 98, .65);
    });
  }

  // Ornate bronze courtyard lamp post
  function lampStandard(P, x, z) {
    shadow(P, x, z, 22, .14);
    sprite(P, x, 0, z, () => {
      shape(rectPts(-10, -16, 20, 16), { fill: C.pier, stroke: C.line, lwPx: 1 });
      line([[0, -16], [0, -118]], { stroke: C.woodDk, lwPx: 5 });
      circle(0, -124, 10, { fill: C.bronzeLt, stroke: C.line, lwPx: 1.1 });
      for (const dx of [-16, 16]) {
        line([[0, -110], [dx, -116]], { stroke: C.bronze, lwPx: 2.2 });
        circle(dx, -120, 6, { fill: C.goldLt, stroke: C.line, lwPx: .9 });
      }
    });
  }

  // ==================== PRAYER HALL INTERIOR (HARAM) ====================

  function interiorShell(P) {
    // Coffered dark cedar ceiling
    const ceil = P.poly([[-INT_X, INT_H, INT_Z0], [INT_X, INT_H, INT_Z0], [INT_X, INT_H, INT_Z1], [-INT_X, INT_H, INT_Z1]]);
    if (ceil) S(ceil, { fill: C.ceiling, stroke: null });
    for (let z = INT_Z0; z <= INT_Z1; z += 140) {
      const b = P.poly([[-INT_X, INT_H, z], [INT_X, INT_H, z], [INT_X, INT_H - 18, z], [-INT_X, INT_H - 18, z]]);
      if (b) shape(b, { fill: C.ceilingBeam, stroke: null });
    }

    // Side walls
    for (const s of [-1, 1]) {
      const w = P.poly([[s * INT_X, 0, INT_Z0], [s * INT_X, 0, INT_Z1], [s * INT_X, INT_H, INT_Z1], [s * INT_X, INT_H, INT_Z0]]);
      if (w) S(w, { fill: s < 0 ? C.intWall : C.intWallSh, lwPx: px(P, 1.1) });
    }

    // Qibla back wall (Z = INT_Z1)
    if (P.dir > 0) {
      P.plane(INT_Z1, () => {
        shape(rectPts(-INT_X, -INT_H, INT_X * 2, INT_H), { fill: C.intWall, stroke: C.line, lwPx: 1.4 });
        // Marble wainscot panels
        shape(rectPts(-INT_X, -155, INT_X * 2, 155), { fill: C.pier, stroke: C.line, lwPx: 1.1 });
        // Recessed gilded Mihrab niche
        archRect(-82, 0, 164, 245, C.goldDk, C.line, 1.5);
        archRect(-64, 0, 128, 215, C.mosaicGrn, C.goldLt, 1.3);
        // Warm stained-glass clerestory windows
        for (const wx of [-480, -280, 280, 480]) {
          archRect(wx - 34, -275, 68, 125, C.glow, C.line, 1.2);
        }
      });
    }

    // Expansive crimson & gold Persian prayer carpets
    const fl = P.poly([[-INT_X, 0, INT_Z0], [INT_X, 0, INT_Z0], [INT_X, 0, INT_Z1], [-INT_X, 0, INT_Z1]]);
    if (fl) S(fl, { fill: C.carpet, stroke: null });
    // Carpet row borders & golden medallions
    for (let z = INT_Z0 + 60; z < INT_Z1; z += 180) {
      const band = P.poly([[-INT_X + 30, 0, z], [INT_X - 30, 0, z], [INT_X - 30, 0, z + 24], [-INT_X + 30, 0, z + 24]]);
      if (band) shape(band, { fill: rgba(C.carpetGold, .45), stroke: null });
      const darkBand = P.poly([[-INT_X + 30, 0, z + 24], [INT_X - 30, 0, z + 24], [INT_X - 30, 0, z + 150], [-INT_X + 30, 0, z + 150]]);
      if (darkBand) shape(darkBand, { fill: rgba(C.carpetDk, .28), stroke: null });
    }
    for (let x = -540; x <= 540; x += 270) {
      const runner = P.poly([[x - 4, 0, INT_Z0], [x + 4, 0, INT_Z0], [x + 4, 0, INT_Z1], [x - 4, 0, INT_Z1]]);
      if (runner) shape(runner, { fill: rgba(C.carpetIvory, .35), stroke: null });
    }
  }

  // Interior Corinthian column + upper arcade pier
  function interiorColumn(P, x, z) {
    shadow(P, x, z, 36, .2);
    sprite(P, x, 0, z, () => {
      // Plinth & base
      shape(rectPts(-26, -24, 52, 24), { fill: C.stoneDk, stroke: C.line, lwPx: 1.2 });
      // Tall pale-limestone shaft
      shape(rectPts(-19, -275, 38, 251), {
        fill: linGrad(-19, 0, 19, 0, [[0, C.stoneSh], [.38, C.pier], [1, C.stone]]),
        stroke: C.line, lwPx: 1.2,
      });
      // Corinthian capital
      shape([[-30, -305], [30, -305], [22, -275], [-22, -275]], { fill: C.stoneLt, stroke: C.line, lwPx: 1.2 });
      // Upper arcade spandrel & colonnette to ceiling
      shape(rectPts(-24, -405, 48, 100), { fill: C.intWall, stroke: C.line, lwPx: 1.1 });
      shape(rectPts(-13, -520, 26, 115), { fill: C.pier, stroke: C.line, lwPx: 1 });
    });
  }

  // Shrine of John the Baptist (Prophet Yahya) — marble & gilded-grille pavilion with cupola
  function johnBaptistShrine(P) {
    const { x, z, w, h } = SHRINE;
    shadow(P, x, z, w * .72, .22);
    sprite(P, x, 0, z, () => {
      const hw = w / 2;
      // Stepped marble base
      shape(rectPts(-hw - 12, -18, w + 24, 18), { fill: C.pier, stroke: C.line, lwPx: 1.3 });
      // Main marble & gilded-grille chamber
      shape(rectPts(-hw, -h, w, h - 18), { fill: C.marbleLt, stroke: C.line, lwPx: 1.4 });
      // Two glowing gilded-brass lattice arched windows
      for (const gx of [-hw * .72, hw * .08]) {
        archRect(gx, -24, hw * .64, h - 56, C.woodDk, C.gold, 1.6);
        // Lattice bars
        for (let i = 1; i < 4; i++) {
          const lx = gx + i * (hw * .64) / 4;
          line([[lx, -24], [lx, -h + 52]], { stroke: C.goldLt, lwPx: 1.2 });
        }
        for (let ly = -44; ly > -h + 56; ly -= 22) {
          line([[gx + 4, ly], [gx + hw * .64 - 4, ly]], { stroke: C.goldLt, lwPx: 1.1 });
        }
      }
      // Slender Corinthian colonnettes
      for (const cx of [-hw + 6, 0, hw - 6]) {
        shape(rectPts(cx - 6, -h + 12, 12, h - 30), { fill: C.pier, stroke: C.line, lwPx: 1 });
      }
      // Ornate gilded cornice
      shape(rectPts(-hw - 10, -h - 18, w + 20, 18), { fill: C.gold, stroke: C.line, lwPx: 1.3 });
      // Colonnaded drum & emerald-and-gold cupola
      shape(rectPts(-hw * .58, -h - 62, w * .58, 44), { fill: C.pier, stroke: C.line, lwPx: 1.2 });
      for (let cx = -hw * .45; cx <= hw * .45; cx += 24) {
        line([[cx, -h - 18], [cx, -h - 62]], { stroke: C.line, lwPx: 1.1 });
      }
      dome2D(0, -h - 62, hw * .56, 54, C.mosaicGrn);
      finial(0, -h - 116, .75);
    });
  }

  // Hanging brass & crystal chandelier
  function chandelier(P, x, z, t) {
    sprite(P, x, 0, z, () => {
      const sway = Math.sin(t * .7 + z * .01) * 2.5;
      line([[0, -INT_H], [sway, -340]], { stroke: C.woodDk, lwPx: 2 });
      // Warm glow halo
      circle(sway, -285, 76, {
        fill: radGrad(sway, -285, 10, 76, [[0, rgba(C.glow, .45)], [.5, rgba(C.glow, .18)], [1, rgba(C.glow, 0)]]),
        stroke: null,
      });
      // Tiered chandelier body
      shape([[sway - 14, -340], [sway + 14, -340], [sway + 36, -286], [sway - 36, -286]], {
        fill: rgba(C.marbleLt, .75), stroke: C.bronze, lwPx: 1.4,
      });
      shape(ellPts(sway, -284, 42, 11, 16), { fill: C.bronze, stroke: C.line, lwPx: 1.2 });
      for (let i = -3; i <= 3; i++) {
        circle(sway + i * 11, -290, 3.8, { fill: C.glow, stroke: null });
      }
    });
  }

  // ==================== DEPTH-SORTED ITEM LIST ====================

  function courtyardItems(P, t) {
    const list = [], add = (za, zb, draw, pri = 0) => list.push({ za, zb, draw, pri });
    add(TREASURY.z - TREASURY.r, TREASURY.z + TREASURY.r, () => treasuryDome(P), 0);
    add(FOUNTAIN.z - FOUNTAIN.r, FOUNTAIN.z + FOUNTAIN.r, () => ablutionFountain(P, t), 0);
    add(860, 860, () => lampStandard(P, -110, 860), 1);
    add(980, 980, () => lampStandard(P, 450, 980), 1);
    for (const it of list) it.key = Math.max(P.depth(it.za), P.depth(it.zb));
    return list.sort((a, b) => b.key - a.key || a.pri - b.pri);
  }

  function interiorItems(P, t) {
    const list = [], add = (za, zb, draw, pri = 0) => list.push({ za, zb, draw, pri });
    for (const cz of [100, 420, 740, 1060, 1380]) {
      add(cz, cz, () => interiorColumn(P, -310, cz), 0);
      add(cz, cz, () => interiorColumn(P, 310, cz), 0);
    }
    add(SHRINE.z - SHRINE.d / 2, SHRINE.z + SHRINE.d / 2, () => johnBaptistShrine(P), 0);
    for (const cz of [260, 620, 1020]) add(cz, cz, () => chandelier(P, 0, cz, t), 1);
    for (const it of list) it.key = Math.max(P.depth(it.za), P.depth(it.zb));
    return list.sort((a, b) => b.key - a.key || a.pri - b.pri);
  }

  return {
    MARK: { x: 0, z: 420 }, TREASURY, FOUNTAIN, SHRINE, COURT_X,
    back(P, t, o = {}) {
      if (o.interior) {
        interiorShell(P);
        const d = !Number.isFinite(o.splitZ) ? -Infinity : P.depth(o.splitZ);
        for (const it of interiorItems(P, t)) if (it.key > d) it.draw();
        return;
      }
      sky(P, t); southFacade(P, t); northFacade(P, t); doves(P, t, o); courtyardFloor(P); sideRiwaqs(P);
      const d = !Number.isFinite(o.splitZ) ? -Infinity : P.depth(o.splitZ);
      for (const it of courtyardItems(P, t)) if (it.key > d) it.draw();
    },
    front(P, t, o = {}) {
      if (!Number.isFinite(o.splitZ)) return;
      const d = P.depth(o.splitZ), stop = o.toZ == null ? -Infinity : P.depth(o.toZ);
      const list = o.interior ? interiorItems(P, t) : courtyardItems(P, t);
      for (const it of list) if (it.key <= d && it.key > stop) it.draw();
    },
  };
})();

// Registration for the studio's location browser: named spots and camera presets (paste-ready for scene code).
LOCATIONS.umayyad_mosque = Object.assign(umayyadMosque, {
  spots: {
    'Courtyard centre': { x: 0, y: 0, z: 420 },
    'By the Dome of the Treasury': { x: 120, y: 0, z: 460 },
    'By the Ablution Fountain': { x: -190, y: 0, z: 860 },
    'Prayer Hall entrance': { x: 0, y: 0, z: 1220 },
    'North Riwaq': { x: 0, y: 0, z: -560 },
    'Interior · before the Shrine': { x: 0, y: 0, z: 360 },
    'Interior · side aisle': { x: -450, y: 0, z: 540 },
  },
  cameras: {
    'Wide · Courtyard & Treasury': { x: -60, y: 180, z: -180, f: 840, hy: 590, dir: 1 },
    'Close · Dome of the Treasury': { x: 160, y: 150, z: 40, f: 920, hy: 610, dir: 1 },
    'Reverse · Minaret of the Bride': { x: 40, y: 175, z: 480, f: 840, hy: 585, dir: -1 },
    'Wide · Prayer Hall entrance': { x: 0, y: 170, z: 620, f: 860, hy: 575, dir: 1 },
  },
});
