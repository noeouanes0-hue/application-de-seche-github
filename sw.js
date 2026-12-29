const C='etiage-10', F=['./','css/style.css','js/app.js','js/plus.js','js/rang.js','js/aliments.js','js/elan.js','js/guides.js','js/calc.js','js/data.js','js/store.js','js/ui.js','js/water.js','js/ia.js','lib/zxing.min.js','fonts/figtree.woff2','fonts/familjen.woff2','icons/icon.svg','icons/icon-192.png','manifest.webmanifest'];
const cle=u=>{ const x=new URL(u); return x.origin+x.pathname; };
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('etiage-')&&x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
// Réseau d’abord (toujours revalidé), cache hors connexion
self.addEventListener('fetch',e=>{ if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin) return;
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{ if(r.status===200){const k=r.clone(); e.waitUntil(caches.open(C).then(c=>c.put(cle(e.request.url),k)));} return r; }).catch(async()=>(await caches.match(cle(e.request.url)))||(e.request.mode==='navigate'?caches.match('./'):Response.error()))); });
