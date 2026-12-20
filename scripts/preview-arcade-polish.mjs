// Optional offline layout checks. Set SHOTS to an existing directory to save screenshots.
import puppeteer from 'puppeteer-core';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const targets = {
  chess: '#board',
  'family-fighter': '#start',
  'master-match': '#start-match',
  'robo-invaders': '#confirm-hero',
  'world-champion': '#start',
};
const browser = await puppeteer.launch({executablePath: process.env.CHROME});
try {
  const page = await browser.newPage();
  await page.setOfflineMode(true);
  for (const [game, selector] of Object.entries(targets)) {
    for (const [width, height] of [[1200,800],[360,740],[640,360],[320,568],[768,1024]]) {
      await page.setViewport({width,height,hasTouch:width<900});
      await page.goto(new URL('../games/'+game+'/index.html',import.meta.url).href);
      assert(await page.evaluate(() => Array.from(document.querySelectorAll("#hero-preview,#player-preview,#rival-preview,#portrait-sami,#portrait-housam")).every(img => img.complete && img.naturalWidth > 0)), game + " portrait failed");
      const stats = await page.$eval(selector, element => {
        const rect = element.getBoundingClientRect();
        return {width:document.documentElement.scrollWidth,bottom:Math.ceil(rect.bottom),height:rect.height};
      });
      console.log(game,width,stats);
      assert(stats.width<=width && stats.height>=44);
      if (process.env.SHOTS) await page.screenshot({path:join(process.env.SHOTS,game+width+'.png')});
    }
  }
} finally {
  await browser.close();
}
