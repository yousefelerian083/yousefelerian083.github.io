/* In-app updater: checks version.json, downloads and verifies, then opens the system installer.
   Silent self-install is not possible for a sideloaded app; this hands off to Android's installer. */
(function(){
const VC=18, VN='1.9.0';
const VURL='https://yousefelerian083.github.io/version.json';
const APKURL='https://yousefelerian083.github.io/dl/YousefHub.apk';
let shown=false;
function go(u){
  try{ if(window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.App&&Capacitor.Plugins.App.openUrl){ Capacitor.Plugins.App.openUrl({url:u}); return } }catch(e){}
  location.href=u;
}
function banner(note,url,sha){
  if(document.getElementById('updbar'))return;
  const d=document.createElement('div');
  d.id='updbar';
  d.style.cssText='position:fixed;left:8px;right:8px;bottom:74px;z-index:9000;background:#111;color:#fff;border-radius:16px;padding:12px 14px;box-shadow:0 10px 30px rgba(0,0,0,.35);font-size:14px;line-height:1.7';
  d.innerHTML='<div style="display:flex;gap:10px;align-items:center">'
    +'<div style="flex:1;min-width:0"><b style="font-size:14px">فيه تحديث جديد</b><div style="opacity:.85;font-size:13px">'+(note?String(note).replace(/[<>&]/g,''):'اضغط تحديث عشان تنزّله')+'</div></div>'
    +'<button id="updgo" style="border:0;border-radius:12px;padding:11px 18px;background:#fff;color:#111;font-weight:700;font-size:15px">تحديث</button>'
    +'<button id="updno" style="border:0;background:transparent;color:#fff;opacity:.6;font-size:18px;padding:6px">✕</button></div>';
  document.body.appendChild(d);
  document.getElementById('updno').onclick=()=>{d.remove();shown=false};
  document.getElementById('updgo').onclick=()=>{
    document.getElementById('updgo').textContent='بينزّل…';
    go('yousefhub://install?url='+encodeURIComponent(url||APKURL)+'&sha='+encodeURIComponent(sha||''));
    setTimeout(()=>{const b=document.getElementById('updgo');if(b)b.textContent='تحديث'},8000);
  };
}
function check(){
  if(!navigator.onLine)return;
  fetch(VURL+'?t='+Date.now(),{cache:'no-store'}).then(r=>r.json()).then(j=>{
    if(!j||!(+j.versionCode>VC))return;
    banner(j.note,j.apk,j.sha256);
  }).catch(()=>{});
}
window.UPD={check:check,version:VN,code:VC};
setTimeout(check,3500);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(check,1500)});
})();
