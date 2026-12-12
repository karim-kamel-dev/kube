// ===== وضع النمذجة v2: أشكال أساسية + تحجيم لكل محور + إكسترودد حقيقي بقطع ملزوقة =====
(function(){
// Every segmented primitive takes a side count. Blank (window.MD_SEG null) keeps that shape's own
// default, so nothing changes for anyone who never touches the field.
const SEGSH=new Set(['دايرة','كورة','أسطوانة','مخروط','منشور','طارة']);
const segOf=()=>{const v=window.MD_SEG;if(v===null||v===undefined||!isFinite(+v))return null;return Math.max(3,Math.min(128,Math.round(+v)))};
const SHAPES={'مستوى':()=>new THREE.PlaneGeometry(1,1),'دايرة':s=>new THREE.CircleGeometry(.5,s||32),'مكعب':()=>new THREE.BoxGeometry(1,1,1),'كورة':s=>new THREE.SphereGeometry(.5,s||24,s?Math.max(3,Math.round(s*2/3)):16),'كورة أيقو':()=>new THREE.IcosahedronGeometry(.5,1),'أسطوانة':s=>new THREE.CylinderGeometry(.5,.5,1,s||24),'مخروط':s=>new THREE.ConeGeometry(.5,1,s||24),'منشور':s=>new THREE.CylinderGeometry(.5,.5,1,s||3),'طارة':s=>new THREE.TorusGeometry(.35,.15,s?Math.max(3,Math.round(s/3)):12,s||32),'شبكة مسطحة':()=>new THREE.PlaneGeometry(1,1,4,4)};
const FLAT=new Set(['مستوى','دايرة','شبكة مسطحة']);
function smesh(G){let m=null;G.traverse(o=>{if(!m&&o.isMesh&&!o.userData.shadow)m=o});return m}
function meshList(G){const ms=[];G.traverse(c=>{if(c.isMesh&&!c.userData.shadow)ms.push(c)});return ms}
function placeSpot(){
 try{
  const d=new THREE.Vector3();cam.getWorldDirection(d);d.y=0;
  if(d.lengthSq()<1e-6)d.set(0,0,-1);d.normalize();
  let p;
  try{p=(typeof tgt!=='undefined'&&tgt)?tgt.clone():cam.position.clone().addScaledVector(d,2.5)}catch(e){p=cam.position.clone().addScaledVector(d,2.5)}
  if(Math.hypot(p.x-cam.position.x,p.z-cam.position.z)<1.4)p.copy(cam.position.clone().addScaledVector(d,2.4));
  p.y=0;
  try{const b=window.roomBox;const out=window.getOutside&&window.getOutside();
   if(b&&!out){p.x=Math.min(Math.max(p.x,b.x0+.55),b.x1-.55);p.z=Math.min(Math.max(p.z,b.z0+.55),b.z1-.55)}}catch(e){}
  try{
   const b2=window.roomBox,out2=window.getOutside&&window.getOutside();
   const fit=q=>{if(b2&&!out2){q.x=Math.min(Math.max(q.x,b2.x0+.55),b2.x1-.55);q.z=Math.min(Math.max(q.z,b2.z0+.55),b2.z1-.55)}return q};
   const busy=q=>items.some(o=>o&&o.position&&Math.hypot(o.position.x-q.x,o.position.z-q.z)<1.15);
   const o0=p.clone();fit(o0);
   if(busy(o0)){let done=false;
    for(let i=1;i<40&&!done;i++){const a=i*2.399,r=1.35*Math.sqrt(i);const q=new THREE.Vector3(o0.x+Math.cos(a)*r,0,o0.z+Math.sin(a)*r);fit(q);
     if(!busy(q)){p.copy(q);done=true}}
   }else p.copy(o0);
  }catch(e){}
  return p
 }catch(e){return new THREE.Vector3(0,0,0)}
}
function frameIt(G){
 try{
  try{if(typeof tgt!=='undefined'&&tgt)tgt.set(G.position.x,G.position.y+.45,G.position.z)}catch(e){}
  try{if(typeof dist!=='undefined'&&dist>5.5)dist=5}catch(e){}
  try{updCam()}catch(e){}
 }catch(e){}
}
window.addShape=function(name,x,z,ry=0,sc=1,col=null){
 if(x===undefined||x===null||(x===0&&z===0)){const q=placeSpot();x=q.x;z=q.z}
 const geo=SHAPES[name](segOf());if(!geo)return null;geo.computeBoundingBox();
 const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:0x4a6fa5,roughness:.8}));
 if(FLAT.has(name))m.material.side=THREE.DoubleSide;
 m.userData.tint=1;m.position.y=-geo.boundingBox.min.y+0.02;
 const G=new THREE.Group();G.add(m);
 G.userData={name,sc,col,shape:name,ax:[1,1,1],pieces:[],geo0:[...geo.attributes.position.array],geo0i:geo.index?[...geo.index.array]:null};
 if(name==='شبكة مسطحة'){const segs=[],pa=geo.attributes.position,ix=geo.index?geo.index.array:null,seen=new Set();
  if(ix){for(let i=0;i<ix.length;i+=3){for(let k=0;k<3;k++){const a=ix[i+k],b=ix[i+(k+1)%3];const key=a<b?a+'_'+b:b+'_'+a;if(seen.has(key))continue;seen.add(key);
   const ax=a%5,ay=Math.floor(a/5),bx=b%5,by=Math.floor(b/5);
   if(Math.abs(ax-bx)===1&&Math.abs(ay-by)===1)continue;
   const inner=(ay===by&&Math.abs(ax-bx)===1)?(ay>0&&ay<4):((ax===bx&&Math.abs(ay-by)===1)?(ax>0&&ax<4):false);
   if(!inner)continue;
   segs.push([pa.getX(a),pa.getY(a),pa.getZ(a),pa.getX(b),pa.getY(b),pa.getZ(b)])}}}
  G.userData.edSeams=segs}
 G.position.set(x,0,z);G.rotation.y=ry;G.scale.setScalar(sc);
 if(col!=null)tint(G,col);shade(G);addShadow(G);furn.add(G);items.push(G);select(G);frameIt(G);return G};
