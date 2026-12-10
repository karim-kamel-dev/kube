// kube shell v3 — the new approved shell (14 screens). Mounts over ready-room-v2.html
// and replaces kk-shell2. Every control here proxies a real app control; nothing is invented.
(function(){
"use strict";
if(window.__s3)return;window.__s3=1;
if(window.__s2)return; // never run beside shell2

var LU={
 'arrow-right':'<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
 'undo-2':'<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5v0a5.5 5.5 0 0 1-5.5 5.5H11"/>',
 'redo-2':'<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5A5.5 5.5 0 0 0 4 14.5v0A5.5 5.5 0 0 0 9.5 20H13"/>',
 'upload':'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
 'download':'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
 'more-horizontal':'<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
 'sun':'<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
 'grid-3x3':'<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/><path d="M9 3v18"/><path d="M15 3v18"/>',
 'grid-2x2':'<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 12h18"/><path d="M12 3v18"/>',
 'aperture':'<circle cx="12" cy="12" r="10"/><path d="m14.31 8 5.74 9.94"/><path d="M9.69 8h11.48"/><path d="m7.38 12 5.74-9.94"/><path d="M9.69 16 3.95 6.06"/><path d="M14.31 16H2.83"/><path d="m16.62 12-5.74 9.94"/>',
 'palette':'<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
 'square':'<rect width="18" height="18" x="3" y="3" rx="2"/>',
 'circle-dot':'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="1"/>',
 'minus':'<path d="M5 12h14"/>',
 'box':'<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
 'film':'<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 3v18"/><path d="M3 7.5h4"/><path d="M3 12h18"/><path d="M3 16.5h4"/><path d="M17 3v18"/><path d="M17 7.5h4"/><path d="M17 16.5h4"/>',
 'scissors':'<circle cx="6" cy="6" r="3"/><path d="M8.12 8.12 12 12"/><path d="M20 4 8.12 15.88"/><circle cx="6" cy="18" r="3"/><path d="M14.8 14.8 20 20"/>',
 'triangle-circle':'<path d="M13.5 3.5 20 15H7z"/><circle cx="17" cy="18.5" r="2.5"/><circle cx="8" cy="19" r="1.6"/>',
 'search':'<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
 'mouse-pointer-2':'<path d="M4.037 4.688a.495.495 0 0 1 .651-.651l16 6.5a.5.5 0 0 1-.063.947l-6.124 1.58a2 2 0 0 0-1.438 1.435l-1.579 6.126a.5.5 0 0 1-.947.063z"/>',
 'move':'<path d="M12 2v20"/><path d="m15 19-3 3-3-3"/><path d="m19 9 3 3-3 3"/><path d="M2 12h20"/><path d="m5 9-3 3 3 3"/><path d="m9 5 3-3 3 3"/>',
 'rotate-cw':'<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>',
 'scaling':'<path d="M21 3 9 15"/><path d="M12 3H3v18h18v-9"/><path d="M16 3h5v5"/><path d="M14 15H9v-5"/>',
 'maximize':'<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>',
 'octagon':'<path d="M2.586 16.726A2 2 0 0 1 2 15.312V8.688a2 2 0 0 1 .586-1.414l4.688-4.688A2 2 0 0 1 8.688 2h6.624a2 2 0 0 1 1.414.586l4.688 4.688A2 2 0 0 1 22 8.688v6.624a2 2 0 0 1-.586 1.414l-4.688 4.688a2 2 0 0 1-1.414.586H8.688a2 2 0 0 1-1.414-.586z"/>',
 'square-dashed':'<path d="M5 3a2 2 0 0 0-2 2"/><path d="M19 3a2 2 0 0 1 2 2"/><path d="M21 19a2 2 0 0 1-2 2"/><path d="M5 21a2 2 0 0 1-2-2"/><path d="M9 3h1"/><path d="M9 21h1"/><path d="M14 3h1"/><path d="M14 21h1"/><path d="M3 9v1"/><path d="M21 9v1"/><path d="M3 14v1"/><path d="M21 14v1"/>',
 'spline':'<path d="M12 4a2 2 0 0 1 2 2v12a2 2 0 0 0 2 2"/><path d="M4 20a2 2 0 0 0 2-2V6a2 2 0 0 1 2-2"/><circle cx="12" cy="4" r="1"/><circle cx="4" cy="20" r="1"/>',
 'loop':'<path d="M17 2l4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
 'split':'<path d="M16 3h5v5"/><path d="M8 3H3v5"/><path d="M12 22v-8.3a4 4 0 0 0-1.172-2.872L3 3"/><path d="m15 9 6-6"/>',
 'copy':'<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
 'trash':'<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M10 11v6"/><path d="M14 11v6"/>',
 'move-3d':'<path d="M5 3v16h16"/><path d="m5 19 6-6"/><path d="m2 6 3-3 3 3"/><path d="m18 16 3 3-3 3"/>',
 'chevron-left':'<path d="m15 18-6-6 6-6"/>',
 'chevron-right':'<path d="m9 18 6-6-6-6"/>',
 'chevron-down':'<path d="m6 9 6 6 6-6"/>',
 'chevron-up':'<path d="m18 15-6-6-6 6"/>',
 'x':'<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
 'check':'<path d="M20 6 9 17l-5-5"/>',
 'plus':'<path d="M5 12h14"/><path d="M12 5v14"/>',
 'archive':'<rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>',
 'folder-open':'<path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"/>',
 'share-2':'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.59 13.51 6.83 3.98"/><path d="m15.41 6.51-6.82 3.98"/>',
 'sliders':'<path d="M4 21v-7"/><path d="M4 10V3"/><path d="M12 21v-9"/><path d="M12 8V3"/><path d="M20 21v-5"/><path d="M20 12V3"/><path d="M1 14h6"/><path d="M9 8h6"/><path d="M17 16h6"/>',
 'ruler':'<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"/><path d="m14.5 12.5 2-2"/><path d="m11.5 9.5 2-2"/><path d="m8.5 6.5 2-2"/><path d="m17.5 15.5 2-2"/>',
 'globe':'<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
 'rotate-ccw':'<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
 'moon':'<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
 'sunset':'<path d="M12 10V2"/><path d="m4.93 10.93 1.41 1.41"/><path d="M2 18h2"/><path d="M20 18h2"/><path d="m19.07 10.93-1.41 1.41"/><path d="M22 22H2"/><path d="m16 6-4 4-4-4"/><path d="M16 18a4 4 0 0 0-8 0"/>',
 'lamp':'<path d="M8 2h8l4 10H4L8 2Z"/><path d="M12 12v6"/><path d="M8 22v-2c0-1.1.9-2 2-2h4a2 2 0 0 1 2 2v2H8Z"/>',
 'cylinder':'<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/>',
 'cone':'<path d="m20.9 18.55-8-15.98a1 1 0 0 0-1.8 0l-8 15.98"/><ellipse cx="12" cy="19" rx="9" ry="3"/>',
 'circle':'<circle cx="12" cy="12" r="10"/>',
 'plane':'<path d="M3 3h18v18H3z"/>',
 'prism':'<path d="m12 2 9 5v10l-9 5-9-5V7z"/>',
 'sphere':'<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15 15 0 0 1 0 20"/>',
 'flip-horizontal':'<path d="M8 3H5a2 2 0 0 0-2 2v14c0 1.1.9 2 2 2h3"/><path d="M16 3h3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-3"/><path d="M12 20v2"/><path d="M12 14v2"/><path d="M12 8v2"/><path d="M12 2v2"/>',
 'move-up-right':'<path d="M13 5H19V11"/><path d="M19 5 5 19"/>',
 'link':'<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
 'alert':'<path d="M12 9v4"/><path d="M12 17h.01"/><circle cx="12" cy="12" r="10"/>',
 'dots':'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
 'layers':'<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>'
};
function sv(n,size){return '<svg viewBox="0 0 24 24" width="'+(size||20)+'" height="'+(size||20)+'" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(LU[n]||'')+'</svg>'}
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;e.setAttribute('data-s3','1');return e}
function root(){var r=document.getElementById('s3');return r}

// ---- find a real app control by its Arabic label (never one of ours) ----
// The app's controls live in known rows, and most of them carry their name in
// title= rather than in text. Look in the row that owns each kind of control
// first, so a label like «إضاءة» reaches the display chip and not some button in
// an unrelated panel; only then fall back to a whole-page search.
var ROWS=['#rs-modes','#kk-modes','#kk-tools','#kk-strip','#rs-grid','#rs-top','#rs-pop-more','#rs-pop-ex','#kk-selrow1','#kk-selrow2','#kk-selrow3','#kk-selbar'];
var SKIP_TAGS={'OPTION':1,'SELECT':1,'SCRIPT':1,'STYLE':1,'HTML':1,'BODY':1};
function hit(n,label){
  var t=(n.textContent||'').trim().replace(/\s+/g,' ');
  var a=(n.getAttribute&&(n.getAttribute('aria-label')||n.title))||'';
  return t===label||a===label;
}
function deepest(root,label){
  if(!root)return null;
  var all=root.querySelectorAll('*'),best=null;
  for(var i=0;i<all.length;i++){
    var n=all[i];
    if(SKIP_TAGS[n.tagName]||n.closest('#s3'))continue;
    if(hit(n,label)){if(!best||best.contains(n))best=n}
  }
  return best;
}
function by(label){
  for(var r=0;r<ROWS.length;r++){
    var row=document.querySelector(ROWS[r]);
    if(!row)continue;
    var m=deepest(row,label);
    if(m)return m;
  }
  // last resort: a button anywhere, but never a link or anything inside one —
  // a stray <a> with the same word would navigate the page away.
  var all=document.querySelectorAll('button,[role=button],.kk-t,.kk-m,.kk-sh');
  var best=null;
  for(var i=0;i<all.length;i++){
    var n=all[i];
    if(n.closest('#s3')||n.closest('a'))continue;
    if(hit(n,label)){if(!best||best.contains(n))best=n}
  }
  return best;
}
function click(label){var b=by(label);if(b){try{b.click();return true}catch(e){}}return false}
// the label often sits on a span inside the button that carries the on state,
// so walk up a few levels before deciding
function isOn(label){
  var n=by(label);
  for(var i=0;i<5&&n;i++){
    if(n.classList&&(n.classList.contains('on')||n.getAttribute('aria-pressed')==='true'))return true;
    if(n.closest&&n.closest('#s3'))break;
    n=n.parentElement;
  }
  return false;
}

var CSS=[
'#s3{position:fixed;inset:0;z-index:80;pointer-events:none;direction:rtl;font-family:"IBM Plex Sans Arabic",system-ui,sans-serif;',
'  --bg:#111318;--bg2:#161a21;--bg3:#1b1f27;--ln:rgba(255,255,255,.10);--tx:#EDEFF3;--tx2:#C3C9D2;--tx3:#7E8794;',
'  --pink:#F08CA4;--pinkbg:rgba(240,140,164,.16);--pinkln:rgba(240,140,164,.55);--red:#D6413A;--r12:12px;--r14:14px;--r20:20px;--safe:env(safe-area-inset-bottom,0px)}',
'#s3 *{box-sizing:border-box}',
'#s3 .hit{pointer-events:auto}',
'#s3 .dead{opacity:.34;pointer-events:none}',
'#s3 button{font-family:inherit;padding:0;margin:0;background:none;border:0;color:inherit;-webkit-tap-highlight-color:transparent;cursor:pointer}',
/* top bar */
'#s3-top{position:fixed;top:4px;left:0;right:0;height:48px;display:flex;align-items:center;gap:5px;padding:0 8px;z-index:84}',
'#s3-top .tb{height:44px;min-width:44px;display:flex;align-items:center;justify-content:center;gap:6px;background:var(--bg2);',
'  border:1px solid var(--ln);border-radius:var(--r14);color:var(--tx2)}',
'#s3-top .tb svg{display:block}',
'#s3-top .tb.wide{padding:0 10px}',
'#s3-top .tb b{font-family:inherit;font-weight:700;font-size:15px;line-height:1;color:var(--tx)!important}',
'#s3-top .tb small{font-family:inherit;font-weight:600;font-size:11px;line-height:1;color:var(--tx3)!important}',
'#s3-top .tb:active{transform:scale(.96)}',
'#s3-top .tb.dim{opacity:.55}',
/* display row */
'#s3-disp{position:fixed;top:56px;left:8px;display:flex;align-items:stretch;gap:2px;padding:2px;z-index:84;',
'  background:var(--bg2);border:1px solid var(--ln);border-radius:var(--r14)}',
'#s3-disp .dc{width:52px;height:46px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;',
'  border-radius:11px;color:var(--tx3)}',
'#s3-disp .dc span{font-family:inherit;font-weight:600;font-size:10px;line-height:1.3;color:var(--tx2)!important;white-space:nowrap}',
'#s3-disp .dc.on{background:var(--pinkbg)!important;color:var(--pink)!important}',
'#s3-disp .dc.on span{color:var(--tx)!important}',
'#s3-disp .sep{width:1px;margin:8px 2px;background:var(--ln)}',
/* mode rail */
'#s3-rail{position:fixed;right:6px;bottom:calc(126px + var(--safe));display:flex;flex-direction:column;gap:2px;padding:3px;z-index:83;',
'  background:var(--bg3);border:1px solid var(--ln);border-radius:var(--r20);box-shadow:0 10px 28px rgba(0,0,0,.5)}',
'#s3.sel #s3-rail,#s3.hint #s3-rail{bottom:calc(186px + var(--safe))}',
'#s3-rail .rm{width:50px;height:52px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border-radius:var(--r14);color:var(--tx3)}',
'#s3-rail .rm span{font-family:inherit;font-weight:600;font-size:10px;line-height:1.3;color:var(--tx2)!important}',
'#s3-rail .rm.on{background:var(--pinkbg)!important;color:var(--pink)!important}',
'#s3-rail .rm.on span{color:var(--tx)!important}',
/* tabs */
'#s3-tabs{position:fixed;left:0;right:0;bottom:calc(66px + var(--safe));height:52px;display:flex;align-items:center;gap:2px;padding:0 4px;z-index:83;background:var(--bg)}',
'#s3-tabs .tab{flex:1 1 0;height:48px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border-radius:var(--r12);color:var(--tx3)}',
'#s3-tabs .tab span{font-family:inherit;font-weight:600;font-size:10px;line-height:1.35;color:var(--tx2)!important}',
'#s3-tabs .tab.on{background:#1f2127!important}',
'#s3-tabs .tab.on svg{color:var(--pink)}',
'#s3-tabs .tab.on span{color:var(--tx)!important}',
/* tool strip */
'#s3-strip{position:fixed;left:0;right:0;bottom:0;height:calc(66px + var(--safe));padding-bottom:var(--safe);display:flex;align-items:center;gap:2px;padding:0 4px;z-index:84;background:var(--bg)}',
'#s3-strip .wrap{position:absolute;inset:0 0 0 0;display:flex;align-items:center;gap:0;padding:0 2px 0 45px;overflow-x:auto;overflow-y:hidden;',
'  scrollbar-width:none;-webkit-overflow-scrolling:touch}',
'#s3-strip .wrap::-webkit-scrollbar{height:0}',
'#s3-strip .tl{flex:0 0 auto;min-width:44px;height:58px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;padding:2px 9px 4px;',
'  border-radius:var(--r14);color:var(--tx3)}',
'#s3-strip .tl span{font-family:inherit;font-weight:600;font-size:10px;line-height:1.35;color:var(--tx2)!important;white-space:nowrap}',
'#s3-strip .gname{flex:0 0 auto;align-self:center;font-family:inherit;font-weight:700;font-size:10px;line-height:1;color:var(--tx3);',
'  padding:4px 8px;margin:0 2px;border-radius:9px;background:rgba(255,255,255,.05);white-space:nowrap;pointer-events:none}',
'#s3-strip .tl.on{background:var(--pinkbg)!important;color:var(--pink)!important}',
'#s3-strip .tl.on span{color:var(--tx)!important}',
'#s3-strip .hintbar{position:fixed;left:8px;right:8px;bottom:calc(126px + var(--safe));min-height:52px;display:none;align-items:center;justify-content:center;gap:8px;background:#15181f;border:1px solid var(--ln);border-radius:var(--r16);color:var(--tx);font-family:inherit;font-weight:600;font-size:13px;line-height:1.4;text-align:center;padding:8px 14px;z-index:82}',
'#s3-strip .hintbar.show{display:flex}',
'#s3-strip .pin{position:absolute;left:0;top:4px;width:45px;height:58px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;padding:2px 0 4px;border-radius:var(--r14);color:var(--tx3);background:var(--bg)}',
'#s3-strip .pin span{font-family:inherit;font-weight:600;font-size:10px;line-height:1.35;color:var(--tx2)!important}',
'#s3-strip .fade{position:absolute;left:45px;top:0;bottom:0;width:18px;pointer-events:none;',
'  background:linear-gradient(to left,var(--bg) 20%,rgba(17,19,24,0))}',
'#s3-strip .arrow{position:absolute;left:46px;top:12px;width:18px;height:18px;border-radius:50%;',
'  display:none;align-items:center;justify-content:center;background:rgba(255,255,255,.10);color:var(--tx2);pointer-events:none}',
'#s3-strip .arrow.show{display:flex}',
/* context bar (object) */
'#s3-ctx{position:fixed;left:8px;right:8px;bottom:calc(122px + var(--safe));height:56px;display:none;align-items:center;gap:6px;padding:0 8px;z-index:83;',
'  background:var(--bg3);border:1px solid var(--ln);border-radius:var(--r16);box-shadow:0 10px 26px rgba(0,0,0,.5)}',
'#s3-ctx.show{display:flex}',
'#s3-ctx .ci{width:52px;height:48px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border-radius:var(--r12);color:var(--tx3)}',
'#s3-ctx .ci span{font-family:inherit;font-weight:600;font-size:10px;line-height:1;color:var(--tx2)}',
'#s3-ctx .ci.del{color:var(--red)}',
'#s3-ctx .ci.del span{color:var(--red)}',
'#s3-ctx .nm{flex:1 1 auto;min-width:0;text-align:right;padding:0 4px}',
'#s3-ctx .nm b{display:block;font-family:inherit;font-weight:700;font-size:13px;line-height:1.2;color:var(--tx);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'#s3-ctx .nm small{display:block;font-family:inherit;font-weight:600;font-size:11px;line-height:1.3;color:var(--tx3);direction:ltr;text-align:right;margin-top:2px}',
'#s3-ctx .dv{width:1px;height:32px;background:var(--ln)}',
/* sheet */
'#s3-sheet{position:fixed;inset:0;display:none;z-index:95;background:rgba(0,0,0,.55)}',
'#s3-sheet.show{display:block}',
'#s3-sheet .card{position:absolute;left:10px;right:10px;bottom:10px;background:var(--bg3);border:1px solid var(--ln);border-radius:22px;',
'  padding:14px;box-shadow:0 -8px 40px rgba(0,0,0,.6)}',
'#s3-sheet .hd{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-bottom:6px}',
'#s3-sheet .hd b{font-family:inherit;font-weight:700;font-size:19px;line-height:1.2;color:var(--tx)}',
'#s3-sheet .hd p{font-family:inherit;font-weight:600;font-size:12px;line-height:1.5;color:var(--tx3);margin:4px 0 0}',
'#s3-sheet .row{display:flex;align-items:center;gap:10px;min-height:58px;padding:0 12px;margin-top:8px;border-radius:var(--r14);',
'  background:rgba(255,255,255,.05);border:1px solid var(--ln)}',
'#s3-sheet .row .lbl{flex:1 1 auto;font-family:inherit;font-weight:600;font-size:14px;line-height:1.2;color:var(--tx)}',
'#s3-sheet .row .sub{font-family:inherit;font-weight:600;font-size:11px;line-height:1.2;color:var(--tx3)}',
'#s3-sheet .row svg{color:var(--tx2)}',
'#s3-sheet .cancel{width:100%;height:52px;margin-top:10px;border-radius:var(--r14);background:rgba(255,255,255,.05);',
'  border:1px solid var(--ln);color:var(--tx);font-family:inherit;font-weight:600;font-size:15px;line-height:1}',
'#s3-sheet .grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px;direction:ltr}',
'#s3-sheet .grid3 button{height:56px;border-radius:var(--r14);background:rgba(255,255,255,.05);border:1px solid var(--ln);',
'  color:var(--tx);font-family:inherit;font-weight:600;font-size:14px;line-height:1;direction:ltr}',
'#s3-sheet .grid3 button.on{background:var(--pinkbg)!important;border-color:var(--pinkln)!important;color:var(--tx)!important}',
'#s3-sheet .go{width:100%;height:56px;margin-top:12px;border-radius:var(--r14);background:var(--pink);color:#241016;',
'  font-family:inherit;font-weight:700;font-size:16px;line-height:1;display:flex;align-items:center;justify-content:center;gap:8px}',
'#s3-sheet .go svg{color:#241016}',
'#s3-sheet .seg{display:flex;gap:6px;margin-top:6px}',
'#s3-sheet .seg button{flex:1 1 0;height:56px;border-radius:var(--r14);background:rgba(255,255,255,.05);border:1px solid var(--ln);',
'  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;color:var(--tx3);font-family:inherit;font-weight:600;font-size:12px;line-height:1}',
'#s3-sheet .seg button span{color:var(--tx2)}',
'#s3-sheet .seg button.on{background:var(--pinkbg)!important;border-color:var(--pinkln)!important;color:var(--pink)!important}',
'#s3-sheet .seg button.on span{color:var(--tx)}',
'#s3-sheet .sw{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:56px;padding:0 4px}',
'#s3-sheet .sw .lbl{font-family:inherit;font-weight:600;font-size:15px;line-height:1.2;color:var(--tx);display:flex;align-items:center;gap:8px}',
'#s3-sheet .tog{width:56px;height:32px;border-radius:20px;background:rgba(255,255,255,.14);position:relative;flex:0 0 auto}',
'#s3-sheet .tog i{position:absolute;top:3px;left:3px;width:26px;height:26px;border-radius:50%;background:#fff;transition:left .15s}',
'#s3-sheet .tog.on{background:#b56b80}',
'#s3-sheet .tog.on i{left:27px}',
'#s3-sheet .hint{font-family:inherit;font-weight:600;font-size:12px;line-height:1.6;color:var(--tx3);text-align:right;margin-top:8px}',
'#s3-panel .pn{display:flex;align-items:center;gap:4px;direction:ltr}',
'#s3-panel .sw{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:48px;padding:0 4px}',
'#s3-panel .sw .lbl{font-family:inherit;font-weight:600;font-size:13px;line-height:1.2;color:var(--tx)}',
'#s3-panel .tog{width:52px;height:30px;border-radius:18px;background:rgba(255,255,255,.16);position:relative;flex:0 0 auto}',
'#s3-panel .tog i{position:absolute;top:3px;left:3px;width:24px;height:24px;border-radius:50%;background:#fff;transition:left .15s}',
'#s3-panel .tog.on{background:#b56b80}',
'#s3-panel .tog.on i{left:25px}',
'#s3-panel .seg{display:flex;gap:4px;margin-top:4px}',
'#s3-panel .seg button{flex:1 1 0;height:56px;border-radius:var(--r12);background:rgba(255,255,255,.06);border:1px solid var(--ln);',
'  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;color:var(--tx3);font-family:inherit;font-weight:600;font-size:11px;line-height:1}',
'#s3-panel .seg button span{color:var(--tx2)}',
'#s3-panel .seg button.on{background:var(--pinkbg)!important;border-color:var(--pinkln)!important;color:var(--pink)!important}',
'#s3-panel .seg button.on span{color:var(--tx)}',
'#s3-panel .lnk{width:100%;min-height:48px;display:flex;align-items:center;justify-content:flex-start;gap:8px;',
'  color:var(--tx);font-family:inherit;font-weight:600;font-size:14px;line-height:1;padding:0 4px}',
'#s3-sheet .field{display:flex;align-items:center;gap:8px;height:56px;margin-top:10px;padding:0 12px;border-radius:var(--r14);',
'  background:rgba(255,255,255,.05);border:1px solid var(--ln);color:var(--tx3)}',
'#s3-sheet .field input{flex:1 1 auto;min-width:0;background:none;border:0;outline:0;color:var(--tx);font-family:inherit;font-weight:600;font-size:14px;line-height:1;text-align:right}',
'#s3-sheet .field input::placeholder{color:var(--tx3)}',
'#s3-sheet .grp{font-family:inherit;font-weight:600;font-size:11px;line-height:1;color:var(--tx3);margin:12px 4px 2px;text-align:right}',
'#s3-sheet .scaleRow{display:flex;align-items:center;gap:10px;margin-top:10px}',
'#s3-sheet .scaleRow .def{width:74px;height:56px;border-radius:var(--r14);background:rgba(255,255,255,.05);border:1px solid var(--ln);',
'  color:var(--tx2);font-family:inherit;font-weight:600;font-size:13px;line-height:1;display:flex;align-items:center;justify-content:center;gap:6px}',
'#s3-sheet .scaleRow .sl{flex:1 1 auto;min-width:0}',
'#s3-sheet input[type=range]{-webkit-appearance:none;width:100%;height:6px;border-radius:6px;background:rgba(255,255,255,.14);outline:0}',
'#s3-sheet input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:26px;height:26px;border-radius:50%;background:#fff;border:0}',
'#s3-sheet .ticks{display:flex;justify-content:space-between;margin-top:6px;font-family:inherit;font-weight:600;font-size:11px;line-height:1;color:var(--tx3);direction:rtl}',
'#s3-sheet .val{font-family:inherit;font-weight:700;font-size:15px;line-height:1;color:var(--pink)}',
/* tool panel */
'#s3-panel{position:fixed;left:8px;top:110px;width:172px;display:none;flex-direction:column;z-index:86;background:#1b1f27;max-height:calc(100vh - 250px);overflow-y:auto;overflow-x:hidden;',
'  border:1px solid var(--ln);border-radius:var(--r20);padding:8px;box-shadow:0 12px 34px rgba(0,0,0,.6)}',
'#s3-panel.show{display:flex}'
,'#s3-panel::-webkit-scrollbar{width:0}'
,'#s3-panel.expanded{top:56px;max-height:calc(100vh - 196px)}',
'#s3-panel .ph{display:flex;align-items:center;justify-content:space-between;min-height:40px;padding:0 4px}',
'#s3-panel .ph b{font-family:inherit;font-weight:700;font-size:17px;line-height:1.2;color:var(--tx)}',
'#s3-panel .p3x{width:40px;height:40px;display:flex;align-items:center;justify-content:center;border-radius:var(--r12);color:var(--tx3)}',
'#s3-panel .pr{margin-top:6px}',
'#s3-panel .pl{font-family:inherit;font-weight:600;font-size:12px;line-height:1;color:var(--tx2);padding:0 4px 5px;text-align:right}',
'#s3-panel .pn{display:flex;align-items:center;gap:4px;direction:ltr}',
'#s3-panel .pn button{width:44px;height:44px;flex:0 0 auto;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.06);',
'  border:1px solid var(--ln);border-radius:var(--r12);color:var(--tx2);font-family:inherit;font-weight:600;font-size:17px;line-height:1}',
'#s3-panel .pn .pi{flex:1 1 auto;min-width:0;height:44px;border-radius:var(--r12);background:rgba(255,255,255,.06);',
'  border:1px solid var(--pinkln);color:var(--tx);font-family:inherit;font-weight:600;font-size:13px;line-height:1;text-align:center;direction:ltr;padding:0 4px}',
'#s3-panel .more{width:100%;min-height:44px;display:flex;align-items:center;justify-content:space-between;margin-top:6px;',
'  border-top:1px solid var(--ln);color:var(--tx2);font-family:inherit;font-weight:600;font-size:13px;line-height:1;padding:0 4px}',
'#s3-panel .more svg{transition:transform .15s}',
'#s3-panel .more.open svg{transform:rotate(180deg)}',
'#s3-panel .extra{display:none}',
'#s3-panel .extra.show{display:block}',
'#s3-panel .hint{font-family:inherit;font-weight:600;font-size:11px;line-height:1.6;color:var(--tx3);text-align:center;padding:6px 2px 0}',
'#s3-panel .addp{width:100%;height:52px;margin-top:8px;border-radius:var(--r14);background:var(--pink);color:#241016;',
'  font-family:inherit;font-weight:700;font-size:15px;line-height:1;display:flex;align-items:center;justify-content:center;gap:8px}',
'#s3-panel .addp svg{color:#241016}',
/* confirm */
'#s3-confirm{position:fixed;inset:0;display:none;z-index:96;background:rgba(0,0,0,.6)}',
'#s3-confirm.show{display:block}',
'#s3-confirm .card{position:absolute;left:10px;right:10px;bottom:10px;background:#1b1f27;border:1px solid var(--ln);border-radius:22px;padding:16px}',
'#s3-confirm h3{font-family:inherit;font-weight:700;font-size:19px;line-height:1.3;color:var(--tx);margin:0;text-align:right}',
'#s3-confirm p{font-family:inherit;font-weight:600;font-size:13px;line-height:1.6;color:var(--tx3);margin:8px 0 0;text-align:right}',
'#s3-confirm .row{display:flex;gap:10px;margin-top:14px}',
'#s3-confirm .row button{flex:1 1 0;height:56px;border-radius:var(--r14);font-family:inherit;font-weight:700;font-size:15px;line-height:1;display:flex;align-items:center;justify-content:center;gap:8px}',
'#s3-confirm .del{background:var(--red);color:#fff}',
'#s3-confirm .no{background:rgba(255,255,255,.06);border:1px solid var(--ln);color:var(--tx)}'
].join('\n');

// ---- hide the app's own chrome so the new shell is the only one ----
var HIDE=['#rs-fps','#kk-dg-btn','#kk-dg','#rs-top','#rs-modes','#rs-vm','#vwbar','#s2-bar','#s2-rail','#s2-undo','#s2-disp','#s2-tf','#s2-left','#s2-panel','#kk-strip','#kk-selbar','#ks-bar','#ks-step','#ku','#rs-sheet','#rs-nav','#rs-pie','#kk-box','#kk-modes','#kk-tools','#kk-selrow1','#kk-selrow2','#kk-selrow3','#rs-fps','#top'];
function hideOld(){
  HIDE.forEach(function(sel){try{document.querySelectorAll(sel).forEach(function(n){n.style.setProperty('display','none','important')})}catch(e){}});
}

// ---- build ----
var R=document.getElementById('s3');
function mount(){
  if(root())return;
  R=el('div');R.id='s3';
  var st=document.createElement('style');st.textContent=CSS;R.appendChild(st);

  // top bar: DOM order = visual right→left
  var top=el('div');top.id='s3-top';
  function tb(icon,label,onClick,wide,small){
    var b=el('button','tb hit'+(wide?' wide':''));b.innerHTML=sv(icon,20)+(label?'<b>'+label+'</b>':'')+(small?'<small>'+small+'</small>':'');
    if(label||small)b.setAttribute('aria-label',label||small);
    b.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();onClick(e)});
    top.appendChild(b);return b;
  }
  function topIdx(i){
    var r=document.getElementById('rs-top');if(!r)return false;
    var b=r.querySelectorAll('button')[i];
    if(b){try{b.click();return true}catch(e){}}
    return false;
  }
  tb('arrow-right','',function(){topIdx(0)});
  tb('undo-2','',function(){topIdx(1)});
  tb('redo-2','',function(){topIdx(2)});
  var frameBtn=tb('','',function(){},true,'إطار');
  frameBtn.innerHTML='<small>إطار</small><b>60</b>';
  setInterval(function(){
    var f=document.getElementById('rs-fps');
    var n=f?(f.textContent||'').replace(/[^0-9]/g,''):'';
    var b2=frameBtn.querySelector('b');
    if(b2&&n)b2.textContent=n;
  },1000);
  tb('upload','',function(){openSheet('export')});
  tb('more-horizontal','',function(){openSheet('more')});
  R.appendChild(top);

  // display row
  var disp=el('div');disp.id='s3-disp';
  function dc(icon,label,onClick,proxied){var b=el('button','dc hit');if(proxied)b.setAttribute('data-l',label);b.innerHTML=sv(icon,18)+'<span>'+label+'</span>';b.title=label;
    b.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();onClick()});disp.appendChild(b);return b}
  var bGrey=dc('square','رمادي',function(){click('رمادي');paintDisp()},1);
  var bMat=dc('palette','ملوّن',function(){click('ملوّن');paintDisp()},1);
  var bRend=dc('aperture','رندر',function(){click('رندر');paintDisp()},1);
  var bWire=dc('grid-3x3','واير',function(){var vw=window.vwApi;if(vw)vw.apply(vw.mode==='wire'?'solid':'wire');paintDisp()});
  disp.appendChild(el('div','sep'));
  var bLight=dc('sun','إضاءة',function(){openPanel('light')});
  R.appendChild(disp);
  function paintDisp(){
    var vw=window.vwApi,wire=!!(vw&&vw.mode==='wire');
    bWire.classList.toggle('on',wire);
    bGrey.classList.toggle('on',!wire&&isOn('رمادي'));
    bMat.classList.toggle('on',!wire&&isOn('ملوّن'));
    bRend.classList.toggle('on',!wire&&isOn('رندر'));
  }

  // mode rail
  var rail=el('div');rail.id='s3-rail';
  [['نقطة','circle-dot'],['ضلع','minus'],['وش','square'],['مجسم','box']].forEach(function(p){
    var b=el('button','rm hit');b.innerHTML=sv(p[1],20)+'<span>'+p[0]+'</span>';b.title=p[0];b.setAttribute('data-l',p[0]);
    b.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();click(p[0]);paintRail()});
    rail.appendChild(b);
  });
  R.appendChild(rail);
  function paintRail(){
    [].forEach.call(rail.children,function(c,i){c.classList.toggle('on',isOn(['نقطة','ضلع','وش','مجسم'][i]))});
  }

  // tabs
  var tabs=el('div');tabs.id='s3-tabs';
  [['إنشاء','triangle-circle'],['نمذجة','scissors'],['خامات','palette'],['أنيميشن','film'],['كل الأدوات','grid-2x2']].forEach(function(t){
    var b=el('button','tab hit');b.innerHTML=sv(t[1],20)+'<span>'+t[0]+'</span>';b.title=t[0];if(t[0]!=='كل الأدوات')b.setAttribute('data-l',t[0]);
    b.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();
      if(t[0]==='كل الأدوات'){openSheet('alltools');return}
      click(t[0]);paintTabs();paintStrip()});
    tabs.appendChild(b);
  });
  R.appendChild(tabs);
  function paintTabs(){
    [].forEach.call(tabs.children,function(c,i){c.classList.toggle('on',isOn(['إنشاء','نمذجة','خامات','أنيميشن','كل الأدوات'][i]))});
  }

  // tool strip
  var strip=el('div');strip.id='s3-strip';
  var armedTool='تحديد';
  var wrap=el('div','wrap');strip.appendChild(wrap);
  strip.appendChild(el('div','fade'));
  var arrow=el('div','arrow');arrow.innerHTML=sv('chevron-left',12);strip.appendChild(arrow);
  var hint=el('div','hintbar');strip.appendChild(hint);
  var hintArmed=false;
  var ctx=el('div');ctx.id='s3-ctx';R.appendChild(ctx);
  var pin=el('button','pin hit');pin.innerHTML=sv('search',20)+'<span>بحث</span>';pin.title='بحث';
  pin.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();click('بحث')});
  strip.appendChild(pin);
  R.appendChild(strip);
  function worldSize(o){
    var mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9],any=false;
    try{o.updateWorldMatrix(true,true)}catch(e){}
    o.traverse(function(n){
      if(!n.isMesh||!n.geometry)return;
      if(n.userData&&(n.userData.s||n.userData.shadow))return;
      var g=n.geometry;
      if(!g.boundingBox&&g.computeBoundingBox)try{g.computeBoundingBox()}catch(e){}
      var bb=g.boundingBox;if(!bb)return;
      var e=n.matrixWorld.elements;
      for(var i=0;i<8;i++){
        var x=(i&1)?bb.max.x:bb.min.x,y=(i&2)?bb.max.y:bb.min.y,z=(i&4)?bb.max.z:bb.min.z;
        var wx=e[0]*x+e[4]*y+e[8]*z+e[12],wy=e[1]*x+e[5]*y+e[9]*z+e[13],wz=e[2]*x+e[6]*y+e[10]*z+e[14];
        if(wx<mn[0])mn[0]=wx;if(wy<mn[1])mn[1]=wy;if(wz<mn[2])mn[2]=wz;
        if(wx>mx[0])mx[0]=wx;if(wy>mx[1])mx[1]=wy;if(wz>mx[2])mx[2]=wz;any=true;
      }
    });
    return any?[mx[0]-mn[0],mx[1]-mn[1],mx[2]-mn[2]]:null;
  }
  function selBox(){
    try{
      var o=window.__kkSelObj;
      if(o&&o.isObject3D&&o.parent){
        var sz=null,nm=null;
        try{sz=worldSize(o)}catch(e){}
        if(o.userData&&typeof o.userData.name==='string'&&o.userData.name)nm=o.userData.name;
        else if(typeof o.name==='string'&&o.name)nm=o.name;
        return {raw:o,size:sz,name:nm,obj:true};
      }
    }catch(e){}
    return null;
  }
  function selMode(){return !!selBox()}
  function rowItems(sel){
    var row=document.querySelector(sel);if(!row)return [];
    var out=[];
    [].forEach.call(row.querySelectorAll('button,[role=button]'),function(b){
      var l=(b.title||'').trim()||(b.textContent||'').trim().replace(/\s+/g,' ');
      if(!l)return;
      if(out.some(function(x){return x[0]===l}))return;
      out.push([l,iconFor(l)]);
    });
    return out;
  }
  var ICONS={'سحب':'move','إنسِت':'square-dashed','شطف':'octagon','حلقة':'loop','تقسيم':'split','دوبان':'rotate-cw','حذف وش':'trash','دمج':'merge','طيّة':'fold','حر':'move-3d',
    'نقطة':'circle-dot','ضلع':'minus','وش':'square','مجسم':'box','مستطيل':'square','دائرة':'circle','متصل':'link','اعكس':'flip-horizontal','الاتجاهات':'move-3d','اقلب':'move-up-right',
    'حاد':'triangle','خياط':'scissors','شبكة':'grid-3x3','طرح':'minus-circle','ضم':'plus-circle','مكعب':'box','كرة':'sphere','أسطوانة':'cylinder','مخروط':'cone','منشور':'prism','مستوي':'plane','دايرة':'circle'};
  function iconFor(l){return ICONS[l]||'circle'}
  // the shape chips are the .kk-sh elements themselves; take their own label and
  // leave out anything that is not a shape name (the row also holds file chips)
  function chipItems(){
    var out=[];
    [].forEach.call(document.querySelectorAll('.kk-sh'),function(n){
      var l=(n.title||'').trim()||(n.textContent||'').trim().replace(/\s+/g,' ');
      if(!l||l.length>12||l.indexOf('/')>=0)return;
      if(out.some(function(x){return x[0]===l}))return;
      out.push([l,iconFor(l)]);
    });
    return out;
  }
  function stripFor(){
    if(selMode())return {name:'عمليات التحديد',items:rowItems('#kk-selbar')};
    if(isOn('إنشاء'))return {name:'أشكال',items:chipItems()};
    if(isOn('نمذجة'))return {name:'أدوات الميش',items:rowItems('#kk-tools')};
    if(isOn('خامات'))return {name:'الخامات',items:rowItems('#rs-grid')};
    if(isOn('أنيميشن'))return {name:'أنيميشن',items:[]};
    return {name:'عمليات التحديد',items:rowItems('#kk-selbar')};
  }
  function paintStrip(){
    wrap.innerHTML='';
    var sel=selBox();
    var showHint=!sel&&hintArmed&&!ctx.classList.contains('show');
    hint.classList.toggle('show',showHint);
    R.classList.toggle('hint',showHint);
    if(showHint)hint.innerHTML=sv('mouse-pointer-2',16)+'<span>اسحب على المشهد، أو دوس على وش</span>';
    paintCtx(sel);
    var group=stripFor();
    var want=group.items;
    window.s3missing=want.filter(function(t){return !by(t[0])}).map(function(t){return t[0]});
    wrap.appendChild(el('div','gname',group.name));
    want.filter(function(t){return !!by(t[0])}).forEach(function(t){
      var b=el('button','tl hit');b.innerHTML=sv(t[1],20)+'<span>'+t[0]+'</span>';b.title=t[0];b.setAttribute('data-l',t[0]);
      if(t[0]===armedTool)b.classList.add('on');
      b.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();armedTool=t[0];hintArmed=(t[0]==='تحديد');click(t[0]);paintStrip()});
      wrap.appendChild(b);
    });
    updateArrow();
  }
  window.s3paint={tabs:paintTabs,strip:paintStrip,disp:paintDisp,rail:paintRail};
  window.s3arm=function(t){armedTool=t;hintArmed=(t==='تحديد');paintStrip()};
  function modeLabel(){
    var m=['نقطة','ضلع','وش','مجسم'];
    for(var i=0;i<m.length;i++)if(isOn(m[i]))return m[i];
    return 'مجسم';
  }
  function paintCtx(sel){
    if(!ctx)return;
    if(!sel){ctx.classList.remove('show');R.classList.remove('sel');return}
    var type=modeLabel();
    var label=sel.name||(sel.obj?'مجسم':type);
    var dims=sel.size?sel.size.map(function(x){return (Math.round(x*100)/100).toFixed(2)}).join(' × '):'';
    ctx.innerHTML='';
    var del=el('button','ci del hit');del.innerHTML=sv('trash',18)+'<span>حذف</span>';
    del.addEventListener('click',function(){openConfirm(type,function(){click('حذف')||click('حذف وش')})});
    var mv=el('button','ci hit');mv.innerHTML=sv('move-3d',18)+'<span>حركة</span>';
    mv.addEventListener('click',function(){click('نقل')});
    var cl=el('button','ci hit');cl.innerHTML=sv('palette',18)+'<span>لون</span>';
    cl.addEventListener('click',function(){click('لون')});
    var dv=el('div','dv');
    var nm=el('div','nm');
    nm.innerHTML='<b>'+label+'</b>'+(dims?'<small>'+dims+'</small>':'');
    ctx.appendChild(del);ctx.appendChild(mv);ctx.appendChild(cl);ctx.appendChild(dv);ctx.appendChild(nm);
    ctx.classList.add('show');R.classList.add('sel');
    hint.classList.remove('show');R.classList.remove('hint');
  }
  setInterval(function(){try{paintCtx(selBox());paintStrip()}catch(e){}},900);
  document.addEventListener('pointerup',function(){setTimeout(function(){try{paintCtx(selBox());paintStrip()}catch(e){}},150)},true);
  document.addEventListener('touchend',function(){setTimeout(function(){try{paintCtx(selBox());paintStrip()}catch(e){}},150)},true);
  window.s3dbg={box:selBox,paint:function(){paintCtx(selBox());paintStrip()}};
  window.s3dead=[];
  function markDead(){
    var dead=[];
    [].forEach.call(R.querySelectorAll('[data-l]'),function(b){
      var l=b.getAttribute('data-l');
      if(!l)return;
      var ok=!!by(l);
      b.classList.toggle('dead',!ok);
      if(!ok){b.setAttribute('aria-disabled','true');b.title=l+' — مش متاح في البرنامج';dead.push(l)}
    });
    window.s3dead=dead.filter(function(v,i,a){return a.indexOf(v)===i});
  }
  setInterval(function(){try{markDead()}catch(e){}},1200);
  function updateArrow(){var can=wrap.scrollWidth-wrap.clientWidth>4;arrow.classList.toggle('show',can&&wrap.scrollLeft<wrap.scrollWidth-wrap.clientWidth-4)}
  wrap.addEventListener('scroll',updateArrow);

  document.body.appendChild(R);
  hideOld();
  paintDisp();paintRail();paintTabs();paintStrip();applyScale();
  setTimeout(function(){try{if(!isOn('نمذجة'))click('نمذجة')}catch(e){}paintTabs();paintStrip()},1500);
  setInterval(function(){paintDisp();paintRail();paintTabs()},800);
  setInterval(hideOld,1500);
}


