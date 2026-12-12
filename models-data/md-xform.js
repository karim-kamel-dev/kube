// ⚙️ المرحلة 2أ: أوضاع التحويل (نقل/تدوير/حجم/سناب) + تحذير تعديل الميش. محلي، مش منشور
(function(){
if(window.xfApi)return;
const S=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>';
const IC={
 move:S('<path d="M12 3v18M3 12h18"/><path d="m9 6 3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>'),
 rot:S('<path d="M20.4 12a8.4 8.4 0 1 1-2.6-6.1"/><path d="M20.4 4.2v5h-5"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/>'),
 scl:S('<path d="M4 20.4v-8.6M4 20.4h8.6"/><path d="m4 20.4 5.8-5.8"/><rect x="12.6" y="3.4" width="8" height="8" rx="1.6"/>'),
 snap:S('<path d="M6.4 4.4v7.1a5.6 5.6 0 0 0 11.2 0V4.4"/><path d="M6.4 4.4h3.9v7.1a1.7 1.7 0 0 0 3.4 0V4.4h3.9"/>'),
 warn:S('<path d="M12 4.2 2.9 20h18.2L12 4.2Z"/><path d="M12 10v4.6M12 17.3v.2"/>')};
const st=document.createElement('style');st.id='kk-xf-css';
st.textContent=`
#ku-top>.kk-undo{order:1}#ku-top>.kk-redo{order:2}#kk-xf{order:3}#kk-mesh{order:4}#ku-pill{order:5}#ku-top>.kk-rec{order:6}#ku-top>.kk-set{order:7}
#kk-xf{order:3;display:flex;gap:2px;align-items:center;background:var(--raised);border:1px solid var(--line);border-radius:10px;padding:2px;height:34px;flex:none}
#kk-xf button{width:29px;height:28px;display:flex;align-items:center;justify-content:center;background:transparent!important;border:0!important;color:var(--tx2)!important;border-radius:7px;padding:0;min-width:0}
#kk-xf button svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;display:block}
#kk-xf button:hover{background:var(--raised)!important}
#kk-xf button.on{background:var(--accent)!important;color:#06121D!important}
#kk-xf button#kk-snap.on{background:var(--amber)!important;color:#1A1206!important}
#kk-xf .sep{width:1px;height:18px;background:var(--line);margin:0 2px}
#kk-mesh{order:4;display:none;align-items:center;gap:4px;height:26px;padding:0 7px;border-radius:8px;background:rgba(245,158,11,.16);border:1px solid rgba(245,158,11,.45);color:var(--amber);font-size:10px;font-weight:600;white-space:nowrap;flex:none}
#kk-mesh svg{width:13px;height:13px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
body.kk-mesh #kk-mesh{display:flex}
@media(max-width:470px){#ku-pill .kkt{display:none}}
body.kk-mesh #ku-pill{display:none}
`;
document.head.appendChild(st);
const LS='kk_xf';
let mode='move',snapOn=false,axis='';
try{const o=JSON.parse(localStorage.getItem(LS)||'{}');if(o.mode==='rot'||o.mode==='scl'||o.mode==='move')mode=o.mode;snapOn=!!o.snap}catch(e){}
try{const o2=JSON.parse(localStorage.getItem(LS)||'{}');if(o2.axis==='x'||o2.axis==='y'||o2.axis==='z')axis=o2.axis}catch(e){}
const save=()=>{try{localStorage.setItem(LS,JSON.stringify({mode,snap:snapOn,axis}))}catch(e){}};
function pillTitle(){const p=document.getElementById('ku-pill');if(!p||p.querySelector('.kkt'))return;
 const s=document.createElement('span');s.className='kkt';[...p.childNodes].forEach(n=>{if(n.nodeType===3)s.appendChild(n)});if(s.childNodes.length)p.insertBefore(s,p.firstChild)}
let bar=null;
function build(){
 const top=document.getElementById('ku-top');if(!top)return false;
 if(document.getElementById('kk-xf'))return true;
 bar=document.createElement('div');bar.id='kk-xf';
 [['move','نقل بالسحب',IC.move],['rot','تدوير',IC.rot],['scl','تحجيم',IC.scl]].forEach(([m,t,i])=>{
  const b=document.createElement('button');b.dataset.m=m;b.innerHTML=i;b.title=t;b.dataset.noTr='1';b.onclick=()=>{mode=m;save();paint()};bar.appendChild(b)});
 const sep=document.createElement('div');sep.className='sep';bar.appendChild(sep);
 const sb=document.createElement('button');sb.id='kk-snap';sb.innerHTML=IC.snap;sb.title='سناب (شبكة 25سم · 15° · 0.1)';sb.dataset.noTr='1';sb.onclick=()=>{snapOn=!snapOn;save();paint()};bar.appendChild(sb);
 const mb=document.createElement('div');mb.id='kk-mesh';mb.innerHTML=IC.warn+'<span id="kk-mt">ميش</span>';mb.title='وضع تعديل الميش شغال';top.appendChild(mb);
 top.appendChild(bar);pillTitle();paint();return true}
function paint(){
 if(bar)[...bar.querySelectorAll('button[data-m]')].forEach(b=>b.classList.toggle('on',b.dataset.m===mode));
 const sb=document.getElementById('kk-snap');if(sb)sb.classList.toggle('on',snapOn);
 paintVis();
 const n=meshName(),t=document.getElementById('kk-mt');if(t)t.textContent=n?('ميش · '+n):'ميش';
 document.body.classList.toggle('kk-mesh',!!n);
}
function meshName(){
 try{if(typeof reditOn!=='undefined'&&reditOn)return 'وجوه';}catch(e){}
 const v=document.getElementById('qmv'),e=document.getElementById('qme'),k=document.getElementById('qdpk');
 const open=k&&k.classList.contains('on');
 if(open&&v&&v.classList.contains('on'))return 'نقطة';
 if(open&&e&&e.classList.contains('on'))return 'حافة';
 if(open)return 'فيس';
 return '';
}
function pick(e){
 if(typeof ray==='undefined'||typeof cam==='undefined'||typeof furn==='undefined'||typeof ndc!=='function')return null;
 ray.setFromCamera(ndc(e),cam);const hit=ray.intersectObjects(furn.children,true)[0];
 if(!hit)return null;let o=hit.object;while(o&&o.parent!==furn)o=o.parent;return (o&&o.parent===furn)?o:null}
const curSel=()=>{try{return (typeof sel!=='undefined'&&sel&&sel.parent)?sel:null}catch(e){return null}};
let xd=null;
function endDrag(){if(!xd)return;const o=xd.o;xd=null;
 window.removeEventListener('pointermove',mv,true);window.removeEventListener('pointerup',endDrag,true);window.removeEventListener('pointercancel',endDrag,true);
 try{if(o&&o.parent)select(o)}catch(e){}}
function mv(e){
 if(!xd)return;const o=xd.o;if(!o||!o.parent){return endDrag()}
 if(xd.t==='r'){let r=xd.r0+(e.clientX-xd.x)*0.012;if(snapOn)r=Math.round(r/(Math.PI/12))*(Math.PI/12);o.rotation.y=r}
 else{const f=Math.max(0.12,1+(e.clientX-xd.x)*0.006);let s=xd.s0*f;
  if(snapOn)s=Math.round(s*10)/10;
  s=Math.max(0.1,Math.min(12,s));
  if(xd.light){if(o.userData&&o.userData.pl)o.userData.pl.intensity=Math.max(0.05,Math.min(24,xd.i0*f))}
  else{o.userData.sc=s;o.scale.setScalar(s)}}}
function down(e){
 if(!e.target||e.target.id!=='c')return;
 if(mode==='move')return;
 if(e.pointerType==='mouse'&&e.button!==0)return;
 if(meshName())return;
 if(xd){endDrag();return}
 const o=pick(e);if(!o)return;
 e.stopPropagation();e.stopImmediatePropagation();
 if(curSel()!==o){try{select(o)}catch(err){}}
 const light=!!(o.userData&&o.userData.light);
 if(mode==='rot'){if(light)return;xd={o,t:'r',x:e.clientX,r0:o.rotation.y}}
 else{const sc=(o.userData&&o.userData.sc)||1;xd={o,t:'s',x:e.clientX,s0:sc,light,i0:(light&&o.userData.pl)?o.userData.pl.intensity:0}}
 window.addEventListener('pointermove',mv,true);window.addEventListener('pointerup',endDrag,true);window.addEventListener('pointercancel',endDrag,true);
 if(e.cancelable)e.preventDefault();
}
document.addEventListener('pointerdown',down,true);
const C=document.getElementById('c');
let lx=1e9,lz=1e9;
if(C)C.addEventListener('pointermove',()=>{
 if(!snapOn||mode!=='move')return;
 const o=curSel();if(!o||!o.userData||o.userData.light)return;
 const p=o.position;if(p.x===lx&&p.z===lz)return;
 const g=0.25,w=document.getElementById('W'),l=document.getElementById('L');
 const hw=(w?+w.value:5)/2,hl=(l?+l.value:5)/2;
 p.x=Math.max(-hw,Math.min(hw,Math.round(p.x/g)*g));
 p.z=Math.max(-hl,Math.min(hl,Math.round(p.z/g)*g));
 lx=p.x;lz=p.z;
});
build();
const iv=setInterval(()=>{if(build())clearInterval(iv);paint()},400);
// الواجهة الظاهرة للسناب وقفل المحور: لسه بتتدوّر على مكان ظاهر (شوف تقرير البند ٧)
const iv2=setInterval(()=>{if(mountVis())clearInterval(iv2)},500);
setInterval(paint,700);
addEventListener('kk-lang',()=>paint());

function styleRow(){
 if(document.getElementById('kk-rowcss'))return;
 const st=document.createElement('style');st.id='kk-rowcss';
 st.textContent='#ks-mesh>*{flex:0 1 auto}';
 document.head.appendChild(st)}
function mountVis(){
 const row=document.getElementById('ks-mesh');if(!row||!row.parentElement)return false;
 if(document.getElementById('kk-axc'))return true;
 const w=document.createElement('div');w.id='kk-axc';
 w.style.cssText='display:flex;gap:6px;align-items:center;padding:2px 8px 6px';
 const cs='font:600 11px/1 system-ui,sans-serif;padding:0 9px;height:28px;border-radius:8px;border:1px solid rgba(255,255,255,.16);background:rgba(22,27,36,.92);color:#cfe0ff;display:inline-flex;align-items:center;white-space:nowrap';
 const sb=document.createElement('button');sb.type='button';sb.id='kk-snap2';sb.textContent='SNAP';sb.dataset.noTr='1';
 sb.title='سناب: شبكة ٢٥سم · ١٥° · ٠.١';sb.style.cssText=cs;
 sb.onclick=()=>{snapOn=!snapOn;save();paint()};w.appendChild(sb);
 const ab=document.createElement('button');ab.type='button';ab.id='kk-axis2';ab.textContent='AX:ALL';ab.dataset.noTr='1';
 ab.title='قفل المحور وقت السحب';ab.style.cssText=cs;
 ab.onclick=()=>{axis=axis===''?'x':axis==='x'?'y':axis==='y'?'z':'';save();paint()};w.appendChild(ab);
 row.parentElement.insertBefore(w,row.nextSibling);
 paintVis();return true}
function axisLabel(){return 'AX:'+(axis===''?'ALL':axis.toUpperCase())}
function axisLabel(){return 'AX:'+(axis===''?'ALL':axis.toUpperCase())}
function axisLabel(){return 'المحور: '+(axis===''?'حر':axis.toUpperCase())}
function axisLabel(){return 'قفل: '+(axis===''?'حر':axis.toUpperCase())}
function paintVis(){
 const sb=document.getElementById('kk-snap2');
 if(sb){sb.style.background=snapOn?'rgba(58,120,255,.85)':'rgba(22,27,36,.92)';sb.style.color=snapOn?'#fff':'#cfe0ff'}
 const ab=document.getElementById('kk-axis2');
 if(ab){ab.textContent=axisLabel();ab.style.background=axis?'rgba(58,120,255,.85)':'rgba(22,27,36,.92)';ab.style.color=axis?'#fff':'#cfe0ff'}
 window.__kkAxis=axis}
window.xfApi={mode:()=>mode,snap:()=>snapOn,set(m){mode=m;save();paint()},setSnap(v){snapOn=!!v;save();paint()},axis:()=>axis,setAxis(v){axis=(v==='x'||v==='y'||v==='z')?v:'';save();paint()},meshName};
})();
;(function(){var s=document.createElement("script");s.src="models-data/md-icons.js";document.body.appendChild(s)})();
