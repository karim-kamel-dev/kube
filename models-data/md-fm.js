// ===== خامة لكل فيس، إسقاط بدون تمطيط، صورة من عندك =====
(function(){
"use strict";
const $=id=>document.getElementById(id);
const J=x=>JSON.stringify(x);
// ---------- عمليات ----------
QX.fm=function(Q,op){const set=new Set(op.u||[]);Q.forEach(q=>{if(set.has(q.uid)){if(op.m)q.mk=op.m;else delete q.mk}})};
// نشر الخامة مع القطع/التنعيم/التناسق: بنلف العمليات الموجودة
['cut','sd','mir'].forEach(n=>{const f=QX[n];QX[n]=function(Q,op,uidc,vk,qn){const before=new Map(Q.map(q=>[q.uid,q.mk]));const n0=Q.length;const old=Q.slice();f.call(QX,Q,op,uidc,vk,qn);
 // أي فيس جديد بياخد خامة أقرب فيس قديم (بنفس المركز تقريبا)
 const mk=old.filter(q=>q.mk&&q.alive!==false);if(!mk.length)return;
 const cen=q=>{const c=new THREE.Vector3();q.v.forEach(p=>c.add(p));return c.multiplyScalar(.25)};
 const oc=mk.map(q=>({c:cen(q),m:q.mk,q}));
 Q.forEach(q=>{if(before.has(q.uid)||q.mk)return;const c=cen(q);let b=null,bd=1e9;
  const A=n==='mir'?null:1;oc.forEach(o=>{const d=c.distanceTo(o.c);if(d<bd){bd=d;b=o}});if(b&&bd<.35)q.mk=b.m})}});
// ---------- UV بدون تمطيط (إسقاط حسب اتجاه الفيس) ----------
function faceUV(g){const p=g.attributes.position,uv=new Float32Array(p.count*2);const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),n=new THREE.Vector3(),u=new THREE.Vector3(),v=new THREE.Vector3(),up=new THREE.Vector3(0,1,0),ex=new THREE.Vector3(1,0,0);
 for(let i=0;i+2<p.count;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2);n.copy(b).sub(a).cross(c.clone().sub(a));if(n.lengthSq()<1e-12){n.set(0,1,0)}n.normalize();
  const ref=Math.abs(n.y)>.95?ex:up;u.copy(ref).cross(n).normalize();v.copy(n).cross(u);
  [a,b,c].forEach((q,k)=>{uv[(i+k)*2]=q.dot(u);uv[(i+k)*2+1]=q.dot(v)})}
 g.setAttribute('uv',new THREE.BufferAttribute(uv,2))}
function meshesOf(o){const r=[];o.traverse(m=>{if(m.isMesh&&!m.userData.shadow&&!m.userData.marker&&m.geometry&&m.geometry.attributes.position)r.push(m)});return r}
function projTick(o){const mt=o.userData.mt;if(!mt||o.userData.light||o.userData.ch||o.userData.glb)return;
 meshesOf(o).forEach(m=>{const g=m.geometry;if(Array.isArray(m.material))return;
  if(mt.pj==='face'){if(g.userData._pj!=='face'){if(g.index)return;faceUV(g);g.userData._pj='face'}}
  else if(g.userData._pj==='face'){g.deleteAttribute('uv');g.userData._pj=null;m.userData._ms=null}})}
// ---------- خامات الفيسات ----------
const fmCache=new Map();
function matFor(base,k){const key=k+'|'+base.uuid;let m=fmCache.get(key);if(m)return m;
 m=base.clone();m.vertexColors=true;m.color.set(0xffffff);
 const g=(window.mtG||[]).find(x=>x.k===k);const cv=window.mtCanvas?mtCanvas(k):null;
 if(g&&cv){const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;t.repeat.set(g.t||1,g.t||1);m.map=t;
  const bc=window.mtBump?mtBump(k):null;if(bc){const bt=new THREE.CanvasTexture(bc);bt.wrapS=bt.wrapT=THREE.RepeatWrapping;bt.repeat.set(g.t||1,g.t||1);m.bumpMap=bt;m.bumpScale=(g.bp||0)*2}
  m.roughness=g.ro;m.metalness=(g.me||0)*.6;if(g.op){m.transparent=true;m.opacity=g.op}}
 m.needsUpdate=true;fmCache.set(key,m);return m}
