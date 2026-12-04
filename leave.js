/* Work / leave balances.
   Key "w_leave" = {
     start:'YYYY-MM-DD'          start point for rest-day accumulation and holiday counting
     open:{off,sec,rest}         opening balances (editable)
     carry:[{y,days}]            unused official days carried from previous years
     taken:[{id,d,days,from:'off'|'sec'|'rest',note}]
     adj:[{id,d,days,from,note}] manual additions
     extra:[{id,n,d,days,note}]  official holidays he adds himself
     skip:[date]                 holiday dates he removed from the built-in calendar
   }
   Rules implemented:
   - official balance = carry + opening + official holidays inside the year − official days taken this year
   - rest balance     = opening + one day per full 7 days since start − weekly rest days that fall on an official holiday (merged, counted once) − rest days taken
   - secondary balance = opening + additions − taken
   Lunar (Hijri) holiday dates are approximate: they follow the official announcement each year. */
(function(){
const nf=n=>Number(n||0).toLocaleString('ar-EG',{maximumFractionDigits:1});
const T0=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const DS=d=>{try{return new Date(d+'T12:00:00').toLocaleDateString('ar-EG',{day:'numeric',month:'short',year:'numeric'})}catch(e){return d||''}};
const DSHORT=d=>{try{return new Date(d+'T12:00:00').toLocaleDateString('ar-EG',{day:'numeric',month:'long'})}catch(e){return d||''}};
const daysBetween=(a,b)=>{const x=new Date(a+'T12:00:00'),y=new Date(b+'T12:00:00');return Math.round((y-x)/864e5)};
const addDays=(d,n)=>{const x=new Date(d+'T12:00:00');x.setDate(x.getDate()+n);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};

/* payroll month: his salary month closes on closeDay (default 19); a day after that belongs to next salary */
const MNM=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const payClose=()=>{const o=L();return Math.min(28,Math.max(1,+(o.closeDay||19)))};
function payMonthOf(d,cd){const y=+String(d).slice(0,4),m=+String(d).slice(5,7),day=+String(d).slice(8,10);let yy=y,mm=m;
  if(day>(cd||19)){mm++;if(mm>12){mm=1;yy++}}return yy+'-'+String(mm).padStart(2,'0')}
function payLabel(pm){const a=String(pm||'').split('-').map(Number);if(!a[0])return 'مرتب';const cd=payClose();
  return 'مرتب '+MNM[a[1]-1]+' (يقفل '+cd+'/'+String(a[1]).padStart(2,'0')+'/'+a[0]+')'}
const curPay=()=>payMonthOf(T0(),payClose());
function payAge(pm){const a=String(pm||'').split('-').map(Number),b=curPay().split('-').map(Number);if(!a[0])return 99;return (b[0]-a[0])*12+(b[1]-a[1])}
const SAL_MONTHS=2;

/* Egypt official holidays. approx:1 = lunar/announced, treat as expected date. */
const HOL={
 2026:[
  {n:'عيد الميلاد المجيد',d:'2026-01-07'},
  {n:'عيد الشرطة وثورة 25 يناير',d:'2026-01-25'},
  {n:'عيد الفطر',d:'2026-03-20',approx:1},
  {n:'شم النسيم',d:'2026-04-13'},
  {n:'عيد تحرير سيناء',d:'2026-04-25'},
  {n:'عيد العمال',d:'2026-05-01'},
  {n:'عيد الأضحى',d:'2026-05-27',approx:1},
  {n:'رأس السنة الهجرية',d:'2026-06-16',approx:1},
  {n:'ثورة 30 يونيو',d:'2026-06-30'},
  {n:'ثورة 23 يوليو',d:'2026-07-23'},
  {n:'المولد النبوي',d:'2026-08-25',approx:1},
  {n:'عيد القوات المسلحة',d:'2026-10-06'}],
 2027:[
  {n:'عيد الميلاد المجيد',d:'2027-01-07'},
  {n:'عيد الشرطة وثورة 25 يناير',d:'2027-01-25'},
  {n:'عيد الفطر',d:'2027-03-09',approx:1},
  {n:'عيد تحرير سيناء',d:'2027-04-25'},
  {n:'عيد العمال',d:'2027-05-01'},
  {n:'شم النسيم',d:'2027-05-03'},
  {n:'عيد الأضحى',d:'2027-05-17',approx:1},
  {n:'رأس السنة الهجرية',d:'2027-06-06',approx:1},
  {n:'ثورة 30 يونيو',d:'2027-06-30'},
  {n:'ثورة 23 يوليو',d:'2027-07-23'},
  {n:'المولد النبوي',d:'2027-08-14',approx:1},
  {n:'عيد القوات المسلحة',d:'2027-10-06'}]
};
const L=()=>{
  let o=null;try{o=JSON.parse(kvGet('w_leave')||'null')}catch(e){}
  if(!o||typeof o!=='object')o={};
  if(typeof o.open==='number'||typeof o.open==='undefined'){          /* migrate v1 */
    const old={off:+o.open||0,sec:0,rest:0},it=Array.isArray(o.items)?o.items:[];
    o={start:o.from||'',open:old,carry:[],extra:[],
       taken:it.filter(x=>x.t==='taken').map(x=>({id:x.id,d:x.d,days:+x.days||0,from:'off',note:x.note||''})),
       adj:it.filter(x=>x.t==='earned').map(x=>({id:x.id,d:x.d,days:+x.days||0,from:'off',note:x.note||''})).concat(it.filter(x=>x.t==='holiday').map(x=>({id:x.id,n:x.note||'عطلة',d:x.d,days:+x.days||1}))),
       skip:[],closed:[],skipClose:[],closeDay:19};
  }
  o.open=Object.assign({off:0,sec:0,rest:0},o.open||{});
  ['carry','taken','adj','extra','skip','closed','skipClose'].forEach(k=>{if(!Array.isArray(o[k]))o[k]=[]});
  if(!o.closeDay)o.closeDay=19;
  return o;
};
const LS=o=>kvSet('w_leave',JSON.stringify(o));

function holidaysFor(y){const o=L();const base=(HOL[y]||[]).filter(h=>o.skip.indexOf(h.d)<0);const extra=o.extra.filter(x=>!x.del&&String(x.d||'').slice(0,4)===String(y));return base.concat(extra.map(x=>({n:x.n,d:x.d,days:+x.days||1,manual:1})))}

/* official balance for any year, so year close and auto-close use the same maths */
function offFor(yy){const o=L();
  const inY=x=>String(x.d||'').slice(0,4)===String(yy);
  const start=o.start||T0(),refStart=(start.slice(0,4)===String(yy))?start:(yy+'-01-01');
  const hols=holidaysFor(yy).filter(h=>h.d>=refStart&&h.d<=T0()&&h.d<=yy+'-12-31');
  const holDays=hols.reduce((a,h)=>a+(+h.days||1),0);
  const carryTot=o.carry.filter(c=>c.y<yy&&(c.kind!=='sec')).reduce((a,c)=>a+(+c.days||0),0);
  const adjOff=o.adj.filter(x=>x.from==='off'&&inY(x)).reduce((a,x)=>a+(+x.days||0),0);
  const takenOff=o.taken.filter(x=>x.from==='off'&&inY(x)).reduce((a,x)=>a+(+x.days||0),0);
  const carrySec=o.carry.filter(c=>c.y<yy&&c.kind==='sec').reduce((a,c)=>a+(+c.days||0),0);
  const adjSec=o.adj.filter(x=>x.from==='sec'&&inY(x)).reduce((a,x)=>a+(+x.days||0),0);
  const takenSec=o.taken.filter(x=>x.from==='sec'&&inY(x)).reduce((a,x)=>a+(+x.days||0),0);
  return{off:Math.round(((o.open.off||0)+carryTot+adjOff+holDays-takenOff)*10)/10,sec:Math.round(((o.open.sec||0)+carrySec+adjSec-takenSec)*10)/10,holDays:holDays,carryTot:carryTot,adjOff:adjOff,takenOff:takenOff}}
/* carried days are used up first when he takes a day: show what is left of the old year */
function carryBreak(o,yy){const tot=o.carry.filter(c=>c.y<yy&&(c.kind!=='sec')).reduce((a,c)=>a+(+c.days||0),0);
  const taken=o.taken.filter(x=>x.from==='off'&&String(x.d||'').slice(0,4)===String(yy)).reduce((a,x)=>a+(+x.days||0),0);
  const used=Math.min(Math.max(0,tot),Math.max(0,taken));return{tot:tot,used:used,left:Math.max(0,tot-used),byYear:o.carry.filter(c=>c.y<yy&&(c.kind!=='sec')).map(c=>({y:c.y,days:+c.days||0,auto:!!c.auto}))}}
/* year end: the app only PROMPTS him with the summary screen, it never decides for him */
function pendingCloseYear(){try{const o=L();if(!o.start)return null;const y=+T0().slice(0,4),prev=y-1;
  if(+String(o.start).slice(0,4)>prev)return null;
  if((o.closed||[]).some(c=>c.y===prev))return null;
  if((o.skipClose||[]).indexOf(prev)>=0)return null;
  if((o.carry||[]).some(c=>c.y===prev&&c.kind!=='sec'))return null;
  return prev}catch(e){return null}}
window.leaveAutoClose=pendingCloseYear;
window.leaveUndoAuto=function(yy){window.leaveUndoClose(yy)};
/* rest days for any year (they accumulate continuously) */
function restFor(yy){const o=L(),t0=T0(),start=o.start||t0;const end=t0<yy+'-12-31'?t0:yy+'-12-31';
  const span=Math.max(0,daysBetween(start,end)),weeks=Math.floor(span/7);
  let overlap=0;if(weeks>0){holidaysFor(yy).filter(h=>h.d>=start&&h.d<=end).forEach(h=>{const dd=daysBetween(start,h.d);if(dd>=0&&dd%7===0)overlap++})}
  const restEarn=Math.max(0,weeks-overlap);
  const takenRest=o.taken.filter(x=>x.from==='rest'&&String(x.d||'').slice(0,4)<=String(yy)).reduce((a,x)=>a+(+x.days||0),0);
  const adjRest=o.adj.filter(x=>x.from==='rest'&&String(x.d||'').slice(0,4)<=String(yy)).reduce((a,x)=>a+(+x.days||0),0);
  return Math.round(((o.open.rest||0)+restEarn+adjRest-takenRest)*10)/10}
function calc(){
  const o=L(),t0=T0(),y=+t0.slice(0,4),start=o.start||t0;
  const inYear=x=>String(x.d||'').slice(0,4)===String(y);
  /* official */
  const hols=holidaysFor(y);
  const refStart=(start>'0000-01-01'&&start.slice(0,4)===String(y))?start:(y+'-01-01');
  const past=hols.filter(h=>h.d>=refStart&&h.d<=t0);
  const holDays=past.reduce((s,h)=>s+(+h.days||1),0);
  const cb=carryBreak(o,y),carryTot=cb.tot;
  const carrySecTot=o.carry.filter(c=>c.y<y&&c.kind==='sec').reduce((s,c)=>s+(+c.days||0),0);
  const advOf=x=>(x.from==='adv'&&(x.advTo||'off')==='off');
  const takenOff=o.taken.filter(x=>!x.del&&(x.from==='off'||advOf(x))&&inYear(x)).reduce((s,x)=>s+(+x.days||0),0);
  const adjOff=o.adj.filter(x=>x.from==='off'&&inYear(x)).reduce((s,x)=>s+(+x.days||0),0);
  const off=Math.round(((o.open.off||0)+carryTot+adjOff+holDays-takenOff)*10)/10;
  /* rest */
  const span=Math.max(0,daysBetween(start,t0)),weeks=Math.floor(span/7);
  let overlap=0;if(weeks>0){past.forEach(h=>{const dd=daysBetween(start,h.d);if(dd>=0&&dd%7===0)overlap++})}
  const restEarn=Math.max(0,weeks-overlap);
  const takenRest=o.taken.filter(x=>!x.del&&(x.from==='rest'||(x.from==='adv'&&x.advTo==='rest'))).reduce((s,x)=>s+(+x.days||0),0);
  const adjRest=o.adj.filter(x=>x.from==='rest').reduce((s,x)=>s+(+x.days||0),0);
  const rest=Math.round(((o.open.rest||0)+restEarn+adjRest-takenRest)*10)/10;
  /* secondary */
  const takenSec=o.taken.filter(x=>!x.del&&(x.from==='sec'||(x.from==='adv'&&x.advTo==='sec'))&&inYear(x)).reduce((s,x)=>s+(+x.days||0),0);
  const adjSec=o.adj.filter(x=>x.from==='sec'&&inYear(x)).reduce((s,x)=>s+(+x.days||0),0);
  const sec=Math.round(((o.open.sec||0)+carrySecTot+adjSec-takenSec)*10)/10;
  const secUsed=Math.min(Math.max(0,carrySecTot),Math.max(0,takenSec));
  const secCarryLeft=Math.max(0,carrySecTot-secUsed);
  /* salary-deducted days: they belong to a payroll month and clear themselves after 2 payroll months */
  const salAll=o.taken.filter(x=>!x.del&&x.from==='sal').map(x=>Object.assign({},x,{payM:x.payM||payMonthOf(x.d,o.closeDay||19)})).map(x=>Object.assign({},x,{age:payAge(x.payM)}));
  const salPending=salAll.filter(x=>x.age<SAL_MONTHS),salSettled=salAll.filter(x=>x.age>=SAL_MONTHS);
  const salDaysP=salPending.reduce((a,x)=>a+(+x.days||0),0),salDaysS=salSettled.reduce((a,x)=>a+(+x.days||0),0);
  const advAll=o.taken.filter(x=>!x.del&&x.from==='adv').map(x=>Object.assign({},x,{advTo:x.advTo||'off'}));
  const advDays=advAll.reduce((a,x)=>a+(+x.days||0),0);
  /* next holiday + bridge suggestion */
  let upcoming=hols.filter(h=>h.d>=t0).sort((a,b)=>a.d<b.d?-1:1);
  if(!upcoming.length)upcoming=holidaysFor(y+1).sort((a,b)=>a.d<b.d?-1:1);
  const next=upcoming[0]||null;
  let bridge=null;
  if(next){const wd=new Date(next.d+'T12:00:00').getDay();const prev=addDays(next.d,-1),post=addDays(next.d,1);
    const isHol=x=>hols.some(h=>h.d===x);
    if(!isHol(prev))bridge={d:prev,why:'قبل العطلة بيوم'};else if(!isHol(post))bridge={d:post,why:'بعد العطلة بيوم'}}
  const taken=o.taken.slice().sort((a,b)=>a.d<b.d?1:-1);
  const hist=taken.concat(o.adj.map(x=>(Object.assign({},x,{plus:1})))).sort((a,b)=>a.d<b.d?1:-1);
  return{off:off,rest:rest,sec:sec,holDays:holDays,carryTot:carryTot,carryLeft:cb.left,carryUsed:cb.used,carryByYear:cb.byYear,carrySecTot:carrySecTot,secCarryLeft:secCarryLeft,salAll:salAll,salPending:salPending,salSettled:salSettled,salDaysP:salDaysP,salDaysS:salDaysS,advAll:advAll,advDays:advDays,takenOff:takenOff,adjOff:adjOff,restEarn:restEarn,weeks:weeks,overlap:overlap,takenRest:takenRest,sec_taken:takenSec,hols:hols,upcoming:upcoming,next:next,bridge:bridge,hist:hist,start:start,year:y};
}
window.leaveShare=async function(){
  let t='';
  try{
    const c=calc(),N=String.fromCharCode(10);
    t='رصيد إجازاتي — '+c.year+N;
    t+='الرسمي المتبقي: '+nf(c.off)+' يوم'+(c.carryTot?' (منها '+nf(c.carryLeft)+' مرحّلة)':'')+N;
    t+='اتاخد السنة دي: '+nf(c.takenOff)+' يوم'+N;
    t+='الراحة الأسبوعية المتراكمة: '+nf(c.rest)+' يوم'+N;
    if(c.sec)t+='الرصيد الثانوي: '+nf(c.sec)+' يوم'+N;
    if(c.salDaysP>0)t+='خصم من المرتب: '+nf(c.salDaysP)+' يوم'+N;
    if(c.advDays>0)t+='سلفة على الرصيد: '+nf(c.advDays)+' يوم'+N;
    if(c.next)t+='أقرب عطلة رسمية: '+c.next.n+' — '+DSHORT(c.next.d)+(c.next.approx?' (تاريخ متوقع)':'')+N;
    t+='الحساب تقديري، مش بديل عن سجلات الشغل الرسمية.';
    if(navigator.share){await navigator.share({text:t});return}
    await navigator.clipboard.writeText(t);toast('اتنسخ — الصقه في أي مكان');
  }catch(e){try{await navigator.clipboard.writeText(t);toast('اتنسخ')}catch(_){toast('المشاركة مش مدعومة على الجهاز ده')}}
};
window.leaveCalc=calc;

/* ---------- screen ---------- */
const LINP='width:100%;box-sizing:border-box;padding:13px;border-radius:14px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit;margin-bottom:10px';
function lSheet(inner){const o=document.createElement('div');o.id='lsh';o.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:60;display:flex;align-items:flex-end';o.onclick=e=>{if(e.target===o)o.remove()};o.innerHTML='<div style="background:var(--card);color:var(--tx);width:100%;border-radius:24px 24px 0 0;padding:18px 18px max(18px,env(safe-area-inset-bottom));max-height:90vh;overflow:auto">'+inner+'</div>';document.body.appendChild(o);return o}
const lClose=()=>{const o=document.getElementById('lsh');if(o)o.remove()};

window.viewLeave=function(){
  $('ttl').textContent='إجازاتي';
  const c=calc(),o=L();
  let h='<button class="back" onclick="go(\'hub/work\')">'+BACK+'رجوع</button>';
  const pc=pendingCloseYear();
  if(pc)h+='<div class="card" style="border:1px solid #f59e0b;background:rgba(245,158,11,.09)"><div style="display:flex;align-items:center;gap:10px"><div style="flex:1;min-width:0;font-size:13px;line-height:1.7"><b>سنة '+pc+' خلصت</b><br>راجع ملخصها واختار إيه اللي ينتقل للسنة الجديدة.</div><button onclick="leaveCloseYear('+pc+')" style="flex:none;background:linear-gradient(135deg,#0f766e,#14b8a6);color:#fff;border:0;border-radius:14px;padding:10px 13px;font:inherit;font-size:12px">شوف الملخص</button><button onclick="leaveSkipClose('+pc+')" style="flex:none;background:transparent;border:0;color:var(--mut);font:inherit;font-size:11px;padding:6px">مش دلوقتي</button></div></div>';
  const lc=leaveLastClose();
  if(lc)h+='<div class="card" style="border:1px solid #0891b2;background:rgba(8,145,178,.07)"><div style="display:flex;align-items:center;gap:10px"><div style="flex:1;min-width:0;font-size:13px;line-height:1.7"><b>اتقفلت سنة '+lc.y+'</b><br>رسمي: '+(lc.parts.off.carry?'اتحوّل':'اتصفر')+' · ثانوي: '+(lc.parts.sec.carry?'اتحوّل':'اتصفر')+' · راحة: '+(lc.parts.rest.carry?'اتحوّلت':'اتصفرت')+'</div><button onclick="leaveUndoClose('+lc.y+')" style="flex:none;background:var(--bg);border:1px solid var(--bd);border-radius:14px;padding:9px 12px;font:inherit;font-size:12px;color:var(--tx)">رجّعها</button></div></div>';
  /* the three balances only */
  h+='<div class="card" style="background:linear-gradient(135deg,#0f766e,#14b8a6);color:#fff;border:0;padding:16px">'
   +'<div style="font-size:12px;opacity:.9">الرصيد الرسمي المتبقي '+c.year+'</div>'
   +'<b style="font-size:38px;display:block;line-height:1.2;margin:4px 0 2px">'+nf(c.off)+'<span style="font-size:14px;font-weight:400;opacity:.9"> يوم</span></b>'
   +'<div style="font-size:12px;opacity:.9">'+(c.carryTot?'منها '+nf(c.carryLeft)+' مرحّلة · ':'')+'اتاخد '+nf(c.takenOff)+' السنة دي</div></div>';
  h+='<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0">'
   +'<div class="card" style="margin:0;padding:13px"><div style="font-size:12px;color:var(--mut)">راحة أسبوعية متراكمة</div><b style="font-size:26px;display:block;margin-top:2px">'+nf(c.rest)+'<span style="font-size:12px;color:var(--mut);font-weight:400"> يوم</span></b></div>'
   +'<div class="card" style="margin:0;padding:13px"><div style="font-size:12px;color:var(--mut)">الرصيد الثانوي</div><b style="font-size:26px;display:block;margin-top:2px">'+nf(c.sec)+'<span style="font-size:12px;color:var(--mut);font-weight:400"> يوم</span></b></div></div>';
  /* advance + salary status, only when they exist */
  if(c.advDays>0||c.salDaysP>0){h+='<div class="card" style="padding:12px 13px;border:1px dashed #b45309">';
    if(c.advDays>0)h+='<div style="font-size:13px;line-height:1.8"><b style="color:#b45309">سلفة '+nf(c.advDays)+' يوم</b><div style="font-size:12px;color:var(--mut)">اتسجلت على رصيد مش موجود، وبتتخصم لوحدها من أول رصيد جاي.</div></div>';
    if(c.salDaysP>0)h+='<div style="font-size:13px;line-height:1.8;'+(c.advDays>0?'margin-top:8px;border-top:1px solid var(--bd);padding-top:8px':'')+'"><b style="color:#0891b2">خصم من المرتب: '+nf(c.salDaysP)+' يوم</b><div style="font-size:12px;color:var(--mut)">'+esc(payLabel(c.salPending[0]&&c.salPending[0].payM))+'</div></div>';
    h+='</div>'}
  h+='<button class="btn" onclick="leaveTake()">سجّل يوم إجازة</button>';
  h+='<button class="btn s" onclick="leaveShare()" style="margin-top:0">مشاركة الرصيد كنص</button>';
  const monthsLeft=12-(new Date().getMonth()+1);
  if(c.off>0&&monthsLeft<=3)h+='<div style="font-size:12px;color:#b45309;margin:2px 6px 10px;line-height:1.7">'+(monthsLeft===0?'الشهر الأخير من السنة':'فاضل '+monthsLeft+' شهر على آخر السنة')+' · عندك '+nf(c.off)+' يوم رسمي، رتّبهم من السجل أو اقفل السنة.</div>';
  if(c.next)h+='<div class="card"><div style="display:flex;justify-content:space-between;align-items:baseline"><b style="font-size:14px">أقرب عطلة رسمية</b><span style="font-size:12px;color:var(--mut)">'+(c.next.approx?'تاريخ متوقع':'تاريخ ثابت')+'</span></div><div style="font-size:15px;margin-top:6px">'+esc(c.next.n)+' · <b>'+DSHORT(c.next.d)+'</b></div><div style="font-size:12px;color:var(--mut);margin-top:4px">فاضل '+Math.max(0,daysBetween(T0(),c.next.d))+' يوم</div>'+(c.bridge?'<div style="font-size:12px;color:#0891b2;margin-top:8px">لو خدت '+DSHORT(c.bridge.d)+' ('+c.bridge.why+') هتعمل بريدج وتاخد 2 يوم ورا بعض.</div>':'')+'</div>';
  const nTaken=(c.hist||[]).length,nHol=(c.hols||[]).length,nHid=(o.skip||[]).length;
  h+='<div class="card" onclick="go(\'leave/log\')" style="cursor:pointer;padding:14px"><div style="display:flex;align-items:center;gap:10px"><div style="flex:1;min-width:0"><b style="font-size:15px">السجل</b><div style="font-size:12px;color:var(--mut);margin-top:3px">'+nf(nTaken)+' حركة · '+nf(nHol)+' عطلة · '+nf(nHid)+' مخفية · المرحّل والأرصدة وقفل السنة</div></div><span style="color:var(--mut);font-size:18px">\u2039</span></div></div>';
  try{if(o.lastSkip&&o.lastSkip.d&&(Date.now()-(o.lastSkip.at||0))<300000){
    h+='<div class="card" style="border:1px solid #0891b2;background:rgba(8,145,178,.07);padding:12px 13px"><div style="display:flex;align-items:center;gap:10px"><div style="flex:1;min-width:0;font-size:13px"><b>'+esc(holName(o.lastSkip.d))+'</b> شيلناها من عطلاتك<div style="font-size:11px;color:var(--mut);margin-top:2px">'+DS(o.lastSkip.d)+'</div></div><button onclick="leaveUndoSkip(\''+o.lastSkip.d+'\')" style="flex:none;background:linear-gradient(135deg,#0f766e,#14b8a6);color:#fff;border:0;border-radius:14px;padding:10px 14px;font:inherit;font-size:13px">رجّعها</button></div></div>'}}catch(e){}
  h+='<div style="font-size:11px;color:var(--mut);margin:6px 4px 24px;line-height:1.7">الحساب ده تقديري لمساعدتك، مش بديل عن سجلات الشغل الرسمية.</div>';
  $('app').innerHTML=h;
};

window.viewLeaveLog=function(){
  $('ttl').textContent='سجل الإجازات';
  const c=calc(),o=L();
  let h='<button class="back" onclick="go(\'leave\')">'+BACK+'رجوع</button>';
  h+='<div style="display:flex;gap:8px;margin:4px 0 14px"><button class="btn s" style="margin:0;flex:1;background:var(--card);color:var(--tx);border:1px solid var(--bd);box-shadow:none" onclick="leaveSetup()">الأرصدة والبداية</button><button class="btn s" style="margin:0;flex:1;background:var(--card);color:var(--tx);border:1px solid var(--bd);box-shadow:none" onclick="leaveCloseYear()">اقفل سنة '+c.year+'</button></div>';
  /* where the numbers come from */
  const oo=o.open||{},rowL=(lbl,val,sign)=>'<div style="display:flex;justify-content:space-between;font-size:13px;margin-top:6px"><span style="color:var(--mut)">'+lbl+'</span><b>'+(sign||'')+nf(Math.abs(val))+'</b></div>';
  const holCnt=(c.hols||[]).filter(x=>x.d<=T0()).length;
  h+='<div class="card" style="padding:13px"><b style="font-size:14px">من أين جاء الرصيد؟</b><div style="font-size:12px;color:var(--mut);margin-top:2px">تفصيل أرقام سنة '+c.year+'</div>'
   +rowL('رصيد البداية',oo.off||0)
   +(c.carryTot?rowL('مرحّل من سنين سابقة',c.carryTot,'+'):'')
   +rowL('عطلات رسمية محسوبة ('+nf(holCnt)+' عطلة)',c.holDays,'+')
   +(c.adjOff?rowL('إضافات يدوية',c.adjOff,'+'):'')
   +(c.takenOff?rowL('ما أخذته',c.takenOff,'−'):'')
   +'<div style="display:flex;justify-content:space-between;border-top:1px solid var(--bd);margin-top:9px;padding-top:9px;font-size:14px"><b>المتبقي رسمي</b><b>'+nf(c.off)+' يوم</b></div>'
   +'<div style="font-size:12px;color:var(--mut);margin-top:10px;line-height:2;border-top:1px dashed var(--bd);padding-top:9px">الراحة الأسبوعية: بداية '+nf(oo.rest||0)+' + '+nf(c.restEarn)+' أسبوع مكتسب − '+nf(c.takenRest)+' مأخوذ = <b style="color:var(--tx)">'+nf(c.rest)+'</b> يوم<br>الثانوي: بداية '+nf(oo.sec||0)+(c.carrySecTot?' + '+nf(c.carrySecTot)+' مرحّل':'')+' − '+nf(c.sec_taken)+' مأخوذ = <b style="color:var(--tx)">'+nf(c.sec)+'</b> يوم</div></div>';
  if(c.carryByYear&&c.carryByYear.length){h+='<div class="card" style="padding:12px 13px"><b style="font-size:14px">أيام مرحّلة</b>'+c.carryByYear.map(x=>'<div style="display:flex;justify-content:space-between;font-size:13px;margin-top:6px"><span style="color:var(--mut)">من سنة '+x.y+'</span><b>'+nf(x.days)+' يوم</b></div>').join('')+'<div style="font-size:11px;color:var(--mut);margin-top:8px">بتتخصم من القديم الأول. فاضل منها '+nf(c.carryLeft)+'.</div></div>'}
  /* salary days grouped by payroll month */
  if(c.salAll.length){h+='<div style="display:flex;align-items:center;gap:8px;margin:16px 2px 6px"><b style="font-size:13px;color:var(--mut)">خصم من المرتب</b><span style="flex:1;height:1px;background:var(--bd)"></span></div>';
    const byP={};c.salAll.forEach(x=>{(byP[x.payM]=byP[x.payM]||[]).push(x)});
    h+=Object.keys(byP).sort().reverse().map(pm=>{const list=byP[pm],d=list.reduce((a,x)=>a+(+x.days||0),0),done=list[0].age>=SAL_MONTHS;
      return '<div class="card" style="padding:11px 12px;margin:7px 0"><div style="display:flex;justify-content:space-between;align-items:baseline"><b style="font-size:13px">'+esc(payLabel(pm))+'</b><b style="color:'+(done?'var(--mut)':'#0891b2')+'">'+nf(d)+' يوم</b></div>'
       +'<div style="font-size:11px;color:var(--mut);margin-top:3px">'+(done?'خلصت من المرتب · محفوظة في السجل':'متعلقة على المرتب')+'</div>'
       +list.map(x=>'<div style="display:flex;justify-content:space-between;font-size:12px;margin-top:6px;color:var(--mut)"><span>'+DS(x.d)+(x.note?' · '+esc(x.note):'')+'</span><span>'+nf(x.days)+'</span></div>').join('')+'</div>'}).join('');
    h+='<div style="font-size:11px;color:var(--mut);margin:4px 4px 8px;line-height:1.7">الشهر بيقفل يوم '+payClose()+'؛ أي يوم بعده بتبع مرتب الشهر الجاي. الخصم بيفضل ظاهر شهرين، وبعدها بيتقفل تلقائيًا.</div>'}
  /* advance days */
  if(c.advAll.length){h+='<div style="display:flex;align-items:center;gap:8px;margin:16px 2px 6px"><b style="font-size:13px;color:var(--mut)">سلف على رصيد</b><span style="flex:1;height:1px;background:var(--bd)"></span></div>';
    h+=c.advAll.map(x=>'<div class="card" style="padding:10px 12px;margin:7px 0;display:flex;align-items:center;gap:10px"><div style="flex:1;min-width:0"><b style="font-size:14px">'+DS(x.d)+'</b><div style="font-size:12px;color:var(--mut);margin-top:2px">بيتخصم من '+(x.advTo==='rest'?'الراحة':x.advTo==='sec'?'الثانوي':'الرسمي')+(x.note?' · '+esc(x.note):'')+'</div></div><b style="color:#b45309">'+nf(x.days)+'</b><button onclick="leaveDel(\''+x.id+'\',0)" style="background:var(--bg);border:1px solid var(--bd);border-radius:12px;padding:5px 9px;font:inherit;font-size:12px;color:#dc2626">حذف</button></div>').join('')}
  /* holidays */
  h+='<div style="display:flex;align-items:center;gap:8px;margin:16px 2px 6px"><b style="font-size:13px;color:var(--mut)">العطلات الرسمية '+c.year+'</b><span style="flex:1;height:1px;background:var(--bd)"></span><button onclick="leaveAddHol()" style="background:var(--bg);border:1px solid var(--bd);color:var(--tx);border-radius:12px;padding:5px 10px;font:inherit;font-size:12px">+ عطلة</button></div>';
  h+=c.hols.slice().sort((a,b)=>a.d<b.d?-1:1).map(x=>{const past=x.d<T0(),fut=!past;return '<div class="card" style="padding:10px 12px;margin:7px 0;display:flex;align-items:center;gap:10px;'+(past?'opacity:.6':'')+'"><div style="flex:1;min-width:0"><b style="font-size:14px">'+esc(x.n)+'</b><div style="font-size:12px;color:var(--mut);margin-top:2px">'+DS(x.d)+(fut?' · لسه مجتش':'')+(x.approx?' · تاريخ متوقع':'')+(x.manual?' · مضاف بيدك':'')+'</div></div><b style="color:#0f766e">'+nf(x.days||1)+'</b>'+(x.manual?'<button onclick="leaveDelHol(\''+x.d+'\')" style="background:var(--bg);border:1px solid var(--bd);border-radius:12px;padding:5px 9px;font:inherit;font-size:12px;color:#dc2626">حذف</button>':'<button onclick="leaveSkipHol(\''+x.d+'\')" style="background:var(--bg);border:1px solid var(--bd);border-radius:12px;padding:5px 9px;font:inherit;font-size:12px;color:var(--mut)">مش عطلة</button>')+'</div>'}).join('');
  h+='<div style="font-size:11px;color:var(--mut);margin:6px 4px 10px;line-height:1.7">التواريخ الهجرية (الفطر، الأضحى، المولد، رأس السنة) تقريبية وبتتأكد من إعلان مجلس الوزراء كل سنة.</div>';
  const hid=(o.skip||[]).slice().sort();
  if(hid.length){h+='<div style="display:flex;align-items:center;gap:8px;margin:14px 2px 6px"><b style="font-size:13px;color:var(--mut)">عطلات مخفية ('+nf(hid.length)+')</b><span style="flex:1;height:1px;background:var(--bd)"></span></div>';
    h+=hid.map(d=>'<div class="card" style="padding:10px 12px;margin:7px 0;display:flex;align-items:center;gap:10px"><div style="flex:1;min-width:0"><b style="font-size:14px">'+esc(holName(d))+'</b><div style="font-size:12px;color:var(--mut);margin-top:2px">'+DS(d)+' · مخفية</div></div><button onclick="leaveUndoSkip(\''+d+'\')" style="background:var(--bg);border:1px solid var(--bd);border-radius:12px;padding:6px 11px;font:inherit;font-size:12px;color:#0f766e">رجّعها</button></div>').join('')}
  /* what he took */
  const yrs=[];c.hist.forEach(x=>{const y4=String(x.d||'').slice(0,4);if(y4&&yrs.indexOf(y4)<0)yrs.push(y4)});yrs.sort().reverse();
  if(logYr!=='all'){if(!yrs.length)logYr=String(c.year);else if(yrs.indexOf(logYr)<0)logYr=yrs.indexOf(String(c.year))>=0?String(c.year):yrs[0]}
  const histF=logYr==='all'?c.hist:c.hist.filter(x=>String(x.d||'').slice(0,4)===logYr);
  h+='<div style="display:flex;align-items:center;gap:8px;margin:16px 2px 6px"><b style="font-size:13px;color:var(--mut)">ما أخدته'+(histF.length?' · '+nf(histF.length):'')+'</b><span style="flex:1;height:1px;background:var(--bd)"></span></div>';
  if(yrs.length>1)h+='<div style="display:flex;gap:7px;overflow-x:auto;padding:0 2px 5px">'+['all'].concat(yrs).map(yy=>{const on=logYr===yy;return '<button onclick="leaveLogYr(\''+yy+'\')" style="flex:0 0 auto;border:1px solid '+(on?'#0f766e':'var(--bd)')+';background:'+(on?'#0f766e':'var(--card)')+';color:'+(on?'#fff':'var(--tx)')+';border-radius:999px;padding:6px 13px;font:inherit;font-size:12px">'+(yy==='all'?'الكل':yy)+'</button>'}).join('')+'</div>';
  if(!histF.length)h+='<div class="card" style="text-align:center;color:var(--mut);font-size:13px">'+(c.hist.length?'مفيش حركات في السنة دي.':'مفيش حركات لسه.')+'</div>';
  else h+=histF.slice(0,80).map(x=>{const fromL=x.from==='rest'?'راحة':x.from==='sec'?'ثانوي':x.from==='sal'?'خصم من المرتب':x.from==='adv'?'سلفة':'رسمي';const sign=x.plus?'+':'−';
    return '<div class="card" style="padding:10px 12px;margin:7px 0;display:flex;align-items:center;gap:10px"><div style="flex:1;min-width:0"><b style="font-size:14px">'+esc(x.note||(x.plus?'إضافة رصيد':'إجازة'))+'</b><div style="font-size:12px;color:var(--mut);margin-top:2px">'+DS(x.d)+' · '+fromL+(x.from==='sal'?' · '+esc(payLabel(x.payM||payMonthOf(x.d,payClose()))):'')+'</div></div><b style="color:'+(x.plus?'#059669':'#dc2626')+'">'+sign+nf(x.days)+'</b><button onclick="leaveDel(\''+x.id+'\','+(x.plus?1:0)+')" style="background:var(--bg);border:1px solid var(--bd);border-radius:12px;padding:5px 9px;font:inherit;font-size:12px;color:#dc2626">حذف</button></div>'}).join('');
  $('app').innerHTML=h;
};

let tkFrom='off';
let logYr=null;
window.leaveLogYr=function(y){logYr=y;viewLeaveLog()};
window.leaveTake=function(){
  const c=calc();
  lSheet('<h3 style="margin:0 0 12px">تسجيل إجازة</h3>'
   +'<div style="display:flex;gap:8px;margin-bottom:12px">'
   +['off','rest','sec','sal'].map(k=>'<button onclick="leavePickFrom(\''+k+'\')" id="lf_'+k+'" style="flex:1;padding:11px 2px;border-radius:14px;font:inherit;font-size:12px;border:2px solid '+(tkFrom===k?'#0f766e':'var(--bd)')+';background:var(--bg);color:var(--tx)">'+(k==='off'?'رسمي':k==='rest'?'راحة':k==='sec'?'ثانوي':'من المرتب')+'</button>').join('')+'</div>'
   +'<label style="font-size:12px;color:var(--mut);display:block;margin:2px 4px 4px">التاريخ</label>'
   +'<input id="ltd" type="date" value="'+T0()+'" style="'+LINP+'">'
   +'<label style="font-size:12px;color:var(--mut);display:block;margin:2px 4px 4px">عدد الأيام (نص يوم = 0.5)</label>'
   +'<input id="lta" type="number" inputmode="decimal" step="0.5" min="0.5" value="1" style="'+LINP+'">'
   +'<input id="ltn" maxlength="80" placeholder="ملاحظة (اختياري)" style="'+LINP+'">'
   +'<button class="btn" onclick="leaveTakeSave()">حفظ</button>'
   +'<div style="font-size:12px;color:var(--mut);margin-top:8px;line-height:1.8">المتاح دلوقتي: رسمي '+nf(c.off)+' · راحة '+nf(c.rest)+' · ثانوي '+nf(c.sec)+'<br>لو طلبت أكتر من المتاح بيتسجل <b style="color:#b45309">سلفة</b> تلقائي وبيتخصم من أول رصيد جاي · "من المرتب" بيتخصم من مرتب الشهر.</div>');
};
window.leavePickFrom=function(k){tkFrom=k;['off','rest','sec','sal'].forEach(x=>{const b=document.getElementById('lf_'+x);if(b){b.style.borderColor=x===k?'#0f766e':'var(--bd)'}});};
window.leaveTakeSave=function(){
  const d=$('ltd').value||T0(),a=+$('lta').value||0;
  if(!(a>0)){toast('اكتب عدد أيام صحيح');return}
  const o=L(),c=calc();const av={off:c.off,rest:c.rest,sec:c.sec};
  let from=tkFrom,advTo='',payM='';
  if(from==='sal')payM=payMonthOf(d,payClose());
  else if(a>(av[from]||0)+1e-9){advTo=from;from='adv'}
  o.taken.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,5),d:d,days:a,from:from,advTo:advTo,payM:payM,note:($('ltn').value||'').trim()});
  LS(o);lClose();hap(12);toast(from==='adv'?'اتسجلت سلفة':from==='sal'?'اتسجلت على المرتب':'اتسجلت');viewLeave();
};
window.leaveDel=function(id,plus){const o=L();if(plus)o.adj=o.adj.map(x=>x.id===id?Object.assign({},x,{del:1}):x);else o.taken=o.taken.map(x=>x.id===id?Object.assign({},x,{del:1}):x);LS(o);viewLeave();toast('اتحذف')};
window.leaveAddAdj=function(){leaveAddFrom()};

