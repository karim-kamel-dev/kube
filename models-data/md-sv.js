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
 const vd=[];let miss=0;items.filter(o=>o.userData.bb).forEach(o=>{const c=cache.get(o);if(!c||c.st!=='ok'){miss++;return}const b=o.userData.bb;
  vd.push({d:c.d,n:o.userData.name,x:o.position.x,z:o.position.z,r:o.rotation.y,y:o.position.y,s:o.userData.sc,h:b.m.scale.y,sim:b.u.sim.value,smo:b.u.smo.value,sp:b.u.spill.value,key:b.u.key.value.toArray(),face:b.face,shadow:b.shadow,mu:b.v.muted,ly:o.userData.ly})});
 if(vd.length)v.VD=vd;if(miss){skipped=miss;setTimeout(()=>toast('تنبيه: '+miss+' فيديو ما اتحفظش (كبير أكتر من 10MB أو لسه بيتجهز). جرب تحفظ تاني بعد ثانيتين، أو صغّر الفيديو.'),50)}}catch(e){console.warn(e)}}
 return _js.call(this,v,...a)};
function applyCh(c,o){KEYS.forEach(k=>{if(c[k]!==undefined)o.userData[k]=c[k]});if(window.lyApply)lyApply();if(c.col!==undefined&&window.mtApplyAll)try{mtApplyAll()}catch(e){}}
const _lr=window.loadRoom;
window.loadRoom=function(d){const r=_lr(d);if(!d||window.__opsClone)return r;
 if(d.CH&&d.CH.length){const todo=d.CH.slice();let tries=0;const t=setInterval(()=>{tries++;const cs=items.filter(o=>o.userData.ch&&!o.userData.__svDone);
  for(let i=todo.length-1;i>=0;i--){const c=todo[i];let best=null,bd=1e9;cs.forEach(o=>{if(o.userData.__svDone)return;const dd=Math.hypot(o.position.x-c.x,o.position.z-c.z);if(dd<bd){bd=dd;best=o}});if(best&&bd<.05){best.userData.__svDone=1;applyCh(c,best);todo.splice(i,1)}}
  if(!todo.length||tries>60)clearInterval(t)},500)}
 if(d.VD&&d.VD.length){d.VD.forEach(c=>{const n0=items.length;window.addBillboardVideo(c.d);let tries=0;const t=setInterval(()=>{tries++;const o=items.slice(n0).find(x=>x.userData.bb);if(o){clearInterval(t);const b=o.userData.bb;
   o.userData.name=c.n;o.position.set(c.x,c.y||0,c.z);o.rotation.y=c.r||0;if(c.s)o.userData.sc=c.s;b.m.scale.set(c.h*b.ar,c.h,1);b.u.sim.value=c.sim;b.u.smo.value=c.smo;b.u.spill.value=c.sp;b.u.key.value.set(...c.key);b.face=c.face;b.shadow=c.shadow;b.v.muted=c.mu!==false;if(c.ly!==undefined)o.userData.ly=c.ly;cache.set(o,{st:'ok',d:c.d});if(window.lyApply)lyApply()}else if(tries>60)clearInterval(t)},300)})}
 return r};
window.svInfo=()=>({skipped,cached:items.filter(o=>o.userData.bb).map(o=>(cache.get(o)||{}).st)});
})();
;(function(){const s=document.createElement("script");s.src="models-data/md-glb.js";document.body.appendChild(s)})();
