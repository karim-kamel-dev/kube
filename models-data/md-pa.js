// 🛤 مسار: ارسم نقط في الغرفة (كاتمول-روم منحني) والكاميرا أو أي مجسم/مصباح/شخصية يمشي عليه بسرعة م/ث
(function(){
const PA={pts:[],draw:0,who:'cam',obj:null,speed:1.4,t0:0,look:1,flip:0,on:1,h:1.5};window.paState=PA;
const grp=new THREE.Group();S.add(grp);let curve=null,len=0,line=null,mks=[];
const cv=document.querySelector('canvas'),ray=new THREE.Raycaster();
function rebuild(){while(grp.children.length)grp.remove(grp.children[0]);mks=[];line=null;curve=null;len=0;
 PA.pts.forEach((p,i)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.07,12,10),new THREE.MeshBasicMaterial({color:i==0?0x2ecc71:(i==PA.pts.length-1&&PA.pts.length>1?0xe74c3c:0xffa733),depthTest:false}));m.position.copy(p);m.renderOrder=20;m.userData.i=i;grp.add(m);mks.push(m)});
 if(PA.pts.length>=2){curve=new THREE.CatmullRomCurve3(PA.pts,false,'centripetal');len=curve.getLength();
  line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(Math.min(300,PA.pts.length*30))),new THREE.LineBasicMaterial({color:0x35e0ff,depthTest:false}));line.renderOrder=19;grp.add(line)}
 info()}
const dur=()=>len/PA.speed;
window.tlExtra=window.tlExtra||[];window.tlExtra.push(()=>curve&&PA.on?PA.t0+dur():0);
function ndc(e){const r=cv.getBoundingClientRect();return new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1)}
function planePt(e,y){ray.setFromCamera(ndc(e),cam);const p=new THREE.Vector3();return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-y),p)?p:null}
let dg=null;
addEventListener('pointerdown',e=>{if(!PA.draw||e.target!==cv||(e.button&&e.button!==0))return;e.stopPropagation();e.preventDefault();
 ray.setFromCamera(ndc(e),cam);const h=ray.intersectObjects(mks,false)[0];dg=h?{i:h.object.userData.i,mv:0,x:e.clientX,y:e.clientY}:{i:-1,mv:0,x:e.clientX,y:e.clientY}},true);
addEventListener('pointermove',e=>{if(!dg)return;e.stopPropagation();if(Math.hypot(e.clientX-dg.x,e.clientY-dg.y)>6)dg.mv=1;if(dg.i>=0&&dg.mv){const p=planePt(e,PA.pts[dg.i].y);if(p){PA.pts[dg.i].copy(p);rebuild()}}},true);
addEventListener('pointerup',e=>{if(!dg)return;e.stopPropagation();const d=dg;dg=null;if(d.i<0&&!d.mv){const p=planePt(e,PA.h);if(p){if(!(window.openEnv&&window.openEnv())){const W=(window.RW?RW():0)/2+.5,L=(window.RL?RL():0)/2+.5;p.x=Math.max(-W,Math.min(W,p.x));p.z=Math.max(-L,Math.min(L,p.z))}if(!PA.pts.length&&!PA.whoSet&&PA.who==='cam'&&(typeof sel!=='undefined'&&sel&&items.includes(sel))){PA.who='obj';PA.obj=sel;PA.autoObj=1;if(sel.userData.car){PA.h=.05;p.y=.05}if(pd.style.display==='flex')build()}PA.pts.push(p);rebuild()}}},true);
// ---- تطبيق ----
function at(t){if(!curve)return null;const f0=len?Math.max(0,Math.min(1,(t-PA.t0)*PA.speed/len)):0;const u=window.spP?spP(f0):f0;return {p:curve.getPointAt(u),tg:curve.getTangentAt(Math.min(.999,u)),u}}
function target(){return PA.who==='cam'?'cam':PA.obj}
function applyCam(){if(!PA.on||!curve||PA.who!=='cam')return;let t=0;try{t=kfT}catch(e){}const r=at(t);if(!r)return;cam.position.copy(r.p);
 if(PA.look){const la=r.p.clone().addScaledVector(r.tg,3);la.y=r.p.y+r.tg.y*3*.5;cam.lookAt(la)}else{cam.rotation.order='YXZ'}cam.updateMatrixWorld()}
