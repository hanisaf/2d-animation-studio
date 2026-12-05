// engine/stopmotion.js: Hybrid 2.5D Diorama + Articulated Cutout Puppet stop-motion runtime.
//
// Pure stateless functions of `t` (no Math.random(), no cross-frame mutable state), compatible with:
//   - live Studio scrubbing & WebCodecs MP4 / GIF / SVG export
//   - parallel headless worker rendering (render.mjs) & --sheet contact sheets
//   - offline standalone JavaScript scene bundles (studio/javascript-export.js)

let SM_DEBUG = typeof location !== 'undefined' && /[?&]smDebug=1\b/.test(location.search);
function setSmDebug(v) { SM_DEBUG = !!v; return SM_DEBUG; }

// Registry populated by puppet.js manifests (`smRegisterPuppet(id, spec)`) and scene asset loaders
const SM_PUPPET_SPECS = {};
const SM_SCENE_IMAGES = {}; // sceneId -> Set of relative URLs to inline during standalone JS export
const _SM_OWNED_CANVASES = []; // tracked canvases freed on standalone player destroy()

function smRegisterPuppet(id, spec) {
  SM_PUPPET_SPECS[id] = spec;
  return spec;
}
function smGetPuppetSpec(id) { return SM_PUPPET_SPECS[id] || null; }

function smResolveUrl(url) {
  if (typeof SM_EMBEDDED_IMAGES !== 'undefined' && SM_EMBEDDED_IMAGES && SM_EMBEDDED_IMAGES[url]) {
    return SM_EMBEDDED_IMAGES[url];
  }
  return url;
}

function smTrackSceneUrl(sceneId, url) {
  if (!sceneId || !url || /^(data:|blob:)/.test(url)) return;
  (SM_SCENE_IMAGES[sceneId] ??= new Set()).add(url);
}

// ---------- 1. Stepped Clock & Deterministic Hand-Jitter ----------

function smFrame(t, fps = 12, phase = 0) {
  return Math.floor((Math.max(0, t) + phase) * fps + 1e-6);
}

function smClock(t, o = {}) {
  const fps = o.fps ?? 12, phase = o.phase ?? 0, stepDur = 1 / fps;
  const frame = smFrame(t, fps, phase);
  const steppedT = Math.max(0, (frame / fps) - phase);
  return { t: steppedT, frame, stepDur, fps, u: clamp((t - steppedT) / stepDur) };
}

function smKf(t, keys, o = {}) {
  const clk = smClock(t, o);
  return kf(clk.t, keys, o.easeFn || ease);
}

// Deterministic per-bone / per-prop finger-nudge imperfection for a given stepped frame.
function smJitter(frame, seed = 0, o = {}) {
  const mult = o.moving === false ? 0.12 : (typeof o.moving === 'number' ? o.moving : 1);
  const xy = (o.xy ?? 0.75) * mult;
  const rot = (o.rot ?? 0.0055) * mult;
  const sc = (o.scale ?? 0.0025) * mult;
  const r = mulberry((Math.imul(frame | 0, 2654435761) ^ _seedHash(seed) ^ 0x517CC1B7) | 0);
  return {
    dx: (r() * 2 - 1) * xy,
    dy: (r() * 2 - 1) * xy,
    rot: (r() * 2 - 1) * rot,
    sx: 1 + (r() * 2 - 1) * sc,
    sy: 1 + (r() * 2 - 1) * sc,
  };
}

// ---------- 2. Boiling Tactile Material Patterns (Clay, Felt, Paper) ----------

const _SM_TILE_SIZE = 192;
const _SM_MAT_SEEDS = [101, 227, 389, 541];
const _SM_MAT_TILES = {};
const _SM_MAT_PATS = new WeakMap();

function _makeMaterialTile(material, seed) {
  const S = _SM_TILE_SIZE;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const c = cv.getContext('2d');
  const id = c.createImageData(S, S), d = id.data;
  const r = mulberry(seed);

  if (material === 'clay') {
    // Matte polymer clay micro-dimples + subtle thumbprint ridges
    for (let i = 0; i < d.length; i += 4) {
      const v = r();
      if (v < 0.32) {
        d[i] = 255; d[i + 1] = 246; d[i + 2] = 232; d[i + 3] = Math.round(r() * 18);
      } else if (v > 0.70) {
        d[i] = 44; d[i + 1] = 24; d[i + 2] = 34; d[i + 3] = Math.round(r() * 20);
      }
    }
    c.putImageData(id, 0, 0);
    c.lineCap = 'round';
    for (let k = 0; k < 26; k++) {
      const cx = r() * S, cy = r() * S, rad = 10 + r() * 18, a0 = r() * TAU;
      c.strokeStyle = k % 2 ? 'rgba(255,248,236,0.08)' : 'rgba(46,24,36,0.08)';
      c.lineWidth = 1.1 + r() * 0.9;
      for (let ring = 0; ring < 3; ring++) {
        const rr = rad + ring * 3.1;
        // Wrap around tile edges so pattern repeats seamlessly
        for (const ox of [-S, 0, S]) {
          for (const oy of [-S, 0, S]) {
            if (cx + ox + rr < 0 || cx + ox - rr > S || cy + oy + rr < 0 || cy + oy - rr > S) continue;
            c.beginPath();
            c.arc(cx + ox, cy + oy, rr, a0, a0 + 1.1 + r() * 0.7);
            c.stroke();
          }
        }
      }
    }
  } else if (material === 'felt') {
    // Needle-felted wool weave + crisscrossed fine fibers
    for (let i = 0; i < d.length; i += 4) {
      const v = r();
      if (v < 0.42) {
        d[i] = 255; d[i + 1] = 250; d[i + 2] = 240; d[i + 3] = Math.round(r() * 22);
      } else if (v > 0.62) {
        d[i] = 48; d[i + 1] = 28; d[i + 2] = 38; d[i + 3] = Math.round(r() * 24);
      }
    }
    c.putImageData(id, 0, 0);
    c.lineCap = 'round';
    for (let k = 0; k < 140; k++) {
      const x0 = r() * S, y0 = r() * S, ang = r() * TAU, len = 5 + r() * 11;
      const x1 = x0 + Math.cos(ang) * len, y1 = y0 + Math.sin(ang) * len;
      const mx = (x0 + x1) * 0.5 + (r() - 0.5) * 4, my = (y0 + y1) * 0.5 + (r() - 0.5) * 4;
      c.strokeStyle = r() > 0.46 ? 'rgba(255,250,242,0.13)' : 'rgba(44,24,34,0.11)';
      c.lineWidth = 0.8 + r() * 0.9;
      for (const ox of [-S, 0, S]) {
        for (const oy of [-S, 0, S]) {
          if (Math.max(x0, x1) + ox < 0 || Math.min(x0, x1) + ox > S) continue;
          if (Math.max(y0, y1) + oy < 0 || Math.min(y0, y1) + oy > S) continue;
          c.beginPath();
          c.moveTo(x0 + ox, y0 + oy);
          c.quadraticCurveTo(mx + ox, my + oy, x1 + ox, y1 + oy);
          c.stroke();
        }
      }
    }
  } else {
    // 'paper' / cardboard tooth + kraft fibers
    for (let i = 0; i < d.length; i += 4) {
      const v = r();
      if (v < 0.35) {
        d[i] = 255; d[i + 1] = 248; d[i + 2] = 232; d[i + 3] = Math.round(r() * 18);
      } else if (v > 0.66) {
        d[i] = 58; d[i + 1] = 38; d[i + 2] = 28; d[i + 3] = Math.round(r() * 20);
      }
    }
    c.putImageData(id, 0, 0);
    for (let k = 0; k < 90; k++) {
      c.fillStyle = r() > 0.5 ? 'rgba(255,248,234,0.12)' : 'rgba(66,42,30,0.11)';
      c.fillRect(r() * S, r() * S, 1 + r() * 3.2, 0.8 + r() * 1.4);
    }
  }
  return cv;
}

