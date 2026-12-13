// LOD for heavy bodies: meshoptimizer's simplifier, one chain per mesh, swapped by how far it is.
//
// A body that is far away is drawn with the same triangles as one under the finger. On a phone that is
// the whole cost of the frame for something that covers a few hundred pixels. This builds two coarser
// index buffers per heavy mesh (half and a quarter of the triangles) and swaps them in by distance,
// measured in the mesh's own radius so a chair and a building behave the same.
//
// Nothing is simplified on the open path: the chain is built on idle, one mesh per slice, and the first
// frame the mesh is drawn with its own index. The simplifier is fetched only when a body is heavy
// enough to be worth it (vendor/meshopt_simplifier.js, meshoptimizer 1.3, 66 KB, once).
//
// Picking and edit mode are left alone: a swap clears the mesh's BVH, and no swap happens while the
// selection bar is up.
(function(){
'use strict';
if(window.KK_LOD)return;
const MIN_TRIS=4000;      // below this a chain costs more than it saves
const RATIO=[2.6,5.5];    // distance / radius at which the half and quarter levels take over
const FRAC=[0.5,0.25];
const TRACK=[];
let lib=null,asked=null,busy=false;

// the vendored build is an ES module (it ends with an export), so it comes in the way manifold does,
// with a dynamic import, not as a classic script
function ready(){
 if(lib)return Promise.resolve(lib);
 if(asked)return asked;
 const url=new URL('vendor/meshopt_simplifier.js?v=1.3.0',document.baseURI).href;
 asked=import(url).then(async mod=>{
  const M=mod&&(mod.MeshoptSimplifier||mod.default);
  if(!M||!M.supported)throw new Error('لا يوجد simplifier');
  await M.ready;
  lib=M;return lib;
 }).catch(e=>{asked=null;throw e});
 return asked;
}

// the app's own bindings: items and cam are top-level let, so they live in the script scope and not on
// window, and window.items is undefined however present the room is
function room(){try{if(typeof items!=='undefined'&&items&&items.length)return items}catch(e){}return null}
function camera(){try{if(typeof cam!=='undefined'&&cam)return cam}catch(e){}return null}

// the meshes worth a chain: everything the room draws, heavy enough to matter, with positions to read
function candidates(){
 const out=[];
 const items=room();
 if(!items)return out;
 items.forEach(it=>{try{it.traverse(x=>{
  if(!x.isMesh||!x.geometry||x.userData.shadow)return;
  const g=x.geometry,p=g.attributes&&g.attributes.position;
  if(!p)return;
  const n=g.index?g.index.count:p.count;
  if(n/3<MIN_TRIS)return;
  if(x.userData.lod)return;
  // a sculpt body's triangles are the ones the brush and the undo are written against
  if(x.userData.scl||(x.parent&&x.parent.userData&&x.parent.userData.scl))return;
  out.push(x);
 })}catch(e){}});
 return out;
}

function indexOf(g){
 const n=g.attributes.position.count;
 if(g.index)return new Uint32Array(g.index.array);
 const a=new Uint32Array(n);
 for(let i=0;i<n;i++)a[i]=i;
 return a;
}

function build(mesh){
 const M=lib;if(!M)return false;
 const g=mesh.geometry,pos=g.attributes.position.array;
 const idx=indexOf(g);
 const tris=idx.length/3;
 const levels=[];
 for(let i=0;i<FRAC.length;i++){
  const target=Math.max(3,Math.floor(tris*FRAC[i]/3)*3);
  if(target>=tris)continue;
  const t0=performance.now();
  // the stride is in floats in this build, not bytes: 12 reads four vertices past the end and the wasm
  // aborts with a bare Assertion failed. Three is the one value that works, and it was found by trying.
  const r=M.simplify(idx,pos,3,target,0.01,['LockBorder']);
  const out=r&&r[0];
  if(!out||!out.length)continue;
  levels.push({idx:out,tris:out.length/3,ms:+(performance.now()-t0).toFixed(1)});
 }
 if(!levels.length)return false;
 if(!g.boundingSphere)try{g.computeBoundingSphere()}catch(e){}
 const rec={mesh,full:idx,tris,levels,cur:0,radius:(g.boundingSphere&&g.boundingSphere.radius)||1};
 mesh.userData.lod=rec;
 TRACK.push(rec);
 return true;
}

function editing(){
 const b=document.getElementById('kk-selbar');
 return !!(b&&b.offsetParent!==null);
}

function want(rec){
 const cam=camera();if(!cam)return 0;
 const v=new THREE.Vector3();
 rec.mesh.getWorldPosition(v);
 const d=cam.position.distanceTo(v)/Math.max(0.001,rec.radius);
 if(d<RATIO[0])return 0;
 if(d<RATIO[1]&&rec.levels[0])return 1;
 if(rec.levels[1])return 2;
 return rec.levels[0]?1:0;
}

function swap(rec,lvl){
 const i=lvl===0?-1:lvl-1;
 if(rec.cur===lvl)return;
 const g=rec.mesh.geometry;
 const src=i<0?rec.full:rec.levels[i].idx;
 g.setIndex(new THREE.BufferAttribute(src.slice(),1));
 g.boundsTree=null;               // the tree describes the triangles that were there
 rec.cur=lvl;
}

function tick(){
 if(!TRACK.length)return;
 if(editing())return;
 TRACK.forEach(rec=>{
  try{
   const w=want(rec);
   if(w!==rec.cur)swap(rec,w);
  }catch(e){}
 });
}

let last=0;
function loop(t){
 if(t-last>250){last=t;tick()}
 requestAnimationFrame(loop);
}

// build on idle, one mesh per slice, only after the room has had time to settle
function idleBuild(){
 if(busy)return;
 const list=candidates();
 if(!list.length)return;
 busy=true;
 ready().then(()=>{
  let i=0;
  const slice=()=>{
   const t0=performance.now();
   while(i<list.length&&performance.now()-t0<8){build(list[i++])}
   if(i<list.length)requestAnimationFrame(slice);else busy=false;
  };
  slice();
 }).catch(()=>{busy=false});
}
function start(){
 idleBuild();
 requestAnimationFrame(loop);
 // the room is empty on open and fills later, so a body added after the first scan still gets a chain
 setInterval(()=>{if(!busy)idleBuild()},4000);
}
if(document.readyState==='complete')setTimeout(start,4000);
else addEventListener('load',()=>setTimeout(start,4000));

window.KK_LOD={
 // what the chain has, for the harness: triangles per level and which one each mesh is on
 stats(){
  return {meshes:TRACK.length,levels:TRACK.map(r=>({full:r.tris,levels:r.levels.map(l=>l.tris),ms:r.levels.map(l=>l.ms),cur:r.cur,radius:+r.radius.toFixed(3)}))};
 },
 // what the GPU is actually asked to draw right now, from the index buffers in place
 drawn(){
  let n=0;TRACK.forEach(r=>{try{n+=r.cur===0?r.tris:r.levels[r.cur-1].tris}catch(e){}});
  return n;
 },
 build:()=>idleBuild(),
 tick
};
})();
