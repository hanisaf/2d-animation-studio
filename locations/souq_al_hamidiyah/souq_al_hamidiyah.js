// locations/souq_al_hamidiyah/souq_al_hamidiyah.js: Souq al-Hamidiyah, Old City of Damascus, Syria.
//
// A 3D one-point perspective set (engine/persp.js) of Damascus's iconic covered bazaar, inspired by
// reference_souq_arcade.jpg:
//   Looking forward (dir: 1, toward +Z): stone-paved pedestrian thoroughfare warmed by golden shopfront
//   reflections, lined on both sides with two-story honey-limestone Damascene facades, tall carved-frame
//   upper iron-grilled windows, continuous dark wooden eaves cornice, wall-mounted Ottoman wrought-iron
//   lanterns, illuminated Arabic-signed shop bays overflowing with Damascus brocade silks & carpets, spice
//   sacks (sumac, turmeric, za'atar), the Bakdash booza (pistachio ice cream) storefront, and overhead the
//   soaring arched corrugated-iron barrel vault with crisscrossed iron lattice trusses, bright side skylights,
//   and starry pinhole sunbeams. At the far east end (+Z) stand the monumental Corinthian columns & broken
//   pediment of the Roman Temple of Jupiter opening onto the Umayyad Mosque plaza.
//   Looking back (dir: -1, toward -Z): the arched West Entrance portal framed by ablaq stone piers opening
//   toward the Citadel of Damascus.
//
//   souqAlHamidiyah.back(P, t, o)    portals, vaulted iron roof, floor, storefronts, sunbeams & items > o.splitZ.
//   souqAlHamidiyah.front(P, t, o)   bracket lanterns & spice stalls nearer than o.splitZ (stops at o.toZ).
// o: { splitZ, toZ, sunbeams: 0..1 (default 1), evening: 0..1 (default 0) }.

