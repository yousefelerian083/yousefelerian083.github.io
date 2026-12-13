/* Stock inside the hub — native screen, no iframe, no nested page.
   Reads and writes exactly the same store the Stock page uses: stock_items / stock_dels / stock_tomb / stock_cfg,
   and syncs to the same Apps Script endpoint. */
(function(){
const KEY='stock_items',DELK='stock_dels',TOMBK='stock_tomb',CFGK='stock_cfg',URLK='stock_url';
const URL0='https://script.google.com/macros/s/AKfycbxYQVO1rNHC3y6HB835e7AB6TU6zr7lug5hnwQoy1EW42xuL-qsglseZziPRGRPRpyHag/exec';
const RANK={red:0,yel:1,bad:1,grn:2};
let Q='',OPEN=null,MODE='list',NAVS=[];

function rd(k,d){try{const v=JSON.parse(localStorage.getItem(k));return Array.isArray(v)?v:d}catch(e){return d}}
function wr(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}}
function iso(d){try{if(isNaN(d.getTime()))return '';const y=d.getFullYear(),m=String(d.getMonth()+1).padStart(2,'0'),k=String(d.getDate()).padStart(2,'0');return y+'-'+m+'-'+k}catch(e){return ''}}
function t0(){const n=new Date();return new Date(n.getFullYear(),n.getMonth(),n.getDate())}
function alertMonths(){try{const c=JSON.parse(localStorage.getItem(CFGK)||'{}')||{};return Math.min(12,Math.max(1,+c.am||3))}catch(e){return 3}}
function lat(v){return String(v==null?'':v).replace(/[\u0660-\u0669]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x0660+48)).replace(/[\u06F0-\u06F9]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x06F0+48))}
/* accept 12/3/2027, 12-3-2027, 2027-3-12, 2027/3/12 and Arabic-Indic digits */
function parseD(v){
 const s=lat(v).trim(); if(!s)return '';
 let m=/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})$/.exec(s);
 if(m){const d=new Date(+m[1],+m[2]-1,+m[3]);return iso(d)}
 m=/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})$/.exec(s);
 if(m){let y=+m[3];if(y<100)y+=2000;const d=new Date(y,+m[2]-1,+m[1]);return iso(d)}
 m=/^(\d{1,2})(\d{1,2})(\d{4})$/.exec(s);
 if(m){const d=new Date(+m[3],+m[2]-1,+m[1]);return iso(d)}
 return '';
}
function dmy(e){const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(e||''));return m?(+m[3])+'/'+(+m[2])+'/'+m[1]:String(e||'')}
function addM(s,m){const d=new Date(String(s)+'T00:00:00');if(isNaN(d.getTime()))return s;const day=d.getDate();d.setMonth(d.getMonth()+m);if(d.getDate()!==day)d.setDate(0);return iso(d)}
function diffM(a,b){const x=new Date(String(a)+'T00:00:00'),y=new Date(String(b)+'T00:00:00');if(isNaN(x)||isNaN(y))return 0;let m=(y.getFullYear()-x.getFullYear())*12+y.getMonth()-x.getMonth();if(y.getDate()<x.getDate())m--;return m}
function daysBetween(a,b){const x=new Date(String(a)+'T00:00:00'),y=new Date(String(b)+'T00:00:00');if(isNaN(x)||isNaN(y))return 0;return Math.round((y-x)/864e5)}
function pl(n,a,b,c,d){n=Math.abs(n);if(n===1)return a;if(n===2)return b;if(n>=3&&n<=10)return n+' '+c;return n+' '+d}
function span(m,d){const p=[];if(m>0)p.push(pl(m,'شهر','شهرين','شهور','شهر'));if(d>0)p.push(pl(d,'يوم','يومين','أيام','يوم'));return p.length?p.join(' و '):'النهاردة'}
function leftOf(e){
 const T=iso(t0());
 if(!/^\d{4}-\d{2}-\d{2}$/.test(String(e||'')))return{txt:'تاريخ الانتهاء ناقص — دوس على الصنف وعدّله',c:'bad'};
 if(e<T){const m=diffM(e,T);return{txt:'منتهي من '+span(m,daysBetween(addM(e,m),T)),c:'red'}}
 const m=diffM(T,e);const d=daysBetween(addM(T,m),e);
 return{txt:'باقي '+span(m,d),c:daysBetween(T,e)<=3?'red':(e<=addM(T,alertMonths())?'yel':'grn')};
}
function dead(){
 const s=new Set(rd(DELK,[]).map(String));
 rd(TOMBK,[]).forEach(x=>{if(x&&x.id)s.add(String(x.id))});
 return s;
}
function live(){
 const D=dead();
 return rd(KEY,[]).filter(i=>i&&typeof i==='object'&&i.id&&!D.has(String(i.id))&&!i.del&&!i.deleted&&!i.trash&&!i.archived)
  .map(i=>({id:String(i.id),barcode:String(i.barcode==null?'':i.barcode),name:String(i.name||''),qty:(i.qty===undefined||i.qty===null||i.qty==='')?1:+i.qty,exp:String(i.exp||''),cat:i.cat||'',loc:i.loc||'',sup:i.sup||'',ret:i.ret||'',synced:!!i.synced,raw:i}))
  .filter(i=>i.qty>0);
}
function pkey(i){return i.barcode?i.barcode:'n:'+i.name}
function worstOf(rows){let w='grn';rows.forEach(r=>{const c=leftOf(r.exp).c;if(RANK[c]<RANK[w])w=c});return w}
function grouped(L){
 L=L||live();
 const m=new Map();
 L.forEach(i=>{const k=pkey(i);if(!m.has(k))m.set(k,[]);m.get(k).push(i)});
 const g=[...m.values()];
 g.forEach(v=>v.sort((a,b)=>String(a.exp)<String(b.exp)?-1:1));
 g.sort((a,b)=>{const d=RANK[worstOf(a)]-RANK[worstOf(b)];if(d)return d;return String(a[0].exp)<String(b[0].exp)?-1:1});
 return g;
}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function money(n){return String(Number(n||0))}
const COL={red:['#fee2e2','#b91c1c','#dc2626'],yel:['#fef3c7','#92400e','#f59e0b'],grn:['#dcfce7','#166534','#16a34a'],bad:['#e5e7eb','#374151','#6b7280']};
const WORD={red:'منتهي',yel:'قريب',grn:'سليم',bad:'ناقص'};

