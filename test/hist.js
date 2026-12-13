// md-hist.js, run in node: does a step undo and redo to the exact positions, and what does a step cost?
//
//   node test/hist.js
//   N=500000 STEPS=40 MOVED=20000 node test/hist.js
//
// The comparison is against what md-ops did before: gsnap kept {pos: pa.slice()}, a full copy of the
// body's positions on every flush, so one copy per undo step and one more per flush even when the body
// did not move. Every number here is measured on the same data in this process, old path and new path,
// in the same realm the page runs in (a vm context makes typed-array access 4x slower and the numbers
// would lie).
"use strict";
const fs=require("fs"),path=require("path");
global.window=global;
(0,eval)(fs.readFileSync(path.join(__dirname,"..","models-data","md-hist.js"),"utf8"));
const Hist=window.Hist;
if(!Hist)throw new Error("md-hist.js did not publish window.Hist");

const N=+process.env.N||300000;           // vertices
const STEPS=+process.env.STEPS||20;       // undo steps
const MOVED=+process.env.MOVED||5000;     // vertices a brush-sized step touches

function geom(verts){
  const a=new Float32Array(verts*3);
  for(let i=0;i<verts;i++){
    const t=i/verts*Math.PI*2, y=(i%997)/997*2-1, r=Math.sqrt(Math.max(0,1-y*y));
    a[i*3]=Math.cos(t)*r; a[i*3+1]=y; a[i*3+2]=Math.sin(t)*r;
  }
  return {uuid:"g"+Math.random().toString(36).slice(2),attributes:{position:{array:a,needsUpdate:false},uv:null},index:{count:verts*3}};
}
function touch(g2,from,count,amount){
  const a=g2.attributes.position.array;
  for(let i=0;i<count;i++){const k=((from+i)%(a.length/3))*3;a[k]+=amount;a[k+1]+=amount*.5}
}
function same(a,b){
  if(a.length!==b.length)return false;
  for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;
  return true;
}
const mb=n=>+(n/1048576).toFixed(2);
const ms=n=>+n.toFixed(2);
function timed(fn){const t=process.hrtime.bigint();fn();return Number(process.hrtime.bigint()-t)/1e6}

/* ---------- 1. correctness: undo every step, then redo every step ---------- */
const g1=geom(N);
Hist.entry(g1);                                     // the baseline snap() takes at load, before any edit
const start=Float32Array.from(g1.attributes.position.array);
const oldWay=[],newWay=[];
for(let s=0;s<STEPS;s++){
  oldWay.push(Float32Array.from(g1.attributes.position.array));   // the copy, taken before the change
  touch(g1,s*97,MOVED,0.001*(s+1));
  newWay.push(Hist.entry(g1));
}
const end=Float32Array.from(g1.attributes.position.array);
let undoOk=true,redoOk=true,fail=null;
for(let s=STEPS-1;s>=0;s--){ if(!Hist.apply(newWay[s],-1)){undoOk=false;fail="undo "+s+" did not apply";break} }
if(undoOk&&!same(g1.attributes.position.array,start)){undoOk=false;fail="undo did not reach the first state"}
if(undoOk){
  for(let s=0;s<STEPS;s++){ if(!Hist.apply(newWay[s],1)){redoOk=false;fail="redo "+s+" did not apply";break} }
  if(redoOk&&!same(g1.attributes.position.array,end)){redoOk=false;fail="redo did not reach the last state"}
}
// the old path restores by writing the whole array, and must land on the same first state
const g2=geom(N);g2.attributes.position.array.set(start);
for(let s=STEPS-1;s>=0;s--)g2.attributes.position.array.set(oldWay[s]);
const oldOk=same(g2.attributes.position.array,start);

/* ---------- 2. what the steps cost ---------- */
const oldStep=oldWay[0].byteLength;
let newStep=0,sparse=0,full=0;
newWay.forEach(e=>{const b=Hist.bytes(e);newStep+=b;if(e.e&&e.e.vi)sparse++;else if(e.e)full++});

/* ---------- 3. a flush where the body did not move (any other object moved) ---------- */
const g3=geom(N);
Hist.entry(g3);
const noneOld=STEPS*oldStep;
const noneMs=timed(()=>{for(let s=0;s<STEPS;s++)Hist.entry(g3)});
let noneNew=0;for(let s=0;s<STEPS;s++)noneNew+=Hist.bytes(Hist.entry(g3));

/* ---------- 4. time per step, old path against new ---------- */
const g4=geom(N);Hist.entry(g4);
const oldMs=timed(()=>{for(let s=0;s<STEPS;s++){Float32Array.from(g4.attributes.position.array);touch(g4,s*97,MOVED,.001)}})/STEPS;
const g5=geom(N);Hist.entry(g5);
const newMs=timed(()=>{for(let s=0;s<STEPS;s++){touch(g5,s*97,MOVED,.001);Hist.entry(g5)}})/STEPS;

/* ---------- 5. undo itself ---------- */
const oldUndo=timed(()=>{for(let i=0;i<50;i++)g4.attributes.position.array.set(oldWay[0])})/50;
const newUndo=timed(()=>{for(let i=0;i<50;i++){Hist.apply(newWay[STEPS-1],-1);Hist.apply(newWay[STEPS-1],1)}})/100;

const out={
  correct:{undoToStart:undoOk,redoToEnd:redoOk,oldPathToStart:oldOk,fail:fail},
  vertices:N,steps:STEPS,movedPerStep:MOVED,
  stepBytes:{old:oldStep,new:Math.round(newStep/STEPS)},
  stepsTotalMB:{old:mb(oldStep*STEPS),new:mb(newStep)},
  unchangedFlushMB:{old:mb(noneOld),new:mb(noneNew),ms:ms(noneMs/STEPS)},
  records:{sparse,full,none:STEPS-sparse-full},
  msPerStep:{old:ms(oldMs),new:ms(newMs)},
  msPerUndo:{old:+oldUndo.toFixed(3),new:+newUndo.toFixed(3)}
};
console.log(JSON.stringify(out,null,2));
if(!undoOk||!redoOk||!oldOk)process.exit(1);
if(out.stepBytes.new>=out.stepBytes.old)process.exit(2);
