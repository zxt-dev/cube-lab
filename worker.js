importScripts('engine.js','poly.js');
onmessage=e=>{const {id,cmd,state,N,opt,puzzle}=e.data;
  try{let r={};
    if(cmd==='method')r=Cube.method(state,N,opt);
    else if(cmd==='solve')r=Cube.solve(state,N);
    else if(cmd==='poly'){const moves=Poly.solve(puzzle,state);r={moves,stages:moves.length?[{name:puzzle==='megaminx'?'Three-piece cycles':puzzle==='c233'?'Two-phase solution':'Shortest solution',from:0,to:moves.length}]:[]}}
    else if(cmd==='sq1'){const x=Poly.sq.solve(state),n=x.moves.length;r={moves:x.moves,stages:[{name:'Make the cube shape',from:0,to:x.split},{name:'Solve the pieces',from:x.split,to:n}].filter(s=>s.to>s.from)}}
    else Cube.init();
    postMessage({id,r})}
  catch(err){postMessage({id,error:err.message})}};
