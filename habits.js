/* Habits module: per-habit keys "h_<id>" in the synced KV store. Nothing is hard-deleted (archive + restore). */
(function(){
const EMO=['💧','📖','🏃','🕌','😴','🥗','🧠','✍️','🚭','💪','🧘','📵'];
const COL=['#7c3aed','#2563eb','#059669','#ea580c','#db2777','#0891b2'];
const pad=n=>String(n).padStart(2,'0');
const hnf=n=>{try{return Number(n||0).toLocaleString('ar-EG',{maximumFractionDigits:1})}catch(e){return String(n||0)}};
const hy=n=>{try{return Number(n||0).toLocaleString('ar-EG',{useGrouping:false})}catch(e){return String(n||0)}};
const dstr=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>dstr(new Date());
const addDays=(s,n)=>{const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return dstr(d)};
function all(){const o=[];Object.keys(KV).forEach(k=>{if(k.indexOf('h_')===0&&!KV[k].dead){try{const h=JSON.parse(KV[k].v);if(h&&h.id)o.push(h)}catch(e){}}});return o.sort((a,b)=>(a.o||0)-(b.o||0))}
function save(h){kvSet('h_'+h.id,JSON.stringify(h))}
function streak(h){const s=new Set(h.days||[]);let t=today(),c=0;if(!s.has(t))t=addDays(t,-1);while(s.has(t)){c++;t=addDays(t,-1)}return c}
function wkDone(h){const t=today(),d=new Date(t+'T12:00:00'),dow=d.getDay(),start=addDays(t,-dow),st=new Set(h.days||[]);let c=0;for(let i=0;i<7;i++){if(st.has(addDays(start,i)))c++}return c}
function best(h){const a=(h.days||[]).slice().sort();let b=0,c=0,p=null;a.forEach(d=>{c=p&&addDays(p,1)===d?c+1:1;if(c>b)b=c;p=d});return b}
function ring(pct,c){const r=26,L=2*Math.PI*r;return '<svg width="64" height="64" viewBox="0 0 64 64"><circle cx="32" cy="32" r="'+r+'" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="7"/><circle cx="32" cy="32" r="'+r+'" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-dasharray="'+(L*pct)+' '+L+'" transform="rotate(-90 32 32)"/></svg>'}
window.viewHabits=function(sub){if(sub)return habDetail(sub);
  $('ttl').textContent='عادات';
  const list=all().filter(h=>!h.arch),arc=all().filter(h=>h.arch),t=today();
  const done=list.filter(h=>(h.days||[]).indexOf(t)>=0).length,pct=list.length?done/list.length:0;
  const wk=[];for(let i=6;i>=0;i--)wk.push(addDays(t,-i));
  const dn=['ح','ن','ث','ر','خ','ج','س'];
  let h='<button class="back" onclick="go()">'+BACK+'رجوع</button>';
  h+='<div class="card" style="background:linear-gradient(135deg,#7c3aed,#2563eb);color:#fff;display:flex;align-items:center;gap:14px;border:0"><div style="position:relative;width:64px;height:64px">'+ring(pct,'#fff')+'<b style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:15px">'+hnf(Math.round(pct*100))+'%</b></div><div><b style="font-size:19px">النهارده</b><div style="opacity:.92">'+(list.length?hnf(done)+' من '+hnf(list.length)+' اتعملوا':'ضيف أول عادة')+'</div></div></div>';
  if(!list.length)h+='<div class="card" style="text-align:center;color:var(--mut)">لسه مفيش عادات. ابدأ بعادة صغيرة تقدر تلتزم بيها كل يوم.</div>';
  if(!list.length)h+='<div class="card" style="text-align:center;color:var(--mut);font-size:14px">عندك حاجة ليها نهاية وتاريخ مش بتتكرر كل يوم؟ مكانها في <b style="color:var(--pr);cursor:pointer" onclick="go(\'goals\')">أهداف</b>.</div>';
  list.forEach(x=>{const s=new Set(x.days||[]),on=s.has(t),st=streak(x);
    h+='<div class="card" style="padding:12px"><div style="display:flex;align-items:center;gap:10px"><button onclick="habTog(\''+x.id+'\',\''+t+'\')" aria-label="تم" style="width:52px;height:52px;border-radius:50%;border:3px solid '+x.c+';background:'+(on?x.c:'transparent')+';font-size:24px;flex:none;color:#fff">'+(on?'✓':'<span style="filter:none">'+esc(x.e)+'</span>')+'</button><div style="flex:1;min-width:0"><b style="font-size:17px;cursor:pointer" onclick="go(\'habits/'+x.id+'\')">'+esc(x.n)+'</b><div style="color:var(--mut);font-size:13px">'+(x.wk?('الأسبوع ده: '+hnf(wkDone(x))+' من '+hnf(x.wk)+(wkDone(x)>=x.wk?' ✓':'')):(st?'🔥 '+hnf(st)+' يوم متتالي':'ابدأ سلسلتك النهارده')+(best(x)>st?' • أفضل '+hnf(best(x)):''))+'</div></div><button onclick="habMenu(\''+x.id+'\')" style="background:none;border:0;font-size:22px;color:var(--mut)">⋯</button></div>';
    h+='<div style="display:flex;justify-content:space-between;margin-top:10px">'+wk.map(d=>{const dd=new Date(d+'T12:00:00'),y=s.has(d);return '<button onclick="habTog(\''+x.id+'\',\''+d+'\')" style="background:none;border:0;text-align:center;font-size:11px;color:var(--mut)">'+dn[dd.getDay()]+'<div style="width:26px;height:26px;border-radius:50%;margin-top:3px;background:'+(y?x.c:'var(--bd)')+';color:#fff;line-height:26px;font-size:13px">'+(y?'✓':'')+'</div></button>'}).join('')+'</div></div>'});
  h+='<button class="btn" onclick="habAdd()">+ عادة جديدة</button>';
  if(arc.length)h+='<h3 style="margin-top:22px">متأرشفة</h3>'+arc.map(x=>'<div class="card" style="display:flex;align-items:center;gap:10px;padding:10px"><span style="font-size:22px">'+esc(x.e)+'</span><b style="flex:1">'+esc(x.n)+'</b><button class="btn" style="width:auto;margin:0;padding:8px 14px" onclick="habRestore(\''+x.id+'\')">رجّعها</button></div>').join('');
  $('app').innerHTML=h;
};
function sheet(inner){const o=document.createElement('div');o.id='hsh';o.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:50;display:flex;align-items:flex-end';o.onclick=e=>{if(e.target===o)o.remove()};o.innerHTML='<div style="background:var(--card);color:var(--tx);width:100%;border-radius:24px 24px 0 0;padding:18px 18px max(18px,env(safe-area-inset-bottom));max-height:85vh;overflow:auto">'+inner+'</div>';document.body.appendChild(o);return o}
window.habTog=function(id,d){const k='h_'+id;if(!KV[k])return;const h=JSON.parse(KV[k].v),s=new Set(h.days||[]);if(s.has(d))s.delete(d);else{s.add(d);hap(15)}h.days=[...s].sort();save(h);viewHabits()};
let pe='💧',pc=COL[0],pw=0;
window.habAdd=function(){pe=EMO[0];pc=COL[0];pw=0;const o=sheet('<h3 style="margin-top:0">عادة جديدة</h3><input id="hn" maxlength="40" placeholder="اسم العادة (مثلا: شرب 8 أكواب ماية)" style="width:100%;padding:14px;border-radius:14px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit;box-sizing:border-box"><div id="he" style="display:flex;flex-wrap:wrap;gap:8px;margin:14px 0"></div><div id="hc" style="display:flex;gap:10px;margin-bottom:6px"></div><div style="font-size:13px;color:var(--mut);margin-top:10px">كل قد إيه؟</div><div id="hw" style="display:flex;gap:8px;margin:8px 0 4px;flex-wrap:wrap"></div><button class="btn" onclick="habSave()">حفظ</button>');
  const draw=()=>{$('he').innerHTML=EMO.map(e=>'<button onclick="habPick(0,\''+e+'\')" style="font-size:24px;width:46px;height:46px;border-radius:14px;border:2px solid '+(e===pe?'var(--pr)':'var(--bd)')+';background:var(--bg)">'+e+'</button>').join('');$('hc').innerHTML=COL.map(c=>'<button onclick="habPick(1,\''+c+'\')" style="width:36px;height:36px;border-radius:50%;border:3px solid '+(c===pc?'var(--tx)':'transparent')+';background:'+c+'"></button>').join('');$('hw').innerHTML=[[0,'كل يوم'],[2,'مرتين/أسبوع'],[3,'٣/أسبوع'],[5,'٥/أسبوع']].map(a=>'<button onclick="habPick(2,'+a[0]+')" style="padding:8px 12px;border-radius:14px;border:2px solid '+(a[0]===pw?'var(--pr)':'var(--bd)')+';background:'+(a[0]===pw?'var(--pr)':'var(--bg)')+';color:'+(a[0]===pw?'#fff':'var(--tx)')+';font:inherit;font-size:13px">'+a[1]+'</button>').join('')};
  window.habPick=(t,v)=>{if(t===1)pc=v;else if(t===2)pw=v;else pe=v;draw()};draw();setTimeout(()=>{try{$('hn').focus()}catch(e){}},200)};
window.habSave=function(){const n=($('hn').value||'').trim();if(!n){toast('اكتب اسم العادة');return}const id=Date.now().toString(36)+Math.random().toString(36).slice(2,5);save({id,n,e:pe,c:pc,wk:pw||0,days:[],o:Date.now(),made:today()});$('hsh').remove();viewHabits();toast('اتضافت')};
window.habMenu=function(id){const h=JSON.parse(KV['h_'+id].v);sheet('<h3 style="margin-top:0">'+esc(h.e)+' '+esc(h.n)+'</h3><button class="btn" style="background:var(--bg);color:var(--tx);box-shadow:none" onclick="habRename(\''+id+'\')">تعديل الاسم</button><button class="btn" style="background:var(--bg);color:var(--tx);box-shadow:none" onclick="habFreq(\''+id+'\')">تغيير التكرار</button><button class="btn" style="background:var(--bg);color:#dc2626;box-shadow:none" onclick="habArch(\''+id+'\')">أرشفة (تقدر ترجّعها)</button>')};
window.habRename=function(id){const h=JSON.parse(KV['h_'+id].v);const n=prompt('الاسم الجديد',h.n);if(n&&n.trim()){h.n=n.trim().slice(0,40);save(h)}$('hsh')&&$('hsh').remove();viewHabits()};
window.habFreq=function(id){const h=JSON.parse(KV['h_'+id].v);const opts=[[0,'كل يوم'],[2,'مرتين في الأسبوع'],[3,'٣ في الأسبوع'],[5,'٥ في الأسبوع']];const cur=+h.wk||0;const list=opts.map((o,i)=>(i+1)+') '+o[1]+(o[0]===cur?' (الحالي)':'')).join('\n');const v=prompt('اختار رقم التكرار:\n'+list,String(opts.findIndex(o=>o[0]===cur)+1||'1'));if(v===null)return;const n=parseInt(v,10);if(!(n>=1&&n<=opts.length))return;h.wk=opts[n-1][0];save(h);$('hsh')&&$('hsh').remove();viewHabits();toast('اتغيّر التكرار')};
window.habArch=function(id){const h=JSON.parse(KV['h_'+id].v);h.arch=1;save(h);$('hsh')&&$('hsh').remove();viewHabits();toast('اتأرشفت')};
window.habRestore=function(id){const h=JSON.parse(KV['h_'+id].v);h.arch=0;save(h);viewHabits()};

function score(h){const a=new Set(h.days||[]);if(!a.size)return 0;const first=[...a].sort()[0],k=Math.pow(.5,1/13);let sc=0,d=first;const t=today();while(d<=t){sc=sc*k+(a.has(d)?1:0)*(1-k);d=addDays(d,1)}return sc}
const MN=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
let hm=null;
window.habMonth=function(n){hm=hm||new Date();hm=new Date(hm.getFullYear(),hm.getMonth()+n,1);viewHabits(window.__hid)};
window.habDetail=function(id){window.__hid=id;const k='h_'+id;if(!KV[k]){go('habits');return}const h=JSON.parse(KV[k].v);$('ttl').textContent=h.n;
 const s=new Set(h.days||[]),t=today();hm=hm||new Date();const y=hm.getFullYear(),m=hm.getMonth(),dim=new Date(y,m+1,0).getDate(),off=new Date(y,m,1).getDay();
 let last30=0;for(let i=0;i<30;i++)if(s.has(addDays(t,-i)))last30++;
 const sc=Math.round(score(h)*100);
 let cal='<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;text-align:center;font-size:12px;color:var(--mut)">'+['ح','ن','ث','ر','خ','ج','س'].map(d=>'<div>'+d+'</div>').join('');
 for(let i=0;i<off;i++)cal+='<div></div>';
 for(let d=1;d<=dim;d++){const ds=y+'-'+pad(m+1)+'-'+pad(d),on=s.has(ds),fut=ds>t;cal+='<button '+(fut?'disabled':'')+' onclick="habTog(\''+id+'\',\''+ds+'\')" style="aspect-ratio:1;border-radius:10px;border:'+(ds===t?'2px solid var(--pr)':'0')+';background:'+(on?h.c:'var(--bd)')+';color:'+(on?'#fff':'var(--tx)')+';opacity:'+(fut?.35:1)+';font:inherit;font-size:13px">'+hnf(d)+'</button>'}
 cal+='</div>';
 const wks=[];for(let w=7;w>=0;w--){let c=0;for(let i=0;i<7;i++)if(s.has(addDays(t,-(w*7+i))))c++;wks.push(c)}
 const bars='<div style="display:flex;align-items:flex-end;gap:6px;height:80px">'+wks.map((c,i)=>'<div style="flex:1;text-align:center;font-size:11px;color:var(--mut)"><div style="height:'+Math.max(4,c/7*60)+'px;background:'+h.c+';border-radius:6px;opacity:'+(i===7?1:.65)+'"></div>'+hnf(c)+'</div>').join('')+'</div>';
 const box=(a,b)=>'<div class="card" style="flex:1;text-align:center;margin:6px;padding:12px"><b style="font-size:22px">'+a+'</b><div style="font-size:12px;color:var(--mut)">'+b+'</div></div>';
 $('app').innerHTML='<button class="back" onclick="go(\'habits\')">'+BACK+'رجوع</button><div style="text-align:center;font-size:42px">'+esc(h.e)+'</div><h2 style="text-align:center;margin:4px 0">'+esc(h.n)+'</h2>'+
 '<div style="display:flex;flex-wrap:wrap">'+box('🔥 '+hnf(streak(h)),'السلسلة الحالية')+box(hnf(best(h)),'أفضل سلسلة')+box(hnf((h.days||[]).length),'إجمالي الأيام')+box(hnf(Math.round(last30/30*100))+'%','آخر ٣٠ يوم')+'</div>'+
 '<div class="card"><b>قوة العادة: '+hnf(sc)+'%</b><div style="height:10px;border-radius:6px;background:var(--bd);margin-top:8px"><div style="height:10px;border-radius:6px;width:'+sc+'%;background:'+h.c+'"></div></div><div style="font-size:12px;color:var(--mut);margin-top:6px">بتزيد مع الالتزام وبتقل بالتدريج لو فاتك يوم، فيوم واحد مش بيهد تقدمك.</div></div>'+
 '<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><button onclick="habMonth(-1)" style="background:none;border:0;font-size:20px;color:var(--tx)">›</button><b>'+MN[m]+' '+hy(y)+'</b><button onclick="habMonth(1)" style="background:none;border:0;font-size:20px;color:var(--tx)">‹</button></div>'+cal+'</div>'+
 '<div class="card"><b>آخر ٨ أسابيع</b><div style="margin-top:10px">'+bars+'</div></div>'};
})();
