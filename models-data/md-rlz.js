// ready-room realism: CC0 photo textures + normal maps (Poly Haven) per environment.
// md-t0-*.js hold diffuse JPEGs (TXT["rt#k"]), md-n0-*.js hold normal JPEGs (TXT["rn#k"]).
(function(){
"use strict";
const INFO={"woodworn":[0,63426],"yplaster":[63426,71230],"greytiles":[134656,95244],"tiles06":[229900,73542],"wplaster":[303442,102629],"parquet":[406071,94935],"wood":[501006,79703],"brick":[580709,195391],"inttiles":[776100,78598],"wtiles":[854698,82361]};
const NINFO={"woodworn":[0,55579],"yplaster":[55579,65071],"greytiles":[120650,56766],"tiles06":[177416,9124],"wplaster":[186540,77145],"parquet":[263685,18143],"wood":[281828,16647],"brick":[298475,99807],"inttiles":[398282,28415],"wtiles":[426697,78339]};
const NCH=6,NNCH=3;
// env -> floor [texId, metersPerTile, tint?], wall [texId, metersPerTile, tint?], l = light override
const MAP={
 ahwa:{f:["woodworn",2.4],w:["yplaster",2.2,0xd9bd97],l:{hemi:.85,sun:.55,az:40,el:35,hc:0xffe0b8,sc:0xffc98a}},
 market:{f:["greytiles",2.4],w:["wplaster",3,0xeef0f2],l:{hemi:1.3,sun:.8,az:35,el:65,hc:0xf2f6ff,sc:0xffffff}},
 class:{f:["wood",2.6,0xd8c39a],w:["wplaster",2.6,0xe8dec4],l:{hemi:1.1,sun:.9,az:60,el:50,hc:0xfff4e0,sc:0xfff0d0}},
 clinic:{f:["tiles06",2.2],w:["wtiles",2.4],l:{hemi:1.3,sun:.8,az:35,el:60,hc:0xffffff,sc:0xffffff}},
 rest:{f:["parquet",2.4],w:["brick",2.4,0xd89a8a],l:{hemi:.95,sun:.6,az:30,el:40,hc:0xffe8cc,sc:0xffd0a0}},
 cafe:{f:["wood",2.4],w:["brick",2.4],l:{hemi:1.05,sun:.75,az:55,el:45,hc:0xfff0dd,sc:0xffe2b8}},
 bath:{f:["inttiles",1.8],w:["wtiles",2.2],l:{hemi:1.15,sun:.6,az:35,el:60,hc:0xeaf2ff,sc:0xf0f6ff}},
 hosp_rec:{f:["tiles06",2.4],w:["wtiles",2.6],l:{hemi:1.3,sun:.8,az:35,el:60,hc:0xf5faff,sc:0xffffff}},
 hosp_ward:{f:["tiles06",2.4],w:["wtiles",2.6],l:{hemi:1.25,sun:.75,az:40,el:55,hc:0xfdf8f0,sc:0xffffff}}
};
let BUMP=1;
const blobs={},tcache={};
function getBlob(kind,pref,info,nch,cb){
 if(blobs[kind])return cb(blobs[kind]);
 window.TXT=window.TXT||{};
 let p=Promise.resolve();
 for(let k=0;k<nch;k++)p=p.then(()=>TXT[pref+k]?0:loadScript("models-data/md-"+kind+"0-"+k+".js"));
 p.then(()=>{
  const parts=[];for(let k=0;k<nch;k++)parts.push(TXT[pref+k]||"");
  const b=atob(parts.join("")),u=new Uint8Array(b.length);
  for(let j=0;j<b.length;j++)u[j]=b.charCodeAt(j);
  blobs[kind]=u.buffer;cb(u.buffer);
 }).catch(()=>{});
}
function rtTex(kind,pref,info,nch,id,srgb){
 const key=kind+":"+id;
 return new Promise(ok=>{
  if(tcache[key])return ok(tcache[key]);
  getBlob(kind,pref,info,nch,ab=>{
   const e=info[id];if(!e)return ok(null);
   const url=URL.createObjectURL(new Blob([ab.slice(e[0],e[0]+e[1])],{type:"image/jpeg"}));
   new THREE.TextureLoader().load(url,t=>{
    if(srgb)t.colorSpace=THREE.SRGBColorSpace||undefined;
    t.wrapS=t.wrapT=THREE.RepeatWrapping;
    t.anisotropy=8;
    URL.revokeObjectURL(url);
    tcache[key]=t;ok(t);
   },undefined,()=>ok(null));
  });
 });
}
const diffTex=id=>rtTex("t","rt#",INFO,NCH,id,true);
const normTex=id=>rtTex("n","rn#",NINFO,NNCH,id,false);
function faceTexSet(i,dt,nt,rx,ry,tint){
 const d=dt.clone();d.repeat.set(rx,ry);d.needsUpdate=true;
 faceTex[i]=d;faceUrl[i]=null;
 let n=null;
 if(nt){n=nt.clone();n.repeat.set(rx,ry);n.needsUpdate=true}
 if(faceMesh[i]){
  const m=mat(i);
  if(tint)m.color.setHex(tint);
  if(n){m.normalMap=n;m.normalScale.set(BUMP,BUMP)}
  faceMesh[i].material=m;
 }
}
function applyRealism(v){
 const d=MAP[v];
 if(!d||$("rshp").value!=="box")return;
 if(d.l){Object.assign(LS,d.l);applyLight()}
 const ex=exd;
 const w=+$("W").value+ex[1]+ex[3],l=+$("L").value+ex[0]+ex[2],h=+$("H").value+ex[4]+ex[5];
 Promise.all([diffTex(d.f[0]),normTex(d.f[0]),d.w?diffTex(d.w[0]):null,d.w?normTex(d.w[0]):null]).then(r=>{
  const fd=r[0],fn=r[1],wd=r[2],wn=r[3];
  if($("renv").value!==v)return; // user switched envs meanwhile
  if(fd)faceTexSet(4,fd,fn,w/d.f[1],l/d.f[1],d.f[2]);
  if(wd){
   // share one clone per wall orientation to save GPU memory
   const aD=wd.clone(),aN=wn?wn.clone():null,bD=wd.clone(),bN=wn?wn.clone():null;
   [[0,aD,aN],[2,aD,aN],[1,bD,bN],[3,bD,bN]].forEach(pair=>{
    const i=pair[0],horiz=(i===0||i===2)?w:l,rx=horiz/d.w[1],ry=h/d.w[1];
    const dd=pair[1];dd.repeat.set(rx,ry);dd.needsUpdate=true;
    faceTex[i]=dd;faceUrl[i]=null;
    const nn=pair[2];
    if(faceMesh[i]){
     const m=mat(i);
     if(d.w[2])m.color.setHex(d.w[2]);
     if(nn){nn.repeat.set(rx,ry);nn.needsUpdate=true;m.normalMap=nn;m.normalScale.set(BUMP,BUMP)}
     faceMesh[i].material=m;
    }
   });
  }
 });
}
// depth slider injected into the light panel (no html bytes needed)
try{
 const lp=$("lp");
 if(lp){
  const lab=document.createElement("label");
  lab.textContent="بروز الخامات";
  const inp=document.createElement("input");
  inp.type="range";inp.min="0";inp.max="2";inp.step=".05";inp.value="1";
  inp.style.width="100%";inp.style.padding="0";
  inp.oninput=()=>{
   BUMP=+inp.value;
   faceMesh.forEach(m=>{if(m.material&&m.material.normalMap)m.material.normalScale.set(BUMP,BUMP)});
  };
  lab.appendChild(inp);lp.appendChild(lab);
 }
 sun.shadow.radius=3;
}catch(e){}
const re=$("renv"),prev=re.onchange;
re.onchange=e=>{prev(e);applyRealism(e.target.value)};
})();
