// ===== history for heavy meshes: one running copy, sparse steps =====
// md-ops keeps a full copy of every edited mesh's positions on every undo step (gsnap). That is fine for
// a chair and impossible for a sculpted body: 300k vertices is 3.6 MB a copy, a stroke is a step, and
// eighty steps is 288 MB on a phone. This module keeps the same promise - a step can be undone and
// redone to the exact positions - for the memory the step actually needs:
//
//   - a step where nothing moved keeps no copy at all (the entry is a hash);
//   - a step that moved a few vertices keeps those vertices only: index, before, after;
//   - a step that moved a lot (a remesh, an import, a subdivision) keeps one copy of each side, and the
//     "before" side is the array that was already the running state, so nothing is duplicated.
//
// One copy per geometry is held here, not one per step: it is the state the next step is measured
// against. Nothing else is retained.
//
// It knows nothing about THREE, the DOM or the app: a geometry-shaped object goes in, an entry comes
// out, and test/hist.js runs the whole thing in node.
(function(g){
'use strict';
if(g.Hist)return;

var STEP_BIG=60000;   // above this many floats, the hash samples every 7th, as md-ops did
var SPARSE=0.3;       // moved more than this share of the vertices and a full copy is the smaller record

var RUN=new WeakMap(); // geometry -> {arr, sig, owned}: the state entries are measured against

function hashArr(a,step){var h=0;for(var i=0;i<a.length;i+=step)h=(h*31+Math.round(a[i]*1e4))|0;return h}
function posOf(g2){
  try{var at=g2&&g2.attributes&&g2.attributes.position;return at&&at.array?at.array:null}catch(e){return null}
}
function sig(g2){
  var pa=posOf(g2);if(!pa)return null;
  var h=hashArr(pa,pa.length>STEP_BIG?7:1),hu=0;
  try{var uv=g2.attributes.uv;if(uv&&uv.array){var ua=uv.array;hu=hashArr(ua,ua.length>STEP_BIG?7:1)}}catch(e){}
  return g2.uuid+':'+pa.length+':'+h+':'+hu+':'+(g2.index?g2.index.count:0);
}
// the running copy for a geometry, made once and then kept up to date
function run(g2,pa,s){
  var r=RUN.get(g2);
  if(!r){r={arr:Float32Array.from(pa),sig:s,owned:true};RUN.set(g2,r)}
  return r;
}
// one step's record for one geometry. e is null when nothing moved, so the step costs nothing.
function entry(g2){
  var pa=posOf(g2);if(!pa)return null;
  var s=sig(g2),r=RUN.get(g2);
  if(!r){run(g2,pa,s);return {geo:g2,sig:s,e:null}}
  if(r.sig===s)return {geo:g2,sig:s,e:null};
  if(r.sig===null){r.sig=s;return {geo:g2,sig:s,e:null}}   // a restore told us to re-read, not to record
  var before=r.arr,e=null;
  if(before.length!==pa.length){
    // the topology moved: there is nothing to compare vertex by vertex
    var after=Float32Array.from(pa);
    e={fullBefore:before,fullAfter:after};
    RUN.set(g2,{arr:after,sig:s,owned:true});
    return {geo:g2,sig:s,e:e};
  }
  var n=pa.length/3,vi=[],vb=[],va=[];
  for(var i=0;i<n;i++){
    var k=i*3;
    if(before[k]!==pa[k]||before[k+1]!==pa[k+1]||before[k+2]!==pa[k+2]){
      vi.push(i);vb.push(before[k],before[k+1],before[k+2]);va.push(pa[k],pa[k+1],pa[k+2]);
    }
  }
  if(!vi.length){r.sig=s;return {geo:g2,sig:s,e:null}}    // the hash moved, the vertices did not
  if(vi.length>n*SPARSE){
    var full=Float32Array.from(pa);
    e={fullBefore:before,fullAfter:full};
    RUN.set(g2,{arr:full,sig:s,owned:true});
    return {geo:g2,sig:s,e:e};
  }
  // the running copy may already belong to an earlier entry as its "after" side; that entry must keep
  // reading what it recorded, so a copy is made before this one is written in place
  if(!r.owned){r.arr=Float32Array.from(r.arr);r.owned=true;before=r.arr}
  for(var j=0;j<vi.length;j++){var q=vi[j]*3;before[q]=va[j*3];before[q+1]=va[j*3+1];before[q+2]=va[j*3+2]}
  r.sig=s;
  return {geo:g2,sig:s,e:{vi:Int32Array.from(vi),vb:Float32Array.from(vb),va:Float32Array.from(va)}};
}
// put a step's side back on the geometry: dir 1 is the "after" side, -1 the "before" side.
// Returns true when the geometry was written.
function apply(ent,dir){
  if(!ent||!ent.geo||!ent.e)return false;
  var g2=ent.geo,pa=posOf(g2);if(!pa)return false;
  var e=ent.e;
  if(e.vi){
    var src=dir>0?e.va:e.vb,m=e.vi.length;
    for(var j=0;j<m;j++){var k=e.vi[j]*3;pa[k]=src[j*3];pa[k+1]=src[j*3+1];pa[k+2]=src[j*3+2]}
  }else if(e.fullAfter){
    var f=dir>0?e.fullAfter:e.fullBefore;
    if(!f||f.length!==pa.length)return false;
    pa.set(f);
  }else return false;
  try{g2.attributes.position.needsUpdate=true}catch(x){}
  // the geometry now holds a state this module did not write; the next entry() reads it as the baseline
  // instead of recording the restore as a change
  RUN.delete(g2);
  return true;
}
function bytes(ent){
  if(!ent||!ent.e)return 0;
  var e=ent.e;
  if(e.vi)return e.vi.byteLength+e.vb.byteLength+e.va.byteLength;
  return (e.fullBefore?e.fullBefore.byteLength:0)+(e.fullAfter?e.fullAfter.byteLength:0);
}
function forget(g2){RUN.delete(g2)}

g.Hist={sig:sig,entry:entry,apply:apply,bytes:bytes,forget:forget,SPARSE:SPARSE,STEP_BIG:STEP_BIG};
})(typeof window!=='undefined'?window:globalThis);
