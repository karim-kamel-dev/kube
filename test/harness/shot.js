// screenshots of the beveled car: before and after the bevel, plus one orbited view
//   node srv.js 9097 /tmp/kk &
//   node shot.js 9097 0.12 1 0 /tmp/pt/shot
const p=require('/tmp/pt/node_modules/puppeteer-core');
const w=ms=>new Promise(r=>setTimeout(r,ms));
const PORT=+(process.argv[2]||9097), WD=+(process.argv[3]||0.12), SG=+(process.argv[4]||1), CL=+(process.argv[5]||0);
const OUT=process.argv[6]||'/tmp/pt/shot';
const CAR=async pg=>{
 await pg.evaluate(()=>{window.addShape('مكعب')});await w(500);
 await pg.evaluate(()=>{const bs=[...document.querySelectorAll('button,div')].filter(e=>e.textContent.trim()==='تم'&&e.offsetParent);if(bs.length)bs[bs.length-1].click()});await w(300);
 await pg.evaluate(()=>{window.__car=items[items.length-1]});
 await pg.evaluate(()=>{const o=__car;o.scale.set(1.6,0.5,1.05);o.updateMatrixWorld(true);edApi.enter(o);edApi.setMode('f')});
 const selAllE=async()=>pg.evaluate(()=>{const n=edApi.edges().length;const a=[];for(let i=0;i<n;i++)a.push(i);return edApi.selEset(a)});
 await selAllE();await pg.evaluate(()=>edApi.subdivide());await w(250);
 await selAllE();await pg.evaluate(()=>edApi.subdivide());await w(250);
 const topSel=async thr=>pg.evaluate(t=>{const c=edApi.fcent(),n=edApi.faces();const a=[];c.forEach((q,i)=>{if(q&&q[1]>=t&&n[i].n[1]>0.5)a.push(i)});return edApi.selFset(a)},thr);
 await topSel(0.20);await pg.evaluate(()=>edApi.extrude(0.20));await w(250);
 await topSel(0.40);await pg.evaluate(()=>edApi.subdivide());await w(250);
 await topSel(0.40);await pg.evaluate(()=>edApi.extrude(0.20));await w(250);
};
(async()=>{
 const b=await p.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader']});
 const pg=await b.newPage();await pg.setViewport({width:900,height:900,deviceScaleFactor:1});
 pg.on('pageerror',e=>console.log('PAGEERR',e.message.slice(0,160)));
 await pg.goto('http://127.0.0.1:'+PORT+'/ready-room-v2.html',{waitUntil:'domcontentloaded'});
 await pg.waitForFunction(()=>typeof edApi!=='undefined',{timeout:20000}).catch(()=>{});
 await w(2500);
 await pg.evaluate(()=>{window.alert=m=>{window.__alert=String(m)}});
 await CAR(pg);
 await pg.evaluate(()=>{edApi.selEset([]);edApi.selFset([])});
 await w(400);
 await pg.screenshot({path:OUT+'-pre.png'});
 // orbit up a bit with a drag, so the roof is in view
 await pg.mouse.move(450,450);await pg.mouse.down();
 for(let i=0;i<12;i++){await pg.mouse.move(450,450-i*12);await w(30)}
 await pg.mouse.up();await w(500);
 await pg.screenshot({path:OUT+'-pre-orbit.png'});
 await pg.evaluate((wd,cl,sg)=>{window.BEVEL_CLAMP=cl;window.BEVEL_SEG=sg;window.BEVEL_D=wd;
  const es=edApi.edges();const a=[];for(let i=0;i<es.length;i++)a.push(i);edApi.selEset(a);edApi.bevel();edApi.selEset([]);edApi.selFset([])},WD,CL,SG);
 await w(1200);
 await pg.screenshot({path:OUT+'-post-orbit.png'});
 console.log('shots written '+OUT);
 await b.close();
})().catch(e=>{console.log('ERR '+e.message);process.exit(1)});
