// 🚗 عربيات (Kenney Car Kit 3.1, CC0, www.kenney.nl) + العجل بيلف ويلف يمين/شمال مع حركة العربية. بتتحفظ مع ملف الغرفة
(function(){
const CARS=[['sedan','سيدان',4.7],['sedan-sports','سيدان رياضي',4.6],['hatchback-sports','هاتشباك رياضي',4.0],['suv','دفع رباعي',4.8],['taxi','تاكسي',4.6],['police','عربية شرطة',4.9],['race','عربية سباق',4.3],['truck','شاحنة',6.0]];
const NCH={'sedan':2,'sedan-sports':2,'hatchback-sports':2,'suv':2,'taxi':2,'police':2,'race':1,'truck':2};
window.carCat=CARS;
const cache={};
function loadChunks(id){let p=Promise.resolve();for(let n=0;n<NCH[id];n++)p=p.then(()=>new Promise((ok,no)=>{const sc=document.createElement('script');sc.src='models-data/cpd-'+id+'-'+n+'.js';sc.onload=()=>ok();sc.onerror=()=>no(new Error('load '+id));document.head.appendChild(sc)}));return p.then(()=>{const b=atob(CPD[id]),u=new Uint8Array(b.length);for(let k=0;k<b.length;k++)u[k]=b.charCodeAt(k);return u.buffer})}
// الازاز: مثلثات الـUV بتاعتها في أول شريط من الباليت (أزرق فاتح) بتتحول لخامة شفافة عشان الكراكتر يبان جوه
function glassify(sc){sc.traverse(m=>{if(!m.isMesh||!m.geometry||!m.geometry.index||!m.geometry.attributes.uv||Array.isArray(m.material))return;const g=m.geometry,ix=g.index.array,uv=g.attributes.uv,A=[],Bg=[];
  for(let t=0;t<ix.length;t+=3){const u=(uv.getX(ix[t])+uv.getX(ix[t+1])+uv.getX(ix[t+2]))/3,v=(uv.getY(ix[t])+uv.getY(ix[t+1])+uv.getY(ix[t+2]))/3;((u>=.0625&&u<.125&&v>.8)?Bg:A).push(ix[t],ix[t+1],ix[t+2])}
  if(!Bg.length)return;const n=A.length;g.setIndex(A.concat(Bg));g.clearGroups();g.addGroup(0,n,0);g.addGroup(n,Bg.length,1);
  const gm=m.material.clone();gm.transparent=true;gm.opacity=.28;gm.depthWrite=false;m.material=[m.material,gm]})}
function load(id){if(cache[id])return cache[id];return cache[id]=loadChunks(id).then(buf=>new Promise((res,rej)=>loader.parse(buf,'',g=>{glassify(g.scene);res(g.scene)},rej)))}
const WRE=/^wheel-(front|back)-(left|right)$/;
window.addCar=async function(id,x=0,z=0,r=0,s=1,y=0){const c=CARS.find(k=>k[0]===id);if(!c)return null;const sc=await load(id);const o=sc.clone(true);
 const wheels=[];o.updateMatrixWorld(true);
 o.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}if(WRE.test(m.name)){const wb=new THREE.Box3().setFromObject(m);wheels.push({n:m,front:m.name.indexOf('front')>=0,q0:m.quaternion.clone(),R:Math.max(.05,(wb.max.y-wb.min.y)/2),z:m.position.z})}});
 const bb=new THREE.Box3().setFromObject(o),sz=bb.getSize(new THREE.Vector3());const k=+c[2]/(sz.z||1);
 const fz=wheels.filter(w=>w.front).map(w=>w.z),bz=wheels.filter(w=>!w.front).map(w=>w.z);const WB=fz.length&&bz.length?(fz.reduce((a,b)=>a+b)/fz.length-bz.reduce((a,b)=>a+b)/bz.length):1.4;
 o.scale.multiplyScalar(k);o.updateMatrixWorld(true);{const q=new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3());if(q.z>0&&Math.abs(q.z-+c[2])>.02){o.scale.multiplyScalar(+c[2]/q.z);o.updateMatrixWorld(true)}}const kk=o.scale.x;
 const b2=new THREE.Box3().setFromObject(o);o.position.y-=b2.min.y;o.position.x-=(b2.min.x+b2.max.x)/2;o.position.z-=(b2.min.z+b2.max.z)/2;
 const G=new THREE.Group();G.add(o);G.userData={name:'🚗 '+c[1],sc:s,col:null,glb:true,car:id,wheels,wk:kk,wb:WB*kk};G.position.set(x,y,z);G.rotation.y=r;G.scale.setScalar(s);furn.add(G);items.push(G);addShadow(G);return G};
