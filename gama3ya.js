/* Gam'eya (جمعية) — rotating savings circle tracker.
   Key "x_gam" = [{id,n,inst,months,start:'YYYY-MM',payoutIdx(1-based),payoutAmt,dom,members,note,pays:['YYYY-MM']}]
   Features borrowed from how the good circle apps work: cycle progress, payout turn, per-installment tick-off,
   next-due date, reminders, several circles at once, and a monthly commitment line in the budget.
   Nothing is written into expenses automatically: it is his money, shown, not silently spent. */
(function(){
const nf=n=>Number(n||0).toLocaleString('ar-EG',{maximumFractionDigits:0});
const MN=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const pad=n=>String(n).padStart(2,'0');
const TODAY=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const curYM=()=>TODAY().slice(0,7);
const addM=(m,n)=>{const [y,mo]=m.split('-').map(Number);const d=new Date(y,mo-1+n,1);return d.getFullYear()+'-'+pad(d.getMonth()+1)};
const monDiff=(a,b)=>{const [ay,am]=a.split('-').map(Number),[by,bm]=b.split('-').map(Number);return (by-ay)*12+(bm-am)};
const ymLabel=m=>{const [y,mo]=m.split('-').map(Number);return MN[mo-1]+' '+y};
const ymShort=m=>{const [y,mo]=m.split('-').map(Number);return MN[mo-1].slice(0,3)};
const G=()=>{try{const a=JSON.parse(kvGet('x_gam')||'[]');return Array.isArray(a)?a:[]}catch(e){return[]}};
const GS=a=>kvSet('x_gam',JSON.stringify(a));
const GINP='width:100%;box-sizing:border-box;padding:13px;border-radius:14px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit;margin-bottom:10px';
function gSheet(inner){const o=document.createElement('div');o.id='gsh';o.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:60;display:flex;align-items:flex-end';o.onclick=e=>{if(e.target===o)o.remove()};o.innerHTML='<div style="background:var(--card);color:var(--tx);width:100%;border-radius:24px 24px 0 0;padding:18px 18px max(18px,env(safe-area-inset-bottom));max-height:90vh;overflow:auto">'+inner+'</div>';document.body.appendChild(o);return o}
const gClose=()=>{const o=document.getElementById('gsh');if(o)o.remove()};

function gCalc(g){
  const months=Math.max(1,+g.months||1),inst=+g.inst||0,start=g.start||curYM(),pays=(g.pays||[]).slice();
  const elapsed=Math.min(months,Math.max(0,monDiff(start,curYM())+1));
  const dueMonths=[];for(let i=0;i<elapsed;i++)dueMonths.push(addM(start,i));
  const unpaidDue=dueMonths.filter(m=>pays.indexOf(m)<0);
  const paidCount=pays.filter(m=>{const i=monDiff(start,m);return i>=0&&i<months}).length;
  const total=inst*months,payoutAmt=+g.payoutAmt||total;
  const payoutIdx=Math.min(months,Math.max(1,+g.payoutIdx||1));
  const payoutMonth=addM(start,payoutIdx-1);
  const collected=monDiff(start,curYM())>=payoutIdx-1;
  const nextDue=unpaidDue[0]||null;
  const dom=Math.min(28,Math.max(1,+g.dom||1));
  const nextDate=nextDue?nextDue+'-'+pad(dom):null;
  return{months:months,inst:inst,start:start,pays:pays,paidCount:paidCount,elapsed:elapsed,unpaidDue:unpaidDue,total:total,
    payoutAmt:payoutAmt,payoutIdx:payoutIdx,payoutMonth:payoutMonth,collected:collected,nextDue:nextDue,nextDate:nextDate,
    remaining:months-paidCount,paidAmt:paidCount*inst,dueMonths:dueMonths}
}
window.gamCalc=gCalc;
window.gamDueTotal=function(){const m=curYM();return G().filter(g=>!g.del).reduce((s,g)=>{const c=gCalc(g);return s+(c.pays.indexOf(m)<0&&monDiff(g.start||curYM(),m)>=0&&monDiff(g.start||curYM(),m)<c.months?c.inst:0)},0)};
window.gamSummary=function(){const list=G().filter(g=>!g.del);let monthly=0,next=null,unpaid=0;
  list.forEach(g=>{const c=gCalc(g);const i=monDiff(c.start,curYM());if(i>=0&&i<c.months){monthly+=c.inst}if(c.unpaidDue.length){unpaid++;if(!next||c.nextDate<next)next=c.nextDate}});
  return{n:list.length,monthly:monthly,unpaid:unpaid,next:next}};

window.viewGam=function(){
  $('ttl').textContent='جمعيات';
  const list=G().filter(g=>!g.del),sm=window.gamSummary();
  let h='<button class="back" onclick="go(\'hub/money\')">'+BACK+'رجوع</button>';
  h+='<div class="card" style="background:linear-gradient(135deg,#7c3aed,#2563eb);color:#fff;border:0;padding:16px">'
   +'<div style="font-size:12px;opacity:.9">قسط الجمعيات الشهر ده</div>'
   +'<b style="font-size:32px;display:block;line-height:1.25;margin:4px 0 2px">'+nf(sm.monthly)+'<span style="font-size:13px;font-weight:400;opacity:.9"> ج.م</span></b>'
   +'<div style="font-size:12px;opacity:.92">'+(sm.n?sm.n+' جمعية':'لسه مفيش جمعيات')+(sm.next?' · أقرب قسط '+dfmt(sm.next):'')+'</div></div>';
  if(!list.length)h+='<div class="card" style="text-align:center;color:var(--mut);line-height:1.8">مفيش جمعيات مسجلة.<br>اضغط + وسجّل أول جمعية: المبلغ الشهري، عدد الشهور، وشهر قبضك.</div>';
  list.forEach(g=>{const c=gCalc(g),pct=Math.round(c.paidCount/c.months*100);
    h+='<div class="card" style="padding:14px"><div style="display:flex;align-items:center;gap:10px"><div style="flex:1;min-width:0"><b style="font-size:16px">'+esc(g.n||'جمعية')+'</b><div style="font-size:12px;color:var(--mut);margin-top:3px">'+nf(c.inst)+' ج.م × '+c.months+' شهر · بدأت '+ymLabel(c.start)+'</div></div>'
     +'<button onclick="gamMenu(\''+g.id+'\')" style="background:var(--bg);border:1px solid var(--bd);border-radius:12px;padding:7px 11px;font:inherit;font-size:13px;color:var(--tx)">تعديل</button></div>'
     +'<div style="display:flex;justify-content:space-between;font-size:12px;color:var(--mut);margin-top:12px"><span>دفعت '+nf(c.paidCount)+' من '+nf(c.months)+'</span><span>'+pct+'%</span></div>'
     +'<div style="height:9px;border-radius:6px;background:var(--bd);margin:6px 0 0;overflow:hidden"><div style="height:100%;width:'+Math.min(100,pct)+'%;background:linear-gradient(90deg,#7c3aed,#2563eb);border-radius:6px;margin-inline-start:auto"></div></div>'
     +'<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;font-size:12px">'
       +'<span style="background:var(--bg);border:1px solid var(--bd);border-radius:12px;padding:6px 10px">فاضل '+nf(c.remaining)+' قسط</span>'
       +'<span style="background:var(--bg);border:1px solid var(--bd);border-radius:12px;padding:6px 10px">قبضك: '+ymLabel(c.payoutMonth)+'</span>'
       +'<span style="background:var(--bg);border:1px solid var(--bd);border-radius:12px;padding:6px 10px">'+(c.collected?'قبضت خلاص':'لسه هتقبض')+'</span>'
     +'</div>'
     +'<div style="font-size:12px;color:var(--mut);margin-top:10px">مبلغ القبض المتوقع: <b style="color:var(--tx)">'+nf(c.payoutAmt)+' ج.م</b></div>';
    /* timeline */
    h+='<div style="display:flex;gap:4px;margin-top:10px;direction:rtl;flex-wrap:wrap">';
    for(let i=0;i<c.months;i++){const m=addM(c.start,i),isPaid=c.pays.indexOf(m)>=0,isDue=c.unpaidDue.indexOf(m)>=0,isPayout=(i===c.payoutIdx-1);
      h+='<div title="'+ymLabel(m)+'" onclick="gamToggle(\''+g.id+'\',\''+m+'\')" style="width:24px;height:24px;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:10px;cursor:pointer;background:'+(isPaid?'#059669':isDue?'#f59e0b':'var(--bd)')+';color:'+(isPaid||isDue?'#fff':'var(--mut)')+'">'+(isPayout?'★':(i+1).toLocaleString('ar-EG'))+'</div>'}
    h+='</div>';
    if(c.nextDate&&c.unpaidDue.length)h+='<button class="btn s" style="margin:12px 0 0;background:linear-gradient(135deg,#7c3aed,#2563eb);color:#fff" onclick="gamToggle(\''+g.id+'\',\''+c.nextDue+'\')">علّم قسط '+ymLabel(c.nextDue)+' مدفوع</button>';
    h+='</div>'});
  h+='<button onclick="gamAdd()" aria-label="إضافة" style="position:fixed;left:18px;bottom:84px;z-index:7;width:58px;height:58px;border-radius:50%;border:0;background:linear-gradient(135deg,#7c3aed,#2563eb);color:#fff;font-size:32px;box-shadow:0 8px 20px rgba(124,58,237,.4)">+</button>';
  h+='<div style="font-size:12px;color:var(--mut);padding:8px 6px 24px;line-height:1.7">اضغط على أي شهر في الشريط تعلمه مدفوع أو ترجعه. الجمعيات مش بتتسجل في مصاريفك تلقائيًا، بتظهر هنا وفي المصاريف كتنبيه بس.</div>';
  $('app').innerHTML=h;
};

let gEdit=null;
function gForm(g){g=g||{};
  const months=+g.months||10,start=g.start||curYM();
  const opts=[];for(let i=1;i<=Math.max(months,12);i++)opts.push('<option value="'+i+'" '+(i===(+g.payoutIdx||1)?'selected':'')+'>'+i+' — '+ymLabel(addM(start,i-1))+'</option>');
  return '<h3 style="margin:0 0 12px">'+(g.id?'تعديل الجمعية':'جمعية جديدة')+'</h3>'
  +'<input id="gn" maxlength="40" placeholder="اسم الجمعية (مثال: جمعية الشغل)" value="'+esc(g.n||'')+'" style="'+GINP+'">'
  +'<input id="gi" type="number" inputmode="decimal" placeholder="القسط الشهري" value="'+(g.inst||'')+'" style="'+GINP+'">'
  +'<input id="gm" type="number" inputmode="numeric" min="1" max="60" placeholder="عدد الشهور" value="'+months+'" style="'+GINP+'" onchange="gamFormRefresh()">'
  +'<label style="font-size:12px;color:var(--mut);display:block;margin:2px 4px 4px">شهر البداية</label>'
  +'<input id="gs" type="month" value="'+start+'" style="'+GINP+'" onchange="gamFormRefresh()">'
  +'<label style="font-size:12px;color:var(--mut);display:block;margin:2px 4px 4px">شهر القبض (دورك)</label>'
  +'<select id="gp" style="'+GINP+'">'+opts.join('')+'</select>'
  +'<input id="ga" type="number" inputmode="decimal" placeholder="مبلغ القبض (اختياري، افتراضي القسط × الشهور)" value="'+(g.payoutAmt||'')+'" style="'+GINP+'">'
  +'<input id="gd" type="number" inputmode="numeric" min="1" max="28" placeholder="يوم الاستحقاق في الشهر (1-28)" value="'+(g.dom||1)+'" style="'+GINP+'">'
  +'<button class="btn" onclick="gamSave()">حفظ</button>'
  +(g.id?'<button class="btn" style="background:var(--bg);color:#dc2626;box-shadow:none" onclick="gamDel()">حذف الجمعية</button>':'');
}
window.gamAdd=function(){gEdit=null;gSheet(gForm(null))};
window.gamMenu=function(id){const g=G().find(x=>x.id===id);if(!g)return;gEdit=id;gSheet(gForm(g))};
window.gamFormRefresh=function(){const o=document.getElementById('gsh');if(!o)return;const n=($('gn')||{}).value||'',i=($('gi')||{}).value||'',m=($('gm')||{}).value||10,s=($('gs')||{}).value||curYM(),a=($('ga')||{}).value||'',d=($('gd')||{}).value||1;
  o.firstChild.innerHTML=gForm({id:gEdit||undefined,n:n,inst:i,months:m,start:s,payoutAmt:a,dom:d,payoutIdx:1})};
window.gamSave=function(){
  const n=($('gn').value||'').trim(),inst=+$('gi').value,months=Math.min(60,Math.max(1,+$('gm').value||0));
  if(!n){toast('اكتب اسم الجمعية');return}
  if(!(inst>0)){toast('اكتب القسط الشهري');return}
  const start=$('gs').value||curYM(),payoutIdx=Math.min(months,Math.max(1,+$('gp').value||1));
  const payoutAmt=+$('ga').value||0,dom=Math.min(28,Math.max(1,+$('gd').value||1));
  const list=G();
  if(gEdit){const i=list.findIndex(x=>x.id===gEdit);if(i>=0)list[i]=Object.assign({},list[i],{n:n,inst:inst,months:months,start:start,payoutIdx:payoutIdx,payoutAmt:payoutAmt,dom:dom})}
  else list.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,5),n:n,inst:inst,months:months,start:start,payoutIdx:payoutIdx,payoutAmt:payoutAmt,dom:dom,pays:[],o:Date.now()});
  GS(list);gClose();hap(10);toast('اتحفظت');viewGam();
};
window.gamDel=function(){if(!confirm('تحذف الجمعية دي؟'))return;GS(G().map(x=>x.id===gEdit?Object.assign({},x,{del:1}):x));gClose();toast('اتحذفت');viewGam()};
window.gamToggle=function(id,m){const list=G(),i=list.findIndex(x=>x.id===id);if(i<0)return;const g=Object.assign({},list[i]),pays=(g.pays||[]).slice(),k=pays.indexOf(m);
  if(k>=0)pays.splice(k,1);else pays.push(m);g.pays=pays;list[i]=g;GS(list);hap(10);viewGam()};
})();
