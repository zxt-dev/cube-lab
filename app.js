(()=>{
const $=id=>document.getElementById(id),C=Cube;
const theme=()=>colors;let Z=null; /* current puzzle adapter */
const store={get(k,d){try{const v=localStorage.getItem('cl.'+k);return v===null?d:JSON.parse(v)}catch{return d}},set(k,v){try{localStorage.setItem('cl.'+k,JSON.stringify(v))}catch{}}};
const THEMES={Classic:['#ffffff','#c41e3a','#009e60','#ffd500','#ff6a13','#0051ba'],Bright:['#f8f9fa','#ff1744','#00e676','#ffea00','#ff9100','#2979ff'],Pastel:['#fdfcf7','#f28b95','#97d8a8','#fbe58a','#f8bb83','#93b7f0'],Neon:['#eaffff','#ff007f','#39ff14','#faff00','#ff8c00','#00c8ff'],'High contrast':['#ffffff','#d00000','#00a000','#ffee00','#ff77cc','#0030ff']};
let mirrorSaved=null,puzzle=store.get('puzzle','3'),N=3,mirror=null,state,colors=store.get('colors',THEMES.Classic.slice()),metal=store.get('metal',false);
let tab='play',player=null,queue=[],anim=null,hist=[],redo=[],paint=0,version=0;
const toast=(m,ms=2500)=>{$('toast').textContent=m;clearTimeout(toast.t);if(ms)toast.t=setTimeout(()=>$('toast').textContent='',ms)};

/* ---------- renderer ---------- */
const cv=$('gl'),gl=cv.getContext('webgl',{antialias:true,preserveDrawingBuffer:true});
if(!gl){document.body.textContent='This app needs WebGL, which is turned off in this browser.';return}
const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};
const pr=gl.createProgram();
gl.attachShader(pr,sh(gl.VERTEX_SHADER,`attribute vec3 p,n,c;attribute float mv;uniform mat4 V,P;uniform vec3 ax,piv;uniform float ang;varying vec3 vc,vn,vp;
void main(){vec3 x=p,m=n;if(mv>.5){float s=sin(ang),k=cos(ang);x-=piv;x=x*k+cross(ax,x)*s+ax*dot(ax,x)*(1.-k);x+=piv;m=m*k+cross(ax,m)*s+ax*dot(ax,m)*(1.-k);}
vec4 e=V*vec4(x,1.);vc=c;vn=mat3(V[0].xyz,V[1].xyz,V[2].xyz)*m;vp=e.xyz;gl_Position=P*e;}`));
gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,`precision mediump float;varying vec3 vc,vn,vp;uniform float shine;
void main(){vec3 n=normalize(vn),l=normalize(vec3(.3,.6,.75));float d=max(dot(n,l),0.);
float sp=pow(max(dot(reflect(-l,n),normalize(-vp)),0.),18.);float band=shine*.18*sin((vp.x+vp.y)*5.+n.x*6.);
gl_FragColor=vec4(vc*(.62+.45*d-shine*.12)+vc*band+sp*shine*.7,1.);}`));
gl.linkProgram(pr);gl.useProgram(pr);gl.enable(gl.DEPTH_TEST);
const attr=['p','n','c','mv'].map((a,i)=>{const l=gl.getAttribLocation(pr,a);gl.enableVertexAttribArray(l);return {l,b:gl.createBuffer(),size:i===3?1:3}});
const U=Object.fromEntries(['V','P','ax','piv','ang','shine'].map(n=>[n,gl.getUniformLocation(pr,n)]));
let mesh=null,dirty=true,yaw=-.65,pitch=.5,flagged=null,foldT=0,foldGoal=0;
const upload=(k,d)=>{gl.bindBuffer(gl.ARRAY_BUFFER,attr[k].b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.DYNAMIC_DRAW)};
function build(){
  const M=Z.build(state,Z.colors(),Z.kind==='toy'?foldT:undefined);
  upload(0,M.p);upload(1,M.n);upload(2,M.c);
  mesh={count:M.p.length/3,quads:M.quads,tags:M.tags};flagged=undefined;dirty=false;
}
function flag(){
  if(flagged===anim)return;flagged=anim;const turns=anim?Z.anim(anim.m,state):[];
  upload(3,Float32Array.from(mesh.tags,t=>turns.length&&turns[0].has(t)?1:0));
  anim&&(anim.turn=turns[0]);
}
const mat=()=>{const cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(pitch),sx=Math.sin(pitch);
  const m=[cy,sx*sy,-cx*sy,0, 0,cx,sx,0, sy,-sx*cy,cx*cy,0, 0,0,-11,1];
  if(!player||!player.rot)return m;
  /* turn the whole view so it matches how the method tells you to hold the cube */
  const R=Array(16).fill(0);R[15]=1;player.rot.forEach((old,pos)=>{for(let i=0;i<3;i++)for(let j=0;j<3;j++)R[j*4+i]+=C.NRM[pos][i]*C.NRM[old][j]/2});
  const out=Array(16).fill(0);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)out[c*4+r]+=m[k*4+r]*R[c*4+k];return out};
