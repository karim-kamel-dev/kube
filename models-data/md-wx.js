// 🌦 طقس: مطر + تلج (جسيمات على كارت الشاشة) + هوا بيطيّر ورق/ورق شجر/أكياس/شعر. محلي، بيتحفظ مع الغرفة.
(function(){
if(window.wxApi)return;
const $=id=>document.getElementById(id);
const WX={rain:{on:0,k:.5},snow:{on:0,k:.5},wind:{k:0,dir:90},props:{paper:0,leaf:0,bag:0,hair:0},cnt:.5,mask:'off'};
const API=window.wxApi={WX,auto:true,paused:false,perf:{cpu:0,fps:0,min:0,worst:0,worstMs:0,scale:1},reduced:0};
const V3=THREE.Vector3;
let sd=4242;const rnd=()=>(sd=(sd*1664525+1013904223)>>>0)/4294967296;
const root=new THREE.Group();root.name='weather';S.add(root);
// ---------- حالة الهوا ----------
let T=0,gust=1,wvx=0,wvz=0,offX=0,offZ=0;
function windDirVec(){const a=WX.wind.dir*Math.PI/180;return[Math.sin(a),-Math.cos(a)]}
function envOpen(){const E=window.envState_||window.envState;return !!(E&&E.open)}
function room(){if(window.roomApi){const r=window.roomApi.get();return{W:r.w,L:r.l,H:r.h}}const W=+($('W')||{}).value||4,L=+($('L')||{}).value||5,H=+($('H')||{}).value||2.8;return{W,L,H}}
function maskOn(){return WX.mask==='on'}
function bright(){const L=window.LS||{};const h=L.hemi!=null?L.hemi:.6,s=L.sun!=null?L.sun:.8;return Math.max(.28,Math.min(1.15,.2+.7*h+.25*s))}
// ---------- جسيمات GPU ----------
const COM=`uniform float uFD,uOp,uBr;uniform vec2 uOff;uniform vec3 uCam,uBox;uniform vec4 uRoom;`;
const WRAP=`vec3 pw(vec3 s,float r,float fall){vec3 p=s*uBox;p.xz+=uOff;p.y-=uFD*fall;vec2 o=uCam.xz-.5*uBox.xz;p.xz=mod(p.xz-o,uBox.xz)+o;p.y=mod(p.y,uBox.y);return p;}
float inRoom(vec3 p){return (uRoom.w>.5&&abs(p.x)<uRoom.x&&abs(p.z)<uRoom.y&&p.y<uRoom.z)?0.:1.;}
float camFade(vec3 p){return smoothstep(.4,2.2,distance(p,cameraPosition));}`;
const rainMat=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uFD:{value:0},uOp:{value:.5},uBr:{value:1},uOff:{value:new THREE.Vector2()},uCam:{value:new V3()},uBox:{value:new V3(20,12,20)},uRoom:{value:new THREE.Vector4()},uSlant:{value:new THREE.Vector3(0,-1,0)},uLen:{value:.6},uFall:{value:9},uW:{value:.014},uPx:{value:800}},
 vertexShader:COM+`uniform vec3 uSlant;uniform float uLen,uFall,uW,uPx;attribute vec2 aC;varying float vA;varying vec2 vC;`+WRAP+`
void main(){float r=fract(position.x*91.7+position.z*37.3);vec3 p=pw(position,r,uFall*(.85+.3*r));vec3 qp=p-uSlant*uLen*(.7+.6*r);
 vec4 ph=viewMatrix*vec4(p,1.),qh=viewMatrix*vec4(qp,1.);vec4 b=mix(ph,qh,aC.y);
 vec2 d=ph.xy-qh.xy;float L=length(d);vec2 dir=L>1e-5?d/L:vec2(0.,1.);vec2 pp=vec2(-dir.y,dir.x);
 float z=max(.1,-b.z);float w=max(uW*(1.-.55*aC.y),1.7*z/uPx);b.xy+=pp*aC.x*w*.5;
 vC=aC;vA=uOp*inRoom(p)*camFade(p);gl_Position=projectionMatrix*b;}`,
 fragmentShader:`uniform float uBr;varying float vA;varying vec2 vC;void main(){float ac=1.-vC.x*vC.x;float al=mix(1.,.12,vC.y);gl_FragColor=vec4(vec3(.74,.84,.97)*uBr,vA*ac*ac*al*1.15);}`});
const snowMat=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uFD:{value:0},uOp:{value:.9},uBr:{value:1},uOff:{value:new THREE.Vector2()},uCam:{value:new V3()},uBox:{value:new V3(20,10,20)},uRoom:{value:new THREE.Vector4()},uSize:{value:.03},uPx:{value:700},uT:{value:0},uFall:{value:1}},
 vertexShader:COM+`uniform float uSize,uPx,uT,uFall;varying float vA;`+WRAP+`
void main(){float r=fract(position.x*91.7+position.z*37.3);vec3 p=pw(position,r,uFall*(.7+.6*r));
 p.x+=sin(uT*.8+r*40.)*.35;p.z+=cos(uT*.65+r*25.)*.3;
 vec4 mv=viewMatrix*vec4(p,1.);gl_PointSize=clamp(uSize*(.7+.6*r)*uPx/max(.1,-mv.z),1.5,26.);
 vA=uOp*inRoom(p)*camFade(p);gl_Position=projectionMatrix*mv;}`,
 fragmentShader:`uniform float uBr;varying float vA;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.12,d);gl_FragColor=vec4(vec3(.95,.97,1.)*uBr,a*vA);}`});
const splMat=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uFD:{value:0},uOp:{value:.5},uBr:{value:1},uOff:{value:new THREE.Vector2()},uCam:{value:new V3()},uBox:{value:new V3(16,1,16)},uRoom:{value:new THREE.Vector4()},uT:{value:0},uPx:{value:700}},
 vertexShader:COM+`uniform float uT,uPx;varying float vA;attribute float aP;`+WRAP+`
void main(){float c=uT*3.2+aP*7.;float ph=fract(c);float id=floor(c);vec3 s=vec3(fract(position.x+id*.618),0.,fract(position.z+id*.382));
 vec3 p=s*uBox;vec2 o=uCam.xz-.5*uBox.xz;p.xz=mod(p.xz-o,uBox.xz)+o;p.y=.015;
 vec4 mv=viewMatrix*vec4(p,1.);gl_PointSize=clamp((.03+.11*ph)*uPx/max(.1,-mv.z),1.,20.);
 vA=uOp*(1.-ph)*(1.-ph)*inRoom(p)*camFade(p);gl_Position=projectionMatrix*mv;}`,
 fragmentShader:`uniform float uBr;varying float vA;void main(){float d=length(gl_PointCoord-.5);float ring=smoothstep(.5,.4,d)*smoothstep(.2,.38,d);gl_FragColor=vec4(vec3(.8,.88,1.)*uBr,ring*vA);}`});
