// Bevel test harness. Runs the edit-mode bevel on the primitives the app builds and prints the mesh
// numbers the spec asks for (8.1): welded verts, Euler, open edges, non-manifold, degenerate, volume,
// winding, and t_junctions (a vertex sitting on the interior of an edge it is not an endpoint of -
// the class a visible crack shows up as while every edge is still paired).
//
// winding_ok pairs every shared edge: two triangles that traverse the same edge the same way round
// disagree. flipped counts triangles whose normal fights the smooth normal at their own vertices -
// the check that stays valid on a non-planar patch (a beveled corner is one). A per-triangle normal
// compared against the direction from the mesh centroid is NOT valid there: on a non-planar cap the
// triangles sit nearly perpendicular to that direction and read as inward while being wound
// correctly, so that test is not used here.
//
//   node srv.js 8985 &                      # serve the repo root
//   VM=1 SEG=4 PGURL='http://127.0.0.1:8985/ready-room-v2.html?vm=1' node test/bevel-harness.js
//   VM=1 SEG=4 node test/bevel-harness.js cube_all12   # one case
// SEG/PROF/D set window.BEVEL_SEG/BEVEL_PROF/BEVEL_D before the bevel runs.

const p=require('puppeteer-core');const fs=require('fs');const w=ms=>new Promise(r=>setTimeout(r,ms));
const URL=process.env.PGURL||'http://127.0.0.1:8985/ready-room-v2.html';
const audit=`(()=>{const it=items[items.length-1];let m=null;it.traverse(x=>{if(!m&&x.isMesh&&!x.userData.shadow)m=x});
 const g=m.geometry,P=g.attributes.position.array,I=g.index?Array.from(g.index.array):null;
 const n=(I?I.length:P.length/3)/3;const V=i=>[P[i*3],P[i*3+1],P[i*3+2]];
 const K=i=>P[i*3].toFixed(3)+','+P[i*3+1].toFixed(3)+','+P[i*3+2].toFixed(3);
 const wid=new Map(),W=i=>{const k=K(i);if(!wid.has(k))wid.set(k,wid.size);return wid.get(k)};
 const em=new Map();let zero=0,vol=0;
 for(let t=0;t<n;t++){const ids=[0,1,2].map(k=>I?I[t*3+k]:t*3+k);
  const a=V(ids[0]),b=V(ids[1]),c=V(ids[2]);
  const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
  const cr=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  if(Math.hypot(cr[0],cr[1],cr[2])/2<1e-9){zero++;continue}
  vol+=(a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6;
  const w3=ids.map(W);for(let k=0;k<3;k++){const x=w3[k],y=w3[(k+1)%3];const kk=Math.min(x,y)+'_'+Math.max(x,y);em.set(kk,(em.get(kk)||0)+1)}}
 let hole=0,nonman=0;em.forEach(c2=>{if(c2===1)hole++;if(c2>2)nonman++});
 const used=[...new Set(I||[])];let fold=0;
 for(let t=0;t<n;t++){const ids=[0,1,2].map(k=>I?I[t*3+k]:t*3+k);
  const a=V(ids[0]),b=V(ids[1]),c=V(ids[2]);
  const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
  let nr=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const L=Math.hypot(...nr);if(L<1e-12)continue;nr=nr.map(x=>x/L);
  let mx=0;for(const i of used){const q=V(i);const d=(q[0]-a[0])*nr[0]+(q[1]-a[1])*nr[1]+(q[2]-a[2])*nr[2];if(d>mx)mx=d}
  if(mx>1e-3)fold++}
 return {verts:wid.size,rawVerts:P.length/3,tris:n,zeroArea:zero,holeEdges:hole,nonManifold:nonman,folded:fold,volume:+vol.toFixed(4)}})()`;
const dumpFn=`(()=>{const it=items[items.length-1];let m=null;it.traverse(x=>{if(!m&&x.isMesh&&!x.userData.shadow)m=x});
 const g=m.geometry,mat=m.material;
 return {P:Array.from(g.attributes.position.array).map(v=>+v.toFixed(4)),U:g.attributes.uv?Array.from(g.attributes.uv.array).map(v=>+v.toFixed(4)):null,I:g.index?Array.from(g.index.array):null,G:(g.groups||[]).map(x=>[x.start,x.count,x.materialIndex]),tx:(mat.map&&mat.map.image&&mat.map.image.toDataURL)?mat.map.image.toDataURL('image/png'):null,rep:mat.map?[mat.map.repeat.x,mat.map.repeat.y]:null,rot:mat.map?mat.map.rotation:0,color:mat.color?mat.color.getHexString():null,rough:mat.roughness,metal:mat.metalness}})()`;
