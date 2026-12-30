// Exports the arcade's character art, arenas, chess pieces and sounds for the Flutter app.
//
// The web games draw the JavaScript character rigs live. The app uses sprite sheets
// painted by those same rigs, so rerun this after changing a rig, an arena or a pose:
//
//   node arcade_app/tool/export_assets.mjs [group ...]
//
// Groups: fighters heroes misc arenas sounds (default: all). Needs Playwright with Chromium.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = new URL('../../', import.meta.url);
const out = new URL('../assets/', import.meta.url);
const groups = process.argv.slice(2);
const wants = g => !groups.length || groups.includes(g);
const read = path => readFile(new URL(path, root), 'utf8');
const IDS = 'jester_fester princess_pearl safadi alma dragon housam danny sami jenna robo_safadi clawd neptune sarah'.split(' ');

async function save(path, base64) {
  const file = new URL(path, out);
  await mkdir(new URL('./', file), { recursive: true });
  const data = Buffer.from(base64, 'base64');
  await writeFile(file, data);
  console.log(path, `${(data.length / 1024).toFixed(0)} KB`);
}
const saveJson = async (path, value) => save(path, Buffer.from(JSON.stringify(value)).toString('base64'));
async function saveSheet(name, sheet) {
  console.log(`  ${name}: ${sheet.size.join('×')}, ${Object.keys(sheet.frames).length} frames`);
  await save(`sheets/${name}.webp`, sheet.image);
  await saveJson(`sheets/${name}.json`, { density: sheet.density, frames: sheet.frames });
}

const browser = await chromium.launch();
const page = await browser.newPage();
page.on('pageerror', error => { console.error(error); process.exitCode = 1; });
const script = content => page.addScriptTag({ content });

for (const file of ['engine/core.js', 'engine/callout.js', 'engine/timeline.js', 'engine/persp.js',
  'locations/al_azm_palace/al_azm_palace.js']) await script(await read(file));
for (const id of IDS) {
  const manifest = await read(`characters/${id}/asset.js`);
  await script(`CURRENT_ASSET={id:'${id}',kind:'character',dir:'characters/${id}'};\n${manifest}`);
  const files = manifest.match(/files:\s*\[([^\]]+)\]/)[1].matchAll(/'([^']+)'/g);
  for (const [, file] of files) await script(await readFile(new URL(file, new URL(`characters/${id}/`, root)), 'utf8'));
}
const unexport = source => source.replace(/^export /gm, '').replace(/^import[^;]+;\s*/gm, '');
await script(`window.Arenas = (() => {${unexport(await read('games/family-fighter/arenas.js'))}\nreturn { drawArena };})();`);
await script(`window.Pieces = (() => {${unexport(await read('games/chess/pieces.js'))}\nreturn { pieceShapes, renderPiece };})();`);