const souqAlHamidiyah = (() => {
  const HALL_X = 370, HALL_Z0 = -640, HALL_Z1 = 1560, WALL_H = 380, VAULT_H = 590;

  const C = {
    // Daylight & evening sky
    sky: '#2B8CC8', skyLo: '#C8E8FA', skyHaze: '#F2E8D4',
    eveSky: '#152238', eveSkyLo: '#3B4258',
    beam: '#FFF2C2', beamCore: '#FFFFFF', skylight: '#DFF3FF',
    // Vaulted corrugated-iron roof warmed by golden bazaar light
    iron: '#5A4A3A', ironLt: '#866D4E', ironDk: '#2E2620', rib: '#1F1915',
    ironWarm: '#A87D44',
    // Stone paving & Damascene honey-limestone masonry
    pave: '#8E8478', paveLt: '#AEA496', paveDk: '#685F55', paveLine: '#544B42',
    stone: '#CFA876', stoneLt: '#E2C090', stoneDk: '#9C7950', basalt: '#3C3632',
    // Wood, cornice, iron, brass
    wood: '#462C1B', woodLt: '#6B462D', woodDk: '#24160D',
    brass: '#C99238', brassLt: '#F4CC6E', glow: '#FFE291', glowDeep: '#FFAE42',
    signBg: '#F4E6C4', signBorder: '#8E6228', signInk: '#3A2212',
    // Textiles, carpets, spices
    crimson: '#B2282C', royal: '#1E4F7D', emerald: '#216B4B', saffron: '#E09A22',
    plum: '#722D62', teal: '#1E7078', goldSilk: '#E8B848', ivory: '#F5EBD6',
    sumac: '#8E1E28', turmeric: '#E6A817', zaatar: '#4D6B2E',
    // Temple of Jupiter Roman stone
    roman: '#DFC9A4', romanLt: '#F1E1C2', romanSh: '#B39B74',
    line: '#32251C',
  };

  const S = (pts, o) => shape(pts, { stroke: C.line, lwPx: 1.1, ...o });
  const px = (P, w) => clamp(w * P.cam.f / 1000, .6, 4.2);

  function sprite(P, x, y, z, fn) {
    if (!P.visible(z)) return;
    const [sx, sy, k] = P.p(x, y, z);
    X.save(); X.translate(sx, sy); X.scale(k, k); fn(k); X.restore();
  }

  function shadow(P, x, z, r, a = .22) {
    const q = P.floorCircle(x, z, r, .3, 18);
    if (q) shape(q, { fill: `rgba(34,24,16,${a})`, stroke: null });
  }

  // Barrel vault curve point in 3D world coords (u = 0 left wall → 1 right wall)
  const arcPt = (u, z, scale = 1) => {
    const a = Math.PI - u * Math.PI;
    return [
      Math.cos(a) * HALL_X * scale,
      WALL_H + Math.sin(a) * (VAULT_H - WALL_H) * scale,
      z,
    ];
  };

  // 2D arch silhouette polygon for clipping end portals cleanly inside the barrel vault (plane coords: y up = negative)
  function portalClipPoly(segs = 20) {
    const pts = [[-HALL_X, 0], [-HALL_X, -WALL_H]];
    for (let i = 1; i < segs; i++) {
      const a = Math.PI - (i / segs) * Math.PI;
      pts.push([Math.cos(a) * HALL_X, -(WALL_H + Math.sin(a) * (VAULT_H - WALL_H))]);
    }
    pts.push([HALL_X, -WALL_H], [HALL_X, 0]);
    return pts;
  }

  // ==================== EAST END: ROMAN TEMPLE OF JUPITER & UMAYYAD PLAZA (+Z) ====================

  function eastPortal(P, eve) {
    if (!P.visible(HALL_Z1)) return;
    P.plane(HALL_Z1, () => {
      X.save();
      tracePath(portalClipPoly(), true, false);
      X.clip();

      // Sky & warm sunlit Umayyad plaza haze beyond the bazaar exit
      shape([[-HALL_X, 0], [HALL_X, 0], [HALL_X, -VAULT_H], [-HALL_X, -VAULT_H]], {
        fill: linGrad(0, -VAULT_H, 0, 0, eve
          ? [[0, C.eveSky], [.65, C.eveSkyLo], [1, '#6A5B50']]
          : [[0, C.sky], [.58, C.skyLo], [1, C.skyHaze]]),
        stroke: null,
      });

      // Distant sunlit plaza paving strip
      shape([[-HALL_X, 0], [HALL_X, 0], [HALL_X, -28], [-HALL_X, -28]], {
        fill: eve ? '#524942' : '#E7DAC2', stroke: null,
      });

      // Monumental Roman Temple of Jupiter triumphal architrave & broken pediment
      const rCol = eve ? mixCol(C.roman, '#2A2230', .45) : C.roman;
      const rSh = eve ? mixCol(C.romanSh, '#1D1824', .5) : C.romanSh;
      const rLt = eve ? mixCol(C.romanLt, '#3A3042', .4) : C.romanLt;

      // Stepped entablature beam
      shape([[-246, -282], [246, -282], [246, -326], [-246, -326]], { fill: rCol, stroke: C.line, lwPx: 1.4 });
      shape([[-254, -326], [254, -326], [254, -340], [-254, -340]], { fill: rLt, stroke: C.line, lwPx: 1.2 });
      // Triangular Roman pediment
      shape([[-254, -340], [254, -340], [0, -412]], { fill: rSh, stroke: C.line, lwPx: 1.3 });
      shape([[-205, -346], [205, -346], [0, -396]], { fill: rCol, stroke: C.line, lwPx: .9 });
      // Central Syrian arched opening in the Roman entablature (distinctive Temple of Jupiter feature)
      const archPts = [[-76, -282]];
      for (let i = 0; i <= 12; i++) {
        const a = Math.PI + (i / 12) * Math.PI;
        archPts.push([Math.cos(a) * 76, -282 + Math.sin(a) * 62]);
      }
      archPts.push([76, -282]);
      shape(archPts, { fill: eve ? C.eveSkyLo : C.skyLo, stroke: C.line, lwPx: 1.2 });

      // Four tall fluted Corinthian columns framing the sunlit Umayyad plaza
      for (const cx of [-205, -110, 110, 205]) {
        // Plinth & moulded base
        shape([[cx - 20, 0], [cx + 20, 0], [cx + 16, -24], [cx - 16, -24]], { fill: rSh, stroke: C.line, lwPx: 1 });
        // Fluted column shaft
        shape([[cx - 13, -24], [cx + 13, -24], [cx + 11, -256], [cx - 11, -256]], {
          fill: linGrad(cx - 13, -256, cx + 13, -24, [[0, rLt], [.5, rCol], [1, rSh]]),
          stroke: C.line, lwPx: 1.1,
        });
        for (const dx of [-5, 0, 5]) line([[cx + dx, -28], [cx + dx * .85, -252]], { stroke: rgba(C.line, .26), lwPx: .8 });
        // Corinthian capital
        shape([[cx - 21, -282], [cx + 21, -282], [cx + 13, -256], [cx - 13, -256]], { fill: rSh, stroke: C.line, lwPx: 1.1 });
        line([[cx - 22, -282], [cx + 22, -282]], { stroke: rLt, lwPx: 2 });
      }

      // Soft golden atmospheric daylight wash pouring through the east arch
      if (!eve) {
        shape([[-HALL_X, 0], [HALL_X, 0], [HALL_X, -VAULT_H], [-HALL_X, -VAULT_H]], {
          fill: radGrad(0, -180, 40, 420, [[0, rgba('#FFF8E2', .32)], [1, rgba('#FFF8E2', 0)]]),
          stroke: null,
        });
      }
      X.restore();

      // Clean dark wrought-iron arch rim framing the portal exit
      const rim = [];
      for (let i = 0; i <= 20; i++) {
        const a = Math.PI - (i / 20) * Math.PI;
        rim.push([Math.cos(a) * HALL_X, -(WALL_H + Math.sin(a) * (VAULT_H - WALL_H))]);
      }
      line(rim, { stroke: C.rib, lwPx: 4 });
    });
  }

  // ==================== WEST END: CITADEL ENTRANCE PORTAL (-Z, dir: -1) ====================

  function westPortal(P, eve) {
    if (!P.visible(HALL_Z0)) return;
    P.plane(HALL_Z0, () => {
      X.save();
      tracePath(portalClipPoly(), true, false);
      X.clip();

      shape([[-HALL_X, 0], [HALL_X, 0], [HALL_X, -VAULT_H], [-HALL_X, -VAULT_H]], {
        fill: linGrad(0, -VAULT_H, 0, 0, eve
          ? [[0, C.eveSky], [.65, C.eveSkyLo], [1, '#68594E']]
          : [[0, C.sky], [.62, C.skyLo], [1, C.skyHaze]]),
        stroke: null,
      });

      // Distant Citadel of Damascus crenellated stone rampart silhouette beyond the entrance
      const citCol = eve ? '#48404A' : '#C8B494';
      shape([[-240, 0], [-240, -165], [-130, -165], [-130, -195], [-40, -195], [-40, -150], [90, -150], [90, -185], [190, -185], [190, -155], [240, -155], [240, 0]], {
        fill: citCol, stroke: rgba(C.line, .4), lwPx: 1,
      });
      // Sunlit entrance street
      shape([[-HALL_X, 0], [HALL_X, 0], [HALL_X, -30], [-HALL_X, -30]], {
        fill: eve ? '#4D443E' : '#E5D8C0', stroke: null,
      });

      // Flanking Damascene ablaq limestone-and-basalt entrance piers
      for (const [x0, x1] of [[-HALL_X, -238], [238, HALL_X]]) {
        shape([[x0, 0], [x1, 0], [x1, -WALL_H], [x0, -WALL_H]], { fill: C.stone, stroke: C.line, lwPx: 1.3 });
        for (let y = -28; y > -WALL_H; y -= 56) {
          shape([[x0, y], [x1, y], [x1, y - 24], [x0, y - 24]], { fill: C.basalt, stroke: null });
        }
      }
      // Curved arched entrance transom beam & wrought-iron lunette grille above
      shape([[-HALL_X, -WALL_H], [HALL_X, -WALL_H], [HALL_X, -WALL_H - 22], [-HALL_X, -WALL_H - 22]], {
        fill: C.ironDk, stroke: C.line, lwPx: 1.2,
      });
      for (const lx of [-260, -180, -100, 0, 100, 180, 260]) {
        line([[lx, -WALL_H - 22], [lx, -VAULT_H]], { stroke: rgba(C.rib, .65), lwPx: 2 });
      }

      X.restore();
    });
  }

  // ==================== VAULTED CORRUGATED-IRON ROOF WITH LATTICE TRUSSES, SKYLIGHTS & PINHOLES ====================

  function vaultedRoof(P, t, eve) {
    const segs = 18;

    // Corrugated barrel-vault skin bathed in warm golden reflected shop light (darker at apex, warmer near walls)
    for (let i = 0; i < segs; i++) {
      const u0 = i / segs, u1 = (i + 1) / segs;
      const midU = (u0 + u1) / 2;
      const crown = Math.sin(midU * Math.PI);
      const col = eve
        ? mixCol('#4A3420', '#1E1A18', crown * .72)
        : mixCol(C.ironWarm, C.ironDk, crown * .62);
      const q = P.poly([arcPt(u0, HALL_Z0), arcPt(u1, HALL_Z0), arcPt(u1, HALL_Z1), arcPt(u0, HALL_Z1)]);
      if (q) shape(q, { fill: col, stroke: rgba(C.rib, .42), lwPx: px(P, .75) });
    }

    // Bright rectangular skylight panes along the lower-left vault haunch (matching reference_souq_arcade.jpg)
    for (let z = HALL_Z0 + 110; z < HALL_Z1 - 120; z += 180) {
      const sk = P.poly([arcPt(.06, z), arcPt(.145, z), arcPt(.145, z + 68), arcPt(.06, z + 68)]);
      if (sk) {
        shape(sk, {
          fill: eve ? '#283652' : C.skylight,
          stroke: C.rib, lwPx: px(P, 1.3),
        });
      }
    }

    // Longitudinal iron purlins running deep into perspective
    for (let i = 1; i < segs; i++) {
      const u = i / segs;
      const pl = P.line([arcPt(u, HALL_Z0), arcPt(u, HALL_Z1)]);
      if (pl) line(pl, { stroke: rgba(C.rib, .58), lwPx: px(P, 1.0) });
    }

    // Iconic starry bullet-hole pinpricks of daylight dotted across the upper barrel vault
    if (!eve) {
      for (let k = 0; k < 56; k++) {
        const u = .19 + ((k * 37 + 11) % 62) / 100;
        const z = HALL_Z0 + 70 + ((k * 167 + 43) % (HALL_Z1 - HALL_Z0 - 140));
        if (!P.visible(z)) continue;
        const [rx, ry, rz] = arcPt(u, z);
        const [sx, sy, sc] = P.p(rx, ry, rz);
        const r = clamp(2.4 * sc, .9, 4.2);
        circle(sx, sy, r * 2.5, { fill: rgba(C.beam, .30), stroke: null });
        circle(sx, sy, r, { fill: C.beamCore, stroke: null });
      }
    }

    // Iconic curved wrought-iron lattice truss arches (outer + inner arch chords with crisscross bracing)
    const trussStep = 140;
    const zList = [];
    for (let z = HALL_Z0 + 60; z <= HALL_Z1 - 40; z += trussStep) zList.push(z);
    // Draw far-to-near so nearer iron ribs layer crisply over distant ones
    zList.sort((a, b) => P.depth(b) - P.depth(a));
    for (const z of zList) {
      if (!P.visible(z)) continue;
      const outer = [], inner = [];
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        outer.push(arcPt(u, z, 1.0));
        inner.push(arcPt(u, z, .94));
      }
      const pOut = P.line(outer), pIn = P.line(inner);
      const ribLw = px(P, 2.1);
      if (pOut) line(pOut, { stroke: C.rib, lwPx: ribLw });
      if (pIn) line(pIn, { stroke: C.rib, lwPx: ribLw * .85 });
      // Crisscrossing web struts between outer and inner arch chords
      const webLw = px(P, 1.0);
      for (let i = 0; i < segs; i++) {
        const d1 = P.line([outer[i], inner[i + 1]]);
        const d2 = P.line([inner[i], outer[i + 1]]);
        if (d1) line(d1, { stroke: rgba(C.rib, .82), lwPx: webLw });
        if (d2) line(d2, { stroke: rgba(C.rib, .82), lwPx: webLw });
      }
    }
  }

  // ==================== STONE-PAVED BAZAAR FLOOR WITH WARM SHOPFRONT REFLECTIONS ====================

  function bazaarFloor(P, eve) {
    const hy = P.cam.hy;
    const q = P.poly([[-HALL_X, 0, HALL_Z0], [HALL_X, 0, HALL_Z0], [HALL_X, 0, HALL_Z1], [-HALL_X, 0, HALL_Z1]]);
    if (!q) return;
    shape(q, {
      fill: linGrad(0, Math.min(hy, H - 1), 0, H, eve
        ? [[0, '#5E534A'], [.55, '#4A413A'], [1, '#362F2A']]
        : [[0, C.paveLt], [.55, C.pave], [1, C.paveDk]]),
      stroke: null,
    });

    // Warm golden amber shop-light reflections spilling onto the stone street edges
    for (const s of [-1, 1]) {
      const refl = P.poly([
        [s * HALL_X, 0, HALL_Z0], [s * (HALL_X - 118), 0, HALL_Z0],
        [s * (HALL_X - 118), 0, HALL_Z1], [s * HALL_X, 0, HALL_Z1],
      ]);
      if (refl) shape(refl, { fill: rgba(C.glowDeep, eve ? .28 : .22), stroke: null });
      const reflIn = P.poly([
        [s * HALL_X, 0, HALL_Z0], [s * (HALL_X - 54), 0, HALL_Z0],
        [s * (HALL_X - 54), 0, HALL_Z1], [s * HALL_X, 0, HALL_Z1],
      ]);
      if (reflIn) shape(reflIn, { fill: rgba(C.glow, eve ? .25 : .18), stroke: null });
    }

    const lw = px(P, .9);
    // Longitudinal stone runner strips (using P.line!)
    for (const x of [-250, -125, 0, 125, 250]) {
      const l = P.line([[x, 0, HALL_Z0], [x, 0, HALL_Z1]]);
      if (l) line(l, { stroke: rgba(C.paveLine, .36), lwPx: lw });
    }
    // Transverse cobblestone joints
    for (let z = HALL_Z0; z <= HALL_Z1; z += 90) {
      const l = P.line([[-HALL_X, 0, z], [HALL_X, 0, z]]);
      if (l) line(l, { stroke: rgba(C.paveLine, .32), lwPx: lw });
    }
  }

  // ==================== TWO-STORY DAMASCENE STONE & ILLUMINATED STOREFRONTS ====================

  function storefronts(P, eve) {
    const lw = px(P, 1.1);
    const merchCols = [C.crimson, C.royal, C.emerald, C.saffron, C.plum, C.teal, C.goldSilk];

    for (const s of [-1, 1]) {
      const x = s * HALL_X;
      // Full two-story honey-limestone facade wall
      const wall = P.poly([[x, 0, HALL_Z0], [x, 0, HALL_Z1], [x, WALL_H, HALL_Z1], [x, WALL_H, HALL_Z0]]);
      if (!wall) continue;
      shape(wall, {
        fill: eve
          ? (s === -1 ? '#7B5E3E' : '#8A6A46')
          : (s === -1 ? C.stone : C.stoneLt),
        stroke: C.line, lwPx: lw,
      });

      // Subtle upper-story horizontal stone masonry courses
      for (const cy of [245, 285, 325, 360]) {
        const cl = P.line([[x, cy, HALL_Z0], [x, cy, HALL_Z1]]);
        if (cl) line(cl, { stroke: rgba(C.stoneDk, .32), lwPx: px(P, .7) });
      }

      // Upper cornice crown directly under the vaulted iron roof springing
      const topCorn = P.poly([[x, WALL_H - 14, HALL_Z0], [x, WALL_H - 14, HALL_Z1], [x, WALL_H, HALL_Z1], [x, WALL_H, HALL_Z0]]);
      if (topCorn) shape(topCorn, { fill: C.stoneDk, stroke: C.line, lwPx: lw });

      let bay = 0;
      for (let z = HALL_Z0 + 80; z < HALL_Z1 - 120; z += 180) {
        const z1 = z + 152, zm = (z + z1) / 2;
        const isBakdash = (s === -1 && z >= 420 && z < 560);

        // ---- GROUND FLOOR: WARM ILLUMINATED SHOP BAY ----
        // Dark pier framing each storefront
        const shop = P.poly([[x, 0, z], [x, 0, z1], [x, 186, z1], [x, 186, z]]);
        if (shop) shape(shop, { fill: '#2B1B10', stroke: C.woodDk, lwPx: lw });

        // Bright golden-amber shop interior backglow (signature look from reference_souq_arcade.jpg)
        const glowHi = P.poly([[x, 6, z + 6], [x, 6, z1 - 6], [x, 148, z1 - 6], [x, 148, z + 6]]);
        if (glowHi) shape(glowHi, { fill: eve ? '#8A5620' : '#9E682A', stroke: null });
        const glowCore = P.poly([[x, 38, z + 12], [x, 38, z1 - 12], [x, 142, z1 - 12], [x, 142, z + 12]]);
        if (glowCore) shape(glowCore, { fill: rgba(C.glow, eve ? .72 : .64), stroke: null });

        // Lower market display counter & folded fabric bolts / brassware shelves inside each shop
        const counter = P.poly([[x - s * 2, 0, z + 8], [x - s * 2, 0, z1 - 8], [x - s * 2, 40, z1 - 8], [x - s * 2, 40, z + 8]]);
        if (counter) shape(counter, { fill: C.wood, stroke: C.woodDk, lwPx: px(P, .85) });
        const cTop = P.poly([[x - s * 2, 36, z + 8], [x - s * 2, 36, z1 - 8], [x - s * 2, 44, z1 - 8], [x - s * 2, 44, z + 8]]);
        if (cTop) shape(cTop, { fill: C.brass, stroke: C.line, lwPx: px(P, .7) });

        // Staggered hanging Damascus brocade silks, embroidered robes & patterned rugs framed by warm shop light
        const c1 = merchCols[(bay * 2 + (s > 0 ? 1 : 0)) % merchCols.length];
        const c2 = merchCols[(bay * 2 + 3) % merchCols.length];
        const c3 = merchCols[(bay * 2 + 5) % merchCols.length];
        for (const [za, zb, yLo, yHi, col] of [
          [z + 14, z + 44, 52, 134, c1],
          [z + 56, z + 94, 62, 138, c2],
          [z + 106, z1 - 14, 48, 132, c3],
        ]) {
          const item = P.poly([[x - s * 3, yLo, za], [x - s * 3, yLo, zb], [x - s * 3, yHi, zb], [x - s * 3, yHi, za]]);
          if (item) shape(item, { fill: col, stroke: rgba(C.brassLt, .8), lwPx: px(P, .85) });
          // Gold brocade trim band across each hanging textile
          const trim = P.line([[x - s * 4, yLo + 12, za + 2], [x - s * 4, yLo + 12, zb - 2]]);
          if (trim) line(trim, { stroke: C.brassLt, lwPx: px(P, 1.1) });
        }
        // Bright interior shop ceiling light strip
        const lightBar = P.poly([[x - s * 2, 140, z + 10], [x - s * 2, 140, z1 - 10], [x - s * 2, 148, z1 - 10], [x - s * 2, 148, z + 10]]);
        if (lightBar) shape(lightBar, { fill: '#FFF6D6', stroke: null });

        // Illuminated rectangular Arabic fascia signboard above every shop bay (y = 152..186)
        const sign = P.poly([[x - s * 2, 152, z + 4], [x - s * 2, 152, z1 - 4], [x - s * 2, 186, z1 - 4], [x - s * 2, 186, z + 4]]);
        if (sign) {
          shape(sign, {
            fill: isBakdash ? C.emerald : C.signBg,
            stroke: isBakdash ? C.brassLt : C.signBorder,
            lwPx: px(P, 1.4),
          });
        }
        // Stylized horizontal Arabic calligraphy wave strokes across the fascia signboard
        const inkCol = isBakdash ? C.brassLt : C.signInk;
        const sc1 = P.line([[x - s * 3, 169, z + 20], [x - s * 3, 174, z + 46], [x - s * 3, 166, zm], [x - s * 3, 173, z1 - 42], [x - s * 3, 168, z1 - 20]]);
        if (sc1) line(sc1, { stroke: inkCol, lwPx: px(P, 1.5) });
        const sc2 = P.line([[x - s * 3, 160, z + 34], [x - s * 3, 160, z1 - 34]]);
        if (sc2) line(sc2, { stroke: rgba(inkCol, .55), lwPx: px(P, .9) });

        // ---- UPPER STORY: CARVED-FRAME MULTI-PANE DAMASCENE WINDOWS ----
        // Subtle stone pilaster divider between bays
        const pil = P.poly([[x, 214, z - 18], [x, 214, z - 2], [x, WALL_H - 14, z - 2], [x, WALL_H - 14, z - 18]]);
        if (pil) shape(pil, { fill: rgba(C.stoneDk, .32), stroke: rgba(C.line, .3), lwPx: px(P, .7) });

        // Carved outer stone window surround & triangular pediment crown (matching reference_souq_arcade.jpg)
        const wz0 = z + 34, wz1 = z1 - 34;
        const wFrame = P.poly([[x, 230, wz0 - 10], [x, 230, wz1 + 10], [x, 344, wz1 + 10], [x, 344, wz0 - 10]]);
        if (wFrame) shape(wFrame, { fill: C.stoneDk, stroke: C.line, lwPx: lw });
        const ped = P.poly([[x, 344, wz0 - 14], [x, 344, wz1 + 14], [x, 360, zm]]);
        if (ped) shape(ped, { fill: C.stoneLt, stroke: C.line, lwPx: lw });
        // Recessed dark window glass with delicate iron muntin grid
        const uglass = P.poly([[x, 238, wz0], [x, 238, wz1], [x, 336, wz1], [x, 336, wz0]]);
        if (uglass) shape(uglass, { fill: '#1C1612', stroke: C.woodLt, lwPx: lw });
        for (const f of [.25, .5, .75]) {
          const vz = lerp(wz0, wz1, f);
          const vl = P.line([[x, 238, vz], [x, 336, vz]]);
          if (vl) line(vl, { stroke: rgba(C.stoneDk, .48), lwPx: px(P, .7) });
        }
        for (const hy0 of [262, 286, 310]) {
          const hl = P.line([[x, hy0, wz0], [x, hy0, wz1]]);
          if (hl) line(hl, { stroke: rgba(C.stoneDk, .45), lwPx: px(P, .7) });
        }

        bay++;
      }

      // Continuous projecting dark cedarwood eaves cornice dividing ground-floor shops & upper story
      const corniceTop = P.poly([[x, 212, HALL_Z0], [x, 212, HALL_Z1], [x - s * 22, 198, HALL_Z1], [x - s * 22, 198, HALL_Z0]]);
      if (corniceTop) shape(corniceTop, { fill: C.wood, stroke: C.woodDk, lwPx: lw });
      const corniceFront = P.poly([[x - s * 22, 190, HALL_Z0], [x - s * 22, 190, HALL_Z1], [x - s * 22, 198, HALL_Z1], [x - s * 22, 198, HALL_Z0]]);
      if (corniceFront) shape(corniceFront, { fill: C.woodDk, stroke: C.line, lwPx: lw });
    }
  }

  // ==================== VOLUMETRIC SUNBEAMS THROUGH SKYLIGHTS & ROOF PINHOLES ====================

  function sunbeams(P, t, o) {
    const dens = o.evening ? 0 : (o.sunbeams ?? 1);
    if (dens <= 0) return;
    // Beams originate from left-haunch skylights & upper vault pinholes and slant down onto sunlit floor ovals
    const shafts = [
      { u: .11, xBot: -65, z: 220, wTop: 22, wBot: 64 },
      { u: .42, xBot: 135, z: 540, wTop: 14, wBot: 50 },
      { u: .11, xBot: -35, z: 760, wTop: 22, wBot: 64 },
      { u: .56, xBot: 170, z: 1120, wTop: 14, wBot: 48 },
    ];
    for (let i = 0; i < shafts.length; i++) {
      const sh = shafts[i];
      if (!P.visible(sh.z)) continue;
      const [tx, ty] = arcPt(sh.u, sh.z);
      const sway = Math.sin(t * .35 + i * 1.4) * 5;
      const q = P.poly([
        [tx - sh.wTop, ty, sh.z],
        [tx + sh.wTop, ty, sh.z],
        [sh.xBot + sh.wBot + sway, 0, sh.z],
        [sh.xBot - sh.wBot + sway, 0, sh.z],
      ]);
      if (q) {
        let yMin = Infinity, yMax = -Infinity;
        for (const pt of q) { if (pt[1] < yMin) yMin = pt[1]; if (pt[1] > yMax) yMax = pt[1]; }
        shape(q, {
          fill: linGrad(0, yMin, 0, Math.max(yMin + 1, yMax), [
            [0, rgba(C.beam, .24 * dens)],
            [.55, rgba(C.beam, .11 * dens)],
            [1, rgba(C.beam, .02 * dens)],
          ]),
          stroke: null,
        });
      }
      // Sunlit oval patch aligned cleanly with beam landing point
      const spot = P.floorCircle(sh.xBot + sway, sh.z, sh.wBot * .92, .6, 18);
      if (spot) shape(spot, { fill: rgba(C.beam, .16 * dens), stroke: null });
    }
  }

  // ==================== DEPTH-SORTED BAZAAR PROPS ====================

  // Wall-mounted Ottoman wrought-iron bracket street lantern (matching reference_souq_arcade.jpg)
  function bracketLantern(P, side, z, t, eve) {
    if (!P.visible(z)) return;
    const xMount = side * (HALL_X - 36);
    // Wrought-iron bracket connecting lantern to the wall pilaster at y = 216..244
    const arm = P.line([[side * HALL_X, 240, z], [xMount, 240, z], [xMount, 224, z]]);
    const brace = P.line([[side * HALL_X, 214, z], [xMount + side * 6, 240, z]]);
    if (arm) line(arm, { stroke: C.rib, lwPx: px(P, 2.2) });
    if (brace) line(brace, { stroke: C.rib, lwPx: px(P, 1.4) });

    sprite(P, xMount, 224, z, () => {
      const sway = Math.sin(t * .8 + z * .013) * 1.6;
      // Warm amber glow halo
      circle(sway, 16, eve ? 62 : 48, {
        fill: radGrad(sway, 16, 4, eve ? 62 : 48, [
          [0, rgba(C.glow, eve ? .55 : .40)],
          [.5, rgba(C.glowDeep, eve ? .22 : .14)],
          [1, rgba(C.glowDeep, 0)],
        ]),
        stroke: null,
      });
      // Classic tapered hexagonal Ottoman street lantern body
      shape([[sway - 12, 0], [sway + 12, 0], [sway + 15, 6], [sway - 15, 6]], { fill: C.rib, stroke: C.line, lwPx: .9 });
      shape([[sway - 14, 6], [sway + 14, 6], [sway + 9, 28], [sway - 9, 28]], {
        fill: linGrad(sway - 12, 6, sway + 12, 28, [[0, C.glow], [.55, C.glowDeep], [1, C.brass]]),
        stroke: C.rib, lwPx: 1.4,
      });
      line([[sway, 6], [sway, 28]], { stroke: C.rib, lwPx: 1 });
      shape([[sway - 8, 28], [sway + 8, 28], [sway, 35]], { fill: C.rib, stroke: null });
    });
  }

  // Burlap spice sacks (crimson sumac, golden turmeric, green za'atar) along storefront edge
  function spiceDisplay(P, x, z) {
    shadow(P, x, z, 42, .24);
    sprite(P, x, 0, z, () => {
      const sacks = [[-22, C.sumac], [0, C.turmeric], [22, C.zaatar]];
      for (const [ox, col] of sacks) {
        shape([[ox - 11, 0], [ox + 11, 0], [ox + 13, -34], [ox - 13, -34]], {
          fill: '#C4A070', stroke: C.line, lwPx: 1,
        });
        // Folded burlap rim
        shape([[ox - 13, -31], [ox + 13, -31], [ox + 13, -36], [ox - 13, -36]], {
          fill: '#A88254', stroke: C.line, lwPx: .8,
        });
        shape([[ox - 11, -35], [ox + 11, -35], [ox, -50]], {
          fill: col, stroke: C.line, lwPx: .9, smooth: true,
        });
      }
    });
  }

  // Projecting wrought-iron bracket emblem for Bakdash Booza mounted cleanly to the left wall cornice
  function bakdashBracket(P, z) {
    if (!P.visible(z)) return;
    const xWall = -HALL_X, xTip = -HALL_X + 46;
    const bar = P.line([[xWall, 200, z], [xTip + 14, 200, z]]);
    if (bar) line(bar, { stroke: C.rib, lwPx: px(P, 2) });
    sprite(P, xTip - 6, 182, z, () => {
      shape([[-24, -14], [24, -14], [24, 14], [-24, 14]], {
        fill: C.emerald, stroke: C.brassLt, lwPx: 1.8,
      });
      // Stylized booza ice-cream bowl emblem with green pistachios
      shape([[-10, 4], [10, 4], [7, 10], [-7, 10]], { fill: C.brassLt, stroke: null });
      shape(ellPts(0, -1, 9, 5.5, 12), { fill: C.ivory, stroke: null });
      circle(-3, -3, 2, { fill: C.zaatar, stroke: null });
      circle(3.5, -2, 2, { fill: C.zaatar, stroke: null });
    });
  }

  function bazaarItems(P, t, eve) {
    const list = [], add = (za, zb, draw, pri = 0) => list.push({ za, zb, draw, pri });
    for (const lz of [-280, -100, 80, 260, 440, 620, 800, 980, 1160, 1340]) {
      add(lz, lz, () => bracketLantern(P, -1, lz, t, eve), 1);
      add(lz, lz, () => bracketLantern(P, 1, lz, t, eve), 1);
    }
    add(310, 310, () => spiceDisplay(P, -315, 310), 0);
    add(660, 660, () => spiceDisplay(P, 315, 660), 0);
    add(430, 430, () => bakdashBracket(P, 430), 1);
    for (const it of list) it.key = Math.max(P.depth(it.za), P.depth(it.zb));
    return list.sort((a, b) => b.key - a.key || a.pri - b.pri);
  }

  return {
    MARK: { x: 0, z: 360 }, HALL_X,
    back(P, t, o = {}) {
      const eve = !!(o.evening && o.evening > .5);
      // Dark iron fallback behind portals/vault edges
      shape([[0, 0], [W, 0], [W, H], [0, H]], { fill: C.ironDk, stroke: null });
      eastPortal(P, eve); westPortal(P, eve); vaultedRoof(P, t, eve); bazaarFloor(P, eve); storefronts(P, eve); sunbeams(P, t, o);
      const d = !Number.isFinite(o.splitZ) ? -Infinity : P.depth(o.splitZ);
      for (const it of bazaarItems(P, t, eve)) if (it.key > d) it.draw();
    },
    front(P, t, o = {}) {
      if (!Number.isFinite(o.splitZ)) return;
      const eve = !!(o.evening && o.evening > .5);
      const d = P.depth(o.splitZ), stop = o.toZ == null ? -Infinity : P.depth(o.toZ);
      for (const it of bazaarItems(P, t, eve)) if (it.key <= d && it.key > stop) it.draw();
    },
  };
})();

