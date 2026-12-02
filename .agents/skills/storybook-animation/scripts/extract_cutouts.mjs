#!/usr/bin/env node
// .agents/skills/storybook-animation/scripts/extract_cutouts.mjs
// Slices chroma-keyed prop/character sheets into crisp transparent PNG cutouts
// using two-stage flood-fill + interior-hole keying, soft edge feathering, chroma despill,
// tight auto-crop, and renders a verification contact sheet over dusty plum (#8C6278).
//
// Usage:
//   node .agents/skills/storybook-animation/scripts/extract_cutouts.mjs --manifest=cutouts.json
//
// Manifest JSON format:
// {
//   "rawDir": "scenes/sami_shorts/my_scene/art/raw",
//   "outDir": "scenes/sami_shorts/my_scene/art/props",
//   "checkOut": "out/check/my_scene_cutouts.jpg",
//   "previewBg": "#8C6278",
//   "jobs": [
//     { "src": "box_sheet.jpg", "cols": 2, "rows": 1, "key": "green", "names": ["box_closed", "box_open"] },
//     { "src": "char_sheet.jpg", "cols": 2, "rows": 2, "rowSplit": 0.515, "key": "green", "names": ["calm", "panic", "peek", "happy"] },
//     { "src": "green_props.jpg", "cols": 2, "rows": 2, "key": "magenta", "names": ["larva", "moth", "suitcase_moth", "tissue_box"] }
//   ]
// }
import { createRequire } from 'node:module';
import http from 'node:http';
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const puppeteer = createRequire(join(ROOT, 'package.json'))('puppeteer-core');

const args = Object.fromEntries(
  process.argv.slice(2).map(a => {
    const [k, ...v] = a.replace(/^--/, '').split('=');
    return [k, v.length ? v.join('=') : true];
  })
);

if (!args.manifest) {
  console.error('Usage: node .agents/skills/storybook-animation/scripts/extract_cutouts.mjs --manifest=<path.json>');
  process.exit(1);
}

const manifestPath = resolve(ROOT, String(args.manifest));
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const RAW_DIR = resolve(ROOT, manifest.rawDir);
const OUT_DIR = resolve(ROOT, manifest.outDir);
const CHECK_PATH = manifest.checkOut ? resolve(ROOT, manifest.checkOut) : null;
const PREVIEW_BG = manifest.previewBg || '#8C6278';
const JOBS = manifest.jobs || [];

