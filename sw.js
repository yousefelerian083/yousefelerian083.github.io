const FIX=`
/* 1.8.5 — Stock opens inside the app, never nested; nothing paints over the page */
(function(){
  function ready(fn){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',fn);else fn()}
  function guards(){
    try{
      if(!document.getElementById('lgfix')){
        var st=document.createElement('style'); st.id='lgfix';
        st.textContent='header{position:relative;z-index:9}#app img{max-width:100%;height:auto;display:block}#app{overflow-x:clip}svg.art,.art{pointer-events:none;max-width:170px;height:auto}.card,.tile,.hero{position:relative}#sf{visibility:hidden}#sf.ok{visibility:visible}';
        document.head.appendChild(st);
      }
    }catch(e){}
  }
  function tabs(){
    try{
      if(typeof NAV!=='undefined'&&Array.isArray(NAV)&&NAV[1]&&NAV[1][0]!=='hub/work'){
        var next=[['','الرئيسية','<path d="M3 11l9-8 9 8v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z"/>'],
          ['hub/work','الشغل','<rect x="4" y="8" width="16" height="11" rx="2"/><path d="M9 8V6a3 3 0 016 0v2M4 13h16"/>'],
          ['hub/money','الفلوس','<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18"/><circle cx="16.5" cy="14.5" r="1.2"/>'],
          ['hub/day','يومياتي','<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>'],
          ['settings','الإعدادات','<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1A1.7 1.7 0 004.6 9a1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>']];
        NAV.length=0; next.forEach(function(n){NAV.push(n)});
        if(typeof navRender==='function')navRender();
      }
    }catch(e){}
    try{
      if(typeof HUBS!=='undefined'&&HUBS.day){HUBS.day.t='يومياتي';HUBS.day.s='الدراسة والكتب والمهام والعادات والمراجعة';
        ['study','books','cards','timer','notes'].forEach(function(k){if(HUBS.day.items.indexOf(k)<0)HUBS.day.items.push(k)})}
    }catch(e){}
  }
  function stockFix(){
    try{
      if(typeof window.viewStock!=='function'||window.viewStock.__fixed)return;
      var orig=window.viewStock;
      window.viewStock=function(v){
        orig.apply(null,arguments);
        var f=document.getElementById('sf'); if(!f)return;
        f.classList.remove('ok');
        var tries=0;
        function kill(){
          try{f.remove()}catch(e){}
          var bad=document.getElementById('sbad');
          if(bad){
            bad.style.display='block';
            bad.innerHTML='<b style="font-size:15px">مش قادر أفتح Stock دلوقتي</b>'+
              '<div style="font-size:13px;color:var(--mut);line-height:1.8;margin:6px 0 12px">Stock مردش زي ما المفروض. جرّب تاني بالزرار اللي تحت، ولو لسه: اقفل التطبيق وافتحه تاني. بيانات Stock على التليفون مش بتضيع.</div>'+
              '<button class="btn" onclick="go(&quot;stock&quot;)">إعادة المحاولة</button>';
          }
        }
        function check(){
          tries++;
          var ok=false;
          try{
            var d=f.contentDocument,w=f.contentWindow;
            var path=(w&&w.location&&w.location.pathname)||'';
            ok=!!(d&&d.title==='Stock'&&path.indexOf('/stock/')===0&&!d.querySelector('nav.nav'));
          }catch(e){ok=false}
          if(ok){f.classList.add('ok');return}
          if(tries>=14){kill();return}
          setTimeout(check,150);
        }
        f.addEventListener('load',function(){tries=0;setTimeout(check,60)});
        setTimeout(check,200);
      };
      window.viewStock.__fixed=true;
    }catch(e){}
  }
  ready(function(){guards();tabs();stockFix();setTimeout(stockFix,1200)});
})();
`;
const C='hub-v82',F=['./','./index.html','./signin.html','./content.js','./content2.js','./content3.js','./content4.js','./content5.js','./content6.js','./content7.js','./content8.js','./content9.js','./content10.js','./content11.js','./content12.js','./cards.js','./dashboard.js','./debts.js','./expenses.js','./focus.js','./gama3ya.js','./goals.js','./habits.js','./leave.js','./notes.js','./pdfbooks.js','./quiz.js','./review.js','./search.js','./study.js','./week.js','./quizbank.js','./quizbank2.js','./quizbank3.js','./quizbank4.js','./quizbank5.js','./quizbank6.js','./quizbank7.js','./quizbank8.js','./quizbank9.js','./quizbank10.js','./quizbank11.js','./quizbank12.js','./quizbank13.js','./holidays.json','./manifest.json','./stockview.js','./updater.js','./backnav.js','./zx1.txt','./zx2.txt','./icon.svg','./pdf.min.js','./pdf.worker.min.js'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>Promise.all(F.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>0)))))});
/* only ever clean this app's own caches: /stock/ keeps its own (stock-vNN) cache on the same origin */
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.indexOf('hub-')===0&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()).catch(()=>0)));
/* instant start: answer from cache, refresh the cache in the background (new version shows on next open) */
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/stock/')||u.pathname==='/stock'||u.pathname.startsWith('/.well-known'))return;
/* page loads: network first so a new release shows the moment it is online; cache is the offline fallback */
if(u.pathname==='/__fix.js'){e.respondWith(new Response(FIX,{headers:{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-cache'}}));return}
if(e.request.mode==='navigate'||u.pathname==='/'||u.pathname.endsWith('/index.html')){e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r&&r.ok){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c));return r.text().then(t=>{const out=t.indexOf('</body>')>=0?t.replace('</body>','<script src="/__fix.js"></script></body>'):t;return new Response(out,{status:r.status,statusText:r.statusText,headers:{'Content-Type':'text/html; charset=utf-8'}})})}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(h=>h||caches.match('./index.html')).then(h=>{
  if(!h)return new Response('',{status:504,headers:{'Content-Type':'text/html; charset=utf-8'}});
  return h.text().then(t=>{
    if(t.indexOf('stockview.js')<0)t=t.replace('</body>','<script src="stockview.js"></script></body>');
    if(t.indexOf('/__fix.js')<0)t=t.replace('</body>','<script src="/__fix.js"></script></body>');
    return new Response(t,{status:200,statusText:'OK',headers:{'Content-Type':'text/html; charset=utf-8'}});
  });
})));return}
/* everything else: instant from cache, refreshed in the background */
e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(hit=>{const net=fetch(e.request,{cache:'no-cache'}).then(r=>{if(r&&r.ok){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c))}return r}).catch(()=>null);return hit||net.then(r=>r||caches.match('./index.html'))}))});
