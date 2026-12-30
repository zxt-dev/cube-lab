importScripts('engine.js');
onmessage=e=>{const {id,cmd,state,N,opt}=e.data;
  try{const r=cmd==='method'?Cube.method(state,N,opt):cmd==='init'?(Cube.init(),{}):Cube.solve(state,N);postMessage({id,r})}
  catch(err){postMessage({id,error:err.message})}};
