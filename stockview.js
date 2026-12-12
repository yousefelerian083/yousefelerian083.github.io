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
function leftOf(e){
 const T=iso(t0());
 if(!/^\d{4}-\d{2}-\d{2}$/.test(String(e||'')))return{txt:'تاريخ الانتهاء ناقص — دوس على الصنف وعدّله',c:'bad'};
 if(e<T){const m=diffM(e,T);return{txt:'منتهي من '+m+' شهر و '+daysBetween(addM(e,m),T)+' يوم',c:'red'}}
 const m=diffM(T,e);const d=daysBetween(addM(T,m),e);
 return{txt:'باقي '+m+' شهر و '+d+' يوم',c:daysBetween(T,e)<=3?'red':(e<=addM(T,alertMonths())?'yel':'grn')};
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
function grouped(){
 const m=new Map();
 live().forEach(i=>{const k=pkey(i);if(!m.has(k))m.set(k,[]);m.get(k).push(i)});
 const g=[...m.values()];
 g.forEach(v=>v.sort((a,b)=>String(a.exp)<String(b.exp)?-1:1));
 g.sort((a,b)=>{const d=RANK[worstOf(a)]-RANK[worstOf(b)];if(d)return d;return String(a[0].exp)<String(b[0].exp)?-1:1});
 return g;
}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function money(n){return String(Number(n||0))}
const COL={red:['#fee2e2','#b91c1c','#dc2626'],yel:['#fef3c7','#92400e','#f59e0b'],grn:['#dcfce7','#166534','#16a34a'],bad:['#e5e7eb','#374151','#6b7280']};
const WORD={red:'منتهي',yel:'قريب',grn:'سليم',bad:'ناقص'};

function summary(){
 const g=grouped();let red=0,yel=0,grn=0;
 g.forEach(v=>{const w=worstOf(v);w==='red'?red++:w==='yel'?yel++:w==='grn'?grn++:0});
 return {total:g.length,rows:live().length,red,yel,grn};
}
function render(){
 MODE='list';OPEN=null;
 if(typeof $!=='function')return;
 $('ttl').textContent='Stock';
 const s=summary();
 const rows=grouped().filter(g=>{
   if(!Q)return true;
   const q=Q.toLowerCase();
   return g.some(i=>(i.name+' '+i.barcode).toLowerCase().indexOf(q)>=0);
 });
 const chips=[
  {t:money(s.total)+' صنف',c:'var(--pr)',bg:'rgba(37,99,235,.10)'},
  {t:money(s.red)+' منتهي',c:'#b91c1c',bg:'#fee2e2'},
  {t:money(s.yel)+' قريب',c:'#92400e',bg:'#fef3c7'},
  {t:money(s.grn)+' سليم',c:'#166534',bg:'#dcfce7'}
 ].map(c=>'<span style="font-size:12px;padding:5px 10px;border-radius:99px;background:'+c.bg+';color:'+c.c+';white-space:nowrap">'+c.t+'</span>').join('');
 const list=rows.length?rows.map(g=>{
   const i=g[0],w=worstOf(g),l=leftOf(i.exp),co=COL[w]||COL.grn;
   const name=i.name||i.barcode||'صنف بدون اسم';
   const extra=g.length>1?' · '+g.length+' دفعات':'';
   return '<div class="card" style="cursor:pointer;border-right:4px solid '+co[2]+';padding:12px 14px" onclick="STK.open(\''+esc(i.id)+'\')">'
    +'<div style="display:flex;align-items:flex-start;gap:8px">'
    +'<div style="flex:1;min-width:0"><b style="font-size:15px;display:block;line-height:1.5">'+esc(name)+'</b>'
    +'<div style="font-size:12px;color:var(--mut);margin-top:3px">عدد '+esc(i.qty)+extra+' · ينتهي '+dmy(i.exp)+'</div></div>'
    +'<span style="font-size:11px;padding:3px 8px;border-radius:99px;background:'+co[0]+';color:'+co[1]+';white-space:nowrap">'+WORD[w]+'</span>'
    +'</div><div style="font-size:12px;color:'+co[1]+';margin-top:7px">'+esc(l.txt)+'</div></div>';
 }).join(''):'<div class="card" style="text-align:center;color:var(--mut);padding:26px;line-height:1.9">'
   +(Q?'مفيش صنف بالاسم ده':'مفيش أصناف لسه')+'</div>';
 $('app').innerHTML=
  '<button class="btn" style="margin-bottom:10px" onclick="STK.add()">+ صنف جديد</button>'
  +'<div style="display:flex;gap:6px;overflow-x:auto;padding-bottom:10px;-webkit-overflow-scrolling:touch">'+chips+'</div>'
  +'<div style="display:flex;gap:8px;margin-bottom:10px">'
  +'<input id="stkq" value="'+esc(Q)+'" oninput="STK.filter(this.value)" placeholder="دوّر بالاسم أو الباركود" style="flex:1;min-width:0;padding:11px 13px;border:1px solid var(--bd);border-radius:14px;background:var(--card);color:var(--tx);font-size:14px">'
  +'<button onclick="STK.scan(\'search\')" aria-label="امسح باركود للبحث" style="border:1px solid var(--bd);border-radius:14px;padding:0 14px;background:var(--card);color:var(--tx);font-size:19px">▣</button></div>'
  +list;
}
function renderItem(id){
 MODE='item';OPEN=id;
 const all=live().filter(i=>String(i.id)===String(id));
 if(!all.length)return render();
 const i=all[0],sib=live().filter(x=>x.id!==i.id&&pkey(x)===pkey(i)).sort((a,b)=>String(a.exp)<String(b.exp)?-1:1);
 const w=worstOf([i]),l=leftOf(i.exp),co=COL[w]||COL.grn;
 const meta=[i.cat,i.ret,i.loc&&('رف '+i.loc),i.sup&&('مورد '+i.sup)].filter(Boolean).map(esc).join(' • ');
 const others=sib.length?'<div class="card"><b style="font-size:14px">دفعات تانية لنفس الصنف</b>'
   +sib.map(x=>{const xl=leftOf(x.exp),xc=COL[xl.c]||COL.grn;
     return '<div style="display:flex;align-items:center;gap:8px;margin-top:9px;padding-top:9px;border-top:1px solid var(--bd)">'
      +'<div style="flex:1;min-width:0"><b style="font-size:14px">عدد '+esc(x.qty)+'</b><div style="font-size:12px;color:var(--mut)">ينتهي '+dmy(x.exp)+'</div></div>'
      +'<span style="font-size:11px;color:'+xc[1]+'">'+esc(xl.txt)+'</span></div>'}).join('')+'</div>':'';
 $('app').innerHTML=
  '<button class="back" onclick="STK.back()">رجوع</button>'
  +'<div class="card" style="border-right:4px solid '+co[2]+'">'
  +'<b style="font-size:17px;line-height:1.6">'+esc(i.name||i.barcode||'صنف بدون اسم')+'</b>'
  +'<div style="margin-top:8px;font-size:14px;line-height:2">عدد '+esc(i.qty)+'<br>ينتهي '+dmy(i.exp)+'<br><span style="color:'+co[1]+'">'+esc(l.txt)+'</span>'
  +(i.barcode?'<br><span style="color:var(--mut);font-size:13px">باركود '+esc(i.barcode)+'</span>':'')
  +(meta?'<br><span style="color:var(--mut);font-size:13px">'+meta+'</span>':'')
  +(i.synced?'':'<br><span style="color:var(--mut);font-size:12px">محفوظ على التليفون — هيتزامن مع الشيت أول ما النت يشتغل</span>')
  +'</div></div>'+others
  +'<button class="btn" style="margin-top:4px" onclick="STK.add(\''+esc(i.barcode||'')+'\',\''+esc(i.name||'')+'\')">+ دفعة جديدة للصنف ده</button>';
}
function renderAdd(bc,nm){
 MODE='add';
 $('ttl').textContent='Stock';
 $('app').innerHTML=
  '<button class="back" onclick="STK.back()">رجوع</button>'
  +'<div class="card">'
  +'<b style="font-size:15px">صنف جديد</b>'
  +'<div style="margin-top:12px;font-size:13px;color:var(--mut)">الاسم</div>'
  +'<input id="skn" value="'+esc(nm||'')+'" placeholder="مثال: جبنة رومي" style="width:100%;margin-top:6px;padding:11px 13px;border:1px solid var(--bd);border-radius:14px;background:var(--bg);color:var(--tx);font-size:15px">'
  +'<div style="margin-top:10px;font-size:13px;color:var(--mut)">الباركود (اختياري)</div>'
  +'<div style="display:flex;gap:8px;margin-top:6px">'
  +'<input id="skb" value="'+esc(bc||'')+'" inputmode="numeric" placeholder="امسحه أو اكتبه" style="flex:1;min-width:0;padding:11px 13px;border:1px solid var(--bd);border-radius:14px;background:var(--bg);color:var(--tx);font-size:15px">'
  +'<button onclick="STK.scan()" aria-label="امسح الباركود بالكاميرا" style="border:0;border-radius:14px;padding:0 16px;background:var(--pr);color:#fff;font-size:20px;line-height:1">▣</button></div>'
  +'<div style="display:flex;gap:10px;margin-top:10px">'
  +'<div style="flex:1"><div style="font-size:13px;color:var(--mut)">العدد</div><input id="skq" value="1" inputmode="numeric" style="width:100%;margin-top:6px;padding:11px 13px;border:1px solid var(--bd);border-radius:14px;background:var(--bg);color:var(--tx);font-size:15px"></div>'
  +'<div style="flex:1.4"><div style="font-size:13px;color:var(--mut)">ينتهي في</div><input id="ske" inputmode="numeric" placeholder="12/3/2027" style="width:100%;margin-top:6px;padding:11px 13px;border:1px solid var(--bd);border-radius:14px;background:var(--bg);color:var(--tx);font-size:15px"></div></div>'
  +'<div id="skerr" style="display:none;margin-top:10px;font-size:13px;color:#b91c1c"></div>'
  +'</div>'
  +'<button class="btn" style="margin-top:4px" onclick="STK.save()">حفظ الصنف</button>';
}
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
window.STK={
 open:id=>{NAVS.push({k:'list'});renderItem(id)},
 back:()=>{STK.subBack()},
 dirty:()=>{if(MODE!=='add')return false;const g=id=>{const e=document.getElementById(id);return e?String(e.value||'').trim():''};return !!(g('skn')||g('skb')||g('ske')||(g('skq')&&g('skq')!=='1'))},
 subBack:()=>{if(MODE==='add'){if(OPEN){renderItem(OPEN);return true}render();return true}if(MODE==='add'&&OPEN){if(NAVS.length)NAVS.pop();renderItem(OPEN);return true}if(MODE==='item'){NAVS.length=0;render();return true}if(MODE==='list'){NAVS.length=0;return false}return false},
 add:(bc,nm)=>{NAVS.push({k:'list'});renderAdd(bc,nm)},
 filter:v=>{Q=v;const a=document.getElementById('stkq');const pos=a?a.selectionStart:0;render();const b=document.getElementById('stkq');if(b){b.focus();try{b.setSelectionRange(pos,pos)}catch(e){}}},
 save:()=>{
  const g=id=>{const e=document.getElementById(id);return e?e.value:''};
  const name=String(g('skn')||'').trim(),bc=String(g('skb')||'').trim().replace(/\s+/g,'');
  const qty=+lat(g('skq')).replace(/[^\d.]/g,'')||1;
  const rawExp=g('ske'),exp=parseD(rawExp);
  if(!name&&!bc)return err('اكتب اسم الصنف أو الباركود');
  if(!exp)return err('تاريخ الانتهاء مش مفهوم — اكتبه زي 12/3/2027');
  const it={id:uid(),barcode:bc,name:name,qty:qty>0?qty:1,exp:exp,cat:'',loc:'',sup:'',ret:'',synced:false,at:new Date().toISOString()};
  const arr=rd(KEY,[]);arr.push(it);
  if(!wr(KEY,arr))return err('مساحة التليفون مليانة — امسح حاجة وجرّب تاني');
  try{if(typeof toast==='function')toast('اتحفظ')}catch(e){}
  syncUp(it);OPEN=it.id;renderItem(it.id);
 }
};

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
STK.stopScan=function(){skClose()};


function unsaved(){
  if(MODE!=='add')return false;
  const g=id=>{const e=document.getElementById(id);return e?String(e.value||'').trim():''};
  return !!(g('skn')||g('skb')||g('ske')||(g('skq')&&g('skq')!=='1'));
}

function applyView(){window.viewStock=function(){render();pull()}}
applyView();
try{document.addEventListener('DOMContentLoaded',applyView)}catch(e){}
try{setTimeout(applyView,0)}catch(e){}
try{setTimeout(applyView,600)}catch(e){}
})();
