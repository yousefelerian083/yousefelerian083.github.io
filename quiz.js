/* Quizzes for the books. Questions test understanding and application, not memorising wording.
   Bank: QZ['<bookId>:<chapterIndex>'] = [{q, o:[4 options], a:correct index, e:explanation, t:topic label}]
   Results kept in KV "q_res" = [{b,ci,sc,tot,at,weak:[]}] (last 60). */
(function(){
const KEY='q_res';
const qRes=()=>{try{const a=JSON.parse(kvGet(KEY)||'[]');return Array.isArray(a)?a:[]}catch(e){return[]}};
const qSave=a=>kvSet(KEY,JSON.stringify(a.slice(-60)));
window.qzBank=function(b,ci){const k=b+':'+ci;return (window.QZ&&QZ[k])||[]};
window.qzBest=function(b,ci){const r=qRes().filter(x=>x.b===b&&String(x.ci)===String(ci));if(!r.length)return null;return r.reduce((m,x)=>x.sc/x.tot>m.sc/m.tot?x:m)};
window.qzCount=function(b){let n=0;if(!window.QZ)return 0;Object.keys(QZ).forEach(k=>{if(k.indexOf(b+':')===0)n+=QZ[k].length});return n};
function shuffle(a){const r=a.slice();for(let i=r.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));const t=r[i];r[i]=r[j];r[j]=t}return r}
let QS=null;
window.qzStart=function(b,ci){
  const k=BOOKS.find(x=>x.id===b);if(!k)return go('books');
  let qs=[];
  if(ci==='all'||ci===null||ci===undefined){
    k.chapters.forEach((c,i)=>{const bank=qzBank(b,i);if(!bank.length)return;shuffle(bank).slice(0,2).forEach(q=>qs.push(Object.assign({},q,{ch:i,chT:c.t})))});
    qs=shuffle(qs).slice(0,14);
  }else{
    const i=+ci,c=k.chapters[i];if(!c)return go('books/'+b);
    qs=shuffle(qzBank(b,i)).map(q=>Object.assign({},q,{ch:i,chT:c.t}));
  }
  if(!qs.length){toast('الاختبار ده لسه بيتجهّز');return}
  qs.forEach(q=>{const idx=q.o.map((o,i)=>({o:o,i:i}));q._sh=shuffle(idx)});
  QS={b:b,ci:(ci==='all'||ci===null||ci===undefined)?'all':+ci,title:k.title,qs:qs,i:0,ans:[],rev:false};
  qzRender();
};
window.qzRender=function(){
  if(!QS)return go('books');
  const bId=QS.b,back=QS.ci==='all'?('books/'+bId):('books/'+bId+'/'+QS.ci);
  $('ttl').textContent='اختبار';
  let h='<button class="back" onclick="go(\''+back+'\')">'+BACK+'رجوع</button>';
  if(QS.rev){h+=qzResult();$('app').innerHTML=h;return}
  const q=QS.qs[QS.i],n=QS.qs.length,pct=Math.round(QS.i/n*100);
  h+='<div style="display:flex;justify-content:space-between;font-size:12px;color:var(--mut);margin:4px 4px 6px"><span>'+esc(QS.ci==='all'?'اختبار الكتاب':('اختبار: '+q.chT))+'</span><span>'+(QS.i+1).toLocaleString('ar-EG')+' / '+n.toLocaleString('ar-EG')+'</span></div>'
   +'<div class="bar" style="margin:0 0 14px"><i style="width:'+pct+'%"></i></div>'
   +'<div class="card" style="padding:16px"><b style="font-size:16px;line-height:1.7;display:block">'+esc(q.q)+'</b>'
   +q._sh.map((op,ii)=>{const sel=QS.ans[QS.i]===op.i;return '<button onclick="qzPick('+op.i+')" style="display:block;width:100%;text-align:right;margin:9px 0 0;padding:13px 14px;border-radius:14px;font:inherit;font-size:14px;line-height:1.6;cursor:pointer;background:'+(sel?'var(--pr)':'var(--bg)')+';color:'+(sel?'#fff':'var(--tx)')+';border:1px solid '+(sel?'var(--pr)':'var(--bd)')+'">'+esc(op.o)+'</button>'}).join('')
   +'</div>';
  const last=QS.i===n-1;
  h+='<button class="btn" style="margin-top:14px;'+(QS.ans[QS.i]===undefined?'opacity:.5':'')+'" onclick="qzNext()">'+(last?'شوف النتيجة':'السؤال اللي بعده')+'</button>';
  if(QS.i>0)h+='<button class="btn s" style="background:var(--card);color:var(--tx);box-shadow:none;border:1px solid var(--bd)" onclick="qzBack()">السؤال السابق</button>';
  $('app').innerHTML=h;
};
window.qzPick=function(i){if(!QS||QS.rev)return;QS.ans[QS.i]=i;hap(8);qzRender()};
window.qzNext=function(){if(!QS)return;if(QS.ans[QS.i]===undefined){toast('اختار إجابة الأول');return}
  if(QS.i<QS.qs.length-1){QS.i++;qzRender()}else{QS.rev=true;qzFinish();qzRender()}};
