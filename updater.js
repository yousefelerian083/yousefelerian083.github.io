/* In-app updater: asks version.json, compares against the version Android actually installed,
   downloads and verifies, then hands the file to the system installer. */
(function(){
const VN='1.9.2';
const VC=20;                       /* baked fallback only — the installed package wins */
const VURL='https://yousefelerian083.github.io/version.json';
const APKURL='https://yousefelerian083.github.io/dl/YousefHub.apk';
const SKIPK='upd_skip',PENDK='upd_pending';
let shown=false,remote=null,inst=0;

function ls(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}}
function lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function app(){try{return (window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.App)||null}catch(e){return null}}
function installed(){
 return new Promise(res=>{
  const A=app();
  if(!A||!A.getInfo)return res(VC);
  try{A.getInfo().then(i=>{const b=+(i&&(i.build||i.versionCode||0));res(b>0?b:VC)}).catch(()=>res(VC))}catch(e){res(VC)}
 });
}
function go(u){
 const A=app();
 if(A&&A.openUrl){try{A.openUrl({url:u});return}catch(e){}}
 location.href=u;
}
function mb(n){return (Math.round(n/1048576*10)/10)+' ميجا'}

function build(){
 const d=document.createElement('div');
 d.id='updbar';
 d.style.cssText='position:fixed;left:8px;right:8px;bottom:74px;z-index:9000;background:#111;color:#fff;border-radius:16px;padding:12px 14px;box-shadow:0 10px 30px rgba(0,0,0,.35);font-size:14px;line-height:1.7';
 d.innerHTML='<div style="display:flex;gap:10px;align-items:flex-start">'
  +'<div style="flex:1;min-width:0"><b id="updt" style="font-size:14px">فيه تحديث جديد</b>'
  +'<div id="updm" style="opacity:.85;font-size:13px;margin-top:2px">اضغط تحديث عشان تنزّله</div></div>'
  +'<button id="updgo" style="border:0;border-radius:12px;padding:11px 18px;background:#fff;color:#111;font-weight:700;font-size:15px">تحديث</button>'
  +'<button id="updno" style="border:0;background:transparent;color:#fff;opacity:.75;font-size:13px;padding:8px 4px">إغلاق</button></div>';
 document.body.appendChild(d);
 document.getElementById('updno').onclick=()=>{
  d.remove();shown=false;
  if(remote)lsSet(SKIPK,{code:remote.versionCode,at:Date.now()});
 };
 document.getElementById('updgo').onclick=()=>start(d);
 return d;
}
function text(id,v){const e=document.getElementById(id);if(e)e.textContent=v}
function start(d){
 if(!remote)return;
 lsSet(PENDK,{code:remote.versionCode,at:Date.now()});
 text('updt','بنزّل التحديث');
 text('updm','بينزّل الملف…');
 const b=document.getElementById('updgo');if(b)b.style.display='none';
 go('yousefhub://install?url='+encodeURIComponent(remote.apk||APKURL)+'&sha='+encodeURIComponent(remote.sha256||''));
 setTimeout(()=>{
  if(!document.getElementById('updbar'))return;
  text('updm','لو المثبّت فتح، دوس تحديث وهيكمّل لوحده. لو ما فتحش، جرّب تنزّله من الصفحة.');
  const bb=document.getElementById('updgo');
  if(bb){bb.style.display='';bb.textContent='نزّل من الصفحة';bb.onclick=()=>go(remote.page||remote.apk||APKURL)}
 },9000);
}
/* the native downloader reports here: window.__upd('dl', 42, 3145728) */
window.__upd=function(stage,pct,bytes){
 const d=document.getElementById('updbar');if(!d)return;
 if(stage==='check'){text('updt','بيفحص التحديث');text('updm','بيتأكد من آخر نسخة…');return}
 if(stage==='dl'){text('updt','بنزّل التحديث');text('updm','بينزّل '+(pct?pct+'٪':'')+(bytes?' · '+mb(bytes):''));return}
 if(stage==='verify'){text('updt','بيتأكد من الملف');text('updm','بنتأكد إن الملف سليم قبل التثبيت');return}
 if(stage==='install'){text('updt','بيفتح المثبّت');text('updm','دوس تثبيت في الشاشة اللي هتفتح');return}
 if(stage==='fail'){text('updt','التحديث ما اتركبش');text('updm','جرّب تاني، أو نزّله من الصفحة');return}
};
function pendingFailed(){
 const p=ls(PENDK,null);
 if(!p||!p.code)return false;
 return inst<p.code;
}
function check(opts){
 opts=opts||{};
 if(!navigator.onLine){if(opts.manual&&typeof toast==='function')toast('مفيش نت — جرّب لما النت يرجع');return Promise.resolve(false)}
 return installed().then(n=>{
  inst=n;
  return fetch(VURL+'?t='+Date.now(),{cache:'no-store'}).then(r=>r.json()).then(j=>{
   if(!j||!j.versionCode)return false;
   remote=j;
   const skip=ls(SKIPK,null);
   if(+j.versionCode<=inst){                       /* already on this version or newer */
    lsSet(PENDK,null);
    if(opts.manual&&typeof toast==='function')toast('إنت على آخر نسخة');
    return false;
   }
   if(pendingFailed()&&!shown){                     /* handed off, but the install did not happen */
    const d=build();shown=true;
    text('updt','التحديث ما اتركبش');
    text('updm','نزّله من الصفحة أو جرّب تاني');
    const bb=document.getElementById('updgo');
    if(bb){bb.textContent='نزّل من الصفحة';bb.onclick=()=>go(j.page||j.apk||APKURL)}
    return true;
   }
   if(skip&&skip.code===+j.versionCode){if(opts.manual&&typeof toast==='function')toast('فيه نسخة جديدة — نزّلها من الإعدادات');return false}
   if(shown)return true;
   const d=build();shown=true;
   text('updm',j.note?String(j.note).replace(/[<>&]/g,''):'اضغط تحديث عشان تنزّله');
   return true;
  })
 }).catch(()=>false);
}
window.UPD={check:()=>check({}),manual:()=>check({manual:true}),version:VN,code:VC,installed:()=>inst||VC};
setTimeout(()=>check({}),3500);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(()=>check({}),1500)});
})();
