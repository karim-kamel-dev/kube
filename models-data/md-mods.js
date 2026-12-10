// ===== the modifier stack engine =====
// An object keeps a base mesh and an ordered list of modifiers. This is what turns the two into the
// mesh you see: base -> mirror -> array -> bevel -> subdivision, one step at a time, with a cache on
// every step so dragging a number only rebuilds the step it belongs to and everything after it.
//
// It is geometry only. No window, no buttons, no THREE: the page passes a BufferGeometry in and gets
// one back, and a test can run the whole stack on plain arrays in node.
//
// The object contract (the window and the save format both already use it):
//   o.userData.__baseGeo   the untouched mesh the stack starts from (a BufferGeometry clone)
//   o.userData.mods        [{type:'mirror',p:{...}}, ...] in the order they are applied
//   o.userData.__modKey    written here, so a caller can tell whether the stack moved
// A saved modifier may also arrive flat ({t:'bevel',w:0.12,seg:2}); both shapes are read.
//
// Types and parameters:
//   mirror  {axis:'X'|'Y'|'Z', clip:bool, merge:number}      clip holds the negative side at 0,
//                                                             merge welds the seam by position
//   array   {count, dx, dy, dz}                               count copies, stepped by the offset
//   bevel   {w:number, seg:1..8, limit:degrees}               every edge sharper than limit, chamfered
//                                                             at width w; seg>1 rounds it
//   subd    {level:1..3}                                      Catmull-Clark through md-ccsurf.js,
//                                                             honouring the object's creases
//   solid   {thick, offset}                                   kept because the rail's thicken row and
//                                                             older scenes use it
//
// API:
//   Mods.evaluate(o)          rebuild what needs rebuilding, put the result on o.geometry, return ms
//   Mods.applyAt(o,i)         bake modifier i into the base and drop it
//   Mods.add(o,type,p)        append a modifier (defaults per type), return its index
//   Mods.removeAt(o,i) / Mods.move(o,i,to)
//   Mods.list(o) / Mods.base(o) / Mods.invalidate(o) / Mods.ms(o) / Mods.built(o)
//   Mods.mesh(o)              the base mesh in plain form {p,i,g}, for tests and for export
(function(global){
'use strict';
var VERSION=1;
var BEVEL_SHARE=0.15; // bevel width as a share of the object's smallest side
var now=(typeof performance!=='undefined'&&performance.now)?function(){return performance.now()}:function(){return Date.now()};

function T(m){return m?(m.type||m.t):''}
function P(m){return (m&&m.p)?m.p:m}
function isNum(x){return typeof x==='number'&&isFinite(x)}

// ===== the mesh the engine works on: positions, index, and the material ranges over the index =====
function readGeo(src){
 if(!src)return null;
 if(src.p&&src.i)return {p:src.p,i:src.i,g:src.g||[{start:0,count:src.i.length,materialIndex:0}],u:src.u||null};
 var g=src.geometry||src;
 if(!g.attributes||!g.attributes.position)return null;
 var pos=g.attributes.position,p=Array.prototype.slice.call(pos.array),i=null;
 if(g.index)i=Array.prototype.slice.call(g.index.array);
 else{var n=pos.count;i=new Array(n);for(var k=0;k<n;k++)i[k]=k}
 var gs=(g.groups&&g.groups.length)?g.groups.map(function(x){return {start:x.start,count:x.count,materialIndex:x.materialIndex||0}})
  :[{start:0,count:i.length,materialIndex:0}];
 var u=(g.attributes&&g.attributes.uv)?Array.prototype.slice.call(g.attributes.uv.array):null;
 return {p:p,i:i,g:gs,u:u};
}
function writeGeo(mesh){
 if(!mesh)return null;
 if(typeof THREE==='undefined')return {p:mesh.p,i:mesh.i,g:mesh.g,u:mesh.u||null};
 var g=new THREE.BufferGeometry();
 var pos2=mesh.p.length/3;
 g.setAttribute('position',new THREE.Float32BufferAttribute(mesh.p,3));
 g.setIndex(mesh.i);
 mesh.g.forEach(function(x){g.addGroup(x.start,x.count,x.materialIndex||0)});
 if(mesh.u&&mesh.u.length===pos2*2)g.setAttribute('uv',new THREE.Float32BufferAttribute(mesh.u,2));
 g.computeVertexNormals();
 g.computeBoundingSphere();
 g.computeBoundingBox();
 return g;
}

function cloneGeo(g){
 if(!g)return null;
 if(typeof g.clone==='function')return g.clone();
 var m=readGeo(g);
 return m?{p:m.p.slice(),i:m.i.slice(),g:m.g.map(function(x){return {start:x.start,count:x.count,materialIndex:x.materialIndex}}),u:m.u?m.u.slice():null}:null;
}

// ===== triangle mesh -> polygon mesh, the way the edit layer sees it =====
// Weld by position (1e-4, the app's own tolerance), then join neighbouring triangles into one face when
// they share an edge, sit in the same material and their normals agree to within 1.8 degrees - the same
// test and the same threshold buildCore uses, so the stack subdivides the polygons the user would see
// in edit mode and not a triangle soup.
var COS_MERGE=0.9995;
function polygons(mesh,opts){
 opts=opts||{};
 var tol=opts.weld===undefined?1e-4:+opts.weld;
 var P0=mesh.p,idx=mesh.i,UV=mesh.u||null;
 var gs=(mesh.g&&mesh.g.length)?mesh.g:[{start:0,count:idx.length,materialIndex:0}];
 var V=[],vmap=new Map(),weldId=new Int32Array(P0.length/3);
 var inv=tol>0?1/tol:1e5;
 for(var v=0;v<P0.length/3;v++){
  var x=P0[v*3],y=P0[v*3+1],z=P0[v*3+2];
  var k=Math.round(x*inv)+','+Math.round(y*inv)+','+Math.round(z*inv);
  var id=vmap.get(k);
  if(id===undefined){id=V.length;V.push([x,y,z]);vmap.set(k,id)}
  weldId[v]=id;
 }
 var tris=[];
 gs.forEach(function(gr){
  var end=Math.min(gr.start+gr.count,idx.length);
  for(var i=gr.start;i+2<end;i+=3){
   var a=weldId[idx[i]],b=weldId[idx[i+1]],c=weldId[idx[i+2]];
   if(a===b||b===c||a===c)continue;
   var A=V[a],B=V[b],C=V[c];
   var ux=B[0]-A[0],uy=B[1]-A[1],uz=B[2]-A[2],vx=C[0]-A[0],vy=C[1]-A[1],vz=C[2]-A[2];
   var nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
   var L=Math.sqrt(nx*nx+ny*ny+nz*nz);
   if(L<1e-14)continue;
   var t={v:[a,b,c],n:[nx/L,ny/L,nz/L],mat:gr.materialIndex||0,uv:null};
   if(UV&&UV.length>=idx[i+2]*2+1)t.uv=[[UV[idx[i]*2],UV[idx[i]*2+1]],[UV[idx[i+1]*2],UV[idx[i+1]*2+1]],[UV[idx[i+2]*2],UV[idx[i+2]*2+1]]];
   tris.push(t);
  }
 });
 if(!tris.length)return {V:V,F:[],dropped:0,tris:tris};
 var emap=new Map(),eTris=[];
 for(var ti=0;ti<tris.length;ti++){
  var t2=tris[ti];
  for(var k2=0;k2<3;k2++){
   var p1=t2.v[k2],p2=t2.v[(k2+1)%3],lo=p1<p2?p1:p2,hi=p1<p2?p2:p1,key=lo*1000003+hi;
   var e=emap.get(key);
   if(e===undefined){e=eTris.length;emap.set(key,e);eTris.push([])}
   eTris[e].push(ti);
  }
 }
 var faceOf=new Int32Array(tris.length).fill(-1),groups=[];
 for(var s2=0;s2<tris.length;s2++){
  if(faceOf[s2]>=0)continue;
  var fid=groups.length,grp=[s2],q=[s2];
  faceOf[s2]=fid;
  while(q.length){
   var cur=tris[q.pop()];
   for(var k3=0;k3<3;k3++){
    var a3=cur.v[k3],b3=cur.v[(k3+1)%3],lo3=a3<b3?a3:b3,hi3=a3<b3?b3:a3;
    var list=eTris[emap.get(lo3*1000003+hi3)];
    if(!list)continue;
    for(var li=0;li<list.length;li++){
     var nt=list[li];
     if(faceOf[nt]>=0)continue;
     var o=tris[nt];
     if(o.mat!==cur.mat)continue;
     var d=o.n[0]*cur.n[0]+o.n[1]*cur.n[1]+o.n[2]*cur.n[2];
     if(d<COS_MERGE)continue;
     faceOf[nt]=fid;grp.push(nt);q.push(nt);
    }
   }
  }
  groups.push(grp);
 }
 var F=[],dropped=0;
 for(var fi=0;fi<groups.length;fi++){
  var grp2=groups[fi],cnt=new Map(),dir=new Map();
  for(var gi=0;gi<grp2.length;gi++){
   var t3=tris[grp2[gi]];
   for(var k4=0;k4<3;k4++){
    var x1=t3.v[k4],x2=t3.v[(k4+1)%3],kk=(x1<x2?x1:x2)*1000003+(x1<x2?x2:x1);
    cnt.set(kk,(cnt.get(kk)||0)+1);
    if(!dir.has(kk))dir.set(kk,[x1,x2]);
   }
  }
  // boundary edges of this face group, as directed pairs: a boundary edge is the one edge of the group
  // that only one of its triangles holds. Walking them in their own direction gives the ring.
  var bEdges=[],nb=0;
  cnt.forEach(function(n,kk){if(n!==1)return;bEdges.push(dir.get(kk));nb++});
  if(!nb){dropped++;continue}
  var adj=new Map(),ptr=new Map();
  for(var be=0;be<bEdges.length;be++){
   var from=bEdges[be][0];
   if(!adj.has(from)){adj.set(from,[]);ptr.set(from,0)}
   adj.get(from).push(be);
  }
  var usedE=new Uint8Array(bEdges.length),loops=[],okAll=true;
  for(var b0=0;b0<bEdges.length;b0++){
   if(usedE[b0])continue;
   var startV=bEdges[b0][0],cur2=bEdges[b0][1],loop=[startV],seenV=new Set([startV]),guard=0,ok=true;
   usedE[b0]=1;
   while(guard++<100000){
    if(cur2===startV)break;
    if(seenV.has(cur2)){ok=false;break}
    seenV.add(cur2);loop.push(cur2);
    var outs=adj.get(cur2);
    if(!outs){ok=false;break}
    var pi=ptr.get(cur2),pick=-1;
    while(pi<outs.length){if(!usedE[outs[pi]]){pick=outs[pi];break}pi++}
    ptr.set(cur2,pi);
    if(pick<0){ok=false;break}
    usedE[pick]=1;
    cur2=bEdges[pick][1];
   }
   if(ok&&loop.length>=3)loops.push(loop);else okAll=false;
  }
  var total=0;loops.forEach(function(l){total+=l.length});
  if(!loops.length||total!==nb){dropped++;continue}
  loops.sort(function(x,y){return y.length-x.length});
  F.push({v:loops[0],mat:tris[grp2[0]].mat,tri:grp2,extra:loops.slice(1)});
 }
 // a face with more than one ring (a face round a hole) is left as its own triangles: the tools below
 // would have to carry the hole through, and a hole in a primitive is rare enough not to pay for it
 var out=[];
 F.forEach(function(f){
  if(f.extra&&f.extra.length){
   dropped++;
   f.tri.forEach(function(ti2){out.push({v:tris[ti2].v.slice(),mat:tris[ti2].mat,uv:tris[ti2].uv?tris[ti2].uv.slice():null})});
  }else{
   // the uv of each corner comes from the triangle that supplied it, so a seam inside a face keeps both
   // sides instead of one corner's uv winning for the whole ring
   var map2=null;
   if(UV){
    map2=new Map();
    for(var gi2=0;gi2<f.tri.length;gi2++){
     var tt=tris[f.tri[gi2]];
     if(!tt.uv)continue;
     for(var c3=0;c3<3;c3++)if(!map2.has(tt.v[c3]))map2.set(tt.v[c3],tt.uv[c3]);
    }
   }
   var uvs=null;
   if(map2){
    uvs=[];
    var okUv=true;
    for(var j2=0;j2<f.v.length;j2++){
     var hit2=map2.get(f.v[j2]);
     if(!hit2){okUv=false;break}
     uvs.push(hit2);
    }
    if(!okUv)uvs=null;
   }
   out.push({v:f.v,mat:f.mat,uv:uvs});
  }
 });
 return {V:V,F:out,dropped:dropped,tris:tris};
}

// polygon mesh -> indexed triangles, welded by position so the result has real topology: the closed /
// open-edge checks and the next modifier both read it, and a duplicated corner would read as a hole
function triFromPolys(polys,tol){
 tol=tol===undefined?1e-6:tol;
 var V=polys.V,F=polys.F,inv=1/tol;
 var hasUv=false;
 for(var f0=0;f0<F.length;f0++)if(F[f0].uv){hasUv=true;break}
 // one vertex per position, or per position-and-uv when the faces carry uv: a seam stays a seam and a
 // corner with the same uv on both sides stays one vertex
 var pos=[],uvs=[],map=new Map();
 var welded=!!polys.welded;
 if(welded&&!hasUv){
  for(var w0=0;w0<V.length;w0++)pos.push(V[w0][0],V[w0][1],V[w0][2]);
  var byMat0=new Map();
  F.forEach(function(f){
   var mat=f.mat||0,ring=f.v,ids=[];
   for(var j=0;j<ring.length;j++){
    var id=ring[j];
    if(ids.length&&ids[ids.length-1]===id)continue;
    ids.push(id);
   }
   while(ids.length>1&&ids[0]===ids[ids.length-1])ids.pop();
   if(ids.length<3)return;
   if(!byMat0.has(mat))byMat0.set(mat,[]);
   var arr0=byMat0.get(mat);
   for(var k3=1;k3+1<ids.length;k3++)arr0.push(ids[0],ids[k3],ids[k3+1]);
  });
  var ind0=[],g0=[];
  Array.from(byMat0.keys()).sort(function(a,b){return a-b}).forEach(function(mat){
   var arr1=byMat0.get(mat);
   if(!arr1.length)return;
   g0.push({start:ind0.length,count:arr1.length,materialIndex:mat});
   for(var k4=0;k4<arr1.length;k4++)ind0.push(arr1[k4]);
  });
  return {p:pos,i:ind0,g:g0,u:null};
 }
 function vid(id,uv){
  var q=V[id];
  var k=welded?(''+id):(Math.round(q[0]*inv)+','+Math.round(q[1]*inv)+','+Math.round(q[2]*inv));
  if(hasUv)k+='|'+(uv?(Math.round(uv[0]*1e6)+','+Math.round(uv[1]*1e6)):'-');
  var hit=map.get(k);
  if(hit!==undefined)return hit;
  var nid=pos.length/3;
  pos.push(q[0],q[1],q[2]);
  if(hasUv)uvs.push(uv?uv[0]:0,uv?uv[1]:0);
  map.set(k,nid);
  return nid;
 }
 var byMat=new Map();
 F.forEach(function(f){
  var mat=f.mat||0,ring=f.v,ids=[];
  for(var j=0;j<ring.length;j++){
   var id=vid(ring[j],(f.uv&&f.uv[j])?f.uv[j]:null);
   if(ids.length&&ids[ids.length-1]===id)continue;
   ids.push(id);
  }
  while(ids.length>1&&ids[0]===ids[ids.length-1])ids.pop();
  if(ids.length<3)return;
  if(!byMat.has(mat))byMat.set(mat,[]);
  var arr=byMat.get(mat);
  for(var k2=1;k2+1<ids.length;k2++)arr.push(ids[0],ids[k2],ids[k2+1]);
 });
 var ind=[],g=[];
 Array.from(byMat.keys()).sort(function(a,b){return a-b}).forEach(function(mat){
  var arr=byMat.get(mat);
  if(!arr.length)return;
  g.push({start:ind.length,count:arr.length,materialIndex:mat});
  for(var k=0;k<arr.length;k++)ind.push(arr[k]);
 });
 return {p:pos,i:ind,g:g,u:(hasUv&&uvs.length===pos.length/3*2)?uvs:null};
}

// ===== mirror =====
function mirror(mesh,pr){
 var ax=pr.axis==='Y'?1:(pr.axis==='Z'?2:0);
 var p=mesh.p.slice(),i=mesh.i,n=p.length/3;
 if(pr.clip){for(var k=0;k<p.length;k+=3)if(p[k+ax]<0)p[k+ax]=0}
 for(var v=0;v<n*3;v+=3)p.push(p[v],p[v+1],p[v+2]);
 for(var vv=0;vv<n;vv++){var o=(n+vv)*3;p[o+ax]=-p[vv*3+ax]}
 var ind=i.slice();
 for(var t=0;t<i.length;t+=3)ind.push(i[t]+n,i[t+2]+n,i[t+1]+n);
 var gs=mesh.g.map(function(x){return {start:x.start,count:x.count,materialIndex:x.materialIndex}});
 mesh.g.forEach(function(x){gs.push({start:x.start+i.length,count:x.count,materialIndex:x.materialIndex})});
 var out={p:p,i:ind,g:gs,u:null};
 if(mesh.u&&mesh.u.length===n*2)out.u=mesh.u.concat(mesh.u);
 // merge is the width of the seam, not a weld of the whole mesh: a vertex within merge of the plane and
 // its own copy are one vertex. Welding everything would close the uv seam of a real model and eat the
 // duplicated poles of a sphere, which is not what the mirror row is asking for.
 if(isNum(pr.merge)&&pr.merge>0)out=seamWeld(out,ax,pr.merge,n);
 return out;
}
function seamWeld(mesh,ax,tol,n){
 var p=mesh.p,i=mesh.i,remap=new Int32Array(p.length/3);
 for(var v=0;v<p.length/3;v++)remap[v]=v;
 for(var k=0;k<n;k++)if(Math.abs(p[k*3+ax])<=tol)remap[n+k]=k;
 var ind=[],gs=[],keep=new Int32Array(p.length/3).fill(-1),pos=[],uvs=null;
 if(mesh.u&&mesh.u.length===p.length/3*2)uvs=[];
 for(var v2=0;v2<p.length/3;v2++){
  var r=remap[v2];
  if(r!==v2){keep[v2]=keep[r];continue}
  keep[v2]=pos.length/3;
  pos.push(p[v2*3],p[v2*3+1],p[v2*3+2]);
  if(uvs)uvs.push(mesh.u[v2*2],mesh.u[v2*2+1]);
 }
 mesh.g.forEach(function(gr){
  var start=ind.length,end=Math.min(gr.start+gr.count,i.length);
  for(var t=gr.start;t+2<end;t+=3){
   var a=keep[remap[i[t]]],b=keep[remap[i[t+1]]],c=keep[remap[i[t+2]]];
   if(a===b||b===c||a===c)continue;
   ind.push(a,b,c);
  }
  if(ind.length>start)gs.push({start:start,count:ind.length-start,materialIndex:gr.materialIndex});
 });
 if(uvs&&uvs.length!==pos.length/3*2)uvs=null;
 return {p:pos,i:ind,g:gs.length?gs:[{start:0,count:ind.length,materialIndex:0}],u:uvs};
}
function weldMesh(mesh,tol){
 var p=mesh.p,i=mesh.i,map=new Map(),out=[],remap=new Int32Array(p.length/3),inv=1/tol;
 for(var v=0;v<p.length/3;v++){
  var k=Math.round(p[v*3]*inv)+','+Math.round(p[v*3+1]*inv)+','+Math.round(p[v*3+2]*inv);
  var hit=map.get(k);
  if(hit===undefined){map.set(k,out.length/3);remap[v]=out.length/3;out.push(p[v*3],p[v*3+1],p[v*3+2])}
  else remap[v]=hit;
 }
 var ind=[],gs=[],uvs=null;
 if(mesh.u&&mesh.u.length===p.length/3*2){
  uvs=[];
  for(var v2=0;v2<out.length/3;v2++)uvs.push(0,0);
  for(var v3=0;v3<p.length/3;v3++){uvs[remap[v3]*2]=mesh.u[v3*2];uvs[remap[v3]*2+1]=mesh.u[v3*2+1]}
 }
 mesh.g.forEach(function(gr){
  var start=ind.length,end=Math.min(gr.start+gr.count,i.length);
  for(var t=gr.start;t+2<end;t+=3){
   var a=remap[i[t]],b=remap[i[t+1]],c=remap[i[t+2]];
   if(a===b||b===c||a===c)continue;
   ind.push(a,b,c);
  }
  if(ind.length>start)gs.push({start:start,count:ind.length-start,materialIndex:gr.materialIndex});
 });
 return {p:out,i:ind,g:gs.length?gs:[{start:0,count:ind.length,materialIndex:0}],u:uvs};
}

// ===== array =====
function array(mesh,pr){
 var c=Math.max(1,Math.min(2000,Math.round(pr.count||1)));
 var dx=+pr.dx||0,dy=+pr.dy||0,dz=+pr.dz||0;
 var n=mesh.p.length/3,pos=[],ind=[],gs=[],uvs=(mesh.u&&mesh.u.length===n*2)?[]:null;
 for(var k=0;k<c;k++){
  if(uvs)for(var uk=0;uk<mesh.u.length;uk++)uvs.push(mesh.u[uk]);
  for(var v=0;v<mesh.p.length;v+=3)pos.push(mesh.p[v]+dx*k,mesh.p[v+1]+dy*k,mesh.p[v+2]+dz*k);
  for(var t=0;t<mesh.i.length;t++)ind.push(mesh.i[t]+n*k);
  mesh.g.forEach(function(gr){gs.push({start:gr.start+mesh.i.length*k,count:gr.count,materialIndex:gr.materialIndex})});
 }
 return {p:pos,i:ind,g:gs,u:uvs};
}

// ===== solidify (kept: the rail's thicken row and older scenes call it) =====
function solid(mesh,pr){
 var p=mesh.p,i=mesh.i;
 var t=Math.max(0.0005,+pr.thick||0.05);
 var o=Math.max(-1,Math.min(1,pr.offset===undefined?-1:+pr.offset));
 var dof=t*(o+1)/2,dif=t*(o-1)/2;
 var vn=p.length/3;
 var wm=new Int32Array(vn),seen=new Map(),uniq=0;
 for(var v=0;v<vn;v++){
  var kk=Math.round(p[v*3]*1e5)+','+Math.round(p[v*3+1]*1e5)+','+Math.round(p[v*3+2]*1e5);
  var hit=seen.get(kk);
  if(hit===undefined){seen.set(kk,uniq);wm[v]=uniq++}else wm[v]=hit;
 }
 var acc=new Float64Array(uniq*3);
 for(var t2=0;t2<i.length;t2+=3){
  var a=i[t2]*3,b=i[t2+1]*3,c=i[t2+2]*3;
  var ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2];
  var vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2];
  var nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
  var w0=wm[i[t2]],w1=wm[i[t2+1]],w2=wm[i[t2+2]];
  acc[w0*3]+=nx;acc[w0*3+1]+=ny;acc[w0*3+2]+=nz;
  acc[w1*3]+=nx;acc[w1*3+1]+=ny;acc[w1*3+2]+=nz;
  acc[w2*3]+=nx;acc[w2*3+1]+=ny;acc[w2*3+2]+=nz;
 }
 var nv=new Float64Array(p.length);
 for(var v2=0;v2<vn;v2++){
  var u2=wm[v2],ax=acc[u2*3],ay=acc[u2*3+1],az=acc[u2*3+2];
  var L=Math.sqrt(ax*ax+ay*ay+az*az)||1;
  nv[v2*3]=ax/L;nv[v2*3+1]=ay/L;nv[v2*3+2]=az/L;
 }
 var pos=[],ind=[];
 for(var v3=0;v3<vn;v3++)pos.push(p[v3*3]+nv[v3*3]*dof,p[v3*3+1]+nv[v3*3+1]*dof,p[v3*3+2]+nv[v3*3+2]*dof);
 for(var v4=0;v4<vn;v4++)pos.push(p[v4*3]+nv[v4*3]*dif,p[v4*3+1]+nv[v4*3+1]*dif,p[v4*3+2]+nv[v4*3+2]*dif);
 for(var t3=0;t3<i.length;t3+=3)ind.push(i[t3],i[t3+1],i[t3+2]);
 for(var t4=0;t4<i.length;t4+=3)ind.push(i[t4]+vn,i[t4+2]+vn,i[t4+1]+vn);
 var cnt=new Map(),dir=new Map();
 for(var t5=0;t5<i.length;t5+=3){
  for(var k5=0;k5<3;k5++){
   var a5=i[t5+k5],b5=i[t5+(k5+1)%3];
   var ua=wm[a5],ub=wm[b5];
   if(ua===ub)continue;
   var key=ua<ub?(ua+'_'+ub):(ub+'_'+ua);
   cnt.set(key,(cnt.get(key)||0)+1);
   if(!dir.has(key))dir.set(key,[a5,b5]);
  }
 }
 cnt.forEach(function(n6,key){
  if(n6!==1)return;
  var d=dir.get(key);if(!d)return;
  var a6=d[0],b6=d[1];
  ind.push(a6,b6,b6+vn,a6,b6+vn,a6+vn);
 });
 var gs2=mesh.g.map(function(gr){return {start:gr.start,count:gr.count,materialIndex:gr.materialIndex}});
 var uvs=(mesh.u&&mesh.u.length===vn*2)?mesh.u.concat(mesh.u):null;
 return {p:pos,i:ind,g:gs2.length?gs2:[{start:0,count:ind.length,materialIndex:0}],u:uvs};
}

