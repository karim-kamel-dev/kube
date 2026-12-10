// v2 only: character model cache + progress bar.
// The character chunks (md-c*, md-a*, md-p*) are saved in Cache Storage so a reload does not download them again.
// Each file is checked once per visit with its ETag (a 304 costs no body), so an updated model is never served stale.
// Any failure falls back to the normal script tag.
(function(){
if(window.kkModelCache||typeof loadScript!=='function'||!window.caches)return;
const SIZES={"models-data/md-a0-0.js":225044,"models-data/md-a0-1.js":82512,"models-data/md-a1-0.js":235044,"models-data/md-a1-1.js":42400,"models-data/md-a2-0.js":235044,"models-data/md-a2-1.js":191936,"models-data/md-c0.js":199997,"models-data/md-c1.js":199997,"models-data/md-c2.js":199997,"models-data/md-c3.js":199997,"models-data/md-c4.js":199993,"models-data/md-p0-0.js":230050,"models-data/md-p0-1.js":92330,"models-data/md-p1-0.js":214389,"models-data/md-p10-0.js":179594,"models-data/md-p11-0.js":213434,"models-data/md-p12-0.js":204666,"models-data/md-p13-0.js":193838,"models-data/md-p14-0.js":223856,"models-data/md-p15-0.js":199316,"models-data/md-p16-0.js":230045,"models-data/md-p16-1.js":20961,"models-data/md-p17-0.js":230047,"models-data/md-p17-1.js":19599,"models-data/md-p18-0.js":201120,"models-data/md-p19-0.js":215761,"models-data/md-p2-0.js":190102,"models-data/md-p20-0.js":198554,"models-data/md-p3-0.js":191190,"models-data/md-p4-0.js":196334,"models-data/md-p5-0.js":230044,"models-data/md-p5-1.js":106412,"models-data/md-p6-0.js":185712,"models-data/md-p7-0.js":230049,"models-data/md-p7-1.js":105545,"models-data/md-p8-0.js":230044,"models-data/md-p8-1.js":8224,"models-data/md-p9-0.js":230044,"models-data/md-p9-1.js":42972};
const RE=/^models-data\/md-(c\d|a\d-\d|p\d+-\d)\.js$/;
const CN='kk-models-v1',orig=loadScript;
const loaded={},done={},inflight={};   // bytes per url, finished flag, shared promise per url
let cachePromise=null;const getCache=()=>cachePromise||(cachePromise=caches.open(CN));
const abs=u=>new URL(u,location.href).href;
function runText(t){const e=document.createElement('script');e.textContent=t;document.head.appendChild(e);e.remove()}
async function fetchFresh(u,cache,old){
 const h={};const et=old&&old.headers.get('etag');if(et)h['If-None-Match']=et;
 const r=await fetch(abs(u),{headers:/** @type {any} */(h),cache:'no-store'});
 if(r.status===304&&old)return old;
 if(!r.ok)throw new Error('http '+r.status);
 const total=+r.headers.get('content-length')||SIZES[u]||0;let got=0;const parts=[];const rd=r.clone().body.getReader();
 const copy=(async()=>{for(;;){const x=await rd.read();if(x.done)break;got+=x.value.length;parts.push(x.value);loaded[u]=Math.min(got,(SIZES[u]||total||got))}})();
 const body=await r.arrayBuffer();await copy;
 const res=new Response(body,{headers:r.headers});
 try{await cache.put(abs(u),res.clone())}catch(e){}
 return res}
function fetchVerified(u){
 if(inflight[u])return inflight[u];
 return inflight[u]=(async()=>{const cache=await getCache();const old=await cache.match(abs(u));
  let res;try{res=await fetchFresh(u,cache,old)}catch(e){if(old)res=old;else throw e}
  done[u]=1;loaded[u]=SIZES[u]||loaded[u]||1;return res})().catch(e=>{delete inflight[u];throw e})}
// cache-only warm up: does not run the scripts, so no big strings stay in memory
function warm(u){return fetchVerified(u).then(()=>1,()=>0)}
// the replacement for loadScript, only for model chunks
window.loadScript=function(u){
 if(!RE.test(u))return orig(u);
 return fetchVerified(u).then(r=>r.clone().text()).then(t=>{runText(t)}).catch(()=>orig(u))};
// ---- progress bar (only while the user is waiting for an add) ----
const bar=document.createElement('div');bar.id='rs-prog';bar.innerHTML='<div class=t></div><div class=b><i></i></div>';
const st=document.createElement('style');st.textContent='#rs-prog{position:fixed;left:12px;right:12px;top:calc(104px + env(safe-area-inset-top));z-index:95;display:none;background:rgba(11,12,14,.78);border:1px solid rgba(255,255,255,.14);border-radius:14px;padding:9px 12px;color:#f1f1f4;font-size:13px;direction:rtl}#rs-prog.on{display:block}#rs-prog .b{height:5px;border-radius:3px;background:rgba(255,255,255,.14);margin-top:7px;overflow:hidden}#rs-prog i{display:block;height:100%;width:0;background:#4cc9f0;transition:width .15s}';
document.head.appendChild(st);document.body.appendChild(bar);
let timer=0,watch=[],label='';
function pct(){let a=0,b=0;watch.forEach(u=>{const s=SIZES[u]||200000;b+=s;a+=done[u]?s:Math.min(loaded[u]||0,s)});return b?Math.min(99,Math.round(a/b*100)):0}
function upd(){const p=pct();bar.querySelector('.t').textContent=label+' '+p+'%';bar.querySelector('i').style.width=p+'%'}
function begin(files,lb){const need=files.filter(u=>!done[u]);if(!need.length)return()=>{};watch=files;label=lb;bar.classList.add('on');upd();clearInterval(timer);timer=setInterval(upd,120);
 return()=>{clearInterval(timer);bar.querySelector('i').style.width='100%';bar.querySelector('.t').textContent=label+' 100%';setTimeout(()=>bar.classList.remove('on'),350)}}
function dressedFiles(i){const id='models-data/md-p'+i+'-';const f=Object.keys(SIZES).filter(u=>u.startsWith(id));return ['models-data/md-a0-0.js','models-data/md-a0-1.js','models-data/md-a1-0.js','models-data/md-a1-1.js'].concat(f)}
const mannequin=[0,1,2,3,4].map(i=>'models-data/md-c'+i+'.js');
if(typeof addDressed==='function'){const oa=addDressed;window.addDressed=function(i,o){const end=begin(dressedFiles(i),'بيحمّل الشخصية…');const p=oa.apply(this,arguments);Promise.resolve(p).then(end,end);return p}}
const cadd=document.getElementById('cadd');if(cadd){const after=()=>{const end=begin(mannequin,'بيحمّل الشخصية…');const t0=Date.now();const iv=setInterval(()=>{if(mannequin.every(u=>done[u])||Date.now()-t0>60000){clearInterval(iv);end()}},200)};
 cadd.addEventListener('click',after,true);
 // a click runs this capture listener first, then the button's own handler; the action does both
 if(window.kkAct&&window.kkAct['#cadd']){const first=window.kkAct['#cadd'];window.kkAct['#cadd']=()=>{after();first()}}}
// ---- background preload: libs, mannequin, then the dressed characters, one file at a time ----
function preload(){const c=navigator.connection;if(c&&(c.saveData||/2g|3g/.test(c.effectiveType||'')))return;
 // kept for callers that want to warm one file; nothing calls it in the background any more
 const list=['models-data/md-a0-0.js','models-data/md-a0-1.js','models-data/md-a1-0.js','models-data/md-a1-1.js'].concat(mannequin);
 let k=0;(function next(){if(k>=list.length)return;warm(list[k++]).then(()=>setTimeout(next,60))})()}
window.kkModelCache={warm,done,loaded};
// no background preload: on a metered phone connection 5 MB of model packs is a cost the user did
// not ask for. Every pack still comes through the cache on demand, with the progress bar that
// already exists for a character add, and a second visit reads it back from Cache Storage.
})();
