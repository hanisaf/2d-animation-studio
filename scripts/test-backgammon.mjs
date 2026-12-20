import assert from 'node:assert/strict';
import {start,pips,move,turns,multiplier,choose} from '../games/backgammon/model.js';
const p=start();
for(const side of [1,-1]) assert.equal(pips(p,side),167);
assert(turns(p,1,[3,3,3,3]).every(line=>line.length===4));
p.board.fill(0);
p.bar[1]=1;
p.board[24]=-2;
p.board[23]=-1;
p.board[22]=-2;
p.board[7]=1;
const entry={from:25,to:23,d:2};
assert.deepEqual(turns(p,1,[1,2]),[[entry,{from:7,to:6,d:1}]]);
assert.equal(move(p,1,entry).bar[-1],1);
p.board[23]=-2;
assert.deepEqual(turns(p,1,[1,2]),[[]]);
p.bar[1]=0;
p.board[7]=0;
p.board[1]=1;
assert.deepEqual(turns(p,1,[1,6]),[[{from:1,to:0,d:6}]]);
p.board[5]=1;
assert(turns(p,1,[2,3]).every(l=>l.length===2 && l[0].from===5));
assert.equal(multiplier(p,1),2);
p.board[4]=-1;
assert.equal(multiplier(p,1),3);
p.off[-1]=1;
assert.equal(multiplier(p,1),1);
let seed=135;
const roll=()=>1+((seed=seed*16807%2147483647)%6);
for(let game=0;game<20;game++){
 let q=start(), s=1, count=0;
 while(Math.max(...Object.values(q.off))<15){
  assert(++count<1000);
  const a=roll(),b=roll();
  const options=turns(q,s,a===b?[a,a,a,a]:[a,b]);
  for(const m of choose(q,s,options)){
   const prev=pips(q,s);
   q=move(q,s,m);
   assert(pips(q,s)<prev);
   for(const k of [1,-1]) assert.equal(q.bar[k]+q.off[k]+q.board.reduce((sum,n)=>sum+Math.max(0,n*k),0),15);
  }
  s=-s;
 }
}
console.log('Rules and 20 complete games passed');