// change the side count of a primitive that is already in the scene: same shape, same place,
// same rotation and scale, new geometry
window.mdSegApply=function(n){
 const G=(typeof sel!=='undefined'&&sel)||null;
 if(!G||!G.userData||!G.userData.shape)return false;
 const name=G.userData.shape;
 if(!SEGSH.has(name))return false;
 const s=Math.max(3,Math.min(128,Math.round(+n)));
 window.MD_SEG=s;
 const geo=SHAPES[name](s);
 const m=smesh(G);if(!m)return false;
 geo.computeBoundingBox();
 try{if(m.geometry)m.geometry.dispose()}catch(e){}
 m.geometry=geo;
 m.position.y=-geo.boundingBox.min.y+0.02;
 G.userData.geo0=[...geo.attributes.position.array];
 G.userData.geo0i=geo.index?[...geo.index.array]:null;
 try{snapY(G);refreshShadow(G);mdUIv()}catch(e){}
 G.userData.__seg=s;
 try{mdUIv()}catch(e){}
 return {sides:s,tris:(geo.index?geo.index.count:geo.attributes.position.count)/3,verts:geo.attributes.position.count};
};
// y is the mesh's own height above the object origin, and it is not -boundingBox.min.y: a fresh
// cylinder's geometry is [-0.5, 0.5] while its mesh sits at 0.52, so a reload that guessed the height
// from the box dropped every shape 2 cm. It is saved as it is.
window.geoDump=function(o){const m=smesh(o);const p=m.geometry.attributes.position.array;const uv=m.geometry.attributes.uv;return{p:[...p].map(v=>+v.toFixed(3)),i:m.geometry.index?[...m.geometry.index.array]:null,u:uv?[...uv.array].map(v=>+v.toFixed(4)):undefined,y:+m.position.y.toFixed(4)}};
window.pcDump=function(o){const ms=meshList(o);return (o.userData.pieces||[]).map(p=>({h:ms.indexOf(p.host),a:p.a,s:p.s,d:+p.depth.toFixed(3)}))};
try{if(!items.length&&window.getRoom&&!window.getRoom())addShape('مكعب')}catch(e){}
window.shapeLoad=function(i){const G=addShape(i.shp,i.x,i.z,i.r,i.s,i.c);if(!G)return;const m=smesh(G);
 if(i.g&&i.g.p){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(i.g.p,3));if(i.g.i)g.setIndex(i.g.i);if(i.g.u&&i.g.u.length)g.setAttribute('uv',new THREE.Float32BufferAttribute(i.g.u,2));g.computeVertexNormals();g.computeBoundingBox();m.geometry.dispose();m.geometry=g;m.position.y=(i.g.y!=null&&isFinite(+i.g.y))?+i.g.y:-g.boundingBox.min.y}
 if(i.ax)G.userData.ax=i.ax.slice();
 G.rotation.x=i.rx||0;G.rotation.z=i.rz||0;
 if(i.pc)i.pc.forEach(r=>{const host=meshList(G)[r.h]||m;G.userData.pieces.push(addPiece(G,host,r.a,r.s,r.d))});
 if(i.y!=null&&isFinite(+i.y))G.position.y=+i.y;
 refreshShadow(G)};