let proj,view;
function draw(){
  const d=Math.min(devicePixelRatio||1,2),w=cv.clientWidth*d|0,h=cv.clientHeight*d|0;
  if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
  if(dirty)build();
  const half=Z.size,a=w/h,f=11/half*Math.min(1,a);
  proj=[f/a,0,0,0, 0,f,0,0, 0,0,-1.02,-1, 0,0,-.5,0];view=mat();
  gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  flag();
  attr.forEach(x=>{gl.bindBuffer(gl.ARRAY_BUFFER,x.b);gl.vertexAttribPointer(x.l,x.size,gl.FLOAT,false,0,0)});
  gl.uniformMatrix4fv(U.V,false,view);gl.uniformMatrix4fv(U.P,false,proj);gl.uniform1f(U.shine,Z.mirror||Z.shine||metal?1:0);
  if(anim&&anim.turn){gl.uniform3fv(U.ax,anim.turn.axis);gl.uniform1f(U.ang,anim.angle*anim.turn.angle);gl.uniform3fv(U.piv,anim.turn.pivot||[0,0,0])}
  else{gl.uniform3fv(U.ax,[0,1,0]);gl.uniform1f(U.ang,0)}
  gl.drawArrays(gl.TRIANGLES,0,mesh.count);
}
/* ---------- move queue ---------- */
const DUR=[900,650,450,300,200,130,80,40,0,0],LABEL=['very slow','slow','relaxed','normal','quick','fast','faster','very fast','instant steps','turbo'];
let speed=store.get('speed',3);
function commit(item){document.dispatchEvent(new Event('cube:turn'));Z.apply(state,item.m);dirty=true;version++;store.set('state.'+puzzle,[...state]);item.done&&item.done()}
function push(m,done){queue.push({m,done})}
const save=()=>store.set('state.'+puzzle,[...state]);
function flush(){if(anim){commit(anim);anim=null}while(queue.length)commit(queue.shift())}
let last=performance.now();
function frame(t){
  const dt=Math.min(t-last,100);last=t;
  if(player&&player.playing&&!anim&&!queue.length){
    const k=speed===9?Math.max(1,Math.min(60,player.moves.length/300|0)):1;
    for(let i=0;i<k&&player.idx<player.moves.length;i++)stepForward();
    if(player.idx>=player.moves.length){player.playing=false;showPlayer()}
  }
  if(speed>=8){if(queue.length){while(queue.length)commit(queue.shift())}}
  else if(!anim&&queue.length){anim=queue.shift();anim.t=0;anim.angle=0}
  if(anim){anim.t+=dt;const k=Math.min(1,anim.t/(DUR[speed]||1));anim.angle=k*k*(3-2*k);if(k>=1){anim.angle=0;commit(anim);anim=null}}
  if(Z.kind==='toy'&&foldT!==foldGoal){const step=dt/((DUR[speed]||40)*3);foldT=foldT<foldGoal?Math.min(foldGoal,foldT+step):Math.max(foldGoal,foldT-step);dirty=true}
  draw();requestAnimationFrame(frame);
}
/* ---------- input ---------- */
const xf=v=>{const m=view,e=[0,1,2,3].map(r=>m[r]*v[0]+m[4+r]*v[1]+m[8+r]*v[2]+m[12+r]);
  const c=[0,1,3].map(r=>{const q=r;return proj[q]*e[0]+proj[4+q]*e[1]+proj[8+q]*e[2]+proj[12+q]*e[3]});
  return [(c[0]/c[2]+1)/2*cv.clientWidth,(1-c[1]/c[2])/2*cv.clientHeight,-e[2]]};
