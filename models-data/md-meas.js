// أداة القياس: مسطرة بالمتر من نقطة لنقطة، عدسة مكبّرة، وسناب للزاوية. بتشتغل فوق المشهد ومبتلمسش منطق الأدوات.
(function(){
"use strict";
if(window.__meas)return;window.__meas=1;
const sh=window.rsShell;if(!sh||typeof THREE==='undefined'||typeof S==='undefined'||typeof cam==='undefined')return;
const cv=document.getElementById('c');if(!cv)return;
const el=(t,p,css,h)=>{const e=document.createElement(t);if(css)e.style.cssText=css;if(h!=null)e.innerHTML=h;if(p)p.appendChild(e);return e};
const ACC='#4cc9f0';
// ---- state
let on=false,snapAng=true,snapPt=true,A=null,list=[],drag=null,rc=new THREE.Raycaster();
const grp=new THREE.Group();grp.name='meas';S.add(grp);
const matL=new THREE.LineBasicMaterial({color:0x4cc9f0,depthTest:false,transparent:true});
const dotG=new THREE.SphereGeometry(1,12,8);
// ---- ui: card
const open=el('button',document.body,'display:none');open.id='measopen';open.textContent='قياس';
const card=el('div',document.body,'position:fixed;left:0;top:0;display:none;z-index:60;padding:10px');card.id='measpanel';
const h=el('div',card,'display:none');h.className='ku-h';const hx=el('button',h,'',"×");
const hint=el('div',card,'font-size:12.5px;color:#a8a8b0;margin-bottom:10px;line-height:1.6');
const row=el('div',card,'display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px');
const bOn=el('button',row,'grid-column:1/-1','');const bAng=el('button',row,'','');const bPt=el('button',row,'','');const bClr=el('button',row,'grid-column:1/-1','مسح كل القياسات');
const lst=el('div',card,'display:flex;flex-direction:column;gap:6px');
function ui(){bOn.textContent=on?'إيقاف القياس':'ابدأ القياس';bOn.classList.toggle('on',on);bAng.textContent='سناب الزاوية 15°';bAng.classList.toggle('on',snapAng);bPt.textContent='سناب النقط';bPt.classList.toggle('on',snapPt);
 hint.textContent=on?(A?'اسحب لحد النقطة التانية وسيب. العدسة بتكبّر مكان صباعك.':'ادوس واسحب على المشهد، العدسة بتكبّر مكان النقطة، سيب علشان تثبّتها.'):'اضغط ابدأ، وبعدها اختار نقطتين على المشهد. الوحدة متر.';
 lst.innerHTML='';list.forEach((m,i)=>{const r=el('div',lst,'display:flex;align-items:center;justify-content:space-between;gap:8px;background:#0b0c0e;border:1px solid rgba(255,255,255,.08);border-radius:14px;padding:6px 6px 6px 12px;min-height:44px');
  el('span',r,'font-size:13px;color:#e8e9ec','<b style="color:'+ACC+'">'+m.len.toFixed(2)+' م</b> <span style="color:#8b8d96;font-size:11px">أفقي '+m.hor.toFixed(2)+' · ارتفاع '+Math.abs(m.dy).toFixed(2)+(m.ang!=null?' · '+m.ang.toFixed(0)+'°':'')+'</span>');
  const d=el('button',r,'width:40px;min-height:40px;padding:0','×');d.onclick=()=>del(i)})}
open.onclick=()=>{const w=card.style.display!=='none';card.style.display=w?'none':'block';if(w)stop();else{ui();start()}};
hx.onclick=()=>{card.style.display='none';stop()};
bOn.onclick=()=>{on?stop():start();ui()};bAng.onclick=()=>{snapAng=!snapAng;ui()};bPt.onclick=()=>{snapPt=!snapPt;ui()};bClr.onclick=()=>{while(list.length)del(0)};
function start(){on=true;A=null;cv.style.cursor='crosshair'}
function stop(){on=false;A=null;drag=null;lens.style.display='none';clearPrev();cv.style.cursor=''}
// ---- 3D marks
function mk(p){const m=new THREE.Mesh(dotG,new THREE.MeshBasicMaterial({color:0x4cc9f0,depthTest:false}));m.position.copy(p);m.renderOrder=999;m.userData.s=1;grp.add(m);return m}
function ln(a,b){const g=new THREE.BufferGeometry().setFromPoints([a,b]);const l=new THREE.Line(g,matL);l.renderOrder=998;l.frustumCulled=false;grp.add(l);return l}
function lab(){const d=el('div',document.body,'position:fixed;left:0;top:0;transform:translate(-50%,-130%);background:rgba(11,12,14,.88);border:1px solid rgba(76,201,240,.5);color:'+ACC+';font:600 12px system-ui;padding:3px 9px;border-radius:12px;pointer-events:none;z-index:50;white-space:nowrap;direction:rtl');return d}
let prev=null;
function clearPrev(){if(prev){grp.remove(prev.l);prev.l.geometry.dispose();grp.remove(prev.b);prev.b.parent&&0;prev.d.remove();prev=null}}
function del(i){const m=list.splice(i,1)[0];if(!m)return;[m.l,m.a,m.b].forEach(o=>grp.remove(o));m.l.geometry.dispose();m.d.remove();ui()}
// ---- picking
function ndc(e){const r=cv.getBoundingClientRect();return new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1)}
function pick(e){rc.setFromCamera(ndc(e),cam);const tg=[];S.traverse(o=>{if(o.isMesh&&o.visible&&!o.userData.s&&o.parent!==grp&&o.geometry&&o.material&&!(o.material.depthWrite===false&&o.material.transparent))tg.push(o)});
 const hit=rc.intersectObjects(tg,false)[0];let p=null,vtx=false;
 if(hit){p=hit.point.clone();if(snapPt&&hit.face){const pos=hit.object.geometry.attributes.position;let best=null,bd=1e9;[hit.face.a,hit.face.b,hit.face.c].forEach(ix=>{const v=new THREE.Vector3().fromBufferAttribute(pos,ix).applyMatrix4(hit.object.matrixWorld);const s=v.clone().project(cam),r=cv.getBoundingClientRect();const dx=(s.x*.5+.5)*r.width+r.left-e.clientX,dy=(-s.y*.5+.5)*r.height+r.top-e.clientY,d=Math.hypot(dx,dy);if(d<bd){bd=d;best=v}});if(best&&bd<22){p=best;vtx=true}}}
 else{const pl=new THREE.Plane(new THREE.Vector3(0,1,0),0);const q=new THREE.Vector3();if(rc.ray.intersectPlane(pl,q))p=q}
 if(p&&A&&snapAng){const dx=p.x-A.x,dz=p.z-A.z,r=Math.hypot(dx,dz);if(r>1e-4){const a=Math.round(Math.atan2(dz,dx)/(Math.PI/12))*(Math.PI/12);if(!vtx||true){p=new THREE.Vector3(A.x+Math.cos(a)*r,p.y,A.z+Math.sin(a)*r)}}}
 return p}
// ---- lens
const lens=el('div',document.body,'position:fixed;width:116px;height:116px;border-radius:50%;border:2px solid '+ACC+';overflow:hidden;display:none;z-index:55;pointer-events:none;box-shadow:0 8px 28px rgba(0,0,0,.6);background:#000');
const lc=el('canvas',lens,'width:100%;height:100%');lc.width=232;lc.height=232;const lx=lc.getContext('2d');
const cross=el('div',lens,'position:absolute;left:50%;top:50%;width:18px;height:18px;margin:-9px 0 0 -9px;border:1.5px solid '+ACC+';border-radius:50%');
function showLens(e){const r=cv.getBoundingClientRect(),k=cv.width/r.width,s=34;lens.style.display='block';const lx0=Math.max(4,Math.min(innerWidth-120,e.clientX-58)),ly0=e.clientY-170<60?e.clientY+60:e.clientY-170;lens.style.left=lx0+'px';lens.style.top=ly0+'px';
 try{lx.clearRect(0,0,232,232);lx.drawImage(cv,(e.clientX-r.left-s/2)*k,(e.clientY-r.top-s/2)*k,s*k,s*k,0,0,232,232)}catch(_){}}
// ---- events (capture, only while measuring)
// m19: the measure tool takes canvas taps only when it is the tool in use. While edit mode is
// running the canvas belongs to the edit tools, so measuring neither drops a point nor draws anything
// there - its dot and its live pill used to land on the model during a face selection.
function edBusy(){try{return !!window.__edOn}catch(e){return false}}
function down(e){if(!on||edBusy()||e.target!==cv)return;if(e.isPrimary===false){drag=null;lens.style.display='none';clearPrev();return}
 e.stopImmediatePropagation();e.preventDefault();cv.setPointerCapture(e.pointerId);drag={id:e.pointerId};move(e)}
function move(e){if(!on||edBusy()||!drag||e.pointerId!==drag.id)return;e.stopImmediatePropagation();const p=pick(e);if(!p)return;showLens(e);drag.p=p;
 if(A){clearPrev();const l=ln(A,p),b=mk(p),d=lab();b.visible=false;prev={l,b,d,p};d.textContent=A.distanceTo(p).toFixed(2)+' م'}
 else{clearPrev();const b=mk(p);b.visible=false;prev={l:new THREE.Line(new THREE.BufferGeometry(),matL),b,d:el('div',null,''),p};grp.add(prev.l)}}
function up(e){if(edBusy()||!drag||e.pointerId!==drag.id)return;if(on)e.stopImmediatePropagation();const p=drag.p;drag=null;lens.style.display='none';if(!on||!p)return;
 if(!A){A=p.clone();clearPrev();prev=null;const a=mk(A);a.userData.keep=1;firstDot=a;ui();return}
 clearPrev();const dx=p.x-A.x,dz=p.z-A.z,dy=p.y-A.y;if(A.distanceTo(p)<.01){return}
 const a=firstDot,b=mk(p),l=ln(A,p),d=lab();const m={a,b,l,d,A:A.clone(),B:p.clone(),len:A.distanceTo(p),hor:Math.hypot(dx,dz),dy,ang:((Math.atan2(dz,dx)*180/Math.PI)+360)%360};d.textContent=m.len.toFixed(2)+' م';list.push(m);A=null;firstDot=null;ui()}
let firstDot=null;
cv.addEventListener('pointerdown',down,true);cv.addEventListener('pointermove',move,true);cv.addEventListener('pointerup',up,true);cv.addEventListener('pointercancel',up,true);
// ---- labels follow
const v=new THREE.Vector3();
function place(d,a,b){v.copy(a).add(b).multiplyScalar(.5).project(cam);const r=cv.getBoundingClientRect();if(v.z>1||v.z<-1){d.style.display='none';return}d.style.display='block';d.style.left=((v.x*.5+.5)*r.width+r.left)+'px';d.style.top=((-v.y*.5+.5)*r.height+r.top)+'px'}
const sc=new THREE.Vector3();
(function loop(){requestAnimationFrame(loop);if(!list.length&&!prev&&!firstDot)return;
 const rr=cv.getBoundingClientRect();grp.children.forEach(o=>{if(o.userData.s){const d=cam.position.distanceTo(o.position);o.scale.setScalar(Math.max(.008,d*.0042))}});
 // nothing the measure tool drew may show while edit mode owns the canvas
 const vis=(card.style.display!=='none'||on)&&!edBusy();
 if(!vis&&prev&&prev.d)prev.d.style.display='none';
 list.forEach(m=>{m.d.style.visibility=vis?'visible':'hidden';place(m.d,m.A,m.B)});grp.visible=vis;
 const ls=list.filter(m=>m.d.style.display!=='none').map(m=>({d:m.d,x:parseFloat(m.d.style.left),y:parseFloat(m.d.style.top)})).sort((a,b)=>a.y-b.y);for(let i=1;i<ls.length;i++){for(let j=0;j<i;j++){if(Math.abs(ls[i].x-ls[j].x)<96&&Math.abs(ls[i].y-ls[j].y)<26){ls[i].y=ls[j].y+27}}ls[i].d.style.top=ls[i].y+'px'}
 if(prev&&prev.d&&prev.d.parentNode&&A&&!edBusy())place(prev.d,A,prev.p)})();
// ---- register as a tool in the shell
const ic='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8.5" width="18" height="7" rx="2"/><path d="M7 8.5v3M11 8.5v2M15 8.5v3M19 8.5v2"/></svg>';
sh.MODES[0].tools.push({k:'meas',n:'قياس',i:ic,items:[['قياس','#measopen']]});
window.measApi={begin(){card.style.display='block';start();ui()},start,stop,get list(){return list},pickTest:pick};
sh.setMode(sh.MODES[0],false);
})();
