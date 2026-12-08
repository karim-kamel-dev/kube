// ===== توهج الأسطح + ضوء من الفيديو + رعشة =====
(function(){
"use strict";
const $=id=>document.getElementById(id);
const MAXL=4;
const cv=document.createElement('canvas');cv.width=cv.height=8;const cx=cv.getContext('2d',{willReadFrequently:true});
function meshes(o){const a=[];o.traverse(m=>{if(m.isMesh&&!m.userData.shadow&&!m.userData.marker&&!m.userData.bbm&&m.material&&!Array.isArray(m.material)&&m.material.emissive)a.push(m)});return a}
function nLights(){return items.filter(o=>o.userData.em&&o.userData.em.lt).length+items.filter(o=>o.userData.vl).length}
function ensureLight(o,key){const L=o.userData[key];if(L)return L;const pl=new THREE.PointLight(0xffffff,0,4,2);pl.userData.lit=1;o.add(pl);o.userData[key]=pl;return pl}
function killLight(o,key){const L=o.userData[key];if(L){o.remove(L);L.dispose&&L.dispose();o.userData[key]=null}}
function boxC(o){const b=new THREE.Box3().setFromObject(o);const c=b.getCenter(new THREE.Vector3());return o.worldToLocal(c)}
function tick(t){try{items.forEach(o=>{const em=o.userData.em;
 if(em){const f=1+(em.f||0)*(Math.sin(t*.031+o.id)*.5+Math.sin(t*.0113)*.5-.3)*(window.kkV2?.7+.6*kkNoise(t,o.id):Math.random()*.6+.7);const k=Math.max(0,em.i*f);
  meshes(o).forEach(m=>{m.material.emissive.set(em.c);m.material.emissiveIntensity=k});
  const pl=o.userData.emL;if(pl){pl.color.set(em.c);pl.intensity=k*.8}}
 const vl=o.userData.vl,bb=o.userData.bb;
 if(vl&&bb&&bb.v&&bb.v.readyState>=2){try{cx.drawImage(bb.v,0,0,8,8);const d=cx.getImageData(0,0,8,8).data;let r=0,g=0,b=0,n=0;for(let i=0;i<d.length;i+=4){const l=d[i]*.3+d[i+1]*.59+d[i+2]*.11;if(d[i+1]>120&&d[i+1]>d[i]*1.4&&d[i+1]>d[i+2]*1.4)continue;r+=d[i];g+=d[i+1];b+=d[i+2];n++}
  if(n){vl.avg=vl.avg||[r/n,g/n,b/n];vl.avg=vl.avg.map((p,i)=>p+((i?i==1?g:b:r)/n-p)*.35)}
  const pl=ensureLight(o,'vlL');const a=vl.avg||[255,255,255];pl.color.setRGB(a[0]/255,a[1]/255,a[2]/255);
  const f=1+(vl.f||0)*(Math.sin(t*.037)*.5+Math.sin(t*.0131)*.5-.2)*(window.kkV2?.7+.6*kkNoise(t,o.id+9):Math.random()*.6+.7);pl.intensity=Math.max(0,vl.i*f);pl.position.copy(boxC(o)).add(new THREE.Vector3(0,0,.4))}catch(e){}}
 })}catch(e){}}
window.kkNoise=window.kkNoise||function(t,s){return .5+.5*(Math.sin(t*.0231+s*7.3)*.4+Math.sin(t*.0517+s*3.1)*.3+Math.sin(t*.0971+s*1.9)*.2+Math.sin(t*.1733+s*5.3)*.1)};
setInterval(()=>tick(performance.now()),90);
// v2: رعشة الإضاءة كل فريم من الوقت الحقيقي
(function flk(){requestAnimationFrame(flk);if(!window.kkV2)return;try{const t=performance.now();items.forEach(o=>{const em=o.userData.em;
 if(em&&(em.f||0)>0){const k=Math.max(0,em.i*(1+em.f*(Math.sin(t*.031+o.id)*.5+Math.sin(t*.0113)*.5-.3)*(.7+.6*kkNoise(t,o.id))));meshes(o).forEach(m=>{m.material.emissiveIntensity=k});const pl=o.userData.emL;if(pl)pl.intensity=k*.8}
 const vl=o.userData.vl,pl=o.userData.vlL;if(vl&&pl&&(vl.f||0)>0)pl.intensity=Math.max(0,vl.i*(1+vl.f*(Math.sin(t*.037)*.5+Math.sin(t*.0131)*.5-.2)*(.7+.6*kkNoise(t,o.id+9))))})}catch(e){}})();
function setEm(o,p){if(!o||o.userData.light||o.userData.ch)return false;
 if(meshes(o).length===0){p=Object.assign({lt:1},p||{})}   // سطح مادته basic (فيديو/صورة): التوهج بيبان كضوء حواليه
 const em=o.userData.em=Object.assign(o.userData.em||{c:'#ffd9a0',i:1.5,f:0,lt:0},p);
 if(p.lt!==undefined||em.lt){if(em.lt){if(!o.userData.emL&&nLights()-1>=MAXL){em.lt=0;return 'cap'}const pl=ensureLight(o,'emL');pl.position.copy(boxC(o))}else killLight(o,'emL')}
 return true}
function offEm(o){const em=o.userData.em;if(!em)return;meshes(o).forEach(m=>{m.material.emissive.setHex(0);m.material.emissiveIntensity=1});killLight(o,'emL');o.userData.em=null}
// panel
const pd=document.createElement('div');pd.id='ltp';
pd.style.cssText='display:none;position:fixed;top:120px;left:8px;z-index:7;background:#161b24ee;border:1px solid #2a3550;border-radius:10px;padding:8px;flex-direction:column;gap:5px;color:#dde;font-size:13px;width:225px;max-height:70vh;overflow-y:auto';
document.body.appendChild(pd);let dr=null,msg='';
function row(lab,el){const r=document.createElement('div');r.style.cssText='display:flex;align-items:center;gap:4px;justify-content:space-between';const l=document.createElement('span');l.textContent=lab;r.append(l,el);pd.appendChild(r)}
function slider(lab,get,set,mn,mx,st){const i=document.createElement('input');i.type='range';i.min=mn;i.max=mx;i.step=st;i.value=get();i.style.width='125px';i.oninput=()=>set(+i.value);row(lab,i)}
function btn(t,fn,on){const b=document.createElement('button');b.textContent=t;if(on)b.style.background='#3d7bff';b.onclick=fn;pd.appendChild(b)}
function render(){pd.innerHTML='';
 const h=document.createElement('div');h.textContent='⠿ اسحب من هنا';h.style.cssText='background:#2a3550;border-radius:6px;text-align:center;padding:6px;font-size:11px;color:#9ab;touch-action:none;cursor:grab';
 h.onpointerdown=e=>{const r=pd.getBoundingClientRect();dr={dx:e.clientX-r.left,dy:e.clientY-r.top};h.setPointerCapture&&h.setPointerCapture(e.pointerId)};
 h.onpointermove=e=>{if(!dr)return;pd.style.left=Math.max(0,e.clientX-dr.dx)+'px';pd.style.top=Math.max(0,e.clientY-dr.dy)+'px'};h.onpointerup=()=>{dr=null};pd.appendChild(h);
 const t=document.createElement('div');t.style.cssText='display:flex;justify-content:space-between;align-items:center';t.innerHTML='<b>💡 توهج وضوء</b>';const x=document.createElement('button');x.textContent='×';x.className='px';x.onclick=()=>pd.style.display='none';t.appendChild(x);pd.appendChild(t);
 const o=sel;
 if(!o){const d=document.createElement('div');d.style.cssText='color:#9ab;font-size:12px';d.textContent='اختار مجسم أو فيديو.';pd.appendChild(d);return}
 if(o.userData.bb){const bb=o.userData.bb;let vl=o.userData.vl;
  btn(vl?'💡 ضوء من الفيديو: شغال':'💡 ضوء من الفيديو: مقفول',()=>{if(vl){o.userData.vl=null;killLight(o,'vlL')}else{if(nLights()>=MAXL){msg='الحد الأقصى '+MAXL+' مصادر ضوء. قفّل واحد الأول.'}else{o.userData.vl={i:2,f:0};msg=''}}render()},!!vl);
  if(vl){slider('الشدة',()=>vl.i,v=>vl.i=v,0,8,.1);slider('رعشة',()=>vl.f,v=>vl.f=v,0,1,.05)}}
 else if(o.userData.light||o.userData.ch){const d=document.createElement('div');d.style.cssText='color:#9ab;font-size:12px';d.textContent='اللمبة ليها بانل خاص بيها.';pd.appendChild(d);
  const gb=document.createElement('button');gb.textContent='افتح بانل المصابيح';gb.style.cssText='padding:7px;font-size:12px';
  gb.onclick=()=>{const b=document.getElementById('lkopen');if(b)b.click()};pd.appendChild(gb)}
 else{const em=o.userData.em;
  btn(em?'✨ توهج: شغال':'✨ خلّي المجسم متوهج',()=>{if(em){offEm(o)}else{setEm(o,{})}render()},!!em);
  if(em){const ci=document.createElement('input');ci.type='color';ci.value=em.c;ci.oninput=()=>{em.c=ci.value};row('لون',ci);
   slider('الشدة',()=>em.i,v=>em.i=v,0,6,.1);slider('رعشة',()=>em.f,v=>em.f=v,0,1,.05);
   btn(em.lt?'💡 بينور اللي حواليه: شغال':'💡 خليه ينور اللي حواليه',()=>{const r=setEm(o,{lt:em.lt?0:1});if(r==='cap')msg='الحد الأقصى '+MAXL+' مصادر ضوء. التوهج شغال من غير إضاءة.';else msg='';render()},!!em.lt)}}
 const n=document.createElement('div');n.style.cssText='font-size:11px;color:#9ab';n.textContent='مصادر الضوء: '+nLights()+'/'+MAXL+(msg?' · '+msg:'');pd.appendChild(n);
 const c=document.createElement('div');c.style.cssText='font-size:10px;color:#788';c.textContent='ملحوظة: ده توهج وإضاءة بنقطة ضوء، مش إضاءة غير مباشرة حقيقية (GI).';pd.appendChild(c)}
const b=document.createElement('button');b.id='ltopen';b.textContent='💡 توهج';const dl=$('del');dl.parentNode.insertBefore(b,dl);
b.onclick=()=>{if(pd.style.display==='flex')pd.style.display='none';else{msg='';render();pd.style.display='flex'}};
const _s=select;select=function(o){_s(o);if(pd.style.display==='flex')render()};
const _js=JSON.stringify;JSON.stringify=function(v,...a){if(v&&typeof v==='object'&&Array.isArray(v.items)&&v.kf!==undefined&&v.W!==undefined&&!v.EM){try{v.EM=items.filter(o=>!o.userData.glb).map(o=>o.userData.em||0)}catch(e){}}return _js.call(this,v,...a)};
const _lr=window.loadRoom;window.loadRoom=function(d){_lr(d);if(d&&d.EM){let k=0;d.items.forEach((it,i)=>{if(it.pk||it.ck)return;const o=items[k++],m=d.EM[i];if(o&&m)setEm(o,m)})}};
window.ltSetEm=setEm;window.ltOffEm=offEm;window.ltTick=tick;window.ltN=nLights;window.ltKill=killLight;
})();
;(function(){const s=document.createElement("script");s.src="models-data/md-env.js";document.body.appendChild(s)})();
