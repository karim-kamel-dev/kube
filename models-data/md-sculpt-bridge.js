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
  scl.layers.forEach(L=>{
    if(L.v===0)return;
    const d=L.d,sc=L.s===undefined?1:L.s;
    if(sc===1){for(let i=0;i<n;i++)t[i]+=d[i]}
    else{for(let i=0;i<n;i++)t[i]+=d[i]*sc}
  });
  return t;
}
// the body's colours: the clay it is made of, pulled toward a cold blue where the mask covers it
function paintColours(scl,col){
  // A mid warm grey, not the near-white it was: a bright albedo under the room's ambient light was most of why
  // the surface read flat - there was little left for the key light to darken on the faces turned away.
  // The mask still reads as blue, but it is mixed at 3/4 so the masked area keeps some of the surface tone
  // instead of turning into one flat patch of colour.
  const m=scl.mask,n=col.length/3;
  for(let i=0;i<n;i++){
    const k=(m?Math.min(1,m[i]):0)*.75;
    col[i*3]  =.58*(1-k)+.22*k;
    col[i*3+1]=.54*(1-k)+.34*k;
    col[i*3+2]=.48*(1-k)+.58*k;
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
  const scl=o&&o.userData&&o.userData.scl;
  if(scl&&scl.__body&&scl.__body.parent)return scl.__body;
  let m=null,best=null;
  try{o.traverse(x=>{
    if(!x.isMesh||!x.geometry||!x.geometry.attributes||!x.geometry.attributes.position)return;
    if(!m)m=x;
    // a sculpt body carries its own vertex colours; the selection shell's copies do not
    if(!best&&x.geometry.attributes.color&&x.userData.lit)best=x;
  })}catch(e){}
  return best||m;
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

function fillGeometry(g,scl){
  const V=scl.base.length/3;
  const pos=new Float32Array(V*3);
  dispInto(scl,pos);
  const nor=new Float32Array(V*3);
  allNormals(scl,pos,nor);
  g.setAttribute("position",new THREE.BufferAttribute(pos,3));
  g.setAttribute("normal",new THREE.BufferAttribute(nor,3));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(scl.idx),1));
  g.computeBoundingSphere();g.computeBoundingBox();
  return g;
}
// the mask is a per-vertex number the brushes read. It is shown through the mesh's own vertex colours:
// three draws those natively, so the body keeps kube's lighting and materials and needs no second pass
// or a patched shader (a patched MeshStandardMaterial compiled to a program that never carried the
// attribute - measured, 7 programs and not one with the varying).
function fillColours(g,scl){
  const V=scl.base.length/3;
  const mask=scl.mask&&scl.mask.length===V?new Float32Array(scl.mask):new Float32Array(V);
  scl.mask=mask;
  const col=new Float32Array(V*3);
  paintColours(scl,col);
  g.setAttribute("color",new THREE.BufferAttribute(col,3));
  if(scl.uv&&scl.uv.length===V*2)g.setAttribute("uv",new THREE.BufferAttribute(new Float32Array(scl.uv),2));
  return g;
}
/* The body's surface: the standalone kk sculpt draws its clay with Blinn-Phong and a small studio environment
   map, and that specular is what makes a shallow carved line show a light edge and a dark edge at the same time.
   A MeshStandardMaterial has a fixed dielectric F0 of .04 and no environment here, so the same line reads as a
   soft diffuse gradient only. This material is the standalone's: shininess 140 is its exponent at roughness .6
   (mix(220,3,rough^2)), a grey specular, and the same 512x256 studio gradient (sky, bright horizon, dark ground,
   one warm sun) as an equirect reflection at a modest reflectivity. It is used by the sculpt body alone. */
let sculptEnv=null;
function envTex(){
  if(sculptEnv)return sculptEnv;
  const c=document.createElement("canvas");c.width=256;c.height=128;
  const g=c.getContext("2d");
  const grad=g.createLinearGradient(0,0,0,128);
  grad.addColorStop(0,"#5d7fb0");grad.addColorStop(.42,"#c9d6e6");grad.addColorStop(.5,"#e8eef6");
  grad.addColorStop(.56,"#8b8f97");grad.addColorStop(1,"#23262c");
  g.fillStyle=grad;g.fillRect(0,0,256,128);
  const sun=g.createRadialGradient(75,32,2,75,32,45);
  sun.addColorStop(0,"#fffdf5");sun.addColorStop(.25,"#ffe9bd");sun.addColorStop(1,"rgba(255,235,200,0)");
  g.fillStyle=sun;g.fillRect(0,0,256,128);
  sculptEnv=new THREE.CanvasTexture(c);
  sculptEnv.mapping=THREE.EquirectangularReflectionMapping;
  sculptEnv.colorSpace=THREE.SRGBColorSpace;
  return sculptEnv;
}
function build(o){
  const scl=o.userData.scl;
  const g=fillColours(fillGeometry(new THREE.BufferGeometry(),scl),scl);
  const mat=new THREE.MeshPhongMaterial({color:0xffffff,vertexColors:true,shininess:140,specular:0x4f4f4f,
    envMap:envTex(),reflectivity:.06,combine:THREE.MixOperation});
  const m=new THREE.Mesh(g,mat);
  scl.__body=m;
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
  // kube draws a selected object under two pink copies of its geometry (renderOrder 4 and 6). They are put
  // away while the hand is sculpting, and anything that rebuilds the body - a level, a layer step, an undo -
  // has to put them away again or they fight the body for the same pixels
  if(ST.on&&ST.obj===o)shell(o,1);
}
// kube draws a selected object under a pink selection shell (two MeshBasicMaterial copies of the same
// geometry at renderOrder 4 and 6). It hides the body it is meant to point at, and with it the mask's
// colours, so while the hand is sculpting the shell is put away and comes back on the way out.
function shell(o,on){
  const body=meshOf(o);
  if(!body)return;
  // the copies are children of the body mesh, not of the object, so this walks the whole subtree
  o.traverse(c=>{
    if(!c.isMesh||c===body)return;
    if(on){if(c.__sclVis===undefined)c.__sclVis=c.visible;c.visible=false}
    else if(c.__sclVis!==undefined){c.visible=c.__sclVis;delete c.__sclVis}
  });
}
window.sclAfterGeom=function(o){try{sclInvalidate(o);shell(o,!!ST.on&&ST.obj===o)}catch(e){}};


/* ---------- save and load, in the same commit as the scene ---------- */
function sclData(o){
  const scl=o.userData.scl;
  // the levels are saved as the stack they are: the level-0 positions and the detail stored at each level up
  // to the one the body is on. Levels above it were never visited, so they come back empty.
  const mrOut=(()=>{
    const mr=scl.mr;if(!mr)return null;
    try{const m=meshOf(o);if(m)mrSync(mr,m.geometry.attributes.position.array)}catch(e){}
    const d=[];
    for(let j=1;j<=mr.cur;j++)d.push(mr.D[j]?kkF32.pack(mr.D[j]):null);
    return {cur:mr.cur,n0:mr.N[0],i0:kkF32.packIdx(mr.I[0]),p0:kkF32.pack(mr.P0),d:d};
  })();
  // a body with levels does not also store its current level: that level is exactly the stack walked up to
  // here, so it is rebuilt on load. A three-level body saved this way is about half the file.
  if(mrOut)return {
    mr:mrOut,
    mask:(scl.mask&&scl.mask.some(v=>v>0))?kkF32.pack(scl.mask):null,
    act:0
  };
  return {
    base:kkF32.pack(scl.base),
    idx:kkF32.packIdx(scl.idx),
    uv:scl.uv?kkF32.pack(scl.uv):null,
    layers:scl.layers.map(L=>({n:L.n,d:kkF32.pack(L.d),v:L.v})),
    mask:(scl.mask&&scl.mask.some(v=>v>0))?kkF32.pack(scl.mask):null,
    act:scl.act
  };
}
window.sclLoad=function(i){
  let base=null,idx=null,layers=null,mr=null;
  // a body saved as levels: walk the stack up to the level it was on
  if(i.scl.mr&&i.scl.mr.i0&&i.scl.mr.p0){
    try{
      const p0=kkF32.unpack(i.scl.mr.p0),i0=kkF32.unpackIdx(i.scl.mr.i0),n0=i.scl.mr.n0|0;
      let ok=!!(p0&&i0&&n0>0&&p0.length===n0*3&&i0.length%3===0);
      // every index must name a vertex of level 0, and a level that is not the one below must be a split of
      // it - a stored stack that fails this is dropped and the body loads as it is
      if(ok)for(let k=0;k<i0.length;k++){if(!(i0[k]>=0&&i0[k]<n0)){ok=false;break}}
      if(ok){
        const m={cur:0,I:[i0],N:[n0],E:[null],P0:p0,D:[null]};
        mrEnsure(m,Math.max(0,i.scl.mr.cur|0));
        m.cur=Math.max(0,Math.min(i.scl.mr.cur|0,m.I.length-1));
        for(let j=1;j<=m.cur;j++){
          const raw=i.scl.mr.d&&i.scl.mr.d[j-1];
          const a=raw?kkF32.unpack(raw):null;
          m.D[j]=a&&a.length===m.N[j]*3?a:null;
        }
        mr=m;
        base=mrLevelPos(m,m.cur);
        idx=m.I[m.cur];
        layers=[{n:"أساس",d:new Float32Array(base.length),v:1,s:1}];
      }
    }catch(e){mr=null}
  }
  if(!base){
    base=kkF32.unpack(i.scl.base);
    idx=kkF32.unpackIdx(i.scl.idx);
    layers=(i.scl.layers||[]).map((L,k)=>({n:L.n||("طبقة "+(k+1)),d:kkF32.unpack(L.d)||new Float32Array(base?base.length:0),v:L.v===0?0:1}));
  }
  if(!base||!idx||!base.length||!idx.length)return null;
  const o=makeScl({base,idx,layers:layers&&layers.length?layers:null,mask:i.scl.mask?kkF32.unpack(i.scl.mask):null},i.n);
  if(i.scl.uv){const uv=kkF32.unpack(i.scl.uv);if(uv&&uv.length===base.length/3*2)o.userData.scl.uv=uv}
  if(i.x!==undefined||i.y!==undefined||i.z!==undefined)o.position.set(i.x||0,i.y||0,i.z||0);
  if(i.r)o.rotation.y=i.r;
  if(i.rx)o.rotation.x=i.rx;
  if(i.rz)o.rotation.z=i.rz;
  if(i.s)o.scale.setScalar(i.s);
  const scl=o.userData.scl;
  if(i.act!==undefined&&!mr)scl.act=i.act|0;
  if(mr)scl.mr=mr;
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
const ST={on:0,brush:"draw",radius:46,strength:1,obj:null,mesh:null,stroke:null,pid:null,pointers:0,dyn:1,detail:1,remeshRes:48,decPct:50,uvPrev:0};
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
    for(let L=0;L<scl.layers.length;L++){const d=scl.layers[L].d;if(scl.layers[L].v===0)continue;
      const sc=scl.layers[L].s===undefined?1:scl.layers[L].s;x+=d[b]*sc;y+=d[b+1]*sc;z+=d[b+2]*sc}
    pos[b]=x;pos[b+1]=y;pos[b+2]=z;
  }
  g.attributes.position.needsUpdate=true;
  normalsFor(scl,pos,nor,sel,n);
  g.attributes.normal.needsUpdate=true;
  if(brush==="mask")maskToColour(o);
  try{if(g.boundsTree)g.boundsTree=null}catch(e){}
  if(spatial&&spatial.scl===scl){for(let q=0;q<n;q++)spatial.put(sel[q])}
  // dynamic detail: the brush asks for vertices where it pulled the surface apart
  if(brush!=="mask"&&ST.dyn&&n)try{refine(scl,o,sel,n,R)}catch(e){window.__kkErr&&window.__kkErr("refine",e)}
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
    if(scl.layers[scl.act]&&scl.layers[scl.act].d.length===st.baseLayer.length)scl.layers[scl.act].d.set(st.baseLayer);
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

/* ---------- layers: the stack, and the four things a sculptor does to it ---------- */
// A layer is its own displacement array, so every stack change is a copy-on-write of the array of layers:
// the undo step swaps references and never copies a body. Measured on the 10k sphere a bake costs the
// arrays it already had, not a second copy of them.
function dispUpto(scl,upto){
  const b=scl.base,n=b.length,t=new Float32Array(n);
  t.set(b);
  for(let k=0;k<=upto&&k<scl.layers.length;k++){
    const L=scl.layers[k];if(L.v===0)continue;
    const d=L.d,sc=L.s===undefined?1:L.s;
    for(let i=0;i<n;i++)t[i]+=d[i]*sc;
  }
  return t;
}
function stackOp(o,fn){
  const scl=o&&o.userData&&o.userData.scl;
  if(!scl||!window.opsApi||!opsApi.pushCustom)return false;
  const before={l:scl.layers,a:scl.act,b:scl.base};
  if(fn(scl)===false)return false;
  const after={l:scl.layers,a:scl.act,b:scl.base};
  const put=st=>{
    scl.layers=st.l;scl.act=Math.max(0,Math.min(st.a,st.l.length-1));scl.base=st.b;
    // every wrapper is keyed by its array, so a replaced array needs a fresh baseline for the history
    scl.__layG=null;
    if(window.Hist){Hist.entry(posG(scl));scl.layers.forEach((L,i)=>Hist.entry(layG(scl,i)))}
    sclInvalidate(o);syncLayers();
  };
  put(after);
  const bytes=scl.base.length*4*(before.l.length+after.l.length>2?1:1);
  opsApi.pushCustom(o,()=>put(before),()=>put(after),bytes);
  return true;
}
function layerAdd(o){
  return stackOp(o,scl=>{
    const n=scl.layers.length;
    scl.layers=scl.layers.concat([{n:"طبقة "+(n+1),d:new Float32Array(scl.base.length),v:1,s:1}]);
    scl.act=n;return true;
  });
}
// picking a layer is not a change to the body, so it is not an undo step
function layerPick(o,i){
  const scl=o&&o.userData&&o.userData.scl;
  if(!scl||i<0||i>=scl.layers.length)return false;
  scl.act=i;syncLayers();return true;
}
function layerVis(o,i){
  return stackOp(o,scl=>{
    const L=scl.layers[i];if(!L)return false;
    const nl=scl.layers.slice();
    nl[i]={n:L.n,d:L.d,v:L.v?0:1,s:L.s};
    scl.layers=nl;return true;
  });
}
function layerDel(o,i){
  return stackOp(o,scl=>{
    if(scl.layers.length<2)return false;
    scl.layers=scl.layers.filter((_,k)=>k!==i);
    scl.act=Math.min(i,scl.layers.length-1);
    return true;
  });
}
function layerStrength(o,v){
  return stackOp(o,scl=>{
    const i=scl.act,L=scl.layers[i];if(!L)return false;
    const nl=scl.layers.slice();
    nl[i]={n:L.n,d:L.d,v:L.v,s:Math.max(0,Math.min(2,v))};
    scl.layers=nl;return true;
  });
}
// bake: everything the layers show becomes the base, and the stack starts again empty. The shape does not
// move, so a sculptor bakes to shed memory, not to change the body.
function layerBake(o){
  return stackOp(o,scl=>{
    const t=dispUpto(scl,scl.layers.length-1);
    scl.base=t;
    scl.layers=[{n:"أساس",d:new Float32Array(t.length),v:1,s:1}];
    scl.act=0;return true;
  });
}
// merge down: the layers up to the active one are folded into the one below as the result the eye sees,
// so a merge never changes the shape whatever the strengths were
function layerMerge(o,i){
  return stackOp(o,scl=>{
    if(i<1||i>=scl.layers.length)return false;
    const t=dispUpto(scl,i);
    const d=new Float32Array(t.length);
    for(let k=0;k<d.length;k++)d[k]=t[k]-scl.base[k];
    const nl=scl.layers.slice();
    nl[i-1]={n:scl.layers[i-1].n,d:d,v:1,s:1};
    nl.splice(i,1);
    scl.layers=nl;scl.act=i-1;
    return true;
  });
}

