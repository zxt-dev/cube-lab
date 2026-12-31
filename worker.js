importScripts('engine.js','poly.js','extras.js','teach.js');
onmessage=e=>{const {id,cmd,state,N,opt,puzzle}=e.data;
  try{let r={};
    if(cmd==='method')r=Cube.method(state,N,opt);
    else if(cmd==='solve')r=Cube.solve(state,N);
    else if(cmd==='poly'){const moves=Poly.solve(puzzle,state);r={moves,stages:moves.length?[{name:puzzle==='megaminx'||puzzle==='kilominx'?'Three-piece cycles':puzzle==='c233'?'Two-phase solution':'Shortest solution',from:0,to:moves.length}]:[]}}
    else if(cmd==='extra')r=Extra.solve(puzzle.match(/clock|snake/)?puzzle:'mod',state,opt.method);
    else if(cmd==='teach')r=Teach.solve(puzzle,state);
    else if(cmd==='sq1'){const t=opt&&opt.teach,x=Poly.sq.solve(state,t),n=x.moves.length,mid=t?x.corners:x.split;
      r={moves:x.moves,stages:(t?[{name:'Make the cube shape',help:'Turn layers and slice until both layers are squares.',from:0,to:x.split},{name:'Corners',help:'Sequences that bring all eight corners home.',from:x.split,to:mid},{name:'Edges',help:'These move corners out and put them back while the edges go home.',from:mid,to:n}]:
        [{name:'Make the cube shape',from:0,to:x.split},{name:'Solve the pieces',from:x.split,to:n}]).filter(s=>s.to>s.from)}}
    else Cube.init();
    postMessage({id,r})}
  catch(err){postMessage({id,error:err.message})}};
