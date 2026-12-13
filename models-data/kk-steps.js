/* kk-steps: the bottom of the phone, rebuilt as two rows and a card.

   What the shell did before: a 58 px tab bar, a 44 px grab bar above it that showed the
   environment name and an undo/chevron, and a sheet that slid up in three heights carrying a
   3-column grid of items and, sometimes, a whole floating panel adopted into it.

   What it is now:
     - the tab bar is the selector: the same tool tabs, moved into a 56 px strip that is always
       there, with undo and redo fixed at its right end and layers fixed at its left end;
     - above it, one 56 px row that holds the next step only: the items of the tool that is
       open, as chips in one scrolling row. While the mesh edit tools are on, that row is the
       mesh strip (kk-toolstrip), which already is the step;
     - a panel that the app opens for a step (layers, materials, a character) comes up as a
       card that sticks above the two rows instead of a sheet that swallows half the screen;
     - no grab bar, no three snap heights, no auto-open of the first item.

   Nothing here re-implements a tool. Every chip and every tab is the app's own button, clicked
   where it sits: md-shell's grid buttons keep their handlers, so a step that worked before works
   now. */
(function(){
 if(window.__kkSteps)return; window.__kkSteps=1;

 var BAR=56, STEP=56, GAP=2;

 var CSS=[
  /* the sheet and its grab bar are gone; the panels themselves live on, in the card */
  /* the sheet is taken off-screen rather than display:none: the app only builds a panel (materials
     especially) as part of opening its own sheet, so hiding the sheet outright left the panel I
     mirror empty. Off-screen with visibility:hidden keeps it laid out and buildable. */
  '#rs-sheet{position:fixed!important;left:-10000px!important;top:0!important;right:auto!important;',
  '  bottom:auto!important;width:366px!important;max-width:366px!important;visibility:hidden!important;',
  '  pointer-events:none!important;z-index:-1!important}',
  '#rs-grab,#rs-fab,#rs-chev{display:none!important}',
  /* the top bar's «رجوع» arrow is hidden on purpose, not by oversight. Its handler is
     location.href='./', the site root is index.html, and index.html does nothing but
     location.replace('ready-room-v2.html'+location.search+location.hash). So the arrow left the
     room and landed straight back in it, with a full reload that threw the scene away - he tapped
     it ten times in two seconds on 2026-12-10 because from his side nothing happened.
     It comes back the moment there is a real gallery for it to point at: delete this rule then. */
  '#rs-top button[title="رجوع"]{display:none!important}',
  /* the app's icon row is 406 px wide at a 360 px screen, so its last icon sat under the edge.
     Same icons, tighter padding and gap, and it fits without scrolling. */
  '#rs-vm{gap:0!important;padding:4px 5px!important}',
  '#rs-vm>div{margin-left:1px!important;margin-right:1px!important}',
  '#rs-vm>button{padding-left:3px!important;padding-right:3px!important}',

  /* ---- row 1: the selector ---- */
  '#ks-bar{position:fixed;left:0;right:0;bottom:0;height:calc('+BAR+'px + env(safe-area-inset-bottom));overflow-x:auto;overflow-y:hidden;scrollbar-width:none;-webkit-overflow-scrolling:touch;',
  '  padding:0 6px env(safe-area-inset-bottom);display:flex;align-items:center;gap:6px;z-index:92;',
  '  background:rgba(11,12,14,.94);border-top:1px solid rgba(255,255,255,.10);box-sizing:border-box}',
  '#ks-bar .ks-fx{flex:0 0 auto;width:44px;height:44px;border-radius:13px;display:flex;align-items:center;',
  '  justify-content:center;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.10);',
  '  color:#dcdee4;padding:0;margin:0;min-height:0}',
  '#ks-bar .ks-fx svg{width:20px;height:20px;display:block}',
  '#ks-bar .ks-fx:active{transform:scale(.94)}',
  '#ks-bar .ks-fx.on{background:rgba(76,201,240,.20);border-color:rgba(76,201,240,.55);color:#bfe8ff}',
  '#ks-bar .ks-sep{flex:0 0 auto;width:1px;height:26px;background:rgba(255,255,255,.13)}',
  '#rs-tabs{position:static!important;left:auto!important;right:auto!important;bottom:auto!important;',
  '  height:auto!important;min-height:0!important;flex:1 1 auto;min-width:0;display:flex!important;',
  '  align-items:center;gap:1px;padding:0!important;margin:0;overflow-x:auto;overflow-y:hidden;',
  '  background:transparent!important;border:0!important;box-shadow:none!important;',
  '  scrollbar-width:none;-webkit-overflow-scrolling:touch;touch-action:pan-x}',
  '#rs-tabs::-webkit-scrollbar{display:none}',
  /* 5 x 57 + 4 x 1 = 289 inside a 291 row: the five entries fit with nothing clipped and nothing to scroll.
     At 58 with a 6 px gap the row measured 314 and the leftmost label was cut by 23 px at rest. */
  '#rs-tabs button{flex:0 0 auto!important;width:57px!important;height:46px!important;min-height:0!important;',
  '  border-radius:13px!important;background:rgba(255,255,255,.06)!important;',
  '  border:1px solid rgba(255,255,255,.10)!important;color:#b9bdc6!important;',
  '  display:flex!important;flex-direction:column;align-items:center;justify-content:center;gap:2px;',
  '  padding:0!important;font-size:10px!important;line-height:1.1!important;box-shadow:none!important}',
  '#rs-tabs button svg{width:19px;height:19px;display:block}',
  '#rs-tabs button.on{background:#e9e9ec!important;border-color:#e9e9ec!important;color:#050506!important;',
  '  box-shadow:none!important}',
  '#rs-tabs button:active{transform:scale(.95)}',

  /* ---- row 2: the next step ---- */
  '#ks-step{position:fixed;left:0;right:0;bottom:calc('+(BAR+GAP)+'px + env(safe-area-inset-bottom));',
  '  height:'+STEP+'px;padding:0 6px;display:flex;align-items:center;gap:6px;z-index:91;',
  '  background:rgba(11,12,14,.88);border-top:1px solid rgba(255,255,255,.07);box-sizing:border-box}',
  '#ks-step.hide{display:none!important}',
  /* the sculpt workspace brings its own panel, which sits where this row sits */
  'html.scl-on #ks-step{display:none!important}',
  /* and its own step row: the brushes, compact, in the same place as every other tool's steps */
  '#ks-sclrow{position:fixed;left:0;right:0;bottom:calc('+(BAR+GAP)+'px + env(safe-area-inset-bottom));height:'+STEP+'px;',
  '  display:none;align-items:center;gap:5px;padding:0 8px;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;',
  '  background:rgba(11,12,14,.94);border-top:1px solid rgba(255,255,255,.10);box-sizing:border-box;z-index:92}',
  'html.scl-on #ks-sclrow{display:flex}',
  '#ks-sclrow button{flex:0 0 auto;height:38px;min-height:0;padding:0 11px;border-radius:10px;border:1px solid #2f3a4c;',
  '  background:#182231;color:#e9edf2;font:600 12px system-ui;margin:0}',
  /* the material step adds a second line above the nav row instead of replacing it */
  '#ks-step.mat2{height:calc('+(STEP*2+GAP)+'px + env(safe-area-inset-bottom));align-items:flex-start;padding-top:3px}',
  /* snap + axis lock sit on their own line above the size fields (item 7) */
  '#ks-step.ax2{height:calc('+(STEP*2+GAP)+'px + env(safe-area-inset-bottom));align-items:flex-start;padding-top:4px}',
  '#ks-card.ax2{bottom:calc('+(BAR+GAP+STEP*2+8)+'px + env(safe-area-inset-bottom))}',
  '#ks-axrow{position:absolute;left:0;right:0;bottom:2px;height:46px;display:none;align-items:center;gap:6px;padding:0 6px;box-sizing:border-box;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;-webkit-overflow-scrolling:touch}',
  '#ks-axrow::-webkit-scrollbar{display:none}',
  /* scene tools panel: keep it above the two bottom rows and let it scroll */
  /* never more than 55% of the screen, so the scene stays visible behind it, and never so tall that it
     climbs under the two bottom rows on a short screen */
  '#opp{top:auto!important;left:8px!important;right:8px!important;bottom:calc('+(BAR+GAP+STEP*2+10)+'px + env(safe-area-inset-bottom))!important;max-height:min(55vh,calc(100vh - '+(BAR+GAP+STEP*2+70)+'px))!important;overflow-y:auto!important;z-index:95!important}',
  /* The app adopts the last panel it sees as its current one and moves it into #rs-live, where its own
     rule (#rs #rs-live>.rs-cur{max-height:100%!important}) takes the cap away again a moment after the
     panel opens: that is the whole of the tools panel covering the canvas. This selector outranks that
     rule, so the panel keeps its 55% wherever the app puts it. */
  /* 55vh is the ceiling he asked for, but the two rows at the top of the phone (the mode strip and the tool
     row, about 110px) and the two at the bottom (about 180px) leave less than that, so the panel keeps the
     smaller of the two and never slides under either. Its own background is repeated here because the app's
     .rs-cur styling made the adopted panel translucent and the text unreadable over the cube. */
  '#rs #rs-live>.rs-cur#opp{position:fixed!important;left:8px!important;right:8px!important;top:auto!important;bottom:calc('+(BAR+GAP+STEP*2+10)+'px + env(safe-area-inset-bottom))!important;max-height:55vh!important;overflow-y:auto!important;z-index:95!important;background:rgba(22,27,36,.97)!important}',
  /* the drag handle of the scene-tools panel: once the app adopts the panel its own rules collapse the
     children, and the handle measured 0x0 - invisible, nothing to grab. It is given a real box back. */
  '#rs #rs-live>.rs-cur#opp>#kk-oppgrab{display:block!important;height:26px!important;min-height:26px!important;visibility:visible!important;opacity:1!important;overflow:visible!important}',
  /* bottom sheet: the handle and the title row stay where they are while the body scrolls under them,
     so the X is reachable and nothing is cut off at the top edge */
  '#rs #rs-live>.rs-cur#opp>#kk-oppgrab{position:sticky!important;top:0!important;z-index:3!important;background:rgba(22,27,36,.99)!important}',
  '#rs #rs-live>.rs-cur#opp>#kk-oppgrab+div{position:sticky!important;top:26px!important;z-index:3!important;background:rgba(22,27,36,.99)!important}',
  /* one line for the title and the X: the app's own button rules pushed the X under the title and gave it a
     box of its own, so the row is pinned to a fixed height with both children on the same axis */
  '#rs #rs-live>.rs-cur#opp>#kk-opphead{display:flex!important;align-items:center!important;justify-content:space-between!important;flex-wrap:nowrap!important;height:34px!important;min-height:34px!important;max-height:34px!important;padding:0 2px!important;gap:8px!important;box-sizing:border-box!important}',
  '#rs #rs-live>.rs-cur#opp>#kk-opphead>b{display:flex!important;align-items:center!important;gap:6px!important;margin:0!important;line-height:1!important;font-size:12px!important;white-space:nowrap!important;overflow:hidden!important}',
  '#rs #rs-live>.rs-cur#opp>#kk-opphead>button,#rs #rs-live>.rs-cur#opp>#kk-oppx{flex:0 0 30px!important;width:30px!important;height:30px!important;min-height:0!important;max-height:30px!important;margin:0!important;padding:0!important;display:flex!important;align-items:center!important;justify-content:center!important;align-self:center!important;font-size:16px!important;line-height:1!important;border-radius:10px!important}',
  '#ks-chipmore{position:absolute;top:5px;width:30px;height:46px;border-radius:13px;border:1px solid rgba(255,255,255,.18);background:rgba(16,20,28,.97);color:#e6e9ef;font:700 18px/1 system-ui,sans-serif;display:none;align-items:center;justify-content:center;padding:0;min-height:0;z-index:6}',
  '#ks-axrow button{flex:0 0 auto;height:36px;padding:0 12px;border-radius:11px;border:1px solid rgba(255,255,255,.16);background:rgba(22,27,36,.92);color:#cfe0ff;font:600 12px/1 system-ui,sans-serif}',
  '#ks-axrow button.on{background:rgba(58,120,255,.85);color:#fff}',
  '#ks-mat{position:absolute;left:0;right:0;bottom:2px;height:46px;min-width:0;display:none;align-items:center;gap:6px;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch;touch-action:pan-x;padding:0 8px;box-sizing:border-box}',
  '#ks-mat::-webkit-scrollbar{display:none}',
  '#ks-card.mat2{bottom:calc('+(BAR+GAP+STEP*2+8)+'px + env(safe-area-inset-bottom))}',
  '#ks-card.mat2.nostep{bottom:calc('+(BAR+GAP+STEP+8)+'px + env(safe-area-inset-bottom))}',
  /* the report sheet belongs to kk-diag: fixed at bottom:58, z-index 89, which puts its copy,
     share and clear buttons under these two rows. While it is open they step aside. */
  'html.kk-dg #ks-bar,html.kk-dg #ks-step{display:none!important}',
  '#ks-chips{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:6px;overflow-x:auto;',
  '  overflow-y:hidden;scrollbar-width:none;-webkit-overflow-scrolling:touch;touch-action:pan-x}',
  '#ks-chips::-webkit-scrollbar{display:none}',
  /* the app's own item grid, laid on its side: same buttons, same handlers */
  '#ks-chips #rs-grid,#ks-card #rs-grid{display:flex!important;flex-wrap:nowrap!important;',
  '  grid-template-columns:none!important;gap:6px!important;margin:0!important;width:auto!important;',
  '  flex:0 0 auto!important;max-width:none!important}',
  '#ks-chips #rs-grid h4{display:none!important}',
  '#ks-chips #rs-grid button{flex:0 0 auto!important;width:auto!important;height:46px!important;',
  '  min-height:0!important;padding:0 11px!important;border-radius:13px!important;',
  '  display:flex!important;flex-direction:row!important;align-items:center;gap:7px!important;',
  '  background:rgba(255,255,255,.07)!important;border:1px solid rgba(255,255,255,.12)!important;',
  '  color:#dcdee4!important;font-size:11.5px!important;white-space:nowrap}',
  '#ks-chips #rs-grid button svg{width:18px;height:18px!important;flex:0 0 18px;color:#9aa0a8}',
  '#ks-chips #rs-grid button.on{background:#e9e9ec!important;color:#050506!important;border-color:#e9e9ec!important}',
  '#ks-chips #rs-grid button:active{transform:scale(.96)}',
  '#ks-chips #rs-grid input[type=search]{flex:0 0 150px;height:44px;border-radius:13px;',
  '  background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.18);color:#eef0f4;padding:0 12px}',

  /* ---- the card: a panel that belongs to the step, not a sheet over the model ---- */
  '#ks-card{position:fixed;left:8px;right:8px;bottom:calc('+(BAR+GAP+STEP+8)+'px + env(safe-area-inset-bottom));',
  '  max-height:30vh;overflow:auto;z-index:90;display:none;box-sizing:border-box;',
  '  background:rgba(18,19,23,.97);border:1px solid rgba(255,255,255,.14);border-radius:18px;',
  '  box-shadow:0 -8px 34px rgba(0,0,0,.55);padding:7px}',
  '#ks-card.show{display:block}',
  '#ks-card.more{-webkit-mask-image:linear-gradient(to bottom,#000 calc(100% - 26px),transparent);',
  '  mask-image:linear-gradient(to bottom,#000 calc(100% - 26px),transparent)}',
  '#ks-chev{position:fixed;left:50%;transform:translateX(-50%);width:30px;height:14px;border-radius:8px;',
  '  background:rgba(24,25,30,.96);border:1px solid rgba(255,255,255,.16);color:#aeb6c2;display:none;',
  '  font:600 10px/12px system-ui,sans-serif;text-align:center;z-index:2}',
  '#ks-card::-webkit-scrollbar{width:0}',
  /* the app styles #rs-live>* as cards inside a sheet; in the card it is just the content */
  '#ks-card #rs-live>*{background:transparent!important;border:0!important;border-radius:0!important;padding:0!important}',
  '#ks-card #rs-live>*:not(.rs-cur){display:none!important}',
  /* the layers tree wants the whole width and its own rows */
  '#ks-card #lyp,#ks-card .rs-cur{width:100%!important;max-width:none!important}',
  '#ks-card h4,#ks-card .ku-h{font-size:11px;margin:1px 0 3px}',
  '#ks-card #rs-live button,#ks-card #rs-view button{min-height:29px!important;font-size:11px!important;border-radius:10px!important;padding:0 8px!important}',
  '#ks-card #rs-live input:not([type=range]),#ks-card #rs-live select{min-height:28px!important;font-size:11.5px!important;border-radius:9px!important}',
  '#ks-card #rs-live>*{padding:4px!important}',
  '#ks-card #rs-live h1,#ks-card #rs-live h2,#ks-card #rs-live h3{font-size:11.5px!important;margin:1px 0 3px!important}',
  /* the card rides up when the step row is not there */
  '#ks-card.nostep{bottom:calc('+(BAR+GAP+8)+'px + env(safe-area-inset-bottom))}',
  /* the way back from a tool's items to the mesh tools */
  '#ks-back{flex:0 0 auto;height:46px;padding:0 12px;border-radius:13px;display:none;align-items:center;gap:6px;',
  '  background:rgba(76,201,240,.16);border:1px solid rgba(76,201,240,.45);color:#bfe8ff;font-size:11.5px;',
  '  font-weight:600;white-space:nowrap;min-height:0}',
  '#ks-back svg{width:16px;height:16px;transform:scaleX(-1)}',
  '#ks-mesh{flex:1 1 auto;min-width:0;display:none;align-items:center;gap:6px}',
  /* الخامات: the categories are the step, the swatches are the strip (addendum 3) */
  '#ks-cats{flex:1 1 auto;min-width:0;display:none;align-items:center;gap:6px;overflow-x:auto;',
  '  overflow-y:hidden;scrollbar-width:none;-webkit-overflow-scrolling:touch;touch-action:pan-x}',
  '#ks-cats::-webkit-scrollbar{display:none}',
  '#ks-cats>div{display:flex!important;flex-wrap:nowrap!important;gap:6px!important;flex:0 0 auto}',
  '#ks-cats button{flex:0 0 auto!important;height:42px!important;min-height:0!important;padding:0 14px!important;',
  '  border-radius:13px!important;background:rgba(255,255,255,.07)!important;border:1px solid rgba(255,255,255,.12)!important;',
  '  color:#dcdee4!important;font-size:11.5px!important;white-space:nowrap}',
  '#ks-sw{flex:1 1 auto;min-width:0;display:none;align-items:center;gap:6px;overflow-x:auto;',
  '  overflow-y:hidden;scrollbar-width:none;-webkit-overflow-scrolling:touch;touch-action:pan-x}',
  '#ks-sw::-webkit-scrollbar{display:none}',
  '#ks-sw>div{display:flex!important;grid-template-columns:none!important;gap:6px!important;flex:0 0 auto}',
  '#ks-sw button{flex:0 0 auto!important;width:46px!important;height:46px!important;min-height:0!important;',
  '  border-radius:13px!important;background:rgba(255,255,255,.07)!important;border:1px solid rgba(255,255,255,.12)!important;',
  '  color:#c9cad0!important;font-size:9.5px!important;display:flex!important;flex-direction:column!important;',
  '  align-items:center!important;justify-content:center!important;gap:2px!important;padding:2px!important}',
  '#ks-sw canvas{width:24px!important;height:24px!important;border-radius:7px;display:block}',
  '#ks-sw button span,#ks-sw button{overflow:hidden;text-overflow:ellipsis}',
  /* flex:0 1 auto let these shrink below their label on a 360 screen, and nowrap text then painted
     over the neighbour: the mashed row he sent. They keep their width and the row scrolls instead. */
  '#ks-lmir button.ks-lbtn,#ks-lbtn{flex:0 0 auto;height:42px;border-radius:13px;padding:0 12px;',
  '  display:inline-flex;align-items:center;justify-content:center;background:rgba(255,255,255,.06);',
  '  border:1px solid rgba(255,255,255,.12);color:#cfd3da;font-size:12px;min-height:0;white-space:nowrap;',
  '  max-width:46vw;overflow:hidden;text-overflow:ellipsis}',
  '#ks-lmir button.ks-lbtn.on{background:rgba(255,255,255,.16);color:#fff;border-color:rgba(255,255,255,.3)}',
  '#ks-listmore{flex:0 0 auto;width:40px;height:42px;border-radius:13px;display:none;align-items:center;',
  '  justify-content:center;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);',
  '  color:#b9bdc6;padding:0;min-height:0;font-size:16px;letter-spacing:1px}',
  '#ks-mesh .ks-num{flex:1 1 0;min-width:0;height:46px;border-radius:13px;display:flex;flex-direction:column;',
  '  align-items:center;justify-content:center;gap:0;background:rgba(255,255,255,.07);',
  '  border:1px solid rgba(255,255,255,.12);box-sizing:border-box;padding:0 2px}',
  '#ks-mesh .ks-num span{font-size:9px;color:#9aa0a8;line-height:1.1}',
  '#ks-mesh .ks-num input{width:100%;touch-action:none;border:0!important;background:transparent!important;color:#eef0f4!important;',
  '  font-size:13px!important;font-weight:600;text-align:center;padding:0!important;min-height:0!important;',
  '  height:20px;border-radius:0!important;direction:ltr;-moz-appearance:textfield}',
  '#ks-mesh .ks-num input::-webkit-outer-spin-button,#ks-mesh .ks-num input::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}',
  '#ks-mesh .ks-num:focus-within{border-color:rgba(76,201,240,.6);background:rgba(76,201,240,.12)}',
  '#ks-mesh .ks-ok{flex:0 0 auto;width:44px;height:46px;border-radius:13px;display:flex;align-items:center;',
  '  justify-content:center;background:rgba(76,201,240,.20);border:1px solid rgba(76,201,240,.55);',
  '  color:#bfe8ff;padding:0;min-height:0}',
  '#ks-mesh .ks-ok svg{width:20px;height:20px}',
  '#ks-mesh .ks-more{flex:0 0 auto;width:40px;height:46px;border-radius:13px;display:flex;align-items:center;',
  '  justify-content:center;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);',
  '  color:#b9bdc6;padding:0;min-height:0;font-size:16px;letter-spacing:1px}'
 ].join('\n');
 var stEl=document.createElement('style');stEl.id='kk-steps-css';stEl.textContent=CSS;document.head.appendChild(stEl);

 function mk(tag,id,parent,cls){var e=document.createElement(tag);if(id)e.id=id;if(cls)e.className=cls;if(parent)parent.appendChild(e);return e}
 function svg(d){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>'}
 var IC={
  undo:'<path d="M8 6 3.5 10.5 8 15"/><path d="M3.5 10.5H14a5.5 5.5 0 0 1 0 11h-3"/>',
  redo:'<path d="M16 6 20.5 10.5 16 15"/><path d="M20.5 10.5H10a5.5 5.5 0 0 0 0 11h3"/>',
  layers:'<path d="m12 4 8.5 4.5L12 13 3.5 8.5z"/><path d="m3.5 12.5 8.5 4.5 8.5-4.5"/><path d="m3.5 16.5 8.5 4.5 8.5-4.5"/>',
  back:'<path d="M9.5 6 15.5 12l-6 6"/>',
  brush:'<path d="M15.5 4.5 19.5 8.5 11 17H7v-4z"/><path d="M5 19h14"/>'
 };

 /* The إضاءة chip pointed at #bli, a button the old floating panel used to carry; that button is not
    in the page any more, so the chip did nothing at all. The panel it was meant to open (#lp) is
    still there and still opens the same way the old button opened it, so the action map gets that
    one entry back: display flex, and the class that keeps it hidden comes off. */
 function openLp(){
  // Why a stand-in button exists here: the lighting module at the top of kk-start-1.js (the block
  // commented "5) بانل إضاءة المشهد (#lp)") opens the panel ONLY from a click whose target is a
  // button with id "bli", and its 500 ms watchdog hides #lp again if that never happened. That
  // button was part of the old floating panel and is not in the page any more, so the chip's own
  // target (#bli) has nothing to click. Do not delete this as dead code.
  // the lighting module only opens #lp from a click that lands on a button with id "bli"; that
  // button lived in the old floating panel and is gone, which is why the chip was dead. Pressing a
  // stand-in with that id runs the app's own path instead of a copy of it.
  var b=document.getElementById('bli'),tmp=false;
  if(!b){b=document.createElement('button');b.id='bli';b.type='button';b.style.display='none';b.tabIndex=-1;
   document.body.appendChild(b);tmp=true}
  try{b.click()}catch(e){}
  if(tmp)setTimeout(function(){try{b.remove()}catch(e){}},400);
  var lp=document.getElementById('lp');
  if(!lp)return false;
  document.body.classList.remove('it3-lp-hide');
  lp.style.display='flex';
  return true;
 }

 // the app's own dispatch, the same order md-shell uses: the action map first, then the button
 function act(target){
  var A=window.kkAct&&window.kkAct[target];
  if(A){try{return A()}catch(e){try{console.warn('[kk-steps] act '+target,e)}catch(_){}}}
  try{var b=window.kuApi&&kuApi.find(target);if(b){b.click();return true}}catch(e){}
  try{console.warn('[kk-steps] missing '+target)}catch(_){}
  return false;
 }

 function boot(){
  var R=document.getElementById('rs');
  if(!R||!document.getElementById('rs-tabs')){return setTimeout(boot,80)}
  var tabs=document.getElementById('rs-tabs');
  var grid=document.getElementById('rs-grid');
  var live=document.getElementById('rs-live');
  var view=document.getElementById('rs-view');
  var extra=document.getElementById('rs-extra');
  if(!tabs||!grid||!live)return setTimeout(boot,80);

  /* ---------- row 1: the selector ---------- */
  var bar=mk('div','ks-bar',R);
  function fx(icon,title,fn){
   var b=mk('button','',bar,'ks-fx');b.type='button';b.title=title;b.innerHTML=svg(icon);
   b.addEventListener('click',function(ev){ev.preventDefault();ev.stopPropagation();fn(b)});
   ['pointerdown','pointerup','touchstart','touchend'].forEach(function(t){
    b.addEventListener(t,function(e){e.stopPropagation()},false)});
   return b;
  }
  /* undo and redo stay where the app has them, in the top bar. They were mirrored here too, which
     made two identical pairs on one screen. One control, one place. */
  bar.appendChild(tabs);            // the app's own tool tabs, now the selector
  var sw=mk('div','ks-sw',bar);     // the swatch list takes the selector's place in materials
  var sep2=mk('div','',bar,'ks-sep');
  var bLayers=fx(IC.layers,'الطبقات',function(){act('#lyopen')});
  /* the sculpt workspace gets a real entry in the bar instead of a button floating over the viewport.
     The bridge (md-sculpt-bridge) owns the brushes and the panel; this is only the way in, and the 'on'
     class says whether the hand is in sculpt mode right now. */
  (function(){
   var bScl=null,tries=0;
   function add(){
    if(!(window.Scl&&window.Scl.set))return ++tries<60?setTimeout(add,200):0;
    if(bScl)return;
    bScl=fx(IC.brush,'نحت',function(){try{window.Scl.toggle()}catch(e){}});
    // the title follows the app's language like the rest of the bar; kube's translator walks the document
    // once at boot and this button is made after that, so it asks for the word itself
    var titleNow=function(){try{bScl.title=window.kuT&&kuT.tr?kuT.tr('نحت'):'نحت'}catch(e){}};
    titleNow();window.addEventListener('kk-lang',titleNow);
    var ph=document.getElementById('sclbtn');if(ph)ph.style.display='none';  // one way in, not two
    setInterval(function(){
     var on=!!(window.Scl&&window.Scl.on&&window.Scl.on());
     if(on!==bScl.classList.contains('on'))bScl.classList.toggle('on',on);
    },350);
   }
   add();
  })();

  /* the report sheet (kk-diag) is fixed at bottom:58 with z-index 89, so its bottom buttons sit
     under these rows and stop taking taps. Watching its display moves the rows out of its way
     without touching that file. */
  (function(){
   var seen=null;
   function sync(){
    var p=document.getElementById('kk-dg');
    document.documentElement.classList.toggle('kk-dg',!!(p&&p.style.display==='block'));
   }
   function attach(){
    var p=document.getElementById('kk-dg');
    if(p&&p!==seen){
     seen=p;
     try{new MutationObserver(sync).observe(p,{attributes:true,attributeFilter:['style','class']})}catch(e){}
    }
    sync();
   }
   setInterval(attach,1000);attach();
  })();

  /* ---------- row 2: the next step ---------- */
  var step=mk('div','ks-step',R);
  var sclrow=mk('div','',R);sclrow.id='ks-sclrow';   // filled by the sculpt bridge, which owns the brushes
  var back=mk('button','ks-back',step);back.type='button';back.innerHTML=svg(IC.back)+'<span>أدوات النمذجة</span>';
  var cats=mk('div','ks-cats',step);
  var matRow=null; // the swatch line, created on the first material step: it sits on its own line inside the step row
  var matMode=null,matSuppress=false; // the mode the material step was opened in, and whether the app left it open by mistake
  /* The mode a mode-switch tap closed the step in. While this holds the current mode, no marker the app
     leaves behind can reopen the step: the marker blinks off and back on during the app's own repaint,
     and that blink used to reset matMode, which let a stale material strip survive the switch. */
  var matClosedMode=null;
  /* الجودة helpers: the cinema panel has no id, so it is found by its own title text once and then
     remembered. Nothing here reimplements quality; it presses the app's own button. */
  function cinePanel(){
   var c=document.getElementById('cinpanel');
   if(c&&c.isConnected)return c;
   var kids=[].slice.call(document.body.children);
   for(var i=0;i<kids.length;i++){
    var k=kids[i];
    if(k.id==='ks-card'||k.id==='kk-strip'||k.tagName==='SCRIPT'||k.tagName==='STYLE')continue;
    var t=(k.textContent||'').trim();
    if(t.indexOf('\u{1F39E}')===0||t.indexOf('سينما')===0){k.id='cinpanel';return k}
   }
   return null;
  }
  function qualBtn(p){
   if(!p)return null;
   var bs=[].slice.call(p.querySelectorAll('button'));
   for(var i=0;i<bs.length;i++){if(/^الجودة/.test((bs[i].textContent||'').trim()))return bs[i]}
   return null;
  }
  function qualLabel(){
   try{var C=window.cineApi&&window.cineApi.C;if(!C)return 'الجودة';
    return 'الجودة: '+(C.half?'خفيفة':(C.quality>12?'عالية':'سريعة'))}catch(e){return 'الجودة'}
  }
  function qualPanelIntoCard(){
   var p=cinePanel();if(!p||!card)return;
   if(!p.__origCss)p.__origCss=p.style.cssText;
   if(p.parentElement!==card){p.__home=p.parentElement;card.appendChild(p)}
   p.style.cssText='position:static;display:flex;flex-direction:column;gap:6px;width:auto;max-width:none;'+
    'max-height:none;overflow:visible;background:transparent;border:0;padding:0;color:#dde';
   [].slice.call(p.children).forEach(function(ch){
    var t=(ch.textContent||'').trim();
    if(t.indexOf('سينما')>=0||t.indexOf('اسحب')>=0)ch.style.display='none';
   });
  }
  function qualPanelOut(){
   var p=document.getElementById('cinpanel');if(!p)return;
   if(p.__home&&p.parentElement===card)p.__home.appendChild(p);
   if(p.__origCss){p.style.cssText=p.__origCss;p.__origCss=''}
   p.style.display='none';
  }
  /* الأداء: the chip points at #lmopen, a button the app inserted next to a hidden control, and it
     opens #lmp - a floating panel. The row carries the four levels the panel itself has (mirrored,
     so LM.tier stays the app's), and ⋯ brings the rest of that panel into the card. */
  function perfPanel(){var p=document.getElementById('lmp');return p||null}
  var TIER_KEY={'تلقائي':'auto','خفيف':'weak','متوسط':'mid','قوي':'strong'};
  function perfTierBtns(p){
   if(!p)return [];
   // the panel has more than one row of buttons with these labels (the lamp cap row has its own
   // تلقائي), so the four levels are the group of exactly four siblings.
   var bs=[].slice.call(p.querySelectorAll('button'));
   var byParent=[];
   bs.forEach(function(b){
    if(!TIER_KEY[(b.textContent||'').trim()])return;
    var pe=b.parentElement;if(!pe)return;
    var g=byParent.filter(function(x){return x.pe===pe})[0];
    if(!g){g={pe:pe,bs:[]};byParent.push(g)}
    g.bs.push(b);
   });
   for(var i=0;i<byParent.length;i++){if(byParent[i].bs.length===4)return byParent[i].bs}
   return byParent.length?byParent[0].bs:[];
  }
  function perfTierNow(){
   try{return (window.lmInfo&&window.lmInfo().tier)||null}catch(e){return null}
  }
  function perfPanelIntoCard(){
   var p=perfPanel();if(!p||!card)return;
   if(!p.__origCss)p.__origCss=p.style.cssText;
   if(p.parentElement!==card){p.__home=p.parentElement;card.appendChild(p)}
   p.style.cssText='position:static;display:flex;flex-direction:column;gap:6px;width:auto;max-width:none;'+
    'max-height:none;overflow:visible;background:transparent;border:0;padding:0;color:#dde';
   // the panel's own drag handle and title row belong to a floating window; in the card the row
   // above already carries the levels and the close, so both would only repeat themselves
   [].slice.call(p.children).forEach(function(ch){
    var t=(ch.textContent||'').trim();
    if(t.indexOf('اسحب')>=0||t.indexOf('أداء الجهاز')>=0)ch.style.display='none';
   });
  }
  function perfPanelOut(){
   var p=document.getElementById('lmp');if(!p)return;
   if(p.__home&&p.parentElement===card)p.__home.appendChild(p);
   if(p.__origCss){p.style.cssText=p.__origCss;p.__origCss=''}
   p.style.display='none';
  }
  function openPerf(){
   var p=perfPanel();
   if(!p||!p.style.display||p.style.display==='none'){
    var b=document.getElementById('lmopen');
    if(b){try{b.click()}catch(e){}}
    p=perfPanel();
   }
   if(p)p.style.display='none';
   perfOpen=true;perfMore=false;qualOpen=false;lightMore=false;matMore=false;paint();
  }
  function openQual(){
   try{window.cineApi&&window.cineApi.open()}catch(e){}
   var p=cinePanel();if(p)p.style.display='none';
   qualOpen=true;qualMore=false;lightMore=false;matMore=false;paint();
  }
  var chips=mk('div','ks-chips',step);
  chips.appendChild(grid);          // the app's own item grid, on its side
  /* The shape strip holds more chips than a 360 screen shows (the grid inside it is 1493px wide in a
     348px window) and nothing said so: the chip half off the right edge looked like the end of the list.
     A chevron sits on that edge while there is more to scroll, the strip fades under it, and a tap
     scrolls a screenful. It disappears at the end of the list, and while the strip is hidden. */
  var moreBar=mk('button','ks-chipmore',step);moreBar.type='button';moreBar.textContent='\u2039';
  moreBar.title='فيه أشكال كمان';
  moreBar.addEventListener('click',function(ev){ev.preventDefault();ev.stopPropagation();
   try{var rtl=getComputedStyle(chips).direction==='rtl';chips.scrollBy({left:(rtl?-1:1)*Math.round(chips.clientWidth*0.8)})}catch(e){}});
  /* The strip is RTL on the Arabic page: scrollLeft runs from 0 at the first chip down to -max at the
     last, so "more to see" is on the left and the chevron and its fade swap sides with the language. */
  function syncBarMore(){
   try{
    var vis=chips.offsetParent!==null&&getComputedStyle(chips).display!=='none';
    var rtl=getComputedStyle(chips).direction==='rtl';
    var room=chips.scrollWidth-chips.clientWidth;
    var left=rtl?(room+chips.scrollLeft):(room-chips.scrollLeft);
    var more=vis&&(left>8);
    moreBar.style.display=more?'flex':'none';
    moreBar.textContent=rtl?'\u2039':'\u203a';
    moreBar.style.left=rtl?'4px':'auto';moreBar.style.right=rtl?'auto':'4px';
    var mask=more?(rtl?'linear-gradient(270deg,#000 80%,transparent 100%)':'linear-gradient(90deg,#000 80%,transparent 100%)'):'';
    chips.style.webkitMaskImage=mask;chips.style.maskImage=mask;
   }catch(e){}
  }
  chips.addEventListener('scroll',syncBarMore);
  setInterval(syncBarMore,400);setTimeout(syncBarMore,600);
  chips.addEventListener('click',function(ev){
   var b=ev.target&&ev.target.closest?ev.target.closest('button'):null;if(!b)return;
   var t=(b.textContent||'').trim();
   if(t==='جودة'){ev.preventDefault();ev.stopPropagation();openQual();return}
   if(t==='أداء'){ev.preventDefault();ev.stopPropagation();openPerf();return}
  },true);

  back.addEventListener('click',function(ev){ev.preventDefault();ev.stopPropagation();forceChips=false;paint()});

  /* ---------- the size step for the mesh panel ---------- */
  var meshRow=mk('div','ks-mesh',step);
  var axRow=mk('div','ks-axrow',step);
  var snapBtn=mk('button','kk-snap2',axRow);snapBtn.type='button';snapBtn.textContent='سناب';
  snapBtn.title='سناب: شبكة ٢٥سم · ١٥° · ٠.١';
  snapBtn.addEventListener('click',function(ev){ev.preventDefault();ev.stopPropagation();
   try{window.xfApi.setSnap(!window.xfApi.snap())}catch(e){}});
  var axBtn=mk('button','kk-axis2',axRow);axBtn.type='button';axBtn.textContent='محور: الكل';
  axBtn.title='قفل المحور وقت السحب';
  axBtn.addEventListener('click',function(ev){ev.preventDefault();ev.stopPropagation();
   try{var a=window.xfApi.axis();window.xfApi.setAxis(a===''?'x':a==='x'?'y':a==='y'?'z':'')}catch(e){}});
  var dupBtn=mk('button','kk-dup',axRow);dupBtn.type='button';dupBtn.textContent='⧉ تكرار';
  dupBtn.title='تكرار المجسم المحدد';
  dupBtn.addEventListener('click',function(ev){ev.preventDefault();ev.stopPropagation();
   try{window.opsDup()}catch(e){}});
  var toolsBtn=mk('button','kk-tools',axRow);toolsBtn.type='button';toolsBtn.textContent='أدوات';
  toolsBtn.title='أدوات المشهد: اختيار متعدد، محاذاة، توزيع، مرايا، نسخ مصفوفة';
  toolsBtn.addEventListener('click',function(ev){ev.preventDefault();ev.stopPropagation();
   try{window.opsTools()}catch(e){}
   var stEl=document.getElementById('ks-step');
   var bh=(stEl?stEl.getBoundingClientRect().height:56)+58+12;
   // The app's own stylesheet forces `#rs-live>*` to position:static and display:none with !important, so a
   // panel that ends up under #rs-live is laid out in normal flow and overflows the screen. Move it above
   // <body> and write the placement with inline !important, which outranks that rule.
   Array.prototype.forEach.call(document.querySelectorAll('#opp'),function(p){
    if(p.parentElement!==document.body.parentNode)document.body.parentNode.appendChild(p);
    var S=function(k,v){p.style.setProperty(k,v,'important')};
    S('position','fixed');S('top','auto');S('bottom',bh+'px');
    if(innerWidth<600){S('left','8px');S('right','8px');S('width','auto')}else{S('left','auto');S('right','12px');S('width','280px')}
    S('max-height',Math.max(180,Math.min(innerHeight-bh-16,Math.round(innerHeight*0.55)))+'px');S('overflow-y','auto');S('z-index','95');S('display','flex')});});
  function axSync(){
   try{var sn=window.xfApi.snap();snapBtn.classList.toggle('on',!!sn)}catch(e){}
   try{var ax=window.xfApi.axis();axBtn.textContent='محور: '+(ax?ax.toUpperCase():'الكل');axBtn.classList.toggle('on',!!ax)}catch(e){}}
  var okBtn=mk('button','',meshRow,'ks-ok');okBtn.type='button';okBtn.title='تم';
  okBtn.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5 10 17.5 19 6.5"/></svg>';
  okBtn.addEventListener('click',function(ev){ev.preventDefault();ev.stopPropagation();try{var x=document.getElementById('mdx');if(x)x.click()}catch(e){}meshMore=false;setTimeout(paint,30)});
  // Drag on the value, tap to type. A drag reports the raw pixel delta it saw and hands it to the
  // edit module's one entry point; this file never turns pixels into metres and never calls a
  // modelling function itself.
  function dragField(inp,tool){
   var pid=null,lx=0,ly=0,dragging=false;
   inp.addEventListener('pointerdown',function(e){pid=e.pointerId;lx=e.clientX;ly=e.clientY;dragging=false});
   inp.addEventListener('pointermove',function(e){
    if(pid==null||e.pointerId!==pid)return;
    var dx=e.clientX-lx,dy=e.clientY-ly;
    if(!dx&&!dy)return;
    if(!dragging){
     dragging=true;
     try{inp.blur()}catch(_){}
     try{inp.setPointerCapture(pid)}catch(_){}
    }
    lx=e.clientX;ly=e.clientY;
    e.preventDefault();
    try{if(window.edSlideFromPixels)window.edSlideFromPixels(tool,dx,dy)}catch(_){}
    try{inp.dispatchEvent(new CustomEvent('ksslide',{bubbles:true,detail:{tool:tool,dx:dx,dy:dy}}))}catch(_){}
   });
   ['pointerup','pointercancel'].forEach(function(t){inp.addEventListener(t,function(){pid=null;dragging=false})});
  }
  var meshFields=[];
  [['العرض','mxv'],['الطول','myv'],['العمق','mzv']].forEach(function(pair){
   var box=mk('div','',meshRow,'ks-num');
   var lab=mk('span','',box);lab.textContent=pair[0];
   var inp=document.createElement('input');inp.type='number';inp.inputMode='decimal';inp.step='0.05';inp.min='0.05';inp.max='20';
   // the edit module dresses every bare number field as "− value +" plus a slider (md-edit's stepper).
   // This field is already the whole control, so it is marked as dressed before that code sees it.
   inp.dataset.ns='1';
   box.appendChild(inp);
   inp.addEventListener('pointerdown',function(e){e.stopPropagation()});
   // the panel commits on 'change' (its own fields use onchange), so that is what a typed value
   // sends; the poll above keeps this field showing whatever the panel settled on
   var flash2=function(){try{box.style.boxShadow='0 0 0 2px rgba(76,201,240,.85)';setTimeout(function(){box.style.boxShadow=''},650)}catch(e){}};
   var push=function(){
    var src=document.getElementById(pair[1]);if(!src)return;
    if(inp.value==='')return;
    src.value=inp.value;
    try{src.dispatchEvent(new Event('input',{bubbles:true}))}catch(e){}
    try{src.dispatchEvent(new Event('change',{bubbles:true}))}catch(e){}
    flash2()
   };
   inp.addEventListener('change',push);
   inp.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();push()}});
   // the drag plumbing below stays in the file but is deliberately not wired to these three:
   // an object's size is not a tool operation, and Main asked for it to be added deliberately later
   meshFields.push({mine:inp,src:pair[1]});
  });
  // إحداثيات المجسم: X/Y/Z جنب المقاسات. الكتابة بتحرك المجسم على طول.
  var posFields=[];
  [['X',0],['Y',1],['Z',2]].forEach(function(pair){
   var box=mk('div','',meshRow,'ks-num');
   var lab=mk('span','',box);lab.textContent=pair[0];
   var inp=document.createElement('input');inp.type='number';inp.inputMode='decimal';inp.step='0.05';
   inp.dataset.ns='1';inp.dataset.ax=String(pair[1]);inp.title=pair[0];
   box.appendChild(inp);
   inp.addEventListener('pointerdown',function(e){e.stopPropagation()});
   // Enter takes the value straight away instead of waiting for the field to lose focus, and the field
   // flashes so it is clear the number was taken
   var flash=function(){try{box.style.boxShadow='0 0 0 2px rgba(76,201,240,.85)';setTimeout(function(){box.style.boxShadow=''},650)}catch(e){}};
   var apply=function(){var o=null;try{o=(typeof sel!=='undefined'&&sel&&sel.parent)?sel:null}catch(e){}if(!o)return;var v=parseFloat(inp.value);if(isNaN(v))return;o.position.setComponent(pair[1],v);flash()};
   inp.addEventListener('change',apply);
   inp.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();apply()}});
   posFields.push({inp:inp,ax:pair[1]});
  });
  var moreBtn=mk('button','',meshRow,'ks-more');moreBtn.type='button';moreBtn.title='باقي الإعدادات';moreBtn.textContent='⋯';
  moreBtn.addEventListener('click',function(ev){ev.preventDefault();ev.stopPropagation();meshMore=true;paint()});
  var meshMore=false,matMore=false,lightMore=false,lmir=null,mmir=null,qmir=null,qualOpen=false,qualMore=false,pmir=null,perfOpen=false,perfMore=false,qualWas=false,perfWas=false;
  var listMore=mk('button','ks-listmore',step);listMore.type='button';listMore.textContent='⋯';listMore.title='باقي الإعدادات';
  listMore.addEventListener('click',function(ev){
   ev.preventDefault();ev.stopPropagation();
   if(matOpenNow)matMore=!matMore;else if(qualOpen)qualMore=!qualMore;else if(perfOpen)perfMore=!perfMore;else lightMore=!lightMore;
   paint();
  });
  var matOpenNow=false;
  function fmtNum(v){var n=+v;if(!isFinite(n))return '';return String(Math.round(n*1000)/1000)}
  function objSize(o){try{o.updateMatrixWorld(true);var b=new THREE.Box3().setFromObject(o),s=new THREE.Vector3();b.getSize(s);return s}catch(e){return null}}
  function syncMesh(){
   var o=null;try{o=(typeof sel!=='undefined'&&sel&&sel.parent)?sel:null}catch(e){}
   meshFields.forEach(function(f,i){
    if(document.activeElement===f.mine)return;
    var src=document.getElementById(f.src);
    // the modelling panel only owns the three sizes while the selection is a modelling shape. A plain cube
    // from the Add tab leaves those fields empty, and an empty field used to leave this row showing the
    // previous object's numbers, so the object itself is the fallback.
    var v=src?fmtNum(src.value):'';
    if(v===''&&o){var s=objSize(o);if(s)v=fmtNum(s.getComponent(i))}
    if(f.mine.value!==v)f.mine.value=v
   });
   posFields.forEach(function(f){
    if(document.activeElement===f.inp)return;
    var v=o?fmtNum(o.position.getComponent(f.ax)):'';
    if(f.inp.value!==v)f.inp.value=v;
   });
  }
  setInterval(function(){try{if(meshRow.style.display!=='none')syncMesh()}catch(e){}},250);
  // every path that changes the selection (tap, Add, duplicate, paste, undo) ends in select(), so the row
  // refreshes there instead of waiting for the next tick and showing the previous object's numbers.
  try{var _selK=select;select=function(o){_selK(o);try{if(meshRow.style.display!=='none')syncMesh()}catch(e){}}}catch(e){}

  /* ---------- the card ---------- */
  var card=mk('div','ks-card',R);
  card.addEventListener('scroll',function(){
   var c=document.getElementById('ks-chev');if(!c)return;
   var atEnd=card.scrollTop+card.clientHeight>=card.scrollHeight-8;
   c.style.display=(atEnd||!card.classList.contains('more'))?'none':'block';
  },{passive:true});
  var chev=mk('div','',R);chev.id='ks-chev';chev.textContent='\u2304';
  card.appendChild(live);
  if(view)card.appendChild(view);
  if(extra)card.appendChild(extra);

  /* ---------- keeping the rows honest ---------- */
  // the mesh tools (kk-toolstrip) own the step row whenever they are up: they are the step
  function meshOn(){return !document.documentElement.classList.contains('kk-nomodel')}
  // the mesh tools own the step row while they are up; tapping one of the modeling tabs asks for
  // that tab's own items instead, and the back chip returns to the tools
  var forceChips=false;
  tabs.addEventListener('click',function(ev){
   var tb=ev.target.closest&&ev.target.closest('button');
   if(!tb)return;
   // tapping الخامات is the one deliberate way to open the material step, so it lifts the lock below
   if((tb.textContent||'').indexOf('خامات')>=0){matClosedMode=null;matMode=null}
   var lbl=(tb.textContent||'');
   var modellingTab=/نمذجة|مودلينج|Modelling|أدوات/.test(lbl);
   var mdEl=document.getElementById('mdit');
   var mdOpen=!!(mdEl&&getComputedStyle(mdEl).display!=='none');
   if(mdOpen&&modellingTab){forceChips=true;window.__kkNoMd=0;setTimeout(paint,0);return}
   // تاب تاني (إضافة/شخصيات/طبقات/قياس): بياخد أولوية على خطوة النمذجة،
   // فالخطوة بتقفل وشيت التاب بيبان بدل ما يفضل مستخبي ورا صف المقاسات
   if(mdOpen){
    window.__kkNoMd=1;
    try{var mx=document.getElementById('mdx');if(mx)mx.click()}catch(e){}
    setTimeout(paint,0);
   }
  },true);
  // أي لمسة في المشهد بترجّع السلوك العادي (المجسم المحدد بيوريك صف المقاسات تاني)
  try{document.getElementById('c').addEventListener('pointerdown',function(){window.__kkNoMd=0;setTimeout(function(){try{window.mdUI&&window.mdUI()}catch(e){}},180)},{passive:true})}catch(e){}
  /* A tap that switches mode ends whatever step the old mode had open, and it does it here, on the tap
     itself, instead of waiting for a paint to notice the app's marker. The app never clears that marker
     on a mode change and its repaint is not ordered against ours, so the close used to be a race: it won
     on this machine and lost on the live page. Closing synchronously cannot lose it. */
  document.getElementById('rs-modes').addEventListener('click',function(ev){
   forceChips=false;
   var t=ev.target&&ev.target.closest?ev.target.closest('button'):null;
   if(t&&!t.classList.contains('on')){matSuppress=true;matClosedMode=null;closeStep()}
   setTimeout(paint,0);
  },true);
  function closeStep(){
   try{
    step.classList.add('hide');step.classList.remove('mat2');
    card.classList.remove('show','mat2','more');
    matOpenNow=false;
   }catch(e){}
  }
  function gridHasItems(){
   for(var i=0;i<grid.children.length;i++){var c=grid.children[i];if(c.tagName==='BUTTON')return true}
   return false;
  }
  function paint(){
   var items=gridHasItems()&&grid.style.display!=='none';
   var openEl=live.querySelector('.rs-cur');
   var meshPanel=!!(openEl&&openEl.id==='mdit');
   if(!meshPanel)meshMore=false;
   // the mesh strip belongs to the app: it shows itself in mesh edit and hides itself otherwise.
   // This file only ever hides it, and only while a tool's own items are being shown in its place.
   var kk=document.getElementById('kk-strip'),meshVis=false;
   // the app's own gate for the mesh strip: it shows in the modelling environment and nowhere else
   var appMesh=!document.documentElement.classList.contains('kk-nomodel');
   try{
    if(kk){
     // kk-toolstrip's mount() sets the strip's own inline display:flex and the app's gate hides it
     // with a stylesheet rule, so this file never removes that inline value - it saves it the first
     // time it has to hide the strip and puts it back afterwards. Removing it let the strip fall to
     // display:block, which stacked the mode row and the tools row and clipped the tools.
     if(forceChips){
      if(!kk.__disp)kk.__disp=kk.style.display||'flex';
      kk.style.setProperty('display','none','important');
     }else if(kk.__disp){kk.style.display=kk.__disp}
     meshVis=getComputedStyle(kk).display!=='none'&&kk.getBoundingClientRect().height>0;
    }
   }catch(e){}
   /* Panels that are a short list of choices put that list in the step row and keep the rest of
      themselves behind the ⋯ chip (the card). الخامات puts its categories here and its swatches in
      the strip; الإضاءة puts نهار/غروب/ليل and ظلال here. The elements are the app's own, moved, so
      their handlers come with them, and each one remembers the panel it came from. */
   var mtp=document.getElementById('mtp');
   var lp=document.getElementById('lp');
   /* The app does not always clear its own current-panel marker when the mode changes: switching to نمذجة
      with خامات open left rs-cur on #mtp, so this row kept the swatches up and the step row grown over a step
      that was gone, which is the state he filmed. The mode the step was opened in is remembered, and a mode
      change counts as the step closing until the app clears the marker or the step is opened again. */
   var activeMode=null;
   try{var onT=document.querySelector('#rs-modes button.on');activeMode=onT?(onT.getAttribute('data-k')||null):null}catch(e){}
   var rawMat=!!(openEl&&openEl.id==='mtp');
   if(!rawMat){if(matClosedMode!==activeMode){matSuppress=false;matMode=null}}
   else if(matMode===null)matMode=activeMode;
   else if(activeMode!==matMode)matSuppress=true;
   else matSuppress=false; // back in the mode the step belongs to: the marker is trustworthy again
   /* the lock a mode-switch tap sets, applied last so nothing above can lift it: it outlives any blink of
      the app's marker, and only a tap on الخامات in that same mode lifts it (see the tab listener) */
   if(matSuppress&&matClosedMode===null&&activeMode)matClosedMode=activeMode;
   if(matClosedMode&&activeMode===matClosedMode)matSuppress=true;
   var matOpen=rawMat&&!matSuppress;
   /* a panel the app left behind must not count as the current one either: with the marker still on #mtp the
      card's own show test went true and the app's whole material panel appeared over the canvas at 12 fps.
      Dropping the stale marker here keeps every row and the card agreed on what is open. */
   if(matSuppress&&openEl&&openEl.id==='mtp')openEl=null;
   matOpenNow=matOpen;
   if(!matOpen)matMore=false;
   if(!(openEl&&openEl.id==='lp'))lightMore=false;
   var lightOpen=!!(openEl&&openEl.id==='lp');
   /* الخامات: mirrors, like lighting. The panel stays exactly where the app put it and is never
      rearranged - on the current base, moving its children into the strip leaves the sheet empty and
      strips the rest of its content. The step row carries its categories, the strip carries its
      swatches, and every one of them presses the panel's own button. The swatch chips are drawn by
      me from the panel's own canvases (a copy, not a move). */
   if(!mmir){
    mmir=mk('div','ks-lmir',cats);
    mmir.style.cssText='display:none;flex:1 1 auto;align-items:center;gap:6px;min-width:0';
   }
   if(matOpen&&mtp){
    var catBtns=[];
    [].slice.call(mtp.children).forEach(function(c){
     if(c.tagName!=='DIV')return;
     if(c.querySelector('canvas'))return;
     var bs=[].slice.call(c.querySelectorAll('button'));
     if(bs.length>2)catBtns=bs;
    });
    var sig=catBtns.map(function(b){return (b.textContent||'').trim()+(b.className||'')}).join('|');
    if(sig!==mmir.__sig){
     mmir.innerHTML='';
     catBtns.forEach(function(src){
      var m=mk('button','ks-lbtn',mmir);m.type='button';
      m.textContent=(src.textContent||'').trim();
      m.classList.toggle('on',/(^|\s)(on|active|sel)(\s|$)/.test(src.className||''));
      m.addEventListener('click',function(ev){
       ev.preventDefault();ev.stopPropagation();
       try{src.click()}catch(e){}
       setTimeout(paint,90);
      });
     });
     mmir.__sig=sig;
    }
    var swBtns=[];
    [].slice.call(mtp.querySelectorAll('button')).forEach(function(b){
     if(b.querySelector('canvas'))swBtns.push(b);
    });
    var ssig=swBtns.length+'|'+swBtns.map(function(b){return (b.textContent||'').trim()}).join(',');
    if(ssig!==sw.__sig){
     sw.innerHTML='';
     swBtns.forEach(function(src){
      var b=mk('button','',sw);b.type='button';
      var srcCv=src.querySelector('canvas');
      var cv=document.createElement('canvas');cv.width=48;cv.height=48;
      cv.style.cssText='width:24px;height:24px;border-radius:7px;display:block';
      try{var cx2=cv.getContext('2d');if(cx2&&srcCv)cx2.drawImage(srcCv,0,0,48,48)}catch(e){}
      b.appendChild(cv);
      var nm=(src.textContent||'').trim();
      if(nm)b.title=nm;
      b.classList.toggle('on',/(^|\s)(on|active|sel)(\s|$)/.test(src.className||''));
      b.addEventListener('click',function(ev){
       ev.preventDefault();ev.stopPropagation();
       try{src.click()}catch(e){}
       setTimeout(paint,90);
      });
     });
     sw.__sig=ssig;
    }
    /* md-mat paints the 45 thumbnails after the panel opens, two per tick, and this row does not show the
       app's swatch canvases: it draws copies of them with drawImage. The pixels therefore land after the
       chips are built and the copies would stay blank. window.__swPainted counts md-mat's paints, so when
       it moves the copies are redrawn in place from their own source canvases. Rebuilding the row here
       instead would recreate 45 canvases and re-attach 45 listeners on every tick, which costs more than
       the slow paint it is meant to cover. On a build without md-mat's change the counter stays 0 and
       nothing here runs. */
    var swPainted=window.__swPainted|0;
    if(sw.__painted!==swPainted){
     sw.__painted=swPainted;
     for(var si=0;si<sw.children.length&&si<swBtns.length;si++){
      var dcv=sw.children[si].firstChild,dsrc=swBtns[si].querySelector('canvas');
      if(dcv&&dcv.tagName==='CANVAS'&&dsrc){
       try{var dcx=dcv.getContext('2d');dcx.clearRect(0,0,dcv.width,dcv.height);dcx.drawImage(dsrc,0,0,dcv.width,dcv.height)}catch(e){}
      }
     }
    }
   }else{
    if(mmir.__sig){mmir.__sig='';mmir.innerHTML=''}
    if(sw.__sig){sw.__sig='';sw.innerHTML='';sw.__painted=-1}
   }
   mmir.style.display=(matOpen&&mtp)?'flex':'none';
   /* الإضاءة keeps its own panel intact and gets mirrors in the step row instead: moving #lp's
      children around shifts the indexes the app's own lighting code walks, which crashed the page.
      Each mirror is a thin button that presses the panel's real one, so the app stays the owner. */
   if(!lmir){
    lmir=mk('div','ks-lmir',cats);
    lmir.style.cssText='display:none;flex:1 1 auto;align-items:center;gap:8px;min-width:0';
   }
   if(lightOpen&&lp&&!lmir.__built){
    lmir.innerHTML='';
    var todB=[],shB=null;
    [...lp.children].forEach(function(c){
     if(c.tagName==='DIV'&&c.querySelectorAll('button').length===3&&!c.querySelector('input'))todB=[...c.querySelectorAll('button')];
     if(c.tagName==='BUTTON'&&(c.textContent||'').trim()==='ظلال')shB=c;
    });
    var addMir=function(src,label){
     var m=mk('button','ks-lbtn',lmir);m.type='button';m.textContent=label;m.__src=src;
     m.addEventListener('click',function(ev){
      ev.preventDefault();ev.stopPropagation();
      try{src.click()}catch(e){}
      setTimeout(paint,80);
     });
     return m;
    };
    todB.forEach(function(b){addMir(b,(b.textContent||'').trim())});
    if(shB)addMir(shB,'ظلال');
    lmir.__built=true;
   }
   lmir.style.display=lightOpen?'flex':'none';
   if(lightOpen)[...lmir.children].forEach(function(m){
    var on=m.__src&&/(^|\s)(on|active|sel|is-on)(\s|$)/.test(m.__src.className||'');
    m.classList.toggle('on',!!on);
   });
   if(!lightOpen)lmir.__built=false;
   /* الجودة: the chip's own target (#bq) does not exist in the app, so quality has never been
      reachable. The app's quality control is the button inside the cinema panel (opened by the
      hidden #cinopen). The row mirrors that button - press it and the app changes the level - and
      the ⋯ chip brings the rest of that panel into the card, with its own styling overridden so it
      reads as part of the card instead of a floating window. */
   if(!qmir){
    qmir=mk('div','ks-lmir',cats);
    qmir.style.cssText='display:none;flex:1 1 auto;align-items:center;gap:8px;min-width:0';
   }
   if(qualOpen){
    var cp2=cinePanel();
    qmir.innerHTML='';
    var hasQ=false;
    if(cp2){
     [].slice.call(cp2.querySelectorAll('button')).forEach(function(src){
      var t=(src.textContent||'').trim();
      if(t==='×'||t==='✕'||t==='')return;
      var isQ=/^الجودة/.test(t);
      var isDof=t.indexOf('عمق الميدان')>=0;
      var isCol=t.indexOf('تصحيح الألوان')>=0;
      if(!isQ&&!isDof&&!isCol)return;
      if(isQ)hasQ=true;
      var m=mk('button','ks-lbtn',qmir);m.type='button';
      m.textContent=t.replace(/\([^)]*\)/g,'').replace(/^[^A-Za-z\u0600-\u06FF]+/,'').replace(/\s+/g,' ').trim();
      m.classList.toggle('on',!/مقفول|مغلق|مقفلة/.test(t));
      m.addEventListener('click',function(ev){
       ev.preventDefault();ev.stopPropagation();
       try{src.click()}catch(e){}
       var pp=cinePanel();if(pp)pp.style.display='none';
       setTimeout(paint,90);
      });
     });
    }
    if(!hasQ){
     var hint=mk('span','',qmir);
     hint.textContent='الجودة جوه عمق الميدان';
     hint.style.cssText='font:600 11px system-ui,sans-serif;color:#8b93a0;padding:0 4px 0 0;white-space:nowrap';
     qmir.insertBefore(hint,qmir.firstChild);
    }
    var qx=mk('button','ks-lbtn',qmir);qx.type='button';qx.textContent='✕';qx.style.padding='0 10px';
    qx.addEventListener('click',function(ev){ev.preventDefault();ev.stopPropagation();qualOpen=false;qualMore=false;qualPanelOut();paint()});
    if(qualMore)qualPanelIntoCard();else qualPanelOut();
    qualWas=true;
   }else if(qualWas){qualWas=false;qualPanelOut()}
   qmir.style.display=qualOpen?'flex':'none';
   if(!pmir){
    pmir=mk('div','ks-lmir',cats);
    pmir.style.cssText='display:none;flex:1 1 auto;align-items:center;gap:6px;min-width:0';
   }
   if(perfOpen){
    var lp2=perfPanel();
    var tb=perfTierBtns(lp2);
    pmir.innerHTML='';
    tb.forEach(function(src){
     var m=mk('button','ks-lbtn',pmir);m.type='button';
     m.textContent=(src.textContent||'').trim();
     m.classList.toggle('on',perfTierNow()===TIER_KEY[(src.textContent||'').trim()]);
     m.addEventListener('click',function(ev){
      ev.preventDefault();ev.stopPropagation();
      var pp=perfPanel();var bb=perfTierBtns(pp).filter(function(x){return (x.textContent||'').trim()===m.textContent})[0];
      if(bb){try{bb.click()}catch(e){}}
      if(pp)pp.style.display='none';
      setTimeout(paint,80);
     });
    });
    var px=mk('button','ks-lbtn',pmir);px.type='button';px.textContent='✕';px.style.padding='0 10px';
    px.addEventListener('click',function(ev){ev.preventDefault();ev.stopPropagation();perfOpen=false;perfMore=false;perfPanelOut();paint()});
    if(perfMore)perfPanelIntoCard();else perfPanelOut();
    perfWas=true;
   }else if(perfWas){perfWas=false;perfPanelOut()}
   pmir.style.display=perfOpen?'flex':'none';
   var listRow=matOpen||lightOpen||qualOpen||perfOpen;
   /* The nav row (#rs-tabs) is never hidden: hiding navigation the moment a step opens traps him in the
      step, and he wants the interface to stay put while he works. The material step takes a second line
      above the nav row instead, categories on the first line and swatches on the second, and the step row
      grows by one STEP while it is open. The swatch row lives in #ks-bar otherwise, so it is moved back
      when the step closes rather than duplicated. */
   if(!matRow)matRow=mk('div','ks-mat',step);
   if(matOpen){
    sw.style.display='flex';
    if(sw.parentElement!==matRow)matRow.appendChild(sw);
    matRow.style.display='flex';
    step.classList.add('mat2');card.classList.add('mat2');
   }else{
    /* unconditional on every pass: whatever the app forgot, the closed state is rebuilt from scratch here */
    sw.style.display='none';
    if(matRow){matRow.style.display='none';if(sw.parentElement!==bar)bar.appendChild(sw)}
    step.classList.remove('mat2');card.classList.remove('mat2');
   }
   cats.style.display=listRow?'flex':'none';
   tabs.style.removeProperty('display');
   listMore.style.display=listRow?'flex':'none';
   var sizeStep=meshPanel&&!meshMore&&!meshVis;
   meshRow.style.display=sizeStep?'flex':'none';
   axRow.style.display=sizeStep?'flex':'none';
   var axOn=sizeStep&&!step.classList.contains('mat2');
   step.classList.toggle('ax2',axOn);card.classList.toggle('ax2',axOn);
   if(axOn)axSync();
   // while the categories are in the step row, the tool's own item chips must not share it
   chips.style.display=(sizeStep||listRow)?'none':'flex';
   step.classList.toggle('hide',((meshVis||!items)&&!sizeStep&&!listRow)||(listRow&&!cats.children.length));
   card.classList.toggle('nostep',(!items||meshVis)&&!listRow);
   back.style.display=(appMesh&&forceChips&&items&&!sizeStep)?'flex':'none';
   card.classList.toggle('show',(!!openEl||(qualOpen&&qualMore)||(perfOpen&&perfMore))&&!(meshPanel&&!meshMore)&&!(matOpen&&!matMore)&&!(lightOpen&&!lightMore)&&!(qualOpen&&!qualMore)&&!(perfOpen&&!perfMore));
   var chevEl=document.getElementById('ks-chev');
   var over=card.classList.contains('show')&&(card.scrollHeight-card.clientHeight>6)&&(card.scrollTop+card.clientHeight<card.scrollHeight-8);
   card.classList.toggle('more',!!over);
   if(chevEl){
    chevEl.style.display=over?'block':'none';
    if(over){var cr=card.getBoundingClientRect();chevEl.style.bottom=Math.max(0,(window.innerHeight-cr.bottom)+2)+'px'}
   }
   if(sizeStep)syncMesh();
   try{
    var ly=document.getElementById('lyp');
    bLayers.classList.toggle('on',!!(openEl&&ly&&(ly===openEl||ly.contains(openEl))));
   }catch(e){}
  }
  // a tap anywhere but the card and the two rows closes it, using the panel's own close button so
  // the app resets its own state; a tap on the strip or the step row never closes it, because that
  // is how a layer gets picked and a tool used without losing the tree
  window.__kkDbg={pd:0,closed:0};
  function outside(ev){
   window.__kkDbg.pd++;
   try{
    if(!card.classList.contains('show'))return;
    var t=ev.target;
    if(!t||card.contains(t)||bar.contains(t)||step.contains(t))return;
    if(t.closest&&t.closest('#rs-modes,#rs-top'))return;
    var open=live.querySelector('.rs-cur');if(!open)return;
    var cands=[open.querySelector('.ku-h button'),open.querySelector('button.px'),document.getElementById('mdx')];
    for(var i=0;i<cands.length;i++){if(cands[i]){try{cands[i].click()}catch(e){}}}
    setTimeout(function(){
     try{
      var still=live.querySelector('.rs-cur');
      if(still){still.classList.remove('rs-cur','show');still.style.display='none'}
      paint();
     }catch(e){}
    },80);
    window.__kkDbg.closed++;
    setTimeout(function(){try{paint()}catch(e){}},60);
   }catch(e){}
  }
  document.addEventListener('pointerdown',outside,true);
  document.addEventListener('touchstart',outside,{capture:true,passive:true});
  setInterval(function(){try{paint()}catch(e){}},180);
  try{new MutationObserver(function(){try{chips.scrollLeft=0;paint()}catch(e){}}).observe(grid,{childList:true})}catch(e){}
  try{new MutationObserver(function(){try{paint()}catch(e){}}).observe(live,{childList:true,subtree:true,attributes:true,attributeFilter:['class','style']})}catch(e){}

  /* A tap on a tab is the app's; it renders that tab's items into the grid, and the grid is the
     step row, so nothing else has to happen. The only thing added here is the ripple of the
     chosen tab, which md-shell paints itself. */
  /* إضاءة: the chip's target (#bli) was a button in the old floating panel and is not in the page
     any more, so the tap did nothing. The panel behind it (#lp) is alive; the tap opens it here,
     the same way the old button did, and the app's own handler never sees the dead target. */
  grid.addEventListener('click',function(ev){
   var b=ev.target.closest&&ev.target.closest('button');if(!b)return;
   if((b.textContent||'').trim()!=='إضاءة')return;
   ev.preventDefault();ev.stopPropagation();
   if(openLp())setTimeout(function(){try{paint()}catch(e){}},120);
  },true);

  paint();
 }
 boot();
})();