/* ---------- dynamic detail ---------- */
// A brush that pulls the surface apart needs new vertices where it pulls. After each dab the edges the brush
// touched that are longer than the brush asks for are split at their midpoint: the body gains resolution
// exactly where the hand is, and nowhere else. The split interpolates every per-vertex array the body has
// (base, each layer's displacement, the mask, the colours), so nothing about the shape moves - the surface
// keeps its form and only gains vertices.
//
// Two things this deliberately does not do: it is not itself an undo step (a stroke's undo brings the shape
// back on the refined mesh, not the mesh it was on before), and it stops at DYN_MAX points.
const DYN_MAX=250000;
function dynTarget(R){return Math.max(R*0.22/(ST.detail||1),1e-4)}
function refine(scl,o,sel,n,R){
  if(!ST.dyn||!scl||!n)return 0;
  const V0=scl.base.length/3;
  if(V0>=DYN_MAX)return 0;
  const m=meshOf(o);if(!m)return 0;
  const g=m.geometry,pos=g.attributes.position.array,idx=scl.idx,T=topo(scl);
  const target=dynTarget(R),lim=target*target;
  const seen=new Set(),picked=[];
  for(let q=0;q<n;q++){
    const v=sel[q];
    for(let j=T.vfOff[v];j<T.vfOff[v+1];j++){
      const f=T.vfIdx[j]*3;
      for(let k=0;k<3;k++){
        const a=idx[f+k],b=idx[f+(k+1)%3];
        const key=a<b?a*4194304+b:b*4194304+a;
        if(seen.has(key))continue;seen.add(key);
        const dx=pos[a*3]-pos[b*3],dy=pos[a*3+1]-pos[b*3+1],dz=pos[a*3+2]-pos[b*3+2];
        if(dx*dx+dy*dy+dz*dz>lim&&picked.length<1200&&V0+picked.length<DYN_MAX)picked.push(key);
      }
    }
  }
  if(!picked.length)return 0;
  const map=new Map();
  let nv=V0;
  const mid=(a,b)=>{const k=a<b?a*4194304+b:b*4194304+a;let i=map.get(k);if(i===undefined){i=nv++;map.set(k,i)}return i};
  for(const k of picked){
    const a=Math.floor(k/4194304),b=k%4194304;
    if(a>=V0||b>=V0)continue;
    mid(a,b);
  }
  const V1=nv,grow=V1-V0;
  if(!grow)return 0;
  const pairs=[];
  map.forEach((i,k)=>{pairs.push([i,Math.floor(k/4194304),k%4194304])});
  const grow3=(old)=>{const out=new Float32Array(V1*3);out.set(old);return out};
  const pos2=grow3(pos),base2=grow3(scl.base),col2=grow3(g.attributes.color.array);
  const mask2=new Float32Array(V1);if(scl.mask)mask2.set(scl.mask);
  const lays=scl.layers.map(L=>({n:L.n,v:L.v,s:L.s,d:grow3(L.d)}));
  pairs.forEach(([i,a,b])=>{
    for(let k=0;k<3;k++){
      pos2[i*3+k]=(pos[a*3+k]+pos[b*3+k])/2;
      base2[i*3+k]=(scl.base[a*3+k]+scl.base[b*3+k])/2;
      col2[i*3+k]=(col2[a*3+k]+col2[b*3+k])/2;
    }
    mask2[i]=((scl.mask?scl.mask[a]:0)+(scl.mask?scl.mask[b]:0))/2;
    lays.forEach(L=>{for(let k=0;k<3;k++)L.d[i*3+k]=(L.d[a*3+k]+L.d[b*3+k])/2});
  });
  // the triangles: an edge with a midpoint becomes two, and a face with one, two or three split edges
  // becomes two, three or four faces. The three-edge case is the one that keeps the surface crack-free.
  const F=idx.length/3;
  const out=new Uint32Array(F*12);let o2=0;
  const M=(a,b)=>{const k=a<b?a*4194304+b:b*4194304+a;const i=map.get(k);return i===undefined?-1:i};
  for(let f=0;f<F;f++){
    let a=idx[f*3],b=idx[f*3+1],c=idx[f*3+2];
    let ab=M(a,b),bc=M(b,c),ca=M(c,a);
    const cnt=(ab>=0?1:0)+(bc>=0?1:0)+(ca>=0?1:0);
    if(cnt===0){out[o2++]=a;out[o2++]=b;out[o2++]=c}
    else if(cnt===3){
      out[o2++]=a;out[o2++]=ab;out[o2++]=ca; out[o2++]=ab;out[o2++]=b;out[o2++]=bc;
      out[o2++]=ca;out[o2++]=bc;out[o2++]=c; out[o2++]=ab;out[o2++]=bc;out[o2++]=ca;
    }else if(cnt===1){
      if(bc>=0){const t=a;a=b;b=c;c=t;ab=bc}
      else if(ca>=0){const t=c;c=b;b=a;a=t;ab=ca}
      out[o2++]=a;out[o2++]=ab;out[o2++]=c; out[o2++]=ab;out[o2++]=b;out[o2++]=c;
    }else{
      if(ab<0){const t=a;a=b;b=c;c=t;ab=bc;bc=ca}
      else if(bc<0){const t=c;c=b;b=a;a=t;bc=ab;ab=ca}
      out[o2++]=b;out[o2++]=bc;out[o2++]=ab; out[o2++]=a;out[o2++]=ab;out[o2++]=c;
      out[o2++]=ab;out[o2++]=bc;out[o2++]=c;
    }
  }
  scl.base=base2;scl.mask=mask2;scl.layers=lays;scl.idx=out.slice(0,o2);
  if(scl.uv)scl.uv=null;   // new vertices: the old u,v names the wrong ones
  // Levels and new vertices: at the level the levels were started on, the split is simply the new level 0,
  // so the stack stays valid. Above it the added vertices are not midpoints of the level below, and nothing
  // that goes back down could land on this shape again - so the levels go, and the body keeps what is on
  // screen. The sheet says so, and levels can be started again from here.
  if(scl.mr){
    if(scl.mr.cur>0){
      scl.mr=null;
      if(typeof toast==="function")toast("المستويات اتلغت: التفصيل الديناميكي غيّر الشبكة");
    }else{
      const mr=scl.mr;
      mr.I.length=1;mr.N.length=1;mr.E.length=1;
      if(mr.D.length>1)mr.D.length=1;
      mr.I[0]=scl.idx;mr.N[0]=V1;mr.P0=Float32Array.from(base2);
    }
  }
  // hand the new arrays to the geometry and to the history's wrappers, then take fresh baselines: the
  // refinement itself is not a step, so the stroke that caused it undoes onto the refined mesh
  // the new normals start from the ones the body already had: only the vertices near the brush are
  // recomputed, and a normal left at zero would render the surface black
  const nor2=new Float32Array(V1*3);
  nor2.set(g.attributes.normal.array);
  g.setAttribute("position",new THREE.BufferAttribute(pos2,3));
  g.setAttribute("normal",new THREE.BufferAttribute(nor2,3));
  g.setAttribute("color",new THREE.BufferAttribute(col2,3));
  g.setIndex(new THREE.BufferAttribute(scl.idx,1));
  const pg=posG(scl);pg.attributes.position.array=pos2;
  if(scl.__maskG)scl.__maskG.attributes.position.array=mask2;
  scl.__layG=null;
  scl.layers.forEach((L,i)=>Hist.entry(layG(scl,i)));
  scl.__topo=null;scl.__spatial=null;
  const touched=[];
  for(let i=V0;i<V1;i++)touched.push(i);
  for(let q=0;q<n;q++)touched.push(sel[q]);
  normalsFor(scl,pos2,nor2,Int32Array.from(touched),touched.length);
  g.attributes.normal.needsUpdate=true;g.attributes.color.needsUpdate=true;g.attributes.position.needsUpdate=true;
  g.computeBoundingSphere();g.computeBoundingBox();
  if(window.Hist){Hist.forget(pg);Hist.entry(pg);scl.layers.forEach((L,i)=>{Hist.forget(layG(scl,i));Hist.entry(layG(scl,i))})}
  return grow;
}

/* ---------- multires levels ---------- */
// Levels are the same surface at more than one resolution. Level 0 is the mesh as it was when levels were
// started; each level up is a linear midpoint split of the one below plus the detail stored at that level,
// so going down drops the vertices without losing what was sculpted on them, and going up brings it back.
// A level change rebuilds the body, so it is one step of its own and its undo swaps the whole body state.
const MR_MAX=6,MR_VERTS=400000;
function mrSplitIdx(I,n){
  const map=new Map(),ea=[],eb=[],out=new Uint32Array(I.length*4);let c=n;
  const mid=(a,b)=>{const k=a<b?a*524288+b:b*524288+a;let m2=map.get(k);
    if(m2===undefined){m2=c++;map.set(k,m2);ea.push(a);eb.push(b)}return m2};
  for(let f=0;f<I.length;f+=3){
    const a=I[f],b=I[f+1],d=I[f+2],ab=mid(a,b),bd=mid(b,d),da=mid(d,a);
    out.set([a,ab,da, ab,b,bd, da,bd,d, ab,bd,da],f*4);
  }
  return {idx:out,n:c,ea:Uint32Array.from(ea),eb:Uint32Array.from(eb)};
}
function mrEnsure(mr,top){
  while(mr.I.length<=top){
    const s=mrSplitIdx(mr.I[mr.I.length-1],mr.N[mr.N.length-1]);
    mr.I.push(s.idx);mr.N.push(s.n);mr.E.push({a:s.ea,b:s.eb});
    if(mr.D.length<mr.I.length)mr.D.push(null);
  }
}
function mrS(mr,P,j){
  const n0=mr.N[j-1],n=mr.N[j],e=mr.E[j],Q=new Float32Array(n*3);
  Q.set(P.subarray(0,n0*3));
  for(let i=n0;i<n;i++){
    const a=e.a[i-n0]*3,b=e.b[i-n0]*3;
    Q[i*3]=(P[a]+P[b])/2;Q[i*3+1]=(P[a+1]+P[b+1])/2;Q[i*3+2]=(P[a+2]+P[b+2])/2;
  }
  return Q;
}
function mrLevelPos(mr,j){
  let P=Float32Array.from(mr.P0);
  for(let t=1;t<=j;t++){
    const Q=mrS(mr,P,t),D=mr.D[t];
    if(D)for(let i=0;i<Q.length;i++)Q[i]+=D[i];
    P=Q;
  }
  return P;
}
// what the hand has added since the level was entered is the detail that belongs to it
function mrSync(mr,live){
  if(mr.cur===0){mr.P0=Float32Array.from(live);return}
  const Q=mrS(mr,mrLevelPos(mr,mr.cur-1),mr.cur),D=new Float32Array(live.length);
  for(let i=0;i<D.length;i++)D[i]=live[i]-Q[i];
  mr.D[mr.cur]=D;
}
function mrState(scl){
  const m=meshOf(scl.__obj);if(!m)return null;
  return {base:scl.base,idx:scl.idx,mask:scl.mask,layers:scl.layers,cur:scl.mr?scl.mr.cur:0,mr:scl.mr};
}
function mrApply(o,st){
  const scl=o.userData.scl;
  scl.base=st.base;scl.idx=st.idx;scl.mask=st.mask;scl.layers=st.layers;scl.act=0;
  scl.mr=st.mr||null;
  if(scl.mr)mrSetCur(scl,st.cur);
  rebuild(o);
}
function mrSetCur(scl,t){if(scl.mr)scl.mr.cur=Math.max(0,Math.min(t,scl.mr.I.length-1))}
// a level change replaces the body's arrays and its triangles, so the mesh is built again and the history's
// wrappers start over on it
function rebuild(o){
  const scl=o.userData.scl;
  scl.__obj=o;
  scl.__posG=null;scl.__layG=null;scl.__topo=null;scl.__spatial=null;
  scl.mask=scl.mask&&scl.mask.length===scl.base.length/3?new Float32Array(scl.mask):new Float32Array(scl.base.length/3);
  const body=scl.__body&&scl.__body.parent?scl.__body:null;
  // the body keeps its mesh and its geometry: kube's selection outline and anything else that cached them
  // then sees the new arrays instead of a mesh that is no longer in the scene
  if(body)fillColours(fillGeometry(body.geometry,scl),scl);
  else build(o);
  // kube's selection outline is rebuilt for the new geometry first, and put away after: the outline is two
  // pink copies of the body, and left on they fight it for the same pixels
  if(body&&typeof select==="function")try{select(o)}catch(e){}
  sclInvalidate(o);
}
function mrGo(o,t){
  const scl=o.userData.scl,mr=scl.mr;
  if(!scl||!mr)return false;
  t=Math.max(0,Math.min(t,mr.I.length-1));
  if(t===mr.cur)return false;
  const m=meshOf(o);if(!m)return false;
  mrSync(mr,m.geometry.attributes.position.array);
  const before=mrState(scl);
  // the mask follows the vertices it was painted on: midpoint for a new vertex, and going down keeps the
  // low end of it
  const maskNow=scl.mask?Float32Array.from(scl.mask):null;
  const P=mrLevelPos(mr,t);
  const n=mr.N[t];
  const mask2=new Float32Array(n);
  if(maskNow){
    const keep=Math.min(n,maskNow.length);
    mask2.set(maskNow.subarray(0,keep));
    if(t>mr.cur&&mr.E[t]){
      const e=mr.E[t];
      for(let i=mr.N[t-1];i<n;i++){
        const a=e.a[i-mr.N[t-1]],b=e.b[i-mr.N[t-1]];
        mask2[i]=((maskNow[a]||0)+(maskNow[b]||0))/2;
      }
    }
  }
  scl.base=P;scl.idx=mr.I[t];scl.mask=mask2;
  if(scl.uv)scl.uv=null;   // a level is a different set of vertices
  scl.layers=[{n:"طبقة ١",d:new Float32Array(P.length),v:1,s:1}];scl.act=0;
  mrSetCur(scl,t);
  rebuild(o);
  const after=mrState(scl);
  if(window.opsApi&&opsApi.pushCustom)opsApi.pushCustom(o,()=>mrApply(o,before),()=>mrApply(o,after),P.length*4);
  syncLayers();syncDetail();
  return true;
}
function mrUp(o){
  const scl=o&&o.userData&&o.userData.scl;
  if(!scl)return false;
  if(scl.layers.length>1&&scl.layers.some(L=>L.v&&L.d.some(v=>v!==0))){
    if(typeof toast==="function")toast("اخبز الطبقات قبل المستويات");
    return false;
  }
  const m=meshOf(o);if(!m)return false;
  if(!scl.mr){
    scl.mr={cur:0,I:[new Uint32Array(scl.idx)],N:[scl.base.length/3],E:[null],P0:Float32Array.from(scl.base),D:[null]};
  }
  const mr=scl.mr;
  if(mr.cur>=MR_MAX){if(typeof toast==="function")toast("حد المستويات ٦");return false}
  const t=mr.cur+1;
  mrEnsure(mr,t);
  if(mr.N[t]>MR_VERTS){if(typeof toast==="function")toast("المستوى هيعدي "+MR_VERTS.toLocaleString()+" رأس");return false}
  mrSync(mr,m.geometry.attributes.position.array);
  return mrGo(o,t);
}
function mrDown(o){
  const scl=o&&o.userData&&o.userData.scl;
  if(!scl||!scl.mr)return false;
  if(scl.mr.cur<=0)return false;
  return mrGo(o,scl.mr.cur-1);
}
function mrDrop(o){
  const scl=o&&o.userData&&o.userData.scl;
  if(!scl||!scl.mr)return false;
  const before=mrState(scl);
  const m=meshOf(o);
  mrSync(scl.mr,m.geometry.attributes.position.array);
  scl.mr=null;
  const after=mrState(scl);
  if(window.opsApi&&opsApi.pushCustom)opsApi.pushCustom(o,()=>{scl.mr=before.mr;mrApply(o,before)},()=>{scl.mr=null;mrApply(o,after)});
  syncDetail();
  return true;
}


