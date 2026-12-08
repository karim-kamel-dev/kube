// coverage probe for the cabin roof plane: builds the car, measures the top plane, bevels all
// edges, measures again. Reports triangle count, the sum of triangle areas, the union area (grid),
// and a grid histogram of how many times each cell of the plane is covered. Also dumps the
// rebuilt-face rings (window.__ring) for the faces lying in that plane.
//   node srv.js 9097 /tmp/kk &
//   node rim_probe.js 9097 car012 0.12 1 0 [yTarget]
const p=require('/tmp/pt/node_modules/puppeteer-core');const fs=require('fs');
const w=ms=>new Promise(r=>setTimeout(r,ms));
const PORT=+(process.argv[2]||9097), NAME=process.argv[3]||'car012';
const WD=+(process.argv[4]||0.12), SG=+(process.argv[5]||1), CL=+(process.argv[6]||0);
const YT=process.argv[7]?+process.argv[7]:null;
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
 const pg=await b.newPage();await pg.setViewport({width:420,height:900});
 pg.on('pageerror',e=>console.log('PAGEERR',e.message.slice(0,200)));
 await pg.goto('http://127.0.0.1:'+PORT+'/ready-room-v2.html',{waitUntil:'domcontentloaded'});
 await pg.waitForFunction(()=>typeof edApi!=='undefined',{timeout:20000}).catch(()=>{});
 await w(2500);
 await pg.evaluate(()=>{window.alert=m=>{window.__alert=String(m)};window.BEVEL_DBG_RING=1;window.WELD_DBG=1});
 await pg.evaluate(()=>{
  window.__measure=(YT)=>{
   const obj=edApi.cur();const MS=[];obj.updateMatrixWorld(true);
   obj.traverse(o=>{if(o.isMesh&&o.geometry&&o.geometry.attributes.position)MS.push(o)});
   const tv=new THREE.Vector3();let yT=YT;
   if(yT===null||yT===undefined){yT=-1e9;MS.forEach(m=>{m.updateMatrixWorld(true,false);const pos=m.geometry.attributes.position;
    for(let i=0;i<pos.count;i++){tv.fromBufferAttribute(pos,i).applyMatrix4(m.matrixWorld);if(tv.y>yT)yT=tv.y}})}
   const tris=[];
   MS.forEach(m=>{m.updateMatrixWorld(true,false);const g=m.geometry,pos=g.attributes.position;if(!pos)return;
    const idx=g.index?Array.from(g.index.array):[...Array(pos.count).keys()];
    for(let i=0;i+2<idx.length;i+=3){
     const P=[0,1,2].map(k=>{tv.fromBufferAttribute(pos,idx[i+k]).applyMatrix4(m.matrixWorld);return [tv.x,tv.y,tv.z]});
     if(Math.abs(P[0][1]-yT)<2e-3&&Math.abs(P[1][1]-yT)<2e-3&&Math.abs(P[2][1]-yT)<2e-3)tris.push(P)}});
   const A=P=>{const u=[P[1][0]-P[0][0],P[1][2]-P[0][2]],v=[P[2][0]-P[0][0],P[2][2]-P[0][2]];return Math.abs(u[0]*v[1]-u[1]*v[0])/2};
   let areaSum=0;const mn=[1e9,1e9],mx=[-1e9,-1e9];
   tris.forEach(P=>{areaSum+=A(P);P.forEach(q=>{if(q[0]<mn[0])mn[0]=q[0];if(q[0]>mx[0])mx[0]=q[0];if(q[2]<mn[1])mn[1]=q[2];if(q[2]>mx[1])mx[1]=q[2]})});
   const N=200,dx=(mx[0]-mn[0])||1,dz=(mx[1]-mn[1])||1,cov=new Int32Array(N*N);
   tris.forEach(P=>{
    const ax=P[0][0],az=P[0][2],bx=P[1][0],bz=P[1][2],cx=P[2][0],cz=P[2][2];
    const steps=Math.max(2,Math.ceil(Math.max(Math.abs(bx-ax),Math.abs(bz-az),Math.abs(cx-ax),Math.abs(cz-az))/Math.min(dx,dz)*N));
    const seen=new Set();
    for(let i=0;i<=steps;i++)for(let j=0;j<=steps-i;j++){
     const u=i/steps,v2=j/steps,ww=1-u-v2;
     const x=ax*ww+bx*u+cx*v2,z=az*ww+bz*u+cz*v2;
     const gi=Math.min(N-1,Math.max(0,Math.floor((x-mn[0])/dx*N))),gj=Math.min(N-1,Math.max(0,Math.floor((z-mn[1])/dz*N)));
     const key=gi*N+gj;if(seen.has(key))continue;seen.add(key);cov[key]++}});
   const hist={};let covered=0;
   for(let i=0;i<N*N;i++){const c=cov[i];if(c>0){covered++;hist[c]=(hist[c]||0)+1}}
   return {yT:+yT.toFixed(4),meshes:MS.length,tris:tris.length,areaSum:+areaSum.toFixed(4),
    unionApprox:+(covered*(dx/N)*(dz/N)).toFixed(4),hist,
    bbox:[mn[0],mx[0],mn[1],mx[1]].map(v=>+v.toFixed(4))};
  };
  // the face layer's own view of the plane: loops whose every vertex sits at yT
  window.__planeFaces=(yT)=>{
   const fl=edApi.faceLoops(),fs=edApi.faces();const out=[];
   fl.forEach((l,i)=>{const f=fs[i];if(!f||!l||l.length<3)return;
    if(Math.abs(f.n[1])<0.99)return;
    const V=new Map();edApi.edges().forEach(e=>{V.set(e.a,e.pa);V.set(e.b,e.pb)});
    const P=l.map(vi=>V.get(vi)).filter(Boolean);
    if(P.length!==l.length)return;
    if(!P.every(q=>Math.abs(q[1]-yT)<2e-3))return;
    let a=0;for(let k=0;k<P.length;k++){const u=P[k],v2=P[(k+1)%P.length];a+=u[0]*v2[2]-v2[0]*u[2]}
    out.push({fi:i,loop:l.length,area:+(a/2).toFixed(4)});
   });
   return out;
  };
 });
 await CAR(pg);
 const pre=await pg.evaluate(()=>{const es=edApi.edges();let open=0,over=0;es.forEach(e=>{if(e.t===1)open++;else if(e.t>2)over++});
  const m=__measure(null);return {state:edApi.state(),open,over,m,faces:__planeFaces(m.yT)}});
 console.log('PRE '+JSON.stringify({state:pre.state,open:pre.open,over:pre.over,plane:{yT:pre.m.yT,tris:pre.m.tris,areaSum:pre.m.areaSum,union:pre.m.unionApprox,hist:pre.m.hist},faces:pre.faces}));
 await pg.evaluate((wd,cl,sg)=>{window.BEVEL_CLAMP=cl;window.BEVEL_SEG=sg;window.BEVEL_D=wd;
  const es=edApi.edges();const a=[];for(let i=0;i<es.length;i++)a.push(i);edApi.selEset(a);edApi.bevel()},WD,CL,SG);
 await w(1200);
 const r=await pg.evaluate((YT)=>{
  const es=edApi.edges();let open=0,over=0;const oe=[];
  es.forEach(e=>{if(e.t===1){open++;if(oe.length<60)oe.push([e.pa,e.pb])}else if(e.t>2)over++});
  const st=edApi.state();
  const wl=window.__weld?{sp:window.__weldSplitPts,dbg:window.__weld.dbg,count:window.__weld.count,touched:window.__weld.touched,before:window.__weld.before,after:window.__weld.after,diagNew:window.__weld.diagNew,diagReused:window.__weld.diagReused,fanTris:window.__weld.fanTris}:null;
  const m=__measure(YT);
  const ring=(window.__ring||[]).filter(o=>Math.abs(o.n[1])>0.99&&o.n[0]===0&&o.n[2]===0).map(o=>({fi:o.fi,tris:o.tris,n:o.n,loops:o.loops,pts:o.pts}));
  const rf=(window.__ring||[]).filter(o=>Math.abs(o.n[1])>0.99&&o.n[0]===0&&o.n[2]===0).map(o=>{
   const pts=[].concat.apply([],o.pts.map(x=>x.q));let a=0;
   for(let k=0;k<pts.length;k++){const u=pts[k],v2=pts[(k+1)%pts.length];a+=u[0]*v2[2]-v2[0]*u[2]}
   return {fi:o.fi,ringpts:pts.length,ringArea:+(a/2).toFixed(4)}});
  return {yT:m.yT,state:st,open,over,oe,weld:wl,plane:m,ringFaces:ring.length,rf,ring};
 },YT);
 console.log('RESULT '+JSON.stringify({name:NAME,wd:WD,sg:SG,cl:CL,yT:r.yT,state:r.state,open:r.open,over:r.over,oe:r.oe,weld:r.weld,plane:r.plane,ringFaces:r.ringFaces,rf:r.rf}));
 fs.writeFileSync('/tmp/pt/rim-'+NAME+'.json',JSON.stringify(r,null,1));
 await b.close();
})().catch(e=>{console.log('ERR '+e.message);process.exit(1)});
