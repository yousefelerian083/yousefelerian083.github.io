window.sd=window.sd||function(n){return String(n==null?0:n).replace(/[0-9]/g,function(d){return '٠١٢٣٤٥٦٧٨٩'[+d]})};
/* Study planner: courses, tasks, exams with countdown. Keys: s_c (courses), s_t (tasks). */
const sC=()=>{try{return JSON.parse(kvGet('s_c')||'[]')}catch(e){return[]}};
const sT=()=>{try{return JSON.parse(kvGet('s_t')||'[]')}catch(e){return[]}};
const sSaveC=a=>kvSet('s_c',JSON.stringify(a));
const sSaveT=a=>kvSet('s_t',JSON.stringify(a));
const sToday=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const sKey=d=>{const x=new Date(d+'T12:00:00');return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
const sDays=d=>{const a=new Date(sKey(d)+'T12:00:00'),b=new Date();b.setHours(12,0,0,0);return Math.round((a-b)/864e5)};
const TYPES={study:['مذاكرة','📘','#2563eb'],hw:['واجب','📝','#f59e0b'],exam:['امتحان','🎯','#dc2626'],proj:['مشروع','🛠️','#7c3aed']};
const COLORS=['#2563eb','#059669','#dc2626','#7c3aed','#f59e0b','#0891b2','#db2777','#65a30d'];
let sF='all';
function sCourseName(id){const c=sC().find(x=>x.id===id);return c?c.n:'عام'}
function sCourseColor(id){const c=sC().find(x=>x.id===id);return c?c.c:'#64748b'}
function sSheet(inner){const o=document.createElement('div');o.id='ssh';o.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:60;display:flex;align-items:flex-end';o.onclick=e=>{if(e.target===o)o.remove()};o.innerHTML='<div style="background:var(--card);color:var(--tx);width:100%;border-radius:24px 24px 0 0;padding:18px 18px max(18px,env(safe-area-inset-bottom));max-height:90vh;overflow:auto">'+inner+'</div>';document.body.appendChild(o);return o}
const sInp='width:100%;box-sizing:border-box;padding:13px;border-radius:14px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit;margin-bottom:10px';
let sEdit=null,sType='hw';
function sForm(t){const cs=sC();const cur=t||{};
 return '<h3 style="margin:0 0 12px">'+(t?'تعديل':'مهمة جديدة')+'</h3>'+
 '<div style="display:flex;gap:8px;margin-bottom:12px">'+Object.keys(TYPES).map(k=>'<button onclick="sSetType(\''+k+'\')" style="flex:1;padding:10px 4px;border-radius:14px;font:inherit;font-size:13px;border:2px solid '+(sType===k?TYPES[k][2]:'var(--bd)')+';background:var(--bg);color:var(--tx)">'+TYPES[k][1]+' '+TYPES[k][0]+'</button>').join('')+'</div>'+
 '<input id="st" maxlength="70" placeholder="اسم المهمة" value="'+esc(cur.t||'')+'" style="'+sInp+'">'+
 '<select id="sc" style="'+sInp+'">'+(cs.length?cs.map(c=>'<option value="'+c.id+'" '+(cur.cid===c.id?'selected':'')+'>'+esc(c.n)+'</option>').join(''):'<option value="">عام</option>')+'</select>'+
 '<input id="sd" type="date" value="'+(cur.d||sToday())+'" style="'+sInp+'">'+
 '<input id="sn" maxlength="140" placeholder="ملاحظات (اختياري)" value="'+esc(cur.n||'')+'" style="'+sInp+'">'+
 '<button class="btn" onclick="sSave()">حفظ</button>'+
 (t?'<button class="btn" style="background:var(--bg);color:#dc2626;box-shadow:none" onclick="sDel()">حذف</button>':'')+
 '<button class="btn s" onclick="sNewCourse()">+ مادة جديدة</button>'}
window.sSetType=t=>{sType=t;const o=$('ssh');if(o){const h=o.querySelector('div');h.innerHTML=sForm(sEdit?sT().find(x=>x.id===sEdit):null)}};
window.sNewCourse=function(){const n=prompt('اسم المادة:');if(!n)return;const a=sC();a.push({id:Math.random().toString(36).slice(2,8),n:n.trim(),c:COLORS[a.length%COLORS.length]});sSaveC(a);const o=$('ssh');if(o)o.remove();viewStudy()};
window.sAdd=function(){sEdit=null;sType='hw';sSheet(sForm(null))};
window.sOpen=function(id){const t=sT().find(x=>x.id===id);if(!t)return;sEdit=id;sType=t.ty||'hw';sSheet(sForm(t))};
window.sSave=function(){const t=($('st').value||'').trim();if(!t){toast('اكتب اسم المهمة');return}const d=$('sd').value||sToday(),c=$('sc')?$('sc').value:'',n=($('sn').value||'').trim();
 const a=sT();if(sEdit){const i=a.findIndex(x=>x.id===sEdit);if(i>=0)a[i]=Object.assign({},a[i],{t,d,cid:c,n,ty:sType})}else a.push({id:Math.random().toString(36).slice(2,9),t,d,cid:c,n,ty:sType,at:Date.now()});
 sSaveT(a);const o=$('ssh');if(o)o.remove();toast('اتحفظت');viewStudy()};
window.sDel=function(){if(!confirm('تحذف المهمة دي؟'))return;const a=sT().map(x=>x.id===sEdit?Object.assign({},x,{x:1,xat:Date.now()}):x);sSaveT(a);const o=$('ssh');if(o)o.remove();viewStudy()};
window.sPushAll=function(){const t=sToday(),a=sT().map(x=>(!x.x&&!x.done&&x.d<t)?Object.assign({},x,{d:t}):x);sSaveT(a);viewStudy();toast('اتنقلوا للنهاردة')};
window.sToggle=function(id){const a=sT().map(x=>x.id===id?Object.assign({},x,{done:!x.done}):x);sSaveT(a);viewStudy()};
window.sFocus=function(id){const t=sT().find(x=>x.id===id);if(!t)return;const o=$('ssh');if(o)o.remove();fStart(25,t.t);go('timer')};
window.viewStudy=function(){$('ttl').textContent='دراسة';const cs=sC(),all=sT().filter(x=>!x.x);
 const open=all.filter(x=>!x.done),exams=open.filter(x=>x.ty==='exam').sort((a,b)=>a.d<b.d?-1:1);
 const nextExam=exams[0];let h='<h2 style="margin:2px 2px 10px">دراسة</h2>';
 h+='<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:14px">';
 h+='<div class="card" style="margin:0;background:linear-gradient(135deg,#dc2626,#f59e0b);color:#fff;border:0"><div style="font-size:12px;opacity:.9">أقرب امتحان</div>'+(nextExam?'<b style="font-size:22px;display:block;margin-top:4px">'+sd(Math.max(0,sDays(nextExam.d)))+' يوم</b><div style="font-size:12px;opacity:.92">'+esc(nextExam.t)+' · '+esc(sCourseName(nextExam.cid))+'</div>':'<b style="font-size:16px;display:block;margin-top:6px">مفيش امتحان مسجل</b>')+'</div>';
 const doneW=all.filter(x=>x.done&&x.at&&Date.now()-x.at<7*864e5).length;
 h+='<div class="card" style="margin:0;background:linear-gradient(135deg,#2563eb,#0891b2);color:#fff;border:0"><div style="font-size:12px;opacity:.9">مهام مفتوحة</div><b style="font-size:22px;display:block;margin-top:4px">'+sd(open.length)+'</b><div style="font-size:12px;opacity:.92">خلصت '+sd(doneW)+' خلال الأسبوع</div></div></div>';
 if(cs.length){h+='<div style="display:flex;gap:8px;overflow-x:auto;padding:2px 0 12px;-webkit-overflow-scrolling:touch">'+'<button onclick="sF=\'all\';viewStudy()" style="flex:none;padding:8px 14px;border-radius:20px;font:inherit;font-size:13px;border:2px solid '+(sF==='all'?'var(--pr)':'var(--bd)')+';background:'+(sF==='all'?'var(--pr)':'var(--card)')+';color:'+(sF==='all'?'#fff':'var(--tx)')+'">الكل</button>'+cs.map(c=>'<button onclick="sF=\''+c.id+'\';viewStudy()" style="flex:none;padding:8px 14px;border-radius:20px;font:inherit;font-size:13px;border:2px solid '+(sF===c.id?c.c:'var(--bd)')+';background:'+(sF===c.id?c.c:'var(--card)')+';color:'+(sF===c.id?'#fff':'var(--tx)')+'">'+esc(c.n)+'</button>').join('')+'</div>'}
 const list=open.filter(x=>sF==='all'||x.cid===sF).sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0);
 const groups={};list.forEach(x=>{const dd=sDays(x.d);const k=dd<0?'متأخر':dd===0?'النهاردة':dd===1?'بكرة':dd<=7?'الأسبوع ده':'بعدين';(groups[k]=groups[k]||[]).push(x)});
 const order=['متأخر','النهاردة','بكرة','الأسبوع ده','بعدين'];
 if(!list.length)h+='<div class="card" style="text-align:center;color:var(--mut)">مفيش مهام مفتوحة. ضيف واجب أو امتحان بزرار +.</div>';
 order.forEach(k=>{if(!groups[k])return;h+='<div style="display:flex;align-items:center;gap:8px;margin:14px 2px 6px"><b style="font-size:13px;color:'+(k==='متأخر'?'#dc2626':'var(--mut)')+'">'+k+'</b><span style="flex:1;height:1px;background:var(--bd)"></span>'+(k==='متأخر'?'<button onclick="sPushAll()" style="background:var(--bg);border:1px solid var(--bd);color:var(--tx);border-radius:12px;padding:5px 10px;font:inherit;font-size:12px">انقلهم للنهاردة</button>':'')+'</div>';
  h+=groups[k].map(x=>{const ty=TYPES[x.ty]||TYPES.hw;return '<div class="card" style="padding:11px 12px;margin:8px 0;display:flex;gap:10px;align-items:center"><button onclick="sToggle(\''+x.id+'\')" style="flex:none;width:26px;height:26px;border-radius:9px;border:2px solid var(--bd);background:transparent;color:var(--mut);font-size:14px">'+''+'</button><div style="flex:1;min-width:0" onclick="sOpen(\''+x.id+'\')"><b style="font-size:15px">'+esc(x.t)+'</b><div style="font-size:12px;color:var(--mut);margin-top:3px"><span style="color:'+ty[2]+'">'+ty[1]+' '+ty[0]+'</span> · '+esc(sCourseName(x.cid))+' · '+new Date(sKey(x.d)+'T12:00:00').toLocaleDateString('ar-EG',{day:'numeric',month:'short'})+'</div>'+(x.n?'<div style="font-size:12px;color:var(--mut);margin-top:2px">'+esc(x.n)+'</div>':'')+'</div><button onclick="sFocus(\''+x.id+'\')" title="ابدأ تركيز" style="flex:none;background:var(--bg);border:1px solid var(--bd);border-radius:12px;padding:8px 10px;font:inherit;font-size:13px;color:var(--tx)">▶</button></div>'}).join('')});
 const dn=all.filter(x=>x.done).sort((a,b)=>(b.dat||0)-(a.dat||0)).slice(0,6);
 if(dn.length)h+='<div style="display:flex;align-items:center;gap:8px;margin:18px 2px 6px"><b style="font-size:13px;color:var(--mut)">خلصتها</b><span style="flex:1;height:1px;background:var(--bd)"></span></div>'+dn.map(x=>'<div class="card" style="padding:10px 12px;margin:8px 0;display:flex;gap:10px;align-items:center;opacity:.72"><button onclick="sToggle(\''+x.id+'\')" style="flex:none;width:26px;height:26px;border-radius:9px;border:2px solid #059669;background:#059669;color:#fff;font-size:14px">✓</button><div style="flex:1;min-width:0;text-decoration:line-through"><b style="font-size:14px">'+esc(x.t)+'</b><div style="font-size:12px;color:var(--mut)">'+esc(sCourseName(x.cid))+'</div></div></div>').join('');
 h+='<button onclick="sAdd()" aria-label="إضافة" style="position:fixed;left:18px;bottom:84px;z-index:7;width:58px;height:58px;border-radius:50%;border:0;background:linear-gradient(135deg,#2563eb,#0891b2);color:#fff;font-size:32px;box-shadow:0 8px 20px rgba(37,99,235,.4)">+</button>';
 h+='<div style="font-size:12px;color:var(--mut);padding:0 6px 20px">المهام بتتزامن مع حسابك. زرار ▶ بيفتح مؤقت تركيز على اسم المهمة.</div>';
 $('app').innerHTML=h};