/* ---------- setup ---------- */
window.leaveSetup=function(){const o=L(),c=calc();
  lSheet('<h3 style="margin:0 0 4px">الأرصدة والبداية</h3><p style="margin:0 0 12px;color:var(--mut);font-size:13px">ظبطها مرة واحدة، وتقدر تعدّلها في أي وقت.</p>'
   +'<label style="font-size:12px;color:var(--mut);display:block;margin:2px 4px 4px">بداية حساب الراحة الأسبوعية والعطلات</label>'
   +'<input id="lst" type="date" value="'+(o.start||T0())+'" style="'+LINP+'">'
   +'<label style="font-size:12px;color:var(--mut);display:block;margin:2px 4px 4px">الرصيد الرسمي الافتتاحي (أيام)</label>'
   +'<input id="lso" type="number" inputmode="decimal" step="0.5" value="'+(o.open.off||0)+'" style="'+LINP+'">'
   +'<label style="font-size:12px;color:var(--mut);display:block;margin:2px 4px 4px">الرصيد الثانوي الافتتاحي (أيام)</label>'
   +'<input id="lss" type="number" inputmode="decimal" step="0.5" value="'+(o.open.sec||0)+'" style="'+LINP+'">'
   +'<label style="font-size:12px;color:var(--mut);display:block;margin:2px 4px 4px">رصيد الراحة الافتتاحي (أيام)</label>'
   +'<input id="lsr" type="number" inputmode="decimal" step="0.5" value="'+(o.open.rest||0)+'" style="'+LINP+'">'
   +'<label style="font-size:12px;color:var(--mut);display:block;margin:2px 4px 4px">مرتب الشهر بيقفل يوم كام؟</label>'
   +'<input id="lsc" type="number" inputmode="numeric" min="1" max="28" value="'+payClose()+'" style="'+LINP+'">'
   +'<div style="font-size:11px;color:var(--mut);margin:-4px 4px 12px;line-height:1.7">افتراضي 19: أي يوم من 20 لآخر الشهر يتبع مرتب الشهر اللي بعده.</div>'
   +'<button class="btn" onclick="leaveSetupSave()">حفظ</button>'
   +'<button class="btn" style="background:var(--bg);color:var(--tx);box-shadow:none" onclick="leaveAddBal()">+ إضافة رصيد ليوم معيّن</button>');
};
window.leaveSetupSave=function(){const o=L();o.start=$('lst').value||'';o.open={off:+$('lso').value||0,sec:+$('lss').value||0,rest:+$('lsr').value||0};o.closeDay=Math.min(28,Math.max(1,+($('lsc')||{}).value||19));LS(o);lClose();toast('اتحفظ');viewLeave()};
window.leaveAddBal=function(){
  lSheet('<h3 style="margin:0 0 12px">إضافة رصيد</h3>'
   +'<div style="display:flex;gap:8px;margin-bottom:12px">'+['off','rest','sec'].map(k=>'<button onclick="leavePickFrom(\''+k+'\')" id="lf_'+k+'" style="flex:1;padding:11px 4px;border-radius:14px;font:inherit;font-size:13px;border:2px solid '+(tkFrom===k?'#0f766e':'var(--bd)')+';background:var(--bg);color:var(--tx)">'+(k==='off'?'رسمي':k==='rest'?'راحة':'ثانوي')+'</button>').join('')+'</div>'
   +'<label style="font-size:12px;color:var(--mut);display:block;margin:2px 4px 4px">التاريخ</label><input id="lbd" type="date" value="'+T0()+'" style="'+LINP+'">'
   +'<label style="font-size:12px;color:var(--mut);display:block;margin:2px 4px 4px">عدد الأيام</label><input id="lba" type="number" inputmode="decimal" step="0.5" value="1" style="'+LINP+'">'
   +'<input id="lbn" maxlength="80" placeholder="السبب (اختياري)" style="'+LINP+'">'
   +'<button class="btn" onclick="leaveAddBalSave()">حفظ</button>');
};
window.leaveAddBalSave=function(){const d=$('lbd').value||T0(),a=+$('lba').value||0;if(!(a>0)){toast('اكتب عدد أيام');return}
  const o=L();o.adj.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,5),d:d,days:a,from:tkFrom,note:($('lbn').value||'').trim()});LS(o);lClose();toast('اتضاف');viewLeave()};

