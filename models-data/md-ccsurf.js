// ===== Catmull-Clark subdivision surface evaluator =====
// A polygon mesh goes in, the same mesh subdivided by Catmull-Clark comes out. No THREE, no DOM, no
// state: it is a function, so the modifier stack can call it, a test can call it in node, and nothing
// it does depends on the page being open.
//
// The mesh is the app's own polygon mesh, the one the edit tools read (the osh layer, and the cage
// commitMesh writes): verts hold a point, a face holds its ordered ring of vert indices, and the ring
// runs counter-clockwise seen from the side the face's normal points to - the same winding the triangle
// layer uses (n = (B-A)x(C-A) in buildCore), so a subdivided face keeps facing the way its parent did.
//
//   var res = CC.subdivide({V:core.V,F:polyFaces}, 2);   // polyFaces = {v:[...],mat} rings
//   res.V      [{p:{x,y,z}}]        res.F    [{v:[...],mat}]        res.rings  cage form
//   res.stats  the numbers to check a subdivision by (open edges, flipped faces, volume...)
//
// Or straight from the cage commitMesh writes:
//   CC.subdivide({rings:m.userData.edCage.rings}, 1)
//
// Creases: a weight 0..1 per edge, like Blender's Edge Crease. Weight 1 makes the edge behave like a
// hard edge (its point stays at the midpoint, its two ends take the crease rule), 0 is the plain smooth
// surface, and the weight is handed down to the two halves at every level so the crease keeps its line
// however deep it goes. Fractional weights blend linearly between the two rules: that is an
// approximation of OpenSubdiv's semi-sharp scheme, not a copy of it. At 0 and at 1 the result is exact.
//
// The hard cases, all counted in stats() so a caller can see them:
//   - an edge with one face is a boundary: boundary edges and verts use the cubic B-spline curve rule,
//     so an open surface keeps its border curve instead of shrinking off it;
//   - an edge with three or more faces (non-manifold) is treated as a hard edge: it is where the mesh
//     is not a surface, and rounding it would move geometry that has no single neighbourhood;
//   - a face that repeats a vertex is dropped and counted;
//   - a face carrying hole rings (an inset's border strip, an opening's collar) is subdivided into
//     quads round every ring it has, so the hole stays a hole and the surface stays closed there.
(function(global){
'use strict';

var VERSION=1;
function isNum(x){return typeof x==='number'&&isFinite(x)}

// a vert is {p:{x,y,z}} (the core layer), {p:THREE.Vector3}, a THREE.Vector3, or [x,y,z]
function pt(v){
 if(!v)return null;
 var q=(v.p!==undefined)?v.p:v;
 if(!q)return null;
 if(isNum(q.x)&&isNum(q.y)&&isNum(q.z))return [q.x,q.y,q.z];
 if(isNum(q[0])&&isNum(q[1])&&isNum(q[2]))return [q[0],q[1],q[2]];
 return null;
}

// ===== input =====
// Two accepted shapes, both already in the app: {V,F} (the polygon layer: verts hold points, faces hold
// rings) and {rings} (the cage: every ring carries its own point arrays). A ring list is welded by
// position at the app's own 1e-4, so two rings that meet along an edge share those verts.
function normalize(mesh,opts){
 opts=opts||{};
 var out={P:[],F:[],dropped:0};
 if(!mesh)throw new Error('md-ccsurf: no mesh');
 var rings=null;
 if(mesh.rings&&mesh.rings.length)rings=mesh.rings;
 else if(mesh.V&&mesh.F)rings=null;
 else throw new Error('md-ccsurf: mesh needs V+F or rings');

 // drop a corner that repeats its neighbour (a ring out of a boolean or a weld), and the whole face if
 // any vertex repeats: a ring that crosses itself is not a polygon. The repeat test uses one stamp
 // array for the whole mesh, so a hundred thousand faces do not make a hundred thousand objects.
 var stamp=null,stampN=0;
 function clean(ring,mat){
  if(!stamp||stamp.length<out.P.length+1)stamp=new Int32Array(out.P.length+4096);
  var r=[];
  for(var i=0;i<ring.length;i++){
   var id=ring[i];
   if(id<0)return null;
   if(r.length&&r[r.length-1]===id)continue;
   r.push(id);
  }
  while(r.length>1&&r[0]===r[r.length-1])r.pop();
  if(r.length<3)return null;
  stampN++;
  for(var k=0;k<r.length;k++){
   if(stamp[r[k]]===stampN)return null;
   stamp[r[k]]=stampN;
  }
  return {v:r,mat:mat===undefined?0:mat};
 }

 if(rings){
  var map=new Map(),w=opts.weld===undefined?1e-4:+opts.weld;
  var add=function(p){
   var k=Math.round(p[0]/w)+','+Math.round(p[1]/w)+','+Math.round(p[2]/w),id=map.get(k);
   if(id===undefined){id=out.P.length;out.P.push(p);map.set(k,id)}
   return id;
  };
  for(var i=0;i<rings.length;i++){
   var r=rings[i];
   if(!r||!r.v||r.v.length<3){out.dropped++;continue}
   var ids=[],bad=false;
   for(var j=0;j<r.v.length;j++){
    var p=pt(r.v[j]);
    if(!p){bad=true;break}
    ids.push(add(p));
   }
   var holes=[];
   if(!bad&&r.holes&&r.holes.length){
    for(var h=0;h<r.holes.length;h++){
     var hr=[],hh=r.holes[h];
     for(var k2=0;k2<hh.length;k2++){var hp=pt(hh[k2]);if(!hp){bad=true;break}hr.push(add(hp))}
     if(bad)break;
     var hc=clean(hr,r.mat);
     if(hc)holes.push(hc.v);
    }
   }
   var made=bad?null:clean(ids,r.mat);
   if(made){if(holes.length)made.holes=holes;out.F.push(made)}else out.dropped++;
  }
 }else{
  for(var a=0;a<mesh.V.length;a++){
   var q=pt(mesh.V[a]);
   if(!q)throw new Error('md-ccsurf: vert '+a+' has no point');
   out.P.push(q);
  }
  var nP=out.P.length;
  for(var b=0;b<mesh.F.length;b++){
   var ff=mesh.F[b];
   if(!ff||!ff.v||ff.v.length<3){out.dropped++;continue}
   var ok=true;
   for(var c=0;c<ff.v.length;c++){
    var ix=ff.v[c];
    if(!(ix>=0&&ix<nP)||ix!==Math.floor(ix)){ok=false;break}
   }
   var made2=null;
   if(ok){
    made2=clean(ff.v.slice(),ff.mat);
    if(made2&&ff.holes&&ff.holes.length){
     var hs=[];
     for(var d=0;d<ff.holes.length;d++){var hf=clean(ff.holes[d].slice(),ff.mat);if(hf)hs.push(hf.v)}
     if(hs.length)made2.holes=hs;
    }
   }
   if(made2)out.F.push(made2);else out.dropped++;
  }
 }
 if(!out.F.length)throw new Error('md-ccsurf: no usable faces ('+out.dropped+' dropped)');
 return out;
}

// ===== creases =====
// Accepted: a function (a,b)->weight, a Map or plain object keyed "a_b" (smaller index first, the app's
// own edge key), or [{a,b,w}].
function creaseReader(spec){
 if(!spec)return null;
 if(typeof spec==='function')return function(a,b){var w=spec(a,b);return isNum(w)?Math.max(0,Math.min(1,w)):0};
 if(typeof spec.get==='function')return function(a,b){var w=spec.get(a<b?a+'_'+b:b+'_'+a);return isNum(w)?Math.max(0,Math.min(1,w)):0};
 if(Array.isArray(spec)){
  var m=new Map();
  spec.forEach(function(s){
   if(!s)return;
   var a=(s.a!==undefined)?s.a:s[0],b=(s.b!==undefined)?s.b:s[1];
   var w=isNum(s.w)?s.w:(isNum(s[2])?s[2]:1);
   if(!isNum(a)||!isNum(b))return;
   var k=a<b?a+'_'+b:b+'_'+a;
   m.set(k,Math.max(m.get(k)||0,Math.max(0,Math.min(1,w))));
  });
  return function(a,b){return m.get(a<b?a+'_'+b:b+'_'+a)||0};
 }
 return function(a,b){var w=spec[a<b?a+'_'+b:b+'_'+a];return isNum(w)?Math.max(0,Math.min(1,w)):0};
}
// The app stores creases as world-space segments on the object (userData.edCreases, [ax,ay,az,bx,by,bz,w]).
// This turns them into a weight function on a mesh's own edges: an edge is creased when both its ends
// sit on the segment, which keeps working after the mesh is rebuilt and its edge indices change.
function creasesFromSegments(P,F,segs,tol){
 var eps=tol===undefined?2e-3:+tol,m=new Map();
 if(!segs||!segs.length)return function(){return 0};
 var nV=P.length,em=new Set(),edges=[];
 for(var i=0;i<F.length;i++){
  var rr=[F[i].v].concat(F[i].holes||[]);
  for(var g=0;g<rr.length;g++){
   var R=rr[g];
   for(var j=0;j<R.length;j++){
    var a=R[j],b=R[(j+1)%R.length],lo=a<b?a:b,hi=a<b?b:a,k=lo*nV+hi;
    if(!em.has(k)){em.add(k);edges.push([lo,hi])}
   }
  }
 }
 var segs2=[];
 for(var s=0;s<segs.length;s++){
  var sg=segs[s];
  segs2.push({A:[sg[0],sg[1],sg[2]],B:[sg[3],sg[4],sg[5]],w:Math.max(0,Math.min(1,sg[6]===undefined?1:+sg[6]))});
 }
 edges.forEach(function(e){
  var p=P[e[0]],q=P[e[1]],best=0;
  segs2.forEach(function(s){
   if(s.w<=best)return;
   var dx=s.B[0]-s.A[0],dy=s.B[1]-s.A[1],dz=s.B[2]-s.A[2];
   var L2=dx*dx+dy*dy+dz*dz;
   if(L2<1e-18)return;
   var t1=((p[0]-s.A[0])*dx+(p[1]-s.A[1])*dy+(p[2]-s.A[2])*dz)/L2;
   var t2=((q[0]-s.A[0])*dx+(q[1]-s.A[1])*dy+(q[2]-s.A[2])*dz)/L2;
   if(t1<-0.02||t1>1.02||t2<-0.02||t2>1.02)return;
   var e1x=p[0]-s.A[0]-t1*dx,e1y=p[1]-s.A[1]-t1*dy,e1z=p[2]-s.A[2]-t1*dz;
   var e2x=q[0]-s.A[0]-t2*dx,e2y=q[1]-s.A[1]-t2*dy,e2z=q[2]-s.A[2]-t2*dz;
   if(Math.sqrt(e1x*e1x+e1y*e1y+e1z*e1z)<eps&&Math.sqrt(e2x*e2x+e2y*e2y+e2z*e2z)<eps)best=s.w;
  });
  if(best>0)m.set(e[0]+'_'+e[1],best);
 });
 return function(a,b){return m.get((a<b?a:b)+'_'+(a<b?b:a))||0};
}

// ===== one Catmull-Clark step =====
// P: [[x,y,z]]   F: [{v:[...],holes?,mat}]   wf: wf(edgeId,a,b) -> weight 0..1, or null
function step(P,F,wf){
 var nV=P.length,nF=F.length,i,j,k;
 // face points
 var fpt=new Array(nF);
 for(i=0;i<nF;i++){
  var ring=F[i].v,sx=0,sy=0,sz=0,cnt=0;
  for(j=0;j<ring.length;j++){var p=P[ring[j]];sx+=p[0];sy+=p[1];sz+=p[2];cnt++}
  if(F[i].holes)for(var h=0;h<F[i].holes.length;h++){
   var H=F[i].holes[h];
   for(j=0;j<H.length;j++){var q=P[H[j]];sx+=q[0];sy+=q[1];sz+=q[2];cnt++}
  }
  fpt[i]=[sx/cnt,sy/cnt,sz/cnt];
 }
 // edges, flat: ends in eA/eB, how many faces hold it in eC, the first two faces and which way each of
 // them walks it in eF0/eF1/eD0/eD1. A third face only needs the count, so nothing else is stored.
 var eMap=new Map(),eA=[],eB=[],eC=[],eF0=[],eF1=[],eD0=[],eD1=[];
 function edgeOf(a,b){
  var lo=a<b?a:b,hi=a<b?b:a,key=lo*nV+hi,e=eMap.get(key);
  if(e===undefined){
   e=eA.length;eMap.set(key,e);
   eA.push(lo);eB.push(hi);eC.push(0);eF0.push(-1);eF1.push(-1);eD0.push(0);eD1.push(0);
  }
  return e;
 }
 for(i=0;i<nF;i++){
  var rings=[F[i].v];
  if(F[i].holes)rings=rings.concat(F[i].holes);
  for(var ri=0;ri<rings.length;ri++){
   var R=rings[ri];
   for(j=0;j<R.length;j++){
    var a=R[j],b=R[(j+1)%R.length],e=edgeOf(a,b),d=a<b?1:-1,c=eC[e];
    if(c===0){eF0[e]=i;eD0[e]=d}else if(c===1){eF1[e]=i;eD1[e]=d}
    eC[e]=c+1;
   }
  }
 }
 var nE=eA.length;
 // edge points
 var ept=new Array(nE);
 for(i=0;i<nE;i++){
  var A=P[eA[i]],B=P[eB[i]];
  var mx=(A[0]+B[0])*.5,my=(A[1]+B[1])*.5,mz=(A[2]+B[2])*.5;
  if(eC[i]!==2){ept[i]=[mx,my,mz];continue}
  var f0=fpt[eF0[i]],f1=fpt[eF1[i]];
  var sx=(A[0]+B[0]+f0[0]+f1[0])*.25,sy=(A[1]+B[1]+f0[1]+f1[1])*.25,sz=(A[2]+B[2]+f0[2]+f1[2])*.25;
  var w=wf?wf(i,eA[i],eB[i]):0;
  if(!(w>0))ept[i]=[sx,sy,sz];
  else if(w>=1)ept[i]=[mx,my,mz];
  else ept[i]=[sx+(mx-sx)*w,sy+(my-sy)*w,sz+(mz-sz)*w];
 }
 // per-vertex sums: one pass over the edges, one over the faces
 var vN=new Int32Array(nV),vMx=new Float64Array(nV),vMy=new Float64Array(nV),vMz=new Float64Array(nV),
  vBnd=new Int32Array(nV),vBx=new Float64Array(nV),vBy=new Float64Array(nV),vBz=new Float64Array(nV),
  vShN=new Int32Array(nV),vShW=new Float64Array(nV),vSx=new Float64Array(nV),vSy=new Float64Array(nV),vSz=new Float64Array(nV),
  vFn=new Int32Array(nV),vFx=new Float64Array(nV),vFy=new Float64Array(nV),vFz=new Float64Array(nV);
 for(i=0;i<nE;i++){
  var ai=eA[i],bi=eB[i],PA=P[ai],PB=P[bi];
  var mmx=(PA[0]+PB[0])*.5,mmy=(PA[1]+PB[1])*.5,mmz=(PA[2]+PB[2])*.5;
  var fc=eC[i],ww=(fc===2&&wf)?wf(i,ai,bi):((fc===2)?0:1);
  for(k=0;k<2;k++){
   var vi=k?bi:ai,ov=k?PA:PB;
   vN[vi]++;vMx[vi]+=mmx;vMy[vi]+=mmy;vMz[vi]+=mmz;
   if(fc===1){vBnd[vi]++;vBx[vi]+=ov[0];vBy[vi]+=ov[1];vBz[vi]+=ov[2]}
   if(ww>0){vShN[vi]++;vSx[vi]+=ov[0];vSy[vi]+=ov[1];vSz[vi]+=ov[2];if(ww>vShW[vi])vShW[vi]=ww}
  }
 }
 var mark=new Int32Array(nV).fill(-1);
 for(i=0;i<nF;i++){
  var fp=fpt[i],rings2=[F[i].v];
  if(F[i].holes)rings2=rings2.concat(F[i].holes);
  for(var r2=0;r2<rings2.length;r2++){
   var Rr=rings2[r2];
   for(j=0;j<Rr.length;j++){
    var vj=Rr[j];
    if(mark[vj]===i)continue;
    mark[vj]=i;vFn[vj]++;vFx[vj]+=fp[0];vFy[vj]+=fp[1];vFz[vj]+=fp[2];
   }
  }
 }
 // vertex points
 var vpt=new Array(nV);
 for(i=0;i<nV;i++){
  var Pv=P[i],ne=vN[i];
  if(!ne){vpt[i]=[Pv[0],Pv[1],Pv[2]];continue}
  var smx,smy,smz;
  if(vBnd[i]>0){
   // boundary vertex: the cubic B-spline curve rule along the border. Two border edges give
   // (6P + N1 + N2)/8; a border that branches averages over all of its edges instead of picking two.
   var den=6+vBnd[i];
   smx=(Pv[0]*6+vBx[i])/den;smy=(Pv[1]*6+vBy[i])/den;smz=(Pv[2]*6+vBz[i])/den;
  }else{
   var nf=Math.max(vFn[i],1);
   var Fx=vFx[i]/nf,Fy=vFy[i]/nf,Fz=vFz[i]/nf;
   var Rx=vMx[i]/ne,Ry=vMy[i]/ne,Rz=vMz[i]/ne;
   smx=(Fx+2*Rx+(ne-3)*Pv[0])/ne;
   smy=(Fy+2*Ry+(ne-3)*Pv[1])/ne;
   smz=(Fz+2*Rz+(ne-3)*Pv[2])/ne;
  }
  // one creased edge is a crease that ends here (OpenSubdiv's "dart"): the vertex stays smooth. Two pull
  // it onto their line, three or more pin it where it is, which keeps a creased box corner a corner.
  if(vShN[i]>=2&&vShW[i]>0){
   var cx,cy,cz;
   if(vShN[i]>=3){cx=Pv[0];cy=Pv[1];cz=Pv[2]}
   else{cx=(Pv[0]*6+vSx[i])/8;cy=(Pv[1]*6+vSy[i])/8;cz=(Pv[2]*6+vSz[i])/8}
   var w2=vShW[i];
   smx+=(cx-smx)*w2;smy+=(cy-smy)*w2;smz+=(cz-smz)*w2;
  }
  vpt[i]=[smx,smy,smz];
 }
 // ===== the new mesh: vert points, then edge points, then face points =====
 var NP=[],NF=[],idxV=new Array(nV),idxE=new Array(nE),idxF=new Array(nF);
 for(i=0;i<nV;i++){idxV[i]=NP.length;NP.push(vpt[i])}
 for(i=0;i<nE;i++){idxE[i]=NP.length;NP.push(ept[i])}
 for(i=0;i<nF;i++){idxF[i]=NP.length;NP.push(fpt[i])}
 for(i=0;i<nF;i++){
  var rings3=[F[i].v];
  if(F[i].holes)rings3=rings3.concat(F[i].holes);
  var mat=F[i].mat===undefined?0:F[i].mat;
  for(var r3=0;r3<rings3.length;r3++){
   var R3=rings3[r3],m=R3.length;
   for(j=0;j<m;j++){
    var c0=R3[j],c1=R3[(j+1)%m],c2=R3[(j-1+m)%m];
    NF.push({v:[idxV[c0],idxE[edgeOf(c0,c1)],idxF[i],idxE[edgeOf(c2,c0)]],mat:mat});
   }
  }
 }
 // crease weights for the new mesh: every edge of a new quad is either half of an old edge (one end is
 // an old vertex, the other is that edge's point) or a brand new edge inside a face, which is smooth.
 // The halves inherit the weight, so the crease runs the whole way down.
 var nEW=null;
 if(wf){
  var wl=[],m2=new Map(),nNP=NP.length;
  for(i=0;i<NF.length;i++){
   var Rq=NF[i].v;
   for(j=0;j<Rq.length;j++){
    var u=Rq[j],v=Rq[(j+1)%Rq.length],lo=u<v?u:v,hi=u<v?v:u,key=lo*nNP+hi;
    if(m2.has(key))continue;
    m2.set(key,wl.length);
    var wv=0;
    if(u<nV&&v>=nV&&v<nV+nE)wv=wf(v-nV,eA[v-nV],eB[v-nV]);
    else if(v<nV&&u>=nV&&u<nV+nE)wv=wf(u-nV,eA[u-nV],eB[u-nV]);
    wl.push(wv);
   }
  }
  nEW=Float64Array.from(wl);
 }
 return {P:NP,F:NF,EW:nEW};
}

// ===== stats: the numbers a subdivision is checked by =====
// openEdges: an edge with one face. nonManifold: an edge with three or more. inconsistentEdges: edges
// whose two faces walk the edge the same way round, which is what a turned-over face looks like.
// flippedFaces: faces that disagree with the orientation propagated from their neighbours. A closed mesh
// whose signed volume came out negative is reported as inward instead, since then every face is turned
// over together and no single face is the odd one out.
function stats(mesh,opts){
 var m=normalize(mesh,opts);
 return statsRaw(m.P,m.F,m.dropped);
}
function statsRaw(P,F,dropped){
 var nF=F.length,nV=P.length,i,j;
 var em=new Map(),eA=[],eB=[],eC=[],eF0=[],eF1=[],eD0=[],eD1=[];
 function edgeOf(a,b){
  var lo=a<b?a:b,hi=a<b?b:a,key=lo*nV+hi,e=em.get(key);
  if(e===undefined){e=eA.length;em.set(key,e);eA.push(lo);eB.push(hi);eC.push(0);eF0.push(-1);eF1.push(-1);eD0.push(0);eD1.push(0)}
  return e;
 }
 for(i=0;i<nF;i++){
  var rings=[F[i].v];
  if(F[i].holes)rings=rings.concat(F[i].holes);
  for(var ri=0;ri<rings.length;ri++){
   var R=rings[ri];
   for(j=0;j<R.length;j++){
    var a=R[j],b=R[(j+1)%R.length],e=edgeOf(a,b),d=a<b?1:-1,c=eC[e];
    if(c===0){eF0[e]=i;eD0[e]=d}else if(c===1){eF1[e]=i;eD1[e]=d}
    eC[e]=c+1;
   }
  }
 }
 var open=0,nonman=0,bad=0,quads=0,nonQuads=0,maxRing=0;
 for(i=0;i<eA.length;i++){
  var k=eC[i];
  if(k===1)open++;else if(k>=3)nonman++;
  if(k===2&&eD0[i]===eD1[i])bad++;
 }
 for(i=0;i<nF;i++){
  var n=F[i].v.length;
  if(n===4)quads++;else nonQuads++;
  if(n>maxRing)maxRing=n;
 }
 var vol=0;
 for(i=0;i<nF;i++){
  var Rv=F[i].v,A=P[Rv[0]];
  for(j=1;j+1<Rv.length;j++){
   var B=P[Rv[j]],C=P[Rv[j+1]];
   vol+=(A[0]*(B[1]*C[2]-B[2]*C[1])-A[1]*(B[0]*C[2]-B[2]*C[0])+A[2]*(B[0]*C[1]-B[1]*C[0]))/6;
  }
 }
 // faces that disagree with their neighbours, walked out from a seed face over the edge table
 var seen=new Uint8Array(nF),flip=0,stack=[];
 for(var seed=0;seed<nF;seed++){
  if(seen[seed])continue;
  seen[seed]=1;stack.push(seed);
  while(stack.length){
   var fi=stack.pop(),R2=[F[fi].v];
   if(F[fi].holes)R2=R2.concat(F[fi].holes);
   for(var g=0;g<R2.length;g++){
    var RR=R2[g];
    for(j=0;j<RR.length;j++){
     var a2=RR[j],b2=RR[(j+1)%RR.length],e2=edgeOf(a2,b2),d2=a2<b2?1:-1;
     if(eC[e2]===2){
      var nb=(eF0[e2]===fi)?eF1[e2]:eF0[e2];
      if(!seen[nb]){seen[nb]=1;if((eF0[e2]===fi?eD1[e2]:eD0[e2])===d2)flip++;stack.push(nb)}
     }else{
      for(var kk=0;kk<eC[e2]&&kk<2;kk++){
       var nb2=kk?eF1[e2]:eF0[e2];
       if(nb2===fi||seen[nb2])continue;
       seen[nb2]=1;if((kk?eD1[e2]:eD0[e2])===d2)flip++;
       stack.push(nb2);
      }
     }
    }
   }
  }
 }
 var closed=open===0,inward=closed&&vol<0;
 return {V:nV,E:eA.length,F:nF,quads:quads,nonQuads:nonQuads,maxRing:maxRing,
  openEdges:open,nonManifold:nonman,inconsistentEdges:bad,flippedFaces:inward?0:flip,
  closed:closed,inward:inward,volume:+vol.toFixed(9),euler:nV-eA.length+nF,dropped:dropped||0};
}

// ===== the surface =====
// opts:
//   crease  weights: function/Map/object/array, see creaseReader
//   weld    position tolerance for the ring form, default 1e-4 (the app's own)
//   limit   hard cap on quads (default 400000) so a level typed too high cannot lock the phone up
//   noStats skip the stats pass when the caller only wants the geometry
//   onWarn  function(text) for anything the caller should hear about
function subdivide(mesh,level,opts){
 opts=opts||{};
 level=Math.max(0,Math.min(6,level|0));
 var m=normalize(mesh,opts);
 var cap=opts.limit===undefined?400000:+opts.limit;
 var warn=(typeof opts.onWarn==='function')?opts.onWarn:null;
 // normalize() already built fresh rings, so the step takes them as they are: copying them again here
 // was a second full pass over the mesh and most of the garbage it made
 var cur={P:m.P,F:m.F,WF:null};
 // level 0: weights are read off the mesh as handed in, by the edge's own two ends
 var W=creaseReader(opts.crease);
 if(W)cur.WF=function(id,a,b){return W(a,b)};
 var done=0;
 for(var l=0;l<level;l++){
  var nq=0;
  for(var f2=0;f2<cur.F.length;f2++){
   nq+=cur.F[f2].v.length;
   if(cur.F[f2].holes)for(var h2=0;h2<cur.F[f2].holes.length;h2++)nq+=cur.F[f2].holes[h2].length;
  }
  if(nq>cap){
   if(warn)warn('md-ccsurf: level '+(l+1)+' would make '+nq+' quads (cap '+cap+'), stopped at '+l);
   break;
  }
  var st=step(cur.P,cur.F,cur.WF);
  var ew=st.EW;
  cur={P:st.P,F:st.F,WF:ew?(function(arr){return function(id){return arr[id]||0}})(ew):null};
  done=l+1;
 }
 return finish(cur,done,opts);
}

function finish(cur,level,opts){
 var P=cur.P,F=cur.F,out={level:level,V:new Array(P.length),F:F,points:P,stats:null};
 for(var i=0;i<P.length;i++)out.V[i]={p:{x:P[i][0],y:P[i][1],z:P[i][2]}};
 // the cage form commitMesh wants is the same points in ring order, so it is built when it is asked for
 // instead of on every evaluation
 var rings=null;
 Object.defineProperty(out,'rings',{enumerable:true,get:function(){
  if(rings)return rings;
  rings=new Array(F.length);
  for(var k=0;k<F.length;k++){
   var f=F[k],v=f.v,n=v.length,rr=new Array(n);
   for(var j=0;j<n;j++){var q=P[v[j]];rr[j]=[q[0],q[1],q[2]]}
   rings[k]={v:rr,mat:f.mat===undefined?0:f.mat};
  }
  return rings;
 }});
 if(!opts||!opts.noStats)out.stats=statsRaw(P,F,0);
 out.verts=out.V.length;out.faces=out.F.length;
 return out;
}

global.CC={
 version:VERSION,
 subdivide:subdivide,
 stats:stats,
 creaseReader:creaseReader,
 creasesFromSegments:creasesFromSegments,
 normalize:function(mesh,opts){var m=normalize(mesh,opts);return {V:m.V,F:m.F,dropped:m.dropped,count:m.F.length}},
 toCage:function(res){return res.rings},
 fromCage:function(rings,opts){return normalize({rings:rings},opts)}
};

// ===== the page's own mesh, when the edit layer is up =====
// Read-only. It takes the polygon mesh the edit tools see (the osh rings, through the two readers the
// edit layer already publishes) and hands it back in this module's shape, so a caller can evaluate the
// surface without copying anything by hand. It never writes to the object: putting the result back on
// the mesh is the modifier stack's job, not the evaluator's.
global.CC.app={
 readCore:function(){
  if(typeof edApi==='undefined'||!edApi||typeof edApi.edges!=='function'||typeof edApi.faceLoops!=='function')return null;
  var edges=edApi.edges(),loops=edApi.faceLoops(),V=[],F=[],i,id=new Map(),orphan=0,skipped=0;
  // a core vert only reaches this mesh through an edge. buildCore welds by position, so a pole that
  // collapses a triangle can leave a vert on no edge at all; it is not part of the surface and is
  // left out rather than invented a position.
  for(i=0;i<edges.length;i++){
   var e=edges[i];
   if(!id.has(e.a)){id.set(e.a,V.length);V.push({p:{x:e.pa[0],y:e.pa[1],z:e.pa[2]}})}
   if(!id.has(e.b)){id.set(e.b,V.length);V.push({p:{x:e.pb[0],y:e.pb[1],z:e.pb[2]}})}
  }
  for(i=0;i<loops.length;i++){
   var l=loops[i];
   if(!l||l.length<3){skipped++;continue}
   var ring=[],bad=false;
   for(var j=0;j<l.length;j++){var n=id.get(l[j]);if(n===undefined){bad=true;break}ring.push(n)}
   if(bad){skipped++;continue}
   F.push({v:ring});
  }
  if(!F.length)return null;
  var st=(typeof edApi.state==='function')?edApi.state():null;
  if(st&&st.V!==undefined)orphan=Math.max(0,st.V-V.length);
  return {V:V,F:F,orphan:orphan,skipped:skipped};
 },
 evalCurrent:function(level,opts){
  var m=this.readCore();
  if(!m)return null;
  return subdivide(m,level,opts);
 }
};
})(typeof window!=='undefined'?window:(typeof globalThis!=='undefined'?globalThis:this));
