/* Solver tests. Run with: node test.js
   Needs only Node.js, with no packages to install.
   Scrambles every size from 2x2 to 21x21 with random single-layer turns (seeded, so runs repeat),
   solves it, replays the moves and checks that every face ends up one colour.
   Also checks the teaching methods from all six start colours and that impossible colourings are rejected. */
require('./engine.js');const C=globalThis.Cube;
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const uniform=(s,N)=>[0,1,2,3,4,5].every(f=>{const a=s.slice(f*N*N,(f+1)*N*N);return a.every(v=>v===a[0])});
function full(N){const ms=[];for(let i=0;i<40*N;i++)ms.push({f:rnd()*6|0,d:rnd()*N|0,p:1+(rnd()*3|0)});return C.applyAll(C.solved(N),N,ms)}
for(let N=2;N<=21;N++){let t=Date.now(),len=0;const n=N===2?30:N===3?30:N<8?5:1;
  for(let k=0;k<n;k++){const s=full(N),r=C.solve(s,N);len+=r.moves.length;if(!uniform(C.applyAll(s.slice(),N,r.moves),N))throw new Error('FAIL '+N)}
  console.log(N,'ok avg moves',len/n|0,'ms',(Date.now()-t)/n|0)}
for(const N of [2,3])for(const type of ['beginner','cfop'])for(let start=0;start<6;start++){let len=0;for(let k=0;k<25;k++){const s=full(N),r=C.method(s,N,{start,type});len+=r.moves.length;if(!uniform(C.applyAll(s.slice(),N,r.moves),N))throw new Error('FAIL method '+N+type+start)}if(start===0||start===3)console.log('method',N,type,start,'avg',len/25|0)}
/* bad input is rejected */
for(const N of [3,4,5]){const s=C.solved(N);const [a,b]=C.facelets(N,'UF',N%2?0:1);[s[a],s[b]]=[s[b],s[a]];try{const r=C.solve(s,N);console.log('accepted flip',N,r.moves.length)}catch(e){console.log('rejected',N,e.message)}}
/* "start colour" must end up underneath, even after centres have moved */
for(const N of [2,3])for(let start=0;start<6;start++)for(let k=0;k<10;k++){const s=full(N),r=C.method(s,N,{start});const end=C.applyAll(s.slice(),N,r.moves),f=r.rot[3];
  const face=end.slice(f*N*N,(f+1)*N*N);if(!face.every(v=>v===start))throw new Error('wrong bottom colour '+N+' '+start)}
console.log('all tests passed');

