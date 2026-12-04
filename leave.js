/* Leave / vacation balance for work. Key "w_leave" = {open, rate, from, items:[{id,t:'taken'|'earned'|'holiday',d,days,note,credit}]}
   balance = opening + earned + monthly accrual (rate × months since "from") + credited official holidays − taken
   Rules are intentionally loose: he will refine them later. */
(function(){
const ldnf=n=>Number(n||0).toLocaleString('ar-EG',{maximumFractionDigits:1});
const lToday=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const lShort=d=>{try{return new Date(d+'T12:00:00').toLocaleDateString('ar-EG',{day:'numeric',month:'short',year:'numeric'})}catch(e){return d||''}};
const L=()=>{try{const o=JSON.parse(kvGet('w_leave')||'null');if(o&&typeof o==='object'){o.items=Array.isArray(o.items)?o.items:[];return o}}catch(e){}return{open:0,rate:0,from:'',items:[]}};
const LS=o=>kvSet('w_leave',JSON.stringify(o));
const sumT=(a,t)=>a.filter(x=>x.t===t).reduce((s,x)=>s+(+x.days||0),0);
function monthsBetween(from,to){try{const a=new Date(from+'T12:00:00'),b=new Date(to+'T12:00:00');let m=(b.getFullYear()-a.getFullYear())*12+(b.getMonth()-a.getMonth());if(b.getDate()<a.getDate())m--;return Math.max(0,m)}catch(e){return 0}}
function calc(){
  const o=L(),items=o.items.filter(x=>!x.del);
  const taken=sumT(items,'taken'),earned=sumT(items,'earned');
  const hol=items.filter(x=>x.t==='holiday'&&x.credit!==0).reduce((s,x)=>s+(+x.days||0),0);
  const acc=(+o.rate>0&&o.from)?Math.round(monthsBetween(o.from,lToday())*(+o.rate)*10)/10:0;
  const open=+o.open||0,bal=Math.round((open+earned+acc+hol-taken)*10)/10;
  return{bal:bal,taken:taken,earned:earned,acc:acc,hol:hol,open:open,items:items,rate:+o.rate||0,from:o.from||''}
}
window.leaveCalc=calc;
const LINP='width:100%;box-sizing:border-box;padding:13px;border-radius:14px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit;margin-bottom:10px';
function lSheet(inner){const o=document.createElement('div');o.id='lsh';o.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:60;display:flex;align-items:flex-end';o.onclick=e=>{if(e.target===o)o.remove()};o.innerHTML='<div style="background:var(--card);color:var(--tx);width:100%;border-radius:24px 24px 0 0;padding:18px 18px max(18px,env(safe-area-inset-bottom));max-height:90vh;overflow:auto">'+inner+'</div>';document.body.appendChild(o);return o}
const lClose=()=>{const o=document.getElementById('lsh');if(o)o.remove()};

window.viewLeave=function(){
  $('ttl').textContent='إجازاتي';
  const c=calc();
  let h='<button class="back" onclick="go(\'hub/work\')">'+BACK+'رجوع</button>';
  h+='<div class="card" style="background:linear-gradient(135deg,#0f766e,#14b8a6);color:#fff;border:0;padding:18px">'
   +'<div style="font-size:12px;opacity:.9">رصيد الإجازات</div>'
   +'<b style="font-size:40px;display:block;line-height:1.15;margin:4px 0 2px">'+ldnf(c.bal)+'<span style="font-size:15px;font-weight:400;opacity:.9"> يوم</span></b>'
   +'<div style="font-size:12px;opacity:.92;line-height:1.7;margin-top:6px">'
   +(c.open?'افتتاحي '+ldnf(c.open)+' · ':'')
   +(c.earned?'مضاف '+ldnf(c.earned)+' · ':'')
   +(c.acc?'استحقاق الشهور '+ldnf(c.acc)+' · ':'')
   +(c.hol?'عطلات '+ldnf(c.hol)+' · ':'')
   +'اتاخد '+ldnf(c.taken)+'</div></div>';
  h+='<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0">'
   +'<button class="btn s" style="margin:0;background:linear-gradient(135deg,#dc2626,#f97316);color:#fff" onclick="leaveAdd(\'taken\')">+ إجازة اتاخدت</button>'
   +'<button class="btn s" style="margin:0;background:linear-gradient(135deg,#059669,#14b8a6);color:#fff" onclick="leaveAdd(\'earned\')">+ رصيد مضاف</button>'
   +'<button class="btn s" style="margin:0;background:linear-gradient(135deg,#7c3aed,#2563eb);color:#fff" onclick="leaveAdd(\'holiday\')">+ عطلة رسمية</button>'
   +'<button class="btn s" style="margin:0;background:var(--card);color:var(--tx);border:1px solid var(--bd);box-shadow:none" onclick="leaveRules()">قواعد الحساب</button></div>';
  h+='<div style="font-size:12px;color:var(--mut);margin:2px 4px 10px;line-height:1.7">أي عطلة رسمية في فترة الرصيد وانت مش واخدها كإجازة، بتتضاف لرصيدك. القواعد لسه بسيطة، وأي تفاصيل تحبها قولها وأنا أظبطها.</div>';
  const items=c.items.slice().sort((a,b)=>a.d<b.d?1:-1);
  if(!items.length)h+='<div class="card" style="text-align:center;color:var(--mut);line-height:1.8">مفيش حركات لسه.<br>ابدأ بضبط «قواعد الحساب» (الرصيد الافتتاحي وعدد الأيام كل شهر).</div>';
  else h+='<div style="display:flex;align-items:center;gap:8px;margin:14px 2px 6px"><b style="font-size:13px;color:var(--mut)">السجل</b><span style="flex:1;height:1px;background:var(--bd)"></span></div>'
   +items.map(x=>{const meta=x.t==='taken'?['#dc2626','🏖️','إجازة']:x.t==='earned'?['#059669','➕','رصيد']:['#7c3aed','🎉','عطلة'];
     const sign=x.t==='taken'?'−':'+';
     return '<div class="card" style="padding:11px 12px;margin:8px 0;display:flex;align-items:center;gap:10px"><span style="font-size:20px">'+meta[1]+'</span><div style="flex:1;min-width:0"><b style="font-size:14px">'+esc(x.note||meta[2])+'</b><div style="font-size:12px;color:var(--mut);margin-top:2px">'+lShort(x.d)+' · '+meta[2]+(x.t==='holiday'&&x.credit===0?' · اتاخدت كإجازة':'')+'</div></div><b style="color:'+meta[0]+'">'+sign+ldnf(x.days)+'</b><button onclick="leaveDel(\''+x.id+'\')" style="background:var(--bg);border:1px solid var(--bd);border-radius:12px;padding:6px 10px;font:inherit;font-size:12px;color:#dc2626">حذف</button></div>'}).join('');
  h+='<div style="font-size:12px;color:var(--mut);padding:10px 6px 24px">الحساب ده تقديري ومساعد ليك، مش بديل عن سجلات الشغل الرسمية.</div>';
  $('app').innerHTML=h;
};

let lType='taken';
window.leaveAdd=function(t){lType=t;
  const title=t==='taken'?'إجازة اتاخدت':t==='earned'?'رصيد مضاف':'عطلة رسمية';
  lSheet('<h3 style="margin:0 0 12px">'+title+'</h3>'
   +(t==='holiday'?'<input id="lno" maxlength="40" placeholder="اسم العطلة (مثال: عيد الفطر)" style="'+LINP+'">':'')
   +'<label style="font-size:12px;color:var(--mut);display:block;margin:2px 4px 4px">التاريخ</label>'
   +'<input id="lda" type="date" value="'+lToday()+'" style="'+LINP+'">'
   +'<label style="font-size:12px;color:var(--mut);display:block;margin:2px 4px 4px">عدد الأيام (نص يوم = 0.5)</label>'
   +'<input id="ldd" type="number" inputmode="decimal" step="0.5" min="0.5" value="'+(t==='holiday'?'1':'1')+'" style="'+LINP+'">'
   +(t==='holiday'?'<label style="display:flex;align-items:center;gap:10px;background:var(--bg);border:1px solid var(--bd);border-radius:14px;padding:12px;margin-bottom:12px"><input id="lcr" type="checkbox" style="width:20px;height:20px;flex:none"><span style="font-size:13px">أخدتها كإجازة (متتحسبش زيادة)</span></label>':'')
   +'<input id="ldn" maxlength="80" placeholder="ملاحظة (اختياري)" style="'+LINP+'">'
   +'<button class="btn" onclick="leaveSave()">حفظ</button>');
};
window.leaveSave=function(){
  const d=$('lda').value||lToday(),days=+$('ldd').value||0;
  if(!(days>0)){toast('اكتب عدد أيام صحيح');return}
  const o=L();
  const it={id:Date.now().toString(36)+Math.random().toString(36).slice(2,5),t:lType,d:d,days:days,note:($('ldn').value||'').trim()};
  if(lType==='holiday'){it.note=it.note||($('lno')&&$('lno').value||'').trim()||'عطلة رسمية';it.credit=($('lcr')&&$('lcr').checked)?0:1}
  o.items.push(it);LS(o);lClose();hap(10);toast('اتحفظ');viewLeave();
};
window.leaveDel=function(id){const o=L();o.items=o.items.map(x=>x.id===id?Object.assign({},x,{del:1}):x);LS(o);viewLeave();toast('اتحذف')};
window.leaveRules=function(){const o=L();
  lSheet('<h3 style="margin:0 0 4px">قواعد الحساب</h3><p style="margin:0 0 12px;color:var(--mut);font-size:13px">ظبطها زي ما نظام شغلك بيقول.</p>'
   +'<label style="font-size:12px;color:var(--mut);display:block;margin:2px 4px 4px">الرصيد الافتتاحي (أيام)</label>'
   +'<input id="lro" type="number" inputmode="decimal" step="0.5" value="'+(+o.open||0)+'" style="'+LINP+'">'
   +'<label style="font-size:12px;color:var(--mut);display:block;margin:2px 4px 4px">استحقاق شهري (أيام كل شهر، 0 = بدون)</label>'
   +'<input id="lrr" type="number" inputmode="decimal" step="0.5" value="'+(+o.rate||0)+'" style="'+LINP+'">'
   +'<label style="font-size:12px;color:var(--mut);display:block;margin:2px 4px 4px">من تاريخ (بداية حساب الاستحقاق)</label>'
   +'<input id="lrf" type="date" value="'+(o.from||'')+'" style="'+LINP+'">'
   +'<button class="btn" onclick="leaveRulesSave()">حفظ القواعد</button>');
};
window.leaveRulesSave=function(){const o=L();o.open=+$('lro').value||0;o.rate=+$('lrr').value||0;o.from=$('lrf').value||'';LS(o);lClose();toast('اتحفظت القواعد');viewLeave()};
})();
