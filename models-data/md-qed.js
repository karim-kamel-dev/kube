// ===== محرر الفيسات (مرحلة 1): مكعب شبكة بكوادات مستقلة + إكسترودد هندسي حقيقي =====
(function(){
"use strict";
// box faces: origin O, u, v with u x v = outward normal
const FD=[
 {o:[-.5,-.5,.5],u:[1,0,0],v:[0,1,0],n:[0,0,1]},   // 0 front +Z
 {o:[.5,-.5,-.5],u:[-1,0,0],v:[0,1,0],n:[0,0,-1]},  // 1 back -Z
 {o:[.5,-.5,.5],u:[0,0,-1],v:[0,1,0],n:[1,0,0]},    // 2 right +X
 {o:[-.5,-.5,-.5],u:[0,0,1],v:[0,1,0],n:[-1,0,0]},  // 3 left -X
 {o:[-.5,.5,.5],u:[1,0,0],v:[0,0,-1],n:[0,1,0]},    // 4 top +Y
 {o:[-.5,-.5,-.5],u:[1,0,0],v:[0,0,1],n:[0,-1,0]}]; // 5 bottom -Y
const V3=a=>new THREE.Vector3(a[0],a[1],a[2]);
function qn(v){const e1=v[1].clone().sub(v[0]),e2=v[3].clone().sub(v[0]);return e1.cross(e2).normalize()}
function genFace(Q,f,n,uidc){
 const d=FD[f];
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){
  const c=k=>V3(d.o).addScaledVector(V3(d.u),(i+[0,1,1,0][k])/n).addScaledVector(V3(d.v),(j+[0,0,1,1][k])/n);
  Q.push({uid:uidc.v++,f,nrm:V3(d.n),v:[c(0),c(1),c(2),c(3)],alive:true,cap:false});
 }
}
let vmode='f';
function vkey(p){return Math.round(p.x*1e3)+','+Math.round(p.y*1e3)+','+Math.round(p.z*1e3)}
function weldSet(Q,quads){
 const keys=new Set();quads.forEach(q=>q.v.forEach(p=>keys.add(vkey(p))));
 const objs=new Set();
 for(const q of Q)for(const p of q.v)if(keys.has(vkey(p)))objs.add(p);
 return objs;
}
function uverts(Q){const mp=new Map();for(const q of Q){if(!q.alive)continue;for(let k=0;k<4;k++){const key=vkey(q.v[k]);if(!mp.has(key))mp.set(key,{p:q.v[k],uid:q.uid,k})}}return mp}
function renorm(Q){for(const q of Q){const n=qn(q.v);if(n.lengthSq()>.5)q.nrm=n}}
function quadsFromOps(ops){
 const Q=[],uidc={v:0},links=[];let shapeK=null;const shp=(p,k)=>{if(k==='sph'){const l=p.length();if(l>1e-6)p.multiplyScalar(.5/l)}else{const m=Math.max(Math.abs(p.x),Math.abs(p.z)),l=Math.hypot(p.x,p.z);if(l>1e-6){const f=m/l;p.x*=f;p.z*=f}}};
 const det=q=>{if(links.some(L=>L.s===q)){q.v=q.v.map(p=>p.clone());for(let i=links.length-1;i>=0;i--)if(links[i].s===q)links.splice(i,1)}};
 for(const op of ops){
  if(op.t==='grid'){for(let k=Q.length-1;k>=0;k--)if(Q[k].f===op.f)Q.splice(k,1);const n0=Q.length;genFace(Q,op.f,op.n,uidc);if(shapeK){const sn=new Set();for(let i=n0;i<Q.length;i++)for(const p of Q[i].v){if(sn.has(p))continue;sn.add(p);shp(p,shapeK)}renorm(Q)}}
  else if(op.t==='ex'){
   const q=Q.find(x=>x.uid===op.uid);if(!q)continue;
   det(q);
   const base=q.v.map(p=>p.clone());
   q.v.forEach(p=>p.addScaledVector(q.nrm,op.d));
   for(let k=0;k<4;k++){
    const a=base[k],b=base[(k+1)%4];
    const sq={uid:uidc.v++,f:q.f,nrm:null,v:[a,b,b.clone(),a.clone()],alive:true,cap:false,side:q.uid,edge:k};sq.nrm=qn(sq.v);
    sq.v[2]=q.v[(k+1)%4];sq.v[3]=q.v[k];
    Q.push(sq);links.push({s:sq,cap:q,e:k});
   }
   q.cap=true;
  }else if(op.t==='tr'){
   const q=Q.find(x=>x.uid===op.uid);if(!q)continue;
   const _ws=weldSet(Q,[q]);const _pr=op.pr?window.qPrep&&window.qPrep(Q,_ws,op):null;_ws.forEach(p=>{p.x+=op.v[0];p.y+=op.v[1];p.z+=op.v[2];if(op.sn){p.x=Math.round(p.x/op.sn)*op.sn;p.y=Math.round(p.y/op.sn)*op.sn;p.z=Math.round(p.z/op.sn)*op.sn}});if(_pr)_pr();renorm(Q);
  }else if(op.t==='shape'){
   shapeK=op.k;const seen=new Set();
   for(const q of Q)for(const p of q.v){if(seen.has(p))continue;seen.add(p);
    if(op.k==='sph'){const l=p.length();if(l>1e-6)p.multiplyScalar(.5/l)}
    else{const m=Math.max(Math.abs(p.x),Math.abs(p.z)),l=Math.hypot(p.x,p.z);if(l>1e-6){const f=m/l;p.x*=f;p.z*=f}}}
   renorm(Q);
  }else if(op.t==='lc'){
   const ek=(q,k)=>{const a=vkey(q.v[k]),b=vkey(q.v[(k+1)%4]);return a<b?a+'|'+b:b+'|'+a};
   const kk=op.pts.map(([uid,k])=>{const q=Q.find(x=>x.uid===uid);return q?vkey(q.v[k]):null});
   if(kk.includes(null))continue;
   const want=kk[0]<kk[1]?kk[0]+'|'+kk[1]:kk[1]+'|'+kk[0];
   const em=new Map();Q.forEach(q=>{if(!q.alive)return;for(let k=0;k<4;k++){const key=ek(q,k);if(!em.has(key))em.set(key,[]);em.get(key).push({q,k})}});
   const st=(em.get(want)||[])[0];if(!st)continue;
   const vis=new Set([st.q]),list=[{q:st.q,k:st.k}];
   const walk=(q,ex)=>{for(let g=0;g<400;g++){const others=(em.get(ek(q,ex))||[]).filter(x=>x.q!==q);if(others.length!==1)break;const n=others[0];if(vis.has(n.q))break;vis.add(n.q);list.push({q:n.q,k:n.k});q=n.q;ex=(n.k+2)%4}};
   walk(st.q,(st.k+2)%4);walk(st.q,st.k);
   for(const {q,k} of list){
    const i=Q.indexOf(q);if(i<0)continue;Q.splice(i,1);
    const v=j=>q.v[(k+j)%4],mA=v(0).clone().lerp(v(1),.5),mB=v(2).clone().lerp(v(3),.5);
    Q.push({uid:uidc.v++,f:q.f,nrm:q.nrm.clone(),v:[v(0).clone(),mA.clone(),mB.clone(),v(3).clone()],alive:true,cap:false});
    Q.push({uid:uidc.v++,f:q.f,nrm:q.nrm.clone(),v:[mA.clone(),v(1).clone(),v(2).clone(),mB.clone()],alive:true,cap:false});
   }
  }else if(op.t==='vtr'){
   const keys=new Set();
   for(const [uid,k] of op.pts){const q=Q.find(x=>x.uid===uid);if(q)keys.add(vkey(q.v[k]))}
   const objs=new Set();for(const q of Q)for(const p of q.v)if(keys.has(vkey(p)))objs.add(p);
   const _pr=op.pr?window.qPrep&&window.qPrep(Q,objs,op):null;objs.forEach(p=>{p.x+=op.v[0];p.y+=op.v[1];p.z+=op.v[2];if(op.sn){p.x=Math.round(p.x/op.sn)*op.sn;p.y=Math.round(p.y/op.sn)*op.sn;p.z=Math.round(p.z/op.sn)*op.sn}});if(_pr)_pr();renorm(Q);
  }else if(op.t==='xf'){
   const qs=Q.filter(x=>op.uids.includes(x.uid));if(!qs.length)continue;
   const c=new THREE.Vector3(op.c[0],op.c[1],op.c[2]),a=new THREE.Vector3(op.a[0],op.a[1],op.a[2]);
   const ws=weldSet(Q,qs);
   if(op.k==='r'){const qt=new THREE.Quaternion().setFromAxisAngle(a,op.v);ws.forEach(p=>{p.sub(c).applyQuaternion(qt).add(c)})}
   else{const f=Math.max(-.95,op.v);ws.forEach(p=>{const d=p.clone().sub(c),k=d.dot(a)*f;p.addScaledVector(a,k)})}
   renorm(Q);
  }else if(op.t==='sub'){
   const qi=Q.findIndex(x=>x.uid===op.uid);if(qi<0)continue;
   const q=Q[qi],n=Math.max(2,Math.min(6,op.n||2));Q.splice(qi,1);
   const P=(i,j)=>{const u=i/n,v=j/n;const a=q.v[0].clone().lerp(q.v[1],u),b=q.v[3].clone().lerp(q.v[2],u);return a.lerp(b,v)};
   for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const vs=[P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)];
    if(i===0&&j===0)vs[0]=q.v[0];if(i===n-1&&j===0)vs[1]=q.v[1];if(i===n-1&&j===n-1)vs[2]=q.v[2];if(i===0&&j===n-1)vs[3]=q.v[3];
    Q.push({uid:uidc.v++,f:q.f,nrm:q.nrm.clone(),v:vs,alive:true,cap:q.cap,sub:true});
   }
   links.forEach(L=>{if(L.cap===q){L.cap={v:q.v}}});
  }else if(op.t==='mv'){
   const q=Q.find(x=>x.uid===op.uid);if(!q)continue;
   q.v.forEach(p=>p.addScaledVector(q.nrm,op.d));
   links.filter(L=>L.cap===q).forEach(L=>{L.s.v[2]=q.v[(L.e+1)%4];L.s.v[3]=q.v[L.e]});
  }else if(op.t==='inset'||op.t==='bevel'){
   const q=Q.find(x=>x.uid===op.uid);if(!q)continue;
   det(q);
   const c=new THREE.Vector3();q.v.forEach(p=>c.add(p));c.multiplyScalar(.25);
   const old=q.v.map(p=>p.clone());
   const mv=op.t==='bevel'?(op.mv||.05):0;
   const w=old.map(p=>p.clone().lerp(c,op.f).addScaledVector(q.nrm,mv));
   for(let k=0;k<4;k++){
    const sq={uid:uidc.v++,f:q.f,nrm:null,v:[old[k],old[(k+1)%4],w[(k+1)%4].clone(),w[k].clone()],alive:true,cap:false};
    sq.nrm=qn(sq.v);
    Q.push(sq);links.push({s:sq,cap:q,e:k});
   }
   q.v=w;q.cap=true;
  }else if(op.t==='x'&&window.QX&&window.QX[op.k]){window.QX[op.k](Q,op,uidc,vkey,qn);
  }else if(op.t==='del'){
   const q=Q.find(x=>x.uid===op.uid);if(q&&!q.cap)q.alive=false;
  }
 }
 Q.uidn=uidc.v;return Q;
}
function buildGeo(Q,selSet){
 const pos=[],col=[];
 const selC=[1.7,1.35,.5],one=[1,1,1];
 for(const q of Q){
  if(!q.alive)continue;
  const c=selSet&&selSet.has(q.uid)?selC:one;
  const t=[0,1,2,0,2,3];
  for(const k of t){pos.push(q.v[k].x,q.v[k].y,q.v[k].z);col.push(c[0],c[1],c[2])}
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
 return g;
}
function rebuild(G){
 const qe=G.userData.qed,m=G.userData.qmesh;
 const Q=quadsFromOps(qe.ops);
 const g=buildGeo(Q,qe.sel);
 m.geometry.dispose();m.geometry=g;
 if(G.userData.qwire){m.remove(G.userData.qwire);G.userData.qwire.geometry.dispose()}
 const lp=[];
 for(const q of Q){if(!q.alive)continue;for(let k=0;k<4;k++){const a=q.v[k],b=q.v[(k+1)%4];lp.push(a.x,a.y,a.z,b.x,b.y,b.z)}}
 const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(lp,3));
 const w=new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:0x10131a}));
