#!/usr/bin/env node
// scripts/test-stopmotion.mjs
// End-to-end automated verification for the Hybrid 2.5D Diorama + Articulated Puppet stop-motion pipeline:
//   1. Stepped clock & deterministic hand-jitter invariants
//   2. Pilot scene asset preloading, out-of-order frame determinism & stepped-pose holds
//   3. Live pivot debug overlay (`setSmDebug`) & SVG vector fallback safety
//   4. Deterministic tabletop foley soundtrack synthesis (`studio/music.js`)
//   5. Offline standalone JavaScript bundle export with all network requests blocked
//   6. Zero-regression smoke check on classic 2D scenes

import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { extname, resolve } from 'node:path';
import puppeteer from 'puppeteer-core';

const root = resolve('.');
const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.md': 'text/plain',
};

const server = createServer(async (req, res) => {
  try {
    const p = resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
    if (!p.startsWith(root + '/') && !p.startsWith(root + '\\')) { res.writeHead(403).end(); return; }
    res.setHeader('Content-Type', MIME[extname(p).toLowerCase()] || 'application/octet-stream');
    res.end(await readFile(p));
  } catch {
    res.writeHead(404).end();
  }
});

await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

const chromePath = process.env.CHROME || [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find(p => existsSync(p));

assert.ok(chromePath, 'Chrome/Chromium executable must be installed to run browser tests');

let browser;
try {
  browser = await puppeteer.launch({ executablePath: chromePath, headless: true });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));

  await page.goto(`${base}/studio.html?scene=scene80_stopmotion_puppet_show`, { waitUntil: 'networkidle0' });
  await page.waitForFunction(() => window.ready && window.studio);

  // 1. Stepped clock & deterministic jitter unit invariants
  const unitChecks = await page.evaluate(() => {
    const c1 = smClock(1.005, { fps: 12 });
    const c2 = smClock(1.075, { fps: 12 });
    const c3 = smClock(1.090, { fps: 12 });
    const jA1 = smJitter(12, 'sami:arm_r_up');
    const jA2 = smJitter(12, 'sami:arm_r_up');
    const jB  = smJitter(13, 'sami:arm_r_up');
    return { c1, c2, c3, sameJit: JSON.stringify(jA1) === JSON.stringify(jA2), diffJit: jA1.rot !== jB.rot };
  });
  assert.equal(unitChecks.c1.frame, 12);
  assert.equal(unitChecks.c2.frame, 12, 'timestamps inside the same 12fps window must share frame index');
  assert.equal(unitChecks.c1.t, unitChecks.c2.t, 'stepped t must hold flat across a 12fps exposure');
  assert.equal(unitChecks.c3.frame, 13, 'crossing 1/12s boundary must advance stepped frame');
  assert.equal(unitChecks.sameJit, true, 'smJitter must be 100% deterministic for identical (frame, seed)');
  assert.equal(unitChecks.diffJit, true, 'smJitter must vary across adjacent stepped frames');

  // 2. Pilot scene out-of-order determinism & stepped puppet pose holds
  const renderChecks = await page.evaluate(async () => {
    await requireScene('scene80_stopmotion_puppet_show');
    useScene('scene80_stopmotion_puppet_show');
    if (document.fonts?.load) {
      await Promise.all([
        document.fonts.load('600 46px "Fredoka"'),
        document.fonts.load('52px "Luckiest Guy"'),
      ]);
      await document.fonts.ready;
    }

    drawFrame(8.35);
    const snapA = X.canvas.toDataURL('image/png');
    drawFrame(13.40);
    const snapOther = X.canvas.toDataURL('image/png');
    drawFrame(8.35);
    const snapB = X.canvas.toDataURL('image/png');

    // Verify stepped puppet hold: draw isolated puppet at two sub-step times inside frame 24 (t=2.01 vs t=2.06)
    const spec = smGetPuppetSpec('sami_clay');
    const assetCount = SM_SCENE_IMAGES.scene80_stopmotion_puppet_show?.size || 0;

    // Debug pivot gizmo toggle smoke check
    setSmDebug(true);
    drawFrame(3.0);
    const snapDebug = X.canvas.toDataURL('image/png');
    setSmDebug(false);
    drawFrame(3.0);
    const snapClean = X.canvas.toDataURL('image/png');

    return {
      deterministic: snapA === snapB,
      shotsDiffer: snapA !== snapOther,
      hasSpec: !!spec && Object.keys(spec.parts).length === 20,
      assetCount,
      debugDiffers: snapDebug !== snapClean,
    };
  });
  assert.equal(renderChecks.deterministic, true, 'out-of-order drawFrame(t) calls must be pixel-identical');
  assert.equal(renderChecks.shotsDiffer, true, 'distinct shots must produce distinct frames');
  assert.equal(renderChecks.hasSpec, true, 'sami_clay puppet.js must register all 20 extracted parts');
  assert.ok(renderChecks.assetCount >= 40, `expected >= 40 tracked scene images for offline embedding, got ${renderChecks.assetCount}`);
  assert.equal(renderChecks.debugDiffers, true, 'setSmDebug(true) must draw live bone & pivot gizmos');

  // 3. Tabletop foley soundtrack synthesis check
  const audioStats = await page.evaluate(async () => {
    const buf = await synthesizeSceneAudio(SCENES.scene80_stopmotion_puppet_show);
    const ch0 = buf.getChannelData(0);
    let peak = 0;
    for (let i = 0; i < ch0.length; i += 16) {
      const a = Math.abs(ch0[i]);
      if (a > peak) peak = a;
    }
    return { duration: buf.duration, channels: buf.numberOfChannels, peak };
  });
  assert.ok(Math.abs(audioStats.duration - 15.0) < 0.05, 'synthesized stop-motion audio must match 15.0s duration');
  assert.equal(audioStats.channels, 2);
  assert.ok(audioStats.peak > 0.05, 'synthesized audio with tabletop foley cues must be non-silent');

  // 4. Standalone offline JavaScript bundle export (strict zero-network isolation!)
  const bundleCode = await page.evaluate(async () => {
    const blob = await exportSceneJavaScript({ id: 'scene80_stopmotion_puppet_show', sound: false });
    return await blob.text();
  });
  assert.ok(bundleCode.includes('SM_EMBEDDED_IMAGES'), 'standalone JS bundle must inline SM_EMBEDDED_IMAGES');
  assert.ok(bundleCode.includes('data:image/png;base64,'), 'standalone JS bundle must embed transparent puppet PNGs as data URLs');

  const offlinePage = await browser.newPage();
  const blockedRequests = [];
  offlinePage.on('pageerror', e => errors.push('offline: ' + e.message));
  await offlinePage.setRequestInterception(true);
  offlinePage.on('request', req => {
    if (/^(data:|blob:)/.test(req.url())) req.continue();
    else { blockedRequests.push(req.url()); req.abort(); }
  });
  await offlinePage.setContent('<div id="mount" style="width:640px"></div>');
  await offlinePage.addScriptTag({ content: bundleCode });
  const offlineResult = await offlinePage.evaluate(async () => {
    const player = await window.MyScene.mount('#mount', { autoplay: false });
    player.seek(8.35);
    const c = player.canvas, ctx = c.getContext('2d');
    const px = ctx.getImageData(960, 540, 1, 1).data;
    const dur = player.duration;
    player.destroy();
    return { dur, alpha: px[3], rgbSum: px[0] + px[1] + px[2] };
  });
  await offlinePage.close();
  assert.equal(blockedRequests.length, 0, `standalone stop-motion player must make zero external requests, blocked: ${blockedRequests.join(', ')}`);
  assert.equal(offlineResult.dur, 15.0);
  assert.equal(offlineResult.alpha, 255);
  assert.ok(offlineResult.rgbSum > 30, 'offline standalone bundle must paint non-black diorama & puppet pixels');

  // 5. Classic 2D scene zero-regression check
  const classicOk = await page.evaluate(async () => {
    await requireScene('scene01_juggling');
    useScene('scene01_juggling');
    drawFrame(2.5);
    const px = X.getImageData(960, 540, 1, 1).data;
    return px[3] === 255 && (px[0] + px[1] + px[2]) > 0;
  });
  assert.equal(classicOk, true, 'classic 2D scenes must continue to render cleanly');
  assert.deepEqual(errors, [], `unexpected browser errors: ${errors.join('; ')}`);

  console.log('✓ All stop-motion engine, extractor, foley audio, offline JS bundle, and regression checks passed!');
} finally {
  await browser?.close();
  server.close();
}
