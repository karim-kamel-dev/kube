// 👁 أوضاع الرؤية: شبكي / عادي / ريندر (زي بليندر). محلي
(function(){
"use strict";
if(window.__vw)return;window.__vw=1;
const $=id=>document.getElementById(id);
let mode='solid';
const saved=new Map();

function getR(){try{if(typeof renderer!=='undefined'&&renderer)return renderer}catch(e){}try{if(typeof R!=='undefined'&&R)return R}catch(e){}return null}
function sceneOf(){
  // S is local to the start-up module, so this module cannot see it. The camera the renderer draws
  // with is reachable, and its parent chain leads to the scene, which is the one handle this file
  // needs to change a mesh's material.
  try{if(window.__kkScene)return window.__kkScene}catch(e){}
  try{if(typeof S!=='undefined'&&S)return S}catch(e){}
  try{
    const cam=(window.__kubeRender||{}).camera;
    let o=cam;
    while(o&&!o.isScene)o=o.parent;
    return o||null;
  }catch(e){return null}
}
function collect(){
  const out=[];
  const sc=sceneOf();
  try{
    // a box carries six materials, one per face; the first version skipped arrays and that is why
    // wireframe changed nothing on screen while the flag said it had.
    if(sc&&sc.traverse)sc.traverse(o=>{if(o.isMesh&&o.material)out.push(o)});
  }catch(e){}
  return out;
}
function setWire(on){
  collect().forEach(m=>{
    const mats=Array.isArray(m.material)?m.material:[m.material];
    mats.forEach(mt=>{ if(!mt)return;
    if(on){
      if(!saved.has(mt)){saved.set(mt,{wire:mt.wireframe})}
      if(mt.wireframe!==true){mt.wireframe=true;mt.needsUpdate=true}
    }else{
      const s=saved.get(mt);
      if(s&&mt.wireframe!==s.wire){mt.wireframe=s.wire;mt.needsUpdate=true}
    }
    });
  });
}
function apply(m){
  mode=m;
  const R=getR();
  if(m==='wire'){
    setWire(true);watch();
    if(R){R.shadowMap.enabled=false;R.toneMapping=THREE.NoToneMapping}
    try{document.body.style.background='#0b0f14'}catch(e){}
  }else if(m==='solid'){
    if(guard){clearInterval(guard);guard=null}
    setWire(false);
    if(R){R.shadowMap.enabled=false;R.toneMapping=THREE.NoToneMapping;R.shadowMap.needsUpdate=true}
  }else{
    if(guard){clearInterval(guard);guard=null}
    setWire(false);
    if(R){
      R.shadowMap.enabled=true;
      R.shadowMap.type=THREE.PCFSoftShadowMap;
      R.toneMapping=THREE.ACESFilmicToneMapping;
      R.toneMappingExposure=1.05;
      R.shadowMap.needsUpdate=true;
    }
  }
  paint();
}
// أي مجسم بيتضاف بعد التبديل لازم ياخد نفس وضع الرؤية الحالي
let guard=null;
function watch(){
  if(guard){clearInterval(guard);guard=null}
  if(mode!=='wire')return;
  guard=setInterval(()=>{
    if(mode!=='wire'){clearInterval(guard);guard=null;return}
    collect().forEach(m=>{const mt=m.material;if(!mt)return;if(!saved.has(mt))saved.set(mt,{wire:mt.wireframe});if(mt.wireframe!==true){mt.wireframe=true;mt.needsUpdate=true}});
  },700);
}
let bar=null;
function paint(){
  if(!bar)return;
  [['wire','شبكي'],['solid','عادي'],['rend','ريندر']].forEach(([k,l])=>{
    const b=$('vw_'+k);if(!b)return;
    const on=mode===k;
    b.style.background=on?'#1f5c33':'#141a24';
    b.style.borderColor=on?'#2f8a4e':'#2a3648';
    b.style.color=on?'#dfffe9':'#c7d6ea';
  });
}
function ui(){
  if(bar)return;
  bar=document.createElement('section');bar.id='vwbar';
  bar.style.cssText='position:fixed;right:8px;top:54px;left:auto;bottom:auto;z-index:2147482000;display:flex;align-items:center;gap:2px;background:#0e131b;border:1px solid #2a3648;border-radius:10px;padding:4px;direction:rtl';
  bar.innerHTML='<span style="display:inline-block;color:#8fa3bd;font-size:11px;margin-left:4px">الرؤية:</span>'+
   '<button id="vw_wire" style="border:1px solid #2a3648;background:#141a24;color:#c7d6ea;border-radius:7px;padding:3px 8px;margin:0 2px;font-size:11px">شبكي</button>'+
   '<button id="vw_solid" style="border:1px solid #2a3648;background:#141a24;color:#c7d6ea;border-radius:7px;padding:3px 8px;margin:0 2px;font-size:11px">عادي</button>'+
   '<button id="vw_rend" style="border:1px solid #2a3648;background:#141a24;color:#c7d6ea;border-radius:7px;padding:3px 8px;margin:0 2px;font-size:11px">ريندر</button>';
  document.documentElement.appendChild(bar);
  $('vw_wire').onclick=()=>apply('wire');
  $('vw_solid').onclick=()=>apply('solid');
  $('vw_rend').onclick=()=>apply('rend');
  paint();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ui);else setTimeout(ui,900);
window.vwApi={apply,get mode(){return mode}};
})();