const save=async(pg,name)=>{const d=await pg.evaluate(dumpFn);
 fs.writeFileSync('/tmp/pt/tex/g1_'+name+'.js','window.G1='+JSON.stringify({P:d.P,U:d.U,I:d.I,G:d.G})+';');
 if(d.tx)fs.writeFileSync('/tmp/pt/tex/brick.png',Buffer.from(d.tx.split(',')[1],'base64'));
 fs.writeFileSync('/tmp/pt/tex/mat.js','window.MAT='+JSON.stringify({rep:d.rep,rot:d.rot,color:d.color,rough:d.rough,metal:d.metal})+';');};
const pickEdge=`(function(){const sc=edApi.screen(),E=edApi.edges();let bi=0,bd=1e9;
 E.forEach((e,i)=>{const mx=(sc[e.a][0]+sc[e.b][0])/2,my=(sc[e.a][1]+sc[e.b][1])/2;const d=Math.hypot(mx-180,my-400);if(d<bd){bd=d;bi=i}});return bi})()`;
const METRICS=`(()=>{const it=items[items.length-1];let m=null;it.traverse(x=>{if(!m&&x.isMesh&&!x.userData.shadow)m=x});
 const g=m.geometry,P=g.attributes.position.array,I=g.index?Array.from(g.index.array):null;
 const n=(I?I.length:P.length/3)/3;const V=i=>[P[i*3],P[i*3+1],P[i*3+2]];
 const K=i=>[0,1,2].map(k=>Math.round(P[i*3+k]*1e6)+0).join(',');
 const wid=new Map(),W=i=>{const k=K(i);if(!wid.has(k))wid.set(k,wid.size);return wid.get(k)};
 const em=new Map();let degen=0,vol=0;
 const tri=[];
 for(let t=0;t<n;t++){const ids=[0,1,2].map(k=>I?I[t*3+k]:t*3+k);const a=V(ids[0]),b=V(ids[1]),c=V(ids[2]);
  const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
  const cr=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  if(Math.hypot(cr[0],cr[1],cr[2])/2<1e-12){degen++;continue}
  vol+=(a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6;
  const w3=ids.map(W);tri.push(w3);
  for(let k=0;k<3;k++){const x=w3[k],y=w3[(k+1)%3];const kk=Math.min(x,y)+'_'+Math.max(x,y);
   const r=em.get(kk)||{c:0,dir:0};r.c++;r.dir+=(x<y)?1:-1;em.set(kk,r)}}
 let boundary=0,nonman=0,winding=true;
 em.forEach(r=>{if(r.c===1)boundary++;if(r.c>2)nonman++;if(r.c===2&&r.dir!==0)winding=false});
 const nv=wid.size;
 const euler=nv-em.size+n;
 // dup verts: same welded id used by disconnected triangles is fine; count positions closer than 1e-6
 const pos=new Map();let dup=0;
 for(let i=0;i<P.length;i+=3){const k=K(i);if(!pos.has(k))pos.set(k,0);pos.set(k,pos.get(k)+1)}
 const bnd=[];em.forEach((r,kk)=>{if(r.c===1)bnd.push(kk)});
 const rep=new Map();for(let i=0;i<P.length/3;i++){const k=K(i),w=wid.get(k);if(!rep.has(w))rep.set(w,i)}
 const bndP=bnd.slice(0,24).map(kk=>kk.split('_').map(w=>V(rep.get(+w)).map(x=>+x.toFixed(3))));
 // t-junctions: a vertex sitting on the interior of an edge it is not an endpoint of. This is the
 // class a visible crack shows up as when the counts are all clean: two pieces share points but not
 // the same edge subdivision, so the surface has a slit with every edge still paired.
 const P2=new Map();for(let i=0;i<P.length/3;i++){const w=wid.get(K(i));if(!P2.has(w))P2.set(w,V(i))}
 const ents=[...em.keys()].map(k=>k.split('_').map(Number));
 let tj=0;const tjP=[];
 for(const xy of ents){const a=P2.get(xy[0]),b=P2.get(xy[1]);if(!a||!b)continue;
  const ab=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];const L2=ab[0]*ab[0]+ab[1]*ab[1]+ab[2]*ab[2];if(L2<1e-18)continue;
  for(const zp of P2){const z=zp[0],pp=zp[1];if(z===xy[0]||z===xy[1])continue;
   const ap=[pp[0]-a[0],pp[1]-a[1],pp[2]-a[2]];const t=(ap[0]*ab[0]+ap[1]*ab[1]+ap[2]*ab[2])/L2;
   if(t<=1e-6||t>=1-1e-6)continue;
   const dx=ap[0]-ab[0]*t,dy=ap[1]-ab[1]*t,dz=ap[2]-ab[2]*t;
   if(dx*dx+dy*dy+dz*dz<1e-12){tj++;if(tjP.length<10)tjP.push([pp.map(v=>+v.toFixed(4)),[a,b].map(q=>q.map(v=>+v.toFixed(4)))])}
  }}
 // flipped: a triangle whose own normal fights the smooth (area-weighted) normal at its own three
 // vertices. Valid on a non-planar patch, unlike a centroid-direction test.
 const vn=new Map();
 for(let t=0;t<n;t++){const ids=[0,1,2].map(k=>I?I[t*3+k]:t*3+k);const a=V(ids[0]),b=V(ids[1]),c=V(ids[2]);
  const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
  const nr=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const w3=ids.map(W);
  for(const wv of w3){const r=vn.get(wv)||[0,0,0];r[0]+=nr[0];r[1]+=nr[1];r[2]+=nr[2];vn.set(wv,r)}}
 let flipped=0;
 for(let t=0;t<n;t++){const ids=[0,1,2].map(k=>I?I[t*3+k]:t*3+k);const a=V(ids[0]),b=V(ids[1]),c=V(ids[2]);
  const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
  const nr=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const L=Math.hypot(...nr);if(L<1e-12)continue;const nn=nr.map(x=>x/L);
  const sm=[0,0,0];ids.map(W).forEach(wv=>{const r=vn.get(wv)||[0,0,0];sm[0]+=r[0];sm[1]+=r[1];sm[2]+=r[2]});
  const sl=Math.hypot(...sm);if(sl<1e-12)continue;
  if((nn[0]*sm[0]+nn[1]*sm[1]+nn[2]*sm[2])/sl<-0.7)flipped++}
 return {tris:n,verts:nv,edges:em.size,bndP,t_junctions:tj,tjP,flipped,euler:+euler.toFixed(0),boundary,nonman,boundary_edges:boundary,
  degenerate:degen,volume:+vol.toFixed(4),winding_ok:winding,rawVerts:P.length/3}})()`;

