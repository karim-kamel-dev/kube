const p=require('/tmp/pt/node_modules/puppeteer-core');
const w=ms=>new Promise(r=>setTimeout(r,ms));
const PORT=+(process.argv[2]||9093);
const SHAPES=(process.argv[3]||'مكعب').split(',');
const OPS=(process.argv[4]||'plain,inset,extrude,subd,bevel').split(',');
const STATS=`(()=>{
 const st=edApi.state(),es=edApi.edges(),fl=edApi.faceLoops();
 let open=0,nonman=0;es.forEach(e=>{if(e.t===1)open++;if(e.t>2)nonman++});
 const sz={};fl.forEach(l=>{const n=l.length;sz[n]=(sz[n]||0)+1});
 return {V:st.V,T:st.T,F:st.F,sizes:sz,open,nonman};
})()`;
const HASH=`(()=>{let m=null;window.__o.traverse(x=>{if(!m&&x.isMesh&&!x.userData.shadow)m=x});
 const g=m.geometry,P=g.attributes.position.array,I=g.index?g.index.array:null;
 let hp=0,hi=0;for(let i=0;i<P.length;i++)hp=(hp*31+Math.round(P[i]*1e5))|0;
 if(I)for(let i=0;i<I.length;i++)hi=(hi*31+I[i])|0;
 return {pos:P.length/3,idx:I?I.length/3:0,hp,hi,uv:!!g.attributes.uv}})()`;
(async()=>{
const b=await p.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader']});
const open=async()=>{const pg=await b.newPage();await pg.setViewport({width:420,height:820});
 pg.on('pageerror',e=>console.log('PAGEERR',e.message.slice(0,160)));
 await pg.goto('http://127.0.0.1:'+PORT+'/ready-room-v2.html',{waitUntil:'domcontentloaded'});
 await pg.waitForFunction(()=>typeof edApi!=='undefined',{timeout:25000}).catch(()=>console.log('boot-timeout'));
 await w(2500);await pg.evaluate(()=>{window.alert=m=>{window.__alert=String(m)}});return pg};
const run=async(pg,shape,flag,ops)=>{
 await pg.evaluate((s)=>{window.addShape(s)},shape);await w(500);
 await pg.evaluate((f)=>{if(f===2)delete window.OSH_FACES;else window.OSH_FACES=f;const o=items[items.length-1];window.__o=o;o.updateMatrixWorld(true);edApi.enter(o);edApi.setMode('f')},flag);
 await w(300);
 const before=await pg.evaluate(STATS);
 for(const op of ops){await pg.evaluate((src)=>{eval(src)},op);await w(400)}
 const after=await pg.evaluate(STATS);
 const geo=await pg.evaluate(HASH);
 await pg.evaluate(()=>{try{edApi.exit()}catch(e){};const o=window.__o;o.parent&&o.parent.remove(o);const i=items.indexOf(o);if(i>=0)items.splice(i,1)});
 await w(150);
 return {before,after,geo};
};
const INSET="const fs=edApi.faces();edApi.selFset([0]);edApi.inset(0.2)";
const EXTR="const fs=edApi.faces();edApi.selFset([0]);edApi.extrude(0.2)";
const SUBD="const fs=edApi.faces();edApi.selFset(fs.map((x,i)=>i));edApi.subdivide()";
const BEV="const es=edApi.edges();const a=[];for(let i=0;i<es.length;i++)a.push(i);edApi.selEset(a);window.BEVEL_D=0.15;window.BEVEL_SEG=2;edApi.bevel();edApi.selEset([])";
const pg=await open();
const out={};
for(const s of SHAPES){
 for(const [tag,ops] of [['plain',[]],['inset',[INSET]],['extrude',[EXTR]],['subd',[SUBD]],['bevel',[BEV]]]){
  if(!OPS.includes(tag))continue;
  const off=await run(pg,s,0,ops),on=await run(pg,s,2,ops);
  const sameGeo=off.geo.hp===on.geo.hp&&off.geo.hi===on.geo.hi&&off.geo.pos===on.geo.pos&&off.geo.idx===on.geo.idx;
  (out[s]=out[s]||[]).push({op:tag,off:{F:off.after.F,sz:off.after.sizes,T:off.after.T},on:{F:on.after.F,sz:on.after.sizes,T:on.after.T},sameGeo,offOpen:off.after.open,onOpen:on.after.open,offNm:off.after.nonman,onNm:on.after.nonman});
 }
}
console.log(JSON.stringify(out,null,1));
await b.close();
})();
