/* One-step back everywhere. Keeps a real stack of the screens he visited, so رجوع and Android's back
   always go back to the screen he came from - not to the home screen, and not to a guessed parent. */
(function(){
var stack=[],popping=false,MAX=60;
function norm(h){return '#'+(h?('/'+String(h).replace(/^#?\/?/,'')):'/')}
function dirty(){try{return !!(typeof STK!=='undefined'&&STK.dirty&&STK.dirty())}catch(e){return false}}
function atHome(){var h=location.hash||'';return !h||h==='#/'||h==='#'}
function leave(){ /* at the home screen back does nothing at all - he leaves the app himself */ }
function patchGo(){
  try{
    if(typeof window.go!=='function'||window.go.__navstack)return;
    var orig=window.go;
    var wrapped=function(h){
      var cur=location.hash||'#/';
      var target=norm(h);
      if(!popping&&target!==cur){stack.push(cur);if(stack.length>MAX)stack.shift()}
      popping=false;
      return orig(h);
    };
    wrapped.__navstack=true;
    window.go=wrapped;
  }catch(e){}
}
window.backStep=function(){
  if(dirty()&&!confirm('فيه بيانات مش محفوظة. تحب تسيبها وترجع؟'))return;
  var hs=window.BACKHOOKS||[];
  for(var i=hs.length-1;i>=0;i--){ try{ if(hs[i]()===true)return }catch(e){} }
  patchGo();
  if(stack.length){ var prev=stack.pop(); popping=true; try{ go(String(prev).replace(/^#\/?/,'')); return }catch(e){ popping=false } }
  if(atHome())return;
  var h=location.hash||'';
  go(String(h).replace(/^#\/?/,'').split('/').slice(0,-1).join('/'));
};
window.goBack=function(){ return window.backStep() };   /* every older screen calls this name */
function fix(root){
  try{
    if(atHome()){var bs0=(root||document).querySelectorAll('.back');for(var j=0;j<bs0.length;j++){bs0[j].style.display='none'}}
    var els=(root||document).querySelectorAll('.back,[onclick*="goBack("]');
    for(var i=0;i<els.length;i++){
      var oc=els[i].getAttribute('onclick')||'';
      if(oc.indexOf('goBack(')>=0||((els[i].className||'').indexOf('back')>=0&&oc.indexOf('backStep')<0)) els[i].setAttribute('onclick','backStep()');
    }
  }catch(e){}
}
patchGo();
try{setTimeout(patchGo,0)}catch(e){}
try{setTimeout(patchGo,800)}catch(e){}
fix(document);
try{ new MutationObserver(function(){patchGo();fix(document)}).observe(document.body,{childList:true,subtree:true}); }catch(e){}
try{
  if(window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.App&&Capacitor.Plugins.App.addListener){
    Capacitor.Plugins.App.addListener('backButton',function(){ window.backStep(); });
  }
}catch(e){}
})();
