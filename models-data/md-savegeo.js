// حفظ هندسة التعديل: uv و index و groups مع الـserializer registry (sceneField)
// كل حقل بيتكتب تحت items[i].ext.<key> وبس لو save رجّع حاجة. المصفوفة القديمة gm فاضلة زي ما هي.
(function(){
"use strict";
if(window.__kkSaveGeo)return;window.__kkSaveGeo=1;
const ms=o=>{const a=[];try{o.traverse(x=>{if(x.isMesh&&!x.userData.shadow&&x.geometry)a.push(x)})}catch(e){}return a};
const round=a=>{const b=new Float64Array(a.length);for(let i=0;i<a.length;i++)b[i]=Math.round(a[i]*1e5)/1e5;return Array.from(b)};
let done=false;
/* The registry these five fields register into. It was referenced on every line below and defined
   nowhere in the repo, so reg() returned on its first line every time and not one of the five ever
   reached a save file. It lives here, next to its only users. */
const FIELDS=[];
window.sceneField=function(key,h){
 if(!key||!h)return;
 if(FIELDS.some(f=>f.key===key))return;
 FIELDS.push({key:key,save:h.save,load:h.load});
};
window.kkSceneFields=()=>FIELDS.map(f=>f.key);
/* Save side: items[i].ext.<key>, which is the shape this file was written for. A field is written only
   when its save() returns something, so an object with no edit geometry costs nothing, and a save from
   before this existed has no ext at all and loads exactly as it did. */
const _js=JSON.stringify;
JSON.stringify=function(v,...a){
 if(v&&typeof v==='object'&&Array.isArray(v.items)&&v.W!==undefined&&!window.__opsClone){
  try{
   let k=0;
   v.items.forEach(it=>{
    if(!it||it.pk||it.ck)return;
    const o=items[k++];if(!o)return;
    let ext=null;
    FIELDS.forEach(f=>{try{const val=f.save(o);if(val!==undefined)(ext||(ext={}))[f.key]=val}catch(e){}});
    if(ext)it.ext=Object.assign(it.ext||{},ext);
   });
  }catch(e){}
 }
 return _js.call(this,v,...a);
};
const _lr=window.loadRoom;
window.loadRoom=function(d){
 const r=_lr.apply(this,arguments);
 try{
  if(d&&Array.isArray(d.items)){
   let k=0;
   d.items.forEach(it=>{
    if(!it||it.pk||it.ck)return;
    const o=items[k++];if(!o||!it.ext)return;
    FIELDS.forEach(f=>{
     const val=it.ext[f.key];
     if(val===undefined||typeof f.load!=='function')return;
     try{f.load(o,val)}catch(e){}
    });
   });
  }
 }catch(e){}
 return r;
};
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
// The vertex a point came from, because a coordinate does not survive the round trip. A shape reload
// rebuilds the geometry from geoDump, which writes positions at three decimals, while every consumer of
// these points (the face layer, the rings, the seam set) keys them on the position rounded to 1e-4, so a
// point saved as a number can land a fraction of a millimetre off the vertex it was taken from and match
// nothing: measured on a cylinder after a loop cut, 0 of 48 saved seam segments landed on a vertex of the
// reloaded mesh, and 0 of 144 saved rings. The index is exact whatever the dump rounds to, and a save that
// carries only points still loads the old way.
const vmapOf=m=>{const map=new Map();try{const p=m.geometry.attributes.position;if(!p)return map;
 for(let i=0;i<p.count;i++){const k=Math.round(p.getX(i)*1e4)+','+Math.round(p.getY(i)*1e4)+','+Math.round(p.getZ(i)*1e4);
  if(!map.has(k))map.set(k,i)}}catch(e){}return map};
const kOf=q=>Math.round(q[0]*1e4)+','+Math.round(q[1]*1e4)+','+Math.round(q[2]*1e4);
const ptAt=(m,i)=>{const p=m.geometry.attributes.position;return [p.getX(i),p.getY(i),p.getZ(i)]};
// The quad layer, which nothing saved before: edCage.rings is what tells the face layer that a group of
// triangles is one polygon. Without it a reload rebuilds the faces by merging triangles whose normals
// agree, and any quad the merge cannot rebuild is lost - measured on a cylinder after a loop cut,
// 80E/30F/52V/100T went back as 76E/26F/52V/100T, four faces and four edges gone with the vertices and
// triangles intact. The rings are points in the mesh's own space, the same way cageSurf reads them, and
// they ride as vertex indices so the reload puts them back on the vertices themselves.
window.sceneField('cage',{
 save:o=>{const l=ms(o);if(!l.length)return;let any=false;
  const d=l.map(m=>{const c=m.userData&&m.userData.edCage;if(!c||!c.rings||!c.rings.length)return 0;
   any=true;const map=vmapOf(m);
   return {rings:c.rings.map(r=>{const v=(r.v||[]).map(q=>Array.isArray(q)?[+q[0]||0,+q[1]||0,+q[2]||0]:[q&&q.x||0,q&&q.y||0,q&&q.z||0]);
    const vi=v.map(q=>{const i=map.get(kOf(q));return i===undefined?-1:i});
    return {v:v,vi:vi.every(i=>i>=0)?vi:undefined,mat:(r.mat|0)||0}})}});
  return any?d:undefined},
 load:(o,v)=>{if(!Array.isArray(v))return;const l=ms(o);
  l.forEach((m,k)=>{const a=v[k];if(!a||!a.rings||!a.rings.length)return;
   try{m.userData.edCage={rings:a.rings.map(r=>{
    const vi=r&&r.vi;const v=(vi&&vi.length)?vi.map(i=>ptAt(m,i|0)):(r.v||[]).map(q=>q.slice());
    return {v:v,mat:(r.mat|0)||0}})}}catch(e){}})}});
// The cut lines. loopcut and the tools that split a face record the edges they cut on the object as
// segments in the object's own space (userData.edSeams), and enter reads them back into the seam set that
// stops the coplanar merge from folding a cut cell back into the face it came from. Nothing saved them, so
// the merge got them back on reload: measured on a cylinder after a loop cut, 74V/120E/50F/144T live, and
// 74V/96E/26F/144T after a save and a load, with the vertices and the triangles intact.
window.sceneField('seam',{
 save:o=>{const a=o&&o.userData&&o.userData.edSeams;if(!a||!a.length)return;const l=ms(o);if(!l.length)return;
  const maps=l.map(vmapOf);let at=-1;const ix=[],rest=[];
  for(let k=0;k<l.length&&at<0;k++){const map=maps[k];const tmp=[];let ok=true;
   for(let i=0;i<a.length&&ok;i++){const s=a[i];if(!s||s.length<6){ok=false;break}
    const i1=map.get(kOf([s[0],s[1],s[2]])),i2=map.get(kOf([s[3],s[4],s[5]]));
    if(i1===undefined||i2===undefined)ok=false;else tmp.push([i1,i2])}
   if(ok&&tmp.length){at=k;tmp.forEach(t=>ix.push(t))}}
  if(at<0){a.forEach(s=>{if(s&&s.length>=6)rest.push([0,1,2,3,4,5].map(k=>Math.round(s[k]*1e5)/1e5))});
   return rest.length?{pt:rest}:undefined}
  return ix.length?{m:at,ix:ix}:undefined},
 load:(o,v)=>{if(!v)return;try{
  if(Array.isArray(v)){o.userData.edSeams=v.filter(s=>Array.isArray(s)&&s.length>=6).map(s=>s.slice(0,6).map(Number));return}
  const l=ms(o);const m=l[v.m|0]||l[0];const out=[];
  if(m&&Array.isArray(v.ix))v.ix.forEach(p=>{if(!p||p.length<2)return;const A=ptAt(m,p[0]|0),B=ptAt(m,p[1]|0);out.push([A[0],A[1],A[2],B[0],B[1],B[2]])});
  if(Array.isArray(v.pt))v.pt.forEach(s=>{if(Array.isArray(s)&&s.length>=6)out.push(s.slice(0,6).map(Number))});
  if(out.length)o.userData.edSeams=out}catch(e){}}
});

}
reg();if(!done){document.addEventListener('DOMContentLoaded',reg);window.addEventListener('load',reg);let n=0;const iv=setInterval(()=>{reg();if(done||++n>40)clearInterval(iv)},250)}
})();