function pick(x,y){
  if(!mesh)return null;let best=null,bz=1e9;
  for(const qd of mesh.quads){const n=qd.n;if(view[2]*n[0]+view[6]*n[1]+view[10]*n[2]<=0)continue;
    const p=qd.pts.map(xf);let sign=0,inside=true;
    for(let k=0;k<p.length;k++){const a=p[k],b=p[(k+1)%p.length],s=Math.sign((b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]));if(s){if(sign&&s!==sign){inside=false;break}sign=s}}
    if(inside){const z=p.reduce((t,v)=>t+v[2],0)/p.length;if(z<bz){bz=z;best=qd}}}
  return best;
}
let drag=null;
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;drag={x,y,lx:x,ly:y,hit:anim||queue.length?null:pick(x,y),used:false,moved:false}};
cv.onpointermove=e=>{
  if(!drag)return;const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,dx=x-drag.x,dy=y-drag.y;
  if(Math.hypot(dx,dy)>10)drag.moved=true;
  if(drag.hit&&tab!=='paint'&&(Z.kind==='cube'||Z.kind==='poly'||Z.kind==='mod')){
    if(!drag.used&&Math.hypot(dx,dy)>18){drag.used=true;turnBySwipe(drag.hit,dx,dy)}
  }else if(drag.moved){yaw+=(x-drag.lx)*.01;pitch=Math.max(-1.5,Math.min(1.5,pitch+(y-drag.ly)*.01))}
  drag.lx=x;drag.ly=y;
};
cv.onpointerup=()=>{if(drag&&!drag.moved&&drag.hit&&Z.kind==='snake'&&tab!=='paint'){const j=Math.min(22,drag.hit.i);flush();userMove({j,k:1})}
  else if(drag&&!drag.moved&&drag.hit&&tab==='paint'&&(Z.kind==='cube'||Z.kind==='poly')){state[drag.hit.i]=paint;dirty=true;version++;closePlayer();save();counts()}drag=null};
cv.onpointercancel=()=>drag=null;
function turnBySwipe(qd,dx,dy){
  if(Z.kind==='mod'){const o=xf(qd.c);let best=null,score=0;
    for(const t of Z.turns(qd)){const d=qd.c.map((v,k)=>v-t.pivot[k]),p=xf(Poly.rotate(d,t.axis,t.ang*.15).map((v,k)=>v+t.pivot[k])),vx=p[0]-o[0],vy=p[1]-o[1],l=Math.hypot(vx,vy);if(l<2)continue;
      const sc=(vx*dx+vy*dy)/l/Math.hypot(dx,dy)+(t.m.d===0?.03:0);if(sc>score){score=sc;best=t.m}}
    if(best)userMove(best);return}
  if(Z.kind==='poly'){ /* pick the turn that would carry this sticker the way the finger went */
    const o=xf(qd.c);let best=-1,score=0;
    Z.Z.moves.forEach((m,i)=>{if(!m.sel.includes(qd.i)||m.p!==1&&m.p!==Z.Z.def.moves[m.base].order-1)return;const p=xf(Poly.rotate(qd.c,m.axis,m.ang*.15)),vx=p[0]-o[0],vy=p[1]-o[1],l=Math.hypot(vx,vy);if(l<1)return;
      const sc=(vx*dx+vy*dy)/l/Math.hypot(dx,dy)-(m.tip?0:-.02);if(sc>score){score=sc;best=i}});
    if(best<0){const i=Z.Z.moves.findIndex(m=>m.p===1&&m.sel.includes(qd.i));if(i>=0)best=dx>0?i:Z.Z.moves[i].inv} /* centre sticker: spin its face */
    if(best>=0)userMove(best);return}
  const n=C.NRM[qd.f],c=[0,1,2].map(k=>(qd.pts[0][k]+qd.pts[2][k])/2),o=xf(c);let best=null,score=0;
  for(let a=0;a<3;a++){if(n[a])continue;for(const s of [1,-1]){const t=[0,0,0];t[a]=s;const p=xf(c.map((v,k)=>v+t[k]*.3)),vx=p[0]-o[0],vy=p[1]-o[1],l=Math.hypot(vx,vy)||1,sc=(vx*dx+vy*dy)/l;if(sc>score){score=sc;best=t}}}
  if(!best)return;
  const ax=[n[1]*best[2]-n[2]*best[1],n[2]*best[0]-n[0]*best[2],n[0]*best[1]-n[1]*best[0]],nf=ax.map(v=>-v||0);
  const f=C.NRM.findIndex(v=>v.every((x,k)=>x===nf[k])),u=qd.q.reduce((s,v,k)=>s+v*nf[k],0),d=Math.max(0,Math.min(N-1,Math.round((N-1-u)/2)));
  userMove({f,d,p:1});
}
function userMove(m){
  if(Z.can){flush();if(!Z.can(state,m)){toast('Those blocks would collide. Try another joint or direction');return}}
  if(player){const nx=player.moves[player.idx];if(nx!==undefined&&Z.same(nx,m)){stepForward();return}closePlayer()}
  hist.push(m);redo=[];push(m);document.dispatchEvent(new Event('cube:user'));
}
/* ---------- solving ---------- */
let worker,wid=0;const waiting=new Map();
function newWorker(){worker=new Worker('worker.js');worker.onmessage=e=>{const w=waiting.get(e.data.id);if(!w)return;waiting.delete(e.data.id);e.data.error?w.no(new Error(e.data.error)):w.ok(e.data.r)};
  worker.onerror=()=>{for(const w of waiting.values())w.no(new Error('The solver could not start. Reload the app'));waiting.clear()}}
