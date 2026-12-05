#!/usr/bin/env node
// scripts/extract_puppet.mjs
// Extracts chroma-keyed stop-motion puppet body/face sheets and miniature diorama prop sheets
// into halo-free transparent PNGs, applies material edge finishing ('clay' | 'felt' | 'paper'),
// emits puppet.json + offline-ready puppet.js manifests (`smRegisterPuppet`), and renders a
// pivot-crosshair calibration contact sheet.
//
// Usage:
//   node scripts/extract_puppet.mjs --manifest=path/to/manifest.json
//
// Manifest JSON format:
// {
//   "puppetId": "sami_clay",                 // optional: when set, writes puppet.json + puppet.js in outDir
//   "material": "clay",                      // 'clay' | 'felt' | 'paper'
//   "partScale": 0.22,                       // optional default puppet-units-per-px scale
//   "rawDir": "scenes/sami_shorts/scene80_stopmotion_puppet_show/art/raw",
//   "outDir": "scenes/sami_shorts/scene80_stopmotion_puppet_show/art/puppets/sami_clay",
//   "checkOut": "out/check/sami_clay_rig.jpg",
//   "previewBg": "#74646D",
//   "pivots": { "torso": [0.5, 0.88], "head": [0.5, 0.84] },
//   "jobs": [
//     {
//       "src": "sami_body.jpg",
//       "cols": 4, "rows": 2,
//       "colSplits": [0.25, 0.50, 0.75],     // optional custom interior split fractions
//       "rowSplits": [0.50],
//       "key": "green",                      // 'green' (#00FF00) | 'magenta' (#FF00FF)
//       "names": ["head", "torso", "pelvis", "arm_up", "arm_low", "hand_open", "leg_up", "leg_low"]
//     }
//   ]
// }

import { createRequire } from 'node:module';
import http from 'node:http';
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const puppeteer = createRequire(join(ROOT, 'package.json'))('puppeteer-core');

const args = Object.fromEntries(
  process.argv.slice(2).map(a => {
    const [k, ...v] = a.replace(/^--/, '').split('=');
    return [k, v.length ? v.join('=') : true];
  })
);

if (!args.manifest) {
  console.error('Usage: node scripts/extract_puppet.mjs --manifest=<path.json>');
  process.exit(1);
}

const manifestPath = resolve(ROOT, String(args.manifest));
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const RAW_DIR = resolve(ROOT, manifest.rawDir);
const OUT_DIR = resolve(ROOT, manifest.outDir);
const CHECK_PATH = manifest.checkOut ? resolve(ROOT, manifest.checkOut) : null;
const PREVIEW_BG = manifest.previewBg || '#74646D';
const MATERIAL = manifest.material || 'clay';
const PUPPET_ID = manifest.puppetId || null;
const PART_SCALE = manifest.partScale ?? 0.22;
const PIVOT_OVERRIDES = manifest.pivots || {};
const JOBS = manifest.jobs || [];

mkdirSync(OUT_DIR, { recursive: true });
if (CHECK_PATH) mkdirSync(dirname(CHECK_PATH), { recursive: true });

function inferDefaultPivot(name) {
  const n = name.toLowerCase();
  if (PIVOT_OVERRIDES[name]) return PIVOT_OVERRIDES[name];
  if (n.includes('pelvis') || n.includes('hip')) return [0.5, 0.5];
  if (n.includes('torso') || n.includes('body') || n.includes('coat') || n.includes('dress')) return [0.5, 0.86];
  if (n.startsWith('head')) return [0.5, 0.85];
  if (n.includes('hat') || n.includes('hair')) return [0.5, 0.78];
  if (n.includes('arm') && (n.includes('up') || n.includes('top'))) return [0.5, 0.16];
  if (n.includes('arm') && (n.includes('low') || n.includes('fore'))) return [0.5, 0.16];
  if (n.includes('hand')) return [0.5, 0.18];
  if (n.includes('leg') && (n.includes('up') || n.includes('thigh'))) return [0.5, 0.16];
  if (n.includes('leg') && (n.includes('low') || n.includes('shin'))) return [0.5, 0.16];
  if (n.includes('foot') || n.includes('shoe')) return [0.44, 0.26];
  if (n.startsWith('mouth') || n.startsWith('eye') || n.startsWith('brow')) return [0.5, 0.5];
  return [0.5, 0.88];
}

