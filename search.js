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