w.raycast=()=>{};G.userData.qwire=w;m.add(w);
 if(G.userData.qpts){m.remove(G.userData.qpts);G.userData.qpts.geometry.dispose();G.userData.qpts=null}
 if(vmode!=='f'&&G===sel){
  const uv=uverts(Q),sk=new Set(qe.vsel.map(([uid,k])=>{const q=Q.find(x=>x.uid===uid);return q?vkey(q.v[k]):''}));
  const pp=[],cc=[];
  uv.forEach((o,key)=>{pp.push(o.p.x,o.p.y,o.p.z);const on=sk.has(key);cc.push(on?1:.15,on?.85:.75,on?.1:1)});
  const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.Float32BufferAttribute(pp,3));pg.setAttribute('color',new THREE.Float32BufferAttribute(cc,3));
  const pt=new THREE.Points(pg,new THREE.PointsMaterial({size:10,sizeAttenuation:false,vertexColors:true,depthTest:true}));
  pt.raycast=()=>{};pt.renderOrder=5;G.userData.qpts=pt;m.add(pt);
 }
}
window.addQBox=function(x=0,z=0,ry=0,sc=1,col=null,ops){
 const m=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshStandardMaterial({color:0x4a6fa5,roughness:.8,vertexColors:true,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}));
 m.userData.tint=1;m.position.y=.5;
 const G=new THREE.Group();G.add(m);
 G.userData={name:'مكعب شبكة',sc,col,shape:'مكعب شبكة',ax:[1,1,1],pieces:[],geo0:[],geo0i:null,qed:{ops:ops?JSON.parse(JSON.stringify(ops)):FD.map((_,f)=>({t:'grid',f,n:4})),sel:new Set(),vsel:[]},qmesh:m};
 G.position.set(x,0,z);G.rotation.y=ry;G.scale.setScalar(sc);
 rebuild(G);
 if(col!=null)tint(G,col);shade(G);addShadow(G);furn.add(G);items.push(G);select(G);return G};
