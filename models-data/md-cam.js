// 🎥 كاميرا حرة (زي بليندر): مكان وزاوية وزووم بسلايدرز + حركات جاهزة (يد، مشي، جري، هزة، تنفس، طيران، دولي). جلسة بس
(function(){
const FC={on:0,x:0,y:1.5,z:3,yaw:0,pit:0,roll:0,fov:50,pre:'none',amp:1,t0:performance.now()};window.fcState=FC;
const D2R=Math.PI/180;let fov0=null;
// ضجيج ناعم: مجموع سينات بترددات مختلفة
const nz=(t,s)=>Math.sin(t*1.00*s+1.3)*.5+Math.sin(t*2.17*s+4.1)*.3+Math.sin(t*3.71*s+2.2)*.2;
const PRE={
 none:{n:'⏸ ثابتة'},
 hand:{n:'🤲 كاميرا باليد',pos:.008,rot:.35,roll:.25,f:2.2},
 walk:{n:'🚶 مشي (1.4 م/ث)',pos:.012,rot:.5,roll:.7,f:1.9,bob:.04,sp:1.4,dm:6,hz:1},
 run:{n:'🏃 جري (3.5 م/ث)',pos:.02,rot:1.1,roll:1.4,f:3.0,bob:.09,sp:3.5,dm:8,hz:1},
 shake:{n:'💥 هزة قوية',pos:.05,rot:3,roll:3,f:7.5},
 breath:{n:'🌬 تنفس بطيء',pos:.004,rot:.18,roll:.05,f:.55},
 drift:{n:'🚁 طيران بطيء (0.6 م/ث)',pos:.0,rot:.3,roll:.4,f:.4,sp:.6,dm:5,fly:1},
 dolly:{n:'🎞 دولي للأمام (0.8 م/ث)',pos:.003,rot:.15,roll:.05,f:1.0,sp:.8,dm:3}};
const inRoom=()=>!(window.openEnv&&window.openEnv())&&Math.abs(FC.x)<(window.RW?RW():0)/2&&Math.abs(FC.z)<(window.RL?RL():0)/2&&FC.y<(window.RH?RH():0);
function offs(t){const P=PRE[FC.pre];const o={x:0,y:0,z:0,yaw:0,pit:0,roll:0};if(!P||FC.pre==='none')return o;const a=FC.amp,w=t*P.f*2;
 o.x=nz(w,1)*P.pos*a;o.y=nz(w,1.3)*P.pos*a+(P.bob?Math.abs(Math.sin(t*P.f*Math.PI))*P.bob*a:0);o.z=nz(w,.8)*P.pos*a;
 o.yaw=nz(w,.9)*P.rot*a*D2R;o.pit=nz(w,1.1)*P.rot*a*D2R+(P.bob?Math.sin(t*P.f*Math.PI*2)*.25*a*D2R:0);o.roll=nz(w,.7)*P.roll*a*D2R;
 if(P.sp){const dx=-Math.sin(FC.yaw),dz=-Math.cos(FC.yaw),cp=Math.cos(FC.pit);let ux=dx,uy=0,uz=dz;if(!P.hz&&!P.fly){ux=dx*cp;uz=dz*cp;uy=Math.sin(FC.pit)}
  if(FC.lim==null){FC.lim=P.dm;if(inRoom()){const W=(window.RW?RW():0)/2-.3,L=(window.RL?RL():0)/2-.3;let m=P.dm;if(ux>1e-4)m=Math.min(m,(W-FC.x)/ux);if(ux<-1e-4)m=Math.min(m,(-W-FC.x)/ux);if(uz>1e-4)m=Math.min(m,(L-FC.z)/uz);if(uz<-1e-4)m=Math.min(m,(-L-FC.z)/uz);FC.lim=Math.max(0,m)}}
  const d=Math.min(t*P.sp,FC.lim);FC.d=d;o.x+=ux*d;o.y+=uy*d;o.z+=uz*d;
  if(P.fly){o.y+=Math.min(d,3)*.06+Math.sin(t*.5)*.08;o.x+=-dz*Math.sin(t*.4)*.3;o.z+=dx*Math.sin(t*.4)*.3}}
 return o}
function walls(){try{if($('rshp').value!=='box'){faceMesh.forEach(m=>m.visible=true);return}
 faceMesh.forEach((m,i)=>{const n=new THREE.Vector3(0,0,1).applyEuler(m.rotation);const toCam=cam.position.clone().sub(m.position);if(i<4||i==5)m.visible=n.dot(toCam)>0;else m.visible=true})}catch(e){}}
const _u=window.updCam;
window.updCam=function(){_u();if(!FC.on){if(fov0!==null){cam.fov=fov0;fov0=null;cam.updateProjectionMatrix()}return}
 if(fov0===null)fov0=cam.fov;
 /* A hand-motion absorb block lived here: it compared cam.position with the position it had written last
    frame and added the difference to FC, so that dragging on the canvas while the free camera was on would
    move it too. The page rewrote cam from the orbit state (tgt/dist/yaw/pit) on every frame before this ran,
    so that difference was the orbit and not the hand: each slider value was folded away one frame after it
    was set, and the whole panel looked dead. The page now leaves the camera to us while FC.on, so there is
    nothing to absorb - and the panel's own note says the canvas does not move the free camera anyway. */
 const t=(performance.now()-FC.t0)/1000,o=offs(t);
 cam.position.set(FC.x+o.x,FC.y+o.y,FC.z+o.z);cam.rotation.order='YXZ';cam.rotation.set(FC.pit+o.pit,FC.yaw+o.yaw,FC.roll+o.roll);
 if(Math.abs(cam.fov-FC.fov)>.01){cam.fov=FC.fov;cam.updateProjectionMatrix()}walls()};
function grab(){const d=new THREE.Vector3();cam.getWorldDirection(d);FC.x=cam.position.x;FC.y=cam.position.y;FC.z=cam.position.z;FC.yaw=Math.atan2(-d.x,-d.z);FC.pit=Math.asin(Math.max(-1,Math.min(1,d.y)));FC.roll=0;FC.fov=fov0!==null?fov0:cam.fov}
// ---- واجهة ----
const pd=document.createElement('div');pd.style.cssText='display:none;position:fixed;top:110px;left:12px;z-index:8;background:#161b24ee;border:1px solid #2a3550;border-radius:10px;padding:8px;flex-direction:column;gap:5px;color:#dde;font-size:13px;width:235px;max-height:72vh;overflow-y:auto';document.body.appendChild(pd);
let dr=null;
function row(l,el){const r=document.createElement('div');r.style.cssText='display:flex;align-items:center;gap:4px;justify-content:space-between';const s=document.createElement('span');s.textContent=l;r.append(s,el);pd.appendChild(r)}
// touching any slider is the user saying "move the camera": take the camera from where it is and turn the free
// camera on, instead of writing a value into a state that the page ignores while the panel reads "off"
function ensureOn(){if(FC.on)return;grab();FC.on=1;FC.t0=performance.now();FC.lim=null;FC.d=0;const b=pd.querySelector('[data-fcon]');if(b){b.textContent='🎥 شغالة';b.style.background='#2b6a3a'}}
function sl(l,get,set,mn,mx,st,sh){const i=document.createElement('input');i.type='range';i.min=mn;i.max=mx;i.step=st;i.value=get();i.style.width='120px';i.oninput=()=>{ensureOn();set(+i.value)};row(l,i);return i}
function build(){pd.innerHTML='';
 const h=document.createElement('div');h.textContent='⠿ اسحب من هنا';h.style.cssText='background:#2a3550;border-radius:6px;text-align:center;padding:6px;font-size:11px;color:#9ab;touch-action:none;cursor:grab';
 h.onpointerdown=e=>{const r=pd.getBoundingClientRect();dr={dx:e.clientX-r.left,dy:e.clientY-r.top};h.setPointerCapture&&h.setPointerCapture(e.pointerId)};
 h.onpointermove=e=>{if(!dr)return;pd.style.left=Math.max(0,e.clientX-dr.dx)+'px';pd.style.top=Math.max(0,e.clientY-dr.dy)+'px'};h.onpointerup=()=>{dr=null};pd.appendChild(h);
 const top=document.createElement('div');top.style.cssText='display:flex;gap:4px';
 const on=document.createElement('button');on.dataset.fcon='1';on.textContent=FC.on?'🎥 شغالة':'🎥 مقفولة';on.style.flex='1';on.style.background=FC.on?'#2b6a3a':'';on.onclick=()=>{if(!FC.on)grab();FC.on=FC.on?0:1;FC.t0=performance.now();FC.lim=null;FC.d=0;build()};
 const gb=document.createElement('button');gb.textContent='📍 من الشاشة';gb.onclick=()=>{if(FC.on){const was=FC.on;FC.on=0;_u();grab();FC.on=was}else grab();build()};
 const x=document.createElement('button');x.textContent='×';x.onclick=()=>{pd.style.display='none'};top.append(on,gb,x);pd.appendChild(top);
 const W=()=>Math.max((window.RW?RW():0),(window.RL?RL():0))*1.2+2;
 sl('↔ يمين/شمال',()=>FC.x,v=>FC.x=v,-W(),W(),.05);sl('↕ ارتفاع',()=>FC.y,v=>FC.y=v,.1,Math.max(4,(window.RH?RH():0)+2),.05);sl('↗ قدّام/ورا',()=>FC.z,v=>FC.z=v,-W(),W(),.05);
 sl('⟲ لف',()=>FC.yaw/D2R,v=>FC.yaw=v*D2R,-180,180,1);sl('⤒ ميل فوق/تحت',()=>FC.pit/D2R,v=>FC.pit=v*D2R,-85,85,1);sl('◐ ميل جانبي',()=>FC.roll/D2R,v=>FC.roll=v*D2R,-45,45,1);sl('🔍 زووم (FOV)',()=>FC.fov,v=>FC.fov=v,15,110,1);
 const t=document.createElement('div');t.innerHTML='<b>🎬 حركات جاهزة</b>';t.style.marginTop='4px';pd.appendChild(t);
 const g=document.createElement('div');g.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:4px';
 Object.keys(PRE).forEach(k=>{const b=document.createElement('button');b.textContent=PRE[k].n;b.style.background=FC.pre===k?'#2b4a6a':'';b.onclick=()=>{FC.pre=k;FC.t0=performance.now();FC.lim=null;FC.d=0;if(k!=='none'&&!FC.on){grab();FC.on=1}build()};g.appendChild(b)});pd.appendChild(g);
 const ds=document.createElement('div');ds.style.cssText='color:#8fd;font-size:12px';pd.appendChild(ds);setInterval(()=>{const P=PRE[FC.pre];ds.textContent=(P&&P.sp&&FC.on)?('مشيت '+(FC.d||0).toFixed(1)+' م من '+(FC.lim==null?P.dm:FC.lim).toFixed(1)+' م (بيقف عند الحيطة أو آخر المسافة، دوس الحركة تاني يبدأ من الأول)'):''},200);
 sl('شدة الحركة',()=>FC.amp,v=>FC.amp=v,0,2.5,.1);
 const n=document.createElement('div');n.style.cssText='color:#9ab;font-size:11px';n.textContent='الكاميرا الحرة بتتحكم فيها من هنا بس (السحب على الشاشة مبيحركهاش). اقفلها وترجع للتدوير العادي.';pd.appendChild(n)}
const host=document.getElementById('del')||document.body.lastChild,bt=document.createElement('button');bt.textContent='🎥 كاميرا حرة';bt.onclick=()=>{pd.style.display=pd.style.display==='flex'?'none':'flex';if(pd.style.display==='flex')build()};
host.parentNode.insertBefore(bt,host);
window.fcSet=o=>{Object.assign(FC,o);build()};
})();
;(function(){const s=document.createElement("script");s.src="models-data/md-tl.js";document.body.appendChild(s)})();

