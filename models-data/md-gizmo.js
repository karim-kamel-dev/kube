// v2 only: per-object transform gizmo like Blender. Move (3 arrows + free centre), rotate (3 rings),
// scale (3 axis handles + uniform corner), in global or the object's own axes. Touch first: fat hit proxies,
// and a press that starts on a handle never reaches the orbit camera.
(function(){
if(window.gizApi||typeof THREE==='undefined'||typeof S==='undefined'||typeof cam==='undefined'||typeof R==='undefined')return;
const AX=[{k:'x',v:new THREE.Vector3(1,0,0),c:0xe05656},{k:'y',v:new THREE.Vector3(0,1,0),c:0x7cc24a},{k:'z',v:new THREE.Vector3(0,0,1),c:0x5b96ef}];
const D=Math.PI/180;
const LS='rs_giz';
let mode='move',axes='global';
try{const o=JSON.parse(localStorage.getItem(LS)||'{}');if(o.mode==='move'||o.mode==='rot'||o.mode==='scl'||o.mode==='none')mode=o.mode;if(o.axes==='local')axes='local'}catch(e){window.__kkErr&&window.__kkErr('md-gizmo:10',e)}
const save=()=>{try{localStorage.setItem(LS,JSON.stringify({mode,axes}))}catch(e){window.__kkErr&&window.__kkErr('md-gizmo:11',e)}};
const mkMat=c=>new THREE.MeshBasicMaterial({color:c,depthTest:false,depthWrite:false,transparent:true,opacity:.95,toneMapped:false});
const MATS={};AX.forEach(a=>MATS[a.k]=mkMat(a.c));const MAT_FREE=mkMat(0xf2f3f5),MAT_UNI=mkMat(0xf2f3f5);
const HIT=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,depthTest:false});
const G=new THREE.Group();G.name='rs-gizmo';G.renderOrder=999;S.add(G);
const parts=[]; // {m, kind, axis}
const proxies=[];
function add(mesh,kind,axis,parent){mesh.userData.marker=1;mesh.renderOrder=999;parent.add(mesh);parts.push({m:mesh,kind,axis});return mesh}
function proxy(geo,kind,axis,pos,parent){const m=new THREE.Mesh(geo,HIT);m.userData.marker=1;m.renderOrder=999;if(pos)m.position.copy(pos);parent.add(m);m.userData.kind=kind;m.userData.axis=axis;proxies.push(m);return m}
function alignTo(mesh,axis){mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),axis)}
// ---- move: arrows + free centre
const GM=new THREE.Group(),GR=new THREE.Group(),GS=new THREE.Group();
[GM,GR,GS].forEach(g=>{g.renderOrder=999;G.add(g)});
const SHAFT=new THREE.CylinderGeometry(.03,.03,.38,12),CONE=new THREE.CylinderGeometry(0,.085,.19,18);
AX.forEach(a=>{
 const s=add(new THREE.Mesh(SHAFT,MATS[a.k]),'move',a.k,GM);alignTo(s,a.v);s.position.copy(a.v).multiplyScalar(.24);
 const c=add(new THREE.Mesh(CONE,MATS[a.k]),'move',a.k,GM);alignTo(c,a.v);c.position.copy(a.v).multiplyScalar(.5);
 proxy(new THREE.CylinderGeometry(.09,.09,.7,8),'move',a.k,a.v.clone().multiplyScalar(.35),GM).quaternion.copy(s.quaternion);
});
const FREE=add(new THREE.Mesh(new THREE.SphereGeometry(.1,18,14),MAT_FREE),'move','all',GM);
proxy(new THREE.SphereGeometry(.19,10,8),'move','all',null,GM);
// ---- rotate: rings
AX.forEach(a=>{
 const r=add(new THREE.Mesh(new THREE.TorusGeometry(.52,.019,10,72),MATS[a.k]),'rot',a.k,GR);
 if(a.k==='x')r.rotation.y=Math.PI/2;else if(a.k==='y')r.rotation.x=Math.PI/2;
 const p=proxy(new THREE.TorusGeometry(.52,.06,6,40),'rot',a.k,null,GR);p.rotation.copy(r.rotation);
});
// ---- scale: axis handles + uniform corner
const CUBE=new THREE.BoxGeometry(.105,.105,.105),DIAG=new THREE.Vector3(1,1,1).normalize().multiplyScalar(.44);
AX.forEach(a=>{
 const s=add(new THREE.Mesh(SHAFT,MATS[a.k]),'scl',a.k,GS);alignTo(s,a.v);s.position.copy(a.v).multiplyScalar(.24);
 const h=add(new THREE.Mesh(CUBE,MATS[a.k]),'scl',a.k,GS);h.position.copy(a.v).multiplyScalar(.48);
 proxy(new THREE.CylinderGeometry(.09,.09,.7,8),'scl',a.k,a.v.clone().multiplyScalar(.35),GS).quaternion.copy(s.quaternion);
});
add(new THREE.Mesh(new THREE.BoxGeometry(.12,.12,.12),MAT_UNI),'scl','all',GS).position.copy(DIAG);
proxy(new THREE.BoxGeometry(.2,.2,.2),'scl','all',DIAG,GS);
G.visible=false;
// ---- helpers
const _v=new THREE.Vector3(),_q=new THREE.Quaternion(),_q2=new THREE.Quaternion();
const w2s=p=>{_v.copy(p).project(cam);return{x:(_v.x*.5+.5)*innerWidth,y:(-_v.y*.5+.5)*innerHeight}};
const curSel=()=>{try{return (typeof sel!=='undefined'&&sel&&sel.parent)?sel:null}catch(e){return null}};
// m24: the gizmo stands at the middle of the shape, not at the object's own origin. The primitives here
// are built with their origin on the floor, so a gizmo at the origin sat at the cube's bottom corner and
// read as a mistake. Rotate and scale now turn about that same middle point, so the rings and handles
// never point at a pivot the object is not actually turning around.
function pivotOf(o){
 const bb=new THREE.Box3(),tmp=new THREE.Box3();
 try{o.traverse(m=>{if(!m.isMesh||!m.visible||m.userData.shadow||m.userData.s)return;
  if(!m.geometry)return;if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();
  if(!m.geometry.boundingBox)return;tmp.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld);bb.union(tmp)})}catch(e){}
 if(bb.isEmpty())return worldPos(o);
 const c=new THREE.Vector3();bb.getCenter(c);return c;
}
const worldPos=o=>{const p=new THREE.Vector3();o.getWorldPosition(p);return p};
const worldQuat=o=>{const q=new THREE.Quaternion();o.getWorldQuaternion(q);return q};
// m23: the gizmo is summoned, never permanent. It stays hidden until one of the three round-row
// buttons (نقل / تدوير / تحجيم) is pressed, and it goes again on a second press of the same button,
// when a tool is picked, when edit mode opens, and when the selection is cleared. Direct drags on the
// face, edge or vertex stay the way Karim asked for them; this is only a secondary control he calls.
let shown=false;
function place(){
 const o=curSel();
 if(!o){if(shown){shown=false;try{paint()}catch(e){}}G.visible=false;return} // the button stops being lit too
 const p=pivotOf(o),q=worldQuat(o);
 G.position.copy(p);
 if(axes==='local')G.quaternion.copy(q);else G.quaternion.identity();
 const d=cam.position.distanceTo(p);
 G.scale.setScalar(Math.max(.05,d*.14)*(window.__gizK||1)); // حجم المحاور من الإعدادات
 let on=shown&&(mode==='move'||mode==='rot'||mode==='scl');
 try{if(window.__edOn)on=false}catch(e){} // edit mode draws its own marks, the gizmo stays out of the way
 G.visible=on;
 GM.visible=on&&mode==='move';GR.visible=on&&mode==='rot';GS.visible=on&&mode==='scl';
}
// ---- interaction
let drag=null;
function hitGiz(e){
 if(!G.visible)return null;
 try{ray.setFromCamera(ndc(e),cam)}catch(err){return null}
 const hs=ray.intersectObjects(proxies,false);
 const h=hs.find(x=>x.object.userData.kind===mode);
 return h?h.object:null;
}
function axisWorld(k){
 const a=AX.find(x=>x.k===k);if(!a)return new THREE.Vector3(0,1,0);
 return axes==='local'?a.v.clone().applyQuaternion(worldQuat(curSel())):a.v.clone();
}
function onDown(e){
 const o=curSel();if(!o||!G.visible)return;
 const p=hitGiz(e);if(!p)return;
 const kind=p.userData.kind,axis=p.userData.axis;
 e.stopPropagation();e.stopImmediatePropagation();if(e.cancelable)e.preventDefault();
 const piv=pivotOf(o),sc=G.scale.x;
 drag={o,kind,axis,id:e.pointerId,x:e.clientX,y:e.clientY,
  p0:o.position.clone(),piv,q0:o.quaternion.clone(),s0:o.scale.clone(),
  c:w2s(piv),sc};
 if(kind==='move'&&axis!=='all'){const aw=axisWorld(axis);const a=w2s(piv.clone().addScaledVector(aw,sc)),b=drag.c;
  const dx=a.x-b.x,dy=a.y-b.y,len=Math.hypot(dx,dy)||1;drag.ax=aw;drag.ux=dx/len;drag.uy=dy/len;drag.len=len}
 if(kind==='rot'){drag.aw=axisWorld(axis);drag.a0=Math.atan2(e.clientY-drag.c.y,e.clientX-drag.c.x)}
 if(kind==='scl'&&axis!=='all'){const aw=axisWorld(axis);const a=w2s(piv.clone().addScaledVector(aw,sc)),b=drag.c;
  const dx=a.x-b.x,dy=a.y-b.y,len=Math.hypot(dx,dy)||1;drag.ux=dx/len;drag.uy=dy/len;drag.proj0=0}
 if(kind==='move'&&axis==='all'){const wpp=2*Math.tan(cam.fov*D/2)*cam.position.distanceTo(piv)/innerHeight;drag.wpp=wpp}
 {const LK=window.__kkAxis;if(kind==='move'&&axis==='all'&&(LK==='x'||LK==='y'||LK==='z')){const aw=axisWorld(LK);const a=w2s(piv.clone().addScaledVector(aw,sc)),b=drag.c;const dx=a.x-b.x,dy=a.y-b.y,len=Math.hypot(dx,dy)||1;drag.ax=aw;drag.ux=dx/len;drag.uy=dy/len;drag.len=len;drag.axis=LK}}
 window.addEventListener('pointermove',onMove,true);window.addEventListener('pointerup',onUp,true);window.addEventListener('pointercancel',onUp,true);
 try{window.viewApi&&viewApi.poke&&viewApi.poke()}catch(err){/* probe: intentional, nothing to report */}
}
function onMove(e){
 if(!drag||e.pointerId!==drag.id)return;
 e.stopPropagation();e.stopImmediatePropagation();if(e.cancelable)e.preventDefault();
 const o=drag.o,dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(drag.kind==='move'){
  if(drag.axis==='all'){
   const right=new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld,0),up=new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld,1);
   o.position.copy(drag.p0).addScaledVector(right,dx*drag.wpp).addScaledVector(up,-dy*drag.wpp);
  }else{const amt=(dx*drag.ux+dy*drag.uy)/drag.len*drag.sc;o.position.copy(drag.p0).addScaledVector(drag.ax,amt)}
 }else if(drag.kind==='rot'){
  let a=Math.atan2(e.clientY-drag.c.y,e.clientX-drag.c.x)-drag.a0;
  while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;
  _q.setFromAxisAngle(drag.aw,a);
  o.quaternion.copy(_q).multiply(drag.q0);
  _v.copy(drag.p0).sub(drag.piv).applyQuaternion(_q); // the middle stays put, the shape turns round it
  o.position.copy(drag.piv).add(_v);
 }else{
  let f;
  if(drag.axis==='all')f=1+(dx+dy)/130;else f=1+(dx*drag.ux+dy*drag.uy)/110;
  f=Math.max(.05,Math.min(20,f));
  if(drag.axis==='all')o.scale.copy(drag.s0).multiplyScalar(f);
  else o.scale.copy(drag.s0);if(drag.axis!=='all')o.scale[drag.axis]=drag.s0[drag.axis]*f;
  // keep the middle fixed while the shape grows or shrinks
  _v.copy(drag.p0).sub(drag.piv);
  if(drag.axis==='all')_v.multiplyScalar(f);else _v[drag.axis]*=f;
  o.position.copy(drag.piv).add(_v);
 }
 try{if(o.userData&&o.userData.sc!=null&&drag.axis==='all')o.userData.sc=drag.s0.x*f}catch(err){}
 place();
 try{window.viewApi&&viewApi.poke&&viewApi.poke()}catch(err){/* probe: intentional, nothing to report */}
}
function onUp(e){
 if(!drag||e.pointerId!==drag.id)return;
 window.removeEventListener('pointermove',onMove,true);window.removeEventListener('pointerup',onUp,true);window.removeEventListener('pointercancel',onUp,true);
 drag=null;place();
 try{if(typeof draw==='function')draw()}catch(err){window.__kkErr&&window.__kkErr('md-gizmo:150',err)}
}
window.addEventListener('pointerdown',onDown,true);
// ---- strip segments: transform mode + axes toggle, in the same thin header row
const strip=document.getElementById('rs-vm');
let tb=[];
function paint(){
 // a transform button is lit only while its gizmo is actually on screen
 tb.forEach(b=>b.classList.toggle('on',b.dataset.g?(shown&&b.dataset.g===mode):b.dataset.a===axes));
 place();
}
const SV=d=>'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>';
const GI={
 move:SV('<path d="M12 3v18M3 12h18"/><path d="m9 6 3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>'),
 rot:SV('<path d="M12 4.6v14.2"/><ellipse cx="12" cy="12" rx="7" ry="4.1"/><path d="m17.4 10.1 2.7 1.9-2.7 1.9"/><circle cx="12" cy="20.6" r="1.05" fill="currentColor" stroke="none"/>'),
 scl:SV('<path d="M4 20.4v-8.6M4 20.4h8.6"/><path d="m4 20.4 5.8-5.8"/><rect x="12.6" y="3.4" width="8" height="8" rx="1.6"/>'),
 global:SV('<circle cx="12" cy="12" r="8.2"/><ellipse cx="12" cy="12" rx="4" ry="8.2"/><path d="M4 12h16"/>'),
 local:SV('<path d="M12 3.6 20 8v8l-8 4.4L4 16V8z"/><path d="M12 3.6v8.6M20 8l-8 4.2M4 8l8 4.2"/>'),
 edit:SV('<path d="M12 3.8 19.6 8v8L12 20.2 4.4 16V8z"/><path d="M12 3.8v8.4M19.6 8l-7.6 4.2M4.4 8l7.6 4.2"/><circle cx="12" cy="12.2" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="3.8" r="1.35" fill="currentColor" stroke="none"/><circle cx="19.6" cy="8" r="1.35" fill="currentColor" stroke="none"/><circle cx="4.4" cy="8" r="1.35" fill="currentColor" stroke="none"/>'),
 xo:SV('<path d="M3.4 11.2 12 4.2l8.6 7"/><path d="M6.2 9.6V19.8h11.6V9.6"/><path d="M12 17.4v-5.2M9.6 14.4 12 12l2.4 2.4"/>')
};
// ---- وضع تعديل الشبكة: قطعة في نفس الشريط، تدخل وتخرج، وتبان مقفولة لما مفيش مجسم مختار
let eb=null;
function canEdit(){try{if(typeof sel==='undefined'||!sel||!sel.parent)return false;let ok=false;sel.traverse(m=>{if(ok)return;if(m.isMesh&&m.geometry&&m.geometry.attributes&&m.geometry.attributes.position&&m.geometry.attributes.position.count)ok=true});return ok}catch(e){return false}}
function edPaint(){if(!eb)return;const on=!!window.__edOn;eb.classList.toggle('on',on);const ok=on||canEdit();eb.disabled=!ok;eb.style.opacity=ok?'1':'.38';eb.style.pointerEvents=ok?'auto':'none'}
function edClick(){try{if(window.__edOn){
  // plain on/off for edit mode: press to enter, press again to leave, whatever the panel is doing.
  // the panel comes back by opening a tool from the strip's sheet, not from this button.
  if(window.edApi)edApi.exit()}
 else if(window.edApi)edApi.enter()}catch(e){}setTimeout(edPaint,60);edPaint()}
