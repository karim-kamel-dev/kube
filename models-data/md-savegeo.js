// حفظ هندسة التعديل: uv و index و groups مع الـserializer registry (sceneField)
// كل حقل بيتكتب تحت items[i].ext.<key> وبس لو save رجّع حاجة. المصفوفة القديمة gm فاضلة زي ما هي.
(function(){
"use strict";
if(window.__kkSaveGeo)return;window.__kkSaveGeo=1;
const ms=o=>{const a=[];try{o.traverse(x=>{if(x.isMesh&&!x.userData.shadow&&x.geometry)a.push(x)})}catch(e){}return a};
const round=a=>{const b=new Float64Array(a.length);for(let i=0;i<a.length;i++)b[i]=Math.round(a[i]*1e5)/1e5;return Array.from(b)};
let done=false;
function reg(){
if(done||typeof window.sceneField!=='function')return;done=true;
window.sceneField('grp',{
 save:o=>{const l=ms(o);if(!l.length)return;let any=false;
  const d=l.map(m=>{const g=m.geometry.groups;if(!g||!g.length)return 0;any=true;return g.map(x=>[x.start,x.count,x.materialIndex])});
  return any?d:undefined},
 load:(o,v)=>{if(!Array.isArray(v))return;const l=ms(o);
  l.forEach((m,k)=>{const a=v[k];if(!Array.isArray(a)||!a.length)return;
   try{m.geometry.clearGroups();a.forEach(x=>{if(Array.isArray(x)&&x[1]>0)m.geometry.addGroup(x[0]|0,x[1]|0,x[2]|0)})}catch(e){}})}
});
window.sceneField('uv',{
 save:o=>{const l=ms(o);if(!l.length)return;let any=false;
  const d=l.map(m=>{const g=m.geometry.attributes.uv;
   if(!g||g.isInterleavedBufferAttribute||g.count!==m.geometry.attributes.position.count)return 0;
   any=true;return round(g.array)});
  return any?d:undefined},
 load:(o,v)=>{if(!Array.isArray(v))return;const l=ms(o);
  l.forEach((m,k)=>{const a=v[k];if(!a||!a.length)return;
   const g=m.geometry;try{if(a.length!==g.attributes.position.count*2)return;
    if(g.attributes.uv&&!g.attributes.uv.isInterleavedBufferAttribute){g.attributes.uv.array.set(a);g.attributes.uv.needsUpdate=true}
    else g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(a),2))}catch(e){}})}
});
window.sceneField('idx',{
 save:o=>{const l=ms(o);if(!l.length)return;let any=false;
  const d=l.map(m=>{const g=m.geometry.index;if(!g)return 0;any=true;return Array.from(g.array)});
  return any?d:undefined},
 load:(o,v)=>{if(!Array.isArray(v))return;const l=ms(o);
  l.forEach((m,k)=>{const a=v[k];if(!a||!a.length)return;const g=m.geometry;
   try{if(g.index&&g.index.count===a.length){g.index.array.set(a);g.index.needsUpdate=true}}catch(e){}})}
});
// The quad layer, which nothing saved before: edCage.rings is what tells the face layer that a group of
// triangles is one polygon. Without it a reload rebuilds the faces by merging triangles whose normals
// agree, and any quad the merge cannot rebuild is lost - measured on a cylinder after a loop cut,
// 80E/30F/52V/100T went back as 76E/26F/52V/100T, four faces and four edges gone with the vertices and
// triangles intact. The rings are points in the mesh's own space, the same way cageSurf reads them.
window.sceneField('cage',{
 save:o=>{const l=ms(o);if(!l.length)return;let any=false;
  const d=l.map(m=>{const c=m.userData&&m.userData.edCage;if(!c||!c.rings||!c.rings.length)return 0;
   any=true;
   return {rings:c.rings.map(r=>({v:(r.v||[]).map(q=>Array.isArray(q)?[+q[0]||0,+q[1]||0,+q[2]||0]:[q&&q.x||0,q&&q.y||0,q&&q.z||0]),mat:(r.mat|0)||0}))}});
  return any?d:undefined},
 load:(o,v)=>{if(!Array.isArray(v))return;const l=ms(o);
  l.forEach((m,k)=>{const a=v[k];if(!a||!a.rings||!a.rings.length)return;
   try{m.userData.edCage={rings:a.rings.map(r=>({v:(r.v||[]).map(q=>q.slice()),mat:(r.mat|0)||0}))}}catch(e){}})}
});

}
reg();if(!done){document.addEventListener('DOMContentLoaded',reg);window.addEventListener('load',reg);let n=0;const iv=setInterval(()=>{reg();if(done||++n>40)clearInterval(iv)},250)}
})();