// ===== bevel =====
// Every edge sharper than the angle limit gets a strip of quads; the corners where those strips meet get
// a patch. seg=1 is a chamfer, seg>1 bends the strip along a circular arc. An edge that is not beveled
// keeps its faces where they were, and a bevel that runs into one tapers to the shared corner point.
function bevel(mesh,pr,ctx){
 var polys=polygons(mesh,ctx);
 if(!polys.F.length)return mesh;
 var V=polys.V,F=polys.F;
 var w0=Math.max(1e-5,Math.abs(+pr.w||0.02));
 var seg=Math.max(1,Math.min(8,Math.round(pr.seg||1)));
 var limDeg=(pr.limit===undefined?30:+pr.limit);
 var limCos=Math.cos(Math.min(179,Math.max(0,limDeg))*Math.PI/180);
 var nF=F.length,i,j,k;

 // face plane and an in-plane basis
 var N=[],BASIS=[];
 for(i=0;i<nF;i++){
  var ring=F[i].v,nx=0,ny=0,nz=0;
  for(j=0;j<ring.length;j++){
   var P1=V[ring[j]],P2=V[ring[(j+1)%ring.length]];
   nx+=(P1[1]-P2[1])*(P1[2]+P2[2]);
   ny+=(P1[2]-P2[2])*(P1[0]+P2[0]);
   nz+=(P1[0]-P2[0])*(P1[1]+P2[1]);
  }
  var L=Math.sqrt(nx*nx+ny*ny+nz*nz)||1;
  N.push([nx/L,ny/L,nz/L]);
  var A=V[ring[0]];
  var u=[V[ring[1]][0]-A[0],V[ring[1]][1]-A[1],V[ring[1]][2]-A[2]];
  var lu=Math.sqrt(u[0]*u[0]+u[1]*u[1]+u[2]*u[2])||1;
  u=[u[0]/lu,u[1]/lu,u[2]/lu];
  var nn=N[i];
  var vv=[nn[1]*u[2]-nn[2]*u[1],nn[2]*u[0]-nn[0]*u[2],nn[0]*u[1]-nn[1]*u[0]];
  BASIS.push({o:A,u:u,v:vv});
 }
 // edges, the faces on them, and whether they are sharp enough to bevel
 var em=new Map(),edges=[];
 function edgeOf(a,b){
  var lo=a<b?a:b,hi=a<b?b:a,key=lo*1000003+hi,e=em.get(key);
  if(e===undefined){e=edges.length;em.set(key,e);edges.push({a:lo,b:hi,f:[]})}
  return e;
 }
 for(i=0;i<nF;i++){
  var r2=F[i].v;
  for(j=0;j<r2.length;j++){
   var e2=edgeOf(r2[j],r2[(j+1)%r2.length]);
   if(edges[e2].f.indexOf(i)<0&&edges[e2].f.length<8)edges[e2].f.push(i);
  }
 }
 var bevelEdge=new Uint8Array(edges.length);
 edges.forEach(function(e,ei){
  if(e.f.length!==2)return;   // a boundary or non-manifold edge stays put, so an open mesh stays open
  var d=N[e.f[0]][0]*N[e.f[1]][0]+N[e.f[0]][1]*N[e.f[1]][1]+N[e.f[0]][2]*N[e.f[1]][2];
  if(d<=limCos)bevelEdge[ei]=1;
 });

 // ===== the shrunk corner of every face corner =====
 var cornerPt=new Map(),vertFaces=new Map();
 var worstScale=1;
 for(i=0;i<nF;i++){
  var rg=F[i].v,B=BASIS[i],m=rg.length,pts2=[];
  for(j=0;j<m;j++){
   var q=V[rg[j]];
   pts2.push([(q[0]-B.o[0])*B.u[0]+(q[1]-B.o[1])*B.u[1]+(q[2]-B.o[2])*B.u[2],
              (q[0]-B.o[0])*B.v[0]+(q[1]-B.o[1])*B.v[1]+(q[2]-B.o[2])*B.v[2]]);
  }
  var wf=w0,res=null,tries=0;
  while(tries++<10){
   res=[];
   for(j=0;j<m;j++){
    var prev=rg[(j-1+m)%m],cur=rg[j],next=rg[(j+1)%m];
    var d1=inward2d(pts2[(j-1+m)%m],pts2[j]),d2=inward2d(pts2[j],pts2[(j+1)%m]);
    var o1=bevelEdge[edgeOf(prev,cur)]?wf:0,o2=bevelEdge[edgeOf(cur,next)]?wf:0;
    var pj=pts2[j];
    var det=d1[0]*d2[1]-d1[1]*d2[0];
    if(Math.abs(det)<1e-12){res.push([pj[0]+(d1[0]*o1+d2[0]*o2)*0.5,pj[1]+(d1[1]*o1+d2[1]*o2)*0.5]);continue}
    var bx=o1+d1[0]*pj[0]+d1[1]*pj[1],by=o2+d2[0]*pj[0]+d2[1]*pj[1];
    res.push([(bx*d2[1]-by*d1[1])/det,(by*d1[0]-bx*d2[0])/det]);
   }
   var ok=true;
   for(j=0;j<m;j++){
    var a2=res[j],b2=res[(j+1)%m];
    var ddx=b2[0]-a2[0],ddy=b2[1]-a2[1];
    if(Math.hypot(ddx,ddy)<1e-9){ok=false;break}
    var ex=pts2[(j+1)%m][0]-pts2[j][0],ey=pts2[(j+1)%m][1]-pts2[j][1];
    if(ddx*ex+ddy*ey<0){ok=false;break}
   }
   if(ok)break;
   wf*=0.5;
  }
  if(tries>1)worstScale=Math.min(worstScale,wf/w0);
  for(j=0;j<m;j++){
   var q2=res[j];
   cornerPt.set(i*1e7+rg[j],[B.o[0]+B.u[0]*q2[0]+B.v[0]*q2[1],
                              B.o[1]+B.u[1]*q2[0]+B.v[1]*q2[1],
                              B.o[2]+B.u[2]*q2[0]+B.v[2]*q2[1]]);
   if(!vertFaces.has(rg[j]))vertFaces.set(rg[j],[]);
   var lst=vertFaces.get(rg[j]);
   if(lst.indexOf(i)<0)lst.push(i);
  }
 }
 function inward2d(a,b){
  var dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1;
  return [-dy/L,dx/L];   // the ring runs counter-clockwise in the face basis, so the inside is left
 }

 // ===== output, welded: one vertex per corner, one per arc point =====
 // uv rides along per face corner: a shrunk corner keeps its own face's uv, an arc point carries the
 // blend between the two faces, so a bevel turns into a uv seam exactly where the geometry turns a corner
 var faceUv=null;
 for(i=0;i<nF;i++){if(F[i].uv){if(!faceUv)faceUv=new Map();for(j=0;j<F[i].v.length;j++)faceUv.set(i*1e7+F[i].v[j],F[i].uv[j])}}
 function uvAt(f,vi){return faceUv?faceUv.get(f*1e7+vi)||null:null}
 function lerpUv(a2,b2,t){return (a2&&b2)?[a2[0]+(b2[0]-a2[0])*t,a2[1]+(b2[1]-a2[1])*t]:null}
 var outV=[],outUV=[],outF=[],cornerId=new Map(),arcId=new Map(),arcUv=new Map();
 function addV(pt,uv){
  outV.push([pt[0],pt[1],pt[2]]);
  outUV.push(uv?[uv[0],uv[1]]:null);
  return outV.length-1;
 }
 function pushFace(ids,mat){
  var uvs=null;
  if(faceUv){
   uvs=[];
   for(var k2=0;k2<ids.length;k2++)uvs.push(outUV[ids[k2]]||[0,0]);
  }
  outF.push({v:ids,uv:uvs,mat:mat});
 }
 for(i=0;i<nF;i++){
  var ring3=F[i].v,ids=[];
  for(j=0;j<ring3.length;j++){
   var key2=i*1e7+ring3[j],id=cornerId.get(key2);
   if(id===undefined){id=addV(cornerPt.get(key2),uvAt(i,ring3[j]));cornerId.set(key2,id)}
   ids.push(id);
  }
  pushFace(ids,F[i].mat);
 }
 // the strips
 edges.forEach(function(e,ei){
  if(!bevelEdge[ei])return;
  var f0=e.f[0],f1=e.f[1],a2=e.a,b2=e.b;
  var a0=cornerPt.get(f0*1e7+a2),b0=cornerPt.get(f0*1e7+b2);
  var a1=cornerPt.get(f1*1e7+a2),b1=cornerPt.get(f1*1e7+b2);
  var rowA=arcPoints(a0,a1,N[f0],N[f1],seg),rowB=arcPoints(b0,b1,N[f0],N[f1],seg);
  var uvA0=uvAt(f0,a2),uvA1=uvAt(f1,a2),uvB0=uvAt(f0,b2),uvB1=uvAt(f1,b2);
  var idA=[],idB=[];
  for(k=0;k<rowA.length;k++){
   var t=rowA.length>1?k/(rowA.length-1):0;
   var ka=ei*1e7+a2+':'+k,ia=arcId.get(ka);
   if(ia===undefined){
    if(k===0)ia=cornerId.get(f0*1e7+a2);
    else if(k===rowA.length-1)ia=cornerId.get(f1*1e7+a2);
    else{ia=addV(rowA[k],lerpUv(uvA0,uvA1,t));arcUv.set(ka,outUV[ia])}
    arcId.set(ka,ia);
   }
   idA.push(ia);
   var kb=ei*1e7+b2+':'+k,ib=arcId.get(kb);
   if(ib===undefined){
    if(k===0)ib=cornerId.get(f0*1e7+b2);
    else if(k===rowB.length-1)ib=cornerId.get(f1*1e7+b2);
    else{ib=addV(rowB[k],lerpUv(uvB0,uvB1,t));arcUv.set(kb,outUV[ib])}
    arcId.set(kb,ib);
   }
   idB.push(ib);
  }
  for(k=0;k+1<idA.length;k++){
   var quad=[idA[k],idB[k],idB[k+1],idA[k+1]];
   if(dot3(normOf(outV,quad),add3(N[f0],N[f1]))<0)quad.reverse();
   pushFace(quad,F[f0].mat);
  }
 });
 // the corner patches: walk the faces round the vertex, arcs between the beveled ones
 vertFaces.forEach(function(fs,vi){
  if(fs.length<2)return;
  var start=fs[0],order=[start],cur=start,guard=0,closed=false;
  while(guard++<256){
   var rg4=F[cur].v,pos4=rg4.indexOf(vi),nxt=rg4[(pos4+1)%rg4.length];
   var e3=edgeOf(vi,nxt);
   if(!edges[e3]||edges[e3].f.length!==2)break;
   var other=edges[e3].f[0]===cur?edges[e3].f[1]:edges[e3].f[0];
   if(other===start){closed=true;break}
   if(order.indexOf(other)>=0)break;
   order.push(other);cur=other;
  }
  if(!closed){
   cur=start;guard=0;
   while(guard++<256){
    var rg5=F[cur].v,pos5=rg5.indexOf(vi),prv=rg5[(pos5-1+rg5.length)%rg5.length];
    var e4=edgeOf(prv,vi);
    if(!edges[e4]||edges[e4].f.length!==2)break;
    var other2=edges[e4].f[0]===cur?edges[e4].f[1]:edges[e4].f[0];
    if(other2===start||order.indexOf(other2)>=0)break;
    order.unshift(other2);cur=other2;
   }
  }
  if(order.length<2)return;
  var anyBevel=false;
  for(var oi2=0;oi2<order.length;oi2++){
   var rg6=F[order[oi2]].v,p6=rg6.indexOf(vi);
   if(bevelEdge[edgeOf(vi,rg6[(p6+1)%rg6.length])]||bevelEdge[edgeOf(rg6[(p6-1+rg6.length)%rg6.length],vi)])anyBevel=true;
  }
  if(!anyBevel)return;
  var ring4=[];
  function push(id){if(ring4.length&&ring4[ring4.length-1]===id)return;ring4.push(id)}
  for(var oi=0;oi<order.length;oi++){
   var f4=order[oi],fNext=order[(oi+1)%order.length];
   var cid=cornerId.get(f4*1e7+vi);
   if(cid===undefined)return;
   push(cid);
   var rg7=F[f4].v,p7=rg7.indexOf(vi),nA=rg7[(p7+1)%rg7.length],pA=rg7[(p7-1+rg7.length)%rg7.length];
   var e5=edgeOf(vi,nA);
   if(!(edges[e5].f.indexOf(f4)>=0&&edges[e5].f.indexOf(fNext)>=0))e5=edgeOf(pA,vi);
   if(!bevelEdge[e5])continue;
   var pts=[];
   for(var k3=0;k3<seg+1;k3++){
    var id2=arcId.get(e5*1e7+vi+':'+k3);
    if(id2!==undefined)pts.push(id2);
   }
   if(edges[e5].f[0]!==f4)pts.reverse();
   for(var k4=0;k4<pts.length;k4++)push(pts[k4]);
  }
  while(ring4.length>1&&ring4[0]===ring4[ring4.length-1])ring4.pop();
  if(ring4.length<3)return;
  var nsum=[0,0,0];
  order.forEach(function(f5){nsum[0]+=N[f5][0];nsum[1]+=N[f5][1];nsum[2]+=N[f5][2]});
  if(dot3(normOf(outV,ring4),nsum)<0)ring4.reverse();
  pushFace(ring4,F[order[0]].mat);
 });
 // the bevel makes two corner points that sit on the same spot when a bevel ends at a sharp corner, so
 // the output is welded by position here rather than trusted to be welded already
 var out=triFromPolys({V:outV,F:outF});
 if(ctx&&ctx.onWarn&&worstScale<0.5)ctx.onWarn('bevel: width reduced to '+Math.round(worstScale*100)+'% on a tight corner');
 return out;
}
// a quadratic Bezier from p0 to p1, leaving p0 square to n0 and arriving at p1 square to n1: the round
// bevel's cross-section, and the same curve seg=2 and seg=8 land on
function arcPoints(p0,p1,n0,n1,seg){
 if(seg<=1)return [p0,p1];
 var d=[p1[0]-p0[0],p1[1]-p0[1],p1[2]-p0[2]];
 var dn0=d[0]*n0[0]+d[1]*n0[1]+d[2]*n0[2];
 var t0=[d[0]-n0[0]*dn0,d[1]-n0[1]*dn0,d[2]-n0[2]*dn0];
 var dn1=d[0]*n1[0]+d[1]*n1[1]+d[2]*n1[2];
 var t1=[-d[0]+n1[0]*dn1,-d[1]+n1[1]*dn1,-d[2]+n1[2]*dn1];
 var L0=Math.hypot(t0[0],t0[1],t0[2]),L1=Math.hypot(t1[0],t1[1],t1[2]);
 var ctrl;
 if(L0>1e-9&&L1>1e-9){
  t0=[t0[0]/L0,t0[1]/L0,t0[2]/L0];t1=[t1[0]/L1,t1[1]/L1,t1[2]/L1];
  var cr=[t0[1]*t1[2]-t0[2]*t1[1],t0[2]*t1[0]-t0[0]*t1[2],t0[0]*t1[1]-t0[1]*t0[1]*0-t0[1]*t1[0]];
  var cl2=cr[0]*cr[0]+cr[1]*cr[1]+cr[2]*cr[2];
  if(cl2>1e-18){
   // where the two tangents meet: p0 + s*t0 = p1 + u*t1
   var dc=[d[1]*t1[2]-d[2]*t1[1],d[2]*t1[0]-d[0]*t1[2],d[0]*t1[1]-d[1]*t1[0]];
   var s=(dc[0]*cr[0]+dc[1]*cr[1]+dc[2]*cr[2])/cl2;
   if(isFinite(s)&&Math.abs(s)<1e6)ctrl=[p0[0]+t0[0]*s,p0[1]+t0[1]*s,p0[2]+t0[2]*s];
  }
 }
 if(!ctrl)ctrl=[(p0[0]+p1[0])/2,(p0[1]+p1[1])/2,(p0[2]+p1[2])/2];
 var out=[p0];
 for(var k=1;k<seg;k++){
  var u=k/seg,iu=1-u;
  out.push([iu*iu*p0[0]+2*iu*u*ctrl[0]+u*u*p1[0],
            iu*iu*p0[1]+2*iu*u*ctrl[1]+u*u*p1[1],
            iu*iu*p0[2]+2*iu*u*ctrl[2]+u*u*p1[2]]);
 }
 out.push(p1);
 return out;
}
function add3(a,b){return [a[0]+b[0],a[1]+b[1],a[2]+b[2]]}
function dot3(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}
function normOf(V,ring){
 var nx=0,ny=0,nz=0;
 for(var i=0;i<ring.length;i++){
  var A=V[ring[i]],B=V[ring[(i+1)%ring.length]];
  nx+=(A[1]-B[1])*(A[2]+B[2]);
  ny+=(A[2]-B[2])*(A[0]+B[0]);
  nz+=(A[0]-B[0])*(A[1]+B[1]);
 }
 return [nx,ny,nz];
}