const ask=(cmd,opt)=>new Promise((ok,no)=>{const id=++wid;waiting.set(id,{ok,no});worker.postMessage({id,cmd,state:[...state],N,opt,puzzle})});
let busy=false;
async function compute(kind){
  if(busy)return null;flush();busy=true;const v=version,p=puzzle;toast('Solving…',0);
  try{
    if(Z.kind==='toy')return null;
    const r=['mod','clock','snake'].includes(Z.kind)?await ask('extra',{method:kind}):Z.kind==='sq1'?await ask('sq1',{teach:kind==='teach'}):Z.kind==='poly'?await ask(kind==='teach'?'teach':'poly'):Z.kind!=='cube'?await ask('poly'):kind==='fast'?await ask('solve'):await ask('method',{type:kind,start:+$('start').value});
    if(v!==version||p!==puzzle){toast('Cube changed. Try again');return null}
    toast(r.moves.length?'':'Already solved');return r;
  }catch(e){toast(e.message,6000);$('paintmsg').textContent=e.message;return null}
  finally{busy=false}
}
function loadSolution(r){player={...r,idx:0,playing:false,kind:null};showPlayer()}
function closePlayer(){if(!player)return;player=null;$('player').hidden=true;$('steps').innerHTML=''}
const sep=()=>['sq1','clock','snake'].includes(Z.kind)?' · ':' ';
const curStage=()=>player.stages.find(s=>player.idx>=s.from&&player.idx<s.to)||player.stages[player.stages.length-1];
function showPlayer(){
  if(!player)return;$('player').hidden=false;const i=player.idx,n=player.moves.length,held=player.held||player.moves;
  const s=curStage();$('pstage').textContent=(s?s.name:'Solved');$('pcount').textContent=`${i} / ${n}`;$('pbar').value=n?i/n:1;
  const around=held.slice(Math.max(0,i-3),i+4),at=Math.min(i,3);
  $('pmoves').innerHTML=around.map((m,k)=>k===at?`<em>${Z.name(m)}</em>`:Z.name(m)).join(sep())||'✓';
  $('pplay').textContent=player.playing?'⏸ Pause':'▶ Play';
  if(player.hold&&i===0)toast(player.hold,8000);
}
function stepForward(){if(!player||player.idx>=player.moves.length)return;const m=player.moves[player.idx++];hist.push(m);if(hist.length>500)hist.shift();push(m);showPlayer()}
function stepBack(){if(!player||!player.idx)return;player.playing=false;const m=player.moves[--player.idx];hist.pop();push(Z.inverse(m));showPlayer()}
function listSteps(r){
  $('steps').innerHTML=r.stages.map(s=>`<div class="st"><b>${s.name}</b> <span class="note">${s.to-s.from} move${s.to-s.from>1?'s':''}</span>${s.help?`<small>${s.help}</small>`:''}${s.to-s.from<=40?`<code>${(r.held||r.moves).slice(s.from,s.to).map(Z.name).join(sep())}</code>`:''}</div>`).join('');
}
$('auto').onclick=async()=>{if(Z.kind==='toy'){foldGoal=0;return}if(player&&player.idx<player.moves.length){player.playing=true;showPlayer();return}const r=await compute('fast');if(r&&r.moves.length){loadSolution(r);player.playing=true;showPlayer()}};
async function hint(kind){
  if(Z.kind==='toy'){toast(Z.id==='infinity'?'Keep tapping Fold. Back to start puts it together again':foldGoal===0?'Tap Split, then Two stars':foldGoal===1?'Now tap Two stars':'Tap Cube to put it back together');return}
  if(!player||player.idx>=player.moves.length||player.kind!==kind){const r=await compute(kind);if(!r||!r.moves.length)return;loadSolution(r);player.kind=kind}
  player.playing=false;showPlayer();const s=curStage(),held=player.held||player.moves,m=held[player.idx];
  toast(`Next: ${Z.name(m)}. ${s.name}${s.help?'. '+s.help:'.'} Tap ⏭ to do it.`,9000);
}
$('hint').onclick=()=>hint('fast');
$('solvehint').onclick=()=>hint($('method').value);
$('solvego').onclick=async()=>{closePlayer();const k=$('method').value,r=await compute(k);if(r&&r.moves.length){loadSolution(r);player.kind=k;listSteps(r)}};
$('pplay').onclick=()=>{if(player.idx>=player.moves.length)return;player.playing=!player.playing;showPlayer()};
$('pnext').onclick=()=>{player.playing=false;stepForward()};$('pback').onclick=stepBack;$('pclose').onclick=closePlayer;
/* ---------- play tab ---------- */
function setState(s){flush();closePlayer();state=Uint8Array.from(s);dirty=true;version++;hist=[];redo=[];save();counts()}
$('scramble').onclick=()=>{flush();closePlayer();const ms=Z.scramble();hist=[];redo=[];
  if(ms.length<=40&&speed<8){const keep=speed;speed=7;ms.forEach((m,i)=>push(m,i===ms.length-1?()=>{speed=keep}:null))}else{for(const m of ms)Z.apply(state,m);dirty=true;version++;save()}};