function smTextureTiles(material = 'clay') {
  const m = (material === 'felt' || material === 'paper') ? material : 'clay';
  return _SM_MAT_TILES[m] ??= _SM_MAT_SEEDS.map((sd, i) => _makeMaterialTile(m, sd + i * 17 + m.charCodeAt(0) * 31));
}

function smTexturePattern(material = 'clay', frame = 0, ctx = X) {
  if (!ctx || typeof ctx.createPattern !== 'function') return null;
  const m = (material === 'felt' || material === 'paper') ? material : 'clay';
  let byCtx = _SM_MAT_PATS.get(ctx);
  if (!byCtx) { byCtx = {}; _SM_MAT_PATS.set(ctx, byCtx); }
  const pats = byCtx[m] ??= smTextureTiles(m).map(cv => ctx.createPattern(cv, 'repeat'));
  const idx = ((frame % pats.length) + pats.length) % pats.length;
  return pats[idx];
}

// ---------- 3. Asset Preloading & WeakMap Caches (Blurred DOF Plates & Part Silhouettes) ----------

function smLoadImage(src, sceneId = CURRENT_ASSET?.id) {
  smTrackSceneUrl(sceneId, src);
  const resolved = smResolveUrl(src);
  return new Promise((ok, bad) => {
    const im = new Image();
    const finish = () => {
      // Rasterize once to an uncompressed canvas so Chromium/Skia never swaps lazy image decode-scale tiers across shots
      const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height;
      if (!w || !h || typeof document === 'undefined') return ok(im);
      const cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      cv.naturalWidth = w; cv.naturalHeight = h;
      cv.getContext('2d').drawImage(im, 0, 0, w, h);
      _SM_OWNED_CANVASES.push(cv);
      ok(cv);
    };
    im.onload = () => (im.decode ? im.decode().then(finish, finish) : finish());
    im.onerror = () => bad(new Error('Failed to load stop-motion image: ' + src));
    im.src = resolved;
  });
}

async function smLoadAssets(cfg = {}) {
  const sceneId = cfg.sceneId || CURRENT_ASSET?.id || null;
  const base = (cfg.baseDir || '').replace(/\/+$/, '');
  const joinUrl = p => (!p || /^(https?:|data:|blob:|\/)/.test(p)) ? p : (base ? `${base}/${p}` : p);

  const out = { sets: {}, props: {}, puppets: {} };
  const tasks = [];

  for (const [k, rel] of Object.entries(cfg.sets || {})) {
    tasks.push(smLoadImage(joinUrl(rel), sceneId).then(im => { out.sets[k] = im; }));
  }
  for (const [k, rel] of Object.entries(cfg.props || {})) {
    tasks.push(smLoadImage(joinUrl(rel), sceneId).then(im => { out.props[k] = im; }));
  }
  for (const [k, entry] of Object.entries(cfg.puppets || {})) {
    tasks.push((async () => {
      let spec = null, puppetDir = '';
      if (typeof entry === 'string') {
        const full = joinUrl(entry);
        if (/\.json$/i.test(full)) {
          puppetDir = full.replace(/\/[^/]+$/, '');
          spec = smGetPuppetSpec(k);
          if (!spec) {
            const res = await fetch(smResolveUrl(full));
            if (!res.ok) throw new Error('Failed to load puppet manifest: ' + full);
            spec = await res.json();
          }
        } else {
          puppetDir = full.replace(/\/+$/, '');
          spec = smGetPuppetSpec(k);
          if (!spec) throw new Error(`Puppet spec "${k}" not registered; load puppet.js in asset.js files`);
        }
      } else if (entry && typeof entry === 'object') {
        puppetDir = joinUrl(entry.dir || '');
        spec = entry.spec || smGetPuppetSpec(entry.id || k);
      }
      if (!spec || !spec.parts) throw new Error(`Invalid puppet spec for "${k}"`);
      const loadedParts = {};
      await Promise.all(Object.entries(spec.parts).map(async ([partName, meta]) => {
        const partUrl = `${puppetDir}/${meta.file}`;
        const img = await smLoadImage(partUrl, sceneId);
        loadedParts[partName] = {
          ...meta,
          w: meta.w || img.naturalWidth || img.width,
          h: meta.h || img.naturalHeight || img.height,
          pivot: meta.pivot || [0.5, 0.5],
          img,
        };
      }));
      out.puppets[k] = { ...spec, id: spec.id || k, dir: puppetDir, parts: loadedParts };
    })());
  }

  await Promise.all(tasks);
  return out;
}