function refreshShadow(G){G.children.filter(c=>c.userData.shadow).forEach(c=>G.remove(c));addShadow(G)}
function snapY(G){const m=smesh(G);if(!G.rotation.x&&!G.rotation.z){m.geometry.computeBoundingBox();m.position.y=-m.geometry.boundingBox.min.y}}
// set one axis to an exact size in metres: the current extent comes from the geometry, so the factor is
// target/extent and the same axStep path does the work (it also keeps ax, the shadow and the fields in sync)
const MD_MAX=200;   // مبنى في مدينة أكبر من 20 متر بكتير، والسقف القديم كان بيرجّع القيمة من غير ما تقراها
function axSet(a,target){const G=sel;if(!G)return false;
 const t=+target;if(!isFinite(t)||t<0.05||t>MD_MAX)return false;
 if(G.userData&&G.userData.shape){const m=smesh(G);m.geometry.computeBoundingBox();const bb=m.geometry.boundingBox,ext=bb.max.getComponent(a)-bb.min.getComponent(a);
  if(ext<1e-6)return false;axStep(a,t/ext);return true}
 // مجسم عادي (مكعب من شريط الإضافة مثلًا): المقاس بيتظبط بالسكيل، مش بتحريك الرؤوس
 const ext=axNow(G,a);if(ext<1e-6)return false;
 const cur=G.scale.getComponent(a)||1;G.scale.setComponent(a,cur*t/ext);
 try{snapY&&snapY(G);refreshShadow&&refreshShadow(G)}catch(e){}
 return true}
// المقاس الحقيقي على المحور: من بيانات الشكل لو موجودة، وإلا من هندسة المجسم × السكيل
function axNow(G,a){
 if(G.userData&&G.userData.ax)return +G.userData.ax[a]||0;
 try{const m=smesh(G);m.geometry.computeBoundingBox();const bb=m.geometry.boundingBox;
  return (bb.max.getComponent(a)-bb.min.getComponent(a))*(G.scale.getComponent(a)||1)}catch(e){return 0}}
function axStep(a,f){const G=sel;if(!G||!G.userData.shape)return;const m=smesh(G),p=m.geometry.attributes.position;
 m.geometry.computeBoundingBox();const bb=m.geometry.boundingBox,ext=bb.max.getComponent(a)-bb.min.getComponent(a);
 if(ext*f<.05)return;const c=bb.getCenter(new THREE.Vector3());
 for(let i=0;i<p.count;i++)p.setComponent(i,a,c.getComponent(a)+(p.getComponent(i,a)-c.getComponent(a))*f);
 p.needsUpdate=true;m.geometry.computeVertexNormals();m.geometry.computeBoundingBox();m.geometry.computeBoundingSphere();
 G.userData.ax[a]=+(G.userData.ax[a]*f).toFixed(3);snapY(G);refreshShadow(G);mdUIv()}
