/* md-perf.js - the render loop's rules for the new shell, in one module (bundled into kk-start-3.js).
   It takes the loop's handles from the page: window.draw, window.kkR() and window.cam. If any of them
   is missing it says so out loud (kvApi.showMessage + console.warn) and stops: a perf module that loads
   and then does nothing is the worst failure, because the shell looks fine and the numbers are wrong.
     dragStart()  first parameter change of a drag: shadow map frozen, full pr kept, no needsUpdate
     dragEnd()    finger up: autoUpdate back on and needsUpdate in the same tick, pr restored
     touch()      any other input
     request()    an explicit draw request: selection, model load, modifier edit, snapshot
     frame()      around the draw call each tick: true draws, false skips; while a finger is down it
                  times the frames and lowers pr one step at a time only when they are slower than
                  20ms. A fixed low pr for the whole drag is a permanently soft image; this one is
                  soft only if the machine cannot keep up, and it is sharp again the moment the
                  finger comes up.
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
  /* the pr ladder for one drag: built from whatever the page runs at, so a page at 2 steps down from 2,
     not from an assumed 3. The last step never goes below 1: under that the model stops being readable. */
  var ladder = null, step = 0, slow = 0, lastDraw = 0, SLOW_MS = 20, KEEP = 3;
  function setPR(v){
   if (typeof v !== 'number' || !isFinite(v) || v <= 0) return;
   if (Math.abs(R.getPixelRatio() - v) <= 0.01) return;
   R.setPixelRatio(v);
   try { if (typeof window.size === 'function') window.size() } catch (e) {}
  }
  function buildLadder(full){
   var out = [], ks = [0.7, 0.5, 0.35];
   for (var i = 0; i < ks.length; i++) {
    var v = Math.round(full * ks[i] * 100) / 100;
    if (v < 1) v = 1;
    if (v <= full - 0.05 && out.indexOf(v) < 0) out.push(v);
   }
   return out;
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
    /* the drag starts at full resolution: the first frames decide, not the fact that a finger is down */
    ladder = buildLadder(savedPR); step = 0; slow = 0; lastDraw = 0;
   },
   dragEnd: function(){
    if (!dragging) return; dragging = false; lastInput = performance.now(); settled = false;
    if (R.shadowMap) { R.shadowMap.autoUpdate = true; R.shadowMap.needsUpdate = true }
    /* finger up: sharp again in this tick, whatever the drag had stepped down to */
    if (savedPR !== null) { setPR(savedPR); savedPR = null }
    ladder = null; step = 0; slow = 0; lastDraw = 0;
   },
   touch: function(){ lastInput = performance.now(); settled = false },
   request: function(){ lastInput = performance.now(); settled = false },
   frame: function(){
    var now = performance.now();
    if (dragging) {
     settled = false;
     var dt = lastDraw ? now - lastDraw : 0;
     lastDraw = now;
     if (dt > 0) {
      if (dt > SLOW_MS) {
       if (++slow >= KEEP && ladder && step < ladder.length) { setPR(ladder[step++]); slow = 0 }
      } else { slow = 0 }
     }
     return true;
    }
    if (camMoved()) { settled = false; return true }
    if (!settled && now - lastInput > 200) { settled = true; return true }
    return !settled;
   },
   state: function(){ return {dragging: dragging, pr: R.getPixelRatio(), full: savedPR, step: step,
    ladder: ladder, settled: settled} }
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
  /* the drag the perf module was written for never told it about itself: the canvas orbit and the gizmo
     drags go straight to their own handlers, so pr stayed wherever the page left it for the whole
     gesture. The canvas is the only place a model drag can start, and a press that never moves is a
     tap, not a drag: the gesture only becomes a drag after 4px of movement. */
  (function wireDrag(){
   try {
    var el = R && R.domElement; if (!el) { warn('مفيش كانفس لربط السحب'); return }
    var armed = false, moved = false, sx = 0, sy = 0;
    el.addEventListener('pointerdown', function(e){ armed = true; moved = false; sx = e.clientX; sy = e.clientY }, {passive:true});
    window.addEventListener('pointermove', function(e){
     if (!armed || moved) return;
     if (Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) < 4) return;
     moved = true;
     try { api.dragStart() } catch (err) { warn('dragStart: ' + (err && err.message)) }
    }, {passive:true});
    function up(){
     if (!armed) return; armed = false;
     if (!moved) return; moved = false;
     try { api.dragEnd() } catch (err) { warn('dragEnd: ' + (err && err.message)) }
    }
    window.addEventListener('pointerup', up, {passive:true});
    window.addEventListener('pointercancel', up, {passive:true});
   } catch (e) { warn('تعذر ربط السحب: ' + (e && e.message)) }
  })();
  api.source = src;
  /* with the engine's handle the loop asks policy() before it paints; our policy is the idle stop */
  if (hook && typeof hook.frame === 'function') {
   hook.policy = function(){ return api.frame() ? 'draw' : 'skip' };
  }
  window.__perf3 = api;
 })();
})();
