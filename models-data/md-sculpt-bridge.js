// ===== النحت: a sculpt body as a kube object, and the bridge to kk sculpt's arrays =====
// kube owns the scene, the renderer, the camera, the save, the undo and the shell. This module owns the one
// thing kube does not have: a body whose vertices are made to move. It is written as a bridge on purpose.
//
// The body's type is userData.sculpt = 1 and its data is userData.scl. It is deliberately NOT
// userData.shape: that field is a parametric shape's name, and md-mdl reads it to decide whether the
// modelling panel, extrude and the segment rows belong on this object. A sculpt body leaves it empty.
//
// The data (userData.scl) is the shape kk sculpt works with:
//   base   Float32Array  the positions the layers sit on
//   layers [{n,d,v}]     each layer is a displacement per vertex; the body you see is base + every layer
//   mask   Float32Array  per vertex 0..1, a brush does not move a masked vertex
//   idx    Uint32Array   triangles
// The BufferGeometry's position attribute is the sum, kept in step after every stroke: kube's renderer,
// picking, materials and exporters read a normal THREE mesh, and nothing else in the app has to know a
// sculpt body exists.
//
// Winding: kube's faces are counter-clockwise seen from the side the normal points to (n = (B-A)x(C-A),
// buildCore), and kk sculpt computes its normals with the same cross product. One convention, so indices
// cross the bridge unchanged; a body imported from elsewhere is checked by its signed volume and flipped
// when it comes in inside out.
(function(){
"use strict";
if(window.Scl)return;
window.Scl=1;

const $=id=>document.getElementById(id);
const V3=(x,y,z)=>new THREE.Vector3(x,y,z);
const items=()=>window.opsItems?window.opsItems():[];
const furn=()=>window.kkFurn?window.kkFurn():null;

/* ---------- the shape ---------- */

// the body's positions: base + every visible layer, written into a target array
function dispInto(scl,target){
  const b=scl.base,n=b.length,t=target||new Float32Array(n);
  t.set(b);
  scl.layers.forEach(L=>{if(L.v===0)return;const d=L.d;for(let i=0;i<n;i++)t[i]+=d[i]});
  return t;
}
// the body's colours: the clay it is made of, pulled toward a cold blue where the mask covers it
function paintColours(scl,col){
  const m=scl.mask,n=col.length/3;
  for(let i=0;i<n;i++){
    const k=m?Math.min(1,m[i]):0;
    col[i*3]  =.80*(1-k)+.22*k;
    col[i*3+1]=.75*(1-k)+.34*k;
    col[i*3+2]=.68*(1-k)+.58*k;
  }
  return col;
}
function maskToColour(o){
  const scl=o&&o.userData&&o.userData.scl;if(!scl)return;
  const m=meshOf(o);if(!m)return;
  const a=m.geometry.attributes.color;if(!a)return;
  paintColours(scl,a.array);a.needsUpdate=true;
}
function meshOf(o){
  let m=null;
  try{o.traverse(x=>{if(!m&&x.isMesh&&x.geometry&&x.geometry.attributes&&x.geometry.attributes.position)m=x})}catch(e){}
  return m;
}
// vertex -> incident faces, vertex -> neighbours: what a brush needs to rebuild the normals of the
// vertices it touched and nothing else
function topo(scl){
  const idx=scl.idx,V=scl.base.length/3,F=idx.length/3;
  if(scl.__topo&&scl.__topo.V===V&&scl.__topo.F===F)return scl.__topo;
  const vfOff=new Uint32Array(V+1);
  for(let i=0;i<F*3;i++)vfOff[idx[i]+1]++;
  for(let i=0;i<V;i++)vfOff[i+1]+=vfOff[i];
  const vfIdx=new Uint32Array(F*3),fill=vfOff.slice(0,V);
  for(let i=0;i<F*3;i++)vfIdx[fill[idx[i]]++]=(i/3)|0;
  const cnt=new Uint32Array(V+1),st=new Int32Array(V).fill(-1);
  for(let v=0;v<V;v++){
    for(let j=vfOff[v];j<vfOff[v+1];j++){const f=vfIdx[j]*3;
      for(let k=0;k<3;k++){const w=idx[f+k];if(w!==v&&st[w]!==v){st[w]=v;cnt[v+1]++}}}
  }
  for(let i=0;i<V;i++)cnt[i+1]+=cnt[i];
  const nbrIdx=new Uint32Array(cnt[V]),cur=cnt.slice(0,V);
  for(let v=0;v<V;v++){
    for(let j=vfOff[v];j<vfOff[v+1];j++){const f=vfIdx[j]*3;
      for(let k=0;k<3;k++){const w=idx[f+k];if(w!==v&&st[w]!==v){st[w]=v;nbrIdx[cur[v]++]=w}}}
  }
  scl.__topo={V,F,vfOff,vfIdx,nbrOff:cnt,nbrIdx};
  return scl.__topo;
}
// normals for the vertices in `list` and their neighbours, from the faces that touch them
function normalsFor(scl,pos,nor,list,n){
  const T=topo(scl),idx=scl.idx;
  if(!scl.__mark||scl.__mark.length!==T.V){scl.__mark=new Uint32Array(T.V);scl.__markId=0}
  scl.__markId++;
  const todo=[],mark=scl.__mark,id=scl.__markId;
  for(let q=0;q<n;q++){
    const v=list[q];
    if(mark[v]!==id){mark[v]=id;todo.push(v)}
    for(let j=T.nbrOff[v];j<T.nbrOff[v+1];j++){const w=T.nbrIdx[j];if(mark[w]!==id){mark[w]=id;todo.push(w)}}
  }
  for(let q=0;q<todo.length;q++){
    const v=todo[q];let sx=0,sy=0,sz=0;
    for(let j=T.vfOff[v];j<T.vfOff[v+1];j++){
      const f=T.vfIdx[j]*3,a=idx[f]*3,b=idx[f+1]*3,c=idx[f+2]*3;
      const ux=pos[b]-pos[a],uy=pos[b+1]-pos[a+1],uz=pos[b+2]-pos[a+2];
      const vx=pos[c]-pos[a],vy=pos[c+1]-pos[a+1],vz=pos[c+2]-pos[a+2];
      sx+=uy*vz-uz*vy;sy+=uz*vx-ux*vz;sz+=ux*vy-uy*vx;
    }
    const l=Math.hypot(sx,sy,sz)||1;
    nor[v*3]=sx/l;nor[v*3+1]=sy/l;nor[v*3+2]=sz/l;
  }
}
function allNormals(scl,pos,nor){
  const V=pos.length/3,all=new Int32Array(V);
  for(let i=0;i<V;i++)all[i]=i;
  normalsFor(scl,pos,nor,all,V);
}

/* ---------- the object ---------- */

function build(o){
  const scl=o.userData.scl;
  const V=scl.base.length/3;
  const g=new THREE.BufferGeometry();
  const pos=new Float32Array(V*3);
  dispInto(scl,pos);
  const nor=new Float32Array(V*3);
  allNormals(scl,pos,nor);
  g.setAttribute("position",new THREE.BufferAttribute(pos,3));
  g.setAttribute("normal",new THREE.BufferAttribute(nor,3));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(scl.idx),1));
  g.computeBoundingSphere();g.computeBoundingBox();
  // the mask is a per-vertex number the brushes read. It is shown through the mesh's own vertex colours:
  // three draws those natively, so the body keeps kube's lighting and materials and needs no second pass
  // or a patched shader (a patched MeshStandardMaterial compiled to a program that never carried the
  // attribute - measured, 7 programs and not one with the varying).
  const mask=scl.mask&&scl.mask.length===V?new Float32Array(scl.mask):new Float32Array(V);
  scl.mask=mask;
  const col=new Float32Array(V*3);
  paintColours(scl,col);
  g.setAttribute("color",new THREE.BufferAttribute(col,3));
  const mat=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.78,metalness:0});
  const m=new THREE.Mesh(g,mat);
  m.castShadow=true;m.receiveShadow=true;
  // the viewport's solid mode swaps every mesh to a flat grey material (md-vmode's swap); a body that
  // carries its own colours - the mask lives in them - is left alone, the way a light's marker is
  m.userData.lit=1;
  o.add(m);
  // the history's baseline for this body: without it the first stroke would be the baseline and would have
  // no step to undo
  if(window.Hist){Hist.entry(posG(scl));Hist.entry(layG(scl,0))}
  return m;
}
// stable geometry-shaped wrappers, so Hist can measure the positions and a layer's displacement as two
// arrays of their own
function posG(scl){
  if(!scl.__posG){const m=meshOf(scl.__obj);scl.__posG={uuid:scl.uid+":pos",attributes:{position:{array:m?m.geometry.attributes.position.array:null,needsUpdate:false}}}}
  return scl.__posG;
}
function maskG(scl){
  if(!scl.__maskG)scl.__maskG={uuid:scl.uid+":mask",attributes:{position:{array:scl.mask,needsUpdate:false}}};
  return scl.__maskG;
}
function layG(scl,i){
  const L=scl.layers[i];if(!L)return null;
  if(!scl.__layG)scl.__layG=[];
  if(!scl.__layG[i])scl.__layG[i]={uuid:scl.uid+":d"+i,attributes:{position:{array:L.d,needsUpdate:false}}};
  return scl.__layG[i];
}
let uidN=0;
function makeScl(data,name){
  const scl={
    v:1,uid:"scl"+(++uidN)+"-"+Date.now().toString(36),
    base:data.base,idx:data.idx,
    layers:data.layers&&data.layers.length?data.layers:[{n:"طبقة ١",d:new Float32Array(data.base.length),v:1}],
    act:0,mask:data.mask||null
  };
  const G=new THREE.Group();
  G.userData={name:name||"منحوت",sc:1,sculpt:1,scl:scl};
  scl.__obj=G;
  const F=furn();if(F)F.add(G);
  items().push(G);
  build(G);
  // a body built while sculpt mode is on (a scene opened, an import, a new sphere) becomes the one the
  // hand sculpts: the old target is a body that is no longer in the scene
  if(ST.on){ST.obj=G;ST.mesh=meshOf(G)}
  if(window.select)select(G);
  if(window.opsApi)try{opsApi.resync()}catch(e){}
  if(ST.on&&ST.obj===G)shell(G,1);
  return G;
}