function applyObj(t){if(!PA.on||!curve||PA.who==='cam'||!PA.obj||!items.includes(PA.obj))return;const r=at(t);if(!r)return;const o=PA.obj;o.position.copy(r.p);o.userData.y=r.p.y;
 if(PA.look&&(r.tg.x*r.tg.x+r.tg.z*r.tg.z)>1e-6)o.rotation.y=Math.atan2(r.tg.x,r.tg.z)+(PA.flip?Math.PI:0)}
window.tlHooks=window.tlHooks||[];window.tlHooks.push(applyObj);
const _u=window.updCam;window.updCam=function(){_u();let on=false;try{on=kfOn}catch(e){}grp.visible=!(on&&PA.on&&PA.who==='cam'&&window.tlState&&tlState.playing);if(on)applyCam()};
const _ka=window.kfApply;if(typeof _ka==='function')window.kfApply=function(){_ka();applyCam()};
// ---- واجهة ----
const pd=document.createElement('div');pd.style.cssText='display:none;position:fixed;top:100px;left:10px;z-index:9;background:#161b24ee;border:1px solid #2a3550;border-radius:10px;padding:8px;flex-direction:column;gap:5px;color:#dde;font-size:13px;width:240px;max-height:72vh;overflow-y:auto';document.body.appendChild(pd);
let dr=null,inf=null;
function B(t,f,bg){const b=document.createElement('button');b.textContent=t;b.onclick=f;b.style.cssText='min-height:36px;flex:1 1 70px'+(bg?';background:'+bg:'');return b}
function R(...a){const r=document.createElement('div');r.style.cssText='display:flex;gap:4px;flex-wrap:wrap;align-items:center;justify-content:space-between';a.forEach(x=>r.appendChild(x));return r}
function sl(l,get,set,mn,mx,st){const i=document.createElement('input');i.type='range';i.min=mn;i.max=mx;i.step=st;i.value=get();i.style.width='125px';i.oninput=()=>{set(+i.value);info()};const s=document.createElement('span');s.textContent=l;pd.appendChild(R(s,i))}
function info(){if(inf)inf.textContent=(PA.autoObj&&PA.who==='obj'?'المحدد هو اللي بيمشي على المسار (الكاميرا ثابتة). ':'')+(curve?('طول المسار '+len.toFixed(1)+' م · '+PA.pts.length+' نقط · بيمشيه في '+dur().toFixed(1)+' ث (من '+PA.t0.toFixed(1)+' لـ '+(PA.t0+dur()).toFixed(1)+' ث)'):('نقط: '+PA.pts.length+' (لازم نقطتين على الأقل)'))}
function nm(){return PA.who==='cam'?'🎥 الكاميرا':('🎯 '+(PA.obj?(PA.obj.userData.name||'المحدد'):'(اختار حاجة)'))}
function build(){pd.innerHTML='';
 const h=document.createElement('div');h.textContent='⠿ اسحب من هنا';h.style.cssText='background:#2a3550;border-radius:6px;text-align:center;padding:6px;font-size:11px;color:#9ab;touch-action:none;cursor:grab';
 h.onpointerdown=e=>{const r=pd.getBoundingClientRect();dr={dx:e.clientX-r.left,dy:e.clientY-r.top};h.setPointerCapture&&h.setPointerCapture(e.pointerId)};
 h.onpointermove=e=>{if(!dr)return;pd.style.left=Math.max(0,e.clientX-dr.dx)+'px';pd.style.top=Math.max(0,e.clientY-dr.dy)+'px'};h.onpointerup=()=>{dr=null};pd.appendChild(h);
 const t=document.createElement('div');t.innerHTML='<b>🛤 مسار حركة</b>';t.style.cssText='display:flex;justify-content:space-between';t.appendChild(B('×',()=>{PA.draw=0;pd.style.display='none'}));t.lastChild.style.flex='none';t.lastChild.style.minHeight='0';pd.appendChild(t);
 pd.appendChild(R(B(PA.draw?'✏️ رسم: شغال (دوس على الأرض)':'✏️ رسم: مقفول',()=>{PA.draw=PA.draw?0:1;build()},PA.draw?'#2b6a3a':'')));
 sl('ارتفاع النقط',()=>PA.h,v=>PA.h=v,0,Math.max(3,(window.RH?RH():0)),.05);
 pd.appendChild(R(B('↶ آخر نقطة',()=>{PA.pts.pop();rebuild()}),B('🗑 امسح المسار',()=>{PA.pts.length=0;rebuild()})));
 const w=B(nm(),()=>{if(PA.who==='cam'){if(!sel){alert('اختار مجسم أو مصباح أو شخصية الأول');return}PA.who='obj';PA.obj=sel}else PA.who='cam';PA.whoSet=1;build()});pd.appendChild(R(document.createTextNode('اللي بيمشي:'),w));
 if(PA.who==='obj'&&sel&&sel!==PA.obj)pd.appendChild(R(B('🎯 خد المحدد حالياً',()=>{PA.obj=sel;build()})));
 sl('السرعة م/ث',()=>PA.speed,v=>PA.speed=v,.2,6,.1);
 pd.appendChild(R(B('📍 ابدأ عند رأس التشغيل',()=>{try{PA.t0=kfT}catch(e){PA.t0=0}info()})));
 pd.appendChild(R(B(PA.on?'🛤 تتبّع: شغال':'🛤 تتبّع: مقفول',()=>{PA.on=PA.on?0:1;build()},PA.on?'#2b4a6a':''),B(PA.look?'👀 يبص لقدام: شغال':'👀 يبص لقدام: مقفول',()=>{PA.look=PA.look?0:1;build()},PA.look?'#2b4a6a':'')));
 if(PA.who==='obj')pd.appendChild(R(B(PA.flip?'↻ الاتجاه معكوس':'↻ اعكس اتجاه المواجهة',()=>{PA.flip=PA.flip?0:1;build()})));
 pd.appendChild(R(B('▶ شغّل من البداية',()=>{if(!curve)return;if(PA.who==='cam'&&!PA.whoSet&&(typeof sel!=='undefined'&&sel&&items.includes(sel))){PA.who='obj';PA.obj=sel;PA.autoObj=1;build()}PA.draw=0;try{kfSetT(PA.t0)}catch(e){}if(window.tlState){tlState.playing=1;if(!(tlState.e>PA.t0+dur()))tlState.e=PA.t0+dur()+.2}build()},'#2b6a3a'),B('⏹',()=>{if(window.tlState)tlState.playing=0})));
 inf=document.createElement('div');inf.style.cssText='font-size:11px;color:#8fd';pd.appendChild(inf);
 const n=document.createElement('div');n.style.cssText='font-size:11px;color:#9ab';n.textContent='اضغط على الأرض لإضافة نقطة، اسحب النقطة لتعديلها (لما الرسم شغال، السحب بيحرّك النقطة مش الكاميرا). المسار منحني ناعم.';pd.appendChild(n);info()}
