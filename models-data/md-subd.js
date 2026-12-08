// v2: subdivision surface (Catmull-Clark) on the selected object, with levels and a way back.
// The object keeps its original geometry, so رجوع restores it exactly.
(function(){
if(window.subdApi||typeof THREE==='undefined'||typeof S==='undefined')return;
const RK=p=>Math.round(p.x*1e4)+','+Math.round(p.y*1e4)+','+Math.round(p.z*1e4);
function matIdxAt(g,ti){
 const gs=g.groups;if(!gs||!gs.length)return 0;const p=ti*3;
 for(const gr of gs){if(p>=gr.start&&p<gr.start+gr.count)return gr.materialIndex}
 return 0;
}
// The texture mapping a mesh already has, readable at any point on it: an index of its triangles,
// so a point that lies in one of their planes takes the uv that triangle's own mapping gives it.
// The cage the edit tools leave (userData.edCage) carries points and nothing else, so this is how
// a cage ring gets the mapping the triangles under it already had. Shared with md-edit.js, which
// uses it to carry the texture through bevel and the other face tools (window.kkUV).
function uvLook(geo,matrix){
 const pos=geo&&geo.attributes&&geo.attributes.position,uv=geo&&geo.attributes&&geo.attributes.uv;
 if(!pos||!uv)return null;
 const M=matrix||new THREE.Matrix4();
 const idx=geo.index?geo.index.array:[...Array(pos.count).keys()];
 const tris=[];const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
 for(let i=0;i+2<idx.length;i+=3){
  const P=[0,1,2].map(k=>new THREE.Vector3().fromBufferAttribute(pos,idx[i+k]).applyMatrix4(M));
  const U=[0,1,2].map(k=>[uv.getX(idx[i+k]),uv.getY(idx[i+k])]);
  const n=new THREE.Vector3().subVectors(P[1],P[0]).cross(new THREE.Vector3().subVectors(P[2],P[0]));
  const L=n.length();if(L<1e-12)continue;
  n.multiplyScalar(1/L);
  tris.push({P,U,n,d:n.dot(P[0])});
  P.forEach(q=>{for(let a=0;a<3;a++){const x=q.getComponent(a);if(x<lo[a])lo[a]=x;if(x>hi[a])hi[a]=x}});
 }
 if(!tris.length)return null;
 const span=Math.max(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2])||1;
 const eps=Math.max(span*3e-4,1e-7),cell=Math.max(span/16,1e-4);
 const grid=new Map(),ck=(x,y,z)=>x+','+y+','+z;
 tris.forEach((t,ti)=>{
  const a=[1e9,1e9,1e9],b=[-1e9,-1e9,-1e9];
  t.P.forEach(q=>{for(let k=0;k<3;k++){const x=q.getComponent(k);if(x<a[k])a[k]=x;if(x>b[k])b[k]=x}});
  const c0=[0,1,2].map(k=>Math.floor((a[k]-eps-lo[k])/cell)),c1=[0,1,2].map(k=>Math.floor((b[k]+eps-lo[k])/cell));
  for(let x=c0[0];x<=c1[0];x++)for(let y=c0[1];y<=c1[1];y++)for(let z=c0[2];z<=c1[2];z++){
   const kk=ck(x,y,z);let arr=grid.get(kk);if(!arr){arr=[];grid.set(kk,arr)}arr.push(ti)};
 });
 const e1=new THREE.Vector3(),e2=new THREE.Vector3(),dd=new THREE.Vector3();
 // blend: a point that sits on no face plane at all - the middle of a two-segment bevel profile, or
 // the middle of a corner patch - has no mapping of its own. It is between the two faces the chamfer
 // joins, so its uv is those two mappings at the point, weighted by how far it leans each way. Without
 // this a seg-2 bevel's middle ring had no mapping and the strip pinched to one texel.
 const far=span*0.35;
 return (p,blend)=>{
  const c=[0,1,2].map(k=>Math.floor((p.getComponent(k)-lo[k])/cell));
  let b0=null,d0=eps,b1=null,d1=1e9;
  const cap=blend?far:eps;
  for(let x=c[0]-1;x<=c[0]+1;x++)for(let y=c[1]-1;y<=c[1]+1;y++)for(let z=c[2]-1;z<=c[2]+1;z++){
   const arr=grid.get(ck(x,y,z));if(!arr)continue;
   for(const ti of arr){
    const t=tris[ti];
    const dist=Math.abs(t.n.dot(p)-t.d);
    if(dist>cap&&dist>d1)continue;
    e1.subVectors(t.P[1],t.P[0]);e2.subVectors(t.P[2],t.P[0]);dd.subVectors(p,t.P[0]);
    const a11=e1.dot(e1),a12=e1.dot(e2),a22=e2.dot(e2),b1v=dd.dot(e1),b2v=dd.dot(e2);
    const det=a11*a22-a12*a12;
    if(Math.abs(det)<1e-18)continue;
    const s=(b1v*a22-b2v*a12)/det,tq=(a11*b2v-a12*b1v)/det;
    const u0=t.U[0][0]+s*(t.U[1][0]-t.U[0][0])+tq*(t.U[2][0]-t.U[0][0]);
    const v0=t.U[0][1]+s*(t.U[1][1]-t.U[0][1])+tq*(t.U[2][1]-t.U[0][1]);
    if(!isFinite(u0)||!isFinite(v0))continue;
    if(dist<d0){d1=d0;b1=b0;d0=dist;b0=[u0,v0]}
    else if(dist<d1){d1=dist;b1=[u0,v0]}
   }}
  if(b0&&(d0<=eps||!blend))return b0;
  if(blend&&b0&&b1&&d0<far){
   const w=d0/(d0+d1||1);
   return [b0[0]+(b1[0]-b0[0])*w,b0[1]+(b1[1]-b0[1])*w];
  }
  return b0;
 };
}
try{window.kkUV={look:uvLook}}catch(e){}
function uvLookup(m){
 try{return uvLook(m.geometry,m.matrixWorld)}catch(e){return null}
}
// weld a mesh's triangles by position, merge coplanar neighbours into polygons, keep a material per face
// The polygon cage the edit tools actually built, kept on the mesh by commitMesh (m.userData.edCage,
// rings in the mesh's own local space). Reading it means Catmull-Clark sees the quads the tools made
// instead of guessing polygons back out of triangles, which used to merge every flat region into one
// big face and throw the cage's density away.
function cageSurf(m){
 const c=m.userData&&m.userData.edCage;
 if(!c||!c.rings||!c.rings.length)return null;
 m.updateWorldMatrix(true,false);
 const V=[],vm=new Map(),byMat=new Map();
 const uvAt=uvLookup(m);
 for(const r of c.rings){
  if(!r||!r.v||r.v.length<3)continue;
  const ring=[];
  for(const q of r.v){
   const p=new THREE.Vector3(q[0],q[1],q[2]).applyMatrix4(m.matrixWorld);
   const k=Math.round(p.x*1e4)+','+Math.round(p.y*1e4)+','+Math.round(p.z*1e4);
   let id=vm.get(k);if(id===undefined){id=V.length;V.push(p.clone());vm.set(k,id)}
   ring.push(id);
  }
  // a ring that repeats a neighbour is degenerate there; drop the repeat, keep the polygon
  const clean=ring.filter((x,i)=>x!==ring[(i+1)%ring.length]);
  if(clean.length<3)continue;
  const mi=r.mat||0;
  let a=byMat.get(mi);if(!a){a={V:[],F:[]};byMat.set(mi,a)}
  const map=new Map();
  a.F.push({v:clean.map(i=>{let id=map.get(i);if(id===undefined){id=a.V.length;a.V.push(V[i].clone());map.set(i,id)}return id}),mat:mi,
   uv:uvAt?clean.map(i=>uvAt(V[i])):null});
 }
 const surfs=[];byMat.forEach(a=>{if(a.F.length)surfs.push(a)});
 return surfs.length?{surfs}:null;
}
function meshFaces(m){
 m.updateWorldMatrix(true,false);
 const cg=cageSurf(m);
 if(cg)return cg;
 const g=m.geometry,pos=g.attributes.position;
 const idx=g.index?Array.from(g.index.array):[...Array(pos.count).keys()];
 const mats=Array.isArray(m.material)?m.material:[m.material];
 const mid=new Map();const mobId=ob=>{let i=mid.get(ob);if(i===undefined){i=mid.size;mid.set(ob,i)}return i};
 // weld per material object: a wall stored as an inside face plus an outside face is two surfaces,
 // not one zero-thickness shell
 const V=[],vm=new Map(),T=[];
 const uva=g.attributes.uv;
 for(let i=0;i+2<idx.length;i+=3){
  const mi=matIdxAt(g,i/3),mob=mobId(mats[mi]||mats[0]);
  const uu=uva?[0,1,2].map(k=>[uva.getX(idx[i+k]),uva.getY(idx[i+k])]):null;
  const t=[];
  for(let k=0;k<3;k++){
   const gi=idx[i+k];
   const p=new THREE.Vector3().fromBufferAttribute(pos,gi).applyMatrix4(m.matrixWorld);
   const kk=mob+':'+RK(p);let id=vm.get(kk);
   if(id===undefined){id=V.length;V.push(p.clone());vm.set(kk,id)}
   t.push(id);
  }
  if(t[0]===t[1]||t[1]===t[2]||t[0]===t[2])continue;
  T.push({v:t,mat:mi,surf:mob,uv:uu});
 }
 const fn=T.map(t=>{const A=V[t.v[0]],B=V[t.v[1]],C=V[t.v[2]];
  const n=new THREE.Vector3().subVectors(B,A).cross(new THREE.Vector3().subVectors(C,A));
  return n.lengthSq()<1e-16?new THREE.Vector3(0,1,0):n.normalize()});
 const em=new Map();
 T.forEach((t,ti)=>{for(let k=0;k<3;k++){const a=t.v[k],b=t.v[(k+1)%3],kk=a<b?a+'_'+b:b+'_'+a;
  let e=em.get(kk);if(!e){e={t:[]};em.set(kk,e)}e.t.push(ti)}});
 const fOf=new Array(T.length).fill(-1),groups=[];
 T.forEach((t,ti)=>{
  if(fOf[ti]>=0)return;
  const fid=groups.length,grp=[ti],q=[ti];fOf[ti]=fid;
  while(q.length){
   const cur=T[q.pop()];
   for(let k=0;k<3;k++){
    const a=cur.v[k],b=cur.v[(k+1)%3],kk=a<b?a+'_'+b:b+'_'+a;
    const e=em.get(kk);if(!e)continue;
    for(const nt of e.t){
     if(fOf[nt]>=0)continue;
     const o=T[nt];
     if(o.mat!==t.mat||o.surf!==t.surf)continue;
     if(fn[nt].dot(fn[ti])<.9995)continue;
     fOf[nt]=fid;grp.push(nt);q.push(nt);
    }
   }
  }
  groups.push({t:grp,mat:t.mat,surf:t.surf});
 });
 const dirUV=new Map();
 T.forEach(t=>{if(!t.uv)return;for(let k=0;k<3;k++){const kk=t.v[k]+'>'+t.v[(k+1)%3];if(!dirUV.has(kk))dirUV.set(kk,t.uv[k])}});
 const faces=[];
 groups.forEach(f=>{
  const cn=new Map(),dir=new Map();
  f.t.forEach(ti=>{const t=T[ti];for(let k=0;k<3;k++){const a=t.v[k],b=t.v[(k+1)%3],kk=a<b?a+'_'+b:b+'_'+a;
   cn.set(kk,(cn.get(kk)||0)+1);if(!dir.has(kk))dir.set(kk,[a,b])}});
  const nx=new Map();let st=null;
  cn.forEach((n,kk)=>{if(n!==1)return;const d=dir.get(kk);nx.set(d[0],d[1]);if(st===null)st=d[0]});
  if(st===null)return;
  const loop=[];let cur=st,guard=0;
  while(guard++<20000){loop.push(cur);const n2=nx.get(cur);if(n2===undefined)return;if(n2===st)break;cur=n2}
  if(loop.length>=3){
   // a face built as a fan of triangles leaves its middle vertex off the loop: that face is a
   // cap (a cylinder base, a prism end), not a design face - flatCapEdges() reads it as one
   const onLoop=new Set(loop);let fan=false;
   for(const ti of f.t){for(const vi of T[ti].v){if(!onLoop.has(vi)){fan=true;break}}if(fan)break}
   // the loop's own texture: the corner each directed edge starts from, read off the triangle that
   // edge came out of, so a face keeps the mapping it had rather than a fresh guess
   const luv=loop.map((vi,k)=>{const nx2=loop[(k+1)%loop.length];const q=dirUV.get(vi+'>'+nx2);return q||null});
   faces.push({v:loop,mat:f.mat,surf:f.surf,fan,uv:luv.every(q=>!!q)?luv:null});
  }
 });
 // hand back one vertex set per surface so Catmull-Clark never mixes an inside and an outside face
 const out=[];
 const byS=new Map();
 faces.forEach(f=>{let a=byS.get(f.surf);if(!a){a={V:[],F:[],map:new Map()};byS.set(f.surf,a)}
  a.F.push({v:f.v.map(i=>{let id=a.map.get(i);if(id===undefined){id=a.V.length;a.V.push(V[i].clone());a.map.set(i,id)}return id}),mat:f.mat,uv:f.uv||null})});
 byS.forEach(a=>out.push(a));
 return {surfs:out};
}
// Edge creases. Stored on the object as world-space segments plus a 0..1 weight
// (obj.userData.edCreases), like Blender's crease layer. The test is geometric: an edge is
// creased when both its ends sit on a crease segment, so the crease keeps working after every
// level even though the edge indices are rebuilt.
function creaseFn(obj,m){
 const segs=[];
 try{
  const arr=(obj&&obj.userData&&obj.userData.edCreases)||[];
  if(!arr.length)return null;
  m.updateWorldMatrix(true,false);
  arr.forEach(s=>{
   const A=new THREE.Vector3(s[0],s[1],s[2]).applyMatrix4(m.matrixWorld);
   const B=new THREE.Vector3(s[3],s[4],s[5]).applyMatrix4(m.matrixWorld);
   if(A.distanceToSquared(B)<1e-12)return;
   segs.push({A,B,w:Math.max(0,Math.min(1,s[6]===undefined?1:+s[6]))});
  });
 }catch(e){return null}
 if(!segs.length)return null;
 const d=new THREE.Vector3(),t=new THREE.Vector3();
 return (p,q)=>{
  let best=0;
  for(let i=0;i<segs.length;i++){
   const s=segs[i];
   d.subVectors(s.B,s.A);
   const L2=d.lengthSq();
   const t1=t.subVectors(p,s.A).dot(d)/L2, t2=t.subVectors(q,s.A).dot(d)/L2;
   if(t1<-0.02||t1>1.02||t2<-0.02||t2>1.02)continue;
   const perp1=t.subVectors(p,s.A).addScaledVector(d,-t1).length();
   const perp2=t.subVectors(q,s.A).addScaledVector(d,-t2).length();
   if(perp1<2e-3&&perp2<2e-3&&s.w>best)best=s.w;
  }
  return best;
 };
}
// The plane a face lies in, or null when its points are collinear.
function planeOf(V,f){
 const P=f.v.map(i=>V[i]);let n=null;
 for(let k=1;k+1<P.length;k++){
  const c=new THREE.Vector3().subVectors(P[k],P[0]).cross(new THREE.Vector3().subVectors(P[k+1],P[0]));
  if(c.lengthSq()>1e-20){n=c.normalize();break}
 }
 return n?{n,d:n.dot(P[0])}:null;
}
// Which edges belong to the border of a flat cap. A cap is a planar region that is one face with
// more than four sides, one face that came out of a triangle fan, or several connected coplanar
// faces. A cap's border is creased so the cap subdivides inside its own plane instead of doming:
// that is what keeps a cylinder's flat base flat instead of turning it into a cone.
function flatCapEdges(V,F,fanAt0){
 const n=F.length;if(!n)return null;
 const ek=(a,b)=>a<b?a+'_'+b:b+'_'+a;
 const pl=F.map(f=>planeOf(V,f));
 const key=f=>{const p=pl[f];if(!p)return null;
  return [p.n.x,p.n.y,p.n.z,p.d].map(x=>Math.round(x*1e4)/1e4).join('|')};
 const eF=new Map();
 F.forEach((f,fi)=>{const m=f.v.length;for(let k=0;k<m;k++){const kk=ek(f.v[k],f.v[(k+1)%m]);
  let a=eF.get(kk);if(!a){a=[];eF.set(kk,a)}a.push(fi)}});
 const par=F.map((_,i)=>i);
 const find=i=>{while(par[i]!==i){par[i]=par[par[i]];i=par[i]}return i};
 const uni=(a,b)=>{a=find(a);b=find(b);if(a!==b)par[b]=a};
 const ks=F.map((f,i)=>key(i));
 eF.forEach(a=>{if(a.length!==2)return;if(!ks[a[0]]||ks[a[0]]!==ks[a[1]])return;uni(a[0],a[1])});
 const cl=new Map();
 F.forEach((f,i)=>{const r=find(i);let c=cl.get(r);if(!c){c={n:0,fs:[]};cl.set(r,c)}c.n++;c.fs.push(i)});
 const out=new Set();let any=false;
 cl.forEach(c=>{
  const one=c.fs[0];
  let cap=(c.n>=2)||(F[one].v.length>4)||!!(fanAt0&&fanAt0[one]);
  // a lone flat triangle is only a cap when its three edges meet the next faces at a sharp
  // angle: a prism end sits about 90 degrees off its walls, a sphere's pole triangle sits about
  // 15 degrees off its neighbours, and creasing that would put a hard spike on every pole
  if(!cap&&c.n===1&&F[one].v.length===3&&pl[one]){
   const f=F[one];
   cap=true;
   for(let k=0;k<3;k++){
    const kk=ek(f.v[k],f.v[(k+1)%3]);
    const nb=(eF.get(kk)||[]).filter(g=>g!==one);
    if(!nb.length){cap=false;break}
    let near=0;
    for(const g of nb){if(!pl[g])continue;const d=Math.abs(pl[one].n.dot(pl[g].n));if(d>near)near=d}
    if(near>Math.cos(60*Math.PI/180)){cap=false;break}
   }
  }
  if(!cap)return;
  any=true;
  const inPatch=new Set(c.fs);
  c.fs.forEach(fi=>{const f=F[fi],m=f.v.length;
   for(let k=0;k<m;k++){
    const kk=ek(f.v[k],f.v[(k+1)%m]);
    let cnt=0;for(const g of eF.get(kk))if(inPatch.has(g))cnt++;
    if(cnt===1)out.add(kk);
   }});
 });
 return any?out:null;
}
// one Catmull-Clark step: returns quads as explicit points, welded back by the caller
function ccStep(V,F,weights,capEdges){
 const fp=F.map(f=>{const c=new THREE.Vector3();f.v.forEach(i=>c.add(V[i]));return c.multiplyScalar(1/f.v.length)});
 // face-varying uv: the texture is carried per face corner, not per vertex, so two faces that meet
 // at a seam keep their own mappings instead of sharing one - the same layer Blender subdivides
 const fpUV=F.map(f=>{if(!f.uv)return null;let u=0,v=0;f.uv.forEach(q=>{u+=q[0];v+=q[1]});return [u/f.v.length,v/f.v.length]});
 const em=new Map();
 F.forEach((f,fi)=>{const n=f.v.length;for(let k=0;k<n;k++){const a=f.v[k],b=f.v[(k+1)%n],kk=a<b?a+'_'+b:b+'_'+a;
  let e=em.get(kk);if(!e){e={a,b,fs:[]};em.set(kk,e)}e.fs.push(fi)}});
 try{const h={};em.forEach(e=>{h[e.fs.length]=(h[e.fs.length]||0)+1});
  const D=window.__ccDbg||(window.__ccDbg={skip:0,faces:0,quads:0});D.faceEdgeHist=h;D.nF=F.length;D.nV=V.length;}catch(e){}
 try{const h={};em.forEach(e=>{h[e.fs.length]=(h[e.fs.length]||0)+1});
  const D=window.__ccDbg||(window.__ccDbg={skip:0,faces:0,quads:0});D.faceEdgeHist=h;D.nF=F.length;D.nV=V.length;}catch(e){}
 const ep=new Map();
 const cw=new Map();
 em.forEach((e,kk)=>{
  const A=V[e.a],B=V[e.b];
  const mid=A.clone().add(B).multiplyScalar(.5);
  let w=(weights&&weights.get(kk))||0;
  if(capEdges&&capEdges.has(kk)&&w<1)w=1;
  cw.set(kk,w);
  if(w>=1){ep.set(kk,mid);return}
  let p;
  if(e.fs.length===2)p=A.clone().add(B).add(fp[e.fs[0]]).add(fp[e.fs[1]]).multiplyScalar(.25);
  else p=mid.clone();
  ep.set(kk,w>0?p.lerp(mid,w):p);
 });
 const nv=[];
 for(let i=0;i<V.length;i++){
  const fAdj=[],eMid=[],bnd=[];
  em.forEach((e,kk)=>{
   if(e.a!==i&&e.b!==i)return;
   eMid.push(V[e.a].clone().add(V[e.b]).multiplyScalar(.5));
   if(e.fs.length===2){e.fs.forEach(fi=>{if(fAdj.indexOf(fi)<0)fAdj.push(fi)})}
   else bnd.push(kk);
  });
  const P=V[i];
  // crease vertex rule: two creased edges pull the vertex toward their midpoint line, three or
  // more pin it as a corner - this is what keeps a box a box under subdivision
  const cre=[];
  em.forEach((e,kk)=>{
   if(e.a!==i&&e.b!==i)return;
   const w=cw.get(kk)||0;
   if(w>0)cre.push({w,mid:V[e.a].clone().add(V[e.b]).multiplyScalar(.5)});
  });
  let vp=null;
  if(cre.length>=2){
   let cwv=0;cre.forEach(c=>{if(c.w>cwv)cwv=c.w});
   let cp;
   if(cre.length===2)cp=P.clone().multiplyScalar(6).add(cre[0].mid).add(cre[1].mid).multiplyScalar(1/8);
   else cp=P.clone();
   vp={pt:cp,w:cwv};
  }
  if(bnd.length>=2){
   const m1=em.get(bnd[0]),m2=em.get(bnd[bnd.length-1]);
   const a1=V[m1.a].clone().add(V[m1.b]).multiplyScalar(.5);
   const a2=V[m2.a].clone().add(V[m2.b]).multiplyScalar(.5);
   const d1=new THREE.Vector3().subVectors(V[m1.a],V[m1.b]).normalize();
   const d2=new THREE.Vector3().subVectors(V[m2.a],V[m2.b]).normalize();
   let bv;
   if(Math.abs(d1.dot(d2))<0.9)bv=P.clone();
   else bv=a1.add(a2).add(P.clone().multiplyScalar(6)).multiplyScalar(1/8);
   nv.push(vp?bv.lerp(vp.pt,vp.w):bv);
  }else if(!eMid.length){
   nv.push(P.clone());
  }else{
   const n=eMid.length;
   const Fv=new THREE.Vector3();fAdj.forEach(fi=>Fv.add(fp[fi]));Fv.multiplyScalar(1/Math.max(fAdj.length,1));
   const Rv=new THREE.Vector3();eMid.forEach(q=>Rv.add(q));Rv.multiplyScalar(1/eMid.length);
   const sv=Fv.add(Rv.multiplyScalar(2)).add(P.clone().multiplyScalar(n-3)).multiplyScalar(1/n);
   nv.push(vp?sv.lerp(vp.pt,vp.w):sv);
  }
 }
 const out=[];
 F.forEach((f,fi)=>{
  const n=f.v.length;
  for(let k=0;k<n;k++){
   const vk=f.v[k],vnext=f.v[(k+1)%n],vprev=f.v[(k-1+n)%n];
   const eNext=vk<vnext?vk+'_'+vnext:vnext+'_'+vk;
   const ePrev=vprev<vk?vprev+'_'+vk:vk+'_'+vprev;
   const b=ep.get(eNext),c=ep.get(ePrev);
   if(!b||!c){try{const D=window.__ccDbg||(window.__ccDbg={skip:0,faces:0,quads:0});D.skip++}catch(e){}continue}
   try{const D=window.__ccDbg||(window.__ccDbg={skip:0,faces:0,quads:0});D.quads++}catch(e){}
   // the quad's four uvs: this corner, the edge point toward the next corner, the face centre, and
   // the edge point back toward the previous corner - all read inside this face, so a seam stays
   let quv=null;
   if(f.uv&&f.uv[k]&&f.uv[(k+1)%n]&&f.uv[(k-1+n)%n]&&fpUV[fi]){
    const uk=f.uv[k],un=f.uv[(k+1)%n],up=f.uv[(k-1+n)%n];
    quv=[[uk[0],uk[1]],[(uk[0]+un[0])*.5,(uk[1]+un[1])*.5],[fpUV[fi][0],fpUV[fi][1]],[(up[0]+uk[0])*.5,(up[1]+uk[1])*.5]];
   }
   out.push({pts:[nv[vk],b,fp[fi],c],mat:f.mat,uv:quv});
  }
 });
 return {quads:out,nv,ep,em};
}
function levelsOf(V,F,n,cr,fanAt0){
 let cur={V,F};
 // The object's crease segments are turned into a weight on the cage's edges once. From there on
 // every level hands its weights down to the two halves of each creased edge, so a crease keeps
 // its line at every level. The old code re-tested each edge's position against the crease segment
 // on every level, which lost the edge as soon as the corner it ends at moved off the line - a
 // single creased edge was gone by level 2, and a crease could never end at a smooth vertex.
 let weights=null;
 if(cr){
  weights=new Map();
  const em0=new Map();
  cur.F.forEach(f=>{const m=f.v.length;for(let k=0;k<m;k++){const a=f.v[k],b=f.v[(k+1)%m];
   const kk=a<b?a+'_'+b:b+'_'+a;em0.set(kk,{a,b})}});
  em0.forEach((e,kk)=>{const w=cr(cur.V[e.a],cur.V[e.b]);if(w>0)weights.set(kk,w)});
 }
 for(let l=0;l<n;l++){
  const capEdges=flatCapEdges(cur.V,cur.F,l===0?fanAt0:null);
  const st=ccStep(cur.V,cur.F,weights,capEdges);
  const quads=st.quads;
  const NV=[],vm=new Map(),NF=[];
  quads.forEach(q=>{
   const ids=q.pts.map(p=>{const k=RK(p);let id=vm.get(k);if(id===undefined){id=NV.length;NV.push(p.clone());vm.set(k,id)}return id});
   const u=new Set(ids);
   if(u.size<4){try{const D=window.__lvDbg||(window.__lvDbg={quads:0,drop:0,pts:[]});D.drop++;if(D.pts.length<4)D.pts.push(q.pts.map(p=>p.toArray().map(x=>+x.toFixed(4))))}catch(e){}return}
   NF.push({v:ids,mat:q.mat,uv:q.uv||null});
  });
  try{const em2=new Map();
   NF.forEach(f=>{const n=f.v.length;for(let k=0;k<n;k++){const a=f.v[k],b=f.v[(k+1)%n];const kk=a<b?a+'_'+b:b+'_'+a;em2.set(kk,(em2.get(kk)||0)+1)}});
   const h={};em2.forEach(n=>{h[n]=(h[n]||0)+1});
   const D=window.__lvDbg||(window.__lvDbg={quads:0,drop:0,pts:[],hist:{},level:0});
   D.hist['L'+l]=h;D.level=l;D.nv=NV.length;D.nf=NF.length;}catch(e){}
  try{const em2=new Map();
   NF.forEach(f=>{const n=f.v.length;for(let k=0;k<n;k++){const a=f.v[k],b=f.v[(k+1)%n];const kk=a<b?a+'_'+b:b+'_'+a;em2.set(kk,(em2.get(kk)||0)+1)}});
   const h={};em2.forEach(n=>{h[n]=(h[n]||0)+1});
   const D=window.__lvDbg||(window.__lvDbg={quads:0,drop:0,pts:[],hist:{},level:0});
   D.hist['L'+l]=h;D.level=l;D.nv=NV.length;D.nf=NF.length;}catch(e){}
  // a creased edge splits into two edges that lie along it: both inherit the weight
  const nw=new Map();
  if(weights&&weights.size){
   const idOf=p=>vm.get(RK(p));
   weights.forEach((w,kk)=>{
    if(!(w>0))return;
    const e=st.em.get(kk);if(!e)return;
    const ie=idOf(st.ep.get(kk));if(ie===undefined)return;
    const ia=idOf(st.nv[e.a]),ib=idOf(st.nv[e.b]);
    if(ia!==undefined&&ia!==ie)nw.set(ia<ie?ia+'_'+ie:ie+'_'+ia,w);
    if(ib!==undefined&&ib!==ie)nw.set(ib<ie?ib+'_'+ie:ie+'_'+ib,w);
   });
  }
  weights=nw;
  cur={V:NV,F:NF};
 }
 return cur;
}
function buildFor(m,level,obj){
 const core=meshFaces(m);
 if(!core.surfs.length)return null;
 let cr=creaseFn(obj,m);
 // Corner crease experiment (window.CORNER_CREASE: 0 off, 1 the +x corner lines, 2 all four).
 // The cage turns a hard corner where an end plane meets a side plane; Catmull-Clark rounds an
 // uncreased crease by construction, so those lines pull in 0.018-0.020 and their edge points
 // 0.010. Built from the cage right here, so the segments always match the surface being divided.
 if(window.CORNER_CREASE&&m.userData&&m.userData.edCage&&m.userData.edCage.rings){
  const rr=m.userData.edCage.rings;let mx=0,mz=0;
  rr.forEach(r=>{if(!r||!r.v)return;r.v.forEach(q=>{const ax=Math.abs(q[0]),az=Math.abs(q[2]);if(ax>mx)mx=ax;if(az>mz)mz=az})});
  const cm=window.CORNER_CREASE===2?2:1;
  const ok2=q=>Math.abs(Math.abs(q[0])-mx)<1e-4&&Math.abs(Math.abs(q[2])-mz)<1e-4&&(cm===2||q[0]>0);
  const qk=q=>Math.round(q[0]*1e4)+','+Math.round(q[1]*1e4)+','+Math.round(q[2]*1e4);
  const seen=new Set(),segs=[];
  rr.forEach(r=>{if(!r||!r.v||r.v.length<3)return;const n=r.v.length;
   for(let k=0;k<n;k++){const a=r.v[k],b=r.v[(k+1)%n];
    if(!ok2(a)||!ok2(b))continue;
    const ka=qk(a),kb=qk(b);if(ka===kb)continue;
    const key=ka<kb?ka+'|'+kb:kb+'|'+ka;if(seen.has(key))continue;seen.add(key);
    segs.push([a[0],a[1],a[2],b[0],b[1],b[2],1])}});
  if(segs.length){
   const mine=creaseFn({userData:{edCreases:segs}},m);
   if(mine){const base=cr;cr=(p,q)=>{const w=mine(p,q);return w>0?w:(base?base(p,q):0)}}
   try{window.__cornerCrease={mode:cm,segs:segs.length,maxX:+mx.toFixed(4),maxZ:+mz.toFixed(4)}}catch(e){}
  }
 }
 const parts=core.surfs.map(su=>({mat:su.F.length?su.F[0].mat:0,res:levelsOf(su.V,su.F,level,cr,su.F.map(f=>!!f.fan))}));
 const res={V:[],F:[]};
 parts.forEach(p=>{const base=res.V.length;p.res.V.forEach(v=>res.V.push(v));
  p.res.F.forEach(f=>res.F.push({v:f.v.map(i=>i+base),mat:p.mat,uv:f.uv||null}))});
 if(!res.F.length)return null;
 const inv=new THREE.Matrix4().copy(m.matrixWorld).invert();
 const P=[],IDX=[],GRP=[],U=[];const matIdx=new Map(),weld=new Map();
 const mats=Array.isArray(m.material)?m.material.slice():[m.material];
 const useUV=res.F.every(f=>!!f.uv&&f.uv.length===f.v.length);
 res.F.forEach(f=>{
  let mi=matIdx.get(f.mat);if(mi===undefined){mi=mats.length;mats.push(mats[f.mat]||mats[0]);matIdx.set(f.mat,mi)}
  const ids=f.v.map((i,k)=>{
   const lp=res.V[i].clone().applyMatrix4(inv);
   const qu=useUV?f.uv[k]:null;
   // the weld key carries the uv too: a point that carries two mappings (a seam, the border of a
   // cube's six sides) has to be two vertices, or the face that needs the other mapping smears
   const key=lp.x.toFixed(5)+','+lp.y.toFixed(5)+','+lp.z.toFixed(5)+(qu?'|'+qu[0].toFixed(5)+','+qu[1].toFixed(5):'');
   let id=weld.get(key);
   if(id===undefined){id=P.length/3;P.push(lp.x,lp.y,lp.z);if(qu)U.push(qu[0],qu[1]);weld.set(key,id)}
   return id;
  });
  for(let k=1;k+1<ids.length;k++){
   const at=IDX.length;
   IDX.push(ids[0],ids[k],ids[k+1]);
   let g=null;
   if(window.GRP_RUNS){
    // one group per contiguous run of the same material: the ranges then tile the index buffer
    // exactly. The accumulate-into-one-group form below assumes a material's triangles are
    // contiguous, which stops being true as soon as the cage ring order changes (an object join
    // reorders the rings), and the gaps between the ranges are triangles three.js never draws.
    const last=GRP.length?GRP[GRP.length-1]:null;
    g=(last&&last.materialIndex===mi)?last:null;
    if(!g){GRP.push({start:at,count:3,materialIndex:mi})}else g.count+=3;
   }else{
    g=GRP.find(x=>x.materialIndex===mi);
    if(!g){GRP.push({start:at,count:3,materialIndex:mi})}else g.count+=3;
   }
  }
 });
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));
 if(useUV&&U.length===P.length/3*2)geo.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));
 geo.setIndex(IDX);
 geo.computeVertexNormals();
 try{
  const on=m.geometry.attributes.normal,op=m.geometry.attributes.position;
  if(on&&op&&on.count===op.count){
   const ow=[],owN=[];
   for(let i=0;i<op.count;i++){
    const v=new THREE.Vector3().fromBufferAttribute(op,i).applyMatrix4(m.matrixWorld);
    ow.push(v);owN.push(new THREE.Vector3().fromBufferAttribute(on,i))
   }
   const nn=geo.attributes.normal,np=geo.attributes.position;
   for(let i=0;i<np.count;i++){
    const v=new THREE.Vector3().fromBufferAttribute(np,i).applyMatrix4(m.matrixWorld);
    let bi=-1,bd=1e9;
    for(let j=0;j<ow.length;j++){const d=ow[j].distanceToSquared(v);if(d<bd){bd=d;bi=j}}
    if(bi>=0&&owN[bi].lengthSq()>1e-9){nn.setXYZ(i,owN[bi].x,owN[bi].y,owN[bi].z)}
   }
   nn.needsUpdate=true;
  }
 }catch(e){}
 GRP.forEach(g=>geo.addGroup(g.start,g.count,g.materialIndex));
 return {geo,mats,verts:P.length/3,tris:IDX.length/3};
}
function meshesOf(obj){const ms=[];obj.traverse(o=>{if(o.isMesh&&!o.userData.shadow&&o.geometry&&o.geometry.attributes.position)ms.push(o)});return ms}
function apply(obj,level){
 if(!obj)return null;
 level=Math.max(0,Math.min(4,level|0));
 if(!obj.userData.__subd){
  obj.userData.__subd=meshesOf(obj).map(m=>({m,geo:m.geometry,mat:m.material}));
 }
 const saved=obj.userData.__subd;
 // start from the originals every time, so levels up and down are exact
 saved.forEach(r=>{r.m.geometry=r.geo;r.m.material=r.mat});
 let verts=0,tris=0;
 if(level>0){
  saved.forEach(r=>{
   const b=buildFor(r.m,level,obj);
   if(!b)return;
   r.m.geometry=b.geo;r.m.material=b.mats;
   verts+=b.verts;tris+=b.tris;
  });
 }
 obj.userData.__subdLevel=level;
 try{if(obj.userData.shape)obj.userData.edited=true}catch(e){}
 return {level,verts,tris};
}
function revert(obj){
 if(!obj||!obj.userData.__subd)return null;
 const saved=obj.userData.__subd;
 saved.forEach(r=>{try{if(r.m.geometry&&r.m.geometry!==r.geo)r.m.geometry.dispose()}catch(e){}
  r.m.geometry=r.geo;r.m.material=r.mat});
 delete obj.userData.__subd;obj.userData.__subdLevel=0;
 return {level:0};
}
function cost(obj,level){
 const ms=meshesOf(obj);let v=0,t=0;
 ms.forEach(m=>{const core=meshFaces(m);const r=levelsOf(core.V,core.F,level,null);
  let faces=r.F.length;v+=r.V.length;t+=faces*2});
 return {verts:v,quads:t/2};
}
function cur(){try{return (typeof sel!=='undefined')?sel:null}catch(e){return null}}
function roomBlocked(o){
 return false;
}
function up(){
 const o=cur();if(!o){if(window.alert)alert('اختار مجسم الأول');return}
 if(roomBlocked(o))return;
 const lv=(o.userData.__subdLevel||0)+1;
 if(lv>4){if(window.alert)alert('أربع مستويات كفاية — ده أقصى حاجة');return}
 const r=apply(o,lv);
 if(window.alert&&r)alert('ساب ديفيجن '+lv+' · '+r.verts+' رأس · '+r.tris+' مثلث');
 try{draw()}catch(e){}
}
function down(){
 const o=cur();if(!o){if(window.alert)alert('اختار مجسم الأول');return}
 if(roomBlocked(o))return;
 const lv=(o.userData.__subdLevel||0)-1;
 if(lv<=0){revert(o);if(window.alert)alert('رجعت للشكل الأصلي');try{draw()}catch(e){}return}
 const r=apply(o,lv);
 if(window.alert&&r)alert('ساب ديفيجن '+lv+' · '+r.verts+' رأس · '+r.tris+' مثلث');
 try{draw()}catch(e){}
}
window.subdApi={apply,revert,cost,up,down,level:o=>(o&&o.userData.__subdLevel)||0,dbg:m=>{const c=meshFaces(m);return {surfs:c.surfs.length,faces:c.surfs.map(x=>x.F.length),lv:c.surfs.map(x=>{const r=levelsOf(x.V,x.F,1);return r.F.length})}}};
try{
 const a=document.createElement('button');a.id='subdup';a.style.display='none';a.onclick=up;document.body.appendChild(a);
 const b=document.createElement('button');b.id='subddown';b.style.display='none';b.onclick=down;document.body.appendChild(b);
 if(window.kkAct){window.kkAct['#subdup']=up;window.kkAct['#subddown']=down}
}catch(e){}
})();
