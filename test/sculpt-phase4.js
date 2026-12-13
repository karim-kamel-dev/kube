// Phase 4 harness: layers, dynamic detail, multires levels, on the real page.
//
//   cd /tmp/kube && python3 -m http.server 8000 --bind 127.0.0.1 &
//   node test/sculpt-phase4.js
//
// Headless Chrome with swiftshader, 360x800. It prints one JSON blob: the numbers phase 4 was accepted
// on (layer counts after each stack operation and after each undo, vertex growth with dynamic detail on
// and off, the level ratio and the shape kept across a level change, and the save round trip).
// The puppeteer-core and Chrome paths below are this machine's; change them for another.
const puppeteer=require("/tmp/kube/node_modules/puppeteer-core");
(async()=>{
  const b=await puppeteer.launch({executablePath:"/usr/bin/google-chrome",headless:"new",
    args:["--no-sandbox","--use-gl=swiftshader","--enable-unsafe-swiftshader","--disable-dev-shm-usage","--window-size=360,800"]});
  const p=await b.newPage();
  await p.setViewport({width:360,height:800,deviceScaleFactor:2});
  const errs=[];p.on("pageerror",e=>errs.push(String(e.message)));p.on("console",m=>{if(m.type()==="error")errs.push(m.text())});
  await p.goto("http://localhost:8000/ready-room-v2.html",{waitUntil:"load",timeout:90000});
  await p.waitForFunction("window.Scl&&window.kuT",{timeout:90000});
  await new Promise(r=>setTimeout(r,3000));
  await p.evaluate(()=>{try{window.kuT.set("ar")}catch(e){}});
  await p.click("#sclbtn");
  await new Promise(r=>setTimeout(r,400));
  const res=await p.evaluate(async()=>{
    const out={};
    const S=window.Scl;
    const o=window.opsItems().find(x=>x.userData&&x.userData.sculpt);
    window.opsItems().forEach(x=>{if(x!==o)x.visible=false});
    o.position.y=0.55;
    try{window.setView(0.5,0.06,5.2,false)}catch(e){}
    await new Promise(r=>setTimeout(r,300));
    try{opsApi.commit()}catch(e){}
    const scl=()=>o.userData.scl;
    const G=()=>{let g=null;o.traverse(c=>{if(!g&&c.isMesh&&c.geometry.attributes.color)g=c.geometry});return g};
    const P=()=>G().attributes.position.array;
    const V=()=>P().length/3;
    const dev=(snap)=>{const a=P();let m=0,s=0;for(let i=0;i<a.length;i+=3){
      const d=Math.hypot(a[i]-(snap?snap[i]:0),a[i+1]-(snap?snap[i+1]:0),a[i+2]-(snap?snap[i+2]:0));if(d>m)m=d;s+=d}
      return {max:+m.toFixed(4),mean:+(s/(a.length/3)).toFixed(5)}};
    const radiusDev=()=>{const a=P();let m=0;for(let i=0;i<a.length;i+=3){
      const r=Math.hypot(a[i],a[i+1],a[i+2]);m=Math.max(m,Math.abs(r-1))}return +m.toFixed(4)};
    const coarse=(n,ref)=>{const a=P();let m=0;for(let i=0;i<Math.min(n,a.length,ref.length);i++)m=Math.max(m,Math.abs(a[i]-ref[i]));return +m.toFixed(5)};
    const snap=()=>Float32Array.from(P());
    const same=(a)=>{const b2=P();if(a.length!==b2.length)return false;let m=0;
      for(let i=0;i<a.length;i++)m=Math.max(m,Math.abs(a[i]-b2[i]));return +m.toFixed(6)};

    out.start={V:V(),depth:opsApi.depth()};
    const v0=V();

    /* ---- layers ---- */
    const s1=snap();
    for(let k=-5;k<=5;k++)S.dab(o,[0.0,0.25,0.95],0.2,1,"draw",null);
    S.sclStrokeEnd(o);
    const devA=dev(s1);
    out.strokeA={dev:devA,max:+devA.max.toFixed(4),depth:opsApi.depth(),layers:scl().layers.length};
    S.layerAdd(o);
    out.afterAdd={layers:scl().layers.length,act:scl().act,depth:opsApi.depth()};
    const s2=snap();
    for(let k=-4;k<=4;k++)S.dab(o,[-0.45,0.25,0.8],0.2,1,"clay",null);
    S.sclStrokeEnd(o);
    const s3=snap();
    out.strokeB={dev:dev(s2)};
    S.layerVis(o,1);
    out.hideTop={devFromFull:same(s3),radiusDev:radiusDev(),layers:scl().layers.length};
    S.layerVis(o,1);
    out.showTop={devFromFull:same(s3)};
    S.layerMerge(o,1);
    out.mergeDown={layers:scl().layers.length,devFromFull:same(s3)};
    S.layerBake(o);
    out.bake={layers:scl().layers.length,name:scl().layers[0].n,devFromFull:same(s3)};
    opsApi.undo();
    out.undoBake={layers:scl().layers.length,devFromFull:same(s3)};
    opsApi.undo();
    out.undoMerge={layers:scl().layers.length};
    opsApi.undo();
    out.undoHide={layers:scl().layers.length,devFromFull:same(s3)};
    // back to the merged single-layer state for the rest of the run
    opsApi.redo();opsApi.redo();

    /* ---- dynamic detail ---- */
    const vBefore=V();
    S.state().dyn=1;S.state().detail=1;S.state().radius=18;
    for(let k=0;k<6;k++)S.dab(o,[0.3,0.5,0.8],0.06,1,"draw",null);
    S.sclStrokeEnd(o);
    out.dyn={on:{before:vBefore,after:V(),grew:V()-vBefore}};
    const vAfter=V();
    S.state().dyn=0;
    for(let k=0;k<6;k++)S.dab(o,[-0.3,0.6,0.7],0.06,1,"draw",null);
    S.sclStrokeEnd(o);
    out.dyn.off={before:vAfter,after:V(),grew:V()-vAfter};
    S.state().dyn=1;S.state().radius=46;

    /* ---- multires ---- */
    S.state().dyn=0;
    S.layerBake(o);
    const vL0=V();
    const rL0=radiusDev();
    const posL0=snap();
    S.mrUp(o);
    const vL1=V();
    const rL1=radiusDev();
    const shapeKept=coarse(vL0*3,posL0);
    // sculpt at level 2, then go down and back up
    for(let k=-4;k<=4;k++)S.dab(o,[0.0,0.1,0.98],0.16,1,"draw",null);
    S.sclStrokeEnd(o);
    const rSculpt=radiusDev();
    const posL2=snap();
    S.mrDown(o);
    const vBack=V(),rBack=radiusDev();
    const downKept=coarse(vL0*3,posL0);
    S.mrUp(o);
    const vUp2=V(),rUp2=radiusDev();
    const detailBack=coarse(vUp2*3,posL2);
    out.multires={vL0,rL0,vL1,rL1,ratio:+(vL1/vL0).toFixed(2),shapeKept,vBack,vUp2,rSculpt,rBack,rUp2,
      downKept,detailBack,depth:opsApi.depth()};
    opsApi.undo();
    out.undoLevel={V:V(),r:radiusDev(),expect:vL0};
    opsApi.redo();
    out.redoLevel={V:V(),r:radiusDev(),expect:vL1};
    // levels + dynamic detail above level 0: the levels give way, with a notice
    S.state().dyn=1;
    for(let k=0;k<4;k++)S.dab(o,[0.25,0.35,0.9],0.05,1,"draw",null);
    S.sclStrokeEnd(o);
    out.dynAboveLevel={mr:!!scl().mr,V:V()};
    S.state().dyn=0;

    /* ---- save round trip with layers + levels ---- */
    const d=window.sceneData();
    const it=d.items.find(i=>i.scl);
    out.save={hasScl:!!it,layers:it&&it.scl.layers.length,hasMr:!!(it&&it.scl.mr),
      mrCur:it&&it.scl.mr?it.scl.mr.cur:null,mrLevels:it&&it.scl.mr?it.scl.mr.d.length+1:null,
      bytes:it?JSON.stringify(it.scl.mr||{}).length:0};
    const posBefore=snap();
    const o2=window.sclLoad(Object.assign({},it,{n:"نسخة"}));
    if(o2){window.kkFurn().add(o2);window.opsApi&&opsApi.resync()}
    const g2=(()=>{let g=null;o2&&o2.traverse(c=>{if(!g&&c.isMesh&&c.geometry.attributes.color)g=c.geometry});return g})();
    const a2=g2?g2.attributes.position.array:new Float32Array(0);
    let dm=0;for(let i=0;i<a2.length;i++)dm=Math.max(dm,Math.abs(a2[i]-posBefore[i]));
    out.reload={V:a2.length/3,expect:V(),mrCur:o2&&o2.userData.scl.mr?o2.userData.scl.mr.cur:null,
      layers:o2?o2.userData.scl.layers.length:0,samePos:+dm.toFixed(6)};
    if(o2){try{window.kkFurn().remove(o2)}catch(e){}}
    out.end={V:V(),layers:scl().layers.length,depth:opsApi.depth()};
    return out;
  });
  await new Promise(r=>setTimeout(r,400));
  // show the two sheets for the screenshot
  await p.evaluate(()=>{const b2=document.getElementById("sclbtn");if(b2)b2.click();
    const bs=[...document.querySelectorAll("#sclp button")].find(x=>x.textContent==="طبقات");if(bs)bs.click()});
  await new Promise(r=>setTimeout(r,600));
  await p.screenshot({path:"/downloads/phase4-layers-360.png"});
  await p.evaluate(()=>{const bs=[...document.querySelectorAll("#sclp button")].find(x=>x.textContent==="تفاصيل");if(bs)bs.click();
    const l=document.getElementById("scllay");if(l)l.style.setProperty("display","none","important")});
  await new Promise(r=>setTimeout(r,600));
  await p.screenshot({path:"/downloads/phase4-detail-360.png"});
  console.log(JSON.stringify({res,errs:errs.slice(0,6)},null,2));
  await b.close();
})().catch(e=>{console.error("FAILED",e);process.exit(1)});