/* ---------- icosphere, the first body a sculpt workspace opens with ---------- */
function icosphere(level){
  const t=(1+Math.sqrt(5))/2;
  const p=[-1,t,0,1,t,0,-1,-t,0,1,-t,0,0,-1,t,0,1,t,0,-1,-t,0,1,-t,t,0,-1,t,0,1,-t,0,-1,-t,0,1];
  const f=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];
  let verts=new Float32Array(p.length);
  for(let i=0;i<p.length;i+=3){const l=Math.hypot(p[i],p[i+1],p[i+2]);verts[i]=p[i]/l;verts[i+1]=p[i+1]/l;verts[i+2]=p[i+2]/l}
  let faces=Uint32Array.from(f);
  // every level allocates room for the next one and leaves the tail empty, so the count is carried
  // separately: reading verts.length as the count at the next level starts the new vertices after the
  // empty slots and the body grows a ring of unused vertices every level
  let count=verts.length/3;
  for(let l=0;l<level;l++){
    const nv=count,nf=faces.length/3;
    const nverts=new Float32Array((nv+nf*2)*3);nverts.set(verts.subarray(0,nv*3));let cnt=nv;
    const cache=new Map();const nfaces=new Uint32Array(nf*12);
    const mid=(a,b)=>{
      const k=a<b?a*4000000+b:b*4000000+a;let m=cache.get(k);if(m!==undefined)return m;
      const x=verts[a*3]+verts[b*3],y=verts[a*3+1]+verts[b*3+1],z=verts[a*3+2]+verts[b*3+2];
      const ll=Math.hypot(x,y,z);
      nverts[cnt*3]=x/ll;nverts[cnt*3+1]=y/ll;nverts[cnt*3+2]=z/ll;cache.set(k,cnt);return cnt++;
    };
    let o=0;
    for(let i=0;i<nf;i++){
      const a=faces[i*3],b=faces[i*3+1],c=faces[i*3+2];
      const ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);
      nfaces[o++]=a;nfaces[o++]=ab;nfaces[o++]=ca;
      nfaces[o++]=b;nfaces[o++]=bc;nfaces[o++]=ab;
      nfaces[o++]=c;nfaces[o++]=ca;nfaces[o++]=bc;
      nfaces[o++]=ab;nfaces[o++]=bc;nfaces[o++]=ca;
    }
    verts=nverts;faces=nfaces;count=cnt;
  }
  return {base:verts.subarray(0,count*3),idx:faces};
}