$('reset').onclick=()=>{foldGoal=0;setState(Z.solved())};
let clockDir=1;
$('undo').onclick=()=>{const m=hist.pop();if(!m)return toast('Nothing to undo');closePlayer();redo.push(m);push(Z.inverse(m))};
$('redo').onclick=()=>{const m=redo.pop();if(!m)return toast('Nothing to redo');closePlayer();hist.push(m);push(m)};
$('view').onclick=()=>{[yaw,pitch]=Z.view};
const setSpeed=v=>{speed=v;$('speed').value=v;$('speedv').textContent=LABEL[v]};
$('speed').oninput=e=>{setSpeed(+e.target.value);store.set('speed',speed)};
function buildPad(){
  const cube=Z.kind==='cube';$('layerline').hidden=!cube||N<3;$('pad').innerHTML='';$('layer').innerHTML='';
  const button=(label,fn)=>{const b=document.createElement('button');b.textContent=label;b.onclick=fn;$('pad').append(b)};
  if(Z.kind==='mod'){for(const d of [0,1])for(const p of [1,3])(d?[1,0,2]:[0,1,2,3,4,5]).forEach(f=>{const m={f:d?[4,3,2][[1,0,2].indexOf(f)]:f,d,p};button(Z.name(m),()=>userMove(m))})}
  else if(Z.kind==='clock'){const b=document.createElement('button'),label=()=>b.textContent=clockDir>0?'Turning: +':'Turning: −';label();b.className='span';b.onclick=()=>{clockDir=-clockDir;label()};$('pad').append(b);
    Extra.CLOCK_NAMES.forEach((n,i)=>button(n,()=>userMove({i,k:clockDir})));button('Flip over',()=>{yaw=Math.abs(yaw)<1.5?Math.PI:0;pitch=0})}
  else if(Z.kind==='snake'){button('Straighten',()=>setState(Z.solved()));for(const n of Object.keys(Extra.SHAPES))button(n,()=>showShape(n))}
  else if(cube){$('layer').innerHTML=Array.from({length:Math.ceil(N/2)},(_,d)=>`<option value="${d}">${d===0?'Outer face':(N%2&&d===(N-1)/2)?'Middle':'Slice '+(d+1)}</option>`).join('');
    for(const p of [1,3])for(const L of 'URFDLB')button(L+(p===3?"'":''),()=>userMove({f:C.FACES.indexOf(L),d:+$('layer').value,p}))}
  else if(Z.kind==='poly'){const M=Z.Z.moves,order=b=>Z.Z.def.moves[b].order;
    M.forEach((m,i)=>{if(m.p===1)button(m.name,()=>userMove(i))});M.forEach((m,i)=>{if(m.p>1&&m.p===order(m.base)-1)button(m.name,()=>userMove(i))})}
  else if(Z.kind==='sq1'){for(const [label,m] of [['Top +1',{l:0,k:1}],['Top -1',{l:0,k:-1}],['Slice /',{s:1}],['Bottom +1',{l:1,k:1}],['Bottom -1',{l:1,k:-1}]])button(label,()=>{
      flush();if(m.s&&!Z.canSlice(state)){toast('A corner is in the way. Turn a layer first');return}userMove(m)})}
  else if(Z.id==='infinity'){button('Fold',()=>{foldGoal=(Math.ceil(foldGoal)+1)%64;if(!foldGoal)foldT=0});button('Unfold',()=>{foldGoal=Math.max(0,Math.ceil(foldGoal)-1)});button('Back to start',()=>{foldGoal=foldT=0;dirty=true})}
  else{for(const [label,v] of [['Cube',0],['Split',1],['Two stars',2]])button(label,()=>{foldGoal=v})}
  $('pad').classList.toggle('wide',Z.kind!=='cube'&&Z.kind!=='mod');
}
/* fold the snake into a ready-made shape, one twist at a time */
function showShape(n){setState(Z.solved());const moves=Extra.snakePath(Z.solved(),Extra.digits(Extra.SHAPES[n]));
  loadSolution({moves,stages:[{name:n,from:0,to:moves.length}]});player.playing=true;showPlayer()}
