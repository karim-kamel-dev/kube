// md-ccsurf.js - the checks the evaluator is held to. Plain node, no browser, no dependencies:
//   node test/cc/cc-test.js
// Every number printed here is measured on the mesh it says it measured. The two analytic anchors (the
// cube's corner at 5h/9, and the bicubic B-spline stencil on a regular grid) come from the subdivision
// rules and from B-spline theory, not from this code, so they can catch the code being wrong.
'use strict';
require('../../models-data/md-ccsurf.js');
var CC=global.CC;

var fails=0,checks=0;
function ok(name,cond,detail){
 checks++;
 if(!cond){fails++;console.log('FAIL  '+name+(detail===undefined?'':'  ['+detail+']'))}
 else console.log('ok    '+name+(detail===undefined?'':'  '+detail));
}
function near(a,b,tol){return Math.abs(a-b)<=(tol===undefined?1e-9:tol)}
function fmt(x){return (Math.round(x*1e6)/1e6).toString()}

// ===== meshes =====
// the cube, in the app's own polygon representation: verts hold points, faces hold CCW rings seen from
// outside (the winding buildCore's n=(B-A)x(C-A) gives the triangle layer)
function cube(s){
 s=s===undefined?1:s;
 var h=s/2,P=[[-h,-h,-h],[h,-h,-h],[h,h,-h],[-h,h,-h],[-h,-h,h],[h,-h,h],[h,h,h],[-h,h,h]];
 return {V:P.map(function(p){return {p:{x:p[0],y:p[1],z:p[2]}}}),
  F:[{v:[1,2,6,5]},{v:[4,7,3,0]},{v:[3,7,6,2]},{v:[0,1,5,4]},{v:[4,5,6,7]},{v:[0,3,2,1]}]};
}
function grid(nx,ny,fn){
 var V=[],F=[],i,j;
 for(j=0;j<=ny;j++)for(i=0;i<=nx;i++){
  var p=fn(i/nx,j/ny,i,j);
  V.push({p:{x:p[0],y:p[1],z:p[2]}});
 }
 for(j=0;j<ny;j++)for(i=0;i<nx;i++){
  var a=j*(nx+1)+i,b=a+1,c=a+nx+2,d=a+nx+1;
  F.push({v:[a,b,c,d]});
 }
 return {V:V,F:F};
}
// a tube between y=0 and y=h with n-gon caps; the ring verts are 2i (bottom) and 2i+1 (top)
function cylinder(n,r,h){
 var V=[],F=[],i;
 for(i=0;i<n;i++){
  var t=2*Math.PI*i/n;
  V.push({p:{x:r*Math.cos(t),y:0,z:r*Math.sin(t)}});
  V.push({p:{x:r*Math.cos(t),y:h,z:r*Math.sin(t)}});
 }
 for(i=0;i<n;i++){
  var a=2*i,b=2*i+1,c=2*((i+1)%n)+1,d=2*((i+1)%n);
  F.push({v:[a,b,c,d]});
 }
 // increasing angle round the xz plane gives a -y normal, decreasing gives +y: the bottom cap is
 // wound one way and the top the other, which is what makes the two rims agree with the side quads
 var bottom=[],top=[];
 for(i=0;i<n;i++)bottom.push(2*i);
 for(i=n-1;i>=0;i--)top.push(2*i+1);
 F.push({v:bottom},{v:top});
 return {V:V,F:F};
}
// a flat ring: one face with a hole in it (the shape an inset's border strip leaves)
function annulus(n,rin,rout){
 var V=[],F=[],i,out=[],inn=[];
 for(i=0;i<n;i++){
  var t=2*Math.PI*i/n;
  V.push({p:{x:rout*Math.cos(t),y:0,z:rout*Math.sin(t)}});
  V.push({p:{x:rin*Math.cos(t),y:0,z:rin*Math.sin(t)}});
 }
 for(i=0;i<n;i++){out.push(2*i);inn.push(2*((n-1-i)%n)+1)}
 F.push({v:out,holes:[inn]});
 return {V:V,F:F};
}
function edgeKey(a,b){return (a<b?a:b)+'_'+(a<b?b:a)}
function allCubeEdges(cb,w){
 var m={};
 cb.F.forEach(function(f){
  var R=f.v;
  for(var j=0;j<R.length;j++)m[edgeKey(R[j],R[(j+1)%R.length])]=w===undefined?1:w;
 });
 return m;
}