/* ---------- winding: keep one convention across the bridge ---------- */
// signed volume of a closed body: positive when the triangles face out with kube's winding
function volume(pos,idx){
  let v=0;
  for(let i=0;i<idx.length;i+=3){
    const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
    v+=pos[a]*(pos[b+1]*pos[c+2]-pos[b+2]*pos[c+1])
      -pos[a+1]*(pos[b]*pos[c+2]-pos[b+2]*pos[c])
      +pos[a+2]*(pos[b]*pos[c+1]-pos[b+1]*pos[c]);
  }
  return v/6;
}
function flip(idx){
  const out=new Uint32Array(idx.length);
  for(let i=0;i<idx.length;i+=3){out[i]=idx[i];out[i+1]=idx[i+2];out[i+2]=idx[i+1]}
  return out;
}

/* ---------- the bridge's four functions ---------- */

// a kube object from a sculpt mesh: {pos, idx} in the object's own space
function sclToObj(mesh,name,opts){
  opts=opts||{};
  const pos=mesh.pos instanceof Float32Array?mesh.pos:Float32Array.from(mesh.pos);
  let idx=mesh.idx instanceof Uint32Array?mesh.idx:Uint32Array.from(mesh.idx);
  const vol=volume(pos,idx);
  if(vol<0)idx=flip(idx);
  const base=mesh.base?Float32Array.from(mesh.base):Float32Array.from(pos);
  let layers=mesh.layers&&mesh.layers.length?mesh.layers.map((L,i)=>({n:L.n||("طبقة "+(i+1)),d:L.d instanceof Float32Array?L.d:Float32Array.from(L.d),v:L.v===0?0:1}))
    :[{n:"طبقة ١",d:new Float32Array(pos.length),v:1}];
  // the layer stack must reproduce the mesh that came in: whatever the layers do not explain becomes the
  // difference between base and the incoming positions, on the active layer
  if(mesh.layers&&mesh.layers.length){
    const sum=new Float32Array(pos.length);
    layers.forEach(L=>{if(L.v)for(let i=0;i<pos.length;i++)sum[i]+=L.d[i]});
    for(let i=0;i<pos.length;i++)layers[layers.length-1].d[i]+=pos[i]-(base[i]+sum[i]);
  }else{
    for(let i=0;i<pos.length;i++)layers[0].d[i]=pos[i]-base[i];
  }
  const o=makeScl({base,idx,layers,mask:mesh.mask||null},name||mesh.name);
  if(opts.T)o.position.fromArray(opts.T);
  if(opts.R&&opts.R.length===9){
    const m=new THREE.Matrix4().set(opts.R[0],opts.R[1],opts.R[2],0,opts.R[3],opts.R[4],opts.R[5],0,opts.R[6],opts.R[7],opts.R[8],0,0,0,0,1);
    o.quaternion.setFromRotationMatrix(m);
  }
  if(opts.s)o.scale.setScalar(opts.s);
  if(opts.sc&&opts.sc.length===3)o.scale.fromArray(opts.sc);
  return {obj:o,flipped:vol<0};
}

// the object's mesh back as the arrays kk sculpt works with, display positions included
function sclFromObj(o){
  const scl=o&&o.userData&&o.userData.scl;
  if(!scl)return null;
  const m=meshOf(o);
  const pos=m?new Float32Array(m.geometry.attributes.position.array):dispInto(scl);
  const T=o.position.toArray();
  const e=new THREE.Euler().setFromQuaternion(o.quaternion);
  const R=new THREE.Matrix4().makeRotationFromEuler(e).elements;
  return {
    name:o.userData.name,pos,base:new Float32Array(scl.base),idx:new Uint32Array(scl.idx),
    layers:scl.layers.map(L=>({n:L.n,d:new Float32Array(L.d),v:L.v})),
    mask:scl.mask?new Float32Array(scl.mask):new Float32Array(pos.length/3),
    R:[R[0],R[1],R[2],R[4],R[5],R[6],R[8],R[9],R[10]],
    T,s:o.scale.x,sc:[o.scale.x,o.scale.y,o.scale.z],piv:[0,0,0]
  };
}

// one stroke is one undo step: the positions and the layer the stroke wrote into go in together, so undo
// puts the shape back and the layer stays the source of truth
function sclStrokeEnd(o){
  const scl=o&&o.userData&&o.userData.scl;
  if(!scl||!window.Hist||!window.opsApi)return false;
  const m=meshOf(o);if(!m)return false;
  let ents=[Hist.entry(posG(scl)),Hist.entry(layG(scl,scl.act))];
  if(scl.mask)ents.push(Hist.entry(maskG(scl)));
  ents=ents.filter(Boolean);
  if(!ents.length)return false;
  shell(o,!!ST.on);
  return !!opsApi.pushSculpt(o,ents);
}

