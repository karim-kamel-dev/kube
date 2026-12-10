/* kk-shell2: the shell direction Karim picked on 10 Dec 2026, built as a module beside the old one.
   One bottom bar of 66 px with seven actions (بحث · إضافة · شطف · مقياس · دوران · سحب · تحديد), the
   four selection modes as a rail standing on the right, undo floating on the left above the bar, the
   selected element's dimensions as a chip on the top left plus dimension lines drawn on the model, and
   a tool panel in the a2 shape: a title, a slider with a field and − / + at 44 px each, «المزيد»
   folded, and no «تطبيق» button, because the drag on the face executes immediately.

   It hides the chrome it replaces (#kk-strip, #kk-box, #kk-selbar, the app's own tab rows) and keeps
   every one of their functions reachable: the nine mesh tools and the eleven selection actions live
   in the panel's «المزيد». Pink is the selection and the primary action; red is delete only, and a
   delete always passes a confirmation sheet first.

   Nothing here touches the app's own modules: it reads window.edApi, window.opsApi, window.gizApi,
   window.measApi and window.__kubeRender, the same handles kk-toolstrip uses. */
(function(){
 if(window.__kkShell2)return; window.__kkShell2=1;

 var PINK='#F08CA4', PINK_BG='rgba(240,140,164,.16)', PINK_BD='rgba(240,140,164,.55)',
     RED='#E5484D', TXT='#E9EDF2', MUT='#9AA4B2', DIM='#7D8794';

 var CSS=[
  /* the chrome this direction replaces */
  '#kk-strip,#kk-box,#kk-selbar,#ks-bar,#ks-step,#rs-vm,#ku,#ed-bar{display:none!important}',
  '#c{height:100%!important}',
  /* ---- the bar ---- */
  '#s2-bar{position:fixed!important;left:0!important;right:0!important;bottom:0!important;height:66px!important;z-index:88!important;',
  '  display:flex!important;align-items:stretch;gap:2px;direction:rtl;box-sizing:border-box;margin:0;padding:0 4px;',
  '  background:#0E1014;border-top:1px solid rgba(255,255,255,.08)}',
  '#s2-bar .s2-i{flex:1 1 0;min-width:44px;min-height:44px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;',
  '  background:transparent;border:0;border-radius:14px;color:'+MUT+';font:600 11px/1 system-ui,sans-serif;padding:0;margin:2px 0;',
  '  -webkit-tap-highlight-color:transparent}',
  '#s2-bar .s2-i svg{width:21px;height:21px;display:block}',
  '#s2-bar .s2-i span{color:'+TXT+';font:600 11px/1 system-ui,sans-serif}',
  '#s2-bar .s2-i.cur{background:rgba(255,255,255,.06)!important}',
  '#s2-bar .s2-i.on{background:'+PINK_BG+'!important}',
  '#s2-bar .s2-i.on svg{color:'+PINK+'!important}',
  '#s2-bar .s2-i.on span{color:'+TXT+'!important}',
  '#s2-bar .s2-i:active{transform:scale(.96)}',
  /* ---- the mode rail, standing on the right ---- */
  '#s2-rail{position:fixed!important;right:6px!important;bottom:76px!important;z-index:87!important;display:none;flex-direction:column;gap:2px;',
  '  width:66px;padding:6px;box-sizing:border-box;background:rgba(21,24,29,.94);border:1px solid rgba(255,255,255,.08);border-radius:20px;',
  '  box-shadow:0 8px 24px rgba(0,0,0,.45)}',
  '#s2-rail .s2-m{width:52px;min-height:52px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;',
  '  background:transparent;border:0;border-radius:14px;color:'+MUT+';padding:0;margin:0}',
  '#s2-rail .s2-m svg{width:22px;height:22px;display:block}',
  '#s2-rail .s2-m span{font:600 11px/1 system-ui,sans-serif;color:'+TXT+'}',
  '#s2-rail .s2-m.on{background:'+PINK_BG+'!important}',
  '#s2-rail .s2-m.on svg{color:'+PINK+'!important}',
  '#s2-rail .s2-m.on span{color:'+TXT+'!important}',
  '#s2-rail .s2-m:active{transform:scale(.96)}',
  /* ---- undo, floating on the left above the bar ---- */
  '#s2-undo{position:fixed!important;left:8px!important;bottom:76px!important;width:44px;height:44px;z-index:87!important;display:flex;',
  '  align-items:center;justify-content:center;border-radius:50%;background:rgba(21,24,29,.92);border:1px solid rgba(255,255,255,.12);',
  '  color:#C8CED7;padding:0;margin:0;box-shadow:0 6px 18px rgba(0,0,0,.45)}',
  '#s2-undo svg{width:20px;height:20px;display:block}',
  '#s2-undo:active{transform:scale(.94)}',
  /* ---- the left column: the dimensions chip, then the tool panel ---- */
  '#s2-left{position:fixed!important;left:8px!important;top:104px!important;width:156px;z-index:86!important;display:flex;flex-direction:column;gap:8px;direction:rtl}',
  '#s2-dims{display:none;align-items:center;gap:7px;box-sizing:border-box;background:#15181D;border:1px solid rgba(255,255,255,.10);',
  '  border-radius:14px;padding:8px 11px;min-height:44px;width:100%;box-sizing:border-box}',
  '#s2-dims svg{width:15px;height:15px;flex:0 0 auto;color:'+PINK+'}',
  '#s2-dims .s2-dn{min-width:0}',
  '#s2-dims .s2-dt{font:700 12px/1.2 system-ui,sans-serif;color:'+TXT+';white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  '#s2-dims .s2-dd{font:600 10.5px/1.2 system-ui,sans-serif;color:'+MUT+';direction:ltr;margin-top:2px;white-space:nowrap}',
  '#s2-panel{display:none;box-sizing:border-box;background:#15181D;border:1px solid rgba(255,255,255,.12);border-radius:16px;',
  '  padding:6px 6px 8px;box-shadow:0 12px 34px rgba(0,0,0,.6);max-height:calc(100vh - 296px);overflow:auto}',
  '#s2-panel::-webkit-scrollbar{width:0}',
  '#s2-panel .s2-hd{display:flex;align-items:center;justify-content:space-between;gap:6px;min-height:44px;margin-bottom:2px}',
  '#s2-panel .s2-hd b{font:700 12.5px/1 system-ui,sans-serif;color:'+TXT+'}',
  '#s2-panel .s2-x{width:44px;height:44px;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.05);',
  '  border:1px solid rgba(255,255,255,.10);border-radius:12px;color:'+MUT+';padding:0;margin:0}',
  '#s2-panel .s2-x svg{width:14px;height:14px;display:block}',
  '#s2-panel .s2-pr{margin-top:6px}',
  '#s2-panel .s2-pl{display:flex;align-items:center;gap:8px;direction:rtl;height:20px}',
  '#s2-panel .s2-pl span{font:600 11px/1 system-ui,sans-serif;color:#C8CED7;white-space:nowrap}',
  '#s2-panel .s2-pn{display:flex;align-items:center;gap:6px;margin-top:5px;direction:ltr}',
  '#s2-panel .s2-pn button{width:44px;height:44px;flex:0 0 auto;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.06);',
  '  border:1px solid rgba(255,255,255,.10);border-radius:12px;color:#C8CED7;font:600 17px/1 system-ui,sans-serif;padding:0;margin:0}',
  '#s2-panel .s2-pn button svg{width:14px;height:14px;display:block}',
  '#s2-panel .s2-pn button:active{transform:scale(.95)}',
  '#s2-panel .s2-pi{flex:1 1 auto;min-width:0;height:44px;box-sizing:border-box;border-radius:12px;background:rgba(255,255,255,.06);',
  '  border:1px solid '+PINK_BD+';color:'+TXT+';font:600 13px/1 system-ui,sans-serif;text-align:center;direction:ltr;padding:0 4px;margin:0}',
  '#s2-panel .s2-pi::placeholder{color:'+DIM+';font-weight:600}',
  '#s2-panel .s2-more{width:100%;min-height:44px;display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:4px;',
  '  background:transparent;border:0;border-top:1px solid rgba(255,255,255,.08);color:#C8CED7;font:600 11.5px/1 system-ui,sans-serif;padding:0 2px;margin-top:4px}',
  '#s2-panel .s2-more svg{width:14px;height:14px;transition:transform .15s}',
  '#s2-panel .s2-more.open svg{transform:rotate(180deg)}',
  '#s2-panel .s2-hint{font:600 10.5px/1.5 system-ui,sans-serif;color:'+DIM+';text-align:center;margin-top:4px;',
  '  position:sticky;bottom:-1px;background:#15181D;padding:2px 0 1px}',
  '#s2-mgrid{display:none;grid-template-columns:repeat(4,1fr);gap:5px;margin-top:6px}',
  '#s2-mgrid button{min-height:48px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;background:rgba(255,255,255,.05);',
  '  border:1px solid rgba(255,255,255,.10);border-radius:12px;color:#C8CED7;padding:2px;margin:0;font:600 9.5px/1.1 system-ui,sans-serif}',
  '#s2-mgrid button svg{width:18px;height:18px;display:block}',
  '#s2-mgrid button.on{background:'+PINK_BG+';border-color:'+PINK_BD+';color:'+PINK+'}',
  '#s2-mgrid button.on span{color:'+TXT+'}',
  '#s2-mgrid button span{color:#C8CED7}',
  /* ---- range: pink on the filled side, thin track ---- */
  '#s2-panel input[type=range]{flex:1 1 auto;min-width:0;height:22px;margin:0;padding:0;background:transparent;direction:rtl;-webkit-appearance:none;appearance:none}',
  '#s2-panel input[type=range]::-webkit-slider-runnable-track{height:3px;border-radius:2px;',
  '  background:linear-gradient(to left,'+PINK+' var(--p,50%),rgba(255,255,255,.14) var(--p,50%))}',
  '#s2-panel input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:15px;height:15px;border-radius:50%;background:'+PINK+';',
  '  border:0;margin-top:-6px;box-shadow:0 0 0 3px rgba(240,140,164,.18)}',
  '#s2-panel input[type=range]::-moz-range-track{height:3px;border-radius:2px;background:rgba(255,255,255,.14)}',
  '#s2-panel input[type=range]::-moz-range-thumb{width:15px;height:15px;border:0;border-radius:50%;background:'+PINK+'}',
  /* ---- sheets: search, add, and the delete confirmation ---- */
  '#s2-sheet{position:fixed!important;inset:0;z-index:120!important;display:none;align-items:flex-end;justify-content:center;',
  '  background:rgba(0,0,0,.55);padding:8px;box-sizing:border-box;direction:rtl}',
  '#s2-sheet .s2-card{width:100%;max-height:70vh;overflow:auto;box-sizing:border-box;background:#15181D;border:1px solid rgba(255,255,255,.12);',
  '  border-radius:18px;padding:12px;box-shadow:0 -10px 40px rgba(0,0,0,.6)}',
  '#s2-sheet .s2-ch{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}',
  '#s2-sheet .s2-ch b{font:700 14px/1.2 system-ui,sans-serif;color:'+TXT+'}',
  '#s2-sheet .s2-cx{width:44px;height:44px;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.05);',
  '  border:1px solid rgba(255,255,255,.10);border-radius:12px;color:'+MUT+';padding:0;margin:0}',
  '#s2-sheet .s2-cx svg{width:14px;height:14px;display:block}',
  '#s2-sheet .s2-sr{width:100%;height:44px;box-sizing:border-box;border-radius:12px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);',
  '  color:'+TXT+';font:600 12px/1 system-ui,sans-serif;padding:0 12px;direction:rtl;margin:0 0 8px}',
  '#s2-sheet .s2-sr::placeholder{color:'+DIM+'}',
  '#s2-list{display:flex;flex-direction:column;gap:6px}',
  '#s2-list button{min-height:44px;display:flex;align-items:center;gap:10px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.09);',
  '  border-radius:12px;color:'+TXT+';font:600 12px/1 system-ui,sans-serif;padding:0 12px;margin:0;text-align:right}',
  '#s2-list button svg{width:18px;height:18px;color:'+MUT+';flex:0 0 auto}',
  '#s2-list button .s2-lg{flex:1 1 auto}',
  '#s2-list button .s2-lh{font:600 10px/1 system-ui,sans-serif;color:'+DIM+'}',
  '#s2-sheet .s2-cb{font:600 11.5px/1.6 system-ui,sans-serif;color:'+MUT+';margin:2px 0 12px}',
  '#s2-sheet .s2-acts{display:flex;gap:8px}',
  '#s2-sheet .s2-acts button{flex:1 1 0;height:48px;display:flex;align-items:center;justify-content:center;gap:8px;border-radius:14px;',
  '  font:700 13px/1 system-ui,sans-serif;padding:0;margin:0;border:1px solid transparent}',
  '#s2-sheet .s2-del{background:'+RED+';color:#fff}',
  '#s2-sheet .s2-del svg{width:17px;height:17px}',
  '#s2-sheet .s2-no{background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.12);color:'+TXT+'}',
  /* ---- the dimension lines, drawn over the canvas ---- */
  '#s2-lines{position:fixed!important;inset:0;z-index:60!important;pointer-events:none;display:none}',
  '#s2-lines .s2-ln{stroke:'+PINK+';stroke-width:1.4;fill:none;opacity:.95}',
  '#s2-lines .s2-tk{stroke:'+PINK+';stroke-width:1.4;opacity:.95}',
  '#s2-lines .s2-pill{fill:#15181D;stroke:rgba(240,140,164,.45);stroke-width:1}',
  '#s2-lines .s2-lb{fill:'+TXT+';font:700 10.5px system-ui,sans-serif;text-anchor:middle;dominant-baseline:middle;direction:rtl}'
 ].join('\n');
 var st=document.createElement('style');st.id='s2-css';st.textContent=CSS;document.head.appendChild(st);

 // ---- icons: 24 grid, one stroke weight, no emoji ----
 function sv(d){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>'}
 var I={
  search:sv('<circle cx="10.5" cy="10.5" r="6.2"/><path d="M15.2 15.2 20 20"/>'),
  add:sv('<path d="M12 5v14M5 12h14"/>'),
  bevel:sv('<path d="M9 3.6h6l5.4 5.4v6L15 20.4H9L3.6 15V9z"/>'),
  measure:sv('<path d="M4 15.5V8.5h16v7"/><path d="M8 8.5v3M12 8.5v4.5M16 8.5v3"/><path d="M4 20h16"/>'),
  rotate:sv('<ellipse cx="12" cy="12" rx="8.4" ry="4.4"/><path d="M18.6 6.2 20 11l-4.6-1.2"/>'),
  drag:sv('<path d="M6 18 18 6"/><path d="M18 6h-5.4M18 6v5.4"/><path d="M6 18h4.4M6 18v-4.4"/>'),
  select:sv('<path d="M6.4 3.6 19 11.4l-5.6 1.5-2 5.5z"/>'),
  undo:sv('<path d="M9 7H15.5a4.5 4.5 0 0 1 0 9H8"/><path d="M11.6 3.8 8 7l3.6 3.2"/>'),
  close:sv('<path d="M6.4 6.4 17.6 17.6M17.6 6.4 6.4 17.6"/>'),
  minus:sv('<path d="M5 12h14"/>'),
  plus:sv('<path d="M12 5v14M5 12h14"/>'),
  chev:sv('<path d="M6 9.5 12 15.5l6-6"/>'),
  link:sv('<path d="M10.2 13.8 13.8 10.2"/><path d="M11.4 8.6 13 7a3.4 3.4 0 0 1 4.8 4.8l-1.6 1.6"/><path d="M12.6 15.4 11 17a3.4 3.4 0 0 1-4.8-4.8l1.6-1.6"/>'),
  trash:sv('<path d="M4.6 7.2h14.8M9.4 7.2V5.4h5.2v1.8"/><path d="M6.6 7.2 7.4 19h9.2l.8-11.8"/>'),
  dot:sv('<circle cx="12" cy="12" r="6.4"/><circle cx="12" cy="12" r="2.1" fill="currentColor" stroke="none"/>'),
  edge:sv('<path d="M5.5 18.5 18.5 5.5" stroke-width="2.1"/>'),
  face:sv('<rect x="4.6" y="4.6" width="14.8" height="14.8" rx="2.4"/>'),
  solid:sv('<path d="M12 3.4 20 7.8v8.4L12 20.6 4 16.2V7.8z"/><path d="M4 7.8 12 12l8-4.2M12 12v8.6"/>'),
  /* the nine mesh tools that are not in the bar */
  extrude:sv('<path d="M12 20V6M6 12l6-6 6 6"/>'),
  inset:sv('<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="8.5" y="8.5" width="7" height="7" rx="1"/>'),
  loopcut:sv('<path d="M5 19 19 5"/><circle cx="5" cy="19" r="2" fill="currentColor"/><circle cx="19" cy="5" r="2" fill="currentColor"/>'),
  subdivide:sv('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 12h16M12 4v16"/>'),
  dissolve:sv('<path d="M4 12h16"/><path d="M7 8h10M7 16h10" opacity=".5"/>'),
  delface:sv('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9 9l6 6M15 9l-6 6"/>'),
  merge:sv('<circle cx="12" cy="12" r="3.2" fill="currentColor"/>'),
  crease:sv('<path d="M4 16 12 8l8 8"/>'),
  free:sv('<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>'),
  /* the selection actions that used to be the selbar's three rows */
  box:sv('<path d="M4 8V5.6c0-.9.7-1.6 1.6-1.6H8M16 4h2.4c.9 0 1.6.7 1.6 1.6V8M20 16v2.4c0 .9-.7 1.6-1.6 1.6H16M8 20H5.6C4.7 20 4 19.3 4 18.4V16"/>'),
  circle:sv('<circle cx="12" cy="12" r="8.2" stroke-dasharray="2.6 2.2"/><circle cx="12" cy="12" r="2.6" fill="currentColor" stroke="none"/>'),
  lk:sv('<path d="M9.4 14.6 14.6 9.4"/><path d="M11 7.6 12.9 5.7a3.7 3.7 0 0 1 5.2 5.2l-1.9 1.9"/><path d="M13 16.4l-1.9 1.9a3.7 3.7 0 0 1-5.2-5.2l1.9-1.9"/>'),
  inv:sv('<rect x="3.6" y="3.6" width="10.4" height="10.4" rx="1.8" fill="currentColor" stroke="none"/><rect x="10.4" y="10.4" width="10" height="10" rx="1.8"/>'),
  normals:sv('<path d="M3 13h18" stroke-dasharray="3 2.4"/><path d="M8 13V6.4M8 6.4 5.9 8.6M8 6.4l2.1 2.2"/><path d="M16 13v6.6M16 19.6l-2.1-2.2M16 19.6l2.1-2.2"/>'),
  flip:sv('<path d="M4 9h10.5l-2.6-2.6"/><path d="M20 15H9.5l2.6 2.6"/>'),
  sharp:sv('<path d="M4 19 12 5l8 14"/><path d="M12 5v14" stroke-dasharray="2.4 2"/>'),
  seam:sv('<path d="M3 12h18" stroke-dasharray="3 3"/>'),
  grid:sv('<rect x="3.6" y="3.6" width="16.8" height="16.8" rx="2"/><path d="M12 3.6v16.8M3.6 12h16.8"/>'),
  sub:sv('<circle cx="10" cy="12" r="6.2"/><path d="M15.4 8.2a6.2 6.2 0 1 1 0 7.6" stroke-dasharray="2.6 2.2"/>'),
  addb:sv('<circle cx="9" cy="12" r="6.2"/><circle cx="15" cy="12" r="6.2" stroke-dasharray="2.6 2.2"/>'),
  layers:sv('<path d="M12 3.4 20 8l-8 4.6L4 8z"/><path d="M4 12.4 12 17l8-4.6"/>'),
  person:sv('<circle cx="12" cy="8.4" r="3.4"/><path d="M5.4 19.6c.6-3.4 3.3-5.2 6.6-5.2s6 1.8 6.6 5.2"/>')
 };

 // ---- the four selection modes, in the bar's own language ----
 var MODES=[
  {id:'v', label:'نقطة',  icon:I.dot},
  {id:'e', label:'ضلع',   icon:I.edge},
  {id:'f', label:'وش',    icon:I.face},
  {id:'o', label:'مجسم',  icon:I.solid}
 ];

 /* the nine mesh tools, the same ids and the same app entry points kk-toolstrip used, so nothing is
    lost by the bar carrying seven actions instead of fourteen tiles. They live in «المزيد». */
 var MT=[
  {id:'extrude',  label:'سحب',     icon:I.extrude,  params:'slide'},
  {id:'inset',    label:'إنسِت',   icon:I.inset,    params:'slide'},
  {id:'bevel',    label:'شطف',     icon:I.bevel,    params:'bevel'},
  {id:'loopcut',  label:'حلقة',    icon:I.loopcut,  params:'slide'},
  {id:'subdivide',label:'تقسيم',   icon:I.subdivide,params:'subd'},
  {id:'dissolve', label:'دوبان',   icon:I.dissolve, params:null},
  {id:'delface',  label:'حذف وش',  icon:I.delface,  params:'del'},
  {id:'merge',    label:'دمج',     icon:I.merge,    params:'num'},
  {id:'crease',   label:'طيّة',    icon:I.crease,   params:'num'},
  {id:'free',     label:'حر',      icon:I.free,     params:null}
 ];

 // ---- the selection actions, the three rows the selbar carried ----
 var SELACT=[
  {id:'box',     label:'مستطيل', icon:I.box},
  {id:'circle',  label:'دائرة',  icon:I.circle},
  {id:'link',    label:'متصل',   icon:I.lk},
  {id:'inv',     label:'اعكس',   icon:I.inv},
  {id:'normals', label:'الاتجاهات', icon:I.normals},
  {id:'flip',    label:'اقلب',   icon:I.flip},
  {id:'sharp',   label:'حاد',    icon:I.sharp},
  {id:'seam',    label:'خياط',   icon:I.seam},
  {id:'grid',    label:'شبكة',   icon:I.grid},
  {id:'sub',     label:'طرح',    icon:I.sub},
  {id:'add',     label:'ضم',     icon:I.addb}
 ];

 // ---- DOM ----
 function el(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
 var bar=el('div');bar.id='s2-bar';
 var rail=el('div');rail.id='s2-rail';
 var undoB=el('button');undoB.id='s2-undo';undoB.type='button';undoB.setAttribute('aria-label','تراجع');undoB.innerHTML=I.undo;
 var left=el('div');left.id='s2-left';
 var dims=el('div');dims.id='s2-dims';
 var panel=el('div');panel.id='s2-panel';
 var sheet=el('div');sheet.id='s2-sheet';
 var lines=document.createElementNS('http://www.w3.org/2000/svg','svg');lines.id='s2-lines';lines.setAttribute('viewBox','0 0 360 648');

 function api(){return window.edApi||null}
 function isOn(){try{return !!(api()&&api().isOn())}catch(e){return false}}
 function curMode(){try{return isOn()?(api().mode()||'f'):'o'}catch(e){return 'o'}}
 function ensureModel(cb){
  var b=document.querySelector('#rs-modes button[data-k="model"]');
  if(!b||b.classList.contains('on')){cb();return}
  try{b.click()}catch(e){}
  setTimeout(cb,380);
 }
 // a tap on this shell is not a tap on the model: the app's dispatcher clears the selection on a
 // window pointerup that hits nothing, and picking a tool would drop the face the tool needs
 ['pointerdown','pointermove','pointerup','pointercancel','click','touchstart','touchend'].forEach(function(ev){
  [bar,rail,undoB,left,sheet].forEach(function(n){n.addEventListener(ev,function(e){e.stopPropagation()},false)});
 });

 var selSession=false, armed='', moreOpen=false, panelTool='';

 // ---- the bar ----
 var ITEMS=[
  {id:'search',  label:'بحث',   icon:I.search,  run:openSearch},
  {id:'add',     label:'إضافة', icon:I.add,     run:openAdd},
  {id:'bevel',   label:'شطف',   icon:I.bevel,   run:function(){armTool('bevel')}},
  {id:'measure', label:'مقياس', icon:I.measure, run:openMeasure},
  {id:'rotate',  label:'دوران', icon:I.rotate,  run:openRotate},
  {id:'drag',    label:'سحب',   icon:I.drag,    run:function(){armTool('extrude')}},
  {id:'select',  label:'تحديد', icon:I.select,  run:toggleSelect}
 ];
 ITEMS.forEach(function(it){
  var b=el('button','s2-i');b.type='button';b.dataset.k=it.id;
  b.innerHTML=it.icon+'<span>'+it.label+'</span>';
  b.setAttribute('aria-label',it.label);
  b.addEventListener('click',function(ev){ev.preventDefault();ev.stopPropagation();try{it.run()}catch(e){try{console.warn('[kk-shell2]',it.id,e)}catch(_){}}});
  bar.appendChild(b);
 });
 // ---- the rail ----
 MODES.forEach(function(m){
  var b=el('button','s2-m');b.type='button';b.dataset.mode=m.id;
  b.innerHTML=m.icon+'<span>'+m.label+'</span>';
  b.setAttribute('aria-label',m.label);
  b.addEventListener('click',function(ev){ev.preventDefault();ev.stopPropagation();pickMode(m.id)});
  rail.appendChild(b);
 });

 // ---- the panel's parameters, one descriptor per tool ----
 function bevelRows(){
  return [
   {label:'العرض', unit:' م', min:0, max:0.6, step:0.01, ph:'تلقائي',
    get:function(){return window.BEVEL_D===undefined?'':(+window.BEVEL_D).toFixed(2)},
    set:function(v){if(v===''||v==null){delete window.BEVEL_D;return}var x=+v;if(isFinite(x))window.BEVEL_D=Math.max(0,x)}},
   {label:'القطع', min:1, max:8, step:1, int:true,
    get:function(){return String((window.BEVEL_SEG|0)||1)},
    set:function(v){window.BEVEL_SEG=Math.max(1,Math.min(8,Math.round(+v||1)))}},
   {label:'الحدّة', min:0, max:1, step:0.05,
    get:function(){return String(window.BEVEL_PROF===undefined?0.5:+window.BEVEL_PROF)},
    set:function(v){var x=+v;window.BEVEL_PROF=isFinite(x)?Math.max(0,Math.min(1,x)):0.5}}
  ];
 }
 function subdRows(){
  return [{label:'القطع', min:1, max:6, step:1, int:true,
   get:function(){return String((window.SUBD_CUTS|0)||1)},
   set:function(v){window.SUBD_CUTS=Math.max(1,Math.min(6,Math.round(+v||1)))}}];
 }
 // the drag tools take their value from the finger, so the panel shows the number the app itself is
 // using and writes back into the app's single field: one writer, exactly as kk-box did
 function pnumEl(){return document.getElementById('ed-num-i')}
 function pnumRows(){
  return [{label:'القيمة', fieldOnly:true, step:0.1, min:-10, max:10,
   get:function(){var e=pnumEl();return e?String(e.value||''):''},
   set:function(v){var e=pnumEl();if(!e)return;e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}}];
 }
 function rowsFor(id){
  if(id==='bevel')return bevelRows();
  if(id==='subdivide')return subdRows();
  if(id==='inset'||id==='extrude'||id==='loopcut'||id==='merge'||id==='crease')return pnumRows();
  return [];
 }
 function labelFor(id){
  if(id==='select')return 'تحديد';
  if(id==='rotate')return 'دوران';
  for(var i=0;i<MT.length;i++)if(MT[i].id===id)return MT[i].label;
  return id;
 }
 function hintFor(id){
  if(id==='rotate')return 'اسحب الحلقة على المجسم تلفه';
  if(id==='select')return 'لمسة على المجسم تحدد اللي تحته';
  return 'السحب على الوش بينفّذ على طول';
 }
 function paramRow(p){
  var wrap=el('div','s2-pr');
  var top=el('div','s2-pl');
  var lb=el('span',null,p.label);
  var f=document.createElement('input');f.className='s2-pi';f.type='text';f.inputMode='decimal';
  if(p.ph)f.placeholder=p.ph;
  f.value=p.get();
  function syncField(){var v=p.get();f.value=(v===''?'':(p.int?String(parseInt(v,10)||0):(+v).toFixed(2)))}
  if(p.fieldOnly){
   top.appendChild(lb);
  }else{
   var rg=document.createElement('input');rg.type='range';rg.min=p.min;rg.max=p.max;rg.step=p.step;
   var cur=parseFloat(p.get());if(!isFinite(cur))cur=p.ph?p.min:(p.min+(p.max-p.min)/2);
   rg.value=String(cur);
   rg.setAttribute('aria-label',p.label);
   var setFill=function(){var lo=Number(rg.min)||0,hi=Number(rg.max)||1;var pc=(Number(rg.value)-lo)/(hi-lo)*100;rg.style.setProperty('--p',pc.toFixed(1)+'%')};
   setFill();
   rg.addEventListener('input',function(){setFill();p.set(rg.value);syncField()});
   top.appendChild(rg);top.appendChild(lb);
  }
  wrap.appendChild(top);
  var nr=el('div','s2-pn');
  var mi=el('button');mi.type='button';mi.innerHTML=I.minus;mi.setAttribute('aria-label','أقل');
  var pi=el('button');pi.type='button';pi.innerHTML=I.plus;pi.setAttribute('aria-label','أكثر');
  var by=function(dir){
   var v=parseFloat(f.value);if(!isFinite(v))v=p.ph?0:(p.min||0);
   v=v+dir*(p.step||0.1);
   if(p.min!=null)v=Math.max(p.min,v);if(p.max!=null)v=Math.min(p.max,v);
   if(p.int)v=Math.round(v);
   f.value=p.int?String(v):v.toFixed(2);
   p.set(f.value);
  };
  mi.addEventListener('click',function(ev){ev.preventDefault();ev.stopPropagation();by(-1)});
  pi.addEventListener('click',function(ev){ev.preventDefault();ev.stopPropagation();by(1)});
  f.addEventListener('change',function(){p.set(f.value)});
  f.addEventListener('keydown',function(ev){if(ev.key==='Enter'){ev.preventDefault();f.blur()}});
  nr.appendChild(mi);nr.appendChild(f);nr.appendChild(pi);
  wrap.appendChild(nr);
  wrap._sync=syncField;
  return wrap;
 }

 var rowNodes=[];
 function openPanel(id,keepMore){
  panelTool=id;
  if(!keepMore)moreOpen=false;
  panel.innerHTML='';
  rowNodes=[];
  var hd=el('div','s2-hd');
  var b=el('b',null,labelFor(id));
  var x=el('button','s2-x');x.type='button';x.innerHTML=I.close;x.setAttribute('aria-label','قفل');
  x.addEventListener('click',function(ev){ev.preventDefault();ev.stopPropagation();closePanel()});
  hd.appendChild(b);hd.appendChild(x);
  panel.appendChild(hd);
  rowsFor(id).forEach(function(p){var r=paramRow(p);rowNodes.push(r);panel.appendChild(r)});
  if(id==='delface'){
   var delRow=el('button','s2-pn');
   delRow.style.cssText='width:100%;height:44px;border-radius:12px;background:rgba(229,72,77,.14);border:1px solid rgba(229,72,77,.45);color:#E5484D;font:700 12px/1 system-ui,sans-serif;margin-top:8px';
   delRow.textContent='حذف الوش المحدد';
   delRow.addEventListener('click',function(ev){ev.preventDefault();ev.stopPropagation();askDelete('face')});
   panel.appendChild(delRow);
  }
  var more=el('button','s2-more'+(moreOpen?' open':''));
  more.innerHTML='<span>المزيد</span>'+I.chev;
  var grid=el('div');grid.id='s2-mgrid';
  grid.style.display=moreOpen?'grid':'none';
  more.addEventListener('click',function(ev){
   ev.preventDefault();ev.stopPropagation();
   moreOpen=!moreOpen;
   more.classList.toggle('open',moreOpen);
   grid.style.display=moreOpen?'grid':'none';
  });
  panel.appendChild(more);
  // the nine mesh tools, and — while تحديد is the panel — the eleven selection actions
  (id==='select'?[]:MT).forEach(function(t){
   var mb=el('button');mb.type='button';mb.dataset.tool=t.id;
   mb.innerHTML=t.icon+'<span>'+t.label+'</span>';
   if(t.id===id)mb.classList.add('on');
   mb.addEventListener('click',function(ev){ev.preventDefault();ev.stopPropagation();armTool(t.id)});
   grid.appendChild(mb);
  });
  (id==='select'?SELACT:[]).forEach(function(a){
   var sb=el('button');sb.type='button';sb.dataset.sel=a.id;
   sb.innerHTML=a.icon+'<span>'+a.label+'</span>';
   sb.addEventListener('click',function(ev){ev.preventDefault();ev.stopPropagation();selAct(a.id)});
   grid.appendChild(sb);
  });
  panel.appendChild(grid);
  var hint=el('div','s2-hint',hintFor(id));
  panel.appendChild(hint);
  panel.style.display='block';
  paint();
 }
 function closePanel(){panel.style.display='none';panelTool='';paint()}
 function selAct(k){
  var a=api();if(!a)return;
  try{
   if(!a.isOn()){if(!a.enter())return}
  }catch(e){return}
  try{
   if(k==='box'||k==='circle')a.selArm(k);
   else if(k==='link')a.selLinked();
   else if(k==='inv')a.selInverse();
   else if(k==='normals')a.normals();
   else if(k==='flip')a.flip();
   else if(k==='sharp')a.sharp();
   else if(k==='seam')a.seam();
   else if(k==='grid')a.grid();
   else if(k==='sub'||k==='add'){var t=a.boolArm(k);void t}
  }catch(e){try{console.warn('[kk-shell2] sel',k,e)}catch(_){}}
  paint();
 }
 function runTool(id){
  var a=api();if(!a)return;
  try{
   if(id==='free'){window.__kkGrabFree=!window.__kkGrabFree;return}
   if(id==='bevel'||id==='extrude'||id==='inset'){a.hndArm(id);return}
   if(id==='loopcut')a.loopcut();
   else if(id==='subdivide')a.subdivide();
   else if(id==='dissolve')a.dissolve();
   else if(id==='merge')a.merge();
   else if(id==='crease')a.crease();
  }catch(e){try{console.warn('[kk-shell2] tool',id,e)}catch(_){}}
 }
 function armTool(id){
  ensureModel(function(){
   var a=api();if(!a)return;
   selSession=true;
   var meshTool=id!=='select'&&id!=='rotate';
   if(meshTool){
    if(!a.isOn()){var ok=false;try{ok=a.enter()}catch(e){}if(!ok){paint();return}}
    try{a.auto(false)}catch(e){}
    try{a.setMode('f')}catch(e){}
   }
   if(id==='delface'){armed=id;openPanel(id);paint();return}
   armed=id;
   runTool(id);
   openPanel(id);
   paint();
  });
 }
 function pickMode(id){
  var a=api();if(!a)return;
  if(id==='o'){if(a.isOn()){try{a.exit()}catch(e){}}armed='';closePanel();paint();return}
  if(!a.isOn()){var ok=false;try{ok=a.enter()}catch(e){}if(!ok){paint();return}}
  try{a.auto(false)}catch(e){}
  try{a.setMode(id)}catch(e){}
  selSession=true;
  if(!panelTool)openPanel('select');
  paint();
 }
 function toggleSelect(){
  ensureModel(function(){
   var a=api();if(!a)return;
   if(selSession){
    selSession=false;
    if(a.isOn()){try{a.exit()}catch(e){}}
    armed='';closePanel();
   }else{
    selSession=true;
    if(a.isOn()){try{a.exit()}catch(e){}}
    openPanel('select');
   }
   paint();
  });
 }
 function doUndo(){
  try{
   if(window.opsApi&&window.opsApi.undo)window.opsApi.undo();
  }catch(e){try{console.warn('[kk-shell2] undo',e)}catch(_){}}
 }
 function openMeasure(){
  ensureModel(function(){
   try{if(window.measApi&&window.measApi.begin)window.measApi.begin()}catch(e){}
   closePanel();paint();
  });
 }
 function openRotate(){
  ensureModel(function(){
   // the app's own rotate segment (تدوير) is the real switch: it turns the gizmo on with the mode it
   // already knows how to draw. gizApi's own mode names are move / rot / scl, not 'rotate'.
   var btn=null;
   [].forEach.call(document.querySelectorAll('button'),function(b){
    if(!btn&&(b.textContent||'').trim()==='تدوير')btn=b;
   });
   try{
    if(window.gizApi){window.gizApi.set('rot');window.gizApi.show('rot')}
    else if(btn)btn.click();
   }catch(e){}
   openPanel('rotate');
  });
 }

 // ---- sheets ----
 function sheetClose(){sheet.style.display='none';sheet.innerHTML=''}
 function sheetOpen(title,build,noClose){
  sheet.innerHTML='';
  var card=el('div','s2-card');
  var hd=el('div','s2-ch');
  var b=el('b',null,title);
  var x=el('button','s2-cx');x.type='button';x.innerHTML=I.close;x.setAttribute('aria-label','قفل');
  x.addEventListener('click',function(ev){ev.preventDefault();ev.stopPropagation();sheetClose()});
  hd.appendChild(b);if(!noClose)hd.appendChild(x);card.appendChild(hd);
  build(card);
  sheet.appendChild(card);
  sheet.style.display='flex';
 }
 function listRow(icon,label,hint,fn){
  var b=el('button');b.type='button';
  b.innerHTML=icon+'<span class="s2-lg">'+label+'</span>'+(hint?'<span class="s2-lh">'+hint+'</span>':'');
  b.addEventListener('click',function(ev){ev.preventDefault();ev.stopPropagation();try{fn()}catch(e){}});
  return b;
 }
 function openSearch(){
  sheetOpen('بحث',function(card){
   var q=document.createElement('input');q.className='s2-sr';q.type='search';q.placeholder='ابحث عن أداة أو أمر';
   var list=el('div');list.id='s2-list';
   var all=[];
   ITEMS.forEach(function(it){all.push({icon:it.icon,label:it.label,hint:'الشريط',run:it.run})});
   MT.forEach(function(t){all.push({icon:t.icon,label:t.label,hint:'أدوات',run:function(){armTool(t.id)}})});
   all.push({icon:I.solid,label:'مجسم',hint:'مود',run:function(){selSession=true;pickMode('o')}});
   all.push({icon:I.dot,label:'نقطة',hint:'مود',run:function(){selSession=true;pickMode('v')}});
   all.push({icon:I.edge,label:'ضلع',hint:'مود',run:function(){selSession=true;pickMode('e')}});
   all.push({icon:I.face,label:'وش',hint:'مود',run:function(){selSession=true;pickMode('f')}});
   SELACT.forEach(function(a){all.push({icon:a.icon,label:a.label,hint:'تحديد',run:function(){selAct(a.id)}})});
   all.push({icon:I.undo,label:'تراجع',hint:'أمر',run:doUndo});
   function draw(f){
    list.innerHTML='';
    var q2=(f||'').trim();
    all.filter(function(x){return !q2||x.label.indexOf(q2)>=0||x.hint.indexOf(q2)>=0}).forEach(function(x){
     list.appendChild(listRow(x.icon,x.label,x.hint,function(){sheetClose();x.run()}));
    });
    if(!list.children.length)list.appendChild(el('div','s2-cb','مفيش نتيجة'));
   }
   q.addEventListener('input',function(){draw(q.value)});
   card.appendChild(q);card.appendChild(list);
   draw('');
   setTimeout(function(){try{q.focus()}catch(e){}},60);
  });
 }
 // the shapes the app offers are the create step's own chips: they are in the page from the start, so
 // the list is read once while that step is still the one on screen, and the chips themselves are
 // clicked later, which keeps one implementation of "add a cube" inside the app
 var shapeList=null;
 function shapes(){
  if(shapeList)return shapeList;
  shapeList=[];
  var nodes=document.querySelectorAll('#ks-step button, #ks-chips button');
  [].forEach.call(nodes,function(g){
   var t=(g.textContent||'').trim();
   if(!t||t.indexOf('·')>=0||/\+$/.test(t)||t.length>12)return;
   if(!/[\u0600-\u06FF]/.test(t))return; // punctuation-only chips are not shapes
   shapeList.push({label:t,node:g});
  });
  return shapeList;
 }
 function openAdd(){
  ensureModel(function(){
   sheetOpen('إضافة',function(card){
    var list=el('div');list.id='s2-list';
    var n=0;
    shapes().forEach(function(s){
     n++;
     list.appendChild(listRow(I.add,s.label,'',function(){sheetClose();try{s.node.click()}catch(e){}}));
    });
    if(!n)list.appendChild(el('div','s2-cb','قائمة الإضافة مش جاهزة'));
    card.appendChild(list);
   });
  });
 }
 // every delete passes here first: red is the delete and nothing else, and nothing goes on one tap
 function askDelete(kind,name){
  var nm=name||'الوش';
  sheetOpen(kind==='object'?('تحذف '+nm+'؟'):'تحذف الوش؟',function(card){   var body=el('div','s2-cb',kind==='object'
    ?'هيتشال من المشهد، وكل اللي عليه هيشيل معاه. تقدر ترجعه بالتراجع بعد كده.'
    :'هيتشال من المجسم، والوش اللي جنبه هيفضل زي ما هو. تقدر ترجعه بالتراجع بعد كده.');
   var acts=el('div','s2-acts');
   var del=el('button','s2-del');del.type='button';del.innerHTML=I.trash+'<span>احذف</span>';
   var no=el('button','s2-no');no.type='button';no.textContent='إلغاء';
   del.addEventListener('click',function(ev){
    ev.preventDefault();ev.stopPropagation();sheetClose();
    try{
     if(kind==='face'){var a=api();if(a&&a.del)a.del('f')}
    }catch(e){try{console.warn('[kk-shell2] del',e)}catch(_){}}
    paint();
   });
   no.addEventListener('click',function(ev){ev.preventDefault();ev.stopPropagation();sheetClose()});
   acts.appendChild(del);acts.appendChild(no);
   card.appendChild(body);card.appendChild(acts);
  },true);
 }

 // ---- painting the shell against the app's own state ----
 function paint(){
  [].forEach.call(bar.children,function(b){
   var k=b.dataset.k,on=false;
   if(k==='select')on=selSession;
   else if(k==='bevel')on=(armed==='bevel');
   else if(k==='drag')on=(armed==='extrude');
   else if(k==='rotate')on=(armed==='rotate');
   if(b.classList.contains('on')!==on)b.classList.toggle('on',on);
  });
  rail.style.display=selSession?'flex':'none';
  var m=curMode();
  [].forEach.call(rail.children,function(b){
   var want=b.dataset.mode===m;
   if(b.classList.contains('on')!==want)b.classList.toggle('on',want);
  });
  if(!selSession&&panelTool&&panelTool!=='rotate')closePanel();
  rowNodes.forEach(function(r){try{if(r._sync&&document.activeElement!==r.querySelector('input.s2-pi'))r._sync()}catch(e){}});
 }

 // ---- the selected element's dimensions: a chip on the top left, two lines on the model ----
 function selObject(){
  try{
   if(window.__kkSelObj&&window.__kkSelObj.parent)return window.__kkSelObj;
  }catch(e){}
  return null;
 }
 function objName(o){
  try{
   var u=o.userData||{};
   return u.nm||u.shape||o.name||'العنصر';
  }catch(e){return 'العنصر'}
 }
 function canvasBox(){
  var c=document.getElementById('c');
  if(!c)return {W:window.innerWidth,H:window.innerHeight};
  var r=c.getBoundingClientRect();
  return {W:r.width||window.innerWidth,H:r.height||window.innerHeight};
 }
 function worldBox(o){
  if(!o||!window.THREE)return null;
  try{
   // the app keeps a drop shadow mesh and the shell keeps its own overlays inside the object; both
   // would widen the numbers, so only the body's own meshes are measured
   var b=new THREE.Box3(),tmp=new THREE.Box3(),any=false;
   o.updateWorldMatrix(true,true);
   o.traverse(function(m){
    if(!m.isMesh||!m.visible||m.userData.shadow||m.userData.s||!m.geometry)return;
    if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();
    var gb=m.geometry.boundingBox;if(!gb)return;
    tmp.copy(gb).applyMatrix4(m.matrixWorld);
    if(any)b.union(tmp);else{b.copy(tmp);any=true}
   });
   return any?b:null;
  }catch(e){return null}
 }
 function proj(v,cam,W,H){
  var p=v.clone().project(cam);
  return {x:(p.x*.5+.5)*W,y:(-p.y*.5+.5)*H,z:p.z};
 }
 function fmtM(v){return (Math.round(v*100)/100).toFixed(2)}
 function svgEl(tag,attrs){
  var e=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(var k in attrs)if(Object.prototype.hasOwnProperty.call(attrs,k))e.setAttribute(k,attrs[k]);
  return e;
 }
 function pill(x,y,text){
  var g=svgEl('g',{});
  var w=Math.max(34,text.length*6.4+14),h=17;
  g.appendChild(svgEl('rect',{x:(x-w/2).toFixed(1),y:(y-h/2).toFixed(1),width:w.toFixed(1),height:h,rx:8.5,class:'s2-pill'}));
  var t=svgEl('text',{x:x.toFixed(1),y:(y+0.5).toFixed(1),class:'s2-lb'});
  t.textContent=text;
  g.appendChild(t);
  return g;
 }
 function drawDims(){
  var o=selObject(),b=worldBox(o);
  var cam=null;try{cam=window.__kubeRender&&window.__kubeRender.camera}catch(e){}
  if(!b||!cam||!o){
   if(dims.style.display!=='none')dims.style.display='none';
   if(lines.style.display!=='none')lines.style.display='none';
   return false;
  }
  var mn=b.min,mx=b.max;
  var W=mx.x-mn.x,H=mx.y-mn.y,D=mx.z-mn.z;
  var sz=canvasBox();
  var cs=[];
  [[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]].forEach(function(k){
   var v=new THREE.Vector3(k[0]?mx.x:mn.x,k[1]?mx.y:mn.y,k[2]?mx.z:mn.z);
   var p=proj(v,cam,sz.W,sz.H);
   if(p&&isFinite(p.x)&&isFinite(p.y)&&p.z<1)cs.push(p);
  });
  if(cs.length<6){
   dims.style.display='none';lines.style.display='none';return false;
  }
  // the widest pair that reads as horizontal on screen, and the tallest that reads as vertical
  var wp=null,hp=null,wi=-1,hi=-1;
  for(var i=0;i<cs.length;i++)for(var j=i+1;j<cs.length;j++){
   var dx=Math.abs(cs[i].x-cs[j].x),dy=Math.abs(cs[i].y-cs[j].y);
   if(dx>1.5&&dy<dx*.55){var s=dx-dy*.4;if(s>wi){wi=s;wp=[cs[i],cs[j]]}}
   if(dy>1.5&&dx<dy*.55){var s2=dy-dx*.4;if(s2>hi){hi=s2;hp=[cs[i],cs[j]]}}
  }
  var key=objName(o)+'|'+fmtM(W)+'|'+fmtM(H)+'|'+fmtM(D);
  if(dims.style.display!=='flex')dims.style.display='flex';
  if(dims._key!==key){
   dims._key=key;
   dims.innerHTML='';
   var ico=el('span');ico.innerHTML=I.link;
   dims.appendChild(ico.firstChild);
   var dn=el('div','s2-dn');
   var dt=el('div','s2-dt',objName(o));
   var dd=el('div','s2-dd',fmtM(W)+' × '+fmtM(H)+' × '+fmtM(D)+' م');
   dn.appendChild(dt);dn.appendChild(dd);
   dims.appendChild(dn);
  }
  lines.innerHTML='';
  lines.setAttribute('viewBox','0 0 '+sz.W.toFixed(0)+' '+sz.H.toFixed(0));
  lines.style.display='block';
  if(wp){
   var y=Math.min(wp[0].y,wp[1].y)-20;
   // the chip owns the top left corner: the width line never rides over it
   var cb=0;try{cb=dims.getBoundingClientRect().bottom}catch(e){}
   if(cb&&y<cb+16)y=cb+16;
   var x1=Math.min(wp[0].x,wp[1].x),x2=Math.max(wp[0].x,wp[1].x);
   lines.appendChild(svgEl('path',{d:'M'+x1.toFixed(1)+' '+y.toFixed(1)+'H'+x2.toFixed(1),class:'s2-ln'}));
   lines.appendChild(svgEl('path',{d:'M'+x1.toFixed(1)+' '+(y-5).toFixed(1)+'v10M'+x2.toFixed(1)+' '+(y-5).toFixed(1)+'v10',class:'s2-tk'}));
   // the label sits past the middle so the tool panel on the left never covers the number
   lines.appendChild(pill(x1+(x2-x1)*0.62,y,fmtM(W)+' م'));
  }
  if(hp){
   var x=Math.min(hp[0].x,hp[1].x)+14;
   var y1=Math.min(hp[0].y,hp[1].y),y2=Math.max(hp[0].y,hp[1].y);
   lines.appendChild(svgEl('path',{d:'M'+x.toFixed(1)+' '+y1.toFixed(1)+'V'+y2.toFixed(1),class:'s2-ln'}));
   lines.appendChild(svgEl('path',{d:'M'+(x-5).toFixed(1)+' '+y1.toFixed(1)+'h10M'+(x-5).toFixed(1)+' '+y2.toFixed(1)+'h10',class:'s2-tk'}));
   lines.appendChild(pill(x,(y1+y2)/2,fmtM(H)+' م'));
  }
  return true;
 }

 // ---- mount ----
 function mount(){
  if(!document.getElementById('s2-bar')){
   document.documentElement.appendChild(bar);
   document.documentElement.appendChild(rail);
   document.documentElement.appendChild(undoB);
   left.appendChild(dims);
   left.appendChild(panel);
   document.documentElement.appendChild(left);
   document.documentElement.appendChild(sheet);
   document.documentElement.appendChild(lines);
   undoB.addEventListener('click',function(ev){ev.preventDefault();ev.stopPropagation();doUndo()});
  }
  if(!window.edApi){setTimeout(mount,300);return}
  try{shapes()}catch(e){}
  if(!window.__s2ready){
   window.__s2ready=1;
   paint();
   setInterval(function(){try{paint()}catch(e){}},400);
   setInterval(function(){try{drawDims()}catch(e){}},120);
  }
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);
 else mount();

 window.kkShell2={
  items:function(){return [].map.call(bar.children,function(b){return {id:b.dataset.k,label:(b.querySelector('span')||{}).textContent,on:b.classList.contains('on')}})},
  modes:function(){return [].map.call(rail.children,function(b){return {id:b.dataset.mode,label:(b.querySelector('span')||{}).textContent,on:b.classList.contains('on')}})},
  litMode:function(){var b=rail.querySelector('.s2-m.on');return b?b.dataset.mode:null},
  railShown:function(){return getComputedStyle(rail).display!=='none'},
  session:function(){return selSession},
  pick:function(id){var b=bar.querySelector('.s2-i[data-k="'+id+'"]');if(b){b.click();return true}return false},
  mode:function(id){pickMode(id)},
  tool:function(id){armTool(id)},
  armed:function(){return armed},
  undo:doUndo,
  sheet:function(){return {open:getComputedStyle(sheet).display!=='none',title:((sheet.querySelector('b')||{}).textContent||'')}},
  askDelete:askDelete,
  sheetClose:sheetClose,
  panel:function(){var r=panel.getBoundingClientRect();return {shown:getComputedStyle(panel).display!=='none',x:+r.x.toFixed(1),y:+r.y.toFixed(1),w:+r.width.toFixed(1),h:+r.height.toFixed(1),title:((panel.querySelector('b')||{}).textContent||'')}},
  panelRows:function(){return [].map.call(panel.querySelectorAll('.s2-pr'),function(r){return {label:((r.querySelector('span')||{}).textContent||''),value:((r.querySelector('input.s2-pi')||{}).value||'')}})},
  more:function(){var g=document.getElementById('s2-mgrid');return {open:!!g&&getComputedStyle(g).display==='grid',buttons:g?g.children.length:0}},
  toggleMore:function(){var m=panel.querySelector('.s2-more');if(m)m.click();return window.kkShell2.more()},
  dims:function(){return {shown:getComputedStyle(dims).display!=='none',text:(dims.textContent||'').trim(),lines:getComputedStyle(lines).display!=='none',marks:lines.children.length}},
  barRect:function(){var r=bar.getBoundingClientRect();return {x:+r.x.toFixed(1),y:+r.y.toFixed(1),w:+r.width.toFixed(1),h:+r.height.toFixed(1)}},
  railRect:function(){var r=rail.getBoundingClientRect();return {x:+r.x.toFixed(1),y:+r.y.toFixed(1),w:+r.width.toFixed(1),h:+r.height.toFixed(1)}},
  undoRect:function(){var r=undoB.getBoundingClientRect();return {x:+r.x.toFixed(1),y:+r.y.toFixed(1),w:+r.width.toFixed(1),h:+r.height.toFixed(1)}},
  dimsRect:function(){var r=dims.getBoundingClientRect();return {x:+r.x.toFixed(1),y:+r.y.toFixed(1),w:+r.width.toFixed(1),h:+r.height.toFixed(1)}},
  targets:function(){
   var small=[];
   [bar,rail,panel,left,sheet].forEach(function(root){
    [].forEach.call(root.querySelectorAll('button'),function(b){
     var r=b.getBoundingClientRect();
     if(r.width<44||r.height<44)small.push({t:(b.getAttribute('aria-label')||b.textContent||'').trim().slice(0,18),w:Math.round(r.width),h:Math.round(r.height)});
    });
   });
   return small;
  }
 };
})();
