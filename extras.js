/* Shape-shifting 3x3s (Fisher, Axis, Windmill, Ghost), Rubik's Clock and Rubik's Snake: state, rules and solvers. */
(function(G){
const C=G.Cube;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s],neg=a=>[0-a[0],0-a[1],0-a[2]];
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1]&&a[2]===b[2];
/* quarter turns of a whole-number vector about a whole-number unit axis */
const quarter=(v,n,k)=>{for(k=((k%4)+4)%4;k--;)v=add(cross(n,v),mul(n,dot(n,v))).map(x=>x+0);return v};

/* ---------- shape mods: an ordinary 3x3 mechanism inside a tilted cube ---------- */
const ROT=[[[1,0,0],[0,1,0],[0,0,1]]];
const rk=r=>r.join();
{const seen=new Map([[rk(ROT[0]),0]]);for(let h=0;h<ROT.length;h++)for(const n of [[1,0,0],[0,1,0]]){const r=ROT[h].map(v=>quarter(v,n,1));if(!seen.has(rk(r))){seen.set(rk(r),ROT.length);ROT.push(r)}}}
const rmul=(r,v)=>[0,1,2].map(i=>r[0][i]*v[0]+r[1][i]*v[1]+r[2][i]*v[2]);
const rindex=new Map(ROT.map((r,i)=>[rk(r),i]));
const turnTable=C.NRM.map(n=>[0,1,2,3].map(p=>ROT.map(r=>rindex.get(rk(r.map(v=>quarter(v,n,-p)))))));
const PIECES=[];for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++)if(x||y||z)PIECES.push([x,y,z]);
const pieceAt=new Map(PIECES.map((h,i)=>[h.join(),i]));
const CENTRE=C.NRM.map(n=>pieceAt.get(n.join()));
const modSolved=()=>new Array(26).fill(0);
function modApply(s,m){const n=C.NRM[m.f],lv=1-m.d;PIECES.forEach((h,i)=>{if(dot(rmul(ROT[s[i]],h),n)===lv)s[i]=turnTable[m.f][m.p][s[i]]});return s}
let IDX=null;
function facelets(s){
  if(!IDX){IDX=new Map();C.geo(3).pos.forEach((p,i)=>IDX.set(p.join(),i))}
  const f=new Uint8Array(54);
  PIECES.forEach((h,i)=>C.NRM.forEach((n,face)=>{if(dot(h,n)!==1)return;const r=ROT[s[i]],p=add(mul(rmul(r,h),2),rmul(r,n));f[IDX.get(p.join())]=face}));
  return f;
}
/* how far a centre that is in its home place has been twisted */
const twist=(s,face)=>{const i=CENTRE[face];for(let p=0;p<4;p++)if(turnTable[face][p][0]===s[i])return p;return -1};
const SLICES=[];for(const f of [0,1,2])for(const p of [1,2,3])SLICES.push({f,d:1,p});
const homeCentres=s=>CENTRE.every((c,f)=>same(rmul(ROT[s[c]],C.NRM[f]),C.NRM[f]));
function fixCentres(s){
  const q=[[s.slice(),[]]];for(let h=0;h<q.length;h++){const [t,path]=q[h];if(homeCentres(t))return path;if(path.length<3)for(const m of SLICES)q.push([modApply(t.slice(),m),[...path,m]])}
  throw new Error('The centres cannot be put back');
}
/* sequences that twist centres and leave everything else alone, found once by search */
let TW=null;
const inv=m=>({f:m.f,d:m.d,p:4-m.p});
function twisters(){
  if(TW)return TW;
  const clean=s=>s.every((r,i)=>r===0||CENTRE.includes(i))&&homeCentres(s);
  const macros=new Map(),note=seq=>{const s=modSolved();for(const m of seq)modApply(s,m);if(!clean(s))return;const t=CENTRE.map((c,f)=>twist(s,f));if(t.every(v=>v===0))return;const k=t.join();if(!macros.has(k)||macros.get(k).seq.length>seq.length)macros.set(k,{t,seq})};
  const sl=[];for(const f of [0,1,2])for(const p of [1,3])sl.push({f,d:1,p});
  const outer=[];for(let f=0;f<6;f++)for(const p of [1,3])outer.push({f,d:0,p});
  for(const a of sl)for(const b of sl)for(const u of outer){const A=[a,b,inv(a)];note([...A,u,...A.slice().reverse().map(inv),inv(u)])}
  for(const f of [0,1,2,3,4,5])for(const r of [0,1,2,3,4,5])if(r!==f&&(r%3)!==(f%3)){const seq=[];for(let i=0;i<5;i++)seq.push({f:r,d:0,p:1},{f,d:0,p:1},{f:r,d:0,p:3},{f,d:0,p:1});note(seq)}
  const gens=[...macros.values()],best=new Map([['0,0,0,0,0,0',[]]]),q=[[0,0,0,0,0,0]];
  for(let h=0;h<q.length;h++){const v=q[h],seq=best.get(v.join());for(const g of gens){const w=v.map((x,i)=>(x+g.t[i])%4),k=w.join();if(!best.has(k)){best.set(k,[...seq,...g.seq]);q.push(w)}}}
  return TW=best;
}
function tidy(seq){const out=[];for(const m of seq){const l=out[out.length-1];if(l&&l.f===m.f&&l.d===m.d){out.pop();const p=(l.p+m.p)%4;if(p)out.push({f:l.f,d:l.d,p})}else out.push(m)}return out}
function modSolve(state,method){
  let s=[...state];const moves=[],stages=[];
  const stage=(name,seq,help)=>{if(!seq.length)return;stages.push({name,help,from:moves.length,to:moves.length+seq.length});for(const m of seq)modApply(s,m);moves.push(...seq)};
  stage('Bring the centres home',fixCentres(s));
  const f=facelets(s);
  if(method==='beginner'){const r=C.method(f,3,{type:'beginner',start:3});const all=r.held&&r.rot&&r.rot.some((v,i)=>v!==i)?null:r.moves;
    if(all)for(const x of r.stages)stage(x.name,r.moves.slice(x.from,x.to),x.help);else stage('Solve corners and edges',C.solve(f,3).moves)}
  else stage('Solve corners and edges',C.solve(f,3).moves);
  const t=CENTRE.map((c,i)=>twist(s,i)),fix=twisters().get(t.map(v=>(4-v)%4).join());
  if(!fix)throw new Error('This position cannot happen on a real puzzle');
  stage('Turn the centres the right way',tidy(fix),'These moves spin centres and leave every other piece where it is.');
  return {moves,stages};
}