/* ---------- puzzle ---------- */
const METHODS={teach:'Learn it: step by step',fast:'Shortest computer solve',beginner:'Beginner, layer by layer',cfop:'CFOP style (pairs)',roux:'Roux',zz:'ZZ',petrus:'Petrus',ortega:'Ortega',reduction:'Reduction',yau:'Yau',hoya:'Hoya'};
function setPuzzle(v){
  flush();closePlayer();mirrorSaved=null;puzzle=v;store.set('puzzle',v);Z=PUZZLES.make(v,theme);N=Z.N||0;mirror=Z.mirror||null;
  if(tab==='paint'&&mirror){mirrorSaved=mirror;mirror=null;Z=PUZZLES.make('3',theme)}
  const saved=store.get('state.'+v,null);state=Uint8Array.from(saved&&Z.valid(saved)?saved:Z.solved());
  [yaw,pitch]=Z.view;foldT=foldGoal=0;hist=[];redo=[];dirty=true;version++;buildPad();swatches();counts();newTimerScramble();showTimes();
  const list=Z.kind==='mod'?['fast','beginner']:Z.kind==='poly'||Z.kind==='sq1'?['fast','teach']:Z.kind!=='cube'?['fast']:N===2?['fast','beginner','ortega']:N===3?['fast','beginner','cfop','roux','zz','petrus']:['fast','reduction','yau','hoya'];
  $('method').innerHTML=list.map(k=>`<option value="${k}">${METHODS[k]}</option>`).join('');$('start').disabled=Z.kind!=='cube'||N>3;
  $('solvenote').textContent=NOTES[v]||(Z.kind==='mod'?'Same moves as a 3x3, but the pieces change shape. The solver can also turn the centres the right way.':
    Z.kind==='toy'?'This is a folding toy, so there is nothing to solve. Use the buttons on the Play tab.':
    Z.kind==='sq1'?'Two stages: get back to a cube shape, then solve the pieces. It is a correct solve, not the shortest.':
    v==='megaminx'?'A computer solve using three-piece cycles: correct but long, about 1,000 moves.':
    Z.kind==='poly'?(v==='c233'?'Computer solve.':'The solution is the shortest possible. Corner letters name the turns.'):
    N>3?'Reduction, Yau and Hoya follow that build order with computer cycles, so move counts are far longer than by hand.':
    'Choose any first colour. Moves in the steps are read with that colour on the bottom.');
}
const NOTES={kilominx:'A computer solve using three-piece cycles: correct but long.',clock:'Solves every dial in at most 14 turns.',
  snake:'Solve straightens the snake one twist at a time. Tap a block to twist the joint after it.',infinity:'This is a folding toy, so there is nothing to solve. Use the buttons on the Play tab.'};
