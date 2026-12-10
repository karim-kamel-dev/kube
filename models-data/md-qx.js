// ===== مودلينج+: mirror، دمج، اختيار حلقة، سناب =====
(function(){
"use strict";
const $=id=>document.getElementById(id);
const AXN=['x','y','z'];
const cen=q=>{const c=new THREE.Vector3();q.v.forEach(p=>c.add(p));return c.multiplyScalar(.25)};
window.QX={
 mir(Q,op,uidc,vkey,qn){const a=op.a|0,s=op.s<0?-1:1,A=AXN[a];
  const keep=[],add=[];
  for(const q of Q){if(!q.alive){keep.push(q);continue}const c=cen(q)[A]*s;
   if(c<-1e-4)continue;keep.push(q);
   if(c>1e-4){const vs=[q.v[3],q.v[2],q.v[1],q.v[0]].map(p=>{const n=p.clone();n[A]=-n[A];return n});
    const m={uid:uidc.v++,f:q.f,nrm:null,v:vs,alive:true,cap:false};m.nrm=qn(vs);add.push(m)}}
  Q.length=0;keep.forEach(q=>Q.push(q));add.forEach(q=>Q.push(q))},
 mrg(Q,op,uidc,vkey){const keys=new Set();
  for(const [uid,k] of op.pts){const q=Q.find(x=>x.uid===uid);if(q)keys.add(vkey(q.v[k]))}
  if(keys.size<2)return;const objs=new Set();const c=new THREE.Vector3();let n=0;
  for(const q of Q)for(const p of q.v)if(keys.has(vkey(p))&&!objs.has(p)){objs.add(p);c.add(p);n++}
  if(!n)return;c.multiplyScalar(1/n);objs.forEach(p=>p.copy(c));QX._degen(Q,vkey)},
 mbd(Q,op,uidc,vkey){const d=op.d||.02,mp=new Map();
  for(const q of Q)if(q.alive)for(const p of q.v){const k=vkey(p);if(!mp.has(k))mp.set(k,{p:p.clone(),list:[]});mp.get(k).list.push(p)}
  const ks=[...mp.keys()],par=ks.map((_,i)=>i),f=i=>par[i]===i?i:(par[i]=f(par[i]));
  for(let i=0;i<ks.length;i++)for(let j=i+1;j<ks.length;j++)if(mp.get(ks[i]).p.distanceTo(mp.get(ks[j]).p)<d)par[f(j)]=f(i);
  const cl=new Map();ks.forEach((k,i)=>{const r=f(i);if(!cl.has(r))cl.set(r,[]);cl.get(r).push(k)});
  cl.forEach(g=>{if(g.length<2)return;const c=new THREE.Vector3();g.forEach(k=>c.add(mp.get(k).p));c.multiplyScalar(1/g.length);g.forEach(k=>mp.get(k).list.forEach(p=>p.copy(c)))});
  QX._degen(Q,vkey)},

 sd(Q,op,uidc,vkey,qn){const al=Q.filter(q=>q.alive);if(!al.length||al.length*4>9000)return;
  const V=new Map(),E=new Map(),FP=new Map();
  const vv=p=>{const k=vkey(p);let o=V.get(k);if(!o){o={p:p.clone(),f:[],e:new Set()};V.set(k,o)}return o};
  const ekk=(a,b)=>{const x=vkey(a),y=vkey(b);return x<y?x+'|'+y:y+'|'+x};
  al.forEach(q=>{const c=new THREE.Vector3();q.v.forEach(p=>c.add(p));FP.set(q,c.multiplyScalar(.25))});
  al.forEach(q=>{for(let k=0;k<4;k++){const a=q.v[k],b=q.v[(k+1)%4],key=ekk(a,b);let e=E.get(key);if(!e){e={a:a.clone(),b:b.clone(),f:[]};E.set(key,e)}e.f.push(q);
   const va=vv(a),vb=vv(b);va.e.add(key);vb.e.add(key);va.f.push(q)}});
  const EP=new Map();E.forEach((e,key)=>{const m=e.a.clone().add(e.b).multiplyScalar(.5);
   if(e.f.length===2){EP.set(key,e.a.clone().add(e.b).add(FP.get(e.f[0])).add(FP.get(e.f[1])).multiplyScalar(.25))}else EP.set(key,m);e.m=m});
  const NP=new Map();V.forEach((o,key)=>{const n=o.f.length;const es=[...o.e].map(k=>E.get(k));
   const bnd=es.filter(e=>e.f.length!==2);
   if(bnd.length>=2||n<3&&bnd.length){const R=new THREE.Vector3();bnd.forEach(e=>R.add(e.m));R.multiplyScalar(1/bnd.length);NP.set(key,o.p.clone().multiplyScalar(.5).add(R.multiplyScalar(.5)));return}
   const F=new THREE.Vector3();o.f.forEach(q=>F.add(FP.get(q)));F.multiplyScalar(1/n);
   const R=new THREE.Vector3();es.forEach(e=>R.add(e.m));R.multiplyScalar(1/es.length);
   NP.set(key,F.add(R.multiplyScalar(2)).add(o.p.clone().multiplyScalar(n-3)).multiplyScalar(1/n))});
  const out=[];
  al.forEach(q=>{const fp=FP.get(q);for(let k=0;k<4;k++){const a=q.v[k],b=q.v[(k+1)%4],pz=q.v[(k+3)%4];
   const vs=[NP.get(vkey(a)).clone(),EP.get(ekk(a,b)).clone(),fp.clone(),EP.get(ekk(pz,a)).clone()];
   const m={uid:uidc.v++,f:q.f,nrm:null,v:vs,alive:true,cap:false};m.nrm=qn(vs);out.push(m)}});
  Q.length=0;out.forEach(q=>Q.push(q))},
 cut(Q,op,uidc,vkey,qn){const A=AXN[op.a|0],c=op.c,eps=1e-5,add=[];
  for(const q of Q.slice()){if(!q.alive)continue;if(op.u&&!op.u.includes(q.uid))continue;
   const d=q.v.map(p=>p[A]-c),cr=[];for(let k=0;k<4;k++){if((d[k]>eps&&d[(k+1)%4]<-eps)||(d[k]<-eps&&d[(k+1)%4]>eps))cr.push(k)}
   if(cr.length!==2||(cr[0]+2)%4!==cr[1])continue;
   const k0=cr[0],k1=cr[1],v=i=>q.v[(i+4)%4];
   const t0=d[k0]/(d[k0]-d[(k0+1)%4]),t1=d[k1]/(d[k1]-d[(k1+1)%4]);
   const P0=v(k0).clone().lerp(v(k0+1),t0),P1=v(k1).clone().lerp(v(k1+1),t1);P0[A]=c;P1[A]=c;
   q.alive=false;
   const a=[P0,v(k0+1).clone(),v(k0+2).clone(),P1],b=[v(k0).clone(),P0.clone(),P1.clone(),v(k0+3).clone()];
   [a,b].forEach(vs=>{const m={uid:uidc.v++,f:q.f,nrm:null,v:vs,alive:true,cap:false};m.nrm=qn(vs);add.push(m)})}
  add.forEach(q=>Q.push(q))},
 join(Q,op,uidc,vkey,qn){(op.m||[]).forEach(a=>{const vs=[0,1,2,3].map(i=>new THREE.Vector3(a[i*3],a[i*3+1],a[i*3+2]));const m={uid:uidc.v++,f:6,nrm:null,v:vs,alive:true,cap:false};m.nrm=qn(vs);Q.push(m)})},
 _degen(Q,vkey){for(const q of Q){if(!q.alive)continue;const s=new Set(q.v.map(vkey));if(s.size<3)q.alive=false}}
};
window.qPrep=(Q,moved,op)=>{const base=[...moved].map(p=>p.clone()),R=op.pr,W=[],seen=new Set();
 for(const q of Q)for(const p of q.v){if(moved.has(p)||seen.has(p))continue;seen.add(p);let d=1e9;for(const b of base){const e=p.distanceTo(b);if(e<d)d=e;}
  if(d<R){const t=d/R;W.push([p,(1-t*t)*(1-t*t)])}}
 return()=>{const v=new THREE.Vector3(op.v[0],op.v[1],op.v[2]);W.forEach(([p,w])=>p.addScaledVector(v,w))}};
// ---------- اختيار حلقة ----------
const ek=(q,k)=>{const a=vkey(q.v[k]),b=vkey(q.v[(k+1)%4]);return a<b?a+'|'+b:b+'|'+a};
function vkey(p){return Math.round(p.x*1e3)+','+Math.round(p.y*1e3)+','+Math.round(p.z*1e3)}
function edgeMap(Q){const em=new Map();Q.forEach(q=>{if(!q.alive)return;for(let k=0;k<4;k++){const key=ek(q,k);if(!em.has(key))em.set(key,[]);em.get(key).push({q,k})}});return em}
function selEdges(G,Q){const qe=G.userData.qed,out=[];const pts=qe.vsel;
 for(let i=0;i+1<pts.length;i+=2){const q0=Q.find(x=>x.uid===pts[i][0]),q1=Q.find(x=>x.uid===pts[i+1][0]);if(!q0||!q1)continue;
  const a=vkey(q0.v[pts[i][1]]),b=vkey(q1.v[pts[i+1][1]]);out.push(a<b?a+'|'+b:b+'|'+a)}return out}
function loopFrom(em,start){const res=new Set([start]);
 const vE=new Map();em.forEach((l,key)=>{key.split('|').forEach(v=>{if(!vE.has(v))vE.set(v,new Set());vE.get(v).add(key)})});
 const quadsOf=key=>new Set((em.get(key)||[]).map(x=>x.q));
 for(const dir of [0,1]){let cur=start,v=start.split('|')[dir];
  for(let g=0;g<500;g++){const E=vE.get(v);if(!E||E.size!==4)break;const fq=quadsOf(cur);
   let nx=null;E.forEach(e=>{if(e===cur)return;const qs=quadsOf(e);let share=false;qs.forEach(q=>{if(fq.has(q))share=true});if(!share)nx=e});
   if(!nx||res.has(nx))break;res.add(nx);const ends=nx.split('|');v=ends[0]===v?ends[1]:ends[0];cur=nx}}
 return res}
function ringFrom(em,start){const res=new Set([start]);
 for(const {q,k} of em.get(start)||[]){let cq=q,ck=k;const seen=new Set([q]);
  for(let g=0;g<500;g++){const key=ek(cq,(ck+2)%4);res.add(key);const o=(em.get(key)||[]).filter(x=>x.q!==cq);if(o.length!==1||seen.has(o[0].q))break;seen.add(o[0].q);cq=o[0].q;ck=o[0].k}}
 return res}
function setEdgeSel(G,em,keys){const qe=G.userData.qed;qe.vsel=[];keys.forEach(key=>{const e=em.get(key)[0];qe.vsel.push([e.q.uid,e.k],[e.q.uid,(e.k+1)%4])})}
function doEdge(kind){const G=sel;if(!G||!G.userData.qed){return}
 const qe=G.userData.qed,Q=quadsFromOps(qe.ops);const ed=selEdges(G,Q);if(!ed.length){msg('اختار حافة الأول (نمط حافة)');return}
 const em=edgeMap(Q),all=new Set();ed.forEach(e=>{if(!em.has(e))return;(kind==='loop'?loopFrom(em,e):ringFrom(em,e)).forEach(x=>all.add(x))});
 setEdgeSel(G,em,all);qedRebuild(G);qedUIv();msg('اتحدد '+all.size+' حافة')}
function doRow(dir){const G=sel;if(!G||!G.userData.qed)return;const qe=G.userData.qed;if(!qe.sel.size){msg('اختار فيس الأول');return}
 const Q=quadsFromOps(qe.ops),em=edgeMap(Q),res=new Set(qe.sel);
 for(const uid of [...qe.sel]){const q0=Q.find(x=>x.uid===uid);if(!q0||!q0.alive)continue;
  for(const ex0 of(dir==='u'?[1,3]:[0,2])){let q=q0,ex=ex0;const seen=new Set([q]);
   for(let g=0;g<500;g++){const o=(em.get(ek(q,ex))||[]).filter(x=>x.q!==q);if(o.length!==1||seen.has(o[0].q))break;q=o[0].q;seen.add(q);res.add(q.uid);ex=(o[0].k+2)%4}}}
 qe.sel=new Set(res);qedRebuild(G);qedUIv();msg('اتحدد '+res.size+' فيس')}
// ---------- أوامر ----------
function cur(){return sel&&sel.userData.qed?sel.userData.qed:null}
function pushX(op){const G=sel,qe=cur();if(!qe)return;qe.ops.push(Object.assign({t:'x'},op));qe.sel.clear();qe.vsel=[];qedRebuild(G);qedUIv()}
function doMerge(){const qe=cur();if(!qe)return;const Q=quadsFromOps(qe.ops);const n=new Set(qe.vsel.map(([u,k])=>{const q=Q.find(x=>x.uid===u);return q?vkey(q.v[k]):''})).size;
 if(n<2){msg('اختار رأسين أو أكتر (نمط رأس/حافة)');return}pushX({k:'mrg',pts:qe.vsel.map(x=>[x[0],x[1]])});msg('اتدمج '+n+' رأس')}
// ---------- بانل ----------
const pd=document.createElement('div');pd.id='qxp';
pd.style.cssText='display:none;position:fixed;top:130px;left:250px;z-index:9200;background:#161b24ee;border:1px solid #2a3550;border-radius:10px;padding:8px;flex-direction:column;gap:5px;color:#dde;font-size:13px;width:232px;max-height:70vh;overflow-y:auto';
document.body.appendChild(pd);let dr=null,mside=1,mdist=.03,info;
const B=(t,f)=>{const b=document.createElement('button');b.textContent=t;b.onclick=f;b.style.cssText='min-height:38px;flex:1 1 60px';return b};
const row=(...a)=>{const r=document.createElement('div');r.style.cssText='display:flex;gap:4px;flex-wrap:wrap;align-items:center';a.forEach(x=>r.appendChild(x));return r};
const lab=t=>{const d=document.createElement('div');d.textContent=t;d.style.cssText='font-size:11px;color:#9ab';return d};
// ---------- حالة اللوحة: كل زرار بيعرف محتاج ايه ----------
let EN=[],stat=null;
function qxEnv(){
 const G=(typeof sel!=='undefined'&&sel&&sel.userData&&sel.userData.qed)?sel:null;
 const qe=G?G.userData.qed:null;
 const nf=qe?qe.sel.size:0;
 const nv=qe?Math.floor(qe.vsel.length/2):0;
 let many=0;try{many=(typeof opsGroup==='function'?opsGroup():[]).filter(o=>o.userData&&o.userData.qed).length}catch(e){}
 return {G,qe,nf,nv,many,ed:!!window.__edOn,name:G?(G.userData.name||'شكل'):''};
}
function qxRefresh(){
 if(!pd||pd.style.display==='none')return;
 const e=qxEnv();
 EN.forEach(x=>{const ok=x.needs(e);x.el.disabled=!ok;x.el.style.opacity=ok?'1':'.38';x.el.style.pointerEvents=ok?'auto':'none'});
 if(stat){
  if(e.ed)stat.textContent='انت جوه وضع التعديل. اللوحة دي بتشتغل على مجسمات «شكل» بس — لتعديل الغرفة والموديلات استخدم البار اللي تحت.';
  else if(!e.G)stat.textContent='مفيش مجسم «شكل» مختار، فكل اللوحة مقفولة. اختار شكل من إضافة > أشكال.';
  else stat.textContent='شغالة على: '+e.name+' — فيسات مختارة: '+e.nf+' / ضلوع مختارة: '+e.nv;
  stat.style.color=(e.G&&!e.ed)?'#9fd8ff':'#ffc98a';
 }
}
function build(){EN=[];
 pd.innerHTML='';
 const h=document.createElement('div');h.textContent='⠿ اسحب من هنا';h.className='qxgrab';h.style.cssText='background:#2a3550;border-radius:6px;text-align:center;padding:6px;font-size:11px;color:#9ab;touch-action:none;cursor:grab';
 h.onpointerdown=e=>{const r=pd.getBoundingClientRect();dr={dx:e.clientX-r.left,dy:e.clientY-r.top};h.setPointerCapture&&h.setPointerCapture(e.pointerId)};
 h.onpointermove=e=>{if(!dr)return;pd.style.left=Math.max(0,e.clientX-dr.dx)+'px';pd.style.top=Math.max(0,e.clientY-dr.dy)+'px'};h.onpointerup=()=>{dr=null};pd.appendChild(h);
 const t=document.createElement('div');t.style.cssText='display:flex;justify-content:space-between';t.innerHTML='<b>🔷 مودلينج+</b>';const x=B('×',()=>pd.style.display='none');x.style.flex='none';x.style.minHeight='0';t.appendChild(x);pd.appendChild(t);
 stat=document.createElement('div');stat.style.cssText='font-size:11px;line-height:1.45;padding:4px 2px 2px';pd.appendChild(stat);
 // زرار بشرط: mk(نص, محتاج ايه, على الضغط)
 const mk=(txt,needs,fn)=>{const b=B(txt,fn);EN.push({el:b,needs});return b};
 const qed=e=>!!e.G, edge=e=>!!e.G&&e.nv>=2, face=e=>!!e.G&&e.nf>=1, two=e=>!!e.G&&e.nv>=2, many=e=>e.many>=2;
 pd.appendChild(lab('اعكس (مرايا): عدّل نص المجسم، وبعدين اضغط — بينسخ اللي عدّلته على الجهة التانية (بيمسح الجهة التانية)'));
 const sb=B('الجهة: +',()=>{mside=-mside;sb.textContent='الجهة: '+(mside>0?'+':'−')});pd.appendChild(row(sb));
 pd.appendChild(row(mk('اعكس X',qed,()=>pushX({k:'mir',a:0,s:mside})),mk('اعكس Y',qed,()=>pushX({k:'mir',a:1,s:mside})),mk('اعكس Z',qed,()=>pushX({k:'mir',a:2,s:mside}))));
 pd.appendChild(lab('حلقة الضلوع: محتاجة ضلع مختار (نمط ضلع)'));
 pd.appendChild(row(mk('⭕ حلقة الضلوع',edge,()=>doEdge('loop')),mk('▭ شريط عرضي',edge,()=>doEdge('ring'))));
 pd.appendChild(lab('زوّد صف فيسات من الفيس المختار'));
 pd.appendChild(row(mk('صف جنب ←',face,()=>doRow('u')),mk('صف فوق ↑',face,()=>doRow('v'))));
 pd.appendChild(lab('لمّ رؤوس: رأسين أو أكتر'));
 pd.appendChild(row(mk('لمّ المختار في نقطة',two,doMerge)));
 const sl=document.createElement('input');sl.type='range';sl.min='1';sl.max='20';sl.value='3';sl.style.cssText='flex:1;padding:0';const sv=document.createElement('span');sv.textContent='0.03';
 sl.oninput=()=>{mdist=+sl.value/100;sv.textContent=mdist.toFixed(2)};
 pd.appendChild(row(sl,sv,mk('لمّ القريب من بعضه',two,()=>pushX({k:'mbd',d:mdist}))));
 pd.appendChild(lab('سحب بالراحة: اللي حوالين المختار بيتسحب معاه، والتأثير بيقل بالبعد'));
 const ps=document.createElement('input');ps.type='range';ps.min='0';ps.max='150';ps.value=String((window.qPr||0)*100);ps.style.cssText='flex:1;padding:0';const pv=document.createElement('span');pv.textContent=window.qPr?window.qPr.toFixed(2):'إيقاف';ps.oninput=()=>{window.qPr=+ps.value/100;pv.textContent=window.qPr?window.qPr.toFixed(2):'إيقاف'};pd.appendChild(row(ps,pv));
 pd.appendChild(lab('نعّم: كل ضغطة بتنعّم وتضاعف الفيسات ×4'));
 pd.appendChild(row(mk('◠ نعّم',qed,()=>pushX({k:'sd'}))));
 pd.appendChild(lab('قطّع بمستوى على محور (بيقسم كل فيس بيعدّي عليه)'));
 const cs=document.createElement('input');cs.type='range';cs.min='-50';cs.max='50';cs.value='0';cs.style.cssText='flex:1;padding:0';const cv=document.createElement('span');cv.textContent='0.00';cs.oninput=()=>{cv.textContent=(+cs.value/100).toFixed(2)};
 pd.appendChild(row(cs,cv));
 pd.appendChild(row(mk('✂ X',qed,()=>pushX({k:'cut',a:0,c:+cs.value/100})),mk('✂ Y',qed,()=>pushX({k:'cut',a:1,c:+cs.value/100})),mk('✂ Z',qed,()=>pushX({k:'cut',a:2,c:+cs.value/100}))));
 pd.appendChild(lab('اضم شبكتين في واحدة: محتاج مجسمين «شكل» بالاختيار المتعدد'));
 pd.appendChild(row(mk('⊕ اضم المحدد',many,doJoin)));
 pd.appendChild(lab('تثبيت على الشبكة: للنقل بالأسهم وللمجسمات على الأرض'));
 const snb=[0,.05,.1,.25,.5].map(v=>{const b=B(v?String(v):'إيقاف',()=>{window.qSn=v;setSnap(v)});b.dataset.v=String(v);return b});pd.appendChild(row(...snb));window.__snb=snb;
 info=document.createElement('div');info.style.cssText='font-size:11px;color:#9ab';pd.appendChild(info);setSnap(window.qSn||0);
 qxRefresh();
}
function setSnap(v){window.qSn=v;(window.__snb||[]).forEach(b=>b.style.background=(+b.dataset.v===v)?'#2b6a3a':'')}
let tm;function msg(t){if(info){info.textContent=t;clearTimeout(tm);tm=setTimeout(()=>info.textContent='',2500)}}
const dl=$('del'),ob=document.createElement('button');ob.textContent='🔷 مودلينج+';dl.parentNode.insertBefore(ob,dl);
ob.onclick=()=>{if(pd.style.display==='flex'){pd.style.display='none';return}
 build();
 const w=Math.min(348,innerWidth-16);pd.style.width=w+'px';pd.style.left=Math.max(6,Math.round((innerWidth-w)/2))+'px';pd.style.top='140px';
 pd.style.display='flex'};
setInterval(qxRefresh,400);
window.qxRefresh=qxRefresh;
// سناب للمجسمات الكبيرة: يلزق مكان السحب على الشبكة
$('c').addEventListener('pointermove',()=>{const s=window.qSn;if(!s||typeof drag==='undefined'||!drag||!drag.o||drag.o.userData.light)return;const o=drag.o;o.position.x=Math.round(o.position.x/s)*s;o.position.z=Math.round(o.position.z/s)*s});
// تلوين الحواف المختارة (خط أخضر فوق الكل)
let ovSig='',ov=null,ovG=null;
(function ovl(){requestAnimationFrame(ovl);const G=sel&&sel.userData.qed?sel:null;
 const sig=G?G.uuid+':'+G.userData.qed.ops.length+':'+G.userData.qed.vsel.map(x=>x.join()).join(';'):'';
 if(sig===ovSig)return;ovSig=sig;
 if(ov&&ov.parent){ov.parent.remove(ov);ov.geometry.dispose();ov=null}
 if(!G||G.userData.qed.vsel.length<2)return;
 const qe=G.userData.qed,Q=quadsFromOps(qe.ops),pos=[];
 for(let i=0;i+1<qe.vsel.length;i+=2){const a=Q.find(x=>x.uid===qe.vsel[i][0]),b=Q.find(x=>x.uid===qe.vsel[i+1][0]);if(!a||!b)continue;const A=a.v[qe.vsel[i][1]],B=b.v[qe.vsel[i+1][1]];pos.push(A.x,A.y,A.z,B.x,B.y,B.z)}
 if(!pos.length)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 ov=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0x39ff7a,depthTest:false,transparent:true}));ov.renderOrder=998;ov.raycast=()=>{};G.userData.qmesh.add(ov)})();
