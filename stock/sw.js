const C='stock-v37',F=['./','./zx1.txt','./zx2.txt','./index.html','./manifest.json','./icon.svg','./app-icon.svg'];
const OFF='<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Stock</title><style>body{font-family:system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;background:#f8fafc;color:#0f172a;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0;padding:24px;text-align:center}div{max-width:320px}h1{font-size:19px;margin:0 0 8px}p{font-size:14px;color:#64748b;line-height:1.9;margin:0 0 16px}button{background:#195999;color:#fff;border:0;border-radius:14px;padding:12px 20px;font:inherit;font-size:15px}</style></head><body><div><h1>مفيش نت ولسه مفيش نسخة محفوظة</h1><p>افتح Stock مرة واحدة وانت متصل عشان تتحفظ نسخة تشتغل بدون نت.</p><button onclick="location.reload()">إعادة المحاولة</button></div></body></html>';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>Promise.all(F.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>0)))))});
self.addEventListener('activate',e=>e.waitUntil((async()=>{const ks=await caches.keys();await Promise.all(ks.filter(k=>k.indexOf('stock-')===0&&k!==C).map(k=>caches.delete(k)));const c=await caches.open(C);await Promise.all(F.map(u=>c.match(u).then(h=>h||c.add(new Request(u,{cache:'reload'})).catch(()=>0))));await self.clients.claim()})()));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
 e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r&&r.ok){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c))}return r}).catch(async()=>{
   const hit=(await caches.match(e.request,{ignoreSearch:true}))||(await caches.match('./index.html',{ignoreSearch:true}))||(await caches.match('./',{ignoreSearch:true}));
   if(hit)return hit;
   return new Response(OFF,{status:200,headers:{'Content-Type':'text/html; charset=utf-8'}});
 }))});

self.addEventListener('message',e=>{if(e.data&&e.data.type==='SKIP_WAITING')self.skipWaiting()});