/* ---------- sculpt-mode light ----------
   Blender's sculpt viewport does not light the form with the scene's lights: it uses a studio rig - a key from the
   side and slightly above the view, a modest fill so the side turned away still reads, and a rim to hold the
   silhouette off the background. kube's room lights are a hemisphere wash plus one sun, which is why a bright
   body under them read flat: the wash lifts every face by the same amount and there is nothing left for the key
   to darken on the faces turned away.
   So entering sculpt mode swaps the room's lights for the rig and leaving it puts them back exactly as the light
   settings had them. The rig turns with the camera, so a form stays readable from any orbit angle.
   (An earlier attempt put the rig on its own render layer with only the body on that layer. That cannot work in
   three.js: the renderer culls a light the camera's layers do not see, so the rig lit nothing at all.) */
let rig=null;
function sceneOf(o){let p=o;while(p&&p.parent)p=p.parent;return p}
function rigLights(scene){
  const dirs=[];
  let hemi=null;
  scene.traverse(l=>{
    if(l.isHemisphereLight&&!hemi)hemi=l;
    else if(l.isDirectionalLight)dirs.push(l);
  });
  const sun=dirs.find(l=>l.castShadow)||dirs[0]||null;
  const fill=dirs.find(l=>l!==sun)||null;
  return {hemi,sun,fill};
}
function snapLight(L){
  return {L,i:L.intensity,c:L.color.getHex(),v:L.visible,s:L.castShadow,
    gc:L.groundColor?L.groundColor.getHex():null,
    p:L.position.clone(),t:L.target?L.target.position.clone():null};
}
function restoreLight(s){
  const L=s.L;
  L.intensity=s.i;L.color.setHex(s.c);L.visible=s.v;L.castShadow=s.s;
  if(s.gc!=null&&L.groundColor)L.groundColor.setHex(s.gc);
  L.position.copy(s.p);
  if(L.target&&s.t){L.target.position.copy(s.t);L.target.updateMatrixWorld()}
}
// the rig in view space: key on the camera's left and above, fill on its right and low, rim behind the body
function rigTick(){
  if(!rig||!ST.obj)return;
  const p=new THREE.Vector3();ST.obj.getWorldPosition(p);
  const cam=window.kkCam?window.kkCam():null;
  const f=cam?new THREE.Vector3().subVectors(cam.position,p):new THREE.Vector3(0,0,1);
  if(f.lengthSq()<1e-9)f.set(0,0,1);
  f.normalize();
  const up=new THREE.Vector3(0,1,0);
  const right=new THREE.Vector3().crossVectors(up,f);
  if(right.lengthSq()<1e-9)right.set(1,0,0);
  right.normalize();
  const dir=(sr,su,sf)=>new THREE.Vector3().copy(right).multiplyScalar(sr)
    .addScaledVector(up,su).addScaledVector(f,sf).normalize();
  const aim=(L,d)=>{
    L.position.copy(p).addScaledVector(d,6);
    if(L.target){if(!L.target.parent)rig.scene.add(L.target);L.target.position.copy(p);L.target.updateMatrixWorld()}
  };
  // kube marks the selected object with a constant blue glow (emissive 0x223355 on every mesh of it). The body
  // is selected while it is being sculpted, so that glow sits on the surface the whole session and lifts every
  // shadow - it was most of the blue cast on the side turned away from the key. Take it off while sculpting and
  // give it back on the way out.
  const mat=(()=>{const m=meshOf(ST.obj);return m&&m.material})();
  if(mat&&mat.emissive&&mat.emissive.getHex()!==0){
    if(rig.em==null)rig.em=mat.emissive.getHex();
    mat.emissive.setHex(0);
  }
  const {hemi,sun,fill}=rig.room;
  if(hemi){hemi.intensity=.26;hemi.color.setHex(0xffffff);hemi.groundColor.setHex(0x4c545f)}
  if(sun){sun.intensity=2.35;sun.color.setHex(0xfff4e6);sun.visible=true;aim(sun,dir(-.95,.75,.42))}
  if(fill){fill.intensity=.60;fill.color.setHex(0xdfe8f5);fill.visible=true;aim(fill,dir(.95,.05,.45))}
  aim(rig.rim,dir(.85,.35,-.50));
}
function sculptRig(on,o){
  if(on){
    if(rig){rigTick();return}
    const scene=o?sceneOf(o):null;if(!scene)return;
    const room=rigLights(scene);
    if(!room.hemi&&!room.sun&&!room.fill)return;   // nothing to swap: leave the room alone
    const rim=new THREE.DirectionalLight(0xffffff,2.2);
    rim.castShadow=false;scene.add(rim);
    rig={scene,rim,room,em:null,saved:[room.hemi,room.sun,room.fill].filter(Boolean).map(snapLight)};
    rigTick();
    return;
  }
  if(!rig)return;
  const r=rig;rig=null;
  if(r.rim.parent)r.rim.parent.remove(r.rim);
  r.saved.forEach(restoreLight);                    // the room's own lights, exactly as the settings had them
  if(r.em!=null){
    const m=ST.obj?meshOf(ST.obj):null;
    if(m&&m.material&&m.material.emissive)m.material.emissive.setHex(r.em);
  }
}

/* ---------- the way in from the app's own Create step ----------
   The shell moves #rs-grid into its step row, so a button added there is a button in the Create step, laid out
   like the app's own shape buttons and reachable exactly where a shape is. It is not a second path: it calls
   the same setSculpt the bar's entry calls. */
function addCreateEntry(){
  const g=document.getElementById("rs-grid");
  if(!g){setTimeout(addCreateEntry,300);return}
  if(document.getElementById("sclnew"))return;
  const b=document.createElement("button");
  b.id="sclnew";b.type="button";b.setAttribute("data-no-tr","1");
  const label=()=>{b.textContent=curLang()==="ar"?"نحت":"Sculpt"};
  label();
  window.addEventListener("kk-lang",label);
  b.addEventListener("click",ev=>{ev.preventDefault();ev.stopPropagation();try{setSculpt(1)}catch(e){}});
  // first in the row: last would sit past the right edge of a 360 px screen, behind a scroll
  g.insertBefore(b,g.firstChild);
  // the app rebuilds this grid when it switches steps; put the button back rather than lose the way in
  new MutationObserver(()=>{if(!document.getElementById("sclnew")&&g.isConnected)g.insertBefore(b,g.firstChild)})
    .observe(g,{childList:true});
}
setTimeout(addCreateEntry,600);

/* ---------- language ----------
   kube's own translator rewrites Arabic into the app's language, and for these words it picks its own
   English ("Extrude" for a move brush), so the sculpt surfaces opt out of it and carry both languages
   themselves. Arabic is the authored text; English comes from the table below; every other language
   falls back to kube's translator, which is right far more often than it is wrong. */
const EN={"هيتلغى — الإسقاط متخزن لكل رأس، والشبكة الجديدة رؤوسها مختلفة": "dropped - the projection is stored per vertex and the new mesh has different vertices", "بتتشال خالص — مفيش مستويات تقسيم بعد كده، وتبدأ من جديد": "levels reset - subdivision levels start again after this", "الريميش والتخفيف والقطع بيغيّروا الشبكة، فبيحصل الآتي:": "Remesh, decimate and cut change the mesh, so:", "بتتخبز في الشكل — تفضل طبقة واحدة فيها كل النحت": "baked into the shape - one layer keeps all the sculpting", "المستويات اتلغت: التفصيل الديناميكي غيّر الشبكة": "levels dropped: dynamic detail changed the mesh", "القطع رجع فاضي — اتأكد إن الجسمين مقفولين": "the cut came back empty - check both bodies are closed", "بيتفضى — الرؤوس الجديدة مش هي نفس الرؤوس": "emptied - the new vertices are not the same vertices", "المستويات بتحتاج الطبقات مخبوزة الأول": "levels need the layers baked first", "الشبكة ما اتقفلتش، جرّب دقة أعلى": "the mesh did not close, try a higher resolution", "التخفيف وصّل لأقل من شبكة صالحة": "decimate went below a valid mesh", "الـUV اتلغى: الشبكة اتغيّرت": "UVs dropped: the mesh changed", "اخبز الطبقات قبل المستويات": "bake the layers before levels", " رأس زيادة على الوصلة · ": " extra verts on the seam · ", "مفيش جسم تاني في الغرفة": "no other body in the room", " رأس · من غير مستويات": " verts · no levels", "مكتبة القطع مش محمّلة": "the cut library is not loaded", "مفيش شبكة كاملة للقطع": "no full-resolution mesh to cut", "اختار جسم تاني للقطع": "pick another body to cut with", "مفيش جسم تاني للقطع": "no other body to cut with", "مفيش جسم نحت مختار": "no sculpt body selected", "تفصيل ديناميكي: ": "Dynamic detail: ", "مفيش شبكة للجسم": "no mesh for the body", "المستوى هيعدي ": "level will go to ", " وش عند الوصلة": " faces at the seam", "حد المستويات ٦": "levels cap 6", "امسح المستويات": "Drop levels", "اعمل UV الأول": "do the UV first", "مقدار التفصيل": "Detail amount", "طبقات النحت (": "Sculpt layers (", "مفيش جسم نحت": "No sculpt body", "تفاصيل الجسم": "Body details", "UV: مش متعمل": "UV: not done", " مثلث · حجم ": " tris · size ", "امسح الماسك": "Clear mask", "UV: متعمل (": "UV: done (", "اعكس الماسك": "Invert mask", "القطع فشل: ": "cut failed: ", "دقة الريميش": "Remesh resolution", "قوة الطبقة": "Layer strength", "تخفيف لـ ": "Decimate to ", "مفيش شبكة": "No mesh", "المستويات": "Levels", " مثلث · ": " tris · ", "المستوى ": "level ", "ادمج تحت": "Merge down", "الشبكة: ": "Mesh: ", "شبكة UV": "UV mesh", "تخفيف: ": "decimate: ", "ريميش: ": "remesh: ", "الطبقات": "Layers", "اعمل UV": "Make UV", "+ مستوى": "+ Level", "− مستوى": "- Level", " رأس · ": " verts · ", "طبقة ١": "Layer 1", "الماسك": "Mask", "+ طبقة": "+ Layer", "تفاصيل": "Details", "قطع: ": "cut: ", "تسوية": "Flatten", "تقاطع": "Intersect", "ريميش": "Remesh", " مثلث": " tris", "منحوت": "sculpt", "طبقات": "Layers", "مقفول": "closed", " رأس)": " verts)", "طبقة ": "layer ", "تجعيد": "Crease", "تنعيم": "Smooth", "الـUV": "UV", "ماسك": "Mask", " من ": " of ", "اخبز": "Bake", "مخفي": "hidden", "خفّف": "Decimate", "شغال": "on", "خلصت": "Done", "ظاهر": "visible", " رأس": " verts", "أساس": "base", "اطرح": "Subtract", "سحب": "Move", "كرة": "sphere", "نفخ": "Inflate", "قوة": "Strength", "طين": "Clay", "ضغط": "Pinch", "جسم": "body", "رفع": "Raise", "حجم": "Size", "نحت": "sculpt", "ضم": "Union", "٪": "%"};
let rxEn=null;
function enOf(s){
  if(!rxEn){const ks=Object.keys(EN).sort((a,b)=>b.length-a.length).map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"));
    rxEn=new RegExp("(?:"+ks.join("|")+")","g")}
  return s.replace(rxEn,m=>EN[m]!=null?EN[m]:m)
}
function curLang(){try{return (window.kuT&&kuT.cur&&kuT.cur())||"ar"}catch(e){return "ar"}}
const ORG=new WeakMap();
function locNode(n){
  if(!ORG.has(n)&&/[\u0600-\u06FF]/.test(n.data))ORG.set(n,n.data);
  const o=ORG.get(n);if(o==null)return;
  const l=curLang(),want=l==="ar"?o:(l==="en"?enOf(o):(window.kuT?kuT.tr(o):o));
  if(n.data!==want)n.data=want
}
function localize(root){
  if(!root)return;
  root.style.setProperty("direction",curLang()==="ar"?"rtl":"ltr","important");
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;
  while((n=w.nextNode()))locNode(n)
}
let sclRow=null;
function localizeAll(){[panel,sheet,dsheet,sclRow].forEach(localize)}
window.addEventListener("kk-lang",()=>{try{localizeAll()}catch(e){}});
setInterval(()=>{try{localizeAll()}catch(e){}},400);

