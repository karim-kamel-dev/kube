// تأثيرات: 💥 كسر (شظايا جاهزة + فيزيا خفيفة) و 🧣 قماش (محاكاة قماش بسيطة). محلي، مش بيتحفظ في ملف الغرفة
(function(){
const FX={shards:[],broken:null,cloth:null};window.fxState=FX;
let sd=777;const rnd=()=>(sd=(sd*1664525+1013904223)>>>0)/4294967296;
const root=new THREE.Group();S.add(root);window.fxRoot=root;
// ---------- كسر ----------
function shatter(G,K){
 G.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(G),sz=bb.getSize(new THREE.Vector3()),c=bb.getCenter(new THREE.Vector3());
 const seeds=[];for(let i=0;i<K;i++)seeds.push(new THREE.Vector3(bb.min.x+rnd()*sz.x,bb.min.y+rnd()*sz.y,bb.min.z+rnd()*sz.z));
 const out=[];
 G.traverse(m=>{if(!m.isMesh||!m.geometry)return;
  let g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();g.applyMatrix4(m.matrixWorld);
  const P=g.attributes.position,Nn=g.attributes.normal,U=g.attributes.uv,tri=P.count/3;
  const grp=new Map();const v=new THREE.Vector3();
  for(let t=0;t<tri;t++){v.set(0,0,0);for(let k=0;k<3;k++)v.x+=P.getX(t*3+k)/3,v.y+=P.getY(t*3+k)/3,v.z+=P.getZ(t*3+k)/3;
   let bi=0,bd=1e9;for(let s=0;s<K;s++){const d=v.distanceToSquared(seeds[s]);if(d<bd){bd=d;bi=s}}
   (grp.get(bi)||grp.set(bi,[]).get(bi)).push(t)}
  grp.forEach((ts,si)=>{
   const n=ts.length*3,pa=new Float32Array(n*3),na=Nn?new Float32Array(n*3):null,ua=U?new Float32Array(n*2):null;let cx=0,cy=0,cz=0;
   ts.forEach((t,j)=>{for(let k=0;k<3;k++){const s=t*3+k,d=j*3+k;pa[d*3]=P.getX(s);pa[d*3+1]=P.getY(s);pa[d*3+2]=P.getZ(s);cx+=pa[d*3];cy+=pa[d*3+1];cz+=pa[d*3+2];
    if(na){na[d*3]=Nn.getX(s);na[d*3+1]=Nn.getY(s);na[d*3+2]=Nn.getZ(s)}if(ua){ua[d*2]=U.getX(s);ua[d*2+1]=U.getY(s)}}});
   cx/=n;cy/=n;cz/=n;for(let i=0;i<n;i++){pa[i*3]-=cx;pa[i*3+1]-=cy;pa[i*3+2]-=cz}
   const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(pa,3));if(na)sg.setAttribute('normal',new THREE.BufferAttribute(na,3));else sg.computeVertexNormals();if(ua)sg.setAttribute('uv',new THREE.BufferAttribute(ua,2));
   sg.computeBoundingSphere();
   const mat=Array.isArray(m.material)?m.material[0]:m.material;
   const sm=new THREE.Mesh(sg,mat);sm.position.set(cx,cy,cz);sm.castShadow=true;root.add(sm);
   out.push({m:sm,r:Math.max(.01,sg.boundingSphere.radius*.6),v:new THREE.Vector3(),w:new THREE.Vector3(),rest:0})});
 });
 return {out,c,sz};
}
function breakSel(){
 if(!sel){return 'مفيش حاجة متحددة'}
 restore();
 const G=sel,r=shatter(G,16);const hit=r.c.clone();hit.y=r.c.y+r.sz.y*.2;hit.x+=(rnd()-.5)*r.sz.x*.6;hit.z+=(rnd()-.5)*r.sz.z*.6;
 r.out.forEach(s=>{const d=s.m.position.clone().sub(hit);const L=Math.max(.05,d.length());d.divideScalar(L);
  s.v.copy(d).multiplyScalar(1.1+rnd()*1.4);s.v.y+=1.2+rnd()*1.3;s.w.set((rnd()-.5)*14,(rnd()-.5)*14,(rnd()-.5)*14)});
 FX.boxes=items.filter(o=>o!==G&&o.visible).map(o=>new THREE.Box3().setFromObject(o)).filter(b=>b.max.y>.1);
 G.visible=false;FX.broken=G;FX.shards=r.out;FX.t=0;bBtn();return 'ok '+r.out.length}
function restore(){FX.shards.forEach(s=>{root.remove(s.m);s.m.geometry.dispose()});FX.shards=[];if(FX.broken){FX.broken.visible=true;FX.broken=null}bBtn()}
function stepShards(dt){
 FX.shards.forEach(s=>{if(s.rest>1)return;const p=s.m.position;const py=p.y;
  s.v.y-=9.8*dt;p.addScaledVector(s.v,dt);let fl=0;for(const b of (FX.boxes||[]))if(p.x>b.min.x&&p.x<b.max.x&&p.z>b.min.z&&p.z<b.max.z&&py-s.r>=b.max.y-.06)fl=Math.max(fl,b.max.y);s.m.rotation.x+=s.w.x*dt;s.m.rotation.y+=s.w.y*dt;s.m.rotation.z+=s.w.z*dt;
  if(p.y<fl+s.r){p.y=fl+s.r;if(Math.abs(s.v.y)>.6){s.v.y*=-.32}else s.v.y=0;s.v.x*=.7;s.v.z*=.7;s.w.multiplyScalar(.6);
   if(s.v.length()<.15){s.rest+=dt*3;s.w.multiplyScalar(.2)}}
  if(!(window.openEnv&&window.openEnv())){const W=(window.RW?RW():0)/2-.03,L=(window.RL?RL():0)/2-.03;if(Math.abs(p.x)>W){p.x=Math.sign(p.x)*W;s.v.x*=-.3}if(Math.abs(p.z)>L){p.z=Math.sign(p.z)*L;s.v.z*=-.3}}})}
// ---------- قماش ----------
function heightMap(G){G.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(G),c=.05;
 const nx=Math.ceil((bb.max.x-bb.min.x)/c)+1,nz=Math.ceil((bb.max.z-bb.min.z)/c)+1;const ms=[];G.traverse(m=>{if(m.isMesh)ms.push(m)});
 const rc=new THREE.Raycaster(),dn=new THREE.Vector3(0,-1,0),o=new THREE.Vector3(),H=new Float32Array(nx*nz);
 for(let k=0;k<nz;k++)for(let i=0;i<nx;i++){o.set(bb.min.x+i*c,bb.max.y+.5,bb.min.z+k*c);rc.set(o,dn);const h=rc.intersectObjects(ms,false)[0];H[k*nx+i]=h?h.point.y:0}
 return {bb,c,nx,nz,H,at(x,z){const u=(x-bb.min.x)/c,v=(z-bb.min.z)/c;if(u<0||v<0||u>nx-1||v>nz-1)return 0;const i=Math.floor(u),k=Math.floor(v),i2=Math.min(nx-1,i+1),k2=Math.min(nz-1,k+1),fu=u-i,fv=v-k;
  const a=H[k*nx+i]*(1-fu)+H[k*nx+i2]*fu,b=H[k2*nx+i]*(1-fu)+H[k2*nx+i2]*fu;return a*(1-fv)+b*fv}}}
function makeCloth(target){
 killCloth();FX.hm=null;
 let NX=22,NY=18,w=1.3,h=1.0,top=Math.min(2.0,(window.RH?RH():0)-.3),cx,cz,drape=!!target;
 const tg=(typeof tgt!=='undefined')?tgt:new THREE.Vector3();cx=tg.x;cz=tg.z;
 if(drape){const t0=performance.now();FX.hm=heightMap(target);FX.hmMs=Math.round(performance.now()-t0);const bb=FX.hm.bb;cx=(bb.min.x+bb.max.x)/2;cz=(bb.min.z+bb.max.z)/2;
  const sp=Math.max(bb.max.x-bb.min.x,bb.max.z-bb.min.z);w=h=Math.max(1.1,sp*1.9);NX=NY=26;top=bb.max.y+.35}
 const pts=[];for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const x=cx+(i/(NX-1)-.5)*w,y=drape?top:top-(j/(NY-1))*h,z=drape?cz+(j/(NY-1)-.5)*h:cz;pts.push({p:new THREE.Vector3(x,y,z),o:new THREE.Vector3(x,y,z),pin:!drape&&j===0&&(i%3===0||i===NX-1)})}
 const g=new THREE.PlaneGeometry(w,h,NX-1,NY-1);
 const mat=new THREE.MeshStandardMaterial({color:0x8e2f3a,roughness:.9,side:THREE.DoubleSide});
 const m=new THREE.Mesh(g,mat);m.frustumCulled=false;m.castShadow=true;root.add(m);
 const cons=[];const id=(i,j)=>j*NX+i,rx=w/(NX-1),ry=h/(NY-1);
 for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){if(i<NX-1)cons.push([id(i,j),id(i+1,j),rx]);if(j<NY-1)cons.push([id(i,j),id(i,j+1),ry]);
  if(i<NX-1&&j<NY-1){cons.push([id(i,j),id(i+1,j+1),Math.hypot(rx,ry)]);cons.push([id(i+1,j),id(i,j+1),Math.hypot(rx,ry)])}
  if(i<NX-2)cons.push([id(i,j),id(i+2,j),rx*2]);if(j<NY-2)cons.push([id(i,j),id(i,j+2),ry*2])}
 FX.cloth={pts,cons,m,NX,NY,t:0,wind:drape?0:1,drape};cBtn()}
