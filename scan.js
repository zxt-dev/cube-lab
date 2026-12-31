/* Camera scanning: read each face through a grid, then match the colours. */
(()=>{
const FACE=[['White','green edge at the bottom'],['Red','white on top'],['Green','white on top'],['Yellow','green on top'],['Orange','white on top'],['Blue','white on top']];
const lab=([r,g,b])=>{const y=(r+g+b)/3+1;return [y*.35,(r-g)/y*100,(g-b)/y*100]}; /* brightness matters less than hue */
const dist=(a,b)=>{const x=lab(a),y=lab(b);return Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2])};
const DEFAULT=[[215,215,215],[180,30,45],[0,145,80],[220,200,30],[240,110,25],[20,70,170]];
/* every colour is used exactly N*N times; odd cubes calibrate from their centres */
function classify(samples,N){
  const n=N*N,ref=N%2?[0,1,2,3,4,5].map(f=>samples[f*n+(n-1)/2]):DEFAULT;
  const pairs=[];samples.forEach((s,i)=>ref.forEach((r,c)=>pairs.push([dist(s,r),i,c])));pairs.sort((a,b)=>a[0]-b[0]);
  const out=new Array(samples.length),used=[0,0,0,0,0,0];
  if(N%2)for(let f=0;f<6;f++){out[f*n+(n-1)/2]=f;used[f]++}
  for(const [,i,c] of pairs)if(out[i]===undefined&&used[c]<n){out[i]=c;used[c]++}
  return out;
}
function open(N,done){
  const box=document.createElement('div');box.id='scan';
  box.innerHTML='<p></p><div class="view"><video playsinline muted></video><canvas class="grid"></canvas></div><div class="row"><button class="primary">Capture face</button><button>Use a photo</button><button>Cancel</button></div><input type="file" accept="image/*" capture="environment" hidden>';
  document.body.append(box);
  const [text,video,grid,file]=['p','video','.grid','input'].map(q=>box.querySelector(q)),[shot,photo,cancel]=box.querySelectorAll('button');
  const samples=[];let face=0,stream=null;
  const say=()=>text.textContent=`Face ${face+1} of 6: show the ${FACE[face][0].toLowerCase()} centre side with ${FACE[face][1]}. Fill the square.`;
  const close=()=>{stream&&stream.getTracks().forEach(t=>t.stop());box.remove()};
  const g=grid.getContext('2d');grid.width=grid.height=300;g.strokeStyle='#ffc833';g.lineWidth=3;
  for(let i=0;i<=N;i++){const x=i*300/N;g.beginPath();g.moveTo(x,0);g.lineTo(x,300);g.moveTo(0,x);g.lineTo(300,x);g.stroke()}
  const read=(source,w,h)=>{const c=document.createElement('canvas');c.width=c.height=300;const x=c.getContext('2d'),side=Math.min(w,h);
    x.drawImage(source,(w-side)/2,(h-side)/2,side,side,0,0,300,300);const cell=300/N;
    for(let r=0;r<N;r++)for(let k=0;k<N;k++){const d=x.getImageData((k+.3)*cell,(r+.3)*cell,cell*.4,cell*.4).data,s=[0,0,0];
      for(let i=0;i<d.length;i+=4){s[0]+=d[i];s[1]+=d[i+1];s[2]+=d[i+2]}samples.push(s.map(v=>v/(d.length/4)))}
    if(++face===6){close();done(classify(samples,N))}else say()};
  shot.onclick=()=>{if(video.videoWidth)read(video,video.videoWidth,video.videoHeight);else text.textContent='Camera is not ready. Allow camera access or use a photo.'};
  photo.onclick=()=>file.click();
  file.onchange=()=>{const f=file.files[0];if(!f)return;const img=new Image();img.onload=()=>{read(img,img.width,img.height);URL.revokeObjectURL(img.src)};img.src=URL.createObjectURL(f);file.value=''};
  cancel.onclick=close;say();
  navigator.mediaDevices?.getUserMedia({video:{facingMode:'environment'}}).then(s=>{if(!box.isConnected){s.getTracks().forEach(t=>t.stop());return}stream=s;video.srcObject=s;video.play()})
    .catch(()=>{text.textContent+=' (Camera blocked: use "Use a photo".)'});
}
window.Scan={open,classify};
})();