window.quadsFromOps=quadsFromOps;window.qedRebuild=rebuild;window.qedVMode=m=>{vmode=m};window.addQShape=function(k){const n=k==='sph'?6:8;const ops=FD.map((_,f)=>({t:'grid',f,n}));ops.push({t:'shape',k});
 const i=items.length;return addQBox(((i%5)-2)*.5,(((i+1)%3)-1)*.5,0,1.6,0x8a8f98,ops)};
window.qedDump=function(o){return JSON.parse(JSON.stringify(o.userData.qed.ops))};
// selection + ops
function qPick(G,e){
 const r=$('c').getBoundingClientRect(),rc=new THREE.Raycaster();
 rc.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1),cam);
 const m=G.userData.qmesh,hit=rc.intersectObject(m,false)[0];
 if(!hit||hit.faceIndex==null)return;
 const qi=Math.floor(hit.faceIndex/2),Q=quadsFromOps(G.userData.qed.ops).filter(q=>q.alive);
 const q=Q[qi];if(!q)return;
 const s=G.userData.qed.sel;
 if(s.has(q.uid))s.delete(q.uid);else s.add(q.uid);
 rebuild(G);qUIv();
}
function qPickV(G,e){
 const qe=G.userData.qed,m=G.userData.qmesh;m.updateMatrixWorld(true);
 const Q=quadsFromOps(qe.ops),r=$('c').getBoundingClientRect();
 const px=e.clientX,py=e.clientY;
 const S=v=>{const p=m.localToWorld(v.clone());const q=p.clone().project(cam);return {x:r.left+(q.x+1)/2*r.width,y:r.top+(1-q.y)/2*r.height,w:p}};
 const rc=new THREE.Raycaster();
 const vis=w=>{const d=w.clone().sub(cam.position),L=d.length();rc.set(cam.position,d.normalize());rc.near=0;rc.far=L;const h=rc.intersectObject(m,false)[0];return !h||h.distance>L-.03*Math.max(1,L*.1)};
 const toggle=(pts)=>{
  const key=(uid,k)=>{const q=Q.find(x=>x.uid===uid);return q?vkey(q.v[k]):''};
  const want=pts.map(([u,k])=>key(u,k)),have=qe.vsel.map(([u,k])=>key(u,k));
  if(want.every(x=>have.includes(x)))qe.vsel=qe.vsel.filter(([u,k])=>!want.includes(key(u,k)));
  else pts.forEach(([u,k])=>{if(!have.includes(key(u,k)))qe.vsel.push([u,k])});
 };
 if(vmode==='v'){
  let best=null,bd=32;
  uverts(Q).forEach(o=>{const s=S(o.p),d=Math.hypot(s.x-px,s.y-py);if(d<bd&&vis(s.w)){bd=d;best=o}});
  if(best)toggle([[best.uid,best.k]]);
 }else{
  let best=null,bd=26;const seen=new Set();
  for(const q of Q){if(!q.alive)continue;for(let k=0;k<4;k++){
   const a=q.v[k],b=q.v[(k+1)%4],ka=vkey(a),kb=vkey(b),ek=ka<kb?ka+'|'+kb:kb+'|'+ka;if(seen.has(ek))continue;seen.add(ek);
   const A=S(a),B=S(b),dx=B.x-A.x,dy=B.y-A.y,L2=dx*dx+dy*dy||1;
   let t=((px-A.x)*dx+(py-A.y)*dy)/L2;t=Math.max(0,Math.min(1,t));
   const d=Math.hypot(A.x+dx*t-px,A.y+dy*t-py);
   if(d<bd&&vis(a.clone().lerp(b,.5).applyMatrix4(m.matrixWorld))){bd=d;best=[[q.uid,k],[q.uid,(k+1)%4]]}
  }}
  if(best)toggle(best);
 }
 rebuild(G);qUIv();
}
function qExtrude(G,d){
 const qe=G.userData.qed;if(!qe.sel.size)return;
 const Q=quadsFromOps(qe.ops);
 for(const uid of [...qe.sel]){
  const q=Q.find(x=>x.uid===uid);if(!q)continue;
  if(q.cap&&d<0){ // shrink existing extrusion
   const exd=qe.ops.filter(o=>(o.t==='ex'||o.t==='mv')&&o.uid===uid).reduce((s,o)=>s+o.d,0);
   if(exd>0&&exd+d<.02){qe.ops.push({t:'mv',uid,d:-exd+.02});continue}
  }
  if(q.cap)qe.ops.push({t:'mv',uid,d});
  else qe.ops.push({t:'ex',uid,d});
 }
 rebuild(G);qUIv();
}
function qDel(G){
 const qe=G.userData.qed;
 for(const uid of [...qe.sel])qe.ops.push({t:'del',uid});
 qe.sel.clear();rebuild(G);qUIv();
}
function qUndo(G){
 const qe=G.userData.qed;if(!qe.ops.length)return;
 qe.ops.pop();qe.sel.clear();qe.vsel=[];
 rebuild(G);qUIv();
}
function qGrid(G,f,dn){
 const qe=G.userData.qed;
 const last=[...qe.ops].reverse().find(o=>o.t==='grid'&&o.f===f);
 const n=Math.min(8,Math.max(1,(last?last.n:1)+dn));
 qe.ops.push({t:'grid',f,n});
 qe.sel.clear();rebuild(G);qUIv();
}
// panel
const pd=document.createElement('div');pd.id='qed';pd.style.cssText='display:none;position:fixed;bottom:190px;left:8px;z-index:6;background:#161b24ee;border:1px solid #2a3550;border-radius:10px;padding:8px;flex-direction:column;gap:5px;color:#dde;font-size:13px;max-width:215px';
pd.innerHTML='<div style="display:flex;align-items:center;justify-content:space-between;gap:6px"><b>🔷 محرر الفيسات</b><button id="qdx" class="px">×</button></div>'
 +'<div style="display:flex;gap:3px;align-items:center"><button id="qdpk">👆 اختيار فيسات</button><span id="qdn">0 مختار</span></div>'
 +'<div style="display:flex;gap:3px;align-items:center">شبكة الوجه <button id="qdgm">−</button><span id="qdg" style="min-width:20px;text-align:center">1</span><button id="qdgp">+</button></div>'
 +'<div style="display:flex;gap:3px;align-items:center">إكسترودد <button id="qdem">−</button><button id="qdep">+</button><button id="qddl">مسح فيس</button></div>'
 +'<div style="display:flex;gap:3px;align-items:center"><button id="qdin">إنست</button><button id="qdbv">بيفل</button><span style="font-size:11px;color:#9ab">إنست: تصغير الفيس · بيفل: حافة مائلة</span></div>'
