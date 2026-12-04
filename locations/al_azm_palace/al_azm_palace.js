// locations/al_azm_palace/al_azm_palace.js: Al-Azm Palace (Qasr al-Azm), Old City of Damascus, Syria.
//
// A 3D one-point perspective set (engine/persp.js) with both the iconic open-air Harem courtyard and the
// traditional Damascene Reception Hall (Qa'a) interior.
//
// Courtyard (default, o.interior falsy):
//   Looking forward (dir: 1, toward +Z): geometric patterned Damascene stone courtyard paving, the octagonal
//   marble-clad fountain (bahra) with bright turquoise-blue tiled basin and sparkling central jet in the
//   foreground, a lush right-hand garden bed with stepped rectangular blue water channels, bitter-orange (naranj)
//   tree, and tall cypress, two-story ablaq (alternating white limestone, dark basalt & warm ochre) side wings,
//   and ahead the grand pointed-arch arcade (riwaq) with ablaq spandrels, carved medallions, slender marble
//   columns, wooden mashrabiya railings, swaying brass lanterns, and the dome, cypress, and minaret rising
//   against the sky.
//   Looking back (dir: -1, toward -Z): the opposite Salamlek courtyard facade with its grand central iwan
//   reception arch, ablaq masonry, wooden shutters, and upper stained-glass qamariya windows.
//
// Interior (o.interior: true):
//   Traditional Damascene Qa'a reception hall: inlaid geometric marble floor, central octagonal indoor fountain
//   (fasqiya), raised seating platform (tazar) with crimson-and-gold brocade diwan cushions, richly painted
//   ajami cedarwood wall panels and coffered ceiling, arched niches, and warm glowing brass lanterns.
//
//   alAzmPalace.back(P, t, o)    sky/ceiling, backdrops, floor, walls and pieces farther than o.splitZ.
//   alAzmPalace.front(P, t, o)   pieces nearer than o.splitZ (stops at o.toZ if given). Call after characters.
// o: { splitZ, toZ, interior: false, birds: 0..1 (courtyard doves, default 0.7) }.