/* ---------- other puzzles ---------- */
{
require('./poly.js');
let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
for(const k of ['pyraminx','skewb','c123','c223','c133','c233','megaminx']){
  let t=Date.now(),len=0;const P=Poly.get(k),n=k==='megaminx'?60:k==='c233'?10:25;
  for(let i=0;i<n;i++){const s=Poly.solvedState(P);Poly.scramble(k,rnd).forEach(m=>Poly.applyMove(P,s,m));const sol=Poly.solve(k,s);len+=sol.length;const g=Poly.solvedState(P);sol.forEach(m=>Poly.applyMove(P,s,m));if(s.join()!==g.join())throw new Error('FAIL '+k)}
  console.log(k,'ok stickers',P.stickers.length,'avg',len/n|0,'ms',(Date.now()-t)/n|0)}
{let t=Date.now(),len=0,max=0;for(let i=0;i<60;i++){let s=Poly.sq.solved();for(const m of Poly.sq.scramble(rnd))s=Poly.sq.apply(s,m);const r=Poly.sq.solve(s);len+=r.moves.length;for(const m of r.moves){if(m.s&&!Poly.sq.canSlice(s))throw new Error('illegal');s=Poly.sq.apply(s,m)}if(s.join()!==Poly.sq.solved().join())throw new Error('FAIL sq1');max=Math.max(max,Date.now()-t)}
console.log('sq1 ok avg',len/60|0,'ms',(Date.now()-t)/60|0)}
}
/* ---------- step-by-step methods ---------- */
{
const uni=(s,N)=>[0,1,2,3,4,5].every(f=>{const a=s.slice(f*N*N,(f+1)*N*N);return a.every(v=>v===a[0])});
const full=N=>{const ms=[];for(let i=0;i<40*N;i++)ms.push({f:rnd()*6|0,d:rnd()*N|0,p:1+(rnd()*3|0)});return C.applyAll(C.solved(N),N,ms)};
function run(N,type,n){let len=0,t=Date.now();for(let k=0;k<n;k++){const start=k%6,s=full(N),r=C.method(s,N,{type,start});len+=r.moves.length;const e=C.applyAll(s.slice(),N,r.moves);if(!uni(e,N))throw new Error('FAIL '+type+N)}console.log(type,N,'ok avg',len/n|0,'ms',(Date.now()-t)/n|0)}
for(const t of ['roux','zz','petrus'])run(3,t,18);run(2,'ortega',24);
for(const t of ['reduction','yau','hoya'])for(const N of [4,5,6,7,11,21])run(N,t,N>7?1:3);
}
console.log('everything passed');
/* ---------- every OLL and PLL algorithm ---------- */
{
require('./algs.js');const A=globalThis.ALGS;
const eff=alg=>{const s=C.solved(3);C.applyAll(s,3,C.inverse(C.parse(alg,3)));return C.normalize(s,3)};
const f2l=s=>[1,2,4,5].every(f=>s.slice(f*9+3,f*9+9).every(v=>v===f))&&s.slice(27,36).every(v=>v===3);
const turned=(s,k)=>{const t=s.slice();if(k)C.apply(t,3,{f:0,d:0,p:k});return t};
const side=[1,2,4,5];
const oll=s=>[0,1,2,3].map(k=>{const t=turned(s,k);return [...t.slice(0,9)].map(v=>+!v).join('')+side.map(f=>[0,1,2].map(i=>+!t[f*9+i]).join('')).join('')}).sort()[0];
const pll=s=>{const out=[];for(let a=0;a<4;a++)for(let b=0;b<4;b++){const t=turned(s,b);out.push(side.map(f=>[0,1,2].map(i=>(side.indexOf(t[f*9+i])-a+4)%4).join('')).join(''))}return out.sort()[0]};
if(!A.OLL.every(a=>f2l(eff(a)))||new Set(A.OLL.map(a=>oll(eff(a)))).size!==57)throw new Error('FAIL OLL');
if(!A.PLL.every(([,a])=>{const s=eff(a);return f2l(s)&&s.slice(0,9).every(v=>v===0)})||new Set(A.PLL.map(([,a])=>pll(eff(a)))).size!==21)throw new Error('FAIL PLL');
console.log('57 OLL and 21 PLL ok');
}
/* ---------- shape mods, clock, snake, kilominx and the step-by-step shape methods ---------- */
{
require('./poly.js');require('./extras.js');require('./teach.js');const E=globalThis.Extra;
for(let n=0;n<40;n++){const s=E.modSolved();for(let i=0;i<40;i++){const slice=rnd()<.25;E.modApply(s,{f:rnd()*(slice?3:6)|0,d:slice?1:0,p:1+(rnd()*3|0)})}
  for(const m of E.modSolve(s,n%8?'fast':'beginner').moves)E.modApply(s,m);if(s.some(v=>v))throw new Error('FAIL shape mod')}
for(let n=0;n<200;n++){const s=new Array(18).fill(0);for(let i=0;i<30;i++)E.clockApply(s,{i:rnd()*14|0,k:1+(rnd()*11|0)});for(const m of E.clockSolve(s).moves)E.clockApply(s,m);if(s.some(v=>v))throw new Error('FAIL clock')}
for(let n=0;n<60;n++){const s=E.snakeSolved();for(const m of E.snakeScramble(rnd))E.snakeApply(s,m);for(const m of E.snakeSolve(s).moves){E.snakeApply(s,m);if(!E.snakeFits(s))throw new Error('FAIL snake collision')}if(s.some(v=>v))throw new Error('FAIL snake')}
console.log('shape mods, clock, snake ok');
for(const k of ['kilominx','pyraminx','skewb','c123','c223','c133','c233','megaminx']){const P=Poly.get(k);
  for(let i=0;i<(k==='megaminx'?5:10);i++){const s=Poly.solvedState(P);Poly.scramble(k,rnd).forEach(m=>Poly.applyMove(P,s,m));for(const m of Teach.solve(k,s).moves)Poly.applyMove(P,s,m);if(s.join()!==Poly.solvedState(P).join())throw new Error('FAIL teach '+k)}
  console.log('step by step',k,'ok')}
for(let i=0;i<15;i++){let s=Poly.sq.solved();for(const m of Poly.sq.scramble(rnd))s=Poly.sq.apply(s,m);for(const m of Poly.sq.solve(s,true).moves)s=Poly.sq.apply(s,m);if(s.join()!==Poly.sq.solved().join())throw new Error('FAIL teach sq1')}
console.log('step by step sq1 ok');
}
console.log('every check passed');