+'<div style="display:flex;gap:3px;align-items:center">نمط الاختيار <button id="qmf" class="on">فيس</button><button id="qme">حافة</button><button id="qmv">رأس</button></div>'
 +'<div style="display:flex;gap:3px;align-items:center">أداة الأسهم <button id="qgt" class="on">نقل</button><button id="qgr">تدوير</button><button id="qgs">تكبير</button></div>'
 +'<div style="display:flex;gap:3px;align-items:center">قيمة إنست/بيفل <input id="qam" type="range" min=".05" max=".45" step=".01" value=".15" style="width:90px;padding:0"></div>'
 +'<div style="display:flex;gap:3px;align-items:center">قسّم الفيس <button id="qs2">2×2</button><button id="qs3">3×3</button><button id="qs4">4×4</button></div>'
 +'<div style="display:flex;gap:3px;align-items:center">مجسم جديد <button id="qns">كورة</button><button id="qnc">أسطوانة</button></div>'
 +'<div style="display:flex;gap:3px;align-items:center"><button id="qlc">✂ قطع حلقي (على الحافة المختارة)</button></div>'
 +'<button id="qdun">↩ تراجع</button>';
pd.style.maxHeight='calc(100vh - 200px)';pd.style.overflowY='auto';pd.style.touchAction='pan-y';
document.body.appendChild(pd);
let qmode=false;
(function(){
 const rowOf=id=>{let e=$(id);while(e&&e.parentNode!==pd)e=e.parentNode;return e};
 const T={f:['qdg','qdem','qdin','qam','qs2'],t:['qmf','qgt'],s:['qns','qlc']};
 const bar=document.createElement('div');bar.style.cssText='display:flex;gap:3px';
 const names={f:'فيس',t:'اختيار وتحويل',s:'أشكال وقطع'};let cur='f';
 const show=()=>{for(const k in T)T[k].forEach(id=>{const r=rowOf(id);if(r)r.style.display=(k===cur)?'flex':'none'});[...bar.children].forEach(b=>b.classList.toggle('on',b.dataset.k===cur))};
 for(const k in names){const b=document.createElement('button');b.textContent=names[k];b.dataset.k=k;b.onclick=()=>{cur=k;show()};bar.appendChild(b)}
 [...pd.children].forEach(r=>{r.style.flexWrap='wrap'});pd.style.minWidth='225px';pd.style.overflowX='hidden';
 pd.insertBefore(bar,pd.children[1]);show();window.qedTab=k=>{cur=k;show()};
})();
function qUI(){const on=!!(sel&&sel.userData.qed);pd.style.display=on?'flex':'none';if(on)qUIv()}
function qUIv(){if(!sel||!sel.userData.qed)return;const qe=sel.userData.qed;$('qdn').textContent=(vmode==='f'?qe.sel.size:new Set(qe.vsel.map(x=>x.join())).size)+' مختار';
 const lastF=qe.lastF;
 const g=lastF==null?1:(([...qe.ops].reverse().find(o=>o.t==='grid'&&o.f===lastF)||{n:1}).n);
 $('qdg').textContent=g}
