// نماذج واقعية (Poly Haven, CC0) من models-data/pmd-*.js. مصغّرة لـ512px webp. بتتحفظ في ملف الغرفة (PM)
(function(){
const CAT=[['mid_century_lounge_chair','كرسي ميد سنشري',.85],['round_wooden_table_01','ترابيزة خشب دايرة',.75],['vintage_oil_lamp','لمبة زيت قديمة',.24],['wine_bottles_01','إزايز نبيذ',.32],['antique_ceramic_vase_01','مزهرية سيراميك',.34],['mantel_clock_01','ساعة مدفأة',.3],['wooden_bookshelf_worn','مكتبة خشب قديمة',1.9]];
window.pmCat=CAT;
const cache={};
const NCH={"antique_ceramic_vase_01": 2, "mantel_clock_01": 5, "mid_century_lounge_chair": 2, "round_wooden_table_01": 2, "vintage_oil_lamp": 2, "wine_bottles_01": 5, "wooden_bookshelf_worn": 3};function loadChunks(id){let p=Promise.resolve();for(let n=0;n<NCH[id];n++)p=p.then(()=>new Promise((ok,no)=>{const sc=document.createElement('script');sc.src='models-data/pmd-'+id+'-'+n+'.js';sc.onload=()=>ok();sc.onerror=()=>no(new Error('load '+id));document.head.appendChild(sc)}));return p.then(()=>{const b=atob(PMD[id]),u=new Uint8Array(b.length);for(let k=0;k<b.length;k++)u[k]=b.charCodeAt(k);return u.buffer})}
function load(id){if(cache[id])return cache[id];return cache[id]=loadChunks(id).then(buf=>new Promise((res,rej)=>loader.parse(buf,'',g=>res(g.scene),rej)))}
window.addPM=async function(id,x=0,z=0,r=0,s=1,y=0){const c=CAT.find(k=>k[0]===id);if(!c)return null;const sc=await load(id);const o=sc.clone(true);
 o.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}});
 const bb=new THREE.Box3().setFromObject(o),sz=bb.getSize(new THREE.Vector3());const k=+c[2]/(sz.y||1);o.scale.multiplyScalar(k);o.updateMatrixWorld(true);
 const b2=new THREE.Box3().setFromObject(o);o.position.y-=b2.min.y;o.position.x-=(b2.min.x+b2.max.x)/2;o.position.z-=(b2.min.z+b2.max.z)/2;
 const G=new THREE.Group();G.add(o);G.userData={name:'🏺 '+c[1],sc:s,col:null,glb:true,pm:id};G.position.set(x,y,z);G.rotation.y=r;G.scale.setScalar(s);furn.add(G);items.push(G);addShadow(G);return G};
const dl=$('del'),pd=document.createElement('div');pd.style.cssText='display:none;position:fixed;top:120px;right:8px;z-index:7;background:#161b24ee;border:1px solid #2a3550;border-radius:10px;padding:8px;flex-direction:column;gap:5px;color:#dde;font-size:13px;width:210px';document.body.appendChild(pd);
const ob=document.createElement('button');ob.textContent='🏺 واقعي';dl.parentNode.insertBefore(ob,dl);
function build(){pd.innerHTML='<b>🏺 نماذج واقعية (CC0 Poly Haven)</b><div style="font-size:11px;color:#9ab">كل موديل بتكسشر 512px، حجمه الحقيقي بالمتر</div>';
 CAT.forEach(c=>{const b=document.createElement('button');b.style.minHeight='36px';b.textContent='+ '+c[1];b.onclick=()=>addPM(c[0],0,0,0,1).then(G=>G&&select(G)).catch(e=>alert('مقدرتش أحمّل: '+e.message));pd.appendChild(b)});
 const x=document.createElement('button');x.textContent='×';x.onclick=()=>pd.style.display='none';pd.appendChild(x)}
ob.onclick=()=>{if(pd.style.display==='flex')pd.style.display='none';else{build();pd.style.display='flex'}};
const _js=JSON.stringify;JSON.stringify=function(v,...a){if(v&&typeof v==='object'&&Array.isArray(v.items)&&v.W!==undefined&&!v.PM&&!window.__opsCap){try{const p=items.filter(o=>o.userData.pm).map(o=>({i:o.userData.pm,x:o.position.x,y:o.position.y,z:o.position.z,r:o.rotation.y,s:o.userData.sc,ly:o.userData.ly}));if(p.length)v.PM=p}catch(e){}}return _js.call(this,v,...a)};
const _lr=window.loadRoom;window.loadRoom=function(d){const r=_lr(d);if(d&&d.PM&&!window.__opsClone)d.PM.forEach(p=>addPM(p.i,p.x,p.z,p.r,p.s,p.y).then(G=>{if(G&&p.ly!==undefined)G.userData.ly=p.ly}));return r};
})();
;(function(){const s=document.createElement("script");s.src="models-data/md-fx.js";document.body.appendChild(s)})();
