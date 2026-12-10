const ar=n=>Number(n).toLocaleString('ar-EG',{maximumFractionDigits:1});
/* Daily review: mood, energy, three prompts per day. Key: r_YYYY-MM-DD (one per day). */
const MCOL=['#dc2626','#f97316','#94a3b8','#22c55e','#059669'];
const MM=['M11 24 Q18 17 25 24','M11 23 Q18 19 25 23','M11 22 H25','M11 21 Q18 25 25 21','M10 20 Q18 28 26 20'];
function faceSVG(i,size){const sz=size||30,c=MCOL[i-1]||'#94a3b8',m=MM[i-1]||MM[2];return '<svg width="'+sz+'" height="'+sz+'" viewBox="0 0 36 36" aria-hidden="true" style="vertical-align:middle"><circle cx="18" cy="18" r="15.5" fill="'+c+'" opacity=".14"/><circle cx="18" cy="18" r="15.5" fill="none" stroke="'+c+'" stroke-width="2"/><circle cx="12.5" cy="14.5" r="2" fill="'+c+'"/><circle cx="23.5" cy="14.5" r="2" fill="'+c+'"/><path d="'+m+'" fill="none" stroke="'+c+'" stroke-width="2.2" stroke-linecap="round"/></svg>'}
const MOODT=['وحش','مش تمام','عادي','كويس','ممتاز'];
function rKey(d){const x=d||new Date();return 'r_'+x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')}
function rGet(k){try{return JSON.parse(kvGet(k)||'null')}catch(e){return null}}
function rAll(){const o=[];try{Object.keys(KV).forEach(k=>{if(k.indexOf('r_')===0&&KV[k]&&KV[k].v){try{const r=JSON.parse(KV[k].v);if(r&&r.at)o.push(Object.assign({d:k.slice(2)},r))}catch(e){}}})}catch(e){}return o.sort((a,b)=>a.d<b.d?1:-1)}
let rMood=0,rEnergy=3;let rEditing=false;
window.rPick=function(m){rMood=m;viewReview()};
window.rEnergy=function(v){rEnergy=+v;const el=$('revv');if(el)el.textContent=v};
window.rSave=function(){rEditing=false;const k=rKey(),e=rGet(k)||{};
 const good=($('rg')||{}).value||'',learn=($('rl')||{}).value||'',nxt=($('rn')||{}).value||'';
 if(!rMood){toast('اختار حالتك الأول');return}
 kvSet(k,JSON.stringify({m:rMood,e:rEnergy,good:good.trim(),learn:learn.trim(),next:nxt.trim(),at:Date.now()}));
 toast('اتسجلت');viewReview()};
window.viewReview=function(){$('ttl').textContent='مراجعة';const k=rKey(),cur0=rGet(k),cur=rEditing?null:((cur0&&cur0.at)?cur0:null),all=rAll();
 let h='<h2 style="margin:2px 2px 12px">مراجعة اليوم</h2>';
 h+='<div class="card"><div style="font-size:13px;color:var(--mut);margin-bottom:8px">'+(cur?'حالتك النهاردة':'إزاي كان يومك؟')+'</div><div style="display:flex;justify-content:space-between;gap:6px">'+[4,3,2,1,0].map(i=>'<button onclick="rPick('+(i+1)+')" aria-label="'+MOODT[i]+'" style="flex:1;background:var(--bg);border:2px solid '+((cur?cur.m:rMood)===i+1?MCOL[i]:'var(--bd)')+';border-radius:16px;padding:8px 0;line-height:0">'+faceSVG(i+1,30)+'</button>').join('')+'</div>';
 h+='<div style="display:flex;align-items:center;gap:10px;margin-top:14px"><span style="font-size:13px;color:var(--mut);min-width:56px">طاقتك</span><input type="range" min="1" max="5" step="1" value="'+(cur?cur.e:rEnergy)+'" oninput="rEnergy(this.value)" onchange="rEnergy(this.value)" style="flex:1"><b id="revv">'+(cur?cur.e:rEnergy)+'/5</b></div>';
 if(!cur){h+='<input id="rg" maxlength="160" placeholder="أحسن حاجة حصلت النهاردة" style="width:100%;box-sizing:border-box;padding:12px;border-radius:14px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit;margin-top:12px">';
  h+='<input id="rl" maxlength="160" placeholder="حاجة اتعلمتها" style="width:100%;box-sizing:border-box;padding:12px;border-radius:14px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit;margin-top:8px">';
  h+='<input id="rn" maxlength="160" placeholder="أول حاجة هعملها بكرة" style="width:100%;box-sizing:border-box;padding:12px;border-radius:14px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit;margin-top:8px">';
  h+='<button class="btn" style="margin-top:12px" onclick="rSave()">سجّل اليوم</button></div>';
 }else{
  const rows=[['أحسن حاجة',cur.good],['اتعلمت',cur.learn],['بكرة',cur.next]].filter(x=>x[1]);
  h+=rows.length?'<div style="margin-top:14px">'+rows.map(x=>'<div style="padding:9px 0;border-top:1px solid var(--bd)"><div style="font-size:12px;color:var(--mut)">'+x[0]+'</div><div style="font-size:15px;margin-top:2px">'+esc(x[1])+'</div></div>').join('')+'</div>':'';
  h+='<div style="display:flex;gap:8px;margin-top:12px"><button class="btn s" style="margin:0;flex:1" onclick="rEdit()">تعديل</button><button class="btn s" style="margin:0;flex:1" onclick="rDel()">حذف</button></div></div>';
 }
 const last14=[];for(let i=13;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);last14.push({d,k:rKey(d),r:rGet(rKey(d))})}
 const logged=last14.filter(x=>x.r);
 h+='<div class="card"><b style="font-size:14px">آخر أسبوعين</b><div style="display:flex;align-items:flex-end;gap:5px;height:64px;margin-top:12px;direction:ltr">'+last14.map(x=>'<div style="flex:1;text-align:center"><div title="'+(x.r?MOODT[x.r.m-1]:'مفيش')+'" style="height:'+(x.r?Math.max(6,x.r.m/5*54):6)+'px;background:'+(x.r?'linear-gradient(180deg,#22c55e,#0891b2)':'var(--bd)')+';border-radius:6px"></div><div style="font-size:9px;color:var(--mut);margin-top:3px">'+ar(x.d.getDate())+'</div></div>').join('')+'</div>';
 if(logged.length){const avg=logged.reduce((s,x)=>s+x.r.m,0)/logged.length;const avgE=logged.reduce((s,x)=>s+x.r.e,0)/logged.length;
  h+='<div style="display:flex;gap:12px;margin-top:12px;font-size:13px"><div style="flex:1;background:var(--bg);border-radius:12px;padding:10px"><div style="color:var(--mut);font-size:11px">متوسط الحالة</div><b>'+ar(Math.round(avg*10)/10)+'/٥</b></div><div style="flex:1;background:var(--bg);border-radius:12px;padding:10px"><div style="color:var(--mut);font-size:11px">متوسط الطاقة</div><b>'+ar(Math.round(avgE*10)/10)+'/٥</b></div><div style="flex:1;background:var(--bg);border-radius:12px;padding:10px"><div style="color:var(--mut);font-size:11px">أيام مسجلة</div><b>'+logged.length+'/14</b></div></div>';
  const insight=avg<3?'حالتك العامة واطية الأسبوعين دول. لو ده مستمر، خفف الحمل شوية ونام كويس، وكلّم حد تثق فيه.':avg<4?'أغلب الأيام عادية - ده طبيعي، بس جرب تضيف حاجة صغيرة بتفرحك كل يوم.':'أغلب أيامك كويسة. حاول تعرف إيه اللي بتعمله في الأيام الحلوة وتكرره.';
  h+='<div style="font-size:13px;color:var(--mut);margin-top:10px;line-height:1.6">'+insight+'</div>';
 }else h+='<div style="font-size:13px;color:var(--mut);margin-top:10px">لسه مفيش أيام مسجلة. سجّل النهاردة وابدأ.</div>';
 h+='</div>';
 const wk=last14.slice(7),pv=last14.slice(0,7);
 const wa=wk.filter(x=>x.r),pa=pv.filter(x=>x.r);
 if(wa.length||pa.length){
  const am=a=>a.length?a.reduce((s,x)=>s+x.r.m,0)/a.length:0,ae=a=>a.length?a.reduce((s,x)=>s+x.r.e,0)/a.length:0;
  const na=am(wa),oa=am(pa),d=na&&oa?na-oa:0;
  const best=wa.slice().sort((x,y)=>(y.r?y.r.m:0)-(x.r?x.r.m:0))[0];
  const bd=best&&best.r?new Date(best.d).toLocaleDateString('ar-EG',{weekday:'long'}):'';
  const arrow=d>0.3?'<span style="color:#059669">↑ أحسن من الأسبوع اللي فات</span>':d<-0.3?'<span style="color:#dc2626">↓ أقل من الأسبوع اللي فات</span>':'<span style="color:var(--mut)">≈ زي الأسبوع اللي فات</span>';
  let w='<div class="card"><b style="font-size:14px">الأسبوع ده</b>';
  w+='<div style="display:flex;gap:12px;margin-top:10px;font-size:13px"><div style="flex:1;background:var(--bg);border-radius:12px;padding:10px"><div style="color:var(--mut);font-size:11px">متوسط الحالة</div><b>'+(na?ar(Math.round(na*10)/10)+'/٥':'—')+'</b></div><div style="flex:1;background:var(--bg);border-radius:12px;padding:10px"><div style="color:var(--mut);font-size:11px">متوسط الطاقة</div><b>'+(ae(wa)?ar(Math.round(ae(wa)*10)/10)+'/٥':'—')+'</b></div><div style="flex:1;background:var(--bg);border-radius:12px;padding:10px"><div style="color:var(--mut);font-size:11px">أيام مسجلة</div><b>'+wa.length+'/7</b></div></div>';
  w+='<div style="font-size:13px;margin-top:10px">'+arrow+'</div>';
  if(bd&&best.r)w+='<div style="font-size:13px;color:var(--mut);margin-top:4px">أحسن يوم: '+bd+' ('+faceSVG(best.r.m,16)+')</div>';
  if(wa.length>=3){
   const good=wa.filter(x=>x.r.m>=4).length,bad=wa.filter(x=>x.r.m<=2).length;
   const tip=good>bad?'الأيام الحلوة أكتر. اكتب في المراجعة إيه اللي عملته فيهم عشان تكرره.':bad>good?'أيامك الوحشة أكتر الأسبوع ده. حدد أصغر حاجة تقدر تغيّرها، وابدأ بيها بكرة.':'أيامك متوازنة. حافظ على النوم والمذاكرة في نفس الميعاد.';
   w+='<div style="font-size:13px;color:var(--mut);margin-top:8px;line-height:1.6">'+tip+'</div>';
  }
  w+='</div>';h+=w;
 }
 const old=all.filter(x=>x.good||x.learn||x.next).slice(3,9);
 if(old.length)h+='<div class="card"><b style="font-size:14px">من أيام فاتت</b>'+old.map(x=>'<div style="padding:9px 0;border-bottom:1px solid var(--bd)"><div style="font-size:11px;color:var(--mut)">'+new Date(x.d+'T12:00:00').toLocaleDateString('ar-EG',{day:'numeric',month:'long'})+' · '+faceSVG(x.m,16)+'</div>'+(x.good?'<div style="font-size:14px;margin-top:2px">'+esc(x.good)+'</div>':'')+(x.learn?'<div style="font-size:13px;color:var(--mut);margin-top:2px">'+esc(x.learn)+'</div>':'')+'</div>').join('')+'</div>';
 h+='<div style="font-size:12px;color:var(--mut);padding:0 6px 20px">ده سجل شخصي بيتزامن مع حسابك. لو ده مش كفاية وانت حاسس بضيق مستمر، الكلام مع حد متخصص أنفع من أي تطبيق.</div>';
 $('app').innerHTML=h};
