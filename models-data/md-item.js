// ===== بانل العنصر (#itp) — المرحلة 1: جسم عادي / لمبة / كراكتر =====
// بيفتح من زرار ⚙ في شريط التحديد (#ku-sel). مش بيلغي أي بانل قديم.
(function(){
if(window.itApi)return;
"use strict";
const $=id=>document.getElementById(id);
const HH=()=>{const h=$('H');return h?+h.value||3:3};
const A='#38BDF8';
function cur(){try{return (typeof sel!=='undefined'&&sel&&sel.parent)?sel:null}catch(e){return null}}
let vsel=null;
function L(ar,en){try{const c=window.kuT&&kuT.cur();return (c&&c!=='ar')?en:ar}catch(e){return ar}}
function vidList(){try{return (window.vidApi&&vidApi.recs)?vidApi.recs.map(r=>r.obj).filter(Boolean):[]}catch(e){return []}}
function isVid(o){return !!o&&vidList().indexOf(o)>=0}
function kkIn(a,b){try{if(a===b)return true;let f=false;if(b&&b.traverse)b.traverse(m=>{if(m===a)f=true});if(f)return true;f=false;if(a&&a.traverse)a.traverse(m=>{if(m===b)f=true});return f}catch(e){return false}}
function kkRoot(o){let t=o;try{for(let i=0;i<10;i++){const p=t.parent;if(!p)break;if(p.isScene||p===window.furn||p===window.S)break;t=p}}catch(e){}return t||o}
function kkDel(o){
 if(!o)return false;
 const root=kkRoot(o);
 try{const rs=window.vidApi&&vidApi.recs;if(rs)for(let i=rs.length-1;i>=0;i--){const r=rs[i];if(r&&r.obj&&kkIn(root,r.obj))rs.splice(i,1)}}catch(e){}
 try{const ob=window.vidApi&&vidApi.objs;if(ob)for(let i=ob.length-1;i>=0;i--){const x=ob[i];if(x&&kkIn(root,x))ob.splice(i,1)}}catch(e){}
 try{if(root.parent)root.parent.remove(root)}catch(e){}
 try{if(typeof items!=='undefined'&&items)items=items.filter(i=>!(i===root||i===o))}catch(e){}
 try{if(typeof CHARS!=='undefined'&&CHARS)for(let i=CHARS.length-1;i>=0;i--)if(CHARS[i]===root||CHARS[i]===o)CHARS.splice(i,1)}catch(e){}
 try{if(typeof BBS!=='undefined'&&BBS)for(let i=BBS.length-1;i>=0;i--)if(BBS[i]===root||BBS[i]===o)BBS.splice(i,1)}catch(e){}
 try{if(typeof curCH!=='undefined'&&(curCH===root||curCH===o))curCH=null}catch(e){}
 try{if(typeof curBB!=='undefined'&&(curBB===root||curBB===o))curBB=null}catch(e){}
 try{root.traverse(m=>{try{if(m.geometry&&m.geometry.dispose)m.geometry.dispose()}catch(e){};try{const mm=m.material;if(mm)(Array.isArray(mm)?mm:[mm]).forEach(x=>{if(!x)return;try{if(x.map&&x.map.dispose&&!(x.map.userData&&x.map.userData.cv))x.map.dispose()}catch(e){};try{x.dispose()}catch(e){}}) }catch(e){}})}catch(e){}
 try{select(null)}catch(e){}
 try{window.lyApi&&lyApi.apply&&lyApi.apply()}catch(e){}
 try{window.syncVP&&syncVP()}catch(e){}
 try{render()}catch(e){}
 close();
 return true;
}
window.kkDel=kkDel;
function vidSlot(o){
 try{const mesh=(o.isMesh?o:(o.children||[]).find(c=>c.isMesh&&c.material&&c.material.map));
  if(!mesh||!mesh.material||!mesh.material.map)return null;
  const tex=mesh.material.map,p=window.vidApi&&vidApi.pool||{};
  for(const k in p){if(p[k]&&p[k].tex===tex)return p[k]}}catch(e){}
 return null}
function target(){return vsel||cur()}
function kind(o){
 if(!o)return'';
 if(isVid(o))return'vid';
 const u=o.userData||{};
 if(u.light||u.pl)return'lamp';
 if(u.bb)return'vid';
 if(u.ch||u.pid!==undefined)return'char';
 if(u.decal)return'sign';
 return'obj';
}
const ICON={lamp:'💡',char:'🧍',obj:'📦',vid:'🎬',sign:'🪧'};
const LABEL={lamp:'لمبة',char:'كراكتر',obj:'جسم',vid:'سطح فيديو',sign:'نص/لوجو'};

/* ---------- الشكل ---------- */
const sh=document.createElement('div');sh.id='itp';sh.className='ku-card'; // ku-card: عشان md-ui مايضيفش هيدر سحب زيادة
sh.style.cssText='position:fixed;left:6px;right:6px;bottom:calc(72px + env(safe-area-inset-bottom,0px));z-index:26;display:none;flex-direction:column;max-height:60vh;background:rgba(18,21,26,.95);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border:1px solid var(--line,#2a3550);border-top:2px solid '+A+';border-radius:16px;color:var(--tx,#F1F5F9);font-size:13px;overflow:hidden;box-shadow:0 -10px 30px rgba(0,0,0,.5)';
document.body.appendChild(sh);

const hd=document.createElement('div');
hd.style.cssText='display:flex;align-items:center;gap:8px;padding:10px 12px 8px;border-bottom:1px solid rgba(255,255,255,.07);flex:none';
const gi=document.createElement('div');gi.id='itpic';gi.style.cssText='font-size:18px;line-height:1';
const nm=document.createElement('input');nm.id='itpname';nm.placeholder='اسم العنصر';
nm.style.cssText='flex:1;min-width:0;background:transparent;border:0;color:inherit;font:inherit;font-size:14px;font-weight:600;padding:3px 0';
nm.oninput=()=>{if(tab==='cam')return;const o=cur();if(o)o.userData.name=nm.value};
const chip=document.createElement('div');chip.id='itpchip';chip.style.cssText='font-size:10.5px;color:#8fa3b8;background:rgba(255,255,255,.07);padding:2px 7px;border-radius:6px;white-space:nowrap';
const xb=document.createElement('button');xb.textContent='×';xb.title='اقفل';xb.style.cssText='width:30px;height:30px;min-width:0;padding:0;border-radius:9px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);color:inherit;font-size:17px;line-height:1';
xb.onclick=()=>close();
hd.append(gi,nm,chip,xb);
const tabs=document.createElement('div');tabs.id='itptabs';
tabs.style.cssText='display:flex;gap:6px;padding:0 12px 8px;flex:none';
let tab='item';
const tb1=document.createElement('button'),tb2=document.createElement('button');
const TB=/** @type {Array<[HTMLButtonElement,string]>} */([[tb1,'item'],[tb2,'cam']]);TB.forEach(function(a){
 const b=a[0];b.dataset.tb=a[1];b.style.cssText='flex:1;padding:7px;font-size:12px;border-radius:9px';
 b.onclick=()=>{tab=a[1];paint()};tabs.appendChild(b)});
function tabLabels(){tb1.textContent=L('📦 العنصر','📦 Item');tb2.textContent=L('🎥 الكاميرا','🎥 Camera')}
tabLabels();
function paintTabs(){tabLabels();[tb1,tb2].forEach(b=>{const on=(b===tb1?'item':'cam')===tab;
 b.style.background=on?'#38BDF8':'rgba(255,255,255,.06)';b.style.color=on?'#06121D':'inherit';b.style.borderColor=on?'transparent':'rgba(255,255,255,.1)';b.style.fontWeight=on?'700':'400'})}
const bd=document.createElement('div');bd.id='itpbody';
bd.style.cssText='overflow:auto;-webkit-overflow-scrolling:touch;padding:10px 12px 14px;display:flex;flex-direction:column;gap:9px';
sh.append(hd,tabs,bd);

/* ---------- أدوات ---------- */
function row(label,node){
 const r=document.createElement('div');r.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:8px';
 const l=document.createElement('span');l.textContent=label;l.style.cssText='color:#9fb0c6;font-size:12px;white-space:nowrap';
 r.append(l,node);return r}
function slider(label,get,set,mn,mx,stp,fmt){
 const w=document.createElement('div');w.style.cssText='display:flex;align-items:center;gap:7px;flex:1;justify-content:flex-end;min-width:0';
 const i=document.createElement('input');i.type='range';i.min=mn;i.max=mx;i.step=stp;i.value=get();
 i.style.cssText='flex:1;max-width:165px;min-width:70px;accent-color:'+A+';background:transparent;border:0';
 const v=document.createElement('b');v.style.cssText='min-width:40px;text-align:end;font-size:11px;color:#8fa3b8;font-weight:600';
 const show=n=>{const x=(n==null||isNaN(+n))?0:+n;try{v.textContent=fmt?fmt(x):x.toFixed(2)}catch(e){v.textContent=String(x)}};
 show(+i.value);
 i.oninput=()=>{const n=+i.value;set(n);show(n)};
 w.append(i,v);return row(label,w)}
function btn(t,fn,on){
 const b=document.createElement('button');b.textContent=t;
 b.style.cssText='padding:10px 8px;font-size:12px;border-radius:10px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);color:inherit'+(on?';background:'+A+';color:#06121D;border-color:transparent;font-weight:700':'');
 b.onclick=fn;return b}
function grid(){const g=document.createElement('div');g.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:6px';[].forEach.call(arguments,b=>{if(b)g.appendChild(b)});return g}
function sec(t){const d=document.createElement('div');d.textContent=t;d.style.cssText='font-size:11px;color:#7f93a8;margin-top:3px';return d}
function hint(t){const d=document.createElement('div');d.textContent=t;d.style.cssText='font-size:12px;color:#8fa3b8;line-height:1.6';return d}

/* ---------- الرسم ---------- */
function paint(){
 paintTabs();
 if(tab==='cam'){camPaint();return}
 const o=target();bd.innerHTML='';
 if(!o){gi.textContent='👆';nm.value='';nm.placeholder='مفيش عنصر محدد';chip.textContent='—';
  bd.appendChild(hint('دوس على أي عنصر في المشهد، وبانله هتفتح هنا. كل إعدادات العنصر في مكان واحد.'));return}
 const k=kind(o);
 gi.textContent=ICON[k]||'📦';
 chip.textContent=LABEL[k]||'عنصر';
 if(document.activeElement!==nm)nm.value=String(o.userData.name||o.name||o.userData.key||o.userData.pm||LABEL[k]||'عنصر');

 /* عام */
 const vis=o.userData.vis!==0;
 bd.appendChild(grid(
  btn(vis?'👁 ظاهر':'🚫 مخفي',()=>{o.userData.vis=vis?0:1;try{window.lyApply&&lyApply()}catch(e){};try{render()}catch(e){}paint()}),
  btn('🗑 امسح',()=>{try{kkDel(o)}catch(e){try{console.warn('del',e)}catch(_){}}})
 ));
 const sc=()=>+(o.userData.sc||o.scale.x||1);
 bd.appendChild(slider(k==='char'?'الطول':'الحجم',sc,v=>{o.userData.sc=v;o.scale.setScalar(v);try{render()}catch(e){}},0.3,3,0.05,v=>v.toFixed(2)+'×'));
 bd.appendChild(grid(
  btn('⟲ لف',()=>{o.rotation.y-=Math.PI/12;try{render()}catch(e){}}),
  btn('⟳ لف',()=>{o.rotation.y+=Math.PI/12;try{render()}catch(e){}})
 ));

 /* لمبة */
 if(k==='lamp'){
  const pl=o.userData.pl;
  bd.appendChild(sec('اللمبة'));
  const on=!o.userData.loff;
  bd.appendChild(grid(
   btn(on?'💡 شغالة':'🌚 مقفولة',()=>{o.userData.loff=o.userData.loff?0:1;
    try{window.kuLampVis&&kuLampVis(o,o.userData.vis!==0,!!o.userData.loff)}catch(e){}
    try{render()}catch(e){}paint()}),
   btn(o.userData.hideMesh?'👁 رجّع الشكل':'🫥 اخفي الشكل بس',()=>{
    try{window.kuLampVis&&kuLampVis(o,!!o.userData.hideMesh,!!o.userData.loff)}catch(e){}
    try{render()}catch(e){}paint()})
  ));
  if(pl){
   bd.appendChild(slider('الشدة',()=>+(o.userData.base!=null?o.userData.base:pl.intensity),
    v=>{pl.intensity=v;o.userData.base=v;o.userData.last=v;try{render()}catch(e){}},0,8,0.1,v=>v.toFixed(1)));
   bd.appendChild(slider('الارتفاع',()=>o.position.y,v=>{o.position.y=v;o.userData.y=v;try{render()}catch(e){}},0,HH(),0.05,v=>v.toFixed(2)+'م'));
  }
  bd.appendChild(slider('رعشة',()=>+((o.userData.lk||{}).f||0),v=>{o.userData.lk=o.userData.lk||{k:'bulb'};o.userData.lk.f=v},0,1,0.05,v=>v.toFixed(2)));
  const cw=document.createElement('div');cw.style.cssText='display:flex;flex-wrap:wrap;gap:5px;justify-content:flex-end';
  [['أبيض',0xffffff],['دافي',0xffc080],['أحمر',0xff4040],['أزرق',0x3a6bff],['أخضر',0x30d070],['بنفسجي',0xb040ff],['سيان',0x20e0ff]].forEach(function(p){
   const b=document.createElement('button');b.title=String(p[0]);
   b.style.cssText='width:29px;height:29px;min-width:0;padding:0;border-radius:9px;border:2px solid rgba(255,255,255,.22);background:#'+p[1].toString(16).padStart(6,'0');
   b.onclick=()=>{try{window.lkRecolor?lkRecolor(o,p[1]):(pl&&pl.color.setHex(p[1]))}catch(e){};try{render()}catch(e){}paint()};
   cw.appendChild(b)});
  bd.appendChild(row('اللون',cw));
 }

 /* كراكتر */
 if(k==='char'){
  bd.appendChild(sec('الكراكتر'));
  bd.appendChild(grid(
   btn('🙂 محرر الفيسات',()=>{const b=$('qdopen');if(b)b.click()})
  ));
 }

 /* توهج لأي جسم/سطح */
 if(k==='obj'||k==='vid'||k==='sign'){
  const em=o.userData.em;
  bd.appendChild(sec('التوهج'));
  bd.appendChild(btn(em?'✨ التوهج شغال — اقفله':'✨ خلّيه متوهج',()=>{
   try{em?window.ltOffEm(o):window.ltSetEm(o,{})}catch(e){};try{render()}catch(e){}paint()}));
  if(em){
   bd.appendChild(slider('الشدة',()=>+em.i,v=>{em.i=v},0,6,0.1,v=>v.toFixed(1)));
   const ci=document.createElement('input');ci.type='color';ci.value=em.c||'#ffd9a0';
   ci.style.cssText='width:44px;height:29px;padding:0;border-radius:8px;border:1px solid rgba(255,255,255,.2);background:transparent';
   ci.oninput=()=>{em.c=ci.value};bd.appendChild(row('لون التوهج',ci));
   bd.appendChild(btn(em.lt?'💡 بينور اللي حواليه — اقفله':'💡 خلّيه ينور اللي حواليه',()=>{
    try{window.ltSetEm(o,{lt:em.lt?0:1})}catch(e){};paint()},!!em.lt));
  }
  if(k==='vid'){
   const slot=vidSlot(o);if(slot&&!o.userData.bb)o.userData.bb={v:slot.v,tex:slot.tex};
   const v=(o.userData.bb||{}).v;
   bd.appendChild(grid(
    btn('🗑 امسح السطح',()=>{try{kkDel(o)}catch(e){}}),
    btn('🎞 شيل الفيديو (السطح يفضل)',()=>{try{window.vidApi&&vidApi.clearSurface&&vidApi.clearSurface(o)}catch(e){};try{render()}catch(e){};paint()})
   ));
   if(v){
    bd.appendChild(sec('الفيديو'));
    bd.appendChild(grid(
     btn(v.paused?'▶ شغّل':'⏸ وقّف',()=>{try{v.paused?v.play():v.pause()}catch(e){};paint()}),
     btn(v.muted?'🔇 صوت مقفول':'🔊 صوت شغال',()=>{try{v.muted=!v.muted}catch(e){};paint()},!v.muted)
    ));
    bd.appendChild(slider('الصوت',()=>Math.round((v.volume||0)*100),x=>{try{v.volume=Math.max(0,Math.min(1,x/100));if(x>0)v.muted=false}catch(e){}},0,100,1,x=>x.toFixed(0)+'%'));
    bd.appendChild(btn(v.loop?'🔁 تكرار شغال':'🔁 خلّيه يكرر',()=>{try{v.loop=!v.loop}catch(e){};paint()},!!v.loop));
    bd.appendChild(btn('🎞 فيديو من جهازك',()=>{try{window.vidApi&&vidApi.fileInput&&vidApi.fileInput().click()}catch(e){}}));
   }
   bd.appendChild(btn('🎬 بانل الفيديو الكامل',()=>{const b=$('vidopen');if(b)b.click()}));
  }
 }

 const n=document.createElement('div');
 n.textContent='باقي الإعدادات (الخامات، الفيزيا، الحركة) في المراحل الجاية.';
 n.style.cssText='font-size:10.5px;color:#65788c;margin-top:2px';
 bd.appendChild(n);
}

/* ---------- الكاميرا ---------- */
function camPaint(){
 bd.innerHTML='';
 gi.textContent='🎥';chip.textContent='الكاميرا';nm.value='كاميرا المشهد';nm.placeholder='';
 // قراءة صريحة بالاسم بدل eval: نفس القيمتين اللي كان النص بيقراهم، من غير أي كود بيتنفّذ من نص
 const g=(n,d)=>{try{return n==='cam.fov'?cam.fov:n==='dist'?dist:d}catch(e){return d}};
 bd.appendChild(sec('الكاميرا'));
 bd.appendChild(slider('العدسة (FOV)',()=>+g('cam.fov',50),v=>{
  try{cam.fov=v;cam.updateProjectionMatrix();if(window.fcState&&fcState.on)fcState.fov=v}catch(e){}},20,95,1,v=>v.toFixed(0)+'°'));
 bd.appendChild(slider('المسافة',()=>+g('dist',6),v=>{try{dist=v}catch(e){}},1,25,0.1,v=>v.toFixed(1)+'م'));
 bd.appendChild(slider('ارتفاع النظر',()=>+g('tgt.y',1),v=>{try{tgt.y=v}catch(e){}},0,4,0.05,v=>v.toFixed(2)+'م'));
 bd.appendChild(slider('لف',()=>+g('yaw',0),v=>{try{yaw=v}catch(e){}},-3.2,3.2,0.01,v=>v.toFixed(2)));
 bd.appendChild(grid(
  btn('🎥 تسجيل الكاميرا',()=>{const b=$('bcam');if(b)b.click()}),
  btn('🕹 كاميرا حرة',()=>{try{const g2=window.kuApi&&kuApi.G&&kuApi.G.find(x=>x[0]==='move');
   const t=g2&&g2[3].find(t=>/كاميرا حرة/.test(t[1]));if(g2&&t)kuApi.showGrid(g2,t)}catch(e){}})
 ));
 const n=document.createElement('div');
 n.textContent='إعدادات الكاميرا للعرض كله، مش لعنصر واحد.';
 n.style.cssText='font-size:10.5px;color:#65788c;margin-top:2px';
 bd.appendChild(n);
}

/* ---------- فتح/قفل ----------
   بانلز قديمة بتطلع لوحدها مع اختيار أي عنصر (#olp المكونات، #lp الإضاءة) وبتتقفل
   مع بانل العنصر عشان مفيش تراكم. بترجع زي ما كانت لما نقفل. */
const OLD=['olp','lp'];
try{const st=document.createElement('style');st.id='kk-itp-css';
 st.textContent='body.itp-open #olp,body.itp-open #lp{display:none!important}';
 document.head.appendChild(st)}catch(e){}
let saved={};
function hideOld(){
 if(sh.style.display!=='flex')return;
 OLD.forEach(id=>{const e=$(id);if(!e)return;
  if(e.style.display!=='none'){if(saved[id]===undefined)saved[id]=e.style.display;e.style.display='none'}});
}
function showOld(){
 OLD.forEach(id=>{const e=$(id);if(e&&saved[id]!==undefined){e.style.display=saved[id]}});
 saved={};
}
function open(){paint();sh.style.display='flex';try{document.body.classList.add('itp-open')}catch(e){}hideOld()}
function close(){sh.style.display='none';vsel=null;try{document.body.classList.remove('itp-open')}catch(e){}showOld()}

/* ---------- زرار ⚙ في شريط التحديد ---------- */
function putBtn(){
 const sb=$('ku-sel');
 if(!sb){setTimeout(putBtn,700);return}
 if($('itopen'))return;
 const b=document.createElement('button');b.id='itopen';b.textContent='⚙';b.title='إعدادات العنصر';
 b.style.cssText='min-width:36px;padding:8px;font-size:15px';
 b.onclick=()=>{if(sh.style.display==='flex')close();else open()};
 sb.appendChild(b);
}
putBtn();setInterval(putBtn,1500);

/* ---------- يتابع التحديد ---------- */
try{const _s=select;select=function(o){_s(o);vsel=null;if(sh.style.display==='flex')paint()}}catch(e){}

/* ---------- لمس سطح الفيديو يفتح بانله ---------- */
(function(){
 function tap(e){
  try{
   if(e.target&&e.target.closest&&e.target.closest('#itp'))return;
   const vs=vidList();if(!vs.length)return;
   const cv=document.getElementById('c');if(!cv)return;
   const r=cv.getBoundingClientRect();
   const nx=((e.clientX-r.left)/r.width)*2-1,ny=-((e.clientY-r.top)/r.height)*2+1;
   if(typeof ray==='undefined'||typeof cam==='undefined')return;
   ray.setFromCamera({x:nx,y:ny},cam);
   const hit=ray.intersectObjects(vs,true)[0];if(!hit)return;
   let o=hit.object;while(o&&vs.indexOf(o)<0)o=o.parent;
   if(!o)return;
   vsel=o;e.stopPropagation();e.preventDefault();
   open();
  }catch(err){}
 }
 document.addEventListener('pointerdown',tap,true);
})();

/* ---------- يتابع تغيير اللغة ---------- */
window.addEventListener('kk-lang',function(){try{if(sh.style.display==='flex')paint()}catch(e){}});

setInterval(hideOld,700);
window.itApi={open,close,paint,kind,el:sh};
;(function(){if(document.getElementById('kk-item3-ld'))return;const s2=document.createElement('script');s2.id='kk-item3-ld';s2.src='models-data/md-item3.js';document.body.appendChild(s2)})();
})();

/* ---- i18n batch: delete buttons ---- */
(function(){const M={'🗑 امسح':'🗑 Delete','🗑 امسح السطح':'🗑 Delete surface','🎞 شيل الفيديو (السطح يفضل)':'🎞 Remove video (keep surface)','سطح فاضي':'Empty surface','مفيش عنصر محدد':'Nothing selected'};
 let t=0;const go=()=>{try{if(window.kuT&&kuT.add){kuT.add({en:M});return true}}catch(e){};return false};
 if(!go()){const iv=setInterval(()=>{if(go()||++t>40)clearInterval(iv)},400)}})();