/* ---------- the panel ---------- */
const BR=[["draw","رفع"],["clay","طين"],["inflate","نفخ"],["flatten","تسوية"],
          ["smooth","تنعيم"],["pinch","ضغط"],["crease","تجعيد"],["move","سحب"],["mask","ماسك"]];
let panel=null;
let BRBTNS=[];      // the brush buttons, wherever they are drawn
function ui(){
  if(panel)return panel;
  const d=document.createElement("div");
  d.id="sclp";
  // the panel's own words, not the dictionary's: kube translates Arabic text to the app's language, and
  // for these five brushes it has its own English for the same words ("Extrude" for a move brush). The
  // panel is Arabic and stays Arabic.
  d.setAttribute("data-no-tr","1");
  d.style.cssText="position:fixed;left:8px;right:8px;bottom:74px;z-index:2147483000;display:none;flex-direction:column;gap:5px;background:#0d1420;border:1px solid #2a3648;border-radius:12px;padding:7px;direction:rtl;font:12px system-ui;color:#e9edf2";
  // the shell places any card it finds with !important, so the panel states its own place the same way
  [["position","fixed"],["top","auto"],["bottom","74px"],["left","8px"],["right","8px"],["z-index","2147483000"],
   ["background","#0d1420"],["border","1px solid #2a3648"],["border-radius","12px"],["padding","7px"],
   ["box-shadow","0 10px 28px #000a"],["direction","rtl"],
   ["box-sizing","border-box"],["max-width","calc(100vw - 16px)"],["overflow","hidden"]]
    .forEach(([k,v])=>d.style.setProperty(k,v,"important"));
  // The brushes are drawn once. The shell's compact step row is their home (it is this workspace's step,
  // the same row every other tool shows its steps in); a page without the shell gets them in the panel.
  // Two places drawing them would be two places owning the same state.
  const rowHost=document.getElementById("ks-sclrow");
  // the row is part of the sculpt surfaces, so it carries its own two languages like the panel does:
  // left to kube's translator it read "Smooth shading" and "Extrude" for two of the brushes
  if(rowHost)rowHost.setAttribute("data-no-tr","1");
  BRBTNS=[];sclRow=rowHost;
  const mkRow=(list,host)=>{
    list.forEach(([k,label])=>{
      const b=document.createElement("button");
      b.textContent=label;b.dataset.b=k;
      if(!host)b.style.cssText="flex:1 1 0;min-width:0;height:32px;padding:0 2px;border-radius:9px;border:1px solid #2f3a4c;background:#182231;color:#e9edf2;font:600 11px system-ui";
      b.onclick=()=>{ST.brush=k;paint()};
      host.appendChild(b);BRBTNS.push(b);
    });
  };
  if(rowHost){
    mkRow(BR,rowHost);           // all nine, mask included: it was in the list but had no button
    d.style.setProperty("bottom","132px","important");   // above the step row, not on top of it
  }else{
    const r1=document.createElement("div"),r2=document.createElement("div");
    [r1,r2].forEach(r=>{r.style.cssText="display:flex;gap:4px;flex-wrap:nowrap;width:100%;box-sizing:border-box";d.appendChild(r)});
    mkRow(BR.slice(0,4),r1);mkRow(BR.slice(4),r2);
  }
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
  const ly=document.createElement("button");
  ly.textContent="طبقات";ly.style.cssText="flex:0 0 62px;height:34px;border-radius:9px;border:1px solid #3a4560;background:#141c2a;color:#c9d6e8;font:600 11px system-ui";
  ly.onclick=()=>toggleSheet(layersSheet(),syncLayers);
  const dt=document.createElement("button");
  dt.textContent="تفاصيل";dt.style.cssText="flex:0 0 62px;height:34px;border-radius:9px;border:1px solid #3a4560;background:#141c2a;color:#c9d6e8;font:600 11px system-ui";
  dt.onclick=()=>toggleSheet(detailSheet(),syncDetail);
  foot.appendChild(u);foot.appendChild(ly);foot.appendChild(dt);foot.appendChild(x);d.appendChild(foot);
  // not on body: kube's shell adopts body's cards into its own fixed, 16 px tall, overflow:auto card, and a
  // fixed panel inside that is clipped to a sliver. On the root element it stays a panel of the viewport.
  document.documentElement.appendChild(d);
  panel=d;
  return d;
}
/* ---------- voxel remesh: the same surface, a new and even mesh ---------- */
// Ported from kk sculpt's retopology, the behaviour the plan was written against. The body is voxelised by
// crossing parity along X, one vertex goes in every cell that straddles the surface, a quad per grid edge
// whose two ends differ, then every new vertex is pulled onto the source surface and two light smoothing
// passes follow, each re-projected, so the shape comes back without the voxel steps. The result has nothing
// to do with the old topology: layers, levels and the mask belong to the old mesh, so a remesh bakes the
// sculpt into the new base and starts the stack again. One step, undone as a whole.
const _cp=new Float64Array(3);
function closestOnTri(px,py,pz,ax,ay,az,bx,by,bz,cx,cy,cz){
  const abx=bx-ax,aby=by-ay,abz=bz-az,acx=cx-ax,acy=cy-ay,acz=cz-az,apx=px-ax,apy=py-ay,apz=pz-az;
  const d1=abx*apx+aby*apy+abz*apz,d2=acx*apx+acy*apy+acz*apz;
  if(d1<=0&&d2<=0){_cp[0]=ax;_cp[1]=ay;_cp[2]=az;return apx*apx+apy*apy+apz*apz}
  const bpx=px-bx,bpy=py-by,bpz=pz-bz;
  const d3=abx*bpx+aby*bpy+abz*bpz,d4=acx*bpx+acy*bpy+acz*bpz;
  if(d3>=0&&d4<=d3){_cp[0]=bx;_cp[1]=by;_cp[2]=bz;return bpx*bpx+bpy*bpy+bpz*bpz}
  const vc=d1*d4-d3*d2;
  if(vc<=0&&d1>=0&&d3<=0){const t=d1/(d1-d3);_cp[0]=ax+abx*t;_cp[1]=ay+aby*t;_cp[2]=az+abz*t;
    const ux=apx-abx*t,uy=apy-aby*t,uz=apz-abz*t;return ux*ux+uy*uy+uz*uz}
  const cpx=px-cx,cpy=py-cy,cpz=pz-cz;
  const d5=abx*cpx+aby*cpy+abz*cpz,d6=acx*cpx+acy*cpy+acz*cpz;
  if(d6>=0&&d5<=d6){_cp[0]=cx;_cp[1]=cy;_cp[2]=cz;return cpx*cpx+cpy*cpy+cpz*cpz}
  const vb=d5*d2-d1*d6;
  if(vb<=0&&d2>=0&&d6<=0){const t=d2/(d2-d6);_cp[0]=ax+acx*t;_cp[1]=ay+acy*t;_cp[2]=az+acz*t;
    const ux=apx-acx*t,uy=apy-acy*t,uz=apz-acz*t;return ux*ux+uy*uy+uz*uz}
  const va=d3*d6-d5*d4;
  if(va<=0&&(d4-d3)>=0&&(d5-d6)>=0){const t=(d4-d3)/((d4-d3)+(d5-d6));
    _cp[0]=bx+(cx-bx)*t;_cp[1]=by+(cy-by)*t;_cp[2]=bz+(cz-bz)*t;
    const ux=bpx-(cx-bx)*t,uy=bpy-(cy-by)*t,uz=bpz-(cz-bz)*t;return ux*ux+uy*uy+uz*uz}
  const den=1/(va+vb+vc),v=vb*den,w=vc*den;
  _cp[0]=ax+abx*v+acx*w;_cp[1]=ay+aby*v+acy*w;_cp[2]=az+abz*v+acz*w;
  const ex=apx-abx*v-acx*w,ey=apy-aby*v-acy*w,ez=apz-abz*v-acz*w;
  return ex*ex+ey*ey+ez*ez;
}
// a voxel rebuild emits its quads in crossing order, so part of them come out wound backwards: walk the
// faces across shared edges, make every face agree with its neighbour, then fix the sign with the volume
function orientFaces(P,arr){
  const Fc=arr.length/3,em=new Map();
  for(let f=0;f<Fc;f++)for(let e=0;e<3;e++){
    const a=arr[f*3+e],b=arr[f*3+(e+1)%3];
    const k=a<b?a+'_'+b:b+'_'+a;
    let l=em.get(k);if(!l){l=[];em.set(k,l)}l.push(f);
  }
  const seen=new Uint8Array(Fc),flip=new Uint8Array(Fc);
  for(let s=0;s<Fc;s++){
    if(seen[s])continue;
    seen[s]=1;const q=[s];
    while(q.length){
      const f=q.pop();
      for(let e=0;e<3;e++){
        const a=arr[f*3+e],b=arr[f*3+(e+1)%3];
        const k=a<b?a+'_'+b:b+'_'+a;
        const l=em.get(k)||[];
        for(const g of l){
          if(g===f||seen[g])continue;
          const dirF=flip[f]?b:a;
          let gs=-1;
          for(let ee=0;ee<3;ee++){const x=arr[g*3+ee],y=arr[g*3+(ee+1)%3];if((x===a&&y===b)||(x===b&&y===a)){gs=x;break}}
          flip[g]=(gs===dirF)?1:0;
          seen[g]=1;q.push(g);
        }
      }
    }
  }
  for(let f=0;f<Fc;f++)if(flip[f]){const t=arr[f*3+1];arr[f*3+1]=arr[f*3+2];arr[f*3+2]=t}
  let vol=0;
  for(let f=0;f<Fc;f++){
    const a=arr[f*3]*3,b=arr[f*3+1]*3,c=arr[f*3+2]*3;
    vol+=(P[a]*(P[b+1]*P[c+2]-P[b+2]*P[c+1])-P[a+1]*(P[b]*P[c+2]-P[b+2]*P[c])+P[a+2]*(P[b]*P[c+1]-P[b+1]*P[c]))/6;
  }
  if(vol<0)for(let f=0;f<Fc;f++){const t=arr[f*3+1];arr[f*3+1]=arr[f*3+2];arr[f*3+2]=t}
  return +vol.toFixed(3);
}
// pull every new vertex onto the closest point of the source surface, then two light Laplacian passes, each
// re-projected, so the voxel steps go and the shape stays
function refineToSource(P,tri,srcP,srcI){
  const Fs=srcI.length/3;
  const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
  for(let i=0;i<srcP.length;i+=3)for(let d=0;d<3;d++){const v=srcP[i+d];if(v<lo[d])lo[d]=v;if(v>hi[d])hi[d]=v}
  const span=Math.max(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2])||1;
  const cs=span/48;
  const ci=(v,d)=>Math.floor((v-lo[d])/cs);
  const key=(x,y,z)=>x+'_'+y+'_'+z;
  const grid=new Map();
  const put=(k,t)=>{let l=grid.get(k);if(!l){l=[];grid.set(k,l)}l.push(t)};
  for(let f=0;f<Fs;f++){
    const a=srcI[f*3]*3,b=srcI[f*3+1]*3,c=srcI[f*3+2]*3;
    const x0=Math.min(srcP[a],srcP[b],srcP[c]),x1=Math.max(srcP[a],srcP[b],srcP[c]);
    const y0=Math.min(srcP[a+1],srcP[b+1],srcP[c+1]),y1=Math.max(srcP[a+1],srcP[b+1],srcP[c+1]);
    const z0=Math.min(srcP[a+2],srcP[b+2],srcP[c+2]),z1=Math.max(srcP[a+2],srcP[b+2],srcP[c+2]);
    for(let x=ci(x0,0);x<=ci(x1,0);x++)for(let y=ci(y0,1);y<=ci(y1,1);y++)for(let z=ci(z0,2);z<=ci(z1,2);z++)put(key(x,y,z),f);
  }
  const project=(px,py,pz)=>{
    let best=1e18,bx=px,by=py,bz=pz;
    const cx=ci(px,0),cy=ci(py,1),cz=ci(pz,2);
    for(let r=0;r<=4;r++){
      let hit=false;
      for(let x=cx-r;x<=cx+r;x++)for(let y=cy-r;y<=cy+r;y++)for(let z=cz-r;z<=cz+r;z++){
        const l=grid.get(key(x,y,z));if(!l)continue;hit=true;
        for(let ii=0;ii<l.length;ii++){
          const f=l[ii],a=srcI[f*3]*3,b=srcI[f*3+1]*3,c=srcI[f*3+2]*3;
          const d2=closestOnTri(px,py,pz,srcP[a],srcP[a+1],srcP[a+2],srcP[b],srcP[b+1],srcP[b+2],srcP[c],srcP[c+1],srcP[c+2]);
          if(d2<best){best=d2;bx=_cp[0];by=_cp[1];bz=_cp[2]}
        }
      }
      if(hit)break;
    }
    return [bx,by,bz,best];
  };
  const nv=P.length/3;
  let maxD=0,sumD=0;
  for(let i=0;i<nv;i++){
    const q=project(P[i*3],P[i*3+1],P[i*3+2]);
    const d=Math.sqrt(Math.max(0,q[3]));
    P[i*3]=q[0];P[i*3+1]=q[1];P[i*3+2]=q[2];
    if(d>maxD)maxD=d;sumD+=d;
  }
  const adj=new Array(nv);
  for(let f=0;f<tri.length/3;f++){
    const a=tri[f*3],b=tri[f*3+1],c=tri[f*3+2];
    (adj[a]||(adj[a]=[])).push(b,c);(adj[b]||(adj[b]=[])).push(a,c);(adj[c]||(adj[c]=[])).push(a,b);
  }
  const tmp=new Float32Array(P.length);
  for(let pass=0;pass<2;pass++){
    for(let i=0;i<nv;i++){
      const l=adj[i];
      if(!l||!l.length){tmp[i*3]=P[i*3];tmp[i*3+1]=P[i*3+1];tmp[i*3+2]=P[i*3+2];continue}
      let ax=0,ay=0,az=0;
      for(let k=0;k<l.length;k++){const j=l[k]*3;ax+=P[j];ay+=P[j+1];az+=P[j+2]}
      ax/=l.length;ay/=l.length;az/=l.length;
      tmp[i*3]=P[i*3]+(ax-P[i*3])*0.5;
      tmp[i*3+1]=P[i*3+1]+(ay-P[i*3+1])*0.5;
      tmp[i*3+2]=P[i*3+2]+(az-P[i*3+2])*0.5;
    }
    for(let i=0;i<nv;i++){
      const q=project(tmp[i*3],tmp[i*3+1],tmp[i*3+2]);
      P[i*3]=q[0];P[i*3+1]=q[1];P[i*3+2]=q[2];
    }
  }
  return {maxD:+maxD.toFixed(4),meanD:+(sumD/nv).toFixed(4)};
}
function voxelQuads(pos,idx,res){
  const V=pos.length/3,F=idx.length/3;
  const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
  for(let i=0;i<V;i++)for(let d=0;d<3;d++){const v=pos[i*3+d];if(v<lo[d])lo[d]=v;if(v>hi[d])hi[d]=v}
  const dim=[hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2]];
  const maxD=Math.max(dim[0],dim[1],dim[2])||1;
  const h=maxD/(res||48);
  const nx=Math.ceil(dim[0]/h)+3,ny=Math.ceil(dim[1]/h)+3,nz=Math.ceil(dim[2]/h)+3;
  const ox=lo[0]-h*1.0137,oy=lo[1]-h*1.0219,oz=lo[2]-h*1.0373;
  const key=(x,y,z)=>((x*ny)+y)*nz+z;
  const cols=new Map();
  for(let f=0;f<F;f++){
    const a=idx[f*3],b=idx[f*3+1],c=idx[f*3+2];
    const p=[[pos[a*3],pos[a*3+1],pos[a*3+2]],[pos[b*3],pos[b*3+1],pos[b*3+2]],[pos[c*3],pos[c*3+1],pos[c*3+2]]]
      .map(q=>[(q[0]-ox)/h,(q[1]-oy)/h,(q[2]-oz)/h]);
    const y0=Math.floor(Math.min(p[0][1],p[1][1],p[2][1])),y1=Math.ceil(Math.max(p[0][1],p[1][1],p[2][1]));
    const z0=Math.floor(Math.min(p[0][2],p[1][2],p[2][2])),z1=Math.ceil(Math.max(p[0][2],p[1][2],p[2][2]));
    if(y1<0||z1<0||y0>=ny||z0>=nz)continue;
    const det=(p[1][1]-p[0][1])*(p[2][2]-p[0][2])-(p[2][1]-p[0][1])*(p[1][2]-p[0][2]);
    if(Math.abs(det)<1e-12)continue;
    for(let y=Math.max(0,y0);y<=Math.min(ny-1,y1);y++)for(let z=Math.max(0,z0);z<=Math.min(nz-1,z1);z++){
      const cy=y+0.5,cz=z+0.5;
      const u=((cy-p[0][1])*(p[2][2]-p[0][2])-(cz-p[0][2])*(p[2][1]-p[0][1]))/det;
      const w=((p[1][1]-p[0][1])*(cz-p[0][2])-(p[1][2]-p[0][2])*(cy-p[0][1]))/det;
      if(u<0||w<0||u+w>1)continue;
      const x=p[0][0]+u*(p[1][0]-p[0][0])+w*(p[2][0]-p[0][0]);
      if(x<0||x>=nx)continue;
      const k=key(0,y,z);let arr=cols.get(k);if(!arr){arr=[];cols.set(k,arr)}
      arr.push(x);
    }
  }
  if(!cols.size)return null;
  const inside=new Uint8Array(nx*ny*nz);
  cols.forEach((arr,k)=>{
    arr.sort((p,q)=>p-q);
    let pi=0;
    for(let x=0;x<nx;x++){
      while(pi<arr.length&&arr[pi]<x+0.5)pi++;
      if(((arr.length-pi)&1)===1)inside[k+x*ny*nz]=1;
    }
  });
  const cellIdx=new Int32Array(nx*ny*nz).fill(-1);
  const qv=[],quads=[];
  const CORN=[[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]];
  const EDG=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
  const cval=(x,y,z)=>inside[key(x,y,z)];
  for(let x=0;x<nx-1;x++)for(let y=0;y<ny-1;y++)for(let z=0;z<nz-1;z++){
    let mask=0,count=0;
    for(let c=0;c<8;c++){const v=cval(x+CORN[c][0],y+CORN[c][1],z+CORN[c][2]);if(v){mask|=1<<c;count++}}
    if(count===0||count===8)continue;
    let sx=0,sy=0,sz=0,n=0;
    for(const e of EDG){
      const a=(mask>>e[0])&1,b=(mask>>e[1])&1;
      if(a===b)continue;
      const A=CORN[e[0]],B=CORN[e[1]];
      sx+=(A[0]+B[0])/2;sy+=(A[1]+B[1])/2;sz+=(A[2]+B[2])/2;n++;
    }
    if(!n)continue;
    cellIdx[key(x,y,z)]=qv.length/3;
    qv.push(ox+(x+sx/n+0.5)*h,oy+(y+sy/n+0.5)*h,oz+(z+sz/n+0.5)*h);
  }
  if(qv.length<9)return null;
  for(let x=0;x<nx-1;x++)for(let y=0;y<ny-1;y++)for(let z=0;z<nz-1;z++){
    const v000=cval(x,y,z);
    if(x<nx-2&&y>0&&z>0&&v000!==cval(x+1,y,z)){
      const q=[cellIdx[key(x,y,z)],cellIdx[key(x,y-1,z)],cellIdx[key(x,y-1,z-1)],cellIdx[key(x,y,z-1)]];
      if(q.every(v=>v>=0))quads.push(q);
    }
    if(y<ny-2&&x>0&&z>0&&v000!==cval(x,y+1,z)){
      const q=[cellIdx[key(x,y,z)],cellIdx[key(x,y,z-1)],cellIdx[key(x-1,y,z-1)],cellIdx[key(x-1,y,z)]];
      if(q.every(v=>v>=0))quads.push(q);
    }
    if(z<nz-2&&x>0&&y>0&&v000!==cval(x,y,z+1)){
      const q=[cellIdx[key(x,y,z)],cellIdx[key(x-1,y,z)],cellIdx[key(x-1,y-1,z)],cellIdx[key(x,y-1,z)]];
      if(q.every(v=>v>=0))quads.push(q);
    }
  }
  if(!quads.length)return null;
  const clean=quads.filter(q=>q[0]!==q[1]&&q[1]!==q[2]&&q[2]!==q[3]&&q[3]!==q[0]);
  const ecount=new Map(),ekey=(a,b)=>a<b?a*4194304+b:b*4194304+a;
  for(const q of clean)for(let i=0;i<4;i++){const k=ekey(q[i],q[(i+1)%4]);ecount.set(k,(ecount.get(k)||0)+1)}
  const kept=clean.filter(q=>{
    for(let i=0;i<4;i++)if((ecount.get(ekey(q[i],q[(i+1)%4]))||0)>2)return false;
    return true;
  });
  const tris=[];
  for(const q of kept)tris.push(q[0],q[1],q[2],q[0],q[2],q[3]);
  const P=new Float32Array(qv),I=new Uint32Array(tris);
  const vol=orientFaces(P,I);
  return {pos:P,idx:I,quads:kept.length,dropped:clean.length-kept.length,vol:vol};
}
// what a mesh is, for the numbers a report quotes: boundary edges, non-manifold edges, separate pieces
function meshDiagnose(pos,idx){
  const F=idx.length/3,ec=new Map();
  const ekey=(a,b)=>a<b?a*4194304+b:b*4194304+a;
  for(let f=0;f<F;f++)for(let e=0;e<3;e++){
    const k=ekey(idx[f*3+e],idx[f*3+(e+1)%3]);
    ec.set(k,(ec.get(k)||0)+1);
  }
  let boundary=0,nonmanifold=0;
  ec.forEach(c=>{if(c===1)boundary++;else if(c>2)nonmanifold++});
  const V=pos.length/3,parent=new Int32Array(V).fill(-1);
  const find=x=>{while(parent[x]>=0)x=parent[x];return x};
  for(let f=0;f<F;f++){
    const a=find(idx[f*3]),b=find(idx[f*3+1]),c=find(idx[f*3+2]);
    if(a!==b)parent[b]=a;
    const ra=find(a),rc=find(c);
    if(ra!==rc)parent[rc]=ra;
  }
  const roots=new Set();
  for(let i=0;i<V;i++)roots.add(find(i));
  return {tris:F,verts:V,boundaryEdges:boundary,nonManifoldEdges:nonmanifold,components:roots.size};
}
function remesh(o,res){
  const scl=o&&o.userData&&o.userData.scl;
  if(!scl||!window.opsApi||!opsApi.pushCustom)return null;
  const m=meshOf(o);
  if(!m)return null;
  const solid=solidInput(o);
  const srcPos=new Float32Array(solid.base);
  const srcIdx=new Uint32Array(solid.idx);
  const t0=performance.now();
  const r=voxelQuads(srcPos,srcIdx,res);
  if(!r)return {error:"الشبكة ما اتقفلتش، جرّب دقة أعلى"};
  const refine=refineToSource(r.pos,r.idx,srcPos,srcIdx);
  const diag=meshDiagnose(r.pos,r.idx);
  const nV=r.pos.length/3;
  const before={base:scl.base,idx:scl.idx,mask:scl.mask,layers:scl.layers,mr:scl.mr,act:scl.act,uv:scl.uv||null};
  const after={base:r.pos,idx:r.idx,mask:new Float32Array(nV),uv:null,
    layers:[{n:"طبقة ١",d:new Float32Array(r.pos.length),v:1,s:1}],mr:null,act:0};
  if(solid.welded&&typeof toast==="function")toast("الـUV اتلغى: الشبكة اتغيّرت");
  const put=st=>{
    scl.base=st.base;scl.idx=st.idx;scl.mask=st.mask;scl.layers=st.layers;scl.mr=st.mr||null;scl.act=st.act||0;
    scl.uv=st.uv||null;
    scl.__layG=null;
    if(window.Hist){Hist.entry(posG(scl));scl.layers.forEach((L,i)=>Hist.entry(layG(scl,i)))}
    rebuild(o);
  };
  put(after);
  opsApi.pushCustom(o,()=>put(before),()=>put(after),r.pos.byteLength);
  syncDetail();
  return {verts:nV,quads:r.quads,dropped:r.dropped,vol:r.vol,tris:diag.tris,
    boundary:diag.boundaryEdges,nonManifold:diag.nonManifoldEdges,components:diag.components,
    refine:refine,ms:Math.round(performance.now()-t0),res:res,
    beforeVerts:srcPos.length/3,beforeTris:srcIdx.length/3};
}

