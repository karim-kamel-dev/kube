// ===== مفاتيح حركة للمجسمات والمصابيح =====
(function(){
"use strict";
const $=id=>document.getElementById(id);
const ak=o=>o.userData.ak||(o.userData.ak=[]);
let T=0,play=0,loop=0,last=0,info,tl,tv;
const ease=u=>window.spEase&&window.spState&&window.spState.k?window.spEase(u):u*u*(3-2*u);
const dur=()=>{let m=0;items.forEach(o=>{const a=o.userData.ak;if(a&&a.length)m=Math.max(m,a[a.length-1].t)});try{m=Math.max(m,kfDur())}catch(e){}return m};
function pose(o,t){const u=o.userData,pl=u.pl;return{t,p:o.position.toArray().map(v=>+v.toFixed(4)),r:[o.rotation.x,o.rotation.y,o.rotation.z].map(v=>+v.toFixed(4)),s:+o.scale.x.toFixed(4),li:pl?+(u.base!==undefined?u.base:pl.intensity).toFixed(3):undefined,lc:pl?pl.color.getHex():undefined}}
function addKey(o,t){const a=ak(o),k=pose(o,+t.toFixed(2)),i=a.findIndex(x=>Math.abs(x.t-k.t)<.05);if(i>=0)a[i]=k;else{a.push(k);a.sort((x,y)=>x.t-y.t)}}
function at(o,t){const a=o.userData.ak;if(!a||!a.length)return;let A=a[0],Bk=a[a.length-1];
 if(t<=A.t)Bk=A;else if(t>=Bk.t)A=Bk;else{for(let i=0;i<a.length-1;i++)if(t>=a[i].t&&t<=a[i+1].t){A=a[i];Bk=a[i+1];break}}
 const u=A===Bk?0:(window.spEaseFor?spEaseFor(o,(t-A.t)/(Bk.t-A.t)):ease((t-A.t)/(Bk.t-A.t))),L=(x,y)=>x+(y-x)*u;
 o.position.set(L(A.p[0],Bk.p[0]),L(A.p[1],Bk.p[1]),L(A.p[2],Bk.p[2]));o.rotation.set(L(A.r[0],Bk.r[0]),L(A.r[1],Bk.r[1]),L(A.r[2],Bk.r[2]));o.scale.setScalar(L(A.s,Bk.s));
 const pl=o.userData.pl;if(pl&&A.li!==undefined){const li=L(A.li,Bk.li);if(o.userData.base!==undefined)o.userData.base=li;else pl.intensity=li;
  if(A.lc!==Bk.lc){const c1=new THREE.Color(A.lc),c2=new THREE.Color(Bk.lc);const c=c1.lerp(c2,u);if(window.lkRecolor&&o.userData.lk)lkRecolor(o,c.getHex());else pl.color.copy(c)}else if(pl.color.getHex()!==A.lc){if(window.lkRecolor&&o.userData.lk)lkRecolor(o,A.lc);else pl.color.setHex(A.lc)}}}
(function lp(){requestAnimationFrame(lp);const now=performance.now(),dt=Math.min(.1,(now-last)/1000);last=now;
 if(play){T+=dt;const D=dur();if(T>=D){if(loop)T=0;else{T=D;play=0;upd()}}try{kfSetT(T)}catch(e){}}
 let on=false;try{on=kfOn}catch(e){}
 if(on){let t=T;try{t=kfT}catch(e){}items.forEach(o=>{if(o.userData.ak&&o.userData.ak.length)at(o,t)})}
 if(info&&play)upd()})();
// ---------- بانل ----------
const pd=document.createElement('div');pd.id='akp';
pd.style.cssText='display:none;position:fixed;top:100px;left:10px;z-index:8;background:#161b24ee;border:1px solid #2a3550;border-radius:10px;padding:8px;flex-direction:column;gap:5px;color:#dde;font-size:13px;width:240px;max-height:72vh;overflow-y:auto';
document.body.appendChild(pd);let dr=null;
const B=(t,f)=>{const b=document.createElement('button');b.textContent=t;b.onclick=f;b.style.cssText='min-height:38px;flex:1 1 60px';return b};
const row=(...a)=>{const r=document.createElement('div');r.style.cssText='display:flex;gap:4px;flex-wrap:wrap;align-items:center';a.forEach(x=>r.appendChild(x));return r};
const lab=t=>{const d=document.createElement('div');d.textContent=t;d.style.cssText='font-size:11px;color:#9ab';return d};
function upd(){if(tl){tl.value=String(T);tv.textContent=T.toFixed(1)+' / '+dur().toFixed(1)+' ث'}}
function build(){pd.innerHTML='';
 const h=document.createElement('div');h.textContent='⠿ اسحب من هنا';h.style.cssText='background:#2a3550;border-radius:6px;text-align:center;padding:6px;font-size:11px;color:#9ab;touch-action:none;cursor:grab';
 h.onpointerdown=e=>{const r=pd.getBoundingClientRect();dr={dx:e.clientX-r.left,dy:e.clientY-r.top};h.setPointerCapture&&h.setPointerCapture(e.pointerId)};
 h.onpointermove=e=>{if(!dr)return;pd.style.left=Math.max(0,e.clientX-dr.dx)+'px';pd.style.top=Math.max(0,e.clientY-dr.dy)+'px'};h.onpointerup=()=>{dr=null};pd.appendChild(h);
 const t=document.createElement('div');t.style.cssText='display:flex;justify-content:space-between';t.innerHTML='<b>🎞 حركة المجسمات</b>';const x=B('×',()=>pd.style.display='none');x.style.flex='none';x.style.minHeight='0';t.appendChild(x);pd.appendChild(t);
 pd.appendChild(lab('1) حط الوقت  2) حرّك المجسم/المصباح في الغرفة  3) «＋ مفتاح». كرر في وقت تاني. الحركة بتتحرك بين المفاتيح.'));
 tl=document.createElement('input');tl.type='range';tl.min='0';tl.max='30';tl.step='.1';tl.value=String(T);tl.style.cssText='flex:1;padding:0';tv=document.createElement('span');tv.style.fontSize='11px';
 tl.oninput=()=>{play=0;T=+tl.value;try{kfSetT(T)}catch(e){}upd()};pd.appendChild(row(tl,tv));
 pd.appendChild(row(B('▶ شغّل',()=>{if(T>=dur())T=0;play=1}),B('⏸',()=>{play=0}),B(loop?'🔁 تكرار: شغال':'🔁 تكرار: مقفول',()=>{loop=loop?0:1;build()})));
 pd.appendChild(row(B('⏮ للأول',()=>{play=0;T=0;try{kfSetT(0)}catch(e){}upd()})));
 pd.appendChild(row(B('＋ مفتاح للمحدد',()=>{if(!sel){msg('اختار مجسم أو مصباح');return}addKey(sel,T);build();msg('اتضاف مفتاح عند '+T.toFixed(1))})));
 const L=document.createElement('div');L.style.cssText='display:flex;flex-direction:column;gap:3px';
 if(sel&&sel.userData.ak)sel.userData.ak.forEach((k,i)=>{const r=document.createElement('div');r.style.cssText='display:flex;gap:4px;align-items:center';r.innerHTML='<b style="width:18px">'+(i+1)+'</b><span style="flex:1">'+k.t.toFixed(1)+' ث</span>';
  const g=B('👁',()=>{play=0;T=k.t;try{kfSetT(T)}catch(e){}upd()});g.style.flex='none';const d=B('✕',()=>{sel.userData.ak.splice(i,1);build()});d.style.flex='none';r.append(g,d);L.appendChild(r)});
 pd.appendChild(L);
 pd.appendChild(row(B('امسح مفاتيح المحدد',()=>{if(sel){delete sel.userData.ak;build()}})));
 pd.appendChild(lab('بتشتغل مع مسار الكاميرا لو فيه (نفس الوقت)، وفي تصدير الفيديو. لو عايز تعدّل مجسم في وقت معين: حرّك الوقت بالسلايدر، اضغط الشاشة، حرّك، «＋ مفتاح».'));
 info=document.createElement('div');info.style.cssText='font-size:11px;color:#9ab';pd.appendChild(info);upd()}
let tm;function msg(s){if(info){info.textContent=s;clearTimeout(tm);tm=setTimeout(()=>info.textContent='',2500)}}
const _s=select;select=function(o){_s(o);if(pd.style.display==='flex')build()};
const dl=$('del'),ob=document.createElement('button');ob.textContent='🎞 حركة';dl.parentNode.insertBefore(ob,dl);
ob.onclick=()=>{if(pd.style.display==='flex')pd.style.display='none';else{build();pd.style.display='flex'}};
// ---------- حفظ/تحميل ----------
const _js=JSON.stringify;JSON.stringify=function(v,...a){if(v&&typeof v==='object'&&Array.isArray(v.items)&&v.W!==undefined&&!v.AK){try{if(items.some(o=>o.userData.ak&&o.userData.ak.length))v.AK=items.filter(o=>!o.userData.glb).map(o=>o.userData.ak&&o.userData.ak.length?o.userData.ak:0)}catch(e){}}return _js.call(this,v,...a)};
const _lr=window.loadRoom;window.loadRoom=function(d){const r=_lr(d);if(d&&d.AK){let k=0;d.items.forEach((it,i)=>{if(it.pk||it.ck)return;const o=items[k++];const a=d.AK[i];if(o&&a)o.userData.ak=a})}return r};
window.akTest={addKey,at,pose,setT:t=>{T=t},dur};
})();
;(function(){const s=document.createElement("script");s.src="models-data/md-gi.js";document.body.appendChild(s)})();
