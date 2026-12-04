// locations/damascus_airport/damascus_airport.js: Damascus International Airport (DAM · مطار دمشق الدولي).
//
// A 3D perspective set (engine/persp.js) for the sunlit Arrivals Hall of Damascus International Airport:
//   Looking forward (dir: 1, toward +Z): gleaming cream terrazzo concourse with Damascene 8-point star inlays,
//   soaring arched ceiling trusses with warm cedar slats and pendant globes, a panoramic glass curtain wall
//   overlooking a parked airliner on the tarmac with palm trees and Mount Qasioun on the horizon, an animated
//   Baggage Claim carousel (Belt 2) with rolling suitcases on the left, a glowing bilingual Arrivals flight board
//   & Welcome Desk on the right, and a festive overhead "WELCOME TO DAMASCUS · أهلاً بكم في دمشق" sign.
//   Looking back (dir: -1, toward -Z): sunlit Arrivals Exit glass sliding doors framed in warm Damascene limestone
//   and ablaq columns, opening toward outdoor palm trees and waiting taxis/microbuses.
//
//   damascusAirport.back(P, t, o)   sky, tarmac, ceiling, walls, floor, carousel, boards & items > o.splitZ.
//   damascusAirport.front(P, t, o)  columns, potted palms, welcome stanchions & luggage carts <= o.splitZ.
// o: { splitZ, toZ, sunset: 0..1 (default 0) }.