const host=document.getElementById('del')||document.body.lastChild,bt=document.createElement('button');bt.textContent='🛤 مسار';bt.onclick=()=>{if(pd.style.display==='flex'){pd.style.display='none';PA.draw=0}else{pd.style.display='flex';build()}};host.parentNode.insertBefore(bt,host);
// حفظ/تحميل
const _js=JSON.stringify;JSON.stringify=function(v,...a){if(v&&typeof v==='object'&&Array.isArray(v.items)&&v.W!==undefined&&v.PA===undefined&&!window.__opsCap){try{if(PA.pts.length)v.PA={p:PA.pts.map(p=>p.toArray().map(x=>+x.toFixed(3))),w:PA.who==='cam'?-1:(PA.obj&&!PA.obj.userData.glb?items.indexOf(PA.obj):-1),cam:PA.who==='cam'?1:0,s:PA.speed,t:PA.t0,l:PA.look,f:PA.flip,on:PA.on}}catch(e){}}return _js.call(this,v,...a)};
const _lr=window.loadRoom;window.loadRoom=function(d){const r=_lr(d);if(d&&d.PA&&!window.__opsClone){const q=d.PA;PA.pts=q.p.map(a=>new THREE.Vector3().fromArray(a));PA.speed=q.s;PA.t0=q.t;PA.look=q.l;PA.flip=q.f;PA.on=q.on;if(q.cam){PA.who='cam';PA.obj=null}else if(q.w>=0&&items[q.w]){PA.who='obj';PA.obj=items[q.w]}else{PA.who='obj';PA.obj=null}PA.whoSet=1;rebuild()}return r};
window.paApi={rebuild,at,len:()=>len,dur,open:()=>{pd.style.display='flex';build()}};
})();
;(function(){const s=document.createElement("script");s.src="models-data/md-sp.js";document.body.appendChild(s)})();