const option=(v,t)=>`<option value="${v}">${t}</option>`;
$('puzzle').innerHTML='<optgroup label="Cubes">'+Array.from({length:20},(_,i)=>option(i+2,`${i+2}x${i+2}`)).join('')+'</optgroup><optgroup label="Shapes and more">'+Object.entries(PUZZLES.NAMES).map(([v,t])=>option(v,t)).join('')+'</optgroup>';
$('puzzle').onchange=e=>setPuzzle(e.target.value);
$('start').innerHTML=C.COLOR.map((c,i)=>`<option value="${i}">${c} first</option>`).join('');
/* ---------- paint ---------- */
function swatches(){if(!Z)return;const list=Z.colors();paint=Math.min(paint,list.length-1);$('swatches').innerHTML='';const can=Z.kind==='cube'||Z.kind==='poly';
  $('swatches').hidden=$('pcheck').hidden=!can;$('scan-go').hidden=Z.kind!=='cube'||N>6||!!mirrorSaved;
  if(can)list.forEach((c,i)=>{const b=document.createElement('button');b.className='sw'+(i===paint?' on':'');b.style.background=c;b.title='colour '+(i+1);b.setAttribute('aria-label','colour '+(i+1));b.onclick=()=>{paint=i;swatches()};$('swatches').append(b)})}
function counts(){if(Z.kind!=='cube'){$('paintmsg').textContent=Z.kind==='poly'?'Tap stickers to copy your puzzle.':'Painting is not available for this puzzle.';return}
  const c=[0,0,0,0,0,0];for(const v of state)c[v]++;$('paintmsg').textContent=C.COLOR.map((n,i)=>`${n} ${c[i]}/${N*N}`).join(' · ')}
$('preset').onclick=()=>setState(Z.solved());
$('pcheck').onclick=async()=>{const r=await compute('fast');if(r){$('paintmsg').textContent=r.moves.length?`Valid puzzle. Solution has ${r.moves.length} moves: press Play.`:'This puzzle is already solved.';if(r.moves.length)loadSolution(r)}};
$('scan-go').onclick=()=>{const id=puzzle;Scan.open(N,colours=>{if(id!==puzzle)return;setState(colours);toast('Scanned. Compare with your cube and tap to fix any sticker',8000);counts()})};
/* paint mode shows true colours, even on a mirror cube */
function showTab(t){
  if(tab==='paint'&&t!=='paint'&&mirrorSaved){mirror=mirrorSaved;mirrorSaved=null;Z=PUZZLES.make(puzzle,theme);dirty=true}
  tab=t;if(t==='paint'&&mirror){mirrorSaved=mirror;mirror=null;Z=PUZZLES.make('3',theme);dirty=true}
  document.querySelectorAll('.tab').forEach(s=>s.hidden=s.id!=='tab-'+t);document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));
  $('stage').style.height=t==='learn'?'34%':t==='timer'?'26%':'44%';if(t==='paint'){closePlayer();swatches();counts()}
}
$('nav').onclick=e=>{if(e.target.dataset.t)showTab(e.target.dataset.t)};
/* ---------- timer ---------- */
let tmode='idle',t0=0,tint,hold;const times=()=>store.get('times.'+puzzle,[]);
const fmt=s=>s>=60?`${s/60|0}:${(s%60).toFixed(2).padStart(5,'0')}`:s.toFixed(2);
function newTimerScramble(){$('tscr').textContent=Z.scramble().map(Z.name).join(sep())}
function avg(a,n){if(a.length<n)return '–';const x=a.slice(-n).sort((p,q)=>p-q).slice(1,-1);return fmt(x.reduce((p,q)=>p+q)/x.length)}
function showTimes(){const a=times();$('tstats').textContent=`Best ${a.length?fmt(Math.min(...a)):'–'} · ao5 ${avg(a,5)} · ao12 ${avg(a,12)} · solves ${a.length}`;$('tlist').textContent=a.slice(-20).reverse().map(fmt).join('  ');document.dispatchEvent(new Event('cube:times'))}
const tb=$('tbtn');
function startRun(){clearInterval(tint);tmode='run';t0=performance.now();tb.className='timer';tint=setInterval(()=>tb.textContent=fmt((performance.now()-t0)/1000),30)}
function inspect(){tmode='inspect';const end=performance.now()+15000;tint=setInterval(()=>{const s=Math.ceil((end-performance.now())/1000);tb.textContent=s>0?s:'Go';},100)}
tb.onpointerdown=e=>{e.preventDefault();
  if(tmode==='run'){clearInterval(tint);const s=(performance.now()-t0)/1000;tb.textContent=fmt(s);store.set('times.'+puzzle,[...times(),+s.toFixed(3)]);tmode='done';showTimes();newTimerScramble();return}
  if(tmode==='idle'&&$('inspect').checked)return;
  tb.classList.add('wait');hold=setTimeout(()=>{hold='ok';tb.classList.replace('wait','ready')},350)};
