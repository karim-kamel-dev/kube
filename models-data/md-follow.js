// 🎬 كاميرا تتبع: الكاميرا بتمشي مع العربية (خلف / جنب / قدام / فوق) بنفس الكادر، مع قطع بين الزوايا، اهتزاز تقريبي، تراب خلف العجل. محلي
(function(){
if(window.folApi)return;
const $=id=>document.getElementById(id);const V3=THREE.Vector3;
const F={on:0,mode:'chase',car:null,dist:6.5,h:2.2,lag:.35,look:.8,shake:0,amp:1,auto:1,dust:1,ground:1,side:1,cuts:[]};window.folState=F;
let yawS=0,T0=0,Tprev=null,spd=0,lastPos=null,snap=1,simT=0;
const root=new THREE.Group();root.name='folfx';root.userData.hitfx=1;S.add(root);
const nowT=()=>{let on=false;try{on=kfOn}catch(e){}if(on){try{return kfT}catch(e){}}return performance.now()/1000};
function curMode(){let m=F.mode,sd=F.side;if(F.cuts.length){let t=0;try{t=kfT}catch(e){}for(const c of F.cuts){if(c.t<=t+1e-6){m=c.mode;sd=c.side}}if(t<F.cuts[0].t){m=F.cuts[0].mode;sd=F.cuts[0].side}}return[m,sd]}
function carOK(){return F.car&&items.includes(F.car)}
// ---------- الكاميرا ----------
let wasAuto=0;
function autoCar(){const P=window.paState;if(!F.auto||!P||!P.on||P.who!=='obj'||!P.obj||!P.obj.userData.car||!items.includes(P.obj))return null;let pl=false;try{pl=kfOn||(window.tlState&&tlState.playing)}catch(e){}return pl?P.obj:null}
function drive(){let ac=F.on?null:autoCar();if(ac){if(F.car!==ac||!wasAuto){F.car=ac;snap=1;lastPos=null;Tprev=null}wasAuto=1}else{wasAuto=0;if(!F.on||!carOK())return}const c=F.car,T=nowT();let dt=Tprev==null?0:T-Tprev;Tprev=T;if(dt<0||dt>.5){dt=0;snap=1}
 const p=c.position,h=c.rotation.y;
 if(lastPos&&dt>0){const s=Math.hypot(p.x-lastPos.x,p.z-lastPos.z)/dt;spd+=(Math.min(s,60)-spd)*Math.min(1,dt*6)}if(!lastPos)lastPos=new V3();lastPos.copy(p);
 if(snap){yawS=h;snap=0}else if(dt>0){let d=h-yawS;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;yawS+=d*(1-Math.exp(-dt/Math.max(.02,F.lag)))}
 const [m,sd]=curMode();let o;
 if(m==='chase')o=new V3(0,F.h,-F.dist);else if(m==='front')o=new V3(0,F.h*.6,F.dist);else if(m==='side')o=new V3(+sd*F.dist,F.h*.55,0);else o=new V3(0,F.dist*1.5,-F.dist*.25);
 const R=new THREE.Quaternion().setFromAxisAngle(new V3(0,1,0),yawS);o.applyQuaternion(R);
 const cp=new V3(p.x+o.x,Math.max(.25,p.y+o.y),p.z+o.z);const la=new V3(p.x,p.y+.7,p.z).add(new V3(0,0,F.look*(m==='chase'?2:0)).applyQuaternion(R));
 if(F.shake){simT+=dt;const a=F.amp*(.25+Math.min(1,spd/12)*.75),s=simT;cp.x+=a*.03*(Math.sin(s*23)+Math.sin(s*37+1));cp.y+=a*.035*(Math.sin(s*29+2)+Math.sin(s*17));cp.z+=a*.02*Math.sin(s*31+3)}
 cam.position.copy(cp);cam.up.set(0,1,0);cam.lookAt(la);
 if(F.shake){const a=F.amp*(.25+Math.min(1,spd/12)*.75),s=simT;cam.rotateZ(a*.006*Math.sin(s*19));cam.rotateX(a*.005*Math.sin(s*27+1))}
 cam.updateMatrixWorld()}
const _u=window.updCam;window.updCam=function(){_u();drive();dustStep()};
const _kt=window.kfTick;if(typeof _kt==='function')window.kfTick=function(){_kt();drive();dustStep()};
const _ka=window.kfApply;if(typeof _ka==='function')window.kfApply=function(){_ka();drive()};
// ---------- عربية على الأرض ----------
window.tlHooks=window.tlHooks||[];window.tlHooks.push(()=>{if(!F.ground)return;const P=window.paState;if(P&&P.on&&P.who==='obj'&&P.obj&&P.obj.userData.car&&items.includes(P.obj)){P.obj.position.y=0;P.obj.userData.y=0}});
// ---------- تراب ----------
const dT=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,2,32,32,30);r.addColorStop(0,'rgba(190,170,140,.9)');r.addColorStop(1,'rgba(190,170,140,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
const DP=[];for(let i=0;i<64;i++){const m=new THREE.SpriteMaterial({map:dT,transparent:true,opacity:0,depthWrite:false,color:0xd9c3a0,fog:false});const s=new THREE.Sprite(m);s.visible=false;s.raycast=()=>{};root.add(s);DP.push({s,life:0,v:new V3()})}
let dAcc=0,dPrev=null;
function dustStep(){const T=nowT();let dt=dPrev==null?0:T-dPrev;dPrev=T;if(dt<0||dt>.5)dt=0;if(!dt)return;
 DP.forEach(d=>{if(d.life>0){d.life-=dt;const k=1-Math.max(0,d.life)/d.max;d.s.position.addScaledVector(d.v,dt);d.v.multiplyScalar(Math.exp(-dt*1.5));d.s.scale.setScalar(.45+k*2.2);d.s.material.opacity=Math.max(0,.75*(1-k)*(1-k*.3));if(d.life<=0)d.s.visible=false}});
 if(!F.dust||!carOK()||spd<2)return;const u=F.car.userData;if(!u.wheels)return;dAcc+=dt*(14+spd*2.5);
 while(dAcc>=1){dAcc-=1;const w=u.wheels.filter(x=>!x.front);if(!w.length)break;const wh=w[(Math.random()*w.length)|0];const p=new V3();wh.n.getWorldPosition(p);p.y=.12;
  const d=DP.find(x=>x.life<=0);if(!d)break;d.max=d.life=1+Math.random()*.9;d.s.position.copy(p);d.s.visible=true;d.s.scale.setScalar(.25);d.v.set((Math.random()-.5)*.8,.5+Math.random()*.6,(Math.random()-.5)*1.1).addScaledVector(new V3(0,0,-1).applyAxisAngle(new V3(0,1,0),F.car.rotation.y),Math.min(2.5,spd*.18))}}
// ---------- واجهة ----------
const pd=document.createElement('div');pd.style.cssText='display:none;position:fixed;top:110px;right:8px;z-index:8;background:#161b24ee;border:1px solid #2a3550;border-radius:10px;padding:8px;flex-direction:column;gap:6px;color:#dde;font-size:13px;width:250px;max-height:72vh;overflow-y:auto';document.body.appendChild(pd);
function el(t,css,txt,p){const e=document.createElement(t);if(css)e.style.cssText=css;if(txt!=null)e.textContent=txt;(p||pd).appendChild(e);return e}
let inf=null;
function build(){pd.innerHTML='';const t=el('div','display:flex;justify-content:space-between;align-items:center');el('b',0,'🎬 كاميرا تتبع',t);const x=el('button',0,'×',t);x.onclick=()=>pd.style.display='none';
 const nm=carOK()?(F.car.userData.name||'-'):'-';
 const a=el('button','padding:7px','🎯 خد العربية المحددة');el('div','font-size:12px;color:#9ab',nm);a.onclick=()=>{if(typeof sel!=='undefined'&&sel&&items.includes(sel)){F.car=sel;snap=1;build()}else inf.textContent='اختار العربية الأول'};
 const on=el('button','padding:8px',F.on?'⏺ التتبع: شغال':'⏺ التتبع: مقفول');on.style.background=F.on?'#2b6a3a':'';on.onclick=()=>{if(!F.on&&!carOK()){if(typeof sel!=='undefined'&&sel&&items.includes(sel))F.car=sel;else{inf.textContent='اختار العربية الأول';return}}F.on=F.on?0:1;snap=1;lastPos=null;build()};
 const au=el('button','padding:6px;font-size:12px',F.auto?'🤖 تلقائي مع مسار العربية: شغال':'🤖 تلقائي مع مسار العربية: مقفول');au.style.background=F.auto?'#2b4a6a':'';au.onclick=()=>{F.auto=F.auto?0:1;build()};
 const g=el('div','display:grid;grid-template-columns:1fr 1fr;gap:4px');
 [['🚗 خلف','chase'],['↔ جنب','side'],['🔄 قدام','front'],['⬆ فوق','top']].forEach(([l,m])=>{const b=el('button','padding:6px;font-size:12px',l,g);b.style.background=F.mode===m?'#2b4a6a':'';b.onclick=()=>{F.mode=m;snap=1;build()}});
 const sb=el('button','padding:6px;font-size:12px','↔ الجنب: '+(F.side>0?'شمال العربية':'يمين العربية'));sb.onclick=()=>{F.side=-F.side;build()};
 const sl=(l,k,mn,mx,st)=>{const r=el('div','display:flex;align-items:center;gap:6px;justify-content:space-between');el('span',0,l,r);const i=el('input','width:130px',null,r);i.type='range';i.min=mn;i.max=mx;i.step=st;i.value=F[k];i.oninput=()=>{F[k]=+i.value}};
 sl('البعد','dist',2,16,.1);sl('الارتفاع','h',.3,8,.1);sl('نعومة اللف','lag',.05,1.5,.05);
 const tg=(l,k)=>{const b=el('button','padding:6px;font-size:12px',l+': '+(F[k]?'شغال':'مقفول'));b.style.background=F[k]?'#2b6a3a':'';b.onclick=()=>{F[k]=F[k]?0:1;build()}};
 tg('📳 اهتزاز (تقريبي)','shake');if(F.shake)sl('شدة الاهتزاز','amp',.2,3,.1);tg('💨 تراب خلف العجل','dust');tg('🛣 العربية على الأرض','ground');
 const c1=el('button','padding:6px;font-size:12px','✂ قطع هنا بالزاوية دي (عند رأس التشغيل)');c1.onclick=()=>{let t=0;try{t=kfT}catch(e){}F.cuts=F.cuts.filter(c=>Math.abs(c.t-t)>.05);F.cuts.push({t:+t.toFixed(2),mode:F.mode,side:F.side});F.cuts.sort((p,q)=>p.t-q.t);snap=1;build()};
 if(F.cuts.length){el('div','font-size:11px;color:#9ab','✂ '+F.cuts.map(c=>c.t+'s '+c.mode).join(' · '));const c2=el('button','padding:5px;font-size:12px','🗑 امسح القطعات');c2.onclick=()=>{F.cuts=[];build()}}
 inf=el('div','font-size:12px;color:#cde;min-height:14px');
 el('div','font-size:11px;color:#9ab','التتبع حقيقي: الكاميرا بتتحسب كل فريم من مكان واتجاه العربية. الاهتزاز ضوضاء مصطنعة (مش اهتزاز حقيقي من العجل). التراب نقط ناعمة مش فيزياء. مش بيتحفظ في الملف.')}
const dl=$('del'),ob=document.createElement('button');ob.id='folopen';ob.textContent='🎬 كاميرا تتبع';(dl?dl.parentNode:document.body).insertBefore(ob,dl);
ob.onclick=()=>{if(pd.style.display==='flex')pd.style.display='none';else{build();pd.style.display='flex'}};
const addT=()=>{try{const mv=kuApi.G.find(g=>g[0]==='move');if(mv&&!mv[3].some(t=>t[2]==='#folopen'))mv[3].push(['🎬','تتبع','#folopen']);else if(!mv)setTimeout(addT,400)}catch(e){setTimeout(addT,400)}};addT();
window.folApi={F,drive,open:()=>{build();pd.style.display='flex'},snap:()=>{snap=1}};
})();

;(function(){var s=document.createElement("script");s.src="models-data/md-cine.js";document.body.appendChild(s)})();
