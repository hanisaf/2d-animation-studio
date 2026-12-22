import {access,copyFile,mkdtemp} from 'node:fs/promises'
import puppeteer from 'puppeteer-core'
import assert from 'node:assert/strict'
import {round,step} from '../games/balloon/model.js'
const s=round()
for(let i=0;i<3600;i++)step(s,1/60,s.x)
assert(s.score>15&&s.lives===3)
const browser=await puppeteer.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']})
try{
const p=await browser.newPage()
p.on('pageerror',console.error)
await p.setViewport({width:1150,height:820,hasTouch:true})
const tmp=await mkdtemp('/tmp/balloon-')
for(const file of ['index.html','style.css','runtime.js'])await copyFile(new URL('../games/balloon/'+file,import.meta.url),tmp+'/'+file)
await p.setOfflineMode(true)
await p.goto('file://'+tmp+'/index.html')
await p.screenshot({path:'/tmp/menu.png'})
await p.tap('#camera')
await new Promise(r=>setTimeout(r,800))
console.log(await p.$eval('#hint',e=>e.textContent))
await p.screenshot({path:'/tmp/play.png'})
assert.match(await p.$eval('#hint',e=>e.textContent),/Wave/)
await p.tap('#pause')
await p.tap('#pause')
await p.tap('#quit')
for(const [width,height] of [[320,568],[640,320],[768,1024]]){
 await p.setViewport({width,height,hasTouch:true})
 await p.tap('#players button:last-child')
 await p.tap('#manual')
 await p.keyboard.down('ArrowLeft')
 await new Promise(r=>setTimeout(r,250))
 await p.keyboard.up('ArrowLeft')
 await p.tap('#right')
 await p.screenshot({path:'/tmp/p'+width+'.png'})
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.querySelector('footer').getBoundingClientRect().bottom<=innerHeight+1))
 await p.tap('#quit')
}
for(const [width,height] of [[1200,820],[320,640]]){
 await p.setViewport({width,height})
 await p.goto(new URL('../games/index.html',import.meta.url).href)
 await p.screenshot({path:'/tmp/a'+width+'.png',fullPage:true})
 for(const url of await p.$$eval('.games a',a=>a.map(e=>e.href)))await access(new URL('index.html',url))
}
}finally{await browser.close()}
