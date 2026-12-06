/* Flashcards with spaced repetition (SM-2 lite). Keys: k_decks, k_cards, k_stat. */
const cnf=n=>{try{return Number(n||0).toLocaleString('ar-EG',{maximumFractionDigits:1})}catch(e){return String(n||0)}};
const kD=()=>{try{return JSON.parse(kvGet('k_decks')||'[]')}catch(e){return[]}};
const kC=()=>{try{return JSON.parse(kvGet('k_cards')||'[]')}catch(e){return[]}};
const kSD=a=>kvSet('k_decks',JSON.stringify(a));
const kSC=a=>kvSet('k_cards',JSON.stringify(a));
const kToday=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const kDue=c=>!c.due||c.due<=kToday();
let kRev=null,kShow=false,kDeck=null;
function kInp(v,p,id){return '<input '+(id?'id="'+id+'" ':'')+'maxlength="600" placeholder="'+p+'" value="'+esc(v||'')+'" style="width:100%;box-sizing:border-box;padding:13px;border-radius:14px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit;margin-bottom:10px">'}
function kSheet(inner){const o=document.createElement('div');o.id='ksh';o.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:60;display:flex;align-items:flex-end';o.onclick=e=>{if(e.target===o)o.remove()};o.innerHTML='<div style="background:var(--card);color:var(--tx);width:100%;border-radius:24px 24px 0 0;padding:18px 18px max(18px,env(safe-area-inset-bottom));max-height:90vh;overflow:auto">'+inner+'</div>';document.body.appendChild(o);return o}
window.kNewDeck=function(){kSheet('<h3 style="margin:0 0 12px">كروت جديدة</h3>'+kInp('','اسم المجموعة (مثلاً: تفاضل)',"kdn")+'<button class="btn" onclick="kSaveDeck()">حفظ</button>')};
window.kSaveDeck=function(){const n=($('kdn').value||'').trim();if(!n){toast('اكتب اسم المجموعة');return}const a=kD();a.push({id:Math.random().toString(36).slice(2,8),n,at:Date.now()});kSD(a);const o=$('ksh');if(o)o.remove();viewCards()};
window.kAddCard=function(did){kDeck=did;kSheet('<h3 style="margin:0 0 12px">كارت جديد</h3>'+kInp('','السؤال أو الوجه الأمامي',"kcf")+kInp('','الإجابة أو الوجه الخلفي',"kcb")+'<button class="btn" onclick="kSaveCard()">حفظ</button>')};
window.kSaveCard=function(){const f=($('kcf').value||'').trim(),b=($('kcb').value||'').trim();if(!f||!b){toast('اكتب السؤال والإجابة');return}const a=kC();a.push({id:Math.random().toString(36).slice(2,9),did:kDeck,f,b,ef:2.5,iv:0,reps:0,lapses:0,due:kToday(),at:Date.now()});kSC(a);const o=$('ksh');if(o)o.remove();toast('اتضاف');viewCards(kDeck)};
window.kDelCard=function(id){if(!confirm('تحذف الكارت؟'))return;const a=kC().map(x=>x.id===id?Object.assign({},x,{x:1}):x);kSC(a);viewCards(kDeck)};
window.kDelDeck=function(id){if(!confirm('تحذف المجموعة كلها بكراتها؟'))return;kSD(kD().map(x=>x.id===id?Object.assign({},x,{x:1}):x));kSC(kC().map(x=>x.did===id?Object.assign({},x,{x:1}):x));viewCards()};
window.kStart=function(did){const due=kC().filter(c=>!c.x&&c.did===did&&kDue(c));if(!due.length){toast('مفيش كروت مستحقة النهاردة');return}kRev={ids:due.map(c=>c.id),i:0};kShow=false;viewCards(did)};
window.kShowAns=function(){kShow=true;viewCards(kDeck)};
window.kGrade=function(q){const c=kC().find(x=>x.id===kRev.ids[kRev.i]);if(!c)return;const now=kC();const i=now.findIndex(x=>x.id===c.id);let ef=c.ef||2.5,iv=c.iv||0,reps=c.reps||0,lap=c.lapses||0;
 if(q<2){reps=0;iv=0;lap++;}else{reps++;iv=reps===1?1:reps===2?3:Math.max(1,Math.round(iv*ef));ef=Math.min(2.8,Math.max(1.3,ef+(0.1-(3-q)*(0.08+(3-q)*0.02))));}
 const d=new Date();d.setDate(d.getDate()+iv);const due=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
 now[i]=Object.assign({},c,{ef,iv,reps,lapses:lap,due,last:kToday()});kSC(now);
 let st={};try{st=JSON.parse(kvGet('k_stat')||'{}')}catch(e){}st[kToday()]=(st[kToday()]||0)+1;kvSet('k_stat',JSON.stringify(st));
 kRev.i++;kShow=false;if(kRev.i>=kRev.ids.length){toast('خلصت المراجعة');kRev=null}viewCards(kDeck)};
window.viewCards=function(id){$('ttl').textContent='كروت';const decks=kD().filter(x=>!x.x),cards=kC().filter(x=>!x.x);
 let h='<h2 style="margin:2px 2px 10px">كروت</h2>';
 if(kRev){const cid=kRev.ids[kRev.i],c=cards.find(x=>x.id===cid);
  if(!c){kRev=null;return viewCards(id)}
  h+='<div class="card" style="text-align:center;padding:18px"><div style="font-size:12px;color:var(--mut)">'+(kRev.i+1)+' من '+kRev.ids.length+'</div><div style="font-size:19px;font-weight:700;line-height:1.6;margin:16px 0;white-space:pre-wrap">'+esc(c.f)+'</div>'+
  (kShow?'<div style="height:1px;background:var(--bd);margin:12px 0"></div><div style="font-size:17px;line-height:1.7;white-space:pre-wrap;color:var(--tx)">'+esc(c.b)+'</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:18px"><button class="btn s" style="margin:0;background:#fee2e2;color:#991b1b;border:0" onclick="kGrade(0)">تاني</button><button class="btn s" style="margin:0;background:#fef3c7;color:#92400e;border:0" onclick="kGrade(1)">صعب</button><button class="btn s" style="margin:0;background:#d1fae5;color:#065f46;border:0" onclick="kGrade(2)">كويس</button><button class="btn s" style="margin:0;background:#dbeafe;color:#1e40af;border:0" onclick="kGrade(3)">سهل</button></div>':'<button class="btn" style="margin-top:16px" onclick="kShowAns()">اظهر الإجابة</button>')+
  '<button class="btn s" style="margin-top:10px" onclick="kRev=null;viewCards(\''+(id||'')+'\')">إيقاف</button></div>';
  $('app').innerHTML=h;return}
 if(!id){
  const dueAll=cards.filter(kDue).length,todayN=(()=>{try{return JSON.parse(kvGet('k_stat')||'{}')[kToday()]||0}catch(e){return 0}})();
  h+='<div class="card" style="background:linear-gradient(135deg,#7c3aed,#2563eb);color:#fff;border:0"><div style="display:flex;justify-content:space-between"><div><div style="font-size:12px;opacity:.9">مستحق النهاردة</div><b style="font-size:26px">'+cnf(dueAll)+'</b></div><div style="text-align:left"><div style="font-size:12px;opacity:.9">راجعت النهاردة</div><b style="font-size:26px">'+cnf(todayN)+'</b></div></div></div>';
  if(!decks.length)h+='<div class="card" style="text-align:center;color:var(--mut)">مفيش مجموعات. اعمل مجموعة لكل مادة، وحط فيها الأسئلة اللي بتتلخبط فيها.</div>';
  h+=decks.map(d=>{const cs=cards.filter(c=>c.did===d.id),due=cs.filter(kDue).length;return '<div class="card" style="padding:13px;margin:9px 0"><div style="display:flex;align-items:center;gap:10px"><div style="flex:1;min-width:0" onclick="viewCards(\''+d.id+'\')"><b style="font-size:16px">'+esc(d.n)+'</b><div style="font-size:12px;color:var(--mut);margin-top:3px">'+cnf(cs.length)+' كارت · '+cnf(due)+' مستحق</div></div>'+(due?'<button class="btn s" style="margin:0;width:auto;padding:9px 16px" onclick="kStart(\''+d.id+'\')">راجع</button>':'<span style="font-size:12px;color:var(--mut)">خلصت</span>')+'</div></div>'}).join('');
  {let st={};try{st=JSON.parse(kvGet('k_stat')||'{}')}catch(e){}
   const days=[];for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);const kk=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');days.push({kk,d,n:+(st[kk]||0)})}
   const mx=Math.max(1,...days.map(x=>x.n)),tot=days.reduce((a,x)=>a+x.n,0);
   const fc=[];for(let i=0;i<7;i++){const d=new Date();d.setDate(d.getDate()+i);const kk=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');fc.push({d,n:cards.filter(c=>i===0?kDue(c):c.due===kk).length})}
   if(tot||cards.length)h+='<div class="card"><div style="display:flex;justify-content:space-between;align-items:baseline"><b style="font-size:14px">مراجعات آخر ٧ أيام</b><span style="font-size:12px;color:var(--mut)">'+cnf(tot)+' مراجعة</span></div><div style="display:flex;align-items:flex-end;gap:6px;height:56px;margin-top:10px;direction:ltr">'+days.map(x=>'<div style="flex:1;text-align:center"><div title="'+x.n+'" style="height:'+Math.max(3,x.n/mx*46)+'px;background:'+(x.n?'linear-gradient(180deg,#7c3aed,#2563eb)':'var(--bd)')+';border-radius:6px"></div><div style="font-size:9px;color:var(--mut);margin-top:3px">'+cnf(x.d.getDate())+'</div></div>').join('')+'</div><div style="font-size:12px;color:var(--mut);margin-top:12px">'+(fc.some(x=>x.n)?'الجاي: '+fc.map((x,i)=>x.n?(['اليوم','بكرة','بعد بكرة','بعد ٣ أيام','بعد ٤ أيام','بعد ٥ أيام','بعد ٦ أيام'][i]+' '+cnf(x.n)):'').filter(Boolean).join(' · '):'مفيش كروت مستحقة الأسبوع ده')+'</div></div>';
  }
  h+='<button class="btn" onclick="kNewDeck()">+ مجموعة جديدة</button>';
  h+='<div style="font-size:12px;color:var(--mut);padding:0 6px 20px">التكرار المتباعد: الكارت اللي بتجاوب عليه كويس بيرجع بعد فترة أطول، واللي بتغلط فيه بيرجع بكرة. ده مبني على نفس منطق أنظمة المراجعة المتباعدة.</div>';
  $('app').innerHTML=h;return}
 const d=decks.find(x=>x.id===id);if(!d)return viewCards();
 const cs=cards.filter(c=>c.did===id);const due=cs.filter(kDue).length;
 h+='<div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px"><b style="font-size:19px">'+esc(d.n)+'</b><span style="font-size:13px;color:var(--mut)">'+cnf(cs.length)+' كارت</span></div>';
 h+='<div style="display:flex;gap:8px;margin-bottom:12px">'+(due?'<button class="btn" style="margin:0;flex:1" onclick="kStart(\''+id+'\')">راجع '+cnf(due)+' كارت</button>':'<div style="flex:1;font-size:13px;color:var(--mut);display:flex;align-items:center">مفيش كروت مستحقة النهاردة ✓</div>')+'<button class="btn s" style="margin:0;width:auto;padding:12px 16px" onclick="kAddCard(\''+id+'\')">+ كارت</button><button class="btn s" style="margin:0;width:auto;padding:12px 14px" onclick="kAddBulk(\''+id+'\')">+ دفعة</button></div>';
 h+=cs.length?cs.map(c=>'<div class="card" style="padding:11px 12px;margin:8px 0"><div style="display:flex;gap:10px;align-items:flex-start"><div style="flex:1;min-width:0"><b style="font-size:14px">'+esc(c.f)+'</b><div style="font-size:12px;color:var(--mut);margin-top:3px;white-space:pre-wrap">'+esc(c.b.slice(0,90))+(c.b.length>90?'…':'')+'</div><div style="font-size:11px;color:var(--mut);margin-top:4px">'+(kDue(c)?'مستحق النهاردة':'المراجعة: '+(typeof dfmt==='function'?dfmt(c.due):c.due))+' · قوة '+cnf(Math.round((c.ef||2.5)*10)/10)+'</div></div><button onclick="kDelCard(\''+c.id+'\')" style="background:none;border:0;color:var(--mut);font-size:16px">✕</button></div></div>').join(''):'<div class="card" style="text-align:center;color:var(--mut)">المجموعة فاضية. ضيف أول كارت.</div>';
 h+='<button class="btn s" style="margin-top:14px" onclick="kDelDeck(\''+id+'\')">حذف المجموعة</button>';
 $('app').innerHTML=h};

window.kAddBulk=function(did){kDeck=did;kSheet('<h3 style="margin:0 0 8px">إضافة كروت دفعة واحدة</h3><p style="font-size:13px;color:var(--mut);margin:0 0 10px">كل سطر كارت: السؤال | الإجابة. مثال:<br>عاصمة فرنسا | باريس</p><textarea id="kbk" placeholder="سؤال | جواب" style="width:100%;box-sizing:border-box;min-height:160px;padding:12px;border-radius:14px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit;font-size:14px"></textarea><button class="btn" style="margin-top:10px" onclick="kSaveBulk()">حفظ الكروت</button>')};
window.kSaveBulk=function(){const t=($('kbk').value||'');const lines=t.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);if(!lines.length){toast('اكتب سطر على الأقل');return}
 const a=kC(),k=kToday(),bad=[];let n=0;
 lines.forEach(l=>{const p=l.split(/\s*\|\s*|\t|\s+[-–—]\s+/);if(p.length<2){bad.push(l);return}const f=p[0].trim(),b=p.slice(1).join(' ').trim();if(!f||!b){bad.push(l);return}a.push({id:Math.random().toString(36).slice(2,9),did:kDeck,f:f.slice(0,600),b:b.slice(0,600),ef:2.5,iv:0,reps:0,lapses:0,due:k,at:Date.now()});n++});
 if(n){kSC(a);const o=$('ksh');if(o)o.remove();viewCards(kDeck);toast('اتضاف '+cnf(n)+' كارت'+(bad.length?' · '+cnf(bad.length)+' سطر مش مفهوم':''))}else toast('مفيش سطر بالشكل الصح (سؤال | جواب)')};
