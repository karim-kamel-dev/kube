// ===== عمليات المشهد: تراجع شامل، اختيار متعدد، نسخ/لصق/تكرار، محاذاة =====
(function(){
"use strict";
const $=id=>document.getElementById(id);
const nG=()=>items.filter(o=>!o.userData.glb);
// ---------- تراجع/إعادة شامل ----------
// mesh edits (move, extrude, inset, bevel, loop cut, heal) live in the geometry, so history keeps it too.
// The geometry side of a step is a Hist entry (md-hist.js): a hash when nothing moved, the vertices that
// moved when a few did, one copy of each side when the whole body changed. A sculpt body is not measured
// here at all: it hands its own stroke entry in through opsApi.pushSculpt.
const H=window.Hist;
function gsnap(o){
 if(o.userData.scl)return undefined;
 if(!o.userData.edited&&!o.userData.shape)return undefined;
 const a=[];
 try{o.traverse(m=>{if(!m.isMesh||m.userData.shadow||!m.geometry||!m.geometry.attributes||!m.geometry.attributes.position)return;
  const ent=H.entry(m.geometry);if(!ent)return;a.push({m,geo:m.geometry,ent})})}catch(e){}
 if(!a.length)return undefined;
 Object.defineProperty(a,'toJSON',{value:()=>a.map(x=>x.ent.sig),enumerable:false});return a}
function gset(o,gs,dir){
 if(!gs)return;
 let any=false;
 gs.forEach(x=>{if(!x||!x.geo)return;
  const m=x.m;
  if(m&&m.geometry!==x.geo)m.geometry=x.geo;
  if(!H.apply(x.ent,dir===undefined?-1:dir))return;
  any=true;
  // the picking tree and the bounds were built from the vertices that just moved
  if(o.userData.scl){try{x.geo.boundingSphere=null;x.geo.boundingBox=null;if(x.geo.boundsTree)x.geo.boundsTree=null}catch(e){}return}
  try{x.geo.computeVertexNormals();x.geo.computeBoundingSphere();x.geo.computeBoundingBox();if(x.geo.boundsTree)x.geo.boundsTree=null}catch(e){}
 });
 if(any){o.userData.edited=true;afterGeom(o)}
}
// the one place that says a body's vertices moved. A sculpt body asks its own module and never rebuilds
// the mesh editor's cage: that rebuild is what made an undo on a heavy body take seconds. Every other
// body keeps it, because that is how the editor re-reads the new geometry.
function afterGeom(o){
 if(o.userData.scl){
  try{if(typeof window.sclAfterGeom==='function')window.sclAfterGeom(o)}catch(e){}
  try{o.traverse(m=>{if(m.isMesh&&m.geometry){m.geometry.boundingSphere=null;m.geometry.boundingBox=null}})}catch(e){}
  return;
 }
 try{if(window.edApi&&edApi.isOn()){edApi.exit();edApi.enter(o)}}catch(e){}
}
function st(o){const u=o.userData,pl=u.pl;return{gs:gsnap(o),p:o.position.toArray(),r:[o.rotation.x,o.rotation.y,o.rotation.z],s:o.scale.toArray(),col:u.col,mt:u.mt,em:u.em,ly:u.ly,sc:u.sc,qo:u.qed?J(u.qed.ops):undefined,ak:u.ak?J(u.ak):undefined,li:pl?(u.base!==undefined?u.base:pl.intensity):undefined,lc:pl?pl.color.getHex():undefined}}
function snap(){const m=new Map();items.forEach(o=>m.set(o,st(o)));return m}
const J=x=>{try{return JSON.stringify(x)}catch(e){return ''}};
let last=snap(),lastJ=J([...last.values()]),prevTick=lastJ,U=[],R=[],down=0,busy=0;
window.addEventListener('pointerdown',()=>{flush();down++},true);
window.addEventListener('pointerup',()=>down=Math.max(0,down-1),true);
window.addEventListener('pointercancel',()=>down=Math.max(0,down-1),true);
window.addEventListener('keydown',e=>{if(!e.ctrlKey&&!e.metaKey&&!e.altKey)flush()},true);
function diff(a,b){const added=[...b.keys()].filter(o=>!a.has(o)),removed=[...a.keys()].filter(o=>!b.has(o));
 const ch=[];b.forEach((s,o)=>{if(a.has(o)&&J(a.get(o))!==J(s))ch.push({o,b:a.get(o),a:s})});return{added,removed,ch}}
// ---------- what the history costs, and the ceiling on it ----------
// A step's bytes are the Hist entries it holds, counted once even when both sides of the step share one.
// The ceiling is a budget, not a count: forty steps of a light room and forty steps of a sculpted body
// cannot both be 80 records, so the oldest steps go when the bytes pass it.
function recBytes(d){
 if(d.__b!==undefined)return d.__b;
 if(d.custom){const n=d.custom.bytes||0;try{Object.defineProperty(d,'__b',{value:n,enumerable:false})}catch(e){d.__b=n}return n}
 let n=0;const seen=new Set();
 (d.ch||[]).forEach(c=>{[c.b,c.a].forEach(s=>{if(!s||!s.gs)return;
  s.gs.forEach(x=>{if(!x||!x.ent||seen.has(x.ent))return;seen.add(x.ent);n+=H.bytes(x.ent)})})});
 try{Object.defineProperty(d,'__b',{value:n,enumerable:false})}catch(e){d.__b=n}
 return n}
function histStats(){
 let n=0;U.forEach(d=>n+=recBytes(d));R.forEach(d=>n+=recBytes(d));
 return {records:U.length,redo:R.length,bytes:n,mb:+(n/1048576).toFixed(2),budgetMB:(window.__undoBudgetMB||96)};
}
function trimBytes(){
 const cap=(window.__undoBudgetMB||96)*1048576;
 let n=histStats().bytes,guard=0;
 while(n>cap&&U.length>1&&guard++<500){const d=U.shift();n-=recBytes(d)}
}
// a change that is not a stroke and cannot be measured vertex by vertex - a layer added, baked or merged -
// brings its own undo and redo, and the two closures swap whole arrays that were copied on write, so the
// step costs a reference and not a copy of the body
function pushCustom(o,undo,redo,bytes){
 if(!o||typeof undo!=='function')return false;
 U.push({added:[],removed:[],ch:[],custom:{o,undo,redo,bytes:bytes||0}});
 if(U.length>(window.__undoMax||80))U.shift();
 trimBytes();R=[];ui();
 return true;
}
// one sculpt stroke is one step. The body's vertices are the step, so the stroke hands its own entry in
// and the object's other properties are recorded as they stand; gsnap never looks at a sculpt body.
function pushSculpt(o,ents){
 if(!o||!ents)return false;
 const list=(Array.isArray(ents)?ents:[ents]).filter(e=>e&&e.geo);
 if(!list.length)return false;
 const s=st(o)||{},t=Object.assign({},s);
 t.gs=list.map(e=>({m:null,geo:e.geo,ent:e}));
 U.push({added:[],removed:[],ch:[{o,b:t,a:t,scl:1}]});
 if(U.length>(window.__undoMax||80))U.shift();
 trimBytes();R=[];ui();
 return true;
}
// A step's geometry side lives on the state AFTER the step (the entry holds before and after values), so
// undo applies that same entry backwards instead of applying the previous state forwards: the previous
// state's entry is the baseline one, which recorded nothing because nothing had moved yet.
function setSt(o,s,dir,gs){const u=o.userData;const G=gs||s.gs;if(G)gset(o,G,dir);if(s.ak!==undefined)u.ak=JSON.parse(s.ak);if(s.qo!==undefined&&u.qed&&J(u.qed.ops)!==s.qo){u.qed.ops=JSON.parse(s.qo);u.qed.sel=new Set();u.qed.vsel=[];qedRebuild(o)}o.position.fromArray(s.p);o.rotation.set(s.r[0],s.r[1],s.r[2]);o.scale.fromArray(s.s);
 if(s.col!=null&&s.col!==u.col)tint(o,s.col);u.mt=s.mt;u.em=s.em;u.ly=s.ly;u.sc=s.sc;
 if(u.pl&&s.li!==undefined){if(u.base!==undefined)u.base=s.li;u.pl.intensity=s.li;u.pl.color.setHex(s.lc)}}
function flush(){if(busy||down)return false;const cur=snap();
 const key=J([...cur.values()])+items.length+J([...cur.keys()].map(o=>o.uuid));
 if(key!==lastJ){const d=diff(last,cur);if(d.added.length||d.removed.length||d.ch.length){U.push(d);if(U.length>(window.__undoMax||80))U.shift();trimBytes();R=[];last=cur;lastJ=key;prevTick=key;ui();return true}}
 prevTick=key;return false}
function tick(){flush()}
// The timer is only a safety net for changes nothing announced. Every real operation calls
// opsApi.commit() when it finishes, so two quick operations are two undo steps instead of one,
// and a change made and undone inside one timer window is no longer invisible.
setInterval(tick,900);
function resync(){last=snap();lastJ=J([...last.values()])+items.length+J([...last.keys()].map(o=>o.uuid));prevTick=lastJ}
function apply(d,rev){busy=1;try{
 const add=rev?d.removed:d.added,rem=rev?d.added:d.removed;
 rem.forEach(o=>{furn.remove(o);const i=items.indexOf(o);if(i>=0)items.splice(i,1);MS.delete(o);if(sel===o)select(null)});paint();
 add.forEach(o=>{if(!furn.children.includes(o))furn.add(o);if(!items.includes(o))items.push(o)});
 d.ch.forEach(c=>{if(items.includes(c.o))setSt(c.o,rev?c.b:c.a,rev?-1:1,(c.a&&c.a.gs)||(c.b&&c.b.gs))});
 if(d.custom){try{(rev?d.custom.undo:d.custom.redo||d.custom.undo)()}catch(e){window.__kkErr&&window.__kkErr('undo:custom',e)}}
 }finally{busy=0}resync();ui()}
window.opsApi={commit:()=>flush(),undo,redo,depth:()=>U.length,resync:()=>resync(),pushSculpt,pushCustom,hist:()=>histStats(),array:arrApply,arrayClear:()=>arrClear(),arrayState:()=>arrS&&{n:arrS.n,d:arrS.d,axis:arrS.axis,fit:arrS.fit,copies:arrS.copies.length}};
function undo(){tick();const d=U.pop();if(!d){msg('مفيش حاجة للتراجع');return}apply(d,true);R.push(d);msg('تراجع ↶')}
function redo(){const d=R.pop();if(!d){msg('مفيش إعادة');return}apply(d,false);U.push(d);msg('إعادة ↷')}
// ---------- اختيار متعدد ----------
const MS=new Set();let multi=0;
const HB=new Map();
function paint(){HB.forEach((h,o)=>{if(!MS.has(o)){S.remove(h);h.geometry.dispose();HB.delete(o)}});
 MS.forEach(o=>{if(!HB.has(o)){const h=new THREE.BoxHelper(o,0x39ff7a);h.material.depthTest=false;h.renderOrder=999;S.add(h);HB.set(o,h)}})}
(function lp(){HB.forEach((h,o)=>{if(o.parent)h.update()});requestAnimationFrame(lp)})();
const _s=select;select=function(o){
 if(multi){if(!o)return;_s(o);MS.add(o);paint();ui();return}
 if(MS.size){MS.clear();paint()}
 _s(o);ui()};
function group(){const a=new Set(MS);if(sel)a.add(sel);return[...a].filter(o=>items.includes(o))}
let gs=null;
$('c').addEventListener('pointerdown',()=>{gs=null;if(multi&&drag&&MS.size>1&&MS.has(drag.o)){gs={p0:drag.o.position.clone(),a:[...MS].map(m=>({m,p:m.position.clone()}))}}});
$('c').addEventListener('pointermove',()=>{if(gs&&drag&&gs.a.some(x=>x.m===drag.o)){const d=drag.o.position.clone().sub(gs.p0);gs.a.forEach(x=>{if(x.m!==drag.o)x.m.position.copy(x.p).add(d)})}});
$('c').addEventListener('pointerup',()=>{gs=null});
function setMulti(v){multi=v?1:0;if(!multi){MS.clear();paint();const s=sel;sel=null;if(s)select(s)}else if(sel){MS.add(sel);paint()}ui()}
// ---------- نسخ/لصق/تكرار ----------
let clip=null,pasteN=0;
function dumpRoom(){let D=null;const cu=URL.createObjectURL,ck=HTMLAnchorElement.prototype.click;URL.createObjectURL=()=>'blob:x';HTMLAnchorElement.prototype.click=function(){};
 window.__opsCap=v=>{D=v};try{$('bs').onclick(new PointerEvent('click'))}finally{URL.createObjectURL=cu;HTMLAnchorElement.prototype.click=ck;window.__opsCap=null}return D}
const SKIP=['items','faces','exd','adj','kf'];
function pick(d,idx){const n=d.items.length,o=Object.assign({},d);o.items=idx.map(i=>d.items[i]);
 Object.keys(d).forEach(k=>{if(SKIP.includes(k))return;const v=d[k];if(k==='LY'&&v&&Array.isArray(v.a)&&v.a.length===n)o.LY={l:v.l,a:idx.map(i=>v.a[i])};else if(Array.isArray(v)&&v.length===n)o[k]=idx.map(i=>v[i])});return o}
function copyNow(){const g=group().filter(o=>!o.userData.glb);if(!g.length){msg('اختار حاجة الأول');return false}
 const d=dumpRoom();if(!d){msg('النسخ فشل');return false}const l=nG();const idx=g.map(o=>l.indexOf(o)).filter(i=>i>=0);clip=pick(d,idx);pasteN=0;msg('اتنسخ '+idx.length+' ✓');ui();return true}
function pasteNow(dx,dz,n){if(!clip){msg('مفيش حاجة منسوخة');return[]}const sub=JSON.parse(J(clip));const k=++pasteN;
 sub.items.forEach(it=>{it.x=(it.x||0)+(dx!==undefined?dx*(n||1):.5*k);it.z=(it.z||0)+(dz!==undefined?dz*(n||1):.5*k)});
 busy=1;const keep=items;items=[];window.__opsClone=1;let made=[];
 try{window.loadRoom(sub)}finally{window.__opsClone=0;made=items.slice();items=keep;made.forEach(o=>{if(!keep.includes(o))keep.push(o)})}
 busy=0;return made}
function pasteSel(dx,dz,n){const m=pasteNow(dx,dz,n);if(m.length){setTimeout(()=>{if(multi){MS.clear();m.forEach(o=>MS.add(o));sel=m[0];paint()}else select(m[0]);ui()},50)}return m}
function dupNow(){if(copyNow())pasteSel(.6,.6,1)}
// Array as a live operator instead of a one-shot prompt: the count, the spacing, the axis and a fit
// length stay adjustable, and changing any of them rebuilds the row from the original object, so a
// wrong count is a number you retype, not an undo. Blender's Array modifier works the same way.
let arrS=null;
function arrClear(){
 if(!arrS)return;
 arrS.copies.forEach(o=>{try{furn.remove(o)}catch(e){}const i=items.indexOf(o);if(i>=0)items.splice(i,1)});
 arrS.copies=[];arrS.n=0;
 try{paint()}catch(e){}
}
function arrApply(n,d,axis,fit){
 let src=arrS&&arrS.src;
 if(!src||!items.includes(src)){src=sel&&items.includes(sel)?sel:group()[0]}
 if(!src){msg('اختار مجسم الأول');return false}
 arrClear();
 const cnt=Math.max(1,Math.min(40,Math.round(n||1)));
 const ax=axis==='z'?'z':'x';
 let step=(d===undefined||d===null||!isFinite(d))?1:+d;
 const fl=(fit===undefined||fit===null||!isFinite(fit))?0:+fit;
 if(fl>0&&cnt>1)step=fl/(cnt-1);
 arrS={src,copies:[],n:cnt,d:step,axis:ax,fit:fl};
 if(cnt>1){
  // copy through the app's own clone path so the copy keeps its shape, material and pieces
  const keepSel=sel,keepMulti=multi;
  sel=src;if(multi)multi=0;
  const ok=copyNow();
  sel=keepSel;multi=keepMulti;
  if(!ok){msg('النسخ فشل');return false}
  for(let i=1;i<cnt;i++){
   const m=pasteNow(ax==='x'?step:0,ax==='z'?step:0,i);
   m.forEach(o=>{if(!arrS.copies.includes(o))arrS.copies.push(o)});
  }
  try{paint()}catch(e){}
 }
 // the row stays selected: the copies are what was just made, and the last one is the handle for adjusting
 // them. Without this the selection was dropped, the size row vanished with it and the shape strip came back.
 try{const last=arrS&&arrS.copies&&arrS.copies[arrS.copies.length-1];
  if(last&&items.includes(last)){if(multi){MS.clear();MS.add(last);paint()}select(last)}}catch(e){}
 try{if(window.opsApi)window.opsApi.commit()}catch(e){}
 msg('صف: '+cnt+' × '+step.toFixed(3)+'م على '+ax.toUpperCase());
 return true;
}

// the array's own panel: the scene-tools panel it used to live in is hidden in the current sheet UI,
// so the operator gets a home of its own, opened from the modeling menu
let arrP=null;
function arrPanel(){
 if(arrP)return arrP;
 const d=document.createElement('div');d.id='arrp';
 d.style.cssText='display:none;position:fixed;bottom:190px;right:8px;z-index:7;background:#161b24ee;border:1px solid #2a3550;border-radius:10px;padding:8px;flex-direction:column;gap:5px;color:#dde;font-size:12px;width:210px';
 const h=document.createElement('div');h.style.cssText='display:flex;justify-content:space-between;align-items:center';
 h.innerHTML='<b>▦ صف نسخ</b>';
 const x=document.createElement('button');x.textContent='×';x.className='px';x.onclick=()=>d.style.display='none';h.appendChild(x);d.appendChild(h);
 const mk=(lbl,val,step,id)=>{const w=document.createElement('label');w.style.cssText='display:flex;gap:4px;align-items:center;justify-content:space-between';
  const sp=document.createElement('span');sp.textContent=lbl;const i2=document.createElement('input');i2.type='number';i2.id=id;i2.inputMode='decimal';i2.step=String(step);i2.value=String(val);
  i2.style.cssText='width:70px;padding:2px 4px;border-radius:6px;border:1px solid #2a3550;background:#0e131b;color:#dde';
  w.appendChild(sp);w.appendChild(i2);d.appendChild(w);return i2};
 const iN=mk('عدد',4,1,'arrn'),iD=mk('مسافة',1.2,0.1,'arrd'),iF=mk('مدى (0 = مسافة)',0,0.1,'arrfit');
 let ax='x';
 const rw=document.createElement('div');rw.style.cssText='display:flex;gap:4px;flex-wrap:wrap';
 const bx2=B('محور X',()=>{ax=ax==='x'?'z':'x';bx2.textContent='محور '+ax.toUpperCase()});
 const go=B('اعمل الصف',()=>arrApply(+iN.value,+iD.value,ax,+iF.value));
 rw.appendChild(bx2);rw.appendChild(go);d.appendChild(rw);
 d.appendChild(B('امسح الصف',()=>{arrClear();msg('اتمسح')}));
 /* same trap as the tools panel: anything the app parks under #rs-live is forced position:static, so the
 array panel is mounted above <body> and placed with inline !important */
 d.style.setProperty('position','fixed','important');d.style.setProperty('top','auto','important');
 d.style.setProperty('right','8px','important');d.style.setProperty('bottom','190px','important');
 d.style.setProperty('z-index','96','important');
 document.body.parentNode.appendChild(d);arrP=d;return d;
}
window.kkAct=window.kkAct||{};
window.kkAct['#array']=()=>{const d=arrPanel();d.style.display=d.style.display==='flex'?'none':'flex'};
window.opsApiArray=arrApply;

// ---------- حذف الكل / محاذاة ----------
function delGroup(){const g=group();g.forEach(o=>{furn.remove(o);const i=items.indexOf(o);if(i>=0)items.splice(i,1)});MS.clear();paint();const s=multi;multi=0;select(null);multi=s;ui()}
$('del').addEventListener('click',e=>{if(multi&&group().length>1){e.stopImmediatePropagation();delGroup()}},true);
// the shell's delete action runs the same two steps a click runs: the capture guard first, then the
// single-item delete. No element is clicked.
if(window.kkAct)window.kkAct['#del']=()=>{if(multi&&group().length>1){delGroup();return}window.kkDelSel&&window.kkDelSel()};
const bx=o=>new THREE.Box3().setFromObject(o);
function align(ax,mode){const g=group();if(g.length<2){msg('اختار 2 أو أكتر (وضع ☑)');return}
 const B=g.map(bx);const lo=B.map(b=>b.min[ax]),hi=B.map(b=>b.max[ax]);
 const mn=Math.min(...lo),mx=Math.max(...hi);
 g.forEach((o,i)=>{let t;const c=(lo[i]+hi[i])/2;if(mode==='min')t=mn+(hi[i]-lo[i])/2;else if(mode==='max')t=mx-(hi[i]-lo[i])/2;else t=(mn+mx)/2;o.position[ax]+=t-c})}
function spread(ax){const g=group();if(g.length<3){msg('التوزيع محتاج 3 أو أكتر');return}
 const a=g.map(o=>({o,c:(bx(o).min[ax]+bx(o).max[ax])/2})).sort((x,y)=>x.c-y.c);const s=a[0].c,e=a[a.length-1].c;
 a.forEach((x,i)=>{x.o.position[ax]+=s+(e-s)*i/(a.length-1)-x.c})}

// ---------- مرايا ----------
// Mirror exists twice, the way Blender splits it: a placement mirror that swaps the selected objects
// around the middle of their own bounding box, and a mirror that keeps a mirrored copy. The copy goes
// through the room's own copy/paste path so it keeps every hook a duplicated object has, then its scale
// on the axis is negated; a negated scale flips the triangle winding, so the copy's materials are
// cloned as double sided or it would render inside out.
function bboxAll(ax){const g=group();const B=g.map(bx);const lo=Math.min.apply(null,B.map(b=>b.min[ax])),hi=Math.max.apply(null,B.map(b=>b.max[ax]));
 return{g:g,B:B,c:(lo+hi)/2}}
function mirrorPos(ax){if(!group().length){msg('اختار مجسم الأول');return}
 const s=bboxAll(ax);
 const targets=s.g.map((o,i)=>{const b=s.B[i];const ci=(b.min[ax]+b.max[ax])/2;return o.position[ax]+2*(s.c-ci)});
 // a copy pasted afterwards rebuilds objects, and a rebuilt object can come back on the position the
 // room file holds, so the mirrored positions are written again a moment later, re-reading the
 // selection instead of holding on to objects that may no longer be in the scene
 const put=()=>{const g=group();g.forEach((o,i)=>{const tv=targets[i];if(tv!==undefined)o.position[ax]=tv})};
 [0,700,1600].forEach(ms=>setTimeout(put,ms));
 try{window.opsApi.commit()}catch(e){}
 msg('مرايا '+ax.toUpperCase()+' ✓');ui()}
function mirrorCopy(ax){if(!group().length){msg('اختار مجسم الأول');return}
 const s=bboxAll(ax);
 const targets=s.g.map(o=>2*s.c-o.position[ax]);
 const orig=new Set(s.g);
 if(!copyNow())return;
 pasteSel(0,0,1);
 // the paste rebuilds the objects from the room file and can put them down on the file's positions, so
 // nothing is written until the copies stop moving: the room has finished loading when two polls in a
 // row report the same positions. Only then are the mirrored positions written, once.
 const copies=()=>items.filter(o=>!orig.has(o)&&!o.userData.glb);
 let last=null,tries=0;
 const iv=setInterval(()=>{
  tries++;
  const c=copies();
  const key=c.map(o=>o.position[ax].toFixed(3)).join(',');
  if(c.length===targets.length&&key===last){
   clearInterval(iv);
   c.forEach((o,i)=>{if(targets[i]!==undefined){o.position[ax]=targets[i];o.scale[ax]=-Math.abs(o.scale[ax]);
     o.traverse(m=>{if(!m.isMesh||!m.material)return;const one=x=>{const y=x.clone();y.side=THREE.DoubleSide;return y};
      m.material=Array.isArray(m.material)?m.material.map(one):one(m.material)})}});
   try{window.opsApi.commit()}catch(e){}
   msg('نسخة مرايا '+ax.toUpperCase()+' ✓');ui();return;
  }
  last=key;
  if(tries>50){clearInterval(iv);msg('اللصق خد وقت طويل — جرّب تاني')}
 },80)}
function selAll(){if(!multi)setMulti(1);items.filter(o=>o.visible).forEach(o=>MS.add(o));if(!sel&&items[0])sel=items[0];paint();ui()}
// ---------- الواجهة ----------
const pd=document.createElement('div');pd.id='opp';
pd.style.cssText='display:none;position:fixed;top:110px;right:12px;z-index:7;background:#161b24ee;border:1px solid #2a3550;border-radius:10px;padding:8px;flex-direction:column;gap:3px;color:#dde;font-size:12px;width:236px;max-height:70vh;overflow-y:auto';
document.body.appendChild(pd);let dr=null;
const B=(t,f,x)=>{const b=document.createElement('button');b.textContent=t;b.onclick=f;b.style.cssText='min-height:31px;padding:2px 6px;font-size:12px;'+(x||'');return b};
const row=(...a)=>{const r=document.createElement('div');r.style.cssText='display:flex;gap:3px;flex-wrap:wrap';a.forEach(x=>{x.style.flex='1 1 56px';r.appendChild(x)});return r};
let st1,mB,uB,rB;
function build(){pd.innerHTML='';
 const h=document.createElement('div');h.id='kk-oppgrab';h.textContent='⠿ اسحب من هنا';h.style.cssText='background:#2a3550;border-radius:6px;text-align:center;padding:6px;font-size:11px;color:#9ab;touch-action:none;cursor:grab';
 h.onpointerdown=e=>{const r=pd.getBoundingClientRect();dr={y:e.clientY,h0:r.height};h.setPointerCapture&&h.setPointerCapture(e.pointerId)};
 // the panel's default place comes from kk-steps as !important, so a drag has to write !important too or
 // the pointer moves the handle and the panel stays put
 // dragging the handle makes the sheet taller or shorter, from 25% up to 55% of the screen, and the height
 // is kept for next time; the panel itself never moves away from the bottom bars
 h.onpointermove=e=>{if(!dr)return;setSheetRatio((dr.h0+(dr.y-e.clientY))/innerHeight,true)};
 h.onpointerup=()=>{dr=null};pd.appendChild(h);
 const t=document.createElement('div');t.id='kk-opphead';t.style.cssText='display:flex;justify-content:space-between';t.innerHTML='<b>🧰 <span>أدوات المشهد</span></b>';const x=B('×',()=>pd.style.display='none','min-height:0');x.id='kk-oppx';t.appendChild(x);pd.appendChild(t);

 uB=B('↶ تراجع',undo);rB=B('↷ إعادة',redo);
 pd.appendChild(row(uB,rB,B('الكل',selAll),B('تفريغ',()=>{const m=multi;setMulti(0);if(m)setMulti(1)})));
 mB=B('☑ اختيار متعدد',()=>setMulti(!multi));pd.appendChild(mB);
 pd.appendChild(row(B('📋 نسخ',copyNow),B('📥 لصق',()=>pasteSel()),B('⧉ تكرار',dupNow),B('▦ مصفوفة',()=>{pd.style.display='none';try{window.kkAct['#array']()}catch(e){}})));
 
 pd.appendChild(B('🗑 احذف المحدد كله',delGroup));
 const a=document.createElement('div');a.textContent='محاذاة (للمحدد)';a.style.cssText='font-size:11px;color:#9ab';pd.appendChild(a);
 pd.appendChild(row(B('X يسار',()=>align('x','min')),B('X وسط',()=>align('x','c')),B('X يمين',()=>align('x','max'))));
 pd.appendChild(row(B('Z قدام',()=>align('z','min')),B('Z وسط',()=>align('z','c')),B('Z ورا',()=>align('z','max'))));
 pd.appendChild(row(B('وزّع X',()=>spread('x')),B('وزّع Z',()=>spread('z'))));
 const m2=document.createElement('div');m2.textContent='مرايا (للمحدد)';m2.style.cssText='font-size:11px;color:#9ab';pd.appendChild(m2);
 pd.appendChild(row(B('↔ مرايا X',()=>mirrorPos('x')),B('↔ مرايا Z',()=>mirrorPos('z'))));
 pd.appendChild(row(B('⧉ مرايا + نسخة X',()=>mirrorCopy('x')),B('⧉ مرايا + نسخة Z',()=>mirrorCopy('z'))));
 st1=document.createElement('div');st1.style.cssText='font-size:11px;color:#9ab';pd.appendChild(st1);ui()}
function ui(){if(!st1)return;st1.textContent='محدد: '+group().length+' | تراجع: '+U.length+' | إعادة: '+R.length+(clip?' | منسوخ: '+clip.items.length:'');
 mB.style.background=multi?'#2b6a3a':'';uB.disabled=!U.length;rB.disabled=!R.length;if(ub){ub.disabled=!U.length;rb.disabled=!R.length}}
let tm;function msg(t){if(st1){st1.textContent=t;clearTimeout(tm);tm=setTimeout(ui,1500)}}
// how tall the rows at the bottom of the screen are right now: one row, two rows, or none of them.
// The panel's lower edge sits on top of them, so there is no bare canvas between the sheet and the bars.
function bottomBarsHeight(){
 let h=0;
 ['ks-bar','ks-step'].forEach(function(id){try{var e=document.getElementById(id);if(!e)return;
  var cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden')return;
  var r=e.getBoundingClientRect();if(r.height>0&&r.top>innerHeight*0.4)h+=Math.round(r.height)}catch(err){}});
 return h+6}
function placeSheet(){try{if(pd.style.display!=='flex')return;pd.style.setProperty('bottom',bottomBarsHeight()+'px','important');pd.style.setProperty('height',Math.round(sheetH())+'px','important')}catch(e){}}
// the sheet's height: a share of the screen he sets by dragging the handle, remembered between visits.
// 35% on the first visit (50% covered too much of the scene), and never under 25% or over 55%.
const SHEET_KEY='kk_opp_h', SHEET_MIN=0.20, SHEET_MAX=0.55, SHEET_DEF=0.25;
function sheetRatio(){try{var v=parseFloat(localStorage.getItem(SHEET_KEY));if(isFinite(v)&&v>0)return Math.max(SHEET_MIN,Math.min(SHEET_MAX,v))}catch(e){}return SHEET_DEF}
function sheetH(){return Math.round(innerHeight*sheetRatio())}
function setSheetRatio(r,save){var v=Math.max(SHEET_MIN,Math.min(SHEET_MAX,r));try{localStorage.setItem(SHEET_KEY,String(v))}catch(e){}pd.style.setProperty('height',Math.round(innerHeight*v)+'px','important');return v}
setInterval(placeSheet,400);
const dl=$('del'),ub=document.createElement('button'),rb=document.createElement('button'),ob=document.createElement('button');
ub.textContent='↶';rb.textContent='↷';ob.textContent='🧰 أدوات';ub.onclick=undo;rb.onclick=redo;
ob.onclick=()=>{if(pd.style.display==='flex'){pd.style.display='none';return}
 if(!st1)build();
 // the panel is a bottom sheet: its lower edge sits on the bottom bars, measured from where those bars
 // actually are right now, because the step row grows to two lines when something is selected. The old
 // offset was a guess (row1 + 2*row2 + 10) and left 60-80px of bare canvas between the panel and the bars.
 const bh=bottomBarsHeight();
 pd.style.setProperty('left','8px','important');pd.style.setProperty('right','8px','important');
 pd.style.setProperty('top','auto','important');pd.style.setProperty('bottom',bh+'px','important');
 // never more than 55% of the screen, so the scene stays visible behind the panel (his call), and never
 // taller than the gap above the two bottom rows
 pd.style.maxHeight='none';pd.style.setProperty('height',sheetH()+'px','important');pd.style.overflowY='auto';
 pd.style.display='flex';ui()};
window.opsTools=()=>ob.onclick();
// a tap on the canvas closes the panel without touching what is selected
try{document.addEventListener('pointerdown',function(ev){try{if(pd.style.display!=='flex')return;
 if(ev.target===pd||pd.contains(ev.target))return;
 if(!ev.target||ev.target.id!=='c')return;
 pd.style.display='none'}catch(e){}},true)}catch(e){}
try{window.kuT&&kuT.add({en:{'\ud83e\uddf0 \u0623\u062f\u0648\u0627\u062a \u0627\u0644\u0645\u0634\u0647\u062f':'Scene tools','\u0623\u062f\u0648\u0627\u062a \u0627\u0644\u0645\u0634\u0647\u062f':'Scene tools','\u0645\u0631\u0627\u064a\u0627 (\u0644\u0644\u0645\u062d\u062f\u062f)':'Mirror (selection)','\u2194 \u0645\u0631\u0627\u064a\u0627 X':'Mirror X','\u2194 \u0645\u0631\u0627\u064a\u0627 Z':'Mirror Z','\u29c9 \u0645\u0631\u0627\u064a\u0627 + \u0646\u0633\u062e\u0629 X':'Mirror + copy X','\u29c9 \u0645\u0631\u0627\u064a\u0627 + \u0646\u0633\u062e\u0629 Z':'Mirror + copy Z','\u0645\u0631\u0627\u064a\u0627 X':'Mirror X','\u0645\u0631\u0627\u064a\u0627 Z':'Mirror Z','\u062f\u0642\u0629 \u0627\u0644\u0631\u0633\u0645':'Render resolution'}})}catch(e){}
window.__kkMulti=()=>!!multi;
[ub,rb,ob].forEach(b=>dl.parentNode.insertBefore(b,dl));
document.addEventListener('keydown',e=>{const t=e.target.tagName;if(t==='INPUT'||t==='TEXTAREA'||t==='SELECT')return;const k=e.key.toLowerCase();
 if((e.ctrlKey||e.metaKey)&&k==='z'){e.preventDefault();e.shiftKey?redo():undo()}else if((e.ctrlKey||e.metaKey)&&k==='y'){e.preventDefault();redo()}
 else if((e.ctrlKey||e.metaKey)&&k==='c'){copyNow()}else if((e.ctrlKey||e.metaKey)&&k==='v'){e.preventDefault();pasteSel()}else if((e.ctrlKey||e.metaKey)&&k==='d'){e.preventDefault();dupNow()}});
// التقاط بيانات الحفظ + تصفير التراجع عند فتح غرفة
const _js=JSON.stringify;JSON.stringify=function(v,...a){const r=_js.call(this,v,...a);if(window.__opsCap&&v&&typeof v==='object'&&Array.isArray(v.items)&&v.W!==undefined)window.__opsCap(v);return r};
const _lr=window.loadRoom;window.loadRoom=function(d){const r=_lr(d);if(!window.__opsClone){U=[];R=[];MS.clear();paint();busy=1;setTimeout(()=>{resync();busy=0;ui()},1500)}return r};
window.opsItems=()=>items;window.opsGroup=group;window.opsDump=()=>({U:U.length,R:R.length,MS:MS.size,multi});window.opsUndo=undo;window.opsRedo=redo;window.opsCopy=copyNow;window.opsPaste=pasteSel;window.opsDup=dupNow;window.opsMulti=setMulti;window.opsSelAll=selAll;window.opsAlign=align;window.opsSpread=spread;window.opsMirror=mirrorPos;window.opsMirrorCopy=mirrorCopy;window.opsTick=tick;window.opsDelG=delGroup;
})();
;(function(){const s=document.createElement("script");s.src="models-data/md-qx.js";document.body.appendChild(s)})();