tb.onpointerup=tb.onpointercancel=e=>{
  if(tmode==='done'){tmode='idle';return}if(tmode==='run')return;
  if(e.type==='pointerup'&&tmode==='idle'&&$('inspect').checked){inspect();return}
  const ok=hold==='ok'&&e.type==='pointerup';clearTimeout(hold);hold=null;tb.classList.remove('wait','ready');if(ok)startRun()};
tb.oncontextmenu=e=>e.preventDefault();
$('tnew').onclick=newTimerScramble;
$('tdel').onclick=()=>{store.set('times.'+puzzle,times().slice(0,-1));showTimes()};
/* ---------- learn ---------- */
$('tab-learn').innerHTML=GUIDES.map(([t,intro,steps,algs],i)=>`<details><summary>${t}</summary><p>${intro}</p>${steps.length?'<ol>'+steps.map(s=>`<li>${s}</li>`).join('')+'</ol>':''}${algs.map(([l,a,n],k)=>`<div class="alg"><code>${l}<br>${a}</code><button data-g="${i}" data-a="${k}">Show</button></div>`).join('')}</details>`).join('');
$('tab-learn').onclick=e=>{const g=e.target.dataset.g;if(g===undefined)return;const [label,a,n]=GUIDES[g][3][e.target.dataset.a];
  $('puzzle').value=n;setPuzzle(String(n));
  const ms=typeof n==='number'?C.parse(a,n):a.split(' ').map(x=>{const i=Z.Z.moves.findIndex(m=>m.name===x);if(i<0)throw new Error(x);return i});
  const s=Z.solved();for(const m of ms.slice().reverse())Z.apply(s,Z.inverse(m));setState(s);
  loadSolution({moves:ms,stages:[{name:label,from:0,to:ms.length}]});setTimeout(()=>{if(player){player.playing=true;showPlayer()}},600)};
/* ---------- colours ---------- */
function applyColors(){store.set('colors',colors);dirty=true;swatches();$('pickers').innerHTML='';colors.forEach((c,i)=>{const x=document.createElement('input');x.type='color';x.value=c;x.setAttribute('aria-label',C.COLOR[i]+' replacement');x.onchange=()=>{colors[i]=x.value;applyColors()};$('pickers').append(x)})}
$('theme').innerHTML='<option value="">Choose…</option>'+Object.keys(THEMES).map(t=>`<option>${t}</option>`).join('');
$('theme').onchange=e=>{if(e.target.value){colors=THEMES[e.target.value].slice();applyColors()}};
$('metal').checked=metal;$('metal').onchange=e=>{metal=e.target.checked;store.set('metal',metal)};
/* ---------- start ---------- */
/* iPhone needs a bitmap home screen icon, so draw it from the SVG */
const img=new Image();img.onload=()=>{const c=document.createElement('canvas');c.width=c.height=180;c.getContext('2d').drawImage(img,0,0,180,180);$('touch').href=c.toDataURL()};img.src='icon.svg';
newWorker();setSpeed(speed);applyColors();
if(![...$('puzzle').options].some(o=>o.value===puzzle))puzzle='3';
Z=PUZZLES.make(puzzle,theme);
$('puzzle').value=puzzle;setPuzzle(puzzle);
worker.postMessage({id:0,cmd:'init'});
requestAnimationFrame(frame);
let prompt;addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e;$('install').hidden=false});
$('install').onclick=()=>{prompt.prompt();$('install').hidden=true};
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
window.app={setPuzzle:v=>{$('puzzle').value=v;setPuzzle(v)},setState,loadSolution,toast,play:()=>{player.playing=true;showPlayer()},get puzzle(){return puzzle},get state(){return state},get player(){return player},get N(){return N},get Z(){return Z},get busy(){return !!anim||queue.length>0},flush};
})();
