// تصدير الموديل: GLB · OBJ+MTL · STL · GLTF+BIN · PLY · USDZ
// كل المصدرات محلية في models-data (three.js 0.160.1) — مفيش أي طلب شبكة، وكل ملف بيتحمّل أول
// مرة تتصدّر بيه الصيغة بتاعته بس.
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
 // the shape is checked by manifold-3d before it goes out: a body that is not a closed solid cannot be
 // cut, printed or lit properly downstream, and the check is the library that would cut it refusing to
 // build one. It does not stop the export - the file is what he asked for - it says so in the note.
 let solid=null;
 try{solid=(window.edApi&&window.edApi.solid)?await window.edApi.solid():null}catch(e){solid=null}
 const ex=new E();
 const anims=[];list.forEach(o=>{const c=o.userData.ch;if(c&&c.clips){const cl=c.clips[c.clip];if(cl)anims.push(cl)}});
 // the shadow blob and the bounding plate are children of the object, and exportRoot() drops them for
 // OBJ/STL/PLY/USDZ. GLB handed the object straight to GLTFExporter, so every GLB carried the shadow
 // as a second mesh: a flat quad, 2 m2 on a 1 m body, which reads downstream as a stray sheet (and as
 // a hole to anything that fills holes). Hidden for the length of the parse instead of cloned, so the
 // animations keep the nodes they were bound to.
 const hid=[];
 list.forEach(o=>{o.traverse(x=>{if(x!==o&&x.isMesh&&x.userData&&(x.userData.shadow||x.userData.bb)&&x.visible!==false){hid.push([x,x.visible]);x.visible=false}})});
 const show=()=>{hid.forEach(h=>{h[0].visible=h[1]});hid.length=0};
 return new Promise((res,rej)=>ex.parse(list,r=>{show();const bl=new Blob([r],{type:'model/gltf-binary'});res({blob:bl,n:list.length,skipped,anims:anims.length,solid})},e=>{show();rej(e)},{binary:true,onlyVisible:true,animations:anims,maxTextureSize:1024}))};

// ---------- مشترك بين الصيغ التانية ----------
const LOADED={};
function script(src){if(!LOADED[src])LOADED[src]=new Promise(function(res,rej){
 const s=document.createElement('script');s.src=src;s.onload=function(){res()};s.onerror=function(){rej(new Error(src+' مش وصل'))};document.body.appendChild(s)});
 return LOADED[src]}
