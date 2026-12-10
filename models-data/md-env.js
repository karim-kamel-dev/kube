// ===== بيئة مفتوحة: سما + أرض + شمس بوقت اليوم + ضباب =====
(function(){
"use strict";
const $=id=>document.getElementById(id);
const E={open:0,ground:'grass',h:12,cloud:0,tod:0};
const lerp=(a,b,t)=>a+(b-a)*t;
const lc=(a,b,t)=>new THREE.Color(a).lerp(new THREE.Color(b),t);
// key frames by s=sin(sun angle): night(-.3) sunset(0) day(.55)
function nz(a){return a.map((v,i)=>i<4?new THREE.Color(v):v)}
function mx(a,b,t){return a.map((v,i)=>i<4?v.clone().lerp(b[i],t):lerp(v,b[i],t))}
function keys(s,N,Sn,D){N=nz(N);Sn=nz(Sn);D=nz(D);if(s<=-.3)return N;if(s<0)return mx(N,Sn,(s+.3)/.3);if(s<.55)return mx(Sn,D,s/.55);return D}
const P={ // top, horizon, sunColor, hemiColor, sunI, hemiI
 N:[0x05070f,0x1a2238,0x8aa0e0,0x6a7cc0,.3,.65],
 S:[0x35467f,0xff9a5a,0xff9a50,0xffb070,1.1,1.05],
 D:[0x3f86d6,0xbfe0f5,0xfff4e0,0xffffff,1.35,.85]};
const sky=new THREE.Mesh(new THREE.SphereGeometry(88,24,16),new THREE.MeshBasicMaterial({side:THREE.BackSide,depthWrite:false,fog:false,toneMapped:false,vertexColors:true}));
sky.renderOrder=-10;sky.visible=false;sky.frustumCulled=false;sky.raycast=()=>{};S.add(sky);
const sg=sky.geometry,sp=sg.attributes.position,sc=new Float32Array(sp.count*3);sg.setAttribute('color',new THREE.BufferAttribute(sc,3));
function paintSky(top,hor){for(let i=0;i<sp.count;i++){const y=sp.getY(i)/88,t=Math.pow(Math.max(0,y),.6),c=hor.clone().lerp(top,t);if(y<0)c.copy(hor).multiplyScalar(.7+.3*(1+y));sc[i*3]=c.r;sc[i*3+1]=c.g;sc[i*3+2]=c.b}sg.attributes.color.needsUpdate=true}
let ground=null,gtex=null;
function mkGround(){if(ground){S.remove(ground);ground.geometry.dispose();ground.material.dispose();ground=null}
 if(!E.open||E.ground==='none')return;
 const cv=window.mtCanvas&&window.mtCanvas(E.ground);const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.95,metalness:0});
 if(cv){gtex=new THREE.CanvasTexture(cv);gtex.wrapS=gtex.wrapT=THREE.RepeatWrapping;gtex.repeat.set(70,70);gtex.anisotropy=8;if(THREE.SRGBColorSpace)gtex.colorSpace=THREE.SRGBColorSpace;m.map=gtex}
 ground=new THREE.Mesh(new THREE.PlaneGeometry(900,900),m);ground.rotation.x=-Math.PI/2;ground.position.y=-.012;ground.receiveShadow=true;ground.raycast=()=>{};S.add(ground)}
function walls(){room.children.forEach(c=>{if(c.userData.face!==undefined){c.material.visible=!E.open||(c.userData.face===4&&E.ground==='none')}else c.visible=!E.open})}
function sunApply(){const s=Math.sin(Math.PI*(E.h-6)/12),k=keys(s,P.N,P.S,P.D);
 const top=k[0],hor=k[1];
 const cl=E.cloud;let T=top.clone(),H=hor.clone();if(cl){const g=new THREE.Color(0x8a909a).multiplyScalar(Math.max(.25,Math.min(1,.35+Math.max(0,s)*.8)));T.lerp(g,.7);H.lerp(g,.8)}
 paintSky(T,H);
 const sunI=k[4]*(cl?.35:1),hemI=Math.max(.1,k[5]*(cl?1.15:1));
 Object.assign(LS,{sun:sunI,hemi:hemI,sc:k[2].getHex(),hc:k[3].getHex(),az:((E.h-12)*15),el:Math.max(11,Math.min(75,Math.asin(Math.max(0,s))*180/Math.PI))});
 E.tod=1;applyLight();if(typeof lightUI==='function')lightUI();
 if(S.fog){S.fog.color.copy(H)}}
function openApply(){walls();mkGround();sky.visible=!!E.open;
 if(E.open){S.background=new THREE.Color(0x000000);S.fog=new THREE.Fog(0x9fc5e0,60,300);sunApply()}
 else{S.background=new THREE.Color(0x15171c);S.fog=null}
 draw&&draw()}