function seeds(n,w){const a=new Float32Array(n*3);for(let i=0;i<n*3;i++)a[i]=rnd();return a}
function mkRain(n){const g=new THREE.BufferGeometry(),sd3=seeds(n),p=new Float32Array(n*12),c=new Float32Array(n*8),ix=new Uint32Array(n*6);
 const C=[[-1,0],[1,0],[-1,1],[1,1]];
 for(let i=0;i<n;i++){for(let v=0;v<4;v++){p.set([sd3[i*3],sd3[i*3+1],sd3[i*3+2]],(i*4+v)*3);c.set(C[v],(i*4+v)*2)}const o=i*4;ix.set([o,o+1,o+2,o+2,o+1,o+3],i*6)}
 g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('aC',new THREE.BufferAttribute(c,2));g.setIndex(new THREE.BufferAttribute(ix,1));
 const o=new THREE.Mesh(g,rainMat());o.frustumCulled=false;o.renderOrder=7;o.raycast=()=>{};o.visible=false;root.add(o);o.userData.n=n;return o}
function mkSnow(n){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(seeds(n),3));
 const o=new THREE.Points(g,snowMat());o.frustumCulled=false;o.renderOrder=7;o.raycast=()=>{};o.visible=false;root.add(o);o.userData.n=n;return o}
function mkSpl(n){const g=new THREE.BufferGeometry(),p=seeds(n),a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=rnd();
 g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('aP',new THREE.BufferAttribute(a,1));
 const o=new THREE.Points(g,splMat());o.frustumCulled=false;o.renderOrder=6;o.raycast=()=>{};o.visible=false;root.add(o);o.userData.n=n;return o}
const rainF=mkRain(3600),rainN=mkRain(1500),snowF=mkSnow(3200),snowN=mkSnow(1400),splF=mkSpl(520);
const LAY=[[rainF,{box:[26,12,26]}],[rainN,{box:[8,7,8]}],[snowF,{box:[28,10,28],sz:.028}],[snowN,{box:[8,6,8],sz:.034}],[splF,{box:[16,1,16]}]];
// ---------- أشياء بتتطاير ----------
const PR={
 paper:{max:60,tv:1.15,drag:2.2,thr:2.6,spin:2.5,rest:.004,fl:.9},
 leaf:{max:90,tv:.95,drag:2.8,thr:1.8,spin:5,rest:.006,fl:1.3},
 bag:{max:5,tv:.7,drag:1.6,thr:2.0,spin:1.5,rest:.1,fl:.4}};
const tmp=new THREE.Object3D(),col=new THREE.Color();
function leafGeo(){const s=new THREE.Shape();s.moveTo(0,.07);s.bezierCurveTo(.05,.03,.05,-.03,0,-.05);s.bezierCurveTo(-.05,-.03,-.05,.03,0,.07);const g=new THREE.ShapeGeometry(s,6);g.rotateX(-Math.PI/2);return g}
function mkInst(geo,mat,max){const m=new THREE.InstancedMesh(geo,mat,max);m.count=0;m.frustumCulled=false;m.castShadow=false;m.raycast=()=>{};m.visible=false;m.renderOrder=3;root.add(m);return m}
const paperM=mkInst(new THREE.PlaneGeometry(.21,.297).rotateX(-Math.PI/2),new THREE.MeshLambertMaterial({color:0xf3f1ea,side:THREE.DoubleSide}),PR.paper.max);
const leafM=mkInst(leafGeo(),new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide}),PR.leaf.max);
const bagMat=new THREE.MeshLambertMaterial({color:0xf2f6fa,transparent:true,opacity:.6,side:THREE.FrontSide,depthWrite:false});
const bagU={uT:{value:0},uAmp:{value:.02}};
bagMat.onBeforeCompile=sh=>{sh.uniforms.uT=bagU.uT;sh.uniforms.uAmp=bagU.uAmp;
 sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uT,uAmp;attribute float aPh;')
 .replace('#include <begin_vertex>','#include <begin_vertex>\nfloat wb=sin(uT*7.+aPh+position.x*14.+position.y*11.)*.5+sin(uT*11.+aPh*2.+position.z*17.)*.5;transformed+=normal*wb*uAmp;')};
const bagG=new THREE.IcosahedronGeometry(.2,1);bagG.setAttribute('aPh',new THREE.InstancedBufferAttribute(new Float32Array(PR.bag.max).map(()=>rnd()*6.28),1));
const bagM=mkInst(bagG,bagMat,PR.bag.max);bagM.renderOrder=8;
const MESH={paper:paperM,leaf:leafM,bag:bagM};
const ENT={paper:[],leaf:[],bag:[]};
const LC=[0x4f8a2e,0x6aa13a,0x8bb33f,0xc9b43a,0xc98a2b,0x9a5b25,0x7a4a22];
let BX=[],bxT=-9;
function refreshBoxes(){BX=[];const R=room();items.forEach(o=>{const u=o.userData||{};if(u.light||u.marker||o.visible===false)return;let b;
 if(u.ch){const p=o.position,sc=Math.abs(o.scale.y)||1;b=new THREE.Box3(new V3(p.x-.25*sc,0,p.z-.25*sc),new V3(p.x+.25*sc,1.75*sc,p.z+.25*sc))}
 else{try{b=new THREE.Box3().setFromObject(o)}catch(e){return}}
 if(!isFinite(b.min.x)||!isFinite(b.max.x))return;const z=b.getSize(new V3());if(z.x<.12||z.z<.12||z.y<.06||z.y>R.H+.5)return;if(z.x>R.W*.8&&z.z>R.L*.8)return;
 const sx=z.x*.06,sz=z.z*.06;b.min.x+=sx;b.max.x-=sx;b.min.z+=sz;b.max.z-=sz;BX.push(b)})}
