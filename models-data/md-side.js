// 🧩 المرحلة 2: لوحة الخصائص الجانبية + طي التايم لاين + بحث في قوايم الإضافة والشخصيات. محلي
(function(){
if(window.sideApi)return;
const S=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>';
const I={chevD:S('<path d="m6.4 9.6 5.6 5.6 5.6-5.6"/>'),chevU:S('<path d="m6.4 14.4 5.6-5.6 5.6 5.6"/>'),
 x:S('<path d="M6.2 6.2 17.8 17.8M17.8 6.2 6.2 17.8"/>'),
 film:S('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 9.4h18M3 14.6h18M8 5v14M16 5v14"/>')};
const st=document.createElement('style');st.id='kk-side-css';
st.textContent=`
/* ---------- لوحة الخصائص الجانبية ---------- */
#ku-sel{flex-direction:column!important;align-items:stretch!important;gap:6px!important;width:140px;padding:7px!important;border-radius:14px!important;border:1px solid var(--line)!important;border-inline-start:2px solid var(--accent)!important;border-bottom:1px solid var(--line)!important;max-height:calc(100vh - 200px);overflow:auto}
html[dir=rtl] #ku-sel{left:6px!important;right:auto!important}
html[dir=ltr] #ku-sel{right:6px!important;left:auto!important}
#ku-sel .kk-sh{display:flex;align-items:center;gap:3px}
#ku-sel .kk-sh b{flex:1;min-width:0;font-size:11px;padding:0 2px;text-align:start}
#ku-sel .kk-sh button{width:24px;height:24px;min-width:0;padding:0;display:flex;align-items:center;justify-content:center;background:transparent!important;border:0;color:var(--tx2)}
#ku-sel .kk-sh button svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
#ku-sel .kk-sh button:hover{background:var(--raised)!important;color:var(--tx)}
#ku-sel .kk-sb{display:grid;grid-template-columns:1fr 1fr;gap:4px}
#ku-sel .kk-sb button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-width:0;min-height:46px;padding:5px 2px;font-size:10px;line-height:1.15;color:var(--tx)}
#ku-sel .kk-sb button{min-width:0;overflow:hidden}
#ku-sel .kk-sb button .kk-lb{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:normal;word-break:break-word;color:var(--tx2);font-size:9.5px;line-height:1.12}
#ku-sel .kk-sb button svg,#ku-sel .kk-sb button .ki svg{width:18px;height:18px}
body.kk-smin #ku-sel{width:46px;padding:5px!important}
body.kk-smin #ku-sel .kk-sb{grid-template-columns:1fr}
body.kk-smin #ku-sel .kk-sb button{min-height:34px}
#ku-sel{z-index:6}
body.kk-smin #ku-sel{width:46px}
body.kk-smin #ku-sel .kk-lb,body.kk-smin #ku-sel .kk-sh b{display:none}
@media(min-width:760px){
 #ku-sel{width:216px}
 #ku-sel .kk-sb{grid-template-columns:1fr}
 #ku-sel .kk-sb button{flex-direction:row;justify-content:flex-start;gap:8px;min-height:34px;font-size:11px;padding:5px 8px}
 #ku-sel .kk-sb button .kk-lb{display:block;font-size:11px;flex:1;min-width:0;text-align:start;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
}
/* ---------- التايم لاين ---------- */
#tlbar.kk-tl{bottom:var(--kb)!important;border-top:1px solid var(--line)!important;background:var(--glass)!important;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}
body.kk-tlmin #tlbar>div:not(:first-child){display:none!important}
body.kk-tlmin #tlbar{padding-bottom:4px!important}
#tlbar .kk-tlb{display:flex;align-items:center;justify-content:center;width:26px;height:26px;min-height:26px;padding:0;flex:none;background:var(--raised);border:1px solid var(--line);border-radius:7px;color:var(--tx)}
#tlbar .kk-tlb svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
#tlbar .kk-tlb.kk-x{color:var(--danger)}
#kk-tlg{position:fixed!important;inset-inline-end:6px!important;bottom:calc(78px + var(--sab))!important;z-index:11;display:flex;align-items:center;gap:6px;padding:7px 11px!important;background:var(--glass)!important;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);border:1px solid var(--line)!important;border-radius:10px!important;color:var(--tx)!important;font-size:12px;font-weight:600}
#kk-tlg svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
/* ---------- بحث ---------- */
.kk-q{width:100%;box-sizing:border-box;margin:0 0 6px;padding:8px 10px;font-size:12px;background:var(--card);color:var(--tx);border:1px solid var(--line);border-radius:9px;font-family:inherit}
.kk-q::placeholder{color:var(--tx2)}
`;
document.head.appendChild(st);
const LS='kk_s2';let cfg={min:false,tlmin:false};try{Object.assign(cfg,JSON.parse(localStorage.getItem(LS)||'{}'))}catch(e){}
const save=()=>{try{localStorage.setItem(LS,JSON.stringify(cfg))}catch(e){}};
const q=s=>document.querySelector(s);
// ================= 1) لوحة الخصائص =================
let lastSel=null,lastLang='';
const AR2={'⟲':'لف شمال','⟳':'لف يمين','＋':'كبّر','－':'صغّر','🎨':'لون','🗑':'حذف','↶':'تراجع','↷':'إعادة'};
function labFor(b){
 const arUI=!!(window.kuT&&kuT.cur()==='ar');
 let lab=(b.title||'').trim();
 if(arUI){for(const k in AR2){if((b.textContent||'').indexOf(k)>=0){lab=AR2[k];break}}}
 return (lab||'').trim();
}
function setLabels(){
 [...document.querySelectorAll('#ku-sel .kk-sb button')].forEach(b=>{
  let l=b.querySelector('.kk-lb');
  if(!l){l=document.createElement('span');l.className='kk-lb';b.appendChild(l)}
  const v=labFor(b);if(l.textContent!==v)l.textContent=v;if(v&&b.title!==v)b.title=v;
 });
}
function buildSide(){
 const k=document.getElementById('ku-sel');if(!k)return false;
 if(k.dataset.kk)return true;
 const btns=[...k.querySelectorAll(':scope>button')];if(!btns.length)return false;
 const name=k.querySelector(':scope>b');
 const hd=document.createElement('div');hd.className='kk-sh';
 const col=document.createElement('button');col.className='kk-col';col.dataset.noTr='1';col.title='طي / فتح';col.innerHTML=I.chevD;
 col.onclick=e=>{e.stopPropagation();cfg.min=!cfg.min;save();paintSide()};
 hd.appendChild(col);
 if(name)hd.appendChild(name);
 const cl=document.createElement('button');cl.className='kk-cl';cl.dataset.noTr='1';cl.title='إغلاق';cl.innerHTML=I.x;
 cl.onclick=e=>{e.stopPropagation();closeSide()};
 hd.appendChild(cl);
 const body=document.createElement('div');body.className='kk-sb';
 const AR={'⟲':'لف شمال','⟳':'لف يمين','＋':'كبّر','－':'صغّر','🎨':'لون','🗑':'حذف','↶':'تراجع','↷':'إعادة'};
 btns.forEach(b=>{body.appendChild(b)});
 setLabels();
 k.appendChild(hd);k.appendChild(body);k.dataset.kk='1';
 paintSide();return true;
}
function paintSide(){
 const k=document.getElementById('ku-sel');if(!k)return;
 document.body.classList.toggle('kk-smin',!!cfg.min);
 const c=k.querySelector('.kk-col');
 if(c&&c.dataset.v!==(cfg.min?'1':'0')){c.dataset.v=cfg.min?'1':'0';c.innerHTML=cfg.min?I.chevU:I.chevD}
}
function closeSide(){
 try{if(window.kuApi&&kuApi.st)kuApi.st.selbar=false}catch(e){}
 const k=document.getElementById('ku-sel');if(k)k.style.display='none';
}
function selId(){try{return (typeof sel!=='undefined'&&sel)?(sel.id||sel.uuid||'x'):null}catch(e){return null}}
// ================= 2) التايم لاين =================
function tlChip(){
 const btns=[...document.querySelectorAll('button')];
 const tg=btns.find(b=>!b.closest('#ku')&&b.id!=='kk-tlg'&&/تايم لاين|Timeline/.test(b.textContent||'')&&(b.textContent||'').length<24);
 if(!tg)return;
 if(tg.id!=='kk-tlg'){tg.id='kk-tlg';tg.innerHTML=I.film+'<span>التايم لاين</span>'}
 const bar=document.getElementById('tlbar');const open=!!bar&&getComputedStyle(bar).display!=='none';
 if(!open&&getComputedStyle(tg).display==='none')tg.style.display='flex';
}
function tlInject(){
 const bar=document.getElementById('tlbar');if(!bar)return;
 bar.classList.add('kk-tl');
 const top=bar.firstElementChild;if(!top||top.nodeType!==1)return;
 if(!top.querySelector('.kk-tlb')){
  const cb=document.createElement('button');cb.className='kk-tlb';cb.dataset.noTr='1';cb.title='طي / توسيع التايم لاين';
  cb.innerHTML=cfg.tlmin?I.chevU:I.chevD;
  cb.onclick=()=>{cfg.tlmin=!cfg.tlmin;save();applyTl();cb.innerHTML=cfg.tlmin?I.chevU:I.chevD};
  top.insertBefore(cb,top.firstChild);
 }
 applyTl();
}
function applyTl(){document.body.classList.toggle('kk-tlmin',!!cfg.tlmin)}
// ================= 3) البحث =================
const isBuild=g=>{
 const h=g.querySelector('h4');if(h&&/ابن|Build/i.test(h.textContent))return true;
 return [...g.querySelectorAll(':scope>button')].some(b=>{const l=b.querySelector('.kl');return l&&/^(إضافة|Add)$/.test(l.textContent.trim())});
};
let gq='';
function gridFlt(g){
 const s=(gq||'').trim().toLowerCase();
 [...g.querySelectorAll(':scope>button')].forEach(b=>{const l=b.querySelector('.kl');const t=(l?l.textContent:b.textContent).toLowerCase();b.style.display=(!s||t.includes(s))?'':'none'});
}
function gridSearch(){
 const g=document.getElementById('ku-grid');if(!g||!g.classList.contains('show'))return;
 if(!isBuild(g))return;
 let inp=g.querySelector(':scope>.kk-q');
 if(!inp){inp=document.createElement('input');inp.className='kk-q';inp.type='search';inp.dataset.noTr=1;inp.placeholder='ابحث في الإضافة';inp.value=gq;
  inp.oninput=()=>{gq=inp.value;gridFlt(g)};inp.onpointerdown=e=>e.stopPropagation();
  g.insertBefore(inp,g.firstChild)}
 gridFlt(g);
}
let cq='';
function thumbsPanel(){
 return [...document.body.children].find(e=>e.tagName==='DIV'&&e.style&&e.style.position==='fixed'&&/قايمة الشخصيات/.test((e.firstElementChild||{}).textContent||''));
}
function thumbsSearch(){
 const pd=thumbsPanel();if(!pd)return;
 const gr=[...pd.children].find(c=>c.style&&/overflow/.test(c.style.cssText));if(!gr)return;
 let inp=pd.querySelector(':scope>.kk-q');
 if(!inp){inp=document.createElement('input');inp.className='kk-q';inp.type='search';inp.dataset.noTr=1;inp.placeholder='ابحث عن شخصية';inp.value=cq;
  inp.oninput=()=>{cq=inp.value;thumbsFlt(pd)};pd.insertBefore(inp,gr)}
 thumbsFlt(pd);
}
function thumbsFlt(pd){
 const gr=[...pd.children].find(c=>c.style&&/overflow/.test(c.style.cssText));if(!gr)return;
 const s=(cq||'').trim().toLowerCase();
 [...gr.querySelectorAll('button')].forEach(b=>{const l=b.querySelector('span');const t=(l?l.textContent:b.textContent).toLowerCase();b.style.display=(!s||t.includes(s))?'':'none'});
}
// ================= تشغيل =================
function tick(){
 if(!buildSide()){}
 paintSide();
 tlChip();tlInject();
 gridSearch();
 thumbsSearch();
 const lg=window.kuT?kuT.cur():'';if(lg!==lastLang){lastLang=lg;setLabels()}
 const id=selId();
 if(id!==lastSel){lastSel=id;try{if(window.kuApi&&kuApi.st&&!kuApi.st.selbar)kuApi.st.selbar=true}catch(e){}}
}
buildSide();tlChip();tlInject();
setInterval(tick,350);
const mo=new MutationObserver(()=>{tick()});
function obs(){['ku-sel','ku-grid','tlbar'].forEach(id=>{const e=document.getElementById(id);if(e)mo.observe(e,{childList:true,subtree:true})})}
obs();
setTimeout(obs,1500);
addEventListener('kk-lang',()=>tick());
addEventListener('resize',()=>tick());
window.sideApi={buildSide,tlInject,gridSearch,thumbsSearch,cfg};
})();
;(function(){var s=document.createElement("script");s.src="models-data/md-glass.js";document.body.appendChild(s)})();
;(function(){var s=document.createElement("script");s.src="models-data/md-save.js?v="+(window.KKV||"1")+"-s2";document.body.appendChild(s)})();