// Per-image WeakMap DOF blur cache: blurs each plate ONCE at reduced scale so 24fps camera dollies cost ~0.1ms/frame.
const _SM_BLUR_CACHE = new WeakMap();
function smBlurImage(img, blurPx = 0, { opaque = false } = {}) {
  if (!img || _isVectorCtx()) return { source: img, pad: 0, w: img?.width || 0, h: img?.height || 0 };
  const qBlur = Math.round(clamp(blurPx, 0, 28) * 2) / 2;
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  if (qBlur < 0.4 || !iw || !ih) return { source: img, pad: 0, w: iw, h: ih };

  let byBlur = _SM_BLUR_CACHE.get(img);
  if (!byBlur) { byBlur = new Map(); _SM_BLUR_CACHE.set(img, byBlur); }
  const key = `${qBlur}:${opaque ? 1 : 0}`;
  let cached = byBlur.get(key);
  if (cached) return cached;

  const scale = qBlur >= 6 ? 0.35 : qBlur >= 3 ? 0.5 : 0.72;
  const sw = Math.max(2, Math.round(iw * scale)), sh = Math.max(2, Math.round(ih * scale));
  const scaledBlur = qBlur * scale;
  const pad = opaque ? 0 : Math.ceil(scaledBlur * 2.2);

  const srcCv = document.createElement('canvas');
  const bleed = opaque ? Math.ceil(scaledBlur * 2.2) : 0;
  srcCv.width = sw + (pad + bleed) * 2;
  srcCv.height = sh + (pad + bleed) * 2;
  const sc = srcCv.getContext('2d');
  if (opaque && bleed > 0) {
    // Clamp-extrude image edges before blurring so full-bleed backdrops never darken at frame edges
    sc.drawImage(img, 0, 0, iw, ih, bleed, bleed, sw, sh);
    sc.drawImage(srcCv, bleed, bleed, sw, 1, bleed, 0, sw, bleed);
    sc.drawImage(srcCv, bleed, bleed + sh - 1, sw, 1, bleed, bleed + sh, sw, bleed);
    sc.drawImage(srcCv, bleed, 0, 1, srcCv.height, 0, 0, bleed, srcCv.height);
    sc.drawImage(srcCv, bleed + sw - 1, 0, 1, srcCv.height, bleed + sw, 0, bleed, srcCv.height);
  } else {
    sc.drawImage(img, 0, 0, iw, ih, pad, pad, sw, sh);
  }

  const outCv = document.createElement('canvas');
  outCv.width = sw + pad * 2;
  outCv.height = sh + pad * 2;
  const oc = outCv.getContext('2d');
  oc.filter = `blur(${scaledBlur.toFixed(2)}px)`;
  oc.drawImage(srcCv, -bleed, -bleed);
  oc.filter = 'none';

  cached = { source: outCv, pad: pad / scale, w: iw, h: ih };
  _SM_OWNED_CANVASES.push(outCv);
  srcCv.width = 0; srcCv.height = 0;
  byBlur.set(key, cached);
  return cached;
}

// Per-part 1-color silhouette cache for fast `source-atop` inter-part physical thickness shadows.
const _SM_SIL_CACHE = new WeakMap();
function _smPartSilhouette(img, color = '#24121C') {
  let byCol = _SM_SIL_CACHE.get(img);
  if (!byCol) { byCol = new Map(); _SM_SIL_CACHE.set(img, byCol); }
  let cv = byCol.get(color);
  if (cv) return cv;
  const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
  cv = document.createElement('canvas');
  cv.width = Math.max(1, w); cv.height = Math.max(1, h);
  const c = cv.getContext('2d');
  c.drawImage(img, 0, 0);
  c.globalCompositeOperation = 'source-in';
  c.fillStyle = color;
  c.fillRect(0, 0, cv.width, cv.height);
  byCol.set(color, cv);
  _SM_OWNED_CANVASES.push(cv);
  return cv;
}

function disposeStopMotion() {
  for (const cv of _SM_OWNED_CANVASES) {
    if (cv) { cv.width = 0; cv.height = 0; }
  }
  _SM_OWNED_CANVASES.length = 0;
  for (const list of Object.values(_SM_MAT_TILES)) {
    for (const cv of list) { cv.width = 0; cv.height = 0; }
  }
  for (const k of Object.keys(_SM_MAT_TILES)) delete _SM_MAT_TILES[k];
}

// ---------- 4. Miniature Lighting Presets ----------

const SM_LIGHTS = {
  tabletopWarm: {
    dir: [-0.72, -0.68],
    rim: 'rgba(255,236,198,0.34)',
    rimPx: 4.5,
    rimBlur: 1.4,
    shade: 'rgba(48,24,38,0.20)',
    shadePx: 12,
    shadeBlur: 3.5,
    shadowColor: 'rgba(34,18,28,0.30)',
    shadowSkew: -0.46,
    shadowScaleY: 0.25,
  },
  moonlitMiniature: {
    dir: [0.64, -0.74],
    rim: 'rgba(176,214,255,0.36)',
    rimPx: 4.5,
    rimBlur: 1.5,
    shade: 'rgba(18,22,48,0.28)',
    shadePx: 13,
    shadeBlur: 3.5,
    shadowColor: 'rgba(14,16,36,0.38)',
    shadowSkew: 0.42,
    shadowScaleY: 0.27,
  },
  studioSoftbox: {
    dir: [-0.32, -0.92],
    rim: 'rgba(255,250,242,0.26)',
    rimPx: 3.8,
    rimBlur: 1.6,
    shade: 'rgba(46,32,40,0.15)',
    shadePx: 10,
    shadeBlur: 3.2,
    shadowColor: 'rgba(36,22,30,0.25)',
    shadowSkew: -0.22,
    shadowScaleY: 0.22,
  },
};

// ---------- 5. Articulated Cutout Puppet Rig ----------

