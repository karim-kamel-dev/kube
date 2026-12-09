// The autosave must not record the scene it finds on load.
//
// Case (OPEN-ISSUES §16): a page load with an empty store wrote the default room as a copy, and a load
// with copies in the store seeded its "already saved" string from the newest copy instead of the scene on
// screen, so the first tick recorded the default room too. Two loads in a row then left the empty room in
// the newest slot: «رجّع» restored that and every load ate one of the ten copies.
//
// What this checks, with no interaction between the loads:
//   1. the work writes exactly one copy (the default room is not recorded as a change),
//   2. two reloads add no copy at all,
//   3. «رجّع» restores the work: two items, and the last one 12V/20E/10F/20T.
//
// Run with a server on the repo root (see README.txt):
//   node test/harness/srv.js 9097 . &
//   node test/harness/autosave_reload.js 9097
const p=require('/tmp/pt/node_modules/puppeteer-core');
const w=ms=>new Promise(r=>setTimeout(r,ms));
const PORT=+(process.argv[2]||9097), PAGE=process.argv[3]||'ready-room-lab.html';
let pass=0,fail=0;
const check=(n,c,d)=>{if(c){pass++;console.log('  ok   '+n+(d?'   '+d:''))}else{fail++;console.log('  FAIL '+n+(d?'   '+d:''))}};
const recs=async pg=>pg.evaluate(async()=>{
 const a=await window.kkSaveApi.all();
 return {n:a.length,newestItems:a.length?a[0].data.items.length:0,
  newestIdx:a.length?((a[0].data.items[a[0].data.items.length-1].g||{}).i||[]).length:0};
});
(async()=>{
 const b=await p.launch({executablePath:'/usr/bin/google-chrome',headless:'new',
  args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader']});
 const pg=await b.newPage();
 await pg.setViewport({width:366,height:784});
 pg.on('pageerror',e=>console.log('PAGEERR',e.message.slice(0,200)));
 await pg.goto('http://127.0.0.1:'+PORT+'/'+PAGE,{waitUntil:'domcontentloaded'});
 await pg.waitForFunction(()=>window.kkSaveApi&&window.kkSaveApi.all,{timeout:60000}).catch(()=>{});
 await w(6000);
 // the work: a cube with one face inset, then out of the editor
 await pg.evaluate(()=>{
  window.addShape('مكعب');
  const o=items[items.length-1];o.updateMatrixWorld(true);edApi.enter(o);
  edApi.selFset([0]);edApi.inset(0.06);
  try{edApi.exit()}catch(e){}
 });
 await w(5000);
 const a1=await recs(pg);
 check('the work writes one copy',a1.n===1,'copies '+a1.n);
 check('and it is the work',a1.newestItems===2&&a1.newestIdx===60,'items '+a1.newestItems+' index '+a1.newestIdx);
 for(let i=1;i<=2;i++){
  await pg.reload({waitUntil:'domcontentloaded'});
  await pg.waitForFunction(()=>window.kkSaveApi&&window.kkSaveApi.all,{timeout:60000}).catch(()=>{});
  await w(8000);
  const r=await recs(pg);
  check('reload '+i+' adds no copy',r.n===1,'copies '+r.n);
  check('reload '+i+' leaves the work newest',r.newestItems===2&&r.newestIdx===60,'items '+r.newestItems+' index '+r.newestIdx);
 }
 const clicked=await pg.evaluate(()=>{
  const t=document.getElementById('kksvtoast');if(!t)return 'no-toast';
  const bs=[...t.querySelectorAll('button')];
  const btn=bs.find(x=>x.textContent.trim()==='رجّع')||bs[0];
  if(!btn)return 'no-button';btn.click();return 'ok';
 });
 await w(3000);
 const rest=await pg.evaluate(()=>{
  const it=items[items.length-1];if(!it)return null;
  it.updateMatrixWorld(true);
  const t=window.__kubeTopo?window.__kubeTopo():null;
  return {items:items.length,topo:t};
 });
 check('«رجّع» is offered',clicked==='ok',clicked);
 check('«رجّع» restores the work',!!rest&&rest.items===2,'items '+(rest&&rest.items));
 check('and the inset faces are still faces',!!rest&&!!rest.topo&&rest.topo.v===12&&rest.topo.e===20&&rest.topo.f===10&&rest.topo.tris===20,
  rest&&rest.topo?(rest.topo.v+'V/'+rest.topo.e+'E/'+rest.topo.f+'F/'+rest.topo.tris+'T'):'no-topo');
 console.log('\n=================================');
 console.log(pass+' passed, '+fail+' failed');
 await b.close();
 process.exit(fail?1:0);
})().catch(e=>{console.error('FAIL',e);process.exit(1)});
