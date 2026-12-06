/* Expenses module: one synced key per month "x_YYYY-MM" (array of entries), budget in "x_budget". Entries are soft-deleted. */
(function(){
const CATS=[['food','🍽️','أكل وشرب','#ea580c'],['home','🏠','البيت والفواتير','#2563eb'],['move','🚗','مواصلات','#0891b2'],['shop','🛍️','تسوق','#db2777'],['health','💊','صحة','#059669'],['edu','📚','تعليم','#7c3aed'],['fun','🎮','ترفيه','#f59e0b'],['gift','🎁','هدايا وصدقات','#e11d48'],['work','🏪','الشغل','#64748b'],['other','📦','أخرى','#94a3b8']];
const INC=[['salary','💼','دخل شغل','#059669'],['other_in','💵','دخل تاني','#22c55e']];
const catOf=(c)=>CATS.concat(INC).find(x=>x[0]===c)||CATS[9];
const pad=n=>String(n).padStart(2,'0');
const dstr=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>dstr(new Date());
const MN=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const nf=n=>Number(n).toLocaleString('ar-EG',{maximumFractionDigits:2});
const ay=n=>Number(n||0).toLocaleString('ar-EG',{useGrouping:false});
let cur=null;const month=()=>cur||(cur=today().slice(0,7));
function load(m){try{return JSON.parse(KV['x_'+m]?KV['x_'+m].v:'[]')||[]}catch(e){return[]}}
function store(m,a){kvSet('x_'+m,JSON.stringify(a))}
function budget(){try{return +(KV['x_budget']?JSON.parse(KV['x_budget'].v):0)||0}catch(e){return 0}}
function sheet(inner){const o=document.createElement('div');o.id='xsh';o.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:50;display:flex;align-items:flex-end';o.onclick=e=>{if(e.target===o)o.remove()};o.innerHTML='<div style="background:var(--card);color:var(--tx);width:100%;border-radius:24px 24px 0 0;padding:18px 18px max(18px,env(safe-area-inset-bottom));max-height:90vh;overflow:auto">'+inner+'</div>';document.body.appendChild(o);return o}
const inp='width:100%;padding:13px;border-radius:14px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit;box-sizing:border-box;margin-top:8px';
function donut(parts,total){if(!total)return '';const r=40,L=2*Math.PI*r;let off=0,s='<svg width="120" height="120" viewBox="0 0 100 100" style="flex:none">';parts.forEach(p=>{const len=p.v/total*L;s+='<circle cx="50" cy="50" r="'+r+'" fill="none" stroke="'+p.c+'" stroke-width="16" stroke-dasharray="'+len+' '+(L-len)+'" stroke-dashoffset="'+(-off)+'" transform="rotate(-90 50 50)"/>';off+=len});return s+'</svg>'}
const budcat=()=>{try{return JSON.parse(kvGet('x_budcat')||'{}')||{}}catch(e){return{}}};
/* ---- recurring monthly items: key x_recur = [{id,n,a,c,t,dom,act,last}] ---- */
const rLoad=()=>{try{const a=JSON.parse(kvGet('x_recur')||'[]');return Array.isArray(a)?a:[]}catch(e){return[]}};
const rSave=a=>kvSet('x_recur',JSON.stringify(a));
const rDay=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
function rPending(m){const a=rLoad().filter(r=>!r.del&&r.act!==0&&r.last!==m);const have=load(m).filter(e=>!e.x).map(e=>e.rec).filter(Boolean);return a.filter(r=>have.indexOf(r.id)<0)}
window.expRecurAdd=function(m){const p=rPending(m);if(!p.length){toast('كله متسجل خلاص');return}
  const dim=new Date(+m.slice(0,4),+m.slice(5,7),0).getDate(),arr=load(m),all=rLoad();
  p.forEach(r=>{const dom=Math.min(Math.max(1,+r.dom||1),dim),d=m+'-'+pad(dom);arr.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,5),a:+r.a||0,n:r.n||'مصروف متكرر',d:d,c:r.c||'other',t:r.t==='in'?'in':'out',rec:r.id});const i=all.findIndex(x=>x.id===r.id);if(i>=0)all[i]=Object.assign({},all[i],{last:m})});
  store(m,arr);rSave(all);cur=m;hap(12);viewExpenses();toast('اتضافوا '+p.length+' حركة')};
