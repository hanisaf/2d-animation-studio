import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { copyFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const browser = await puppeteer.launch({ executablePath: process.env.CHROME });
const dir = await mkdtemp(join(tmpdir(), 'chess-'));
try {
  for (const file of ['index.html', 'style.css', 'runtime.js']) {
    await copyFile('games/chess/' + file, join(dir, file));
  }
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('dialog', dialog => dialog.accept());
  let workers = 0;
  page.on('workercreated', () => workers++);
  await page.setOfflineMode(true);
  await page.goto(pathToFileURL(join(dir, 'index.html')).href);
  assert.equal(await page.$eval('#difficulty', el => el.value), 'advanced');
  for (const [width, height] of [[1200,800],[768,1024],[320,568],[640,360]]) {
    await page.setViewport({width, height, hasTouch: true});
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth &&
      document.querySelector('#difficulty').offsetHeight >= 44));
    if (process.env.SHOTS) await page.screenshot({path: join(process.env.SHOTS, 'chess-' + width + '.png'), fullPage:true});
  }
  async function open() {
    await page.tap('[data-square="e2"]');
    await page.tap('[data-square="e4"]');
  }
  await page.select('#difficulty', 'expert');
  await open();
  await page.waitForFunction(() => document.querySelector('#status').textContent.includes('thinking'));
  await new Promise(resolve => setTimeout(resolve, 500));
  assert.equal(workers, 1);
  await page.click('#undo');
  assert.equal(await page.$$eval('#moves td', cells => cells.length), 0);
  await open();
  await page.select('#difficulty', 'intermediate');
  await page.waitForFunction(() => document.querySelectorAll('#moves td')[1]?.textContent);
  assert(workers >= 2);
  await page.click('#undo');
  await page.select('#mode', 'local');
  assert(await page.$eval('#strength', el => el.hidden));
  await open();
  assert.match(await page.$eval('#status', el => el.textContent), /Black to move/);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await rm(dir, {recursive:true, force:true});
}