const _selQ=select;select=function(o){const pv=sel;_selQ(o);qUI();if(vmode!=='f'){if(pv&&pv!==sel&&pv.userData.qed)rebuild(pv);if(sel&&sel.userData.qed)rebuild(sel)}const md=$('mdit');if(md&&sel&&sel.userData.qed)md.style.display='none'};
// save/load integration
const _gd=window.geoDump;window.geoDump=o=>o.userData.qed?null:_gd(o);
// غرفة محفوظة فيها مكعب شبكة: السجل بيتخطى من غير ما يرمي استثناء ومن غير ما يسيب مكان فاضي، لأن الشكل
// ده بقى مش موجود في الواجهة. الكورة والأسطوانة ليهم عملية shape جوه ops، والمكعب هو اللي مفيهوش.
const _sl=window.shapeLoad;window.shapeLoad=function(i){
 if(i.shp==='مكعب شبكة'){
  const ops=i.q;
  const isBox=!Array.isArray(ops)||!ops.some(o=>o&&o.t==='shape');
  if(isBox){window.__kkSkippedShape=(window.__kkSkippedShape||0)+1;
   try{console.warn('[kube] اتخطى مكعب شبكة محفوظ: الشكل ده اتشال من التطبيق')}catch(e){}
   return null}
  addQBox(i.x,i.z,i.r,i.s,i.c,ops);return null}
 return _sl(i)};
