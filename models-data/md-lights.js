// ===== أنواع الإضاءة: كشاف، شمعة، فانوس، نيون، LED =====
(function(){
"use strict";
const $=id=>document.getElementById(id);
const T={
 spot:{n:'🔦 كشاف',c:0xfff2d0,i:4,y:2.5,f:0,a:35,p:.4},
 candle:{n:'🕯 شمعة',c:0xffa040,i:.6,y:.9,f:.6},
 lantern:{n:'🏮 فانوس',c:0xffb450,i:1.6,y:1.4,f:.25},
 bulb:{n:'💡 لمبة دافية',c:0xffd9a0,i:1.5,y:2.2,f:0},
 led:{n:'⚪ LED أبيض',c:0xe0ebff,i:2,y:2.4,f:0},
 neon:{n:'🟣 نيون',c:0xff2bd6,i:2,y:1.6,f:.15}};
const COL=[['أبيض',0xffffff],['دافي',0xffc080],['أحمر',0xff3030],['أزرق',0x3a6bff],['أخضر',0x30d070],['بنفسجي',0xb040ff],['سيان',0x20e0ff]];
function toSpot(G,t){const old=G.userData.pl;const sp=new THREE.SpotLight(old.color.getHex(),old.intensity,12,t.a*Math.PI/180,t.p,1.6);G.remove(old);G.add(sp);
 const tg=new THREE.Object3D();tg.position.set(0,-1,.55);G.add(tg);sp.target=tg;G.userData.pl=sp;G.userData.sptg=tg;
 const cone=new THREE.Mesh(new THREE.ConeGeometry(.12,.28,14),new THREE.MeshBasicMaterial({color:old.color.getHex()}));cone.userData.marker=1;cone.position.set(0,-.12,.05);cone.rotation.x=-Math.atan2(.55,1)+Math.PI;cone.lookAt;G.add(cone);G.userData.cone=cone;
 const mk=G.children.find(m=>m.userData.marker&&m.geometry&&m.geometry.type==='SphereGeometry');if(mk)mk.visible=false}
function mk(k){const t=T[k];const G=addLight(0,0,Math.min(t.y,((window.RH?RH():0))-.2),t.i,t.c);G.userData.lk={k,f:t.f,a:t.a||0,p:t.p||0};
 if(k==='spot')toSpot(G,t);else G.userData.pl.distance=k==='candle'?4:8;
 const m=G.children.find(x=>x.userData.marker&&x.geometry&&x.geometry.type==='SphereGeometry');if(m&&k==='candle')m.scale.setScalar(.45);
 G.userData.base=t.i;G.userData.last=t.i;if(typeof lightUI==='function')lightUI();render();return G}
function recolor(G,hex){const pl=G.userData.pl;pl.color.setHex(hex);G.children.forEach(m=>{if(m.userData.marker&&m.material)m.material.color.setHex(hex)});G.userData.col=hex;if(typeof lightUI==='function')lightUI()}
setInterval(()=>{if(window.kkV2)return;try{const t=performance.now();items.forEach(o=>{const lk=o.userData.lk;if(!lk||!o.userData.pl)return;const pl=o.userData.pl;
 if(Math.abs(pl.intensity-o.userData.last)>.005)o.userData.base=pl.intensity;
 if(lk.f>0){const f=1+lk.f*(Math.sin(t*.021+o.id*3)*.5+Math.sin(t*.0073+o.id)*.5-.15)*(Math.random()*.5+.75);pl.intensity=Math.max(0,o.userData.base*f)}else pl.intensity=o.userData.base;
 o.userData.last=pl.intensity})}catch(e){}},80);
window.kkNoise=window.kkNoise||function(t,s){return .5+.5*(Math.sin(t*.0231+s*7.3)*.4+Math.sin(t*.0517+s*3.1)*.3+Math.sin(t*.0971+s*1.9)*.2+Math.sin(t*.1733+s*5.3)*.1)};
// صفحة v2: الرعشة من الوقت الحقيقي كل فريم (مش من عدّاد تايمر وعشوائي)
(function flk(){requestAnimationFrame(flk);if(!window.kkV2)return;try{const t=performance.now();items.forEach(o=>{const lk=o.userData.lk;if(!lk||!o.userData.pl)return;const pl=o.userData.pl;
 if(Math.abs(pl.intensity-o.userData.last)>.005)o.userData.base=pl.intensity;
 if(lk.f>0){const f=1+lk.f*(Math.sin(t*.021+o.id*3)*.5+Math.sin(t*.0073+o.id)*.5-.15)*(.75+.5*kkNoise(t,o.id));pl.intensity=Math.max(0,o.userData.base*f)}else pl.intensity=o.userData.base;
 o.userData.last=pl.intensity})}catch(e){}})();
const pd=document.createElement('div');pd.id='lkp';
pd.style.cssText='display:none;position:fixed;top:120px;left:240px;z-index:7;background:#161b24ee;border:1px solid #2a3550;border-radius:10px;padding:8px;flex-direction:column;gap:5px;color:#dde;font-size:13px;width:225px;max-height:70vh;overflow-y:auto';
document.body.appendChild(pd);let dr=null;
function row(lab,el){const r=document.createElement('div');r.style.cssText='display:flex;align-items:center;gap:4px;justify-content:space-between';const l=document.createElement('span');l.textContent=lab;r.append(l,el);pd.appendChild(r)}
function slider(lab,get,set,mn,mx,st){const i=document.createElement('input');i.type='range';i.min=mn;i.max=mx;i.step=st;i.value=get();i.style.width='120px';i.oninput=()=>set(+i.value);row(lab,i);return i}
function render(){pd.innerHTML='';
 const h=document.createElement('div');h.textContent='⠿ اسحب من هنا';h.style.cssText='background:#2a3550;border-radius:6px;text-align:center;padding:6px;font-size:11px;color:#9ab;touch-action:none;cursor:grab';
 h.onpointerdown=e=>{const r=pd.getBoundingClientRect();dr={dx:e.clientX-r.left,dy:e.clientY-r.top};h.setPointerCapture&&h.setPointerCapture(e.pointerId)};
 h.onpointermove=e=>{if(!dr)return;pd.style.left=Math.max(0,e.clientX-dr.dx)+'px';pd.style.top=Math.max(0,e.clientY-dr.dy)+'px'};h.onpointerup=()=>{dr=null};pd.appendChild(h);
 const t=document.createElement('div');t.style.cssText='display:flex;justify-content:space-between;align-items:center';t.innerHTML='<b>💡 أنواع الإضاءة</b>';const x=document.createElement('button');x.textContent='×';x.className='px';x.onclick=()=>pd.style.display='none';t.appendChild(x);pd.appendChild(t);
 const g=document.createElement('div');g.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:4px';
 Object.keys(T).forEach(k=>{const b=document.createElement('button');b.textContent=T[k].n;b.onclick=()=>mk(k);g.appendChild(b)});pd.appendChild(g);
 const o=sel;if(!o||!o.userData.light){const d=document.createElement('div');d.style.cssText='color:#9ab;font-size:11px';d.textContent='اختار لمبة عشان تعدّل لونها ورعشتها. شدتها وارتفاعها من بانل الإضاءة.';pd.appendChild(d);return}
 const lk=o.userData.lk=o.userData.lk||{k:'bulb',f:0,a:0,p:0};
 // الشدة هنا كمان، ومتزامنة مع بانل الإضاءة التاني (نفس خاصية اللمبة)
 {const pl=o.userData.pl;const cur=()=>Math.round((o.userData.base!=null?o.userData.base:pl.intensity)*10)/10;
  const si=slider('الشدة',cur,v=>{pl.intensity=v;o.userData.base=v;o.userData.last=v},0,8,.1);
  if(si){const iv=setInterval(()=>{if(pd.style.display!=='flex'||!si.isConnected){clearInterval(iv);return}
   if(document.activeElement!==si){const v=cur();if(+si.value!==v)si.value=String(v)}},400)}}
 slider('رعشة',()=>lk.f,v=>lk.f=v,0,1,.05);
 {const HH=()=>(window.RH?RH():0),WW=()=>(window.RW?RW():0)/2,LL=()=>(window.RL?RL():0)/2;let ys;const sy=(y)=>{o.position.y=o.userData.y=y;if(ys&&ys.value!=y)ys.value=y};
  slider('↔ يمين/شمال',()=>o.position.x,v=>{o.position.x=v},-WW(),WW(),.05);
  slider('↕ ارتفاع',()=>o.position.y,v=>sy(v),0,HH(),.05);ys=pd.lastChild.querySelector('input');
  slider('↗ قدّام/ورا',()=>o.position.z,v=>{o.position.z=v},-LL(),LL(),.05);
  const lb=document.createElement('button');lb.textContent='⬇ نزّلها لنص الارتفاع';lb.onclick=()=>{sy(Math.min(1,HH()/2));render()};pd.appendChild(lb)}
 if(o.userData.pl.isSpotLight){const sp=o.userData.pl;slider('زاوية',()=>lk.a,v=>{lk.a=v;sp.angle=v*Math.PI/180},8,80,1);slider('نعومة الحواف',()=>lk.p,v=>{lk.p=v;sp.penumbra=v},0,1,.05);
  const n=document.createElement('div');n.style.cssText='font-size:11px;color:#9ab';n.textContent='لف الكشاف بزرار الدوران ⟳ عشان يتحرك اتجاهه.';pd.appendChild(n)}
 const c=document.createElement('div');c.style.cssText='display:flex;flex-wrap:wrap;gap:3px';COL.forEach(([n,hx])=>{const b=document.createElement('button');b.textContent=String(n);b.style.cssText='font-size:11px;padding:3px 6px;border-bottom:3px solid #'+hx.toString(16).padStart(6,'0');b.onclick=()=>recolor(o,hx);c.appendChild(b)});pd.appendChild(c)}
const b=document.createElement('button');b.id='lkopen';b.textContent='💡 مصابيح';const dl=$('del');dl.parentNode.insertBefore(b,dl);
const actP=()=>{if(pd.style.display==='flex')pd.style.display='none';else{render();pd.style.display='flex'}};
if(window.kkAct)window.kkAct['#lkopen']=actP;b.onclick=actP;
const _s=select;select=function(o){_s(o);if(pd.style.display==='flex')render()};
const _js=JSON.stringify;JSON.stringify=function(v,...a){if(v&&typeof v==='object'&&Array.isArray(v.items)&&v.kf!==undefined&&v.W!==undefined&&!v.LK){try{v.LK=items.filter(o=>!o.userData.glb).map(o=>{const lk=o.userData.lk;return lk?{k:lk.k,f:lk.f,a:lk.a,p:lk.p,b:o.userData.base,c:o.userData.col}:0})}catch(e){}}return _js.call(this,v,...a)};
const _lr=window.loadRoom;window.loadRoom=function(d){_lr(d);if(d&&d.LK){let k=0;d.items.forEach((it,i)=>{if(it.pk||it.ck)return;const o=items[k++],m=d.LK[i];if(o&&m&&o.userData.light){o.userData.lk={k:m.k,f:m.f,a:m.a,p:m.p};if(m.k==='spot')toSpot(o,{a:m.a,p:m.p});if(m.c!=null)recolor(o,m.c);o.userData.base=m.b!=null?m.b:o.userData.pl.intensity;o.userData.last=o.userData.pl.intensity}})}};
window.lkMake=mk;window.lkRecolor=recolor;window.lkTypes=Object.keys(T);
})();
;(function(){const s=document.createElement("script");s.src="models-data/md-ops.js";document.body.appendChild(s)})();

// ---- لمبة واحدة مكانها بانل العنصر: نشيل سلايدرات اللمبة المكررة من بانل «إضاءة» ونحط مكانها مدخل للبانل ----
;(function(){
 function fix(){
  const lp=document.getElementById('lp');if(!lp)return;
  const rows=[...lp.querySelectorAll('label')].filter(l=>/^(شدة اللمبة|ارتفاعها|لونها)/.test((l.textContent||'').trim()));
  if(rows.length)rows.forEach(l=>{const r=l.parentElement;if(r&&r.parentElement===lp)r.style.display='none';else l.style.display='none'});
  if(lp.querySelector('#itplampbtn'))return;
  const b=document.createElement('button');b.id='itplampbtn';b.textContent='⚙ إعدادات اللمبة';
  b.style.cssText='margin-top:4px;padding:8px;font-size:12px';
  b.onclick=()=>{try{if(window.itApi){itApi.open();return}}catch(e){}const t=document.getElementById('itopen');if(t)t.click()};
  lp.appendChild(b);
 }
 setInterval(fix,900);
})();
