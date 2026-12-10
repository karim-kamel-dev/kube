// 🚘 ركّب كراكتر جوه عربية: قعدة سواق، رجليه على الدواسات، إيديه على الدركسيون، والدركسيون بيلف مع المنحنى
(function(){
const V=THREE.Vector3,Q=THREE.Quaternion;
const wp=b=>b.getWorldPosition(new V()),wq=b=>b.getWorldQuaternion(new Q());
function aim(b,ch,dir){b.updateWorldMatrix(true,false);ch.updateWorldMatrix(true,false);const p=wp(b),d0=wp(ch).sub(p).normalize(),d1=dir.clone().normalize();if(d0.lengthSq()<1e-9||d1.lengthSq()<1e-9)return;
 const nw=new Q().setFromUnitVectors(d0,d1).multiply(wq(b));const pq=b.parent?wq(b.parent):new Q();b.quaternion.copy(pq.invert().multiply(nw));b.updateMatrixWorld(true)}
function ik(a,m,e,T,pole){a.updateWorldMatrix(true,true);const A=wp(a),B=wp(m),C=wp(e),l1=A.distanceTo(B),l2=B.distanceTo(C);const v=T.clone().sub(A);let d=v.length();const dir=v.clone().normalize();d=Math.min(d,l1+l2-1e-3);d=Math.max(d,Math.abs(l1-l2)+1e-3);
 const x=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-x*x));const pv=pole.clone().sub(A);const perp=pv.sub(dir.clone().multiplyScalar(pv.dot(dir)));if(perp.lengthSq()<1e-9)perp.set(0,1,0);perp.normalize();
 const E=A.clone().addScaledVector(dir,x).addScaledVector(perp,h);aim(a,m,E.clone().sub(A));aim(m,e,A.clone().addScaledVector(dir,d).sub(E))}
// مقاييس المقعد من أبعاد العربية (إحداثيات محلية للعربية: السواق على الشمال +x، قدام +z)
function seatDims(car){const u=car.userData,k=u.wk,ws=u.wheels;const R=ws[0].R*k;const tx=Math.abs(ws[0].n.position.x)*k,zf=ws.filter(w=>w.front)[0].n.position.z*k,zb=ws.filter(w=>!w.front)[0].n.position.z*k;
 const open=u.car==='race';const hy=open?R*1.1:R*2.2;return {hx:tx*(open?.4:1.05),hy,hz:(zf+zb)/2+(open?.35:-.1),wy:hy+(open?.3:.42),wz:open?.5:.55,R,open}}
function wheelProp(car,d){if(car.userData.swp)return car.userData.swp;const g=new THREE.Group();const m=new THREE.MeshStandardMaterial({color:0x151515,roughness:.6});
 g.add(new THREE.Mesh(new THREE.TorusGeometry(.2,.026,8,24),m));for(let i=0;i<3;i++){const s=new THREE.Mesh(new THREE.BoxGeometry(.38,.03,.03),m);s.rotation.z=i*Math.PI/3;g.add(s)}
 const w=new THREE.Group();w.add(g);w.position.set(d.hx,d.wy,d.hz+d.wz);w.rotation.x=-.35;w.userData.sw=g;car.add(w);return car.userData.swp=w}
window.seatIn=function(chG,car){if(!chG||!chG.userData.ch||!car||!car.userData.car)return false;const c=chG.userData.ch,u=chG.userData;
 if(u.seat)seatOut(chG);
 c.mixer.stopAllAction();c.frozen=true;const o=c.o;o.traverse(m=>m.isSkinnedMesh&&m.skeleton.pose());const q0={},B={};o.traverse(b=>{if(b.isBone){q0[b.name.toLowerCase()]=b.quaternion.clone();B[b.name.toLowerCase()]=b}});const AL={hips:'pelvis',upperlegl:'thigh_l',upperlegr:'thigh_r',lowerlegl:'calf_l',lowerlegr:'calf_r',footl:'foot_l',footr:'foot_r',upperarml:'upperarm_l',upperarmr:'upperarm_r',lowerarml:'lowerarm_l',lowerarmr:'lowerarm_r',handl:'hand_l',handr:'hand_r'};for(const k in AL)if(B[k]&&!B[AL[k]])B[AL[k]]=B[k];
 const d=seatDims(car);wheelProp(car,d);
 u.seat={car,q0,B,d,sc0:u.sc||1,pel0:null};
 chG.position.set(0,0,0);chG.rotation.set(0,0,0);chG.scale.setScalar(u.seat.sc0);chG.updateMatrixWorld(true);u.seat.pel0=wp(B.pelvis).sub(wp(chG));
 seatUpdate(chG);return true};
window.seatOut=function(chG){const u=chG.userData,s=u.seat;if(!s)return;for(const n in s.q0)s.B[n].quaternion.copy(s.q0[n]);u.seat=null;const c=u.ch;if(c){c.frozen=false;if(c.action)c.action.reset().play()}
 const car=s.car;if(car&&car.userData.swp&&!items.some(x=>x.userData.seat&&x.userData.seat.car===car)){car.remove(car.userData.swp);car.userData.swp=null}};