/* i18n batch: labels that stayed Arabic in English mode (video panel, item panel, tiles, sweep) */
(function(){var d={"سطح فيديو": "Video surface", "التوهج": "Glow", "الفيديو": "Video", "خلّيه متوهج": "Make it glow", "التوهج شغال — اقفله": "Glow on — turn off", "لون التوهج": "Glow color", "خلّيه ينور اللي حواليه": "Light up around it", "بينور اللي حواليه — اقفله": "Lighting on — turn off", "شاشة مسطحة": "Flat screen", "شاشة منحنية": "Curved screen", "تشغيل": "Play", "إيقاف": "Pause", "فيديو من جهازك": "Video from device", "بانل الفيديو الكامل": "Full video panel", "تكرار شغال": "Loop on", "خلّيه يكرر": "Loop it", "الصوت": "Sound", "صوت شغال": "Sound on", "صوت مقفول": "Muted", "شغّل": "Play", "وقّف": "Pause", "الشدة": "Intensity", "اللون": "Color", "رعشة": "Flicker", "الفيديو صامت (شرط التشغيل التلقائي). مقاس الشاشة على مقاس الفيديو نفسه.": "Video is muted (browser autoplay rule). The screen matches the video's own aspect ratio.", "المتصفح مش قادر يشغّل الفيديو ده — جرّب MP4 (H.264).": "This browser can't play that video — try an MP4 (H.264).", "الفيديو الجديد مشتغلش — رجّعت الفيديو القديم. جرّب MP4 (H.264).": "The new video didn't play — restored the previous one. Try an MP4 (H.264).", "باقي الإعدادات (الخامات، الفيزيا، الحركة) في المراحل الجاية.": "More settings (materials, physics, motion) come in later stages.", "يعلّم المجسم المستورد إنه Car عشان الخبطة وتكسير الإزاز يشتغلوا عليه": "Marks the imported model as a Car so crashing and glass breaking work on it", "حرّك الكاميرا ودوس لقطة، وبعدين شغّل.": "Animate the camera, tap a shot, then Play.", "تخفيف الجودة Auto لو الأداء وقع: Off": "Auto quality drop if performance drops: Off", "60 إطار/ث (لو الجهاز يقدر)": "60 fps (if the device can)", "قايمة الشخصيات بالصور": "Character list with pictures", "مفيش Save Auto لسه": "No auto-save yet", "Mode Edit الميش On": "Mesh edit mode: On", "ابحث عن Character": "Search for a character", "Length السطح (m)": "Surface length (m)", "1080p Heavy جدا": "1080p — very heavy", "نزّل على Ground": "Drop onto the ground", "عداد FPS: مخفي": "FPS counter: hidden", "إعدادات اللمبة": "Lamp settings", "إعدادات العنصر": "Item settings", "قايمة الشخصيات": "Character list", "Tools القياس": "Measuring tools", "التايم لاين": "Timeline", "تسجيل فيديو": "Record video", "علّمها Car": "Mark as Car", "اسم العنصر": "Item name", "طي / Open": "Collapse / Open", "الكاميرا": "Camera", "ركّب عضم": "Attach bones", "نص/لوجو": "Text/logo", "إضافات": "Extras", "العنصر": "Item", "تحجيم": "Scale", "اقفل": "Close", "ميش": "Mesh", "عضم": "Bones", "رجل": "Man", "ست": "Woman", "امسح": "Delete", "ظاهر": "Visible", "مخفي": "Hidden", "لف": "Rotate", "الحجم": "Size", "الطول": "Length", "شغالة": "On", "مقفولة": "Off", "شخصية": "Character", "الكراكتر": "Character", "العضم": "Bones", "محرر الفيسات": "Face editor"};var t=0;var iv=setInterval(function(){if(window.kuT&&window.kuT.add){clearInterval(iv);try{kuT.add({en:d})}catch(e){}}else if(++t>40)clearInterval(iv)},200)})();

