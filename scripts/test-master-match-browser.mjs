import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { copyFile, mkdtemp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const CHROME = process.env.CHROME || [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].find(p => existsSync(p));

assert.ok(CHROME, 'Chrome executable not found; pass CHROME=/path/to/chrome');

const portableDir = await mkdtemp(join(tmpdir(), 'master-match-'));
const probe = createServer();
await new Promise(r => probe.listen(0, '127.0.0.1', r));
const port = probe.address().port;
await new Promise(r => probe.close(r));
const server = spawn(process.execPath, ['serve.mjs', String(port)], { stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((resolve, reject) => {
  server.stdout.once('data', resolve);
  server.once('error', reject);
});

let browser;
try {
  browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));

  // 1. Verify Arcade directory card links to Master Match and every arcade card resolves
  await page.setViewport({ width: 1280, height: 960 });
  await page.goto(`http://127.0.0.1:${port}/games/index.html`, { waitUntil: 'networkidle0' });
  const links = await page.$$eval('.games a', els => els.map(e => e.getAttribute('href')));
  assert.ok(links.includes('master-match/'), 'games/index.html must link to master-match/');
  for (const href of links) {
    assert.ok(existsSync(join('games', href, 'index.html')), `Missing entry page for ${href}`);
  }
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle0' }),
    page.click('.games a[href="master-match/"]'),
  ]);
  assert.deepEqual(errors, []);

  // 2. Portable offline check: copy ONLY index.html, style.css, runtime.js outside repo, block all network
  const portableHtml = join(portableDir, 'index.html');
  for (const file of ['index.html', 'style.css', 'runtime.js']) {
    await copyFile(join('games/master-match', file), join(portableDir, file));
  }

  const networkRequests = [];
  await page.setRequestInterception(true);
  page.on('request', req => {
    if (/^https?:/.test(req.url())) {
      networkRequests.push(req.url());
      req.abort();
    } else {
      req.continue();
    }
  });

  await page.goto(pathToFileURL(portableHtml).href, { waitUntil: 'load' });
  assert.deepEqual(errors, []);
  assert.deepEqual(networkRequests, []);

  // Verify default setup: VS Rival, Duplicates Off
  const initState = await page.evaluate(() => window.__masterMatch.getState());
  assert.equal(initState.state, 'selecting');
  assert.equal(initState.mode, 'versus');
  assert.equal(initState.allowDuplicates, false);

  // Screenshot setup screen
  await page.screenshot({ path: '/tmp/master-match-setup-desktop.png', fullPage: false });

  await page.click('#open-practice');
  assert.equal(await page.$eval('#practice-code-row', el => el.hidden), true);
  await page.keyboard.press('Enter');
  assert.equal(await page.$eval('#practice-score', el => el.textContent), '1 blue · 1 white');
  assert.deepEqual(await page.$$eval('#practice-guess [data-clue]', pegs => pegs.map(peg => peg.dataset.clue)), ['blue', 'white']);
  await page.screenshot({ path: '/tmp/master-match-practice-desktop.png', fullPage: false });
  await page.keyboard.press('Escape');
  assert.equal(await page.$eval('#practice', el => el.open), false);
  assert.deepEqual(await page.evaluate(() => window.__masterMatch.getState()), initState);

  // Select Alma as hero, Robo-Safadi as rival, start match -> enters pickSecret!
  await page.click('#player-grid [data-hero="alma"]');
  await page.click('#choose-rival');
  await page.click('#rival-grid [data-rival="robo_safadi"]');
  await page.click('#start-match');

  // Verify pickSecret state and canvas backing resolution
  await page.waitForFunction(() => window.__masterMatch.getState().state === 'pickSecret');
  await page.waitForFunction(() => document.querySelector('#game').getContext('2d').getImageData(100, 100, 1, 1).data[3] === 255);
  const canvasInfo = await page.$eval('#game', c => ({
    width: c.width,
    height: c.height,
    pixelAlpha: c.getContext('2d').getImageData(100, 100, 1, 1).data[3],
  }));
  assert.deepEqual([canvasInfo.width, canvasInfo.height], [1920, 1080]);
  assert.equal(canvasInfo.pixelAlpha, 255);

  // Pick 4 unique colors for Robo-Safadi: 5, 4, 2, 1 (with duplicate check while unique secrets are on)
  await page.keyboard.press('Digit5');
  await page.keyboard.press('Digit5'); // duplicate blocked in unique secret picker
  let s = await page.evaluate(() => window.__masterMatch.getState());
  assert.deepEqual(s.rivalSecretDraft, [4, null, null, null]);
  await page.keyboard.press('Digit4');
  await page.keyboard.press('Digit2');
  await page.screenshot({ path: '/tmp/master-match-pick-secret-desktop.png', fullPage: false });
  await page.keyboard.press('Digit1');
  await page.keyboard.press('Enter'); // Lock Code!

  await page.waitForFunction(() => window.__masterMatch.getState().state === 'playing');
  s = await page.evaluate(() => window.__masterMatch.getState());
  assert.deepEqual(s.rivalSecret, [4, 3, 1, 0], 'AI rival must use the exact secret code chosen by the player');

  // Test keyboard guessing: duplicate colors MUST be allowed even when allowDuplicates=false!
  await page.keyboard.press('Digit1');
  await page.keyboard.press('Digit1');
  s = await page.evaluate(() => window.__masterMatch.getState());
  assert.deepEqual(s.draft, [0, 0, null, null], 'Duplicate choices must be allowed while guessing');

  await page.keyboard.press('Digit2');
  await page.keyboard.press('Digit3');
  s = await page.evaluate(() => window.__masterMatch.getState());
  assert.deepEqual(s.draft, [0, 0, 1, 2]);

  const field = await (await page.$('#game')).boundingBox();
  // Second peg in the bottom row of the desktop versus board.
  await page.mouse.click(field.x + field.width * 253 / 960, field.y + field.height * 496 / 540);
  assert.match(await page.$eval('#state-label', el => el.textContent), /^SLOT 2 SELECTED/);
  assert.deepEqual(await page.evaluate(() => window.__masterMatch.getState().draft), [0, 0, 1, 2]);
  await page.keyboard.press('Digit5');
  assert.deepEqual(await page.evaluate(() => window.__masterMatch.getState().draft), [0, 4, 1, 2]);

  // Submit via Enter and wait for rival to finish turn 1
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => {
    const st = window.__masterMatch.getState();
    return st.playerRows === 1 && st.rivalRows === 1;
  }, { timeout: 5000 });
  if ((await page.evaluate(() => window.__masterMatch.getState().state)) === 'playing') {
    assert.equal(await page.$eval('.peg-btn[data-color="0"]', el => el.disabled), false, 'Peg dock must re-enable after rival turn');
    assert.equal(await page.$eval('#state-label', el => el.textContent), 'SLOT 1 SELECTED · CHOOSE A COLOR');
    await page.waitForFunction(() => /PATTERN DETECTED|THREE POSITIONS CONFIRMED/.test(document.querySelector('#announcement').textContent));
  }

  // Screenshot active versus duel after row 1
  await page.screenshot({ path: '/tmp/master-match-versus-desktop.png', fullPage: false });

  // Test pause & resume with P
  if ((await page.evaluate(() => window.__masterMatch.getState().state)) === 'playing') {
    await page.keyboard.press('KeyP');
    assert.equal((await page.evaluate(() => window.__masterMatch.getState().state)), 'paused');
    assert.equal(await page.$eval('#overlay', el => el.hidden), false);
    await page.keyboard.press('KeyP');
    assert.equal((await page.evaluate(() => window.__masterMatch.getState().state)), 'playing');
  }

  // Test winning by entering the exact player secret via touch dock buttons
  await page.click('#restart');
  await page.waitForFunction(() => window.__masterMatch.getState().state === 'pickSecret');
  await page.click('#btn-random');
  await page.click('#btn-submit');
  await page.waitForFunction(() => window.__masterMatch.getState().state === 'playing' && window.__masterMatch.getState().playerRows === 0);
  const secret = await page.evaluate(() => window.__masterMatch.getState().playerSecret);
  for (const c of secret) {
    await page.click(`.peg-btn[data-color="${c}"]`);
  }
  await page.click('#btn-submit');
  await page.waitForFunction(() => {
    const st = window.__masterMatch.getState();
    return st.state === 'won' || st.state === 'draw';
  }, { timeout: 5000 });
  assert.equal(await page.$eval('#overlay', el => el.hidden), false);
  await page.screenshot({ path: '/tmp/master-match-win-desktop.png', fullPage: false });

  // Test Solo mode + Duplicates On
  await page.click('#overlay-secondary');
  await page.click('[data-mode="solo"]');
  await page.click('#toggle-dupes');
  await page.click('#start-match');
  const soloState = await page.evaluate(() => window.__masterMatch.getState());
  assert.equal(soloState.mode, 'solo');
  assert.equal(soloState.allowDuplicates, true);
  // Place duplicate color 0 twice via dock
  await page.click('.peg-btn[data-color="0"]');
  await page.click('.peg-btn[data-color="0"]');
  assert.deepEqual((await page.evaluate(() => window.__masterMatch.getState().draft)).slice(0, 2), [0, 0]);
  await page.screenshot({ path: '/tmp/master-match-solo-desktop.png', fullPage: false });

  // 3. Responsive & touch geometry checks across portrait & landscape phones + tablet
  const viewports = [
    { name: 'portrait-320', width: 320, height: 568, isMobile: true, hasTouch: true },
    { name: 'portrait-390', width: 390, height: 844, isMobile: true, hasTouch: true },
    { name: 'landscape-667', width: 667, height: 375, isMobile: true, hasTouch: true },
    { name: 'tablet-1024', width: 1024, height: 768, isMobile: true, hasTouch: true },
  ];

  for (const vp of viewports) {
    await page.setViewport({ width: vp.width, height: vp.height, isMobile: vp.isMobile, hasTouch: vp.hasTouch });
    await page.goto(pathToFileURL(portableHtml).href, { waitUntil: 'load' });
    if (vp.name === 'portrait-320') {
      await page.tap('#open-practice');
      await page.tap('#check-practice');
      assert.equal(await page.$eval('#practice-score', el => el.textContent), '1 blue · 1 white');
      await page.screenshot({ path: '/tmp/master-match-practice-portrait-320.png', fullPage: false });
      await page.tap('#close-practice');
    }
    await page.tap('#start-match');
    await page.waitForFunction(() => window.__masterMatch.getState().state === 'pickSecret');
    await page.evaluate(() => window.scrollTo(0, 0));

    // Check pickSecret layout geometry on phone too, then randomize + lock code to enter playing
    if (vp.name === 'portrait-320') {
      await page.tap('.peg-btn[data-color="0"]');
      await page.tap('.peg-btn[data-color="3"]');
      await page.screenshot({ path: '/tmp/master-match-pick-secret-portrait-320.png', fullPage: false });
    }
    await page.tap('#btn-random');
    await page.tap('#btn-submit');
    await page.waitForFunction(() => window.__masterMatch.getState().state === 'playing');
    await page.evaluate(() => window.scrollTo(0, 0));

    // Place 2 pegs (including a duplicate!) by touch so board shows active pegs in screenshot
    await page.tap('.peg-btn[data-color="0"]');
    await page.tap('.peg-btn[data-color="0"]');
    if (vp.name === 'portrait-320') {
      const board = await (await page.$('#game')).boundingBox();
      await page.touchscreen.tap(board.x + board.width * 159 / 540, board.y + board.height * 484 / 520);
      assert.match(await page.$eval('#state-label', el => el.textContent), /^SLOT 2 SELECTED/);
      assert.deepEqual((await page.evaluate(() => window.__masterMatch.getState().draft)).slice(0, 2), [0, 0]);
      await page.tap('.peg-btn[data-color="3"]');
      assert.deepEqual((await page.evaluate(() => window.__masterMatch.getState().draft)).slice(0, 2), [0, 3]);
    }

    await page.waitForFunction(() => [...document.querySelectorAll('.peg-btn')].every(el => getComputedStyle(el).transform === 'none'));
    const geo = await page.evaluate(() => {
      const rect = el => {
        const r = el.getBoundingClientRect();
        return { id: el.id || el.className, x: r.x, y: r.y, width: r.width, height: r.height, right: r.right, bottom: r.bottom };
      };
      const visible = el => {
        const s = getComputedStyle(el);
        return !el.hidden && s.display !== 'none' && s.visibility !== 'hidden' && el.getBoundingClientRect().width > 0;
      };
      const controls = [...document.querySelectorAll('.touch-dock button, .console button')].filter(visible).map(rect);
      return {
        overflow: document.documentElement.scrollWidth > window.innerWidth,
        scrollW: document.documentElement.scrollWidth,
        innerW: window.innerWidth,
        innerH: window.innerHeight,
        field: rect(document.querySelector('canvas')),
        controls,
      };
    });

    assert.equal(geo.overflow, false, `Horizontal overflow at ${vp.name}: scrollW=${geo.scrollW} > innerW=${geo.innerW}`);
    for (const c of geo.controls) {
      assert.ok(c.width >= 44 && c.height >= 44, `Undersized touch target at ${vp.name}: ${JSON.stringify(c)}`);
      if (vp.width < 900) {
        assert.ok(
          c.x >= -1 && c.y >= -1 && c.right <= geo.innerW + 1 && c.bottom <= geo.innerH + 1,
          `Control outside viewport at ${vp.name}: ${JSON.stringify(c)} (vw=${geo.innerW}, vh=${geo.innerH})`
        );
      }
    }
    if (vp.width < 900) {
      assert.ok(
        geo.field.y >= -1 && geo.field.bottom <= geo.innerH + 1,
        `Canvas clipped at ${vp.name}: ${JSON.stringify(geo.field)} (vh=${geo.innerH})`
      );
    }
    await page.screenshot({ path: `/tmp/master-match-${vp.name}.png`, fullPage: false });
  }

  assert.deepEqual(errors, []);
  console.log('All Master Match browser, offline, keyboard, touch & responsive checks passed!');
} finally {
  await browser?.close();
  server.kill();
  await rm(portableDir, { recursive: true, force: true });
}