async function need(srcs,check,what){for(const s of srcs)await script(s);if(check&&!check())throw new Error(what+' اتحمل بس مش موجود')}
const pick=()=>items.filter(o=>!o.userData.light&&!o.userData.bb&&o.visible!==false&&(!window.lyOk||1));
const stamp=()=>'ghorfa-'+Date.now();
function save(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),8000)}
const kb=n=>Math.round(n/1024)+'KB';
// المصدرات اللي بتشتغل على أصل واحد (OBJ/STL/PLY/USDZ) بتلف على كل الميشات ومش بتشوف visible،
// فبنجهّز جذر مؤقت فيه نسخ بنفس مكانها في العالم، من غير هيلبر الظل ولا المصابيح ولا المخفي.
function exportRoot(list){
 const g=new THREE.Group();
 list.forEach(o=>{
  o.updateMatrixWorld(true);
  const c=o.clone(true);
  const kill=[];
  c.traverse(x=>{if(x!==c&&(x.visible===false||(x.userData&&(x.userData.shadow||x.userData.light||x.userData.bb))))kill.push(x)});
  kill.forEach(x=>{if(x.parent)x.parent.remove(x)});
  c.matrix.copy(o.matrixWorld);c.matrix.decompose(c.position,c.quaternion,c.scale);c.matrixAutoUpdate=true;
  g.add(c)});
 g.updateMatrixWorld(true);
 return g;
}
const animsOf=list=>{const a=[];list.forEach(o=>{const c=o.userData.ch;if(c&&c.clips){const cl=c.clips[c.clip];if(cl)a.push(cl)}});return a};
function zipFiles(files){return new Blob([window.fflate.zipSync(files)],{type:'application/zip'})}
// ملف واحد لو الصيغة ملف واحد، ولو محتاجة أكتر من ملف بنزّلها في zip واحد: أضمن من تنزيلين ورا
// بعض على موبايل (كروم بيبلع التنزيل التاني أحيانًا)، والـOBJ بيفضل لاقي الـMTL جنبه.
function pack(files,base,type){
 const names=Object.keys(files);
 if(names.length===1){const b=new Blob([files[names[0]]],{type});save(b,names[0]);return b}
 const z=zipFiles(files);save(z,base+'.zip');return z;
}
// ---------- OBJ + MTL ----------
const num=v=>+v.toFixed(6);
function nameMaterials(root){
 const mats=new Map();let k=0;
 root.traverse(m=>{
  if(!m.isMesh||!m.material)return;
  const arr=Array.isArray(m.material)?m.material:[m.material];
  arr.forEach(mat=>{
   if(!mat||typeof mat!=='object')return;
   let n=mat.name;
   if(!n||(mats.has(n)&&mats.get(n)!==mat)){n='mat_'+(k++);mat.name=n}
   mats.set(n,mat)});
 });
 return mats;
}
// OBJExporter بيكتب usemtl بالاسم بس، ومش بيعرف الميش اللي ليه أكتر من ماتيريال — بنخلي كل ميش
// على ماتيريال واحدة (الأكبر في مجموعاته) وقت التصدير وبعدين نرجّعها زي ما كانت.
function singleMaterial(root){
 const saved=[];
 root.traverse(m=>{
  if(!m.isMesh||!Array.isArray(m.material))return;
  let best=0,bl=-1;
  const g=m.geometry;
  if(g&&g.groups&&g.groups.length)g.groups.forEach(gr=>{if(gr.count>bl){bl=gr.count;best=gr.materialIndex||0}});
  saved.push([m,m.material]);
  m.material=m.material[best]||m.material[0];
 });
 return ()=>{saved.forEach(([m,mat])=>{m.material=mat})};
}
async function pngOf(img){
 try{
  const w=img.width||img.videoWidth||0,h=img.height||img.videoHeight||0;
  if(!w||!h)return null;
  const c=document.createElement('canvas');c.width=w;c.height=h;
  c.getContext('2d').drawImage(img,0,0,w,h);
  return await new Promise(r=>c.toBlob(b=>r(b),'image/png'));
 }catch(e){return null}
}
async function mtlText(mats){
 const files={};let ti=0;const out=[];
 for(const [name,mat] of mats){
  const c=mat.color||{r:1,g:1,b:1};
  const ro=typeof mat.roughness==='number'?mat.roughness:0.8;
  const me=typeof mat.metalness==='number'?mat.metalness:0;
  const op=typeof mat.opacity==='number'?mat.opacity:1;
  out.push('newmtl '+name);
  out.push('Kd '+num(c.r)+' '+num(c.g)+' '+num(c.b));
  out.push('Ka 0 0 0');
  out.push('Ks '+num(me)+' '+num(me)+' '+num(me));
  out.push('Ns '+Math.round((1-ro)*1000));
  out.push('d '+num(op));
  out.push('illum 2');
  const img=mat.map&&mat.map.image;
  if(img){
   const png=await pngOf(img);
   if(png){const fn='tex_'+(ti++)+'.png';files[fn]=new Uint8Array(await png.arrayBuffer());out.push('map_Kd '+fn)}
  }
  out.push('');
 }
 return {text:out.join('\n'),files};
}
async function exportOBJ(){
 const list=pick();
 if(!list.length){note('مفيش حاجة تتصدّر');return}
 note('بيجهّز OBJ…');
 await need(['models-data/md-fflate.js'],()=>window.fflate,'fflate');
 await need(['models-data/md-objex.js'],()=>window.OBJExporter,'OBJExporter');
 const root=exportRoot(list);
 const mats=nameMaterials(root);
 const restore=singleMaterial(root);
 let text;
 try{text=new OBJExporter().parse(root)}finally{restore()}
 const base=stamp();
 const mtl=await mtlText(mats);
 const files={};
 files[base+'.obj']=window.fflate.strToU8('mtllib '+base+'.mtl\n'+text);
 files[base+'.mtl']=window.fflate.strToU8(mtl.text);
 Object.assign(files,mtl.files);
 const blob=pack(files,base,'text/plain');
 note('اتصدّر '+list.length+' عنصر · OBJ+MTL · '+Object.keys(files).length+' ملفات ('+kb(blob.size)+')');
}
// ---------- STL ----------
async function exportSTL(){
 const list=pick();
 if(!list.length){note('مفيش حاجة تتصدّر');return}
 note('بيجهّز STL…');
 await need(['models-data/md-stlex.js'],()=>window.STLExporter,'STLExporter');
 const root=exportRoot(list);
 const dv=new STLExporter().parse(root,{binary:true});
 const blob=new Blob([dv.buffer],{type:'model/stl'});
 save(blob,stamp()+'.stl');
 note('اتصدّر '+list.length+' عنصر · STL ('+kb(blob.size)+')');
}
// ---------- GLTF منفصل: gltf + bin ----------
async function exportGLTF(){
 const list=pick();
 if(!list.length){note('مفيش حاجة تتصدّر');return}
 note('بيجهّز GLTF…');
 await need(['models-data/md-fflate.js'],()=>window.fflate,'fflate');
 await need(['models-data/md-glbex.js'],()=>window.GLTFExporter,'GLTFExporter');
 const base=stamp();
 const json=await new Promise((res,rej)=>new GLTFExporter().parse(list,r=>res(r),e=>rej(e),
  {binary:false,onlyVisible:true,animations:animsOf(list),maxTextureSize:1024}));
 const files={};
 (json.buffers||[]).forEach((buf,i)=>{
  const m=/^data:[^,]*;base64,(.*)$/.exec(buf.uri||'');
  if(!m)return;
  const bytes=Uint8Array.from(atob(m[1]),c=>c.charCodeAt(0));
  const fn=base+(i?'-'+i:'')+'.bin';
  files[fn]=bytes;buf.uri=fn;
 });
 files[base+'.gltf']=window.fflate.strToU8(JSON.stringify(json,null,1));
 const blob=pack(files,base,'model/gltf+json');
 note('اتصدّر '+list.length+' عنصر · GLTF+BIN · '+Object.keys(files).length+' ملفات ('+kb(blob.size)+')');
}
// ---------- PLY (binary little-endian) ----------
async function exportPLY(){
 const list=pick();
 if(!list.length){note('مفيش حاجة تتصدّر');return}
 note('بيجهّز PLY…');
 await need(['models-data/md-plyex.js'],()=>window.PLYExporter,'PLYExporter');
 const root=exportRoot(list);
 const out=new PLYExporter().parse(root,null,{binary:true,littleEndian:true});
 const blob=new Blob([out],{type:'application/octet-stream'});
 save(blob,stamp()+'.ply');
 note('اتصدّر '+list.length+' عنصر · PLY ('+kb(blob.size)+')');
}
// ---------- USDZ ----------
async function exportUSDZ(){
 const list=pick();
 if(!list.length){note('مفيش حاجة تتصدّر');return}
 note('بيجهّز USDZ…');
 await need(['models-data/md-fflate.js'],()=>window.fflate,'fflate');
 await need(['models-data/md-usdzex.js'],()=>window.USDZExporter,'USDZExporter');
 const root=exportRoot(list);
 const bytes=await new USDZExporter().parse(root,{});
 const blob=new Blob([bytes],{type:'model/vnd.usdz+zip'});
 save(blob,stamp()+'.usdz');
 note('اتصدّر '+list.length+' عنصر · USDZ ('+kb(blob.size)+')');
}
// ---------- الأزرار: كلها جنب زرار GLB بنفس الشكل ----------
const dl=$('del');
[['📦 OBJ',exportOBJ],['📦 STL',exportSTL],['📦 GLTF',exportGLTF],['📦 PLY',exportPLY],['📦 USDZ',exportUSDZ]].forEach(([label,fn])=>{
 const bt=document.createElement('button');bt.textContent=String(label);
 bt.onclick=async()=>{if(bt.disabled)return;bt.disabled=true;try{await /** @type {Function} */(fn)()}catch(e){note('فشل التصدير: '+(e&&e.message||e))}finally{bt.disabled=false}};
 dl.parentNode.insertBefore(bt,dl);
});
const b=document.createElement('button');b.textContent='📦 GLB';dl.parentNode.insertBefore(b,dl);
b.onclick=async()=>{try{note('بيجهّز GLB…');const r=await glbExport();if(!r)return;const a=document.createElement('a');a.href=URL.createObjectURL(r.blob);a.download='ghorfa-'+Date.now()+'.glb';document.body.appendChild(a);a.click();a.remove();
 note('اتصدّر '+r.n+' عنصر ('+Math.round(r.blob.size/1024)+'KB)'+(r.skipped?' · '+r.skipped+' ما اتصدّرش (مصابيح/فيديو)':'')+(r.solid&&!r.solid.ok?' · تحذير: الشكل مش مقفول ('+r.solid.status+')':''))}catch(e){note('فشل التصدير: '+(e&&e.message||e))}};
})();
;(function(){const s=document.createElement("script");s.src="models-data/md-st.js";document.body.appendChild(s)})();
