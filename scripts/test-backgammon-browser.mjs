import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import {copyFile,mkdtemp,access} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const dir=await mkdtemp(join(tmpdir(),'gammon-'));
for(const f of ['index.html','runtime.js','style.css']) await copyFile('games/backgammon/'+f,join(dir,f));
const browser=await puppeteer.launch({executablePath:process.env.CHROME});
try{
 const page=await browser.newPage();
 const errors=[];
 page.on('pageerror',e=>{console.error(e);errors.push(e.message)});
 await page.setOfflineMode(true);
 await page.evaluateOnNewDocument(()=>{
   window.rollPeaks=[];
   const start=AudioBufferSourceNode.prototype.start;
   AudioBufferSourceNode.prototype.start=function(...args){
     const samples=this.buffer.getChannelData(0);
     window.rollPeaks.push(samples.reduce((peak,v)=>Math.max(peak,Math.abs(v)),0));
     return start.apply(this,args);
   };
 });
 for(const file of ['games/index.html',join(dir,'index.html')]){
  await page.goto(pathToFileURL(file).href);
  if(file.startsWith('games')) for(const href of await page.$$eval('.games a',a=>a.map(x=>x.getAttribute('href')))) await access(join('games',href,'index.html'));
  for(const [width,height] of [[1200,800],[390,844],[320,568],[640,360],[768,1024]]){
   await page.setViewport({width,height,hasTouch:true});
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   if(process.env.SHOTS) await page.screenshot({path:join(process.env.SHOTS,(file.startsWith('games')?'arc':'bg')+width+'.png')});
  }
 }
 assert.match(await page.$eval("#players",e=>e.textContent),/Dr\. Sami/);
 assert.equal(await page.$eval("#mode",e=>e.value),"sami");
 for(const [id,name] of [['safadi','Prof. Safadi'],['sarah','Sarah']]){
   await page.tap('.opponents');
   await page.select('#mode',id);
   await page.select('#level',id==='safadi'?'easy':'regular');
   if(process.env.SHOTS) await page.screenshot({path:join(process.env.SHOTS,id+'-setup.png')});
   await page.tap('[value=start]');
   await page.waitForFunction(n=>document.querySelector('#players').textContent.includes(n),{},name);
   await page.evaluate(()=>{let n=0;Math.random=()=>++n%2?.01:.95});
   await page.tap('#actions .primary');
   await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Your turn'),{timeout:6000});
   await page.reload();
 }
 await page.tap('#new');
 await page.select('#mode','local');
 await page.select('#target','5');
 await page.tap('[value=start]');
 await page.waitForFunction(()=>document.querySelector('#match').textContent.startsWith('To 5'));
 await page.tap('#actions button');
 assert(await page.evaluate(()=>rollPeaks.length===1 && rollPeaks[0]>.1 && rollPeaks[0]<1));
 await page.tap('#sound');
 await page.tap('.playable');
 assert(await page.$eval('.dest',e=>Number(e.dataset.die)>0));
 await page.tap('.dest');
 await page.tap('#actions button:last-child');
 assert.equal(await page.$$('.used').then(a=>a.length),0);
 await page.tap('#actions button');
 await page.tap('.dest');
 await page.tap('.playable');
 for(const width of [320,390,1200,640,768]){
   await page.setViewport({width,height:width===640?360:width===768?1024:800,hasTouch:true});
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth &&
     document.querySelector('#actions').getBoundingClientRect().bottom<=innerHeight &&
     document.querySelector('#actions select').offsetHeight>=44));
   if(process.env.SHOTS) await page.screenshot({path:join(process.env.SHOTS,'move'+width+'.png')});
 }
 await page.tap('.dest');
 await page.tap('#actions .primary');
 await page.tap('#actions button:last-child');
 await page.tap('#actions .primary');
 assert.match(await page.$eval('#match',e=>e.textContent),/×2/);
 await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
 await page.focus('#actions button');
 await page.keyboard.press('Enter');
 await page.waitForSelector('.playable');
 assert.equal(await page.evaluate(()=>rollPeaks.length),1);
 await page.tap('#sound');
 const step=await page.$eval('#actions select',e=>e.options[1].value);
 await page.select('#actions select',step);
 assert.equal((await page.$$('.used')).length,1);
 assert.equal(await page.evaluate(()=>document.getAnimations().length),0);
 await page.click('#rules');
 await page.keyboard.press('Escape');
 await page.waitForSelector('#help:not([open])');
 // Force Wine to win the opening roll and verify the automatic handoff.
 await page.reload();
 await page.evaluate(()=>{let n=0;Math.random=()=>++n%2?0.01:0.95});
 await page.click('#actions button');
 await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Your turn'),{timeout:6000});
 assert.match(await page.$eval('#actions',e=>e.textContent),/Roll dice/);
 await page.click('#actions button');
 for(let i=0;i<2;i++){
   const value=await page.$eval('#actions select',e=>e.options[1].value);
   await page.select('#actions select',value);
 }
 await page.click('#actions .primary');
 await page.waitForFunction(()=>rollPeaks.length===3,{timeout:4000});
 // Play a local game through to the last checker without waiting for CPU timers.
 await page.reload();
 await page.click('#new');
 await page.select('#mode','local');
 await page.select('#target','3');
 await page.click('[value=start]');
 await page.waitForFunction(()=>document.querySelector('#match').textContent.startsWith('To 3'));
 await page.evaluate(()=>{
   let seed=91;
   Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
   const actions=document.querySelector('#actions');
   actions.querySelector('.primary').click();
   for(let i=0;i<1200&&!document.querySelector('#finishBanner').open;i++){
     const picker=actions.querySelector('select');
     if(picker){
       picker.selectedIndex=1;
       picker.dispatchEvent(new Event('change'));
     }else actions.querySelector('.primary').click();
   }
 });
 assert(await page.$eval('#finishBanner',d=>d.open));
 assert.match(await page.$eval('#winner',e=>e.textContent),/wins!/);
 for(const [width,height] of [[1200,800],[320,568],[640,360]]){
   await page.setViewport({width,height,hasTouch:true});
   assert(await page.$eval('#finishBanner',d=>d.scrollHeight<=d.clientHeight && d.scrollWidth<=d.clientWidth));
   if(process.env.SHOTS) await page.screenshot({path:join(process.env.SHOTS,'result'+width+'.png')});
 }
 await page.tap('#continueGame');
 await page.waitForFunction(()=>document.querySelector('#actions').textContent.includes('Roll to start'));
 assert.deepEqual(errors,[]);
 console.log('Offline browser checks passed');
}finally{await browser.close()}