function definePuppet(spec) {
  if (!spec || !spec.assets) throw new Error('definePuppet requires { assets, bones }');
  const id = spec.id || spec.assets.id || 'puppet';
  const unitHeight = spec.unitHeight ?? 170;
  const partScale = spec.partScale ?? spec.assets.partScale ?? 0.22;
  const bones = spec.bones || {};
  const rawKeys = Object.keys(bones);
  // Topologically sort boneOrder so parent transforms ALWAYS evaluate before children regardless of key order
  const boneOrder = [], visited = new Set();
  const visit = name => {
    if (!name || visited.has(name) || !bones[name]) return;
    visited.add(name);
    if (bones[name].parent) visit(bones[name].parent);
    boneOrder.push(name);
  };
  for (const k of rawKeys) visit(k);
  const drawSorted = [...rawKeys].sort((a, b) => ((bones[a].z ?? 0) - (bones[b].z ?? 0)) || (rawKeys.indexOf(a) - rawKeys.indexOf(b)));
  return {
    ...spec,
    id,
    unitHeight,
    partScale,
    material: spec.material || spec.assets.material || 'clay',
    partShadow: spec.partShadow === false ? null : {
      dx: 2.6, dy: 3.4, alpha: 0.28, color: '#22101B', ...(spec.partShadow || {}),
    },
    bones,
    boneOrder,
    drawSorted,
    ikChains: spec.ikChains || {},
    face: spec.face || null,
  };
}

function _resolvePuppetViseme(puppet, t, o) {
  const face = puppet.face;
  if (!face?.mouths) return null;
  const override = o.expr?.mouth;
  if (override && override !== 'auto') return face.mouths[override] || override;
  const restKey = o.expr?.restMouth || 'smile';
  const restPart = face.mouths[restKey] || face.mouths.closed || Object.values(face.mouths)[0];

  const avail = Object.keys(face.mouths);
  let raw = null;
  if (o.talking) {
    raw = lipFlap(t, o.talking, restKey, avail);
  } else if (o.speaker && typeof SCENE !== 'undefined' && SCENE?.dialogue?.length) {
    for (const l of SCENE.dialogue) {
      if (l.speaker !== o.speaker || l.kind === 'think' || l.silent) continue;
      const clip = typeof voiceClipFor === 'function' ? voiceClipFor(SCENE.id, l) : null;
      const dur = clip ? clip.dur : l.text.replace(/\*/g, '').length / (l.cps ?? 18);
      if (t >= l.at + 0.16 && t <= l.at + 0.22 + dur) {
        raw = lipFlap(t, { line: l, speaker: o.speaker }, restKey, avail);
        break;
      }
    }
  }
  if (!raw || raw === restKey) return restPart;
  if (face.mouths[raw]) return face.mouths[raw];
  const lower = String(raw).toLowerCase();
  if (lower === 'o' && face.mouths.o) return face.mouths.o;
  if ((lower === 'open' || lower === 'wide') && face.mouths.open) return face.mouths.open;
  if ((lower === 'grin' || lower === 'teeth') && (face.mouths.wide || face.mouths.smile)) return face.mouths.wide || face.mouths.smile;
  return face.mouths.open || restPart;
}

function _resolvePuppetEyes(puppet, clk, o) {
  const face = puppet.face;
  if (!face?.eyes) return null;
  const override = o.expr?.eyes;
  if (override && override !== 'auto') return face.eyes[override] || override;
  // Stepped stop-motion blink every ~38 stepped frames (~3.1s at 12fps), desynced per puppet id
  const period = 38 + (Math.abs(_seedHash(puppet.id)) % 13);
  const phase = (clk.frame + (Math.abs(_seedHash(puppet.id + ':blink')) % period)) % period;
  if (phase === 0 && face.eyes.half) return face.eyes.half;
  if ((phase === 1 || phase === 2) && face.eyes.closed) return face.eyes.closed;
  return face.eyes.open || Object.values(face.eyes)[0];
}

// Compute 2x3 affine matrix composition: M = A * B (a,b,c,d,e,f)
function _mulMat(A, B) {
  return [
    A[0] * B[0] + A[2] * B[1],
    A[1] * B[0] + A[3] * B[1],
    A[0] * B[2] + A[2] * B[3],
    A[1] * B[2] + A[3] * B[3],
    A[0] * B[4] + A[2] * B[5] + A[4],
    A[1] * B[4] + A[3] * B[5] + A[5],
  ];
}
function _trRotSc(tx, ty, rot = 0, sx = 1, sy = 1) {
  const co = Math.cos(rot), si = Math.sin(rot);
  return [co * sx, si * sx, -si * sy, co * sy, tx, ty];
}
function _applyMatPt(M, x, y) {
  return [M[0] * x + M[2] * y + M[4], M[1] * x + M[3] * y + M[5]];
}

