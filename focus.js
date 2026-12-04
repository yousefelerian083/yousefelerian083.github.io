/* Focus timer module: pomodoro-style timer with a synced daily log. Keys: f_run (running session), f_log (sessions), f_cfg (durations). */
const FC=()=>{try{return Object.assign({w:25,b:5,snd:1,goal:60},JSON.parse(kvGet('f_cfg')||'{}'))}catch(e){return{w:25,b:5,snd:1,goal:60}}};
const flog=()=>{try{return JSON.parse(kvGet('f_log')||'[]')}catch(e){return[]}};
const frun=()=>{try{return JSON.parse(kvGet('f_run')||'null')}catch(e){return null}};
const todayK=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
function fsave(k,v){kvSet(k,JSON.stringify(v))}
let ftick=null;
function fsecsLeft(r){if(!r)return 0;if(r.paused)return Math.max(0,r.rem||0);return Math.max(0,Math.round(r.dur-(Date.now()-r.st)/1000))}
function fmmss(s){const m=Math.floor(s/60),x=s%60;return String(m).padStart(2,'0')+':'+String(x).padStart(2,'0')}
function fRing(left,dur){const R=70,L=2*Math.PI*R,pct=dur?left/dur:1;return '<svg viewBox="0 0 170 170" style="width:min(74vw,290px);height:min(74vw,290px);display:block;margin:0 auto"><circle cx="85" cy="85" r="'+R+'" fill="none" stroke="var(--bd)" stroke-width="12"/><circle cx="85" cy="85" r="'+R+'" fill="none" stroke="url(#fg)" stroke-width="12" stroke-linecap="round" stroke-dasharray="'+(L*pct)+' '+L+'" transform="rotate(-90 85 85)" style="transition:stroke-dasharray .5s linear"/><defs><linearGradient id="fg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#dc2626"/><stop offset="1" stop-color="#f59e0b"/></linearGradient></defs></svg>'}
function fDone(){const r=frun();if(!r)return;const mins=Math.round(r.dur/60),k=todayK(),log=flog();
 log.push({id:Math.random().toString(36).slice(2,9),d:k,m:mins,l:(r.label||'').trim(),at:Date.now()});fsave('f_log',log);fsave('f_run',null);
 try{navigator.vibrate&&navigator.vibrate([120,60,120,60,220])}catch(e){}toast('خلصت '+mins+' دقيقة'+(r.label?' - '+r.label:''));if(route)route()}
