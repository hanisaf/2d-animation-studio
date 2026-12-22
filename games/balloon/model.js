export function round(){
  return {x:480,y:60,vx:95,vy:0,player:480,time:60,lives:3,score:0,flash:0}
}
export function step(s,dt,target){
  s.time=Math.max(0,s.time-dt)
  s.flash=Math.max(0,s.flash-dt)
  s.player=Math.max(64,Math.min(896,target))
  s.x+=s.vx*dt
  if(s.x<48||s.x>912){
    s.vx*=-1
    s.x=Math.max(48,Math.min(912,s.x))
  }
  s.vy+=330*dt
  s.y+=s.vy*dt
  if(s.vy>0 && s.y>=304 && s.y<420 && Math.abs(s.player-s.x)<94){
    s.vy=-Math.sqrt(660*(s.y-64))
    s.vx=(s.x>650?-1:s.x<310?1:-Math.sign(s.vx))*Math.min(235,130+s.score*8)
    s.score++
    s.flash=.42
    return 'hit'
  }
  if(s.y>=475){
    s.lives--
    Object.assign(s,{x:480,y:60,vy:0,vx:s.lives===1?-110:110})
    return 'miss'
  }
}
