// v2 only: three viewport modes (like Blender): solid grey @ pixel ratio 1 (default), materials @ 2, render @ highest.
// Solid grey swaps the materials only for the duration of each render call, so no other module ever sees the grey material.
// Render mode draws on demand: a cheap preview while the view moves, one full-quality still when it stops.
(function(){
if(window.viewApi||typeof R==='undefined'||typeof S==='undefined'||typeof size!=='function')return;
const DPR=window.devicePixelRatio||1;
const IC={
 solid:'<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="#9b9ba3" stroke="#c9c9d1" stroke-width="1.4"/></svg>',
 mat:'<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="#c9b18c"/><path d="M12 4a8 8 0 0 1 0 16z" fill="#6f8f52"/><path d="M12 4a8 8 0 0 0-8 8h8z" fill="#3f6fa8"/><circle cx="12" cy="12" r="8" fill="none" stroke="#e6d3b3" stroke-width="1.2"/></svg>',
 render:'<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><defs><radialGradient id="rsvmg" cx="34%" cy="28%" r="80%"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#c2c3cc"/><stop offset="1" stop-color="#1d1e23"/></radialGradient></defs><ellipse cx="12" cy="21" rx="6.4" ry="1.5" fill="#000" opacity=".55"/><circle cx="12" cy="10.4" r="7.6" fill="url(#rsvmg)" stroke="#e6e7ee" stroke-width="1.1"/><path d="M8.6 5.4 9.5 7.6 11.7 8.5 9.5 9.4 8.6 11.6 7.7 9.4 5.5 8.5 7.7 7.6Z" fill="#fff"/></svg>'
};
const MODES={solid:{n:'رمادي',i:IC.solid,pr:1,q:false},mat:{n:'ملوّن',i:IC.mat,pr:Math.min(DPR,2),q:false},render:{n:'رندر',i:IC.render,pr:Math.min(DPR,2),q:true}};
const GREY={};const grey=(side,tr,op,dw,vis)=>{const k=side+'|'+tr+'|'+op+'|'+dw+'|'+vis;return GREY[k]||(GREY[k]=new THREE.MeshStandardMaterial({color:0xb9b9bd,roughness:.95,metalness:0,side,transparent:tr,opacity:op,depthWrite:dw,visible:vis}))};
const greyOf=m=>grey(m.side===THREE.DoubleSide?THREE.DoubleSide:THREE.FrontSide,!!m.transparent,m.opacity==null?1:m.opacity,m.depthWrite!==false,m.visible!==false);
let mode='solid';try{const v=localStorage.getItem('rs_view');if(MODES[v])mode=v}catch(e){}
const eligible=m=>m&&!m.isShaderMaterial&&m.depthTest!==false&&!(m.isMeshBasicMaterial&&!m.map)&&!m.isLineBasicMaterial&&!m.isPointsMaterial&&!m.isSpriteMaterial;
const saved=[];
function swap(root){root.traverse(o=>{if(!(o.isMesh||o.isSkinnedMesh)||!o.visible)return;if(o.userData.shadow||o.userData.gridFloor)return;const m=o.material;if(!m)return;if(o.userData.marker||o.userData.lit)return;
 if(Array.isArray(m)){if(!m.some(eligible))return;saved.push(o,m);o.material=m.map(x=>eligible(x)?greyOf(x):x);return}
 if(!eligible(m))return;saved.push(o,m);o.material=greyOf(m)})}
function restore(){for(let i=0;i<saved.length;i+=2)saved[i].material=saved[i+1];saved.length=0}
const orig=R.render.bind(R);
R.render=function(s,c){let on=false;try{on=mode==='solid'&&!window.__vmExport&&!(typeof xBusy!=='undefined'&&xBusy)}catch(e){on=mode==='solid'}
 if(!on)return orig(s,c);swap(s);try{return orig(s,c)}finally{restore()}};

// ---- on-demand rendering for رندر ----
const stats=window.__vmStats={preview:0,full:0,skip:0};
let lastSig=null,lastMove=0,settled=false,settledAt=0,again=false;
const sigOf=()=>{const p=cam.position,q=cam.quaternion;let h=p.x*3+p.y*5+p.z*7+q.x*11+q.y*13+q.z*17+q.w*19+cam.zoom*23+cam.fov+R.domElement.width*.01+R.domElement.height*.02+items.length*29;
 items.forEach(o=>{h+=o.position.x*3+o.position.y*5+o.position.z*7+o.rotation.x+o.rotation.y*2+o.rotation.z*3+o.scale.x*11+(o.visible?1:0)});return h};
function poke(){lastMove=performance.now();settled=false;again=false}
['pointerup','pointerdown','pointermove','input','change','click'].forEach(ev=>document.addEventListener(ev,poke,true));
addEventListener('resize',poke);
const od=window.draw;
if(typeof od==='function')window.draw=function(){
 if(mode!=='render'||window.__vmExport)return od.apply(this,arguments);
 const now=performance.now();let playing=false;try{playing=!!kfPlay}catch(e){}
 const s=sigOf();if(s!==lastSig){lastSig=s;poke()}if(playing)poke();
 if(now-lastMove<350){stats.preview++;const c=comp;comp=null;try{return od.apply(this,arguments)}finally{comp=c}}
 if(!settled){stats.full++;settled=true;settledAt=now;again=true;return od.apply(this,arguments)}
 if(again&&now-settledAt>2500){stats.full++;again=false;return od.apply(this,arguments)}
 stats.skip++};
const shot=document.getElementById('shot');
if(shot){const before=()=>{window.__vmExport=1;setTimeout(()=>{window.__vmExport=0;poke()},0)};shot.addEventListener('click',before,true);
 if(window.kkAct&&window.kkAct['#shot']){const after=window.kkAct['#shot'];window.kkAct['#shot']=()=>{before();after()}}}
function setPR(pr){if(Math.abs(R.getPixelRatio()-pr)>.01){R.setPixelRatio(pr);size()}}
function apply(m,persist){mode=m;const d=MODES[m];
 try{if(d.q){Object.assign(Q,{env:true,ao:true,bloom:true,aa:true,soft:true,hq:true})}else{Object.assign(Q,{env:false,ao:false,bloom:false,aa:false,soft:false,hq:false})}}catch(e){}
 setPR(d.pr);try{compKey='x';applyQ()}catch(e){}
 if(typeof comp!=='undefined'&&comp){try{comp.setPixelRatio(d.pr);comp.setSize(innerWidth,innerHeight)}catch(e){}}
 [...strip.children].forEach(b=>{if(b.dataset.k)b.classList.toggle('on',b.dataset.k===m)});ref.style.display=m==='render'?'':'none';poke();
 if(persist){try{localStorage.setItem('rs_view',m)}catch(e){}}}
// one thin Blender-style header strip: a single row of segments, swiped sideways when it outgrows the width
const strip=document.createElement('div');strip.id='rs-vm';
Object.keys(MODES).forEach(k=>{const b=document.createElement('button');b.dataset.k=k;b.innerHTML=MODES[k].i;b.onclick=()=>apply(k,true);strip.appendChild(b);attachTip(b,MODES[k].n)});
const ref=document.createElement('button');ref.id='rs-vm-ref';ref.innerHTML='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.4 12a8.4 8.4 0 1 1-2.6-6.1"/><path d="M20.4 4.2v5h-5"/></svg>';ref.onclick=()=>{settled=false;lastMove=0;again=false};strip.appendChild(ref);attachTip(ref,'تحديث الصورة');
const tip=document.createElement('div');tip.id='rs-vm-tip';document.body.appendChild(tip);
function attachTip(b,label){b.title=label;b.setAttribute('aria-label',label);let t=null;
 b.addEventListener('pointerdown',()=>{clearTimeout(t);t=setTimeout(()=>{const r=b.getBoundingClientRect();tip.textContent=label;tip.style.top=Math.round(r.bottom+6)+'px';tip.style.left=Math.max(6,Math.min(innerWidth-90,Math.round(r.left+r.width/2-45)))+'px';tip.style.display='block'},420)},{capture:true});
 ['pointerup','pointercancel','pointerleave','pointermove'].forEach(ev=>b.addEventListener(ev,()=>{clearTimeout(t);t=setTimeout(()=>{tip.style.display='none'},900)},{capture:true}))}
const modesEl=document.getElementById('rs-modes');
function place(){const r=modesEl?modesEl.getBoundingClientRect():null;let v=1;try{const w=document.getElementById('ui-scale');const m=w&&/scale\(([\d.]+)\)/.exec(w.style.transform||'');if(m)v=+m[1]||1}catch(e){}
 // مقياس الواجهة بيكبّر الصندوق بـtransform: مكان الشريط لازم يتحسب في مساحة الصندوق مش على الشاشة
 strip.style.top=Math.round((r&&r.height?r.bottom:100)/v)+'px'}
if(modesEl&&window.ResizeObserver)new ResizeObserver(place).observe(modesEl);addEventListener('resize',place);window.__kkPlace=place;
const st=document.createElement('style');
st.textContent='#rs-vm{position:fixed;left:0;right:0;top:calc(100px + env(safe-area-inset-top));height:36px;z-index:78;display:flex;align-items:center;gap:4px;padding:4px 8px;overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch;scrollbar-width:none;background:rgba(11,12,14,.82);border-bottom:1px solid rgba(255,255,255,.08);direction:rtl;touch-action:pan-x}#rs-vm::-webkit-scrollbar{display:none}#rs-vm button{flex:none;min-height:28px;min-width:34px;padding:0 8px;border:0;border-radius:9px;background:rgba(255,255,255,.06);color:#dcdee4;font:500 12px "IBM Plex Sans Arabic",sans-serif;white-space:nowrap;display:flex;align-items:center;justify-content:center;text-shadow:0 1px 3px rgba(0,0,0,.75)}#rs-vm button svg{display:block;pointer-events:none}#rs-vm button.on{background:#e9e9ec;color:#050506;text-shadow:none}#rs-vm-ref{padding:0 8px!important}#rs-fps{position:fixed;left:8px;top:142px;display:none;z-index:77;padding:4px 8px;border-radius:8px;background:rgba(11,12,14,.86);border:1px solid rgba(255,255,255,.16);color:#dcdee4;font:600 11px \"IBM Plex Sans Arabic\",sans-serif;letter-spacing:.3px}#rs-vm-tip{position:fixed;display:none;z-index:200;padding:4px 8px;border-radius:8px;background:#e9e9ec;color:#050506;font:600 11px "IBM Plex Sans Arabic",sans-serif;pointer-events:none;box-shadow:0 3px 10px rgba(0,0,0,.5)}#rs-prog{top:calc(146px + env(safe-area-inset-top))!important}';
document.head.appendChild(st);document.body.appendChild(strip);
const fpsChip=document.createElement('div');fpsChip.id='rs-fps';fpsChip.textContent='FPS';document.body.appendChild(fpsChip);
{const src=document.getElementById('qfps');const qp=document.getElementById('qp');
 if(src){try{new MutationObserver(()=>{fpsChip.textContent=src.textContent}).observe(src,{childList:true,characterData:true,subtree:true})}catch(e){}
  fpsChip.style.display='block';setInterval(()=>{fpsChip.textContent=src.textContent;const r=strip.getBoundingClientRect();fpsChip.style.top=Math.round(r.bottom+6)+'px'},400)}}
window.viewApi={set:k=>apply(k,true),get:()=>mode,refresh:()=>ref.click(),strip,poke,attachTip};
apply(mode,false);place();
})();