// ---------- حساب لفّ العجل من حركة العربية ----------
const DT=.05;
function poseAt(G,t){const ak=G.userData.ak;if(ak&&ak.length&&window.akTest)akTest.at(G,t);const P=window.paState;
 if(P&&P.on&&P.who==='obj'&&P.obj===G&&window.paApi&&paApi.len()>0){const q=paApi.at(t);if(q){G.position.copy(q.p);if(P.look&&(q.tg.x*q.tg.x+q.tg.z*q.tg.z)>1e-6)G.rotation.y=Math.atan2(q.tg.x,q.tg.z)+(P.flip?Math.PI:0)}}}
function tmax(G){let m=4;const ak=G.userData.ak;if(ak&&ak.length)m=Math.max(m,ak[ak.length-1].t);const P=window.paState;if(P&&P.obj===G&&window.paApi&&paApi.len()>0)m=Math.max(m,P.t0+paApi.dur());return Math.min(150,m+.5)}
function sig(G){const P=window.paState||{},S2=window.spState||{};return JSON.stringify([G.userData.ak,G.userData.spc,P.obj===G?[P.pts&&P.pts.map(p=>[p.x,p.y,p.z]),P.speed,P.t0,P.on,P.look,P.flip]:0,S2.k,S2.c,S2.path,G.scale.x])}
function table(G){const u=G.userData,sg=sig(G);if(u.ctab&&u.ctab.sg===sg)return u.ctab;
 const sp=G.position.clone(),sr=G.rotation.clone(),ss=G.scale.clone();const N=Math.ceil(tmax(G)/DT);const D=new Float32Array(N+1),H=new Float32Array(N+1);let d=0,px=0,pz=0,ph=0;
 for(let i=0;i<=N;i++){G.position.copy(sp);G.rotation.copy(sr);G.scale.copy(ss);poseAt(G,i*DT);const x=G.position.x,z=G.position.z;let h=G.rotation.y;
  if(i){d+=Math.hypot(x-px,z-pz);while(h-ph>Math.PI)h-=2*Math.PI;while(h-ph<-Math.PI)h+=2*Math.PI}px=x;pz=z;ph=h;D[i]=d;H[i]=h}
 G.position.copy(sp);G.rotation.copy(sr);G.scale.copy(ss);return u.ctab={sg,D,H,N}}
const QY=new THREE.Quaternion(),QX=new THREE.Quaternion(),AY=new THREE.Vector3(0,1,0),AX=new THREE.Vector3(1,0,0);
function val(a,t,N){const f=Math.max(0,Math.min(N,t/DT)),i=Math.min(N-1,Math.floor(f)),w=f-i;return N<1?a[0]:a[i]*(1-w)+a[i+1]*w}
function setWheels(G,t){const u=G.userData,T=table(G);const ws=u.wheels;if(!ws||!ws.length)return;
 const dist=val(T.D,t,T.N),w=.2,d1=val(T.D,t+w,T.N)-val(T.D,t-w,T.N),dh=val(T.H,t+w,T.N)-val(T.H,t-w,T.N);
 const sc=G.scale.x,kap=d1>.03?dh/d1:0;let steer=Math.atan((u.wb*sc)*kap);steer=Math.max(-.6,Math.min(.6,steer));u.spin=dist;u.steer=steer;
 ws.forEach(wh=>{const R=wh.R*u.wk*sc;QX.setFromAxisAngle(AX,dist/R);wh.n.quaternion.copy(wh.q0);wh.n.quaternion.premultiply(QX);if(wh.front){QY.setFromAxisAngle(AY,steer);wh.n.quaternion.premultiply(QY)}})}
function rest(G){const ws=G.userData.wheels;if(ws)ws.forEach(wh=>wh.n.quaternion.copy(wh.q0));G.userData.steer=0}
window.carApi={setWheels,table,rest};
let wasOn=false;
(function lp(){requestAnimationFrame(lp);let on=false;try{on=kfOn}catch(e){}
 if(!window.carWheels&&window.carWheels!==undefined)return;
 const cars=items.filter(o=>o.userData.car);if(!cars.length){wasOn=on;return}
 if(on){let t=0;try{t=kfT}catch(e){}cars.forEach(G=>{try{setWheels(G,t)}catch(e){}})}else if(wasOn)cars.forEach(rest);wasOn=on})();
