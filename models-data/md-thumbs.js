// 🖼️ قايمة الشخصيات بصور مصغّرة. الصور بتتعمل مرة واحدة بالتتابع (كسول) أول ما القايمة تتفتح، وبتتحفظ في الجهاز (localStorage).
(function(){
if(typeof PCHARS==='undefined'||typeof THREE==='undefined'||window.__thumbs)return;window.__thumbs=1;
const KEY='kk_char_thumbs_v1',W=132,Hh=176;let cache={};try{cache=JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(cache))}catch(e){}};
const entries=()=>{const L=[];PCHARS.forEach((p,i)=>L.push({id:'p:'+p[0],name:(p[0][0]=='m'?'🧔 ':'👩 ')+p[1],grp:'شخصيات التطبيق (متحركة)',kind:'p',i}));
 return L};
let R=null,SC=null,CM=null;
function rig(){if(R)return;R=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});R.setSize(W,Hh);R.setPixelRatio(1);R.outputColorSpace=THREE.SRGBColorSpace||"srgb";
 SC=new THREE.Scene();SC.add(new THREE.HemisphereLight(0xffffff,0x667788,1.1));const d=new THREE.DirectionalLight(0xffffff,1.3);d.position.set(1,2,3);SC.add(d);CM=new THREE.PerspectiveCamera(24,W/Hh,.1,50)}
function shoot(obj){SC.add(obj);obj.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(obj,true),s=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3());
 const h=Math.max(s.y,s.x*1.15),dist=h/2/Math.tan(CM.fov*Math.PI/360)*1.18;CM.position.set(c.x,c.y+s.y*.05,c.z+dist);CM.lookAt(c.x,c.y,c.z);CM.updateMatrixWorld(true);
 R.setClearColor(0x000000,0);R.render(SC,CM);const u=R.domElement.toDataURL('image/webp',.8);SC.remove(obj);return u}
function dressedBuf(i){return new Promise((ok,no)=>{try{loadDressed(i,ok)}catch(e){no(e)}})}
async function make(e){
 if(e.kind==='p'){const ab=await dressedBuf(e.i);return await new Promise((ok,no)=>new GLTFLoader().parse(ab,'',gl=>{const o=gl.scene;o.traverse(m=>{if(m.isSkinnedMesh)m.frustumCulled=false});const u=shoot(o);o.traverse(m=>{if(m.isMesh){m.geometry.dispose();const mt=m.material;(Array.isArray(mt)?mt:[mt]).forEach(x=>{for(const k in x)if(x[k]&&x[k].isTexture)x[k].dispose();x.dispose()})}});ok(u)},no))}
 return null}
// ---- واجهة
const pd=document.createElement('div');pd.id='kk-char-sheet';pd.style.cssText='display:none;position:fixed;left:8px;right:8px;top:calc(100px + env(safe-area-inset-top));bottom:calc(62px + env(safe-area-inset-bottom));z-index:90;background:#161b24f2;border:1px solid #2a3550;border-radius:12px;padding:8px;flex-direction:column;gap:6px;color:#dde;font-size:13px';
const hd=document.createElement('div');hd.style.cssText='display:flex;justify-content:space-between;align-items:center';hd.innerHTML='<b>🖼️ قايمة الشخصيات</b>';const st=document.createElement('span');st.style.cssText='font-size:11px;color:#9ab';hd.appendChild(st);pd.appendChild(hd);
const gr=document.createElement('div');gr.style.cssText='overflow:auto;flex:1;min-height:0;display:flex;flex-direction:column;gap:6px';pd.appendChild(gr);
const x=document.createElement('button');x.textContent='×';x.onclick=()=>pd.style.display='none';pd.appendChild(x);document.body.appendChild(pd);
/* الشل بينقل أي div جديد جوّه #rs-live وبيحوّل position لـstatic، فورقة القايمة كانت بتطلع بطول المحتوى كله وبتتقصّ تحت الشاشة. القاعدة دي بترجّعها fixed فوق الشريط السفلي. */
const fx=document.createElement('style');fx.textContent='#rs-live>#kk-char-sheet{position:fixed!important;left:8px!important;right:8px!important;top:calc(64px + env(safe-area-inset-top))!important;bottom:calc(56px + env(safe-area-inset-bottom))!important;max-height:none!important;overflow:visible!important}@media (orientation:portrait){#rs-live>#kk-char-sheet{top:calc(122px + env(safe-area-inset-top))!important}}';document.head.appendChild(fx);
const imgs={};let busy=false;
function addEntry(e){if(e.kind==='p'){addDressed(e.i)}else{const G=addItem(e.n,((items.length%5)-2)*.6,0,0,1);G.userData.sc=1}pd.style.display='none'}
function build(){gr.innerHTML='';let last='',cur=null;entries().forEach(e=>{if(e.grp!==last){last=e.grp;const t=document.createElement('div');t.style.cssText='font-size:12px;color:#8fd;margin-top:4px';t.textContent=e.grp;gr.appendChild(t);cur=document.createElement('div');cur.style.cssText='display:grid;grid-template-columns:repeat(3,1fr);gap:6px';gr.appendChild(cur)}
  const b=document.createElement('button');b.style.cssText='display:flex;flex-direction:column;align-items:center;gap:2px;padding:4px;min-height:120px;background:#1d2533;border:1px solid #2a3550;border-radius:8px;color:#dde';
  const im=document.createElement('img');im.style.cssText='width:100%;max-width:'+W*.6+'px;height:96px;object-fit:contain';im.alt='';if(cache[e.id])im.src=cache[e.id];else im.style.background='#222a3a';
  const l=document.createElement('span');l.style.cssText='font-size:11px';l.textContent=e.name;b.appendChild(im);b.appendChild(l);b.onclick=()=>addEntry(e);imgs[e.id]=im;cur.appendChild(b)})}
async function fill(){if(busy)return;busy=true;const todo=entries().filter(e=>!cache[e.id]);if(!todo.length){busy=false;st.textContent='';return}
 try{rig();let n=0;for(const e of todo){if(pd.style.display==='none')break;st.textContent='بيجهّز الصور '+(++n)+'/'+todo.length;try{const u=await make(e);cache[e.id]=u;if(imgs[e.id])imgs[e.id].src=u;save()}catch(er){console.warn('thumb',e.id,er)}await new Promise(r=>setTimeout(r,60))}
 }finally{busy=false;st.textContent=entries().every(e=>cache[e.id])?'':'ناقص صور (فتح القايمة تاني يكمّل)';if(R&&entries().every(e=>cache[e.id])){R.dispose();try{R.forceContextLoss()}catch(e){}R=null}}}
const bt=document.createElement('button');bt.textContent='🖼️ قايمة الشخصيات بالصور';const ref=document.getElementById('cpadd');ref.parentNode.parentNode.insertBefore(bt,ref.parentNode);
bt.onclick=()=>{build();pd.style.display='flex';fill()};
window.thumbsApi={entries,cache,fill,build,open:()=>bt.click()};
/* الواجهة بتنادي الأدوات من كارت: kkAct['#target']. القايمة كانت متدفونة جوّه بانل الشخصيات
   القديم اللي الواجهة مخبياه، فمفيش حاجة كانت تقدر تفتحها. */
try{(window.kkAct=window.kkAct||{})['#thumbs']=function(){window.thumbsApi.open();return true}}catch(e){}

})();
;(function(){var s=document.createElement("script");s.src="models-data/md-small.js";document.body.appendChild(s)})();