// a body's vertices moved by something other than a stroke (an undo, a layer toggle, an import): bring the
// displayed positions back in line and drop what was measured from the old ones
function sclInvalidate(o){
  const scl=o&&o.userData&&o.userData.scl;
  if(!scl)return;
  const m=meshOf(o);if(!m)return;
  const g=m.geometry,pos=g.attributes.position.array,nor=g.attributes.normal.array;
  dispInto(scl,pos);
  g.attributes.position.needsUpdate=true;
  allNormals(scl,pos,nor);
  g.attributes.normal.needsUpdate=true;
  maskToColour(o);
  g.computeBoundingSphere();g.computeBoundingBox();
  try{if(g.boundsTree)g.boundsTree=null}catch(e){}
  scl.__spatial=null;
}
// kube draws a selected object under a pink selection shell (two MeshBasicMaterial copies of the same
// geometry at renderOrder 4 and 6). It hides the body it is meant to point at, and with it the mask's
// colours, so while the hand is sculpting the shell is put away and comes back on the way out.
function shell(o,on){
  const body=meshOf(o);
  if(!body)return;
  o.children.forEach(c=>{
    if(!c.isMesh||c===body)return;
    if(on){if(c.__sclVis===undefined)c.__sclVis=c.visible;c.visible=false}
    else if(c.__sclVis!==undefined){c.visible=c.__sclVis;delete c.__sclVis}
  });
}
window.sclAfterGeom=function(o){try{sclInvalidate(o);shell(o,!!ST.on&&ST.obj===o)}catch(e){}};

/* ---------- save and load, in the same commit as the scene ---------- */
function sclData(o){
  const scl=o.userData.scl;
  return {
    base:kkF32.pack(scl.base),
    idx:kkF32.packIdx(scl.idx),
    layers:scl.layers.map(L=>({n:L.n,d:kkF32.pack(L.d),v:L.v})),
    mask:(scl.mask&&scl.mask.some(v=>v>0))?kkF32.pack(scl.mask):null,
    act:scl.act
  };
}
window.sclLoad=function(i){
  const base=kkF32.unpack(i.scl.base),idx=kkF32.unpackIdx(i.scl.idx);
  if(!base||!idx||!base.length||!idx.length)return null;
  const layers=(i.scl.layers||[]).map((L,k)=>({n:L.n||("طبقة "+(k+1)),d:kkF32.unpack(L.d)||new Float32Array(base.length),v:L.v===0?0:1}));
  const o=makeScl({base,idx,layers:layers.length?layers:null,mask:i.scl.mask?kkF32.unpack(i.scl.mask):null},i.n);
  if(i.x!==undefined||i.y!==undefined||i.z!==undefined)o.position.set(i.x||0,i.y||0,i.z||0);
  if(i.r)o.rotation.y=i.r;
  if(i.rx)o.rotation.x=i.rx;
  if(i.rz)o.rotation.z=i.rz;
  if(i.s)o.scale.setScalar(i.s);
  if(i.act!==undefined)o.userData.scl.act=i.act|0;
  return o;
};

/* ---------- import and export: kk sculpt's own scene file ---------- */
function importScene(json){
  const d=typeof json==="string"?JSON.parse(json):json;
  if(!d||d.format!=="kk-sculpt"||!Array.isArray(d.objects))throw Error("Not a KK Sculpt scene");
  const made=[];
  d.objects.forEach(so=>{
    if(!so||!so.pos||!so.idx)return;
    const n=so.pos.length;
    const mask=so.msk&&so.msk.length===n/3?Float32Array.from(so.msk):null;
    const r=sclToObj({pos:so.pos,idx:so.idx,base:so.base,layers:so.layers&&so.layers.length?so.layers.map(L=>({n:L.n,d:L.d,v:L.v})):null,mask},
      so.name||"منحوت",{T:so.T,R:so.R,s:so.s,sc:so.sc});
    made.push(r.obj);
  });
  if(!made.length)throw Error("No objects in that scene");
  if(window.opsApi)try{opsApi.resync()}catch(e){}
  return made;
}
// the same file kk sculpt opens: format, version, one object per sculpt body, positions as plain arrays
// because that is what its reader takes
function exportScene(){
  const objs=items().filter(o=>o.userData&&o.userData.sculpt);
  if(!objs.length)return null;
  const objsOut=objs.map(o=>{
    const s=sclFromObj(o),V=s.pos.length/3;
    const col=new Array(V*3),msk=new Array(V),rgh=new Array(V),mtl=new Array(V),grp=new Array(V);
    for(let i=0;i<V;i++){col[i*3]=.8;col[i*3+1]=.75;col[i*3+2]=.68;msk[i]=s.mask[i]||0;rgh[i]=.5;mtl[i]=0;grp[i]=0}
    return {uid:0,pid:null,instOf:null,kind:"sphere",name:s.name,sc:s.sc,material:{rough:.6,metal:0,gloss:.5},vis:true,
      R:s.R,T:s.T,s:s.s,piv:s.piv,
      pos:Array.from(s.pos),base:Array.from(s.base),idx:Array.from(s.idx),col,msk,rgh,mtl,grp,
      layers:s.layers.map(L=>({n:L.n,d:Array.from(L.d),v:L.v})),activeLayer:0};
  });
  return {format:"kk-sculpt",version:1,camera:{yaw:0,pitch:.3,dist:4,tx:0,ty:0,tz:0,fov:1},
    cameraBookmark:null,settings:{},reference:null,customAlpha:null,customAlphas:[],selected:0,objects:objsOut};
}