// ===== 1. the cube, the counts the task asks for =====
console.log('\n== cube 1x1x1, level by level ==');
var L0=CC.stats(cube());
ok('input cube: 8 verts, 12 edges, 6 quads, closed, volume 1',
 L0.V===8&&L0.E===12&&L0.F===6&&L0.quads===6&&L0.closed&&near(L0.volume,1,1e-12),
 'V='+L0.V+' E='+L0.E+' F='+L0.F+' vol='+fmt(L0.volume));
ok('input cube winding is consistent',L0.flippedFaces===0&&L0.inconsistentEdges===0,
 'flipped='+L0.flippedFaces+' badEdges='+L0.inconsistentEdges);

var levels={};
[1,2,3].forEach(function(lv){
 var t0=process.hrtime.bigint();
 var r=CC.subdivide(cube(),lv);
 var ms=Number(process.hrtime.bigint()-t0)/1e6;
 levels[lv]=r;
 var s=r.stats;
 console.log('L'+lv+': V='+s.V+' E='+s.E+' F='+s.F+' quads='+s.quads+' open='+s.openEdges+
  ' nonManifold='+s.nonManifold+' flipped='+s.flippedFaces+' inward='+s.inward+' euler='+s.euler+
  ' volume='+fmt(s.volume)+'  ('+ms.toFixed(1)+' ms)');
 ok('L'+lv+' every face is a quad',s.quads===s.F&&s.nonQuads===0,s.quads+'/'+s.F);
 ok('L'+lv+' no open edges',s.openEdges===0,'open='+s.openEdges);
 ok('L'+lv+' no non-manifold edges',s.nonManifold===0);
 ok('L'+lv+' no flipped faces',s.flippedFaces===0&&s.inconsistentEdges===0&&!s.inward,
  'flipped='+s.flippedFaces+' badEdges='+s.inconsistentEdges+' inward='+s.inward);
 ok('L'+lv+' closed (Euler = 2)',s.euler===2,'euler='+s.euler);
});
ok('L1 face count is 24',levels[1].stats.F===24,String(levels[1].stats.F));
ok('L2 face count is 96',levels[2].stats.F===96,String(levels[2].stats.F));
ok('L3 face count is 384',levels[3].stats.F===384,String(levels[3].stats.F));
ok('L1 verts 26 / edges 48',levels[1].stats.V===26&&levels[1].stats.E===48,
 'V='+levels[1].stats.V+' E='+levels[1].stats.E);
ok('L2 verts 98 / edges 192',levels[2].stats.V===98&&levels[2].stats.E===192,
 'V='+levels[2].stats.V+' E='+levels[2].stats.E);
ok('volume falls at every level',levels[1].stats.volume<1&&levels[2].stats.volume<levels[1].stats.volume&&
 levels[3].stats.volume<levels[2].stats.volume,
 '1 > '+fmt(levels[1].stats.volume)+' > '+fmt(levels[2].stats.volume)+' > '+fmt(levels[3].stats.volume));

// analytic: a cube corner has n=3 edges and 3 faces, so its point is (F_avg+2R_avg+(n-3)P)/n = 5s/18
// from the centre. For a cube of side 1 that is 0.2777...
var corner=5*0.5/9,best=1e9,bp=null;
levels[1].V.forEach(function(v){
 var d=Math.max(Math.abs(Math.abs(v.p.x)-corner),Math.abs(Math.abs(v.p.y)-corner),Math.abs(Math.abs(v.p.z)-corner));
 if(d<best){best=d;bp=v.p}
});
ok('L1 corner sits at 5s/18 = '+fmt(corner)+' on all three axes',best<1e-12,
 'nearest vert '+fmt(bp.x)+','+fmt(bp.y)+','+fmt(bp.z)+' off by '+best.toExponential(2));
