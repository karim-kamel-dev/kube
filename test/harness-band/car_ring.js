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
 await pg.evaluate(()=>{window.alert=m=>{window.__alert=String(m)};window.__vmdC=[]});
 await pg.evaluate(require('/tmp/pt/readers.js').face);await pg.evaluate(require('/tmp/pt/readers.js').cage);await pg.evaluate(require('/tmp/pt/readers.js').tri);await pg.evaluate(require('/tmp/pt/readers.js').loops);
 // build the body
 await pg.evaluate(()=>{window.addShape('مكعب')});await w(500);
 await pg.evaluate(()=>{const bs=[...document.querySelectorAll('button,div')].filter(e=>e.textContent.trim()==='تم'&&e.offsetParent);if(bs.length)bs[bs.length-1].click()});await w(300);
 await pg.evaluate(()=>{window.__car=items[items.length-1]});
 const st=async tag=>{console.log(tag+' '+JSON.stringify(await pg.evaluate(()=>({...edApi.state(),alert:window.__alert||null}))));console.log('TRI '+tag+' '+JSON.stringify(await pg.evaluate(()=>window.__tri())));};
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
 console.log('TOPN4 '+JSON.stringify(await topSel(0.40)));
 await pg.evaluate(()=>edApi.subdivide()); await w(250); await st('S4');
 // S6: extrude again
 console.log('TOPN6 '+JSON.stringify(await topSel(0.40)));
 await pg.evaluate(()=>edApi.extrude(0.20)); await w(250); await st('S6');
 // S7: bevel every edge
 await pg.evaluate(()=>{window.__vmdC.length=0});
 await pg.evaluate((wd,cl,sg)=>{window.BEVEL_CLAMP=cl;window.BEVEL_SEG=sg;if(wd>0)window.BEVEL_D=wd;const es=edApi.edges();const a=[];for(let i=0;i<es.length;i++)a.push(i);edApi.selEset(a);edApi.bevel(wd)},W,CL,SEG);
 await w(400); await st('S7');
 console.log('MESH '+JSON.stringify(await pg.evaluate(()=>{
  const es=edApi.edges();let open=0,over=0;es.forEach(e=>{if(e.t===1)open++;else if(e.t>2)over++});
  const st=edApi.state();
  return {tris:st.T,edges:st.E,open,over,verts:st.V};
 })));
 console.log('LOOPS '+JSON.stringify(await pg.evaluate(()=>window.__loops())));
 console.log('CORNERS '+JSON.stringify(await pg.evaluate(()=>{
  const C=window.__vmdC.filter(r=>r.cols===3&&r.ring===3*r.seg+1).map(r=>{
   const P=r.ringPts;let mn=9e9,pair=null;
   for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){const d=Math.hypot(P[i][0]-P[j][0],P[i][1]-P[j][1],P[i][2]-P[j][2]);if(d<mn){mn=d;pair=[i,j]}}
   const dup=[];for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){const d=Math.hypot(P[i][0]-P[j][0],P[i][1]-P[j][1],P[i][2]-P[j][2]);if(d<1e-4)dup.push([i,j])}
   return {ring:P.length,cols:r.cols,minPair:+mn.toFixed(6),pair,dups:dup,pts:P};});
  const top=window.__vmdC.slice().sort((a,b)=>b.p[1]-a.p[1]).slice(0,4);
  const hist=window.__vmdC.reduce((a,r)=>{const k='c'+r.cols+'/r'+r.ring+'/'+(r.gridgate?'grid':'nogrid')+(r.patched?'/PATCHED':(r.fallback?'/fallback':''));a[k]=(a[k]||0)+1;return a},{});
  return {total:window.__vmdC.length,hist,malformed:C.length,detail:C.slice(0,3)};
 }),null,1));
 console.log('DUSED '+JSON.stringify(await pg.evaluate(()=>({vmD:window.__vmD||null,vm:window.__vm||null}))));
 await b.close();
})();
