// تصدير GLB (GLTFExporter محلي في models-data/md-glbex.js — من غير أي طلب شبكة)
(function(){
let EX=null;
function load(){if(EX)return Promise.resolve(EX);
 return new Promise(function(res,rej){
  if(window.GLTFExporter){EX=window.GLTFExporter;return res(EX)}
  const s=document.createElement('script');s.src='models-data/md-glbex.js';
  s.onload=function(){if(window.GLTFExporter){EX=window.GLTFExporter;res(EX)}else rej(new Error('md-glbex.js اتحمل بس GLTFExporter مش موجود'))};
  s.onerror=function(){rej(new Error('md-glbex.js مش وصل'))};
  document.body.appendChild(s)})}
const note=t=>{let d=document.getElementById('glbNote');if(!d){d=document.createElement('div');d.id='glbNote';d.style.cssText='position:fixed;left:8px;right:8px;top:60px;z-index:99;background:#1f4f6f;color:#fff;border-radius:8px;padding:8px;font-size:12px';document.body.appendChild(d)}d.textContent=t;d.style.display='block';clearTimeout(d._t);d._t=setTimeout(()=>d.style.display='none',7000)};
window.glbExport=async function(opts={}){
 const E=await load();const list=items.filter(o=>!o.userData.light&&!o.userData.bb&&o.visible!==false&&(!window.lyOk||1));
 const skipped=items.length-list.length;
 if(!list.length){note('مفيش حاجة تتصدّر');return null}
 const tmp=new THREE.Group();const par=list.map(o=>o.parent);
 // نسخ عالمية بدون ما نلمس المشهد: نصدّر الأغراض نفسها (الأب furn)
 const ex=new E();
 const anims=[];list.forEach(o=>{const c=o.userData.ch;if(c&&c.clips){const cl=c.clips[c.clip];if(cl)anims.push(cl)}});
 return new Promise((res,rej)=>ex.parse(list,r=>{const bl=new Blob([r],{type:'model/gltf-binary'});res({blob:bl,n:list.length,skipped,anims:anims.length})},e=>{rej(e)},{binary:true,onlyVisible:true,animations:anims,maxTextureSize:1024}))};
const dl=$('del'),b=document.createElement('button');b.textContent='📦 GLB';dl.parentNode.insertBefore(b,dl);
b.onclick=async()=>{try{note('بيجهّز GLB…');const r=await glbExport();if(!r)return;const a=document.createElement('a');a.href=URL.createObjectURL(r.blob);a.download='ghorfa-'+Date.now()+'.glb';document.body.appendChild(a);a.click();a.remove();
 note('اتصدّر '+r.n+' عنصر ('+Math.round(r.blob.size/1024)+'KB)'+(r.skipped?' · '+r.skipped+' ما اتصدّرش (مصابيح/فيديو)':''))}catch(e){note('فشل التصدير: '+(e&&e.message||e))}};
})();
;(function(){const s=document.createElement("script");s.src="models-data/md-st.js";document.body.appendChild(s)})();
