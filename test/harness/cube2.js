const {open,mkCube,drop,w}=require('/tmp/pt/boot.js');
const PORT=+(process.argv[2]||9097);
(async()=>{
 const {b,pg}=await open(PORT);
 const runCase=async(tag,width,seg,partial)=>{
  await pg.evaluate((v)=>{window.__VM=v},+(process.argv[3]||0));
  await mkCube(pg,'e');
  await pg.evaluate((w2,sg,pt)=>{window.BEVEL_SEG=sg;window.BEVEL_FACE_RING=1;window.BEVEL_D=w2;if(window.__VM)window.BEVEL_VM=1;
   const es=edApi.edges();const all=[];
   if(!pt){es.forEach((e,i)=>all.push(i))}
   else{
    // the corner with the largest x+y+z: the three edges that meet there
    let best=null,bs=-1e9;
    es.forEach(e=>{[e.pa,e.pb].forEach(q=>{const s2=q[0]+q[1]+q[2];if(s2>bs){bs=s2;best=q}})});
    const kp=q=>Math.round(q[0]*1e4)+','+Math.round(q[1]*1e4)+','+Math.round(q[2]*1e4);
    const k0=kp(best);
    es.forEach((e,i)=>{if(kp(e.pa)===k0||kp(e.pb)===k0)all.push(i)});
    window.__corner=best;
   }
   window.__seln=all.length;edApi.selEset(all);edApi.bevel(w2);},width,seg,partial);
  await w(450);
  const f=await pg.evaluate(()=>window.__f());
  const c=await pg.evaluate(()=>window.__c());
  const n=await pg.evaluate(()=>window.__seln);
  console.log('CUBE '+tag+' selE='+n+' FACE '+JSON.stringify(f)+' CAGE '+JSON.stringify(c));
  await drop(pg);
 };
 await runCase('C1_all_s1',0.15,1,false);
 await runCase('C2_all_s2',0.15,2,false);
 await runCase('C3_partial_s1',0.15,1,true);
 await runCase('C4_overlap_s1',0.45,1,false);
 await b.close();
})();