const _br=window.buildRoom;window.buildRoom=function(){_br.apply(this,arguments);if(E.open)walls()};
const _ul=window.updCam;
setInterval(()=>{if(E.open){sky.position.copy(cam.position);if(ground){ground.position.x=Math.round(cam.position.x/100)*100;ground.position.z=Math.round(cam.position.z/100)*100}}},30);
// panel
const pd=document.createElement('div');pd.id='enp';
pd.style.cssText='display:none;position:fixed;top:120px;left:8px;z-index:7;background:#161b24ee;border:1px solid #2a3550;border-radius:10px;padding:8px;flex-direction:column;gap:5px;color:#dde;font-size:13px;width:225px;max-height:70vh;overflow-y:auto';
document.body.appendChild(pd);let dr=null;
const GR=[['grass','عشب'],['sand','رمل'],['asphalt','أسفلت'],['snow','تلج'],['concrete','خرسانة'],['tiles','بلاط'],['none','أرضية الغرفة']];
function btn(t,fn,on,w){const b=document.createElement('button');b.textContent=t;if(on)b.style.background='#3d7bff';if(w)b.style.cssText+=';flex:1';b.onclick=fn;return b}
function render(){pd.innerHTML='';
 const h=document.createElement('div');h.textContent='⠿ اسحب من هنا';h.style.cssText='background:#2a3550;border-radius:6px;text-align:center;padding:6px;font-size:11px;color:#9ab;touch-action:none;cursor:grab';
 h.onpointerdown=e=>{const r=pd.getBoundingClientRect();dr={dx:e.clientX-r.left,dy:e.clientY-r.top};h.setPointerCapture&&h.setPointerCapture(e.pointerId)};
 h.onpointermove=e=>{if(!dr)return;pd.style.left=Math.max(0,e.clientX-dr.dx)+'px';pd.style.top=Math.max(0,e.clientY-dr.dy)+'px'};h.onpointerup=()=>{dr=null};pd.appendChild(h);
 const t=document.createElement('div');t.style.cssText='display:flex;justify-content:space-between;align-items:center';t.innerHTML='<b>🌤 البيئة</b>';const x=document.createElement('button');x.textContent='×';x.className='px';x.onclick=()=>pd.style.display='none';t.appendChild(x);pd.appendChild(t);
 pd.appendChild(btn(E.open?'🌍 بيئة مفتوحة: شغالة':'🏠 بيئة مفتوحة: مقفولة (جوه الغرفة)',()=>{E.open=E.open?0:1;openApply();render()},!!E.open));
 if(!E.open){const d=document.createElement('div');d.style.cssText='font-size:11px;color:#9ab';d.textContent='بتشيل الحيطان والسقف وتحط سما وأرض وشمس بوقت اليوم.';pd.appendChild(d);return}
 const l=document.createElement('div');l.style.cssText='font-size:12px';l.textContent='الأرض';pd.appendChild(l);
 const g=document.createElement('div');g.style.cssText='display:flex;flex-wrap:wrap;gap:3px';GR.forEach(([k,n])=>g.appendChild(btn(n,()=>{E.ground=k;mkGround();walls();render()},E.ground===k)));pd.appendChild(g);
 const r=document.createElement('div');r.style.cssText='display:flex;align-items:center;gap:4px;justify-content:space-between';const sl=document.createElement('span');sl.id='enh';const fmt=v=>{const hh=Math.floor(v),mm=Math.round((v-hh)*60);return String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0')};sl.textContent='الساعة '+fmt(E.h);
 const i=document.createElement('input');i.type='range';i.min='0';i.max='24';i.step='0.25';i.value=String(E.h);i.style.width='115px';i.oninput=()=>{E.h=+i.value;sl.textContent='الساعة '+fmt(E.h);sunApply()};r.append(sl,i);pd.appendChild(r);
 const q=document.createElement('div');q.style.cssText='display:flex;gap:3px';[['🌅 فجر',6.5],['☀️ ظهر',12],['🌇 غروب',17.8],['🌙 ليل',22]].forEach(([n,v])=>q.appendChild(btn(n,()=>{E.h=+v;sunApply();render()},false,1)));pd.appendChild(q);
 pd.appendChild(btn(E.cloud?'☁️ غيم: شغال':'☁️ غيم',()=>{E.cloud=E.cloud?0:1;sunApply();render()},!!E.cloud));
 const f=document.createElement('div');f.style.cssText='font-size:10px;color:#788';f.textContent='ضوء المصابيح والتوهج بيشتغلوا عادي. الظل بيتحسب حوالين الغرفة بس.';pd.appendChild(f)}
const b=document.createElement('button');b.id='enopen';b.textContent='🌤 بيئة';const dl=$('del');dl.parentNode.insertBefore(b,dl);
const actP=()=>{if(pd.style.display==='flex')pd.style.display='none';else{render();pd.style.display='flex'}};
if(window.kkAct)window.kkAct['#enopen']=actP;b.onclick=actP;
const _js=JSON.stringify;JSON.stringify=function(v,...a){if(v&&typeof v==='object'&&Array.isArray(v.items)&&v.kf!==undefined&&v.W!==undefined&&!v.EN){try{if(E.open)v.EN={g:E.ground,h:E.h,c:E.cloud}}catch(e){}}return _js.call(this,v,...a)};
const _lr=window.loadRoom;window.loadRoom=function(d){_lr(d);if(d&&d.EN){Object.assign(E,{open:1,ground:d.EN.g,h:d.EN.h,cloud:d.EN.c});openApply()}else if(E.open){E.open=0;openApply()}};
window.envSet=p=>{Object.assign(E,p);openApply()};window.envState=E;
// في البيئة المفتوحة مفيش حدود أوضة: الأجسام تتسحب بره الحدود القديمة
window.openEnv=()=>!!E.open;
(function(){const cv=document.getElementById('c');if(!cv)return;
 cv.addEventListener('pointermove',e=>{if(!E.open)return;
  let d=null;try{d=(typeof drag!=='undefined')?drag:null}catch(_){d=null}
  if(!d||!d.o)return;let p=null;
  try{p=floorPt(e,d.o.userData.light?d.o.position.y:0)}catch(_){return}
  if(!p)return;d.o.position.x=p.x+d.off.x;d.o.position.z=p.z+d.off.z},false)})();
})();
;(function(){const s=document.createElement("script");s.src="models-data/md-lights.js";document.body.appendChild(s)})();