window.expRecurSheet=function(){const m=month(),all=rLoad();
  let h='<h3 style="margin:0 0 4px">مصاريف متكررة</h3><p style="margin:0 0 12px;color:var(--mut);font-size:13px">كل شهر بيجي لوحده. تقدر تضيفهم للشهر بزرار واحد.</p>';
  h+=all.filter(r=>!r.del).map(r=>'<div style="display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--bd)"><span style="font-size:20px">'+catOf(r.c)[1]+'</span><div style="flex:1;min-width:0"><b style="font-size:14px">'+esc(r.n||'')+'</b><div style="font-size:12px;color:var(--mut)">'+nf(r.a)+' ج.م · يوم '+(r.dom||1)+' · '+catOf(r.c)[2]+(r.last===m?' · متسجل الشهر ده':'')+'</div></div><button onclick="expRecurDel(\''+r.id+'\')" style="background:var(--bg);border:1px solid var(--bd);border-radius:12px;padding:6px 10px;font:inherit;font-size:12px;color:#dc2626">حذف</button></div>').join('');
  h+='<input id="rrn" maxlength="40" placeholder="الاسم (مثال: الإنترنت)" style="'+inp+'"><input id="rra" type="number" inputmode="decimal" placeholder="المبلغ" style="'+inp+'"><input id="rrd" type="number" inputmode="numeric" min="1" max="31" placeholder="يوم الشهر (1-31)" style="'+inp+'"><div style="display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 12px">'+CATS.slice(0,6).map(x=>'<button onclick="expRecurCat(\''+x[0]+'\')" id="rc_'+x[0]+'" style="padding:8px 12px;border-radius:14px;border:2px solid '+(x[0]===rC?'#0891b2':'var(--bd)')+';background:var(--bg);color:var(--tx);font:inherit;font-size:13px">'+x[1]+' '+x[2]+'</button>').join('')+'</div><button class="btn" onclick="expRecurSave()">+ ضيف المتكرر</button>';
  sheet(h)};