/* ---------- the brushes ---------- */
// seven brushes plus the mask. The maths of draw, clay, pinch, crease, inflate, flatten and smooth is
// kk sculpt's own (its dab() in index.html), kept because the two apps have to feel the same under the
// same hand.
const B={draw:1,clay:1,pinch:1,crease:1,inflate:1,flatten:1,smooth:1,move:1,mask:1};
const ST={on:0,brush:"draw",radius:46,strength:1,obj:null,mesh:null,stroke:null,pid:null,pointers:0};
let CELL=.16,spatial=null;

function falloff(t){
  if(t>=1)return 0;
  const a=1-t*t;return a*a;
}
// one cell grid per body, rebuilt when the body's vertices move a lot and patched in place otherwise
function ensureSpatial(scl,pos){
  if(spatial&&spatial.scl===scl&&spatial.pos===pos&&spatial.V===pos.length/3)return spatial;
  const V=pos.length/3;
  let sum=0,cnt=0;
  for(let i=0;i<scl.idx.length;i+=3){
    const a=scl.idx[i]*3,b=scl.idx[i+1]*3;
    sum+=Math.hypot(pos[a]-pos[b],pos[a+1]-pos[b+1],pos[a+2]-pos[b+2]);cnt++;
  }
  CELL=Math.min(.25,Math.max(.02,(sum/Math.max(1,cnt))*4||.16));
  const cells=new Map(),key=new Array(V),cx=new Int32Array(V),cy=new Int32Array(V),cz=new Int32Array(V);
  const put=i=>{
    const x=Math.floor(pos[i*3]/CELL),y=Math.floor(pos[i*3+1]/CELL),z=Math.floor(pos[i*3+2]/CELL);
    if(key[i]){const c=cells.get(key[i]);if(c&&cx[i]===x&&cy[i]===y&&cz[i]===z)return;
      if(c){const j=c.ids.indexOf(i);if(j>=0)c.ids.splice(j,1)}}
    const k=x+","+y+","+z;let c=cells.get(k);
    if(!c){c={ids:[]};cells.set(k,c)}
    c.ids.push(i);key[i]=k;cx[i]=x;cy[i]=y;cz[i]=z;
  };
  for(let i=0;i<V;i++)put(i);
  spatial={scl,pos,V,cells,key,put};
  return spatial;
}
function candidates(scl,pos,P,R){
  const sp=ensureSpatial(scl,pos);
  const out=[];
  const lo=[Math.floor((P[0]-R)/CELL),Math.floor((P[1]-R)/CELL),Math.floor((P[2]-R)/CELL)];
  const hi=[Math.floor((P[0]+R)/CELL),Math.floor((P[1]+R)/CELL),Math.floor((P[2]+R)/CELL)];
  for(let x=lo[0];x<=hi[0];x++)for(let y=lo[1];y<=hi[1];y++)for(let z=lo[2];z<=hi[2];z++){
    const c=spatial.cells.get(x+","+y+","+z);
    if(c)for(let j=0;j<c.ids.length;j++)out.push(c.ids[j]);
  }
  return out;
}
// one dab: the vertices inside the brush move by the brush's own rule, weighted by the falloff
function dab(o,P,R,strength,brush,delta){
  const scl=o.userData.scl,m=meshOf(o);if(!m)return 0;
  const g=m.geometry,pos=g.attributes.position.array,nor=g.attributes.normal.array;
  const T=topo(scl),layer=scl.layers[scl.act]||scl.layers[0];
  const list=candidates(scl,pos,P,R),R2=R*R;
  const touched=[],f0=[];
  let ax=0,ay=0,az=0,cx=0,cy=0,cz=0,tw=0;
  const sel=[];
  for(let q=0;q<list.length;q++){
    const i=list[q],dx=pos[i*3]-P[0],dy=pos[i*3+1]-P[1],dz=pos[i*3+2]-P[2];
    if(dx>R||dx<-R||dy>R||dy<-R||dz>R||dz<-R)continue;
    const d2=dx*dx+dy*dy+dz*dz;if(d2>=R2)continue;
    const f=falloff(Math.sqrt(d2)/R);if(f<=0)continue;
    const w=brush==="mask"?f:f*(1-scl.mask[i]);
    if(w<=1e-5)continue;
    sel.push(i);touched.push(w);f0.push(f);
    ax+=nor[i*3]*f;ay+=nor[i*3+1]*f;az+=nor[i*3+2]*f;
    cx+=pos[i*3]*w;cy+=pos[i*3+1]*w;cz+=pos[i*3+2]*w;tw+=w;
  }
  const n=sel.length;if(!n)return 0;
  const l=Math.hypot(ax,ay,az)||1,nx=ax/l,ny=ay/l,nz=az/l;
  if(tw>1e-6){cx/=tw;cy/=tw;cz/=tw}else{cx=P[0];cy=P[1];cz=P[2]}
  const s=Math.max(.05,strength);
  const unit=R*s;
  for(let q=0;q<n;q++){
    const i=sel[q],w=touched[q],b=i*3;
    switch(brush){
      case "draw":{const k=unit*.06*w;layer.d[b]+=nx*k;layer.d[b+1]+=ny*k;layer.d[b+2]+=nz*k;break}
      case "clay":{
        // a fixed offset from the brush plane, not the surface normal: it fills and builds up
        const dist=(pos[b]-cx)*nx+(pos[b+1]-cy)*ny+(pos[b+2]-cz)*nz;
        const dl=unit*.07-dist;
        if(dl>0){const k=dl*w*.2;layer.d[b]+=nx*k;layer.d[b+1]+=ny*k;layer.d[b+2]+=nz*k}
        break}
      case "inflate":{const k=unit*.07*w;layer.d[b]+=nor[b]*k;layer.d[b+1]+=nor[b+1]*k;layer.d[b+2]+=nor[b+2]*k;break}
      case "flatten":{const d=(pos[b]-cx)*nx+(pos[b+1]-cy)*ny+(pos[b+2]-cz)*nz;const k=d*w*Math.min(1,s*.7);
        layer.d[b]-=nx*k;layer.d[b+1]-=ny*k;layer.d[b+2]-=nz*k;break}
      case "pinch":{const dx=cx-pos[b],dy=cy-pos[b+1],dz=cz-pos[b+2],dn=dx*nx+dy*ny+dz*nz;
        const k=w*s*.07;layer.d[b]+=(dx-nx*dn)*k;layer.d[b+1]+=(dy-ny*dn)*k;layer.d[b+2]+=(dz-nz*dn)*k;break}
      case "crease":{const dx=cx-pos[b],dy=cy-pos[b+1],dz=cz-pos[b+2],dn=dx*nx+dy*ny+dz*nz;
        const k=w*s*.09;layer.d[b]+=(dx-nx*dn)*k;layer.d[b+1]+=(dy-ny*dn)*k;layer.d[b+2]+=(dz-nz*dn)*k;
        const m=-unit*.03*w;layer.d[b]+=nx*m;layer.d[b+1]+=ny*m;layer.d[b+2]+=nz*m;break}
      case "smooth":{
        let sx=0,sy=0,sz=0,c=0;
        for(let j=T.nbrOff[i];j<T.nbrOff[i+1];j++){const u=T.nbrIdx[j];sx+=pos[u*3];sy+=pos[u*3+1];sz+=pos[u*3+2];c++}
        if(!c)break;
        const k=Math.min(1,Math.pow(w,1.6)*s*.6);
        layer.d[b]+=(sx/c-pos[b])*k;layer.d[b+1]+=(sy/c-pos[b+1])*k;layer.d[b+2]+=(sz/c-pos[b+2])*k;break}
      case "move":{
        if(!delta)break;
        const k=Math.min(1,w*1.2);
        layer.d[b]+=delta[0]*k;layer.d[b+1]+=delta[1]*k;layer.d[b+2]+=delta[2]*k;break}
      case "mask":{
        // the mask does not move anything: it records how much of the brush reached this vertex, and
        // every other brush multiplies its own weight by (1 - mask)
        scl.mask[i]=Math.max(0,Math.min(1,scl.mask[i]+f0[q]*s*.45));
        break}
    }
  }
  // the displayed positions are base + every layer, so the touched vertices are recomputed from the layers
  for(let q=0;q<n;q++){
    const i=sel[q],b=i*3;
    let x=scl.base[b],y=scl.base[b+1],z=scl.base[b+2];
    for(let L=0;L<scl.layers.length;L++){const d=scl.layers[L].d;if(scl.layers[L].v===0)continue;x+=d[b];y+=d[b+1];z+=d[b+2]}
    pos[b]=x;pos[b+1]=y;pos[b+2]=z;
  }
  g.attributes.position.needsUpdate=true;
  normalsFor(scl,pos,nor,sel,n);
  g.attributes.normal.needsUpdate=true;
  if(brush==="mask")maskToColour(o);
  try{if(g.boundsTree)g.boundsTree=null}catch(e){}
  if(spatial&&spatial.scl===scl){for(let q=0;q<n;q++)spatial.put(sel[q])}
  return n;
}

