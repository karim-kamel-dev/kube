// ✨ تحسينات الريندر: إضاءة بيئة (IBL) — محلي
(function(){
"use strict";
if(window.__rr)return;window.__rr=1;
let envTex=null, pmrem=null, applied=false;
function getR(){try{if(typeof renderer!=='undefined'&&renderer)return renderer}catch(e){}try{if(typeof R!=='undefined'&&R)return R}catch(e){}return null}
function skyCanvas(){
  const c=document.createElement('canvas');c.width=512;c.height=256;
  const g=c.getContext('2d');
  const grd=g.createLinearGradient(0,0,0,256);
  grd.addColorStop(0,'#cfe3ff');grd.addColorStop(0.45,'#eef4ff');grd.addColorStop(0.52,'#f7f1e6');grd.addColorStop(1,'#8d7f6d');
  g.fillStyle=grd;g.fillRect(0,0,512,256);
  // شمس ناعمة
  const sun=g.createRadialGradient(150,70,4,150,70,60);
  sun.addColorStop(0,'rgba(255,246,220,1)');sun.addColorStop(0.35,'rgba(255,240,205,0.65)');sun.addColorStop(1,'rgba(255,240,205,0)');
  g.fillStyle=sun;g.beginPath();g.arc(150,70,60,0,6.29);g.fill();
  // بقعة ضوء تانية باهتة
  const s2=g.createRadialGradient(390,90,4,390,90,45);
  s2.addColorStop(0,'rgba(220,235,255,0.7)');s2.addColorStop(1,'rgba(220,235,255,0)');
  g.fillStyle=s2;g.beginPath();g.arc(390,90,45,0,6.29);g.fill();
  return c;
}
function build(){
  const R=getR();if(!R)return null;
  if(envTex)return envTex;
  try{
    const tex=new THREE.CanvasTexture(skyCanvas());
    tex.mapping=THREE.EquirectangularReflectionMapping;
    tex.colorSpace=THREE.SRGBColorSpace;
    pmrem=new THREE.PMREMGenerator(R);
    pmrem.compileEquirectangularShader();
    envTex=pmrem.fromEquirectangular(tex).texture;
    tex.dispose();
  }catch(e){envTex=null}
  return envTex;
}
function setEnv(on){
  const R=getR();if(!R)return false;
  if(on){
    const t=build();if(!t)return false;
    try{S.environment=t;S.environmentIntensity=0.85}catch(e){try{S.environment=t}catch(e2){}}
    applied=true;
  }else{
    try{S.environment=null}catch(e){}
    applied=false;
  }
  return applied;
}
window.rrApi={setEnv,get on(){return applied},build};
})();
