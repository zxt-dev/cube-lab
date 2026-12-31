/* Step-by-step methods for the shapes that are not cubes: one piece at a time, in the order a person learns them. */
(function(G){
const P0=G.Poly;
/* which stickers belong to one piece: the ones moved by exactly the same turns */
function pieces(P){
  const by=new Map();
  P.stickers.forEach((s,i)=>{const k=P.moves.filter(m=>m.p===1&&m.sel.includes(i)).map(m=>m.base).join();if(!by.has(k))by.set(k,[]);by.get(k).push(i)});
  return [...by.values()].map(ids=>{const c=[0,1,2].map(a=>ids.reduce((t,i)=>t+P.stickers[i].c[a],0)/ids.length);
    return {ids,x:c[0],y:c[1],z:c[2],n:ids.length,tip:P.moves.some(m=>m.tip&&m.p===1&&m.sel.includes(ids[0]))}});
}
/* for every home sticker: where it is now */
function locate(P,state,list){
  const sig=(col,set,g)=>(g.tip?'t':'')+col+':'+[...set].sort((a,b)=>a-b),home=new Map(),where=new Int16Array(P.stickers.length);
  for(const g of list)for(const i of g.ids)home.set(sig(P.stickers[i].color,g.ids.map(j=>P.stickers[j].color),g),i);
  const used=new Set();
  for(const g of list)for(const i of g.ids){const h=home.get(sig(state[i],g.ids.map(j=>state[j]),g));if(h===undefined||used.has(h))throw new Error('A piece is impossible or repeated. Check the colours');used.add(h);where[h]=i}
  return where;
}
/* shortest turns (searched from both ends) that bring the tracked stickers home */
function search(P,pos,track,moves,cap){
  const key=a=>String.fromCharCode(...a),start=track.map(i=>pos[i]),goal=track.slice();
  if(key(start)===key(goal))return [];
  const side=[start,goal].map(a=>({seen:new Map([[key(a),null]]),front:[a]}));
  const path=(m,k)=>{const out=[];for(let e=m.get(k);e;e=m.get(e.k))out.push(e.m);return out};
  while(side[0].front.length&&side[1].front.length&&side[0].seen.size+side[1].seen.size<cap){
    const d=side[0].front.length<=side[1].front.length?0:1,A=side[d],B=side[1-d],next=[];
    for(const a of A.front){const k=key(a);for(const i of moves){const dest=P.moves[i].dest,t=a.map(j=>dest[j]),u=key(t);if(A.seen.has(u))continue;A.seen.set(u,{k,m:i});next.push(t);
      if(B.seen.has(u))return [...path(side[0].seen,u).reverse(),...path(side[1].seen,u).map(i=>P.moves[i].inv)]}}
    A.front=next;
  }
  return null;
}
const top=g=>g.y>.3,low=g=>g.y<-.3;
const PLANS={
  pyraminx:[['Line up the four middle pieces',g=>!g.tip&&g.n===3,'Turn each corner block until its three colours match the side they sit on.'],
    ['Twist the tips',g=>g.tip,'Only the small tips move now.','tip'],
    ['Bottom edges',g=>g.n===2&&g.y<0,'Three edges around the base, one at a time.'],
    ['Last three edges',g=>g.n===2,'Cycle or flip what is left.']],
  skewb:[['First face: corners',g=>g.n===3&&top(g),'Build the white face, matching the side colours too.'],
    ['First face: centre',g=>g.n===1&&top(g),'Put the white centre in.'],
    ['Other four corners',g=>g.n===3,'These twist into place together with their partners.'],
    ['Last centres',g=>g.n===1,'Only centres are left.']],
  c123:[['Right half',g=>g.x>0,'Line up the right side.'],['The rest',()=>true,'Finish the other pieces.']],
  c223:[['Top layer',g=>top(g),'Solve the top four blocks.'],['Bottom layer',g=>low(g),'Solve the bottom four blocks.'],['Middle layer',()=>true,'Slide the middle pieces home.']],
  c133:[['Corners',g=>g.n===3,'Put the four corners in place.'],['Edges and centre',()=>true,'Flip the edges back.']],
  c233:[['Top corners',g=>g.n===3&&top(g),'Four corners of the top layer.'],['Bottom corners',g=>g.n===3,'Now the four bottom corners.'],
    ['Top edges',g=>top(g),'Edges and centre of the top layer.'],['Bottom edges',()=>true,'The last layer of edges.']]
};
/* sequences that move only a few pieces, used when single turns cannot be searched deep enough */
function macros(P,list){
  const basic=P.moves.map((m,i)=>i),inv=s=>s.slice().reverse().map(i=>P.moves[i].inv),seen=new Set(),out=[];
  const run=seq=>seq.reduce((a,i)=>a.map(j=>P.moves[i].dest[j]),Int16Array.from(P.stickers.keys()));
  const add=seq=>{const d=run(seq),hit=list.filter(g=>g.ids.some(i=>d[i]!==i));if(!hit.length||hit.length>4)return;const k=d.join();if(seen.has(k))return;seen.add(k);out.push({seq,dest:d,size:hit.length})};
  const short=[];for(const a of basic){short.push([a]);for(const b of basic)if(P.moves[a].base!==P.moves[b].base)short.push([a,b])}
  for(const a of short)for(const b of short){add([...a,...b,...inv(a),...inv(b)]);if(b.length===1)add([...a,...b,...inv(a)])}
  for(const m of out.slice())for(const c of basic)add([c,...m.seq,P.moves[c].inv]);
  return out;
}
const MAC={};
function solve(kind,state){
  if(kind==='megaminx'||kind==='kilominx')return P0.layered(kind,state);
  const P=P0.get(kind),list=pieces(P),pos=locate(P,state,list),plan=PLANS[kind],moves=[],stages=[],done=[],track=[];
  const basic=P.moves.map((m,i)=>i),turns=basic.filter(i=>!P.moves[i].tip),tips=basic.filter(i=>P.moves[i].tip);
  const apply=seq=>{for(const i of seq){const d=P.moves[i].dest;for(let k=0;k<pos.length;k++)pos[k]=d[pos[k]];moves.push(i)}};
  for(const [name,pick,help,mode] of plan){
    const from=moves.length;
    for(const g of list.filter(g=>!done.includes(g)&&pick(g))){
      done.push(g);track.push(...g.ids);
      const use=mode==='tip'?tips:kind==='pyraminx'?turns:basic;
      let seq=search(P,pos,track,use,kind==='c233'?250000:2500000);
      if(!seq){ /* search with short sequences that disturb very little */
        const M=MAC[kind]||(MAC[kind]=macros(P,list));
        const Q={moves:[...P.moves.map(m=>({dest:m.dest,seq:null,inv:m.inv}))]};
        M.forEach(m=>Q.moves.push({dest:m.dest,seq:m.seq}));
        const rev=new Map(Q.moves.map((m,i)=>[m.dest.join(),i]));
        Q.moves.forEach(m=>{if(m.inv===undefined){const back=new Int16Array(m.dest.length);m.dest.forEach((v,i)=>back[v]=i);m.inv=rev.get(back.join())}});
        const ids=Q.moves.map((m,i)=>i).filter(i=>Q.moves[i].inv!==undefined);
        const found=search(Q,pos,track,ids,600000);
        if(!found)throw new Error('The teaching method could not finish this one. Use the shortest solve instead');
        seq=found.flatMap(i=>i<P.moves.length?[i]:Q.moves[i].seq);
      }
      apply(seq);
    }
    const part=P0.tidy(P,moves.splice(from));moves.push(...part);
    if(part.length)stages.push({name,help,from,to:moves.length});
  }
  if(pos.some((v,i)=>v!==i))throw new Error('This colouring cannot be solved. Check what you entered');
  return {moves,stages};
}
G.Teach={solve};
})(typeof self!=='undefined'?self:globalThis);
