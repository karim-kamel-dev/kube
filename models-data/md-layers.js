// 🗂 أوتلاينر زي بليندر: شجرة طبقات جوه بعض + سحب للأجسام وإعادة ترتيب + إظهار/قفل/تسمية. من غير حد لعدد الطبقات
(function(){
"use strict";
if(window.__outliner)return;window.__outliner=1;
const $=id=>document.getElementById(id);
// عقدة 0 = جذر المشهد. كل طبقة {id,n,v,l,p,o}
const LY=[{id:0,n:'🌐 المشهد',v:1,l:0,p:-1,o:0}];
let nid=1,act=1;
function mkLayer(name,parent){
 const L={id:nid,n:name||('طبقة '+nid),v:1,l:0,p:(parent==null?0:parent),o:LY.length};
 nid++;LY.push(L);return L;
}
mkLayer('طبقة 1',0);
const byId=id=>LY.find(L=>L.id===id)||LY[0];
const kids=p=>LY.filter(L=>L.p===p).sort((a,b)=>a.o-b.o);
function depthOf(L){let d=0,p=L.p;while(p>=0&&d<20){d++;p=(byId(p).p)}return d}
function chainOK(L){let p=L;while(p){if(!p.v)return false;if(p.p<0)break;p=byId(p.p)}return true}
function lockedChain(L){let p=L;while(p){if(p.l)return true;if(p.p<0)break;p=byId(p.p)}return false}
const lyOf=o=>{const v=o.userData.ly;return (v==null||v===undefined)?1:v};
// لمبة: نخفي المجسم من المشهد بس، والضوء يفضل شغال
if(!window.kuLampVis)window.kuLampVis=function(o,shown,lightOff){
 if(!o)return false;
 const u=o.userData||{},isL=!!(u.pl||u.light);
 if(!isL){o.visible=shown;return false}
 u.hideMesh=!shown;o.visible=true;
 o.traverse(c=>{if(c!==o&&(c.isMesh||c.isPoints||c.isLine))c.visible=shown});
 const off=!!(lightOff||u.loff);u.lightOff=off;
 o.traverse(c=>{if(c.isLight)c.visible=!off});
 return true;
};

const ICON=o=>o.userData.light?'💡':o.userData.car?'🚗':((o.userData.ch||o.userData.pid!==undefined)?'🧍':(o.userData.decal?'🪧':'📦'));
const NAMEOF=(o,i)=>String(o.userData.name||o.userData.key||o.userData.pm||('عنصر '+(i+1)));
function lightOffChain(L){let p=L;while(p){if(p.lf)return true;if(p.p<0)break;p=byId(p.p)}return false}
// «مضيء» = لمبة (ليها نور) أو مادة بتشع نور بنفسها (emissive)
function isLum(o){
 const u=o.userData||{};if(u.light||u.pl)return true;
 let em=false;try{o.traverse(c=>{if(em||!c.material)return;const arr=Array.isArray(c.material)?c.material:[c.material];
  for(const m of arr){if(!m||!m.emissive)continue;const e=m.emissive;const i=(m.emissiveIntensity==null?1:m.emissiveIntensity);
   if(i>0.05&&(e.r+e.g+e.b)*i>0.08){em=true;break}}})}catch(e){}
 return em}
let LUM=new Set();
function subtree(id,out){out.push(id);kids(id).forEach(k=>subtree(k.id,out));return out}
function layerHasLum(id){const ids=new Set(subtree(id,[]));for(const o of LUM)if(ids.has(lyOf(o)))return true;return false}
function apply(){
 items.forEach(o=>{const L=byId(lyOf(o));const v=chainOK(L)&&o.userData.vis!==0;window.kuLampVis(o,v,lightOffChain(L))});
 if(sel&&!sel.visible)select(null);
}
function assignNew(){items.forEach(o=>{if(o.userData.ly===undefined)o.userData.ly=act;if(o.userData.vis===undefined)o.userData.vis=1;if(o.userData.lk===undefined)o.userData.lk=0;if(o.userData.lo===undefined)o.userData.lo=0})}
setInterval(assignNew,500);

const pd=document.createElement('div');pd.id='lyp';
pd.style.cssText='display:none;position:fixed;top:92px;right:6px;z-index:9;background:#12161ef2;border:1px solid #2a3550;border-radius:12px;padding:6px;flex-direction:column;gap:5px;color:#dde;font-size:13px;width:min(340px,94vw);max-height:76vh;overflow:hidden';
document.body.appendChild(pd);
const EXP=new Set([0,1]);let q='',sig='';
const B=(txt,st)=>{const b=document.createElement('button');b.type='button';b.textContent=txt;b.style.cssText='background:#1e2532;color:#dde;border:1px solid #2a3550;border-radius:6px;font-size:11px;padding:2px 4px;line-height:1.1;'+(st||'');return b};
const row=(st)=>{const d=document.createElement('div');d.style.cssText='display:flex;gap:3px;align-items:center;border-radius:6px;padding:1px 2px;'+(st||'');return d};
const txt=(t,st)=>{const s=document.createElement('span');s.textContent=t;s.style.cssText=st||'';return s};

function itemsIn(id){return items.map((o,k)=>({o,k})).filter(x=>lyOf(x.o)===id).sort((a,b)=>(a.o.userData.lo||0)-(b.o.userData.lo||0))}
function match(o,k){if(!q)return true;return (NAMEOF(o,k)+' '+ICON(o)+' '+(o.userData.car||'')).toLowerCase().indexOf(q.toLowerCase())>=0}

// ------- سحب -------
function startDrag(e,payload,label){
 e.preventDefault();e.stopPropagation();
 const sx=e.clientX,sy=e.clientY;let active=0;
 const gh=document.createElement('div');gh.textContent=label;
 gh.style.cssText='position:fixed;z-index:99;background:#38BDF8;color:#04121e;font-size:12px;font-weight:bold;padding:3px 8px;border-radius:6px;pointer-events:none;display:none;left:'+(e.clientX+12)+'px;top:'+(e.clientY+12)+'px';
 document.body.appendChild(gh);
 const clear=()=>{pd.querySelectorAll('[data-ly]').forEach(el=>el.style.outline='')};
 const mv=ev=>{
  if(!active&&Math.hypot(ev.clientX-sx,ev.clientY-sy)>6){active=1;gh.style.display='block'}
  if(!active)return;
  gh.style.left=(ev.clientX+12)+'px';gh.style.top=(ev.clientY+12)+'px';
  clear();const el=document.elementFromPoint(ev.clientX,ev.clientY);const tr=el&&el.closest?el.closest('[data-ly]'):null;if(tr)tr.style.outline='2px solid #38BDF8';
 };
 const up=ev=>{
  document.removeEventListener('pointermove',mv);document.removeEventListener('pointerup',up);document.removeEventListener('pointercancel',up);
  gh.remove();clear();
  if(!active)return;
  const el=document.elementFromPoint(ev.clientX,ev.clientY);const tr=el&&el.closest?el.closest('[data-ly]'):null;
  if(!tr)return;
  const target=+tr.dataset.ly;
  payload(target);
 };
 document.addEventListener('pointermove',mv);document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up);
}
function moveLayerTo(srcId,targetId){
 if(srcId===targetId)return;
 const S=byId(srcId);if(S.id===0)return;
 // ممنوع أحط طبقة جوه فرع منها
 let p=targetId;while(p>0){if(p===srcId)return;p=byId(p).p}
 S.p=targetId;S.o=LY.length;EXP.add(targetId);apply();render();
}
function reorder(list,idx,dir){
 const a=list.slice();const j=idx+dir;if(j<0||j>=a.length)return;
 const t=a[idx].o;a[idx].o=a[j].o;a[j].o=t;
}
function moveItem(o,dir){
 const sib=itemsIn(lyOf(o));const i=sib.findIndex(x=>x.o===o);
 if(i<0)return;reorder(sib.map(x=>x.o),i,dir);apply();render();
}

function itemRow(o,k){
 const r=row(o===sel?'background:#2b4a8a':'');
 const hd=B('⠿','cursor:grab');hd.title='اسحب لنقله لطبقة';
 hd.addEventListener('pointerdown',e=>startDrag(e,t=>{o.userData.ly=t;EXP.add(t);apply();render()},ICON(o)+' '+NAMEOF(o,k)));
 r.appendChild(hd);
 const nm=document.createElement('button');nm.type='button';nm.textContent=ICON(o)+' '+NAMEOF(o,k);
 nm.style.cssText='flex:1;text-align:right;background:none;border:0;color:#dde;font-size:12px;padding:1px 0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis';
 nm.onclick=()=>{select(o);render();try{if(window.itApi)itApi.open()}catch(e){}};
 let tm=null;nm.onpointerdown=()=>{tm=setTimeout(()=>{const s=prompt('اسم العنصر',NAMEOF(o,k));if(s){o.userData.name=s.slice(0,30);render()}},700)};
 nm.onpointerup=nm.onpointerleave=nm.onpointercancel=()=>clearTimeout(tm);
 r.appendChild(nm);
 const ey=B(o.userData.vis===0?'🚫':'👁');ey.title='إخفاء جزئي: يخفي المجسم والنور يفضل شغال';
 ey.onclick=()=>{o.userData.vis=o.userData.vis===0?1:0;apply();render()};r.appendChild(ey);
 if(o.userData.light||o.userData.pl){const lb=B(o.userData.loff?'🌚':'💡');lb.title='نور اللمبة: اقفله ومع الإخفاء يبقى إخفاء كلي';lb.onclick=()=>{o.userData.loff=o.userData.loff?0:1;apply();render()};r.appendChild(lb)}
 const lk=B(o.userData.lk?'🔒':'🔓');lk.onclick=()=>{o.userData.lk=o.userData.lk?0:1;if(o.userData.lk&&sel===o)select(null);render()};r.appendChild(lk);
 const up=B('▲');up.onclick=()=>moveItem(o,-1);r.appendChild(up);
 const dn=B('▼');dn.onclick=()=>moveItem(o,1);r.appendChild(dn);
 const dl=B('🗑');dl.onclick=()=>{select(o);if(sel===o){$('del').click()}render()};r.appendChild(dl);
 return r;
}

function layerRow(L){
 const d=depthOf(L);
 const r=row(L.id===act?'background:#22304a':'');r.dataset.ly=String(L.id);
 r.style.paddingRight=(2+d*12)+'px';
 const ch=kids(L.id);
 const ar=B(EXP.has(L.id)?'▾':'▸');ar.onclick=()=>{EXP.has(L.id)?EXP.delete(L.id):EXP.add(L.id);render()};r.appendChild(ar);
 const cnt=itemsIn(L.id).length;
 const nm=document.createElement('button');nm.type='button';nm.textContent=L.n+(cnt?' ('+cnt+')':'');
 nm.style.cssText='flex:1;text-align:right;background:none;border:0;color:'+(L.id===act?'#fff':'#dde')+';font-size:12px;padding:1px 0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis';
 nm.onclick=()=>{act=L.id;render()};
 let tm=null;nm.onpointerdown=()=>{tm=setTimeout(()=>{const s=prompt('اسم الطبقة',L.n);if(s){L.n=s.slice(0,24);render()}},700)};
 nm.onpointerup=nm.onpointerleave=nm.onpointercancel=()=>clearTimeout(tm);
 r.appendChild(nm);
 const ey=B(L.v?'👁':'🚫');ey.title='إخفاء جزئي للطبقة: يخفي المجسمات ونور المصابيح يفضل شغال';
 ey.onclick=()=>{L.v=L.v?0:1;apply();render()};r.appendChild(ey);
 if(layerHasLum(L.id)){const lf=B(L.lf?'🌚':'💡');lf.title='نور الطبقة: اقفله ومع إخفاء الطبقة يبقى إخفاء كلي';lf.onclick=()=>{L.lf=L.lf?0:1;apply();render()};r.appendChild(lf)}
 const lk=B(L.l?'🔒':'🔓');lk.onclick=()=>{L.l=L.l?0:1;if(L.l&&sel&&lyOf(sel)===L.id)select(null);apply();render()};r.appendChild(lk);
 if(L.id!==0){
  const hd=B('⠿','cursor:grab');hd.title='اسحب الطبقة جوه طبقة تانية';
  hd.addEventListener('pointerdown',e=>startDrag(e,t=>moveLayerTo(L.id,t),'📁 '+L.n));
  r.appendChild(hd);
 }
 r.ondragover=e=>{e.preventDefault()};
 const box=document.createElement('div');box.appendChild(r);
 if(L.id===act){
  const r2=row('background:#1b2436;padding-right:'+(8+d*12)+'px');
  const add=B('＋ طبقة جواها');add.onclick=()=>{mkLayer('طبقة '+nid,L.id);EXP.add(L.id);render()};r2.appendChild(add);
  const mv=B('⤵ انقل المختار هنا');mv.onclick=()=>{if(sel){sel.userData.ly=L.id;sel.userData.lo=itemsIn(L.id).length;EXP.add(L.id);apply();render()}};r2.appendChild(mv);
  if(L.id!==0){
   const u=B('⬆');u.onclick=()=>{reorder(kids(L.p),kids(L.p).findIndex(x=>x.id===L.id),-1);render()};r2.appendChild(u);
   const dn2=B('⬇');dn2.onclick=()=>{reorder(kids(L.p),kids(L.p).findIndex(x=>x.id===L.id),1);render()};r2.appendChild(dn2);
   const dl=B('🗑');dl.onclick=()=>{
    const kill=[];(function walk(id){kids(id).forEach(k=>{kill.push(k.id);walk(k.id)})})(L.id);
    items.forEach(o=>{if(kill.indexOf(lyOf(o))>=0||lyOf(o)===L.id)o.userData.ly=L.p>=0?L.p:0});
    kill.push(L.id);
    for(let i=LY.length-1;i>=0;i--)if(kill.indexOf(LY[i].id)>=0)LY.splice(i,1);
    act=0;EXP.delete(L.id);apply();render()};
   r2.appendChild(dl);
  }
  box.appendChild(r2);
 }
 if(EXP.has(L.id)){
  kids(L.id).forEach(k=>box.appendChild(layerRow(k)));
  const its=itemsIn(L.id).filter(x=>match(x.o,x.k));
  its.forEach(x=>{const ir=itemRow(x.o,x.k);ir.style.paddingRight=(16+d*12)+'px';box.appendChild(ir)});
  if(!its.length&&!kids(L.id).length)box.appendChild(txt(q?'— مفيش نتايج':'— فاضية','font-size:11px;color:#6b7a90;padding:1px 0 1px '+(18+d*12)+'px'));
 }
 return box;
}

function render(){
 if(pd.style.display!=='flex')return;
 LUM=new Set(items.filter(isLum));
 pd.innerHTML='';
 const hd=row('justify-content:space-between;background:#1a2130;padding:5px');
 const grip=B('⠿','font-size:12px;padding:1px 6px;cursor:grab');grip.title='اسحب لتحريك اللوحة';
 grip.addEventListener('pointerdown',e=>{e.preventDefault();const rc=pd.getBoundingClientRect();const dx=e.clientX-rc.left,dy=e.clientY-rc.top;
  const mv=ev=>{pd.style.left=Math.max(0,Math.min(innerWidth-60,ev.clientX-dx))+'px';pd.style.top=Math.max(0,Math.min(innerHeight-60,ev.clientY-dy))+'px';pd.style.right='auto'};
  const up=()=>{document.removeEventListener('pointermove',mv);document.removeEventListener('pointerup',up)};
  document.addEventListener('pointermove',mv);document.addEventListener('pointerup',up)});
 hd.appendChild(grip);
 const t=document.createElement('b');t.textContent='🗂 المشهد';hd.appendChild(t);
 const x=B('×','padding:1px 8px');x.onclick=()=>{pd.style.display='none'};hd.appendChild(x);pd.appendChild(hd);
 const sb=row();
 const inp=document.createElement('input');inp.type='text';inp.placeholder='بحث…';inp.value=q;
 inp.style.cssText='flex:1;min-width:0;background:#0f131a;color:#eef;border:1px solid #2a3550;border-radius:6px;padding:4px 6px;font-size:12px';
 inp.oninput=()=>{q=inp.value;render()};sb.appendChild(inp);
 const nb=B('＋ طبقة');nb.onclick=()=>{mkLayer('طبقة '+nid,0);EXP.add(0);render()};sb.appendChild(nb);
 pd.appendChild(sb);
 const body=document.createElement('div');body.style.cssText='display:flex;flex-direction:column;gap:1px;overflow-y:auto;max-height:calc(76vh - 92px)';pd.appendChild(body);
 const root=layerRow(LY[0]);body.appendChild(root);
 try{const DS=window.decApi&&window.decApi.DS;
  if(DS&&DS.list.some(x=>x.placed)){
   body.appendChild(txt('🪧 نصوص ولوجوهات','font-size:12px;color:#9cf;background:#182031;border-radius:6px;padding:3px'));
   DS.list.forEach((dd,i)=>{if(!dd.placed)return;const r=row();
    r.appendChild(txt(dd.kind==='text'?'🔤 '+String(dd.text||'').slice(0,16):'🖼 لوجو','flex:1;font-size:12px;padding:1px 0 1px 14px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis'));
    const ey=B(dd.mesh&&dd.mesh.visible?'👁':'🚫');ey.onclick=()=>{if(dd.mesh)dd.mesh.visible=!dd.mesh.visible;render()};r.appendChild(ey);
    const dl=B('🗑');dl.onclick=()=>{window.decApi.del(i);render()};r.appendChild(dl);
    body.appendChild(r)})}
 }catch(e){/* probe: intentional, nothing to report */}
 try{const F=window.fxCloth_&&window.fxCloth_();
  if(F&&F.cloth){const r=row();r.appendChild(txt('🧣 قماش','flex:1;font-size:12px;padding:1px 0 1px 14px'));
   const k=B('❌');k.onclick=()=>{window.fxKill&&window.fxKill();render()};r.appendChild(k);body.appendChild(r)}
 }catch(e){/* probe: intentional, nothing to report */}
 if(!items.length)body.appendChild(txt('المشهد فاضي — ضيف حاجة','font-size:12px;color:#6b7a90;padding:6px 2px'));
 const hint=txt('العين: تخفي المجسم بس والنور يفضل شغال · زرار اللمبة: يقفل النور (مع العين = إخفاء كلي)','font-size:10.5px;color:#8aa;line-height:1.35;padding:3px 2px');
 pd.appendChild(hint);
 sig=signature();
}
function signature(){
 let s='';
 items.forEach((o,k)=>{s+=k+':'+lyOf(o)+':'+(o.visible?1:0)+':'+(o.userData.hideMesh?1:0)+':'+(o.userData.loff?1:0)+':'+(o.userData.vis===0?0:1)+':'+(o.userData.lk?1:0)+':'+(o.userData.lo||0)+':'+NAMEOF(o,k)+';'});
 s+='|'+LY.map(L=>L.id+','+L.n+','+L.v+','+L.l+','+L.lf+','+L.p+','+L.o).join('/')+'|'+act+'|'+q+'|'+[...EXP].join(',')+'|'+(sel?items.indexOf(sel):-1);
 return s;
}

// قفل: جسم في طبقة مقفولة (أو فرع مقفول) أو جسم مقفول ميتحددش
const _s=select;select=function(o){if(o){if(lockedChain(byId(lyOf(o)))||o.userData.lk)return}_s(o)};

// حفظ/تحميل: طبقات + حالة كل جسم + عربيات المكتبة (اللي البرنامج ما كانش بيحفظها)
const _js=JSON.stringify;
JSON.stringify=function(v,...a){
 if(v&&typeof v==='object'&&Array.isArray(v.items)&&v.kf!==undefined&&v.W!==undefined){
  try{
   const nonCar=items.filter(o=>!o.userData.glb);
   v.items.forEach((rec,i)=>{const o=nonCar[i];if(!o)return;rec.ly=lyOf(o);rec.vis=o.userData.vis===0?0:1;rec.lk=o.userData.lk?1:0;rec.lo=o.userData.lo||0});
   if(!v.__carsDone){v.__carsDone=1;
   items.filter(o=>o.userData.glb&&o.userData.car).forEach(o=>{
    v.items.push({gcar:o.userData.car,x:o.position.x,z:o.position.z,r:o.rotation.y,s:o.userData.sc||1,ly:lyOf(o),vis:o.userData.vis===0?0:1,lk:o.userData.lk?1:0,lo:o.userData.lo||0})});}
   v.LY={nodes:LY.map(L=>[L.id,L.n,L.v,L.l,L.p,L.o]),n:nid};
  }catch(e){window.__kkErr&&window.__kkErr('md-layers:228',e)}
 }
 return _js.call(this,v,...a)};

const _lr=window.loadRoom;
window.loadRoom=function(d){
 window.__lrCount=(window.__lrCount||0)+1;
 let cars=[];
 try{if(d&&Array.isArray(d.items)){cars=d.items.filter(i=>i.gcar);d.items=d.items.filter(i=>!i.gcar)}}catch(e){}
 try{items.filter(o=>o.userData.glb&&o.userData.car).forEach(o=>{try{furn.remove(o)}catch(e){}});items=items.filter(o=>!(o.userData.glb&&o.userData.car))}catch(e){window.__kkErr&&window.__kkErr('md-layers:244',e)}
 const oldCars=new Set(items.filter(o=>o.userData.car));
 _lr(d);
 // شيل أي عربية قديمة فاضلة (بعض نسخ loadRoom مبتنضفش العربيات)
 try{items.slice().forEach(o=>{if(oldCars.has(o)){try{furn.remove(o)}catch(e){}const i=items.indexOf(o);if(i>=0)items.splice(i,1)}})}catch(e){}
 try{
  if(d&&d.LY&&d.LY.nodes){
   LY.length=0;(d.LY.nodes||[]).forEach(x=>LY.push({id:x[0],n:x[1],v:x[2],l:x[3],p:x[4],o:x[5]}));
   if(!LY.length)LY.push({id:0,n:'🌐 المشهد',v:1,l:0,p:-1,o:0});
   nid=(d.LY.n||(Math.max.apply(null,LY.map(L=>L.id))+1));act=1;EXP.clear();EXP.add(0);EXP.add(1);
  }
  const nonCar=items.filter(o=>!o.userData.glb);
  (d.items||[]).forEach((rec,i)=>{const o=nonCar[i];if(!o)return;
   if(rec.ly!=null)o.userData.ly=rec.ly;o.userData.vis=rec.vis===0?0:1;o.userData.lk=rec.lk?1:0;o.userData.lo=rec.lo||0});
  cars.forEach(c=>{try{Promise.resolve(addCar(c.gcar,c.x,c.z,c.r||0,c.s||1)).then(o=>{if(!o)return;
   o.userData.ly=(c.ly!=null?c.ly:1);o.userData.vis=c.vis===0?0:1;o.userData.lk=c.lk?1:0;o.userData.lo=c.lo||0;
   items.slice().forEach(x=>{if(x!==o&&x.userData.car===o.userData.car&&Math.abs(x.position.x-o.position.x)<.02&&Math.abs(x.position.z-o.position.z)<.02){try{furn.remove(x)}catch(e){}const i=items.indexOf(x);if(i>=0)items.splice(i,1)}});
   apply();render()})}catch(e){}});
  apply();render();
 }catch(e){window.__kkErr&&window.__kkErr('md-layers:249',e)}
 return d};
window.lyDump=()=>({LY,act});window.lyApply=apply;window.lyOpen=()=>{assignNew();pd.style.display='flex';render()};
window.lyApi={add:(parent,name)=>mkLayer(name,parent==null?0:parent),setAct:id=>{act=id;render()},nodes:()=>LY,apply:apply,refresh:render};

try{const _st=document.createElement('style');_st.textContent='#olfromly{display:none!important}';document.head.appendChild(_st)}catch(e){}
const dl=$('del'),b=document.createElement('button');b.id='lyopen';b.textContent='🗂 الطبقات';
(dl?dl.parentNode:document.body).insertBefore(b,dl);
const actP=()=>{if(pd.style.display==='flex'){pd.style.display='none'}else{assignNew();pd.style.display='flex';render()}};
if(window.kkAct)window.kkAct['#lyopen']=actP;b.onclick=actP;
setInterval(()=>{
 assignNew();
 const old=[...document.querySelectorAll('button')].find(x=>/المكونات|Components/.test(x.textContent||'')&&x.id!=='lyopen');
 if(old&&old.style.display!=='none')old.style.display='none';
 if(pd.style.display!=='flex')return;
 const ae=document.activeElement;if(ae&&ae.tagName==='INPUT'&&pd.contains(ae))return;
 const s=signature();if(s!==sig){sig=s;render()}
},700);
})();
;(function(){const s=document.createElement("script");s.src="models-data/md-mat.js";document.body.appendChild(s)})();
;(function(){const s=document.createElement("script");s.src="models-data/md-addons.js";document.body.appendChild(s)})();