function drawPuppet(puppet, x, y, s = 1, o = {}) {
  const tRaw = o.t ?? T;
  const fps = o.fps ?? 12;
  const clk = smClock(tRaw, { fps, phase: o.phase ?? 0 });
  const faceDir = (o.faceDir ?? 1) < 0 ? -1 : 1;
  const jump = o.jump ?? 0;
  const moving = o.moving ?? true;
  const jitterAmt = o.jitter ?? 1;

  // Base root transform in caller coordinates: foot point at (x, y), lifted by jump * s, flipped horizontally by faceDir
  const rootJit = jitterAmt > 0 ? smJitter(clk.frame, `${puppet.id}:root`, {
    xy: 0.45 * jitterAmt, rot: 0.003 * jitterAmt, scale: 0.002 * jitterAmt, moving,
  }) : { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1 };

  const baseMat = _trRotSc(
    x + rootJit.dx * s,
    y - jump * s + rootJit.dy * s,
    (o.tilt ?? 0) + rootJit.rot,
    s * faceDir * (o.squashX ?? 1) * rootJit.sx,
    s * (o.squashY ?? 1) * rootJit.sy
  );

  // Evaluate bone transforms in puppet-unit space (origin = floor between feet, Y negative = up)
  const rotOverrides = { ...(o.rot || {}) };

  // First pass without IK to locate chain roots if IK targets are supplied
  const computeForward = rots => {
    const mats = {};
    for (const name of puppet.boneOrder) {
      const b = puppet.bones[name];
      const att = b.attach || [0, 0];
      const extra = (o.offset && o.offset[name]) || [0, 0];
      const bJit = jitterAmt > 0 ? smJitter(clk.frame, `${puppet.id}:${name}`, {
        xy: (b.jitterXY ?? 0.32) * jitterAmt,
        rot: (b.jitterRot ?? 0.0065) * jitterAmt,
        scale: 0,
        moving,
      }) : { dx: 0, dy: 0, rot: 0 };
      const r = (b.baseRot ?? 0) + (rots[name] ?? 0) + bJit.rot;
      const local = _trRotSc(att[0] + extra[0] + bJit.dx, att[1] + extra[1] + bJit.dy, r, 1, 1);
      mats[name] = b.parent && mats[b.parent] ? _mulMat(mats[b.parent], local) : local;
    }
    return mats;
  };

  if (o.ik) {
    const preMats = computeForward(rotOverrides);
    for (const [ikName, targetVal] of Object.entries(o.ik)) {
      if (!targetVal) continue;
      const chain = puppet.ikChains[ikName];
      if (!chain) continue;
      const upBone = puppet.bones[chain.upper], lowBone = puppet.bones[chain.lower];
      if (!upBone || !lowBone) continue;
      const parentMat = upBone.parent && preMats[upBone.parent] ? preMats[upBone.parent] : [1, 0, 0, 1, 0, 0];
      const rootPt = _applyMatPt(parentMat, upBone.attach?.[0] ?? 0, upBone.attach?.[1] ?? 0);
      // Convert caller-space target to puppet-unit space if ikSpace !== 'local'
      let tx = targetVal[0], ty = targetVal[1];
      if (o.ikSpace !== 'local') {
        const dx = (tx - (x + rootJit.dx * s)) / (s * faceDir || 1e-6);
        const dy = (ty - (y - jump * s + rootJit.dy * s)) / (s || 1e-6);
        tx = dx; ty = dy;
      }
      const lenA = upBone.len ?? 28, lenB = lowBone.len ?? 26;
      const pref = chain.pref || [chain.bend ?? 1, 0.35];
      const solved = ik2(rootPt, [tx, ty], lenA, lenB, pref);
      const parentAng = Math.atan2(parentMat[1], parentMat[0]);
      // Default bone points straight down (+Y = Math.PI/2) unless bone.axisAngle is set
      const axis = upBone.axisAngle ?? (Math.PI / 2);
      const worldAngA = Math.atan2(solved.joint[1] - rootPt[1], solved.joint[0] - rootPt[0]);
      const worldAngB = Math.atan2(solved.end[1] - solved.joint[1], solved.end[0] - solved.joint[0]);
      rotOverrides[chain.upper] = (worldAngA - axis - parentAng) - (upBone.baseRot ?? 0);
      rotOverrides[chain.lower] = (worldAngB - worldAngA) - (lowBone.baseRot ?? 0);
    }
  }

  const boneMats = computeForward(rotOverrides);

  // Screen-pixel size in caller coordinate units (handles both P.billboard world-space and 2D screen-space)
  const callerPx = 1 / Math.max(0.01, typeof pxScale === 'function' ? pxScale() : 1);
  const effScreenScale = (typeof pxScale === 'function' ? pxScale() : 1) * s;

  // Helper to paint one part image at a puppet-space matrix
  const drawPartOn = (ctx, partMeta, mat, { silhouetteColor = null, dxPx = 0, dyPx = 0, alpha = 1 } = {}) => {
    if (!partMeta?.img) return;
    const ps = partMeta.scale ?? puppet.partScale;
    const pw = partMeta.w * ps, ph = partMeta.h * ps;
    const px = partMeta.pivot?.[0] ?? 0.5, py = partMeta.pivot?.[1] ?? 0.5;
    const M = _mulMat(baseMat, mat);
    ctx.save();
    if (dxPx || dyPx) ctx.translate(dxPx * callerPx, dyPx * callerPx);
    ctx.transform(M[0], M[1], M[2], M[3], M[4], M[5]);
    if (alpha < 0.999) ctx.globalAlpha *= alpha;
    const src = silhouetteColor ? _smPartSilhouette(partMeta.img, silhouetteColor) : partMeta.img;
    ctx.drawImage(src, -pw * px, -ph * py, pw, ph);
    ctx.restore();
  };

  // Resolve active face replacement pieces
  const mouthKey = _resolvePuppetViseme(puppet, clk.t, o);
  const eyesKey = _resolvePuppetEyes(puppet, clk, o);
  const browsKey = puppet.face?.brows ? (puppet.face.brows[o.expr?.brows || 'normal'] || puppet.face.brows.normal) : null;

  const paintPuppetBody = (ctx, allowInterShadow) => {
    let drawnCount = 0;
    const pSh = allowInterShadow ? puppet.partShadow : null;
    for (const name of puppet.drawSorted) {
      const b = puppet.bones[name];
      if (b.hidden || o.hide?.[name]) continue;
      const partName = o.parts?.[name] ?? b.part;
      const partMeta = puppet.assets.parts[partName];
      if (!partMeta) continue;
      const mat = boneMats[name];

      // Cast physical thickness shadow strictly onto already-drawn underlying body parts (`source-atop`)
      if (pSh && drawnCount > 0 && b.castPartShadow !== false) {
        ctx.save();
        ctx.globalCompositeOperation = 'source-atop';
        drawPartOn(ctx, partMeta, mat, {
          silhouetteColor: pSh.color,
          dxPx: pSh.dx * clamp(effScreenScale * 0.45, 0.7, 2.4),
          dyPx: pSh.dy * clamp(effScreenScale * 0.45, 0.7, 2.4),
          alpha: pSh.alpha,
        });
        ctx.restore();
      }
      drawPartOn(ctx, partMeta, mat);
      drawnCount++;

      // Draw replacement face pieces right after the head bone so front hair/hats/hands can still layer above if desired
      if (puppet.face && name === (puppet.face.bone || 'head')) {
        const faceItems = [
          [eyesKey, puppet.face.eyesOffset || [0, -4]],
          [browsKey, puppet.face.browsOffset || [0, -18]],
          [mouthKey, puppet.face.mouthOffset || [0, 16]],
        ];
        for (const [fKey, fOff] of faceItems) {
          const fMeta = fKey ? puppet.assets.parts[fKey] : null;
          if (!fMeta) continue;
          const fJit = jitterAmt > 0 ? smJitter(clk.frame, `${puppet.id}:face:${fKey}`, {
            xy: 0.22 * jitterAmt, rot: 0.004 * jitterAmt, scale: 0, moving: true,
          }) : { dx: 0, dy: 0, rot: 0 };
          const fMat = _mulMat(mat, _trRotSc(fOff[0] + fJit.dx, fOff[1] + fJit.dy, fJit.rot, 1, 1));
          if (pSh) {
            ctx.save();
            ctx.globalCompositeOperation = 'source-atop';
            drawPartOn(ctx, fMeta, fMat, {
              silhouetteColor: pSh.color,
              dxPx: 1.1 * clamp(effScreenScale * 0.4, 0.6, 1.8),
              dyPx: 1.5 * clamp(effScreenScale * 0.4, 0.6, 1.8),
              alpha: 0.22,
            });
            ctx.restore();
          }
          drawPartOn(ctx, fMeta, fMat);
        }
      }
    }
  };

  // Screen-space anchor calculation for speech bubbles (`callout`), props, and ground contact shadows
  const callerToScreen = pt => {
    const p = _applyMatPt(baseMat, pt[0], pt[1]);
    return toPx(p[0], p[1]);
  };
  const headBone = puppet.face?.bone || 'head';
  const headMat = boneMats[headBone] || [1, 0, 0, 1, 0, -puppet.unitHeight * 0.78];
  const mouthOff = puppet.face?.mouthOffset || [0, 16];
  const anchors = {
    head: callerToScreen(_applyMatPt(headMat, 0, -10)),
    top: callerToScreen(_applyMatPt(headMat, 0, -44)),
    mouth: callerToScreen(_applyMatPt(headMat, mouthOff[0], mouthOff[1])),
    chest: callerToScreen(_applyMatPt(boneMats.torso || [1, 0, 0, 1, 0, -puppet.unitHeight * 0.52], 0, -18)),
    handL: callerToScreen(_applyMatPt(boneMats.hand_l || boneMats.arm_l_low || headMat, 0, 16)),
    handR: callerToScreen(_applyMatPt(boneMats.hand_r || boneMats.arm_r_low || headMat, 0, 16)),
    footL: callerToScreen(_applyMatPt(boneMats.foot_l || [1, 0, 0, 1, -14, 0], 0, 6)),
    footR: callerToScreen(_applyMatPt(boneMats.foot_r || [1, 0, 0, 1, 14, 0], 0, 6)),
    foot: toPx(x, y),
    frame: clk.frame,
    steppedT: clk.t,
  };

  // Vector / SVG export or probe fallback: paint directly without offscreen scratch compositing
  if (_isVectorCtx()) {
    paintPuppetBody(X, false);
    return anchors;
  }

  // Tight dark ground contact shadow right under the puppet's feet (shrinks when jumping)
  if (o.shadow !== false) {
    const jumpFade = clamp(1 - jump / 95, 0.18, 1);
    const contactRx = (puppet.contactRadius ?? 34) * s * (0.85 + 0.15 * jumpFade);
    const contactRy = contactRx * 0.26;
    X.save();
    const cg = X.createRadialGradient(x, y + 2 * s, contactRx * 0.08, x, y + 2 * s, Math.max(1, contactRx));
    cg.addColorStop(0, `rgba(26,12,20,${(0.46 * jumpFade).toFixed(3)})`);
    cg.addColorStop(0.55, `rgba(34,16,26,${(0.22 * jumpFade).toFixed(3)})`);
    cg.addColorStop(1, 'rgba(34,16,26,0)');
    X.fillStyle = cg;
    X.beginPath();
    X.ellipse(x, y + 2 * s, Math.max(0.5, contactRx), Math.max(0.5, contactRy), 0, 0, TAU);
    X.fill();
    X.restore();
  }

  // Offscreen composite into _getLayer for unified inter-part shadows, boiling material grain, lighting & cast floor shadow
  const d0 = _layerDepth, cvA = _getLayer(d0, W, H), cA = cvA._ctx, outer = X;
  const m = outer[_MTRACK] || outer.getTransform();
  cA.setTransform(1, 0, 0, 1, 0, 0);
  cA.clearRect(0, 0, W, H);
  cA.setTransform(m.a, m.b, m.c, m.d, m.e, m.f);

  paintPuppetBody(cA, true);

  // Unified boiling tactile material overlay (`source-atop` across the assembled puppet silhouette)
  const boilAmt = o.boil ?? 0.42;
  if (boilAmt > 0.01) {
    const pat = smTexturePattern(puppet.material, clk.frame, cA);
    if (pat) {
      const ox = Math.floor(hash(clk.frame * 5.13 + _seedHash(puppet.id)) * _SM_TILE_SIZE);
      const oy = Math.floor(hash(clk.frame * 9.71 + _seedHash(puppet.id) + 3) * _SM_TILE_SIZE);
      cA.save();
      cA.setTransform(1, 0, 0, 1, 0, 0);
      cA.globalCompositeOperation = 'source-atop';
      cA.globalAlpha = clamp(boilAmt);
      cA.translate(-ox, -oy);
      cA.fillStyle = pat;
      cA.fillRect(ox, oy, W, H);
      cA.restore();
    }
  }

  const lightCfg = o.light === false ? null : (o.light || LIGHT || SM_LIGHTS.tabletopWarm);

  // Project directional cast shadow onto the diorama floor at (x, y) before blitting the lit puppet
  if (o.shadow !== false && fxEnabled('m3')) {
    const sx = m.a * x + m.c * y + m.e, sy = m.b * x + m.d * y + m.f;
    const shScale = 0.5, sw = Math.max(1, Math.round(W * shScale)), sh = Math.max(1, Math.round(H * shScale));
    const cvB = _getLayer(d0 + 1, sw, sh), cB = cvB._ctx;
    cB.save(); cB.setTransform(1, 0, 0, 1, 0, 0); cB.clearRect(0, 0, sw, sh);
    cB.drawImage(cvA, 0, 0, W, H, 0, 0, sw, sh);
    cB.globalCompositeOperation = 'source-in';
    cB.fillStyle = o.shadowColor ?? lightCfg?.shadowColor ?? 'rgba(34,18,28,0.28)';
    cB.fillRect(0, 0, sw, sh);
    cB.restore();

    const cvC = _getLayer(d0 + 2, sw, sh), cC = cvC._ctx;
    cC.save(); cC.setTransform(1, 0, 0, 1, 0, 0); cC.clearRect(0, 0, sw, sh);
    cC.filter = 'blur(2.2px)';
    cC.drawImage(cvB, 0, 0);
    cC.restore();

    const dir = lightCfg?.dir || [-0.7, -0.68];
    const skew = o.shadowSkew ?? lightCfg?.shadowSkew ?? clamp(dir[0] * 0.62, -1.1, 1.1);
    const scaleY = o.shadowScaleY ?? lightCfg?.shadowScaleY ?? 0.25;
    X.save();
    X.setTransform(1, 0, 0, 1, 0, 0);
    X.globalAlpha *= clamp(1 - jump / 130, 0.25, 1);
    X.translate(sx, sy + 2);
    X.transform(1, 0, skew, scaleY, 0, 0);
    X.translate(-sx, -sy);
    X.drawImage(cvC, 0, 0, sw, sh, 0, 0, W, H);
    X.restore();
  }

  if (lightCfg && fxEnabled('m3') && typeof _applyLight === 'function') {
    _applyLight(cvA, cA, d0, lightCfg);
  }

  X.save();
  X.setTransform(1, 0, 0, 1, 0, 0);
  X.drawImage(cvA, 0, 0);
  X.restore();

  // Live debug gizmo overlay (`?smDebug=1` or `debugPivots: true`) for effortless pivot & bone calibration
  if (SM_DEBUG || o.debugPivots) {
    // Capture screen-space bone coordinates NOW while caller/billboard transform is active on X
    const gizmos = puppet.boneOrder.map(name => {
      const b = puppet.bones[name];
      const pt = callerToScreen(_applyMatPt(boneMats[name], 0, 0));
      const ppt = b.parent && boneMats[b.parent] ? callerToScreen(_applyMatPt(boneMats[b.parent], 0, 0)) : null;
      return { pt, ppt };
    });
    overlay(() => {
      X.save();
      for (const { pt, ppt } of gizmos) {
        if (ppt) {
          X.strokeStyle = 'rgba(0,225,255,0.85)';
          X.lineWidth = 2;
          X.beginPath(); X.moveTo(ppt[0], ppt[1]); X.lineTo(pt[0], pt[1]); X.stroke();
        }
        X.strokeStyle = '#FF2E54';
        X.lineWidth = 2;
        X.beginPath();
        X.moveTo(pt[0] - 6, pt[1]); X.lineTo(pt[0] + 6, pt[1]);
        X.moveTo(pt[0], pt[1] - 6); X.lineTo(pt[0], pt[1] + 6);
        X.stroke();
      }
      X.restore();
    });
  }

  return anchors;
}