let rC='home';
window.expRecurCat=c=>{rC=c;const o=$('xsh');const n=$('rrn')?$('rrn').value:'',a=$('rra')?$('rra').value:'',d=$('rrd')?$('rrd').value:'';expRecurSheet();setTimeout(()=>{try{$('rrn').value=n;$('rra').value=a;$('rrd').value=d}catch(e){}},20)};
window.expRecurSave=function(){const n=($('rrn').value||'').trim(),a=+$('rra').value,dom=Math.min(31,Math.max(1,+$('rrd').value||1));if(!n){toast('اكتب الاسم');return}if(!(a>0)){toast('اكتب المبلغ');return}const all=rLoad();all.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,5),n:n,a:a,c:rC,t:'out',dom:dom,act:1});rSave(all);expRecurSheet();toast('اتضاف')};
window.expRecurDel=function(id){rSave(rLoad().map(r=>r.id===id?Object.assign({},r,{del:1}):r));expRecurSheet();viewExpenses();toast('اتحذف')};
window.expCatBud=function(k){const b=budcat(),cur=+(b[k]||0);const v=prompt('حد شهري لفئة '+catOf(k)[2]+' (اكتب 0 أو سيب فاضي تلغي الحد)',cur?String(cur):'');if(v===null)return;const n=Math.max(0,+v||0);if(n)b[k]=n;else delete b[k];kvSet('x_budcat',JSON.stringify(b));viewExpenses();toast(n?'اتحفظ الحد':'اتلغى الحد')};
function expTrend(m,spent){
  const [y,mo]=m.split('-').map(Number);
  const ms=[];for(let i=5;i>=0;i--){const d=new Date(y,mo-1-i,1);ms.push(d.getFullYear()+'-'+pad(d.getMonth()+1))}
  const outOf=k=>load(k).filter(e=>!e.x&&e.t!=='in');
  const tots=ms.map(k=>outOf(k).reduce((s,e)=>s+e.a,0));
  const mx=Math.max.apply(null,tots.concat([1])),curT=tots[5],prevT=tots[4];
  let h='<div class="card"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px"><b>آخر ٦ شهور</b>';
  if(prevT>0){const d=curT-prevT,pct=Math.round(Math.abs(d)/prevT*100);
    h+='<span style="font-size:12px;color:'+(d>0?'#dc2626':d<0?'#059669':'var(--mut)')+'">'+(d>0?'+':d<0?'−':'')+nf(Math.abs(d))+' ج.م ('+nf(pct)+'%)</span>'}
  else h+='<span style="font-size:12px;color:var(--mut)">مفيش بيانات للشهر اللي فات</span>';
  h+='</div><div style="display:flex;align-items:flex-end;gap:8px;height:92px;margin-top:12px;direction:ltr">'
   +ms.map((k,i)=>{const v=tots[i],isCur=i===5;return '<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:5px;height:100%">'
     +'<div onclick="expJump(\''+k+'\')" title="'+nf(v)+' ج.م" style="width:100%;height:'+Math.max(3,Math.round(v/mx*62))+'px;border-radius:7px 7px 3px 3px;background:'+(v?(isCur?'linear-gradient(180deg,#0891b2,#155e75)':'#a5c9e8'):'var(--bd)')+';cursor:pointer"></div>'
     +'<span style="font-size:10px;color:'+(isCur?'var(--tx)':'var(--mut)')+';font-weight:'+(isCur?'700':'400')+'">'+MN[+k.slice(5,7)-1].slice(0,3)+'</span></div>'}).join('')+'</div>';
  const byC=k=>{const o={};outOf(k).forEach(e=>o[e.c]=(o[e.c]||0)+e.a);return o};
  const a=byC(ms[5]),b=byC(ms[4]);let best=null;
  Object.keys(a).forEach(k=>{const d=a[k]-(b[k]||0);if(d>0&&(!best||d>best.d))best={k:k,d:d}});
  const dim=new Date(y,mo,0).getDate(),day=new Date().getDate();
  if(m===today().slice(0,7)&&spent>0&&day>2){const proj=Math.round(spent/day*dim);
    h+='<div style="font-size:12px;color:var(--mut);margin-top:11px">لو كملت بنفس المعدل: <b style="color:var(--tx)">~'+nf(proj)+' ج.م</b> الشهر ده</div>'}
  if(best)h+='<div style="font-size:12px;color:var(--mut);margin-top:5px">أكبر زيادة: '+catOf(best.k)[1]+' '+catOf(best.k)[2]+' <b style="color:#dc2626">+'+nf(best.d)+'</b></div>';
  h+='<div style="font-size:11px;color:var(--mut);margin-top:9px">اضغط على أي شهر تشوف تفاصيله.</div></div>';
  return h}
