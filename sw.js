const V='cubelab-v3',FILES=['./','index.html','style.css','engine.js','poly.js','extras.js','teach.js','algs.js','puzzles.js','scan.js','worker.js','learn.js','app.js','features.js','hindi.js','manifest.webmanifest','icon.svg'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('cubelab-')&&x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
/* network first so updates arrive, cache when offline */
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(V).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
