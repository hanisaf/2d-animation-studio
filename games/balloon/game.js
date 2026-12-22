import {round,step} from './model.js';
const $=id=>document.getElementById(id)
const field=$('field'), ctx=field.getContext('2d'), menu=$('menu'), footer=document.querySelector('footer')
const names=['Sami','Safadi','Housam','Jenna','Alma','Danny','Sarah']
let hero=0,state='menu',s=round(),target=480,previous,stream,request=0
function surface(w,h,paint){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  X=c.getContext('2d');T=0;boilSeed(0);JIT=0;OVERLAYS=[];CAM=null
  paint?.()
  X=ctx
  return c
}
const scenes=[false,true].map(interior=>surface(W,H,()=>{
  alAzmPalace.back(persp({x:0,y:165,z:-180,f:840,hy:585,dir:1}),0,{interior})
}))
const sprites=[sami,safadi,housam,jenna,alma,danny,sarah].map((rig,i)=>{
  const h=[30,30,32,27,24,29,35][i]
  const frames=[0,1].map(up=>surface(300,340,()=>rig(150,325,288/h,{
    handL:[-7,-h*(up?.78:.57)],handR:[7,-h*(up?.78:.57)],lookY:-1,eyes:up?'happy':'open',mouth:'smile'
  })))
  const b=document.createElement('button')
  b.append(frames[0],names[i])
  b.onclick=()=>{
    hero=i
    for(const item of $('players').children)item.setAttribute('aria-pressed',item===b)
  }
  $('players').append(b)
  if(!i)b.click()
  return frames
})
const video=document.createElement('video')
video.muted=true;video.playsInline=true
const sample=surface(80,60).getContext('2d',{willReadFrequently:true})
let sampled=0
function motion(now){
  if(video.readyState<2||now-sampled<50)return
  sampled=now
  sample.drawImage(video,0,0,80,60)
  const pixels=sample.getImageData(0,0,80,60).data
  if(previous){
    let sum=0,count=0
    for(let i=0;i<pixels.length;i+=4){
      if(Math.abs(pixels[i+1]-previous[i+1])>32){
        sum+=79-(i/4%80);count++
      }
    }
    if(count>13&&count<2800)target+=(Math.max(64,Math.min(896,(sum/count-10)*16))-target)*.55
  }
  previous=pixels
}
function stop(){
  request++
  stream?.getTracks().forEach(track=>track.stop())
  stream=null;video.srcObject=null;previous=null
}
$('camera').onclick=async()=>{
  const token=++request
  $('info').textContent='Allow camera access, then wave left and right.'
  try{
    const feed=await navigator.mediaDevices.getUserMedia({video:true,audio:false})
    if(token!==request)return feed.getTracks().forEach(track=>track.stop())
    stream=feed;video.srcObject=feed
    await video.play()
    if(token!==request)return
    feed.getVideoTracks()[0].onended=()=>{
      stop();$('hint').textContent='Camera disconnected · Drag or use arrows'
    }
    start()
  }catch{
    if(token!==request)return
    stop()
    $('info').textContent='Camera unavailable. Check permission on localhost or HTTPS, or play without camera.'
  }
}
const held=new Map()
function reset(){held.clear();target=s.player}
function start(){
  s=round();reset()
  menu.hidden=true;footer.hidden=false;$('quit').hidden=$('pause').hidden=false
  $('hint').textContent=stream?'Wave left or right to steer':'Drag or use ← →'
  resume()
}
$('manual').onclick=()=>{stop();start()}
function resume(){
  state='play';$('pause').textContent='Pause';field.focus({preventScroll:true})
}
function pause(){
  if(state!=='play')return
  reset();state='paused';$('pause').textContent='Resume';paint()
}
$('pause').onclick=()=>state==='paused'?resume():pause()
 $("quit").onclick=end