// ===== subdivision =====
function subd(mesh,pr,ctx){
 var CCx=(ctx&&ctx.CC)||global.CC;
 if(!CCx)throw new Error('md-mods: subdivision needs md-ccsurf.js loaded first');
 var level=Math.max(1,Math.min(3,Math.round(pr.level||1)));
 var polys=polygons(mesh,ctx);
 if(!polys.F.length)return mesh;
 var segs=normSegs(ctx&&ctx.creases);
 // one level at a time, because uv is a per-face-corner attribute and it has to be carried through the
 // same quad layout the geometry goes through: the face point takes the ring's average uv, an edge point
 // the average of its two ends, a vertex point keeps the corner's own uv. The geometry is identical to a
 // single multi-level call - the same step() runs either way.
 var cur={V:polys.V,F:polys.F.map(function(f){return {v:f.v,uv:f.uv,mat:f.mat}})};
 for(var l=0;l<level;l++){
  var opts={noStats:true};
  if(pr.limit!==undefined)opts.limit=+pr.limit;
  if(segs)opts.crease=CCx.creasesFromSegments(cur.V,cur.F,segs,ctx.creaseTol);
  var res=CCx.subdivide({V:cur.V,F:cur.F},1,opts);
  var F2=[],out=0;
  for(var f=0;f<cur.F.length;f++){
   var src=cur.F[f],R=src.v,U=src.uv,m=R.length;
   var fu=null;
   if(U){
    fu=[0,0];
    for(var j=0;j<m;j++){fu[0]+=U[j][0]/m;fu[1]+=U[j][1]/m}
   }
   for(var j2=0;j2<m;j2++){
    var q=res.F[out++];
    if(!q){break}
    if(!U){F2.push({v:q.v,uv:null,mat:q.mat});continue}
    var u0=U[j2],u1=U[(j2+1)%m],up=U[(j2-1+m)%m];
    F2.push({v:q.v,uv:[u0,[(u0[0]+u1[0])*0.5,(u0[1]+u1[1])*0.5],fu,[(up[0]+u0[0])*0.5,(up[1]+u0[1])*0.5]],mat:q.mat});
   }
  }
  cur={V:res.V.map(function(v){return [v.p.x,v.p.y,v.p.z]}),F:F2};
 }
 return triFromPolys({V:cur.V,F:cur.F,welded:true},1e-7);
}

