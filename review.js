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