window.expJump=function(k){cur=k;viewExpenses()};
window.viewExpenses=function(){$('ttl').textContent='مصاريف';const bc=budcat(),m=month(),all=load(m).filter(e=>!e.x),out=all.filter(e=>e.t!=='in'),inn=all.filter(e=>e.t==='in');
  const spent=out.reduce((s,e)=>s+e.a,0),inc=inn.reduce((s,e)=>s+e.a,0),bg=budget(),[y,mo]=m.split('-').map(Number);
  let h='<button class="back" onclick="go()">'+BACK+'رجوع</button>';
  h+='<div style="display:flex;justify-content:space-between;align-items:center;margin:6px 0"><button onclick="expMonth(-1)" style="background:none;border:0;font-size:22px;color:var(--tx)">›</button><b style="font-size:18px">'+MN[mo-1]+' '+ay(y)+'</b><button onclick="expMonth(1)" style="background:none;border:0;font-size:22px;color:var(--tx)">‹</button></div>';
  const net=inc-spent,pct=bg?Math.round(spent/bg*100):0;
  h+='<div class="card" style="background:linear-gradient(135deg,#0e7490,#155e75 60%,#1e3a8a);color:#fff;border:0;padding:16px">'
    +'<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">'
    +'<div><div style="font-size:12px;opacity:.85">إجمالي المصروف</div><b style="font-size:25px;line-height:1.3;display:block">'+nf(spent)+'<span style="font-size:12px;font-weight:400;opacity:.85"> ج.م</span></b></div>'
    +'<div style="text-align:left"><div style="font-size:12px;opacity:.85">إجمالي الدخل</div><b style="font-size:25px;line-height:1.3;display:block">'+nf(inc)+'<span style="font-size:12px;font-weight:400;opacity:.85"> ج.م</span></b></div>'
    +'</div>'
    +'<div style="height:1px;background:rgba(255,255,255,.2);margin:13px 0 11px"></div>'
    +'<div style="display:flex;justify-content:space-between;align-items:center"><span style="font-size:13px;opacity:.9">صافي الشهر</span><b style="font-size:19px;color:'+(net<0?'#fecaca':'#bbf7d0')+'">'+(net<0?'−':'+')+nf(Math.abs(net))+' ج.م</b></div>'
    +'<div style="font-size:11px;opacity:.75;margin-top:2px">الدخل − المصروف</div>'
    +(bg?'<div style="margin-top:12px;background:rgba(255,255,255,.13);border-radius:16px;padding:11px 13px"><div style="display:flex;justify-content:space-between;font-size:13px"><span>الميزانية '+nf(bg)+'</span><b>'+pct+'% مستخدم</b></div><div style="height:10px;border-radius:8px;background:rgba(255,255,255,.22);margin:8px 0;overflow:hidden"><div style="height:10px;border-radius:8px;background:'+(pct>100?'#f87171':pct>=85?'#fbbf24':'#a7f3d0')+';width:'+Math.min(100,pct)+'%"></div></div><div style="display:flex;justify-content:space-between;font-size:13px"><span style="opacity:.85">'+(spent>bg?'عديت الميزانية بـ':'فاضل من الميزانية')+'</span><b>'+nf(Math.abs(bg-spent))+' ج.م</b></div></div>'
      :'<div onclick="expBudget()" style="margin-top:12px;background:rgba(255,255,255,.13);border-radius:16px;padding:12px 13px;display:flex;justify-content:space-between;align-items:center;cursor:pointer"><span style="font-size:13px">مفيش ميزانية محددة للشهر ده</span><b style="font-size:13px">حدّدها ›</b></div>')
    +'</div>';
  const rp=rPending(m);
  if(rp.length){const tot=rp.reduce((s,r)=>s+(+r.a||0),0);h+='<div class="card" style="border:1px dashed #0891b2;padding:13px"><div style="display:flex;align-items:center;gap:10px"><div style="flex:1;min-width:0"><b style="font-size:14px">مصاريف متكررة لسه مش متسجلة</b><div style="font-size:12px;color:var(--mut);margin-top:2px">'+rp.length+' حركة · '+nf(tot)+' ج.م</div></div><button onclick="expRecurAdd(\''+m+'\')" style="flex:none;background:linear-gradient(135deg,#0891b2,#155e75);color:#fff;border:0;border-radius:14px;padding:10px 14px;font:inherit;font-size:13px">ضيفهم</button></div></div>'}
  h+=expTrend(m,spent);
  try{const gs=window.gamSummary&&window.gamSummary();if(gs&&gs.n)h+='<div class="card" onclick="go(\'gam\')" style="cursor:pointer;padding:13px"><div style="display:flex;align-items:center;justify-content:space-between"><b>الجمعيات</b><span style="color:var(--mut);font-size:18px">\u2039</span></div>'
   +'<div style="display:flex;gap:14px;margin-top:8px;font-size:13px;align-items:baseline"><span>قسط الشهر: <b style="color:#7c3aed">'+nf(gs.monthly)+'</b></span>'+(gs.next?'<span style="color:var(--mut);font-size:12px">أقرب قسط '+dfmt(gs.next)+'</span>':'')+'</div></div>'}catch(e){}
  try{const ds=window.dbSummary&&window.dbSummary();if(ds)h+='<div class="card" onclick="go(\'debts\')" style="cursor:pointer;padding:13px"><div style="display:flex;align-items:center;justify-content:space-between"><b>الديون</b><span style="color:var(--mut);font-size:18px">\u2039</span></div>'
   +'<div style="display:flex;gap:14px;margin-top:8px;font-size:13px;align-items:baseline"><span>عليا: <b style="color:#dc2626">'+nf(ds.owe)+'</b></span><span>ليا: <b style="color:#059669">'+nf(ds.due)+'</b></span><span style="color:var(--mut);margin-inline-start:auto;font-size:12px">'+(ds.t?nf(ds.t)+' دين مسجل':'اضغط تضيف')+'</span></div></div>'}catch(e){}
  if(!all.length)h+='<div class="card" style="text-align:center;color:var(--mut)">مفيش حركات الشهر ده. سجّل أول مصروف بزرار +.</div>';
  else{const by={};out.forEach(e=>by[e.c]=(by[e.c]||0)+e.a);const parts=Object.keys(by).map(k=>({k,v:by[k],c:catOf(k)[3]})).sort((a,b)=>b.v-a.v);
    if(parts.length)h+='<div class="card"><b>حسب الفئة</b><div style="display:flex;gap:14px;align-items:center;margin-top:10px">'+donut(parts,spent)+'<div style="flex:1">'+parts.map(p=>{const lim=+(bc[p.k]||0),over=!!(lim&&p.v>lim);return '<div style="margin:4px 0"><div onclick="expCatBud(\''+p.k+'\')" style="display:flex;align-items:center;gap:6px;font-size:13px;cursor:pointer"><i style="width:10px;height:10px;border-radius:50%;background:'+p.c+'"></i><span style="flex:1">'+catOf(p.k)[1]+' '+catOf(p.k)[2]+'</span>'+(lim?'<span style="font-size:11px;color:'+(over?'#dc2626':'var(--mut)')+'">'+nf(p.v)+' / '+nf(lim)+'</span>':'<b>'+nf(Math.round(p.v/spent*100))+'%</b>')+'</div>'+(lim?'<div style="height:5px;border-radius:4px;background:var(--bd);margin:4px 0 0 16px;overflow:hidden"><div style="height:100%;width:'+Math.min(100,Math.round(p.v/lim*100))+'%;background:'+(over?'#dc2626':p.c)+';border-radius:4px"></div></div>':'')+'</div>'}).join('')+'</div></div>'+(parts.some(p=>bc[p.k])?'<div style="font-size:12px;color:var(--mut);margin-top:8px">اضغط على أي فئة تحدد لها حد شهري.</div>':'')+'</div>';
    const dim=new Date(y,mo,0).getDate(),dd=Array(dim).fill(0);out.forEach(e=>{const d=+e.d.slice(8,10);if(d>=1&&d<=dim)dd[d-1]+=e.a});const mx=Math.max(...dd,1);
    h+='<div class="card"><b>المصروف اليومي</b><div style="display:flex;align-items:flex-end;gap:2px;height:70px;margin-top:10px;direction:ltr">'+dd.map((v,i)=>'<div title="'+(i+1)+'" style="flex:1;height:'+Math.max(2,v/mx*64)+'px;background:'+(v?'#0891b2':'var(--bd)')+';border-radius:3px"></div>').join('')+'</div><div style="display:flex;justify-content:space-between;font-size:11px;color:var(--mut);direction:ltr"><span>١</span><span>'+nf(dim)+'</span></div><div style="font-size:12px;color:var(--mut);margin-top:6px">متوسط اليوم: '+nf(spent/(m===today().slice(0,7)?new Date().getDate():dim))+' ج.م</div></div>';
    const days={};all.forEach(e=>(days[e.d]=days[e.d]||[]).push(e));
    h+=Object.keys(days).sort().reverse().map(d=>{const dt=new Date(d+'T12:00:00');return '<div style="color:var(--mut);font-size:13px;margin:14px 4px 4px">'+dt.toLocaleDateString('ar-EG',{weekday:'long',day:'numeric',month:'long'})+'</div>'+days[d].map(e=>{const c=catOf(e.c);return '<div class="card" onclick="expEdit(\''+e.id+'\')" style="display:flex;align-items:center;gap:10px;padding:10px 12px;margin:6px 0;cursor:pointer"><span style="font-size:24px">'+c[1]+'</span><div style="flex:1;min-width:0"><b>'+esc(e.n||c[2])+'</b><div style="font-size:12px;color:var(--mut)">'+c[2]+'</div></div><b style="color:'+(e.t==='in'?'#059669':'var(--tx)')+'">'+(e.t==='in'?'+':'−')+nf(e.a)+'</b></div>'}).join('')}).join('')}
  h+='<button class="btn" style="background:var(--card);color:var(--tx);box-shadow:none;border:1px solid var(--bd)" onclick="expBudget()">الميزانية الشهرية</button><button class="btn" style="background:var(--card);color:var(--tx);box-shadow:none;border:1px solid var(--bd)" onclick="expCopy()">نسخ ملخص الشهر</button><button class="btn" style="background:var(--card);color:var(--tx);box-shadow:none;border:1px solid var(--bd)" onclick="expRecurSheet()">مصاريف متكررة</button>';
  h+='<button onclick="expAdd()" aria-label="إضافة" style="position:fixed;left:18px;bottom:84px;z-index:7;width:58px;height:58px;border-radius:50%;border:0;background:linear-gradient(135deg,#059669,#0891b2);color:#fff;font-size:32px;box-shadow:0 8px 20px rgba(5,150,105,.4)">+</button>';
  $('app').innerHTML=h};