// the app stores creases flat: [ax,ay,az,bx,by,bz,w, ax,ay,az,bx,by,bz,w, ...]. md-ccsurf wants one array
// per segment, so the flat shape is chunked here and an already-chunked one is left alone.
function normSegs(segs){
 if(!segs||!segs.length)return null;
 if(typeof segs[0]==='number'){
  var out=[];
  for(var i=0;i+6<segs.length;i+=7)out.push([segs[i],segs[i+1],segs[i+2],segs[i+3],segs[i+4],segs[i+5],segs[i+6]]);
  return out.length?out:null;
 }
 return segs;
}

// ===== the stack =====
// a fingerprint of the base, so a base that was changed in place still invalidates the cache. The
// geometry's own uuid does not move when an attribute is written into, and that is exactly what the
// edit layer does.
function fingerprint(g){
 var m=readGeo(g);
 if(!m)return '';
 var p=m.p,i=m.i,h=0x811c9dc5,k,n=p.length;
 for(k=0;k<n;k++){h^=(p[k]*1e5)|0;h=(h*16777619)|0}
 for(k=0;k<i.length;k++){h^=i[k]|0;h=(h*16777619)|0}
 return n+':'+i.length+':'+(h>>>0).toString(16);
}
function baseOf(o){
 if(!o)return null;
 if(!o.userData.__baseGeo&&o.geometry)o.userData.__baseGeo=cloneGeo(o.geometry);
 return o.userData.__baseGeo;
}
function modsOf(o){
 if(!o)return [];
 if(!o.userData.mods)o.userData.mods=[];
 return o.userData.mods;
}
function cacheOf(o){
 if(!o.userData.__modCache)o.userData.__modCache={baseKey:'',steps:[],ms:0,built:0};
 return o.userData.__modCache;
}
function keyOf(o){
 try{return JSON.stringify(modsOf(o).map(function(m){return [T(m),P(m)]}))}catch(e){return ''}
}
function invalidate(o){var c=cacheOf(o);c.baseKey='';c.steps=[];if(o)o.userData.__modKey=''}
function evaluate(o,ctx){
 if(!o)return 0;
 var t0=now();
 var base=baseOf(o);
 if(!base)return 0;
 var mods=modsOf(o),cache=cacheOf(o);
 var bk=fingerprint(base);
 if(cache.baseKey!==bk){cache.baseKey=bk;cache.steps=[]}
 if(!mods.length){
  if(o.geometry&&o.geometry!==base&&o.geometry.dispose)o.geometry.dispose();
  o.geometry=cloneGeo(base);
  o.userData.__modKey=keyOf(o);
  cache.ms=now()-t0;cache.built=0;
  return cache.ms;
 }
 var c2=ctx||{};
 if(!c2.CC)c2.CC=global.CC;
 if(!c2.creases&&o.userData&&o.userData.edCreases&&o.userData.edCreases.length)c2.creases=o.userData.edCreases;
 var cur=readGeo(base),built=0;
 var upto=mods.length;
 if(c2.prefix!==undefined&&c2.prefix>0&&c2.prefix<upto)upto=c2.prefix;
 for(var i=0;i<upto;i++){
  var m=mods[i],type=T(m),pr=P(m),k=type+'|'+safeJson(pr);
  var hit=cache.steps[i];
  if(hit&&hit.key===k){cur=hit.mesh;continue}
  var out=applyOne(type,pr,cur,c2);
  if(!out)continue;
  cur=out;
  cache.steps[i]={key:k,mesh:cur};
  cache.steps.length=i+1;
  built++;
 }
 var g=writeGeo(cur);
 if(o.geometry&&o.geometry!==g&&o.geometry!==base&&o.geometry.dispose)o.geometry.dispose();
 o.geometry=g;
 o.userData.__modKey=keyOf(o);
 o.userData.__modVerts=cur.p.length/3;
 cache.ms=now()-t0;cache.built=built;
 return cache.ms;
}
function safeJson(x){try{return JSON.stringify(x)}catch(e){return ''}}
// a modifier the engine does not know used to come back as the mesh it was given, with nothing on
// screen: the stack showed a row, the model did not move, and the user had no way to tell whether the
// modifier was working slowly or not at all. Said once per type, not once per evaluation.
var unknownSaid={};
function applyOne(type,pr,mesh,ctx){
 if(type==='mirror')return mirror(mesh,pr);
 if(type==='array')return array(mesh,pr);
 if(type==='solid'||type==='solidify')return solid(mesh,pr);
 if(type==='bevel')return bevel(mesh,pr,ctx);
 if(type==='subd'||type==='subdivision')return subd(mesh,pr,ctx);
 if(!unknownSaid[type]){
  unknownSaid[type]=1;
  var m='المعدّل «'+type+'» مش مبني في المحرك — مفيش تغيير في الشبكة';
  try{if(window.toast)window.toast(m);else if(window.alert)window.alert(m);else console.warn('[mods] '+m)}catch(e){}
 }
 return mesh;
}
// apply means: everything up to and including modifier idx becomes the base. The mesh on screen does not
// move, and the modifiers before idx are gone with it, because they are now inside the base.
function applyAt(o,idx){
 var mods=modsOf(o);
 if(!mods[idx])return 0;
 evaluate(o,{prefix:idx+1});
 var baked=cloneGeo(o.geometry);
 if(o.userData.__baseGeo&&o.userData.__baseGeo.dispose)o.userData.__baseGeo.dispose();
 o.userData.__baseGeo=baked;
 mods.splice(0,idx+1);
 invalidate(o);
 return evaluate(o);
}
// entering edit mode: the stack is baked into the base and the stack closes, one undo step for the
// caller to take. Returns the mesh that was baked in, so the caller can keep it for the undo.
function bake(o,ctx){
 var mods=modsOf(o);
 if(!mods.length)return null;
 evaluate(o,ctx);
 var baked=cloneGeo(o.geometry);
 if(o.userData.__baseGeo&&o.userData.__baseGeo.dispose)o.userData.__baseGeo.dispose();
 o.userData.__baseGeo=baked;
 o.userData.mods=[];
 invalidate(o);
 evaluate(o,ctx);
 return baked;
}
function applyAll(o,ctx){return bake(o,ctx)}
// the save shape: gm is what the app already writes (positions). index, uv and groups are the three
// the stack also needs, so they travel beside it and an older file without them still loads.
function exportBase(o){
 var m=readGeo((o&&o.userData&&o.userData.__baseGeo)||(o&&o.geometry));
 if(!m)return null;
 var out={gm:[m.p],gi:[m.i],gg:[m.g]};
 if(m.u)out.gu=[m.u];
 return out;
}
function importBase(o,data){
 if(!o||!data||!data.gm||!data.gm[0])return false;
 var p=data.gm[0],i=(data.gi&&data.gi[0])?data.gi[0]:null,g=(data.gg&&data.gg[0])?data.gg[0]:null,u=(data.gu&&data.gu[0])?data.gu[0]:null;
 if(!i){i=new Array(p.length/3);for(var k=0;k<i.length;k++)i[k]=k}
 var mesh={p:p,i:i,g:g||[{start:0,count:i.length,materialIndex:0}],u:u};
 if(o.userData.__baseGeo&&o.userData.__baseGeo.dispose)o.userData.__baseGeo.dispose();
 o.userData.__baseGeo=writeGeo(mesh);
 invalidate(o);
 return true;
}
// the smallest side of a mesh's bounding box: the size a relative default is measured against
function sizeOf(m){
 if(!m||!m.p||!m.p.length)return 1;
 var mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];
 for(var k=0;k<m.p.length;k+=3){
  for(var a=0;a<3;a++){var v=m.p[k+a];if(v<mn[a])mn[a]=v;if(v>mx[a])mx[a]=v}
 }
 var s=Infinity;
 for(var a2=0;a2<3;a2++){var d=mx[a2]-mn[a2];if(d<s)s=d}
 return (isFinite(s)&&s>0)?s:1;
}
function defaults(type){
 if(type==='mirror')return {axis:'X',clip:false,merge:0.001};
 if(type==='array')return {count:2,dx:1,dy:0,dz:0};
 if(type==='bevel')return {w:0.05,seg:1,limit:30};
 if(type==='subd')return {level:1};
 if(type==='solid')return {thick:0.05,offset:-1};
 return {};
}
// bevel width is a share of the object's own smallest side, not an absolute number of units:
// a 1-unit cube and a 100-unit model then get the same chamfer, and a thin part cannot invert
function defaultsFor(type,m){
 var d=defaults(type);
 if(type==='bevel'&&m){
  var s=sizeOf(m);
  d.w=+Math.max(1e-5,Math.min(s*BEVEL_SHARE,s*0.45)).toFixed(5);
 }
 return d;
}
function add(o,type,pr){
 var b=baseOf(o);
 var p={},d=defaultsFor(type,b?readGeo(b):null);
 for(var k in d)p[k]=d[k];
 if(pr)for(var k2 in pr)p[k2]=pr[k2];
 modsOf(o).push({type:type,p:p});
 invalidate(o);
 return modsOf(o).length-1;
}
function removeAt(o,i){var m=modsOf(o);if(!m[i])return false;m.splice(i,1);invalidate(o);return true}
function move(o,from,to){
 var m=modsOf(o);
 if(!m[from]||to<0||to>=m.length)return false;
 var x=m.splice(from,1)[0];m.splice(to,0,x);invalidate(o);return true;
}

