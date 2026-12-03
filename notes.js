/* Quick notes module: fast capture inbox. Key: n_notes (array of notes, soft-deleted). */
const nAll=()=>{try{return JSON.parse(kvGet('n_notes')||'[]')}catch(e){return[]}};
const nSave=a=>kvSet('n_notes',JSON.stringify(a));
let nQ='';
window.viewNotes=function(){$('ttl').textContent='أفكار';const all=nAll().filter(x=>!x.x);
 const q=nQ.trim().toLowerCase();
 let list=all.slice().sort((a,b)=>(b.pin?1:0)-(a.pin?1:0)||b.at-a.at);
 if(q)list=list.filter(x=>((x.body||'')+' '+(x.tag||'')).toLowerCase().indexOf(q)>=0);
 let h='<h2 style="margin:2px 2px 10px">أفكار</h2>';
 h+='<div class="card" style="padding:12px"><textarea id="nb" maxlength="1200" placeholder="اكتب أي فكرة، ملاحظة، أو حاجة لازم تعملها..." style="width:100%;box-sizing:border-box;min-height:74px;padding:12px;border-radius:14px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit;resize:vertical"></textarea><div style="display:flex;gap:8px;margin-top:8px;align-items:center"><input id="nt" maxlength="18" placeholder="تصنيف (اختياري)" style="flex:1;padding:11px;border-radius:12px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit;font-size:14px"><button class="btn" style="width:auto;padding:11px 20px;margin:0" onclick="nAdd()">حفظ</button></div></div>';
 h+='<input id="nq" value="'+esc(nQ)+'" oninput="nQ=this.value;viewNotes()" placeholder="بحث في الأفكار" style="width:100%;box-sizing:border-box;padding:12px;border-radius:14px;border:1px solid var(--bd);background:var(--card);color:var(--tx);font:inherit;margin:12px 0">';
 if(!list.length){h+='<div class="card" style="text-align:center;color:var(--mut)">'+(q?'مفيش نتيجة للبحث':'مفيش أفكار لسه. أول فكرة تكتبها هنا هتتزامن مع حسابك.')+'</div>'}
 else h+=list.map(x=>'<div class="card" style="padding:12px"><div style="display:flex;gap:8px;align-items:flex-start"><div style="flex:1;min-width:0"><div style="white-space:pre-wrap;font-size:15px;line-height:1.55">'+esc(x.body)+'</div><div style="font-size:11px;color:var(--mut);margin-top:6px">'+new Date(x.at).toLocaleString('ar-EG',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})+(x.tag?' · '+esc(x.tag):'')+'</div></div><div style="display:flex;flex-direction:column;gap:6px"><button onclick="nPin(\''+x.id+'\')" style="background:none;border:0;font-size:16px;color:'+(x.pin?'#f59e0b':'var(--mut)')+'">'+(x.pin?'★':'☆')+'</button><button onclick="nCopy(\''+x.id+'\')" style="background:none;border:0;font-size:14px;color:var(--mut)">⧉</button><button onclick="nDel(\''+x.id+'\')" style="background:none;border:0;font-size:16px;color:var(--mut)">✕</button></div></div></div>').join('');
 h+='<div style="font-size:12px;color:var(--mut);padding:0 6px 20px">الحذف بيخفي الفكرة من هنا بس (مش بيمسحها نهائي)، والنسخة الاحتياطية موجودة في تاب Hub بالشيت.</div>';
 $('app').innerHTML=h};
window.nAdd=function(){const b=($('nb').value||'').trim();if(!b){toast('اكتب حاجة الأول');return}const t=($('nt').value||'').trim();
 const a=nAll();a.push({id:Math.random().toString(36).slice(2,9),body:b,tag:t,at:Date.now()});nSave(a);toast('اتحفظت');viewNotes()};
window.nPin=function(id){const a=nAll().map(x=>x.id===id?Object.assign({},x,{pin:!x.pin}):x);nSave(a);viewNotes()};
window.nDel=function(id){if(!confirm('تحذف الفكرة دي؟ (هتفضل في النسخة الاحتياطية)'))return;const a=nAll().map(x=>x.id===id?Object.assign({},x,{x:1,xat:Date.now()}):x);nSave(a);toast('اتشالت');viewNotes()};
window.nCopy=function(id){const x=nAll().find(y=>y.id===id);if(!x)return;try{navigator.clipboard.writeText(x.body).then(()=>toast('اتنسخت'),()=>toast('مش قادر أنسخ'))}catch(e){toast('مش قادر أنسخ')}};