await script(`
const encode = async (canvas, quality) => {
  const blob = await new Promise(done => canvas.toBlob(done, 'image/webp', quality));
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let text = '';
  for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return btoa(text);
};
const board = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
// Paint one frame with the rig's origin at (0,0), then trim it to its visible pixels.
function shoot(paint, density, t = 0, half = 330, up = 420, down = 130) {
  const canvas = board(half * 2 * density, (up + down) * density);
  const context = canvas.getContext('2d', { willReadFrequently: true });
  X = context; T = t; boilSeed(t); OVERLAYS = []; CAM = null; JIT = 0;
  context.setTransform(density, 0, 0, density, half * density, up * density);
  paint(context);
  OVERLAYS = [];
  const { width, height } = canvas, data = context.getImageData(0, 0, width, height).data;
  let left = width, top = height, right = 0, bottom = 0;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (data[(y * width + x) * 4 + 3] > 6) {
    if (x < left) left = x; if (x > right) right = x; if (y < top) top = y; if (y > bottom) bottom = y;
  }
  if (right < left) throw new Error('empty frame');
  if (!left || !top || right === width - 1 || bottom === height - 1) console.warn('frame touches its edge');
  left = Math.max(0, left - 1); top = Math.max(0, top - 1);
  right = Math.min(width - 1, right + 1); bottom = Math.min(height - 1, bottom + 1);
  const w = right - left + 1, h = bottom - top + 1, crop = board(w, h);
  crop.getContext('2d').drawImage(canvas, -left, -top);
  return { crop, w, h, x: left / density - half, y: top / density - up };
}
// Shelf-pack frames. Each entry is [sx, sy, sw, sh, originX, originY]; origins are in logical units.
async function pack(entries, density, quality = .86, width = 2048) {
  const order = Object.entries(entries).sort((a, b) => b[1].h - a[1].h);
  let x = 0, y = 0, shelf = 0;
  const place = {};
  for (const [name, f] of order) {
    if (x + f.w > width) { x = 0; y += shelf + 2; shelf = 0; }
    place[name] = [x, y]; x += f.w + 2; shelf = Math.max(shelf, f.h);
  }
  const canvas = board(width, y + shelf), context = canvas.getContext('2d'), frames = {};
  if (canvas.height > 4096) throw new Error('sheet too tall: ' + canvas.height);
  for (const [name, f] of Object.entries(entries)) {
    const [px, py] = place[name];
    context.drawImage(f.crop, px, py);
    frames[name] = [px, py, f.w, f.h, +f.x.toFixed(2), +f.y.toFixed(2)];
  }
  return { image: await encode(canvas, quality), size: [canvas.width, canvas.height], density, frames };
}
`);
page.on('console', message => console.log('  page:', message.text()));

const HEIGHTS = { jester_fester: 30, princess_pearl: 22, safadi: 31, alma: 24, dragon: 28, housam: 32, danny: 29, sami: 31, jenna: 30, robo_safadi: 32, clawd: 13, neptune: 23, sarah: 36 };

if (wants('fighters')) {
  // [move, frame count, loops]
  const MOVES = [['stance', 10, 1], ['walk forward', 8, 1], ['walk backward', 8, 1], ['block high', 1, 0], ['block low', 1, 0],
    ['crouch', 1, 0], ['jump', 10, 0], ['light punch', 9, 0], ['heavy kick', 11, 0], ['special', 15, 0], ['hit body', 6, 0],
    ['block recoil high', 4, 0], ['block recoil low', 4, 0], ['victory', 14, 0], ['defeat', 11, 0]];
  const durations = {};
  for (const id of IDS) {
    const { sheet, times } = await page.evaluate(async ([id, height, moves]) => {
     // Wide special effects make some sheets too tall for older phones; step their density down.
     for (const density of [1.5, 1.35, 1.2, 1.05]) {
      const entries = {}, times = {}, rig = CHARACTERS[id].fighting;
      for (const [move, count, loops] of moves) {
        const length = rig.durations[move];
        times[move] = [count, length, loops];
        for (let i = 0; i < count; i++) {
          // Held poses use the settled frame that the web game shows (one second in).
          const seconds = count === 1 ? 1 : loops ? i / count * length : i / (count - 1) * length;
          entries[move + '/' + i] = shoot(() => rig.draw(move, 0, 0, 190 / height, seconds, { facing: 1, loop: count === 1 && move !== 'crouch' }), density, seconds);
        }
      }
      try { return { sheet: await pack(entries, density, .82), times }; }
      catch (error) { if (density < 1.1) throw error; }
     }
    }, [id, HEIGHTS[id], MOVES]);
    Object.assign(durations, times);
    await saveSheet(`fighter_${id}`, sheet);
  }
  await saveJson('sheets/fighter_moves.json', durations);
}