window.rEdit=function(){const cur=rGet(rKey());if(!cur||!cur.at)return;rEditing=true;rMood=cur.m;rEnergy=cur.e;viewReview();setTimeout(()=>{try{$('rg').value=cur.good||'';$('rl').value=cur.learn||'';$('rn').value=cur.next||''}catch(e){}},60)};
window.rDel=function(){if(!confirm('تحذف تسجيل النهاردة؟'))return;rEditing=false;const k=rKey();kvSet(k,JSON.stringify({at:0,x:1}));rMood=0;viewReview()};
/* Global search across hub modules: notes, tasks, cards, habits, goals, expenses, reviews, books, journal (if unlocked). */
let sq='';
const sJ=(k,d)=>{try{const v=kvGet(k);return v?JSON.parse(v):d}catch(e){return d}};
/* Arabic-tolerant matching: no diacritics, أإآ=ا, ى=ي, ة=ه, Arabic digits=western, leading ال ignored */
const sLow=s=>String(s==null?'':s).toLowerCase().replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/(^|\s)ال(?=\S{2})/g,'$1');
const SCOL={coin:['#b45309','#dc2626'],bulb:['#7c3aed','#f59e0b'],books:['#2563eb','#0891b2'],layers:['#7c3aed','#2563eb'],habit:['#f97316','#ec4899'],goal:['#2563eb','#06b6d4'],wallet:['#059669','#0891b2'],calm:['#0e7490','#22c55e'],journal:['#059669','#22c55e']};
function sIcon(k){const c=SCOL[k]||['#64748b','#334155'],g=(typeof IC!=='undefined'&&IC[k])||'';return '<span class="sr" style="background:linear-gradient(135deg,'+c[0]+','+c[1]+')">'+g+'</span>'}
function sHit(mod,icon,title,sub,fn,rank){return {mod,icon,title,sub,fn,rank:rank||0}}
function sCollect(q){
  const ql=sLow(q),out=[];
  // notes
  sJ('n_notes',[]).forEach(x=>{if(x.x)return;const b=x.body||'';if(sLow(b).indexOf(ql)>=0||sLow(x.tag).indexOf(ql)>=0)out.push(sHit('أفكار','bulb',b.slice(0,90),x.tag?('#'+x.tag):'فكرة',"go('notes')",sLow(b).indexOf(ql)===0?3:1))});
  // tasks
  sJ('s_t',[]).forEach(t=>{if(t.x)return;if(sLow(t.t).indexOf(ql)>=0)out.push(sHit('دراسة','books',t.t,(t.ty==='exam'?'امتحان':t.ty==='proj'?'مشروع':'مهمة')+(t.d?' · '+t.d:''),"go('study')",t.done?0:2))});
  // cards
  sJ('k_cards',[]).forEach(c=>{if(c.x)return;if(sLow(c.f).indexOf(ql)>=0||sLow(c.b).indexOf(ql)>=0)out.push(sHit('كروت','layers',c.f.slice(0,90),'بطاقة مراجعة',"go('cards')",1))});
  // habits + goals
  Object.keys(KV).forEach(k=>{
    if(k.indexOf('h_')===0&&!KV[k].dead){const h=sJ(k,null);if(h&&h.id&&sLow(h.n).indexOf(ql)>=0)out.push(sHit('عادات','habit',h.n,'عادة يومية',"go('habits/"+h.id+"')",2))}
    if(k.indexOf('g_')===0&&!KV[k].dead){const g=sJ(k,null);if(g&&g.id&&sLow(g.n).indexOf(ql)>=0)out.push(sHit('أهداف','goal',g.n,g.due?('مستهدف '+g.due):'هدف',"go('goals/"+g.id+"')",2))}
  });
  // expenses (all months)
  Object.keys(KV).forEach(k=>{
    if(!/^x_\d{4}-\d{2}$/.test(k))return;const m=k.slice(2);
    sJ(k,[]).forEach(e=>{if(e.x)return;if(sLow(e.n).indexOf(ql)>=0)out.push(sHit('مصاريف','wallet',e.n||'مصروف',(+m.slice(5,7))+'/'+m.slice(0,4)+' · '+e.a,"go('expenses')",1))});
  });
  // debts
  sJ('x_debts',[]).forEach(d=>{if(d.del)return;const nm=String(d.n||''),nt=String(d.n2||'');
    if(sLow(nm).indexOf(ql)<0&&sLow(nt).indexOf(ql)<0)return;
    const paid=(d.pays||[]).reduce((a,p)=>a+(+p.a||0),0),left=Math.max(0,Math.round(((+d.a||0)-paid)*100)/100),done=!!d.set||left<=0;
    out.push(sHit('ديون','coin',(d.t==='owe'?'عليا لـ ':'ليا عند ')+nm,(done?'اتقفل':left.toLocaleString('ar-EG')+' ج.م فاضل')+(d.due?' · مستحق '+new Date(d.due+'T12:00:00').toLocaleDateString('ar-EG',{day:'numeric',month:'short'}):''),"go('debts/"+d.id+"')",2))});
  // Stock items (live rows, same source Home uses)
  try{const si=JSON.parse(localStorage.getItem('stock_items')||'[]')||[];const seen={};
   if(Array.isArray(si))si.forEach(i=>{if(!i||i.del||i.deleted||i.archived||i.trash)return;const nm=String(i.name||''),bc=String(i.barcode||'');
    if(sLow(nm).indexOf(ql)<0&&bc.indexOf(q.trim())<0)return;const k=bc||'n:'+nm;if(seen[k])return;seen[k]=1;
    out.push(sHit('ستوك','layers',nm||bc,(bc?bc+' · ':'')+(i.exp?'ينتهي '+(typeof dfmt==='function'?dfmt(i.exp):i.exp):'صنف'),"go('stock')",2))})}catch(e){}
  // leave log notes
  try{const lv=sJ('w_leave',null);if(lv&&Array.isArray(lv.taken))lv.taken.forEach(x=>{if(x.del)return;const nt=String(x.note||'');if(!nt||sLow(nt).indexOf(ql)<0)return;
    out.push(sHit('إجازاتي','calm',nt,(typeof dfmt==='function'?dfmt(x.d):x.d)+' · '+(+x.days||0).toLocaleString('ar-EG')+' يوم',"go('leave')",1))})}catch(e){}
  // card decks
  sJ('k_decks',[]).forEach(d=>{if(d.x)return;if(sLow(d.n||d.name).indexOf(ql)>=0)out.push(sHit('كروت','layers',d.n||d.name,'مجموعة كروت',"go('cards')",2))});
  // reviews
  Object.keys(KV).forEach(k=>{
    if(k.indexOf('r_')!==0)return;const r=sJ(k,null);if(!r||!r.at)return;
    const txt=[r.good,r.learn,r.next].filter(Boolean).join(' · ');
    if(txt&&sLow(txt).indexOf(ql)>=0)out.push(sHit('مراجعة','calm',txt.slice(0,90),(typeof dfmt==='function'?dfmt(k.slice(2)):k.slice(2)),"go('review')",1));
  });
  // books
  if(typeof BOOKS!=='undefined'&&BOOKS){BOOKS.forEach(bk=>{if(sLow(bk.title).indexOf(ql)>=0)out.push(sHit('كتب','books',bk.title,'موضوع كامل',"go('books/"+bk.id+"')",3));(bk.chapters||[]).forEach((c,i)=>{const fn="go('books/"+bk.id+"/"+i+"')";
   if(sLow(c.t).indexOf(ql)>=0){out.push(sHit('كتب','books',c.t,bk.title,fn,2));return}
   const parts=[c.intro].concat(c.body||[]).concat(c.pts||[]);
   for(const pt of parts){const t=String(pt||''),p2=sLow(t).indexOf(ql);if(p2>=0){const a=Math.max(0,p2-30),sn=(a>0?'…':'')+t.slice(a,p2+70).replace(/\s+/g,' ')+(t.length>p2+70?'…':'');out.push(sHit('كتب','books',c.t,sn,fn,1));break}}
  })})}
  // journal (only while unlocked)
  try{if(typeof JD!=='undefined'&&JD){JD.forEach(e=>{if(e.del)return;if(sLow(e.x).indexOf(ql)>=0)out.push(sHit('مذكراتي','journal',String(e.x).slice(0,90),e.d,"go('journal/"+e.id+"')",2))})}}catch(e){}
  return out.sort((a,b)=>b.rank-a.rank).slice(0,40);
}
function sRes(q){
  const t=q.trim();
  if(t.length<2)return '<div class="card" style="text-align:center;color:var(--mut)">اكتب حرفين على الأقل. البحث بيشمل الأفكار، المهام، الكروت، العادات، الأهداف، المصاريف، الديون، المراجعات، الكتب، أصناف ستوك، وإجازاتي'+(typeof JD!=='undefined'&&JD?'، ومذكراتك المفتوحة':'')+'.</div>';
  const r=sCollect(t);
  if(!r.length)return '<div class="card" style="text-align:center;color:var(--mut)">مفيش نتيجة لـ "'+esc(t)+'". جرّب كلمة أقصر.</div>';
  const groups={};r.forEach(x=>{(groups[x.mod]=groups[x.mod]||[]).push(x)});
  let h='';
  Object.keys(groups).forEach(m=>{h+='<div style="font-size:12px;color:var(--mut);margin:14px 4px 6px">'+esc(m)+'</div>';h+=groups[m].map(x=>'<div class="card" onclick="'+x.fn+'" style="display:flex;gap:10px;align-items:center;padding:11px 12px;margin:6px 0;cursor:pointer">'+sIcon(x.icon)+'<div style="flex:1;min-width:0"><b style="font-size:14px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+esc(x.title)+'</b><div style="font-size:12px;color:var(--mut)">'+esc(x.sub||'')+'</div></div><span style="color:var(--mut)">‹</span></div>').join('')});
  return h;
}
window.sGo=function(q){sq=q;const b=$('sres');if(b)b.innerHTML=sRes(q);if(typeof BOOKS==='undefined'&&typeof loadBooks==='function'){loadBooks().then(()=>{if(sq===q&&$('sres'))$('sres').innerHTML=sRes(sq)})}};
window.viewSearch=function(){$('ttl').textContent='بحث';
  $('app').innerHTML='<h2 style="margin:2px 2px 10px">بحث</h2><input id="sqi" value="'+esc(sq)+'" oninput="sGo(this.value)" placeholder="دوّر على أي حاجة في التطبيق" style="width:100%;box-sizing:border-box;padding:13px;border-radius:14px;border:1px solid var(--bd);background:var(--card);color:var(--tx);font:inherit"><div id="sres"></div>';
  sGo(sq);setTimeout(()=>{try{const e=$('sqi');e.focus();e.setSelectionRange(sq.length,sq.length)}catch(e){}},150)};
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
  ['carry','taken','adj','extra','skip','htaken','closed','skipClose'].forEach(k=>{if(!Array.isArray(o[k]))o[k]=[]});
  if(!o.closeDay)o.closeDay=19;
  return o;
};
const LS=o=>kvSet('w_leave',JSON.stringify(o));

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
  const o=L(),t0=T0(),y=+t0.slice(0,4),start=o.start||t0;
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
  const off=Math.round(((o.open.off||0)+carryTot+adjOff+holDays-takenOff)*10)/10;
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
  return{hrows:hrows,holPend:holPend,secSet:secIsSet(o),off:off,rest:rest,sec:sec,holDays:holDays,carryTot:carryTot,carryLeft:cb.left,carryUsed:cb.used,carryByYear:cb.byYear,carrySecTot:carrySecTot,secCarryLeft:secCarryLeft,salAll:salAll,salPending:salPending,salSettled:salSettled,salDaysP:salDaysP,salDaysS:salDaysS,advAll:advAll,advDays:advDays,takenOff:takenOff,adjOff:adjOff,restEarn:restEarn,weeks:weeks,overlap:overlap,takenRest:takenRest,sec_taken:takenSec,hols:hols,upcoming:upcoming,next:next,bridge:bridge,hist:hist,start:start,year:y};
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
  const c=calc(),o=L();
  const fresh=!(+(o.open||{}).off||+(o.open||{}).rest)&&!o.start;
  const btnS='flex:none;background:linear-gradient(135deg,#0f766e,#14b8a6);color:#fff;border:0;border-radius:13px;padding:9px 12px;font:inherit;font-size:12px';
  let h='<button class="back" onclick="go(\'hub/work\')">'+BACK+'رجوع</button>';
  const pc=pendingCloseYear();
  if(pc)h+='<div class="card" style="border:1px solid #f59e0b;background:rgba(245,158,11,.09);padding:11px 12px"><div style="display:flex;align-items:center;gap:8px"><div style="flex:1;min-width:0;font-size:13px;line-height:1.6"><b>سنة '+pc+' خلصت</b></div><button onclick="leaveCloseYear('+pc+')" style="'+btnS+'">شوف الملخص</button><button onclick="leaveSkipClose('+pc+')" style="flex:none;background:transparent;border:0;color:var(--mut);font:inherit;font-size:11px;padding:6px">مش دلوقتي</button></div></div>';
  const lc=leaveLastClose();
  if(lc)h+='<div class="card" style="border:1px solid #0891b2;background:rgba(8,145,178,.07);padding:11px 12px"><div style="display:flex;align-items:center;gap:8px"><div style="flex:1;min-width:0;font-size:13px;line-height:1.6"><b>اتقفلت سنة '+lc.y+'</b></div><button onclick="leaveUndoClose('+lc.y+')" style="flex:none;background:var(--bg);border:1px solid var(--bd);border-radius:13px;padding:8px 11px;font:inherit;font-size:12px;color:var(--tx)">رجّعها</button></div></div>';
  if(fresh)h+='<div class="card" style="border:1px solid #0f766e;background:rgba(15,118,110,.07);padding:11px 12px"><div style="display:flex;align-items:center;gap:8px"><div style="flex:1;min-width:0;font-size:12.5px;line-height:1.6"><b>لسه محددتش رصيدك</b><br>الأرقام تقديرية لحد ما تحدّده.</div><button onclick="leaveSetup()" style="'+btnS+'">حدّد الرصيد</button></div></div>';
  /* 1) الرصيد السنوي */
  h+='<div class="card" style="background:linear-gradient(135deg,#0f766e,#14b8a6);color:#fff;border:0;padding:14px 15px">'
   +'<div style="display:flex;align-items:baseline;gap:8px"><span style="font-size:13px;opacity:.95;flex:1">الرصيد السنوي</span><b style="font-size:34px;line-height:1.1">'+nfh(c.off)+'</b><span style="font-size:13px;opacity:.9">يوم</span></div>'
   +'<div style="font-size:12px;opacity:.95;line-height:1.8;margin-top:4px">'+whyLine(c,o)+'</div>'
   +'<button onclick="leaveTake()" style="width:100%;margin-top:10px;background:#fff;color:#0f766e;border:0;border-radius:13px;padding:10px 8px;font:inherit;font-size:13px;font-weight:700">سجّل يوم إجازة</button></div>';
  /* 2) الراحات الأسبوعية */
  const rw=restWd(o);
  h+='<div class="card" style="padding:13px 14px;border:1.5px solid #0891b2"><div style="display:flex;align-items:baseline;gap:8px"><b style="font-size:14px;flex:1">الراحات الأسبوعية</b><b style="font-size:30px;line-height:1.1;color:#0891b2">'+(o.start?nfh(c.rest):'<span style="font-size:15px;color:var(--mut);font-weight:400">لسه</span>')+'</b>'+(o.start?'<span style="font-size:13px;color:var(--mut)">يوم</span>':'')+'</div>'
   +'<div style="font-size:12px;color:var(--mut);margin-top:4px;line-height:1.8">'+(o.start?'يوم كل 7 أيام من '+DS(o.start)+(+o.open.rest?' · افتتاحي '+nf(o.open.rest):'')+(c.takenRest?' · اتاخد '+nf(c.takenRest):''):'حدّد تاريخ البداية من «الأرصدة والبداية» في السجل')+'</div>'
   +'<div style="display:flex;align-items:center;gap:8px;margin-top:8px;font-size:12px;color:var(--mut)"><span style="flex:1">'+(rw===null?'يوم الراحة: مش محدد':'يوم راحتك: <b style="color:var(--tx)">'+DAYN[rw]+'</b>')+'</span><button onclick="leavePickRest()" style="background:var(--bg);border:1px solid var(--bd);border-radius:11px;padding:5px 11px;font:inherit;font-size:12px;color:#0891b2">'+(rw===null?'حدّده':'غيّره')+'</button></div></div>';
  /* 3) الإجازات الرسمية — one compact row, opens its own screen */
  const nPend=(c.hrows||[]).filter(r=>r.pending).length,nCnt=(c.hrows||[]).filter(r=>r.counts).length;
  h+='<div class="card" onclick="go(\'leave/hol\')" style="cursor:pointer;padding:13px 14px"><div style="display:flex;align-items:center;gap:10px"><div style="flex:1;min-width:0"><b style="font-size:14px">الإجازات الرسمية</b><div style="font-size:12px;color:var(--mut);margin-top:3px;line-height:1.7">'+nf(nCnt)+' اتضافت'+(nPend?' · '+nf(nPend)+' لسه هتجي':'')+(c.next?' · الجاية: '+esc(c.next.n)+' '+DSHORT(c.next.d):'')+'</div></div><b style="font-size:22px;color:#059669">+'+nfh(c.holDays)+'</b><span style="color:var(--mut);font-size:18px">\u2039</span></div></div>';
  if(c.advDays>0||c.salDaysP>0){h+='<div class="card" style="padding:11px 13px;border:1px dashed #b45309">';
    if(c.advDays>0)h+='<div style="font-size:13px;line-height:1.7"><b style="color:#b45309">سلفة '+nf(c.advDays)+' يوم</b> <span style="font-size:12px;color:var(--mut)">بتتخصم من أول رصيد جاي</span></div>';
    if(c.salDaysP>0)h+='<div style="font-size:13px;line-height:1.7;'+(c.advDays>0?'margin-top:6px;border-top:1px solid var(--bd);padding-top:6px':'')+'"><b style="color:#0891b2">خصم من المرتب: '+nf(c.salDaysP)+' يوم</b> <span style="font-size:12px;color:var(--mut)">'+esc(payLabel(c.salPending[0]&&c.salPending[0].payM))+'</span></div>';
    h+='</div>'}
  const monthsLeft=12-(new Date().getMonth()+1);
  if(c.off>0&&monthsLeft<=3)h+='<div style="font-size:12px;color:#b45309;margin:2px 6px 8px;line-height:1.6">'+(monthsLeft===0?'الشهر الأخير من السنة':'فاضل '+nf(monthsLeft)+' شهر على آخر السنة')+' · عندك '+nfh(c.off)+' يوم سنوي.</div>';
  const nTaken=(c.hist||[]).length;
  h+='<div class="card" onclick="go(\'leave/log\')" style="cursor:pointer;padding:12px 14px"><div style="display:flex;align-items:center;gap:10px"><div style="flex:1;min-width:0"><b style="font-size:14px">السجل</b><div style="font-size:12px;color:var(--mut);margin-top:2px">'+nf(nTaken)+' حركة · الأرصدة وقفل السنة</div></div><span style="color:var(--mut);font-size:18px">\u2039</span></div></div>';
  h+='<button class="btn s" onclick="leaveShare()" style="margin:0 0 8px;background:var(--card);color:var(--tx);border:1px solid var(--bd);box-shadow:none">مشاركة الرصيد كنص</button>';
  h+='<div style="font-size:11px;color:var(--mut);margin:4px 4px 24px;line-height:1.6">الحساب تقديري، مش بديل عن سجلات الشغل الرسمية.</div>';
  $('app').innerHTML=h;arabize($('app'));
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
window.leaveDel=function(id,plus){const o=L();if(plus)o.adj=o.adj.map(x=>x.id===id?Object.assign({},x,{del:1}):x);else o.taken=o.taken.map(x=>x.id===id?Object.assign({},x,{del:1}):x);LS(o);viewLeave();toast('اتحذف')};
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
window.leaveCloseApply=function(yy){const o=L();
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
/* الكتب الكبيرة: full PDF books, kept exactly as the original files.
   The PDF bytes live ONLY in this device's IndexedDB (never uploaded, never in the public repo).
   Synced (tiny): key "pb_meta" = {id:{t:title,a:author,n:pages,sz:bytes,at:added,pos:lastPage,bm:[pages],ch:[{t:chapter title,p:page}] his own chapter marks,gone:1 if removed from this device}}
   Reader: pdf.js (Mozilla, Apache-2.0, legacy build) loaded on demand from the app root (pdf.min.js). */
(function(){
const DB='hubpdf',ST='files';
const nfa=n=>Number(n||0).toLocaleString('ar-EG');
const KNOWN=[{pages:268,size:6080597,t:'هذا ديننا',a:'محمد الغزالي'},{pages:365,size:923079,t:'الذكاء العاطفي',a:'دانيال جولمان'}];
function idb(){return new Promise((res,rej)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(ST,{keyPath:'id'});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
async function dbPut(id,blob){const d=await idb();return new Promise((res,rej)=>{const t=d.transaction(ST,'readwrite');t.objectStore(ST).put({id,blob});t.oncomplete=()=>res();t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)})}
async function dbGet(id){const d=await idb();return new Promise((res,rej)=>{const q=d.transaction(ST).objectStore(ST).get(id);q.onsuccess=()=>res(q.result?q.result.blob:null);q.onerror=()=>rej(q.error)})}
async function dbKeys(){const d=await idb();return new Promise((res,rej)=>{const q=d.transaction(ST).objectStore(ST).getAllKeys();q.onsuccess=()=>res(q.result||[]);q.onerror=()=>rej(q.error)})}
async function dbDel(id){const d=await idb();return new Promise((res,rej)=>{const t=d.transaction(ST,'readwrite');t.objectStore(ST).delete(id);t.oncomplete=()=>res();t.onerror=()=>rej(t.error)})}
const PM=()=>{try{return JSON.parse(kvGet('pb_meta')||'{}')||{}}catch(e){return{}}};
/* local mirror of the reading position: written the instant the page changes, so a closed/killed app
   still knows where he stopped even if a cloud copy of pb_meta arrives later and is older. */
const POSK='pb_pos';
const POS=()=>{try{return JSON.parse(localStorage.getItem(POSK)||'{}')||{}}catch(e){return{}}};
function POSSET(id,p){try{const o=POS();if(o[id]&&o[id].p===p)return;o[id]={p:p,ts:Date.now()};localStorage.setItem(POSK,JSON.stringify(o))}catch(e){}}
window.pbPos=function(id){const o=POS();return o[id]?o[id].p:0};
const PS=o=>kvSet('pb_meta',JSON.stringify(o));
function hid(s){let h=5381;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))>>>0;return 'b'+h.toString(36)}
const BUNDLE='books/bundle.json';
let BMAN=null,SEED=null;
/* books baked into the app's own files (APK): seed the bytes into this device on first open.
   meta is written with ts:1 and not dirty, so a synced position from his Google account always wins on a fresh install. */
async function seedBundled(){
  if(SEED)return SEED;
  SEED=(async()=>{
    let man=null;
    try{const r=await fetch(BUNDLE,{cache:'no-store'});if(!r.ok)return 0;man=await r.json()}catch(e){return 0}
    const list=(man&&man.books)||[];if(!list.length)return 0;
    BMAN=list;
    let have=[];try{have=await dbKeys()}catch(e){}
    /* meta first, and merged into whatever is in memory NOW, so a position restored by sync is never overwritten.
       ts:1 and not dirty: the copy in his Google account always wins over these defaults. */
    let m=PM(),ch=0;
    for(let i=0;i<list.length;i++){
      const bk=list[i];if(!bk||!bk.id||!bk.f)continue;
      const cur=m[bk.id];
      if(cur&&(cur.del||cur.gone))continue;
      if(!cur){m[bk.id]={t:bk.t||'كتاب',a:bk.a||'',n:bk.n||0,sz:bk.sz||0,at:1e12+(list.length-i)*1000,pos:1,bm:[],bundle:1};ch=1}
      else{let u=0;if(!cur.bundle){cur.bundle=1;u=1}if(!cur.n&&bk.n){cur.n=bk.n;u=1}if(!cur.t||cur.t==='كتاب'){cur.t=bk.t;u=1}if(!cur.a&&bk.a){cur.a=bk.a;u=1}if(u)ch=1}
    }
    if(ch){try{KV['pb_meta']={v:JSON.stringify(m),ts:1,d:0};kvSave()}catch(e){}}
    for(const bk of list){
      if(!bk||!bk.id||!bk.f)continue;
      const cur2=PM()[bk.id];
      if(cur2&&(cur2.del||cur2.gone))continue;
      if(have.indexOf(bk.id)>=0)continue;
      try{const r=await fetch(bk.f);if(r.ok){const bl=await r.blob();await dbPut(bk.id,new Blob([bl],{type:'application/pdf'}))}}catch(e){}
    }
    return list.length;
  })();
  return SEED;
}
let LIB=null;
function loadLib(){if(window.pdfjsLib)return Promise.resolve();if(LIB)return LIB;LIB=new Promise((res,rej)=>{const s=document.createElement('script');s.src='pdf.min.js';s.onload=()=>{try{pdfjsLib.GlobalWorkerOptions.workerSrc='pdf.worker.min.js'}catch(e){}res()};s.onerror=()=>{LIB=null;rej(new Error('lib'))};document.head.appendChild(s)});return LIB}
window.pbTabs=function(a){const on='background:var(--pr);color:#fff;border-color:var(--pr)',off='background:var(--card);color:var(--tx)';const b='flex:1;border:1px solid var(--bd);border-radius:14px;padding:11px 8px;font:inherit;font-size:14px;font-weight:700';
  return '<div style="display:flex;gap:8px;margin:6px 0 12px"><button style="'+b+';'+(a==='sum'?on:off)+'" onclick="go(\'books\')">الملخصات</button><button style="'+b+';'+(a==='pdf'?on:off)+'" onclick="go(\'books/pdf\')">الكتب الكبيرة</button></div>'};
let R=null;
/* keep the screen on while a book is open (a dense page can take minutes) */
let WL=null;
async function wlAsk(){try{if(!('wakeLock'in navigator)||!navigator.wakeLock)return;if(WL)return;WL=await navigator.wakeLock.request('screen');WL.addEventListener&&WL.addEventListener('release',()=>{WL=null})}catch(e){WL=null}}
function wlDrop(){try{if(WL){WL.release();WL=null}}catch(e){WL=null}}
function pbClose(){wlDrop();try{if(R){window.removeEventListener('scroll',R.onScroll);if(R.io)R.io.disconnect();clearTimeout(R.st);R.flush&&R.flush();if(R.doc)R.doc.destroy();document.documentElement.classList.remove('pbread')}}catch(e){}R=null}
window.pbClose=pbClose;
function pbFlush(){try{if(R&&R.flush)R.flush()}catch(e){}}
window.addEventListener('pagehide',pbFlush);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')pbFlush();else if(R)wlAsk()});
window.addEventListener('beforeunload',pbFlush);
window.addEventListener('blur',pbFlush);
window.addEventListener('freeze',pbFlush);
document.addEventListener('pause',pbFlush);
window.addEventListener('hashchange',()=>{if(!/^#\/?books\/pdf\/.+/.test(location.hash))pbClose()});
function fmtSz(b){return b>1048576?(b/1048576).toFixed(1).replace('.',',')+' ميجا':Math.max(1,Math.round(b/1024))+' كيلو'}
window.viewPdfLib=async function(id){
  $('ttl').textContent='الكتب الكبيرة';
  if(id)return pbOpen(id);
  pbClose();
  const h0=location.hash;
  $('app').innerHTML='<div class="card" style="text-align:center;color:var(--mut);padding:28px">بجهز مكتبتك…</div>';
  try{await seedBundled()}catch(e){}
  if(location.hash!==h0)return;
  let have=[];try{have=await dbKeys()}catch(e){}
  const m=PM(),ids=Object.keys(m).filter(k=>!m[k].del).sort((a,b)=>(m[b].at||0)-(m[a].at||0));
  let h='<button class="back" onclick="go()">'+BACK+'رجوع</button><h2>الكتب</h2>'+pbTabs('pdf');
  h+='<p class="sub">كتبك الكاملة بالشكل الأصلي (PDF). الملف بيتخزن على موبايلك بس، مش بيترفع على أي مكان ومش على الموقع.</p>';
  h+='<input id="pbf" type="file" accept="application/pdf,.pdf" style="display:none" onchange="pbPicked(this)">';
  h+='<button class="btn" onclick="document.getElementById(\'pbf\').click()">＋ إضافة كتاب PDF من الموبايل</button>';
  if(!ids.length)h+='<div class="card" style="text-align:center;color:var(--mut);margin-top:14px;line-height:1.9">مفيش كتب كبيرة لسه.<br>دوس "إضافة كتاب" واختار ملف الـ PDF من ملفات الموبايل.</div>';
  h+=ids.map(k=>{const b=m[k],on=have.indexOf(k)>=0,pos=b.pos||1,n=b.n||0,pc=n?Math.round(pos*100/n):0;
    return '<div class="card" style="padding:15px"><div style="display:flex;gap:12px;align-items:center"><div style="flex:none;width:46px;height:62px;border-radius:8px;background:linear-gradient(135deg,#7c3aed,#ec4899);color:#fff;display:flex;align-items:center;justify-content:center;font-size:22px">📖</div><div style="flex:1;min-width:0"><div style="display:flex;align-items:flex-start;gap:6px"><b style="font-size:16px;display:block;flex:1;min-width:0">'+esc(b.t||'كتاب')+'</b><button onclick="pbEdit(&quot;'+k+'&quot;)" style="flex:none;background:transparent;border:0;color:var(--mut);font:inherit;font-size:12px;padding:2px 4px">تعديل</button></div><div style="font-size:12px;color:var(--mut);margin-top:3px">'+(b.a?esc(b.a)+' · ':'')+nfa(n)+' صفحة'+(b.sz?' · '+fmtSz(b.sz):'')+(b.bundle?' · مدمج في التطبيق':'')+'</div>'+(on?'<div class="bar" style="margin:8px 0 2px"><i style="width:'+pc+'%"></i></div><div style="font-size:12px;color:var(--mut)">وقفت عند صفحة '+nfa(pos)+' من '+nfa(n)+'</div>':'<div style="font-size:12px;color:#b45309;margin-top:6px">الملف مش على الجهاز ده. أضفه تاني من زرار الإضافة وهيرجع لمكان وقفتك.</div>')+'</div></div>'
     +(on?'<div style="display:flex;gap:8px;margin-top:12px"><button class="btn" style="margin:0;flex:1" onclick="go(\'books/pdf/'+k+'\')">'+(pos>1?'كمّل القراءة':'افتح الكتاب')+'</button><button onclick="pbRemove(\''+k+'\')" style="flex:none;background:var(--bg);border:1px solid var(--bd);border-radius:16px;padding:0 14px;font:inherit;font-size:13px;color:#dc2626">شيله من الجهاز</button></div>':'')+'</div>'}).join('');
  let est='';try{if(navigator.storage&&navigator.storage.estimate){const e=await navigator.storage.estimate();est=' · المساحة المستخدمة '+fmtSz(e.usage||0)}}catch(e){}
  const hidB=(BMAN||[]).filter(x=>{const e=m[x.id];return e&&(e.gone||e.del)});
  if(hidB.length)h+='<button class="btn s" onclick="pbRestoreBundled()">رجّع الكتب المدمجة ('+nfa(hidB.length)+')</button>';
  h+='<div style="font-size:11px;color:var(--mut);margin:10px 4px;line-height:1.8">'+(BMAN&&BMAN.length?'الكتب المدمجة في التطبيق بترجع لوحدها بعد أي تحديث. أي كتاب تضيفه بنفسك احتفظ بنسخته الأصلية عندك، لأن مسح بيانات التطبيق بيمسح نسخته من الموبايل.':'احتفظ بنسخة الملف الأصلي عندك (واتساب أو درايف). لو مسحت بيانات التطبيق من إعدادات الموبايل، الكتب المخزنة هنا بتتمسح ولازم تضيفها تاني.')+est+'</div>';
  $('app').innerHTML=h;
  try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}
};
window.pbPicked=async function(inp){
  const f=inp.files&&inp.files[0];inp.value='';if(!f)return;
  if(!/\.pdf$/i.test(f.name)&&f.type!=='application/pdf'){toast('اختار ملف PDF');return}
  toast('بقرا الملف…');
  try{await loadLib();const buf=await f.arrayBuffer();
    const doc=await pdfjsLib.getDocument({data:buf.slice(0)}).promise;const n=doc.numPages;let info={};try{info=(await doc.getMetadata()).info||{}}catch(e){}doc.destroy();
    const kn=KNOWN.find(x=>x.pages===n&&Math.abs(x.size-f.size)<2000);
    const t0=kn?kn.t:((info.Title&&info.Title.trim().length>2&&!/^[\x00-\x7f]*$/.test(info.Title)?info.Title.trim():'')||f.name.replace(/\.pdf$/i,'')),a0=kn?kn.a:(info.Author||'');
    const o=document.createElement('div');o.id='pbm';o.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:60;display:flex;align-items:flex-end';
    const inpS='width:100%;padding:13px;border-radius:14px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit;box-sizing:border-box;margin-top:8px';
    o.innerHTML='<div style="background:var(--card);color:var(--tx);width:100%;border-radius:24px 24px 0 0;padding:18px 18px max(18px,env(safe-area-inset-bottom))"><b style="font-size:17px">إضافة الكتاب</b><div style="font-size:12px;color:var(--mut);margin-top:4px">'+nfa(n)+' صفحة · '+fmtSz(f.size)+'</div><input id="pbt" style="'+inpS+'" placeholder="اسم الكتاب"><input id="pba" style="'+inpS+'" placeholder="المؤلف (اختياري)"><button class="btn" id="pbok">حفظ على الموبايل</button><button class="btn" style="background:var(--bg);color:var(--tx);border:1px solid var(--bd)" onclick="document.getElementById(\'pbm\').remove()">إلغاء</button></div>';
    document.body.appendChild(o);document.getElementById('pbt').value=t0;document.getElementById('pba').value=a0;
    document.getElementById('pbok').onclick=async()=>{const t=(document.getElementById('pbt').value||'').trim()||t0||'كتاب',au=(document.getElementById('pba').value||'').trim();
      try{let id=hid(f.name+'|'+f.size+'|'+n);
    try{const mm=PM();const dup=Object.keys(mm).find(k=>k!==id&&mm[k]&&!mm[k].del&&!mm[k].gone&&mm[k].n===n&&Math.abs((mm[k].sz||0)-f.size)<2000);if(dup)id=dup}catch(e){}await dbPut(id,new Blob([buf],{type:'application/pdf'}));const m=PM(),old=m[id]||{};m[id]=Object.assign({},old,{t:t,a:au,n:n,sz:f.size,at:old.at||Date.now(),del:0,gone:0});PS(m);o.remove();toast('اتضاف الكتاب');viewPdfLib()}
      catch(e){toast('المساحة مش كفاية أو التخزين مقفول')}};
  }catch(e){toast('الملف ده مش مفهوم أو تالف')}
};
window.pbEdit=function(id){
  const m=PM(),b=m[id];if(!b)return;
  const o=document.createElement('div');o.id='pbm';o.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:60;display:flex;align-items:flex-end';
  const inpS='width:100%;padding:13px;border-radius:14px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit;box-sizing:border-box;margin-top:8px';
  o.innerHTML='<div style="background:var(--card);color:var(--tx);width:100%;border-radius:24px 24px 0 0;padding:18px 18px max(18px,env(safe-area-inset-bottom))"><b style="font-size:17px">بيانات الكتاب</b><input id="pbe1" style="'+inpS+'" placeholder="اسم الكتاب"><input id="pbe2" style="'+inpS+'" placeholder="المؤلف (اختياري)"><button class="btn" id="pbeok">حفظ</button><button class="btn" style="background:var(--bg);color:var(--tx);border:1px solid var(--bd)" onclick="document.getElementById(Q).remove()">إلغاء</button></div>'.replace(/Q/g, "'pbm'");
  document.body.appendChild(o);
  document.getElementById('pbe1').value=b.t||'';
  document.getElementById('pbe2').value=b.a||'';
  document.getElementById('pbeok').onclick=()=>{
    const t=(document.getElementById('pbe1').value||'').trim()||b.t||'كتاب',au=(document.getElementById('pbe2').value||'').trim();
    try{const mm=PM();if(mm[id]){mm[id].t=t;mm[id].a=au;PS(mm)}}catch(e){}
    o.remove();toast('اتحفظ');viewPdfLib();
  };
};
window.pbRestoreBundled=async function(){
  try{const m=PM();(BMAN||[]).forEach(x=>{delete m[x.id]});PS(m)}catch(e){}
  SEED=null;try{await seedBundled()}catch(e){}
  viewPdfLib();
};
window.pbRemove=function(id){const m=PM(),b=m[id]||{};
  const o=document.createElement('div');o.id='pbm';o.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:60;display:flex;align-items:flex-end';
  o.innerHTML='<div style="background:var(--card);color:var(--tx);width:100%;border-radius:24px 24px 0 0;padding:18px 18px max(18px,env(safe-area-inset-bottom))"><b style="font-size:17px">شيل "'+esc(b.t||'')+'" من الجهاز؟</b><div style="font-size:13px;color:var(--mut);margin:8px 0;line-height:1.8">ده بيمسح نسخة الملف من الموبايل بس. مكان وقفتك والعلامات بتفضل محفوظة، ولو ضفت نفس الملف تاني هيرجع لمكانه.</div><button class="btn" style="background:#dc2626" onclick="pbRemoveDo(\''+id+'\')">شيله</button><button class="btn" style="background:var(--bg);color:var(--tx);border:1px solid var(--bd)" onclick="document.getElementById(\'pbm\').remove()">إلغاء</button></div>';
  document.body.appendChild(o)};
window.pbRemoveDo=async function(id){try{await dbDel(id);const m=PM();if(m[id]){m[id].gone=1;PS(m)}}catch(e){}const o=document.getElementById('pbm');if(o)o.remove();viewPdfLib()};
/* ---------------- reader ---------------- */
async function pbOpen(id){
  pbClose();
  const m=PM(),b=m[id];if(!b){go('books/pdf');return}
  try{$('ttl').textContent=b.t||'الكتب الكبيرة'}catch(e){}
  $('app').innerHTML='<div class="card" style="text-align:center;color:var(--mut);padding:28px">بفتح الكتاب…</div>';
  let blob=null;try{blob=await dbGet(id)}catch(e){}
  if(!blob){toast('الملف مش على الجهاز ده');go('books/pdf');return}
  try{await loadLib()}catch(e){$('app').innerHTML='<button class="back" onclick="go(\'books/pdf\')">'+BACK+'رجوع</button><div class="card" style="text-align:center;color:var(--mut)">محتاج نت مرة واحدة عشان قارئ الـ PDF يتحمل، بعدها بيشتغل أوفلاين.</div>';return}
  let doc;try{doc=await pdfjsLib.getDocument({data:new Uint8Array(await blob.arrayBuffer())}).promise}catch(e){$('app').innerHTML='<button class="back" onclick="go(\'books/pdf\')">'+BACK+'رجوع</button><div class="card" style="text-align:center;color:var(--mut)">الملف ده مش بيتفتح. شيله وضيفه تاني.</div>';return}
  const n=doc.numPages;let first=await doc.getPage(1);const vp1=first.getViewport({scale:1});
  let startAt=Math.min(n,Math.max(1,b.pos||1));
  try{const mir=POS()[id];if(mir&&mir.p>=1&&mir.p<=n&&mir.p!==startAt){startAt=mir.p;
    const mm2=PM();if(mm2[id]){mm2[id].pos=mir.p;PS(mm2)}}}catch(e){}
  R={id,doc,n,ratio:vp1.height/vp1.width,zoom:1,night:localStorage.getItem('pb_night')==='1',cur:startAt,els:[],active:new Map(),bm:(b.bm||[]).slice(),ch:(b.ch||[]).filter(x=>x&&x.t&&x.p).slice().sort((a,b)=>a.p-b.p)};
  POSSET(id,startAt);
  document.documentElement.classList.add('pbread');
  const bar='display:flex;align-items:center;gap:6px;background:var(--card);border:1px solid var(--bd);border-radius:16px;padding:7px 8px;margin:0 0 6px;box-shadow:var(--sh)';
  const bt='flex:none;min-width:38px;height:38px;border-radius:12px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit;font-size:16px;padding:0 8px';
  $('app').innerHTML='<style>html.pbread main{padding-left:8px;padding-right:8px}.pbpg{background:#fff;margin:0 auto 10px;box-shadow:0 2px 10px rgba(0,0,0,.18);position:relative;overflow:hidden}.pbpg canvas{display:block;width:100%;height:100%}.pbn .pbpg canvas{filter:invert(1) hue-rotate(180deg)}.pbn .pbpg{background:#111}</style>'
   +'<div style="font-size:14px;font-weight:700;margin:0 4px 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+esc(b.t||'')+'</div>'
   +'<div id="pbst" style="position:sticky;top:64px;z-index:4;background:var(--bg);padding:0 0 2px">'
   +'<div style="'+bar+'"><button id="pbpg" style="'+bt+';flex:1;font-size:14px" onclick="pbJump()"></button><button id="pbbm" style="'+bt+'" onclick="pbMark()" aria-label="علامة">☆</button><button style="'+bt+'" onclick="pbToc()" aria-label="الفهرس">☰</button><button style="'+bt+'" onclick="pbZoom(-.25)" aria-label="تصغير">−</button><button style="'+bt+'" onclick="pbZoom(.25)" aria-label="تكبير">＋</button><button id="pbnt" style="'+bt+'" onclick="pbNight()" aria-label="وضع الليل">🌙</button></div>'
   +'<div id="pbs" style="position:relative;height:24px;margin:2px 8px 10px;touch-action:none;cursor:pointer"><div style="position:absolute;left:0;right:0;top:9px;height:5px;border-radius:3px;background:var(--bd)"></div><div id="pbsf" style="position:absolute;right:0;top:9px;height:5px;border-radius:3px;background:var(--pr);width:0"></div><div id="pbsk" style="position:absolute;right:0;top:5px;width:14px;height:14px;border-radius:50%;background:var(--pr);margin-right:-7px;box-shadow:0 1px 4px rgba(0,0,0,.35)"></div></div></div>'
   +'<div id="pbw" style="overflow-x:auto;overflow-y:visible"><div id="pbp"></div></div>';
  buildPages();
  const sb=document.getElementById('pbs');
  if(sb){let drag=false;
    sb.addEventListener('pointerdown',e=>{drag=true;try{sb.setPointerCapture(e.pointerId)}catch(x){};pbSeek(e);e.preventDefault()});
    sb.addEventListener('pointermove',e=>{if(drag){pbSeek(e);e.preventDefault()}});
    sb.addEventListener('pointerup',e=>{drag=false;try{sb.releasePointerCapture(e.pointerId)}catch(x){}});
    sb.addEventListener('pointercancel',()=>{drag=false});}
  R.onScroll=()=>{if(R.raf)return;R.raf=requestAnimationFrame(()=>{R.raf=0;detect()})};window.addEventListener('scroll',R.onScroll,{passive:true});
  R.io=new IntersectionObserver(es=>{es.forEach(e=>{const i=+e.target.dataset.i;if(e.isIntersecting)renderPg(i);else dropPg(i)})},{rootMargin:'1400px 0px'});
  R.els.forEach(e=>R.io.observe(e));
  setNight();updUI();wlAsk();
  const goto=R.cur;requestAnimationFrame(()=>{scrollToPg(goto,true)});
  R.flush=()=>{try{
    POSSET(id,R.cur);
    const mm=PM(),e0=mm[id];if(!e0)return;
    const samePos=(e0.pos||1)===R.cur,sameBm=(e0.bm||[]).join(',')===R.bm.slice().sort((a,b)=>a-b).join(',');
    if(samePos&&sameBm)return;
    /* a page he actually reached is the newest truth on this device: save it and let it sync up.
       (only the seeded default position stays local-only until the first sync, so an old install's
       position in his Google account is not overwritten by a default page 1) */
    e0.pos=R.cur;e0.bm=R.bm.slice();
    if(!localStorage.getItem('hub_sync_at')&&e0.bundle&&!R.bm.length&&R.cur===1){
      KV['pb_meta']={v:JSON.stringify(mm),ts:1,d:0};kvSave();return;
    }
    PS(mm);
  }catch(e){}};
}
function pw(){const w=document.getElementById('pbw');return Math.max(200,(w?w.clientWidth:360)*R.zoom)}
function buildPages(){const p=document.getElementById('pbp');p.innerHTML='';R.els=[];const w=pw();p.style.width=w+'px';p.style.margin='0 auto';
  for(let i=1;i<=R.n;i++){const d=document.createElement('div');d.className='pbpg';d.dataset.i=i;d.style.width=w+'px';d.style.height=Math.round(w*R.ratio)+'px';p.appendChild(d);R.els.push(d)}}
async function renderPg(i){const el=R.els[i-1];if(!el||R.active.has(i))return;R.active.set(i,1);
  try{const pg=await R.doc.getPage(i);if(!R.els[i-1]||R.els[i-1]!==el||!el.isConnected){R.active.delete(i);return}
    const vp=pg.getViewport({scale:1}),w=pw(),sc=w/vp.width;let dpr=Math.min(window.devicePixelRatio||1,2);const px=vp.width*sc*dpr*vp.height*sc*dpr;if(px>5e6)dpr*=Math.sqrt(5e6/px);
    const v=pg.getViewport({scale:sc*dpr});const c=document.createElement('canvas');c.width=Math.floor(v.width);c.height=Math.floor(v.height);
    el.style.height=Math.round(w*vp.height/vp.width)+'px';
    await pg.render({canvasContext:c.getContext('2d'),viewport:v}).promise;
    if(R.active.get(i)===1){el.innerHTML='';el.appendChild(c);R.active.set(i,2)}
  }catch(e){R.active.delete(i)}}
function dropPg(i){const el=R.els[i-1];if(!el)return;R.active.delete(i);el.innerHTML=''}
function detect(){if(!R)return;const mid=window.innerHeight*0.35;let best=R.cur;
  const s=Math.max(0,R.cur-6),e=Math.min(R.n,R.cur+6);let found=false;
  for(let i=s;i<=e;i++){const r=R.els[i-1].getBoundingClientRect();if(r.top<=mid&&r.bottom>mid){best=i;found=true;break}}
  if(!found){for(let i=1;i<=R.n;i++){const r=R.els[i-1].getBoundingClientRect();if(r.bottom>mid){best=i;break}}}
  if(best!==R.cur){R.cur=best;POSSET(R.id,best);updUI();clearTimeout(R.st);R.st=setTimeout(()=>R.flush&&R.flush(),600)}}
function pbSeek(e){if(!R)return;const b=document.getElementById('pbs');if(!b)return;const r=b.getBoundingClientRect();
  const x=(e&&e.clientX!=null)?e.clientX:r.right;let f=(r.right-x)/Math.max(1,r.width);f=Math.min(1,Math.max(0,f));
  const p=Math.round(1+f*(R.n-1));scrollToPg(p,true);if(R.flush)R.flush();}
window.pbSeek=pbSeek;
function updUI(){const b=document.getElementById('pbpg');if(b)b.textContent='صفحة '+nfa(R.cur)+' من '+nfa(R.n);
  try{const pc=Math.round(R.cur*100/Math.max(1,R.n)),f=document.getElementById('pbsf'),k=document.getElementById('pbsk');
    if(f)f.style.width=pc+'%';if(k)k.style.right=pc+'%'}catch(e){}const k=document.getElementById('pbbm');if(k){const on=R.bm.indexOf(R.cur)>=0;k.textContent=on?'★':'☆';k.style.color=on?'#f59e0b':''}}
function scrollToPg(i,instant){i=Math.min(R.n,Math.max(1,i));const el=R.els[i-1];if(!el)return;const top=el.getBoundingClientRect().top+window.scrollY-120;window.scrollTo({top:Math.max(0,top),behavior:instant?'auto':'smooth'});R.cur=i;POSSET(R.id,i);updUI()}
window.pbJump=function(){if(!R)return;const o=document.createElement('div');o.id='pbm';o.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:60;display:flex;align-items:flex-end';
  const bm=R.bm.slice().sort((a,b)=>a-b);
  o.innerHTML='<div style="background:var(--card);color:var(--tx);width:100%;border-radius:24px 24px 0 0;padding:18px 18px max(18px,env(safe-area-inset-bottom));max-height:80vh;overflow:auto"><b style="font-size:17px">روح لصفحة</b><div style="display:flex;gap:8px;margin-top:10px"><input id="pbj" type="number" inputmode="numeric" min="1" max="'+R.n+'" placeholder="رقم من 1 إلى '+R.n+'" style="flex:1;padding:13px;border-radius:14px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit;box-sizing:border-box"><button class="btn" style="margin:0;width:auto;padding:0 22px" onclick="pbJumpGo()">روح</button></div>'
   +(bm.length?'<div style="margin-top:14px;font-size:13px;color:var(--mut)">علاماتك</div>'+bm.map(p=>'<button onclick="pbGo('+p+')" style="display:block;width:100%;text-align:right;margin-top:8px;padding:12px;border-radius:14px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit">★ صفحة '+nfa(p)+'</button>').join(''):'')+'</div>';
  o.onclick=e=>{if(e.target===o)o.remove()};document.body.appendChild(o);setTimeout(()=>{const j=document.getElementById('pbj');if(j)j.focus()},50)};
window.pbJumpGo=function(){const v=+document.getElementById('pbj').value;if(!(v>=1&&v<=R.n)){toast('رقم صفحة غلط');return}pbGo(v)};
window.pbGo=function(p){const o=document.getElementById('pbm');if(o)o.remove();if(R)scrollToPg(p,true);if(R)R.flush&&R.flush()};
window.pbMark=function(){if(!R)return;const i=R.bm.indexOf(R.cur);if(i>=0)R.bm.splice(i,1);else R.bm.push(R.cur);try{const m=PM();if(m[R.id]){m[R.id].bm=R.bm.slice();PS(m)}}catch(e){}updUI();toast(i>=0?'اتشالت العلامة':'اتحطت علامة')};
window.pbZoom=function(d){if(!R)return;const z=Math.min(3,Math.max(.75,Math.round((R.zoom+d)*100)/100));if(z===R.zoom)return;const cur=R.cur;R.zoom=z;R.active.clear();buildPages();R.els.forEach(e=>R.io.observe(e));requestAnimationFrame(()=>scrollToPg(cur,true))};
function setNight(){const p=document.getElementById('pbp');if(p)p.classList.toggle('pbn',!!R.night);const b=document.getElementById('pbnt');if(b)b.textContent=R.night?'☀️':'🌙'}
window.pbNight=function(){if(!R)return;R.night=!R.night;try{localStorage.setItem('pb_night',R.night?'1':'0')}catch(e){}setNight()};
function pbChSave(){try{const m=PM();if(m[R.id]){m[R.id].ch=R.ch.slice();PS(m)}}catch(e){}}
window.pbToc=async function(){if(!R)return;let ol=null;try{ol=await R.doc.getOutline()}catch(e){}
  const flat=[];if(ol&&ol.length){const walk=(a,d)=>a.forEach(x=>{flat.push({t:x.title,d:d,dest:x.dest});if(x.items&&x.items.length&&d<2)walk(x.items,d+1)});walk(ol,0)}
  window._pbToc=flat;
  const ch=(R.ch||[]).slice().sort((a,b)=>a.p-b.p),bm=(R.bm||[]).slice().sort((a,b)=>a-b);
  let here=-1;ch.forEach((x,i)=>{if(x.p<=R.cur)here=i});
  const old=document.getElementById('pbm');if(old)old.remove();
  const o=document.createElement('div');o.id='pbm';o.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:60;display:flex;align-items:flex-end';
  const row='display:flex;align-items:center;gap:8px;margin-top:8px';
  const bt2='flex:1;min-width:0;text-align:right;padding:12px;border-radius:14px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
  const lbl='margin-top:16px;font-size:13px;color:var(--mut)';
  let h='<b style="font-size:17px">الفهرس</b><div style="font-size:12px;color:var(--mut);margin-top:4px">إنت عند صفحة '+nfa(R.cur)+' من '+nfa(R.n)+'</div>';
  h+='<div style="'+row+'"><input id="pbct" maxlength="40" placeholder="اسم الفصل عند الصفحة دي" style="flex:1;min-width:0;padding:12px;border-radius:14px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit;font-size:14px;box-sizing:border-box"><button class="btn" style="margin:0;width:auto;padding:0 16px;font-size:14px" onclick="pbChAdd()">＋ ضيف</button></div>';
  if(ch.length){h+='<div style="'+lbl+'">فصولك</div>'+ch.map((x,i)=>'<div style="'+row+'"><button onclick="pbGo('+x.p+')" style="'+bt2+(i===here?';border-color:var(--pr)':'')+'">'+esc(x.t)+'<span style="color:var(--mut);font-size:12px"> · صفحة '+nfa(x.p)+(i===here?' · إنت هنا':'')+'</span></button><button onclick="pbChDel('+i+')" aria-label="امسح الفصل" style="flex:none;width:40px;height:40px;border-radius:12px;border:1px solid var(--bd);background:var(--bg);color:#dc2626;font:inherit">✕</button></div>').join('')}
  if(flat.length){h+='<div style="'+lbl+'">فهرس الكتاب</div>'+flat.slice(0,300).map((x,i)=>'<button onclick="pbTocGo('+i+')" style="display:block;width:100%;text-align:right;margin-top:8px;padding:11px 12px;padding-right:'+(12+x.d*16)+'px;border-radius:14px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit;font-size:14px">'+esc(x.t)+'</button>').join('')}
  if(bm.length){h+='<div style="'+lbl+'">علاماتك</div>'+bm.map(p=>'<button onclick="pbGo('+p+')" style="display:block;width:100%;text-align:right;margin-top:8px;padding:11px 12px;border-radius:14px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit;font-size:14px">★ صفحة '+nfa(p)+'</button>').join('')}
  if(!ch.length&&!flat.length)h+='<div style="font-size:12px;color:var(--mut);margin-top:10px;line-height:1.9">الكتاب ده مفيهوش فهرس جاهز. اكتب اسم الفصل فوق ودوس ضيف وهو هيتحفظ على الصفحة اللي إنت واقف عليها، ويفضل معاك بعد أي تحديث أو تنزيل تاني.</div>';
  o.innerHTML='<div style="background:var(--card);color:var(--tx);width:100%;border-radius:24px 24px 0 0;padding:18px;max-height:82vh;overflow:auto">'+h+'</div>';
  o.onclick=e=>{if(e.target===o)o.remove()};document.body.appendChild(o)};
window.pbChAdd=function(){if(!R)return;const el=document.getElementById('pbct');const t=((el&&el.value)||'').trim();if(!t){toast('اكتب اسم الفصل الأول');if(el)el.focus();return}
  const ch=(R.ch||[]).slice(),i=ch.findIndex(x=>x.p===R.cur);
  if(i>=0)ch[i]={t:t,p:R.cur};else ch.push({t:t,p:R.cur});
  ch.sort((a,b)=>a.p-b.p);R.ch=ch;pbChSave();pbToc()};
window.pbChDel=function(i){if(!R||!R.ch||!R.ch[i])return;const t=R.ch[i].t;R.ch.splice(i,1);pbChSave();pbToc();toast('اتشال "'+t+'"')};
window.pbTocGo=async function(i){const x=(window._pbToc||[])[i];if(!x||!R)return;try{let d=x.dest;if(typeof d==='string')d=await R.doc.getDestination(d);const idx=await R.doc.getPageIndex(d[0]);pbGo(idx+1)}catch(e){toast('مقدرتش أوصل للصفحة دي')}};
})();
