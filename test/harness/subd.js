const {open,mkCube,drop,w}=require('/tmp/pt/boot.js');
const PORT=+(process.argv[2]||9097);
(async()=>{
 const {b,pg}=await open(PORT);
 const runCase=async(tag,nf,cuts,flag)=>{
  await mkCube(pg,'f');
  const sel=await pg.evaluate((nf2,cu,fl)=>{
   window.SUBD_CUTS=cu;if(fl===null)delete window.SUBD_CELLS;else window.SUBD_CELLS=fl;
   const fs=edApi.faces();const pick=[];const want=[[0,1,0],[1,0,0]];
   want.slice(0,nf2).forEach(w2=>{const i=fs.findIndex(f=>Math.abs(f.n[0]-w2[0])<0.01&&Math.abs(f.n[1]-w2[1])<0.01&&Math.abs(f.n[2]-w2[2])<0.01);
    if(i>=0&&pick.indexOf(i)<0)pick.push(i)});
   edApi.selFset(pick);return pick;},nf,cuts,flag);
  const r=await pg.evaluate(()=>edApi.subdivide());
  await w(350);
  const f=await pg.evaluate(()=>window.__f());
  const c=await pg.evaluate(()=>window.__c());
  console.log('SUBD '+tag+' sel='+JSON.stringify(sel)+' ret='+r+' FACE '+JSON.stringify(f)+' CAGE '+JSON.stringify(c));
  await drop(pg);
 };
 const flag=process.argv[3]===undefined?null:(+process.argv[3]);
 await runCase('one_face_1cut',1,1,flag);
 await runCase('one_face_2cuts',1,2,flag);
 await runCase('two_faces_1cut',2,1,flag);
 await b.close();
})();
