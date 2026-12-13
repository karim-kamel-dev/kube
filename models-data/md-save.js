// 💾 حفظ تلقائي + نسخ احتياطية (محلي بالكامل، من غير سيرفر)
(function(){
"use strict";
if(window.__kkSave)return;window.__kkSave=1;
const SHARE_ON=false;   // لينك المشاركة (المرحلة ب) — يتفتح بعد موافقة كريم
/* KEEP is this session's working history (40 ticks at the 2.5 s cadence is about a minute and a half of
   work); OLDKEEP is how many records of an earlier session survive once the restore prompt is answered. */
const DB='kkroom',ST='snaps',KEEP=40,OLDKEEP=10,MINCUR=5,MAXB=15*1024*1024;
/* How many records a scene earns. A record is the whole scene as JSON, so a light room keeps the forty the
   comment above describes, and a scene carrying a sculpted body (megabytes) cannot: forty of those fill the
   browser's storage and the save starts failing. The count follows the size of the newest record, and MAXB
   stays the hard stop on the total. */
function keepPlan(size){const s=size||0;
 if(s>8*1048576)return{c:3,o:1,min:1};
 if(s>2*1048576)return{c:8,o:2,min:2};
 if(s>512*1024)return{c:16,o:4,min:3};
 return{c:KEEP,o:OLDKEEP,min:MINCUR}}
/* records carry the session that wrote them, so a reload can tell its own ticks from the ones that came
   before it. answered flips the moment the restore prompt is answered either way (رجّع or جديد). */
const SID=Date.now();let answered=false;
const $=id=>document.getElementById(id);
/* تثبيت مكان شريط الحفظ فوق أي ستايل تاني */
(function(){const st=document.createElement('style');st.id='kksvcss';
 st.textContent='#kksvbar{position:fixed!important;left:8px!important;right:auto!important;top:56px!important;bottom:auto!important;width:auto!important;display:inline-flex!important;flex-wrap:wrap!important;align-items:center!important;gap:4px!important}'+
 /* left:50% + translateX(-50%) capped the shrink-to-fit width at half the screen, so the message
    column was squeezed to a few characters and the buttons overflowed the card. Anchoring both
    edges and letting the card size itself inside them keeps the text inside a box that fits. */
 '#kksvtoast{position:fixed!important;left:auto!important;right:10px!important;top:auto!important;bottom:calc(150px + env(safe-area-inset-bottom))!important;transform:none!important;width:auto!important;max-width:min(80%,320px)!important;margin:0!important;padding:5px 9px!important;font-size:11px!important;line-height:1.35!important;border-radius:10px!important;gap:4px!important;display:flex!important;flex-wrap:wrap!important;align-items:center!important;justify-content:flex-end!important;height:auto!important;min-height:0!important;max-height:96px!important;overflow:hidden!important;align-content:flex-start!important}'+
 '#kksvtoast>span{flex:1 1 14ch!important;min-width:0!important;overflow-wrap:anywhere!important}'+
 '#kksvtoast>button{flex:0 0 auto!important;white-space:nowrap!important}'+
 '#kksvlist{position:fixed!important;left:8px!important;right:8px!important;top:170px!important;bottom:auto!important;max-height:42vh!important;overflow:auto!important}'+
 /* the v2 shell hides every card the app drops straight into <body> (kk-start-3.js:66 and md-shell.js:53:
    body>.ku-card{opacity:0;pointer-events:none}). The toast, the versions list and the restore prompt are
    exactly that, so in v2 they were drawn at opacity 0 and could not be clicked - the restore prompt could
    never be answered. An id beats that class rule at equal !important, so they come back. */
 '#kksvtoast,#kksvlist,#kksvbar{opacity:1!important;pointer-events:auto!important}'+
 /* under the app's two chrome rows (mode row to ~95, tool row to ~145 at 360x648), not on top of them */
 '#kksvtoast{top:auto!important;bottom:calc(150px + env(safe-area-inset-bottom))!important;background:#101a24!important;box-shadow:0 6px 24px #000a!important}'+
 '#kksvlist{background:#0b1116!important}';
 document.head.appendChild(st)})();

let db=null,ok=false,last='',saving=false,iv=null,gap=2500,lastT=0,fails=0;
function open(){return new Promise(res=>{try{const r=indexedDB.open(DB,1);
 r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains(ST))d.createObjectStore(ST,{keyPath:'id',autoIncrement:true})};
 r.onsuccess=()=>{db=r.result;ok=true;res(true)};r.onerror=()=>res(false)}catch(e){res(false)}})}