function end(){
  state='menu';stop();reset()
  menu.hidden=false;footer.hidden=true;$('quit').hidden=$('pause').hidden=true
  document.querySelector('h1').textContent=s.lives?'Time’s up!':'Try again!'
  $('info').textContent=names[hero]+' · '+s.score+' saves · Choose a player to play again.'
}
window.addEventListener('blur',pause)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
window.addEventListener('pagehide',stop)
window.addEventListener('keydown',e=>{
  if(e.code==='KeyP'&&state!=='menu'&&!e.repeat)$('pause').click()
  if(state!=='play')return
  const dir={ArrowLeft:-1,ArrowRight:1,KeyA:-1,KeyD:1}[e.code]
  if(dir){e.preventDefault();held.set(e.code,dir)}
  if(e.code==='Escape')end()
})
window.addEventListener('keyup',e=>held.delete(e.code))
for(const el of [field,$('left'),$('right')]){
  function move(e){
    if(!held.has(e.pointerId))return
    const r=field.getBoundingClientRect()
    if(el===field)target=(e.clientX-r.left)*960/r.width
    else held.set(e.pointerId,e.clientX<r.left+r.width/2?-1:1)
  }
  el.onpointerdown=e=>{
    if(state!=='play'||e.button!==0)return
    el.setPointerCapture(e.pointerId);held.set(e.pointerId,0);move(e)
  }
  el.onpointermove=move
  el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>held.delete(e.pointerId)
}
function oval(x,y,w,h,color){
  ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,TAU);ctx.fillStyle=color;ctx.fill()
}
function label(text,x,y,size,color='#fff7dc'){
  ctx.font='bold '+size+'px system-ui';ctx.textAlign='center';ctx.fillStyle=color;ctx.fillText(text,x,y)
}
function paint(){
  ctx.setTransform(2,0,0,2,0,0)
  ctx.drawImage(scenes[+(s.time<=30)],0,0,960,540)
  ctx.fillStyle='#ffefd533';ctx.fillRect(0,0,960,540)
  oval(s.player,505,68,10,'#29163466')
  ctx.drawImage(sprites[hero][+(s.flash>0)],s.player-75,342-55*Math.sin(s.flash/.42*Math.PI),150,170)
  if(s.flash)label('✦ +1',s.player,265+s.flash*70,32,'#902544')
  ctx.save();ctx.translate(s.x,s.y)
  ctx.lineWidth=3;ctx.strokeStyle='#fff'
  ctx.beginPath();ctx.moveTo(0,40);ctx.bezierCurveTo(18,62,-20,61,0,84);ctx.stroke()
  const g=ctx.createRadialGradient(-15,-21,2,0,0,49)
  g.addColorStop(0,'#ff9382');g.addColorStop(.6,'#ff354b');g.addColorStop(1,'#b50648')
  oval(0,43,7,5,'#c21641');oval(0,0,38,44,g);ctx.stroke()
  oval(-16,-21,6,10,'#fff9');ctx.restore()
  ctx.fillStyle='#092838ef';ctx.beginPath();ctx.roundRect(12,12,295,48,24);ctx.fill()
  label('✦ '+s.score,62,44,24,'#ffdc74');label(Math.ceil(s.time)+'s',145,44,23)
  label('♥'.repeat(s.lives),242,44,25,'#ff7781')
  if(stream&&video.readyState>=2){
    ctx.save();ctx.translate(950,10);ctx.scale(-1,1);ctx.globalAlpha=.8;ctx.drawImage(video,0,0,120,90);ctx.restore()
  }
  if(state==='paused'){
    ctx.fillStyle='#062938bb';ctx.fillRect(0,0,960,540);label('Paused',480,280,52)
  }
}
let last=0,debt=0
function tick(now){
  if(state==='play'){
    debt+=Math.min(.1,(now-last)/1000)
    if(stream&&!held.size)motion(now)
    while(debt>=1/60){
      const dir=Math.sign([...held.values()].reduce((a,b)=>a+b,0))
      if(dir)target=s.player+dir*9
      step(s,1/60,target)
      debt-=1/60
      if(!s.lives||!s.time){end();break}
    }
    paint()
  }
  last=now;requestAnimationFrame(tick)
}
paint();requestAnimationFrame(tick)