window.qzBack=function(){if(QS&&QS.i>0){QS.i--;qzRender()}};
/* retry only the questions answered wrong; the session is marked so results stay honest */
window.qzWrong=function(){
  if(!QS)return;
  const wrong=QS.qs.filter((q,i)=>QS.ans[i]!==q.a);
  if(!wrong.length){toast('مفيش أسئلة غلط');return}
  const p=QS;
  QS={b:p.b,ci:p.ci,title:p.title,qs:wrong.map(q=>Object.assign({},q)),i:0,ans:[],rev:false,retry:true};
  qzRender();
};
function qzFinish(){
  let sc=0;const byCh={};
  QS.qs.forEach((q,i)=>{const ok=QS.ans[i]===q.a;if(ok)sc++;
    const t=q.chT||('درس '+(q.ch+1));byCh[t]=byCh[t]||{ok:0,n:0};byCh[t].n++;if(ok)byCh[t].ok++});
  const weak=Object.keys(byCh).filter(t=>byCh[t].ok/byCh[t].n<0.6);
  QS.sc=sc;
  const all=qRes();all.push({b:QS.b,ci:QS.ci,sc:sc,tot:QS.qs.length,at:Date.now(),weak:weak,retry:QS.retry?1:0});qSave(all);
  hap([15,30,15]);
}
function qzResult(){
  const n=QS.qs.length,sc=QS.sc,pct=Math.round(sc/n*100);
  const byCh={};QS.qs.forEach((q,i)=>{const ok=QS.ans[i]===q.a;const t=q.chT||('درس '+(q.ch+1));byCh[t]=byCh[t]||{ok:0,n:0};byCh[t].n++;if(ok)byCh[t].ok++});
  const weak=Object.keys(byCh).filter(t=>byCh[t].ok/byCh[t].n<0.6);
  const col=pct>=85?'#059669':pct>=60?'#d97706':'#dc2626';
  const msg=pct>=85?'فاهم كويس. جرّب اختبار الكتاب كله.':pct>=60?'أساس كويس، راجع المواضيع الضعيفة تحت.':'محتاج ترجع للدروس دي تاني، وبعدها أعد الاختبار.';
  let h='<div class="card" style="text-align:center;padding:20px"><div style="font-size:12px;color:var(--mut)">نتيجتك</div><b style="font-size:40px;display:block;line-height:1.2;color:'+col+'">'+sc.toLocaleString('ar-EG')+' من '+n.toLocaleString('ar-EG')+'</b><div style="font-size:13px;color:var(--mut);margin-top:2px">'+pct.toLocaleString('ar-EG')+'% · '+esc(msg)+'</div></div>';
  if(weak.length)h+='<div class="card" style="border:1px solid #f59e0b"><b>مواضيع تراجعها</b><ul style="margin:8px 0 0;padding-inline-start:18px;line-height:1.9;font-size:14px">'+weak.map(t=>'<li>'+esc(t)+' — '+byCh[t].ok.toLocaleString('ar-EG')+'/'+byCh[t].n.toLocaleString('ar-EG')+'</li>').join('')+'</ul></div>';
  else h+='<div class="card" style="border:1px solid #059669;font-size:14px">مفيش موضوع ضعيف واضح. كل درس جبت فيه فوق النص.</div>';
  h+='<div class="card"><b>المراجعة</b>'+QS.qs.map((q,i)=>{const ok=QS.ans[i]===q.a;const chosen=q._sh.find(o=>o.i===QS.ans[i]);const right=q._sh.find(o=>o.i===q.a);
    return '<div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--bd)"><div style="font-size:14px;line-height:1.7"><b>'+(i+1).toLocaleString('ar-EG')+'.</b> '+esc(q.q)+'</div>'
    +'<div style="font-size:13px;margin-top:6px;color:'+(ok?'#059669':'#dc2626')+'">'+(ok?'✓ إجابتك صح':'✗ إجابتك: '+esc(chosen?chosen.o:'—'))+'</div>'
    +(ok?'':'<div style="font-size:13px;margin-top:4px;color:#059669">الصح: '+esc(right?right.o:'')+'</div>')
    +'<div style="font-size:13px;color:var(--mut);margin-top:6px;line-height:1.7">'+esc(q.e||'')+'</div></div>'}).join('')+'</div>';
  const wn=QS.qs.filter((q,i)=>QS.ans[i]!==q.a).length;
  if(wn)h+='<button class="btn" onclick="qzWrong()">أعد الأسئلة الغلط ('+wn.toLocaleString('ar-EG')+')</button>';
  h+='<button class="btn" onclick="qzStart(\''+QS.b+'\',\''+QS.ci+'\')">أعد الاختبار</button>';
  return h;
}
})();