/* ---------- decimate: fewer triangles, same shape ---------- */
// Quadric error metrics, the standard collapse: every vertex carries the error quadric of the faces around
// it, an edge costs the error at its midpoint, and the cheapest edge is collapsed until the triangle count
// is where the user asked. A collapse that would turn a face inside out is refused, and a collapse that
// leaves a vertex with fewer than three faces is refused too, so the surface stays closed.
// Like a remesh it replaces the topology, so it bakes: the layers become the new base, the levels go, the
// mask starts empty. One step.
function quadricsOf(P,I,V){
  const Q=new Float64Array(V*10);
  const add=(v,a,b,c,d)=>{
    const o=v*10;
    Q[o]+=a*a;Q[o+1]+=a*b;Q[o+2]+=a*c;Q[o+3]+=a*d;
    Q[o+4]+=b*b;Q[o+5]+=b*c;Q[o+6]+=b*d;
    Q[o+7]+=c*c;Q[o+8]+=c*d;Q[o+9]+=d*d;
  };
  for(let f=0;f<I.length;f+=3){
    const ia=I[f]*3,ib=I[f+1]*3,ic=I[f+2]*3;
    const ax=P[ia],ay=P[ia+1],az=P[ia+2];
    const ux=P[ib]-ax,uy=P[ib+1]-ay,uz=P[ib+2]-az;
    const vx=P[ic]-ax,vy=P[ic+1]-ay,vz=P[ic+2]-az;
    let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
    const len=Math.hypot(nx,ny,nz);
    if(len<1e-12)continue;
    nx/=len;ny/=len;nz/=len;
    const d=-(nx*ax+ny*ay+nz*az);
    add(I[f],nx,ny,nz,d);add(I[f+1],nx,ny,nz,d);add(I[f+2],nx,ny,nz,d);
  }
  return Q;
}
function quadErr(Q,a,b,x,y,z){
  const o1=a*10,o2=b*10;
  const q0=Q[o1]+Q[o2],q1=Q[o1+1]+Q[o2+1],q2=Q[o1+2]+Q[o2+2],q3=Q[o1+3]+Q[o2+3];
  const q4=Q[o1+4]+Q[o2+4],q5=Q[o1+5]+Q[o2+5],q6=Q[o1+6]+Q[o2+6];
  const q7=Q[o1+7]+Q[o2+7],q8=Q[o1+8]+Q[o2+8],q9=Q[o1+9]+Q[o2+9];
  return q0*x*x+2*q1*x*y+2*q2*x*z+2*q3*x+q4*y*y+2*q5*y*z+2*q6*y+q7*z*z+2*q8*z+q9;
}
function decimate(o,targetTris){
  const scl=o&&o.userData&&o.userData.scl;
  if(!scl||!window.opsApi||!opsApi.pushCustom)return null;
  const m=meshOf(o);
  if(!m)return null;
  const solid=solidInput(o);
  const t0=performance.now();
  const P=Float32Array.from(solid.base);
  const I=Int32Array.from(scl.idx);
  const V=P.length/3,F=I.length/3;
  const target=Math.max(8,Math.min(F-1,Math.round(targetTris)));
  const vf=new Array(V);
  for(let i=0;i<V;i++)vf[i]=[];
  for(let f=0;f<F;f++){vf[I[f*3]].push(f);vf[I[f*3+1]].push(f);vf[I[f*3+2]].push(f)}
  const dead=new Uint8Array(F),gone=new Uint8Array(V);
  const Q=quadricsOf(P,I,V);
  // a simple binary heap of edges, validated when popped: a vertex that has moved or died makes its old
  // entries stale, and they are dropped then
  const heap=[];
  const push=(a,b)=>{
    if(a>b){const t=a;a=b;b=t}
    const mx=(P[a*3]+P[b*3])/2,my=(P[a*3+1]+P[b*3+1])/2,mz=(P[a*3+2]+P[b*3+2])/2;
    const c=Math.max(0,quadErr(Q,a,b,mx,my,mz));
    const e={a,b,c,mx,my,mz};
    heap.push(e);
    let i=heap.length-1;
    while(i>0){const p=(i-1)>>1;if(heap[p].c<=heap[i].c)break;const t=heap[p];heap[p]=heap[i];heap[i]=t;i=p}
  };
  const pop=()=>{
    if(!heap.length)return null;
    const top=heap[0],last=heap.pop();
    if(heap.length){heap[0]=last;let i=0;for(;;){
      const l=i*2+1,r=l+1;let s=i;
      if(l<heap.length&&heap[l].c<heap[s].c)s=l;
      if(r<heap.length&&heap[r].c<heap[s].c)s=r;
      if(s===i)break;const t=heap[s];heap[s]=heap[i];heap[i]=t;i=s;
    }}
    return top;
  };
  const seen=new Set();
  for(let f=0;f<F;f++)for(let e=0;e<3;e++){
    const a=I[f*3+e],b=I[f*3+(e+1)%3];
    const k=a<b?a*4194304+b:b*4194304+a;
    if(seen.has(k))continue;seen.add(k);push(a,b);
  }
  let tris=F;
  const nrm=(a,b,c,out)=>{ // normal of the face, written into out
    const ax=P[a*3],ay=P[a*3+1],az=P[a*3+2];
    const ux=P[b*3]-ax,uy=P[b*3+1]-ay,uz=P[b*3+2]-az;
    const vx=P[c*3]-ax,vy=P[c*3+1]-ay,vz=P[c*3+2]-az;
    out[0]=uy*vz-uz*vy;out[1]=uz*vx-ux*vz;out[2]=ux*vy-uy*vx;
    return out;
  };
  const n0=[0,0,0],n1=[0,0,0];
  let mark=null,counted=null,markId=0;
  let collapsed=0,refused=0;
  while(tris>target){
    const e=pop();
    if(!e)break;
    const a=e.a,b=e.b;
    if(gone[a]||gone[b]){continue}
    // the edge must still exist
    let shared=0;
    for(let k=0;k<vf[a].length;k++){
      const f=vf[a][k];
      if(dead[f])continue;
      if(I[f*3]===b||I[f*3+1]===b||I[f*3+2]===b)shared++;
    }
    if(!shared)continue;
    // link condition: a and b may only share the vertices of the faces they already share, or the collapse
    // pinches the surface and leaves an edge with more than two faces on it
    if(!mark||mark.length!==V){mark=new Int32Array(V);counted=new Int32Array(V);markId=0}
    markId++;
    for(let k=0;k<vf[a].length;k++){
      const f=vf[a][k];
      if(dead[f])continue;
      mark[I[f*3]]=markId;mark[I[f*3+1]]=markId;mark[I[f*3+2]]=markId;
    }
    // each common neighbour counts once, however many faces b shares with it
    let common=0;
    for(let k=0;k<vf[b].length;k++){
      const f=vf[b][k];
      if(dead[f])continue;
      for(let q=0;q<3;q++){
        const w=I[f*3+q];
        if(w!==b&&w!==a&&mark[w]===markId&&counted[w]!==markId){counted[w]=markId;common++}
      }
    }
    // an interior edge has exactly the two opposite vertices in common; more means the collapse pinches
    if(common!==shared){refused++;continue}
    // the faces around a and b must survive the move without turning inside out. The move is judged with
    // both ends at the midpoint - that is where the two vertices end up - and a face that names both of them
    // is one of the faces that disappears, so it is not judged at all.
    let ok=true;
    const px=P[a*3],py=P[a*3+1],pz=P[a*3+2];
    const qx=P[b*3],qy=P[b*3+1],qz=P[b*3+2];
    const check=(v)=>{
      for(let k=0;k<vf[v].length;k++){
        const f=vf[v][k];
        if(dead[f])continue;
        const i0=I[f*3],i1=I[f*3+1],i2=I[f*3+2];
        const hasA=i0===a||i1===a||i2===a,hasB=i0===b||i1===b||i2===b;
        if(hasA&&hasB)continue;
        nrm(i0,i1,i2,n0);
        P[a*3]=e.mx;P[a*3+1]=e.my;P[a*3+2]=e.mz;
        P[b*3]=e.mx;P[b*3+1]=e.my;P[b*3+2]=e.mz;
        nrm(i0,i1,i2,n1);
        P[a*3]=px;P[a*3+1]=py;P[a*3+2]=pz;
        P[b*3]=qx;P[b*3+1]=qy;P[b*3+2]=qz;
        const d=n0[0]*n1[0]+n0[1]*n1[1]+n0[2]*n1[2];
        if(d<=0){ok=false;return}
      }
    };
    check(a);if(ok)check(b);
    if(!ok){refused++;continue}
    // collapse b into a
    P[a*3]=e.mx;P[a*3+1]=e.my;P[a*3+2]=e.mz;
    for(let k=0;k<vf[b].length;k++){
      const f=vf[b][k];
      if(dead[f])continue;
      let hits=0;
      for(let q=0;q<3;q++)if(I[f*3+q]===b){I[f*3+q]=a;hits++}
      if(hits>1){dead[f]=1;tris--;continue}
      // a face that now names a twice is degenerate
      if(I[f*3]===I[f*3+1]||I[f*3+1]===I[f*3+2]||I[f*3]===I[f*3+2]){dead[f]=1;tris--;continue}
      vf[a].push(f);
    }
    vf[b].length=0;
    gone[b]=1;
    for(let q=0;q<10;q++)Q[a*10+q]+=Q[b*10+q];
    collapsed++;
    // the neighbours of a have new costs
    const nb=new Set();
    for(let k=0;k<vf[a].length;k++){
      const f=vf[a][k];
      if(dead[f])continue;
      for(let q=0;q<3;q++){const w=I[f*3+q];if(w!==a)nb.add(w)}
    }
    nb.forEach(w=>{if(!gone[w])push(a,w)});
    if(performance.now()-t0>8000)break;
  }
  // keep the vertices something still uses
  const remap=new Int32Array(V).fill(-1);
  const newPos=[],newIdx=[];
  for(let f=0;f<F;f++){
    if(dead[f])continue;
    for(let q=0;q<3;q++){
      const v=I[f*3+q];
      if(remap[v]<0){remap[v]=newPos.length/3;newPos.push(P[v*3],P[v*3+1],P[v*3+2])}
      newIdx.push(remap[v]);
    }
  }
  if(newIdx.length<12)return {error:"التخفيف وصّل لأقل من شبكة صالحة"};
  const base=new Float32Array(newPos),idx=new Uint32Array(newIdx);
  const diag=meshDiagnose(base,idx);
  const nV=base.length/3;
  const before={base:scl.base,idx:scl.idx,mask:scl.mask,layers:scl.layers,mr:scl.mr,act:scl.act,uv:scl.uv||null};
  const after={base,idx,mask:new Float32Array(nV),uv:null,
    layers:[{n:"طبقة ١",d:new Float32Array(base.length),v:1,s:1}],mr:null,act:0};
  if(solid.welded&&typeof toast==="function")toast("الـUV اتلغى: الشبكة اتغيّرت");
  const put=st=>{
    scl.base=st.base;scl.idx=st.idx;scl.mask=st.mask;scl.layers=st.layers;scl.mr=st.mr||null;scl.act=st.act||0;
    scl.uv=st.uv||null;
    scl.__layG=null;
    if(window.Hist){Hist.entry(posG(scl));scl.layers.forEach((L,i)=>Hist.entry(layG(scl,i)))}
    rebuild(o);
  };
  put(after);
  opsApi.pushCustom(o,()=>put(before),()=>put(after),base.byteLength);
  syncDetail();
  return {verts:nV,tris:diag.tris,boundary:diag.boundaryEdges,nonManifold:diag.nonManifoldEdges,
    components:diag.components,collapsed,refused,ms:Math.round(performance.now()-t0),
    beforeVerts:V,beforeTris:F,target:target};
}

