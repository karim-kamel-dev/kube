// v2 only: Blender-style navigation gizmo in the top right corner. Its axes follow the camera live; tap an axis to snap the view.
(function(){
if(window.navApi||typeof cam==='undefined'||typeof THREE==='undefined')return;
const W=80,C=W/2,R=29,NS='http://www.w3.org/2000/svg';
const el=document.createElement('div');el.id='rs-nav';
const svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox','0 0 '+W+' '+W);svg.setAttribute('width',String(W));svg.setAttribute('height',String(W));el.appendChild(svg);
const AX=[{k:'X',v:new THREE.Vector3(1,0,0),c:'#e05a5a',n:'X'},{k:'Y',v:new THREE.Vector3(0,1,0),c:'#7ec24a',n:'Y'},{k:'Z',v:new THREE.Vector3(0,0,1),c:'#5b9bf0',n:'Z'}];
const items=[];
function snap(d){
 const y=Math.atan2(d.x,d.z),p=Math.max(-1.5533,Math.min(1.5533,Math.asin(Math.max(-1,Math.min(1,d.y)))));
 try{yaw=y;pit=p}catch(e){}
 try{if(typeof FC!=='undefined'&&FC&&FC.on){FC.yaw=y;FC.pit=p;FC.roll=0;FC.lim=null}}catch(e){}
 try{if(typeof updCam==='function')updCam()}catch(e){}
 try{if(typeof draw==='function')draw()}catch(e){}
 try{if(window.viewApi&&viewApi.refresh)viewApi.refresh()}catch(e){}
}
AX.forEach(a=>{[1,-1].forEach(s=>{
 const g=document.createElementNS(NS,'g');g.style.cursor='pointer';
 const ln=document.createElementNS(NS,'line');ln.setAttribute('stroke',a.c);ln.setAttribute('stroke-width','2');ln.setAttribute('stroke-linecap','round');
 const ci=document.createElementNS(NS,'circle');ci.setAttribute('r',String(s>0?8.5:7));ci.setAttribute('fill',s>0?a.c:'none');ci.setAttribute('stroke',a.c);ci.setAttribute('stroke-width','2');
 const tx=document.createElementNS(NS,'text');tx.textContent=s>0?a.n:'';tx.setAttribute('text-anchor','middle');tx.setAttribute('dominant-baseline','central');tx.setAttribute('font-size','10.5');tx.setAttribute('font-weight','700');tx.setAttribute('fill','#0b0c0e');tx.style.pointerEvents='none';
 const ht=document.createElementNS(NS,'circle');ht.setAttribute('r','15');ht.setAttribute('fill','rgba(0,0,0,0)');
 g.append(ln,ci,tx,ht);svg.appendChild(g);
 const it={g,ln,ci,dir:a.v.clone().multiplyScalar(s),p:new THREE.Vector3()};items.push(it);
 ht.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();snap(it.dir)},true);
 ci.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();snap(it.dir)},true);
})});
const q=new THREE.Quaternion();
function upd(){
 q.copy(cam.quaternion).invert();
 items.forEach(it=>{it.p.copy(it.dir).applyQuaternion(q);const x=C+it.p.x*R,y=C-it.p.y*R;
  it.ln.setAttribute('x1',C);it.ln.setAttribute('y1',C);it.ln.setAttribute('x2',x);it.ln.setAttribute('y2',y);
  it.ci.setAttribute('cx',x);it.ci.setAttribute('cy',y);
  const tx=it.g.querySelector('text');tx.setAttribute('x',x);tx.setAttribute('y',y);
  it.g.style.opacity=it.p.z>.15?1:(it.p.z>-.15?.85:.6);
  it.g.style.display=it.p.z<-.6?'none':''});
 items.slice().sort((a,b)=>a.p.z-b.p.z).forEach(it=>svg.appendChild(it.g));
 place();
}
let stripEl=document.getElementById('rs-vm');
function place(){const r=stripEl?stripEl.getBoundingClientRect():null;const top=Math.round(r&&r.height?r.bottom+6:142);
 el.style.top=top+'px';
 const sh=document.getElementById('rs-sheet');const st=sh?sh.getBoundingClientRect().top:innerHeight;
 el.style.display=st<top+W-8?'none':''}
function watchStrip(){if(stripEl)return;const e=document.getElementById('rs-vm');if(!e)return;stripEl=e;if(window.ResizeObserver)new ResizeObserver(place).observe(e);place()}
const st=document.createElement('style');
st.textContent='#rs-nav{position:fixed;right:6px;top:142px;width:'+W+'px;height:'+W+'px;z-index:76;pointer-events:auto;touch-action:none;filter:drop-shadow(0 2px 6px rgba(0,0,0,.5));opacity:.92}#rs-nav svg{display:block}';
document.head.appendChild(st);document.body.appendChild(el);
if(stripEl&&window.ResizeObserver)new ResizeObserver(place).observe(stripEl);addEventListener('resize',place);place();setInterval(watchStrip,150);
let last=0;function tick(t){if(t-last>45){last=t;upd()}requestAnimationFrame(tick)}requestAnimationFrame(tick);
window.navApi={snap:(k,s)=>{const a=AX.find(x=>x.k===k);if(a)snap(a.v.clone().multiplyScalar(s||1))},update:upd};
})();
