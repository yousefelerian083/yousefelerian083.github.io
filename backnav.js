/* One-step back everywhere: header رجوع and Android's back pop exactly one level. */
(function(){
function parentOf(h){
  var parts=String(h||'').replace(/^#\/?/,'').split('/').filter(Boolean);
  if(!parts.length)return '';
  parts.pop();
  return parts.join('/');
}
function unsaved(){try{return !!(typeof STK!=='undefined'&&STK.dirty&&STK.dirty())}catch(e){return false}}
function leave(){
  try{ if(window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.App&&Capacitor.Plugins.App.exitApp){Capacitor.Plugins.App.exitApp();return} }catch(e){}
  try{ history.back() }catch(e){}
}
window.backStep=function(){
  if(unsaved()){ if(!confirm('فيه بيانات مش محفوظة. تحب تسيبها وترجع؟'))return; }
  try{ if(typeof STK!=='undefined'&&STK.subBack&&STK.subBack())return }catch(e){}
  var h=location.hash||'';
  if(h&&h!=='#/'&&h!=='#'){ go(parentOf(h)); return }
  leave();
};
function fix(root){
  try{
    var bs=(root||document).querySelectorAll('.back');
    for(var i=0;i<bs.length;i++){ if(bs[i].getAttribute('onclick')!=='backStep()')bs[i].setAttribute('onclick','backStep()'); }
  }catch(e){}
}
fix(document);
try{ new MutationObserver(function(){fix(document)}).observe(document.body,{childList:true,subtree:true}); }catch(e){}
try{
  if(window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.App&&Capacitor.Plugins.App.addListener){
    Capacitor.Plugins.App.addListener('backButton',function(){ window.backStep(); });
  }
}catch(e){}
})();