let xb=null;
function roomReady(){try{return !!(typeof room!=='undefined'&&room&&room.children&&room.children.length)}catch(e){return false}}
function xoOn(){try{return !!(window.getOutside&&window.getOutside())}catch(e){return false}}
function xoPaint(){if(!xb)return;const on=xoOn(),ok=roomReady()||on;xb.classList.toggle('on',on);xb.disabled=!ok;xb.style.opacity=ok?'1':'.38';xb.style.pointerEvents=ok?'auto':'none'}
function xoClick(){try{if(window.setOutside)window.setOutside(!xoOn())}catch(e){}setTimeout(xoPaint,60);xoPaint()}
// a press has to be readable on screen: the highlight alone is easy to miss, and in edit mode the
// gizmo is hidden on purpose, so say what happened instead of leaving the button looking dead
const NM={move:'نقل',rot:'تدوير',scl:'تحجيم',none:'المحاور مخفية'};
function fb(attr){
 if(window.__hints===0)return; // تلميحات الأزرار مقفولة من الإعدادات
 let m=attr==='g'?('الأداة: '+NM[mode]):('المحور: '+(axes==='local'?'محلي':'عام'));
 let why='';
 try{if(window.__edOn)why=' · المحاور مخفية في وضع التعديل، بترجع لما تخرج'}catch(e){}
 if(attr==='a'&&axes==='local'&&!why){
  try{const o=curSel();if(o){const q=worldQuat(o);if(Math.abs(q.w)>0.9999)why=' · المجسم مش متدوّر، فالمحلي زي العام دلوقتي'}}catch(e){}
 }
 try{if(window.rsToast)window.rsToast(m+why,2000)}catch(e){}
}
function seg(label,attr,val,icon){
 const b=document.createElement('button');b.innerHTML=icon||label;b.dataset[attr]=val;
 if(label&&window.viewApi&&viewApi.attachTip)viewApi.attachTip(b,label);
 b.onclick=()=>{
  if(attr==='g'){
   // a press summons that one; the same press again puts it away
   const same=shown&&mode===val;
   mode=val;shown=!same;
  }else axes=val;
  save();paint();fb(attr)
 };return b;
}
function mountStrip(strip){
 const sep=()=>{const d=document.createElement('div');d.className='rs-sep';return d};
 const frag=document.createDocumentFragment();
 eb=document.createElement('button');eb.id='rs-ed';eb.innerHTML=GI.edit;eb.onclick=edClick;
 if(window.viewApi&&viewApi.attachTip)viewApi.attachTip(eb,'تعديل الشبكة');
 frag.appendChild(eb);
 xb=document.createElement('button');xb.id='rs-xo';xb.innerHTML=GI.xo;xb.onclick=xoClick;
 if(window.viewApi&&viewApi.attachTip)viewApi.attachTip(xb,'وش خارجي');
 frag.appendChild(xb);frag.appendChild(sep());
 [['move','نقل'],['rot','تدوير'],['scl','تحجيم']].forEach(([k,t])=>frag.appendChild(seg(t,'g',k,GI[k])));
 frag.appendChild(seg('عام','a','global',GI.global));frag.appendChild(seg('محلي','a','local',GI.local));
 frag.appendChild(sep());
 strip.insertBefore(frag,strip.firstChild);
 tb=[...strip.querySelectorAll('button[data-g],button[data-a]')];
 paint();edPaint();xoPaint();
 try{const _s=select;select=function(o){_s(o);edPaint();try{place()}catch(e){}}}catch(e){}
 let tries=0;const hook=setInterval(()=>{tries++;
  if(window.setOutside&&!window.__xoWrapped){window.__xoWrapped=1;const _so=window.setOutside;window.setOutside=function(){const r=_so.apply(this,arguments);xoPaint();return r};xoPaint()}
  if(window.edApi&&!window.__edWrapped){window.__edWrapped=1;const _e=edApi.enter,_x=edApi.exit;edApi.enter=function(){const r=_e.apply(this,arguments);edPaint();try{place()}catch(e){}return r};edApi.exit=function(){const r=_x.apply(this,arguments);edPaint();try{place()}catch(e){}return r};edPaint()}
  if((window.__edWrapped&&window.__xoWrapped)||tries>40)clearInterval(hook)},250);
}
if(strip)mountStrip(strip);else{const t=setInterval(()=>{const e=document.getElementById('rs-vm');if(e){clearInterval(t);mountStrip(e)}},150)}
const st=document.createElement('style');
st.textContent='#rs-vm #rs-ed,#rs-vm #rs-xo{min-width:30px!important;padding:0 5px!important}#rs-vm .rs-sep{flex:none;width:1px;height:20px;background:rgba(255,255,255,.18);margin:0 3px}';
document.head.appendChild(st);
// hide the gizmo while the camera writes a PNG
const shot=document.getElementById('shot');
if(shot)window.addEventListener('pointerdown',e=>{const t=e.target;if(t&&t.closest&&t.closest('#shot')){G.visible=false;setTimeout(()=>{try{draw()}catch(err){window.__kkErr&&window.__kkErr('md-gizmo:237',err)};place()},400)}},true);
const uc=window.updCam;
if(typeof uc==='function')window.updCam=function(){uc.apply(this,arguments);place()};
place();paint();
window.gizApi={mode:()=>mode,axes:()=>axes,fb:fb,size:k=>{window.__gizK=+k||1;place();return window.__gizK},set(m){mode=m;save();paint()},setAxes(a){axes=a;save();paint()},
 show(m){if(m)mode=m;shown=true;paint();return G.visible},
 hide(){shown=false;paint();return G.visible},
 summoned:()=>shown,visible:()=>!!G.visible};
})();