function seatUpdate(chG){const u=chG.userData,s=u.seat;if(!s)return;const car=s.car;if(!car.parent){seatOut(chG);return}const d=s.d,B=s.B,ks=car.scale.x;
 const steer=car.userData.steer||0;const roll=Math.max(-1.8,Math.min(1.8,steer*3));const prop=wheelProp(car,d);prop.userData.sw.rotation.z=-roll;
 chG.scale.setScalar(s.sc0*ks);car.updateMatrixWorld(true);
 const hip=new V(d.hx,d.hy,d.hz).applyMatrix4(car.matrixWorld);const ps=s.pel0.clone().multiplyScalar(ks);
 chG.rotation.set(0,car.rotation.y,0);chG.position.copy(hip).sub(ps.applyAxisAngle(new V(0,1,0),car.rotation.y));chG.updateMatrixWorld(true);
 for(const n in s.q0)B[n].quaternion.copy(s.q0[n]);chG.updateMatrixWorld(true);
 const L=(x,y,z)=>new V(x,y,z).applyMatrix4(car.matrixWorld);
 const fy=d.R*.85,fz=d.hz+.4;
 ['l','r'].forEach(t=>{const fx=d.hx+(t==='l'?.2:-.2);ik(B['thigh_'+t],B['calf_'+t],B['foot_'+t],L(fx,fy,fz),L(fx,d.hy+.6,fz-.2))});
 prop.updateMatrixWorld(true);const sw=prop.userData.sw;
 [['l',1],['r',-1]].forEach(([t,sg])=>{const a=+sg*Math.PI/2.4;const P=sw.localToWorld(new V(Math.sin(a)*.2,Math.cos(a)*.2,0));ik(B['upperarm_'+t],B['lowerarm_'+t],B['hand_'+t],P,P.clone().add(new V(0,-.5,0)).addScaledVector(new V(+sg*.4,0,0).transformDirection(car.matrixWorld),1))})}
window.seatUpdate=seatUpdate;
(function lp(){requestAnimationFrame(lp);for(let i=0;i<items.length;i++){const o=items[i];if(o.userData.seat){try{seatUpdate(o)}catch(e){}}}})();
// ---------- واجهة ----------
const dl=$('del'),bt=document.createElement('button');bt.textContent='🚘 ركّب في عربية';dl.parentNode.insertBefore(bt,dl);
const pd=document.createElement('div');pd.style.cssText='display:none;position:fixed;top:140px;right:8px;z-index:7;background:#161b24ee;border:1px solid #2a3550;border-radius:10px;padding:8px;flex-direction:column;gap:5px;color:#dde;font-size:13px;width:215px';document.body.appendChild(pd);
function build(){pd.innerHTML='<b>🚘 كراكتر سواق</b><div style="font-size:11px;color:#9ab">اختار شخصية، وبعدين دوس على العربية. الدركسيون الأسود بيلف مع انحناء المسار وإيديه عليه.</div>';
 const cars=items.filter(o=>o.userData.car);const sc=sel&&sel.userData.ch?sel:null;const info=document.createElement('div');info.style.cssText='font-size:12px;color:#8fd';info.textContent=sc?('الشخصية: '+(sc.userData.name||'')):'اختار شخصية الأول (دوس عليها)';pd.appendChild(info);
 cars.forEach(c=>{const b=document.createElement('button');b.style.minHeight='36px';b.textContent='🚗 '+(c.userData.name||'عربية').replace('🚗 ','');b.onclick=()=>{if(!sc){alert('اختار شخصية الأول');return}seatIn(sc,c);build()};pd.appendChild(b)});
 if(!cars.length){const t=document.createElement('div');t.style.cssText='font-size:11px;color:#f99';t.textContent='مفيش عربية في المشهد. ضيف واحدة من 🚗 عربيات';pd.appendChild(t)}
 if(sc&&sc.userData.seat){const b=document.createElement('button');b.textContent='🚪 نزّله من العربية';b.onclick=()=>{seatOut(sc);build()};pd.appendChild(b)}
 const x=document.createElement('button');x.textContent='×';x.onclick=()=>pd.style.display='none';pd.appendChild(x)}
bt.onclick=()=>{if(pd.style.display==='flex')pd.style.display='none';else{build();pd.style.display='flex'}};
window.seatApi={build};
})();


(function(){
const _js=JSON.stringify;JSON.stringify=function(v,...a){if(v&&typeof v==='object'&&Array.isArray(v.items)&&v.W!==undefined&&!v.SEAT&&!window.__opsCap){try{
 const S=items.filter(o=>o.userData.seat&&o.userData.seat.car).map(o=>{const c=o.userData.seat.car;return{ci:CHARS.indexOf(o),k:c.userData.car,x:c.position.x,z:c.position.z}}).filter(e=>e.ci>=0&&e.k);if(S.length)v.SEAT=S}catch(e){}}return _js.call(this,v,...a)};
const _lr=window.loadRoom;window.loadRoom=function(d){const r=_lr(d);if(!d||window.__opsClone||!d.SEAT)return r;
 const want=d.SEAT.slice();let tries=0;const iv=setInterval(()=>{tries++;
  for(let j=want.length-1;j>=0;j--){const e=want[j],ch=CHARS[e.ci],car=items.find(o=>o.userData.car===e.k&&Math.hypot(o.position.x-e.x,o.position.z-e.z)<.02);
   if(ch&&ch.userData.ch&&ch.userData.ch.mixer&&car){try{seatIn(ch,car)}catch(x){}want.splice(j,1)}}
  if(!want.length||tries>90)clearInterval(iv)},250);return r};
})();

;(function(){var s=document.createElement("script");s.src="models-data/md-ui.js";document.body.appendChild(s)})();
