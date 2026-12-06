/* Weekly review screen: aggregates focus, habits, cards, expenses, mood and reviews for the last 7 days vs the 7 before. */
const wnf=n=>{try{return Number(n||0).toLocaleString('ar-EG',{maximumFractionDigits:1})}catch(e){return String(n||0)}};
const wPad=n=>String(n).padStart(2,'0');
const wKey=d=>d.getFullYear()+'-'+wPad(d.getMonth()+1)+'-'+wPad(d.getDate());
function wRange(startAgo,endAgo){const out=[];for(let i=startAgo;i>=endAgo;i--){const d=new Date();d.setDate(d.getDate()-i);out.push(wKey(d))}return out}
const wJ=(k,d)=>{try{const v=kvGet(k);return v?JSON.parse(v):d}catch(e){return d}};
function wStats(keys){
  const set=new Set(keys);
  const focus=(wJ('f_log',[])||[]).filter(x=>!x.x&&set.has(x.d)).reduce((s,x)=>s+(+x.m||0),0);
  let st={};try{st=JSON.parse(kvGet('k_stat')||'{}')}catch(e){}
  const cards=keys.reduce((s,k)=>s+(+st[k]||0),0);
  let hDone=0,hSlots=0;
  Object.keys(KV).forEach(k=>{if(k.indexOf('h_')!==0||KV[k].dead)return;const h=wJ(k,null);if(!h||!h.id||h.arch)return;const days=new Set(h.days||[]);const wk=Math.max(1,+h.wk||7);const target=wk>=7?7:wk;hSlots+=target;let c=0;days.forEach(d=>{if(set.has(d))c++});hDone+=Math.min(c,target)});
  const months=new Set(keys.map(k=>k.slice(0,7)));
  let spend=0;months.forEach(m=>{(wJ('x_'+m,[])||[]).forEach(e=>{if(!e.x&&e.t!=='in'&&set.has(e.d))spend+=(+e.a||0)})});
  const revs=keys.map(k=>wJ('r_'+k,null)).filter(r=>r&&r.at);
  const mood=revs.length?revs.reduce((s,r)=>s+(+r.m||0),0)/revs.length:0;
  return {focus,cards,hDone,hSlots,spend,mood,revs:revs.length,keys};
}
function wNum(n){try{return Number(n||0).toLocaleString('ar-EG',{maximumFractionDigits:0})}catch(e){return String(n||0)}}
window.viewWeek=function(){
  $('ttl').textContent='أسبوعي';
  const cur=wRange(6,0),prev=wRange(13,7);
  const a=wStats(cur),b=wStats(prev);
  const pct=(x,y)=>y>0?Math.round((x-y)/y*100):(x>0?100:0);
  const arrow=(x,y,goodUp)=>{if(!y&&!x)return '<span style="color:var(--mut)">—</span>';const d=pct(x,y);if(Math.abs(d)<5)return '<span style="color:var(--mut)">زي الأسبوع اللي فات</span>';const up=d>0,good=goodUp?up:!up;return '<span style="color:'+(good?'#059669':'#dc2626')+'">'+(up?'↑':'↓')+' '+wnf(Math.abs(d))+'%</span>'};
  const from=new Date();from.setDate(from.getDate()-6);
  const range=from.toLocaleDateString('ar-EG',{day:'numeric',month:'short'})+' - '+new Date().toLocaleDateString('ar-EG',{day:'numeric',month:'short'});
  let h='<h2 style="margin:2px 2px 4px">أسبوعك</h2><p class="sub" style="margin:0 2px 12px">'+range+'</p>';
  const tile=(v,l,sub,c1,c2)=>'<div class="card" style="margin:0;padding:14px;background:linear-gradient(135deg,'+c1+','+c2+');color:#fff;border:0"><div style="font-size:12px;opacity:.9">'+l+'</div><b style="font-size:24px;display:block;margin-top:2px">'+v+'</b><div style="font-size:11px;opacity:.92;margin-top:3px">'+sub+'</div></div>';
  h+='<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">';
  h+=tile(wNum(a.focus)+' د',"تركيز",arrow(a.focus,b.focus,true),'#dc2626','#f59e0b');
  h+=tile(a.hSlots?wnf(Math.round(a.hDone/a.hSlots*100))+'%':'—',"عادات",arrow(a.hDone,b.hDone,true),'#059669','#22c55e');
  h+=tile(wNum(a.cards),"كروت",arrow(a.cards,b.cards,true),'#7c3aed','#2563eb');
  h+=tile(wNum(a.spend)+' ج.م',"مصروف",arrow(a.spend,b.spend,false),'#0891b2','#0f766e');
  h+='</div>';
  h+='<div class="card" style="margin-top:14px"><b style="font-size:14px">حالتك</b>'+(a.revs?'<div style="font-size:13px;color:var(--mut);margin-top:6px">سجلت '+a.revs+' من 7 أيام · متوسط حالتك '+Math.round(a.mood*10)/10+'/5 '+(b.mood?'('+(a.mood>=b.mood?'أحسن':'أقل')+' من الأسبوع اللي فات)':'')+'</div>':'<div style="font-size:13px;color:var(--mut);margin-top:6px">لسه مسجلتش مراجعة الأسبوع ده. <b style="color:var(--pr);cursor:pointer" onclick="go(\'review\')">سجّل النهاردة</b></div>')+'</div>';
  const notes=[];
  if(a.focus>0&&a.focus>=b.focus)notes.push('تركيزك '+wNum(a.focus)+' دقيقة، أحسن من الأسبوع اللي فات.');
  if(a.hSlots&&a.hDone/a.hSlots<0.5)notes.push('عاداتك أقل من النص. قلل عدد العادات أو صغّرها.');
  if(a.hSlots&&a.hDone/a.hSlots>=0.8)notes.push('التزامك بالعادات عالي — ده أهم مؤشر في الصفحة.');
  if(a.cards===0)notes.push('مفيش كروت مراجعة الأسبوع ده. ١٠ دقايق مراجعة بتفرق قبل الامتحان.');
  if(a.revs>=5&&a.mood>=4)notes.push('أغلب أيامك حلوة. اكتب في المراجعة إيه اللي بتعمله فيهم.');
  if(a.revs>=5&&a.mood<=2.5)notes.push('حالتك واطية الأسبوع ده. خفف الحمل شوية ونام كويس، وكلّم حد تثق فيه.');
  if(!notes.length)notes.push('لسه مفيش بيانات كفاية الأسبوع ده. استخدم التطبيق يومين وهتلاقي صورة أوضح.');
  h+='<div class="card" style="margin-top:14px"><b style="font-size:14px">خلاصة</b>'+notes.map(n=>'<div style="font-size:13px;color:var(--mut);margin-top:8px;line-height:1.6">• '+esc(n)+'</div>').join('')+'</div>';
  h+='<div style="display:flex;gap:8px;margin-top:12px"><button class="btn s" style="margin:0;flex:1" onclick="go(\'today\')">اليوم</button><button class="btn s" style="margin:0;flex:1" onclick="go(\'review\')">مراجعة</button></div>';
  h+='<div style="font-size:12px;color:var(--mut);padding:14px 6px 20px">الأرقام دي من بياناتك على الجهاز وفي حسابك. مفيش أي حاجة بتتبعت لأي مكان تاني.</div>';
  $('app').innerHTML=h;
};
