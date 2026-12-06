/* Debts: money I owe people, and money people owe me. Synced key "x_debts" (separate from monthly totals).
   Debt: {id,t:'owe'|'due',n:'person',a:amount,d:'YYYY-MM-DD',due:'YYYY-MM-DD'?,n2:note,o:created,set:1(settled),del:1(deleted),
          pays:[{id,a,d,note,count:1,xid:'monthly entry id',xm:'YYYY-MM'}]}
   Nothing here is counted as income or spending unless he ticks the box on a repayment. */
(function(){
const dnf=n=>Number(n||0).toLocaleString('ar-EG',{maximumFractionDigits:2});
const dToday=()=>{const x=new Date();return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
const dOK=d=>/^\d{4}-\d{2}-\d{2}$/.test(String(d||''));
const dDays=d=>{if(!dOK(d))return NaN;const a=new Date(d+'T12:00:00'),b=new Date();b.setHours(12,0,0,0);return Math.round((a-b)/864e5)};
const dLong=d=>{if(!dOK(d))return '—';try{return new Date(d+'T12:00:00').toLocaleDateString('ar-EG',{day:'numeric',month:'long',year:'numeric'})}catch(e){return d}};
const dShort=d=>{if(!dOK(d))return '—';try{return new Date(d+'T12:00:00').toLocaleDateString('ar-EG',{day:'numeric',month:'short'})}catch(e){return d}};
const dbAll=()=>{try{const a=JSON.parse(kvGet('x_debts')||'[]');return Array.isArray(a)?a:[]}catch(e){return[]}};
const dbSave=a=>kvSet('x_debts',JSON.stringify(a));
const dbPaid=d=>(d.pays||[]).reduce((s,p)=>s+(+p.a||0),0);
const dbLeft=d=>Math.max(0,Math.round(((+d.a||0)-dbPaid(d))*100)/100);
const dbDone=d=>!!d.set||dbLeft(d)<=0;
const dbId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,5);
/* monthly entries live in the expenses module's keys: x_YYYY-MM = array */
function xLoad(m){try{const a=JSON.parse(kvGet('x_'+m)||'[]');return Array.isArray(a)?a:[]}catch(e){return[]}}
function xStore(m,a){kvSet('x_'+m,JSON.stringify(a))}
const DINP='width:100%;box-sizing:border-box;padding:13px;border-radius:14px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit;margin-bottom:10px';
function dSheet(inner){const o=document.createElement('div');o.id='dsh';o.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:60;display:flex;align-items:flex-end';o.onclick=e=>{if(e.target===o)o.remove()};o.innerHTML='<div style="background:var(--card);color:var(--tx);width:100%;border-radius:24px 24px 0 0;padding:18px 18px max(18px,env(safe-area-inset-bottom));max-height:90vh;overflow:auto">'+inner+'</div>';document.body.appendChild(o);return o}
function dClose(){const o=document.getElementById('dsh');if(o)o.remove()}

/* ---------- summary helper used by the Expenses screen ---------- */
window.dbSummary=function(){
  const all=dbAll().filter(d=>!d.del);
  let owe=0,due=0,openOwe=0,openDue=0;
  let late=0,soon=0,lateName='';
  all.forEach(d=>{const done=dbDone(d),l=done?0:dbLeft(d);if(d.t==='owe'){owe+=l;if(!done)openOwe++}else{due+=l;if(!done)openDue++}
    if(!done&&d.due){const dl=dDays(d.due);if(!isFinite(dl)){}else if(dl<0){late++;if(!lateName)lateName=d.n||''}else if(dl<=7)soon++}});
  /* net per person: if the same person owes me and I owe them, one balance remains */
  const pm={};all.forEach(d=>{const k=(String(d.n||'').trim().toLowerCase())||'—';const l=dbDone(d)?0:dbLeft(d);pm[k]=pm[k]||0;pm[k]+=(d.t==='owe'?-l:l)});
  let nOwe=0,nDue=0,cOwe=0,cDue=0;Object.keys(pm).forEach(k=>{if(pm[k]<0){nOwe-=pm[k];cOwe++}else if(pm[k]>0){nDue+=pm[k];cDue++}});
  return{t:all.length,owe:Math.round(nOwe*100)/100,due:Math.round(nDue*100)/100,gOwe:owe,gDue:due,openOwe:cOwe,openDue:cDue,late:late,soon:soon,lateName:lateName};
};

/* ---------- per-person netting ---------- */
function dbPeople(){const all=dbAll().filter(d=>!d.del),m={};
  all.forEach(d=>{const key=(String(d.n||'').trim().toLowerCase())||'—';if(!m[key])m[key]={k:key,n:String(d.n||'بدون اسم').trim()||'بدون اسم',owe:0,due:0,open:0,ids:[]};
    const l=dbDone(d)?0:dbLeft(d);if(d.t==='owe')m[key].owe+=l;else m[key].due+=l;if(!dbDone(d))m[key].open++;m[key].ids.push(d.id)});
  return Object.keys(m).map(k=>{const p=m[k];p.net=Math.round((p.due-p.owe)*100)/100;return p})}
window.dbPerson=function(key){const all=dbAll().filter(d=>!d.del&&((String(d.n||'').trim().toLowerCase())||'—')===key);
  const p=dbPeople().find(x=>x.k===key);if(!p)return;
  const line=(l,c)=>'<div style="font-size:13px;color:'+c+';margin-top:2px">'+l+'</div>';
  let h='<h3 style="margin:0 0 2px">'+esc(p.n)+'</h3>';
  h+=p.net>0?line('ليه عندك '+dnf(p.net)+' ج.م','#059669'):p.net<0?line('عليك له '+dnf(-p.net)+' ج.م','#dc2626'):line('الحساب متعادل','var(--mut)');
  h+='<div style="height:8px"></div>';
  h+=all.map(d=>{const done=dbDone(d),l=dbLeft(d);return '<div onclick="dbCloseAnd(\''+d.id+'\')" style="display:flex;align-items:center;gap:10px;padding:11px 0;border-bottom:1px solid var(--bd);cursor:pointer"><div style="flex:1;min-width:0"><b style="font-size:14px">'+(d.t==='owe'?'عليك له':'ليه عندك')+' · '+dnf(d.a)+' ج.م</b><div style="font-size:12px;color:var(--mut);margin-top:2px">من '+dShort(d.d)+(d.due?' · مستحق '+dShort(d.due):'')+(done?' · اتقفل':(l!==+d.a?' · فاضل '+dnf(l):''))+'</div></div><span style="color:var(--mut)">\u2039</span></div>'}).join('');
  h+='<button class="btn" style="margin-top:14px" onclick="dbCloseAnd()">تمام</button>';
  dSheet(h)};
window.dbCloseAnd=function(id){dClose();if(id)go('debts/'+id);else viewDebts()};
/* ---------- list screen ---------- */
window.viewDebts=function(){
  $('ttl').textContent='ديون';
  const all=dbAll().filter(d=>!d.del);
  const s=window.dbSummary();
  let h='<button class="back" onclick="go(\'expenses\')">'+BACK+'رجوع</button>';
  h+='<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:8px 0 12px">'
   +'<div class="card" style="margin:0;background:linear-gradient(135deg,#dc2626,#f97316);color:#fff;border:0;padding:14px">'
   +'<div style="font-size:12px;opacity:.92">دين عليا</div><b style="font-size:22px;display:block;margin-top:4px;line-height:1.3">'+dnf(s.owe)+'<span style="font-size:12px;font-weight:400;opacity:.9"> ج.م</span></b>'
   +'<div style="font-size:11px;opacity:.9;margin-top:2px">'+(s.openOwe?dnf(s.openOwe)+' لسه بتسدد':'مفيش حاجة عليك')+'</div></div>'
   +'<div class="card" style="margin:0;background:linear-gradient(135deg,#059669,#0891b2);color:#fff;border:0;padding:14px">'
   +'<div style="font-size:12px;opacity:.92">دين ليا</div><b style="font-size:22px;display:block;margin-top:4px;line-height:1.3">'+dnf(s.due)+'<span style="font-size:12px;font-weight:400;opacity:.9"> ج.م</span></b>'
   +'<div style="font-size:11px;opacity:.9;margin-top:2px">'+(s.openDue?dnf(s.openDue)+' مستني تحصيل':'مفيش حد مديونلك')+'</div></div></div>';
  h+='<div style="font-size:12px;color:var(--mut);margin:0 4px 12px;line-height:1.7">الديون لوحدها هنا، مش بتتحسب في مصاريف الشهر ولا في الدخل. لو نفس الشخص ليه وعليه، بنحسبها بالصافي في سطر واحد. وقت السداد تقدر تختار إنه يتسجل في مصاريف الشهر.</div>';
  const row=d=>{const l=dbLeft(d),done=dbDone(d),paid=dbPaid(d),pct=Math.min(100,Math.round(paid/(+d.a||1)*100));
    const dl=d.due?dDays(d.due):null;
    const dueTxt=(d.due&&isFinite(dl))?(dl<0?'متأخر '+Math.abs(dl)+' يوم':dl===0?'مستحق النهاردة':'فاضل '+dl+' يوم'):'';
    return '<div class="card" onclick="go(\'debts/'+d.id+'\')" style="padding:12px;margin:8px 0;cursor:pointer;'+(done?'opacity:.7':'')+'">'
     +'<div style="display:flex;align-items:center;gap:10px"><div style="width:38px;height:38px;flex:none;border-radius:12px;background:'+(d.t==='owe'?'#fee2e2':'#dcfce7')+';color:'+(d.t==='owe'?'#b91c1c':'#047857')+';display:flex;align-items:center;justify-content:center;font-weight:700;font-size:16px">'+esc((d.n||'؟').trim().slice(0,1))+'</div>'
     +'<div style="flex:1;min-width:0"><b style="font-size:15px">'+esc(d.n||'بدون اسم')+'</b>'
     +'<div style="font-size:12px;color:var(--mut);margin-top:2px">'+(done?'تم السداد':(paid?'اتسدد '+dnf(paid)+' من '+dnf(d.a):'من '+dShort(d.d)))+(dueTxt&&!done?' · <span style="color:'+(dl<0?'#dc2626':dl<=3?'#b45309':'var(--mut)')+'">'+dueTxt+'</span>':'')+'</div></div>'
     +'<b style="font-size:17px;font-weight:800;color:'+(done?'var(--mut)':d.t==='owe'?'#dc2626':'#059669')+'">'+dnf(done?d.a:l)+'</b></div>'
     +(paid&&!done?'<div style="height:6px;border-radius:4px;background:var(--bd);margin:9px 0 0;overflow:hidden"><div style="height:100%;width:'+pct+'%;background:'+(d.t==='owe'?'#f97316':'#059669')+';border-radius:4px;margin-inline-start:auto"></div></div>':'')+'</div>'};
  const secT=(t,c)=>'<div style="display:flex;align-items:center;gap:8px;margin:16px 2px 6px"><b style="font-size:13px;color:'+c+'">'+t+'</b><span style="flex:1;height:1px;background:var(--bd)"></span></div>';
  if(!all.length)h+='<div class="card" style="text-align:center;color:var(--mut);line-height:1.8">مفيش ديون مسجلة.<br>لو استلفت من حد اضغط + واختار «دين عليا».</div>';
  const ppl=dbPeople().filter(p=>p.net!==0).sort((a,b)=>Math.abs(b.net)-Math.abs(a.net));
  const even=dbPeople().filter(p=>p.net===0&&p.ids.length);
  if(ppl.length){h+=secT('الحساب مع كل شخص','var(--tx)');
    h+=ppl.map(p=>{const pos=p.net>0;return '<div class="card" onclick="dbPerson(\''+p.k+'\')" style="padding:12px;margin:8px 0;cursor:pointer"><div style="display:flex;align-items:center;gap:10px"><div style="width:38px;height:38px;flex:none;border-radius:12px;background:'+(pos?'#dcfce7':'#fee2e2')+';color:'+(pos?'#047857':'#b91c1c')+';display:flex;align-items:center;justify-content:center;font-weight:700;font-size:16px">'+esc(p.n.slice(0,1))+'</div><div style="flex:1;min-width:0"><b style="font-size:15px">'+esc(p.n)+'</b><div style="font-size:12px;color:'+(pos?'#059669':'#dc2626')+';margin-top:2px">'+(pos?'ليه عندك ':'عليك له ')+dnf(Math.abs(p.net))+' ج.م</div></div><span style="color:var(--mut);font-size:12px">'+p.ids.length+' حركة</span></div></div>'}).join('')}
  if(even.length)h+=secT('متعادلين','var(--mut)')+even.map(p=>'<div class="card" onclick="dbPerson(\''+p.k+'\')" style="padding:12px;margin:8px 0;cursor:pointer;display:flex;align-items:center;gap:10px"><div style="flex:1"><b style="font-size:15px">'+esc(p.n)+'</b><div style="font-size:12px;color:var(--mut);margin-top:2px">الحساب متعادل · '+p.ids.length+' حركة</div></div><span style="color:var(--mut)">\u2039</span></div>').join('');
  const open=all.filter(d=>!dbDone(d));
  if(open.length){h+=secT('كل الحركات المفتوحة','var(--mut)')+open.sort((a,b)=>(a.due||'9')<(b.due||'9')?-1:1).map(row).join('')}
  const closed=all.filter(d=>dbDone(d));
  if(closed.length)h+=secT('اتقفلوا','var(--mut)')+closed.slice(0,20).map(row).join('');
  h+='<button onclick="dbAdd()" aria-label="إضافة" style="position:fixed;left:18px;bottom:84px;z-index:7;width:58px;height:58px;border-radius:50%;border:0;background:linear-gradient(135deg,#b45309,#dc2626);color:#fff;font-size:32px;box-shadow:0 8px 20px rgba(180,83,9,.4)">+</button>';
  h+='<div style="font-size:12px;color:var(--mut);padding:0 6px 20px">كل حاجة بتتزامن مع حسابك ومحفوظة على الجهاز كمان.</div>';
  $('app').innerHTML=h;
};

/* ---------- add / edit form ---------- */
let dEdit=null,dType='owe';
function dForm(d){d=d||{};
  return '<h3 style="margin:0 0 12px">'+(d.id?'تعديل الدين':'دين جديد')+'</h3>'
  +'<div style="display:flex;gap:8px;margin-bottom:12px">'
  +'<button onclick="dbType(\'owe\')" style="flex:1;padding:12px;border-radius:14px;font:inherit;font-size:14px;border:2px solid '+(dType==='owe'?'#dc2626':'var(--bd)')+';background:'+(dType==='owe'?'#fef2f2':'var(--bg)')+';color:'+(dType==='owe'?'#b91c1c':'var(--tx)')+'">دين عليا</button>'
  +'<button onclick="dbType(\'due\')" style="flex:1;padding:12px;border-radius:14px;font:inherit;font-size:14px;border:2px solid '+(dType==='due'?'#059669':'var(--bd)')+';background:'+(dType==='due'?'#f0fdf4':'var(--bg)')+';color:'+(dType==='due'?'#047857':'var(--tx)')+'">دين ليا</button></div>'
  +'<input id="dn" maxlength="40" placeholder="اسم الشخص" value="'+esc(d.n||'')+'" style="'+DINP+'">'
  +'<input id="da" type="number" inputmode="decimal" placeholder="المبلغ" value="'+(d.a||'')+'" style="'+DINP+';font-size:22px;text-align:center">'
  +'<label style="font-size:12px;color:var(--mut);display:block;margin:2px 4px 4px">تاريخ الدين</label>'
  +'<input id="dd" type="date" value="'+(d.d||dToday())+'" style="'+DINP+'">'
  +'<label style="font-size:12px;color:var(--mut);display:block;margin:2px 4px 4px">ميعاد السداد (اختياري)</label>'
  +'<input id="ddu" type="date" value="'+(d.due||'')+'" style="'+DINP+'">'
  +'<input id="dno" maxlength="120" placeholder="ملاحظة (اختياري)" value="'+esc(d.n2||'')+'" style="'+DINP+'">'
  +'<button class="btn" onclick="dbSaveForm()">حفظ</button>'
  +(d.id?'<button class="btn" style="background:var(--bg);color:#dc2626;box-shadow:none" onclick="dbDel()">حذف الدين</button>':'');
}
window.dbType=t=>{dType=t;const o=document.getElementById('dsh');if(o){o.firstChild.innerHTML=dForm(dEdit?dbAll().find(x=>x.id===dEdit):null)}};
window.dbAdd=function(){dEdit=null;dType='owe';dSheet(dForm(null))};
window.dbEdit=function(id){const d=dbAll().find(x=>x.id===id);if(!d)return;dEdit=id;dType=d.t||'owe';dSheet(dForm(d))};
window.dbSaveForm=function(){
  const n=($('dn').value||'').trim(),a=+$('da').value;
  if(!n){toast('اكتب اسم الشخص');return}
  if(!(a>0)){toast('اكتب مبلغ صحيح');return}
  const d=$('dd').value||dToday(),due=$('ddu').value||'',n2=($('dno').value||'').trim();
  const all=dbAll();
  if(dEdit){const i=all.findIndex(x=>x.id===dEdit);if(i>=0)all[i]=Object.assign({},all[i],{n:n,a:a,d:d,due:due,n2:n2,t:dType})}
  else all.push({id:dbId(),t:dType,n:n,a:a,d:d,due:due,n2:n2,o:Date.now(),pays:[]});
  const was=dEdit;dbSave(all);dClose();hap(10);toast('اتحفظ');
  const target=was?'debts/'+was:'debts';
  if(location.hash==='#/'+target){was?viewDebt(was):viewDebts()}else go(target);
};
window.dbDel=function(){if(!confirm('تحذف الدين ده؟ السدادات المسجلة في المصاريف هتفضل زي ما هي.'))return;dbSave(dbAll().map(x=>x.id===dEdit?Object.assign({},x,{del:1}):x));dClose();toast('اتحذف');if(location.hash==='#/debts')viewDebts();else go('debts')};

/* ---------- detail ---------- */
window.viewDebt=function(id){
  const d=dbAll().find(x=>x.id===id&&!x.del);if(!d){go('debts');return}
  $('ttl').textContent=esc(d.n||'دين');
  const paid=dbPaid(d),left=dbLeft(d),done=dbDone(d),pct=Math.min(100,Math.round(paid/(+d.a||1)*100));
  const dl=d.due?dDays(d.due):null;
  let h='<button class="back" onclick="go(\'debts\')">'+BACK+'رجوع</button>';
  h+='<div class="card" style="background:linear-gradient(135deg,'+(d.t==='owe'?'#dc2626,#f97316':'#059669,#0891b2')+');color:#fff;border:0;padding:16px">'
   +'<div style="font-size:12px;opacity:.92">'+(d.t==='owe'?'دين عليا لـ':'دين ليا عند')+' '+esc(d.n||'')+'</div>'
   +'<b style="font-size:30px;display:block;margin:6px 0 2px;line-height:1.2">'+dnf(done?0:left)+'<span style="font-size:13px;font-weight:400;opacity:.9"> ج.م '+(done?'— اتقفل':'فاضل')+'</span></b>'
   +'<div style="font-size:12px;opacity:.92">الأصل '+dnf(d.a)+' ج.م · اتسدد '+dnf(paid)+'</div>'
   +'<div style="height:9px;border-radius:6px;background:rgba(255,255,255,.25);margin:11px 0 0;overflow:hidden"><div style="height:100%;width:'+pct+'%;background:#fff;border-radius:6px;margin-inline-start:auto"></div></div>'
   +'<div style="display:flex;justify-content:space-between;font-size:12px;opacity:.92;margin-top:6px"><span>من '+dShort(d.d)+'</span>'+(d.due?'<span>'+dLong(d.due)+' · '+(done?'':!isFinite(dl)?'':dl<0?'متأخر '+Math.abs(dl)+' يوم':dl===0?'النهاردة':'فاضل '+dl+' يوم')+'</span>':'<span>مفيش ميعاد محدد</span>')+'</div></div>';
  if(d.n2)h+='<div class="card" style="font-size:13px;color:var(--mut)">'+esc(d.n2)+'</div>';
  if(!done)h+='<button class="btn" onclick="dbPay()">+ سداد'+(paid?'':'')+'</button>';
  h+='<button class="btn" style="background:var(--card);color:var(--tx);box-shadow:none;border:1px solid var(--bd)" onclick="dbEdit(\''+d.id+'\')">تعديل البيانات</button>';
  h+='<button class="btn" style="background:var(--card);color:'+(done?'#059669':'#b45309')+';box-shadow:none;border:1px solid var(--bd)" onclick="dbToggle(\''+d.id+'\')">'+(done?'رجّعه مفتوح':'اعتبرها اتقفلت خلاص')+'</button>';
  const pays=(d.pays||[]).slice().sort((a,b)=>a.d<b.d?1:-1);
  if(pays.length){h+='<div style="display:flex;align-items:center;gap:8px;margin:16px 2px 6px"><b style="font-size:13px;color:var(--mut)">السدادات</b><span style="flex:1;height:1px;background:var(--bd)"></span></div>';
    h+=pays.map(p=>'<div class="card" style="padding:10px 12px;margin:8px 0;display:flex;align-items:center;gap:10px"><div style="flex:1;min-width:0"><b style="font-size:14px">'+dnf(p.a)+' ج.م</b><div style="font-size:12px;color:var(--mut);margin-top:2px">'+dLong(p.d)+(p.note?' · '+esc(p.note):'')+(p.count?' · <span style="color:#0891b2">مسجل في مصاريف الشهر</span>':'')+'</div></div><button onclick="dbPayDel(\''+d.id+'\',\''+p.id+'\')" style="flex:none;background:var(--bg);border:1px solid var(--bd);border-radius:12px;padding:7px 11px;font:inherit;font-size:13px;color:#dc2626">حذف</button></div>').join('');}
  else h+='<div class="card" style="text-align:center;color:var(--mut);font-size:13px">مفيش سدادات لسه.</div>';
  h+='<div style="font-size:12px;color:var(--mut);padding:6px 6px 24px">السدادات مش بتتحسب في مصاريف الشهر غير لو فعّلت الخيار وقت إضافتها.</div>';
  $('app').innerHTML=h;
};
window.dbToggle=function(id){const all=dbAll().map(x=>{if(x.id!==id)return x;const done=!!x.set||dbLeft(x)<=0;return Object.assign({},x,{set:done?0:1})});dbSave(all);viewDebt(id);toast('اتحدث')};

/* ---------- repayment ---------- */
let dPayId=null;
window.dbPay=function(){dPayId=null;const d=dbAll().find(x=>x.id===currentDebtId());if(!d)return;
  dSheet('<h3 style="margin:0 0 4px">سداد</h3><p style="margin:0 0 12px;color:var(--mut);font-size:13px">فاضل '+dnf(dbLeft(d))+' ج.م من '+dnf(d.a)+'</p>'
  +'<input id="dpa" type="number" inputmode="decimal" placeholder="المبلغ" style="'+DINP+';font-size:22px;text-align:center">'
  +'<input id="dpd" type="date" value="'+dToday()+'" style="'+DINP+'">'
  +'<input id="dpn" maxlength="80" placeholder="ملاحظة (اختياري)" style="'+DINP+'">'
  +'<label style="display:flex;align-items:center;gap:10px;background:var(--bg);border:1px solid var(--bd);border-radius:14px;padding:12px;margin-bottom:12px;cursor:pointer"><input id="dpc" type="checkbox" style="width:20px;height:20px;flex:none"><span style="font-size:13px">'+(d.t==='owe'?'احسبها في مصاريف الشهر (مصروف)':'احسبها كدخل في الشهر')+'</span></label>'
  +'<button class="btn" onclick="dbPaySave()">حفظ السداد</button>');
  setTimeout(()=>{const a=document.getElementById('dpa');const left=dbLeft(d);if(a&&left>0)a.placeholder='المبلغ (فاضل '+dnf(left)+')'},50)};
function currentDebtId(){const p=(location.hash.replace(/^#\/?/,'')||'').split('/');return p[1]||''}
window.dbPaySave=function(){
  const id=currentDebtId(),all=dbAll(),i=all.findIndex(x=>x.id===id);if(i<0)return;
  const amt=+document.getElementById('dpa').value;
  if(!(amt>0)){toast('اكتب مبلغ صحيح');return}
  const d=Object.assign({},all[i]),pd=document.getElementById('dpd').value||dToday(),note=(document.getElementById('dpn').value||'').trim();
  const count=!!(document.getElementById('dpc')&&document.getElementById('dpc').checked);
  const pay={id:dbId(),a:amt,d:pd,note:note,count:count?1:0};
  if(count){
    const m=pd.slice(0,7),arr=xLoad(m),eid=dbId();
    arr.push({id:eid,a:amt,d:pd,n:(d.t==='owe'?'سداد دين لـ ':'استلمت من ')+(d.n||''),c:d.t==='owe'?'other':'other_in',t:d.t==='owe'?'out':'in',db:d.id});
    xStore(m,arr);pay.xid=eid;pay.xm=m;
  }
  d.pays=(d.pays||[]).concat([pay]);
  all[i]=d;dbSave(all);dClose();hap(12);
  toast(count?'اتسجل السداد في الشهر كمان':'اتسجل السداد');viewDebt(id);
};
window.dbPayDel=function(id,pid){
  if(!confirm('تحذف السداد ده؟'))return;
  const all=dbAll(),i=all.findIndex(x=>x.id===id);if(i<0)return;
  const d=Object.assign({},all[i]),p=(d.pays||[]).find(x=>x.id===pid);
  if(p&&p.xid){const arr=xLoad(p.xm||(p.d||'').slice(0,7)).map(e=>e.id===p.xid?Object.assign({},e,{x:1}):e);xStore(p.xm||(p.d||'').slice(0,7),arr)}
  d.pays=(d.pays||[]).filter(x=>x.id!==pid);
  all[i]=d;dbSave(all);toast('اتحذف');viewDebt(id);
};
})();