// ---- state ----
var SCALE_KEY='kk_s3_scale', scale=100;
try{var sv0=parseInt(localStorage.getItem(SCALE_KEY)||'100',10);if(sv0>=80&&sv0<=120)scale=sv0}catch(e){}
function applyScale(){
  var r=root();if(!r)return;
  var k=scale/100;
  // zoom each bar, never the root: a fixed element keeps filling the viewport under zoom,
  // so the bars stay pinned to the edges while their contents scale.
  ['s3-top','s3-disp','s3-rail','s3-tabs','s3-strip','s3-panel','s3-ctx','s3-hint'].forEach(function(id){
    var n=document.getElementById(id);if(n)n.style.zoom=String(k);
  });
  var sheet=document.getElementById('s3-sheet');
  if(sheet){var c=sheet.querySelector('.card');if(c)c.style.zoom=String(k)}
  var conf=document.getElementById('s3-confirm');
  if(conf){var c2=conf.querySelector('.card');if(c2)c2.style.zoom=String(k)}
  try{localStorage.setItem(SCALE_KEY,String(scale))}catch(e){}
}
window.s3scale={get:function(){return scale},set:function(v){scale=v;applyScale();if(SHEET.name==='settings')openSheet('settings')}};

// ---- generic sheet ----
var SHEET={node:null,name:''};
function sheetNode(){
  if(SHEET.node)return SHEET.node;
  var n=el('div');n.id='s3-sheet';
  n.addEventListener('click',function(e){if(e.target===n)closeSheet()});
  R.appendChild(n);SHEET.node=n;return n;
}
function closeSheet(){if(SHEET.node){SHEET.node.classList.remove('show');SHEET.node.innerHTML=''};SHEET.name=''}
function h(tag,cls,txt){var e=el(tag,cls,txt);return e}
function openSheet(name){
  var n=sheetNode();n.innerHTML='';n.classList.add('show');SHEET.name=name;
  var card=el('div','card hit');n.appendChild(card);
  if(name==='more'){
    card.appendChild(head('المزيد','كل حاجة بتخص المشهد والملف'));
    card.appendChild(sheetRow('archive','نسخ احتياطي','آخر ١٠ نسخ',function(){click('نسخ احتياطي')||click('النسخ')}));
    card.appendChild(sheetRow('folder-open','فتح ملف','من الجهاز',function(){click('فتح ملف')}));
    card.appendChild(sheetRow('share-2','مشاركة','رابط أو ملف',function(){click('شارك')||click('مشاركة')}));
    card.appendChild(sheetRow('sliders','الإعدادات واللغة','عربي',function(){openSheet('settings')}));
    card.appendChild(sheetRow('alert','تقرير عن مشكلة','يبعت تقرير للفريق',function(){
      var b=document.getElementById('kk-dg-btn');
      if(b){try{b.click()}catch(e){}}
      closeSheet();
    }));
    var c=el('button','cancel hit','إلغاء');c.addEventListener('click',closeSheet);card.appendChild(c);
  } else if(name==='export'){
    card.appendChild(head('صدّر المشهد','GLB فيه الخامات والميش كملف واحد'));
    var g=el('div','grid3');
    [['OBJ'],['GLTF'],['GLB'],['USDZ'],['PLY'],['STL'],['ملف مشروع'],['فيديو MP4'],['صورة PNG']].forEach(function(it){
      var b=el('button','hit'+(it[0]==='GLB'?' on':''),it[0]);
      b.addEventListener('click',function(){[].forEach.call(g.children,function(c){c.classList.remove('on')});b.classList.add('on')});
      g.appendChild(b);
    });
    card.appendChild(g);
    var go=el('button','go hit');go.innerHTML=sv('upload',18)+'<span>صدّر</span>';
    go.addEventListener('click',function(){click('تصدير');closeSheet()});
    card.appendChild(go);
  } else if(name==='alltools'){
    card.appendChild(head('كل الأدوات',''));
    var f=el('div','field hit');f.innerHTML=sv('search',18)+'<input placeholder="دوّر على أداة..." />';card.appendChild(f);
    var inp=f.querySelector('input');
    var list=el('div');card.appendChild(list);
    // built from the app's own rows, so every row here is a control that exists
    var GROUPS=[
      ['النمذجة',rowItems('#kk-tools').map(function(t){return [t[0],'أداة نمذجة']})],
      ['التحديد',rowItems('#kk-selbar').map(function(t){return [t[0],'أداة تحديد']})],
      ['الحركة والعرض',rowItems('#rs-vm').map(function(t){return [t[0],'عرض وتحويل']})],
      ['الأشكال',rowItems('.kk-sh').map(function(t){return [t[0],'شكل جديد']})],
      ['الملف',rowItems('#rs-pop-more').map(function(t){return [t[0],'ملف']})]
    ].filter(function(g){return g[1].length});
    function paintList(q){
      list.innerHTML='';
      GROUPS.forEach(function(gr){
        var rows=gr[1].filter(function(r){return !q||r[0].indexOf(q)>=0});
        if(!rows.length)return;
        list.appendChild(el('div','grp',gr[0]));
        rows.forEach(function(r){
          var b=el('div','row hit');
          b.innerHTML='<span class="lbl">'+r[0]+'</span><span class="sub">'+r[1]+'</span>'+sv('chevron-left',16);
          b.addEventListener('click',function(){click(r[0]);closeSheet()});
          list.appendChild(b);
        });
      });
    }
    paintList('');
    inp.addEventListener('input',function(){paintList(inp.value.trim())});
  } else if(name==='settings'){
    card.appendChild(head('الإعدادات واللغة','إعدادات الجهاز كله، وبتتحفظ لوحدها'));
    card.appendChild(sheetRow('globe','اللغة','عربي',function(){}));
    card.appendChild(sheetRow('ruler','وحدة القياس','سم',function(){}));
    var lab=el('div','sw');lab.style.padding='0 4px';lab.style.marginTop='10px';
    lab.innerHTML='<span class="lbl">مقياس الواجهة</span><span class="val">'+scale+'%</span>';
    card.appendChild(lab);
    var row=el('div','scaleRow');
    var def=el('button','def hit');def.innerHTML=sv('rotate-ccw',16)+'<span>افتراضي</span>';
    def.addEventListener('click',function(){scale=100;applyScale();openSheet('settings')});
    var sl=el('div','sl');
    var rng=document.createElement('input');rng.type='range';rng.min='80';rng.max='120';rng.step='10';rng.value=String(scale);
    rng.setAttribute('data-s3','1');rng.style.direction='rtl';
    function paintTrack(){
      var p=Math.max(0,Math.min(100,(scale-80)/40*100));
      rng.style.background='linear-gradient(to left, #F08CA4 '+p+'%, rgba(255,255,255,.14) '+p+'%)';
    }
    rng.addEventListener('input',function(){scale=parseInt(rng.value,10);applyScale();paintTrack();var v=lab.querySelector('.val');if(v)v.textContent=scale+'%'});
    paintTrack();
    sl.appendChild(rng);
    var ticks=el('div','ticks');ticks.innerHTML='<span>80%</span><span>90%</span><span>100%</span><span>110%</span><span>120%</span>';
    sl.appendChild(ticks);
    row.appendChild(def);row.appendChild(sl);card.appendChild(row);
    var hint=el('div','hint','اسحب الشريط، وكل حاجة قدامك بتكبر وتصغر مع بعض: الشريط العلوي، البانلات، التابات، الشريط السفلي، والخطوط. النسبة بتتحفظ وترجع زي ما هي لما تفتح البرنامج تاني.');
    card.appendChild(hint);
    var ok=el('button','go hit');ok.innerHTML=sv('check',18)+'<span>تم</span>';
    ok.addEventListener('click',closeSheet);card.appendChild(ok);
  }
}
function head(t,sub){
  var d=el('div','hd');var w=el('div');
  w.appendChild(el('b',null,t));
  if(sub)w.appendChild(el('p',null,sub));
  d.appendChild(w);
  var x=el('button','hit');x.innerHTML=sv('x',18);x.style.cssText='width:40px;height:40px;display:flex;align-items:center;justify-content:center;color:var(--tx3)';
  x.addEventListener('click',closeSheet);d.appendChild(x);
  return d;
}
function sheetRow(icon,label,sub,onClick){
  var b=el('div','row hit');
  b.innerHTML=sv(icon,20)+'<span class="lbl">'+label+'</span><span class="sub">'+sub+'</span>';
  b.addEventListener('click',onClick);return b;
}