/* ---------- boolean: cut one closed body with another ---------- */
// kube already carries manifold-3d for its own boolean (md-edit's mfBool), so a sculpt body is cut with the
// same library instead of a second implementation: the body and the tool go in as world-space triangles,
// the answer comes back as world-space triangles and is written back into the body's local space. The
// result is a new mesh, so it bakes exactly like a remesh - layers into the shape, levels gone, mask empty.
// The tool object is hidden, not deleted, so the press can be taken back by showing it again.
function boolTargets(o){
  const out=[];
  items().forEach(x=>{
    if(!x||x===o)return;
    if(x.visible===false)return;
    let m=null;
    try{x.traverse(c=>{if(!m&&c.isMesh&&c.geometry&&c.geometry.attributes&&c.geometry.attributes.position)m=c})}catch(e){}
    if(m)out.push({obj:x,mesh:m,name:(x.name||"جسم")});
  });
  return out;
}
async function boolWith(o,op,target){
  const scl=o&&o.userData&&o.userData.scl;
  if(!scl)return {error:"مفيش جسم نحت مختار"};
  if(!target)return {error:"اختار جسم تاني للقطع"};
  if(!window.edApi||!edApi.bool)return {error:"مكتبة القطع مش محمّلة"};
  const body=meshOf(o);
  if(!body)return {error:"مفيش شبكة للجسم"};
  // the viewport shows a sculpt body at a reduced level of detail (md-lod), and cutting that proxy would
  // throw the detail away: both sides go in at full resolution, built from the body's own arrays
  const fullMesh=(ob,solidData)=>{
    const src=meshOf(ob);
    if(!src)return null;
    const g=new THREE.BufferGeometry();
    const oscl=ob.userData&&ob.userData.scl;
    if(oscl){
      const pos=new Float32Array((solidData&&solidData.base?solidData.base:oscl.base).length);
      if(solidData&&solidData.base)pos.set(solidData.base);
      else dispInto(oscl,pos);
      g.setAttribute("position",new THREE.BufferAttribute(pos,3));
      g.setIndex(new THREE.BufferAttribute(new Uint32Array(solidData&&solidData.idx?solidData.idx:oscl.idx),1));
    }else{
      g.setAttribute("position",src.geometry.attributes.position.clone());
      if(src.geometry.index)g.setIndex(src.geometry.index.clone());
    }
    const t=new THREE.Mesh(g);
    t.matrixAutoUpdate=false;
    ob.updateWorldMatrix(true,false);
    // the matrix is what updateWorldMatrix composes from, so it has to be set, not only matrixWorld
    t.matrix.copy(ob.matrixWorld);
    t.matrixWorld.copy(ob.matrixWorld);
    return t;
  };
  const solid=solidInput(o);
  const bodyFull=fullMesh(o,solid),toolFull=fullMesh(target);
  if(!bodyFull||!toolFull)return {error:"مفيش شبكة كاملة للقطع"};
  const t0=performance.now();
  let res=null;
  try{res=await edApi.bool(op,[bodyFull],[toolFull])}
  catch(e){return {error:"القطع فشل: "+String((e&&e.message)||e)}}
  if(!res||!res.indices||!res.indices.length)return {error:"القطع رجع فاضي — اتأكد إن الجسمين مقفولين"};
  const inv=new THREE.Matrix4().copy(body.matrixWorld).invert();
  const v=new THREE.Vector3();
  const pos=new Float32Array(res.positions.length);
  for(let i=0;i<res.positions.length;i+=3){
    v.set(res.positions[i],res.positions[i+1],res.positions[i+2]).applyMatrix4(inv);
    pos[i]=v.x;pos[i+1]=v.y;pos[i+2]=v.z;
  }
  const idx=new Uint32Array(res.indices);
  const diag=meshDiagnose(pos,idx);
  const nV=pos.length/3;
  const before={base:scl.base,idx:scl.idx,mask:scl.mask,layers:scl.layers,mr:scl.mr,act:scl.act,uv:scl.uv||null};
  const after={base:pos,idx,mask:new Float32Array(nV),uv:null,
    layers:[{n:"طبقة ١",d:new Float32Array(pos.length),v:1,s:1}],mr:null,act:0};
  const put=st=>{
    scl.base=st.base;scl.idx=st.idx;scl.mask=st.mask;scl.layers=st.layers;scl.mr=st.mr||null;scl.act=st.act||0;
    scl.uv=st.uv||null;
    scl.__layG=null;
    if(window.Hist){Hist.entry(posG(scl));scl.layers.forEach((L,i)=>Hist.entry(layG(scl,i)))}
    rebuild(o);
  };
  put(after);
  let hid=false;
  try{if(target.parent){target.visible=false;hid=true}}catch(e){}
  if(window.opsApi&&opsApi.pushCustom)opsApi.pushCustom(o,()=>{put(before);if(hid)target.visible=true},
    ()=>{put(after);if(hid)target.visible=false},pos.byteLength);
  if(solid.welded)uvLostNote();
  syncDetail();
  return {tris:diag.tris,verts:diag.verts,boundary:diag.boundaryEdges,nonManifold:diag.nonManifoldEdges,
    components:diag.components,volume:res.volume,status:res.status,genus:res.genus,
    ms:Math.round(performance.now()-t0),op:op,beforeVerts:before.base.length/3,beforeTris:before.idx.length/3,
    hidTarget:hid};
}