if (wants('heroes')) {
  const heroes = { neptune: 5.2, jester_fester: 4.4, safadi: 4, sami: 4, housam: 3.75, alma: 5, danny: 4.1, jenna: 4.1 };
  for (const [id, scale] of Object.entries(heroes)) {
    await saveSheet(`hero_${id}`, await page.evaluate(async ([id, scale]) => {
      const entries = {};
      const rigs = { neptune, jester_fester: jester, safadi, sami, housam, alma, danny, jenna };
      for (let i = 0; i < 48; i++) {
        const t = i / 12, pose = id === 'neptune'
          ? { sit: 1, trident: true, tridentAng: -Math.PI / 2, eyes: 'smug', headTilt: .1, power: .3 }
          : { eyes: 'open', handR: [5, -16], handPoseR: 'fist' };
        entries[i] = shoot(() => { rigs[id](0, 0, scale, { ...pose, t, mouth: 'grin', boil: 0, noShadow: true }); }, 1.75, t);
      }
      return pack(entries, 1.75, .84);
    }, [id, scale]));
  }
}

if (wants('misc')) {
  await saveSheet('robots', await page.evaluate(() => {
    const entries = {};
    for (let i = 0; i < 4; i++) entries[i] = shoot(() => { X.scale(.6, .6); roboSafadi(0, 0, 2.75 / .6, { t: i / 8, red: 1, hum: false, noShadow: true, boil: 0, mouth: 'teeth', brows: 'angry',
      handL: i % 2 ? [-6, -20] : [-6.5, -14], handR: i % 2 ? [6.5, -14] : [6, -20], handPoseL: 'claw', handPoseR: 'claw', antenna: i % 2 ? .3 : -.3 }); }, 2, i / 8);
    return pack(entries, 2, .9, 1024);
  }));
  await saveSheet('soccer', await page.evaluate(() => {
    const entries = {}, rigs = { sami, safadi, housam, alma, jenna, danny };
    const scales = { sami: 2.7, safadi: 2.7, housam: 2.3, alma: 2.6, jenna: 2.35, danny: 2.1 };
    const walks = { sami: samiWalk, safadi: safadiWalk, housam: housamDribble, alma: almaSkip, jenna: jennaSkip, danny: dannyDribble };
    for (const id of Object.keys(rigs)) for (let i = 0; i < 4; i++) entries[id + '/' + i] = shoot(() => { X.scale(.45, .45); rigs[id](0, 0, scales[id] / .45, { ...walks[id](i / 2), t: i / 8,
      boil: 0, noShadow: true, giraffe: false, mouth: 'smile', lookX: id === 'sami' || id === 'safadi' ? .4 : -.4 }); }, 2.5, i / 8);
    return pack(entries, 2.5, .88);
  }));
  await saveSheet('balloon', await page.evaluate(() => {
    const entries = {}, rigs = { sami, safadi, housam, jenna, alma, danny, sarah }, heights = [30, 30, 32, 27, 24, 29, 35];
    Object.keys(rigs).forEach((id, i) => { for (const up of [0, 1]) entries[id + '/' + up] = shoot(() => rigs[id](0, 0, 144 / heights[i], {
      handL: [-7, -heights[i] * (up ? .78 : .57)], handR: [7, -heights[i] * (up ? .78 : .57)], lookY: -1, eyes: up ? 'happy' : 'open', mouth: 'smile' }), 2.5); });
    return pack(entries, 2.5, .9);
  }));
  for (const [i, name] of ['palace_courtyard', 'palace_interior'].entries()) {
    await save(`arenas/${name}.webp`, await page.evaluate(interior => {
      const canvas = board(W, H); X = canvas.getContext('2d'); T = 0; boilSeed(0); JIT = 0; OVERLAYS = []; CAM = null;
      alAzmPalace.back(persp({ x: 0, y: 165, z: -180, f: 840, hy: 585, dir: 1 }), 0, { interior });
      return encode(canvas, .85);
    }, i === 1));
  }
  // Rig outlines have a fixed pixel width, so small characters are painted large and
  // shrunk (see X.scale above) to keep their faces clear.

  // Full-height selection portraits, and the Master Match moods, share one 120-unit body height.
  await saveSheet('moods', await page.evaluate(() => {
    const entries = {}, heroes = { sami: 4, safadi: 4, alma: 4.9, danny: 4.1, jenna: 4.1, housam: 3.8, neptune: 5, jester_fester: 4.3, robo_safadi: 4.1, dragon: 3.1 };
    const extra = { neptune: { sit: 1 }, robo_safadi: { hum: false }, dragon: { wings: .32 } };
    const rigs = { sami, safadi, alma, danny, jenna, housam, neptune, jester_fester: jester, robo_safadi: roboSafadi, dragon };
    for (const [id, scale] of Object.entries(heroes)) {
      const robo = id === 'robo_safadi';
      const moods = {
        idle: { eyes: 'open', brows: 'normal', mouth: 'smile' }, blink: { eyes: 'open', brows: 'normal', mouth: 'smile', blink: 1 },
        think: { eyes: robo ? 'squint' : 'narrow', brows: 'quizzical', mouth: 'flat', lookX: .85, lookY: .25, tilt: .08 },
        happy: { eyes: 'happy', brows: 'up', mouth: 'grin' }, shock: { eyes: 'wide', brows: 'up', mouth: 'o', red: robo ? .8 : 0 },
        lose: { eyes: robo ? 'x' : 'narrow', brows: 'worried', mouth: 'frown', tilt: -.1 },
      };
      for (const [mood, pose] of Object.entries(moods)) entries[id + '/' + mood] = shoot(() => rigs[id](0, 0, scale, { t: 0, boil: 0, noShadow: true, lookX: .45, lookY: 0, ...extra[id], ...pose }), 1.7);
    }
    return pack(entries, 1.7, .86);
  }));
  await saveSheet('portraits', await page.evaluate(heights => {
    const entries = {};
    for (const [id, h] of Object.entries(heights)) entries['fight/' + id] = shoot(() => CHARACTERS[id].fighting.draw('stance', 0, 0, (id === 'dragon' ? 155 : 195) / h, 0, { facing: 1, loop: true }), 1.2);
    // Table rivals, looking toward the board.
    for (const [id, rig] of Object.entries({ safadi, sami, sarah })) for (const thinking of [0, 1]) {
      const teen = id === 'sarah';
      entries['table/' + id + '/' + thinking] = shoot(() => rig(0, 0, 10, { t: 0, breathe: false, boil: 0, blink: 0, noShadow: true, lookX: -.5, lookY: .2,
        eyes: thinking && !teen ? 'narrow' : 'open', brows: teen ? 'normal' : thinking ? 'focused' : 'quizzical',
        mouth: thinking ? 'flat' : id === 'safadi' ? 'smirk' : 'smile', tilt: -.07 }), 1);
    }
    const faces = [{ eyes: 'narrow', brows: 'focused', mouth: 'frown', lookX: -.8, lookY: .2, tilt: -.035 }, { eyes: 'wide', brows: 'up', mouth: 'o', lookX: .1, lookY: 0, tilt: .025 },
      { eyes: 'narrow', brows: 'quizzical', mouth: 'smirk', lookX: .9, lookY: -.4, tilt: .04 }, { eyes: 'narrow', brows: 'worried', mouth: 'flat', lookX: -.5, lookY: -.8, tilt: .03 }];
    [sami, safadi].forEach((rig, index) => {
      const base = { eyes: 'narrow', brows: 'quizzical', mouth: index ? 'smirk' : 'flat', lookX: index ? -.5 : .5, lookY: 0, tilt: index ? .07 : -.07 };
      [base, { ...base, blink: 1 }, ...faces.map(f => ({ ...f, tilt: base.tilt + f.tilt }))].forEach((face, i) => {
        entries['host/' + (index ? 'safadi' : 'sami') + '/' + i] = shoot(() => rig(0, 0, 10, { t: 0, boil: 0, breathe: false, noShadow: true, ...face, handL: [-3.2, -9.5], handPoseL: 'fist',
          handR: index ? [5.3, -12.6] : [.8, -16.1], handPoseR: index ? 'palm' : 'fist' }), 1.2);
      });
    });
    return pack(entries, 1, .86);
  }, HEIGHTS));
  await saveSheet('chess', await page.evaluate(async () => {
    const entries = {};
    for (const color of ['w', 'b']) for (const type of Object.keys(Pieces.pieceShapes)) {
      const image = new Image(); image.src = Pieces.renderPiece(color, type); await image.decode();
      const crop = board(128, 128); crop.getContext('2d').drawImage(image, 0, 0);
      entries[color + type] = { crop, w: 128, h: 128, x: 0, y: 0 };
    }
    return pack(entries, 2, .95, 1024);
  }));
}

