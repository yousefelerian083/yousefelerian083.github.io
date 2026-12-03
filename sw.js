const C='hub-v15',F=['./','./index.html','./content.js','./content2.js','./content3.js','./content4.js','./content5.js','./content6.js','./content7.js','./habits.js','./goals.js','./expenses.js','./manifest.json','./icon.svg'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>Promise.all(F.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>0)))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
/* instant start: answer from cache, refresh the cache in the background (new version shows on next open) */
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/stock/')||u.pathname==='/stock'||u.pathname.startsWith('/.well-known'))return;
e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(hit=>{const net=fetch(e.request,{cache:'no-cache'}).then(r=>{if(r&&r.ok){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c))}return r}).catch(()=>null);return hit||net.then(r=>r||caches.match('./index.html'))}))});