$('qdx').onclick=()=>{pd.style.display='none';qmode=false;$('qdpk').classList.remove('on')};
const ob=document.createElement('button');ob.id='qdopen';ob.textContent='🔷 محرر الفيسات';ob.style.display='none';
const dl=$('del');dl.parentNode.insertBefore(ob,dl);
const actQO=()=>{if(sel&&sel.userData.qed){pd.style.display='flex';qUIv()}};
ob.onclick=actQO;if(window.kkAct)window.kkAct['#qdopen']=actQO;
const _selQ2=select;select=function(o){_selQ2(o);ob.style.display=(sel&&sel.userData.qed)?'':'none'};
$('qdpk').onclick=()=>{qmode=!qmode;$('qdpk').classList.toggle('on',qmode)};
$('qdep').onclick=()=>sel&&sel.userData.qed&&qExtrude(sel,.1);
$('qdem').onclick=()=>sel&&sel.userData.qed&&qExtrude(sel,-.1);
$('qddl').onclick=()=>sel&&sel.userData.qed&&qDel(sel);
$('qdun').onclick=()=>sel&&sel.userData.qed&&qUndo(sel);
const amt=()=>+$('qam').value;
$('qdin').onclick=()=>{const G=sel;if(!G||!G.userData.qed)return;const qe=G.userData.qed;for(const uid of [...qe.sel])qe.ops.push({t:'inset',uid,f:amt()});rebuild(G);qUIv()};
$('qdbv').onclick=()=>{const G=sel;if(!G||!G.userData.qed)return;const qe=G.userData.qed;for(const uid of [...qe.sel])qe.ops.push({t:'bevel',uid,f:amt()+.03,mv:amt()*.35});rebuild(G);qUIv()};
[['qmf','f'],['qme','e'],['qmv','v']].forEach(([id,m])=>{$(id).onclick=()=>{vmode=m;if(sel&&sel.userData.qed){sel.userData.qed.vsel=[];sel.userData.qed.sel.clear();rebuild(sel);qUIv()}['qmf','qme','qmv'].forEach(x=>$(x).classList.toggle('on',x===id));if(m!=='f'&&!qmode){qmode=true;$('qdpk').classList.add('on')}}});
[['qgt','t'],['qgr','r'],['qgs','s']].forEach(([id,m])=>{$(id).onclick=()=>{gmode=m;['qgt','qgr','qgs'].forEach(x=>$(x).classList.toggle('on',x===id))}});
function qSub(n){const G=sel;if(!G||!G.userData.qed)return;const qe=G.userData.qed;if(!qe.sel.size)return;
 const base=quadsFromOps(qe.ops).uidn;
 for(const uid of [...qe.sel])qe.ops.push({t:'sub',uid,n});
 const Q=quadsFromOps(qe.ops);qe.sel.clear();Q.forEach(q=>{if(q.alive&&q.uid>=base)qe.sel.add(q.uid)});rebuild(G);qUIv()}
$('qlc').onclick=()=>{const G=sel;if(!G||!G.userData.qed)return;const qe=G.userData.qed;
 if(vmode!=='e'||new Set(qe.vsel.map(x=>x.join())).size!==2){alert('اختار حافة واحدة في نمط "حافة" الأول');return}
 qe.ops.push({t:'lc',pts:qe.vsel.map(x=>[x[0],x[1]])});qe.vsel=[];rebuild(G);qUIv()};
