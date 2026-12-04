/* Gam'eya (جمعية) — rotating savings circle tracker.
   Key "x_gam" = [{id,n,inst,members,months,startD:'YYYY-MM-DD',endD:'YYYY-MM-DD',order(1-based),dom,payoutAmt,pays:['YYYY-MM'],leftD,note,del,o}]
   v69: every field labelled with a hint, live preview before saving, a plain-language summary per circle,
   and a leave/settle simulator (paid so far, collected or not, net position). */
(function(){
const nf=n=>Number(n||0).toLocaleString('ar-EG',{maximumFractionDigits:0});
const MN=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const pad=n=>String(n).padStart(2,'0');
const TODAY=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const curYM=()=>TODAY().slice(0,7);
const ymOf=d=>String(d||'').slice(0,7);
const addM=(m,n)=>{const a=String(m).split('-').map(Number);const d=new Date(a[0],a[1]-1+n,1);return d.getFullYear()+'-'+pad(d.getMonth()+1)};
const monDiff=(a,b)=>{const x=String(a).split('-').map(Number),y=String(b).split('-').map(Number);return (y[0]-x[0])*12+(y[1]-x[1])};
const ymLabel=m=>{const a=String(m).split('-').map(Number);return MN[a[1]-1]+' '+a[0]};
const dim=(y,m)=>new Date(y,m,0).getDate();
const dateOf=(ym,day)=>{const a=String(ym).split('-').map(Number);const dd=Math.min(dim(a[0],a[1]),Math.max(1,+day||1));return a[0]+'-'+pad(a[1])+'-'+pad(dd)};
const addMonthsD=(iso,n)=>{const a=String(iso).split('-').map(Number);const t=new Date(a[0],a[1]-1+n,1);const dd=Math.min(dim(t.getFullYear(),t.getMonth()+1),a[2]);return t.getFullYear()+'-'+pad(t.getMonth()+1)+'-'+pad(dd)};
const DS=v=>{if(!v)return '';const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(v));return m?(+m[3])+'/'+(+m[2])+'/'+m[1]:String(v)};
const ORD=['الأول','التاني','التالت','الرابع','الخامس','السادس','السابع','التامن','التاسع','العاشر','الحادي عشر','الاتناشر'];
const ordN=n=>ORD[n-1]||('رقم '+n);

const G=()=>{let a;try{a=JSON.parse(kvGet('x_gam')||'[]')}catch(e){a=[]}if(!Array.isArray(a))a=[];
  return a.map(g=>{if(!g||typeof g!=='object')return g;
    const months=Math.max(1,+g.months||1),dom=Math.min(28,Math.max(1,+g.dom||1));
    let startD=g.startD;
    if(!startD){const s=(g.start&&/^\d{4}-\d{2}$/.test(g.start))?g.start:curYM();startD=dateOf(s,dom)}
    const members=Math.max(1,+g.members||months),order=Math.min(months,Math.max(1,+g.order||+g.payoutIdx||1));
    return Object.assign({},g,{startD:startD,members:members,order:order,endD:g.endD||addMonthsD(startD,months),dom:dom})})};
const GS=a=>kvSet('x_gam',JSON.stringify(a));
const GINP='width:100%;box-sizing:border-box;padding:12px;border-radius:14px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit;margin:0 0 12px';
function gSheet(inner){const o=document.createElement('div');o.id='gsh';o.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:60;display:flex;align-items:flex-end';o.onclick=e=>{if(e.target===o)o.remove()};o.innerHTML='<div style="background:var(--card);color:var(--tx);width:100%;border-radius:24px 24px 0 0;padding:18px 18px max(18px,env(safe-area-inset-bottom));max-height:92vh;overflow:auto">'+inner+'</div>';document.body.appendChild(o);return o}
const gClose=()=>{const o=document.getElementById('gsh');if(o)o.remove()};
const gField=(label,hint,inner)=>'<div style="font-size:13px;font-weight:600;margin:0 4px 3px">'+label+'</div>'+(hint?'<div style="font-size:11px;color:var(--mut);margin:0 4px 6px;line-height:1.6">'+hint+'</div>':'')+inner;

function gCalc(g){
  const months=Math.max(1,+g.months||1),inst=+g.inst||0,members=Math.max(1,+g.members||months),dom=Math.min(28,Math.max(1,+g.dom||1));
  const startD=g.startD||dateOf(g.start||curYM(),dom),startYM=ymOf(startD);
  const order=Math.min(months,Math.max(1,+g.order||+g.payoutIdx||1));
  const payYM=addM(startYM,order-1),payoutDate=dateOf(payYM,dom);
  const payoutAmt=+g.payoutAmt||inst*members;
  const pays=(g.pays||[]).filter(m=>/^\d{4}-\d{2}$/.test(m)&&monDiff(startYM,m)>=0&&monDiff(startYM,m)<months);
  const paidCount=pays.length,paidAmt=paidCount*inst,remaining=Math.max(0,months-paidCount);
  const today=TODAY(),dayN=+today.slice(8,10);
  let dueCount=monDiff(startYM,ymOf(today))+1-(dayN<dom?1:0);dueCount=Math.min(months,Math.max(0,dueCount));
  const unpaidDue=[];for(let i=0;i<dueCount;i++){const m=addM(startYM,i);if(pays.indexOf(m)<0)unpaidDue.push(m)}
  const collected=today>=payoutDate;
  const net=(collected?payoutAmt:0)-paidAmt;
  const nextDue=unpaidDue[0]||null;
  return{months:months,inst:inst,members:members,dom:dom,startD:startD,startYM:startYM,endD:g.endD||addMonthsD(startD,months),order:order,
    payYM:payYM,payoutDate:payoutDate,payoutAmt:payoutAmt,pays:pays,paidCount:paidCount,paidAmt:paidAmt,remaining:remaining,
    total:inst*months,dueCount:dueCount,unpaidDue:unpaidDue,collected:collected,net:net,nextDue:nextDue,
    nextDate:nextDue?dateOf(nextDue,dom):null,leftD:g.leftD||''}
}
window.gamCalc=gCalc;

/* settlement: where he stands on a given leave date */
function gSettleCalc(g,leaveD){
  const c=gCalc(g),lv=leaveD||TODAY(),lvy=ymOf(lv),ld=+String(lv).slice(8,10);
  let dueBy=monDiff(c.startYM,lvy)+1-(ld<c.dom?1:0);dueBy=Math.min(c.months,Math.max(0,dueBy));
  const paidBy=dueBy*c.inst;
  const collectedAt=lv>=c.payoutDate?c.payoutAmt:0;
  const net=collectedAt-paidBy;
  const leftAfter=Math.max(0,c.months-dueBy);
  return{leaveD:lv,dueBy:dueBy,paidBy:paidBy,collectedAt:collectedAt,net:net,leftAfter:leftAfter,leftAfterAmt:leftAfter*c.inst,
    payoutDate:c.payoutDate,payoutAmt:c.payoutAmt,inst:c.inst,paidSoFar:c.paidAmt,paidCount:c.paidCount,months:c.months}
}
window.gamSettleCalc=gSettleCalc;

window.gamDueTotal=function(){const m=curYM();return G().filter(g=>!g.del&&!g.leftD).reduce((s,g)=>{const c=gCalc(g);return s+(c.pays.indexOf(m)<0&&monDiff(c.startYM,m)>=0&&monDiff(c.startYM,m)<c.months?c.inst:0)},0)};
window.gamSummary=function(){const list=G().filter(g=>!g.del&&!g.leftD);let monthly=0,next=null,unpaid=0,over=0,overAmt=0,collect=0;
  list.forEach(g=>{const c=gCalc(g);const i=monDiff(c.startYM,curYM());if(i>=0&&i<c.months)monthly+=c.inst;
   if(c.unpaidDue.length){unpaid++;over+=c.unpaidDue.length;overAmt+=c.unpaidDue.length*c.inst;if(!next||c.nextDate<next)next=c.nextDate}
   if(c.payYM===curYM()&&!c.collected)collect+=c.payoutAmt});
  return{n:list.length,monthly:monthly,unpaid:unpaid,next:next,over:over,overAmt:overAmt,collect:collect}};

/* ---------- list ---------- */
window.viewGam=function(){
  $('ttl').textContent='جمعياتي';
  const all=G().filter(g=>!g.del),list=all.filter(g=>!g.leftD),exited=all.filter(g=>g.leftD),sm=window.gamSummary();
  let h='<button class="back" onclick="go(\'hub/money\')">'+BACK+'رجوع</button>';
  h+='<div class="card" style="background:linear-gradient(135deg,#7c3aed,#2563eb);color:#fff;border:0;padding:16px">'
   +'<div style="font-size:12px;opacity:.9">قسط الجمعيات الشهر ده</div>'
   +'<b style="font-size:32px;display:block;line-height:1.25;margin:4px 0 2px">'+nf(sm.monthly)+'<span style="font-size:13px;font-weight:400;opacity:.9"> ج.م</span></b>'
   +'<div style="font-size:12px;opacity:.92">'+(sm.n?sm.n+' جمعية':'لسه مفيش جمعيات')+(sm.next?' · أقرب قسط '+DS(sm.next):'')+'</div></div>';
  if(!all.length)h+='<div class="card" style="text-align:center;color:var(--mut);line-height:1.8;padding:18px">مفيش جمعيات مسجلة.<br>اضغط + وسجّل أول جمعية: القسط، عدد الأعضاء، وترتيبك في الدور.</div>';
  const card=g=>{const c=gCalc(g),pct=Math.round(c.paidCount/c.months*100);
    let s='<div class="card" style="padding:14px"><div style="display:flex;align-items:flex-start;gap:10px"><div style="flex:1;min-width:0"><b style="font-size:16px">'+esc(g.n||'جمعية')+'</b><div style="font-size:12px;color:var(--mut);margin-top:3px">'+nf(c.inst)+' ج.م كل شهر · '+c.months+' شهر · بدأت '+DS(c.startD)+'</div></div>'
     +'<button onclick="gamMenu(\''+g.id+'\')" style="flex:none;background:var(--bg);border:1px solid var(--bd);border-radius:12px;padding:7px 11px;font:inherit;font-size:13px;color:var(--tx)">تعديل</button></div>';
    if(g.leftD)s+='<div style="margin-top:10px;font-size:12px;background:rgba(220,38,38,.08);border:1px solid rgba(220,38,38,.35);border-radius:12px;padding:8px 10px;line-height:1.7">خرجت من الجمعية يوم <b>'+DS(g.leftD)+'</b></div>';
    s+='<div style="display:flex;justify-content:space-between;font-size:12px;color:var(--mut);margin-top:12px"><span>دفعت '+nf(c.paidCount)+' من '+nf(c.months)+' قسط</span><span>'+pct+'%</span></div>'
     +'<div style="height:9px;border-radius:6px;background:var(--bd);margin:6px 0 0;overflow:hidden"><div style="height:100%;width:'+Math.min(100,pct)+'%;background:linear-gradient(90deg,#7c3aed,#2563eb);border-radius:6px;margin-inline-start:auto"></div></div>';
    /* plain-language summary */
    s+='<div style="margin-top:12px;font-size:13px;line-height:2;border-top:1px solid var(--bd);padding-top:10px">'
     +'<div>دفعت لحد دلوقتي: <b>'+nf(c.paidAmt)+' ج.م</b> <span style="color:var(--mut);font-size:12px">('+nf(c.paidCount)+' من '+nf(c.months)+' قسط)</span></div>'
     +'<div>فاضل عليك: <b>'+nf(c.remaining)+' قسط</b> <span style="color:var(--mut);font-size:12px">= '+nf(c.remaining*c.inst)+' ج.م</span></div>'
     +(c.collected
        ?'<div>قبضت خلاص: <b>'+nf(c.payoutAmt)+' ج.م</b> <span style="color:var(--mut);font-size:12px">يوم '+DS(c.payoutDate)+'</span></div>'
        :'<div>هتقبض: <b>'+nf(c.payoutAmt)+' ج.م</b> <span style="color:var(--mut);font-size:12px">يوم '+DS(c.payoutDate)+' (دورك '+ordN(c.order)+')</span></div>')
     +'<div>موقفك دلوقتي: '+(c.net>0?'<b style="color:#dc2626">عليك '+nf(c.net)+' ج.م</b>':c.net<0?'<b style="color:#059669">ليك '+nf(-c.net)+' ج.م</b>':'<b>متعادل</b>')+'</div>'
     +'</div>';
    /* timeline */
    s+='<div style="display:flex;gap:4px;margin-top:10px;direction:rtl;flex-wrap:wrap">';
    for(let i=0;i<c.months;i++){const m=addM(c.startYM,i),isPaid=c.pays.indexOf(m)>=0,isDue=c.unpaidDue.indexOf(m)>=0,isPayout=(i===c.order-1);
      s+='<div title="'+ymLabel(m)+'" onclick="gamToggle(\''+g.id+'\',\''+m+'\')" style="width:24px;height:24px;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:10px;cursor:pointer;background:'+(isPaid?'#059669':isDue?'#f59e0b':'var(--bd)')+';color:'+(isPaid||isDue?'#fff':'var(--mut)')+'">'+(isPayout?'★':(i+1).toLocaleString('ar-EG'))+'</div>'}
    s+='</div>';
    if(c.unpaidDue.length)s+='<div style="margin-top:10px;font-size:12.5px;background:rgba(245,158,11,.12);border:1px solid rgba(245,158,11,.45);border-radius:12px;padding:9px 11px;line-height:1.9">متأخر عليك: <b>'+nf(c.unpaidDue.length)+' قسط</b> = <b>'+nf(c.unpaidDue.length*c.inst)+' ج.م</b><div style="font-size:11.5px;color:var(--mut)">أقدمها شهر '+ymLabel(c.unpaidDue[0])+'</div></div>';
    if(c.nextDate&&c.unpaidDue.length)s+='<button class="btn s" style="margin:12px 0 0;background:linear-gradient(135deg,#7c3aed,#2563eb);color:#fff" onclick="gamToggle(\''+g.id+'\',\''+c.nextDue+'\')">علّم قسط '+ymLabel(c.nextDue)+' مدفوع</button>';
    if(c.unpaidDue.length>1)s+='<button class="btn s" style="margin:8px 0 0" onclick="gamPayDue(\''+g.id+'\')">علّم الـ'+nf(c.unpaidDue.length)+' أقساط المتأخرة مدفوعة</button>';
    s+='<button class="btn s" style="margin:8px 0 0" onclick="gamSettle(\''+g.id+'\')">تصفية / خروج من الجمعية</button>';
    s+='</div>';return s};
  list.forEach(g=>{h+=card(g)});
  if(exited.length){h+='<div style="display:flex;align-items:center;gap:8px;margin:16px 2px 6px"><b style="font-size:13px;color:var(--mut)">خرجت منها</b><span style="flex:1;height:1px;background:var(--bd)"></span></div>';exited.forEach(g=>{h+=card(g)})}
  h+='<button onclick="gamAdd()" aria-label="إضافة" style="position:fixed;left:18px;bottom:84px;z-index:7;width:58px;height:58px;border-radius:50%;border:0;background:linear-gradient(135deg,#7c3aed,#2563eb);color:#fff;font-size:32px;box-shadow:0 8px 20px rgba(124,58,237,.4)">+</button>';
  h+='<div style="font-size:12px;color:var(--mut);padding:8px 6px 24px;line-height:1.7">اضغط على أي شهر في الشريط تعلمه مدفوع أو ترجعه. الجمعيات مش بتتسجل في مصاريفك تلقائيًا، بتظهر هنا وفي المصاريف كتنبيه بس.</div>';
  $('app').innerHTML=h;
};

/* ---------- form ---------- */
let gEdit=null,gEndTouched=false;
function gForm(g){g=g||{};
  const months=Math.max(1,+g.months||10),startD=g.startD||dateOf(curYM(),1),endD=g.endD||addMonthsD(startD,months);
  return '<h3 style="margin:0 0 4px">'+(g.id?'تعديل الجمعية':'جمعية جديدة')+'</h3><p style="margin:0 0 14px;font-size:12px;color:var(--mut);line-height:1.7">املأ الحقول، وهتشوف قبضك ومبلغه قبل ما تحفظ.</p>'
  +gField('اسم الجمعية','مثال: جمعية الشغل','<input id="gn" maxlength="40" placeholder="اسم الجمعية" value="'+esc(g.n||'')+'" style="'+GINP+'">')
  +gField('القسط الشهري (ج.م)','المبلغ اللي بتدفعه كل شهر','<input id="gi" type="number" inputmode="decimal" placeholder="مثال: 500" value="'+(g.inst||'')+'" style="'+GINP+'" oninput="gamPrev()">')
  +gField('عدد الأعضاء','عدد الناس في الجمعية — هو اللي بيحدد مبلغ قبضك','<input id="gmem" type="number" inputmode="numeric" min="2" max="60" placeholder="مثال: 10" value="'+(g.members||months)+'" style="'+GINP+'" oninput="gamPrev()">')
  +gField('عدد الشهور','مدة الجمعية — عادةً نفس عدد الأعضاء','<input id="gm" type="number" inputmode="numeric" min="1" max="60" placeholder="مثال: 10" value="'+months+'" style="'+GINP+'" oninput="gamPrev()">')
  +gField('تاريخ البداية','أول قسط — يوم/شهر/سنة','<input id="gsd" type="date" value="'+startD+'" style="'+GINP+'" onchange="gamPrev()">')
  +gField('تاريخ النهاية','بيتحسب لوحده من البداية + عدد الشهور، وتقدر تعدّله','<input id="ged" type="date" value="'+endD+'" style="'+GINP+'" onchange="gEndTouched=true">')
  +gField('ترتيبك في الجمعية (الكام)','رقمك في الدور: 1 يعني هتقبض في الشهر الأول','<input id="go" type="number" inputmode="numeric" min="1" max="60" placeholder="مثال: 3" value="'+(g.order||1)+'" style="'+GINP+'" oninput="gamPrev()">')
  +gField('يوم القسط في الشهر','يوم كام في الشهر بتدفع وبتقبض (من 1 لـ 28)','<input id="gd" type="number" inputmode="numeric" min="1" max="28" placeholder="مثال: 5" value="'+(g.dom||1)+'" style="'+GINP+'" oninput="gamPrev()">')
  +gField('مبلغ القبض (اختياري)','سيبه فاضي لو = القسط × عدد الأعضاء','<input id="ga" type="number" inputmode="decimal" placeholder="اختياري" value="'+(g.payoutAmt||'')+'" style="'+GINP+'" oninput="gamPrev()">')
  +'<div id="gprev" style="background:var(--bg);border:1px dashed var(--pr);border-radius:14px;padding:12px 13px;font-size:13px;line-height:2;margin:0 0 12px"></div>'
  +'<button class="btn" onclick="gamSave()">حفظ</button>'
  +(g.id?'<button class="btn" style="background:var(--bg);color:#dc2626;box-shadow:none" onclick="gamDel()">حذف الجمعية</button>':'');
}
function gReadForm(){
  const v=id=>{const e=document.getElementById(id);return e?e.value:''};
  const months=Math.min(60,Math.max(1,+v('gm')||1));
  return{n:(v('gn')||'').trim(),inst:+v('gi')||0,members:Math.min(60,Math.max(1,+v('gmem')||months)),months:months,
    startD:v('gsd')||dateOf(curYM(),1),endD:v('ged')||'',order:Math.min(months,Math.max(1,+v('go')||1)),
    dom:Math.min(28,Math.max(1,+v('gd')||1)),payoutAmt:+v('ga')||0}
}
window.gamPrev=function(){const box=document.getElementById('gprev');if(!box)return;
  const f=gReadForm();
  if(!gEndTouched){const e=document.getElementById('ged');if(e){const want=addMonthsD(f.startD,f.months);if(e.value!==want){e.value=want;try{e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}catch(x){}}}}
  const g=Object.assign({},f,{endD:f.endD||addMonthsD(f.startD,f.months)});
  const c=gCalc(g);
  const payAmt=c.payoutAmt;
  box.innerHTML='<div style="font-size:12px;color:var(--mut)">قبل ما تحفظ — كده الشكل:</div>'
   +'<div>هتقبض: <b>'+nf(payAmt)+' ج.م</b> يوم <b>'+DS(c.payoutDate)+'</b> <span style="color:var(--mut);font-size:12px">(دورك '+ordN(c.order)+' من '+c.months+')</span></div>'
   +'<div>هتدفع إجمالي: <b>'+nf(c.inst*c.months)+' ج.م</b> <span style="color:var(--mut);font-size:12px">('+nf(c.inst)+' × '+c.months+' شهر)</span></div>'
   +'<div>آخر قسط: <b>'+DS(dateOf(addM(c.startYM,c.months-1),c.dom))+'</b> · تاريخ النهاية: '+DS(g.endD)+'</div>'
   +(c.order>c.months?'<div style="color:#dc2626;font-size:12px">ترتيبك أكبر من عدد الشهور — ظبطه.</div>':'');
};
window.gamAdd=function(){gEdit=null;gEndTouched=false;gSheet(gForm(null));setTimeout(()=>{try{gamPrev()}catch(e){}},120)};
window.gamMenu=function(id){const g=G().find(x=>x.id===id);if(!g)return;gEdit=id;gEndTouched=true;gSheet(gForm(g));setTimeout(()=>{try{gamPrev()}catch(e){}},120)};
window.gamSave=function(){
  const f=gReadForm();
  if(!f.n){toast('اكتب اسم الجمعية');return}
  if(!(f.inst>0)){toast('اكتب القسط الشهري');return}
  const endD=f.endD||addMonthsD(f.startD,f.months);
  const rec={n:f.n,inst:f.inst,members:f.members,months:f.months,startD:f.startD,endD:endD,order:f.order,dom:f.dom,payoutAmt:f.payoutAmt,
    start:ymOf(f.startD),payoutIdx:f.order};
  const list=G();
  if(gEdit){const i=list.findIndex(x=>x.id===gEdit);if(i>=0)list[i]=Object.assign({},list[i],rec)}
  else list.push(Object.assign({id:Date.now().toString(36)+Math.random().toString(36).slice(2,5),pays:[],o:Date.now()},rec));
  GS(list);gClose();hap(10);toast('اتحفظت');viewGam();
};
window.gamDel=function(){if(!confirm('تحذف الجمعية دي؟'))return;GS(G().map(x=>x.id===gEdit?Object.assign({},x,{del:1}):x));gClose();toast('اتحذفت');viewGam()};
window.gamPayDue=function(id){const list=G(),i=list.findIndex(x=>x.id===id);if(i<0)return;const c=gCalc(list[i]);
 if(!c.unpaidDue.length){toast('مفيش أقساط متأخرة');return}
 if(!confirm('تعلّم '+c.unpaidDue.length+' قسط متأخر ('+c.unpaidDue.length*c.inst+' ج.م) مدفوعين؟'))return;
 const g=Object.assign({},list[i]),pays=(g.pays||[]).slice();c.unpaidDue.forEach(m=>{if(pays.indexOf(m)<0)pays.push(m)});
 g.pays=pays;list[i]=g;GS(list);hap(12);toast('اتعلموا مدفوعين');viewGam()};
window.gamToggle=function(id,m){const list=G(),i=list.findIndex(x=>x.id===id);if(i<0)return;const g=Object.assign({},list[i]),pays=(g.pays||[]).slice(),k=pays.indexOf(m);
  if(k>=0)pays.splice(k,1);else pays.push(m);g.pays=pays;list[i]=g;GS(list);hap(10);viewGam()};

/* ---------- settle / leave ---------- */
window.gamSettle=function(id){const g=G().find(x=>x.id===id);if(!g)return;gEdit=id;
  const leaveD=g.leftD||TODAY();
  gSheet('<h3 style="margin:0 0 4px">تصفية / خروج من الجمعية</h3><p style="margin:0 0 14px;font-size:12px;color:var(--mut);line-height:1.7">اختار تاريخ الخروج وشوف موقفك: دفعت كام، قبضت ولا لأ، والصافي.</p>'
   +gField('تاريخ الخروج','يوم/شهر/سنة','<input id="glv" type="date" value="'+leaveD+'" style="'+GINP+'" onchange="gamSettlePrev()">')
   +'<div id="gsetOut" style="background:var(--bg);border:1px dashed var(--pr);border-radius:14px;padding:12px 13px;font-size:13px;line-height:2;margin:0 0 12px"></div>'
   +'<button class="btn" onclick="gamSettleSave()">'+(g.leftD?'تحديث تاريخ الخروج':'سجّل إنك خرجت')+'</button>'
   +(g.leftD?'<button class="btn" style="background:var(--bg);color:var(--tx);box-shadow:none" onclick="gamSettleUndo()">رجّعني للجمعية</button>':'')
   +'<button class="btn" style="background:var(--bg);color:var(--tx);box-shadow:none" onclick="gCloseX()">إغلاق</button>');
  setTimeout(()=>{try{gamSettlePrev()}catch(e){}},120);
};
window.gCloseX=function(){const o=document.getElementById('gsh');if(o)o.remove()};
window.gamSettlePrev=function(){const box=document.getElementById('gsetOut');if(!box)return;
  const g=G().find(x=>x.id===gEdit);if(!g)return;
  const lv=(document.getElementById('glv')||{}).value||TODAY();
  const s=gSettleCalc(g,lv);
  box.innerHTML='<div style="font-size:12px;color:var(--mut)">لحد '+DS(s.leaveD)+'</div>'
   +'<div>دفعت: <b>'+nf(s.paidBy)+' ج.م</b> <span style="color:var(--mut);font-size:12px">('+nf(s.dueBy)+' قسط)</span></div>'
   +(s.collectedAt>0
      ?'<div>قبضت: <b>'+nf(s.collectedAt)+' ج.م</b> <span style="color:var(--mut);font-size:12px">يوم '+DS(s.payoutDate)+'</span></div>'
      :'<div>لسه ما قبضتش <span style="color:var(--mut);font-size:12px">(دورك '+DS(s.payoutDate)+')</span></div>')
   +'<div style="border-top:1px solid var(--bd);margin-top:6px;padding-top:6px">الصافي: '+(s.net>0?'<b style="color:#dc2626">عليك '+nf(s.net)+' ج.م</b> للجمعية':s.net<0?'<b style="color:#059669">ليك '+nf(-s.net)+' ج.م</b> عند الجمعية':'<b>متعادل</b>')+'</div>'
   +(s.collectedAt>0&&s.leftAfter>0?'<div style="font-size:12px;color:var(--mut)">لو خرجت دلوقتي هيفضل عليك '+nf(s.leftAfter)+' قسط = '+nf(s.leftAfterAmt)+' ج.م</div>':'')
   +(s.collectedAt===0&&s.dueBy>0?'<div style="font-size:12px;color:var(--mut)">اللي دفعته لحد دلوقتي من حقك ترجعه بالاتفاق مع الجمعية.</div>':'')
   +'<div style="font-size:11px;color:var(--mut);margin-top:6px">الحساب تقديري، والاتفاق النهائي بيد الجمعية.</div>';
};
window.gamSettleSave=function(){const lv=(document.getElementById('glv')||{}).value||TODAY();const list=G(),i=list.findIndex(x=>x.id===gEdit);if(i<0)return;
  list[i]=Object.assign({},list[i],{leftD:lv});GS(list);gCloseX();toast('اتسجل الخروج');viewGam()};
window.gamSettleUndo=function(){const list=G(),i=list.findIndex(x=>x.id===gEdit);if(i<0)return;
  const o=Object.assign({},list[i]);delete o.leftD;list[i]=o;GS(list);gCloseX();toast('رجعت للجمعية');viewGam()};
})();
