// 📈 جراف السرعة: منحنى سهولة (بيزييه) بمقبضين، بيتطبق على مسار الحركة وعلى مفاتيح الحركة/الكاميرا
(function(){
const SP={c:[.42,0,.58,1],p:1,k:1,name:'ناعم',cam:null,path:null,tk:'all'};let clip=null;window.spState=SP;
const PRE=[['خطي',[0,0,1,1]],['ناعم',[.42,0,.58,1]],['يبدأ بطيء',[.6,0,.9,.5]],['يقف هادي',[.1,.5,.4,1]],['تسارع وفرملة',[.7,0,.3,1]]];
function bez(c,u){u=Math.max(0,Math.min(1,u));const [x1,y1,x2,y2]=c;const X=t=>3*(1-t)*(1-t)*t*x1+3*(1-t)*t*t*x2+t*t*t,Y=t=>3*(1-t)*(1-t)*t*y1+3*(1-t)*t*t*y2+t*t*t;
 let lo=0,hi=1,t=u;for(let i=0;i<22;i++){const x=X(t);if(Math.abs(x-u)<1e-5)break;if(x<u)lo=t;else hi=t;t=(lo+hi)/2}return Y(t)}
const sm=u=>u*u*(3-2*u);

window.spEase=u=>SP.k?bez(SP.c,u):sm(u);const ease=window.spEase;
window.spEaseFor=(o,u)=>SP.k?bez((o&&o.userData&&o.userData.spc)||SP.c,u):sm(u);
window.spP=u=>SP.p?bez((window.paState&&SP.path)||SP.c,u):u;
let ioOrig=null;function applyKeys(){try{if(ioOrig===null)ioOrig=EASE.io;EASE.io=SP.k?(u=>bez(SP.cam||SP.c,u)):ioOrig}catch(e){}}
applyKeys();
// الهدف الحالي: all / cam / path / sel
const tgtObj=()=>SP.tk==='sel'?sel:null;
function own(){if(SP.tk==='all')return SP.c;if(SP.tk==='cam')return SP.cam;if(SP.tk==='path')return SP.path;const o=tgtObj();return o?o.userData.spc||null:null}
function eff(){return own()||SP.c}
function setOwn(c){if(SP.tk==='all')SP.c=c;else if(SP.tk==='cam')SP.cam=c;else if(SP.tk==='path')SP.path=c;else{const o=tgtObj();if(o){if(c)o.userData.spc=c;else delete o.userData.spc}}applyKeys()}
function tname(){return SP.tk==='all'?'🌐 الافتراضي (الكل)':SP.tk==='cam'?'🎥 الكاميرا':SP.tk==='path'?'🛤 المسار':(sel?('🎯 '+(sel.userData.name||'المحدد')):'🎯 (اختار حاجة)')}
// واجهة
const pd=document.createElement('div');pd.style.cssText='display:none;position:fixed;top:90px;left:10px;z-index:13;background:#161b24f2;border:1px solid #2a3550;border-radius:10px;padding:8px;flex-direction:column;gap:5px;color:#dde;font-size:13px;width:230px;max-height:74vh;overflow-y:auto';document.body.appendChild(pd);
const GW=200,GH=130,PAD=10;let dr=null,cvs,ctx,drag=-1,inf;
const gx=x=>PAD+x*(GW-2*PAD),gy=y=>GH-PAD-(y+.3)/1.6*(GH-2*PAD)+0,ix=px=>(px-PAD)/(GW-2*PAD),iy=py=>(GH-PAD-py)/(GH-2*PAD)*1.6-.3;
function draw(){ctx.clearRect(0,0,GW,GH);ctx.fillStyle='#0d121a';ctx.fillRect(0,0,GW,GH);ctx.strokeStyle='#2a3550';ctx.lineWidth=1;ctx.strokeRect(gx(0),gy(1),gx(1)-gx(0),gy(0)-gy(1));
 ctx.beginPath();ctx.moveTo(gx(0),gy(0));ctx.lineTo(gx(1),gy(1));ctx.strokeStyle='#2a3550';ctx.stroke();const C=eff();
 // سرعة (مشتقة) بالأخضر
 let mx=0;const N=60,sp=[];for(let i=0;i<=N;i++){const v=(bez(eff(),(i+1)/N>1?1:(i+1)/N)-bez(eff(),i/N))*N;sp.push(v);mx=Math.max(mx,v)}
 ctx.beginPath();sp.forEach((v,i)=>{const x=gx(i/N),y=gy(0)-(v/Math.max(2,mx))*(gy(0)-gy(1));i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.strokeStyle='#4ade80';ctx.lineWidth=1.5;ctx.stroke();
 // تقدّم (مسافة) بالأبيض
 ctx.beginPath();for(let i=0;i<=N;i++){const u=i/N;const x=gx(u),y=gy(bez(eff(),u));i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();
 const [x1,y1,x2,y2]=eff();ctx.strokeStyle='#ffa733';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(gx(0),gy(0));ctx.lineTo(gx(x1),gy(y1));ctx.moveTo(gx(1),gy(1));ctx.lineTo(gx(x2),gy(y2));ctx.stroke();
 [[x1,y1],[x2,y2]].forEach(([x,y])=>{ctx.beginPath();ctx.arc(gx(x),gy(y),8,0,7);ctx.fillStyle='#ffa733';ctx.fill()});
 ctx.fillStyle='#9ab';ctx.font='10px sans-serif';ctx.fillText('أبيض: المسافة · أخضر: السرعة',6,11)}
function pt(e){const r=cvs.getBoundingClientRect();return [(e.clientX-r.left)*GW/r.width,(e.clientY-r.top)*GH/r.height]}
function B(t,f,bg){const b=document.createElement('button');b.textContent=t;b.onclick=f;b.style.cssText='min-height:34px;flex:1 1 70px'+(bg?';background:'+bg:'');return b}
function R(...a){const r=document.createElement('div');r.style.cssText='display:flex;gap:4px;flex-wrap:wrap';a.forEach(x=>r.appendChild(x));return r}
function build(){pd.innerHTML='';
 const h=document.createElement('div');h.textContent='⠿ اسحب من هنا';h.style.cssText='background:#2a3550;border-radius:6px;text-align:center;padding:6px;font-size:11px;color:#9ab;touch-action:none;cursor:grab';
 h.onpointerdown=e=>{const r=pd.getBoundingClientRect();dr={dx:e.clientX-r.left,dy:e.clientY-r.top};h.setPointerCapture&&h.setPointerCapture(e.pointerId)};
 h.onpointermove=e=>{if(!dr)return;pd.style.left=Math.max(0,e.clientX-dr.dx)+'px';pd.style.top=Math.max(0,e.clientY-dr.dy)+'px'};h.onpointerup=()=>{dr=null};pd.appendChild(h);
 const t=document.createElement('div');t.innerHTML='<b>📈 جراف السرعة</b>';t.style.cssText='display:flex;justify-content:space-between';const x=B('×',()=>pd.style.display='none');x.style.flex='none';x.style.minHeight='0';t.appendChild(x);pd.appendChild(t);
 cvs=document.createElement('canvas');cvs.width=GW;cvs.height=GH;cvs.style.cssText='width:100%;touch-action:none;border-radius:6px';ctx=cvs.getContext('2d');pd.appendChild(cvs);draw();
 cvs.onpointerdown=e=>{const [px,py]=pt(e);const c=eff();let best=-1,bd=26;[[c[0],c[1]],[c[2],c[3]]].forEach(([x,y],i)=>{const dd=Math.hypot(gx(x)-px,gy(y)-py);if(dd<bd){bd=dd;best=i}});if(best>=0&&SP.tk==='sel'&&!sel)return;drag=best;if(best>=0){if(!own())setOwn(c.slice());cvs.setPointerCapture(e.pointerId)}};
 cvs.onpointermove=e=>{if(drag<0)return;const [px,py]=pt(e);const c=own()||eff();c[drag*2]=Math.max(0,Math.min(1,ix(px)));c[drag*2+1]=Math.max(-.3,Math.min(1.3,iy(py)));if(SP.tk==='all')SP.name='مخصص';draw()};
 cvs.onpointerup=cvs.onpointercancel=()=>{drag=-1;build()};
 // الهدف
 const tg=document.createElement('div');tg.style.cssText='display:flex;flex-wrap:wrap;gap:4px';
 [['all','🌐 الكل'],['cam','🎥 كاميرا'],['path','🛤 مسار'],['sel','🎯 المحدد']].forEach(([k,n])=>{const has=k==='all'?0:(k==='cam'?SP.cam:k==='path'?SP.path:(sel&&sel.userData.spc));tg.appendChild(B(n+(has?' ●':''),()=>{SP.tk=k;build()},SP.tk===k?'#2b4a6a':''))});pd.appendChild(tg);
 const nm=document.createElement('div');nm.style.cssText='font-size:12px;color:#8fd';nm.textContent='بتعدّل: '+tname()+(SP.tk!=='all'?(own()?' (منحنى خاص)':' (لسه بيستخدم الافتراضي، اسحب مقبض عشان تعمله منحنى خاص)'):'');pd.appendChild(nm);
 const g=document.createElement('div');g.style.cssText='display:flex;flex-wrap:wrap;gap:4px';PRE.forEach(([n,c])=>g.appendChild(B(n,()=>{if(SP.tk==='sel'&&!sel)return;setOwn(c.slice());if(SP.tk==='all')SP.name=String(n);build()})));pd.appendChild(g);
 pd.appendChild(R(B('📋 انسخ المنحنى',()=>{clip=eff().slice();build()}),B(clip?'📌 الصق هنا':'📌 الصق (انسخ الأول)',()=>{if(!clip||(SP.tk==='sel'&&!sel))return;setOwn(clip.slice());build()}),B('↩ رجّع للافتراضي',()=>{if(SP.tk!=='all'){setOwn(null);build()}})));
 pd.appendChild(R(B(SP.p?'🛤 المسار: شغال':'🛤 المسار: مقفول',()=>{SP.p=SP.p?0:1;build()},SP.p?'#2b6a3a':''),B(SP.k?'🔑 المفاتيح: شغال':'🔑 المفاتيح: مقفول',()=>{SP.k=SP.k?0:1;applyKeys();build()},SP.k?'#2b6a3a':'')));
 inf=document.createElement('div');inf.style.cssText='font-size:11px;color:#9ab';inf.textContent='اسحب المقبضين البرتقالي: الأول للبداية (بطيء/سريع)، التاني للنهاية. اختار مين تعدّل (كاميرا/مسار/المحدد). أي حاجة من غير منحنى خاص بتاخد منحنى «🌐 الكل». النسخ واللصق بينقل المنحنى لحاجة تانية.';pd.appendChild(inf)}
const host=document.getElementById('del')||document.body.lastChild,bt=document.createElement('button');bt.textContent='📈 سرعة';bt.onclick=()=>{pd.style.display=pd.style.display==='flex'?'none':'flex';if(pd.style.display==='flex')build()};host.parentNode.insertBefore(bt,host);
const _sel=window.select;if(typeof select==='function'){const o0=select;select=function(o){o0(o);if(pd.style.display==='flex'&&SP.tk==='sel')build()}}
const _js=JSON.stringify;JSON.stringify=function(v,...a){if(v&&typeof v==='object'&&Array.isArray(v.items)&&v.W!==undefined&&v.SP===undefined&&!window.__opsCap){try{const r4=c=>c?c.map(x=>+x.toFixed(3)):null;v.SP={c:r4(SP.c),p:SP.p,k:SP.k,n:SP.name,cam:r4(SP.cam),path:r4(SP.path)};if(items.some(o=>o.userData.spc))v.SPI=items.filter(o=>!o.userData.glb).map(o=>o.userData.spc?r4(o.userData.spc):0)}catch(e){}}return _js.call(this,v,...a)};
const _lr=window.loadRoom;window.loadRoom=function(d){const r=_lr(d);if(d&&d.SP&&!window.__opsClone){SP.c=d.SP.c;SP.p=d.SP.p;SP.k=d.SP.k;SP.name=d.SP.n||'مخصص';SP.cam=d.SP.cam||null;SP.path=d.SP.path||null;applyKeys();
 if(d.SPI){let k=0;d.items.forEach((it,i)=>{if(it.pk||it.ck)return;const o=items[k++],c=d.SPI[i];if(o&&c)o.userData.spc=c})}
 if(pd.style.display==='flex')build()}return r};
window.spApi={ease,open:()=>{pd.style.display='flex';build()},applyKeys};
})();
;(function(){const s=document.createElement("script");s.src="models-data/md-car.js";document.body.appendChild(s)})();
