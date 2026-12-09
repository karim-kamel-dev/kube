/* md-perf.js - the render loop's rules for the new shell, in one module (bundled into kk-start-3.js).
   It takes the loop's handles from the page: window.draw, window.kkR() and window.cam. If any of them
   is missing it says so out loud (kvApi.showMessage + console.warn) and stops: a perf module that loads
   and then does nothing is the worst failure, because the shell looks fine and the numbers are wrong.
     dragStart()  first parameter change of a drag: shadow map frozen, pr 1, no needsUpdate
     dragEnd()    finger up: autoUpdate back on and needsUpdate in the same tick, pr restored
     touch()      any other input
     request()    an explicit draw request: selection, model load, modifier edit, snapshot
     frame()      around the draw call each tick: true draws, false skips
   pr is read back from renderer.getPixelRatio(), never from devicePixelRatio. The full-resolution frame
   comes 200ms after the last input; a moving camera cancels the idle stop. */
(function(){
 if (window.__labPerf3) return; window.__labPerf3 = 1;
 function warn(msg){
  try { console.warn('[kv-perf] ' + msg) } catch (e) {}
  try { if (window.kvApi && window.kvApi.showMessage) window.kvApi.showMessage(msg, 'warn', 4000) } catch (e) {}
 }
 function controller(R, CAM, draw){
  var dragging = false, savedPR = null, lastInput = performance.now(), settled = false, lastCam = null;
  function setPR(v){
   if (typeof v !== 'number' || !isFinite(v) || v <= 0) return;
   if (Math.abs(R.getPixelRatio() - v) <= 0.01) return;
   R.setPixelRatio(v);
   try { if (typeof window.size === 'function') window.size() } catch (e) {}
  }
  function camKey(){
   if (!CAM || !CAM.position) return null;
   var p = CAM.position, q = CAM.quaternion || {x:0,y:0,z:0,w:1};
   return [p.x,p.y,p.z,q.x,q.y,q.z,q.w].join(',');
  }
  function camMoved(){
   var k = camKey(); if (k === null) return false;
   var moved = lastCam !== null && k !== lastCam; lastCam = k; return moved;
  }
  var api = {
   dragStart: function(){
    if (dragging) return; dragging = true; settled = false; lastInput = performance.now();
    if (savedPR === null) savedPR = R.getPixelRatio();
    if (R.shadowMap) R.shadowMap.autoUpdate = false;
    setPR(1);
   },
   dragEnd: function(){
    if (!dragging) return; dragging = false; lastInput = performance.now(); settled = false;
    if (R.shadowMap) { R.shadowMap.autoUpdate = true; R.shadowMap.needsUpdate = true }
    if (savedPR !== null) { setPR(savedPR); savedPR = null }
   },
   touch: function(){ lastInput = performance.now(); settled = false },
   request: function(){ lastInput = performance.now(); settled = false },
   frame: function(){
    var now = performance.now();
    if (dragging) { settled = false; return true }
    if (camMoved()) { settled = false; return true }
    if (!settled && now - lastInput > 200) { settled = true; return true }
    return !settled;
   },
   state: function(){ return {dragging: dragging, pr: R.getPixelRatio(), settled: settled, saved: savedPR} }
  };
  /* the loop calls window.draw; the wrapper decides whether this tick draws at all */
  if (!(window.__kubeRender && typeof window.__kubeRender.frame === 'function')) {
   try {
    window.draw = function(){
     if (!api.frame()) return;
     return draw.apply(this, arguments);
    };
   } catch (e) { warn('تعذر لف دالة الرسم: ' + (e && e.message)) }
  }
  return api;
 }
 (function boot(tries){
  tries = tries || 0;
  /* the engine owns the loop and publishes one fixed point; the globals are only a fallback for a page
     that has not shipped the point yet. Either way, a missing handle is named out loud. */
  var hook = window.__kubeRender || null;
  var R = null, CAM = null, draw = null, src = '';
  if (hook && hook.renderer && hook.draw) {
   R = hook.renderer; CAM = hook.camera || null; draw = hook.draw; src = '__kubeRender';
  } else {
   CAM = window.cam || null;
   draw = (typeof window.draw === 'function') ? window.draw : null;
   try { if (typeof window.kkR === 'function') R = window.kkR() } catch (e) { R = null }
   src = 'globals';
  }
  var missing = [];
  if (!R) missing.push('__kubeRender.renderer / kkR()');
  if (!draw) missing.push('__kubeRender.draw / draw');
  if (!CAM) missing.push('__kubeRender.camera / cam');
  if (missing.length) {
   if (!hook && tries < 40) { setTimeout(function(){ boot(tries + 1) }, 250); return }
   var msg = 'حلقة الرسم مش مربوطة (' + src + ') - ناقص: ' + missing.join(', ');
   try { console.warn('[kv-perf] ' + msg) } catch (e) {}
   var told = false;
   var nag = function(){ if (told) return; told = true;
    try { if (window.kvApi && window.kvApi.showMessage) window.kvApi.showMessage(msg, 'warn', 4000) } catch (e) {} };
   window.__perf3 = {source: src, missing: missing, dragStart: nag, dragEnd: function(){}, touch: function(){}, request: nag,
     frame: function(){ return true }, state: function(){ return {missing: missing} }};
   return;
  }
  var api = controller(R, CAM, draw);
  api.source = src;
  /* with the engine's handle the loop asks policy() before it paints; our policy is the idle stop */
  if (hook && typeof hook.frame === 'function') {
   hook.policy = function(){ return api.frame() ? 'draw' : 'skip' };
  }
  window.__perf3 = api;
 })();
})();