function all(){return new Promise(res=>{if(!ok)return res([]);try{const q=db.transaction(ST,'readonly').objectStore(ST).getAll();q.onsuccess=()=>res((q.result||[]).sort((a,b)=>b.t-a.t));q.onerror=()=>res([])}catch(e){res([])}})}
function put(rec){return new Promise(res=>{
  if(!ok)return res(false);
  let fin=false,done=v=>{if(!fin){fin=true;res(v)}};
  try{
    const tx=db.transaction(ST,'readwrite');tx.objectStore(ST).add(rec);
    tx.oncomplete=()=>done(true);
    /* a QuotaExceeded abort fires onabort and never onerror: without this the promise stayed pending for
       ever, saving stayed true, autosave was dead for the rest of the session and the note still said saved */
    tx.onerror=()=>done(false);
    tx.onabort=()=>done(false);
    setTimeout(()=>done(false),8000);
  }catch(e){done(false)}
})}
function del(id){return new Promise(res=>{
  if(!ok)return res(false);
  let fin=false,done=v=>{if(!fin){fin=true;res(v)}};
  try{const tx=db.transaction(ST,'readwrite');tx.objectStore(ST).delete(id);
    tx.oncomplete=()=>done(true);tx.onerror=()=>done(false);tx.onabort=()=>done(false);
    setTimeout(()=>done(false),8000);
  }catch(e){done(false)}
})}
/* an imported GLB is an item in the scene but sceneData() leaves it out (ready-room-v2.html:1527 filters
   userData.glb; only cars and pm models come back through their own savers). Until the bytes can be kept,
   the loss is said out loud: in the save note, in a toast on every manual save, and inside the saved file
   as LOST, so opening that file later says what it was missing. */
let quiet=0;
function lostModels(){try{return items.filter(o=>o&&o.userData&&o.userData.glb&&!o.userData.car&&!o.userData.pm&&!o.userData.room).map(o=>o.userData.name||'موديل')}catch(e){return[]}}
function lostText(l){return l.length+' موديل مستورد مش في الحفظ ('+l.slice(0,3).join('، ')+(l.length>3?'…':'')+')'}
/* the moment a model is imported is the moment it is lost: saying it at save time is later than the person
   needs it, so a model that appears in the scene and cannot be saved is named once, right then */
let seenGlb=null;
function watchImports(){
  seenGlb=new Set(lostModels());
  setInterval(function(){
    try{const l=lostModels(),fresh=l.filter(n=>!seenGlb.has(n));
      if(fresh.length){fresh.forEach(n=>seenGlb.add(n));
        toast('⚠️ '+fresh.join('، ')+' مش هيتحفظ — الموديلات المستوردة مش بتدخل الحفظ ولا الشير',10000);
        paintLost()}}catch(e){}
  },1200);
}
/* a room file that is not a room: the app applies W/L/H and rebuilds before it reads anything else, so a
   partial file leaves a wrecked scene with no message. Nothing reaches the scene until it passes here. */
