const C='etiage-3', F=['./','css/style.css','js/app.js','js/calc.js','js/data.js','js/store.js','js/ui.js','js/water.js','js/ia.js','fonts/figtree.woff2','fonts/familjen.woff2','icons/icon.svg','icons/icon-192.png','manifest.webmanifest'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('etiage-')&&x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
// Réseau d’abord, cache hors connexion
self.addEventListener('fetch',e=>{ if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin) return;
  e.respondWith(fetch(e.request).then(r=>{ if(r.ok){const k=r.clone(); e.waitUntil(caches.open(C).then(c=>c.put(e.request,k)));} return r; }).catch(async()=>(await caches.match(e.request,{ignoreSearch:true}))||(e.request.mode==='navigate'?caches.match('./'):Response.error()))); });
