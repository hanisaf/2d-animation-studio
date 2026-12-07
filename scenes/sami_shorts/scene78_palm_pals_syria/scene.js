// scenes/sami_shorts/scene78_palm_pals_syria/scene.js
// "Palm Pals Adventures in Syria" — 214-second (3:34) animated adventure with character TTS voices.
// Jenna, Danny, and the five Palm Pals fly to Damascus International Airport, meet the Arabic Palm Pals
// (Layalina, Mashi, and Zaatar), and tour the Umayyad Mosque, Al-Azm Palace, and Souq al-Hamidiyah.
(() => {
  const DA = LOCATIONS.damascus_airport;
  const UM = LOCATIONS.umayyad_mosque;
  const AP = LOCATIONS.al_azm_palace;
  const SH = LOCATIONS.souq_al_hamidiyah;

  const INK = PLP.ink;
  const PLUSH_U = PALM_PALS_UNIT * 1.15; // Slightly boosted palm-pal scale so plush faces read clearly beside Jenna & Danny
  const lines = ASSETS.scene.scene78_palm_pals_syria.dialogue;

  // ---------- Dialogue Lip-Sync & Callout Layout ----------
  function activeLine(t, who) {
    return lines.find(l => {
      if (l.speaker !== who || l.kind === 'think' || l.silent) return false;
      const len = l.text.replace(/\*/g, '').length;
      return t >= l.at + .15 && t <= l.at + .22 + len / (l.cps ?? 21);
    });
  }

  function mouthFor(t, who, rest = 'smile', override = null, isHuman = false) {
    if (override) return override;
    const hit = activeLine(t, who);
    if (!hit) return rest;
    const shapes = isHuman ? ['open', 'grin', 'o', 'smile'] : ['grin', 'open', 'o', 'O', 'smile'];
    return lipFlap(t, { line: hit }, rest, shapes);
  }

  // Dedicated opaque black bar BELOW the 1920×1080 video (y = 1080..1192) — zero overlap!
  function drawArabicFooter(t, x, y, w, h) {
    X.save();
    X.fillStyle = '#000000';
    X.fillRect(x, y, w, h);
    X.fillStyle = 'rgba(229, 188, 100, 0.55)';
    X.fillRect(x, y, w, 2);

    const active = lines.filter(l => {
      if (!l.ar) return false;
      const dur = l.text.replace(/\*/g, '').length / (l.cps ?? 21) + (l.hold ?? 1.25);
      return t >= l.at && t <= l.at + dur;
    });
    const l = active[active.length - 1];
    if (l) {
      const dur = l.text.replace(/\*/g, '').length / (l.cps ?? 21) + (l.hold ?? 1.25);
      const age = t - l.at;
      const alpha = clamp(easeOut(clamp(age / 0.15)) * (1 - easeIn(seg(age, dur - 0.16, dur))));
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
    for (const l of lines) {
      const a = anchors[l.speaker];
      if (!a?.mouth) continue;
      const cfg = layout[l.speaker] || {};
      const side = cfg.side ?? (a.mouth[0] < W * .5 ? 1 : -1);
      const dx = cfg.dx ?? side * 240;
      const dy = cfg.dy ?? -165;
      const padX = cfg.padX ?? 44;
      const ax = clamp(a.mouth[0] + Math.sign(dx || side) * padX, 120, W - 120);
      const ay = clamp(a.mouth[1] - 10, 120, H - 100);
      callout(l.text, ax, ay, t - l.at, {
        size: cfg.size ?? 38,
        maxW: cfg.maxW ?? 560,
        cps: l.cps ?? 21,
        hold: l.hold ?? 1.25,
        kind: l.kind || 'talk',
        speaker: l.speaker,
        dx, dy,
      });
    }
  }

  // ---------- Lighting Presets (M3) ----------
  const AIRPORT_LIGHT = {
    dir: [.55, -.82], rim: 'rgba(255,250,230,.62)', rimPx: 5,
    shade: 'rgba(54,48,68,.12)', shadePx: 12, tint: 'rgba(255,244,218,.04)',
    shadowColor: 'rgba(42,34,42,.20)', shadowSkew: .42, shadowScaleY: .22,
  };
  const SUNNY_DAMASCUS = {
    dir: [.68, -.74], rim: 'rgba(255,248,214,.70)', rimPx: 5.5,
    shade: 'rgba(66,46,38,.14)', shadePx: 14, tint: 'rgba(255,240,200,.05)',
    shadowColor: 'rgba(46,34,28,.24)', shadowSkew: .52, shadowScaleY: .22,
  };
  const INTERIOR_GOLD = {
    dir: [.25, -.95], rim: 'rgba(255,226,158,.64)', rimPx: 5.5,
    shade: 'rgba(42,24,22,.18)', shadePx: 15, tint: 'rgba(255,216,152,.07)',
    shadowColor: 'rgba(34,18,16,.28)', shadowSkew: .24, shadowScaleY: .22,
  };
  const EVENING_LANTERN = {
    dir: [-.35, -.90], rim: 'rgba(255,214,132,.76)', rimPx: 6,
    shade: 'rgba(26,20,44,.22)', shadePx: 16, tint: 'rgba(255,198,120,.08)',
    shadowColor: 'rgba(18,14,32,.32)', shadowSkew: -.32, shadowScaleY: .22,
  };

  // ---------- Banners & Title Cards ----------
  function locationChip(txt, sub, k) {
    if (k < .02) return;
    overlay(() => {
      const p = backOut(clamp(k));
      X.save();
      X.translate(W * .5, 76);
      X.scale(.9 + .1 * p, .9 + .1 * p);
      X.globalAlpha = clamp(k);
      X.font = `700 32px ${FONT_TALK}`;
      const w = Math.max(X.measureText(txt).width + 92, sub ? 440 : 340);
      const h = sub ? 82 : 56;
      shape(rectPts(-w / 2 + 4, -h / 2 + 5, w, h), { fill: 'rgba(32,20,28,.22)', stroke: null, smooth: .12 });
      shape(rectPts(-w / 2, -h / 2, w, h), { fill: '#1C5B5A', stroke: '#E5BC64', lwPx: 4, smooth: .12 });
      for (const sx of [-w / 2 + 26, w / 2 - 26]) {
        shape(starPts(sx, 0, 12, .48, 8), { fill: '#FFD97A', stroke: INK, lwPx: 1.5 });
      }
      X.textAlign = 'center';
      X.textBaseline = 'middle';
      X.fillStyle = '#FFFDF4';
      X.fillText(txt, 0, sub ? -12 : 1);
      if (sub) {
        X.font = `700 20px ${FONT_TALK}`;
        X.fillStyle = '#FFE28A';
        X.fillText(sub, 0, 18);
      }
      X.restore();
    });
  }

  function titleCard(k, title = 'Palm Pals Adventures in Syria', subtitle = 'Jenna, Danny & Friends Discover Damascus!') {
    if (k < .02) return;
    overlay(() => {
      const p = backOut(clamp(k));
      X.save();
      X.translate(W * .5, 225);
      X.scale(.84 + .16 * p, .84 + .16 * p);
      X.globalAlpha = clamp(k);
      const w = 1040, h = 196;
      shape(rectPts(-w / 2 + 8, -h / 2 + 10, w, h), { fill: 'rgba(36,20,28,.28)', stroke: null, smooth: .14 });
      shape(rectPts(-w / 2, -h / 2, w, h), { fill: '#FFF9EC', stroke: '#1C5B5A', lwPx: 8, smooth: .14 });
      shape(rectPts(-w / 2 + 12, -h / 2 + 12, w - 24, h - 24), { fill: null, stroke: '#E5BC64', lwPx: 3.2, smooth: .12 });
      for (const sx of [-w / 2 + 56, w / 2 - 56]) {
        shape(starPts(sx, -16, 26, .48, 8), { fill: '#FFD86E', stroke: INK, lwPx: 2.4 });
      }
      X.textAlign = 'center';
      X.textBaseline = 'middle';
      X.font = `700 62px ${FONT_SFX}`;
      X.lineJoin = 'round';
      X.lineWidth = 10;
      X.strokeStyle = '#FFFDF5';
      X.strokeText(title, 0, -24);
      X.fillStyle = '#1B5655';
      X.fillText(title, 0, -24);
      X.font = `700 30px ${FONT_TALK}`;
      X.fillStyle = '#B85D2A';
      X.fillText(subtitle, 0, 44);
      X.restore();
    });
  }

  // ---------- Story Props ----------
  function drawSuitcase(x, y, s = 1, col = '#F28AB2', trim = '#FFF2F6') {
    X.save();
    X.translate(x, y);
    X.scale(s, s);
    // Retractable handle
    shape([[-12, -88], [12, -88], [12, -56], [-12, -56]], { fill: null, stroke: '#4A5564', lwPx: 4.5 });
    line([[-15, -88], [15, -88]], { stroke: '#2F3640', lwPx: 7 });
    // Wheels
    circle(-16, -2, 6, { fill: '#2E2A32', stroke: null });
    circle(16, -2, 6, { fill: '#2E2A32', stroke: null });
    // Case body
    shape(rectPts(-26, -60, 52, 56), { fill: col, stroke: INK, lwPx: 3.4, smooth: .14 });
    line([[-11, -56], [-11, -8]], { stroke: trim, lwPx: 3.2 });
    line([[11, -56], [11, -8]], { stroke: trim, lwPx: 3.2 });
    // Cute DAM luggage tag
    shape(rectPts(-9, -42, 18, 13), { fill: '#FFE27A', stroke: INK, lwPx: 2 });
    X.restore();
  }

  function drawWelcomeSign(x, y, s = 1, rot = 0) {
    X.save();
    X.translate(x, y);
    X.rotate(rot);
    X.scale(s, s);
    // Wooden handle stick
    line([[0, 0], [0, -56]], { stroke: '#7A4E2D', lwPx: 6 });
    // Festive card
    shape(rectPts(-92, -118, 184, 70), { fill: '#FFF9E8', stroke: '#1C5B5A', lwPx: 4.2, smooth: .12 });
    shape(rectPts(-84, -111, 168, 56), { fill: null, stroke: '#E5BC64', lwPx: 2, smooth: .1 });
    X.textAlign = 'center';
    X.textBaseline = 'middle';
    X.font = `700 22px ${FONT_TALK}`;
    X.fillStyle = '#1C5B5A';
    X.fillText('أهلاً وسهلاً!', 0, -94);
    X.font = `700 18px ${FONT_TALK}`;
    X.fillStyle = '#C25A2A';
    X.fillText('WELCOME TO DAMASCUS!', 0, -69);
    X.restore();
  }

  function drawSketchbook(x, y, s = 1, rot = 0, finished = false) {
    X.save();
    X.translate(x, y);
    X.rotate(rot);
    X.scale(s, s);
    shape(rectPts(-44, -32, 88, 64), { fill: '#FFFDF6', stroke: INK, lwPx: 3.2, smooth: .08 });
    // Spiral binding along left edge
    for (let sy = -24; sy <= 24; sy += 12) {
      ellipse(-44, sy, 6, 3.2, { fill: '#7B8898', stroke: INK, lwPx: 1.5 });
    }
    if (finished) {
      // Mini Damascus comic panels!
      shape(rectPts(-32, -23, 30, 20), { fill: '#BFE4FA', stroke: INK, lwPx: 1.8 });
      shape(rectPts(3, -23, 32, 20), { fill: '#FFE7A8', stroke: INK, lwPx: 1.8 });
      shape(rectPts(-32, 2, 67, 21), { fill: '#F8D4E0', stroke: INK, lwPx: 1.8 });
      // Tiny golden dome & happy plush dots inside panels
      circle(-17, -11, 5.5, { fill: '#E5BC64', stroke: null });
      circle(14, -12, 4.5, { fill: '#7AC3EB', stroke: null });
      circle(25, -12, 4.5, { fill: '#F482AA', stroke: null });
      for (const [px, col] of [[-22, '#7AC3EB'], [-10, '#F682B0'], [2, '#F2B53E'], [14, '#FFFFFF'], [25, '#E69226']]) {
        circle(px, 13, 4.2, { fill: col, stroke: INK, lwPx: 1 });
      }
    } else {
      // Work-in-progress dome & arch sketch lines
      line([[-28, 12], [-28, -8], [-12, -20], [4, -8], [4, 12]], { stroke: '#4A5B6B', lwPx: 2.2, smooth: .3 });
      circle(22, -8, 10, { fill: null, stroke: '#D68C22', lwPx: 2.2 });
      line([[-24, 18], [30, 18]], { stroke: '#8B7B6B', lwPx: 2 });
    }
    X.restore();
  }

  function drawBoozaCone(x, y, s = 1, stretch = 0) {
    X.save();
    X.translate(x, y);
    X.scale(s, s);
    // Waffle cone
    shape([[-12, 0], [12, 0], [0, 34]], { fill: '#E5A856', stroke: INK, lwPx: 2.6 });
    line([[-7, 8], [7, 14]], { stroke: '#B6772C', lwPx: 1.6 });
    line([[7, 8], [-5, 18]], { stroke: '#B6772C', lwPx: 1.6 });
    // Stretchy white mastic booza swirl!
    const h = 18 + stretch * 38;
    shape([
      [-14, 2], [-15, -10], [-9, -h], [0, -h - 8], [9, -h], [15, -10], [14, 2],
    ], { fill: '#FFFDF5', stroke: INK, lwPx: 2.8, smooth: .55 });
    // Crushed green Aleppo pistachio coating dots!
    const dots = [[-8, -6], [6, -8], [-2, -15], [7, -18], [-6, -h * .65], [4, -h * .72], [0, -h * .9]];
    for (const [dx, dy] of dots) {
      circle(dx, dy, 2.8, { fill: '#5B9A42', stroke: '#346326', lwPx: .8 });
    }
    X.restore();
  }

  function drawBitterOrange(x, y, s = 1) {
    X.save();
    X.translate(x, y);
    X.scale(s, s);
    circle(0, 0, 13, { fill: '#F48A1E', stroke: INK, lwPx: 2.6 });
    ellipse(-4, -4, 4, 2.5, { fill: '#FFD17A', stroke: null, rot: -.4 });
    shape([[0, -13], [8, -20], [12, -13], [3, -10]], { fill: '#4E9440', stroke: INK, lwPx: 2, smooth: .3 });
    X.restore();
  }

  // ---------- Unified Depth-Sorted Cast Helper ----------
  function addCast(st, P, anchors, id, x, z, opts = {}) {
    const [sx, sy, k] = P.p(x, 0, z);
    const useShadow = fxEnabled('shadows');
    const drawFn = () => {
      const o = { ...opts, noShadow: useShadow || opts.noShadow };
      let a;
      if (id === 'jenna') a = jenna(sx, sy, JENNA_UNIT * k, o);
      else if (id === 'danny') a = danny(sx, sy, DANNY_UNIT * k, o);
      else if (id === 'eve') a = eveEarth(sx, sy, PLUSH_U * k, o);
      else if (id === 'zelie') a = zelieLemonade(sx, sy, PLUSH_U * k, o);
      else if (id === 'kringle') a = kringleCookie(sx, sy, PLUSH_U * k, o);
      else if (id === 'crumble') a = crumbleCookie(sx, sy, PLUSH_U * k, o);
      else if (id === 'bertie') a = bertieRedBus(sx, sy, PLUSH_U * k, o);
      else if (id === 'layalina') a = layalinaCake(sx, sy, PLUSH_U * k, o);
      else if (id === 'mashi') a = mashiBus(sx, sy, PLUSH_U * k, o);
      else if (id === 'zaatar') a = zaatarPie(sx, sy, PLUSH_U * k, o);
      anchors[id] = a;
      return a;
    };
    st.add(z, () => {
      if (useM3) castShadow(drawFn, sx, sy, { reflect: opts.reflect });
      else drawFn();
    });
  }

  // =========================================================================
  // SHOT 1 (0–10 s): Title Splash & Arrival at Damascus International Airport
  // =========================================================================
  function shot01_arrival(t, lt, dur) {
    const p = seg(lt, 0, dur);
    const P = persp({
      x: lerp(0, -10, ease(p)),
      y: lerp(165, 130, ease(p)),
      z: lerp(-150, 120, ease(p)),
      f: 850,
      hy: lerp(550, 585, ease(p)),
    });
    const anchors = {};
    const walkIn = easeOut(seg(lt, 0.8, 4.2));
    const jx = lerp(-240, -110, walkIn), jz = lerp(650, 460, walkIn);
    const dx = lerp(240, 115, walkIn), dz = lerp(660, 470, walkIn);
    const walkBob = lt < 4.2 ? Math.abs(Math.sin(t * 7)) * 1.1 : 0;

    withLight(AIRPORT_LIGHT, () => {
      DA.back(P, t, { splitZ: 300 });
      const st = depthStage(P);

      // Jenna rolling her pink suitcase
      addCast(st, P, anchors, 'jenna', jx, jz, {
        t, giraffe: false, jump: walkBob,
        lean: .04 * wob(t, .8),
        handL: [-3.8, -9.8], handR: [2.8, -15.6 + wob(t, 2.2) * .6], handPoseR: 'wave',
        eyes: lt > 3.6 ? 'happy' : 'open',
        mouth: mouthFor(t, 'jenna', 'smile', null, true),
        lookX: .25,
      });
      st.add(jz - 6, () => {
        const [sx, sy, k] = P.p(jx - 56, 0, jz - 4);
        drawSuitcase(sx, sy, k * 1.15);
      });

      // Danny arriving with huge excitement
      addCast(st, P, anchors, 'danny', dx, dz, {
        t, jump: walkBob + (lt > 4.5 ? Math.max(0, Math.sin(t * 5)) * .7 : 0),
        handL: [-3.8, -16.8], handR: [3.8, -14.8],
        eyes: 'happy',
        mouth: mouthFor(t, 'danny', 'grin', null, true),
        lookX: -.2,
      });

      // All five Palm Pals hopping happily along the central star walkway!
      const palPos = [
        ['eve', -52, 415, .85, 0],
        ['zelie', -14, 400, .9, .5],
        ['kringle', 26, 405, .8, 1.1],
        ['crumble', 64, 415, .85, 1.7],
        ['bertie', -94, 430, .75, 2.3],
      ];
      for (const [id, px0, pz0, bnc, ph] of palPos) {
        const zCur = lerp(pz0 + 180, pz0, walkIn);
        const isEveTalk = id === 'eve' && lt > 7.1;
        addCast(st, P, anchors, id, px0, zCur, {
          t, bounce: bnc, sway: .35,
          jump: isEveTalk ? Math.abs(Math.sin(t * 7)) * .7 : 0,
          drive: id === 'bertie' ? .85 : 0,
          giggle: id === 'zelie' ? .5 : 0,
          eyes: isEveTalk ? 'sparkle' : 'open',
          mouth: mouthFor(t, id, 'smile'),
          emote: isEveTalk ? 'spark' : (id === 'zelie' && lt > 5 ? 'heart' : undefined),
          emoteK: 1,
          seed: ph,
        });
      }

      st.flush();
      DA.front(P, t, { splitZ: 300 });
    });

    grade({ warmth: .05 });
    const titleK = seg(lt, 0.2, 0.9) * (1 - seg(lt, 3.0, 3.8));
    titleCard(titleK);
    locationChip('Damascus International Airport · مطار دمشق الدولي', 'Act 1 · Touchdown in Syria', seg(lt, 3.6, 4.4) * (1 - seg(lt, 9.0, 9.8)));

    showBubbles(t, anchors, {
      jenna: { dx: -250, dy: -165, maxW: 510 },
      eve: { dx: 250, dy: -210, maxW: 540 },
    });
  }

  // =========================================================================
  // SHOT 2 (10–28 s): Airport Surprise — Meet Layalina, Mashi & Zaatar!
  // =========================================================================
  function shot02_airport_surprise(t, lt, dur) {
    const p = seg(lt, 0, dur);
    const P = persp({
      x: lerp(10, 0, ease(p)),
      y: lerp(108, 96, ease(p)),
      z: lerp(155, 195, ease(p)),
      f: 960,
      hy: lerp(590, 600, ease(p)),
    });
    const anchors = {};
    const popK = backOut(seg(lt, 0.2, 0.9));
    const shock = lt >= 0.4 && lt < 4.4;
    const busDuel = lt >= 12.2 && lt < 20.5;

    withLight(AIRPORT_LIGHT, () => {
      DA.back(P, t, { splitZ: 320 });
      const st = depthStage(P);

      // Left group: Jenna, Danny & Original Palm Pals
      addCast(st, P, anchors, 'jenna', -175, 475, {
        t, giraffe: false,
        jump: shock ? kick(lt, .45, 5) * 1.4 : 0,
        handL: [-3.2, shock ? -16.8 : -11.8], handR: [3.2, shock ? -16.8 : -14.8],
        eyes: shock ? 'wide' : 'happy',
        brows: shock ? 'up' : 'none',
        mouth: mouthFor(t, 'jenna', shock ? 'o' : 'smile', null, true),
        lookX: .55,
      });
      addCast(st, P, anchors, 'danny', -108, 492, {
        t,
        jump: shock ? kick(lt, .55, 5) * 1.3 : Math.max(0, Math.sin(t * 4.5)) * .35,
        handL: [-3.5, -14.8], handR: [3.5, -16.2],
        eyes: shock ? 'wide' : 'happy',
        mouth: mouthFor(t, 'danny', shock ? 'o' : 'grin', null, true),
        lookX: .6,
      });

      const origSpecs = [
        ['eve', -132, 425],
        ['zelie', -94, 412],
        ['kringle', -58, 432],
        ['crumble', -22, 422],
        ['bertie', -52, 392],
      ];
      for (const [id, px0, pz0] of origSpecs) {
        const isBertie = id === 'bertie';
        const hop = isBertie && busDuel ? Math.abs(Math.sin(t * 10)) * 1.1 : (shock ? kick(lt, .5, 4.5) * 1.3 : 0);
        addCast(st, P, anchors, id, px0 + (isBertie && busDuel ? Math.sin(t * 8) * 6 : 0), pz0, {
          t,
          bounce: .65,
          jump: hop,
          drive: isBertie && busDuel ? 1 : (isBertie ? .3 : 0),
          giggle: id === 'zelie' && !shock ? .75 : 0,
          eyes: shock ? 'wide' : (isBertie && busDuel ? 'star' : 'happy'),
          mouth: mouthFor(t, id, shock ? 'o' : 'smile'),
          emote: shock && id === 'eve' ? '!' : (isBertie && busDuel ? 'music' : undefined),
          emoteK: 1,
        });
      }

      // Right group: Arabic Palm Pals popping out with a festive welcome sign!
      const rise = lerp(42, 0, popK);
      const arSpecs = [
        ['layalina', 62, 405],
        ['mashi', 112, 396],
        ['zaatar', 162, 412],
      ];
      for (const [id, px0, pz0] of arSpecs) {
        const speaking = !!activeLine(t, id);
        const isMashi = id === 'mashi';
        const isZaatar = id === 'zaatar';
        const isLayalina = id === 'layalina';
        addCast(st, P, anchors, id, px0 + (isMashi && busDuel ? -Math.sin(t * 8) * 6 : 0), pz0, {
          t,
          dy: rise * .12,
          bounce: .85,
          sway: .4,
          jump: speaking ? Math.abs(Math.sin(t * 8)) * .95 : 0,
          sugar: isLayalina ? .85 : 0,
          drive: isMashi && busDuel ? 1 : (isMashi ? .45 : 0),
          steam: isZaatar ? .9 : 0,
          jiggle: isZaatar && speaking ? .55 : 0,
          eyes: speaking ? 'sparkle' : 'happy',
          mouth: mouthFor(t, id, 'grin'),
          emote: isLayalina && lt < 4.5 ? 'crescent' : (isZaatar && lt > 7.8 && lt < 12.4 ? 'heart' : (isMashi && lt > 16.0 ? 'spark' : undefined)),
          emoteK: 1,
        });
      }

      // Welcome sign standing cheerfully beside Layalina & Zaatar (plush-sized, centered inside frame!)
      st.add(448, () => {
        const [sx, sy, k] = P.p(172, 0, 448);
        drawWelcomeSign(sx, sy, k * .42 * clamp(popK), wob(t, 1.8) * .05);
      });

      st.flush();
      DA.front(P, t, { splitZ: 320 });
    });

    // Comic SFX on the surprise pop & Bertie/Mashi horn greeting!
    if (lt >= .35 && lt < 1.3) sfx('SURPRISE!', 1260, 430, 62, '#FFE066', lt - .35);
    if (lt >= 12.5 && lt < 13.5) sfx('BEEP-BEEP!', 740, 560, 54, '#FF6B7A', lt - 12.5);
    if (lt >= 16.2 && lt < 17.2) sfx('TOOT-TOOT!', 1260, 540, 56, '#62D4AD', lt - 16.2);

    showBubbles(t, anchors, {
      layalina: { dx: 240, dy: -225, maxW: 540 },
      jenna: { dx: -210, dy: -165, maxW: 500 },
      zaatar: { dx: 210, dy: -225, maxW: 540 },
      bertie: { dx: -240, dy: -230, maxW: 500 },
      mashi: { dx: 220, dy: -235, maxW: 520 },
    });
  }

  // =========================================================================
  // SHOT 3 (28–48 s): Umayyad Mosque Courtyard — Doves, Gold & 3,000 Years
  // =========================================================================
  function shot03_umayyad_courtyard(t, lt, dur) {
    const p = seg(lt, 0, dur);
    const P = persp({
      x: lerp(-35, 35, ease(p)),
      y: lerp(155, 130, ease(p)),
      z: lerp(20, 145, ease(p)),
      f: 880,
      hy: lerp(540, 575, ease(p)),
    });
    const anchors = {};
    const dannySlide = easeOut(seg(lt, 0.4, 3.2));

    withLight(SUNNY_DAMASCUS, () => {
      UM.back(P, t, { splitZ: 340, birds: 1 });
      const st = depthStage(P);

      // Jenna holding her sketchbook (wearing a graceful headscarf at the Umayyad Mosque)
      addCast(st, P, anchors, 'jenna', -170, 455, {
        t, giraffe: false, headscarf: true,
        handL: [-2.4, -12.6], handR: [2.2, -13.4],
        eyes: 'sparkle',
        mouth: mouthFor(t, 'jenna', 'smile', null, true),
        lookX: .5, lookY: -.25,
      });
      st.add(445, () => {
        const [sx, sy, k] = P.p(-154, 68, 445);
        drawSketchbook(sx, sy, k * .46, -.12, false);
      });

      // Danny sliding joyfully across the gleaming Damascene marble floor!
      const dannyX = lerp(-20, 118, dannySlide);
      addCast(st, P, anchors, 'danny', dannyX, 470, {
        t, reflect: true,
        lean: lt < 3.2 ? -.22 : .04 * wob(t, 1.2),
        jump: lt < 3.2 ? .6 : 0,
        handL: [-4.2, -16.4], handR: [4.2, -15.8],
        eyes: 'happy',
        mouth: mouthFor(t, 'danny', 'grin', null, true),
        lookY: -.2,
      });

      // Plushies gathered across the gleaming marble courtyard (with subtle marble reflection!)
      const crew = [
        ['eve', -92, 410],
        ['zelie', -52, 422],
        ['kringle', -14, 434],
        ['crumble', 28, 412],
        ['bertie', -126, 430],
        ['layalina', 74, 410],
        ['zaatar', 120, 418],
        ['mashi', 166, 428],
      ];
      for (const [id, px0, pz0] of crew) {
        const speaking = !!activeLine(t, id);
        addCast(st, P, anchors, id, px0, pz0, {
          t, reflect: true,
          bounce: speaking ? .95 : .45,
          sway: .28,
          jump: speaking ? Math.abs(Math.sin(t * 7.5)) * .85 : 0,
          sugar: id === 'layalina' ? .65 : 0,
          steam: id === 'zaatar' ? .7 : 0,
          eyes: speaking ? 'sparkle' : 'open',
          lookY: id === 'eve' || id === 'crumble' ? -.45 : -.15,
          mouth: mouthFor(t, id, 'smile'),
          emote: id === 'eve' && lt > 10.8 && lt < 16.3 ? 'spark' : (id === 'crumble' && lt > 21.0 ? '!' : undefined),
          emoteK: 1,
        });
      }

      st.flush();
      UM.front(P, t, { splitZ: 340, birds: 1 });
    });

    grade({ warmth: .06 });
    locationChip('The Umayyad Mosque · الجامع الأموي', 'Built 706–715 CE · Dome of the Treasury & Golden Mosaics', seg(lt, .3, 1.0) * (1 - seg(lt, 5.2, 6.0)));

    showBubbles(t, anchors, {
      danny: { dx: 220, dy: -165, maxW: 510 },
      layalina: { dx: 225, dy: -225, maxW: 540 },
      eve: { dx: -230, dy: -225, maxW: 520 },
      zaatar: { dx: 220, dy: -230, maxW: 540 },
      crumble: { dx: -210, dy: -225, maxW: 520 },
    });
  }

  // =========================================================================
  // SHOT 4 (48–64 s): Inside the Umayyad Mosque Prayer Hall
  // =========================================================================
  function shot04_umayyad_interior(t, lt, dur) {
    const p = seg(lt, 0, dur);
    const P = persp({
      x: lerp(25, -20, ease(p)),
      y: lerp(135, 118, ease(p)),
      z: lerp(10, 120, ease(p)),
      f: 900,
      hy: lerp(555, 575, ease(p)),
    });
    const anchors = {};

    withLight(INTERIOR_GOLD, () => {
      UM.back(P, t, { splitZ: 300, interior: true });
      const st = depthStage(P);

      addCast(st, P, anchors, 'jenna', -172, 415, {
        t, giraffe: false, headscarf: true,
        handL: [-2.2, -12.8], handR: [2.4, -14.2],
        eyes: 'sparkle',
        mouth: mouthFor(t, 'jenna', 'smile', null, true),
        lookY: -.35,
      });
      addCast(st, P, anchors, 'danny', 185, 418, {
        t,
        handL: [-3.0, -10.8], handR: [3.0, -10.8],
        eyes: 'wide',
        mouth: mouthFor(t, 'danny', 'smile', null, true),
        lookY: -.35,
      });

      const crew = [
        ['bertie', -120, 396],
        ['eve', -86, 384],
        ['zelie', -50, 376],
        ['kringle', -14, 386],
        ['crumble', 22, 392],
        ['layalina', 58, 380],
        ['zaatar', 94, 386],
        ['mashi', 130, 398],
      ];
      for (const [id, px0, pz0] of crew) {
        const speaking = !!activeLine(t, id);
        addCast(st, P, anchors, id, px0, pz0, {
          t,
          bounce: speaking ? .65 : .25,
          sway: .22,
          sugar: id === 'layalina' ? .55 : 0,
          eyes: speaking ? 'happy' : 'open',
          lookY: -.3,
          mouth: mouthFor(t, id, 'smile'),
          emote: id === 'zelie' && lt > 14.6 ? 'heart' : undefined,
          emoteK: 1,
        });
      }

      st.flush();
      UM.front(P, t, { splitZ: 300, interior: true });
    });

    grade({ warmth: .10 });
    locationChip('Inside the Prayer Hall · حرم الجامع الأموي', 'Shrine of Prophet Yahya (John the Baptist)', seg(lt, .3, 1.0) * (1 - seg(lt, 4.4, 5.2)));

    showBubbles(t, anchors, {
      jenna: { dx: -200, dy: -165, maxW: 510 },
      layalina: { dx: 225, dy: -225, maxW: 550 },
      kringle: { dx: -220, dy: -225, maxW: 520 },
      zelie: { dx: -215, dy: -225, maxW: 520 },
    });
  }

  // =========================================================================
  // SHOT 5 (64–86 s): Al-Azm Palace Courtyard — Ablaq Stripes, Fountain & Orange!
  // =========================================================================
  function shot05_azm_courtyard(t, lt, dur) {
    const p = seg(lt, 0, dur);
    // Keep the octagonal fountain (-110, 360, r=132) sparkling in left foreground while all characters stand cleanly on stone paving!
    const P = persp({
      x: lerp(65, 110, ease(p)),
      y: lerp(146, 126, ease(p)),
      z: lerp(120, 225, ease(p)),
      f: 880,
      hy: lerp(555, 578, ease(p)),
    });
    const anchors = {};
    const orangeDropT = 22.0; // 102.0s scene time: bitter orange falls onto Mashi's roof rack!
    const orangeLanded = lt >= orangeDropT + .45;

    withLight(SUNNY_DAMASCUS, () => {
      AP.back(P, t, { splitZ: 495, birds: .8 });
      const st = depthStage(P);

      // Jenna admiring the ablaq arches on the stone plaza behind/right of the fountain
      addCast(st, P, anchors, 'jenna', -28, 635, {
        t, giraffe: false,
        handL: [-2.6, -12.6], handR: [2.8, -14.0],
        eyes: 'happy',
        mouth: mouthFor(t, 'jenna', 'smile', null, true),
        lookX: .35,
      });

      // Danny holding up a Minecraft grass block in amazement at the ablaq striped stone!
      addCast(st, P, anchors, 'danny', 62, 625, {
        t,
        jump: lt < 4.5 ? Math.abs(Math.sin(t * 7)) * .95 : 0,
        handL: [-3.4, -14.2], handR: [3.2, -16.2],
        eyes: lt < 5 ? 'wide' : 'happy',
        mouth: mouthFor(t, 'danny', 'grin', null, true),
        lookY: -.25,
      });
      st.add(615, () => {
        const a = anchors.danny;
        if (a?.handR) dannyBlock(a.handR[0] + 6, a.handR[1] - 18, 22, { ang: wob(t, 1.5) * .18 });
      });

      // All 8 plushies fanned neatly on the sunlit stone plaza beside the fountain & orange tree
      const crew = [
        ['bertie', -12, 575],
        ['crumble', 32, 565],
        ['eve', 74, 558],
        ['zelie', 114, 552],
        ['kringle', 154, 565],
        ['layalina', 194, 556],
        ['zaatar', 238, 564],
        ['mashi', 284, 572],
      ];
      for (const [id, px0, pz0] of crew) {
        const speaking = !!activeLine(t, id);
        const isMashi = id === 'mashi';
        const bonkSq = isMashi ? kick(lt, orangeDropT + .42, 7) * .22 : 0;
        addCast(st, P, anchors, id, px0, pz0, {
          t,
          bounce: speaking ? .95 : .48,
          sway: .3,
          sq: bonkSq,
          jump: speaking ? Math.abs(Math.sin(t * 7.5)) * .85 : 0,
          giggle: id === 'zelie' && lt > 17.2 ? 1 : .35,
          sugar: id === 'layalina' ? .7 : 0,
          steam: id === 'zaatar' ? .8 : 0,
          drive: isMashi && orangeLanded ? .85 : 0,
          eyes: isMashi && lt >= orangeDropT + .42 && lt < orangeDropT + 1.1 ? 'wide' : (speaking ? 'sparkle' : 'happy'),
          mouth: mouthFor(t, id, 'smile'),
          emote: id === 'zelie' && lt > 17.3 && lt < 22.4 ? 'music' : (isMashi && orangeLanded ? 'spark' : undefined),
          emoteK: 1,
        });
      }

      // Falling bitter orange (naranj) landing right on Mashi's roof rack!
      if (lt >= orangeDropT) {
        st.add(568, () => {
          const dropK = easeIn(seg(lt, orangeDropT, orangeDropT + .45));
          const bounceH = orangeLanded ? Math.abs(Math.sin((lt - orangeDropT - .45) * 10)) * Math.exp(-(lt - orangeDropT - .45) * 4.5) * 24 : 0;
          const [mx, my, mk] = P.p(284, 0, 572);
          const targetY = my - PLUSH_U * mk * 10.2;
          const oy = lerp(targetY - 290, targetY, dropK) - bounceH;
          drawBitterOrange(mx - 6 * mk, oy, mk * 1.15);
        });
      }

      st.flush();
      AP.front(P, t, { splitZ: 495, birds: .8 });
    });

    if (lt >= orangeDropT + .42 && lt < orangeDropT + 1.35) {
      sfx('PLOP!', 1440, 540, 52, '#FF9A3C', lt - (orangeDropT + .42));
    }

    grade({ warmth: .05 });
    locationChip('Al-Azm Palace · قصر العظم', 'Built 1749 · Ablaq Masonry, Fountains & Bitter-Orange Gardens', seg(lt, .3, 1.0) * (1 - seg(lt, 4.8, 5.6)));

    showBubbles(t, anchors, {
      danny: { dx: -210, dy: -170, maxW: 540 },
      zaatar: { dx: -210, dy: -230, maxW: 540 },
      layalina: { dx: -215, dy: -225, maxW: 550 },
      zelie: { dx: -210, dy: -225, maxW: 520 },
      mashi: { dx: -235, dy: -235, maxW: 520 },
    });
  }

  // =========================================================================
  // SHOT 6 (86–102 s): Inside Al-Azm Palace Qa'a Reception Hall
  // =========================================================================
  function shot06_azm_qaa(t, lt, dur) {
    const p = seg(lt, 0, dur);
    const P = persp({
      x: lerp(-20, 20, ease(p)),
      y: lerp(130, 118, ease(p)),
      z: lerp(-40, 60, ease(p)),
      f: 880,
      hy: lerp(555, 570, ease(p)),
    });
    const anchors = {};

    withLight(INTERIOR_GOLD, () => {
      AP.back(P, t, { splitZ: 280, interior: true });
      const st = depthStage(P);

      // Jenna sketching the painted ajami wood ceiling
      addCast(st, P, anchors, 'jenna', -145, 360, {
        t, giraffe: false,
        handL: [-2.2, -13.0], handR: [2.6, -14.8 + wob(t, 4) * .4],
        eyes: 'sparkle',
        mouth: mouthFor(t, 'jenna', 'smile', null, true),
        lookY: -.35,
      });
      st.add(350, () => {
        const [sx, sy, k] = P.p(-128, 70, 350);
        drawSketchbook(sx, sy, k * .46, -.08, false);
      });

      addCast(st, P, anchors, 'danny', 155, 370, {
        t,
        handL: [-3.2, -13.5], handR: [3.2, -13.5],
        eyes: 'happy',
        mouth: mouthFor(t, 'danny', 'grin', null, true),
        lookY: -.25,
      });

      const crew = [
        ['eve', -86, 338],
        ['zelie', -48, 345],
        ['kringle', -8, 335],
        ['crumble', 32, 348],
        ['bertie', -116, 372],
        ['layalina', 72, 340],
        ['zaatar', 112, 348],
        ['mashi', 142, 380],
      ];
      for (const [id, px0, pz0] of crew) {
        const speaking = !!activeLine(t, id);
        addCast(st, P, anchors, id, px0, pz0, {
          t,
          bounce: speaking ? .85 : .38,
          sway: .26,
          jump: speaking ? Math.abs(Math.sin(t * 7)) * .75 : 0,
          steam: id === 'zaatar' ? .85 : 0,
          sugar: id === 'layalina' ? .6 : 0,
          eyes: id === 'kringle' && speaking ? 'happy' : (speaking ? 'sparkle' : 'open'),
          mouth: mouthFor(t, id, 'smile'),
          emote: id === 'eve' && lt > 5.5 && lt < 10.5 ? 'spark' : (id === 'kringle' && lt > 10.5 && lt < 14.5 ? 'heart' : undefined),
          emoteK: 1,
        });
      }

      st.flush();
      AP.front(P, t, { splitZ: 280, interior: true });
    });

    grade({ warmth: .09 });
    locationChip("Al-Azm Palace · Qa'a Reception Hall", 'Hand-Painted Ajami Woodwork & Indoor Marble Fountain', seg(lt, .3, 1.0) * (1 - seg(lt, 4.4, 5.2)));

    showBubbles(t, anchors, {
      jenna: { dx: -195, dy: -170, maxW: 530 },
      eve: { dx: -215, dy: -225, maxW: 510 },
      kringle: { dx: 220, dy: -225, maxW: 510 },
      zaatar: { dx: 200, dy: -230, maxW: 540 },
    });
  }

  // =========================================================================
  // SHOT 7 (102–126 s): Souq al-Hamidiyah — Starry Roof, Spices & Roman Columns!
  // =========================================================================
  function shot07_souq_afternoon(t, lt, dur) {
    const p = seg(lt, 0, dur);
    const P = persp({
      x: lerp(-15, 18, ease(p)),
      y: lerp(155, 132, ease(p)),
      z: lerp(-110, 90, ease(p)),
      f: 860,
      hy: lerp(565, 585, ease(p)),
    });
    const anchors = {};

    withLight(SUNNY_DAMASCUS, () => {
      SH.back(P, t, { splitZ: 310, sunbeams: 1, evening: 0 });
      const st = depthStage(P);

      addCast(st, P, anchors, 'jenna', -156, 442, {
        t, giraffe: false,
        handL: [-2.8, -12.6], handR: [2.8, -16.0],
        eyes: 'sparkle',
        mouth: mouthFor(t, 'jenna', 'smile', null, true),
        lookY: lt < 6 ? -.5 : -.15,
      });
      addCast(st, P, anchors, 'danny', 168, 448, {
        t,
        handL: [-3.2, -14.8], handR: [3.2, -16.0],
        eyes: 'happy',
        mouth: mouthFor(t, 'danny', 'grin', null, true),
        lookY: -.25,
      });

      const crew = [
        ['bertie', -116, 400],
        ['zelie', -80, 380],
        ['eve', -44, 388],
        ['crumble', -8, 384],
        ['kringle', 28, 392],
        ['layalina', 64, 382],
        ['zaatar', 98, 374],
        ['mashi', 132, 398],
      ];
      for (const [id, px0, pz0] of crew) {
        const speaking = !!activeLine(t, id);
        addCast(st, P, anchors, id, px0, pz0, {
          t,
          bounce: speaking ? 1.0 : .55,
          sway: .35,
          jump: speaking ? Math.abs(Math.sin(t * 8)) * .9 : 0,
          giggle: id === 'zelie' ? .8 : 0,
          sugar: id === 'layalina' ? .75 : 0,
          steam: id === 'zaatar' ? 1.0 : 0,
          drive: (id === 'mashi' || id === 'bertie') ? .55 : 0,
          eyes: speaking ? 'sparkle' : 'happy',
          lookY: id === 'zelie' && lt < 5 ? -.65 : -.1,
          mouth: mouthFor(t, id, 'smile'),
          emote: id === 'zaatar' && lt > 17.0 && lt < 22.8 ? 'heart' : (id === 'zelie' && lt < 5.9 ? 'spark' : (id === 'crumble' && lt > 22.9 ? '!' : undefined)),
          emoteK: 1,
        });
      }

      st.flush();
      SH.front(P, t, { splitZ: 310, sunbeams: 1, evening: 0 });
    });

    grade({ warmth: .07 });
    locationChip('Souq al-Hamidiyah · سوق الحميدية', 'Damascus Silk, Spices & Ancient Roman Temple of Jupiter', seg(lt, .3, 1.0) * (1 - seg(lt, 4.8, 5.6)));

    showBubbles(t, anchors, {
      zelie: { dx: -210, dy: -230, maxW: 520 },
      layalina: { dx: -200, dy: -225, maxW: 540 },
      eve: { dx: -215, dy: -225, maxW: 540 },
      zaatar: { dx: 200, dy: -235, maxW: 520 },
      crumble: { dx: -200, dy: -225, maxW: 520 },
      jenna: { dx: -195, dy: -165, maxW: 500 },
    });
  }

  // =========================================================================
  // SHOT 8 (126–146 s): Bakdash Booza — Stretchy Pistachio Ice Cream Party!
  // =========================================================================
  function shot08_bakdash_booza(t, lt, dur) {
    const p = seg(lt, 0, dur);
    const P = persp({
      x: lerp(-55, -35, ease(p)),
      y: lerp(128, 112, ease(p)),
      z: lerp(130, 190, ease(p)),
      f: 940,
      hy: lerp(585, 600, ease(p)),
    });
    const anchors = {};
    const stretchK = easeOut(seg(lt, 5.4, 8.6)) * (.65 + .35 * Math.sin(t * 4));

    withLight(SUNNY_DAMASCUS, () => {
      SH.back(P, t, { splitZ: 340, sunbeams: 1, evening: 0 });
      const st = depthStage(P);

      // Jenna enjoying her booza cone
      addCast(st, P, anchors, 'jenna', -155, 455, {
        t, giraffe: false,
        handL: [-2.6, -13.0], handR: [2.8, -14.8],
        eyes: 'happy',
        mouth: mouthFor(t, 'jenna', 'grin', null, true),
      });
      st.add(445, () => {
        const a = anchors.jenna;
        if (a?.handR) drawBoozaCone(a.handR[0] + 4, a.handR[1] - 10, .95, .25);
      });

      // Danny stretching his pistachio booza super high!!
      addCast(st, P, anchors, 'danny', 65, 450, {
        t,
        jump: lt > 5.4 && lt < 10.1 ? Math.abs(Math.sin(t * 7)) * .95 : 0,
        handL: [-3.4, -14.0], handR: [3.4, -17.0],
        eyes: lt > 5.4 && lt < 10.0 ? 'star' : 'happy',
        mouth: mouthFor(t, 'danny', 'grin', null, true),
      });
      st.add(440, () => {
        const a = anchors.danny;
        if (a?.handR) drawBoozaCone(a.handR[0] + 4, a.handR[1] - 8, 1.05, stretchK);
      });

      const crew = [
        ['kringle', -142, 424],
        ['layalina', -104, 412],
        ['zelie', -66, 406],
        ['eve', -26, 412],
        ['crumble', 12, 422],
        ['bertie', 48, 418],
        ['zaatar', 108, 418],
        ['mashi', 146, 426],
      ];
      for (const [id, px0, pz0] of crew) {
        const speaking = !!activeLine(t, id);
        addCast(st, P, anchors, id, px0, pz0, {
          t,
          bounce: speaking ? 1.0 : .65,
          sway: .35,
          jump: speaking ? Math.abs(Math.sin(t * 8.5)) * 1.05 : 0,
          giggle: id === 'zelie' ? 1 : 0,
          sugar: id === 'layalina' ? .9 : 0,
          steam: id === 'zaatar' ? .8 : 0,
          drive: id === 'bertie' && lt > 18.2 ? .95 : 0,
          eyes: speaking ? 'star' : 'happy',
          mouth: mouthFor(t, id, 'grin'),
          emote: id === 'zelie' && lt > 10.1 && lt < 13.8 ? 'heart' : (id === 'eve' && lt > 13.9 && lt < 18.2 ? 'spark' : undefined),
          emoteK: 1,
        });
      }

      // Cute plush-sized mini booza cones beside Zelie & Eve!
      st.add(398, () => {
        const [zx, zy, zk] = P.p(-66, 22, 402);
        drawBoozaCone(zx + 22 * zk, zy, zk * .38, .22);
        const [ex, ey, ek] = P.p(-26, 22, 408);
        drawBoozaCone(ex + 22 * ek, ey, ek * .38, .18);
      });

      st.flush();
      SH.front(P, t, { splitZ: 340, sunbeams: 1, evening: 0 });
    });

    if (lt >= 4.4 && lt < 5.4) sfx('THUMP! THUMP!', 640, 440, 52, '#FFE066', lt - 4.4);

    locationChip('Bakdash Ice Cream · بوظة بكداش', 'Hand-Pounded Mastic & Aleppo Pistachio Booza', seg(lt, .3, 1.0) * (1 - seg(lt, 4.4, 5.2)));

    showBubbles(t, anchors, {
      layalina: { dx: -210, dy: -225, maxW: 540 },
      danny: { dx: 225, dy: -175, maxW: 510 },
      zelie: { dx: -215, dy: -225, maxW: 500 },
      eve: { dx: 220, dy: -225, maxW: 500 },
      bertie: { dx: 225, dy: -230, maxW: 500 },
    });
  }

  // =========================================================================
  // SHOT 9 (146–164 s): Evening Lantern Glow — One Big Family Under Damascus Stars
  // =========================================================================
  function shot09_evening_finale(t, lt, dur) {
    const p = seg(lt, 0, dur);
    const P = persp({
      x: 0,
      y: lerp(136, 124, ease(p)),
      z: lerp(70, 125, ease(p)),
      f: 900,
      hy: lerp(572, 588, ease(p)),
    });
    const anchors = {};
    const partyBounce = lt >= 19.2;

    withLight(EVENING_LANTERN, () => {
      SH.back(P, t, { splitZ: 310, sunbeams: 0, evening: 1 });
      const st = depthStage(P);

      // Jenna proudly holding up her finished 10-character travel comic!
      addCast(st, P, anchors, 'jenna', -145, 440, {
        t, giraffe: false,
        jump: partyBounce ? Math.abs(Math.sin(t * 7)) * .9 : 0,
        handL: [-2.8, -14.8], handR: [3.2, -16.0],
        eyes: 'happy',
        mouth: mouthFor(t, 'jenna', 'grin', null, true),
      });
      st.add(430, () => {
        const [sx, sy, k] = P.p(-116, 86, 430);
        drawSketchbook(sx, sy, k * .62, -.05 + wob(t, 1.6) * .04, true);
      });

      // Danny flashing a big thumbs-up / Minecraft grin
      addCast(st, P, anchors, 'danny', 148, 442, {
        t,
        jump: partyBounce ? Math.abs(Math.sin(t * 7 + .8)) * 1.1 : 0,
        handL: [-3.4, -15.4], handR: [3.6, -16.8], handPoseR: 'thumb',
        eyes: 'happy',
        mouth: mouthFor(t, 'danny', 'grin', null, true),
      });

      // All 8 plushies lined up together in a joyful crescent arc!
      const lineup = [
        ['bertie', -116, 396],
        ['kringle', -82, 386],
        ['zelie', -48, 378],
        ['eve', -14, 374],
        ['layalina', 22, 374],
        ['zaatar', 58, 378],
        ['mashi', 94, 386],
        ['crumble', 124, 398],
      ];
      lineup.forEach(([id, px0, pz0], idx) => {
        const speaking = !!activeLine(t, id);
        const wave = partyBounce ? Math.max(0, Math.sin((t * 1.7 - idx / 8) * TAU)) : 0;
        addCast(st, P, anchors, id, px0, pz0, {
          t,
          bounce: partyBounce ? 1.0 : (speaking ? .9 : .55),
          sway: .38,
          jump: speaking ? Math.abs(Math.sin(t * 7.5)) * .85 : wave * 1.15,
          giggle: id === 'zelie' ? .85 : 0,
          sugar: id === 'layalina' ? 1.0 : 0,
          steam: id === 'zaatar' ? .9 : 0,
          drive: (id === 'mashi' || id === 'bertie') ? .9 : 0,
          eyes: (speaking || partyBounce) ? 'sparkle' : 'happy',
          mouth: mouthFor(t, id, 'grin'),
          emote: id === 'layalina' ? 'crescent' : (id === 'eve' && lt < 7.3 ? 'heart' : (id === 'zaatar' && partyBounce ? 'heart' : (id === 'mashi' && partyBounce ? 'music' : undefined))),
          emoteK: 1,
        });
      });

      // Mashi still proudly wears his souvenir Damascus bitter orange on his roof rack!
      st.add(382, () => {
        const [mx, my, mk] = P.p(94, 0, 386);
        drawBitterOrange(mx - 4 * mk, my - PLUSH_U * mk * 10.2, mk * 1.0);
      });

      st.flush();
      SH.front(P, t, { splitZ: 310, sunbeams: 0, evening: 1 });
    });

    grade({ warmth: .12 });

    showBubbles(t, anchors, {
      eve: { dx: -210, dy: -235, maxW: 560 },
      jenna: { dx: -190, dy: -175, maxW: 520 },
      mashi: { dx: 210, dy: -235, maxW: 520 },
      danny: { dx: 195, dy: -175, maxW: 530 },
      layalina: { dx: 205, dy: -235, maxW: 480 },
    });
  }

  // =========================================================================
  // SHOT 10 (164–170 s): Closing Card, Group Wave & Iris-Out
  // =========================================================================
  function shot10_closing(t, lt, dur) {
    const P = persp({
      x: 0,
      y: 124,
      z: lerp(125, 95, ease(seg(lt, 0, dur))),
      f: 900,
      hy: 588,
    });
    const anchors = {};

    withLight(EVENING_LANTERN, () => {
      SH.back(P, t, { splitZ: 310, sunbeams: 0, evening: 1 });
      const st = depthStage(P);

      addCast(st, P, anchors, 'jenna', -145, 440, {
        t, giraffe: false,
        jump: Math.abs(Math.sin(t * 6.5)) * .8,
        handL: [-2.8, -14.8], handR: [3.0, -16.8 + wob(t, 4) * .6], handPoseR: 'wave',
        eyes: 'happy', mouth: 'grin',
      });
      addCast(st, P, anchors, 'danny', 148, 442, {
        t,
        jump: Math.abs(Math.sin(t * 6.5 + .9)) * .9,
        handL: [-3.4, -16.8 + wob(t, 4) * .6], handR: [3.4, -16.8],
        eyes: 'happy', mouth: 'grin',
      });

      const lineup = [
        ['bertie', -116, 396], ['kringle', -82, 386], ['zelie', -48, 378], ['eve', -14, 374],
        ['layalina', 22, 374], ['zaatar', 58, 378], ['mashi', 94, 386], ['crumble', 124, 398],
      ];
      lineup.forEach(([id, px0, pz0], idx) => {
        const wave = Math.max(0, Math.sin((t * 1.8 - idx / 8) * TAU));
        addCast(st, P, anchors, id, px0, pz0, {
          t, bounce: 1, sway: .4, jump: wave * 1.1,
          sugar: id === 'layalina' ? 1 : 0,
          steam: id === 'zaatar' ? .9 : 0,
          drive: (id === 'mashi' || id === 'bertie') ? .9 : 0,
          eyes: 'happy', mouth: 'grin',
          emote: id === 'layalina' ? 'crescent' : (id === 'eve' ? 'heart' : undefined),
          emoteK: 1,
        });
      });

      st.flush();
      SH.front(P, t, { splitZ: 310, sunbeams: 0, evening: 1 });
    });

    grade({ warmth: .12 });
    titleCard(seg(lt, .2, .9), 'Palm Pals Adventures in Syria', 'شكراً دمشق! · The End!');

    // Gentle iris-out over the final 2 seconds
    if (lt > 4.0) {
      const r = lerp(1280, 0, easeIn(seg(lt, 4.0, 5.85)));
      iris(W * .5, H * .56, r);
    }
  }

  scene({
    fx: { lighting: true, shadows: true },
    intro: { style: 'classic', showTitle: true, title: 'Palm Pals Adventures in Syria', subtitle: "Sami's Shorts", dur: 12 },
    duration: 214,
    fps: 24,
    bpm: 108,
    extraBottom: 112,
    drawFooter: drawArabicFooter,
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