const CHROME = args.chrome || process.env.CHROME || [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].find(p => existsSync(p));

if (!CHROME) {
  console.error('Could not find Chrome/Chromium binary. Pass --chrome=<path> or set CHROME.');
  process.exit(1);
}

const MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.html': 'text/html' };
const server = http.createServer((req, res) => {
  const name = decodeURIComponent(req.url.slice(1).split('?')[0]);
  if (name === 'index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<!doctype html><html><body></body></html>');
    return;
  }
  const f = join(RAW_DIR, name);
  if (!existsSync(f)) { res.writeHead(404).end('not found'); return; }
  res.writeHead(200, { 'Content-Type': MIME[extname(f).toLowerCase()] || 'application/octet-stream', 'Content-Length': statSync(f).size });
  createReadStream(f).pipe(res);
});

await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const baseUrl = `http://127.0.0.1:${server.address().port}`;
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true });

try {
  const page = await browser.newPage();
  await page.goto(`${baseUrl}/index.html`);

  const results = await page.evaluate(async (jobs, base, previewBg, defaultMaterial, pivotsMap) => {
    function loadImg(url) {
      return new Promise((ok, bad) => {
        const im = new Image();
        im.crossOrigin = 'anonymous';
        im.onload = () => ok(im);
        im.onerror = () => bad(new Error('Failed to load ' + url));
        im.src = url;
      });
    }

    function keyAndCrop(img, sx, sy, sw, sh, job, name, pivot) {
      const keyType = job.key || 'green';
      const material = job.material || defaultMaterial || 'clay';
      const margin = job.cellInset ?? 4;
      const rx = sx + margin, ry = sy + margin;
      const rw = Math.max(4, sw - margin * 2), rh = Math.max(4, sh - margin * 2);

      const cv = document.createElement('canvas');
      cv.width = rw; cv.height = rh;
      const ctx = cv.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, rx, ry, rw, rh, 0, 0, rw, rh);
      const id = ctx.getImageData(0, 0, rw, rh);
      const d = id.data;
      const N = rw * rh;

      const score = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
        score[i] = keyType === 'green'
          ? g - Math.max(r, b)
          : Math.min(r, b) - g - Math.abs(r - b) * 0.35;
      }

      // Stage 1: Border BFS flood-fill + high-confidence interior chroma holes
      const bg = new Uint8Array(N);
      const q = new Int32Array(N);
      let head = 0, tail = 0;
      const push = idx => { if (!bg[idx]) { bg[idx] = 1; q[tail++] = idx; } };

      for (let x = 0; x < rw; x++) {
        if (score[x] > 18) push(x);
        const bi = (rh - 1) * rw + x;
        if (score[bi] > 18) push(bi);
      }
      for (let y = 0; y < rh; y++) {
        const li = y * rw, ri = y * rw + rw - 1;
        if (score[li] > 18) push(li);
        if (score[ri] > 18) push(ri);
      }
      const interiorSeedThresh = job.interiorSeedThresh ?? 108;
      for (let i = 0; i < N; i++) {
        if (score[i] > interiorSeedThresh) push(i);
      }

      const floodThresh = job.floodThresh ?? 25;
      while (head < tail) {
        const idx = q[head++];
        const x = idx % rw, y = (idx / rw) | 0;
        if (x > 0 && !bg[idx - 1] && score[idx - 1] > floodThresh) push(idx - 1);
        if (x + 1 < rw && !bg[idx + 1] && score[idx + 1] > floodThresh) push(idx + 1);
        if (y > 0 && !bg[idx - rw] && score[idx - rw] > floodThresh) push(idx - rw);
        if (y + 1 < rh && !bg[idx + rw] && score[idx + rw] > floodThresh) push(idx + rw);
      }

      // Stage 1b: Remove tiny disconnected stray border speckles (< minIslandArea px)
      // so neighboring cell dust never skews auto-crop or normalized pivots.
      const minIsland = job.minIslandArea ?? 36;
      const vis = new Uint8Array(N);
      const compBuf = new Int32Array(N);
      for (let i = 0; i < N; i++) {
        if (bg[i] || vis[i]) continue;
        let cHead = 0, cTail = 0;
        vis[i] = 1; compBuf[cTail++] = i;
        while (cHead < cTail) {
          const cur = compBuf[cHead++];
          const x = cur % rw, y = (cur / rw) | 0;
          if (x > 0 && !bg[cur - 1] && !vis[cur - 1]) { vis[cur - 1] = 1; compBuf[cTail++] = cur - 1; }
          if (x + 1 < rw && !bg[cur + 1] && !vis[cur + 1]) { vis[cur + 1] = 1; compBuf[cTail++] = cur + 1; }
          if (y > 0 && !bg[cur - rw] && !vis[cur - rw]) { vis[cur - rw] = 1; compBuf[cTail++] = cur - rw; }
          if (y + 1 < rh && !bg[cur + rw] && !vis[cur + rw]) { vis[cur + rw] = 1; compBuf[cTail++] = cur + rw; }
        }
        if (cTail < minIsland) {
          for (let k = 0; k < cTail; k++) bg[compBuf[k]] = 1;
        }
      }

      // Stage 2: Edge distance map for soft matting & directional chroma despill
      const maxStep = material === 'felt' ? 4 : 3;
      const dist = new Uint8Array(N);
      dist.fill(9);
      for (let i = 0; i < N; i++) if (bg[i]) dist[i] = 0;
      for (let step = 1; step <= maxStep; step++) {
        for (let y = 1; y < rh - 1; y++) {
          for (let x = 1; x < rw - 1; x++) {
            const i = y * rw + x;
            if (dist[i] <= step) continue;
            if (dist[i - 1] === step - 1 || dist[i + 1] === step - 1 || dist[i - rw] === step - 1 || dist[i + rw] === step - 1) {
              dist[i] = step;
            }
          }
        }
      }

      let minX = rw, minY = rh, maxX = -1, maxY = -1;
      for (let i = 0; i < N; i++) {
        const p = i * 4;
        if (bg[i]) { d[p + 3] = 0; continue; }
        let r = d[p], g = d[p + 1], b = d[p + 2];
        const sc = score[i];

        let a = 255;
        if (material === 'felt') {
          if (dist[i] === 1) a = sc > 10 ? Math.max(0, Math.min(240, Math.round(230 * (1 - (sc - 8) / 26)))) : 195;
          else if (dist[i] === 2 && sc > 15) a = Math.max(40, Math.min(255, Math.round(255 * (1 - (sc - 14) / 30))));
        } else {
          if (dist[i] === 1) a = sc > 12 ? Math.max(0, Math.min(255, Math.round(255 * (1 - (sc - 10) / 24)))) : 228;
          else if (dist[i] === 2 && sc > 18) a = Math.max(0, Math.min(255, Math.round(255 * (1 - (sc - 16) / 28))));
        }

        if (keyType === 'green') {
          const cap = Math.max(r, b);
          if (g > cap && (dist[i] <= maxStep || sc > 20)) {
            const strength = dist[i] <= 2 ? 1.0 : 0.88;
            const excess = g - cap;
            g = Math.round(g - excess * strength);
            r = Math.min(255, Math.round(r + excess * 0.12 * strength));
          }
        } else {
          const avg = Math.min(r, b);
          if (dist[i] <= maxStep && avg > g + 6) {
            const excess = avg - g;
            r = Math.max(g, Math.round(r - excess * 0.88));
            b = Math.max(g, Math.round(b - excess * 0.88));
          }
        }

        // Subtle warm top-left matte rim polish on clay silhouettes (1px edge facing light)
        if (material === 'clay' && dist[i] === 2) {
          const x = i % rw, y = (i / rw) | 0;
          if (x > 1 && y > 1 && bg[i - 1 - rw]) {
            r = Math.min(255, r + 9);
            g = Math.min(255, g + 7);
            b = Math.min(255, b + 4);
          }
        }

        d[p] = r; d[p + 1] = g; d[p + 2] = b; d[p + 3] = a;
        if (a > 24) {
          const x = i % rw, y = (i / rw) | 0;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
      ctx.putImageData(id, 0, 0);

      if (maxX < minX || maxY < minY) {
        return { name, w: 16, h: 16, pivot, empty: true, url: cv.toDataURL('image/png') };
      }

      const pad = job.pad ?? 6;
      const cx0 = Math.max(0, minX - pad);
      const cy0 = Math.max(0, minY - pad);
      const cw = Math.min(rw - cx0, (maxX - minX + 1) + pad * 2);
      const ch = Math.min(rh - cy0, (maxY - minY + 1) + pad * 2);

      const out = document.createElement('canvas');
      out.width = Math.max(1, cw);
      out.height = Math.max(1, ch);
      const octx = out.getContext('2d');

      // Optional die-cut craft paper border (`material === 'paper'` and `paperBorder !== false`)
      if (material === 'paper' && job.paperBorder) {
        const tmp = document.createElement('canvas');
        tmp.width = out.width; tmp.height = out.height;
        const tc = tmp.getContext('2d');
        tc.drawImage(cv, cx0, cy0, cw, ch, 0, 0, cw, ch);
        tc.globalCompositeOperation = 'source-in';
        tc.fillStyle = job.paperBorderColor || '#F6ECDC';
        tc.fillRect(0, 0, cw, ch);
        for (const [ox, oy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1.5, -1.5], [1.5, 1.5]]) {
          octx.drawImage(tmp, ox, oy);
        }
      }

      octx.drawImage(cv, cx0, cy0, cw, ch, 0, 0, cw, ch);
      return { name, w: out.width, h: out.height, pivot, url: out.toDataURL('image/png') };
    }

    const extracted = [];
    for (const job of jobs) {
      const img = await loadImg(`${base}/${job.src}`);
      if (Array.isArray(job.cells)) {
        for (const cell of job.cells) {
          const [bx0, by0, bx1, by1] = cell.box;
          const sx = bx0 <= 1 ? Math.round(bx0 * img.width) : bx0;
          const sy = by0 <= 1 ? Math.round(by0 * img.height) : by0;
          const sw = (bx1 <= 1 ? Math.round(bx1 * img.width) : bx1) - sx;
          const sh = (by1 <= 1 ? Math.round(by1 * img.height) : by1) - sy;
          const piv = cell.pivot || pivotsMap[cell.name] || [0.5, 0.5];
          extracted.push(keyAndCrop(img, sx, sy, sw, sh, job, cell.name, piv));
        }
        continue;
      }
      const cols = job.cols || 1, rows = job.rows || 1;
      const xBreaks = Array.isArray(job.colSplits)
        ? [0, ...job.colSplits.map(f => Math.round(img.width * f)), img.width]
        : (cols === 2 && job.colSplit)
          ? [0, Math.round(img.width * job.colSplit), img.width]
          : Array.from({ length: cols + 1 }, (_, i) => Math.round(i * img.width / cols));
      const yBreaks = Array.isArray(job.rowSplits)
        ? [0, ...job.rowSplits.map(f => Math.round(img.height * f)), img.height]
        : (rows === 2 && job.rowSplit)
          ? [0, Math.round(img.height * job.rowSplit), img.height]
          : Array.from({ length: rows + 1 }, (_, i) => Math.round(i * img.height / rows));

      let idx = 0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const name = job.names?.[idx++];
          if (!name) continue;
          const piv = pivotsMap[name] || [0.5, 0.5];
          extracted.push(keyAndCrop(img, xBreaks[c], yBreaks[r], xBreaks[c + 1] - xBreaks[c], yBreaks[r + 1] - yBreaks[r], job, name, piv));
        }
      }
    }

    // Render calibration contact sheet with part dimensions & red/white pivot crosshairs
    const cols = Math.min(5, Math.max(1, extracted.length));
    const rows = Math.ceil(extracted.length / cols);
    const cell = 300;
    const sheet = document.createElement('canvas');
    sheet.width = cols * cell;
    sheet.height = rows * cell;
    const sc = sheet.getContext('2d');
    sc.fillStyle = previewBg;
    sc.fillRect(0, 0, sheet.width, sheet.height);

    for (let i = 0; i < extracted.length; i++) {
      const sp = extracted[i];
      const im = await loadImg(sp.url);
      const gx = (i % cols) * cell, gy = Math.floor(i / cols) * cell;
      sc.strokeStyle = 'rgba(255,245,235,0.22)';
      sc.strokeRect(gx + 2, gy + 2, cell - 4, cell - 4);
      const pad = 26;
      const scale = Math.min((cell - pad * 2) / Math.max(1, im.width), (cell - pad * 2 - 28) / Math.max(1, im.height));
      const dw = im.width * scale, dh = im.height * scale;
      const dx = gx + (cell - dw) / 2, dy = gy + 30 + (cell - 34 - dh) / 2;

      // Subtle crop bounding-box dashed frame
      sc.save();
      sc.strokeStyle = 'rgba(255,255,255,0.24)';
      sc.setLineDash([4, 4]);
      sc.strokeRect(dx, dy, dw, dh);
      sc.restore();

      sc.drawImage(im, dx, dy, dw, dh);

      // Pivot crosshair bullseye
      const px = dx + dw * sp.pivot[0], py = dy + dh * sp.pivot[1];
      sc.save();
      sc.strokeStyle = '#FFFFFF';
      sc.lineWidth = 3.5;
      sc.beginPath();
      sc.moveTo(px - 8, py); sc.lineTo(px + 8, py);
      sc.moveTo(px, py - 8); sc.lineTo(px, py + 8);
      sc.stroke();
      sc.strokeStyle = '#FF2A4B';
      sc.lineWidth = 2;
      sc.beginPath();
      sc.moveTo(px - 8, py); sc.lineTo(px + 8, py);
      sc.moveTo(px, py - 8); sc.lineTo(px, py + 8);
      sc.arc(px, py, 4, 0, Math.PI * 2);
      sc.stroke();
      sc.restore();

      sc.fillStyle = 'rgba(34,18,28,0.78)';
      sc.fillRect(gx + 6, gy + 6, cell - 12, 24);
      sc.fillStyle = '#FFF6EC';
      sc.font = 'bold 13px sans-serif';
      sc.fillText(`${sp.name} (${sp.w}x${sp.h}) [${sp.pivot[0].toFixed(2)},${sp.pivot[1].toFixed(2)}]`, gx + 10, gy + 22);
    }

    return { extracted, sheetUrl: sheet.toDataURL('image/jpeg', 0.92) };
  }, JOBS, baseUrl, PREVIEW_BG, MATERIAL, Object.fromEntries(
    JOBS.flatMap(j => (j.cells ? j.cells.map(c => c.name) : (j.names || []))).filter(Boolean).map(n => [n, inferDefaultPivot(n)])
  ));

  const partsSpec = {};
  for (const sp of results.extracted) {
    if (sp.empty) console.warn(`Warning: extracted empty cell for "${sp.name}"`);
    const file = `${sp.name}.png`;
    const buf = Buffer.from(sp.url.slice(sp.url.indexOf(',') + 1), 'base64');
    writeFileSync(join(OUT_DIR, file), buf);
    partsSpec[sp.name] = { file, w: sp.w, h: sp.h, pivot: sp.pivot };
    console.log(`Saved ${file} (${sp.w}x${sp.h}, pivot=${JSON.stringify(sp.pivot)}, ${(buf.length / 1024).toFixed(1)} KB)`);
  }

  if (PUPPET_ID) {
    const puppetManifest = {
      id: PUPPET_ID,
      material: MATERIAL,
      partScale: PART_SCALE,
      parts: partsSpec,
    };
    writeFileSync(join(OUT_DIR, 'puppet.json'), JSON.stringify(puppetManifest, null, 2) + '\n');
    const jsBody = `// Auto-generated by scripts/extract_puppet.mjs — offline-ready puppet manifest\nsmRegisterPuppet(${JSON.stringify(PUPPET_ID)}, ${JSON.stringify(puppetManifest, null, 2)});\n`;
    writeFileSync(join(OUT_DIR, 'puppet.js'), jsBody);
    console.log(`Saved puppet.json & puppet.js for "${PUPPET_ID}" (${Object.keys(partsSpec).length} parts)`);
  }

  if (CHECK_PATH) {
    writeFileSync(CHECK_PATH, Buffer.from(results.sheetUrl.slice(results.sheetUrl.indexOf(',') + 1), 'base64'));
    console.log(`Saved pivot calibration sheet → ${CHECK_PATH}`);
  }
} finally {
  await browser.close();
  server.close();
}
