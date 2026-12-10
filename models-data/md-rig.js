// 🦴 تركيب عضم تلقائي لأي كراكتر ثابت (T-pose). بياخد هيكل شخصيات التطبيق (نفس الأسماء) ويظبطه على مقاس المجسم،
// وبيحسب الأوزان من قرب كل رأس (vertex) من العضم. بعدها كل حركات الشخصيات (مشي/وقوف/رقص) والقعدة في العربية بتشتغل.
(function(){
if(typeof CHARS==='undefined'||typeof GLTFLoader==='undefined'||window.__rig)return;window.__rig=1;
const V=THREE.Vector3,Q=THREE.Quaternion,M4=THREE.Matrix4;
let UP=null;
function ual(){return UP||(UP=new Promise((ok,no)=>{loadCharData(buf=>{new GLTFLoader().parse(buf,'',gl=>{
 const sc=gl.scene;let sk=null;sc.traverse(m=>{if(m.isSkinnedMesh&&!sk)sk=m.skeleton});if(!sk)return no(new Error('الكراكتر مالوش هيكل عضم'));sk.pose();sc.updateMatrixWorld(true);
 const bones={},order=[];const sinv=new M4().copy(sc.matrixWorld).invert();
 sk.bones.forEach(b=>{const m=new M4().multiplyMatrices(sinv,b.matrixWorld);const p=new V(),q=new Q(),s=new V();m.decompose(p,q,s);bones[b.name]={name:b.name,parent:b.parent&&b.parent.isBone?b.parent.name:null,p,q}});
 sk.bones.forEach(b=>order.push(b.name));
 const bb=new THREE.Box3();sc.traverse(m=>{if(m.isSkinnedMesh){m.geometry.computeBoundingBox();bb.union(m.geometry.boundingBox)}});
 ok({bones,order,clips:gl.animations,H:bb.max.y-bb.min.y,minY:bb.min.y,maxX:bb.max.x})},no)},no)}))}
function isStatic(G){let n=0,sk=0;G.traverse(m=>{if(m.isSkinnedMesh)sk++;else if(m.isMesh&&!m.userData.shadow)n++});return n>0&&!sk}
function pseg(p,a,b){const ab=b.clone().sub(a),t=Math.max(0,Math.min(1,p.clone().sub(a).dot(ab)/Math.max(1e-9,ab.lengthSq())));return p.distanceTo(a.clone().addScaledVector(ab,t))}
async function rigItem(G){
 if(!G||!G.parent)throw new Error('اختار شخصية الأول');
 if(G.userData.ch)throw new Error('الشخصية دي فيها عضم أصلاً');
 let ph=false;G.traverse(m=>{if(m.userData&&m.userData.ph)ph=true});if(ph)throw new Error('لسه بتتحمّل');if(!isStatic(G))throw new Error('ده مش مجسم ثابت');
 const U=await ual();
 G.updateMatrixWorld(true);const inv=new M4().copy(G.matrixWorld).invert();
 const srcs=[];G.traverse(m=>{if(m.isMesh&&!m.isSkinnedMesh&&!m.userData.shadow&&m.geometry.attributes.position)srcs.push(m)});
 // أبعاد المجسم في فراغ الشخصية
 const bb=new THREE.Box3();srcs.forEach(m=>{const g=m.geometry;g.computeBoundingBox();const bx=g.boundingBox.clone().applyMatrix4(new M4().multiplyMatrices(inv,m.matrixWorld));bb.union(bx)});
 const Hm=bb.max.y-bb.min.y,wid=bb.max.x-bb.min.x;if(Hm<=0)throw new Error('مجسم فاضي');
 const warn=(wid/Hm<.4||wid/Hm>1.3)?'العرض/الطول مش شبه T-pose (دراعين أفقيين)، النتيجة ممكن تبوظ':'';
 const f=U.H/Hm,cx=(bb.min.x+bb.max.x)/2,cz=(bb.min.z+bb.max.z)/2;
 // هندسة جديدة في الفراغ الخام للهيكل (قدمين على y=0، متمركز)
 const geos=srcs.map(m=>{const g=m.geometry.clone();g.applyMatrix4(new M4().multiplyMatrices(inv,m.matrixWorld));g.applyMatrix4(new M4().makeTranslation(-cx,-bb.min.y,-cz));g.applyMatrix4(new M4().makeScale(f,f,f));return g});
 // معالم من الشبكة
 const H=U.H;let maxX=0,ax=0,ay=0,az=0,an=0,tz=0,tn=0,fx=0,fn=0;
 geos.forEach(g=>{const P=g.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),X=Math.abs(x);if(y>.3*H&&y<.9*H&&X>maxX)maxX=X}});
 geos.forEach(g=>{const P=g.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),X=Math.abs(x);
  if(X>.8*maxX&&y>.3*H&&y<.9*H){ax+=X;ay+=y;az+=z;an++}
  if(y>.55*H&&y<.8*H&&X<.15*H){tz+=z;tn++}
  if(y<.06*H&&X>.02*H&&X<.4*H){fx+=X;fn++}}});
 if(!an||!tn||!fn)throw new Error('مش لاقي أجزاء الجسم (دراع/رجل) '+[an,tn,fn,maxX,H,Hm,wid].map(x=>(+x).toFixed(2)));
 ay/=an;az/=an;tz/=tn;fx/=fn;
 let tX=0,tY=0,tZ=0,tN=0;geos.forEach(g=>{const P=g.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i);if(Math.abs(x)>.93*maxX&&y>.3*H){tX+=Math.abs(x);tY+=y;tZ+=z;tN++}}});
 if(!tN)throw new Error('مش لاقي أطراف الإيدين');tX/=tN;tY/=tN;tZ/=tN;
 const ub=U.bones,pel0=ub.pelvis.p,dz=tz-pel0.z;
 const uArmY=ub.upperarm_l.p.y,dyArm=ay-uArmY,uMaxX=U.maxX,rx=maxX/uMaxX;
 const uFoot=Math.abs(ub.foot_l.p.x),rf=fx/uFoot;
 const side=n=>/_l$/.test(n)?1:/_r$/.test(n)?-1:0;
 const P={};
 U.order.forEach(n=>{const b=ub[n],s=side(n),u=b.p;let p=null;
  if(/^(upperarm|lowerarm|hand)_[lr]$/.test(n)){const sg=s||1,S=new V(sg*Math.abs(ub.upperarm_l.p.x),ub.upperarm_l.p.y,tZ),T=new V(sg*tX,tY,tZ);const f2=n.startsWith('upperarm')?0:n.startsWith('lowerarm')?.32:.64;p=S.clone().lerp(T,f2)}
  else if(/^clavicle_[lr]$/.test(n))p=new V(u.x,u.y,u.z+dz);
  else if(/^(thigh|calf|foot|ball)_[lr]$/.test(n))p=new V(u.x*rf,u.y,u.z+dz);
  else if(n==='root'||n==='Armature')p=u.clone();
  else if(!b.parent)p=u.clone();
  else if(/(index|middle|ring|pinky|thumb|leaf)/.test(n)&&b.parent){const pp=P[b.parent];p=pp.clone().add(u.clone().sub(ub[b.parent].p))}
  else p=new V(u.x,u.y,u.z+dz);
  P[n]=p});
 // عظم حقيقية
 const rigInfo={};const B={};U.order.forEach(n=>{const b=new THREE.Bone();b.name=n;B[n]=b});
 const arm=new THREE.Group();arm.name='Armature';
 U.order.forEach(n=>{const b=ub[n],bone=B[n];
  if(!b.parent){const rq=b.q;bone.position.copy(P[n]);bone.quaternion.copy(b.q);arm.add(bone);return}
  const pq=ub[b.parent].q.clone().invert();bone.position.copy(P[n].clone().sub(P[b.parent]).applyQuaternion(pq));
  let lq=pq.clone().multiply(b.q);
  if(/^upperarm_[lr]$/.test(n)){const sg=side(n),d=P['lowerarm_'+n.slice(-1)].clone().sub(P[n]),th=Math.atan2(-d.y,Math.abs(d.x));const Ew=new Q().setFromAxisAngle(new V(0,0,1),-sg*th);const pw=ub[b.parent].q;lq=pw.clone().invert().multiply(Ew).multiply(pw).multiply(lq);rigInfo.theta=th*180/Math.PI}
  bone.quaternion.copy(lq);B[b.parent].add(bone)});
 const o=new THREE.Group();o.add(arm);o.updateMatrixWorld(true);
 // أجزاء الأوزان
 const hy=new V(0,0,0);
 const S=[],add=(n,a,b,mk)=>S.push({n,a,b,mk});
 const E=(n,dir,l)=>P[n].clone().addScaledVector(dir,l);
 add('pelvis',P.pelvis,P.spine_01);add('spine_01',P.spine_01,P.spine_02);add('spine_02',P.spine_02,P.spine_03);add('spine_03',P.spine_03,P.neck_01);
 add('neck_01',P.neck_01,P.Head);add('Head',P.Head,new V(P.Head.x,H,P.Head.z));
 ['l','r'].forEach(t=>{const sg=t==='l'?1:-1,ux=Math.abs(P['upperarm_'+t].x)*.8;
  const armMask=(x,y,z)=>x*sg>0&&Math.abs(x)>ux;
  add('clavicle_'+t,P['clavicle_'+t],P['upperarm_'+t],(x,y,z)=>x*sg>-.01*H);
  add('upperarm_'+t,P['upperarm_'+t],P['lowerarm_'+t],armMask);add('lowerarm_'+t,P['lowerarm_'+t],P['hand_'+t],armMask);
  add('hand_'+t,P['hand_'+t],new V(sg*tX,tY,tZ),armMask);
  const legMask=(x,y,z)=>x*sg>-.03*H&&y<P.pelvis.y+.02*H;
  add('thigh_'+t,P['thigh_'+t],P['calf_'+t],legMask);add('calf_'+t,P['calf_'+t],P['foot_'+t],legMask);add('foot_'+t,P['foot_'+t],P['ball_'+t],legMask);
  add('ball_'+t,P['ball_'+t],P['ball_'+t].clone().add(new V(0,0,.08*H)),legMask)});
 const idx={};U.order.forEach((n,i)=>idx[n]=i);
 const bonesArr=U.order.map(n=>B[n]);const skel=new THREE.Skeleton(bonesArr);
 const mk=new THREE.Group();let nv=0;
 const meshes=geos.map((g,gi)=>{const Pp=g.attributes.position,N=Pp.count;const si=new Uint16Array(N*4),sw=new Float32Array(N*4);const pt=new V();
  for(let i=0;i<N;i++){pt.set(Pp.getX(i),Pp.getY(i),Pp.getZ(i));const c=[];
   for(const s of S){if(s.mk&&!s.mk(pt.x,pt.y,pt.z))continue;const d=pseg(pt,s.a,s.b);c.push([d,idx[s.n]])}
   if(!c.length)c.push([1,idx.pelvis]);c.sort((a,b)=>a[0]-b[0]);const k=c.slice(0,4);let sum=0;const ws=k.map(e=>{const w=1/Math.pow(e[0]+.006,5);sum+=w;return w});
   for(let j=0;j<4;j++){if(j<k.length){si[i*4+j]=k[j][1];sw[i*4+j]=ws[j]/sum}}}
  nv+=N;g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));
  const sm=new THREE.SkinnedMesh(g,srcs[gi].material);sm.frustumCulled=false;sm.castShadow=true;sm.receiveShadow=true;sm.name=srcs[gi].name;return sm});
 meshes.forEach(sm=>{o.add(sm)});o.updateMatrixWorld(true);meshes.forEach(sm=>sm.bind(skel,new M4()));
 o.scale.setScalar(1/f);
 // حركات: نعدّل موضع الحوض عشان يطابق الهيكل المظبوط
 const dp=B.pelvis.position.clone().sub(new V().copy(ub.pelvis.p).sub(ub.root.p).applyQuaternion(ub.root.q.clone().invert()));
 const clips=U.clips.map(c=>{const n=c.clone();n.tracks.forEach(t=>{if(t.name==='pelvis.position'){const v=t.values;for(let i=0;i<v.length;i+=3){v[i]+=dp.x;v[i+1]+=dp.y;v[i+2]+=dp.z}}});return n});
 // استبدل الشبكة الثابتة
 const kids=G.children.filter(c=>!c.userData.shadow);kids.forEach(c=>G.remove(c));G.add(o);
 const mixer=new THREE.AnimationMixer(o);G.userData.ch={mixer,clips,action:null,speed:1,clip:-1,h:Hm,o,k:1/f};G.userData.rigged=true;
 CHARS.push(G);curCH=G;const pref=clips.findIndex(c=>/^Idle_Loop$/.test(c.name));charPlay(G,pref>=0?pref:0);charUI();select(G);
 return {theta:rigInfo.theta,warn,verts:nv,meshes:meshes.length,maxX:maxX/f,ay:ay/f,H:Hm}}
