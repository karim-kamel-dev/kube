const p=require('/tmp/pt/node_modules/puppeteer-core');
const w=ms=>new Promise(r=>setTimeout(r,ms));
const PORT=+(process.argv[2]||9098);
(async()=>{
 const b=await p.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader']});
 for(const FLAG of [0,1]){
  const pg=await b.newPage();await pg.setViewport({width:420,height:900});
  pg.on('pageerror',e=>console.log('PAGEERR',e.message.slice(0,150)));
  await pg.goto('http://127.0.0.1:'+PORT+'/ready-room-v2.html',{waitUntil:'domcontentloaded'});
  await pg.waitForFunction(()=>typeof edApi!=='undefined',{timeout:20000}).catch(()=>{});
  await w(2200);
  await pg.evaluate(f=>{window.alert=m=>{window.__alert=String(m)};window.OSH_FACES=f},FLAG);
  await pg.evaluate(()=>{window.addShape('مكعب')});await w(400);
  await pg.evaluate(()=>{const bs=[...document.querySelectorAll('button,div')].filter(e=>e.textContent.trim()==='تم'&&e.offsetParent);if(bs.length)bs[bs.length-1].click()});await w(300);
  await pg.evaluate(()=>{window.__car=items[items.length-1];const o=__car;o.scale.set(1.6,0.5,1.05);o.updateMatrixWorld(true);edApi.enter(o);edApi.setMode('f')});
  for(let i=0;i<2;i++){await pg.evaluate(()=>{const n=edApi.edges().length;const a=[];for(let k=0;k<n;k++)a.push(k);edApi.selEset(a);edApi.subdivide()});await w(250)}
  const r=await pg.evaluate(()=>{
   const V=new Map();edApi.edges().forEach(e=>{V.set(e.a,e.pa);V.set(e.b,e.pb)});
   const fl=edApi.faceLoops(),fs=edApi.faces();let yT=-1e9;V.forEach(p=>{if(p[1]>yT)yT=p[1]});
   const top=[];fl.forEach((l,i)=>{const f=fs[i];if(!f||f.n[1]<=0.5)return;
    const ps=l.map(vi=>V.get(vi)).filter(Boolean);if(!ps.length)return;
    if(ps.every(p=>Math.abs(p[1]-yT)<1e-3)){let ar=0;for(let k=0;k<ps.length;k++){const A=ps[k],B=ps[(k+1)%ps.length];ar+=(A[0]*B[2]-B[0]*A[2])/2}top.push({n:ps.length,ar:+Math.abs(ar).toFixed(4)})}});
   return {yT:+yT.toFixed(4),F:edApi.state().F,topCount:top.length,byN:top.reduce((a,x)=>(a[x.n]=(a[x.n]||0)+1,a),{}),area:+top.reduce((a,x)=>a+x.ar,0).toFixed(4),faces:top.slice(0,20)};
  });
  console.log('FLAG '+FLAG+' '+JSON.stringify(r));
  await pg.close();
 }
 await b.close();
})();