// ---- tool panel ----
var PANEL={node:null,tool:'',more:false};
function panelNode(){
  if(PANEL.node)return PANEL.node;
  var n=el('div');n.id='s3-panel';R.appendChild(n);PANEL.node=n;return n;
}
function closePanel(){if(PANEL.node){PANEL.node.classList.remove('show')}PANEL.tool=''}
function stepper(label,get,set,step,unit){
  var r=el('div','pr');
  r.appendChild(el('div','pl',label));
  var row=el('div','pn');
  var dec=el('button','hit','−'),inc=el('button','hit','+');
  var inp=document.createElement('input');inp.className='pi';inp.setAttribute('data-s3','1');
  function fmt(v){v=String(v);return unit?(v+' '+unit):v}
  function num(v){var x=parseFloat(String(v).replace(/[^0-9.\-]/g,''));return isFinite(x)?x:0}
  inp.value=fmt(get());
  dec.addEventListener('click',function(){var v=Math.round((num(inp.value)-step)*1000)/1000;inp.value=fmt(v);set(v)});
  inc.addEventListener('click',function(){var v=Math.round((num(inp.value)+step)*1000)/1000;inp.value=fmt(v);set(v)});
  inp.addEventListener('change',function(){var v=num(inp.value);inp.value=fmt(v);set(v)});
  row.appendChild(inc);row.appendChild(inp);row.appendChild(dec);
  r.appendChild(row);return r;
}
function toggleRow(label,get,set){
  var w=el('div','sw');
  var l=el('span','lbl',label);
  var t=el('div','tog'+(get()?' on':''));t.appendChild(el('i'));
  t.addEventListener('click',function(){var on=!t.classList.contains('on');t.classList.toggle('on',on);set(on)});
  w.appendChild(l);w.appendChild(t);return w;
}
function openPanel(tool){
  var n=panelNode();n.innerHTML='';n.classList.add('show');n.classList.remove('expanded');PANEL.tool=tool;PANEL.more=false;
  try{
    if(tool==='create'){click('إنشاء');window.s3arm&&window.s3arm('مكعب')}
    else if(tool==='bevel'){click('نمذجة');window.s3arm&&window.s3arm('شطف');click('شطف')}
    setTimeout(function(){var P=window.s3paint||{};if(P.tabs)P.tabs();if(P.strip)P.strip()},260);
  }catch(e){}
  var hd=el('div','ph');
  var x=el('button','p3x hit');x.innerHTML=sv('x',18);x.addEventListener('click',closePanel);
  var ttl=el('b',null, tool==='light'?'الإضاءة':(tool==='create'?'مكعب':'شطف'));
  hd.appendChild(x);hd.appendChild(ttl);n.appendChild(hd);
  if(tool==='light'){
    var seg=el('div','seg');
    [['نهار','sun'],['غروب','sunset'],['ليل','moon']].forEach(function(p,i){
      var b=el('button','hit'+(i===0?' on':''));b.innerHTML=sv(p[1],18)+'<span>'+p[0]+'</span>';
      b.addEventListener('click',function(){[].forEach.call(seg.children,function(c){c.classList.remove('on')});b.classList.add('on')});
      seg.appendChild(b);
    });
    n.appendChild(seg);
    n.appendChild(toggleRow('ظلال ناعمة',function(){return true},function(v){try{var b=by('ظلال ناعمة');if(b)b.click()}catch(e){}}));
    var a1=el('button','lnk hit');a1.innerHTML=sv('lamp',18)+'<span>أضف لمبة</span>';a1.addEventListener('click',function(){click('مصابيح')});
    var a2=el('button','lnk hit');a2.innerHTML=sv('sliders',18)+'<span>إعدادات اللمبة</span>';a2.addEventListener('click',function(){click('مصابيح')});
    n.appendChild(a1);n.appendChild(a2);
    n.appendChild(el('div','hint','٦ أنواع لمبات، واللمبة الواحدة تنوّر المشهد كله'));
  } else if(tool==='create'){
    n.appendChild(stepper('الحجم',function(){return '1.00'},function(v){},0.1,'م'));
    var add=el('button','addp hit');add.innerHTML=sv('plus',18)+'<span>أضف للمشهد</span>';
    add.addEventListener('click',function(){click('مكعب');closePanel()});
    n.appendChild(add);
  } else {
    var bev=window.BEVEL_D,seg2=window.BEVEL_SEG,prof=window.BEVEL_PROF;
    n.appendChild(stepper('العرض',function(){return window.BEVEL_D===undefined?'0.20':(+window.BEVEL_D).toFixed(2)},function(v){window.BEVEL_D=Math.max(0,v);click('شطف')},0.01,'م'));
    n.appendChild(stepper('القطع',function(){return String((window.BEVEL_SEG|0)||2)},function(v){window.BEVEL_SEG=Math.max(1,Math.round(v));click('شطف')},1));
    n.appendChild(stepper('الحدّة',function(){var v=window.BEVEL_PROF===undefined?0.50:+window.BEVEL_PROF;return (+v).toFixed(2)},function(v){window.BEVEL_PROF=Math.max(0,Math.min(1,v));click('شطف')},0.05));
    var extra=el('div','extra');
    extra.appendChild(toggleRow('تثبيت التقاطع',function(){return false},function(){}));
    extra.appendChild(stepper('الزاوية',function(){return '0.00'},function(){},0.5,'°'));
    extra.appendChild(toggleRow('تنعيم الحواف',function(){return false},function(){}));
    var less=el('button','more lessbtn hit open');less.innerHTML='<span>أقل</span>'+sv('chevron-up',15);
    less.addEventListener('click',function(){PANEL.more=false;paintMore()});
    extra.appendChild(less);
    n.appendChild(extra);
    var more=el('button','more morebtn hit');more.innerHTML='<span>المزيد</span>'+sv('chevron-down',15);
    more.addEventListener('click',function(){PANEL.more=!PANEL.more;paintMore()});
    n.appendChild(more);
    n.appendChild(el('div','hint','السحب على الوش بينقّد على طول'));
    function paintMore(){
      extra.classList.toggle('show',PANEL.more);
      more.classList.toggle('open',PANEL.more);
      more.style.display=PANEL.more?'none':'';
      n.classList.toggle('expanded',PANEL.more);
    }
  }
}

