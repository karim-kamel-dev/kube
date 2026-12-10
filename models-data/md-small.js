// 🧰 أربع حاجات صغيرة: (1) عداد FPS + تخفيف تلقائي (2) نزّل على الأرض (3) حفظ تلقائي كل دقيقتين (4) فيديو 60 ف/ث و1080p. محلي
(function(){
if(window.smallApi||typeof items==='undefined'||typeof Q==='undefined')return;
const $=id=>document.getElementById(id);
const el=(t,css,txt,p)=>{const e=document.createElement(t);if(css)e.style.cssText=css;if(txt!=null)e.textContent=txt;if(p)p.appendChild(e);return e};
const toast=m=>{const t=el('div','position:fixed;left:50%;top:70px;transform:translateX(-50%);background:#161b24ee;color:#dde;border:1px solid #2a3550;border-radius:8px;padding:7px 12px;font-size:13px;z-index:30;max-width:85vw;text-align:center',m,document.body);setTimeout(()=>t.remove(),3500)};
const S0={};window.smallApi=S0;
// ================= 1) FPS + تخفيف تلقائي =================
const fp={show:/[?&]debug=fps(&|$)/.test(location.search)?1:0,auto:+(localStorage.kk_fps_auto||0),fps:0,low:0,hold:0,steps:[]};S0.fps=fp;
const box=el('div','position:fixed;left:62px;top:8px;background:#000a;color:#8f8;font:12px monospace;padding:3px 7px;border-radius:6px;z-index:9;pointer-events:none;display:none','FPS --',document.body);
const STEPS=[
 ['ظلال ناعمة',()=>Q.soft,()=>{Q.soft=false}],
 ['ظلال التلامس AO',()=>Q.ao,()=>{Q.ao=false}],
 ['توهج اللمبات',()=>Q.bloom,()=>{Q.bloom=false}],
 ['الحواف الناعمة AA',()=>Q.aa,()=>{Q.aa=false}],
 ['انعكاسات البيئة',()=>Q.env,()=>{Q.env=false}],
 ['عدد المصابيح النشطة',()=>window.LM&&(LM.cap||0)!==2&&items.filter(o=>o.userData.light).length>2,()=>{const n=items.filter(o=>o.userData.light).length;LM.cap=Math.max(2,Math.min(LM.cap||n,n)-2)}],
 ['ظل الكشافات',()=>window.LM&&LM.sh,()=>{LM.sh=0}]
];
function stepDown(){for(const [n,can,do_] of STEPS){let ok=false;try{ok=/** @type {any} */(can)()}catch(e){}if(ok){/** @type {any} */(do_)();Q.hq=false;try{applyQ()}catch(e){}fp.steps.push(n);toast('FPS واطي ('+Math.round(fp.fps)+'): قفلت '+n);return n}}return null}
let fr=0,t0=performance.now();
(function loop(){fr++;const n=performance.now();if(n-t0>=1000){fp.fps=fr*1000/(n-t0);const slow=n-t0>2500;fr=0;t0=n;
 if(fp.show){box.style.display='block';box.textContent='FPS '+Math.round(fp.fps)+(fp.steps.length?' ↓'+fp.steps.length:'');box.style.color=fp.fps<20?'#f88':fp.fps<40?'#fd8':'#8f8'}else box.style.display='none';
 let busy=false;try{busy=xBusy}catch(e){}
 if(fp.auto&&!busy&&!slow&&!document.hidden){if(fp.hold>0)fp.hold--;else if(fp.fps<22){if(++fp.low>=3){fp.low=0;if(stepDown())fp.hold=4}}else fp.low=0}else fp.low=0}
 requestAnimationFrame(loop)})();
const qp=$('qlo')&&$('qlo').parentNode.parentNode;
if(qp){const b1=el('button','',null,qp);const b2=el('button','',null,qp);
 const upd=()=>{b1.textContent='📊 عداد FPS: '+(fp.show?'ظاهر':'مخفي');b2.textContent='🤖 تخفيف الجودة تلقائي لو الأداء وقع: '+(fp.auto?'شغال':'مقفول');b1.classList.toggle('on',!!fp.show);b2.classList.toggle('on',!!fp.auto)};
 b1.onclick=()=>{fp.show^=1;localStorage.kk_fps_show=fp.show;upd()};
 b2.onclick=()=>{fp.auto^=1;fp.steps=[];localStorage.kk_fps_auto=fp.auto;upd()};upd()}
// ================= 2) نزّل على الأرض =================
function bottomY(o){o.updateWorldMatrix(true,true);let mn=Infinity;const v=new THREE.Vector3();
 o.traverse(m=>{if(!m.isMesh||!m.visible||m.userData.hitfx||!m.geometry)return;if(m.isSkinnedMesh){m.skeleton&&m.skeleton.update()}
  const g=m.geometry,p=g.attributes.position;if(!p)return;const st=Math.max(1,Math.floor(p.count/4000));
  for(let i=0;i<p.count;i+=st){v.fromBufferAttribute(p,i);if(m.isSkinnedMesh)m.applyBoneTransform(i,v);v.applyMatrix4(m.matrixWorld);if(v.y<mn)mn=v.y}});return mn}
function drop(o){if(!o||!items.includes(o)||o.userData.light)return false;const mn=bottomY(o);if(!isFinite(mn))return false;if(Math.abs(mn)<1e-3)return true;
 o.position.y-=mn;if(o.userData.y!==undefined)o.userData.y=o.position.y;return true}
S0.drop=drop;
const del=$('del');
if(del){const b=el('button','',"⬇ نزّل على الأرض");del.parentNode.insertBefore(b,del);
 b.onclick=()=>{const o=sel;if(!o||!items.includes(o)){toast('اختار مجسم أو شخصية الأول');return}const y0=o.position.y;if(o.userData.light){toast('المصباح مش بيتنزّل على الأرض');return}toast(drop(o)?(Math.abs(y0-o.position.y)<1e-3?'قاعد على الأرض أصلا':'نزل على الأرض ('+(y0-o.position.y).toFixed(2)+' م)'):'مقدرتش أحسب أسفل المجسم')}}
// ================= 3) حفظ تلقائي =================
const DB='kk_ready_room',AK='autosave';let dbp=null,lastStr='';
const idb=()=>dbp||(dbp=new Promise((ok,no)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore('s');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}));
const put=(k,v)=>idb().then(d=>new Promise((ok,no)=>{const t=d.transaction('s','readwrite');t.objectStore('s').put(v,k);t.oncomplete=ok;t.onerror=()=>no(t.error)}));
const get=k=>idb().then(d=>new Promise((ok,no)=>{const r=d.transaction('s').objectStore('s').get(k);r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}));
function grab(){return new Promise(res=>{const bs=$('bs');if(!bs){res(null);return}const oc=URL.createObjectURL,ac=HTMLAnchorElement.prototype.click;let blob=null;
 URL.createObjectURL=b=>{blob=b;return 'blob:autosave'};HTMLAnchorElement.prototype.click=function(){};
 try{bs.onclick(new PointerEvent('click'))}catch(e){blob=null}finally{URL.createObjectURL=oc;HTMLAnchorElement.prototype.click=ac}
 if(!blob){res(null);return}blob.text().then(res,()=>res(null))})}
let rb=null;
function label(ts){if(!rb)return;rb.textContent=ts?('♻️ استرجاع آخر حفظ تلقائي ('+new Date(ts).toLocaleTimeString('ar-EG',{hour:'2-digit',minute:'2-digit'})+')'):'♻️ مفيش حفظ تلقائي لسه';rb.style.opacity=ts?1:.5}
async function autosave(force){try{if(!force&&!items.length)return false;let busy=false;try{busy=xBusy}catch(e){}if(busy)return false;
 const s=await grab();if(!s)return false;if(s===lastStr&&!force)return false;lastStr=s;const ts=Date.now();await put(AK,{ts,json:s,n:items.length});label(ts);S0.lastSave=ts;return true}catch(e){console.warn('autosave',e);return false}}
S0.autosave=()=>autosave(true);
S0.restore=async()=>{const r=await get(AK);if(!r){toast('مفيش حفظ تلقائي');return false}loadRoom(JSON.parse(r.json));toast('اترجّع الحفظ التلقائي ('+r.n+' عنصر)');return true};
const bs=$('bs');
if(bs){rb=el('button','',null);bs.parentNode.insertBefore(rb,bs.nextSibling);rb.onclick=()=>{if(items.length&&!confirm('ده هيستبدل المشهد الحالي بآخر حفظ تلقائي. تكمل؟'))return;S0.restore()};label(0);get(AK).then(r=>label(r&&r.ts)).catch(()=>{})}
setInterval(()=>autosave(false),120000);
document.addEventListener('visibilitychange',()=>{if(document.hidden)autosave(false)});
// ================= 4) فيديو: 60 ف/ث و 1080p =================
const xf=$('xfps'),xr=$('xres');
if(xf&&!xf.querySelector('[value="60"]')){const o=el('option','','60 ف/ث (لو الجهاز يقدر)');o.value=60;xf.appendChild(o)}
if(xr&&!xr.querySelector('[value="1080"]')){const o=el('option','','1080p تقيل جدا');o.value=1080;xr.appendChild(o)}
if(window.MediaRecorder){const MR=window.MediaRecorder;
 class MR2 extends MR{constructor(st,opt){opt=Object.assign({},opt||{});let th=0,fps=0;try{th=+xr.value;fps=+xf.value}catch(e){}
  if(opt.videoBitsPerSecond){let k=1;if(th>=1080)k*=1.9;if(fps>=60)k*=1.5;opt.videoBitsPerSecond=Math.round(opt.videoBitsPerSecond*k)}super(st,opt)}}
 MR2.isTypeSupported=MR.isTypeSupported.bind(MR);window.MediaRecorder=MR2}
// الأصلي بيحدد أقصى دقة 2× من حجم الشاشة، فلو اخترنا 1080 على موبايل مش هيوصل. بنرفع النسبة وقت التسجيل بس.
setInterval(()=>{let busy=false;try{busy=xBusy}catch(e){}if(!busy)return;const th=+xr.value;if(th<1080)return;
 const want=th/Math.min(innerWidth,innerHeight);if(Math.abs(R.getPixelRatio()-want)>.01){R.setPixelRatio(want);if(typeof size==='function')size();if(typeof comp!=='undefined'&&comp){comp.setPixelRatio(want);comp.setSize(innerWidth,innerHeight)}}},100);
})();
;(function(){var s=document.createElement("script");s.src="models-data/md-skin.js";document.body.appendChild(s)})();