mkdirSync(OUT_DIR, { recursive: true });
if (CHECK_PATH) mkdirSync(dirname(CHECK_PATH), { recursive: true });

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
  const name = decodeURIComponent(req.url.slice(1));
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

  const results = await page.evaluate(async (jobs, base, previewBg) => {
    function loadImg(url) {
      return new Promise((ok, bad) => {
        const im = new Image();
        im.crossOrigin = 'anonymous';
        im.onload = () => ok(im);
        im.onerror = () => bad(new Error('Failed to load ' + url));
        im.src = url;
      });
    }

    function keyAndCrop(img, sx, sy, sw, sh, job, name) {
      const keyType = job.key || 'green';
      const cv = document.createElement('canvas');
      cv.width = sw; cv.height = sh;
      const ctx = cv.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
      const id = ctx.getImageData(0, 0, sw, sh);
      const d = id.data;
      const N = sw * sh;

      const score = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
        score[i] = keyType === 'green'
          ? g - Math.max(r, b)
          : Math.min(r, b) - g - Math.abs(r - b) * 0.35;
      }

      // Stage 1: Border BFS flood-fill + high-confidence interior chroma holes (gaps between limbs)
      const bg = new Uint8Array(N);
      const q = new Int32Array(N);
      let head = 0, tail = 0;
      const push = idx => { if (!bg[idx]) { bg[idx] = 1; q[tail++] = idx; } };

      for (let x = 0; x < sw; x++) {
        if (score[x] > 20) push(x);
        const bi = (sh - 1) * sw + x;
        if (score[bi] > 20) push(bi);
      }
      for (let y = 0; y < sh; y++) {
        const li = y * sw, ri = y * sw + sw - 1;
        if (score[li] > 20) push(li);
        if (score[ri] > 20) push(ri);
      }
      const interiorSeedThresh = job.interiorSeedThresh ?? 110;
      for (let i = 0; i < N; i++) {
        if (score[i] > interiorSeedThresh) push(i);
      }

      const floodThresh = job.floodThresh ?? 26;
      while (head < tail) {
        const idx = q[head++];
        const x = idx % sw, y = (idx / sw) | 0;
        if (x > 0 && !bg[idx - 1] && score[idx - 1] > floodThresh) push(idx - 1);
        if (x + 1 < sw && !bg[idx + 1] && score[idx + 1] > floodThresh) push(idx + 1);
        if (y > 0 && !bg[idx - sw] && score[idx - sw] > floodThresh) push(idx - sw);
        if (y + 1 < sh && !bg[idx + sw] && score[idx + sw] > floodThresh) push(idx + sw);
      }

      // Stage 2: Edge distance map for soft matting & chroma despill
      const dist = new Uint8Array(N);
      dist.fill(9);
      for (let i = 0; i < N; i++) if (bg[i]) dist[i] = 0;
      for (let step = 1; step <= 3; step++) {
        for (let y = 1; y < sh - 1; y++) {
          for (let x = 1; x < sw - 1; x++) {
            const i = y * sw + x;
            if (dist[i] <= step) continue;
            if (dist[i - 1] === step - 1 || dist[i + 1] === step - 1 || dist[i - sw] === step - 1 || dist[i + sw] === step - 1) {
              dist[i] = step;
            }
          }
        }
      }

      let minX = sw, minY = sh, maxX = -1, maxY = -1;
      for (let i = 0; i < N; i++) {
        const p = i * 4;
        if (bg[i]) { d[p + 3] = 0; continue; }
        let r = d[p], g = d[p + 1], b = d[p + 2];
        const sc = score[i];

        let a = 255;
        if (dist[i] === 1) {
          a = sc > 12 ? Math.max(0, Math.min(255, Math.round(255 * (1 - (sc - 10) / 24)))) : 220;
        } else if (dist[i] === 2 && sc > 18) {
          a = Math.max(0, Math.min(255, Math.round(255 * (1 - (sc - 16) / 28))));
        }

        if (keyType === 'green') {
          const cap = Math.max(r, b);
          if (g > cap && (dist[i] <= 3 || sc > 22)) {
            const strength = dist[i] <= 2 ? 1.0 : 0.85;
            const excess = g - cap;
            g = Math.round(g - excess * strength);
            r = Math.min(255, Math.round(r + excess * 0.10 * strength));
          }
        } else {
          const avg = Math.min(r, b);
          if (dist[i] <= 3 && avg > g + 8) {
            const excess = avg - g;
            r = Math.max(g, Math.round(r - excess * 0.85));
            b = Math.max(g, Math.round(b - excess * 0.85));
          }
        }

        d[p] = r; d[p + 1] = g; d[p + 2] = b; d[p + 3] = a;
        if (a > 24) {
          const x = i % sw, y = (i / sw) | 0;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
      ctx.putImageData(id, 0, 0);

      // Stage 3: Tight auto-crop with 8px transparent padding
      const pad = 8;
      const cx0 = Math.max(0, minX - pad);
      const cy0 = Math.max(0, minY - pad);
      const cw = Math.min(sw - cx0, (maxX - minX + 1) + pad * 2);
      const ch = Math.min(sh - cy0, (maxY - minY + 1) + pad * 2);

      const out = document.createElement('canvas');
      out.width = Math.max(1, cw);
      out.height = Math.max(1, ch);
      out.getContext('2d').drawImage(cv, cx0, cy0, cw, ch, 0, 0, cw, ch);
      return { name, w: out.width, h: out.height, url: out.toDataURL('image/png') };
    }

    const extracted = [];
    for (const job of jobs) {
      const img = await loadImg(`${base}/${job.src}`);
      const cols = job.cols || 1, rows = job.rows || 1;
      const xBreaks = cols === 2 && job.colSplit
        ? [0, Math.round(img.width * job.colSplit), img.width]
        : Array.from({ length: cols + 1 }, (_, i) => Math.round(i * img.width / cols));
      const yBreaks = rows === 2 && job.rowSplit
        ? [0, Math.round(img.height * job.rowSplit), img.height]
        : Array.from({ length: rows + 1 }, (_, i) => Math.round(i * img.height / rows));
      let idx = 0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const name = job.names?.[idx++];
          if (!name) continue;
          extracted.push(keyAndCrop(img, xBreaks[c], yBreaks[r], xBreaks[c + 1] - xBreaks[c], yBreaks[r + 1] - yBreaks[r], job, name));
        }
      }
    }

    const cols = Math.min(5, Math.max(1, extracted.length));
    const rows = Math.ceil(extracted.length / cols);
    const cell = 320;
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
      sc.strokeStyle = 'rgba(255,245,235,0.25)';
      sc.strokeRect(gx + 2, gy + 2, cell - 4, cell - 4);
      const pad = 24;
      const scale = Math.min((cell - pad * 2) / im.width, (cell - pad * 2 - 26) / im.height);
      const dw = im.width * scale, dh = im.height * scale;
      sc.drawImage(im, gx + (cell - dw) / 2, gy + 28 + (cell - 32 - dh) / 2, dw, dh);
      sc.fillStyle = 'rgba(42,24,36,0.72)';
      sc.fillRect(gx + 6, gy + 6, cell - 12, 24);
      sc.fillStyle = '#FFF6EC';
      sc.font = 'bold 14px sans-serif';
      sc.fillText(`${sp.name} (${sp.w}x${sp.h})`, gx + 12, gy + 23);
    }

    return { extracted, sheetUrl: sheet.toDataURL('image/jpeg', 0.92) };
  }, JOBS, baseUrl, PREVIEW_BG);

  for (const sp of results.extracted) {
    const buf = Buffer.from(sp.url.slice(sp.url.indexOf(',') + 1), 'base64');
    writeFileSync(join(OUT_DIR, `${sp.name}.png`), buf);
    console.log(`Saved ${sp.name}.png (${sp.w}x${sp.h}, ${(buf.length / 1024).toFixed(1)} KB)`);
  }
  if (CHECK_PATH) {
    writeFileSync(CHECK_PATH, Buffer.from(results.sheetUrl.slice(results.sheetUrl.indexOf(',') + 1), 'base64'));
    console.log(`Saved verification sheet → ${CHECK_PATH}`);
  }
} finally {
  await browser.close();
  server.close();
}