// ---- confirm delete ----
var CONF=null;
function openConfirm(name,onYes){
  if(!CONF){CONF=el('div');CONF.id='s3-confirm';R.appendChild(CONF);
    CONF.addEventListener('click',function(e){if(e.target===CONF)closeConfirm()});}
  CONF.innerHTML='';CONF.classList.add('show');
  var card=el('div','card hit');
  card.appendChild(el('h3',null,'تحذف '+(name||'العنصر')+'؟'));
  card.appendChild(el('p',null,'هيتشال من المشهد، والوش اللي عليه الصورة هيتشال معاه. تقدر ترجّعه بالتراجع بعد كده.'));
  var row=el('div','row');
  var del=el('button','del hit');del.innerHTML=sv('trash',18)+'<span>احذف</span>';
  del.addEventListener('click',function(){try{onYes&&onYes()}catch(e){}closeConfirm()});
  var no=el('button','no hit','إلغاء');no.addEventListener('click',closeConfirm);
  row.appendChild(del);row.appendChild(no);card.appendChild(row);
  CONF.appendChild(card);
}
function closeConfirm(){if(CONF){CONF.classList.remove('show');CONF.innerHTML=''}}
window.s3ui={openSheet:openSheet,openPanel:openPanel,openConfirm:openConfirm,closeSheet:closeSheet};

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
window.s3={mount:mount,by:by,click:click};
})();