window.carWheels=true;
// ---------- واجهة ----------
const dl=$('del'),pd=document.createElement('div');pd.style.cssText='display:none;position:fixed;top:120px;right:8px;z-index:9001;background:#161b24ee;border:1px solid #2a3550;border-radius:10px;padding:8px;flex-direction:column;gap:5px;color:#dde;font-size:13px;width:215px;max-height:62vh;overflow-y:auto';pd.dataset.kkOut='1';document.body.appendChild(pd);
const ob=document.createElement('button');ob.textContent='🚗 عربيات';dl.parentNode.insertBefore(ob,dl);
function build(){pd.innerHTML='<b>🚗 عربيات (Kenney, CC0)</b><div style="font-size:11px;color:#9ab">بالطول الحقيقي بالمتر. العجل بيلف مع المسافة اللي العربية بتمشيها، والعجل الأمامي بيلف يمين وشمال مع انحناء المسار أو مفاتيح الحركة. مفيش تعليق ولا ميلان للجسم.</div>';
 CARS.forEach(c=>{const b=document.createElement('button');b.style.minHeight='36px';b.textContent='+ '+c[1]+' ('+c[2]+' م)';b.onclick=()=>{b.textContent='... تحميل';addCar(c[0],0,0,0,1).then(G=>{if(G)select(G);build()}).catch(e=>{alert('مقدرتش أحمّل: '+e.message);build()})};pd.appendChild(b)});
 const sw=document.createElement('button');sw.textContent=window.carWheels?'🛞 لفّ العجل: شغال':'🛞 لفّ العجل: مقفول';sw.onclick=()=>{window.carWheels=!window.carWheels;items.filter(o=>o.userData.car).forEach(rest);build()};pd.appendChild(sw);
 const x=document.createElement('button');x.textContent='×';x.style.cssText='position:sticky;bottom:0;margin-top:4px;min-height:34px;background:#1d2531;border:1px solid #2a3550;border-radius:8px;color:#dde;font-size:16px';x.onclick=()=>pd.style.display='none';pd.appendChild(x)}
ob.onclick=()=>{if(pd.style.display==='flex')pd.style.display='none';else{build();pd.style.display='flex'}};
// ---------- حفظ/تحميل: العربيات + حركة الموديلات الواقعية (مفاتيح/جراف/مسار) ----------
const isG=o=>o.userData.glb&&(o.userData.car||o.userData.pm);
const gid=o=>o.userData.car?'car':'pm';const gk=o=>o.userData.car||o.userData.pm;
const _js=JSON.stringify;JSON.stringify=function(v,...a){if(v&&typeof v==='object'&&Array.isArray(v.items)&&v.W!==undefined&&!v.GX&&!window.__opsCap){try{
 const g=items.filter(isG);const cars=g.filter(o=>o.userData.car).map(o=>({i:o.userData.car,x:o.position.x,y:o.position.y,z:o.position.z,r:o.rotation.y,s:o.userData.sc}));if(cars.length)v.CAR=cars;
 const ex=g.map(o=>{const u=o.userData,e={k:gid(o),i:gk(o),x:o.position.x,z:o.position.z};if(u.ak&&u.ak.length)e.ak=u.ak;if(u.spc)e.spc=u.spc;if(u.name&&!/^(🚗|🏺)/.test(u.name))e.n=u.name;return e}).filter(e=>e.ak||e.spc||e.n);
 const P=window.paState;if(P&&P.who==='obj'&&P.obj&&isG(P.obj))v.PAG={k:gid(P.obj),i:gk(P.obj),x:P.obj.position.x,z:P.obj.position.z};
 if(ex.length)v.GX=ex;if(!v.GX&&v.PAG)v.GX=[]}catch(e){}}return _js.call(this,v,...a)};
const _lr=window.loadRoom;window.loadRoom=function(d){const r=_lr(d);if(!d||window.__opsClone)return r;
 if(d.CAR)d.CAR.forEach(p=>addCar(p.i,p.x,p.z,p.r,p.s,p.y).catch(()=>{}));
 if(d.GX||d.PAG){const want=(d.GX||[]).slice();let tries=0;const used=new Set();const near=(o,e)=>gid(o)===e.k&&gk(o)===e.i&&Math.hypot(o.position.x-e.x,o.position.z-e.z)<.02;
  const iv=setInterval(()=>{tries++;const gl=items.filter(isG);
   for(let j=want.length-1;j>=0;j--){const e=want[j],o=gl.find(o=>!used.has(o)&&near(o,e));if(o){used.add(o);const u=o.userData;if(e.ak)u.ak=e.ak;if(e.spc)u.spc=e.spc;if(e.n)u.name=e.n;want.splice(j,1)}}
   const pg=d.PAG&&gl.find(o=>near(o,d.PAG));
   if(pg&&window.paState){paState.who='obj';paState.obj=pg;try{paApi.rebuild()}catch(e){}d.PAG=null}
   if((!want.length&&!d.PAG)||tries>80)clearInterval(iv)},250)}
 return r};
})();
;(function(){const s=document.createElement("script");s.src="models-data/md-seat.js";document.body.appendChild(s)})();