/* ---------- holidays ---------- */
window.leaveAddHol=function(){
  lSheet('<h3 style="margin:0 0 12px">عطلة رسمية</h3><input id="lhn" maxlength="40" placeholder="اسم العطلة" style="'+LINP+'">'
   +'<label style="font-size:12px;color:var(--mut);display:block;margin:2px 4px 4px">التاريخ</label><input id="lhd" type="date" value="'+T0()+'" style="'+LINP+'">'
   +'<label style="font-size:12px;color:var(--mut);display:block;margin:2px 4px 4px">عدد الأيام</label><input id="lha" type="number" inputmode="decimal" step="1" value="1" style="'+LINP+'">'
   +'<button class="btn" onclick="leaveAddHolSave()">حفظ</button>');
};
window.leaveAddHolSave=function(){const n=($('lhn').value||'').trim();if(!n){toast('اكتب اسم العطلة');return}
  const o=L();o.extra.push({id:Date.now().toString(36),n:n,d:$('lhd').value||T0(),days:+$('lha').value||1});LS(o);lClose();toast('اتضافت');viewLeave()};
window.leaveDelHol=function(d){const o=L();o.extra=o.extra.map(x=>x.d===d?Object.assign({},x,{del:1}):x);LS(o);viewLeave();toast('اتحذفت')};
window.leaveSkipHol=function(d){const o=L();if(o.skip.indexOf(d)<0)o.skip.push(d);o.lastSkip={d:d,at:Date.now()};LS(o);viewLeave();toast('شيلناها من عطلاتك')};
window.leaveUndoSkip=function(d){const o=L();const t=d||(o.lastSkip&&o.lastSkip.d);o.skip=(o.skip||[]).filter(x=>x!==t);if(o.lastSkip&&o.lastSkip.d===t)delete o.lastSkip;LS(o);viewLeave();toast('رجّعنا العطلة')};
function holName(d){for(const y in HOL){const f=(HOL[y]||[]).find(h=>h.d===d);if(f)return f.n}return 'عطلة'};