// ---- real extrude: attach a new box piece on the picked face ----
let mdFace=null;
function pieceBox(host,a,s,depth){
 host.geometry.computeBoundingBox();const bb=host.geometry.boundingBox;
 const o1=(a+1)%3,o2=(a+2)%3;
 const dims=[0,0,0];dims[a]=depth;
 dims[o1]=Math.max(.02,bb.max.getComponent(o1)-bb.min.getComponent(o1));
 dims[o2]=Math.max(.02,bb.max.getComponent(o2)-bb.min.getComponent(o2));
 const g=new THREE.BoxGeometry(dims[0],dims[1],dims[2]);
 const m=new THREE.Mesh(g,host.material.clone());
 m.userData.tint=1;m.castShadow=true;m.receiveShadow=true;
 const p=host.position.clone();
 p.setComponent(a,host.position.getComponent(a)+(s>0?bb.max.getComponent(a):bb.min.getComponent(a))+s*depth/2);
 p.setComponent(o1,host.position.getComponent(o1)+(bb.min.getComponent(o1)+bb.max.getComponent(o1))/2);
 p.setComponent(o2,host.position.getComponent(o2)+(bb.min.getComponent(o2)+bb.max.getComponent(o2))/2);
 m.position.copy(p);return m}
function addPiece(G,host,a,s,depth){const m=pieceBox(host,a,s,depth);G.add(m);return{m,host,a,s,depth}}
function setPieceDepth(G,p,nd){
 if(nd<.02){G.remove(p.m);p.m.geometry.dispose();p.m.material.dispose();G.userData.pieces=G.userData.pieces.filter(q=>q!==p);refreshShadow(G);return 0}
 const nm=pieceBox(p.host,p.a,p.s,nd);nm.material=p.m.material;
 G.remove(p.m);p.m.geometry.dispose();G.add(nm);p.m=nm;p.depth=nd;refreshShadow(G);return nd}
function exStep(d){const G=sel;if(!G||!G.userData.shape||!mdFace)return;
 const ex=G.userData.pieces.find(p=>p.host===mdFace.mesh&&p.a===mdFace.a&&p.s===mdFace.s);
 let nd;
 if(ex){nd=setPieceDepth(G,ex,ex.depth+d)}
 else if(d>0){const p=addPiece(G,mdFace.mesh,mdFace.a,mdFace.s,d);G.userData.pieces.push(p);nd=d;refreshShadow(G)}
 else return;
 const a=mdFace.a,s=mdFace.s;
 $('mxfn').textContent=['X','Y','Z'][a]+(s>0?'+':'−')+(nd?' '+Math.round(nd*100)+'سم':'')}
function shapeReset(){const G=sel;if(!G||!G.userData.shape)return;const m=smesh(G),g=new THREE.BufferGeometry();
 (G.userData.pieces||[]).forEach(p=>{G.remove(p.m);p.m.geometry.dispose();p.m.material.dispose()});G.userData.pieces=[];
 g.setAttribute('position',new THREE.Float32BufferAttribute(G.userData.geo0.slice(),3));if(G.userData.geo0i)g.setIndex(G.userData.geo0i.slice());
 g.computeVertexNormals();g.computeBoundingBox();m.geometry.dispose();m.geometry=g;m.position.y=-g.boundingBox.min.y;
 G.userData.ax=[1,1,1];G.rotation.x=0;G.rotation.z=0;mdFace=null;$('mxfn').textContent='—';refreshShadow(G);mdUIv()}