if (wants('arenas')) {
  const ids = [...(await read('games/family-fighter/model.js')).split('export const ROSTER')[0].matchAll(/id:'(\w+)'/g)].map(m => m[1]);
  for (const id of ids) await save(`arenas/${id}.webp`, await page.evaluate(id => {
    const canvas = board(1920, 1080), context = canvas.getContext('2d'); context.scale(2, 2);
    T = 0; boilSeed(0); JIT = 0; Arenas.drawArena(context, id); return encode(canvas, .82);
  }, id));
}

if (wants('sounds')) {
  // The same oscillator recipes the web games play live: [from Hz, to Hz, seconds, wave, delay, volume].
  const seq = (notes, step, wave = 'triangle', length = .16, volume = .054) => notes.map((n, i) => [n, n, length, wave, i * step, volume]);
  const sounds = {
    robo_shot: [[1000, 180, .09, 'square', 0, .055]], robo_hit: [[260, 55, .16, 'sawtooth', 0, .055]], robo_hurt: [[140, 35, .25, 'triangle', 0, .055]],
    fight_punch: [[340, 70, .11, 'triangle', 0, .054]], fight_kick: [[180, 40, .18, 'triangle', 0, .054]], fight_special: [[180, 1100, .38, 'square', 0, .054]],
    fight_hit: [[110, 32, .14, 'sawtooth', 0, .054]], fight_block: [[850, 380, .09, 'square', 0, .054]], fight_jump: [[260, 650, .16, 'sine', 0, .054]],
    fight_start: seq([440, 660], .12), fight_win: seq([392, 494, 587, 784], .12), fight_lose: seq([330, 277, 220], .12), fight_draw: seq([330, 330], .12),
    fight_champion: seq([392, 494, 587, 784, 988, 1175], .12),
    soccer_kickoff: [[1800, 2200, .18, 'sine', 0, .07], [2000, 1800, .23, 'sine', .23, .07]], soccer_shot: [[180, 45, .13, 'triangle', 0, .13]],
    soccer_chip: [[230, 65, .12, 'triangle', 0, .11], [550, 1150, .19, 'sine', .03, .045]], soccer_steal: [[300, 150, .1, 'square', 0, .035]],
    soccer_tackle: [[380, 700, .12, 'triangle', 0, .07]], soccer_save: [[120, 45, .13, 'triangle', 0, .13], [480, 270, .17, 'sine', .08, .07]],
    soccer_bounce: [[240, 85, .08, 'triangle', 0, .055]], soccer_goal: ['cheer', ...seq([523, 659, 784, 1047], .13, 'triangle', .2, .08)],
    'soccer_kids-goal': ['cheer', ...seq([440, 392, 330], .13, 'triangle', .2, .08)],
    soccer_fulltime: [0, .18, .36].map((delay, i) => [2100, 1800, i === 2 ? .4 : .12, 'sine', delay, .06]), dice: ['dice'],
  };
  for (const [name, notes] of Object.entries(sounds)) await save(`sounds/${name}.wav`, await page.evaluate(async notes => {
    const rate = 44100, length = Math.max(...notes.map(n => n === 'cheer' ? .87 : n === 'dice' ? .44 : n[4] + n[2] + .03));
    const c = new OfflineAudioContext(1, Math.ceil(rate * length), rate);
    const master = c.createGain(); master.gain.value = notes[0] === 'dice' ? 1 : 4.5; master.connect(c.destination);
    for (const note of notes) {
      if (note === 'dice') {
        const buffer = c.createBuffer(1, Math.ceil(rate * .44), rate), samples = buffer.getChannelData(0);
        let seed = 20260719;
        const noise = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 2147483648) - 1;
        for (const [at, volume, pitch] of [[.008, .17, 1540], [.034, .21, 1670], [.074, .40, 1070], [.101, .34, 1230], [.171, .27, 1050], [.194, .21, 1280], [.242, .17, 1170], [.278, .13, 1290], [.312, .08, 1100]]) {
          const offset = Math.round(rate * (at + .003 * noise())), freq = pitch * (1 + .09 * noise()) * 2 * Math.PI;
          for (let i = 0; i < rate * .08; i++) {
            const t = i / rate, click = (noise() * .55 + Math.sin(freq * 4.7 * t) * .4) * Math.exp(-620 * t);
            samples[offset + i] += volume * (click + Math.sin(freq * t) * .55 * Math.exp(-185 * t) + Math.sin(2 * Math.PI * 335 * t) * .25 * Math.exp(-87 * t));
          }
        }
        const source = c.createBufferSource(); source.buffer = buffer; source.connect(master); source.start();
      } else if (note === 'cheer') {
        const duration = .85, buffer = c.createBuffer(1, Math.ceil(rate * duration), rate), data = buffer.getChannelData(0);
        let seed = 47;
        for (let i = 0; i < data.length; i++) { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; data[i] = (seed / 2147483648) * (.65 + .35 * Math.sin(i / rate * 43)); }
        const source = c.createBufferSource(), filter = c.createBiquadFilter(), gain = c.createGain();
        source.buffer = buffer; filter.type = 'bandpass'; filter.frequency.value = 1400; filter.Q.value = .7;
        gain.gain.setValueAtTime(.0001, 0); gain.gain.exponentialRampToValueAtTime(.14, .08); gain.gain.exponentialRampToValueAtTime(.0001, duration);
        source.connect(filter); filter.connect(gain); gain.connect(master); source.start();
      } else {
        const [from, to, duration, type, at, volume] = note, source = c.createOscillator(), gain = c.createGain();
        source.type = type; source.frequency.setValueAtTime(from, at); source.frequency.exponentialRampToValueAtTime(to, at + duration);
        gain.gain.setValueAtTime(.0001, at); gain.gain.exponentialRampToValueAtTime(volume, at + .008); gain.gain.exponentialRampToValueAtTime(.0001, at + duration);
        source.connect(gain); gain.connect(master); source.start(at); source.stop(at + duration + .01);
      }
    }
    const samples = (await c.startRendering()).getChannelData(0), wav = new DataView(new ArrayBuffer(44 + samples.length * 2));
    const text = (at, s) => [...s].forEach((ch, i) => wav.setUint8(at + i, ch.charCodeAt(0)));
    text(0, 'RIFF'); wav.setUint32(4, 36 + samples.length * 2, true); text(8, 'WAVEfmt '); wav.setUint32(16, 16, true); wav.setUint16(20, 1, true); wav.setUint16(22, 1, true);
    wav.setUint32(24, rate, true); wav.setUint32(28, rate * 2, true); wav.setUint16(32, 2, true); wav.setUint16(34, 16, true); text(36, 'data'); wav.setUint32(40, samples.length * 2, true);
    samples.forEach((s, i) => wav.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 32767, true));
    let binary = ''; for (const byte of new Uint8Array(wav.buffer)) binary += String.fromCharCode(byte);
    return btoa(binary);
  }, notes));
}
await browser.close();