function fmTick(o){const qe=o.userData.qed;if(!qe||!window.mtG)return;const m=o.userData.qmesh;if(!m)return;
 const has=qe.ops.some(x=>x.t==='x'&&x.k==='fm'&&x.m);
 const sig=m.geometry.uuid+':'+qe.ops.length+':'+has;if(m.userData._fmsig===sig)return;m.userData._fmsig=sig;
 if(!has){if(Array.isArray(m.material)){m.material=m.userData._fmbase||m.material[0]}m.geometry.clearGroups();return}
 const base=Array.isArray(m.material)?m.material[0]:m.material;m.userData._fmbase=base;
 const Q=quadsFromOps(qe.ops).filter(q=>q.alive);
 const kinds=['',...new Set(Q.map(q=>q.mk).filter(Boolean))];
 const mats=kinds.map((k,i)=>i?matFor(base,k):base);
 const g=m.geometry;faceUV(g);g.clearGroups();
 let st=0,cur=-1,n=0;Q.forEach(q=>{const idx=q.mk?kinds.indexOf(q.mk):0;if(idx!==cur){if(n)g.addGroup(st*6,n*6,cur);st+=n;n=0;cur=idx}n++});if(n)g.addGroup(st*6,n*6,cur);
 m.material=mats}
setInterval(()=>{try{items.forEach(o=>{projTick(o);fmTick(o)})}catch(e){}},500);
// ---------- صورة من عندك ----------
const UT={};let utN=0;
function regImage(k,img){const SZ=512,c=document.createElement('canvas');c.width=c.height=SZ;const x=c.getContext('2d');
 const s=Math.max(SZ/img.width,SZ/img.height),w=img.width*s,h=img.height*s;x.drawImage(img,(SZ-w)/2,(SZ-h)/2,w,h);
 mtCache[k]={c,h:null};if(!mtG.find(g=>g.k===k))mtG.push({k,n:'صورتي '+(++utN),t:1,ro:.7,me:0,bp:0,cat:'أخرى',col:()=>[200,200,200],h:null});
 const o=document.createElement('canvas');o.width=o.height=256;o.getContext('2d').drawImage(c,0,0,256,256);UT[k]=o.toDataURL('image/jpeg',.82)}
function upload(file,done){const fr=new FileReader();fr.onload=()=>{const im=new Image();im.onload=()=>{const k='u'+Date.now().toString(36)+(utN+1);regImage(k,im);done&&done(k)};im.src=/** @type {string} */(fr.result)};fr.readAsDataURL(file)}
const _js=JSON.stringify;JSON.stringify=function(v,...a){if(v&&typeof v==='object'&&Array.isArray(v.items)&&v.W!==undefined&&!v.UT&&Object.keys(UT).length){try{v.UT=Object.assign({},UT)}catch(e){}}return _js.call(this,v,...a)};
const _lr=window.loadRoom;window.loadRoom=function(d){if(d&&d.UT&&!window.__opsClone){Object.keys(d.UT).forEach(k=>{if(mtCache[k])return;const im=new Image();im.onload=()=>{regImage(k,im);UT[k]=d.UT[k]};im.src=d.UT[k]})}return _lr(d)};
// ---------- بانل ----------
const pd=document.createElement('div');pd.id='fmp';
pd.style.cssText='display:none;position:fixed;top:140px;right:250px;z-index:8;background:#161b24ee;border:1px solid #2a3550;border-radius:10px;padding:8px;flex-direction:column;gap:5px;color:#dde;font-size:13px;width:230px;max-height:70vh;overflow-y:auto';
document.body.appendChild(pd);let dr=null,chosen='wood',info;
const B=(t,f)=>{const b=document.createElement('button');b.textContent=t;b.onclick=f;b.style.cssText='min-height:38px;flex:1 1 60px';return b};
const row=(...a)=>{const r=document.createElement('div');r.style.cssText='display:flex;gap:4px;flex-wrap:wrap;align-items:center';a.forEach(x=>r.appendChild(x));return r};
const lab=t=>{const d=document.createElement('div');d.textContent=t;d.style.cssText='font-size:11px;color:#9ab';return d};
let tm;function msg(t){if(info){info.textContent=t;clearTimeout(tm);tm=setTimeout(()=>info.textContent='',2500)}}
function pushFm(m){const G=sel;if(!G||!G.userData.qed){msg('اختار مكعب شبكة وفيسات');return}const qe=G.userData.qed;if(!qe.sel.size){msg('اختار فيسات الأول (نمط فيس)');return}
 qe.ops.push({t:'x',k:'fm',u:[...qe.sel],m});qedRebuild(G);qedUIv();msg(m?'اتطبقت على '+qe.sel.size+' فيس':'اتمسحت')}