// panel
const pd=document.createElement('div');pd.id='mdit';pd.style.cssText='display:none;position:fixed;bottom:190px;right:8px;left:auto;z-index:6;background:#161b24ee;border:1px solid #2a3550;border-radius:10px;padding:8px;flex-direction:column;gap:5px;color:#dde;font-size:13px;max-width:215px';
pd.innerHTML='<div style="display:flex;align-items:center;justify-content:space-between;gap:6px"><b>🧱 نمذجة: <span id="mdname"></span></b><button id="mdx" class="px">×</button></div>'
 +'<div style="display:flex;gap:3px;align-items:center">العرض X <button id="mxm">−</button><input id="mxv" type="number" inputmode="decimal" step="0.05" min="0.05" max="200" value="1" style="width:58px;text-align:center;padding:2px 4px;border-radius:6px;border:1px solid #2a3550;background:#0e131b;color:#dde;font:inherit"><button id="mxp">+</button></div>'
 +'<div style="display:flex;gap:3px;align-items:center">الطول Y <button id="mym">−</button><input id="myv" type="number" inputmode="decimal" step="0.05" min="0.05" max="200" value="1" style="width:58px;text-align:center;padding:2px 4px;border-radius:6px;border:1px solid #2a3550;background:#0e131b;color:#dde;font:inherit"><button id="myp">+</button></div>'
 +'<div style="display:flex;gap:3px;align-items:center">العمق Z <button id="mzm">−</button><input id="mzv" type="number" inputmode="decimal" step="0.05" min="0.05" max="200" value="1" style="width:58px;text-align:center;padding:2px 4px;border-radius:6px;border:1px solid #2a3550;background:#0e131b;color:#dde;font:inherit"><button id="mzp">+</button></div>'
 +'<div style="display:flex;gap:3px;align-items:center">دوران X <button id="mrxm">−</button><button id="mrxp">+</button> Z <button id="mrzm">−</button><button id="mrzp">+</button></div>'
 +'<div style="display:flex;gap:3px;align-items:center"><button id="mxpck">👆 وجه</button><span id="mxfn" style="min-width:26px;text-align:center">—</span><button id="mxem">−</button><button id="mxep">+</button></div>'
 +'<div id="mdsegrow" style="display:none;gap:3px;align-items:center">أضلاع <input id="mdseg" type="number" inputmode="numeric" step="1" min="3" max="128" placeholder="تلقائي" style="width:58px;padding:2px 4px;border-radius:6px;border:1px solid #2a3550;background:#0e131b;color:#dde">'
 +'<button id="mdsegm">−</button><button id="mdsegp">+</button></div>'
 +'<button id="mxrs">استعادة الشكل الأصلي</button>';
document.body.appendChild(pd);
// التاب اللي مش نمذجة بياخد الأولوية على خطوة النمذجة
function mdUI(){const on=!!(sel&&sel.userData.shape)&&!window.__kkNoMd;pd.style.display=on?'flex':'none';if(on){$('mdname').textContent=sel.userData.shape;mdUIv()}}
function mdUIv(){if(!sel||!sel.userData.shape)return;const a=sel.userData.ax;
 // the three axis fields are metres you can type into, not labels: the +/- buttons scale by 15% a tap, so
 // landing a real size (1.4 m for a TV body) was luck. The buttons stay as a coarse nudge around the typed value.
 const axField=(id,v)=>{const e=document.getElementById(id);if(!e)return;if(e.tagName==='INPUT'){if(document.activeElement!==e)e.value=String(v)}else e.textContent=v};
 axField('mxv',+axNow(sel,0).toFixed(3));axField('myv',+axNow(sel,1).toFixed(3));axField('mzv',+axNow(sel,2).toFixed(3));
 const rw=document.getElementById('mdsegrow');if(rw){const seg=SEGSH.has(sel.userData.shape);rw.style.display=seg?'flex':'none';
  if(seg){const inp=document.getElementById('mdseg');
   if(document.activeElement!==inp)inp.value=(sel.userData.__seg||'');
  }}}