function killCloth(){if(FX.cloth){root.remove(FX.cloth.m);FX.cloth.m.geometry.dispose();FX.cloth=null}cBtn()}
function stepCloth(dt){const C=FX.cloth;if(!C)return;C.t+=dt;const {pts,cons}=C;
 const wv=C.wind&&!C.drape?(.8+Math.sin(C.t*1.3)*.6)*(1+.5*Math.sin(C.t*3.1)):0;
 for(const q of pts){if(q.pin)continue;const dm=C.drape?.97:.985,vx=(q.p.x-q.o.x)*dm,vy=(q.p.y-q.o.y)*dm,vz=(q.p.z-q.o.z)*dm;q.o.copy(q.p);
  const n=Math.sin(q.p.x*3+C.t*2.2)*.5+Math.sin(q.p.y*4+C.t*1.7)*.5;
  q.p.x+=vx+wv*.4*dt*dt*5;q.p.y+=vy-9.8*dt*dt*.6;q.p.z+=vz+wv*(1+n)*dt*dt*7}
 for(let it=0;it<6;it++){for(const [a,b,r] of cons){const A=pts[a],B=pts[b];const dx=B.p.x-A.p.x,dy=B.p.y-A.p.y,dz=B.p.z-A.p.z;const d=Math.hypot(dx,dy,dz)||1e-6;const k=(d-r)/d;
   const wa=A.pin?0:.5,wb=B.pin?0:.5,sw=wa+wb;if(!sw)continue;const fa=wa/sw*k,fb=wb/sw*k;
   A.p.x+=dx*fa;A.p.y+=dy*fa;A.p.z+=dz*fa;B.p.x-=dx*fb;B.p.y-=dy*fb;B.p.z-=dz*fb}
  for(const q of pts){let f=.02;if(FX.hm){const hh=FX.hm.at(q.p.x,q.p.z);if(hh>0)f=hh+.012}if(q.p.y<f){q.p.y=f;if(f>.03){q.o.x+=(q.p.x-q.o.x)*.6;q.o.z+=(q.p.z-q.o.z)*.6}}}}
 const P=C.m.geometry.attributes.position;for(let k=0;k<pts.length;k++)P.setXYZ(k,pts[k].p.x,pts[k].p.y,pts[k].p.z);P.needsUpdate=true;C.m.geometry.computeVertexNormals()}