function build(){pd.innerHTML='';
 const h=document.createElement('div');h.textContent='⠿ اسحب من هنا';h.style.cssText='background:#2a3550;border-radius:6px;text-align:center;padding:6px;font-size:11px;color:#9ab;touch-action:none;cursor:grab';
 h.onpointerdown=e=>{const r=pd.getBoundingClientRect();dr={dx:e.clientX-r.left,dy:e.clientY-r.top};h.setPointerCapture&&h.setPointerCapture(e.pointerId)};
 h.onpointermove=e=>{if(!dr)return;pd.style.left=Math.max(0,e.clientX-dr.dx)+'px';pd.style.top=Math.max(0,e.clientY-dr.dy)+'px';pd.style.right='auto'};h.onpointerup=()=>{dr=null};pd.appendChild(h);
 const t=document.createElement('div');t.style.cssText='display:flex;justify-content:space-between';t.innerHTML='<b>🧱 خامة لكل فيس</b>';const x=B('×',()=>pd.style.display='none');x.style.flex='none';x.style.minHeight='0';t.appendChild(x);pd.appendChild(t);
 pd.appendChild(lab('1) اختار فيسات من محرر الفيسات  2) اختار الخامة  3) طبّق'));
 const sl=document.createElement('select');sl.style.cssText='width:100%;min-height:36px';(window.mtG||[]).forEach(g=>{const o=document.createElement('option');o.value=g.k;o.textContent=(g.cat||'')+' · '+g.n;sl.appendChild(o)});sl.value=chosen;sl.onchange=()=>chosen=sl.value;pd.appendChild(sl);
 pd.appendChild(row(B('طبّق على الفيسات المختارة',()=>pushFm(chosen))));
 pd.appendChild(row(B('امسح خامة الفيسات المختارة',()=>pushFm(''))));
 pd.appendChild(lab('إسقاط الخامة على المجسم (للخامة العادية 🎨): «صندوق» بيمط على الأوجه المايلة، «حسب الفيس» لأ'));
 const pj=document.createElement('select');pj.style.cssText='width:100%;min-height:36px';pj.innerHTML='<option value="box">صندوق (الافتراضي)</option><option value="face">حسب اتجاه الفيس (بدون تمطيط)</option>';
 pj.value=(sel&&sel.userData.mt&&sel.userData.mt.pj)||'box';pj.onchange=()=>{if(!sel||!sel.userData.mt){msg('حط خامة 🎨 على المجسم الأول');pj.value='box';return}sel.userData.mt.pj=pj.value;msg('اتغير الإسقاط')};pd.appendChild(pj);
 pd.appendChild(lab('صورة من الموبايل أو الكمبيوتر كخامة (بتتصغر 512 بكسل، وبتتحفظ مع الغرفة)'));
 const fi=document.createElement('input');fi.type='file';fi.accept='image/*';fi.style.display='none';fi.onchange=()=>{const f=fi.files[0];if(!f)return;upload(f,k=>{chosen=k;build();const G=sel;if(G&&G.userData.qed&&G.userData.qed.sel.size){pushFm(k)}else if(G&&window.mtSet){mtSet({k});msg('اتحطت صورتك على المجسم')}else msg('اتحفظت. اختار مجسم')});fi.value=''};pd.appendChild(fi);
 pd.appendChild(row(B('📷 اختار صورة',()=>fi.click())));
 info=document.createElement('div');info.style.cssText='font-size:11px;color:#9ab';pd.appendChild(info)}
const dl=$('del'),ob=document.createElement('button');ob.textContent='🧱 خامة فيس';dl.parentNode.insertBefore(ob,dl);
ob.onclick=()=>{if(pd.style.display==='flex')pd.style.display='none';else{build();pd.style.display='flex'}};
window.fmTest={pushFm,faceUV,upload,regImage,UT,tick:()=>items.forEach(o=>{projTick(o);fmTick(o)})};
})();
;(function(){const s=document.createElement("script");s.src="models-data/md-lim.js";document.body.appendChild(s)})();