// المكعب اتشال من الواجهة (قرار المالك: ملوش لازمة). addQBox فاضل لأنه هو اللي بيبني الكورة والأسطوانة
// كمان، اللي هما نفس نوع المجسم وبيتعاملوا مع نفس المحرر.
$('qns').onclick=()=>addQShape('sph');$('qnc').onclick=()=>addQShape('cyl');
$('qs2').onclick=()=>qSub(2);$('qs3').onclick=()=>qSub(3);$('qs4').onclick=()=>qSub(4);
$('qdgp').onclick=()=>sel&&sel.userData.qed&&qGrid(sel,sel.userData.qed.lastF==null?4:sel.userData.qed.lastF,1);
$('qdgm').onclick=()=>sel&&sel.userData.qed&&qGrid(sel,sel.userData.qed.lastF==null?4:sel.userData.qed.lastF,-1);
// ===== أسهم الحركة (X أحمر / Y أخضر / Z أزرق) =====
const scn=furn.parent,gz=new THREE.Group();gz.visible=false;
const AX=[[1,0,0,0xe74c3c],[0,1,0,0x2ecc71],[0,0,1,0x3d7bff]];
AX.forEach((a,i)=>{
 const col=a[3],mat=new THREE.MeshBasicMaterial({color:col,depthTest:false,transparent:true,opacity:.95});
 const g=new THREE.Group();
 const sh=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.7,8),mat);sh.position.y=.35;
 const cn=new THREE.Mesh(new THREE.ConeGeometry(.1,.3,12),mat);cn.position.y=.85;
 const hit=new THREE.Mesh(new THREE.CylinderGeometry(.17,.17,1.1,6),new THREE.MeshBasicMaterial({visible:false}));hit.position.y=.55;
 g.add(sh,cn,hit);g.userData.axis=i;
 if(i===0)g.rotation.z=-Math.PI/2;else if(i===2)g.rotation.x=Math.PI/2;
 g.traverse(o=>{o.renderOrder=999});gz.add(g);
});
scn.add(gz);window.qedGz=gz;
function qCen(G){
 const qe=G.userData.qed,Q=quadsFromOps(qe.ops),c=new THREE.Vector3();let n=0;
 if(vmode!=='f'){if(!qe.vsel.length)return null;const seen=new Set();for(const [uid,k] of qe.vsel){const q=Q.find(x=>x.uid===uid);if(!q)continue;const key=vkey(q.v[k]);if(seen.has(key))continue;seen.add(key);c.add(q.v[k]);n++}}
 else{if(!qe.sel.size)return null;for(const q of Q)if(qe.sel.has(q.uid)){q.v.forEach(p=>{c.add(p);n++})}}
 if(!n)return null;c.multiplyScalar(1/n);return G.userData.qmesh.localToWorld(c);
}
let gzt=0;
function gzUpd(){
 requestAnimationFrame(gzUpd);
 const now=performance.now();if(now-gzt<40)return;gzt=now;
 if(!sel||!sel.userData.qed||!(vmode==='f'?sel.userData.qed.sel.size:sel.userData.qed.vsel.length)){gz.visible=false;return}
 if(gzDrag){gz.visible=true;return}
 const c=qCen(sel);if(!c){gz.visible=false;return}
 gz.position.copy(c);gz.scale.setScalar(Math.max(.2,cam.position.distanceTo(c)*.16));gz.visible=true;
}
let gzDrag=null,gmode='t';window.qedGMode=m=>{gmode=m};
function scr(v){const r=$('c').getBoundingClientRect(),p=v.clone().project(cam);return [r.left+(p.x+1)/2*r.width,r.top+(1-p.y)/2*r.height]}
addEventListener('pointerdown',e=>{
 if(!gz.visible||!sel||!sel.userData.qed||e.target!==$('c'))return;
 const r=$('c').getBoundingClientRect(),rc=new THREE.Raycaster();
 rc.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1),cam);
 gz.updateMatrixWorld(true);
 const h=rc.intersectObjects(gz.children,true)[0];if(!h)return;
 let o=h.object;while(o&&o.userData.axis==null)o=o.parent;if(!o)return;
 const i=o.userData.axis,A=new THREE.Vector3(AX[i][0],AX[i][1],AX[i][2]);
 const m=sel.userData.qmesh;m.updateMatrixWorld(true);
 const inv=m.matrixWorld.clone().invert(),dirL=A.clone().transformDirection(inv),sc=m.matrixWorld.getMaxScaleOnAxis()||1;
 const p0=gz.position.clone(),s0=scr(p0),s1=scr(p0.clone().add(A.clone().multiplyScalar(gz.scale.x)));
 const sv=[s1[0]-s0[0],s1[1]-s0[1]],len2=sv[0]*sv[0]+sv[1]*sv[1]||1;
 const qe=sel.userData.qed;let ops;
 if(vmode!=='f'){const op={t:'vtr',pts:qe.vsel.map(x=>[x[0],x[1]]),v:[0,0,0],sn:window.qSn||0,pr:window.qPr||0};qe.ops.push(op);ops=[op]}
 else if(gmode==='t')ops=[...qe.sel].map(uid=>{const op={t:'tr',uid,v:[0,0,0],sn:window.qSn||0,pr:window.qPr||0};qe.ops.push(op);return op});
 else{const cl=m.worldToLocal(qCen(sel).clone());const op={t:'xf',k:gmode,uids:[...qe.sel],c:[cl.x,cl.y,cl.z],a:[dirL.x,dirL.y,dirL.z],v:0};qe.ops.push(op);ops=[op]}
 gzDrag={id:e.pointerId,x0:e.clientX,y0:e.clientY,sv,len2,dirL,sc,ops,gs:gz.scale.x,G:sel,p0};
 e.stopImmediatePropagation();e.stopPropagation();e.preventDefault();
},true);
addEventListener('pointermove',e=>{
 if(!gzDrag||e.pointerId!==gzDrag.id)return;
 const d=gzDrag,w=((e.clientX-d.x0)*d.sv[0]+(e.clientY-d.y0)*d.sv[1])/d.len2*d.gs/d.sc,px=((e.clientX-d.x0)*d.sv[0]+(e.clientY-d.y0)*d.sv[1])/Math.sqrt(d.len2);
 if(gmode==='t'||vmode!=='f')d.ops.forEach(op=>{op.v=[d.dirL.x*w,d.dirL.y*w,d.dirL.z*w]});
 else d.ops.forEach(op=>{op.v=gmode==='r'?px*.015:px*.006});
 rebuild(d.G);
 const c=qCen(d.G);if(c)gz.position.copy(c);
 e.stopImmediatePropagation();e.preventDefault();
},true);
const gzEnd=e=>{if(gzDrag&&e.pointerId===gzDrag.id){gzDrag=null;e.stopImmediatePropagation()}};
addEventListener('pointerup',gzEnd,true);addEventListener('pointercancel',gzEnd,true);
gzUpd();
addEventListener('pointerdown',e=>{
 if(!qmode||!sel||!sel.userData.qed||e.target!==$('c'))return;
 if(vmode!=='f'){qPickV(sel,e);e.stopPropagation();e.preventDefault();return}
 qPick(sel,e);
 const qe=sel.userData.qed;
 // remember last picked face for the grid control
 const m=sel.userData.qmesh,r=$('c').getBoundingClientRect(),rc=new THREE.Raycaster();
 rc.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1),cam);
 const hit=rc.intersectObject(m,false)[0];
 if(hit&&hit.face&&hit.faceIndex!=null){const qi=Math.floor(hit.faceIndex/2);const Q=quadsFromOps(qe.ops).filter(q=>q.alive);if(Q[qi])qe.lastF=Q[qi].f}
 e.stopPropagation();e.preventDefault()},true);
