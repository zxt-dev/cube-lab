/* Non-NxN puzzles: geometry from plane cuts, moves as sticker permutations, solvers. */
(function(G){
const C=G.Cube;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>mul(a,1/Math.hypot(...a));
const rotate=(p,n,t)=>{const c=Math.cos(t),s=Math.sin(t),x=cross(n,p),k=dot(n,p)*(1-c);return [0,1,2].map(i=>p[i]*c+x[i]*s+n[i]*k)};
const clip=(poly,n,d,keepAbove)=>{const out=[],side=p=>(dot(p,n)-d)*(keepAbove?1:-1);
  poly.forEach((a,i)=>{const b=poly[(i+1)%poly.length],x=side(a),y=side(b);if(x>=-1e-9)out.push(a);if(x*y<-1e-12)out.push(add(a,mul(sub(b,a),x/(x-y))))});return out};
const area=(p,n)=>{let a=[0,0,0];for(let i=1;i+1<p.length;i++)a=add(a,cross(sub(p[i],p[0]),sub(p[i+1],p[0])));return Math.abs(dot(a,n))/2};
const centroid=p=>mul(p.reduce(add,[0,0,0]),1/p.length);
function faceFromPlanes(n,d,planes){
  const u=unit(cross(n,Math.abs(n[0])<.9?[1,0,0]:[0,1,0])),v=cross(n,u),o=mul(n,d);
  let p=[[1,1],[-1,1],[-1,-1],[1,-1]].map(([a,b])=>add(o,add(mul(u,9*a),mul(v,9*b))));
  for(const q of planes)if(dot(q.n,n)<.999)p=clip(p,q.n,q.d,false);
  return p;
}
/* faces:[{n,d,color}] body, cuts:[{n,d}], moves:[{name,n,min,ang,order}] */
function make(def){
  const st=[];
  def.faces.forEach(f=>{
    let parts=[faceFromPlanes(f.n,f.d,def.faces)];
    for(const c of def.cuts){const next=[];for(const p of parts)for(const above of [true,false]){const q=clip(p,c.n,c.d,above);if(q.length>2&&area(q,f.n)>1e-4)next.push(q)}parts=next}
    for(const p of parts){const c=centroid(p);st.push({poly:p,c,n:f.n,color:f.color})}
  });
  const moves=def.moves.map(m=>{
    const sel=[],dest=Int16Array.from(st.keys());
    st.forEach((s,i)=>{if(dot(s.c,m.n)<=m.min)return;sel.push(i);const c=rotate(s.c,m.n,m.ang),n=rotate(s.n,m.n,m.ang);
      let best=-1,bd=1e9;st.forEach((t,j)=>{const d=Math.hypot(...sub(t.c,c))+Math.hypot(...sub(t.n,n));if(d<bd){bd=d;best=j}});
      if(bd>.02)throw new Error('geometry '+def.name+' '+m.name+' '+bd);dest[i]=best});
    return {...m,sel,dest};
  });
  const full=[];moves.forEach((m,i)=>{for(let p=1;p<m.order;p++){
    let dest=m.dest;for(let k=1;k<p;k++)dest=dest.map(j=>m.dest[j]);
    const ang=p<=m.order/2?m.ang*p:-m.ang*(m.order-p);
    full.push({name:m.name+(p===1?'':p===m.order-1?"'":'2'),base:i,p,ang,axis:m.n,sel:m.sel,dest,tip:m.tip})}});
  full.forEach(m=>m.inv=full.findIndex(x=>x.base===m.base&&(x.p+m.p)%def.moves[m.base].order===0));
  return {name:def.name,stickers:st,moves:full,colors:def.colors,view:def.view||[-.65,.5],size:def.size||2.6,def};
}
const solvedState=P=>Uint8Array.from(P.stickers,s=>s.color);
function applyMove(P,s,i){const m=P.moves[i],o=s.slice();for(const k of m.sel)o[m.dest[k]]=s[k];s.set(o);return s}

/* ---------- definitions ---------- */
const STD=['#ffffff','#c41e3a','#009e60','#ffd500','#ff6a13','#0051ba'];
function pyraminx(){
  /* corners: up, front right, front left, back */
  const q=Math.sqrt(8)/3,c=Math.sqrt(3)/2,V=[[0,1,0],[q*c,-1/3,q/2],[-q*c,-1/3,q/2],[0,-1/3,-q]].map(unit),R3=Math.sqrt(3),h=4*R3/3;
  const faces=V.map((v,i)=>({n:mul(v,-1),d:R3/3,color:i}));
  const cuts=[],moves=[];
  V.forEach((v,i)=>{cuts.push({n:v,d:R3-h/3},{n:v,d:R3-2*h/3});const nm='URLB'[i];
    moves.push({name:nm,n:v,min:R3-2*h/3,ang:-2*Math.PI/3,order:3},{name:nm.toLowerCase(),n:v,min:R3-h/3,ang:-2*Math.PI/3,order:3,tip:true})});
  return make({name:'pyraminx',faces,cuts,moves,colors:['#009e60','#0051ba','#c41e3a','#ffd500'],view:[-.85,.4],size:2.1});
}
const cubeFaces=(a,b,c)=>[[[0,1,0],b],[[1,0,0],a],[[0,0,1],c],[[0,-1,0],b],[[-1,0,0],a],[[0,0,-1],c]].map(([n,d],i)=>({n,d,color:i}));
function skewb(){
  const axes={R:[1,1,1],U:[-1,1,-1],L:[-1,-1,1],B:[1,-1,-1]};
  const cuts=[],moves=[];for(const [k,v] of Object.entries(axes)){const n=unit(v);cuts.push({n,d:0});moves.push({name:k,n,min:0,ang:-2*Math.PI/3,order:3})}
  return make({name:'skewb',faces:cubeFaces(1,1,1),cuts,moves,colors:STD});
}
function cuboid(name,x,y,z){
  const dims=[x,y,z],half=dims.map(d=>d/2),cuts=[];
  for(let a=0;a<3;a++)for(let k=1;k<dims[a];k++){const n=[0,0,0];n[a]=1;cuts.push({n,d:-half[a]+k})}
  const moves=[];
  [['R',0,1],['L',0,-1],['U',1,1],['D',1,-1],['F',2,1],['B',2,-1]].forEach(([nm,a,s])=>{
    if(dims[a]<2)return;const n=[0,0,0];n[a]=s;const o=[0,1,2].filter(k=>k!==a),square=dims[o[0]]===dims[o[1]];
    moves.push({name:square?nm:nm+'2',n,min:half[a]-1+.01,ang:square?-Math.PI/2:Math.PI,order:square?4:2})});
  return make({name,faces:cubeFaces(half[0],half[1],half[2]),cuts,moves,colors:STD,size:Math.max(x,y,z)*.95+.3});
}
const MEGA=['#ffffff','#c41e3a','#006b3c','#7a2d9c','#ffd500','#0051ba','#f3e6b3','#ff6fb5','#7fdc3c','#ff8c1a','#6fc7ff','#8a8a8a'];
function megaminx(){
  const f=(1+Math.sqrt(5))/2,ns=[];
  for(const a of [1,-1])for(const b of [f,-f])ns.push(unit([0,a,b]),unit([a,b,0]),unit([b,0,a]));
  ns.sort((p,q)=>q[1]-p[1]||Math.atan2(p[0],p[2])-Math.atan2(q[0],q[2]));
  /* tilt so that one face is exactly on top */
  const top=ns[0],axis=unit(cross(top,[0,1,0])),t=Math.acos(top[1]),N=ns.map(n=>rotate(n,axis,t));
  return make({name:'megaminx',faces:N.map((n,i)=>({n,d:1,color:i})),cuts:N.map(n=>({n,d:.8})),
    moves:N.map((n,i)=>({name:'ABCDEFGHIJKL'[i],n,min:.8,ang:-2*Math.PI/5,order:5})),colors:MEGA,size:1.65,view:[-.3,.6]});
}
/* kilominx: a megaminx with corners only; each kite stands for one megaminx corner sticker */
function kilominx(){
  const P=get('megaminx'),sig=i=>P.moves.filter(m=>m.p===1&&m.sel.includes(i)).length;
  const corner=P.stickers.map((_,i)=>sig(i)===3),st=[],mc=[];
  P.def.faces.forEach(f=>{const v=faceFromPlanes(f.n,f.d,P.def.faces),o=centroid(v),mid=(a,b)=>mul(add(a,b),.5);
    v.forEach((a,i)=>{const poly=[a,mid(a,v[(i+1)%5]),o,mid(v[(i+4)%5],a)],c=centroid(poly);st.push({poly,c,n:f.n,color:f.color});
      let best=-1,bd=1e9;P.stickers.forEach((t,j)=>{if(!corner[j]||t.color!==f.color)return;const d=Math.hypot(...sub(t.c,a));if(d<bd){bd=d;best=j}});mc.push(best)})});
  const back=new Map(mc.map((j,k)=>[j,k]));
  const moves=P.moves.map(m=>{const sel=[],dest=Int16Array.from(st.keys()),turned=new Set(m.sel);mc.forEach((j,k)=>{if(!turned.has(j))return;sel.push(k);dest[k]=back.get(m.dest[j])});return {...m,sel,dest}});
  return {name:'kilominx',stickers:st,moves,colors:P.colors,view:P.view,size:P.size,def:P.def,mc};
}
const DEFS={pyraminx,skewb,megaminx,kilominx,c123:()=>cuboid('c123',3,2,1),c223:()=>cuboid('c223',2,3,2),c233:()=>cuboid('c233',3,2,3),c133:()=>cuboid('c133',3,1,3)};
const cache={};const get=k=>cache[k]||(cache[k]=DEFS[k]());

/* ---------- optimal search from both ends ---------- */
function bidir(P,start,goal,moveIds,mask,cap=1500000){
  const key=s=>{let k='';for(const i of mask)k+=String.fromCharCode(48+s[i]);return k};
  if(key(start)===key(goal))return [];
  const side=[start,goal].map(s=>({seen:new Map([[key(s),null]]),front:[s.slice()]}));
  const path=(m,k)=>{const out=[];for(let e=m.get(k);e;e=m.get(e.k))out.push(e.m);return out};
  while(side[0].front.length&&side[1].front.length&&side[0].seen.size+side[1].seen.size<cap){
    const d=side[0].front.length<=side[1].front.length?0:1,A=side[d],B=side[1-d],next=[];
    for(const s of A.front){const k=key(s);for(const i of moveIds){const t=applyMove(P,s.slice(),i),u=key(t);if(A.seen.has(u))continue;A.seen.set(u,{k,m:i});next.push(t);
      if(B.seen.has(u)){const a=path(side[0].seen,u).reverse(),b=path(side[1].seen,u).map(i=>P.moves[i].inv);return [...a,...b]}}}
    A.front=next;
  }
  throw new Error('This colouring cannot be solved. Check what you entered');
}
/* ---------- 3-cycles for the megaminx ---------- */
let LIB=null;
function megaLib(){
  if(LIB)return LIB;
  const P=get('megaminx'),n=P.stickers.length,M=P.moves;
  const turns=P.moves.map((m,i)=>new Set(m.sel));
  /* group stickers into pieces: two stickers are one piece if the same turns move them */
  const sig=i=>P.moves.filter(m=>m.p===1&&m.sel.includes(i)).map(m=>m.base).join(',');
  const sigs=P.stickers.map((_,i)=>sig(i)),kind=sigs.map(s=>s.split(',').length);
  const ident=Int16Array.from({length:n},(_,i)=>i);
  const then=(a,m)=>a.map(j=>m.dest[j]); /* where each sticker ends up */
  const inverseSeq=s=>s.slice().reverse().map(i=>M[i].inv);
  const run=seq=>seq.reduce((a,i)=>then(a,M[i]),ident);
  const moved=a=>{const o=[];for(let i=0;i<n;i++)if(a[i]!==i)o.push(i);return o};
  const quarter=M.map((m,i)=>i).filter(i=>M[i].p===1||M[i].p===4);
  /* one edge cycle and one corner cycle, found once by computer search; every other cycle is built from these */
  const base={};
  for(const [k,seq] of [[2,[0,27,4,3,24,8,27,0,7,24,3,11]],[3,[0,4,3,16,0,7,3,19]]]){
    const p=run(seq),mv=moved(p),x=mv[0],y=p[x],z=p[y];
    if(mv.length!==3*k||p[z]!==x||mv.some(i=>kind[i]!==k))throw new Error('megaminx cycle '+k);
    base[k]={t:[x,y,z],seq};
  }
  const tables={};
  for(const k of [2,3]){
    const table=new Map(),q=[];
    const addT=(t,seq)=>{const m=Math.min(...t),j=t.indexOf(m),r=[t[j],t[(j+1)%3],t[(j+2)%3]],key=r[0]*65536+r[1]*256+r[2];if(!table.has(key)){table.set(key,seq);q.push([r,seq])}};
    addT(base[k].t,base[k].seq);
    for(let h=0;h<q.length;h++){const [t,seq]=q[h];for(const i of quarter)addT(t.map(v=>M[i].dest[v]),[M[i].inv,...seq,i])}
    tables[k]={table,q};
  }
  return LIB={tables,sigs,kind};
}
function solveMega(state,bands,marks){
  const P=get('megaminx'),{tables,sigs,kind}=megaLib(),n=P.stickers.length,out=[];
  const solved=solvedState(P);
  /* identity of each sticker from the colours of its piece */
  const groups={};sigs.forEach((s,i)=>(groups[s]=groups[s]||[]).push(i));
  const ident=new Map();for(const g of Object.values(groups))for(const i of g)ident.set(solved[i]+':'+g.map(j=>solved[j]).sort((a,b)=>a-b),i);
  const s=state.slice(),perm=new Int16Array(n);
  const read=()=>{const used=new Set();for(const g of Object.values(groups))for(const i of g){const h=ident.get(s[i]+':'+g.map(j=>s[j]).sort((a,b)=>a-b));if(h===undefined||used.has(h))throw new Error('A piece is impossible or repeated. Check the colours');used.add(h);perm[i]=h}};
  read();
  const run=seq=>{for(const i of seq){applyMove(P,s,i);out.push(i)}read()};
  const run0=seq=>seq.reduce((a,i)=>a.map(j=>P.moves[i].dest[j]),Int16Array.from({length:n},(_,i)=>i));
  const look=(k,a,b,c)=>{const m=Math.min(a,b,c),key=m===a?a*65536+b*256+c:m===b?b*65536+c*256+a:c*65536+a*256+b;return tables[k].table.get(key)};
  const done=new Set(),of=k=>[...Array(n).keys()].filter(i=>kind[i]===k);
  const place=(k,keep)=>{
    const pos=of(k);
    for(const g of Object.values(groups)){
      if(g.length!==k||!keep(g))continue;const t=g[0];
      let at=pos.find(i=>perm[i]===t);
      if(at!==t){
        const others=()=>{const free=pos.filter(i=>!done.has(sigs[i])&&sigs[i]!==sigs[t]&&sigs[i]!==sigs[at]);return free.sort((a,b)=>(perm[b]!==b)-(perm[a]!==a))};
        if(sigs[at]===sigs[t]){ /* right place but twisted: move it away first */
          const f=others(),u=f[0],w=f.find(i=>u!==undefined&&sigs[i]!==sigs[u]);if(w===undefined)continue;
          run(look(k,at,u,w));at=u;
        }
        const spare=others()[0];if(spare===undefined)continue;
        run(look(k,at,t,spare));
      }
      done.add(sigs[t]);
    }
  };
  /* with bands, place pieces layer by layer and note where each layer ends */
  if(bands)bands.forEach(b=>{for(const k of [2,3])place(k,b);marks.push(out.length)});
  else for(const k of [3,2])place(k,()=>true);
  for(const k of [3,2]){
    const pos=of(k);
    /* leftovers (twisted or flipped pieces): two more cycles */
    for(let guard=0;guard<12;guard++){
      const bad=pos.filter(i=>perm[i]!==i);if(!bad.length)break;
      let found=null;
      for(const [t,seq] of tables[k].q){
        if(!bad.includes(t[0])&&!bad.includes(t[1])&&!bad.includes(t[2]))continue;
        const dest=run0(seq),p=perm.slice();for(let i=0;i<n;i++)p[dest[i]]=perm[i];
        const rest=pos.filter(i=>p[i]!==i);
        if(!rest.length){found=[seq];break}
        if(rest.length===3*k){const x=rest[0],y=p[x],z=p[y];if(p[z]===x){const second=look(k,x,y,z);if(second){found=[seq,second];break}}}
      }
      if(!found){ /* any cycle through a wrong sticker, then try again */
        const a=bad[0],b=pos.find(i=>sigs[i]!==sigs[a]&&sigs[i]!==sigs[perm[a]]),c=pos.find(i=>sigs[i]!==sigs[a]&&sigs[i]!==sigs[b]);found=[look(k,a,b,c)]}
      for(const f of found)run(f);
    }
  }
  if(s.some((v,i)=>v!==solved[i]))throw new Error('This colouring cannot exist on a real megaminx');
  return out;
}
/* the same pure cycles, ordered the way a person builds a megaminx: from the white face down */
function layered(kind,state){
  const M=get('megaminx');let s=Uint8Array.from(state);
  if(kind==='kilominx'){const K=get(kind);s=solvedState(M);K.mc.forEach((j,k)=>s[j]=state[k])}
  const y=g=>g.reduce((t,i)=>t+M.stickers[i].c[1],0)/g.length,bands=[.55,.25,0,-.25,-.55,-9].map((lo,i,a)=>g=>y(g)>lo&&y(g)<=(i?a[i-1]:9));
  const marks=[],raw=solveMega(s,bands,marks),moves=[],stages=[];
  const names=['White face','Upper sides','Upper middle','Lower middle','Lower sides','Last face','Fix the last few pieces'];
  [...marks,raw.length].reduce((from,to,i)=>{const part=tidy(M,raw.slice(from,to));if(part.length){stages.push({name:names[i],help:i<6?'Pieces are placed one at a time with sequences that leave the rest alone.':'Twisted or swapped leftovers.',from:moves.length,to:moves.length+part.length});moves.push(...part)}return to},0);
  return {moves,stages};
}
/* cancel repeated turns of the same axis */
function tidy(P,seq){const out=[];for(const i of seq){const m=P.moves[i],l=out.length?P.moves[out[out.length-1]]:null;
  if(l&&l.base===m.base){out.pop();const order=P.def.moves[m.base].order,p=(l.p+m.p)%order;if(p)out.push(P.moves.findIndex(x=>x.base===m.base&&x.p===p))}else out.push(i)}return out}
/* 2x3x3 (domino) = the second phase of the 3x3 solver */
function solveDomino(P,state){
  const v=C.solved(3),FN=C.NRM;
  P.stickers.forEach((st,i)=>{const f=st.color,p=[0,1,2].map(a=>FN[f][a]?FN[f][a]*3:a===1?(st.c[1]>0?2:-2):Math.round(st.c[a])*2);
    v[C.geo(3).index.get(p.join())]=state[i]});
  const c=C.toCubie(v);const par=a=>{let q=0;for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++)if(a[i]>a[j])q^=1;return q};
  if(par(c.cp)!==par(c.ep)){const x=c.ep[8];c.ep[8]=c.ep[9];c.ep[9]=x}
  return C.solve3(c,40,1200).map(m=>{const nm='URFDLB'[m.f]+(m.f%3?'2':m.p===1?'':m.p===2?'2':"'");const i=P.moves.findIndex(x=>x.name===nm);if(i<0)throw new Error('This colouring cannot be solved');return i});
}
function solve(kind,state){
  const P=get(kind),goal=solvedState(P),s=Uint8Array.from(state),all=P.moves.map((m,i)=>i);
  const cnt=a=>{const c=[];for(const v of a)c[v]=(c[v]||0)+1;return c.join()};
  if(cnt(s)!==cnt(goal))throw new Error('Some colour appears too many or too few times');
  let out;
  if(kind==='megaminx')out=solveMega(s);
  else if(kind==='kilominx'){const M=get('megaminx'),t=solvedState(M);P.mc.forEach((j,k)=>t[j]=s[k]);out=solveMega(t)}
  else if(kind==='c233')out=solveDomino(P,s);
  else if(kind==='pyraminx'){
    const tipIds=new Set(P.moves.filter(m=>m.tip).flatMap(m=>m.sel)),mask=[...s.keys()].filter(i=>!tipIds.has(i));
    out=bidir(P,s,goal,all.filter(i=>!P.moves[i].tip),mask);
    const t=s.slice();out.forEach(i=>applyMove(P,t,i));
    for(const i of all.filter(i=>P.moves[i].tip)){const m=P.moves[i];if(m.p!==1)continue;
      const ok=x=>m.sel.every(k=>x[k]===goal[k]);if(ok(t))continue;
      const j=all.find(j=>P.moves[j].base===m.base&&ok(applyMove(P,t.slice(),j)));if(j===undefined)throw new Error('A pyraminx tip is impossible. Check the colours');applyMove(P,t,j);out.push(j)}
  }else out=bidir(P,s,goal,all,[...s.keys()]);
  out=tidy(P,out);
  const t=s.slice();out.forEach(i=>applyMove(P,t,i));
  if(t.some((v,i)=>v!==goal[i]))throw new Error('This colouring cannot be solved. Check what you entered');
  return out;
}
function scramble(kind,rnd=Math.random){
  const P=get(kind),len={pyraminx:14,skewb:14,megaminx:70,kilominx:40,c123:8,c223:16,c233:25,c133:12}[kind],out=[];let last=-1;
  while(out.length<len){const i=(rnd()*P.moves.length)|0;if(P.moves[i].base===last)continue;last=P.moves[i].base;out.push(i)}
  /* a tiny puzzle can land back on solved; scramble again if so */
  const s=solvedState(P),goal=s.join();out.forEach(i=>applyMove(P,s,i));
  return s.join()===goal?scramble(kind,rnd):out;
}

/* ================= Square-1 ================= */
/* 12 slots of 30 degrees per layer, numbered by world angle; a corner fills 2 slots.
   state: [top 12, bottom 12, middleFlipped]. moves: {l:0 top|1 bottom, k} or {s:1} */
const TOP=[0,0,1,2,2,3,4,4,5,6,6,7],BOT=[8,9,9,10,11,11,12,13,13,14,15,15];
const isCorner=id=>id<8?!(id&1):!!(id&1);
const sqSolved=()=>[...TOP,...BOT,0];
const rotL=(s,l,k)=>{const o=s.slice(),b=l*12;for(let i=0;i<12;i++)o[b+((i+k+12)%12)]=s[b+i];return o};
const canSlice=s=>[0,12].every(b=>s[b]!==s[b+11]&&s[b+5]!==s[b+6]);
const slice=s=>{const o=s.slice();for(let i=0;i<6;i++){o[i]=s[12+5-i];o[12+5-i]=s[i]}o[24]^=1;return o};
const sqApply=(s,m)=>m.s?slice(s):rotL(s,m.l,m.k);
const shapeKey=s=>{let k=0;for(let b=0;b<24;b+=12)for(let i=0;i<12;i++)k=k*2+(s[b+i]===s[b+((i+1)%12)]?1:0);return k};
const sqParity=s=>{const seq=[];for(let i=0;i<24;i++)if(!seq.includes(s[i]))seq.push(s[i]);let p=0;for(let i=0;i<seq.length;i++)for(let j=i+1;j<seq.length;j++)if(seq[i]>seq[j])p^=1;return p};
const nk=k=>((k+17)%12)-5;
let SQ=null;
function sqTables(){
  if(SQ)return SQ;
  /* phase 1: distance to cube shape with even parity */
  const key=s=>shapeKey(s)*2+sqParity(s);
  const rots=s=>{const out=[];for(let a=0;a<12;a++){const x=rotL(s,0,a);if(x[0]===x[11]||x[5]===x[6])continue;for(let b=0;b<12;b++){const y=rotL(x,1,b);if(y[12]===y[23]||y[17]===y[18])continue;out.push([y,a,b])}}return out};
  const dist=new Map(),goals=[];
  const g=sqSolved();let front=[g];for(let a=0;a<12;a++)for(let b=0;b<12;b++){const k=key(rotL(rotL(g,0,a),1,b));if(!dist.has(k))dist.set(k,0)}
  for(let d=1;front.length;d++){const next=[];for(const s of front)for(let a=0;a<12;a++){const x=rotL(s,0,a);for(let b=0;b<12;b++){const y=rotL(x,1,b);if(!canSlice(y))continue;const z=slice(y),k=key(z);if(!dist.has(k)){dist.set(k,d);next.push(z)}}}
    /* states one rotation away from a known state count as the same distance */
    front=next;for(const z of next)for(let a=0;a<12;a++)for(let b=0;b<12;b++){const k=key(rotL(rotL(z,0,a),1,b));if(!dist.has(k))dist.set(k,d)}}
  /* phase 2: moves that keep cube shape */
  const macros=[],goalShape=shapeKey(g),seen=new Set();
  const cid=[0,2,4,6,9,11,13,15],eid=[1,3,5,7,8,10,12,14];
  const cpos=[0,3,6,9,13,16,19,22],epos=[2,5,8,11,12,15,18,21];
  const addMacro=seq=>{let s=g;for(const m of seq){if(m.s&&!canSlice(s))return;s=sqApply(s,m)}
    if(shapeKey(s)!==goalShape)return;
    const c=cpos.map(p=>cid.indexOf(s[p])),e=epos.map(p=>eid.indexOf(s[p]));if(c.includes(-1)||e.includes(-1))return;
    const id=c.join()+e.join()+s[24];if(seen.has(id)||(c.every((v,i)=>v===i)&&e.every((v,i)=>v===i)&&!s[24]))return;seen.add(id);macros.push({seq,c,e,f:s[24]})};
  for(const k of [3,6,9]){addMacro([{l:0,k:nk(k)}]);addMacro([{l:1,k:nk(k)}])}
  for(const a of [0,1,-1,2,-2])for(const b of [0,1,-1,2,-2]){const seq=[];if(a)seq.push({l:0,k:a});if(b)seq.push({l:1,k:b});seq.push({s:1});if(a)seq.push({l:0,k:-a});if(b)seq.push({l:1,k:-b});addMacro(seq)}
  const perms=[...Array(40320).keys()].map(i=>{const d=[];let x=i;for(let k=1;k<=8;k++){d.unshift(x%k);x=(x/k)|0}const pool=[0,1,2,3,4,5,6,7];return d.map(j=>pool.splice(j,1)[0])});
  const index=a=>{let r=0;for(let i=0;i<8;i++){let k=0;for(let j=i+1;j<8;j++)if(a[j]<a[i])k++;r=r*(8-i)+k}return r};
  const nm=macros.length,ct=new Uint16Array(40320*nm),et=new Uint16Array(40320*nm);
  perms.forEach((p,i)=>macros.forEach((m,j)=>{ct[i*nm+j]=index(m.c.map(x=>p[x]));et[i*nm+j]=index(m.e.map(x=>p[x]))}));
  const prune=t=>{const d=new Int8Array(80640).fill(-1);d[0]=0;let q=[0];for(let n=1;q.length;n++){const nx=[];for(const x of q){const p=x>>1,f=x&1;for(let j=0;j<nm;j++){const y=t[p*nm+j]*2+(f^macros[j].f);if(d[y]<0){d[y]=n;nx.push(y)}}}q=nx}return d};
  return SQ={dist,key,macros,nm,ct,et,cd:prune(ct),ed:prune(et),index,cpos,epos,cid,eid};
}
let EDGE=null;
function edgeTable(){
  if(EDGE)return EDGE;
  const {macros,index}=sqTables(),I=[0,1,2,3,4,5,6,7];
  const then=(p,m)=>m.map(x=>p[x]),inv=p=>{const o=[];p.forEach((v,i)=>o[v]=i);return o};
  /* two short words that move the corners the same way, one played forwards and one backwards, leave corners alone */
  const first=new Map(),gens=new Map();let front=[{c:I,e:I,f:0,word:[]}];
  for(let len=0;len<=4;len++){const next=[];
    for(const w of front){const k=index(w.c),o=first.get(k);
      if(!o)first.set(k,w);
      else{const e=then(w.e,inv(o.e)),f=w.f^o.f,id=index(e)*2+f;if(id&&!gens.has(id))gens.set(id,{e,f,a:w.word,b:o.word})}
      if(len<4)for(let j=0;j<macros.length;j++){const m=macros[j];next.push({c:then(w.c,m.c),e:then(w.e,m.e),f:w.f^m.f,word:[...w.word,j]})}}
    front=next}
  const seq=word=>word.flatMap(j=>macros[j].seq),back=s=>s.slice().reverse().map(m=>m.s?m:{l:m.l,k:-m.k});
  const list=[...gens.values()].sort((x,y)=>x.a.length+x.b.length-y.a.length-y.b.length).slice(0,120).map(g=>({e:g.e,f:g.f,inv:inv(g.e),moves:[...seq(g.a),...back(seq(g.b))]}));
  const perm=r=>{const d=[];for(let k=1;k<=8;k++){d.unshift(r%k);r=(r/k)|0}const pool=I.slice();return d.map(j=>pool.splice(j,1)[0])};
  /* search backwards from solved, remembering the step that leads home */
  const home=new Array(80640).fill(null);home[0]={};let q=[0];
  while(q.length){const next=[];for(const x of q){const P=perm(x>>1);for(const g of list){const prev=index(then(P,g.inv))*2+((x&1)^g.f);if(!home[prev]){home[prev]={moves:g.moves,to:x};next.push(prev)}}}q=next}
  return EDGE={home,gens:list.length};
}
function edgeMoves(e,f){const {home}=edgeTable(),out=[];let x=e*2+f;while(x){const h=home[x];if(!h)throw new Error('Square-1 edge search failed');out.push(...h.moves);x=h.to}return out}
function sqSolve(state,teach){
  const T=sqTables();let s=state.slice();const out=[];
  const push=m=>{if(m.s&&!canSlice(s))throw new Error('illegal slice');s=sqApply(s,m);out.push(m)};
  for(let guard=0;guard<40&&!(shapeKey(s)===shapeKey(sqSolved())&&!sqParity(s)&&canSlice(s));guard++){
    let d=T.dist.get(T.key(s));if(d===undefined)throw new Error('Impossible Square-1 state');
    if(d===0){ /* right shape, just needs aligning */
      let done=false;for(let a=0;a<12&&!done;a++)for(let b=0;b<12&&!done;b++){const y=rotL(rotL(s,0,a),1,b);if(shapeKey(y)===shapeKey(sqSolved())&&!sqParity(y)){if(a)push({l:0,k:nk(a)});if(b)push({l:1,k:nk(b)});done=true}}
      if(done)break;
    }
    let found=false;
    for(let a=0;a<12&&!found;a++)for(let b=0;b<12&&!found;b++){const y=rotL(rotL(s,0,a),1,b);if(!canSlice(y))continue;const z=slice(y),dz=T.dist.get(T.key(z));
      if(dz!==undefined&&(dz<d||(d===0&&dz===1))){if(a)push({l:0,k:nk(a)});if(b)push({l:1,k:nk(b)});push({s:1});found=true}}
    if(!found)throw new Error('Square-1 shape search failed');
  }
  const mid=out.length;
  const cp=T.index(T.cpos.map(p=>T.cid.indexOf(s[p]))),ep=T.index(T.epos.map(p=>T.eid.indexOf(s[p]))),f=s[24];
  const path=[];const {nm,ct,et,cd,ed,macros}=T;
  const dfs=(c,e,f,left,last)=>{if(!left)return !c&&!e&&!f;
    for(let j=0;j<nm;j++){if(j===last&&j>=6)continue;const a=ct[c*nm+j],b=et[e*nm+j],g=f^macros[j].f;if(cd[a*2+g]>=left||ed[b*2+g]>=left)continue;path.push(j);if(dfs(a,b,g,left-1,j))return true;path.pop()}return false};
  let cornersAt=0;
  const finish=(c,e,f)=>{let ok=false;for(let d=Math.max(cd[c*2+f],ed[e*2+f]);d<40&&!ok;d++)ok=dfs(c,e,f,d,-1);if(!ok)throw new Error('Square-1 search failed')};
  if(teach){ /* corners first, edges afterwards */
    let c=cp,e=ep,g=f;const first=[];
    const seek=left=>{if(cd[c*2+g]===0&&!c)return true;if(!left||cd[c*2+g]>left)return false;for(let j=0;j<nm;j++){const keep=[c,e,g];c=ct[keep[0]*nm+j];e=et[keep[1]*nm+j];g=keep[2]^macros[j].f;first.push(j);if(seek(left-1))return true;first.pop();[c,e,g]=keep}return false};
    let d=0;while(!seek(d))d++;
    for(const j of first)for(const m of macros[j].seq)push(m);cornersAt=out.length;
    /* edges: a table of short sequences that leave every corner where it is, then walk it home */
    for(const m of edgeMoves(e,g))push(m);
  }else finish(cp,ep,f);
  for(const j of path)for(const m of macros[j].seq)push(m);
  if(s.join()!==sqSolved().join())throw new Error('Square-1 solve did not finish');
  /* merge turns of the same layer */
  const merged=[];let shape=0;
  const tidy=list=>{const r=[];let k=[0,0];const flush=()=>{for(const l of [0,1]){const v=nk((k[l]+120)%12);if(v)r.push({l,k:v})}k=[0,0]};for(const m of list){if(m.s){flush();r.push(m)}else k[m.l]+=m.k}flush();return r};
  const a=tidy(out.slice(0,mid)),all=tidy(out);
  return {moves:all,split:Math.min(a.length,all.length),corners:teach?Math.max(a.length,Math.min(tidy(out.slice(0,cornersAt)).length,all.length)):0};
}
function sqScramble(rnd=Math.random){
  let s=sqSolved();const out=[];
  for(let n=0;n<12;n++){
    const opts=[];for(let a=0;a<12;a++)for(let b=0;b<12;b++){const y=rotL(rotL(s,0,a),1,b);if(canSlice(y)&&(a||b))opts.push([a,b])}
    const [a,b]=opts[(rnd()*opts.length)|0];for(const m of [a&&{l:0,k:nk(a)},b&&{l:1,k:nk(b)},{s:1}])if(m){out.push(m);s=sqApply(s,m)}
  }
  return out;
}
const sqName=m=>m.s?'/':(m.l?'Bottom ':'Top ')+(m.k>0?'+':'')+m.k;
G.Poly={layered,tidy,get,solvedState,applyMove,solve,scramble,rotate,STD,
  sq:{solved:sqSolved,apply:sqApply,canSlice,solve:sqSolve,scramble:sqScramble,name:sqName,isCorner,TOP,BOT,inverse:m=>m.s?m:{l:m.l,k:m.k===6?6:-m.k}}};
})(typeof self!=='undefined'?self:globalThis);