var centres=0;
levels[1].V.forEach(function(v){
 var a=[Math.abs(v.p.x),Math.abs(v.p.y),Math.abs(v.p.z)].sort(function(x,y){return x-y});
 if(near(a[2],0.5,1e-12)&&near(a[1],0,1e-12)&&near(a[0],0,1e-12))centres++;
});
ok('L1 keeps the 6 face centres exactly where they were',centres===6,'found '+centres);

// ===== 2. the bicubic B-spline anchor =====
// A regular quad grid is a bicubic B-spline control net and one Catmull-Clark step inserts one knot.
// The tensor product of the 1D cubic refinement (1/8,6/8,1/8) gives 36/64 on the point itself, 6/64 per
// axis neighbour and 1/64 per diagonal. That comes from B-spline theory, not from this evaluator.
console.log('\n== regular grid: one step must equal the bicubic B-spline refinement ==');
var N=8;
var g=grid(N,N,function(u,v){return [u*2-1,v*2-1,Math.sin(u*5)*Math.cos(v*3)+u*v*0.5]});
var g1=CC.subdivide(g,1);
function pAt(mesh,i,j){return mesh.V[j*(N+1)+i].p}
var worst=0,worstAt=null;
for(var jj=1;jj<N;jj++)for(var ii=1;ii<N;ii++){
 var c=pAt(g,ii,jj),
  ax=[pAt(g,ii-1,jj),pAt(g,ii+1,jj),pAt(g,ii,jj-1),pAt(g,ii,jj+1)],
  dg=[pAt(g,ii-1,jj-1),pAt(g,ii+1,jj-1),pAt(g,ii-1,jj+1),pAt(g,ii+1,jj+1)];
 var want=[0,0,0];
 for(var k=0;k<3;k++){
  var ck=[c.x,c.y,c.z][k],acc=36/64*ck;
  ax.forEach(function(q){acc+=6/64*[q.x,q.y,q.z][k]});
  dg.forEach(function(q){acc+=1/64*[q.x,q.y,q.z][k]});
  want[k]=acc;
 }
 var got=pAt(g1,ii,jj);
 var d=Math.max(Math.abs(got.x-want[0]),Math.abs(got.y-want[1]),Math.abs(got.z-want[2]));
 if(d>worst){worst=d;worstAt=[ii,jj]}
}
ok('every interior vertex of an '+N+'x'+N+' grid matches the B-spline stencil',worst<1e-12,
 'worst off by '+worst.toExponential(2)+(worstAt?(' at '+worstAt):''));
ok('an open sheet keeps its border (4*2*N open edges after one step)',g1.stats.openEdges===4*2*N,
 'open='+g1.stats.openEdges);
var flatg=grid(6,6,function(u,v){return [u,v,0]});
var flat1=CC.subdivide(flatg,1),maxz=0;
flat1.V.forEach(function(v){if(Math.abs(v.p.z)>maxz)maxz=Math.abs(v.p.z)});
ok('a flat sheet subdivides to a flat sheet (no doming)',maxz<1e-15,'max |z| = '+maxz.toExponential(2));

// ===== 3. boundary: a single quad =====
console.log('\n== open surfaces ==');
var quad={V:[{p:{x:0,y:0,z:0}},{p:{x:1,y:0,z:0}},{p:{x:1,y:1,z:0}},{p:{x:0,y:1,z:0}}],F:[{v:[0,1,2,3]}]};
var q1=CC.subdivide(quad,1);
ok('one quad -> 4 quads, 8 open edges, volume 0',
 q1.stats.F===4&&q1.stats.openEdges===8&&q1.stats.volume===0,
 'F='+q1.stats.F+' open='+q1.stats.openEdges+' vol='+q1.stats.volume);
// the border follows the B-spline curve rule: the sheet's corner at the origin goes to
// (6*0 + 1 + 0)/8 = 1/8 along x and 1/8 along y
var c0=q1.V[0].p;
ok('an open sheet corner moves by the boundary rule to (1/8,1/8)',near(c0.x,0.125,1e-12)&&near(c0.y,0.125,1e-12),
 'got '+fmt(c0.x)+','+fmt(c0.y));