// ---------- UI + حلقة ----------
let last=performance.now();
function frame(t){let dt=Math.min(.1,(t-last)/1000);last=t;const n=Math.max(1,Math.ceil(dt/.02));dt/=n;try{for(let k=0;k<n;k++){stepShards(dt);stepCloth(dt)}}catch(e){}requestAnimationFrame(frame)}requestAnimationFrame(frame);
const host=document.getElementById('del')||document.body.lastChild;
const b1=document.createElement('button'),b2=document.createElement('button'),b3=document.createElement('button');b3.textContent='🎯 غطّي المحدد بالقماش';
function bBtn(){b1.textContent=FX.broken?'🔨 رجّع':'💥 كسر';b1.style.background=FX.broken?'#7a3b2b':''}
function cBtn(){b2.textContent=FX.cloth?(FX.cloth.wind?'🧣 قماش: هوا شغال':'🧣 قماش: ساكن'):'🧣 قماش';b2.style.background=FX.cloth?'#2b4a6a':''}
b1.onclick=()=>{if(FX.broken)restore();else{const r=breakSel();if(r[0]!=='o')alert('اختار حاجة الأول (مثلاً إزازة أو فازة) وبعدين دوس كسر')}};
b2.onclick=()=>{if(!FX.cloth)makeCloth();else if(FX.cloth.wind&&!FX.cloth.drape){FX.cloth.wind=0;cBtn()}else killCloth()};
bBtn();cBtn();host.parentNode.insertBefore(b1,host);host.parentNode.insertBefore(b2,host);host.parentNode.insertBefore(b3,host);b3.onclick=()=>{if(!sel){alert('اختار الأوبجكت اللي عايز القماش يتحط عليه الأول');return}makeCloth(sel)};
window.fxKill=killCloth;window.fxBreak=breakSel;window.fxRestore=restore;window.fxCloth=makeCloth;window.fxDrape=()=>makeCloth(sel);window.fxCloth_=()=>FX;
})();
;(function(){const s=document.createElement("script");s.src="models-data/md-cam.js";document.body.appendChild(s)})();