/* ---------- year close ---------- */
window.leaveCloseYear=function(yy){const y=(yy||calc().year);const off=offFor(y),rest=restFor(y);
  const opt=(k,label,days,unit)=>'<div style="display:flex;align-items:center;gap:8px;margin:9px 0;padding:11px 12px;border:1px solid var(--bd);border-radius:14px"><div style="flex:1;min-width:0"><b style="font-size:14px">'+label+'</b><div style="font-size:12px;color:var(--mut);margin-top:2px">فاضل '+nf(days)+' '+unit+'</div></div><select id="cc_'+k+'" style="flex:none;padding:9px 8px;border-radius:12px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit;font-size:12px"><option value="carry">ينتقل للسنة الجديدة</option><option value="reset">يتصفر</option></select></div>';
  lSheet('<h3 style="margin:0 0 6px">ملخص سنة '+y+'</h3><p style="font-size:13px;color:var(--mut);line-height:1.7;margin:0 0 12px">دي أرصدتك قبل القفل. اختار لكل جزء لوحده: ينتقل للسنة الجديدة باسم "من '+y+'"، أو يتصفر.</p>'
   +opt('off','الرصيد الرسمي',off.off,'يوم')+opt('sec','الرصيد الثانوي',off.sec,'يوم')+opt('rest','الراحة الأسبوعية المتراكمة',rest,'يوم')
   +'<button class="btn" onclick="leaveCloseApply('+y+')">اقفل سنة '+y+'</button>'
   +(function(){const c=calc();let t='';if(c.advDays>0)t+='<div style="font-size:12px;color:#b45309;margin-top:10px;line-height:1.8;border-top:1px solid var(--bd);padding-top:10px">سلفة '+nf(c.advDays)+' يوم لسه مفتوحة — هتتخصم لوحدها من أول رصيد جاي بعد القفل.</div>';if(c.salDaysP>0)t+='<div style="font-size:12px;color:#0891b2;margin-top:'+(t?'6px':'10px')+';line-height:1.8">خصم من المرتب: '+nf(c.salDaysP)+' يوم لسه متسددش — مش بيتأثر بالقفل.</div>';return t})()
   +'<div style="font-size:11px;color:var(--mut);margin-top:10px;line-height:1.7">الراحة المتراكمة بطبيعتها بتزيد كل أسبوع؛ لو اخترت "يتصفر" هتبدأ من صفر من السنة الجديدة.</div>')};