// ===== 4. creases =====
console.log('\n== creases ==');
var cb=cube();
var creased=CC.subdivide(cb,2,{crease:allCubeEdges(cb,1)});
var maxAbs=0;
creased.V.forEach(function(v){maxAbs=Math.max(maxAbs,Math.abs(v.p.x),Math.abs(v.p.y),Math.abs(v.p.z))});
ok('all 12 cube edges creased at 1: the cube keeps its shape at L2',
 near(creased.stats.volume,1,1e-12)&&creased.stats.F===96&&near(maxAbs,0.5,1e-12),
 'vol='+fmt(creased.stats.volume)+' F='+creased.stats.F+' max |coord|='+fmt(maxAbs));
ok('the creased cube stays closed and unflipped',creased.stats.openEdges===0&&creased.stats.flippedFaces===0);

// a tube: the rim verts (input 2i and 2i+1) are the ones Catmull-Clark pulls off the cap plane
var cyl=cylinder(16,1,2),rim={};
for(var i2=0;i2<16;i2++){
 var aa=2*i2,bb=2*((i2+1)%16);
 rim[edgeKey(aa,bb)]=1;
 var cc2=2*i2+1,dd=2*((i2+1)%16)+1;
 rim[edgeKey(cc2,dd)]=1;
}
function rimLift(res){
 var m=0;
 for(var i=0;i<16;i++){m=Math.max(m,Math.abs(res.V[2*i].p.y),Math.abs(res.V[2*i+1].p.y-2))}
 return m;
}
var cylS=CC.subdivide(cyl,1),cylC=CC.subdivide(cyl,1,{crease:rim}),cylH=CC.subdivide(cyl,1,{crease:(function(){
 var h={};Object.keys(rim).forEach(function(k){h[k]=0.5});return h})()});
console.log('tube L1: smooth rim lift '+fmt(rimLift(cylS))+' / crease 0.5 '+fmt(rimLift(cylH))+' / crease 1 '+fmt(rimLift(cylC)));
console.log('tube L1 volume: smooth '+fmt(cylS.stats.volume)+' / crease 0.5 '+fmt(cylH.stats.volume)+' / crease 1 '+fmt(cylC.stats.volume)+
 ' (input '+fmt(CC.stats(cyl).volume)+')');
ok('a smooth tube pulls its rim off the cap plane',rimLift(cylS)>0.2,'lift='+fmt(rimLift(cylS)));
ok('creasing the rim at 1 holds the rim exactly on the cap plane',rimLift(cylC)<1e-12,'lift='+rimLift(cylC).toExponential(2));
ok('a crease at 0.5 lands between the two',rimLift(cylH)<rimLift(cylS)&&rimLift(cylH)>rimLift(cylC),
 'lift='+fmt(rimLift(cylH)));
ok('the tube stays closed and unflipped with and without the crease',
 cylS.stats.openEdges===0&&cylC.stats.openEdges===0&&cylS.stats.flippedFaces===0&&cylC.stats.flippedFaces===0);
// the app's own crease data is world-space segments; the adapter must land on the same edges
var segs=[];
for(var i3=0;i3<16;i3++){
 var a3=2*i3,b3=2*((i3+1)%16),c3=2*i3+1,d3=2*((i3+1)%16)+1;
 var pa=cyl.V[a3].p,pb=cyl.V[b3].p,pc=cyl.V[c3].p,pd=cyl.V[d3].p;
 segs.push([pa.x,pa.y,pa.z,pb.x,pb.y,pb.z,1]);
 segs.push([pc.x,pc.y,pc.z,pd.x,pd.y,pd.z,1]);
}
var cylSegs=CC.subdivide(cyl,1,{crease:CC.creasesFromSegments(cyl.V.map(function(v){return [v.p.x,v.p.y,v.p.z]}),cyl.F,segs)});
ok('the app\'s world-space crease segments give the same tube as edge weights',
 near(rimLift(cylSegs),rimLift(cylC),1e-12)&&near(cylSegs.stats.volume,cylC.stats.volume,1e-12),
 'lift='+fmt(rimLift(cylSegs))+' vol='+fmt(cylSegs.stats.volume));

