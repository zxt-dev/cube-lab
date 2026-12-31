/* Cube engine + solvers. Runs in page, web worker and node. */
(function(G){
const FACES='URFDLB';
const NRM=[[0,1,0],[1,0,0],[0,0,1],[0,-1,0],[-1,0,0],[0,0,-1]];
const RGT=[[1,0,0],[0,0,-1],[1,0,0],[1,0,0],[0,0,1],[-1,0,0]];
const DWN=[[0,0,1],[0,-1,0],[0,-1,0],[0,0,-1],[0,-1,0],[0,-1,0]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const geoCache={};
function geo(N){
  if(geoCache[N])return geoCache[N];
  const pos=[],nrm=[],index=new Map();
  for(let f=0;f<6;f++)for(let r=0;r<N;r++)for(let c=0;c<N;c++){
    const p=[0,1,2].map(k=>NRM[f][k]*N+RGT[f][k]*(2*c-(N-1))+DWN[f][k]*(2*r-(N-1)));
    index.set(p.join(),pos.length);pos.push(p);nrm.push(f);
  }
  return geoCache[N]={N,pos,nrm,index,cache:new Map()};
}
/* permutation cycles of one clockwise quarter turn of layer d seen from face f */
function cycles(N,f,d){
  const g=geo(N),key=f*64+d;let c=g.cache.get(key);if(c)return c;
  const n=NRM[f],seen=new Set(),out=[];
  const inLayer=p=>{const v=dot(p,n);return v===N-1-2*d||(d===0&&v===N)||(d===N-1&&v===-N)};
  const rot=p=>{const a=dot(p,n),x=cross(n,p);return [n[0]*a-x[0],n[1]*a-x[1],n[2]*a-x[2]]};
  for(let i=0;i<g.pos.length;i++){
    if(seen.has(i)||!inLayer(g.pos[i]))continue;
    const cyc=[];let j=i;
    while(!seen.has(j)){seen.add(j);cyc.push(j);j=g.index.get(rot(g.pos[j]).join())}
    if(cyc.length===4)out.push(cyc[0],cyc[1],cyc[2],cyc[3]);
  }
  c=Int32Array.from(out);g.cache.set(key,c);return c;
}
function solved(N){const s=new Uint8Array(6*N*N);for(let i=0;i<s.length;i++)s[i]=(i/(N*N))|0;return s}
function apply(s,N,m){
  const c=cycles(N,m.f,m.d);
  for(let i=0;i<c.length;i+=4){
    const a=s[c[i]],b=s[c[i+1]],x=s[c[i+2]],y=s[c[i+3]];
    if(m.p===1){s[c[i+1]]=a;s[c[i+2]]=b;s[c[i+3]]=x;s[c[i]]=y}
    else if(m.p===2){s[c[i+2]]=a;s[c[i+3]]=b;s[c[i]]=x;s[c[i+1]]=y}
    else{s[c[i+3]]=a;s[c[i]]=b;s[c[i+1]]=x;s[c[i+2]]=y}
  }
  return s;
}
const applyAll=(s,N,ms)=>{for(const m of ms)apply(s,N,m);return s};
const inverse=ms=>ms.slice().reverse().map(m=>({f:m.f,d:m.d,p:4-m.p}));
const moveName=m=>(m.d?(m.d+1):'')+FACES[m.f]+(m.p===2?'2':m.p===3?"'":'');
/* standard notation: R U' F2, 3R, Rw / r (wide), M E S, x y z */
function parse(str,N){
  const out=[];
  for(const tok of str.replace(/[()\[\]]/g,' ').trim().split(/\s+/).filter(Boolean)){
    const m=tok.match(/^(\d*)([URFDLBurfdlbMESxyz])(w?)(2?)('?)$/);if(!m)throw new Error('Unknown move: '+tok);
    let [,num,L,w,two,pr]=m;const p=two?2:pr?3:1;
    const add=(f,d,q)=>out.push({f,d,p:q});
    if('MES'.includes(L)){const f={M:4,E:3,S:2}[L];for(let d=1;d<N-1;d++)add(f,d,p)}
    else if('xyz'.includes(L)){const f={x:1,y:0,z:2}[L];for(let d=0;d<N;d++)add(f,d,p)}
    else{const f=FACES.indexOf(L.toUpperCase());const wide=w||L!==L.toUpperCase();
      if(wide){const k=num?+num:2;for(let d=0;d<Math.min(k,N);d++)add(f,d,p)}
      else{const d=num?+num-1:0;if(d<N)add(f,d,p)}}
  }
  return out;
}
/* merge repeated turns of the same layer */
function simplify(ms){
  const out=[];
  for(const m of ms){
    let k=out.length-1,done=false;
    while(k>=0&&out[k].f%3===m.f%3){
      if(out[k].f===m.f&&out[k].d===m.d){const p=(out[k].p+m.p)%4;if(p)out[k]={f:m.f,d:m.d,p};else out.splice(k,1);done=true;break}
      k--;
    }
    if(!done)out.push({f:m.f,d:m.d,p:m.p});
  }
  return out;
}
function scramble(N,rnd=Math.random){
  const len=N===2?11:N===3?25:Math.min(30*(N-2)+10,400),out=[];let last=-1,lastd=-1;
  const depths=Math.floor(N/2);
  while(out.length<len){
    const f=(rnd()*(N===2?3:6))|0,d=(rnd()*depths)|0;
    if(f===last&&d===lastd)continue;last=f;lastd=d;out.push({f,d,p:1+((rnd()*3)|0)});
  }
  return out;
}

/* ---------- pieces ---------- */
const CORNERS=['URF','UFL','ULB','UBR','DFR','DLF','DBL','DRB'];
const EDGES=['UR','UF','UL','UB','DR','DF','DL','DB','FR','FL','BL','BR'];
/* facelets of the piece named by faces; t = coordinate along an edge (wings) */
function facelets(N,name,t){
  const g=geo(N),fs=[...name].map(c=>FACES.indexOf(c));
  return fs.map(f=>{
    const p=[0,0,0];p[0]=NRM[f][0]*N;p[1]=NRM[f][1]*N;p[2]=NRM[f][2]*N;
    for(const o of fs)if(o!==f)for(let k=0;k<3;k++)if(NRM[o][k])p[k]=NRM[o][k]*(N-1);
    if(t!==undefined)for(let k=0;k<3;k++)if(!fs.some(o=>NRM[o][k]))p[k]=t;
    return g.index.get(p.join());
  });
}
const CF=CORNERS.map(n=>facelets(3,n)),EF=EDGES.map(n=>facelets(3,n,0));
function toCubie(s){
  const cp=[],co=[],ep=[],eo=[];
  for(let i=0;i<8;i++){
    const c=CF[i].map(x=>s[x]);let o=c.findIndex(v=>v===0||v===3);if(o<0)throw new Error('A corner piece has impossible colours');
    const j=CORNERS.findIndex(n=>[0,1,2].every(k=>FACES[c[(o+k)%3]]===n[k]));
    if(j<0||cp.includes(j))throw new Error('A corner piece is wrong or appears twice');cp.push(j);co.push(o);
  }
  for(let i=0;i<12;i++){
    const a=FACES[s[EF[i][0]]],b=FACES[s[EF[i][1]]];
    let j=EDGES.indexOf(a+b),o=0;if(j<0){j=EDGES.indexOf(b+a);o=1}
    if(j<0||ep.includes(j))throw new Error('An edge piece is wrong or appears twice');ep.push(j);eo.push(o);
  }
  return {cp,co,ep,eo};
}
const parity=a=>{let p=0;for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++)if(a[i]>a[j])p^=1;return p};
function checkCubie(c){
  if(c.co.reduce((a,b)=>a+b)%3)throw new Error('One corner is twisted. Check the colours you entered');
  if(c.eo.reduce((a,b)=>a+b)%2)throw new Error('One edge is flipped. Check the colours you entered');
  if(parity(c.cp)!==parity(c.ep))throw new Error('Two pieces are swapped. Check the colours you entered');
}
const solvedCubie=()=>({cp:[0,1,2,3,4,5,6,7],co:[0,0,0,0,0,0,0,0],ep:[0,1,2,3,4,5,6,7,8,9,10,11],eo:[0,0,0,0,0,0,0,0,0,0,0,0]});
function mul(a,b){ /* apply b after a */
  return {cp:b.cp.map(j=>a.cp[j]),co:b.cp.map((j,i)=>(a.co[j]+b.co[i])%3),ep:b.ep.map(j=>a.ep[j]),eo:b.ep.map((j,i)=>(a.eo[j]+b.eo[i])%2)};
}
const BASIC=[0,1,2,3,4,5].map(f=>toCubie(apply(solved(3),3,{f,d:0,p:1})));
const MOVE18=[];for(let f=0;f<6;f++){let c=BASIC[f];for(let p=1;p<=3;p++){MOVE18.push({f,p,c});c=mul(c,BASIC[f])}}

/* ---------- Kociemba two-phase ---------- */
let T=null;
const C=(n,k)=>{if(k<0||k>n)return 0;let r=1;for(let i=0;i<k;i++)r=r*(n-i)/(i+1);return r};
const permIdx=a=>{let r=0;const n=a.length;for(let i=0;i<n;i++){let k=0;for(let j=i+1;j<n;j++)if(a[j]<a[i])k++;r=r*(n-i)+k}return r};
const permFrom=(idx,n)=>{const d=[];for(let i=1;i<=n;i++){d.unshift(idx%i);idx=(idx/i)|0}const pool=[...Array(n).keys()];return d.map(k=>pool.splice(k,1)[0])};
const twistOf=c=>{let r=0;for(let i=0;i<7;i++)r=r*3+c.co[i];return r};
const flipOf=c=>{let r=0;for(let i=0;i<11;i++)r=r*2+c.eo[i];return r};
const sliceOf=c=>{let r=0,k=0;for(let i=11;i>=0;i--)if(c.ep[i]>=8){r+=C(11-i,k+1);k++}return r};
function init(){
  if(T)return T;
  const table=(size,make,get,moves)=>{
    const t=new Uint16Array(size*moves.length),done=new Uint8Array(size),q=[solvedCubie()];done[get(q[0])]=1;
    for(let h=0;h<q.length;h++){const c=q[h],i=get(c);
      moves.forEach((m,k)=>{const d=mul(c,MOVE18[m].c),j=get(d);t[i*moves.length+k]=j;if(!done[j]){done[j]=1;q.push(d)}})}
    return t;
  };
  const all=[...Array(18).keys()],p2=[0,1,2,4,7,9,10,11,13,16]; /* U U2 U' R2 F2 D D2 D' L2 B2 */
  T={p2};
  T.tw=table(2187,0,twistOf,all);T.fl=table(2048,0,flipOf,all);T.sl=table(495,0,sliceOf,all);
  T.cp=table(40320,0,c=>permIdx(c.cp),p2);
  T.ud=table(40320,0,c=>permIdx(c.ep.slice(0,8)),p2);
  T.sp=table(24,0,c=>permIdx(c.ep.slice(8).map(x=>x-8)),p2);
  const prune=(a,na,ta,b,nb,tb,nm,sa,sb)=>{
    const t=new Int8Array(na*nb).fill(-1);let q=[sa*nb+sb],d=0;t[q[0]]=0;
    while(q.length){const nx=[];for(const x of q){const i=(x/nb)|0,j=x%nb;
      for(let m=0;m<nm;m++){const y=ta[i*nm+m]*nb+tb[j*nm+m];if(t[y]<0){t[y]=d+1;nx.push(y)}}}q=nx;d++}
    return t;
  };
  const s=solvedCubie(),ss=sliceOf(s);
  T.ss=ss;
  T.p1a=prune(0,2187,T.tw,0,495,T.sl,18,0,ss);T.p1b=prune(0,2048,T.fl,0,495,T.sl,18,0,ss);
  T.p2a=prune(0,40320,T.cp,0,24,T.sp,10,0,0);T.p2b=prune(0,40320,T.ud,0,24,T.sp,10,0,0);
  return T;
}
function solve3(cube,maxLen=22,budget=4000){
  checkCubie(cube);init();
  const t0=Date.now(),path=[];let best=null;
  const skip=(f,last)=>last>=0&&(f===last||f===last-3);
  function phase2(cp,ud,sp,togo,last){
    if(togo===0)return cp===0&&ud===0&&sp===0;
    for(let k=0;k<10;k++){
      const m=T.p2[k],f=(m/3)|0;if(skip(f,last))continue;
      const a=T.cp[cp*10+k],b=T.ud[ud*10+k],c=T.sp[sp*10+k];
      if(T.p2a[a*24+c]>=togo||T.p2b[b*24+c]>=togo)continue;
      path.push(m);if(phase2(a,b,c,togo-1,f))return true;path.pop();
    }
    return false;
  }
  function phase1(tw,fl,sl,togo,last){
    if(best&&(best.length<=maxLen||Date.now()-t0>budget))return true;
    if(togo===0){
      if(tw||fl||sl!==T.ss)return false;
      let c=cube;for(const m of path)c=mul(c,MOVE18[m].c);
      const cp=permIdx(c.cp),ud=permIdx(c.ep.slice(0,8)),sp=permIdx(c.ep.slice(8).map(x=>x-8));
      const lim=Math.min(18,(best?best.length-1:30)-path.length),n=path.length;
      for(let d=Math.max(T.p2a[cp*24+sp],T.p2b[ud*24+sp]);d<=lim;d++){
        if(phase2(cp,ud,sp,d,last)){best=path.slice();path.length=n;break}
        if(d>=10&&best)break;
      }
      return !!best&&best.length<=maxLen;
    }
    for(let m=0;m<18;m++){
      const f=(m/3)|0;if(skip(f,last))continue;
      const a=T.tw[tw*18+m],b=T.fl[fl*18+m],c=T.sl[sl*18+m];
      if(T.p1a[a*495+c]>=togo||T.p1b[b*495+c]>=togo)continue;
      path.push(m);const r=phase1(a,b,c,togo-1,f);path.pop();if(r)return true;
    }
    return false;
  }
  const tw=twistOf(cube),fl=flipOf(cube),sl=sliceOf(cube);
  for(let d=0;d<=20;d++){if(phase1(tw,fl,sl,d,-1))break;if(best&&Date.now()-t0>budget)break}
  if(!best)throw new Error('No solution found');
  return best.map(m=>({f:MOVE18[m].f,d:0,p:MOVE18[m].p}));
}

/* ---------- optimal 2x2 ---------- */
let T2=null;
function solve2cubie(c){ /* c: corner state with DBL (6) home */
  const slots=[0,1,2,3,4,5,7],ms=[0,1,2,3,4,5,6,7,8]; /* U R F */
  if(!T2){
    const pt=new Uint16Array(5040*9),ot=new Uint16Array(729*9);
    const enc=x=>[permIdx(slots.map(i=>slots.indexOf(x.cp[i]))),slots.slice(0,6).reduce((r,i)=>r*3+x.co[i],0)];
    for(const [tab,size,which] of [[pt,5040,0],[ot,729,1]]){
      const q=[solvedCubie()],seen=new Set([enc(q[0])[which]]);
      for(let h=0;h<q.length;h++){const x=q[h],i=enc(x)[which];ms.forEach(m=>{const y=mul(x,MOVE18[m].c),j=enc(y)[which];tab[i*9+m]=j;if(!seen.has(j)){seen.add(j);q.push(y)}})}
      if(seen.size!==size)throw new Error('table');
    }
    const dist=new Int8Array(5040*729).fill(-1);const s=enc(solvedCubie());let q=[s[0]*729+s[1]],d=0;dist[q[0]]=0;
    while(q.length){const nx=[];for(const x of q){const a=(x/729)|0,b=x%729;for(let m=0;m<9;m++){const y=pt[a*9+m]*729+ot[b*9+m];if(dist[y]<0){dist[y]=d+1;nx.push(y)}}}q=nx;d++}
    T2={pt,ot,dist,enc};
  }
  let [a,b]=T2.enc(c);const out=[];
  while(T2.dist[a*729+b]>0){
    for(let m=0;m<9;m++){const x=T2.pt[a*9+m],y=T2.ot[b*9+m];if(T2.dist[x*729+y]===T2.dist[a*729+b]-1){out.push({f:MOVE18[m].f,d:0,p:MOVE18[m].p});a=x;b=y;break}}
  }
  return out;
}

/* ---------- validation / colour normalising for any size ---------- */
const OPP=f=>(f+3)%6;
function virtual3(s,N){ /* the 3x3 made of corners, middle edges and centres */
  const v=solved(3);
  CORNERS.forEach((n,i)=>facelets(N,n).forEach((x,k)=>v[CF[i][k]]=s[x]));
  if(N%2){
    EDGES.forEach((n,i)=>facelets(N,n,0).forEach((x,k)=>v[EF[i][k]]=s[x]));
    const h=(N*N-1)/2;for(let f=0;f<6;f++)v[f*9+4]=s[f*N*N+h];
  }
  return v;
}
/* returns state recoloured so that the target is the standard solved cube */
function normalize(s,N){
  const cnt=[0,0,0,0,0,0];for(const v of s)cnt[v]++;
  if(cnt.some(c=>c!==N*N))throw new Error('Each colour must appear exactly '+N*N+' times');
  const map=[-1,-1,-1,-1,-1,-1];
  if(N%2){const h=(N*N-1)/2;for(let f=0;f<6;f++)map[s[f*N*N+h]]=f}
  else{const c=facelets(N,'DBL').map(x=>s[x]);
    /* rotate the corner so the white/yellow sticker is read correctly */
    [3,5,4].forEach((f,k)=>{map[c[k]]=f;map[OPP(c[k])]=OPP(f)})}
  if(map.includes(-1)||new Set(map).size!==6)throw new Error(N%2?'The six centres must all be different':'The corner colours are impossible');
  const out=s.map(v=>map[v]);
  return out;
}
/* ---------- big cube 3-cycles ---------- */
const CN=9,MID=4;
const stickerAt=(N,f,r,c)=>f*N*N+r*N+c;
/* orbit = positions reachable by turns; returns list of facelet indices */
function orbit(N,start){
  const seen=new Set([start]),q=[start];
  for(let h=0;h<q.length;h++)for(let f=0;f<6;f++)for(let d=0;d<N;d++){
    const c=cycles(N,f,d),i=c.indexOf(q[h]);if(i<0)continue;const j=c[(i&~3)+((i+1)&3)];if(!seen.has(j)){seen.add(j);q.push(j)}
  }
  return q.sort((a,b)=>a-b);
}
const libCache={};
/* kind: 'w' wing, 'x' x-centre, 'p' plus-centre, 'o'/'q' the two oblique centres */
function library(kind){
  if(libCache[kind])return libCache[kind];
  const rc={w:[0,1],x:[1,1],p:[1,MID],o:[1,2],q:[2,1]}[kind];
  const depths={w:[1],x:[1],p:[1,MID],o:[1,2],q:[1,2]}[kind];
  const moves=[];
  for(let f=0;f<6;f++)for(const d of [0,...depths]){if(d===MID&&f>2)continue;for(let p=1;p<=3;p++)moves.push({f,d,p})}
  const orb=orbit(CN,stickerAt(CN,0,rc[0],rc[1])),slot=new Map(orb.map((x,i)=>[x,i]));
  const id=Int32Array.from({length:6*CN*CN},(_,i)=>i);
  const track=ms=>{const a=Int32Array.from(id);for(const m of ms){const c=cycles(CN,m.f,m.d);for(let i=0;i<c.length;i+=4){const v=[a[c[i]],a[c[i+1]],a[c[i+2]],a[c[i+3]]];for(let k=0;k<4;k++)a[c[i+((k+m.p)&3)]]=v[k]}}return a};
  /* a = where each position's sticker came from */
  const wingPartner=new Set();
  if(kind==='w'){for(const n of EDGES)for(const t of [-(CN-1)+2,(CN-1)-2]){const [a,b]=facelets(CN,n,t);wingPartner.add(a);wingPartner.add(b)}}
  const pure=a=>{
    const moved=[];let others=0;
    for(let i=0;i<a.length;i++)if(a[i]!==i){if(slot.has(i))moved.push(i);else others++;if(moved.length>3||others>3)return null}
    if(moved.length!==3)return null;
    if(kind==='w'?others!==3:others!==0)return null;
    const x=moved[0],y=moved.find(i=>a[i]===x),z=moved.find(i=>a[i]===y);
    if(y===undefined||z===undefined||a[x]!==z)return null;
    return [slot.get(x),slot.get(y),slot.get(z)]; /* piece x->y->z->x */
  };
  const table=new Map(),queue=[];
  const add=(t,alg)=>{const m=Math.min(...t),k=t.indexOf(m),r=[t[k],t[(k+1)%3],t[(k+2)%3]],key=r[0]*576+r[1]*24+r[2];if(!table.has(key)){table.set(key,alg);queue.push([r,alg])}};
  const inner=moves.filter(m=>m.d!==0),inv=m=>({f:m.f,d:m.d,p:4-m.p});
  /* base commutators [ X Y X' , Z ] */
  let found=0;
  outer: for(const X of moves)for(const Y of moves){if(X.f===Y.f)continue;for(const Z of moves){
    if(!X.d&&!Y.d&&!Z.d)continue;
    const A=[X,Y,inv(X)],alg=[...A,Z,...inverse(A),inv(Z)],t=pure(track(alg));
    if(t){add(t,alg);if(++found>=40)break outer}
  }}
  /* conjugate by every turn until all 3-cycles are known */
  const dest=moves.map(m=>{const c=cycles(CN,m.f,m.d),map=orb.map((x,i)=>i);for(let i=0;i<c.length;i+=4)for(let k=0;k<4;k++){const a=slot.get(c[i+k]);if(a!==undefined)map[a]=slot.get(c[i+((k+m.p)&3)])}return map});
  for(let h=0;h<queue.length;h++){const [t,alg]=queue[h];moves.forEach((m,k)=>add(t.map(v=>dest[k][v]),[inv(m),...alg,m]))}
  return libCache[kind]={orb,table,rc,get:(a,b,c)=>{const m=Math.min(a,b,c);return m===a?table.get(a*576+b*24+c):m===b?table.get(b*576+c*24+a):table.get(c*576+a*24+b)}};
}
/* the matching orbit in an N cube, listed in the same order as the library's */
function orbitMap(N,kind,i,j){
  const lib=library(kind),md=(N-1)/2;
  const mapCoord=v=>{ /* canonical row/col -> real */
    const src={w:{1:i},x:{1:i},p:{1:i},o:{1:i,2:j},q:{1:i,2:j}}[kind];
    if(v===0)return 0;if(v===CN-1)return N-1;if(v===MID&&kind==='p')return md;
    if(src[v]!==undefined)return src[v];if(src[CN-1-v]!==undefined)return N-1-src[CN-1-v];
    throw new Error('coord '+v);
  };
  const real=lib.orb.map(x=>{const f=(x/(CN*CN))|0,r=((x%(CN*CN))/CN)|0,c=x%CN;return stickerAt(N,f,mapCoord(r),mapCoord(c))});
  const depth=d=>d===0?0:d===MID?md:d===1?i:j;
  return {lib,real,depth};
}
function orbitsFor(N){
  const list=[],half=Math.floor(N/2);
  for(let i=1;i<half;i++)list.push(['w',i]);
  for(let i=1;i<half;i++){
    list.push(['x',i]);
    if(N%2)list.push(['p',i]);
    for(let j=i+1;j<half;j++){list.push(['o',i,j]);list.push(['q',i,j])}
  }
  return list;
}
function solveOrbit(s,N,kind,i,j,out){
  const {lib,real,depth}=orbitMap(N,kind,i,j);
  const run=(a,b,c)=>{const alg=lib.get(a,b,c);if(!alg)throw new Error('missing 3-cycle');for(const m of alg){const r={f:m.f,d:depth(m.d),p:m.p};apply(s,N,r);out.push(r)}};
  if(kind==='w'){
    /* each wing sticker position has one partner colour on the other face */
    const g=geo(N),partner=real.map(x=>{const p=g.pos[x],f=g.nrm[x],q=p.slice();
      const k=[0,1,2].find(k=>!NRM[f][k]&&Math.abs(p[k])===N-1);q[k]=Math.sign(p[k])*N;for(let a=0;a<3;a++)if(NRM[f][a])q[a]=NRM[f][a]*(N-1);return g.index.get(q.join())});
    const home=()=>{const h=solved(N),key=new Map(real.map((x,n)=>[h[x]*6+h[partner[n]],n]));
      return real.map((x,n)=>{const t=key.get(s[x]*6+s[partner[n]]);if(t===undefined)throw new Error('An edge wing piece is impossible. Check colours');return t})};
    let perm=home();if(new Set(perm).size!==24)throw new Error('An edge wing piece appears twice. Check colours');
    if(parity(perm)){const m={f:1,d:i,p:1};apply(s,N,m);out.push(m);perm=home()}
    for(let t=0;t<24;t++){
      const at=perm.indexOf(t);if(at===t)continue;
      const e=perm.findIndex((v,n)=>n>t&&n!==at&&v!==n);const spare=e>=0?e:perm.findIndex((v,n)=>n>t&&n!==at);
      run(at,t,spare);const a=perm[at],b=perm[t],c=perm[spare];perm[t]=a;perm[spare]=b;perm[at]=c;
    }
  }else{
    const want=real.map(x=>(x/(N*N))|0);
    const n=[0,0,0,0,0,0];real.forEach(x=>n[s[x]]++);if(n.some(v=>v!==4))throw new Error('Centre pieces are impossible: check the centre colours');
    for(let guard=0;guard<60;guard++){
      const bad=[...Array(24).keys()].filter(k=>s[real[k]]!==want[k]);if(!bad.length)break;
      /* prefer a cycle that fixes three, then two */
      let best=null,score=0;
      for(const a of bad){for(const b of bad){if(a===b||s[real[a]]!==want[b])continue;
          for(const c of bad){if(c===a||c===b)continue;const sc=1+(s[real[b]]===want[c]?1:0)+(s[real[c]]===want[a]?1:0);if(sc>score){score=sc;best=[a,b,c]}}
          if(!best){const c=[...Array(24).keys()].find(c=>c!==a&&c!==b&&want[c]===s[real[b]]);if(c!==undefined){best=[a,b,c];score=0.5}}
        }if(score===3)break}
      run(...best);
    }
  }
}
/* full solve of any size. Returns {moves, stages:[{name,from,to}]} */
function solve(state,N){
  const s=normalize(state,N),out=[],stages=[];
  const stage=(name,fn)=>{const from=out.length;fn();if(out.length>from)stages.push({name,from,to:out.length})};
  if(N===2){
    const c=toCubie(virtual3(s,2));c.ep=solvedCubie().ep;c.eo=solvedCubie().eo;
    if(c.co.reduce((a,b)=>a+b)%3)throw new Error('One corner is twisted. Check the colours you entered');
    stage('Shortest solution',()=>{const ms=solve2cubie(c);applyAll(s,N,ms);out.push(...ms)});
  }else{
    stage(N===3?'Two-phase solution':N%2?'Corners and middle edges':'Corners',()=>{
      const c=toCubie(virtual3(s,N));
      if(!(N%2)){ if(parity(c.cp)){c.ep=[1,0,2,3,4,5,6,7,8,9,10,11]} }
      const ms=solve3(c,N===3?21:23,N===3?5000:1500);applyAll(s,N,ms);out.push(...ms);
    });
    const orbits=N>3?orbitsFor(N):[];
    stage('Edge wings',()=>{for(const [k,i,j] of orbits)if(k==='w')solveOrbit(s,N,k,i,j,out)});
    stage('Centres',()=>{for(const [k,i,j] of orbits)if(k!=='w')solveOrbit(s,N,k,i,j,out)});
  }
  const done=solved(N);if(s.some((v,i)=>v!==done[i]))throw new Error('This colour pattern cannot exist on a real cube');
  if(stages.length===1){const m=simplify(out);return {moves:m,stages:m.length?[{name:stages[0].name,from:0,to:m.length}]:[]}}
  const moves=[],st=[];for(const g of stages){const part=simplify(out.slice(g.from,g.to));st.push({name:g.name,from:moves.length,to:moves.length+part.length});for(const m of part)moves.push(m)}
  return {moves,stages:st};
}

/* ---------- human-order big cube solving (reduction, Yau, Hoya) ---------- */
function bigMethod(state,N,type){
  const s=normalize(state,N),out=[],stages=[];
  const c=toCubie(virtual3(s,N));
  if(!(N%2)&&parity(c.cp))c.ep=[1,0,2,3,4,5,6,7,8,9,10,11];
  const finish=solve3(c,23,1500),T=applyAll(solved(N),N,inverse(finish)); /* reduced state that outer turns can finish */
  const orbits=orbitsFor(N),wings=orbits.filter(o=>o[0]==='w'),centres=orbits.filter(o=>o[0]!=='w');
  const push=m=>{apply(s,N,m);out.push(m)};
  const stage=(name,help,fn)=>{const from=out.length;fn();if(out.length>from)stages.push({name,help,from,to:out.length})};
  const g=geo(N);
  const W=wings.map(([k,i])=>{
    const {real,lib,depth}=orbitMap(N,k,i);
    const partner=real.map(x=>{const p=g.pos[x],f=g.nrm[x],q=p.slice(),a=[0,1,2].find(a=>!NRM[f][a]&&Math.abs(p[a])===N-1);q[a]=Math.sign(p[a])*N;for(let b=0;b<3;b++)if(NRM[f][b])q[b]=NRM[f][b]*(N-1);return g.index.get(q.join())});
    const key=new Map(real.map((x,n)=>[T[x]*6+T[partner[n]],n]));
    const read=()=>real.map((x,n)=>{const t=key.get(s[x]*6+s[partner[n]]);if(t===undefined)throw new Error('An edge wing piece is impossible. Check colours');return t});
    if(new Set(read()).size!==24)throw new Error('An edge wing piece appears twice. Check colours');
    /* which of the 12 edges each home slot belongs to */
    const edgeOf=real.map(x=>{const a=T[x],b=T[partner[real.indexOf(x)]];return EDGES.findIndex(e=>e.includes(FACES[a])&&e.includes(FACES[b]))});
    return {i,real,lib,depth,read,edgeOf,locked:new Set()};
  });
  const run=(o,a,b,c)=>{for(const m of o.lib.get(a,b,c))push({f:m.f,d:o.depth(m.d),p:m.p})};
  stage('Parity setup','One slice turn now avoids edge parity later.',()=>{for(const o of W)if(parity(o.read()))push({f:1,d:o.i,p:1})});
  const edges=list=>{for(const o of W){let perm=o.read();
    for(let t=0;t<24;t++){if(!list.includes(o.edgeOf[t]))continue;const at=perm.indexOf(t);
      if(at!==t){const free=[...Array(24).keys()].filter(n=>n!==at&&n!==t&&!o.locked.has(n));const spare=free.find(n=>perm[n]!==n)??free[0];
        if(spare===undefined)throw new Error('Edge pairing failed');run(o,at,t,spare);perm=o.read()}
      o.locked.add(t)}}};
  const C2=centres.map(([k,i,j])=>({...orbitMap(N,k,i,j),locked:new Set()}));
  const faces=list=>{for(const o of C2){const {real}=o,want=real.map(x=>(x/(N*N))|0);
    for(let t=0;t<24;t++){if(!list.includes(want[t]))continue;
      if(s[real[t]]!==want[t]){
        const open=[...Array(24).keys()].filter(k=>k!==t&&!o.locked.has(k));
        const a=open.find(k=>s[real[k]]===want[t]&&want[k]!==want[t])??open.find(k=>s[real[k]]===want[t]);
        if(a===undefined)throw new Error('Centre pieces are impossible: check the colours');
        const rest=[...Array(24).keys()].filter(k=>k!==t&&k!==a);
        const spare=rest.find(k=>!o.locked.has(k)&&want[k]===s[real[t]]&&s[real[k]]!==want[k])??rest.find(k=>!o.locked.has(k))??rest.find(k=>s[real[k]]===s[real[t]]);
        run(o,a,t,spare);
      }
      o.locked.add(t)}}};
  const [U,R,F,D,L,B]=[0,1,2,3,4,5],crossE=[4,5,6],rest=[0,1,2,3,7,8,9,10,11];
  if(type==='yau'){
    stage('Two opposite centres','Build the top and bottom centres.',()=>faces([U,D]));
    stage('Three cross edges','Pair three of the bottom-colour edges.',()=>edges(crossE));
    stage('Other four centres','Finish the side centres.',()=>faces([R,F,L,B]));
  }else if(type==='hoya'){
    stage('Four side centres','Build the four centres around the middle.',()=>faces([R,F,L,B]));
    stage('Cross edges','Pair the bottom-colour edges.',()=>edges([4,5,6,7]));
    stage('Last two centres','Finish top and bottom centres.',()=>faces([U,D]));
  }else stage('Centres','Build all six centre blocks.',()=>faces([U,R,F,D,L,B]));
  stage('Pair the edges','Match the remaining edge pieces.',()=>edges(type==='yau'?rest:type==='hoya'?[0,1,2,3,8,9,10,11]:[...Array(12).keys()]));
  stage('Solve like a 3x3','Only outer turns from here.',()=>finish.forEach(push));
  const done=solved(N);if(s.some((v,i)=>v!==done[i]))throw new Error('This colour pattern cannot exist on a real cube');
  const moves=[],st=[];for(const x of stages){const part=simplify(out.slice(x.from,x.to));st.push({...x,from:moves.length,to:moves.length+part.length});for(const m of part)moves.push(m)}
  return {moves,stages:st};
}

/* ---------- human methods (3x3 and 2x2) ---------- */
const COLOR=['white','red','green','yellow','orange','blue'];
const Y=[0,2,4,3,5,1]; /* face after a y turn of an algorithm: R->F->L->B */
const rotAlg=(a,k)=>a.map(m=>{let f=m.f;for(let i=0;i<k;i++)f=Y[f];return {f,d:0,p:m.p}});
const macro=a=>{let c=solvedCubie();for(const m of a)c=mul(c,MOVE18[m.f*3+m.p-1].c);return {a,c}};
const around=str=>[0,1,2,3].map(k=>macro(rotAlg(parse(str,3),k)));
const Uturns=()=>["U","U2","U'"].map(x=>macro(parse(x,3)));
/* BFS over the pieces in the goal only */
function search(cube,macros,goal){
  const {c=[],e=[],test,key}=goal;
  const k=x=>key?key(x):c.map(p=>{const i=x.cp.indexOf(p);return i*3+x.co[i]}).join()+'|'+e.map(p=>{const i=x.ep.indexOf(p);return i*2+x.eo[i]}).join();
  const ok=x=>c.every(p=>x.cp[p]===p&&!x.co[p])&&e.every(p=>x.ep[p]===p&&!x.eo[p])&&(!test||test(x));
  if(ok(cube))return {moves:[],cube};
  const seen=new Set([k(cube)]);let q=[{cube,path:null}];
  while(q.length){const nx=[];for(const n of q)for(const m of macros){
      const x=mul(n.cube,m.c),id=k(x);if(seen.has(id))continue;seen.add(id);
      const node={cube:x,path:{m,prev:n.path}};
      if(ok(x)){const seq=[];for(let p=node.path;p;p=p.prev)seq.unshift(...p.m.a);return {moves:simplify(seq),cube:x}}
      nx.push(node)}
    q=nx;}
  throw new Error('Method search failed');
}
/* meet-in-the-middle search: bring the listed pieces home. pieces = [[facelet,...],...], moves = [[move,...],...] */
const PERMS=new Map();
function permOf(ms){
  const k=ms.map(m=>m.f+'.'+m.d+'.'+m.p).join();let d=PERMS.get(k);if(d)return d;
  const where=Int16Array.from({length:54},(_,i)=>i);
  for(const m of ms){const c=cycles(3,m.f,m.d);for(let j=0;j<54;j++){const i=c.indexOf(where[j]);if(i>=0)where[j]=c[(i&~3)+((i+m.p)&3)]}}
  PERMS.set(k,where);return where;
}
function meet(f,pieces,moves){
  const homes=pieces.flat();
  /* find where each wanted sticker is now, identifying pieces by their colours */
  const groups=[...CF,...EF,[4],[13],[22],[31],[40],[49]],now=[];
  for(const p of pieces){
    const want=p.map(x=>(x/9)|0);
    const g=groups.filter(g=>g.length===p.length).find(g=>want.every(c=>g.some(x=>f[x]===c)));
    for(const c of want)now.push(g.find(x=>f[x]===c));
  }
  const fwd=moves.map(permOf),back=fwd.map(d=>{const r=new Int16Array(54);d.forEach((v,i)=>r[v]=i);return r});
  const key=a=>String.fromCharCode(...a.map(v=>v+40));
  const A={seen:new Map([[key(now),null]]),front:[now],p:fwd},B={seen:new Map([[key(homes),null]]),front:[homes],p:back};
  const path=(m,k)=>{const o=[];for(let e=m.get(k);e;e=m.get(e.k))o.push(e.m);return o};
  if(key(now)===key(homes))return [];
  while(A.front.length&&B.front.length&&A.seen.size+B.seen.size<2000000){
    const X=A.front.length<=B.front.length?A:B,Y=X===A?B:A,next=[];
    for(const a of X.front){const k=key(a);for(let i=0;i<moves.length;i++){const d=X.p[i],t=a.map(v=>d[v]),u=key(t);if(X.seen.has(u))continue;X.seen.set(u,{k,m:i});next.push(t);
      if(Y.seen.has(u))return simplify([...path(A.seen,u).reverse(),...path(B.seen,u)].flatMap(i=>moves[i]))}}
    X.front=next;
  }
  throw new Error('Block search failed. Check the colours');
}
/* ZZ first step: all edges oriented plus the two bottom edges on the front-back line */
function eoline(cube){
  const bits=cube.eo.reduce((a,v,i)=>a|v<<i,0),df=cube.ep.indexOf(5),db=cube.ep.indexOf(7);
  const M=MOVE18.map(m=>{const to=[];m.c.ep.forEach((from,i)=>to[from]=i);return {to,flip:m.c.eo,m}});
  const start=bits*144+df*12+db,goal=5*12+7;if(start===goal)return [];
  const prev=new Map([[start,null]]);let q=[start];
  while(q.length){const nx=[];for(const x of q){const b=(x/144)|0,a=((x%144)/12)|0,c=x%12;
      for(let i=0;i<18;i++){const {to,flip,m}=M[i];let nb=0;for(let k=0;k<12;k++)nb|=(((b>>m.c.ep[k])&1)^flip[k])<<k;
        const y=nb*144+to[a]*12+to[c];if(prev.has(y))continue;prev.set(y,{x,i});
        if(y===goal){const o=[];for(let e=prev.get(y);e;e=prev.get(e.x))o.unshift({f:M[e.i].m.f,d:0,p:M[e.i].m.p});return o}nx.push(y)}}q=nx}
  throw new Error('EOLine search failed');
}
/* whole-cube rotation that puts face `from` on the bottom */
const HOLD=['x2',"z","x'",'', "z'",'x'];
function method(state,N,opt){
  const {start=0,type='beginner'}=opt;
  if(N>3)return bigMethod(state,N,type);
  const s=normalize(state,N);
  const rot=parse(HOLD[s[state.indexOf(start)]],3), /* face where that colour belongs */
    r=applyAll(solved(3),3,rot); /* r[pos]=old face now at pos */
  const inv=[];for(let f=0;f<6;f++)inv[r[f*9+4]]=f;
  const v=virtual3(s,N);
  if(N===2){for(let f=0;f<6;f++)v[f*9+4]=f}
  const held=applyAll(v,3,rot).map(x=>inv[x]);
  let cube=toCubie(held);
  if(N===2){cube.ep=solvedCubie().ep;cube.eo=solvedCubie().eo}else checkCubie(cube);
  const out=[],stages=[];
  const step=(name,help,macros,goal)=>{let res;try{res=search(cube,macros,goal)}catch(e){throw new Error(e.message+': '+name)}cube=res.cube;if(res.moves.length){stages.push({name,help,from:out.length,to:out.length+res.moves.length});out.push(...res.moves)}};
  const all=MOVE18.map(m=>({a:[{f:m.f,d:0,p:m.p}],c:m.c}));
  const trig=[...["R U R'","R U' R'","R U2 R'","F' U F","F' U' F","F' U2 F"].flatMap(around),...Uturns()];
  const own=COLOR[start],top=COLOR[OPP(start)];
  const D=[4,5,6,7],CE=[4,5,6,7],CR=[4,5,6,7];
  if(['roux','zz','petrus','ortega'].includes(type)){
    if(N===2&&type!=='ortega')throw new Error('That method is for the 3x3. Pick Beginner or Ortega for 2x2');
    if(N===3&&type==='ortega')throw new Error('Ortega is a 2x2 method');
    let f=held.slice();if(N===2){const t=solved(3);CF.forEach(c=>c.forEach(x=>t[x]=f[x]));f=t}
    const state3=()=>{const x=toCubie(f);if(N===2){x.ep=solvedCubie().ep;x.eo=solvedCubie().eo}return x};
    const emit=(name,help,ms)=>{if(!ms.length)return;applyAll(f,3,ms);cube=state3();stages.push({name,help,from:out.length,to:out.length+ms.length});out.push(...ms)};
    const by=(name,help,macros,goal)=>emit(name,help,search(cube,macros,goal).moves);
    const set=(names)=>parse(names,3).length&&names.split(' ').map(n=>parse(n,3));
    const turns=faces=>faces.split(' ').flatMap(x=>[x,x+'2',x+"'"]).map(n=>parse(n,3));
    const have=[];
    const block=(name,help,pieces,moves)=>{have.push(...pieces);let ms;try{ms=meet(f,have,moves)}catch(e){throw new Error(e.message+' at '+name+' '+type)}emit(name,help,ms)};
    const corner=n=>CF[CORNERS.indexOf(n)],edge=n=>EF[EDGES.indexOf(n)],centre=n=>[FACES.indexOf(n)*9+4];
    const lastLayer=()=>{
      const f2lc=[4,5,6,7],f2le=[4,5,6,7,8,9,10,11];
      const keep=x=>f2lc.every(p=>x.cp[p]===p&&!x.co[p])&&f2le.every(p=>x.ep[p]===p&&!x.eo[p]);
      const key=x=>x.cp.join()+x.co.join()+x.ep.join()+x.eo.join();
      const base=x=>keep(x)&&[0,1,2,3].every(i=>!x.eo[i]&&!x.co[i]);
      const perm=x=>[0,1,2].every(i=>(x.cp[i+1]-x.cp[i]+4)%4===1);
      by(`${top} cross`,"F R U R' U' F' until the top shows a plus.",[...around("F R U R' U' F'"),...Uturns()],{key,test:x=>keep(x)&&[0,1,2,3].every(i=>!x.eo[i])});
      by('Orient the last layer',"Sune: R U R' U R U2 R'.",[...around("R U R' U R U2 R'"),...Uturns()],{key,test:base});
      by('Place the last corners',"R' F R' B2 R F' R' B2 R2.",[...around("R' F R' B2 R F' R' B2 R2"),...Uturns()],{key,test:x=>base(x)&&perm(x)});
      by('Finish',"R U' R U R U R U' R' U' R2.",[...around("R U' R U R U R U' R' U' R2"),...Uturns()],{key,test:x=>base(x)&&x.cp.every((v,i)=>v===i)&&x.ep.every((v,i)=>v===i)});
    };
    if(type==='roux'){
      const fb=turns('U R F D L B');
      block('First block: bottom left edge','Start the 1x2x3 block on the left.',[edge('DL'),centre('L')],fb);
      block('First block: back pair','Add the back-left corner and edge.',[corner('DBL'),edge('BL')],fb);
      block('First block: front pair','Complete the left block.',[corner('DLF'),edge('FL')],fb);
      const sb=[...turns('U R M'),...['r',"r'",'r2'].map(n=>parse(n,3))];
      block('Second block: bottom right edge','Keep the left block; use R, r, M and U.',[edge('DR'),centre('R')],sb);
      block('Second block: back pair','Add the back-right pair.',[corner('DRB'),edge('BR')],sb);
      block('Second block: front pair','Complete the right block.',[corner('DFR'),edge('FR')],sb);
      by('Top corners (CMLL)','Solve the four top corners and ignore the middle slice.',[...around("R U R' U R U2 R'"),...around("R' F R' B2 R F' R' B2 R2"),...Uturns()],{key:x=>x.cp.join()+x.co.join(),c:[0,1,2,3,4,5,6,7]});
      const every=[...CF,...EF,...[0,1,2,3,4,5].map(i=>[i*9+4])];
      emit('Last six edges','Only M and U moves.',meet(f,every,turns('U M')));
    }else if(type==='zz'){
      emit('EOLine','Orient all 12 edges and place the front and back bottom edges.',eoline(cube));
      const m=turns('U R L');
      block('Left block: bottom edge','Only R, U and L from now on.',[edge('DF'),edge('DB'),edge('DL'),centre('D'),centre('L')],m);
      block('Left block: back pair','',[corner('DBL'),edge('BL')],m);
      block('Left block: front pair','',[corner('DLF'),edge('FL')],m);
      block('Right block: bottom edge','',[edge('DR'),centre('R')],m);
      block('Right block: back pair','',[corner('DRB'),edge('BR')],m);
      block('Right block: front pair','',[corner('DFR'),edge('FR')],m);
      lastLayer();
    }else if(type==='petrus'){
      const all=turns('U R F D L B');
      block('2x2x2: first edge','Build a small block at the bottom back left.',[edge('DL'),centre('D'),centre('L')],all);
      block('2x2x2: corner and second edge','',[corner('DBL'),edge('DB')],all);
      block('2x2x2: third edge','',[edge('BL'),centre('B')],all);
      const urf=turns('U R F');
      block('Grow to 2x2x3','Extend the block to the front using U, R and F.',[corner('DLF'),edge('DF'),edge('FL')],urf);
      by('Fix flipped edges','After this only R and U are needed.',[...turns('U R'),...["F' U F","F' U' F","F' U2 F"].map(n=>parse(n,3))].map(macro),{key:x=>x.eo.join(),test:x=>x.eo.every(v=>!v)});
      const ru=turns('U R');
      block('Finish two layers: bottom edge','Only R and U.',[edge('DR'),centre('R')],ru);
      block('Finish two layers: back pair','',[corner('DRB'),edge('BR')],ru);
      block('Finish two layers: front pair','',[corner('DFR'),edge('FR')],ru);
      lastLayer();
    }else{
      const low=[4,5,6,7];
      by('One face on the bottom','Get the four stickers down; sides need not match yet.',MOVE18.map(m=>({a:[{f:m.f,d:0,p:m.p}],c:m.c})),{key:x=>low.map(p=>{const i=x.cp.indexOf(p);return i*3+x.co[i]}).join(),test:x=>[4,5,6,7].every(i=>x.cp[i]>=4&&!x.co[i])});
      const flat=x=>[4,5,6,7].every(i=>x.cp[i]>=4&&!x.co[i]);
      by('Orient the top face',"Use Sune and U turns.",[...around("R U R' U R U2 R'"),...Uturns()],{key:x=>x.cp.join()+x.co.join(),test:x=>flat(x)&&x.co.every(v=>!v)});
      by('Swap both layers','Half turns of the sides plus U and D.',['U',"U'",'U2','D',"D'",'D2','R2','F2'].map(n=>macro(parse(n,3))),{key:x=>x.cp.join()+x.co.join(),c:[0,1,2,3,4,5,6,7]});
    }
    return done();
  }
  if(N===3){
    const solvedE=[];
    for(const p of CE){solvedE.push(p);step(`${own[0].toUpperCase()+own.slice(1)} cross: edge ${solvedE.length}`,`Bring one ${own} edge down so its side colour matches the centre next to it.`,all,{e:solvedE.slice()})}
  }
  const cs=[],es=N===3?CE.slice():[];
  const slot={4:8,5:9,6:10,7:11};
  if(N===3&&type==='cfop'){
    for(const p of [4,5,6,7]){cs.push(p);es.push(slot[p]);step(`F2L pair ${cs.length}`,'Pair a corner with its edge on top, then insert both together.',trig,{c:cs.slice(),e:es.slice()})}
  }else{
    for(const p of CR){cs.push(p);step(`${own} corner ${cs.length}`,`Place the corner under its home, then repeat a short insert trigger.`,trig,{c:cs.slice(),e:es.slice()})}
    if(N===3){
      const ins=[...around("U R U' R' U' F' U F"),...around("U' L' U L U F U' F'"),...Uturns()];
      for(const p of [8,9,10,11]){es.push(p);step(`Middle layer edge ${es.length-4}`,'Line the edge up with its centre, then insert it left or right.',ins,{c:cs.slice(),e:es.slice()})}
    }
  }
  const lastKey=x=>N===2?x.cp.join()+x.co.join():x.cp.join()+x.co.join()+x.ep.join()+x.eo.join();
  const f2lc=[4,5,6,7],f2le=N===3?[4,5,6,7,8,9,10,11]:[];
  if(N===3)step(`${top} cross`,"Use F R U R' U' F' until the top shows a plus shape.",[...around("F R U R' U' F'"),...Uturns()],{key:x=>x.eo.slice(0,4).join()+x.ep.join(),test:x=>[0,1,2,3].every(i=>!x.eo[i])&&f2lc.every(p=>x.cp[p]===p&&!x.co[p])&&f2le.every(p=>x.ep[p]===p&&!x.eo[p])});
  const base=x=>f2lc.every(p=>x.cp[p]===p&&!x.co[p])&&f2le.every(p=>x.ep[p]===p&&!x.eo[p])&&[0,1,2,3].every(i=>(N===2||!x.eo[i])&&!x.co[i]);
  step(`Turn the ${top} side up`,"Sune: R U R' U R U2 R'.",[...around("R U R' U R U2 R'"),...Uturns()],{key:lastKey,test:base});
  const corners=x=>[0,1,2].every(i=>(x.cp[i+1]-x.cp[i]+4)%4===1);
  step('Place the last corners',"Corner swap: R' F R' B2 R F' R' B2 R2.",[...around("R' F R' B2 R F' R' B2 R2"),...Uturns()],{key:lastKey,test:x=>base(x)&&corners(x)});
  step('Finish',"Edge cycle: R U' R U R U R U' R' U' R2.",[...around("R U' R U R U R U' R' U' R2"),...Uturns()],{key:lastKey,test:x=>base(x)&&x.cp.every((v,i)=>v===i)&&(N===2||x.ep.every((v,i)=>v===i))});
  return done();
  function done(){
  /* map held-frame moves back to the cube as shown */
  const moves=out.map(m=>({f:r[m.f*9+4],d:m.d,p:m.p}));
  const front=COLOR[state[r[2*9+4]*N*N+(N%2?(N*N-1)/2:0)]];
  return {moves,held:out,rot:[0,1,2,3,4,5].map(f=>r[f*9+4]),stages,hold:`Hold the cube with ${own} on the bottom${N%2?` and ${front} facing you`:''}.`};
  }
}
G.Cube={solve3,toCubie,FACES,NRM,COLOR,geo,solved,apply,applyAll,inverse,parse,simplify,moveName,scramble,solve,method,normalize,init,facelets};
})(typeof self!=='undefined'?self:globalThis);