/* ---------- the stroke on the canvas ---------- */
const ray=new THREE.Raycaster();
const ndc=(e)=>{const r=$('c').getBoundingClientRect();return new THREE.Vector2(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1)};
function hitOf(o,e){
  const m=meshOf(o);if(!m)return null;
  ray.setFromCamera(ndc(e),window.kkCam());
  const h=ray.intersectObject(m,false)[0];
  if(!h)return null;
  const local=m.worldToLocal(h.point.clone());
  // the brush's radius in the object's own units: what one screen pixel is worth at the hit
  const cam=window.kkCam(),dist=h.distance;
  const wpp=2*Math.tan(cam.fov*Math.PI/360)*dist/innerHeight;
  const scale=(o.scale.x+o.scale.y+o.scale.z)/3||1;
  return {p:[local.x,local.y,local.z],R:Math.max(.002,ST.radius*wpp/scale),point:h.point.clone()};
}
// a light touch is a light stroke: the pen and the finger report pressure, a mouse reports 0.5 while
// its button is down and nothing when it is not, so a missing value is a full-strength stroke
function pressOf(e){
  const p=typeof e.pressure==="number"?e.pressure:0;
  if(!p||!isFinite(p))return 1;
  return Math.max(.15,Math.min(1.4,.35+.65*p));
}
function strokeStart(o,e){
  const h=hitOf(o,e);if(!h)return false;
  const scl=o.userData.scl;
  ST.stroke={o,pid:e.pointerId,last:h.p,R0:h.R,basePos:Float32Array.from(meshOf(o).geometry.attributes.position.array),
    baseLayer:Float32Array.from(scl.layers[scl.act].d),moved:0,dabs:0,lastScreen:{x:e.clientX,y:e.clientY}};
  ST.obj=o;ST.mesh=meshOf(o);
  const st=ST.stroke;
  st.press=pressOf(e);
  st.moved=dab(o,h.p,h.R,ST.strength*st.press,ST.brush,null);st.dabs=1;
  st.last=h.p;st.lastR=h.R;
  return true;
}
function strokeMove(e){
  const st=ST.stroke;if(!st||e.pointerId!==st.pid)return;
  const h=hitOf(st.o,e);if(!h)return;
  let delta=null;
  if(ST.brush==="move"){
    const dx=h.p[0]-st.last[0],dy=h.p[1]-st.last[1],dz=h.p[2]-st.last[2];
    delta=[dx,dy,dz];
  }
  // spacing: a dab every fraction of the radius, so a fast drag is a line and not a dotted row
  const d=Math.hypot(h.p[0]-st.last[0],h.p[1]-st.last[1],h.p[2]-st.last[2]);
  if(ST.brush!=="move"&&d<Math.max(h.R*.18,.001))return;
  const press=pressOf(e);
  const n=dab(st.o,h.p,Math.max(h.R,st.lastR*.85),ST.strength*press,ST.brush,delta);
  st.moved+=n;st.dabs++;
  st.last=h.p;st.lastR=h.R;
  st.lastScreen={x:e.clientX,y:e.clientY};
}
function strokeAbort(){
  const st=ST.stroke;if(!st)return;
  const scl=st.o.userData.scl,m=meshOf(st.o);
  if(m&&st.basePos){
    m.geometry.attributes.position.array.set(st.basePos);
    scl.layers[scl.act].d.set(st.baseLayer);
    sclInvalidate(st.o);
  }
  ST.stroke=null;ST.pid=null;
}
function strokeFinish(){
  const st=ST.stroke;if(!st)return;
  ST.stroke=null;ST.pid=null;
  if(!st.moved)return;
  sclStrokeEnd(st.o);      // one stroke, one undo step
}