const _selM=select;select=function(o){_selM(o);mdUI()};
{const sg=document.createElement('optgroup');sg.label='أشكال نمذجة';Object.keys(SHAPES).forEach(k=>{const o=document.createElement('option');o.value='s:'+k;o.textContent=k;sg.appendChild(o)});$('cat').appendChild(sg);
 const _add=$('add').onclick;$('add').onclick=()=>{const v=(window.botApi?window.botApi.get():$('cat').value);if(v.slice(0,2)=='s:'){const cp=(window.cur3&&window.cur3.on)?window.cur3.p:null;addShape(v.slice(2),cp?cp.x:undefined,cp?cp.z:undefined)}else _add()}}
{const DSEG={'دايرة':32,'كورة':24,'أسطوانة':24,'مخروط':24,'منشور':3,'طارة':32};
 const si=document.getElementById('mdseg'),sm=document.getElementById('mdsegm'),sp=document.getElementById('mdsegp');
 const curSeg=()=>{if(!sel||!sel.userData)return null;return sel.userData.__seg||DSEG[sel.userData.shape]||24};
 if(si)si.onchange=()=>{if(si.value==='')return;const r=window.mdSegApply(+si.value);try{if(r&&window.toast)toast('أضلاع '+r.sides+' · '+r.tris+' مثلث')}catch(e){}};
 if(sm)sm.onclick=()=>{const c=curSeg();if(c)window.mdSegApply(Math.max(3,c-1))};
 if(sp)sp.onclick=()=>{const c=curSeg();if(c)window.mdSegApply(Math.min(128,c+1))};
}
const axWire=(id,a)=>{const e=document.getElementById(id);if(!e)return;
 e.onchange=()=>{if(e.value==='')return;if(!axSet(a,+e.value)){try{if(window.toast)toast('من 0.05 لـ 200 متر بس')}catch(_){}}mdUIv()};
 e.addEventListener('focus',()=>{e.select&&e.select()})};
axWire('mxv',0);axWire('myv',1);axWire('mzv',2);
window.mdUI=mdUI;   // كي-ستيبس بينده عليها ترجّع بانل النمذجة بعد ما تاب تاني ياخد الأولوية
$('mxp').onclick=()=>axStep(0,1.15);$('mxm').onclick=()=>axStep(0,1/1.15);
$('myp').onclick=()=>axStep(1,1.15);$('mym').onclick=()=>axStep(1,1/1.15);
$('mzp').onclick=()=>axStep(2,1.15);$('mzm').onclick=()=>axStep(2,1/1.15);
const R15=Math.PI/12;
$('mrxp').onclick=()=>sel&&sel.userData.shape&&(sel.rotation.x+=R15);$('mrxm').onclick=()=>sel&&sel.userData.shape&&(sel.rotation.x-=R15);
$('mrzp').onclick=()=>sel&&sel.userData.shape&&(sel.rotation.z+=R15);$('mrzm').onclick=()=>sel&&sel.userData.shape&&(sel.rotation.z-=R15);
$('mxrs').onclick=shapeReset;
$('mdx').onclick=()=>{pd.style.display='none'};
let pickMode=false;
$('mxpck').onclick=()=>{pickMode=!pickMode;$('mxpck').classList.toggle('on',pickMode)};
$('mxep').onclick=()=>exStep(.1);$('mxem').onclick=()=>exStep(-.1);
addEventListener('pointerdown',e=>{
 if(!pickMode||!sel||!sel.userData.shape||e.target!==$('c'))return;
 const r=$('c').getBoundingClientRect(),rc=new THREE.Raycaster();
 rc.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1),cam);
 const ms=[];sel.traverse(o=>{if(o.isMesh&&!o.userData.shadow)ms.push(o)});
 const hit=rc.intersectObjects(ms,false)[0];
 if(hit){const n=hit.face.normal,ax=[Math.abs(n.x),Math.abs(n.y),Math.abs(n.z)],a=ax.indexOf(Math.max(ax[0],ax[1],ax[2])),s=Math.sign(n.getComponent(a))||1;
  mdFace={a,s,mesh:hit.object};$('mxfn').textContent=['X','Y','Z'][a]+(s>0?'+':'−')}else{mdFace=null;$('mxfn').textContent='—'}
 pickMode=false;$('mxpck').classList.remove('on');e.stopPropagation();e.preventDefault()},true);