function summary(G,L){
 const g=G||grouped(),src=L||live();let red=0,yel=0,grn=0;
 g.forEach(v=>{const w=worstOf(v);w==='red'?red++:w==='yel'?yel++:w==='grn'?grn++:0});
 return {total:g.length,rows:src.length,red,yel,grn};
}
/* ---------- shell: two tabs, one screen ---------- */
const TABS=[{k:'stock',t:'الصلاحيات'},{k:'price',t:'الأسعار'}];
let TAB='stock',FIL='';
function tabbar(active){
 return '<div style="display:flex;gap:5px;background:var(--card);border:1px solid var(--bd);border-radius:14px;padding:4px;margin-bottom:12px">'
  +TABS.map(t=>{const on=t.k===active;
   return '<button onclick="STK.tab(\''+t.k+'\')" style="flex:1;border:0;border-radius:11px;padding:10px 0;font-size:14px;font-weight:700;background:'+(on?'var(--pr)':'transparent')+';color:'+(on?'#fff':'var(--tx)')+'">'+t.t+'</button>'}).join('')
  +'</div>';
}
function fld(id,val,ph,num){
 return '<input id="'+id+'" value="'+esc(val==null?'':val)+'" placeholder="'+ph+'" '+(num?'inputmode="numeric"':'')+' style="width:100%;margin-top:6px;padding:11px 13px;border:1px solid var(--bd);border-radius:14px;background:var(--bg);color:var(--tx);font-size:15px">';
}
function ftxt(t){return String(t||'').replace(/ 0 شهر و /g,' ').replace(/^0 شهر و /,'')}
function pieces(rows){let n=0;rows.forEach(r=>n+=(+r.qty||0));return n}
function nearest(G0){
 const g=(G0||grouped()).filter(v=>v.some(r=>/^\d{4}-\d{2}-\d{2}$/.test(r.exp)));
 if(!g.length)return '';
 let best=null;
 g.forEach(v=>v.forEach(r=>{if(/^\d{4}-\d{2}-\d{2}$/.test(r.exp)&&(!best||r.exp<best.exp))best=r}));
 return best?best.exp:'';
}
function render(){
 MODE='list';OPEN=null;TAB='stock';
 if(typeof $!=='function')return;
 $('ttl').textContent='Stock';
 const L=live(),G=grouped(L),s=summary(G,L),all=G;
 const rows=all.filter(v=>{
   if(FIL&&worstOf(v)!==FIL)return false;
   if(!Q)return true;
   const q=Q.toLowerCase();
   return v.some(i=>(i.name+' '+i.barcode).toLowerCase().indexOf(q)>=0);
 }).sort((a,b)=>{
   const x=a[0].exp||'9999-99-99',y=b[0].exp||'9999-99-99';
   return x<y?-1:x>y?1:0;
 });
 const tot=pieces(L);
 const near=nearest(G);
 let say='مفيش أصناف لسه — دوس "صنف جديد" وابدأ';
 if(all.length){
   const bits=[];
   if(s.red)bits.push(s.red+' صنف منتهي');
   if(s.yel)bits.push(s.yel+' قريب ينتهي');
   say=bits.length?('خد بالك: '+bits.join(' و ')):'كله تمام — مفيش حاجة قربت تنتهي';
   if(near){const l=leftOf(near);if(l.c==='red'||l.c==='yel')say+=' · أقرب حاجة: '+ftxt(l.txt);else say+=' · أقرب حاجة تنتهي '+dmy(near)}
 }
 const chip=(k,t,n,bg,c)=>'<button onclick="STK.chip(\''+k+'\')" style="border:0;font-size:12px;padding:6px 11px;border-radius:99px;background:'+(FIL===k?c:bg)+';color:'+(FIL===k?'#fff':c)+';white-space:nowrap;font-weight:700">'+t+' '+n+'</button>';
 const chips='<div style="display:flex;gap:6px;overflow-x:auto;padding-bottom:10px;-webkit-overflow-scrolling:touch">'
  +'<button onclick="STK.chip(\'\')" style="border:0;font-size:12px;padding:6px 11px;border-radius:99px;background:'+(FIL===''?'var(--pr)':'rgba(37,99,235,.10)')+';color:'+(FIL===''?'#fff':'var(--pr)')+';white-space:nowrap;font-weight:700">الكل '+money(s.total)+'</button>'
  +chip('red','منتهي',s.red,'#fee2e2','#b91c1c')
  +chip('yel','قريب',s.yel,'#fef3c7','#92400e')
  +chip('grn','سليم',s.grn,'#dcfce7','#166534')
  +'</div>';
 const list=rows.length?rows.map(g=>{
   const i=g[0],w=worstOf(g),l=leftOf(i.exp),co=COL[w]||COL.grn;
   const name=i.name||i.barcode||'صنف بدون اسم';
   const q=pieces(g);
   return '<div class="card" style="cursor:pointer;border-right:4px solid '+co[2]+';padding:12px 14px" onclick="STK.open(\''+esc(i.id)+'\')">'
    +'<div style="display:flex;align-items:flex-start;gap:8px">'
    +'<div style="flex:1;min-width:0"><b style="font-size:15px;display:block;line-height:1.5">'+esc(name)+'</b>'
    +'<div style="font-size:12px;color:var(--mut);margin-top:3px">'+money(q)+' قطعة'+(g.length>1?' · '+(g.length===2?'دفعتين':g.length+' دفعات'):'')+' · ينتهي '+dmy(i.exp)+'</div></div>'
    +'<span style="font-size:11px;padding:3px 8px;border-radius:99px;background:'+co[0]+';color:'+co[1]+';white-space:nowrap">'+WORD[w]+'</span>'
    +'</div><div style="font-size:12px;color:'+co[1]+';margin-top:7px">'+esc(ftxt(l.txt))+'</div></div>';
 }).join(''):'<div class="card" style="text-align:center;color:var(--mut);padding:26px;line-height:1.9">'
   +(Q?'مفيش صنف بالاسم أو الباركود ده':(FIL?'مفيش أصناف في الحالة دي':'مفيش أصناف لسه'))+'</div>';
 $('app').innerHTML=tabbar('stock')
  +'<div class="card" style="padding:13px 14px"><div style="display:flex;gap:14px;text-align:center">'
  +'<div style="flex:1"><div style="font-size:19px;font-weight:800">'+money(s.total)+'</div><div style="font-size:11px;color:var(--mut)">صنف</div></div>'
  +'<div style="flex:1"><div style="font-size:19px;font-weight:800">'+money(tot)+'</div><div style="font-size:11px;color:var(--mut)">قطعة</div></div>'
  +'<div style="flex:1"><div style="font-size:19px;font-weight:800;color:#166534">'+money(s.grn)+'</div><div style="font-size:11px;color:var(--mut)">سليم</div></div>'
  +'<div style="flex:1"><div style="font-size:19px;font-weight:800;color:#92400e">'+money(s.yel)+'</div><div style="font-size:11px;color:var(--mut)">قريب</div></div>'
  +'<div style="flex:1"><div style="font-size:19px;font-weight:800;color:#b91c1c">'+money(s.red)+'</div><div style="font-size:11px;color:var(--mut)">منتهي</div></div>'
  +'</div><div style="margin-top:10px;padding-top:9px;border-top:1px solid var(--bd);font-size:12.5px;line-height:1.8;color:var(--mut)">'+esc(say)+'</div></div>'
  +'<div style="display:flex;gap:8px;margin-bottom:10px">'
  +'<input id="stkq" value="'+esc(Q)+'" oninput="STK.filter(this.value)" placeholder="دوّر بالاسم أو الباركود" style="flex:1;min-width:0;padding:11px 13px;border:1px solid var(--bd);border-radius:14px;background:var(--card);color:var(--tx);font-size:14px">'
  +'<button onclick="STK.scan(\'search\')" style="border:1px solid var(--bd);border-radius:14px;padding:0 14px;background:var(--card);color:var(--tx);font-size:14px;font-weight:700">امسح</button></div>'
  +chips
  +'<button class="btn" style="margin-bottom:10px" onclick="STK.add()">+ صنف جديد</button>'
  +list;
}
/* ---------- one item: every batch, its own dates ---------- */
function batchLine(x){
 const xl=leftOf(x.exp),xc=COL[xl.c]||COL.grn,r=x.raw||x;
 const prd=r.prd?dmy(r.prd):'—';
 const mon=(r.mon!==undefined&&r.mon!==null&&r.mon!=='')?pl(+r.mon,'شهر','شهرين','شهور','شهر'):(r.prd&&x.exp?pl(diffM(r.prd,x.exp),'شهر','شهرين','شهور','شهر'):'—');
 return '<div style="margin-top:9px;padding-top:9px;border-top:1px solid var(--bd)">'
  +'<div style="display:flex;align-items:center;gap:8px">'
  +'<b style="font-size:15px;flex:1">عدد '+esc(x.qty)+'</b>'
  +'<span style="font-size:11px;padding:3px 8px;border-radius:99px;background:'+xc[0]+';color:'+xc[1]+';white-space:nowrap">'+WORD[xl.c]+'</span></div>'
  +'<div style="font-size:12.5px;color:var(--mut);line-height:1.9;margin-top:4px">'
  +'الإنتاج '+esc(prd)+' · الانتهاء '+esc(dmy(x.exp))+'<br>مدة الصلاحية '+esc(mon)+' · <span style="color:'+xc[1]+'">'+esc(ftxt(xl.txt))+'</span></div></div>';
}
function renderItem(id){
 MODE='item';OPEN=id;TAB='stock';
 const all=live().filter(i=>String(i.id)===String(id));
 if(!all.length)return render();
 const i=all[0];
 const fam=live().filter(x=>pkey(x)===pkey(i)).sort((a,b)=>{const x=a.exp||'9999',y=b.exp||'9999';return x<y?-1:x>y?1:0});
 const w=worstOf(fam),l=leftOf(i.exp),co=COL[w]||COL.grn;
 const meta=[i.cat,i.ret,i.loc&&('رف '+i.loc),i.sup&&('مورد '+i.sup)].filter(Boolean).map(esc).join(' · ');
 $('app').innerHTML=tabbar('stock')
  +'<button class="back" onclick="STK.back()">رجوع</button>'
  +'<div class="card" style="border-right:4px solid '+co[2]+'">'
  +'<b style="font-size:17px;line-height:1.6">'+esc(i.name||i.barcode||'صنف بدون اسم')+'</b>'
  +(i.barcode?'<div style="margin-top:4px;color:var(--mut);font-size:13px">باركود '+esc(i.barcode)+'</div>':'')
  +'<div style="margin-top:10px;padding-top:9px;border-top:1px solid var(--bd);display:flex;align-items:center;gap:8px">'
  +'<b style="font-size:15px;flex:1">الإجمالي '+money(pieces(fam))+' قطعة</b>'
  +'<span style="font-size:12px;color:var(--mut)">'+(fam.length===2?'دفعتين':fam.length+' دفعات')+'</span></div>'
  +fam.map(batchLine).join('')
  +(meta?'<div style="margin-top:9px;font-size:12px;color:var(--mut)">'+meta+'</div>':'')
  +(i.synced?'':'<div style="margin-top:9px;font-size:12px;color:var(--mut)">محفوظ على التليفون — هيتزامن مع الشيت أول ما النت يشتغل</div>')
  +'</div>'
  +'<button class="btn" style="margin-top:4px" onclick="STK.add(\''+esc(i.barcode||'')+'\',\''+esc(i.name||'')+'\')">+ دفعة جديدة للصنف ده</button>';
}
/* ---------- add: his field order, three dates, any two fill the third ---------- */
let PEND=null;
function renderAdd(bc,nm){
 MODE='add';TAB='stock';
 $('ttl').textContent='Stock';
 $('app').innerHTML=tabbar('stock')
  +'<button class="back" onclick="STK.back()">رجوع</button>'
  +'<div class="card">'
  +'<b style="font-size:15px">صنف جديد</b>'
  +'<div style="margin-top:12px;font-size:13px;color:var(--mut)">الاسم</div>'+fld('skn',nm,'مثال: جبنة رومي')
  +'<div style="margin-top:10px;font-size:13px;color:var(--mut)">الباركود</div>'
  +'<div style="display:flex;gap:8px;margin-top:6px">'
  +'<input id="skb" value="'+esc(bc||'')+'" inputmode="numeric" placeholder="امسحه أو اكتبه" style="flex:1;min-width:0;padding:11px 13px;border:1px solid var(--bd);border-radius:14px;background:var(--bg);color:var(--tx);font-size:15px">'
  +'<button onclick="STK.scan()" style="border:0;border-radius:14px;padding:0 15px;background:var(--pr);color:#fff;font-size:14px;font-weight:700">امسح</button></div>'
  +'<div style="display:flex;gap:10px;margin-top:10px">'
  +'<div style="flex:1"><div style="font-size:13px;color:var(--mut)">العدد</div>'+fld('skq','1','1',1)+'</div>'
  +'<div style="flex:1"><div style="font-size:13px;color:var(--mut)">تاريخ الإنتاج</div>'+fld('skp','','12/3/2026',1)+'</div></div>'
  +'<div style="display:flex;gap:10px;margin-top:10px">'
  +'<div style="flex:1"><div style="font-size:13px;color:var(--mut)">تاريخ الانتهاء</div>'+fld('ske','','12/9/2026',1)+'</div>'
  +'<div style="flex:1"><div style="font-size:13px;color:var(--mut)">مدة الصلاحية (شهور)</div>'+fld('skm','','6',1)+'</div></div>'
  +'<div style="margin-top:8px;font-size:12px;color:var(--mut);line-height:1.8">اكتب أي اتنين والتالت يتحسب لوحده</div>'
  +'<div id="skerr" style="display:none;margin-top:10px;font-size:13px;color:#b91c1c;line-height:1.8"></div>'
  +'</div>'
  +'<button class="btn" style="margin-top:4px" onclick="STK.save()">حفظ الصنف</button>';
 ['skp','ske','skm'].forEach(id=>{const e=document.getElementById(id);if(e)e.addEventListener('input',()=>STK.calc(id))});
}
function calc(src){
 const g=id=>{const e=document.getElementById(id);return e?String(e.value||'').trim():''};
 const prd=parseD(g('skp')),exp=parseD(g('ske'));
 const monRaw=lat(g('skm')).replace(/[^\d]/g,''),mon=monRaw?+monRaw:0;
 if(src==='skm'||(!exp&&prd&&mon)){ if(prd&&mon){const e=document.getElementById('ske');if(e&&!g('ske'))e.value=dmy(addM(prd,mon))} }
 else if(src==='ske'||(exp&&prd&&!mon)){ if(prd&&exp){const e=document.getElementById('skm');if(e&&!mon)e.value=String(diffM(prd,exp))} }
 else if(src==='skp'){ if(exp&&mon){const e=document.getElementById('skp');if(e&&!prd)e.value=dmy(addM(exp,-mon))} }
}
/* ---------- prices: one continuous scan session ---------- */
const PSK='stock_pricesess';
let PS=(function(){try{const v=JSON.parse(localStorage.getItem(PSK)||'null');return v&&Array.isArray(v.codes)?v:{at:'',codes:[]}}catch(e){return{at:'',codes:[]}}})(),ACT=false,FIN='';
function psSave(){try{localStorage.setItem(PSK,JSON.stringify(PS))}catch(e){}}
function psToast(m){try{if(typeof toast==='function')toast(m)}catch(e){}}
function prAdd(code){
 const c=String(code||'').trim();if(!c)return;
 const now=Date.now();
 if(PS.last===c&&now-(PS.lastAt||0)<3000){PS.lastAt=now;return}
 PS.last=c;PS.lastAt=now;
 if(PS.codes.indexOf(c)>=0){psToast('الباركود ده متسجل بالفعل');const m0=document.getElementById('skm');if(m0)m0.textContent='الباركود ده متسجل — '+PS.codes.length+' في الجلسة';return}
 PS.codes.push(c);if(!PS.at)PS.at=new Date().toISOString();FIN='';psSave();
 try{if(navigator.vibrate)navigator.vibrate(35)}catch(e){}
 const m=document.getElementById('skm');
 if(m)m.textContent='اتقرأ '+PS.codes.length+' — كمّل أو إلغاء وتم';
 renderPrice();
}
function fileName(){const d=new Date();return 'باركود-'+d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')+'.xlsx'}
function crc32(u8){const t=[];let c,n,k;for(n=0;n<256;n++){c=n;for(k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}
 let r=0xFFFFFFFF;for(n=0;n<u8.length;n++)r=t[(r^u8[n])&0xFF]^(r>>>8);return (r^0xFFFFFFFF)>>>0}
function zipStore(files){
 const enc=new TextEncoder(),chunks=[],central=[];let off=0;
 const d=new Date(),tm=((d.getHours()<<11)|(d.getMinutes()<<5)|Math.floor(d.getSeconds()/2))&0xFFFF;
 const dt=(((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate())&0xFFFF;
 files.forEach(f=>{
  const nm=enc.encode(f.name),data=f.data,crc=crc32(data);
  const lh=new Uint8Array(30+nm.length),lv=new DataView(lh.buffer);
  lv.setUint32(0,0x04034b50,true);lv.setUint16(4,20,true);lv.setUint16(6,0x0800,true);lv.setUint16(8,0,true);
  lv.setUint16(10,tm,true);lv.setUint16(12,dt,true);lv.setUint32(14,crc,true);
  lv.setUint32(18,data.length,true);lv.setUint32(22,data.length,true);lv.setUint16(26,nm.length,true);lv.setUint16(28,0,true);
  lh.set(nm,30);chunks.push(lh,data);
  const ch=new Uint8Array(46+nm.length),cv=new DataView(ch.buffer);
  cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x0800,true);cv.setUint16(10,0,true);
  cv.setUint16(12,tm,true);cv.setUint16(14,dt,true);cv.setUint32(16,crc,true);
  cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,nm.length,true);
  cv.setUint16(30,0,true);cv.setUint16(32,0,true);cv.setUint16(34,0,true);cv.setUint16(36,0,true);
  cv.setUint32(38,0,true);cv.setUint32(42,off,true);
  ch.set(nm,46);central.push(ch);off+=lh.length+data.length;
 });
 const cds=central.reduce((n,c)=>n+c.length,0),end=new Uint8Array(22),ev=new DataView(end.buffer);
 ev.setUint32(0,0x06054b50,true);ev.setUint16(8,files.length,true);ev.setUint16(10,files.length,true);
 ev.setUint32(12,cds,true);ev.setUint32(16,off,true);
 return new Blob([...chunks,...central,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
function xmlEsc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]))}
function xlsx(codes){
 const E=new TextEncoder();
 const rows=codes.map((c,i)=>'<row r="'+(i+1)+'"><c r="A'+(i+1)+'" t="inlineStr"><is><t>'+xmlEsc(c)+'</t></is></c></row>').join('');
 const sheet='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols><col min="1" max="1" width="22" customWidth="1"/></cols><sheetData>'+rows+'</sheetData></worksheet>';
 const ct='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>';
 const rels='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>';
 const wb='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets></workbook>';
 const wr='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>';
 return zipStore([
  {name:'[Content_Types].xml',data:E.encode(ct)},
  {name:'_rels/.rels',data:E.encode(rels)},
  {name:'xl/workbook.xml',data:E.encode(wb)},
  {name:'xl/_rels/workbook.xml.rels',data:E.encode(wr)},
  {name:'xl/worksheets/sheet1.xml',data:E.encode(sheet)}
 ]);
}
function renderPrice(){
 MODE='price';TAB='price';OPEN=null;
 if(typeof $!=='function')return;
 $('ttl').textContent='Stock';
 const codes=PS.codes,known={};
 live().forEach(i=>{if(i.barcode&&!known[i.barcode])known[i.barcode]=i.name||''});
 const rowsHtml=codes.length?codes.map((c,ix)=>
   '<div style="display:flex;align-items:center;gap:8px;padding:9px 0;border-bottom:1px solid var(--bd)">'
   +'<span style="font-size:12px;color:var(--mut);width:20px">'+(ix+1)+'</span>'
   +'<div style="flex:1;min-width:0"><div style="font-size:14px;font-weight:700">'+esc(c)+'</div>'
   +'<div style="font-size:12px;color:var(--mut)">'+esc(known[c]||'مش في المخزن')+'</div></div></div>').join('')
  :'<div style="text-align:center;color:var(--mut);padding:22px;line-height:1.9">مفيش باركودات لسه<br>دوس "امسح باركود" وقرّب الكاميرا من كل حاجة</div>';
 $('app').innerHTML=tabbar('price')
  +'<div class="card" style="text-align:center;padding:15px 14px">'
  +'<div style="font-size:34px;font-weight:800;line-height:1.2">'+money(codes.length)+'</div>'
  +'<div style="font-size:12px;color:var(--mut)">باركود في الجلسة'+(PS.at?' · بدأت '+dmy(String(PS.at).slice(0,10)):'')+'</div></div>'
  +'<div style="display:flex;gap:8px;margin-bottom:10px">'
  +'<button class="btn" style="flex:1.5;margin:0" onclick="STK.prScan()">امسح باركود</button>'
  +(codes.length?'<button onclick="STK.prUndo()" style="flex:1;border:1px solid var(--bd);border-radius:14px;background:var(--card);color:var(--tx);font-size:14px;font-weight:700">تراجع</button>':'')
  +'</div>'
  +'<div class="card" style="padding:4px 14px 10px">'+rowsHtml+'</div>'
  +(codes.length?'<div style="display:flex;gap:8px;margin-top:4px">'
    +'<button class="btn" style="flex:1;margin:0" onclick="STK.prSave()">حفظ الملف</button>'
    +'<button onclick="STK.prShare()" style="flex:1;border:1px solid var(--bd);border-radius:14px;background:var(--card);color:var(--tx);font-size:15px;font-weight:700">مشاركة</button></div>'
    +(FIN?'<div class="card" style="margin-top:10px;font-size:13px;line-height:1.9">'+esc(FIN)+'</div>':'')
    +'<button onclick="STK.prDone()" style="width:100%;margin-top:10px;border:1px solid var(--bd);border-radius:14px;background:var(--card);color:var(--tx);padding:12px;font-size:14px;font-weight:700">تم — ابدأ جلسة جديدة</button>'
   :'');
}
function addItem(o){
 const it={id:uid(),barcode:o.bc,name:o.name,qty:o.qty>0?o.qty:1,exp:o.exp,prd:o.prd||'',mon:(o.mon===''||o.mon==null)?'':+o.mon,cat:'',loc:'',sup:'',ret:'',synced:false,at:new Date().toISOString()};
 const arr=rd(KEY,[]);arr.push(it);
 if(!wr(KEY,arr))return err('مساحة التليفون مليانة — امسح حاجة وجرّب تاني');
 try{if(typeof toast==='function')toast('اتحفظ')}catch(e){}
 syncUp(it);PEND=null;OPEN=it.id;nav('stock/'+it.id,()=>renderItem(it.id));
}
function confirmRepeat(o){
 PEND=o;
 $('app').innerHTML=tabbar('stock')
  +'<button class="back" onclick="STK.cancelRepeat()">رجوع</button>'
  +'<div class="card"><b style="font-size:15px">الباركود ده متسجل قبل كده</b>'
  +'<div style="margin-top:8px;font-size:13.5px;line-height:1.9;color:var(--mut)">'+esc(o.name||'')+(o.name?' — ':'')+esc(o.bc)
  +'<br>عنده '+o.count+' دفعة. تضيف دفعة جديدة ولا تفتح الصنف القديم؟</div></div>'
  +'<button class="btn" style="margin-bottom:8px" onclick="STK.force()">أضيف دفعة جديدة</button>'
  +'<button onclick="STK.openOld()" style="width:100%;border:1px solid var(--bd);border-radius:14px;background:var(--card);color:var(--tx);padding:12px;font-size:14px;font-weight:700">افتح الصنف القديم</button>';
}
let PREF={bc:'',nm:''};
function nav(h,fallback){
  try{ if(typeof go==='function'){go(h);return} }catch(e){}
  try{ fallback() }catch(e){}
}
function dirtyForm(){
  if(MODE!=='add')return false;
  const g=id=>{const e=document.getElementById(id);return e?String(e.value||'').trim():''};
  return !!(g('skn')||g('skb')||g('ske')||g('skp')||(g('skq')&&g('skq')!=='1'));
}
window.STK={
 open:id=>nav('stock/'+id,()=>renderItem(id)),
 back:()=>{if(typeof window.backStep==='function')return window.backStep();if(MODE==='add'&&OPEN)return renderItem(OPEN);render()},
 add:(bc,nm)=>{PEND=null;PREF={bc:bc||'',nm:nm||''};nav('stock/add',()=>renderAdd(PREF.bc,PREF.nm))},
 tab:k=>nav(k==='price'?'stock/price':'stock',()=>{k==='price'?renderPrice():render()}),
 chip:k=>{FIL=(FIL===k?'':k);render()},
 filter:v=>{Q=v;const a=document.getElementById('stkq');const pos=a?a.selectionStart:0;render();const b=document.getElementById('stkq');if(b){b.focus();try{b.setSelectionRange(pos,pos)}catch(e){}}},
 calc:id=>calc(id),
 cancelRepeat:()=>{const p=PEND;PEND=null;renderAdd(p?p.bc:'',p?p.name:'')},
 openOld:()=>{if(PEND&&PEND.oldId)renderItem(PEND.oldId)},
 force:()=>{if(PEND)addItem(PEND)},
 save:()=>{
  const g=id=>{const e=document.getElementById(id);return e?e.value:''};
  const name=String(g('skn')||'').trim();
  const bc=lat(String(g('skb')||'')).trim().replace(/\s+/g,'');
  const qty=Math.round(+lat(g('skq')).replace(/[^\d.]/g,'')||1);
  const exp=parseD(g('ske')),prd=parseD(g('skp'));
  const monRaw=lat(g('skm')).replace(/[^\d]/g,'');
  if(!bc)return err('الباركود مطلوب — امسحه أو اكتبه');
  if(!/^\d{6,20}$/.test(bc))return err('الباركود أرقام بس من 6 لـ 20 رقم — امسحه تاني أو اكتبه صح');
  if(!exp)return err('تاريخ الانتهاء ناقص — اكتبه زي 12/9/2026، أو اكتب الإنتاج والمدة وهو يتحسب لوحده');
  if(prd&&exp<prd)return err('تاريخ الانتهاء قبل الإنتاج — راجع التاريخين');
  const fam=live().filter(x=>String(x.barcode)===bc);
  const o={bc:bc,name:name,qty:qty,exp:exp,prd:prd,mon:monRaw,count:fam.length,oldId:fam.length?fam[0].id:''};
  if(fam.length&&!PEND)return confirmRepeat(o);
  addItem(o);
 },
 dirty:()=>dirtyForm(),
 prScan:()=>{ACT=true;renderPrice();STK.scan('price')},
 prAdd:code=>prAdd(code),
 prUndo:()=>{if(!PS.codes.length)return;PS.codes.pop();PS.last='';psSave();FIN='';renderPrice()},
 prDone:()=>{
  if(PS.codes.length&&!FIN){FIN='احفظ الملف أو شاركه قبل ما تبدأ جلسة جديدة';return renderPrice()}
  PS={at:'',codes:[]};psSave();FIN='';renderPrice();
 },
 prSave:()=>{
  if(!PS.codes.length)return;
  const b=xlsx(PS.codes),nm=fileName();
  const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=nm;
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>{try{URL.revokeObjectURL(a.href)}catch(e){}},5000);
  FIN='الملف نزل باسم '+nm+' — تلاقيه في التنزيلات، وارفعه على SAP زي ما هو.';
  renderPrice();
 },
 prShare:async()=>{
  if(!PS.codes.length)return;
  const nm=fileName();
  try{
   const f=new File([xlsx(PS.codes)],nm,{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
   if(navigator.canShare&&navigator.canShare({files:[f]})){
    await navigator.share({files:[f],title:nm});
    FIN='الملف اتبعت — اختار واتساب أو درايف أو أي حاجة.';return renderPrice();
   }
  }catch(e){}
  STK.prSave();
 }
};

function err(msg){const e=document.getElementById('skerr');if(e){e.textContent=msg;e.style.display='block'}}
function uid(){return Date.now()+'-'+Math.random().toString(36).slice(2,8)}
function token(){try{const ok=x=>x&&x.t&&String(x.t).indexOf('S1.')===0&&x.exp-60>Date.now()/1000;
 const a=JSON.parse(localStorage.getItem('stock_tok')||'null'),b=JSON.parse(localStorage.getItem('hub_tok')||'null');
 return ok(a)?a.t:(ok(b)?b.t:'')}catch(e){return ''}}
function endpoint(){try{return window.STOCK_URL||localStorage.getItem(URLK)||URL0}catch(e){return URL0}}
function syncUp(it){
 if(!navigator.onLine)return;
 const body={items:[{id:it.id,barcode:it.barcode,name:it.name,qty:it.qty,exp:it.exp,cat:it.cat,loc:it.loc,sup:it.sup,ret:it.ret}],del:[]};
 const tk=token();if(tk)body.token=tk;
 fetch(endpoint(),{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify(body)})
  .then(r=>r.json()).then(r=>{
   if(r&&!r.error){const arr=rd(KEY,[]);const k=arr.findIndex(x=>String(x.id)===String(it.id));if(k>=0){arr[k].synced=true;wr(KEY,arr)}}
  }).catch(()=>{});
}
function pull(){
 if(!navigator.onLine)return;
 fetch(endpoint(),{cache:'no-store'}).then(r=>r.json()).then(r=>{
  if(!Array.isArray(r))return;
  const arr=rd(KEY,[]);const D=dead();const have=new Set(arr.map(x=>String(x.id)));
  let add=0;
  r.forEach(x=>{
   if(!x||!x.id||!x.exp)return;
   if(have.has(String(x.id))||D.has(String(x.id)))return;
   arr.push({id:String(x.id),barcode:String(x.barcode==null?'':x.barcode),name:String(x.name||''),qty:+x.qty||1,exp:String(x.exp),cat:x.cat||'',loc:x.loc||'',sup:x.sup||'',ret:x.ret||'',synced:true});
   add++;
  });
  if(add){wr(KEY,arr);if(MODE==='list')render()}
 }).catch(()=>{});
}
/* ---------- barcode scanning: ZXing bundled in the app, no CDN ---------- */
if(!('BarcodeDetector' in window)){
  window.BarcodeDetector=class{
    async load(){
      if(window.ZXing)return;
      const grab=async n=>{let r=await fetch(n,{cache:'force-cache'});if(!r.ok)r=await fetch('/stock/'+n);return r.text()};
      const a=await grab('zx1.txt'),b=await grab('zx2.txt');
      const sc=document.createElement('script');sc.text=a.replace(/\n$/,'')+b.replace(/\n$/,'');
      document.head.appendChild(sc);
    }
    async detect(src){
      await this.load();
      const Z=window.ZXing;if(!Z)return[];
      if(!this.r){const h=new Map();
        h.set(Z.DecodeHintType.POSSIBLE_FORMATS,[Z.BarcodeFormat.EAN_13,Z.BarcodeFormat.EAN_8,Z.BarcodeFormat.UPC_A,Z.BarcodeFormat.UPC_E,Z.BarcodeFormat.CODE_128,Z.BarcodeFormat.CODE_39,Z.BarcodeFormat.ITF]);
        h.set(Z.DecodeHintType.TRY_HARDER,true);
        this.r=new Z.MultiFormatReader();this.r.setHints(h)}
      let w=src.videoWidth||src.width,hh=src.videoHeight||src.height;
      if(!w||!hh)return[];
      const k=Math.min(1,1000/Math.max(w,hh));w=Math.round(w*k);hh=Math.round(hh*k);
      const c=this.c||(this.c=document.createElement('canvas'));c.width=w;c.height=hh;
      const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(src,0,0,w,hh);
      const d=x.getImageData(0,0,w,hh).data,l=new Uint8ClampedArray(w*hh);
      for(let i=0,j=0;i<d.length;i+=4,j++)l[j]=(d[i]+d[i+1]+d[i+2])/3;
      try{const r=this.r.decode(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.RGBLuminanceSource(l,w,hh))));return[{rawValue:r.getText(),format:'x'}]}catch(e){return[]}
    }
  };
}
let SKS={stream:null,timer:null,open:false};
function skToast(m){try{if(typeof toast==='function')toast(m)}catch(e){}}
function skClose(){
  SKS.open=false;
  if(SKS.timer){clearInterval(SKS.timer);SKS.timer=null}
  try{if(SKS.stream){SKS.stream.getTracks().forEach(t=>t.stop())}}catch(e){}
  SKS.stream=null;
  const o=document.getElementById('skov');if(o)o.remove();
}
function skOverlay(){
  const d=document.createElement('div');
  d.id='skov';
  d.style.cssText='position:fixed;inset:0;z-index:9999;background:#000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px';
  d.innerHTML='<div style="position:relative;width:100%;flex:1;overflow:hidden">'
   +'<video id="skv" playsinline muted autoplay style="width:100%;height:100%;object-fit:cover"></video>'
   +'<div style="position:absolute;inset:18% 10%;border:2px solid #fff;border-radius:18px;box-shadow:0 0 0 9999px rgba(0,0,0,.35)"></div></div>'
   +'<div id="skm" style="color:#fff;font-size:14px;text-align:center;padding:0 18px;line-height:1.8">قرّب الموبايل من الباركود وخليه جوّه المربع</div>'
   +'<button onclick="STK.stopScan()" style="margin-bottom:26px;background:#fff;color:#111;border:0;border-radius:14px;padding:13px 30px;font-size:16px;font-weight:700">إلغاء</button>';
  document.body.appendChild(d);
  return d;
}
STK.scan=async function(after){
  if(SKS.open)return;
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){skToast('الكاميرا مش متاحة في النسخة دي');return}
  SKS.after=after||'field';
  skOverlay();SKS.open=true;
  let stream;
  try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false})}
  catch(e){
    skClose();
    const n=(e&&e.name)||'';
    if(n==='NotAllowedError'||n==='SecurityError')skToast('محتاج تسمح للتطبيق باستخدام الكاميرا من إعدادات الموبايل');
    else if(n==='NotFoundError'||n==='OverconstrainedError')skToast('مفيش كاميرا متاحة على الجهاز ده');
    else skToast('مش قادر أفتح الكاميرا');
    return;
  }
  SKS.stream=stream;
  const v=document.getElementById('skv');
  v.srcObject=stream;
  try{await v.play()}catch(e){}
  let det=null;try{det=new BarcodeDetector()}catch(e){}
  const t0=Date.now();
  SKS.timer=setInterval(async()=>{
    if(!SKS.open)return;
    if(!det){try{det=new BarcodeDetector()}catch(e){return}}
    let codes=[];
    try{codes=await det.detect(v)}catch(e){codes=[]}
    if(codes&&codes.length&&codes[0].rawValue){
      const code=String(codes[0].rawValue).trim();
      const mode=SKS.after;
      if(mode==='price'){prAdd(code);return}
      skClose();
      if(mode==='search'){Q=code;render();skToast('دوّرت على '+code);return}
      const f=document.getElementById('skb');
      if(f){f.value=code;skToast('الباركود اتقرأ: '+code)}
      else skToast('الباركود: '+code);
      return;
    }
    if(Date.now()-t0>25000){
      const m=document.getElementById('skm');
      if(m)m.textContent='مش شايف باركود واضح — قرّب الموبايل أو زوّد النور وجرّب تاني';
    }
  },350);
};
STK.stopScan=function(){skClose();if(MODE==='price'){ACT=false;renderPrice()}};


function unsaved(){
  if(MODE!=='add')return false;
  const g=id=>{const e=document.getElementById(id);return e?String(e.value||'').trim():''};
  return !!(g('skn')||g('skb')||g('ske')||(g('skq')&&g('skq')!=='1'));
}

function applyView(){
 window.viewStock=function(sub){
  if(sub===undefined||sub===null||sub===''){const p=(location.hash||'').replace(/^#\/?/,'').split('/');sub=p[0]==='stock'?(p[1]||''):''}
  if(sub==='price')return renderPrice();
  if(sub==='add')return renderAdd(PREF.bc,PREF.nm);
  if(sub==='list'||sub===''){render();return pull()}
  return renderItem(sub);
 };
}
applyView();
try{document.addEventListener('DOMContentLoaded',applyView)}catch(e){}
try{setTimeout(applyView,0)}catch(e){}
try{setTimeout(applyView,600)}catch(e){}
})();
