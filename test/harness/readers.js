module.exports = {
 face: function(){
  window.__f=function(){
   const V=new Map();edApi.edges().forEach(e=>{V.set(e.a,e.pa);V.set(e.b,e.pb)});
   const kp=q=>Math.round(q[0]*1e4)+','+Math.round(q[1]*1e4)+','+Math.round(q[2]*1e4);
   const fl=edApi.faceLoops()||[];
   const pts=new Set(),edges=new Set(),deg=new Map(),fh={};
   fl.forEach(l=>{const n=(l||[]).length;if(!n)return;fh[n]=(fh[n]||0)+1;
    for(let i=0;i<n;i++){const a=l[i],b=l[(i+1)%n];const pa=V.get(a),pb=V.get(b);
     if(!pa||!pb)continue;const ka=kp(pa),kb=kp(pb);pts.add(ka);
     if(ka!==kb){const kk=ka<kb?ka+'|'+kb:kb+'|'+ka;
      if(!edges.has(kk)){edges.add(kk);deg.set(ka,(deg.get(ka)||0)+1);deg.set(kb,(deg.get(kb)||0)+1)}}}});
   const vh={};deg.forEach(d=>{vh[d]=(vh[d]||0)+1});
   const st=edApi.state();
   const sizes={tris:fh[3]||0,quads:fh[4]||0,ngons:Object.keys(fh).reduce((a,k)=>a+(+k>4?fh[k]:0),0)};
   const es=edApi.edges();let open=0,over=0;es.forEach(e=>{if(e.t===1)open++;else if(e.t>2)over++});
   return {F:st.F,V:st.V,T:st.T,verts:pts.size,edges:edges.size,tris:sizes.tris,quads:sizes.quads,ngons:sizes.ngons,faceSizes:fh,valence:vh,open,over};
  };
 },
 cage: function(){
  window.__c=function(){
   const rings=[];window.__car.traverse(x=>{if(x.isMesh&&!x.userData.shadow&&x.userData.edCage&&x.userData.edCage.rings)rings.push(...x.userData.edCage.rings)});
   const kp=q=>Math.round(q[0]*1e4)+','+Math.round(q[1]*1e4)+','+Math.round(q[2]*1e4);
   const pts=new Set(),edges=new Set(),deg=new Map(),h={};
   rings.forEach(r=>{const v=r.v||[];h[v.length]=(h[v.length]||0)+1;
    for(let i=0;i<v.length;i++){const a=kp(v[i]),b=kp(v[(i+1)%v.length]);pts.add(a);
     if(a!==b){const kk=a<b?a+'|'+b:b+'|'+a;if(!edges.has(kk)){edges.add(kk);deg.set(a,(deg.get(a)||0)+1);deg.set(b,(deg.get(b)||0)+1)}}}});
   const vh={};deg.forEach(d=>{vh[d]=(vh[d]||0)+1});
   return {rings:rings.length,sizeHist:h,pts:pts.size,edges:edges.size,valence:vh};
  };
 }
,
 tri: function(){
  window.__tri=function(){
   const ms=[];window.__car.traverse(x=>{if(x.isMesh&&!x.userData.shadow&&x.geometry&&x.geometry.attributes.position)ms.push(x)});
   const kp=(P,i)=>Math.round(P.getX(i)*1e4)+','+Math.round(P.getY(i)*1e4)+','+Math.round(P.getZ(i)*1e4);
   const res={meshes:ms.length,tris:0,edges:0,open:0,over:0,openGlobal:0,overGlobal:0,rings:0,ringEdges:0,ringOpen:0,ringOver:0};
   const em=new Map(),gm=new Map();
   ms.forEach(m=>{
    const g=m.geometry,P=g.attributes.position,ix=g.index;
    const n=ix?ix.count:P.count;
    const id=i=>ix?ix.getX(i):i;
    for(let i=0;i+2<n;i+=3){
     const ks=[kp(P,id(i)),kp(P,id(i+1)),kp(P,id(i+2))];
     if(ks[0]===ks[1]||ks[1]===ks[2]||ks[0]===ks[2])continue;
     res.tris++;
     for(let j=0;j<3;j++){const a=ks[j],b=ks[(j+1)%3];const k=a<b?a+'|'+b:b+'|'+a;
      em.set(k,(em.get(k)||0)+1);gm.set(k,(gm.get(k)||0)+1)}
    }
   });
   em.forEach(v=>{res.edges++;if(v===1)res.open++;else if(v>2)res.over++});
   gm.forEach(v=>{if(v===1)res.openGlobal++;else if(v>2)res.overGlobal++});
   const rm=new Map();
   ms.forEach(m=>{const rr=(m.userData&&m.userData.edCage&&m.userData.edCage.rings)||[];
    rr.forEach(r=>{const v=r.v||[];res.rings++;
     for(let i=0;i<v.length;i++){const a=v[i],b=v[(i+1)%v.length];
      const ka=Math.round(a[0]*1e4)+','+Math.round(a[1]*1e4)+','+Math.round(a[2]*1e4);
      const kb=Math.round(b[0]*1e4)+','+Math.round(b[1]*1e4)+','+Math.round(b[2]*1e4);
      if(ka===kb)continue;const k=ka<kb?ka+'|'+kb:kb+'|'+ka;rm.set(k,(rm.get(k)||0)+1)}})});
   rm.forEach(v=>{res.ringEdges++;if(v===1)res.ringOpen++;else if(v>2)res.ringOver++});
   return res;
  };
 }
,
 loops: function(){
  window.__loops=function(){
   const ms=[];window.__car.traverse(x=>{if(x.isMesh&&!x.userData.shadow&&x.geometry&&x.geometry.attributes.position)ms.push(x)});
   const kp=(P,i)=>[Math.round(P.getX(i)*1e4),Math.round(P.getY(i)*1e4),Math.round(P.getZ(i)*1e4)];
   const em=new Map(),pos=new Map();
   const key=q=>q[0]+','+q[1]+','+q[2];
   ms.forEach(m=>{const g=m.geometry,P=g.attributes.position,ix=g.index;
    const n=ix?ix.count:P.count;const id=i=>ix?ix.getX(i):i;
    for(let i=0;i+2<n;i+=3){
     const ks=[kp(P,id(i)),kp(P,id(i+1)),kp(P,id(i+2))];
     if(key(ks[0])===key(ks[1])||key(ks[1])===key(ks[2])||key(ks[0])===key(ks[2]))continue;
     ks.forEach(q=>{if(!pos.has(key(q)))pos.set(key(q),q)});
     for(let j=0;j<3;j++){const a=key(ks[j]),b=key(ks[(j+1)%3]);const k=a<b?a+'|'+b:b+'|'+a;
      const e=em.get(k);if(e)e.n++;else em.set(k,{a,b,n:1})}}});
   const bd=[];em.forEach(e=>{if(e.n===1)bd.push(e)});
   // walk the boundary edges into loops
   const adj=new Map();
   bd.forEach(e=>{[e.a,e.b].forEach(p=>{if(!adj.has(p))adj.set(p,[]);adj.get(p).push(e)})});
   const used=new Set(),loops=[];
   bd.forEach(e=>{
    if(used.has(e))return;
    const loop=[];let cur=e,start=e.a,p=e.a;
    while(cur&&!used.has(cur)){used.add(cur);loop.push(cur);
     const other=cur.a===p?cur.b:cur.a;
     const nx=(adj.get(other)||[]).find(x=>!used.has(x));
     p=other;cur=nx;}
    loops.push(loop);
   });
   return {boundaryEdges:bd.length,loops:loops.length,sizes:loops.map(l=>l.length),
    centers:loops.map(l=>{let c=[0,0,0];l.forEach(e=>{const q=pos.get(e.a);c[0]+=q[0];c[1]+=q[1];c[2]+=q[2]});
     return c.map(v=>+(v/10000/l.length).toFixed(3))})};
  };
 }
};