const damascusAirport = (() => {
  const HALL_X = 680, HALL_Z0 = -520, HALL_Z1 = 1400, WALL_H = 420, VAULT_H = 540;

  const C = {
    // Daylight & golden sunset sky
    skyTop: '#3C9AD9', skyMid: '#9FD6F5', skyLo: '#F3ECE0',
    sunTop: '#3A4B7A', sunMid: '#D97B66', sunLo: '#FFE0A3',
    hill: '#C9B199', hillSh: '#A88E7A', tarmac: '#A5A19C', tarmacLine: '#EFE7D2',
    // Interior walls, ceiling & terrazzo floor
    floor: '#EAE0CE', floorLt: '#F6EFE0', floorDk: '#D4C5AE', floorLine: '#B8A68E',
    starGold: '#C89B4B', starTeal: '#2D7D7A', starCream: '#F8F2E4',
    wall: '#F3E9D8', wallSh: '#DED0B8', stone: '#CFAF82', basalt: '#48403A',
    cedar: '#7A4E2D', cedarLt: '#9E6A40', cedarDk: '#4E2F1A',
    steel: '#687688', steelLt: '#A5B3C4', steelDk: '#3B4654',
    glass: '#BCE4F7', glassHi: '#FFFFFF',
    // Signage, brass & greenery
    signBg: '#1C5B5A', signBorder: '#E5BC64', signText: '#FFF9E8', signGold: '#FFD97A',
    boardBg: '#1B2532', boardText: '#FFE484', boardGreen: '#68E29B',
    brass: '#C9963A', brassLt: '#F4D47A', glow: '#FFF0B8',
    flagGreen: '#137A3E', flagWhite: '#FFFFFF', flagBlack: '#1E1D21', flagRed: '#CE1126',
    palm: '#488A46', palmLt: '#6DB360', palmDk: '#2E5E30', trunk: '#8C623D',
    line: '#362B28',
  };

  const S = (pts, o) => shape(pts, { stroke: C.line, lwPx: 1.1, ...o });
  const px = (P, w) => clamp(w * P.cam.f / 1000, .6, 4.2);

  function sprite(P, x, y, z, fn) {
    if (!P.visible(z)) return;
    const [sx, sy, k] = P.p(x, y, z);
    X.save(); X.translate(sx, sy); X.scale(k, k); fn(k); X.restore();
  }

  function shadow(P, x, z, rx, rz = rx * .6, a = .18) {
    const q = [];
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * TAU;
      q.push([x + Math.cos(ang) * rx, .3, z + Math.sin(ang) * rz]);
    }
    const s = P.poly(q);
    if (s) shape(s, { fill: `rgba(42,32,26,${a})`, stroke: null });
  }

  const archPt = (u, z) => {
    const a = Math.PI - u * Math.PI;
    return [Math.cos(a) * HALL_X, WALL_H + Math.sin(a) * (VAULT_H - WALL_H), z];
  };

  // ==================== FAR GLASS CURTAIN WALL: TARMAC, AIRLINER & MOUNT QASIOUN (+Z) ====================

  function tarmacFacade(P, t, sun) {
    if (!P.visible(HALL_Z1)) return;
    P.plane(HALL_Z1, () => {
      // Sky gradient visible through panoramic terminal glass
      const skyTop = mixCol(C.skyTop, C.sunTop, sun);
      const skyMid = mixCol(C.skyMid, C.sunMid, sun);
      const skyLo = mixCol(C.skyLo, C.sunLo, sun);
      shape([[-HALL_X, 0], [HALL_X, 0], [HALL_X, -VAULT_H], [-HALL_X, -VAULT_H]], {
        fill: linGrad(0, -VAULT_H, 0, -90, [[0, skyTop], [.55, skyMid], [1, skyLo]]),
        stroke: null,
      });

      // Soft glowing sun disc & drifting clouds
      const sunY = lerp(-360, -175, sun);
      circle(320, sunY, 52, { fill: rgba('#FFF6CE', .35), stroke: null });
      circle(320, sunY, 28, { fill: '#FFFCE6', stroke: null });
      for (let i = 0; i < 5; i++) {
        const cx = ((i * 310 + t * (10 + i * 2) + 800) % 1560) - 780;
        const cy = -310 - (i % 3) * 58;
        const clCol = sun > .4 ? rgba('#FFE6CC', .72) : 'rgba(255,255,255,.82)';
        ellipse(cx, cy, 88, 22, { fill: clCol, stroke: null });
        ellipse(cx - 34, cy - 10, 48, 18, { fill: clCol, stroke: null });
        ellipse(cx + 38, cy - 8, 52, 16, { fill: clCol, stroke: null });
      }

      // Distant Mount Qasioun / Damascus desert hills silhouette
      const hCol = mixCol(C.hill, '#9C6D64', sun);
      const hSh = mixCol(C.hillSh, '#764F54', sun);
      shape([
        [-HALL_X, -95], [-520, -155], [-260, -198], [40, -218], [310, -182], [540, -148], [HALL_X, -110],
        [HALL_X, -82], [-HALL_X, -82],
      ], { fill: hCol, stroke: null, smooth: .35 });
      shape([
        [-HALL_X, -88], [-380, -125], [-90, -152], [220, -138], [490, -118], [HALL_X, -92],
        [HALL_X, -76], [-HALL_X, -76],
      ], { fill: hSh, stroke: null, smooth: .3 });

      // Airport tarmac apron & runway markings
      shape([[-HALL_X, 0], [HALL_X, 0], [HALL_X, -86], [-HALL_X, -86]], {
        fill: linGrad(0, -86, 0, 0, [[0, mixCol(C.tarmac, '#8C7B72', sun)], [1, '#C5BDB2']]),
        stroke: null,
      });
      line([[-HALL_X, -42], [HALL_X, -42]], { stroke: rgba(C.tarmacLine, .65), lwPx: 2.5, dash: [28, 18] });

      // Distant airport control tower on the far left
      shape([[-560, -86], [-526, -86], [-530, -210], [-556, -210]], { fill: '#E4DACB', stroke: C.line, lwPx: 1 });
      shape([[-572, -210], [-514, -210], [-508, -238], [-578, -238]], { fill: '#5B7D96', stroke: C.line, lwPx: 1.1 });
      shape([[-582, -238], [-504, -238], [-512, -252], [-574, -252]], { fill: '#D8CEBE', stroke: C.line, lwPx: 1 });
      line([[-543, -252], [-543, -282]], { stroke: C.steelDk, lwPx: 1.4 });
      circle(-543, -284, 3.5, { fill: '#FF5D5D', stroke: null });

      // Parked white & gold airliner outside the panoramic glass (gentle subtle heat/beacon blink)
      X.save();
      X.translate(95, -94);
      // Shadow under plane
      ellipse(0, 12, 235, 16, { fill: 'rgba(34,28,24,.22)', stroke: null });
      // Far wing
      shape([[-65, -24], [65, -24], [125, -56], [42, -46]], { fill: '#C8D3DC', stroke: C.line, lwPx: 1 });
      // Tall tail fin with warm Damascene teal & gold livery
      shape([[152, -42], [218, -42], [254, -142], [202, -142]], { fill: C.signBg, stroke: C.line, lwPx: 1.3 });
      shape([[182, -62], [228, -62], [244, -108], [198, -108]], { fill: C.signBorder, stroke: null });
      // Stylized 8-point Damascene star on tail
      shape(starPts(215, -92, 16, .48, 8), { fill: '#FFF7DE', stroke: null });
      // Fuselage
      const fuse = [
        [-238, -22], [-192, -48], [168, -50], [238, -36], [242, -20],
        [184, -8], [-184, -8], [-228, -12],
      ];
      shape(fuse, {
        fill: linGrad(0, -52, 0, -6, [[0, '#FFFFFF'], [.62, '#F0F3F6'], [1, '#C5CFD8']]),
        stroke: C.line, lwPx: 1.4, smooth: .22,
      });
      // Gold & teal fuselage stripe
      line([[-185, -22], [212, -24]], { stroke: C.signBg, lwPx: 3.5 });
      line([[-185, -18], [212, -20]], { stroke: C.signBorder, lwPx: 2 });
      // Cockpit & cabin windows
      shape([[-214, -32], [-186, -42], [-174, -34], [-196, -28]], { fill: '#2B3E52', stroke: null });
      for (let wx = -148; wx <= 148; wx += 18) {
        ellipse(wx, -34, 4.2, 5.2, { fill: '#3A5872', stroke: null });
      }
      // Near wing & engine pod
      shape([[-48, -20], [58, -18], [-128, 4], [-152, -2]], { fill: '#DCE4EC', stroke: C.line, lwPx: 1.2 });
      ellipse(-38, -6, 28, 12, { fill: '#8F9CAA', stroke: C.line, lwPx: 1.1 });
      ellipse(-56, -6, 8, 10, { fill: '#2E3945', stroke: null });
      // Landing gear
      for (const gx of [-152, -8, 16]) {
        line([[gx, -8], [gx, 10]], { stroke: C.steelDk, lwPx: 2.5 });
        circle(gx, 11, 5.5, { fill: '#2E2A2A', stroke: null });
      }
      // Blinking tail/wing beacon
      if (Math.sin(t * 4.2) > .45) {
        circle(228, -142, 6, { fill: '#FF5252', stroke: null });
      }
      X.restore();

      // Jetbridge connecting terminal to aircraft
      shape([[-360, -142], [-95, -112], [-95, -76], [-360, -96]], {
        fill: '#D9E1E8', stroke: C.line, lwPx: 1.2,
      });
      for (let jx = -330; jx <= -130; jx += 40) {
        shape([[jx, -118], [jx + 22, -115], [jx + 22, -96], [jx, -98]], { fill: '#6FA3C2', stroke: null });
      }
      line([[-235, -88], [-235, -32]], { stroke: C.steelDk, lwPx: 5 });

      // Outdoor palm silhouettes flanking tarmac edges
      for (const [px0, sc] of [[-465, .75], [-405, .62], [495, .78], [565, .66]]) {
        X.save();
        X.translate(px0, -78);
        X.scale(sc, sc);
        shape([[-6, 0], [6, 0], [4, -95], [-4, -95]], { fill: C.trunk, stroke: null });
        for (let f = 0; f < 6; f++) {
          const ang = -Math.PI + (f / 5) * Math.PI;
          const tipX = Math.cos(ang) * 58, tipY = -95 + Math.sin(ang) * 28 + 18;
          line([[0, -95], [tipX * .55, -108], [tipX, tipY]], { stroke: C.palm, lwPx: 6, smooth: true });
        }
        X.restore();
      }

      // Subtle diagonal glass reflections
      shape([[-520, -VAULT_H], [-360, -VAULT_H], [-580, 0], [-680, 0]], { fill: 'rgba(255,255,255,.11)', stroke: null });
      shape([[110, -VAULT_H], [220, -VAULT_H], [-30, 0], [-140, 0]], { fill: 'rgba(255,255,255,.09)', stroke: null });

      // Curtain wall steel mullions & warm stone lower knee-wall
      shape([[-HALL_X, 0], [HALL_X, 0], [HALL_X, -42], [-HALL_X, -42]], {
        fill: linGrad(0, -42, 0, 0, [[0, C.stone], [1, C.wallSh]]),
        stroke: C.line, lwPx: 1.2,
      });
      for (let gx = -560; gx <= 560; gx += 140) {
        shape([[gx - 5, -42], [gx + 5, -42], [gx + 5, -VAULT_H], [gx - 5, -VAULT_H]], {
          fill: C.steel, stroke: C.steelDk, lwPx: .8,
        });
      }
      for (const gy of [-160, -295, -415]) {
        line([[-HALL_X, gy], [HALL_X, gy]], { stroke: C.steel, lwPx: 4 });
      }
    });
  }

  // ==================== REVERSE END: ARRIVALS EXIT SLIDING DOORS (-Z, dir: -1) ====================

  function exitFacade(P, sun) {
    if (!P.visible(HALL_Z0)) return;
    P.plane(HALL_Z0, () => {
      shape([[-HALL_X, 0], [HALL_X, 0], [HALL_X, -VAULT_H], [-HALL_X, -VAULT_H]], {
        fill: linGrad(0, -VAULT_H, 0, 0, [[0, C.wallSh], [.5, C.wall], [1, C.stone]]),
        stroke: null,
      });
      // Warm Damascene ablaq stone pilasters framing the glass exit
      for (const sx of [-420, -250, 250, 420]) {
        shape([[sx - 28, 0], [sx + 28, 0], [sx + 28, -WALL_H], [sx - 28, -WALL_H]], {
          fill: C.wall, stroke: C.line, lwPx: 1.1,
        });
        for (let y = -36; y > -WALL_H; y -= 48) {
          shape([[sx - 28, y], [sx + 28, y], [sx + 28, y - 16], [sx - 28, y - 16]], {
            fill: C.basalt, stroke: null, alpha: .62,
          });
        }
      }
      // Sunny exterior glimpse through glass sliding doors
      shape([[-220, 0], [220, 0], [220, -245], [-220, -245]], {
        fill: linGrad(0, -245, 0, 0, [
          [0, mixCol(C.skyMid, C.sunMid, sun)],
          [.6, mixCol(C.skyLo, C.sunLo, sun)],
          [1, '#DDD2BE'],
        ]),
        stroke: C.steelDk, lwPx: 2.2,
      });
      for (const dx of [-110, 0, 110]) line([[dx, 0], [dx, -245]], { stroke: C.steel, lwPx: 3.5 });
      line([[-220, -125], [220, -125]], { stroke: C.steel, lwPx: 2.5 });

      // Bilingual EXIT / خروج sign above sliding doors
      shape([[-155, -268], [155, -268], [155, -328], [-155, -328]], {
        fill: C.signBg, stroke: C.signBorder, lwPx: 2.5,
      });
      X.save();
      X.scale(P.dir, 1);
      X.font = `700 22px ${FONT_TALK}`;
      X.textAlign = 'center';
      X.textBaseline = 'middle';
      X.fillStyle = C.signGold;
      X.fillText('خروج · TO DAMASCUS', 0, -298);
      X.restore();
    });
  }

  // ==================== FLOOR: DAMASCENE STAR-INLAID TERRAZZO ====================

  function hallFloor(P, sun) {
    const fl = P.poly([[-HALL_X, 0, HALL_Z0], [HALL_X, 0, HALL_Z0], [HALL_X, 0, HALL_Z1], [-HALL_X, 0, HALL_Z1]]);
    if (fl) shape(fl, {
      fill: linGrad(0, P.cam.hy, 0, H, [
        [0, mixCol(C.floorLt, '#F6DEC4', sun * .35)],
        [.55, C.floor],
        [1, C.floorDk],
      ]),
      stroke: null,
    });

    // Subtle terrazzo tile grid lines
    for (let z = -360; z <= 1320; z += 120) {
      const ln = P.line([[-HALL_X, 0, z], [HALL_X, 0, z]]);
      if (ln) line(ln, { stroke: rgba(C.floorLine, .36), lwPx: px(P, .9) });
    }
    for (let x = -540; x <= 540; x += 180) {
      const ln = P.line([[x, 0, HALL_Z0], [x, 0, HALL_Z1]]);
      if (ln) line(ln, { stroke: rgba(C.floorLine, .28), lwPx: px(P, .85) });
    }

    // Central Damascene walkway runner with teal border & inlaid 8-point stars
    const runner = P.poly([[-165, .2, HALL_Z0], [165, .2, HALL_Z0], [165, .2, HALL_Z1], [-165, .2, HALL_Z1]]);
    if (runner) shape(runner, { fill: rgba(C.starCream, .52), stroke: null });
    for (const sx of [-165, 165]) {
      const band = P.poly([[sx - 8, .3, HALL_Z0], [sx + 8, .3, HALL_Z0], [sx + 8, .3, HALL_Z1], [sx - 8, .3, HALL_Z1]]);
      if (band) shape(band, { fill: rgba(C.starTeal, .55), stroke: null });
    }
    for (let z = -120; z <= 1160; z += 260) {
      const outer = [];
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU;
        const r = i % 2 === 0 ? 54 : 28;
        outer.push([Math.cos(a) * r, .35, z + Math.sin(a) * r]);
      }
      const sp = P.poly(outer);
      if (sp) shape(sp, { fill: rgba(C.starGold, .28), stroke: rgba(C.starTeal, .45), lwPx: px(P, 1) });
      const inner = P.floorCircle(0, z, 18, .4, 12);
      if (inner) shape(inner, { fill: rgba(C.starTeal, .24), stroke: null });
    }
  }

  // ==================== VAULTED CEILING & WARM CEDAR SLATS ====================

  function hallCeiling(P, t) {
    const segs = 12;
    for (let i = 0; i < segs; i++) {
      const u0 = i / segs, u1 = (i + 1) / segs;
      const p00 = archPt(u0, HALL_Z0), p10 = archPt(u1, HALL_Z0);
      const p11 = archPt(u1, HALL_Z1), p01 = archPt(u0, HALL_Z1);
      const q = P.poly([p00, p10, p11, p01]);
      if (!q) continue;
      // Central skylight ribbon vs warm cedar-clad side vaults
      const isSky = i >= 4 && i <= 7;
      const fill = isSky
        ? 'rgba(222,243,255,.88)'
        : (i % 2 === 0 ? C.cedar : C.cedarLt);
      shape(q, { fill, stroke: rgba(C.cedarDk, .4), lwPx: px(P, .9) });
    }

    // Structural arched steel ceiling ribs
    for (let z = -340; z <= 1340; z += 210) {
      const pts = [];
      for (let i = 0; i <= 16; i++) pts.push(archPt(i / 16, z));
      const rib = P.line(pts);
      if (rib) line(rib, { stroke: C.steelDk, lwPx: px(P, 3.6) });
    }

    // Suspended warm brass globe pendant lamps along the hall
    for (let z = -120; z <= 1140; z += 240) {
      for (const lx of [-240, 240]) {
        const topY = WALL_H + 86;
        const rod = P.line([[lx, topY, z], [lx, topY - 58, z]]);
        if (rod) line(rod, { stroke: C.steelDk, lwPx: px(P, 1.5) });
        sprite(P, lx, topY - 68, z, () => {
          circle(0, 0, 26, { fill: rgba(C.glow, .28), stroke: null });
          circle(0, 0, 12, { fill: '#FFFDF2', stroke: C.brass, lwPx: 1.5 });
        });
      }
    }
  }

  // ==================== SIDE WALLS: MOSAIC MURAL (LEFT) & FLIGHT BOARD / DESK (RIGHT) ====================

  function sideWalls(P, t) {
    for (const sd of [-1, 1]) {
      const x = sd * HALL_X;
      // Lower sandstone wall & upper clerestory panel
      const wall = P.poly([[x, 0, HALL_Z0], [x, 0, HALL_Z1], [x, WALL_H, HALL_Z1], [x, WALL_H, HALL_Z0]]);
      if (wall) shape(wall, { fill: sd < 0 ? C.wall : C.wallSh, stroke: C.line, lwPx: px(P, 1.1) });

      // Decorative horizontal Damascene ablaq wainscot stripe
      const wain = P.poly([[x, 0, HALL_Z0], [x, 0, HALL_Z1], [x, 86, HALL_Z1], [x, 86, HALL_Z0]]);
      if (wain) shape(wain, { fill: C.stone, stroke: rgba(C.line, .4), lwPx: px(P, .9) });
      const stripe = P.poly([[x, 86, HALL_Z0], [x, 86, HALL_Z1], [x, 102, HALL_Z1], [x, 102, HALL_Z0]]);
      if (stripe) shape(stripe, { fill: C.signBg, stroke: null });
      const goldBand = P.poly([[x, 102, HALL_Z0], [x, 102, HALL_Z1], [x, 108, HALL_Z1], [x, 108, HALL_Z0]]);
      if (goldBand) shape(goldBand, { fill: C.signBorder, stroke: null });

      // Upper warm clerestory windows
      for (let z = -280; z <= 1120; z += 280) {
        const win = P.poly([[x, 285, z], [x, 285, z + 210], [x, 385, z + 210], [x, 385, z]]);
        if (win) shape(win, { fill: rgba(C.glass, .72), stroke: C.steel, lwPx: px(P, 1.4) });
      }
    }

    // LEFT WALL: Damascene Welcome Mural ("DAMASCUS — OLDEST LIVING CITY")
    const xL = -HALL_X + 2;
    const muralFrame = P.poly([[xL, 126, 200], [xL, 126, 780], [xL, 268, 780], [xL, 268, 200]]);
    if (muralFrame) shape(muralFrame, { fill: '#215B5B', stroke: C.signBorder, lwPx: px(P, 2.2) });
    // Stylized golden Umayyad domes & jasmine stars painted on the mural
    for (const [mz, r] of [[340, 28], [490, 40], [640, 28]]) {
      const dome = P.poly([[xL + 1, 146, mz - r], [xL + 1, 146, mz + r], [xL + 1, 146 + r * 1.15, mz]]);
      if (dome) shape(dome, { fill: rgba(C.signGold, .78), stroke: null, smooth: .5 });
    }
    for (const mz of [270, 415, 565, 710]) {
      const p1 = P.p(xL + 2, 232, mz);
      if (P.visible(mz)) {
        circle(p1[0], p1[1], clamp(7 * p1[2], 1.5, 10), { fill: '#FFF6D6', stroke: null });
      }
    }

    // RIGHT WALL: Glowing Arrivals Flight Information Board
    const xR = HALL_X - 2;
    const board = P.poly([[xR, 140, 320], [xR, 140, 860], [xR, 266, 860], [xR, 266, 320]]);
    if (board) shape(board, { fill: C.boardBg, stroke: C.steelLt, lwPx: px(P, 2.2) });
    // Illuminated flight status rows
    for (let r = 0; r < 5; r++) {
      const ry = 244 - r * 22;
      const rowBar = P.line([[xR - 1, ry, 348], [xR - 1, ry, 680]]);
      if (rowBar) line(rowBar, { stroke: r === 0 ? C.boardGreen : rgba(C.boardText, .82), lwPx: px(P, 2.2) });
      const statusDot = P.line([[xR - 1, ry, 720], [xR - 1, ry, 830]]);
      const blink = r === 0 && Math.sin(t * 5) > 0;
      if (statusDot) line(statusDot, { stroke: r === 0 ? (blink ? '#B6FFD2' : C.boardGreen) : '#7CC8F8', lwPx: px(P, 2.6) });
    }
  }

  // ==================== ANIMATED BAGGAGE CLAIM CAROUSEL (LEFT SIDE) ====================

  function baggageCarousel(P, t) {
    const cx = -360, cz0 = 260, cz1 = 760, rx = 110, h = 28;
    // Carousel base plinth
    const basePts = [];
    for (let i = 0; i <= 12; i++) {
      const a = Math.PI + (i / 12) * Math.PI;
      basePts.push([cx + Math.cos(a) * rx, 0, cz0 + Math.sin(a) * 65]);
    }
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * Math.PI;
      basePts.push([cx + Math.cos(a) * rx, 0, cz1 + Math.sin(a) * 65]);
    }
    const base = P.poly(basePts);
    if (base) shape(base, { fill: C.steelDk, stroke: C.line, lwPx: px(P, 1.2) });

    // Top rubber conveyor belt
    const topPts = basePts.map(([x, , z]) => [x, h, z]);
    const top = P.poly(topPts);
    if (top) shape(top, { fill: '#454C56', stroke: C.steelLt, lwPx: px(P, 1.5) });

    // Inner metallic island core
    const islandPts = basePts.map(([x, , z]) => [lerp(cx, x, .55), h + 14, lerp((cz0 + cz1) * .5, z, .66)]);
    const island = P.poly(islandPts);
    if (island) shape(island, { fill: '#D5DEE6', stroke: C.steel, lwPx: px(P, 1.1) });

    // Animated rolling suitcases gliding around the conveyor loop!
    const bags = [
      { col: '#E85D75', trim: '#FFD1DC', w: 32, h: 26 },
      { col: '#3A9BD5', trim: '#BFE4FA', w: 36, h: 28 },
      { col: '#F2AE3D', trim: '#FFF0B8', w: 30, h: 24 },
      { col: '#56A868', trim: '#C8F0CF', w: 34, h: 25 },
      { col: '#9B65B8', trim: '#E5CEF2', w: 31, h: 26 },
    ];
    const items = bags.map((b, i) => {
      const u = frac(t * .09 + i / bags.length);
      const ang = u * TAU;
      const bx = cx + Math.cos(ang) * (rx * .82);
      const bz = (cz0 + cz1) * .5 + Math.sin(ang) * ((cz1 - cz0) * .48);
      return { ...b, bx, bz, depth: P.depth(bz) };
    }).sort((a, b) => b.depth - a.depth);

    for (const b of items) {
      sprite(P, b.bx, h + 4, b.bz, () => {
        shape([[-b.w / 2, 0], [b.w / 2, 0], [b.w / 2, -b.h], [-b.w / 2, -b.h]], {
          fill: b.col, stroke: C.line, lwPx: 1.5, smooth: .12,
        });
        line([[-b.w * .24, 0], [-b.w * .24, -b.h]], { stroke: b.trim, lwPx: 2.2 });
        line([[b.w * .24, 0], [b.w * .24, -b.h]], { stroke: b.trim, lwPx: 2.2 });
        shape([[-8, -b.h], [8, -b.h], [8, -b.h - 7], [-8, -b.h - 7]], {
          fill: null, stroke: C.steelDk, lwPx: 2,
        });
      });
    }

    // Belt 2 overhead pole sign
    sprite(P, cx, h + 14, (cz0 + cz1) * .5, () => {
      line([[0, 0], [0, -108]], { stroke: C.steel, lwPx: 4 });
      shape([[-52, -108], [52, -108], [52, -148], [-52, -148]], {
        fill: C.signBg, stroke: C.signBorder, lwPx: 2.2, smooth: .1,
      });
      X.font = `700 18px ${FONT_TALK}`;
      X.textAlign = 'center';
      X.textBaseline = 'middle';
      X.fillStyle = C.signGold;
      X.fillText('BELT 2', 0, -128);
    });
  }

  // ==================== OVERHEAD BILINGUAL WELCOME SIGN ====================

  function welcomeBanner(P, z) {
    if (!P.visible(z)) return;
    const topY = WALL_H + 85;
    for (const hx of [-225, 225]) {
      const rod = P.line([[hx, topY, z], [hx, 348, z]]);
      if (rod) line(rod, { stroke: C.steelDk, lwPx: px(P, 2) });
    }
    P.plane(z, () => {
      // Main festive teal-and-gold Damascene banner
      shape([[-285, -348], [285, -348], [285, -264], [-285, -264]], {
        fill: C.signBg, stroke: C.signBorder, lwPx: 3.2, smooth: .06,
      });
      shape([[-273, -338], [273, -338], [273, -274], [-273, -274]], {
        fill: null, stroke: rgba(C.signGold, .55), lwPx: 1.2,
      });
      // Decorative Damascene 8-point stars flanking the text
      for (const sx of [-242, 242]) {
        shape(starPts(sx, -306, 18, .48, 8), { fill: C.signGold, stroke: C.line, lwPx: .9 });
      }
      X.save();
      X.scale(P.dir, 1);
      X.textAlign = 'center';
      X.textBaseline = 'middle';
      X.font = `700 26px ${FONT_TALK}`;
      X.fillStyle = C.signGold;
      X.fillText('أهلاً بكم في دمشق', 0, -320);
      X.font = `700 22px ${FONT_TALK}`;
      X.fillStyle = C.signText;
      X.fillText('WELCOME TO DAMASCUS · DAM', 0, -290);
      X.restore();
    });
  }

  // ==================== DEPTH-SORTED FOREGROUND PROPS ====================

  function pottedPalm(P, x, z, sc = 1) {
    shadow(P, x, z, 36 * sc, 24 * sc, .2);
    sprite(P, x, 0, z, () => {
      X.scale(sc, sc);
      // Carved sandstone Damascene planter
      shape([[-26, 0], [26, 0], [32, -46], [-32, -46]], {
        fill: linGrad(-30, -46, 30, 0, [[0, C.wall], [.55, C.stone], [1, '#A6885E']]),
        stroke: C.line, lwPx: 1.4,
      });
      shape([[-35, -44], [35, -44], [35, -54], [-35, -54]], { fill: C.wall, stroke: C.line, lwPx: 1.3 });
      shape(starPts(0, -23, 11, .48, 8), { fill: C.signBg, stroke: null });
      // Trunk
      shape([[-7, -54], [7, -54], [5, -135], [-5, -135]], { fill: C.trunk, stroke: C.line, lwPx: 1.2 });
      // Lush arching palm fronds
      const fronds = [[-78, -112], [-56, -162], [-22, -184], [22, -184], [56, -162], [78, -112]];
      for (const [fx, fy] of fronds) {
        const mx = fx * .5, my = Math.min(fy, -135) - 18;
        line([[0, -134], [mx, my], [fx, fy]], { stroke: C.palmDk, lwPx: 10, smooth: true });
        line([[0, -134], [mx, my - 2], [fx, fy - 2]], { stroke: C.palmLt, lwPx: 5.5, smooth: true });
      }
    });
  }

  function terminalColumn(P, x, z) {
    shadow(P, x, z, 36, 26, .18);
    sprite(P, x, 0, z, () => {
      shape([[-24, 0], [24, 0], [20, -WALL_H], [-20, -WALL_H]], {
        fill: linGrad(-24, 0, 24, 0, [[0, C.wall], [.45, '#FFFBF2'], [1, C.wallSh]]),
        stroke: C.line, lwPx: 1.4,
      });
      // Subtle ablaq accent band & brass collar
      shape([[-24, -18], [24, -18], [24, 0], [-24, 0]], { fill: C.basalt, stroke: C.line, lwPx: 1.2 });
      shape([[-22, -94], [22, -94], [22, -82], [-22, -82]], { fill: C.brass, stroke: C.line, lwPx: 1 });
    });
  }

  function welcomeDesk(P, x, z) {
    shadow(P, x, z, 72, 34, .2);
    sprite(P, x, 0, z, () => {
      shape([[-68, 0], [68, 0], [68, -62], [-68, -62]], {
        fill: linGrad(-68, -62, 68, 0, [[0, C.cedarLt], [1, C.cedarDk]]),
        stroke: C.line, lwPx: 1.5,
      });
      shape([[-74, -60], [74, -60], [74, -70], [-74, -70]], { fill: C.wall, stroke: C.line, lwPx: 1.3 });
      shape([[-46, -46], [46, -46], [46, -16], [-46, -16]], { fill: C.signBg, stroke: C.signBorder, lwPx: 1.6 });
      X.font = `700 16px ${FONT_TALK}`;
      X.textAlign = 'center';
      X.textBaseline = 'middle';
      X.fillStyle = C.signGold;
      X.fillText('INFO · استعلامات', 0, -31);
    });
  }

  // Ceremonial indoor Syrian Flag (green-white-black tricolor with three red five-pointed stars) on a brass flagpole
  function syrianFlag(P, x, z, t, dir = 1) {
    shadow(P, x, z, 28, 18, .22);
    sprite(P, x, 0, z, () => {
      // Polished marble & brass pedestal base
      shape([[-22, 0], [22, 0], [18, -14], [-18, -14]], {
        fill: linGrad(-20, -14, 20, 0, [[0, '#FFFDF6'], [.5, C.wall], [1, C.stone]]),
        stroke: C.line, lwPx: 1.3,
      });
      shape([[-14, -14], [14, -14], [10, -24], [-10, -24]], { fill: C.brass, stroke: C.line, lwPx: 1.1 });

      // Tall brass flagpole & golden spear/orb finial
      shape([[-3, -24], [3, -24], [2.4, -242], [-2.4, -242]], {
        fill: linGrad(-3, 0, 3, 0, [[0, C.brassLt], [.5, C.brass], [1, '#8D6420']]),
        stroke: C.line, lwPx: 1,
      });
      circle(0, -248, 6.5, { fill: C.brassLt, stroke: C.line, lwPx: 1.1 });

      // Gently rippling Syrian flag cloth (top green, middle white with 3 red stars, bottom black)
      const fw = 104, fh = 66, topY = -234, segs = 10;
      const waveY = (u) => Math.sin(u * 5.2 - t * 2.8 + x * .01) * 4.5 * u + u * 6.5;
      const bandPoly = (v0, v1) => {
        const pts = [];
        for (let i = 0; i <= segs; i++) {
          const u = i / segs;
          pts.push([dir * (3 + u * fw), topY + v0 * fh + waveY(u)]);
        }
        for (let i = segs; i >= 0; i--) {
          const u = i / segs;
          pts.push([dir * (3 + u * fw), topY + v1 * fh + waveY(u)]);
        }
        return pts;
      };

      const fullCloth = bandPoly(0, 1);
      shape(bandPoly(0, 1 / 3), { fill: C.flagGreen, stroke: null });
      shape(bandPoly(1 / 3, 2 / 3), { fill: C.flagWhite, stroke: null });
      shape(bandPoly(2 / 3, 1), { fill: C.flagBlack, stroke: null });

      // Three crisp red 5-pointed stars centered along the white stripe
      for (const su of [.25, .5, .75]) {
        const sx = dir * (3 + su * fw);
        const sy = topY + .5 * fh + waveY(su);
        shape(starPts(sx, sy, 8.2, .4, 5), { fill: C.flagRed, stroke: null });
      }

      // Subtle cloth ripple shading & crisp outer border
      X.save();
      tracePath(fullCloth, true, false);
      X.clip();
      for (const su of [.32, .68]) {
        const sx = dir * (3 + su * fw);
        shape([[sx - 10, topY - 12], [sx + 8, topY - 12], [sx + 4, topY + fh + 24], [sx - 14, topY + fh + 24]], {
          fill: 'rgba(20,18,24,.10)', stroke: null,
        });
      }
      X.restore();
      shape(fullCloth, { fill: null, stroke: C.line, lwPx: 1.2 });
    });
  }

  function hallItems(P, t) {
    const list = [], add = (za, zb, draw, pri = 0) => list.push({ za, zb, draw, pri });
    // Overhead Welcome Banner
    add(820, 820, () => welcomeBanner(P, 820), 2);
    // Ceremonial Syrian flags flanking the sunlit arrival corridor
    add(690, 690, () => syrianFlag(P, -275, 690, t, 1), 1);
    add(690, 690, () => syrianFlag(P, 275, 690, t, -1), 1);
    // Columns along the left & right concourse edges (clear of the baggage carousel & flight board)
    for (const cz of [-140, 880, 1160]) {
      add(cz, cz, () => terminalColumn(P, -595, cz), 0);
      add(cz, cz, () => terminalColumn(P, 595, cz), 0);
    }
    // Potted date palms
    for (const [px0, pz0, sc] of [[-480, 1160, 1.05], [480, 1160, 1.05], [-330, 860, .92], [360, 860, .95], [485, 220, .95], [-485, 80, .9]]) {
      add(pz0, pz0, () => pottedPalm(P, px0, pz0, sc), 1);
    }
    // Welcome / Info Desk on the right side
    add(560, 560, () => welcomeDesk(P, 415, 560), 1);
    for (const it of list) it.key = Math.max(P.depth(it.za), P.depth(it.zb));
    return list.sort((a, b) => b.key - a.key || a.pri - b.pri);
  }

  return {
    MARK: { x: 0, z: 420 }, HALL_X,
    back(P, t, o = {}) {
      const sun = clamp(o.sunset ?? 0);
      shape([[0, 0], [W, 0], [W, H], [0, H]], { fill: C.wallSh, stroke: null });
      tarmacFacade(P, t, sun);
      exitFacade(P, sun);
      hallCeiling(P, t);
      hallFloor(P, sun);
      sideWalls(P, t);
      baggageCarousel(P, t);
      const d = !Number.isFinite(o.splitZ) ? -Infinity : P.depth(o.splitZ);
      for (const it of hallItems(P, t)) if (it.key > d) it.draw();
    },
    front(P, t, o = {}) {
      if (!Number.isFinite(o.splitZ)) return;
      const d = P.depth(o.splitZ), stop = o.toZ == null ? -Infinity : P.depth(o.toZ);
      for (const it of hallItems(P, t)) if (it.key <= d && it.key > stop) it.draw();
    },
  };
})();

LOCATIONS.damascus_airport = Object.assign(damascusAirport, {
  variants: {
    'Sunny Arrival': { sunset: 0 },
    'Golden Sunset': { sunset: 1 },
  },
  spots: {
    'Arrivals centre': { x: 0, y: 0, z: 420 },
    'By Baggage Claim': { x: -140, y: 0, z: 480 },
    'Welcome Meeting Spot': { x: 110, y: 0, z: 460 },
    'By the Flight Board': { x: 340, y: 0, z: 560 },
    'Tarmac Viewing Window': { x: 0, y: 0, z: 1080 },
    'Terminal Exit': { x: 0, y: 0, z: -220 },
  },
  cameras: {
    'Wide · Arrivals Hall & Tarmac': { x: 0, y: 155, z: -120, f: 840, hy: 560, dir: 1 },
    'Close · Baggage Claim & Welcome': { x: -40, y: 120, z: 60, f: 920, hy: 575, dir: 1 },
    'Wide · Tarmac Window': { x: 40, y: 150, z: 480, f: 860, hy: 550, dir: 1 },
    'Reverse · Arrivals Exit': { x: 0, y: 150, z: 520, f: 860, hy: 560, dir: -1 },
  },
});