/* ---------- Rubik's Clock ---------- */
/* dials 0-8 are the front, 9-17 the back as you see it after turning the clock over */
const CLOCK_NAMES=['UR','DR','DL','UL','U','R','D','L','ALL','back U','back R','back D','back L','back ALL'];
const GROUP={UR:[1,2,4,5],DR:[4,5,7,8],DL:[3,4,6,7],UL:[0,1,3,4],U:[0,1,2,3,4,5],R:[1,2,4,5,7,8],D:[3,4,5,6,7,8],L:[0,1,3,4,6,7],ALL:[0,1,2,3,4,5,6,7,8]};
const MIRROR={0:2,2:0,6:8,8:6};
const CLOCK=CLOCK_NAMES.map(name=>{const back=name.startsWith('back '),g=GROUP[name.replace('back ','')],v=new Array(18).fill(0);
  for(const i of g){v[i+(back?9:0)]=1;if(i in MIRROR)v[MIRROR[i]+(back?0:9)]=-1}return v});
const clockApply=(s,m)=>{const v=CLOCK[m.i];for(let d=0;d<18;d++)s[d]=((s[d]+v[d]*m.k)%12+12)%12;return s};
function solveMod(rows,p){
  const M=rows.map(r=>r.map(x=>((x%p)+p)%p)),n=14;let r=0;const piv=[];
  const unitInv=x=>{for(let y=1;y<p;y++)if(x*y%p===1)return y;return 0};
  for(let c=0;c<n;c++){let k=r;while(k<M.length&&!unitInv(M[k][c]))k++;if(k===M.length)throw new Error('clock matrix');[M[r],M[k]]=[M[k],M[r]];const iv=unitInv(M[r][c]);M[r]=M[r].map(x=>x*iv%p);
    for(let j=0;j<M.length;j++)if(j!==r&&M[j][c]){const f=M[j][c];M[j]=M[j].map((x,q)=>((x-f*M[r][q])%p+p)%p)}piv[c]=r++}
  if(M.slice(r).some(row=>row[n]))throw new Error('The corner dials do not match. Front and back corners always turn together');
  return piv.map(i=>M[i][n]);
}
function clockSolve(s){
  const rows=Array.from({length:18},(_,d)=>[...CLOCK.map(v=>v[d]),-s[d]]),a=solveMod(rows,4),b=solveMod(rows,3);
  const moves=[];a.forEach((x,i)=>{let k=[0,1,2,3,4,5,6,7,8,9,10,11].find(v=>v%4===x&&v%3===b[i]);if(k>6)k-=12;if(k)moves.push({i,k})});
  return {moves,stages:moves.length?[{name:'Set every dial to 12',help:'UR means: that pin up, turn its wheel. A number with + is clockwise hours.',from:0,to:moves.length}]:[]};
}

