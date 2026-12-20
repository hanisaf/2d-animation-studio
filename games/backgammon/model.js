// Ivory (+1) moves from 24 to 1. Wine (-1) moves in reverse.
// 0 and 25 serve as entry or exit depending on the side.
export function start() {
  const board = Array(26).fill(0);
  for (const [i,n] of [[24,2],[13,5],[8,3],[6,5]]) {
    board[i] = n;
    board[25-i] = -n;
  }
  return {board, bar:{1:0,'-1':0}, off:{1:0,'-1':0}};
}
export const entry = s => s === 1 ? 25 : 0;
export const distance = (i,s) => s === 1 ? i : 25-i;
export function pips(p,s) {
  return p.board.reduce((sum,n,i) => sum + Math.max(n*s,0)*distance(i,s),25*p.bar[s]);
}
export function move(p,s,{from,to}) {
  const board = p.board.slice(), bar = {...p.bar}, off = {...p.off};
  if (from === entry(s)) bar[s]--;
  else board[from] -= s;
  if (to === entry(-s)) off[s]++;
  else {
    if (board[to] === -s) {
      bar[-s]++;
      board[to] = 0;
    }
    board[to] += s;
  }
  return {board,bar,off};
}
function singles(p,s,d) {
  const moves = [];
  if (p.bar[s]) {
    const from = entry(s), to = from-s*d;
    return p.board[to]*s >= -1 ? [{from,to,d}] : [];
  }
  let far = 0;
  for (let r=24;r>0;r--) {
    const from = distance(r,s);
    if (p.board[from]*s <= 0) continue;
    far ||= r;
    const to = from-s*d;
    if (r>d && p.board[to]*s >= -1) moves.push({from,to,d});
    if (far<=6 && (r===d || (r<d && far===r))) moves.push({from,to:entry(-s),d});
  }
  return moves;
}
// Search both die orders before exposing playable first steps.
export function turns(p,s,dice) {
  let lines = [], longest = 0;
  for (const d of new Set(dice)) {
    const rest = dice.slice();
    rest.splice(rest.indexOf(d),1);
    for (const m of singles(p,s,d)) {
      for (const tail of turns(move(p,s,m),s,rest)) {
        if (tail.length+1>longest) {
          lines = [];
          longest = tail.length+1;
        }
        if (tail.length+1===longest) lines.push([m,...tail]);
      }
    }
  }
  if (longest===1) {
    const high = Math.max(...lines.map(l=>l[0].d));
    return lines.filter(l=>l[0].d===high);
  }
  return longest ? lines : [[]];
}
export function multiplier(p,s) {
  if (p.off[-s]) return 1;
  return p.bar[-s] || p.board.some((n,i)=>n*s<0 && distance(i,s)<=6) ? 3 : 2;
}
export function choose(p,s,lines,easy=false,style="safadi") {
  if (easy && Math.random()<.55) return lines[Math.floor(Math.random()*lines.length)];
  let best, max = -Infinity;
  for (const line of lines) {
    const q = line.reduce((b,m)=>move(b,s,m),p);
    let score = pips(q,-s)-pips(q,s)+q.off[s]*7+q.bar[-s]*6;
    // Sarah targets blots. Sami pays a premium to keep checkers paired.
    if(style==='sarah') score+=14*q.bar[-s];
    let run = 0;
    q.board.forEach((n,i)=>{
      const r = distance(i,s);
      if (n*s===1) score -= style==='sami' ? 10 : style==='sarah' ? 1 : r<=6 ? 4 : 2;
      run = n*s>=2 ? run+1 : 0;
      if (run) score += run*1.7+(r<=6?3:0)-Math.max(0,n*s-4);
    });
    if (score>max) { best=line; max=score; }
  }
  return best;
}
