/* Extras on top of the main screen: last-layer trainer, practice tools, sound, vibration, full screen. */
(()=>{
const $=id=>document.getElementById(id),C=Cube,A=window.app;
const get=(k,d)=>{try{const v=localStorage.getItem('cl.'+k);return v===null?d:JSON.parse(v)}catch{return d}},set=(k,v)=>{try{localStorage.setItem('cl.'+k,JSON.stringify(v))}catch{}};
const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};

/* ---------- sound, vibration, language ---------- */
let audio,last=0;const opts={sound:get('sound',true),buzz:get('buzz',true)};
function click(){
  if(!opts.sound||!audio||performance.now()-last<60)return;last=performance.now();
  const n=audio.sampleRate*.035|0,b=audio.createBuffer(1,n,audio.sampleRate),d=b.getChannelData(0);
  for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/(n/7));
  const s=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain();s.buffer=b;f.type='bandpass';f.frequency.value=1800+Math.random()*500;g.gain.value=.5;s.connect(f).connect(g).connect(audio.destination);s.start();
}
/* browsers only allow sound after a touch */
addEventListener('pointerdown',()=>{const Ctx=window.AudioContext||window.webkitAudioContext;if(!audio&&Ctx)audio=new Ctx();if(audio&&audio.state==='suspended')audio.resume()},true);
document.addEventListener('cube:turn',click);
const buzz=ms=>{if(opts.buzz&&navigator.vibrate)try{navigator.vibrate(ms)}catch{}};
document.addEventListener('cube:user',()=>buzz(12));
const check=(key,text)=>{const i=el('input',{type:'checkbox',checked:opts[key],id:'opt-'+key});i.onchange=()=>{opts[key]=i.checked;set(key,i.checked)};return el('label',{className:'line'},i,el('span',{textContent:text}))};
const lang=el('select',{id:'lang'},el('option',{value:'en',textContent:'English'}),el('option',{value:'hi',textContent:'हिन्दी'}));
lang.value=get('lang','en');lang.onchange=()=>{set('lang',lang.value);location.reload()};
$('tab-style').prepend(el('label',{className:'line'},el('span',{textContent:'Language'}),lang),check('sound','Turn sounds'),check('buzz','Vibration'),
  el('p',{className:'note',textContent:'Vibration works on Android, not on iPhone.'}));

/* ---------- full screen ---------- */
const big=on=>{document.body.classList.toggle('big',on);
  if(on&&document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>{});
  else if(!on&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})};
const full=el('button',{id:'full',textContent:'⛶',title:'Full screen'});full.setAttribute('aria-label','Full screen');full.onclick=()=>big(true);
const leave=el('button',{id:'unfull',textContent:'✕'});leave.setAttribute('aria-label','Leave full screen');leave.onclick=()=>big(false);
document.querySelector('header').append(full);$('stage').append(leave);
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)document.body.classList.remove('big')});

/* ---------- last layer trainer ---------- */
const cases=set=>set==='OLL'?ALGS.OLL.map((a,i)=>['OLL '+(i+1),a]):ALGS.PLL.map(([n,a])=>['PLL '+n,a]);
const known=new Set(get('known',[]));let current=null,started=0,tick;
const pick=el('select',{id:'tset'},el('option',{value:'OLL',textContent:'OLL (57 cases)'}),el('option',{value:'PLL',textContent:'PLL (21 cases)'}));
const which=el('select',{id:'tcase'}),card=el('p',{className:'note',id:'tcard'}),progress=el('p',{className:'note',id:'tknown'}),answer=el('code',{id:'tans',hidden:true});
const unknownOnly=el('input',{type:'checkbox',id:'tunknown'});
function fill(){const list=cases(pick.value);which.innerHTML='';list.forEach(([n],i)=>which.append(el('option',{value:i,textContent:(known.has(n)?'✓ ':'')+n})));
  progress.textContent=`Learned ${list.filter(([n])=>known.has(n)).length} of ${list.length}`}
/* the state that this algorithm solves, with yellow on top */
function caseState(alg,pre){
  const after=C.solved(3);C.applyAll(after,3,C.parse(alg,3));
  const s=Uint8Array.from({length:54},(_,i)=>after[((i/9|0)*9)+4]);C.applyAll(s,3,C.inverse(C.parse(alg,3)));
  if(pre)C.apply(s,3,{f:0,d:0,p:pre});
  return s.map(v=>[3,1,5,0,4,2][v]);
}
function show(i,random){
  const [name,alg]=cases(pick.value)[i],pre=random?Math.random()*4|0:0;
  current={name,alg,pre};which.value=i;started=0;clearInterval(tick);go.textContent='Start timer';
  if(A.puzzle!=='3')A.setPuzzle('3');A.setState(caseState(alg,pre));
  answer.hidden=true;answer.textContent=(pre?['','U\'','U2','U'][pre]+' then ':'')+alg;
  const best=get('best.'+name,null);card.textContent=name+(best?` · your best ${best.toFixed(2)} s`:'')+(known.has(name)?' · learned':'');
  knew.textContent=known.has(name)?'Unmark learned':'Mark learned';
}
const button=(text,fn,cls='')=>{const b=el('button',{textContent:text,className:cls});b.onclick=fn;return b};
const drill=button('Random case',()=>{const list=cases(pick.value);let ids=list.map((_,i)=>i);if(unknownOnly.checked){const left=ids.filter(i=>!known.has(list[i][0]));if(left.length)ids=left}
  if(ids.length>1&&current)ids=ids.filter(i=>list[i][0]!==current.name);show(ids[Math.random()*ids.length|0],true)},'primary');
