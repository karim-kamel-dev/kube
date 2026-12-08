// نجوم السما (بتظهر في البيئة المفتوحة بالليل) + زرار تشغيل/إيقاف
(function(){
const ST={on:1};window.stState=ST;
const N=1800,pos=new Float32Array(N*3),col=new Float32Array(N*3);let sd=12345;const rnd=()=>(sd=(sd*1664525+1013904223)>>>0)/4294967296;
for(let i=0;i<N;i++){const u=rnd()*2-1,t=rnd()*Math.PI*2,r=Math.sqrt(1-u*u);const y=Math.abs(u)*.98+.02;const R=84;pos[i*3]=R*r*Math.cos(t);pos[i*3+1]=R*y*(u<0?.9:1)*(u<0?1:1);pos[i*3+2]=R*r*Math.sin(t);
 const b=.55+rnd()*.45,w=rnd();col[i*3]=b*(.85+.15*w);col[i*3+1]=b*(.9+.1*w);col[i*3+2]=b}
const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));
const m=new THREE.PointsMaterial({size:2,sizeAttenuation:false,vertexColors:true,transparent:true,opacity:0,depthWrite:false,fog:false,toneMapped:false});
const pts=new THREE.Points(g,m);pts.renderOrder=-9;pts.frustumCulled=false;pts.visible=false;pts.raycast=()=>{};S.add(pts);
function upd(){const E=window.envState_||window.envState;try{
 const open=E&&E.open;const s=Math.sin(Math.PI*((E?E.h:12)-6)/12);
 let o=Math.max(0,Math.min(1,(.05-s)/.3));if(E&&E.cloud)o*=.35;
 m.opacity=o;pts.visible=!!(open&&ST.on&&o>.01);if(open)pts.position.copy(cam.position)}catch(e){}}
setInterval(upd,100);
const eb=document.getElementById('enopen'),bt=document.createElement('button');
function lab(){bt.textContent=ST.on?'⭐ نجوم: شغال':'⭐ نجوم: مقفول';bt.style.background=ST.on?'#2b6a3a':''}
bt.onclick=()=>{ST.on=ST.on?0:1;lab();upd()};lab();(eb||$('del')).parentNode.insertBefore(bt,(eb?eb.nextSibling:$('del')));
const _js=JSON.stringify;JSON.stringify=function(v,...a){if(v&&typeof v==='object'&&Array.isArray(v.items)&&v.W!==undefined&&v.ST===undefined&&!window.__opsCap){try{v.ST=ST.on}catch(e){}}return _js.call(this,v,...a)};
const _lr=window.loadRoom;window.loadRoom=function(d){const r=_lr(d);if(d&&d.ST!==undefined&&!window.__opsClone){ST.on=d.ST?1:0;lab();upd()}return r};
window.stInfo=()=>({on:ST.on,vis:pts.visible,op:m.opacity});
})();
;(function(){const s=document.createElement("script");s.src="models-data/md-pm.js";document.body.appendChild(s)})();