window.expMonth=function(n){const [y,m]=month().split('-').map(Number),d=new Date(y,m-1+n,1);cur=d.getFullYear()+'-'+pad(d.getMonth()+1);viewExpenses()};
let et='out',ec='food',eid=null;
function form(e){const c=catOf(ec);return '<h3 style="margin-top:0">'+(eid?'تعديل حركة':'حركة جديدة')+'</h3><div style="display:flex;gap:8px"><button onclick="expType(\'out\')" style="flex:1;padding:11px;border-radius:14px;border:2px solid '+(et==='out'?'#dc2626':'var(--bd)')+';background:var(--bg);color:var(--tx);font:inherit">مصروف</button><button onclick="expType(\'in\')" style="flex:1;padding:11px;border-radius:14px;border:2px solid '+(et==='in'?'#059669':'var(--bd)')+';background:var(--bg);color:var(--tx);font:inherit">دخل</button></div><input id="xa" type="number" inputmode="decimal" placeholder="المبلغ" value="'+(e?e.a:'')+'" style="'+inp+';font-size:26px;text-align:center"><div style="display:flex;flex-wrap:wrap;gap:8px;margin:12px 0">'+(et==='in'?INC:CATS).map(x=>'<button onclick="expCat(\''+x[0]+'\')" style="padding:8px 12px;border-radius:14px;border:2px solid '+(x[0]===ec?x[3]:'var(--bd)')+';background:var(--bg);color:var(--tx);font:inherit;font-size:14px">'+x[1]+' '+x[2]+'</button>').join('')+'</div><input id="xn" maxlength="60" placeholder="ملاحظة (اختياري)" value="'+esc(e?e.n||'':'')+'" style="'+inp+'"><input id="xd" type="date" value="'+(e?e.d:today())+'" style="'+inp+'"><button class="btn" onclick="expSave()">حفظ</button>'+(eid?'<button class="btn" style="background:var(--bg);color:#dc2626;box-shadow:none" onclick="expDel()">حذف</button>':'')}
function keep(){const a=$('xa').value,n=$('xn').value,d=$('xd').value;return{a,n,d}}
function redraw(e){const k=keep();const o=$('xsh').firstChild;o.innerHTML=form(Object.assign({},e||{},{a:k.a,n:k.n,d:k.d}))}
window.expType=t=>{et=t;ec=t==='in'?'salary':'food';redraw()};window.expCat=c=>{ec=c;redraw()};
window.expAdd=function(){eid=null;et='out';ec='food';sheet(form(null));setTimeout(()=>{try{$('xa').focus()}catch(e){}},250)};
window.expEdit=function(id){const e=load(month()).find(x=>x.id===id);if(!e)return;eid=id;et=e.t==='in'?'in':'out';ec=e.c;sheet(form(e))};
window.expSave=function(){const a=+$('xa').value;if(!(a>0)){toast('اكتب مبلغ صحيح');return}const d=$('xd').value||today(),m=d.slice(0,7),n=($('xn').value||'').trim();
  if(eid){const old=month();const arr=load(old),i=arr.findIndex(x=>x.id===eid);if(i>=0){if(d.slice(0,7)===old){arr[i]=Object.assign(arr[i],{a,n,d,c:ec,t:et});store(old,arr)}else{arr[i].x=1;store(old,arr);const t=load(m);t.push({id:eid,a,n,d,c:ec,t:et});store(m,t)}}}
  else{const arr=load(m);arr.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,4),a,n,d,c:ec,t:et});store(m,arr)}
  $('xsh').remove();cur=m;hap(10);viewExpenses();toast('اتحفظت')};