;(function(){let n=0;const go=()=>{n++;try{const s=document.createElement("script");s.src="models-data/md-view.js?v="+(window.KKV||3)+"&n="+n;(document.head||document.documentElement).appendChild(s)}catch(e){window.__kkErr&&window.__kkErr('md-layers:285',e)}};
 go();const iv=setInterval(()=>{if(window.vwApi||n>=6){clearInterval(iv);return}go()},2000)})();
;(function(){let n=0;const go=()=>{n++;try{const s=document.createElement("script");s.src="models-data/md-render.js?v="+(window.KKV||1)+"&n="+n;(document.head||document.documentElement).appendChild(s)}catch(e){window.__kkErr&&window.__kkErr('md-layers:287',e)}};
 go();const iv=setInterval(()=>{if(window.rrApi||n>=6){clearInterval(iv);return}go()},2000)})();
;(function(){let n=0;const go=()=>{n++;try{const s=document.createElement("script");s.src="models-data/md-video.js?v="+(window.KKV||1)+"&n="+n;(document.head||document.documentElement).appendChild(s)}catch(e){window.__kkErr&&window.__kkErr('md-layers:289',e)}};
 go();const iv=setInterval(()=>{if(window.vidApi||n>=6){clearInterval(iv);return}go()},2000)})();
