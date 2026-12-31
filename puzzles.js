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
  const colors=()=>id==='megaminx'?Z.colors:id==='pyraminx'?[3,1,5,2].map(i=>theme()[i]):theme();
  return {kind:'poly',id,Z,size:Z.size,view:Z.view,colors,
    solved:()=>P.solvedState(Z),valid:s=>s.length===Z.stickers.length,
    apply:(s,m)=>{P.applyMove(Z,s,m)},inverse:m=>Z.moves[m].inv,name:m=>Z.moves[m].name,same:(a,b)=>a===b,
    scramble:()=>P.scramble(id),
    anim:m=>{const v=Z.moves[m],set=new Set(v.sel);return [{axis:v.axis,angle:v.ang,has:i=>set.has(i)}]},
    build(state,pal){
      const M=mesher(),cols=pal.map(hex),gap=id==='megaminx'?.016:.028;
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
    build(state,pal){
      const M=mesher(),cols=pal.map(hex);
      const prism=(pts,y0,y1,tag,topCol,sides,isOuter=i=>i>0&&i<pts.length-1)=>{
        const at=(q,y)=>[q[0],y,q[1]],top=pts.map(q=>at(q,y1)),bot=pts.map(q=>at(q,y0));
        M.poly(top,[0,1,0],BLACK,tag);M.poly(bot,[0,-1,0],BLACK,tag);
        pts.forEach((a,i)=>{const b=pts[(i+1)%pts.length],outer=isOuter(i);
          let n=unit([b[1]-a[1],0,a[0]-b[0]]);const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;if(n[0]*mx+n[2]*mz<0)n=mul(n,-1);
          const face=[at(a,y0),at(b,y0),at(b,y1),at(a,y1)];M.poly(face,n,BLACK,tag);
          if(outer)M.poly(shrink(face,.05).map(v=>add(v,mul(n,.006))),n,cols[sides(i)],tag)});
        for(const [face,n,c] of [[top,[0,1,0],topCol[0]],[bot,[0,-1,0],topCol[1]]])if(c!==null)M.poly(shrink(face,.06).map(v=>add(v,mul(n,.006))),n,cols[c],tag);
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
  return {kind:'yoshi',size:3.3,view:[-.6,.45],colors:()=>theme(),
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
const NAMES={pyraminx:'Pyraminx',skewb:'Skewb',megaminx:'Megaminx',sq1:'Square-1',c123:'1x2x3',c223:'2x2x3 tower',c233:'2x3x3 domino',c133:'3x3x1 floppy',yoshi:'Yoshimoto star cube','m-gold':'Mirror cube, gold','m-silver':'Mirror cube, silver'};
window.PUZZLES={NAMES,make:(id,theme)=>id==='sq1'?sq1(theme):id==='yoshi'?yoshi(theme):NAMES[id]&&!id.startsWith('m-')?poly(id,theme):cube(id,theme)};
})();