// ---- تبسيط بانل تسجيل الكاميرا (#kp) ----
;(function(){
 const kp=document.getElementById('kp');if(!kp||kp.dataset.simp)return;kp.dataset.simp='1';
 const add=document.getElementById('kadd'),play=document.getElementById('kplay'),loop=document.getElementById('kloop'),clr=document.getElementById('kclr');
 const instr=[...kp.children].find(d=>d.tagName==='DIV'&&!d.querySelector('button')&&/حرّك الكاميرا بإيدك/.test(d.textContent));
 if(instr)instr.style.display='none';
 if(add){add.style.cssText='width:100%;min-height:42px;font-weight:700;font-size:14px';add.textContent='＋ لقطة'}
 if(play){play.style.cssText='flex:1;min-height:36px'}
 if(loop){loop.textContent='🔁';loop.title='تكرار';loop.style.cssText='min-height:36px;padding:0 12px;flex:0 0 auto'}
 if(clr){clr.textContent='🗑';clr.title='مسح الكل';clr.style.cssText='min-height:36px;padding:0 12px;flex:0 0 auto'}
 {const hint=document.createElement('div');hint.textContent='حرّك الكاميرا ودوس لقطة، وبعدين شغّل.';
  hint.style.cssText='font-size:11px;opacity:.6;margin:0 0 2px';
  if(instr&&instr.parentNode)instr.parentNode.insertBefore(hint,instr.nextSibling);else if(add&&add.parentNode)add.parentNode.insertBefore(hint,add)}
 [...kp.querySelectorAll('label')].forEach(l=>{const t=l.firstChild;if(t&&t.nodeType===3&&/زاوية العدسة/.test(t.textContent))t.textContent='العدسة '});
})();