window.leaveCloseApply=function(yy){const o=L();
  const pick=k=>{const e=document.getElementById('cc_'+k);return e?e.value:'carry'};
  const off=offFor(yy),rest=restFor(yy);
  const pOff=pick('off'),pSec=pick('sec'),pRest=pick('rest');
  o.carry=(o.carry||[]).filter(c=>c.y!==yy);
  if(pOff==='carry'&&off.off>0)o.carry.push({y:yy,days:Math.round(off.off*10)/10,kind:'off',at:Date.now()});
  if(pSec==='carry'&&off.sec>0)o.carry.push({y:yy,days:Math.round(off.sec*10)/10,kind:'sec',at:Date.now()});
  let adjId=null;
  if(pRest==='reset'&&rest!==0){adjId='rc'+Date.now().toString(36);o.adj.push({id:adjId,from:'rest',days:-rest,d:T0(),note:'تصفير راحة سنة '+yy})}
  const rec={y:yy,at:Date.now(),parts:{off:{days:off.off,carry:pOff==='carry'},sec:{days:off.sec,carry:pSec==='carry'},rest:{days:rest,carry:pRest==='carry'}},prevOpen:{off:(o.open.off||0),sec:(o.open.sec||0),rest:(o.open.rest||0)},adjId:adjId};
  o.closed=(o.closed||[]).filter(c=>c.y!==yy).concat([rec]);
  o.open.off=0;o.open.sec=0;if(pRest==='reset')o.open.rest=0;
  LS(o);lClose();toast('اتقفلت سنة '+yy);viewLeave()};
