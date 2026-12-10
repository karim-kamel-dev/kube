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
  'html{--s2-bg:#171B20;--s2-bg2:#262A32;--s2-bg3:#181A22;--s2-bg4:#282E37;--s2-ln:rgba(255,255,255,.09);',
  '  --s2-tx:#EDEFF3;--s2-tx2:#C3C9D2;--s2-tx3:#7E8794;--s2-pink:#F08CA4;--s2-pinkbg:rgba(240,140,164,.16);',
  '  --s2-pinkln:rgba(240,140,164,.55);--s2-red:#D6413A;--s2-font:"IBM Plex Sans Arabic",system-ui,sans-serif;',
  '  --s2-r12:12px;--s2-r14:14px;--s2-r16:16px;--s2-r20:20px;--s2-s4:4px;--s2-s8:8px;--s2-s12:12px;--s2-s16:16px;',
  '  --s2-f11:11px;--s2-f13:13px;--s2-f16:16px}',
'#kk-strip,#kk-box,#kk-selbar,#ks-bar,#ks-step,#rs-vm,#ku,#ed-bar{display:none!important}',
'#c{height:100%!important}',
/* ---- the bar ---- */
'#s2-bar{position:fixed!important;left:0!important;right:0!important;bottom:0!important;height:66px!important;z-index:88!important;',
'  display:flex!important;align-items:stretch;gap:var(--s2-s4);direction:rtl;box-sizing:border-box;margin:0;padding:0 var(--s2-s4);',
'  background:var(--s2-bg);border-top:1px solid var(--s2-ln);font-family:var(--s2-font)}',
'#s2-bar .s2-i{flex:1 1 0;min-width:44px;min-height:44px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:var(--s2-s4);',
'  background:transparent;border:0;border-radius:var(--s2-r14);color:var(--s2-tx3);padding:0;margin:var(--s2-s4) 0;',
'  font-family:var(--s2-font);-webkit-tap-highlight-color:transparent}',
'#s2-bar .s2-i svg{width:21px;height:21px;display:block}',
'#s2-bar .s2-i span{color:var(--s2-tx);font:600 var(--s2-f11)/1 var(--s2-font)}',
'#s2-bar .s2-i.cur{background:rgba(255,255,255,.07)!important}',
'#s2-bar .s2-i.on{background:var(--s2-pinkbg)!important}',
'#s2-bar .s2-i.on svg{color:var(--s2-pink)!important}',
'#s2-bar .s2-i.on span{color:var(--s2-tx)!important}',
'#s2-bar .s2-i:active{transform:scale(.96)}',
/* ---- the mode rail, standing on the right ---- */
'#s2-rail{position:fixed!important;right:var(--s2-s4)!important;bottom:76px!important;z-index:87!important;display:none;flex-direction:column;gap:var(--s2-s4);',
'  width:66px;padding:var(--s2-s4);box-sizing:border-box;background:var(--s2-bg4);border:1px solid var(--s2-ln);border-radius:var(--s2-r20);',
'  box-shadow:0 8px 24px rgba(0,0,0,.45);font-family:var(--s2-font)}',
'#s2-rail .s2-m{width:52px;min-height:52px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:var(--s2-s4);',
'  background:transparent;border:0;border-radius:var(--s2-r14);color:var(--s2-tx3);padding:0;margin:0;font-family:var(--s2-font)}',
'#s2-rail .s2-m svg{width:22px;height:22px;display:block}',
'#s2-rail .s2-m span{font:600 var(--s2-f11)/1 var(--s2-font);color:var(--s2-tx)}',
'#s2-rail .s2-m.on{background:var(--s2-pinkbg)!important}',
'#s2-rail .s2-m.on svg{color:var(--s2-pink)!important}',
'#s2-rail .s2-m.on span{color:var(--s2-tx)!important}',
'#s2-rail .s2-m:active{transform:scale(.96)}',
/* ---- undo, floating on the left above the bar ---- */
'#s2-undo{position:fixed!important;left:var(--s2-s8)!important;bottom:76px!important;width:44px;height:44px;z-index:87!important;display:flex;',
'  align-items:center;justify-content:center;border-radius:50%;background:var(--s2-bg4);border:1px solid var(--s2-ln);',
'  color:var(--s2-tx2);padding:0;margin:0;box-shadow:0 6px 18px rgba(0,0,0,.45)}',
'#s2-undo svg{width:20px;height:20px;display:block}',
'#s2-undo:active{transform:scale(.94)}',
'#rs-fps{position:fixed!important;left:var(--s2-s8)!important;bottom:126px!important;top:auto!important;right:auto!important;',
'  margin:0!important;padding:0!important;background:transparent!important;border:0!important;box-shadow:none!important;',
'  font:600 var(--s2-f11)/1 var(--s2-font)!important;color:var(--s2-tx3)!important;letter-spacing:0!important;z-index:85!important;pointer-events:none!important}',
/* ---- the left column: the dimensions chip, then the tool panel ---- */
'#s2-left{position:fixed!important;left:var(--s2-s8)!important;top:104px!important;width:156px;z-index:86!important;display:flex;flex-direction:column;gap:var(--s2-s8);direction:rtl;font-family:var(--s2-font)}',
'#s2-dims{display:none;align-items:center;gap:var(--s2-s8);box-sizing:border-box;background:var(--s2-bg3);border:1px solid var(--s2-ln);',
'  border-radius:var(--s2-r14);padding:var(--s2-s8) var(--s2-s12);min-height:44px;width:100%}',
'#s2-dims svg{width:15px;height:15px;flex:0 0 auto;color:var(--s2-pink)}',
'#s2-dims .s2-dn{min-width:0}',
'#s2-dims .s2-dt{font:700 var(--s2-f13)/1.25 var(--s2-font);color:var(--s2-tx);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'#s2-dims .s2-dd{font:600 var(--s2-f11)/1.3 var(--s2-font);color:var(--s2-tx3);direction:ltr;margin-top:2px;white-space:nowrap}',
'#s2-panel{display:none;flex-direction:column;box-sizing:border-box;background:var(--s2-bg2);border:1px solid var(--s2-ln);border-radius:var(--s2-r16);',
'  padding:var(--s2-s8);box-shadow:0 12px 34px rgba(0,0,0,.6);max-height:calc(100vh - 296px);overflow:hidden;font-family:var(--s2-font)}',
'#s2-panel .s2-bd{overflow-y:auto;overflow-x:hidden;min-height:0;flex:1 1 auto}',
'#s2-panel .s2-bd::-webkit-scrollbar{width:0}',
'#s2-panel::-webkit-scrollbar{width:0}',
'#s2-panel .s2-hd{display:flex;align-items:center;justify-content:space-between;gap:var(--s2-s8);min-height:44px;margin-bottom:var(--s2-s4)}',
'#s2-panel .s2-hd b{font:700 var(--s2-f16)/1.15 var(--s2-font);color:var(--s2-tx)}',
'#s2-panel .s2-x{width:44px;height:44px;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.06);',
'  border:1px solid var(--s2-ln);border-radius:var(--s2-r12);color:var(--s2-tx3);padding:0;margin:0}',
'#s2-panel .s2-x svg{width:15px;height:15px;display:block}',
'#s2-panel .s2-pr{margin-top:var(--s2-s8)}',
'#s2-panel .s2-pl{display:flex;align-items:center;gap:var(--s2-s8);direction:rtl;height:20px}',
'#s2-panel .s2-pl span{font:600 var(--s2-f11)/1 var(--s2-font);color:var(--s2-tx2);white-space:nowrap}',
'#s2-panel .s2-pn{display:flex;align-items:center;gap:var(--s2-s4);margin-top:var(--s2-s4);direction:ltr}',
'#s2-panel .s2-pn button{width:44px;height:44px;flex:0 0 auto;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.06);',
'  border:1px solid var(--s2-ln);border-radius:var(--s2-r12);color:var(--s2-tx2);font:600 17px/1 var(--s2-font);padding:0;margin:0}',
'#s2-panel .s2-pn button svg{width:15px;height:15px;display:block}',
'#s2-panel .s2-pn button:active{transform:scale(.95)}',
'#s2-panel .s2-pi{flex:1 1 auto;min-width:0;height:44px;box-sizing:border-box;border-radius:var(--s2-r12);background:rgba(255,255,255,.06);',
'  border:1px solid var(--s2-pinkln);color:var(--s2-tx);font:600 var(--s2-f13)/1 var(--s2-font);text-align:center;direction:ltr;padding:0 var(--s2-s4);margin:0}',
'#s2-panel .s2-pi::placeholder{color:var(--s2-tx3);font-weight:600}',
'#s2-panel .s2-more{width:100%;min-height:44px;display:flex;align-items:center;justify-content:space-between;gap:var(--s2-s8);margin-top:var(--s2-s4);',
'  background:transparent;border:0;border-top:1px solid var(--s2-ln);color:var(--s2-tx2);font:600 var(--s2-f13)/1 var(--s2-font);padding:0 var(--s2-s4)}',
'#s2-panel .s2-more svg{width:15px;height:15px;transition:transform .15s}',
'#s2-panel .s2-more.open svg{transform:rotate(180deg)}',
'#s2-panel .s2-hint{flex:0 0 auto;font:600 var(--s2-f11)/1.5 var(--s2-font);color:var(--s2-tx3);text-align:center;',
'  padding:var(--s2-s4) 0 0}',
'#s2-mgrid{display:none;grid-template-columns:repeat(4,1fr);gap:var(--s2-s4);margin-top:var(--s2-s8)}',
'#s2-mgrid button{min-height:48px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;background:rgba(255,255,255,.06);',
'  border:1px solid var(--s2-ln);border-radius:var(--s2-r12);color:var(--s2-tx2);padding:2px;margin:0;font:600 var(--s2-f11)/1.1 var(--s2-font)}',
'#s2-mgrid button svg{width:18px;height:18px;display:block}',
'#s2-mgrid button.on{background:var(--s2-pinkbg)!important;border-color:var(--s2-pinkln)!important;color:var(--s2-pink)!important}',
'#s2-mgrid button.on span{color:var(--s2-tx)!important}',
'#s2-vgrid button.on{background:var(--s2-pinkbg)!important;border-color:var(--s2-pinkln)!important;color:var(--s2-pink)!important}',
'#s2-vgrid button span{color:var(--s2-tx2)!important;font:600 var(--s2-f11)/1.1 var(--s2-font)}',
'#s2-vgrid button.on span{color:var(--s2-tx)!important}',
'#s2-vgrid button svg{width:18px;height:18px;display:block;stroke:currentColor!important;fill:none!important}',
'#s2-vgrid button.on svg{stroke:var(--s2-pink)!important}',
'#s2-vgrid button.on span{color:var(--s2-tx)}',
'#s2-mgrid button span{color:var(--s2-tx2)!important}',
'#s2-panel .s2-gt{display:block;margin:var(--s2-s8) 0 0;font:700 var(--s2-f11)/1.4 var(--s2-font);color:var(--s2-tx3)}',
/* ---- range: pink on the filled side, thin track ---- */
'#s2-panel input[type=range]{flex:1 1 auto;min-width:0;height:20px;margin:0;padding:0;background:transparent;direction:rtl;-webkit-appearance:none;appearance:none}',
'#s2-panel input[type=range]::-webkit-slider-runnable-track{height:3px;border-radius:2px;',
'  background:linear-gradient(to left,var(--s2-pink) var(--p,50%),rgba(255,255,255,.14) var(--p,50%))}',
'#s2-panel input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:15px;height:15px;border-radius:50%;background:var(--s2-pink);',
'  border:0;margin-top:-6px;box-shadow:0 0 0 3px rgba(240,140,164,.18)}',
'#s2-panel input[type=range]::-moz-range-track{height:3px;border-radius:2px;background:rgba(255,255,255,.14)}',
'#s2-panel input[type=range]::-moz-range-thumb{width:15px;height:15px;border:0;border-radius:50%;background:var(--s2-pink)}',
/* ---- sheets: search, add, and the delete confirmation ---- */
'#s2-sheet{position:fixed!important;inset:0;z-index:120!important;display:none;align-items:flex-end;justify-content:center;',
'  background:rgba(0,0,0,.55);padding:var(--s2-s8);box-sizing:border-box;direction:rtl;font-family:var(--s2-font)}',
'#s2-sheet .s2-card{width:100%;max-height:70vh;overflow:auto;box-sizing:border-box;background:var(--s2-bg2);border:1px solid var(--s2-ln);',
'  border-radius:var(--s2-r16);padding:var(--s2-s12);box-shadow:0 -10px 40px rgba(0,0,0,.6)}',
'#s2-sheet .s2-ch{display:flex;align-items:center;justify-content:space-between;gap:var(--s2-s8);margin-bottom:var(--s2-s8)}',
'#s2-sheet .s2-ch b{font:700 var(--s2-f16)/1.2 var(--s2-font);color:var(--s2-tx)}',
'#s2-sheet .s2-cx{width:44px;height:44px;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.06);',
'  border:1px solid var(--s2-ln);border-radius:var(--s2-r12);color:var(--s2-tx3);padding:0;margin:0}',
'#s2-sheet .s2-cx svg{width:15px;height:15px;display:block}',
'#s2-sheet .s2-sr{width:100%;height:44px;box-sizing:border-box;border-radius:var(--s2-r12);background:rgba(255,255,255,.06);border:1px solid var(--s2-ln);',
'  color:var(--s2-tx);font:600 var(--s2-f13)/1 var(--s2-font);padding:0 var(--s2-s12);direction:rtl;margin:0 0 var(--s2-s8)}',
'#s2-sheet .s2-sr::placeholder{color:var(--s2-tx3)}',
'#s2-list{display:flex;flex-direction:column;gap:var(--s2-s4)}',
'#s2-list button{min-height:44px;display:flex;align-items:center;gap:var(--s2-s12);background:rgba(255,255,255,.06);border:1px solid var(--s2-ln);',
'  border-radius:var(--s2-r12);color:var(--s2-tx);font:600 var(--s2-f13)/1 var(--s2-font);padding:0 var(--s2-s12);margin:0;text-align:right}',
'#s2-list button svg{width:18px;height:18px;color:var(--s2-tx3);flex:0 0 auto}',
'#s2-list button .s2-lg{flex:1 1 auto}',
'#s2-list button .s2-lh{font:600 var(--s2-f11)/1 var(--s2-font);color:var(--s2-tx3)}',
'#s2-sheet .s2-cb{font:600 var(--s2-f13)/1.55 var(--s2-font);color:var(--s2-tx2);margin:2px 0 var(--s2-s12)}',
'#s2-sheet .s2-acts{display:flex;gap:var(--s2-s8)}',
'#s2-sheet .s2-acts button{flex:1 1 0;height:48px;display:flex;align-items:center;justify-content:center;gap:var(--s2-s8);border-radius:var(--s2-r14);',
'  font:700 var(--s2-f13)/1 var(--s2-font);padding:0;margin:0;border:1px solid transparent}',
'#s2-sheet .s2-del{background:var(--s2-red);color:#fff}',
'#s2-sheet .s2-del svg{width:17px;height:17px}',
'#s2-sheet .s2-no{background:rgba(255,255,255,.08);border-color:var(--s2-ln);color:var(--s2-tx)}',
/* ---- the dimension lines, drawn over the canvas ---- */
'#s2-lines{position:fixed!important;inset:0;z-index:60!important;pointer-events:none;display:none}',
'#s2-lines .s2-ln{stroke:var(--s2-pink);stroke-width:1.4;fill:none;opacity:.95}',
'#s2-lines .s2-tk{stroke:var(--s2-pink);stroke-width:1.4;opacity:.95}',
'#s2-lines .s2-pill{fill:var(--s2-bg3);stroke:rgba(240,140,164,.45);stroke-width:1}',
'#s2-lines .s2-lb{fill:var(--s2-tx);font:700 var(--s2-f11) var(--s2-font);text-anchor:middle;dominant-baseline:middle;direction:rtl}'
 ].join('\n');
 var st=document.createElement('style');st.id='s2-css';st.textContent=CSS;document.head.appendChild(st);

 // ---- icons: Lucide, inline, one stroke weight, no CDN and no emoji ----
 var LU={'rotate-cw':'<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" /> <path d="M21 3v5h-5" />','refresh-cw':'<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" /> <path d="M21 3v5h-5" /> <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" /> <path d="M8 16H3v5" />','globe':'<circle cx="12" cy="12" r="10" /> <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" /> <path d="M2 12h20" />','map-pin':'<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" /> <circle cx="12" cy="10" r="3" />','grid-2x2':'<rect width="18" height="18" x="3" y="3" rx="2" /> <path d="M3 12h18" /> <path d="M12 3v18" />',palette:'<circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />  <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />  <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />  <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />  <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" />',aperture:'<circle cx="12" cy="12" r="10" />  <path d="m14.31 8 5.74 9.94" />  <path d="M9.69 8h11.48" />  <path d="m7.38 12 5.74-9.94" />  <path d="M9.69 16 3.95 6.06" />  <path d="M14.31 16H2.83" />  <path d="m16.62 12-5.74 9.94" />',
  'arrow-up-down':'<path d="m21 16-4 4-4-4" /> <path d="M17 20V4" /> <path d="m3 8 4-4 4 4" /> <path d="M7 4v16" />',
  'arrow-up-right':'<path d="M7 7h10v10" /> <path d="M7 17 17 7" />',
  'box':'<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" /> <path d="m3.3 7 8.7 5 8.7-5" /> <path d="M12 22V12" />',
  'chevron-down':'<path d="m6 9 6 6 6-6" />',
  'circle':'<circle cx="12" cy="12" r="10" />',
  'circle-dashed':'<path d="M10.1 2.182a10 10 0 0 1 3.8 0" /> <path d="M13.9 21.818a10 10 0 0 1-3.8 0" /> <path d="M17.609 3.721a10 10 0 0 1 2.69 2.7" /> <path d="M2.182 13.9a10 10 0 0 1 0-3.8" /> <path d="M20.279 17.609a10 10 0 0 1-2.7 2.69" /> <path d="M21.818 10.1a10 10 0 0 1 0 3.8" /> <path d="M3.721 6.391a10 10 0 0 1 2.7-2.69" /> <path d="M6.391 20.279a10 10 0 0 1-2.69-2.7" />',
  'circle-dot':'<circle cx="12" cy="12" r="10" /> <circle cx="12" cy="12" r="1" />',
  'circle-off':'<path d="m2 2 20 20" /> <path d="M8.35 2.69A10 10 0 0 1 21.3 15.65" /> <path d="M19.08 19.08A10 10 0 1 1 4.92 4.92" />',
  'circle-plus':'<circle cx="12" cy="12" r="10" /> <path d="M8 12h8" /> <path d="M12 8v8" />',
  'copy':'<rect width="14" height="14" x="8" y="8" rx="2" ry="2" /> <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />',
  'eraser':'<path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21" /> <path d="M22 21H7" /> <path d="m5 11 9 9" />',
  'flip-horizontal':'<path d="M8 3H5a2 2 0 0 0-2 2v14c0 1.1.9 2 2 2h3" /> <path d="M16 3h3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-3" /> <path d="M12 20v2" /> <path d="M12 14v2" /> <path d="M12 8v2" /> <path d="M12 2v2" />',
  'git-commit-horizontal':'<circle cx="12" cy="12" r="3" /> <line x1="3" x2="9" y1="12" y2="12" /> <line x1="15" x2="21" y1="12" y2="12" />',
  'grid-3x3':'<rect width="18" height="18" x="3" y="3" rx="2" /> <path d="M3 9h18" /> <path d="M3 15h18" /> <path d="M9 3v18" /> <path d="M15 3v18" />',
  'layers':'<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z" /> <path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65" /> <path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65" />',
  'link':'<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /> <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />',
  'minus':'<path d="M5 12h14" />',
  'mouse-pointer-2':'<path d="M4.037 4.688a.495.495 0 0 1 .651-.651l16 6.5a.5.5 0 0 1-.063.947l-6.124 1.58a2 2 0 0 0-1.438 1.435l-1.579 6.126a.5.5 0 0 1-.947.063z" />',
  'move':'<path d="M12 2v20" /> <path d="m15 19-3 3-3-3" /> <path d="m19 9 3 3-3 3" /> <path d="M2 12h20" /> <path d="m5 9-3 3 3 3" /> <path d="m9 5 3-3 3 3" />',
  'move-up':'<path d="M8 6L12 2L16 6" /> <path d="M12 2V22" />',
  'move-up-right':'<path d="M13 5H19V11" /> <path d="M19 5L5 19" />',
  'octagon':'<path d="M2.586 16.726A2 2 0 0 1 2 15.312V8.688a2 2 0 0 1 .586-1.414l4.688-4.688A2 2 0 0 1 8.688 2h6.624a2 2 0 0 1 1.414.586l4.688 4.688A2 2 0 0 1 22 8.688v6.624a2 2 0 0 1-.586 1.414l-4.688 4.688a2 2 0 0 1-1.414.586H8.688a2 2 0 0 1-1.414-.586z" />',
  'orbit':'<circle cx="12" cy="12" r="3" /> <circle cx="19" cy="5" r="2" /> <circle cx="5" cy="19" r="2" /> <path d="M10.4 21.9a10 10 0 0 0 9.941-15.416" /> <path d="M13.5 2.1a10 10 0 0 0-9.841 15.416" />',
  'plus':'<path d="M5 12h14" /> <path d="M12 5v14" />',
  'ruler':'<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z" /> <path d="m14.5 12.5 2-2" /> <path d="m11.5 9.5 2-2" /> <path d="m8.5 6.5 2-2" /> <path d="m17.5 15.5 2-2" />',
  'scaling':'<path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /> <path d="M14 15H9v-5" /> <path d="M16 3h5v5" /> <path d="M21 3 9 15" />',
  'scan':'<path d="M3 7V5a2 2 0 0 1 2-2h2" /> <path d="M17 3h2a2 2 0 0 1 2 2v2" /> <path d="M21 17v2a2 2 0 0 1-2 2h-2" /> <path d="M7 21H5a2 2 0 0 1-2-2v-2" />',
  'search':'<circle cx="11" cy="11" r="8" /> <path d="m21 21-4.3-4.3" />',
  'square':'<rect width="18" height="18" x="3" y="3" rx="2" />',
  'square-dashed':'<path d="M5 3a2 2 0 0 0-2 2" /> <path d="M19 3a2 2 0 0 1 2 2" /> <path d="M21 19a2 2 0 0 1-2 2" /> <path d="M5 21a2 2 0 0 1-2-2" /> <path d="M9 3h1" /> <path d="M9 21h1" /> <path d="M14 3h1" /> <path d="M14 21h1" /> <path d="M3 9v1" /> <path d="M21 9v1" /> <path d="M3 14v1" /> <path d="M21 14v1" />',
  'square-x':'<rect width="18" height="18" x="3" y="3" rx="2" ry="2" /> <path d="m15 9-6 6" /> <path d="m9 9 6 6" />',
  'trash-2':'<path d="M3 6h18" /> <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /> <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" /> <line x1="10" x2="10" y1="11" y2="17" /> <line x1="14" x2="14" y1="11" y2="17" />',
  'triangle':'<path d="M13.73 4a2 2 0 0 0-3.46 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />',
  'undo-2':'<path d="M9 14 4 9l5-5" /> <path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11" />',
  'user':'<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /> <circle cx="12" cy="7" r="4" />',
  'x':'<path d="M18 6 6 18" /> <path d="m6 6 12 12" />',
 };
 function sv(name){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'+(LU[name]||'')+'</svg>'}
 var I={
  search:sv('search'),
  add:sv('plus'),
  bevel:sv('octagon'),
  measure:sv('scaling'),
  rotate:sv('orbit'),
  drag:sv('move-up-right'),
  select:sv('mouse-pointer-2'),
  undo:sv('undo-2'),
  close:sv('x'),
  minus:sv('minus'),
  plus:sv('plus'),
  chev:sv('chevron-down'),
  link:sv('link'),
  trash:sv('trash-2'),
  dot:sv('circle-dot'),
  edge:sv('minus'),
  face:sv('square'),
  solid:sv('box'),
  extrude:sv('move-up'),
  inset:sv('square-dashed'),
  loopcut:sv('git-commit-horizontal'),
  subdivide:sv('grid-2x2'),
  dissolve:sv('eraser'),
  delface:sv('square-x'),
  merge:sv('circle-dot'),
  crease:sv('triangle'),
  free:sv('move'),
  box:sv('scan'),
  circle:sv('circle-dashed'),
  lk:sv('link'),
  inv:sv('copy'),
  normals:sv('arrow-up-down'),
  flip:sv('flip-horizontal'),
  sharp:sv('triangle'),
  seam:sv('minus'),
  grid:sv('grid-3x3'),
  sub:sv('circle-off'),
  addb:sv('circle-plus'),
  layers:sv('layers'),
  person:sv('user'),
  ruler:sv('ruler'),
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
  [bar,rail,undoB,left,sheet,dispChip,tfChip,refBox].filter(Boolean).forEach(function(n){n.addEventListener(ev,function(e){e.stopPropagation()},false)});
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
 // ---- the display chip: four view modes, wireframe through md-view.js ----
 var dispChip=el('div');dispChip.id='s2-disp';
 var DISPMODES=['رمادي','ملوّن','رندر','واير فريم'];
 var DISPICON={'رمادي':'square','ملوّن':'palette','رندر':'aperture','واير فريم':'grid-3x3'};
 function vwApi(){try{return window.vwApi||null}catch(e){return null}}
 var dispReal=[];
 function paintDisp(){
  if(!dispChip.children.length)return;
  var vw=vwApi(),onWire=!!(vw&&vw.mode==='wire');
  [].forEach.call(dispChip.children,function(c2,i){
   var lb=DISPMODES[i],on;
   if(lb==='واير فريم')on=onWire;
   else on=!onWire&&dispReal[i]&&dispReal[i].classList.contains('on');
   c2.style.setProperty('background',on?'var(--s2-pinkbg)':'transparent','important');
   c2.style.setProperty('border-color',on?'var(--s2-pinkln)':'transparent','important');
   c2.style.setProperty('color',on?'var(--s2-pink)':'var(--s2-tx2)','important');
  });
 }
 function chipButton(lb,icon,onClick){
  var b2=el('button');b2.type='button';b2.dataset.k=lb;
  b2.innerHTML=sv(icon);b2.setAttribute('aria-label',lb);b2.title=lb;
  var S2=function(n,v){b2.style.setProperty(n,v,'important')};
  S2('width','44px');S2('height','44px');S2('display','flex');S2('align-items','center');S2('justify-content','center');
  S2('padding','0');S2('margin','0');S2('box-sizing','border-box');S2('background','transparent');
  S2('border','1px solid transparent');S2('border-radius','var(--s2-r12)');S2('color','var(--s2-tx2)');S2('box-shadow','none');
  var g=b2.querySelector('svg');if(g){g.style.setProperty('width','20px','important');g.style.setProperty('height','20px','important');g.style.setProperty('display','block','important');g.style.setProperty('stroke','currentColor','important')}
  b2.addEventListener('click',onClick);
  return b2;
 }
 function chipBox(node,pos){
  var S=function(n,v){node.style.setProperty(n,v,'important')};
  S('position','fixed');S('left','auto');S('right','auto');S('top','auto');S('bottom','auto');
  if(pos.top)S('top',pos.top);if(pos.bottom)S('bottom',pos.bottom);if(pos.left)S('left',pos.left);if(pos.right)S('right',pos.right);
  S('display','flex');S('flex-direction','row');S('gap','2px');S('padding','2px');S('box-sizing','border-box');
  S('width','auto');S('height','auto');S('background','var(--s2-bg2)');S('border','1px solid var(--s2-ln)');
  S('border-radius','var(--s2-r14)');S('box-shadow','0 8px 22px rgba(0,0,0,.45)');S('z-index','86');S('font-family','var(--s2-font)');
 }
 chipBox(dispChip,{top:'104px',right:'8px'});
 document.body.appendChild(dispChip);

 // ---- the transform chip: the gizmo trio, then the global/local pair ----
 var tfChip=el('div');tfChip.id='s2-tf';
 chipBox(tfChip,{bottom:'146px',left:'8px'});
 document.body.appendChild(tfChip);

 // ---- refresh, floating next to undo ----
 var refB=chipButton('تحديث الصورة','refresh-cw',function(ev){ev.preventDefault();ev.stopPropagation();
  var vm=document.getElementById('rs-vm');
  var rb=vm?[].slice.call(vm.querySelectorAll('button')).filter(function(vb){
   return /تحديث الصورة/.test((vb.getAttribute('aria-label')||vb.title||''))})[0]:null;
  try{rb&&rb.click()}catch(e){}});
 var refBox=el('div');refBox.id='s2-ref';
 chipBox(refBox,{bottom:'76px',left:'60px'});
 refBox.appendChild(refB);
 document.body.appendChild(refBox);

 (function bootVM(){
  var tries=0;
  var go=function(){
   var vm=document.getElementById('rs-vm');
   if(!vm||!vm.querySelector('button')){if(++tries<80)setTimeout(go,250);return}
   var all=[].slice.call(vm.querySelectorAll('button'));
   var by=function(name){return all.filter(function(vb){return (vb.getAttribute('aria-label')||vb.title||'').trim()===name})[0]||null};
   // display chip
   dispReal=['رمادي','ملوّن','رندر'].map(by);
   DISPMODES.forEach(function(lb){
    var b2=chipButton(lb,DISPICON[lb],function(ev){
     ev.preventDefault();ev.stopPropagation();
     var vw=vwApi();
     if(lb==='واير فريم'){try{if(vw)vw.apply(vw.mode==='wire'?'solid':'wire')}catch(e){}
      try{var kr=window.__kubeRender;if(kr&&kr.requestDraw)kr.requestDraw()}catch(e){}}
     else{
      try{if(vw&&vw.mode==='wire')vw.apply('solid')}catch(e){}
      try{var kr2=window.__kubeRender;if(kr2&&kr2.requestDraw)kr2.requestDraw()}catch(e){}
      var k=DISPMODES.indexOf(lb);
      try{dispReal[k]&&dispReal[k].click()}catch(e){}
     }
     setTimeout(paintDisp,140);
    });
    dispChip.appendChild(b2);
   });
   paintDisp();setInterval(paintDisp,900);
   // transform chip: نقل / تدوير / تحجيم
   ['نقل','تدوير','تحجيم'].forEach(function(lb){
    var real=by(lb);
    var b2=chipButton(lb,lb==='نقل'?'move':(lb==='تدوير'?'rotate-cw':'scaling'),function(ev){
     ev.preventDefault();ev.stopPropagation();
     try{real&&real.click()}catch(e){}
     setTimeout(paintTF,140);
    });
    tfChip.appendChild(b2);
   });
   // the global/local pair, one button that shows where you are
   var spaceB=chipButton('عام','globe',function(ev){
    ev.preventDefault();ev.stopPropagation();
    var cur=by('عام').classList.contains('on')?by('محلي'):by('عام');
    try{cur&&cur.click()}catch(e){}
    setTimeout(paintTF,140);
   });
   spaceB.dataset.space='1';
   tfChip.appendChild(spaceB);
   function paintTF(){
    [].forEach.call(tfChip.children,function(c2,i){
     var on=false;
     if(i<3){var r2=by(['نقل','تدوير','تحجيم'][i]);on=!!(r2&&r2.classList.contains('on'))}
     else{on=true}
     c2.style.setProperty('background',on&&i<3?'var(--s2-pinkbg)':'transparent','important');
     c2.style.setProperty('border-color',on&&i<3?'var(--s2-pinkln)':'transparent','important');
     c2.style.setProperty('color',i<3?(on?'var(--s2-pink)':'var(--s2-tx2)'):'var(--s2-tx)','important');
     if(i===3){
      var loc=by('محلي')&&by('محلي').classList.contains('on');
      c2.innerHTML=sv(loc?'map-pin':'globe')+'<span style="font:600 var(--s2-f11)/1 var(--s2-font);margin-inline-start:2px">'+(loc?'محلي':'عام')+'</span>';
      c2.style.setProperty('width','auto','important');
      c2.style.setProperty('padding','0 8px','important');
     }
    });
   }
   paintTF();setInterval(paintTF,900);
  };
  go();
 })();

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
  var bd=el('div','s2-bd');
  rowsFor(id).forEach(function(p){var r=paramRow(p);rowNodes.push(r);bd.appendChild(r)});
  if(id==='extrude'){
   var vmX=document.getElementById('rs-vm');
   var xb=vmX?[].slice.call(vmX.querySelectorAll('button')).filter(function(vb){
    return /وش خارجي/.test((vb.getAttribute('aria-label')||vb.title||''))})[0]:null;
   if(xb){
    var xr=el('button','s2-pn');
    xr.style.cssText='width:100%;height:44px;border-radius:var(--s2-r12);margin-top:var(--s2-s4);'+
      'background:rgba(255,255,255,.06);border:1px solid var(--s2-ln);color:var(--s2-tx2);'+
      'font:600 var(--s2-f13)/1 var(--s2-font);padding:0';
    xr.textContent='وش خارجي';
    xr.addEventListener('click',function(ev){ev.preventDefault();ev.stopPropagation();try{xb.click()}catch(e){}});
    bd.appendChild(xr);
   }
  }
  if(id==='delface'){
   var delRow=el('button','s2-pn');
   delRow.style.cssText='width:100%;height:44px;border-radius:12px;background:rgba(229,72,77,.14);border:1px solid rgba(229,72,77,.45);color:#E5484D;font:700 12px/1 system-ui,sans-serif;margin-top:8px';
   delRow.textContent='حذف الوش المحدد';
   delRow.addEventListener('click',function(ev){ev.preventDefault();ev.stopPropagation();askDelete('face')});
   bd.appendChild(delRow);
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
  bd.appendChild(more);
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
  bd.appendChild(grid);
  panel.appendChild(bd);
  var hint=el('div','s2-hint',hintFor(id));
  panel.appendChild(hint);
  panel.style.display='flex';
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
   var vmE=document.getElementById('rs-vm');
   var eb=vmE?[].slice.call(vmE.querySelectorAll('button')).filter(function(vb){
    return /تعديل الشبكة/.test((vb.getAttribute('aria-label')||vb.title||''))})[0]:null;
   if(eb){
    var ebt=el('button');ebt.type='button';ebt.setAttribute('aria-label','تعديل الشبكة');ebt.title='تعديل الشبكة';
    ebt.innerHTML=sv('grid-2x2');
    ebt.style.cssText='flex:0 0 auto;width:44px;height:44px;display:flex;align-items:center;justify-content:center;'+
      'padding:0;margin:0;background:rgba(255,255,255,.06);border:1px solid var(--s2-ln);border-radius:var(--s2-r12);'+
      'color:var(--s2-tx2)';
    var g2=ebt.querySelector('svg');if(g2){g2.style.width='18px';g2.style.height='18px';g2.style.display='block'}
    ebt.addEventListener('click',function(ev){ev.preventDefault();ev.stopPropagation();
     try{eb.click()}catch(e){}
     setTimeout(function(){ebt.style.color=eb.classList.contains('on')?'var(--s2-pink)':'var(--s2-tx2)'},120)});
    dims.appendChild(ebt);
   }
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
