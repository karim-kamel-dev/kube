// Reassigning a function declaration is legal in a classic script; the checker models it as const, so the
// wrapper block below assigns through the window object, which is the same binding here.
const GLOB=/** @type {any} */(window);
// ===== the face layer reads the polygons the ops write =====
// Every op here writes polygons (writeBack hands commitMesh a ring per polygon) and then rebuilds the
// face layer. With the coplanar merge alone the polygons are thrown away and rebuilt out of triangles,
// which folds neighbouring cells back together. Measured on the app's flat mesh, two ways:
//   subdividing all 16 faces: 64 four-sided faces with this on, 25 faces with 6- and 8-gons with it off;
//   a hole, 8 segments and one support ring: 28 four-sided faces with this on, 15 faces with a 9-gon
//   over the whole first band with it off.
// The polygons are the op's own output, so they are the source of truth for its faces. On until the
// owner says otherwise; it is one flag, and off is the state that breaks meshes silently.
window.OSH_FACES=1;
// the new bevel is the default: it is the only path that honours segments and profile, and its
// corner patch closes at every segment count now (test/rim-open-edges.md). ready-room-v2.html?vm=0
// puts the old single-chamfer path back (also ?seg=3 segments, ?prof=0.5 profile, ?d=0.2 distance).
try{
 const q=new URLSearchParams(location.search);
 const v=q.get('vm');
 if(v!=='0'&&v!=='off'&&v!=='false'){
  window.BEVEL_VM=1;
  const sg=+(q.get('seg')||1);
  if(sg>1)window.BEVEL_SEG=Math.min(8,sg|0);
  const pf=q.get('prof');
  if(pf!==null&&pf!==''&&!isNaN(+pf))window.BEVEL_PROF=Math.max(0,Math.min(1,+pf));
  const dd=q.get('d');
  if(dd!==null&&dd!==''&&+dd>0)window.BEVEL_D=+dd;
 }
}catch(e){}
// the face layer is the default now: every face keeps its boundary outline in memory when the object is
// entered, the tools read it instead of walking the face's triangles each time, and a tool that builds
// from it hands back polygons that are cut to triangles only at write-back. The mesh on disk is still
// triangles, and the save format does not change. ?face=0 (or window.ED_FACE=0 before this file runs)
// puts the old per-tool walks back.
try{
 const q=new URLSearchParams(location.search);const f=q.get('face');
 if(f==='0'||f==='off'||f==='false')window.ED_FACE=0;
 else if(window.ED_FACE===undefined)window.ED_FACE=1;
}catch(e){if(window.ED_FACE===undefined)window.ED_FACE=1}
// the osh layer: a polygon mesh in memory over the triangles - verts are the face corners, every edge
// carries the one or two faces beside it, every face keeps its ordered ring of half-edges. Built when
// the object is entered, memory only: the mesh on disk stays triangles and the save format does not
// change. It is the default now that every tool that derived topology from triangles reads it and the
// full tool chain matches with it on and off; ?osh=0 (or window.OSH=0 before this file runs) puts the
// triangle walks back.
try{
 const q=new URLSearchParams(location.search);const o=q.get('osh');
 if(o==='0'||o==='off'||o==='false')window.OSH=0;
 else if(window.OSH===undefined)window.OSH=1;
}catch(e){if(window.OSH===undefined)window.OSH=1}
// v2 only: وضع تعديل الشبكة (Edit Mode) — أساس: نقط / أضلاع / أوش على أي مجسم
// بيانات قابلة للتعديل (رؤوس موحّدة + أضلاع + أوش + جيران) قبل أي أداة.
(function(){
if(window.edApi||typeof THREE==='undefined'||typeof cam==='undefined'||typeof S==='undefined')return;
/* three-mesh-bvh, vendored next to the app (models-data/three-mesh-bvh.js, the package's own UMD build).
   A tap has to find the triangle under the finger, and the plain raycaster walks every triangle of
   every mesh to do it: on a heavy body that is most of the cost of the tap. The library's own
   acceleratedRaycast replaces the mesh raycast and falls back to three's when a geometry has no tree,
   so nothing changes for a mesh the tree was never built for. */
const BVH=(window.MeshBVHLib&&window.MeshBVHLib.MeshBVH)?window.MeshBVHLib:null;
// three's own raycast, kept so a test can put it back and measure the two paths on the same body
const RAWRAYCAST=(THREE.Mesh&&THREE.Mesh.prototype)?THREE.Mesh.prototype.raycast:null;
try{if(BVH&&THREE.Mesh&&THREE.Mesh.prototype.raycast!==BVH.acceleratedRaycast)
 THREE.Mesh.prototype.raycast=BVH.acceleratedRaycast;}catch(e){}
// the tree is cached on the geometry, so a pick costs nothing after the first one; every write to a
// geometry clears it, because a tree over stale positions answers with the wrong triangle
function bvhOf(g){
 if(!BVH||!g||!g.attributes||!g.attributes.position)return null;
 if(g.boundsTree)return g.boundsTree;
 try{g.boundsTree=new BVH.MeshBVH(g);return g.boundsTree}catch(e){return null}
}
// the tree is built in idle time, never inside a tap: a pick with no tree uses three's own raycast,
// which is what a mesh without a tree has always done, and the tree is ready for the next one
let bvhAsk=0;
function bvhLater(){
 if(bvhAsk||!BVH)return;
 bvhAsk=1;
 const go=()=>{bvhAsk=0;try{if(!core||!BVH)return;core.meshes.forEach(m=>{if(m.geometry&&!m.geometry.boundsTree)bvhOf(m.geometry)})}catch(e){}};
 try{if(window.requestIdleCallback)window.requestIdleCallback(go,{timeout:400});else setTimeout(go,16)}catch(e){setTimeout(go,16)}
}
function bvhClear(ms){(ms||[]).forEach(m=>{try{if(m&&m.geometry)m.geometry.boundsTree=null}catch(e){}})}
/* manifold-3d, vendored next to the app (vendor/manifold.js and the 600 KB wasm beside it). It is a
   wasm module, so it is fetched the first time something asks for it and never on page load: a phone
   that neither exports nor uses a boolean does not pay for it. Two things want it: the check that a
   shape is a closed solid before it is exported, and the add/subtract between two bodies, where the
   triangles have to be cut against each other and the result has to still be a solid afterwards. */
/* earcut, vendored next to the app (vendor/earcut.js, 3.2.4). The quad grid cannot fill a face with
   more than four sides, and the cheap answer - a fan from the first corner - folds over itself as soon
   as the outline is concave, which is exactly the L shaped face the grid refused. earcut cuts a simple
   polygon of any side count into triangles that do not overlap. Loaded on first use, not at page load. */
let ecAsk=null;
function ecReady(){
 if(ecAsk)return ecAsk;
 ecAsk=new Promise((res,rej)=>{
  if(window.earcut&&window.earcut.default)return res(window.earcut);
  const sc=document.createElement('script');sc.src='vendor/earcut.js?lib=3.2.4';
  sc.onload=()=>window.earcut&&window.earcut.default?res(window.earcut):rej(new Error('earcut loaded but missing'));
  sc.onerror=()=>rej(new Error('vendor/earcut.js did not load'));
  document.body.appendChild(sc);
 }).catch(e=>{ecAsk=null;throw e});
 return ecAsk;
}
/* a face's outline, cut into triangles: the ring is laid flat on the face's own plane, earcut cuts it,
   and the answer is index triples into the ring the caller handed in. */
async function ecTri(pts,normal){
 const lib=await ecReady();const f=lib.default||lib;
 const N=(normal?normal.clone():(pts[0]&&pts[0].clone?pts[0].clone():new THREE.Vector3(0,0,1))).normalize();
 const A=new THREE.Vector3(Math.abs(N.x)<0.9?1:0,Math.abs(N.x)<0.9?0:1,0).cross(N).normalize();
 const B=new THREE.Vector3().crossVectors(N,A).normalize();
 const P=pts.map(p=>p.isVector3?p:new THREE.Vector3(p[0],p[1],p[2]));
 const flat=[];P.forEach(p=>{flat.push(p.dot(A),p.dot(B))});
 const idx=Array.from(f(flat,null,2));
 let area=0;
 for(let i=0;i+2<idx.length;i+=3){
  const a=P[idx[i]],b=P[idx[i+1]],c=P[idx[i+2]];
  area+=new THREE.Vector3().subVectors(b,a).cross(new THREE.Vector3().subVectors(c,a)).length()/2;
 }
 let poly=0;
 for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];poly+=(a.dot(A)*b.dot(B)-b.dot(A)*a.dot(B))/2}
 return {n:P.length,tris:idx.length/3,indices:idx,area:+area.toFixed(6),poly:+Math.abs(poly).toFixed(6)};
}

let mfAsk=null;
function mfReady(){
 if(mfAsk)return mfAsk;
 mfAsk=(async()=>{
  const url=new URL('vendor/manifold.js',document.baseURI).href;
  const mod=await import(url);
  const w=await mod.default();
  w.setup();
  return w;
 })().catch(e=>{mfAsk=null;throw e});
 return mfAsk;
}
/* a body to manifold's own mesh: world-space triangles, welded by position. The app writes a corner per
   triangle so a seam can hold two mappings, which is right for uv and wrong for a solid - every corner
   would be its own point - so the weld is what makes the body the surface it actually is. */
function mfMeshData(w,ms){
 const src=ms||(core?core.meshes:null);
 if(!src||!src.length)return null;
 const key=(x,y,z)=>Math.round(x*1e4)+','+Math.round(y*1e4)+','+Math.round(z*1e4);
 const byKey=new Map(),pos=[],tri=[];
 const P=new THREE.Vector3();
 src.forEach(m=>{
  if(!m||!m.geometry||!m.geometry.attributes||!m.geometry.attributes.position)return;
  m.updateWorldMatrix(true,false);
  const g=m.geometry,p=g.attributes.position,ix=g.index?g.index.array:null;
  const at=i=>{P.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);
   const k=key(P.x,P.y,P.z);let id=byKey.get(k);
   if(id===undefined){id=pos.length/3;pos.push(P.x,P.y,P.z);byKey.set(k,id)}
   return id};
  if(ix){for(let i=0;i<ix.length;i+=3)tri.push(at(ix[i]),at(ix[i+1]),at(ix[i+2]))}
  else{for(let i=0;i<p.count;i+=3)tri.push(at(i),at(i+1),at(i+2))}
 });
 if(!tri.length)return null;
 const mesh=new w.Mesh({numProp:3,vertProperties:new Float32Array(pos),triVerts:new Uint32Array(tri)});
 return {mesh,pos,tri};
}
/* is the body a closed solid? manifold answers by refusing to build a solid out of it at all, which is
   the check the export wants: not a count of open edges to read and trust, but the library that would
   have to cut the shape saying it cannot. */
async function mfSolid(ms){
 try{
  const w=await mfReady();const d=mfMeshData(w,ms);if(!d)return null;
  const m=new w.Manifold(d.mesh);
  return {ok:true,status:m.status(),genus:m.genus(),volume:+m.volume().toFixed(4),
   tris:m.numTri(),verts:m.numVert(),inTris:d.tri.length/3};
 }catch(e){
  return {ok:false,status:(e&&e.code)||'Error',why:String((e&&e.message)||e)};
 }
}
/* add and subtract, on the same weld: the two bodies are cut against each other and the answer comes
   back as plain triangles the caller can write into a core. */
async function mfBool(op,msA,msB){
 const w=await mfReady();
 const A=mfMeshData(w,msA),B=mfMeshData(w,msB);
 if(!A||!B)return null;
 const a=new w.Manifold(A.mesh),b=new w.Manifold(B.mesh);
 const r=op==='sub'?w.Manifold.difference(a,b):op==='inter'?w.Manifold.intersection(a,b):w.Manifold.union(a,b);
 const out=r.getMesh();
 return {status:r.status(),genus:r.genus(),volume:+r.volume().toFixed(4),
  tris:r.numTri(),verts:r.numVert(),
  positions:Array.from(out.vertProperties),indices:Array.from(out.triVerts)};
}

/* the write-back: the cut comes back as triangles and it replaces the body's own mesh. The body is the
   object being edited, the tool is another object in the room, and the tool is hidden rather than
   deleted, so a press never destroys anything he cannot bring back by showing it again. */
async function mfApply(op,target){
 if(!on||!obj||!target||target===obj)return {ok:false,why:'no second body'};
 const body=(typeof bigMesh==='function'?bigMesh(obj):null),tool=(typeof bigMesh==='function'?bigMesh(target):null);
 if(!body||!tool)return {ok:false,why:'no mesh'};
 let res=null;
 try{res=await mfBool(op,[body],[tool])}catch(e){return {ok:false,why:(e&&(e.code||e.message))||'failed'}}
 if(!res||!res.indices||!res.indices.length)return {ok:false,why:'no result'};
 const inv=new THREE.Matrix4().copy(body.matrixWorld).invert();
 const P=new THREE.Vector3(),pos=new Float32Array(res.positions.length);
 for(let i=0;i<res.positions.length;i+=3){
  P.set(res.positions[i],res.positions[i+1],res.positions[i+2]).applyMatrix4(inv);
  pos[i]=P.x;pos[i+1]=P.y;pos[i+2]=P.z;
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.BufferAttribute(pos,3));
 g.setIndex(new THREE.BufferAttribute(new Uint32Array(res.indices),1));
 g.computeVertexNormals();
 const old=body.geometry;body.geometry=g;try{old.dispose()}catch(e){}
 try{target.visible=false}catch(e){}
 core=buildCore(core.meshes);
 selV.clear();selE.clear();selF.clear();
 try{paintBase()}catch(e){}try{paintSel()}catch(e){}try{hud()}catch(e){}
 try{if(obj)obj.userData.edited=true}catch(e){}
 return {ok:true,tris:res.tris,verts:res.verts,volume:res.volume,status:res.status};
}

/* the gesture: a press on طرح or ضم arms the editor, and the next tap on the room picks the tool body -
   the one object under the finger that is not the body being edited. Nothing changes until that tap, so
   an armed button is always cancellable by pressing it again. */
let boolArm=null;
async function boolTap(x,y){
 const op=boolArm;boolArm=null;
 // the room is whatever the edited object hangs from, so the pick is a pick on the room and not a
 // list a body might not be in: the first hit whose top level object is not the body being edited
 const host=obj&&obj.parent?obj.parent:null;
 if(!host){say('مفيش جسم تاني في الغرفة');return false}
 const r=document.getElementById('c').getBoundingClientRect();
 ray.setFromCamera(new THREE.Vector2((x-r.left)/r.width*2-1,-((y-r.top)/r.height)*2+1),cam);
 const hits=ray.intersectObjects(host.children,true);
 let tgt=null;
 for(let i=0;i<hits.length;i++){
  let o=hits[i].object;
  while(o&&o.parent&&o.parent!==host)o=o.parent;
  if(!o||o===obj)continue;
  if(o.visible===false||o.userData.light||o.userData.bb)continue;
  if(typeof bigMesh==='function'&&!bigMesh(o))continue;
  tgt=o;break;
 }
 if(!tgt){say('دوس على الجسم التاني');return false}
 const res=await mfApply(op,tgt);
 if(res&&res.ok)say((op==='sub'?'اتطرح':'اتضم')+' · '+res.tris+' مثلث');
 else say('العملية فشلت: '+((res&&res.why)||''));
 return !!(res&&res.ok);
}

// every write to a geometry bumps this, and the pick index below is rebuilt when it moves
let geomStamp=0;
let on=false,mode='v',obj=null,mesh=null,meshes=[],core=null,lockAxis=null;
const selV=new Set(),selE=new Set(),selF=new Set();
// hard edges: coplanar triangles do not merge into one face across these (position-keyed)
const seams=new Set();
// sharp edges are a mark, not geometry: they change how the surface reads, not how it is built
const sharps=new Set();
const P4=v=>Math.round(v*1e4);
const skey=(a,b)=>{const k1=P4(a.x)+','+P4(a.y)+','+P4(a.z),k2=P4(b.x)+','+P4(b.y)+','+P4(b.z);return k1<k2?k1+'|'+k2:k2+'|'+k1};
let root=null,pV=null,lE=null,fF=null,bar=null;
/* gen 46: the edit overlay wears the mode's own colour - heads #DCE4EE, a selected element #C9A0F0,
   the selected face tinted 20% of it - instead of the old blue/yellow pair */
const COL={base:0xDCE4EE,sel:0xC9A0F0};

// A cut splits the edges it crosses, and a seam that ran along one of them goes with it: the stored
// segment no longer names an edge of the mesh, so the coplanar merge folds the cells it was keeping
// apart. Every new edge that lies along a stored seam becomes a seam again, which is how an inset's
// ring (and an earlier cut's lines) survives a later cut. Measured: a cube with one face inset, then a
// loop cut, read 18V/28E/12F/32T with the front face folded into two eight-sided faces (10 quads + 2
// octagons); with the seams carried it reads 18V/32E/16F/32T, every face a quad (measured 2026-12-09).
function seamCarry(segs){
 if(!segs||!segs.length||!core||segs.length>400)return 0;
 let n=0;
 const A=new THREE.Vector3(),B=new THREE.Vector3(),D=new THREE.Vector3(),T=new THREE.Vector3();
 core.meshes.forEach(m=>{
  try{
   const g=m.geometry,p=g&&g.attributes&&g.attributes.position;if(!p)return;
   m.updateWorldMatrix(true,false);
   const ix=g.index?g.index.array:null,seen=new Set();
   const test=(i,j)=>{
    if(i===j)return;const k=i<j?i+'_'+j:j+'_'+i;if(seen.has(k))return;seen.add(k);
    A.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);
    B.fromBufferAttribute(p,j).applyMatrix4(m.matrixWorld);
    for(let s=0;s<segs.length;s++){const P=segs[s][0],Q=segs[s][1];
     D.subVectors(Q,P);const L2=D.lengthSq();if(L2<1e-12)continue;
     const ta=T.subVectors(A,P).dot(D)/L2,tb=T.subVectors(B,P).dot(D)/L2;
     if(ta<-1e-6||ta>1+1e-6||tb<-1e-6||tb>1+1e-6)continue;
     const pa=P.clone().addScaledVector(D,ta),pb=P.clone().addScaledVector(D,tb);
     if(pa.distanceTo(A)<2e-3&&pb.distanceTo(B)<2e-3){seams.add(skey(A,B));n++;return}
    }};
   if(ix){for(let i=0;i<ix.length;i+=3){test(ix[i],ix[i+1]);test(ix[i+1],ix[i+2]);test(ix[i+2],ix[i])}}
   else{for(let i=0;i+2<p.count;i+=3){test(i,i+1);test(i+1,i+2);test(i+2,i)}}
  }catch(e){}
 });
 return n;
}
// the seams already on the object, in world space, for seamCarry
function storedSeamsWorld(){
 const out=[];
 try{
  if(!obj||!core||!core.meshes.length)return out;
  const mm=core.meshes[0];mm.updateMatrixWorld(true);mm.updateWorldMatrix(true,false);
  (obj.userData.edSeams||[]).forEach(s=>{
   if(!s||s.length<6)return;
   out.push([new THREE.Vector3(s[0],s[1],s[2]).applyMatrix4(mm.matrixWorld),
             new THREE.Vector3(s[3],s[4],s[5]).applyMatrix4(mm.matrixWorld)]);
  });
 }catch(e){}
 return out;
}

// The face layer's builder, published for the read-only topology counter the UI reads (__kubeTopo at
// the end of this file). It builds nothing on the scene: same triangles, same rings, same seams.
function kubeTopoCore(ms,o){
 // buildCore merges coplanar triangles and only a seam stops it, and enter() is what loads the object's
 // stored seams (userData.edSeams) into the seam set before rebuilding. Called from outside the editor
 // the counter has to do the same or it reports the merged mesh: a cube with one face inset read
 // 12V/12E/6F/20T here while the editor showed 12V/20E/10F/20T. The set is put back as it was.
 try{
  const keep=[...seams];
  try{
   if(o&&o.userData&&o.userData.edSeams&&o.userData.edSeams.length&&ms&&ms.length){
    const mm=ms[0];mm.updateMatrixWorld(true);
    const A=new THREE.Vector3(),B=new THREE.Vector3();
    o.userData.edSeams.forEach(sg=>{if(!sg||sg.length<6)return;
     A.set(sg[0],sg[1],sg[2]).applyMatrix4(mm.matrixWorld);
     B.set(sg[3],sg[4],sg[5]).applyMatrix4(mm.matrixWorld);
     seams.add(skey(A,B))});
   }
   return buildCore(ms);
  }finally{seams.clear();keep.forEach(k=>seams.add(k))}
 }catch(e){return null}
}
try{window.__kubeTopoCore=kubeTopoCore}catch(e){}
function buildCore(ms){
 if(!Array.isArray(ms))ms=[ms];
 const K=(x,y,z)=>Math.round(x*1e4)+','+Math.round(y*1e4)+','+Math.round(z*1e4);
 const vmap=new Map(),V=[],T=[];
 ms.forEach(m=>{
  m.updateWorldMatrix(true,false);
  const g=m.geometry,pos=g.attributes.position;
  const idx=g.index?Array.from(g.index.array):[...Array(pos.count).keys()];
  const tmp=new THREE.Vector3();
  for(let i=0;i+2<idx.length;i+=3){
   const tri=[];
   for(let k=0;k<3;k++){
    const gi=idx[i+k];
    tmp.fromBufferAttribute(pos,gi).applyMatrix4(m.matrixWorld);
    const kk=K(tmp.x,tmp.y,tmp.z);let id=vmap.get(kk);
    if(id===undefined){id=V.length;V.push({p:tmp.clone(),refs:[]});vmap.set(kk,id)}
    const vv=V[id];
    if(!vv.refs.some(r=>r.m===m&&r.gi===gi))vv.refs.push({m,gi});
    tri.push(id);
   }
   if(tri[0]===tri[1]||tri[1]===tri[2]||tri[0]===tri[2])continue;
   const A=V[tri[0]].p,B=V[tri[1]].p,C=V[tri[2]].p;
   const n=new THREE.Vector3().subVectors(B,A).cross(new THREE.Vector3().subVectors(C,A));
   if(n.lengthSq()<1e-14)continue;
   T.push({v:tri,n:n.normalize(),g:i/3,m});
  }
 });
 const E=[],emap=new Map();
 T.forEach((t,ti)=>{for(let k=0;k<3;k++){
  const a=t.v[k],b=t.v[(k+1)%3],kk=a<b?a+'_'+b:b+'_'+a;
  let ei=emap.get(kk);if(ei===undefined){ei=E.length;E.push({a,b,t:[]});emap.set(kk,ei)}
  E[ei].t.push(ti);}});
 const F=[],fOf=new Array(T.length).fill(-1);
 // ===== the face layer from the written polygons (OSH_FACES) =====
 // Every write-back leaves the polygons it wrote on the mesh (userData.edCage.rings, the same rings
 // commitMesh builds the cage from). Those are the faces the operations made, and some of them are not
 // planar: a bevel corner patch sits on the rounded profile, so the coplanar merge below can only
 // split it into its triangles. A triangle joins the smallest polygon that holds its three corners,
 // and every triangle no polygon covers still goes through the merge, so a mesh written without rings
 // behaves exactly as it did.
 //
 // On by default for the case the merge cannot produce: a written polygon that is not planar. A ring
 // whose triangles are all coplanar is released back to the merge, so a mesh whose rings are flat
 // cells (a subdivided face, the car) reads exactly as it did before this existed. OSH_FACES=1 makes
 // every ring authoritative, measured in OPEN-ISSUES.md; OSH_FACES=0 turns the layer off entirely.
 if(window.OSH_FACES!==0){
  const tOfMesh=new Map();
  T.forEach((t,ti)=>{let a=tOfMesh.get(t.m);if(!a){a=[];tOfMesh.set(t.m,a)}a.push(ti)});
  const polyOf=new Array(T.length).fill(-1);
  let gid=0;
  tOfMesh.forEach((tl,m)=>{
   const rr=(m.userData&&m.userData.edCage&&m.userData.edCage.rings)||[];
   if(!rr.length)return;
   const sets=[],w=new THREE.Vector3();
   rr.forEach(r=>{
    // a three-point ring is a lone triangle: commitMesh gives one to every triangle written without
    // a ring, so counting those as faces would stop the coplanar merge from ever joining them
    const v=r.v||[];if(v.length<4||v.length>64)return;
    const ids=new Set();let ok=true;
    for(let i=0;i<v.length;i++){
     const q=v[i];
     w.set(q[0],q[1],q[2]).applyMatrix4(m.matrixWorld);
     const id=vmap.get(K(w.x,w.y,w.z));
     if(id===undefined){ok=false;break}
     ids.add(id);
    }
    if(ok&&ids.size>=4)sets.push({ids,gid:gid++});
   });
   if(!sets.length)return;
   sets.sort((a,b)=>a.ids.size-b.ids.size);
   tl.forEach(ti=>{
    const t=T[ti];
    for(let k=0;k<sets.length;k++){
     const ids=sets[k].ids;
     if(ids.size<t.v.length)continue;
     if(ids.has(t.v[0])&&ids.has(t.v[1])&&ids.has(t.v[2])){polyOf[ti]=sets[k].gid;return}
    }
   });
  });
  // a ring whose triangles already lie on one plane is a face the merge below can build on its own:
  // give its triangles back, so the default path changes nothing about flat-cell meshes. OSH_FACES=1
  // keeps every ring authoritative, which is the mode OPEN-ISSUES.md measured.
  if(window.OSH_FACES!==1){
   const gT=new Map(),flat=new Set(),d=new THREE.Vector3();
   T.forEach((t,ti)=>{const g=polyOf[ti];if(g<0)return;let a=gT.get(g);if(!a){a=[];gT.set(g,a)}a.push(ti)});
   gT.forEach((tl,g)=>{
    const n0=T[tl[0]].n,p0=V[T[tl[0]].v[0]].p;let planar=true;
    for(let k=0;k<tl.length&&planar;k++){
     if(T[tl[k]].n.dot(n0)<0.9995){planar=false;break}
     const vv=T[tl[k]].v;
     for(let j=0;j<3;j++){d.subVectors(V[vv[j]].p,p0);if(Math.abs(d.dot(n0))>1e-3){planar=false;break}}
    }
    if(planar)flat.add(g);
   });
   if(flat.size)T.forEach((t,ti)=>{if(polyOf[ti]>=0&&flat.has(polyOf[ti]))polyOf[ti]=-1});
  }
  const byGid=new Map();
  T.forEach((t,ti)=>{const g=polyOf[ti];if(g<0)return;let a=byGid.get(g);if(!a){a=[];byGid.set(g,a)}a.push(ti)});
  [...byGid.keys()].sort((a,b)=>byGid.get(a)[0]-byGid.get(b)[0]).forEach(g=>{
   const grp=byGid.get(g),fid=F.length;
   grp.forEach(ti=>fOf[ti]=fid);
   F.push({t:grp,n:T[grp[0]].n.clone()});
  });
 }
 T.forEach((t,ti)=>{
  if(fOf[ti]>=0)return;
  const fid=F.length,grp=[ti],q=[ti];fOf[ti]=fid;
  while(q.length){const cur=T[q.pop()];
   for(let k=0;k<3;k++){const a=cur.v[k],b=cur.v[(k+1)%3],ei=emap.get(a<b?a+'_'+b:b+'_'+a);
    if(seams.size&&seams.has(skey(V[a].p,V[b].p)))continue;for(const nt of E[ei].t){if(fOf[nt]>=0)continue;if(T[nt].n.dot(cur.n)>.9995){fOf[nt]=fid;grp.push(nt);q.push(nt)}}}}
  F.push({t:grp,n:T[grp[0]].n.clone()});
 });
 // ---- a point the merge left with no edge ---------------------------------------------------
 // A cut or a bevel can leave a vertex in the middle of a face. The fan around that point is one
 // face, the merge above joins the fan into the face, and the fan's own edges stop being face
 // boundaries - so the point stays in V belonging to no edge at all. Measured: symmetrize on a cube
 // left 16 points for a 12 point shape, and bevel on every edge of a once-subdivided body left 6 of
 // 54; in both the surface itself was right (same area, closed, no non-manifold edge) and every old
 // count still answered clean. Blender's operators dissolve such a point. A face knows its own
 // boundary, so its triangles become a fan over that boundary and the point goes; the arrays below
 // are then built from the cleaned triangles, which is why this runs here and not in an operator.
 {
  const rebuild=new Map();
  F.forEach((f,fi)=>{
   const cnt=new Map(),dirE=new Map();
   f.t.forEach(ti=>{const t=T[ti];if(!t)return;
    for(let k=0;k<3;k++){const a=t.v[k],b=t.v[(k+1)%3],kk=a<b?a+'_'+b:b+'_'+a;
     cnt.set(kk,(cnt.get(kk)||0)+1);if(!dirE.has(kk))dirE.set(kk,[a,b])}});
   const bnd=[];
   cnt.forEach((n,kk)=>{if(n===1&&dirE.has(kk))bnd.push(dirE.get(kk))});
   if(bnd.length<3)return;
   const nxt=new Map();
   bnd.forEach(e=>{const a=nxt.get(e[0])||[];a.push(e[1]);nxt.set(e[0],a)});
   const loop=[bnd[0][0]];let cur=loop[0],ok=false;
   for(let s=0;s<bnd.length;s++){
    const cand=nxt.get(cur)||[];
    let nx=-1;
    for(let i=0;i<cand.length;i++)if(cand[i]===loop[0]){nx=cand[i];break}
    if(nx<0)for(let i=0;i<cand.length;i++)if(loop.indexOf(cand[i])<0){nx=cand[i];break}
    if(nx<0){ok=false;break}
    if(nx===loop[0]){ok=true;break}
    loop.push(nx);cur=nx;
   }
   // one closed ring, or the face keeps its triangles exactly as they are: a face with a hole, or a
   // boundary that touches itself, has no single outline to fan
   if(!ok||loop.length!==bnd.length)return;
   const inRing=new Set(loop);
   let extra=false;
   f.t.forEach(ti=>{const t=T[ti];if(t)t.v.forEach(v=>{if(!inRing.has(v))extra=true})});
   if(!extra)return;
   // turn the ring the way the face turns, so the fan comes out wound like the triangles it replaces
   const A0=V[loop[0]].p,acc=new THREE.Vector3();
   for(let i=1;i+1<loop.length;i++){
    acc.add(new THREE.Vector3().subVectors(V[loop[i]].p,A0)
     .cross(new THREE.Vector3().subVectors(V[loop[i+1]].p,A0)));
   }
   if(acc.dot(f.n)<0)loop.reverse();
   const area=ts=>ts.reduce((s,t)=>s+new THREE.Vector3()
    .subVectors(V[t.v[1]].p,V[t.v[0]].p)
    .cross(new THREE.Vector3().subVectors(V[t.v[2]].p,V[t.v[0]].p)).length()/2,0);
   const a0=area(f.t.map(ti=>T[ti]));
   if(!(a0>0))return;
   // a fan from the wrong corner is degenerate: on a face split by a cut the first ring point can sit
   // between its two neighbours on one straight edge, so try each corner as the fan's centre and keep
   // the one that covers the same surface
   let rep=null;
   for(let k=0;k<loop.length&&!rep;k++){
    const rot=loop.slice(k).concat(loop.slice(0,k)),trial=[];
    for(let i=1;i+1<rot.length;i++){
     const a=rot[0],b=rot[i],c=rot[i+1];
     const n=new THREE.Vector3().subVectors(V[b].p,V[a].p)
      .cross(new THREE.Vector3().subVectors(V[c].p,V[a].p));
     if(n.lengthSq()<1e-20){trial.length=0;break}
     trial.push({v:[a,b,c],n:n.normalize()});
    }
    if(trial.length&&Math.abs(area(trial)-a0)<=1e-9*Math.max(1,a0))rep=trial;
   }
   if(!rep)return;                       // no corner covers the same surface: leave the face alone
   const src=T[f.t[0]];
   rebuild.set(fi,{rep,m:src?src.m:null,g:src?src.g:0});
  });
  if(rebuild.size){
   const keepT=[],keepF=[],tmap=new Array(T.length).fill(-1),fresh=new Map();
   T.forEach((t,ti)=>{const fi=fOf[ti];if(rebuild.has(fi))return;
    tmap[ti]=keepT.length;keepT.push(t);keepF.push(fi)});
   rebuild.forEach((r,fi)=>{
    const idx=[];
    r.rep.forEach(q=>{idx.push(keepT.length);keepF.push(fi);
     keepT.push({v:q.v,n:q.n,g:r.g,m:r.m})});
    fresh.set(fi,idx);
   });
   // every face's triangle list is renumbered, not just the rebuilt ones: the kept triangles moved
   // down when the replaced ones were dropped
   F.forEach((f,fi)=>{
    f.t=fresh.has(fi)?fresh.get(fi):f.t.map(ti=>tmap[ti]).filter(i=>i>=0);
   });
   T.length=0;keepT.forEach(t=>T.push(t));
   fOf.length=0;keepF.forEach(v=>fOf.push(v));
   // drop the points no triangle uses any more, and renumber
   const used=new Array(V.length).fill(false);
   T.forEach(t=>t.v.forEach(v=>{used[v]=true}));
   const remap=new Array(V.length).fill(-1);let n=0;
   for(let i=0;i<V.length;i++)if(used[i])remap[i]=n++;
   if(n!==V.length){
    T.forEach(t=>{t.v=[remap[t.v[0]],remap[t.v[1]],remap[t.v[2]]]});
    const V2=new Array(n);
    for(let i=0;i<V.length;i++)if(used[i])V2[remap[i]]=V[i];
    V.length=0;V2.forEach(v=>V.push(v));
   }
   // the raw edge layer the face walk reads is rebuilt from the cleaned triangles
   E.length=0;emap.clear();
   T.forEach((t,ti)=>{for(let k=0;k<3;k++){const a=t.v[k],b=t.v[(k+1)%3],kk=a<b?a+'_'+b:b+'_'+a;
    let ei=emap.get(kk);if(ei===undefined){ei=E.length;E.push({a,b,t:[]});emap.set(kk,ei)}
    E[ei].t.push(ti)}});
  }
 }
 const E2=[],emap2=new Map();
 E.forEach(e=>{
  const fs=[...new Set(e.t.map(ti=>fOf[ti]))];
  if(e.t.length>1){
   if(fs.length===1)return;
  }
  const kk=e.a<e.b?e.a+'_'+e.b:e.b+'_'+e.a;emap2.set(kk,E2.length);E2.push({a:e.a,b:e.b,t:e.t})});
 const vf=V.map(()=>[]),ve=V.map(()=>[]);
 T.forEach((t,ti)=>t.v.forEach(vi=>vf[vi].push(ti)));
 E2.forEach((e,ei)=>{ve[e.a].push(ei);ve[e.b].push(ei)});
 // ===== the face layer (behind ED_FACE) =====
 // A merged face is a bag of coplanar triangles, so every tool that needs its outline walks the
 // boundary again for itself (bevel, subdivide, inset). The face layer builds that outline once, when
 // the object is entered, keeps it on the face, and lets the tools read it instead of deriving it.
 // Off by default: with the flag off nothing is stored and loopOf still answers, so no caller and no
 // saved byte changes. The mesh on disk stays triangles either way - the layer is memory only.
 const loopOf=fi=>{
  const f=F[fi];if(!f)return null;
  if(f.loop!==undefined)return f.loop;
  const cn=new Map(),dir=new Map();
  f.t.forEach(ti=>{const t=T[ti];for(let k=0;k<3;k++){const a=t.v[k],b=t.v[(k+1)%3],kk=a<b?a+'_'+b:b+'_'+a;
   cn.set(kk,(cn.get(kk)||0)+1);if(!dir.has(kk))dir.set(kk,[a,b])}});
  const nx=new Map();let st=null;
  cn.forEach((n,kk)=>{if(n!==1)return;const d=dir.get(kk);nx.set(d[0],d[1]);if(st===null)st=d[0]});
  let out=null;
  if(st!==null){
   const loop=[];let cur=st,g=0,ok=true;
   while(g++<20000){loop.push(cur);const n2=nx.get(cur);
    if(n2===undefined){ok=false;break}
    if(n2===st)break;
    cur=n2}
   out=(ok&&loop.length>=3)?loop:null;
  }
  if(window.ED_FACE)f.loop=out;
  return out;
 };
 if(window.ED_FACE)F.forEach((f,fi)=>{loopOf(fi)});
 // every boundary ring, not just the one loopOf answers with. A face that surrounds a hole - the
 // collar an extrude leaves round its raised part, the strip an inset leaves round its inner face -
 // has two, and the walk above can only return one of them. A tool that rebuilds such a face from
 // that one ring covers the hole and drops the rest, which tears the surface.
 const loopsOf=fi=>{
  const f=F[fi];if(!f)return [];
  if(f.loops!==undefined)return f.loops;
  const cn=new Map(),dir=new Map();
  f.t.forEach(ti=>{const t=T[ti];for(let k=0;k<3;k++){const a=t.v[k],b=t.v[(k+1)%3],kk=a<b?a+'_'+b:b+'_'+a;
   cn.set(kk,(cn.get(kk)||0)+1);if(!dir.has(kk))dir.set(kk,[a,b])}});
  const nx=new Map();cn.forEach((n,kk)=>{if(n!==1)return;const d=dir.get(kk);nx.set(d[0],d[1])});
  const out=[],seen=new Set();
  nx.forEach((b0,a0)=>{if(seen.has(a0))return;
   const loop=[];let cur=a0,g=0,ok=true;
   while(g++<20000){if(seen.has(cur)){ok=false;break}seen.add(cur);loop.push(cur);
    const n2=nx.get(cur);if(n2===undefined){ok=false;break}if(n2===a0)break;cur=n2}
   if(ok&&loop.length>=3)out.push(loop)});
  if(window.ED_FACE)f.loops=out;
  return out;
 };
 if(window.ED_FACE)F.forEach((f,fi)=>{loopsOf(fi)});
 // The boundary of the union of a bag of triangles, one loop per ring. loopOf keeps a single
 // next-vertex per vertex, so a boundary that passes the same corner twice - an L shaped face, a wall
 // whose outline touches itself - loses one of its two branches and closes early on an outline that
 // only approximates the region its triangles cover. buildOsh refuses a loop like that; a tool that
 // writes a polygon from it does not, and the polygon then covers part of a neighbouring face. Here
 // every boundary edge keeps its own direction and is walked once, so a corner may belong to two
 // rings, and a bag whose union is several pieces answers with one loop per piece.
 const unionLoops=tis=>{
  const cn=new Map(),dir=new Map();
  (tis||[]).forEach(ti=>{const t=T[ti];if(!t)return;
   for(let k=0;k<3;k++){const a=t.v[k],b=t.v[(k+1)%3],kk=a<b?a+'_'+b:b+'_'+a;
    cn.set(kk,(cn.get(kk)||0)+1);if(!dir.has(kk))dir.set(kk,[a,b])}});
  const out=new Map();
  cn.forEach((n,kk)=>{if(n!==1)return;const d=dir.get(kk);if(!d)return;
   let arr=out.get(d[0]);if(!arr){arr=[];out.set(d[0],arr)}arr.push(d[1])});
  const used=new Set(),loops=[];
  out.forEach((arr,a)=>{arr.forEach(b=>{
   if(used.has(a+'>'+b))return;
   const loop=[a];used.add(a+'>'+b);let cur=b,g=0,ok=false;
   while(g++<200000){
    if(cur===a){ok=true;break}
    loop.push(cur);
    const nx=out.get(cur);let pick=-1;
    if(nx){for(let i=0;i<nx.length;i++){if(!used.has(cur+'>'+nx[i])){pick=i;break}}}
    if(pick<0)break;
    used.add(cur+'>'+nx[pick]);cur=nx[pick];
   }
   if(ok&&loop.length>=3)loops.push(loop);
  })});
  loops.sort((x,y)=>y.length-x.length);
  return loops;
 };
 // ===== the osh layer (behind OSH) =====
 // A polygon mesh over the triangles: a vert is a face corner, an edge is a pair of corners with the
 // one or two faces on its sides, and a face keeps its ordered ring of half-edges. Every tool that
 // needs a face outline or an edge's neighbours reads it here instead of walking triangles, and a
 // tool that builds geometry hands back polygons that are cut to triangles at write-back - the same
 // place the face layer already triangulates. Memory only: the mesh on disk stays triangles.
 const buildOsh=()=>{
  const OV=[],ovmap=new Map(),OF=[],OE=[],oemap=new Map(),HE=[],triFace=new Array(T.length).fill(-1),
   faceOf=new Array(F.length).fill(-1);
  F.forEach((f,fi)=>{
   const loop=loopOf(fi);
   if(!loop)return;                       // a face the boundary walk cannot close stays out of the layer
   // A face can have two boundary rings - the border strip an inset leaves around its inner face is a
   // ring with a hole - and the boundary walk answers with only one of them. A ring that does not
   // cover every boundary edge of the face is not that face's outline, so the face stays out of the
   // layer rather than claiming a ring that is half of it.
   {
    const cnt=new Map();
    f.t.forEach(ti=>{const t=T[ti];for(let k=0;k<3;k++){const a=t.v[k],b=t.v[(k+1)%3],kk=a<b?a+'_'+b:b+'_'+a;cnt.set(kk,(cnt.get(kk)||0)+1)}});
    let nb=0;cnt.forEach(n=>{if(n===1)nb++});
    if(loop.length!==nb)return;
    for(let i=0;i<loop.length;i++){
     const a=loop[i],b=loop[(i+1)%loop.length];
     if((cnt.get(a<b?a+'_'+b:b+'_'+a)||0)!==1)return;
    }
   }
   const ring=[];
   loop.forEach(vi=>{let oi=ovmap.get(vi);
    if(oi===undefined){oi=OV.length;OV.push({v:vi});ovmap.set(vi,oi)}
    ring.push(oi)});
   const face={v:ring,e:[],h0:HE.length,n:f.n.clone(),tri:fi};
   faceOf[fi]=OF.length;
   f.t.forEach(ti=>{triFace[ti]=OF.length});
   for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],k=a<b?a+'_'+b:b+'_'+a;
    let ei=oemap.get(k);
    if(ei===undefined){ei=OE.length;OE.push({a,b,f0:OF.length,f1:-1,he0:-1,he1:-1});oemap.set(k,ei)}
    const e=OE[ei],h=HE.length;
    if(e.f0!==OF.length){if(e.f1<0)e.f1=OF.length;else(e.extra=e.extra||[]).push(OF.length)}
    HE.push({v:a,e:ei,f:OF.length,next:0,prev:0,twin:-1});
    if(e.he0<0)e.he0=h;else if(e.he1<0)e.he1=h;else(e.extraHe=e.extraHe||[]).push(h);
    face.e.push(ei);
   }
   OF.push(face);
  });
  OF.forEach(f=>{const n=f.v.length;
   for(let i=0;i<n;i++){const h=f.h0+i;HE[h].next=f.h0+(i+1)%n;HE[h].prev=f.h0+(i-1+n)%n}});
  OE.forEach(e=>{if(e.he0>=0&&e.he1>=0){HE[e.he0].twin=e.he1;HE[e.he1].twin=e.he0}});
  const orphan=[];for(let i=0;i<V.length;i++)if(!ovmap.has(i))orphan.push(i);
  // a corner pair to its edge, so a caller that holds two core vert ids (the edit tools do) can find
  // the layer's edge without scanning
  const ekey=new Map();
  OE.forEach((e,i)=>{const A=OV[e.a].v,B=OV[e.b].v;ekey.set(A<B?A+'_'+B:B+'_'+A,i)});
  return {V:OV,E:OE,F:OF,HE,triFace,faceOf,orphan,vmap:ovmap,ekey};
 };
 const osh=window.OSH?buildOsh():null;
 pickWarmLater();
 return {meshes:ms,V,E:E2,F,T,fOf,vf,ve,emap:emap2,loopOf,loopsOf,unionLoops,osh,oshMake:buildOsh};
}

function discTex(){
 const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');
 x.beginPath();x.arc(32,32,26,0,7);x.fillStyle='#fff';x.fill();
 x.lineWidth=5;x.strokeStyle='rgba(0,0,0,.55)';x.stroke();
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
const DISC=discTex();

function clearRoot(){if(root&&root.parent)root.parent.remove(root);root=null;pV=lE=fF=null;}
function paintBase(){
 clearRoot();
 root=new THREE.Group();root.renderOrder=9;
 const vg=new THREE.BufferGeometry();
 vg.setAttribute('position',new THREE.Float32BufferAttribute(core.V.flatMap(v=>[v.p.x,v.p.y,v.p.z]),3));
 vg.setAttribute('color',new THREE.Float32BufferAttribute(new Array(core.V.length*3).fill(1),3));
 pV=new THREE.Points(vg,new THREE.PointsMaterial({size:9,sizeAttenuation:false,map:DISC,color:0xffffff,vertexColors:true,transparent:true,depthTest:false,depthWrite:false}));
 pV.renderOrder=10;
 const eg=new THREE.BufferGeometry();const ep=[];
 core.E.forEach(e=>{const a=core.V[e.a].p,b=core.V[e.b].p;ep.push(a.x,a.y,a.z,b.x,b.y,b.z)});
 eg.setAttribute('position',new THREE.Float32BufferAttribute(ep,3));
 eg.setAttribute('color',new THREE.Float32BufferAttribute(new Array(ep.length).fill(1),3));
 lE=new THREE.LineSegments(eg,new THREE.LineBasicMaterial({color:0xffffff,vertexColors:true,transparent:true,opacity:.8,depthTest:false,depthWrite:false}));
 lE.renderOrder=10;
 root.add(lE);root.add(pV);
 (typeof S!=='undefined'&&S?S:mesh).add(root);
 /* harness hook: the overlay's parent scene and its two objects, so a test can read them */
 try{ window.__kubeScene=S||null; window.__kubeRoot=root; window.__kubeMesh=mesh }catch(e){}
 paintSel();
}
// the pull handle: an arrow standing on the face's own axis. A face that points at the camera has
// almost no screen direction, so a bare drag on it is refused; this is the path that still works
// there. It reuses the drag's own mapping so the two gestures agree to the millimetre.
// linear always-recording history. The state of a model is its meshes' own buffers plus the seam
// set and the face selection, so a state is a clone of exactly that, kept on the object itself
// (userData.edHist) so it survives leaving edit mode and coming back to the model later.
var hist={list:[],i:-1,cap:40,hold:false,btnU:null,btnR:null};
var hndEl=null,hndStalkEl=null,hndBaseEl=null,hnd=null,hndTool='extrude',hndPend=null;
// one handle, one gesture: a tool declares how screen pixels become its own parameter, so adding a
// tool is adding a line here and never a branch inside the drag. extrude is wired; inset, scale and
// bevel get their begin/slide the day those tools grow one, and their map is already written.
let hndScaleSnap=null,hndBvTap=null,hndBvWidth=null;
// the point a scale or a rotation turns about, when something outside this file sets one: the scale
// gesture used to work the selection's own centre out every time it began, and that centre lives in
// this closure, so nothing on the lab's side could offer a different one. null means "work it out as
// before", so every existing path behaves exactly as it did.
let pivotOverride=null;
var HND_TOOLS={
 extrude:{label:'سحب',p:'extrude',begin:()=>extrudeSel(),slide:()=>extrudeSlide(),
  map:(dx,c)=>dx/Math.max(40,c.px||180)*c.diag},
 inset:{label:'إنسِت',p:'inset',begin:null,slide:null,
  map:(dx,c)=>Math.abs(dx)/Math.max(40,c.px||180)*c.diag},
 scale:{label:'حجم',p:'hndscale',begin:()=>hndScaleBegin(),slide:()=>hndScaleSlide(),
  map:(dx)=>Math.max(.1,1+dx/220)},
 bevel:{label:'شطف',p:'hndbevel',begin:()=>hndBvTap?hndBvTap():false,slide:()=>hndBvWidth?hndBvWidth(pGet('hndbevel')):false,
  map:(dx,c)=>Math.max(0,dx/Math.max(40,c.px||180)*c.diag)}
};
// scale: the same drag distance as the extrude, read as a factor about the selection's own centre.
// The start positions are kept so every move scales the original, never the last frame.
function hndScaleBegin(){
 if(!on||!core)return false;
 // whatever is actually selected, not what the mode says: with the automatic type on, a tapped face
 // lives in selF while mode is still 'v', and selVerts() would answer with nothing
 const vs=hndSelVerts();if(!vs.length)return false;
 const c=pivotOverride?pivotOverride.clone():new THREE.Vector3();
 if(!pivotOverride){vs.forEach(i=>c.add(core.V[i].p));c.multiplyScalar(1/vs.length)}
 hndScaleSnap={c:c,vs:vs.map(i=>({i:i,p:core.V[i].p.clone()}))};
 return true;
}
function edgeBisector(ei){
 const E0=core&&core.E[ei];if(!E0)return null;
 const ns=[];
 (E0.t||[]).forEach(ti=>{const fi=core.fOf[ti];const F0=core.F[fi];if(F0&&F0.n)ns.push(F0.n.clone())});
 if(!ns.length)return null;
 const a=new THREE.Vector3();ns.forEach(n=>a.add(n));
 if(a.lengthSq()<1e-9)return null;
 a.normalize();
 let nx=0,ny=-1,px=0;
 try{const p0=core.V[E0.a].p.clone();const s0=scr(p0),s1=scr(p0.clone().add(a.clone().multiplyScalar(0.05)));
  const L=Math.hypot(s1.x-s0.x,s1.y-s0.y);px=L;
  if(L>0.5){nx=(s1.x-s0.x)/L;ny=(s1.y-s0.y)/L}}catch(e){}
 let dot=1;try{const vd=cam.getWorldDirection(new THREE.Vector3());dot=Math.abs(a.dot(vd))}catch(e){}
 return {axis:'n',sign:1,nx:nx,ny:ny,px:px,dir:a,dot:dot};
}
function hndSelVerts(){
 const s=new Set();
 selV.forEach(i=>s.add(i));
 selE.forEach(ei=>{const e=core.E[ei];if(e){s.add(e.a);s.add(e.b)}});
 selF.forEach(fi=>{const F0=core.F[fi];if(!F0)return;F0.t.forEach(ti=>{const t=core.T[ti];if(!t)return;t.v.forEach(v=>s.add(v))})});
 return [...s];
}
function hndScaleSlide(){
 // the menu arms the handle, so the drag skips begin(): the first slide takes the start positions itself
 if(!hndScaleSnap&&!hndScaleBegin())return false;
 if(!hndScaleSnap||!core)return false;
 const raw=pGet('hndscale');const k=(raw==null?1:+raw);
 hndScaleSnap.vs.forEach(o=>{const v=core.V[o.i];if(!v)return;
  v.p.copy(hndScaleSnap.c).addScaledVector(o.p.clone().sub(hndScaleSnap.c),k)});
 syncGeom(hndScaleSnap.vs.map(o=>o.i),false);
 refreshOverlay();hud();
 return true;
}
function hndFaceCentre(fi){
 const F0=core&&core.F[fi];if(!F0)return null;
 const c=new THREE.Vector3();let k=0;
 F0.t.forEach(ti=>{const t=core.T[ti];if(!t)return;t.v.forEach(vi=>{const v=core.V[vi];if(v){c.add(v.p);k++}})});
 return k?c.multiplyScalar(1/k):null;
}
/* gen 48: no handle in the DOM unless it is showing, and a window over it takes it away at 0ms */
var hndTick=null;
function hndMount(){
 if(!hndEl)return;
 if(!hndTick){hndTick=setInterval(function(){try{if(!hnd)hndPaint();if(selF.size)paintFaceBorder()}catch(e){}},150)}
 if(!hndStalkEl.isConnected)document.body.appendChild(hndStalkEl);
 if(!hndBaseEl.isConnected)document.body.appendChild(hndBaseEl);
 if(!hndEl.isConnected)document.body.appendChild(hndEl);
}
function hndUnmount(){
 if(!hndEl)return;
 hndEl.classList.remove('on','drag');hndStalkEl.classList.remove('on');hndBaseEl.classList.remove('on');
 try{ hndEl.remove();hndStalkEl.remove();hndBaseEl.remove() }catch(e){}
}
function hndWinOpen(){
 try{
  const w=document.querySelectorAll('#kv-window-props,section.kv-win');
  for(let i=0;i<w.length;i++){const st=getComputedStyle(w[i]);if(st.display!=='none'&&st.visibility!=='hidden'&&st.opacity!=='0')return true}
 }catch(e){}
 return false
}
function hndPaint(){
 // m18: the pull arrow is gone for good. Nothing is drawn on or near the model: the arm made mistakes
 // and was in the way, so it never mounts again. A face pointing straight at the camera, the one case
 // the arrow existed for, is dragged with the finger's vertical travel instead (see the drag arm).
 hndUnmount();return;
 /* eslint-disable no-unreachable -- the pull arrow is retired for good (see above): this handle can
    never mount, and the owner chose to keep the code rather than delete it. */
 if(!hndEl){
  hndEl=document.createElement('div');hndEl.id='ed-hnd';
  hndEl.innerHTML='<svg viewBox="0 0 24 24" width="27" height="27"><path d="M12 2.6 L18 10.2 L13.7 10.2 L13.7 21.4 L10.3 21.4 L10.3 10.2 L6 10.2 Z" fill="currentColor"/></svg>';
  hndStalkEl=document.createElement('div');hndStalkEl.id='ed-hndl';document.body.appendChild(hndStalkEl);
  hndBaseEl=document.createElement('div');hndBaseEl.id='ed-hndb';document.body.appendChild(hndBaseEl);
  document.body.appendChild(hndEl);
  hndEl.addEventListener('pointerdown',hndDown);
  window.addEventListener('pointermove',hndMove,true);
  window.addEventListener('pointerup',hndUp,true);
  window.addEventListener('pointercancel',hndUp,true);
 }
 const edgeMode=!!(selE.size===1&&selF.size===0);
 if(!on||!core||(selF.size!==1&&!edgeMode&&!hnd)||hndWinOpen()){hndUnmount();return}
 hndMount();
 let fi=-1,ax=null,c=null;
 if(edgeMode){
  const ei=selE.values().next().value,E0=core.E[ei];
  if(E0){c=core.V[E0.a].p.clone().add(core.V[E0.b].p).multiplyScalar(.5);ax=edgeBisector(ei)}
 }else{
  fi=selF.values().next().value;
  ax=faceDragAxis(fi);
  c=hndFaceCentre(fi);
 }
 if(!ax||!c){hndEl.classList.remove('on');hndStalkEl.classList.remove('on');hndBaseEl.classList.remove('on');return}
 const s0=scr(c);
 // on exactly the faces whose bare drag is refused, the arrow stands up from the face and an upward
 // pull means outward; everywhere else it lies on the face's own axis and the pull follows it.
 // Tied to the same constant as the refusal so the two can never disagree about a face.
 const fixed=!(ax.dot<=DRAG_DOT_MAX);
 const nx=fixed?0:ax.nx, ny=fixed?-1:ax.ny;
 hndEl.dataset.nx=nx;hndEl.dataset.ny=ny;hndEl.dataset.fi=fi;
 hndEl.dataset.axis=ax.axis;hndEl.dataset.dot=ax.dot.toFixed(3);hndEl.dataset.fixed=fixed?'1':'0';
 // stand clear of the face: the handle sits just outside the face's own silhouette along the pull
 // direction, so it never hides behind a corner dot or inside the face the finger is aiming at
 let L=46;
 try{const lp=faceLoopPts(fi);
  if(lp&&lp.length){let mx=0;lp.forEach(q=>{const d=(q.x-s0.x)*nx+(q.y-s0.y)*ny;if(d>mx)mx=d});L=Math.max(44,Math.min(104,mx+24))}}catch(err){}
 // keep it inside the canvas: a small model near the top edge would otherwise put the arrow on the
 // toolbar row, where it looks like part of the tool strip instead of part of the model
 let hx=s0.x+nx*L, hy=s0.y+ny*L;
 try{const cr=document.getElementById('c').getBoundingClientRect();
  hx=Math.max(cr.left+18,Math.min(cr.right-18,hx));
  hy=Math.max(cr.top+18,Math.min(cr.bottom-18,hy));
  // the toolbars float over the canvas, so a canvas-inset clamp is not enough: step down until the
  // point is really over the canvas, otherwise the arrow reads as another tool button
  const ok=p2=>{const el=document.elementFromPoint(hx,p2);return !el||el.id==='c'||el.id==='ed-hnd'};
  let g=0;while(g++<60){if(ok(hy)&&ok(hy-16))break;hy=Math.min(cr.bottom-18,hy+6);}
 }catch(err){}
 hndEl.style.left=Math.round(hx)+'px';
 hndEl.style.top=Math.round(hy)+'px';
 // the stalk is what ties the arrow to the face: it starts on the face's own centre and ends under
 // the head, so the arrow reads as that face's handle instead of a floating button
 const ddx=hx-s0.x, ddy=hy-s0.y, dl=Math.hypot(ddx,ddy);
 hndBaseEl.style.left=Math.round(s0.x)+'px';
 hndBaseEl.style.top=Math.round(s0.y)+'px';
 hndStalkEl.style.left=Math.round(s0.x)+'px';
 hndStalkEl.style.top=Math.round(s0.y-1)+'px';
 hndStalkEl.style.width=Math.max(0,Math.round(dl-13))+'px';
 hndStalkEl.style.transform='rotate('+(Math.atan2(ddy,ddx)*180/Math.PI).toFixed(1)+'deg)';
 hndStalkEl.classList.add('on');hndBaseEl.classList.add('on');
 hndEl.style.transform='translate(-50%,-50%) rotate('+Math.round(Math.atan2(ny,nx)*180/Math.PI+90)+'deg)';
 hndEl.classList.toggle('blocked',!!(hnd&&hnd.blocked));
 hndEl.classList.add('on');
}
// the chain he described: pick a tool, pull the handle, release, and the tool list is back on the same
// face without a re-tap. It runs after the commit, so the face it opens on is the one the tool left.
/* eslint-enable no-unreachable */
function selMenuBack(){
 if(!on||!core||selF.size!==1)return false;
 try{
  const fi=selF.values().next().value;
  const c=hndFaceCentre(fi);if(!c)return false;
  const s0=scr(c);
  selMenu(Math.round(s0.x),Math.round(s0.y),'f');
  return true;
 }catch(e){return false}
}
function hndTipClear(){try{const tp=document.querySelector('#ed-tip');if(tp)tp.classList.remove('on')}catch(err){}}
function faceLoopPts(fi){
 if(!core||!core.loopOf)return null;
 const l=core.loopOf(fi);if(!l||!l.length)return null;
 return l.map(vi=>{const v=core.V[vi];return v?scr(v.p):null}).filter(Boolean);
}
function hndDown(e){
 if(!on||!hndEl)return;
 e.preventDefault();e.stopPropagation();
 hnd={id:e.pointerId,x0:e.clientX,y0:e.clientY,nx:+hndEl.dataset.nx,ny:+hndEl.dataset.ny,
  fixed:hndEl.dataset.fixed==='1',axis:hndEl.dataset.axis,dot:+hndEl.dataset.dot,
  fi:+hndEl.dataset.fi,started:0,tri0:0,diag:0,last:null,blocked:null,armed:!!hndPend&&hndPend===hndTool};
 try{hndEl.setPointerCapture(e.pointerId)}catch(err){}
 try{hndEl.classList.add('drag')}catch(err){}
}
function hndMove(e){
 if(!hnd||e.pointerId!==hnd.id)return;
 e.preventDefault();e.stopPropagation();
 const dx=(e.clientX-hnd.x0)*hnd.nx+(e.clientY-hnd.y0)*hnd.ny;
 const T=HND_TOOLS[hndTool]||HND_TOOLS.extrude;
 if(!hnd.started){
  if(Math.abs(dx)<4)return;
  hnd.tri0=core.T.length;hnd.diag=selDiag();
  hist.hold=true;
  if(!hnd.armed){
   if(!T.begin){hnd=null;hndPaint();return}
   if(!T.begin()){hnd=null;hndPaint();return}
  }
  hnd.started=1;
  hndTipClear();
  console.log('HNDSTART tool='+hndTool+' axis='+hnd.axis+' dot='+hnd.dot.toFixed(3)+' fixed='+(hnd.fixed?1:0));
 }
 const diag=hnd.diag||0.01;
 let m=T.map(dx,{diag:diag,px:(exSnap&&exSnap.px)||180});
 if(hndTool!=='scale')m=Math.max(-0.9*diag,Math.min(0.9*diag,m));
 pSet(T.p,m);pSync();
 if(T.slide)T.slide();
 const f0=selF.values().next().value;
 const dir=f0!==undefined&&core.F[f0]?core.F[f0].n:null;
 const why=(T.p==='extrude'||T.p==='inset')?faceDragGuard(hnd.tri0,dir,m):null;
 if(why){restoreSnap();pSet('extrude',null);pSync();edTipMsg(why);hnd.blocked=why;hnd.last=null;
  console.log('HNDGUARD '+why)}
 else{hnd.blocked=null;hnd.last=m;hndTipClear();if(T.p){edNumShow(T.p);edNumPaint()}}
 hndPaint();
}
function hndUp(e){
 if(!hnd||e.pointerId!==hnd.id)return;
 // a scale only wrote positions during the drag: normals and bounds land once, here
 if(hndTool==='scale'&&hndScaleSnap){try{syncGeom(hndScaleSnap.vs.map(o=>o.i),true)}catch(err){}hndScaleSnap=null}
 hnd=null;hndPend=null;hist.hold=false;histCommit();
 try{hndEl.classList.remove('drag')}catch(err){}
 hndPaint();
 selMenuBack();
}
/* The viewport draws on demand: R.render(S,cam) runs inside the app's draw(), and nothing redraws
 just because an object was added to the scene. The edit markers were in the scene the whole time and
 simply off the canvas until a gesture asked for a frame (measured at 366x784: 0 marker pixels after
 entering edit, 18378 after a 4px drag). Every change to the overlay ends in paintSel, so the frame
 request lives here, coalesced to at most one per frame. */
var edFramePend=false;
function edFrame(){
 if(edFramePend)return; edFramePend=true;
 const run=function(){edFramePend=false;try{if(typeof draw==='function')draw()}catch(e){}};
 try{requestAnimationFrame(run)}catch(e){run()}
}
/* gen 48: the selected face carries its own 2px border in the mode colour on top of the 20% tint.
   WebGL lines are 1px whatever width you ask for, so the border is a ribbon laid inside the face whose
   width is 2 CSS px converted to world units at the face's own depth - recomputed, so it holds when the
   camera zooms. */
var bF=null;
function paintFaceBorder(){
 if(!root)return;
 if(bF){root.remove(bF);try{bF.geometry.dispose()}catch(e){}bF=null}
 if(!selF.size||!core||!core.loopOf)return;
 const pos=[];
 const nrm=new THREE.Vector3(),e1=new THREE.Vector3(),e2=new THREE.Vector3();
 selF.forEach(fi=>{
  const loop=core.loopOf(fi);if(!loop||loop.length<3)return;
  const P=loop.map(vi=>core.V[vi]?core.V[vi].p:null).filter(Boolean);
  if(P.length<3)return;
  const cc=new THREE.Vector3();P.forEach(q=>cc.add(q));cc.multiplyScalar(1/P.length);
  nrm.set(0,0,0);
  for(let i=0;i<P.length;i++){
   const a=P[i],b=P[(i+1)%P.length],d=P[(i+2)%P.length];
   e1.subVectors(b,a);e2.subVectors(d,b);
   nrm.add(new THREE.Vector3().crossVectors(e1,e2));
  }
  if(nrm.lengthSq()<1e-14)return;
  nrm.normalize();
  /* the width is per edge, from that edge's own screen length: averaging over the loop mixes a
     foreshortened edge with a square-on one and the band came out ~3.3px on the square-on edge
     (measured 2026-12-09). Per edge it is 2 CSS px on every side, which is what the document asks. */
  for(let i=0;i<P.length;i++){
   const a=P[i],b=P[(i+1)%P.length];
   const wd=a.distanceTo(b);
   if(wd<1e-6)continue;
   const sa=scr(a),sb=scr(b);if(!sa||!sb)continue;
   const ppu=Math.hypot(sb.x-sa.x,sb.y-sa.y)/wd;
   if(!(ppu>0))continue;
   const w=2/ppu;
   const mid=new THREE.Vector3().addVectors(a,b).multiplyScalar(.5);
   const inw=new THREE.Vector3().subVectors(cc,mid);
   inw.addScaledVector(nrm,-inw.dot(nrm));
   if(inw.lengthSq()<1e-14)continue;
   inw.normalize().multiplyScalar(w);
   const a2=new THREE.Vector3().addVectors(a,inw),b2=new THREE.Vector3().addVectors(b,inw);
   pos.push(a.x,a.y,a.z,b.x,b.y,b.z,b2.x,b2.y,b2.z, a.x,a.y,a.z,b2.x,b2.y,b2.z,a2.x,a2.y,a2.z);
  }
 });
 if(!pos.length)return;
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 bF=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:COL.sel,side:THREE.DoubleSide,depthTest:false,depthWrite:false,transparent:true,opacity:1}));
 bF.renderOrder=12;root.add(bF);
}
// a marked edge has to read over the selection's own border: the border is a ribbon at renderOrder 12,
// so the marks are their own lines above it, in their own colours, and the selection still wins the
// pixels it should (a marked edge that is also selected is drawn in the selection colour).
var mL=null;
function paintMarks(){
 if(!root)return;
 if(mL){try{root.remove(mL);mL.geometry.dispose()}catch(e){}mL=null}
 if(!core||(!sharps.size&&!seams.size))return;
 /* A mark is stored as the pair of points it runs between, and a cut splits the edge under it: the
    old pair then names no edge of the body any more. Those dead pairs stayed in the sets for good -
    measured on a cube, twelve seams carried through three rounds of subdivide and one full mark of
    every edge left the seam set holding 952 pairs for a body of 768 edges. The draw already walked
    every edge, so the sets are pruned to the edges that exist here, where the cost is already paid. */
 {
  const live=new Set();
  core.E.forEach(e=>{const A=core.V[e.a],B=core.V[e.b];if(A&&B)live.add(skey(A.p,B.p))});
  if(live.size){seams.forEach(k=>{if(!live.has(k))seams.delete(k)});
   sharps.forEach(k=>{if(!live.has(k))sharps.delete(k)})}
 }
 const pos=[],col=[];
 const cSharp=new THREE.Color(0xFFD479),cSeam=new THREE.Color(0x3DDC84);
 const push=(a,b,c)=>{pos.push(a.x,a.y,a.z,b.x,b.y,b.z);for(let i=0;i<2;i++)col.push(c.r,c.g,c.b)};
 core.E.forEach(e=>{const A=core.V[e.a],B=core.V[e.b];if(!A||!B)return;
  const k=skey(A.p,B.p);
  // a seam is the stronger mark: it changes how the mesh is built, so it owns the pixel when an edge
  // carries both, and the toast is what tells him the other one is there too
  if(seams.has(k))push(A.p,B.p,cSeam);
  else if(sharps.has(k))push(A.p,B.p,cSharp)});
 if(!pos.length)return;
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
 mL=new THREE.LineSegments(g,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:1,depthTest:false,depthWrite:false}));
 mL.renderOrder=13;root.add(mL);
}
function paintSel(){
 if(!root)return;
 const cb=new THREE.Color(COL.base),cs=new THREE.Color(COL.sel);
 if(pV&&pV.geometry.attributes.color){const a=pV.geometry.attributes.color;
  for(let i=0;i<core.V.length;i++){const c=selV.has(i)?cs:cb;a.setXYZ(i,c.r,c.g,c.b)}a.needsUpdate=true}
 if(lE&&lE.geometry.attributes.color){const a=lE.geometry.attributes.color;let k=0;
  // three marks can land on one edge, so the order is the priority: selected, then seam, then sharp
  const cSeam=new THREE.Color(0x3DDC84),cSharp=new THREE.Color(0xFFD479);
  core.E.forEach((e,i)=>{const A=core.V[e.a],B=core.V[e.b];
   const key=(A&&B)?skey(A.p,B.p):'';
   let c=cb;
   if(key&&sharps.has(key))c=cSharp;
   if(key&&seams.has(key))c=cSeam;
   if(selE.has(i))c=cs;
   for(let j=0;j<2;j++){a.setXYZ(k++,c.r,c.g,c.b)}});a.needsUpdate=true}
 if(fF){root.remove(fF);fF.geometry.dispose();fF=null}
 if(selF.size){
  const a=[];
  selF.forEach(fi=>{const F0=core.F[fi];if(!F0)return;F0.t.forEach(ti=>{const t=core.T[ti];if(!t)return;t.v.forEach(vi=>{const p=core.V[vi].p;a.push(p.x,p.y,p.z)})})});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));
  fF=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:COL.sel,transparent:true,opacity:.2,side:THREE.DoubleSide,depthTest:false,depthWrite:false}));
  fF.renderOrder=11;root.add(fF);
 }
 // the button says what it will actually do: with faces selected it cuts the border of the selection
 // only, because cutting inside a face needs a grid fill that is not shipped yet
 hndPaint();
 const sb=document.getElementById('ed-sd');
 if(sb){const fOnly=!selE.size&&selF.size>0;
  sb.textContent=fOnly?'تقسيم الحدود':'تقسيم';
  sb.title=fOnly?'Subdivide: حواف حدود الوش المختار بس - جوه الوش محتاج grid fill ولسه مش موجود':'Subdivide: قسّم الحواف المختارة (القطع = عدد النقط في كل حرف)';}
 paintFaceBorder();
 try{paintMarks()}catch(e){}
 edFrame();
}
function clearSel(){selV.clear();selE.clear();selF.clear();paintSel();hud()}

function scr(p){const r=document.getElementById('c').getBoundingClientRect();
 const v=p.clone().project(cam);
 return {x:(v.x*.5+.5)*r.width+r.left,y:(-v.y*.5+.5)*r.height+r.top,z:v.z};}
// the canvas rectangle is read once per pick, not once per point: scr() asks the page for it on every
// call, which is a layout read inside the loop
function projIn(r,p){const v=p.clone().project(cam);
 return {x:(v.x*.5+.5)*r.width+r.left,y:(-v.y*.5+.5)*r.height+r.top}}
/* A tap has to find the nearest point and the nearest edge, and the old way projected every point and
   every edge of the body to do it: measured on a 6,146-point, 12,288-edge body, a tap cost about 35 ms
   and the raycast was only a few of those milliseconds. This is a uniform grid over the screen, built
   once and reused while the camera, the canvas and the geometry stay put. Cell size is the pick
   tolerance, so the disc a tap can reach is always inside the 3x3 block of cells around it - no
   candidate is missed, and the work per tap is the handful of points in those cells instead of the
   whole body. Any camera move, any geometry write, any rebuild of core throws it away.
   Measured on that same body: a tap went from about 35 ms to about 1 ms, and the picked point and edge
   came back identical to the full scan at every point tested (the test hook is edApi.pickIdx(false)). */
let pickIdx=null;
function pickKey(tol){
 const r=document.getElementById('c').getBoundingClientRect();
 return [tol,r.left,r.top,r.width,r.height].join(',')+'|'+
  cam.matrixWorld.elements.join(',')+'|'+cam.projectionMatrix.elements.join(',');
}
// the index is only used when it is finished and still true. It is never built inside a tap: a tap
// with no index does the scan it always did, and the grid is filled in idle slices after it. One
// slice at a time, a few milliseconds each, so the page never stalls long enough to feel - a single
// 100 ms build on a 12,288-edge body was a visible hitch right after the first tap on a new view.
function pickIndexReady(tol){
 const key=pickKey(tol);
 return (pickIdx&&pickIdx.core===core&&pickIdx.stamp===geomStamp&&pickIdx.key===key)?pickIdx:null;
}
let pickBuild=null;
/* A write to the geometry throws the grid away, and a grid that is only ever built from inside a tap
   means the first tap after every edit pays the whole scan. So the rebuild is asked for at the write
   instead: one idle callback, which starts the same sliced fill the tap would have started, a few
   hundred milliseconds before the finger comes back. The tap itself still never builds anything. */
let pickWarmAsk=0;
function pickWarmLater(){
 if(pickWarmAsk)return;
 pickWarmAsk=1;
 const go=()=>{pickWarmAsk=0;
  try{
   if(!core||!document.getElementById('c'))return;
   // the grid is for the point and edge picks; a face pick needs the tree instead
   if((mode==='v'||mode==='e')&&!pickIndexReady(26)&&!pickBuild)pickBuildStart(26);
   try{surfAdj();surfLabel(surfDeg())}catch(e){}
   bvhLater();
  }catch(e){}
 };
 try{if(window.requestIdleCallback)window.requestIdleCallback(go,{timeout:300});else setTimeout(go,16)}catch(e){setTimeout(go,16)}
}
function pickBuildStart(tol){
 const r=document.getElementById('c').getBoundingClientRect();
 const cell=Math.max(8,tol),gw=Math.max(1,Math.ceil(r.width/cell)),gh=Math.max(1,Math.ceil(r.height/cell));
 pickBuild={tol,key:pickKey(tol),rect:r,cell,gw,gh,core,stamp:geomStamp,
  vG:new Array(gw*gh),eG:new Array(gw*gh),vS:new Array(core.V.length),i:0,phase:'v'};
 schedulePickSlice();
}
function schedulePickSlice(){
 // one slice, then a turn for the browser to paint: a 0 ms timeout hands the frame back between
 // slices, where requestIdleCallback only fires when the frame has slack - on a heavy scene that is
 // once every 200 ms, so the same grid took seconds to fill and the tap it was meant to help kept
 // paying the scan. Measured on a 4,096 face body: 24,291 points and 48,538 edges filled in about a
 // second of wall time with no single slice over 6 ms.
 try{setTimeout(pickBuildSlice,0)}catch(e){}
}
function pickBuildSlice(){
 const b=pickBuild;if(!b)return;
 // the world moved while the grid was being filled: drop it, the next tap starts again
 if(b.core!==core||b.stamp!==geomStamp||b.key!==pickKey(b.tol)){pickBuild=null;return}
 const t0=performance.now();
 window.__pickSlices=(window.__pickSlices||0)+1;
 const cellOf=(x,y)=>{
  let gx=Math.floor((x-b.rect.left)/b.cell),gy=Math.floor((y-b.rect.top)/b.cell);
  gx=gx<0?0:(gx>=b.gw?b.gw-1:gx);gy=gy<0?0:(gy>=b.gh?b.gh-1:gy);
  return gy*b.gw+gx;
 };
 if(b.phase==='v'){
  const ok=core.osh?i=>core.osh.vmap.has(i):null;
  while(b.i<core.V.length&&performance.now()-t0<4){
   const i=b.i++,s=projIn(b.rect,core.V[i].p);b.vS[i]=s;
   if(ok&&!ok(i))continue;
   if(s.x<b.rect.left-b.cell||s.y<b.rect.top-b.cell||s.x>b.rect.right+b.cell||s.y>b.rect.bottom+b.cell)continue;
   const k=cellOf(s.x,s.y);(b.vG[k]||(b.vG[k]=[])).push(i);
  }
  const spent=performance.now()-t0;
 if(spent>(window.__pickSliceMax||0))window.__pickSliceMax=+spent.toFixed(2);
 if(b.i>=core.V.length){b.phase='e';b.i=0}
 }else{
  while(b.i<core.E.length&&performance.now()-t0<4){
   const i=b.i++,e=core.E[i];if(!e)continue;
   const a=b.vS[e.a],c=b.vS[e.b];if(!a||!c)continue;
   const L=Math.hypot(c.x-a.x,c.y-a.y),n=Math.max(1,Math.ceil(L/(b.cell*.5))),seen=new Set();
   for(let k=0;k<=n;k++){
    const t=n?k/n:0,cc=cellOf(a.x+(c.x-a.x)*t,a.y+(c.y-a.y)*t);
    if(seen.has(cc))continue;seen.add(cc);(b.eG[cc]||(b.eG[cc]=[])).push(i);
   }
  }
  if(b.i>=core.E.length){
   const spent2=performance.now()-t0;
   if(spent2>(window.__pickSliceMax||0))window.__pickSliceMax=+spent2.toFixed(2);
   pickIdx={core:b.core,stamp:b.stamp,key:b.key,tol:b.tol,cell:b.cell,gw:b.gw,gh:b.gh,
    vG:b.vG,eG:b.eG,vS:b.vS,rect:b.rect};
   pickBuild=null;return;
  }
 }
 schedulePickSlice();
}
let pickIdxOff=false;
function nearCells(idx,x,y){
 const out=[];
 const gx=Math.floor((x-idx.rect.left)/idx.cell),gy=Math.floor((y-idx.rect.top)/idx.cell);
 for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
  const cx=gx+dx,cy=gy+dy;
  if(cx<0||cy<0||cx>=idx.gw||cy>=idx.gh)continue;
  out.push(cy*idx.gw+cx);
 }
 return out;
}
function pickVertex(x,y,tol){
 let best=-1,bd=(tol===undefined?26:tol);
 if(!pickIdxOff){
  const idx=pickIndexReady(bd);
  if(idx){
   nearCells(idx,x,y).forEach(k=>{
    const list=idx.vG[k];if(!list)return;
    for(let j=0;j<list.length;j++){const i=list[j],s=idx.vS[i];
     const d=Math.hypot(s.x-x,s.y-y);if(d<bd){bd=d;best=i}}
   });
   return best;
  }
  if(!pickBuild)pickBuildStart(bd);
 }
 const r=document.getElementById('c').getBoundingClientRect();
 // a triangle-fan centre is a vertex the core carries but no face uses as a corner, so with the layer
 // built it is not something a tap can land on: the nearest real corner wins instead
 const ok=core.osh?i=>core.osh.vmap.has(i):null;
 core.V.forEach((v,i)=>{if(ok&&!ok(i))return;const s=projIn(r,v.p);const d=Math.hypot(s.x-x,s.y-y);if(d<bd){bd=d;best=i}});
 return best;
}
function pickEdge(x,y,tol){
 let best=-1,bd=(tol===undefined?26:tol);
 if(!pickIdxOff){
  const idx=pickIndexReady(bd);
  if(idx){
   nearCells(idx,x,y).forEach(k=>{
    const list=idx.eG[k];if(!list)return;
    for(let j=0;j<list.length;j++){
     const i=list[j],e=core.E[i];if(!e)continue;
     const a=idx.vS[e.a],b=idx.vS[e.b];if(!a||!b)continue;
     const dx=b.x-a.x,dy=b.y-a.y,L=dx*dx+dy*dy;
     let t=L?((x-a.x)*dx+(y-a.y)*dy)/L:0;t=Math.max(0,Math.min(1,t));
     const d=Math.hypot(x-(a.x+dx*t),y-(a.y+dy*t));if(d<bd){bd=d;best=i}
    }
   });
   return best;
  }
  if(!pickBuild)pickBuildStart(bd);
 }
 const r=document.getElementById('c').getBoundingClientRect();
 core.E.forEach((e,i)=>{const a=projIn(r,core.V[e.a].p),b=projIn(r,core.V[e.b].p);
  const dx=b.x-a.x,dy=b.y-a.y,L=dx*dx+dy*dy;let t=L?((x-a.x)*dx+(y-a.y)*dy)/L:0;t=Math.max(0,Math.min(1,t));
  const d=Math.hypot(x-(a.x+dx*t),y-(a.y+dy*t));if(d<bd){bd=d;best=i}});
 return best;
}
// mesh and triangle index to the core's triangle, built once per core: the old path scanned every
// triangle of the body for each hit, which on a heavy model is a second full walk after the raycast
let triMap=null;
function triIndex(m,g){
 if(!triMap||triMap.core!==core){const by=new Map();
  core.T.forEach((t,ti)=>{let a=by.get(t.m);if(!a){a=[];by.set(t.m,a)}a[t.g]=ti});
  triMap={core,by}}
 const a=triMap.by.get(m);if(!a)return -1;const ti=a[g];return ti===undefined?-1:ti;
}
function pickFace(x,y){
 const r=document.getElementById('c').getBoundingClientRect();
 ray.setFromCamera(new THREE.Vector2((x-r.left)/r.width*2-1,-((y-r.top)/r.height)*2+1),cam);
 if(BVH){let missing=false;
  core.meshes.forEach(m=>{if(m.geometry&&!m.geometry.boundsTree)missing=true});
  if(missing)bvhLater()}
 const hits=ray.intersectObjects(core.meshes,false);
 for(const h of hits){if(h.faceIndex==null)continue;
  const ti=triIndex(h.object,h.faceIndex);
  if(ti>=0)return core.fOf[ti]}
 return -1;
}
function tapAt(x,y){
 if(window.__menuTapAt&&performance.now()-window.__menuTapAt<350)return;
 if(boolArm){boolTap(x,y);return}
 if(selAuto)return tapAuto(x,y);
 if(mode==='v'){const i=pickVertex(x,y);if(i<0){clearSel();return}selV.has(i)?selV.delete(i):selV.add(i);paintSel();hud();return}
 if(mode==='e'){const i=pickEdge(x,y);if(i<0){clearSel();return}selE.has(i)?selE.delete(i):selE.add(i);paintSel();hud();return}
 const i=pickFace(x,y);if(i<0){clearSel();return}
 // m27: a tap is one face. The old order took the whole flat surface first and left the single face
 // for a second tap, so on a subdivided body the first tap on a face selected four of them: nine taps
 // on the grid, zero of them one face. Now the tap is the face under the finger, and the surface is
 // one tap further - tapping the face that is already selected widens it to its coplanar neighbours,
 // and a tap inside a widened surface narrows back to the face under the finger.
 const sfc=surfaceFaces(i,surfDeg());
 if(selF.size>1&&selF.has(i)){selF.clear();selF.add(i);lastSurf={face:i}}
 else if(selF.size===1&&selF.has(i)){
  if(sfc.length>1){selF.clear();sfc.forEach(f=>selF.add(f));lastSurf={face:i}}
  else selF.clear();
 }else{selF.clear();selF.add(i);lastSurf={face:i}}
 edNumShow('surfang');
 paintSel();hud();
}

// ---- selection as a touch action: box, circle, linked, inverse ----
// Karim: «التحديد لمسة والتطبيق يعرف انت لمست ايه». A tap already picks what is under the finger. These
// are the other three gestures a hand expects: drag a rectangle, paint with a circle, and two one-press
// growth moves. None of them is a mode the page has to stay in - the box is one gesture and it is over,
// the circle stays armed until its chip is pressed again, so a second area is one more drag and no menu.
let selTool='',selDrag=null,selBoxEl=null,selCircEl=null;
const SEL_BRUSH=44;   // circle radius in px: a fingertip, not a mouse cursor

// The kind a gesture works on. With auto-pick on, a gesture takes faces: it is the coarsest unit the
// editor can act on, and a box that quietly selected four vertices would look like nothing happened.
function selKindNow(){return selAuto?'f':(mode==='e'?'e':mode==='f'?'f':'v')}
// The chip row has to say what the selection is. With auto-pick on the mode variable keeps its old value
// while a face is selected, and the row then claims «نقطة» over a selected face.
function selMark(k){if(mode!==k)mode=k;try{paintBar()}catch(e){}}
function faceScreenC(fi){
 const l=(core&&core.loopOf&&core.loopOf(fi))||[];if(!l.length)return null;
 const c=new THREE.Vector3();l.forEach(vi=>{if(core.V[vi])c.add(core.V[vi].p)});
 c.multiplyScalar(1/l.length);return scr(c);
}
function selRect(x0,y0,x1,y1){return{x0:Math.min(x0,x1),x1:Math.max(x0,x1),y0:Math.min(y0,y1),y1:Math.max(y0,y1)}}
function inBox(r,s){return !!s&&s.x>=r.x0&&s.x<=r.x1&&s.y>=r.y0&&s.y<=r.y1}
function selApplyBox(r,add,k){
 if(!core)return 0;
 if(!add){selV.clear();selE.clear();selF.clear()}
 let n=0;
 if(k==='v')core.V.forEach((v,i)=>{if(inBox(r,scr(v.p))){selV.add(i);n++}});
 else if(k==='e')core.E.forEach((e,i)=>{const a=core.V[e.a],b=core.V[e.b];
  if(a&&b&&inBox(r,scr(a.p))&&inBox(r,scr(b.p))){selE.add(i);n++}});
 else core.F.forEach((f,i)=>{if(inBox(r,faceScreenC(i))){selF.add(i);n++}});
 selMark(k);paintSel();hud();return n;
}
// A brush takes what it touches. For an edge that means any part of it under the circle, not only its
// middle: a long edge whose centre is outside the brush is still under the finger at one end.
function selApplyCircle(cx,cy,rad,add,k){
 if(!core)return 0;
 if(!add){selV.clear();selE.clear();selF.clear()}
 const R=rad*rad;let n=0;
 const near=s=>!!s&&((s.x-cx)*(s.x-cx)+(s.y-cy)*(s.y-cy))<=R;
 if(k==='v')core.V.forEach((v,i)=>{if(near(scr(v.p))){selV.add(i);n++}});
 else if(k==='e')core.E.forEach((e,i)=>{const a=core.V[e.a],b=core.V[e.b];if(!a||!b)return;
  const p=scr(a.p),q=scr(b.p);
  if(near(p)||near(q)||segD(cx,cy,p,q)<=rad){selE.add(i);n++}});
 else core.F.forEach((f,i)=>{if(near(faceScreenC(i))){selF.add(i);n++}});
 selMark(k);paintSel();hud();return n;
}
// Blender's Ctrl+L: everything connected to what is selected, through the edges, and nothing else.
// The mesh is walked as one graph, so a welded body comes back whole and a separate part stays out.
// Select linked, on the half-edge layer: the faces reachable from the selection across shared edges,
// with a seam stopping the walk, because a seam is a real border in the face layer and the selection
// has to agree with the mark. The old version unioned every edge's two ends, so two faces that only
// meet at a corner came out linked, and a seam had no effect at all: on a closed body it answered the
// whole body whatever was marked. It stays as the fallback for a mesh the layer does not cover.
function selLinked(){
 if(!core)return 0;
 const km=selKindNow();
 const o=core.osh;
 if(o&&o.F.length){
  const seeds=new Set();
  selF.forEach(fi=>{const i=o.faceOf[fi];if(i>=0)seeds.add(i)});
  selE.forEach(ei=>{const e=core.E[ei];if(!e)return;const oei=oshEdgeOfCorePair(e.a,e.b);
   if(oei<0)return;const E0=o.E[oei];if(E0.f0>=0)seeds.add(E0.f0);if(E0.f1>=0)seeds.add(E0.f1)});
  selV.forEach(vi=>{(core.vf[vi]||[]).forEach(ti=>{const fi=core.fOf[ti];const i=o.faceOf[fi];if(i>=0)seeds.add(i)})});
  if(!seeds.size){try{if(window.toast)toast('اختار حاجة الأول، وبعدها «متصل»')}catch(e){}return 0}
  const seamOf=oei=>{const E0=o.E[oei];if(!E0)return false;
   const va=core.V[o.V[E0.a].v],vb=core.V[o.V[E0.b].v];
   return !!(va&&vb&&seams.has(skey(va.p,vb.p)))};
  const seen=new Set(seeds),q=[...seeds];
  while(q.length){const f=o.F[q.pop()];if(!f)continue;
   for(let i=0;i<f.e.length;i++){const oei=f.e[i];if(seamOf(oei))continue;
    const E0=o.E[oei];[E0.f0,E0.f1].forEach(nf=>{if(nf>=0&&!seen.has(nf)){seen.add(nf);q.push(nf)}})}}
  const faceList=[];seen.forEach(i=>{const cf=o.F[i]&&o.F[i].tri;if(cf>=0&&cf!==undefined)faceList.push(cf)});
  let n=0;
  if(km==='f'){faceList.forEach(fi=>{if(!selF.has(fi)){selF.add(fi);n++}})}
  else if(km==='v'){const vs=new Set();
   faceList.forEach(fi=>{(core.loopOf(fi)||[]).forEach(v=>vs.add(v))});
   vs.forEach(v=>{if(!selV.has(v)){selV.add(v);n++}})}
  else{const es=new Set();
   seen.forEach(i=>{const f=o.F[i];if(!f)return;f.e.forEach(oei=>{const ce=oshCoreEdge(oei);if(ce>=0)es.add(ce)})});
   es.forEach(ei=>{if(!selE.has(ei)){selE.add(ei);n++}})}
  selMark(km);paintSel();hud();
  try{if(window.toast)toast('متصل · '+n+' '+selKindName(km))}catch(e){}
  return n;
 }
 const par=new Map();core.V.forEach((v,i)=>par.set(i,i));
 const find=v=>{let r=v;while(par.get(r)!==r)r=par.get(r);while(par.get(v)!==r){const n=par.get(v);par.set(v,r);v=n}return r};
 const uni=(a,b)=>{const x=find(a),y=find(b);if(x!==y)par.set(x,y)};
 core.E.forEach(e=>{if(core.V[e.a]&&core.V[e.b])uni(e.a,e.b)});
 const seeds=new Set();
 selV.forEach(v=>{if(core.V[v])seeds.add(find(v))});
 selE.forEach(i=>{const e=core.E[i];if(e)seeds.add(find(e.a))});
 selF.forEach(fi=>{(core.loopOf(fi)||[]).forEach(v=>{if(core.V[v])seeds.add(find(v))})});
 if(!seeds.size){try{if(window.toast)toast('اختار حاجة الأول، وبعدها «متصل»')}catch(e){}return 0}
 const k=selKindNow();let n=0;
 if(k==='v'){core.V.forEach((v,i)=>{if(seeds.has(find(i))){selV.add(i);n++}})}
 else if(k==='e'){core.E.forEach((e,i)=>{if(core.V[e.a]&&seeds.has(find(e.a))){selE.add(i);n++}})}
 else{core.F.forEach((f,i)=>{const l=core.loopOf(i)||[];if(l.length&&seeds.has(find(l[0]))){selF.add(i);n++}})}
 selMark(k);paintSel();hud();
 try{if(window.toast)toast('متصل · '+n+' '+selKindName(k))}catch(e){}
 return n;
}
// Ctrl+I: everything of the current kind that is not selected.
function selInverse(){
 if(!core)return 0;
 const k=selKindNow();let n=0;
 if(k==='v')core.V.forEach((v,i)=>{if(selV.has(i))selV.delete(i);else{selV.add(i);n++}});
 else if(k==='e')core.E.forEach((e,i)=>{if(selE.has(i))selE.delete(i);else{selE.add(i);n++}});
 else core.F.forEach((f,i)=>{if(selF.has(i))selF.delete(i);else{selF.add(i);n++}});
 selMark(k);paintSel();hud();
 try{if(window.toast)toast('اعكس · '+n+' '+selKindName(k))}catch(e){}
 return n;
}
function selKindName(k){return k==='v'?'نقطة':k==='e'?'ضلع':'وش'}
// the gesture's own mark on the screen: the same accent the app uses for a live control, dashed so it
// reads as "this is a drag", never as a panel
function selOverlay(kind){
 if(kind==='box'){
  if(!selBoxEl){selBoxEl=document.createElement('div');selBoxEl.id='ed-selbox';
   selBoxEl.style.cssText='position:fixed;z-index:9000;pointer-events:none;display:none;border:1.5px dashed #4CC9F0;background:rgba(76,201,240,.10);border-radius:8px';
   document.body.appendChild(selBoxEl)}
  return selBoxEl;
 }
 if(!selCircEl){selCircEl=document.createElement('div');selCircEl.id='ed-selcirc';
  selCircEl.style.cssText='position:fixed;z-index:9000;pointer-events:none;display:none;border:1.5px dashed #4CC9F0;background:rgba(76,201,240,.10);border-radius:50%';
  document.body.appendChild(selCircEl)}
 return selCircEl;
}
function selDragPaint(x,y){
 if(!selDrag)return;
 if(selDrag.tool==='box'){
  const r=selRect(selDrag.x0,selDrag.y0,x,y),el=selOverlay('box');
  el.style.display='block';el.style.left=r.x0+'px';el.style.top=r.y0+'px';
  el.style.width=(r.x1-r.x0)+'px';el.style.height=(r.y1-r.y0)+'px';
 }else{
  const el=selOverlay('circle');
  el.style.display='block';el.style.left=(x-SEL_BRUSH)+'px';el.style.top=(y-SEL_BRUSH)+'px';
  el.style.width=el.style.height=(SEL_BRUSH*2)+'px';
 }
}
function selDragEnd(){if(selBoxEl)selBoxEl.style.display='none';if(selCircEl)selCircEl.style.display='none'}
function selArm(k){selTool=(selTool===k)?'':k;selArmPaint();if(!selTool)selDragEnd()}
function selArmPaint(){
 ['box','circle'].forEach(k=>{const b=document.getElementById('ed-sel-'+k);if(b)b.classList.toggle('on',selTool===k)});
}

// ---- step 2: normals, flip, sharp, seam ----
// What "the selected edges" means for a mark: the edges themselves when edges are selected, and every
// edge of the selected faces when faces are. Marking edges one by one is not something a finger can
// do, and the edges of what is selected is the only reading that never answers "nothing to mark".
// ---- the half-edge layer as the answer for edge identity ----
// The rest of the editor holds an edge as an index into core.E, and the half-edge layer holds it as a
// pair of face corners. These two read one from the other, so a tool can ask "which edge is this?" in
// constant time instead of walking every edge of the body (the old edgeIndexOf below did exactly that,
// once per boundary edge, which is O(boundary x edges) on a real model).
function oshCoreEdge(oei){
 const o=core&&core.osh;if(!o)return -1;
 const e=o.E[oei];if(!e)return -1;
 const A=o.V[e.a].v,B=o.V[e.b].v;
 const ei=core.emap.get(A<B?A+'_'+B:B+'_'+A);
 return ei===undefined?-1:ei;
}
function oshEdgeOfCorePair(a,b){
 const o=core&&core.osh;if(!o)return -1;
 const k=a<b?a+'_'+b:b+'_'+a;
 const ei=o.ekey.get(k);
 return ei===undefined?-1:ei;
}
function edgeIndexOf(a,b){
 const o=core&&core.osh;
 if(o){const k=a<b?a+'_'+b:b+'_'+a;const ei=core.emap.get(k);return ei===undefined?-1:ei}
 for(let i=0;i<core.E.length;i++){const e=core.E[i];if((e.a===a&&e.b===b)||(e.a===b&&e.b===a))return i}
 return -1;
}
function selEdgeList(){
 const out=[];
 if(selE.size){selE.forEach(i=>out.push(i));return out}
 if(!selF.size)return out;
 const o=core.osh,seen=new Set();
 if(o&&o.F.length){
  let covered=true;
  selF.forEach(fi=>{if(o.faceOf[fi]<0)covered=false});
  if(covered){
   // every edge of the selected faces, the inside ones too: on a whole-body selection the border is
   // empty, and a press that answers "nothing to mark" on a full selection reads as a broken tool
   selF.forEach(fi=>{
    const f=o.F[o.faceOf[fi]];
    f.e.forEach(oei=>{const ce=oshCoreEdge(oei);if(ce>=0&&!seen.has(ce)){seen.add(ce);out.push(ce)}});
   });
   return out;
  }
 }
 const cnt=new Map(),dirE=new Map();
 selF.forEach(fi=>{const F0=core.F[fi];if(!F0)return;
  F0.t.forEach(ti=>{const t=core.T[ti];if(!t)return;
   for(let k=0;k<3;k++){const a=t.v[k],b=t.v[(k+1)%3],kk=a<b?a+'_'+b:b+'_'+a;
    cnt.set(kk,(cnt.get(kk)||0)+1);if(!dirE.has(kk))dirE.set(kk,[a,b])}})});
 // every edge of the selected faces, the inside ones too: on a whole-body selection the border is
 // empty, and a press that answers "nothing to mark" on a full selection reads as a broken tool
 dirE.forEach((d,kk)=>{const ei=edgeIndexOf(d[0],d[1]);if(ei>=0)out.push(ei)});
 return out;
}
// a mark is a toggle over the whole run: if any of the edges is unmarked the press marks them all,
// otherwise it takes them all off. One press never leaves half a border marked.
function markSharp(){
 if(!core)return 0;
 const list=selEdgeList();
 if(!list.length){try{if(window.toast)toast('اختار ضلع أو وش الأول')}catch(e){}return 0}
 const on=list.some(i=>{const e=core.E[i];return e&&!sharps.has(skey(core.V[e.a].p,core.V[e.b].p))});
 list.forEach(i=>{const e=core.E[i];if(!e)return;const k=skey(core.V[e.a].p,core.V[e.b].p);on?sharps.add(k):sharps.delete(k)});
 paintSel();
 try{if(window.toast)toast((on?'حاد · ':'شال حاد · ')+list.length+' ضلع')}catch(e){}
 return list.length;
}
// the seams are the mesh's own: they stop the coplanar merge, so a marked border is a real edge in the
// face layer, and they are written on the object so they survive leaving and re-entering the editor.
function persistSeams(){
 try{
  if(!obj||!core)return;
  const out=[];
  core.E.forEach(e=>{const a=core.V[e.a],b=core.V[e.b];if(!a||!b)return;
   if(seams.has(skey(a.p,b.p)))out.push([a.p.x,a.p.y,a.p.z,b.p.x,b.p.y,b.p.z])});
  obj.userData.edSeams=out;
 }catch(e){}
}
function markSeam(){
 if(!core)return 0;
 const list=selEdgeList();
 if(!list.length){try{if(window.toast)toast('اختار ضلع أو وش الأول')}catch(e){}return 0}
 const on=list.some(i=>{const e=core.E[i];return e&&!seams.has(skey(core.V[e.a].p,core.V[e.b].p))});
 list.forEach(i=>{const e=core.E[i];if(!e)return;const k=skey(core.V[e.a].p,core.V[e.b].p);on?seams.add(k):seams.delete(k)});
 persistSeams();
 paintSel();
 try{if(window.toast)toast((on?'خياط · ':'شال خياط · ')+list.length+' ضلع')}catch(e){}
 return list.length;
}
// Flip turns the surface inside out on the selected faces: the winding of every triangle under them is
// reversed and the normals recomputed, which is what makes a face that shaded backwards shade right.
function flipSel(){
 if(!core)return 0;
 const faces=selF.size?[...selF]:core.F.map((f,i)=>i);
 let n=0;
 faces.forEach(fi=>{const F0=core.F[fi];if(!F0)return;
  F0.t.forEach(ti=>{const t=core.T[ti];if(!t||!t.m)return;const g=t.m.geometry;if(!g)return;
   if(g.index){const I=g.index.array,base=t.g*3;const tmp=I[base+1];I[base+1]=I[base+2];I[base+2]=tmp;g.index.needsUpdate=true;n++}
   else{const P=g.attributes.position;if(!P)return;const base=t.g*3;
    ['position','normal'].forEach(k=>{const A=g.attributes[k];if(!A)return;const arr=A.array,sz=A.itemSize;
     for(let c=0;c<sz;c++){const i1=(base+1)*sz+c,i2=(base+2)*sz+c;const tmp=arr[i1];arr[i1]=arr[i2];arr[i2]=tmp}
     A.needsUpdate=true});
    n++}
  })});
 if(!n)return 0;
 core.meshes.forEach(m=>{try{m.geometry.computeVertexNormals()}catch(e){}});
 bvhClear(core.meshes);
 const kV=[...selV],kE=[...selE],kF=[...selF];
 core=buildCore(core.meshes);
 selV.clear();kV.forEach(i=>{if(core.V[i])selV.add(i)});
 selE.clear();kE.forEach(i=>{if(core.E[i])selE.add(i)});
 selF.clear();kF.forEach(i=>{if(core.F[i])selF.add(i)});
 paintBase();hud();
 try{if(window.toast)toast('اقلب · '+faces.length+' وش')}catch(e){}
 return faces.length;
}
// the normals are drawn, not stored: one short line out of every face's centre along the face's own
// normal, at 45% of the mesh's average edge, so the picture reads the same on a cube and on a car.
let nL=null,normalsOn=false;
function normalsPaint(){
 if(!root)return;
 if(nL){try{root.remove(nL);nL.geometry.dispose()}catch(e){}nL=null}
 if(!normalsOn||!core)return;
 let len=0,cc=0;
 core.E.forEach(e=>{const a=core.V[e.a],b=core.V[e.b];if(!a||!b)return;len+=a.p.distanceTo(b.p);cc++});
 const L=(cc?len/cc:1)*0.45;
 const pos=[];
 core.F.forEach(f=>{
  const c=new THREE.Vector3();let k=0;
  f.t.forEach(ti=>{const t=core.T[ti];if(!t)return;t.v.forEach(vi=>{const v=core.V[vi];if(v){c.add(v.p);k++}})});
  if(!k)return;c.multiplyScalar(1/k);
  const n=f.n.clone().normalize();
  pos.push(c.x,c.y,c.z,c.x+n.x*L,c.y+n.y*L,c.z+n.z*L);
 });
 if(!pos.length)return;
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 nL=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0x4CC9F0,transparent:true,opacity:.95,depthTest:false,depthWrite:false}));
 nL.renderOrder=14;root.add(nL);
}
function normalsToggle(){normalsOn=!normalsOn;normalsPaint();edFrame();return normalsOn}
function normalsShown(){return normalsOn}

// ---- selection first: the tap decides the kind, then one menu offers what applies to it ----
// The kind comes from what is under the finger (edge first, then face). Vertices are deliberately
// not picked here: no operation in the editor asks for a vertex selection, so a tap that lands near
// a corner still means the face or the edge behind it. The v/e/f buttons still exist and still work:
// pressing one turns this off and gives back exactly the old behaviour.
const SEL_ETOL=12;
// m24: a corner is a target of its own. The auto-pick used to skip vertices entirely, so a tap on a
// dot selected the edge behind it and a vertex could only be selected by pressing the dot button
// first. This is the radius a tap has to land inside, measured from the vertex's own screen point.
const SEL_VTOL=12;
// Karim: «التحديد لمسة والتطبيق يعرف انت لمست ايه» - a tap inside the dot's own radius is the dot.
// It is not compared against the edge behind it: near a corner the edge runs through the vertex, so
// the edge always measures closer and the vertex would never win.
const SEL_MENU={
 f:[['سحب',()=>{hndTool='extrude';hndPend='extrude';hist.hold=true;return extrudeSel()}],['سحب ⊥',()=>extrudeNormalSel()],['سحب فردي',()=>extrudeIndivSel()],
    ['إنسِت',()=>{hndTool='inset';return insetSel()}],
    ['حجم',()=>{hndTool='scale';hndPend='scale';hist.hold=true;pSet('hndscale',1);pSync();edNumShow('hndscale');edNumPaint();return true}],['إنسِت منطقة',()=>insetRegion()],['إنسِت فردي',()=>insetEach()],
    ['شطف',()=>{hndTool='bevel';hndPend='bevel';hist.hold=true;return hndBvTap?hndBvTap():false}],
    ['فتحة',()=>holeSel()],['دوبان',()=>dissolveFaces()],['حذف وش',()=>deleteSel('f')],['تقسيم',()=>subdivideSel()]],
 e:[['شطف',()=>{hndTool='bevel';hndPend='bevel';hist.hold=true;return hndBvTap?hndBvTap():false}],['حلقة',()=>loopCutSel()],['سلايد الحلقة',()=>loopSlide()],
    ['طيّة',()=>creaseSel()],['حذف ضلع',()=>deleteSel('e')],['تقسيم',()=>subdivideSel()]],
 b:[['دمج',()=>mergeByDistance()],['تناظر',()=>symmetrizeSel()]],
};
const SEL_TITLE={f:'الوش',e:'الضلع',b:'الجسم'};
let smRoot=null;
function hideSelMenu(){if(smEl)smEl.style.display='none'}
function selMenu(x,y,kind){
 const items=SEL_MENU[kind];if(!items)return;
 // the page's sheet adopts any new child of body that holds a button and then flattens it
 // (position:static!important, 44px rows), so the column lives in a shadow root: the sheet's
 // observer cannot see these buttons and its rules cannot reach them
 if(!smEl||!smEl.isConnected){
  smEl=document.createElement('div');smEl.id='ed-selm';
  smEl.style.cssText='position:fixed;z-index:9500;display:none;left:0;top:0;width:0;height:0';
  document.body.appendChild(smEl);
  smRoot=smEl.attachShadow({mode:'open'});
  smRoot.innerHTML='<style>'
   +'.m{width:max-content;min-width:150px;max-width:210px;padding:6px;border-radius:12px;background:rgba(18,22,30,.96);border:1px solid rgba(255,255,255,.16);box-shadow:0 10px 26px rgba(0,0,0,.45);font:12px/1.2 system-ui,sans-serif;color:#eef3fa;direction:rtl}'
   +'.h{display:flex;align-items:center;gap:6px;padding:1px 4px 5px}'
   +'.m.two{display:grid;grid-template-columns:1fr 1fr;gap:3px;width:max-content;min-width:236px;max-width:252px}'
   +'.m.two .h{grid-column:1/-1}'
   +'.h span{opacity:.55;font-size:10px}'
   +'button{display:block;width:100%;min-height:0;height:auto;margin:2px 0;padding:7px 9px;border-radius:8px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.06);color:inherit;font:inherit;cursor:pointer;text-align:right}'
   +'button.dz{display:inline-block;width:auto;margin:0 0 0 auto;padding:2px 7px;border-radius:999px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);font-size:10px}'
   +'</style><div class="m"></div>';
 }
 if(smEl.parentElement!==document.body)document.body.appendChild(smEl);
 const box=smRoot.querySelector('.m');
 /* rebuilding the column on every call replaced the very button the finger was on: the touchstart
    landed on it, the node was gone by touchend, and the click fell through to the canvas. The content
    is only rebuilt when it would actually differ; otherwise the same nodes are just repositioned. */
 const smSig=kind+'|'+items.length+'|'+selV.size+'|'+selE.size+'|'+selF.size;
 if(!(smEl.dataset.sig===smSig&&box.childElementCount)){
  smEl.dataset.sig=smSig;
  box.innerHTML='';box.style.maxHeight='';box.style.overflowY='';
 // a long column on a phone covers the model it belongs to, so a long list lays out in two columns
 box.className='m'+(items.length>6?' two':'');
 const head=document.createElement('div');head.className='h';
 const lab=document.createElement('span');lab.textContent=SEL_TITLE[kind]+(items.length?' · '+items.length:'');head.appendChild(lab);
 // only while something is selected: with nothing selected there is nothing to deselect
 if(selV.size||selE.size||selF.size){
  const dz=document.createElement('button');dz.className='dz';dz.textContent='إلغاء التحديد';dz.dataset.op='إلغاء التحديد';
  dz.onclick=function(){window.__menuTapAt=performance.now();clearSel();hideSelMenu()};
  head.appendChild(dz);
 }
 box.appendChild(head);
 items.forEach(function(pair){
  const b=document.createElement('button');
  b.textContent=pair[0];b.dataset.op=pair[0];
  // the tap that pressed this button also reaches the canvas (the page listens for the touch on the
  // document, not on the menu), which selected whatever sat under the sheet and re-opened it. The stamp
  // makes tapAt ignore that one gesture, so the sheet really closes after an operation.
  b.onclick=function(){window.__menuTapAt=performance.now();hideSelMenu();
   // the operation re-opens the sheet on the face it left, which is the chain the app was built with:
   // pick a tool, use it, and the tool list is back on the same face without a second tap.
   try{pair[1]()}catch(e){if(window.alert)alert('فشل: '+((e&&e.message)||e))} };
  box.appendChild(b);
 });
 }
 smEl.style.display='block';
 smEl.style.left='0px';smEl.style.top='0px';
 // the sheet is a fixed panel at z-index 70 and would cover anything under it, so the column stays
 // above its top edge and opens upward when it does not fit below the finger
 // the bar itself sits at z-index 9001 and the sheet below it, so the column is kept above both
 let lim=window.innerHeight-6;
 ['ed-bar','rs-sheet'].forEach(function(id){
  const e=document.getElementById(id);if(!e)return;
  const r=e.getBoundingClientRect();if(r.height>0&&r.top>60&&r.top<lim)lim=r.top-6;
 });
 let r=box.getBoundingClientRect(),w=r.width,h=r.height;
 if(h>lim-12){box.style.maxHeight=(lim-12)+'px';box.style.overflowY='auto';r=box.getBoundingClientRect();w=r.width;h=r.height}
 let top=y+14;
 if(top+h>lim)top=y-14-h;
 if(top<6)top=Math.max(6,lim-h);
 top=Math.max(6,Math.min(top,lim-h));
 // the host must be as wide as the column: with a zero-width box the rtl column hangs off its left edge
 smEl.style.width=Math.round(w)+'px';smEl.style.height=Math.round(h)+'px';
 smEl.style.left=Math.round(Math.max(6,Math.min(window.innerWidth-w-6,x+14)))+'px';
 smEl.style.top=Math.round(top)+'px';
}
function segD(x,y,a,b){const dx=b.x-a.x,dy=b.y-a.y,L=dx*dx+dy*dy;let t=L?((x-a.x)*dx+(y-a.y)*dy)/L:0;t=Math.max(0,Math.min(1,t));return Math.hypot(x-(a.x+dx*t),y-(a.y+dy*t))}
function edgeD(x,y,ei){const e=core.E[ei];return segD(x,y,scr(core.V[e.a].p),scr(core.V[e.b].p))}
function vertexD(x,y,vi){const s=scr(core.V[vi].p);return Math.hypot(s.x-x,s.y-y)}
function faceD(x,y,fi){let d=1e9;core.T.forEach((t,ti)=>{if(core.fOf[ti]!==fi)return;for(let k=0;k<3;k++){const q=segD(x,y,scr(core.V[t.v[k]].p),scr(core.V[t.v[(k+1)%3]].p));if(q<d)d=q}});return d}
// the edge band is a share of the face it eats into, not a fixed 12px: a fixed band leaves almost no
// face to tap on a small object and makes the face edge feel dead on a large one
function edgeWins(x,y,ei,fi){
 const de=edgeD(x,y,ei);
 if(fi<0)return de<=SEL_ETOL;
 const df=faceD(x,y,fi);
 // m27: the floor was 5px, and on a small face that is most of the face: a tap 2px inside the rim
 // took the rim edge instead of the surface under the finger. The band is still a share of the face,
 // it just no longer claims more of a small face than the finger is on.
 const tol=Math.max(2,Math.min(SEL_ETOL,df*.5));
 return de<=tol;
}
function tapAuto(x,y){
  if(!core){clearSel();hideSelMenu();return}
 const fi=pickFace(x,y);
 const ei=pickEdge(x,y,SEL_ETOL);
 // m24: the nearest vertex wins when the tap is at least as close to it as to the edge behind it,
 // so tapping a dot selects that dot with no mode button pressed. Away from the corners nothing
 // changes: a tap mid-edge still takes the edge and a tap inside a face still takes the surface.
 const vi=pickVertex(x,y,SEL_VTOL);
 if(vi>=0){
  selE.clear();selF.clear();
  if(selV.has(vi))selV.delete(vi);else selV.add(vi);
  paintSel();hud();hideSelMenu();
  return;
 }
 if(ei>=0&&edgeWins(x,y,ei,fi)){
  selV.clear();selF.clear();
  if(selE.has(ei))selE.delete(ei);else selE.add(ei);
  paintSel();hud();
  if(selE.size)selMenu(x,y,'e');else hideSelMenu();
  return;
 }
 if(fi<0){
  clearSel();hud();
  selMenu(x,y,'b');
  return;
 }
 const sfc=surfaceFaces(fi,surfDeg());
 const whole=sfc.length>1&&selF.size===sfc.length&&sfc.every(f=>selF.has(f));
 selV.clear();selE.clear();selF.clear();
 if(whole)selF.add(fi);else sfc.forEach(f=>selF.add(f));
 lastSurf={face:fi};edNumShow('surfang');
 paintSel();hud();
 selMenu(x,y,'f');
}
window.addEventListener('pointerdown',function(e){
 // the column lives in a shadow root, so a press on one of its buttons arrives here with e.target
 // pointing at a node the host does not contain: the sheet was closed before the finger came up and the
 // click landed on the canvas behind it. The composed path is the only honest answer to "was this
 // press inside the sheet".
 if(smEl&&smEl.style.display!=='none'){
  const path=(e.composedPath&&e.composedPath())||[];
  if(path.indexOf(smEl)>=0){
   // the press is on one of the sheet's own buttons: stamp it so the canvas does not treat the release
   // as a tap on the model. Without the stamp the canvas re-picked at that point, moved the sheet out
   // from under the finger, and the click never reached the button at all.
   window.__menuTapAt=performance.now();
  }else if(!smEl.contains(e.target))hideSelMenu();
 }
},true);

// ---- knife path: taps place points on the surface, the next press cuts along them ----
// Blender's knife is modal: click a point, click the next, Enter to cut. A phone has no Enter, so
// the button is the mode: first press arms it, taps drop points, second press cuts and disarms.
let kpArm=false,kpPts=[],kpG=null;
function kpPaint(){
 if(kpG&&kpG.parent)kpG.parent.remove(kpG);
 kpG=null;
 const kn=document.getElementById('ed-kn');
 if(kn){kn.classList.toggle('on',kpArm);kn.textContent=kpArm?(kpPts.length?'قص ✓'+kpPts.length:'قص •'):'قص'}
 if(!root||!kpPts.length)return;
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(kpPts.flatMap(p=>[p[0],p[1],p[2]]),3));
 kpG=new THREE.Points(g,new THREE.PointsMaterial({size:12,sizeAttenuation:false,map:DISC,color:0xffa64d,transparent:true,depthTest:false,depthWrite:false}));
 kpG.renderOrder=12;root.add(kpG);
}
function kpHit(x,y){
 const r=document.getElementById('c').getBoundingClientRect();
 ray.setFromCamera(new THREE.Vector2((x-r.left)/r.width*2-1,-((y-r.top)/r.height)*2+1),cam);
 const hits=ray.intersectObjects(core.meshes,false);
 for(const h of hits){if(h.point)return h.point.clone()}
 return null;
}
// Blender's knife snaps a click onto the nearest vertex first, then the nearest edge, and only then
// lets the point sit on the face (editmesh_knife.cc, knife_snap_update_from_ob: it projects every
// vert, every edge and the faces under the cursor and takes the closest one inside its epsilon).
// Ours took the raw raycast point, so a tap six pixels off a corner cut two millimetres away from it -
// the one thing a finger cannot correct. The thresholds are in pixels, so they mean the same thing at
// any zoom, and the order is Blender's: vertex, then edge, then the face itself.
const KPX_V=15,KPX_E=11;
function kpSnap(p){
 if(!core)return p;
 const sp=scr(p);
 if(!isFinite(sp.x)||!isFinite(sp.y))return p;
 let bv=-1,bd=KPX_V*KPX_V;
 core.V.forEach((v,i)=>{const q=scr(v.p);if(!isFinite(q.x))return;
  const d=(q.x-sp.x)*(q.x-sp.x)+(q.y-sp.y)*(q.y-sp.y);if(d<bd){bd=d;bv=i}});
 if(bv>=0)return core.V[bv].p.clone();
 let best=null,bde=KPX_E*KPX_E;
 core.E.forEach(e=>{
  const A=core.V[e.a]&&core.V[e.a].p,B=core.V[e.b]&&core.V[e.b].p;if(!A||!B)return;
  const sa=scr(A),sb=scr(B);if(!isFinite(sa.x)||!isFinite(sb.x))return;
  const ax=sb.x-sa.x,ay=sb.y-sa.y;const L2=ax*ax+ay*ay;if(L2<1e-9)return;
  let t=((sp.x-sa.x)*ax+(sp.y-sa.y)*ay)/L2;t=Math.max(0,Math.min(1,t));
  const qx=sa.x+ax*t,qy=sa.y+ay*t;
  const d=(qx-sp.x)*(qx-sp.x)+(qy-sp.y)*(qy-sp.y);
  if(d<bde){bde=d;best={A,B,t}};
 });
 if(best)return best.A.clone().lerp(best.B,best.t);
 return p;
}
// Two silences made the knife feel dead: a tap that lands past the surface was dropped without a word,
// and the knife button threw a one-point path away the same way. Both now say what happened, in the
// app's own dictionary so the line is translated whole instead of half.
const KP_I18N={"ar":{"الضغطة دي مش على المجسم — دوس على الوش نفسه":"الضغطة دي مش على المجسم — دوس على الوش نفسه","القص محتاج نقطتين على الأقل — النقط اللي كانت متحددة اتلغت":"القص محتاج نقطتين على الأقل — النقط اللي كانت متحددة اتلغت"},
 "en":{"الضغطة دي مش على المجسم — دوس على الوش نفسه":"That tap missed the mesh — tap the face itself","القص محتاج نقطتين على الأقل — النقط اللي كانت متحددة اتلغت":"A cut needs at least two points — the ones you placed were cleared"}};
const knifeI18n=()=>{try{if(window.kuT&&kuT.add)kuT.add(KP_I18N)}catch(e){}};
knifeI18n();
function kpSay(m){
 try{if(window.rsToast)window.rsToast(m)}catch(e){}
 try{if(window.toast)window.toast(m)}catch(e){}
}
function kpTap(x,y){
 const p=kpHit(x,y);
 if(!p){kpSay('الضغطة دي مش على المجسم — دوس على الوش نفسه');return false}
 kpPts.push(kpSnap(p).toArray());kpPaint();return true}
function kpOff(){kpArm=false;kpPts=[];kpPaint()}
function kpApply(){
 const pts=kpPts.slice();
 kpArm=false;kpPts=[];
 let ok=false;try{ok=knifePath(pts)}catch(e){ok=false}
 kpPaint();
 if(!ok&&window.alert)alert('القص محتاج نقطتين على وش واحد أو وشين متجاورين');
 return ok;
}

// ---- one typed value per tool, in metres, remembered across sessions (audit item 1) ----
// Blank means the tool keeps its own automatic value, so nothing that worked before moves.
const PKEY='kk-ed-params';
let PV={};try{PV=JSON.parse(localStorage.getItem(PKEY)||'{}')||{}}catch(e){PV={}}
const pGet=k=>(PV[k]===undefined||PV[k]===null||PV[k]==='')?null:+PV[k];
const pSet=(k,v)=>{if(v===null||v===undefined||v===''||!isFinite(+v))delete PV[k];else PV[k]=+v;try{localStorage.setItem(PKEY,JSON.stringify(PV))}catch(e){}};
const PDEF={hndscale:{t:'حجم',st:.01,min:.1,max:5},hndbevel:{t:'شطف',st:.01,min:.001,max:5},symaxis:{t:'محور',st:1,min:0,max:2},symdir:{t:'جهة',st:2,min:-1,max:1},extrude:{t:'سحب',st:.01,min:-5,max:5},inset:{t:'إنسِت',st:.01,min:.001,max:5},insdepth:{t:'عمق',st:.01,min:-5,max:5},loopcut:{t:'حلقة',st:.05,min:.05,max:.95},loopcuts:{t:'قطعات',st:1,min:1,max:8},merge:{t:'دمج',st:.001,min:.0001,max:.5},spinang:{t:'زاوية اللف',st:15,min:-360,max:360},spinsteps:{t:'خطوات اللف',st:1,min:1,max:32},shadeang:{t:'زاوية',st:5,min:1,max:180},crease:{t:'طيّة',st:.1,min:0,max:1},surfang:{t:'سطح',st:5,min:1,max:180}};
// ---- the bar's one shared number (audit section 6, item 1) ----
// Blender gives every operator its own number in the Adjust Last Operation panel and lets you drag it.
// On a phone a wall of ten boxes is the wrong shape, so the bar has ONE field: its label, step and
// range follow the tool you last ran, and the value it holds is that tool's own remembered number.
// Drag the label to scrub, type in the box to set it exactly, ↺ to go back to the tool's automatic value.
let edNumKey='extrude';
const edNumPaint=()=>{
 if(!bar)return;
 const box=bar.querySelector('#ed-num');if(!box)return;
 box.style.display=edNumKey?'flex':'none';
 if(!edNumKey)return;
 const d=PDEF[edNumKey];
 const lb=bar.querySelector('#ed-num-l');if(lb)lb.textContent=d.t;
 const inp=bar.querySelector('#ed-num-i');
 if(inp){inp.step=String(d.st);inp.min=String(d.min);inp.max=String(d.max);
  const v=pGet(edNumKey);inp.value=v===null?'':String(v)}
};
const edNumShow=k=>{if(k&&PDEF[k]){edNumKey=k;edNumPaint()}};
// ---- how big is the thing being edited ----
// An automatic tool value has to fit the model in front of the user: 0.22 m is a nick on a 2 m wall
// and eats a 30 cm prop. Every automatic number below is a fraction of the selection's own shortest
// side, in metres, so the same tap reads the same on a phone-sized prop and on a room.
let bevWin=null,bvTyping=false;   // the bar's bevel width input, and whether the user is in it
// the selection's own size, used only to turn a pointer's pixel travel into metres: the drag used to send a
// fraction and let the extrude multiply it by the diagonal, which is how two conventions got into the tree
function edSelDiag(){try{let lo=new THREE.Vector3(1e9,1e9,1e9),hi=new THREE.Vector3(-1e9,-1e9,-1e9);
 selF.forEach(fi=>{const F=core.F[fi];if(!F)return;F.t.forEach(ti=>{const t=core.T[ti];if(!t)return;t.v.forEach(vi=>{const q=core.V[vi].p;lo.min(q);hi.max(q)})})});
 const d=lo.distanceTo(hi);return isFinite(d)&&d>1e-6?d:1}catch(e){return 1}}
function edSelAvgEdge(){try{let sum=0,n=0;const seen=new Set();
 selF.forEach(fi=>{const F=core.F[fi];if(!F)return;F.t.forEach(ti=>{const t=core.T[ti];if(!t)return;
  for(let k=0;k<3;k++){const a=t.v[k],b=t.v[(k+1)%3];const key=a<b?a+'_'+b:b+'_'+a;if(seen.has(key))continue;seen.add(key);
   const L=core.V[a].p.distanceTo(core.V[b].p);if(L>1e-9){sum+=L;n++}}})});
 return n&&sum/n>1e-6?sum/n:1}catch(e){return 1}}
// ---- one door for the settings box's draggable fields ----
// The field knows nothing about metres, tools or the selection: it emits the pixel travel of the
// finger and nothing else. Only this file knows how big the thing being edited is, so the travel is
// turned into metres here, per tool, and the tool's own slide function is called. The tool has to be
// armed first (tapping its tile in the strip does that); if it is not, this arms it at the value the
// drag implies, so the first move of a drag is not swallowed.
// The scale is taken once, when the tool is armed: measuring the selection again on every move fed
// the shrinking face back into its own scale, so a steady finger made the ring jump back and forth.
// tools: inset | insetregion | inseteach | extrude | loopcut. Anything else returns false.
function edSlideFromPixels(tool,dx,dy){
 try{
  if(!on||!obj||!core)return false;
  const k=String(tool||'').toLowerCase().replace(/[\s_-]/g,'');
  const px=(sn,def)=>Math.max(40,(sn&&sn.px)||def);
  const d=+dx||0;
  // the value the drag produced goes where a typed value goes, so the box and the tool never disagree
  const post=(key,val,unit)=>{
   try{pSet(key,val)}catch(e){}
   try{if(edNumKey===key){edNumPaint();const inp=document.querySelector('#ed-num-i');if(inp)inp.value=String(+val.toFixed(3))}}catch(e){}
   try{window.KK_LAST_SLIDE={tool:k,key,value:+val.toFixed(4),unit:unit||'m'}}catch(e){}
   // the pill under his finger: a typed value writes it, so a dragged one has to as well. edTipMsg
   // clears the previous fade timer, so calling it on every move keeps the number up for the whole
   // drag instead of vanishing 1.7 s in.
   try{
    const lab={inset:'إنسِت',extrude:'سحب',loopcut:'حلقة'}[key]||key;
    const shown=(unit==='fraction')?val.toFixed(3):((Math.abs(val)>=0.01?val.toFixed(3):val.toFixed(4))+' م');
    // m31: edTipMsg writes #ed-tip, and #ed-tip is placed from #ed-bar's rect. #ed-bar is hidden in v2,
    // so that chip lands at y -40, above the screen, and the number he sees at the bottom of his phone is
    // the app's own toast instead. A dragged value goes to both: rsToast restarts its own fade timer on
    // every call, so the chip stays up for the whole drag and fades 2.6 s after the finger lifts.
    try{if(window.rsToast)window.rsToast(lab+' '+shown)}catch(e){}
    edTipMsg(lab+' '+shown);
   }catch(e){}
   return true;
  };
  // the ring width follows the finger from the value the tool was armed with, and one screen width of
  // travel is one selection width of inset. The old mapping started at 24% and multiplied by the
  // selection size, so 60 px on a one metre face asked for a 0.57 m ring: past the middle, the inner
  // face turns itself inside out and the number and the picture go opposite ways.
  const ringM=sn=>{
   const ref=(sn&&sn.ref)||edSelAvgEdge();
   const m0=(sn&&sn.m0!=null)?sn.m0:ref*0.08;
   const want=m0+ref*(d/px(sn,180));
   return Math.max(.002,Math.min(.45*ref,want));
  };
  if(k==='inset'||k==='insetsel'||k==='insetslide'||k==='insetregion'||k==='insetarea'||k==='inseteach'||k==='insetindiv'||k==='insetindividual'){
   const ref=(inSnap&&inSnap.ref)||edSelAvgEdge();
   const m=ringM(inSnap);
   let ok;
   if(k==='insetregion'||k==='insetarea')ok=insetRegion(m);
   else if(k==='inseteach'||k==='insetindiv'||k==='insetindividual')ok=insetEach(m);
   else if(!inSnap||inObj!==obj){ok=insetSel(m);if(inSnap&&!inSnap.ref)inSnap.ref=ref}
   else ok=insetSlide(m);
   return ok?post('inset',m):false;
  }
  if(k==='extrude'){
   const ref=(exSnap&&exSnap.ref)||edSelDiag();
   const m=ref*Math.max(.01,Math.min(.9,((exSnap&&exSnap.f0!=null)?exSnap.f0:.12)+d/px(exSnap,180)));
   let ok;
   if(!exSnap||exObj!==obj){ok=extrudeSel(m);if(exSnap&&!exSnap.ref)exSnap.ref=ref}
   else ok=extrudeSlide(m);
   return ok?post('extrude',m):false;
  }
  if(k==='loopcut'||k==='loop'){
   const t=Math.max(.05,Math.min(.95,((lcSnap&&lcSnap.t0!=null)?lcSnap.t0:.5)+d/px(lcSnap,140)));
   const ok=(!lcSnap||lcObj!==obj)?loopCutSel(t):loopSlide(t);
   return ok?post('loopcut',t,'fraction'):false;
  }
  return false;
 }catch(e){return false}
}
try{window.edSlideFromPixels=edSlideFromPixels}catch(e){}
// m32: edSlideFromPixels reads dx as the travel since the gesture began and adds it to a base that
// was fixed when the tool ran, so a second gesture restarted from the armed value and the number
// snapped back. A caller that wants each gesture to start where the last one ended calls this on
// pointerdown, before its first move: it moves the base to the value the tool is showing now.
// Nothing calls it unless it wants to, and a page that never calls it computes exactly what it
// computed before (m0 from the snapshot, the .12 and .5 fraction bases, untouched).
function edSlideBegin(tool){
 try{
  if(!on||!obj||!core)return false;
  const k=String(tool||'').toLowerCase().replace(/[\s_-]/g,'');
  if(k==='inset'||k==='insetsel'||k==='insetslide'||k==='insetregion'||k==='insetarea'){
   if(!inSnap||inObj!==obj)return false;
   const cur=pGet('inset');
   if(cur!=null&&isFinite(+cur)){inSnap.m0=+cur;return true}
   return false;
  }
  if(k==='extrude'){
   if(!exSnap||exObj!==obj)return false;
   const ref=exSnap.ref||edSelDiag();
   const cur=pGet('extrude');
   if(cur!=null&&isFinite(+cur)&&ref>0){exSnap.f0=Math.max(.01,Math.min(.9,+cur/ref));return true}
   return false;
  }
  if(k==='loopcut'||k==='loop'){
   if(!lcSnap||lcObj!==obj)return false;
   const cur=pGet('loopcut');
   if(cur!=null&&isFinite(+cur)){lcSnap.t0=Math.max(.05,Math.min(.95,+cur));return true}
   return false;
  }
  return false;
 }catch(e){return false}
}
try{window.edSlideBegin=edSlideBegin}catch(e){}
const edAutoMeters=(frac,floor)=>{
 try{
  const lo=new THREE.Vector3(1e9,1e9,1e9),hi=new THREE.Vector3(-1e9,-1e9,-1e9);let n=0;
  const put=p=>{if(!p)return;lo.min(p);hi.max(p);n++};
  if(selF.size)selF.forEach(fi=>{const F=core.F[fi];if(!F)return;F.t.forEach(ti=>core.T[ti].v.forEach(vi=>put(core.V[vi].p)))});
  if(selE.size)selE.forEach(ei=>{const e=core.E[ei];if(!e)return;put(core.V[e.a].p);put(core.V[e.b].p)});
  if(selV.size)selV.forEach(vi=>{if(core.V[vi])put(core.V[vi].p)});
  if(!n&&core)core.V.forEach(v=>put(v.p));
  if(!n)return floor;
  const ws=new THREE.Vector3(1,1,1);try{if(obj&&obj.getWorldScale)obj.getWorldScale(ws)}catch(e){}
  const sc=Math.max(Math.abs(ws.x),Math.abs(ws.y),Math.abs(ws.z))||1;
  const sz=[(hi.x-lo.x)*sc,(hi.y-lo.y)*sc,(hi.z-lo.z)*sc].filter(v=>v>1e-5);
  const d=sz.length?Math.min.apply(null,sz):0.1;
  return Math.max(floor,+(d*frac).toFixed(4));
 }catch(e){return floor}
};
// ---- say what landed ----
// The bar's field showed "تلقائي" and the viewport changed somewhere off-screen: the tap had no
// receipt. Every automatic inset/extrude/bevel now says its number, and writes it into the field.
const edSay=(label,v)=>{
 const t=(Math.abs(v)>=0.01?v.toFixed(3):v.toFixed(4))+' م';
 const msg=label+' '+t;
 try{if(window.rsToast)return window.rsToast(msg)}catch(e){}
 try{if(window.toast)return window.toast(msg)}catch(e){}
 try{const tp=document.getElementById('ed-tip');if(tp){tp.textContent=msg;tp.classList.add('on');setTimeout(()=>tp.classList.remove('on'),1400)}}catch(e){}
};
const pFlag=(k,def)=>{const v=PV[k];return v===undefined||v===null?def:(+v?1:0)};
const pFlagSet=(k,v)=>{PV[k]=v?1:0;try{localStorage.setItem(PKEY,JSON.stringify(PV))}catch(e){}};
const pSync=()=>{if(!bar)return;bar.querySelectorAll('#ed-params input[data-pk]').forEach(i=>{const v=pGet(i.dataset.pk);i.value=v===null?'':String(v)});edNumPaint()};
// ---- a surface: the connected run of faces whose shared edges bend less than the threshold ----
// Blender's "Select Linked Flat Faces" (editmesh_select.cc, edbm_select_linked_flat_faces_exec 5693) is a
// stack walk: take the face on top of the stack, add every neighbour whose normal is within the limit of
// THAT face's normal, tag it and push it. Same walk here. The limit is a number in the shared field, so it
// is one thing to drag, and a tap on a face is a tap on the whole run.
const SURF_DEF=30;
const surfDeg=()=>{const v=pGet('surfang');return v===null?SURF_DEF:v};
// edges the user marked as a surface boundary. Stored on the object in world space, the same shape as
// edSeams, so they survive a rebuild and a re-entry. Karim's override for the cases the angle gets wrong.
function surfCutSet(){
 const out=new Set();
 try{(obj&&obj.userData&&obj.userData.edSurf||[]).forEach(sg=>{
  out.add(skey(new THREE.Vector3(sg[0],sg[1],sg[2]),new THREE.Vector3(sg[3],sg[4],sg[5])))});}catch(e){}
 return out;
}
// mark (or unmark) the boundary of what is selected now: the edges used by exactly one selected face in
// face mode, or the selected edges in edge mode
function surfMark(){
 if(!core||!obj)return false;
 const cut=obj.userData.edSurf||(obj.userData.edSurf=[]);
 const have=new Set(cut.map(sg=>skey(new THREE.Vector3(sg[0],sg[1],sg[2]),new THREE.Vector3(sg[3],sg[4],sg[5]))));
 const add=[];
 const push=(a,b)=>{const A=core.V[a].p,B=core.V[b].p,k=skey(A,B);
  if(have.has(k))return;have.add(k);add.push([A.x,A.y,A.z,B.x,B.y,B.z])};
 if(selE.size){selE.forEach(ei=>{const e=core.E[ei];if(e)push(e.a,e.b)})}
 else if(selF.size){
  const cnt=new Map(),dir=new Map();
  selF.forEach(fi=>{const loop=loopVerts(fi);if(!loop)return;
   for(let i=0;i<loop.length;i++){const a=loop[i],b=loop[(i+1)%loop.length];const k=a<b?a+'_'+b:b+'_'+a;
    cnt.set(k,(cnt.get(k)||0)+1);dir.set(k,[a,b])}});
  cnt.forEach((n,k)=>{if(n!==1)return;const d=dir.get(k);push(d[0],d[1])});
 }
 if(!add.length){if(cut.length){obj.userData.edSurf=[];return 'clear'}return false}
 add.forEach(sg=>cut.push(sg));
 return add.length;
}
/* The walk asks one question of every edge it crosses - which faces sit on it - and the plain path
   answered it with a fresh Set and a triangle walk per edge: on a 4,096 face body that was 16,384 of
   them, and the walk alone cost 64-88 ms, which is most of a face tap now that the pick itself is
   cheap. The answer belongs to the core, not to the tap, so it is built once per core as a corner-pair
   key to the faces on that edge, and the surface for a face is kept as well, because the counter and
   the selection ask for the same surface a moment after the pick. */
let surfAdjCache=null;
function surfAdj(){
 if(surfAdjCache&&surfAdjCache.core===core)return surfAdjCache.m;
 const m=new Map();
 core.F.forEach((f,fi)=>{
  const loop=loopVerts(fi);if(!loop)return;
  for(let i=0;i<loop.length;i++){
   const a=loop[i],b=loop[(i+1)%loop.length],k=a<b?a+'_'+b:b+'_'+a;
   const at=m.get(k);
   if(at){if(at[at.length-1]!==fi&&at.indexOf(fi)<0)at.push(fi)}else m.set(k,[fi]);
  }
 });
 surfAdjCache={core,m};
 return m;
}
/* One pass over the whole body labels every face with the surface it belongs to at the current angle,
   and a tap is then a lookup. Walking from the tapped face answers the same thing when the body is one
   surface, which is the usual case and the one that hurt: on a 4,096 face body the walk was 64-88 ms
   per tap, and the counter and the selection asked for the same surface again a moment later. The
   label is thrown away by a geometry write, a new core, a new angle, or a change to the marked cuts,
   and the idle warm after a write builds it again before the finger comes back. */
let surfLab=null;
function surfLabel(deg){
 const d=Math.max(.01,Math.min(180,deg===undefined?SURF_DEF:+deg));
 const ck=(obj&&obj.userData&&obj.userData.edSurf)?obj.userData.edSurf.length:0;
 if(surfLab&&surfLab.core===core&&surfLab.stamp===geomStamp&&surfLab.deg===d&&surfLab.cut===ck)return surfLab;
 const lim=Math.cos(d*Math.PI/180);
 const cut=surfCutSet();
 const adj=surfAdj();
 const n=core.F.length,lab=new Int32Array(n).fill(-1),groups=[];
 for(let f0=0;f0<n;f0++){
  if(lab[f0]>=0)continue;
  const gid=groups.length,g=[f0],q=[f0];
  lab[f0]=gid;
  while(q.length){
   const cur=q.pop(),N=core.F[cur]&&core.F[cur].n;if(!N)continue;
   const loop=loopVerts(cur);if(!loop)continue;
   for(let i=0;i<loop.length;i++){
    const a=loop[i],b=loop[(i+1)%loop.length];
    if(cut.size){const A2=core.V[a].p,B2=core.V[b].p;if(cut.has(skey(A2,B2)))continue}
    const nxt=adj.get(a<b?a+'_'+b:b+'_'+a);if(!nxt)continue;
    for(let j=0;j<nxt.length;j++){
     const f2=nxt[j];
     if(lab[f2]>=0)continue;
     const N2=core.F[f2]&&core.F[f2].n;if(!N2)continue;
     if(N.dot(N2)>lim){lab[f2]=gid;g.push(f2);q.push(f2)}
    }
   }
  }
  groups.push(g);
 }
 surfLab={core,stamp:geomStamp,deg:d,cut:ck,lab,groups};
 return surfLab;
}
function surfaceFaces(fi,deg){
 if(!core||!core.F[fi])return [];
 const L=surfLabel(deg),g=L.lab[fi];
 return g<0?[fi]:L.groups[g];
}
// the face the last surface came from, so dragging the threshold re-cuts the same surface live
let lastSurf=null;
function surfFollow(){
 if(!lastSurf||!core)return false;
 const sfc=surfaceFaces(lastSurf.face,surfDeg());
 selF.clear();sfc.forEach(f=>selF.add(f));
 paintSel();hud();
 return true;
}
function hud(){
 const h=document.getElementById('ed-cnt');if(!h)return;
 const n=mode==='v'?selV.size:mode==='e'?selE.size:selF.size;
 // a whole surface under the finger reads as one thing, not as N faces
 if(mode==='f'&&n>1&&lastSurf){
  const sfc=surfaceFaces(lastSurf.face,surfDeg());
  if(sfc.length===n&&sfc.every(f=>selF.has(f))){h.textContent='سطح · '+n+' وش';return}
 }
 h.textContent=(mode==='v'?'رؤوس ':mode==='e'?'أضلاع ':'أوش ')+n;
}
function bar_(){
 if(bar)return bar;
 creaseI18n();
 knifeI18n();
 const st=document.createElement('style');st.textContent=`#ed-bar{position:fixed;left:8px;right:8px;bottom:calc(var(--rsH,122px) + env(safe-area-inset-bottom));z-index:79;display:none;flex-direction:column;gap:5px;direction:rtl;padding:5px;max-height:calc(100dvh - var(--rsH,122px) - 14px);overflow-y:auto;overscroll-behavior:contain;border-radius:14px;background:rgba(10,11,13,.93);border:1px solid rgba(255,255,255,.13);box-shadow:0 6px 22px rgba(0,0,0,.45)}
#ed-bar .row{display:flex;align-items:center;gap:4px;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}
#ed-bar .row::-webkit-scrollbar{display:none}
#ed-bar #ed-params{flex-wrap:wrap;overflow-x:visible;row-gap:4px}
#ed-bar #ed-bvrow{flex-wrap:wrap;overflow-x:visible;row-gap:4px}
/* the pull handle in the design's own language: the panel fill, the panel border, and #DCE4EE for the
   arrow, the stalk and the base dot (it was cyan on near-black, which is the app's palette, not ours) */
/* gen 48: the pull handle wears the edit mode's colour like every other edit tool - a 30x30 circle with
   a 2px #C9A0F0 border over a 20% fill (no solid disc, no white border), a 48x48 invisible touch area
   around it, a 3x91 stem and a 12x12 dot. While dragging the fill goes to 36% and nothing else changes. */
#ed-hnd{position:fixed;left:-99px;top:-99px;width:30px;height:30px;display:none;align-items:center;justify-content:center;border-radius:50%;background:rgba(201,160,240,.20);border:2px solid #C9A0F0;color:#C9A0F0;box-sizing:border-box;z-index:9000;touch-action:none}
#ed-hnd::before{content:'';position:absolute;left:-9px;top:-9px;width:48px;height:48px;border-radius:50%}
#ed-hnd.drag{background:rgba(201,160,240,.36)}
#ed-hnd.on{display:flex}
#ed-hndl{position:fixed;height:3px;border-radius:2px;background:#C9A0F0;transform-origin:0 50%;z-index:8999;pointer-events:none;display:none}
#ed-hndl.on{display:block}
#ed-hndb{position:fixed;width:12px;height:12px;border-radius:50%;background:#C9A0F0;z-index:8999;pointer-events:none;display:none;transform:translate(-50%,-50%)}
#ed-hndb.on{display:block}
#ed-hnd.blocked{border-color:rgba(255,120,120,.8);color:#ff9a9a}
#ed-bar button[data-m]{min-width:46px;padding:0 8px;display:flex;align-items:center;justify-content:center}
#ed-bar button svg{width:17px;height:17px;display:block}
#ed-tip{position:fixed;top:56%;right:50%;transform:translateX(50%);z-index:9000;pointer-events:none;white-space:nowrap;background:rgba(10,11,13,.97);border:1px solid rgba(255,255,255,.18);border-radius:8px;padding:3px 10px;font:600 11px system-ui,sans-serif;color:#e6eaf0;opacity:0;transition:opacity .12s;pointer-events:none}
#ed-tip.on{opacity:1}
#ed-bar button{touch-action:none;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;flex:0 0 auto;min-height:36px;padding:0 11px;border-radius:10px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12);color:#e6eaf0;font:600 12px system-ui,sans-serif}
#ed-bar button.on{background:rgba(76,201,240,.22);border-color:rgba(76,201,240,.65);color:#bfe8ff}
#ed-bar button#ed-bvcl{padding:0 8px;font-size:11px;opacity:.55}
#ed-bar button#ed-bvcl.on{opacity:1;background:rgba(76,201,240,.22);border-color:rgba(76,201,240,.65);color:#bfe8ff}
#ed-bar button.ax{min-width:34px;padding:0 8px;font-size:11px;opacity:.6}
#ed-bar button.ax.on{opacity:1}
#ed-bar button#ed-ex{background:rgba(76,201,240,.16);border-color:rgba(76,201,240,.45);color:#bfe8ff}
#ed-bar button#ed-in{background:rgba(150,124,240,.16);border-color:rgba(150,124,240,.45);color:#d9ccff}
#ed-bar button#ed-bv{background:rgba(120,200,140,.16);border-color:rgba(120,200,140,.45);color:#c8f0d4}
#ed-bar button#ed-x{background:rgba(224,86,86,.14);border-color:rgba(224,86,86,.4);color:#ffb4b4;font-size:13px}
#ed-bar .num{display:flex;align-items:center;gap:3px;flex:0 0 auto;padding:0 6px;height:36px;border-radius:10px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1)}
#ed-bar .num span{font:600 11px system-ui,sans-serif;color:#cfd6e0;white-space:nowrap}
#ed-bar .num input{width:42px;height:26px;padding:0 6px;border-radius:7px;background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.16);color:#e6eaf0;font:600 12px system-ui,sans-serif;text-align:center;direction:ltr}
#ed-bar .num input::placeholder{color:#7d8794}
#ed-bar .num button{width:24px;height:26px;min-height:0;padding:0;border-radius:7px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.16);color:#cfd6e0;font:600 12px system-ui,sans-serif}
#ed-bar .num span{cursor:ew-resize;padding:0 2px}
#ed-bar #ed-bvw{display:none;align-items:center;gap:10px;flex:1 1 auto;min-width:150px;height:36px;padding:0 12px;border-radius:10px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);touch-action:none;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;overscroll-behavior:contain}
#ed-bar #ed-bvw.on{display:flex}
#ed-bar #ed-bvw .tk{position:relative;flex:1 1 auto;height:4px;border-radius:2px;background:rgba(255,255,255,.2);touch-action:none}
#ed-bar #ed-bvw .kb{position:absolute;top:50%;left:50%;width:24px;height:24px;margin:-12px 0 0 -12px;border-radius:50%;background:#8fe3a8;border:1px solid rgba(0,0,0,.35);box-shadow:0 2px 6px rgba(0,0,0,.45);touch-action:none}
#ed-bar #ed-bvw .vl{font:600 11px system-ui,sans-serif;color:#cfd6e0;min-width:46px;text-align:center;direction:ltr}
#ed-bar #ed-cnt{flex:1 1 auto;min-width:80px;text-align:center;font:600 11px system-ui,sans-serif;color:#cfd6e0;white-space:nowrap}
#ed-bar #sh-stack{flex-wrap:wrap;row-gap:4px;align-items:center;overflow-x:visible}
#ed-bar #sh-stack .sh-lb{font:600 10px system-ui,sans-serif;color:#8f9aa8;padding:0 2px}
#ed-bar #sh-stack .sh-ch{display:inline-flex;align-items:center;gap:4px;height:26px;padding:0 4px 0 8px;border-radius:8px;background:rgba(76,201,240,.12);border:1px solid rgba(76,201,240,.35);color:#bfe8ff;font:600 10px system-ui,sans-serif;white-space:nowrap}
#ed-bar #sh-stack .sh-ch button{width:18px;height:18px;min-height:0;padding:0;border-radius:6px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.16);color:#cfd6e0;font:600 10px system-ui,sans-serif}
#ed-bar #sh-stack .sh-cl{height:26px;min-height:0;padding:0 8px;border-radius:8px;font:600 10px system-ui,sans-serif}`;
 document.head.appendChild(st);
 bar=document.createElement('div');bar.id='ed-bar';
 /* Picking a control takes the bar away, so the model is back in view with edit mode still on.
    Value steppers (.num) and the param cyclers/toggles keep the bar, because they get pressed more than once. */
 const KEEPBAR=new Set(['ed-shape','ed-mvax','ed-softb','ed-undo','ed-redo','ed-bvcl','ed-bv','ed-sel-box','ed-sel-circle','ed-sel-link','ed-sel-inv']);
 bar.addEventListener('click',e=>{const t=e.target;const b=t&&t.closest?t.closest('button'):null;if(!b||!bar.contains(b))return;if(b.closest('.num')||KEEPBAR.has(b.id))return;setTimeout(()=>{if(document.getElementById('ed-bar')===bar)leaveTool()},140)});
 const r1=document.createElement('div');r1.className='row';
 const IC={v:'<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="5.4" fill="none" stroke="currentColor" stroke-width="1.1" opacity=".45"/><circle cx="8" cy="8" r="2.7" fill="currentColor"/></svg>',
  e:'<svg viewBox="0 0 16 16"><line x1="3.6" y1="12.4" x2="12.4" y2="3.6" stroke="currentColor" stroke-width="1.7"/><circle cx="3.6" cy="12.4" r="2" fill="currentColor"/><circle cx="12.4" cy="3.6" r="2" fill="currentColor"/></svg>',
  f:'<svg viewBox="0 0 16 16"><rect x="3.1" y="3.1" width="9.8" height="9.8" rx="1.1" fill="currentColor"/></svg>'};
 const tip=document.createElement('div');tip.id='ed-tip';
 [['v','نقطة'],['e','ضلع'],['f','وش']].forEach(([k,n])=>{
  const b=document.createElement('button');b.dataset.m=k;b.dataset.word=n;b.innerHTML=IC[k];
  b.onclick=()=>{selAuto=false;if(auEl)auEl.classList.remove('on');hideSelMenu();setMode(k)};
  let ht=null;
  b.addEventListener('pointerdown',()=>{ht=setTimeout(()=>{tip.textContent=n;tip.classList.add('on')},420)});
  ['pointerup','pointerleave','pointercancel'].forEach(ev=>b.addEventListener(ev,()=>{clearTimeout(ht);tip.classList.remove('on')}));
  r1.appendChild(b)});
 const au=document.createElement('button');au.id='ed-auto';au.textContent='تلقائي';au.title='النوع من اللي تحت الصباع';
 au.className='on';
 au.onclick=function(){selAuto=!selAuto;au.classList.toggle('on',selAuto);if(selAuto){selV.clear();selE.clear();selF.clear();paintSel();hud()}else hideSelMenu()};
 auEl=au;r1.appendChild(au);
 document.body.appendChild(tip);
 const c=document.createElement('div');c.id='ed-cnt';r1.appendChild(c);
 const x=document.createElement('button');x.id='ed-x';x.textContent='✕ خروج';x.onclick=()=>leaveTool();r1.appendChild(x);
 const hu=document.createElement('button');hu.id='ed-undo';hu.textContent='↶';hu.title='تراجع';hu.onclick=()=>histUndo();
 const hr=document.createElement('button');hr.id='ed-redo';hr.textContent='↷';hr.title='إعادة';hr.onclick=()=>histRedo();
 hist.btnU=hu;hist.btnR=hr;r1.appendChild(hu);r1.appendChild(hr);
 const smb=document.createElement('button');smb.id='ed-softb';smb.textContent='ناعم';
 smb.title='تحريك ناعم: النقط اللي حوالين الاختيار تتحرك معاه بالتدريج (Proportional Editing)';
 smb.style.opacity='.45';
 smb.onclick=()=>{SOFT.on=!SOFT.on;smb.style.opacity=SOFT.on?'1':'.45';
  smb.classList.toggle('on',SOFT.on);softHud(SOFT.on?softRadius():0)};
 const shb=document.createElement('button');shb.id='ed-shape';
 const shapeName=()=>{const f=SOFT_SHAPES.find(x=>x[0]===SOFT.shape);return f?f[1]:SOFT.shape};
 shb.textContent=shapeName();
 shb.title='شكل التلاشي: ناعم / كروي / خطي / حاد';
 shb.onclick=()=>{const k=SOFT_SHAPES.findIndex(x=>x[0]===SOFT.shape);
  SOFT.shape=SOFT_SHAPES[(k+1)%SOFT_SHAPES.length][0];shb.textContent=shapeName();
  if(dragMv)softBuild(dragMv)};
 r1.appendChild(smb);r1.appendChild(shb);
 const mvIn=document.createElement('input');mvIn.id='ed-mv';mvIn.type='number';mvIn.step='0.001';
 mvIn.placeholder='م';mvIn.title='مسافة بالمتر';
 mvIn.style.cssText='width:56px;height:26px;border-radius:8px;font:600 10px system-ui,sans-serif;text-align:center';
 const axB=document.createElement('button');axB.id='ed-mvax';axB.textContent='Z';
 axB.title='محور الحركة: X / Y / Z / عمودي على الوش';
 axB.onclick=()=>{const k=MOVE_AXES.findIndex(x=>x[0]===moveAxis);
  moveAxis=MOVE_AXES[(k+1)%MOVE_AXES.length][0];axB.textContent=MOVE_AXES.find(x=>x[0]===moveAxis)[1]};
 const mvB=document.createElement('button');mvB.id='ed-mvgo';mvB.textContent='حرّك';
 mvB.title='حرّك الاختيار بالمسافة المكتوبة على المحور المختار';
 mvB.onclick=()=>{const v=parseFloat(mvIn.value);
  if(!moveNum(v,moveAxis)&&window.alert)alert('اختار نقطة أو وش الأول، واكتب مسافة')};
 r1.appendChild(mvIn);r1.appendChild(axB);r1.appendChild(mvB);
 // the four selection chips are not in this panel: this panel is hidden in v2 (kk-toolstrip pins
 // #ed-bar{display:none!important}), so a chip put here is a chip nobody can press. They live in the
 // strip's own selection bar, which calls selArm / selLinked / selInverse through edApi.
 const r2=document.createElement('div');r2.className='row';
 const ex=document.createElement('button');ex.id='ed-ex';ex.textContent='سحب +';
 let epx=null,epd=false,epr=false;
 // the press already ran the tool on the way down, so the release must not run it a second time:
 // one tap used to extrude twice (8 verts became 16), which reads as the tool overshooting
 ex.addEventListener('pointerdown',ev=>{epr=false;extrudeSel();epr=true;epx=ev.clientX;epd=false;try{ex.setPointerCapture(ev.pointerId)}catch(e){}});
 ex.addEventListener('pointermove',ev=>{if(epx===null)return;const dx=ev.clientX-epx;
  if(Math.abs(dx)>4)epd=true;
  if(epd){if(pGet('extrude')!==null){pSet('extrude',null);pSync()}const f=Math.max(.01,Math.min(.9,.12+dx/Math.max(40,(exSnap&&exSnap.px)||180)));extrudeSlide(edSelDiag()*f)}});
 ex.addEventListener('pointerup',()=>{if(epx===null)return;const mv=epd;epx=null;epd=false;if(!mv&&!epr)extrudeSel()});
 ex.addEventListener('pointercancel',()=>{epx=null;epd=false});
 r2.appendChild(ex);
 {const exn=document.createElement('button');exn.id='ed-exn';exn.textContent='سحب ⊥';
  exn.title='سحب على اتجاه النورمال (Extrude Faces Along Normals)';
  exn.onclick=()=>{const n=extrudeNormalSel();if(!n&&window.alert)alert('اختار وش الأول')};r2.appendChild(exn)}
 {const exi=document.createElement('button');exi.id='ed-exi';exi.textContent='سحب فردي';
  exi.title='سحب كل وش لوحده (Extrude Individual Faces)';
  exi.onclick=()=>{const n=extrudeIndivSel();if(!n&&window.alert)alert('اختار وش الأول')};r2.appendChild(exi)}
 const ins=document.createElement('button');ins.id='ed-in';ins.textContent='إنسِت';
 let ipx=null,ipd=false,ipr=false;
 ins.addEventListener('pointerdown',ev=>{ipr=false;if(!inSnap||inObj!==obj){insetSel();ipr=true}ipx=ev.clientX;ipd=false;try{ins.setPointerCapture(ev.pointerId)}catch(e){}});
 ins.addEventListener('pointermove',ev=>{if(ipx===null)return;const dx=ev.clientX-ipx;
  if(Math.abs(dx)>4)ipd=true;
  if(ipd){if(pGet('inset')!==null){pSet('inset',null);pSync()}const f=Math.max(.05,Math.min(.6,.24+dx/Math.max(40,(inSnap&&inSnap.px)||180)));insetSlide(edSelAvgEdge()*f)}});
 ins.addEventListener('pointerup',()=>{if(ipx===null)return;const mv=ipd;ipx=null;ipd=false;if(!mv&&!ipr)insetSel()});
 ins.addEventListener('pointercancel',()=>{ipx=null;ipd=false});
 r2.appendChild(ins);
 const bv=document.createElement('button');bv.id='ed-bv';bv.textContent='شطف';r2.appendChild(bv);
 // spin: the region leaves round the vertical axis through the object's centre, angle and steps from
 // the bar (defaults 90 in 4). Blender's spin is a modal drag; a phone has no room for that, so the
 // numbers are set first and the press applies them.
 {const sp=document.createElement('button');sp.id='ed-sp';sp.textContent='لف';
  sp.title='لف المنطقة حوالين المحور الرأسي (Spin)';
  sp.onclick=()=>{const a=pGet('spinang')===null?90:pGet('spinang');
   const st=pGet('spinsteps')===null?4:pGet('spinsteps');
   const n=spinSel(a,st,[0,1,0],[0,0,0]);
   if(!n&&window.alert)alert('اختار وش الأول (وضع الوش) وبعدين لف')};
  r2.appendChild(sp)}
 // knife: the mode lives in the button, because the cut needs two presses and no Enter key exists here
 {const kn=document.createElement('button');kn.id='ed-kn';kn.textContent='قص';
  kn.title='سكينة: دوس عليها تفعّل، دوس نقط على السطح، ودوس عليها تاني عشان تقص';
  kn.onclick=()=>{if(!kpArm){kpArm=true;kpPts=[];kpPaint()}
   else if(kpPts.length>=2)kpApply();
   else{kpSay('القص محتاج نقطتين على الأقل — النقط اللي كانت متحددة اتلغت');kpOff()}};
  r2.appendChild(kn)}
 // the width handle: press شطف once, then pull the knob. A finger on a button cannot be trusted to
 // drag - the page takes it for a selection or a zoom - so the drag lives on its own element that
 // owns its touch, and the button stays a plain press.
 const bvw=document.createElement('div');bvw.id='ed-bvw';
 const bvt=document.createElement('div');bvt.className='tk';
 const bvk=document.createElement('div');bvk.className='kb';
 const bvv=document.createElement('div');bvv.className='vl';
 bvt.appendChild(bvk);bvw.appendChild(bvt);bvw.appendChild(bvv);
 let bvS0=null,bvD0=0,bvDrag=false;
 const bvSave=()=>{
  const s={g:[],mode,sv:[...selV],se:[...selE],sf:[...selF]};
  core.meshes.forEach(m=>s.g.push([m,m.geometry.clone()]));
  return s;
 };
 const bvLoad=s=>{
  s.g.forEach(g=>{try{g[0].geometry.dispose()}catch(e){}g[0].geometry=g[1].clone()});
  core=buildCore(core.meshes);
  // setMode drops the sets the new mode does not own, so it runs before the restore: with the automatic
  // type on an edge lives in selE while the mode still reads 'v', and restoring first then switching
  // wiped the very selection the scrub is about to bevel again
  setMode(s.mode);
  selV.clear();selE.clear();selF.clear();
  s.sv.forEach(i=>selV.add(i));s.se.forEach(i=>selE.add(i));s.sf.forEach(i=>selF.add(i));
  paintBase();paintSel();hud();
 };
 const bvLo=()=>Math.max(1e-4,bvD0*0.2);
 const bvHi=()=>Math.max(bvLo()*1.2,bvD0*3.5);
 const bvDof=p=>{const lo=bvLo(),hi=bvHi();return lo*Math.pow(hi/lo,Math.max(0,Math.min(1,p)))};
 const bvPof=d=>{const lo=bvLo(),hi=bvHi();return Math.max(0,Math.min(1,Math.log(Math.max(lo,d)/lo)/Math.log(hi/lo)))};
 const bvSet=p=>{bvk.style.left=(p*100).toFixed(2)+'%'};
 const bvApply=p=>{
  if(!bvS0)return;
  const d=bvDof(p);
  window.BEVEL_D=d;
  bvLoad(bvS0);
  bevelSel();
  const w=(window.__vmD>0?window.__vmD:d);
  bvSet(p);bvv.textContent=w.toFixed(3);
  tip.textContent='العرض '+w.toFixed(3);tip.classList.add('on');
 };
 const bvPat=x=>{const r=bvt.getBoundingClientRect();if(r.width<1)return null;return (x-r.left)/r.width};
 const bvDownAt=x=>{const p=bvPat(x);if(p===null)return;bvDrag=true;bvApply(p)};
 const bvMoveTo=x=>{if(!bvDrag)return;const p=bvPat(x);if(p!==null)bvApply(p)};
 const bvUp=()=>{if(!bvDrag)return;bvDrag=false;setTimeout(()=>tip.classList.remove('on'),800)};
 const bvTap=()=>{
  if(!obj)return;
  const snap=bvSave();                 // the state before this bevel, so the knob can scrub it
  bevelSel();
  const d=(window.__vmD>0?window.__vmD:0.1);
  bvS0=snap;bvD0=d;
  bvw.classList.add('on');
  bvSet(bvPof(d));bvv.textContent=d.toFixed(3);
 };
 bv.addEventListener('click',ev=>{ev.preventDefault();bvTap()});
 // the handle drives the same scrub the knob does, with the same width quantity
 hndBvTap=bvTap;
 hndBvWidth=d=>{
  if(!bvS0)return false;
  const w0=Math.max(0.001,Math.min(5,+d||0));
  window.BEVEL_D=w0;
  bvLoad(bvS0);
  bevelSel();
  const w=(window.__vmD>0?window.__vmD:w0);
  bvw.classList.add('on');bvSet(bvPof(w));bvv.textContent=w.toFixed(3);
  return true;
 };
 bvt.addEventListener('touchstart',ev=>{ev.preventDefault();ev.stopPropagation();const t=ev.touches[0];if(t)bvDownAt(t.clientX)},{passive:false});
 bvt.addEventListener('touchmove',ev=>{ev.preventDefault();const t=ev.touches[0];if(t)bvMoveTo(t.clientX)},{passive:false});
 bvt.addEventListener('touchend',ev=>{ev.preventDefault();bvUp()},{passive:false});
 bvt.addEventListener('touchcancel',()=>bvUp());
 bvt.addEventListener('pointerdown',ev=>{if(ev.pointerType==='touch')return;ev.preventDefault();try{bvt.setPointerCapture(ev.pointerId)}catch(e){}bvDownAt(ev.clientX)});
 bvt.addEventListener('pointermove',ev=>{if(ev.pointerType==='touch')return;bvMoveTo(ev.clientX)});
 bvt.addEventListener('pointerup',ev=>{if(ev.pointerType==='touch')return;bvUp()});
 bvt.addEventListener('pointercancel',ev=>{if(ev.pointerType==='touch')return;bvUp()});
 bvt.addEventListener('contextmenu',ev=>ev.preventDefault());
 // the bevel's numbers, set before شطف is pressed: width (blank = automatic), segments, profile.
 const r3=document.createElement('div');r3.className='row';r3.id='ed-bvrow';
 const mkNum=(label,val,step,min,max,ph,set)=>{
  const wrap=document.createElement('label');wrap.className='num';
  const sp=document.createElement('span');sp.textContent=label;
  const inp=document.createElement('input');inp.type='number';inp.inputMode='decimal';inp.step=String(step);inp.min=String(min);inp.max=String(max);
  if(ph)inp.placeholder=ph;
  inp.value=val===null?'':String(val);
  inp.oninput=()=>{if(inp.value===''){set(null);return}const v=+inp.value;if(!isFinite(v))return;set(Math.max(min,Math.min(max,v)))};
  wrap.appendChild(sp);wrap.appendChild(inp);wrap.input=inp;return wrap;
 };
 const bwWrap=mkNum('العرض',window.BEVEL_D===undefined?null:+window.BEVEL_D,0.01,0.001,10,'تلقائي',v=>{if(v===null)delete window.BEVEL_D;else window.BEVEL_D=v});
 bevWin=bwWrap.input;
 bevWin.addEventListener('focus',()=>{bvTyping=true});
 bevWin.addEventListener('blur',()=>{bvTyping=false});
 r3.appendChild(bwWrap);
 r3.appendChild(mkNum('القطع',(window.BEVEL_SEG|0)||1,1,1,8,'',v=>{window.BEVEL_SEG=Math.max(1,Math.round(v===null?1:v))}));
 r3.appendChild(mkNum('البروفايل',window.BEVEL_PROF===undefined?0.5:+window.BEVEL_PROF,0.05,0,1,'',v=>{window.BEVEL_PROF=v===null?0.5:v}));
 r3.appendChild(mkNum('قطع التقسيم',(window.SUBD_CUTS|0)||1,1,1,6,'',v=>{window.SUBD_CUTS=Math.max(1,Math.round(v===null?1:v))}));
 {const cl=document.createElement('button');cl.id='ed-bvcl';cl.textContent='تداخل';cl.title='قص التداخل (Clamp Overlap)';
  const on=()=>window.BEVEL_CLAMP===1;
  const paint=()=>{cl.classList.toggle('on',on());cl.setAttribute('aria-pressed',on()?'true':'false')};
  cl.onclick=()=>{window.BEVEL_CLAMP=on()?0:1;paint();
   tip.textContent='قص التداخل '+(on()?'شغال':'مقفول');tip.classList.add('on');setTimeout(()=>tip.classList.remove('on'),900)};
  paint();r3.appendChild(cl)}
 {const mt=document.createElement('button');mt.id='ed-bvmt';mt.textContent='كورنر';
  // three miter kinds, Blender's miter_outer enum (bmesh_opdefines.cc:2389): SHARP / PATCH / ARC
  const kind=()=>window.BEVEL_MITER||'sharp';
  const lbl=()=>({sharp:'كورنر حاد',arc:'كورنر قوس',patch:'كورنر رقعة'})[kind()]||'كورنر حاد';
  const paint=()=>{mt.classList.toggle('on',kind()!=='sharp');mt.setAttribute('aria-pressed',kind()!=='sharp'?'true':'false');
   mt.textContent=lbl()};
  mt.title='Miter: نهاية سلسلة الشطف تتقفل بوش مسطح (حاد)، أو رقعة بصفين (رقعة)، أو تلف مع القوس (قوس)';
  mt.onclick=()=>{window.BEVEL_MITER=({sharp:'patch',patch:'arc',arc:'sharp'})[kind()]||'sharp';paint();
   tip.textContent='الكورنر '+lbl().replace('كورنر ','');tip.classList.add('on');setTimeout(()=>tip.classList.remove('on'),900)};
  paint();r3.appendChild(mt)}
 {const hd=document.createElement('button');hd.id='ed-bvhd';hd.textContent='نورمال حاد';
  const on=()=>window.BEVEL_HARDEN!==0;
  const paint=()=>{hd.classList.toggle('on',on());hd.setAttribute('aria-pressed',on()?'true':'false')};
  hd.title='Harden Normals: الوش المسطح يفضل مسطح والشطفة بس هي اللي بتتدرج';
  hd.onclick=()=>{window.BEVEL_HARDEN=on()?0:1;paint();
   tip.textContent='نورمال حاد '+(on()?'شغال':'مقفول');tip.classList.add('on');setTimeout(()=>tip.classList.remove('on'),900)};
  paint();r3.appendChild(hd)}
 bar.appendChild(r3);
 bar.appendChild(bvw);
 // one row of typed values, one field per tool that takes one. Blank = that tool's own default.
 const r4=document.createElement('div');r4.className='row';r4.id='ed-params';
 if(pGet('symaxis')!==null)window.SYM_AXIS=pGet('symaxis');
 if(pGet('symdir')!==null)window.SYM_DIR=pGet('symdir');
 {const w=document.createElement('label');w.className='num';w.id='ed-num';
  const sp=document.createElement('span');sp.id='ed-num-l';sp.textContent='سحب';
  const inp=document.createElement('input');inp.type='number';inp.inputMode='decimal';inp.id='ed-num-i';
  inp.placeholder='تلقائي';inp.title='القيمة بالمتر: اكتبها أو اسحب الاسم';
  const rst=document.createElement('button');rst.id='ed-num-r';rst.textContent='↺';rst.title='رجّع القيمة التلقائية للأداة';
  inp.oninput=()=>{const k=edNumKey;if(!k)return;const d=PDEF[k];
   if(inp.value===''){pSet(k,null);return}
   const n=+inp.value;if(!isFinite(n))return;pSet(k,Math.max(d.min,Math.min(d.max,n)));if(k==='surfang')surfFollow()};
  let nd=null;
  const nApply=(k,v)=>{const d=PDEF[k];pSet(k,Math.max(d.min,Math.min(d.max,v)));inp.value=String(pGet(k));if(k==='surfang')surfFollow()};
  w.addEventListener('pointerdown',ev=>{
   if(ev.target===inp||ev.target===rst)return;
   const k=edNumKey;if(!k)return;ev.preventDefault();
   const v0=pGet(k);nd={k,x0:ev.clientX,v0:v0===null?0:v0};
   try{w.setPointerCapture(ev.pointerId)}catch(e){}
  });
  w.addEventListener('pointermove',ev=>{
   if(!nd)return;const dx=ev.clientX-nd.x0;if(Math.abs(dx)<3)return;
   const d=PDEF[nd.k];const v=nd.v0+Math.round(dx/8)*d.st;nApply(nd.k,v);
   tip.textContent=d.t+' '+(d.st<1?pGet(nd.k).toFixed(3):String(pGet(nd.k)));
   tip.classList.add('on');
  });
  const nUp=()=>{if(!nd)return;nd=null;setTimeout(()=>tip.classList.remove('on'),900)};
  w.addEventListener('pointerup',nUp);w.addEventListener('pointercancel',nUp);
  rst.onclick=ev=>{ev.preventDefault();ev.stopPropagation();const k=edNumKey;if(!k)return;
   pSet(k,null);inp.value='';
   tip.textContent=PDEF[k].t+' تلقائي';tip.classList.add('on');setTimeout(()=>tip.classList.remove('on'),900)};
  w.appendChild(sp);w.appendChild(inp);w.appendChild(rst);r4.appendChild(w)}
 {const mkTog=(id,label,key,def)=>{const b=document.createElement('button');b.id=id;b.textContent=label;
   const on=()=>!!pFlag(key,def);
   const paint=()=>{b.classList.toggle('on',on());b.setAttribute('aria-pressed',on()?'true':'false')};
   b.onclick=()=>{pFlagSet(key,!on());paint();tip.textContent=label+' '+(on()?'شغال':'مقفول');tip.classList.add('on');setTimeout(()=>tip.classList.remove('on'),900)};
   paint();r4.appendChild(b);return b};
  {const sb=document.createElement('button');sb.id='ed-surfcut';sb.textContent='حد السطح';
   sb.onclick=()=>{const r=surfMark();
    tip.textContent=r==='clear'?'مسحت الحدود':r?'حد '+r+' ضلع':'مفيش حاجة محددة';
    tip.classList.add('on');setTimeout(()=>tip.classList.remove('on'),1100);
    if(lastSurf&&core){const sfc=surfaceFaces(lastSurf.face,surfDeg());selF.clear();sfc.forEach(f=>selF.add(f));paintSel();hud()}};
   r4.appendChild(sb)}
  {const cb=document.createElement('button');cb.id='ed-crease';cb.textContent='طيّة';
   cb.title=CREASE_TITLE;
   const fmt=w=>w===0?'0':(w===1?'1':String(+w.toFixed(2)));
   cb.onclick=()=>{const v=pGet('crease');const r=creaseSel(v===null?1:v);
    if(r){tip.textContent='طيّة '+fmt(r.w);tip.classList.add('on');setTimeout(()=>tip.classList.remove('on'),1400)}
    hud()};
   r4.appendChild(cb)}
 edHook('crease','طيّة',()=>{const v=pGet('crease');edApi.crease(v===null?1:v)});
  mkTog('ed-ieven','تساوي',  'insetEven',1);
  mkTog('ed-ieach','فردي',   'insetEach',0);
  mkTog('ed-mgconn','متصل',  'mergeConn',0);
  // symmetrize's two choices were window globals only, so they could not be reached from the phone at
  // all: Blender has them as the operator's direction enum and its axis (bmesh_opdefines.cc:2878).
  {const ax=document.createElement('button');ax.id='ed-syax';
   const cur=()=>Math.max(0,Math.min(2,(pGet('symaxis')===null?((window.SYM_AXIS|0)||0):pGet('symaxis'))|0));
   const paint=()=>{ax.textContent='محور '+['X','Y','Z'][cur()];ax.classList.toggle('on',cur()!==0)};
   ax.title='Symmetrize: المحور اللي بيتقص عليه (X / Y / Z)';
   ax.onclick=()=>{const n=(cur()+1)%3;pSet('symaxis',n);window.SYM_AXIS=n;paint();
    tip.textContent='محور التناظر '+['X','Y','Z'][n];tip.classList.add('on');setTimeout(()=>tip.classList.remove('on'),900)};
   paint();r4.appendChild(ax)}
  {const dr=document.createElement('button');dr.id='ed-sydir';
   const cur=()=>((pGet('symdir')===null?((window.SYM_DIR|0)<0?-1:1):pGet('symdir'))<0?-1:1);
   const paint=()=>{dr.textContent=cur()<0?'جهة −':'جهة +';dr.classList.toggle('on',cur()<0)};
   dr.title='Symmetrize: الجهة اللي بتتكسر وتتعكس (زائد أو ناقص على المحور)';
   dr.onclick=()=>{const n=cur()<0?1:-1;pSet('symdir',n);window.SYM_DIR=n;paint();
    tip.textContent='الجهة '+(n<0?'−':'+');tip.classList.add('on');setTimeout(()=>tip.classList.remove('on'),900)};
   paint();r4.appendChild(dr)}
 }
 bar.appendChild(r4);
 edNumPaint();
 edNumPaint();
 const lp=document.createElement('button');lp.id='ed-lc';lp.textContent='حلقة';
 let lpx=null,lpd=false,lpr=false;
 lp.addEventListener('pointerdown',ev=>{lpr=false;if(!lcSnap||lcObj!==obj){loopCutSel(pGet('loopcut')===null?.5:pGet('loopcut'));lpr=true}lpx=ev.clientX;lpd=false;try{lp.setPointerCapture(ev.pointerId)}catch(e){}});
 lp.addEventListener('pointermove',ev=>{if(lpx===null)return;const dx=ev.clientX-lpx;
  if(Math.abs(dx)>4)lpd=true;
  if(lpd){const t0=pGet('loopcut')===null?.5:pGet('loopcut');
   const t=Math.max(.05,Math.min(.95,t0+dx/Math.max(30,(lcSnap&&lcSnap.px)||140)));
   pSet('loopcut',+t.toFixed(3));pSync();loopSlide(t)}});
 lp.addEventListener('pointerup',()=>{if(lpx===null)return;const mv=lpd;lpx=null;lpd=false;if(!mv&&!lpr)loopCutSel(pGet('loopcut')===null?.5:pGet('loopcut'))});
 lp.addEventListener('pointercancel',()=>{lpx=null;lpd=false});
 r2.appendChild(lp);
 {const sd=document.createElement('button');sd.id='ed-sd';sd.textContent='تقسيم';
  sd.title='Subdivide: قسّم الحواف المختارة (القطع = عدد النقط في كل حرف)';
  sd.onclick=()=>{const n=subdivideSel();if(!n&&window.alert)alert('اختار ضلع أو وش الأول')};r2.appendChild(sd)}
 {const sy=document.createElement('button');sy.id='ed-sy';sy.textContent='تناظر';
  sy.title='Symmetrize: خد جهة واحدة من المحور واعكسها على التانية (SYM_AXIS / SYM_DIR)';
  sy.onclick=()=>{const n=symmetrizeSel();if(!n&&window.alert)alert('مفيش حاجة على الجهة المختارة')};r2.appendChild(sy)}
 {const bg=document.createElement('button');bg.id='ed-bg';bg.textContent='جسر';
  bg.title='Bridge: وصّل حلقتين مقفولتين مختارتين بصف وشوش';
  bg.onclick=()=>{const n=bridgeSel();if(!n&&window.alert)alert('اختار حلقتين مقفولتين من الأضلاع')};r2.appendChild(bg)}
 // fill: Blender's edgeloop_fill / holes_fill. The rim has to be selected in edge mode first.
 {const fl=document.createElement('button');fl.id='ed-fl';fl.textContent='سدّ الثقب';
  fl.title='سدّ الخرم: حلقة حدود مقفولة بتتحول لوش واحد (Fill / holes_fill)';
  fl.onclick=()=>{const n=fillSel();if(!n&&window.alert)alert('اختار حلقة الحدود كلها (وضع الضلع) وبعدين اقفل')};r2.appendChild(fl)}
 const mg=document.createElement('button');mg.id='ed-mg';mg.textContent='دمج';mg.onclick=()=>{const n=mergeByDistance();if(!n&&window.alert)alert('مفيش نقط قريبة تندمج')};r2.appendChild(mg);
 const dl=document.createElement('button');dl.id='ed-dl';dl.textContent='مسح';dl.onclick=()=>deleteSel(mode==='v'?'v':mode==='e'?'e':'f');r2.appendChild(dl);
 const ds=document.createElement('button');ds.id='ed-ds';ds.textContent='حل';ds.onclick=()=>dissolveFaces();r2.appendChild(ds);
 const sn=document.createElement('button');sn.id='ed-sn';sn.textContent='محاذاة';
 let sht=null,sfs=false;
 sn.addEventListener('pointerdown',()=>{sfs=false;sht=setTimeout(()=>{sfs=true;
   const i=SNAP_STEPS.indexOf(snapFix);snapFix=SNAP_STEPS[(i+1)%SNAP_STEPS.length];snapOn=true;paintSnap();
   tip.textContent=snapFix?'محاذاة '+snapFix:'محاذاة تلقائي';tip.classList.add('on');
   setTimeout(()=>tip.classList.remove('on'),900)},520)});
 ['pointerup','pointerleave','pointercancel'].forEach(ev=>sn.addEventListener(ev,()=>{clearTimeout(sht);if(ev==='pointerup'&&!sfs){snapOn=!snapOn;paintSnap()}}));
 sn.onclick=()=>{};
 r2.appendChild(sn);
 const cu=document.createElement('button');cu.id='ed-cur';cu.textContent='مؤشر';
 cu.onclick=()=>{curArm=!curArm;paintCur();tip.textContent=curArm?'اضغط في الشاشة تحط المؤشر':'المؤشر اتقفل';tip.classList.add('on');setTimeout(()=>tip.classList.remove('on'),900)};
 r2.appendChild(cu);
 [['','حر'],['x','X'],['y','Y'],['z','Z']].forEach(([k,n])=>{const b=document.createElement('button');b.dataset.ax=k;b.textContent=n;b.className='ax';b.onclick=()=>{lockAxis=k||null;paintBar()};r2.appendChild(b)});
 bar.appendChild(r1);bar.appendChild(r2);
 const r5=document.createElement('div');r5.className='row';r5.id='sh-stack';r5.style.display='none';bar.appendChild(r5);
 document.body.appendChild(bar);
 paintBar();
 return bar;
}
function paintCur(){if(!bar)return;const b=bar.querySelector('#ed-cur');if(b)b.classList.toggle('on',curArm)}
function paintSnap(){if(!bar)return;const b=bar.querySelector('#ed-sn');if(b)b.classList.toggle('on',snapOn)}
function paintBar(){paintSnap();
 if(!bar)return;
 // the crease is an edge-mode tool: it stays in the bar so it can be found, but it only lights up
 // where it works, the way Blender greys an operator that has nothing to act on
 {const cb=bar.querySelector('#ed-crease');
  if(cb){const eOnly=mode==='e';cb.style.opacity=eOnly?'':'0.45';cb.setAttribute('aria-disabled',eOnly?'false':'true')}}
 [...bar.querySelectorAll('button[data-m]')].forEach(b=>b.classList.toggle('on',b.dataset.m===mode));
 [...bar.querySelectorAll('button[data-ax]')].forEach(b=>b.classList.toggle('on',!!lockAxis&&b.dataset.ax===lockAxis));
}
function setMode(m){mode=m;paintBar();
 if(m==='v'){selE.clear();selF.clear()}else if(m==='e'){selV.clear();selF.clear()}else{selV.clear();selE.clear()}
 paintSel();hud();}
function firstMesh(o){let m=null;o.traverse(x=>{if(!m&&x.isMesh&&!x.userData.shadow&&!x.userData.s)m=x});return m}
function bigMesh(o){let best=null,bt=-1;o.traverse(x=>{if(!x.isMesh||x.userData.shadow||x.userData.s)return;
 const g=x.geometry;if(!g||!g.attributes||!g.attributes.position)return;
 const n=g.index?g.index.count:g.attributes.position.count;if(n>bt){bt=n;best=x}});return best}
let lastTap=null;
let selAuto=true,auEl=null,smEl=null;
function meshesOf(o){const out=[];o.traverse(x=>{if(x.isMesh&&!x.userData.shadow&&!x.userData.s&&x.geometry&&x.geometry.attributes&&x.geometry.attributes.position&&x.geometry.attributes.position.count)out.push(x)});return out}
// the bar used to float over the canvas and swallow taps meant for the mesh: a tap on a face landed
// on the bar's own param row instead of the model. The canvas now ends where the bar begins, so
// every pixel above the bar belongs to the model, and picking (which measures against the canvas
// rect, not the window) stays exact.
function edReserve(){
 // the shell owns the layout: when it publishes its clean rectangle the reserve comes from that, not
 // from the old bar's top edge (which used to squeeze the canvas into the strip above a 513px bar)
 if(typeof window.__kvInset==='function'){
  try{ window.edInset=Math.max(0,Math.round(window.__kvInset())); if(typeof size==='function')size(); return }catch(e){}
 }
 let inset=0;
 try{
  const b=document.getElementById('ed-bar');
  if(b&&b.style.display!=='none'){
   const r=b.getBoundingClientRect();
   // the canvas keeps the pixels above the bar: the inset is the distance from the bar's top to the
   // bottom of the window, so the drawing area ends exactly where the bar begins
   if(r.height>1&&r.top>0)inset=Math.max(0,Math.min(Math.round(innerHeight-r.top),Math.round(innerHeight-200)));
  }
 }catch(e){inset=0}
 window.edInset=inset;
 try{if(typeof size==='function')size()}catch(e){}
}
function edReserveSoon(){try{requestAnimationFrame(()=>{edReserve();setTimeout(edReserve,160)})}catch(e){edReserve()}}
// the sheet has three heights and the bar rides on top of it, so the space the canvas gives up has to
// follow the bar as the sheet moves. A 250 ms tick that only acts when the number really changed is
// steadier than hooking every place the sheet can be dragged or snapped to.
let edRT=0;
function edReserveTick(start){
 try{clearInterval(edRT)}catch(e){}
 edRT=0;
 if(!start)return;
 edRT=setInterval(()=>{try{
  if(typeof window.__kvInset==='function'){
   const want2=Math.max(0,Math.round(window.__kvInset()));
   if(Math.abs((window.edInset|0)-want2)>2){window.edInset=want2;if(typeof size==='function')size()}
   return }
  const b=document.getElementById('ed-bar');
  if(!b||b.style.display==='none')return;
  const r=b.getBoundingClientRect();
  if(r.height<2||r.top<=0)return;
  const want=Math.max(0,Math.min(Math.round(innerHeight-r.top),Math.round(innerHeight-200)));
  if(Math.abs((window.edInset|0)-want)>2){window.edInset=want;if(typeof size==='function')size()}
 }catch(e){}},250);
}
function enter(o,meshHint){
 if(on)exit();
 o=o||(typeof sel!=='undefined'?sel:null);
 if(!o){if(window.alert)alert('اختار مجسم من المشهد الأول');return false}
 let ms=meshesOf(o);
 if(!ms.length){if(window.alert)alert('المجسم ده مفيهوش شبكة قابلة للتعديل');return false}
 let tot=0;ms.forEach(m=>{tot+=(m.geometry.index?m.geometry.index.count:m.geometry.attributes.position.count)});
 if(tot>240000){const big=bigMesh(o);ms=big?[big]:ms.slice(0,1)}
 obj=o;meshes=ms;mesh=ms[0];
 try{ecReady()}catch(e){}   // a fill that needs earcut should not have to wait for the fetch
 try{window.healUVsOf(o)}catch(e){}
 core=buildCore(ms);
 if(!core.T.length){if(window.alert)alert('الشبكة دي مش قابلة للتعديل');obj=mesh=null;meshes=[];core=null;return false}
 on=true;selV.clear();selE.clear();selF.clear();seams.clear();
 try{if(o.userData&&o.userData.edSeams&&o.userData.edSeams.length&&ms.length){const mm=ms[0];mm.updateWorldMatrix(true,false);const A=new THREE.Vector3(),B=new THREE.Vector3();o.userData.edSeams.forEach(sg=>{A.set(sg[0],sg[1],sg[2]).applyMatrix4(mm.matrixWorld);B.set(sg[3],sg[4],sg[5]).applyMatrix4(mm.matrixWorld);seams.add(skey(A,B))})}}catch(e){}
 if(seams.size)core=buildCore(ms);
 paintBase();setMode(mode);
 bar_().style.display='flex';
 try{histAdopt()}catch(e){}
 const cv=document.getElementById('c');if(cv)cv.style.cursor='crosshair';
 try{shadePaintStack()}catch(e){}
 edReserveSoon();edReserveTick(true);
 window.__edOn=true;try{const _sh=document.querySelector('#rs-sheet');if(_sh&&window.rsShell)window.rsShell.setState(+(_sh.dataset.s||0))}catch(e){}
 try{if(window.gizApi&&gizApi.set){window.__edGiz=gizApi.mode();if(window.__edGiz!=='none')gizApi.set('none')}}catch(e){}
 return true;
}
/* The tool's own way out is not the way out of edit mode. Closing the control gives the model back
   and leaves edit mode running: he is still on the mesh, can pick faces, and the tool is one tap away.
   Leaving edit mode is its own act - the edit button in the strip - not a side effect of closing a tool. */
function leaveTool(){
 try{if(bar)bar.style.display='none'}catch(e){}
 try{window.edInset=0;if(typeof size==='function')size()}catch(e){}
 try{if(window.rsShell&&rsShell.setState)rsShell.setState(0)}catch(e){}
 try{if(typeof draw==='function')draw()}catch(e){}
 return true;
}
/* the control comes back without re-entering anything: same tool, same edit mode, same selection */
function showTool(){
 if(!on)return enter();
 try{const b=bar_();b.style.display='flex';paintBar()}catch(e){}
 try{if(window.rsShell&&rsShell.setState)rsShell.setState(0)}catch(e){}
 return true;
}
function exit(){
 lcSnap=null;lcObj=null;inSnap=null;inObj=null;exSnap=null;exObj=null;
 if(!on)return;
 clearRoot();
 if(root&&mesh)mesh.remove(root);
 on=false;window.__edOn=false;try{const _sh=document.querySelector('#rs-sheet');if(_sh&&window.rsShell)window.rsShell.setState(+(_sh.dataset.s||0))}catch(e){}
 if(bar)bar.style.display='none';
 try{shadePaintStack()}catch(e){}
 edReserveTick(false);edReserveSoon();
 selV.clear();selE.clear();selF.clear();
 // a selection gesture cannot outlive the editor: the armed chip, the rubber band and the brush all go
 selTool='';selDrag=null;selDragEnd();try{selArmPaint()}catch(e){}
 obj=mesh=core=null;meshes=[];
 try{if(window.__edGiz&&window.gizApi&&gizApi.set){gizApi.set(window.__edGiz)}window.__edGiz=null}catch(e){}
 const cv=document.getElementById('c');if(cv)cv.style.cursor='';
 /* the page draws on demand: the overlay leaves the scene here, but the last edit frame - vertex dots,
    the face tint, the 2px border - stays on the canvas until something asks for a frame. Ask on the way
    out, and again on the next frame in case a rebuild lands after this one (measured on the published
    page: 3090 purple samples still on screen after leaving edit, 0 once one frame was drawn). */
 try{if(typeof draw==='function'){draw();requestAnimationFrame(function(){try{draw()}catch(e){window.__kkErr&&window.__kkErr('md-edit:draw-loop',e)}})}}catch(e){}
}
// ---- move tool: drag a selected vertex / edge / face ----
let dragMv=null;
// ---- numeric stepper: every numeric field is a typed value, a minus and a plus, and a slider ----
// One control everywhere: the field is for precision, the slider for speed, the buttons for a small
// nudge that repeats on hold. Where the app already draws a minus/plus pair beside the field, that pair
// is the component's pair (hold-repeat is attached to it) instead of a second set being added.
(function(){
 const HOLD_MS=380, REPEAT_MS=90;
 const PLUS=/^[+\uFF0B]$/, MINUS=/^[\u2212\-\uFF0D]$/;
 function nudge(inp,dir){
  const st=Math.abs(parseFloat(inp.step))||0.001;
  const cur=parseFloat(inp.value);
  const v=(isFinite(cur)?cur:0)+dir*st;
  const dec=(String(inp.step||'').split('.')[1]||'').length;
  inp.value=dec?+v.toFixed(dec):Math.round(v);
  inp.dispatchEvent(new Event('input',{bubbles:true}));
  inp.dispatchEvent(new Event('change',{bubbles:true}));
 }
 function hold(btn,fn){
  let t1=null,t2=null;
  const stop=()=>{if(t1)clearTimeout(t1);if(t2)clearInterval(t2);t1=t2=null};
  btn.addEventListener('pointerdown',()=>{stop();t1=setTimeout(()=>{t2=setInterval(fn,REPEAT_MS)},HOLD_MS)});
  ['pointerup','pointerleave','pointercancel','blur'].forEach(ev=>btn.addEventListener(ev,stop));
 }
 function mkBtn(txt,dir,inp){
  const b=document.createElement('button');
  b.type='button';b.textContent=txt;b.className='ns-btn';b.dataset.nsdir=String(dir);
  b.style.cssText='width:24px;height:24px;border-radius:7px;border:0;font:700 13px system-ui,sans-serif;'+
   'line-height:1;background:rgba(255,255,255,.10);color:inherit;flex:0 0 auto';
  b.addEventListener('pointerdown',e=>{e.preventDefault();nudge(inp,dir)});
  hold(b,()=>nudge(inp,dir));
  b.addEventListener('click',e=>e.preventDefault());
  return b;
 }
 function stepper(inp){
  if(!inp||inp.dataset.ns==='1'||inp.type!=='number')return;
  const row=inp.parentNode;if(!row)return;
  inp.dataset.ns='1';
  if(getComputedStyle(row).display.indexOf('flex')>=0)row.style.flexWrap='wrap';
  let plus=null,minus=null;
  Array.from(row.children).forEach(function(c){
   if(c.tagName!=='BUTTON')return;
   const t=(c.textContent||'').trim();
   if(PLUS.test(t)&&!plus)plus=c; else if(MINUS.test(t)&&!minus)minus=c;
  });
  if(plus&&minus){
   // the app already draws the pair: take ownership of it so one click is exactly one step,
   // holding repeats, and every change goes through the field so the slider follows
   inp.dataset.nsreuse='1';
   [minus,plus].forEach(function(btn){
    const dir=(btn===plus)?1:-1;
    const c=btn.cloneNode(true);
    btn.parentNode.replaceChild(c,btn);
    c.dataset.nsdir=String(dir);
    c.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();nudge(inp,dir)});
    c.addEventListener('click',e=>{e.preventDefault();e.stopPropagation()});
    hold(c,()=>nudge(inp,dir));
   });
  }else{
   const m=mkBtn('\u2212',-1,inp),pl=mkBtn('+',1,inp);
   row.insertBefore(m,inp);row.insertBefore(pl,inp.nextSibling);
  }
  // slider: the fast way to the same value, sharing the field's min/max/step
  const st=Math.abs(parseFloat(inp.step))||0.001;
  const cur0=parseFloat(inp.value);
  const lo=(inp.min!==''&&isFinite(parseFloat(inp.min)))?parseFloat(inp.min):(st>=1?1:0);
  const hi=(inp.max!==''&&isFinite(parseFloat(inp.max)))?parseFloat(inp.max):(st>=1?Math.max(64,isFinite(cur0)?cur0:64):Math.max(isFinite(cur0)?cur0*2:1,1));
  const sl=document.createElement('input');
  sl.type='range';sl.className='ns-slider';
  sl.min=String(lo);sl.max=String(hi);sl.step=String(st);
  sl.value=String(isFinite(cur0)?cur0:lo);
  sl.style.cssText='flex:1 1 100%;min-width:60px;height:16px;accent-color:currentColor;margin:2px 0 0';
  const sync=()=>{
   const v=parseFloat(inp.value);
   if(!isFinite(v))return;
   if(v<parseFloat(sl.min))sl.min=String(Math.min(v,lo));
   if(v>parseFloat(sl.max))sl.max=String(v);
   sl.value=String(v);
  };
  inp.addEventListener('input',sync);inp.addEventListener('change',sync);
  setInterval(sync,600);
  sl.addEventListener('input',()=>{
   inp.value=sl.value;
   inp.dispatchEvent(new Event('input',{bubbles:true}));
   inp.dispatchEvent(new Event('change',{bubbles:true}));
  });
  row.appendChild(sl);
 }
 window.numStepper={apply(root){try{(root||document).querySelectorAll('input[type=number]').forEach(stepper)}catch(e){}},
  count(){return document.querySelectorAll('input[type=number][data-ns="1"]').length},
  reused(){return document.querySelectorAll('input[type=number][data-nsreuse="1"]').length}};
 try{
  const mo=new MutationObserver(muts=>{muts.forEach(m=>m.addedNodes.forEach(n=>{
   if(!n||n.nodeType!==1)return;
   if(n.matches&&n.matches('input[type=number]'))stepper(n);
   if(n.querySelectorAll)window.numStepper.apply(n);
  }))});
  mo.observe(document.body,{childList:true,subtree:true});
  setTimeout(()=>window.numStepper.apply(document),500);
  setTimeout(()=>window.numStepper.apply(document),2200);
 }catch(e){}
})();
// ---- soft move (proportional editing): the drag carries a falloff neighbourhood with it ----
// Blender's proportional edit is the reference: pick a vertex or a small selection, drag it, and
// everything inside a radius follows with a smooth weight curve. The radius is adjustable mid-drag
// and the falloff shape is selectable, because a dome wants a different curve from a crease.
const SOFT={on:false,radius:0,shape:'smooth'};
const SOFT_SHAPES=[['smooth','ناعم'],['sphere','كروي'],['linear','خطي'],['sharp','حاد']];
function softRadius(){
 if(SOFT.radius>0)return SOFT.radius;
 let d=0.2;
 try{const b=new THREE.Box3().setFromObject(obj);const sz=b.getSize(new THREE.Vector3());
  d=Math.max(sz.x,sz.y,sz.z)*0.35}catch(e){}
 return Math.max(0.01,d);
}
// t is 0 at the centre and 1 at the radius. smooth = 1 - smoothstep, the curve that reads as a
// dome; sphere is the ball falloff, linear is a straight ramp, sharp is a squared ramp.
function softW(t){
 if(t<=0)return 1;if(t>=1)return 0;
 if(SOFT.shape==='sphere')return Math.sqrt(Math.max(0,1-t*t));
 if(SOFT.shape==='linear')return 1-t;
 if(SOFT.shape==='sharp')return (1-t)*(1-t);
 return 1-(3*t*t-2*t*t*t);
}
function softHud(R){
 try{if(R>0)edTipMsg('نصف قطر النعومة '+R.toFixed(3)+' م · '+(SOFT_SHAPES.find(x=>x[0]===SOFT.shape)||['',''])[1])}catch(e){}
}
let softEl=null;
// the radius is drawn while dragging: a falloff you cannot see is a number you cannot aim
function softRing(c,R,show){
 if(!softEl){softEl=document.createElement('div');softEl.id='ed-soft';
  softEl.style.cssText='position:fixed;border:1.5px dashed rgba(130,220,255,.95);border-radius:50%;'+
   'pointer-events:none;z-index:9999;display:none;box-shadow:0 0 0 1px rgba(0,0,0,.35)';
  document.body.appendChild(softEl)}
 if(!show||!c){softEl.style.display='none';return}
 try{
  const rl=new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld,0).normalize();
  const a=scr(c),b=scr(c.clone().addScaledVector(rl,R));
  const px=Math.max(6,Math.hypot(b.x-a.x,b.y-a.y));
  softEl.style.display='block';
  softEl.style.left=Math.round(a.x-px)+'px';softEl.style.top=Math.round(a.y-px)+'px';
  softEl.style.width=softEl.style.height=Math.round(px*2)+'px';
 }catch(e){softEl.style.display='none'}
}
// weights come off the positions the drag started from, so changing the radius mid-drag re-weights
// cleanly instead of compounding what has already moved
function softBuild(dv){
 if(!SOFT.on||!dv||!dv.p0)return;
 const R=softRadius(),sel=new Set(dv.vs),out=[];
 dv.vs.forEach(i=>out.push({i,w:1,base:dv.p0[i].clone(),sel:1}));
 dv.p0.forEach((p,i)=>{
  if(sel.has(i))return;
  let bd=1e9;
  for(const vi of dv.vs){const d=p.distanceTo(dv.p0[vi]);if(d<bd)bd=d}
  if(bd>=R)return;
  const w=softW(bd/R);
  if(w>0.002)out.push({i,w,base:p.clone()});
 });
 dv.soft=out;dv.softR=R;
}
// ---- numeric move: type the distance, pick an axis, and the selection moves exactly that ----
// The same falloff the drag uses, so a numeric move of one vertex carries its neighbourhood by the
// same weights instead of tearing the surface. A typed slide is also the only way to land a border
// on an exact value when the drag quantises to whole pixels.
const MOVE_AXES=[['x','X'],['y','Y'],['z','Z'],['n','\u22a5']];
let moveAxis='z';
function moveNum(dist,axis){
 if(!core||!on)return null;
 const vs=selVerts();
 // a silent null read as "the field is broken": say what the move needs instead
 if(!vs.length){try{if(window.toast)toast(selV.size||selE.size||selF.size?'الحركة محتاجة رؤوس: بدّل لوضع الرأس':'اختار رأس أو وش الأول وبعدين اكتب المسافة')}catch(e){}return null}
 dist=+dist;if(!isFinite(dist)||!dist)return null;
 const ax=axis||moveAxis;
 const dir=new THREE.Vector3(0,0,0);
 if(ax==='n'){
  let k=0;
  selF.forEach(fi=>{const F0=core.F[fi];if(F0){dir.add(F0.n);k++}});
  if(!k){
   vs.forEach(vi=>core.V[vi].refs.forEach(r=>{
    const nm=r.m.geometry.attributes&&r.m.geometry.attributes.normal;
    if(nm)dir.add(new THREE.Vector3(nm.getX(r.gi),nm.getY(r.gi),nm.getZ(r.gi)).transformDirection(r.m.matrixWorld));
   }));
  }
  if(dir.lengthSq()<1e-9)return null;
  dir.normalize();
 }else{
  dir.set(ax==='x'?1:0,ax==='y'?1:0,ax==='z'?1:0);
 }
 const d=dir.clone().multiplyScalar(dist);
 const p0=core.V.map(v=>v.p.clone());
 const dv={vs,p0,base:vs.map(i=>p0[i].clone())};
 if(SOFT.on)softBuild(dv);
 hist.hold=true;
 vs.forEach((vi,k)=>{core.V[vi].p.copy(dv.base[k]).add(d)});
 const softVs=[];
 if(dv.soft)dv.soft.forEach(s=>{if(s.sel)return;core.V[s.i].p.copy(s.base).addScaledVector(d,s.w);softVs.push(s.i)});
 try{syncGeom(vs.concat(softVs),true)}catch(e){}
 hist.hold=false;histCommit();
 refreshOverlay();
 try{hndPaint()}catch(e){}
 return {axis:ax,dist:dist,moved:vs.length,soft:softVs.length,
  softW:(dv.soft||[]).filter(s=>!s.sel).map(s=>+s.w.toFixed(3)),
  at:vs.map(i=>core.V[i].p.toArray().map(v=>+v.toFixed(4)))};
}
/* m25: what a drag moves is whatever is actually selected, not what the mode button says. With the
   auto-pick on, a tap selects a face while the mode is still the default 'v', and keying off the mode
   made that face impossible to drag at all: the vertex set came back empty and startMove refused. */
function selVerts(){const s=new Set();
 if(selF.size){selF.forEach(fi=>core.F[fi].t.forEach(ti=>core.T[ti].v.forEach(v=>s.add(v))));return [...s]}
 if(selE.size){selE.forEach(ei=>{s.add(core.E[ei].a);s.add(core.E[ei].b)});return [...s]}
 selV.forEach(i=>s.add(i));
 return [...s]}
function hitSel(x,y){
 if(selF.size){const f=pickFace(x,y);return f>=0&&selF.has(f)}
 if(selE.size){const i=pickEdge(x,y);return i>=0&&selE.has(i)}
 const i=pickVertex(x,y);return i>=0&&selV.has(i);
}
function startMove(x,y){
 const vs=selVerts();if(!vs.length)return false;
 const base=vs.map(i=>core.V[i].p.clone());
 const r=document.getElementById('c').getBoundingClientRect();
 const ctr=new THREE.Vector3();vs.forEach(i=>ctr.add(core.V[i].p));ctr.multiplyScalar(1/vs.length);
 const dist=cam.position.distanceTo(ctr);
 const hgt=2*Math.tan(cam.fov*Math.PI/360)*Math.max(.2,dist);
 const wpp=hgt/r.height;
 const rl=new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld,0).normalize();
 const ul=new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld,1).normalize();
 let dir=lockAxis?new THREE.Vector3(lockAxis==='x'?1:0,lockAxis==='y'?1:0,lockAxis==='z'?1:0):null;
 // m25: a face drag follows the face's own normal by default, so a finger that wanders sideways
 // slides the face along its axis instead of shearing the body into slivers. The free move is still
 // there, one tap away on the strip's حر tile (window.__kkGrabFree).
 if(!dir&&!window.__kkGrabFree&&selF.size){
  const f0=selF.values().next().value;const F0=core.F[f0];
  if(F0&&F0.n&&F0.n.lengthSq()>1e-12)dir=F0.n.clone().normalize();
 }
 dragMv={vs,base,x,y,wpp,rl,ul,dir,ctr:ctr.clone()};
 try{if(window.__kkGrabBadge)window.__kkGrabBadge(dir?'محور الوش':'حر')}catch(e){}
 if(SOFT.on){
  dragMv.p0=core.V.map(v=>v.p.clone());
  softBuild(dragMv);
  hist.hold=true;
  softRing(dragMv.ctr,softRadius(),true);
 }
 return true;
}
function syncGeom(vs,final){
 const touched=new Set(),invs=new Map();
 vs.forEach(vi=>core.V[vi].refs.forEach(r=>{
  if(!invs.has(r.m))invs.set(r.m,new THREE.Matrix4().copy(r.m.matrixWorld).invert());
  const p=core.V[vi].p.clone().applyMatrix4(invs.get(r.m));
  r.m.geometry.attributes.position.setXYZ(r.gi,p.x,p.y,p.z);touched.add(r.m)}));
 // mid-drag: only positions; normals and bounds once, when the finger lifts
 bvhClear([...touched]);
 // a move writes positions and nothing else, and both caches over the body were built from where the
 // points were: the screen grid answers a tap with the old screen position of a point that just moved,
 // and the surface label holds normals that are about to be recomputed. The stamp is what both watch.
 geomStamp++;
 if(final)pickWarmLater();   // a warm on every drag frame would rebuild the grid sixty times a second
 touched.forEach(m=>{const g=m.geometry;g.attributes.position.needsUpdate=true;
  if(!final)return;
  try{g.computeVertexNormals();if(g.attributes.normal)g.attributes.normal.needsUpdate=true;g.computeBoundingSphere();g.computeBoundingBox()}catch(e){}});
 if(final&&obj)obj.userData.edited=true;
}
// recompute every triangle's and every face's normal from where the vertices are now. Cheap enough
// to run once when a gesture ends (a cube is 12 triangles), and it is the only thing that keeps
// core.n honest after a grab, since a move writes positions and never rebuilds core.
function coreNormalsRefresh(){
 if(!core||!core.T)return 0;
 const ab=new THREE.Vector3(),ac=new THREE.Vector3(),n=new THREE.Vector3();
 core.T.forEach(t=>{if(!t||!t.v)return;
  const p0=core.V[t.v[0]],p1=core.V[t.v[1]],p2=core.V[t.v[2]];
  if(!p0||!p1||!p2)return;
  ab.subVectors(p1.p,p0.p);ac.subVectors(p2.p,p0.p);
  n.crossVectors(ab,ac);
  if(n.lengthSq()>1e-20)t.n=n.clone().normalize();
 });
 if(core.F)core.F.forEach(F=>{if(!F||!F.t)return;
  n.set(0,0,0);
  F.t.forEach(ti=>{const t=core.T[ti];if(t&&t.n)n.add(t.n)});
  if(n.lengthSq()>1e-20)F.n=n.clone().normalize();
 });
 return 1;
}
function refreshOverlay(){
 if(!root)return;
 if(pV){const a=pV.geometry.attributes.position;
  for(let i=0;i<core.V.length;i++){const p=core.V[i].p;a.setXYZ(i,p.x,p.y,p.z)}
  a.needsUpdate=true;pV.geometry.computeBoundingSphere()}
 if(lE){const a=lE.geometry.attributes.position;let k=0;
  core.E.forEach(e=>{const p=core.V[e.a].p,q=core.V[e.b].p;a.setXYZ(k++,p.x,p.y,p.z);a.setXYZ(k++,q.x,q.y,q.z)});
  a.needsUpdate=true;lE.geometry.computeBoundingSphere()}
 if(fF){const a=fF.geometry.attributes.position;let k=0;
  selF.forEach(fi=>core.F[fi].t.forEach(ti=>core.T[ti].v.forEach(vi=>{const p=core.V[vi].p;a.setXYZ(k++,p.x,p.y,p.z)})));
  a.needsUpdate=true}
 // m23: the pink border round the selection is its own geometry and was only rebuilt when the
 // selection changed, so a grab left it behind at the old place and it read as a detached wedge.
 try{const t=performance.now();
  if(selF.size&&(!window.__bfT||t-window.__bfT>28)){window.__bfT=t;paintFaceBorder()}}catch(e){}
 try{if(normalsOn)normalsPaint()}catch(e){}
}
// ---- snap: the move lands on a grid step, or sticks onto a vertex that is not moving ----
let snapOn=false,snapFix=0;
const SNAP_STEPS=[0,.1,.25,.5,1];
function snapStep(){if(snapFix>0)return snapFix;
 let d=1;try{const b=new THREE.Box3().setFromObject(obj);const sz=b.getSize(new THREE.Vector3());d=Math.max(sz.x,sz.y,sz.z)/16}catch(e){}
 for(const n of [.005,.01,.025,.05,.1,.25,.5,1,2,5])if(d<=n)return n;return 5}
function snapPoint(p){const s=snapStep();return p.set(Math.round(p.x/s)*s,Math.round(p.y/s)*s,Math.round(p.z/s)*s)}
function snapD(dv,d,px,py){
 if(!snapOn)return d;
 const vs=dv.vs;if(!vs.length)return d;
 const set=dv.vsSet||(dv.vsSet=new Set(vs));
 const s=snapStep();
 const r=dv.rect||(dv.rect=document.getElementById('c').getBoundingClientRect());
 const proj=p=>{const v=p.clone().project(cam);return [(v.x*.5+.5)*r.width+r.left,(-v.y*.5+.5)*r.height+r.top]};
 let tgt=-1,bd=13;
 for(let j2=0;j2<core.V.length;j2++){
  if(set.has(j2))continue;
  const q=proj(core.V[j2].p);const dd=Math.hypot(q[0]-px,q[1]-py);
  if(dd<bd){bd=dd;tgt=j2}}
 if(tgt>=0){
  let k=-1,kd=1e9;const p=new THREE.Vector3();
  for(let m=0;m<vs.length;m++){
   p.copy(dv.base[m]).add(d);const q=proj(p);const dd=Math.hypot(q[0]-px,q[1]-py);
   if(dd<kd){kd=dd;k=m}}
  if(k>=0){const q=core.V[tgt].p;p.copy(dv.base[k]).add(d);
   d.x+=q.x-p.x;d.y+=q.y-p.y;d.z+=q.z-p.z;window.__snapLast={hit:'v',px:Math.round(bd),tgt};return d}
 }
 const c=new THREE.Vector3();
 vs.forEach((vi,m)=>c.add(dv.base[m]));c.multiplyScalar(1/vs.length).add(d);
 const t=snapPoint(c.clone());
 d.x+=t.x-c.x;d.y+=t.y-c.y;d.z+=t.z-c.z;
 window.__snapLast={hit:'g',step:s};
 return d;
}
// ---- 3D cursor: a point you place with a tap; new objects appear there ----
let curArm=false,curG=null;
window.cur3={on:false,p:new THREE.Vector3()};
function curObj(){
 if(curG)return curG;
 curG=new THREE.Group();curG.userData.name='مؤشر 3D';curG.visible=false;
 const L=(a,b,c)=>{const g=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...a),new THREE.Vector3(...b)]);
  const m=new THREE.LineBasicMaterial({color:c,depthTest:false,transparent:true,opacity:.95});const l=new THREE.Line(g,m);l.renderOrder=999;return l};
 const k=.12;
 curG.add(L([-k,0,0],[k,0,0],0xff5566),L([0,-k,0],[0,k,0],0x66dd77),L([0,0,-k],[0,0,k],0x5599ff));
 const dot=new THREE.Mesh(new THREE.SphereGeometry(.022,10,8),new THREE.MeshBasicMaterial({color:0xffffff,depthTest:false}));
 dot.renderOrder=1000;curG.add(dot);
 S.add(curG);return curG;
}
function setCursor(v){
 curObj().position.copy(v);curG.visible=true;window.cur3.on=true;window.cur3.p.copy(v);
}
function placeCursor(x,y){
 const r=document.getElementById('c').getBoundingClientRect();
 ray.setFromCamera(new THREE.Vector2((x-r.left)/r.width*2-1,-((y-r.top)/r.height)*2+1),cam);
 const objs=(core&&core.meshes&&core.meshes.length)?core.meshes:(obj?meshesOf(obj):[]);
 let hit=null;
 if(objs.length)hit=ray.intersectObjects(objs,false)[0]||null;
 if(!hit){const p=new THREE.Plane(new THREE.Vector3(0,1,0),0);const out=new THREE.Vector3();
  if(ray.ray.intersectPlane(p,out))hit={point:out};}
 if(!hit)return false;
 setCursor(hit.point.clone());
 return true;
}
function applyMove(x,y){
 if(!dragMv)return;
 window.__edMoves=(window.__edMoves||0)+1;
 const dx=x-dragMv.x,dy=y-dragMv.y;
 let d=dragMv.rl.clone().multiplyScalar(dx*dragMv.wpp).add(dragMv.ul.clone().multiplyScalar(-dy*dragMv.wpp));
 if(dragMv.dir){const w=dx*dragMv.wpp*dragMv.rl.dot(dragMv.dir)-dy*dragMv.wpp*dragMv.ul.dot(dragMv.dir);d=dragMv.dir.clone().multiplyScalar(w)}
 d=snapD(dragMv,d,x,y);
 dragMv.vs.forEach((vi,k)=>{core.V[vi].p.copy(dragMv.base[k]).add(d)});
 syncGeom(dragMv.vs,false);
 if(dragMv.soft&&dragMv.soft.length){
  const softVs=[];
  dragMv.soft.forEach(s=>{if(s.sel)return;core.V[s.i].p.copy(s.base).addScaledVector(d,s.w);softVs.push(s.i)});
  if(softVs.length)syncGeom(softVs,false);
  softRing(dragMv.ctr.clone().add(d),dragMv.softR,true);
 }
 refreshOverlay();
}
// ---- extrude: pull the selected faces out of the mesh ----
function matOf(m,fi){const gs=m.geometry&&m.geometry.groups;if(!gs||!gs.length)return 0;const p=fi*3;
 for(const gr of gs){if(p>=gr.start&&p<gr.start+gr.count)return gr.materialIndex}return 0}
function localIdx(m,cv){const r=core.V[cv].refs.find(r=>r.m===m);return r?r.gi:-1}
// ---- uv continuation: a new corner takes the uv the source face's own mapping gives it ----
function triUVof(m,g){
 const g0=m.geometry,u=g0&&g0.attributes&&g0.attributes.uv;if(!u)return null;
 const ix=g0.index?g0.index.array:null;
 const a=ix?ix[g*3]:g*3,b=ix?ix[g*3+1]:g*3+1,c=ix?ix[g*3+2]:g*3+2;
 if(a>=u.count||b>=u.count||c>=u.count)return null;
 return [[u.getX(a),u.getY(a)],[u.getX(b),u.getY(b)],[u.getX(c),u.getY(c)]];
}
// the source triangle's corners (world) and uvs define a plane-to-uv map; any point on that
// plane, or the same point pushed off it, continues the texture at the same scale
function planeUV(P,UV,q){
 const e1=new THREE.Vector3().subVectors(P[1],P[0]),e2=new THREE.Vector3().subVectors(P[2],P[0]);
 const n=new THREE.Vector3().crossVectors(e1,e2);
 if(n.lengthSq()<1e-16)return null;
 n.normalize();
 const d=new THREE.Vector3().subVectors(q,P[0]);
 d.addScaledVector(n,-d.dot(n));
 const a11=e1.dot(e1),a12=e1.dot(e2),a22=e2.dot(e2),b1=d.dot(e1),b2=d.dot(e2);
 const det=a11*a22-a12*a12;if(Math.abs(det)<1e-12)return null;
 const s=(b1*a22-b2*a12)/det,t=(a11*b2-a12*b1)/det;
 return [UV[0][0]+s*(UV[1][0]-UV[0][0])+t*(UV[2][0]-UV[0][0]),
         UV[0][1]+s*(UV[1][1]-UV[0][1])+t*(UV[2][1]-UV[0][1])];
}
// ---- uv self-heal: a face whose mapping does not sit on its own plane, or that collapses to
// one texel, is a legacy defect. Rebuild just those faces, from the object's own projection ----
// switch it off here, one line: false
const HEAL_UV=true;
function boxUVat(x,y,z,nx,ny,nz){
 const ax=Math.abs(nx),ay=Math.abs(ny),az=Math.abs(nz);
 if(ay>=ax&&ay>=az)return [x,z];
 if(ax>=az)return [z,y];
 return [x,y];
}
function healUVs(m,force){
 if(!HEAL_UV||window.__healOn===0)return 0; // مفتاح الإعدادات
 if(!m||!m.geometry)return 0;
 if(!force&&m.userData&&m.userData._uvh)return 0;
 const g=m.geometry;if(!g.attributes||!g.attributes.uv)return 0;
 const mat=m.material;const textured=Array.isArray(mat)?mat.some(x=>x&&x.map):!!(mat&&mat.map);
 if(!textured)return 0; // a flat colour on an untextured material is a look, not a defect
 const pos=g.attributes.position,uv=g.attributes.uv,nor=g.attributes.normal;
 const idx=g.index?g.index.array:null;
 const n=idx?idx.length:pos.count,tri=[];
 for(let i=0;i+2<n;i+=3)tri.push([idx?idx[i]:i,idx?idx[i+1]:i+1,idx?idx[i+2]:i+2]);
 if(!tri.length)return 0;
 const P=i=>new THREE.Vector3().fromBufferAttribute(pos,i);
 const UV=i=>[uv.getX(i),uv.getY(i)];
 const eq=(i,j)=>Math.abs(uv.getX(i)-uv.getX(j))<1e-6&&Math.abs(uv.getY(i)-uv.getY(j))<1e-6;
 const bad=tri.map(t=>eq(t[0],t[1])||eq(t[1],t[2])||eq(t[0],t[2])); // collapsed to one texel
 // a face whose two triangles do not share one mapping across their common edge is broken too
 const V=tri.map(t=>[P(t[0]),P(t[1]),P(t[2])]);
 const em=new Map();
 tri.forEach((t,ti)=>{for(let k=0;k<3;k++){const a=t[k],b=t[(k+1)%3];const kk=a<b?a+'_'+b:b+'_'+a;let r=em.get(kk);if(!r){r=[];em.set(kk,r)}r.push(ti)}});
 em.forEach(list=>{
  if(list.length!==2)return;
  const [ti,tj]=list;if(bad[ti]&&bad[tj])return;
  const T=tri[tj],A=V[ti];
  // the corner of the second triangle that the first does not have
  const far=T.find(ci=>ci!==tri[ti][0]&&ci!==tri[ti][1]&&ci!==tri[ti][2]);
  if(far===undefined)return;
  const q=P(far);
  const nn=new THREE.Vector3().subVectors(A[1],A[0]).cross(new THREE.Vector3().subVectors(A[2],A[0]));
  const area=nn.length();
  if(area<1e-9)return;
  nn.normalize();
  // only judge faces that lie in one plane: a curved surface is not a defect
  let planar=true;
  T.forEach(ci=>{if(Math.abs(new THREE.Vector3().subVectors(P(ci),A[0]).dot(nn))>1e-4*Math.max(1,area))planar=false});
  if(!planar)return;
  const pred=planeUV(A,[UV(tri[ti][0]),UV(tri[ti][1]),UV(tri[ti][2])],q);
  if(!pred)return;
  const au=UV(far);
  if(Math.abs(pred[0]-au[0])>2e-3||Math.abs(pred[1]-au[1])>2e-3){bad[ti]=true;bad[tj]=true}
 });
 if(!bad.some(x=>x)){if(m.userData)m.userData._uvh=1;return 0}
 // a face that leans on a broken corner is broken too, so the damage spreads over the patch
 for(let pass=0;pass<3;pass++){
  const dirty=new Set();
  tri.forEach((t,ti)=>{if(bad[ti])t.forEach(ci=>dirty.add(ci))});
  let grew=0;
  tri.forEach((t,ti)=>{if(bad[ti])return;if(t.some(ci=>dirty.has(ci))){bad[ti]=true;grew++}});
  if(!grew)break;
 }
 const N=V.map(v=>new THREE.Vector3().subVectors(v[1],v[0]).cross(new THREE.Vector3().subVectors(v[2],v[0])).normalize());
 const boxOf=(ti,k,NN2)=>{const p=V[ti][k];return boxUVat(p.x,p.y,p.z,NN2.x,NN2.y,NN2.z)};
 // where the object's healthy faces sit in uv, so a healed face lines up with them
 // fit the healthy faces' own mapping: uv = s*box + o. A legacy patch can carry its own scale,
 // so a fixed 1:1 box projection stretches the healed faces against the ones that survived
 let su=1,sv=1,ou=0,ov=0,on=0,mbx=0,mby=0,mau=0,mav=0;
 const smp=[];
 tri.forEach((t,ti)=>{if(bad[ti])return;for(let k=0;k<3;k++){const b2=boxOf(ti,k,N[ti]);
  smp.push([b2[0],b2[1],uv.getX(t[k]),uv.getY(t[k])]);
  mbx+=b2[0];mby+=b2[1];mau+=uv.getX(t[k]);mav+=uv.getY(t[k]);on++}});
 const fitOn=arr=>{
  let n2=arr.length;if(!n2)return null;
  let bx=0,by=0,au=0,av=0;
  arr.forEach(q=>{bx+=q[0];by+=q[1];au+=q[2];av+=q[3]});
  bx/=n2;by/=n2;au/=n2;av/=n2;
  let vx=0,cx=0,vy=0,cy=0;
  arr.forEach(q=>{const dx=q[0]-bx,dy=q[1]-by;vx+=dx*dx;cx+=dx*(q[2]-au);vy+=dy*dy;cy+=dy*(q[3]-av)});
  let a=vx>1e-9?cx/vx:1,b=vy>1e-9?cy/vy:1;
  if(!isFinite(a)||Math.abs(a)<1e-6)a=1;
  if(!isFinite(b)||Math.abs(b)<1e-6)b=1;
  return {sx:a,sy:b,ox:au-a*bx,oy:av-b*by,n:n2};
 };
 if(on){
  // one pass to drop samples that disagree with the rest (a half-broken face can still look clean),
  // then fit again on what is left
  const p1=fitOn(smp);
  if(p1){
   const res=q=>Math.abs(q[2]-(p1.sx*q[0]+p1.ox))+Math.abs(q[3]-(p1.sy*q[1]+p1.oy));
   const rs=smp.map(res).sort((a,b)=>a-b);
   const cut=Math.max(1e-4,rs[Math.floor(rs.length*.6)]*2);
   const keep=smp.filter(q=>res(q)<=cut);
   const p2=fitOn(keep.length>=6?keep:smp)||p1;
   su=p2.sx;sv=p2.sy;ou=p2.ox;ov=p2.oy;on=p2.n;
  }
 }
 // the first pass can miss a face that only lost one corner: once the object's own mapping is
 // known, anything that does not sit on it is broken too
 if(on>=6){
  let grew=0;
  tri.forEach((t,ti)=>{for(let k=0;k<3;k++){const b2=boxOf(ti,k,N[ti]);
   if(Math.abs(su*b2[0]+ou-uv.getX(t[k]))>2e-3||Math.abs(sv*b2[1]+ov-uv.getY(t[k]))>2e-3){if(!bad[ti]){bad[ti]=true;grew++}break}}});
  if(grew)for(let pass=0;pass<3;pass++){
   const dirty=new Set();
   tri.forEach((t,ti)=>{if(bad[ti])t.forEach(ci=>dirty.add(ci))});
   let g2=0;
   tri.forEach((t,ti)=>{if(bad[ti])return;if(t.some(ci=>dirty.has(ci))){bad[ti]=true;g2++}});
   if(!g2)break;
  }
 }
 window.__fit={on:+on,su:+su.toFixed(4),sv:+sv.toFixed(4),ou:+ou.toFixed(4),ov:+ov.toFixed(4),bad:bad.filter(x=>x).length,tris:tri.length};
 const NP=[],NU=[],NN=[],NI=[],map=new Map();
 const addCorner=(ci,u,v2)=>{
  const key=ci+'|'+u.toFixed(5)+'|'+v2.toFixed(5);
  let id=map.get(key);if(id!==undefined)return id;
  id=NP.length/3;NP.push(pos.getX(ci),pos.getY(ci),pos.getZ(ci));NU.push(u,v2);
  if(nor)NN.push(nor.getX(ci),nor.getY(ci),nor.getZ(ci));
  map.set(key,id);return id;
 };
 let healed=0,hf=0;
 tri.forEach((t,ti)=>{
  if(bad[ti])hf++;
  for(let k=0;k<3;k++){
   const ci=t[k];let u=uv.getX(ci),v2=uv.getY(ci);
   if(bad[ti]){const b2=boxOf(ti,k,N[ti]);u=su*b2[0]+ou;v2=sv*b2[1]+ov;healed++}
   NI.push(addCorner(ci,u,v2));
  }
 });
 if(!healed){if(m.userData)m.userData._uvh=1;return 0}
 const ng=new THREE.BufferGeometry();
 ng.setAttribute('position',new THREE.Float32BufferAttribute(NP,3));
 ng.setAttribute('uv',new THREE.Float32BufferAttribute(NU,2));
 if(NN.length===NP.length)ng.setAttribute('normal',new THREE.Float32BufferAttribute(NN,3));
 ng.setIndex(NI);
 (g.groups||[]).forEach(gr=>ng.addGroup(gr.start,gr.count,gr.materialIndex));
 try{ng.computeBoundingSphere();ng.computeBoundingBox()}catch(e){}
 if(m.geometry!==ng)m.geometry.dispose();
 m.geometry=ng;
 if(m.userData)m.userData._uvh=1;
 return hf; // faces repaired
}
// heal every mesh of an object; returns how many faces were repaired
window.healUVsOf=function(o,force){
 let n=0;if(!o)return 0;
 try{const ms=[];o.traverse(x=>{if(x.isMesh&&!x.userData.shadow&&x.geometry&&x.geometry.attributes&&x.geometry.attributes.uv)ms.push(x)});
  ms.forEach(m=>{try{n+=healUVs(m,force)}catch(e){}})}catch(e){}
 return n;
};
// ---- uv carry: the texture the mesh already had, kept on every point an op writes ----
// A bevel, an inset or a loop cut puts new points on faces that were already there, and each of
// those points lies in the plane of a triangle the mesh had a moment ago. That triangle's own
// mapping is defined at that spot, so reading it there carries the texture through the new face.
// Before this, a new corner was handed the uv of the vertex it was cut from, so a chamfer strip sat
// on one texel and the texture smeared along it. The read happens per corner, before the corners are
// welded: two corners on one point that need two mappings become two vertices, which is a uv seam.
function uvCarrySetup(g){
 const uvA=g&&g.attributes&&g.attributes.uv,pos=g&&g.attributes&&g.attributes.position;
 if(!uvA||!pos)return null;
 let look=null;
 try{look=(window.kkUV&&window.kkUV.look)?window.kkUV.look(g,new THREE.Matrix4()):null}catch(e){look=null}
 if(!look)return null;
 const oldV=new Set();
 for(let i=0;i<pos.count;i++)oldV.add(pos.getX(i).toFixed(5)+','+pos.getY(i).toFixed(5)+','+pos.getZ(i).toFixed(5));
 const D=window.__uvCarry||(window.__uvCarry={n:0,hit:0,miss:0});
 return c=>{
  if(!c||!c.p)return c;
  const k=c.p.x.toFixed(5)+','+c.p.y.toFixed(5)+','+c.p.z.toFixed(5);
  // a corner that sits on a vertex the mesh already had keeps the uv it came in with: that is the
  // side of a seam it belongs to, and a lookup would have to guess between them
  if(oldV.has(k))return c;
  D.n++;
  const q=look(c.p,true);
  if(q&&isFinite(q[0])&&isFinite(q[1])){c.uv=[q[0],q[1]];D.hit++}else D.miss++;
  return c;
 };
}
function commitMesh(m,verts,tris,skip,harden,skipKeys){
 const g=m.geometry,pos=g.attributes.position,uvA=g.attributes.uv,norA=g.attributes.normal;
 // the geometry is about to be rewritten, so any tree over the old positions is stale
 try{g.boundsTree=null}catch(e){}geomStamp++;pickWarmLater();
 const idx=g.index?g.index.array:[...Array(pos.count).keys()];
 const gs=(g.groups&&g.groups.length)?g.groups:[{start:0,count:idx.length,materialIndex:0}];
 // The skip set a bevel hands over is built from core.T[ti].g, which is a triangle ordinal in the
 // geometry core was built from. commitMesh rewrites the index array (it merges corners that share a
 // position and uv, and drops slivers), so those ordinals stop naming the same triangles as soon as
 // any earlier op has committed. The count still matches, so nothing looks wrong, but the bevel then
 // drops the cells it meant to keep and keeps the ones it meant to rebuild - and the seams it should
 // have closed stay open (32 of them on the subdivided car, all one cell long, on the cell lattice).
 // When the caller can name its triangles by position instead, that is what is used.
 const _kpos=skipKeys?(ix=>{const p=new THREE.Vector3().fromBufferAttribute(pos,ix).applyMatrix4(m.matrixWorld);
  return Math.round(p.x*1e4)+','+Math.round(p.y*1e4)+','+Math.round(p.z*1e4)}):null;
 const _k3=skipKeys?((a,b,c)=>[_kpos(a),_kpos(b),_kpos(c)].sort().join('|')):null;
 const R=i=>i>=0?i:(-i-1);
 // every triangle becomes three corners with their own uv and normal, so a vertex shared by a
 // top face and a side wall can hold both mappings instead of smearing one of them
 const cornerAt=ix=>({p:new THREE.Vector3().fromBufferAttribute(pos,ix),
  uv:uvA?[uvA.getX(ix),uvA.getY(ix)]:null,n:norA?[norA.getX(ix),norA.getY(ix),norA.getZ(ix)]:null});
 const corners=(a,b,c)=>[cornerAt(a),cornerAt(b),cornerAt(c)];
 const carry=uvCarrySetup(g);
 const byMat=new Map();
 gs.forEach(gr=>{const arr=byMat.get(gr.materialIndex)||[];
  for(let i=gr.start;i<gr.start+gr.count;i+=3){
   if(skipKeys){if(_k3(idx[i],idx[i+1],idx[i+2])&&skipKeys.has(_k3(idx[i],idx[i+1],idx[i+2])))continue}
   else if(skip&&skip.has(i/3))continue;
   arr.push({c:corners(idx[i],idx[i+1],idx[i+2])})}
  byMat.set(gr.materialIndex,arr)});
 const tops=[];
 tris.forEach(t=>{const arr=byMat.get(t.mat)||[];
  let bad=false;
  const C=[0,1,2].map(k=>{const ix=k===0?t.a:(k===1?t.b:t.c);
   if(ix>=0){const o=cornerAt(ix);const fn=t.n3&&t.n3[k];
    return {p:o.p,uv:(t.uv&&t.uv[k])||o.uv,n:fn||o.n,fixed:!!fn}}
   const v=verts[R(ix)];
   if(!v){bad=true;return {p:new THREE.Vector3(),uv:null,n:null}}
   return {p:new THREE.Vector3(v.p[0],v.p[1],v.p[2]),uv:(t.uv&&t.uv[k])||v.uv||null,n:v.n||null}});
  if(bad)return;
  if(carry)C.forEach(carry);
  arr.push({c:C,top:!!t.top,ref:t});byMat.set(t.mat,arr)});
 const mats=[...byMat.keys()].filter(k=>byMat.get(k).length).sort((a,b)=>(a===undefined?0:a)-(b===undefined?0:b));
 const P=[],U=[],N=[],IDX=[],keyMap=new Map(),ng0=[];
 const addCorner=c=>{
  const k=[c.p.x.toFixed(4),c.p.y.toFixed(4),c.p.z.toFixed(4),c.uv?c.uv[0].toFixed(4):'x',c.uv?c.uv[1].toFixed(4):'x'].join('|')
   +(c.fixed&&c.n?('|n'+c.n.map(v=>v.toFixed(3)).join(',')):'');
  let id=keyMap.get(k);
  if(id===undefined){id=P.length/3;P.push(c.p.x,c.p.y,c.p.z);if(c.uv)U.push(c.uv[0],c.uv[1]);if(c.n)N.push(c.n[0],c.n[1],c.n[2]);keyMap.set(k,id)}
  else if(N.length){const b=id*3;if(!N[b]&&!N[b+1]&&!N[b+2]&&c.n){N[b]=c.n[0];N[b+1]=c.n[1];N[b+2]=c.n[2]}}
  return id};
 let tri=0;
 // the polygon cage: every written triangle either belongs to a polygon the caller handed us (the
 // ring it was cut from) or is a triangle on its own. Kept on the mesh so the subdivision surface can
 // read the cage the tools actually built instead of guessing it back out of the triangles.
 const cage=[],cageSeen=new Set();
 mats.forEach(k=>{const arr=byMat.get(k);const start=IDX.length;
  arr.forEach(rec=>{const a=addCorner(rec.c[0]),b=addCorner(rec.c[1]),c=addCorner(rec.c[2]);
   if(a===b||b===c||a===c)return;
   // an edge split can leave a triangle with no area: it covers nothing, so drop it instead of drawing a sliver
   const q0=rec.c[0].p,q1=rec.c[1].p,q2=rec.c[2].p;
   const ax=q1.x-q0.x,ay=q1.y-q0.y,az=q1.z-q0.z,bx=q2.x-q0.x,by=q2.y-q0.y,bz=q2.z-q0.z;
   const cx=ay*bz-az*by,cy=az*bx-ax*bz,cz=ax*by-ay*bx;
   if(cx*cx+cy*cy+cz*cz<1e-16)return;
   IDX.push(a,b,c);if(rec.top)tops.push({m,fi:tri});tri++;
   const rf=rec.ref;
   if(rf&&rf.polyId!==undefined&&rf.ring){
    const rs=rf.rings||[rf.ring];
    rs.forEach((rg,bi)=>{const pid=rf.polyId+'#'+bi;
     if(cageSeen.has(pid))return;cageSeen.add(pid);cage.push({v:rg,mat:rf.mat===undefined?0:rf.mat})})
   }else{
    cage.push({v:[[q0.x,q0.y,q0.z],[q1.x,q1.y,q1.z],[q2.x,q2.y,q2.z]],mat:rf&&rf.mat!==undefined?rf.mat:(k===undefined?0:k)})
   }});
  if(IDX.length>start)ng0.push({start,count:IDX.length-start,mat:k===undefined?0:k});
 });
 const ng=new THREE.BufferGeometry();
 ng.setAttribute('position',new THREE.Float32BufferAttribute(P,3));
 if(U.length===P.length/3*2)ng.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));
 if(N.length===P.length/3*3)ng.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));
 ng.setIndex(IDX);
 ng0.forEach(gr=>ng.addGroup(gr.start,gr.count,gr.mat));
 // harden normals (Blender's bevel option): average each vertex's triangles weighted by AREA, so a
 // big flat face outvotes the thin strip it now shares its rim with. A plain average tilts the rim
 // of a chamfered cube by up to 40.8 degrees - the flat face shades like a dome - where the area
 // weighted one holds it at the face's own normal and only the strip blends along its arc.
 if(harden){
  const PA=ng.attributes.position.array,IA=ng.index.array,NN=new Float32Array(PA.length);
  for(let i=0;i<IA.length;i+=3){
   const a=IA[i]*3,b=IA[i+1]*3,c=IA[i+2]*3;
   const ax=PA[b]-PA[a],ay=PA[b+1]-PA[a+1],az=PA[b+2]-PA[a+2];
   const bx=PA[c]-PA[a],by=PA[c+1]-PA[a+1],bz=PA[c+2]-PA[a+2];
   const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
   const L=Math.hypot(nx,ny,nz);if(L<1e-12)continue;
   const A=L*0.5,w=A*A;   // area squared: Blender writes per-loop custom normals that take the
   // neighbouring original face's normal; with one normal per vertex, squaring the area gets the
   // same crisp flat face without a custom-normal layer
   [a,b,c].forEach(o=>{NN[o]+=nx*w;NN[o+1]+=ny*w;NN[o+2]+=nz*w});
  }
  for(let i=0;i<NN.length;i+=3){const L=Math.hypot(NN[i],NN[i+1],NN[i+2])||1;NN[i]/=L;NN[i+1]/=L;NN[i+2]/=L}
  ng.setAttribute('normal',new THREE.Float32BufferAttribute(NN,3));
 } else ng.computeVertexNormals();
 try{ng.computeBoundingSphere();ng.computeBoundingBox()}catch(e){}
 if(m.geometry&&m.geometry!==ng)m.geometry.dispose();
 m.geometry=ng;
 // A cage edge that only one ring holds is a T-junction: one ring runs straight past a point that
 // another ring splits the same line at, so the subdivision sees two faces meeting along different
 // edges and the surface opens there. Split the long edge at every cage point that lies on it. The
 // points sit on the line, so the shape does not move and the two rings agree.
 {
  const ckP=p=>Math.round(p[0]*1e4)+','+Math.round(p[1]*1e4)+','+Math.round(p[2]*1e4);
  const uniqP=new Map();
  const reg=()=>{uniqP.clear();cage.forEach(r=>{r.ks=r.v.map(ckP);r.ks.forEach((k,i)=>{if(!uniqP.has(k))uniqP.set(k,r.v[i])})})};
  reg();
  for(let pass=0;pass<64;pass++){
   const cnt=new Map();
   cage.forEach(r=>{const ks=r.ks;for(let i=0;i<ks.length;i++){const a=ks[i],b=ks[(i+1)%ks.length];if(a===b)continue;
    const kk=a<b?a+'|'+b:b+'|'+a;cnt.set(kk,(cnt.get(kk)||0)+1)}});
   let done=false;
   cnt.forEach((n,kk)=>{
    if(done||n!==1)return;
    const bar=kk.indexOf('|'),A=kk.slice(0,bar),B=kk.slice(bar+1);
    const pa=uniqP.get(A),pb=uniqP.get(B);
    if(!pa||!pb)return;
    const bx=pb[0]-pa[0],by=pb[1]-pa[1],bz=pb[2]-pa[2],L2=bx*bx+by*by+bz*bz;
    if(L2<1e-20)return;
    const mid=[];
    uniqP.forEach((q,k)=>{
     if(k===A||k===B)return;
     const px=q[0]-pa[0],py=q[1]-pa[1],pz=q[2]-pa[2];
     const t=(px*bx+py*by+pz*bz)/L2;
     if(t<=1e-6||t>=1-1e-6)return;
     const dx=px-t*bx,dy=py-t*by,dz=pz-t*bz;
     if(dx*dx+dy*dy+dz*dz>1e-9*L2)return;
     mid.push({t,v:q});
    });
    if(!mid.length)return;
    mid.sort((x,y)=>x.t-y.t);
    const add=mid.map(o=>o.v);
    let ins=false;
    cage.forEach(r=>{if(ins)return;const ks=r.ks,ia=ks.indexOf(A),ib=ks.indexOf(B);
     if(ia<0||ib<0)return;
     if((ia+1)%ks.length===ib){r.v.splice(ib,0,...add);ins=true}
     else if((ib+1)%ks.length===ia){r.v.splice(ia,0,...add.slice().reverse());ins=true}
    });
    if(ins){reg();done=true}
   });
   if(!done)break;
  }
 }
 // One face, one ring. Two rings over the same surface are a non-manifold edge wherever their
 // outlines meet - three or four owners on one edge instead of two - and an op that writes a polygon
 // over triangles it leaves behind makes exactly that. Two rules run here, both safe by construction
 // because neither can leave an edge with a single owner:
 //   1. a ring whose points are exactly another ring's points is the same face written twice;
 //   2. a ring every one of whose edges is already held by two other rings adds no face of its own.
 // A ring that still owns an edge is never dropped, so the cage cannot open here. Where a polygon
 // only partly covers the rings under it this does nothing - there the op itself has to write the
 // union boundary, as the merge does.
 if(window.CAGE_RING_FIX!==0&&cage.length>1){
  const kk=q=>Math.round(q[0]*1e4)+','+Math.round(q[1]*1e4)+','+Math.round(q[2]*1e4);
  const sig=r=>r.v.map(kk).slice().sort().join(';');
  const seen=new Map(),drop=new Set();
  cage.forEach((r,i)=>{const s2=sig(r);if(seen.has(s2)){drop.add(i);return}seen.set(s2,i)});
  const exact=drop.size;
  const owners=()=>{const m=new Map();
   cage.forEach((r,i)=>{if(drop.has(i))return;const ks=r.v.map(kk);
    for(let k=0;k<ks.length;k++){const a=ks[k],b=ks[(k+1)%ks.length];if(a===b)continue;
     const key=a<b?a+'|'+b:b+'|'+a;m.set(key,(m.get(key)||0)+1)}});
   return m};
  let removed=0;
  for(let pass=0;pass<8;pass++){
   const own=owners();let hit=false;
   const order=[...cage.keys()].filter(i=>!drop.has(i)).sort((a,b)=>cage[a].v.length-cage[b].v.length);
   for(const i of order){
    const ks=cage[i].v.map(kk);let ok=ks.length>=3;
    for(let k=0;k<ks.length&&ok;k++){const a=ks[k],b=ks[(k+1)%ks.length];
     if(a===b){ok=false;break}
     const key=a<b?a+'|'+b:b+'|'+a;
     if((own.get(key)||0)<3)ok=false}
    if(ok){drop.add(i);removed++;hit=true}
   }
   if(!hit)break;
  }
  if(drop.size)for(let i=cage.length-1;i>=0;i--)if(drop.has(i))cage.splice(i,1);
  try{window.__cageFix={exact,removed,rings:cage.length}}catch(e){}
 }
 try{m.userData.edCage={rings:cage}}catch(e){}

 // the repair pass is for a mesh whose mapping is already broken (a scene saved before the carry
 // existed). When the op carried a real mapping through, running it here would only overwrite good
 // uv with a box projection: a cylinder's own mapping does not fit a box, so the repair read every
 // face of it as damaged. The «صلّح الخامة» button still forces it on a mesh that needs it.
 try{if(!carry&&m.material&&(Array.isArray(m.material)?m.material.some(x=>x&&x.map):m.material.map))healUVs(m)}catch(e){}
 return tops;
}
// ---- extrude slide: keep the pre-extrude mesh so the distance can be dragged ----
let exSnap=null,exObj=null;
function extrudeSel(f){
 edNumShow('extrude');
 if(!selF.size){if(window.alert)alert('اختار وش الأول (وضع الوش) وبعدين سحب');return false}
 {
  // every gesture takes its own snapshot. Keeping the previous one (what this did) meant a second
  // extrude in the same session dragged from a copy of the mesh taken before the first one: the drag
  // restored that copy, so the earlier extrude was thrown away and the selection it replayed was the
  // earlier one's. Two extrudes in a row never worked.
  try{let pl=0;
   try{const pts=[];selF.forEach(fi=>{const F=core.F[fi];if(!F)return;F.t.forEach(ti=>core.T[ti].v.forEach(vi=>pts.push(scr(core.V[vi].p))))});
    for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++){const d=Math.hypot(pts[i].x-pts[j].x,pts[i].y-pts[j].y);if(d>pl)pl=d}
   }catch(e){pl=0}
   exSnap={g:core.meshes.map(m=>({m,g:m.geometry.clone()})),seams:[...seams],sel:[...selF],px:pl||180};exSnap.ref=edSelDiag();try{exSnap.nSeam=((obj&&obj.userData&&obj.userData.edSeams)||[]).length}catch(e){exSnap.nSeam=0}exObj=obj}catch(e){exSnap=null}
 }
 return extrudeAuto(f);
}
// the automatic extrude is 10% of the selection's shortest side (1 cm floor). The old automatic was
// 12% of the selection's diagonal, which on a wide face is a jump, and nothing said what it used.
function extrudeAuto(meters,mode){
 const auto=(meters===undefined||meters===null);
 const m=auto?edAutoMeters(0.10,0.01):+meters;
 const out=doExtrude(m,mode);
 if(out&&auto){pSet('extrude',m);edNumShow('extrude');edNumPaint();edSay('سحب',m)}
 return out;
}
// Blender's "Extrude Faces Along Normals": the region extrude, then every new vert moves along its
// own vertex normal.
function extrudeNormalSel(f){
 if(!selF.size){if(window.alert)alert('اختار وش الأول (وضع الوش) وبعدين سحب');return false}
 return extrudeAuto(f,'normal');
}
// Blender's "Extrude Individual Faces": every face leaves along its own normal, so the faces come
// apart instead of moving as one slab. Each face keeps its own copy of its verts, which is what
// makes the gap: a vert shared by two selected faces becomes two verts, one per face.
function extrudeIndivSel(f){
 if(!selF.size){if(window.alert)alert('اختار وش الأول (وضع الوش) وبعدين سحب');return false}
 return extrudeAuto(f,'indiv');
}
function extrudeSlide(f){
 if(!exSnap||exObj!==obj||!on)return false;
 try{exSnap.g.forEach(sn=>{try{sn.m.geometry.dispose()}catch(e){}sn.m.geometry=sn.g.clone()})}catch(e){return false}
 seams.clear();exSnap.seams.forEach(k=>seams.add(k));
 try{if(obj&&obj.userData&&obj.userData.edSeams&&exSnap.nSeam!=null)obj.userData.edSeams.length=exSnap.nSeam}catch(e){}
 selE.clear();selF.clear();selV.clear();
 core=buildCore(core.meshes);paintBase();
 exSnap.sel.forEach(i=>{if(core.F[i])selF.add(i)});
 paintSel();hud();
 return doExtrude(f);
}
function doExtrude(meters,mode,normFall){
 if(!selF.size){if(window.alert)alert('اختار وش الأول (وضع الوش) وبعدين سحب');return false}
 const sel0=new Set(selF);
 // a room wall is stored twice (inner + outer copy of the same surface): extrude both so the wall moves as one slab
 const fkey=f=>{const q=new Set();core.F[f].t.forEach(ti=>core.T[ti].v.forEach(v=>q.add(v)));return [...q].sort((a,b)=>a-b).join(',')};
 const sel=new Set(sel0);const keys=new Set([...sel0].map(fkey));
 core.F.forEach((f,fi)=>{if(!sel.has(fi)&&keys.has(fkey(fi)))sel.add(fi)});
 const selTri=new Set();core.T.forEach((t,ti)=>{if(sel.has(core.fOf[ti]))selTri.add(ti)});
 // the region moves along one direction, and it has to be the selection's own: the first face's
 // normal shears every other face in the selection (two faces of a cylinder extruded as one flat
 // slab). Blender's extrude_face_region translates along the region normal, so take the average of
 // the selected faces, weighted by area - a big face counts more than a sliver.
 const dir=new THREE.Vector3();
 sel0.forEach(fi=>{const F0=core.F[fi];if(!F0)return;let ar=0;
  F0.t.forEach(ti=>{const t=core.T[ti];if(!t)return;
   const A=core.V[t.v[0]].p,B=core.V[t.v[1]].p,C=core.V[t.v[2]].p;
   ar+=new THREE.Vector3().subVectors(B,A).cross(new THREE.Vector3().subVectors(C,A)).length()*0.5});
  dir.addScaledVector(F0.n,Math.max(1e-9,ar))});
 // a closed band - a cylinder's side, a ring of faces round any axis - has an area-weighted normal of
 // zero: the faces cancel each other out. Blender's extrude_face_region translates along that average,
 // so on a band it moves nothing at all. Falling back to the first face's normal instead (which is what
 // this did) shears the whole ring along one side and tears it: 16 boundary edges, euler -2. Keep the
 // average and let it be zero: the wall ring is still built, and the mesh stays closed.
 if(dir.lengthSq()<1e-12&&mode!=='normal'){
  // a closed band has no region normal to move along, so there is nothing to translate: grow it along
  // the band's own normals instead. Only where the direction genuinely cancels does this take over.
  if(!normFall)return doExtrude(meters,'normal',true);
  const tp=document.querySelector('#ed-tip');
  if(tp){tp.textContent='مفيش اتجاه للسحب';tp.classList.add('on');setTimeout(()=>tp.classList.remove('on'),1400)}
  return false;
 }
 dir.normalize();
 let lo=new THREE.Vector3(1e9,1e9,1e9),hi=new THREE.Vector3(-1e9,-1e9,-1e9);
 selTri.forEach(ti=>core.T[ti].v.forEach(vi=>{const p=core.V[vi].p;lo.min(p);hi.max(p)}));
 // keep the sign: a negative fraction has to pull the face inward, and clamping it to .01 made
 // an inward extrude impossible
 // ONE UNIT END TO END: this takes METRES. It used to take a fraction of the selection's diagonal and then
 // let the bar's stored metres win over it, so the same call could mean two different distances and a caller
 // could not ask for 5 cm and get 5 cm. Every caller now speaks metres; the pointer drag converts its pixel
 // travel through edSelDiag() before it gets here.
 const mRaw=(meters===undefined||meters===null||!isFinite(+meters))
  ?(pGet('extrude')!==null?+pGet('extrude'):edAutoMeters(0.10,0.01))
  :+meters;
 const step=(mRaw<0?-1:1)*Math.max(1e-4,Math.abs(mRaw));
 const off=dir.clone().multiplyScalar(step);
 // Along normals: each vert leaves along its own vertex normal instead of the region direction, so
 // a cylinder thickens evenly and a beveled corner opens instead of shearing. Blender's extrude
 // along normals runs shrink_fatten on the new verts with "offset even", which divides by how far
 // the vert's normal leans off the region direction, so the thickness stays the same on slanted
 // faces. That division is the one line that makes the difference between even and pinched.
 let indivFace=-1;
 const vn=new Map();
 if(mode==='normal'){
  // every face around the vert counts, not only the selected ones: that is Blender's vertex normal,
  // and it is what makes a boundary vert of the selection leave radially instead of leaning inwards
  selTri.forEach(ti=>{const t=core.T[ti];if(!t)return;t.v.forEach(vi=>{if(!vn.has(vi))vn.set(vi,new THREE.Vector3())})});
  // weighted by the corner angle, not by area: Blender's vertex normal is the angle-weighted
  // average of the faces around the vert, and area weighting skews a corner whose quads are split
  // into triangles unevenly (a cube corner leans to the triangle that happens to own it)
  // on a closed band the faces around a ring vertex include the caps, and their pull tilts the ring 45
  // degrees so the band flares instead of growing straight out. There the band's own faces are the only
  // ones that count, which leaves a radial direction for every vertex of the ring.
  vn.forEach((q,vi)=>{(normFall?selTri:core.vf[vi]).forEach(ti=>{const t=core.T[ti];if(!t)return;
   const p0=core.V[vi].p;
   const o2=t.v.filter(x=>x!==vi);
   if(o2.length<2)return;
   const u=new THREE.Vector3().subVectors(core.V[o2[0]].p,p0),v2=new THREE.Vector3().subVectors(core.V[o2[1]].p,p0);
   const ang=u.angleTo(v2);
   q.addScaledVector(t.n,isFinite(ang)?ang:1e-3)})});
 }
 const offFor=cv=>{
  if(mode==='indiv'){const F=core.F[indivFace];return (F?F.n.clone():dir.clone()).multiplyScalar(step)}
  if(mode!=='normal')return off;
  const q=vn.get(cv);
  if(!q||q.lengthSq()<1e-14)return off;
  const n=q.clone().normalize();
  // the even-offset division leans against the region direction, and a band has none: dividing by that
  // zero would throw the vertex five times too far, so there the normal is used as it is.
  const dn=Math.abs(n.dot(dir));
  return n.multiplyScalar(dn>1e-6?step/Math.max(.2,dn):step);
 };
 core.meshes.forEach(m=>m.updateWorldMatrix(true,false));
 const perMesh=new Map();
 core.meshes.forEach(m=>perMesh.set(m,{verts:[],tris:[],vmap:new Map(),inv3:new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().copy(m.matrixWorld).invert()),skip:new Set()}));
 const ZERO=new THREE.Vector3();
 const keyOf=(cv,fid)=>(fid===undefined?(cv+':0'):(cv+':0:f'+fid));
 const mkVert=(m,cv,offv,fid)=>{
  const rec=perMesh.get(m),gi=localIdx(m,cv);
  if(gi<0)return -1;
  const base=offv||off;
  const key=base===ZERO?keyOf(cv,fid):(fid===undefined?cv:cv+':f'+fid);
  let ni=rec.vmap.get(key);if(ni!==undefined)return ni;
  const pos=m.geometry.attributes.position,uv=m.geometry.attributes.uv,nor=m.geometry.attributes.normal;
  const lo2=base.clone().applyMatrix3(rec.inv3);
  const p=new THREE.Vector3().fromBufferAttribute(pos,gi).add(lo2);
  const nv={p:[p.x,p.y,p.z],uv:uv?[uv.getX(gi),uv.getY(gi)]:[0,0],n:nor?[nor.getX(gi),nor.getY(gi),nor.getZ(gi)]:[0,1,0]};
  ni=rec.verts.length;rec.verts.push(nv);rec.vmap.set(key,ni);return ni;
 };
 // the moved face: the original one is dropped, this replaces it. With the face layer on, the moved
 // face is ONE polygon read from the layer's loop and cut at write-back, instead of one copy per
 // triangle: the copy is the same face, so it should stay a face.
 const capPoly=(rec,ids,mat,nRef)=>{
  const uniq=[];ids.forEach(v=>{if(uniq.length&&uniq[uniq.length-1]===v)return;uniq.push(v)});
  if(uniq.length>2&&uniq[0]===uniq[uniq.length-1])uniq.pop();
  if(uniq.length<3)return;
  const P=uniq.map(v=>new THREE.Vector3().fromArray(rec.verts[v].p));
  let nx=0,ny=0,nz=0;
  for(let k=0;k<P.length;k++){const a2=P[k],b2=P[(k+1)%P.length];
   nx+=(a2.y-b2.y)*(a2.z+b2.z);ny+=(a2.z-b2.z)*(a2.x+b2.x);nz+=(a2.x-b2.x)*(a2.y+b2.y)}
  const nrm=new THREE.Vector3(nx,ny,nz);
  const out=(nRef&&nrm.dot(nRef)<0)?uniq.slice().reverse():uniq;
  (rec.polys=rec.polys||[]).push({v:out.map(v=>-1-v),mat,top:1});
 };
 // a face can carry more than one boundary ring: the collar an extrude leaves round its raised part,
 // and the strip an inset leaves round its inner face, are rings with a hole. The face layer answers
 // with only one ring (a face whose boundary walk misses an edge stays out of the layer), so a cap
 // built from that ring alone covers half the face while the face's own triangles are all dropped:
 // the other half goes missing and the moved piece comes away from the body. Walk the face's own
 // boundary instead and cap every ring it has.
 const faceLoops=F2=>{
  const cnt=new Map(),dir=new Map();
  F2.t.forEach(ti=>{const t=core.T[ti];if(!t)return;
   for(let k=0;k<3;k++){const a=t.v[k],b=t.v[(k+1)%3],kk=a<b?a+'_'+b:b+'_'+a;
    cnt.set(kk,(cnt.get(kk)||0)+1);if(!dir.has(kk))dir.set(kk,[a,b])}});
  const next=new Map();
  cnt.forEach((n,kk)=>{if(n!==1)return;const d=dir.get(kk);next.set(d[0],d[1])});
  const loops=[],seen=new Set();
  next.forEach((b0,a0)=>{if(seen.has(a0))return;
   const lp=[];let cur=a0,guard=0;
   while(guard++<6000&&!seen.has(cur)){seen.add(cur);lp.push(cur);
    const nx=next.get(cur);if(nx===undefined||nx===a0)break;cur=nx}
   if(lp.length>=3)loops.push(lp)});
  return loops;
 };
 if(window.ED_FACE){
  const capFaces=[...new Set([...selTri].map(ti=>core.fOf[ti]))];
  capFaces.forEach(fi=>{
   const F2=core.F[fi];
   if(!F2||!F2.t.length)return;
   const t0=core.T[F2.t[0]],m=t0.m,rec=perMesh.get(m);if(!rec)return;
   indivFace=mode==='indiv'?fi:-1;
   // the rings the walk found, but only when they cover the face's whole boundary
   let loops=faceLoops(F2),nb=0;
   {const c2=new Map();
    F2.t.forEach(ti=>{const t=core.T[ti];if(!t)return;
     for(let k=0;k<3;k++){const a=t.v[k],b=t.v[(k+1)%3],kk=a<b?a+'_'+b:b+'_'+a;c2.set(kk,(c2.get(kk)||0)+1)}});
    c2.forEach(n=>{if(n===1)nb++})}
   if(!loops.length||loops.reduce((q,l)=>q+l.length,0)!==nb){
    const one=core.loopOf(fi);loops=one&&one.length>=3?[one]:[];
   }
   if(!loops.length)return;
   const drop=()=>F2.t.forEach(ti=>rec.skip.add(core.T[ti].g));
   if(loops.length===1){
    const ids=loops[0].map(cv=>mkVert(m,cv,offFor(cv),mode==='indiv'?fi:undefined));
    if(ids.some(v=>v<0))return;
    capPoly(rec,ids,matOf(m,t0.g),F2.n);
    drop();return;
   }
   // one polygon cannot carry a hole, and ear-clipping a bridged ring leaves a triangle out on a
   // collar like this one. The face's own triangles already triangulate it, holes and concavity
   // included, so the cap is that same set with its points moved: nothing can be left open, and
   // every boundary edge of the cap lands on the wall that was built on it.
   const ids=new Map();
   F2.t.forEach(ti=>{const t=core.T[ti];if(!t)return;
    t.v.forEach(cv=>{if(!ids.has(cv))ids.set(cv,mkVert(m,cv,offFor(cv),mode==='indiv'?fi:undefined))})});
   if([...ids.values()].some(v=>v<0))return;
   const mat=matOf(m,t0.g);let any=false;
   // The cap's cage: the face's own boundary rings, one entry per ring, carried by every triangle the
   // cap writes. Without it each of those triangles falls to writeBack's fallback, which builds a
   // three-point cell from its own corners, and Catmull-Clark over a collar made of triangles is what
   // ripples it. The triangles themselves are not touched - this is the ring they belong to.
   const capRings=[];
   loops.forEach(lp=>{
    const rr=lp.map(cv=>{const q=ids.get(cv);return (q===undefined||q<0)?null:rec.verts[q].p.slice()});
    if(rr.every(q=>q)&&rr.length>=3)capRings.push(rr);
   });
   const capId=capRings.length?('cap'+fi):null;
   F2.t.forEach(ti=>{const t=core.T[ti];if(!t)return;
    const q=t.v.map(cv=>ids.get(cv));
    if(q.some(v=>v===undefined))return;
    if(q[0]===q[1]||q[1]===q[2]||q[0]===q[2])return;
    if(capId)rec.tris.push({a:-1-q[0],b:-1-q[1],c:-1-q[2],mat,top:1,ring:capRings[0],rings:capRings.length>1?capRings:null,polyId:capId});
    else rec.tris.push({a:-1-q[0],b:-1-q[1],c:-1-q[2],mat,top:1});
    any=true;
   });
   if(!any)return;
   drop();
  });
 }else{
  selTri.forEach(ti=>{
   const t=core.T[ti];const rec=perMesh.get(t.m);if(!rec)return;
   indivFace=mode==='indiv'?core.fOf[ti]:-1;
   const tri=t.v.map(cv=>mkVert(t.m,cv,offFor(cv),mode==='indiv'?core.fOf[ti]:undefined));
   if(tri.some(v=>v<0))return;
   const UVs=triUVof(t.m,t.g);
   rec.tris.push({a:-1-tri[0],b:-1-tri[1],c:-1-tri[2],mat:matOf(t.m,t.g),top:1,uv:UVs||null});
   rec.skip.add(t.g);
  });
 }
 // edges of the selection that still have a face outside it: bridge old edge to moved edge
 // With the layer built the record comes from the edge itself - its faces, and whether it has one on
 // each side - so the mesh's triangle list is not walked at all. Without it the map is built from
 // every triangle, exactly as before.
 const em=new Map();
 const edgeRec=(a,b)=>{
  const kk=a<b?a+'_'+b:b+'_'+a;
  let r=em.get(kk);if(r)return r;
  r={out:false,n:0,fs:new Set()};em.set(kk,r);
  if(core&&core.osh){
   const oe=core.osh.ekey.get(kk);
   if(oe!==undefined){
    const E2=core.osh.E[oe];
    const fs=[E2.f0,E2.f1].concat(E2.extra||[]).filter(f=>f!==undefined&&f>=0).map(f=>core.osh.F[f].tri);
    fs.forEach(f=>{r.fs.add(f);if(!sel.has(f))r.out=true});
    r.n=E2.f1>=0?2:1;
    window.__layerEdges=(window.__layerEdges||0)+1;
    return r;
   }
  }
  core.T.forEach((t,ti)=>{for(let k=0;k<3;k++){const a2=t.v[k],b2=t.v[(k+1)%3];
   if((a2===a&&b2===b)||(a2===b&&b2===a)){r.n++;if(!selTri.has(ti))r.out=true;r.fs.add(core.fOf[ti])}}});
  return r;
 };
 if(!(core&&core.osh)){
  core.T.forEach((t,ti)=>{for(let k=0;k<3;k++){const a=t.v[k],b=t.v[(k+1)%3],kk=a<b?a+'_'+b:b+'_'+a;
   let r=em.get(kk);if(!r){r={out:false,n:0,fs:new Set()};em.set(kk,r)}r.n++;if(!selTri.has(ti))r.out=true;r.fs.add(core.fOf[ti])}});
 }
 selTri.forEach(ti=>{
  const t=core.T[ti];const rec=perMesh.get(t.m);if(!rec)return;
  for(let k=0;k<3;k++){
   const a=t.v[k],b=t.v[(k+1)%3];const r=edgeRec(a,b);
   // a wall on every edge of the selection that is not inside it: an edge with a face outside gets
   // bridged to it, and an edge on the mesh boundary (used by one triangle only, the selected one)
   // gets one too - otherwise extruding a face that sits on the border leaves the bump open, which
   // is what a single cell of a flat grid did (open edges 16 -> 18)
   // the face's own internal edges (the diagonal of a quad) never get a wall
   if(r&&r.n>1&&r.fs.size===1)continue;
   // individual faces: each face leaves on its own, so EVERY edge of the face gets its wall, the one
   // it shares with another selected face included - that edge takes one wall from each side and the
   // two close the gap. Blender builds a side quad per loop with no interior skip
   // (bmo_extrude.cc:76 extrude_discrete_faces).
   if(mode!=='indiv'&&(!r||(!r.out&&r.n!==1)))continue;
   const fid=mode==='indiv'?core.fOf[ti]:undefined;
   const ai=rec.vmap.get(fid===undefined?a:a+':f'+fid),bi=rec.vmap.get(fid===undefined?b:b+':f'+fid);
   if(ai===undefined||bi===undefined)continue;
   // the wall's foot is the original vert, not a per-face copy, so the neighbour's wall on the same
   // edge lands on the same vert and the two rims close instead of leaving a hole
   const bfid=mode==='indiv'?undefined:fid;
   const a0=mkVert(t.m,a,ZERO,bfid),b0=mkVert(t.m,b,ZERO,bfid);
   if(a0<0||b0<0)continue;
   const mat=matOf(t.m,t.g);
   // the wall keeps the edge's uvs and continues up the pull at the same texel density, so a
   // brick course carries on instead of smearing one stretched copy of the face texture
   const UVs=triUVof(t.m,t.g);let wuv=null;
   if(UVs){
    const kk=[0,1,2].find(q=>{const v0=t.v[q],v1=t.v[(q+1)%3];return (v0===a&&v1===b)||(v0===b&&v1===a)});
    if(kk!==undefined){
     const pa=core.V[a].p,pb=core.V[b].p;
     const ua=UVs[kk],ub=UVs[(kk+1)%3];
     const du=ub[0]-ua[0],dv=ub[1]-ua[1],L=Math.hypot(du,dv)||1;
     const px=-dv/L,py=du/L;
     const dens=L/(pa.distanceTo(pb)||1),k2=step*dens;
     wuv={ua,ub,a2:[ua[0]+px*k2,ua[1]+py*k2],b2:[ub[0]+px*k2,ub[1]+py*k2]};
    }
   }
   rec.tris.push({a:-1-a0,b:-1-b0,c:-1-bi,mat,uv:wuv?[wuv.ua,wuv.ub,wuv.b2]:null});
   rec.tris.push({a:-1-a0,b:-1-bi,c:-1-ai,mat,uv:wuv?[wuv.ua,wuv.b2,wuv.a2]:null});
  }});
 const tops=[];
 perMesh.forEach((rec,m)=>{if(!rec.tris.length&&!(rec.polys&&rec.polys.length))return;writeBack(rec,m,tops)});
 if(!tops.length)return false;
 core=buildCore(core.meshes);
 paintBase();
 const want=new Set();
 tops.forEach(t=>{const ti=core.T.findIndex(x=>x.m===t.m&&x.g===t.fi);if(ti>=0)want.add(core.fOf[ti])});
 selF.clear();selE.clear();selV.clear();want.forEach(f=>selF.add(f));
 paintSel();hud();
 if(obj)obj.userData.edited=true;
 return true;
}

// ---- loop cut: insert a ring of points through the selected edge ----
// The faces beside an edge and a triangle of a face, for its material. The layer holds both: an edge
// carries its one or two faces and a face knows the triangle core face it was built from, so no
// triangle list is walked. Without the layer the triangle lists answer exactly as they did.
function facesOfEdge(e){
 if(core&&core.osh){
  const k=e.a<e.b?e.a+'_'+e.b:e.b+'_'+e.a,oe=core.osh.ekey.get(k);
  if(oe!==undefined){const E2=core.osh.E[oe];
   const out=[E2.f0,E2.f1].concat(E2.extra||[]).filter(f=>f!==undefined&&f>=0).map(f=>core.osh.F[f].tri);
   const uniq=out.filter((f,i,a)=>a.indexOf(f)===i);
   // one face on an edge that has two triangles means a face beside it is out of the layer (a ring
   // with a hole cannot give an outline), so this edge is answered by the triangle walk instead of
   // being reported with a face missing
   if(uniq.length>=2||!e.t||e.t.length<=1){
    // the faces in the order the edge's own triangles meet them, which is the order the triangle walk
    // answered in: the tools emit geometry in that order, so the output stays byte for byte the same
    if(uniq.length>1&&e.t&&e.t.length){
     const ord=f=>{let m=1e9;for(let k=0;k<e.t.length;k++)if(core.fOf[e.t[k]]===f&&k<m)m=k;return m};
     uniq.sort((x,y)=>ord(x)-ord(y));
    }
    window.__layerFaces=(window.__layerFaces||0)+1;
    return uniq;
   }}
 }
 return [...new Set(e.t.map(ti=>core.fOf[ti]))];
}
function loopVerts(fi){
 const F=core.F[fi];if(!F||!F.t.length)return null;
 // the osh layer's ring first when it is built: the same outline, already stored, over the corners the
 // face actually uses. Then the face layer's loop, then the triangle walk, so every path answers with
 // the same ring and a caller cannot tell which one answered
 if(core&&core.osh&&core.osh.faceOf[fi]>=0){
  window.__ringOsh=(window.__ringOsh||0)+1;
  return core.osh.F[core.osh.faceOf[fi]].v.map(oi=>core.osh.V[oi].v);
 }
 if(core&&core.loopOf)return core.loopOf(fi);
 const cnt=new Map(),dir=new Map();
 F.t.forEach(ti=>{const t=core.T[ti];for(let k=0;k<3;k++){const a=t.v[k],b=t.v[(k+1)%3];const key=a<b?a+'_'+b:b+'_'+a;cnt.set(key,(cnt.get(key)||0)+1);dir.set(key,[a,b])}});
 const next=new Map();let start=null;
 cnt.forEach((n,key)=>{if(n!==1)return;const d=dir.get(key);next.set(d[0],d[1]);if(start===null)start=d[0]});
 if(start===null)return null;
 const loop=[];let cur=start,guard=0;
 while(guard++<4000){loop.push(cur);const nx=next.get(cur);if(nx===undefined)return null;if(nx===start)break;cur=nx}
 return loop.length>=3?loop:null;
}
// The ring over the layer: an edge, the face beside it, and the edge half a ring away in that face.
// No triangle is walked and no diagonal can be mistaken for a ring edge, because the layer holds only
// polygon edges. An odd ring (a triangle, a pentagon) has no edge half way round, so the ring stops
// there - the same place Blender's ring walker stops.
function oshRing(ei,o){
 o=o||(core&&core.osh);if(!o)return null;
 const e0=core.E[ei];if(!e0)return null;
 const BK=(a,b)=>a<b?a+'_'+b:b+'_'+a;
 const start=o.ekey.get(BK(e0.a,e0.b));
 if(start===undefined)return null;
 const step=(cur,prevFace)=>{
  const e=o.E[cur];
  let f=-1;
  if(e.f0!==prevFace)f=e.f0;
  else if(e.f1>=0&&e.f1!==prevFace)f=e.f1;
  else if(e.extra){const x=e.extra.find(v=>v!==prevFace);if(x!==undefined)f=x}
  if(f<0)return null;
  const ring=o.F[f].v,n=ring.length;
  if(n<4||n%2)return null;
  const va=o.V[e.a].v,vb=o.V[e.b].v;
  let pos=-1;
  for(let i=0;i<n;i++){const a=o.V[ring[i]].v,b=o.V[ring[(i+1)%n]].v;
   if((a===va&&b===vb)||(a===vb&&b===va)){pos=i;break}}
  if(pos<0)return null;
  const j=(pos+n/2)%n;
  const ne=o.ekey.get(BK(o.V[ring[j]].v,o.V[ring[(j+1)%n]].v));
  if(ne===undefined)return null;
  return {edge:ne,face:f};
 };
 const ce=i=>{const e=o.E[i];return {a:o.V[e.a].v,b:o.V[e.b].v}};
 const startEdge=o.E[start];
 const faces=[startEdge.f0,startEdge.f1].filter(f=>f>=0);
 const seen=new Set([start]);
 let closed=false;
 const walkFrom=startFace=>{
  const out=[];let cur=start,prev=startFace;
  for(let g=0;g<800;g++){
   const st=step(cur,prev);if(!st)break;
   if(st.edge===start){closed=true;break}
   if(seen.has(st.edge))break;
   seen.add(st.edge);out.push(st.edge);cur=st.edge;prev=st.face;
  }
  return out;
 };
 const fwd=walkFrom(faces[0]);
 let ring;
 if(closed)ring=[start].concat(fwd);
 else{
  const back=walkFrom(faces.length>1?faces[1]:faces[0]);
  ring=back.slice().reverse().concat([start],fwd);
 }
 return {edges:ring.map(ce),closed};
}
function loopRing(ei){
 // The ring comes from the layer whether or not the display flag is on: the flag decides whether the
 // layer is the app's working representation, not whether a ring may use it. With the flag off the
 // layer is built on demand and kept in its own slot, so nothing else starts seeing it.
 let o=core&&core.osh;
 if(!o&&core&&core.oshMake)o=core.ringLayer||(core.ringLayer=core.oshMake());
 if(o){const r=oshRing(ei,o);if(r)return r}
 const start=core.E[ei];if(!start)return null;
 const ring=[start],seenE=new Set([ei]);
 const startFace=core.fOf[start.t[0]];
 const otherFace=start.t.map(ti=>core.fOf[ti]).find(fi=>fi!==startFace);
 // A ring that closes comes back to the edge it started on, so one walk is enough. A ring that runs
 // out at the border only gets half of itself that way: the cut has to reach the border at both
 // ends, as Blender's does. So the start edge is walked from both of its faces and the two halves
 // are joined at the start edge.
 const walk=(prevFace0,stopFace)=>{
  const out=[];let curEi=ei,prevFace=prevFace0,closed=false;
 for(let guard=0;guard<800;guard++){
  const e=core.E[curEi];
  let f=-1;
  for(const ti of e.t){const fi=core.fOf[ti];if(fi!==prevFace){f=fi;break}}
  if(f<0)break;
  if(stopFace!==null&&f===stopFace){closed=true;break}
  const loop=loopVerts(f);
  if(!loop||loop.length<3)break;
  let pos=-1;
  for(let i=0;i<loop.length;i++){const a2=loop[i],b2=loop[(i+1)%loop.length];
   if((a2===e.a&&b2===e.b)||(a2===e.b&&b2===e.a)){pos=i;break}}
  if(pos<0)break;
  let oa,ob;
  if(loop.length===4){oa=loop[(pos+2)%4];ob=loop[(pos+3)%4]}
  else if(loop.length>4){
   // a cap (a pole fan folded into one face): cross it diagonally, to the far edge,
   // so the ring keeps its direction instead of drifting sideways
   const entryMid=core.V[e.a].p.clone().add(core.V[e.b].p).multiplyScalar(.5);
   let bestE=-1,bestD=-1;
   for(let i=0;i<loop.length;i++){
    if(i===pos)continue;
    const a2=loop[i],b2=loop[(i+1)%loop.length];
    let idx=-1;
    for(let q=0;q<core.E.length;q++){const x=core.E[q];
     if((x.a===a2&&x.b===b2)||(x.a===b2&&x.b===a2)){idx=q;break}}
    if(idx<0)continue;
    const mid=core.V[a2].p.clone().add(core.V[b2].p).multiplyScalar(.5);
    const d=mid.distanceTo(entryMid);
    if(d>bestD){bestD=d;bestE=idx}
   }
   if(bestE<0)break;
   const be=core.E[bestE];oa=be.a;ob=be.b;
  }
  else{
   const c=loop[(pos+2)%3];
   const dir=new THREE.Vector3().subVectors(core.V[e.b].p,core.V[e.a].p).normalize();
   const cands=[loop[pos],loop[(pos+1)%3]];
   let best=null,bestS=-2;
   cands.forEach(cd=>{
    const d=new THREE.Vector3().subVectors(core.V[c].p,core.V[cd].p).normalize();
    const sc=Math.abs(d.dot(dir));
    let other=-1;
    for(let i=0;i<core.E.length;i++){const x=core.E[i];
     if((x.a===cd&&x.b===c)||(x.a===c&&x.b===cd)){
      const fs=[...new Set(x.t.map(ti=>core.fOf[ti]))];
      if(fs.some(fi=>fi!==f)){other=i;break}}}
    if(other>=0&&sc>bestS){bestS=sc;best=other}
   });
   if(best===null)break;
   const be=core.E[/** @type {number} */(best)];oa=be.a;ob=be.b;
  }
  let next=-1;
  for(let i=0;i<core.E.length;i++){const x=core.E[i];if(seenE.has(i))continue;
   if((x.a===oa&&x.b===ob)||(x.a===ob&&x.b===oa)){next=i;break}}
  if(next<0)break;
  seenE.add(next);out.push(core.E[next]);prevFace=f;curEi=next;
 }
 return {edges:out,closed};
 };
 const fwd=walk(startFace,startFace);
 if(fwd.closed)return {edges:ring.concat(fwd.edges),closed:true};
 const bwd=(otherFace===undefined)?{edges:[]}:walk(otherFace,null);
 return {edges:bwd.edges.slice().reverse().concat(ring,fwd.edges),closed:false};
}
let lcSnap=null,lcObj=null;
// Pressing the cut line and dragging slides the loop, the way it does in Blender: the finger grabs the
// line itself and the loop follows along its ring, with the same number the field shows. The hit test
// is on the cut segments in screen space, at the same pixel tolerance the point picker uses, so it
// works with a fingertip and not only a mouse.
let lcDrag=null;
function lcHit(x,y){
 try{
  if(!on||!obj||!lcSnap||lcObj!==obj)return false;
  const segs=lcSnap.cutSegs;if(!segs||!segs.length)return false;
  const r=document.getElementById('c').getBoundingClientRect();
  const tol=Math.max(12,Math.min(26,r.width*0.05));
  let best=1e9;
  for(const pr of segs){
   const A=scr(pr[0]),B=scr(pr[1]);
   if(!isFinite(A.x)||!isFinite(B.x))continue;
   const ax=B.x-A.x,ay=B.y-A.y,L2=ax*ax+ay*ay;
   if(L2<1e-6)continue;
   let t=((x-A.x)*ax+(y-A.y)*ay)/L2;t=Math.max(0,Math.min(1,t));
   const d=Math.hypot(A.x+ax*t-x,A.y+ay*t-y);
   if(d<best)best=d;
  }
  return best<=tol;
 }catch(e){return false}
}
function loopCutSel(t){
 edNumShow('loopcut');
 if(!on||!obj)return false;
 if(!lcSnap||lcObj!==obj){
  try{const e0=core.E[[...selE][0]];
   let pl=0;
   if(e0){try{const A=scr(core.V[e0.a].p),B=scr(core.V[e0.b].p);pl=Math.hypot(A.x-B.x,A.y-B.y)}catch(e){pl=0}}
   // the ring runs along the selected edge, so the edge's own direction on screen is what a finger
   // dragging the cut line travels along. Without it a drag would have to guess an axis, and on a
   // tilted face the guess sends the loop the wrong way while the number still moves.
   let nx=1,ny=0;
   if(e0){try{const A=scr(core.V[e0.a].p),B=scr(core.V[e0.b].p);const L=Math.hypot(B.x-A.x,B.y-A.y);
    if(L>0.5){nx=(B.x-A.x)/L;ny=(B.y-A.y)/L}}catch(e){}}
   lcSnap={g:core.meshes.map(m=>({m,g:m.geometry.clone()})),seams:[...seams],px:pl||140,nx,ny,
    nSeam:((obj&&obj.userData&&obj.userData.edSeams)||[]).length,
    edge:e0?[core.V[e0.a].p.clone(),core.V[e0.b].p.clone()]:null};
   lcObj=obj}catch(e){lcSnap=null}
 }
 return doLoopCut(t);
}
function loopSlide(t){
 if(!lcSnap||lcObj!==obj||!on)return false;
 try{lcSnap.g.forEach(sn=>{try{sn.m.geometry.dispose()}catch(e){}sn.m.geometry=sn.g.clone()})}catch(e){return false}
 seams.clear();lcSnap.seams.forEach(k=>seams.add(k));
 // the same leak the inset had: every slide appended its own seams to the object, so each move of a
 // loop slide added edges instead of replacing the previous move
 try{if(obj&&obj.userData&&obj.userData.edSeams&&lcSnap.nSeam!=null)obj.userData.edSeams.length=lcSnap.nSeam}catch(e){}
 selE.clear();selF.clear();selV.clear();
 core=buildCore(core.meshes);paintBase();
 const pr=lcSnap.edge;if(!pr)return false;
 let found=-1;
 core.E.forEach((e,i)=>{if(found>=0)return;const A=core.V[e.a].p,B=core.V[e.b].p;
  if((A.distanceTo(pr[0])<1e-4&&B.distanceTo(pr[1])<1e-4)||(A.distanceTo(pr[1])<1e-4&&B.distanceTo(pr[0])<1e-4))found=i});
 if(found<0)return false;
 selE.add(found);paintSel();hud();
 return doLoopCut(t);
}
function doLoopCut(t){
 const preV=(core&&core.V)?core.V.map(v=>v.p.clone()):[];
 if(!selE.size){if(window.alert)alert('اختار ضلع الأول (وضع الضلع) وبعدها حلقة');return false}
 if(t===undefined||t===null)t=(pGet('loopcut')===null?.5:pGet('loopcut'));
 t=Math.max(.05,Math.min(.95,t));
 const ei=[...selE][0];
 const rr=loopRing(ei);
 if(!rr||!rr.edges.length){if(window.alert)alert('مفيش حلقة تعدي على الضلع ده');return false}
 // an open ring is cut too: it runs out to the border instead of being refused. The two faces at
 // the ends have only one ring edge, and each is split from the cut point to its far corner, so
 // the loop terminates on the border and no hole is left in the middle of a face.
 const ring=rr.edges;
 const BK=(a,b)=>a<b?a+'_'+b:b+'_'+a;
 const ringKeys=new Set(ring.map(e=>BK(e.a,e.b)));
 const ptOf=new Map();
 // Walk the ring in one direction first: the ring comes back with every edge in its own stored
 // order, so measuring t on each edge as stored puts the cut at t on one edge and at 1-t on the
 // next. That is why a 0.25 cut used to land twice, at +-0.25. Flip each edge to follow the walk
 // and t means the same thing all the way round.
 // the ring's edges are not chained to each other (they are the four uprights of the loop), so the
 // direction has to come from the ring itself: the first edge sets it, and any edge stored the
 // other way round is flipped. Without this t is measured from a different end on different edges
 // and a 0.25 cut lands twice, at +-0.25.
 // t is measured from the selected edge's own first vertex, the way a person reads "a quarter of
 // the way along this edge": with the reference pointing b-a, every ring edge is flipped to run
 // from its a, so t=0.25 lands a quarter along from the edge the cut was started on. It was a-b,
 // which measured t from the far end and put a 0.25 cut at 0.75 along the edge that was selected.
 const ref=ring.length?new THREE.Vector3().subVectors(core.V[ring[0].b].p,core.V[ring[0].a].p):null;
 const dirRing=ring.map(e=>{
  if(!ref)return [e.a,e.b];
  const d=new THREE.Vector3().subVectors(core.V[e.b].p,core.V[e.a].p);
  return d.dot(ref)<0?[e.b,e.a]:[e.a,e.b];
 });
 // how many loops one press makes. Blender's number_cuts: N loops evenly spaced, then the
 // position slides them together. With one cut the position is the loop itself, as before.
 const NC=Math.max(1,Math.min(8,Math.round(pGet('loopcuts')===null?1:pGet('loopcuts'))));
 const uOf=i=>NC===1?t:Math.max(.02,Math.min(.98,(i+1)/(NC+1)+(t-.5)/(NC+1)));
 const ptsOf=new Map();
 dirRing.forEach(([a2,b2])=>{const A=core.V[a2].p,B=core.V[b2].p;
  const arr=[];for(let i=0;i<NC;i++)arr.push(A.clone().lerp(B,uOf(i)));
  ptsOf.set(BK(a2,b2),arr);ptOf.set(BK(a2,b2),arr[0])});
 core.meshes.forEach(m=>m.updateWorldMatrix(true,false));
 const perMesh=new Map();
 core.meshes.forEach(m=>perMesh.set(m,{verts:[],tris:[],vmap:new Map(),inv:new THREE.Matrix4().copy(m.matrixWorld).invert(),skip:new Set()}));
 const addV=(m,wp)=>{
  const rec=perMesh.get(m);if(!rec)return -1;
  const k=Math.round(wp.x*1e4)+','+Math.round(wp.y*1e4)+','+Math.round(wp.z*1e4);
  let ni=rec.vmap.get(k);if(ni!==undefined)return ni;
  const lp=wp.clone().applyMatrix4(rec.inv);
  rec.verts.push({p:[lp.x,lp.y,lp.z],uv:[0,0],n:[0,1,0]});
  ni=rec.verts.length-1;rec.vmap.set(k,ni);return ni;
 };
 const cut=new Set(),ends=[];
 core.F.forEach((F,fi)=>{
  const loop=loopVerts(fi);if(!loop||loop.length<3)return;
  const n=loop.length,hit=[];
  for(let i=0;i<n;i++){const a=loop[i],b=loop[(i+1)%n];if(ringKeys.has(BK(a,b)))hit.push(i)}
  if(hit.length===1&&!rr.closed&&(n===4||n===3)){ends.push(fi);return}   // the ring runs out here
  if(hit.length!==2)return;
  if(n===4&&(hit[0]+2)%4!==hit[1])return;
  if(n===3&&Math.abs(hit[0]-hit[1])===2)return;
  cut.add(fi);
 });
 if(!cut.size&&!ends.length){if(window.alert)alert('الحلقة لازم تعدي على أوجه مربعة');return false}
 const newSeams=[];
 cut.forEach(fi=>{
  const F=core.F[fi],loop=loopVerts(fi);
  const t0=core.T[F.t[0]],mm=t0.m,rec=perMesh.get(mm);
  if(!rec)return;
  const mat=matOf(mm,t0.g);
  const V=i=>core.V[i].p;
  const nn=loop.length;
  const Pk=k=>ptOf.get(BK(loop[k],loop[(k+1)%nn]));
  let cut0=-1,cut1=-1;
  for(let i=0;i<nn;i++)if(ringKeys.has(BK(loop[i],loop[(i+1)%nn]))){if(cut0<0)cut0=i;else cut1=i}
  if(cut0<0||cut1<0)return;
  const p0=Pk(cut0),p1=Pk(cut1);
  if(!p0||!p1)return;
  if(nn>4){
   const chain=(from,to)=>{const out=[];let i=from;
    for(let g=0;g<nn;g++){i=(i+1)%nn;out.push(V(loop[i]));if(i===to)break}
    return out};
   const emit=poly=>{
    const ids=poly.map(z=>addV(mm,z));
    if(ids.some(i=>i<0))return false;
    for(let i=1;i+1<ids.length;i++)rec.tris.push({a:-1-ids[0],b:-1-ids[i],c:-1-ids[i+1],mat,top:1});
    return true;
   };
   seams.add(skey(p0,p1));newSeams.push([p0.clone(),p1.clone()]);
   emit([p1].concat(chain(cut1,cut0)).concat([p0]));
   emit([p0].concat(chain(cut0,cut1)).concat([p1]));
   F.t.forEach(ti=>{const r2=perMesh.get(core.T[ti].m);if(r2)r2.skip.add(core.T[ti].g)});
   return;
  }
  if(nn===3){
   const v0=loop[cut0],v1=loop[(cut0+1)%3],v2=loop[(cut1+1)%3];
   const ids=[p0,p1,V(v1)].map(q=>addV(mm,q));
   if(ids.some(i=>i<0))return;
   seams.add(skey(p0,p1));newSeams.push([p0.clone(),p1.clone()]);
   rec.tris.push({a:-1-ids[0],b:-1-ids[1],c:-1-ids[2],mat,top:1});
   const qq=[p0,V(v0),V(v2),p1].map(z=>addV(mm,z));
   if(qq.some(i=>i<0))return;
   rec.tris.push({a:-1-qq[0],b:-1-qq[1],c:-1-qq[2],mat,top:1});
   rec.tris.push({a:-1-qq[0],b:-1-qq[2],c:-1-qq[3],mat,top:1});
   F.t.forEach(ti=>{const r2=perMesh.get(core.T[ti].m);if(r2)r2.skip.add(core.T[ti].g)});
   return;
  }
  const emitQuad=(a0,b0,c0,d0)=>{
   const ids=[a0,b0,c0,d0].map(q=>addV(mm,q));
   if(ids.some(i=>i<0))return;
   seams.add(skey(b0,c0));newSeams.push([b0.clone(),c0.clone()]);
   rec.tris.push({a:-1-ids[0],b:-1-ids[1],c:-1-ids[2],mat,top:1});
   rec.tris.push({a:-1-ids[0],b:-1-ids[2],c:-1-ids[3],mat,top:1});
  };
  if(NC>1){
   const A=ptsOf.get(BK(loop[cut0],loop[(cut0+1)%nn]))||[p0];
   const Bq=ptsOf.get(BK(loop[cut1],loop[(cut1+1)%nn]))||[p1];
   if(A.length!==NC||Bq.length!==NC){emitQuad(V(loop[cut0]),p0,p1,V(loop[(cut1+1)%4]));
    emitQuad(p0,V(loop[(cut0+1)%4]),V(loop[cut1]),p1);}
   else{
    emitQuad(V(loop[cut0]),A[0],Bq[0],V(loop[(cut1+1)%4]));
    for(let i=0;i+1<NC;i++)emitQuad(A[i],A[i+1],Bq[i+1],Bq[i]);
    emitQuad(A[NC-1],V(loop[(cut0+1)%4]),V(loop[cut1]),Bq[NC-1]);
   }
  }else{
   emitQuad(V(loop[cut0]),p0,p1,V(loop[(cut1+1)%4]));
   emitQuad(p0,V(loop[(cut0+1)%4]),V(loop[cut1]),p1);
  }
  F.t.forEach(ti=>{const r2=perMesh.get(core.T[ti].m);if(r2)r2.skip.add(core.T[ti].g)});
 });
 // the two faces where an open ring runs out: cut from the point on the ring edge to the corner
 // across from it, so the loop ends on the border and both pieces stay closed
 ends.forEach(fi=>{
  const F=core.F[fi],loop=loopVerts(fi);if(!F||!loop||(loop.length!==4&&loop.length!==3))return;
  const t0=core.T[F.t[0]],mm=t0.m,rec=perMesh.get(mm);if(!rec)return;
  const mat=matOf(mm,t0.g);
  const n=loop.length;
  let k=-1;
  for(let i=0;i<n;i++)if(ringKeys.has(BK(loop[i],loop[(i+1)%n]))){k=i;break}
  if(k<0)return;
  const p=ptOf.get(BK(loop[k],loop[(k+1)%n]));if(!p)return;
  const V=i=>core.V[i].p;
  const emitEnd=poly=>{
   const ids=poly.map(z=>addV(mm,z));if(ids.some(i=>i<0))return;
   for(let i=1;i+1<ids.length;i++)rec.tris.push({a:-1-ids[0],b:-1-ids[i],c:-1-ids[i+1],mat,top:1});
  };
  if(n===3){
   // a triangle the ring runs out at: the point on the ring edge joins the corner across from it, so
   // the edge the ring splits is split the same way on both of its sides and no T-junction is left
   const a3=loop[k],b3=loop[(k+1)%3],c3=loop[(k+2)%3];
   emitEnd([V(a3),p,V(c3)]);
   emitEnd([p,V(b3),V(c3)]);
   seams.add(skey(p,V(c3)));newSeams.push([p.clone(),V(c3).clone()]);
  }else{
   const a2=loop[k],b2=loop[(k+1)%4],c2=loop[(k+2)%4],d2=loop[(k+3)%4];
   emitEnd([V(a2),p,V(c2),V(d2)]);
   emitEnd([p,V(b2),V(c2)]);
   seams.add(skey(p,V(c2)));newSeams.push([p.clone(),V(c2).clone()]);
  }
  F.t.forEach(ti=>{const r2=perMesh.get(core.T[ti].m);if(r2)r2.skip.add(core.T[ti].g)});
 });
 const tops=[];
 perMesh.forEach((rec,m)=>{if(!rec.tris.length)return;commitMesh(m,rec.verts,rec.tris,rec.skip.size?rec.skip:null).forEach(t=>tops.push(t))});
 if(!tops.length)return false;
 seamCarry(storedSeamsWorld());
 core=buildCore(core.meshes);
 paintBase();
 // what stays selected is the new loop itself: the segments the cut laid across each face, found
 // again by position because the face numbers do not survive the rebuild. Selecting every face the
 // cut rewrote came back as the whole body, which is the pink mess and the paired dots he reported.
 const wantE=new Set();
 try{
  // a vertex the cut made: the seam list also carries the faces' own boundary edges, so the loop is
  // the edges that touch a point which was not on the mesh before this cut
  const isNew=q=>!preV.some(o=>o.distanceTo(q)<1e-4);
  newSeams.forEach(pr=>{
   if(!pr||!pr[0]||!pr[1])return;
   core.E.forEach((e,i)=>{
    if(wantE.has(i))return;
    const A=core.V[e.a]&&core.V[e.a].p,B=core.V[e.b]&&core.V[e.b].p;
    if(!A||!B)return;
    if(!(isNew(A)||isNew(B)))return;
    if((A.distanceTo(pr[0])<1e-4&&B.distanceTo(pr[1])<1e-4)||(A.distanceTo(pr[1])<1e-4&&B.distanceTo(pr[0])<1e-4))wantE.add(i);
   });
  });
 }catch(e){}
 selF.clear();selE.clear();selV.clear();
 if(wantE.size){wantE.forEach(i=>selE.add(i));setMode('e');}
 else{const want=new Set();tops.forEach(t=>{const ti=core.T.findIndex(x=>x.m===t.m&&x.g===t.fi);if(ti>=0)want.add(core.fOf[ti])});want.forEach(f=>selF.add(f))}
 paintSel();hud();
 if(obj){obj.userData.edited=true;
  try{const mm=core.meshes[0];if(mm&&newSeams.length){mm.updateWorldMatrix(true,false);
   const inv=new THREE.Matrix4().copy(mm.matrixWorld).invert();
   const arr=obj.userData.edSeams||(obj.userData.edSeams=[]);
   newSeams.forEach(pr=>{const a2=pr[0].clone().applyMatrix4(inv),b2=pr[1].clone().applyMatrix4(inv);
    arr.push([a2.x,a2.y,a2.z,b2.x,b2.y,b2.z])});
  }}catch(e){}
 }
 // the segments the cut laid down, in world space: the same pairs the seams carry. A press on one of
 // them is a press on the loop, which is what lets the cut be dragged instead of only typed.
 try{if(lcSnap&&lcObj===obj)lcSnap.cutSegs=newSeams.filter(pr=>pr&&pr[0]&&pr[1]).map(pr=>[pr[0].clone(),pr[1].clone()])}catch(e){}
 return true;
}
// ---- crease: a 0..1 weight on selected edges, read by the subdivision surface ----
// Stored on the object as world-space segments, the same shape as edSeams, so the subd can keep
// using them after every level. Edge mode only: a crease is a weight on an edge, so the tool reads
// the selected edges and refuses in point/face mode instead of guessing a rim for the user.
const MSG_MODE='الطيّة بتتحدد على الضلوع — حوّل لوضع «ضلع» واختار الأضلاع الأول';
const MSG_SEL='اختار ضلع أو أكتر (وضع الضلع) وبعدين طيّة';
const CREASE_TITLE='ثقل الطيّة 0..1 على الأضلاع المختارة: 1 = حد حاد بيفضل حاد بعد السبديفيجن، 0 = ناعم خالص';
// the three sentences this tool says, in the eight languages, registered the app's way so the
// dictionary files keep their own shape. kuT.add merges a key only when it is still missing.
const CREASE_I18N={"ar": {"الطيّة بتتحدد على الضلوع — حوّل لوضع «ضلع» واختار الأضلاع الأول": "الطيّة بتتحدد على الضلوع — حوّل لوضع «ضلع» واختار الأضلاع الأول", "اختار ضلع أو أكتر (وضع الضلع) وبعدين طيّة": "اختار ضلع أو أكتر (وضع الضلع) وبعدين طيّة", "ثقل الطيّة 0..1 على الأضلاع المختارة: 1 = حد حاد بيفضل حاد بعد السبديفيجن، 0 = ناعم خالص": "ثقل الطيّة 0..1 على الأضلاع المختارة: 1 = حد حاد بيفضل حاد بعد السبديفيجن، 0 = ناعم خالص"}, "en": {"الطيّة بتتحدد على الضلوع — حوّل لوضع «ضلع» واختار الأضلاع الأول": "Crease works on edges only — switch to Edge mode and select the edges first", "اختار ضلع أو أكتر (وضع الضلع) وبعدين طيّة": "Select one or more edges (Edge mode), then Crease", "ثقل الطيّة 0..1 على الأضلاع المختارة: 1 = حد حاد بيفضل حاد بعد السبديفيجن، 0 = ناعم خالص": "Crease weight 0..1 on the selected edges: 1 = a hard edge that stays hard after subdividing, 0 = fully smooth"}, "es": {"الطيّة بتتحدد على الضلوع — حوّل لوضع «ضلع» واختار الأضلاع الأول": "El pliegue solo actúa en aristas — cambia al modo Arista y selecciona las aristas primero", "اختار ضلع أو أكتر (وضع الضلع) وبعدين طيّة": "Selecciona una o más aristas (modo Arista) y luego Pliegue", "ثقل الطيّة 0..1 على الأضلاع المختارة: 1 = حد حاد بيفضل حاد بعد السبديفيجن، 0 = ناعم خالص": "Peso del pliegue 0..1 en las aristas seleccionadas: 1 = arista dura que sigue dura tras subdividir, 0 = totalmente suave"}, "it": {"الطيّة بتتحدد على الضلوع — حوّل لوضع «ضلع» واختار الأضلاع الأول": "La piega agisce solo sugli spigoli — passa alla modalità Spigolo e seleziona prima gli spigoli", "اختار ضلع أو أكتر (وضع الضلع) وبعدين طيّة": "Seleziona uno o più spigoli (modalità Spigolo), poi Piega", "ثقل الطيّة 0..1 على الأضلاع المختارة: 1 = حد حاد بيفضل حاد بعد السبديفيجن، 0 = ناعم خالص": "Peso della piega 0..1 sugli spigoli selezionati: 1 = spigolo duro che resta duro dopo la suddivisione, 0 = del tutto morbido"}, "de": {"الطيّة بتتحدد على الضلوع — حوّل لوضع «ضلع» واختار الأضلاع الأول": "Falten wirken nur auf Kanten — wechsle in den Kantenmodus und wähle zuerst die Kanten", "اختار ضلع أو أكتر (وضع الضلع) وبعدين طيّة": "Wähle eine oder mehrere Kanten (Kantenmodus), dann Falte", "ثقل الطيّة 0..1 على الأضلاع المختارة: 1 = حد حاد بيفضل حاد بعد السبديفيجن، 0 = ناعم خالص": "Faltengewicht 0..1 auf den gewählten Kanten: 1 = harte Kante, die auch nach dem Unterteilen hart bleibt, 0 = ganz weich"}, "fr": {"الطيّة بتتحدد على الضلوع — حوّل لوضع «ضلع» واختار الأضلاع الأول": "Le pli agit seulement sur les arêtes — passe en mode Arête et sélectionne d'abord les arêtes", "اختار ضلع أو أكتر (وضع الضلع) وبعدين طيّة": "Sélectionne une ou plusieurs arêtes (mode Arête), puis Pli", "ثقل الطيّة 0..1 على الأضلاع المختارة: 1 = حد حاد بيفضل حاد بعد السبديفيجن، 0 = ناعم خالص": "Poids du pli 0..1 sur les arêtes sélectionnées : 1 = arête dure qui reste dure après subdivision, 0 = entièrement lisse"}, "zh": {"الطيّة بتتحدد على الضلوع — حوّل لوضع «ضلع» واختار الأضلاع الأول": "折痕只作用于边 — 请切换到边模式并先选择边", "اختار ضلع أو أكتر (وضع الضلع) وبعدين طيّة": "先选择一条或多条边（边模式），再点折痕", "ثقل الطيّة 0..1 على الأضلاع المختارة: 1 = حد حاد بيفضل حاد بعد السبديفيجن، 0 = ناعم خالص": "折痕权重 0..1 作用于选中的边：1 = 细分后仍然锐利的硬边，0 = 完全平滑"}, "ja": {"الطيّة بتتحدد على الضلوع — حوّل لوضع «ضلع» واختار الأضلاع الأول": "折り目は辺にだけ付きます — 辺モードに切り替えて先に辺を選択してください", "اختار ضلع أو أكتر (وضع الضلع) وبعدين طيّة": "辺を1本以上選択して（辺モード）、折り目を押してください", "ثقل الطيّة 0..1 على الأضلاع المختارة: 1 = حد حاد بيفضل حاد بعد السبديفيجن، 0 = ناعم خالص": "選択した辺の折り目の強さ 0..1：1 = 細分割後も残る鋭い辺、0 = 完全になめらか"}, "ko": {"الطيّة بتتحدد على الضلوع — حوّل لوضع «ضلع» واختار الأضلاع الأول": "주름은 모서리에만 적용됩니다 — 모서리 모드로 바꾸고 먼저 모서리를 선택하세요", "اختار ضلع أو أكتر (وضع الضلع) وبعدين طيّة": "모서리를 하나 이상 선택한 뒤(모서리 모드) 주름을 누르세요", "ثقل الطيّة 0..1 على الأضلاع المختارة: 1 = حد حاد بيفضل حاد بعد السبديفيجن، 0 = ناعم خالص": "선택한 모서리의 주름 강도 0..1: 1 = 세분화 후에도 유지되는 날카로운 모서리, 0 = 완전히 부드러움"}};
// md-edit loads before the i18n module in the startup chain, so the merge also runs when the bar
// is first built - by then kuT is there and its regex cache is rebuilt with these keys.
const creaseI18n=()=>{try{if(window.kuT&&kuT.add)kuT.add(CREASE_I18N)}catch(e){}};
creaseI18n();
function creaseSel(w){
 edNumShow('crease');
 if(!obj||!core){if(window.alert)alert('اختار مجسم الأول');return false}
 if(mode!=='e'){if(window.alert)alert(MSG_MODE);return false}
 if(!selE.size){if(window.alert)alert(MSG_SEL);return false}
 const pairs=[];
 selE.forEach(ei=>{const e=core.E[ei];if(e)pairs.push([core.V[e.a].p,core.V[e.b].p])});
 if(!pairs.length){if(window.alert)alert(MSG_SEL);return false}
 const mm=core.meshes[0];if(!mm)return false;
 mm.updateWorldMatrix(true,false);
 const inv=new THREE.Matrix4().copy(mm.matrixWorld).invert();
 const p4=v=>Math.round(v*1e4);
 const ekey=(A,B)=>{const k1=p4(A.x)+','+p4(A.y)+','+p4(A.z),k2=p4(B.x)+','+p4(B.y)+','+p4(B.z);return k1<k2?k1+'|'+k2:k2+'|'+k1};
 const set=new Set(pairs.map(pr=>ekey(pr[0],pr[1])));
 const arr=obj.userData.edCreases||[];
 const keep=arr.filter(s=>{
  const A=new THREE.Vector3(s[0],s[1],s[2]).applyMatrix4(mm.matrixWorld);
  const B=new THREE.Vector3(s[3],s[4],s[5]).applyMatrix4(mm.matrixWorld);
  return !set.has(ekey(A,B));
 });
 const out=keep.slice();
 const ww=Math.max(0,Math.min(1,+w));
 if(ww>0)pairs.forEach(pr=>{
  const A=pr[0].clone().applyMatrix4(inv),B=pr[1].clone().applyMatrix4(inv);
  out.push([A.x,A.y,A.z,B.x,B.y,B.z,ww]);
 });
 obj.userData.edCreases=out;
 obj.userData.edited=true;
 // the weight that was just used goes into the bar field, so a tap is never invisible and the
 // next tap can drag it up or down from where it landed
 pSet('crease',ww);edNumPaint();
 return {n:pairs.length,w:ww,total:out.length};
}
// ---- inset: shrink the selected faces and bridge the gap with a ring ----
// ---- inset slide: keep the pre-inset mesh so the thickness can be dragged ----
// The seams an operation makes are the only thing that keeps its coplanar cells apart when the mesh is
// read back: after a reload buildCore rebuilds the faces from the triangles, and the coplanar merge folds
// two cells into one face unless the edge between them is a seam. loopCut and subdivide have always kept
// theirs on the object (obj.userData.edSeams, saved as the 'seam' scene field); inset kept its in memory
// only, so a cube with one face inset read 12V/20E/10F/20T live and 12V/12E/6F/20T after a save, a
// reload and a restore - the vertices and the triangles intact, the four border quads folded back into
// the face they were cut from (measured 2026-12-09).
function keepSeams(pairs){
 if(!obj||!core||!pairs||!pairs.length)return 0;
 try{
  const mm=core.meshes[0];if(!mm)return 0;
  mm.updateWorldMatrix(true,false);
  const inv=new THREE.Matrix4().copy(mm.matrixWorld).invert();
  const arr=obj.userData.edSeams||(obj.userData.edSeams=[]);
  let n=0;
  pairs.forEach(pr=>{if(!pr||!pr[0]||!pr[1])return;
   const a2=pr[0].clone().applyMatrix4(inv),b2=pr[1].clone().applyMatrix4(inv);
   arr.push([a2.x,a2.y,a2.z,b2.x,b2.y,b2.z]);n++});
  return n;
 }catch(e){return 0}
}
let inSnap=null,inObj=null,inKind='region';
// a point inside a polygon, projected on the axis the polygon's normal is strongest along
function inPolyPt(q,P){
 let nx=0,ny=0,nz=0;
 for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];
  nx+=(a.y-b.y)*(a.z+b.z);ny+=(a.z-b.z)*(a.x+b.x);nz+=(a.x-b.x)*(a.y+b.y)}
 const ax=Math.abs(nx),ay=Math.abs(ny),az=Math.abs(nz);
 const k=ax>=ay&&ax>=az?0:(ay>=az?1:2);
 const g=v=>k===0?[v.y,v.z]:(k===1?[v.z,v.x]:[v.x,v.y]);
 const p2=g(q);let inside=false;
 for(let i=0,j=P.length-1;i<P.length;j=i++){
  const a=g(P[i]),b=g(P[j]);
  if(((a[1]>p2[1])!==(b[1]>p2[1]))&&(p2[0]<(b[0]-a[0])*(p2[1]-a[1])/((b[1]-a[1])||1e-12)+a[0]))inside=!inside;
 }
 return inside;
}
// faces whose centre lies in one of these outlines' plane and inside it. A face index does not
// survive a rebuild, so a drag that re-applies an operation has to find the same faces again by
// where they are, not by the number they had.
function facesInOutlines(outlines){
 const out=new Set();
 if(!core||!outlines||!outlines.length)return out;
 const c=new THREE.Vector3();const pls=[];
 outlines.forEach(P=>{
  if(!P||P.length<3)return;
  const n=new THREE.Vector3();const cx=new THREE.Vector3();
  for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];
   n.x+=(a.y-b.y)*(a.z+b.z);n.y+=(a.z-b.z)*(a.x+b.x);n.z+=(a.x-b.x)*(a.y+b.y);
   cx.add(a)}
  if(n.lengthSq()<1e-18)return;
  n.normalize();cx.multiplyScalar(1/P.length);
  pls.push({n,P,d:n.dot(cx)});
 });
 if(!pls.length)return out;
 core.F.forEach((F,fi)=>{
  if(!F||!F.t||!F.t.length)return;
  c.set(0,0,0);let k=0;
  F.t.forEach(ti=>core.T[ti].v.forEach(vi=>{c.add(core.V[vi].p);k++}));
  if(!k)return;c.multiplyScalar(1/k);
  if(pls.some(pl=>Math.abs(pl.n.dot(c)-pl.d)<2e-3&&inPolyPt(c,pl.P)))out.add(fi);
 });
 return out;
}
function insetGo(kind,f){
 edNumShow('inset');
 if(!selF.size){if(window.alert)alert('اختار وش الأول (وضع الوش) وبعدين إنسِت');return false}
 if(!inSnap||inObj!==obj){
  try{let pl=0;
   try{const pts=[];selF.forEach(fi=>{const F=core.F[fi];if(!F)return;F.t.forEach(ti=>core.T[ti].v.forEach(vi=>pts.push(scr(core.V[vi].p))))});
    for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++){const d=Math.hypot(pts[i].x-pts[j].x,pts[i].y-pts[j].y);if(d>pl)pl=d}
   }catch(e){pl=0}
   const outs=[];
   try{selF.forEach(fi=>{const l=core.loopOf(fi);if(l&&l.length>=3)outs.push(l.map(vi=>core.V[vi].p.clone()))})}catch(e){}
   inSnap={g:core.meshes.map(m=>({m,g:m.geometry.clone()})),seams:[...seams],sel:[...selF],outs,px:pl||180};inSnap.ref=edSelAvgEdge();try{inSnap.nSeam=((obj&&obj.userData&&obj.userData.edSeams)||[]).length}catch(e){inSnap.nSeam=0}inObj=obj}catch(e){inSnap=null}
 }
 inKind=kind;
 // the automatic inset is 8% of the selection's shortest side (5 mm floor): on the 1.4 m TV body
 // that is 11 cm, a ring you can see, where a fraction of the average edge was a guess that only
 // fitted a 1 m cube
 // metres, like the bar's field. The public inset used to take a fraction and then let the bar's stored
 // metres win, the same split the extrude had: ask for 3 cm and get 2.6 because the automatic value from the
 // previous tap was still sitting in the bar. The 'each' path keeps its internal fraction, and the metres it
 // is given here are converted through the selection's average edge before they reach it.
 if(kind==='each'){
  const mm=(f===undefined||f===null)?edAutoMeters(0.08,0.005):+f;
  return doInset(Math.max(.05,Math.min(.6,Math.abs(mm)/edSelAvgEdge())));
 }
 const auto=(f===undefined||f===null)&&pGet('inset')===null;
 const m=auto?edAutoMeters(0.08,0.005):((f===undefined||f===null)?+pGet('inset'):+f);
 const out=insetRegion(m);
 if(out&&auto){pSet('inset',m);edNumShow('inset');edNumPaint();edSay('إنسِت',m)}
 return out;
}
function insetSel(f){return insetGo(pFlag('insetEach',0)?'each':'region',f)}
function insetEach(f){return insetGo('each',f)}
function insetSlide(f){
 if(!inSnap||inObj!==obj||!on)return false;
 try{inSnap.g.forEach(sn=>{try{sn.m.geometry.dispose()}catch(e){}sn.m.geometry=sn.g.clone()})}catch(e){return false}
 seams.clear();inSnap.seams.forEach(k=>seams.add(k));
 // each move of a drag appended its ring's seams to the object and never took the last move's back,
 // so every move added edges to the mesh instead of replacing the one before it
 try{if(obj&&obj.userData&&obj.userData.edSeams&&inSnap.nSeam!=null)obj.userData.edSeams.length=inSnap.nSeam}catch(e){}
 selE.clear();selF.clear();selV.clear();
 core=buildCore(core.meshes);paintBase();
 // the snapshot's face numbers are from before the rebuild, so they point at other faces now:
 // a drag on the top cap came back with a wall selected and the wall shrank instead
 let re=facesInOutlines(inSnap.outs);
 if(!re.size)inSnap.sel.forEach(i=>{if(core.F[i])re.add(i)});
 re.forEach(i=>selF.add(i));
 paintSel();hud();
 return inKind==='each'?doInset(f):insetRegion(f);
}
// ---- region inset: one inner ring around the whole selection ----
function insetRegion(fct){
 if(!selF.size){if(window.alert)alert('اختار وش أو أكتر (وضع الوش) وبعدين إنسِت منطقة');return false}
 // the ring width in metres: from the caller, else the bar's field, else the automatic 8% of the shortest side
 const MT=(fct===undefined||fct===null)?(pGet('inset')!==null?+pGet('inset'):edAutoMeters(0.08,0.005)):+fct;
 const BK=(a,b)=>a<b?a+'_'+b:b+'_'+a;
 core.meshes.forEach(m=>m.updateWorldMatrix(true,false));
 const perMesh=new Map();
 core.meshes.forEach(m=>perMesh.set(m,{verts:[],tris:[],vmap:new Map(),inv:new THREE.Matrix4().copy(m.matrixWorld).invert(),skip:new Set()}));
 const addV=(m,wp)=>{
  const rec=perMesh.get(m);if(!rec)return -1;
  const k=Math.round(wp.x*1e4)+','+Math.round(wp.y*1e4)+','+Math.round(wp.z*1e4);
  let ni=rec.vmap.get(k);if(ni!==undefined)return ni;
  const lp=wp.clone().applyMatrix4(rec.inv);
  rec.verts.push({p:[lp.x,lp.y,lp.z],uv:[0,0],n:[0,1,0]});
  ni=rec.verts.length-1;rec.vmap.set(k,ni);return ni;
 };
 // 1. the loops of the selected faces and the edges only one of them owns
 const loops=new Map(),cnt=new Map();
 selF.forEach(fi=>{const l=loopVerts(fi);if(l)loops.set(fi,l)});
 if(!loops.size){if(window.alert)alert('التحديد مش أوجه مربعة');return false}
 // selected faces on different planes have no single inward direction: one 3D boundary pushed
 // through both folds over itself, which is the folded triangles and the lost volume. inset each
 // of those faces on its own plane instead
 let coplanar=true,n0=null;
 loops.forEach((l,fi)=>{const nn=core.F[fi]&&core.F[fi].n;if(!nn)return;
  if(!n0){n0=nn.clone();return}if(nn.dot(n0)<0.999)coplanar=false});
 if(!coplanar)return doInset(fct);
 loops.forEach(l=>{for(let i=0;i<l.length;i++){const a=l[i],b=l[(i+1)%l.length],k=BK(a,b);
  const r=cnt.get(k);if(r)r.n++;else cnt.set(k,{a,b,n:1})}});
 const bEdges=[];cnt.forEach(r=>{if(r.n===1)bEdges.push(r)});

 if(!bEdges.length){if(window.alert)alert('مفيش حدود للتحديد');return false}
 // 2. inward direction at every boundary vertex
 const adj=new Map();
 bEdges.forEach(e=>{if(!adj.has(e.a))adj.set(e.a,[]);if(!adj.has(e.b))adj.set(e.b,[]);
  adj.get(e.a).push(e.b);adj.get(e.b).push(e.a)});
 const cen=new THREE.Vector3();let nl=0,len=0;
 adj.forEach((ns,v)=>cen.add(core.V[v].p));
 cen.multiplyScalar(1/Math.max(1,adj.size));
 bEdges.forEach(e=>{len+=core.V[e.a].p.distanceTo(core.V[e.b].p);nl++});
 const avg=len/Math.max(1,nl);
 // the ring stops being a ring before the number says so: past half the face's own width the inner
 // border crosses itself and the face folds, which is the area that grows instead of staying put
 // (measured on a 1 m face: 6.22 at 0.55, 6.48 at 0.6, 7.92 at 0.8, and a silent refusal at exactly
 // 0.5). The widest inset that still leaves a ring is the distance from the middle of the selection
 // to its nearest boundary edge, so that is where the number is cut - and it says so, because a
 // number that quietly becomes another number is the thing that made the tool feel broken.
 let MTc=MT;
 try{
  let lim=1e9;
  bEdges.forEach(e=>{
   const A=core.V[e.a].p,B=core.V[e.b].p;
   const ab=B.clone().sub(A);const L=ab.length();
   if(L<1e-9)return;
   const d=ab.clone().cross(cen.clone().sub(A)).length()/L;
   if(d<lim)lim=d;
  });
  if(lim<1e8&&MTc>lim*0.999){
   const cut=Math.max(1e-4,lim*0.999);
   try{
    let t=document.getElementById('ed-innote');
    if(!t){t=document.createElement('div');t.id='ed-innote';
     t.style.cssText='position:fixed;left:50%;top:104px;transform:translateX(-50%);background:#161b24ee;color:#ffd9a0;border:1px solid #4a3a1c;border-radius:8px;padding:8px 14px;font-size:14px;line-height:1.5;z-index:40;max-width:88vw;text-align:center;pointer-events:none';
     document.body.appendChild(t)}
    // the same sentence the bevel's note uses, so the app's own dictionary translates the whole line
    // instead of half of it: a new sentence comes out as mixed Arabic and English on an English page
    t.textContent='العرض اتقص من '+(Math.floor(MTc*100)/100).toFixed(2)+' لـ'+(Math.floor(cut*100)/100).toFixed(2)+' — أقصى عرض الوش بيسمح بيه';
    t.style.display='block';clearTimeout(t.__t);t.__t=setTimeout(function(){t.style.display='none'},9000);
   }catch(e){}
   MTc=cut;
  }
 }catch(e){}
 const inner=new Map();
 adj.forEach((ns,v)=>{
  const p=core.V[v].p.clone(),dir=new THREE.Vector3();
  ns.forEach(n=>{const q=core.V[n].p;const d=q.clone().sub(p);if(d.lengthSq()>1e-12)dir.add(d.normalize())});
  let midEdge=false;
  if(dir.lengthSq()<1e-9){
   // two collinear neighbours: the edge directions cancel, and the old fallback pointed the vert at
   // the centre of the selection, which then collapsed the even factor (2/m0 with m0 = that
   // distance). Blender's inset has this as its "mid" case: the two edge faces are the same face,
   // so the shell factor is 1 and the move is the plain perpendicular of the edge.
   const e0=core.V[v].p.clone().sub(core.V[ns[0]].p);
   if(e0.lengthSq()>1e-12){
    dir.crossVectors(n0||new THREE.Vector3(0,1,0),e0);
    if(dir.lengthSq()>1e-12&&dir.clone().dot(cen.clone().sub(p))<0)dir.negate();
    midEdge=dir.lengthSq()>1e-12;
   }
  }
  if(!midEdge&&dir.lengthSq()<1e-9)dir.copy(cen).sub(p);
  if(dir.lengthSq()<1e-9)dir.set(0,1,0);
  const m0=midEdge?2:dir.length();
  dir.normalize();
  // even offset: the move runs along the bisector, so the border it makes is sin(half angle) of
  // the move - scale it back up so the number typed is the border width
  const kEven=(MTc!==null&&pFlag('insetEven',1))?2/Math.max(0.7,m0):1;
  const pIn=p.add(dir.multiplyScalar(Math.max(1e-4,MTc*kEven)));
  const DEPR=pGet('insdepth');
  if(DEPR!==null&&n0)pIn.addScaledVector(n0,DEPR);   // depth: raise or lower the inset face
  inner.set(v,pIn);
 });
 // 3. rebuild every selected face on the inner ring and bridge the border
 const newSeams=[];   // the ring and the spokes, kept on the object so a reload rebuilds the same faces
 const tops=[];
 loops.forEach((l,fi)=>{
  const F0=core.F[fi],t0=core.T[F0.t[0]],m=t0.m,rec=perMesh.get(m);
  if(!rec)return;
  const mat=matOf(m,t0.g);
  const ids=[];let bad=false;
  l.forEach(vi=>{
   if(inner.has(vi)){ids.push(-1-addV(m,inner.get(vi)))}
   else{const li=localIdx(m,vi);if(li<0){bad=true;ids.push(0)}else ids.push(li)}
  });
   if(bad)return;
  for(let i=1;i+1<ids.length;i++){rec.tris.push({a:ids[0],b:ids[i],c:ids[i+1],mat,top:1})}
  for(let i=0;i<l.length;i++){
   const a=l[i],b=l[(i+1)%l.length],k=BK(a,b),r=cnt.get(k);
   if(!r||r.n!==1)continue;
   const ao=localIdx(m,a),bo=localIdx(m,b);
   const ai=ids[i],bi=ids[(i+1)%l.length];
   if(ao<0||bo<0||ai>=0||bi>=0)continue;
   rec.tris.push({a:ao,b:bo,c:bi,mat});
   rec.tris.push({a:ao,b:bi,c:ai,mat});
   // the inner edge and the two spokes are what the four border quads hang on. The inner edge alone
   // keeps the inner face apart, but the quads either side of a spoke are coplanar and the merge folds
   // them into one n-gon: a cube face inset read 7 faces (one inner quad and one 8-gon ring) instead of
   // 10 (the inner quad and four quads), measured 2026-12-09.
   const ia=inner.get(a),ib=inner.get(b);
   seams.add(skey(ia,ib));
   seams.add(skey(core.V[a].p,ia));
   seams.add(skey(core.V[b].p,ib));
   newSeams.push([ia.clone(),ib.clone()],[core.V[a].p.clone(),ia.clone()],[core.V[b].p.clone(),ib.clone()]);
  }
  F0.t.forEach(ti=>rec.skip.add(core.T[ti].g));
 });
 perMesh.forEach((rec,m)=>{if(!rec.tris.length)return;commitMesh(m,rec.verts,rec.tris,rec.skip.size?rec.skip:null).forEach(t=>tops.push(t))});
 if(!tops.length)return false;
 core=buildCore(core.meshes);
 paintBase();
 const want=new Set();
 tops.forEach(t=>{const ti=core.T.findIndex(x=>x.m===t.m&&x.g===t.fi);if(ti>=0)want.add(core.fOf[ti])});
 selF.clear();selE.clear();selV.clear();want.forEach(f=>selF.add(f));
 paintSel();hud();
 if(obj){obj.userData.edited=true;keepSeams(newSeams)}
 return true;
}
// ---- merge by distance: weld vertices closer than a threshold, inside each mesh ----
function mergeByDistance(t){
 edNumShow('merge');
 if(!core)return 0;
 const MT=pGet('merge');
 const th=Math.max(1e-5,(MT!==null?MT:((t===undefined||t===null)?0.001:t)));
 // Blender's remove_doubles works on a vert list and takes "use_connected": only the selected
 // verts take part, and connected limits the search to verts joined to the candidate by an edge
 // or a face. Both are honoured here, so a wall cannot weld itself to a wall it is not touching.
 const conn=!!pFlag('mergeConn',0);
 let part=null;
 if(selV.size)part=new Set(selV);
 else if(selF.size){part=new Set();selF.forEach(fi=>{const F=core.F[fi];if(F)F.t.forEach(ti=>core.T[ti].v.forEach(vi=>part.add(vi)))})}
 else if(selE.size){part=new Set();selE.forEach(ei=>{const e=core.E[ei];if(e){part.add(e.a);part.add(e.b)}})}
 const edgeKey=(a,b)=>a<b?a+'_'+b:b+'_'+a;
 const edgeSet=conn?new Set(core.E.map(e=>edgeKey(e.a,e.b))):null;
 let total=0;
 core.meshes.forEach(m=>{
  m.updateWorldMatrix(true,false);
  const g=m.geometry,pos=g.attributes.position;
  if(!pos||pos.count<2)return;
  const idx=g.index?Array.from(g.index.array):[...Array(pos.count).keys()];
  const gs=(g.groups&&g.groups.length)?g.groups:[{start:0,count:idx.length,materialIndex:0}];
  const triMat=new Array(Math.floor(idx.length/3)).fill(0);
  gs.forEach(gr=>{for(let i=gr.start;i<gr.start+gr.count;i+=3)triMat[i/3]=gr.materialIndex});
  const v=new THREE.Vector3(),W=[];
  for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(m.matrixWorld);W.push(v.clone())}
  const vidx=new Int32Array(pos.count).fill(-1);
  core.V.forEach((cv,vi)=>cv.refs.forEach(r=>{if(r.m===m&&r.gi>=0&&r.gi<pos.count&&vidx[r.gi]<0)vidx[r.gi]=vi}));
  const on=i=>!part||(vidx[i]>=0&&part.has(vidx[i]));
  const grid=new Map(),map=new Int32Array(pos.count).fill(-1),reps=[];
  let local=0;
  for(let i=0;i<pos.count;i++){
   if(!on(i)){map[i]=i;reps.push(i);continue}
   const q=W[i],cx=Math.floor(q.x/th),cy=Math.floor(q.y/th),cz=Math.floor(q.z/th);
   let hit=-1;
   for(let dx=-1;dx<=1&&hit<0;dx++)for(let dy=-1;dy<=1&&hit<0;dy++)for(let dz=-1;dz<=1&&hit<0;dz++){
    const arr=grid.get((cx+dx)+','+(cy+dy)+','+(cz+dz));
    if(!arr)continue;
    for(let j=0;j<arr.length;j++){const jj=arr[j];
     if(W[jj].distanceTo(q)>th)continue;
     if(conn&&!edgeSet.has(edgeKey(vidx[i],vidx[jj])))continue;
     hit=jj;break}
   }
   if(hit>=0){map[i]=hit;local++}
   else{map[i]=i;reps.push(i);const k=cx+','+cy+','+cz;const arr=grid.get(k);if(arr)arr.push(i);else grid.set(k,[i])}
  }
  if(!local)return;
  const slot=new Int32Array(pos.count).fill(-1);
  reps.forEach((src,i)=>{slot[src]=i});
  const newIdx=[],newMat=[];
  for(let i=0;i+2<idx.length;i+=3){
   const a=slot[map[idx[i]]],b=slot[map[idx[i+1]]],c=slot[map[idx[i+2]]];
   if(a===b||b===c||a===c)continue;
   newIdx.push(a,b,c);newMat.push(triMat[i/3]);
  }
  if(!newIdx.length)return;
  const P=new Float32Array(reps.length*3),N=new Float32Array(reps.length*3);
  const uvA=g.attributes.uv,U=uvA?new Float32Array(reps.length*2):null;
  const norA=g.attributes.normal;
  reps.forEach((src,i)=>{const k=i*3,s3=src*3;
   P[k]=pos.array[s3];P[k+1]=pos.array[s3+1];P[k+2]=pos.array[s3+2];
   if(norA){N[k]=norA.array[s3];N[k+1]=norA.array[s3+1];N[k+2]=norA.array[s3+2]}
   if(U){const u=i*2,s2=src*2;U[u]=uvA.array[s2];U[u+1]=uvA.array[s2+1]}});
  const ng=new THREE.BufferGeometry();
  ng.setAttribute('position',new THREE.BufferAttribute(P,3));
  if(norA)ng.setAttribute('normal',new THREE.BufferAttribute(N,3));
  if(U)ng.setAttribute('uv',new THREE.BufferAttribute(U,2));
  ng.setIndex(new THREE.BufferAttribute(new Uint32Array(newIdx),1));
  const byMat=new Map();
  newMat.forEach((mi,t)=>{const arr=byMat.get(mi)||[];arr.push(t);byMat.set(mi,arr)});
  let o=0;
  [...byMat.keys()].sort((a,b)=>a-b).forEach(mi=>{const arr=byMat.get(mi);ng.addGroup(o*3,arr.length*3,mi);o+=arr.length});
  ng.computeVertexNormals();
  try{ng.computeBoundingSphere();ng.computeBoundingBox()}catch(e){}
  if(m.geometry&&m.geometry!==ng)m.geometry.dispose();
  m.geometry=ng;
  total+=local;
 });
 if(!total)return 0;
 core=buildCore(core.meshes);paintBase();clearSel();hud();
 if(obj)obj.userData.edited=true;
 return total;
}

// ---- delete: faces, edges or vertices, leaving the mesh open where they were ----
function deleteSel(kind){
 if(!core)return false;
 const k=kind||'f';
 let n=0;
 const perMesh=new Map();
 core.meshes.forEach(m=>perMesh.set(m,{skip:new Set()}));
 const addFace=fi=>{const F=core.F[fi];if(!F)return;F.t.forEach(ti=>{const t=core.T[ti];const r=perMesh.get(t.m);if(r)r.skip.add(t.g)})};
 if(k==='f'){if(!selF.size){if(window.alert)alert('اختار وش الأول');return false}selF.forEach(addFace)}
 else if(k==='e'){if(!selE.size){if(window.alert)alert('اختار ضلع الأول');return false}
  selE.forEach(ei=>{const e=core.E[ei];if(!e)return;e.t.forEach(ti=>{const r=perMesh.get(core.T[ti].m);if(r)r.skip.add(core.T[ti].g)})})}
 else{if(!selV.size){if(window.alert)alert('اختار نقطة الأول');return false}
  core.T.forEach(t=>{if(t.v.some(vi=>selV.has(vi))){const r=perMesh.get(t.m);if(r)r.skip.add(t.g)}})}
 perMesh.forEach(rec=>{n+=rec.skip.size});
 if(!n)return false;
 perMesh.forEach((rec,m)=>{if(rec.skip.size)commitMesh(m,[],[],rec.skip)});
 core=buildCore(core.meshes);paintBase();clearSel();hud();
 if(obj)obj.userData.edited=true;
 return true;
}

// ---- dissolve: fold the selected faces into one face ----
function dissolveFaces(tolDot){
 if(!selF.size){if(window.alert)alert('اختار وش الأول (وضع الوش) وبعدين حل');return false}
 // how parallel two faces have to be to be dissolved together. 0.9995 is "the same plane" for the
 // plain tool; decimate passes cos(angle) so it can also take a face that is a few degrees off.
 const DOT=(tolDot===undefined||tolDot===null)?0.9995:+tolDot;
 const groups=[];
 const vset=fi=>{const q=new Set();core.F[fi].t.forEach(ti=>core.T[ti].v.forEach(v=>q.add(v)));return q};
 const used=new Set();
 selF.forEach(fi=>{
  if(used.has(fi)||!core.F[fi])return;
  const g=[fi];used.add(fi);
  const n0=core.F[fi].n;
  let grew=true;
  while(grew){grew=false;
   selF.forEach(fj=>{
    if(used.has(fj)||!core.F[fj])return;
    if(core.F[fj].n.dot(n0)<DOT)return;
    const vs=vset(fj);
    const touch=g.some(gf=>{const gv=vset(gf);let hit=false;vs.forEach(v=>{if(gv.has(v))hit=true});return hit});
    if(!touch)return;
    g.push(fj);used.add(fj);grew=true;
   });
  }
  groups.push(g);
 });
 core.meshes.forEach(m=>m.updateWorldMatrix(true,false));
 const perMesh=new Map();
 core.meshes.forEach(m=>perMesh.set(m,{verts:[],tris:[],vmap:new Map(),inv:new THREE.Matrix4().copy(m.matrixWorld).invert(),skip:new Set()}));
 let did=false;
 // a group of one face has nothing to merge into: it used to go through dissolveGroup, come back
 // true, and the tool cleared the selection and reported success while the mesh did not move at all
 // (measured: cube, one face selected -> 8V/12E/6F/12T before and after, returned true, no message)
 groups.forEach(g=>{if(g.length<2)return;if(dissolveGroup(g,perMesh))did=true});
 if(!did)return false;
 perMesh.forEach((rec,m)=>{if(rec.skip.size)commitMesh(m,rec.verts,rec.tris,rec.skip)});
 selV.clear();selE.clear();selF.clear();
 core=buildCore(core.meshes);paintBase();hud();
 if(obj)obj.userData.edited=true;
 // a merge leaves the points that sat between two merged cells: on a subdivided cube dissolved back to
 // six faces, 12 vertices and 24 triangles that carry no shape at all (measured: 20V/36T where the cube
 // is 8V/12T). They are referenced, so nothing looks broken, but the export carries them for ever.
 try{pruneCollinear()}catch(e){}
 return true;
}

/* Drop the points a merge left standing in the middle of a straight edge.
   A point goes only when it is collinear with its neighbours in EVERY face that uses it - one face
   keeping it while another drops it would leave a T-junction - and never when it is a rim point
   (fewer than two faces). The faces are rebuilt from the polygon layer, which is what the ops write. */
function pruneCollinear(force){
 const o=core&&core.osh;if(!o||!o.F||!o.F.length||!o.V)return 0;
 const vf=new Map();
 o.F.forEach((f,fi)=>{const r=f.v;for(const v of r){const a=vf.get(v);if(a)a.push(fi);else vf.set(v,[fi])}});
 const rem=new Set();
 vf.forEach((fs,v)=>{
  if(fs.length<2)return;
  const p=core.V[o.V[v].v].p;
  for(const fi of fs){
   const r=o.F[fi].v;const i=r.indexOf(v);if(i<0)return;
   const a=core.V[o.V[r[(i-1+r.length)%r.length]].v].p;
   const b=core.V[o.V[r[(i+1)%r.length]].v].p;
   const u=p.clone().sub(a),w=b.clone().sub(p);
   const lu=u.length(),lw=w.length();
   if(lu<1e-9||lw<1e-9)return;
   if(u.dot(w)<=0)return;                                  // a spike, not a straight run
   if(u.clone().cross(w).length()/(lu*lw)>1e-6)return;      // not straight
  }
  rem.add(v);
 });
 if(!rem.size&&!force)return 0;
 const recs=new Map();
 core.meshes.forEach(m=>recs.set(m,{verts:[],tris:[],polys:[],vmap:new Map(),inv:new THREE.Matrix4().copy(m.matrixWorld).invert(),skip:new Set()}));
 const giOf=(vi,m)=>{const rf=core.V[vi].refs||[];for(const r of rf){if(r.m===m)return r.gi}return -1};
 let wrote=0;
 o.F.forEach((f,fi)=>{
  const ring=f.v.filter(v=>!rem.has(v));
  if(ring.length<3)return;
  const mesh=(core.V[o.V[f.v[0]].v].refs||[])[0]&&(core.V[o.V[f.v[0]].v].refs||[])[0].m;
  const rec=recs.get(mesh);
  if(!rec)return;
  const ids=ring.map(v=>giOf(o.V[v].v,mesh));
  if(ids.some(x=>x<0))return;
  const g=mesh.geometry;
  const n=(g.index?g.index.array.length:g.attributes.position.count)/3;
  for(let i=0;i<n;i++)rec.skip.add(i);
  rec.polys.push({v:ids,mat:0,top:0});
  wrote++;
 });
 if(!wrote)return 0;
 recs.forEach((rec,m)=>{if(rec.polys.length){const tops=[];writeBack(rec,m,tops)}});
 core=buildCore(core.meshes);
 paintBase();try{paintSel()}catch(e){}try{hud()}catch(e){}
 return rem.size;
}

// Triangulate a merged region that may be concave and may have holes. A fan from the first vertex
// only works on a convex loop: on an L-shaped boundary it lays triangles outside the face and over
// each other, and it covers a hole instead of leaving it open. Blender dissolves into one face over
// the whole boundary; this does the same job by ear-clipping the outer loop and bridging each hole
// into it first, which is what a face with a hole has to be once it is triangles.
function triRegion(loops,n,push){
 const uu=new THREE.Vector3(Math.abs(n.x)>.9?0:1,Math.abs(n.x)>.9?1:0,0);
 uu.crossVectors(n,uu).normalize();
 const ww=new THREE.Vector3().crossVectors(n,uu);
 const P2=new Map();
 const proj=vi=>{let q=P2.get(vi);if(!q){const p0=core.V[vi].p;q=[p0.dot(uu),p0.dot(ww)];P2.set(vi,q)}return q};
 const area=loop=>{let a=0;for(let i=0;i<loop.length;i++){const p0=proj(loop[i]),p1=proj(loop[(i+1)%loop.length]);a+=p0[0]*p1[1]-p1[0]*p0[1]}return a/2};
 const segHit=(a,b,c,d)=>{
  const cr=(o,p,q)=>(p[0]-o[0])*(q[1]-o[1])-(p[1]-o[1])*(q[0]-o[0]);
  const d1=cr(a,b,c),d2=cr(a,b,d),d3=cr(c,d,a),d4=cr(c,d,b);
  return ((d1>1e-12&&d2<-1e-12)||(d1<-1e-12&&d2>1e-12))&&((d3>1e-12&&d4<-1e-12)||(d3<-1e-12&&d4>1e-12))};
 let outer=loops.slice().sort((a,b)=>Math.abs(area(b))-Math.abs(area(a)))[0];
 if(!outer||outer.length<3)return false;
 if(area(outer)<0)outer=outer.slice().reverse();
 const holes=loops.filter(l=>l!==outer).map(l=>area(l)>0?l.slice().reverse():l.slice());
 // bridge every hole into the outer loop by the shortest pair that does not cross any edge
 holes.forEach(h=>{
  let best=null;
  for(let i=0;i<outer.length;i++)for(let j=0;j<h.length;j++){
   const A=outer[i],B=h[j];
   const d=proj(A)[0]-proj(B)[0],e=proj(A)[1]-proj(B)[1],dist=d*d+e*e;
   if(best&&dist>=best.d)continue;
   let bad=false;
   const test=(loop,skipA,skipB)=>{for(let k=0;k<loop.length&&!bad;k++){
    const c=loop[k],dd=loop[(k+1)%loop.length];
    if(c===A||dd===A||c===B||dd===B)continue;
    if(segHit(proj(B),proj(A),proj(c),proj(dd)))bad=true}};
   test(outer);holes.forEach(o=>{if(o!==h)test(o)});
   if(bad)continue;
   best={i,j,d:dist};
  }
  if(!best)return;
  const ring=[];
  // walk the hole right round and land back on its first vertex, so the bridge edge is traversed twice
  for(let k=0;k<=h.length;k++)ring.push(h[(best.j+k)%h.length]);
  // walk out to the hole, round it, and come back along the same bridge edge
  outer=outer.slice(0,best.i+1).concat(ring,[outer[best.i]],outer.slice(best.i+1));
 });
 // ear clipping on the (possibly bridged) loop
 const idx=outer.map((_,i)=>i);
 const cr2=(o,a,b)=>{const p0=proj(outer[o]),p1=proj(outer[a]),p2=proj(outer[b]);
  return (p1[0]-p0[0])*(p2[1]-p0[1])-(p1[1]-p0[1])*(p2[0]-p0[0])};
 const inTri=(p,a,b,c)=>{const A=proj(outer[a]),B=proj(outer[b]),C=proj(outer[c]);
  const d1=(B[0]-A[0])*(p[1]-A[1])-(B[1]-A[1])*(p[0]-A[0]);
  const d2=(C[0]-B[0])*(p[1]-B[1])-(C[1]-B[1])*(p[0]-B[0]);
  const d3=(A[0]-C[0])*(p[1]-C[1])-(A[1]-C[1])*(p[0]-C[0]);
  return (d1>=0&&d2>=0&&d3>=0)||(d1<=0&&d2<=0&&d3<=0)};
 let guard=0;
 while(idx.length>3&&guard++<2000){
  let clipped=false;
  for(let i=0;i<idx.length;i++){
   const a=idx[(i+idx.length-1)%idx.length],b=idx[i],c=idx[(i+1)%idx.length];
   if(cr2(a,b,c)<=1e-12)continue;
   let ok=true;
   const pa=proj(outer[a]),pb=proj(outer[b]),pc=proj(outer[c]);
   const same=(q,r)=>Math.abs(q[0]-r[0])<1e-9&&Math.abs(q[1]-r[1])<1e-9;
   for(const j of idx){if(j===a||j===b||j===c)continue;
    const pj=proj(outer[j]);
    // a bridge repeats two vertices, so a copy sitting on an ear corner is not a blocker
    if(same(pj,pa)||same(pj,pb)||same(pj,pc))continue;
    if(inTri(pj,a,b,c)){ok=false;break}}
   if(!ok)continue;
   push(outer[a],outer[b],outer[c]);idx.splice(i,1);clipped=true;break;
  }
  if(!clipped)return false;
 }
 if(idx.length===3){push(outer[idx[0]],outer[idx[1]],outer[idx[2]]);return true}
 return false;
}

// Triangulate a flat region that may be concave and may have holes, from plain points rather than
// from the core's own verts. Same walk as triRegion - bridge every hole into the outer ring, then
// ear-clip - with two differences: the points are the ones a tool is about to write, and the
// remainder is always closed with a fan, so a ring can never come out partly covered.
function triPolyHoles(pts,rings,n,emit){
 const uu=new THREE.Vector3(Math.abs(n.x)>.9?0:1,Math.abs(n.x)>.9?1:0,0);
 uu.crossVectors(n,uu).normalize();
 const ww=new THREE.Vector3().crossVectors(n,uu);
 const p2=pts.map(q=>[q.dot(uu),q.dot(ww)]);
 const area=r=>{let a=0;for(let i=0;i<r.length;i++){const p0=p2[r[i]],p1=p2[r[(i+1)%r.length]];a+=p0[0]*p1[1]-p1[0]*p0[1]}return a/2};
 const segHit=(a,b,c,d)=>{const cr=(o,p,q)=>(p[0]-o[0])*(q[1]-o[1])-(p[1]-o[1])*(q[0]-o[0]);
  const d1=cr(a,b,c),d2=cr(a,b,d),d3=cr(c,d,a),d4=cr(c,d,b);
  return ((d1>1e-12&&d2<-1e-12)||(d1<-1e-12&&d2>1e-12))&&((d3>1e-12&&d4<-1e-12)||(d3<-1e-12&&d4>1e-12))};
 let oi=0;
 rings.forEach((r,i)=>{if(Math.abs(area(r))>Math.abs(area(rings[oi])))oi=i});
 let outer=rings[oi].slice();
 if(outer.length<3)return false;
 if(area(outer)<0)outer.reverse();
 // the holes are the other rings - identified by index, because the outer ring above may be a
 // reversed copy and comparing by reference then picks the outer ring up as one of its own holes
 const holes=rings.filter((r,i)=>i!==oi).map(r=>area(r)>0?r.slice().reverse():r.slice());
 holes.forEach(h=>{
  let best=null;
  for(let i=0;i<outer.length;i++)for(let j=0;j<h.length;j++){
   const A=outer[i],B=h[j];
   const dx=p2[A][0]-p2[B][0],dy=p2[A][1]-p2[B][1],dist=dx*dx+dy*dy;
   if(best&&dist>=best.d)continue;
   let bad=false;
   const test=(r,skipA,skipB)=>{for(let k=0;k<r.length&&!bad;k++){
    const c=r[k],dd=r[(k+1)%r.length];
    if(c===A||dd===A||c===B||dd===B)continue;
    if(segHit(p2[B],p2[A],p2[c],p2[dd]))bad=true}};
   test(outer);holes.forEach(o=>{if(o!==h)test(o)});
   if(bad)continue;
   best={i,j,d:dist};
  }
  if(!best)return;
  const ring=[];
  for(let k=0;k<=h.length;k++)ring.push(h[(best.j+k)%h.length]);
  outer=outer.slice(0,best.i+1).concat(ring,[outer[best.i]],outer.slice(best.i+1));
 });
 const idx=outer.map((_,i)=>i);
 const cr2=(o,a,b)=>{const p0=p2[outer[o]],p1=p2[outer[a]],p3=p2[outer[b]];
  return (p1[0]-p0[0])*(p3[1]-p0[1])-(p1[1]-p0[1])*(p3[0]-p0[0])};
 const inTri=(p,a,b,c)=>{const A=p2[outer[a]],B=p2[outer[b]],C=p2[outer[c]];
  const d1=(B[0]-A[0])*(p[1]-A[1])-(B[1]-A[1])*(p[0]-A[0]);
  const d2=(C[0]-B[0])*(p[1]-B[1])-(C[1]-B[1])*(p[0]-B[0]);
  const d3=(A[0]-C[0])*(p[1]-C[1])-(A[1]-C[1])*(p[0]-C[0]);
  return (d1>=0&&d2>=0&&d3>=0)||(d1<=0&&d2<=0&&d3<=0)};
 const same=(q,r)=>Math.abs(q[0]-r[0])<1e-9&&Math.abs(q[1]-r[1])<1e-9;
 let guard=0;
 while(idx.length>3&&guard++<4000){
  let cut=false;
  for(let i=0;i<idx.length;i++){
   const a=idx[(i-1+idx.length)%idx.length],b=idx[i],c=idx[(i+1)%idx.length];
   if(cr2(a,b,c)<=1e-12)continue;
   let ok=true;
   const pa=p2[outer[a]],pb=p2[outer[b]],pc=p2[outer[c]];
   for(const j of idx){if(j===a||j===b||j===c)continue;
    const pj=p2[outer[j]];
    if(same(pj,pa)||same(pj,pb)||same(pj,pc))continue;
    if(inTri(pj,a,b,c)){ok=false;break}}
   if(!ok)continue;
   emit(outer[a],outer[b],outer[c]);idx.splice(i,1);cut=true;break;
  }
  if(!cut)break;
 }
 if(idx.length===3)emit(outer[idx[0]],outer[idx[1]],outer[idx[2]]);
 else if(idx.length>3)for(let i=1;i+1<idx.length;i++)emit(outer[idx[0]],outer[idx[i]],outer[idx[i+1]]);
 return true;
}

function dissolveGroup(selG,perMesh){
 const selF={size:selG.length,forEach:fn=>selG.forEach(fn)};
 const BK=(a,b)=>a<b?a+'_'+b:b+'_'+a;
 const selT=new Set();
 selF.forEach(fi=>{const F=core.F[fi];if(!F)return;F.t.forEach(ti=>selT.add(ti))});
 if(!selT.size)return false;
 const byMesh=new Map();
 selT.forEach(ti=>{const t=core.T[ti];const arr=byMesh.get(t.m);if(arr)arr.push(ti);else byMesh.set(t.m,[ti])});
 let did=false;
 byMesh.forEach((tis,m)=>{
  const rec=perMesh.get(m);if(!rec)return;
  const em=new Map();
  tis.forEach(ti=>{const t=core.T[ti];for(let q=0;q<3;q++){const a2=t.v[q],b2=t.v[(q+1)%3],kk=BK(a2,b2);
   const r=em.get(kk);if(r)r.n++;else em.set(kk,{a:a2,b:b2,n:1})}});
  const bd=[];em.forEach(r=>{if(r.n===1)bd.push(r)});
  if(bd.length<3)return;
  const next=new Map();bd.forEach(r=>next.set(r.a,r.b));
  const loops=[],seen=new Set();
  bd.forEach(r=>{
   if(seen.has(r.a))return;
   const loop=[];let cur=r.a,guard=0,ok=true;
   while(guard++<6000){seen.add(cur);loop.push(cur);const nx=next.get(cur);
    if(nx===undefined){ok=false;break}
    if(nx===r.a)break;
    cur=nx}
   if(ok&&loop.length>=3)loops.push(loop);
  });
  if(!loops.length)return;
  const t0=core.T[tis[0]],mat=matOf(m,t0.g);
  tis.forEach(ti=>rec.skip.add(core.T[ti].g));
  // one region over the whole boundary, concave or holed: ear-clipped, not fanned
  const nrm=new THREE.Vector3();loops.forEach(l=>l.forEach(vi=>nrm.add(core.F[core.fOf[tis[0]]]?core.F[core.fOf[tis[0]]].n:new THREE.Vector3())));
  const nref=(core.F[core.fOf[tis[0]]]||{}).n||new THREE.Vector3(0,0,1);
  let any=false;
  const ok=triRegion(loops,nref,(a2,b2,c2)=>{
   const ids=[a2,b2,c2].map(vi=>localIdx(m,vi));
   if(ids.some(i=>i<0))return;
   // wind each triangle the same way as the face it replaces
   const A=core.V[a2].p,B=core.V[b2].p,C=core.V[c2].p;
   const nn=new THREE.Vector3().subVectors(B,A).cross(new THREE.Vector3().subVectors(C,A));
   if(nn.dot(nref)<0)rec.tris.push({a:ids[0],b:ids[2],c:ids[1],mat});
   else rec.tris.push({a:ids[0],b:ids[1],c:ids[2],mat});
   any=true;
  });
  if(ok&&any)did=true;
 });
 return did;
}

// ---- weld T-junctions: a vertex standing in the middle of an edge gets that edge
// split on BOTH sides at once, so the shell is welded instead of just touching ----
// ---- topology audit: the four numbers a mesh has to keep before and after any operation ----
// open = boundary edges (one triangle), non-manifold = more than two, flipped = an edge whose two
// triangles walk it the same way (the faces disagree about which side is out), ngons = faces the
// face layer carries with more than four sides. Cheap enough to call after every op.
function topoAudit(){
 if(!core)return null;
 const dirOf=(ti,a,b)=>{const t=core.T[ti];if(!t)return 0;
  for(let k=0;k<3;k++){const u=t.v[k],w=t.v[(k+1)%3];
   if(u===a&&w===b)return 1;if(u===b&&w===a)return -1}
  return 0};
 let open=0,nonmanifold=0;
 const flipE=[],flipT=new Set();
 core.E.forEach(e=>{
  const c=e.t?e.t.length:0;
  if(c===1)open++;
  else if(c>2)nonmanifold++;
  if(c===2){
   const d0=dirOf(e.t[0],e.a,e.b),d1=dirOf(e.t[1],e.a,e.b);
   if(d0&&d1&&d0===d1){flipE.push([e.a,e.b]);flipT.add(e.t[0]);flipT.add(e.t[1])}
  }
 });
 let ngons=0;
 if(core.F)core.F.forEach(F=>{if(F.t&&F.t.length>4)ngons++});
 // duplicate triangles: the same three vertices twice. buildCore welds vertices by position, so two
 // coincident triangles land on the same triple and show up here rather than as a closed surface.
 const seen=new Map();let dupTris=0,zeroTris=0;
 core.T.forEach(t=>{const k=[t.v[0],t.v[1],t.v[2]].sort((a,b)=>a-b).join('_');
  if(seen.has(k))dupTris++;else seen.set(k,1);
  const A=core.V[t.v[0]].p,B=core.V[t.v[1]].p,C=core.V[t.v[2]].p;
  const ab=new THREE.Vector3().subVectors(B,A),ac=new THREE.Vector3().subVectors(C,A);
  if(new THREE.Vector3().crossVectors(ab,ac).lengthSq()<1e-14)zeroTris++;});
 // Vertices no triangle owns, and two vertices on one point. Every field above is read off the
 // triangles and the edges, so a mesh can pass all of them and still carry dead points: measured on a
 // cube, symmetrize left V16 for a shape of 12 points, four of them owned by no triangle, and the
 // audit said open 0 / nonmanifold 0 / dupTris 0 - a clean report for a mesh with four dead vertices.
 // buildCore welds by a 1e-4 key, so a duplicate only survives when the two points land either side of
 // a key boundary, which is why counting them here is not the same as trusting that weld.
 const vUse=new Array(core.V.length).fill(0);
 core.T.forEach(t=>t.v.forEach(v=>{if(v>=0&&v<vUse.length)vUse[v]++}));
 const orphanVerts=vUse.reduce((a,c)=>a+(c?0:1),0);
 const vKey=new Map();let dupVerts=0;
 core.V.forEach(v=>{const k=Math.round(v.p.x*1e4)+','+Math.round(v.p.y*1e4)+','+Math.round(v.p.z*1e4);
  if(vKey.has(k))dupVerts++;else vKey.set(k,1)});
 // vertices on no edge of the body. The edge layer is the face boundaries, so a point the face merge
 // left behind as a triangulation centre is in triangles and on no edge: symmetrize on a cube leaves
 // four of them, the vertex dots show them, and every count above still answers clean.
 const eUse=new Array(core.V.length).fill(false);
 core.E.forEach(e=>{if(e.a>=0&&e.a<eUse.length)eUse[e.a]=true;if(e.b>=0&&e.b<eUse.length)eUse[e.b]=true});
 const looseVerts=eUse.reduce((a,c)=>a+(c?0:1),0);
 return {tris:core.T.length,verts:core.V.length,edges:core.E.length,
  open,nonmanifold,flippedEdges:flipE.length,flippedTris:flipT.size,
  flippedFaces:(function(){const f=new Set();flipT.forEach(ti=>{const fi=core.fOf?core.fOf[ti]:-1;if(fi>=0)f.add(fi)});return f.size})(),
  ngons,dupTris,zeroTris,orphanVerts,dupVerts,looseVerts};
}
function weldTJunctions(tol,PASS){
 PASS=PASS|0;
 if(!core||window.__tjOff)return 0;
 const th=(tol===undefined||tol===null)?0.0015:tol;
 const BK=(a,b)=>a<b?a+'_'+b:b+'_'+a;
 // a point only earns a split when the other side already owns the piece it would create: the edge
 // (a,p) or (p,b) has to exist. Without that test a stray vertex that happens to sit on a rim edge
 // turns one boundary edge into two, which is why the first attempt measured open 32 -> 51.
 const edgeSet=new Set(core.E.map(e=>BK(e.a,e.b)));
 const splits=new Map();
 let count=0;
 const ab=new THREE.Vector3(),ap=new THREE.Vector3();
 core.E.forEach(e=>{
  const A=core.V[e.a].p,B=core.V[e.b].p;
  ab.subVectors(B,A);const L2=ab.lengthSq();
  if(L2<1e-12)return;
  const list=[];
  core.V.forEach((v,j)=>{
   if(j===e.a||j===e.b)return;
   const t=ap.subVectors(v.p,A).dot(ab)/L2;
   if(t<=0.02||t>=0.98)return;
   const q=A.clone().addScaledVector(ab,t);
   if(q.distanceTo(v.p)>th)return;
   if(!edgeSet.has(BK(e.a,j))&&!edgeSet.has(BK(j,e.b)))return;
   list.push({t,j});
  });
  if(list.length){
   // skip a flat/collinear edge: splitting there would only make zero-area triangles
   let flat=true;
   (e.t||[]).forEach(ti=>{const t=core.T[ti];if(!t)return;
    t.v.forEach(w=>{if(w===e.a||w===e.b)return;
     const d=core.V[w].p.clone().sub(A);const cr=new THREE.Vector3().crossVectors(ab,d).length()/Math.sqrt(L2);
     if(cr>th*4)flat=false})});
   if(!flat){splits.set(BK(e.a,e.b),{a:e.a,b:e.b,list});count+=list.length}
  }
 });
 if(!count)return 0;
 const score=()=>{const em=new Map();
  const K=v=>Math.round(v.x*1e4)+','+Math.round(v.y*1e4)+','+Math.round(v.z*1e4);
  core.meshes.forEach(m=>{m.updateWorldMatrix(true,false);const g=m.geometry,pos=g.attributes.position;if(!pos)return;
   const idx=g.index?Array.from(g.index.array):[...Array(pos.count).keys()];const tv=new THREE.Vector3();
   for(let i=0;i+2<idx.length;i+=3){const ks=[0,1,2].map(k=>{tv.fromBufferAttribute(pos,idx[i+k]).applyMatrix4(m.matrixWorld);return K(tv)});
    for(let k=0;k<3;k++){const a2=ks[k],b2=ks[(k+1)%3],kk=a2<b2?a2+'|'+b2:b2+'|'+a2;em.set(kk,(em.get(kk)||0)+1)}}});
  let open=0,split=0;em.forEach(c=>{if(c===1)open++;else if(c>2)split++});return {open,split}};
 const before=score();
 window.__tjDbg={count,before,after:null,touched:0,rolled:false,tol:th,edges:[...splits.keys()].slice(0,20)};
 const backup=core.meshes.map(m=>m.geometry.clone());
 const perMesh=new Map();
 core.meshes.forEach(m=>perMesh.set(m,{verts:[],tris:[],vmap:new Map(),inv:new THREE.Matrix4().copy(m.matrixWorld).invert(),skip:new Set()}));
 const giOf=(m,cv)=>{
  const rec=perMesh.get(m);
  const refs=core.V[cv].refs;
  for(let i=0;i<refs.length;i++)if(refs[i].m===m)return refs[i].gi;
  const wp=core.V[cv].p;
  const k=Math.round(wp.x*1e4)+','+Math.round(wp.y*1e4)+','+Math.round(wp.z*1e4);
  let ni=rec.vmap.get(k);
  if(ni!==undefined)return -1-ni;
  const lp=wp.clone().applyMatrix4(rec.inv);
  rec.verts.push({p:[lp.x,lp.y,lp.z],uv:[0,0],n:[0,1,0]});
  ni=rec.verts.length-1;rec.vmap.set(k,ni);
  return -1-ni;
 };
 let touched=0;
 // the split, per triangle, fanning from the vertex OPPOSITE the edge that carries the points. The old
 // fan started at v0 whatever edge the points sat on: on a triangle (a,b,c) with a point p on edge a-b
 // it wrote (a,p,b) - a zero-area sliver - and (a,b,c) again, so the long edge a-b survived, the
 // surface stayed open and the op only added faces. Measured on the torn car: 18 points found, 0
 // edges closed, F 50 -> 61. The points are ordered by their distance from the triangle's own a, so a
 // chain of them splits the edge into the same segments the other side already has.
 const splitTri=(tri,mat,depth,out)=>{
  if(depth>8){out.push({tri,mat});return}
  for(let k=0;k<3;k++){
   const a2=tri[k],b2=tri[(k+1)%3];
   const sp=splits.get(BK(a2,b2));
   if(!sp||!sp.list||!sp.list.length)continue;
   const c2=tri[(k+2)%3];
   const ord=sp.list.map(p=>({j:p.j,d:(sp.a===a2?p.t:1-p.t)})).sort((x,y)=>x.d-y.d);
   let prev=a2;
   ord.forEach(p=>{splitTri([prev,p.j,c2],mat,depth+1,out);prev=p.j});
   splitTri([prev,b2,c2],mat,depth+1,out);
   return;
  }
  out.push({tri,mat});
 };
 core.T.forEach(t=>{
  const rec=perMesh.get(t.m);if(!rec)return;
  const out=[];
  splitTri([t.v[0],t.v[1],t.v[2]],matOf(t.m,t.g),0,out);
  if(out.length===1&&out[0].tri[0]===t.v[0]&&out[0].tri[1]===t.v[1]&&out[0].tri[2]===t.v[2])return;
  touched++;
  rec.skip.add(t.g);
  out.forEach(o=>{
   const A=giOf(t.m,o.tri[0]),B=giOf(t.m,o.tri[1]),C=giOf(t.m,o.tri[2]);
   if(A===B||B===C||A===C)return;
   rec.tris.push({a:A,b:B,c:C,mat:o.mat});
  });
 });
 if(!touched)return 0;
 perMesh.forEach((rec,m)=>{if(rec.skip.size)commitMesh(m,rec.verts,rec.tris,rec.skip)});
 core=buildCore(core.meshes);
 const after=score();
 window.__tjDbg.after=after;window.__tjDbg.touched=touched;
 if(after.open>before.open||after.split>before.split){
  window.__tjDbg.rolled=true;
  core.meshes.forEach((m,i)=>{try{m.geometry.dispose()}catch(e){}m.geometry=backup[i].clone()});
  core=buildCore(core.meshes);paintBase();
  return 0;
 }
 backup.forEach(b=>{try{b.dispose()}catch(e){}});
 paintBase();clearSel();hud();
 if(obj)obj.userData.edited=true;
 // one pass closes the pairs it can see; a chain of three or more points can leave a second pair that
 // only exists after the first split, so pass again while the count is still coming down
 if(PASS<3&&after.open>0&&after.open<before.open){const more=weldTJunctions(th,PASS+1);return count+more}
 return count;
}

// ---- shading: flat, smooth, or auto smooth by angle ----
// the centre of a face, rounded, is the stable name a smooth group keeps across a geometry rebuild
function faceKeyOf(F){const c=new THREE.Vector3();let k=0;F.t.forEach(ti=>core.T[ti].v.forEach(vi=>{c.add(core.V[vi].p);k++}));if(!k)return '';c.divideScalar(k);return c.x.toFixed(4)+','+c.y.toFixed(4)+','+c.z.toFixed(4)}
// shading is a stack now: every shade call appends a group (mode + angle + face set) instead of
// replacing the one before it, so a model can carry "every face at 180" and "the bevel faces at 180"
// at the same time. shadeBuild walks the list in order and the last group that names a face decides
// that face, which is what makes the second group win on the faces it names and nothing else.
function shadeStack(o){
 if(!o||!o.userData)return [];
 if(Array.isArray(o.userData.shadeGroups))return o.userData.shadeGroups;
 const out=[];
 // an object saved before the stack holds a single mode; turn it into group 1 so old scenes shade
 // exactly as they did and the next shade call appends on top instead of throwing the old one away
 if(o.userData.shade){
  const m=o.userData.shade;
  out.push({mode:m,deg:(o.userData.shadeAngle===undefined||o.userData.shadeAngle===null)?30:+o.userData.shadeAngle,
   keys:(m==='sel'?[...(o.userData.smoothKeys||[])]:null)});
  o.userData.shadeGroups=out;
 }
 return out;
}
function shadeBuild(groups){
 if(!core)return false;
 const G=(groups||[]).filter(g=>g&&g.mode);
 const keys=G.map(g=>g.mode==='sel'?new Set(g.keys||[]):null);
 const gi=new Array(core.F.length).fill(-1);
 for(let k=G.length-1;k>=0;k--){
  const g=G[k];
  if(g.mode==='sel'){const st=keys[k];core.F.forEach((F,fi)=>{if(gi[fi]>=0)return;if(st.has(faceKeyOf(F)))gi[fi]=k})}
  else core.F.forEach((F,fi)=>{if(gi[fi]<0)gi[fi]=k});
 }
 const smF=fi=>{const k=gi[fi];return k<0?false:G[k].mode!=='flat'};
 const angF=fi=>{const k=gi[fi];return k<0?30:(G[k].deg===undefined||G[k].deg===null?30:+G[k].deg)};
 const vf=new Map();
 core.F.forEach((F,fi)=>{
  const seen=new Set();
  F.t.forEach(ti=>core.T[ti].v.forEach(v=>seen.add(v)));
  seen.forEach(v=>{const a=vf.get(v);if(a)a.push({n:F.n,fi});else vf.set(v,[{n:F.n,fi}])});
 });
 const perMesh=new Map();
 core.meshes.forEach(m=>{
  m.updateWorldMatrix(true,false);
  const inv=new THREE.Matrix4().copy(m.matrixWorld).invert();
  let nm=null;
  try{nm=new THREE.Matrix3().getNormalMatrix(m.matrixWorld).invert()}catch(e){nm=new THREE.Matrix3()}
  perMesh.set(m,{P:[],N:[],IDX:[],GRP:[],U:[],hasUV:!!(m.geometry&&m.geometry.attributes&&m.geometry.attributes.uv),inv,nm});
 });
 core.F.forEach((F,fi)=>{
  const k=gi[fi];
  const cosA=Math.cos(angF(fi)*Math.PI/180);
  const auto=k>=0&&G[k].mode==='auto';
  F.t.forEach(ti=>{
   const t=core.T[ti];const rec=perMesh.get(t.m);if(!rec)return;
   const base=rec.P.length/3;
   // shading rebuilds the geometry, and a rebuild that forgets uv drops every texture mapping on
   // the object. The corner keeps the uv of the corner it came from.
   const gg=t.m.geometry,ia=gg&&gg.index?gg.index.array:null,ua=gg&&gg.attributes?gg.attributes.uv:null;
   for(let kk=0;kk<3;kk++){
    const vi=t.v[kk];
    const oi=ia?ia[t.g*3+kk]:t.g*3+kk;
    if(rec.hasUV)rec.U.push(ua?ua.getX(oi):0,ua?ua.getY(oi):0);
    const wp=core.V[vi].p.clone().applyMatrix4(rec.inv);
    rec.P.push(wp.x,wp.y,wp.z);
    let n=new THREE.Vector3();
    if(!smF(fi)){n.copy(F.n)}
    else{
     const adj=vf.get(vi)||[];
     // a neighbour only smooths with this face when it sits in the same group: that border is the
     // whole point of the second group, so a face in group 1 must not average across into group 2
     adj.forEach(a=>{if(gi[a.fi]!==k)return;if(!smF(a.fi))return;if(auto&&a.n.dot(F.n)<cosA)return;n.add(a.n)});
     if(n.lengthSq()<1e-12)n.copy(F.n);
     n.normalize();
    }
    n.applyMatrix3(rec.nm).normalize();
    rec.N.push(n.x,n.y,n.z);
   }
   const mi=matOf(t.m,t.g);
   let g=rec.GRP.find(x=>x.materialIndex===mi);
   if(!g){rec.GRP.push({start:rec.IDX.length,count:3,materialIndex:mi})}
   else g.count+=3;
   rec.IDX.push(base,base+1,base+2);
  });
 });
 let did=false;
 perMesh.forEach((rec,m)=>{
  if(!rec.IDX.length)return;
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(rec.P,3));
  geo.setAttribute('normal',new THREE.Float32BufferAttribute(rec.N,3));
  if(rec.hasUV&&rec.U.length)geo.setAttribute('uv',new THREE.Float32BufferAttribute(rec.U,2));
  geo.setIndex(rec.IDX);
  rec.GRP.forEach(g=>geo.addGroup(g.start,g.count,g.materialIndex));
  try{geo.computeBoundingSphere();geo.computeBoundingBox()}catch(e){}
  if(m.geometry&&m.geometry!==geo)m.geometry.dispose();
  m.geometry=geo;
  did=true;
 });
 if(!did)return false;
 // keep what was selected: shading is a display change, and dropping the selection under the user
 // means they have to pick the same faces again before the next tool
 const keep=[...selF].map(fi=>{const F=core.F[fi];if(!F)return null;
  const c=new THREE.Vector3();let k2=0;F.t.forEach(ti=>core.T[ti].v.forEach(vi=>{c.add(core.V[vi].p);k2++}));
  return k2?c.multiplyScalar(1/k2):null}).filter(Boolean);
 const keepE=[...selE].map(ei=>{const e=core.E[ei];return e?[core.V[e.a].p.clone(),core.V[e.b].p.clone()]:null}).filter(Boolean);
 core=buildCore(core.meshes);
 paintBase();clearSel();
 if(keep.length){core.F.forEach((F,fi)=>{const c=new THREE.Vector3();let k2=0;
  F.t.forEach(ti=>core.T[ti].v.forEach(vi=>{c.add(core.V[vi].p);k2++}));if(!k2)return;c.multiplyScalar(1/k2);
  if(keep.some(p0=>p0.distanceToSquared(c)<1e-8))selF.add(fi)})}
 if(keepE.length){core.E.forEach((e,ei)=>{const A=core.V[e.a].p,B=core.V[e.b].p;
  if(keepE.some(([p0,p1])=>(p0.distanceToSquared(A)<1e-8&&p1.distanceToSquared(B)<1e-8)||(p0.distanceToSquared(B)<1e-8&&p1.distanceToSquared(A)<1e-8)))selE.add(ei)})}
 paintSel();hud();
 if(obj){
  const last=G.length?G[G.length-1]:null;
  obj.userData.edited=true;
  if(last){
   obj.userData.shade=last.mode;
   obj.userData.shadeAngle=(last.deg===undefined||last.deg===null)?30:+last.deg;
  }
  if(last&&last.mode==='sel')obj.userData.smoothKeys=[...(last.keys||[])];
  else delete obj.userData.smoothKeys;
 }
 return true;
}
function shadeSel(mode,deg){
 edNumShow('shadeang');
 if(!core||!obj)return false;
 const stored=pGet('shadeang');
 const th=(deg===undefined||deg===null)?(stored===null?30:stored):deg;
 const st=shadeStack(obj);
 const keys=(mode==='sel')?[...selF].map(fi=>core.F[fi]).filter(Boolean).map(faceKeyOf):null;
 st.push({mode:mode,deg:th,keys:keys});
 const ok=shadeBuild(st);
 shadePaintStack();
 return ok;
}
// the stack has to be visible and undoable: an append-only list the user cannot see or pop is a trap
function shadePaintStack(){
 if(!bar)return;
 const box=bar.querySelector('#sh-stack');if(!box)return;
 const g=(obj?shadeStack(obj):[])||[];
 box.innerHTML='';
 if(!g.length){box.style.display='none';return}
 box.style.display='flex';
 const lb=document.createElement('span');lb.className='sh-lb';lb.textContent='مجموعات';box.appendChild(lb);
 g.forEach((gr,k)=>{
  const chip=document.createElement('span');chip.className='sh-ch';
  chip.textContent=(k+1)+' · '+(gr.mode==='flat'?'حاد':(gr.mode==='sel'?((gr.keys||[]).length+' وش'):'الكل'))+' · '+Math.round(gr.deg)+'°';
  const x=document.createElement('button');x.textContent='✕';x.title='امسح المجموعة';
  x.onclick=()=>{const a=shadeStack(obj);if(k>=a.length)return;a.splice(k,1);shadeRepaint()};
  chip.appendChild(x);box.appendChild(chip);
 });
 const cl=document.createElement('button');cl.className='sh-cl';cl.textContent='مسح الكل';
 cl.onclick=()=>{if(obj&&obj.userData)obj.userData.shadeGroups=[];shadeRepaint()};
 box.appendChild(cl);
}
function shadeRepaint(){
 if(!obj||!core)return false;
 const g=shadeStack(obj);
 if(!g.length){
  if(obj.userData){delete obj.userData.shade;delete obj.userData.shadeAngle;delete obj.userData.smoothKeys}
  const ok=shadeBuild([{mode:'flat',deg:30,keys:null}]);
  shadePaintStack();return ok;
 }
 const ok=shadeBuild(g);shadePaintStack();return ok;
}
// Every edit rebuilds the geometry and used to leave it smooth, so a flat or auto-shaded object went
// back to smooth on the next op. Re-apply what the object was set to, with its angle, after each op.
let reapplying=false;
function reapplyShade(){
 if(reapplying||!on||!obj)return false;
 if(!(obj.userData&&(obj.userData.shade||Array.isArray(obj.userData.shadeGroups))))return false;
 reapplying=true;
 try{
  const st=shadeStack(obj);
  if(!st.length)return false;
  return shadeBuild(st);
 }catch(e){return false}finally{reapplying=false}
}
// ear-clip one polygon, in the plane of its own normal, keeping the order it came in: the polygon is
// already wound the way its face points, so the ears are taken as they are instead of re-orienting.
function triPolyPts(pts,emit){
 const n=pts.length;if(n<3)return;
 if(n===3){emit(0,1,2);return}
 let nx=0,ny=0,nz=0;
 for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n];
  nx+=(a.y-b.y)*(a.z+b.z);ny+=(a.z-b.z)*(a.x+b.x);nz+=(a.x-b.x)*(a.y+b.y)}
 const nn=new THREE.Vector3(nx,ny,nz);
 if(nn.lengthSq()<1e-20){for(let i=1;i+1<n;i++)emit(0,i,i+1);return}
 nn.normalize();
 const uu=new THREE.Vector3(Math.abs(nn.x)>.9?0:1,Math.abs(nn.x)>.9?1:0,0);uu.crossVectors(nn,uu).normalize();
 const ww=new THREE.Vector3().crossVectors(nn,uu);
 const p2=pts.map(q=>[q.dot(uu),q.dot(ww)]);
 const cr=(o,a,b)=>(p2[a][0]-p2[o][0])*(p2[b][1]-p2[o][1])-(p2[a][1]-p2[o][1])*(p2[b][0]-p2[o][0]);
 const inTri=(p,a,b,c)=>{
  const d1=(p2[b][0]-p2[a][0])*(p[1]-p2[a][1])-(p2[b][1]-p2[a][1])*(p[0]-p2[a][0]);
  const d2=(p2[c][0]-p2[b][0])*(p[1]-p2[b][1])-(p2[c][1]-p2[b][1])*(p[0]-p2[b][0]);
  const d3=(p2[a][0]-p2[c][0])*(p[1]-p2[c][1])-(p2[a][1]-p2[c][1])*(p[0]-p2[c][0]);
  return d1>=-1e-12&&d2>=-1e-12&&d3>=-1e-12};
 const idx=[...Array(n).keys()];let guard=0;
 while(idx.length>3&&guard++<4000){
  let clipped=false;
  for(let i=0;i<idx.length;i++){
   const a=idx[(i+idx.length-1)%idx.length],b=idx[i],c=idx[(i+1)%idx.length];
   if(cr(a,b,c)<=1e-14)continue;
   let ok=true;
   for(const j of idx){if(j===a||j===b||j===c)continue;if(inTri(p2[j],a,b,c)){ok=false;break}}
   if(!ok)continue;
   emit(a,b,c);idx.splice(i,1);clipped=true;break;
  }
  if(!clipped)break;
 }
 if(idx.length===3)emit(idx[0],idx[1],idx[2]);
 else if(idx.length>3)for(let i=1;i+1<idx.length;i++)emit(idx[0],idx[i],idx[i+1]);
}
// write-back: the one place a tool's polygons become the mesh's triangles. A tool that builds from the
// face layer hands over faces (an n-gon per face, a quad per border edge); nothing is cut to triangles
// before this point, and the disk still only ever sees triangles.
function writeBack(rec,m,tops,harden){
 if(rec.polys&&rec.polys.length){
  const pos=m.geometry.attributes.position;
  const at=id=>id<0?new THREE.Vector3().fromArray(rec.verts[-1-id].p):new THREE.Vector3().fromBufferAttribute(pos,id);
  rec.polys.forEach((pl,pi)=>{
   const pts=pl.v.map(at);
   const ring=pts.map(q=>[q.x,q.y,q.z]);
   // a polygon that carries holes (a face round an opening) keeps one ring per boundary, so the
   // cage can hold the opening open instead of capping it
   const holePts=(pl.holes||[]).map(h=>h.map(at));
   // SUBD_CELLS: a polygon that carries cell rings hands the cage those instead of its own merged
   // boundary, so the cage keeps the cells the cut came from.
   const cellR=(pl.cellRings&&pl.cellRings.length)?pl.cellRings.map(r=>r.map(q=>[q[0],q[1],q[2]])):null;
   const rings=cellR||[ring].concat(holePts.map(h=>h.map(q=>[q.x,q.y,q.z])));
   const idsAll=pl.v.concat(...(pl.holes||[]));
   const emit=(i,j,k)=>{const a=idsAll[i],b=idsAll[j],c=idsAll[k];
    if(a===b||b===c||a===c)return;
    rec.tris.push({a,b,c,mat:pl.mat,top:pl.top,n3:pl.nrm?[pl.nrm,pl.nrm,pl.nrm]:null,polyId:pi,ring,rings})};
   if(!holePts.length){triPolyPts(pts,emit);return}
   const nn=new THREE.Vector3();
   for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];
    nn.x+=(a.y-b.y)*(a.z+b.z);nn.y+=(a.z-b.z)*(a.x+b.x);nn.z+=(a.x-b.x)*(a.y+b.y)}
   if(nn.lengthSq()<1e-20){triPolyPts(pts,emit);return}
   const flat=pts.concat(...holePts);
   const ixR=[pts.map((_,i)=>i)];let off=pts.length;
   holePts.forEach(h=>{ixR.push(h.map((_,i)=>off+i));off+=h.length});
   triPolyHoles(flat,ixR,nn.normalize(),emit);
  });
 }
 if(!rec.tris.length&&!rec.skip.size)return;
 commitMesh(m,rec.verts,rec.tris,rec.skip,harden,rec.skipKeys||null).forEach(t=>{if(tops)tops.push(t)});
}
function doInset(fct){
 if(!selF.size){if(window.alert)alert('اختار وش الأول (وضع الوش) وبعدين إنسِت');return false}
 const MT=pGet('inset');
 const F=(fct===undefined||fct===null)?.24:Math.max(.05,Math.min(.6,fct));
 core.meshes.forEach(m=>m.updateWorldMatrix(true,false));
 const perMesh=new Map();
 core.meshes.forEach(m=>perMesh.set(m,{verts:[],tris:[],vmap:new Map(),inv:new THREE.Matrix4().copy(m.matrixWorld).invert(),skip:new Set()}));
 const mkNew=(m,cv,wp)=>{
  const rec=perMesh.get(m),gi=localIdx(m,cv);if(gi<0)return -1;
  const key=cv+'|'+Math.round(wp.x*1e4)+','+Math.round(wp.y*1e4)+','+Math.round(wp.z*1e4);
  let ni=rec.vmap.get(key);if(ni!==undefined)return ni;
  const pos=m.geometry.attributes.position,uv=m.geometry.attributes.uv,nor=m.geometry.attributes.normal;
  const lp=wp.clone().applyMatrix4(rec.inv);
  const nv={p:[lp.x,lp.y,lp.z],uv:uv?[uv.getX(gi),uv.getY(gi)]:[0,0],n:nor?[nor.getX(gi),nor.getY(gi),nor.getZ(gi)]:[0,1,0]};
  ni=rec.verts.length;rec.verts.push(nv);rec.vmap.set(key,ni);return ni;
 };
 let did=false;
 const newSeams=[];   // the ring and the spokes, kept on the object so a reload rebuilds the same faces
 [...selF].forEach(fi=>{
  const face=core.F[fi];if(!face||!face.t.length)return;
  // walking the face's own triangles, kept as the path the flag has to be measured against
  const deriveLoop=()=>{
   const cnt=new Map(),dir=new Map();
   face.t.forEach(ti=>{const t=core.T[ti];
    for(let k=0;k<3;k++){const a=t.v[k],b=t.v[(k+1)%3];const key=a<b?a+'_'+b:b+'_'+a;
     cnt.set(key,(cnt.get(key)||0)+1);dir.set(key,[a,b])}});
   const next=new Map();let start=null;
   cnt.forEach((n,key)=>{if(n!==1)return;const d=dir.get(key);next.set(d[0],d[1]);if(start===null)start=d[0]});
   if(start===null)return null;
   const lp=[];let cur=start,guard=0;
   while(guard++<4000){lp.push(cur);const nx=next.get(cur);if(nx===undefined)return null;if(nx===start)break;cur=nx}
   return lp.length>=3?lp:null;
  };
  // ED_FACE: the layer already holds this face's outline, so the tool reads it instead of walking
  // the triangles again. Off: the walk above, exactly as before.
  // the layer's ring first: it is the same outline, already stored, and it is the corners a face
  // actually uses (no triangle-fan centre can reach a tool through it)
  const oLoop=(core.osh&&core.osh.faceOf[fi]>=0)?core.osh.F[core.osh.faceOf[fi]].v.map(oi=>core.osh.V[oi].v):null;
  if(oLoop)window.__insetOsh=(window.__insetOsh||0)+1;
  const loop=oLoop||(window.ED_FACE?(core.loopOf(fi)||deriveLoop()):deriveLoop());
  if(!loop)return;
  const t0=core.T[face.t[0]],m=t0.m,rec=perMesh.get(m);if(!rec)return;
  const c=new THREE.Vector3();loop.forEach(vi=>c.add(core.V[vi].p));c.multiplyScalar(1/loop.length);
  const idxOld=[],idxNew=[],wp=[];
  const NF=core.F[fi].n;
  for(let li=0;li<loop.length;li++){
   const vi=loop[li],pr=loop[(li-1+loop.length)%loop.length],nx2=loop[(li+1)%loop.length];
   const p=core.V[vi].p;
   idxOld.push(localIdx(m,vi));
   let w;
   if(MT!==null){
    // even offset: walk the bisector of the two edges at this corner, by 1/cos(half angle) of the
    // typed width, so the border is the same width all the way round and is the number typed. A
    // walk toward the centroid gives a narrower border at a square corner (0.035 for a typed 0.05).
    const e1=new THREE.Vector3().subVectors(core.V[pr].p,p),e2=new THREE.Vector3().subVectors(core.V[nx2].p,p);
    const n1=new THREE.Vector3().crossVectors(NF,e1),n2=new THREE.Vector3().crossVectors(NF,e2);
    const toC=c.clone().sub(p);
    if(n1.dot(toC)<0)n1.negate();
    if(n2.dot(toC)<0)n2.negate();
    if(n1.lengthSq()<1e-12)n1.copy(toC);
    if(n2.lengthSq()<1e-12)n2.copy(toC);
    n1.normalize();n2.normalize();
    const bis=n1.clone().add(n2);
    if(bis.lengthSq()<1e-12)bis.copy(n1);else bis.normalize();
    const k=pFlag('insetEven',1)?1/Math.max(0.35,bis.dot(n1)):1;
    w=p.clone().addScaledVector(bis,Math.min(MT*k,c.distanceTo(p)*0.95));
   } else w=p.clone().add(c.clone().sub(p).multiplyScalar(F));
   const DEP=pGet('insdepth');
   if(DEP!==null)w.addScaledVector(NF,DEP);   // depth: the inset face rides along its own normal
   wp.push(w);
   idxNew.push(mkNew(m,vi,w));
  }
  if(idxOld.some(i=>i<0)||idxNew.some(i=>i<0))return;
  const mat=matOf(m,t0.g);
  for(let i=0;i<loop.length;i++){const j=(i+1)%loop.length;seams.add(skey(wp[i],wp[j]));
   seams.add(skey(core.V[loop[i]].p,wp[i]));
   newSeams.push([wp[i].clone(),wp[j].clone()],[core.V[loop[i]].p.clone(),wp[i].clone()])}
  if(window.ED_FACE){
   // the tool's own result as polygons: the inner face as one n-gon and one quad per border edge.
   // The triangles are only cut when the mesh is written back, below - the same place a face layer
   // would triangulate on save.
   // a polygon names an existing corner by its geometry index and a new point as -1-id, the same
   // encoding commitMesh already takes for triangles
   (rec.polys=rec.polys||[]).push({v:idxNew.map(i=>-1-i),mat,top:1});
   for(let i=0;i<loop.length;i++){const j=(i+1)%loop.length;
    rec.polys.push({v:[idxOld[i],idxOld[j],-1-idxNew[j],-1-idxNew[i]],mat})}
  }else{
   for(let i=1;i+1<loop.length;i++)rec.tris.push({a:-1-idxNew[0],b:-1-idxNew[i],c:-1-idxNew[i+1],mat,top:1});
   for(let i=0;i<loop.length;i++){const j=(i+1)%loop.length;
    rec.tris.push({a:idxOld[i],b:idxOld[j],c:-1-idxNew[j],mat});
    rec.tris.push({a:idxOld[i],b:-1-idxNew[j],c:-1-idxNew[i],mat});
   }
  }
  face.t.forEach(ti=>rec.skip.add(core.T[ti].g));
  did=true;
 });
 if(!did)return false;
 const tops=[];
 perMesh.forEach((rec,m)=>{writeBack(rec,m,tops)});
 core=buildCore(core.meshes);
 paintBase();
 const want=new Set();
 tops.forEach(t=>{const ti=core.T.findIndex(x=>x.m===t.m&&x.g===t.fi);if(ti>=0)want.add(core.fOf[ti])});
 selF.clear();selE.clear();selV.clear();want.forEach(f=>selF.add(f));
 paintSel();hud();
 if(obj){obj.userData.edited=true;keepSeams(newSeams)}
 return true;
}

// taps: capture on window; a real drag still orbits (page handlers keep running)
let d0=null,fd=null,fdTipT=0;
// a drag axis nearly parallel to the view direction has no stable screen direction: its projection is
// radial, so the finger's travel maps to a direction that flips with where you press. Refuse only when
// the axis is that close to head-on. Measured on the default 3/4 view: the front face sits at dot 0.743
// and still projects 120 px per unit, so 0.6 refused a face that drags perfectly well; 0.92 keeps the
// refusal for a face truly pointing at the camera (about 70 px per unit) where the arrow takes over.
const DRAG_DOT_MAX=0.92;
// ---- face drag: a selected face follows the finger along its own normal ----
function edTipMsg(t){const tp=document.querySelector('#ed-tip');if(tp){tp.textContent=t;try{const br=bar.getBoundingClientRect();tp.style.top=Math.round(br.top-40)+'px'}catch(e){}tp.classList.add('on');clearTimeout(fdTipT);fdTipT=setTimeout(()=>tp.classList.remove('on'),1700)}}
function restoreSnap(){
 try{exSnap.g.forEach(sn=>{try{sn.m.geometry.dispose()}catch(e){}sn.m.geometry=sn.g.clone()})}catch(e){return false}
 seams.clear();exSnap.seams.forEach(k=>seams.add(k));
 selE.clear();selF.clear();selV.clear();
 core=buildCore(core.meshes);paintBase();
 exSnap.sel.forEach(i=>{if(core.F[i])selF.add(i)});
 paintSel();hud();return true;
}
function histNums(){
 try{return Array.from(document.querySelectorAll('#ed-bar input')).map(i=>i.value)}catch(e){return []}
}
function histNumsSet(v){
 if(!v)return;
 try{const ins=Array.from(document.querySelectorAll('#ed-bar input'));ins.forEach((el,k)=>{if(k<v.length)el.value=v[k]})}catch(e){}
}
function histCap(){
 if(!core||!core.meshes||!core.meshes.length)return null;
 const g=core.meshes.map(m=>({m:m,g:m.geometry.clone()}));
 let h=0;
 // m28: every float, not every fifth. The old stride could step over the three floats of the very
 // vertex a drag moved - measured on a 13-vertex body, vertex 7 sits at floats 21..23 and the samples
 // were 20 and 25 - so histSame called the moved state "the same as the last entry" and the move
 // recorded nothing. One undo then skipped the move and landed on the cut before it.
 g.forEach(o=>{const a=o.g.attributes.position.array;h=(h*31+a.length)|0;
  for(let k=0;k<a.length;k++)h=(h*31+Math.round(a[k]*1e4))|0});
 return {g:g,seams:[...seams],sel:[...selF],h:h,nums:histNums()};
}
function histSame(a,b){return !!(a&&b&&a.h===b.h&&a.g.length===b.g.length)}
function histSave(){try{if(obj&&obj.userData){obj.userData.edHist={list:hist.list,i:hist.i}}}catch(e){}}
function histPaint(){
 if(hist.btnU){const on_=hist.i>0;hist.btnU.disabled=!on_;hist.btnU.style.opacity=on_?'1':'.32'}
 if(hist.btnR){const on_=hist.i<hist.list.length-1;hist.btnR.disabled=!on_;hist.btnR.style.opacity=on_?'1':'.32'}
}
function histCommit(){
 if(!core||hist.hold)return false;
 const s=histCap();if(!s)return false;
 if(hist.i>=0&&histSame(hist.list[hist.i],s))return false;
 hist.list.length=hist.i+1;
 hist.list.push(s);
 while(hist.list.length>hist.cap)hist.list.shift();
 hist.i=hist.list.length-1;
 histSave();histPaint();
 try{if(window.__edOpDone)window.__edOpDone()}catch(e){}
 return true;
}
function histApply(s){
 if(!s)return false;
 const keep=[...selF];
 s.g.forEach(o=>{try{o.m.geometry.dispose()}catch(e){};o.m.geometry=o.g.clone()});
 seams.clear();s.seams.forEach(k=>seams.add(k));
 selE.clear();selF.clear();selV.clear();
 core=buildCore(core.meshes);paintBase();
 s.sel.forEach(i=>{if(core.F[i])selF.add(i)});
 // undo should leave him able to continue. Fill in a selection only when the restored state has
 // none, and only with faces the restored geometry still has: a face the undo removed is gone, and
 // picking some other face in its place would be worse than picking nothing.
 if(!selF.size&&keep.length)keep.forEach(i=>{if(core.F[i])selF.add(i)});
 histNumsSet(s.nums);
 paintSel();hud();
 try{hndPaint()}catch(e){}
 return true;
}
function histUndo(){
 if(hist.i<=0)return false;
 hist.i--;histApply(hist.list[hist.i]);histSave();histPaint();return true;
}
function histRedo(){
 if(hist.i>=hist.list.length-1)return false;
 hist.i++;histApply(hist.list[hist.i]);histSave();histPaint();return true;
}
// called on entering edit mode: adopt this object's own stack, and if the model was changed outside
// it, record where the model is now instead of pretending the old top is current
function histAdopt(){
 let H=null;try{H=obj&&obj.userData?obj.userData.edHist:null}catch(e){}
 // a stored stack belongs to the meshes it was recorded on. After a save and a load the object is
 // rebuilt from new meshes, so every snapshot in it points at geometry that is no longer in the scene:
 // restoring one wrote the old geometry onto dead meshes and left the live mesh, its seams and the face
 // layer disagreeing - measured on a reloaded object, one undo took 72E/18F/66V/116T to
 // 55E/9F/98V/192T with 50 orphan edges and a face holding a 20000-vertex ring. Only a stack recorded
 // on the meshes this object has now is adopted.
 if(H&&H.list&&H.list.length){
  let ok=true;
  try{H.list.forEach(s=>{if(!s||!s.g)return; s.g.forEach(o=>{if(!o||!o.m||meshes.indexOf(o.m)<0)ok=false})})}catch(e){ok=false}
  if(!ok)H=null;
 }
 if(H&&H.list&&H.list.length){hist.list=H.list;hist.i=Math.max(0,Math.min(H.i,H.list.length-1))}
 else{hist.list=[];hist.i=-1}
 const s=histCap();
 if(s&&(hist.i<0||!histSame(hist.list[hist.i],s))){
  hist.list.length=hist.i+1;hist.list.push(s);hist.i=hist.list.length-1;
 }
 histSave();histPaint();
}
// the axis a face drag will use, chosen as its own step so a handle can be dropped onto it later
// without touching the gesture: the dominant world axis of the face normal, signed to point outward
function faceDragAxis(fi){
 const F0=core.F[fi];if(!F0)return null;
 const n=F0.n,ax=Math.abs(n.x)>=Math.abs(n.y)&&Math.abs(n.x)>=Math.abs(n.z)?'x':(Math.abs(n.y)>=Math.abs(n.z)?'y':'z');
 const sg=n[ax]>=0?1:-1;
 const a=new THREE.Vector3(ax==='x'?sg:0,ax==='y'?sg:0,ax==='z'?sg:0);
 let nx=0,ny=-1,px=0;
 try{const t0=F0.t[0],p0=core.V[core.T[t0].v[0]].p.clone();
  const s0=scr(p0),s1=scr(p0.clone().add(a.clone().multiplyScalar(0.05)));
  const L=Math.hypot(s1.x-s0.x,s1.y-s0.y);px=L;
  if(L>0.5){nx=(s1.x-s0.x)/L;ny=(s1.y-s0.y)/L}}catch(e){}
 let dot=1;
 try{const vd=cam.getWorldDirection(new THREE.Vector3());dot=Math.abs(a.dot(vd))}catch(e){}
 return {axis:ax,sign:sg,nx:nx,ny:ny,px:px,dir:a,dot:dot};
}
function selDiag(){
 let lo=new THREE.Vector3(1e9,1e9,1e9),hi=new THREE.Vector3(-1e9,-1e9,-1e9),any=false;
 selF.forEach(fi=>{const F0=core.F[fi];if(!F0)return;F0.t.forEach(ti=>core.T[ti].v.forEach(vi=>{const p=core.V[vi].p;lo.min(p);hi.max(p);any=true}))});
 return any?lo.distanceTo(hi):0;
}
// the four guards, run on the result of every drag step. A step that damages the mesh is undone and
// said out loud: a drag that silently welds triangles away is worse than no drag, because the model
// is already wrong and nothing on screen explains why.
// 1 weld: buildCore drops a triangle whose corners weld to the same 0.1mm point, so a move that
//   loses triangles is refused instead of quietly eating them.
// 2 no boolean: a face pushed past the far side of the body would fold the mesh through itself.
//   This is a proxy (the region's own extent along the move), not a real intersection test.
function faceDragGuard(tri0,dir,step){
 if(core.T.length<tri0)return 'اترجعت: السحب ده بيلحم مثلثات';
 const sel=new Set(selF),moved=new Set();
 core.T.forEach((t,ti)=>{if(sel.has(core.fOf[ti]))t.v.forEach(v=>moved.add(v))});
 if(!moved.size||!dir)return null;
 let far=1e9,mf=1e9;
 core.V.forEach((v,i)=>{if(moved.has(i))return;const d=v.p.dot(dir);if(d<far)far=d});
 moved.forEach(i=>{const d=core.V[i].p.dot(dir);if(d<mf)mf=d});
 if(far<1e8&&mf<far-1e-6)return 'اترجعت: الوش عدّى الناحية التانية (مفيش بوليان)';
 return null;
}
window.addEventListener('pointerdown',e=>{
 if(!on)return;
 if(e.target&&e.target.closest&&e.target.closest('#ed-bar,#ed-hnd,#rs,#rs-pie,#rs-nav,#rs-vm,#kk-strip,#kk-selbar,#kk-box'))return;
 // A selection gesture owns the press: no move, no tap, no history entry. It only selects, so a finger
 // that starts a box over the model never drags the model with it.
 if(selTool&&core){
  selDrag={tool:selTool,x0:e.clientX,y0:e.clientY,id:e.pointerId,moved:0};
  d0={x:e.clientX,y:e.clientY,id:e.pointerId,moved:0};
  selDragPaint(e.clientX,e.clientY);
  if(selTool==='circle')selApplyCircle(e.clientX,e.clientY,SEL_BRUSH,true,selKindNow());
  e.stopPropagation();
  return;
 }
 // m27: a move is its own history entry. Whatever came before it - an op that committed, an op that
 // did not, a held gesture that never closed - the state the drag finds is recorded here first, so one
 // undo after a drag puts the geometry back where the drag found it and never skips over the op before.
 // a press on the cut line belongs to the loop, not to the mesh under it: it has to come before the
 // plain grab, or the finger drags the face the line sits on instead of the loop.
 if(!hnd&&!fd&&lcHit(e.clientX,e.clientY)){
  hist.hold=false;hndPend=null;try{histCommit()}catch(err){}
  lcDrag={x:e.clientX,y:e.clientY,id:e.pointerId,moved:0};
  try{edSlideBegin('loopcut')}catch(err){}
  d0={x:e.clientX,y:e.clientY,id:e.pointerId,moved:0};
  e.stopPropagation();
  return;
 }
 if(!hnd&&!fd){hist.hold=false;hndPend=null;try{histCommit()}catch(e){}}
 d0={x:e.clientX,y:e.clientY,id:e.pointerId,moved:0};
 // m23: a drag on a face is the plain grab and nothing else. The press arms no second gesture: the
 // old extrude-on-drag arm is gone, so no path can run an extrude beside the move (Karim: «ايوه زي
 // بليندر» - the face moves and the body follows). The extrude lives on the سحب tile.
 try{if(hitSel(e.clientX,e.clientY)&&startMove(e.clientX,e.clientY)){d0.mv=1;e.stopPropagation()}}catch(err){}
 setTimeout(()=>{try{drag=null}catch(err){}},0);
},true);
// radius while dragging: the wheel grows or shrinks the falloff and the ring follows it
window.addEventListener('wheel',e=>{
 if(!on||!dragMv||!SOFT.on)return;
 e.preventDefault();e.stopPropagation();
 const f=e.deltaY<0?1.15:1/1.15;
 SOFT.radius=Math.max(0.005,Math.min(5,softRadius()*f));
 softBuild(dragMv);
 softRing(dragMv.ctr,dragMv.softR,true);
 softHud(dragMv.softR);
},{passive:false,capture:true});
window.addEventListener('pointermove',e=>{
 if(!on||!d0||e.pointerId!==d0.id)return;
 const d=Math.hypot(e.clientX-d0.x,e.clientY-d0.y);
 if(d>3)d0.moved=1;
 if(selDrag){
  selDrag.moved=d0.moved;
  selDragPaint(e.clientX,e.clientY);
  if(selDrag.tool==='circle')selApplyCircle(e.clientX,e.clientY,SEL_BRUSH,true,selKindNow());
  e.stopPropagation();
  return;
 }
 if(lcDrag){
  if(d>2)lcDrag.moved=1;
  if(lcDrag.moved){
   const dx=e.clientX-lcDrag.x,dy=e.clientY-lcDrag.y;
   // the travel is measured along the ring, so a finger that wanders sideways still slides the loop
   // by how far it went along the line rather than by how far it went across it
   const along=dx*((lcSnap&&lcSnap.nx)||1)+dy*((lcSnap&&lcSnap.ny)||0);
   try{edSlideFromPixels('loopcut',along,0)}catch(err){}
  }
  e.stopPropagation();return;
 }
 if(d0.mv&&d>2){applyMove(e.clientX,e.clientY);e.stopPropagation()}
},true);
window.addEventListener('pointercancel',e=>{
 if(selDrag){selDrag=null;selDragEnd();d0=null}
},true);
window.addEventListener('pointerup',e=>{
 if(!on||!d0||e.pointerId!==d0.id)return;
 if(lcDrag){
  const moved=lcDrag.moved;lcDrag=null;d0=null;
  if(moved){
   try{coreNormalsRefresh()}catch(err){}
   try{histCommit()}catch(err){}
  }
  // a press that never moved was a tap on the line, not a slide: nothing to commit and nothing to
  // select, because the loop is already what the tool is showing
  return;
 }
 // the selection gesture ends here, before anything reads the release as a tap or a move
 if(selDrag){
  const sd=selDrag;selDrag=null;selDragEnd();
  if(sd.tool==='box'){
   if(sd.moved){selApplyBox(selRect(sd.x0,sd.y0,e.clientX,e.clientY),false,selKindNow());selTool='';selArmPaint()}
   // a press that never moved is still a tap, and a tap is still the plain pick
   else tapAt(e.clientX,e.clientY);
  }else if(!sd.moved){
   selApplyCircle(e.clientX,e.clientY,SEL_BRUSH,true,selKindNow());
  }
  // the chip releases at the end of the gesture, every time: no gesture leaves the app armed
  selTool='';try{selArmPaint()}catch(err){}
  d0=null;dragMv=null;
  return;
 }
 const wasTap=!d0.moved,mv=d0.mv,md=dragMv;
 if(!wasTap&&md)try{applyMove(e.clientX,e.clientY)}catch(err){}

 d0=null;dragMv=null;
 try{if(window.__kkGrabBadge)window.__kkGrabBadge('')}catch(e){}
 if(!wasTap&&md)try{
  const sv=(md.soft||[]).filter(s=>!s.sel).map(s=>s.i);
  syncGeom(sv.length?md.vs.concat(sv):md.vs,true);
  // m23: a move writes positions only, and core is not rebuilt after it, so every triangle and face
  // the move touched kept the normal it had before the stretch. The next extrude, bevel or inset on
  // one of those faces then pushed along the old direction. Recompute them once, here.
  coreNormalsRefresh();
  histCommit();
 }catch(err){}
 try{softRing(null,0,false)}catch(err){}
 if(hist.hold){hist.hold=false;histCommit()}
 if(wasTap){if(kpArm&&kpTap(e.clientX,e.clientY)){}else if(curArm&&placeCursor(e.clientX,e.clientY)){curArm=false;paintCur()}else tapAt(e.clientX,e.clientY)}
},true);
// the room is a model too: tap a wall in object mode and it selects like any item
(function(){
 const cv=document.getElementById('c');if(!cv)return;
 cv.addEventListener('pointerup',e=>{
  if(window.__edOn)return;
  try{
   if(typeof reditOn!=='undefined'&&reditOn)return;
   if(typeof room==='undefined'||typeof furn==='undefined'||typeof ray==='undefined')return;
   const r=cv.getBoundingClientRect();
   ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1),cam);
   const hf=ray.intersectObjects(furn.children,true).find(h=>h.object&&h.object.isMesh&&!h.object.userData.shadow);
   const rm=[];room.traverse(x=>{if(x.isMesh&&!x.userData.shadow)rm.push(x)});
   const hr=ray.intersectObjects(rm,false)[0];
   if(hr&&(!hf||hr.distance<hf.distance)){
    if(!room.userData.name)room.userData.name='الغرفة';
    lastTap={obj:room,mesh:hr.object};
    if(typeof sel==='undefined'||sel!==room)select(room);
   }else if(hf){let o=hf.object;while(o&&o.parent!==furn)o=o.parent;if(o&&o.parent===furn)lastTap={obj:o,mesh:hf.object}}
  }catch(err){}
 },true);
})();
// keep the edited object selected while editing
const _sel=window.select;
if(typeof _sel==='function')window.select=function(o){if(on&&o&&o!==obj)return;return _sel.apply(this,arguments)};
// hidden trigger for the v2 shell
{const b=document.createElement('button');b.id='edopen';b.style.display='none';const act=()=>{showTool()};b.onclick=act;if(window.kkAct)window.kkAct['#edopen']=act;document.body.appendChild(b)}

// ---- شطف (bevel): cut the selected edges. Work is per FACE (a merged coplanar face moves as one),
//      and every corner becomes one point per adjacent face, so the chamfer closes instead of tearing.
function bevelSel(){
 // a face selection means its boundary loop: that is what a person means by bevelling a face, and the
 // engine's bevel runs on edges. Derived here, not stored, so every restore-then-reapply pass of the
 // scrub rebuilds the same edge set from the snapshot instead of depending on the last pass's leftovers.
 let fromFace=false,faceDiag=0;
 if(!selE.size&&selF.size&&core){
  const em=new Map();core.E.forEach((e,i)=>{em.set(e.a+'_'+e.b,i);em.set(e.b+'_'+e.a,i)});
  const bb=new THREE.Box3();
  selF.forEach(fi=>{const l=core.loopOf(fi)||[];
   l.forEach(vi=>{if(core.V[vi])bb.expandByPoint(core.V[vi].p)});
   for(let k=0;k<l.length;k++){const a=l[k],b=l[(k+1)%l.length],ei=em.get(a+'_'+b);
    if(ei!==undefined)selE.add(ei)}});
  if(selE.size){fromFace=true;if(!bb.isEmpty())faceDiag=bb.getSize(new THREE.Vector3()).length();paintSel()}
 }
 if(!selE.size){if(window.alert)alert('اختار ضلع أو أكتر (وضع الضلع) وبعدها شطف');return false}
 // an edge whose two faces are coplanar has no corner to chamfer. The engine used to drop that edge
 // and one of the faces and still return success: data loss with no message, found on the TV's screen
 // lip (inset leaves the ring and the inner face in one plane). Refuse the whole selection when every
 // edge in it is flat, and skip the flat ones when the selection also has real corners to bevel.
 const _triFace=new Map();
 core.F.forEach((F,fi)=>{if(F&&F.t)F.t.forEach(ti=>_triFace.set(ti,fi))});
 const _flatEdge=ei=>{
  const e=core.E[ei];if(!e)return false;
  const fs=new Set();
  (e.t||[]).forEach(ti=>{const fi=_triFace.get(ti);if(fi!==undefined)fs.add(fi)});
  if(fs.size!==2)return false;
  const arr=[...fs];const f1=core.F[arr[0]],f2=core.F[arr[1]];
  if(!f1||!f2||!f1.n||!f2.n)return false;
  return Math.abs(f1.n.dot(f2.n))>0.99999;
 };
 const _flat=[...selE].filter(ei=>_flatEdge(ei));
 if(_flat.length){
  if(_flat.length===selE.size){
   try{if(window.toast)toast('الشطف محتاج زاوية: الضلع بين وشّين في نفس المستوى، والشطف عليه بيشيل الوش')}catch(e){}
   return false;
  }
  _flat.forEach(ei=>selE.delete(ei));
  paintSel();
  try{if(window.toast)toast('اتخطّى '+_flat.length+' ضلع مسطّح (مفيش زاوية يتشطف عليها)')}catch(e){}
 }
 const BK=(a,b)=>a<b?a+'_'+b:b+'_'+a;
 const bev=new Set();let sum=0,cnt=0,minL=1e9;
 selE.forEach(ei=>{const e=core.E[ei];if(!e)return;bev.add(BK(e.a,e.b));const L=core.V[e.a].p.distanceTo(core.V[e.b].p);sum+=L;cnt++;if(L<minL)minL=L});
 if(!bev.size)return false;
 // the chamfer may not cut more than 42% of ANY edge it runs along, not just the selected ones:
 // on a cylinder the cap edge is a tenth of the side edge, and a distance taken from the side
 // edge overshoots it and pushes panels outside the body
 const endV=new Set();
 selE.forEach(ei=>{const e=core.E[ei];if(e){endV.add(e.a);endV.add(e.b)}});
 let minAll=1e9;
 core.E.forEach(e=>{if(!endV.has(e.a)&&!endV.has(e.b))return;
  const L=core.V[e.a].p.distanceTo(core.V[e.b].p);if(L>1e-9&&L<minAll)minAll=L});
 if(minAll>1e8)minAll=minL;
 // clamp_overlap (Blender bevel): on = the offset never runs past the geometry it would overlap,
 // off = the width is used as given and the user can push the chamfer past itself.
 // ON BY DEFAULT, which is Blender's own default for both the tool and the modifier, and measured here:
 // the cabin scene with three subdivisions, every edge beveled at 0.12, gave 68 open edges with the limit
 // off (V742 E590 F113 T1420) and 0 open edges with it on (V742 E632 F167 T1480) - the same vertices, the
 // same typed width, only the limit differs. The scenes that were already clean stay clean either way
 // (cylinder cap and cube face at 0.05 through 0.40), so the limit costs nothing where the width fits.
 // window.BEVEL_CLAMP=0 still turns it off for a test.
 const CLAMP=window.BEVEL_CLAMP!==0;
 const capFor=L=>CLAMP?Math.min(D,L*0.5):D;
 // the automatic width is a fraction of the model, not 22% of an edge: on the 1.4 m TV body the old
 // number was 0.22 m and one tap ate the shape. 3% of the selection's shortest side (3 mm floor),
 // still under the 42% caps below.
 // a face's automatic width is a fraction of the face, not of its shortest boundary edge: on a 32-segment
 // cylinder the rim edges are a tenth of the side, so the edge-based base collapsed to the 3 mm floor and a
 // face bevel looked like nothing happened
 const wAuto=fromFace?Math.max(0.003,0.03*faceDiag):edAutoMeters(0.03,0.003);
 let D=Math.max(1e-4,Math.min(wAuto,minL*.42,minAll*.42));
 // the spec matrix needs a chosen offset; the same hook becomes the UI's distance field
 const asked=window.BEVEL_D?+window.BEVEL_D:0;
 if(window.BEVEL_D) D=Math.max(1e-4,+window.BEVEL_D);
 // clamp_overlap: ONE offset for the whole bevel, taken down to the widest cut the shortest edge
 // it runs along can hold. Blender does the same in bevel_limit_offset (bmesh_bevel.cc:8186): it
 // finds one limited_offset and stores it back in bp->offset, so every point of every strip and
 // corner is measured from the same width. Clamping per point instead let a corner keep one point
 // at the asked width and another at the clamped one, 0.005 apart, and the patch folded over that
 // sliver - the rim tear at widths past 42% of the rim edge.
 // half the shortest edge is where a chamfer stops being a chamfer: on a 1 m cube at exactly 0.5 the
 // six faces shrink to points, their corner points and the corner triangles weld together, and the
 // shape the rebuild hands back is not the body any more - measured, volume 1.1667 and area 7.7321 on
 // a cube that holds 1 and 6, from 20 triangles instead of 44. The limit is one step inside that
 // point, so the clamped result is still a bevel of the body.
 if(CLAMP) D=Math.min(D,Math.max(1e-4,minAll*0.5*(1-1e-3)));
 // and no corner may cut more than 42% of the edge it runs along (capFor below), so that is the
 // width that really lands. Say so when the typed number did not survive, instead of quietly
 // applying a different one.
 const land=CLAMP?Math.min(D,minAll*0.5*(1-1e-3)):D;
 // A width the geometry will not take is the one message a person has to read before the next thing they
 // do, and the bar's toast is the wrong place for it: it is replaced by the next toast and it clears itself
 // after 2.6 s (md-shell.js:218). Measured on the dense cabin rim, where every typed width above 0.03 lands
 // at 0.03: with the toast, the number was gone before a second look. This note is its own element, it says
 // both numbers, and it stays 9 s or until the next bevel replaces it.
 function bvNote(m){
  try{
   let t=document.getElementById('ed-bvnote');
   if(!t){t=document.createElement('div');t.id='ed-bvnote';
    t.style.cssText='position:fixed;left:50%;top:104px;transform:translateX(-50%);background:#161b24ee;color:#ffd9a0;border:1px solid #4a3a1c;border-radius:8px;padding:8px 14px;font-size:14px;line-height:1.5;z-index:40;max-width:88vw;text-align:center;pointer-events:none';
    document.body.appendChild(t)}
   t.textContent=m;t.style.display='block';
   clearTimeout(bvNote.t);bvNote.t=setTimeout(function(){t.style.display='none'},9000);
  }catch(e){}
 }
 // the numbers are cut the way the bar's own field cuts them (two decimals, truncated, not rounded):
 // measured, the field showed 0.06 while the note said 0.07 for the same 0.0652, which is exactly the
 // mismatch this note exists to remove
 const cut2=v=>(Math.floor(v*100)/100).toFixed(2);
 if(asked>land*1.001){bvNote('العرض اتقص من '+cut2(+asked)+' لـ'+cut2(land)+' — أقصى عرض الوش بيسمح بيه')}
 window.__vmD=D;   // the width this bevel used, so the drag can start from it
 // write the width that landed into the bar's field: "تلقائي" with no number was the complaint, and
 // the user can still type over it or clear it back to automatic
 // one width, two places that show it: the panel's العرض field and the bar's docked شطف field are the same
 // quantity, so both are written from the width that actually landed, on every pass of the scrub too. The old
 // code only wrote the field when no width had been asked for, so after a handle pull العرض still read the
 // automatic 0.03 while the geometry carried 0.277 - two "widths" disagreeing on screen.
 try{
  if(!bvTyping&&bevWin){bevWin.value=land.toFixed(3);window.BEVEL_D=land}
 }catch(e){}
 core.meshes.forEach(m=>m.updateWorldMatrix(true,false));
 const perMesh=new Map();
 core.meshes.forEach(m=>perMesh.set(m,{verts:[],tris:[],vmap:new Map(),inv:new THREE.Matrix4().copy(m.matrixWorld).invert(),skip:new Set()}));
 const LP=new THREE.Vector3();
 const addV=(m,wp,gi)=>{
  const rec=perMesh.get(m);if(!rec)return -1;
  const k=Math.round(wp.x*1e4)+','+Math.round(wp.y*1e4)+','+Math.round(wp.z*1e4);
  let ni=rec.vmap.get(k);if(ni!==undefined)return ni;
  LP.copy(wp).applyMatrix4(rec.inv);
  const uv=m.geometry.attributes.uv;
  let u0=0,v0=0;if(uv&&gi>=0&&gi<uv.count){u0=uv.getX(gi);v0=uv.getY(gi)}
  rec.verts.push({p:[LP.x,LP.y,LP.z],uv:[u0,v0],n:[0,1,0]});
  ni=rec.verts.length-1;rec.vmap.set(k,ni);return ni;
 };
 // ring and polyId: the face ring this triangle belongs to. A bevel triangle without one becomes a
 // cage ring of its own, so a face rebuilt as ten triangles put ten rings over surface that is one
 // face of the cage, and every edge inside that face then had four owners instead of two.
 const tri=(rec,x,y,z,mat,nRef,top,src,ring,polyId)=>{
  const A=rec.verts[x].p,B=rec.verts[y].p,Cc=rec.verts[z].p;
  const n=new THREE.Vector3(B[0]-A[0],B[1]-A[1],B[2]-A[2]).cross(new THREE.Vector3(Cc[0]-A[0],Cc[1]-A[1],Cc[2]-A[2]));
  if(n.length()/2<1e-9){window.__bz=window.__bz||[];window.__bz.push({src:src||'?',a:A.map(v=>+v.toFixed(3)),b:B.map(v=>+v.toFixed(3)),c:Cc.map(v=>+v.toFixed(3))})}
  // BEVEL_DEBUG_SRC keeps every triangle's source (face / chamfer / cap) with its points, so the
  // harness can name which piece a broken edge belongs to instead of inferring it
  if(window.BEVEL_DEBUG_SRC)(window.__tri=window.__tri||[]).push({s:src||'?',p:[A.slice(),B.slice(),Cc.slice()]});
  const flip=nRef&&n.dot(nRef)<0;
  const rf=(ring&&window.BEVEL_FACE_RING===1)?{ring,polyId}:null;
  if(flip)rec.tris.push({a:-1-x,b:-1-z,c:-1-y,mat,top,ring:rf?rf.ring:null,polyId:rf?rf.polyId:undefined});
  else rec.tris.push({a:-1-x,b:-1-y,c:-1-z,mat,top,ring:rf?rf.ring:null,polyId:rf?rf.polyId:undefined});
 };
 // the same for a whole face: the ids round the face in order, wound the way nRef points. Nothing is
 // cut here - writeBack ear-clips it when the mesh is written.
 const poly=(rec,ids,mat,nRef,top)=>{
  const uniq=[];ids.forEach(i=>{if(uniq[uniq.length-1]!==i)uniq.push(i)});
  if(uniq.length>2&&uniq[0]===uniq[uniq.length-1])uniq.pop();
  if(uniq.length<3)return;
  const P=uniq.map(i=>new THREE.Vector3().fromArray(rec.verts[i].p));
  let nx=0,ny=0,nz=0;
  for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];
   nx+=(a.y-b.y)*(a.z+b.z);ny+=(a.z-b.z)*(a.x+b.x);nz+=(a.x-b.x)*(a.y+b.y)}
  const nrm=new THREE.Vector3(nx,ny,nz);
  const flip=nRef&&nrm.dot(nRef)<0;
  const out=flip?uniq.slice().reverse():uniq;
  (rec.polys=rec.polys||[]).push({v:out.map(i=>-1-i),mat,top:top?1:0});
 };
 // boundary loop of a merged face - read from the face layer, which is what keeps it, so a loop is
 // walked once per enter instead of once per tool
 const faceLoop=fi=>core.loopOf(fi);
 // ===== VMesh port (Blender bmesh bevel, flat profile) =====
 // Every point the bevel creates is stored once, keyed by the edge, the face and the vertex it
 // belongs to. The shrunk faces, the chamfer strips and the corner patch all read the same cell,
 // so they cannot disagree about where a point is - that disagreement is what tore the rim.
 if(window.BEVEL_VM){
  const SEG=Math.max(1,Math.min(8,(window.BEVEL_SEG|0)||1));
  const ek2=(a,b)=>a<b?a+'_'+b:b+'_'+a;
  const eiOf=new Map();core.E.forEach((e,i)=>eiOf.set(ek2(e.a,e.b),i));
  // every boundary ring of each face, not one: a face round a hole has two, and a rebuild that reads
  // a single ring covers the hole and leaves the rest of the face behind.
  const loops=new Map();
  core.F.forEach((f,fi)=>{
   const l=faceLoop(fi);if(!l)return;
   const all=(core.loopsOf&&core.loopsOf(fi))||[];
   loops.set(fi,all.length?all:[l]);
  });
  const cenF=new Map(),fv=new Map();
  loops.forEach((rings,fi)=>{
   const c=new THREE.Vector3();let k=0;
   rings.forEach(l=>l.forEach(vi=>{c.add(core.V[vi].p);k++;
    const a=fv.get(vi)||[];if(a.indexOf(fi)<0)a.push(fi);fv.set(vi,a)}));
   if(k)c.multiplyScalar(1/k);
   cenF.set(fi,c);
  });
  const touchedV=new Set();
  core.E.forEach(e=>{if(bev.has(ek2(e.a,e.b))){touchedV.add(e.a);touchedV.add(e.b)}});
  const dirTo=(vi,wi)=>{const d=new THREE.Vector3().subVectors(core.V[wi].p,core.V[vi].p);const L=d.length();if(L<1e-9)return d.set(0,0,0);return d.multiplyScalar(1/L)};
  const cutPt=(vi,wi)=>core.V[vi].p.clone().addScaledVector(dirTo(vi,wi),capFor(core.V[wi].p.distanceTo(core.V[vi].p)));
  const loopAt=new Map();
  loops.forEach((rings,fi)=>rings.forEach(l=>{const n=l.length;
   l.forEach((vi,i)=>loopAt.set(fi+'|'+vi,{pr:l[(i-1+n)%n],nx2:l[(i+1)%n]}))}));
  // offset_meet: where the two offsets a face makes at a corner cross. Both of the face's edges
  // beveled and the corner sharp -> they meet at ONE point, and that single point is what lets a
  // fully beveled corner close with no duplicate edges. A nearly straight corner (a cylinder rim
  // is about 165 degrees) sends the crossing far away, so it keeps the two point cut.
  const vmCell=new Map();
  const meetP=(fi,vi)=>{
   const k=fi+'|'+vi;const got=vmCell.get(k);if(got)return got;
   const L=loopAt.get(k);if(!L){const a2=[core.V[vi].p.clone()];vmCell.set(k,a2);return a2}
   const pr=L.pr,nx2=L.nx2;
   const b1=bev.has(ek2(pr,vi)),b2=bev.has(ek2(vi,nx2));
   const v=core.V[vi].p,N=core.F[fi].n,C=cenF.get(fi);
   const l1=core.V[pr].p.distanceTo(v),l2=core.V[nx2].p.distanceTo(v);
   if(l1<1e-9||l2<1e-9){const a2=[v.clone()];vmCell.set(k,a2);return a2}
   const dir1=dirTo(vi,pr),dir2=dirTo(vi,nx2);
   const in1=new THREE.Vector3().crossVectors(N,dir1);if(in1.dot(C.clone().sub(v))<0)in1.negate();in1.normalize();
   const in2=new THREE.Vector3().crossVectors(N,dir2);if(in2.dot(C.clone().sub(v))<0)in2.negate();in2.normalize();
   const d1=capFor(l1),d2=capFor(l2);
   let out;
   const D2=dir1.dot(dir2);
   if(b1&&b2&&D2>-0.7){
    const A1=v.clone().addScaledVector(in1,d1),A2=v.clone().addScaledVector(in2,d2);
    let pt=v.clone();
    const den=new THREE.Vector3().crossVectors(dir1,dir2).dot(N);
    if(Math.abs(den)>1e-7){
     const w3=new THREE.Vector3().subVectors(A2,A1);
     const sc=new THREE.Vector3().crossVectors(w3,dir2).dot(N)/den;
     pt=A1.clone().addScaledVector(dir1,sc);
    }
    if(pt.distanceTo(v)>2.2*D){
     // bmesh_bevel.cc, offset_meet: with equal offsets the meeting point sits on the corner's
     // bisector at offset/sin(angle/2), where angle is the angle between the two edges. Using the
     // offset itself there makes a sharp corner come out narrower than the number typed.
     const bis=in1.clone().add(in2);
     if(bis.lengthSq()>1e-12)bis.normalize();else bis.copy(in1);
     const ca=Math.max(-1,Math.min(1,dir1.dot(dir2)));
     const half=Math.acos(ca)/2;              // half the angle between the two edges
     const sa=Math.max(0.2,Math.sin(half));   // never divide by less than sin of ~11 degrees
     pt=v.clone().addScaledVector(bis,D/sa);
    }
    out=[pt];
   } else if(b1&&b2){
    // A straight-through vertex is not a corner. Cutting it back along both of its edges puts two
    // points on the SAME line, 2*d apart, so the rebuilt ring walks back over the segment the
    // neighbouring vertex already wrote - the rim chain overlaps itself instead of partitioning the
    // line, and the face covers its own plane twice. Blender replaces a beveled corner with its
    // ring chain rather than keeping the corner and supplementing it: here the chain that lies in
    // this face is the offset of the face's own boundary line, so the vertex becomes that one point.
    out=(D2<-0.99999)
      ?[v.clone().addScaledVector(in1,d1),v.clone().addScaledVector(in2,d2)]
      :[v.clone().addScaledVector(dir1,d1),v.clone().addScaledVector(dir2,d2)];}
   else if(b1) out=[v.clone().addScaledVector(in1,d1),cutPt(vi,nx2)];
   else if(b2) out=[cutPt(vi,pr),v.clone().addScaledVector(in2,d2)];
   else out=touchedV.has(vi)?[cutPt(vi,pr),cutPt(vi,nx2)]:[v.clone()];
   vmCell.set(k,out);return out;
  };
  // the point a strip for edge ei takes from face fi at vertex vi
  const stripCorner=(fi,vi,ei)=>{
   const a2=meetP(fi,vi);
   if(a2.length<2)return a2[0];
   const L=loopAt.get(fi+'|'+vi);if(!L)return a2[0];
   const e=core.E[ei];
   return ek2(L.pr,vi)===ek2(e.a,e.b)?a2[0]:a2[1];
  };
  const cell=(ei,fi,vi)=>stripCorner(fi,vi,ei);
  const facePts=new Map(),faceRings=new Map(),rebuilt=new Set();
  // the same skip set, keyed by the triangle's own corner positions, so a commit that rewrites the
  // index array cannot make it name a different triangle
  const skipKeyOf=ti=>{const t=core.T[ti];if(!t||!t.v)return null;
   return t.v.map(vi=>{const p=core.V[vi].p;return Math.round(p.x*1e4)+','+Math.round(p.y*1e4)+','+Math.round(p.z*1e4)}).sort().join('|')};
  const skipAdd=(r2,ti)=>{if(!r2)return;r2.skip.add(core.T[ti].g);
   const k=skipKeyOf(ti);if(k)(r2.skipKeys=r2.skipKeys||new Set()).add(k)};
  const DBG=window.__vmdbg={F:core.F.length,loops:loops.size,noLoop:[],miss:[],rings:[],strips:0,skipT:0,rebuiltT:0,faceOut:[]};
  core.F.forEach((f,fi)=>{
   const rings=loops.get(fi);if(!rings||!rings.length){DBG.noLoop.push(fi);return;}
   let want=false;
   rings.forEach(l=>{for(let i=0;i<l.length;i++){
    if(bev.has(ek2(l[i],l[(i+1)%l.length]))){want=true;break}
    if(touchedV.has(l[i])){want=true;break}}});
   if(!want)return;
   rebuilt.add(fi);
   const out=[],exp=[];
   rings.forEach(l=>{
    const n=l.length,e=[];
    for(let i=0;i<n;i++){
     const vi=l[i];
     const pts=meetP(fi,vi).slice();
     out.push({vi,pts});
     pts.forEach(q=>e.push(q));
    }
    exp.push(e);
   });
   facePts.set(fi,out);
   faceRings.set(fi,exp);
  });
  // faces rebuilt from the points they kept
  facePts.forEach((out,fi)=>{
   const t0=core.T[core.F[fi].t[0]],mm=t0.m,rec=perMesh.get(mm);if(!rec)return;
   const mat=matOf(mm,t0.g),N=core.F[fi].n;
   const flat=[];out.forEach(o=>o.pts.forEach(p=>flat.push(p)));
   DBG.faceOut.push([fi,out.length,flat.length]);DBG.rebuiltT+=core.F[fi].t.length;
   const gi=localIdx(mm,out[0].vi);
   // the rings this face keeps, with the repeats a shared corner leaves behind taken out
   const ringsX=(faceRings.get(fi)||[]).map(r=>{
    const q=[];r.forEach(p=>{if(!q.length||q[q.length-1].distanceToSquared(p)>1e-16)q.push(p)});
    if(q.length>1&&q[0].distanceToSquared(q[q.length-1])<1e-16)q.pop();
    return q}).filter(q=>q.length>=3);
   if(ringsX.length>1){
    // a face round a hole - the collar an extrude leaves round its raised part is an annulus - has
    // more than one boundary ring, and one polygon cannot carry a hole. Two rings are a band and get
    // bridged; more than two go in as one polygon plus its holes, which writeBack triangulates with
    // the holes bridged. Either way the cage keeps one ring per boundary, so the chamfer still
    // closes against the walls and the opening stays open through the subdivision.
    const ids=ringsX.map(r=>r.map(p=>addV(mm,p,gi)));
    if(ids.some(a=>a.some(i=>i<0)))return;
    const sArea=r=>{let a=0;for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length];
     a+=((p.y-q.y)*(p.z+q.z)*N.x+(p.z-q.z)*(p.x+q.x)*N.y+(p.x-q.x)*(p.y+q.y)*N.z)/2}return a};
    if(ringsX.length===2){
     // two rings is a band - the collar is a band round the raised part - and a band is bridged
     // point to point, not ear-clipped: every quad it makes keeps both rings' edges as its own, so
     // the chamfer and the walls close against it, no edge jumps over a point, and the subdivision
     // reads a clean ring of quads instead of a fan of slivers.
     const A=ringsX[0],B=ringsX[1],IA=ids[0],IB=ids[1];
     // both rings are ordered round the band by angle about the band's centre, then walked together
     // one point at a time, which side next being the one whose next angle comes first. That walks
     // the band exactly once whatever the two rings' point counts, and leaves no gap.
     const uu=new THREE.Vector3(Math.abs(N.x)>.9?0:1,Math.abs(N.x)>.9?1:0,0);
     uu.crossVectors(N,uu).normalize();
     const ww=new THREE.Vector3().crossVectors(N,uu);
     const cen=new THREE.Vector3();
     A.forEach(p=>cen.add(p));B.forEach(p=>cen.add(p));cen.multiplyScalar(1/(A.length+B.length));
     const ang=p=>{const d=p.clone().sub(cen);return Math.atan2(d.dot(ww),d.dot(uu))};
     const order=(R,IR)=>{const t=R.map((p,i)=>({i,a:ang(p)}));t.sort((x,y)=>x.a-y.a);
      return {R:t.map(o=>R[o.i]),I:t.map(o=>IR[o.i]),a:t.map(o=>o.a)}};
     const oa=order(A,IA),ob=order(B,IB),nA=oa.R.length,nB=ob.R.length;
     if(!nA||!nB)return;
     const aA=oa.a.concat([oa.a[0]+2*Math.PI]),aB=ob.a.concat([ob.a[0]+2*Math.PI]);
     const quads=[];let i=0,j=0,guard=0;
     while((i<nA||j<nB)&&guard++<nA+nB+4){
      if(j>=nB||(i<nA&&aA[i+1]<=aB[j+1])){quads.push([oa.I[i%nA],oa.I[(i+1)%nA],ob.I[j%nB]]);i++}
      else{quads.push([oa.I[i%nA],ob.I[(j+1)%nB],ob.I[j%nB]]);j++}
     }
     if(!quads.length)return;
     const ptsOf=ix=>ix.map(k=>rec.verts[k].p);
     quads.forEach(q=>{
      let nx2=0,ny2=0,nz2=0;
      for(let k=0;k<q.length;k++){const p=ptsOf(q)[k],r2=ptsOf(q)[(k+1)%q.length];
       nx2+=(p[1]-r2[1])*(p[2]+r2[2]);ny2+=(p[2]-r2[2])*(p[0]+r2[0]);nz2+=(p[0]-r2[0])*(p[1]+r2[1])}
      const dot=nx2*N.x+ny2*N.y+nz2*N.z;
      const ord=dot<0?q.slice().reverse():q;
      (rec.polys=rec.polys||[]).push({v:ord.map(i=>-1-i),mat,top:1});
     });
     core.F[fi].t.forEach(ti=>{const r2=perMesh.get(core.T[ti].m);if(r2){skipAdd(r2,ti);DBG.skipT++}});
     DBG.bridged=(DBG.bridged||0)+1;
     return;
    }
    if(ringsX.length===2){
     // two rings is a band - the collar is a band round the raised part - and a band is bridged
     // point to point, not ear-clipped: every quad it makes keeps both rings' edges as its own, so
     // the chamfer and the walls close against it, no edge jumps over a point, and the subdivision
     // reads a clean ring of quads instead of a fan of slivers.
     const A=ringsX[0],B=ringsX[1],IA=ids[0],IB=ids[1];
     // both rings are ordered round the band by angle about the band's centre, then walked together
     // one point at a time, which side next being the one whose next angle comes first. That walks
     // the band exactly once whatever the two rings' point counts, and leaves no gap.
     const uu=new THREE.Vector3(Math.abs(N.x)>.9?0:1,Math.abs(N.x)>.9?1:0,0);
     uu.crossVectors(N,uu).normalize();
     const ww=new THREE.Vector3().crossVectors(N,uu);
     const cen=new THREE.Vector3();
     A.forEach(p=>cen.add(p));B.forEach(p=>cen.add(p));cen.multiplyScalar(1/(A.length+B.length));
     const ang=p=>{const d=p.clone().sub(cen);return Math.atan2(d.dot(ww),d.dot(uu))};
     const order=(R,IR)=>{const t=R.map((p,i)=>({i,a:ang(p)}));t.sort((x,y)=>x.a-y.a);
      return {R:t.map(o=>R[o.i]),I:t.map(o=>IR[o.i]),a:t.map(o=>o.a)}};
     const oa=order(A,IA),ob=order(B,IB),nA=oa.R.length,nB=ob.R.length;
     if(!nA||!nB)return;
     const aA=oa.a.concat([oa.a[0]+2*Math.PI]),aB=ob.a.concat([ob.a[0]+2*Math.PI]);
     const quads=[];let i=0,j=0,guard=0;
     while((i<nA||j<nB)&&guard++<nA+nB+4){
      if(j>=nB||(i<nA&&aA[i+1]<=aB[j+1])){quads.push([oa.I[i%nA],oa.I[(i+1)%nA],ob.I[j%nB]]);i++}
      else{quads.push([oa.I[i%nA],ob.I[(j+1)%nB],ob.I[j%nB]]);j++}
     }
     if(!quads.length)return;
     const ptsOf=ix=>ix.map(k=>rec.verts[k].p);
     quads.forEach(q=>{
      let nx2=0,ny2=0,nz2=0;
      for(let k=0;k<q.length;k++){const p=ptsOf(q)[k],r2=ptsOf(q)[(k+1)%q.length];
       nx2+=(p[1]-r2[1])*(p[2]+r2[2]);ny2+=(p[2]-r2[2])*(p[0]+r2[0]);nz2+=(p[0]-r2[0])*(p[1]+r2[1])}
      const dot=nx2*N.x+ny2*N.y+nz2*N.z;
      const ord=dot<0?q.slice().reverse():q;
      (rec.polys=rec.polys||[]).push({v:ord.map(i=>-1-i),mat,top:1});
     });
     core.F[fi].t.forEach(ti=>{const r2=perMesh.get(core.T[ti].m);if(r2){skipAdd(r2,ti);DBG.skipT++}});
     DBG.bridged=(DBG.bridged||0)+1;
     return;
    }
    const ord=ids.map(ix=>({ix,a:Math.abs(sArea(ringsX[ids.indexOf(ix)]))})).sort((x,y)=>y.a-x.a);
    const oi=ids.indexOf(ord[0].ix);
    const outer=sArea(ringsX[oi])<0?ord[0].ix.slice().reverse():ord[0].ix;
    const holes=ord.slice(1).map(o=>{const k=ids.indexOf(o.ix);
     return sArea(ringsX[k])>0?o.ix.slice().reverse():o.ix});
    (rec.polys=rec.polys||[]).push({v:outer.map(i=>-1-i),holes:holes.map(h=>h.map(i=>-1-i)),mat,top:1});
    core.F[fi].t.forEach(ti=>{const r2=perMesh.get(core.T[ti].m);if(r2){skipAdd(r2,ti);DBG.skipT++}});
    return;
   }
   // the face is rebuilt from its own boundary, not a fan from a centre point: the loop keeps the
   // face a real n-gon, so its shape survives and no extra vertex appears in the middle
   const Q=[];
   flat.forEach(p=>{if(!Q.length||Q[Q.length-1].distanceToSquared(p)>1e-16)Q.push(p)});
   if(Q.length>1&&Q[0].distanceToSquared(Q[Q.length-1])<1e-16)Q.pop();
   if(Q.length<3)return;
   const uu2=new THREE.Vector3(Math.abs(N.x)>.9?0:1,Math.abs(N.x)>.9?1:0,0);
   uu2.crossVectors(N,uu2).normalize();
   const ww2=new THREE.Vector3().crossVectors(N,uu2);
   const prj=Q.map(p=>[p.dot(uu2),p.dot(ww2)]);
   let ar=0;
   for(let i=0;i<Q.length;i++){const a2=prj[i],b2=prj[(i+1)%Q.length];ar+=a2[0]*b2[1]-a2[1]*b2[0]}
   if(ar<0){Q.reverse();prj.reverse()}
   const ids=Q.map(p=>addV(mm,p,gi));
   if(ids.some(i=>i<0))return;
   // one triangulator for the whole file: the ear clipper the write-back already runs on every
   // polygon. The copy that lived here could stop with a remainder it never emitted - a straight
   // corner on a beveled rim leaves a twelve-sided face whose ears it refuses - and every triangle
   // it dropped left a hole, so the face's boundary walk covered only part of it, the face fell out
   // of the layer, and the surface came out open. triPolyPts always closes its remainder.
   // every triangle of this face carries the face's own boundary as its cage ring, so the whole
   // rebuild is one face of the cage instead of one ring per triangle
   const fring=ids.map(i=>rec.verts[i].p.slice()),fpid='b'+fi;
   triPolyPts(Q,(i0,i1,i2)=>{
    const a2=ids[i0],b2=ids[i1],c2=ids[i2];
    if(a2===b2||b2===c2||a2===c2)return;
    tri(rec,a2,b2,c2,mat,N,0,'face',fring,fpid);
   });
   core.F[fi].t.forEach(ti=>{const r2=perMesh.get(core.T[ti].m);if(r2){skipAdd(r2,ti);DBG.skipT++}});
  });
  // one chamfer strip per beveled edge, a grid over the profile (seg 1 is the plain chamfer)
  // The profile of a rounded chamfer is an arc of radius D round a centre inside the edge, not round
  // the corner vertex; the strip and the corner patch are both measured from that centre so they
  // meet on the same surface.
  const c0map=new Map();
  // The centre the profile is measured from: D inside the TWO faces the beveled edge joins, in the
  // plane through the vertex across the edge. Taking every face at the vertex instead (a cube
  // corner has three) pushes the centre off the cross-section and flattens the arc: a 0.1 bevel
  // with 4 segments put its middle 0.084 from the edge line, where a circle of radius 0.1 sits at
  // 0.0414 - barely rounder than the flat chamfer's 0.0707.
  const c0At=(vi,f1,f2,u)=>{
   const key=vi+'|'+f1+'|'+f2;
   if(c0map.has(key))return c0map.get(key);
   let a00=0,a01=0,a02=0,a11=0,a12=0,a22=0,b0=0,b1=0,b2=0;
   const push=(x,y,z,d)=>{a00+=x*x;a01+=x*y;a02+=x*z;a11+=y*y;a12+=y*z;a22+=z*z;b0+=d*x;b1+=d*y;b2+=d*z};
   [f1,f2].forEach(fi=>{const n2=core.F[fi]&&core.F[fi].n;if(!n2)return;const l=n2.length()||1;
    push(n2.x/l,n2.y/l,n2.z/l,-D)});
   if(u){const l=u.length()||1;push(u.x/l,u.y/l,u.z/l,0)}
   a00+=1e-7;a11+=1e-7;a22+=1e-7;
   const det=a00*(a11*a22-a12*a12)-a01*(a01*a22-a12*a02)+a02*(a01*a12-a11*a02);
   let out=null;
   if(Math.abs(det)>1e-12){
    const xx=(b0*(a11*a22-a12*a12)-a01*(b1*a22-a12*b2)+a02*(b1*a12-a11*b2))/det;
    const yy=(a00*(b1*a22-a12*b2)-b0*(a01*a22-a12*a02)+a02*(a01*b2-b1*a02))/det;
    const zz=(a00*(a11*b2-b1*a12)-a01*(a01*b2-b1*a02)+b0*(a01*a12-a11*a02))/det;
    out=core.V[vi].p.clone().add(new THREE.Vector3(xx,yy,zz));
   } else out=core.V[vi].p.clone();
   c0map.set(key,out);return out;
  };
  const stripEnd=new Map();   // ei|vi -> [Vector3] across the profile, face 1 to face 2
  core.E.forEach((e,ei)=>{
   if(!bev.has(ek2(e.a,e.b)))return;
   const fs=facesOfEdge(e);
   const byMat=new Map();
   fs.forEach(fi=>{const t0=e.t.find(t=>core.fOf[t]===fi);if(t0===undefined)return;
    const T0=core.T[t0],mm0=T0.m,mi=matOf(mm0,T0.g);
    const multi=Array.isArray(mm0.material)&&mm0.material.length>1;
    const key=multi?mi:0;
    const arr=byMat.get(key)||[];arr.push(fi);byMat.set(key,arr)});
   byMat.forEach(arr=>{
    if(arr.length!==2)return;
    const f1=arr[0],f2=arr[1];
    if(!rebuilt.has(f1)||!rebuilt.has(f2))return;
    const t1=e.t.find(ti=>core.fOf[ti]===f1);if(t1===undefined)return;
    const mm=core.T[t1].m,rec=perMesh.get(mm);if(!rec)return;
    const mat=matOf(mm,core.T[t1].g);
    const nAvg=core.F[f1].n.clone().add(core.F[f2].n);
    const ends={};
    const PROF=window.BEVEL_PROF===undefined?0.5:+window.BEVEL_PROF;
    // Blender's profile: the cross-section is the superellipse |x|^r+|y|^r=1 between the two face
    // offsets, with r = -ln2/ln(sqrt(profile)) (bmesh_bevel.cc:8276), so 0.5 is a circle (r=2),
    // below it the curve is concave and above it bulges out; 0 would be the flat chord. Samples are
    // spaced by even chord length, the way find_even_superellipse_chords does it, so a round bevel
    // puts a vertex on the 45 degree point instead of bunching at the ends.
    const rProf=(()=>{const p2=Math.min(0.98,Math.max(0.02,PROF));
     const r=-Math.log(2)/Math.log(Math.sqrt(p2));return Math.min(40,Math.max(0.05,r))})();
    const profUV=(()=>{
     const N=64,raw=[];
     for(let i=0;i<=N;i++){const x=i/N;
      const y=rProf>=1?Math.pow(Math.max(0,1-Math.pow(x,rProf)),1/rProf)
                      :1-Math.pow(Math.max(0,1-Math.pow(1-x,rProf)),1/rProf);
      raw.push([x,y])}
     const cum=[0];
     for(let i=1;i<=N;i++)cum.push(cum[i-1]+Math.hypot(raw[i][0]-raw[i-1][0],raw[i][1]-raw[i-1][1]));
     const L=cum[N]||1,out=[];
     for(let s=0;s<=SEG;s++){
      const t=(s/SEG)*L;let i=1;while(i<N&&cum[i]<t)i++;
      const f=(t-cum[i-1])/((cum[i]-cum[i-1])||1);
      out.push([raw[i-1][0]+(raw[i][0]-raw[i-1][0])*f,raw[i-1][1]+(raw[i][1]-raw[i-1][1])*f]);
     }
     return out;
    })();
    [e.a,e.b].forEach(vi=>{
     const P1=cell(ei,f1,vi),P2=cell(ei,f2,vi);
     const C0=c0At(vi,f1,f2,new THREE.Vector3().subVectors(core.V[e.b].p,core.V[e.a].p));                          // D inside every face plane at this corner
     // place the profile in this corner's own frame: the two face offsets are the curve's ends, so
     // the width the user asked for lands exactly on both faces at every profile value
     const u1=P1.clone().sub(C0),u2=P2.clone().sub(C0);
     const a1=u1.length()||1,a2=u2.length()||1;
     u1.multiplyScalar(1/a1);u2.multiplyScalar(1/a2);
     const col=profUV.map(uv=>C0.clone().addScaledVector(u1,uv[0]*a1).addScaledVector(u2,uv[1]*a2));
     ends[vi]=col;
     const prev=stripEnd.get(ei+'|'+vi);if(!prev||prev.length<col.length)stripEnd.set(ei+'|'+vi,col);
    });
    const giA=localIdx(mm,e.a),giB=localIdx(mm,e.b);
    const A=ends[e.a].map(p=>addV(mm,p,giA)),B=ends[e.b].map(p=>addV(mm,p,giB));
    if(A.some(i=>i<0)||B.some(i=>i<0))return;
    DBG.strips++;
    for(let s=0;s<SEG;s++){
     // one quad per profile cell, wound with the edge it wraps (nAvg is the two faces' average
     // normal, which is the side the strip faces)
     poly(rec,[A[s],B[s],B[s+1],A[s+1]],mat,nAvg,1);
    }
   });
  });
  // the corner patch: walk the hole this vertex owns. Its boundary is made of the cut segment of
  // each face and the end of each strip, so the ring is the cycle those segments form - not a sort
  // by angle, which self-intersects once three beveled edges meet at one corner
  let patchN=0;
  const pk=q=>Math.round(q.x*1e4)+','+Math.round(q.y*1e4)+','+Math.round(q.z*1e4);
  touchedV.forEach(vi=>{
   const fs=fv.get(vi)||[];
   // the ring is the distinct points this vertex owns: the cells its faces kept, plus the end of
   // each strip. Dedupe by position first - the same physical point is reached through several
   // pieces - then order it round the corner.
   // The ring is the hole this vertex owns, walked rather than sorted. A sort by angle is only right
   // while every point sits on the flat chord: with a profile the points of one strip column are
   // spread along the profile and leave angular order, so the patch would step over the column's own
   // edges and leave them with a single face - the slit along the rim. Walk instead: a column, the
   // face it lands on, the next column, round the corner.
   const cols=[];
   core.E.forEach((e,ei)=>{
    if(!bev.has(ek2(e.a,e.b)))return;
    if(e.a!==vi&&e.b!==vi)return;
    const col=stripEnd.get(ei+'|'+vi);if(!col||col.length<2)return;
    cols.push(col);
   });
   // Two strips can end on the SAME column: at a face corner where both offsets meet at one point
   // the face keeps a single point, and both strips run from it to the same cut point on the edge
   // that was not beveled. There is no hole there - the two strips already share that column edge
   // for edge - and a patch would only fold back over it, which is the crease and the dent.
   if(cols.length>1){
    const c0=cols[0];
    const sameCol=c=>c.length===c0.length&&(c.every((q,i)=>q.distanceToSquared(c0[i])<1e-18)||c.every((q,i)=>q.distanceToSquared(c0[c0.length-1-i])<1e-18));
    if(cols.every(sameCol))return;
   }
   const fpts=[];
   fs.forEach(fi=>{
    const out=facePts.get(fi);if(!out)return;
    const o=out.find(z=>z.vi===vi);if(!o)return;
    fpts.push({fi,pts:o.pts.slice()});
   });
   const vp=core.V[vi].p;
   const n=new THREE.Vector3();fs.forEach(fi=>{if(core.F[fi])n.add(core.F[fi].n)});
   if(n.lengthSq()<1e-12)return;n.normalize();
   const same=(a,b)=>a.distanceToSquared(b)<1e-18;
   const faceOf=p=>{
    let best=-1,bd=1e9;
    fs.forEach(fi=>{const ff=core.F[fi];if(!ff)return;
     const nn=ff.n.clone().normalize();
     const d=Math.abs(p.clone().sub(vp).dot(nn));if(d<bd){bd=d;best=fi}});
    return bd<1e-5?best:-1;
   };
   let ring=null;
   if(cols.length>1){
    const used=new Array(cols.length).fill(false);
    const out=[];
    used[0]=true;
    cols[0].forEach(q=>out.push(q));
    let guard=0;
    while(guard++<64){
     const last=out[out.length-1];
     const anchor=last;
     const f=faceOf(last);
     if(f>=0){
      const fp=fpts.find(z=>z.fi===f);
      if(fp){
       const rest=fp.pts.filter(q=>!out.some(z=>same(z,q)));
       rest.sort((a,b)=>a.distanceToSquared(last)-b.distanceToSquared(last));
       rest.forEach(q=>out.push(q));
      }
     }
     let nxt=-1,rev=false;
     const tail=anchor;
     for(let k=0;k<cols.length;k++){
      if(used[k])continue;
      const c=cols[k];
      if(same(c[0],tail)){nxt=k;rev=false;break}
      if(same(c[c.length-1],tail)){nxt=k;rev=true;break}
     }
     if(nxt<0&&f>=0){
      // no exact end match: take the unused column whose end sits on this face
      for(let k=0;k<cols.length&&nxt<0;k++){
       if(used[k])continue;
       const c=cols[k];
       if(faceOf(c[0])===f){nxt=k;rev=false;break}
       if(faceOf(c[c.length-1])===f){nxt=k;rev=true;break}
      }
     }
     if(nxt<0)break;
     used[nxt]=true;
     const c=rev?cols[nxt].slice().reverse():cols[nxt].slice();
     // append only the points the ring does not hold yet. The column's near end is normally the
     // ring's last point - that is what the exact match above found - and skipping it is right.
     // When the walk reached this column through the face fallback instead, the near end is only ON
     // that face and the ring ends at another of the face's points: skipping it then dropped one
     // point of the corner, the patch came out with two, nothing was written for it, and the surface
     // kept a triangular hole (two of the eight corners of a beveled rim).
     for(let i=0;i<c.length;i++){if(out.some(z=>same(z,c[i])))continue;out.push(c[i])}
     if(used.every(Boolean))break;
    }
    if(used.every(Boolean)&&out.length>=3)ring=out;
    (DBG.walk=DBG.walk||[0,0])[ring?0:1]++;
   }
   if(!ring&&cols.length===1){
    // One beveled edge at this vertex (a cylinder rim): the hole is the strip's own end column
    // followed by the point the second face kept, then the first face's - a straight chain, not a
    // sort by angle. Sorting is what tore the rim above seg 1: the profile's middle point sits off
    // both face planes, so the angle order stepped over it and the fan left it with one face.
    const c=cols[0];
    const f1=faceOf(c[0]),f2=faceOf(c[c.length-1]);
    if(f1>=0&&f2>=0&&f1!==f2){
     const out=[];
     const push=q=>{if(!out.some(z=>same(z,q)))out.push(q)};
     c.forEach(push);
     const r1=fpts.find(z=>z.fi===f2),r2=fpts.find(z=>z.fi===f1);
     if(r1)r1.pts.forEach(push);
     if(r2)r2.pts.forEach(push);
     if(out.length>=3)ring=out;
    }
   }
   if(!ring){
    // fall back to the angular order when the walk cannot close
    const pts=[];
    fpts.forEach(f=>f.pts.forEach(q=>pts.push(q)));
    cols.forEach(c=>c.forEach(q=>pts.push(q)));
    const uniq=[];
    pts.forEach(q=>{if(!uniq.some(z=>q.distanceToSquared(z)<1e-18))uniq.push(q)});
    if(uniq.length<3){DBG.miss.push([vi,'n'+uniq.length]);return}
    const uu=new THREE.Vector3(Math.abs(n.x)>.9?0:1,Math.abs(n.x)>.9?1:0,0);
    uu.crossVectors(n,uu).normalize();
    const ww=new THREE.Vector3().crossVectors(n,uu);
    const ang=q=>Math.atan2(q.clone().sub(vp).dot(ww),q.clone().sub(vp).dot(uu));
    ring=[...uniq].sort((x1,y1)=>ang(x1)-ang(y1));
   }
   if(ring.length<3){DBG.miss.push([vi,'n'+ring.length]);return}
   // the patch must run against the strips it meets: a strip end at the edge's first vertex goes
   // from the first face to the second, so the patch has to go the other way or the two triangles
   // sharing that edge would both run the same way round
   let want=0;
   core.E.forEach((e,ei)=>{
    if(!bev.has(ek2(e.a,e.b)))return;
    if(e.a!==vi&&e.b!==vi)return;
    const col=stripEnd.get(ei+'|'+vi);if(!col||col.length<2)return;
    const k0=pk(col[0]),k1=pk(col[col.length-1]);
    const i0=ring.findIndex(q=>pk(q)===k0),i1=ring.findIndex(q=>pk(q)===k1);
    if(i0<0||i1<0)return;
    const fwd=((i1-i0+ring.length)%ring.length)===1;
    if(fwd===(e.a===vi))want++;else want--;
   });
   if(want<0)ring.reverse();
   if(window.BEVEL_DEBUG_SRC)(window.__rings=window.__rings||{})[vi]=ring.map(q=>[+q.x.toFixed(4),+q.y.toFixed(4),+q.z.toFixed(4)]);
   let mm=null,mt=-1;
   fs.forEach(fi=>{if(!mm&&facePts.has(fi)){mt=core.F[fi].t[0];mm=core.T[mt].m}});
   if(!mm){DBG.miss.push([vi,'nomat']);return}
   const rec=perMesh.get(mm);if(!rec){DBG.miss.push([vi,'norec']);return}
   DBG.rings.push([vi,ring.length]);
   const gi=localIdx(mm,vi);
   // Blender covers a beveled corner with ONE face over the profile boundary loop
   // (bevel_build_poly), not with a fan through a centre point: the loop is walked in the boundary's
   // CCW order round the vertex normal, and the face's normal then follows the right-hand rule and
   // points out. Our ring is that same boundary loop, so the cap is that face: orient the loop CCW as
   // seen from outside, then triangulate it from its first vertex. A centre point is not used, so the
   // cap cannot fold through itself and no triangle can end up facing the other way.
   const ids=ring.map(q=>addV(mm,q,gi));
   if(ids.some(i=>i<0))return;
   let fx=0,fy=0,fz=0;
   for(let i=0;i<ring.length;i++){
    const A2=ring[i].clone().sub(vp),B2=ring[(i+1)%ring.length].clone().sub(vp);
    fx+=A2.y*B2.z-A2.z*B2.y;fy+=A2.z*B2.x-A2.x*B2.z;fz+=A2.x*B2.y-A2.y*B2.x;
   }
   if(fx*n.x+fy*n.y+fz*n.z<0){ring.reverse();ids.reverse()}
   const mat=matOf(mm,core.T[mt].g);
   // the n-gon is not planar (its verts sit on the rounded profile), so a fan from one corner can
   // fold through itself and turn triangles over. Ear-clip it in the plane of the corner normal
   // instead, which cannot overlap, and fall back to the fan only if no ear can be found.
   const uu=new THREE.Vector3(Math.abs(n.x)>.9?0:1,Math.abs(n.x)>.9?1:0,0);
   uu.crossVectors(n,uu).normalize();
   const ww=new THREE.Vector3().crossVectors(n,uu);
   const p2=ring.map(q=>{const d=q.clone().sub(vp);return [d.dot(uu),d.dot(ww)]});
   const cr2=(o,a2,b2)=>(p2[a2][0]-p2[o][0])*(p2[b2][1]-p2[o][1])-(p2[a2][1]-p2[o][1])*(p2[b2][0]-p2[o][0]);
   const inTri=(p,a2,b2,c)=>{
    const d1=(p2[b2][0]-p2[a2][0])*(p[1]-p2[a2][1])-(p2[b2][1]-p2[a2][1])*(p[0]-p2[a2][0]);
    const d2=(p2[c][0]-p2[b2][0])*(p[1]-p2[b2][1])-(p2[c][1]-p2[b2][1])*(p[0]-p2[b2][0]);
    const d3=(p2[a2][0]-p2[c][0])*(p[1]-p2[c][1])-(p2[a2][1]-p2[c][1])*(p[0]-p2[c][0]);
    return (d1>=0&&d2>=0&&d3>=0)||(d1<=0&&d2<=0&&d3<=0)};
   let idx=ring.map((_,i)=>i),area=0;
   for(let i=0;i<p2.length;i++){const a2=p2[i],b2=p2[(i+1)%p2.length];area+=a2[0]*b2[1]-b2[0]*a2[1]}
   if(area<0)idx.reverse();
   if(window.BEVEL_MITER==='patch'&&cols.length===1){
   // PATCH miter (Blender: miter_outer = BEVEL_MITER_PATCH, adjust_miter_coords at
   // bmesh_bevel.cc:3435). Blender adds one extra bound vert at the end of the chain, so the corner is
   // covered by a patch of faces instead of the single n-gon over the profile ring. The same intent
   // here: pull one inner ring halfway to the corner point and fill the annulus with quads, then cap
   // the inner ring. The ring keeps its own order, exactly as the arc fan does - a per-triangle flip
   // by a normal test reverses that triangle's ring edge and breaks the edge pairing.
   const inner=ring.map(q=>q.clone().lerp(vp,0.5));
   const iids=inner.map(q=>addV(mm,q,gi));
   if(iids.every(i=>i>=0)){
    for(let i=0;i<ring.length;i++){
     const j=(i+1)%ring.length;
     tri(rec,ids[i],ids[j],iids[j],mat,null,1,'miter');
     tri(rec,ids[i],iids[j],iids[i],mat,null,1,'miter');
     patchN+=2;
    }
    poly(rec,iids,mat,n,1);patchN++;
    DBG.patch=(DBG.patch||0)+1;
    return;
   }
  }
  if(window.BEVEL_MITER==='arc'&&cols.length===1){
    // ARC miter (Blender: miter_outer/miter_inner = BEVEL_MITER_ARC, adjust_miter_coords in
    // bmesh_bevel.cc:3429). A bevel chain that ends at a vertex closes with one flat face cut
    // straight across the ring; the arc kind follows the curve the strips came in on instead.
    // We have no miter edge to slide, so the same intent is a fan through the corner's own profile
    // centre. The ring is already a closed cycle in boundary order and is oriented against the
    // strips, so the fan keeps that order and is NOT re-flipped by a normal test: flipping one
    // triangle reverses its ring edge and that is exactly what broke the edge pairing.
    let mf1=-1,mf2=-1,mdir=null;
    core.E.forEach((e,ei2)=>{
     if(mf1>=0)return;
     if(!bev.has(ek2(e.a,e.b)))return;
     if(e.a!==vi&&e.b!==vi)return;
     const fs2=[...new Set(e.t.map(ti=>core.fOf[ti]))].filter(f=>core.F[f]);
     if(fs2.length<2)return;
     mf1=fs2[0];mf2=fs2[1];
     mdir=new THREE.Vector3().subVectors(core.V[e.b].p,core.V[e.a].p);
    });
    if(mf1>=0&&mdir){
     const CC=c0At(vi,mf1,mf2,mdir);
     const ci=addV(mm,CC,gi);
     if(ci>=0){
      for(let i=0;i<ring.length;i++){
       const j=(i+1)%ring.length;
       tri(rec,ci,ids[i],ids[j],mat,null,1,'miter');patchN++;
      }
      DBG.miter=(DBG.miter||0)+1;
      return;
     }
    }
   }
   // ===== two-edge corner: an n-by-n patch pushed through the same profile as the strips =====
   // A corner with exactly TWO beveled edges (a box with only its four top edges beveled: every
   // corner has two) owns a hole bounded by the two strip end columns, which share both ends. The
   // n-gon cap below covers that lens with one flat ear-clipped face, so at a profile above 0 the
   // strips' curvature stops dead at the corner: measured here, البروفايل 0 is clean and 0.5 shows a
   // crease with a notch beside it, same vertex and triangle counts both ways. A ruled span between
   // the two arcs renders pixel-identically to the cap - tested - because it still cannot curve in
   // the second direction.
   // So: an n-by-n grid over the lens, boundary rows kept exactly on the two arcs (they are shared
   // with the strips), interior points projected onto the rounded surface the arcs themselves lie
   // on, the same normalise-then-map-back the three-way grid fill uses below. For two edges there is
   // no third axis to build its cube frame from, so the frame here is the least-squares sphere
   // through the corner ring, and the projection is the same radial normalisation onProfile does.
   // Only taken when the patch boundary is exactly the ring, edge for edge; otherwise rejected.
   if(cols.length===2){
    const A2c=cols[0],B2c=cols[1];
    const n2=A2c.length;
    const key2=q=>Math.round(q.x*1e4)+','+Math.round(q.y*1e4)+','+Math.round(q.z*1e4);
    const near2=(p2,q2)=>p2.distanceToSquared(q2)<1e-18;
    const nk2=(x2,y2)=>x2<y2?x2+'|'+y2:y2+'|'+x2;
    if(n2>=3&&B2c.length===n2){
     // pair the arcs level by level: the two ends of one strip edge belong together
     const dsum=arr=>A2c.reduce((s2,q2,i2)=>s2+q2.distanceToSquared(arr[i2]),0);
     const bF=B2c.slice(),bR=B2c.slice().reverse();
     const bU=dsum(bF)<=dsum(bR)?bF:bR;
     // least-squares sphere through the corner ring: 2*x.C + k = |x|^2, solved on the normal
     // equations. The arcs and the strips' own profile points lie on this surface.
     const C2=new THREE.Vector3();let rad2=0,fitOk=false;
     if(ring.length>=4){
      const rows=[],rhs=[];
      ring.forEach(q2=>{rows.push([2*q2.x,2*q2.y,2*q2.z,1]);rhs.push(q2.x*q2.x+q2.y*q2.y+q2.z*q2.z)});
      const N4=[[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]],bb=[0,0,0,0];
      for(let r2=0;r2<rows.length;r2++){
       for(let i2=0;i2<4;i2++){for(let j2=0;j2<4;j2++)N4[i2][j2]+=rows[r2][i2]*rows[r2][j2];bb[i2]+=rows[r2][i2]*rhs[r2]}
      }
      const M4=N4.map((row,i2)=>row.concat([bb[i2]]));
      let sing=false;
      for(let c2=0;c2<4;c2++){
       let pv2=c2;for(let r3=c2+1;r3<4;r3++)if(Math.abs(M4[r3][c2])>Math.abs(M4[pv2][c2]))pv2=r3;
       if(Math.abs(M4[pv2][c2])<1e-12){sing=true;break}
       const t2=M4[c2];M4[c2]=M4[pv2];M4[pv2]=t2;
       for(let r3=0;r3<4;r3++){
        if(r3===c2)continue;
        const f2=M4[r3][c2]/M4[c2][c2];
        for(let k2=c2;k2<5;k2++)M4[r3][k2]-=f2*M4[c2][k2];
       }
      }
      if(!sing){
       const sv=[0,1,2,3].map(i2=>M4[i2][4]/M4[i2][i2]);
       C2.set(sv[0],sv[1],sv[2]);
       const rr=sv[3]+C2.lengthSq();
       if(rr>1e-12){rad2=Math.sqrt(rr);fitOk=true}
      }
     }
     // the grid: u runs along the arcs, v crosses from one arc to the other. Both boundary rows stay
     // exactly where the strips put them; only interior points move onto the rounded surface.
     const G=[];
     for(let u2=0;u2<n2;u2++){
      const row=[];
      for(let v2=0;v2<n2;v2++){
       const t2=v2/(n2-1);
       const q2=A2c[u2].clone().lerp(bU[u2],t2);
       if(fitOk&&v2>0&&v2<n2-1){
        const d2=q2.clone().sub(C2),L2=d2.length();
        if(L2>1e-9)q2.copy(C2).addScaledVector(d2,rad2/L2);
       }
       row.push(q2);
      }
      G.push(row);
     }
     const cells=[];
     for(let u2=0;u2<n2-1;u2++){
      for(let v2=0;v2<n2-1;v2++){
       const q2=[G[u2][v2],G[u2+1][v2],G[u2+1][v2+1],G[u2][v2+1]];
       const u3=[];q2.forEach(p2=>{if(!u3.some(z=>near2(z,p2)))u3.push(p2)});
       if(u3.length>=3)cells.push(u3);
      }
     }
     // the boundary must be the ring, edge for edge
     const redge2=new Set();
     for(let i2=0;i2<ring.length;i2++)redge2.add(nk2(key2(ring[i2]),key2(ring[(i2+1)%ring.length])));
     const cnt2=new Map();
     cells.forEach(q2=>{for(let i2=0;i2<q2.length;i2++){const k3=nk2(key2(q2[i2]),key2(q2[(i2+1)%q2.length]));cnt2.set(k3,(cnt2.get(k3)||0)+1)}});
     let ok2=cells.length>0&&fitOk;
     const bad2=[];
     cnt2.forEach((v3,k3)=>{if(v3===1&&!redge2.has(k3)){ok2=false;bad2.push(k3)}});
     if(ok2){
      // the ring's own points already have vertices; interior points are new
      const idOf2=p2=>{const k3=ring.findIndex(z=>near2(z,p2));return k3>=0?ids[k3]:addV(mm,p2,gi)};
      const out=[];
      for(const q2 of cells){
       const iq=q2.map(idOf2);
       if(iq.some(x=>x<0)){ok2=false;bad2.push('noid');break}
       const cr2=new THREE.Vector3().subVectors(q2[1],q2[0]).cross(new THREE.Vector3().subVectors(q2[2],q2[0]));
       if(cr2.dot(n)<0)iq.reverse();
       out.push(iq);
      }
      if(ok2){
       out.forEach(iq=>{poly(rec,iq,mat,n,1);patchN++});
       window.__grid2=(window.__grid2||0)+1;
       return;
      }
     }
     (window.__g2why=window.__g2why||[]).push({p:[+vp.x.toFixed(3),+vp.y.toFixed(3),+vp.z.toFixed(3)],n2,ring:ring.length,fit:fitOk,rad:+rad2.toFixed(4),cells:cells.length,bad:bad2.slice(0,2)});
    }
    window.__grid2skip=(window.__grid2skip||0)+1;
   }
   // ===== corner patch: Blender's Grid Fill (vmesh_method ADJ) =====
   // Blender does not cover a corner with one n-gon above 1 segment. bmesh_bevel.cc:5082 adj_vmesh
   // hands a 3-way corner whose edges meet at right angles to tri_corner_adj_vmesh (4953): the
   // corner's vertex mesh is the unit-cube-corner grid pushed through make_unit_cube_map(va,vb,vc,vd),
   // its centre at M_SQRT1_3, then snapped to the profile. bevel_build_rings (5888) then makes the
   // faces: for 2 segments one quad per side round the centre; for 3 segments a corner quad and a
   // side quad per side plus a centre triangle. Same faces here, so the corner's counts and its
   // valence histogram are Blender's instead of one many-sided face.
   let patched=false;
   if(window.__vmdC){
    const nb=core.E.filter(e=>bev.has(ek2(e.a,e.b))&&(e.a===vi||e.b===vi)).length;
    const deg=core.E.filter(e=>e.a===vi||e.b===vi).length;
    window.__vmdC.push({vedges:core.E.filter(e=>bev.has(ek2(e.a,e.b))&&(e.a===vi||e.b===vi)).map(e=>{const o=(e.a===vi?e.b:e.a);const q=core.V[o].p;return [+q.x.toFixed(5),+q.y.toFixed(5),+q.z.toFixed(5)]}),fpts:fpts.map(f=>({fi:f.fi,pts:f.pts.map(q=>[+q.x.toFixed(5),+q.y.toFixed(5),+q.z.toFixed(5)])})),ringPts:ring?ring.map(q=>[+q.x.toFixed(5),+q.y.toFixed(5),+q.z.toFixed(5)]):null,colPts:cols.map(c=>c.map(q=>[+q.x.toFixed(5),+q.y.toFixed(5),+q.z.toFixed(5)])),p:[+core.V[vi].p.x.toFixed(3),+core.V[vi].p.y.toFixed(3),+core.V[vi].p.z.toFixed(3)],deg,nbev:nb,cols:cols.length,ring:ring?ring.length:null,ids:ids.length,idsOk:ids.every(i=>i>=0),seg:SEG,gridgate:(window.BEVEL_GRIDFILL!==0&&(SEG===2||SEG===3)&&cols.length===3&&ids.length===3*SEG)});
   }
   if(window.BEVEL_GRIDFILL!==0&&(SEG===2||SEG===3)&&cols.length===3&&ids.length===3*SEG){
    const cIdx=[];
    fpts.forEach(fp=>{
     if(fp.pts.length!==1)return;
     const q=fp.pts[0];
     const k=ring.findIndex(z=>z.distanceToSquared(q)<1e-16);
     if(k>=0&&cIdx.indexOf(k)<0)cIdx.push(k);
    });
    if(cIdx.length===3){
     cIdx.sort((a,b)=>a-b);
     const vd=vp.clone();
     const va=ring[cIdx[0]].clone(),vb=ring[cIdx[1]].clone(),vc=ring[cIdx[2]].clone();
     const A=va.clone().add(vb).add(vc).sub(vd).multiplyScalar(0.5);
     const U=va.clone().sub(vb).sub(vc).add(vd).multiplyScalar(0.5);
     const V=vb.clone().sub(va).sub(vc).add(vd).multiplyScalar(0.5);
     const W=vc.clone().sub(va).sub(vb).add(vd).multiplyScalar(0.5);
     const M3=new THREE.Matrix3().set(U.x,V.x,W.x,U.y,V.y,W.y,U.z,V.z,W.z);
     if(Math.abs(M3.determinant())>1e-12){
      const M3i=M3.clone().invert();
      const toW=(u,v2,w2)=>A.clone().addScaledVector(U,u).addScaledVector(V,v2).addScaledVector(W,w2);
      const toU=q=>{const r=q.clone().sub(A).applyMatrix3(M3i);return [r.x,r.y,r.z]};
      const L=ids.length;
      const ringMag=(()=>{let m=0;ring.forEach(q=>{const u=toU(q);m+=Math.sqrt(u[0]*u[0]+u[1]*u[1]+u[2]*u[2])});return m/ring.length})();
      const onProfile=p2=>{
       const u=toU(p2);const l=Math.sqrt(u[0]*u[0]+u[1]*u[1]+u[2]*u[2]);
       if(l<1e-9)return p2;
       const k=ringMag/l;return toW(u[0]*k,u[1]*k,u[2]*k);
      };
      const face=(list)=>{const u2=[];list.forEach(i=>{if(i>=0&&u2[u2.length-1]!==i)u2.push(i)});
       if(u2.length<3)return;poly(rec,u2,mat,n,1);patchN++};
      if(SEG===2){
       const C=A.clone().addScaledVector(vd.clone().sub(A),Math.sqrt(1/3));
       const ci=addV(mm,C,gi);
       if(ci>=0){
        for(let i=0;i<3;i++){
         const a2=cIdx[i];
         face([ids[a2],ids[(a2+1)%L],ci,ids[(a2-1+L)%L]]);
        }
        patched=true;
       }
      } else {
       const I=[];
       for(let i=0;i<3;i++){
        const a2=cIdx[i];
        const m1=(a2+1)%L,mp=(a2-1+L)%L;
        const u1=toU(ring[m1]),u2=toU(ring[mp]),u0=toU(ring[a2]);
        const p2=toW(u1[0]+u2[0]-u0[0],u1[1]+u2[1]-u0[1],u1[2]+u2[2]-u0[2]);
        I.push(addV(mm,onProfile(p2),gi));
       }
       if(I.every(i=>i>=0)){
        for(let i=0;i<3;i++){
         const a2=cIdx[i],a3=cIdx[(i+1)%3];
         face([ids[a2],ids[(a2+1)%L],I[i],ids[(a2-1+L)%L]]);
         face([ids[(a2+1)%L],ids[(a2+2)%L],I[(i+1)%3],I[i]]);
        }
        tri(rec,I[0],I[1],I[2],mat,n,1,'patch');patchN++;
        patched=true;
       }
      }
     }
    }
   }
   // 1 segment, or a corner the unit-cube map does not describe: the ring is already the boundary
   // loop Blender covers with bevel_build_poly, so it goes to the write-back as one polygon
   if(window.__vmdC){const L=window.__vmdC[window.__vmdC.length-1];L.patched=patched;L.fallback=!patched;}
   if(!patched){poly(rec,ids,mat,n,1);patchN++}
  });
  window.__vm={cells:vmCell.size,faces:rebuilt.size,patches:patchN,seg:SEG};
  const tops=[];
  perMesh.forEach((rec,m)=>{if(!rec.tris.length&&!(rec.polys&&rec.polys.length))return;
   if(window.BEVEL_HARDEN!==0){writeBack(rec,m,tops,true);return}
   // harden off: the old path cut its own triangles and still does
   commitMesh(m,rec.verts,rec.tris,rec.skip,false).forEach(t=>tops.push(t))});
  if(!tops.length)return false;
  core=buildCore(core.meshes);
  paintBase();
  const want=new Set();
  tops.forEach(t=>{const ti=core.T.findIndex(x=>x.m===t.m&&x.g===t.fi);if(ti>=0)want.add(core.fOf[ti])});
  selV.clear();selE.clear();selF.clear();want.forEach(f=>selF.add(f));
  setMode('f');paintSel();hud();
  weldTJunctions();
  if(obj)obj.userData.edited=true;
  return true;
 }
 // 1) every face that touches a selected edge shrinks along it. A corner the bevel reaches either
 // slides to one point (the offsets meet inside the face) or is cut across two points (the chamfer
 // ends on that face), so no face keeps its old square corner underneath the chamfer
 const cpF=new Map();   // face -> vertex -> the point where the chamfer meets that face
 const cutF=new Map();  // face -> vertex -> the points that corner turns into, in boundary order
 const shrunkF=new Set(),F0=core.F;
 const touchedV=new Set();
 core.E.forEach(e=>{if(bev.has(BK(e.a,e.b))){touchedV.add(e.a);touchedV.add(e.b)}});
 const edgeFaces=new Map();
 core.E.forEach(e=>{const st2=new Set();(e.t||[]).forEach(ti=>{const fi=core.fOf[ti];if(fi!==undefined)st2.add(fi)});edgeFaces.set(BK(e.a,e.b),st2)});
 const boundsShrunk=(vi,w)=>{const st2=edgeFaces.get(BK(vi,w));if(!st2)return false;for(const fi of st2)if(shrunkF.has(fi))return true;return false};
 const doShrink=fi=>{
  if(shrunkF.has(fi))return false;
  const F=F0[fi],loop=faceLoop(fi);if(!loop)return false;
  shrunkF.add(fi);
  const N=F.n,C=new THREE.Vector3();
  loop.forEach(vi=>C.add(core.V[vi].p));C.multiplyScalar(1/loop.length);
  const n=loop.length,mp=new Map(),mc=new Map(),info=[];
  for(let i=0;i<n;i++){
   const vi=loop[i],pv=core.V[vi].p;
   const pr=loop[(i-1+n)%n],nx2=loop[(i+1)%n];
   const b1=bev.has(BK(vi,pr)),b2=bev.has(BK(vi,nx2));
   const d1=new THREE.Vector3().subVectors(core.V[pr].p,pv),d2=new THREE.Vector3().subVectors(core.V[nx2].p,pv);
   const l1=d1.length(),l2=d2.length();
   if(l1<1e-9||l2<1e-9){mc.set(vi,[pv.clone()]);continue}
   d1.multiplyScalar(1/l1);d2.multiplyScalar(1/l2);
   if(b1||b2){
    const in1=new THREE.Vector3().crossVectors(N,d1);if(in1.dot(C.clone().sub(pv))<0)in1.negate();in1.normalize();
    const in2=new THREE.Vector3().crossVectors(N,d2);if(in2.dot(C.clone().sub(pv))<0)in2.negate();in2.normalize();
    const A1=pv.clone().addScaledVector(in1,b1?D:0),A2=pv.clone().addScaledVector(in2,b2?D:0);
    let pt=pv.clone();
    const den=new THREE.Vector3().crossVectors(d1,d2).dot(N);
    if(Math.abs(den)>1e-7){
     const w=new THREE.Vector3().subVectors(A2,A1);
     const sc=new THREE.Vector3().crossVectors(w,d2).dot(N)/den;
     pt=A1.clone().addScaledVector(d1,sc);
    }
    // two nearly straight edges (the rim of a cylinder is a 24-gon, 165 degrees between neighbours)
    // send the offset lines' crossing point far away; keep the mitre within a sane distance
    if(pt.distanceTo(pv)>2.2*D){
     const bis=in1.clone().add(in2);
     if(bis.lengthSq()>1e-12)bis.normalize();else bis.copy(in1);
     pt=pv.clone().addScaledVector(bis,D);
    }
    mp.set(vi,pt);mc.set(vi,[pt.clone()]);continue;
   }
   const tv=touchedV.has(vi),c1=tv&&boundsShrunk(vi,pr),c2=tv&&boundsShrunk(vi,nx2);
   if(window.__sh2)info.push({b1:+!!b1,b2:+!!b2,c1:+!!c1,c2:+!!c2});
   if(c1&&c2){const p1=pv.clone().addScaledVector(d1,D),p2=pv.clone().addScaledVector(d2,D);mc.set(vi,[p1,p2]);mp.set(vi,p1.clone())}
   else if(c1){const p1=pv.clone().addScaledVector(d1,D);mc.set(vi,[p1]);mp.set(vi,p1.clone())}
   else if(c2){const p2=pv.clone().addScaledVector(d2,D);mc.set(vi,[p2]);mp.set(vi,p2.clone())}
   else mc.set(vi,[pv.clone()]);
  }
  cutF.set(fi,mc);
  if(mp.size)cpF.set(fi,mp);
  if(window.__sh2&&Math.abs(N.y)>0.9)window.__sh2.push({ny:+N.y.toFixed(2),rows:loop.map((vi,i)=>({
   br:info[i]||null,r:(mc.get(vi)||[]).map(q=>+Math.hypot(q.x,q.z).toFixed(3))}))});
  const t0=core.T[F.t[0]],mm=t0.m,rec=perMesh.get(mm);
  if(!rec)return true;
  const mat=matOf(mm,t0.g);
  const ids=[];
  const cen=addV(mm,C,localIdx(mm,loop[0]));
  for(let i=0;i<n;i++){
   const vi=loop[i],pts=mc.get(vi)||[core.V[vi].p.clone()];
   for(const q of pts){const id=addV(mm,q,localIdx(mm,vi));if(id<0)return true;ids.push(id)}
  }
  if(cen<0||ids.length<3)return true;
  for(let i=0;i<ids.length;i++)tri(rec,cen,ids[i],ids[(i+1)%ids.length],mat,N,0,'shrink');
  F.t.forEach(ti=>{const r2=perMesh.get(core.T[ti].m);if(r2)r2.skip.add(core.T[ti].g)});
  return true;
 };
 for(let fi=0;fi<F0.length;fi++){
  const loop=faceLoop(fi);if(!loop)continue;
  let any=false;
  for(let i=0;i<loop.length;i++)if(bev.has(BK(loop[i],loop[(i+1)%loop.length]))){any=true;break}
  if(any)doShrink(fi);
 }
 // a face the bevel did not enter still loses the corner it used to own, or that old square corner
 // stays under the chamfer as a doubled surface - the pale sliver on his corner
 for(let round=0;round<6;round++){
  let grew=0;
  for(let fi=0;fi<F0.length;fi++){
   if(shrunkF.has(fi))continue;
   const loop=faceLoop(fi);if(!loop)continue;
   const n2=loop.length;let any=false;
   for(let i=0;i<n2;i++){const vi=loop[i];if(!touchedV.has(vi))continue;
    if(boundsShrunk(vi,loop[(i-1+n2)%n2])||boundsShrunk(vi,loop[(i+1)%n2])){any=true;break}}
   if(any&&doShrink(fi))grew++;
  }
  if(!grew)break;
 }
 // 2) one chamfer quad per selected edge, between its two faces
 core.E.forEach(e=>{
  if(!bev.has(BK(e.a,e.b)))return;
  const fs=[...new Set(e.t.map(ti=>core.fOf[ti]))];
  // a room wall is stored twice (inside and outside copy): chamfer each side on its own,
  // pairing the faces that carry the same material
  const byMat=new Map();
  fs.forEach(fi=>{const t0=e.t.find(t=>core.fOf[t]===fi);if(t0===undefined)return;
   const T0=core.T[t0],mm0=T0.m,mi=matOf(mm0,T0.g);
   const multi=Array.isArray(mm0.material)&&mm0.material.length>1;
   const key=multi?mi:0;
   const arr=byMat.get(key)||[];arr.push(fi);byMat.set(key,arr)});
  byMat.forEach(arr=>{
  if(arr.length!==2)return;
  const m1=cpF.get(arr[0]),m2=cpF.get(arr[1]);
  if(!m1||!m2)return;
  const A1=m1.get(e.a),B1=m1.get(e.b),A2=m2.get(e.a),B2=m2.get(e.b);
  if(!A1||!B1||!A2||!B2)return;
  const t1=e.t.find(ti=>core.fOf[ti]===arr[0]);
  const mm=core.T[t1].m,rec=perMesh.get(mm);if(!rec)return;
  const mat=matOf(mm,core.T[t1].g);
  const nAvg=core.F[arr[0]].n.clone().add(core.F[arr[1]].n);
  const iA1=addV(mm,A1,localIdx(mm,e.a)),iB1=addV(mm,B1,localIdx(mm,e.b)),iA2=addV(mm,A2,localIdx(mm,e.a)),iB2=addV(mm,B2,localIdx(mm,e.b));
  if([iA1,iB1,iA2,iB2].some(i=>i<0))return;
  // the strip is one four-cornered band, not two triangles. A triangle pair against the quad walls
  // makes the cage a triangle there, and Catmull-Clark pulls a shallow wave along that band; as a
  // polygon it keeps the strip a quad, so the cage stays quads all the way round the bevel.
  poly(rec,[iA1,iB1,iB2,iA2],mat,nAvg,1);
  });
 });
 // 3) where three chamfers meet at one corner, a small patch closes it; where a face was cut across
 // two points the chamfer already closes the corner, so no patch is added there
 touchedV.forEach(vi=>{
  const vp=core.V[vi].p,tris=core.vf[vi]||[],pts=[];let two=false,kept=false;
  tris.forEach(ti=>{
   const fi=core.fOf[ti],mc=cutF.get(fi);
   if(!mc||!mc.has(vi)){kept=true;return}
   const arr=mc.get(vi);
   if(arr.length>1)two=true;
   arr.forEach(q=>pts.push(q));
  });
  // this patch used to be skipped whenever a face had been cut into two points, on the assumption
  // that the chamfer had already closed that corner. On a cylinder rim it had not, and the gap
  // showed as a four point hole at the end of the bevel chain, so the patch is always built now
  if(kept)pts.push(vp.clone());
  const uniq=[];pts.forEach(q=>{if(!uniq.some(z=>z.distanceToSquared(q)<1e-12))uniq.push(q)});
  if(uniq.length<3)return;
  const n=new THREE.Vector3();tris.forEach(ti=>n.add(core.T[ti].n));
  if(n.lengthSq()<1e-12)return;n.normalize();
  const u=new THREE.Vector3(Math.abs(n.x)>.9?0:1,Math.abs(n.x)>.9?1:0,0);
  u.crossVectors(n,u).normalize();
  const w2=new THREE.Vector3().crossVectors(n,u);
  const ang=q=>Math.atan2(q.clone().sub(vp).dot(w2),q.clone().sub(vp).dot(u));
  uniq.sort((a2,b2)=>ang(a2)-ang(b2));
  let area=0;for(let i=0;i<uniq.length;i++){const a2=uniq[i].clone().sub(vp),b2=uniq[(i+1)%uniq.length].clone().sub(vp);area+=new THREE.Vector3().crossVectors(a2,b2).dot(n)}
  if(area<0)uniq.reverse();
  let mm=null,mt=-1;tris.forEach(ti=>{if(!mm&&cpF.has(core.fOf[ti])){mm=core.T[ti].m;mt=ti}});
  if(!mm)return;
  const rec=perMesh.get(mm);if(!rec)return;
  const gi=localIdx(mm,vi);
  const cen=new THREE.Vector3();uniq.forEach(q=>cen.add(q));cen.multiplyScalar(1/uniq.length);
  const ci=addV(mm,cen,gi),ring=uniq.map(q=>addV(mm,q,gi));
  if(ci<0||ring.some(i=>i<0))return;
  const mat=matOf(mm,core.T[mt].g);
  for(let i=0;i<ring.length;i++)tri(rec,ci,ring[i],ring[(i+1)%ring.length],mat,n,1,'cap');
 });
 const tops=[];
 perMesh.forEach((rec,m)=>{if(!rec.tris.length)return;commitMesh(m,rec.verts,rec.tris,rec.skip,window.BEVEL_HARDEN!==0,rec.skipKeys||null).forEach(t=>tops.push(t))});
 if(!tops.length)return false;
 core=buildCore(core.meshes);
 paintBase();
 const want=new Set();
 tops.forEach(t=>{const ti=core.T.findIndex(x=>x.m===t.m&&x.g===t.fi);if(ti>=0)want.add(core.fOf[ti])});
 selV.clear();selE.clear();selF.clear();want.forEach(f=>selF.add(f));
 setMode('f');paintSel();hud();
 weldTJunctions();
 if(obj)obj.userData.edited=true;
 return true;
}


// ---- تقسيم (subdivide): split the selected edges at even fractions and rebuild every face that
//      touches one. Blender's bmo_subdivide_edges takes cuts (new points per edge), use_single_edge
//      and the quad corner types (bmesh_opdefines.cc:1691-1760); a triangle mesh has no quad corner
//      cases, so this keeps the contract that matters: cuts points per edge, a lattice inside a face
//      whose three edges are all cut, and a fan - never a T-junction - where only one or two are.
function subdivideSel(){
 if(!core)return false;
 const ekU=(a,b)=>a<b?a+'_'+b:b+'_'+a;
 // a triangle in this rebuild: negative indices point into rec.verts, the order is already the
 // face's own, so there is nothing to flip
 const tri=(rec,x,y,z,mat,nRef,top)=>{rec.tris.push({a:-1-x,b:-1-y,c:-1-z,mat,top:top?1:0})};
 const CUTS=Math.max(1,Math.min(6,(window.SUBD_CUTS|0)||1));
 const cutKeys=new Set();
 const newSeams=[];   // the lines this cut makes, kept on the object so they survive a rebuild
 if(selE.size){selE.forEach(ei=>{const e=core.E[ei];if(e)cutKeys.add(ekU(e.a,e.b))})}
 else if(selF.size){
  // every edge of every selected face, which is what Blender's Subdivide takes from a face selection
  // (`subdivide_edges` is handed the edges of the selected faces, interior ones included). Cutting only
  // the selection's border was wrong in two visible ways: a face on a plane has no border to share -
  // every one of its edges is a mesh boundary edge with a single face beside it - so a face selection on
  // a plane or a wall panel did nothing at all; and selecting every face gave an empty cut set.
  core.E.forEach(e=>{
   // the faces beside the edge come from the layer; without it the edge's triangles are counted per
   // face, which answers the same question
   let fs=facesOfEdge(e);
   // after a rebuild the layer can answer nothing for an edge of the mesh it just made; the edge's own
   // triangles still know which faces sit beside it, so a second and third cut are not refused
   if(!fs.length&&e.t&&e.t.length){ fs=[]; e.t.forEach(ti=>{const f=core.fOf[ti]; if(f!=null&&f>=0&&fs.indexOf(f)<0)fs.push(f)}) }
   if(!fs.length)return;
   let inSel=0;fs.forEach(fi=>{if(selF.has(fi))inSel++});
   if(!inSel)return;
   cutKeys.add(ekU(e.a,e.b))})}
 if(!cutKeys.size){if(window.alert)alert('اختار ضلع أو وش الأول وبعدها تقسيم');return false}
 core.meshes.forEach(m=>m.updateWorldMatrix(true,false));
 const perMesh=new Map();
 core.meshes.forEach(m=>perMesh.set(m,{verts:[],tris:[],vmap:new Map(),inv:new THREE.Matrix4().copy(m.matrixWorld).invert(),skip:new Set()}));
 const key3=q=>Math.round(q.x*1e4)+','+Math.round(q.y*1e4)+','+Math.round(q.z*1e4);
 const addW=(m,q,uv)=>{
  const rec=perMesh.get(m);if(!rec||!q)return -1;
  const k=key3(q);let ni=rec.vmap.get(k);
  if(ni!==undefined)return ni;
  const lp=q.clone().applyMatrix4(rec.inv);
  ni=rec.verts.length;rec.verts.push({p:[lp.x,lp.y,lp.z],uv:uv||[0,0],n:[0,1,0]});rec.vmap.set(k,ni);return ni;
 };
 const uvOf=(m,vi)=>{const gi=localIdx(m,vi);const uv=m.geometry.attributes.uv;
  return (gi>=0&&uv)?[uv.getX(gi),uv.getY(gi)]:[0,0]};
 const lerp2=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
 /* m26: what the selection becomes after a rebuild. The old rule was "select every face that was
    written", and a subdivide rewrites the whole body, so one selected face came back as sixteen and
    the overlay drew a band round the lot. The children of the selected faces are the faces whose
    centre lies inside one of the selected faces' own outlines. */
 const selOutlines=[];
 try{selF.forEach(fi=>{const l=core.loopOf(fi);if(!l||l.length<3)return;selOutlines.push(l.map(vi=>core.V[vi].p.clone()))})}catch(e){}
 const inPoly=(q,P)=>{
  let nx=0,ny=0,nz=0;
  for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];
   nx+=(a.y-b.y)*(a.z+b.z);ny+=(a.z-b.z)*(a.x+b.x);nz+=(a.x-b.x)*(a.y+b.y)}
  const ax=Math.abs(nx),ay=Math.abs(ny),az=Math.abs(nz);
  const k=ax>=ay&&ax>=az?0:(ay>=az?1:2);
  const g=v=>k===0?[v.y,v.z]:(k===1?[v.z,v.x]:[v.x,v.y]);
  const p2=g(q);let inside=false;
  for(let i=0,j=P.length-1;i<P.length;j=i++){
   const a=g(P[i]),b=g(P[j]);
   if(((a[1]>p2[1])!==(b[1]>p2[1]))&&(p2[0]<(b[0]-a[0])*(p2[1]-a[1])/((b[1]-a[1])||1e-12)+a[0]))inside=!inside;
  }
  return inside;
 };
 const cutPts=new Map();
 cutKeys.forEach(k=>{const pr=k.split('_').map(Number);const a=pr[0],b=pr[1];
  const A=core.V[a]&&core.V[a].p,B=core.V[b]&&core.V[b].p;if(!A||!B)return;
  const arr=[];for(let i=1;i<=CUTS;i++)arr.push(A.clone().lerp(B,i/(CUTS+1)));
  cutPts.set(k,arr)});
 const ptsAlong=(a,b)=>{const k=a<b?a+'_'+b:b+'_'+a;const arr=cutPts.get(k);
  if(!arr)return null;return a<b?arr:arr.slice().reverse()};
 // a whole face as one polygon, wound the way the face points; the write-back cuts it.
 // meta carries what the polygon keeps besides its outline: src (the triangles it stands in for),
 // holes (any other boundary of that bag) and cellRings (the cage cells it covers).
 const poly=(rec,ids,mat,nRef,top,meta)=>{
  const uniq=[];ids.forEach(i=>{if(uniq[uniq.length-1]!==i)uniq.push(i)});
  if(uniq.length>2&&uniq[0]===uniq[uniq.length-1])uniq.pop();
  if(uniq.length<3)return;
  const P=uniq.map(i=>new THREE.Vector3().fromArray(rec.verts[i].p));
  let nx=0,ny=0,nz=0;
  for(let i=0;i<P.length;i++){const a2=P[i],b2=P[(i+1)%P.length];
   nx+=(a2.y-b2.y)*(a2.z+b2.z);ny+=(a2.z-b2.z)*(a2.x+b2.x);nz+=(a2.x-b2.x)*(a2.y+b2.y)}
  const nrm=new THREE.Vector3(nx,ny,nz);
  const flip=nRef&&nrm.dot(nRef)<0;
  const out=flip?uniq.slice().reverse():uniq;
  const pl={v:out.map(i=>-1-i),mat,top:top?1:0};
  if(meta){if(meta.src)pl.src=meta.src.slice();
   if(meta.holes&&meta.holes.length)pl.holes=meta.holes.map(h=>h.map(i=>-1-i));
   if(meta.cellRings&&meta.cellRings.length)pl.cellRings=meta.cellRings}
  (rec.polys=rec.polys||[]).push(pl);
 };
 // ===== the cage cell a triangle belongs to (SUBD_CELLS) =====
 // The cage the mesh already carries (m.userData.edCage.rings, the same rings commitMesh's ringFor looks
 // a triangle up in) is the cell a kept triangle stands for. This returns that cell as a ring of points in
 // the mesh's own space, with this op's cut points inserted wherever one lands on a ring edge, so a point
 // the cut made stays a corner of the cells on both sides instead of a point where two merged faces meet.
 const cellOf=(m,rec,vs)=>{
  const prev=(m.userData&&m.userData.edCage&&m.userData.edCage.rings)||null;
  if(!prev||!prev.length)return null;
  const k3=q=>Math.round(q[0]*1e4)+','+Math.round(q[1]*1e4)+','+Math.round(q[2]*1e4);
  const mine=[];
  for(let k=0;k<vs.length;k++){const V=core.V[vs[k]];if(!V)return null;
   const P=V.p.clone().applyMatrix4(rec.inv);mine.push([P.x,P.y,P.z])}
  const mk=mine.map(k3);
  let best=null;
  for(let ri=0;ri<prev.length;ri++){
   const r=prev[ri];if(!r||!r.v||r.v.length<3)continue;
   const ks=new Set(r.v.map(k3));
   if(!mk.every(q=>ks.has(q)))continue;
   if(best&&r.v.length>=best.length)continue;
   best=r.v;
  }
  if(!best)return null;
  const cuts=[];
  cutPts.forEach(arr=>arr.forEach(q=>{const P=q.clone().applyMatrix4(rec.inv);cuts.push([P.x,P.y,P.z])}));
  const out=[];
  for(let i=0;i<best.length;i++){
   const a2=best[i],b2=best[(i+1)%best.length];
   out.push([a2[0],a2[1],a2[2]]);
   const dx=b2[0]-a2[0],dy=b2[1]-a2[1],dz=b2[2]-a2[2];
   const L2=dx*dx+dy*dy+dz*dz;if(L2<1e-16)continue;
   const inner=[];
   cuts.forEach(q=>{
    const t=((q[0]-a2[0])*dx+(q[1]-a2[1])*dy+(q[2]-a2[2])*dz)/L2;
    if(t<=1e-6||t>=1-1e-6)return;
    const ex=a2[0]+dx*t-q[0],ey=a2[1]+dy*t-q[1],ez=a2[2]+dz*t-q[2];
    if(ex*ex+ey*ey+ez*ez>1e-10)return;
    inner.push({t,q});
   });
   inner.sort((p,q)=>p.t-q.t).forEach(o=>out.push(o.q));
  }
  return {ring:out};
 };
 // ===== a quad with one cut edge (Blender: quad_1edge, bmo_subdivide.cc:489) =====
 // Blender does not fan this face, and it does NOT put points on the edge opposite the cut one: it
 // connects the cut points to the two corners across from the cut edge. The corner is the far one (d)
 // until the middle point and the near one (c) after it, and an odd count connects the middle point to
 // both - that is quad_1edge_split, read line for line. Nothing outside the face changes, so no other
 // face has to take a new vertex.
 const oneEdgeFaces=new Map();
 // m28: these chord patterns are Blender's answer to cutting an EDGE (quad_1edge and friends). With a
 // FACE selected they turned every neighbour of the cut face into a fan of triangles, which is the
 // diagonals he reported. A face selection leaves the neighbours whole (see the keepFaces note below).
 if(window.SUBD_GRID!==0&&selE.size&&!selF.size){
  core.F.forEach((f,fi)=>{
   const loop=core.loopOf(fi);if(!loop||loop.length!==4)return;
   const ci=[];for(let i=0;i<4;i++){if(cutKeys.has(ekU(loop[i],loop[(i+1)%4])))ci.push(i)}
   if(ci.length===1)oneEdgeFaces.set(fi,{loop,i0:ci[0],kind:1});
   // two cut edges that meet at a corner is Blender's quad_2edge_path (bmo_subdivide.cc:531). Two
   // opposite edges have no pattern in the source, so those keep the fan.
   else if(ci.length===2&&(ci[0]+1)%4===ci[1])oneEdgeFaces.set(fi,{loop,i0:ci[0],kind:2});
   // three of the four edges is quad_3edge (bmo_subdivide.cc:662)
   else if(ci.length===3&&(ci[1]+1)%4===ci[2])oneEdgeFaces.set(fi,{loop,i0:ci[0],kind:3});
  });
 }
 // two opposite cut edges in one face. Blender's four-sided two-edge patterns all carry
 // seledges {1,1,0,0} - the adjacent corner case - so opposite edges match nothing and fall to the
 // generic `!pat && totesel == 2` branch, which connects the two split edges across the face with
 // numcuts links. Without this the face kept its shape and only gained points on its border.
 const oppFaces=new Map();
 if(window.SUBD_GRID!==0&&selE.size&&!selF.size){
  core.F.forEach((f,fi)=>{
   const loop=core.loopOf(fi);if(!loop||loop.length<4)return;
   const ci=[];const n=loop.length;
   for(let i=0;i<n;i++){if(cutKeys.has(ekU(loop[i],loop[(i+1)%n])))ci.push(i)}
   if(ci.length!==2)return;
   if((ci[0]+1)%n===ci[1]||(ci[1]+1)%n===ci[0])return;
   oppFaces.set(fi,{loop,i0:ci[0],i1:ci[1]});
  });
 }
 // ===== grid fill (Blender: bmo_subdivide_edges, use_grid_fill) =====
 // A quad whose four edges are all cut is filled with a lattice of quads instead of a fan: the cut
 // points on its border are the same points the face beside it uses, and the inside is the bilinear
 // grid between them. Every other face keeps the fan the triangle path builds.
 const gridFaces=new Set(),keepFaces=new Set(),triFaces=new Set();
 if(window.SUBD_GRID!==0){
  core.F.forEach((f,fi)=>{
   const loop=core.loopOf(fi);if(!loop||loop.length<3)return;
   let cutN=0;
   for(let i=0;i<loop.length;i++){const a2=loop[i],b2=loop[(i+1)%loop.length];if(cutKeys.has(ekU(a2,b2)))cutN++}
   if(cutN<loop.length){
    // m28: a face the cut only passes through - the neighbour of a cut face, or a face that shares a
    // cut edge - is one face that gains the new points on its border. It is not split. That is what
    // Blender does for a face selection, and it is the difference between a body of squares and a body
    // covered in diagonals: the fan this used to write put a chord across every neighbour, and the
    // wireframe drew every chord.
    if(cutN>0&&selF.size&&!selE.size)keepFaces.add(fi);
    return;
   }
   // Blender's grid fill only has a pattern for a quad (quad_4edge) and a triangle (tri_3edge,
   // bmo_subdivide.cc:963). A face with more sides than four has none, so it stays ONE face and simply
   // gains the cut points on its boundary - it is not fanned and it does not get a lattice. A cylinder
   // cap is the case that shows up in the app.
   if(loop.length===4)gridFaces.add(fi);
   else if(loop.length===3)triFaces.add(fi);
   else keepFaces.add(fi);
  });
 }
 let did=false,cutFaces=0;
 window.__sd={cutKeys:cutKeys.size,cutPts:cutPts.size,copy:0,lattice:0,fan:0,skip:0};
 core.T.forEach((t,ti)=>{
  const rec=perMesh.get(t.m);if(!rec)return;
  if((gridFaces.size||keepFaces.size||triFaces.size||oneEdgeFaces.size||oppFaces.size)&&(gridFaces.has(core.fOf[ti])||keepFaces.has(core.fOf[ti])||triFaces.has(core.fOf[ti])||oneEdgeFaces.has(core.fOf[ti])||oppFaces.has(core.fOf[ti]))){rec.skip.add(t.g);return}
  // commitMesh keeps every triangle already in the mesh and appends the new ones, so an op that
  // re-creates all of them must skip the originals. Without this the old 12 cube triangles stayed
  // under the 36 new ones: 48 triangles, and the old face diagonals showed 4 users each.
  rec.skip.add(t.g);
  const V=[t.v[0],t.v[1],t.v[2]];
  const mat=matOf(t.m,t.g);
  const poly=[];const splits=[];
  for(let k=0;k<3;k++){
   poly.push({vi:V[k]});
   const a=V[k],b=V[(k+1)%3];
   const arr=ptsAlong(a,b);
   if(arr&&arr.length){splits.push(k);arr.forEach(q=>poly.push({p:q}))}
  }
  if(!splits.length){
   const ids=[0,1,2].map(k=>addW(t.m,core.V[V[k]].p,uvOf(t.m,V[k])));
   if(ids.some(i=>i<0))return;
   // The cage ring of the cell this triangle belongs to, read from the cage the mesh already carries
   // (m.userData.edCage, the same rings commitMesh's ringFor looks a triangle up in) instead of
   // handing over the placeholder 'face'. writeBack builds a THREE-point ring for any triangle
   // written without one, so every cell a partial subdivide did not touch lost its four-point ring
   // and the rim band scattered - the ribs. The ring is metadata for the subdivision: no point moves
   // and no new point is created, every corner of it is already on the mesh.
   // The merged coplanar patch is not the cell here. loopsOf gives the patch's OUTER boundary - six
   // points round a 2x3 block of quads, eight round a 3x3 - and a ring that size standing in for one
   // quad ripples the surface worse than the placeholder did (measured: 26 normal tilts against 13).
   let ringPts=null,ringId=null;
   try{
    const prev=(t.m.userData&&t.m.userData.edCage&&t.m.userData.edCage.rings)||null;
    if(prev&&prev.length){
     const k3=q=>Math.round(q[0]*1e4)+','+Math.round(q[1]*1e4)+','+Math.round(q[2]*1e4);
     const mine=ids.map(i=>rec.verts[i].p);
     for(let ri=0;ri<prev.length;ri++){
      const r=prev[ri];if(!r||!r.v||r.v.length<3||r.v.length>8)continue;
      if(ringPts&&r.v.length>=ringPts.length)continue;
      const ks=new Set(r.v.map(k3));
      if(mine.every(q=>ks.has(k3(q)))){ringPts=r.v.map(q=>q.slice());ringId='c'+ri}
     }
    }
   }catch(e){}
   if(ringPts)tri(rec,ids[0],ids[1],ids[2],mat,null,t.top?1:0);
   else tri(rec,ids[0],ids[1],ids[2],mat,null,t.top?1:0);
   did=true;window.__sd.copy++;return;
  }
  cutFaces++;
  window.__sd.sp=window.__sd.sp||[];window.__sd.sp.push(splits.length);
  if(!window.__sd.dbg){window.__sd.dbg={V:V.slice(),keys:[0,1,2].map(k=>{const a=V[k],b=V[(k+1)%3];return (a<b?a+'_'+b:b+'_'+a)}),found:[0,1,2].map(k=>{const a=V[k],b=V[(k+1)%3];const ar=ptsAlong(a,b);return ar?ar.length:null}),pts:poly.filter(e=>e.p).map(e=>[+e.p.x.toFixed(3),+e.p.y.toFixed(3),+e.p.z.toFixed(3)])}}
  if(splits.length===3){
   const A=core.V[V[0]].p,B=core.V[V[1]].p,C=core.V[V[2]].p;
   const L=CUTS+1;
   const ab=ptsAlong(V[0],V[1])||[],bc=ptsAlong(V[1],V[2])||[],ca=ptsAlong(V[2],V[0])||[];
   const u0=uvOf(t.m,V[0]),u1=uvOf(t.m,V[1]),u2=uvOf(t.m,V[2]);
   const id=[];
   for(let i=0;i<=L;i++){id.push([]);for(let j=0;j<=L-i;j++){
    let q=-1;
    if(i===0&&j===0)q=addW(t.m,A,u0);
    else if(j===0)q=addW(t.m,ab[i-1],lerp2(u0,u1,i/L));
    else if(i===0)q=addW(t.m,ca[L-j-1],lerp2(u0,u2,j/L));
    else if(i+j===L)q=addW(t.m,bc[i-1],lerp2(u1,u2,i/L));
    else{
     const w0=1-i/L-j/L;
     const P=A.clone().addScaledVector(B.clone().sub(A),i/L).addScaledVector(C.clone().sub(A),j/L);
     q=addW(t.m,P,[u0[0]*w0+u1[0]*(i/L)+u2[0]*(j/L),u0[1]*w0+u1[1]*(i/L)+u2[1]*(j/L)]);
    }
    id[i][j]=q;
   }}
   for(let i=0;i<L;i++)for(let j=0;j<L-i;j++){
    const r0=id[i],r1=id[i+1];
    if(!r0||!r1)return;
    if(r0[j]<0||r1[j]<0||r0[j+1]<0)return;
    tri(rec,r0[j],r1[j],r0[j+1],mat,null,1);
    if(i+j+2<=L&&r1[j+1]>=0)tri(rec,r1[j],r1[j+1],r0[j+1],mat,null,1);
   }
   did=true;window.__sd.lattice++;return;
  }
  // one or two cut edges: fan the polygon from the corner between the uncut (or the cut) edges
  let apex;
  if(splits.length===1)apex=V[(splits[0]+2)%3];
  else apex=(splits[0]+1)%3===splits[1]?V[(splits[0]+1)%3]:V[(splits[1]+1)%3];
  // The polygon is a triangle with extra points along one or two of its edges: convex, but with
  // collinear triples. A fan from a corner therefore makes zero-area triangles - the corner lies on
  // the same line as the point and the corner beside it - and commitMesh drops those, which orphans
  // the new points: that is exactly why the cube came back at 8 verts / 24 tris. Ear-clip instead;
  // it skips the collinear triples and keeps every point.
  const rot=poly;
  const rid=rot.map(e=>e.vi!==undefined?addW(t.m,core.V[e.vi].p,uvOf(t.m,e.vi)):addW(t.m,e.p,null));
  if(rid.some(i=>i<0))return;
  const pts3=rot.map(e=>e.vi!==undefined?core.V[e.vi].p:e.p);
  // the polygon's own first points can be collinear (a corner and two points along one edge), so take
  // the plane from the triangle's three corners, which are never collinear
  const c0=core.V[V[0]].p,c1=core.V[V[1]].p,c2=core.V[V[2]].p;
  const nn=new THREE.Vector3().subVectors(c1,c0).cross(new THREE.Vector3().subVectors(c2,c0));
  if(nn.lengthSq()<1e-16)return;
  nn.normalize();
  const uu=new THREE.Vector3(Math.abs(nn.x)>.9?0:1,Math.abs(nn.x)>.9?1:0,0);
  uu.crossVectors(nn,uu).normalize();
  const ww=new THREE.Vector3().crossVectors(nn,uu);
  const p2=pts3.map(q=>{const d=q.clone().sub(pts3[0]);return [d.dot(uu),d.dot(ww)]});
  const crT=(a,b,c)=>(p2[b][0]-p2[a][0])*(p2[c][1]-p2[a][1])-(p2[b][1]-p2[a][1])*(p2[c][0]-p2[a][0]);
  const inT=(p,a,b,c)=>{
   const d1=(p2[b][0]-p2[a][0])*(p[1]-p2[a][1])-(p2[b][1]-p2[a][1])*(p[0]-p2[a][0]);
   const d2=(p2[c][0]-p2[b][0])*(p[1]-p2[b][1])-(p2[c][1]-p2[b][1])*(p[0]-p2[b][0]);
   const d3=(p2[a][0]-p2[c][0])*(p[1]-p2[c][1])-(p2[a][1]-p2[c][1])*(p[0]-p2[c][0]);
   return (d1>=0&&d2>=0&&d3>=0)||(d1<=0&&d2<=0&&d3<=0)};
  let ix=rid.map((_,i)=>i),ar=0;
  for(let i=0;i<p2.length;i++){const a2=p2[i],b2=p2[(i+1)%p2.length];ar+=a2[0]*b2[1]-b2[0]*a2[1]}
  if(ar<0)ix.reverse();
  let g2=0;
  while(ix.length>3&&g2++<400){
   let cut=false;
   for(let i=0;i<ix.length;i++){
    const a2=ix[(i+ix.length-1)%ix.length],b2=ix[i],c2=ix[(i+1)%ix.length];
    if(crT(a2,b2,c2)<=0)continue;
    let ok=true;
    for(const jx of ix){if(jx===a2||jx===b2||jx===c2)continue;if(inT(p2[jx],a2,b2,c2)){ok=false;break}}
    if(!ok)continue;
    tri(rec,rid[a2],rid[b2],rid[c2],mat,null,1);
    ix.splice(i,1);cut=true;break;
   }
   if(!cut)break;
  }
  if(ix.length===3)tri(rec,rid[ix[0]],rid[ix[1]],rid[ix[2]],mat,null,1);
  else if(ix.length>3){
   const cp=new THREE.Vector3();
   ix.forEach(i=>cp.add(pts3[i]));cp.multiplyScalar(1/ix.length);
   const ci=addW(t.m,cp,null);
   if(ci>=0)for(let i=0;i<ix.length;i++){const j=(i+1)%ix.length;tri(rec,ci,rid[ix[i]],rid[ix[j]],mat,null,1)}
  }
  did=true;window.__sd.fan++;
 });
 // ===== the face with one cut edge, split the way quad_1edge_split does =====
 if(oneEdgeFaces.size){
  oneEdgeFaces.forEach((L,fi)=>{
   const F2=core.F[fi];if(!F2||!F2.t.length)return;
   const t0=core.T[F2.t[0]],m=t0.m,rec=perMesh.get(m);if(!rec)return;
   const mat=matOf(m,t0.g),N=F2.n;
   const lp=L.loop,i0=L.i0;
   const a2=lp[i0],b2=lp[(i0+1)%4],c2=lp[(i0+2)%4],d2=lp[(i0+3)%4];
   const cutArr=ptsAlong(a2,b2);if(!cutArr)return;
   const uA=uvOf(m,a2),uB=uvOf(m,b2);
   // the face's boundary in loop order from a2, with the cut points on its one cut edge
   const ids=[addW(m,core.V[a2].p,uA)];
   for(let i=1;i<=CUTS;i++)ids.push(addW(m,cutArr[i-1],lerp2(uA,uB,i/(CUTS+1))));
   ids.push(addW(m,core.V[b2].p,uB));
   if(L.kind===2||L.kind===3){
    // the second cut edge carries its own points, so the boundary runs on through them
    const cut2=ptsAlong(b2,c2);if(!cut2)return;
    const uC=uvOf(m,c2);
    for(let i=1;i<=CUTS;i++)ids.push(addW(m,cut2[i-1],lerp2(uB,uC,i/(CUTS+1))));
    ids.push(addW(m,core.V[c2].p,uC));
    if(L.kind===3){
     const cut3=ptsAlong(c2,d2);if(!cut3)return;
     const uD=uvOf(m,d2);
     for(let i=1;i<=CUTS;i++)ids.push(addW(m,cut3[i-1],lerp2(uC,uD,i/(CUTS+1))));
     ids.push(addW(m,core.V[d2].p,uD));
    }else ids.push(addW(m,core.V[d2].p,uvOf(m,d2)));
   }else{
    ids.push(addW(m,core.V[c2].p,uvOf(m,c2)));
    ids.push(addW(m,core.V[d2].p,uvOf(m,d2)));
   }
   if(ids.some(i=>i<0))return;
   // Blender's verts[] starts at the cut point after the edge's first corner, and the corner before it
   // closes the array, so verts[n+2] is d and verts[n+1] is c; here ids[0] is that first corner, so the
   // same entries are ids[n+3] and ids[n+2].
   const n=CUTS,chords=[];
   if(L.kind===3){
    // quad_3edge_split, read line for line: the loop points at the bottom edge join the right edge,
    // then the top edge joins the right edge, and finally the bottom edge joins the top edge. The
    // corners of the face are not touched, so the three uncut regions keep their corner.
    const V=k=>ids[k+1];
    let add3=0;
    for(let i=0;i<n;i++){
     if(i===Math.floor(n/2)){
      if(n%2!==0)chords.push([V(n-i-1+add3),V(i+n+1)]);
      add3=n*2+2;
     }
     chords.push([V(n-i-1+add3),V(i+n+1)]);
    }
    for(let i=0;i<=Math.floor(n/2);i++)chords.push([V(i),V((n-i)+n*2+1)]);
   }else if(L.kind===2){
    // quad_2edge_split_path: each point on the first cut edge joins the point the same distance from
    // the shared corner on the second one, and the two far corners join as well
    for(let i=0;i<n;i++)chords.push([ids[1+i],ids[2*n+1-i]]);
    chords.push([ids[0],ids[2*n+2]]);
   }else if(L.kind===1){
    let add=2;
    for(let i=0;i<n;i++){
     const from=ids[i+1];
     if(n%2===0){
      if(i===n/2)add=1;
      chords.push([from,ids[n+add+1]]);
     }else{
      chords.push([from,ids[n+add+1]]);
      if(i===Math.floor(n/2)){add=1;chords.push([from,ids[n+add+1]])}
     }
    }
   }
   // each chord cuts the polygon that holds both of its ends; the chords never cross, so a plain
   // walk round the boundary is enough
   const faces=[ids.slice()];
   chords.forEach(ch=>{
    const [x,y]=ch;
    for(let k=0;k<faces.length;k++){
     const f2=faces[k],ix=f2.indexOf(x),iy=f2.indexOf(y);
     if(ix<0||iy<0||ix===iy)continue;
     const p1=[],p2=[];let q=ix;
     while(true){p1.push(f2[q]);if(q===iy)break;q=(q+1)%f2.length}
     q=iy;
     while(true){p2.push(f2[q]);if(q===ix)break;q=(q+1)%f2.length}
     if(p1.length>2&&p2.length>2)faces.splice(k,1,p1,p2);
     return;
    }
   });
   faces.forEach(f2=>poly(rec,f2,mat,N,1));
   // the chords are edges inside a coplanar face, so they have to be recorded the way the grid's lattice
   // lines are: without them the pieces merge straight back into one face on the next rebuild and the cut
   // exists as triangles but not as an edge.
   chords.forEach(ch=>{
    const A=rec.verts[ch[0]],B=rec.verts[ch[1]];
    if(!A||!B)return;
    const a2=new THREE.Vector3().fromArray(A.p).applyMatrix4(m.matrixWorld);
    const b2=new THREE.Vector3().fromArray(B.p).applyMatrix4(m.matrixWorld);
    seams.add(skey(a2,b2));newSeams.push([a2,b2]);
   });
   did=true;window.__sd.oneEdge=(window.__sd.oneEdge||0)+1;
  });
 }
 // ===== two opposite cut edges in one face (Blender's generic totesel == 2 branch) =====
 if(oppFaces.size){
  oppFaces.forEach((L,fi)=>{
   const F2=core.F[fi];if(!F2||!F2.t.length)return;
   const t0=core.T[F2.t[0]],m=t0.m,rec=perMesh.get(m);if(!rec)return;
   const mat=matOf(m,t0.g),N=F2.n;
   const lp=L.loop,n=lp.length;
   const ids=[],at=new Map(),atw=new Map();
   for(let i=0;i<n;i++){
    const a2=lp[i],b2=lp[(i+1)%n];
    ids.push(addW(m,core.V[a2].p,uvOf(m,a2)));
    const arr=ptsAlong(a2,b2);
    if(arr){
     const uA=uvOf(m,a2),uB=uvOf(m,b2),pos=[];
     for(let k=1;k<=CUTS;k++){const id=addW(m,arr[k-1],lerp2(uA,uB,k/(CUTS+1)));pos.push(id);ids.push(id)}
     at.set(i,pos);atw.set(i,arr);
    }
   }
   if(ids.some(i=>i<0))return;
   const P0=at.get(L.i0),P1=at.get(L.i1);
   if(!P0||!P1)return;
   // the source walks the first cut edge forward and the second one backward, so the links pair the
   // point nearest one end of the face with the point nearest the other
   const chords=[];
   for(let k=0;k<CUTS;k++)chords.push([P0[k],P1[CUTS-1-k]]);
   const faces=[ids.slice()];
   chords.forEach(ch=>{
    const [x,y]=ch;
    for(let k=0;k<faces.length;k++){
     const f2=faces[k],ix=f2.indexOf(x),iy=f2.indexOf(y);
     if(ix<0||iy<0||ix===iy)continue;
     const p1=[],p2=[];let q=ix;
     while(true){p1.push(f2[q]);if(q===iy)break;q=(q+1)%f2.length}
     q=iy;
     while(true){p2.push(f2[q]);if(q===ix)break;q=(q+1)%f2.length}
     if(p1.length>2&&p2.length>2)faces.splice(k,1,p1,p2);
     return;
    }
   });
   faces.forEach(f2=>poly(rec,f2,mat,N,1));
   // the link is an edge inside a coplanar face, so it has to be recorded the way the grid's lattice
   // lines are, or the core merges the two halves straight back into one face on the next rebuild
   const W0=atw.get(L.i0),W1=atw.get(L.i1);
   for(let k=0;k<CUTS;k++){
    const a2=W0[k],b2=W1[CUTS-1-k];
    if(!a2||!b2)continue;
    seams.add(skey(a2,b2));newSeams.push([a2.clone(),b2.clone()]);
   }
   did=true;window.__sd.opp=(window.__sd.opp||0)+1;
  });
 }
 if(gridFaces.size){
  const K=CUTS+1;
  gridFaces.forEach(fi=>{
   const loop=core.loopOf(fi);if(!loop||loop.length!==4)return;
   const t0=core.T[core.F[fi].t[0]],m=t0.m,rec=perMesh.get(m);if(!rec)return;
   const mat=matOf(m,t0.g),N=core.F[fi].n;
   const P=loop.map(vi=>core.V[vi].p),U=loop.map(vi=>uvOf(m,vi));
   const ids=[],wq=[];
   for(let j=0;j<=K;j++){
    ids.push([]);wq.push([]);
    for(let i=0;i<=K;i++){
     const u=i/K,v=j/K;
     const q=P[0].clone().multiplyScalar((1-u)*(1-v))
      .addScaledVector(P[1],u*(1-v)).addScaledVector(P[2],u*v).addScaledVector(P[3],(1-u)*v);
     wq[j].push(q.clone());
     const uv=[U[0][0]*((1-u)*(1-v))+U[1][0]*u*(1-v)+U[2][0]*u*v+U[3][0]*(1-u)*v,
               U[0][1]*((1-u)*(1-v))+U[1][1]*u*(1-v)+U[2][1]*u*v+U[3][1]*(1-u)*v];
     ids[j].push(addW(m,q,uv));
    }
   }
   let ok=true;ids.forEach(row=>row.forEach(i=>{if(i<0)ok=false}));
   if(!ok)return;
   for(let j=0;j<K;j++)for(let i=0;i<K;i++)
    poly(rec,[ids[j][i],ids[j][i+1],ids[j+1][i+1],ids[j+1][i]],mat,N,1);
   // the lattice lines inside the face are real edges. Without them the core merges the new cells
   // straight back into one coplanar face on the next rebuild, and the grid would exist only as
   // triangles: the face count stayed at 6 on a subdivided cube face until these lines were recorded.
   for(let j=0;j<=K;j++)for(let i=0;i<=K;i++){
    if(j>0&&j<K&&i<K){const a2=wq[j][i],b2=wq[j][i+1];seams.add(skey(a2,b2));newSeams.push([a2.clone(),b2.clone()])}
    if(i>0&&i<K&&j<K){const a2=wq[j][i],b2=wq[j+1][i];seams.add(skey(a2,b2));newSeams.push([a2.clone(),b2.clone()])}
   }
   did=true;window.__sd.grid=(window.__sd.grid||0)+1;
  });
 }
 // ===== tri_3edge (Blender: tri_3edge_subdivide, bmo_subdivide.cc:792) =====
 // A triangle whose three edges are all cut is filled with a triangular lattice: rows of 1, 2, ...,
 // numcuts+2 points from one corner to the opposite edge, each row joined to the next by a row of
 // triangles. The points on the border are the same cut points the face beside it uses.
 if(triFaces.size){
  const K=CUTS+1;
  triFaces.forEach(fi=>{
   const loop=core.loopOf(fi);if(!loop||loop.length!==3)return;
   const t0=core.T[core.F[fi].t[0]],m=t0.m,rec=perMesh.get(m);if(!rec)return;
   const mat=matOf(m,t0.g),N=core.F[fi].n;
   const A=core.V[loop[0]].p,B=core.V[loop[1]].p,Cc=core.V[loop[2]].p;
   const UA=uvOf(m,loop[0]),UB=uvOf(m,loop[1]),UC=uvOf(m,loop[2]);
   const rows=[],wr=[];
   let ok=true;
   for(let i=0;i<=K;i++){
    const row=[],wrow=[];
    for(let j=0;j<=i;j++){
     // row i runs from the point i/K along A->C to the point i/K along A->B, so row 0 is the corner
     // A and row K is the opposite edge C->B: the three sides of the triangle are the lattice's border
     const t=i?j/i:0;
     const wa=(K-i)/K,wb=(i/K)*t,wc=(i/K)*(1-t);
     const q=A.clone().multiplyScalar(wa).addScaledVector(B,wb).addScaledVector(Cc,wc);
     const uv=[UA[0]*wa+UB[0]*wb+UC[0]*wc,UA[1]*wa+UB[1]*wb+UC[1]*wc];
     const id=addW(m,q,uv);if(id<0){ok=false;break}
     row.push(id);wrow.push(q.clone());
    }
    if(!ok)break;
    rows.push(row);wr.push(wrow);
   }
   if(!ok)return;
   // between row i and row i+1 there are 2i+1 triangles: i+1 pointing down and i pointing up
   for(let i=0;i<K;i++)for(let j=0;j<=i;j++){
    poly(rec,[rows[i][j],rows[i+1][j],rows[i+1][j+1]],mat,N,1);
    if(j<i)poly(rec,[rows[i][j],rows[i+1][j+1],rows[i][j+1]],mat,N,1);
   }
   // the same as the quad grid: the lines between the rows and across them are real edges
   for(let i=1;i<K;i++)for(let j=0;j<i;j++){const a2=wr[i][j],b2=wr[i][j+1];seams.add(skey(a2,b2));newSeams.push([a2.clone(),b2.clone()])}
   for(let i=0;i<K;i++)for(let j=1;j<=i;j++){const a2=wr[i][j],b2=wr[i+1][j];seams.add(skey(a2,b2));newSeams.push([a2.clone(),b2.clone()])}
   did=true;window.__sd.tri3=(window.__sd.tri3||0)+1;
  });
 }
 if(keepFaces.size){
  keepFaces.forEach(fi=>{
   const F2=core.F[fi];if(!F2||!F2.t.length)return;
   // this is the merge: one polygon stands in for the face's whole bag of triangles. The bag is
   // recorded on the polygon (src) and the ring is the boundary of that bag, walked once per boundary
   // edge, so the two cannot drift apart. MERGE_UNION=0 keeps the older single walk of loopOf for
   // comparison: it loses a branch wherever the outline touches itself, and the polygon it writes then
   // covers part of the face beside it.
   const src=F2.t.slice();
   const oldLoop=core.loopOf(fi);
   const loops=(window.MERGE_UNION!==0)?core.unionLoops(src):(oldLoop?[oldLoop]:[]);
   if(!loops.length||loops[0].length<3)return;
   const t0=core.T[src[0]],m=t0.m,rec=perMesh.get(m);if(!rec)return;
   const mat=matOf(m,t0.g),N=F2.n;
   const toIds=loop=>{
    const ids=[];
    for(let i=0;i<loop.length;i++){
     const a2=loop[i],b2=loop[(i+1)%loop.length];
     ids.push(addW(m,core.V[a2].p,uvOf(m,a2)));
     const arr=ptsAlong(a2,b2);
     if(arr){const uA=uvOf(m,a2),uB=uvOf(m,b2);
      arr.forEach((q,i)=>ids.push(addW(m,q,lerp2(uA,uB,(i+1)/(arr.length+1)))))}
    }
    return ids;
   };
   const outer=toIds(loops[0]);
   if(outer.some(i=>i<0))return;
   const holes=loops.slice(1).map(toIds);
   if(holes.some(h=>h.some(i=>i<0)))return;
   // SUBD_CELLS: the cage this face keeps. The face stays one polygon, which is what Blender does too
   // (measured in bpy 5.0.1: a hexagon with every edge cut comes back as one 12-gon), but the cage must
   // not collapse with it. Each triangle of the bag already belonged to a cell; that cell ring with this
   // op's cut points inserted is what the cage takes, so the cage keeps its quads and a point the cut
   // made stays a corner of the cells on both sides instead of a point where two merged faces meet.
   // SUBD_CELLS=0 restores the merged boundary ring.
   let cellRings=null;
   if(window.SUBD_CELLS!==0){
    const seen=new Set();cellRings=[];
    src.forEach(ti=>{
     const T=core.T[ti];if(!T)return;
     const c2=cellOf(m,rec,[T.v[0],T.v[1],T.v[2]]);
     if(!c2||!c2.ring||c2.ring.length<3)return;
     const key=c2.ring.map(q=>Math.round(q[0]*1e4)+','+Math.round(q[1]*1e4)+','+Math.round(q[2]*1e4)).join(';');
     if(seen.has(key))return;seen.add(key);cellRings.push(c2.ring);
    });
    if(!cellRings.length)cellRings=null;
   }
   poly(rec,outer,mat,N,1,{src,holes,cellRings});
   did=true;window.__sd.keep=(window.__sd.keep||0)+1;
   if(window.__mergeAudit)window.__mergeAudit.push({fi,src:src.length,loops:loops.length,
    oldN:oldLoop?oldLoop.length:0,newN:loops[0].length});
  });
 }
 if(!did)return false;
 const tops=[];
 window.__sd.commit=[];
 perMesh.forEach((rec,m)=>{if(!rec.tris.length&&!(rec.polys&&rec.polys.length))return;window.__sd.commit.push({verts:rec.verts.length,tris:rec.tris.length,skip:rec.skip.size,mat:m.material&&m.material.type});
  writeBack(rec,m,tops)});
 seamCarry(storedSeamsWorld());
 core=buildCore(core.meshes);
 paintBase();
 /* m26: the children of the selected faces are the faces that lie in the selected face's own plane
    and whose centre is inside its outline. The plane test is what keeps the walls out: a box's side
    face has its centre exactly on the edge of the top face, so an inside-the-outline test alone
    counts it. */
 const want=new Set();
 if(selOutlines.length){
  const c=new THREE.Vector3();
  const pls=[];
  selOutlines.forEach(P=>{
   const n=new THREE.Vector3();const cx=new THREE.Vector3();
   for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];
    n.x+=(a.y-b.y)*(a.z+b.z);n.y+=(a.z-b.z)*(a.x+b.x);n.z+=(a.x-b.x)*(a.y+b.y);
    cx.add(a)}
   if(n.lengthSq()<1e-18)return;
   n.normalize();cx.multiplyScalar(1/P.length);
   pls.push({n,P,d:n.dot(cx)});
  });
  if(pls.length)core.F.forEach((F,fi)=>{
   if(!F||!F.t||!F.t.length)return;
   c.set(0,0,0);let k=0;
   F.t.forEach(ti=>core.T[ti].v.forEach(vi=>{c.add(core.V[vi].p);k++}));
   if(!k)return;c.multiplyScalar(1/k);
   if(pls.some(pl=>Math.abs(pl.n.dot(c)-pl.d)<2e-3&&inPoly(c,pl.P)))want.add(fi);
  });
 }
 if(!want.size){
  tops.forEach(t=>{const ti=core.T.findIndex(x=>x.m===t.m&&x.g===t.fi);if(ti>=0)want.add(core.fOf[ti])});
 }
 selV.clear();selE.clear();selF.clear();want.forEach(f=>selF.add(f));
 setMode('f');paintSel();hud();
 if(obj){obj.userData.edited=true;
  // the cut lines have to live on the object: on the next entry buildCore rebuilds from the triangles,
  // and without them it merges every coplanar cell back into the face that was cut
  try{const mm=core.meshes[0];if(mm&&newSeams.length){mm.updateWorldMatrix(true,false);
   const inv=new THREE.Matrix4().copy(mm.matrixWorld).invert();
   const arr=obj.userData.edSeams||(obj.userData.edSeams=[]);
   newSeams.forEach(pr=>{const a2=pr[0].clone().applyMatrix4(inv),b2=pr[1].clone().applyMatrix4(inv);
    arr.push([a2.x,a2.y,a2.z,b2.x,b2.y,b2.z])});
  }}catch(e){}
 }
 try{if(typeof DBG!=='undefined')DBG.subd={cuts:CUTS,edges:cutKeys.size,faces:cutFaces}}catch(e){}
 return true;
}



// ---- تناظر (symmetrize): keep one side of an axis, mirror it, weld the seam ----
// Blender: `bmesh_opdefines.cc:2878` bmo_symmetrize_def (direction, dist, use_shapekey), and the whole
// exec is bisect_plane (clear_outer) -> duplicate -> scale -1 on the axis -> reverse_faces -> weld the
// cut verts onto their duplicates. This is the same recipe; the weld comes free because commitMesh
// merges corners by position, so a point on the plane lands on its own mirror.
// window.SYM_AXIS = 0 X, 1 Y, 2 Z. window.SYM_DIR = 1 keeps the negative side (Blender's -X to +X),
// -1 keeps the positive side.
function symmetrizeSel(){
 if(!core)return false;
 const axis=Math.max(0,Math.min(2,(window.SYM_AXIS|0)||0));
 const planeNo=(window.SYM_DIR|0)<0?-1:1;
 const eps=1e-5;
 core.meshes.forEach(m=>m.updateWorldMatrix(true,false));
 const perMesh=new Map();
 core.meshes.forEach(m=>perMesh.set(m,{verts:[],tris:[],vmap:new Map(),inv:new THREE.Matrix4().copy(m.matrixWorld).invert(),skip:new Set()}));
 const key3=q=>Math.round(q.x*1e4)+','+Math.round(q.y*1e4)+','+Math.round(q.z*1e4);
 // the plane is the object's own axis, the way Blender works in local space, so points stay local
 const addL=(m,q,uv)=>{
  if(Math.abs(q.getComponent(axis))<1e-3)q=q.clone().setComponent(axis,0);  // snap the seam so both halves land on one point
  const rec=perMesh.get(m);if(!rec||!q)return -1;
  const k=key3(q);let ni=rec.vmap.get(k);
  if(ni!==undefined)return ni;
  ni=rec.verts.length;rec.verts.push({p:[q.x,q.y,q.z],uv:uv||[0,0],n:[0,1,0]});rec.vmap.set(k,ni);return ni;
 };
 const uvOf=(m,vi)=>{const gi=localIdx(m,vi);const uv=m.geometry.attributes.uv;
  return (gi>=0&&uv)?[uv.getX(gi),uv.getY(gi)]:[0,0]};
 const lerp2=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
 let did=false;
 core.T.forEach(t=>{
  const rec=perMesh.get(t.m);if(!rec)return;
  rec.skip.add(t.g);
  const mat=matOf(t.m,t.g);
  const V=[t.v[0],t.v[1],t.v[2]];
  const P=V.map(vi=>core.V[vi].p.clone().applyMatrix4(rec.inv));
  const UV=V.map(vi=>uvOf(t.m,vi));
  const D=P.map(q=>q.getComponent(axis)*planeNo);
  const out=D.map(d=>d>eps);
  if(out[0]&&out[1]&&out[2])return;
  const tri=(x,y,z)=>{rec.tris.push({a:-1-x,b:-1-y,c:-1-z,mat,top:0})};
  const mir=q=>{const r=q.clone();r.setComponent(axis,-r.getComponent(axis));return r};
  const emit=(A,B,C)=>{
   const i0=addL(t.m,A.p,A.uv),i1=addL(t.m,B.p,B.uv),i2=addL(t.m,C.p,C.uv);
   if(i0<0||i1<0||i2<0)return;
   tri(i0,i1,i2);
   const j0=addL(t.m,mir(A.p),A.uv),j1=addL(t.m,mir(B.p),B.uv),j2=addL(t.m,mir(C.p),C.uv);
   if(j0<0||j1<0||j2<0)return;
   tri(j0,j2,j1);   // the mirror turns the other way round
   did=true;
  };
  if(!out[0]&&!out[1]&&!out[2]){emit({p:P[0],uv:UV[0]},{p:P[1],uv:UV[1]},{p:P[2],uv:UV[2]});return}
  const poly=[];
  for(let k=0;k<3;k++){
   const a=k,b=(k+1)%3;
   if(!out[a])poly.push({p:P[a].clone(),uv:UV[a].slice()});
   if(out[a]!==out[b]){
    const tt=D[a]/(D[a]-D[b]);
    poly.push({p:P[a].clone().lerp(P[b],tt),uv:lerp2(UV[a],UV[b],tt)});
   }
  }
  for(let k=1;k+1<poly.length;k++)emit(poly[0],poly[k],poly[k+1]);
 });
 if(!did){if(window.alert)alert('مفيش حاجة على الجهة المختارة');return false}
 perMesh.forEach((rec,m)=>{if(rec.tris.length)commitMesh(m,rec.verts,rec.tris,rec.skip)});
 core=buildCore(core.meshes);
 // the core reads its faces from the rings commitMesh wrote, and the clip leaves triangles in the
 // buffer that those rings do not describe: on the Z axis the mesh held 24 positions and 44 triangles
 // where the core said 16 and 28. Rewrite the buffer from the core's own faces, so the two agree -
 // the core is what every other tool reads, so the mesh is the one that has to move.
 try{
  let meshTris=0;
  core.meshes.forEach(m=>{const g=m.geometry;if(!g||!g.attributes||!g.attributes.position)return;
   meshTris+=(g.index?g.index.count:g.attributes.position.count)/3});
  // only when the two really disagree: a mesh whose triangles the rings already describe keeps its
  // exact buffers, so a symmetrize that was already consistent is not touched at all
  if(Math.round(meshTris)!==core.T.length)pruneCollinear(true);
 }catch(e){}
 paintBase();
 selV.clear();selE.clear();selF.clear();
 setMode('f');paintSel();hud();
 if(obj)obj.userData.edited=true;
 window.__sym={axis,planeNo,meshes:perMesh.size};
 return true;
}

// ---- قفل (fill): close an open boundary loop with one face ----------------------------------
// Blender's edgeloop_fill (bmo_fill_edgeloop.cc): the selected edges must form closed rings, every
// vertex using exactly two of them, and each ring becomes ONE n-gon (BM_face_create_ngon_verts).
// holes_fill (bmo_fill_holes.cc) is the same walk over every boundary edge with a side limit; ours
// takes the selection the same way. Two things the source insists on and a naive fill gets wrong:
// a ring whose face already exists is skipped (BM_face_exists), and the new face has to run every
// rim edge the other way round from the face already on it, or it lands inside-out.
function fillSel(){
 if(!core)return false;
 const sel=[...selE].filter(i=>core.E[i]);
 if(!sel.length){if(window.alert)alert('اختار حلقة الحدود الأول (وضع الضلع) وبعدين اقفل');return false}
 const at=new Map();
 sel.forEach(ei=>{const e=core.E[ei];[e.a,e.b].forEach(v=>{const a=at.get(v)||[];a.push(ei);at.set(v,a)})});
 if(at.size!==sel.length){if(window.alert)alert('الحلقة مش مقفولة: '+sel.length+' ضلع و '+at.size+' راس');return false}
 for(const [v,es] of at){if(es.length!==2){if(window.alert)alert('كل راس في الحلقة لازم يلمس ضلعين منها بالظبط');return false}}
 // walk every connected ring; a selection may hold more than one hole
 const used=new Set(),rings=[];
 for(const [v0,es0] of at){
  if(es0.every(ei=>used.has(ei)))continue;
  const ring=[v0];let v=v0,prev=-1;
  for(let g=0;g<=sel.length;g++){
   const es=at.get(v)||[];
   let ei=es.find(x=>x!==prev&&!used.has(x));
   if(ei===undefined)ei=es.find(x=>!used.has(x));
   if(ei===undefined)break;
   used.add(ei);const e=core.E[ei];const nv=e.a===v?e.b:e.a;
   if(nv===ring[0])break;
   ring.push(nv);v=nv;prev=ei;
  }
  if(ring.length>=3)rings.push(ring);
 }
 if(!rings.length){if(window.alert)alert('مقدرتش أمشي الحلقة');return false}
 const ekey=(a,b)=>a<b?a+'_'+b:b+'_'+a;
 const emap=new Map();core.E.forEach((e,i)=>emap.set(ekey(e.a,e.b),i));
 const trav=(t,a,b)=>{for(let k=0;k<3;k++){if(t.v[k]===a&&t.v[(k+1)%3]===b)return 1;if(t.v[k]===b&&t.v[(k+1)%3]===a)return -1}return 0};
 const dirEx=(a,b)=>{
  const ei=emap.get(ekey(a,b));if(ei===undefined)return 0;const e=core.E[ei];
  // the winding of the face that uses this edge: with the layer built it is the face's own ring, read
  // straight off it. The face is the one the edge's first triangle belongs to, which is the same face
  // the triangle walk would have asked, so the sign cannot flip. Without the layer, the triangle walk.
  if(core&&core.osh&&e.t&&e.t.length){
   const of=core.osh.faceOf[core.fOf[e.t[0]]];
   if(of>=0){const ring=core.osh.F[of].v,n=ring.length;
    for(let i=0;i<n;i++){
     const p=core.osh.V[ring[i]].v,q=core.osh.V[ring[(i+1)%n]].v;
     if(p===a&&q===b){window.__layerDir=(window.__layerDir||0)+1;return 1}
     if(p===b&&q===a){window.__layerDir=(window.__layerDir||0)+1;return -1}
    }}
  }
  if(!e.t||!e.t.length)return 0;return trav(core.T[e.t[0]],a,b)};
 const rec={verts:[],tris:[],polys:[],vmap:new Map(),skip:new Set()};
 let made=0,mesh=null,mat=0,skipped=0;const sizes=[],madeRings=[];
 rings.forEach(ring=>{
  const key=ring.slice().sort((a,b)=>a-b).join(',');
  for(let fi=0;fi<core.F.length;fi++){
   const lp=core.loopOf(fi);
   if(!lp||lp.length!==ring.length)continue;
   if(lp.slice().sort((a,b)=>a-b).join(',')===key){skipped++;return}
  }
  let sum=0;for(let i=0;i<ring.length;i++){const j=(i+1)%ring.length;sum+=dirEx(ring[i],ring[j])}
  const ord=sum>0?ring.slice().reverse():ring.slice();
  const t0=core.T[core.E[emap.get(ekey(ord[0],ord[1]))].t[0]];
  const m=t0.m;if(mesh&&m!==mesh){if(window.alert)alert('الحلقة على أكتر من ميش');return}
  mesh=m;mat=matOf(m,t0.g);
  const gi=ord.map(vi=>localIdx(m,vi));
  if(gi.some(x=>x<0))return;
  // the face's own normal, Newell over the ring: without it the lid inherits the rim vertices'
  // sideways normals and renders like a piece of the wall instead of a flat cap
  const nrm=new THREE.Vector3();
  for(let i=0;i<ord.length;i++){
   const A=core.V[ord[i]].p,B=core.V[ord[(i+1)%ord.length]].p;
   nrm.x+=(A.y-B.y)*(A.z+B.z);nrm.y+=(A.z-B.z)*(A.x+B.x);nrm.z+=(A.x-B.x)*(A.y+B.y);
  }
  if(nrm.lengthSq()<1e-14)return;
  nrm.normalize();
  rec.polys.push({v:gi,mat,top:0,nrm:[nrm.x,nrm.y,nrm.z]});
  madeRings.push(ord.slice());
  sizes.push(ord.length);made++;
 });
 if(!made){if(window.alert)alert(skipped?'الخرم مقفول أصلاً':'مفيش حلقة تتقفل');return false}
 writeBack(rec,mesh,[]);
 core=buildCore(core.meshes);paintBase();
 // the new face is the one whose ring is the ring we just made: commitMesh regroups triangles by
 // material, so the appended ones are not necessarily last in the buffer
 const want=new Set();
 madeRings.forEach(ring=>{
  const key=ring.slice().sort((a,b)=>a-b).join(',');
  for(let fi=0;fi<core.F.length;fi++){
   const lp=core.loopOf(fi);
   if(lp&&lp.length===ring.length&&lp.slice().sort((a,b)=>a-b).join(',')===key){want.add(fi);break}
  }
 });
 selV.clear();selE.clear();selF.clear();
 want.forEach(f=>{if(f>=0)selF.add(f)});
 setMode('f');paintSel();hud();
 if(obj)obj.userData.edited=true;
 window.__fill={rings:rings.length,faces:made,sizes,skipped};
 return true;
}

// ---- شبكة (grid fill): close a ring with a grid of quads instead of one n-gon ----
// fillSel puts a single polygon over the ring. This splits the ring into two rails between opposite
// corners and lays one quad between each pair of rail steps, which is what makes a hole read as a grid
// and gives the tools faces they can act on. It uses the rim only - no interior point is invented - so
// the grid is exactly as fine as the rim is dense. A ring with an odd number of edges cannot be split
// into two equal rails, so it is refused and said out loud.
function gridFillSel(){
 if(!core)return false;
 const sel=[...selE].filter(i=>core.E[i]);
 if(!sel.length){if(window.alert)alert('اختار حلقة الحدود الأول (وضع الضلع) وبعدها شبكة');return false}
 const at=new Map();
 sel.forEach(ei=>{const e=core.E[ei];[e.a,e.b].forEach(v=>{const a=at.get(v)||[];a.push(ei);at.set(v,a)})});
 if(at.size!==sel.length){if(window.alert)alert('الحلقة مش مقفولة: '+sel.length+' ضلع و '+at.size+' راس');return false}
 for(const [v,es] of at){if(es.length!==2){if(window.alert)alert('كل راس في الحلقة لازم يلمس ضلعين منها بالظبط');return false}}
 const used=new Set(),rings=[];
 for(const [v0,es0] of at){
  if(es0.every(ei=>used.has(ei)))continue;
  const ring=[v0];let v=v0,prev=-1;
  for(let g=0;g<=sel.length;g++){
   const es=at.get(v)||[];
   let ei=es.find(x=>x!==prev&&!used.has(x));
   if(ei===undefined)ei=es.find(x=>!used.has(x));
   if(ei===undefined)break;
   used.add(ei);const e=core.E[ei];const nv=e.a===v?e.b:e.a;
   if(nv===ring[0])break;
   ring.push(nv);v=nv;prev=ei;
  }
  if(ring.length>=4)rings.push(ring);
 }
 if(!rings.length){if(window.alert)alert('مفيش حلقة من 4 أضلاع أو أكتر تتقفل');return false}
 const ekey=(a,b)=>a<b?a+'_'+b:b+'_'+a;
 const emap=new Map();core.E.forEach((e,i)=>emap.set(ekey(e.a,e.b),i));
 const dirEx=(a,b)=>{
  const ei=emap.get(ekey(a,b));if(ei===undefined)return 0;
  const e=core.E[ei];if(!e.t||!e.t.length)return 0;
  const t=core.T[e.t[0]];
  for(let k=0;k<3;k++){if(t.v[k]===a&&t.v[(k+1)%3]===b)return 1;if(t.v[k]===b&&t.v[(k+1)%3]===a)return -1}
  return 0;
 };
 const rec={verts:[],tris:[],polys:[],vmap:new Map(),skip:new Set()};
 let mesh=null,mat=0,made=0,odd=0,folded=0,overlap=0;const cellKeys=[],madeRings=[];
 /* A ring the quad grid cannot fill - an odd number of sides, or an outline that folds the cells over
    each other - used to be refused whole. It is a simple polygon, so it can still be filled as one flat
    patch: earcut cuts the ring's own outline into triangles, which is the thing the grid cannot do. The
    patch faces the way the ring does, and it goes through the same rec as a grid cell, so the material,
    the rebuild and the history are the same path. */
 const fillRing=ring=>{
  const n=ring.length;if(n<5)return false;
  const lib=window.earcut;if(!lib||!lib.default)return false;
  let sum=0;for(let i=0;i<n;i++)sum+=dirEx(ring[i],ring[(i+1)%n]);
  const ord=sum>0?ring.slice().reverse():ring.slice();
  const ei0=emap.get(ekey(ord[0],ord[1]));if(ei0===undefined)return false;
  const t0=core.T[core.E[ei0].t[0]];const m=t0.m;if(mesh&&m!==mesh)return false;
  mesh=m;mat=matOf(m,t0.g);
  const li=new Map();let bad=false;
  ord.forEach(vi=>{const g=localIdx(m,vi);if(g<0)bad=true;li.set(vi,g)});
  if(bad)return false;
  const ringN=new THREE.Vector3();
  for(let i=0;i<n;i++){const A=core.V[ord[i]].p,B=core.V[ord[(i+1)%n]].p;
   ringN.x+=(A.y-B.y)*(A.z+B.z);ringN.y+=(A.z-B.z)*(A.x+B.x);ringN.z+=(A.x-B.x)*(A.y+B.y)}
  if(ringN.lengthSq()<1e-20)return false;
  ringN.normalize();
  const pts=ord.map(v=>core.V[v].p);
  const A2=new THREE.Vector3(Math.abs(ringN.x)<.9?1:0,Math.abs(ringN.x)<.9?0:1,0).cross(ringN).normalize();
  const B2=new THREE.Vector3().crossVectors(ringN,A2).normalize();
  const flat=[];pts.forEach(q=>{flat.push(q.dot(A2),q.dot(B2))});
  let tri=null;try{tri=lib.default(flat,null,2)}catch(e){return false}
  if(!tri||!tri.length)return false;
  let n1=0;
  for(let i=0;i+2<tri.length;i+=3){
   const P=pts[tri[i]],Q=pts[tri[i+1]],R=pts[tri[i+2]];
   const a=li.get(ord[tri[i]]),b=li.get(ord[tri[i+1]]),c=li.get(ord[tri[i+2]]);
   if(a===undefined||b===undefined||c===undefined)continue;
   const nr=new THREE.Vector3().subVectors(Q,P).cross(new THREE.Vector3().subVectors(R,P));
   if(nr.lengthSq()<1e-18)continue;
   if(nr.dot(ringN)<0)rec.tris.push({a:a,b:c,c:b,mat,top:0});
   else rec.tris.push({a:a,b:b,c:c,mat,top:0});
   cellKeys.push([P,Q,R].map(q=>{const w=q.clone().applyMatrix4(m.matrixWorld);
    return [w.x,w.y,w.z].map(x=>Math.round(x*1e3)/1e3).join(',')}).sort().join('|'));
   n1++;
  }
  if(!n1)return false;
  made+=n1;madeRings.push({n,tris:n1,odd:n%2===1});
  return true;
 };
 rings.forEach(ring=>{
  const n=ring.length;
  if(n%2){if(!fillRing(ring))odd++;return}
  // a ring of n edges is the border of a p x q grid of quads when 2p+2q = n. p and q are the two
  // spans: with p=q=1 a four-edge hole is one quad, with p=1 the grid is a single strip, and with both
  // above one the grid has interior points that the Coons blend below places.
  let p=Math.max(1,Math.round(n/4));
  let q=n/2-p;
  if(q<1){q=1;p=n/2-1}
  if(p<1||q<1){odd++;return}
  const key=ring.slice().sort((a,b)=>a-b).join(',');
  for(let fi=0;fi<core.F.length;fi++){const lp=core.loopOf(fi);
   if(lp&&lp.length===n&&lp.slice().sort((a,b)=>a-b).join(',')===key)return}
  let sum=0;for(let i=0;i<n;i++)sum+=dirEx(ring[i],ring[(i+1)%n]);
  const ord=sum>0?ring.slice().reverse():ring.slice();
  const ei0=emap.get(ekey(ord[0],ord[1]));
  if(ei0===undefined)return;
  const t0=core.T[core.E[ei0].t[0]];
  const m=t0.m;if(mesh&&m!==mesh){if(window.alert)alert('الحلقة على أكتر من ميش');return}
  mesh=m;mat=matOf(m,t0.g);
  const li=new Map();let bad=false;
  ord.forEach(vi=>{const g=localIdx(m,vi);if(g<0)bad=true;li.set(vi,g)});
  if(bad)return;
  /* the ring split into the grid's four sides: p edges, q edges, p edges, q edges, walked the way the
     ring already runs. Corners are ord[0], ord[p], ord[p+q] and ord[2p+q]. */
  const C00=ord[0],C10=ord[p],C11=ord[p+q],C01=ord[2*p+q];
  const sideA=i=>core.V[ord[i]].p.clone();                       // C00 -> C10, i edges
  const sideB=j=>core.V[ord[p+j]].p.clone();                     // C10 -> C11, j edges
  const sideC=i=>core.V[ord[p+q+(p-i)]].p.clone();               // C11 -> C01, backwards
  const sideD=j=>core.V[ord[2*p+q+(q-j)]].p.clone();             // C01 -> C00, backwards
  const W=k=>core.V[k].p;
  const P00=W(C00),P10=W(C10),P11=W(C11),P01=W(C01);
  // a Coons patch over the four sides: the surface that meets all four rims and is flat inside them
  const coons=(u,v)=>{
   const A=sideA(Math.round(u*p)),B=sideB(Math.round(v*q)),Cq=sideC(Math.round(u*p)),D=sideD(Math.round(v*q));
   const out=new THREE.Vector3();
   out.addScaledVector(A,1-v);out.addScaledVector(Cq,v);
   out.addScaledVector(D,1-u);out.addScaledVector(B,u);
   out.addScaledVector(P00,-(1-u)*(1-v));out.addScaledVector(P10,-u*(1-v));
   out.addScaledVector(P11,-u*v);out.addScaledVector(P01,-(1-u)*v);
   return out;
  };
  // the node at (i,j): a rim corner keeps the mesh's own vertex, an interior node is a new point
  const norOf=(()=>{const v=core.V[C00];const r=v.refs.find(x=>x.m===m);
   if(!r)return [0,1,0];
   const A=m.geometry.attributes.normal;return A?[A.getX(r.gi),A.getY(r.gi),A.getZ(r.gi)]:[0,1,0]})();
  const inv=new THREE.Matrix4().copy(m.matrixWorld).invert();
  const nodeCache=new Map();
  const node=(i,j)=>{
   if(j===0)return li.get(ord[i]);
   if(i===p)return li.get(ord[p+j]);
   if(j===q)return li.get(ord[p+q+(p-i)]);
   if(i===0)return li.get(ord[(2*p+q+(q-j))%n]);
   const kk='n'+i+'_'+j;
   if(nodeCache.has(kk))return nodeCache.get(kk);
   const wp=coons(i/p,j/q);
   const lp=wp.clone().applyMatrix4(inv);
   const idx=rec.verts.length;
   rec.verts.push({p:[lp.x,lp.y,lp.z],uv:[0,0],n:norOf});
   nodeCache.set(kk,-1-idx);
   return -1-idx;
  };
  const ringN=new THREE.Vector3();
  for(let i=0;i<n;i++){const A=core.V[ord[i]].p,B=core.V[ord[(i+1)%n]].p;
   ringN.x+=(A.y-B.y)*(A.z+B.z);ringN.y+=(A.z-B.z)*(A.x+B.x);ringN.z+=(A.x-B.x)*(A.y+B.y)}
  ringN.normalize();
  const cells=[];
  for(let i=0;i<p;i++)for(let j=0;j<q;j++){
   const cell=[node(i,j),node(i+1,j),node(i+1,j+1),node(i,j+1)];
   const pts=cell.map(id=>id<0?new THREE.Vector3().fromArray(rec.verts[-1-id].p):new THREE.Vector3().fromBufferAttribute(m.geometry.attributes.position,id));
   const nrm=new THREE.Vector3();
   for(let k=0;k<4;k++){const A=pts[k],B=pts[(k+1)%4];
    nrm.x+=(A.y-B.y)*(A.z+B.z);nrm.y+=(A.z-B.z)*(A.x+B.x);nrm.z+=(A.x-B.x)*(A.y+B.y)}
   if(nrm.lengthSq()<1e-18)continue;
   nrm.normalize();
   cells.push({v:cell,nrm:nrm,pts:pts});
  }
  /* a boundary that is not the border of a p x q grid folds the cells over each other - an L-shaped
     hole does exactly that. The ring's own plane is the test: every cell has to face the way the ring
     does, or the ring is refused whole rather than filled with a folded surface. */
  const folds=cells.filter(c=>c.nrm.dot(ringN)<0.5).length;
  if(folds){if(!fillRing(ring))folded++;return}
  /* facing the right way is not enough, and a signed total is not the test either: a cell that lands
     on top of its neighbour covers area while contributing a negative sum, so the signed total can
     come out exactly right while the surface overlaps itself. Measured on the L-shaped eight-edge
     hole of a 1.0 square face with one quad left in place: ring 0.75, signed total 0.75, real covered
     area 0.875. So each cell's own area is counted with its sign dropped, and the total has to be the
     ring's area, measured on the ring's own plane. A boundary that is the border of a p x q grid
     passes exactly; anything covering a different region is refused whole. */
  const areaOn=(P)=>{let a=0;
   for(let k=0;k<P.length;k++){const A=P[k],B=P[(k+1)%P.length];
    a+=(A.y-B.y)*(A.z+B.z)*ringN.x+(A.z-B.z)*(A.x+B.x)*ringN.y+(A.x-B.x)*(A.y+B.y)*ringN.z}
   return a/2};
  const ringPts=ord.map(v=>core.V[v].p);
  const ringArea=Math.abs(areaOn(ringPts));
  const covered=cells.reduce((s,c)=>s+Math.abs(areaOn(c.pts)),0);
  const miss=ringArea>1e-9?Math.abs(covered-ringArea)/ringArea:0;
  if(miss>0.02){if(!fillRing(ring))overlap++;return}
  cells.forEach(c=>{
   rec.polys.push({v:c.v,mat,top:0,nrm:[c.nrm.x,c.nrm.y,c.nrm.z]});
   // the cell's own corners in world space, so the new faces can be found again after the rebuild
   cellKeys.push(c.pts.map(q=>{const w=q.clone().applyMatrix4(m.matrixWorld);
    return [w.x,w.y,w.z].map(x=>Math.round(x*1e3)/1e3).join(',')}).sort().join('|'));
   made++;
  });
  madeRings.push({n,p,q,verts:(p-1)*(q-1),miss:+miss.toFixed(4)});
 });
 if(!made){if(window.alert)alert(odd?'الحلقة عدد أضلاعها فردي: الشبكة محتاجة عدد زوجي ومكتبة التثليث مش محمّلة':(folded?'الحلقة دي مش بتتقفل شبكة: شكلها مش مستطيل، والشبكة بتطبقها على نفسها':(overlap?'الحلقة دي مش بتتقفل شبكة: الخلايا هتغطي مساحة أكبر من الفتحة، فهتتراكب على الوش اللي جنبها':'مفيش حلقة تتقفل')));return false}
 writeBack(rec,mesh,[]);
 core=buildCore(core.meshes);paintBase();
 // the cells just written are the faces whose corner count matches a grid cell and whose corners all
 // sit on this ring or inside it: select them by their own corner count and the ring's bounds
 selV.clear();selE.clear();selF.clear();
 const want=new Set(cellKeys);
 for(let fi=0;fi<core.F.length;fi++){
  const lp=core.loopOf(fi);
  if(!lp||(lp.length!==4&&lp.length!==3)||!want.size)continue;
  const k=lp.map(v=>[core.V[v].p.x,core.V[v].p.y,core.V[v].p.z].map(x=>Math.round(x*1e3)/1e3).join(',')).sort().join('|');
  if(want.has(k))selF.add(fi);
 }
 setMode('f');paintSel();hud();
 if(obj)obj.userData.edited=true;
 window.__grid={rings:rings.length,quads:made,cells:madeRings,newVerts:rec.verts.length,odd,folded,overlap};
 return true;
}

// ---- جسر (bridge edge loops): connect two selected edge chains with a row of quads ----
// Blender: `bmesh_opdefines.cc:842` bmo_bridge_loops_def, `bmo_bridge.cc` bridge_loop_pair. It walks the
// two chains, flips the second when the two disagree in direction, lets the faces already around the
// chains vote on the winding, rotates a closed loop to the shortest pairing, then makes one quad per
// pair. Not shipped here: use_merge, twist_offset, and growing the shorter loop to the longer one, so
// the two chains must hold the same number of edges.
function bridgeSel(){
 if(!core)return false;
 const sel=[...selE].filter(i=>core.E[i]);
 if(!sel.length){if(window.alert)alert('اختار حلقتين من الأضلاع الأول');return false}
 const at=new Map();
 sel.forEach(ei=>{const e=core.E[ei];[e.a,e.b].forEach(v=>{const a=at.get(v)||[];a.push(ei);at.set(v,a)})});
 const ekey=(a,b)=>a<b?a+'_'+b:b+'_'+a;
 const emap=new Map();core.E.forEach((e,i)=>emap.set(ekey(e.a,e.b),i));
 const used=new Set();
 const walk=(v0,e0)=>{
  const ch=[v0];let v=v0,ei=e0,closed=false;
  for(let g=0;g<=sel.length;g++){
   used.add(ei);const e=core.E[ei];const nv=e.a===v?e.b:e.a;
   if(nv===v0){closed=true;break}
   ch.push(nv);v=nv;
   const nx=(at.get(v)||[]).filter(x=>!used.has(x));
   if(nx.length!==1)break;
   ei=nx[0];
  }
  return {ch,closed};
 };
 const chains=[];
 let cur=null;
 for(const [v,es] of at){if(es.length===1){cur={v,e:es[0]};break}}
 while(used.size<sel.length){
  if(!cur){let f=null;for(const [v,es] of at){const nx=es.filter(x=>!used.has(x));if(nx.length){f={v,e:nx[0]};break}}if(!f)break;cur=f}
  chains.push(walk(cur.v,cur.e));cur=null;
 }
 if(chains.length!==2){if(window.alert)alert('محتاج سلسلتين بس، لقيت '+chains.length);return false}
 const A=chains[0].ch,B=chains[1].ch,closed=chains[0].closed&&chains[1].closed;
 // two open chains are not shipped: the pairing has to alternate which rim edge it reuses, and the
 // quad it made across a square hole came out with one edge carrying three faces
 if(!closed){if(window.alert)alert('الجسر دلوقتي للحلقتين المقفولتين بس');return false}
 if(A.length!==B.length){if(window.alert)alert('السلسلتين لازم يكونوا نفس الطول: '+A.length+' و '+B.length);return false}
 const n=A.length;
 if(n<2){if(window.alert)alert('محتاج ضلعين على الأقل في كل سلسلة');return false}
 const P=i=>core.V[i].p;
 const dist=(a,b)=>P(a).distanceTo(P(b));
 // pairing: a closed loop rotates to the shortest total, an open chain may run either way
 const pairsWithEdge=ord=>{let c=0;for(let i=0;i<n;i++)if(emap.has(ekey(A[i],ord[i])))c++;return c};
 const pairUp=bArr=>{
  const cands=[];
  if(closed){for(let k=0;k<n;k++){const ord=[];let sum=0;
   for(let i=0;i<n;i++){ord.push(bArr[(i+k)%n]);sum+=dist(A[i],ord[i])}
   cands.push({ord,sum,c:pairsWithEdge(ord)})}}
  else{for(const base of [bArr.slice(),bArr.slice().reverse()]){let sum=0;
   for(let i=0;i<n;i++)sum+=dist(A[i],base[i]);
   cands.push({ord:base,sum,c:pairsWithEdge(base)})}}
  // a pairing that reuses an edge would put a second face on it: take one that does not, then the shortest
  cands.sort((x,y)=>(x.c-y.c)||(x.sum-y.sum));
  return cands[0].ord};
 let order=pairUp(B);
 // Blender's twist_offset: rotate a closed loop past the shortest pairing on purpose
 if(closed&&window.BRIDGE_TWIST){const k=((window.BRIDGE_TWIST|0)%n+n)%n;if(k)order=order.slice(k).concat(order.slice(0,k))}
 // the faces already around the chains decide the winding: the new quad must run every rim edge the
 // other way round from the face that already uses it
 const trav=(t,a,b)=>{for(let k=0;k<3;k++){if(t.v[k]===a&&t.v[(k+1)%3]===b)return 1;if(t.v[k]===b&&t.v[(k+1)%3]===a)return -1}return 0};
 const dirEx=(a,b)=>{
  const ei=emap.get(ekey(a,b));if(ei===undefined)return 0;const e=core.E[ei];
  // the winding of the face that uses this edge: with the layer built it is the face's own ring, read
  // straight off it. The face is the one the edge's first triangle belongs to, which is the same face
  // the triangle walk would have asked, so the sign cannot flip. Without the layer, the triangle walk.
  if(core&&core.osh&&e.t&&e.t.length){
   const of=core.osh.faceOf[core.fOf[e.t[0]]];
   if(of>=0){const ring=core.osh.F[of].v,n=ring.length;
    for(let i=0;i<n;i++){
     const p=core.osh.V[ring[i]].v,q=core.osh.V[ring[(i+1)%n]].v;
     if(p===a&&q===b){window.__layerDir=(window.__layerDir||0)+1;return 1}
     if(p===b&&q===a){window.__layerDir=(window.__layerDir||0)+1;return -1}
    }}
  }
  if(!e.t||!e.t.length)return 0;return trav(core.T[e.t[0]],a,b)};
 const segs=closed?n:n-1;
 const vA=[];
 for(let i=0;i<segs;i++){const j=(i+1)%n;vA.push(dirEx(A[i],A[j]))}
 const voteB=ord=>{const v=[];for(let i=0;i<segs;i++){const j=(i+1)%n;v.push(dirEx(ord[j],ord[i]))}return v};
 const sgn=v=>v.reduce((a,b)=>a+b,0);
 let vB=voteB(order);
 // two rims of one closed shape run opposite ways round, so one chain has to be reversed before the
 // vote means anything - Blender's `BM_edgeloop_flip` on the second loop. Reverse the chain and pair
 // again, instead of flipping the paired list: flipping the list would rotate the pairing a step and
 // leave every quad twisted (the box came back closed but its side quads were non-planar).
 if(sgn(vA)&&sgn(vB)&&(sgn(vA)>0)!==(sgn(vB)>0)){order=pairUp(B.slice().reverse());vB=voteB(order)}
 // a pair that already shares an edge would duplicate a face instead of closing a gap
 for(let i=0;i<n;i++){if(emap.has(ekey(A[i],order[i]))){if(window.alert)alert('الحلقتين متوصلين أصلاً - مفيش جسر يتعمل');return false}}
 const sum=sgn(vA)+sgn(vB);
 const flip=sum>0;
 const t0=core.E[emap.get(ekey(A[0],A[1]))].t[0];
 const mesh=core.T[t0].m,mat=matOf(core.T[t0].m,core.T[t0].g);
 if(core.T[core.E[emap.get(ekey(order[0],order[1]))].t[0]].m!==mesh){
  if(window.alert)alert('الحلقتين على ميشين مختلفين');return false}
 // one polygon per bridge quad, cut at write-back instead of two triangles: the four corners are rim
 // verts that already exist, so the polygon's ids are their geometry indices and the winding is the one
 // the rims voted for. Blender builds the same quad with BM_face_create_quad_tri on the rim verts
 // (bmo_bridge.cc bridge_loop_pair), it does not fan it.
 const rec={verts:[],tris:[],polys:[],vmap:new Map(),skip:new Set()};
 const quad=(a,b,c,d)=>{rec.polys.push({v:flip?[a,d,c,b]:[a,b,c,d],mat,top:0})};
 for(let i=0;i<segs;i++){const j=(i+1)%n;quad(A[i],A[j],order[j],order[i])}
 // commitMesh returns only the triangles flagged top, and a bridge quad is not one, so remember where
 // the new triangles land in the buffer instead: they are appended after the ones already there
 const gBefore=mesh.geometry.index?mesh.geometry.index.count/3:0;
 writeBack(rec,mesh,[]);
 const gAfter=mesh.geometry.index?mesh.geometry.index.count/3:0;
 core=buildCore(core.meshes);paintBase();
 const want=new Set();
 core.T.forEach(t=>{if(t.m===mesh&&t.g>=gBefore&&t.g<gAfter)want.add(core.fOf[t.g===undefined?-1:core.T.indexOf(t)])});
 if(!want.size)core.T.forEach((t,ti)=>{if(t.m===mesh&&t.g>=gBefore&&t.g<gAfter)want.add(core.fOf[ti])});
 selV.clear();selE.clear();selF.clear();want.forEach(f=>selF.add(f));
 setMode('f');paintSel();hud();
 if(obj)obj.userData.edited=true;
 window.__br={chains:chains.length,len:n,closed,segs,flip,quads:segs,sum,vA,vB,A:A.slice(),order:order.slice()};
 return true;
}


// ---- knife: one straight cut across one face ------------------------------------------------
// Blender's knife inserts a vertex where the cut meets an edge and splits the face along the cut
// (editmesh_knife.cc, knife_edge / knife_face). This is that core for a single segment: both edges
// the cut lands on are split, so the face on the other side of each of them takes the same new
// vertex and the mesh stays welded, and the face itself becomes two polygons. Built from the face
// layer; the triangles are only cut at write-back.
function knifeSplit(fi,A,B){
 if(!core||!core.F[fi])return false;
 const posOf=X=>{
  if(X.v!==undefined)return core.V[X.v]?core.V[X.v].p.clone():null;
  const E=core.E[X.e];if(!E)return null;
  return core.V[E.a].p.clone().lerp(core.V[E.b].p,Math.max(.02,Math.min(.98,X.t===undefined?.5:X.t)));
 };
 const PA=posOf(A),PB=posOf(B);
 if(!PA||!PB||PA.distanceToSquared(PB)<1e-10)return false;
 if(A.e!==undefined&&A.e===B.e)return false;
 core.meshes.forEach(m=>m.updateWorldMatrix(true,false));
 const perMesh=new Map();
 core.meshes.forEach(m=>perMesh.set(m,{verts:[],tris:[],vmap:new Map(),inv:new THREE.Matrix4().copy(m.matrixWorld).invert(),skip:new Set()}));
 const LP=new THREE.Vector3();
 const addV=(m,wp,gi)=>{
  const rec=perMesh.get(m);if(!rec)return -1;
  LP.copy(wp).applyMatrix4(rec.inv);
  const k='p'+Math.round(LP.x*1e4)+','+Math.round(LP.y*1e4)+','+Math.round(LP.z*1e4);
  let ni=rec.vmap.get(k);if(ni!==undefined)return ni;
  const uv=m.geometry.attributes.uv;
  let u0=0,v0=0;if(uv&&gi>=0&&gi<uv.count){u0=uv.getX(gi);v0=uv.getY(gi)}
  rec.verts.push({p:[LP.x,LP.y,LP.z],uv:[u0,v0],n:[0,1,0]});
  ni=rec.verts.length-1;rec.vmap.set(k,ni);return ni;
 };
 const eiIndex=new Map();
 core.E.forEach((e,i)=>eiIndex.set(e.a<e.b?e.a+'_'+e.b:e.b+'_'+e.a,i));
 // an edge cut splits that edge, so every face on it takes the same new vertex. A cut that starts
 // on a vertex splits nothing: the vertex is already in every loop that uses it.
 const cutPt=new Map();
 [A,B].forEach(X=>{if(X.e!==undefined&&core.E[X.e])cutPt.set(X.e,posOf(X))});
 const rebuild=new Set([fi]);
 cutPt.forEach((q,ei)=>{(core.E[ei].t||[]).forEach(ti=>{const f2=core.fOf[ti];if(f2!==undefined)rebuild.add(f2)})});
 const ptId=(ei,m,gi)=>{const rec=perMesh.get(m);if(!rec)return -1;
  const k='k'+ei+'|'+core.meshes.indexOf(m);
  let id=rec.vmap.get(k);if(id!==undefined)return id;
  id=addV(m,cutPt.get(ei),gi);rec.vmap.set(k,id);return id};
 rebuild.forEach(f=>{
  const F=core.F[f];if(!F||!F.t.length)return;
  const loop=core.loopOf(f);if(!loop||loop.length<3)return;
  const t0=core.T[F.t[0]],m=t0.m,rec=perMesh.get(m);if(!rec)return;
  const mat=matOf(m,t0.g);
  const seq=[];
  for(let i=0;i<loop.length;i++){
   const a=loop[i],b=loop[(i+1)%loop.length];
   seq.push({vi:a});
   const ei=eiIndex.get(a<b?a+'_'+b:b+'_'+a);
   if(ei!==undefined&&cutPt.has(ei))seq.push({nw:ptId(ei,m,localIdx(m,a)),ei});
  }
  // a new point is encoded -1-id, so -1 is a real id and cannot double as "missing"
  if(seq.some(e=>e.vi!==undefined&&localIdx(m,e.vi)<0))return;
  const enc=e=>e.nw!==undefined?-1-e.nw:localIdx(m,e.vi);
  const idxOf=X=>{
   if(X.v!==undefined)return seq.findIndex(e=>e.vi===X.v);
   return seq.findIndex(e=>e.ei===X.e);
  };
  if(f!==fi){
   const ids=seq.map(enc);
   if(ids.length<3)return;
   (rec.polys=rec.polys||[]).push({v:ids,mat,top:1});
  }else{
   const iA=idxOf(A),iB=idxOf(B);
   if(iA<0||iB<0||iA===iB)return;
   const n0=seq.length;
   const walk=(from,to)=>{const out=[];let i=from,g=0;
    while(g++<=n0){out.push(seq[i]);if(i===to)break;i=(i+1)%n0}return out};
   [walk(iA,iB),walk(iB,iA)].forEach(part=>{
    const ids=part.map(enc);
    if(ids.length<3)return;
    (rec.polys=rec.polys||[]).push({v:ids,mat,top:1});
   });
  }
  F.t.forEach(ti=>{const t=core.T[ti];const r2=perMesh.get(t.m);if(r2)r2.skip.add(t.g)});
  // the cut line has to stay a seam, or the face layer pairs its two sides and reads the two pieces
  // as one polygon again (the first attempt turned the cut quad into a 6-gon that way)
  if(f===fi)seams.add(skey(PA,PB));
 });
 let did=false;
 perMesh.forEach((rec,m)=>{if(!rec.polys||!rec.polys.length)return;const tops=[];writeBack(rec,m,tops);did=true});
 if(!did)return false;
 // the next segment of a path resolves its face and edges by position, so the face layer has to be
 // rebuilt before it looks again
 core=buildCore(core.meshes);
 paintBase();paintSel();hud();
 if(obj)obj.userData.edited=true;
 return true;
}
// knife: one straight cut across one face, between two points on its own boundary
function knifeCut(fi,eA,tA,eB,tB){
 if(!core||!core.F[fi]||!core.E[eA]||!core.E[eB])return false;
 if(eA===eB)return false;
 return knifeSplit(fi,{e:eA,t:tA===undefined?.5:tA},{e:eB,t:tB===undefined?.5:tB});
}
// The path a knife actually draws: a run of segments across faces. Each segment is cut in the face
// it runs through, between the two boundary edges it crosses, and because an edge cut splits the
// edge the next segment starts at the same new vertex - that is what makes the run continuous
// (Blender keeps the cut as its own KnifeVert/KnifeEdge graph and splits edges as it goes,
// editmesh_knife.cc:1725).
function knifePath(pts){
 if(!core||!pts||pts.length<2)return false;
 // a point is a plain [x,y,z] or a Vector3 - the taps hand over one, the test harness the other,
 // and a Vector3 read as an array is undefined, which silently lands no face at all
 pts=pts.map(q=>Array.isArray(q)?q:[q.x,q.y,q.z]);
 const basis=n=>{
  const u0=new THREE.Vector3(Math.abs(n.x)>.9?0:1,Math.abs(n.x)>.9?1:0,0);
  const u=u0.clone().cross(n).normalize();
  return [u,new THREE.Vector3().crossVectors(n,u)];
 };
 let did=false;
 for(let k=0;k+1<pts.length;k++){
  const P=new THREE.Vector3().fromArray(pts[k]),Q=new THREE.Vector3().fromArray(pts[k+1]);
  if(P.distanceToSquared(Q)<1e-12)continue;
  const M=P.clone().add(Q).multiplyScalar(.5);
  let fi=-1,bestA=1e18,bb=null;
  core.F.forEach((F,idx)=>{
   if(!F||!F.t.length)return;
   const n=F.n.clone().normalize();
   const loop=core.loopOf(idx);if(!loop||loop.length<3)return;
   const c=new THREE.Vector3();loop.forEach(vi=>c.add(core.V[vi].p));c.multiplyScalar(1/loop.length);
   if(Math.abs(M.clone().sub(c).dot(n))>2e-3)return;
   const [u,w]=basis(n);
   const p2=q=>[q.clone().sub(c).dot(u),q.clone().sub(c).dot(w)];
   // inside test, even-odd on the loop
   const pm=p2(M);
   let inside=false;
   for(let i=0,j=loop.length-1;i<loop.length;j=i++){
    const a=p2(core.V[loop[i]].p),b=p2(core.V[loop[j]].p);
    if(((a[1]>pm[1])!==(b[1]>pm[1]))&&(pm[0]<(b[0]-a[0])*(pm[1]-a[1])/((b[1]-a[1])||1e-12)+a[0]))inside=!inside;
   }
   if(!inside)return;
   let ar=0;F.t.forEach(ti=>{const t=core.T[ti];if(!t)return;
    const A2=core.V[t.v[0]].p,B2=core.V[t.v[1]].p,C2=core.V[t.v[2]].p;
    ar+=new THREE.Vector3().subVectors(B2,A2).cross(new THREE.Vector3().subVectors(C2,A2)).length()*.5});
   if(ar<bestA){bestA=ar;fi=idx;bb={n,u,w,c,p2}}
  });
  if(fi<0||!bb)continue;
  const loop=core.loopOf(fi);
  const eiIndex=new Map();
  core.E.forEach((e,i)=>eiIndex.set(e.a<e.b?e.a+'_'+e.b:e.b+'_'+e.a,i));
  // Both ends of a segment land on this face's boundary, so resolve each one to the nearest
  // boundary edge - a tap is never exactly on the line, and after the previous segment the shared
  // edge has already been split, so an endpoint can be a millimetre off the vertex it made.
  const nodeFor=pt=>{
   let v=-1;
   loop.forEach(vi=>{if(core.V[vi]&&core.V[vi].p.distanceToSquared(pt)<1e-6)v=vi});
   if(v>=0)return {v};
   let best=null,bd=1e9;
   for(let i=0;i<loop.length;i++){
    const u=loop[i],w2=loop[(i+1)%loop.length];
    const A2=core.V[u].p,B2=core.V[w2].p;
    const ab=B2.clone().sub(A2);
    const t=pt.clone().sub(A2).dot(ab)/Math.max(ab.lengthSq(),1e-12);
    const tc=Math.max(.02,Math.min(.98,t));
    const q=A2.clone().addScaledVector(ab,tc);
    const d=q.distanceToSquared(pt);
    if(d<bd){bd=d;const ei=eiIndex.get(u<w2?u+'_'+w2:w2+'_'+u);if(ei!==undefined)best={e:ei,t:tc}}
   }
   if(best&&bd<1e-4)return best;
   return null;
  };
  const nA=nodeFor(P),nB=nodeFor(Q);
  if(!nA||!nB)continue;
  if(nA.v!==undefined&&nA.v===nB.v)continue;
  if(nA.e!==undefined&&nA.e===nB.e)continue;
  if(knifeSplit(fi,nA,nB))did=true;
 }
 return did;
}
function spinSel(angleDeg,steps,axis,cent,dvec){
 edNumShow('spinang');
 if(!core||!selF.size)return false;
 const NS=Math.max(1,Math.min(64,(steps|0)||4));
 const ang=((angleDeg===undefined||angleDeg===null?90:+angleDeg)*Math.PI/180);
 const ax=(axis?new THREE.Vector3(axis[0],axis[1],axis[2]):new THREE.Vector3(0,1,0));
 if(ax.lengthSq()<1e-12)return false;
 ax.normalize();
 const C=cent?new THREE.Vector3(cent[0],cent[1],cent[2]):new THREE.Vector3(0,0,0);
 const dv=dvec?new THREE.Vector3(dvec[0],dvec[1],dvec[2]):new THREE.Vector3();
 core.meshes.forEach(m=>m.updateWorldMatrix(true,false));
 const perMesh=new Map();
 core.meshes.forEach(m=>perMesh.set(m,{verts:[],tris:[],vmap:new Map(),inv:new THREE.Matrix4().copy(m.matrixWorld).invert(),skip:new Set()}));
 const LP=new THREE.Vector3();
 const addV=(m,wp,gi)=>{
  const rec=perMesh.get(m);if(!rec)return -1;
  LP.copy(wp).applyMatrix4(rec.inv);
  const k='p'+Math.round(LP.x*1e4)+','+Math.round(LP.y*1e4)+','+Math.round(LP.z*1e4);
  let ni=rec.vmap.get(k);if(ni!==undefined)return ni;
  const uv=m.geometry.attributes.uv;
  let u0=0,v0=0;if(uv&&gi>=0&&gi<uv.count){u0=uv.getX(gi);v0=uv.getY(gi)}
  rec.verts.push({p:[LP.x,LP.y,LP.z],uv:[u0,v0],n:[0,1,0]});
  ni=rec.verts.length-1;rec.vmap.set(k,ni);return ni;
 };
 // every vertex of the region, with the mesh it lives in
 const vmesh=new Map();
 selF.forEach(fi=>{const F=core.F[fi];if(!F)return;F.t.forEach(ti=>{const t=core.T[ti];if(!t)return;
  t.v.forEach(vi=>{if(!vmesh.has(vi))vmesh.set(vi,t.m)})})});
 if(!vmesh.size)return false;
 // boundary of the region: an edge used by exactly one selected face, taken in the direction the
 // owning face walks it, so the wall comes out wound the way that face is
 const ecnt=new Map();
 selF.forEach(fi=>{const F=core.F[fi];if(!F)return;
  F.t.forEach(ti=>{const t=core.T[ti];if(!t)return;
   for(let k=0;k<3;k++){const u=t.v[k],v=t.v[(k+1)%3];const key=u<v?u+'_'+v:v+'_'+u;
    const e=ecnt.get(key)||{n:0,u,v,fi};e.n++;ecnt.set(key,e)}})});
 const rot=(p,step)=>{
  const a=ang*(step/NS);
  const q=p.clone().sub(C);
  const cs=Math.cos(a),sn=Math.sin(a);
  // Rodrigues around the unit axis
  const out=q.clone().multiplyScalar(cs).add(new THREE.Vector3().crossVectors(ax,q).multiplyScalar(sn))
   .addScaledVector(ax,ax.dot(q)*(1-cs));
  return out.add(C).addScaledVector(dv,step);
 };
 // ring 0 is the geometry that is already there; each step adds a rotated copy of the whole region
 const rings=[new Map()];
 vmesh.forEach((m,vi)=>{const gi=localIdx(m,vi);rings[0].set(vi,gi)});
 // a full turn lands the last ring exactly on the first. Building it as new points left the band
 // closing onto a duplicate copy of itself: 52 vertices where the sweep needs 24, 4 non-manifold
 // edges, and manifold-3d refusing the result. Blender merges that ring (use_merge) and adds no cap,
 // because the surface is already closed there; do the same by pointing the last ring at ring 0.
 const FULL=Math.abs(Math.abs(ang)-Math.PI*2)<1e-6;
 const lastRing=FULL?NS-1:NS;
 for(let a=1;a<=lastRing;a++){
  const r=new Map();
  vmesh.forEach((m,vi)=>{const wp=rot(core.V[vi].p,a);r.set(vi,addV(m,wp,localIdx(m,vi)))});
  rings.push(r);
 }
 if(FULL)rings.push(rings[0]);
 let did=false;
 selF.forEach(fi=>{const F=core.F[fi];if(!F||!F.t.length)return;
  const loop=core.loopOf(fi);if(!loop||loop.length<3)return;
  const t0=core.T[F.t[0]],m=t0.m,rec=perMesh.get(m);if(!rec)return;
  const mat=matOf(m,t0.g);
  // Blender extrudes the region step by step and the region face is the top of the newest walls:
  // no face is left at the intermediate rings, only at the last one. A copy at every ring puts
  // three faces on each ring edge (the two walls and the copy), which is non-manifold.
  for(let a=NS;a<=NS;a++){
   // a full turn needs no cap: the band is already closed on itself
   if(FULL)break;
   // ring 0 is geometry that is already there, so its corners are used by their geometry index;
   // only the added rings are rec points, and those are encoded -1-id
   if(loop.some(vi=>rings[a].get(vi)===undefined))return;
   const ids=loop.map(vi=>-1-rings[a].get(vi));
   (rec.polys=rec.polys||[]).push({v:ids,mat,top:1});
   // Blender's spin extrudes with use_keep_orig = use_merge, and use_merge is false below a full
   // turn, so the input face is consumed: the swept surface takes its place. Leaving it behind put
   // three faces on each ring-0 edge (side face, input face, first wall) - the four non-manifold
   // edges and the extra two triangles the measurement found.
   F.t.forEach(ti=>{const r2=perMesh.get(core.T[ti].m);if(r2)r2.skip.add(core.T[ti].g)});
   did=true;
  }
 });
 ecnt.forEach(e=>{
  if(e.n!==1)return;
  const fi=e.fi,F=core.F[fi];if(!F)return;
  const m=vmesh.get(e.u);if(!m)return;
  const rec=perMesh.get(m);if(!rec)return;
  const t0=core.T[F.t[0]];const mat=matOf(m,t0.g);
  // the wall replaces the selected face, so it has to run the shared boundary edge the opposite way
  // from the face that keeps it. The sign used to come from a cross product against the sweep
  // direction, and on a cube face it was wrong on every quad: measured 16 of 16 band quads wound
  // against the body, which is why manifold-3d refused a quarter turn that had no open and no
  // non-manifold edge at all. Read the direction off the neighbour's own loop instead.
  let flip=false,decided=false;
  try{
   const E0=core.E.find(x=>(x.a===e.u&&x.b===e.v)||(x.a===e.v&&x.b===e.u));
   if(E0&&E0.t)for(const ti of E0.t){
    const f2=core.fOf[ti];
    if(f2===undefined||f2<0||selF.has(f2))continue;
    const l2=core.loopOf(f2);if(!l2)continue;
    for(let q=0;q<l2.length;q++){
     const x1=l2[q],x2=l2[(q+1)%l2.length];
     if(x1===e.u&&x2===e.v){flip=true;decided=true}
     else if(x1===e.v&&x2===e.u){flip=false;decided=true}
    }
    if(decided)break;
   }
  }catch(err){}
  for(let a=1;a<=NS;a++){
   if([e.u,e.v].some(vi=>rings[a-1].get(vi)===undefined||rings[a].get(vi)===undefined))continue;
   // ring 0 corners are geometry indices, the added rings are rec points encoded -1-id
   const enc=(k,vi)=>(k===0||(FULL&&k===NS))?rings[0].get(vi):-1-rings[k].get(vi);
   const wpos=(k,vi)=>k===0?core.V[vi].p:rot(core.V[vi].p,k);
   const pu0=wpos(a-1,e.u),pv0=wpos(a-1,e.v),pu1=wpos(a,e.u);
   const nRef=new THREE.Vector3().subVectors(pv0,pu0).cross(new THREE.Vector3().subVectors(pu1,pu0));
   const quad=[enc(a-1,e.u),enc(a-1,e.v),enc(a,e.v),enc(a,e.u)];
   const P4=[pu0,pv0,wpos(a,e.v),pu1];
   let nx=0,ny=0,nz=0;
   for(let i=0;i<4;i++){const A=P4[i],B=P4[(i+1)%4];
    nx+=(A.y-B.y)*(A.z+B.z);ny+=(A.z-B.z)*(A.x+B.x);nz+=(A.x-B.x)*(A.y+B.y)}
   const nn=new THREE.Vector3(nx,ny,nz);
   const out=(decided?flip:(nn.dot(nRef)<0))?quad.slice().reverse():quad;
   (rec.polys=rec.polys||[]).push({v:out,mat});
   did=true;
  }
 });
 perMesh.forEach((rec,m)=>{if(!rec.polys||!rec.polys.length)return;const tops=[];writeBack(rec,m,tops)});
 // the mesh is rewritten but the core is still the one built before the sweep, so every tool after a
 // spin ran on the topology from before it (measured: mesh 24V/44T while edApi.state() still said
 // 8V/6F/12T). Rebuild it, the way every other op here does, and clear the selection it consumed.
 if(did){
  core=buildCore(core.meshes);
  selV.clear();selE.clear();selF.clear();
  try{paintBase()}catch(e){}
  try{paintSel()}catch(e){}try{hud()}catch(e){}
  if(obj)obj.userData.edited=true;
 }
 return did;
}

// ---- ضم المجسمات في واحد، بلحام: join several objects into one welded surface ----
// Two parts that share a seam have to come out as ONE surface, not two surfaces pulling apart, so the
// join welds by distance and then removes what the weld makes duplicate: the wall two parts had face
// to face, and the cage ring that repeats it. Only duplicates coming from DIFFERENT parts are
// removed, so an object carrying its own inside and outside face is left alone.
// window.CAGE_JOIN = 0 turns the tool off; window.JOIN_TOL sets the threshold, default 1e-4, the same
// tolerance the subdivision welds with, so a seam the subdivision reads as one point is one point
// here too. Objects that are never joined are untouched: nothing else reads either flag.
function joinObjects(tol,list,target){
 if(window.CAGE_JOIN===0)return null;
 let g=(Array.isArray(list)?list.slice():[]);
 if(!g.length){try{g=(typeof opsGroup==='function'?opsGroup():[]).slice()}catch(e){}}
 g=g.filter(o=>o&&o.isObject3D&&o.visible&&!o.userData.light);
 if(g.length<2)return null;
 const th=Math.max(1e-6,(tol===undefined||tol===null)?(window.JOIN_TOL!==undefined?+window.JOIN_TOL:1e-4):+tol);
 let A=(target&&g.indexOf(target)>=0)?target:null;
 if(!A)try{if(typeof sel!=='undefined'&&sel&&g.indexOf(sel)>=0)A=sel}catch(e){}
 if(!A)A=g[0];
 if(on)exit();
 A.updateMatrixWorld(true);
 let mesh=null;
 A.traverse(x=>{if(!mesh&&x.isMesh&&!x.userData.shadow&&x.geometry&&x.geometry.attributes.position)mesh=x});
 if(!mesh)return null;
 const inv=new THREE.Matrix4().copy(mesh.matrixWorld).invert();
 const V=[],bk=new Map();
 const wid=p=>{
  const bx=Math.floor(p.x/th),by=Math.floor(p.y/th),bz=Math.floor(p.z/th),t2=th*th;
  for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(let dz=-1;dz<=1;dz++){
   const arr=bk.get((bx+dx)+','+(by+dy)+','+(bz+dz));if(!arr)continue;
   for(let i=0;i<arr.length;i++)if(arr[i].p.distanceToSquared(p)<t2)return arr[i].id;
  }
  const id=V.length;V.push(p.clone());
  const k=bx+','+by+','+bz;let arr=bk.get(k);if(!arr){arr=[];bk.set(k,arr)}
  arr.push({id,p:p.clone()});return id;
 };
 const TR=[],rings=[];let hadRings=false;
 const tmp=new THREE.Vector3();
 g.forEach((o,si)=>{
  o.updateMatrixWorld(true);
  const M=new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld);
  o.traverse(x=>{
   if(!x.isMesh||x.userData.shadow||!x.geometry||!x.geometry.attributes.position)return;
   const gi=x.geometry,ix=gi.index,P=gi.attributes.position;
   const idx=ix?Array.from(ix.array):[...Array(P.count).keys()];
   for(let i=0;i+2<idx.length;i+=3){
    const t=[];
    for(let k=0;k<3;k++){tmp.fromBufferAttribute(P,idx[i+k]).applyMatrix4(M);t.push(wid(tmp))}
    if(t[0]===t[1]||t[1]===t[2]||t[0]===t[2])continue;
    TR.push([t[0],t[1],t[2],si]);
   }
   const rr=(x.userData&&x.userData.edCage&&x.userData.edCage.rings)||[];
   if(rr.length)hadRings=true;
   rr.forEach(r=>{
    if(!r||!r.v||r.v.length<3)return;
    const ids=r.v.map(q=>{const p=new THREE.Vector3(q[0],q[1],q[2]).applyMatrix4(M);return wid(p)});
    const n=ids.length,cl=ids.filter((v,k)=>v!==ids[(k+1)%n]);
    if(cl.length>=3)rings.push({v:cl,mat:r.mat||0,src:si});
   });
  });
 });
 // 1. a ring another part repeats exactly is the same wall twice: drop all of them
 let rings2=rings;const wallIds=new Set();
 if(rings.length>1){
  const sig=r=>r.v.slice().sort((a,b)=>a-b).join(',');
  const byS=new Map();
  rings.forEach(r=>{const s2=sig(r);let a=byS.get(s2);if(!a){a=[];byS.set(s2,a)}a.push(r)});
  rings2=[];
  byS.forEach(a=>{
   const srcs=new Set(a.map(r=>r.src));
   if(a.length>1&&srcs.size>1){a.forEach(r=>r.v.forEach(i=>wallIds.add(i)));return}
   rings2.push(a[0]);
  });
 }
 // 2. the triangles of those walls go with them: every corner of them is on the wall ring
 const seen=new Set(),T2=[];
 let dupTri=0,wallTri=0;
 TR.forEach(t=>{
  const k=[t[0],t[1],t[2]].sort((a,b)=>a-b).join(',');
  if(seen.has(k)){dupTri++;return}
  seen.add(k);
  if(wallIds.size&&wallIds.has(t[0])&&wallIds.has(t[1])&&wallIds.has(t[2])){wallTri++;return}
  T2.push(t);
 });
 const pos=new Float32Array(T2.length*9);
 T2.forEach((t,i)=>{for(let k=0;k<3;k++){const p=V[t[k]];pos[i*9+k*3]=p.x;pos[i*9+k*3+1]=p.y;pos[i*9+k*3+2]=p.z}});
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
 geo.computeVertexNormals();
 const old=mesh.geometry;
 mesh.geometry=geo;
 try{old.dispose()}catch(e){}
 // the cage rings are stored the way cageSurf reads them: points, not ids
 if(hadRings&&rings2.length)mesh.userData.edCage={rings:rings2.map(r=>({v:r.v.map(i=>[V[i].x,V[i].y,V[i].z]),mat:r.mat||0}))};
 else try{delete mesh.userData.edCage}catch(e){}
 try{delete A.userData.__subd}catch(e){}
 A.userData.__subdLevel=0;
 const removed=[];
 g.forEach(o=>{
  if(o===A)return;
  try{if(o.parent)o.parent.remove(o)}catch(e){}
  const i=items.indexOf(o);if(i>=0)items.splice(i,1);
  removed.push(o.userData&&o.userData.name);
 });
 try{if(typeof select==='function')select(A)}catch(e){}
 window.__joinAudit={parts:g.length,tol:th,verts:V.length,tris:T2.length,dupTri:dupTri,wallTri:wallTri,ringsIn:rings.length,ringsOut:rings2.length,removed:removed.length,obj:A};
 return {parts:g.length,tol:th,verts:V.length,tris:T2.length,dupTri:dupTri,wallTri:wallTri,rings:rings2.length,removed:removed.length,obj:A};
}
// ---- حفرة: بلوك وشوش مختار -> حفرة مستديرة بحلقة دعم، كله كوادس، من غير أي ضم ----
// The topology of a hole is fixed whatever the shape: one boundary loop, then N rings, then the rim of
// the circle. Two loops make quads only when they hold the same number of edges, so the block's
// boundary must have exactly the segment count; when it does not, the tool names the count that works
// instead of guessing. The rings are written straight into the mesh - no second object, no join - so
// the join's own weakness cannot reach it, and the whole thing is one history step.
// One action from the face menu: the selection already knows the segment count (the block's boundary
// edges) and how big a hole fits in it, so the menu entry needs no typing to make a clean hole. The
// typed fields come on top of these numbers, not instead of them.
function holeSel(){
 if(!core||!selF.size)return false;
 // A closed body has nothing for the rim to open onto: the cut leaves the hole with no wall behind
 // it, and the solid comes out as an open surface with no message (measured on a unit cube: 4
 // boundary edges, volume 1 -> 0.9167, manifold-3d NotManifold). Opening a solid is a subtraction,
 // which the app already has; this tool cuts an opening in a surface, which is what a room wall is.
 // So it refuses a closed body and says why, instead of quietly handing back a broken one.
 let closedBody=false;
 try{closedBody=core.E.length>0&&core.E.every(e=>e.t&&e.t.length===2)}catch(e){closedBody=false}
 if(closedBody){
  const msg='الفتحة دي بتفتح سطح (حيطة أو بلوك). الجسم ده مقفول، والثقب في جسم مقفول محتاج طرح — استخدم الطرح (Boolean) من شريط التحديد';
  try{if(window.toast)toast(msg);else if(window.alert)alert(msg)}catch(e){}
  return false;
 }
 const vs=new Set();
 selF.forEach(fi=>{const F=core.F[fi];if(F)F.t.forEach(ti=>core.T[ti].v.forEach(vi=>vs.add(vi)))});
 if(!vs.size)return false;
 const bb=new THREE.Box3();
 vs.forEach(vi=>bb.expandByPoint(core.V[vi].p));
 const sz=bb.getSize(new THREE.Vector3());
 // the block's own size decides the hole: the smallest POSITIVE dimension of its bounding box. Taking
 // min(x,y,z) counted the axis the block is flat in as zero, so on an axis-aligned face - a cube's top,
 // the commonest case of all - the automatic diameter fell to the 0.02 floor: a hole about 1% of the
 // face, invisible on screen. Measured on a unit cube, radius 0.01 before the fix and 0.7 after.
 const dims=[sz.x,sz.y,sz.z].filter(v=>v>1e-6);
 const small=dims.length?Math.min.apply(null,dims):Math.min(sz.x,sz.y);
 const dia=Math.max(0.02,small*0.7);
 const inR=ti=>{const fi=core.fOf[ti];return fi!==undefined&&selF.has(fi)};
 let bE=0;
 core.E.forEach(e=>{if(!e.t||!e.t.length)return;const ins=e.t.map(inR);
  if(ins.some(Boolean)&&!ins.every(Boolean))bE++});
 if(bE<3){if(window.toast)toast('الحدود مش حلقة: اختار بلوك وشوش');return false}
 return ringHole(bE,dia,1);
}
function ringHole(segments,diameter,loops){
 if(!core||!on)return null;
 const say=m=>{try{if(window.toast)toast(m)}catch(e){}};
 if(!selF.size){say('اختار بلوك وشوش الأول');return false}
 const S=Math.max(4,Math.min(64,Math.round(+segments||8)));
 // the guard below measures winding the way the audit does: an edge whose two triangles run it the same
 // way is an inside-out pair, whatever direction the whole mesh faces. Counting faces against the hole's
 // own axis was wrong: on a closed cube every side and bottom face points away from that axis, so the
 // op refused every closed mesh it was asked to cut - measured, 5 of 5 remaining faces "flipped" on a
 // plain cube and 20 of 20 on a subdivided one, with a message telling the user to subdivide first.
 const flipCount=()=>{if(!core)return 0;const d=(ti,a,b)=>{const t=core.T[ti];if(!t)return 0;
   for(let k=0;k<3;k++){const u=t.v[k],w=t.v[(k+1)%3];if(u===a&&w===b)return 1;if(u===b&&w===a)return -1}return 0};
  const bad=new Set();core.E.forEach(e=>{if(!e.t||e.t.length!==2)return;
   const d0=d(e.t[0],e.a,e.b),d1=d(e.t[1],e.a,e.b);if(d0&&d1&&d0===d1){bad.add(e.t[0]);bad.add(e.t[1])}});
  return bad.size};
 const flip0=flipCount();

 const L=Math.max(0,Math.min(3,(loops===undefined||loops===null)?1:Math.round(+loops)));
 const inR=ti=>{const fi=core.fOf[ti];return fi!==undefined&&selF.has(fi)};
 const bE=[];
 core.E.forEach((e,i)=>{if(!e.t||!e.t.length)return;const ins=e.t.map(inR);
  if(ins.some(Boolean)&&!ins.every(Boolean))bE.push(i)});
 if(!bE.length){say('مفيش حدود للاختيار');return false}
 const adj=new Map();
 bE.forEach(ei=>{const e=core.E[ei];[e.a,e.b].forEach(v=>{const a=adj.get(v)||[];a.push(ei);adj.set(v,a)})});
 if([...adj.values()].some(a=>a.length!==2)){say('الحدود مش حلقة واحدة مقفولة');return false}
 if(bE.length!==S){say('حدود الاختيار '+bE.length+' ضلع، والدايرة محتاجة '+S+' — اختار مربع حدوده '+S+' ضلع');return false}
 const loop=[];
 {const it=adj.keys().next();let v=it.value,ei=adj.get(v)[0];const used=new Set();
  for(let g=0;g<=bE.length;g++){
   used.add(ei);loop.push(v);
   const e=core.E[ei],nv=e.a===v?e.b:e.a;
   if(nv===it.value)break;
   v=nv;
   const nx=(adj.get(v)||[]).filter(x=>!used.has(x));
   if(nx.length!==1)break;
   ei=nx[0];
  }}
 if(loop.length!==S){say('الحلقة مش مقفولة ('+loop.length+' ضلع)');return false}
 const c=new THREE.Vector3();let kk=0;
 loop.forEach(vi=>{c.add(core.V[vi].p);kk++});c.multiplyScalar(1/kk);
 const nrm=new THREE.Vector3();
 selF.forEach(fi=>{if(core.F[fi])nrm.add(core.F[fi].n)});
 if(nrm.lengthSq()<1e-12){say('الاختيار مش على سطح واحد');return false}
 nrm.normalize();
 let minHole=1e9;
 loop.forEach(vi=>{const d=core.V[vi].p.distanceTo(c);if(d<minHole)minHole=d});
 const rad=Math.max(0.002,(+diameter||0.3)/2);
 if(rad>=minHole*0.99){say('القطر أكبر من الفتحة: أقصى نصف قطر '+minHole.toFixed(3)+' م');return false}
 const U=new THREE.Vector3(1,0,0);
 if(Math.abs(U.dot(nrm))>0.9)U.set(0,1,0);
 U.addScaledVector(nrm,-U.dot(nrm)).normalize();
 const Vv=new THREE.Vector3().crossVectors(nrm,U).normalize();
 // the mesh the block lives on; anything else is copied through untouched
 let m0=null;
 try{const rf=(core.V[loop[0]].refs||[])[0];m0=rf?rf.m:null}catch(e){}
 if(!m0){say('مقدرتش ألاقي الشبكة');return false}
 const recs=new Map(),tops=[];
 core.meshes.forEach(m=>recs.set(m,{verts:[],tris:[],polys:[],vmap:new Map(),inv:new THREE.Matrix4().copy(m.matrixWorld).invert(),skip:new Set()}));
 const giOf=(vi,m)=>{const rf=core.V[vi].refs||[];for(const r of rf){if(r.m===m)return r.gi}return -1};
 const rec0=recs.get(m0);
 // the write replaces the mesh's faces, so every triangle the mesh already carries is skipped: without
 // this the old triangles stay under the new faces and the same quads exist twice
 {const g=m0.geometry;
  const n=(g.index?g.index.array.length:g.attributes.position.count)/3;
  for(let i=0;i<n;i++)rec0.skip.add(i)}
 const newVert=wp=>{
  const k=Math.round(wp.x*1e4)+','+Math.round(wp.y*1e4)+','+Math.round(wp.z*1e4);
  const hit=rec0.vmap.get(k);if(hit!==undefined)return hit;
  const lp=wp.clone().applyMatrix4(rec0.inv);
  rec0.verts.push({p:[lp.x,lp.y,lp.z],uv:[0,0],n:[nrm.x,nrm.y,nrm.z]});
  const id=-rec0.verts.length;
  rec0.vmap.set(k,id);
  return id;
 };
 // 1. every face that is not in the block goes through as it is
 core.F.forEach((F,fi)=>{
  if(selF.has(fi))return;
  const l=core.loopOf(fi);if(!l||l.length<3)return;
  let m=m0;
  try{const rf=(core.V[l[0]].refs||[])[0];if(rf)m=rf.m}catch(e){}
  const rec=recs.get(m);if(!rec)return;
  const ids=l.map(vi=>giOf(vi,m));
  if(ids.some(x=>x<0))return;
  rec.polys.push({v:ids,mat:0,top:0,nrm:[F.n.x,F.n.y,F.n.z]});
 });
 // 2. the rings, outside in: the block's own boundary, then the support rings, then the rim.
 // The rings have to run the same way round as the boundary. They did not: the block's loop comes
 // clockwise in the plane and the ring was laid out counter-clockwise, so every quad of the first
 // band was a bowtie - its two boundary corners on one side and its two ring corners on the other -
 // and the merge read that as one 7-gon, one 3-gon, ten orphan points and eight edges held once.
 // The boundary's own winding is measured in the plane's basis and the ring follows it, starting at
 // the first boundary point's angle so the first quad is not sheared across half the circle.
 let sa=0;
 {const P=loop.map(vi=>core.V[vi].p);
  for(let i=0;i<P.length;i++){
   const a=P[i].clone().sub(c),b=P[(i+1)%P.length].clone().sub(c);
   sa+=a.dot(U)*b.dot(Vv)-b.dot(U)*a.dot(Vv);
  }}
 // Every ring point sits on the line from the centre through the boundary point it will be stitched to.
 // Uniform angles were tried first and they fought the boundary: the first band's corners then lean one
 // way while its ring corners lean another, the repair pass finds points lying on those leaning edges and
 // splits the rings, and the face build folds them. Following the boundary's own directions makes each
 // band quad a plain trapezoid - its two radial edges are the lines the boundary already has - and the
 // rim stays a true circle because every point of it is the same distance from the centre.
 let dirs=loop.map(vi=>{const d=core.V[vi].p.clone().sub(c);d.addScaledVector(nrm,-d.dot(nrm));return d.lengthSq()<1e-12?U.clone():d.normalize()});
 // The pairing of ring point to boundary point is Blender's bridge rule, not a guess: bm_bridge_best_rotation
 // (source/blender/bmesh/operators/bmo_bridge.c) tries every rotation of one loop against the other and keeps
 // the one whose total point-to-point distance is smallest (bm_edgeloop_offset_length sums len_v3v3 per pair).
 // Taking index 0 against index 0 was tried and it shears the band wherever the boundary spacing is uneven. A
 // rotation cannot cross the loop, so the pairing stays monotone whatever it picks.
 {let bestK=0,bestLen=Infinity;
  for(let k=0;k<S;k++){
   let sum=0;
   for(let i=0;i<S;i++)sum+=core.V[loop[i]].p.distanceTo(c.clone().addScaledVector(dirs[(i+k)%S],rad));
   if(sum<bestLen-1e-9){bestLen=sum;bestK=k}
  }
  if(bestK)dirs=dirs.slice(bestK).concat(dirs.slice(0,bestK));
 }
 // Each ring sits a fixed fraction of the way from the rim to the boundary, measured along the boundary
 // point it is stitched to. A flat multiple of the rim radius was wrong: on a 3x3 block of the 8x8 grid
 // the boundary is only 0.1875 from the centre at the mid-sides, and one support ring at 1.35x a 0.17
 // rim came out at 0.2295 - outside the block. The band then folded through the boundary, the repair pass
 // found ring points lying on its edges and split those rings, and the faces that lost their ring came
 // back out of the triangle merge inside out: measured, 6 of 79 faces at (0,0,-1). Keeping every ring
 // strictly between the rim and the boundary is what makes a ring match its polygon one for one.
 // The support rings are circles: one radius for the whole ring, taken from the CLOSEST the boundary
 // comes, so every ring is inside the block everywhere. Per-direction radii were tried and they distort
 // the ring where the boundary points are unevenly spaced - on the coarse 4x4 plane the corners sit at
 // 0.354 and the mid-sides at 0.25, and the distorted ring made three quads cross each other: measured,
 // 3 of 28 faces at (0,0,-1) and black wedges in the render. One radius per ring leaves the quads
 // stretched at the corners, which is what the sheet's own panels show, and no face crosses another.
 const dists=loop.map(vi=>core.V[vi].p.clone().sub(c).length());
 const dmin=dists.length?Math.min.apply(null,dists):rad*1.5;
 const rings=[loop.slice()];
 for(let k=0;k<=L;k++){
  const t=(L-k)/(L+1);           // k=L is the rim itself, k=0 the outermost support ring
  const rr=rad+(Math.max(rad*1.02,dmin)-rad)*t;
  const ids=dirs.map(d=>newVert(c.clone().addScaledVector(d,rr)));
  rings.push(ids);
 }
 // The winding is read off the core itself, not from geometry: a face's loop, as core.loopOf gives it,
 // is the order that face's normal is computed from, so a quad wound the same way round as a face the
 // core already holds is right by construction. Take a selected face, find the block boundary edge it
 // owns, and see whether the boundary walk runs that edge the same way; if it runs it backwards, every
 // ring quad is wound backwards too. Geometry votes were tried twice and both left faces inside out -
 // the diagonal cross product agreed with itself on 18 of 24 quads and not on the rest.
 // The reference has to be a face that is actually written, not one of the block's own: the block's
 // faces are dropped, so their loop order says nothing about what the write produces. Take a face
 // OUTSIDE the block that shares a boundary edge, find that edge in its loop, and note the direction it
 // runs there. Two faces that are wound the same way run their shared edge in opposite directions, so if
 // the neighbour runs it the same way as the boundary walk, the band quads have to be reversed.
 // Blender does not decide this from one face: bmo_bridge.c collects winding_votes, one vote per edge the
 // loop shares with an existing face, +1 when that face runs the edge the same way round as the loop and -1
 // when it runs it backwards, and it flips the loop when the votes say the surrounding geometry disagrees.
 // A single sample was tried here first and it is what put three faces inside out on the app's 4x4 plane: one
 // neighbour can be the odd one out. The vote cannot.
 let sameDir=null;
 try{
  let votes=0,seen=0;
  for(let q=0;q<bE.length;q++){
   const e=core.E[bE[q]];
   let fo=-1;
   (e.t||[]).forEach(ti=>{const fi=core.fOf[ti];if(fi!==undefined&&!selF.has(fi)&&fo<0)fo=fi});
   if(fo<0)continue;
   const l=core.loopOf(fo);
   if(!l||l.length<3)continue;
   const dirSet=new Set();
   for(let i2=0;i2<l.length;i2++)dirSet.add(l[i2]+'>'+l[(i2+1)%l.length]);
   // the boundary edge as this walk runs it
   let a2=e.a,b2=e.b;
   for(let i2=0;i2<loop.length;i2++){
    const j2=(i2+1)%loop.length;
    if(loop[i2]===e.a&&loop[j2]===e.b){a2=e.a;b2=e.b;break}
    if(loop[i2]===e.b&&loop[j2]===e.a){a2=e.b;b2=e.a;break}
   }
   if(dirSet.has(a2+'>'+b2)){votes++;seen++}        // neighbour runs it our way: we are the reversed one
   else if(dirSet.has(b2+'>'+a2)){votes--;seen++}  // neighbour runs it the other way: we are right
  }
  if(seen)sameDir=(votes<=0);                     // votes>0 means the block's own walk is the reversed one
 }catch(e){}
 const quadFlip=(sameDir===false);
 for(let k=0;k<rings.length-1;k++){
  const A1=rings[k],B1=rings[k+1];
  for(let i=0;i<S;i++){
   const j=(i+1)%S;
   const ia=A1[i],ib=A1[j],ic=B1[j],id=B1[i];
   // the block's own boundary points are core vertices, and a polygon has to name the mesh's geometry
   // indices instead (a new point is -1-id, which is what writeBack reads). Handing it core vertex ids
   // was wrong: the core numbers its points in the order it met them, not in the geometry's order, and
   // on a fresh plane the two disagree for three of the four boundary points. Measured before the fix,
   // with the polygon's own points dumped: the outer band came out with corners at (0.25,0.5) and
   // (-0.5,0.25) instead of (0,0.25) and (-0.25,0.25) - three faces at (0,0,-1), one of them a triangle.
   // The kept faces never had this problem because they were mapped through giOf already.
   const raw=quadFlip?[ia,id,ic,ib]:[ia,ib,ic,id];
   const quad=raw.map(x=>x<0?x:giOf(x,m0));
   if(raw.some((x,n)=>x>=0&&quad[n]<0))continue;
   rec0.polys.push({v:quad,mat:0,top:0,nrm:[nrm.x,nrm.y,nrm.z]});
  }
 }
 // 3. write every mesh back, then rebuild the core
 let wrote=0;
 recs.forEach((rec,m)=>{
  if(!rec.polys.length)return;
  writeBack(rec,m,tops);
  wrote++;
 });
 if(!wrote){say('مفيش حاجة اتكتبت');return false}
 // the face layer reads the polygons this write left on the mesh (see the flag at the top of this file)
 core=buildCore(core.meshes);
 paintBase();
 selF.clear();selE.clear();selV.clear();
 paintSel();hud();
 try{histCommit()}catch(e){}
 // the op refuses its own wreck the way the bar's ops do, so the menu path is covered too: a write that
 // left no topology or left points no face owns is undone, with a sentence, instead of shipped
 try{
  const o=core&&core.osh;
  if(o&&((!o.V.length)||(o.orphan&&o.orphan.length))){
   try{window.edApi.undo()}catch(e){}
   say('الفتحة دي بتكسر الشبكة على الشكل الحالي، اترجعت زي ما كانت');
   return false;
  }
 }catch(e){}
 // A band is only clean where the block's boundary points sit at an even distance from the centre. On
 // the app's own 4x4 plane they do not - the corners are 0.354 away and the mid-sides 0.25 - and the
 // band comes out with three faces inside out. Rather than ship that quietly, the op measures its own
 // result and names the grid that works. Measured: 8 segments on a 2x2 block of the 4x4 plane, 3 of 28
 // faces at (0,0,-1) and two rings split by the T-junction repair; the same hole on the 8x8 grid, 0 of 79.
 try{
  const bad=Math.max(0,flipCount()-flip0);
  if(bad){
   try{window.edApi.undo()}catch(e){}
   say('الشبكة دي خشنة على الفتحة دي: '+bad+' مثلث بيطلع مقلوب. قسّم الشبكة مرة (تقسيم) وبعدين اعمل الفتحة');
   return false;
  }
 }catch(e){}
 return {segments:S,loops:L,rings:rings.length-1,radius:+rad.toFixed(4)};
}
try{window.__holeTool=ringHole}catch(e){}
// ---- a join that loses faces is refused ----
// Measured: joining a plane that has a hole in it into another object reported 33 vertices and 32
// triangles, both correct, and turned the plane's twelve quads into a single 16-sided face with 25
// orphan vertices. The numbers a join reports are about vertices and triangles, so nothing in the old
// path could notice the faces going. The parts' faces are counted before, the result's after, and a
// drop puts the old geometry and the removed objects back, with a sentence.
{const _join0=joinObjects;
 const _facesOf=o=>{
  try{
   const ms=[];
   o.traverse(x=>{if(x.isMesh&&!x.userData.shadow&&x.geometry&&x.geometry.attributes&&x.geometry.attributes.position&&x.geometry.attributes.position.count)ms.push(x)});
   if(!ms.length)return 0;
   const c=buildCore(ms);
   return c&&c.F?c.F.length:0;
  }catch(e){return 0}
 };
 GLOB.joinObjects=function(tol,list,target){
  let parts=(Array.isArray(list)?list.slice():[]);
  if(!parts.length){try{parts=(typeof opsGroup==='function'?opsGroup():[]).slice()}catch(e){}}
  parts=parts.filter(o=>o&&o.isObject3D&&o.visible&&!o.userData.light);
  if(parts.length<2)return _join0.apply(this,arguments);
  let want=0;
  parts.forEach(o=>{want+=_facesOf(o)});
  let A=(target&&parts.indexOf(target)>=0)?target:null;
  if(!A){try{if(typeof sel!=='undefined'&&sel&&parts.indexOf(sel)>=0)A=sel}catch(e){}}
  if(!A)A=parts[0];
  let mesh=null;
  try{A.traverse(x=>{if(!mesh&&x.isMesh&&!x.userData.shadow&&x.geometry&&x.geometry.attributes.position)mesh=x})}catch(e){}
  if(!mesh||!want)return _join0.apply(this,arguments);
  const snap=mesh.geometry.clone();
  const kept=parts.filter(o=>o!==A).map(o=>({o,p:o.parent,ix:o.parent?o.parent.children.indexOf(o):-1,ii:items.indexOf(o)}));
  const r=_join0.apply(this,arguments);
  if(!r)return r;
  const got=_facesOf(A);
  if(got<want){
   try{mesh.geometry.dispose()}catch(e){}
   mesh.geometry=snap;
   kept.forEach(k=>{
    if(!k.o.parent&&k.p){try{k.p.add(k.o)}catch(e){}}
    if(items.indexOf(k.o)<0&&k.ii>=0){try{items.splice(Math.min(k.ii,items.length),0,k.o)}catch(e){}}
   });
   try{if(typeof select==='function')select(A)}catch(e){}
   try{if(window.toast)toast('الضم ده بياكل وشوش ('+want+' وش قبل، '+got+' بعده)، اترجع زي ما كان')}catch(e){}
   return null;
  }
  return r;
 };
}
/* what a tap at a point would land on, without selecting anything: the same three pickers the editor's
   own tap uses, plus the surface the face belongs to. Read-only - the selection counts it reports are
   the ones already there, so a measurement never disturbs the state it is measuring. */
function pickAt(x,y){
 if(!core)return null;
 const v=pickVertex(x,y), e=pickEdge(x,y), f=pickFace(x,y);
 let sfc=null; if(f>=0){ try{ sfc=surfaceFaces(f,surfDeg()) }catch(err){ sfc=null } }
 return {mode,v,e,f,surface:sfc,sel:{v:selV.size,e:selE.size,f:selF.size}};
}
/* one voice for a tool that cannot act. The editor's own bar has window.toast, the page may only have
   alert, and a caller with neither still gets a console line - but the user never gets nothing. */
function say(msg){
 try{if(window.toast){window.toast(msg);return true}}catch(e){}
 try{if(window.alert){window.alert(msg);return true}}catch(e){}
 try{console.warn('[ed] '+msg)}catch(e){}
 return false;
}
try{window.__edSay=say}catch(e){}
/* تقليل الوشوش (decimate): dissolve every group of faces that sit on (nearly) the same plane into one
   face, which is Blender's Decimate in its Planar mode. The angle is how far off the plane a face may
   sit before it counts as a different plane. Returns how many faces went away. */
function decimateSel(angleDeg){
 if(!core)return 0;
 const a=Math.max(0,Math.min(89,(angleDeg===undefined||angleDeg===null)?5:+angleDeg||0));
 const f0=core.F.length;
 let ok=false;try{ok=dissolveFaces(Math.cos(a*Math.PI/180))}catch(e){ok=false}
 const f1=core.F.length;
 return ok&&f1<f0?(f0-f1):0;
}
/* the shell's gizmo moves a selection along an axis; every selected vertex moves by the same world
   delta, written back once at the end of the drag. begin/final keep one history step per gesture. */
function moveSelBy(dx,dy,dz,final){
 if(!core||!on)return 0;
 if(!window.__edMoveBusy){window.__edMoveBusy=1;try{hist.hold=true}catch(e){}}
 const idx=new Set();
 selV.forEach(i=>idx.add(i));
 selE.forEach(ei=>{const E=core.E[ei];if(E){idx.add(E.a);idx.add(E.b)}});
 selF.forEach(fi=>{const l=core.loopOf?core.loopOf(fi):null;if(l)l.forEach(i=>idx.add(i))});
 if(idx.size){
  const d=new THREE.Vector3(dx||0,dy||0,dz||0);
  idx.forEach(i=>{const v=core.V[i];if(v&&v.p)v.p.add(d)});
  try{syncGeom([...idx],!!final)}catch(e){}
  window.__edMoves=(window.__edMoves||0)+1;
  try{paintSel();hud()}catch(e){}
 }
 if(final){window.__edMoveBusy=0;try{hist.hold=false;histCommit()}catch(e){}}
 return idx.size;
}
window.edApi={pickAt,topo:topoAudit,
 // the selection gestures, for the strip's own selection bar: two arm a drag, two act at once
 selArm:(k)=>{selArm(k);return selTool},selArmed:()=>selTool,
 // step 2: normals, flip, sharp, seam
 // false makes the point and edge picks scan the whole body again, so a test can time the two paths
 pickIdx:(v)=>{pickIdxOff=v===false;return {indexed:!pickIdxOff};},
 // earcut: a face's outline cut into triangles, for the faces the quad grid cannot fill
 tri:(pts,n)=>ecTri(pts,n),faceRing:(fi)=>{if(!core)return null;const l=loopVerts(fi);if(!l)return null;return l.map(i=>core.V[i].p.clone())},faceNormal:(fi)=>core&&core.F[fi]?core.F[fi].n.clone():null,
 // manifold-3d: the solid check the export runs, and the boolean the selection will use
 solid:(ms)=>mfSolid(ms),bool:(op,a,b)=>mfBool(op,a,b),mf:()=>mfReady(),
 boolDo:(op,t)=>mfApply(op,t),
 boolArm:(op)=>{boolArm=(boolArm===op?null:op);return boolArm;},boolArmed:()=>boolArm,
 // where a tap's milliseconds go: the four stages of pickAt, timed on the same point
 pickParts:(x,y)=>{const t=()=>performance.now();let t0=t();const v=pickVertex(x,y);const t1=t();
  const e=pickEdge(x,y);const t2=t();const f=pickFace(x,y);const t3=t();
  let sfc=null;if(f>=0){try{sfc=surfaceFaces(f,surfDeg())}catch(err){sfc=null}}const t4=t();
  return {v:+(t1-t0).toFixed(2),e:+(t2-t1).toFixed(2),f:+(t3-t2).toFixed(2),surface:+(t4-t3).toFixed(2),
   all:+(t4-t0).toFixed(2),hits:{v,e,f},faces:sfc?sfc.length:0}}, 
 // the two raycast paths, so a test can time them on the same body: false puts three's own back
 rayBvh:(v)=>{if(!BVH||!RAWRAYCAST)return null;const use=v!==false;
  THREE.Mesh.prototype.raycast=use?BVH.acceleratedRaycast:RAWRAYCAST;
  if(!use&&core)core.meshes.forEach(m=>{try{m.geometry.boundsTree=null}catch(e){}});
  return {bvh:THREE.Mesh.prototype.raycast===BVH.acceleratedRaycast}},
 normals:normalsToggle,normalsOn:normalsShown,flip:flipSel,sharp:markSharp,seam:markSeam,grid:gridFillSel,
 marks:()=>({sharp:sharps.size,seam:seams.size}),
 selLinked,selInverse,selKind:()=>selKindNow(),
 selBox:(r,add,k)=>selApplyBox(r,add===true,k||selKindNow()),
 selCircle:(cx,cy,rad,add,k)=>selApplyCircle(cx,cy,rad,add===true,k||selKindNow()),
 selCounts:()=>({v:selV.size,e:selE.size,f:selF.size}),
 selClear:()=>{selV.clear();selE.clear();selF.clear();paintSel();hud();return true},
 auto:(v)=>{selAuto=v!==false;try{if(auEl)auEl.classList.toggle('on',selAuto)}catch(e){};
  if(selAuto){selV.clear();selE.clear();selF.clear();paintSel();hud()}else hideSelMenu();return selAuto},enter,exit,showTool,leaveTool,moveSel:moveSelBy,decimate:decimateSel,
 // the pivot hook: set a point to scale (and rotate) about, or null to go back to the selection's
 // own centre. getPivot answers what is set now, as an array, or null.
 // arm a handle from outside: the tool name and the handle's own elements live in this closure, and the
 // elements stay display:none and 0x0 until a menu entry arms them, so nothing on the lab's side could
 // measure a gesture. These are the same calls the face menu's scale entry makes.
 hndArm:(t)=>{const k=(t==='scale'||t==='bevel'||t==='inset'||t==='extrude')?t:null;if(!k||!on||!core)return false;
  hndTool=k;hndPend=k;
  try{hist.hold=true}catch(e){}
  try{if(k==='scale'){pSet('hndscale',1);pSync();edNumShow('hndscale');edNumPaint()}}catch(e){}
  try{refreshOverlay()}catch(e){}
  try{if(k==='scale')hndScaleBegin()}catch(e){}
  return {tool:hndTool,armed:true}},
 setPivot:(v)=>{pivotOverride=v?(v.isVector3?v.clone():(Array.isArray(v)?new THREE.Vector3(+v[0]||0,+v[1]||0,+v[2]||0):new THREE.Vector3(+v.x||0,+v.y||0,+v.z||0))):null;return pivotOverride?pivotOverride.toArray():null},
 getPivot:()=>pivotOverride?pivotOverride.toArray():null,isOn:()=>on,surf:surfaceFaces,surfdeg:surfDeg,lastSurf:()=>lastSurf,mark:surfMark,knife:knifeCut,knifepath:knifePath,kpts:()=>kpPts.map(p=>p.map(v=>+v.toFixed(4))),karm:(v)=>{if(v===true){kpArm=true;kpPts=[];kpPaint()}else if(v===false)kpOff();return {arm:kpArm,n:kpPts.length}},spin:spinSel,cur:()=>obj,mode:()=>mode,setMode,tapAt,extrude:extrudeSel,extrudeslide:extrudeSlide,extrudenorm:extrudeNormalSel,extrudeindiv:extrudeIndivSel,inset:insetSel,subdivide:subdivideSel,bridge:bridgeSel,symmetrize:symmetrizeSel,inseteach:insetEach,insetregion:insetRegion,holeauto:holeSel,merge:mergeByDistance,shade:shadeSel,weld:weldTJunctions,crease:creaseSel,del:deleteSel,dissolve:dissolveFaces,fill:fillSel,insetslide:insetSlide,slidepx:(t,dx,dy)=>edSlideFromPixels(t,dx,dy),slidebegin:(t)=>edSlideBegin(t),bevel:bevelSel,loopcut:loopCutSel,loopslide:loopSlide,lock:(a)=>{lockAxis=a||null;paintBar();return lockAxis},lockAxis:()=>lockAxis,screen:()=>core?core.V.map(v=>{const s=scr(v.p);return [Math.round(s.x),Math.round(s.y)]}):[],pts:()=>selVerts().map(i=>({i,p:core.V[i].p.toArray().map(v=>+v.toFixed(3))})),moves:()=>window.__edMoves||0,tj:()=>{if(!core)return 0;let n=0;const ab=new THREE.Vector3(),ap=new THREE.Vector3();core.E.forEach(e=>{const A=core.V[e.a].p,B=core.V[e.b].p;ab.subVectors(B,A);const L2=ab.lengthSq();if(L2<1e-12)return;core.V.forEach((v,i)=>{if(i===e.a||i===e.b)return;const t=ap.subVectors(v.p,A).dot(ab)/L2;if(t<=.02||t>=.98)return;const q=A.clone().addScaledVector(ab,t);if(q.distanceTo(v.p)<1.5e-3)n++})});return n},dragpx:()=>({loop:(lcSnap&&lcSnap.px)||0,inset:(inSnap&&inSnap.px)||0}),faces:()=>core?core.F.map((f,i)=>({i,n:f.n.toArray().map(v=>+v.toFixed(2))})):[],fcent:()=>core?core.F.map(F=>{const c=new THREE.Vector3();let k=0;F.t.forEach(ti=>core.T[ti].v.forEach(vi=>{c.add(core.V[vi].p);k++}));return k?[+(c.x/k).toFixed(3),+(c.y/k).toFixed(3),+(c.z/k).toFixed(3)]:null}):[],selVset:(arr)=>{const L=(arr||[]).filter(i=>core&&core.V[i]);if(L.length&&mode!=='v')setMode('v');selV.clear();L.forEach(i=>selV.add(i));paintSel();hud();return selV.size},selFset:(arr)=>{const L=(arr||[]).filter(i=>core&&core.F[i]);if(L.length&&mode!=='f')setMode('f');selF.clear();L.forEach(i=>selF.add(i));paintSel();hud();return selF.size},selEset:(arr)=>{const L=(arr||[]).filter(i=>core&&core.E[i]);if(L.length&&mode!=='e')setMode('e');selE.clear();L.forEach(i=>selE.add(i));paintSel();hud();return selE.size},faceLoop:(fi)=>{if(!core)return null;const l=core.loopOf(fi);return l?l.slice():null},join:joinObjects,joinAudit:()=>window.__joinAudit||null,faceUnion:(fi)=>{if(!core||!core.F[fi])return null;return core.unionLoops(core.F[fi].t)},mergeAudit:()=>{window.__mergeAudit=[];return true},merged:()=>window.__mergeAudit||[],cageSrc:()=>{if(!core)return null;const out=[];core.meshes.forEach(m=>{const rr=(m.userData&&m.userData.edCage&&m.userData.edCage.rings)||[];rr.forEach((x,i)=>{if(x&&x.src)out.push({ring:i,n:x.v.length,src:x.src.length})})});return out},faceLoops:()=>core?core.F.map((f,i)=>core.loopOf(i)||[]):[],selFaces:()=>[...selF],selStat:()=>{if(!core||!selF.size)return null;let area=0;const ed=new Set();const A=new THREE.Vector3(),B=new THREE.Vector3(),C=new THREE.Vector3(),m=obj&&obj.matrixWorld;
 selF.forEach(fi=>{const F=core.F[fi];if(!F)return;F.t.forEach(ti=>{const v=core.T[ti].v;A.copy(core.V[v[0]].p);B.copy(core.V[v[1]].p);C.copy(core.V[v[2]].p);if(m){A.applyMatrix4(m);B.applyMatrix4(m);C.applyMatrix4(m)}B.sub(A);C.sub(A);area+=B.cross(C).length()/2});
  const l=core.loopOf(fi);if(l&&l.length)for(let i=0;i<l.length;i++){const x=l[i],y=l[(i+1)%l.length];ed.add(x<y?x+'_'+y:y+'_'+x)}});
 return {faces:selF.size,area:area,edges:ed.size}},edges:()=>core?core.E.map(e=>({a:e.a,b:e.b,t:(e.t||[]).length,pa:core.V[e.a].p.toArray().map(v=>+v.toFixed(4)),pb:core.V[e.b].p.toArray().map(v=>+v.toFixed(4))})):[],state:()=>({on,mode,obj:obj&&obj.userData&&obj.userData.name,v:selV.size,e:selE.size,f:selF.size,V:core?core.V.length:0,E:core?core.E.length:0,F:core?core.F.length:0,T:core?core.T.length:0}),
 // the osh layer's own numbers, for the tests: edge face counts, twin symmetry, ring closure, and the
 // ring's area against the area of the triangles the face was built from
 osh:()=>core&&core.osh?{V:core.osh.V.length,E:core.osh.E.length,F:core.osh.F.length,HE:core.osh.HE.length,orphan:core.osh.orphan.length}:null,
 ring:(ei)=>{const r=loopRing(ei);return r?{n:r.edges.length,closed:r.closed}:null},
 orphans:()=>core&&core.osh?core.osh.orphan.slice():[],
 oshCheck:()=>{const o=core&&core.osh;if(!o)return null;
  const ef={1:0,2:0,3:0};o.E.forEach(e=>{const k=e.f1>=0?(e.extra?3:2):1;ef[k]=(ef[k]||0)+1});
  let twinOK=0,twinBad=0,boundary=0;
  o.HE.forEach((h,i)=>{if(h.twin<0){boundary++;return}const t=o.HE[h.twin];if(t&&t.twin===i)twinOK++;else twinBad++});
  let ringBad=0,areaMax=0;
  const P=i=>core.V[o.V[i].v].p;
  o.F.forEach((f,fi)=>{
   let h=f.h0;for(let i=0;i<f.v.length;i++){const H=o.HE[h];if(!H||H.f!==fi){h=-1;break}h=H.next}
   if(h!==f.h0)ringBad++;
   let h2=f.h0;for(let i=0;i<f.v.length;i++){const H=o.HE[h2];if(!H){h2=-1;break}h2=H.prev}
   if(h2!==f.h0)ringBad++;
   const n=f.v.length;let nx=0,ny=0,nz=0;
   for(let i=0;i<n;i++){const a=P(f.v[i]),b=P(f.v[(i+1)%n]);
    nx+=(a.y-b.y)*(a.z+b.z);ny+=(a.z-b.z)*(a.x+b.x);nz+=(a.x-b.x)*(a.y+b.y)}
   const pa=Math.sqrt(nx*nx+ny*ny+nz*nz)/2;
   let ta=0;core.F[f.tri].t.forEach(ti=>{const t=core.T[ti];
    const A=core.V[t.v[0]].p,B=core.V[t.v[1]].p,C=core.V[t.v[2]].p;
    ta+=new THREE.Vector3().subVectors(B,A).cross(new THREE.Vector3().subVectors(C,A)).length()/2});
   if(ta>1e-9)areaMax=Math.max(areaMax,Math.abs(pa-ta)/ta);
  });
  return {V:o.V.length,E:o.E.length,F:o.F.length,HE:o.HE.length,edgeFaces:ef,twinOK,twinBad,boundary,
   ringBad,areaMax:+areaMax.toFixed(6),orphan:o.orphan.length,euler:o.V.length-o.E.length+o.F.length};
 },restore:()=>{try{return histApply(hist.list[hist.i])}catch(e){return false}},
 // a guard outside this closure has to put the mesh back exactly where the op found it. restore()
 // answers the last *committed* snapshot, which is not the same thing: an op that came in through
 // edApi commits nothing before it runs, so restore() jumped back over an earlier cut and the user's
 // work disappeared. cap()/put() are that missing pair - take the state now, put it back later.
 cap:()=>{try{return histCap()}catch(e){return null}},put:(s)=>{try{return s?histApply(s):false}catch(e){return false}},clearSel,snap:(on_,fix)=>{if(on_!==undefined)snapOn=!!on_;if(fix!==undefined)snapFix=+fix||0;paintSnap();return {on:snapOn,step:snapStep()}},snapState:()=>({on:snapOn,fix:snapFix,step:snapStep(),last:window.__snapLast||null}),cursor:()=>({on:window.cur3.on,p:window.cur3.p.toArray().map(v=>+v.toFixed(3)),armed:curArm}),arm:(v)=>{curArm=!!v;paintCur();return curArm},place:(x,y)=>{const r=placeCursor(x,y);if(r)curArm=false;paintCur();return {ok:r,p:window.cur3.p.toArray().map(v=>+v.toFixed(3))}},moveNum:(d,a)=>moveNum(d,a),moveAxis:(a)=>{if(a)moveAxis=a;return moveAxis},proj:(p)=>{const q=new THREE.Vector3(p[0],p[1],p[2]).project(cam);const r=document.getElementById('c').getBoundingClientRect();return [(q.x*.5+.5)*r.width+r.left,(-q.y*.5+.5)*r.height+r.top]},hist:()=>({i:hist.i,n:hist.list.length}),undo:()=>histUndo(),redo:()=>histRedo(),soft:(v)=>{if(v&&typeof v==='object'){if(v.on!==undefined)SOFT.on=!!v.on;if(v.radius!==undefined)SOFT.radius=+v.radius||0;if(v.shape)SOFT.shape=v.shape}return {on:SOFT.on,radius:softRadius(),shape:SOFT.shape}},dragTest:(sx,sy,tx,ty)=>{if(!hitSel(sx,sy)||!startMove(sx,sy))return null;const md=dragMv;applyMove(tx,ty);const p=selVerts().map(i=>core.V[i].p.toArray().map(v=>+v.toFixed(3)));const l=window.__snapLast||null;
 const softP=(md.soft||[]).filter(s=>!s.sel).map(s=>({i:s.i,w:+s.w.toFixed(3),p:core.V[s.i].p.toArray().map(v=>+v.toFixed(3))}));
 const sv=(md.soft||[]).filter(s=>!s.sel).map(s=>s.i);
 try{syncGeom(sv.length?md.vs.concat(sv):md.vs,true)}catch(e){}
 dragMv=null;hist.hold=false;histCommit();softRing(null,0,false);
 return {p,last:l,soft:softP,softR:md.softR||0}}};
// keep the object's shading through edits: every op rebuilds the geometry (see reapplyShade)
['extrude','extrudeslide','inset','inseteach','insetregion','merge','weld','del','dissolve','insetslide','bevel','loopcut','loopslide','subdivide','fill'].forEach(k=>{
 const f=window.edApi[k];
 if(typeof f!=='function')return;
 // m27: an op reached through edApi is an op the toolstrip calls, and it used to change the mesh
 // without recording anything: subdivide from the strip left the top of the history where it found
 // it, so the next undo threw the cut away and looked like the drag had done it. The op commits here
 // now, which is the same thing the internal tile wrapper does one line below.
 window.edApi[k]=function(){const r=f.apply(this,arguments);try{histCommit()}catch(e){}if(r)reapplyShade();return r};
});
// every op that changes geometry records the state it lands in. The wrapper lives here, at the end
// of the closure, so no button can reach an op without passing through it.
{const wrap=(f,l)=>function(){const r=f.apply(this,arguments);try{histCommit()}catch(e){}return r};
 try{GLOB.extrudeSel=wrap(extrudeSel,'سحب')}catch(e){}
 try{GLOB.extrudeNormalSel=wrap(extrudeNormalSel,'سحب')}catch(e){}
 try{GLOB.extrudeIndivSel=wrap(extrudeIndivSel,'سحب')}catch(e){}
 try{GLOB.insetSel=wrap(insetSel,'إطار')}catch(e){}
 try{GLOB.insetEach=wrap(insetEach,'إطار')}catch(e){}
 try{GLOB.insetRegion=wrap(insetRegion,'إطار')}catch(e){}
 try{GLOB.insetSlide=wrap(insetSlide,'إطار')}catch(e){}
 try{GLOB.bevelSel=wrap(bevelSel,'شطف')}catch(e){}
 try{GLOB.loopCutSel=wrap(loopCutSel,'قطع')}catch(e){}
 try{GLOB.loopSlide=wrap(loopSlide,'قطع')}catch(e){}
 try{GLOB.subdivideSel=wrap(subdivideSel,'تقسيم')}catch(e){}
 try{GLOB.mergeByDistance=wrap(mergeByDistance,'دمج')}catch(e){}
 try{GLOB.weldTJunctions=wrap(weldTJunctions,'لحم')}catch(e){}
 try{GLOB.deleteSel=wrap(deleteSel,'مسح')}catch(e){}
 try{GLOB.dissolveFaces=wrap(dissolveFaces,'إزالة')}catch(e){}
 try{GLOB.fillSel=wrap(fillSel,'ملء')}catch(e){}
 try{GLOB.bridgeSel=wrap(bridgeSel,'وصل')}catch(e){}
 try{GLOB.symmetrizeSel=wrap(symmetrizeSel,'تماثل')}catch(e){}
 try{GLOB.shadeSel=wrap(shadeSel,'سلّح')}catch(e){}
 try{GLOB.creaseSel=wrap(creaseSel,'طية')}catch(e){}
 try{GLOB.joinObjects=wrap(joinObjects,'جمع العناصر')}catch(e){}
 // ---- refuse instead of destroying: an op that leaves the topology layer empty, or leaves vertices
 // that no face owns, has wrecked the mesh. Measured on a flat plane: inset on a region with a hole
 // in it turned 12 quads into 3 faces (16, 16 and 8 sides) with 48 orphan vertices, and bevelling the
 // hole's own boundary edges turned the same 12 quads into one 16-sided face with 44 orphans. Both
 // returned success. The geometry is cloned before the op and put back when the result is broken, so
 // the user gets the mesh they had and a sentence instead of a wreck they cannot undo their way out of.
 const _geoSnap=()=>{try{return core?core.meshes.map(m=>({m,g:m.geometry.clone()})):null}catch(e){return null}};
 const _geoBack=s=>{if(!s)return;try{
  s.forEach(x=>{try{x.m.geometry.dispose()}catch(e){}x.m.geometry=x.g.clone()});
  core=buildCore(core.meshes);paintBase();paintSel();hud();}catch(e){}};
 // measured before and after, not in the absolute: a clean cylinder already carries two points the
 // osh layer counts as orphans (its caps are n-gons over a triangle fan, 48 of its 50 points are owned
 // by a face), so an absolute test refused every op on it - inset on one cap face said "breaks the
 // mesh" on a mesh nothing had touched. An op is a wreck when it makes the count WORSE than it found
 // it, which is the same rule the winding guard uses.
 const _oshNow=()=>{try{return (core&&core.osh)?{V:core.osh.V,orph:(core.osh.orphan?core.osh.orphan.length:0),F:(core.F?core.F.length:0)}:null}catch(e){return null}};
 const _worse=(b)=>{try{const a=_oshNow();if(!a||!a.F)return false;if(a.V===0)return true;
  return a.orph>(b?b.orph:0);}catch(e){return false}};
 const keep=(f,label)=>function(){
  const snap=_geoSnap();
  const b0=_oshNow();
  const r=f.apply(this,arguments);
  if(r&&_worse(b0)){
   _geoBack(snap);
   try{if(window.toast)toast(label+': العملية دي بتكسر الشبكة على الشكل الحالي، اترجعت زي ما كانت')}catch(e){}
   return false;
  }
  return r;
 };
 try{GLOB.insetSel=keep(insetSel,'إنسِت')}catch(e){}
 try{GLOB.insetEach=keep(insetEach,'إنسِت')}catch(e){}
 try{GLOB.insetRegion=keep(insetRegion,'إنسِت')}catch(e){}
 try{GLOB.bevelSel=keep(bevelSel,'شطف')}catch(e){}
 // a refusal the user cannot see is the same as a dead button: if bevel declined and said nothing,
 // say something
 try{
  const _bv=bevelSel;
  GLOB.bevelSel=function(){
   window.__toasted=false;
   const t=window.toast;
   window.toast=function(){window.__toasted=true;try{return t.apply(this,arguments)}catch(e){}};
   let r=false;
   try{r=_bv.apply(this,arguments)}finally{window.toast=t}
   if(!r&&!window.__toasted){try{if(window.toast)toast('الشطف مش ممكن على الاختيار ده')}catch(e){}}
   return r;
  };
 }catch(e){}
}
// long press on empty canvas opens إضافة in place, without reaching for the bottom tab, and anything
// added from there arrives selected with its strip open, so the next gesture is an edit.
// It goes through the same selection-to-strip path as a tap: select, then enter, never a second flow.
(function(){
 let lp=null,watch=null,swallow=false,swAt=0,place=null,placeT=0;
 // the object lands where the finger went down, not at the floor cursor: one rule, the press ray on the
 // ground plane y=0. Nothing to hit (a press above the horizon) keeps the app's own default spot.
 function ground(x,y){
  try{
   const cv=document.getElementById('c');if(!cv||!cam)return null;
   const r=cv.getBoundingClientRect();
   const nd=new THREE.Vector2(((x-r.left)/r.width)*2-1,-((y-r.top)/r.height)*2+1);
   const rc=new THREE.Raycaster();rc.setFromCamera(nd,cam);
   const hit=new THREE.Vector3();
   if(!rc.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),0),hit))return null;
   return {x:+hit.x.toFixed(4),z:+hit.z.toFixed(4)};
  }catch(e){return null}
 }
 // the add itself is untouched: the app reads the floor cursor for the spot, so the pressed point is
 // handed to it through that cursor for the one add after a hold, then put back exactly as it was.
 function withPlace(p,fn){
  let prev=null;
  try{if(window.cur3){prev={on:cur3.on,p:cur3.p.clone()};cur3.on=true;cur3.p.set(p.x,0,p.z)}}catch(e){prev=null}
  try{return fn()}finally{try{if(prev){cur3.on=prev.on;cur3.p.copy(prev.p)}}catch(e){}}
 }
 function addHook(){
  const wrap=(f)=>function(){if(place){const p=place;place=null;return withPlace(p,()=>f.apply(this,arguments))}return f.apply(this,arguments)};
  try{if(window.kkAct&&typeof window.kkAct['#add']==='function')window.kkAct['#add']=wrap(window.kkAct['#add'])}catch(e){}
  try{const b=document.getElementById('add');if(b&&typeof b.onclick==='function')b.onclick=wrap(b.onclick)}catch(e){}
 }
 addHook();setTimeout(addHook,1200);
 // the hold ends with a finger lift, and the editor would read that lift as a tap and open the body menu
 // on top of the panel it just opened. One tap is swallowed right after a hold fires, and a new touch clears it.
 const _tap=tapAt;
 GLOB.tapAt=function(){if(swallow){swallow=false;return}return _tap.apply(this,arguments)};
 function showAdd(){
  // already showing the add grid: leave it alone, a second click on the tool would collapse it
  try{const sh=document.getElementById('rs-sheet');
   if(sh&&+sh.dataset.s>0&&Array.from(document.querySelectorAll('#rs-grid button')).some(b=>(b.textContent||'').trim()==='مكعب'))return true}catch(e){}
  const m=document.querySelector('#rs-modes button[data-k="create"]');
  if(m&&!m.classList.contains('on'))m.click();
  const b=Array.from(document.querySelectorAll('#rs-tabs button')).find(x=>(x.textContent||'').trim()==='إضافة');
  if(!b)return false;
  b.click();return true;
 }
 function listNow(){try{return window.items||items||null}catch(e){return null}}
 function watchAdds(){
  const n0=(listNow()||[]).length,t0=Date.now();
  if(watch)clearInterval(watch);
  watch=setInterval(()=>{
   const L=listNow();
   if(!L){clearInterval(watch);watch=null;return}
   if(L.length>n0){
    const G=L[L.length-1];let n=0;
    try{G.traverse(x=>{if(x.isMesh&&!x.userData.shadow)n++})}catch(e){}
    if(n){
     clearInterval(watch);watch=null;
     try{if(on)exit()}catch(e){}
     try{if(window.edApi&&window.edApi.enter)window.edApi.enter(G)}catch(e){}
     // the panel gives the canvas back once the object is in, the same way the shape path leaves it
     try{if(window.rsShell&&rsShell.setState)rsShell.setState(0)}catch(e){}
     return;
    }
   }
   // the panel went away without an add: the pressed spot must not wait for some later add
   try{const sh=document.getElementById('rs-sheet');if(sh&&sh.dataset.s==='0'){place=null;clearInterval(watch);watch=null;return}}catch(e){}
   if(Date.now()-t0>12000){clearInterval(watch);watch=null}
  },120);
 }
 function overStuff(x,y){
  try{
   const cv=document.getElementById('c');if(!cv||!cam)return false;
   const r=cv.getBoundingClientRect();
   const nd=new THREE.Vector2(((x-r.left)/r.width)*2-1,-((y-r.top)/r.height)*2+1);
   const rc=new THREE.Raycaster();rc.setFromCamera(nd,cam);
   const list=[];(listNow()||[]).forEach(g=>{if(g&&g.visible!==false)g.traverse(o=>{if(o.isMesh&&!o.userData.shadow)list.push(o)})});
   if(!list.length)return false;
   return rc.intersectObjects(list,false).length>0;
  }catch(e){return false}
 }
 window.addEventListener('pointerdown',e=>{
  if(swallow&&Date.now()-swAt>120)swallow=false;
  if(!on)return;
  if(e.target&&e.target.closest&&e.target.closest('#ed-bar,#ed-hnd,#rs,#rs-tabs,#rs-modes,#rs-sheet,#ed-selm,#bot'))return;
  let hit=false;
  try{hit=hitSel(e.clientX,e.clientY)}catch(err){hit=false}
  if(hit)return;
  if(overStuff(e.clientX,e.clientY))return;
  const o={x:e.clientX,y:e.clientY,id:e.pointerId,gp:ground(e.clientX,e.clientY)};
  o.t=setTimeout(()=>{lp=null;swallow=true;swAt=Date.now();
   if(o.gp){place=o.gp;placeT=Date.now();setTimeout(()=>{if(place&&Date.now()-placeT>=29000)place=null},30000)}
   try{if(showAdd())watchAdds()}catch(err){}},560);
  lp=o;
 },true);
 window.addEventListener('pointermove',e=>{
  if(!lp||e.pointerId!==lp.id)return;
  if(Math.hypot(e.clientX-lp.x,e.clientY-lp.y)>8){clearTimeout(lp.t);lp=null}
 },true);
 const off=()=>{if(lp){clearTimeout(lp.t);lp=null}};
 window.addEventListener('pointerup',off,true);
 window.addEventListener('pointercancel',off,true);
})();
})();

// hidden hooks the sheet clicks. They live outside the edit-mode closure, so everything they use
// has to come through edApi: reaching for `on`, `obj` or the tools directly throws a
// ReferenceError out here, and an empty catch turns that into a button that does nothing at all.
const edFail=(where,e)=>{
 const msg='محرر الشبكة'+(where?' · '+where:'')+(e&&e.message?' — '+e.message:'');
 try{console.error('[ed]',msg,e)}catch(_){}
 try{if(window.rsToast)window.rsToast(msg);else if(window.alert)window.alert(msg)}catch(_){}
};
const edTarget=()=>{
 try{if(window.edApi&&edApi.isOn()){const o=edApi.cur();if(o)return o}}catch(e){edFail('الحالة',e)}
 // md-shell's selected() is private to that file, so read the scene selection directly
 try{if(typeof sel!=='undefined'&&sel&&sel.parent)return sel}catch(e){edFail('الاختيار',e)}
 return null;
};
const edHook=(id,label,fn)=>{
 try{
  const b=document.createElement('button');b.id=id;b.style.display='none';
  const act=()=>{
   try{
    const o=edTarget();
    if(!o){if(window.alert)alert('ضيف مجسم الأول وبعدين اختاره من المشهد');return}
    if(!edApi.isOn())edApi.enter(o);
    fn();
    try{if(window.opsApi)window.opsApi.commit()}catch(e){}
   }catch(e){edFail(label,e)}
  };
  b.onclick=act;
  if(window.kkAct)window.kkAct['#'+id]=act;
  document.body.appendChild(b);
 }catch(e){edFail(label+' · زر',e)}
};
const edNeed=(what,msg)=>{const st=edApi.state();if(!st[what]){if(window.alert)alert(msg);return false}return true};
edHook('loopcut','حلقة',()=>{if(!edNeed('e','اختار ضلع الأول (وضع الضلع) وبعدها حلقة'))return;edApi.loopcut()});
edHook('inset','إنسِت',()=>{if(!edNeed('f','اختار وش (وضع الوش) وبعدين إنسِت'))return;edApi.inset()});
edHook('insetregion','إنسِت منطقة',()=>{if(!edNeed('f','اختار وش أو أكتر (وضع الوش) وبعدين إنسِت'))return;edApi.insetregion()});
edHook('inseteach','إنسِت فردي',()=>{if(!edNeed('f','اختار وش (وضع الوش) وبعدين إنسِت فردي'))return;edApi.inseteach()});
edHook('merge','دمج',()=>{const n=edApi.merge();if(!n&&window.alert)alert('مفيش نقط قريبة تندمج')});
edHook('delfaces','حذف أوش',()=>{if(!edNeed('f','اختار وش الأول (وضع الوش)'))return;edApi.del('f')});
edHook('dissolve','دوبان',()=>{edApi.dissolve()});
edHook('subdivide','تقسيم',()=>{const n=edApi.subdivide();if(!n&&window.alert)alert('اختار ضلع أو وش الأول')});
edHook('weld','لحام',()=>{const n=edApi.weld();if(!n&&window.alert)alert('مفيش نقط واقفة في نص ضلع محتاجة لحام')});
edHook('shsmooth','تنعيم',()=>edApi.shade('smooth'));
edHook('shflat','تسطيح',()=>edApi.shade('flat'));
edHook('shauto','تنعيم تلقائي',()=>edApi.shade('auto'));
 // the hook lives outside the editor's own scope, so it asks edApi for the selection: reaching for
 // selF here threw a ReferenceError and the button did nothing at all
 edHook('shsmoothsel','نعّم للمحدد',()=>{const st=edApi.state();if(!st.f){if(window.alert)alert('اختار أوجه الأول (وضع الوجه) وبعدين نعّم للمحدد');return false}const r=edApi.shade('sel');try{if(r&&window.rsToast)window.rsToast('نعّم للمحدد · '+st.f+' أوجه')}catch(e){}return r});

// ---- cage debug view: draw the polygon cage the subdivision surface reads -------------------
// Every stored ring (m.userData.edCage.rings) is drawn as a closed line in the mesh's own space,
// one colour per ring, and each ring is measured: a repeated vertex, a zero-length edge, a collinear
// corner, a ring that crosses itself, its area and how far it leaves one plane. Tapping a row
// isolates that ring and prints its points, so a spike in the surface can be traced to the ring that
// owns it instead of guessed at. Tap "وجوه" to show it, tap a row to pick a ring.
(function(){
 if(window.cageDbg)return;
 const PAL=[];for(let i=0;i<24;i++)PAL.push(new THREE.Color().setHSL((i*0.6180339887)%1,.85,.62));
 const S={on:false,obj:null,group:null,stats:[],sel:-1,lines:[],box:null,panel:null};
 const target=()=>{try{const o=window.edApi&&edApi.cur&&edApi.cur();if(o)return o}catch(e){}
  try{if(window.items&&items.length)return items[items.length-1]}catch(e){}return null};
 const meshOf=o=>{let m=null;if(!o)return null;o.traverse(x=>{if(!m&&x.isMesh&&!x.userData.shadow&&x.geometry&&x.geometry.attributes.position)m=x});return m};
 const segX=(a,b,c,d)=>{const o=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
  const d1=o(a,b,c),d2=o(a,b,d),d3=o(c,d,a),d4=o(c,d,b);
  return ((d1>0&&d2<0)||(d1<0&&d2>0))&&((d3>0&&d4<0)||(d3<0&&d4>0))};
 function stats(ring){
  const v=ring.v||[],n=v.length,P=v.map(q=>new THREE.Vector3(q[0],q[1],q[2]));
  let rep=0,degen=0,col=0,self=0;
  for(let i=0;i<n;i++){
   const a=P[i],b=P[(i+1)%n];
   if(a.distanceTo(b)<1e-6)degen++;
   for(let j=i+1;j<n;j++)if(a.distanceTo(P[j])<1e-6)rep++;
  }
  for(let i=0;i<n;i++){
   const A=P[(i-1+n)%n],B=P[i],C=P[(i+1)%n];
   const ac=C.clone().sub(A),L=ac.length();if(L<1e-9)continue;
   const t=B.clone().sub(A).dot(ac)/(L*L);
   if(t<=1e-3||t>=1-1e-3)continue;
   if(B.clone().sub(A).addScaledVector(ac,-t).length()<1e-5)col++;
  }
  let nx=0,ny=0,nz=0;
  for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n];
   nx+=(a.y-b.y)*(a.z+b.z);ny+=(a.z-b.z)*(a.x+b.x);nz+=(a.x-b.x)*(a.y+b.y)}
  const N=new THREE.Vector3(nx,ny,nz),area=N.length()/2;
  let dev=0;const nn=N.clone().normalize();
  if(n>=3){for(const p of P)dev=Math.max(dev,Math.abs(p.clone().sub(P[0]).dot(nn)));
   const u=new THREE.Vector3(Math.abs(nn.x)>.9?0:1,Math.abs(nn.x)>.9?1:0,0).cross(nn).normalize();
   const w=new THREE.Vector3().crossVectors(nn,u);
   const p2=P.map(q=>{const d=q.clone().sub(P[0]);return [d.dot(u),d.dot(w)]});
   for(let i=0;i<n;i++)for(let j=i+2;j<n;j++){
    if(i===0&&j===n-1)continue;
    if(segX(p2[i],p2[(i+1)%n],p2[j],p2[(j+1)%n]))self++;
   }
  }
  return {n,rep,degen,col,self,area:+area.toFixed(4),dev:+dev.toFixed(4),
   mat:ring.mat===undefined?0:ring.mat,pts:v};
 }
 function clear(){
  if(S.group){try{S.group.parent&&S.group.parent.remove(S.group)}catch(e){}
   S.group.traverse(x=>{if(x.geometry)x.geometry.dispose()});S.group=null}
  S.lines=[];S.stats=[];S.sel=-1;
 }
 function paint(only){
  if(!S.group)return;
  S.lines.forEach((L,i)=>{
   const c=PAL[i%PAL.length];
   L.material.color.copy(c);
   L.material.opacity=(only===undefined||only<0)?0.85:(i===only?1:0.12);
   L.material.transparent=true;L.material.needsUpdate=true;
  });
 }
 function build(){
  clear();
  const o=target();if(!o){return {ok:false,why:'مفيش مجسم'}}
  const m=meshOf(o);if(!m)return {ok:false,why:'مفيش شبكة'};
  const c=m.userData&&m.userData.edCage;
  if(!c||!c.rings||!c.rings.length)return {ok:false,why:'مفيش كيج محفوظ على المجسم'};
  S.obj=o;
  const g=new THREE.Group();g.name='cageDbg';m.add(g);S.group=g;
  c.rings.forEach((r,i)=>{
   const P=(r.v||[]).map(q=>new THREE.Vector3(q[0],q[1],q[2]));
   if(P.length<2)return;
   const pos=[];
   for(let k=0;k<P.length;k++){const a=P[k],b=P[(k+1)%P.length];pos.push(a.x,a.y,a.z,b.x,b.y,b.z)}
   const geo=new THREE.BufferGeometry();
   geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
   const mat=new THREE.LineBasicMaterial({color:PAL[i%PAL.length],transparent:true,opacity:0.85,depthTest:true});
   const L=new THREE.LineSegments(geo,mat);
   L.renderOrder=999;L.frustumCulled=false;
   g.add(L);S.lines.push(L);
  });
  S.stats=c.rings.map(stats);
  return {ok:true,rings:S.stats.length};
 }
 function rows(){
  if(!S.panel)return;
  const box=S.panel.querySelector('#cdrows');if(!box)return;
  box.innerHTML='';
  S.stats.forEach((s,i)=>{
   const bad=s.rep||s.self||s.degen;
   const d=document.createElement('div');
   d.style.cssText='display:flex;gap:5px;align-items:center;padding:2px 3px;border-radius:5px;cursor:pointer;'+
    (i===S.sel?'background:#2f3a52;':'');
   const sw=document.createElement('span');
   sw.style.cssText='width:9px;height:9px;border-radius:2px;flex:0 0 9px;background:#'+PAL[i%PAL.length].getHexString();
   const tx=document.createElement('span');
   tx.textContent='#'+i+' · '+s.n+'v'+(s.rep?' تكرار'+s.rep:'')+(s.self?' تقاطع'+s.self:'')+(s.degen?' صفر'+s.degen:'')+(s.col?' مسطح'+s.col:'');
   tx.style.cssText='flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:11px;'+(bad?'color:#ffb3b3':'color:#cfd6e6');
   d.appendChild(sw);d.appendChild(tx);
   d.onclick=()=>pickRing(i);
   box.appendChild(d);
  });
 }
 function info(txt){if(!S.panel)return;const e=S.panel.querySelector('#cdinfo');if(e)e.textContent=txt}
 function pickRing(i){
  S.sel=i;paint(i);rows();
  const s=S.stats[i];if(!s)return;
  const p=s.pts.slice(0,6).map(q=>'('+q.map(v=>+v.toFixed(2)).join(', ')+')').join(' ');
  info('#'+i+' · '+s.n+' رأس · مساحة '+s.area+' · خروج عن المستوى '+s.dev+
   (s.rep?' · تكرار '+s.rep:'')+(s.self?' · تقاطع '+s.self:'')+(s.degen?' · ضلع صفر '+s.degen:'')+
   (s.col?' · زاوية مسطحة '+s.col:'')+'\n'+p+(s.pts.length>6?' …':''));
 }
 function pickFace(fi){
  let loop=null;try{loop=edApi.faceLoop(fi)}catch(e){}
  if(!loop||!loop.length)return {ok:false,why:'مفيش وش'};
  let scrAll=null;try{scrAll=edApi.screen()}catch(e){}
  if(!scrAll)return {ok:false,why:'مفيش شاشة'};
  const want=loop.map(vi=>scrAll[vi]).filter(Boolean);
  if(!want.length)return {ok:false,why:'مفيش وش'};
  const o=target(),m=meshOf(o);if(!m)return {ok:false,why:'مفيش شبكة'};
  m.updateWorldMatrix(true,false);
  let best=-1,bestN=0;
  S.stats.forEach((s,i)=>{
   let hit=0;
   s.pts.forEach(q=>{
    const w=new THREE.Vector3(q[0],q[1],q[2]).applyMatrix4(m.matrixWorld);
    let p=null;try{p=scr(w)}catch(e){}
    if(!p)return;
    want.forEach(q2=>{if(Math.abs(p.x-q2.x)<3&&Math.abs(p.y-q2.y)<3)hit++});
   });
   if(hit>bestN){bestN=hit;best=i}
  });
  if(best>=0&&bestN>0){pickRing(best);return {ok:true,ring:best,hits:bestN}}
  return {ok:false,why:'مفيش كيج للوش ده'};
 }
 function ui(){
  if(S.panel)return;
  const b=document.createElement('button');
  b.id='cagedbgbtn';b.textContent='وجوه';
  b.style.cssText='position:fixed;left:8px;bottom:196px;z-index:7;background:#1b2130;color:#cfd6e6;border:1px solid #2a3550;border-radius:8px;padding:6px 8px;font-size:12px';
  b.onclick=()=>S.on?off():on();
  // a debug tool, not part of the screen: the tester found it, tapped it three times and read the mode
  // line, because a button called «وجوه» looks like the way into face mode. It stays out of the user's
  // way unless the link asks for it; window.cageDbg.on() still opens the panel in ?debug=1.
  // the shell's own stylesheet already hides #cagedbgbtn, so the debug switch has to win with !important
  try{b.style.setProperty('display',/[?&]debug=1(&|$)/.test(location.search)?'inline-block':'none','important')}catch(e){}
  document.body.appendChild(b);
  const d=document.createElement('div');
  d.id='cagedbg';d.style.cssText='display:none;position:fixed;left:8px;bottom:236px;z-index:7;background:#161b24ee;border:1px solid #2a3550;border-radius:10px;padding:6px;color:#dde;font-size:12px;width:198px;max-height:34vh;display:none;flex-direction:column;gap:4px';
  d.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center"><b>🕸️ الكيج</b><span id="cdcount">—</span></div>'+
   '<div id="cdrows" style="overflow:auto;max-height:32vh;display:flex;flex-direction:column;gap:1px"></div>'+
   '<div id="cdinfo" style="font-size:10px;color:#9fb0cc;white-space:pre-wrap;max-height:9vh;overflow:auto"></div>';
  document.body.appendChild(d);S.panel=d;
 }
 function on(){
  ui();
  // a selected mesh draws its own wireframe over everything, so clear it before showing the cage
  try{edApi.selFset([]);edApi.selEset([]);edApi.selVset([])}catch(e){}
  const r=build();
  if(!r.ok){info(r.why);S.panel.style.display='flex';S.on=true;return r}
  S.on=true;S.panel.style.display='flex';
  S.panel.querySelector('#cdcount').textContent=S.stats.length+' وجه';
  rows();paint();
  return r;
 }
 function off(){
  S.on=false;clear();
  if(S.panel)S.panel.style.display='none';
  return {ok:true};
 }
 window.cageDbg={on,off,toggle:()=>S.on?off():on(),
  rings:()=>S.stats.map((s,i)=>({i,n:s.n,rep:s.rep,self:s.self,degen:s.degen,col:s.col,area:s.area,dev:s.dev,mat:s.mat})),
  pick:pickRing,pickFace,dump:i=>S.stats[i]||null,isOn:()=>S.on,rebuild:()=>S.on?on():null};
 try{if(document.body)ui();else document.addEventListener('DOMContentLoaded',ui)}catch(e){}
})();
// ---- the public entry points get the same guard as the buttons ----
// window.edApi was built from the originals before the in-closure wrappers existed, so a call through
// the console could still reach an unguarded op. These wrap whatever edApi holds, at load, so both
// paths behave the same: an op that wrecks the mesh is undone and says so, and an op that refuses says
// why instead of doing nothing.
(function(){
 if(!window.edApi)return;
 try{if(window.__holeTool)window.edApi.hole=window.__holeTool}catch(e){}
 const _oshNow=function(){
  try{const s=window.edApi.state(),o=window.edApi.oshCheck();
   if(!s||!s.F)return null;
   return {V:(o?o.V:0),orph:(o&&o.orphan?o.orphan.length:0)};}catch(e){return null}
 };
 // worse than it found it, not worse in the absolute: see the note on keep() above
 const wreck=function(b){
  try{
   const a=_oshNow();
   if(!a)return false;
   if(a.V===0)return true;
   return a.orph>(b?b.orph:0);
  }catch(e){return false}
 };
 ['inset','inseteach','insetregion','bevel','subdivide','hole','holeauto'].forEach(function(k){
  const f=window.edApi[k];
  if(typeof f!=='function')return;
  window.edApi[k]=function(){
   let said=false;
   const t=window.toast;
   window.toast=function(){said=true;try{return t.apply(this,arguments)}catch(e){}};
   // subdivide answers to Blender's rule and is checked against it: every selected quad becomes
   // (cuts+1)^2 quads, so a full selection of sixteen quads comes out sixty-four, and every face of the
   // result is still four-sided. A count that does not match, or a face that is not a quad, is a wreck.
   let pre=null;
   if(k==='subdivide'){
    try{
     const st=window.edApi.state();
     const cuts=Math.max(1,Math.min(6,(window.SUBD_CUTS|0)||1));
     const sel=st.f||0;
     // the neighbours move too. A cut edge belongs to two faces, and the face on the far side is split
     // by Blender's own pattern (bmo_subdivide.cc, quad_1edge_split): numcuts+2 faces when the count is
     // odd, numcuts+1 when it is even. Counting only the selected face's cells is why this guard wanted
     // 9 faces on a cube where Blender's rule gives 17, and refused every real cut on a closed mesh.
     let neigh=0;
     try{
      const L=window.edApi.faceLoops();
      const sf=new Set(window.edApi.selFaces?window.edApi.selFaces():[]);
      const ekk=(a,b)=>a<b?a+'_'+b:b+'_'+a;
      const owner=new Map();
      L.forEach((l,fi)=>{for(let i=0;i<l.length;i++){const kk=ekk(l[i],l[(i+1)%l.length]);let arr=owner.get(kk);if(!arr){arr=[];owner.set(kk,arr)}arr.push(fi)}});
      const nb=new Set();
      sf.forEach(fi=>{const l=L[fi];if(!l)return;
       for(let i=0;i<l.length;i++){const kk=ekk(l[i],l[(i+1)%l.length]);
        (owner.get(kk)||[]).forEach(fj=>{if(!sf.has(fj))nb.add(fj)})}});
      neigh=nb.size;
     }catch(e){neigh=0}
     // m28: a face selection leaves the neighbours whole - one face each, with the new points on
     // their border - so they gain nothing. The chord patterns below only run for an edge selection,
     // and that is where numcuts+1/numcuts+2 comes from.
     const faceDriven=((st.f|0)>0)&&!((st.e|0)>0);
     const gain=faceDriven?0:((cuts%2)?cuts+1:cuts);
     // the count rule above was measured on a mesh made of quads. On a mesh that already carries a cut
     // the faces beside it are triangles, the split pattern differs, and the rule refused a correct cut:
     // measured on a 17-face cube with one cut (12 triangles, 5 quads), cutting one triangle came out
     // 21 faces with euler 2, no T-junction and no orphan while the rule wanted 26, and cutting all
     // sixteen came out 56 while the rule wanted 67. A refusal there is not free - it throws away a
     // valid cut - so the rule answers only where it was measured and wreck() guards everywhere else.
     let allQuad=true;
     try{
      const L3=window.edApi.faceLoops();
      const sf3=new Set(window.edApi.selFaces?window.edApi.selFaces():[]);
      const ekk3=(a,b)=>a<b?a+'_'+b:b+'_'+a;
      const owner3=new Map();
      L3.forEach((l,fi)=>{for(let i=0;i<l.length;i++){const kk=ekk3(l[i],l[(i+1)%l.length]);let a3=owner3.get(kk);if(!a3){a3=[];owner3.set(kk,a3)}a3.push(fi)}});
      const touched=new Set(sf3);
      sf3.forEach(fi=>{const l=L3[fi];if(!l)return;
       for(let i=0;i<l.length;i++){const kk=ekk3(l[i],l[(i+1)%l.length]);(owner3.get(kk)||[]).forEach(fj=>touched.add(fj))}});
      touched.forEach(fi=>{const l=L3[fi];if(!l||l.length!==4)allQuad=false});
     }catch(e){allQuad=false}
     if(faceDriven&&allQuad)pre={F:st.F,sel,cuts,neigh,exp:st.F-sel+sel*Math.pow(cuts+1,2)+neigh*gain};
     else if((st.e|0)>0){
      // an edge selection is not covered by the count rule. How many faces a cut face turns into depends
      // on how many of its own edges are cut - one cut edge of a quad gives numcuts+2 faces when the count
      // is odd, all four give (numcuts+1)^2 - and the rule was only ever measured on a face selection, so
      // it expected the mesh to keep every face it had. That refused every edge cut: one edge on a cube
      // came out 10 faces where the rule wanted 6, all twelve came out 24, and the user was told the cut
      // did not match Blender's rule while the mesh went back exactly as it was. What is checked here is
      // what a cut must never do: lose a face, open a closed surface, or change euler.
      let ob=null;try{ob=window.edApi.oshCheck()}catch(e){ob=null}
      pre={edge:true,F:st.F,boundary:(ob&&ob.boundary!==undefined)?ob.boundary:null,euler:(ob&&ob.euler!==undefined)?ob.euler:null};
     }
    }catch(e){pre=null}
   }
   let r=false;
   const b0=_oshNow();
   // the state this op is about to change, so a refusal can put back exactly this and nothing older
   const pre0=(function(){try{return window.edApi.cap?window.edApi.cap():null}catch(e){return null}})();
   try{r=f.apply(this,arguments)}finally{window.toast=t}
   if(r&&pre&&!window.__guardOff){
    try{
     const st=window.edApi.state(),o=window.edApi.oshCheck(),L=window.edApi.faceLoops();
     // not "every face is a quad": Blender's own pattern leaves triangles when the cut count is odd
     // ("if it's odd, the middle face is a quad, otherwise it's a triangle"), so that test refused
     // correct results on any odd count.
     let bad;
     if(pre.edge){
      const nb=(o&&o.boundary!==undefined)?o.boundary:null;
      bad=(st.F<=pre.F)||(pre.boundary===0&&nb!==null&&nb>0)||
          (pre.euler!==null&&o&&o.euler!==undefined&&o.euler!==pre.euler)||
          !!(o&&o.orphan&&o.orphan.length);
     }else bad=(st.F!==pre.exp)||(o&&o.orphan&&o.orphan.length);
     if(bad){
      // undo() needs a snapshot newer than the one it restores, and the op has not committed one yet,
      // so this branch used to say "اترجع زي ما كان" while the mesh stayed exactly as the op left it.
      // restore() answers the last committed snapshot, which after a cut made through edApi is older
      // than this op: it took the cut away with it. pre0 is the state the op actually found.
      try{window.__guardLog=(window.__guardLog||[]).concat([{k:k,exp:pre.exp,F:st.F,orph:(o&&o.orphan?o.orphan.length:0),pre0:!!pre0}])}catch(e){}
      try{if(pre0&&window.edApi.put)window.edApi.put(pre0);else if(window.edApi.restore)window.edApi.restore();else window.edApi.undo()}catch(e){}
      try{if(window.toast)window.toast(pre.edge
        ?'التقسيم خرج بشكل مش سليم ('+st.F+' وش، حدود '+((o&&o.boundary!==undefined)?o.boundary:'?')+'، قبل '+pre.F+' وش وحدود '+pre.boundary+')، اترجع زي ما كان'
        :'التقسيم مش مطابق لقاعدة البلندر ('+pre.exp+' وش متوقع، '+st.F+' طلع)، اترجع زي ما كان')}catch(e){}
      return false;
     }
    }catch(e){}
   }
   if(r&&wreck(b0)&&!window.__guardOff){
    try{if(pre0&&window.edApi.put)window.edApi.put(pre0);else window.edApi.undo()}catch(e){}
    try{if(window.toast)window.toast('العملية دي بتكسر الشبكة على الشكل الحالي، اترجعت زي ما كانت')}catch(e){}
    return false;
   }
   // The refusal names the mode instead of "not possible on this selection": the tester read that
   // sentence in vertex mode and could not tell the tool wanted a face. The op's own sentence (the alert)
   // says what it needs; this one says where the user is standing and what to do next.
   if(!r&&!said){
    try{
     const nm={v:'رؤوس',e:'أضلاع',f:'أوش'}[window.edApi.mode()]||'رؤوس';
     const lbl={inset:'الإنسِت',inseteach:'إنسِت لكل وش',insetregion:'إنسِت المنطقة',bevel:'الشطف',subdivide:'التقسيم',hole:'الفتحة',holeauto:'الفتحة'}[k]||'الأداة';
     const need=(k==='bevel')?'ضلع أو وش':'وش';
     const m2=(nm==='رؤوس')
      ?(lbl+' محتاج '+need+' مختار — إنت في وضع «رؤوس»، حوّل لوضع «وش» واختار وش')
      :(lbl+' مش لاقي '+need+' ينفّذ عليه في وضع «'+nm+'» — اختار '+need+' الأول');
     say(m2);
    }catch(e){}
   }
   // the snapshot: the ops are wrapped inside the closure so a button call commits one, but edApi holds
   // the unwrapped function, so anything coming in through edApi changed the mesh and left the history
   // with nothing to go back to. Measured: subdivide through edApi returned true and undo() then
   // answered false.
   if(r){try{histCommit()}catch(e){}}
   return r;
  };
 });
})();

/* the tools that could not act and said nothing. The shell calls edApi directly, so the sentence the
   old toolbar hook spoke never reached it: measured on the head of 2026-12-09, dissolve on one face
   returned true with the mesh unchanged and the selection gone, and merge/weld answered 0 with nothing
   on screen. A tool that cannot act now says why, in the guard's own voice. */
(function(){
 if(!window.edApi)return;
 /* this block sits outside the editor's closure, so it reaches the voice through the handle */
 const say=(typeof window.__edSay==='function')?window.__edSay:function(m){
  try{if(window.alert)window.alert(m);return true}catch(e){}
  try{console.warn('[ed] '+m)}catch(e){}return false};
 const why={
  dissolve:'حل الأوش محتاج وشين على نفس المستوى على الأقل — اللي مختاره مالوش جار يندمج فيه',
  decimate:'تقليل الوشوش محتاج وشين على نفس المستوى أو قريبين منه — مفيش حاجة تتقلل هنا',
  merge:'مفيش نقط قريبة تندمج في المسافة دي — قرّب المسافة أو اختار النقط اللي عايز تدمجها',
  weld:'مفيش نقط واقفة في نص ضلع محتاجة لحام'
 };
 Object.keys(why).forEach(function(k){
  const f=window.edApi[k];
  if(typeof f!=='function')return;
  window.edApi[k]=function(){
   const s0=(function(){try{return window.edApi.state()}catch(e){return null}})();
   // the op speaks for itself when it knows why it stopped ("اختار وش الأول"); only a silent refusal
   // needs this sentence, so the two never stack up on screen
   let said=false;
   const t=window.toast,al=window.alert;
   try{window.toast=function(){said=true;try{return t&&t.apply(this,arguments)}catch(e){}};
    window.alert=function(){said=true;try{return al&&al.apply(this,arguments)}catch(e){}}}catch(e){}
   let r=null;
   try{r=f.apply(this,arguments)}
   catch(e){try{window.toast=t;window.alert=al}catch(_){}say('الأداة وقعت: '+((e&&e.message)||e));return false}
   finally{try{window.toast=t;window.alert=al}catch(e){}}
   const s1=(function(){try{return window.edApi.state()}catch(e){return null}})();
   if(!r){if(!said)say(why[k]);return r}
   // a merge can move hidden duplicate corners and leave the topology the user sees exactly as it was
   if(k==='merge'&&s0&&s1&&s0.V===s1.V&&s0.F===s1.F)say('الدمج مالقاش نقط ظاهرة تتدمج — الشبكة زي ما هي');
   return r;
  };
 });
})();

// ---- one handle on the drawing loop ----
// The renderer, the camera and the draw function live in the page's own scope. The only published
// pieces are window.kkR(), window.kkCam() and window.draw; window.R, window.camera and window.controls
// are undefined, so anything outside this file that reaches for those fails silently or breaks the
// page. This is the one stable object instead: the perf module, screenshots and the tests ask it to
// draw instead of guessing at globals.
(function(){
 if(window.__kubeRender)return;
 const obj={
  get renderer(){try{return (window.kkR&&window.kkR())||null}catch(e){return null}},
  get camera(){try{return (window.kkCam&&window.kkCam())||null}catch(e){return null}},
  draw(){try{if(typeof window.draw!=='function')return false;window.draw();return true}catch(e){return false}},
  requestDraw(){return obj.draw()},
  // a skip policy the perf module can set: policy() === 'skip' means the next frame needs no paint
  policy:null,
  frame(){try{const f=obj.policy;if(typeof f==='function'&&f()==='skip')return 'skip'}catch(e){}
   obj.draw();return 'draw'}
 };
 window.__kubeRender=obj;
})();

// ---- the logical topology, for the UI ----
// The numbers the tools print (12V/20E/10F/20T) are the core's, not the geometry's attributes: a cube
// has 8 vertices in the core and 24 positions in its buffer, so a stats line built from the attributes
// would read 24/36/12 and be wrong. Read-only: while something is open in the editor it reports the
// core that is already built, and otherwise it builds the same face layer from the selected object
// without entering it and without writing anything to the scene.
let topoMemo={k:'',t:0,r:null};
window.__kubeTopo=function(){
 const zero={v:0,e:0,f:0,tris:0};
 try{
  const s=(window.edApi&&window.edApi.state)?window.edApi.state():null;
  if(s&&(s.V||s.E||s.F||s.T))return {v:s.V,e:s.E,f:s.F,tris:s.T};
  let o=null;
  try{o=(window.kvShell&&window.kvShell.sel&&window.kvShell.sel())||null}catch(e){o=null}
  if(!o)try{o=(typeof sel!=='undefined')?sel:null}catch(e){}
  if(!o)try{const L=(window.items||items);o=(L&&L.length)?L[L.length-1]:null}catch(e){}
  if(!o||!o.traverse)return zero;
  const ms=[];o.traverse(x=>{if(x.isMesh&&!(x.userData&&x.userData.shadow)&&x.geometry)ms.push(x)});
  if(!ms.length)return zero;
  let tris=0;
  ms.forEach(m=>{const g=m.geometry;const n=g.index?g.index.count:(g.attributes.position?g.attributes.position.count:0);tris+=n/3});
  if(tris>200000)return zero;
  const now=Date.now();
  const k=(o.uuid||'')+'|'+ms.length+'|'+tris;
  if(topoMemo.k===k&&now-topoMemo.t<200&&topoMemo.r)return topoMemo.r;
  const c=(window.__kubeTopoCore?window.__kubeTopoCore(ms,o):null);
  if(!c)return zero;
  const r={v:c.V.length,e:c.E.length,f:c.F.length,tris:c.T.length};
  topoMemo={k:k,t:now,r:r};
  return r;
 }catch(e){return zero}
};
