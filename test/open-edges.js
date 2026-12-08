const p=require('puppeteer-core');const w=ms=>new Promise(r=>setTimeout(r,ms));
const URL=process.env.PGURL||'http://127.0.0.1:8985/ready-room-v2.html?vm=1';
const SEG=process.env.SEG||2;
const PROBE=`(()=>{const it=items[items.length-1];let m=null;it.traverse(x=>{if(!m&&x.isMesh&&!x.userData.shadow)m=x});
 m.updateMatrixWorld(true);
 const g=m.geometry,P=g.attributes.position.array,I=g.index?Array.from(g.index.array):null;
 const n=(I?I.length:P.length/3)/3;const V=i=>[P[i*3],P[i*3+1],P[i*3+2]];
 const K=i=>[0,1,2].map(k=>Math.round(P[i*3+k]*1e6)+0).join(',');
 const wid=new Map(),W=i=>{const k=K(i);if(!wid.has(k))wid.set(k,wid.size);return wid.get(k)};
 const em=new Map();
 for(let t=0;t<n;t++){const ids=[0,1,2].map(k=>I?I[t*3+k]:t*3+k);const w3=ids.map(W);
  for(let k=0;k<3;k++){const x=w3[k],y=w3[(k+1)%3];const kk=Math.min(x,y)+'_'+Math.max(x,y);
   const r=em.get(kk)||{c:0,t:[]};r.c++;r.t.push(t);em.set(kk,r)}}
 const T=t=>{const ids=[0,1,2].map(k=>I?I[t*3+k]:t*3+k);return ids.map(i=>V(i))};
 const key=q=>q.map(v=>Math.round(v*1e4)).join(',');
 const srcOf=(tr)=>{const ks=tr.map(key).sort().join('|');const hit=(window.__tri||[]).find(x=>x.p.map(key).sort().join('|')===ks);return hit?hit.s:'?'};
 const out=[];
 em.forEach((r,kk)=>{if(r.c!==1)return;const tr=T(r.t[0]);
  out.push({src:srcOf(tr),v:tr.map(q=>q.map(x=>+x.toFixed(3)))})});
 return {open:out.length,list:out.slice(0,20),triCount:(window.__tri||[]).length}})()`;
(async()=>{
const b=await p.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader']});
const pg=await b.newPage();await pg.setViewport({width:800,height:800});
await pg.goto(URL,{waitUntil:'domcontentloaded'});
await pg.waitForFunction(()=>typeof items!=='undefined'&&typeof edApi!=='undefined',{timeout:25000});await w(2200);
await pg.evaluate(()=>{window.alert=()=>{}});
await pg.evaluate('window.BEVEL_VM=1;window.BEVEL_SEG='+SEG+';');
await pg.evaluate(()=>{const c=document.getElementById('cat'),a=document.getElementById('add');c.value='s:أسطوانة';a.click()});await w(1500);
await pg.evaluate(`(()=>{const it=items[items.length-1];edApi.enter(it);
 const sc=edApi.screen(),E=edApi.edges();let y0=1e9,y1=-1e9;sc.forEach(q=>{if(q[1]<y0)y0=q[1];if(q[1]>y1)y1=q[1]});
 const h=y1-y0;const sel=[];E.forEach((e,i)=>{const a=sc[e.a],c=sc[e.b];if(!a||!c)return;
  const dx=Math.abs(a[0]-c[0]),dy=Math.abs(a[1]-c[1]);if(dy<4&&(Math.abs(a[1]-y0)<h*0.08||Math.abs(a[1]-y1)<h*0.08))sel.push(i)});
 edApi.setMode('e');edApi.selEset(sel.slice(0,7));edApi.bevel();})()`);await w(800);
const r=await pg.evaluate(PROBE);
console.log(JSON.stringify(r).slice(0,2400));
await pg.close();await b.close()})()