// Registration for the studio's location browser: named variants, spots, and camera presets (paste-ready for scene code).
LOCATIONS.souq_al_hamidiyah = Object.assign(souqAlHamidiyah, {
  variants: {
    'Afternoon Bazaar': { sunbeams: 1, evening: 0 },
    'Evening Glow': { sunbeams: 0, evening: 1 },
  },
  spots: {
    'Bazaar centre': { x: 0, y: 0, z: 360 },
    'By the Spice Stalls': { x: -210, y: 0, z: 340 },
    'Outside Bakdash Booza': { x: -180, y: 0, z: 500 },
    'Textile & Carpet Row': { x: 180, y: 0, z: 720 },
    'Temple of Jupiter Exit': { x: 0, y: 0, z: 1260 },
    'West Citadel Entrance': { x: 0, y: 0, z: -380 },
  },
  cameras: {
    'Wide · Bazaar & Temple of Jupiter': { x: 0, y: 165, z: -180, f: 840, hy: 580, dir: 1 },
    'Close · Spice Stalls & Bakdash': { x: -60, y: 145, z: 40, f: 900, hy: 590, dir: 1 },
    'Reverse · West Entrance': { x: 0, y: 165, z: 540, f: 840, hy: 580, dir: -1 },
    'Wide · Toward Umayyad Plaza': { x: 20, y: 160, z: 560, f: 860, hy: 575, dir: 1 },
  },
});