/* ---------- UV: a projection the body can be textured with ---------- */
// The first UV slice is a spherical projection, not an unwrap: every vertex gets a u from the angle around
// the body's vertical axis and a v from its height. A face that crosses the seam at the back is given
// duplicated vertices so its u runs 0.9 to 1.1 instead of 0.9 to 0.1 - the strip that would otherwise be
// smeared across the whole texture. Duplicating vertices changes the topology, so it bakes like a remesh:
// layers into the shape, levels gone, mask carried across to the copies.
function projectUV(o){
  const scl=o&&o.userData&&o.userData.scl;
  if(!scl||!window.opsApi||!opsApi.pushCustom)return {error:"مفيش جسم نحت"};
  const m=meshOf(o);
  if(!m)return {error:"مفيش شبكة"};
  const t0=performance.now();
  const pos=new Float32Array(scl.base.length);
  dispInto(scl,pos);
  const V=pos.length/3;
  let cx=0,cy=0,cz=0;
  for(let i=0;i<V;i++){cx+=pos[i*3];cy+=pos[i*3+1];cz+=pos[i*3+2]}
  cx/=V;cy/=V;cz/=V;
  let rad=0;
  for(let i=0;i<V;i++){const dx=pos[i*3]-cx,dy=pos[i*3+1]-cy,dz=pos[i*3+2]-cz;const r=Math.hypot(dx,dy,dz);if(r>rad)rad=r}
  rad=rad||1;
  const u=new Float32Array(V),v=new Float32Array(V);
  for(let i=0;i<V;i++){
    const dx=pos[i*3]-cx,dy=pos[i*3+1]-cy,dz=pos[i*3+2]-cz;
    u[i]=0.5+Math.atan2(dz,dx)/(Math.PI*2);
    v[i]=0.5-Math.asin(Math.max(-1,Math.min(1,dy/rad)))/Math.PI;
  }
  const srcIdx=scl.idx;
  const F=srcIdx.length/3;
  const dupPos=[],dupMask=[],dupUv=[];
  const map=new Map();
  const dupe=(i,plus)=>{
    const k=i*(plus?2:1)+(plus?1:0);
    let id=map.get(k);
    if(id===undefined){
      id=V+dupPos.length/3;
      dupPos.push(pos[i*3],pos[i*3+1],pos[i*3+2]);
      dupMask.push(scl.mask?scl.mask[i]||0:0);
      dupUv.push(u[i]+1,v[i]);
      map.set(k,id);
    }
    return id;
  };
  const idx=[];
  let seamFaces=0;
  for(let f=0;f<F;f++){
    const a=srcIdx[f*3],b=srcIdx[f*3+1],c=srcIdx[f*3+2];
    const us=[u[a],u[b],u[c]];
    const mn=Math.min(us[0],us[1],us[2]),mx=Math.max(us[0],us[1],us[2]);
    const cross=(mx-mn)>0.5;
    if(cross)seamFaces++;
    const pick=(i)=>{
      if(!cross)return i;
      // the vertices on the low side of the seam move to the other copy of themselves, with u past 1
      return u[i]<0.5?dupe(i,true):i;
    };
    idx.push(pick(a),pick(b),pick(c));
  }
  const nV=V+dupPos.length/3;
  const base=new Float32Array(nV*3);
  base.set(pos);
  if(dupPos.length)base.set(dupPos,V*3);
  const mask=new Float32Array(nV);
  if(scl.mask)mask.set(scl.mask);
  if(dupMask.length)mask.set(dupMask,V);
  const uv=new Float32Array(nV*2);
  for(let i=0;i<V;i++){uv[i*2]=u[i];uv[i*2+1]=v[i]}
  for(let i=0;i<dupUv.length;i++)uv[V*2+i]=dupUv[i];
  const newIdx=new Uint32Array(idx);
  const diag=meshDiagnose(base,newIdx);
  const before={base:scl.base,idx:scl.idx,mask:scl.mask,layers:scl.layers,mr:scl.mr,act:scl.act,uv:scl.uv||null};
  const after={base,idx:newIdx,mask,uv,
    layers:[{n:"طبقة ١",d:new Float32Array(base.length),v:1,s:1}],mr:null,act:0};
  const put=st=>{
    scl.base=st.base;scl.idx=st.idx;scl.mask=st.mask;scl.uv=st.uv||null;
    scl.layers=st.layers;scl.mr=st.mr||null;scl.act=st.act||0;
    scl.__layG=null;
    if(window.Hist){Hist.entry(posG(scl));scl.layers.forEach((L,i)=>Hist.entry(layG(scl,i)))}
    rebuild(o);
  };
  put(after);
  opsApi.pushCustom(o,()=>put(before),()=>put(after),uv.byteLength);
  syncDetail();
  return {verts:nV,dupes:nV-V,seamFaces,tris:diag.tris,boundary:diag.boundaryEdges,
    nonManifold:diag.nonManifoldEdges,components:diag.components,ms:Math.round(performance.now()-t0),
    beforeVerts:V,uvCount:nV};
}
// a checker on the body, drawn from the UVs: the only honest way to see that the projection is right
let checkerTex=null;
function checker(){
  if(checkerTex)return checkerTex;
  const c=document.createElement("canvas");
  c.width=c.height=128;
  const g=c.getContext("2d");
  for(let y=0;y<8;y++)for(let x=0;x<8;x++){
    g.fillStyle=(x+y)%2?"#e8e2d8":"#5b6472";
    g.fillRect(x*16,y*16,16,16);
  }
  g.fillStyle="#d24";
  g.fillRect(0,0,128,3);
  checkerTex=new THREE.CanvasTexture(c);
  checkerTex.wrapS=checkerTex.wrapT=THREE.RepeatWrapping;
  return checkerTex;
}
function uvPreview(o,on){
  const m=meshOf(o);
  if(!m)return false;
  if(on){
    if(!o.userData.scl.uv)return false;
    m.material.map=checker();
    m.material.vertexColors=false;
    m.material.color.setHex(0xffffff);
    m.material.needsUpdate=true;
  }else{
    m.material.map=null;
    m.material.vertexColors=true;
    m.material.needsUpdate=true;
  }
  return true;
}

/* ---------- the UV seam, and what a topology change does to the UVs ---------- */
// A projected body carries duplicated vertices along the seam, which is how a texture gets a clean edge
// there - but it also leaves the mesh open along that line, and a boolean or a remesh would see an open
// surface instead of the solid it is. So the seam is welded back before any operation that needs a closed
// solid, and the UVs are dropped at the same time: the welded mesh has fewer vertices and the old u,v
// values would name the wrong ones. Any change to the topology invalidates the UVs; a stroke does not.
function weldArrays(scl){
  const pos=scl.base,V=pos.length/3;
  const key=(i)=>Math.round(pos[i*3]*1e5)+','+Math.round(pos[i*3+1]*1e5)+','+Math.round(pos[i*3+2]*1e5);
  const byKey=new Map(),remap=new Int32Array(V).fill(-1);
  const newPos=[],newMask=[];
  for(let i=0;i<V;i++){
    const k=key(i);
    let id=byKey.get(k);
    if(id===undefined){
      id=newPos.length/3;
      byKey.set(k,id);
      newPos.push(pos[i*3],pos[i*3+1],pos[i*3+2]);
      newMask.push(scl.mask?scl.mask[i]||0:0);
    }
    remap[i]=id;
  }
  const merged=V-newPos.length/3;
  if(merged<=0)return null;
  const idx=[];
  for(let f=0;f<scl.idx.length;f+=3){
    const a=remap[scl.idx[f]],b=remap[scl.idx[f+1]],c=remap[scl.idx[f+2]];
    if(a===b||b===c||a===c)continue;
    idx.push(a,b,c);
  }
  if(idx.length<12)return null;
  return {base:new Float32Array(newPos),idx:new Uint32Array(idx),mask:new Float32Array(newMask),merged:merged,
    layers:scl.layers.map(L=>({n:L.n,v:L.v,s:L.s,d:new Float32Array(newPos.length)}))};
}
// what an operation that needs a closed solid should work on. A body with UVs has a welded seam, so it is
// prepared here without touching the body: if the operation then fails or is refused, the body, its UVs and
// the other object are exactly as they were.
function solidInput(o){
  const scl=o&&o.userData&&o.userData.scl;
  if(!scl)return null;
  if(!scl.uv)return {base:scl.base,idx:scl.idx,mask:scl.mask,layers:scl.layers,welded:false};
  const w=weldArrays(scl);
  if(!w)return {base:scl.base,idx:scl.idx,mask:scl.mask,layers:scl.layers,welded:false};
  return {base:w.base,idx:w.idx,mask:w.mask,layers:w.layers,welded:true,merged:w.merged};
}
// said out loud when the change does land, not before it is known to have landed
function uvLostNote(){
  if(typeof toast==="function")toast("الـUV اتلغى: الشبكة اتغيّرت");
}

