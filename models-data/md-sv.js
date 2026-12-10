// تحسينات الحفظ: الشخصيات (طبقة/خامة/إضاءة ذاتية/حركة) والفيديو
(function(){
const KEYS=['ly','mt','em','ak','col'];
const MAXV=10*1024*1024;let cache=new WeakMap(),skipped=0;
const tb=()=>{let t=document.getElementById('svToast');if(!t){t=document.createElement('div');t.id='svToast';t.style.cssText='position:fixed;left:8px;right:8px;top:60px;z-index:99;background:#7a4a10;color:#fff;border-radius:8px;padding:8px;font-size:12px;display:none';document.body.appendChild(t)}return t};
const toast=m=>{const t=tb();t.textContent=m;t.style.display='block';setTimeout(()=>t.style.display='none',6000)};
// تخزين الفيديو كـ data URL في الخلفية عشان الحفظ يبقى متزامن
function grab(){try{items.forEach(o=>{const b=o.userData.bb;if(!b||cache.has(o))return;const src=b.v&&b.v.src;if(!src)return;cache.set(o,{st:'wait'});
 if(src.startsWith('data:')){cache.set(o,{st:'ok',d:src});return}
 fetch(src).then(r=>r.blob()).then(bl=>{if(bl.size>MAXV){cache.set(o,{st:'big',n:bl.size});return}const fr=new FileReader();fr.onload=()=>cache.set(o,{st:'ok',d:fr.result});fr.readAsDataURL(bl)}).catch(()=>cache.set(o,{st:'err'}))})}catch(e){}}
setInterval(grab,1000);
const _js=JSON.stringify;
JSON.stringify=function(v,...a){if(v&&typeof v==='object'&&Array.isArray(v.items)&&v.W!==undefined&&!v.CH&&!window.__opsCap){try{
 const ch=items.filter(o=>o.userData.ch).map(o=>{const r={x:o.position.x,z:o.position.z};KEYS.forEach(k=>{if(o.userData[k]!==undefined&&o.userData[k]!==null)r[k]=o.userData[k]});return r});
 if(ch.length)v.CH=ch;
 const vd=[];let miss=0;items.filter(o=>o.userData.bb).forEach(o=>{const c=cache.get(o);if(!c||c.st!=='ok'){miss++;return}const b=o.userData.bb||{};
  const rec={d:c.d,n:o.userData.name,x:o.position.x,z:o.position.z,r:o.rotation.y,y:o.position.y,s:o.userData.sc};
  // b.m و b.u شكل قديم للـbillboard، ومفيش حاجة في التطبيق الحالي بتعملهم: أي قراءة منهم من غير حماية
  // كانت بترمي استثناء جوه الـtry اللي بره، فالحفظ كان بيخسر الـCH (الكراكتر) والـVD كله مع بعض.
  try{if(b.m&&b.m.scale&&isFinite(b.m.scale.y))rec.h=b.m.scale.y}catch(e){}
  try{['sim','smo','spill','key'].forEach(k=>{const u=b.u&&b.u[k];if(u&&u.value!==undefined)rec[k==='spill'?'sp':k]=(u.value&&u.value.toArray)?u.value.toArray():u.value})}catch(e){}
  try{if(b.face!==undefined)rec.face=b.face;if(b.shadow!==undefined)rec.shadow=b.shadow;if(b.ar!==undefined)rec.ar=b.ar}catch(e){}
  vd.push(rec)});
 if(vd.length)v.VD=vd;if(miss){skipped=miss;setTimeout(()=>toast('تنبيه: '+miss+' فيديو ما اتحفظش (كبير أكتر من 10MB أو لسه بيتجهز). جرب تحفظ تاني بعد ثانيتين، أو صغّر الفيديو.'),50)}}catch(e){console.warn(e)}}
 return _js.call(this,v,...a)};
function applyCh(c,o){KEYS.forEach(k=>{if(c[k]!==undefined)o.userData[k]=c[k]});if(window.lyApply)lyApply();if(c.col!==undefined&&window.mtApplyAll)try{mtApplyAll()}catch(e){}}
const _lr=window.loadRoom;
window.loadRoom=function(d){const r=_lr(d);if(!d||window.__opsClone)return r;
 if(d.CH&&d.CH.length){const todo=d.CH.slice();let tries=0;const t=setInterval(()=>{tries++;const cs=items.filter(o=>o.userData.ch&&!o.userData.__svDone);
  for(let i=todo.length-1;i>=0;i--){const c=todo[i];let best=null,bd=1e9;cs.forEach(o=>{if(o.userData.__svDone)return;const dd=Math.hypot(o.position.x-c.x,o.position.z-c.z);if(dd<bd){bd=dd;best=o}});if(best&&bd<.05){best.userData.__svDone=1;applyCh(c,best);todo.splice(i,1)}}
  if(!todo.length||tries>60)clearInterval(t)},500)}
 // رجوع الفيديو: مفيش addBillboardVideo في الريبو، والنداء عليها كان بيرمي TypeError جوه loadRoom فيوقف
 // باقي الرجوع. بقى كل سجل بيتعامل لوحده: بنلاقي السطح اللي رجع من d.items (بالاسم، وإلا الأقرب على الأرض)
 // ونحط عليه نفس الكليب اللي كان محفوظ من مسار «فيديو من جهازك». سجل بايظ بيعدّي بهدوء من غير ما يوقف حاجة.
 function vdApply(c){
  if(!c||typeof c!=='object')return false;
  const src=(typeof c.d==='string'&&c.d.length>8&&/^data:/.test(c.d))?c.d:''; // اللي الكود ده بيكتبه دايمًا data URL
  if(!src)return false; // سجل من غير فيديو = بايظ، بيتعدّى ومش بيعمل شاشة فاضية
  let o=null;
  try{
   const cand=items.filter(x=>x&&x.userData&&(x.userData.kind==='vid'||x.userData.bb));
   if(c.n)o=cand.find(x=>x.userData.name===c.n)||null;
   if(!o&&cand.length){let bd=1e9;cand.forEach(x=>{const dd=Math.hypot((x.position.x||0)-(+c.x||0),(x.position.z||0)-(+c.z||0));if(dd<bd){bd=dd;o=x}});if(bd>2.5)o=null}
  }catch(e){o=null}
  // مفيش سطح في الغرفة يستقبل السجل: نعمل واحد بمساره الحالي بدل ما نبلع السجل
  if(!o&&window.vidApi&&typeof vidApi.rebuild==='function'){
   try{o=vidApi.rebuild({k:'flat',q:'hd',x:+c.x||0,y:+c.y||0,z:+c.z||0,ry:+c.r||0})}catch(e){o=null}
  }
  if(!o)return false;
  if(window.vidApi&&typeof vidApi.useUserFile==='function'){
   try{fetch(src).then(r=>r.blob()).then(bl=>{if(!bl||!bl.size)return;try{vidApi.useUserFile(new File([bl],'restored.mp4',{type:bl.type||'video/mp4'}))}catch(e){}}).catch(()=>{})}catch(e){}
  }
  return true;
 }
 if(d.VD&&d.VD.length){let bad=0;d.VD.forEach(c=>{try{if(!vdApply(c))bad++}catch(e){bad++}});
  if(bad)setTimeout(()=>toast('تنبيه: '+bad+' فيديو ما اترجعش من الملف'),400)}
 return r};
window.svInfo=()=>({skipped,cached:items.filter(o=>o.userData.bb).map(o=>(cache.get(o)||{}).st)});
})();
;(function(){const s=document.createElement("script");s.src="models-data/md-glb.js";document.body.appendChild(s)})();