// ---------- 6. Handheld / Tabletop Stop-Motion Prop Helper ----------

function drawSmProp(img, x, y, s = 1, o = {}) {
  if (!img) return;
  const clk = smClock(o.t ?? T, { fps: o.fps ?? 12, phase: o.phase ?? 0 });
  const jitAmt = o.jitter ?? 0.6;
  const j = jitAmt > 0 ? smJitter(clk.frame, o.seed || 'prop', {
    xy: 0.55 * jitAmt, rot: 0.006 * jitAmt, scale: 0.002 * jitAmt, moving: o.moving ?? false,
  }) : { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1 };

  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  const ps = o.partScale ?? 0.22;
  const pw = (o.w ?? iw * ps) * s, ph = (o.h ?? ih * ps) * s;
  const px = o.pivot?.[0] ?? 0.5, py = o.pivot?.[1] ?? 0.92;
  const blurred = (o.blur ?? 0) > 0.4 ? smBlurImage(img, o.blur) : { source: img, pad: 0 };
  const padPx = blurred.pad * (pw / Math.max(1, iw));

  if (o.shadow !== false && !_isVectorCtx()) {
    X.save();
    X.fillStyle = o.shadowColor || 'rgba(30,14,22,0.34)';
    X.beginPath();
    X.ellipse(x + j.dx * s, y + 2 * s, Math.max(1, pw * 0.38), Math.max(1, pw * 0.11), 0, 0, TAU);
    X.fill();
    X.restore();
  }

  X.save();
  X.translate(x + j.dx * s, y + j.dy * s);
  X.rotate((o.rot ?? 0) + j.rot);
  X.scale((o.flipX ? -1 : 1) * j.sx, j.sy);
  if (o.alpha != null) X.globalAlpha *= o.alpha;
  X.drawImage(blurred.source, -pw * px - padPx, -ph * py - padPx, pw + padPx * 2, ph + padPx * 2);
  X.restore();
}

