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
   - annual balance (الرصيد السنوي) = carry + opening + official holidays NOT taken (each +days, default owed) − annual days taken.
     A holiday on his weekly rest day adds nothing (the day is counted once, in the rest balance). Holiday states: owed | taken (o.htaken) | hidden (o.skip).
     Holiday list can be updated without a rebuild: holidays.json (bundled + fetched from the site), cached in localStorage w_hol.
   - rest balance     = opening + one day per full 7 days since start − weekly rest days that fall on an official holiday (merged, counted once) − rest days taken
   - secondary balance = opening + additions − taken
   Lunar (Hijri) holiday dates are approximate: they follow the official announcement each year. */
(function(){
const nf=n=>{const x=Number(n||0),a=Math.abs(x),sgn=x<0?'−':'';
  if(a%1===0.5)return a===0.5?sgn+'نص':sgn+Math.floor(a).toLocaleString('ar-EG')+' ونص';
  return x.toLocaleString('ar-EG',{maximumFractionDigits:1})};
/* halves read clearly: ١٦ ونص instead of ١٦٫٥ (the Arabic decimal mark is easy to miss at big sizes) */
const nfh=n=>nf(n);
const AD=x=>String(x).replace(/[0-9]/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
const LA=x=>String(x).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[٫،,]/g,'.').replace(/[^0-9.\-]/g,'');
const DMY=v=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(v||'');return m?AD((+m[3])+'/'+(+m[2])+'/'+m[1]):'اختار التاريخ'};
function arabize(root){try{const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>{const t=n.parentNode&&n.parentNode.nodeName;return (t==='SCRIPT'||t==='STYLE'||t==='TEXTAREA')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT}});const a=[];while(w.nextNode())a.push(w.currentNode);a.forEach(n=>{if(/[0-9]/.test(n.nodeValue))n.nodeValue=AD(n.nodeValue)})}catch(e){}}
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
  {n:'عيد الميلاد المجيد', d:'2026-01-07', days:1, typ:'fixed'},
  {n:'ثورة ٢٥ يناير وعيد الشرطة', d:'2026-01-29', days:1, ann:'2026-01-25', typ:'fixed'},
  {n:'عيد الفطر المبارك', d:'2026-03-19', end:'2026-03-23', days:3, typ:'hijri'},
  {n:'عيد شم النسيم', d:'2026-04-13', days:1, typ:'coptic'},
  {n:'عيد تحرير سيناء', d:'2026-04-25', days:0, typ:'fixed'},
  {n:'عيد العمال', d:'2026-05-07', days:1, ann:'2026-05-01', typ:'fixed'},
  {n:'وقفة عيد الأضحى المبارك', d:'2026-05-26', days:1, typ:'hijri'},
  {n:'عيد الأضحى المبارك', d:'2026-05-27', end:'2026-05-31', days:3, typ:'hijri'},
  {n:'رأس السنة الهجرية', d:'2026-06-18', days:1, typ:'hijri'},
  {n:'عيد ثورة ٣٠ يونيو', d:'2026-07-02', days:1, ann:'2026-06-30', typ:'fixed'},
  {n:'عيد ثورة ٢٣ يوليو', d:'2026-07-23', days:1, typ:'fixed'},
  {n:'المولد النبوي الشريف', d:'2026-08-27', days:1, typ:'hijri'},
  {n:'عيد القوات المسلحة', d:'2026-10-08', days:1, ann:'2026-10-06', typ:'fixed'}],
 2027:[
  {n:'عيد الميلاد المجيد', d:'2027-01-07', days:1, typ:'fixed', st:'estimated', approx:1},
  {n:'ثورة ٢٥ يناير وعيد الشرطة', d:'2027-01-25', days:1, typ:'fixed', st:'estimated', approx:1},
  {n:'عيد الفطر المبارك', d:'2027-03-09', days:1, typ:'hijri', st:'estimated', approx:1},
  {n:'عيد تحرير سيناء', d:'2027-04-25', days:1, typ:'fixed', st:'estimated', approx:1},
  {n:'عيد العمال', d:'2027-05-01', days:0, typ:'fixed', st:'estimated', approx:1},
  {n:'عيد شم النسيم', d:'2027-05-03', days:1, typ:'coptic', st:'estimated', approx:1},
  {n:'وقفة عيد الأضحى المبارك', d:'2027-05-15', days:0, typ:'hijri', st:'estimated', approx:1},
  {n:'عيد الأضحى المبارك', d:'2027-05-16', days:1, typ:'hijri', st:'estimated', approx:1},
  {n:'رأس السنة الهجرية', d:'2027-06-06', days:1, typ:'hijri', st:'estimated', approx:1},
  {n:'عيد ثورة ٣٠ يونيو', d:'2027-06-30', days:1, typ:'fixed', st:'estimated', approx:1},
  {n:'عيد ثورة ٢٣ يوليو', d:'2027-07-23', days:0, typ:'fixed', st:'estimated', approx:1},
  {n:'المولد النبوي الشريف', d:'2027-08-14', days:0, typ:'hijri', st:'estimated', approx:1},
  {n:'عيد القوات المسلحة', d:'2027-10-06', days:1, typ:'fixed', st:'estimated', approx:1}]
};
/* holiday data: bundled holidays.json + a copy fetched from the site, cached; falls back to HOL above */
let HOLX=null;try{const j=JSON.parse(localStorage.getItem('w_hol')||'null');if(j&&j.years)HOLX=j}catch(e){}
const holData=y=>{const a=HOLX&&HOLX.years&&HOLX.years[y];return Array.isArray(a)&&a.length?a:(HOL[y]||[])};
function holClean(j){try{if(!j||typeof j!=='object'||!j.years||typeof j.years!=='object')return null;const years={};
  const D=x=>/^\d{4}-\d{2}-\d{2}$/.test(String(x||''))?String(x):'';
  Object.keys(j.years).forEach(y=>{if(!/^\d{4}$/.test(y)||!Array.isArray(j.years[y]))return;
    const a=j.years[y].filter(h=>h&&typeof h.n==='string'&&h.n&&D(h.d)&&String(h.d).slice(0,4)===y).map(h=>({
      n:h.n.slice(0,60),d:h.d,end:D(h.end)||h.d,days:Math.min(9,Math.max(0,h.days===undefined?1:+h.days||0)),
      ann:D(h.ann),typ:String(h.typ||'').slice(0,10),st:h.st==='estimated'?'estimated':'decreed',
      dec:String(h.dec||'').slice(0,90),decar:String(h.decar||'').slice(0,140),src:String(h.src||'').slice(0,220),approx:h.approx?1:0}));
    if(a.length)years[y]=a});
  return Object.keys(years).length?{v:1,rev:+j.rev||0,updated:String(j.updated||'').slice(0,40),years:years}:null}catch(e){return null}}
function holAdopt(j){const c=holClean(j);if(!c)return false;if(HOLX&&(+HOLX.rev||0)>=c.rev&&HOLX.updated===c.updated)return false;if(HOLX&&(+HOLX.rev||0)>c.rev)return false;
  HOLX=c;try{localStorage.setItem('w_hol',JSON.stringify(c))}catch(e){}return true}
