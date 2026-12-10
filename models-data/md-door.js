// ===== باب العربية: بيتقص من جسم العربية ويتفتح ويتقفل بمفصلة =====
(function(){
if(typeof THREE==='undefined'||window.__doorApi)return;window.__doorApi=1;
const $=id=>document.getElementById(id);
const ACC='#38BDF8';
const D={car:null,side:'left',ang:0,target:0,mesh:{},piv:{},open:false};
const CUT={x:.50,z0:-.62,z1:.34,y0:.30,y1:1.02};
function matOfTriFactory(geo){
 const idx=geo.index?geo.index.array:null;
 const groups=(geo.groups&&geo.groups.length)?geo.groups:[{start:0,count:idx?idx.length:geo.attributes.position.count,materialIndex:0}];
 return t=>{const s=t*3;for(const g of groups){if(s>=g.start&&s<g.start+g.count)return g.materialIndex}return 0};
}
function assemble(bucket){
 const keys=[...bucket.keys()].sort((a,b)=>a-b);
 const pos=[],nor=[],uv=[],grp=[];let off=0;
 for(const k of keys){const b=bucket.get(k);
  if(!b.p.length)continue;
  pos.push(...b.p);nor.push(...b.n);uv.push(...b.u);
  const cnt=b.p.length/3;grp.push([off,cnt,k]);off+=cnt}
 if(!pos.length)return null;
 const G=new THREE.BufferGeometry();
 G.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 if(nor.length===pos.length)G.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));else G.computeVertexNormals();
 if(uv.length)G.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 for(const g of grp)G.addGroup(g[0],g[1],g[2]);
 G.computeBoundingBox();G.computeBoundingSphere();
 return G;
}
function push(bucket,mi,p,n,u){
 let b=bucket.get(mi);if(!b){b={p:[],n:[],u:[]};bucket.set(mi,b)}
 b.p.push(p[0],p[1],p[2],p[3],p[4],p[5],p[6],p[7],p[8]);
 b.n.push(n[0],n[1],n[2],n[3],n[4],n[5],n[6],n[7],n[8]);
 b.u.push(u[0],u[1],u[2],u[3],u[4],u[5]);
}
function cutCar(car){
 if(!car||!car.userData||!car.userData.car)return false;
 if(car.userData.__doors)return true;
 let body=null;car.traverse(o=>{if(o.isMesh&&o.name==='body')body=o});
 if(!body||!body.geometry)return false;
 const g0=body.geometry;
 const idx=g0.index?g0.index.array:null;
 const P=g0.attributes.position,Nn=g0.attributes.normal,U=g0.attributes.uv;
 if(!P)return false;
 const tris=(idx?idx.length:P.count)/3;
 const matOf=matOfTriFactory(g0);
 const keep=new Map(),dl=new Map(),dr=new Map();
 const vp=[[0,0,0],[0,0,0],[0,0,0]],vn=[[0,0,0],[0,0,0],[0,0,0]],vu=[[0,0],[0,0],[0,0]];
 for(let t=0;t<tris;t++){
  let cx=0,cy=0,cz=0;
  for(let k=0;k<3;k++){
   const vi=idx?idx[t*3+k]:t*3+k;
   vp[k][0]=P.getX(vi);vp[k][1]=P.getY(vi);vp[k][2]=P.getZ(vi);
   if(Nn){vn[k][0]=Nn.getX(vi);vn[k][1]=Nn.getY(vi);vn[k][2]=Nn.getZ(vi)}else{vn[k][0]=0;vn[k][1]=1;vn[k][2]=0}
   if(U){vu[k][0]=U.getX(vi);vu[k][1]=U.getY(vi)}else{vu[k][0]=0;vu[k][1]=0}
   cx+=vp[k][0]/3;cy+=vp[k][1]/3;cz+=vp[k][2]/3;
  }
  const flat=[].concat(vp[0],vp[1],vp[2]),fln=[].concat(vn[0],vn[1],vn[2]),flu=[].concat(vu[0],vu[1],vu[2]);
  const mi=matOf(t);
  const isSide=Math.abs(cx)>=CUT.x;
  const inDoor=isSide&&cz>=CUT.z0&&cz<=CUT.z1&&cy>=CUT.y0&&cy<=CUT.y1;
  if(!inDoor){push(keep,mi,flat,fln,flu);continue}
  push(cx>0?dl:dr,mi,flat,fln,flu);
 }
 const keepG=assemble(keep);
 const dlG=assemble(dl),drG=assemble(dr);
 if(!keepG||(!dlG&&!drG))return false;
 g0.dispose();
 body.geometry=keepG;
 const parent=body.parent||car;
 const sides=[[dlG,'left',1],[drG,'right',-1]];
 sides.forEach(([bg,side,sgn])=>{
  if(!bg)return;
  const piv=new THREE.Group();piv.name='door-'+side;
  piv.position.copy(body.position);piv.quaternion.copy(body.quaternion);piv.scale.copy(body.scale);
  const hinge=new THREE.Vector3(sgn*.75,.66,CUT.z1);
  piv.position.add(hinge.clone().applyQuaternion(body.quaternion).multiply(body.scale));
  const m=new THREE.Mesh(bg,body.material);
  m.castShadow=true;m.receiveShadow=true;m.position.copy(hinge).multiplyScalar(-1);
  piv.add(m);parent.add(piv);
  D.mesh[side]=m;D.piv[side]=piv;
 });
 car.userData.__doors=1;
 return true;
}
// دوران الباب: موجب = يفتح لبرّه
function setAng(side,a){
 const piv=D.piv[side];if(!piv)return;
 piv.rotation.y=a*(side==='left'?1:-1);
}
function open(side,deg){
 side=side||D.side;if(!D.piv[side])return false;
 D.open=true;D.side=side;D.target=(deg==null?68:deg)*Math.PI/180*(side==='left'?1:-1);
 return true;
}
function close(side){
 side=side||D.side;if(!D.piv[side])return false;
 D.open=false;D.side=side;D.target=0;return true;
}
function step(dt){
 let mv=0;
 for(const side of ['left','right']){
  const piv=D.piv[side];if(!piv)continue;
  const want=(D.side===side?D.target:0);
  if(Math.abs(piv.rotation.y-want)<.001){piv.rotation.y=want;continue}
  piv.rotation.y+=(want-piv.rotation.y)*Math.min(1,dt*7);mv=1;
 }
 if(mv)D.mv=1;else if(D.mv){D.mv=0;refresh()}
}
// كل عربية جديدة تتقص أوتوماتيك
setInterval(()=>{
 if(typeof items==='undefined')return;
 for(const o of items){if(o&&o.userData&&o.userData.car&&!o.userData.__doors){try{cutCar(o)}catch(e){}}}
},800);
function pickCar(){
 const s=(typeof sel!=='undefined')?sel:null;
 if(s&&s.userData&&s.userData.car)return s;
 const l=(typeof items!=='undefined')?items.filter(o=>o.userData&&o.userData.car):[];
 return l[0]||null;
}
function refresh(){
 const c=pickCar();D.car=c;
 st.textContent=c?('العربية: '+(c.userData.name||c.userData.car)):'مفيش عربية في المشهد';
 const on=!!(c&&c.userData.__doors);
 [['left','باب شمال'],['right','باب يمين']].forEach(([side,label])=>{
  const b=btnOf[side];if(!b)return;
  b.disabled=!on;
  b.textContent=label+(on?' · '+(Math.abs(D.piv[side]?D.piv[side].rotation.y:0)>.15?'مفتوح':'مقفول'):'');
 });
 sl.disabled=!on;
}
// ---------- واجهة ----------
const pd=document.createElement('div');pd.id='kk-door';
pd.style.cssText='display:none;position:fixed;left:8px;right:8px;bottom:96px;z-index:8;background:#161b24f7;border:1px solid #2a3550;border-radius:12px;padding:10px;flex-direction:column;gap:8px;color:#dde;font-size:13px';
const hd=document.createElement('div');hd.style.cssText='display:flex;align-items:center;gap:8px';
const ti=document.createElement('b');ti.textContent='باب العربية';ti.style.cssText='font-size:14px';
const st=document.createElement('span');st.style.cssText='font-size:10.5px;color:#9ab';
const xx=document.createElement('button');xx.textContent='×';xx.style.cssText='margin-inline-start:auto;font-size:16px;padding:1px 10px';
xx.onclick=()=>pd.style.display='none';
hd.append(ti,st,xx);pd.appendChild(hd);
const row=document.createElement('div');row.style.cssText='display:flex;gap:6px';
const btnOf={};
[['left','باب شمال'],['right','باب يمين']].forEach(([side,label])=>{
 const b=document.createElement('button');b.textContent=label;b.style.cssText='flex:1;padding:10px;font-size:12px;border-radius:8px';
 b.onclick=()=>{const p=D.piv[side];if(!p)return;if(Math.abs(p.rotation.y)>.15){close(side)}else{open(side,+sl.value)}refresh()};
 btnOf[side]=b;row.appendChild(b);
});
pd.appendChild(row);
const r2=document.createElement('div');r2.style.cssText='display:flex;align-items:center;gap:8px;font-size:11px;color:#9ab';
const sl=document.createElement('input');sl.type='range';sl.min='10';sl.max='85';sl.value='68';sl.style.cssText='flex:1';
const sv=document.createElement('span');sv.textContent='٦٨°';sl.oninput=()=>{sv.textContent=sl.value+'°';if(D.open)D.target=(+sl.value)*Math.PI/180*(D.side==='left'?1:-1)};
r2.append(document.createTextNode('زاوية الفتح'),sl,sv);pd.appendChild(r2);
const nt=document.createElement('div');nt.style.cssText='font-size:10.5px;color:#788';nt.textContent='الباب بيتقص من جسم العربية وبيتحرك بمفصلة عند الحرف الأمامي. لو العربية اتشوهت في صدمة، الباب بيفضل سليم.';
pd.appendChild(nt);
document.body.appendChild(pd);
const bt=document.createElement('button');bt.textContent='باب العربية';
const ref=$('cpadd');
if(ref&&ref.parentNode&&ref.parentNode.parentNode)ref.parentNode.parentNode.insertBefore(bt,ref.parentNode);
else{const dl=$('del');if(dl&&dl.parentNode)dl.parentNode.insertBefore(bt,dl);else document.body.appendChild(bt)}
bt.onclick=()=>{const c=pickCar();if(c)cutCar(c);refresh();pd.style.display='flex'};
// ربط بحلقة الرسم
(function hook(){
 const up=window.updCam;
 let last=performance.now();
 const tick=()=>{const now=performance.now();const dt=Math.min(.05,(now-last)/1000);last=now;try{step(dt)}catch(e){}requestAnimationFrame(tick)};
 requestAnimationFrame(tick);
})();
window.doorApi={open,close,setAng,cutCar,pick:pickCar,D,refresh};
})();