// ---------- 7. Multi-Plane 2.5D Diorama Staging (`engine/persp.js`) ----------

function drawDiorama(P, cfg = {}) {
  const stage = depthStage(P);
  const focusZ = cfg.focusZ ?? 420;
  const dofPerUnit = cfg.dofPerUnit ?? 0.012;
  const dofStrength = cfg.dofStrength ?? 1;

  for (const pl of (cfg.planes || [])) {
    if (!pl.img) continue;
    const z = pl.z ?? 500;
    const autoBlur = cfg.focusZ != null ? Math.abs(z - focusZ) * dofPerUnit * dofStrength : 0;
    const blurPx = pl.blur != null ? pl.blur : autoBlur;
    const blurred = smBlurImage(pl.img, blurPx, { opaque: !!pl.cover });

    stage.add(z, () => {
      if (pl.cover) {
        // Fill camera frustum at depth z with subtle parallax overscan so camera dollies/pans never expose borders
        const k = P.k(z);
        if (k <= 0) return;
        const overscan = pl.overscan ?? 1.14;
        const worldW = (W / k) * overscan;
        const worldH = (H / k) * overscan;
        const imgAr = blurred.w / Math.max(1, blurred.h);
        const drawW = Math.max(worldW, worldH * imgAr);
        const drawH = drawW / imgAr;
        // Center plane on camera optical axis at depth z, shifted slightly by camera pan for miniature box parallax
        const parallax = pl.parallax ?? 1;
        const cx = P.cam.x * (1 - parallax) + (pl.x ?? 0);
        const cy = (P.cam.y + (P.cam.hy - H / 2) / k) + (pl.y ?? 0);
        P.plane(z, () => {
          X.save();
          if (pl.alpha != null) X.globalAlpha *= pl.alpha;
          X.drawImage(blurred.source, cx - drawW * 0.5, -cy - drawH * 0.5, drawW, drawH);
          X.restore();
        });
      } else {
        // World-unit cutout set piece anchored at (pl.x, pl.y, z)
        const iw = blurred.w, ih = blurred.h;
        const worldH = pl.h ?? 220;
        const worldW = pl.w ?? (worldH * (iw / Math.max(1, ih)));
        const padW = blurred.pad * (worldW / Math.max(1, iw));
        const padH = blurred.pad * (worldH / Math.max(1, ih));
        const px = pl.pivot?.[0] ?? 0.5, py = pl.pivot?.[1] ?? 1.0;
        const wx = pl.x ?? 0, wy = pl.y ?? 0;
        P.plane(z, () => {
          X.save();
          if (pl.alpha != null) X.globalAlpha *= pl.alpha;
          if (pl.shadow) {
            X.fillStyle = 'rgba(28,14,22,0.30)';
            X.beginPath();
            X.ellipse(wx, -wy + 2, worldW * 0.42, worldW * 0.08, 0, 0, TAU);
            X.fill();
          }
          X.drawImage(
            blurred.source,
            wx - worldW * px - padW,
            -wy - worldH * py - padH,
            worldW + padW * 2,
            worldH + padH * 2
          );
          X.restore();
        });
      }
    }, pl.bias ?? 0);
  }

  for (const act of (cfg.actors || [])) {
    stage.add(act.pos || act.z, act.draw, act.bias ?? 0);
  }

  stage.flush();
}