function ground(x,z,y){let g=0;for(let i=0;i<BX.length;i++){const b=BX[i];if(x>b.min.x&&x<b.max.x&&z>b.min.z&&z<b.max.z&&b.max.y<=y+.2&&b.max.y>g)g=b.max.y}return g}
function pushOut(e,y,rad){for(let i=0;i<BX.length;i++){const b=BX[i];if(y>=b.max.y-.03||y<b.min.y)continue;
 if(e.x>b.min.x-rad&&e.x<b.max.x+rad&&e.z>b.min.z-rad&&e.z<b.max.z+rad){const l=e.x-(b.min.x-rad),r=(b.max.x+rad)-e.x,f=e.z-(b.min.z-rad),k=(b.max.z+rad)-e.z,m=Math.min(l,r,f,k);
  if(m===l){e.x=b.min.x-rad;e.vx=-Math.abs(e.vx)*.3}else if(m===r){e.x=b.max.x+rad;e.vx=Math.abs(e.vx)*.3}else if(m===f){e.z=b.min.z-rad;e.vz=-Math.abs(e.vz)*.3}else{e.z=b.max.z+rad;e.vz=Math.abs(e.vz)*.3}}}}
function spawn(k,i,fly){const R=room(),P=PR[k],e=ENT[k][i]||(ENT[k][i]={});
 e.x=(rnd()-.5)*R.W*.9;e.z=(rnd()-.5)*R.L*.9;e.y=fly?.2+rnd()*Math.min(2,R.H):P.rest+ground(e.x,e.z,9);e.vx=e.vz=0;e.vy=0;e.rest=fly?0:1;
 e.yaw=rnd()*6.28;e.r=rnd();e.ph=rnd()*6.28;e.rx=0;e.rz=0;e.avz=(rnd()-.5)*2;
 if(k==='leaf'){col.setHex(LC[(rnd()*LC.length)|0]);leafM.setColorAt(i,col);if(leafM.instanceColor)leafM.instanceColor.needsUpdate=true}
 if(k==='paper'){const g=.9+rnd()*.1;col.setRGB(g,g,g*.97);paperM.setColorAt(i,col);if(paperM.instanceColor)paperM.instanceColor.needsUpdate=true}
 return e}
function want(k){return Math.max(1,Math.round(PR[k].max*WX.cnt*(k==='bag'?1:1)))}
function ensure(k){const n=want(k),m=MESH[k];while(ENT[k].length<n)spawn(k,ENT[k].length,0);m.count=n}
function stepProp(k,dt){if(T-bxT>.4){bxT=T;refreshBoxes()}const P=PR[k],A=ENT[k],n=m_count(k),R=room(),closed=maskOn();
 const base=Math.hypot(wvx,wvz);const[dx,dz]=windDirVec();
 for(let i=0;i<n;i++){const e=A[i];if(!e)continue;
  const tb=1+.45*Math.sin(T*1.7+e.ph*3)+.2*Math.sin(T*4.1+e.ph);const wx=wvx*tb,wz=wvz*tb,ws=Math.hypot(wx,wz);
  if(e.rest){const th=P.thr*(.75+.5*e.r);
   if(ws>th){if(rnd()<dt*(ws-th)*.9){e.rest=0;e.vy=.7+ws*.12*rnd();e.vx=wx*.3;e.vz=wz*.3;e.rz=0}}
   else if(ws>P.thr*.45){const sp=(ws-P.thr*.45)*.18*(k==='bag'?1.4:1);e.x+=dx*sp*dt;e.z+=dz*sp*dt;e.yaw+=Math.sin(T*2+e.ph)*dt*.4}
   const gh=ground(e.x,e.z,e.y+.2)+P.rest;if(gh<e.y-.03){e.rest=0;e.vy=0}else e.y=gh;pushOut(e,e.y,.06)}
  else{const d=P.drag;e.vx+=(wx-e.vx)*d*dt;e.vz+=(wz-e.vz)*d*dt;
   const up=ws*P.fl*.55*(Math.sin(T*2.3+e.ph*5)+.25);e.vy+=((-P.tv-e.vy)*2.4+up)*dt;
   e.x+=e.vx*dt;e.y+=e.vy*dt;e.z+=e.vz*dt;e.yaw+=(P.spin*Math.min(1,ws/4+.2))*(e.avz)*dt;e.rz+=e.avz*P.spin*dt*.5*Math.min(1,ws/3)}
  if(!e.rest)pushOut(e,e.y,.06);
  const gf=ground(e.x,e.z,e.y)+P.rest;
  if(e.y<=gf){e.y=gf;if(!e.rest){if(e.vy<-.3&&ws>P.thr*.9){e.vy=-e.vy*.25}else{e.rest=ws<P.thr*.9?1:0;e.vy=Math.max(0,e.vy)}}}
  if(!envOpen()){const hw=R.W/2-.1,hl=R.L/2-.1;
   if(e.x>hw){e.x=hw;e.vx*=-.3}else if(e.x<-hw){e.x=-hw;e.vx*=-.3}if(e.z>hl){e.z=hl;e.vz*=-.3}else if(e.z<-hl){e.z=-hl;e.vz*=-.3}
   if(e.y>R.H-.05){e.y=R.H-.05;e.vy=-Math.abs(e.vy)*.3}}
  else if(Math.hypot(e.x,e.z)>16){const a=(rnd()-.5)*Math.PI*.8,px=-dx*13,pz=-dz*13,lat=(rnd()-.5)*14;e.x=px+(-dz)*lat;e.z=pz+dx*lat;e.y=.3+rnd()*2.5;e.vx=wx;e.vz=wz;e.rest=0;e.vy=0}
  place(k,i,e,ws,P)}}
function m_count(k){return Math.min(MESH[k].count,ENT[k].length)}
function place(k,i,e,ws,P){const f=Math.min(1,ws/4);tmp.position.set(e.x,e.y,e.z);
 if(e.rest){tmp.rotation.set(0,e.yaw,0,'YXZ');if(k==='bag'){tmp.scale.set(1.1,.45,.9)}else tmp.scale.set(1,1,1);}
 else{const fl=Math.sin(T*3.1+e.ph*7)*.9*(.4+f),fl2=Math.sin(T*2.3+e.ph*3)*1.1*(.4+f);
  if(k==='bag'){tmp.rotation.set(fl*.3,e.yaw,fl2*.3,'YXZ');const s=1+.12*Math.sin(T*6+e.ph);tmp.scale.set(.9*s,.75/s,.9*s)}
  else{tmp.rotation.set(fl,e.yaw,fl2+e.rz*(k==='leaf'?1:.3),'YXZ');tmp.scale.set(1,1,1)}}
 tmp.updateMatrix();MESH[k].setMatrixAt(i,tmp.matrix)}
