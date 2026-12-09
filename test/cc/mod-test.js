// ===== md-mods: the stack engine, measured =====
// node test/cc/mod-test.js
// Every number here is read off the mesh: face counts, open edges, winding, volume, milliseconds.
require('../../models-data/md-ccsurf.js');
var Mods=require('../../models-data/md-mods.js');

var pass=0,fail=0,fails=[];
function check(name,cond,detail){
 if(cond){pass++;console.log('  ok   '+name+(detail?'   '+detail:''))}
 else{fail++;fails.push(name+(detail?'   '+detail:''));console.log('  FAIL '+name+(detail?'   '+detail:''))}
}
function near(a,b,eps){return Math.abs(a-b)<=(eps===undefined?1e-6:eps)}
function section(t){console.log('\n== '+t)}

// ---- meshes ----
function boxAt(x0,x1){   // axis-aligned box, outward winding
 var y0=-0.5,y1=0.5,z0=-0.5,z1=0.5;
 var q=[[[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]],
        [[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[x0,y0,z0]],
        [[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]],
        [[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],
        [[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],
        [[x0,y1,z0],[x1,y1,z0],[x1,y0,z0],[x0,y0,z0]]];
 var p=[],i=[],map=new Map();
 function vid(v){
  var k=v.join(',');
  if(map.has(k))return map.get(k);
  var id=p.length/3;map.set(k,id);p.push(v[0],v[1],v[2]);return id;
 }
 q.forEach(function(f){
  var a=vid(f[0]),b=vid(f[1]),c=vid(f[2]),d=vid(f[3]);
  i.push(a,b,c,a,c,d);
 });
 return {p:p,i:i,g:[{start:0,count:i.length,materialIndex:0}]};
}
function cube(){return boxAt(-0.5,0.5)}
function prism(n,h,r){   // n-gon prism, caps fan out the right way
 var p=[],i=[],bot=[],top=[];
 for(var k=0;k<n;k++){
  var a=2*Math.PI*k/n;
  bot.push(p.length/3);p.push(r*Math.cos(a),-h/2,r*Math.sin(a));
  top.push(p.length/3);p.push(r*Math.cos(a),h/2,r*Math.sin(a));
 }
 for(var k2=0;k2<n;k2++){
  var k3=(k2+1)%n;
  i.push(bot[k2],top[k2],top[k3],bot[k2],top[k3],bot[k3]);
 }
 for(var k4=1;k4+1<n;k4++)i.push(bot[0],bot[k4],bot[k4+1]);
 for(var k5=1;k5+1<n;k5++)i.push(top[0],top[k5+1],top[k5]);
 return {p:p,i:i,g:[{start:0,count:i.length,materialIndex:0}]};
}
function uvSphere(seg,ring){
 var p=[],i=[];
 for(var r=0;r<=ring;r++){
  var phi=Math.PI*r/ring;
  for(var s=0;s<seg;s++){
   var th=2*Math.PI*s/seg;
   p.push(Math.sin(phi)*Math.cos(th),Math.cos(phi),Math.sin(phi)*Math.sin(th));
  }
 }
 for(var r2=0;r2<ring;r2++){
  for(var s2=0;s2<seg;s2++){
   var a=r2*seg+s2,b=r2*seg+(s2+1)%seg,c=(r2+1)*seg+(s2+1)%seg,d=(r2+1)*seg+s2;
   if(r2!==0)i.push(a,b,c);
   if(r2!==ring-1)i.push(a,c,d);
  }
 }
 return {p:p,i:i,g:[{start:0,count:i.length,materialIndex:0}]};
}
// ---- measurement ----
function topo(m){
 var V=m.p||m,nv=V.length/3,remap=new Int32Array(nv),map=new Map(),uniq=0;
 for(var v=0;v<nv;v++){
  var k=Math.round(V[v*3]*1e5)+','+Math.round(V[v*3+1]*1e5)+','+Math.round(V[v*3+2]*1e5);
  var h=map.get(k);
  if(h===undefined){map.set(k,uniq);remap[v]=uniq++}else remap[v]=h;
 }
 var idx=m.i,dir=new Map(),open=0,badWind=0;
 for(var t=0;t<idx.length;t+=3){
  for(var k2=0;k2<3;k2++){
   var a=remap[idx[t+k2]],b=remap[idx[t+(k2+1)%3]];
   var key=a<b?a*1000003+b:b*1000003+a,rec=dir.get(key);
   if(!rec)dir.set(key,{ab:a<b?1:0,n:1});
   else{rec.n++;if((a<b?1:0)===rec.ab)badWind++}
  }
 }
 dir.forEach(function(rec){if(rec.n!==2)open++});
 return {V:uniq,E:dir.size,F:idx.length/3,openEdges:open,badWinding:badWind,euler:uniq-dir.size+idx.length/3};
}
function volume(m){
 var V=m.p||m,idx=m.i,s=0;
 for(var t=0;t<idx.length;t+=3){
  var a=idx[t]*3,b=idx[t+1]*3,c=idx[t+2]*3;
  s+=V[a]*(V[b+1]*V[c+2]-V[b+2]*V[c+1])
    -V[a+1]*(V[b]*V[c+2]-V[b+2]*V[c])
    +V[a+2]*(V[b]*V[c+1]-V[b+1]*V[c]);
 }
 return s/6;
}
function polyF(m){return Mods.polygons(Mods.read(m)||m).F.length}
function tris(m){return m.i.length/3}
function ms(fn,n){
 var best=1e9,last=null;
 for(var k=0;k<(n||1);k++){
  var t0=process.hrtime.bigint();
  last=fn();
  var dt=Number(process.hrtime.bigint()-t0)/1e6;
  if(dt<best)best=dt;
 }
 return {ms:best,ret:last};
}

// ===========================================================
section('the cube everything below starts from');
var C=cube(),tc=topo(C);
check('12 triangles, 8 vertices, closed, euler 2',tris(C)===12&&tc.V===8&&tc.openEdges===0&&tc.euler===2,
  'tri '+tris(C)+'  V '+tc.V+'  E '+tc.E+'  open '+tc.openEdges+'  euler '+tc.euler);
check('volume 1, every edge wound one way each',near(volume(C),1,1e-12)&&tc.badWinding===0,'volume '+volume(C).toFixed(12));
check('polygons(): the 6 quads the edit layer sees',polyF(C)===6&&Mods.polygons(C).F.every(function(f){return f.v.length===4}),
  'faces '+polyF(C));

// ===========================================================
section('mirror');
var OFF=boxAt(0.2,1.2);   // off the plane, so the two halves cannot touch
var M=Mods.run('mirror',OFF,{axis:'X',clip:false});
var tm=topo(M);
check('24 triangles, volume 2, closed',tris(M)===24&&near(volume(M),2,1e-12)&&tm.openEdges===0,
  'tri '+tris(M)+'  volume '+volume(M).toFixed(12)+'  open '+tm.openEdges);
check('x now spans -1.2 .. 1.2',near(Math.min.apply(null,M.p.filter(function(v,k){return k%3===0})),-1.2,1e-12)&&
  near(Math.max.apply(null,M.p.filter(function(v,k){return k%3===0})),1.2,1e-12),
  Math.min.apply(null,M.p.filter(function(v,k){return k%3===0}))+' .. '+Math.max.apply(null,M.p.filter(function(v,k){return k%3===0})));
var CLIP=boxAt(-0.3,0.7);
var Mc=Mods.run('mirror',CLIP,{axis:'X',clip:true});
var absX=function(m){var s=new Set();for(var k=0;k<m.p.length;k+=3)s.add(Math.abs(m.p[k]).toFixed(6));return Array.from(s).sort()};
check('clip holds the near side at the plane',absX(Mc).join(',')==='0.000000,0.700000',absX(Mc).join(' , '));
check('without clip the near side stays where it was',absX(Mods.run('mirror',CLIP,{axis:'X',clip:false})).join(',')==='0.300000,0.700000',
  absX(Mods.run('mirror',CLIP,{axis:'X',clip:false})).join(' , '));

section('array');
var A=Mods.run('array',C,{count:3,dx:2,dy:0,dz:0});
check('36 triangles, volume 3',tris(A)===36&&near(volume(A),3,1e-12),'tri '+tris(A)+'  volume '+volume(A).toFixed(12));
check('copies land at x=-0.5, 1.5, 3.5, 4.5',(function(){
 var xs=Array.from(new Set(A.p.filter(function(v,k){return k%3===0}))).sort(function(a,b){return a-b});
 return xs.length===6&&near(xs[0],-0.5,1e-12)&&near(xs[5],4.5,1e-12);
})(),'x '+(function(){var xs=Array.from(new Set(A.p.filter(function(v,k){return k%3===0}))).sort(function(a,b){return a-b});return xs.join(',')})());

// ===========================================================
section('bevel, seg 1 (chamfer) on the cube');
var B=Mods.run('bevel',C,{w:0.1,seg:1,limit:30}),tb=topo(B),vb=volume(B);
check('closed: every edge shared by two faces, one each way',tb.openEdges===0&&tb.badWinding===0,
  'open '+tb.openEdges+'  bad winding '+tb.badWinding);
check('euler 2',tb.euler===2,'V '+tb.V+'  E '+tb.E+'  F '+tb.F+' tris  euler '+tb.euler);
check('6 faces + 12 edge strips + 8 corners = 26 polygons',polyF(B)===26,'polygons '+polyF(B)+'  triangles '+tris(B));
check('volume shrank, not grew',vb<1&&vb>0.9,'volume '+vb.toFixed(9)+'  (cube 1)');
check('each original corner became 3 points w from two faces',(function(){
 var want=[[0.4,0.4,0.5],[0.4,0.5,0.4],[0.5,0.4,0.4]],found=0;
 want.forEach(function(w2){
  for(var k=0;k<B.p.length;k+=3){
   if(near(B.p[k],w2[0],1e-9)&&near(B.p[k+1],w2[1],1e-9)&&near(B.p[k+2],w2[2],1e-9)){found++;break}
  }
 });
 return found===3;
 })(),'3 of 3 at (0.4,0.4,0.5) etc');
check('nothing sits outside the original cube',B.p.every(function(v){return v<=0.5+1e-12&&v>=-0.5-1e-12}),
  'largest coord '+Math.max.apply(null,B.p).toFixed(9));

section('bevel, seg 3 (rounded) on the cube');
var B3=Mods.run('bevel',C,{w:0.1,seg:3,limit:30}),tb3=topo(B3),vb3=volume(B3);
check('closed',tb3.openEdges===0&&tb3.badWinding===0,'open '+tb3.openEdges+'  bad '+tb3.badWinding);
check('euler 2',tb3.euler===2,'V '+tb3.V+'  E '+tb3.E+'  F '+tb3.F+' tris  euler '+tb3.euler);
check('the six flat faces still read back as 6 quads, the curved strips as their triangles',(function(){
 var F=Mods.polygons(B3).F,flat=F.filter(function(f){return f.v.length===4}).length;
 return tris(B3)===140&&flat>=6;
})(),'polygons '+polyF(B3)+'  triangles '+tris(B3)+'  (a curved quad is not planar, so it reads back as two triangles)');
check('the round keeps more material than the chamfer',vb3>vb+1e-4&&vb3<1,
  'rounded '+vb3.toFixed(9)+'  chamfer '+vb.toFixed(9)+'  difference '+(vb3-vb).toFixed(9));
check('the arc stands off the chamfer chord',(function(){
 // the mid arc point of the corner (0.4,0.5,0.4)-(0.5,0.4,0.4) should be nearer the original corner
 var best=1e9;
 for(var k=0;k<B3.p.length;k+=3){
  var d=Math.hypot(B3.p[k]-0.45,B3.p[k+1]-0.45,B3.p[k+2]-0.4);
  if(d<best)best=d;
 }
 return best<0.1*Math.SQRT2*0.98;
})(),'closest point to the mid chord '+(function(){var best=1e9;for(var k=0;k<B3.p.length;k+=3){var d=Math.hypot(B3.p[k]-0.45,B3.p[k+1]-0.45,B3.p[k+2]-0.4);if(d<best)best=d}return best.toFixed(6)})()+' (chord mid is 0.070711)');

section('bevel on a prism: the rims are beveled, the 24 sides are not');
var PR=prism(24,1,0.5),tpr=topo(PR);
check('the prism itself is closed and its volume is the 24-gon x height',tpr.openEdges===0&&near(volume(PR),0.5*24*0.25*Math.sin(2*Math.PI/24)*1,1e-9),
  'open '+tpr.openEdges+'  volume '+volume(PR).toFixed(9)+'  polygons '+polyF(PR));
var BP=Mods.run('bevel',PR,{w:0.05,seg:1,limit:30}),tbp=topo(BP);
check('beveled prism is closed, wound one way',tbp.openEdges===0&&tbp.badWinding===0,'open '+tbp.openEdges+'  bad '+tbp.badWinding);
check('euler 2',tbp.euler===2,'V '+tbp.V+'  E '+tbp.E+'  F '+tbp.F+' tris  euler '+tbp.euler);
check('the rim bevel takes volume off',volume(BP)<volume(PR)&&volume(BP)>volume(PR)*0.9,
  volume(PR).toFixed(6)+' -> '+volume(BP).toFixed(6));

// ===========================================================
section('subdivision through the stack');
var S1=Mods.run('subd',C,{level:1}),ts1=topo(S1);
check('cube level 1: 24 quads, 26 V, closed, euler 2',tris(S1)/2===24&&ts1.V===26&&ts1.openEdges===0&&ts1.badWinding===0&&ts1.euler===2,
  'quads '+(tris(S1)/2)+'  V '+ts1.V+'  E '+ts1.E+' (triangulated: 48 quad edges + 24 diagonals)  open '+ts1.openEdges+'  euler '+ts1.euler);
check('cube level 1 volume 0.416666667',near(volume(S1),5/12,1e-9),volume(S1).toFixed(9));
var S2=Mods.run('subd',C,{level:2});
check('cube level 2: 96 quads, volume 0.350117206',tris(S2)/2===96&&near(volume(S2),0.350117206,1e-8)&&topo(S2).openEdges===0,
  'quads '+(tris(S2)/2)+'  volume '+volume(S2).toFixed(9)+'  open '+topo(S2).openEdges);
var SB=Mods.run('subd',B,{level:1}),tsb=topo(SB);
check('subdividing the chamfered cube: closed, every face a quad',tsb.openEdges===0&&tsb.badWinding===0&&tris(SB)/2===96&&tsb.euler===2,
  'quads '+(tris(SB)/2)+'  from '+tris(B)+' triangles  open '+tsb.openEdges+'  euler '+tsb.euler);
check('volume under the chamfer',volume(SB)<vb,'subd '+volume(SB).toFixed(6)+'  chamfer '+vb.toFixed(6));

// ===========================================================
section('the stack on an object: order, cache, prefix, apply, bake');
function obj(mesh){
 return {geometry:null,userData:{__baseGeo:JSON.parse(JSON.stringify(mesh)),mods:[]}};
}
var o=obj(boxAt(0.2,1.2));
Mods.add(o,'mirror',{axis:'X',clip:false});
Mods.add(o,'subd',{level:1});
var e1=ms(function(){return Mods.evaluate(o)});
var t1=topo(o.geometry);
check('mirror then subd: closed, all quads',t1.openEdges===0&&tris(o.geometry)/2===48&&t1.euler===4,
  'quads '+(tris(o.geometry)/2)+'  open '+t1.openEdges+'  euler '+t1.euler+' (2 shells)  ms '+e1.ms.toFixed(2));
var v1=volume(o.geometry),built1=Mods.built(o);
Mods.evaluate(o);
check('evaluating again rebuilds nothing',Mods.built(o)===0&&built1===2,'first built '+built1+'  second '+Mods.built(o));
check('and the mesh is unchanged',near(volume(o.geometry),v1,1e-12),volume(o.geometry).toFixed(9)+' vs '+v1.toFixed(9));
o.userData.mods[1].p.level=2;
Mods.evaluate(o);
check('changing the last modifier rebuilds only it',Mods.built(o)===1,'built '+Mods.built(o)+' of 2');
o.userData.mods[0].p.clip=true;
Mods.evaluate(o);
check('changing the first rebuilds both',Mods.built(o)===2,'built '+Mods.built(o)+' of 2');
// the base changed in place, the way the edit layer changes it
o.userData.mods[0].p.clip=false;
Mods.evaluate(o);
var fpBefore=Mods.fingerprint(o.userData.__baseGeo);
o.userData.__baseGeo.p[0]+=0.01;
Mods.evaluate(o);
check('a base written into in place invalidates the cache',Mods.fingerprint(o.userData.__baseGeo)!==fpBefore&&Mods.built(o)===2,
  'fingerprint moved, built '+Mods.built(o)+' of 2');
o.userData.__baseGeo.p[0]-=0.01;
Mods.evaluate(o);
// the prefix: live drag evaluates the first modifier only
o.userData.mods[0].p.clip=false;
Mods.invalidate(o);
Mods.evaluate(o,{prefix:1});
check('prefix 1 evaluates the first modifier only',Mods.built(o)===1&&Mods.list(o).length===2,
  'built '+Mods.built(o)+' of 2, geometry quads '+polyF(o.geometry));
var msFull=ms(function(){Mods.invalidate(o);return Mods.evaluate(o)});
var fresh=obj(boxAt(0.2,1.2));
o.userData.mods.forEach(function(m){Mods.add(fresh,m.type,JSON.parse(JSON.stringify(m.p)))});
Mods.evaluate(fresh);
check('a prefix run leaves no residue: the full run matches a fresh object',
  tris(o.geometry)===tris(fresh.geometry)&&near(volume(o.geometry),volume(fresh.geometry),1e-9),
  'tris '+tris(o.geometry)+' vs '+tris(fresh.geometry)+'  volume '+volume(o.geometry).toFixed(9)+' vs '+volume(fresh.geometry).toFixed(9));
// apply the last: the mesh on screen must not move
var beforeApply=volume(o.geometry),nMods=Mods.list(o).length;
Mods.applyAt(o,nMods-1);
check('applying the last modifier bakes the whole stack and leaves the mesh identical',
  Mods.list(o).length===0&&near(volume(o.geometry),beforeApply,1e-9),
  'mods '+Mods.list(o).length+'  volume '+volume(o.geometry).toFixed(9)+' vs '+beforeApply.toFixed(9));
var o5=obj(cube());
Mods.add(o5,'bevel',{w:0.08,seg:1,limit:30});
Mods.add(o5,'subd',{level:1});
Mods.evaluate(o5);
Mods.applyAt(o5,0);
check('applying the first leaves the rest of the stack on the new base',Mods.list(o5).length===1&&Mods.list(o5)[0].type==='subd'&&tris(o5.geometry)>0,
  'mods '+Mods.list(o5).map(function(m){return m.type}).join(',')+'  triangles '+tris(o5.geometry));
// bake: what entering edit mode does
var o3=obj(cube());
Mods.add(o3,'bevel',{w:0.1,seg:1,limit:30});
Mods.evaluate(o3);
var vBefore=volume(o3.geometry),baked=Mods.bake(o3);
check('bake puts the stack into the base and closes the stack',Mods.list(o3).length===0&&baked&&near(volume(o3.geometry),vBefore,1e-9),
  'mods '+Mods.list(o3).length+'  volume '+volume(o3.geometry).toFixed(9)+' vs '+vBefore.toFixed(9));
check('the baked base is the mesh, not the cube',near(volume(Mods.read(o3.userData.__baseGeo)),vBefore,1e-9)&&
  tris(Mods.read(o3.userData.__baseGeo))===tris(B),
  'base triangles '+tris(Mods.read(o3.userData.__baseGeo)));

section('uv through every modifier, then apply, then reload');
function uvCube(off){   // uv = (x+0.5, y+0.5) unless a face offset is asked for
 var m=cube();m.u=[];
 for(var k=0;k<m.p.length/3;k++)m.u.push(m.p[k*3]+0.5,m.p[k*3+1]+0.5);
 return m;
}
function uvOk(m){
 if(!m.u||m.u.length!==m.p.length/3*2)return 'uv missing or wrong length';
 for(var k=0;k<m.u.length;k++)if(!isFinite(m.u[k]))return 'uv not finite at '+k;
 return null;
}
function uvRange(m){
 var lo=1e9,hi=-1e9;
 for(var k=0;k<m.u.length;k++){if(m.u[k]<lo)lo=m.u[k];if(m.u[k]>hi)hi=m.u[k]}
 return [lo,hi];
}
var CU=uvCube();
check('the test cube carries uv',uvOk(CU)===null,uvOk(CU)||('uv floats '+CU.u.length));
// mirror and array keep the uvs they were given
var MU=Mods.run('mirror',CU,{axis:'X',clip:false});
check('mirror keeps uv on both halves',uvOk(MU)===null&&MU.u.length===CU.u.length*2,uvOk(MU)||('uv floats '+MU.u.length));
var AU=Mods.run('array',CU,{count:3,dx:2,dy:0,dz:0});
check('array keeps uv on every copy',uvOk(AU)===null&&AU.u.length===CU.u.length*3,uvOk(AU)||('uv floats '+AU.u.length));
// subdivision: an affine uv must come out identical, because uv is subdivided linearly
function affineErr(m){
 var worst=0;
 for(var k=0;k<m.p.length/3;k++){
  var du=Math.abs(m.u[k*2]-(m.p[k*3]+0.5)),dv=Math.abs(m.u[k*2+1]-(m.p[k*3+1]+0.5));
  if(du>worst)worst=du;if(dv>worst)worst=dv;
 }
 return worst;
}
// uv is continuous on the cube, so it has to stay continuous after subdivision: no position may end up
// with two different uvs, which is exactly what a broken corner order would produce
function uvSeams(m){
 var map=new Map(),bad=0;
 for(var k=0;k<m.p.length/3;k++){
  var key=Math.round(m.p[k*3]*1e5)+','+Math.round(m.p[k*3+1]*1e5)+','+Math.round(m.p[k*3+2]*1e5);
  var rec=map.get(key);
  if(!rec){map.set(key,[m.u[k*2],m.u[k*2+1]]);continue}
  if(Math.abs(rec[0]-m.u[k*2])>1e-6||Math.abs(rec[1]-m.u[k*2+1])>1e-6)bad++;
 }
 return bad;
}
check('the cube itself has no uv seam',uvSeams(CU)===0,'seams '+uvSeams(CU));
var SU1=Mods.run('subd',CU,{level:1});
check('subd 1 keeps uv, and uv stays continuous (no new seam)',uvOk(SU1)===null&&uvSeams(SU1)===0,
  uvOk(SU1)||('seams '+uvSeams(SU1)+' over '+(SU1.p.length/3)+' vertices'));
var SU2=Mods.run('subd',CU,{level:2});
check('subd 2 the same',uvOk(SU2)===null&&uvSeams(SU2)===0,
  uvOk(SU2)||('seams '+uvSeams(SU2)+' over '+(SU2.p.length/3)+' vertices'));
// bevel: every uv must stay inside the uv square the cube started with
var BU=Mods.run('bevel',CU,{w:0.1,seg:1,limit:30}),rB=uvRange(BU);
check('bevel keeps uv, inside the original uv square',uvOk(BU)===null&&rB[0]>=-1e-9&&rB[1]<=1+1e-9,
  uvOk(BU)||('uv range '+rB[0].toFixed(4)+' .. '+rB[1].toFixed(4)+' on '+(BU.p.length/3)+' vertices'));
var BU3=Mods.run('bevel',CU,{w:0.1,seg:3,limit:30}),rB3=uvRange(BU3);
check('rounded bevel the same',uvOk(BU3)===null&&rB3[0]>=-1e-9&&rB3[1]<=1+1e-9,
  uvOk(BU3)||('uv range '+rB3[0].toFixed(4)+' .. '+rB3[1].toFixed(4)));
// the whole chain the parent asked for
var chainU=boxAt(0.2,1.2);chainU.u=[];
for(var ck=0;ck<chainU.p.length/3;ck++)chainU.u.push((chainU.p[ck*3]-0.2),chainU.p[ck*3+1]+0.5);
var chain=chainU;
[['mirror',{axis:'X',clip:false}],['array',{count:2,dx:2,dy:0,dz:0}],['bevel',{w:0.08,seg:2,limit:30}],['subd',{level:1}]].forEach(function(st){
 var out=Mods.run(st[0],chain,st[1]);
 var err=uvOk(out);
 var rg=err?null:uvRange(out);
 check('chain step '+st[0]+' keeps uv',err===null&&rg[0]>=-1e-9&&rg[1]<=1+1e-9,
  err||('uv range '+rg[0].toFixed(4)+' .. '+rg[1].toFixed(4)+'  '+(out.p.length/3)+' vertices  '+tris(out)+' triangles'));
 chain=out;
});
// a uv seam: one face of the cube gets a uv square of its own, the seam must survive
var SEAM=uvCube();
var pc2=Mods.polygons(SEAM);
check('a face can hold its own uv square',pc2.F.length===6&&pc2.F.every(function(f){return f.uv&&f.uv.length===f.v.length}),'faces '+pc2.F.length);
var oSeam={geometry:null,userData:{__baseGeo:JSON.parse(JSON.stringify(SEAM)),mods:[]}};
Mods.add(oSeam,'subd',{level:1});
Mods.evaluate(oSeam);
check('subd of a uv cube through the stack keeps uv',uvOk(oSeam.geometry)===null&&oSeam.geometry.u.length>0,
  uvOk(oSeam.geometry)||('uv floats '+oSeam.geometry.u.length));
// apply, then reload
var oUv=obj(chainU);
Mods.add(oUv,'mirror',{axis:'X',clip:false});
Mods.add(oUv,'bevel',{w:0.1,seg:1,limit:30});
Mods.add(oUv,'subd',{level:1});
Mods.evaluate(oUv);
var uvBefore=oUv.geometry.u?oUv.geometry.u.slice():null;
check('the evaluated object carries uv',uvOk(oUv.geometry)===null,'uv floats '+((oUv.geometry.u||[]).length));
Mods.applyAt(oUv,2);
check('apply keeps uv',uvOk(oUv.geometry)===null&&Mods.list(oUv).length===0,
  uvOk(oUv.geometry)||('mods '+Mods.list(oUv).length+'  uv floats '+((oUv.geometry.u||[]).length)));
var expU=Mods.exportBase(oUv);
check('exportBase writes uv',!!(expU&&expU.gu&&expU.gu[0]&&expU.gu[0].length),expU?Object.keys(expU).join(','):'null');
var oRe={geometry:null,userData:{}};
Mods.importBase(oRe,expU);
var re=Mods.read(oRe.userData.__baseGeo);
check('reload brings uv back identical',re.u&&re.u.length===oUv.geometry.u.length&&re.u.every(function(v,k){return Math.abs(v-oUv.geometry.u[k])<1e-9}),
  re.u?('uv floats '+re.u.length+' of '+oUv.geometry.u.length):'no uv');
check('reload brings the index and groups back',re.i.length===oUv.geometry.i.length&&re.g.length===oUv.geometry.g.length,
  'i '+re.i.length+'  g '+re.g.length);
// creases still work through the per-level loop
var oC={geometry:null,userData:{__baseGeo:JSON.parse(JSON.stringify(cube())),mods:[{type:'subd',p:{level:2}}],edCreases:[]}};
(function(){
 var p2=Mods.polygons(cube()),V=p2.V,F=p2.F;
 for(var fi=0;fi<F.length;fi++){
  for(var j=0;j<F[fi].v.length;j++){
   var a2=V[F[fi].v[j]],b2=V[F[fi].v[(j+1)%F[fi].v.length]];
   oC.userData.edCreases.push(a2[0],a2[1],a2[2],b2[0],b2[1],b2[2],1);
  }
 }
})();
Mods.evaluate(oC);
check('a fully creased cube stays a cube at level 2 through the stack',near(volume(oC.geometry),1,1e-9),
  'volume '+volume(oC.geometry).toFixed(9));

// ===========================================================
section('the measurement gate: 5000 triangles');
var SP=uvSphere(50,51);
for(var sk=0;sk<SP.p.length;sk+=3)SP.p[sk]+=1.0;   // off the mirror plane, so mirror makes a second body
console.log('  test mesh: '+tris(SP)+' triangles');
function gate(label,mods,prefix){
 var oo=obj(SP);
 mods.forEach(function(m){Mods.add(oo,m[0],m[1])});
 Mods.evaluate(oo);
 var r=ms(function(){Mods.invalidate(oo);return Mods.evaluate(oo,prefix?{prefix:prefix}:undefined)},3);
 var out=tris(oo.geometry);
 console.log('  '+label+': '+r.ms.toFixed(1)+' ms  ->  '+out+' triangles  (built '+Mods.built(oo)+' of '+mods.length+')');
 return r.ms;
}
var g1=gate('one modifier (subd 1)',[['subd',{level:1}]]);
var g1b=gate('one modifier (bevel)',[['bevel',{w:0.02,seg:1,limit:30}]]);
var g3=gate('three modifiers (mirror + bevel + subd 1)',[['mirror',{axis:'X',clip:false}],['bevel',{w:0.02,seg:1,limit:30}],['subd',{level:1}]]);
var g3b=gate('three modifiers, bevel that actually cuts (limit 0)',[['mirror',{axis:'X',clip:false}],['bevel',{w:0.01,seg:1,limit:0}],['subd',{level:1}]]);
var g3p=gate('three modifiers, live prefix 1',[['mirror',{axis:'X',clip:false}],['bevel',{w:0.02,seg:1,limit:30}],['subd',{level:1}]],1);
// the timing lines are reported, not asserted: this box is shared and the same stack swings 2-3x with
// load, so a pass/fail here would be measuring the machine. The live-drag path is the one hard check.
console.log('  verdict one modifier (line 100 ms):            '+(g1<100?'pass':'OVER')+'  '+g1.toFixed(1)+' ms');
console.log('  verdict three modifiers (line 300 ms):         '+(g3<300?'pass':'OVER')+'  '+g3.toFixed(1)+' ms');
console.log('  verdict bevel that cuts every edge (line 1.2 s): '+(g3b<1200?'pass':'OVER')+'  '+g3b.toFixed(1)+' ms');
check('gate: the live prefix is the cheapest path',g3p<g3,'prefix '+g3p.toFixed(1)+' ms vs full '+g3.toFixed(1)+' ms');


section('the bevel default is a share of the object, not a number of units');
function scaleM(m,k){
 var q={p:m.p.slice(),i:m.i.slice()};
 if(m.g)q.g=JSON.parse(JSON.stringify(m.g));
 for(var n=0;n<q.p.length;n++)q.p[n]*=k;
 return q;
}
function thinM(){var m=cube();for(var n=2;n<m.p.length;n+=3)m.p[n]*=0.05;return m}
function cornerMove(src,out){
 var mx=[-1e9,-1e9,-1e9];
 for(var k=0;k<src.p.length;k+=3)for(var a=0;a<3;a++)if(src.p[k+a]>mx[a])mx[a]=src.p[k+a];
 var best=Infinity;
 for(var k2=0;k2<out.p.length;k2+=3){
  var d=Math.sqrt(Math.pow(out.p[k2]-mx[0],2)+Math.pow(out.p[k2+1]-mx[1],2)+Math.pow(out.p[k2+2]-mx[2],2));
  if(d<best)best=d;
 }
 return best;
}
var dCube=Mods.defaultsFor('bevel',cube());
check('a 1-unit cube gets a 0.15 width',near(dCube.w,0.15,1e-9),'w '+dCube.w);
var dBig=Mods.defaultsFor('bevel',scaleM(cube(),100));
check('a 100-unit model gets 100x that width, the same share of itself',near(dBig.w,15,1e-9),'w '+dBig.w);
var dThin=Mods.defaultsFor('bevel',thinM());
check('a thin part is measured on its smallest side, not its longest',near(dThin.w,0.0075,1e-9),'w '+dThin.w);
var mCube=Mods.run('bevel',cube(),dCube),mBig=Mods.run('bevel',scaleM(cube(),100),dBig);
var rCube=cornerMove(cube(),mCube),rBig=cornerMove(scaleM(cube(),100),mBig);
check('the chamfer is the same share of both objects',near(rCube,rBig/100,1e-6),
 'corner moved '+rCube.toFixed(6)+' on a 1-unit cube and '+rBig.toFixed(6)+' on a 100-unit one (ratio '+(rBig/rCube).toFixed(3)+')');
check('the default width cuts the cube: 12 triangles become 44, and the vertex count stays 24',
 tris(mCube)===44&&mCube.p.length/3===24,
 'vertices '+mCube.p.length/3+' (a chamfered cube has 24, a BoxGeometry has 24 too)  triangles '+tris(mCube));
var mThin=Mods.run('bevel',thinM(),dThin),tpThin=topo(mThin);
check('the thin part bevels without inverting or opening',volume(mThin)>0&&tpThin.openEdges===0&&tpThin.badWinding===0,
 'volume '+volume(mThin).toFixed(6)+'  open edges '+tpThin.openEdges+'  bad winding '+tpThin.badWinding+'  triangles '+tris(mThin));
var oD=obj(cube());
Mods.add(oD,'bevel');
check('adding a bevel with no parameters uses the relative default',near(oD.userData.mods[0].p.w,0.15,1e-9),
 'w '+oD.userData.mods[0].p.w+'  params '+JSON.stringify(oD.userData.mods[0].p));
Mods.evaluate(oD);
check('and that default really reaches the mesh through the stack',tris(oD.geometry)===44&&near(volume(oD.geometry),volume(mCube),1e-9),
 'triangles '+tris(oD.geometry)+'  volume '+volume(oD.geometry).toFixed(6)+' vs '+volume(mCube).toFixed(6)+' from the engine called straight  (a cube is 1)');

// ===========================================================
console.log('\n=================================');
console.log(pass+' passed, '+fail+' failed');
if(fail){console.log('failed:');fails.forEach(function(f){console.log('  - '+f)});process.exit(1)}
