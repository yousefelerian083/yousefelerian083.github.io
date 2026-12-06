/* Today dashboard: read-only aggregation over tasks, cards, habits, expenses, focus. */
const dnf=n=>{try{return Number(n||0).toLocaleString('ar-EG',{maximumFractionDigits:2})}catch(e){return String(n||0)}};
function dHabits(){const o=[];try{Object.keys(KV).forEach(k=>{if(k.indexOf('h_')===0&&!KV[k].dead){try{const h=JSON.parse(KV[k].v);if(h&&h.id)o.push(h)}catch(e){}}})}catch(e){}return o}
function dGoals(){const o=[];try{Object.keys(KV).forEach(k=>{if(k.indexOf('g_')===0&&!KV[k].dead){try{const g=JSON.parse(KV[k].v);if(g&&g.id)o.push(g)}catch(e){}}})}catch(e){}return o}
function dToday(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function dExpToday(){try{const m=dToday().slice(0,7),a=JSON.parse(kvGet('x_'+m)||'[]');return a.filter(e=>!e.x&&e.t!=='in'&&e.d===dToday()).reduce((s,e)=>s+e.a,0)}catch(e){return 0}}
function dFocusToday(){try{return (JSON.parse(kvGet('f_log')||'[]')||[]).filter(x=>!x.x&&x.d===dToday()).reduce((s,x)=>s+x.m,0)}catch(e){return 0}}
window.viewToday=function(){$('ttl').textContent='اليوم';const k=dToday();
 const tasks=(typeof sT==='function'?sT():[]).filter(x=>!x.x&&!x.done);
 const dueTasks=tasks.filter(x=>x.d<=k);
 const cards=(typeof kC==='function'?kC():[]).filter(c=>!c.x&&(!c.due||c.due<=k));
 const hs=dHabits();const hDone=hs.filter(h=>(h.days||[]).indexOf(k)>=0).length;const hn0=hs.filter(h=>(h.days||[]).indexOf(k)<0);
 const gs=dGoals();
 const run=(typeof frun==='function')?frun():null;
 const sp=dExpToday(),fm=dFocusToday();
 let h='<h2 style="margin:2px 2px 12px">النهاردة</h2>';
 h+='<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">';
 const tile=(v,l,sub,fn,c1,c2)=>'<div class="card" style="margin:0;padding:14px;background:linear-gradient(135deg,'+c1+','+c2+');color:#fff;border:0;cursor:pointer" onclick="'+fn+'"><div style="font-size:12px;opacity:.9">'+l+'</div><b style="font-size:24px;display:block;margin-top:2px">'+v+'</b><div style="font-size:11px;opacity:.9;margin-top:2px">'+sub+'</div></div>';
 h+=tile(dnf(dueTasks.length),'مهام مستحقة',dueTasks.length?'محتاجة شغل النهاردة':'كله متظبط',"go('study')",'#2563eb','#0891b2');
 h+=tile(dnf(cards.length),'كروت للمراجعة',cards.length?'مراجعة سريعة':'مفيش مستحق',"go('cards')",'#7c3aed','#2563eb');
 h+=tile(dnf(hDone)+'/'+dnf(hs.length),'عادات','خلصت النهاردة',"go('habits')",'#059669','#22c55e');
 h+=tile(sp?dnf(sp)+' ج.م':'٠','مصروف النهاردة',fm?('تركيز '+dnf(fm)+' دقيقة'):'لسه مفيش تركيز',"go('expenses')",'#dc2626','#f59e0b');
 h+='</div>';
 const ssum=(typeof stockSummary==='function')?stockSummary():null;
 if(ssum&&(ssum.exp||ssum.soon))h+='<div class="card" style="margin-top:14px;display:flex;gap:12px;align-items:center;cursor:pointer" onclick="go(\'stock\')"><span class="sr" style="background:linear-gradient(135deg,#2563eb,#06b6d4)">'+((typeof IC!=='undefined'&&IC.stock)||'')+'</span><div style="flex:1"><b style="font-size:14px">صلاحيات الأصناف</b><div style="font-size:12px;color:var(--mut)">'+(ssum.exp?ssum.exp+' منتهي':'')+(ssum.exp&&ssum.soon?' · ':'')+(ssum.soon?ssum.soon+' قرب ينتهي خلال '+ssum.am+' شهر':'')+' · اضغط تفتح Stock</div></div><span style="color:var(--mut)">‹</span></div>';
 const dsum=(typeof dbSummary==='function')?dbSummary():null;
 if(dsum&&dsum.t){h+='<div class="card" style="margin-top:14px;display:flex;gap:12px;align-items:center;cursor:pointer" onclick="go(\'debts\')"><span class="sr" style="background:linear-gradient(135deg,#b45309,#dc2626)">'+((typeof IC!=='undefined'&&IC.coin)||'')+'</span><div style="flex:1"><b style="font-size:14px">الديون</b><div style="font-size:12px;color:var(--mut)">عليا '+dnf(dsum.owe)+' ج.م · ليا '+dnf(dsum.due)+' ج.م'+(dsum.late?' · <span style="color:#dc2626">'+dnf(dsum.late)+' متأخر</span>':dsum.soon?' · '+dnf(dsum.soon)+' قرب ميعاده':'')+'</div></div><span style="color:var(--mut)">\u2039</span></div>'}
 let bkt=0;try{bkt=+(localStorage.getItem('hub_bk_at')||0)}catch(e){}
 if(!bkt||Date.now()-bkt>30*864e5)h+='<div class="card" style="margin-top:14px;display:flex;gap:12px;align-items:center;cursor:pointer" onclick="go(\'settings\')"><span class="sr" style="background:linear-gradient(135deg,#059669,#0891b2)">'+((typeof IC!=='undefined'&&IC.wallet)||'')+'</span><div style="flex:1"><b style="font-size:14px">خد نسخة احتياطية</b><div style="font-size:12px;color:var(--mut)">'+(bkt?'آخر نسخة من فترة طويلة':'لسه ماخدتش نسخة')+' - دقيقة واحدة من الإعدادات</div></div><span style="color:var(--mut)">‹</span></div>';
 let rv=null;try{const x=JSON.parse(kvGet('r_'+k)||'null');if(x&&x.at)rv=x}catch(e){}
 if(!rv)h+='<div class="card" style="margin-top:14px;display:flex;gap:12px;align-items:center;cursor:pointer" onclick="go(\'review\')"><span style="font-size:22px">📝</span><div style="flex:1"><b style="font-size:14px">مراجعة النهاردة</b><div style="font-size:12px;color:var(--mut)">دقيقة واحدة: حالتك وإيه اللي اتعلمته</div></div><span style="color:var(--mut)">‹</span></div>';
 else h+='<div class="card" style="margin-top:14px;display:flex;gap:12px;align-items:center;cursor:pointer" onclick="go(\'review\')"><span style="line-height:0">'+(typeof faceSVG==='function'?faceSVG(rv.m,28):'')+'</span><div style="flex:1"><b style="font-size:14px">مراجعة النهاردة اتسجلت</b><div style="font-size:12px;color:var(--mut)">طاقتك '+dnf(rv.e)+'/5 · اضغط للتعديل</div></div><span style="color:var(--mut)">‹</span></div>';
 if(hn0.length)h+='<div class="card" style="margin-top:14px"><b style="font-size:14px">عادات النهاردة</b>'+hn0.map(x=>'<div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--bd)"><button onclick="dHabTog(\''+x.id+'\')" aria-label="تم" style="width:34px;height:34px;border-radius:50%;border:2px solid '+x.c+';background:transparent;flex:none"></button><span style="flex:1;font-size:14px">'+esc(x.e+' '+x.n)+'</span></div>').join('')+'</div>';
 if(run){const left=(typeof fsecsLeft==='function')?fsecsLeft(run):0;h+='<div class="card" style="margin-top:14px;background:linear-gradient(135deg,#0f766e,#0891b2);color:#fff;border:0;cursor:pointer" onclick="go(\'timer\')"><div style="display:flex;justify-content:space-between;align-items:center"><div><div style="font-size:12px;opacity:.9">جلسة تركيز شغالة</div><b style="font-size:20px">'+fmmss(left)+'</b><div style="font-size:12px;opacity:.9">'+esc(run.label||'بدون عنوان')+'</div></div><span style="font-size:26px">▶</span></div></div>'}
 let todo=[];
 dueTasks.slice(0,4).forEach(t=>todo.push({i:'📌',t:t.t,s:(t.d<k?'متأخر · ':'')+(typeof sCourseName==='function'?sCourseName(t.cid):'')+' · '+(t.ty==='exam'?'امتحان':t.ty==='proj'?'مشروع':t.ty==='study'?'مذاكرة':'واجب'),fn:"go('study')"}));
 if(cards.length)todo.push({i:'🃏',t:'راجع '+dnf(cards.length)+' كارت',s:'تكرار متباعد',fn:"go('cards')"});


 if(dsum&&dsum.late)todo.unshift({i:'💸',t:dnf(dsum.late)+' دين متأخر'+(dsum.lateName?' ('+dsum.lateName+')':''),s:'شوف الديون وسجّل سداد',fn:"go('debts')"});
 if(gs.length)todo.push({i:'🎯',t:'أهدافك: '+dnf(gs.length)+' هدف',s:'راجع خطوة واحدة النهاردة',fn:"go('goals')"});
 h+='<div class="card" style="margin-top:14px"><b style="font-size:14px">اعمل إيه دلوقتي</b>'+(todo.length?todo.map(x=>'<div onclick="'+x.fn+'" style="display:flex;gap:10px;align-items:center;padding:10px 0;border-bottom:1px solid var(--bd);cursor:pointer"><span style="font-size:18px">'+x.i+'</span><div style="flex:1;min-width:0"><b style="font-size:14px">'+esc(x.t)+'</b><div style="font-size:12px;color:var(--mut)">'+esc(x.s)+'</div></div><span style="color:var(--mut)">‹</span></div>').join(''):'<div style="color:var(--mut);font-size:13px;padding:8px 0">مفيش حاجة مستحقة. لو عايز تبدأ حاجة: جلسة تركيز ٢٥ دقيقة.</div>')+'</div>';
 h+='<div style="display:flex;gap:8px;margin-top:12px"><button class="btn s" style="margin:0;flex:1" onclick="go(\'timer\')">▶ تركيز</button><button class="btn s" style="margin:0;flex:1" onclick="go(\'study\')">+ مهمة</button><button class="btn s" style="margin:0;flex:1" onclick="go(\'notes\')">+ فكرة</button></div>';
 $('app').innerHTML=h};

window.dHabTog=function(id){const kk='h_'+id;if(!KV[kk])return;const h=JSON.parse(KV[kk].v),st=new Set(h.days||[]),d=dToday();if(st.has(d))st.delete(d);else st.add(d);h.days=[...st].sort();kvSet(kk,JSON.stringify(h));if(typeof hap==='function')hap(12);viewToday()};
