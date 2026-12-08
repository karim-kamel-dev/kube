// ===== تكسير إزاز العربية: بتفصل مثلثات الزجاج اللي حوالين الضربة وتكسّرها شظايا =====
(function(){
if(typeof THREE==='undefined'||window.glassBreak)return;
function assemble(bucket){
 const keys=[...bucket.keys()].sort((a,b)=>a-b);
 const pos=[],nor=[],uv=[],grp=[];let off=0;
 for(const k of keys){const b=bucket.get(k);if(!b.p.length)continue;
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
function bucketPush(m,b,mi,p,n,u){
 let q=m.get(mi);if(!q){q={p:[],n:[],u:[]};m.set(mi,q)}
 q.p.push(p[0],p[1],p[2],p[3],p[4],p[5],p[6],p[7],p[8]);
 q.n.push(n[0],n[1],n[2],n[3],n[4],n[5],n[6],n[7],n[8]);
 q.u.push(u[0],u[1],u[2],u[3],u[4],u[5]);
}
function isGlassMesh(o){
 if(!o||!o.isMesh||!o.geometry)return false;
 const ms=Array.isArray(o.material)?o.material:[o.material];
 return ms.some(m=>m&&((m.transparent&&(m.opacity===undefined||m.opacity<.9))||/glass|زجاج/i.test(m.name||'')));
}
// شظايا من هندسة الإزاز نفسه (ميش لوحده زي GLB): مش بنعتمد على fxBreak
window.glassShatter=function(mesh,hitPt,K){
 K=K||14;
 if(!mesh||!mesh.isMesh||!mesh.geometry)return 0;
 mesh.updateMatrixWorld(true);
 const src=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
 src.applyMatrix4(mesh.matrixWorld);
 const P=src.attributes.position,Nn=src.attributes.normal,U=src.attributes.uv,tri=P?P.count/3:0;
 if(!P||!tri)return 0;
 const bb=new THREE.Box3().setFromObject(mesh),sz=bb.getSize(new THREE.Vector3());
 const seeds=[];for(let i=0;i<K;i++)seeds.push(new THREE.Vector3(bb.min.x+Math.random()*sz.x,bb.min.y+Math.random()*sz.y,bb.min.z+Math.random()*sz.z));
 const grp=new Map(),v=new THREE.Vector3();
 for(let t=0;t<tri;t++){v.set(0,0,0);for(let k=0;k<3;k++){v.x+=P.getX(t*3+k)/3;v.y+=P.getY(t*3+k)/3;v.z+=P.getZ(t*3+k)/3}
  let bi=0,bd=1e9;for(let s=0;s<K;s++){const d=v.distanceToSquared(seeds[s]);if(d<bd){bd=d;bi=s}}
  (grp.get(bi)||grp.set(bi,[]).get(bi)).push(t)}
 const FXo=window.fxState,par=window.fxRoot||S;
 if(FXo&&FXo.shards&&FXo.shards.length){try{if(window.fxRestore)window.fxRestore()}catch(e){}}
 const out=[],hp=hitPt?hitPt.clone():bb.getCenter(new THREE.Vector3());
 grp.forEach(ts=>{
  const n=ts.length*3,pa=new Float32Array(n*3),na=Nn?new Float32Array(n*3):null,ua=U?new Float32Array(n*2):null;let cx=0,cy=0,cz=0;
  ts.forEach((t,j)=>{for(let k=0;k<3;k++){const s=t*3+k,d=j*3+k;pa[d*3]=P.getX(s);pa[d*3+1]=P.getY(s);pa[d*3+2]=P.getZ(s);cx+=pa[d*3];cy+=pa[d*3+1];cz+=pa[d*3+2];
   if(na){na[d*3]=Nn.getX(s);na[d*3+1]=Nn.getY(s);na[d*3+2]=Nn.getZ(s)}if(ua){ua[d*2]=U.getX(s);ua[d*2+1]=U.getY(s)}}});
  cx/=n;cy/=n;cz/=n;for(let i=0;i<n;i++){pa[i*3]-=cx;pa[i*3+1]-=cy;pa[i*3+2]-=cz}
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(pa,3));if(na)sg.setAttribute('normal',new THREE.BufferAttribute(na,3));else sg.computeVertexNormals();if(ua)sg.setAttribute('uv',new THREE.BufferAttribute(ua,2));sg.computeBoundingSphere();
  const mat=Array.isArray(mesh.material)?mesh.material[0]:mesh.material;
  const sm=new THREE.Mesh(sg,mat);sm.position.set(cx,cy,cz);sm.castShadow=false;par.add(sm);
  const d=new THREE.Vector3(cx,cy,cz).sub(hp);const L=Math.max(.05,d.length());d.divideScalar(L);
  const vv=d.multiplyScalar(1.1+Math.random()*1.4);vv.y+=1.0+Math.random()*1.2;
  out.push({m:sm,r:Math.max(.01,sg.boundingSphere.radius*.6),v:vv,w:new THREE.Vector3((Math.random()-.5)*12,(Math.random()-.5)*12,(Math.random()-.5)*12),rest:0});
 });
 if(!out.length)return 0;
 mesh.visible=false;
 if(FXo){FXo.shards=out;FXo.broken=mesh;FXo.t=0}
 return out.length;
};
window.glassBreak=function(car,hit){
 if(!car||!hit||!hit.point)return false;
 let body=null;car.traverse(o=>{if(o.isMesh&&o.name==='body')body=o});
 let mo=hit.object;
 // رد فعل الرصاصة بيبعت النقطة بس من غير الميش: نلاقي ميش الزجاج الأقرب للنقطة
 if(!mo||!mo.isMesh||mo===body||!isGlassMesh(mo)){
  let best=null,bd=1e9;
  car.traverse(o=>{if(!o.isMesh||o===body||!isGlassMesh(o))return;const b=new THREE.Box3().setFromObject(o),d=b.distanceToPoint(hit.point);if(d<bd){bd=d;best=o}});
  if(best&&bd<1.0)mo=best;else mo=null;
 }
 // زجاج في ميش لوحده (زي GLB مستورد): نكسّر الميش ده بالظبط مش العربية
 if(mo&&mo.isMesh&&mo!==body&&isGlassMesh(mo)){
  const n=window.glassShatter(mo,hit.point,14);
  if(n)return n;
 }
 if(!body||!Array.isArray(body.material)){
  return false;
 }
 const g=body.geometry,idx=g.index?g.index.array:null;
 const P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv;
 if(!P)return false;
 const groups=(g.groups&&g.groups.length)?g.groups:[{start:0,count:idx?idx.length:P.count,materialIndex:0}];
 const matOf=t=>{const s=t*3;for(const gr of groups){if(s>=gr.start&&s<gr.start+gr.count)return gr.materialIndex}return 0};
 body.updateMatrixWorld(true);
 const loc=hit.point.clone();body.worldToLocal(loc);
 const R=.6;
 const tris=(idx?idx.length:P.count)/3;
 const keep=new Map(),hitB=new Map();
 const vp=[[0,0,0],[0,0,0],[0,0,0]],vn=[[0,0,0],[0,0,0],[0,0,0]],vu=[[0,0],[0,0],[0,0]];
 let nHit=0;
 for(let t=0;t<tris;t++){
  let cx=0,cy=0,cz=0;
  for(let k=0;k<3;k++){
   const vi=idx?idx[t*3+k]:t*3+k;
   vp[k][0]=P.getX(vi);vp[k][1]=P.getY(vi);vp[k][2]=P.getZ(vi);
   if(N){vn[k][0]=N.getX(vi);vn[k][1]=N.getY(vi);vn[k][2]=N.getZ(vi)}else{vn[k][0]=0;vn[k][1]=1;vn[k][2]=0}
   if(U){vu[k][0]=U.getX(vi);vu[k][1]=U.getY(vi)}else{vu[k][0]=0;vu[k][1]=0}
   cx+=vp[k][0]/3;cy+=vp[k][1]/3;cz+=vp[k][2]/3;
  }
  const mi=matOf(t);
  const flat=[].concat(vp[0],vp[1],vp[2]),fln=[].concat(vn[0],vn[1],vn[2]),flu=[].concat(vu[0],vu[1],vu[2]);
  const near=Math.hypot(cx-loc.x,cy-loc.y,cz-loc.z)<=R;
  if(mi===1&&near){bucketPush(hitB,0,mi,flat,fln,flu);nHit++}
  else bucketPush(keep,0,mi,flat,fln,flu);
 }
 if(!nHit)return false;
 const keepG=assemble(keep),hitG=assemble(hitB);
 if(!keepG||!hitG)return false;
 body.geometry=keepG;
 const tmp=new THREE.Mesh(hitG,body.material);
 tmp.position.copy(body.position);tmp.quaternion.copy(body.quaternion);tmp.scale.copy(body.scale);
 tmp.castShadow=false;tmp.receiveShadow=false;
 (body.parent||car).add(tmp);
 const prev=(typeof sel!=='undefined')?sel:null;
 try{if(typeof select==='function')select(tmp)}catch(e){}
 try{sel=tmp}catch(e){}
 try{if(window.fxBreak)window.fxBreak()}catch(e){}
 try{sel=null;if(typeof select==='function'&&prev&&prev.parent)select(prev)}catch(e){}
 return nHit;
};
})();

window.markAsCar=function(o){
 if(!o)return 'مفيش مجسم';
 let big=null,bigV=0;
 o.traverse(m=>{if(!m.isMesh||!m.geometry)return;const b=new THREE.Box3().setFromObject(m),s=b.getSize(new THREE.Vector3());const v=s.x*s.y*s.z;if(v>bigV){bigV=v;big=m}});
 let body=null;o.traverse(m=>{if(m.isMesh&&m.name==='body')body=m});
 if(!body&&big)big.name='body';
 o.userData.car=o.userData.car||('glb-'+(o.userData.name||'car'));
 if(!o.userData.name)o.userData.name='🚗 عربية';
 if(!o.userData.sc)o.userData.sc=1;
 return 'ok'+(body?'':' (سمّيت أكبر جسم)');
};

// زرار «علّمها عربية» للمجسمات المستوردة
(function(){
 if(window.__carMarkBtn)return;window.__carMarkBtn=1;
 const dl=document.getElementById('del');
 const b=document.createElement('button');b.textContent='علّمها عربية';
 b.title='يعلّم المجسم المستورد إنه عربية عشان الخبطة وتكسير الإزاز يشتغلوا عليه';
 (dl?dl.parentNode:document.body).insertBefore(b,dl||null);
 b.onclick=()=>{
  const o=(typeof sel!=='undefined')?sel:null;
  if(!o||!o.userData){alert('اختار مجسم الأول');return}
  const r=window.markAsCar(o);
  try{if(typeof select==='function')select(o)}catch(e){}
  alert('اتعلمت عربية: '+(o.userData.name||'')+'\n'+r);
 };
})();