// v2: the room never goes black when the camera ends up inside it (the old walls() hid every face whose normal faced away)
(function(){
 if(!window.kkV2||typeof window.walls!=='function')return;
 const _w=window.walls;
 window.walls=function(){
  _w.apply(this,arguments);
  try{
   const W=(window.RW?RW():0)/2+.6,L=(window.RL?RL():0)/2+.6,H=(window.RH?RH():0);
   if(Math.abs(cam.position.x)<W&&Math.abs(cam.position.z)<L&&cam.position.y>-1.2&&cam.position.y<H+1.2)faceMesh.forEach(m=>m.visible=true);
  }catch(e){}
 };
})();

// ---- زوم وإعادة ضبط الكاميرا في الواجهة (البند ٤) ----
(function(){
 function place(){
  const host=document.getElementById('rs-vm')||document.getElementById('rs-top');
  if(!host){setTimeout(place,300);return}
  if(document.getElementById('kk-zoomin'))return;
  const mk=(id,label,title,fn)=>{const b=document.createElement('button');b.type='button';b.id=id;b.textContent=label;b.title=title;
   b.style.cssText='width:32px;height:32px;border-radius:9px;border:1px solid rgba(255,255,255,.14);background:rgba(22,27,36,.92);color:#eef0f4;font:600 16px/1 system-ui,sans-serif;display:inline-flex;align-items:center;justify-content:center;padding:0;flex:0 0 auto';
   b.onclick=fn;host.appendChild(b);return b};
  // dist/pit/yaw/yaw معرّفة كمتغيرات عامة (lexical) مش على window، فالكتابة لازم تكون بالاسم المجرد
  function gv(n,d){try{return (typeof window[n]!=='undefined'&&window[n]!=null)?window[n]:d}catch(e){return d}}
  function setOrbit(d2,p2,y2){try{if(typeof dist!=='undefined')dist=d2}catch(e){}
   try{if(typeof pit!=='undefined')pit=p2}catch(e){}
   try{if(typeof yaw!=='undefined')yaw=y2}catch(e){}
   try{if(window.tgt){window.tgt.x=0;window.tgt.y=0.45;window.tgt.z=0}}catch(e){}}
  function curDist(){try{return (typeof dist!=='undefined')?dist:5}catch(e){return 5}}
  function apply(){try{window.updCam();window.draw()}catch(e){window.__kkErr&&window.__kkErr('md-cam:zoom',e)}}
  function zoom(f){var d=curDist()*f;d=Math.max(1.2,Math.min(80,d));setOrbit(d,(typeof pit!=='undefined')?pit:0.45,(typeof yaw!=='undefined')?yaw:0.6);apply()}
  function reset(){setOrbit(5,0.45,0.6);apply()}
  // frame every object in the scene: the bbox of everything the room holds, then the distance that fits
  // its width and height in the lens with a little air around it
  function fitAll(){
   var box=null;
   try{box=new THREE.Box3();var any=false;items.forEach(function(o){if(o&&o.visible){box.expandByObject(o);any=true}});
    if(!any){msg('مفيش مجسمات في المشهد');return}}catch(e){return}
   var c=box.getCenter(new THREE.Vector3()),s=box.getSize(new THREE.Vector3());
   var fov=(typeof cam!=='undefined'&&cam.fov?cam.fov:55)*Math.PI/180;
   var aspect=(innerWidth&&innerHeight)?innerWidth/innerHeight:0.6;
   var halfH=Math.max(s.y,0.8)/2, halfW=Math.max(s.x,s.z,0.8)/2;
   var d=Math.max(halfH/Math.tan(fov/2),halfW/Math.tan(fov/2)/Math.max(aspect,0.2))*1.35+Math.max(s.x,s.y,s.z)*0.15;
   d=Math.max(1.5,Math.min(120,d));
   setOrbit(d,(typeof pit!=='undefined')?Math.max(0.35,Math.min(1.1,pit)):0.6,(typeof yaw!=='undefined')?yaw:0.6);
   try{if(window.tgt){window.tgt.x=c.x;window.tgt.y=c.y;window.tgt.z=c.z}}catch(e){}
   apply();
  }
  window.kkFitAll=fitAll;
  mk('kk-zoomin','+','زوم +',()=>zoom(0.8));
  mk('kk-zoomout','−','زوم −',()=>zoom(1.25));
  mk('kk-fitall','⛶','اعرض الكل',fitAll);
  mk('kk-zoomreset','⟲','زوم: من الأول',reset);
  window.kkZoom={in:()=>zoom(0.8),out:()=>zoom(1.25),reset:reset};
 }
 place();
})();