// ===== 5. a face with a hole =====
console.log('\n== a face with a hole ==');
var ann=annulus(8,0.4,1);
var a1=CC.subdivide(ann,1);
console.log('ring face L1: F='+a1.stats.F+' open='+a1.stats.openEdges+' nonManifold='+a1.stats.nonManifold+
 ' quads='+a1.stats.quads+' volume='+fmt(a1.stats.volume));
ok('a ring face subdivides into quads round both of its rings',a1.stats.F===16&&a1.stats.quads===16,
 'F='+a1.stats.F);

// ===== 6. the cage (rings) form gives the same surface as the vert/face form =====
console.log('\n== the cage (rings) form ==');
var cb2=cube();
var cage={rings:cb2.F.map(function(f){
 return {v:f.v.map(function(i){var p=cb2.V[i].p;return [p.x,p.y,p.z]}),mat:0};
})};
var viaCage=CC.subdivide(cage,1);
ok('rings input matches V/F input exactly',
 viaCage.stats.V===levels[1].stats.V&&viaCage.stats.F===levels[1].stats.F&&
 near(viaCage.stats.volume,levels[1].stats.volume,1e-12),
 'V='+viaCage.stats.V+' F='+viaCage.stats.F+' vol='+fmt(viaCage.stats.volume));

// ===== 7. bad input is counted, not silently swallowed =====
console.log('\n== bad input ==');
var cbd=cube();
var dirty={V:cbd.V,F:cbd.F.concat([{v:[0,1,2,1]},{v:[0,1]},{v:[3,2,1,0,3]}])};
var st=CC.stats(dirty);
ok('a self-touching face and a 2-ring are dropped, a ring that closes on itself is kept',
 st.dropped===2&&st.F===7,'dropped='+st.dropped+' faces='+st.F);
var nm={V:quad.V.concat([{p:{x:0.5,y:0,z:0}},{p:{x:0.5,y:-1,z:0}}]),
 F:[{v:[0,1,2,3]},{v:[0,4,5,1]},{v:[1,4,5,0]}]};
ok('an edge with three faces is reported as non-manifold',CC.stats(nm).nonManifold===1,
 'nonManifold='+CC.stats(nm).nonManifold);

// ===== 8. determinism and the quad cap =====
console.log('\n== determinism and the quad cap ==');
var A=CC.subdivide(cube(),2),B=CC.subdivide(cube(),2);
var same=A.V.every(function(v,i){return v.p.x===B.V[i].p.x&&v.p.y===B.V[i].p.y&&v.p.z===B.V[i].p.z});
ok('the same mesh twice gives the same verts in the same order',same&&A.F.length===B.F.length);
var warned=null;
var big=grid(30,30,function(u,v){return [u,v,Math.sin(u*4)*Math.cos(v*4)]});
var capped=CC.subdivide(big,6,{limit:5000,onWarn:function(t){warned=t}});
ok('the quad cap stops a level that would be too big and says so',
 capped.level<6&&warned!==null,'stopped at level '+capped.level+' ('+capped.stats.F+' faces)');

// ===== 9. what it costs =====
console.log('\n== cost (node on this machine; a phone is slower) ==');
[[50,50],[100,100],[150,150]].forEach(function(sz){
 var m=grid(sz[0],sz[1],function(u,v){return [u,v,Math.sin(u*6)*Math.cos(v*6)*0.3]});
 var t0=process.hrtime.bigint();
 var r=CC.subdivide(m,1,{noStats:true});
 var t1=process.hrtime.bigint();
 var t2=process.hrtime.bigint();
 var r2=CC.subdivide(m,2,{noStats:true});
 var t3=process.hrtime.bigint();
 console.log(sz[0]+'x'+sz[1]+' quads in ('+(sz[0]*sz[1])+' faces): L1 -> '+r.faces+' faces '+
  (Number(t1-t0)/1e6).toFixed(0)+' ms, L2 -> '+r2.faces+' faces '+(Number(t3-t2)/1e6).toFixed(0)+' ms');
});

console.log('\n'+checks+' checks, '+fails+' failed');
process.exit(fails?1:0);