// ---------- 8. Miniature Lens & Stepped Studio Lamp Post-Pass ----------

const _SM_LENS_VIG = new WeakMap();
function _smVignetteGrad() {
  let g = _SM_LENS_VIG.get(X);
  if (!g) {
    g = X.createRadialGradient(W * 0.5, H * 0.5, H * 0.42, W * 0.5, H * 0.5, W * 0.64);
    g.addColorStop(0, 'rgba(36,18,28,0)');
    g.addColorStop(0.68, 'rgba(36,18,28,0.08)');
    g.addColorStop(1, 'rgba(22,10,18,0.52)');
    _SM_LENS_VIG.set(X, g);
  }
  return g;
}

function smCameraFinish(t, o = {}) {
  if (_isVectorCtx()) return;
  const fps = o.fps ?? 12;
  const clk = smClock(t, { fps, phase: o.phase ?? 0 });
  const r = mulberry((clk.frame * 2246822519 ^ 0x3A8F19C3) | 0);

  X.save();
  X.setTransform(1, 0, 0, 1, 0, 0);

  // 1. Subtle stepped studio tungsten lamp / DSLR shutter exposure & warmth flicker (~1-2%)
  const flickerAmt = o.flicker ?? 0.016;
  if (flickerAmt > 0.001) {
    const lum = (r() * 2 - 1) * flickerAmt;
    const warm = (r() * 2 - 1) * flickerAmt * 0.85;
    if (Math.abs(lum) > 0.001) {
      X.globalCompositeOperation = lum > 0 ? 'screen' : 'multiply';
      X.globalAlpha = Math.abs(lum);
      X.fillStyle = lum > 0 ? '#FFF6E8' : '#261822';
      X.fillRect(0, 0, W, H);
    }
    if (Math.abs(warm) > 0.001) {
      X.globalCompositeOperation = 'soft-light';
      X.globalAlpha = Math.abs(warm) * 1.4;
      X.fillStyle = warm > 0 ? '#FFC987' : '#8EC2FF';
      X.fillRect(0, 0, W, H);
    }
  }

  // 2. Boiling full-frame tactile surface grain (unifies diorama plates + cutout puppets)
  const grainAmt = o.grain ?? 0.30;
  if (grainAmt > 0.01) {
    const pat = smTexturePattern(o.material || 'clay', clk.frame, X);
    if (pat) {
      const ox = Math.floor(r() * _SM_TILE_SIZE), oy = Math.floor(r() * _SM_TILE_SIZE);
      X.save();
      X.globalCompositeOperation = 'source-over';
      X.globalAlpha = clamp(grainAmt);
      X.translate(-ox, -oy);
      X.fillStyle = pat;
      X.fillRect(ox, oy, W, H);
      X.restore();
    }
  }

  // 3. Optional subtle tilt-shift top/bottom miniature depth-haze bands
  const ts = o.tiltShift ?? 0;
  if (ts > 0.01) {
    X.globalCompositeOperation = 'source-over';
    X.globalAlpha = clamp(ts) * 0.28;
    const tg = X.createLinearGradient(0, 0, 0, H);
    tg.addColorStop(0, 'rgba(248,236,222,0.55)');
    tg.addColorStop(0.14, 'rgba(248,236,222,0)');
    tg.addColorStop(0.84, 'rgba(30,16,24,0)');
    tg.addColorStop(1, 'rgba(24,12,18,0.65)');
    X.fillStyle = tg;
    X.fillRect(0, 0, W, H);
  }

  // 4. Macro miniature lens vignette
  const vigAmt = o.vignette ?? 0.42;
  if (vigAmt > 0.01) {
    X.globalCompositeOperation = 'source-over';
    X.globalAlpha = clamp(vigAmt);
    X.fillStyle = _smVignetteGrad();
    X.fillRect(0, 0, W, H);
  }

  X.restore();
}
