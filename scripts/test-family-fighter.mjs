import assert from 'node:assert/strict';
import {Tournament, ROSTER, ARENAS} from '../games/family-fighter/model.js';
const step=(g,i={},n=60)=>{for(let k=0;k<n;k++)g.update(1/60,i);};
const ready=()=>{const g=new Tournament(()=>.5);g.start('sami');step(g,{},80);g.aiTime=1000;g.ai={};return g;};
assert.equal(ARENAS.length,15);assert.equal(new Set(ARENAS.map(a=>a.id)).size,15);
const tour=ready(),visited=new Set();
for(let run=0;run<4;run++){
 assert.equal(new Set(tour.route).size,12);
 assert.deepEqual([0,4,8].map(i=>tour.route[i].id),['damascus','hama','palmyra']);
 tour.route.forEach(a=>visited.add(a.id));
 tour.start('sami');
}
assert.equal(visited.size,15);
let g=ready();
g.fighters[1].x=395;g.ai={punch:true};step(g,{},60);
assert.equal(g.fighters[0].hp,94);
assert.equal(g.fighters[1].attack,null,'one punch per rival decision');
g.ai={kick:true};g.newRound();assert.deepEqual(g.ai,{});
g=ready();assert.equal(g.opponents.length,12);assert.ok(!g.opponents.includes('sami'));
step(g,{left:true},180);assert.equal(g.fighters[0].x,100);step(g,{right:true},600);assert.ok(g.fighters[1].x-g.fighters[0].x>=74);
g=ready();g.fighters[0].x=400;g.fighters[1].x=495;step(g,{punch:true},20);assert.equal(g.fighters[1].hp,91);step(g,{},4);assert.equal(g.fighters[1].hp,91,'one hit per strike');
g=ready();g.fighters[0].x=400;g.fighters[1].x=495;g.ai={block:true};step(g,{punch:true},20);assert.equal(g.fighters[1].hp,98);
g=ready();step(g,{punch:true},40);assert.equal(g.fighters[1].hp,100,'out of range');
g=ready();g.fighters[0].energy=20;step(g,{special:true},1);assert.equal(g.fighters[0].attack,null);step(g,{jump:true},10);assert.ok(g.fighters[0].y>0);
g.pause();const snapshot=JSON.stringify(g);step(g,{right:true},100);assert.equal(JSON.stringify(g),snapshot);g.pause();assert.equal(g.state,'fight');
g=ready();g.timer=.001;step(g,{},1);assert.equal(g.winner,-1);assert.deepEqual(g.wins,[0,0]);
// Round results advance after five seconds without input; draws replay the same round.
g=ready();g.fighters[1].hp=0;g.endRound();g.next();assert.equal(g.state,'roundEnd');
step(g,{},299);assert.equal(g.state,'roundEnd');assert.equal(g.round,1);
g.pause();const roundCountdown=g.resultTime;step(g,{},120);assert.equal(g.resultTime,roundCountdown);g.pause();
step(g,{},2);assert.equal(g.state,'intro');assert.equal(g.round,2);assert.deepEqual(g.wins,[1,0]);assert.equal(g.index,0);
g=ready();g.timer=.001;step(g,{},1);step(g,{},301);assert.equal(g.state,'intro');assert.equal(g.round,1);assert.deepEqual(g.wins,[0,0]);
g=ready();for(let match=0;match<12;match++){assert.equal(g.arena.id,g.route[match].id);for(let r=0;r<2;r++){assert.equal(g.arena.id,g.route[match].id,'rounds keep the current location');g.fighters[1].hp=0;g.endRound();if(r===0){assert.equal(g.state,'roundEnd');step(g,{},301);}}assert.equal(g.state,'matchWin');
const rival=g.index;g.next();assert.equal(g.index,rival,'cannot skip the victory pause');
step(g,{},180);assert.equal(g.state,'matchWin');assert.equal(g.index,rival);
assert.ok(g.fighters[0].moveTime>2,'victory animation advances');
g.pause();const remaining=g.resultTime;step(g,{},120);assert.equal(g.resultTime,remaining);g.pause();
step(g,{},61);}assert.equal(g.state,'champion');assert.equal(g.arena.id,g.route.at(-1).id,'champion stays in final arena');
g=ready();for(let match=0;match<12;match++){
 for(let r=0;r<2;r++){g.fighters[0].hp=0;g.endRound();if(!r)step(g,{},301);}
 assert.equal(g.state,'matchLost');g.next();assert.equal(g.index,match,'loss cannot skip result pause');
 step(g,{},180);assert.equal(g.index,match);
 g.pause();const countdown=g.resultTime;step(g,{},120);assert.equal(g.resultTime,countdown);g.pause();
 step(g,{},61);
 if(match<11){assert.equal(g.index,match+1);assert.equal(g.state,'intro');assert.deepEqual(g.wins,[0,0]);assert.equal(g.arena.id,g.route[match+1].id);}
}
assert.equal(g.state,'complete');assert.equal(g.matchVictories,0);
for(const [id]of ROSTER){g.start(id);assert.equal(new Set(g.opponents).size,12);assert.ok(!g.opponents.includes(id));}
console.log('Family Fighter model: damage, range, blocking, recovery, energy, jumping, spacing, pause, draws, advancement after wins and losses, and full tournament passed.');