function validScene(d){
  const n=v=>typeof v==='number'&&isFinite(v);
  if(!d||typeof d!=='object'||Array.isArray(d))return 'الملف مش مشهد';
  if(!(n(d.W)&&n(d.L)&&n(d.H)&&d.W>0&&d.L>0&&d.H>0))return 'أبعاد الغرفة ناقصة أو غلط';
  if(!Array.isArray(d.items))return 'قائمة العناصر ناقصة';
  if(d.faces!==undefined&&!Array.isArray(d.faces))return 'قائمة الأوجه غلط';
  for(const it of d.items)if(!it||typeof it!=='object')return 'عنصر جوه الملف مش سليم';
  return null;
}
function wrapLoadRoom(){
  const o=window.loadRoom;if(typeof o!=='function'||o.__kkSafe)return;
  const w=function(d){
    const bad=validScene(d);
    if(bad){toast('⚠️ الملف مش سليم ('+bad+') — المشهد الحالي زي ما هو',8000);return false}
    try{return o.apply(this,arguments)}
    catch(e){
      try{if(!lostModels().length){const back=snap();if(back)o.call(this,back)}}catch(e2){}
      toast('⚠️ حصل خطأ وإحنا بنفتح الملف — رجّعت المشهد اللي كان',8000);
      throw e
    }
  };
  w.__kkSafe=1;window.loadRoom=w;
}
/* the app reads lf.files[0] inside a 900 ms timer (md-video.js:333), so the value is cleared after it */
function wrapFileInput(){
  const lf=document.getElementById('lf');if(!lf||lf.__kkReset)return;
  lf.__kkReset=1;
  lf.addEventListener('change',()=>{setTimeout(()=>{try{lf.value=''}catch(e){}},1500)});
}
function wrapSceneData(){
  const o=window.sceneData;if(typeof o!=='function'||o.__kkLoss)return;
  const w=function(){const r=o.apply(this,arguments);
    try{const l=lostModels();if(r&&typeof r==='object'){if(l.length)r.LOST=l;else delete r.LOST}
      if(!quiet&&l.length)toast('⚠️ '+lostText(l)+' — ابقى استوردهم تاني بعد الفتح',9000)}catch(e){/* probe: intentional, nothing to report */}
    return r};
  w.__kkLoss=1;window.sceneData=w;
}
function snap(){quiet++;try{return window.sceneData?sceneData():null}catch(e){return null}finally{quiet--}}
// what is on screen right now, as the string save() compares against: nothing is recorded until the
// scene differs from this
function seedLast(){const d=snap();if(!d)return false;try{last=JSON.stringify(d);return true}catch(e){return false}}
function hhmm(t){const d=new Date(t);return ('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2)}
function kb(n){return n<2048?(n+' بايت'):(Math.round(n/1024)+' كيلو')}

/* ---------- الواجهة ---------- */
let bar=null,note=null,cnt=null;
/* The strip's own two labels are written here in the app's language. They used to be Arabic left to kube's
   translator, which turned them English and never updated them: «Versions (0)» and «Not saved yet» stayed on
   screen while ten versions sat in the store. Scoped labels, not the shared dictionary. */
let lastSaveAt=0,savedCount=null;
function Ls(ar,en){try{return window.kuT&&kuT.cur&&kuT.cur()==='en'?en:ar}catch(e){return ar}}
function stripLabels(){
  if(note){
    note.textContent='💾 '+(fails?Ls('الحفظ فشل','save failed')
      :lastSaveAt?Ls('اتحفظ '+hhmm(lastSaveAt),'saved '+hhmm(lastSaveAt))
      :Ls('لسه','not saved yet'));
  }
  if(cnt)cnt.textContent='🕘 '+Ls('النسخ','Versions')+(savedCount==null?'':' ('+savedCount+')');
}
function refreshCount(){
  try{all().then(a=>{savedCount=a.length;stripLabels()}).catch(()=>{})}catch(e){}
}
function ui(){
  if(bar)return;
  bar=document.createElement('div');bar.id='kksvbar';bar.className='ku-card';
  bar.style.cssText='position:fixed;left:8px;top:56px;bottom:auto;width:auto;max-width:calc(100vw - 16px);z-index:2147481000;display:inline-flex;flex-wrap:wrap;align-items:center;gap:4px;background:#0e131b;border:1px solid #2a3648;border-radius:10px;padding:4px;direction:rtl;font-size:11px;color:#9fb3c8';
  bar.innerHTML='<span id="kksvnote" style="display:inline-block;margin:0 4px">💾 لسه</span>'+
   '<button id="kksvdl" style="border:1px solid #2a3648;background:#141a24;color:#c7d6ea;border-radius:7px;padding:3px 7px;font-size:11px">⤓ نزّل نسخة</button>'+
   '<button id="kksvup" style="border:1px solid #2a3648;background:#141a24;color:#c7d6ea;border-radius:7px;padding:3px 7px;font-size:11px">⤒ رجّع من ملف</button>'+
   '<button id="kksvls" style="border:1px solid #2a3648;background:#141a24;color:#c7d6ea;border-radius:7px;padding:3px 7px;font-size:11px">🕘 النسخ</button>'+
   '<button id="kksvsh" style="border:1px solid #2a3648;background:#141a24;color:#c7d6ea;border-radius:7px;padding:3px 7px;font-size:11px">🔗 شارك</button>';
  document.body.appendChild(bar);
  note=$('kksvnote');cnt=$('kksvls');
  [note,cnt].forEach(el=>{if(el)el.setAttribute('data-no-tr','1')});
  stripLabels();
  $('kksvdl').onclick=()=>{try{if($('bs'))$('bs').click()}catch(e){}};
  $('kksvup').onclick=()=>{try{if($('bl'))$('bl').click()}catch(e){}};
  $('kksvls').onclick=()=>list();
  $('kksvsh').onclick=()=>share();
  if(!SHARE_ON)$('kksvsh').style.display='none';
}

/* The restore prompt's sentence is written in the app's language here, and it follows a language change: left
   to kube's translator it kept the English it was given at boot ("Autosaved work from 21:10 - restore it?")
   inside an Arabic UI while its two buttons had already switched. The buttons keep their own translation. */
let promptRec=null;
function restorePromptText(r){
  return Ls('💾 فيه شغل محفوظ تلقائياً من '+hhmm(r.t)+' — ترجعه؟',
            '💾 Autosaved work from '+hhmm(r.t)+' — restore it?')
}
function paintPromptText(){
  if(!promptRec)return;
  const t=document.getElementById('kksvtoast');
  if(!t||getComputedStyle(t).display==='none')return;
  const sp=t.querySelector('span');
  if(sp){sp.setAttribute('data-no-tr','1');sp.textContent=restorePromptText(promptRec)}
}
function restorePrompt(r){
  promptRec=r;
  toast(restorePromptText(r),0,[['رجّع',()=>{promptRec=null;restore(r)}],
    ['جديد',()=>{promptRec=null;answerPrompt();seedLast();if(note)note.textContent='✨ مشهد جديد فاضي'}] ]);
  paintPromptText();
}
function toast(msg,ms,actions){
  let t=$('kksvtoast');
  if(!t){t=document.createElement('div');t.id='kksvtoast';t.className='ku-card';
   t.style.cssText='position:fixed;left:auto;right:10px;bottom:150px;top:auto;width:auto;max-width:min(80%,320px);z-index:2147482000;background:#101a24;border:1px solid #2f8a4e;border-radius:10px;padding:5px 9px;color:#dfffe9;font-size:11px;line-height:1.35;display:flex;gap:4px;align-items:center;flex-wrap:wrap;justify-content:flex-end;height:auto;min-height:0;max-height:96px;overflow:hidden;align-content:flex-start';
   document.body.appendChild(t)}
  t.innerHTML='';
  const s=document.createElement('span');s.textContent=msg;t.appendChild(s);
  (actions||[]).forEach(([label,fn])=>{const b=document.createElement('button');b.textContent=label;
   b.style.cssText='border:1px solid #2f8a4e;background:#1f5c33;color:#dfffe9;border-radius:8px;padding:4px 9px;font-size:12px;margin:0 2px';b.onclick=ev=>{ev.stopPropagation();clearTimeout(t._h);t.remove();try{fn()}catch(e){}};t.appendChild(b)});
  t.style.display='flex';
  clearTimeout(t._h);if(ms)t._h=setTimeout(()=>{t.style.display='none'},ms);
}
function list(){
  let o=$('kksvlist');
  if(!o){o=document.createElement('div');o.id='kksvlist';o.className='ku-card';
   o.style.cssText='position:fixed;left:8px;right:8px;top:170px;max-height:46vh;overflow:auto;z-index:2147481500;background:#0b1116;border:1px solid #2a3648;border-radius:12px;padding:8px;direction:rtl;color:#cfe0f5;font-size:12px';
   /* on the root element, not on body: body's own stacking context put this list under a tool panel that
      lives on the root, and its close button was unreachable behind the sculpt panel */
   document.documentElement.appendChild(o)}
  if(o.style.display!=='none'&&o.innerHTML){o.style.display='none';return}
  o.style.display='block';renderList(o);
}
/* The list is a snapshot of the store at the moment it opened; a save that lands while it is open would leave
   its count behind the strip's. Rendering it again on every save keeps the two numbers the same number. */
function renderList(o){
  /* the list is its own panel: scoped labels in the app's language (not the shared dictionary, which only
     covers part of these sentences and left the header half translated), an opaque background the shell's
     card rule cannot wash out, and a place below the menu it was opened from instead of on top of it. */
  const L=(ar,en)=>{try{return window.kuT&&kuT.cur&&kuT.cur()==='en'?en:ar}catch(e){return ar}};
  const sizeText=n=>L(n<2048?n+' بايت':Math.round(n/1024)+' كيلو', n<2048?n+' B':Math.round(n/1024)+' KB');
  o.setAttribute('data-no-tr','1');
  // the menu it was opened from is fixed, so offsetParent is null: its own display is what says whether it
  // is on screen, and its rect is where the list has to start
  const pop=document.getElementById('rs-pop-more');
  const popOn=!!pop&&getComputedStyle(pop).display!=='none';
  const popBottom=popOn?Math.round(pop.getBoundingClientRect().bottom):0;
  [['background','#0b1116'],['direction',L('rtl','ltr')],['left','8px'],['right','8px'],
   ['width','auto'],['max-width','calc(100vw - 16px)'],['top',(popBottom>0?popBottom+8:170)+'px'],
   /* above every tool panel, the sculpt one included (2147483000): a list whose close button sits under a
      panel is a list you cannot close */
   ['z-index','2147483600']]
    .forEach(([k,v])=>o.style.setProperty(k,v,'important'));
  o.innerHTML='<b style="display:block;margin-bottom:6px">'+L('🕘 النسخ المحفوظة','🕘 Saved versions')+'</b>';
  all().then(a=>{
    /* the count is the plan this scene earns, not the constant: a heavy scene keeps three, a light one forty */
    const plan=keepPlan(a.length?(a[0].size||0):0);
    /* The two numbers here are different things and used to read as one: `plan` is the retention cap for a
       scene of this size (keepPlan above), while the list holds `a.length` records right now. The header says
       both, each with the word that makes it what it is, so the count and the rows cannot disagree. */
    o.innerHTML='<b style="display:block;margin-bottom:6px">'+L('🕘 النسخ المحفوظة · '+a.length+' دلوقتي · بيسيب لحد '+plan.c+' من الجلسة دي + '+plan.o+' من اللي قبلها',
      '🕘 Saved versions · '+a.length+' now · keeps up to '+plan.c+' from this session + '+plan.o+' from before')+'</b>';
    if(!a.length){o.innerHTML+='<div style="color:#8fa3bd">'+L('مفيش نسخ لسه — أول تعديل بيتحفظ لوحده.','No versions yet - the first edit saves itself.')+'</div>';return}
    a.forEach(r=>{const d=document.createElement('div');d.style.cssText='display:flex;align-items:center;gap:6px;padding:4px 0;border-top:1px solid #1d2733';
      const s=document.createElement('span');
      s.textContent=hhmm(r.t)+' · '+sizeText(r.size||0)+(r.s&&r.s!==SID?' · '+L('جلسة قبلها','earlier session'):'');
      // a long line is ellipsised inside its own box instead of running past the panel's edge
      s.style.cssText='flex:1 1 0;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
      const b=document.createElement('button');b.textContent=L('رجّع','Restore');b.style.flex='0 0 auto';b.style.cssText='border:1px solid #2f8a4e;background:#1f5c33;color:#dfffe9;border-radius:7px;padding:3px 8px;font-size:11px';
      b.onclick=()=>restore(r);
      d.appendChild(s);d.appendChild(b);o.appendChild(d)});
    const c=document.createElement('button');c.textContent=L('✕ قفل','✕ Close');c.style.cssText='margin-top:6px;border:1px solid #2a3648;background:#141a24;color:#c7d6ea;border-radius:7px;padding:3px 8px;font-size:11px';
    c.onclick=()=>{o.style.display='none'};o.appendChild(c);
  });
}
function restore(r){
  try{
    if(!window.loadRoom)return toast('التحميل مش جاهز');
    loadRoom(JSON.parse(JSON.stringify(r.data)));
    last=JSON.stringify(r.data);
    answerPrompt();
    toast('✅ رجعت نسخة '+hhmm(r.t)+((r.data&&r.data.LOST&&r.data.LOST.length)?' — ناقصها '+lostText(r.data.LOST):''),r.data&&r.data.LOST&&r.data.LOST.length?9000:3000);
  }catch(e){toast('مش عرفت أرجّع النسخة: '+e.message,5000)}
}

/* ---------- لينك مشاركة ---------- */
const CAP=200*1024;
async function pack(){
  const d=snap();if(!d)return null;
  const js=JSON.stringify(d);
  const raw=new TextEncoder().encode(js);
  let out=raw;
  try{const cs=new CompressionStream('gzip');out=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(cs)).arrayBuffer())}catch(e){window.__kkErr&&window.__kkErr('md-save:185',e)}
  let bin='';const CH=0x8000;
  for(let i=0;i<out.length;i+=CH)bin+=String.fromCharCode.apply(null,out.subarray(i,i+CH));
  return {b64:btoa(bin).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),bytes:out.length,json:js.length};
}
async function share(){
  try{
    const p=await pack();if(!p)return toast('مفيش مشهد يتشارك');
    const url=location.origin+location.pathname+'#s='+p.b64;
    if(url.length>CAP){
      toast('المشهد كبير ('+Math.round(url.length/1024)+' كيلو) — الأفضل تشاركه كملف',0,[['نزّل الملف',()=>{try{$('bs').click()}catch(e){}}],['قفل',()=>{}]]);
      return;
    }
    let copied=false;
    try{await navigator.clipboard.writeText(url);copied=true}catch(e){/* probe: intentional, nothing to report */}
    toast(copied?('🔗 اتنسخ اللينك ('+Math.round(url.length/1024)+' كيلو)'):('🔗 اللينك ('+Math.round(url.length/1024)+' كيلو)'),0,[['شوف اللينك',()=>{try{prompt('لينك المشهد:',url)}catch(e){}}],['قفل',()=>{}]]);
  }catch(e){toast('مش عرفت أعمل اللينك: '+e.message,5000)}
}
async function fromHash(){
  const h=location.hash||'';
  const m=h.match(/[#&]s=([A-Za-z0-9\-_]+)/);
  if(!m)return false;
  try{
    const s=m[1].replace(/-/g,'+').replace(/_/g,'/');
    const bin=atob(s);const u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
    let txt;
    try{const ds=new DecompressionStream('gzip');txt=await new Response(new Blob([u]).stream().pipeThrough(ds)).text()}catch(e){txt=new TextDecoder().decode(u)}
    const d=JSON.parse(txt);
    loadRoom(d);last=JSON.stringify(d);
    toast('🔗 اتفتح مشهد من لينك',4000);
    return true;
  }catch(e){toast('اللينك مش سليم',5000);return false}
}

/* ---------- الحفظ التلقائي ---------- */
async function prune(a){
  const cur=a.filter(r=>r.s===SID),old=a.filter(r=>r.s!==SID);
  const plan=keepPlan(a.length?(a[0].size||0):0);
  const keepC=cur.slice(0,plan.c);
  /* the earlier session's records are the only copy of the work from before a freeze. While the prompt is
     unanswered they are all kept; answering it is what lets them go. */
  const keepO=answered?old.slice(0,plan.o):old.slice();
  let bytes=keepC.concat(keepO).reduce((n,r)=>n+(r.size||0),0);
  while(bytes>MAXB&&keepC.length>plan.min){const r=keepC.pop();bytes-=r.size||0}
  while(bytes>MAXB&&keepO.length>1){const r=keepO.pop();bytes-=r.size||0}
  const keep=new Set(keepC.concat(keepO).map(r=>r.id));
  for(const r of a)if(!keep.has(r.id))await del(r.id);
  return keepC.length+keepO.length;
}
async function save(){
  if(saving)return;
  const d=snap();if(!d)return;
  let js;try{js=JSON.stringify(d)}catch(e){return}
  if(js===last){paintLost();return}
  saving=true;
  const t0=performance.now();
  let done=await put({t:Date.now(),size:js.length,data:d,s:SID});
  if(!done){
    /* said out loud on the first failure, not the second: a silent failed save is the whole bug */
    fails++;
    if(note)note.textContent='⚠️ الحفظ فشل — مساحة المتصفح خلصت';
    if(fails===1)toast('⚠️ الحفظ التلقائي فشل — مساحة المتصفح خلصت. نزّل نسخة (⤓) واحفظها برّه التطبيق',0,[['نزّل نسخة',()=>{try{$('bs').click()}catch(e){}}],['قفل',()=>{}]]);
    done=await put({t:Date.now(),size:js.length,data:d,s:SID});
  }
  const ms=Math.round(performance.now()-t0);
  saving=false;
  if(done&&fails){fails=0}
  if(done){lastSaveAt=Date.now();refreshCount();stripLabels();
    const lo=document.getElementById('kksvlist');
    if(lo&&getComputedStyle(lo).display!=='none')renderList(lo)}
  if(ms>400&&gap<12000){gap=Math.min(12000,gap*2);restart()}
}
function paintLost(){
  try{const l=lostModels();if(!note)return;
    let w=$('kksvlost');
    if(!l.length){if(w)w.remove();return}
    if(!w){w=document.createElement('span');w.id='kksvlost';w.style.cssText='display:block;color:#ffb86b;font-size:11px;margin:0 4px';note.after(w)}
    w.textContent='⚠️ '+lostText(l)}catch(e){}
}
/* the prompt is answered: an earlier session's records may now be trimmed like any other */
function answerPrompt(){answered=true;all().then(a=>prune(a)).catch(()=>{})}
function restart(){if(iv)clearInterval(iv);iv=setInterval(save,gap)}
async function boot(){
  const okdb=await open();
  ui();wrapSceneData();
  try{window.addEventListener('kk-lang',()=>{stripLabels();paintPromptText()})}catch(e){}watchImports();wrapLoadRoom();wrapFileInput();
  if(!okdb){if(note)note.textContent='⚠️ الحفظ التلقائي مقفول في المتصفح ده';return}
  const fromLink=await fromHash();
  const a=fromLink?[]:await all();
  answered=!a.length;
  savedCount=a.length;stripLabels();
  if(a.length){
    const r=a[0];
    setTimeout(()=>restorePrompt(r),2200);
  }
  // The baseline is what is on screen now, never a stored copy: the screen shows the default scene until
  // the user takes a stored one. Seeded from the store (or left as '') the first tick read the screen as a
  // change and recorded the default scene - so two loads in a row put the empty room in the newest slot,
  // «رجّع» offered that, and every load ate one of the ten copies. Measured 2026-12-09: one load wrote a
  // record for the default cube, and a reload with no touch took the count to 3.
  seedLast();
  if(!last){setTimeout(seedLast,300);setTimeout(seedLast,900);setTimeout(seedLast,1800)}
  restart();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else setTimeout(boot,1200);
window.kkSaveApi={save,all,restore,grab:snap,share,pack,
 setGap:ms=>{gap=Math.max(1000,+ms||2500);restart();return gap},
 enable:on=>{if(on){restart();return true}if(iv){clearInterval(iv);iv=null}return false},
 state:()=>({gap,on:!!iv})};
})();