window.addEventListener("pointerdown",e=>{
  if(!ST.on)return;
  const o=ST.obj;
  if(!o||!o.userData.scl)return;
  ST.pointers++;
  if(ST.pointers>1){strokeAbort();return}      // a second finger belongs to the camera
  if(e.pointerType==="mouse"&&e.button!==0)return;
  if(!hitOf(o,e))return;                        // empty space: the camera keeps it
  if(strokeStart(o,e)){
    ST.pid=e.pointerId;
    try{$('c').setPointerCapture(e.pointerId)}catch(x){}
    e.stopPropagation();e.preventDefault();
  }
},true);
window.addEventListener("pointermove",e=>{
  if(!ST.on||!ST.stroke||e.pointerId!==ST.pid)return;
  e.stopPropagation();e.preventDefault();
  strokeMove(e);
},true);
const endStroke=e=>{
  if(!ST.on)return;
  ST.pointers=Math.max(0,ST.pointers-1);
  if(!ST.stroke||e.pointerId!==ST.pid)return;
  e.stopPropagation();
  strokeFinish();
};
window.addEventListener("pointerup",endStroke,true);
window.addEventListener("pointercancel",endStroke,true);

/* ---------- the panel ---------- */
const BR=[["draw","رفع"],["clay","طين"],["inflate","نفخ"],["flatten","تسوية"],
          ["smooth","تنعيم"],["pinch","ضغط"],["crease","تجعيد"],["move","سحب"],["mask","ماسك"]];