function doJoin(){const g=(window.opsGroup?opsGroup():[]).filter(o=>o.userData.qed);if(g.length<2){msg('اختار مجسمين شبكة (☑ اختيار متعدد)');return}
 const A=g.includes(sel)?sel:g[0],qe=cur();const A2=A;const Aq=A2.userData.qed;A2.updateMatrixWorld(true);const inv=A2.userData.qmesh.matrixWorld.clone().invert();const m=[];
 g.filter(o=>o!==A2).forEach(B=>{B.updateMatrixWorld(true);const Q=quadsFromOps(B.userData.qed.ops).filter(q=>q.alive);const mw=B.userData.qmesh.matrixWorld;
  Q.forEach(q=>{const r=[];q.v.forEach(p=>{const w=p.clone().applyMatrix4(mw).applyMatrix4(inv);r.push(+w.x.toFixed(4),+w.y.toFixed(4),+w.z.toFixed(4))});m.push(r)});
  furn.remove(B);const i=items.indexOf(B);if(i>=0)items.splice(i,1)});
 Aq.ops.push({t:'x',k:'join',m});Aq.sel.clear();Aq.vsel=[];qedRebuild(A2);select(A2);qedUIv();msg('اتضم '+(g.length)+' مجسمات')}
window.qxTest={doJoin,doEdge,doRow,doMerge,pushX,setSnap};
})();
;(function(){const s=document.createElement("script");s.src="models-data/md-fm.js";document.body.appendChild(s)})();