window.leaveUndoClose=function(yy){const o=L();const rec=(o.closed||[]).find(c=>c.y===yy);
  if(!rec&&!(o.carry||[]).some(c=>c.y===yy)){toast('مفيش قفل لسنة '+yy);return}
  o.carry=(o.carry||[]).filter(c=>c.y!==yy);
  if(rec&&rec.adjId)o.adj=(o.adj||[]).filter(x=>x.id!==rec.adjId);
  if(rec&&rec.prevOpen){o.open.off=rec.prevOpen.off;o.open.sec=rec.prevOpen.sec;o.open.rest=rec.prevOpen.rest}
  o.closed=(o.closed||[]).filter(c=>c.y!==yy);
  LS(o);toast('اتلغى قفل سنة '+yy);viewLeave()};
window.leaveSkipClose=function(yy){const o=L();o.skipClose=(o.skipClose||[]).filter(x=>x!==yy).concat([yy]);LS(o);viewLeave();toast('مش هنسألك تاني عن سنة '+yy)};
window.leaveLastClose=function(){const o=L();const c=(o.closed||[]).slice(-1)[0];if(!c)return null;if(Date.now()-(c.at||0)>7*864e5)return null;return c};
})();
try{setTimeout(()=>{try{window.leaveAutoClose&&window.leaveAutoClose()}catch(e){}},5000)}catch(e){}