window.expDel=function(){const m=month(),arr=load(m),i=arr.findIndex(x=>x.id===eid);if(i>=0){arr[i].x=1;store(m,arr)}$('xsh').remove();viewExpenses();toast('اتمسحت')};
window.expBudget=function(){sheet('<h3 style="margin-top:0">الميزانية الشهرية</h3><input id="xb" type="number" inputmode="decimal" value="'+(budget()||'')+'" placeholder="مثلا 5000" style="'+inp+'"><button class="btn" onclick="expBudSave()">حفظ</button>')};
window.expBudSave=function(){const v=+$('xb').value||0;kvSet('x_budget',JSON.stringify(v));$('xsh').remove();viewExpenses()};
window.expCopy=function(){const m=month(),all=load(m).filter(e=>!e.x),out=all.filter(e=>e.t!=='in'),by={};out.forEach(e=>by[e.c]=(by[e.c]||0)+e.a);const sp=out.reduce((s,e)=>s+e.a,0),inc=all.filter(e=>e.t==='in').reduce((s,e)=>s+e.a,0);let t='ملخص '+m+'\nالمصروف: '+sp+'\nالدخل: '+inc+'\n';Object.keys(by).sort((a,b)=>by[b]-by[a]).forEach(k=>t+=catOf(k)[2]+': '+by[k]+'\n');try{navigator.clipboard.writeText(t).then(()=>toast('اتنسخ'))}catch(e){prompt('انسخ الملخص',t)}};
})();
