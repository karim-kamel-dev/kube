/* md-shell3.js - the shell the component contract describes (SHELL-CONTRACT.md), carried as a module
   so tools/bundle-startup.js puts it into kk-start-3.js: a rebuild takes it with it instead of
   overwriting a hand-edited page.
   It only runs on the lab page; ready-room-v2.html keeps the shell it has.
   Regions owned: kv-hud, kv-rail, kv-rail-controls, kv-windows/kv-window-props, kv-window-stack,
   kv-library, kv-uv2d, kv-load, kv-dialog. Nothing outside them. */
(function(){
 if (window.__labShell3) return; window.__labShell3 = 1;
 if (!/ready-room-lab\.html/.test(location.pathname) && !window.__labShell) return;
 /* the build fingerprint the hud shows for three seconds on load: the short commit that carries this file */
 /* the build text is the stamp the page itself loaded (?v=xxxxxxxx on its scripts), so it can never drift from the published version */
 window.__SHELL_BUILD = (function(){ try{ var sc=document.getElementsByTagName('script'); for(var i=0;i<sc.length;i++){ var m=/\?v=([0-9a-f]{8})/.exec(sc[i].getAttribute('src')||''); if(m) return m[1] } }catch(e){} return 'غير معروفة' })();
 var d = document;
 /* the page sets these before boot; set them here too so a regenerated page still gets them */
 ['Lib','ModsWin','Props','Rail','Ref','RefSave','ShareCap','StackEye','SvToast'].forEach(function(k){
   if (window['__lab'+k] == null) window['__lab'+k] = 1;
 });
 /* regions, if the page does not already carry them */
 if (!d.getElementById('kv-rail')) {
   var c = d.getElementById('c');
   if (c && !d.getElementById('kv-canvas')) {
     var wrap = d.createElement('div'); wrap.id = 'kv-canvas';
     c.parentNode.insertBefore(wrap, c); wrap.appendChild(c);
   }
   var host = d.body, top = d.getElementById('top');
   var mk = function(tag, id, role){
     var el = d.createElement(tag); el.id = id;
     if (role) { el.setAttribute('role','status'); el.setAttribute('aria-live','polite'); }
     host.insertBefore(el, top || null); return el;
   };
   mk('div','kv-hud','status');
   mk('div','kv-rail'); mk('div','kv-rail-controls');
   var w = mk('div','kv-windows');
   var p = d.createElement('section'); p.id='kv-window-props'; p.setAttribute('aria-label','خصائص'); w.appendChild(p);
   var st = d.createElement('section'); st.id='kv-window-stack'; w.appendChild(st);
   mk('div','kv-library'); mk('div','kv-uv2d'); mk('div','kv-load'); mk('div','kv-dialog');
 }
})();

/* kube shell v1: the regions the contract names, built from the design numbers.
   Owned regions here: kv-hud, kv-rail, kv-windows/kv-window-props. Nothing outside them. */
