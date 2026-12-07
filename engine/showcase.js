// engine/showcase.js: drawing for the studio's asset browser (and the model-sheet test scenes).
//
// Characters register poses for it:  CHARACTERS.<name> = { draw, unit, size: [w, h] (local units), title, ref, poses }
//   poses = { 'Pose name': (x, y, s, t) => { ...draw the character (and any props) standing at (x, y), scale s } }
// Locations register cameras:        LOCATIONS.<name> = { back, front, MARK, title, refs, cameras: { name: cam }, spots: { name: { x, y, z } } }
//   optional variants = { 'Tidy': { messy: 0 }, 'Messy': { messy: 1 } }: named option sets for back/front (the studio's version chips)

const PAPER = '#F4E6D6';
function paperBackdrop() {
  const st = typeof fxStyle === 'function' ? fxStyle() : (typeof fxEnabled === 'function' && fxEnabled('clay') ? 'clay' : 'hand-drawn');
  if (st === 'clay') {
    // Warm miniature clay-modeling studio seamless stage & softbox key pool
    X.fillStyle = linGrad(0, 0, 0, H * .75, [[0, '#DFC8B0'], [.68, '#EAD8C3'], [1, '#D2B59A']]);
    X.fillRect(0, 0, W, H * .75);
    X.fillStyle = linGrad(0, H * .74, 0, H, [[0, '#DEC3A8'], [.22, '#EAD3BC'], [1, '#CFAF92']]);
    X.fillRect(0, H * .74, W, H * .26);
    X.fillStyle = radGrad(W * .34, H * .28, 40, W * .62, [[0, 'rgba(255,248,232,.36)'], [1, 'rgba(255,248,232,0)']]);
    X.fillRect(0, 0, W, H);
    return;
  }
  if (st === 'storybook') {
    // Warm cold-press watercolor picture-book page & sunlit chalk wash
    X.fillStyle = linGrad(0, 0, 0, H, [[0, '#FAF2E3'], [.72, '#F3E5CE'], [1, '#E6D2B5']]);
    X.fillRect(0, 0, W, H);
    X.fillStyle = radGrad(W * .32, H * .22, 40, W * .68, [[0, 'rgba(255,250,236,.42)'], [1, 'rgba(255,250,236,0)']]);
    X.fillRect(0, 0, W, H);
    return;
  }
  X.fillStyle = PAPER; X.fillRect(0, 0, W, H);
  X.fillStyle = linGrad(0, H * .72, 0, H, [[0, 'rgba(180,140,110,0)'], [1, 'rgba(180,140,110,.25)']]); X.fillRect(0, H * .72, W, H * .28);
}
const poseNames = entry => Object.keys(entry.poses || {});
const isFightPose = name => /^fight:/i.test(name);
function modelSheetPoseNames(entry) {
  const all = poseNames(entry), regular = all.filter(name => !isFightPose(name));
  return regular.length ? regular : all;
}
function modelSheetLayout(entry) {
  const names = modelSheetPoseNames(entry), n = names.length;
  const cols = Math.max(1, Math.min(n, Math.ceil(Math.sqrt(n * 2.2)))), rows = Math.max(1, Math.ceil(n / cols));
  const cw = W / cols, ch = H / rows, [uw, uh] = entry.baseSize || entry.size || [12, 28];
  const s = Math.min(cw * .78 / uw, (ch - 70) * .88 / uh);
  return { names, cols, rows, cw, ch, s };
}
function drawPose(entry, name, x, y, s, t, o = {}) {
  const f = entry.poses?.[name] || Object.values(entry.poses || {})[0];
  const run = () => (f ? f(x, y, s, t) : entry.draw(x, y, s, {}));
  if (typeof renderActor === 'function') {
    return renderActor(run, { x, y, s, shadow: o.shadow === false ? false : 'floor', size: entry.size });
  }
  return run();
}
// Every non-fight pose on one page, labelled.
function drawModelSheet(entry, t, o = {}) {
  if (!o.transparent) paperBackdrop();
  const { names, cols, cw, ch, s } = modelSheetLayout(entry);
  names.forEach((nm, i) => {
    const cx = cw * (i % cols + .5), gy = ch * (Math.floor(i / cols) + 1) - 58;
    drawPose(entry, nm, cx, gy, s, t, { shadow: !o.transparent });
    overlay(() => { X.font = '600 26px ' + FONT_TALK; X.fillStyle = '#6a4a50'; X.textAlign = 'center'; X.fillText(nm, cx, gy + 42); });
  });
}
function _withActiveSetStyle(light, fn) {
  const st = typeof fxStyle === 'function' ? fxStyle() : 'hand-drawn';
  if (st === 'clay' && typeof withClayStyle === 'function') return withClayStyle(light || null, fn);
  if (st === 'storybook' && typeof withStorybookStyle === 'function') return withStorybookStyle(light || null, fn);
  return fn();
}
// One pose, big: on paper, or standing on a location's stage mark at true scale.
function drawCharacterView(entry, pose, t, o = {}) {
  const [uw, uh] = entry.size || [12, 28], zoom = o.zoom ?? 1, loc = o.location && LOCATIONS[o.location];
  if (loc) {
    const m = loc.MARK || { x: 0, z: 1200 }, hgt = uh * entry.unit, z = m.z - hgt * 2.1 / zoom, y = hgt * .55, k = 1000 / (m.z - z);
    const P = persp({ x: m.x, y, z, f: 1000, hy: H * .9 - y * k });
    const bgKey = JSON.stringify(['charview', o.location, P.cam, m.z]);
    staticLayer(bgKey, () => _withActiveSetStyle(loc.light, () => loc.back(P, 0, { splitZ: m.z })), { blur: 2.4 });
    const [sx, sy] = P.p(m.x, 0, m.z);
    if (loc.light) withLight(loc.light, () => drawPose(entry, pose, sx, sy, entry.unit * k, t));
    else drawPose(entry, pose, sx, sy, entry.unit * k, t);
    _withActiveSetStyle(loc.light, () => loc.front(P, t, { splitZ: m.z }));
  } else {
    if (o.location !== 'transparent') paperBackdrop();
    const s = Math.min(H * .78 / uh, W * .8 / uw) * zoom;
    drawPose(entry, pose, W / 2, H * .9, s, t, { shadow: o.location !== 'transparent' });
  }
}
// A location through a free camera, optionally with a character placed on one of its spots (default: the stage mark).
// o.variant names one of the location's variants ({ name: options for back/front }, e.g. Tidy / Messy); default: the first.
function drawLocationView(loc, cam, t, o = {}) {
  const P = persp(cam), m = (o.spot && loc.spots?.[o.spot]) || { y: 0, ...(loc.MARK || { x: 0, z: 1200 }) };
  const v = loc.variants?.[o.variant] || Object.values(loc.variants || {})[0] || {};
  const drawSet = fn => _withActiveSetStyle(loc.light, fn);
  drawSet(() => loc.back(P, t, { ...v, splitZ: o.character ? m.z : -Infinity }));
  if (o.character && P.visible(m.z)) {
    const e = CHARACTERS[o.character], [sx, sy, k] = P.p(m.x, m.y || 0, m.z);
    if (loc.light) withLight(loc.light, () => drawPose(e, o.pose, sx, sy, e.unit * k, t));
    else drawPose(e, o.pose, sx, sy, e.unit * k, t);
  }
  if (o.character) drawSet(() => loc.front(P, t, { ...v, splitZ: m.z }));
  return P;
}
