/* One adapter per puzzle family: state, moves, geometry and turning, so the screen code stays generic. */
(()=>{
const C=Cube,P=Poly,hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const BLACK=[.035,.035,.045];
const THICK=[.62,.82,1.02,1.5,1.3,1.12]; /* mirror cube layer size per home face */
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s],sub=(a,b)=>add(a,mul(b,-1));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>mul(a,1/(Math.hypot(...a)||1));
function mesher(){
  const p=[],n=[],c=[],tags=[],quads=[];
  return {p,n,c,tags,quads,
    poly(pts,normal,col,tag){for(let i=1;i+1<pts.length;i++)for(const v of [pts[0],pts[i],pts[i+1]]){p.push(...v);n.push(...normal);c.push(...col);tags.push(tag)}}};
}
const shrink=(pts,gap)=>{const m=mul(pts.reduce(add,[0,0,0]),1/pts.length);return pts.map(v=>{const d=sub(m,v),l=Math.hypot(...d)||1;return add(v,mul(d,Math.min(.5,gap/l)))})};

function cube(id,theme){
  const mirror=id.startsWith('m-')?id.slice(2):null,N=mirror?3:+id;
  const name=m=>{if(N===3&&m.d===1){const L={4:'M',1:'M',3:'E',0:'E',2:'S',5:'S'}[m.f],flip=m.f===1||m.f===0||m.f===5,p=flip?4-m.p:m.p;return L+(p===2?'2':p===3?"'":'')}return C.moveName(m)};
  return {kind:'cube',N,mirror,size:mirror?3.3:2.75,view:[-.65,.5],
    solved:()=>C.solved(N),valid:s=>s.length===6*N*N,
    apply:(s,m)=>{C.apply(s,N,m)},inverse:m=>({f:m.f,d:m.d,p:4-m.p}),name,same:(a,b)=>a.f===b.f&&a.d===b.d&&a.p===b.p,
    scramble:()=>C.scramble(N),
    anim:m=>{const n=C.NRM[m.f],lv=N-1-2*m.d;return [{axis:n,angle:-(m.p===3?-1:m.p)*Math.PI/2,has:q=>q[0]*n[0]+q[1]*n[1]+q[2]*n[2]===lv}]},
    colors:()=>theme(),
    build(state,pal){
      const g=C.geo(N),M=mesher(),S=3/N,cubes=new Map();
      g.pos.forEach((pos,i)=>{const f=g.nrm[i],q=pos.map((v,k)=>v-C.NRM[f][k]),key=q.join();if(!cubes.has(key))cubes.set(key,{q,st:[]});cubes.get(key).st.push([f,i])});
      const cols=pal.map(hex),metalCol=mirror==='gold'?[.93,.72,.28]:[.8,.83,.88];
      const face=(lo,hi,f,inset,lift)=>{const n=C.NRM[f],a=n.findIndex(v=>v),u=(a+1)%3,w=(a+2)%3,x=(n[a]>0?hi[a]:lo[a])+n[a]*lift;
        return [[0,0],[1,0],[1,1],[0,1]].map(([s,t])=>{const v=[0,0,0];v[a]=x;v[u]=s?hi[u]-inset:lo[u]+inset;v[w]=t?hi[w]-inset:lo[w]+inset;return v})};
      for(const {q,st} of cubes.values()){
        let lo=q.map(v=>(v-1)/2*S),hi=q.map(v=>(v+1)/2*S);
        if(mirror){lo=[-.5,-.5,-.5];hi=[.5,.5,.5];for(const [,i] of st){const n=g.nrm[i],a=C.NRM[n].findIndex(v=>v),t=THICK[state[i]];if(C.NRM[n][a]>0){lo[a]=.5;hi[a]=.5+t}else{hi[a]=-.5;lo[a]=-.5-t}}}
        const gap=S*(mirror?.02:.012),l=lo.map(v=>v+gap),h=hi.map(v=>v-gap);
        for(let f=0;f<6;f++)M.poly(face(l,h,f,0,0),C.NRM[f],BLACK,q);
        for(const [f,i] of st){const c=face(l,h,f,mirror?.035:S*.07,.004);M.poly(c,C.NRM[f],mirror?metalCol:cols[state[i]],q);M.quads.push({i,n:C.NRM[f],pts:c,q,f})}
      }
      return M;
    }};
}
function poly(id,theme){
  const Z=P.get(id);
  const mega=id==='megaminx'||id==='kilominx';
  const colors=()=>mega?Z.colors:id==='pyraminx'?[3,1,5,2].map(i=>theme()[i]):theme();
  return {kind:'poly',id,Z,size:Z.size,view:Z.view,colors,
    solved:()=>P.solvedState(Z),valid:s=>s.length===Z.stickers.length,
    apply:(s,m)=>{P.applyMove(Z,s,m)},inverse:m=>Z.moves[m].inv,name:m=>Z.moves[m].name,same:(a,b)=>a===b,
    scramble:()=>P.scramble(id),
    anim:m=>{const v=Z.moves[m],set=new Set(v.sel);return [{axis:v.axis,angle:v.ang,has:i=>set.has(i)}]},
    build(state,pal){
      const M=mesher(),cols=pal.map(hex),gap=mega?.016:.028;
      Z.stickers.forEach((s,i)=>{
        M.poly(s.poly,s.n,BLACK,i);
        const top=shrink(s.poly,gap).map(v=>add(v,mul(s.n,.006)));M.poly(top,s.n,cols[state[i]],i);M.quads.push({i,n:s.n,pts:top,c:s.c});
        /* dark inner body so a turning layer does not look hollow */
        const low=s.poly.map(v=>mul(v,.55));M.poly(low,s.n,BLACK,i);
      });
      return M;
    }};
}
function sq1(theme){
  const S=P.sq,H=1.05,R=Math.PI/180;
  const col=a=>theme(); /* side colour from the home angle */
  const sideOf=deg=>{const k=((Math.round(deg/90)%4)+4)%4;return [1,2,4,5][k]};
  /* top and bottom are drawn 15 degrees either way, so both line up as a square and a slice is an exact half turn */
  const shift=l=>l===0?15:-15;
  /* home angle of each piece in the solved puzzle */
  const home={};for(const [arr,l] of [[S.TOP,0],[S.BOT,1]])arr.forEach((id,i)=>{(home[id]=home[id]||{l,slots:[]}).slots.push(i)});
  const mid=id=>{const h=home[id];return -90+30*(h.slots[0])+15*h.slots.length};
  const piecePoints=(id,centre)=>{ /* outline in the layer plane, around angle "centre" */
    const P2=(off,r)=>{const a=(centre+off)*R;return [Math.cos(a)*r,Math.sin(a)*r]},e=H/Math.cos(15*R);
    return S.isCorner(id)?[[0,0],P2(-30,e),P2(0,H*Math.SQRT2),P2(30,e)]:[[0,0],P2(-15,e),P2(15,e)]};
  return {kind:'sq1',size:2.5,view:[-.55,.62],colors:()=>theme(),
    solved:S.solved,valid:s=>s.length===25,
    apply:(s,m)=>{const t=S.apply([...s],m);t.forEach((v,i)=>s[i]=v)},
    inverse:S.inverse,name:S.name,same:(a,b)=>!!a.s===!!b.s&&a.l===b.l&&(a.k-b.k)%12===0,
    scramble:()=>S.scramble(),canSlice:S.canSlice,
    anim:m=>{if(m.s)return [{axis:[1,0,0],angle:Math.PI,has:t=>t.x>0}];
      /* slot angles grow from +x toward +z, which is a negative turn about +y */
      return [{axis:[0,1,0],angle:-m.k*30*R,has:t=>t.l===m.l}]},
    /* a swipe turns a layer to its next position that does not block the slice, or slices the right half */
    turns:(qd,state)=>{const out=[],t=qd.t,still=[0,0,0];
      if(t.l<2)for(const dir of [1,-1]){let k=dir;while(Math.abs(k)<12&&!S.canSlice(S.apply([...state],{l:t.l,k})))k+=dir;
        out.push({m:{l:t.l,k},axis:[0,1,0],ang:-dir*30*R,pivot:still,spin:true})}
      if(t.x>0)out.push({m:{s:1},axis:[1,0,0],ang:Math.PI,pivot:still,half:true,spin:true});
      return out},
    build(state,pal){
      const M=mesher(),cols=pal.map(hex);
      const prism=(pts,y0,y1,tag,topCol,sides,isOuter=i=>i>0&&i<pts.length-1)=>{
        const at=(q,y)=>[q[0],y,q[1]],top=pts.map(q=>at(q,y1)),bot=pts.map(q=>at(q,y0));
        M.poly(top,[0,1,0],BLACK,tag);M.poly(bot,[0,-1,0],BLACK,tag);
        pts.forEach((a,i)=>{const b=pts[(i+1)%pts.length],outer=isOuter(i);
          let n=unit([b[1]-a[1],0,a[0]-b[0]]);const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;if(n[0]*mx+n[2]*mz<0)n=mul(n,-1);
          const face=[at(a,y0),at(b,y0),at(b,y1),at(a,y1)];M.poly(face,n,BLACK,tag);
          if(outer){M.poly(shrink(face,.05).map(v=>add(v,mul(n,.006))),n,cols[sides(i)],tag);M.quads.push({i:0,n,pts:face,t:tag})}});
        for(const [face,n,c] of [[top,[0,1,0],topCol[0]],[bot,[0,-1,0],topCol[1]]])if(c!==null){M.poly(shrink(face,.06).map(v=>add(v,mul(n,.006))),n,cols[c],tag);M.quads.push({i:0,n,pts:face,t:tag})}
      };
      for(let l=0;l<2;l++){const b=l*12,done=new Set();
        for(let i=0;i<12;i++){const id=state[b+i];if(done.has(id))continue;done.add(id);
          let first=i;if(state[b+((i+11)%12)]===id)first=(i+11)%12;
          const slot=-90+30*first+15*(S.isCorner(id)?2:1),x=Math.cos(slot*R),centre=slot+shift(l);
          const h=home[id],own=h.l===0?0:3;
          const flipped=h.l!==l; /* a piece that moved to the other layer is upside down */
          const sides=k=>{const off=S.isCorner(id)?(k===1?-15:15):0;return sideOf(mid(id)+shift(h.l)+(flipped?-off:off))};
          const y=l===0?[.35,1.05]:[-1.05,-.35];
          prism(piecePoints(id,centre),y[0],y[1],{l,x},l===0?[own,null]:[null,own],sides);
        }}
      /* middle layer: two halves, one turns over on every slice */
      for(const half of [1,-1]){const flip=half===1&&state[24],side=half===1?(flip?[2,1,5]:[5,1,2]):[2,4,5];
        const pts=half===1?[[0,-H],[H,-H],[H,H],[0,H]]:[[0,H],[-H,H],[-H,-H],[0,-H]];
        prism(pts,-.33,.33,{l:2,x:half},[null,null],k=>side[k],k=>k<3);
      }
      return M;
    }};
}
/* Yoshimoto cube: a cube made of a star and a hollow shell; the shell turns into a second star */
function yoshi(theme){
  const M2=()=>mesher();
  return {kind:'toy',id:'yoshi',size:3.3,view:[-.6,.45],colors:()=>theme(),
    solved:()=>[0],valid:s=>s.length===1,apply:()=>{},inverse:m=>m,name:()=>'',same:()=>false,scramble:()=>[],anim:()=>[],
    build(state,pal,t=state[0]){
      const M=M2(),cols=pal.map(hex),gold=[.95,.74,.22],silver=cols[1];
      const split=Math.min(1,t),turn=Math.max(0,t-1);
      for(const sx of [1,-1])for(const sy of [1,-1])for(const sz of [1,-1]){
        const s=[sx,sy,sz];
        for(const half of [0,1]){ /* 0: inner pyramids (first star), 1: outer pyramids (shell) */
          let off=[0,(half?-1:1)*1.45*split,0];
          if(half){const bulge=Math.sin(Math.PI*turn)*.9;off=add(off,mul(s,-turn+bulge))}
          const apex=add(mul(s,.5),off);
          for(let a=0;a<3;a++){
            const u=(a+1)%3,w=(a+2)%3,x=half?s[a]:0;
            const base=[[0,0],[1,0],[1,1],[0,1]].map(([i,j])=>{const v=[0,0,0];v[a]=x;v[u]=i*s[u];v[w]=j*s[w];return add(v,off)});
            const colour=half?silver:gold;
            const facet=pts=>{let n=unit(cross(sub(pts[1],pts[0]),sub(pts[2],pts[0])));
              const inside=add(mul(base.reduce(add,[0,0,0]),.2),mul(apex,.2)),m=mul(pts.reduce(add,[0,0,0]),1/pts.length);
              if(n[0]*(m[0]-inside[0])+n[1]*(m[1]-inside[1])+n[2]*(m[2]-inside[2])<0)n=mul(n,-1);
              M.poly(pts,n,BLACK,0);M.poly(shrink(pts,.025).map(v=>add(v,mul(n,.004))),n,colour,0)};
            facet(base);base.forEach((b,i)=>facet([b,base[(i+1)%4],apex]));
          }
        }
      }
      return M;
    }};
}

/* ---------- shape mods: a 3x3 mechanism set crooked inside a cube ---------- */
const E=Extra,DEG=Math.PI/180;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const spin=(v,axis,t)=>{const c=Math.cos(t),s=Math.sin(t),x=cross(axis,v),k=dot(axis,v)*(1-c);return [0,1,2].map(i=>v[i]*c+x[i]*s+axis[i]*k)};
const MODS={fisher:{turn:[[1,45]]},windmill:{turn:[[1,27]]},axis:{turn:[[1,45],[0,33]]},ghost:{turn:[[1,21],[0,14],[2,9]],off:[.07,-.05,.04],silver:true}};
const clipHalf=(poly,n,d)=>{const out=[];poly.forEach((a,i)=>{const b=poly[(i+1)%poly.length],x=dot(a,n)-d,y=dot(b,n)-d;if(x<=1e-9)out.push(a);if(x*y<-1e-12)out.push(add(a,mul(sub(b,a),x/(x-y))))});return out};
function solid(planes){
  return planes.map((P,i)=>{const n=P.n,u=unit(cross(n,Math.abs(n[0])<.9?[1,0,0]:[0,1,0])),v=cross(n,u),o=mul(n,P.d);
    let f=[[1,1],[-1,1],[-1,-1],[1,-1]].map(([a,b])=>add(o,add(mul(u,9*a),mul(v,9*b))));
    planes.forEach((q,j)=>{if(j!==i&&f.length)f=clipHalf(f,q.n,q.d)});
    let size=0;for(let k=1;k+1<f.length;k++)size+=Math.hypot(...cross(sub(f[k],f[0]),sub(f[k+1],f[0])));
    return size>2e-3?{pts:f,n,outer:P.face}:null}).filter(Boolean);
}
function mod(id,theme){
  const def=MODS[id],Q=v=>def.turn.reduce((p,[a,deg])=>{const n=[0,0,0];n[a]=1;return spin(p,n,deg*DEG)},v);
  const unQ=v=>def.turn.slice().reverse().reduce((p,[a,deg])=>{const n=[0,0,0];n[a]=1;return spin(p,n,-deg*DEG)},v);
  const off=def.off||[0,0,0],CUT=.34;
  const shell=C.NRM.map((e,face)=>{const n=unQ(e);return {n,d:1-dot(n,off),face}});
  const pieces=E.PIECES.map(h=>{const planes=[...shell];for(let a=0;a<3;a++){const n=[0,0,0];n[a]=1;const m=mul(n,-1);
    if(h[a]===1)planes.push({n:m,d:-CUT});else if(h[a]===-1)planes.push({n,d:-CUT});else planes.push({n,d:CUT},{n:m,d:CUT})}
    return solid(planes)});
  const name=m=>{if(m.d===1){const L={4:'M',1:'M',3:'E',0:'E',2:'S',5:'S'}[m.f],flip=m.f===1||m.f===0||m.f===5,p=flip?4-m.p:m.p;return L+(p===2?'2':p===3?"'":'')}return C.moveName(m)};
  const pivot=Q(off),angle=p=>-(p===3?-1:p)*Math.PI/2,inLayer=(q,m)=>dot(q,C.NRM[m.f])===1-m.d;
  return {kind:'mod',id,size:3.3,view:[-.65,.5],colors:()=>theme(),shine:!!def.silver,
    solved:E.modSolved,valid:s=>s.length===26&&[...s].every(v=>v<24),
    apply:(s,m)=>{E.modApply(s,m)},inverse:m=>({f:m.f,d:m.d,p:4-m.p}),name,same:(a,b)=>a.f===b.f&&a.d===b.d&&a.p===b.p,
    scramble:()=>C.scramble(3),
    anim:m=>[{axis:Q(C.NRM[m.f]),angle:angle(m.p),pivot,has:q=>inLayer(q,m)}],
    turns:qd=>{const out=[];for(let f=0;f<6;f++)for(const d of [0,1])if(d===0||f<3)for(const p of [1,3]){const m={f,d,p};if(inLayer(qd.q,m))out.push({m,axis:Q(C.NRM[f]),ang:angle(p),pivot})}return out},
    build(state,pal){
      const M=mesher(),cols=pal.map(hex),silver=[.8,.83,.88];
      pieces.forEach((faces,i)=>{const R=E.ROT[state[i]],q=E.rmul(R,E.PIECES[i]),at=v=>Q(add(E.rmul(R,v),off)),dir=n=>Q(E.rmul(R,n));
        for(const f of faces){const pts=f.pts.map(at),n=dir(f.n);M.poly(pts,n,BLACK,q);
          if(f.outer!==undefined){const top=shrink(pts,def.silver?.03:.045).map(v=>add(v,mul(n,.005)));M.poly(top,n,def.silver?silver:cols[f.outer],q);M.quads.push({i,n,pts:top,q,c:mul(top.reduce(add,[0,0,0]),1/top.length)})}}});
      return M;
    }};
}
/* ---------- Rubik's Clock ---------- */
function clock(theme){
  const name=m=>`${E.CLOCK_NAMES[m.i]} ${Math.abs(m.k)}${m.k>0?'+':'-'}`;
  return {kind:'clock',size:1.9,view:[0,0],colors:()=>theme(),
    solved:()=>new Array(18).fill(0),
    valid:s=>{if(s.length!==18)return false;try{E.clockSolve([...s]);return true}catch{return false}},
    apply:(s,m)=>{E.clockApply(s,m)},inverse:m=>({i:m.i,k:-m.k}),name,same:(a,b)=>a.i===b.i&&(a.k-b.k)%12===0,
    scramble:()=>E.CLOCK_NAMES.map((_,i)=>({i,k:(Math.random()*12|0)-5})).filter(m=>m.k),
    anim:()=>[],
    build(state,pal,a0){
      const M=mesher(),cols=pal.map(hex),ink=[.08,.09,.14];
      for(const side of [1,-1]){
        const back=side<0,at=(u,w,h)=>[back?-u:u,w,side*(.1+h)],n=[0,0,side];
        const shape=(pts,h,col)=>M.poly(pts.map(([u,w])=>at(u,w,h)),n,col,0);
        const disc=(u,w,r,h,col,k=28)=>shape(Array.from({length:k},(_,i)=>[u+Math.cos(i/k*2*Math.PI)*r,w+Math.sin(i/k*2*Math.PI)*r]),h,col);
        shape([[-1.6,-1.6],[1.6,-1.6],[1.6,1.6],[-1.6,1.6]],0,BLACK);
        for(let d=0;d<9;d++){const u=(d%3-1)*1.02,w=(1-(d/3|0))*1.02,k=d+(back?9:0),a=(state[k]+(a0?E.CLOCK[a0.m.i][k]*a0.m.k*a0.angle:0))*Math.PI/6;
          disc(u,w,.47,.01,back?cols[0]:cols[5]);
          M.quads.push({i:k,n,pts:[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(([x,y])=>at(u+x,w+y,.04))});
          for(let t=0;t<12;t++)disc(u+Math.sin(t*Math.PI/6)*.39,w+Math.cos(t*Math.PI/6)*.39,t?.018:.045,.02,t?(back?ink:cols[0]):cols[1],8);
          const dir=[Math.sin(a),Math.cos(a)],per=[dir[1],-dir[0]],P2=(x,y)=>[u+dir[0]*x+per[0]*y,w+dir[1]*x+per[1]*y];
          shape([P2(-.05,.07),P2(.34,0),P2(-.05,-.07)],.03,back?ink:cols[3]);disc(u,w,.07,.035,cols[1],12)}
        for(const u of [-.51,.51])for(const w of [-.51,.51])disc(u,w,.09,.03,[.95,.74,.22],12);
      }
      return M;
    }};
}
/* ---------- Rubik's Snake ---------- */
function snake(theme){
  const flat=v=>spin(v,[0,0,1],Math.PI/12);
  let centre=[0,0,0];
  const Z={kind:'snake',size:6,view:[-.25,.35],colors:()=>theme(),
    solved:E.snakeSolved,valid:s=>s.length===23&&E.snakeFits([...s]),
    apply:(s,m)=>{E.snakeApply(s,m)},can:(s,m)=>E.snakeFits(E.snakeApply([...s],m)),
    inverse:m=>({j:m.j,k:-m.k}),name:m=>`joint ${m.j+1} ${m.k===2||m.k===-2?'180°':m.k>0?'+90°':'-90°'}`,same:(a,b)=>a.j===b.j&&(a.k-b.k)%4===0,
    scramble:()=>E.snakeScramble(),
    anim:(m,state)=>{const w=E.snakeCells(state)[m.j];return [{axis:flat(w.b),angle:m.k*Math.PI/2,pivot:sub(flat(add(w.pos,mul(w.b,.5))),centre),has:i=>i>m.j}]},
    turns:(qd,state)=>{const j=Math.max(0,qd.i-1),w=E.snakeCells(state)[j],pivot=sub(flat(add(w.pos,mul(w.b,.5))),centre);
      return [1,-1].map(k=>({m:{j,k},axis:flat(w.b),ang:k*Math.PI/2,pivot}))},
    build(state,pal){
      const M=mesher(),cols=pal.map(hex),cells=E.snakeCells(state);
      centre=flat(mul(cells.reduce((t,w)=>add(t,w.pos),[0,0,0]),1/24));
      let radius=2;
      cells.forEach((w,i)=>{
        const a=mul(w.a,.5),b=mul(w.b,.5),side=mul(cross(w.a,w.b),.5),col=cols[i%2?2:0];
        const tri=[add(a,b),sub(a,b),sub(b,a)],at=(v,z)=>sub(flat(add(w.pos,add(v,mul(side,z)))),centre);
        const inside=at(mul(tri.reduce(add,[0,0,0]),1/3),0);
        const face=pts=>{radius=Math.max(radius,...pts.map(v=>Math.hypot(...v)));let n=unit(cross(sub(pts[1],pts[0]),sub(pts[2],pts[0])));
          if(dot(n,sub(pts[0],inside))<0)n=mul(n,-1);M.poly(pts,n,BLACK,i);const top=shrink(pts,.06).map(v=>add(v,mul(n,.006)));M.poly(top,n,col,i);M.quads.push({i,n,pts:top})};
        face(tri.map(v=>at(v,1)));face(tri.map(v=>at(v,-1)));
        tri.forEach((v,k)=>{const u=tri[(k+1)%3];face([at(v,1),at(u,1),at(u,-1),at(v,-1)])});
      });
      this.size=Math.max(3,radius*1.12);
      return M;
    }};
  return Z;
}
/* ---------- infinity cube: eight blocks that fold round and round ---------- */
function infinity(theme){
  const Y=[0,1,0];
  return {kind:'toy',id:'infinity',size:2.7,view:[-.7,.55],colors:()=>theme(),
    solved:()=>[0],valid:s=>s.length===1,apply:()=>{},inverse:m=>m,name:()=>'',same:()=>false,scramble:()=>[],anim:()=>[],
    build(state,pal,t=0){
      const M=mesher(),cols=pal.map(hex),inside=[[.95,.74,.22],[.6,.35,.85],[.1,.75,.8]];
      const blocks=[];for(const x of [-.5,.5])for(const y of [-.5,.5])for(const z of [-.5,.5])blocks.push({p:[x,y,z],home:[x,y,z],axes:[[1,0,0],[0,1,0],[0,0,1]]});
      const steps=Math.ceil(t-1e-9);
      for(let k=0;k<steps;k++){const part=Math.min(1,t-k),a=k%4<2?0:2,fold=k%2===1;
        for(const b of blocks){if(fold?Math.abs(b.p[a])<1:b.p[1]<0)continue;
          const s=Math.sign(b.p[a]),e=[0,0,0];e[a]=s;const axis=cross(Y,e),pivot=[0,fold?-1:0,0];pivot[a]=s;
          b.p=add(pivot,spin(sub(b.p,pivot),axis,Math.PI*part));b.axes=b.axes.map(v=>spin(v,axis,Math.PI*part));
          if(part===1){b.p=b.p.map(v=>Math.round(v*2)/2);b.axes=b.axes.map(v=>v.map(Math.round))}}
        if(fold&&part===1)for(const b of blocks)b.p[1]+=1;
      }
      const mid=blocks.reduce((t2,b)=>add(t2,b.p),[0,0,0]).map(v=>v/8);
      for(const b of blocks)for(let a=0;a<3;a++)for(const s of [1,-1]){
        const n=mul(b.axes[a],s),u=b.axes[(a+1)%3],w=b.axes[(a+2)%3],o=add(sub(b.p,mid),mul(n,.49));
        const pts=[[1,1],[-1,1],[-1,-1],[1,-1]].map(([i,j])=>add(o,add(mul(u,.49*i),mul(w,.49*j))));
        const outer=b.home[a]*s>0,face=a===1?(s>0?0:3):a===0?(s>0?1:4):(s>0?2:5);
        M.poly(pts,n,BLACK,0);M.poly(shrink(pts,.07).map(v=>add(v,mul(n,.004))),n,outer?cols[face]:inside[a],0);
      }
      return M;
    }};
}
const NAMES={pyraminx:'Pyraminx',skewb:'Skewb',megaminx:'Megaminx',kilominx:'Kilominx',sq1:'Square-1',fisher:'Fisher cube',axis:'Axis cube',windmill:'Windmill cube',ghost:'Ghost cube',clock:"Rubik's Clock",snake:"Rubik's Snake",infinity:'Infinity cube',c123:'1x2x3',c223:'2x2x3 tower',c233:'2x3x3 domino',c133:'3x3x1 floppy',yoshi:'Yoshimoto star cube','m-gold':'Mirror cube, gold','m-silver':'Mirror cube, silver'};
const SPECIAL={sq1,yoshi,clock,snake,infinity};
window.PUZZLES={NAMES,make:(id,theme)=>SPECIAL[id]?SPECIAL[id](theme):MODS[id]?mod(id,theme):NAMES[id]&&!id.startsWith('m-')?poly(id,theme):cube(id,theme)};
})();