/* ---------- sheets: the layers and the detail ---------- */
// both sheets are fixed, opaque and closed by their own ✕, so neither pushes the panel around on a 360 px
// screen. The shell places any card it finds with !important, so they state their place the same way.
let sheet=null,dsheet=null;
function sheetBox(id){
  const d=document.createElement("div");
  d.id=id;
  d.setAttribute("data-no-tr","1");
  [["position","fixed"],["top","auto"],["bottom","74px"],["left","8px"],["right","8px"],["z-index","2147483001"],
   ["display","none"],["flex-direction","column"],["gap","4px"],["background","#0d1420"],
   ["border","1px solid #2a3648"],["border-radius","12px"],["padding","7px"],["box-shadow","0 10px 28px #000c"],
   ["direction","rtl"],["font","12px system-ui"],["color","#e9edf2"],["box-sizing","border-box"],
   ["max-width","calc(100vw - 16px)"],["max-height","56vh"],["overflow","auto"]]
    .forEach(([k,v])=>d.style.setProperty(k,v,"important"));
  document.documentElement.appendChild(d);
  return d;
}
function lbtn(label,fn,style){
  const b=document.createElement("button");
  b.textContent=label;
  b.style.cssText="height:28px;border-radius:8px;border:1px solid #2f3a4c;background:#182231;color:#e9edf2;font:600 11px system-ui;padding:0 8px;white-space:nowrap;box-sizing:border-box"+(style||"");
  b.onclick=fn;return b;
}
function sheetHead(d,title){
  const head=document.createElement("div");
  // the sheet scrolls its contents; the heading stays at the top of the scroll box so the title and the
  // close button are never clipped by the panel's own edge
  head.style.cssText="display:flex;align-items:center;gap:6px;position:sticky;top:0;z-index:2;background:#0d1420;margin:-1px 0 2px;padding:3px 0";
  const t=document.createElement("span");
  t.textContent=title;
  t.style.cssText="flex:1;font:600 12px system-ui;color:#c9d6e8";
  head.appendChild(t);
  head.appendChild(lbtn("✕",()=>closeSheet(d),";flex:0 0 34px"));
  d.appendChild(head);
}
// the display is set with !important too, so toggling it has to be done the same way or the sheet never shows
function toggleSheet(sh,fill){
  const open=sh.style.getPropertyValue("display")==="flex";
  sh.style.setProperty("display",open?"none":"flex","important");
  if(open)closeSheet(sh);
  else{
    if(panel)panel.style.setProperty("display","none","important");
    if(fill)fill();
  }
}
// closing a sheet brings the brush panel back: the two are alternatives, not a stack
function closeSheet(sh){
  if(sh)sh.style.setProperty("display","none","important");
  if(panel&&ST.on)panel.style.setProperty("display","flex","important");
}
function layersSheet(){if(!sheet)sheet=sheetBox("scllay");return sheet}
function detailSheet(){if(!dsheet)dsheet=sheetBox("scldet");return dsheet}
function syncLayers(){
  if(!sheet)return;
  const o=ST.obj,scl=o&&o.userData.scl;
  sheet.innerHTML="";
  if(!scl)return;
  sheetHead(sheet,"طبقات النحت ("+scl.layers.length+")");
  scl.layers.forEach((L,i)=>{
    const row=document.createElement("div");
    row.style.cssText="display:flex;align-items:center;gap:4px;padding:3px;border-radius:8px;box-sizing:border-box;background:"+
      (i===scl.act?"#1b2b40":"#111926")+";border:1px solid "+(i===scl.act?"#3f6ea8":"#212c3c");
    row.appendChild(lbtn(L.v?"ظاهر":"مخفي",()=>layerVis(o,i),
      ";flex:0 0 46px;padding:0 2px;color:"+(L.v?"#c9d6e8":"#ff9d9d")+";background:"+(L.v?"#182231":"#241820")));
    row.appendChild(lbtn(L.n+(L.s!==undefined&&L.s!==1?" ×"+L.s.toFixed(2):""),()=>layerPick(o,i),
      ";flex:1 1 0;min-width:0;overflow:hidden;text-overflow:ellipsis;text-align:right;background:transparent;border-color:transparent"));
    row.appendChild(lbtn("✕",()=>{if(scl.layers.length>1)layerDel(o,i)},";flex:0 0 30px;padding:0;color:#ff9d9d"));
    sheet.appendChild(row);
  });
  const acts=document.createElement("div");
  acts.style.cssText="display:flex;gap:4px;margin-top:2px";
  acts.appendChild(lbtn("+ طبقة",()=>layerAdd(o),";flex:1"));
  acts.appendChild(lbtn("ادمج تحت",()=>layerMerge(o,scl.act),";flex:1"));
  acts.appendChild(lbtn("اخبز",()=>layerBake(o),";flex:1"));
  sheet.appendChild(acts);
  const w=document.createElement("label");
  w.style.cssText="display:flex;align-items:center;gap:6px;margin-top:2px";
  const lb=document.createElement("span");
  lb.textContent="قوة الطبقة";lb.style.cssText="flex:0 0 62px;color:#9fb0c6;font-size:11px";
  const r=document.createElement("input");
  r.type="range";r.min=0;r.max=200;
  r.value=Math.round((scl.layers[scl.act]&&scl.layers[scl.act].s!==undefined?scl.layers[scl.act].s:1)*100);
  r.style.cssText="flex:1 1 0;min-width:0;height:22px";
  // the slider moves the body while it is dragged; the step is recorded when it is let go
  r.onchange=()=>layerStrength(o,+r.value/100);
  w.appendChild(lb);w.appendChild(r);sheet.appendChild(w);
}
function syncDetail(){
  if(!dsheet)return;
  const o=ST.obj,scl=o&&o.userData.scl;
  dsheet.innerHTML="";
  if(!scl)return;
  sheetHead(dsheet,"تفاصيل الجسم");
  const row=document.createElement("div");
  row.style.cssText="display:flex;gap:4px";
  row.appendChild(lbtn("تفصيل ديناميكي: "+(ST.dyn?"شغال":"مقفول"),()=>{ST.dyn=ST.dyn?0:1;syncDetail()},";flex:1"));
  dsheet.appendChild(row);
  const w=document.createElement("label");
  w.style.cssText="display:flex;align-items:center;gap:6px";
  const lb=document.createElement("span");
  lb.textContent="مقدار التفصيل";lb.style.cssText="flex:0 0 84px;color:#9fb0c6;font-size:11px";
  const r=document.createElement("input");
  r.type="range";r.min=1;r.max=4;r.step=1;r.value=ST.detail;
  r.style.cssText="flex:1 1 0;min-width:0;height:22px";
  r.oninput=()=>{ST.detail=+r.value};
  w.appendChild(lb);w.appendChild(r);dsheet.appendChild(w);
  const m=meshOf(o);
  const V=m?m.geometry.attributes.position.array.length/3:0;
  const mr=scl.mr;
  const info=document.createElement("div");
  info.textContent=mr?("المستوى "+(mr.cur+1)+" من "+mr.I.length+" · "+V.toLocaleString()+" رأس"):(V.toLocaleString()+" رأس · من غير مستويات");
  info.style.cssText="color:#9fb0c6;font-size:11px";
  dsheet.appendChild(info);
  const acts=document.createElement("div");
  acts.style.cssText="display:flex;gap:4px";
  acts.appendChild(lbtn("+ مستوى",()=>{mrUp(o);syncDetail()},";flex:1"));
  acts.appendChild(lbtn("− مستوى",()=>{mrDown(o);syncDetail()},";flex:1"));
  acts.appendChild(lbtn("امسح المستويات",()=>{mrDrop(o);syncDetail()},";flex:1"));
  dsheet.appendChild(acts);
  // remesh: the body comes back as an even mesh. Layers, levels and the mask belong to the old mesh, so the
  // sculpt is baked into the new one - the sheet says that before the hand presses it
  const diagInfo=document.createElement("div");
  const dm=meshDiagnose(m?m.geometry.attributes.position.array:new Float32Array(0),scl.idx);
  diagInfo.textContent="الشبكة: "+dm.tris.toLocaleString()+" مثلث · "+dm.verts.toLocaleString()+" رأس";
  diagInfo.style.cssText="color:#9fb0c6;font-size:11px";
  dsheet.appendChild(diagInfo);
  const rw=document.createElement("label");
  rw.style.cssText="display:flex;align-items:center;gap:6px";
  const rl=document.createElement("span");
  rl.textContent="دقة الريميش";rl.style.cssText="flex:0 0 84px;color:#9fb0c6;font-size:11px";
  const rr=document.createElement("input");
  rr.type="range";rr.min=16;rr.max=96;rr.step=8;rr.value=ST.remeshRes||48;
  rr.style.cssText="flex:1 1 0;min-width:0;height:22px";
  rr.oninput=()=>{ST.remeshRes=+rr.value};
  rw.appendChild(rl);rw.appendChild(rr);dsheet.appendChild(rw);
  const acts2=document.createElement("div");
  acts2.style.cssText="display:flex;gap:4px";
  acts2.appendChild(lbtn("ريميش",()=>{
    const r=remesh(o,ST.remeshRes||48);
    if(r&&r.error){if(typeof toast==="function")toast(r.error)}
    else if(r&&typeof toast==="function")toast("ريميش: "+r.verts.toLocaleString()+" رأس · "+r.tris.toLocaleString()+" مثلث");
    syncDetail();
  },";flex:1"));
  dsheet.appendChild(acts2);
  // decimate: fewer triangles for the same shape
  const dw=document.createElement("label");
  dw.style.cssText="display:flex;align-items:center;gap:6px";
  const dl=document.createElement("span");
  dl.textContent="تخفيف لـ "+(ST.decPct||50)+"٪";dl.style.cssText="flex:0 0 90px;color:#9fb0c6;font-size:11px";
  const dr=document.createElement("input");
  dr.type="range";dr.min=10;dr.max=90;dr.step=10;dr.value=ST.decPct||50;
  dr.style.cssText="flex:1 1 0;min-width:0;height:22px";
  dr.oninput=()=>{ST.decPct=+dr.value;dl.textContent="تخفيف لـ "+ST.decPct+"٪"};
  dw.appendChild(dl);dw.appendChild(dr);dsheet.appendChild(dw);
  const acts3=document.createElement("div");
  acts3.style.cssText="display:flex;gap:4px";
  acts3.appendChild(lbtn("خفّف",()=>{
    const t=Math.round((scl.idx.length/3)*(ST.decPct||50)/100);
    const r=decimate(o,t);
    if(r&&r.error){if(typeof toast==="function")toast(r.error)}
    else if(r&&typeof toast==="function")toast("تخفيف: "+r.tris.toLocaleString()+" مثلث · "+r.verts.toLocaleString()+" رأس");
    syncDetail();
  },";flex:1"));
  dsheet.appendChild(acts3);
  // a rebuild of the topology does three separate things, so they are said as three separate lines
  const warn=document.createElement("div");
  warn.style.cssText="margin-top:2px;padding:5px 6px;border-radius:8px;background:#1a1520;border:1px solid #3a2b40;color:#e3c9d4;font-size:10px;line-height:1.5";
  const wh=document.createElement("div");
  wh.textContent="الريميش والتخفيف والقطع بيغيّروا الشبكة، فبيحصل الآتي:";
  wh.style.cssText="font-weight:600;color:#f0c6d6;margin-bottom:2px";
  warn.appendChild(wh);
  const lines=[["الطبقات","بتتخبز في الشكل — تفضل طبقة واحدة فيها كل النحت"],
   ["المستويات","بتتشال خالص — مفيش مستويات تقسيم بعد كده، وتبدأ من جديد"],
   ["الماسك","بيتفضى — الرؤوس الجديدة مش هي نفس الرؤوس"]];
  // said before the press, and only when it is true: a body with UVs loses them, a body without has none
  if(scl.uv)lines.push(["الـUV","هيتلغى — الإسقاط متخزن لكل رأس، والشبكة الجديدة رؤوسها مختلفة"]);
  lines.forEach(([k,v])=>{
    const row=document.createElement("div");
    const b=document.createElement("b");
    b.textContent=k+": ";
    b.style.color="#f0c6d6";
    row.appendChild(b);
    row.appendChild(document.createTextNode(v));
    warn.appendChild(row);
  });
  dsheet.appendChild(warn);
  // boolean: cut this body with another object in the room, through kube's own manifold-3d
  const tg=boolTargets(o);
  const brow=document.createElement("div");
  brow.style.cssText="display:flex;gap:4px;align-items:center;margin-top:2px";
  const sel=document.createElement("select");
  sel.style.cssText="flex:1 1 0;min-width:0;height:34px;line-height:1.2;padding:0 6px;border-radius:8px;border:1px solid #2f3a4c;background:#182231;color:#e9edf2;font:600 12px system-ui;box-sizing:border-box";
  sel.setAttribute("data-no-tr","1");
  if(!tg.length){
    const op2=document.createElement("option");
    op2.textContent="مفيش جسم تاني في الغرفة";
    sel.appendChild(op2);
  }else{
    tg.forEach((t,i)=>{
      const op2=document.createElement("option");
      op2.value=String(i);op2.textContent=t.name;
      sel.appendChild(op2);
    });
  }
  // the tool starts on another sculpt body if there is one: that is the body the hand was just working on
  if(tg.length){
    const pref=tg.findIndex(t=>t.obj.userData&&t.obj.userData.scl);
    sel.value=String(pref>=0?pref:0);
  }
  brow.appendChild(sel);
  dsheet.appendChild(brow);
  const acts4=document.createElement("div");
  acts4.style.cssText="display:flex;gap:4px";
  const runBool=(op)=>{
    const i=+sel.value;
    const t=tg[i];
    if(!t){if(typeof toast==="function")toast("مفيش جسم تاني للقطع");return}
    boolWith(o,op,t.obj).then(r=>{
      if(r&&r.error){if(typeof toast==="function")toast(r.error)}
      else if(r&&typeof toast==="function")toast("قطع: "+r.tris.toLocaleString()+" مثلث · حجم "+r.volume);
      syncDetail();
    });
  };
  acts4.appendChild(lbtn("ضم",()=>runBool("union"),";flex:1"));
  acts4.appendChild(lbtn("اطرح",()=>runBool("sub"),";flex:1"));
  acts4.appendChild(lbtn("تقاطع",()=>runBool("inter"),";flex:1"));
  dsheet.appendChild(acts4);
  // UV: a spherical projection, and a checker to see it with
  const urow=document.createElement("div");
  urow.style.cssText="display:flex;gap:4px;margin-top:2px";
  urow.appendChild(lbtn(scl.uv?"UV: متعمل ("+Math.round(scl.uv.length/2).toLocaleString()+" رأس)":"UV: مش متعمل",()=>{}, ";flex:1;background:#141c2a;color:#9fb0c6"));
  dsheet.appendChild(urow);
  const uacts=document.createElement("div");
  uacts.style.cssText="display:flex;gap:4px";
  uacts.appendChild(lbtn("اعمل UV",()=>{
    const r=projectUV(o);
    if(r&&r.error){if(typeof toast==="function")toast(r.error)}
    else if(r&&typeof toast==="function")toast("UV: "+r.dupes+" رأس زيادة على الوصلة · "+r.seamFaces+" وش عند الوصلة");
    syncDetail();
  },";flex:1"));
  uacts.appendChild(lbtn("شبكة UV",()=>{
    ST.uvPrev=!ST.uvPrev;
    if(!uvPreview(o,ST.uvPrev)){ST.uvPrev=false;if(typeof toast==="function")toast("اعمل UV الأول")}
    syncDetail();
  },";flex:1;background:"+(ST.uvPrev?"#3b6df0":"#182231")));
  dsheet.appendChild(uacts);
  const note=document.createElement("div");
  note.textContent="المستويات بتحتاج الطبقات مخبوزة الأول";
  note.style.cssText="color:#7f8ea6;font-size:10px";
  dsheet.appendChild(note);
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
  syncLayers();
  BRBTNS.forEach(b=>{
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
    // what the hand was on before sculpt mode, so leaving puts the app back on it
    ST.prev=o||null;
    if(!o||!o.userData||!o.userData.scl){
      const list=items().filter(x=>x.userData&&x.userData.scl);
      o=list[0]||null;
    }
    if(!o){const ic=icosphere(5);o=makeScl({base:ic.base,idx:ic.idx,layers:null},"كرة");o.position.set(0,1.05,0);try{opsApi.resync()}catch(e){}}
    ST.obj=o;ST.mesh=meshOf(o);ST.on=1;ST.pointers=0;ST.stroke=null;
    d.style.display="flex";paint();
    // sculpt is its own workspace: the shell's step row is for the other tools, and behind this panel it
    // showed as a row of half-cut chips in the 18 px gap above the bar
    document.documentElement.classList.add("scl-on");
    try{select(o)}catch(e){}
    shell(o,1);
    sculptRig(1,o);
    return o;
  }
  strokeAbort();
  sculptRig(0,ST.obj);
  if(ST.obj)shell(ST.obj,0);
  ST.on=0;ST.obj=null;ST.stroke=null;ST.pointers=0;
  if(d)d.style.display="none";
  // the app is left exactly where it was: the body that was selected before sculpt mode is selected again
  const pv=ST.prev;ST.prev=null;
  if(pv&&pv.parent){try{select(pv)}catch(e){}}
  document.documentElement.classList.remove("scl-on");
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
  layerAdd,layerPick,layerVis,layerDel,layerBake,layerMerge,layerStrength,syncLayers,
  refine,mrUp,mrDown,mrDrop,syncDetail,weldArrays,solidInput,uvLostNote,remesh,decimate,boolWith,boolTargets,projectUV,uvPreview,voxelQuads,meshDiagnose,
  importScene,exportScene,
  // one dab at a local point, for a test or a script: the same path a finger takes
  dab:(o,p,R,strength,brush,delta)=>dab(o,p,R,strength,brush,delta),
  icosphere
};
// kube's selection shell is two pink copies of the body, and it is put back whenever the app re-selects the
// object - after a level change, an undo, a click. Hiding it once is not enough: while the hand is sculpting
// the copies are kept away every frame, or they fight the body for the same pixels and the surface reads as
// a dust of pink dashes. Three children at most, so this costs nothing.
(function shellGuard(){
  requestAnimationFrame(shellGuard);
  if(!ST.on||!ST.obj)return;
  // the sculpt light belongs to the view, not to the room: keep it aimed while the camera orbits, and keep its
  // values if anything else re-applies the room's lighting mid-session
  if(rig)rigTick();
  const o=ST.obj,scl=o.userData&&o.userData.scl;
  if(!scl)return;
  const body=scl.__body;
  o.traverse(c=>{if(c!==body&&c.isMesh&&c.visible)c.visible=false});
})();
// the entry point: one button, until the shell grows a sculpt workspace of its own
(function boot(){
  const b=document.createElement("button");
  b.id="sclbtn";   // the shell hides this once it has its own entry in the bar (kk-steps)
  b.textContent="نحت";
  b.title="نحت";
  b.style.cssText="position:fixed;left:8px;top:150px;z-index:2147482000;width:56px;height:40px;border-radius:12px;border:1px solid #2a3648;background:#0d1420;color:#e9edf2;font:600 13px system-ui;display:flex;align-items:center;justify-content:center";
  [["position","fixed"],["left","8px"],["top","150px"],["width","56px"],["height","40px"],
   ["background","#0d1420"],["color","#e9edf2"],["border","1px solid #2a3648"],["border-radius","12px"],
   ["box-shadow","0 6px 18px #000a"],["z-index","2147482000"],["display","flex"],["align-items","center"],["justify-content","center"]]
    .forEach(([k,v])=>b.style.setProperty(k,v,"important"));
  b.onclick=()=>window.Scl.toggle();
  document.body.appendChild(b);
})();
try{window.kuT&&kuT.add({en:{"نحت":"Sculpt","رفع":"Draw","نفخ":"Inflate","تسوية":"Flatten","طين":"Clay","تنعيم":"Smooth","ضغط":"Pinch","تجعيد":"Crease","سحب":"Move","ماسك":"Mask","امسح الماسك":"Clear mask","اعكس الماسك":"Invert mask","حجم":"Size","قوة":"Strength","خلصت":"Done","منحوت":"Sculpted","كرة":"Sphere","طبقة ١":"Layer 1","طبقة ":"Layer "}})}catch(e){}
})();