const go=button('Start timer',()=>{if(!current)return;if(!started){started=performance.now();go.textContent='Stop';tick=setInterval(()=>card.textContent=current.name+' · '+((performance.now()-started)/1000).toFixed(1)+' s',100)}
  else{clearInterval(tick);const t=(performance.now()-started)/1000,key='best.'+current.name,old=get(key,null);started=0;if(old===null||t<old)set(key,+t.toFixed(2));card.textContent=`${current.name} · ${t.toFixed(2)} s${old!==null&&t<old?' · new best':''}`;go.textContent='Start timer';buzz(30)}});
const reveal=button('Show the moves',()=>{if(!current)return;answer.hidden=false;const {alg,pre,name}=current;A.setState(caseState(alg,pre));
  const moves=C.parse(alg,3);if(pre)moves.unshift({f:0,d:0,p:4-pre});A.loadSolution({moves,stages:[{name,from:0,to:moves.length}]});A.play()});
const knew=button('Mark learned',()=>{if(!current)return;known.has(current.name)?known.delete(current.name):known.add(current.name);set('known',[...known]);const i=+which.value;fill();which.value=i;knew.textContent=known.has(current.name)?'Unmark learned':'Mark learned'});
pick.onchange=()=>{fill();current=null;card.textContent='';answer.hidden=true};
which.onchange=()=>show(+which.value,false);
fill();
const box=el('details',{id:'trainer'},el('summary',{textContent:'Trainer: all OLL and PLL cases'}),
  el('p',{textContent:'For 3x3, yellow on top. Recognise the case, do it on your real cube, or tap Show the moves.'}),
  el('div',{className:'row'},pick,which),el('label',{className:'line'},unknownOnly,el('span',{textContent:'Only cases I have not learned'})),
  el('div',{className:'row'},drill,go),el('div',{className:'row'},reveal,knew),card,answer,progress);
$('tab-learn').prepend(box);

/* ---------- daily scramble, graph, backup ---------- */
const day=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
function seeded(text){let h=2166136261;for(const ch of text)h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;
  return ()=>{h=h+0x6D2B79F5>>>0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
const daily=button('Daily scramble',()=>{const keep=Math.random;let moves;try{Math.random=seeded(day()+'/'+A.puzzle);moves=A.Z.scramble()}finally{Math.random=keep}
  $('tscr').textContent=moves.map(A.Z.name).join(['sq1','clock','snake'].includes(A.Z.kind)?' · ':' ');dailyNote.textContent=`Today's scramble, ${day()}: the same all day.`});
daily.id='daily';
const dailyNote=el('p',{className:'note'}),graph=el('canvas',{id:'graph'});graph.setAttribute('role','img');graph.setAttribute('aria-label','Graph of your solve times');
const file=el('input',{type:'file',accept:'.json,application/json',hidden:true,id:'restorefile'});
const save=button('Save backup',()=>{const data={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith('cl.'))data[k]=localStorage.getItem(k)}
  const url=URL.createObjectURL(new Blob([JSON.stringify({app:'cube-lab',data})],{type:'application/json'}));
  el('a',{href:url,download:`cube-lab-backup-${day()}.json`}).click();setTimeout(()=>URL.revokeObjectURL(url),5000)});
save.id='backup';
const load=button('Restore backup',()=>file.click());
file.onchange=async()=>{const f=file.files[0];if(!f)return;try{const j=JSON.parse(await f.text());if(j.app!=='cube-lab')throw 0;
  /* times are merged, so restoring never loses a solve made since the backup */
  for(const [k,v] of Object.entries(j.data)){if(!k.startsWith('cl.')||typeof v!=='string')continue;
    if(k.startsWith('cl.times.')){const now=get(k.slice(3),[]),old=JSON.parse(v);if(now.join()!==old.join()){let same=0;while(same<now.length&&now[same]===old[same])same++;set(k.slice(3),[...old,...now.slice(same)])}}else localStorage.setItem(k,v)}
  location.reload()}catch{A.toast('That file is not a Cube Lab backup')}file.value=''};
$('tab-timer').append(el('div',{className:'row'},daily),dailyNote,graph,el('div',{className:'row'},save,load),file);
function draw(){
  const a=get('times.'+A.puzzle,[]).slice(-60);graph.hidden=a.length<2;if(graph.hidden)return;
  const w=graph.clientWidth,h=120,d=window.devicePixelRatio||1;if(!w)return;graph.width=w*d;graph.height=h*d;const g=graph.getContext('2d');g.scale(d,d);
  const lo=Math.min(...a),hi=Math.max(...a),x=i=>36+i*(w-44)/(a.length-1),y=v=>10+(h-24)*(1-(v-lo)/(hi-lo||1));
  g.fillStyle='#9aa3b2';g.font='11px system-ui';g.fillText(hi.toFixed(1),2,14);g.fillText(lo.toFixed(1),2,h-12);
  const line=(vals,colour,from)=>{g.strokeStyle=colour;g.lineWidth=2;g.beginPath();vals.forEach((v,i)=>g[i?'lineTo':'moveTo'](x(i+from),y(v)));g.stroke()};
  line(a,'#6b7689',0);
  if(a.length>5)line(a.slice(4).map((_,i)=>{const s=a.slice(i,i+5).sort((p,q)=>p-q);return (s[1]+s[2]+s[3])/3}),'#ffc833',4);
  g.fillStyle='#9aa3b2';g.fillText('grey: each solve   yellow: average of 5',36,h-1);
}
document.addEventListener('cube:times',draw);
$('nav').addEventListener('click',e=>{if(e.target.dataset.t==='timer')requestAnimationFrame(draw)});
})();