// ---- uv debug: a checker / uv-grid material path, a per-vertex uv dump and a measured report ----
// The uv decisions belong to Karim, so nothing here draws a control: four calls on window.uvApi make
// a uv layout visible and measurable from the console. checker(true) swaps every mesh's map for a
// checker, grid(true) for a uv grid whose red corner is uv (0,0) and green corner uv (1,1),
// dump(obj) returns the uv of every vertex and the triangles, report(obj) returns the numbers
// (density spread, collapsed faces, islands, seam edges).
window.uvApi=(function(){
 const mk=paint=>{
  const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');paint(x);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.magFilter=THREE.NearestFilter;t.minFilter=THREE.LinearFilter;t.needsUpdate=true;return t;
 };
 let chk=null,grd=null;
 const checkerTex=()=>chk||(chk=mk(x=>{const n=8,s=256/n;
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){x.fillStyle=((i+j)%2)?'#e8e8e8':'#1a1a1a';x.fillRect(i*s,j*s,s,s)}
  x.strokeStyle='#ff3b30';x.lineWidth=4;x.strokeRect(2,2,252,252)}));
 const gridTex=()=>grd||(grd=mk(x=>{
  x.fillStyle='#0e1016';x.fillRect(0,0,256,256);
  x.strokeStyle='#3d7dff';x.lineWidth=1;
  for(let i=0;i<=8;i++){const q=i*32+.5;x.beginPath();x.moveTo(q,0);x.lineTo(q,256);x.stroke();
   x.beginPath();x.moveTo(0,q);x.lineTo(256,q);x.stroke()}
  x.fillStyle='#ff3b30';x.fillRect(0,248,8,8);
  x.fillStyle='#37d67a';x.fillRect(248,0,8,8);
  x.strokeStyle='#ff3b30';x.lineWidth=4;x.strokeRect(2,2,252,252)}));
 const list=o=>{const ms=[],src=o?[o]:(typeof items!=='undefined'?items:[]);
  src.forEach(g=>{try{if(g&&g.traverse)g.traverse(x=>{if(x.isMesh&&!x.userData.shadow&&x.geometry&&x.material)ms.push(x)})}catch(e){}});
  return ms};
 const matsOf=m=>{const a=Array.isArray(m.material)?m.material:[m.material];return a.filter(x=>!!x)};
 const swap=(on,tex,o)=>{
  list(o).forEach(m=>{
   if(on){
    if(!m.userData.__uvBk)m.userData.__uvBk=matsOf(m).map(q=>({q,map:q.map||null,color:q.color?q.color.getHex():null}));
    matsOf(m).forEach(q=>{q.map=tex;if(q.color)q.color.set(0xffffff);q.needsUpdate=true});
   }else{
    const b=m.userData.__uvBk;if(!b)return;
    b.forEach(r=>{r.q.map=r.map;if(r.color!==null&&r.q.color)r.q.color.set(r.color);r.q.needsUpdate=true});
    delete m.userData.__uvBk;
   }
  });
  try{draw()}catch(e){}
 };
 const first=o=>list(o)[0]||null;
 const dump=o=>{
  const m=first(o);if(!m)return null;
  const g=m.geometry,pos=g.attributes.position,uv=g.attributes.uv;
  const idx=g.index?Array.from(g.index.array):[...Array(pos.count).keys()];
  const verts=[],tri=[];
  for(let i=0;i<pos.count;i++)verts.push([+pos.getX(i).toFixed(4),+pos.getY(i).toFixed(4),+pos.getZ(i).toFixed(4),
   uv?+uv.getX(i).toFixed(4):null,uv?+uv.getY(i).toFixed(4):null]);
  for(let t=0;t<idx.length;t+=3)tri.push([idx[t],idx[t+1],idx[t+2]]);
  return {mesh:(o&&o.userData&&o.userData.name)||'',hasUV:!!uv,verts:pos.count,tris:idx.length/3,uv:verts,tri:tri};
 };
 const report=o=>{
  const m=first(o);if(!m)return null;
  const g=m.geometry,pos=g.attributes.position,uv=g.attributes.uv;
  const idx=g.index?Array.from(g.index.array):[...Array(pos.count).keys()];
  const nt=idx.length/3,out={hasUV:!!uv,tris:nt,verts:pos.count};
  if(!uv)return out;
  const V=i=>[pos.getX(i),pos.getY(i),pos.getZ(i)],U=i=>[uv.getX(i),uv.getY(i)];
  const em=new Map(),dens=[];let flat=0,outside=0;
  const par=[];for(let t=0;t<nt;t++)par[t]=t;
  const find=i=>{while(par[i]!==i){par[i]=par[par[i]];i=par[i]}return i};
  for(let t=0;t<nt;t++){
   const id=[idx[3*t],idx[3*t+1],idx[3*t+2]];
   const a=V(id[0]),b=V(id[1]),c=V(id[2]);
   const e1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],e2=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
   const cr=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];
   const A3=.5*Math.hypot(cr[0],cr[1],cr[2]);
   const ua=U(id[0]),ub=U(id[1]),uc=U(id[2]);
   const A2=.5*Math.abs((ub[0]-ua[0])*(uc[1]-ua[1])-(uc[0]-ua[0])*(ub[1]-ua[1]));
   if(A3>1e-12){if(A2<1e-12)flat++;else dens.push(Math.sqrt(A2/A3))}
   [ua,ub,uc].forEach(q=>{if(q[0]<-.001||q[0]>1.001||q[1]<-.001||q[1]>1.001)outside++});
   for(let k=0;k<3;k++){const i0=id[k],i1=id[(k+1)%3],kk=Math.min(i0,i1)+'_'+Math.max(i0,i1);
    let r=em.get(kk);if(!r){r=[];em.set(kk,r)}r.push({t,k})}
  }
  dens.sort((x,y)=>x-y);
  out.density={min:+(dens[0]||0).toFixed(4),mean:+(dens.reduce((s,x)=>s+x,0)/(dens.length||1)).toFixed(4),max:+(dens[dens.length-1]||0).toFixed(4)};
  out.collapsedFaces=flat;out.cornersOutsideUnit=outside;
  let seam=0,shared=0;
  em.forEach(r=>{
   if(r.length!==2)return;shared++;
   const A=[idx[3*r[0].t],idx[3*r[0].t+1],idx[3*r[0].t+2]],B=[idx[3*r[1].t],idx[3*r[1].t+1],idx[3*r[1].t+2]];
   const key=i=>V(i).map(x=>x.toFixed(5)).join(',');
   const m1={},m2={};A.forEach(i=>m1[key(i)]=U(i));B.forEach(i=>m2[key(i)]=U(i));
   let diff=false;
   Object.keys(m1).forEach(k=>{if(!m2[k])return;if(Math.abs(m1[k][0]-m2[k][0])>1e-5||Math.abs(m1[k][1]-m2[k][1])>1e-5)diff=true});
   if(diff)seam++;else{const ra=find(r[0].t),rb=find(r[1].t);if(ra!==rb)par[rb]=ra}
  });
  const seen=new Set();for(let t=0;t<nt;t++)seen.add(find(t));
  out.islands=seen.size;out.seamEdges=seam;out.sharedEdges=shared;
  return out;
 };
 return {checker:(on,o)=>swap(on!==false,checkerTex(),o),grid:(on,o)=>swap(on!==false,gridTex(),o),
  off:o=>swap(false,null,o),dump:dump,report:report};
})();
window.mdlReady=2})();