let panel=null;
function ui(){
  if(panel)return panel;
  const d=document.createElement("div");
  d.id="sclp";
  // the panel's own words, not the dictionary's: kube translates Arabic text to the app's language, and
  // for these five brushes it has its own English for the same words ("Extrude" for a move brush). The
  // panel is Arabic and stays Arabic.
  d.setAttribute("data-no-tr","1");
  d.style.cssText="position:fixed;left:8px;right:8px;top:198px;z-index:2147483000;display:none;flex-direction:column;gap:5px;background:#0d1420f8;border:1px solid #2a3648;border-radius:12px;padding:7px;direction:rtl;font:12px system-ui;color:#e9edf2";
  // the shell places any card it finds with !important, so the panel states its own place the same way
  [["position","fixed"],["top","198px"],["bottom","auto"],["left","8px"],["right","8px"],["z-index","2147483000"],
   ["background","#0d1420f8"],["border","1px solid #2a3648"],["border-radius","12px"],["padding","7px"],
   ["box-shadow","0 10px 28px #000a"],["direction","rtl"],
   ["box-sizing","border-box"],["max-width","calc(100vw - 16px)"],["overflow","hidden"]]
    .forEach(([k,v])=>d.style.setProperty(k,v,"important"));
  const mkRow=(list)=>{
    const row=document.createElement("div");
    row.style.cssText="display:flex;gap:4px;flex-wrap:nowrap;width:100%;box-sizing:border-box";
    list.forEach(([k,label])=>{
      const b=document.createElement("button");
      b.textContent=label;b.dataset.b=k;
      b.style.cssText="flex:1 1 0;min-width:0;height:32px;padding:0 2px;border-radius:9px;border:1px solid #2f3a4c;background:#182231;color:#e9edf2;font:600 11px system-ui;white-space:nowrap";
      b.onclick=()=>{ST.brush=k;paint()};
      row.appendChild(b);
    });
    d.appendChild(row);
  };
  mkRow(BR.slice(0,4));
  mkRow(BR.slice(4,8));
  const mrow=document.createElement("div");
  mrow.style.cssText="display:flex;gap:4px;width:100%;box-sizing:border-box";
  const mb=(label,fn)=>{
    const b=document.createElement("button");
    b.textContent=label;
    b.style.cssText="flex:1 1 0;min-width:0;height:28px;border-radius:8px;border:1px solid #3a4560;background:#141c2a;color:#c9d6e8;font:600 11px system-ui";
    b.onclick=fn;mrow.appendChild(b);
  };
  mb("امسح الماسك",()=>clearMask(0));
  mb("اعكس الماسك",()=>clearMask(1));
  d.appendChild(mrow);
  // one slider a row: two side by side did not fit a 360 px screen and the second one was cut at the edge
  const mk=(label,min,max,val,on)=>{
    const w=document.createElement("label");
    w.style.cssText="display:flex;align-items:center;gap:6px;width:100%;min-width:0;box-sizing:border-box";
    const s=document.createElement("span");s.textContent=label;s.style.cssText="flex:0 0 34px;color:#9fb0c6;font-size:11px";
    const i2=document.createElement("input");i2.type="range";i2.min=min;i2.max=max;i2.value=val;
    i2.style.cssText="flex:1 1 0;min-width:0;width:100%;height:22px";
    i2.oninput=()=>on(+i2.value);
    w.appendChild(s);w.appendChild(i2);d.appendChild(w);return i2;
  };
  mk("حجم",12,140,ST.radius,v=>{ST.radius=v});
  mk("قوة",10,200,Math.round(ST.strength*100),v=>{ST.strength=v/100});
  const foot=document.createElement("div");
  foot.style.cssText="display:flex;gap:4px";
  const u=document.createElement("button");
  u.textContent="↶";u.style.cssText="flex:0 0 56px;height:34px;border-radius:9px;border:1px solid #2f3a4c;background:#182231;color:#e9edf2;font-size:16px";
  u.onclick=()=>{try{opsApi.undo()}catch(e){}};
  const x=document.createElement("button");
  x.textContent="خلصت";x.style.cssText="flex:1;height:34px;border-radius:9px;border:1px solid #2f8a4e;background:#1f5c33;color:#dfffe9;font:600 12px system-ui";
  x.onclick=()=>setSculpt(0);
  foot.appendChild(u);foot.appendChild(x);d.appendChild(foot);
  document.body.appendChild(d);
  panel=d;
  return d;
}
// the mask's two actions: wipe it, or swap what is masked for what is not. Both are one undo step.
function clearMask(invert){
  const o=ST.obj;
  if(!o||!o.userData.scl)return false;
  const scl=o.userData.scl,m=meshOf(o);
  const before=scl.mask.slice();
  if(invert){for(let i=0;i<scl.mask.length;i++)scl.mask[i]=1-scl.mask[i]}
  else scl.mask.fill(0);
  maskToColour(o);
  if(window.Hist&&window.opsApi)opsApi.pushSculpt(o,[Hist.entry(maskG(scl))]);
  return before.length>0;
}
function paint(){
  if(!panel)return;
  [...panel.querySelectorAll("button[data-b]")].forEach(b=>{
    const on=b.dataset.b===ST.brush;
    b.style.background=on?"#3b6df0":"#182231";
    b.style.borderColor=on?"#9dbcff":"#2f3a4c";
  });
}
function setSculpt(on){
  const d=ui();
  if(on){
    let o=null;
    try{o=window.kkSel&&window.kkSel()}catch(e){}
    if(!o||!o.userData||!o.userData.scl){
      const list=items().filter(x=>x.userData&&x.userData.scl);
      o=list[0]||null;
    }
    if(!o){const ic=icosphere(5);o=makeScl({base:ic.base,idx:ic.idx,layers:null},"كرة");o.position.set(0,1.05,0);try{opsApi.resync()}catch(e){}}
    ST.obj=o;ST.mesh=meshOf(o);ST.on=1;ST.pointers=0;ST.stroke=null;
    d.style.display="flex";paint();
    try{select(o)}catch(e){}
    shell(o,1);
    return o;
  }
  strokeAbort();
  if(ST.obj)shell(ST.obj,0);
  ST.on=0;ST.obj=null;ST.stroke=null;ST.pointers=0;
  if(d)d.style.display="none";
  return null;
}
window.Scl={
  on:()=>!!ST.on,set:setSculpt,toggle:()=>setSculpt(ST.on?0:1),
  state:()=>ST,
  sphere:(level)=>{
    const ic=icosphere(level||5);
    const o=makeScl({base:ic.base,idx:ic.idx,layers:null},"كرة");
    o.position.set(0,1.05,0);
    // placing the body is part of creating it: resync here or the placement becomes an undo step of its own
    try{opsApi.resync()}catch(e){}
    return o
  },
  sclToObj,sclFromObj,sclStrokeEnd,sclInvalidate,data:sclData,
  importScene,exportScene,
  // one dab at a local point, for a test or a script: the same path a finger takes
  dab:(o,p,R,strength,brush,delta)=>dab(o,p,R,strength,brush,delta),
  icosphere
};
// the entry point: one button, until the shell grows a sculpt workspace of its own
(function boot(){
  const b=document.createElement("button");
  b.id="sclbtn";
  b.textContent="نحت";
  b.title="نحت";
  b.style.cssText="position:fixed;left:8px;top:150px;z-index:2147482000;width:56px;height:40px;border-radius:12px;border:1px solid #2a3648;background:#0d1420f8;color:#e9edf2;font:600 13px system-ui;display:flex;align-items:center;justify-content:center";
  [["position","fixed"],["left","8px"],["top","150px"],["width","56px"],["height","40px"],
   ["background","#0d1420f8"],["color","#e9edf2"],["border","1px solid #2a3648"],["border-radius","12px"],
   ["box-shadow","0 6px 18px #000a"],["z-index","2147482000"],["display","flex"],["align-items","center"],["justify-content","center"]]
    .forEach(([k,v])=>b.style.setProperty(k,v,"important"));
  b.onclick=()=>window.Scl.toggle();
  document.body.appendChild(b);
})();
try{window.kuT&&kuT.add({en:{"نحت":"Sculpt","رفع":"Draw","نفخ":"Inflate","تسوية":"Flatten","طين":"Clay","تنعيم":"Smooth","ضغط":"Pinch","تجعيد":"Crease","سحب":"Move","ماسك":"Mask","امسح الماسك":"Clear mask","اعكس الماسك":"Invert mask","حجم":"Size","قوة":"Strength","خلصت":"Done","منحوت":"Sculpted","كرة":"Sphere","طبقة ١":"Layer 1","طبقة ":"Layer "}})}catch(e){}
})();
