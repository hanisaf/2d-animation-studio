import {start,entry,pips,turns,move,multiplier,choose} from './model.js';

const el = id=>document.getElementById(id);
const sides = [-1,1];
// Two staggered trails of impacts. Short, bright clicks sit over the
// lower resonance of the wood. Keep audio independent of game randomness.
let audioContext, rollSource;
const soundButton=el('sound');
soundButton.onclick=()=>{
  const enabled=soundButton.getAttribute('aria-pressed')!=='true';
  soundButton.setAttribute('aria-pressed',String(enabled));
  soundButton.title=enabled?'Mute dice':'Unmute dice';
  if(!enabled) rollSource?.stop();
};

function diceSound(){
  if(soundButton.getAttribute('aria-pressed')!=='true' || !window.AudioContext) return;
  try{
    const ctx=audioContext ??= new AudioContext();
    if(ctx.state!=='running') ctx.resume().catch(()=>{});
    const rate=ctx.sampleRate;
    const buffer=ctx.createBuffer(1,Math.ceil(rate*.44),rate);
    const samples=buffer.getChannelData(0);
    let seed=Math.floor(performance.now()*1000);
    const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648)-1;
    function impact(at,volume,pitch){
      const offset=Math.round(rate*(at+.003*noise()));
      const freq=pitch*(1+.09*noise())*2*Math.PI;
      for(let i=0;i<rate*.08;i++){
        const t=i/rate;
        const click=(noise()*.55+Math.sin(freq*4.7*t)*.4)*Math.exp(-620*t);
        const body=Math.sin(freq*t)*.55*Math.exp(-185*t);
        const wood=Math.sin(2*Math.PI*335*t)*.25*Math.exp(-87*t);
        samples[offset+i]+=volume*(click+body+wood);
      }
    }
    impact(.008,.17,1540);
    impact(.034,.21,1670);
    impact(.074,.40,1070);
    impact(.101,.34,1230);
    impact(.171,.27,1050);
    impact(.194,.21,1280);
    impact(.242,.17,1170);
    impact(.278,.13,1290);
    impact(.312,.08,1100);
    rollSource?.stop();
    rollSource=ctx.createBufferSource();
    rollSource.buffer=buffer;
    rollSource.connect(ctx.destination);
    rollSource.start();
  }catch{
    // Keep the game playable if the browser denies audio access.
    soundButton.hidden=true;
  }
}
let openingRoll, p, s, phase, dice, remaining, history, selected, result, timer;
const rivals={
  safadi:{name:'Prof. Safadi',draw:safadi,style:'Balanced. Builds blocks and takes chances to hit.',
    lines:['One quick game. Then we both go outside.','Give me a moment to count…','A lone checker is an invitation.','Well played. Class dismissed!','Shall we review the evidence?']},
  sami:{name:'Dr. Sami',draw:sami,style:'Defensive. Keeps checkers paired to avoid hits.',
    lines:['My prescription? A little friendly competition.','Checking the pulse of this position…','I like my checkers in pairs.','A clean bill of health for your game!','A rematch might be just the cure.']},
  sarah:{name:'Sarah',draw:sarah,style:'Aggressive. Goes after lone checkers, even at a risk.',
    lines:['Your serve. Let’s see that roll.','Where can I land a hit?','Leaving that one alone? Bold.','Okay, that was a nice finish.','Game point! Up for another?']},
  local:{name:'Wine',style:'Take turns on this device. Player one is ivory and player two is wine.'}
};
let mode='sami', level='regular', target=1, scores, cube, owner, crawford, usedCrawford;
const nameOf = side=>side===1 ? (mode==='local'?'Ivory':'You') : rivals[mode].name;
const cpu = side=>side===-1 && mode!=='local';
const die = ()=>1+Math.floor(Math.random()*6);
const lines = ()=>turns(p,s,remaining);
const advantage = side=>pips(p,-side)-pips(p,side)+6*(p.bar[-side]-p.bar[side]);
function restart(){
  scores={1:0,'-1':0};
  usedCrawford=false;
  nextGame();
}
function nextGame(){
  crawford=target>1 && !usedCrawford && sides.some(k=>scores[k]===target-1);
  usedCrawford ||= crawford;
  p=start(); cube=1; owner=0; s=1;
  resetTurn('opening');
}
function resetTurn(state){
  phase=state;
  dice=[]; remaining=[]; history=[]; selected=null;
  render();
}
function roll(){
  diceSound();
  openingRoll=phase==='opening'; let a=die(), b=die();
  if(phase==='opening'){
    while(a===b) b=die();
    s=a>b?1:-1;
  }
  dice=a===b?[a,a,a,a]:[a,b];
  remaining=dice.slice();
  phase='move';
  render();
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
    el('dice').animate([{transform:'translateY(-9px) rotate(-8deg)'},{transform:'none'}],240);
}
function notation(m){
  return (m.from===entry(s)?'Bar':m.from)+' → '+(m.to===entry(-s)?'Off':m.to);
}
function play(m){
  const origin=el('board').children[m.from].querySelector('i:last-child').getBoundingClientRect();
  history.push({p,remaining:remaining.slice(),step:notation(m)});
  p=move(p,s,m);
  remaining.splice(remaining.indexOf(m.d),1);
  selected=null;
  if(p.off[s]===15) finish(multiplier(p,s));
  else render();
  if(m.to===entry(-s)||matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const chip=el('board').children[m.to].querySelector('i:last-child');
  const end=chip.getBoundingClientRect();
  chip.parentElement.style.zIndex=4;
  const slide=chip.animate([
    {transform:'translate('+(origin.x-end.x)+'px,'+(origin.y-end.y)+'px)'},
    {transform:'translate(0,0)'}
  ],{duration:cpu(s)?380:230,easing:'cubic-bezier(.22,.7,.27,1)'});
  slide.onfinish=()=>chip.parentElement.style.zIndex='';
}
function finish(factor){
  const points=cube*(factor||1);
  scores[s]+=points;
  const won=scores[s]>=target;
  const title=target>1 && won?'Match complete':'Game complete';
  const winner=s===1 && mode!=='local'?'You win!':nameOf(s)+' wins!';
  const reason=['Double declined','All checkers off','Gammon','Backgammon'][factor];
  const award=reason+' · +'+points+(points===1?' point':' points');
  result=winner+' '+award;
  resetTurn('over');
  el('finishType').textContent=title;
  el('winner').textContent=winner;
  el('award').textContent=award;
  el('finalScore').textContent=target===1?'':nameOf(1)+' '+scores[1]+' – '+scores[-1]+' '+nameOf(-1)+' · First to '+target;
  el('continueGame').textContent=won?'Play again':'Next game';
  el('finishBanner').returnValue='';
  el('finishBanner').showModal();
}
el('finishBanner').onclose=()=>{
  if(el('finishBanner').returnValue==='continue'){
    if(scores[s]>=target) restart();
    else nextGame();
  }
  el('actions').querySelector('.primary')?.focus({preventScroll:true});
};
function pass(){s=-s;resetTurn('roll')}
function accept(){owner=-s;cube*=2;resetTurn('roll')}
function offer(){resetTurn('offer')}
function canDouble(){
  return target>1 && !crawford && (!owner || owner===s) && scores[s]+cube<target;
}
function action(label,fn,primary=false){
  const b=document.createElement('button');
  b.textContent=label;
  b.onclick=fn;
  if(primary) b.className='primary';
  el('actions').append(b);
}
// A full-size alternative to tapping narrow points on a small screen.
function movePicker(moves){
  const unique=new Map();
  for(const m of moves){
    if(selected===null || selected===m.from) unique.set(notation(m)+'  ·  Die '+m.d,m);
  }
  const picker=document.createElement('select');
  picker.setAttribute('aria-label','Play a legal move');
  picker.add(new Option(selected===null?'All moves':'From '+(selected===entry(s)?'bar':selected),''));
  for(const label of unique.keys()) picker.add(new Option(label,label));
  picker.onchange=()=>{if(picker.value) play(unique.get(picker.value))};
  el('actions').append(picker);
}
function board(moves){
  const field=el('board');
  field.replaceChildren();
  for(let i=0;i<=25;i++){
    const bar=i===0 || i===25;
    const top=bar?i===0:i>12;
    const k=bar?(top?-1:1):Math.sign(p.board[i]);
    const count=bar?p.bar[k]:Math.abs(p.board[i]);
    const b=document.createElement('button');
    b.className=(bar?'bar':'point')+(top?' top':' bottom')+(i%2?' red':'');
    if(!bar){
      const col=top?i-13:12-i;
      b.style.left=(2.7+col*44.5/6+(col>=6?5.6:0))+'%';
      b.innerHTML='<span>'+i+'</span>';
    }
    for(let j=0;j<Math.min(count,bar?1:5);j++){
      const chip=document.createElement('i');
      if(k<0) chip.className='wine';
      if((bar && count>1)||(count>5 && j===4)) chip.textContent=count;
      b.append(chip);
    }
    const dest=!bar && moves.find(m=>m.from===selected && m.to===i);
    const source=moves.some(m=>m.from===i);
    b.disabled=!source && !dest;
    b.setAttribute('aria-label',(bar?'Bar':'Point '+i)+', '+count+(count?(k>0?' ivory':' wine'):'')+(dest?', move here':''));
    if(dest){
      b.classList.add('dest');
      b.dataset.die=dest.d;
      b.setAttribute('aria-label','Move to '+i+' with die '+dest.d+(count && k!==s?', hit':''));
    }
    else if(source) b.classList.add(selected===i?'selected':'playable');
    if(source) b.setAttribute('aria-pressed',String(i===selected));
    b.onclick=()=>{
      const keyboard=b.matches(':focus-visible');
      if(dest){
        play(dest);
        if(keyboard) (field.querySelector('.playable')||el('actions').firstElementChild)?.focus({preventScroll:true});
        return;
      }
      selected=selected===i?null:i;
      render();
      if(keyboard) (field.querySelector('.dest')||el('actions').querySelector('.primary')||field.children[i]).focus({preventScroll:true});
    };
    field.append(b);
  }
  field.insertAdjacentHTML('beforeend','<div class="hinge"></div><div class="hinge"></div>');
}
function showDice(){
  const faces=['','5','19','159','1379','13579','134679'];
  const left=remaining.slice();
  const preview=phase==='opening';
  el('dice').classList.toggle('preview',preview);
  el('dice').setAttribute('aria-hidden',String(!dice.length));
  el('dice').innerHTML=(preview?[5,3]:dice).map((d,i)=>{
    const dark=phase==='move' && openingRoll ? i===1 : dice.length?s<0:i===1;
    const used=dice.length&&!left.includes(d);
    if(!used && dice.length) left.splice(left.indexOf(d),1);
    const dots=[...faces[d]].map(n=>'<u style="grid-area:'+Math.ceil(n/3)+'/'+((n-1)%3+1)+'"></u>').join('');
    return '<b aria-label="'+d+(used?' played':'')+'" class="'+(dark?'dark ':'')+(used?'used':'')+'">'+dots+'</b>';
  }).join('');
}
function portrait(canvas,id,thinking=false){
  const rival=rivals[id];
  canvas.hidden=!rival.draw;
  if(!rival.draw) return;
  const previous=X;
  X=canvas.getContext('2d');
  X.clearRect(0,0,240,240);
  const teen=id==='sarah';
  rival.draw(120,teen?375:316,10,{t:0,breathe:false,boil:0,blink:0,lookX:-.5,lookY:.2,
    eyes:thinking&&!teen?'narrow':'open',brows:teen?'normal':thinking?'focused':'quizzical',
    mouth:thinking?'flat':id==='safadi'?'smirk':'smile',tilt:-.07});
  X=previous;
}
function preview(){
  const id=el('mode').value;
  portrait(el('guest'),id);
  el('styleNote').textContent=rivals[id].style;
  el('levelLabel').hidden=id==='local';
}
el('mode').onchange=preview;
function render(){
  clearTimeout(timer);
  const restoreFocus=el('actions').contains(document.activeElement) && document.activeElement.matches(':focus-visible');
  const waiting=el('setup').open||el('help').open||document.hidden;
  const opening=phase==='opening', over=phase==='over';
  const auto=!opening&&!over&&cpu(phase==='offer'?-s:s);
  const options=phase==='move'?lines():[[]];
  const moves=options.filter(l=>l.length).map(l=>l[0]);
  board(auto?[]:moves);
  el('portrait').parentElement.hidden=mode==='local';
  portrait(el('portrait'),mode,auto);
  showDice();
  const line=opening?0:over?(s===1?3:4):auto?1:2;
  el('quote').textContent=mode==='local'?'':'“'+(line===2&&p.bar[1]?'First, back in from the bar.':rivals[mode].lines[line])+'”';
  el('match').textContent=target===1?'Single game':'To '+target+' · '+(crawford?'Crawford':'Cube ×'+cube+(owner?' · '+nameOf(owner):''));
  el('players').innerHTML=sides.map(k=>'<div class="player '+(!opening&&k===(phase==='offer'?-s:s)?'active':'')+'"><i class="'+(k<0?'wine':'')+'"></i><div>'+nameOf(k)+'<small>'+pips(p,k)+' pips · '+p.off[k]+' off</small></div><strong>'+scores[k]+'</strong></div>').join('');
  el('actions').replaceChildren();

  let msg, task;
  if(opening){
    msg=mode==='local'?'High die starts. Roll one die each.':'You play ivory. High die starts.';
    action('Roll to start',roll,true);
    if(!scores[1]&&!scores[-1]){
      action('Choose opponent',()=>el('new').click());
      el('actions').lastElementChild.classList.add('opponents');
    }
  }else if(over){
    msg=result;
    const won=scores[s]>=target;
    action(won?'Play again':'Next game',won?restart:nextGame,true);
  }else if(phase==='offer'){
    msg=nameOf(s)+' offered ×'+cube*2+'. '+nameOf(-s)+' to decide.';
    if(auto) task=advantage(-s)<-30?()=>finish(0):accept;
    else {action('Accept',accept,true);action('Decline',()=>finish(0))}
  }else if(phase==='roll'){
    msg=(nameOf(s)==='You'?'Your turn':nameOf(s))+' · '+(s===1?'Ivory moves 24 → 1':'Wine moves 1 → 24');
    if(auto) task=canDouble()&&advantage(s)>18?offer:roll;
    else{
      action('Roll dice',roll,true);
      if(canDouble()) action('Double',offer);
    }
  }else{
    const last=history.at(-1)?.step;
    msg=(nameOf(s)==='You'?'Your turn':nameOf(s))+' · '+(!moves.length?(remaining.length?'No legal moves left':'Turn complete'):
      auto?'Thinking…':selected!==null?'Choose where to land':p.bar[s]?'Select the bar':'Select a checker');
    if(auto && last) msg=nameOf(s)+' played '+last;
    if(auto) task=moves.length?()=>play(choose(p,s,options,level==='easy',mode)[0]):pass;
    else{
      if(!moves.length) action('End turn',pass,true);
      for(const d of new Set(moves.filter(m=>m.from===selected&&m.to===entry(-s)).map(m=>m.d)))
        action('Bear off · '+d,()=>play({from:selected,to:entry(-s),d}),true);
      if(moves.length && !moves.some(m=>m.from===selected && m.to===entry(-s))) movePicker(moves);
      if(moves.length) action('Hint',()=>{
        const m=choose(p,s,options)[0];
        selected=m.from;render();
        el('status').textContent=(p.bar[s]?'Bar':m.from)+' → '+(m.to===entry(-s)?'Off':m.to)+' · Use '+m.d;
      });
      if(history.length) action('Undo',()=>{
        ({p,remaining}=history.pop());selected=null;render();
      });
    }
  }
  el('status').textContent=msg;
  if(restoreFocus) el('actions').firstElementChild?.focus({preventScroll:true});
  if(task&&!waiting) timer=setTimeout(task,720);
}
for(const [id,dialog] of [['new','setup'],['rules','help']]){
  el(id).onclick=()=>{
    clearTimeout(timer);
    if(dialog==='setup'){
      el('mode').value=mode;
      el('level').value=level;
      el('target').value=target;
      preview();
    }
    el(dialog).returnValue='';
    el(dialog).showModal();
  };
  el(dialog).onclose=()=>{
    if(el(dialog).returnValue==='start'){
      mode=el('mode').value;level=el('level').value;target=Number(el('target').value);restart();
    }else render();
  };
}
document.addEventListener('visibilitychange',render);
restart();
