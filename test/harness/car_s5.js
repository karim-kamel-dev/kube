// car harness: cube 1.6x0.5x1.05, subdivide all x2, cut the top faces, extrude the cabin twice, bevel all edges.
// usage: node car.js <width> <clamp> <seg> [port]
const p=require('/tmp/pt/node_modules/puppeteer-core');
const w=ms=>new Promise(r=>setTimeout(r,ms));
const W=+(process.argv[2]||0.12), CL=+(process.argv[3]||0), SEG=+(process.argv[4]||1), PORT=+(process.argv[5]||9097);
(async()=>{
 const b=await p.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader']});
 const pg=await b.newPage();await pg.setViewport({width:420,height:900,deviceScaleFactor:1});
 pg.on('pageerror',e=>console.log('PAGEERR',e.message.slice(0,200)));
 await pg.goto('http://127.0.0.1:'+PORT+'/ready-room-v2.html',{waitUntil:'domcontentloaded'});
 await pg.waitForFunction(()=>typeof edApi!=='undefined',{timeout:20000}).catch(()=>{});
 await w(2500);
 await pg.evaluate(()=>{window.alert=m=>{window.__alert=String(m)}});
 await pg.evaluate(require('/tmp/pt/readers.js').face);await pg.evaluate(require('/tmp/pt/readers.js').cage);
 // build the body
 await pg.evaluate(()=>{window.addShape('مكعب')});await w(500);
 await pg.evaluate(()=>{const bs=[...document.querySelectorAll('button,div')].filter(e=>e.textContent.trim()==='تم'&&e.offsetParent);if(bs.length)bs[bs.length-1].click()});await w(300);
 await pg.evaluate(()=>{window.__car=items[items.length-1]});
 const st=async tag=>console.log(tag+' '+JSON.stringify(await pg.evaluate(()=>({...edApi.state(),alert:window.__alert||null}))));
 await pg.evaluate(()=>{const o=__car;o.scale.set(1.6,0.5,1.05);o.updateMatrixWorld(true);edApi.enter(o);edApi.setMode('f')});
 const selAllF=async()=>pg.evaluate(()=>{const n=edApi.state().F;const a=[];for(let i=0;i<n;i++)a.push(i);return edApi.selFset(a)});
 const selAllE=async()=>pg.evaluate(()=>{const n=edApi.edges().length;const a=[];for(let i=0;i<n;i++)a.push(i);return edApi.selEset(a)});
 const yRange=async()=>pg.evaluate(()=>{const c=edApi.fcent();const ys=c.filter(Boolean).map(q=>q[1]);return {min:Math.min(...ys),max:Math.max(...ys)}});
 console.log('YRANGE '+JSON.stringify(await yRange()));
 // S1, S2
 await selAllE(); await pg.evaluate(()=>edApi.subdivide()); await w(250); await st('S1');
 await selAllE(); await pg.evaluate(()=>edApi.subdivide()); await w(250); await st('S2');
 // S3: extrude the top band
 const topSel=async(thr)=>pg.evaluate(t=>{const c=edApi.fcent(),n=edApi.faces();const a=[];c.forEach((q,i)=>{if(q&&q[1]>=t&&n[i].n[1]>0.5)a.push(i)});return edApi.selFset(a)},thr);
 console.log('TOPN '+JSON.stringify(await topSel(0.20)));
 await pg.evaluate(()=>edApi.extrude(0.20)); await w(250); await st('S3');
 // S4: subdivide the new top faces
 const THR=+(process.argv[6]||0.40);
 await pg.evaluate((sc)=>{window.SUBD_CELLS=sc},+(process.argv[7]||1));
 console.log('TOPN4 '+JSON.stringify(await topSel(THR)));
 await pg.evaluate(()=>edApi.subdivide()); await w(250); await st('S4');
 
 const sd=await pg.evaluate(()=>window.__sd||null);
 const f=await pg.evaluate(()=>window.__f());
 const c=await pg.evaluate(()=>window.__c());
 console.log('SD '+JSON.stringify(sd));
 console.log('S4FACE '+JSON.stringify(f));
 console.log('S4CAGE '+JSON.stringify(c));
 await b.close();
})();