(function(){
 /* the kube shell owns the lab page. On any other page it used to run anyway and delete the
    shell that page ships with (its panels went to data-kv-off), so ready-room-v2.html had no
    interface at all. Gated here, the old shell on v2 is untouched. */
 if(!/ready-room-lab\.html/.test(location.pathname))return;
 if(window.__kvShell)return; window.__kvShell=1;
 var d=document;
 /* the old panels the contract deletes */
 ['rs-top','rs-modes','rs-fps','rs-sheet','rs-tabs','faces','fedit','qp','vp','kp','cp','lp','bot','mdit',
  'rs-vm','cagedbgbtn','labrailwrap','lab-card','lab-mods','lab-ref','lab-props','lab-lib','lab-stack-pause'].forEach(function(id){
   var e=d.getElementById(id); if(e){e.style.setProperty('display','none','important');e.setAttribute('data-kv-off','1')}
 });
 var FONT='"IBM Plex Sans Arabic",system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif';
 var CSS=[
  '#kv-canvas{position:fixed!important;inset:0!important;z-index:0!important;pointer-events:none!important}',
  '#kv-canvas>#c{pointer-events:auto!important;touch-action:none!important}',
  '#kv-hud{position:fixed!important;left:0!important;right:0!important;top:0!important;height:0!important;z-index:240!important;pointer-events:none!important;display:flex!important;flex-direction:column!important;align-items:center!important;gap:8px!important;padding-top:8px!important;box-sizing:border-box!important}',
  '#kv-hud .m{pointer-events:auto;height:44px;min-height:44px;box-sizing:border-box;max-width:min(354px,calc(100vw - 24px));background:rgba(20,22,26,.94);backdrop-filter:none;border:1px solid #1d2735;border-radius:12px;padding:0 12px;font:500 13px/19px '+FONT+';color:#dbe6f2;direction:rtl;display:flex;align-items:center;gap:8px;transform:translateY(-8px);opacity:0;transition:transform .18s ease,opacity .18s ease}',
  '#kv-hud .m.on{transform:none;opacity:1}',
  '#kv-hud .m button{width:44px;height:44px;border:0;background:transparent;color:#8fa0b6;font:400 15px/1 '+FONT+';border-radius:10px}',
  'html,body{font-family:'+FONT+'!important}',
  'html,body{background:rgb(11,14,18)!important}',
  /* generation 21: the fps badge is 44x18, 11px, and only on ?debug=1 */
  '#qfps{position:fixed!important;left:8px!important;top:8px!important;width:44px!important;height:12px!important;line-height:12px!important;font-size:11px!important;text-align:center!important;display:none!important;overflow:hidden!important;z-index:209!important;background:rgba(11,14,18,.6)!important;border-radius:6px!important;color:#9BA7B7!important}',
  '#kv-dialog button{min-width:48px!important;min-height:48px!important;flex:0 0 auto!important;font-size:13px!important}',
  /* the app builds its restore prompt as a .ku-card inside the region; it carries its own width and a
     negative offset, which pushed 72px of it off the left of the screen. The region is 240x160 and the
     card is a plain block inside it. */
  '#kv-dialog .ku-card{position:static!important;left:auto!important;right:auto!important;top:auto!important;bottom:auto!important;transform:none!important;width:240px!important;height:160px!important;max-width:240px!important;max-height:160px!important;margin:0!important;padding:12px!important;box-sizing:border-box!important;overflow:hidden!important;display:flex!important;flex-flow:row wrap!important;align-content:center!important;justify-content:center!important;gap:8px!important;border-radius:14px!important;background:rgba(20,22,26,.96)!important}',
  '#kv-dialog .ku-card *{max-width:100%!important;box-sizing:border-box!important}',
  '#kv-dialog .ku-card>span{width:100%!important;text-align:right!important;flex:0 0 auto!important}',
  '#kv-dialog .ku-card button{flex:0 0 auto!important;width:auto!important;min-width:96px!important;min-height:48px!important;height:48px!important;border:0!important;border-radius:12px!important;font:600 13px/19px '+FONT+'!important;margin:0!important;padding:0 16px!important}',
  '#kv-scrim{position:fixed!important;left:0!important;top:0!important;width:100%!important;height:100%!important;background:rgba(0,0,0,.48)!important;z-index:199!important;display:none}',
  '#ed-selm{display:none!important}',
  '#kv-dialog *{font-size:13px!important;line-height:19px!important}',
  /* the app re-shows these with an inline display after the hide list runs; a stylesheet !important wins */
  '#rs-vm,#rs-fps,#cagedbgbtn,#rs-top,#rs-modes,#rs-sheet,#rs-tabs,#faces,#qp,#vp,#kp,#cp,#lp{display:none!important}',
  '#kv-rail{position:fixed!important;right:6px!important;top:auto!important;bottom:8px!important;height:auto!important;background:rgba(11,14,18,.98)!important;width:48px!important;z-index:210!important;display:flex!important;flex-direction:column!important;gap:8px!important;padding:0!important;box-sizing:border-box!important;overflow:visible!important;overscroll-behavior:contain}',
  /* the rail background is .98 rather than opaque on purpose: Chrome culls the fixed canvas layer
     wherever it treats the rail as a fully opaque occluder, and the culled rect comes out 295px too
     high, which leaves a #0B0E12 strip over the canvas above the rail. At .98 the rendered colour
     over the canvas is still rgb(11,14,18) (11.2/14.2/18.2 rounds to 11/14/18) and no cull happens. */
  '#kv-rail::-webkit-scrollbar{display:none}',
  '#kv-rail .t{position:relative;flex:0 0 auto;height:48px;justify-content:flex-start;padding:0 12px;gap:12px;display:flex;align-items:center;justify-content:center;background:transparent;border:0;padding:0;color:#c7d2e0;font-size:24px;line-height:1}',
  '#kv-rail .t .ic{width:48px;height:48px;display:flex;align-items:center;justify-content:center;border-radius:10px;background:transparent;transition:transform .14s cubic-bezier(.2,0,0,1)}',
  '#kv-rail .t.down .ic{transform:scale(1.18)}',
  '#kv-rail .t{box-sizing:border-box!important;border:1px solid transparent!important}',
  '#kv-rail .t[data-on="1"]{background:rgba(168,224,99,.2)!important;border:1px solid rgba(168,224,99,.42)!important;border-radius:16px!important;box-shadow:none!important}',
  /* gen 43 #6: library / add / layers / export are neutral rows - armed they are a grey wash, never green */
  '#kv-rail .t[data-on="1"][data-k="library"],#kv-rail .t[data-on="1"][data-k="add"],#kv-rail .t[data-on="1"][data-k="layers"],#kv-rail .t[data-on="1"][data-k="export"]{background:rgba(220,228,238,.14)!important;border-color:rgba(220,228,238,.28)!important}',
  '#kv-rail .t[data-on="1"][data-k="library"] .nm,#kv-rail .t[data-on="1"][data-k="add"] .nm,#kv-rail .t[data-on="1"][data-k="layers"] .nm,#kv-rail .t[data-on="1"][data-k="export"] .nm{color:#DCE4EE!important}',
  '#kv-rail .t[data-on="1"] .ic{background:transparent!important;color:#C9F58C!important;box-shadow:none!important}',
  /* generation 21: the name lives inside the armed row only, next to the icon. No text outside the rail. */
  '#kv-rail .t .nm{display:none!important}',
  '#kv-rail.armed .t[data-on="1"]{justify-content:flex-start!important;padding:0 4px 0 0!important;gap:4px!important}',
  '#kv-rail.armed .t[data-on="1"] .ic{transform:translateX(4px)!important;flex:0 0 48px}',
  '#kv-rail.armed .t[data-on="1"] .nm{display:block!important;position:static!important;opacity:1!important;transform:none!important;background:transparent!important;border:0!important;padding:0!important;font:500 13px/19px '+FONT+'!important;color:#C9F58C!important;white-space:nowrap}',
  /* gen 48: the armed row wears the colour of the mode it is in. Green is the object mode's accent; in
     edit mode the accent is #C9A0F0, and the document forbids the two on one screen. */
  '#kv-rail.ed .t[data-on="1"]{background:rgba(201,160,240,.2)!important;border:1px solid rgba(201,160,240,.42)!important}',
  '#kv-rail.ed .t[data-on="1"] .nm{color:#C9A0F0!important}',
  '#kv-rail.ed .t[data-on="1"] .ic{color:#C9A0F0!important}',
  /* gen 51, 2eh: the context strip owns that space while it is on screen - the rail stays locked at 48,
     the armed row keeps its 20% fill and its mode-coloured icon but not the horizontal name, and the rail
     only goes back to 104 120ms after the strip has gone. */
  '#kv-rail.ctx.armed .t[data-on="1"]{justify-content:center!important;padding:0!important}',
  '#kv-rail.ctx.armed .t[data-on="1"] .ic{transform:none!important;flex:0 0 48px}',
  '#kv-rail.ctx.armed .t[data-on="1"] .nm{display:none!important}',
  /* gen 48 kept the rail closed in edit mode on the arithmetic (an expanded rail starts at 256 and the
     edit card runs 60..300), so edit mode never wears the name even when the row is armed. */
  '#kv-rail.ed.armed .t[data-on="1"]{justify-content:center!important;padding:0!important}',
  '#kv-rail.ed.armed .t[data-on="1"] .ic{transform:none!important;flex:0 0 48px}',
  '#kv-rail.ed.armed .t[data-on="1"] .nm{display:none!important}',
  '#kv-rail-controls{border-left:0!important;box-sizing:border-box!important;position:fixed!important;right:48px!important;top:0!important;bottom:0!important;width:0!important;z-index:205!important;overflow:hidden!important;background:rgba(11,16,23,.98)!important;border-left:0!important;transition:width .22s cubic-bezier(.05,.7,.1,1)!important}',
  '#kv-rail-controls.on{width:104px!important}',
  '#kv-windows{position:fixed!important;inset:0!important;z-index:9002!important;pointer-events:none!important}',
  /* generation 23: the object card is properties + delete only: 240 x 270 = 48 header + 168 (3x56 rows) + 4 + 44 delete + 6 */
  '#kv-window-props{position:fixed!important;left:12px!important;bottom:8px!important;width:240px!important;height:358px!important;z-index:218!important;padding:8px 0 2px!important;max-height:none!important;box-sizing:border-box!important;display:none;flex-direction:column!important;background:rgba(20,22,26,.94)!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;border:0!important;border-radius:14px!important;box-shadow:0 8px 24px rgba(0,0,0,.45)!important;pointer-events:auto!important;overflow:hidden!important;direction:rtl}',
  '#kv-window-props[data-on="1"]{display:flex!important}',
  '#kv-window-props .tb{height:48px!important;flex:0 0 48px!important;display:flex;align-items:center;gap:0;padding:0 8px 0 4px;border-bottom:0;font:600 14px/20px '+FONT+';color:#dbe6f2;direction:rtl}',
  '#kv-window-props .tb .x{margin-inline-start:auto;width:44px;height:44px;flex:0 0 44px;border:0;background:transparent;color:#8fa0b6;font:400 15px/1 '+FONT+';border-radius:10px}',
  '#kv-window-props .tb #kv-props-title{font:600 14px/20px '+FONT+'!important;white-space:nowrap;flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;margin-inline-end:auto;text-align:right}',
  '#kv-window-props .bd{display:flex!important;flex-direction:column!important;padding:0 8px 6px!important;box-sizing:border-box!important;overflow:hidden!important;width:100%!important;gap:0!important;direction:rtl}',
  '#kv-window-props .row{display:flex;align-items:center;gap:4px;width:224px;height:56px;flex:0 0 56px;box-sizing:border-box;min-width:0}',
  '#kv-window-props .row .lb{flex:0 0 56px;font:500 13px/19px '+FONT+';color:#c7d2e0;text-align:right;white-space:nowrap}',
  '#kv-window-props .row .u{flex:0 0 20px;background:none!important;border:0!important;font:400 11px/16px '+FONT+';color:#9BA7B7;text-align:center;direction:ltr}',
  '#kv-window-props .cell{flex:0 0 44px;width:44px;height:44px;box-sizing:border-box;padding:2px;border-radius:12px;background:rgba(0,0,0,.26);border:1px solid rgba(255,255,255,.07);display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;touch-action:none;cursor:ew-resize}',
  '#kv-window-props .cell .ax{font:600 10px/12px '+FONT+';color:#9BA7B7}',
  '#kv-window-props .cell .v{font:500 13px/16px '+FONT+';color:#dbe6f2;font-variant-numeric:tabular-nums;direction:ltr;unicode-bidi:isolate;white-space:nowrap}',
  /* generation 22: the numeric keypad, 4x4 = 16 keys 52x44 in 220x188, inside the 352-tall input state */
  '#kv-window-props[data-in="1"]{height:352px!important;padding:0!important}',
  '#kv-window-props .in{display:none;flex-direction:column;flex:0 0 auto;width:100%;box-sizing:border-box;padding:0 8px;direction:rtl}',
  '#kv-window-props[data-in="1"] .in{display:flex}',
  '#kv-window-props[data-in="1"] .bd{display:none!important}',
  /* gen 39 #4: name 56 + 4 + unit 20 + 4 + cell 92 + 4 + sign 44 = 224, so nothing floats and the number
    sits against its unit: name 188..244, unit 164..184, cell 68..160, sign 20..64 */
  '#kv-window-props .in .vrow{height:56px;flex:0 0 56px;display:flex;align-items:center;gap:4px;width:224px;box-sizing:border-box;justify-content:flex-start}',
  '#kv-window-props .in .vrow .l{flex:0 0 56px;font:500 13px/19px '+FONT+';color:#c7d2e0;text-align:right}',
  '#kv-window-props .in .vrow .u{flex:0 0 20px;font:400 11px/16px '+FONT+';color:#9BA7B7;text-align:center}',
  '#kv-window-props .in .vrow .numb{flex:0 0 92px;width:92px;margin:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-width:0}',
  '#kv-window-props .in .vrow .numb .ax{font:600 10px/12px '+FONT+';color:#9BA7B7}',
  '#kv-window-props .in .vrow .b{font:500 13px/16px '+FONT+';color:#dbe6f2;font-variant-numeric:tabular-nums;direction:ltr;unicode-bidi:isolate;white-space:nowrap}',
  '#kv-window-props .in .vrow .sgn{width:44px;height:44px;flex:0 0 44px;box-sizing:border-box;border-radius:12px;border:1px solid rgba(255,255,255,.07);background:rgba(0,0,0,.26);color:#dbe6f2;font:600 15px/20px '+FONT+';padding:0}',
  '#kv-window-props .kpad{height:196px;flex:0 0 196px;display:flex;flex-direction:column;gap:4px;padding:4px 0;box-sizing:border-box;align-items:flex-start}',
  '#kv-window-props .krow{display:flex;gap:4px;width:224px;height:44px;flex:0 0 44px;flex-direction:row-reverse}',
  '#kv-window-props .krow button{width:72px;height:44px;flex:0 0 72px;box-sizing:border-box;border:1px solid rgba(255,255,255,.07);border-radius:12px;background:rgba(0,0,0,.26);color:#dbe6f2;font:500 15px/20px '+FONT+';padding:0}',
  '#kv-window-props .krow button.fn{color:#9BA7B7;font:500 13px/18px '+FONT+'}',
  '#kv-window-props .krow button.apply{background:rgba(168,224,99,.20);color:#C9F58C;font:600 13px/18px '+FONT+'}',
  '#kv-window-props .krow button.apply[disabled]{opacity:.4}',
  '#kv-window-props .ftr{height:52px;flex:0 0 52px;display:flex;align-items:center;gap:8px;width:224px;box-sizing:border-box}',
  '#kv-window-props .ftr button{height:44px;flex:1 1 0;border-radius:12px;border:1px solid rgba(255,255,255,.07);background:rgba(0,0,0,.26);color:#dbe6f2;font:600 13px/19px '+FONT+'}',
  '#kv-window-props .ftr button#kv-props-apply{background:rgba(168,224,99,.2);border-color:rgba(168,224,99,.42);color:#C9F58C}',
  '#kv-window-props .ftr button#kv-props-apply[disabled]{opacity:.4}',
  '#kv-window-props .row.flash{background:rgba(168,224,99,.2);border-radius:12px}',
  '#kv-window-props .del{flex:0 0 44px;width:224px;height:44px;margin:0;border:0;border-radius:12px;background:rgba(224,106,97,.12);color:#E06A61;font:600 13px/19px '+FONT+';display:flex;align-items:center;justify-content:center;gap:6px}',
  /* generation 25 rows: the name row and the material row are 44 each */
  '#kv-window-props .nrow,#kv-window-props .mrow{height:44px;flex:0 0 44px;width:224px;display:flex;align-items:center;gap:8px;box-sizing:border-box}',
  '#kv-window-props .nrow .lb,#kv-window-props .mrow .lb{flex:0 0 auto;font:500 13px/19px '+FONT+';color:#9BA7B7}',
  '#kv-window-props .nrow .val{margin-inline-start:auto;height:44px;min-width:44px;box-sizing:border-box;border-radius:12px;background:rgba(0,0,0,.26);color:#dbe6f2;font:500 13px/19px '+FONT+';display:flex;align-items:center;justify-content:center;padding:0 10px}',
  '#kv-window-props .mrow .chip{width:16px;height:16px;border-radius:4px;background:#8a8f98;flex:0 0 16px}',
  '#kv-window-props .mrow .val{margin-inline-start:auto;font:500 13px/19px '+FONT+';color:#dbe6f2}',
  '#kv-window-props .tb button.hd{width:44px;height:44px;flex:0 0 44px;border:0;background:transparent;color:#8fa0b6;border-radius:10px;display:flex;align-items:center;justify-content:center}',
  '#kv-window-props .tb button.hd[data-on="1"]{color:#C9F58C}',
  /* gen 37: the dimension line is the collapsed object card: 240x44 at top 732 (bottom 8), the same bottom
     edge the 358 card grows from, so expanding it is no jump */
  '#kv-dim{position:fixed;left:12px;top:auto;bottom:8px;width:240px;height:44px;box-sizing:border-box;display:none;align-items:center;gap:8px;padding:0 12px;background:rgba(20,22,26,.94);backdrop-filter:none;border:1px solid #1d2735;border-radius:12px;direction:rtl;pointer-events:auto;cursor:pointer;z-index:215;color:#dbe6f2}',
  '#kv-dim[data-on="1"]{display:flex}',
  '#kv-dim{flex-direction:column!important;align-items:flex-start!important;justify-content:center!important;gap:0!important;padding:0 12px!important}',
  '#kv-dim .l1{display:flex;align-items:center;gap:8px}',
  '#kv-dim .l2{font:400 11px/14px '+FONT+';color:#9BA7B7;direction:rtl}',
  '#kv-dim .l{font:500 11px/16px '+FONT+';color:#9BA7B7}',
  '#kv-dim .v{font:600 15px/20px '+FONT+';font-variant-numeric:tabular-nums;direction:ltr;unicode-bidi:isolate}',
  '#kv-dim .u{font:400 11px/16px '+FONT+';color:#9BA7B7}',
  /* generation 22: the row name chip, 44 high, 13px/600, 8px from the rail's left edge */
  '#kv-chip{position:fixed;display:none;height:44px;box-sizing:border-box;padding:0 12px;align-items:center;justify-content:center;background:rgba(20,22,26,.94);backdrop-filter:none;-webkit-backdrop-filter:none;border:1px solid #1d2735;border-radius:12px;font:600 13px/19px '+FONT+';color:#dbe6f2;white-space:nowrap;pointer-events:none;z-index:230;direction:rtl;max-width:229px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  /* generation 22: the count badge, 16x16, 10px/600, on the edit row, only above one */
  '#kv-rail .t .cnt{position:absolute;right:4px;top:4px;width:16px;height:16px;border-radius:8px;background:#A8E063;color:#0E1408;font:600 10px/16px '+FONT+';text-align:center;display:none;font-variant-numeric:tabular-nums}',
  '#kv-rail .t[data-cnt] .cnt{display:block}',
  '#kv-library,#kv-uv2d,#kv-load,#kv-window-stack{display:none!important}'
 ].join('');
 if(!d.getElementById('kv-font')){var lk=d.createElement('link'); lk.id='kv-font'; lk.rel='stylesheet'; lk.href='https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600&display=swap'; d.head.appendChild(lk)}
 var st=d.createElement('style'); st.id='kv-css'; st.textContent=CSS; d.head.appendChild(st);

 /* ---- kv-hud ---- */
 var hud=d.getElementById('kv-hud');
 window.kvApi={showMessage:function(text,kind,ms){
  if(!hud)return null;
  var m=d.createElement('div'); m.className='m'; m.textContent=text;
  
  hud.appendChild(m);
  requestAnimationFrame(function(){m.classList.add('on')});
  var t=setTimeout(kill,ms||2400);
  function kill(){clearTimeout(t); m.classList.remove('on'); setTimeout(function(){if(m.parentNode)m.parentNode.removeChild(m)},120)}
  return m;
 }};

 /* the build this page is: a cache can serve an old copy, and this tells anyone in a second which one they have */
 setTimeout(function(){ try{ window.kvApi.showMessage('نسخة '+(window.__SHELL_BUILD||'غير معروفة'),'info',3000) }catch(e){} },1200);

 /* ---- selection the shell owns ---- */
 var SEL=null;
 function meshOf(o){ if(!o)return null; if(o.geometry)return o; var q=[o]; while(q.length){var n=q.shift(); if(n.geometry)return n; if(n.children&&n.children.length)q.push.apply(q,n.children)} return null }
 var _sel=window.select;
 /* gen 36: the app selects the object itself (a group for a model, a mesh for a cube) and its gizmo moves
    that object. The shell used to keep the first mesh inside it, so the card read a child's local position
    and the app's gizmo moved the parent: two selections. SEL is now the same reference the app holds. */
 if(_sel){ window.select=function(o){ SEL=o||null; paintRail(); paintProps(); paintDim(); try{ selframePaint() }catch(e){}; return _sel.apply(this,arguments) } }

 /* ---- kv-rail: rows generated from the tool registry ---- */

 var SVG={
  library:'<rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/>',
  add:'<path d="M12 5v14M5 12h14"/>',
  layers:'<path d="M12 4l8 4-8 4-8-4 8-4Z"/><path d="M4 12l8 4 8-4"/><path d="M4 16l8 4 8-4"/>',
  chars:'<circle cx="12" cy="8" r="3.2"/><path d="M5.5 20a6.5 6.5 0 0 1 13 0"/>',
  measure:'<path d="M4 16 16 4M4 16h4M4 16v-4M20 8h-4M20 8v4"/>',
  export:'<path d="M12 16V4M12 4l-4 4M12 4l4 4"/><path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
  view:'<path d="M2.5 12S6 6.5 12 6.5 21.5 12 21.5 12 18 17.5 12 17.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.6"/>',
  edit:'<path d="M4 20l4-1 9.5-9.5a2.1 2.1 0 0 0-3-3L5 16l-1 4Z"/>',
  move:'<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>',
  rotate:'<path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v4h-4"/>',
  scale:'<path d="M4 20 20 4M20 4h-6M20 4v6M4 20h6M4 20v-6"/>',
  undo:'<path d="M9 7 4 12l5 5"/><path d="M4 12h9a6 6 0 0 1 0 12h-2"/>',
  redo:'<path d="M15 7l5 5-5 5"/><path d="M20 12h-9a6 6 0 0 0 0 12h2"/>'
 };

 /* generation 21: seven rows, no more. Moving, rotating and scaling are one row now - the gizmo is the
    switch - and undo/redo are one row too. A new tool goes in the library or the edit panel. */
 var TOOLS=[
  {k:'library',  n:'المكتبة'},
  {k:'add',      n:'إضافة'},
  {k:'layers',   n:'طبقات'},
  {k:'export',   n:'تصدير'},
  {k:'edit',     n:'أوبجكت / تعديل'},
  {k:'transform',n:'تحويل'},
  {k:'undo',     n:'تراجع / إعادة'}
 ];
 var rail=d.getElementById('kv-rail'), armed=null, rows={};
 /* gen 51, 2eh: the rail is 48 while the context strip is on screen, armed or not, and expands to 104
    only 120ms after the strip has gone. The strip hides with display:none and arrives on a 120ms opacity
    fade, so the gate reads both instead of trusting one flag. */
 var ctxHeld=false, ctxGoneAt=0;
 function ctxOnScreen(){
  try{ var e=d.getElementById('kv-ctx'); if(!e)return false;
   var s=getComputedStyle(e); return s.display!=='none' && parseFloat(s.opacity||'0')>0.02 }catch(err){return false}
 }
 function railSync(){
  var now=performance.now(), v=ctxOnScreen();
  if(v) ctxGoneAt=0; else if(!ctxGoneAt) ctxGoneAt=now;
  var held=!!(v||(ctxGoneAt&&(now-ctxGoneAt)<120));
  if(held!==ctxHeld){ ctxHeld=held; applyRailWidth(); try{ if(rail) rail.classList.toggle('ctx',held) }catch(err){} }
 }
 function railWidth(){ try{ if(rail&&rail.classList.contains('ed'))return 48 }catch(err){} return (armed&&!ctxHeld)?98:48 }
 function applyRailWidth(){ if(rail) rail.style.setProperty('width', railWidth()+'px','important'); try{ anchorChip() }catch(e){} }
 /* the app writes top/bottom/height on #kv-rail as an inline !important style, which beats the stylesheet.
    Generation 21 anchors the rail at the bottom with seven rows (7*48 + 6*8 = 384), so the shell owns those
    three values on the element itself and puts them back if anything rewrites the attribute. */
 function railGeometry(){
  if(!rail)return;
  rail.style.setProperty('top','auto','important');
  rail.style.setProperty('bottom','8px','important');
  rail.style.setProperty('height','384px','important');
 }
 try{ if(rail&&window.MutationObserver){ new MutationObserver(railGeometry).observe(rail,{attributes:true,attributeFilter:['style']}) } }catch(e){}
 /* ---- generation 32: the gizmo. Three 12x12 heads in the axis colours on 3px arms 56px from the
    centre, an invisible 44x44 hit around each head, and a 44x44 centre carrying a 20px mode icon. It is
    visible only while the transform row is armed, and it sits on the object centre in object mode or the
    selection centre in edit mode. A tap on the centre selects; it never changes the mode (spec 507). ---- */
 var GZ={mode:'move',el:null,built:false,axes:null,ctr:null};
 var GZ_COL={x:'#F0918E',y:'#C9F58C',z:'#7FB3F0'};
 var GZ_SVG={
  move:'<path d="M12 3v18M3 12h18M12 3l-2.5 2.5M12 3l2.5 2.5M12 21l-2.5-2.5M12 21l2.5-2.5M3 12l2.5-2.5M3 12l2.5 2.5M21 12l-2.5-2.5M21 12l-2.5 2.5"/>',
  rot:'<path d="M20 12a8 8 0 1 1-3.1-6.3"/><path d="M20 4v4h-4"/>',
  scale:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9 15 15 9M15 9h-4M15 9v4"/>'
 };
 function gzScreen(v){
  try{
   var c=d.getElementById('c'); if(!c)return null;
   var r=c.getBoundingClientRect();
   var q=v.clone().project(cam);
   return [r.left+(q.x+1)/2*r.width, r.top+(1-q.y)/2*r.height];
  }catch(e){return null}
 }
 function gzCentre(){
  try{
   if(window.edApi&&edApi.isOn&&edApi.isOn()){
    var sf=(edApi.selFaces?edApi.selFaces():[]);
    if(sf.length){
     var fc=edApi.fcent(), n=0, ax=0, ay=0, az=0;
     sf.forEach(function(i){ var q=fc[i]; if(!q)return; ax+=q[0]; ay+=q[1]; az+=q[2]; n++ });
     if(n)return new THREE.Vector3(ax/n, ay/n, az/n);
    }
    var pv=(edApi.pts?edApi.pts():[]);
    if(pv.length){
     var px=0,py=0,pz=0,m=0;
     pv.forEach(function(q){ px+=q.p[0]; py+=q.p[1]; pz+=q.p[2]; m++ });
     if(m)return new THREE.Vector3(px/m, py/m, pz/m);
    }
    return null;
   }
   if(!SEL)return null;
   var w=new THREE.Vector3();
   if(SEL.getWorldPosition) SEL.getWorldPosition(w); else w.copy(SEL.position);
   return w;
  }catch(e){return null}
 }
 function gzBuild(){
  if(GZ.built&&GZ.el&&GZ.el.isConnected)return GZ.el;
  var el=d.createElement('div'); el.id='kv-gizmo'; el.className='gizmo';
  el.style.cssText='position:fixed!important;left:0!important;top:0!important;width:100%!important;height:100%!important;pointer-events:none!important;z-index:9001!important;display:none';
  GZ.axes={};
  ['x','y','z'].forEach(function(k){
   var arm=d.createElement('div');
   arm.style.cssText='position:absolute;width:3px;height:56px;border-radius:2px;transform-origin:50% 100%;pointer-events:none;background:'+GZ_COL[k];
   var hit=d.createElement('div');
   hit.style.cssText='position:absolute;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;pointer-events:auto;touch-action:none';
   var head=d.createElement('div');
   head.style.cssText='position:absolute;left:50%;top:50%;width:12px;height:12px;margin:-6px 0 0 -6px;border-radius:50%;background:'+GZ_COL[k]+';pointer-events:none';
   hit.appendChild(head);
   el.appendChild(arm); el.appendChild(hit);
   GZ.axes[k]={arm:arm,hit:hit,ax:new THREE.Vector3(k==='x'?1:0,k==='y'?1:0,k==='z'?1:0)};
   gzWireHead(k,hit);
  });
  var ctr=d.createElement('div');
  ctr.style.cssText='position:absolute;width:44px;height:44px;margin:-22px 0 0 -22px;pointer-events:auto;touch-action:none;display:flex;align-items:center;justify-content:center;color:#DCE4EE';
  ctr.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+GZ_SVG[GZ.mode]+'</svg>';
  el.appendChild(ctr); GZ.ctr=ctr;
  (d.getElementById('kv-windows')||d.body).appendChild(el);
  GZ.el=el; GZ.built=true; return el;
 }
 function gzPaint(){
  /* gen 48: one gizmo in the whole app, and it is this one - it has to work in object mode and in edit
     mode, and the two rules that matter are the row's: it shows only while «تحويل» is armed, at the
     mesh's centre in object mode and at the selection's centre in edit mode. */
  var el=gzBuild();
  var inEdit=false; try{ inEdit=!!(window.edApi&&edApi.isOn&&edApi.isOn()) }catch(e){}
  var armedT=false; try{ armedT=(armed==='transform') }catch(e){}
  var c=armedT?gzCentre():null, p=c?gzScreen(c):null;
  try{ GZ.ctr.style.color=inEdit?'#C9A0F0':'#DCE4EE' }catch(e){}
  if(!p){ el.style.display='none'; return }
  el.style.display='block';
  GZ.ctr.style.left=p[0]+'px'; GZ.ctr.style.top=p[1]+'px';
  ['x','y','z'].forEach(function(k){
   var o=GZ.axes[k], q=gzScreen(c.clone().add(o.ax));
   var dx=q[0]-p[0], dy=q[1]-p[1], L=Math.hypot(dx,dy)||1, nx=dx/L, ny=dy/L;
   o.nx=nx; o.ny=ny; o.px=L;
   o.arm.style.left=(p[0]-1.5)+'px'; o.arm.style.top=(p[1]-56)+'px';
   o.arm.style.transform='rotate('+((Math.atan2(ny,nx)*180/Math.PI)+90).toFixed(1)+'deg)';
   o.hit.style.left=(p[0]+nx*56)+'px'; o.hit.style.top=(p[1]+ny*56)+'px';
  });
 }
 /* gen 48, the selection in object mode: a 2px frame in the mode colour around the whole mesh, no fill.
    It is a DOM outline over the object's projected bounds, because WebGL lines are 1px whatever width
    you ask for. Meshes only: the app hangs its own outline (a LineSegments) off the selected object and
    setFromObject would grow the box by it. */
 var SELF_EL=null;
 function selframeEl(){
  if(SELF_EL&&SELF_EL.isConnected)return SELF_EL;
  var e=d.createElement('div'); e.id='kv-selframe';
  var g={'position':'fixed','left':'0px','top':'0px','width':'0px','height':'0px','box-sizing':'border-box',
   'outline':'2px solid #A8E063','outline-offset':'-2px','background':'rgba(168,224,99,.2)','border':'0','border-radius':'0',
   'pointer-events':'none','display':'none','z-index':8998};
  Object.keys(g).forEach(function(k){ e.style.setProperty(k,g[k],'important') });
  d.body.appendChild(e); SELF_EL=e; return e;
 }
 function selframeBox(obj){
  try{
   var b=new THREE.Box3(), tmp=new THREE.Box3(), any=false;
   obj.updateMatrixWorld&&obj.updateMatrixWorld();
   obj.traverse(function(o){
    if(!o.isMesh||!o.geometry)return;
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
    if(!o.geometry.boundingBox)return;
    tmp.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
    if(any)b.union(tmp); else { b.copy(tmp); any=true }
   });
   return any?b:null;
  }catch(e){return null}
 }
 function selframePaint(){
  try{
   var el=selframeEl();
   var inEdit=false; try{ inEdit=!!(window.edApi&&edApi.isOn&&edApi.isOn()) }catch(e){}
   var b=(!inEdit&&SEL)?selframeBox(SEL):null;
   var c=d.getElementById('c');
   if(!b||!c){ el.style.setProperty('display','none','important'); return }
   var r=c.getBoundingClientRect();
   var mnx=1e9,mny=1e9,mxx=-1e9,mxy=-1e9;
   [b.min.x,b.max.x].forEach(function(x){[b.min.y,b.max.y].forEach(function(y){[b.min.z,b.max.z].forEach(function(z){
    var v=new THREE.Vector3(x,y,z).project(cam);
    var sx=r.left+(v.x+1)/2*r.width, sy=r.top+(1-v.y)/2*r.height;
    if(sx<mnx)mnx=sx; if(sx>mxx)mxx=sx; if(sy<mny)mny=sy; if(sy>mxy)mxy=sy;
   })})});
   /* the frame never leaves the canvas: an object bigger than the screen is clamped to its edges */
   var cl=Math.max(r.left,mnx), ct=Math.max(r.top,mny), cr=Math.min(r.left+r.width,mxx), cb=Math.min(r.top+r.height,mxy);
   if(cr<=cl||cb<=ct){ el.style.setProperty('display','none','important'); return }
   el.style.setProperty('left',Math.round(cl)+'px','important');
   el.style.setProperty('top',Math.round(ct)+'px','important');
   el.style.setProperty('width',Math.max(0,Math.round(cr-cl))+'px','important');
   el.style.setProperty('height',Math.max(0,Math.round(cb-ct))+'px','important');
   el.style.setProperty('display','block','important');
  }catch(e){}
 }
 try{ window.kvSelframe={paint:selframePaint} }catch(e){}
 function gzWireHead(k,hit){
  var start=null;
  hit.addEventListener('pointerdown',function(ev){
   var inEdit=false; try{ inEdit=!!(window.edApi&&edApi.isOn&&edApi.isOn()) }catch(e){}
   if(!inEdit){ try{ if(!SEL)return }catch(e){return} }
   ev.preventDefault(); ev.stopPropagation();
   /* in edit mode there is no object selection to read: the drag moves whatever the edit selection is */
   var w=new THREE.Vector3(); if(!inEdit){ if(SEL.getWorldPosition) SEL.getWorldPosition(w); else w.copy(SEL.position) }
   var o=GZ.axes[k];
   start={sx:ev.clientX, sy:ev.clientY, pos:w.clone(), nx:o.nx, ny:o.ny, px:o.px||1, edit:inEdit, last:0};
   try{ hit.setPointerCapture(ev.pointerId) }catch(e){}
  },true);
  hit.addEventListener('pointermove',function(ev){
   if(!start)return;
   ev.stopPropagation();
   var dx=ev.clientX-start.sx, dy=ev.clientY-start.sy;
   var along=dx*start.nx+dy*start.ny;          /* px along the projected axis */
   var metres=along/(start.px||1);             /* the same axis is 1 unit long on screen */
   if(start.edit){
    var m=metres-(start.last||0); start.last=metres;
    try{ edApi.moveSel(GZ.axes[k].ax.x*m, GZ.axes[k].ax.y*m, GZ.axes[k].ax.z*m, false) }catch(e){}
    gzPaint();
   } else if(GZ.mode==='move'){
    SEL.position.copy(start.pos.clone().add(GZ.axes[k].ax.clone().multiplyScalar(metres)));
    if(SEL.updateMatrixWorld) SEL.updateMatrixWorld(true);
    try{ paintProps() }catch(e){}
    try{ if(window.__kubeRender&&__kubeRender.requestDraw) __kubeRender.requestDraw() }catch(e){}
    gzPaint();
   }
  },true);
  ['pointerup','pointercancel'].forEach(function(e){ hit.addEventListener(e,function(){
   if(start&&start.edit){ try{ edApi.moveSel(0,0,0,true) }catch(err){} }
   start=null },true) });
 }
 try{ setInterval(function(){
  gzPaint(); selframePaint();
  try{ var rl=d.getElementById('kv-rail'); if(rl) rl.classList.toggle('ed', !!(window.edApi&&edApi.isOn&&edApi.isOn())) }catch(e){}
 },100) }catch(e){}
 try{ window.kvGizmo={paint:gzPaint,state:function(){return {mode:GZ.mode,shown:!!(GZ.el&&GZ.el.style.display==='block')}}} }catch(e){}
 /* the app writes an inline !important style on #qfps as well, so the shell sets the four values on the
    element itself: 44x12, 11px, and visible only on ?debug=1 */
 (function fpsBadge(){
  var q=d.getElementById('qfps'); if(!q)return;
  var dbg=false; try{ dbg=/[?&]debug=1(&|$)/.test(location.search) }catch(e){}
  function paint(){
   q.style.setProperty('width','44px','important');
   q.style.setProperty('height','12px','important');
   q.style.setProperty('line-height','12px','important');
   q.style.setProperty('font-size','11px','important');
   q.style.setProperty('display',dbg?'block':'none','important');
  }
  paint();
  try{ new MutationObserver(paint).observe(q,{attributes:true,attributeFilter:['style']}) }catch(e){}
 })();
 /* the edit dot and the transform icon follow the app, which has no event for either: a slow poll repaints
    the two rows only when the state actually changed */
 (function watchModes(){
  var le=null,lm=null,lc=null;
  setInterval(function(){
   var e=edOn(), m=gizMode(), c=selCount();
   if(e!==le||m!==lm||c!==lc){ le=e; lm=m; lc=c; paintRail();
    var el=lcolBuild();
    if(el) el.style.display = (e&&!lcolArmed)?'flex':'none';
    if(e) paintLcol(); else paintPanel();
   }
  },400);
 })();
 /* the gizmo shows only while the transform row is armed, so the page starts with it disarmed */
 (function disarm(){ var n=0; var t=setInterval(function(){
   n++; if(window.gizApi&&gizApi.set){ clearInterval(t); try{ gizApi.set('none') }catch(e){}; paintRail() }
   if(n>40)clearInterval(t);
 },250) })();
 function gizMode(){ try{return window.gizApi?window.gizApi.mode():'none'}catch(e){return 'none'} }
 function edOn(){ try{return !!(window.edApi&&edApi.isOn&&edApi.isOn())}catch(e){return false} }
 var GIZ_ICON={move:'move',rot:'rotate',scl:'scale'};
 function iconPath(k){
  if(k==='transform'){var g=GIZ_ICON[gizMode()]||'move';return SVG[g]||SVG.move}
  return SVG[k]||SVG.library;
 }
 function paintIcon(b,k){
  var ic=b&&b.querySelector?b.querySelector('.ic'):null; if(!ic)return;
  ic.innerHTML='<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+iconPath(k)+'</svg>';
 }
 function selObj(){ var o=null; try{o=SEL}catch(e){} if(o&&o.geometry)return o; try{if(typeof sel!=='undefined'&&sel)return sel}catch(e){} return null }
 function tap(k){
  if(k==='edit'){
   var on=edOn();
   try{
    if(on){ window.edApi.exit() }
    else{ var o=selObj(); if(!o){ kvApi.showMessage('اختار مجسم الأول'); } else window.edApi.enter(o) }
   }catch(e){}
   armed=null; paintRail(); applyRailWidth(); return;
  }
  if(k==='transform'){
   var m=gizMode(), next=(m==='none')?'move':(m==='move'?'rot':(m==='rot'?'scl':'none'));
   try{ if(window.gizApi&&gizApi.set) gizApi.set(next) }catch(e){}
   armed=(next==='none')?null:'transform';
   paintRail(); applyRailWidth(); return;
  }
  if(k==='undo'){ return }
  if(window.kvOpenWin&&window.kvOpenWin(k)){ armed=k; paintRail(); applyRailWidth(); return }
  armed=(armed===k)?null:k;
  paintRail(); applyRailWidth();
 }
 function undoStep(redo){
  try{
   if(edOn()&&window.edApi){ redo?edApi.redo():edApi.undo(); return }
   if(window.opsApi){ redo?opsApi.redo():opsApi.undo() }
  }catch(e){}
 }
 (function buildRail(){
  if(!rail)return; rail.innerHTML='';
  TOOLS.forEach(function(t){
   var b=d.createElement('button'); b.className='t'; b.dataset.k=t.k;
   var ic=d.createElement('span'); ic.className='ic';
   var nm=d.createElement('span'); nm.className='nm'; nm.textContent=t.n;
   b.appendChild(ic); b.appendChild(nm);
   var cn=d.createElement('i'); cn.className='cnt'; b.appendChild(cn);
   paintIcon(b,t.k);
   var hp=0, didLong=0;
   b.addEventListener('pointerdown',function(){
    b.classList.add('down'); didLong=0; showChip(b,t.n);
    if(t.k==='undo'){ hp=setTimeout(function(){ hp=0; didLong=1; undoStep(true) },500) }
   });
   ['pointerup','pointercancel','pointerleave'].forEach(function(ev){
    b.addEventListener(ev,function(){
     b.classList.remove('down'); if(hp){clearTimeout(hp);hp=0} hideChipLater();
     if(t.k==='undo'&&ev==='pointerup'&&!didLong) undoStep(false);
    });
   });
   b.addEventListener('click',function(){ if(t.k==='undo')return; tap(t.k) });
   b.__nm=nm; b.dataset.k=t.k;
   rail.appendChild(b); rows[t.k]=b;
  });
  railGeometry();
 })();
 /* ---- generation 22: the row name chip and the selection count ---- */
 var chip=null, chipT=0;
 function chipEl(){
  if(chip&&chip.parentNode)return chip;
  chip=d.createElement('div'); chip.id='kv-chip';
  (d.getElementById('kv-windows')||d.body).appendChild(chip);
  return chip;
 }
 var chipRow=null, chipName='';
 function showChip(b,name){
  var e=chipEl(); if(!e||!b)return;
  if(pnlOpen())return;
  /* the chip is for the collapsed row (48, icon only): an armed row carries its name inside */
  if(b.dataset.on==='1'){ e.style.display='none'; return }
  chipRow=b; chipName=name;
  e.textContent=name; e.style.display='flex';
  var w=e.getBoundingClientRect().width||120;
  var rr=rail?rail.getBoundingClientRect():null, br=b.getBoundingClientRect();
  /* chip.right === rail.left - 8, centred on the row */
  var rightEdge=(rr?rr.left:366-48)-8;
  e.style.left=Math.round(rightEdge-w)+'px';
  e.style.right='auto';
  e.style.top=Math.round(br.top+(br.height-44)/2)+'px';
  if(chipT)clearTimeout(chipT);
  chipT=setTimeout(function(){ e.style.display='none' },1200);
 }
 function anchorChip(){
  var e=chip; if(!e||!chipRow||e.style.display==='none')return;
  var w=e.getBoundingClientRect().width||120;
  var rr=rail?rail.getBoundingClientRect():null, br=chipRow.getBoundingClientRect();
  var rightEdge=(rr?rr.left:(innerWidth||366)-48)-8;
  e.style.left=Math.round(rightEdge-w)+'px';
  e.style.top=Math.round(br.top+(br.height-44)/2)+'px';
 }
 function hideChipLater(){
  var e=chip; if(!e)return;
  if(chipT)clearTimeout(chipT);
  chipT=setTimeout(function(){ e.style.display='none' },1200);
 }
 function selCount(){
  try{ if(typeof window.__kvSelCount==='number') return window.__kvSelCount }catch(e){}
  return SEL?1:0;
 }
 var lastTap=0;
 function arm(k){ armed=(armed===k)?null:k; paintRail(); applyRailWidth() }
 function showNames(){}
 function paintRail(){
  var on=edOn();
  Object.keys(rows).forEach(function(k){
   var b=rows[k]; if(!b)return;
   if(armed===k) b.dataset.on='1'; else delete b.dataset.on;
   if(k==='edit'){ var n=selCount(), ce=b.querySelector('.cnt');
    if(ce){ ce.textContent = n>1? String(n) : '';
     if(n>1) b.dataset.cnt='1'; else delete b.dataset.cnt } }
   if(k==='transform') paintIcon(b,k);
   b.style.width = (armed?railWidth():48)+'px';
  });
  if(rail) rail.classList.toggle('armed', !!armed);
  if(chip&&chipRow&&chip.style.display!=='none'&&chipRow.dataset.on==='1'){ chip.style.display='none'; if(chipT){clearTimeout(chipT);chipT=0} }
 }

/* ---- kv-window-props: generation 23, properties + delete, no command buttons ---- */
 var pw=d.getElementById('kv-window-props');
 var fields={};
 function propsOpen(){ return !!(pw&&pw.dataset.on==='1') }
 /* ---- the dimension line: 240x44 at top 732, the collapsed card (same bottom edge as the 358 card). It appears with a selection and hides the moment
    any window opens (generation 23 order: the window opens, the line goes, then the strip if it was the card). */
 var dimEl0=null;
 function dimEl(){
  if(dimEl0&&dimEl0.parentNode)return dimEl0;
  dimEl0=d.createElement('div'); dimEl0.id='kv-dim';
  /* the document: a tap on the dimensions line opens the object card */
  dimEl0.addEventListener('click',function(){ try{ if(SEL) openProps(true) }catch(e){} });
  dimEl0.style.pointerEvents='auto';
  dimEl0.addEventListener('pointerup',function(){ if(SEL) openProps(true) });
  (d.getElementById('kv-windows')||d.body).appendChild(dimEl0);
  return dimEl0;
 }
 function paintDim(){
  var e=dimEl(); if(!e)return;
  var anyWin=false; try{ anyWin=!!WIN_OPEN||propsOpen()||!!(pnl&&pnl.style.display==='flex') }catch(err){}
  /* gen 45: a face or edge tap in edit mode keeps the line on screen next to the context strip. The
     shell's own selection is the object, so fall back to the app's current one and to its edit state. */
  var obj=SEL, edSel=false;
  try{ var st0=window.edApi&&edApi.state?edApi.state():null; edSel=!!(st0&&st0.on&&(st0.f>0||st0.e>0||st0.v>0)) }catch(err){}
  if(!obj){ try{ if(edSel&&window.edApi&&edApi.cur) obj=edApi.cur() }catch(err){} }
  if((!obj&&!edSel)||anyWin){ delete e.dataset.on; return }
  /* the collapsed card sits at the card's own x: 12 in object mode, 62 in edit mode */
  /* gen 39 #5: the line is at 60 in edit mode, clear of the panel's mirror row */
  try{ e.style.setProperty('left',(edOn()?60:12)+'px','important') }catch(err){}
  var w=0,h=0,dd=0;
  /* gen 36: the size is the world-space box of the selection itself, not a local geometry box: the app
     selects a group for a model, and a group has no geometry of its own (that read as 0.00 x 0.00 x 0.00) */
  try{
   /* meshes only: the app hangs the selection outline (a LineSegments) and other helpers off the object,
      and setFromObject(SEL) would include them - a 1m cube read 1.40 with its outline */
   var box=new THREE.Box3(), tmp=new THREE.Box3(), any=false, sz=new THREE.Vector3();
   /* the app's gizmo is excluded by reference, every node under it, not by name or type: its 56px arms are
      ~0.7 world units and they widened a 1m cube's box to 1.40 */
   var skip=[]; try{ var gz=S.getObjectByName('rs-gizmo'); if(gz)gz.traverse(function(o){ skip.push(o) }) }catch(e){}
   var skipped=function(o){ for(var i=0;i<skip.length;i++) if(skip[i]===o)return true; return false };
   /* a mesh whose material does not write depth is an app helper, not a body the user sees (the white
      footprint plane under a selection is one). A flat mesh the user made himself still writes depth, so
      height alone is never the test. */
   var helper=function(o){
    var m=o.material; if(!m)return false;
    var arr=(m.length!==undefined)?m:[m];
    for(var i=0;i<arr.length;i++){ if(arr[i]&&arr[i].depthWrite===false)return true }
    return false;
   };
   window.__kvDimSkip=[];
   obj.traverse(function(o){
    if(!o.isMesh||skipped(o))return;
    if(o.isLine||o.isLineSegments)return;
    if(o.userData&&o.userData.marker)return;
    if(helper(o)){ try{ var bs=new THREE.Box3().setFromObject(o),ss=new THREE.Vector3(); bs.getSize(ss);
      window.__kvDimSkip.push({name:o.name||o.type,size:[+ss.x.toFixed(3),+ss.y.toFixed(3),+ss.z.toFixed(3)],
       material:(o.material&&o.material.type)+' '+(o.material&&o.material.color?'#'+o.material.color.getHexString():''),
       depthWrite:o.material?o.material.depthWrite:null}) }catch(e){}; return }
    tmp.setFromObject(o); box.union(tmp); any=true;
   });
   if(!any)box.setFromObject(obj);
   if(isFinite(box.min.x)&&isFinite(box.max.x)){ box.getSize(sz); w=sz.x; h=sz.y; dd=sz.z }
  }catch(err){}
  /* generation 25: two lines in 44px - the dimensions at 15px and the topology at 11px */
  var tp=null;
  try{ if(typeof window.__kubeTopo==='function') tp=window.__kubeTopo(obj) }catch(err){ tp=null }
  var topo=(tp&&isFinite(tp.v)&&tp.v>0&&tp.f>0)? (tp.v+' رؤوس · '+tp.e+' ضلع · '+tp.f+' وشوش') : '';
  /* gen 58: with a face selected in edit mode the line reads the face, not the object: area and edge count,
     and the topology line goes */
  var fst=null; try{ if(edSel&&window.edApi&&edApi.selStat&&edApi.state().f>0) fst=edApi.selStat() }catch(err){ fst=null }
  if(fst){
   e.innerHTML='<div class="l1"><span class="l">المساحة</span><span class="v">'+fst.area.toFixed(2)+'</span><span class="u">م²</span></div>'+
    '<div class="l2">'+fst.edges+' ضلوع</div>';
   e.dataset.on='1'; return;
  }
  e.innerHTML='<div class="l1"><span class="l">الأبعاد</span><span class="v">'+w.toFixed(2)+' × '+h.toFixed(2)+' × '+dd.toFixed(2)+'</span><span class="u">م</span></div>'+
   (topo? '<div class="l2">'+topo+'</div>' : '');
  e.dataset.on='1';
 }
 /* generation 21: opening a window moves the camera up by half the window's height (max 235) in 180ms and
    keeps the zoom; closing brings it back, unless the user has moved the camera in the meantime. */
 var CRAWL={px:0,raf:0,openPx:0,on:false};
 function crawlAnimate(to,ms){
  var from=CRAWL.px,t0=performance.now();
  if(CRAWL.raf)cancelAnimationFrame(CRAWL.raf);
  window.__crawlStat={from:from,to:to,t0:t0,ms:0,frames:0};
  var done=false;
  function finish(){
   if(done)return; done=true;
   if(CRAWL.raf){cancelAnimationFrame(CRAWL.raf);CRAWL.raf=0}
   CRAWL.px=to; window.__crawlStat.ms=performance.now()-t0;
   try{ if(window.kvView&&kvView.crawl) kvView.crawl(to) }catch(err){}
  }
  function step(){
   if(done)return;
   var k=Math.min(1,(performance.now()-t0)/Math.max(1,ms)),e=1-Math.pow(1-k,3);
   CRAWL.px=from+(to-from)*e; window.__crawlStat.frames++;
   try{ if(window.kvView&&kvView.crawl) kvView.crawl(CRAWL.px) }catch(err){}
   if(k<1)CRAWL.raf=requestAnimationFrame(step); else finish();
  }
  /* the frame cadence decides when the last frame lands; a timer lands the final value on the 180ms mark */
  setTimeout(finish,ms);
  step();
 }
 function crawlOpen(){
  var h=0;try{h=pw?pw.getBoundingClientRect().height:0}catch(e){}
  /* the tallest surface on the left decides the crawl: the 240 edit panel is 460 (230px, cap 235),
     the properties card is 358 (179px) */
  try{ if(pnl&&getComputedStyle(pnl).display!=='none'){ var ph=pnl.getBoundingClientRect().height||0; if(ph>h) h=ph } }catch(e){}
  var px=Math.min(235,Math.round(h/2));
  if(CRAWL.on&&CRAWL.openPx===px)return;
  CRAWL.on=true;CRAWL.openPx=px;
  try{ if(window.kvView&&kvView.clearUserMoved) kvView.clearUserMoved() }catch(e){}
  /* the window sits at the bottom, so the scene has to move UP to leave room for it: the camera target
     goes down by the same distance (the sign was the other way and pushed the selection into the window) */
  crawlAnimate(-px,180);
 }
 function crawlClose(){
  if(!CRAWL.on)return;
  CRAWL.on=false;
  var moved=false;try{moved=!!(window.kvView&&kvView.userMoved&&kvView.userMoved())}catch(e){}
  if(moved){ try{ window.kvView&&kvView.crawlEnd&&kvView.crawlEnd() }catch(e){}; CRAWL.px=0; CRAWL.openPx=0; return }
  crawlAnimate(0,180);
  setTimeout(function(){ try{ window.kvView&&kvView.crawlEnd&&kvView.crawlEnd() }catch(e){} },200);
 }
 /* ---- the four rail windows: library, add, layers, export. One window at a time, 240 wide, a 44 header
    and 48 rows, opened above the row that asked for it (generation 21). */
 var WINS={}, WIN_OPEN=null;
 /* gen 37 #4: a primary button is filled with the mode's colour - purple while edit mode is on, green in
    object mode - and its label is dark. Export and measure are the neutral grey. */
 function modeInk(){
  if(edOn()) return {fill:ACC_ED, ink:'#0B0E12'};
  return {fill:'#A8E063', ink:'#0E1408'};
 }
 /* gen 43: a selected chip is a 20% wash of the mode's colour with the number in its light tint, and no
    border at all - in object mode it was coming out purple */
 function modeTint(){
  if(edOn()) return {bg:'rgba(201,160,240,.20)', ink:ACC_ED};
  return {bg:'rgba(168,224,99,.20)', ink:'#C9F58C'};
 }
 function winBox(k,title){
  if(WINS[k])return WINS[k];
  var el=d.createElement('section'); el.className='kv-win'; el.dataset.k=k;
  el.style.cssText='position:fixed;left:12px;bottom:392px;width:240px;max-height:470px;display:none;flex-direction:column;background:rgba(20,22,26,.94);backdrop-filter:none;-webkit-backdrop-filter:none;border:0;border-radius:14px;box-shadow:0 8px 24px rgba(0,0,0,.45);overflow:hidden;pointer-events:auto;direction:rtl';
  /* gen 43 #5: the close button is 48x48 on the window's own edge, so the header carries no padding */
  var tb=d.createElement('div'); tb.style.cssText='height:48px;flex:0 0 48px;display:flex;align-items:center;gap:8px;padding:0;border-bottom:1px solid #1a2432;font:600 14px/20px '+FONT+';color:#dbe6f2';
  var t=d.createElement('span'); t.textContent=title; tb.appendChild(t);
  var x=d.createElement('button'); x.textContent='✕'; x.style.cssText='margin:0;margin-inline-start:auto;width:48px;height:48px;flex:0 0 48px;border:0;background:transparent;color:#8fa0b6;font:400 15px/1 '+FONT+';border-radius:10px';
  x.onclick=function(){ closeWin() }; tb.appendChild(x);
  /* generation 25: the window caps at 470 and the list scrolls inside it */
  var bd=d.createElement('div'); bd.style.cssText='display:flex;flex-direction:column;overflow-y:auto;min-height:0;flex:1 1 auto;padding:0 8px 8px;box-sizing:border-box';
  /* gen 37: the footer is its own 48 band, so a 44 button plus 4 sits inside the window height the
     document gives (48 header + body + 48 footer). Windows that have no primary action keep it empty. */
  var ft=d.createElement('div'); ft.style.cssText='height:48px;flex:0 0 48px;display:none;align-items:center;justify-content:center;padding:2px 8px;box-sizing:border-box';
  el.appendChild(tb); el.appendChild(bd); el.appendChild(ft);
  var host=d.getElementById('kv-windows')||d.body; host.appendChild(el);
  WINS[k]={el:el,body:bd,foot:ft}; return WINS[k];
 }
 function winRow(label,fn){
  var b=d.createElement('button'); b.textContent=label;
  b.style.cssText='height:48px;min-height:48px;flex:0 0 auto;width:100%;border:0;border-bottom:1px solid rgba(255,255,255,.05);background:transparent;color:#dbe6f2;font:500 13px/19px '+FONT+';text-align:right;padding:0 12px';
  b.addEventListener('click',function(){ fn() });
  return b;
 }
 function fillWin(k){
  var w=winBox(k,''), bd=w.body; bd.innerHTML='';
  if(k==='library'){
   /* generation 22: the view-mode bar is the first thing after the library header: 224x44, three 72x44
      cells with two 4px gaps (سوليد | ماتيريال | رندر) */
   var bar=d.createElement('div'); bar.id='kv-lib-modes';
   bar.style.cssText='display:flex;gap:4px;width:224px;height:44px;flex:0 0 44px;margin:8px 0 4px;padding:0;box-sizing:border-box';
   ['سوليد','ماتيريال','رندر'].forEach(function(nm,i){
    var c=d.createElement('button'); c.className='vm'; c.textContent=nm;
    c.style.cssText='width:72px;height:44px;flex:0 0 72px;box-sizing:border-box;border:1px solid rgba(255,255,255,.07);border-radius:12px;background:rgba(0,0,0,.26);color:#dbe6f2;font:500 13px/19px '+FONT+';padding:0';
    if(i===0){ c.dataset.on='1'; c.style.borderColor='rgba(168,224,99,.42)'; c.style.background='rgba(168,224,99,.2)'; c.style.color='#C9F58C' }
    c.onclick=function(){
     [].forEach.call(bar.querySelectorAll('.vm'),function(o){ delete o.dataset.on; o.style.borderColor='rgba(255,255,255,.07)'; o.style.background='rgba(0,0,0,.26)'; o.style.color='#dbe6f2' });
     c.dataset.on='1'; c.style.borderColor='rgba(168,224,99,.42)'; c.style.background='rgba(168,224,99,.2)'; c.style.color='#C9F58C';
     window.__kvViewMode=nm;
    };
    bar.appendChild(c);
   });
   bd.appendChild(bar);
   /* generation 25: two sections, each a 32 title and four 44 rows (32 + 176 = 208, both 416 and the list scrolls) */
   function sec(nm){
    var h=d.createElement('div'); h.className='sec'; h.textContent=nm;
    h.style.cssText='width:224px;height:32px;flex:0 0 32px;display:flex;align-items:center;padding:0 12px;font:600 13px/19px '+FONT+';color:#9BA7B7;box-sizing:border-box';
    bd.appendChild(h);
   }
   var ICON={
    ruler:'<path d="M4 15 15 4l5 5L9 20z"/><path d="M8 11l2 2M11 8l2 2"/>',
    angle:'<path d="M5 19h14"/><path d="M5 19 16 7"/><path d="M9 19a4 4 0 0 0 2-3"/>',
    area:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 12h16M12 4v16"/>',
    cube:'<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/>',
    arrow:'<path d="M14 6l-6 6 6 6"/>'
   };
   function libRow(name,val,icon,chip){
    var b=d.createElement('button'); b.className='lrow';
    b.style.cssText='width:224px;height:44px;flex:0 0 44px;display:flex;align-items:center;gap:8px;border:0;border-radius:12px;background:transparent;padding:0 8px;box-sizing:border-box;direction:rtl;text-align:right';
    var ic=d.createElement('span');
    if(chip){ ic.style.cssText='width:24px;height:24px;flex:0 0 24px;border-radius:8px;background:'+chip+';display:block' }
    else { ic.style.cssText='width:24px;height:24px;flex:0 0 24px;display:flex;align-items:center;justify-content:center;color:#A9B5C4';
     ic.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(ICON[icon]||ICON.cube)+'</svg>' }
    var nm=d.createElement('span'); nm.textContent=name;
    nm.style.cssText='font:500 13px/19px '+FONT+';color:#DCE4EE;white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
    var vl=d.createElement('span'); vl.textContent=val;
    vl.style.cssText='margin-inline-start:auto;font:400 11px/16px '+FONT+';color:#8A96A5;white-space:nowrap';
    b.appendChild(ic); b.appendChild(nm); b.appendChild(vl);
    return b;
   }
   sec('قياس');
   [['مسطرة','م','ruler'],['زاوية','°','angle'],['مساحة','م²','area'],['حجم','م³','cube']].forEach(function(r){
    var b=libRow(r[0],r[1],r[2]);
    b.onclick=function(){ kvApi.showMessage('أداة '+r[0]+' هتيجي مع أدوات القياس'); closeWin() };
    bd.appendChild(b);
   });
   sec('شخصيات');
   [['كريم','★','','#8f7a6a'],['رجل أعمال','متحرك','','#5f6b7a'],['طفل','متحرك','','#6b7a5f'],['كل الشخصيات','6','arrow']].forEach(function(r){
    var b=libRow(r[0],r[1],r[2]||'cube',r[3]);
    b.onclick=function(){ kvApi.showMessage('الشخصيات هتيجي في المكتبة'); closeWin() };
    bd.appendChild(b);
   });
  }
  if(k==='add'){
   /* gen 36: the shape asks for its value first, in a second step inside the same window - a 220 wide
      row of 44 + 132 + 44 (minus, value, plus) and a green create button, 224x44. */
   /* gen 39 #3: before a shape is chosen the window is 240x224 = 48 header + 4 rows of 44 */
   var w=WINS.add;
   if(w){
    w.el.style.setProperty('height','224px','important');
    w.el.style.setProperty('max-height','224px','important');
    w.body.style.setProperty('padding','0','important');
    if(w.foot) w.foot.style.setProperty('display','none','important');
   }
   ['مكعب','كورة','أسطوانة','مستوى'].forEach(function(n){
    var r=winRow(n,function(){ addStep(n) });
    r.style.setProperty('height','44px','important');
    r.style.setProperty('min-height','44px','important');
    bd.appendChild(r);
   });
  }
  if(k==='layers'){
   var list=[]; try{ list=furn.children.filter(function(o){return o.visible}) }catch(e){}
   if(!list.length) bd.appendChild(winRow('مفيش عناصر',function(){}));
   list.slice(0,14).forEach(function(o){
    var nm=(o.userData&&o.userData.name)||o.name||'عنصر';
    bd.appendChild(winRow(nm,function(){ try{ window.select&&window.select(o) }catch(e){} closeWin() }));
   });
  }
  if(k==='export'){
   bd.appendChild(winRow('حفظ المشهد (JSON)',function(){
    try{
     var data=window.sceneData?window.sceneData():null;
     var a=d.createElement('a'); a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
     a.download='scene.json'; a.click();
    }catch(e){}
    closeWin();
   }));
  }
 }
 /* gen 37: two sizes. A cube or a plane asks nothing about sides: 48 header + a 44 shape row + 48 footer
    = 140. Cylinder, cone and sphere ask: 48 + a 56 sides row + 44 presets (16/24/32) + a 30 hint + 48
    footer = 226. The value cell is 132 wide with a 24px number, the two steppers 44x44. */
 var SIDED={'أسطوانة':1,'كورة':1,'مخروط':1};
 function addStep(name){
  var w=WINS.add; if(!w)return;
  var bd=w.body, ft=w.foot; bd.innerHTML=''; ft.innerHTML='';
  var sided=!!SIDED[name];
  /* gen 42: a sided shape is 270 = 48 header + 44 chosen shape + 56 value row + 44 sides + 30 hint + 48 */
  w.el.style.setProperty('height', sided?'270px':'140px','important');
  w.el.style.setProperty('max-height', sided?'270px':'140px','important');
  bd.style.setProperty('padding','0','important');
  var st={n:24};
  if(!sided){
   /* the shape row: what you are about to make, one 44 line, no stepper and no value cell */
   var r=d.createElement('div');
   r.style.cssText='height:44px;flex:0 0 44px;display:flex;align-items:center;justify-content:space-between;padding:0 12px;box-sizing:border-box;direction:rtl';
   var nm=d.createElement('span'); nm.textContent=name;
   nm.style.cssText='font:600 13px/19px '+FONT+';color:#dbe6f2';
   var sub=d.createElement('span'); sub.textContent=(name==='مستوى'?'سطح مستوي':'جسم مصمت');
   sub.style.cssText='font:500 11px/16px '+FONT+';color:#9BA7B7';
   r.appendChild(nm); r.appendChild(sub); bd.appendChild(r);
  } else {
   var sh=d.createElement('div');
   sh.style.cssText='height:44px;flex:0 0 44px;display:flex;align-items:center;justify-content:space-between;padding:0 12px;box-sizing:border-box;direction:rtl';
   var sn=d.createElement('span'); sn.textContent=name;
   sn.style.cssText='font:600 13px/19px '+FONT+';color:#dbe6f2';
   var ss=d.createElement('span'); ss.textContent='أضلاع';
   ss.style.cssText='font:500 11px/16px '+FONT+';color:#9BA7B7';
   sh.appendChild(sn); sh.appendChild(ss); bd.appendChild(sh);
   var row=d.createElement('div');
   row.style.cssText='height:56px;flex:0 0 56px;display:flex;gap:0;align-items:center;justify-content:space-between;padding:0 4px;box-sizing:border-box;direction:ltr';
   function mkBtn(txt,delta){
    var b=d.createElement('button'); b.textContent=txt;
    b.style.cssText='width:44px;height:44px;flex:0 0 44px;box-sizing:border-box;border:1px solid rgba(255,255,255,.07);border-radius:12px;background:rgba(0,0,0,.26);color:#dbe6f2;font:500 17px/20px '+FONT+';padding:0';
    b.onclick=function(){ st.n=Math.max(3,Math.min(128,st.n+delta)); val.textContent=String(st.n) };
    return b;
   }
   var val=d.createElement('div'); val.textContent=String(st.n);
   val.style.cssText='width:132px;height:44px;flex:0 0 132px;box-sizing:border-box;display:flex;align-items:center;justify-content:center;border-radius:12px;border:1px solid rgba(168,224,99,.42);background:rgba(168,224,99,.14);color:#C9F58C;font:600 24px/30px '+FONT+';font-variant-numeric:tabular-nums;direction:ltr';
   row.appendChild(mkBtn('−',-1)); row.appendChild(val); row.appendChild(mkBtn('+',1));
   bd.appendChild(row);
   var chips=d.createElement('div');
   chips.style.cssText='height:44px;flex:0 0 44px;display:flex;gap:8px;align-items:center;justify-content:center;box-sizing:border-box;direction:ltr';
   [16,24,32].forEach(function(n){
    var c=d.createElement('button'); c.textContent=String(n);
    c.style.cssText='width:44px;height:44px;flex:0 0 44px;box-sizing:border-box;border:1px solid rgba(255,255,255,.07);border-radius:12px;background:rgba(0,0,0,.26);color:#dbe6f2;font:500 13px/19px '+FONT+';padding:0;font-variant-numeric:tabular-nums';
    var t0=modeTint();
    if(n===st.n){ c.style.borderColor='transparent'; c.style.borderWidth='0'; c.style.background=t0.bg; c.style.color=t0.ink }
    c.onclick=function(){ st.n=n; val.textContent=String(n);
     var t=modeTint();
     Array.prototype.forEach.call(chips.children,function(o){ o.style.border='1px solid rgba(255,255,255,.07)'; o.style.background='rgba(0,0,0,.26)'; o.style.color='#dbe6f2' });
     c.style.border='0'; c.style.background=t.bg; c.style.color=t.ink };
    chips.appendChild(c);
   });
   bd.appendChild(chips);
   var hint=d.createElement('div'); hint.textContent='الأضلاع من 3 لـ 128 — الافتراضي 24';
   hint.style.cssText='height:30px;flex:0 0 30px;display:flex;align-items:center;justify-content:center;font:500 11px/16px '+FONT+';color:#9BA7B7;box-sizing:border-box';
   bd.appendChild(hint);
  }
  var go=d.createElement('button'); go.textContent='إنشاء';
  var ink=modeInk();
  go.style.cssText='width:224px;height:44px;flex:0 0 224px;box-sizing:border-box;border:0;border-radius:12px;background:'+ink.fill+';color:'+ink.ink+';font:600 13px/19px '+FONT+';padding:0';
  go.onclick=function(){
   try{ if(window.addShape) window.addShape(name, sided?st.n:0) }catch(e){}
   closeWin();
  };
  ft.style.setProperty('display','flex','important');
  ft.appendChild(go);
 }
 function closeWin(){
  if(!WIN_OPEN)return;
  var w=WINS[WIN_OPEN]; if(w)w.el.style.display='none';
  WIN_OPEN=null; crawlClose(); paintDim();
 }
 window.kvOpenWin=function(k){
  if(['library','add','layers','export'].indexOf(k)<0)return false;
  /* one window at a time: the object card goes when a rail window opens */
  if(propsOpen()){ try{ openProps(false) }catch(e){} }
  var w=winBox(k,{library:'المكتبة',add:'إضافة',layers:'طبقات',export:'تصدير'}[k]);
  if(WIN_OPEN&&WIN_OPEN!==k){ var o=WINS[WIN_OPEN]; if(o)o.el.style.display='none' }
  fillWin(k);
  var rowEl=rows[k]?rows[k].getBoundingClientRect():null;
  w.el.style.display='flex';
  /* the window opens above the row that asked for it, but its top never leaves the screen: a 470-tall list
     gets bottom = 784 - 8 - 470 */
  /* gen 57 §viewport: bottom 8, left 62 in edit mode (clear of the left column) and 12 in object mode,
     width min(240, W-126); the edit panel folds to its restore button so only one bottom window is open */
  var IH=innerHeight||784, IW=innerWidth||366;
  try{ if(pnl&&pnl.style.display==='flex'){ pnlHidden=true; paintPanel() } }catch(e){}
  w.el.style.left=(edOn()?62:12)+'px';
  w.el.style.width=Math.min(240,IW-126)+'px';
  w.el.style.maxHeight=Math.min(470,IH-16)+'px';
  w.el.style.bottom='8px';
  WIN_OPEN=k;
  crawlOpen(); paintDim();
  return true;
 };
 var CRAWL={dy:0};
 /* generation 34 #8: the crawl is measured on the card's live top edge (418 closed, 424 in input mode),
    the safety edge is that top minus 8, and the amount is max(0, sel.bottom - safety) capped at 235px.
    It goes through the app's own crawl(px), which pans the target at the current zoom, so the return on
    close is a delta back to the same base and the user's orbit and zoom survive. */
 function panPx(dx,dy){
  try{
   var cam=window.__kubeRender&&__kubeRender.camera, ctl=window.controls; if(!cam||!ctl||!ctl.target)return;
   var d=cam.position.distanceTo(ctl.target)||1;
   var wpp=2*Math.tan((cam.fov*Math.PI/180)/2)*d/(innerHeight||784);
   var off=new THREE.Vector3().setFromMatrixColumn(cam.matrix,0).multiplyScalar(dx*wpp)
     .add(new THREE.Vector3().setFromMatrixColumn(cam.matrix,1).multiplyScalar(dy*wpp));
   cam.position.add(off); ctl.target.add(off);
   if(cam.updateMatrixWorld)cam.updateMatrixWorld(true);
   if(window.__kubeRender.requestDraw)__kubeRender.requestDraw();
  }catch(e){}
 }
 /* generation 34 #9: the one exception to the 70% rule. When the selection is taller than the free band
    above the card (cardTop - 16), the camera pulls back until it fits and the selection is centred in it. */
 function fitIntoCard(){
  try{
   var cam=window.__kubeRender&&__kubeRender.camera; if(!cam)return null;
   var v=(window.kvView&&kvView.get)?kvView.get():null;
   var tgt=(v&&v.tgt)?new THREE.Vector3(v.tgt[0],v.tgt[1],v.tgt[2])
     :(window.controls&&controls.target?controls.target.clone():null);
   if(!tgt)return null;
   var top=Math.round(pw.getBoundingClientRect().top)-8, free=top-8;
   /* the app's own fit is the one that sticks (it moves the app's zoom state, not just the camera
      matrix), so it is tried first and the pull-back below is only the fallback */
   if(window.kvView&&typeof kvView.appFit==='function'){
    try{ kvView.appFit() }catch(e){}
    var mm=selScreen();
    if(mm&&mm.h&&mm.h<=free)return mm;
   }
   for(var i=0;i<4;i++){
    var m=selScreen(); if(!m||!m.h)break;
    if(m.h<=free*0.98)break;
    var k=Math.min(20,m.h/free);
    var off=cam.position.clone().sub(tgt);
    cam.position.copy(tgt.clone().add(off.multiplyScalar(k)));
    try{ cam.updateProjectionMatrix() }catch(e){}
    if(cam.updateMatrixWorld)cam.updateMatrixWorld(true);
    if(window.__kubeRender.requestDraw)__kubeRender.requestDraw();
   }
   return selScreen();
  }catch(e){ return null }
 }
 function cardCrawl(){
  try{
   var api=window.kvView;
   if(!api||typeof api.crawl!=='function'||!pw)return null;
   var on=false; try{ on=propsOpen() }catch(e){}
   if(!on||!SEL)return null;
   try{ api.crawl(0) }catch(e){}                 /* measure from the un-crawled state, not cumulatively */
   var m=selScreen(); if(!m)return null;
   var top=Math.round(pw.getBoundingClientRect().top)-8;
   /* taller than the free band even before the crawl: fit it first, then measure again */
   if(m.h>top-8){ fitIntoCard(); try{ api.crawl(0) }catch(e){} m=selScreen()||m }
   var px0=Math.max(0,Math.min(235,Math.round(m.y+m.h-top))), px=px0;
   /* the projection is not linear in the target shift: 96px of crawl moved the mesh 94px, which left its
      bottom 2px under the card. The amount is converged against the measured result before it animates. */
   for(var i=0;i<4&&px>0;i++){
    try{ api.crawl(-px) }catch(e){}
    var mi=selScreen(); if(!mi)break;
    var err=(mi.y+mi.h)-top;
    if(err<=0.5)break;
    var nx=Math.min(235,Math.round(px+err));
    if(nx===px)break;
    px=nx;
   }
   try{ api.crawl(0) }catch(e){}
   CRAWL.on=true; CRAWL.openPx=px;
   crawlAnimate(-px,180);
   window.__kvCrawl={top:top,px:px,formula:px0,selTop:m.y,selBottom:m.y+m.h,selH:m.h,free:top-8};
   return window.__kvCrawl;
  }catch(e){ return null }
 }
 try{ window.kvCardCrawl=function(){ var out={}; try{ out.hasCam=!!(window.__kubeRender&&__kubeRender.camera); out.sel=!!SEL; out.pw=!!pw; cardCrawl(); out.dy=CRAWL.dy }catch(e){ out.err=e.message } return out } }catch(e){}
 function openProps(on){
  if(!pw)return;
  if(on&&!SEL)return;              /* no selection means no card at all, never a card of zeros */
  if(!on&&INPUT.on){ closeKeypad(false) }
  if(on) pw.dataset.on='1'; else delete pw.dataset.on;
  if(on){
   /* one window at a time: a rail window goes when the card opens */
   if(WIN_OPEN){ var ow=WINS[WIN_OPEN]; if(ow) ow.el.style.display='none'; WIN_OPEN=null; }
   /* generation 34: the fit runs first, the crawl after it, both through the app's own camera path */
   buildProps(); paintProps(); ensureVisible();
  } else { crawlClose() }
  /* the canvas keeps its full height (366x784): the camera crawls instead, exactly far enough that the
     selection's bottom clears the card's top edge minus 8 */
  if(!on) cardCrawl();
  paintDim(); paintRail();
 }
 /* ---- generation 23: the selection has to be readable above the window. If it is not fully inside the
    clean rectangle above the window, the camera fits it to 70% of that rectangle, after the crawl. ---- */
 function cleanRect(){
  var top=innerHeight||784;
  try{ if(pw&&propsOpen()) top=Math.min(top,pw.getBoundingClientRect().top) }catch(e){}
  /* the edit panel is a bottom surface too: the clean rectangle ends at whichever comes first */
  try{ if(pnl&&pnl.style.display==='flex'){ var pt=pnl.getBoundingClientRect().top; if(pt>40) top=Math.min(top,pt) } }catch(e){}
  /* the clean rectangle above the window: 8 to the window top, right of the rail, and right of the left
     column when edit mode shows it (366 - 6 - 48 - 6 - 48 = 258) */
  var col=false; try{ col=!!(lcol&&lcol.parentNode&&getComputedStyle(lcol).display!=='none') }catch(e){}
  if(col) return {x:60,y:8,w:258,h:Math.max(120,Math.round(top)-8)};
  return {x:6,y:8,w:(innerWidth||366)-48-12,h:Math.max(120,Math.round(top)-8)};
 }
 /* the app reserves canvas space for its own bar; the shell publishes the inset of its clean rectangle
    instead, so the fit and the renderer size follow the shell's surfaces, not #ed-bar */
 /* the fit the document asks for: 70% of the smaller side of the clean rectangle, capped so the model
    never leaves it vertically. kvView was only ever referenced by this shell, never defined, so every
    kvView.fit() call was a no-op - this is its first real implementation. */
 window.kvView=(function(){
  function modelBox(){
   try{ var s=(window.edApi&&edApi.isOn&&edApi.isOn())?edApi.screen():null;
    if(s&&s.length){var a=1e9,b=1e9,c=-1e9,d=-1e9;
     s.forEach(function(p){a=Math.min(a,p[0]);c=Math.max(c,p[0]);b=Math.min(b,p[1]);d=Math.max(d,p[1])});
     return {x:a,y:b,w:c-a,h:d-b}} }catch(e){}
   return selScreen();
  }
  function wpp(){
   var cam=window.camera, ctl=window.controls; if(!cam||!ctl||!ctl.target)return null;
   var dd=cam.position.distanceTo(ctl.target)||1;
   return 2*Math.tan((cam.fov*Math.PI/180)/2)*dd/(innerHeight||784);
  }
  function pan(dx,dy){
   var cam=window.camera, ctl=window.controls, k=wpp(); if(!cam||!ctl||!k)return;
   var right=new THREE.Vector3().setFromMatrixColumn(cam.matrix,0);
   var up=new THREE.Vector3().setFromMatrixColumn(cam.matrix,1);
   var off=right.multiplyScalar(-dx*k).add(up.multiplyScalar(dy*k));
   cam.position.add(off); if(ctl.target)ctl.target.add(off);
  }
  function fit(targetPx){
   var cam=window.camera, ctl=window.controls; if(!cam||!ctl||!ctl.target)return null;
   var r=cleanRect(), m=modelBox(); if(!m||!m.w)return null;
   var availH=Math.max(120,Math.round(r.h-24));
   var target=Math.min(targetPx||0.7*Math.min(r.w,availH), Math.round(availH*0.85));
   var cur=Math.max(m.w,m.h)||1, f=target/cur;
   var off=cam.position.clone().sub(ctl.target).multiplyScalar(1/f);
   cam.position.copy(ctl.target.clone().add(off));
   try{ cam.updateProjectionMatrix() }catch(e){}
   var m2=modelBox();
   if(m2&&m2.w){ pan((r.x+r.w/2)-(m2.x+m2.w/2),(r.y+r.h/2)-(m2.y+m2.h/2)) }
   try{ if(window.__kubeRender&&__kubeRender.requestDraw)__kubeRender.requestDraw() }catch(e){}
   var m3=modelBox();
   return {rect:r,target:Math.round(target),before:m,after:m3};
  }
  /* the app has its own kvView with the real camera path: crawl(px) pans the target by a screen distance
     at the current zoom, crawlEnd() drops the base, userMoved() says whether the user took the camera.
     This shell only ever needs to add fit(), so the app's functions are kept where they exist. */
  var prev=window.kvView||{};
  var api={fit:fit,userMoved:function(){return false},clearUserMoved:function(){}};
  ['crawl','crawlEnd','userMoved','clearUserMoved','get'].forEach(function(k){
   if(typeof prev[k]==='function') api[k]=prev[k];
  });
  /* the app re-derives the camera from its own zoom state every frame, so only its own fit moves the
     view for good; the shell's fit is kept under fit() for the paths that already call it */
  if(typeof prev.fit==='function') api.appFit=prev.fit;
  return api;
 })();
 /* gen 57 §viewport #3: the canvas is always the full window (clientHeight === innerHeight). It used to give up
    the panel's height, which left a black band under the scene (332 of 695 on the phone); the camera
    crawl is what keeps the selection clear of a window, so the inset is always 0 */
 try{ window.__kvInset=function(){ return 0 } }catch(e){}
 function selScreen(){
  try{
   var b=new THREE.Box3().setFromObject(SEL), cam=window.__kubeRender.camera, v=new THREE.Vector3();
   var mnx=1e9,mny=1e9,mxx=-1e9,mxy=-1e9;
   for(var i=0;i<8;i++){
    v.set(i&1?b.max.x:b.min.x,i&2?b.max.y:b.min.y,i&4?b.max.z:b.min.z).project(cam);
    var sx=(v.x*.5+.5)*(innerWidth||366), sy=(-v.y*.5+.5)*(innerHeight||784);
    mnx=Math.min(mnx,sx); mxx=Math.max(mxx,sx); mny=Math.min(mny,sy); mxy=Math.max(mxy,sy);
   }
   return {x:Math.round(mnx),y:Math.round(mny),w:Math.round(mxx-mnx),h:Math.round(mxy-mny)};
  }catch(e){ return null }
 }
 function ensureVisible(){
  if(!SEL||!propsOpen())return null;
  var r=cleanRect(), m=selScreen(); if(!m)return null;
  var inside = m.x>=r.x-1 && m.y>=r.y-1 && m.x+m.w<=r.x+r.w+1 && m.y+m.h<=r.y+r.h+1;
  /* generation 25: the fit target is 70% of the smaller side of the clean rectangle */
  var big = Math.max(m.w,m.h) > 0.7*Math.min(r.w,r.h);
  if(inside&&!big){ window.__kvFit={did:false,before:m,rect:r}; cardCrawl(); return window.__kvFit }
  try{ if(window.kvView&&kvView.fit) kvView.fit() }catch(e){}
  /* the fit re-centres the target on the object, so the crawl has to run again to leave room for the card */
  try{ if(window.kvView&&kvView.crawlEnd) kvView.crawlEnd() }catch(e){}
  CRAWL.on=false; CRAWL.px=0; CRAWL.openPx=0;
  cardCrawl();
  window.__kvFit={did:true,before:m,after:selScreen(),rect:r};
  return window.__kvFit;
 }
 window.__kvEnsureVisible=ensureVisible;
 try{ window.__kvSel=function(){ return selScreen() } }catch(e){}
 window.__labPropsOpen=function(){ openProps(true) };
 function row(label,unit){
  /* generation 23: name 56 + 4 + unit 20 + 4 + three 44x44 cells + two 4 gaps = 224, RTL: the name is on
     the right, the unit immediately left of it, and X is the cell nearest the name. */
  var r=d.createElement('div'); r.className='row';
  var l=d.createElement('span'); l.className='lb'; l.textContent=label; r.appendChild(l);
  var u=d.createElement('span'); u.className='u'; u.textContent=unit; r.appendChild(u);
  var cells=[];
  ['X','Y','Z'].forEach(function(ax,idx){
   var c=d.createElement('div'); c.className='cell'; c.dataset.ax=ax;
   var a=d.createElement('span'); a.className='ax'; a.textContent=ax;
   var v=d.createElement('span'); v.className='v'; v.textContent='0.00';
   c.appendChild(a); c.appendChild(v); r.appendChild(c);
   cells[idx]={c:c,v:v};
  });
  return {row:r,cells:cells};
 }
 var STEP={pos:0.001,rot:1,scl:0.01};
 /* gen 37: a cell drag counts 0.01 m / 0.5 deg / 0.01x per pixel. 8px still separates a tap from a drag,
    and the value counts from the press point, so 100px is exactly 1.00 m and 180px is 90 degrees. No snap
    on the cell drag: snapping belongs to the gizmo only. */
 var DRAG={pos:0.01,rot:0.5,scl:0.01};
 function curVal(g,idx){
  if(!SEL)return 0;
  if(g==='pos')return SEL.position.getComponent(idx);
  if(g==='rot')return [SEL.rotation.x,SEL.rotation.y,SEL.rotation.z][idx]*180/Math.PI;
  return SEL.scale.getComponent(idx);
 }
 function applyVal(g,idx,v){
  if(!SEL)return;
  if(g==='pos') SEL.position.setComponent(idx,v);
  else if(g==='rot'){ var e=[SEL.rotation.x,SEL.rotation.y,SEL.rotation.z]; e[idx]=v*Math.PI/180; SEL.rotation.set(e[0],e[1],e[2]) }
  else SEL.scale.setComponent(idx,v);
  if(SEL.updateMatrixWorld)SEL.updateMatrixWorld(true);
  try{ if(window.__kubeRender&&__kubeRender.requestDraw) __kubeRender.requestDraw() }catch(e){}
 }
 function wireCell(cell,g,idx){
  /* generation 23: a horizontal drag of 8px is one step (0.001 m / 1 deg / 0.01 scale), and a drag does not
     change the selection. A tap under 8px opens the numeric keypad on that cell. */
  var x0=0,base=0,on=false,moved=0;
  cell.addEventListener('pointerdown',function(ev){
   if(!SEL)return; ev.preventDefault();
   on=true; moved=0; x0=ev.clientX; base=curVal(g,idx);
   try{ cell.setPointerCapture(ev.pointerId) }catch(e){}
  });
  cell.addEventListener('pointermove',function(ev){
   if(!on)return;
   var dx=ev.clientX-x0;
   moved=Math.max(moved,Math.abs(dx));
   if(Math.abs(dx)<8)return;                 /* under the threshold nothing moves yet */
   var v=base+dx*DRAG[g];
   applyVal(g,idx,Math.round(v*1000)/1000);
   paintProps();
  });
  ['pointerup','pointercancel'].forEach(function(e){ cell.addEventListener(e,function(ev){
   var was=on; on=false;
   if(was&&e==='pointerup'&&moved<8) openKeypad(g,idx,cell);
  }) });
 }
 function hdBtn(kind,path,title){
  var b=d.createElement('button'); b.className='hd'; b.dataset.hd=kind; b.setAttribute('aria-label',title);
  /* the box is set on the element itself: a stylesheet rule lost to whatever else styles buttons here */
  /* gen 39 #1: two header buttons at 44, so the title gets 128 and "خصائص أوبجكت" is not cut */
  ['width','min-width','max-width'].forEach(function(k){ b.style.setProperty(k,'44px','important') });
  b.style.setProperty('height','44px','important');
  b.style.setProperty('flex','0 0 44px','important');
  b.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>';
  b.onclick=function(){ var on=b.dataset.on==='1'; if(on) delete b.dataset.on; else b.dataset.on='1'; window['__kv'+kind]=!on };
  return b;
 }
 function buildProps(){
  if(!pw||pw.dataset.built)return; pw.dataset.built='1';
  pw.innerHTML='';
  var tb=d.createElement('div'); tb.className='tb';
  var title=d.createElement('span'); title.id='kv-props-title'; title.textContent='خصائص أوبجكت';
  /* gen 39: 128 for the title, no ellipsis - the two 44 buttons leave it exactly that */
  ['width','min-width','max-width','flex'].forEach(function(k){ title.style.setProperty(k,'128px','important') });
  title.style.setProperty('overflow','hidden','important');
  title.style.setProperty('white-space','nowrap','important');
  title.style.setProperty('text-overflow','clip','important');
  var x=d.createElement('button'); x.className='x'; x.textContent='✕'; x.onclick=function(){ openProps(false) };
  ['width','min-width','max-width'].forEach(function(k){ x.style.setProperty(k,'44px','important') });
  x.style.setProperty('height','44px','important'); x.style.setProperty('flex','0 0 44px','important');
  tb.appendChild(title);
  tb.appendChild(hdBtn('Chain','<path d="M9.5 14.5 14.5 9.5"/><path d="M11 7l1.5-1.5a3.5 3.5 0 0 1 5 5L16 12"/><path d="M13 17l-1.5 1.5a3.5 3.5 0 0 1-5-5L8 12"/>','سلسلة النسب'));
  tb.appendChild(x); pw.appendChild(tb);
  var bd=d.createElement('div'); bd.className='bd';
  /* the name row, 44 */
  var nr=d.createElement('div'); nr.className='nrow';
  var nl=d.createElement('span'); nl.className='lb'; nl.textContent='الاسم';
  var nv=d.createElement('span'); nv.className='val'; nv.id='kv-props-name'; nv.textContent='أوبجكت 1';
  nr.appendChild(nl); nr.appendChild(nv); bd.appendChild(nr);
  [['الموقع','م','pos'],['الدوران','°','rot'],['الحجم','×','scl']].forEach(function(def){
   var r=row(def[0],def[1]); bd.appendChild(r.row);
   fields[def[2]]=r.cells;
   r.cells.forEach(function(c,idx){ wireCell(c.c,def[2],idx) });
  });
  /* the material row, 44 */
  var mr=d.createElement('div'); mr.className='mrow';
  var ml=d.createElement('span'); ml.className='lb'; ml.textContent='الخامة';
  var mc=d.createElement('i'); mc.className='chip';
  var mv=d.createElement('span'); mv.className='val'; mv.id='kv-props-mat'; mv.textContent='رمادي 0.8';
  mr.appendChild(ml); mr.appendChild(mc); mr.appendChild(mv); bd.appendChild(mr);
  var del=d.createElement('button'); del.className='del'; del.id='kv-props-del';
  del.innerHTML='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13"/></svg><span>حذف أوبجكت</span>';
  /* generation 25: the delete is a 500ms long press, like the context strip */
  var dt=0;
  function doDel(){
   if(!SEL)return;
   try{ if(SEL.parent) SEL.parent.remove(SEL) }catch(e){}
   SEL=null;
   try{ window.select&&window.select(null) }catch(e){}
   openProps(false);
  }
  del.addEventListener('pointerdown',function(){ if(dt)clearTimeout(dt); dt=setTimeout(function(){ dt=0; doDel() },500) });
  ['pointerup','pointercancel','pointerleave'].forEach(function(e){ del.addEventListener(e,function(){ if(dt){clearTimeout(dt);dt=0} }) });
  del.addEventListener('click',function(){ if(SEL) kvApi.showMessage('دوس مطوّل للحذف') });
  bd.appendChild(del); pw.appendChild(bd);
 }
 function paintProps(){
  if(!pw||!propsOpen())return;
  var t=d.getElementById('kv-props-title'); if(t) t.textContent='خصائص أوبجكت';
  var nm=d.getElementById('kv-props-name');
  if(nm) nm.textContent = (SEL&&(SEL.userData&&SEL.userData.name||SEL.name)) || 'أوبجكت 1';
  var dis=!SEL;
  var dl=d.getElementById('kv-props-del'); if(dl){ dl.disabled=dis; dl.style.opacity=dis?'0.4':'1' }
  if(!fields.pos)return;
  ['pos','rot','scl'].forEach(function(g){
   fields[g].forEach(function(c,idx){
    var v=dis?0:curVal(g,idx);
    var txt = dis?'0.000':v.toFixed(3);
    if(/^-0(\.0+)?$/.test(txt)) txt = txt.slice(1);
    c.v.textContent = txt;
    /* «-12.500» and «1000.000» are wider than the 44px cell at 13px: they drop to 11px rather than
       being clipped or spilling out of the rounded box */
    /* generation 35: 13px up to 5 characters, 11 at 6, 10 at 7 and 8. The document's width check is
       number.width <= 40 with 2px padding, so nothing is squeezed and nothing is clipped. */
    var L=txt.length, fs=(L<=5?13:(L===6?11:10));
    c.v.style.fontSize=fs+'px';
   });
  });
 }

 /* ---- generation 25: the left column - edit tools only. 48 wide, left 6, bottom 8, nine 48x48 rows in
    three groups (4 inside a group, 16 between), 492 tall, icons only, the name on a 44 chip to its right. ---- */
 var ACC_ED='#C9A0F0', ACC_ED_FILL='rgba(201,160,240,.20)';
 var LCOL=[
  ['bevel','شطف','<path d="M5 19V9l6-6h8v10l-6 6H5Z"/><path d="M11 3v6h8"/>'],
  ['extrude','بثق','<rect x="4" y="9" width="10" height="10" rx="1"/><path d="M14 9V4h6v6h-5"/>'],
  ['inset','إنسِت','<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="8" y="8" width="8" height="8" rx="1"/>'],
  ['merge','دمج','<circle cx="9" cy="12" r="4"/><circle cx="15" cy="12" r="4"/>'],
  ['split','تفكيك','<path d="M12 3v18"/><path d="M6 8l-3 4 3 4M18 8l3 4-3 4"/>'],
  ['mirror','مرآة','<path d="M12 3v18"/><path d="M9 7 4 12l5 5M15 7l5 5-5 5"/>'],
  ['subdiv','تقسيم','<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M12 4v16M4 12h16"/>'],
  ['loop','حلقة','<rect x="4" y="7" width="16" height="10" rx="2"/><path d="M12 4v3M12 17v3"/>'],
  ['repeat','كرّر','<path d="M20 12a8 8 0 1 1-3-6.2"/><path d="M20 4v4h-4"/>']
 ];
 var lcol=null, lcolArmed=null, lastCmd=null;
 var OPS={bevel:'bevel',extrude:'extrude',inset:'inset',merge:'merge',split:'dissolve',mirror:'symmetrize',subdiv:'subdivide',loop:'loopcut'};
 function runCmd(k){
  try{
   if(k==='repeat'){ if(lastCmd) return runCmd(lastCmd); return }
   if((k==='merge'||k==='split')&&edApi&&edApi.mode&&edApi.mode()==='f') return;
   var fn=window.edApi&&edApi[OPS[k]];
   if(typeof fn==='function'){ fn.call(edApi); lastCmd=k }
  }catch(e){ try{ kvApi.showMessage('الأداة محتاجة تحديد وش أو ضلع') }catch(err){} }
 }
 function paintLcol(){
  if(!lcol)return;
  var mode=''; try{ mode=window.edApi&&edApi.mode?edApi.mode():'' }catch(e){}
  [].forEach.call(lcol.querySelectorAll('button'),function(b){
   var k=b.dataset.k;
   var off=((k==='merge'||k==='split')&&mode==='f');
   b.disabled=off;
   b.style.setProperty('opacity',off?'0.4':'1','important');
   if(lcolArmed===k){ b.style.setProperty('background',ACC_ED_FILL,'important'); b.style.setProperty('color',ACC_ED,'important') }
   else { b.style.setProperty('background','transparent','important'); b.style.setProperty('color','#A9B5C4','important') }
  });
  try{ paintPanel() }catch(e){}
 }
 function lcolChip(b,name){
  var e=chipEl(); if(!e||!b)return;
  e.textContent=name; e.style.display='flex';
  var w=e.getBoundingClientRect().width||120;
  var cr=lcol.getBoundingClientRect();
  /* chip.left === column.right + 8 */
  e.style.left=Math.round(cr.right+8)+'px';
  e.style.top=Math.round(b.getBoundingClientRect().top+2)+'px';
  /* the chip stays while the finger is down and goes 1.2s after it lifts (gen 58), so the timer starts on release */
  if(chipT){ clearTimeout(chipT); chipT=0 }
 }
 function lcolChipRelease(){
  var e=chip; if(!e||e.style.display==='none')return;
  if(chipT)clearTimeout(chipT);
  chipT=setTimeout(function(){ e.style.display='none'; chipT=0 },1200);
 }
 function lcolBuild(){
  if(lcol&&lcol.parentNode)return lcol;
  lcol=d.createElement('div'); lcol.id='kv-lcol';
  lcol.style.cssText='position:fixed;left:6px;bottom:112px;width:48px;height:492px;display:none;flex-direction:column;padding:4px 0 0;box-sizing:border-box;z-index:208;pointer-events:auto;direction:rtl;background:transparent';
  LCOL.forEach(function(c,i){
   if(i===3||i===6){ var g=d.createElement('div'); g.style.cssText='height:16px;flex:0 0 16px'; lcol.appendChild(g) }
   else if(i>0){ var sp=d.createElement('div'); sp.style.cssText='height:4px;flex:0 0 4px'; lcol.appendChild(sp) }
   var b=d.createElement('button'); b.dataset.k=c[0]; b.setAttribute('aria-label',c[1]);
   b.style.cssText='width:48px;height:48px;flex:0 0 48px;border:0;border-radius:12px;background:transparent;color:#A9B5C4;display:flex;align-items:center;justify-content:center;padding:0;box-sizing:border-box';
   b.innerHTML='<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+c[2]+'</svg>';
   b.addEventListener('pointerdown',function(){ lcolChip(b,c[1]) });
   ['pointerup','pointercancel','pointerleave'].forEach(function(evn){ b.addEventListener(evn,lcolChipRelease) });
   /* a second tap on the armed row disarms it (and closes the panel), like the rail rows */
   b.addEventListener('click',function(){ if(lcolArmed===c[0]){ lcolArmed=null; paintLcol(); return } lcolArmed=c[0]; runCmd(c[0]); paintLcol() });
   lcol.appendChild(b);
  });
  (d.getElementById('kv-windows')||d.body).appendChild(lcol);
  return lcol;
 }
 window.__kvLcol={el:function(){return lcol},run:runCmd,armed:function(){return lcolArmed}};

 /* ---- generation 23/25: the 240 edit panel. left 6, bottom 8, header 48 (back / title / hide / close,
    each 44x44 with 8 between), the three mode cells 72x56 in a 64 row, the armed-tool chip in a 30 row,
    three 56 param rows (168), a 4 gap, then the 3x3 command grid 224x140. 460 with a tool armed, 430
    without it. While the panel is open the left column is display:none: the panel takes its place. ---- */
 /* RTL flex puts the first child on the right: this order reads وش · ضلع · رأس from left to right,
    which is the designer's draft order. */
 var MODES=[['v','رأس','<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/>'],
            ['e','ضلع','<path d="M4 19 20 5"/><circle cx="4" cy="19" r="2"/><circle cx="20" cy="5" r="2"/>'],
            ['f','وش','<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/>']];
 var PTOOLS={bevel:[['شطف','م'],['القطع','#'],['البروفايل','٪']],
             extrude:[['المسافة','م'],['الاتجاه','#'],['الانقسام','#']],
             inset:[['المسافة','م'],['البروفايل','٪'],['الاتجاه','#']],
             subdiv:[['القطع','#'],['الانقسام','#'],['الحد','#']]};
 var pnl=null, pnlHidden=false, pnlTool=null;
 function pnlBtn(id,svg,fn,color){
  var b=d.createElement('button'); b.id=id;
  b.style.cssText='width:44px;height:44px;flex:0 0 44px;border:0;border-radius:12px;background:transparent;color:'+(color||'#9BA7B7')+';display:flex;align-items:center;justify-content:center;padding:0;box-sizing:border-box';
  b.innerHTML='<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+svg+'</svg>';
  b.onclick=fn; return b;
 }
 function pnlEl(){
  if(pnl&&pnl.parentNode)return pnl;
  pnl=d.createElement('div'); pnl.id='kv-editpanel';
  pnl.style.cssText='position:fixed!important;left:62px!important;bottom:8px!important;width:240px!important;box-sizing:border-box!important;display:none;flex-direction:column!important;background:rgba(20,22,26,.94)!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;border:0!important;border-radius:14px!important;box-shadow:0 8px 24px rgba(0,0,0,.45)!important;overflow:hidden!important;pointer-events:auto!important;direction:rtl;z-index:9600!important';
  var hd=d.createElement('div'); hd.id='kv-pnl-hd';
  hd.style.cssText='height:48px;flex:0 0 48px;display:flex;align-items:center;gap:8px;padding:0 12px;box-sizing:border-box';
  /* the document asks for two buttons only: the title sits at the far right (12 from the edge), then the
     hide button, then close at the far left. No back button and no apply. */
  var title=d.createElement('span'); title.id='kv-pnl-title'; title.textContent='التعديل';
  title.style.cssText='flex:1 1 auto;font:600 14px/24px '+FONT+';color:#DCE4EE;text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
  hd.appendChild(title);
  hd.appendChild(pnlBtn('kv-pnl-hide','<path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6Z"/><path d="M4.5 19.5 19.5 4.5"/>',function(){ pnlHidden=!pnlHidden; paintPanel() }));
  hd.appendChild(pnlBtn('kv-pnl-close','<path d="M6 6l12 12M18 6 6 18"/>',function(){ lcolArmed=null; pnlClose(); paintLcol(); try{ paintDim() }catch(e){} }));
  pnl.appendChild(hd);
  var mr=d.createElement('div'); mr.id='kv-pnl-modes';
  mr.style.cssText='height:64px;flex:0 0 64px;display:flex;gap:4px;padding:4px 8px;box-sizing:border-box';
  MODES.forEach(function(m){
   var c=d.createElement('button'); c.dataset.m=m[0];
   c.style.cssText='width:72px;height:56px;flex:0 0 72px;box-sizing:border-box;border:1px solid rgba(255,255,255,.08);border-radius:12px;background:transparent;color:#9BA7B7;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:0';
   c.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+m[2]+'</svg><span style="font:500 13px/19px '+FONT+'">'+m[1]+'</span>';
   c.onclick=function(){ try{ window.edApi&&edApi.setMode&&edApi.setMode(m[0]) }catch(e){}; paintPanel() };
   mr.appendChild(c);
  });
  pnl.appendChild(mr);
  var tc=d.createElement('div'); tc.id='kv-pnl-tool';
  tc.style.cssText='height:30px;flex:0 0 30px;display:flex;align-items:center;padding:0 8px;box-sizing:border-box';
  var tcs=d.createElement('span'); tcs.id='kv-pnl-toolchip';
  tcs.style.cssText='height:24px;display:none;align-items:center;padding:0 10px;border-radius:12px;font:600 13px/19px '+FONT+';background:rgba(201,160,240,.20);color:#C9A0F0;white-space:nowrap';
  tc.appendChild(tcs); pnl.appendChild(tc);
  var pr=d.createElement('div'); pr.id='kv-pnl-params';
  pr.style.cssText='height:168px;flex:0 0 168px;display:flex;flex-direction:column;padding:0 8px;box-sizing:border-box';
  pnl.appendChild(pr);
  var gw=d.createElement('div'); gw.id='kv-pnl-gridwrap';
  gw.style.cssText='flex:0 0 140px;margin-top:4px;padding:0 8px 6px;box-sizing:border-box';
  var g=d.createElement('div'); g.id='kv-pnl-grid';
  g.style.cssText='display:grid;grid-template-columns:repeat(3,72px);grid-auto-rows:44px;gap:4px;width:224px;height:140px';
  LCOL.forEach(function(c){
   var b=d.createElement('button'); b.dataset.k=c[0];
   b.style.cssText='width:72px;height:44px;box-sizing:border-box;border:1px solid rgba(255,255,255,.08);border-radius:12px;background:transparent;color:#DCE4EE;display:flex;align-items:center;justify-content:center;gap:4px;padding:0';
   b.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+c[2]+'</svg><span style="font:500 13px/19px '+FONT+'">'+c[1]+'</span>';
   b.onclick=function(){ if(lcolArmed===c[0]){ lcolArmed=null; paintLcol(); paintPanel(); return } lcolArmed=c[0]; runCmd(c[0]); paintLcol(); paintPanel() };
   g.appendChild(b);
  });
  gw.appendChild(g); pnl.appendChild(gw);
  (d.getElementById('kv-windows')||d.body).appendChild(pnl);
  return pnl;
 }
 function pnlInputs(){ var bar=d.getElementById('ed-bar'); if(!bar)return [];
  return [].slice.call(bar.querySelectorAll('input[type=number]')).slice(0,3) }
 /* the document asks for the profile as a percentage: 50, not 0.50 */
 function pnlFmt(i,v){ var n=parseFloat(v); if(!isFinite(n))return '0.00';
  if(i===2) return String(Math.round(n*100));
  return String(+(+n).toFixed(3)) }
 function pnlNudge(i,dir){
  var inp=pnlInputs()[i]; if(!inp)return null;
  var st=Math.abs(parseFloat(inp.step))||0.01, cur=parseFloat(inp.value); if(!isFinite(cur))cur=0;
  var v=cur+dir*st, dec=(String(inp.step||'').split('.')[1]||'').length;
  inp.value=dec?+v.toFixed(dec):Math.round(v);
  /* the app's own path: the value, then input and change, both bubbling */
  inp.dispatchEvent(new Event('input',{bubbles:true}));
  inp.dispatchEvent(new Event('change',{bubbles:true}));
  pnlSyncParams(); return inp.value }
 function pnlSyncParams(){
  if(!pnl)return; var ins=pnlInputs();
  [].forEach.call(pnl.querySelectorAll('.prow'),function(r,ri){
   var c=r.querySelectorAll('.pcell'); if(!c.length)return;
   if(c[1]) c[1].textContent=ins[ri]?pnlFmt(ri,ins[ri].value):'\u2014';
  }) }
 function pnlParams(tool){
  var pr=pnl&&pnl.querySelector('#kv-pnl-params'); if(!pr)return;
  var rows=PTOOLS[tool]||[]; pr.innerHTML='';
  for(var i=0;i<3;i++){
   var r=d.createElement('div'); r.className='prow';
   r.style.cssText='height:56px;flex:0 0 56px;display:flex;align-items:center;gap:4px;box-sizing:border-box';
   var nm=d.createElement('span'); nm.style.cssText='width:56px;flex:0 0 56px;font:500 13px/19px '+FONT+';color:#DCE4EE;white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
   nm.textContent=rows[i]?rows[i][0]:'—';
   var un=d.createElement('span'); un.style.cssText='width:20px;flex:0 0 20px;font:400 11px/16px '+FONT+';color:#9BA7B7;text-align:center';
   un.textContent=rows[i]?rows[i][1]:'';
   r.appendChild(nm); r.appendChild(un);
   for(var j=0;j<3;j++){
    var c=d.createElement('button'); c.className='pcell'; c.disabled=!rows.length;
    c.style.cssText='width:44px;height:44px;flex:0 0 44px;box-sizing:border-box;border:1px solid rgba(255,255,255,.07);border-radius:12px;background:rgba(0,0,0,.26);color:#DCE4EE;font:500 13px/19px '+FONT+';padding:0;opacity:'+(rows.length?'1':'0.4');
    /* [minus][value][plus]: the three 44 cells are one stepper, and the 20px cell beside the name is the unit */
    c.textContent=(j===1)?(rows[i]?pnlFmt(i,0):'—'):(j===0?'\u2212':'+');
    if(j!==1){ (function(rowIdx,dir,btn){ btn.onclick=function(){ pnlNudge(rowIdx,dir) } })(i,j===0?-1:1,c) }
    else { c.style.cursor='default' }
    r.appendChild(c);
    if(j<2){ var sp=d.createElement('span'); sp.style.cssText='width:4px;flex:0 0 4px'; r.appendChild(sp) }
   }
   pr.appendChild(r);
  }
 }
 /* the app's own bar is closed for good while edit mode is on: it sits over the canvas at z 9001 and the
    only way to select a face is to have the canvas reachable. Its five functions move into the panel. */
 function barKill(){
  var b=d.getElementById('ed-bar'); if(!b)return;
  var on=false; try{ on=!!(window.edApi&&edApi.isOn&&edApi.isOn()) }catch(e){}
  if(on){ if(b.style.getPropertyValue('display')!=='none'||b.style.getPropertyPriority('display')!=='important') b.style.setProperty('display','none','important') }
  else if(b.style.getPropertyPriority('display')==='important'){ b.style.removeProperty('display') }
 }
 /* the bar element is created lazily by the app, so the guard is a cheap tick rather than a one-shot hook */
 try{ setInterval(barKill,200) }catch(e){}
 try{
  var _bk0=d.getElementById('ed-bar');
  if(_bk0) new MutationObserver(barKill).observe(_bk0,{attributes:true,attributeFilter:['style']});
  var _x0=window.edApi&&edApi.exit, _e0=window.edApi&&edApi.enter;
  if(window.edApi){ edApi.enter=function(){ var r=_e0.apply(this,arguments); setTimeout(barKill,0); setTimeout(barKill,120); return r };
   edApi.exit=function(){ var r=_x0.apply(this,arguments); setTimeout(barKill,0); return r } }
 }catch(e){}
 var pnlSaved={};
 /* while the panel is open the app's own bar (and the body menu that rides on the touch) are hidden, and put
    back exactly as they were the moment the panel closes - nothing is lost, they are one tap away */
 function pnlAppHide(){
  /* every app surface whose id starts with ed-: the bar, the body menu, the tooltip and any help line */
  var L=d.querySelectorAll('[id^="ed-"], #rs-toast');
  for(var i=0;i<L.length;i++){ var x=L[i], id=x.id; if(!id)continue;
   if(!(id in pnlSaved)) pnlSaved[id]=x.style.display||'';
   x.style.setProperty('display','none','important') }
  var ch=d.getElementById('kv-chip');
  if(ch){ if(!('kv-chip' in pnlSaved)) pnlSaved['kv-chip']=ch.style.display||'';
   ch.style.setProperty('display','none','important') } }
 function pnlAppShow(){
  Object.keys(pnlSaved).forEach(function(id){
   var x=d.getElementById(id); if(!x)return;
   if(pnlSaved[id]) x.style.setProperty('display',pnlSaved[id],'important'); else x.style.removeProperty('display') });
  pnlSaved={} }
 var pnlTimer=null;
 function pnlStopSync(){ if(pnlTimer){ clearInterval(pnlTimer); pnlTimer=null } }
 function pnlOpen(){ return !!(pnl&&pnl.style.display==='flex') }
 var pnlRestore=null;
 function pnlRestoreEl(){
  if(pnlRestore&&pnlRestore.parentNode)return pnlRestore;
  pnlRestore=d.createElement('button'); pnlRestore.id='kv-pnl-restore';
  pnlRestore.style.cssText='position:fixed!important;left:66px!important;top:318px!important;width:44px!important;height:44px!important;box-sizing:border-box!important;display:none;align-items:center;justify-content:center;border:0!important;border-radius:12px!important;background:rgba(20,22,26,.94)!important;backdrop-filter:none!important;color:#C9A0F0;padding:0;pointer-events:auto!important;z-index:9601!important';
  pnlRestore.onclick=function(){ pnlHidden=false; paintPanel() };
  (d.getElementById('kv-windows')||d.body).appendChild(pnlRestore);
  return pnlRestore;
 }
 function pnlClose(){ pnlHidden=false; pnlStopSync(); try{ pnlAppShow() }catch(err){}; if(pnl) pnl.style.display='none'; paintLcol() }
 function paintPanel(){
  var e=edOn(), armed=lcolArmed;
  /* the panel takes the column's place at left 6: while it is open the column is display:none, not covered */
  var colHide=function(){ try{ if(lcol) lcol.style.display='none' }catch(err){} };
  var colShow=function(){ try{ if(lcol&&edOn()) lcol.style.display='flex' }catch(err){} };
  if(!e){ if(pnl){ pnl.style.display='none' } if(pnlRestore) pnlRestore.style.display='none'; return }
  var el=pnlEl();
  if(!armed){ pnlHidden=false; el.style.display='none'; if(pnlRestore) pnlRestore.style.display='none'; try{ pnlAppShow() }catch(err){}; try{ crawlClose() }catch(err){}; try{ paintDim() }catch(err){}; return }
  if(pnlHidden){
   /* the restore button lands exactly on the hide button's rect: measure it while the panel is still shown */
   var hb=null; try{ hb=el.querySelector('#kv-pnl-hide').getBoundingClientRect() }catch(err){}
   el.style.display='none';
   try{ pnlAppShow() }catch(err){}
   var rb=pnlRestoreEl(); rb.style.display='flex';
   if(hb&&hb.width){
    rb.style.setProperty('left',Math.round(hb.x)+'px','important');
    rb.style.setProperty('top',Math.round(hb.y)+'px','important'); }
   var svg=''; LCOL.forEach(function(c){ if(c[0]===armed) svg=c[2] });
   rb.innerHTML='<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+svg+'</svg><span style="position:absolute;right:4px;top:4px;width:12px;height:12px;border-radius:6px;background:#C9A0F0"></span>';
   rb.style.position='fixed';
   return }
  if(pnlRestore) pnlRestore.style.display='none';
  try{ if(WIN_OPEN) closeWin() }catch(err){}
  el.style.display='flex';
  /* while the panel is open it is the only surface in its area: the app's touch menu and tooltip are
     closed, and the panel itself sits above them (9600 > #ed-selm 9500 > #ed-bar 9001) */
  try{ pnlAppHide() }catch(err){}
  try{ crawlOpen() }catch(err){}
  try{ paintDim() }catch(err){}
  el.style.setProperty('height',(armed?460:430)+'px','important');
  var mode=''; try{ mode=window.edApi&&edApi.mode?edApi.mode():'' }catch(err){}
  [].forEach.call(el.querySelectorAll('#kv-pnl-modes button'),function(b){
   if(b.dataset.m===mode){ b.style.background='rgba(201,160,240,.2)'; b.style.border='0'; b.style.color='#C9A0F0' }
   else { b.style.background='transparent'; b.style.border='1px solid rgba(255,255,255,.08)'; b.style.color='#9BA7B7' }
  });
  var tcs=el.querySelector('#kv-pnl-toolchip');
  if(tcs){ var nm=''; LCOL.forEach(function(c){ if(c[0]===armed) nm=c[1] });
   /* the document keeps the armed tool's chip inside the panel: 13px, 24 high, in the mode's accent */
   tcs.textContent=nm; tcs.style.display=nm?'flex':'none';
   tcs.style.height='24px'; tcs.style.font='600 13px/24px '+FONT; tcs.style.color='#C9A0F0' }
  if(armed!==pnlTool){ pnlTool=armed; pnlParams(armed) }
  try{ pnlSyncParams(); if(!pnlTimer) pnlTimer=setInterval(pnlSyncParams,300) }catch(err){}
  [].forEach.call(el.querySelectorAll('#kv-pnl-grid button'),function(b){
   var k=b.dataset.k, off=((k==='merge'||k==='split')&&mode==='f')||(k==='repeat'&&!lastCmd);
   b.disabled=off; b.style.opacity=off?'0.4':'1';
   if(k===armed){ b.style.background=ACC_ED_FILL; b.style.color=ACC_ED; b.style.borderColor='rgba(201,160,240,.42)' }
   else { b.style.background='transparent'; b.style.color='#DCE4EE'; b.style.borderColor='rgba(255,255,255,.08)' }
  });
 }

 /* ---- generation 22: the numeric keypad in the card. 4x4 = 16 keys 52x44 in 220x188, the card 240x352
    (48 header + 56 value row + 196 keypad + 52 footer). Digits read left to right, the numbers are LTR. ---- */
 var INPUT={on:false,g:'pos',idx:0,buf:'',fresh:true,base:0,rowEl:null};
 function keypadEl(){
  var wrap=d.createElement('div'); wrap.className='in';
  /* the axis letter sits above the number, as in the cells themselves, so the row says which axis is
     being typed into. The unit comes after the number, never between the name and it, and ± lives in
     the row rather than becoming a thirteenth key that would break the 3x4 pad. */
  var vr=d.createElement('div'); vr.className='vrow';
  var l=d.createElement('span'); l.className='l'; l.id='kv-kp-l';
  var u=d.createElement('span'); u.className='u'; u.id='kv-kp-u';
  var nb=d.createElement('div'); nb.className='numb';
  var axl=d.createElement('span'); axl.className='ax'; axl.id='kv-kp-ax'; axl.textContent='X';
  var b=d.createElement('span'); b.className='b'; b.id='kv-kp-b'; b.textContent='0';
  nb.appendChild(axl); nb.appendChild(b);
  var sgn=d.createElement('button'); sgn.className='sgn'; sgn.id='kv-kp-sgn'; sgn.textContent='±';
  sgn.title='اقلب الإشارة';
  sgn.addEventListener('click',function(){ keyPress('±') });
  /* the unit sits right after the name exactly as it does in the card's own rows, so it does not jump
     when the pad opens */
  vr.appendChild(l); vr.appendChild(u); vr.appendChild(nb); vr.appendChild(sgn); wrap.appendChild(vr);
  var kp=d.createElement('div'); kp.className='kpad';
  /* generation 32: twelve keys 72x44, four rows of three, 1 2 3 / 4 5 6 / 7 8 9 / . 0 ⌫, no Enter.
     «تطبيق» is not a key any more: it sits in the 52px footer under the pad. */
  var KEYS=['1','2','3','4','5','6','7','8','9','.','0','⌫'];
  for(var r=0;r<4;r++){
   var row=d.createElement('div'); row.className='krow';
   for(var c=0;c<3;c++){
    var k=KEYS[r*3+c];
    var bt=d.createElement('button'); bt.textContent=k; bt.dataset.k=k;
    if(k==='⌫') bt.className='fn';
    (function(kk){ bt.addEventListener('click',function(){ keyPress(kk) }) })(k);
    row.appendChild(bt);
   }
   kp.appendChild(row);
  }
  wrap.appendChild(kp);
  var ft=d.createElement('div'); ft.className='ftr';
  var ap=d.createElement('button'); ap.id='kv-props-apply'; ap.textContent='تطبيق'; ap.disabled=true;
  ap.addEventListener('click',function(){ keyPress('تطبيق') });
  ft.appendChild(ap); wrap.appendChild(ft);
  return wrap;
 }
 function openKeypad(g,idx,cell){
  if(!pw||!SEL)return;
  INPUT.on=true; INPUT.g=g; INPUT.idx=idx; INPUT.rowEl=cell?cell.parentNode:null;
  INPUT.base=curVal(g,idx);
  /* the buffer opens empty and the cell keeps showing the old value, faded, until the first digit
     replaces it. An empty buffer applied changes nothing: the card just goes back to its rows. */
  INPUT.buf=''; INPUT.fresh=true;
  /* the tap that opened the pad is still a gesture: its click lands on whichever key appears under the
     finger, so the first key press within the same gesture is ignored */
  INPUT.openedAt=performance.now();
  if(!pw.querySelector('.in')) pw.appendChild(keypadEl());
  /* «تطبيق» carries the mode's fill, solid, with the dark ink - not the 20% wash the chip uses */
  try{
   var apk=pw.querySelector('#kv-props-apply');
   if(apk){ var ink=modeInk();
    apk.style.setProperty('background',ink.fill,'important');
    apk.style.setProperty('color',ink.ink,'important');
    apk.style.setProperty('border','0','important');
   }
  }catch(e){}
  pw.dataset.in='1';
  paintKeypad();
  cardCrawl();
 }
 function keyPress(k){
  /* only the keys that can appear under the opening tap are held back: ± and «تطبيق» are elsewhere
     on the card and must answer at once */
  if('0123456789.⌫'.indexOf(k)>=0 && performance.now()-(INPUT.openedAt||0)<350) return;
  var g=INPUT.g;
  if(k==='تطبيق'){ closeKeypad(true); return }
  if(k==='مسح'){ INPUT.buf=''; INPUT.fresh=true }
  else if(k==='⌫'){ INPUT.fresh=false; INPUT.buf = INPUT.buf.length>1? INPUT.buf.slice(0,-1) : '' }
  else if(k==='±'){ INPUT.fresh=false; if(INPUT.buf!=='') INPUT.buf = INPUT.buf.charAt(0)==='-'? INPUT.buf.slice(1) : '-'+INPUT.buf }
  else if(k==='−'){ INPUT.fresh=false; INPUT.buf=String(+(((parseFloat(INPUT.buf)||0)-STEP[g]).toFixed(4))) }
  else if(k==='+'){ INPUT.fresh=false; INPUT.buf=String(+(((parseFloat(INPUT.buf)||0)+STEP[g]).toFixed(4))) }
  else if(k==='.'){ if(INPUT.fresh){ INPUT.buf='.'; INPUT.fresh=false; paintKeypad(); return } if(INPUT.buf.indexOf('.')<0) INPUT.buf+='.' }
  else {
   if(INPUT.fresh){ INPUT.buf=k; INPUT.fresh=false; paintKeypad(); return }
   var dot=INPUT.buf.indexOf('.');
   if(dot>=0 && INPUT.buf.length-dot-1>=3){ paintKeypad(); return }
   if(INPUT.buf.length>=8){ paintKeypad(); return }   /* maxLength 8, «-999.999» */
   INPUT.buf = (INPUT.buf==='0')? k : INPUT.buf+k;
  }
  paintKeypad();
 }
 function paintKeypad(){
  var b=d.getElementById('kv-kp-b'), ap=d.getElementById('kv-props-apply');
  var l=d.getElementById('kv-kp-l'), u=d.getElementById('kv-kp-u');
  var ax=d.getElementById('kv-kp-ax'); if(ax) ax.textContent=['X','Y','Z'][INPUT.idx]||'X';
  if(l) l.textContent = INPUT.g==='pos'?'الموضع':(INPUT.g==='rot'?'الدوران':'الحجم');
  if(u) u.textContent = INPUT.g==='pos'?'م':(INPUT.g==='rot'?'°':'×');
  if(b){
   if(INPUT.buf===''){ b.textContent=(INPUT.g==='rot')?INPUT.base.toFixed(3):INPUT.base.toFixed(3); b.style.opacity='.45' }
   else { b.textContent=INPUT.buf; b.style.opacity='1' }
  }
  /* an empty buffer still applies: it closes the card and sends nothing. A buffer holding only «.» is
     not a value and keeps تطبيق disabled. */
  var ok = INPUT.buf==='' || /^-?\d+(\.\d{1,3})?$/.test(INPUT.buf);
  if(ap) ap.disabled = !ok;
 }
 function closeKeypad(apply){
  if(!INPUT.on)return;
  if(apply){
   var v=parseFloat(INPUT.buf);
   /* nothing typed means nothing to send: the value stays as it was and no flash claims a change */
   if(INPUT.buf==='') v=NaN;
   if(isFinite(v)){
    applyVal(INPUT.g,INPUT.idx,v);
    var r=INPUT.rowEl;
    if(r){ r.classList.add('flash'); setTimeout(function(){ r.classList.remove('flash') },600) }
   }
  }
  INPUT.on=false; if(pw) delete pw.dataset.in;
  paintProps(); paintDim(); cardCrawl();
 }
 window.__kvKeypad={open:openKeypad,press:keyPress,close:closeKeypad,state:function(){return {on:INPUT.on,g:INPUT.g,idx:INPUT.idx,buf:INPUT.buf}}};

 /* ---- the regions are the shell's own; the old shell adopts body children into #rs-live and hides
    them, so every region is held at the document root with inline geometry no stylesheet can take back ---- */
 var REG={
  'kv-canvas':['block','inset:0;pointer-events:none'],
  'kv-hud':['flex','left:0;right:0;top:0;height:0;pointer-events:none'],
  /* the rail is bottom-anchored and 384 tall (railGeometry). own() used to force top:0;bottom:0 here
     every 500ms, which made the rail full height for one frame and left a stale #0B0E12 strip over
     the canvas above the rail ---- */
  'kv-rail':['flex','right:6px;top:auto;bottom:8px;width:48px'],
  'kv-rail-controls':['block','right:48px;top:0;bottom:0'],
  'kv-windows':['block','inset:0;pointer-events:none'],
  'qfps':['block','left:8px;top:8px;width:44px;height:12px'],
  'kv-library':['none',''],'kv-uv2d':['none',''],'kv-load':['none',''],'kv-dialog':['none','top:8px;left:12px;width:240px;height:160px;z-index:200;box-sizing:border-box;padding:0;overflow:hidden'],'kv-window-stack':['none','']
 };
 function own(){
  Object.keys(REG).forEach(function(id){
   var e=d.getElementById(id); if(!e)return;
   if(e.parentElement!==d.documentElement) d.documentElement.appendChild(e);
   var v=REG[id];
   e.style.setProperty('position','fixed','important');
   e.style.setProperty('display',v[0],'important');
   if(v[1]) v[1].split(';').forEach(function(kv){ var i=kv.indexOf(':'); if(i>0) e.style.setProperty(kv.slice(0,i).trim(), kv.slice(i+1).trim(), 'important') });
  });
  var rc=d.getElementById('kv-rail-controls');
  /* the controls column opens only for a tool that ships controls (none in this step) */
  if(rc) rc.style.setProperty('width','0px','important');
  var rail2=d.getElementById('kv-rail');
  if(rail2) rail2.style.setProperty('width',railWidth()+'px','important');
  /* gen 39 #7: the object/edit row is purple in edit mode, green in object mode */
  try{
   /* rows[k] is the row button itself */
   var er=rows['edit'];
   if(er&&er.querySelector){
    var dot=er.querySelector('.dot');
    var col=edOn()?ACC_ED:'#A8E063';
    if(dot) dot.style.setProperty('background',col,'important');
    er.style.setProperty('color',edOn()?ACC_ED:'#dbe6f2','important');
   }
  }catch(e){}
  var dlg2=d.getElementById('kv-dialog');
  if(dlg2) dlg2.style.setProperty('display', dlg2.children.length? 'block':'none','important');
  /* the 48% scrim leaves with the prompt: when the dialog is gone the screen goes back to the canvas */
  try{
   var sc2=d.getElementById('kv-scrim');
   if(sc2) sc2.style.setProperty('display', (dlg2&&getComputedStyle(dlg2).display!=='none')? 'block':'none','important');
  }catch(e){}
  var hud2=d.getElementById('kv-hud');
  if(hud2) hud2.style.setProperty('height','0px','important');
 }
 own(); applyRailWidth(); if(rail) rail.classList.toggle('armed', !!armed); setInterval(own,500);
 railSync(); setInterval(railSync,80);
 /* the frame counter: the app keeps its own element and rewrites its text each second; the shell only
    fixes its box, because an app rule was winning over the stylesheet */
 function ownFps(){
  var q=d.getElementById('qfps'); if(!q) return;
  var st={'position':'fixed','left':'8px','top':'8px','width':'44px','height':'12px','font-size':'11px',
   'line-height':'12px','text-align':'center','display':'block','overflow':'hidden','z-index':'209',
   'background':'rgba(11,14,18,.6)','border-radius':'6px','color':'#9BA7B7','font-family':FONT,'padding':'0'};
  Object.keys(st).forEach(function(k){ q.style.setProperty(k, st[k], 'important') });
 }
 ownFps(); setInterval(ownFps, 500);


 /* ---- kv-dialog: the autosave restore prompt is the first thing that comes back here ----
    the old shell hid anything it adopted into #rs-live, so the prompt telling you a saved copy
    exists was invisible. It is interactive, so nothing here hides it on a timer. */
 var dlg=d.getElementById('kv-dialog');
 var scrim=null;
 function getScrim(){
  if(scrim&&scrim.isConnected)return scrim;
  scrim=d.createElement('div'); scrim.id='kv-scrim';
  (d.getElementById('kv-root')||d.body).appendChild(scrim);
  return scrim;
 }
 function dressToast(t){
  if(!t||!dlg)return;
  if(t.parentElement!==dlg) dlg.appendChild(t);
  dlg.style.setProperty('display','block','important');
  dlg.style.setProperty('top','8px','important');
  dlg.style.setProperty('left','12px','important');
  dlg.style.setProperty('right','auto','important');
  dlg.style.setProperty('bottom','auto','important');
  dlg.style.setProperty('transform','none','important');
  /* the prompt is a 240x160 window at x 12; the card fills it, so nothing inside it can sit off the left */
  dlg.style.setProperty('width','240px','important');
  dlg.style.setProperty('height','160px','important');
  dlg.style.setProperty('box-sizing','border-box','important');
  dlg.style.setProperty('padding','0','important');
  dlg.style.setProperty('pointer-events','auto','important');
  dlg.style.setProperty('z-index','200','important');
  t.style.setProperty('position','static','important');
  t.style.setProperty('display','flex','important');
  t.style.setProperty('flex-direction','column','important');
  t.style.setProperty('justify-content','center','important');
  t.style.setProperty('align-items','stretch','important');
  t.style.setProperty('gap','8px','important');
  t.style.setProperty('box-sizing','border-box','important');
  t.style.setProperty('width','240px','important');
  t.style.setProperty('max-width','240px','important');
  t.style.setProperty('height','160px','important');
  t.style.setProperty('margin','0','important');
  t.style.setProperty('padding','12px','important');
  t.style.setProperty('overflow','hidden','important');
  t.style.setProperty('border-radius','14px','important');
  t.style.setProperty('background','rgba(20,22,26,.96)','important');
  t.style.setProperty('backdrop-filter','none','important');
  t.style.setProperty('border','1px solid #1d2735','important');
  t.style.setProperty('color','#dbe6f2','important');
  t.style.setProperty('font','500 13px/19px '+FONT,'important');
  t.style.setProperty('direction','rtl','important');
  t.style.setProperty('pointer-events','auto','important');
  t.style.setProperty('visibility','visible','important');
  t.style.setProperty('opacity','1','important');
  t.style.setProperty('transform','none','important');
  /* gen 37: both buttons carry the mode's colour, not the app's third green */
  var ink=modeInk();
  /* the app appends the two buttons straight to the card, so they share the flex line with the message
     and run past the right edge. They go into a row of their own. */
  var brow=t.querySelector('.kv-btnrow');
  if(!brow){ brow=d.createElement('div'); brow.className='kv-btnrow';
   brow.style.cssText='display:flex;gap:8px;width:100%;justify-content:flex-start;align-items:center;flex:0 0 auto';
   Array.prototype.slice.call(t.querySelectorAll('button')).forEach(function(b){ brow.appendChild(b) });
   t.appendChild(brow);
  }
  Array.prototype.forEach.call(t.children,function(c){
   if(c.tagName==='BUTTON')return;
   c.style.setProperty('width','100%','important');
   c.style.setProperty('text-align','right','important');
   c.style.setProperty('flex','0 0 auto','important');
  });
  Array.prototype.forEach.call(t.querySelectorAll('button'),function(b,bi){
   /* the first button (restore) is the one accent; the others are quiet outlined buttons, so the one that
      wipes the work is never the same weight as the one that keeps it */
   var primary=(bi===0);
   /* the app writes width:100% on these buttons in its own sheet, so the box has to be set inline */
   b.style.setProperty('flex','0 0 auto','important');
   b.style.setProperty('width','96px','important');
   b.style.setProperty('max-width','96px','important');
   b.style.setProperty('background',primary?ink.fill:'transparent','important');
   b.style.setProperty('color',primary?ink.ink:'#dbe6f2','important');
   b.style.setProperty('border',primary?'0':'1px solid #2a3647','important');
   b.style.setProperty('border-radius','12px','important');
   b.style.setProperty('min-width','96px','important');
   b.style.setProperty('height','48px','important');
   b.style.setProperty('margin','0','important');
   b.style.setProperty('padding','0','important');
   b.style.setProperty('font','600 13px/19px '+FONT,'important');
  });
  var sc=getScrim(); sc.style.setProperty('display','block','important');
  /* the scrim leaves in the same frame the prompt does: the app hides the dialog with its own inline
     style, and a 500ms tick left the dark sheet swallowing touches for 400ms after it was gone */
  try{
   if(!dlg.__kvScrimObs){
    dlg.__kvScrimObs=new MutationObserver(function(){
     try{ if(getComputedStyle(dlg).display==='none') sc.style.setProperty('display','none','important') }catch(e){}
    });
    dlg.__kvScrimObs.observe(dlg,{attributes:true,attributeFilter:['style','class']});
   }
  }catch(e){}
 }
 function undressToast(){
  if(scrim) scrim.style.setProperty('display','none','important');
 }
 /* ---- gen 39 #1: the context strip. The app's own face menu (#ed-selm, a shadow-root column of 12
    commands) is hidden in the stylesheet; this 284x44 strip takes its place at the bottom, eight pixels
    over the dimension line. Six 44x44 buttons with 4 between them, and a face counter that follows the
    selection. It appears 120ms after a face tap, fades in over 120ms while rising 8px, refuses touch for
    its first 200ms, and leaves when the selection empties, after four seconds without a touch, or when
    a window opens above it. ---- */
 var CTX={el:null,chip:null,shown:false,at:0,idle:0,guard:0};
 var CTX_ACTS=[
  ['bevel','شطف','<path d="M4 10h9v9H4z"/><path d="M13 10V5h6v5h-6"/>'],
  ['extrude','بثق','<path d="M5 10h9v9H5z"/><path d="M5 10V5h9v5"/>'],
  ['split','تقسيم','<path d="M12 3v18M3 12h18"/>'],
  ['merge','دمج','<path d="M3 8h7v8H3zM14 8h7v8h-7zM10 12h4"/>'],
  ['loop','حلقة','<rect x="4" y="7" width="16" height="10" rx="2"/><path d="M12 4v3M12 17v3"/>'],
  ['del','حذف','<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/>']
 ];
 function ctxAct(k){
  try{
   if(k==='bevel') edApi.bevel();
   else if(k==='extrude') edApi.extrude();
   else if(k==='split') edApi.subdivide();
   else if(k==='merge') edApi.merge();
   else if(k==='loop') edApi.loopcut();
   else if(k==='del') edApi.del('f');
  }catch(e){}
 }
 /* the name chip: 44 tall, y 628..672, centred on the cell that was pressed, gone 1.2s after the release */
 function ctxLabelShow(txt, btn){
  try{
   var chip=CTX.label;
   if(!chip){
    chip=d.createElement('div'); chip.id='kv-ctxlabel';
    var g={'position':'fixed','top':'628px','height':'44px','box-sizing':'border-box','display':'none',
     'align-items':'center','justify-content':'center','padding':'0 12px','border-radius':'12px',
     'background':'rgba(20,22,26,.96)','border':'1px solid #1d2735','color':'#dbe6f2',
     'font':'500 13px/19px '+FONT,'direction':'rtl','z-index':191,'white-space':'nowrap','pointer-events':'none'};
    Object.keys(g).forEach(function(k){ chip.style.setProperty(k,g[k],'important') });
    d.body.appendChild(chip); CTX.label=chip;
   }
   clearTimeout(CTX.labelT);
   /* gen 46 (ج): the counter fades out in 80ms while the name chip is up, and comes back 120ms after it */
   try{ if(CTX.chip){
    CTX.chip.style.setProperty('transition','opacity 80ms linear','important');
    CTX.chip.style.setProperty('opacity','0','important');
   } }catch(e){}
   chip.textContent=txt;
   chip.style.setProperty('display','flex','important');
   var br=btn.getBoundingClientRect(), cr=chip.getBoundingClientRect();
   var left=Math.round(br.left+br.width/2-cr.width/2);
   left=Math.max(6,Math.min(366-6-cr.width,left));
   chip.style.setProperty('left',left+'px','important');
  }catch(e){}
 }
 function ctxLabelHideLater(){
  clearTimeout(CTX.labelT);
  CTX.labelT=setTimeout(function(){
   if(CTX.label) CTX.label.style.setProperty('display','none','important');
   setTimeout(function(){
    try{ if(CTX.chip&&CTX.shown){
     CTX.chip.style.setProperty('transition','opacity 120ms linear','important');
     CTX.chip.style.setProperty('opacity','1','important');
    } }catch(e){}
   },120);
  },1200);
 }
 function ctxBuild(){
  if(CTX.el)return CTX.el;
  /* the page's sheet adopts any body child that holds a button and hides the adopted copy, so the strip
     lives in a shadow root: the sheet's observer cannot see these buttons and its rules cannot reach them */
  var el=d.createElement('div'); el.id='kv-ctx';
  var geo={'position':'fixed','left':'12px','top':'auto','bottom':'60px','width':'284px','height':'44px','box-sizing':'border-box',
   'z-index':'190','opacity':'0','transform':'translateY(8px)','transition':'opacity 120ms linear,transform 120ms ease-out',
   'pointer-events':'auto','direction':'rtl'};
  Object.keys(geo).forEach(function(k){ el.style.setProperty(k,geo[k],'important') });
  el.style.setProperty('display','none','important');
  d.body.appendChild(el);
  var sr=el.attachShadow({mode:'open'});
  sr.innerHTML='<style>'+
   '.r{width:284px;height:44px;display:flex;flex-direction:row-reverse;align-items:center;justify-content:flex-start;'+
   'gap:4px;padding:0;box-sizing:border-box;background:rgba(20,22,26,.94);border:1px solid #1d2735;border-radius:12px}'+
   'button{width:44px;height:44px;flex:0 0 44px;box-sizing:border-box;border:0;border-radius:12px;background:transparent;'+
   'color:'+ACC_ED+';padding:0;display:flex;align-items:center;justify-content:center;cursor:pointer}'+
   'button:active{background:rgba(201,160,240,.18)}'+
   '</style><div class="r"></div>';
  var row=sr.querySelector('.r');
  CTX_ACTS.forEach(function(a){
   var b=d.createElement('button'); b.dataset.act=a[0]; b.title=a[1]; b.setAttribute('aria-label',a[1]);
   b.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" '+
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+a[2]+'</svg>';
   if(a[0]==='del') b.style.setProperty('color','#E06A61');
   /* gen 45: a cell names itself on press; delete is the only cell that needs a 500ms hold */
   var hold=0, didLong=0;
   b.addEventListener('pointerdown',function(ev){
    ev.stopPropagation();
    if(performance.now()<CTX.guard)return;
    didLong=0; ctxLabelShow(a[1], b);
    if(a[0]==='del') hold=setTimeout(function(){ hold=0; didLong=1; ctxAct(a[0]); ctxIdle() },500);
   });
   ['pointerup','pointercancel','pointerleave'].forEach(function(evn){
    b.addEventListener(evn,function(){
     if(hold){ clearTimeout(hold); hold=0 }
     ctxLabelHideLater();
     if(a[0]==='del') return;
     if(evn!=='pointerup'||didLong) return;
     ctxAct(a[0]); ctxIdle();
    });
   });
   b.onclick=function(ev){ ev.stopPropagation(); if(a[0]==='del') ev.preventDefault() };
   row.appendChild(b);
  });
  var chip=d.createElement('div'); chip.id='kv-ctxn';
  var cg={'position':'fixed','left':'252px','top':'654px','height':'20px','min-width':'44px','box-sizing':'border-box',
   'align-items':'center','justify-content':'center','padding':'0 8px','border-radius':'10px',
   'background':'rgba(20,22,26,.94)','border':'1px solid #1d2735','color':'#dbe6f2','font':'600 11px/16px '+FONT,
   'direction':'rtl','z-index':'190','font-variant-numeric':'tabular-nums'};
  Object.keys(cg).forEach(function(k){ chip.style.setProperty(k,cg[k],'important') });
  chip.style.setProperty('display','none','important');
  d.body.appendChild(chip);
  CTX.el=el; CTX.chip=chip; CTX.row=row;
  return el;
 }
 /* gen 44: while the strip is up the left column steps back - opacity 0 and no pointer events, 120ms
    each way - so the two rectangles never overlap on screen */
 function ctxColumn(on){
  try{
   /* gen 59: the left column stays visible and touchable in edit mode while the strip is up (the strip sits
      above it: the column ends at H-112, the strip starts at H-104), so it no longer steps back */
   var lc=d.getElementById('kv-lcol'); if(!lc)return;
   lc.style.setProperty('opacity','1','important');
   lc.style.setProperty('pointer-events','auto','important');
  }catch(e){}
 }
 function ctxIdle(){
  clearTimeout(CTX.idle);
  CTX.idle=setTimeout(function(){
   /* four seconds without a touch: the strip goes and stays down until the selection changes or the
      canvas is touched again, so it does not pop straight back on the next tick */
   CTX.mute=true; ctxHide();
  },4000);
 }
 function ctxHide(){
  if(!CTX.el)return;
  CTX.shown=false;
  ctxColumn(false);
  CTX.el.style.setProperty('opacity','0','important');
  CTX.el.style.setProperty('transform','translateY(8px)','important');
  CTX.el.style.setProperty('display','none','important');
  CTX.chip.style.setProperty('display','none','important');
 }
 function ctxShow(){
  if(CTX.shown)return;
  ctxBuild();
  CTX.shown=true;
  CTX.at=performance.now();
  CTX.guard=CTX.at+200;
  CTX.el.style.setProperty('display','flex','important');
  CTX.chip.style.setProperty('display','flex','important');
  ctxColumn(true);
  setTimeout(function(){
   if(!CTX.shown)return;
   CTX.el.style.setProperty('opacity','1','important');
   CTX.el.style.setProperty('transform','translateY(0)','important');
  },20);
  ctxIdle();
 }
 function ctxTick(){
  var st=null; try{ st=window.edApi&&edApi.state?edApi.state():null }catch(e){}
  var f=st?st.f:0, n=st?st.v:0;
  /* a card above the strip hides it (the props card reaches down to 776 and would sit over it) */
  var want=!!(st&&st.on&&(f>0||n>0)&&!WIN_OPEN&&!propsOpen()&&!CTX.mute);
  /* no separator: in RTL the dot after the number dangles off the line. The number sits in a bdi so
     it never flips against the Arabic word. */
  var label=(f>0?'الوش '+f:(n>0?'الرأس '+n:'الوش'));
  if(CTX.chip) CTX.chip.innerHTML=(f>0?'الوش <bdi>'+f+'</bdi>':(n>0?'الرأس <bdi>'+n+'</bdi>':'الوش'));
  /* gen 61 places the counter 26 above the strip (654 on a 784-tall screen). That is a measured value, not a
     constant: on 695 the strip starts at 591 and a fixed 654 would land on the dimension line, so the top is
     re-derived from the strip every tick while it is up. The counter also steps aside while the row-name chip
     is on screen, so the two never stack. */
  if(CTX.shown&&CTX.el){
   try{
    var rt=CTX.el.getBoundingClientRect().top;
    if(rt>0) CTX.chip.style.setProperty('top', Math.round(rt-26)+'px','important');
    var nc=d.getElementById('kv-chip'), ncv=false;
    if(nc){ var ns=getComputedStyle(nc); ncv=ns.display!=='none'&&parseFloat(ns.opacity||'0')>0.02 }
    CTX.chip.style.setProperty('display', ncv?'none':'flex','important');
   }catch(e){}
  }
  /* a change of selection lifts the idle mute */
  if(CTX.lastKey!==label){ CTX.lastKey=label; CTX.mute=false }
  if(want){
   /* one pending timer, not one per tick: the tick runs every 120ms and would keep restarting it */
   if(!CTX.shown && !CTX.pend) CTX.pend=setTimeout(function(){ CTX.pend=0; ctxShow() },120);
  } else {
   clearTimeout(CTX.pend); CTX.pend=0;
   if(CTX.shown) ctxHide();
  }
 }
 setInterval(ctxTick,120);
 ctxBuild(); ctxTick();
 window.kvDialog={toast:dressToast,hide:undressToast};
 var mo=new MutationObserver(function(){
  var t=d.getElementById('kksvtoast'); if(t && t.parentElement!==dlg) dressToast(t);
 });
 try{ mo.observe(d.documentElement,{childList:true,subtree:true}) }catch(e){}

 /* the card's numbers and the dimension line follow the scene while a gizmo drag is running */
 setInterval(function(){ if(propsOpen()) paintProps(); if(SEL) paintDim();
  /* a rail window follows the mode: left 62 beside the edit column, 12 in object mode, width min(240, W-126) */
  try{ if(WIN_OPEN&&WINS[WIN_OPEN]){ var we=WINS[WIN_OPEN].el, wl=(edOn()?62:12)+'px', ww=Math.min(240,(innerWidth||366)-126)+'px';
   if(we.style.left!==wl) we.style.left=wl; if(we.style.width!==ww) we.style.width=ww } }catch(e){}
 }, 150);
 /* ---- generation 21/23: the card opens on a 500ms long press on the selection only ---- */
 (function longPress(){
  var c=d.getElementById('c'); if(!c)return;
  var t=0,x0=0,y0=0;
  function cancel(){ if(t){clearTimeout(t);t=0} }
  /* a long press on a mesh opens the card; on empty canvas nothing happens here, so the app's own selection
     box still runs */
  function hitsObj(o,cx,cy){
   try{
    var rc2=new THREE.Raycaster(); var W=innerWidth||366,H=innerHeight||784;
    rc2.setFromCamera(new THREE.Vector2((cx/W)*2-1,-(cy/H)*2+1), window.__kubeRender.camera);
    return rc2.intersectObject(o,true).length>0;
   }catch(e){ return false }
  }
  function pick(cx,cy){
   try{
    var rc=new THREE.Raycaster();
    var W=innerWidth||366,H=innerHeight||784;
    rc.setFromCamera(new THREE.Vector2((cx/W)*2-1,-(cy/H)*2+1), window.__kubeRender.camera);
    var objs=[]; (function walk(a){ for(var i=0;i<a.length;i++){ var o=a[i];
      if(o&&o.geometry&&o.visible!==false) objs.push(o);
      if(o&&o.children&&o.children.length) walk(o.children) } })(items||[]);
    var hit=rc.intersectObjects(objs,false);
    if(hit&&hit.length){
     /* the app selects the item (a group for a model, the mesh for a cube), and its gizmo moves that item,
        so a pick walks up to the top-level object instead of returning the child mesh that was hit */
     var o=hit[0].object, up=o;
     while(up&&up.parent&&up.parent.type!=='Scene'){ up=up.parent }
     return up||o;
    }
   }catch(e){}
   return null;
  }
  var downAt=0;
  c.addEventListener('pointerdown',function(ev){
   if(ev.isPrimary===false)return; cancel(); x0=ev.clientX; y0=ev.clientY; downAt=performance.now();
   try{ if(INPUT.on) closeKeypad(false) }catch(e){}
   /* generation 25: the long press belongs to the selection box; the card opens from the dimension line */
   /* gen 36: a 500ms press on a mesh selects it and opens the card; a plain tap only selects */
   t=setTimeout(function(){ t=0; var o=pick(x0,y0); if(o){ try{ window.select(o) }catch(e){}; try{ openProps(true) }catch(e){} } },500);
  },{passive:true});
  /* gen 36 (gesture map): a plain tap selects only, a second tap on the same mesh clears the selection,
     and a tap on empty canvas clears it and closes the card. The card itself comes from the 500ms press. */
  c.addEventListener('pointerup',function(ev){
   if(ev.isPrimary===false||!downAt)return;
   var dt=performance.now()-downAt, far=Math.hypot(ev.clientX-x0,ev.clientY-y0)>8;
   downAt=0;
   if(far||dt>450)return;
   if(armed==='transform')return;
   /* the second tap is judged by what is under the finger, not by object identity: the app's own selection
      highlight can be the first thing the ray hits, so the test asks whether the current selection is
      under the tap at all */
   var cur=null; try{ cur=(typeof sel!=='undefined')?sel:null }catch(e){}
   var onSel=false; try{ onSel=!!(cur&&hitsObj(cur,ev.clientX,ev.clientY)) }catch(e){}
   var o=pick(ev.clientX,ev.clientY);
   if(!o||onSel){ try{ window.select(null) }catch(e){}; try{ openProps(false) }catch(e){}; return }
   try{ window.select(o) }catch(e){}
  },{passive:true});
  c.addEventListener('pointermove',function(ev){ if(t&&Math.hypot(ev.clientX-x0,ev.clientY-y0)>8) cancel() },{passive:true});
  ['pointerup','pointercancel','pointerleave'].forEach(function(e){ c.addEventListener(e,cancel,{passive:true}) });
 })();
 window.kvShell={rail:function(){return {armed:armed, rows:Object.keys(rows), w:rail?rail.getBoundingClientRect().width:0}},
   props:function(){return {open:propsOpen(), sel:SEL?(SEL.name||'obj'):null}}, sel:function(){return SEL}};
})();