// ---------- شعر الشخصيات ----------
const HR=new WeakMap();
// الشعر المستعار: 3 نوابض متسلسلة على طول الباروكة (القاعدة -> النص -> الطرف) والـvertex shader بيحني الباروكة بينهم
function hookWig(h,s){const U={uD:{value:[new V3(),new V3(),new V3()]},uAx:{value:new V3(0,1,0)},uY0:{value:0},uY1:{value:1}};s.U=U;s.meshes=[];
 let y0=1e9,y1=-1e9;const ax=new V3(0,1,0);
 // نحدد محور الطول: المحور المحلي الأقرب لـ"فوق" في العالم
 h.updateWorldMatrix(true,true);const q=new THREE.Quaternion();h.children[0]&&h.children[0].getWorldQuaternion(q);
 const cand=[new V3(1,0,0),new V3(0,1,0),new V3(0,0,1)].map(v=>{const w=v.clone().applyQuaternion(q);return[w.y,v]});cand.sort((x,y)=>Math.abs(y[0])-Math.abs(x[0]));const best=cand[0];ax.copy(best[1]).multiplyScalar(Math.sign(best[0])||1);U.uAx.value.copy(ax);
 h.traverse(m=>{if(!m.isMesh||!m.geometry)return;m.geometry.computeBoundingBox();const g=m.geometry.attributes.position;for(let i=0;i<g.count;i+=3){const d=g.getX(i)*ax.x+g.getY(i)*ax.y+g.getZ(i)*ax.z;if(d<y0)y0=d;if(d>y1)y1=d}
  const mat=m.material;if(!mat||mat.userData.wxb)return;mat.userData.wxb=1;const old=mat.onBeforeCompile;
  mat.onBeforeCompile=sh=>{if(old)old.call(mat,sh);sh.uniforms.uD=U.uD;sh.uniforms.uAx=U.uAx;sh.uniforms.uY0=U.uY0;sh.uniforms.uY1=U.uY1;
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform vec3 uD[3];uniform vec3 uAx;uniform float uY0,uY1;').replace('#include <begin_vertex>','#include <begin_vertex>\nfloat hh=clamp((dot(position,uAx)-uY0)/max(.001,uY1-uY0),0.,1.);transformed+=uD[0]*clamp(hh/.33,0.,1.)+(uD[1]-uD[0])*clamp((hh-.33)/.33,0.,1.)+(uD[2]-uD[1])*clamp((hh-.66)/.34,0.,1.);')};
  mat.customProgramCacheKey=()=> 'wxb';mat.needsUpdate=true;s.meshes.push(m)});
 U.uY0.value=y0;U.uY1.value=y1}
function hairStep(dt,on){
 items.forEach(o=>{const c=o.userData&&o.userData.ch;if(!c||!c.wig||!c.wig.holder)return;const h=c.wig.holder;if(!h.parent)return;
  let s=HR.get(h);if(!s){if(!on)return;s={sp:[[0,0,0,0],[0,0,0,0],[0,0,0,0]]};HR.set(h,s);hookWig(h,s)}
  const str=on?Math.min(1,Math.hypot(wvx,wvz)/10):0;const[dx,dz]=windDirVec();
  const fl=Math.sin(T*9+o.id)*.5+Math.sin(T*5.3+o.id*2)*.5,fl2=Math.sin(T*7.1+o.id*3);
  // لكل نابض: [x,vx,z,vz] بالمتر في العالم. كل واحد هدفه = اللي قبله + دفعة هوا. الأطراف أضعف (بتتأخر وبترفرف أكتر)
  let px=0,pz=0;const reach=[.035,.06,.08],K=[110,70,45],Cd=[11,8,6];
  for(let i=0;i<3;i++){const e=s.sp[i];const tx=px+dx*str*reach[i]+fl*.01*str*(i+1)*.6,tz=pz+dz*str*reach[i]+fl2*.01*str*(i+1)*.6;
   e[1]+=((tx-e[0])*K[i]-e[1]*Cd[i])*dt;e[3]+=((tz-e[2])*K[i]-e[3]*Cd[i])*dt;e[0]+=e[1]*dt;e[2]+=e[3]*dt;px=e[0];pz=e[2]}
  if(!on&&s.sp.every(e=>Math.abs(e[0])<.0005&&Math.abs(e[2])<.0005)){for(let i=0;i<3;i++)s.U.uD.value[i].set(0,0,0);HR.delete(h);return}
  const m=h.children[0]||h;m.updateWorldMatrix(true,false);const q=new THREE.Quaternion();m.getWorldQuaternion(q).invert();const sc=m.matrixWorld.getMaxScaleOnAxis()||1;
  for(let i=0;i<3;i++){const e=s.sp[i];s.U.uD.value[i].set(e[0],0,e[2]).applyQuaternion(q).multiplyScalar(1/sc)}})}
// ---------- التحديث ----------
let last=performance.now(),acc=0,fAcc=0,fN=0,slow=0,fast=0;
function anyOn(){return WX.rain.on||WX.snow.on||WX.wind.k>0||Object.values(WX.props).some(v=>v)||anyHairLive}
let anyHairLive=false;
const HIST=[];let benchS=null;
function frame(){requestAnimationFrame(frame);const n=performance.now();const raw=(n-last)/1000;let dt=Math.min(raw,.1);last=n;
 fAcc+=raw;fN++;if(raw>API.perf.worst)API.perf.worst=raw;
 if(benchS&&n>benchS.t0+400){benchS.d.push(raw*1000)}
 if(fAcc>=1){API.perf.fps=Math.round(fN/fAcc*10)/10;HIST.push(API.perf.fps);if(HIST.length>10)HIST.shift();API.perf.min=Math.min(...HIST);API.perf.worstMs=Math.round(API.perf.worst*1000);API.perf.worst=0;fN=0;fAcc=0;adapt();paintOv()}
 if(!anyOn()||API.paused){root.children.forEach(c=>c.visible=false);hairStep(dt,false);return}
 const t0=performance.now();T+=dt;
 const g=WX.wind.k;gust=1+.35*Math.sin(T*.7)+.2*Math.sin(T*1.9+1)+.1*Math.sin(T*4.3);const sp=g*11*Math.max(.2,gust);
 const[dx,dz]=windDirVec();wvx=dx*sp;wvz=dz*sp;offX+=wvx*.7*dt;offZ+=wvz*.7*dt;
 const R=room(),sc=API.perf.scale;const br=bright();
 const cp=cam.position,px=R.W/2,pz=R.L/2,msk=maskOn()?1:0;
 const rH=($('c')&&$('c').height)||innerHeight,pxk=rH/(2*Math.tan(cam.fov*Math.PI/360));
 const fall=9,slant=new V3(wvx*.7,-fall,wvz*.7).normalize();
 LAY.forEach(([o,c])=>{const u=o.material.uniforms,isR=o===rainF||o===rainN,isS=o===snowF||o===snowN,isP=o===splF;
  const on=isR||isP?WX.rain.on:WX.snow.on;o.visible=!!on;if(!on)return;
  const k=(isR||isP?WX.rain.k:WX.snow.k)*sc;
  u.uBox.value.set(...c.box);u.uCam.value.copy(cp);u.uRoom.value.set(px,pz,R.H,msk);u.uBr.value=br;
  if(isR){u.uFD.value=(u.uFD.value+fall*dt)%5000;u.uOff.value.set(offX*.7%5000,offZ*.7%5000);u.uSlant.value.copy(slant);u.uLen.value=.35+.5*Math.min(1,sp/8);
   const m=Math.round(o.userData.n*Math.pow(k,1.3));o.geometry.setDrawRange(0,m*6);u.uOp.value=.3+.3*k;u.uPx.value=pxk;u.uW.value=o===rainN?.011:.009}
  else if(isS){u.uFD.value=(u.uFD.value+1*dt)%5000;u.uOff.value.set(offX*.55%5000,offZ*.55%5000);u.uT.value=T;u.uSize.value=c.sz;u.uPx.value=pxk;
   const m=Math.round(o.userData.n*Math.pow(k,1.3));o.geometry.setDrawRange(0,m);u.uOp.value=.9}
  else{u.uT.value=T;u.uPx.value=pxk;u.uOp.value=.55;const m=Math.round(o.userData.n*Math.pow(k,1.4));o.geometry.setDrawRange(0,m)}});
 ['paper','leaf','bag'].forEach(k=>{const m=MESH[k],on=WX.props[k];m.visible=!!on;if(!on)return;ensure(k);stepProp(k,dt);m.instanceMatrix.needsUpdate=true});
 if(WX.props.bag){bagU.uT.value=T;bagU.uAmp.value=.012+.03*Math.min(1,sp/8)}
 const hadH=anyHairLive;hairStep(dt,!!WX.props.hair&&WX.wind.k>0||(!!WX.props.hair&&true));anyHairLive=!!WX.props.hair||HRlive();
 const cpu=performance.now()-t0;API.perf.cpu=API.perf.cpu*.9+cpu*.1}
function HRlive(){let l=false;items.forEach(o=>{const c=o.userData&&o.userData.ch;if(c&&c.wig&&HR.has(c.wig.holder))l=true});return l}
// تقليل الكثافة تلقائي لو الفريمات وقعت (يحمي الموبايل)
function adapt(){if(!API.auto)return;if(!(WX.rain.on||WX.snow.on||Object.values(WX.props).some(v=>v)))return;
 if(API.perf.fps<22){slow++;fast=0;if(slow>=2&&API.perf.scale>.3){API.perf.scale=Math.max(.3,API.perf.scale*.75);API.reduced=1;slow=0;paintInfo()}}
 else if(API.perf.fps>50){fast++;slow=0;if(fast>=8&&API.perf.scale<1){API.perf.scale=Math.min(1,API.perf.scale/.75);fast=0;if(API.perf.scale>=1)API.reduced=0;paintInfo()}}else{slow=0}}
requestAnimationFrame(frame);
// ---------- الواجهة ----------
const pd=document.createElement('div');pd.id='wxp';
pd.style.cssText='display:none;position:fixed;top:110px;left:20px;z-index:7;background:#161b24ee;border:1px solid #2a3550;border-radius:10px;padding:8px;flex-direction:column;gap:6px;color:#dde;font-size:13px;width:250px;max-height:70vh;overflow-y:auto';
document.body.appendChild(pd);
function el(t,css,txt,p){const e=document.createElement(t);if(css)e.style.cssText=css;if(txt!=null)e.textContent=txt;(p||pd).appendChild(e);return e}
function tog(lab,on,fn,p){const b=el('button','flex:1;padding:6px',lab+': '+(on?'شغال':'مقفول'),p);b.style.background=on?'#2b6a3a':'';b.onclick=()=>{fn();build()};return b}
function sld(lab,get,set,mn,mx,st,p){const r=el('div','display:flex;align-items:center;gap:6px;justify-content:space-between',null,p);el('span','white-space:nowrap',lab,r);const i=el('input','flex:1;min-width:80px',null,r);i.type='range';i.min=mn;i.max=mx;i.step=st;i.value=get();i.oninput=()=>{set(+i.value);paintInfo()};return i}
let info=null;
const ov=document.createElement('div');ov.style.cssText='position:fixed;top:106px;inset-inline-end:8px;z-index:65;background:#000a;color:#fff;font:bold 13px system-ui;padding:4px 8px;border-radius:8px;display:none;pointer-events:none;direction:ltr';document.body.appendChild(ov);
let ovOn=false;
function fcol(f){return f>=45?'#5be37a':f>=28?'#ffd24a':'#ff6a5a'}
function paintOv(){if(!ovOn)return;const p=API.perf;ov.style.display='block';ov.innerHTML='FPS <span style="color:'+fcol(p.fps)+'">'+Math.round(p.fps)+'</span> <span style="font-weight:normal;opacity:.8">min '+Math.round(p.min)+'</span>'}
function paintInfo(){if(!info)return;const p=API.perf;info.innerHTML='FPS <b style="font-size:20px;color:'+fcol(p.fps)+'">'+Math.round(p.fps)+'</b> · min '+Math.round(p.min)+' · worst frame '+p.worstMs+'ms · CPU '+p.cpu.toFixed(2)+'ms'+(API.reduced?' · ↓'+Math.round(p.scale*100)+'%':'')}
function stat(d){if(d.length<5)return null;const m=d.reduce((a,b)=>a+b,0)/d.length;const sd=d.slice().sort((a,b)=>a-b);return{fps:1000/m,p95:sd[Math.floor(sd.length*.95)],max:sd[sd.length-1]}}
function bench(done){if(benchS)return;const a=API.auto;API.auto=false;API.paused=true;benchS={t0:performance.now(),d:[]};
 setTimeout(()=>{const off=stat(benchS.d);API.paused=false;benchS={t0:performance.now(),d:[]};
  setTimeout(()=>{const on=stat(benchS.d);benchS=null;API.auto=a;done(off,on)},5000)},5000)}
setInterval(()=>{if(pd.style.display==='flex')paintInfo()},700);
function build(){pd.innerHTML='';
 const t=el('div','display:flex;justify-content:space-between;align-items:center');el('b',0,'🌦 طقس',t);const x=el('button',0,'×',t);x.className='px';x.onclick=()=>{pd.style.display='none'};
 [['☔ مطر','rain'],['❄ تلج','snow']].forEach(([l,k])=>{const r=el('div','display:flex;gap:6px;align-items:center');tog(l,WX[k].on,()=>{WX[k].on=WX[k].on?0:1},r);sld('كثافة',()=>WX[k].k,v=>WX[k].k=v,.05,1,.05)});
 el('div','border-top:1px solid #2a3550;margin-top:2px');
 el('b',0,'💨 هوا');
 sld('قوة',()=>WX.wind.k,v=>WX.wind.k=v,0,1,.02);
 sld('اتجاه',()=>WX.wind.dir,v=>WX.wind.dir=v,0,359,1);
 const ar=el('div','display:flex;gap:4px');[['⬅',270],['⬆',0],['➡',90],['⬇',180]].forEach(([s,d])=>{const b=el('button','flex:1;padding:4px',s,ar);b.onclick=()=>{WX.wind.dir=+d;build()}});
 el('div','font-size:11px;color:#9ab','الهوا بيحرّك المطر والتلج وكل اللي تحت:');
 const pr=el('div','display:grid;grid-template-columns:1fr 1fr;gap:4px');
 [['📄 ورق','paper'],['🍂 ورق شجر','leaf'],['🛍 أكياس نايلون','bag'],['💇 شعر الشخصيات','hair']].forEach(([l,k])=>{const b=el('button','padding:6px;font-size:12px',l,pr);b.style.background=WX.props[k]?'#2b6a3a':'';b.onclick=()=>{WX.props[k]=WX.props[k]?0:1;if(!WX.props[k]&&k!=='hair')MESH[k].visible=false;build()}});
 sld('كمية الحاجات',()=>WX.cnt,v=>WX.cnt=v,.05,1,.05);
 const mb=el('button','padding:6px','🏠 جوه الغرفة: '+({on:'جاف',off:'ممطر'}[WX.mask]));mb.onclick=()=>{WX.mask=WX.mask==='on'?'off':'on';build()};
 info=el('div','font-size:12px;color:#cde;text-align:center');paintInfo();
 const L2=(a,e)=>{try{const c=window.kuT&&kuT.cur();return (c&&c!=='ar')?e:a}catch(x){return a}};
 const ob2=el('div','display:flex;gap:6px');const fb=el('button','flex:1;padding:6px',L2('📊 FPS ظاهر: '+(ovOn?'شغال':'مقفول'),'📊 Show FPS: '+(ovOn?'On':'Off')),ob2);fb.dataset.noTr='1';fb.onclick=()=>{ovOn=!ovOn;if(!ovOn)ov.style.display='none';build();paintOv()};
 const bb=el('button','flex:1;padding:6px',L2('🧪 قياس 10 ثواني','🧪 Measure 10 s'),ob2);bb.dataset.noTr='1';const br=el('div','font-size:12px;color:#cde;text-align:center;white-space:pre-line');
 window.wxPerfRow=ob2;window.wxPerfRes=br;
 window.wxPerfLabels=function(){try{fb.textContent=L2('📊 FPS ظاهر: '+(ovOn?'شغال':'مقفول'),'📊 Show FPS: '+(ovOn?'On':'Off'));bb.textContent=L2('🧪 قياس 10 ثواني','🧪 Measure 10 s')}catch(e){}};
 if(!window.__wxLangHook){window.__wxLangHook=1;window.addEventListener('kk-lang',function(){try{window.wxPerfLabels&&window.wxPerfLabels()}catch(e){}})}

 bb.onclick=()=>{bb.disabled=true;br.textContent='بيقيس… 5 ثواني من غير طقس ثم 5 بالطقس. سيب الشاشة ومتلمسهاش';bench((off,on)=>{bb.disabled=false;if(!off||!on){br.textContent='مقدرش يقيس (فريمات قليلة)';return}const d=Math.round((1-on.fps/off.fps)*100);br.textContent='من غير طقس: '+off.fps.toFixed(0)+' FPS (أبطأ فريم '+off.max.toFixed(0)+'ms)\nبالطقس: '+on.fps.toFixed(0)+' FPS (أبطأ فريم '+on.max.toFixed(0)+'ms)\nالفرق: '+(d>0?'-':'+')+Math.abs(d)+'%'})};
 pd.appendChild(br);
 try{ob2.remove();br.remove()}catch(e){}
 try{if(window.lmMountPerf)window.lmMountPerf()}catch(e){}
 el('div','font-size:11px;color:#9ab','المطر والتلج والهوا على كارت الشاشة (GPU). الورق والأكياس فيزيا بسيطة من غير تصادم مع الأثاث، والشعر نابض واحد للشعر كله.');
 const rs=el('button','padding:6px','↺ وقّف كل الطقس');rs.onclick=()=>{WX.rain.on=WX.snow.on=0;WX.wind.k=0;Object.keys(WX.props).forEach(k=>WX.props[k]=0);build()};
 pd.insertBefore(t,pd.firstChild)}
const dl=$('del'),ob=document.createElement('button');ob.id='wxopen';ob.textContent='🌦 طقس';(dl?dl.parentNode:document.body).insertBefore(ob,dl);
ob.onclick=()=>{if(pd.style.display==='flex')pd.style.display='none';else{build();pd.style.display='flex'}};
try{const mood=kuApi.G.find(g=>g[0]==='mood');if(mood&&!mood[3].some(t=>t[2]==='🌦 طقس'))mood[3].splice(mood[3].length-1,0,['🌦','طقس','🌦 طقس'])}catch(e){}
// ---------- حفظ/فتح ----------
const _js=JSON.stringify;JSON.stringify=function(v,...a){if(v&&typeof v==='object'&&Array.isArray(v.items)&&v.W!==undefined&&v.WX===undefined&&!window.__opsCap){try{if(anyOn())v.WX=JSON.parse(_js(WX))}catch(e){}}return _js.call(this,v,...a)};
const _lr=window.loadRoom;try{build()}catch(e){}
window.loadRoom=function(d){const r=_lr.apply(this,arguments);if(d&&!window.__opsClone){try{const w=d.WX;WX.rain.on=WX.snow.on=0;WX.wind.k=0;Object.keys(WX.props).forEach(k=>WX.props[k]=0);
 if(w){Object.assign(WX.rain,w.rain);Object.assign(WX.snow,w.snow);Object.assign(WX.wind,w.wind);Object.assign(WX.props,w.props);if(w.cnt!=null)WX.cnt=w.cnt;if(w.mask)WX.mask=w.mask}
 ENT.paper.length=ENT.leaf.length=ENT.bag.length=0;if(pd.style.display==='flex')build()}catch(e){}}return r};
})();
;
;(function(){const D={"en": {"طقس": "Weather", "مطر": "Rain", "هوا": "Wind", "كثافة": "Density", "قوة": "Strength", "اتجاه": "Direction", "ورق شجر": "Leaves", "ورق": "Papers", "أكياس نايلون": "Plastic bags", "شعر الشخصيات": "Character hair", "كمية الحاجات": "Amount of items", "جاف": "Dry", "ممطر": "Wet", "وقّف كل الطقس": "Stop all weather", "الهوا بيحرّك المطر والتلج وكل اللي تحت:": "Wind moves the rain, snow and everything below:", "المطر والتلج والهوا على كارت الشاشة (GPU). الورق والأكياس فيزيا بسيطة من غير تصادم مع الأثاث، والشعر نابض واحد للشعر كله.": "Rain, snow and wind run on the GPU. Papers and bags use simple physics with no collision with furniture; hair is one spring for the whole hair piece.", "من غير طقس": "Without weather", "بالطقس": "With weather", "الفرق": "Difference", "أبطأ فريم": "slowest frame", "FPS ظاهر": "Show FPS", "قياس 10 ثواني": "Measure 10 s", "بيقيس… 5 ثواني من غير طقس ثم 5 بالطقس. سيب الشاشة ومتلمسهاش": "Measuring… 5 s without weather, then 5 s with it. Do not touch the screen.", "مقدرش يقيس (فريمات قليلة)": "Could not measure (too few frames)"}, "es": {"طقس": "Clima", "مطر": "Lluvia", "هوا": "Viento", "كثافة": "Densidad", "قوة": "Fuerza", "اتجاه": "Dirección", "ورق شجر": "Hojas", "ورق": "Papeles", "أكياس نايلون": "Bolsas de plástico", "شعر الشخصيات": "Pelo de personajes", "كمية الحاجات": "Cantidad de objetos", "جاف": "Seco", "ممطر": "Mojado", "وقّف كل الطقس": "Detener todo el clima", "الهوا بيحرّك المطر والتلج وكل اللي تحت:": "El viento mueve lluvia, nieve y lo de abajo:", "المطر والتلج والهوا على كارت الشاشة (GPU). الورق والأكياس فيزيا بسيطة من غير تصادم مع الأثاث، والشعر نابض واحد للشعر كله.": "Lluvia, nieve y viento van en la GPU. Papeles y bolsas usan física simple sin chocar con muebles; el pelo es un solo resorte.", "من غير طقس": "Sin clima", "بالطقس": "Con clima", "الفرق": "Diferencia", "أبطأ فريم": "fotograma más lento", "FPS ظاهر": "Mostrar FPS", "قياس 10 ثواني": "Medir 10 s", "بيقيس… 5 ثواني من غير طقس ثم 5 بالطقس. سيب الشاشة ومتلمسهاش": "Midiendo… 5 s sin clima y 5 s con clima. No toques la pantalla.", "مقدرش يقيس (فريمات قليلة)": "No se pudo medir (pocos fotogramas)"}, "it": {"طقس": "Meteo", "مطر": "Pioggia", "هوا": "Vento", "كثافة": "Densità", "قوة": "Forza", "اتجاه": "Direzione", "ورق شجر": "Foglie", "ورق": "Fogli", "أكياس نايلون": "Sacchetti di plastica", "شعر الشخصيات": "Capelli personaggi", "كمية الحاجات": "Quantità oggetti", "جاف": "Asciutto", "ممطر": "Bagnato", "وقّف كل الطقس": "Ferma tutto il meteo", "الهوا بيحرّك المطر والتلج وكل اللي تحت:": "Il vento muove pioggia, neve e tutto sotto:", "المطر والتلج والهوا على كارت الشاشة (GPU). الورق والأكياس فيزيا بسيطة من غير تصادم مع الأثاث، والشعر نابض واحد للشعر كله.": "Pioggia, neve e vento girano sulla GPU. Fogli e sacchetti usano fisica semplice senza urti con i mobili; i capelli sono una sola molla.", "من غير طقس": "Senza meteo", "بالطقس": "Con meteo", "الفرق": "Differenza", "أبطأ فريم": "frame più lento", "FPS ظاهر": "Mostra FPS", "قياس 10 ثواني": "Misura 10 s", "بيقيس… 5 ثواني من غير طقس ثم 5 بالطقس. سيب الشاشة ومتلمسهاش": "Misuro… 5 s senza meteo, poi 5 s con meteo. Non toccare lo schermo.", "مقدرش يقيس (فريمات قليلة)": "Impossibile misurare (pochi frame)"}, "de": {"طقس": "Wetter", "مطر": "Regen", "هوا": "Wind", "كثافة": "Dichte", "قوة": "Stärke", "اتجاه": "Richtung", "ورق شجر": "Laub", "ورق": "Papiere", "أكياس نايلون": "Plastiktüten", "شعر الشخصيات": "Figurenhaar", "كمية الحاجات": "Menge der Objekte", "جاف": "Trocken", "ممطر": "Nass", "وقّف كل الطقس": "Alles Wetter stoppen", "الهوا بيحرّك المطر والتلج وكل اللي تحت:": "Wind bewegt Regen, Schnee und alles darunter:", "المطر والتلج والهوا على كارت الشاشة (GPU). الورق والأكياس فيزيا بسيطة من غير تصادم مع الأثاث، والشعر نابض واحد للشعر كله.": "Regen, Schnee und Wind laufen auf der GPU. Papier und Tüten: einfache Physik ohne Kollision mit Möbeln; Haar ist eine Feder für das ganze Haarteil.", "من غير طقس": "Ohne Wetter", "بالطقس": "Mit Wetter", "الفرق": "Unterschied", "أبطأ فريم": "langsamster Frame", "FPS ظاهر": "FPS anzeigen", "قياس 10 ثواني": "10 s messen", "بيقيس… 5 ثواني من غير طقس ثم 5 بالطقس. سيب الشاشة ومتلمسهاش": "Messung… 5 s ohne Wetter, dann 5 s mit Wetter. Bildschirm nicht berühren.", "مقدرش يقيس (فريمات قليلة)": "Messung nicht möglich (zu wenige Frames)"}, "fr": {"طقس": "Météo", "مطر": "Pluie", "هوا": "Vent", "كثافة": "Densité", "قوة": "Force", "اتجاه": "Direction", "ورق شجر": "Feuilles", "ورق": "Papiers", "أكياس نايلون": "Sacs plastique", "شعر الشخصيات": "Cheveux des personnages", "كمية الحاجات": "Quantité d’objets", "جاف": "Sec", "ممطر": "Mouillé", "وقّف كل الطقس": "Arrêter toute la météo", "الهوا بيحرّك المطر والتلج وكل اللي تحت:": "Le vent déplace pluie, neige et ce qui suit :", "المطر والتلج والهوا على كارت الشاشة (GPU). الورق والأكياس فيزيا بسيطة من غير تصادم مع الأثاث، والشعر نابض واحد للشعر كله.": "Pluie, neige et vent tournent sur le GPU. Papiers et sacs : physique simple sans collision avec les meubles ; les cheveux sont un seul ressort.", "من غير طقس": "Sans météo", "بالطقس": "Avec météo", "الفرق": "Différence", "أبطأ فريم": "image le plus lent", "FPS ظاهر": "Afficher FPS", "قياس 10 ثواني": "Mesurer 10 s", "بيقيس… 5 ثواني من غير طقس ثم 5 بالطقس. سيب الشاشة ومتلمسهاش": "Mesure… 5 s sans météo puis 5 s avec. Ne touchez pas l’écran.", "مقدرش يقيس (فريمات قليلة)": "Mesure impossible (trop peu d’images)"}, "zh": {"طقس": "天气", "مطر": "雨", "هوا": "风", "كثافة": "密度", "قوة": "强度", "اتجاه": "方向", "ورق شجر": "树叶", "ورق": "纸张", "أكياس نايلون": "塑料袋", "شعر الشخصيات": "角色头发", "كمية الحاجات": "物品数量", "جاف": "干燥", "ممطر": "潮湿", "وقّف كل الطقس": "关闭所有天气", "الهوا بيحرّك المطر والتلج وكل اللي تحت:": "风会吹动雨、雪和下面的东西：", "المطر والتلج والهوا على كارت الشاشة (GPU). الورق والأكياس فيزيا بسيطة من غير تصادم مع الأثاث، والشعر نابض واحد للشعر كله.": "雨、雪和风在GPU上运行。纸和袋子是简单物理，不与家具碰撞；头发是整体一个弹簧。", "من غير طقس": "无天气", "بالطقس": "有天气", "الفرق": "差异", "أبطأ فريم": "最慢帧", "FPS ظاهر": "显示FPS", "قياس 10 ثواني": "测量10秒", "بيقيس… 5 ثواني من غير طقس ثم 5 بالطقس. سيب الشاشة ومتلمسهاش": "测量中…先5秒无天气，再5秒有天气。请勿触摸屏幕。", "مقدرش يقيس (فريمات قليلة)": "无法测量（帧数太少）"}, "ja": {"طقس": "天気", "مطر": "雨", "هوا": "風", "كثافة": "密度", "قوة": "強さ", "اتجاه": "向き", "ورق شجر": "落ち葉", "ورق": "紙", "أكياس نايلون": "ビニール袋", "شعر الشخصيات": "キャラの髪", "كمية الحاجات": "物の量", "جاف": "乾燥", "ممطر": "濡れる", "وقّف كل الطقس": "天気をすべて止める", "الهوا بيحرّك المطر والتلج وكل اللي تحت:": "風は雨・雪・下のものを動かします：", "المطر والتلج والهوا على كارت الشاشة (GPU). الورق والأكياس فيزيا بسيطة من غير تصادم مع الأثاث، والشعر نابض واحد للشعر كله.": "雨・雪・風はGPUで動きます。紙と袋は簡易物理で家具とは衝突せず、髪は全体で1つのバネです。", "من غير طقس": "天気なし", "بالطقس": "天気あり", "الفرق": "差", "أبطأ فريم": "最遅フレーム", "FPS ظاهر": "FPS表示", "قياس 10 ثواني": "10秒計測", "بيقيس… 5 ثواني من غير طقس ثم 5 بالطقس. سيب الشاشة ومتلمسهاش": "計測中…天気なし5秒、続けてあり5秒。画面に触れないでください。", "مقدرش يقيس (فريمات قليلة)": "計測できません（フレーム不足）"}, "ko": {"طقس": "날씨", "مطر": "비", "هوا": "바람", "كثافة": "밀도", "قوة": "세기", "اتجاه": "방향", "ورق شجر": "나뭇잎", "ورق": "종이", "أكياس نايلون": "비닐봉지", "شعر الشخصيات": "캐릭터 머리", "كمية الحاجات": "물건 수량", "جاف": "건조", "ممطر": "젖음", "وقّف كل الطقس": "모든 날씨 끄기", "الهوا بيحرّك المطر والتلج وكل اللي تحت:": "바람이 비, 눈, 아래 항목을 움직입니다:", "المطر والتلج والهوا على كارت الشاشة (GPU). الورق والأكياس فيزيا بسيطة من غير تصادم مع الأثاث، والشعر نابض واحد للشعر كله.": "비, 눈, 바람은 GPU에서 실행됩니다. 종이와 봉지는 가구와 충돌하지 않는 단순 물리이고, 머리카락은 전체가 하나의 스프링입니다.", "من غير طقس": "날씨 없음", "بالطقس": "날씨 있음", "الفرق": "차이", "أبطأ فريم": "가장 느린 프레임", "FPS ظاهر": "FPS 표시", "قياس 10 ثواني": "10초 측정", "بيقيس… 5 ثواني من غير طقس ثم 5 بالطقس. سيب الشاشة ومتلمسهاش": "측정 중… 날씨 없이 5초, 이어서 5초. 화면을 만지지 마세요.", "مقدرش يقيس (فريمات قليلة)": "측정 불가 (프레임 부족)"}};function go(){if(window.kuT&&kuT.add)kuT.add(D);else setTimeout(go,300)}go()})();

;(function(){var s=document.createElement("script");s.src="models-data/md-hit.js";document.body.appendChild(s)})();
