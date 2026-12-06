/* الكتب الكبيرة: full PDF books, kept exactly as the original files.
   The PDF bytes live ONLY in this device's IndexedDB (never uploaded, never in the public repo).
   Synced (tiny): key "pb_meta" = {id:{t:title,a:author,n:pages,sz:bytes,at:added,pos:lastPage,bm:[pages],ch:[{t:chapter title,p:page}] his own chapter marks,gone:1 if removed from this device}}
   Reader: pdf.js (Mozilla, Apache-2.0, legacy build) loaded on demand from the app root (pdf.min.js). */
(function(){
const DB='hubpdf',ST='files';
const nfa=n=>Number(n||0).toLocaleString('ar-EG');
const KNOWN=[{pages:268,size:6080597,t:'هذا ديننا',a:'محمد الغزالي'},{pages:365,size:923079,t:'الذكاء العاطفي',a:'دانيال جولمان'}];
function idb(){return new Promise((res,rej)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(ST,{keyPath:'id'});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
async function dbPut(id,blob){const d=await idb();return new Promise((res,rej)=>{const t=d.transaction(ST,'readwrite');t.objectStore(ST).put({id,blob});t.oncomplete=()=>res();t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)})}
async function dbGet(id){const d=await idb();return new Promise((res,rej)=>{const q=d.transaction(ST).objectStore(ST).get(id);q.onsuccess=()=>res(q.result?q.result.blob:null);q.onerror=()=>rej(q.error)})}
async function dbKeys(){const d=await idb();return new Promise((res,rej)=>{const q=d.transaction(ST).objectStore(ST).getAllKeys();q.onsuccess=()=>res(q.result||[]);q.onerror=()=>rej(q.error)})}
async function dbDel(id){const d=await idb();return new Promise((res,rej)=>{const t=d.transaction(ST,'readwrite');t.objectStore(ST).delete(id);t.oncomplete=()=>res();t.onerror=()=>rej(t.error)})}
const PM=()=>{try{return JSON.parse(kvGet('pb_meta')||'{}')||{}}catch(e){return{}}};
/* local mirror of the reading position: written the instant the page changes, so a closed/killed app
   still knows where he stopped even if a cloud copy of pb_meta arrives later and is older. */
const POSK='pb_pos';
const POS=()=>{try{return JSON.parse(localStorage.getItem(POSK)||'{}')||{}}catch(e){return{}}};
function POSSET(id,p){try{const o=POS();if(o[id]&&o[id].p===p)return;o[id]={p:p,ts:Date.now()};localStorage.setItem(POSK,JSON.stringify(o))}catch(e){}}
window.pbPos=function(id){const o=POS();return o[id]?o[id].p:0};
const PS=o=>kvSet('pb_meta',JSON.stringify(o));
function hid(s){let h=5381;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))>>>0;return 'b'+h.toString(36)}
const BUNDLE='books/bundle.json';
let BMAN=null,SEED=null;
/* books baked into the app's own files (APK): seed the bytes into this device on first open.
   meta is written with ts:1 and not dirty, so a synced position from his Google account always wins on a fresh install. */
async function seedBundled(){
  if(SEED)return SEED;
  SEED=(async()=>{
    let man=null;
    try{const r=await fetch(BUNDLE,{cache:'no-store'});if(!r.ok)return 0;man=await r.json()}catch(e){return 0}
    const list=(man&&man.books)||[];if(!list.length)return 0;
    BMAN=list;
    let have=[];try{have=await dbKeys()}catch(e){}
    /* meta first, and merged into whatever is in memory NOW, so a position restored by sync is never overwritten.
       ts:1 and not dirty: the copy in his Google account always wins over these defaults. */
    let m=PM(),ch=0;
    for(let i=0;i<list.length;i++){
      const bk=list[i];if(!bk||!bk.id||!bk.f)continue;
      const cur=m[bk.id];
      if(cur&&(cur.del||cur.gone))continue;
      if(!cur){m[bk.id]={t:bk.t||'كتاب',a:bk.a||'',n:bk.n||0,sz:bk.sz||0,at:1e12+(list.length-i)*1000,pos:1,bm:[],bundle:1};ch=1}
      else{let u=0;if(!cur.bundle){cur.bundle=1;u=1}if(!cur.n&&bk.n){cur.n=bk.n;u=1}if(!cur.t||cur.t==='كتاب'){cur.t=bk.t;u=1}if(!cur.a&&bk.a){cur.a=bk.a;u=1}if(u)ch=1}
    }
    if(ch){try{KV['pb_meta']={v:JSON.stringify(m),ts:1,d:0};kvSave()}catch(e){}}
    for(const bk of list){
      if(!bk||!bk.id||!bk.f)continue;
      const cur2=PM()[bk.id];
      if(cur2&&(cur2.del||cur2.gone))continue;
      if(have.indexOf(bk.id)>=0)continue;
      try{const r=await fetch(bk.f);if(r.ok){const bl=await r.blob();await dbPut(bk.id,new Blob([bl],{type:'application/pdf'}))}}catch(e){}
    }
    return list.length;
  })();
  return SEED;
}
let LIB=null;
function loadLib(){if(window.pdfjsLib)return Promise.resolve();if(LIB)return LIB;LIB=new Promise((res,rej)=>{const s=document.createElement('script');s.src='pdf.min.js';s.onload=()=>{try{pdfjsLib.GlobalWorkerOptions.workerSrc='pdf.worker.min.js'}catch(e){}res()};s.onerror=()=>{LIB=null;rej(new Error('lib'))};document.head.appendChild(s)});return LIB}
window.pbTabs=function(a){const on='background:var(--pr);color:#fff;border-color:var(--pr)',off='background:var(--card);color:var(--tx)';const b='flex:1;border:1px solid var(--bd);border-radius:14px;padding:11px 8px;font:inherit;font-size:14px;font-weight:700';
  return '<div style="display:flex;gap:8px;margin:6px 0 12px"><button style="'+b+';'+(a==='sum'?on:off)+'" onclick="go(\'books\')">الملخصات</button><button style="'+b+';'+(a==='pdf'?on:off)+'" onclick="go(\'books/pdf\')">الكتب الكبيرة</button></div>'};
let R=null;
/* keep the screen on while a book is open (a dense page can take minutes) */
let WL=null;
async function wlAsk(){try{if(!('wakeLock'in navigator)||!navigator.wakeLock)return;if(WL)return;WL=await navigator.wakeLock.request('screen');WL.addEventListener&&WL.addEventListener('release',()=>{WL=null})}catch(e){WL=null}}
function wlDrop(){try{if(WL){WL.release();WL=null}}catch(e){WL=null}}
function pbClose(){wlDrop();try{if(R){window.removeEventListener('scroll',R.onScroll);if(R.io)R.io.disconnect();clearTimeout(R.st);R.flush&&R.flush();if(R.doc)R.doc.destroy();document.documentElement.classList.remove('pbread')}}catch(e){}R=null}
window.pbClose=pbClose;
function pbFlush(){try{if(R&&R.flush)R.flush()}catch(e){}}
window.addEventListener('pagehide',pbFlush);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')pbFlush();else if(R)wlAsk()});
window.addEventListener('beforeunload',pbFlush);
window.addEventListener('blur',pbFlush);
window.addEventListener('freeze',pbFlush);
document.addEventListener('pause',pbFlush);
window.addEventListener('hashchange',()=>{if(!/^#\/?books\/pdf\/.+/.test(location.hash))pbClose()});
function fmtSz(b){return b>1048576?(b/1048576).toFixed(1).replace('.',',')+' ميجا':Math.max(1,Math.round(b/1024))+' كيلو'}
window.viewPdfLib=async function(id){
  $('ttl').textContent='الكتب الكبيرة';
  if(id)return pbOpen(id);
  pbClose();
  const h0=location.hash;
  $('app').innerHTML='<div class="card" style="text-align:center;color:var(--mut);padding:28px">بجهز مكتبتك…</div>';
  try{await seedBundled()}catch(e){}
  if(location.hash!==h0)return;
  let have=[];try{have=await dbKeys()}catch(e){}
  const m=PM(),ids=Object.keys(m).filter(k=>!m[k].del).sort((a,b)=>(m[b].at||0)-(m[a].at||0));
  let h='<button class="back" onclick="go()">'+BACK+'رجوع</button><h2>الكتب</h2>'+pbTabs('pdf');
  h+='<p class="sub">كتبك الكاملة بالشكل الأصلي (PDF). الملف بيتخزن على موبايلك بس، مش بيترفع على أي مكان ومش على الموقع.</p>';
  h+='<input id="pbf" type="file" accept="application/pdf,.pdf" style="display:none" onchange="pbPicked(this)">';
  h+='<button class="btn" onclick="document.getElementById(\'pbf\').click()">＋ إضافة كتاب PDF من الموبايل</button>';
  if(!ids.length)h+='<div class="card" style="text-align:center;color:var(--mut);margin-top:14px;line-height:1.9">مفيش كتب كبيرة لسه.<br>دوس "إضافة كتاب" واختار ملف الـ PDF من ملفات الموبايل.</div>';
  h+=ids.map(k=>{const b=m[k],on=have.indexOf(k)>=0,pos=b.pos||1,n=b.n||0,pc=n?Math.round(pos*100/n):0;
    return '<div class="card" style="padding:15px"><div style="display:flex;gap:12px;align-items:center"><div style="flex:none;width:46px;height:62px;border-radius:8px;background:linear-gradient(135deg,#7c3aed,#ec4899);color:#fff;display:flex;align-items:center;justify-content:center;font-size:22px">📖</div><div style="flex:1;min-width:0"><div style="display:flex;align-items:flex-start;gap:6px"><b style="font-size:16px;display:block;flex:1;min-width:0">'+esc(b.t||'كتاب')+'</b><button onclick="pbEdit(&quot;'+k+'&quot;)" style="flex:none;background:transparent;border:0;color:var(--mut);font:inherit;font-size:12px;padding:2px 4px">تعديل</button></div><div style="font-size:12px;color:var(--mut);margin-top:3px">'+(b.a?esc(b.a)+' · ':'')+nfa(n)+' صفحة'+(b.sz?' · '+fmtSz(b.sz):'')+(b.bundle?' · مدمج في التطبيق':'')+'</div>'+(on?'<div class="bar" style="margin:8px 0 2px"><i style="width:'+pc+'%"></i></div><div style="font-size:12px;color:var(--mut)">وقفت عند صفحة '+nfa(pos)+' من '+nfa(n)+'</div>':'<div style="font-size:12px;color:#b45309;margin-top:6px">الملف مش على الجهاز ده. أضفه تاني من زرار الإضافة وهيرجع لمكان وقفتك.</div>')+'</div></div>'
     +(on?'<div style="display:flex;gap:8px;margin-top:12px"><button class="btn" style="margin:0;flex:1" onclick="go(\'books/pdf/'+k+'\')">'+(pos>1?'كمّل القراءة':'افتح الكتاب')+'</button><button onclick="pbRemove(\''+k+'\')" style="flex:none;background:var(--bg);border:1px solid var(--bd);border-radius:16px;padding:0 14px;font:inherit;font-size:13px;color:#dc2626">شيله من الجهاز</button></div>':'')+'</div>'}).join('');
  let est='';try{if(navigator.storage&&navigator.storage.estimate){const e=await navigator.storage.estimate();est=' · المساحة المستخدمة '+fmtSz(e.usage||0)}}catch(e){}
  const hidB=(BMAN||[]).filter(x=>{const e=m[x.id];return e&&(e.gone||e.del)});
  if(hidB.length)h+='<button class="btn s" onclick="pbRestoreBundled()">رجّع الكتب المدمجة ('+nfa(hidB.length)+')</button>';
  h+='<div style="font-size:11px;color:var(--mut);margin:10px 4px;line-height:1.8">'+(BMAN&&BMAN.length?'الكتب المدمجة في التطبيق بترجع لوحدها بعد أي تحديث. أي كتاب تضيفه بنفسك احتفظ بنسخته الأصلية عندك، لأن مسح بيانات التطبيق بيمسح نسخته من الموبايل.':'احتفظ بنسخة الملف الأصلي عندك (واتساب أو درايف). لو مسحت بيانات التطبيق من إعدادات الموبايل، الكتب المخزنة هنا بتتمسح ولازم تضيفها تاني.')+est+'</div>';
  $('app').innerHTML=h;
  try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}
};
window.pbPicked=async function(inp){
  const f=inp.files&&inp.files[0];inp.value='';if(!f)return;
  if(!/\.pdf$/i.test(f.name)&&f.type!=='application/pdf'){toast('اختار ملف PDF');return}
  toast('بقرا الملف…');
  try{await loadLib();const buf=await f.arrayBuffer();
    const doc=await pdfjsLib.getDocument({data:buf.slice(0)}).promise;const n=doc.numPages;let info={};try{info=(await doc.getMetadata()).info||{}}catch(e){}doc.destroy();
    const kn=KNOWN.find(x=>x.pages===n&&Math.abs(x.size-f.size)<2000);
    const t0=kn?kn.t:((info.Title&&info.Title.trim().length>2&&!/^[\x00-\x7f]*$/.test(info.Title)?info.Title.trim():'')||f.name.replace(/\.pdf$/i,'')),a0=kn?kn.a:(info.Author||'');
    const o=document.createElement('div');o.id='pbm';o.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:60;display:flex;align-items:flex-end';
    const inpS='width:100%;padding:13px;border-radius:14px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit;box-sizing:border-box;margin-top:8px';
    o.innerHTML='<div style="background:var(--card);color:var(--tx);width:100%;border-radius:24px 24px 0 0;padding:18px 18px max(18px,env(safe-area-inset-bottom))"><b style="font-size:17px">إضافة الكتاب</b><div style="font-size:12px;color:var(--mut);margin-top:4px">'+nfa(n)+' صفحة · '+fmtSz(f.size)+'</div><input id="pbt" style="'+inpS+'" placeholder="اسم الكتاب"><input id="pba" style="'+inpS+'" placeholder="المؤلف (اختياري)"><button class="btn" id="pbok">حفظ على الموبايل</button><button class="btn" style="background:var(--bg);color:var(--tx);border:1px solid var(--bd)" onclick="document.getElementById(\'pbm\').remove()">إلغاء</button></div>';
    document.body.appendChild(o);document.getElementById('pbt').value=t0;document.getElementById('pba').value=a0;
    document.getElementById('pbok').onclick=async()=>{const t=(document.getElementById('pbt').value||'').trim()||t0||'كتاب',au=(document.getElementById('pba').value||'').trim();
      try{let id=hid(f.name+'|'+f.size+'|'+n);
    try{const mm=PM();const dup=Object.keys(mm).find(k=>k!==id&&mm[k]&&!mm[k].del&&!mm[k].gone&&mm[k].n===n&&Math.abs((mm[k].sz||0)-f.size)<2000);if(dup)id=dup}catch(e){}await dbPut(id,new Blob([buf],{type:'application/pdf'}));const m=PM(),old=m[id]||{};m[id]=Object.assign({},old,{t:t,a:au,n:n,sz:f.size,at:old.at||Date.now(),del:0,gone:0});PS(m);o.remove();toast('اتضاف الكتاب');viewPdfLib()}
      catch(e){toast('المساحة مش كفاية أو التخزين مقفول')}};
  }catch(e){toast('الملف ده مش مفهوم أو تالف')}
};
window.pbEdit=function(id){
  const m=PM(),b=m[id];if(!b)return;
  const o=document.createElement('div');o.id='pbm';o.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:60;display:flex;align-items:flex-end';
  const inpS='width:100%;padding:13px;border-radius:14px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit;box-sizing:border-box;margin-top:8px';
  o.innerHTML='<div style="background:var(--card);color:var(--tx);width:100%;border-radius:24px 24px 0 0;padding:18px 18px max(18px,env(safe-area-inset-bottom))"><b style="font-size:17px">بيانات الكتاب</b><input id="pbe1" style="'+inpS+'" placeholder="اسم الكتاب"><input id="pbe2" style="'+inpS+'" placeholder="المؤلف (اختياري)"><button class="btn" id="pbeok">حفظ</button><button class="btn" style="background:var(--bg);color:var(--tx);border:1px solid var(--bd)" onclick="document.getElementById(Q).remove()">إلغاء</button></div>'.replace(/Q/g, "'pbm'");
  document.body.appendChild(o);
  document.getElementById('pbe1').value=b.t||'';
  document.getElementById('pbe2').value=b.a||'';
  document.getElementById('pbeok').onclick=()=>{
    const t=(document.getElementById('pbe1').value||'').trim()||b.t||'كتاب',au=(document.getElementById('pbe2').value||'').trim();
    try{const mm=PM();if(mm[id]){mm[id].t=t;mm[id].a=au;PS(mm)}}catch(e){}
    o.remove();toast('اتحفظ');viewPdfLib();
  };
};
window.pbRestoreBundled=async function(){
  try{const m=PM();(BMAN||[]).forEach(x=>{delete m[x.id]});PS(m)}catch(e){}
  SEED=null;try{await seedBundled()}catch(e){}
  viewPdfLib();
};
window.pbRemove=function(id){const m=PM(),b=m[id]||{};
  const o=document.createElement('div');o.id='pbm';o.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:60;display:flex;align-items:flex-end';
  o.innerHTML='<div style="background:var(--card);color:var(--tx);width:100%;border-radius:24px 24px 0 0;padding:18px 18px max(18px,env(safe-area-inset-bottom))"><b style="font-size:17px">شيل "'+esc(b.t||'')+'" من الجهاز؟</b><div style="font-size:13px;color:var(--mut);margin:8px 0;line-height:1.8">ده بيمسح نسخة الملف من الموبايل بس. مكان وقفتك والعلامات بتفضل محفوظة، ولو ضفت نفس الملف تاني هيرجع لمكانه.</div><button class="btn" style="background:#dc2626" onclick="pbRemoveDo(\''+id+'\')">شيله</button><button class="btn" style="background:var(--bg);color:var(--tx);border:1px solid var(--bd)" onclick="document.getElementById(\'pbm\').remove()">إلغاء</button></div>';
  document.body.appendChild(o)};
window.pbRemoveDo=async function(id){try{await dbDel(id);const m=PM();if(m[id]){m[id].gone=1;PS(m)}}catch(e){}const o=document.getElementById('pbm');if(o)o.remove();viewPdfLib()};
/* ---------------- reader ---------------- */
async function pbOpen(id){
  pbClose();
  const m=PM(),b=m[id];if(!b){go('books/pdf');return}
  try{$('ttl').textContent=b.t||'الكتب الكبيرة'}catch(e){}
  $('app').innerHTML='<div class="card" style="text-align:center;color:var(--mut);padding:28px">بفتح الكتاب…</div>';
  let blob=null;try{blob=await dbGet(id)}catch(e){}
  if(!blob){toast('الملف مش على الجهاز ده');go('books/pdf');return}
  try{await loadLib()}catch(e){$('app').innerHTML='<button class="back" onclick="go(\'books/pdf\')">'+BACK+'رجوع</button><div class="card" style="text-align:center;color:var(--mut)">محتاج نت مرة واحدة عشان قارئ الـ PDF يتحمل، بعدها بيشتغل أوفلاين.</div>';return}
  let doc;try{doc=await pdfjsLib.getDocument({data:new Uint8Array(await blob.arrayBuffer())}).promise}catch(e){$('app').innerHTML='<button class="back" onclick="go(\'books/pdf\')">'+BACK+'رجوع</button><div class="card" style="text-align:center;color:var(--mut)">الملف ده مش بيتفتح. شيله وضيفه تاني.</div>';return}
  const n=doc.numPages;let first=await doc.getPage(1);const vp1=first.getViewport({scale:1});
  let startAt=Math.min(n,Math.max(1,b.pos||1));
  try{const mir=POS()[id];if(mir&&mir.p>=1&&mir.p<=n&&mir.p!==startAt){startAt=mir.p;
    const mm2=PM();if(mm2[id]){mm2[id].pos=mir.p;PS(mm2)}}}catch(e){}
  R={id,doc,n,ratio:vp1.height/vp1.width,zoom:1,night:localStorage.getItem('pb_night')==='1',cur:startAt,els:[],active:new Map(),bm:(b.bm||[]).slice(),ch:(b.ch||[]).filter(x=>x&&x.t&&x.p).slice().sort((a,b)=>a.p-b.p)};
  POSSET(id,startAt);
  document.documentElement.classList.add('pbread');
  const bar='display:flex;align-items:center;gap:6px;background:var(--card);border:1px solid var(--bd);border-radius:16px;padding:7px 8px;margin:0 0 6px;box-shadow:var(--sh)';
  const bt='flex:none;min-width:38px;height:38px;border-radius:12px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit;font-size:16px;padding:0 8px';
  $('app').innerHTML='<style>html.pbread main{padding-left:8px;padding-right:8px}.pbpg{background:#fff;margin:0 auto 10px;box-shadow:0 2px 10px rgba(0,0,0,.18);position:relative;overflow:hidden}.pbpg canvas{display:block;width:100%;height:100%}.pbn .pbpg canvas{filter:invert(1) hue-rotate(180deg)}.pbn .pbpg{background:#111}</style>'
   +'<div style="font-size:14px;font-weight:700;margin:0 4px 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+esc(b.t||'')+'</div>'
   +'<div id="pbst" style="position:sticky;top:64px;z-index:4;background:var(--bg);padding:0 0 2px">'
   +'<div style="'+bar+'"><button id="pbpg" style="'+bt+';flex:1;font-size:14px" onclick="pbJump()"></button><button id="pbbm" style="'+bt+'" onclick="pbMark()" aria-label="علامة">☆</button><button style="'+bt+'" onclick="pbToc()" aria-label="الفهرس">☰</button><button style="'+bt+'" onclick="pbZoom(-.25)" aria-label="تصغير">−</button><button style="'+bt+'" onclick="pbZoom(.25)" aria-label="تكبير">＋</button><button id="pbnt" style="'+bt+'" onclick="pbNight()" aria-label="وضع الليل">🌙</button></div>'
   +'<div id="pbs" style="position:relative;height:24px;margin:2px 8px 10px;touch-action:none;cursor:pointer"><div style="position:absolute;left:0;right:0;top:9px;height:5px;border-radius:3px;background:var(--bd)"></div><div id="pbsf" style="position:absolute;right:0;top:9px;height:5px;border-radius:3px;background:var(--pr);width:0"></div><div id="pbsk" style="position:absolute;right:0;top:5px;width:14px;height:14px;border-radius:50%;background:var(--pr);margin-right:-7px;box-shadow:0 1px 4px rgba(0,0,0,.35)"></div></div></div>'
   +'<div id="pbw" style="overflow-x:auto;overflow-y:visible"><div id="pbp"></div></div>';
  buildPages();
  const sb=document.getElementById('pbs');
  if(sb){let drag=false;
    sb.addEventListener('pointerdown',e=>{drag=true;try{sb.setPointerCapture(e.pointerId)}catch(x){};pbSeek(e);e.preventDefault()});
    sb.addEventListener('pointermove',e=>{if(drag){pbSeek(e);e.preventDefault()}});
    sb.addEventListener('pointerup',e=>{drag=false;try{sb.releasePointerCapture(e.pointerId)}catch(x){}});
    sb.addEventListener('pointercancel',()=>{drag=false});}
  R.onScroll=()=>{if(R.raf)return;R.raf=requestAnimationFrame(()=>{R.raf=0;detect()})};window.addEventListener('scroll',R.onScroll,{passive:true});
  R.io=new IntersectionObserver(es=>{es.forEach(e=>{const i=+e.target.dataset.i;if(e.isIntersecting)renderPg(i);else dropPg(i)})},{rootMargin:'1400px 0px'});
  R.els.forEach(e=>R.io.observe(e));
  setNight();updUI();wlAsk();
  const goto=R.cur;requestAnimationFrame(()=>{scrollToPg(goto,true)});
  R.flush=()=>{try{
    POSSET(id,R.cur);
    const mm=PM(),e0=mm[id];if(!e0)return;
    const samePos=(e0.pos||1)===R.cur,sameBm=(e0.bm||[]).join(',')===R.bm.slice().sort((a,b)=>a-b).join(',');
    if(samePos&&sameBm)return;
    /* a page he actually reached is the newest truth on this device: save it and let it sync up.
       (only the seeded default position stays local-only until the first sync, so an old install's
       position in his Google account is not overwritten by a default page 1) */
    e0.pos=R.cur;e0.bm=R.bm.slice();
    if(!localStorage.getItem('hub_sync_at')&&e0.bundle&&!R.bm.length&&R.cur===1){
      KV['pb_meta']={v:JSON.stringify(mm),ts:1,d:0};kvSave();return;
    }
    PS(mm);
  }catch(e){}};
}
function pw(){const w=document.getElementById('pbw');return Math.max(200,(w?w.clientWidth:360)*R.zoom)}
function buildPages(){const p=document.getElementById('pbp');p.innerHTML='';R.els=[];const w=pw();p.style.width=w+'px';p.style.margin='0 auto';
  for(let i=1;i<=R.n;i++){const d=document.createElement('div');d.className='pbpg';d.dataset.i=i;d.style.width=w+'px';d.style.height=Math.round(w*R.ratio)+'px';p.appendChild(d);R.els.push(d)}}
async function renderPg(i){const el=R.els[i-1];if(!el||R.active.has(i))return;R.active.set(i,1);
  try{const pg=await R.doc.getPage(i);if(!R.els[i-1]||R.els[i-1]!==el||!el.isConnected){R.active.delete(i);return}
    const vp=pg.getViewport({scale:1}),w=pw(),sc=w/vp.width;let dpr=Math.min(window.devicePixelRatio||1,2);const px=vp.width*sc*dpr*vp.height*sc*dpr;if(px>5e6)dpr*=Math.sqrt(5e6/px);
    const v=pg.getViewport({scale:sc*dpr});const c=document.createElement('canvas');c.width=Math.floor(v.width);c.height=Math.floor(v.height);
    el.style.height=Math.round(w*vp.height/vp.width)+'px';
    await pg.render({canvasContext:c.getContext('2d'),viewport:v}).promise;
    if(R.active.get(i)===1){el.innerHTML='';el.appendChild(c);R.active.set(i,2)}
  }catch(e){R.active.delete(i)}}
function dropPg(i){const el=R.els[i-1];if(!el)return;R.active.delete(i);el.innerHTML=''}
function detect(){if(!R)return;const mid=window.innerHeight*0.35;let best=R.cur;
  const s=Math.max(0,R.cur-6),e=Math.min(R.n,R.cur+6);let found=false;
  for(let i=s;i<=e;i++){const r=R.els[i-1].getBoundingClientRect();if(r.top<=mid&&r.bottom>mid){best=i;found=true;break}}
  if(!found){for(let i=1;i<=R.n;i++){const r=R.els[i-1].getBoundingClientRect();if(r.bottom>mid){best=i;break}}}
  if(best!==R.cur){R.cur=best;POSSET(R.id,best);updUI();clearTimeout(R.st);R.st=setTimeout(()=>R.flush&&R.flush(),600)}}
function pbSeek(e){if(!R)return;const b=document.getElementById('pbs');if(!b)return;const r=b.getBoundingClientRect();
  const x=(e&&e.clientX!=null)?e.clientX:r.right;let f=(r.right-x)/Math.max(1,r.width);f=Math.min(1,Math.max(0,f));
  const p=Math.round(1+f*(R.n-1));scrollToPg(p,true);if(R.flush)R.flush();}
window.pbSeek=pbSeek;
function updUI(){const b=document.getElementById('pbpg');if(b)b.textContent='صفحة '+nfa(R.cur)+' من '+nfa(R.n);
  try{const pc=Math.round(R.cur*100/Math.max(1,R.n)),f=document.getElementById('pbsf'),k=document.getElementById('pbsk');
    if(f)f.style.width=pc+'%';if(k)k.style.right=pc+'%'}catch(e){}const k=document.getElementById('pbbm');if(k){const on=R.bm.indexOf(R.cur)>=0;k.textContent=on?'★':'☆';k.style.color=on?'#f59e0b':''}}
function scrollToPg(i,instant){i=Math.min(R.n,Math.max(1,i));const el=R.els[i-1];if(!el)return;const top=el.getBoundingClientRect().top+window.scrollY-120;window.scrollTo({top:Math.max(0,top),behavior:instant?'auto':'smooth'});R.cur=i;POSSET(R.id,i);updUI()}
window.pbJump=function(){if(!R)return;const o=document.createElement('div');o.id='pbm';o.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:60;display:flex;align-items:flex-end';
  const bm=R.bm.slice().sort((a,b)=>a-b);
  o.innerHTML='<div style="background:var(--card);color:var(--tx);width:100%;border-radius:24px 24px 0 0;padding:18px 18px max(18px,env(safe-area-inset-bottom));max-height:80vh;overflow:auto"><b style="font-size:17px">روح لصفحة</b><div style="display:flex;gap:8px;margin-top:10px"><input id="pbj" type="number" inputmode="numeric" min="1" max="'+R.n+'" placeholder="رقم من 1 إلى '+R.n+'" style="flex:1;padding:13px;border-radius:14px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit;box-sizing:border-box"><button class="btn" style="margin:0;width:auto;padding:0 22px" onclick="pbJumpGo()">روح</button></div>'
   +(bm.length?'<div style="margin-top:14px;font-size:13px;color:var(--mut)">علاماتك</div>'+bm.map(p=>'<button onclick="pbGo('+p+')" style="display:block;width:100%;text-align:right;margin-top:8px;padding:12px;border-radius:14px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit">★ صفحة '+nfa(p)+'</button>').join(''):'')+'</div>';
  o.onclick=e=>{if(e.target===o)o.remove()};document.body.appendChild(o);setTimeout(()=>{const j=document.getElementById('pbj');if(j)j.focus()},50)};
window.pbJumpGo=function(){const v=+document.getElementById('pbj').value;if(!(v>=1&&v<=R.n)){toast('رقم صفحة غلط');return}pbGo(v)};
window.pbGo=function(p){const o=document.getElementById('pbm');if(o)o.remove();if(R)scrollToPg(p,true);if(R)R.flush&&R.flush()};
window.pbMark=function(){if(!R)return;const i=R.bm.indexOf(R.cur);if(i>=0)R.bm.splice(i,1);else R.bm.push(R.cur);try{const m=PM();if(m[R.id]){m[R.id].bm=R.bm.slice();PS(m)}}catch(e){}updUI();toast(i>=0?'اتشالت العلامة':'اتحطت علامة')};
window.pbZoom=function(d){if(!R)return;const z=Math.min(3,Math.max(.75,Math.round((R.zoom+d)*100)/100));if(z===R.zoom)return;const cur=R.cur;R.zoom=z;R.active.clear();buildPages();R.els.forEach(e=>R.io.observe(e));requestAnimationFrame(()=>scrollToPg(cur,true))};
function setNight(){const p=document.getElementById('pbp');if(p)p.classList.toggle('pbn',!!R.night);const b=document.getElementById('pbnt');if(b)b.textContent=R.night?'☀️':'🌙'}
window.pbNight=function(){if(!R)return;R.night=!R.night;try{localStorage.setItem('pb_night',R.night?'1':'0')}catch(e){}setNight()};
function pbChSave(){try{const m=PM();if(m[R.id]){m[R.id].ch=R.ch.slice();PS(m)}}catch(e){}}
window.pbToc=async function(){if(!R)return;let ol=null;try{ol=await R.doc.getOutline()}catch(e){}
  const flat=[];if(ol&&ol.length){const walk=(a,d)=>a.forEach(x=>{flat.push({t:x.title,d:d,dest:x.dest});if(x.items&&x.items.length&&d<2)walk(x.items,d+1)});walk(ol,0)}
  window._pbToc=flat;
  const ch=(R.ch||[]).slice().sort((a,b)=>a.p-b.p),bm=(R.bm||[]).slice().sort((a,b)=>a-b);
  let here=-1;ch.forEach((x,i)=>{if(x.p<=R.cur)here=i});
  const old=document.getElementById('pbm');if(old)old.remove();
  const o=document.createElement('div');o.id='pbm';o.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:60;display:flex;align-items:flex-end';
  const row='display:flex;align-items:center;gap:8px;margin-top:8px';
  const bt2='flex:1;min-width:0;text-align:right;padding:12px;border-radius:14px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
  const lbl='margin-top:16px;font-size:13px;color:var(--mut)';
  let h='<b style="font-size:17px">الفهرس</b><div style="font-size:12px;color:var(--mut);margin-top:4px">إنت عند صفحة '+nfa(R.cur)+' من '+nfa(R.n)+'</div>';
  h+='<div style="'+row+'"><input id="pbct" maxlength="40" placeholder="اسم الفصل عند الصفحة دي" style="flex:1;min-width:0;padding:12px;border-radius:14px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit;font-size:14px;box-sizing:border-box"><button class="btn" style="margin:0;width:auto;padding:0 16px;font-size:14px" onclick="pbChAdd()">＋ ضيف</button></div>';
  if(ch.length){h+='<div style="'+lbl+'">فصولك</div>'+ch.map((x,i)=>'<div style="'+row+'"><button onclick="pbGo('+x.p+')" style="'+bt2+(i===here?';border-color:var(--pr)':'')+'">'+esc(x.t)+'<span style="color:var(--mut);font-size:12px"> · صفحة '+nfa(x.p)+(i===here?' · إنت هنا':'')+'</span></button><button onclick="pbChDel('+i+')" aria-label="امسح الفصل" style="flex:none;width:40px;height:40px;border-radius:12px;border:1px solid var(--bd);background:var(--bg);color:#dc2626;font:inherit">✕</button></div>').join('')}
  if(flat.length){h+='<div style="'+lbl+'">فهرس الكتاب</div>'+flat.slice(0,300).map((x,i)=>'<button onclick="pbTocGo('+i+')" style="display:block;width:100%;text-align:right;margin-top:8px;padding:11px 12px;padding-right:'+(12+x.d*16)+'px;border-radius:14px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit;font-size:14px">'+esc(x.t)+'</button>').join('')}
  if(bm.length){h+='<div style="'+lbl+'">علاماتك</div>'+bm.map(p=>'<button onclick="pbGo('+p+')" style="display:block;width:100%;text-align:right;margin-top:8px;padding:11px 12px;border-radius:14px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit;font-size:14px">★ صفحة '+nfa(p)+'</button>').join('')}
  if(!ch.length&&!flat.length)h+='<div style="font-size:12px;color:var(--mut);margin-top:10px;line-height:1.9">الكتاب ده مفيهوش فهرس جاهز. اكتب اسم الفصل فوق ودوس ضيف وهو هيتحفظ على الصفحة اللي إنت واقف عليها، ويفضل معاك بعد أي تحديث أو تنزيل تاني.</div>';
  o.innerHTML='<div style="background:var(--card);color:var(--tx);width:100%;border-radius:24px 24px 0 0;padding:18px;max-height:82vh;overflow:auto">'+h+'</div>';
  o.onclick=e=>{if(e.target===o)o.remove()};document.body.appendChild(o)};
window.pbChAdd=function(){if(!R)return;const el=document.getElementById('pbct');const t=((el&&el.value)||'').trim();if(!t){toast('اكتب اسم الفصل الأول');if(el)el.focus();return}
  const ch=(R.ch||[]).slice(),i=ch.findIndex(x=>x.p===R.cur);
  if(i>=0)ch[i]={t:t,p:R.cur};else ch.push({t:t,p:R.cur});
  ch.sort((a,b)=>a.p-b.p);R.ch=ch;pbChSave();pbToc()};
window.pbChDel=function(i){if(!R||!R.ch||!R.ch[i])return;const t=R.ch[i].t;R.ch.splice(i,1);pbChSave();pbToc();toast('اتشال "'+t+'"')};
window.pbTocGo=async function(i){const x=(window._pbToc||[])[i];if(!x||!R)return;try{let d=x.dest;if(typeof d==='string')d=await R.doc.getDestination(d);const idx=await R.doc.getPageIndex(d[0]);pbGo(idx+1)}catch(e){toast('مقدرتش أوصل للصفحة دي')}};
})();
