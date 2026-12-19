(function(){
if(window.kuApi)return;
// أول لون في اللستة هو الافتراضي، فدرجته مضبوطة على نفس السماوي اللي التطبيق كان مثبّته
// (#38BDF8 = hsl(198,93%,60%)): تغيير اللون من الإعدادات بقى هو اللي بيحرّك التمييز، والافتراضي شكله ما اتغيرش.
const LS='kk_ui',SW=/** @type {Array<[string,number,number]>} */([['أزرق',198,93],['سماوي',187,90],['أخضر',145,70],['أصفر',45,95],['برتقالي',22,95],['أحمر',355,85],['وردي',322,80],['بنفسجي',268,80]]);
let st={mode:'A',sw:0,L:60,grad:false,selbar:true,icons:false,small:false,rec:[]};
try{Object.assign(st,JSON.parse(localStorage.getItem(LS)||'{}'))}catch(e){window.__kkErr&&window.__kkErr('md-ui:5',e)}
const save=()=>{try{localStorage.setItem(LS,JSON.stringify(st))}catch(e){window.__kkErr&&window.__kkErr('md-ui:6',e)}};
// ---- الإعدادات الحقيقية: كل مفتاح هنا بيغيّر حاجة على الشاشة ----
const SL='kk_set',SET={toast:1,hints:1,snap:0,snapStep:0.25,giz:1,undo:80,heal:1,keyOn:1,keyStr:1,shade:'',accent:'',save:1,saveGap:2500,ui:1};
try{Object.assign(SET,JSON.parse(localStorage.getItem(SL)||'{}'))}catch(e){window.__kkErr&&window.__kkErr('md-ui:9',e)}
const saveSet=()=>{try{localStorage.setItem(SL,JSON.stringify(SET))}catch(e){window.__kkErr&&window.__kkErr('md-ui:10',e)}};
// ---- مقياس الواجهة ----
// zoom على عنصر مثبّت في كروم بيحسب مكانه قبل التكبير، فالشرايط اللي تحت بتطلع بره الشاشة.
// فبنحط كل عناصر الواجهة اللي بتقعد على الشاشة جوه صندوق واحد بعرض 100/v ومتكبّر بـ transform:
// كل عنصر بيتحسب على المقاس الجديد والشِل نفسه ما بيتغيّرش. الصندوق pointer-events:none واللي
// جواه بس بياخد اللمس، فالكانفس بيفضل شغال زي ما هو.
const UI_CHROME=['rs','ku','rs-modes','rs-vm','rs-fps','kk-selbar','tlbar','ed-bar','rs-nav'];
const UI_FIT=['rs-modes','rs-tabs','rs-vm','tlbar'];
let UIW=null;
function uiWrap(){
 if(!UIW||!UIW.isConnected){
  UIW=document.createElement('div');UIW.id='ui-scale';
  UIW.style.cssText='position:fixed;top:0;left:0;z-index:70;pointer-events:none';
  document.body.appendChild(UIW);
  if(!document.getElementById('ui-scale-css')){const st=document.createElement('style');st.id='ui-scale-css';
   st.textContent='#ui-scale>*{pointer-events:auto}#ui-scale>#rs,#ui-scale>#ku{pointer-events:none}#ui-scale>#rs *,#ui-scale>#ku *{pointer-events:auto}'+
   '#ui-scale #rs-modes,#ui-scale #rs-tabs,#ui-scale #rs-vm{scroll-snap-type:x proximity;scrollbar-width:none}'+
   '#ui-scale #rs-modes>*,#ui-scale #rs-tabs>*,#ui-scale #rs-vm>*{scroll-snap-align:start}'+
   '#rs-tabs[data-icononly] button span{display:none}#rs-tabs[data-icononly] button{font-size:20px;gap:0}'+
   '#rs-name{min-width:64px}#rs-top button{min-width:0}'+
   '.ks-chips{-webkit-mask-image:linear-gradient(to right,transparent 0,#000 14px,#000 calc(100% - 14px),transparent 100%);mask-image:linear-gradient(to right,transparent 0,#000 14px,#000 calc(100% - 14px),transparent 100%)}';
   document.head.appendChild(st)}
 }
 return UIW;
}
// الشريط اللي محتواه أوسع من مكانه بيتقلّص مسافاته بدل ما يقص آخر زرار؛ ولو لسه، بيسحب أفقي
function fitStrip(e){
 if(!e)return;
 e.style.overflowX='';
 if(e.scrollWidth<=e.clientWidth-3)return;
 const g0=parseFloat(getComputedStyle(e).gap)||0,p0=parseFloat(getComputedStyle(e).paddingInlineStart)||0;
 for(let i=1;i<=6&&e.scrollWidth>e.clientWidth-3;i++){
  e.style.gap=Math.max(0,g0-i)+'px';e.style.paddingInline=Math.max(2,p0-i*2)+'px'}
 // لسه واقف؟ نقلّل حشو الأزرار نفسها شوية بدل ما نقصّ نص
 const bs=[...e.querySelectorAll('button')];
 const bp=bs.map(b=>parseFloat(getComputedStyle(b).paddingInlineStart)||0);
 bs.forEach(b=>{b.style.minWidth='0'});
 for(let i=1;i<=4&&e.scrollWidth>e.clientWidth-3;i++){
  bs.forEach((b,k)=>{b.style.paddingInline=Math.max(0,bp[k]-i*3)+'px'})}
 // وبعد كده نصغّر خط الأزرار نص نقطة كل خطوة: الشريط على ١٣٠٪ لسه مقروء، وبيدخل كله
 const fs=bs.map(b=>parseFloat(getComputedStyle(b).fontSize)||11);
 for(let i=1;i<=5&&e.scrollWidth>e.clientWidth-3;i++){
  bs.forEach((b,k)=>{b.style.fontSize=Math.max(9,fs[k]-i*0.5)+'px'})}
 if(e.scrollWidth>e.clientWidth-3)e.style.overflowX='auto';
}
function applyUIScale(){
 const v=Math.max(.7,Math.min(1.5,Math.round((+SET.ui||1)*100)/100)),rtl=document.documentElement.dir==='rtl';
 const w=uiWrap();
 UI_CHROME.forEach(id=>{const e=document.getElementById(id);if(e&&e.parentElement!==w)w.appendChild(e)});
 w.style[rtl?'right':'left']='0';w.style[rtl?'left':'right']='auto';
 w.style.width=v===1?'100%':(100/v)+'%';w.style.height=v===1?'100%':(100/v)+'%';
 w.style.transformOrigin=rtl?'top right':'top left';
 w.style.transform=v===1?'':'scale('+v+')';
 // الشرايط اللي بتتحرك بالجافاسكريبت بتحسب مكانها من الشاشة، فلازم تتظبط تاني بعد أي تغيير مقياس
 try{if(window.__kkPlace)window.__kkPlace()}catch(e){} // ممنوع dispatchEvent('resize') هنا: فيه مستمع resize بينادي applyUIScale فتلف على نفسها
 // فوق ١٢٠٪ شريط التابات أيقونات بس (قرار كريم): التنقّل الأساسي يفضل ظاهر كله من غير سحب
 const tb=document.getElementById('rs-tabs');
 if(tb){if(v>1.2){tb.setAttribute('data-icononly','1');tb.style.gap='0px';tb.style.paddingInline='2px';
   [...tb.querySelectorAll('button')].forEach(b=>{b.style.paddingInline='0px';b.style.minWidth='0'})}
  else{tb.removeAttribute('data-icononly');tb.style.gap='';tb.style.paddingInline='';
   [...tb.querySelectorAll('button')].forEach(b=>{b.style.paddingInline='';b.style.minWidth=''})}}
 // شرايط الشيت (chips) بتسحب أفقي كمان: نفس التلاشي على الحافة
 document.querySelectorAll('.ks-chips').forEach(e=>{
  if(e.scrollWidth>e.clientWidth+1)e.style.maskImage='linear-gradient(to right,transparent 0,#000 14px,#000 calc(100% - 14px),transparent 100%)';
  else e.style.maskImage=''});
 // الإخفاء/التكبير بيغيّر المقاس بعد ما الشرايط تتملي، فإعادة الضبط بتتعاد بعد لحظة
 clearTimeout(window.__uiFitT);window.__uiFitT=setTimeout(()=>{UI_FIT.forEach(id=>fitStrip(document.getElementById(id)))},220);
 // الخطوط بتوصل بعد أول رسم فالعرض الحقيقي بيزيد: إعادة ضبط بعد ما تحمّل
 try{if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{UI_FIT.forEach(id=>fitStrip(document.getElementById(id)))});}catch(e){window.__kkErr&&window.__kkErr('md-ui:78',e)}
 clearTimeout(window.__uiFitT2);window.__uiFitT2=setTimeout(()=>{UI_FIT.forEach(id=>fitStrip(document.getElementById(id)))},1400);
 UI_FIT.forEach(id=>{const e=document.getElementById(id);if(!e)return;fitStrip(e);
  // تلاشي خفيف على الحواف لما في محتوى زيادة، بدل القطع الحاد
  if(e.scrollWidth>e.clientWidth+1)e.style.maskImage='linear-gradient(to right,transparent 0,#000 14px,#000 calc(100% - 14px),transparent 100%)';
  else e.style.maskImage=''});
}
function applySet(){
 window.__hints=SET.hints?1:0;
 window.__gizK=+SET.giz||1;window.__undoMax=+SET.undo||80;window.__healOn=SET.heal?1:0;
 try{if(window.gizApi&&gizApi.size)gizApi.size(window.__gizK)}catch(e){/* probe: intentional, nothing to report */}
 try{const L=keyLight();if(L){if(L.userData._kb===undefined)L.userData._kb=L.intensity||1;
  L.visible=SET.keyOn!==0;L.intensity=(L.userData._kb)*(+SET.keyStr||1)}}catch(e){}
 try{if(SET.accent){document.documentElement.style.setProperty('--accent',SET.accent);document.documentElement.style.setProperty('--ac',SET.accent)}
  else{document.documentElement.style.removeProperty('--accent');document.documentElement.style.removeProperty('--ac')}}catch(e){}
 try{if(window.kkSaveApi&&kkSaveApi.setGap){kkSaveApi.setGap(+SET.saveGap||2500);kkSaveApi.enable(SET.save!==0)}}catch(e){window.__kkErr&&window.__kkErr('md-ui:93',e)}
 try{applyUIScale()}catch(e){window.__kkErr&&window.__kkErr('md-ui:94',e)}
 try{if(window.edApi&&edApi.snap)edApi.snap(!!SET.snap,SET.snapStep)}catch(e){/* probe: intentional, nothing to report */}
}
function keyLight(){let L=null;try{S.traverse(o=>{if(o.isDirectionalLight&&o.castShadow&&!L)L=o})}catch(e){}return L}
let shadeDone=false;
function applyShade(){if(shadeDone||!SET.shade)return;const b=[...document.querySelectorAll('#rs-vm button')].find(x=>(x.title||'')===SET.shade);
 if(b){b.click();shadeDone=true}}
setInterval(applyShade,600);
function gateToast(){
 const cur=window.rsToast;
 if(!cur||cur.__gated)return;
 const g=function(m,ms){if(!SET.toast)return;return cur(m,ms)};
 g.__gated=1;window.rsToast=g;
}
setInterval(gateToast,400);gateToast();applySet();
// الشِل بيتولد بعد الموديول ده، فالمقياس بيتطبق أول ما #rs يبان (أو بعد ١٠ ث على الأكثر)
(function uiBoot(){let n=0;const t=setInterval(()=>{if(document.getElementById('rs')||++n>40){clearInterval(t);applySet();
 // الشرايط بتتملي بعد ما الشِل يتولد، فإعادة الضبط بتتعاد بعدين كمان
 [600,1500,3000].forEach(d=>setTimeout(()=>{try{applyUIScale()}catch(e){window.__kkErr&&window.__kkErr('md-ui:112',e)}},d))}},250)})();
addEventListener('resize',()=>{try{applyUIScale()}catch(e){window.__kkErr&&window.__kkErr('md-ui:113',e)}});
const $=(t,c,p,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;if(p)p.appendChild(e);return e};
const G=[
['build','🧱','ابنِ',[['➕','إضافة','#add'],['🏺','واقعي','🏺 واقعي'],['🚗','عربيات','🚗 عربيات'],['📥','استيراد GLB','#glb'],['🔷','مودلينج+','🔷 مودلينج+'],['🧱','خامة فيس','🧱 خامة فيس'],['🔶','محرر الفيسات','#qdopen'],['🗂','طبقات','#lyopen'],['🎨','خامات','#mtopen'],['🧰','أدوات','🧰 أدوات']]],
['move','🎞','حرّك',[['🎞','حركة','🎞 حركة'],['🛤','مسار','🛤 مسار'],['📈','سرعة','📈 سرعة'],['⏱','تايم لاين','~تايم لاين'],['🎥','كاميرا حرة','🎥 كاميرا حرة'],['💥','كسر','💥 كسر']]],
['char','🧍','شخصية',[['🧍','شخصية','#bchar'],['🚘','ركّب في عربية','🚘 ركّب في عربية'],['🧣','قماش','🧣 قماش'],['🎯','غطّي المحدد','🎯*']]],
['mood','🌤','جو',[['💡','مصابيح','#lkopen'],['🔆','إضاءة','#bli'],['✨','توهج','#ltopen'],['🌤','بيئة','#enopen'],['⭐','نجوم','⭐ نجوم*'],['✨','جودة','#bq'],['⚙','أداء','⚙ أداء']]],
['file','💾','ملف',[['💾','حفظ','#bs'],['📂','فتح','#bl'],['📷','صورة','#shot'],['🎬','فيديو','#bvid'],['📦','تصدير GLB','📦 GLB']]],
['room','🏠','الغرفة',[['📐','القياسات','@room'],['🪞','صور الوجوه','#bf'],['👁','منظور داخلي','#bv'],['🎥','كاميرا','#bcam'],['✏️','حرّر الغرفة','#redit']]]];
const EDIT=[['⟲','يسار','#rl'],['⟳','يمين','#rr'],['＋','كبّر','#sp'],['－','صغّر','#sm'],['🎨','لون','#col'],['↶','تراجع','↶'],['↷','إعادة','↷'],['🗑','حذف','#del']];
const OT=b=>window.kuT?kuT.orig(b):b.textContent;
function find(k){if(k[0]==='~'){k=k.slice(1);return[...document.querySelectorAll('button')].find(b=>!b.closest('#ku')&&OT(b).includes(k)&&OT(b).length<20)}if(k[0]==='#')return document.getElementById(k.slice(1));const pre=k.endsWith('*');if(pre)k=k.slice(0,-1);return[...document.querySelectorAll('button')].find(b=>!b.closest('#ku')&&(pre?OT(b).trim().startsWith(k):OT(b).trim()===k))}
const css=$('style',0,document.head);
function paint(){const[,h,s]=SW[st.sw],L=st.L,a=`hsl(${h},${s}%,${L}%)`,a2=`hsl(${h+42},${s}%,${Math.max(25,L-10)}%)`;
document.documentElement.style.cssText=`--ac:${SET.accent||a};--acbg:${st.grad?`linear-gradient(135deg,${a},${a2})`:a};--kh:${st.small?'35vh':'50vh'}`;
document.body.className=document.body.className.replace(/ku-m\w|ku-icons/g,'')+' ku-m'+st.mode+(st.icons?' ku-icons':'');
document.body.style.setProperty('--kb',{A:'74px',B:'64px',C:'6px'}[st.mode]);const rt=document.documentElement.dir==='rtl',w=st.mode==='C'?'62px':'6px';document.body.style.setProperty('--kl',rt?'6px':w);document.body.style.setProperty('--kr',rt?w:'6px')}
css.textContent=`#top,#bot{display:none!important}#tlbar{bottom:var(--kb)!important;max-height:40vh;overflow:auto}
#ku,#ku *{font-family:system-ui,sans-serif}
#ku button{background:#2a2d36;color:#eee;border:0;border-radius:10px;padding:8px 10px;font-size:13px}
#ku .on,#ku button.ac{background:var(--acbg)!important;color:#fff}
button.on{background:var(--acbg)!important}input[type=range]{accent-color:var(--ac)}
#ku-top{position:fixed;top:6px;left:6px;right:6px;height:40px;display:flex;gap:6px;align-items:center;z-index:50;pointer-events:none}
#ku-top>*{pointer-events:auto}
#ku-pill{flex:1;text-align:center;background:#1b1d23ee;border-radius:12px;padding:9px;font-size:13px;color:#ddd;border-bottom:2px solid var(--ac)}
#ku-top button{background:#1b1d23ee!important;width:42px;height:38px;font-size:16px;padding:0}
#ku-sel{position:fixed;top:50px;left:6px;right:6px;display:none;gap:5px;align-items:center;background:#1b1d23f2;border-radius:14px;padding:6px;z-index:50;border-bottom:2px solid var(--ac)}
#ku-sel b{flex:1;font-size:13px;color:#fff;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;padding:0 6px}
#ku-sel button{min-width:36px;padding:8px 8px;font-size:15px}
.ku-icons .kl{display:none}
#ku-dock{position:fixed;left:6px;right:6px;bottom:6px;height:60px;background:#1b1d23f5;border-radius:18px;display:none;gap:6px;padding:6px;z-index:50}
#ku-dock button{flex:1;display:flex;flex-direction:column;align-items:center;gap:1px;font-size:11px;padding:4px;background:transparent!important}
#ku-dock button i{font-style:normal;font-size:20px}
#ku-tabs{position:fixed;left:6px;right:6px;bottom:6px;height:50px;background:#1b1d23f5;border-radius:14px;display:none;padding:4px;gap:3px;z-index:50}
#ku-tabs button{flex:1;font-size:10px;padding:2px;background:transparent!important;display:flex;flex-direction:column;align-items:center}#ku-tabs button i{font-style:normal;font-size:17px}
#ku-rail{position:fixed;inset-inline-start:6px;top:96px;bottom:6px;width:50px;background:#1b1d23f5;border-radius:16px;display:none;flex-direction:column;gap:4px;padding:4px;z-index:50;align-items:center;justify-content:center}
#ku-rail button{width:42px;height:42px;padding:0;font-size:19px;background:transparent!important}
#ku-rail button.plus{background:var(--acbg)!important;border-radius:50%;margin-bottom:6px}
.ku-mA #ku-dock,.ku-mB #ku-tabs{display:flex}.ku-mC #ku-rail{display:flex}
#ku-grid{position:fixed;display:none;background:#1b1d23fa;border-radius:16px;padding:8px;z-index:55;gap:6px;flex-wrap:wrap;max-height:50vh;overflow:auto}
#ku-grid.show{display:flex}
.ku-mA #ku-grid{left:6px;right:6px;bottom:74px}
.ku-mB #ku-grid{left:6px;right:6px;bottom:62px;flex-wrap:nowrap;overflow-x:auto}
.ku-mC #ku-grid{inset-inline-start:62px;top:110px;flex-direction:column;flex-wrap:nowrap;width:170px}
#ku-grid button{display:flex;gap:6px;align-items:center;white-space:nowrap}
.ku-mA #ku-grid button{flex:1 1 30%;flex-direction:column;gap:2px;min-height:58px;justify-content:center;font-size:12px}
.ku-mA #ku-grid button i,.ku-mB #ku-grid button i{font-style:normal;font-size:20px}
.ku-mB #ku-grid button{flex-direction:column;min-width:70px;font-size:11px}
#ku-grid h4{width:100%;margin:0 0 2px;font-size:12px;color:#9aa}
.ku-card:not(.ku-dragged){top:auto!important;bottom:var(--kb)!important;left:var(--kl)!important;right:var(--kr)!important;max-width:none!important;width:auto!important}
.ku-card{max-height:var(--kh)!important;overflow-y:auto!important;z-index:60!important;background:#1b1d23f7!important;border-bottom:2px solid var(--ac)}
.ku-h{position:sticky;top:0;text-align:center;font-size:11px;color:#8a909c;background:#1b1d23;border-radius:8px;padding:4px;margin-bottom:4px;touch-action:none;cursor:grab;z-index:3;flex:none;align-self:stretch;width:100%}
#ku-set{position:fixed;left:8px;right:8px;top:54px;bottom:8px;background:#16181dfa;border-radius:18px;padding:12px;z-index:70;display:none;overflow:auto;font-size:14px;color:#eee}
#ku-set.show{display:block}#ku-set h3{margin:12px 0 6px;font-size:13px;color:#9aa}
#ku-set label{display:flex;gap:8px;align-items:center;padding:7px 0}
.ku-sws{display:flex;gap:8px;flex-wrap:wrap}.ku-sws span{width:34px;height:34px;border-radius:50%;border:3px solid transparent}.ku-sws span.on{border-color:#fff}
#ku-room{display:none;position:fixed;z-index:60;background:#1b1d23fa;border-radius:14px;padding:8px;left:6px;right:6px;bottom:var(--kb);gap:6px;flex-wrap:wrap;align-items:center;max-height:50vh;overflow:auto}
#ku-room.show{display:flex}
#ku-sheet{position:fixed;left:6px;right:6px;bottom:74px;max-height:62vh;overflow:auto;background:#1b1d23fa;border-radius:16px;padding:8px;z-index:56;display:none}
#ku-sheet.show{display:block}#ku-sheet input{width:100%;margin-bottom:6px}
#ku-sheet .g{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px}#ku-sheet h4{margin:6px 0 3px;font-size:12px;color:#9aa;width:100%}
#ku-sheet button{display:flex;flex-direction:column;align-items:center;flex:1 1 28%;font-size:12px;min-height:54px;justify-content:center}#ku-sheet button i{font-style:normal;font-size:19px}`;
const R=$('div',0,document.body);R.id='ku';
const top=$('div',0,R);top.id='ku-top';
const bs=$('button',0,top,'⚙');const pill=$('div',0,top);pill.id='ku-pill';pill.textContent='v41 · غرفة جاهزة';
const bu=$('button',0,top,'↶'),br=$('button',0,top,'↷');bu.onclick=()=>{close();(find('↶')||{click(){}}).click()};br.onclick=()=>{close();(find('↷')||{click(){}}).click()};
const kbar=$('div',0,R);kbar.id='ku-sel';const dock=$('div',0,R);dock.id='ku-dock';const tabs=$('div',0,R);tabs.id='ku-tabs';const rail=$('div',0,R);rail.id='ku-rail';
const grid=$('div',0,R);grid.id='ku-grid';const sheet=$('div',0,R);sheet.id='ku-sheet';const set=$('div',0,R);set.id='ku-set';const room=$('div',0,R);room.id='ku-room';
function close(){grid.classList.remove('show');sheet.classList.remove('show');room.classList.remove('show');set.classList.remove('show');[...R.querySelectorAll('.cur')].forEach(e=>e.classList.remove('cur','on'))}
function use(t){st.rec=[t[1]].concat(st.rec.filter(x=>x!==t[1])).slice(0,6);save()}
function closeCards(){document.querySelectorAll('.ku-card').forEach(e=>{if(getComputedStyle(e).display==='none')return;const x=[...e.querySelectorAll('button')].find(b=>/^(×|✕|إغلاق|X)$/.test(OT(b).trim()));if(x)x.click();if(getComputedStyle(e).display!=='none')e.style.display='none'})}
function run(t){close();use(t);closeCards();if(t[2]==='@room'){room.classList.add('show');return}const b=find(t[2]);if(b)b.click();else console.log('ku: missing '+t[2])}
function tbtn(t,p){const b=$('button',0,p,`<i>${t[0]}</i><span class="kl">${t[1]}</span>`);b.onclick=()=>run(t);return b}
function showGrid(g,btn){const was=btn&&btn.classList.contains('cur');close();if(was)return;grid.innerHTML='';if(st.mode==='A')$('h4',0,grid,g[2]);(g[0]==='edit'?EDIT.map(x=>['','','']).length&&g[3]:g[3]).forEach(t=>tbtn(t,grid));grid.classList.add('show');if(btn)btn.classList.add('cur','on')}
const GE=['edit','✏️','تعديل',EDIT];
function build(){dock.innerHTML='';tabs.innerHTML='';rail.innerHTML='';
[['➕','إضافة',()=>G[0]],['✏️','تعديل',()=>GE],['🎞','حركة',()=>G[1]]].forEach(([i,l,f])=>{const b=$('button',0,dock,`<i>${i}</i><span>${l}</span>`);b.onclick=()=>showGrid(/** @type {any} */(f)(),b)});
const mb=$('button',0,dock,'<i>☰</i><span>المزيد</span>');mb.onclick=()=>{const w=sheet.classList.contains('show');close();if(!w){mk();sheet.classList.add('show');mb.classList.add('cur','on')}};
G.forEach(g=>{const b=$('button',0,tabs,`<i>${g[1]}</i><span>${g[2]}</span>`);b.onclick=()=>showGrid(g,b);const r=$('button',0,rail,g[1]);r.title=g[2];r.onclick=()=>showGrid(g,r)});
const p=$('button','plus',rail,'＋');rail.insertBefore(p,rail.firstChild);p.onclick=()=>showGrid(G[0],p);
const eb=$('button',0,rail,'✏️');eb.onclick=()=>showGrid(GE,eb)}
function mk(){sheet.innerHTML='';const q=$('input',0,sheet);q.placeholder='🔍 ابحث عن أداة';const box=$('div',0,sheet);
function draw(f){box.innerHTML='';const all=G.flatMap(g=>g[3].map(t=>[g[2],t]));
if(f){const g=$('div','g',box);all.filter(([,t])=>t[1].includes(f)).forEach(([,t])=>tbtn(t,g));return}
if(st.rec.length){$('h4',0,box,'آخر استخدام');const g=$('div','g',box);st.rec.forEach(n=>{const x=all.find(([,t])=>t[1]===n);if(x)tbtn(x[1],g)})}
G.forEach(g=>{$('h4',0,box,g[2]);const d=$('div','g',box);g[3].forEach(t=>tbtn(t,d))})}
q.oninput=()=>draw(q.value.trim());draw('')}
// room mini card: move original inputs here
function mkRoom(){const ids=['W','L','H','rshp','renv'];if(!document.getElementById('W'))return false;[['العرض','W'],['الطول','L'],['الارتفاع','H'],['الشكل','rshp'],['البيئة','renv']].forEach(([l,i])=>{const e=document.getElementById(i);if(!e)return;const lb=$('label',0,room,l+' ');lb.style.cssText='font-size:12px;color:#9aa';lb.appendChild(e)});return true}
function setUI(){set.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:16px">⚙ الإعدادات</b></div>';
const x=$('button',0,set,'✕');x.style.cssText='position:absolute;inset-inline-end:10px;top:10px';x.onclick=close;
// اللغة: عربي/إنجليزي بس، والسويتش هنا في الإعدادات (قرار كريم، ١١ ديسمبر ٢٠٢٦). الافتراضي إنجليزي.
$('h3',0,set,'اللغة');
{const row=$('div',0,set);row.style.cssText='display:flex;gap:8px;padding:2px 0 8px';
 [['ar','العربية'],['en','English']].forEach(([code,label])=>{const b=$('button',window.kuT&&kuT.cur()===code?'on':'',row,label);
  b.style.cssText='flex:1;min-height:44px;font-size:14px';b.dataset.lang=code;
  b.onclick=()=>{try{kuT.set(code)}catch(e){}setUI()}})}
$('h3',0,set,'التنبيهات');
[['toast','تنبيهات على الشاشة'],['hints','تلميحات الأزرار']].forEach(([k,l])=>{const c=$('label',0,set,`<input type=checkbox ${SET[k]?'checked':''}> ${l}`);c.firstChild.onchange=e=>{SET[k]=e.target.checked?1:0;saveSet();applySet()}});
$('h3',0,set,'السناب');
{const c=$('label',0,set,`<input type=checkbox ${SET.snap?'checked':''}> السناب شغال`);c.firstChild.onchange=e=>{SET.snap=e.target.checked?1:0;saveSet();applySet()};
 const r=$('label',0,set,'الخطوة <select style="flex:1"><option>0.1</option><option>0.25</option><option>0.5</option><option>1</option></select>');
 const sel=r.querySelector('select');sel.value=String(SET.snapStep);sel.onchange=()=>{SET.snapStep=+sel.value;saveSet();applySet()}}
$('h3',0,set,'المحاور والتراجع');
{const r3=$('label',0,set,'حجم المحاور <select style="flex:1"><option value="0.7">صغير</option><option value="1">وسط</option><option value="1.5">كبير</option></select>');
 const g3=r3.querySelector('select');g3.value=String(SET.giz||1);g3.onchange=()=>{SET.giz=+g3.value;saveSet();applySet()};
 const r4=$('label',0,set,'خطوات التراجع <select style="flex:1"><option>20</option><option>40</option><option>80</option></select>');
 const u4=r4.querySelector('select');u4.value=String(SET.undo||80);u4.onchange=()=>{SET.undo=+u4.value;saveSet();applySet()};
 const c5=$('label',0,set,`<input type=checkbox ${SET.heal!==0?'checked':''}> تصليح الخامة تلقائيًا`);c5.firstChild.onchange=e=>{SET.heal=e.target.checked?1:0;saveSet();applySet()}}
$('h3',0,set,'الإضاءة والعرض');
{const k=$('label',0,set,`<input type=checkbox ${SET.keyOn!==0?'checked':''}> الإضاءة الرئيسية`);k.firstChild.onchange=e=>{SET.keyOn=e.target.checked?1:0;saveSet();applySet()};
 const ks=$('label',0,set,'قوتها <select style="flex:1"><option value="0.5">خفيفة</option><option value="1">عادية</option><option value="1.5">قوية</option></select>');
 const ksel=ks.querySelector('select');ksel.value=String(SET.keyStr||1);ksel.onchange=()=>{SET.keyStr=+ksel.value;saveSet();applySet()};
 const sh=$('label',0,set,'العرض <select style="flex:1"><option value="رمادي">رمادي</option><option value="ملوّن">ملوّن</option><option value="رندر">رندر</option></select>');
 const shs=sh.querySelector('select');shs.value=SET.shade||'رمادي';shs.onchange=()=>{SET.shade=shs.value;shadeDone=false;saveSet();applySet();applyShade()};
 const ac=$('label',0,set,'لون التمييز <input type=color style="flex:1" value="'+(SET.accent||'#38bdf8')+'">');
 const acs=ac.querySelector('input');acs.oninput=()=>{SET.accent=acs.value;saveSet();applySet()}}
$('h3',0,set,'الحفظ والحجم');
{const sv=$('label',0,set,`<input type=checkbox ${SET.save!==0?'checked':''}> الحفظ التلقائي`);sv.firstChild.onchange=e=>{SET.save=e.target.checked?1:0;saveSet();applySet()};
 const sg=$('label',0,set,'كل <select style="flex:1"><option value="2500">2.5 ث</option><option value="5000">5 ث</option><option value="10000">10 ث</option><option value="30000">30 ث</option></select>');
 const sgs=sg.querySelector('select');sgs.value=String(SET.saveGap||2500);sgs.onchange=()=>{SET.saveGap=+sgs.value;saveSet();applySet()};
 const ui=$('label',0,set,'مقياس الواجهة');
 const uiBox=$('div',0,ui);uiBox.style.cssText='display:flex;align-items:center;gap:6px;flex:1';
 const uiM=$('button',0,uiBox,'−'),uiR=$('input',0,uiBox),uiP=$('button',0,uiBox,'+'),uiV=$('b',0,uiBox);
 uiR.type='range';uiR.min='70';uiR.max='150';uiR.step='5';uiR.style.flex='1';
 uiM.style.cssText='min-width:34px;min-height:34px;padding:0;font-size:16px';
 uiP.style.cssText='min-width:34px;min-height:34px;padding:0;font-size:16px';
 uiV.style.cssText='min-width:40px;text-align:center;font-size:12px;color:#9aa';
 const uiNow=Math.round((+SET.ui||1)*100);uiR.value=String(uiNow);uiV.textContent=uiNow+'%';
 const uiSet=p=>{p=Math.max(70,Math.min(150,Math.round(p/5)*5));SET.ui=p/100;saveSet();applySet();uiR.value=String(p);uiV.textContent=p+'%'};
 uiM.onclick=()=>uiSet(+uiR.value-5);uiP.onclick=()=>uiSet(+uiR.value+5);uiR.oninput=()=>uiSet(+uiR.value)}
}
bs.onclick=()=>{const w=set.classList.contains('show');close();if(!w){setUI();set.classList.add('show')}};
// selection bar
function cur(){try{return typeof sel!=='undefined'&&sel&&sel.parent?sel:null}catch(e){return null}}
EDIT.slice(0,5).concat([EDIT[7]]).forEach(t=>{const b=$('button',0,kbar,t[0]);b.title=t[1];b.onclick=()=>{const o=find(t[2]);if(o)o.click()}});
const sname=$('b',0,kbar,'');kbar.insertBefore(sname,kbar.firstChild);
// card handles
const EX=new Set(['top','bot','tlbar','info','ku','ed-bar']);
function cards(){let n=0;for(const e of document.body.children){if(EX.has(e.id)||['CANVAS','SCRIPT','STYLE','BUTTON','VIDEO'].includes(e.tagName))continue;if(e.closest('#ku'))continue;const cs=getComputedStyle(e);if(cs.position!=='fixed'||cs.display==='none')continue;const r=e.getBoundingClientRect();if(r.height<50||r.height>innerHeight*0.72||!e.querySelector('button,input,select')||(e.innerText||'').replace(/⠿[^\n]*|✕|×/g,'').trim().length<2)continue;n++;
if(!e.classList.contains('ku-card')){e.classList.add('ku-card');[...e.children].slice(0,3).forEach(c=>{if(c.className!=='ku-h'&&OT(c).length<30&&/اسحب من هنا/.test(OT(c)))c.style.display='none'});const h=$('div','ku-h',null,'⠿ اسحب الكارت');e.insertBefore(h,e.firstChild);const cx=document.createElement('button');cx.textContent='✕';cx.setAttribute('aria-label','close');cx.style.cssText='position:absolute;top:4px;inset-inline-end:6px;width:30px;height:26px;padding:0;z-index:2';cx.onclick=ev=>{ev.stopPropagation();e.style.display='none'};cx.onpointerdown=ev=>ev.stopPropagation();h.style.paddingInlineEnd='34px';h.appendChild(cx);
let sx,sy,ox,oy,d=false;h.onpointerdown=ev=>{const rr=e.getBoundingClientRect();d=true;sx=ev.clientX;sy=ev.clientY;ox=rr.left;oy=rr.top;h.setPointerCapture(ev.pointerId);ev.preventDefault()};
h.onpointermove=ev=>{if(!d)return;if(!e.classList.contains('ku-dragged')){e.classList.add('ku-dragged');e.style.bottom='auto';e.style.right='auto'}e.style.left=Math.max(0,Math.min(innerWidth-60,ox+ev.clientX-sx))+'px';e.style.top=Math.max(0,Math.min(innerHeight-60,oy+ev.clientY-sy))+'px'};
h.onpointerup=()=>{d=false}}}
return n}
function tick(){const t=cur();
 document.querySelectorAll('.ks-chips').forEach(e=>{const need=e.scrollWidth>e.clientWidth+1,has=e.style.maskImage;
  if(need&&!has)e.style.maskImage='linear-gradient(to right,transparent 0,#000 14px,#000 calc(100% - 14px),transparent 100%)';
  else if(!need&&has)e.style.maskImage=''});kbar.style.display=(t&&st.selbar)?'flex':'none';if(t)sname.textContent=(t.userData&&(t.userData.name||t.userData.label))||t.name||'عنصر محدد';
const tl=find('~تايم لاين');if(tl&&!tl.dataset.ku){tl.dataset.ku='1';tl.style.display='none'}
const cn=cards();if(cn>(window.__kuCn|0)){grid.classList.remove('show');sheet.classList.remove('show')}window.__kuCn=cn}
if(document.getElementById('W'))mkRoom();else setTimeout(mkRoom,1500);
build();paint();setInterval(tick,300);
window.addEventListener('kk-lang',()=>{paint();try{applyUIScale()}catch(e){window.__kkErr&&window.__kkErr('md-ui:266',e)}});
window.kuApi={st,find,close,G,paint,showGrid,openSet:()=>{close();setUI();set.classList.add('show')}};
})();

;(function(){var s=document.createElement("script");s.src="models-data/md-i18n-d1.js";document.body.appendChild(s)})();