const alAzmPalace = (() => {
  const COURT_X = 820, COURT_Z0 = -760, COURT_Z1 = 1320;
  const FOUNTAIN = { x: -110, z: 360, r: 132, h: 40 };
  const GARDEN = { x0: 360, x1: 790, z0: 120, z1: 920 };
  const INT_X = 640, INT_Z0 = -360, INT_Z1 = 1240, INT_H = 440;
  const INT_FOUNTAIN = { x: 0, z: 480, r: 78, h: 28 };

  const C = {
    // Sky & atmosphere
    sky: '#1E7BC4', skyMid: '#4FA4DE', skyLo: '#B8E0F6', cloud: 'rgba(255,255,255,.9)',
    // Ablaq masonry (white limestone, dark basalt, warm ochre)
    white: '#EAE3D4', whiteLt: '#F6F1E6', whiteSh: '#D2C8B6',
    basalt: '#3F3C3A', basaltLt: '#585350', basaltDk: '#2B2826',
    ochre: '#D6B178', ochreLt: '#E7C896', ochreSh: '#B48D56',
    // Courtyard geometric stone paving
    tileCream: '#DDD1BD', tileOchre: '#C9AE87', tileBasalt: '#6B6058', tileLine: '#8E8070',
    // Fountain marble & turquoise-blue water
    marble: '#E5DDD0', marblePink: '#C9A89A', marbleWarm: '#D7C4B1', marbleSh: '#BEB3A2',
    tileBlue: '#1F9BD8', tileBlueDk: '#136FA3',
    water: '#3EAAD8', waterLt: '#86D6F2', waterDk: '#1E6E96',
    // Foliage (cypress, bitter-orange citrus, boxwood)
    cypress: '#264428', cypressLt: '#3A6139', cypressDk: '#192E1B',
    citrus: '#3E6B31', citrusLt: '#5B8F45', citrusDk: '#284A20', orange: '#E88A28',
    trunk: '#5A4434', trunkDk: '#3D2D21',
    // Wood, mashrabiya, brass
    wood: '#4A2E1E', woodLt: '#6B452E', woodDk: '#2C1B11',
    brass: '#B8893A', brassLt: '#E6BD68',
    // Domes & minaret
    dome: '#8A8A86', domeLt: '#B2B2AC', domeDk: '#5C5C58',
    minaret: '#D8BE94', minaretSh: '#B2966C',
    // Interior Qa'a
    ajamiRed: '#7E2424', ajamiBlue: '#1F4B63', ajamiGold: '#D8A848', ajamiWood: '#3D2417',
    diwan: '#94282A', diwanDk: '#66181A', diwanGold: '#E2BA64',
    glow: '#FFE59E',
    line: '#4A3A2E',
  };

  const S = (pts, o) => shape(pts, { stroke: C.line, lwPx: 1.15, ...o });
  const px = (P, w) => clamp(w * P.cam.f / 1000, .6, 4.2);

  function box(P, x0, x1, y0, y1, z0, z1, col, o = {}) {
    const c = typeof col === 'string'
      ? { top: mixCol(col, '#ffffff', .18), nz: col, pz: col, side: mixCol(col, '#000000', .12) }
      : col;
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
    if (q) shape(q, { fill: `rgba(52,40,30,${a})`, stroke: null });
  }

  const cloud = (x, y, s) => {
    shape(ellPts(x, y, 250 * s, 58 * s, 18), { fill: C.cloud, stroke: null, smooth: true });
    shape(ellPts(x + 135 * s, y - 28 * s, 165 * s, 54 * s, 18), { fill: C.cloud, stroke: null, smooth: true });
    shape(ellPts(x - 120 * s, y - 15 * s, 140 * s, 44 * s, 16), { fill: C.cloud, stroke: null, smooth: true });
  };

  // Pointed Islamic arch curve from left spring → apex → right spring (2D plane coords: y goes up = negative)
  function archCurvePts(x, yBase, w, h, springFrac = .58, segs = 8) {
    const cx = x + w / 2, ySpring = yBase - h * springFrac, yApex = yBase - h;
    const pts = [[x, ySpring]];
    for (let i = 1; i <= segs; i++) {
      const u = i / segs;
      const px0 = x + (cx - x) * (1 - Math.cos(u * Math.PI * .5));
      const py0 = ySpring + (yApex - ySpring) * Math.sin(u * Math.PI * .5);
      pts.push([px0, py0]);
    }
    for (let i = 1; i <= segs; i++) {
      const u = i / segs;
      const px0 = cx + (x + w - cx) * Math.sin(u * Math.PI * .5);
      const py0 = yApex + (ySpring - yApex) * (1 - Math.cos(u * Math.PI * .5));
      pts.push([px0, py0]);
    }
    return pts;
  }

  // Closed pointed arch shape (for filled openings/niches)
  function pointedArch(x, yBase, w, h, fill, stroke = C.line, lw = 1.1, springFrac = .58) {
    const curve = archCurvePts(x, yBase, w, h, springFrac);
    const pts = [[x, yBase], ...curve, [x + w, yBase]];
    shape(pts, { fill, stroke, lwPx: lw });
  }

  // Open pointed arch curve stroke (for arcade extrados/voussoirs — no vertical legs or bottom floor bar)
  function pointedArchTrim(x, yBase, w, h, stroke = C.basalt, lw = 3.5, springFrac = .58, includeLegs = false) {
    const curve = archCurvePts(x, yBase, w, h, springFrac);
    const pts = includeLegs ? [[x, yBase], ...curve, [x + w, yBase]] : curve;
    line(pts, { stroke, lwPx: lw });
  }

  // 3D pointed-arch opening on a side wall at X = wallX spanning z0..z1, height y0..y1
  function sideWallArch(P, wallX, y0, y1, z0, z1, fill, stroke, lw) {
    const h = y1 - y0, ySpring = y0 + h * .64, zm = (z0 + z1) / 2, hw = (z1 - z0) / 2;
    const pts = [[wallX, y0, z0], [wallX, ySpring, z0]];
    for (let i = 1; i <= 5; i++) {
      const u = i / 5;
      pts.push([wallX, ySpring + (y1 - ySpring) * Math.sin(u * Math.PI * .5), z0 + hw * (1 - Math.cos(u * Math.PI * .5))]);
    }
    for (let i = 1; i <= 5; i++) {
      const u = i / 5;
      pts.push([wallX, y1 - (y1 - ySpring) * (1 - Math.cos(u * Math.PI * .5)), zm + hw * Math.sin(u * Math.PI * .5)]);
    }
    pts.push([wallX, y0, z1]);
    const q = P.poly(pts);
    if (q) shape(q, { fill, stroke, lwPx: lw });
  }

  // Draw horizontal ablaq stripes inside a rectangle (x0..x1, yTop..yBot in 2D plane coords)
  function ablaqStripes(x0, x1, yTop, yBot, bandH = 21, pattern = [C.white, C.basalt, C.ochre, C.white, C.basalt]) {
    let idx = 0;
    for (let y = yBot; y > yTop; y -= bandH) {
      const yt = Math.max(yTop, y - bandH);
      shape([[x0, y], [x1, y], [x1, yt], [x0, yt]], {
        fill: pattern[idx % pattern.length], stroke: rgba(C.line, .26), lwPx: .65,
      });
      idx++;
    }
  }

  function finial(x, y, s = 1) {
    line([[x, y], [x, y - 28 * s]], { stroke: C.brass, lwPx: 2 * s });
    circle(x, y - 12 * s, 3.8 * s, { fill: C.brassLt, stroke: C.line, lwPx: .7 });
    X.save(); X.strokeStyle = C.brassLt; X.lineWidth = 2.1 * s;
    X.beginPath(); X.arc(x, y - 31 * s, 6.5 * s, .25 * Math.PI, 1.75 * Math.PI); X.stroke();
    X.restore();
  }

  function dome2D(cx, yBase, rx, ry) {
    const pts = [];
    for (let i = 0; i <= 16; i++) {
      const a = Math.PI + i * Math.PI / 16;
      pts.push([cx + Math.cos(a) * rx, yBase + Math.sin(a) * ry]);
    }
    shape(pts, {
      fill: linGrad(cx - rx, yBase - ry, cx + rx, yBase, [[0, C.domeLt], [.48, C.dome], [1, C.domeDk]]),
      stroke: C.line, lwPx: 1.3,
    });
    for (const f of [-.52, -.18, .18, .52]) {
      line([[cx + rx * f * .9, yBase], [cx + rx * f * .32, yBase - ry * .86], [cx, yBase - ry]], { stroke: rgba(C.domeDk, .4), lwPx: .9 });
    }
    finial(cx, yBase - ry, .85);
  }

  // ==================== COURTYARD SKY & DOVES ====================

  function sky(P, t) {
    const hy = P.cam.hy;
    const ySkyTop = Math.min(0, hy - 900), ySkyBot = Math.max(ySkyTop + 1, hy + 8);
    // Warm ground fallback below horizon in case extreme camera angles expose floor edges
    shape([[0, 0], [W, 0], [W, H], [0, H]], { fill: C.tileCream, stroke: null });
    shape([[0, 0], [W, 0], [W, ySkyBot], [0, ySkyBot]], {
      fill: linGrad(0, ySkyTop, 0, ySkyBot, [[0, C.sky], [.55, C.skyMid], [1, C.skyLo]]), stroke: null,
    });
    const d = t * 5;
    cloud(((220 + d * .65) % (W + 460)) - 230, hy * .24, .58);
    cloud(((980 + d * .42) % (W + 460)) - 230, hy * .38, .44);
    cloud(((1580 + d * .78) % (W + 460)) - 230, hy * .20, .52);
  }

  function doves(P, t, o) {
    const dens = o.birds ?? .7;
    if (dens <= 0) return;
    const hy = P.cam.hy;
    const count = Math.max(1, Math.round(6 * dens));
    for (let i = 0; i < count; i++) {
      const u = (t * (.042 + (i % 3) * .01) + i * .18) % 1;
      const bx = -120 + u * (W + 240);
      const by = hy * (.16 + (i % 4) * .09) + Math.sin(t * 2.1 + i * 1.9) * 16;
      const flap = Math.sin(t * 9.5 + i * 2.3) * 6;
      line([[bx - 12, by + flap], [bx, by], [bx + 12, by + flap]], { stroke: '#FFFFFF', lwPx: 2.1 });
    }
  }

  // ==================== COURTYARD FLOOR (GEOMETRIC DAMASCENE PAVING) ====================

  function courtyardFloor(P) {
    const hy = P.cam.hy;
    const q = P.poly([[-COURT_X, 0, COURT_Z0], [COURT_X, 0, COURT_Z0], [COURT_X, 0, COURT_Z1], [-COURT_X, 0, COURT_Z1]]);
    if (!q) return;
    shape(q, {
      fill: linGrad(0, Math.min(hy, H - 1), 0, H, [[0, C.tileCream], [.6, '#D4C5AE'], [1, '#C5B39A']]), stroke: null,
    });

    // Geometric alternating stone bands (running north-south and east-west like Al-Azm courtyard)
    const lw = px(P, .9);
    for (let x = -720; x <= 720; x += 240) {
      const strip = P.poly([[x - 28, 0, COURT_Z0], [x + 28, 0, COURT_Z0], [x + 28, 0, COURT_Z1], [x - 28, 0, COURT_Z1]]);
      if (strip) shape(strip, { fill: rgba(C.tileBasalt, .18), stroke: rgba(C.tileLine, .28), lwPx: lw });
    }
    for (let z = COURT_Z0 + 80; z < COURT_Z1; z += 160) {
      const band = P.poly([[-COURT_X, 0, z - 22], [COURT_X, 0, z - 22], [COURT_X, 0, z + 22], [-COURT_X, 0, z + 22]]);
      if (band) shape(band, { fill: rgba(C.tileOchre, .26), stroke: rgba(C.tileLine, .25), lwPx: lw });
    }

    // Fine stone paving grid lines
    for (let x = -COURT_X; x <= COURT_X; x += 120) {
      const l = P.line([[x, 0, COURT_Z0], [x, 0, COURT_Z1]]);
      if (l) line(l, { stroke: rgba(C.tileLine, .32), lwPx: lw });
    }
    for (let z = COURT_Z0; z <= COURT_Z1; z += 80) {
      const l = P.line([[-COURT_X, 0, z], [COURT_X, 0, z]]);
      if (l) line(l, { stroke: rgba(C.tileLine, .32), lwPx: lw });
    }

    // Raised right-hand garden bed with stepped rectangular blue water channels (salsabil)
    const gb = P.poly([[GARDEN.x0, 0, GARDEN.z0], [GARDEN.x1, 0, GARDEN.z0], [GARDEN.x1, 0, GARDEN.z1], [GARDEN.x0, 0, GARDEN.z1]]);
    if (gb) shape(gb, { fill: '#476835', stroke: C.marbleSh, lwPx: px(P, 2.2) });
    // Low shrub groundcover mounds inside the garden bed
    for (let i = 0; i < 9; i++) {
      const sx = GARDEN.x0 + 135 + (i % 3) * 95 + (hash(i * 3.1) - .5) * 28;
      const sz = GARDEN.z0 + 110 + Math.floor(i / 3) * 240 + (hash(i * 5.7) - .5) * 45;
      const sh = P.floorCircle(sx, sz, 34 + hash(i * 2.3) * 18, 2, 12);
      if (sh) shape(sh, { fill: i % 2 ? C.citrus : C.citrusDk, stroke: null });
    }
    // Stone curb around garden bed
    box(P, GARDEN.x0 - 14, GARDEN.x0, 0, 14, GARDEN.z0, GARDEN.z1, C.marble);
    box(P, GARDEN.x0 - 14, GARDEN.x1, 0, 14, GARDEN.z0 - 14, GARDEN.z0, C.marble);
    // Two stepped narrow turquoise-blue water channels along the garden edge
    for (const [za, zb] of [[GARDEN.z0 + 24, GARDEN.z0 + 235], [GARDEN.z0 + 265, GARDEN.z0 + 475]]) {
      const rim = P.poly([[GARDEN.x0 + 20, 2, za - 8], [GARDEN.x0 + 98, 2, za - 8], [GARDEN.x0 + 98, 2, zb + 8], [GARDEN.x0 + 20, 2, zb + 8]]);
      if (rim) S(rim, { fill: C.whiteLt, lwPx: px(P, 1.3) });
      const ch = P.poly([[GARDEN.x0 + 28, 3, za], [GARDEN.x0 + 90, 3, za], [GARDEN.x0 + 90, 3, zb], [GARDEN.x0 + 28, 3, zb]]);
      if (ch) shape(ch, { fill: C.water, stroke: C.tileBlueDk, lwPx: px(P, 1.5) });
    }
  }

  // ==================== NORTH FACADE (MAIN ABLAQ ARCADE, DOME, CYPRESS & MINARET) ====================

  function northFacade(P, t) {
    if (!P.visible(COURT_Z1)) return;
    P.plane(COURT_Z1, () => {
      // Background cypress tree rising behind left-center roof
      const cyx = -460, cyBase = -310;
      shape([
        [cyx, cyBase - 315], [cyx - 24, cyBase - 255], [cyx - 42, cyBase - 185], [cyx - 52, cyBase - 95],
        [cyx - 44, cyBase], [cyx + 44, cyBase], [cyx + 52, cyBase - 95], [cyx + 40, cyBase - 185], [cyx + 24, cyBase - 255],
      ], { fill: linGrad(cyx - 45, cyBase - 260, cyx + 45, cyBase, [[0, C.cypressLt], [.5, C.cypress], [1, C.cypressDk]]), stroke: C.line, lwPx: 1.2, smooth: .65 });

      // Background dome (palace bath / nearby Umayyad Mosque dome)
      const dx = -290, dy = -310;
      shape([[dx - 86, dy], [dx + 86, dy], [dx + 86, dy - 72], [dx - 86, dy - 72]], {
        fill: C.ochreLt, stroke: C.line, lwPx: 1.1,
      });
      for (let i = -2; i <= 2; i++) {
        pointedArch(dx + i * 28 - 9, dy - 16, 18, 36, C.basaltDk, C.line, .8);
      }
      dome2D(dx, dy - 72, 82, 74);

      // Background historic square minaret with conical spire (right-center)
      const mx = 390, my = -310;
      shape([[mx - 44, my], [mx + 44, my], [mx + 44, my - 190], [mx - 44, my - 190]], {
        fill: linGrad(mx - 44, my - 190, mx + 44, my, [[0, C.ochreLt], [.6, C.minaret], [1, C.minaretSh]]),
        stroke: C.line, lwPx: 1.2,
      });
      for (const wy of [my - 55, my - 105, my - 150]) {
        pointedArch(mx - 22, wy, 18, 28, C.basaltDk, C.line, .8);
        pointedArch(mx + 4, wy, 18, 28, C.basaltDk, C.line, .8);
      }
      // Upper octagonal shaft & spire
      shape([[mx - 20, my - 190], [mx + 20, my - 190], [mx + 16, my - 310], [mx - 16, my - 310]], {
        fill: C.ochreLt, stroke: C.line, lwPx: 1.1,
      });
      shape([[mx - 26, my - 265], [mx + 26, my - 265], [mx + 22, my - 278], [mx - 22, my - 278]], {
        fill: C.ochreSh, stroke: C.line, lwPx: 1,
      });
      shape([[mx - 14, my - 310], [mx + 14, my - 310], [mx, my - 395]], {
        fill: C.dome, stroke: C.line, lwPx: 1.1,
      });
      finial(mx, my - 395, .6);

      // Main facade building mass with signature horizontal ablaq masonry
      ablaqStripes(-COURT_X, COURT_X, -315, 0, 21);

      // Cornice band along top
      shape([[-COURT_X, -315], [COURT_X, -315], [COURT_X, -330], [-COURT_X, -330]], {
        fill: C.whiteSh, stroke: C.line, lwPx: 1.2,
      });

      // Shaded recessed gallery (riwaq) behind the five grand pointed arches
      const arcStart = -540, arcW = 216, arcCount = 5, arcEnd = arcStart + arcW * arcCount;
      const archInset = 6, archH = 258, springFrac = .60;
      shape([[arcStart, 0], [arcEnd, 0], [arcEnd, -264], [arcStart, -264]], {
        fill: '#231D1A', stroke: null,
      });

      // Back wall of the shaded gallery: dimly lit ablaq + arched doorways & upper windows
      for (let i = 0; i < arcCount; i++) {
        const ax = arcStart + i * arcW;
        // Subtle dimly lit back wall with faint ablaq bands
        shape([[ax + 8, 0], [ax + arcW - 8, 0], [ax + arcW - 8, -245], [ax + 8, -245]], {
          fill: '#3A2E26', stroke: null,
        });
        for (let y = -21; y > -245; y -= 42) {
          shape([[ax + 8, y], [ax + arcW - 8, y], [ax + arcW - 8, y - 21], [ax + 8, y - 21]], {
            fill: rgba(C.ochreSh, .22), stroke: null,
          });
        }
        // Ground-floor dark arched doors/windows
        pointedArch(ax + 34, 0, 56, 118, '#171210', C.woodLt, 1);
        pointedArch(ax + 122, 0, 56, 118, '#171210', C.woodLt, 1);
        // Upper small clerestory windows
        pointedArch(ax + 48, -142, 34, 48, '#1A1512', C.ochreSh, .9);
        pointedArch(ax + 132, -142, 34, 48, '#1A1512', C.ochreSh, .9);
        // Carved wooden mashrabiya balustrade/bench in alternating bays
        if (i === 0 || i === 2 || i === 4) {
          shape([[ax + 14, 0], [ax + arcW - 14, 0], [ax + arcW - 14, -40], [ax + 14, -40]], {
            fill: C.wood, stroke: C.woodDk, lwPx: 1.1,
          });
          for (let rx = ax + 26; rx < ax + arcW - 20; rx += 14) {
            line([[rx, 0], [rx, -40]], { stroke: C.woodLt, lwPx: 1 });
          }
          line([[ax + 14, -20], [ax + arcW - 14, -20]], { stroke: C.woodLt, lwPx: .9 });
        }
      }

      // True curved ablaq spandrel wall clipped cleanly above the 5 pointed arches
      const spandrelTop = -315;
      const spandrelPoly = [[arcStart, spandrelTop], [arcEnd, spandrelTop]];
      for (let i = arcCount - 1; i >= 0; i--) {
        const ax = arcStart + i * arcW;
        const curve = archCurvePts(ax + archInset, 0, arcW - archInset * 2, archH, springFrac, 10);
        for (let j = curve.length - 1; j >= 0; j--) spandrelPoly.push(curve[j]);
      }
      X.save();
      tracePath(spandrelPoly, true, false);
      X.clip();
      ablaqStripes(arcStart, arcEnd, spandrelTop, -140, 21);
      X.restore();

      // Open pointed arch voussoir trim & swaying brass lanterns
      for (let i = 0; i < arcCount; i++) {
        const ax = arcStart + i * arcW;
        const cx = ax + arcW / 2, yApex = -archH;
        // Double open arch molding (basalt outer, cream inner — stops at capitals, no floor line)
        pointedArchTrim(ax + archInset, 0, arcW - archInset * 2, archH, C.basalt, 4.2, springFrac);
        pointedArchTrim(ax + archInset + 4, 0, arcW - (archInset + 4) * 2, archH - 4, C.whiteLt, 2.0, springFrac);

        // Hanging brass lantern swaying gently in each arch
        const sway = Math.sin(t * .9 + i * 1.4) * 3.5;
        line([[cx, yApex + 4], [cx + sway, -155]], { stroke: C.woodDk, lwPx: 1.4 });
        shape([
          [cx + sway - 9, -155], [cx + sway + 9, -155],
          [cx + sway + 12, -135], [cx + sway, -125], [cx + sway - 12, -135],
        ], { fill: C.brass, stroke: C.line, lwPx: .9 });
        circle(cx + sway, -138, 4.5, { fill: rgba(C.glow, .7), stroke: null });
      }

      // Ornate carved round stone medallions centered in the spandrels between arches
      for (let i = 1; i < arcCount; i++) {
        const mx0 = arcStart + i * arcW;
        circle(mx0, -236, 18, { fill: C.ochre, stroke: C.basalt, lwPx: 1.8 });
        circle(mx0, -236, 11, { fill: C.whiteLt, stroke: C.ochreSh, lwPx: 1 });
        circle(mx0, -236, 4.5, { fill: C.basalt, stroke: null });
      }

      // Slender marble columns supporting the arcade
      for (let i = 0; i <= arcCount; i++) {
        const px0 = arcStart + i * arcW;
        // Base plinth
        shape([[px0 - 15, 0], [px0 + 15, 0], [px0 + 13, -18], [px0 - 13, -18]], {
          fill: C.marble, stroke: C.line, lwPx: 1,
        });
        // Column shaft
        shape([[px0 - 9, -18], [px0 + 9, -18], [px0 + 8, -152], [px0 - 8, -152]], {
          fill: linGrad(px0 - 9, -152, px0 + 9, -18, [[0, C.whiteLt], [.5, C.marble], [1, C.marbleSh]]),
          stroke: C.line, lwPx: 1,
        });
        // Carved muqarnas capital
        shape([[px0 - 16, -168], [px0 + 16, -168], [px0 + 10, -152], [px0 - 10, -152]], {
          fill: C.ochreLt, stroke: C.line, lwPx: 1,
        });
      }

      // Flanking ablaq wing windows (left and right of the 5-arch arcade)
      for (const wx of [-730, -640, 600, 690]) {
        pointedArch(wx, -16, 54, 118, '#231D1A', C.whiteLt, 1.4);
        // Iron window grille
        for (let gx = wx + 14; gx < wx + 46; gx += 13) line([[gx, -16], [gx, -116]], { stroke: C.basaltLt, lwPx: .9 });
        for (let gy = -42; gy >= -96; gy -= 26) line([[wx + 4, gy], [wx + 50, gy]], { stroke: C.basaltLt, lwPx: .8 });
      }
    });
  }

  // ==================== SOUTH / REVERSE FACADE (SALAMLEK IWAN, dir: -1) ====================

  function southFacade(P, t) {
    if (!P.visible(COURT_Z0)) return;
    P.plane(COURT_Z0, () => {
      ablaqStripes(-COURT_X, COURT_X, -320, 0, 22);
      shape([[-COURT_X, -320], [COURT_X, -320], [COURT_X, -334], [-COURT_X, -334]], {
        fill: C.whiteSh, stroke: C.line, lwPx: 1.2,
      });

      // Grand central vaulted Salamlek Iwan (open reception arch) with recessed interior detail
      pointedArch(-180, 0, 360, 275, '#261E19', null, 1, .56);
      // Clip recessed iwan interior to arch shape
      X.save();
      tracePath([[-176, 0], ...archCurvePts(-176, 0, 352, 271, .56), [176, 0]], true, false);
      X.clip();
      // Subtle dim ablaq back wall inside the iwan
      for (let y = 0; y > -275; y -= 24) {
        shape([[-180, y], [180, y], [180, y - 24], [-180, y - 24]], {
          fill: Math.abs(Math.round(y / 24)) % 2 === 0 ? '#372C24' : '#2C231D', stroke: null,
        });
      }
      // Recessed rear arched doorway & flanking niches inside the iwan
      pointedArch(-42, -34, 84, 150, '#1B1410', C.ochreSh, 1.1);
      pointedArch(-134, -46, 56, 98, '#1E1713', C.ochreSh, .9);
      pointedArch(78, -46, 56, 98, '#1E1713', C.ochreSh, .9);
      // Raised stone platform & crimson brocade diwan bench with pillows
      shape([[-172, 0], [172, 0], [172, -16], [-172, -16]], { fill: C.marbleSh, stroke: C.line, lwPx: 1 });
      shape([[-156, -16], [156, -16], [156, -42], [-156, -42]], { fill: C.diwan, stroke: C.diwanGold, lwPx: 1.2 });
      for (const px0 of [-120, -60, 0, 60, 120]) {
        shape(ellPts(px0, -44, 22, 11, 10), { fill: C.diwanDk, stroke: C.diwanGold, lwPx: .9 });
      }
      // Hanging brass lantern inside the iwan
      const sway = Math.sin(t * .85) * 3;
      line([[0, -270], [sway, -182]], { stroke: C.woodDk, lwPx: 1.4 });
      shape([[sway - 10, -182], [sway + 10, -182], [sway + 13, -160], [sway, -148], [sway - 13, -160]], {
        fill: C.brass, stroke: C.line, lwPx: 1,
      });
      circle(sway, -164, 5, { fill: rgba(C.glow, .7), stroke: null });
      X.restore();

      // Open pointed arch trim around the iwan (no bottom floor line)
      pointedArchTrim(-180, 0, 360, 275, C.basalt, 4.4, .56, true);
      pointedArchTrim(-172, 0, 344, 267, C.whiteLt, 2.0, .56, true);

      // Symmetrical flanking wooden-shuttered arched windows & upper stained-glass qamariya
      for (const wx of [-560, -420, 348, 488]) {
        pointedArch(wx, -14, 72, 130, C.wood, C.whiteLt, 1.3);
        line([[wx + 36, -14], [wx + 36, -142]], { stroke: C.woodDk, lwPx: 1.2 });
        circle(wx + 36, -210, 22, { fill: C.ajamiBlue, stroke: C.whiteLt, lwPx: 1.6 });
        circle(wx + 36, -210, 11, { fill: C.ajamiGold, stroke: C.ajamiRed, lwPx: 1 });
      }
    });
  }

  // ==================== SIDE WINGS (LEFT TWO-STORY ABLAQ WING & RIGHT WING) ====================

  function sideWings(P) {
    const lw = px(P, 1.1);
    for (const s of [-1, 1]) {
      const x = s * COURT_X;
      const wallH = s === -1 ? 330 : 280;
      const wall = P.poly([[x, 0, COURT_Z0], [x, 0, COURT_Z1], [x, wallH, COURT_Z1], [x, wallH, COURT_Z0]]);
      if (!wall) continue;
      shape(wall, { fill: s === -1 ? C.whiteSh : C.ochreLt, stroke: C.line, lwPx: lw });

      // Horizontal ablaq stripes along side walls
      let idx = 0;
      for (let y = 0; y < wallH; y += 26) {
        const yt = Math.min(wallH, y + 26);
        const col = idx % 3 === 1 ? C.basalt : idx % 3 === 2 ? C.ochre : C.white;
        const band = P.poly([[x, y, COURT_Z0], [x, y, COURT_Z1], [x, yt, COURT_Z1], [x, yt, COURT_Z0]]);
        if (band) shape(band, { fill: col, stroke: null });
        idx++;
      }

      // Cornice trim along top of side wing
      const corn = P.poly([[x, wallH, COURT_Z0], [x, wallH, COURT_Z1], [x, wallH + 12, COURT_Z1], [x, wallH + 12, COURT_Z0]]);
      if (corn) S(corn, { fill: C.whiteSh, lwPx: lw });

      // Ground-floor arched windows with iron grilles
      for (let z = COURT_Z0 + 180; z < COURT_Z1 - 140; z += 190) {
        sideWallArch(P, x, 20, 146, z, z + 86, '#221C18', C.whiteLt, lw);
        for (const f of [.28, .5, .72]) {
          const gz = z + 86 * f;
          const gl = P.line([[x, 22, gz], [x, 126, gz]]);
          if (gl) line(gl, { stroke: C.basaltLt, lwPx: px(P, .7) });
        }
      }

      // Left wing: projecting dark wooden eaves overhang + fascia + upper arched clerestory windows
      if (s === -1) {
        // Under-eaves shadow band on wall
        const eaveSh = P.poly([[x, 152, COURT_Z0], [x, 152, COURT_Z1], [x, 178, COURT_Z1], [x, 178, COURT_Z0]]);
        if (eaveSh) shape(eaveSh, { fill: 'rgba(26,18,12,.38)', stroke: null });
        // Upper clerestory arched windows
        for (let z = COURT_Z0 + 200; z < COURT_Z1 - 160; z += 160) {
          sideWallArch(P, x, 208, 290, z, z + 64, '#2A231E', C.ochreLt, lw);
        }
        // Projecting wooden eaves roof slope & front fascia
        const eaves = P.poly([[x, 182, COURT_Z0], [x, 182, COURT_Z1], [x + 52, 168, COURT_Z1], [x + 52, 168, COURT_Z0]]);
        if (eaves) shape(eaves, { fill: C.wood, stroke: C.woodDk, lwPx: lw });
        const fascia = P.poly([[x + 52, 160, COURT_Z0], [x + 52, 160, COURT_Z1], [x + 52, 168, COURT_Z1], [x + 52, 168, COURT_Z0]]);
        if (fascia) shape(fascia, { fill: C.woodDk, stroke: C.line, lwPx: lw });
      }
    }
  }

  // ==================== 3D COURTYARD CENTERPIECES ====================

  // Iconic Octagonal Fountain (Bahra) with multi-tone marble panels, turquoise-blue basin & animated water jet
  function courtyardFountain(P, t) {
    const { x, z, r, h } = FOUNTAIN;
    shadow(P, x, z, r * 1.08, .18);

    // Build 8-sided outer rim & inner turquoise basin
    const n = 8, outer = [], inner = [];
    for (let i = 0; i < n; i++) {
      const a = (i + .5) * Math.PI * 2 / n;
      outer.push([x + Math.cos(a) * r, z + Math.sin(a) * r]);
      inner.push([x + Math.cos(a) * (r * .82), z + Math.sin(a) * (r * .82)]);
    }

    // Draw outer vertical marble panels (back-to-front by face depth), subdivided into 3 veined marble slabs each
    const faces = [];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const midX = (outer[i][0] + outer[j][0]) / 2;
      const midZ = (outer[i][1] + outer[j][1]) / 2;
      const nx = midX - x, nz = midZ - z, nl = Math.hypot(nx, nz) || 1;
      // Directional sun shading from upper-left
      const shade = clamp(((-nx / nl) * .55 + (-nz / nl) * .45) * .16, -.16, .16);
      faces.push({ i, j, depth: P.depth(midZ), shade });
    }
    faces.sort((a, b) => b.depth - a.depth);
    const slabCols = [C.marble, C.marblePink, C.marbleWarm];
    for (const f of faces) {
      const [x0, z0] = outer[f.i], [x1, z1] = outer[f.j];
      const q = P.poly([[x0, 0, z0], [x1, 0, z1], [x1, h, z1], [x0, h, z0]]);
      if (!q) continue;
      const baseCol = f.shade >= 0 ? mixCol(C.marble, '#ffffff', f.shade) : mixCol(C.marble, '#3A2C22', -f.shade);
      S(q, { fill: baseCol, lwPx: px(P, 1.1) });
      // Three vertical inlaid marble slab panels per octagonal face
      for (let s = 0; s < 3; s++) {
        const u0 = .06 + s * .30, u1 = u0 + .28;
        const sx0 = lerp(x0, x1, u0), sz0 = lerp(z0, z1, u0);
        const sx1 = lerp(x0, x1, u1), sz1 = lerp(z0, z1, u1);
        const raw = slabCols[(f.i + s) % slabCols.length];
        const col = f.shade >= 0 ? mixCol(raw, '#ffffff', f.shade) : mixCol(raw, '#3A2C22', -f.shade);
        const sub = P.poly([[sx0, 3, sz0], [sx1, 3, sz1], [sx1, h - 4, sz1], [sx0, h - 4, sz0]]);
        if (sub) shape(sub, { fill: col, stroke: rgba(C.line, .35), lwPx: px(P, .7) });
      }
    }

    // Top marble coping rim
    const topOuter = P.poly(outer.map(([ox, oz]) => [ox, h, oz]));
    if (topOuter) S(topOuter, { fill: C.whiteLt, lwPx: px(P, 1.2) });

    // Bright turquoise-blue tiled inner basin rim
    const topInner = P.poly(inner.map(([ix, iz]) => [ix, h - 2, iz]));
    if (topInner) S(topInner, { fill: C.tileBlue, stroke: C.tileBlueDk, lwPx: px(P, 1.3) });

    // Shimmering water surface
    const waterPoly = P.poly(inner.map(([ix, iz]) => [ix * .94 + x * .06, h - 8, iz * .94 + z * .06]));
    if (waterPoly) {
      let yMin = Infinity, yMax = -Infinity;
      for (const pt of waterPoly) { if (pt[1] < yMin) yMin = pt[1]; if (pt[1] > yMax) yMax = pt[1]; }
      shape(waterPoly, {
        fill: linGrad(0, yMin, 0, Math.max(yMin + 1, yMax), [[0, C.waterDk], [.5, C.water], [1, C.waterLt]]),
        stroke: null,
      });
    }

    // Animated concentric water ripples
    for (let k = 0; k < 2; k++) {
      const phase = (t * .55 + k * .5) % 1;
      const rip = P.floorCircle(x, z, r * (.15 + phase * .55), h - 7, 20);
      if (rip) shape(rip, { fill: null, stroke: rgba('#FFFFFF', .42 * (1 - phase)), lwPx: px(P, 1.2) });
    }

    // Central stone spout & animated sparkling water jet
    sprite(P, x, h - 7, z, () => {
      shape([[-14, 0], [14, 0], [10, -18], [-10, -18]], { fill: C.tileBlueDk, stroke: C.line, lwPx: 1.1 });
      shape(ellPts(0, -18, 12, 4.5, 14), { fill: C.tileBlue, stroke: C.line, lwPx: 1 });
      // Water plume
      const jetH = 34 + Math.sin(t * 7) * 4;
      line([[0, -18], [0, -18 - jetH]], { stroke: rgba('#FFFFFF', .88), lwPx: 3 });
      for (const s of [-1, 1]) {
        line([[0, -18 - jetH], [s * 12, -18 - jetH * .65], [s * 22, -4]], {
          stroke: rgba('#DDF6FF', .74), lwPx: 1.8, smooth: .5,
        });
      }
      circle(0, -18 - jetH, 3.2, { fill: rgba('#FFFFFF', .8), stroke: null });
    });
  }

  // Bitter-orange (Naranj) citrus tree in the courtyard garden
  function citrusTree(P, x, z, s = 1) {
    shadow(P, x, z, 72 * s, .22);
    sprite(P, x, 0, z, () => {
      // Trunk & branches
      shape([[-9 * s, 0], [9 * s, 0], [5.5 * s, -98 * s], [-5.5 * s, -98 * s]], { fill: C.trunk, stroke: C.line, lwPx: 1.1 });
      line([[0, -88 * s], [-36 * s, -138 * s]], { stroke: C.trunk, lwPx: 4.5 * s });
      line([[0, -92 * s], [34 * s, -142 * s]], { stroke: C.trunk, lwPx: 4.5 * s });
      // Lush canopy clusters
      const clusters = [
        [-48, -140, 48, 36, C.citrusDk], [50, -142, 50, 38, C.citrusDk],
        [0, -162, 72, 50, C.citrus], [-24, -176, 44, 34, C.citrus],
        [20, -184, 46, 32, C.citrusLt],
      ];
      for (const [cx, cy, rx, ry, col] of clusters) {
        shape(ellPts(cx * s, cy * s, rx * s, ry * s, 16), { fill: col, stroke: C.line, lwPx: 1.1, smooth: true });
      }
      // Small bright bitter-oranges
      for (const [ox, oy] of [[-36, -144], [-10, -172], [22, -158], [46, -138], [6, -138], [-20, -128], [30, -178]]) {
        circle(ox * s, oy * s, 4.4 * s, { fill: C.orange, stroke: C.line, lwPx: .6 });
      }
    });
  }

  // Tall foreground/midground Mediterranean cypress tree
  function cypressTree(P, x, z, s = 1) {
    shadow(P, x, z, 58 * s, .24);
    sprite(P, x, 0, z, () => {
      shape([[-11 * s, 0], [11 * s, 0], [8 * s, -74 * s], [-8 * s, -74 * s]], { fill: C.trunkDk, stroke: C.line, lwPx: 1.1 });
      // Layered organic cypress silhouette
      shape([
        [0, -405 * s], [-18 * s, -345 * s], [-34 * s, -280 * s], [-48 * s, -205 * s], [-54 * s, -125 * s],
        [-44 * s, -68 * s], [44 * s, -68 * s], [54 * s, -125 * s], [48 * s, -205 * s], [34 * s, -280 * s], [18 * s, -345 * s],
      ], {
        fill: linGrad(-52 * s, -340 * s, 52 * s, -70 * s, [[0, C.cypressLt], [.45, C.cypress], [1, C.cypressDk]]),
        stroke: C.line, lwPx: 1.2, smooth: .6,
      });
      // Sunlit foliage tufts on left edge
      for (const [tx, ty, rx, ry] of [[-16, -290, 14, 24], [-26, -210, 18, 28], [-28, -130, 18, 26]]) {
        shape(ellPts(tx * s, ty * s, rx * s, ry * s, 12), { fill: rgba(C.cypressLt, .45), stroke: null, smooth: true });
      }
    });
  }

  // Terracotta planter with boxwood shrub
  function planter(P, x, z) {
    shadow(P, x, z, 22, .16);
    sprite(P, x, 0, z, () => {
      shape([[-16, 0], [16, 0], [20, -24], [-20, -24]], { fill: '#A85C3A', stroke: C.line, lwPx: 1 });
      shape([[-22, -24], [22, -24], [22, -29], [-22, -29]], { fill: '#BD6B46', stroke: C.line, lwPx: .9 });
      shape(ellPts(0, -39, 24, 15, 14), { fill: C.citrus, stroke: C.line, lwPx: 1, smooth: true });
      shape(ellPts(-7, -43, 12, 9, 12), { fill: C.citrusLt, stroke: null, smooth: true });
    });
  }

  // ==================== INTERIOR MODE: DAMASCENE QA'A RECEPTION HALL ====================

  function interiorShell(P) {
    // Dark coffered ajami cedarwood ceiling
    const ceil = P.poly([[-INT_X, INT_H, INT_Z0], [INT_X, INT_H, INT_Z0], [INT_X, INT_H, INT_Z1], [-INT_X, INT_H, INT_Z1]]);
    if (ceil) shape(ceil, { fill: C.ajamiWood, stroke: null });
    for (let z = INT_Z0; z <= INT_Z1; z += 140) {
      const b = P.line([[-INT_X, INT_H, z], [INT_X, INT_H, z]]);
      if (b) line(b, { stroke: C.ajamiGold, lwPx: px(P, 1.4) });
    }
    for (let x = -INT_X + 160; x < INT_X; x += 160) {
      const b = P.line([[x, INT_H, INT_Z0], [x, INT_H, INT_Z1]]);
      if (b) line(b, { stroke: rgba(C.ajamiGold, .45), lwPx: px(P, 1) });
    }

    // Inlaid geometric marble floor
    const fl = P.poly([[-INT_X, 0, INT_Z0], [INT_X, 0, INT_Z0], [INT_X, 0, INT_Z1], [-INT_X, 0, INT_Z1]]);
    if (fl) shape(fl, { fill: C.marble, stroke: null });
    for (let x = -INT_X; x <= INT_X; x += 160) {
      const l = P.line([[x, 0, INT_Z0], [x, 0, INT_Z1]]);
      if (l) line(l, { stroke: rgba(C.basalt, .25), lwPx: px(P, 1) });
    }
    for (let z = INT_Z0; z <= INT_Z1; z += 140) {
      const l = P.line([[-INT_X, 0, z], [INT_X, 0, z]]);
      if (l) line(l, { stroke: rgba(C.basalt, .25), lwPx: px(P, 1) });
    }

    // Side walls with alternating crimson & blue ajami painted wood panels
    for (const s of [-1, 1]) {
      const x = s * INT_X;
      const w = P.poly([[x, 0, INT_Z0], [x, 0, INT_Z1], [x, INT_H, INT_Z1], [x, INT_H, INT_Z0]]);
      if (w) shape(w, { fill: C.ajamiWood, stroke: C.line, lwPx: px(P, 1.2) });
      // Lower marble dado
      const dado = P.poly([[x, 0, INT_Z0], [x, 0, INT_Z1], [x, 42, INT_Z1], [x, 42, INT_Z0]]);
      if (dado) shape(dado, { fill: C.whiteSh, stroke: C.line, lwPx: px(P, 1) });
      let pi = 0;
      for (let z = INT_Z0 + 120; z < INT_Z1 - 80; z += 220) {
        const pan = P.poly([[x, 54, z], [x, 54, z + 150], [x, 290, z + 150], [x, 290, z]]);
        if (pan) shape(pan, { fill: pi % 2 === 0 ? C.ajamiRed : C.ajamiBlue, stroke: C.ajamiGold, lwPx: px(P, 1.6) });
        // Upper stained-glass qamariya panel above each ajami panel
        sideWallArch(P, x, 315, 395, z + 35, z + 115, pi % 2 === 0 ? C.ajamiBlue : C.ajamiGold, C.ajamiGold, px(P, 1.1));
        pi++;
      }
    }

    // North back wall (raised tazar seating platform with crimson-gold diwan & ornate arch)
    if (P.visible(INT_Z1)) {
      P.plane(INT_Z1, () => {
        shape([[-INT_X, 0], [INT_X, 0], [INT_X, -INT_H], [-INT_X, -INT_H]], { fill: C.ajamiWood, stroke: C.line, lwPx: 1.3 });
        // Ablaq lower dado
        ablaqStripes(-INT_X, INT_X, -150, 0, 25);
        // Flanking painted ajami panels
        for (const px0 of [-560, 340]) {
          shape([[px0, -165], [px0 + 220, -165], [px0 + 220, -385], [px0, -385]], {
            fill: C.ajamiRed, stroke: C.ajamiGold, lwPx: 1.8,
          });
          circle(px0 + 110, -275, 42, { fill: C.ajamiBlue, stroke: C.ajamiGold, lwPx: 1.5 });
        }
        // Grand central painted arch niche
        pointedArch(-240, -34, 480, 340, C.ajamiBlue, C.ajamiGold, 3.5);
        pointedArch(-212, -34, 424, 312, rgba(C.ajamiRed, .45), C.ajamiGold, 1.4);
        // Raised tazar platform & crimson diwan sofa cushions
        shape([[-320, 0], [320, 0], [320, -36], [-320, -36]], { fill: C.marbleSh, stroke: C.line, lwPx: 1.2 });
        shape([[-290, -36], [290, -36], [290, -86], [-290, -86]], { fill: C.diwan, stroke: C.diwanGold, lwPx: 1.6 });
        for (let cx = -220; cx <= 220; cx += 110) {
          shape(ellPts(cx, -88, 36, 18, 12), { fill: C.diwanDk, stroke: C.diwanGold, lwPx: 1.1 });
        }
      });
    }

    // South entry wall (visible when looking back with dir: -1)
    if (P.visible(INT_Z0)) {
      P.plane(INT_Z0, () => {
        shape([[-INT_X, 0], [INT_X, 0], [INT_X, -INT_H], [-INT_X, -INT_H]], { fill: C.ajamiWood, stroke: C.line, lwPx: 1.3 });
        ablaqStripes(-INT_X, INT_X, -150, 0, 25);
        // Carved cedarwood entrance portal to the courtyard
        pointedArch(-120, 0, 240, 270, C.wood, C.ajamiGold, 3);
        line([[0, 0], [0, -268]], { stroke: C.woodDk, lwPx: 2 });
        // Flanking symmetrical ajami panels & stained-glass qamariya roundels
        for (const [px0, col] of [[-520, C.ajamiBlue], [-340, C.ajamiRed], [200, C.ajamiRed], [380, C.ajamiBlue]]) {
          shape([[px0, -165], [px0 + 140, -165], [px0 + 140, -340], [px0, -340]], {
            fill: col, stroke: C.ajamiGold, lwPx: 1.5,
          });
          circle(px0 + 70, -385, 26, { fill: C.ajamiGold, stroke: C.whiteLt, lwPx: 1.4 });
        }
      });
    }
  }

  function indoorFountain(P, t) {
    const { x, z, r, h } = INT_FOUNTAIN;
    shadow(P, x, z, r * 1.1, .18);
    const n = 8, outer = [];
    for (let i = 0; i < n; i++) {
      const a = (i + .5) * Math.PI * 2 / n;
      outer.push([x + Math.cos(a) * r, z + Math.sin(a) * r]);
    }
    // Vertical octagonal marble side panels (back-to-front) so the fasqiya sits solidly on the floor
    const faces = [];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const midZ = (outer[i][1] + outer[j][1]) / 2;
      faces.push({ i, j, depth: P.depth(midZ) });
    }
    faces.sort((a, b) => b.depth - a.depth);
    for (const f of faces) {
      const [x0, z0] = outer[f.i], [x1, z1] = outer[f.j];
      const q = P.poly([[x0, 0, z0], [x1, 0, z1], [x1, h, z1], [x0, h, z0]]);
      if (q) S(q, { fill: f.i % 2 === 0 ? C.marble : C.marblePink, lwPx: px(P, 1.1) });
    }
    const base = P.poly(outer.map(([ox, oz]) => [ox, h, oz]));
    if (base) S(base, { fill: C.whiteLt, lwPx: px(P, 1.1) });
    const water = P.poly(outer.map(([ox, oz]) => [ox * .82 + x * .18, h - 3, oz * .82 + z * .18]));
    if (water) shape(water, { fill: C.water, stroke: C.tileBlueDk, lwPx: px(P, 1) });
    // Subtle indoor water ripple
    const phase = (t * .5) % 1;
    const rip = P.floorCircle(x, z, r * (.16 + phase * .48), h - 2.5, 18);
    if (rip) shape(rip, { fill: null, stroke: rgba('#FFFFFF', .38 * (1 - phase)), lwPx: px(P, 1) });
    sprite(P, x, h - 3, z, () => {
      shape([[-8, 0], [8, 0], [5, -10], [-5, -10]], { fill: C.marbleSh, stroke: C.line, lwPx: .9 });
      const jh = 20 + Math.sin(t * 6) * 3;
      line([[0, -10], [0, -10 - jh]], { stroke: rgba('#FFFFFF', .85), lwPx: 2.2 });
    });
  }

  function interiorLantern(P, x, z, t) {
    sprite(P, x, 0, z, () => {
      const sway = Math.sin(t * .7 + z * .01) * 2.5;
      line([[0, -INT_H], [sway, -295]], { stroke: C.woodDk, lwPx: 1.8 });
      circle(sway, -255, 68, {
        fill: radGrad(sway, -255, 8, 68, [[0, rgba(C.glow, .48)], [.5, rgba(C.glow, .18)], [1, rgba(C.glow, 0)]]),
        stroke: null,
      });
      shape([[sway - 14, -295], [sway + 14, -295], [sway + 22, -255], [sway, -236], [sway - 22, -255]], {
        fill: C.brass, stroke: C.line, lwPx: 1.2,
      });
      circle(sway, -258, 7, { fill: C.glow, stroke: null });
    });
  }

  // ==================== DEPTH-SORTED ITEM LIST ====================

  function courtyardItems(P, t) {
    const list = [], add = (za, zb, draw, pri = 0) => list.push({ za, zb, draw, pri });
    add(FOUNTAIN.z - FOUNTAIN.r, FOUNTAIN.z + FOUNTAIN.r, () => courtyardFountain(P, t), 0);
    add(460, 460, () => planter(P, 330, 460), 1);
    add(580, 580, () => planter(P, 330, 580), 1);
    add(700, 700, () => citrusTree(P, 480, 700, 1.05), 0);
    add(540, 540, () => cypressTree(P, 670, 540, 1.15), 0);
    for (const it of list) it.key = Math.max(P.depth(it.za), P.depth(it.zb));
    return list.sort((a, b) => b.key - a.key || a.pri - b.pri);
  }

  function interiorItems(P, t) {
    const list = [], add = (za, zb, draw, pri = 0) => list.push({ za, zb, draw, pri });
    add(INT_FOUNTAIN.z - INT_FOUNTAIN.r, INT_FOUNTAIN.z + INT_FOUNTAIN.r, () => indoorFountain(P, t), 0);
    for (const cz of [240, 560, 880]) add(cz, cz, () => interiorLantern(P, 0, cz, t), 1);
    for (const it of list) it.key = Math.max(P.depth(it.za), P.depth(it.zb));
    return list.sort((a, b) => b.key - a.key || a.pri - b.pri);
  }

  return {
    MARK: { x: 80, z: 360 }, FOUNTAIN, GARDEN, COURT_X,
    back(P, t, o = {}) {
      if (o.interior) {
        interiorShell(P);
        const d = !Number.isFinite(o.splitZ) ? -Infinity : P.depth(o.splitZ);
        for (const it of interiorItems(P, t)) if (it.key > d) it.draw();
        return;
      }
      sky(P, t); northFacade(P, t); southFacade(P, t); doves(P, t, o); courtyardFloor(P); sideWings(P);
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

// Registration for the studio's location browser: named variants, spots, and camera presets (paste-ready for scene code).
LOCATIONS.al_azm_palace = Object.assign(alAzmPalace, {
  variants: {
    Courtyard: { interior: false },
    "Qa'a Interior": { interior: true },
  },
  spots: {
    'Courtyard · by the Fountain': { x: 80, y: 0, z: 360 },
    'Courtyard · centre': { x: 0, y: 0, z: 620 },
    'By the Bitter-Orange Tree': { x: 260, y: 0, z: 720 },
    'Main Arcade steps': { x: 0, y: 0, z: 1080 },
    'Salamlek Iwan': { x: 0, y: 0, z: -480 },
    'Interior Qa\'a · by the Fasqiya': { x: 0, y: 0, z: 280 },
    'Interior Qa\'a · Diwan': { x: 0, y: 0, z: 920 },
  },
  cameras: {
    'Wide · Courtyard & Arcade': { x: 40, y: 165, z: -180, f: 840, hy: 585, dir: 1 },
    'Close · Octagonal Fountain': { x: -40, y: 135, z: -40, f: 920, hy: 605, dir: 1 },
    'Reverse · Salamlek Iwan': { x: 0, y: 165, z: 200, f: 840, hy: 580, dir: -1 },
    'Wide · Arcade Gallery': { x: 0, y: 155, z: 540, f: 860, hy: 575, dir: 1 },
    'Qa\'a · Reception Hall': { x: 0, y: 160, z: -120, f: 860, hy: 560, dir: 1 },
  },
});