window.rigApi={rigItem,isStatic};
// ---- حفظ وفتح
const _js=JSON.stringify;JSON.stringify=function(v,...a){if(v&&typeof v==='object'&&Array.isArray(v.items)&&v.W!==undefined&&!v.RIG&&!window.__opsCap){try{const F=items.filter(o=>!o.userData.glb),R=[];F.forEach((o,i)=>{if(o.userData.rigged&&v.items[i]){const e=v.items[i];e.ck=e.cc=e.pq=e.pk=undefined;R.push(i)}});if(R.length)v.RIG=R}catch(e){}}return _js.call(this,v,...a)};
const _lr=window.loadRoom;window.loadRoom=function(d){const r=_lr(d);if(!d||window.__opsClone||!d.RIG)return r;
 const want=d.RIG.slice();let tries=0;const iv=setInterval(()=>{tries++;
  for(let j=want.length-1;j>=0;j--){const G=items[want[j]];if(!G){want.splice(j,1);continue}if(G.userData.ch){want.splice(j,1);continue}
   if(G.userData.ready){want.splice(j,1);rigItem(G).catch(e=>console.warn('rig',e))}}
  if(!want.length||tries>120)clearInterval(iv)},250);return r};
if(window.kuT&&kuT.add){}
})();
;(function(){var s=document.createElement('script');s.src='models-data/md-thumbs.js';document.body.appendChild(s)})();
