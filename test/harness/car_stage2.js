const p=require('/tmp/pt/node_modules/puppeteer-core');
const w=ms=>new Promise(r=>setTimeout(r,ms));
const W=+(process.argv[2]||0), CL=+(process.argv[3]||0), SEG=+(process.argv[4]||1), PORT=+(process.argv[5]||9097), FLAG=+(process.argv[6]||0);
(async()=>{
 const b=await p.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader']});
 const pg=await b.newPage();await pg.setViewport({width:420,height:900,deviceScaleFactor:1});
 pg.on('pageerror',e=>console.log('PAGEERR',e.message.slice(0,200)));
 await pg.goto('http://127.0.0.1:'+PORT+'/ready-room-v2.html',{waitUntil:'domcontentloaded'});
 await pg.waitForFunction(()=>typeof edApi!=='undefined',{timeout:20000}).catch(()=>{});
 await w(2500);
 await pg.evaluate((f)=>{window.alert=m=>{window.__alert=String(m)};window.OSH_FACES=f;
  window.__pos=()=>{const S=new Set();window.__car.traverse(x=>{if(x.isMesh&&!x.userData.shadow&&x.geometry){const P=x.geometry.attributes.position;for(let i=0;i<P.count;i++)S.add(Math.round(P.getX(i)*1e4)+','+Math.round(P.getY(i)*1e4)+','+Math.round(P.getZ(i)*1e4))}});return [...S].sort()};
  window.__sig=()=>{
   const ms=[];window.__car.traverse(x=>{if(x.isMesh&&!x.userData.shadow&&x.geometry)ms.push(x)});
   const S=new Set();
   ms.forEach(m=>{const P=m.geometry.attributes.position;for(let i=0;i<P.count;i++)
    S.add(Math.round(P.getX(i)*1e4)+','+Math.round(P.getY(i)*1e4)+','+Math.round(P.getZ(i)*1e4))});
   const arr=[...S].sort();let h=0;for(let i=0;i<arr.length;i++){for(let k=0;k<arr[i].length;k++){h=(h*31+arr[i].charCodeAt(k))|0}}
   return {distinctPts:arr.length,hash:h};
  };},FLAG);
 await pg.evaluate(()=>{window.addShape('مكعب')});await w(500);
 await pg.evaluate(()=>{const bs=[...document.querySelectorAll('button,div')].filter(e=>e.textContent.trim()==='تم'&&e.offsetParent);if(bs.length)bs[bs.length-1].click()});await w(300);
 await pg.evaluate(()=>{window.__car=items[items.length-1];const o=__car;o.scale.set(1.6,0.5,1.05);o.updateMatrixWorld(true);edApi.enter(o);edApi.setMode('f')});
 const selAllF=async()=>pg.evaluate(()=>{const n=edApi.state().F;const a=[];for(let i=0;i<n;i++)a.push(i);return edApi.selFset(a)});
 const selAllE=async()=>pg.evaluate(()=>{const n=edApi.edges().length;const a=[];for(let i=0;i<n;i++)a.push(i);return edApi.selEset(a)});
 const OUT=[];
 const dump=async tag=>{const st=await pg.evaluate(()=>({...edApi.state()}));const sg=await pg.evaluate(()=>window.__sig());
  const ps=await pg.evaluate(()=>window.__pos());
  OUT.push({stage:tag,pts:ps});
  console.log(tag+' '+JSON.stringify({V:st.V,E:st.E,F:st.F,T:st.T,sel:st.f,pts:sg.distinctPts,hash:sg.hash}));};
 // select the band by the face's own points: every vertex of the face at or above the plane, normal up
 const bandSel=async(tol)=>pg.evaluate(t=>{
  const V=new Map();edApi.edges().forEach(e=>{V.set(e.a,e.pa);V.set(e.b,e.pb)});
  const fl=edApi.faceLoops();const fs=edApi.faces();
  let yT=-1e9;V.forEach(p=>{if(p[1]>yT)yT=p[1]});
  const a=[];
  fl.forEach((l,i)=>{const f=fs[i];if(!f||f.n[1]<=0.5)return;
   const ps=l.map(vi=>V.get(vi)).filter(Boolean);
   if(!ps.length)return;
   if(ps.every(p=>Math.abs(p[1]-yT)<t)) a.push(i);
  });
  return edApi.selFset(a);},tol);
 await selAllE(); await pg.evaluate(()=>edApi.subdivide()); await w(300); await dump('S1');
 await selAllE(); await pg.evaluate(()=>edApi.subdivide()); await w(300); await dump('S2');
 console.log('S3SEL '+JSON.stringify(await bandSel(1e-3)));
 await pg.evaluate(()=>edApi.extrude(0.20)); await w(300); await dump('S3');
 console.log('S4SEL '+JSON.stringify(await bandSel(1e-3)));
 await pg.evaluate(()=>edApi.subdivide()); await w(300); await dump('S4');
 console.log('S6SEL '+JSON.stringify(await bandSel(1e-3)));
 await pg.evaluate(()=>edApi.extrude(0.20)); await w(300); await dump('S6');
 await pg.evaluate((wd,cl,sg)=>{window.BEVEL_CLAMP=cl;window.BEVEL_SEG=sg;if(wd>0)window.BEVEL_D=wd;
  const es=edApi.edges();const a=[];for(let i=0;i<es.length;i++)a.push(i);edApi.selEset(a);edApi.bevel(wd)},W,CL,SEG);
 await w(500); await dump('S7');
 console.log('DUSED '+JSON.stringify(await pg.evaluate(()=>({D:window.__vmD,vm:window.__vm}))));
 require('fs').writeFileSync('/tmp/pt/st-'+FLAG+'.json',JSON.stringify(OUT));
 await b.close();
})();