/* ---------- Rubik's Snake: 24 wedges, 23 joints with 4 positions ---------- */
/* each wedge is half a cell: it keeps the two square faces a (towards the previous wedge) and b (towards the next) */
function snakeCells(r){
  let pos=[0,0,0],a=[-1,0,0],b=[0,1,0];const out=[{pos,a,b}];
  for(let i=0;i<23;i++){const c=quarter(neg(a),b,r[i]);pos=add(pos,b);a=neg(b);b=c;out.push({pos,a,b})}
  return out;
}
function snakeFits(r){
  const at=new Map();
  for(const w of snakeCells(r)){const k=w.pos.join(),o=at.get(k);if(o===undefined)at.set(k,w);else{if(o===null)return false;const both=same(o.a,neg(w.a))&&same(o.b,neg(w.b))||same(o.a,neg(w.b))&&same(o.b,neg(w.a));if(!both)return false;at.set(k,null)}}
  return true;
}
const digits=t=>[...t].map(Number);
const repeat=p=>Array.from({length:23},(_,i)=>p[i%p.length]).join('');
const SHAPES={'Compact loop':repeat('31331311'),'Cube ring':repeat('21302310'),'Square coil':repeat('3231'),'Twisted column':repeat('232100'),'Ribbon':repeat('02202200')};
const snakeSolved=()=>new Array(23).fill(0);
const snakeApply=(s,m)=>{s[m.j]=(s[m.j]+m.k+8)%4;return s};
function snakePath(from,to){
  /* one joint at a time, never passing through a blocked shape */
  const s=[...from],moves=[],go=(j,v)=>{const k=((v-s[j])%4+4)%4;if(!k)return;const m={j,k:k===3?-1:k};snakeApply(s,m);moves.push(m)};
  const legal=(j,v)=>{const t=[...s];t[j]=v;return snakeFits(t)};
  for(let pass=0;pass<40&&s.some((v,i)=>v!==to[i]);pass++){
    let moved=false;
    for(let j=22;j>=0;j--)if(s[j]!==to[j]&&legal(j,to[j])){go(j,to[j]);moved=true}
    if(!moved){const open=[];for(let j=0;j<23;j++)for(let v=0;v<4;v++)if(v!==s[j]&&legal(j,v))open.push([j,v]);if(!open.length)break;go(...open[(pass*7)%open.length])}
  }
  return s.every((v,i)=>v===to[i])?moves:null;
}
function snakeSolve(state){
  const moves=snakePath(state,snakeSolved());if(!moves)throw new Error('No way found to straighten this shape one twist at a time');
  return {moves,stages:moves.length?[{name:'Straighten the snake',from:0,to:moves.length}]:[]};
}
function snakeScramble(rnd=Math.random){
  const s=snakeSolved(),out=[];
  while(out.length<18){const m={j:rnd()*23|0,k:[1,2,-1][rnd()*3|0]},t=snakeApply([...s],m);if(snakeFits(t)){snakeApply(s,m);out.push(m)}}
  return out;
}
G.Extra={CLOCK,PIECES,ROT,rmul,modSolved,modApply,modSolve,facelets,twisters,CLOCK_NAMES,clockApply,clockSolve,
  snakeCells,snakeFits,snakeSolved,snakeApply,snakeSolve,snakeScramble,snakePath,SHAPES,digits,
  solve:(kind,state,method)=>kind==='clock'?clockSolve([...state]):kind==='snake'?snakeSolve([...state]):modSolve([...state],method)};
})(typeof self!=='undefined'?self:globalThis);