function holRefresh(){const again=()=>{try{if(/^#\/?leave/.test(location.hash)&&typeof route==='function')route()}catch(e){}};
  try{fetch('holidays.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(j=>{if(holAdopt(j))again()}).catch(()=>{})}catch(e){}
  try{if(navigator.onLine&&/^https?:/.test(location.protocol))fetch('https://yousefelerian083.github.io/holidays.json?t='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{if(holAdopt(j))again()}).catch(()=>{})}catch(e){}}
setTimeout(holRefresh,2500);
const DAYN=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const L=()=>{
  let raw='';try{raw=kvGet('w_leave')||''}catch(e){}
  let o=null;try{o=raw?JSON.parse(raw):null}catch(e){}
  /* a read that fails must never turn his balance into zeros: fall back to the last good copy */
  if(!o&&raw){try{const b=kvGet('w_leave_bak')||'';if(b)o=JSON.parse(b)}catch(e){}}
  if(!o||typeof o!=='object')o={};
  if(typeof o.open==='number'||typeof o.open==='undefined'){          /* migrate v1 */
    const old={off:+o.open||0,sec:0,rest:0},it=Array.isArray(o.items)?o.items:[];
    o={start:o.from||'',open:old,carry:[],extra:[],
       taken:it.filter(x=>x.t==='taken').map(x=>({id:x.id,d:x.d,days:+x.days||0,from:'off',note:x.note||''})),
       adj:it.filter(x=>x.t==='earned').map(x=>({id:x.id,d:x.d,days:+x.days||0,from:'off',note:x.note||''})).concat(it.filter(x=>x.t==='holiday').map(x=>({id:x.id,n:x.note||'عطلة',d:x.d,days:+x.days||1}))),
       skip:[],closed:[],skipClose:[],closeDay:19};
  }
  o.open=Object.assign({off:0,sec:0,rest:0},o.open||{});
  ['carry','taken','adj','extra','skip','htaken','closed','skipClose'].forEach(k=>{if(!Array.isArray(o[k]))o[k]=[]});
  if(!o.closeDay)o.closeDay=19;
  return o;
};
const LS=o=>{
  /* keep one good copy before every write, so nothing can silently wipe the balance */
  try{const raw=kvGet('w_leave')||'';if(raw&&JSON.parse(raw))kvSet('w_leave_bak',raw)}catch(e){}
  kvSet('w_leave',JSON.stringify(o));
};

function holidaysFor(y){const o=L();const base=holData(y).filter(h=>o.skip.indexOf(h.d)<0);const extra=o.extra.filter(x=>!x.del&&String(x.d||'').slice(0,4)===String(y));return base.concat(extra.map(x=>({n:x.n,d:x.d,days:+x.days||1,manual:1})))}

/* weekly rest weekday: chosen in setup, else the weekday of the start date (rest accrues 1 per 7 days from start) */
function restWd(o){return (o.restWd===undefined||o.restWd===null||o.restWd==='')?null:+o.restWd}
/* every holiday of a year with its state and what it adds. state: owed (default) | taken | hidden */
function holRows(y){const o=L(),t0=T0(),start=o.start||'',rwd=restWd(o);
  const all=holData(y).map(h=>Object.assign({},h)).concat(o.extra.filter(x=>!x.del&&String(x.d||'').slice(0,4)===String(y)).map(x=>({n:x.n,d:x.d,end:x.d,days:+x.days||1,manual:1})));
  const refStart=(start&&start.slice(0,4)===String(y))?start:(y+'-01-01');
  return all.sort((a,b)=>a.d<b.d?-1:1).map(h=>{
    const st=o.skip.indexOf(h.d)>=0?'hidden':(o.htaken.indexOf(h.d)>=0?'taken':'owed');
    /* the holiday lands on his weekly rest day: it is one day, not two, so it adds nothing (the rest day itself stays his) */
    const sub2=(rwd!==null&&new Date(h.d+'T12:00:00').getDay()===rwd)?1:0;
    const v=Math.max(0,rwd===null?Math.max(1,+h.days||0):(+h.days||0)-sub2),live=st==='owed'&&v>0&&h.d>=refStart;
    return Object.assign({},h,{state:st,onRest:sub2>0,restCut:sub2,v:v,counts:live&&h.d<=t0,pending:live&&h.d>t0})})}
const holSum=rows=>rows.filter(r=>r.counts).reduce((a,r)=>a+r.v,0);
/* official balance for any year, so year close and auto-close use the same maths */
function offFor(yy){const o=L();
  const inY=x=>String(x.d||'').slice(0,4)===String(yy);
  const start=o.start||T0(),refStart=(start.slice(0,4)===String(yy))?start:(yy+'-01-01');
  const holDays=holSum(holRows(yy));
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
  const restEarn=Math.max(0,weeks);
  const takenRest=o.taken.filter(x=>x.from==='rest'&&String(x.d||'').slice(0,4)<=String(yy)).reduce((a,x)=>a+(+x.days||0),0);
  const adjRest=o.adj.filter(x=>x.from==='rest'&&String(x.d||'').slice(0,4)<=String(yy)).reduce((a,x)=>a+(+x.days||0),0);
  return Math.round(((o.open.rest||0)+restEarn+adjRest-takenRest)*10)/10}
/* secondary balance exists only once he has set or used it; never computed or shown otherwise */
function secIsSet(o){return (+o.open.sec||0)!==0||o.carry.some(c=>c.kind==='sec')||o.adj.some(x=>x.from==='sec')||o.taken.some(x=>x.from==='sec'||(x.from==='adv'&&x.advTo==='sec'))}
function calc(){
  const o=L(),t0=T0(),y=+t0.slice(0,4),start=o.start||'2026-11-19';   /* his real start: 19/11 */
  const inYear=x=>String(x.d||'').slice(0,4)===String(y);
  /* official */
  const refStart=(start>'0000-01-01'&&start.slice(0,4)===String(y))?start:(y+'-01-01');
  const hols=holRows(y),hrows=hols,holDays=holSum(hols),holPend=hols.filter(r=>r.pending).reduce((a,r)=>a+r.v,0);
  const overlap=hols.filter(r=>r.onRest&&r.counts).length;
  const cb=carryBreak(o,y),carryTot=cb.tot;
  const carrySecTot=o.carry.filter(c=>c.y<y&&c.kind==='sec').reduce((s,c)=>s+(+c.days||0),0);
  const advOf=x=>(x.from==='adv'&&(x.advTo||'off')==='off');
  const takenOff=o.taken.filter(x=>!x.del&&(x.from==='off'||advOf(x))&&inYear(x)).reduce((s,x)=>s+(+x.days||0),0);
  const adjOff=o.adj.filter(x=>x.from==='off'&&inYear(x)).reduce((s,x)=>s+(+x.days||0),0);
  const holCredit=(o.holCredit===false)?false:true;   /* his rule: official holidays count toward the annual balance only when he turns it on */
  const off=Math.round(((o.open.off||0)+carryTot+adjOff+(holCredit?holDays:0)-takenOff)*10)/10;
  /* rest */
  const span=Math.max(0,daysBetween(start,t0)),weeks=Math.floor(span/7);
  const restEarn=Math.max(0,weeks);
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
  return{holCredit:holCredit,hrows:hrows,holPend:holPend,secSet:secIsSet(o),off:off,rest:rest,sec:sec,holDays:holDays,carryTot:carryTot,carryLeft:cb.left,carryUsed:cb.used,carryByYear:cb.byYear,carrySecTot:carrySecTot,secCarryLeft:secCarryLeft,salAll:salAll,salPending:salPending,salSettled:salSettled,salDaysP:salDaysP,salDaysS:salDaysS,advAll:advAll,advDays:advDays,takenOff:takenOff,adjOff:adjOff,restEarn:restEarn,weeks:weeks,overlap:overlap,takenRest:takenRest,sec_taken:takenSec,hols:hols,upcoming:upcoming,next:next,bridge:bridge,hist:hist,start:start,year:y};
}
window.leaveShare=async function(){
  let t='';
  try{
    const c=calc(),N=String.fromCharCode(10);
    t='رصيد إجازاتي — '+c.year+N;
    t+='السنوي المتبقي: '+nfh(c.off)+' يوم'+(c.carryTot?' (منها '+nf(c.carryLeft)+' مرحّلة)':'')+N;
    t+='اتاخد السنة دي: '+nfh(c.takenOff)+' يوم'+N;
    t+='الراحة الأسبوعية المتراكمة: '+nf(c.rest)+' يوم'+N;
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
function lSheet(inner){const o=document.createElement('div');o.id='lsh';o.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:60;display:flex;align-items:flex-end';o.onclick=e=>{if(e.target===o)o.remove()};o.innerHTML='<div style="background:var(--card);color:var(--tx);width:100%;border-radius:24px 24px 0 0;padding:18px 18px max(18px,env(safe-area-inset-bottom));max-height:90vh;overflow:auto">'+inner+'</div>';document.body.appendChild(o);arabize(o);return o}
const lClose=()=>{const o=document.getElementById('lsh');if(o)o.remove()};

function whyLine(c,o){const p=[],nz=v=>(Number(v)||0)===0?'صفر':nf(v);
  p.push('افتتاحي '+nz(o.open.off||0));
  if(c.carryTot)p.push('مرحّل +'+nf(c.carryTot));
  const nh=(c.hrows||[]).filter(r=>r.counts).length;
  p.push('عطلات '+((c.holDays||0)>0?'+'+nf(c.holDays):'صفر')+(nh?' ('+nf(nh)+' عطلة)':''));
  if(c.adjOff)p.push('إضافات +'+nf(c.adjOff));
  p.push('اتاخد '+(c.takenOff?'−'+nf(c.takenOff):'صفر'));
  return p.join(' · ')+(c.holPend>0?'<br>وفي +'+nf(c.holPend)+' لسه مجتش، هتتضاف يوم العطلة':'')}
window.leavePickRest=function(){const o=L(),cur=restWd(o);
  lSheet('<h3 style="margin:0 0 6px">يوم راحتك الأسبوعي</h3><p style="margin:0 0 12px;color:var(--mut);font-size:13px;line-height:1.7">لو عطلة رسمية نزلت على اليوم ده بتتحسب يوم واحد بس، مش يومين.</p>'
   +'<div style="display:flex;flex-wrap:wrap;gap:8px">'+DAYN.map((n,i)=>'<button onclick="leaveRestSet('+i+')" style="flex:0 0 calc(50% - 4px);padding:13px 6px;border-radius:14px;font:inherit;font-size:13px;border:1.5px solid '+(cur===i?'#0f766e':'var(--bd)')+';background:'+(cur===i?'rgba(15,118,110,.14)':'var(--bg)')+';color:var(--tx)">'+n+'</button>').join('')+'</div>'
   +'<button class="btn" style="margin-top:12px;background:var(--bg);color:var(--tx);box-shadow:none" onclick="leaveSheetClose()">إلغاء</button>')};
window.leaveRestSet=function(i){const o=L();o.restWd=i;LS(o);leaveSheetClose();viewLeave();toast('يوم راحتك: '+DAYN[i])};
window.leaveWhy=function(){const e=document.getElementById('holList');if(e)e.scrollIntoView({behavior:'smooth',block:'start'})};
const TYPAR=t=>t==='hijri'?'<br>نوع التاريخ: هجري':t==='coptic'?'<br>نوع التاريخ: عيد القيامة القبطي':t==='fixed'?'<br>نوع التاريخ: ميلادي (ثابت)':'';
function holTag(r){const t=[];
  t.push(r.end&&r.end!==r.d?DSHORT(r.d)+' – '+DSHORT(r.end):DSHORT(r.d)+' · '+DAYN[new Date(r.d+'T12:00:00').getDay()]);
  if(r.st==='estimated')t.push('تاريخ متوقع');else if(r.typ==='hijri')t.push('مقرر');
  if(r.manual)t.push('مضافة بيدك');
  if(r.ann&&r.ann!==r.d)t.push('الذكرى '+DSHORT(r.ann));
  if(r.state==='owed'&&r.restCut>0)t.push('نزلت على يوم راحتك: مفيش زيادة');
  else if(r.state==='owed'&&r.pending)t.push(r.v===1?'هتضيف يوم واحد للسنوي لما تجي':'هتضيف '+nf(r.v)+' أيام للسنوي لما تجي');
  else if(r.state==='owed'&&r.v===0&&!r.restCut)t.push('مفيش يوم بديل');
  else if(r.state==='owed'&&!r.counts&&r.v>0)t.push('قبل بداية حسابك');
  else if(r.state==='taken')t.push('خدتها، مفيش زيادة');
  else if(r.state==='hidden')t.push('مش بتاعتك، مفيش زيادة');
  return t.join(' · ')}
function holCard(c){const rows=c.hrows||[];
  const seg=(r,k,lbl)=>'<button onclick="leaveHolSet(\''+r.d+'\',\''+k+'\')" style="flex:1;padding:8px 2px;border-radius:11px;font:inherit;font-size:12px;border:1.5px solid '+(r.state===k?'#0f766e':'var(--bd)')+';background:'+(r.state===k?'rgba(15,118,110,.14)':'var(--bg)')+';color:var(--tx);'+(r.state===k?'font-weight:700':'')+'">'+lbl+'</button>';
  const nAll=rows.length,nCount=rows.filter(r=>r.counts).length,nPend=rows.filter(r=>r.pending).length;
  let h='<div id="holList" class="card" style="padding:13px"><div style="display:flex;align-items:baseline;gap:8px"><b style="font-size:14px;flex:1">الإجازات الرسمية '+nf(c.year).replace(/[،,٬]/g,'')+'</b>'
   +'<button onclick="leaveAddHol()" style="background:var(--bg);border:1px solid var(--bd);color:var(--tx);border-radius:12px;padding:5px 10px;font:inherit;font-size:12px">+ عطلة</button></div>'
   +'<div style="font-size:12px;color:var(--mut);margin-top:4px;line-height:1.9">'+nf(nAll)+' عطلة · <b style="color:#059669">+'+nf(c.holDays)+' يوم</b> اتضافت للسنوي من '+nf(nCount)+' عطلة'+(nPend?' · '+nf(nPend)+' لسه مجتش':'')+'</div>'
   +'<div style="font-size:12px;color:var(--mut);margin:2px 0 2px;line-height:1.7">كل عطلة ماخدتهاش بتزوّد رصيدك السنوي بأيام العمل اللي فيها.</div>';
  h+=rows.map(r=>{
    const badge=r.counts?'<b style="color:#059669">+'+nf(r.v)+'</b>':r.pending?'<span style="color:var(--mut);font-size:12px">لسه</span>':'<b style="color:var(--mut)">'+nf(0)+'</b>';
    return '<div style="border-top:1px solid var(--bd);margin-top:9px;padding-top:9px'+(r.state==='hidden'?';opacity:.6':'')+'"><div style="display:flex;align-items:center;gap:8px"><b onclick="leaveHolInfo(\''+r.d+'\')" style="font-size:14px;flex:1;min-width:0;cursor:pointer">'+esc(r.n)+'</b>'+badge+(r.manual?'<button onclick="leaveDelHol(\''+r.d+'\')" style="background:var(--bg);border:1px solid var(--bd);border-radius:10px;padding:3px 8px;font:inherit;font-size:11px;color:#dc2626">حذف</button>':'')+'</div>'
     +'<div style="font-size:11px;color:var(--mut);margin:2px 0 7px;line-height:1.7">'+esc(holTag(r))+'</div>'
     +'<div style="display:flex;gap:6px">'+seg(r,'owed','مستحقة')+seg(r,'taken','خدتها')+seg(r,'hidden','مش بتاعتي')+'</div></div>'}).join('');
  if(!rows.length)h+='<div style="font-size:13px;color:var(--mut);padding:10px 0">مفيش عطلات متسجلة للسنة دي.</div>';
  if(rows.some(r=>r.st==='estimated'))h+='<div style="font-size:11px;color:#b45309;margin-top:10px;line-height:1.7">العطلات المكتوب عليها «تاريخ متوقع» لسه مجلس الوزراء ما أعلنهاش، وبتتأكد من الإعلان الرسمي.</div>';
  h+='<div style="font-size:11px;color:var(--mut);margin-top:8px;line-height:1.7">دوس على اسم العطلة تشوف مصدرها. القايمة بتتحدّث لوحدها لما تنزل قايمة رسمية جديدة.</div></div>';
  return h}
window.leaveHolRows=holRows;window.leaveHolTag=holTag;
window.leaveHolInfo=function(d){const r=(calc().hrows||[]).find(x=>x.d===d);if(!r)return;
  lSheet('<h3 style="margin:0 0 10px">'+esc(r.n)+'</h3>'
   +'<div style="font-size:13px;line-height:2">العطلة: <b>'+DS(r.d)+'</b>'+(r.end&&r.end!==r.d?' – '+DS(r.end)+' ('+nf((daysBetween(r.d,r.end)+1))+' يوم)':'')+'<br>أيام العمل المحسوبة: <b>'+nf(r.days||0)+'</b>'+(r.restCut?' (ناقص '+nf(r.restCut)+' يوم راحتك)':'')
   +'<br>الحالة: <b>'+(r.st==='estimated'?'تاريخ متوقع':'مقرر')+'</b>'+TYPAR(r.typ)
   +(r.ann?'<br>الذكرى: '+DS(r.ann):'')+(r.decar?'<br>المستند: '+esc(r.decar):'')+'</div>'
   +(r.src?'<a href="'+esc(r.src)+'" target="_blank" rel="noopener" style="display:flex;align-items:center;gap:8px;margin-top:12px;padding:11px 12px;border:1px solid var(--bd);border-radius:13px;color:#0891b2;text-decoration:none;font-size:13px"><span style="flex:1">المصدر</span><span style="font-size:12px">↗</span></a>':'')
   +'<button class="btn" style="margin-top:12px" onclick="leaveSheetClose()">تمام</button>')};
window.leaveSheetClose=function(){const e=document.getElementById('lsh');if(e)e.remove()};
window.viewLeave=function(){
  $('ttl').textContent='إجازاتي';
  const c=calc(),o=L(),t0=T0(),cd=payClose();
  const y=c.year||+t0.slice(0,4);
  const fresh=!(+(o.open||{}).off||+(o.open||{}).rest)&&!o.start;
  const nCnt=(c.hrows||[]).filter(r=>r.counts).length,nPend=(c.hrows||{}).length?(c.hrows||[]).filter(r=>r.pending).length:0;
  const pill='font-size:11px;padding:4px 9px;border-radius:99px;font-weight:700';
  const cS='flex:1;min-width:0;border-radius:20px;padding:12px 11px;color:#fff';
  let h='';
  /* hero */
  h+='<div class="card" style="background:linear-gradient(135deg,#5b3df5,#2563eb);color:#fff;border:0;padding:16px 15px;border-radius:22px">'
   +'<div style="display:flex;align-items:flex-start;gap:10px"><div style="flex:1;min-width:0">'
   +'<div style="font-size:23px;font-weight:800;line-height:1.3">الإجازات</div>'
   +'<div style="font-size:12.5px;opacity:.92;margin-top:4px">رصيد '+String(y)+' · من '+DS(o.start||'2026-11-19')+' · المرتب بيقفل '+String(cd)+'</div></div>'
   +'<button onclick="leaveSetup()" style="flex:none;background:rgba(255,255,255,.18);color:#fff;border:0;border-radius:14px;padding:9px 12px;font:inherit;font-size:12.5px;font-weight:700">الأرصدة</button>'
   +'</div></div>';
  const btnS='flex:none;background:linear-gradient(135deg,#0f766e,#14b8a6);color:#fff;border:0;border-radius:13px;padding:9px 12px;font:inherit;font-size:12px';
  const pc=pendingCloseYear();
  if(pc)h+='<div class="card" style="border:1px solid #f59e0b;background:rgba(245,158,11,.09);padding:11px 12px"><div style="display:flex;align-items:center;gap:8px"><div style="flex:1;min-width:0;font-size:13px;line-height:1.6"><b>سنة '+nf(pc)+' خلصت</b></div><button onclick="leaveCloseYear('+pc+')" style="'+btnS+'">شوف الملخص</button><button onclick="leaveSkipClose('+pc+')" style="flex:none;background:transparent;border:0;color:var(--mut);font:inherit;font-size:11px;padding:6px">مش دلوقتي</button></div></div>';
  const lc=leaveLastClose();
  if(lc)h+='<div class="card" style="border:1px solid #0891b2;background:rgba(8,145,178,.07);padding:11px 12px"><div style="display:flex;align-items:center;gap:8px"><div style="flex:1;min-width:0;font-size:13px;line-height:1.6"><b>اتقفلت سنة '+nf(lc.y)+'</b></div><button onclick="leaveUndoClose('+lc.y+')" style="flex:none;background:var(--bg);border:1px solid var(--bd);border-radius:13px;padding:8px 11px;font:inherit;font-size:12px;color:var(--tx)">رجّعها</button></div></div>';
  if(fresh)h+='<div class="card" style="border:1px solid #0f766e;background:rgba(15,118,110,.07);padding:11px 12px"><div style="display:flex;align-items:center;gap:8px"><div style="flex:1;min-width:0;font-size:12.5px;line-height:1.6"><b>لسه محددتش رصيدك</b><br>الأرقام تقديرية لحد ما تحدّده.</div><button onclick="leaveSetup()" style="'+btnS+'">حدّد الرصيد</button></div></div>';
  /* three cards */
  h+='<div style="display:flex;gap:9px">'
   +'<div style="'+cS+';background:linear-gradient(160deg,#6d28d9,#5b3df5)"><div style="font-size:12px;opacity:.92">السنوي</div>'
   +'<div style="display:flex;align-items:baseline;gap:5px;margin-top:2px"><b style="font-size:26px;line-height:1.1">'+nfh(c.off)+'</b><span style="font-size:12px;opacity:.9">يوم</span></div>'
   +'<div style="font-size:11px;opacity:.88;margin-top:3px">افتتاحي '+nf((o.open||{}).off)+(c.carryTot?' · مرحّل '+nf(c.carryLeft):'')+'</div></div>'
   +'<div style="'+cS+';background:linear-gradient(160deg,#2563eb,#0891b2)"><div style="font-size:12px;opacity:.92">الرسمية</div>'
   +'<div style="display:flex;align-items:baseline;gap:5px;margin-top:2px"><b style="font-size:26px;line-height:1.1">'+nf(c.holCredit?c.holDays:0)+'</b><span style="font-size:12px;opacity:.9">يوم</span></div>'
   +'<div style="font-size:11px;opacity:.88;margin-top:3px">من القائمة: '+nf(nCnt)+' عطلة'+(c.holCredit?'':' · مش بتتحسب')+'</div></div>'
   +'<div style="'+cS+';background:linear-gradient(160deg,#059669,#10b981)"><div style="font-size:12px;opacity:.92">الراحة</div>'
   +'<div style="display:flex;align-items:baseline;gap:5px;margin-top:2px"><b style="font-size:26px;line-height:1.1">'+nf(o.start?c.rest:0)+'</b><span style="font-size:12px;opacity:.9">يوم</span></div>'
   +'<div style="font-size:11px;opacity:.88;margin-top:3px">'+(o.start?nf(c.weeks)+' أسبوع من '+DSHORT(o.start):'لسه مفيش بداية')+'</div></div>'
   +'</div>'
   +'<div style="font-size:11.5px;color:var(--mut);line-height:1.8;margin:-2px 6px 2px">افتتاحي '+nf((o.open||{}).off)+(c.carryTot?' · مرحّل '+nf(c.carryLeft):'')+' · اتاخد '+nf(c.takenOff)+(c.holCredit?' · عطلات +'+nf(c.holDays):'')+'</div>';
  /* nearest holiday */
  if(c.next){
    const left=daysBetween(t0,c.next.d);
    const row=(c.hrows||[]).filter(r=>r.d===c.next.d)[0];
    const counts=row?!!row.counts:true;
    h+='<div class="card" style="padding:14px 15px">'
     +'<div style="display:flex;align-items:center;gap:8px"><b style="font-size:13px;color:var(--mut);flex:1">أقرب عطلة رسمية</b>'
     +'<span style="'+pill+';background:'+(counts?'rgba(5,150,105,.14)':'rgba(148,163,184,.2)')+';color:'+(counts?'#047857':'#475569')+'">'+(counts?'بتتحسب':'مش بتتحسب')+'</span></div>'
     +'<div style="margin-top:6px"><b style="font-size:16px">'+esc(c.next.n)+'</b>'
     +'<div style="font-size:12px;color:var(--mut);margin-top:3px">'+DS(c.next.d)+(c.next.approx?' · تاريخ متوقع':'')+(left>=0?' · بعد '+nf(left)+' يوم':'')+'</div></div></div>';
  }
  /* official holidays */
  h+='<div class="card" onclick="go(\'leave/hol\')" style="cursor:pointer;padding:14px 15px"><div style="display:flex;align-items:center;gap:10px"><div style="flex:1;min-width:0"><b style="font-size:14.5px">الإجازات الرسمية</b><div style="font-size:12px;color:var(--mut);margin-top:3px;line-height:1.7">'+nf(nCnt)+' عطلة في '+String(y)+' · اختار اللي بتتحسب واللي اتاخد</div></div><span style="color:var(--mut);font-size:18px">\u2039</span></div></div>';
  /* salary close */
  h+='<div class="card" style="padding:14px 15px"><div style="font-size:13px;color:var(--mut)">'+esc(payLabel(c.salPending&&c.salPending[0]?c.salPending[0].payM:payMonthOf(t0,cd)))+' · بيقفل يوم '+nf(cd)+'</div>'
   +'<div style="display:flex;align-items:baseline;gap:6px;margin-top:3px">'+(c.salDaysP?'<b style="font-size:26px;line-height:1.15;color:#0891b2">'+nf(c.salDaysP)+'</b><span style="font-size:13px;color:var(--mut)">يوم متخصوم من المرتب</span>':'<b style="font-size:15px;color:var(--mut)">مفيش خصم من المرتب</b>')+'</div>'
   +'<div style="font-size:12px;color:var(--mut);margin-top:5px;line-height:1.7">الأيام دي بتتخصم من مرتب الشهر اللي بيقفل يوم '+nf(cd)+'، وبتتصفّر لوحدها بعد شهرين.</div></div>';
  /* advance */
  if(c.advDays>0)h+='<div class="card" style="padding:12px 14px;border:1px dashed #b45309"><div style="font-size:13px;line-height:1.7"><b style="color:#b45309">سلفة '+nf(c.advDays)+' يوم</b> <span style="font-size:12px;color:var(--mut)">بتتخصم من أول رصيد جاي</span></div></div>';
  /* log */
  const nTaken=(c.hist||[]).length;
  h+='<div class="card" onclick="go(\'leave/log\')" style="cursor:pointer;padding:14px 15px"><div style="display:flex;align-items:center;gap:10px"><div style="flex:1;min-width:0"><b style="font-size:14.5px">سجل الأيام</b><div style="font-size:12px;color:var(--mut);margin-top:3px">'+(nTaken?nf(nTaken)+' حركة · الأرصدة وقفل السنة':'مفيش أيام مسجلة السنة دي')+'</div></div><span style="color:var(--mut);font-size:18px">\u2039</span></div></div>';
  if(!nTaken)h+='<div style="text-align:center;color:var(--mut);font-size:13px;padding:6px 0 10px;line-height:1.8">مفيش أيام مسجلة السنة دي.<br>أول ما تسجّل يوم هيتحسب هنا لوحده.</div>';
  h+='<button class="btn" onclick="leaveTake()" style="margin-top:2px">سجّل يوم إجازة</button>';
  h+='<div style="font-size:11px;color:var(--mut);margin:4px 4px 24px;line-height:1.6">الحساب تقديري، مش بديل عن سجلات الشغل الرسمية.</div>';
  $('app').innerHTML=h;arabize($('app'));
};
window.leaveMore=function(){
  const o=L(),cd=payClose(),rw=restWd(o);
  lSheet('<h3 style="margin:0 0 10px">الأرصدة والبداية</h3>'
   +'<div class="card" style="padding:12px 13px;margin:0 0 9px"><div style="font-size:13px;line-height:1.8"><b>الرصيد الافتتاحي</b><br><span style="color:var(--mut);font-size:12px">سنوي '+nf((o.open||{}).off)+' · راحة '+nf((o.open||{}).rest)+(o.start?' · من '+DS(o.start):'')+'</span></div><button class="btn s" style="margin-top:9px" onclick="lClose();leaveSetup()">عدّل الأرصدة</button></div>'
   +'<div class="card" style="padding:12px 13px;margin:0 0 9px"><div style="font-size:13px;line-height:1.8"><b>يوم الراحة الأسبوعية</b><br><span style="color:var(--mut);font-size:12px">'+(rw===null?'مش محدد':DAYN[rw])+'</span></div><button class="btn s" style="margin-top:9px" onclick="lClose();leavePickRest()">'+(rw===null?'حدّده':'غيّره')+'</button></div>'
   +'<div class="card" style="padding:12px 13px;margin:0 0 9px"><div style="font-size:13px;line-height:1.8"><b>شهر المرتب</b><br><span style="color:var(--mut);font-size:12px">بيقفل يوم '+nf(cd)+' من كل شهر — بتغيّره من نفس شاشة الأرصدة</span></div><button class="btn s" style="margin-top:9px" onclick="lClose();leaveSetup()">افتح الأرصدة</button></div>'
   +'<div class="card" style="padding:12px 13px;margin:0 0 9px"><div style="font-size:13px;line-height:1.8"><b>الإجازات الرسمية تتحسب على السنوي</b><br><span style="color:var(--mut);font-size:12px">'+(o.holCredit?'شغالة — بتزيد '+nf(calc().holDays)+' يوم':'مقفولة — الرصيد من اللي انت دخلته بس')+'</span></div><button class="btn s" style="margin-top:9px" onclick="leaveHolCredit()">'+(o.holCredit?'اقفلها':'شغّلها')+'</button></div>'
   +'<button class="btn s" style="margin-top:2px" onclick="lClose();leaveShare()">مشاركة الرصيد كنص</button>');
window.leaveHolCredit=function(){const o=L();o.holCredit=!o.holCredit;LS(o);lClose();toast(o.holCredit?'العطلات بقت بتتحسب':'العطلات مابقاش بتتحسب');viewLeave()};
};
window.viewLeaveHol=function(){
  $('ttl').textContent='الإجازات الرسمية';
  const c=calc(),o=L();
  let h='<button class="back" onclick="go(\'leave\')">'+BACK+'رجوع</button>';
  if(c.next){const nd=(c.hrows||[]).find(r=>r.d===c.next.d),nv=nd?nd.v:(+c.next.days||1);
    h+='<div class="card" style="padding:12px 14px"><div style="display:flex;justify-content:space-between;align-items:baseline"><b style="font-size:13px">أقرب عطلة</b><span style="font-size:11px;color:var(--mut)">'+(c.next.approx?'تاريخ متوقع':'تاريخ ثابت')+'</span></div>'
     +'<div style="font-size:15px;margin-top:4px">'+esc(c.next.n)+' · <b>'+DSHORT(c.next.d)+'</b></div>'
     +'<div style="font-size:12px;color:var(--mut);margin-top:3px;line-height:1.7">فاضل '+nf(Math.max(0,daysBetween(T0(),c.next.d)))+' يوم · هتضيف <b style="color:#0f766e">+'+nf(nv)+'</b> للسنوي'+(nd&&nd.restCut?' (نازلة على يوم راحتك)':'')+'</div>'
     +(c.bridge?'<div style="font-size:12px;color:#0891b2;margin-top:6px">بريدج: خد '+DSHORT(c.bridge.d)+' ('+c.bridge.why+') تاخد يومين ورا بعض.</div>':'')+'</div>'}
  h+=holCard(c);
  try{if(o.lastSkip&&o.lastSkip.d&&(Date.now()-(o.lastSkip.at||0))<300000){
    h+='<div class="card" style="border:1px solid #0891b2;background:rgba(8,145,178,.07);padding:12px 13px"><div style="display:flex;align-items:center;gap:10px"><div style="flex:1;min-width:0;font-size:13px"><b>'+esc(holName(o.lastSkip.d))+'</b> شيلناها من عطلاتك<div style="font-size:11px;color:var(--mut);margin-top:2px">'+DS(o.lastSkip.d)+'</div></div><button onclick="leaveUndoSkip(\''+o.lastSkip.d+'\')" style="flex:none;background:linear-gradient(135deg,#0f766e,#14b8a6);color:#fff;border:0;border-radius:14px;padding:10px 14px;font:inherit;font-size:13px">رجّعها</button></div></div>'}}catch(e){}
  $('app').innerHTML=h;arabize($('app'));
};
function rv(){if(/^#\/?leave\/hol/.test(location.hash))viewLeaveHol();else viewLeave()}

window.viewLeaveLog=function(){
  $('ttl').textContent='سجل الإجازات';
  const c=calc(),o=L();
  let h='<button class="back" onclick="go(\'leave\')">'+BACK+'رجوع</button>';
  h+='<div style="display:flex;gap:8px;margin:4px 0 14px"><button class="btn s" style="margin:0;flex:1;background:var(--card);color:var(--tx);border:1px solid var(--bd);box-shadow:none" onclick="leaveSetup()">الأرصدة والبداية</button><button class="btn s" style="margin:0;flex:1;background:var(--card);color:var(--tx);border:1px solid var(--bd);box-shadow:none" onclick="leaveCloseYear()">اقفل سنة '+c.year+'</button></div>';
  /* where the numbers come from */
  const oo=o.open||{},rowL=(lbl,val,sign)=>'<div style="display:flex;justify-content:space-between;font-size:13px;margin-top:6px"><span style="color:var(--mut)">'+lbl+'</span><b>'+(sign||'')+nfh(Math.abs(val))+'</b></div>';
  const holCnt=(c.hrows||[]).filter(x=>x.counts).length;
  h+='<div class="card" style="padding:13px"><b style="font-size:14px">من أين جاء الرصيد؟</b><div style="font-size:12px;color:var(--mut);margin-top:2px">تفصيل أرقام سنة '+c.year+'</div>'
   +rowL('رصيد البداية',oo.off||0)
   +(c.carryTot?rowL('مرحّل من سنين سابقة',c.carryTot,'+'):'')
   +rowL('عطلات رسمية ماخدتهاش ('+nf(holCnt)+' عطلة)',c.holDays,'+')
   +(c.adjOff?rowL('إضافات يدوية',c.adjOff,'+'):'')
   +(c.takenOff?rowL('ما أخذته',c.takenOff,'−'):'')
   +'<div style="display:flex;justify-content:space-between;border-top:1px solid var(--bd);margin-top:9px;padding-top:9px;font-size:14px"><b>المتبقي سنوي</b><b>'+nfh(c.off)+' يوم</b></div>'
   +'<div style="font-size:12px;color:var(--mut);margin-top:10px;line-height:2;border-top:1px dashed var(--bd);padding-top:9px">الراحة الأسبوعية: بداية '+nf(oo.rest||0)+' + '+nf(c.restEarn)+' أسبوع مكتسب − '+nf(c.takenRest)+' مأخوذ = <b style="color:var(--tx)">'+nf(c.rest)+'</b> يوم</div></div>';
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
    h+=c.advAll.map(x=>'<div class="card" style="padding:10px 12px;margin:7px 0;display:flex;align-items:center;gap:10px"><div style="flex:1;min-width:0"><b style="font-size:14px">'+DS(x.d)+'</b><div style="font-size:12px;color:var(--mut);margin-top:2px">بيتخصم من '+(x.advTo==='rest'?'الراحة':x.advTo==='sec'?'رصيد':'السنوي')+(x.note?' · '+esc(x.note):'')+'</div></div><b style="color:#b45309">'+nf(x.days)+'</b><button onclick="leaveDel(\''+x.id+'\',0)" style="background:var(--bg);border:1px solid var(--bd);border-radius:12px;padding:5px 9px;font:inherit;font-size:12px;color:#dc2626">حذف</button></div>').join('')}
  h+='<div class="card" onclick="go(\'leave/hol\')" style="cursor:pointer;padding:12px 13px"><div style="display:flex;align-items:center;gap:10px"><div style="flex:1;font-size:13px"><b>العطلات الرسمية</b><div style="font-size:12px;color:var(--mut);margin-top:2px">كل عطلة وحالتها في شاشة الإجازات الرسمية.</div></div><span style="color:var(--mut)">\u2039</span></div></div>';
  /* what he took */
  const yrs=[];c.hist.forEach(x=>{const y4=String(x.d||'').slice(0,4);if(y4&&yrs.indexOf(y4)<0)yrs.push(y4)});yrs.sort().reverse();
  if(logYr!=='all'){if(!yrs.length)logYr=String(c.year);else if(yrs.indexOf(logYr)<0)logYr=yrs.indexOf(String(c.year))>=0?String(c.year):yrs[0]}
  const histF=logYr==='all'?c.hist:c.hist.filter(x=>String(x.d||'').slice(0,4)===logYr);
  h+='<div style="display:flex;align-items:center;gap:8px;margin:16px 2px 6px"><b style="font-size:13px;color:var(--mut)">ما أخدته'+(histF.length?' · '+nf(histF.length):'')+'</b><span style="flex:1;height:1px;background:var(--bd)"></span></div>';
  if(yrs.length>1)h+='<div style="display:flex;gap:7px;overflow-x:auto;padding:0 2px 5px">'+['all'].concat(yrs).map(yy=>{const on=logYr===yy;return '<button onclick="leaveLogYr(\''+yy+'\')" style="flex:0 0 auto;border:1px solid '+(on?'#0f766e':'var(--bd)')+';background:'+(on?'#0f766e':'var(--card)')+';color:'+(on?'#fff':'var(--tx)')+';border-radius:999px;padding:6px 13px;font:inherit;font-size:12px">'+(yy==='all'?'الكل':yy)+'</button>'}).join('')+'</div>';
  if(!histF.length)h+='<div class="card" style="text-align:center;color:var(--mut);font-size:13px">'+(c.hist.length?'مفيش حركات في السنة دي.':'مفيش حركات لسه.')+'</div>';
  else h+=histF.slice(0,80).map(x=>{const fromL=x.from==='rest'?'راحة':x.from==='sec'?'رصيد':x.from==='sal'?'خصم من المرتب':x.from==='adv'?'سلفة':'سنوي';const sign=x.plus?'+':'−';
    return '<div class="card" style="padding:10px 12px;margin:7px 0;display:flex;align-items:center;gap:10px"><div style="flex:1;min-width:0"><b style="font-size:14px">'+esc(x.note||(x.plus?'إضافة رصيد':'إجازة'))+'</b><div style="font-size:12px;color:var(--mut);margin-top:2px">'+DS(x.d)+' · '+fromL+(x.from==='sal'?' · '+esc(payLabel(x.payM||payMonthOf(x.d,payClose()))):'')+'</div></div><b style="color:'+(x.plus?'#059669':'#dc2626')+'">'+sign+nf(x.days)+'</b><button onclick="leaveDel(\''+x.id+'\','+(x.plus?1:0)+')" style="background:var(--bg);border:1px solid var(--bd);border-radius:12px;padding:5px 9px;font:inherit;font-size:12px;color:#dc2626">حذف</button></div>'}).join('');
  $('app').innerHTML=h;
};

let tkFrom='off';
let logYr=null;
window.leaveLogYr=function(y){logYr=y;viewLeaveLog()};
window.leaveTake=function(){if(tkFrom==='sec')tkFrom='off';
  const c=calc();
  lSheet('<h3 style="margin:0 0 12px">تسجيل إجازة</h3>'
   +'<div style="display:flex;gap:8px;margin-bottom:12px">'
   +['off','rest','sal'].map(k=>'<button onclick="leavePickFrom(\''+k+'\')" id="lf_'+k+'" style="flex:1;padding:11px 2px;border-radius:14px;font:inherit;font-size:12px;border:2px solid '+(tkFrom===k?'#0f766e':'var(--bd)')+';background:var(--bg);color:var(--tx)">'+(k==='off'?'سنوي':k==='rest'?'راحة':k==='sec'?'رصيد':'من المرتب')+'</button>').join('')+'</div>'
   +'<label style="font-size:12px;color:var(--mut);display:block;margin:2px 4px 4px">التاريخ</label>'
   +'<input id="ltd" type="date" value="'+T0()+'" style="'+LINP+'">'
   +'<label style="font-size:12px;color:var(--mut);display:block;margin:2px 4px 4px">عدد الأيام (نص يوم = 0.5)</label>'
   +'<input id="lta" type="number" inputmode="decimal" step="0.5" min="0.5" value="1" style="'+LINP+'">'
   +'<input id="ltn" maxlength="80" placeholder="ملاحظة (اختياري)" style="'+LINP+'">'
   +'<button class="btn" onclick="leaveTakeSave()">حفظ</button>'
   +'<div style="font-size:12px;color:var(--mut);margin-top:8px;line-height:1.8">المتاح دلوقتي: سنوي '+nf(c.off)+' · راحة '+nf(c.rest)+'<br>لو طلبت أكتر من المتاح بيتسجل <b style="color:#b45309">سلفة</b> تلقائي وبيتخصم من أول رصيد جاي · "من المرتب" بيتخصم من مرتب الشهر.</div>');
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
window.leaveDel=function(id,plus){if(!confirm('هتحذف اليوم ده من سجل الإجازات، والرصيد هيتغير. تكمل؟'))return;const o=L();if(plus)o.adj=o.adj.map(x=>x.id===id?Object.assign({},x,{del:1}):x);else o.taken=o.taken.map(x=>x.id===id?Object.assign({},x,{del:1}):x);LS(o);viewLeave();toast('اتحذف')};
window.leaveAddAdj=function(){leaveAddFrom()};

/* ---------- setup ---------- */
window.leaveSetup=function(){const o=L(),c=calc();
  lSheet('<h3 style="margin:0 0 4px">الأرصدة والبداية</h3><p style="margin:0 0 12px;color:var(--mut);font-size:13px">ظبطها مرة واحدة، وتقدر تعدّلها في أي وقت.</p>'
   +'<label style="font-size:12px;color:var(--mut);display:block;margin:2px 4px 4px">بداية حساب الراحة الأسبوعية والعطلات</label>'
   +'<input id="lst" type="date" value="'+(o.start||T0())+'" style="'+LINP+'">'
   +'<label style="font-size:12px;color:var(--mut);display:block;margin:2px 4px 4px">يوم الراحة الأسبوعية</label>'
   +'<select id="lsw" style="'+LINP+'"><option value="">نفس يوم تاريخ البداية</option>'+DAYN.map((n,i)=>'<option value="'+i+'"'+(String(o.restWd)===String(i)?' selected':'')+'>'+n+'</option>').join('')+'</select>'
   +'<div style="font-size:11px;color:var(--mut);margin:-4px 4px 12px;line-height:1.7">لو عطلة رسمية نزلت على يوم راحتك بتتحسب يوم واحد بس.</div>'
   +'<label style="font-size:12px;color:var(--mut);display:block;margin:2px 4px 4px">الرصيد السنوي الافتتاحي (أيام)</label>'
   +'<input id="lso" type="text" inputmode="decimal" oninput="this.value=AD(this.value)" value="'+AD(o.open.off||0)+'" style="'+LINP+'">'
   +'<label style="font-size:12px;color:var(--mut);display:block;margin:2px 4px 4px">رصيد الراحة الافتتاحي (أيام)</label>'
   +'<input id="lsr" type="text" inputmode="decimal" oninput="this.value=AD(this.value)" value="'+AD(o.open.rest||0)+'" style="'+LINP+'">'
   +'<label style="font-size:12px;color:var(--mut);display:block;margin:2px 4px 4px">مرتب الشهر بيقفل يوم كام؟</label>'
   +'<input id="lsc" type="text" inputmode="numeric" oninput="this.value=AD(this.value)" value="'+AD(payClose())+'" style="'+LINP+'">'
   +'<div style="font-size:11px;color:var(--mut);margin:-4px 4px 12px;line-height:1.7">افتراضي 19: أي يوم من 20 لآخر الشهر يتبع مرتب الشهر اللي بعده.</div>'
   +'<button class="btn" onclick="leaveSetupSave()">حفظ</button>'
   +'<button class="btn" style="background:var(--bg);color:var(--tx);box-shadow:none" onclick="leaveAddBal()">+ إضافة رصيد ليوم معيّن</button>');
};
window.AD=AD;
window.leaveSetupSave=function(){const o=L();o.start=$('lst').value||'';o.open={off:+LA($('lso').value)||0,sec:+(o.open||{}).sec||0,rest:+LA($('lsr').value)||0};{const w=$('lsw');o.restWd=(w&&w.value!=='')?+w.value:null}o.closeDay=Math.min(28,Math.max(1,+LA(($('lsc')||{}).value||'')||19));LS(o);lClose();toast('اتحفظ');viewLeave()};
window.leaveAddBal=function(){
  lSheet('<h3 style="margin:0 0 12px">إضافة رصيد</h3>'
   +'<div style="display:flex;gap:8px;margin-bottom:12px">'+['off','rest'].map(k=>'<button onclick="leavePickFrom(\''+k+'\')" id="lf_'+k+'" style="flex:1;padding:11px 4px;border-radius:14px;font:inherit;font-size:13px;border:2px solid '+(tkFrom===k?'#0f766e':'var(--bd)')+';background:var(--bg);color:var(--tx)">'+(k==='off'?'سنوي':'راحة')+'</button>').join('')+'</div>'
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
  const o=L();o.extra.push({id:Date.now().toString(36),n:n,d:$('lhd').value||T0(),days:+$('lha').value||1});LS(o);lClose();toast('اتضافت');rv()};
window.leaveDelHol=function(d){const o=L();o.extra=o.extra.map(x=>x.d===d?Object.assign({},x,{del:1}):x);LS(o);rv();toast('اتحذفت')};
window.leaveHolSet=function(d,st){const o=L();o.skip=o.skip.filter(x=>x!==d);o.htaken=o.htaken.filter(x=>x!==d);
  if(st==='hidden')o.skip.push(d);else if(st==='taken')o.htaken.push(d);delete o.lastSkip;LS(o);
  const y=document.documentElement.scrollTop||window.scrollY||0;rv();try{window.scrollTo(0,y)}catch(e){}
  toast(st==='owed'?'اتحسبت يوم زيادة':st==='taken'?'اتسجلت إنك خدتها':'اتشالت من حسابك')};
window.leaveSkipHol=function(d){const o=L();if(o.skip.indexOf(d)<0)o.skip.push(d);o.lastSkip={d:d,at:Date.now()};LS(o);rv();toast('شيلناها من عطلاتك')};
window.leaveUndoSkip=function(d){const o=L();const t=d||(o.lastSkip&&o.lastSkip.d);o.skip=(o.skip||[]).filter(x=>x!==t);if(o.lastSkip&&o.lastSkip.d===t)delete o.lastSkip;LS(o);rv();toast('رجّعنا العطلة')};
function holName(d){const y=String(d).slice(0,4);const f=holData(y).find(h=>h.d===d)||(HOL[y]||[]).find(h=>h.d===d);return f?f.n:'عطلة'};

/* ---------- year close ---------- */
window.leaveCloseYear=function(yy){const y=(yy||calc().year);const off=offFor(y),rest=restFor(y);
  const opt=(k,label,days,unit)=>'<div style="display:flex;align-items:center;gap:8px;margin:9px 0;padding:11px 12px;border:1px solid var(--bd);border-radius:14px"><div style="flex:1;min-width:0"><b style="font-size:14px">'+label+'</b><div style="font-size:12px;color:var(--mut);margin-top:2px">فاضل '+nf(days)+' '+unit+'</div></div><select id="cc_'+k+'" style="flex:none;padding:9px 8px;border-radius:12px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit;font-size:12px"><option value="carry">ينتقل للسنة الجديدة</option><option value="reset">يتصفر</option></select></div>';
  lSheet('<h3 style="margin:0 0 6px">ملخص سنة '+y+'</h3><p style="font-size:13px;color:var(--mut);line-height:1.7;margin:0 0 12px">دي أرصدتك قبل القفل. اختار لكل جزء لوحده: ينتقل للسنة الجديدة باسم "من '+y+'"، أو يتصفر.</p>'
   +opt('off','الرصيد السنوي',off.off,'يوم')+opt('rest','الراحة الأسبوعية المتراكمة',rest,'يوم')
   +'<button class="btn" onclick="leaveCloseApply('+y+')">اقفل سنة '+y+'</button>'
   +(function(){const c=calc();let t='';if(c.advDays>0)t+='<div style="font-size:12px;color:#b45309;margin-top:10px;line-height:1.8;border-top:1px solid var(--bd);padding-top:10px">سلفة '+nf(c.advDays)+' يوم لسه مفتوحة — هتتخصم لوحدها من أول رصيد جاي بعد القفل.</div>';if(c.salDaysP>0)t+='<div style="font-size:12px;color:#0891b2;margin-top:'+(t?'6px':'10px')+';line-height:1.8">خصم من المرتب: '+nf(c.salDaysP)+' يوم لسه متسددش — مش بيتأثر بالقفل.</div>';return t})()
   +'<div style="font-size:11px;color:var(--mut);margin-top:10px;line-height:1.7">الراحة المتراكمة بطبيعتها بتزيد كل أسبوع؛ لو اخترت "يتصفر" هتبدأ من صفر من السنة الجديدة.</div>')};
window.leaveCloseApply=function(yy){
  const pick0=k=>{const e=document.getElementById('cc_'+k);return e?e.value:'carry'};
  if(pick0('rest')==='reset'&&!confirm('هتتصفّر الراحة الأسبوعية المتراكمة مع قفل السنة. تحب تكمل؟'))return;
  const o=L();
  const pick=k=>{const e=document.getElementById('cc_'+k);return e?e.value:'carry'};
  const off=offFor(yy),rest=restFor(yy);
  const pOff=pick('off'),pSec='keep',pRest=pick('rest');
  o.carry=(o.carry||[]).filter(c=>c.y!==yy);
  if(pOff==='carry'&&off.off>0)o.carry.push({y:yy,days:Math.round(off.off*10)/10,kind:'off',at:Date.now()});
  let adjId=null;
  if(pRest==='reset'&&rest!==0){adjId='rc'+Date.now().toString(36);o.adj.push({id:adjId,from:'rest',days:-rest,d:T0(),note:'تصفير راحة سنة '+yy})}
  const rec={y:yy,at:Date.now(),parts:{off:{days:off.off,carry:pOff==='carry'},sec:{days:off.sec,carry:false},rest:{days:rest,carry:pRest==='carry'}},prevOpen:{off:(o.open.off||0),sec:(o.open.sec||0),rest:(o.open.rest||0)},adjId:adjId};
  o.closed=(o.closed||[]).filter(c=>c.y!==yy).concat([rec]);
  o.open.off=0;if(pRest==='reset')o.open.rest=0;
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
