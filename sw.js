const C='orchardiq-web-v3';
const F=['./','index.html','styles.css','app.js','manifest.webmanifest','icon-192.png','icon-512.png','fraunces-latin-700.woff2','manrope-latin-400.woff2','manrope-latin-700.woff2'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('orchardiq')&&x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(h=>h||fetch(e.request).catch(()=>caches.match('index.html'))))});
