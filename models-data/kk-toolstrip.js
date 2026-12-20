/* kk-toolstrip: the four selection modes and every mesh tool as their own tiles in a bottom
   strip, and the picked tool's own settings in a small box on the left that never covers the model.
   The big edit panel (#ed-bar) is hidden; edit mode itself stays on the cube glyph in the top
   strip. Nothing here touches the top strips, the round-icon row or the tabs.

   The modes sit pinned at the right end of the strip, left to right dot / slash / diamond / cube,
   the same four glyphs in the same order as the reference app. The nine tool tiles scroll to
   their left. */
(function(){
 if(window.__kkTS)return; window.__kkTS=1;

 var CSS=[
  '#ed-bar{display:none!important}',
  /* the RGB axis gizmo in the top-right corner is gone: the drag on the selection itself is the
     control. The app's own arrow (#ed-hnd) stays: it is the only way to pull a face that points
     straight at the camera, where a bare drag has no screen direction to read. */
  '#rs-nav{display:none!important}',
  /* the app's floating tool menu opens at the finger on every tap and covers the model; the strip
     now carries those tools, and the tap that used to open it is the drag (see m17) */
  '#ed-selm{display:none!important}',
  /* m18: nothing is drawn on or near the model, so the pull arrow stays gone even if an older copy of
     it is already in the page */
  '#ed-hnd,#ed-hndl,#ed-hndb{display:none!important;pointer-events:none!important}',
  '#rs-sheet[data-s="0"]{bottom:calc(114px + env(safe-area-inset-bottom))!important}',
  /* m25: the strip is part of the modelling environment. In every other environment it is gone, and
     the sheet takes the space back so nothing is left hanging over an empty band. */
  'html.kk-nomodel #kk-strip{display:none!important}',
  'html.kk-nomodel #rs-sheet[data-s="0"]{bottom:calc(58px + env(safe-area-inset-bottom))!important}',
  'html.kk-nomodel #kk-box{display:none!important}',
  'html.kk-nomodel a[href="credits.html"]{bottom:62px!important}',
  '#kk-strip .kk-t,#kk-modes .kk-m{flex:0 0 auto;width:44px;height:36px;border-radius:10px;display:flex;align-items:center;',
  '  justify-content:center;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12);color:#d8dde4;padding:0;margin:0}',
  '#kk-strip .kk-t svg,#kk-modes .kk-m svg{width:20px;height:20px;display:block}',
  '#kk-strip .kk-t.on{background:#e9e9ec;border-color:#e9e9ec;color:#050506}',
  '#kk-modes .kk-m.on{background:#4CC9F0;border-color:#4CC9F0;color:#04121a}',
  '#kk-strip .kk-t:active,#kk-modes .kk-m:active{transform:scale(.96)}',
  '#kk-strip::-webkit-scrollbar,#kk-tools::-webkit-scrollbar{display:none}',
  '#kk-box .hd{display:flex;align-items:center;justify-content:space-between;font:700 10px system-ui,sans-serif;color:#e9edf2;margin-bottom:5px}',
  '#kk-box .hd i{font:600 9px system-ui,sans-serif;color:#8f9aa8;font-style:normal}',
  '#kk-box .rw{display:flex;align-items:center;justify-content:space-between;gap:5px;height:20px}',
  '#kk-box .rw span{font:600 10px system-ui,sans-serif;color:#c8ced7;white-space:nowrap}',
  '#kk-box input{width:44px;height:17px;padding:0 3px;border-radius:5px;background:rgba(255,255,255,.10);border:1px solid rgba(255,255,255,.20);',
  '  touch-action:none;-webkit-user-select:none;user-select:none;',
  '  color:#e9edf2;font:600 10px system-ui,sans-serif;text-align:center;direction:ltr}',
  '#kk-box input::placeholder{color:#7d8794}',
  '#kk-box button.tg{height:17px;padding:0 5px;border-radius:5px;background:rgba(255,255,255,.10);border:1px solid rgba(255,255,255,.20);',
  '  color:#8f9aa8;font:600 10px system-ui,sans-serif;min-height:0}',
  '#kk-box button.tg.on{background:rgba(76,201,240,.22);border-color:rgba(76,201,240,.65);color:#bfe8ff}',
  /* the selection bar (box / circle / linked / inverse): the four gestures as chips above the strip */
  '#kk-selbar{position:fixed!important;right:8px!important;bottom:calc(120px + env(safe-area-inset-bottom))!important;z-index:72!important;display:none;flex-direction:column;align-items:stretch;gap:4px;direction:rtl;padding:4px;border-radius:12px;background:rgba(10,11,13,.92);border:1px solid rgba(255,255,255,.14);box-shadow:0 4px 16px rgba(0,0,0,.45);box-sizing:border-box}',
  '#kk-selbar .kk-sr{display:flex;align-items:center;gap:5px;direction:rtl}',
  '#kk-selbar button.kk-s{width:38px;height:30px;border-radius:9px;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12);color:#d8dde4;padding:0;margin:0}',
  '#kk-selbar button.kk-s svg{width:19px;height:19px;display:block}',
  '#kk-selbar button.kk-s.on{background:#4CC9F0;border-color:#4CC9F0;color:#04121a}',
  '#kk-selbar #kk-selrow2{justify-content:flex-start}',
  '#kk-selbar button.kk-s:active{transform:scale(.96)}',
  '#kk-selcnt{font:600 11px system-ui,sans-serif;color:#c8ced7;padding:0 5px 0 3px;white-space:nowrap;direction:rtl}'
 ].join('\n');
 var st=document.createElement('style');st.id='kk-ts-css';st.textContent=CSS;document.head.appendChild(st);

 function svg(d){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>'}
 var IC={
  extrude:svg('<path d="M12 20V6M6 12l6-6 6 6"/>'),
  inset:svg('<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="8.5" y="8.5" width="7" height="7" rx="1"/>'),
  bevel:svg('<path d="M8 4h8l4 4v8l-4 4H8l-4-4V8z"/>'),
  loopcut:svg('<path d="M5 19 19 5"/><circle cx="5" cy="19" r="2" fill="currentColor"/><circle cx="19" cy="5" r="2" fill="currentColor"/>'),
  subdivide:svg('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 12h16M12 4v16"/>'),
  dissolve:svg('<path d="M4 12h16"/><path d="M7 8h10M7 16h10" opacity=".5"/>'),
  delface:svg('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9 9l6 6M15 9l-6 6"/>'),
  merge:svg('<circle cx="12" cy="12" r="3.2" fill="currentColor"/>'),
  crease:svg('<path d="M4 16 12 8l8 8"/>'),
  /* step 2: normals, flip, sharp, seam */
  normals:svg('<path d="M3 13h18" stroke-dasharray="3 2.4"/><path d="M8 13V6.4M8 6.4 5.9 8.6M8 6.4l2.1 2.2"/><path d="M16 13v6.6M16 19.6l-2.1-2.2M16 19.6l2.1-2.2"/>'),
  flip:svg('<path d="M4 9h10.5l-2.6-2.6"/><path d="M20 15H9.5l2.6 2.6"/>'),
  sharp:svg('<path d="M4 19 12 5l8 14"/><path d="M12 5v14" stroke-dasharray="2.4 2"/>'),
  seam:svg('<path d="M3 12h18" stroke-dasharray="3 3"/>')
 };
 // the four selection modes, in the reference app's order left to right
 var MODES=[
  {id:'v', label:'نقطة', g:svg('<circle cx="12" cy="12" r="4.4" fill="currentColor" stroke="none"/>')},
  {id:'e', label:'ضلع',  g:svg('<path d="M6.5 17.5 17.5 6.5" stroke-width="2"/>')},
  {id:'f', label:'وش',   g:svg('<path d="M12 4 20 12 12 20 4 12z"/>')},
  {id:'o', label:'مجسم', g:svg('<path d="M12 3 20 7.5v9L12 21 4 16.5v-9L12 3z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/>')}
 ];
 var MITER={sharp:'حاد',patch:'رقعة',arc:'قوس'};

 var BEVEL=[
  {label:'العرض', get:()=>window.BEVEL_D===undefined?'':String(+window.BEVEL_D), ph:'تلقائي',
   set:v=>{if(v===''||v===null)delete window.BEVEL_D;else if(isFinite(+v))window.BEVEL_D=+v}},
  {label:'القطع', get:()=>String((window.BEVEL_SEG|0)||1),
   set:v=>{window.BEVEL_SEG=Math.max(1,Math.min(8,Math.round(+v||1)))}},
  {label:'البروفايل', get:()=>String(window.BEVEL_PROF===undefined?0.5:+window.BEVEL_PROF),
   set:v=>{const x=+v;window.BEVEL_PROF=isFinite(x)?Math.max(0,Math.min(1,x)):0.5}},
  {label:'تداخل', toggle:true, get:()=>window.BEVEL_CLAMP===1, set:v=>{window.BEVEL_CLAMP=v?1:0}},
  {label:'كورنر', cycle:true, get:()=>window.BEVEL_MITER||'sharp', set:v=>{window.BEVEL_MITER=v}}
 ];
 var SUBD=[
  {label:'قطع التقسيم', get:()=>String((window.SUBD_CUTS|0)||1),
   set:v=>{window.SUBD_CUTS=Math.max(1,Math.min(6,Math.round(+v||1)))}}
 ];
 var PNUM={kind:'pnum'};
 /* m28: inset, extrude and loopcut are the three tools the edit module can slide, so their field
    stops borrowing the app's single number and gets its own: it reads the value from the one store
    a typed value writes (localStorage kk-ed-params), a drag sends raw pixels to edSlideFromPixels,
    and the field only ever reads the result back. Typing still goes through the app's own field, so
    there is still exactly one writer. */
 var SLIDES={inset:1,extrude:1,loopcut:1};
 function slideStore(){try{return JSON.parse(localStorage.getItem('kk-ed-params')||'{}')||{}}catch(e){return {}}}
 function slideRead(key){var v=slideStore()[key];return (v===undefined||v===null||v==='')?'':String(+v)}
 // the field shows what the app itself is using when the store has nothing yet (a loop cut run
 // straight from the tile never writes the store, so the field would otherwise stay empty)
 function slideShown(key){var v=slideRead(key);if(v===''){var pe=pnumEls();v=(pe.inp&&pe.inp.value)||''}return v}
 function slideRow(t){
  var key=t.settings.key;
  row(t.label,function(){
   var inp=document.createElement('input');inp.type='text';inp.inputMode='decimal';
   inp.value=slideShown(key);
   inp.dataset.slide=key;
   inp.addEventListener('change',function(){
    if(inp.value==='')return;
    var e=pnumEls();
    if(e.inp){e.inp.value=inp.value;e.inp.dispatchEvent(new Event('input',{bubbles:true}))}
    else{var pv=slideStore();pv[key]=+inp.value;try{localStorage.setItem('kk-ed-params',JSON.stringify(pv))}catch(_){}}
    setTimeout(function(){inp.value=slideRead(key)},60);
   });
   inp.addEventListener('keydown',function(ev){if(ev.key==='Enter'){ev.preventDefault();inp.blur()}});
   var pid=null,lx=0,moved=false;
   // edSlideFromPixels reads the delta as the total travel since the gesture started
   // (m0 + ref*(dx/px)), so this keeps the pointerdown x and sends ev.clientX - startX on every move.
   // Sending only the slice of each move made the value reset to armed-plus-one-move each time.
   var sx=0;
   inp.addEventListener('pointerdown',function(ev){pid=ev.pointerId;lx=ev.clientX;sx=ev.clientX;moved=false;
    // m32: a new gesture starts from the value the tool is showing now, not from the value it was
    // armed with, so the second drag continues where the first one ended
    try{if(window.edSlideBegin)window.edSlideBegin(t.settings.tool)}catch(_){}
   });
   inp.addEventListener('pointermove',function(ev){
    if(pid==null||ev.pointerId!==pid)return;
    var dx=ev.clientX-sx;if(!dx)return;
    if(!moved){moved=true;try{inp.blur()}catch(_){};try{inp.setPointerCapture(pid)}catch(_){}}
    ev.preventDefault();
    try{if(window.edSlideFromPixels)window.edSlideFromPixels(t.settings.tool,dx,0)}catch(_){}
    inp.value=slideRead(key);
   });
   ['pointerup','pointercancel'].forEach(function(e2){inp.addEventListener(e2,function(){pid=null;moved=false})});
   return inp;
  });
  setInterval(function(){
   if(box.style.display==='none')return;
   var inp=box.querySelector('input[data-slide="'+key+'"]');
   if(inp&&document.activeElement!==inp)inp.value=slideShown(key);
  },300);
 }

 var TOOLS=[
  {id:'extrude',  label:'سحب',     icon:IC.extrude,  panel:'ed-ex', settings:PNUM},
  {id:'inset',    label:'إنسِت',   icon:IC.inset,    panel:'',      settings:PNUM},
  {id:'bevel',    label:'شطف',     icon:IC.bevel,    panel:'ed-bv', settings:BEVEL},
  {id:'loopcut',  label:'حلقة',    icon:IC.loopcut,  panel:'',      settings:PNUM},
  {id:'subdivide',label:'تقسيم',   icon:IC.subdivide,panel:'ed-sd', settings:SUBD},
  {id:'dissolve', label:'دوبان',   icon:IC.dissolve, panel:'',      settings:null},
  {id:'delface',  label:'حذف وش',  icon:IC.delface,  panel:'',      settings:null},
  {id:'merge',    label:'دمج',     icon:IC.merge,    panel:'ed-mg', settings:PNUM},
  {id:'crease',   label:'طيّة',    icon:IC.crease,   panel:'',      settings:PNUM},
  /* m25: the face drag follows the face normal by default (Karim: «يبقى في اتجاه الوش عشان المجسم
     ميتشوهش وفي نفس الوقت يبقى حر»). This tile is the "free" half of that: while it is lit the drag
     is free in the screen plane again, exactly as it was before. */
  {id:'free',     label:'حر',      icon:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/></svg>', panel:'', settings:null},
  /* the seven tools the app keeps in #ed-bar, which this strip hides: the same buttons the app
     already had, each one its own tile in the same line language. Nothing is re-implemented here,
     the tile presses the app's own button (see runTool: t.panel is the id it clicks). */
  {id:'symmetrize',label:'تناظر', icon:svg('<path d="M12 3.4v17.2"/><path d="M9.4 7.4 4.6 12l4.8 4.6z" fill="currentColor" stroke="none"/><path d="M14.6 7.4 19.4 12l-4.8 4.6z"/>'), panel:'ed-sy', settings:null},
  {id:'bridge',    label:'جسر',   icon:svg('<path d="M4 8.6c0 7 16 7 16 0"/><path d="M4 15.2v3.4M20 15.2v3.4"/>'), panel:'ed-bg', settings:null},
  {id:'fillhole',  label:'سدّ الثقب',   icon:svg('<ellipse cx="12" cy="6.8" rx="7" ry="2.9"/><path d="M5 6.8v10.4c0 1.6 3.1 2.9 7 2.9s7-1.3 7-2.9V6.8"/>'), panel:'ed-fl', settings:null},
  {id:'knife',     label:'قص',    icon:svg('<path d="M4.4 19.6 15 9"/><path d="M15 9l3.7-3.7 2 2L17 11z"/><path d="M4.4 19.6 6 15.7l2.9 2.9z"/>'), panel:'ed-kn', settings:null},
  {id:'spin',      label:'لف',    icon:svg('<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v4.3h-4.3"/>'), panel:'ed-sp', settings:null},
  {id:'snap',      label:'محاذاة',icon:svg('<path d="M6 3.6v7.2a6 6 0 0 0 12 0V3.6"/><path d="M6 8h4M14 8h4"/>'), panel:'ed-sn', settings:null},
  {id:'cursor',    label:'مؤشر',  icon:svg('<path d="M12 3v5.6M12 15.4V21M3 12h5.6M15.4 12H21"/><circle cx="12" cy="12" r="2.2"/>'), panel:'ed-cur', settings:null}
 ];
 // the three tools with a slide path in md-edit get their own field (see slideRow below)
 TOOLS.forEach(function(t){if(SLIDES[t.id])t.settings={kind:'slide',tool:t.id,key:t.id}});

 var strip=document.createElement('div');strip.id='kk-strip';
 var modesEl=document.createElement('div');modesEl.id='kk-modes';
 var toolsEl=document.createElement('div');toolsEl.id='kk-tools';
 var box=document.createElement('div');box.id='kk-box';

 /* ---- selection bar: box, circle, linked, inverse ----
    These four used to be chips inside #ed-bar, which v2 hides, so nobody could press them. They live
    here now, in the strip's own language: two chips arm a drag on the model, two act at once on what
    is already selected, and the count beside them says what the selection is in the mode row's Arabic. */
 var selBar=document.createElement('div');selBar.id='kk-selbar';
 var selCnt=document.createElement('span');selCnt.id='kk-selcnt';
 var SELI={
  box:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8V5.6c0-.9.7-1.6 1.6-1.6H8M16 4h2.4c.9 0 1.6.7 1.6 1.6V8M20 16v2.4c0 .9-.7 1.6-1.6 1.6H16M8 20H5.6C4.7 20 4 19.3 4 18.4V16" stroke-dasharray="2.6 2.2"/><rect x="8.6" y="8.6" width="6.8" height="6.8" rx="1.4" fill="currentColor" stroke="none"/></svg>',
  circle:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="8.2" stroke-dasharray="2.6 2.2"/><circle cx="12" cy="12" r="2.6" fill="currentColor" stroke="none"/></svg>',
  link:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9.4 14.6 14.6 9.4"/><path d="M11 7.6 12.9 5.7a3.7 3.7 0 0 1 5.2 5.2l-1.9 1.9"/><path d="M13 16.4 11.1 18.3a3.7 3.7 0 0 1-5.2-5.2l1.9-1.9"/></svg>',
  inv:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3.4" y="3.4" width="10.4" height="10.4" rx="1.8" fill="currentColor" stroke="none"/><rect x="10.2" y="10.2" width="10.4" height="10.4" rx="1.8"/></svg>',
  normals:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13h18" stroke-dasharray="3 2.4"/><path d="M8 13V6.4M8 6.4 5.9 8.6M8 6.4l2.1 2.2"/><path d="M16 13v6.6M16 19.6l-2.1-2.2M16 19.6l2.1 2.2"/></svg>',
  flip:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h10.5l-2.6-2.6"/><path d="M20 15H9.5l2.6 2.6"/></svg>',
  sharp:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19 12 5l8 14"/><path d="M12 5v14" stroke-dasharray="2.4 2"/></svg>',
  seam:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M3 12h18" stroke-dasharray="3 3"/></svg>',
  grid:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><rect x="3.6" y="3.6" width="16.8" height="16.8" rx="2"/><path d="M12 3.6v16.8M3.6 12h16.8"/></svg>'
 };
 var selRow=document.createElement('div');selRow.className='kk-sr';selRow.id='kk-selrow1';
 var markRow=document.createElement('div');markRow.className='kk-sr';markRow.id='kk-selrow2';
 [['box','مستطيل'],['circle','دائرة'],['link','متصل'],['inv','اعكس']].forEach(function(pair){
  var b=document.createElement('button');b.className='kk-s';b.dataset.sel=pair[0];b.title=pair[1];
  b.setAttribute('aria-label',pair[1]);b.innerHTML=SELI[pair[0]];
  onTap(b,function(){selTap(pair[0])});
  selRow.appendChild(b);
 });
 selRow.appendChild(selCnt);
 /* the second row is what the surface reads as: the normals display and the three marks. They act on
    the selection, and normals stays lit while the lines are drawn. */
 [['normals','الاتجاهات'],['flip','اقلب'],['sharp','حاد'],['seam','خياط'],['grid','شبكة']].forEach(function(pair){
  var b=document.createElement('button');b.className='kk-s';b.dataset.mark=pair[0];b.title=pair[1];
  b.setAttribute('aria-label',pair[1]);b.innerHTML=SELI[pair[0]];
  onTap(b,function(){selMarkTap(pair[0])});
  markRow.appendChild(b);
 });
 /* the third row is the boolean: طرح and ضم arm the editor, and the next tap on the room picks the tool
    body. Two rings, one whole and one with a bite, in the strip's own line language. */
 var boolRow=document.createElement('div');boolRow.className='kk-sr';boolRow.id='kk-selrow3';
 SELI.sub='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="10" cy="12" r="6.2"/><path d="M15.4 8.2a6.2 6.2 0 1 1 0 7.6" stroke-dasharray="2.6 2.2"/></svg>';
 SELI.add='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="9" cy="12" r="6.2"/><circle cx="15" cy="12" r="6.2" stroke-dasharray="2.6 2.2"/></svg>';
 [['sub','طرح'],['add','ضم']].forEach(function(pair){
  var b=document.createElement('button');b.className='kk-s';b.dataset.bool=pair[0];b.title=pair[1];
  b.setAttribute('aria-label',pair[1]);b.innerHTML=SELI[pair[0]];
  onTap(b,function(){
   var a=selApi();if(!a||!a.boolArm)return;
   try{if(!a.isOn()){if(!a.enter()){paintSelBar();return}}}catch(e){}
   a.boolArm(pair[0]);paintSelBar();
  });
  boolRow.appendChild(b);
 });
 selBar.appendChild(selRow);selBar.appendChild(markRow);selBar.appendChild(boolRow);
 function selApi(){try{return window.edApi||null}catch(e){return null}}
 function selTap(k){
  var a=selApi();if(!a)return;
  try{if(!a.isOn()){if(!a.enter()){paintSelBar();return}}}catch(e){}
  try{
   if(k==='box'||k==='circle')a.selArm(k);
   else if(k==='link')a.selLinked();
   else a.selInverse();
  }catch(e){try{console.warn('[kk-toolstrip] sel',k,e)}catch(_){}}
  paintSelBar();
 }
 function selMarkTap(k){
  var a=selApi();if(!a)return;
  try{if(!a.isOn()){if(!a.enter()){paintSelBar();return}}}catch(e){}
  try{
   if(k==='normals')a.normals();
   else if(k==='flip')a.flip();
   else if(k==='sharp')a.sharp();
   else if(k==='grid')a.grid();
   else a.seam();
  }catch(e){try{console.warn('[kk-toolstrip] mark',k,e)}catch(_){}}
  paintSelBar();
 }
 function selCountText(){
  var a=selApi();if(!a)return 'اختار';
  var c={v:0,e:0,f:0};try{c=a.selCounts()}catch(e){}
  if(c.f)return c.f+' وش';
  if(c.e)return c.e+' ضلع';
  if(c.v)return c.v+' نقطة';
  return 'اختار';
 }
 function paintSelBar(){
  var on=false;try{on=!!(window.edApi&&window.edApi.isOn())}catch(e){}
  if(!on)selOpen=false;
  try{if(typeof paintSelBtn==='function')paintSelBtn()}catch(e){}
  if(!on||envNow()!=='model'||!selOpen){if(selBar.style.display!=='none')selBar.style.display='none';return}
  if(selBar.style.display!=='flex')selBar.style.display='flex';
  var armed='';try{armed=(window.edApi.selArmed&&window.edApi.selArmed())||''}catch(e){}
  [].forEach.call(selBar.querySelectorAll('button.kk-s'),function(b){
   var want=b.dataset.sel===armed;
   if(b.classList.contains('on')!==want)b.classList.toggle('on',want);
  });
  var t=selCountText();
  if(selCnt.textContent!==t)selCnt.textContent=t;
  var non=false;try{non=!!(window.edApi.normalsOn&&window.edApi.normalsOn())}catch(e){}
  var barm='';try{barm=(window.edApi.boolArmed&&window.edApi.boolArmed())||''}catch(e){}
  [].forEach.call(selBar.querySelectorAll('button.kk-s[data-bool]'),function(b){
   var want=b.dataset.bool===barm;
   if(b.classList.contains('on')!==want)b.classList.toggle('on',want);
  });
  [].forEach.call(selBar.querySelectorAll('button.kk-s[data-mark]'),function(b){
   var want=b.dataset.mark==='normals'?non:false;
   if(b.classList.contains('on')!==want)b.classList.toggle('on',want);
  });
 }
 var cur=null;

 // A click is only trusted when it lands inside the button's own box. On this page a touch that
 // starts on blank strip space can still arrive as a click on the nearest tile (measured: a tap in
 // the 15 px gap between the tools and the modes came through as a click on the first mode button
 // and switched the app to dot mode), so the coordinates decide, not the target.
 function onTap(b,fn){
  b.addEventListener('click',ev=>{
   var r=b.getBoundingClientRect();
   if(ev.clientX<r.left-1||ev.clientX>r.right+1||ev.clientY<r.top-1||ev.clientY>r.bottom+1)return;
   ev.preventDefault();fn(ev);
  });
 }
 MODES.forEach(m=>{
  var b=document.createElement('button');b.className='kk-m';b.dataset.mode=m.id;b.title=m.label;
  b.innerHTML=m.g;
  onTap(b,()=>pickMode(m.id));
  modesEl.appendChild(b);
 });
 /* أدوات التحديد (مستطيل/دائرة/متصل/اعكس + الاتجاهات والخياط + طرح/ضم) كانت عمود عايم بيغطي
    الموديل أول ما تدخل النمذجة. بقت زرار صغير في صف الأوضاع: دوسة تفتح الشريط ودوسة تقفله،
    والزرار نفسه بيولّع وهو مفتوح. الشريط مقفول في الأول زي ما كريم طلب. */
 var selOpen=false;
 var selBtn=document.createElement('button');
 selBtn.id='kk-selbtn';selBtn.className='kk-m';selBtn.dataset.selbtn='1';
 selBtn.title='أدوات التحديد';selBtn.setAttribute('aria-label','أدوات التحديد');
 selBtn.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'
  +'<path d="M4 8.4V5.6C4 4.7 4.7 4 5.6 4H8M16 4h2.4c.9 0 1.6.7 1.6 1.6V8M20 15.6v2.4c0 .9-.7 1.6-1.6 1.6H16M8 20H5.6C4.7 20 4 19.3 4 18.4V16" stroke-dasharray="2.6 2.2"/>'
  +'<path d="M9.6 9.4 16.2 12l-2.7 1.1-1.1 2.7z" fill="currentColor" stroke="none"/></svg>';
 onTap(selBtn,()=>{selOpen=!selOpen;paintSelBar();paintSelBtn()});
 modesEl.appendChild(selBtn);
 function editOn(){try{return !!(window.edApi&&edApi.isOn())}catch(e){return false}}
 function paintSelBtn(){selBtn.classList.toggle('on',!!(selOpen&&editOn()))}
 TOOLS.forEach(t=>{
  var b=document.createElement('button');b.className='kk-t';b.dataset.tool=t.id;b.title=t.label;
  b.innerHTML=t.icon;
  // The app's own tap dispatcher runs on window pointerup and clears the mesh selection when the
  // tap hits nothing on the canvas, which would drop the edge or face the tool needs. The app
  // already has a stamp for exactly this ("a gesture the dispatcher must ignore", used by its own
  // selection menu), so pressing anywhere on the strip stamps it and the tap never reaches the mesh.
  onTap(b,()=>pick(t.id));
  toolsEl.appendChild(b);
 });
 /* m25: while a face drag is running the strip says which drag it is, «محور الوش» or «حر», so the
    finger never has to guess whether the sideways part of its own movement will do anything. */
 var grabEl=document.createElement('div');grabEl.id='kk-grab';
 grabEl.style.cssText='position:absolute;left:8px;top:-26px;padding:3px 9px;border-radius:999px;'+
  'background:#22252dee!important;color:#c9a0f0!important;font:600 12px system-ui,sans-serif;'+
  'display:none;pointer-events:none;z-index:5';
 window.__kkGrabBadge=function(t){try{
  if(!t){grabEl.style.display='none';return}
  grabEl.textContent=t;grabEl.style.display='block'}catch(e){}};
 var sep=document.createElement('div');sep.id='kk-sep';
 strip.appendChild(modesEl);strip.appendChild(sep);strip.appendChild(toolsEl);strip.appendChild(grabEl);
 // the app's own tap dispatcher listens on window pointerup and clears the mesh selection when a
 // tap hits nothing on the canvas. A tap on the strip or the box must not reach it, or picking a
 // tool would clear the very edge or face the tool needs.
 ['pointerdown','pointermove','pointerup','pointercancel','click','touchstart','touchend'].forEach(ev=>{
  strip.addEventListener(ev,e=>{e.stopPropagation()},false);
  box.addEventListener(ev,e=>{e.stopPropagation()},false);
  selBar.addEventListener(ev,e=>{e.stopPropagation()},false);
 });
 function quiet(){try{window.__menuTapAt=performance.now()}catch(e){}}
 strip.addEventListener('pointerdown',quiet,true);
 box.addEventListener('pointerdown',quiet,true);

 function paintModes(){
  var on=false,mode=null;
  try{on=!!edApi.isOn();mode=on?edApi.mode():null}catch(e){}
  [...modesEl.children].forEach(b=>{
   var id=b.dataset.mode;
   b.classList.toggle('on',id==='o'?!on:(on&&mode===id));
  });
 }
 function paint(){[...toolsEl.children].forEach(b=>{
  if(b.dataset.tool==='free'){b.classList.toggle('on',!!window.__kkGrabFree);return}
  b.classList.toggle('on',b.dataset.tool===cur)})}
 function closeBox(){box.style.display='none'}
 function pnumEls(){return {lab:document.getElementById('ed-num-l'),inp:document.getElementById('ed-num-i')}}

 function row(label,make){
  var rw=document.createElement('div');rw.className='rw';
  var lb=document.createElement('span');lb.textContent=label;rw.appendChild(lb);
  rw.appendChild(make());box.appendChild(rw);
 }
 function numInput(get,set,ph){
  var inp=document.createElement('input');inp.type='text';inp.inputMode='decimal';
  if(ph)inp.placeholder=ph;
  inp.value=get();
  inp.addEventListener('input',()=>{set(inp.value)});
  inp.addEventListener('click',ev=>ev.stopPropagation());
  return inp;
 }
 function toggleBtn(s){
  var bt=document.createElement('button');bt.className='tg';bt.type='button';
  var paintT=()=>{
   if(s.cycle){const v=s.get();bt.textContent=MITER[v]||MITER.sharp;bt.classList.toggle('on',v!=='sharp')}
   else{const v=s.get();bt.textContent=v?'شغال':'مقفول';bt.classList.toggle('on',!!v)}
  };
  bt.addEventListener('click',ev=>{
   ev.preventDefault();ev.stopPropagation();
   if(s.cycle){const v=s.get();s.set(v==='sharp'?'patch':(v==='patch'?'arc':'sharp'))}
   else s.set(!s.get());
   paintT();
  });
  paintT();return bt;
 }
 function openBox(t){
  box.innerHTML='';
  var rows=0;
  if(t.settings&&t.settings.kind==='slide'){slideRow(t);rows=1}
  else if(t.settings&&t.settings.kind==='pnum'){
   var e=pnumEls();
   var lab=(e.lab&&e.lab.textContent||'').trim()||t.label;
   var val=e.inp?String(e.inp.value):'';
   if(e.inp){
    row(lab,()=>{
     var inp=document.createElement('input');inp.type='text';inp.inputMode='decimal';inp.value=val;
     inp.addEventListener('input',()=>{
      var src=pnumEls().inp;if(!src)return;
      src.value=inp.value;
      src.dispatchEvent(new Event('input',{bubbles:true}));
     });
     inp.addEventListener('click',ev=>ev.stopPropagation());
     return inp;
    });
    rows=1;
   }
  }else if(Array.isArray(t.settings)){
   t.settings.forEach(s=>{
    if(s.toggle||s.cycle)row(s.label,()=>toggleBtn(s));
    else row(s.label,()=>numInput(s.get,s.set,s.ph));
    rows++;
   });
  }
  if(!rows){closeBox();return false}
  var hd=document.createElement('div');hd.className='hd';
  var nm=document.createElement('span');nm.textContent=t.label;
  var ct=document.createElement('i');ct.textContent=rows+(rows===1?' إعداد':' إعدادات');
  hd.appendChild(nm);hd.appendChild(ct);box.insertBefore(hd,box.firstChild);
  box.style.display='block';
  return true;
 }
 // the panel's own button for a tool: clicking it runs the tool the app's way and, just as
 // important, points the app's single numeric field at that tool's own parameter
 function runTool(t){
  if(t.id==='free'){window.__kkGrabFree=!window.__kkGrabFree;paint();return true}
  // the extrude button runs on pointerdown, so a plain click on it does nothing: call the tool itself
  if(t.id==='extrude'){try{return !!(window.edApi&&edApi.extrude&&edApi.extrude())}catch(e){}}
  var b=t.panel?document.getElementById(t.panel):null;
  if(b){try{b.click();return true}catch(e){}}
  var f=({extrude:()=>edApi.hndArm&&edApi.hndArm('extrude'),inset:()=>edApi.inset&&edApi.inset(),
          bevel:()=>edApi.hndArm&&edApi.hndArm('bevel'),loopcut:()=>edApi.loopcut&&edApi.loopcut(),
          subdivide:()=>edApi.subdivide&&edApi.subdivide(),dissolve:()=>edApi.dissolve&&edApi.dissolve(),
          delface:()=>edApi.del&&edApi.del('f'),merge:()=>edApi.merge&&edApi.merge(),
          crease:()=>edApi.crease&&edApi.crease()})[t.id];
  try{if(f)return f()}catch(e){}
  return false;
 }
 function pickMode(id){
  try{if(window.gizApi&&window.gizApi.hide)window.gizApi.hide()}catch(e){}
  try{
   if(id==='o'){if(edApi.isOn())edApi.exit();cur=null;paint();closeBox();paintModes();return}
   if(!edApi.isOn()){
    var ok=edApi.enter();
    if(!ok){paintModes();return}
   }
   try{if(edApi.auto)edApi.auto(false)}catch(e){}
   edApi.setMode(id);
  }catch(e){try{console.warn('[kk-toolstrip] mode',id,e)}catch(_){}}
  paintModes();
 }
 function pick(id){
  var t=TOOLS.find(x=>x.id===id);if(!t)return;
  try{if(window.gizApi&&window.gizApi.hide)window.gizApi.hide()}catch(e){}
  try{
   if(!edApi.isOn()){
    var ok=edApi.enter();
    if(!ok){cur=null;paint();closeBox();return}
   }
  }catch(e){cur=null;paint();closeBox();return}
  cur=id;paint();
  try{runTool(t)}catch(e){try{console.warn('[kk-toolstrip]',t.label,e)}catch(_){}}
  try{const b=document.getElementById('ed-bar');if(b)b.style.display='none'}catch(e){}
  try{window.edInset=0;if(typeof window.size==='function')window.size()}catch(e){}
  openBox(t);
  paintModes();
 }

 // ---- object selection look (m20): the body itself is marked, nothing floating on it ----
 // Three quiet versions, all in the same violet the selected face uses (#C9A0F0):
 //   edges : the object's own edges lit, thin and crisp, nothing else
 //   tint  : the same edges plus a light violet wash over the body
 //   glow  : the same edges plus a soft outer halo (an inverted, slightly grown copy behind it)
 // window.__kkSelLook picks one; kkToolstrip.selLook('edges'|'tint'|'glow') switches and repaints.
 var SEL_COL=0xC9A0F0;
 // m21: the tint look reads stronger and a step pinker (Karim: "شكلها ضعيف شويه" then "ولما تعليه متعليهوش اوي")
 var SEL_TINT=0xF09AC0;
 var selDrawn=[],selSeen=null,selLookSeen=null,selEdSeen=null;
 // m24: tint is Karim's pick, so it is what the app shows by default now; edges and glow stay reachable
 function selLook(){return (window.__kkSelLook==='edges'||window.__kkSelLook==='glow')?window.__kkSelLook:'tint'}
 function selClear(){selDrawn.forEach(function(o){try{if(o.parent)o.parent.remove(o)}catch(e){}});selDrawn=[]}
 // the app keeps a drop shadow mesh inside the object (userData.shadow); it must never be outlined,
 // or a violet rectangle shows up on the floor next to the model
 function selMeshes(o){
  var out=[];try{o.traverse(function(m){
   if(!m.isMesh||!m.visible||m.userData.s||m.userData.shadow)return;
   if(m.geometry&&m.geometry.attributes&&m.geometry.attributes.position&&m.geometry.attributes.position.count)out.push(m)})}catch(e){}
  return out;
 }
 // the shell's own selection is the source of truth (it also clears when the app deselects by itself)
 function curSelObj(){try{var s=window.sel;if(s&&s.parent)return s}catch(e){}return window.__kkSelObj||null}
 // m22: the outline is a screen-space ribbon, not a GL line. A GL line is one device pixel, which at
 // 3x DPR is a third of a CSS pixel and breaks up wherever it z-fights the face it sits on (Karim:
 // "الضلع التحديد شكلو مش مظبوط ومتقطع"). Each edge segment becomes a quad widened perpendicular to
 // itself in screen space, so it stays unbroken at any zoom and can be a hair thicker than a GL line
 // could ever be. A small clip-space push toward the camera keeps it in front of the surface it
 // shares an edge with, while the body still hides the edges behind it.
 var SELRES={value:new THREE.Vector2(1,1)};
 var SELBIAS={value:0.00006}; // how far toward the camera the ribbon is pushed to beat the face it sits on
 var SEL_LW=1.0; // half the ribbon width, in drawing pixels (a GL line is 0.5)
 function selRes(){
  try{
   var R=window.__kubeRender&&window.__kubeRender.renderer;
   if(R&&R.getDrawingBufferSize){var v=R.getDrawingBufferSize(new THREE.Vector2());if(v.x>0)SELRES.value.copy(v)}
  }catch(e){}
 }
 function selLineGeo(geo){
  var pos=geo.attributes.position.array,n=Math.floor(pos.length/6);
  var P=new Float32Array(n*12),O=new Float32Array(n*12),S=new Float32Array(n*4),idx=[];
  for(var i=0;i<n;i++){
   var ax=pos[i*6],ay=pos[i*6+1],az=pos[i*6+2];
   var bx=pos[i*6+3],by=pos[i*6+4],bz=pos[i*6+5];
   var v=i*4;
   var pp=[[ax,ay,az,-1],[ax,ay,az,1],[bx,by,bz,-1],[bx,by,bz,1]];
   var oo=[[bx,by,bz],[bx,by,bz],[ax,ay,az],[ax,ay,az]];
   for(var k=0;k<4;k++){
    P[(v+k)*3]=pp[k][0];P[(v+k)*3+1]=pp[k][1];P[(v+k)*3+2]=pp[k][2];
    O[(v+k)*3]=oo[k][0];O[(v+k)*3+1]=oo[k][1];O[(v+k)*3+2]=oo[k][2];
    S[v+k]=pp[k][3];
   }
   idx.push(v,v+1,v+2,v+1,v+3,v+2);
  }
  var g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(P,3));
  g.setAttribute('aOther',new THREE.BufferAttribute(O,3));
  g.setAttribute('aSide',new THREE.BufferAttribute(S,1));
  g.setIndex(idx);
  return g;
 }
 // a plain MeshBasicMaterial so the ribbon goes through exactly the same colour pipeline as the old
 // line did; the only thing swapped is the projection, which widens each segment in screen space
 function selLineMat(col){
  var mat=new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.95,depthWrite:false,
   side:THREE.DoubleSide,toneMapped:false,
   /* double-sided + transparent sends three down its two-pass path, which flips side and bumps
      material.version twice on every single frame; one pass is what a flat ribbon needs */
   forceSinglePass:true});
  mat.onBeforeCompile=function(sh){
   sh.uniforms.uRes=SELRES;sh.uniforms.uW={value:SEL_LW};sh.uniforms.uB=SELBIAS;
   sh.vertexShader='attribute vec3 aOther;\nattribute float aSide;\nuniform vec2 uRes;\nuniform float uW;\nuniform float uB;\n'+
    sh.vertexShader.replace('#include <project_vertex>',[
     'vec4 mvPosition=modelViewMatrix*vec4(transformed,1.0);',
     'vec4 op0=projectionMatrix*mvPosition;',
     'vec4 op1=projectionMatrix*modelViewMatrix*vec4(aOther,1.0);',
     'vec2 s0=op0.xy/max(op0.w,0.0001),s1=op1.xy/max(op1.w,0.0001);',
     'vec2 d=(s1-s0)*uRes;',
     'float L=length(d);',
     'vec2 dir=L>0.00001?d/L:vec2(1.0,0.0);',
     'op0.xy+=vec2(-dir.y,dir.x)*aSide*uW*2.0*op0.w/uRes;',
     'op0.z-=uB*op0.w;',
     'gl_Position=op0;'].join('\n'));
  };
  return mat;
 }
 function selPaintBody(){
  if(!window.THREE){return}
  selRes();
  selClear();
  var o=curSelObj();
  if(!o||window.__edOn||window.__vmExport){selSeen=o;selLookSeen=selLook();selEdSeen=!!window.__edOn;return}
  var look=selLook();
  var col=look==='tint'?SEL_TINT:SEL_COL;
  selMeshes(o).forEach(function(m){
   try{
    if(look==='tint'){
     var t=new THREE.Mesh(m.geometry,new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.22,depthWrite:false,toneMapped:false}));
     t.renderOrder=4;t.userData.s=1;m.add(t);selDrawn.push(t);
    }else if(look==='glow'){
     var g=new THREE.Mesh(m.geometry,new THREE.MeshBasicMaterial({color:SEL_COL,transparent:true,opacity:.34,side:THREE.BackSide,depthWrite:false,toneMapped:false}));
     g.scale.setScalar(1.015);g.renderOrder=3;g.userData.s=1;m.add(g);selDrawn.push(g);
    }
    var eg=new THREE.EdgesGeometry(m.geometry,25);
    var ln=new THREE.Mesh(selLineGeo(eg),selLineMat(col));
    ln.renderOrder=6;ln.userData.s=1;ln.frustumCulled=false;m.add(ln);selDrawn.push(ln);
   }catch(e){}
  });
  selSeen=o;selLookSeen=look;selEdSeen=!!window.__edOn;
  try{if(window.__kubeRender&&window.__kubeRender.requestDraw)window.__kubeRender.requestDraw()}catch(e){}
 }
 function selTick(){
  var o=curSelObj(),look=selLook(),ed=!!window.__edOn;
  selRes();
  if(o===selSeen&&look===selLookSeen&&ed===selEdSeen)return;
  selPaintBody();
 }

 // which environment is on: the lit chip in the app's own mode row (إنشاء / نمذجة / خامات / ...)
 function envNow(){try{const b=document.querySelector('#rs-modes button[data-k].on');return b?b.dataset.k:''}catch(e){return ''}}
 function gateEnv(){
  var on=envNow()==='model';
  try{
   document.documentElement.classList.toggle('kk-nomodel',!on);
   if(!on&&cur){cur=null;try{paint()}catch(e){}closeBox()}
  }catch(e){}
  return on;
 }
 function mount(){
  if(!document.getElementById('kk-strip')){
   // inline geometry: the shell's own stylesheet is injected at runtime and wins over a plain rule
   strip.style.cssText='position:fixed!important;left:0!important;right:0!important;'+
    'bottom:calc(58px + env(safe-area-inset-bottom))!important;height:56px!important;z-index:71!important;'+
    'display:flex;align-items:center;gap:6px;padding:0 8px;direction:rtl;overflow:hidden;'+
    'background:#0b0b0d;border-top:1px solid rgba(255,255,255,.14);margin:0;box-sizing:border-box';
   modesEl.style.cssText='display:flex;direction:ltr;gap:6px;flex:0 0 auto;align-items:center';
   sep.style.cssText='flex:0 0 auto;width:1px;height:24px;background:rgba(255,255,255,.14);margin:0 1px';
   toolsEl.style.cssText='flex:1 1 auto;display:flex;direction:rtl;gap:6px;align-items:center;overflow-x:auto;'+
    'overflow-y:hidden;scrollbar-width:none;-webkit-overflow-scrolling:touch;touch-action:pan-x;min-width:0';
   box.style.cssText='position:fixed!important;left:8px!important;top:140px!important;width:112px!important;z-index:79!important;'+
    'display:none;direction:rtl;background:#15181d;border:1px solid rgba(255,255,255,.22);border-radius:12px;'+
    'box-shadow:0 6px 20px rgba(0,0,0,.55);padding:7px 7px 8px;box-sizing:border-box';
   document.documentElement.appendChild(strip);document.documentElement.appendChild(box);
   document.documentElement.appendChild(selBar);
  }
  if(!window.edApi)return setTimeout(mount,300);
  if(!window.__kkSelHooked){
   window.__kkSelHooked=1;
   var _s=window.select;
   if(typeof _s==='function'){
    window.select=function(o){var r=_s.apply(this,arguments);try{window.__kkSelObj=o||null}catch(e){}selPaintBody();return r};
   }
   setInterval(function(){try{selTick()}catch(e){}},250);
  }
  if(!window.__kkTSready){
   window.__kkTSready=1;
   gateEnv();
   setInterval(function(){try{gateEnv()}catch(e){}},250);
   ['pointerup','click'].forEach(function(ev){
    try{document.addEventListener(ev,function(e){if(e.target&&e.target.closest&&e.target.closest('#rs-modes'))setTimeout(gateEnv,40)},true)}catch(e){}
   });
   paintModes();
   setInterval(()=>{try{
    paintModes();
    try{paintSelBar()}catch(e){}
    if(cur&&!edApi.isOn()){cur=null;paint();closeBox()}
   }catch(e){}},400);
  }
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);
 else mount();
 window.kkToolstrip={selBarRect:()=>{const r=selBar.getBoundingClientRect();return {x:+r.x.toFixed(1),y:+r.y.toFixed(1),w:+r.width.toFixed(1),h:+r.height.toFixed(1),shown:getComputedStyle(selBar).display!=='none'}},
  selTap:(k)=>selTap(k),selBarPaint:paintSelBar,selCount:selCountText,
  tools:()=>TOOLS.map(t=>({id:t.id,label:t.label,
   settings:t.settings?(t.settings.kind==='pnum'?1:t.settings.length):0})),
  modes:()=>MODES.map(m=>({id:m.id,label:m.label})),
  litMode:()=>{const b=modesEl.querySelector('.kk-m.on');return b?b.dataset.mode:null},
  pickMode:pickMode,pick:pick,current:()=>cur,
  selLook:(k)=>{if(k){window.__kkSelLook=k;selPaintBody()}return selLook()},
  env:()=>gateEnv(),
  selBias:(v)=>{if(v){SELBIAS.value=+v;selPaintBody()}return SELBIAS.value},
  selWidth:(v)=>{if(v){SEL_LW=+v;selPaintBody()}return SEL_LW},
  selPaint:()=>{selPaintBody();return selDrawn.length},
  boxRect:()=>{const r=box.getBoundingClientRect();return {x:+r.x.toFixed(1),y:+r.y.toFixed(1),w:+r.width.toFixed(1),h:+r.height.toFixed(1),shown:getComputedStyle(box).display!=='none'}},
  boxRows:()=>[...box.querySelectorAll('.rw')].map(r=>({label:(r.querySelector('span')||{}).textContent||'',value:(()=>{const i=r.querySelector('input');if(i)return i.value;const b=r.querySelector('button');return b?b.textContent:''})()})),
  stripRect:()=>{const r=strip.getBoundingClientRect();return {x:+r.x.toFixed(1),y:+r.y.toFixed(1),w:+r.width.toFixed(1),h:+r.height.toFixed(1)}},
  modesRect:()=>{const r=modesEl.getBoundingClientRect();return {x:+r.x.toFixed(1),y:+r.y.toFixed(1),w:+r.width.toFixed(1),h:+r.height.toFixed(1)}},
  toolsRect:()=>{const r=toolsEl.getBoundingClientRect();return {x:+r.x.toFixed(1),y:+r.y.toFixed(1),w:+r.width.toFixed(1),h:+r.height.toFixed(1),scrollW:Math.round(toolsEl.scrollWidth),scrollLeft:Math.round(toolsEl.scrollLeft)}}};
})();
