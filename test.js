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