// add to shapes list
// مفيش بند «مكعب شبكة» في قائمة الإضافة ولا في #add بعد كده: الشكل اتشال، والقائمة دي بقت من غير
// أي حاجة بتعمل addQBox من غير ops.
// this is the last wrapper around #add (inline3 -> md-mdl -> here), so the action registers here
if(window.kkAct)window.kkAct['#add']=$('add').onclick;
window.qedReady=1;window.qedUIv=qUIv
// ===== بانلات عايمة وقابلة للسحب =====
const DP=['faces','fedit','qp','vp','kp','cp','lp','lsel','mdit','qed'],done=new Set();
function mkDrag(el){
 if(done.has(el.id))return;done.add(el.id);
 const h=document.createElement('div');h.textContent='⠿ اسحب من هنا';
 h.style.cssText='position:sticky;top:0;z-index:3;flex:none;align-self:stretch;text-align:center;font-size:11px;color:#9ab;background:#2a3550;border-radius:6px;padding:7px 10px;margin-bottom:2px;touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none';
 el.insertBefore(h,el.firstChild);
 let st=null;
 h.addEventListener('pointerdown',e=>{
  const r=el.getBoundingClientRect();
  el.style.left=r.left+'px';el.style.top=r.top+'px';el.style.right='auto';el.style.bottom='auto';
  st={id:e.pointerId,dx:e.clientX-r.left,dy:e.clientY-r.top};
  try{h.setPointerCapture(e.pointerId)}catch(_){}e.stopPropagation();e.preventDefault()});
 h.addEventListener('pointermove',e=>{
  if(!st||e.pointerId!==st.id)return;
  const w=el.offsetWidth,hh=el.offsetHeight;
  el.style.left=Math.min(Math.max(0,e.clientX-st.dx),innerWidth-Math.min(w,60))+'px';
  el.style.top=Math.min(Math.max(0,e.clientY-st.dy),innerHeight-40)+'px';
  e.stopPropagation();e.preventDefault()});
 const end=e=>{if(st&&e.pointerId===st.id)st=null};
 h.addEventListener('pointerup',end);h.addEventListener('pointercancel',end);
}
function scanDrag(){DP.forEach(id=>{const el=document.getElementById(id);if(el)mkDrag(el)})}
scanDrag();setInterval(scanDrag,800);
})();
;(function(){const s=document.createElement("script");s.src="models-data/md-layers.js";document.body.appendChild(s)})();