// ---- تنبيه واضح لما السحب يبقى حركة كاميرا بدل تحريك المجسم (البند ٥) ----
(function(){
 let dn=null,last=0;
 const orb=()=>({d:(typeof dist!=='undefined')?dist:0,p:(typeof pit!=='undefined')?pit:0,w:(typeof yaw!=='undefined')?yaw:0});
 document.addEventListener('pointerdown',e=>{
  if(e.target&&e.target.id!=='c'){dn=null;return}
  const o=orb();dn={x:e.clientX,y:e.clientY,d:o.d,p:o.p,w:o.w,t:Date.now()}
 },true);
 document.addEventListener('pointerup',()=>{dn=null},true);
 document.addEventListener('pointermove',e=>{
  if(!dn)return;
  if(Math.hypot(e.clientX-dn.x,e.clientY-dn.y)<10)return;
  const o=orb(),moved=Math.abs(o.d-dn.d)>1e-4||Math.abs(o.p-dn.p)>1e-4||Math.abs(o.w-dn.w)>1e-4;
  if(!moved)return;
  let hasSel=false;try{hasSel=!!(typeof sel!=='undefined'&&sel&&sel.parent)}catch(_){}
  if(!hasSel)return;
  const now=Date.now();if(now-last<8000)return;last=now;
  try{if(window.rsToast)rsToast('دي حركة كاميرا. عشان تحرك المجسم، اسحب من المجسم نفسه أو من سهم الحركة')}catch(_){}
 },true);
})();

// ---- قاموس نص تنبيه الكاميرا (إنجليزي/عربي) ----
;(function(){const D={"en":{"دي حركة كاميرا. عشان تحرك المجسم، اسحب من المجسم نفسه أو من سهم الحركة":"That is a camera move. To move the object, drag from the object itself or from the move arrow"}};
 function go(){if(window.kuT&&kuT.add)kuT.add(D);else setTimeout(go,300)}go()})();

