// Coplanar-edge bevel: the regression check for the face the bevel engine used to delete.
//
// An edge whose two faces sit in the same plane has no corner to chamfer. The engine used to drop the
// edge and one of the faces and still return true, so the caller was told the bevel worked while the
// mesh lost a face. Found on the retro TV's screen lip: `inset` leaves the ring and the inner face in
// one plane (both z 1.033), and bevelling any edge of that inner loop took V18 E24 F9 to V18 E20 F8.
//
// What this checks:
//   flat_refused   cube -> inset the front face -> bevel one rim edge: V/E/F must be unchanged and the
//                  user must be told why (a toast), and bevelSel must return false.
//   mixed_skipped  cube -> inset -> select one flat rim edge AND one real corner edge: the corner must
//                  chamfer and the flat one must be dropped, with a message.
//   cube_loop      a plain cube's front-face boundary loop must still bevel (V8 E12 F6 -> V12 E20 F10):
//                  the guard must not refuse real corners.
//
//   node test/harness/srv.js 9097 /tmp/kube &
//   node test/bevel-coplanar.js            # URL defaults to http://127.0.0.1:9097/ready-room-v2.html
//   PGURL=http://127.0.0.1:9097/ready-room-v2.html node test/bevel-coplanar.js

const p = require('/tmp/pt/node_modules/puppeteer-core');
const w = ms => new Promise(r => setTimeout(r, ms));
const URL = process.env.PGURL || 'http://127.0.0.1:9097/ready-room-v2.html';