function fStart(mins,label){fsave('f_run',{st:Date.now(),dur:mins*60,label:label||'',paused:false});if(route)route()}
function fPause(){const r=frun();if(!r||r.paused)return;fsave('f_run',Object.assign({},r,{paused:true,rem:fsecsLeft(r)}));if(route)route()}
function fResume(){const r=frun();if(!r)return;fsave('f_run',Object.assign({},r,{paused:false,st:Date.now()-(r.dur-(r.rem||0))*1000,rem:0}));if(route)route()}
function fStop(){if(!confirm('تلغي الجلسة من غير ما تتسجل؟'))return;fsave('f_run',null);if(route)route()}
function fDel(id){const log=flog().map(x=>x.id===id?Object.assign({},x,{x:1}):x);fsave('f_log',log);viewTimer()}
function fSet(w,b){const c=FC();c.w=w;c.b=b;fsave('f_cfg',c);viewTimer()}
function fWeek(){const out=[],log=flog().filter(x=>!x.x);for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);const k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');out.push({k,d,m:log.filter(x=>x.d===k).reduce((s,x)=>s+x.m,0)})}return out}
window.fGoal=function(v){const c=FC();c.goal=Math.max(5,Math.min(600,+v||60));fsave('f_cfg',c);viewTimer();toast('هدف النهاردة: '+c.goal+' دقيقة')};
window.viewTimer=function(){$('ttl').textContent='تركيز';const c=FC(),r=frun(),log=flog().filter(x=>!x.x),k=todayK();
 const todayMins=log.filter(x=>x.d===k).reduce((s,x)=>s+x.m,0);
 const wk=fWeek(),mx=Math.max(1,...wk.map(d=>d.m));
 let h='<h2 style="margin:2px 2px 10px">تركيز</h2>';
 if(r){const left=fsecsLeft(r);
  h+='<div class="card" style="text-align:center;padding:16px"><div style="position:relative">'+fRing(left,r.dur)+'<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none"><b style="font-size:38px;font-variant-numeric:tabular-nums">'+fmmss(left)+'</b><span style="font-size:13px;color:var(--mut)">'+(r.label?esc(r.label):'جلسة تركيز')+(r.paused?' · متوقف مؤقتًا':'')+'</span></div></div>'+
  (r.paused?'<button class="btn" style="margin-top:14px" onclick="fResume()">كمّل</button>':'<button class="btn" style="margin-top:14px;background:var(--card);color:var(--tx);border:1px solid var(--bd);box-shadow:none" onclick="fPause()">إيقاف مؤقت</button>')+
  '<div style="display:flex;gap:10px;margin-top:10px"><button class="btn s" onclick="fDone()">خلصت</button><button class="btn s" onclick="fStop()">إلغاء</button></div></div>';
 }else{
  h+='<div class="card"><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px"><button class="btn s" style="flex:1;min-width:70px;margin:0" onclick="fSet(25,5)">25/5</button><button class="btn s" style="flex:1;min-width:70px;margin:0" onclick="fSet(45,10)">45/10</button><button class="btn s" style="flex:1;min-width:70px;margin:0" onclick="fSet(50,10)">50/10</button><button class="btn s" style="flex:1;min-width:70px;margin:0" onclick="fSet(15,3)">15/3</button></div>'+
  '<input id="flb" maxlength="40" placeholder="هتشتغل على إيه؟ (اختياري)" style="width:100%;box-sizing:border-box;padding:13px;border-radius:14px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit;margin-bottom:12px">'+
  '<button class="btn" onclick="fStart('+c.w+',($(\'flb\')||{}).value||\'\')">ابدأ '+c.w+' دقيقة</button></div>';
 }
 const goal=Math.max(5,+c.goal||60),gp=Math.min(1,todayMins/goal),hit=todayMins>=goal;
 let gstreak=0;{const lg=log;for(let i=0;i<400;i++){const d=new Date();d.setDate(d.getDate()-i);const kk=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');const m=lg.filter(x=>x.d===kk).reduce((a,x)=>a+x.m,0);if(m>=goal)gstreak++;else if(i===0)continue;else break}}
 h+='<div class="card"><div style="display:flex;justify-content:space-between;align-items:baseline"><b>هدف النهاردة</b><b style="font-size:15px;color:'+(hit?'#059669':'var(--pr)')+'">'+(hit?'اتحقق ✓ ':'')+todayMins+' / '+goal+' دقيقة</b></div><div style="height:10px;border-radius:8px;background:var(--bd);overflow:hidden;margin-top:10px"><div style="height:100%;width:'+Math.round(gp*100)+'%;background:'+(hit?'linear-gradient(90deg,#059669,#22c55e)':'linear-gradient(90deg,#dc2626,#f59e0b)')+';border-radius:8px;transition:width .4s"></div></div>'+(gstreak>1?'<div style="font-size:12px;color:var(--mut);margin-top:8px">🔥 '+gstreak+' يوم متتالي وصلت فيه للهدف</div>':'')+'<div style="display:flex;gap:8px;margin-top:10px">'+[30,60,90,120].map(v=>'<button onclick="fGoal('+v+')" style="flex:1;padding:8px 0;border-radius:12px;font:inherit;font-size:12px;border:2px solid '+(v===goal?'var(--pr)':'var(--bd)')+';background:'+(v===goal?'var(--pr)':'var(--card)')+';color:'+(v===goal?'#fff':'var(--tx)')+'">'+v+'د</button>').join('')+'</div></div>';
 h+='<div class="card"><div style="display:flex;justify-content:space-between;align-items:baseline"><b>النهاردة</b><b style="font-size:22px;color:var(--pr)">'+todayMins+' دقيقة</b></div>'+
 '<div style="display:flex;align-items:flex-end;gap:6px;height:64px;margin-top:12px;direction:ltr">'+wk.map(d=>'<div style="flex:1;text-align:center"><div title="'+d.m+'" style="height:'+Math.max(3,d.m/mx*52)+'px;background:'+(d.m?'linear-gradient(180deg,#f59e0b,#dc2626)':'var(--bd)')+';border-radius:6px"></div><div style="font-size:10px;color:var(--mut);margin-top:4px">'+d.d.toLocaleDateString('ar-EG',{weekday:'short'})+'</div></div>').join('')+'</div></div>';
 const tl=log.filter(x=>x.d===k).slice().reverse();
 h+='<div class="card"><b>جلسات النهاردة</b>'+(tl.length?tl.map(x=>'<div style="display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid var(--bd)"><span style="font-size:20px">⏱️</span><div style="flex:1;min-width:0"><b>'+x.m+' دقيقة</b><div style="font-size:12px;color:var(--mut)">'+esc(x.l||'جلسة تركيز')+' · '+new Date(x.at).toLocaleTimeString('ar-EG',{hour:'numeric',minute:'2-digit'})+'</div></div><button onclick="fDel(\''+x.id+'\')" style="background:none;border:0;color:var(--mut);font:inherit;font-size:18px">✕</button></div>').join(''):'<div style="color:var(--mut);font-size:13px;padding:8px 0">مفيش جلسات النهاردة. ابدأ جلسة واحدة بس وهتلاقي فرق.</div>')+'</div>';
 h+='<div style="font-size:12px;color:var(--mut);padding:0 6px 20px">المؤقت بيكمل شغل حتى لو قفلت التطبيق، لأن الوقت بيتحسب من ساعة الجهاز. لو الجلسة خلصت وانت بره، هتلاقيها متسجلة لما ترجع.</div>';
 $('app').innerHTML=h;
 if(ftick)clearInterval(ftick);
 ftick=setInterval(()=>{const rr=frun();if(!rr){clearInterval(ftick);ftick=null;return}const left=fsecsLeft(rr);const b=document.querySelector('#app b[style*="tabular-nums"]');if(b)b.textContent=fmmss(left);const c2=document.querySelector('#app circle[stroke-dasharray]');if(c2){const L=2*Math.PI*70;c2.setAttribute('stroke-dasharray',(L*(left/rr.dur))+' '+L)}if(left<=0){clearInterval(ftick);ftick=null;fDone()}},1000);
};