global.Mods={
 version:VERSION,
 evaluate:evaluate,
 applyAt:applyAt,
 applyAll:applyAll,
 bake:bake,
 exportBase:exportBase,
 importBase:importBase,
 fingerprint:fingerprint,
 add:add,
 removeAt:removeAt,
 move:move,
 list:function(o){return modsOf(o)},
 base:baseOf,
 invalidate:invalidate,
 keyOf:keyOf,
 ms:function(o){return cacheOf(o).ms},
 built:function(o){return cacheOf(o).built},
 mesh:function(o){return o?readGeo(o.userData&&o.userData.__baseGeo):null},
 defaults:defaults,
 defaultsFor:defaultsFor,
 sizeOf:sizeOf,
 BEVEL_SHARE:BEVEL_SHARE,
 run:function(type,mesh,pr,ctx){return applyOne(type,pr||{},readGeo(mesh)||mesh,ctx||{CC:global.CC})},
 polygons:polygons,
 tris:triFromPolys,
 read:readGeo,
 write:writeGeo,
 clone:cloneGeo,
 weld:weldMesh
};
if(typeof module!=='undefined'&&module.exports)/** @type {any} */(module).exports=global.Mods;
})(typeof window!=='undefined'?window:(typeof globalThis!=='undefined'?globalThis:this));