/* clean Arabic source strings -> English (batch 3) */
(function(){var d={"طول السطح (م)": "Surface length (m)", "أدوات القياس": "Measuring tools", "تسجيل فيديو": "Record video", "نزّل على الأرض": "Drop onto the ground", "مفيش حفظ تلقائي لسه": "No auto-save yet", "تخفيف الجودة تلقائي لو الأداء وقع: مقفول": "Auto quality drop if performance drops: off", "1080p تقيل جدا": "1080p — very heavy", "60 fps (لو الجهاز يقدر)": "60 fps (if the device can)", "وضع تعديل الميش: مفتوح": "Mesh edit mode: on", "علّمها عربية": "Mark as Car", "يعلّم المجسم المستورد إنه عربية عشان الخبطة وتكسير الإزاز يشتغلوا عليه": "Marks the imported model as a car so crashing and glass breaking work on it", "اعمل أنيميشن للكاميرا ودوس لقطة وبعدين شغّل": "Animate the camera, tap a shot, then play", "مفيش حفظ تلقائي": "No auto-save", "التايم لاين": "Timeline", "الكاميرا": "Camera", "العنصر": "Item"};var t=0;var iv=setInterval(function(){if(window.kuT&&window.kuT.add){clearInterval(iv);try{kuT.add({en:d})}catch(e){}}else if(++t>40)clearInterval(iv)},200)})();