(async()=>{
const b=await p.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader']});
async function fresh(prim){
 const pg=await b.newPage();await pg.setViewport({width:360,height:800,deviceScaleFactor:2,isMobile:true,hasTouch:true});
 await pg.goto(URL,{waitUntil:'domcontentloaded'});
 try{await pg.waitForFunction(()=>typeof items!=='undefined'&&typeof edApi!=='undefined'&&!!document.getElementById('add'),{timeout:13000})}catch(e){console.log('boot-timeout')}
 await w(3000);
 await pg.evaluate(()=>{window.alert=()=>{}});
 // Build the shape through the app's own builder. Setting #cat and clicking #add was a no-op: the
 // select took the value but nothing was added, so every case measured whatever was already in the
 // scene (a sofa) while its name said cube or cylinder.
 await pg.evaluate((pr)=>{const nm=String(pr).replace(/^s:/,'');window.__t=window.addShape(nm,3+Math.random()*2,3)},prim);
 await w(1300);
 await pg.evaluate(()=>{const bs=[...document.querySelectorAll('button,div')].filter(e=>e.textContent.trim()==='تم'&&e.offsetParent);if(bs.length)bs[bs.length-1].click()});
 await w(400);
 return pg}

// What each primitive must report before any bevel runs: [verts, edges, faces, tris] from
// edApi.state() on the object the metrics read (items[items.length-1]). A case whose pre-bevel
// numbers do not match is not measuring the shape its name says, so it fails loudly instead of
// printing numbers nobody can use.
const EXPECT={'s:مكعب':[8,12,6,12],'s:مستوى':[4,4,1,2],'s:شبكة مسطحة':[25,40,16,32],'s:أسطوانة':[50,72,26,96]};
let preFail=0;
async function preCounts(pg,prim){
 const st=await pg.evaluate(()=>{try{const it=items[items.length-1];window.edApi.enter(it);
  const s=window.edApi.state();return {obj:s.obj,V:s.V,E:s.E,F:s.F,T:s.T,n:items.length}}catch(e){return {err:String(e).slice(0,90)}}});
 const exp=EXPECT[prim];
 const got=[st.V,st.E,st.F,st.T];
 const ok=!exp||exp.every((v,i)=>v===got[i]);
 console.log('  pre-bevel '+prim+' '+JSON.stringify(st)+(ok?'  OK':'  FAIL expected V/E/F/T '+JSON.stringify(exp)));
 if(!ok)preFail++;
 if(!exp)console.log('  pre-bevel '+prim+': no expectation recorded yet, these are the real counts');
 return ok}

const CASES=[
 ['control_cube','s:مكعب',null],
 ['control_cyl','s:أسطوانة',null],
 ['control_plane','s:مستوى',null],
 ['control_grid','s:شبكة مسطحة',null],
 ['cube_all12','s:مكعب',`const it=items[items.length-1];edApi.enter(it);edApi.setMode('e');
   const E=edApi.edges();edApi.selEset(E.map((e,i)=>i));edApi.bevel();`],
 ['cube_1edge','s:مكعب',`const it=items[items.length-1];edApi.enter(it);edApi.setMode('e');
   const sc=edApi.screen(),E=edApi.edges();let bi=0,bd=1e9;
   E.forEach((e,i)=>{const mx=(sc[e.a][0]+sc[e.b][0])/2,my=(sc[e.a][1]+sc[e.b][1])/2;const d=Math.hypot(mx-180,my-400);if(d<bd){bd=d;bi=i}});
   edApi.selEset([bi]);edApi.bevel();`],
 ['cube_3corner','s:مكعب',`const it=items[items.length-1];edApi.enter(it);edApi.setMode('e');
   const sc=edApi.screen(),E=edApi.edges();let c0=0;for(let i=1;i<sc.length;i++)if(sc[i][1]<sc[c0][1])c0=i;
   const sel=[];E.forEach((e,i)=>{if(e.a===c0||e.b===c0)sel.push(i)});edApi.selEset(sel);edApi.bevel();`],
 ['cyl_vert7','s:أسطوانة',`const it=items[items.length-1];edApi.enter(it);
   const sc=edApi.screen(),E=edApi.edges();let y0=1e9,y1=-1e9;sc.forEach(p=>{if(p[1]<y0)y0=p[1];if(p[1]>y1)y1=p[1]});
   const h=y1-y0;const sel=[];
   E.forEach((e,i)=>{const a=sc[e.a],c=sc[e.b];if(!a||!c)return;const dx=Math.abs(a[0]-c[0]),dy=Math.abs(a[1]-c[1]);
    if(dx<6&&dy>h*0.3)sel.push(i)});
   edApi.setMode('e');edApi.selEset(sel.slice(0,7));edApi.bevel();`],
 ['cyl_rim7','s:أسطوانة',`const it=items[items.length-1];edApi.enter(it);
   const sc=edApi.screen(),E=edApi.edges();let y0=1e9,y1=-1e9;sc.forEach(p=>{if(p[1]<y0)y0=p[1];if(p[1]>y1)y1=p[1]});
   const h=y1-y0;const sel=[];
   E.forEach((e,i)=>{const a=sc[e.a],c=sc[e.b];if(!a||!c)return;const dx=Math.abs(a[0]-c[0]),dy=Math.abs(a[1]-c[1]);
    if(dy<4&&(Math.abs(a[1]-y0)<h*0.08||Math.abs(a[1]-y1)<h*0.08))sel.push(i)});
   edApi.setMode('e');edApi.selEset(sel.slice(0,7));edApi.bevel();`]
];
const out={};
const ONLY=process.argv[2]?process.argv[2].split(','):null;
for(const [name,prim,code] of CASES){if(ONLY&&!ONLY.includes(name))continue;
 const pg=await fresh(prim);
 const preOk=await preCounts(pg,prim);
 if(!preOk){console.log(name+' SKIPPED: wrong shape');out[name]={skipped:'wrong shape'};await pg.close();continue}
 if(process.env.VM)await pg.evaluate('window.BEVEL_VM=1;window.BEVEL_SEG='+(process.env.SEG||1)+';window.BEVEL_PROF='+(process.env.PROF||0.5)+';'+(process.env.D?'window.BEVEL_D='+process.env.D+';':''));
 if(code)await pg.evaluate(`(()=>{${code}})()`);
 await w(700);
 const m=await pg.evaluate(METRICS);
 try{m.vm=await pg.evaluate('window.__vm||null');m.dbg=await pg.evaluate('window.__vmdbg||null')}catch(e){}
 out[name]=m;
 console.log(name,JSON.stringify(m));
 await pg.close();
}
await b.close();
if(preFail){console.log('PRE-BEVEL FAILURES: '+preFail);process.exitCode=1}})()