const boot = async (b) => {
  const pg = await b.newPage();
  await pg.setViewport({ width: 366, height: 784, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const errs = [];
  pg.on('pageerror', e => { const s = 'PAGEERR ' + e.message; if (s.indexOf('setPointerCapture') < 0) errs.push(s) });
  await pg.goto(URL, { waitUntil: 'load' });
  await w(3600);
  await pg.evaluate("(function(){var b=document.querySelector('#rs-modes button[data-k=\"create\"]');b&&b.click();return 1})()");
  await w(300);
  await pg.evaluate("(function(){var bs=Array.from(document.querySelectorAll('#rs-tabs button'));var b=bs.find(function(x){return (x.textContent||'').trim()==='إضافة'});b&&b.click();return 1})()");
  await w(400);
  await pg.evaluate("(function(){var bs=Array.from(document.querySelectorAll('#rs-grid button'));var b=bs.find(function(x){return (x.textContent||'').trim()==='مكعب'});b.click();return 1})()");
  await w(1800);
  await pg.evaluate("document.getElementById('redit').click()");
  await w(1600);
  await pg.evaluate("(function(){var G=items[items.length-1];window.edApi.enter(G);return 1})()");
  await w(1200);
  // record every message the app shows the user, and what bevelSel returned
  await pg.evaluate("(function(){window.__toasts=[];var t0=window.toast;window.toast=function(m){window.__toasts.push(String(m));return t0?t0.apply(window,arguments):undefined};return 1})()");
  return { pg, errs };
};

const INNER = `var A=window.edApi,fs=A.faces(),cs=A.fcent();
 var fi=-1,best=-2;cs.forEach(function(c,i){if(!c||!fs[i])return;if(fs[i].n[2]>best){best=fs[i].n[2];fi=i}});
 A.setMode('f');A.selFset([fi]);A.inset();A.insetslide(0.05);
 var st=A.state();
 // the inner face is the +z face whose loop has four corners; the ring the inset left around it has eight
 var inner=-1;cs.forEach(function(c,i){if(!c||!fs[i])return;if(fs[i].n[2]<0.99)return;
  var l=A.faceLoop(i)||[];if(l.length===4)inner=i});
 var loop=A.faceLoop(inner)||[],es=A.edges(),rim=[];
 for(var k=0;k<loop.length;k++){var a=loop[k],b2=loop[(k+1)%loop.length];
  for(var j=0;j<es.length;j++){var e=es[j];if((e.a===a&&e.b===b2)||(e.a===b2&&e.b===a)){rim.push(j);break}}}`;

const STATE = "window.edApi.state()";
const flatRim = `(function(){${INNER}
 window.BEVEL_D=0.004;A.setMode('e');A.selEset(rim.slice(0,1));
 window.__ret=A.bevel();
 return {picked:rim.length,afterInset:st}})()`;

const run = async () => {
  const b = await p.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
  let fail = 0;
  const say = (name, ok, detail) => { if (!ok) fail++; console.log((ok ? 'PASS ' : 'FAIL ') + name + ' ' + JSON.stringify(detail)) };

  // 1. flat rim edge: refused, mesh untouched, message shown
  {
    const { pg, errs } = await boot(b);
    const pre = await pg.evaluate(flatRim);
    await w(600);
    const post = await pg.evaluate(STATE);
    const ret = await pg.evaluate('window.__ret');
    const toasts = await pg.evaluate('window.__toasts');
    const same = pre.afterInset.V === post.V && pre.afterInset.E === post.E && pre.afterInset.F === post.F;
    say('flat_refused', same && ret === false && toasts.length > 0 && errs.length === 0,
      { before: [pre.afterInset.V, pre.afterInset.E, pre.afterInset.F], after: [post.V, post.E, post.F], returned: ret, toasts: toasts.length, picked: pre.picked, errs });
    await pg.close();
  }

  // 2. mixed selection: the corner edge bevels, the flat one is skipped
  {
    const { pg, errs } = await boot(b);
    const pre = await pg.evaluate(`(function(){${INNER}
     var corner=[];
     es.forEach(function(e,i){var d=0;for(var k=0;k<3;k++)if(Math.abs(e.pa[k]-e.pb[k])>1e-6)d++;
      if(d===1&&Math.abs(e.pa[2]-e.pb[2])<1e-6&&Math.abs(e.pa[2]-cs[fi][2])>2e-3)corner.push(i)});
     window.BEVEL_D=0.004;A.setMode('e');A.selEset([rim[0],corner[0]]);
     var s2=A.state();window.__ret=A.bevel();return {before:[s2.V,s2.E,s2.F],rim:rim.length,corner:corner.length}})()`);
    await w(600);
    const post = await pg.evaluate(STATE);
    const toasts = await pg.evaluate('window.__toasts');
    say('mixed_skipped', post.V > pre.before[0] && toasts.length > 0 && errs.length === 0,
      { before: pre.before, after: [post.V, post.E, post.F], toasts: toasts.length, errs });
    await pg.close();
  }

  // 3. a plain cube's boundary loop still bevels
  {
    const { pg, errs } = await boot(b);
    const r = await pg.evaluate(`(function(){var A=window.edApi,fs=A.faces(),cs=A.fcent();
     var fi=-1,best=-2;cs.forEach(function(c,i){if(!c||!fs[i])return;if(fs[i].n[2]>best){best=fs[i].n[2];fi=i}});
     var loop=A.faceLoop(fi),es=A.edges(),pick=[];
     for(var k=0;k<loop.length;k++){var a=loop[k],b2=loop[(k+1)%loop.length];
      for(var j=0;j<es.length;j++){var e=es[j];if((e.a===a&&e.b===b2)||(e.a===b2&&e.b===a)){pick.push(j);break}}}
     var st=A.state();window.BEVEL_D=0.004;A.setMode('e');A.selEset(pick);A.bevel();
     var af=A.state();return {before:[st.V,st.E,st.F],after:[af.V,af.E,af.F],picked:pick.length}})()`);
    say('cube_loop', r.after[0] > r.before[0] && r.after[2] > r.before[2] && errs.length === 0, r);
    await pg.close();
  }

  await b.close();
  console.log(fail ? 'RESULT FAIL (' + fail + ')' : 'RESULT PASS');
  process.exitCode = fail ? 1 : 0;
};
run().catch(e => { console.log('FATAL ' + e.stack); process.exit(1) });
