// ===== مكتبة الخامات (خامات إجرائية + تكرار/دوران/بروز) =====
(function(){
"use strict";
const $=id=>document.getElementById(id);
const SZ=256;
function rnd(i,j,s){let h=(i*374761393+j*668265263+s*982451653)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967295}
function vn(x,y,f,s){const X=x*f/SZ,Y=y*f/SZ,i=Math.floor(X),j=Math.floor(Y),u=X-i,v=Y-j,su=u*u*(3-2*u),sv=v*v*(3-2*v),m=f|0;
 const a=rnd(i%m,j%m,s),b=rnd((i+1)%m,j%m,s),c=rnd(i%m,(j+1)%m,s),d=rnd((i+1)%m,(j+1)%m,s);return a+(b-a)*su+(c-a)*sv+(a-b-c+d)*su*sv}
function fbm(x,y,s,o=4,f0=4){let t=0,a=.5,f=f0;for(let k=0;k<o;k++){t+=a*vn(x,y,f,s+k);a*=.5;f*=2}return t}
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
function paint(fn){const c=document.createElement('canvas');c.width=c.height=SZ;const x=c.getContext('2d'),im=x.createImageData(SZ,SZ);
 for(let y=0;y<SZ;y++)for(let X=0;X<SZ;X++){const p=fn(X,y),k=(y*SZ+X)*4;im.data[k]=p[0];im.data[k+1]=p[1];im.data[k+2]=p[2];im.data[k+3]=255}x.putImageData(im,0,0);return c}
// each: {n, t(tile), ro, me, bp, tr?, op?, base color, col(x,y)->rgb, h(x,y)->0..1}
const G=[
 {k:'wood',n:'خشب',t:1.5,ro:.65,me:0,bp:.6,col:(x,y)=>{const w=y+40*fbm(x,y,1,3,2);const g=.5+.5*Math.sin(w*.35+fbm(x,y,2)*6);return mix([112,70,38],[170,115,66],g*.8+fbm(x,y,5)*.2)},h:(x,y)=>.5+.5*Math.sin((y+40*fbm(x,y,1,3,2))*.35)},
 {k:'marble',n:'رخام',t:1,ro:.18,me:0,bp:.1,col:(x,y)=>{const v=Math.abs(Math.sin((x+y*.6)*.03+fbm(x,y,3,5,2)*8));return mix([60,62,70],[238,238,240],Math.pow(v,.35))},h:()=>.5},
 {k:'brick',n:'طوب',t:2,ro:.9,me:0,bp:1.4,col:(x,y)=>{const r=Math.floor(y/32),ox=(r%2)*32,bx=(x+ox)%64,by=y%32,m=bx<3||by<3;return m?[168,164,158]:mix([140,62,45],[180,95,70],fbm(x,y,r+7,3,8))},h:(x,y)=>{const r=Math.floor(y/32),bx=(x+(r%2)*32)%64,by=y%32;return(bx<3||by<3)?0:.7+.3*fbm(x,y,4,3,8)}},
 {k:'tiles',n:'بلاط',t:2,ro:.25,me:0,bp:.8,col:(x,y)=>{const gx=x%64<2||y%64<2;const id=Math.floor(x/64)+Math.floor(y/64)*4;return gx?[120,120,118]:mix([205,208,210],[225,228,230],rnd(id,1,3))},h:(x,y)=>(x%64<2||y%64<2)?0:1},
 {k:'concrete',n:'خرسانة',t:1.5,ro:.95,me:0,bp:1.2,col:(x,y)=>{const f=fbm(x,y,9,5,4);return mix([105,105,103],[165,165,160],f)},h:(x,y)=>fbm(x,y,9,5,8)},
 {k:'brushed',n:'معدن مخدوش',t:2,ro:.35,me:1,bp:.3,col:(x,y)=>{const f=vn(x,y*8,16,5)*.6+vn(x,y*30,64,6)*.4;return mix([150,153,158],[215,218,222],f)},h:(x,y)=>vn(x,y*30,64,6)},
 {k:'gold',n:'ذهب',t:2,ro:.3,me:.9,bp:.25,col:(x,y)=>{const f=vn(x,y*8,16,7)*.6+vn(x,y*30,64,8)*.4;return mix([170,125,40],[240,200,90],f)},h:(x,y)=>vn(x,y*30,64,8)},
 {k:'leather',n:'جلد',t:2,ro:.55,me:0,bp:1.6,col:(x,y)=>mix([70,40,26],[110,66,42],fbm(x,y,11,3,16)),h:(x,y)=>{const a=vn(x,y,24,12),b=vn(x,y,24,13);return Math.abs(a-b)}},
 {k:'fabric',n:'قماش',t:3,ro:.95,me:0,bp:1,col:(x,y)=>{const w=.5+.25*Math.sin(x*.8)+.25*Math.sin(y*.8);return mix([70,85,120],[130,150,190],w)},h:(x,y)=>.5+.25*Math.sin(x*.8)+.25*Math.sin(y*.8)},
 {k:'stone',n:'حجر',t:1,ro:.85,me:0,bp:1.8,col:(x,y)=>mix([88,84,78],[160,152,140],fbm(x,y,21,6,3)),h:(x,y)=>fbm(x,y,21,6,3)},
 {k:'rubber',n:'مطاط',t:2,ro:.95,me:0,bp:.5,col:(x,y)=>mix([30,30,32],[52,52,55],fbm(x,y,31,3,32)),h:(x,y)=>fbm(x,y,31,3,32)},
 {k:'plastic',n:'بلاستيك',t:1,ro:.25,me:0,bp:0,col:()=>[235,235,235],h:null},
 {k:'glass',n:'زجاج',t:1,ro:.05,me:0,bp:0,op:.3,col:()=>[190,225,240],h:null},

 // --- خشب
 {k:'oak',n:'سنديان',t:1.5,ro:.6,me:0,bp:.5,col:(x,y)=>{const w=y+30*fbm(x,y,41,3,2);const g=.5+.5*Math.sin(w*.22+fbm(x,y,42)*5);return mix([176,138,86],[214,178,120],g*.7+fbm(x,y,43)*.3)},h:(x,y)=>.5+.5*Math.sin((y+30*fbm(x,y,41,3,2))*.22)},
 {k:'walnut',n:'جوز',t:1.5,ro:.5,me:0,bp:.5,col:(x,y)=>{const w=y+35*fbm(x,y,44,3,2);const g=.5+.5*Math.sin(w*.3+fbm(x,y,45)*6);return mix([58,36,22],[108,70,44],g*.75+fbm(x,y,46)*.25)},h:(x,y)=>.5+.5*Math.sin((y+35*fbm(x,y,44,3,2))*.3)},
 {k:'pine',n:'صنوبر',t:1.5,ro:.7,me:0,bp:.5,col:(x,y)=>{const w=y+25*fbm(x,y,47,3,2);const g=.5+.5*Math.sin(w*.28+fbm(x,y,48)*4);const kn=Math.max(0,1-Math.hypot(x-150,y-90)/14);return mix(mix([214,176,112],[236,205,146],g),[140,90,45],kn)},h:(x,y)=>.5+.5*Math.sin((y+25*fbm(x,y,47,3,2))*.28)},
 {k:'parquet',n:'باركيه',t:1.5,ro:.4,me:0,bp:.6,col:(x,y)=>{const bx=Math.floor(x/64),by=Math.floor(y/32),id=(bx+by*3)%5,gx=x%64<2||y%32<2;if(gx)return[60,38,22];const g=.5+.5*Math.sin(((id%2)?x:y)*.4+fbm(x,y,50+id)*4);return mix([120+id*12,76+id*8,44+id*5],[170+id*8,120+id*6,70],g)},h:(x,y)=>(x%64<2||y%32<2)?0:.8},
 {k:'planks',n:'ألواح قديمة',t:1.5,ro:.85,me:0,bp:1.2,col:(x,y)=>{const r=Math.floor(x/64),gx=x%64<3;if(gx)return[30,24,18];const g=.5+.5*Math.sin((y+r*40)*.18+fbm(x,y,60+r)*5);return mix([96,84,70],[150,134,112],g*.6+fbm(x,y,70)*.4)},h:(x,y)=>x%64<3?0:.4+.6*fbm(x,y,70,4,8)},
 // --- قماش
 {k:'denim',n:'جينز',t:3,ro:.95,me:0,bp:1,col:(x,y)=>{const w=(Math.floor((x+y)/2)%2)?1:.7;return mix([40,60,100],[78,104,150],w*(.7+.3*vn(x,y,128,3)))},h:(x,y)=>(Math.floor((x+y)/2)%2)?1:.5},
 {k:'velvet',n:'قطيفة',t:2,ro:1,me:0,bp:.3,col:(x,y)=>mix([110,20,40],[160,40,64],fbm(x,y,80,3,8)*.6+vn(x,y,128,81)*.4),h:(x,y)=>vn(x,y,128,81)},
 {k:'carpet',n:'سجاد',t:2,ro:1,me:0,bp:1.4,col:(x,y)=>mix([120,110,96],[168,156,138],vn(x,y,128,82)*.7+fbm(x,y,83,3,8)*.3),h:(x,y)=>vn(x,y,128,82)},
 {k:'linen',n:'كتان',t:3,ro:.95,me:0,bp:1,col:(x,y)=>{const a=vn(x*.2,y*8,32,84),b=vn(x*8,y*.2,32,85);return mix([196,186,166],[232,224,206],(a+b)/2)},h:(x,y)=>(vn(x*.2,y*8,32,84)+vn(x*8,y*.2,32,85))/2},
 {k:'knit',n:'صوف مشغول',t:2,ro:1,me:0,bp:2,col:(x,y)=>{const v=.5+.5*Math.sin(x*.45+Math.sin(y*.2)*3);return mix([150,60,50],[210,100,80],v)},h:(x,y)=>.5+.5*Math.sin(x*.45+Math.sin(y*.2)*3)},
 {k:'stripes',n:'قماش مقلّم',t:2,ro:.9,me:0,bp:.5,col:(x,y)=>{const s=Math.floor(x/16)%2;return mix(s?[236,236,232]:[40,70,120],[255,255,255],vn(x,y,128,86)*.2)},h:()=>.5},
 // --- حجر
 {k:'granite',n:'جرانيت',t:1.5,ro:.35,me:0,bp:.6,col:(x,y)=>{const a=vn(x,y,128,90),b=vn(x,y,64,91);return a>.62?[28,28,30]:b>.55?[210,205,198]:mix([120,116,112],[160,155,150],fbm(x,y,92,3,16))},h:(x,y)=>fbm(x,y,92,3,16)*.4},
 {k:'sandstone',n:'حجر رملي',t:1.2,ro:.9,me:0,bp:1,col:(x,y)=>mix([190,160,112],[224,196,150],.5+.5*Math.sin(y*.1+fbm(x,y,93,4,3)*5)),h:(x,y)=>fbm(x,y,94,4,6)},
 {k:'slate',n:'أردواز',t:1.5,ro:.6,me:0,bp:1.4,col:(x,y)=>mix([48,54,60],[86,94,102],fbm(x,y,95,5,3)),h:(x,y)=>fbm(x,y,95,5,3)},
 {k:'cobble',n:'حصى مرصوص',t:2,ro:.9,me:0,bp:2.2,col:(x,y)=>{const cx=Math.floor(x/42),cy=Math.floor(y/42),dx=(x%42)-21,dy=(y%42)-21,d=Math.hypot(dx,dy);return d>19?[50,48,44]:mix([110,106,100],[160,152,140],rnd(cx,cy,5))},h:(x,y)=>{const dx=(x%42)-21,dy=(y%42)-21;return Math.max(0,1-Math.hypot(dx,dy)/20)}},
 {k:'terrazzo',n:'تيرازو',t:1.5,ro:.3,me:0,bp:.2,col:(x,y)=>{const n=vn(x,y,32,96);return n>.74?[200,90,70]:n<.22?[50,70,110]:vn(x,y,48,97)>.7?[230,200,120]:[226,222,214]},h:()=>.5},
 // --- معدن
 {k:'steel',n:'صلب',t:2,ro:.45,me:.9,bp:.2,col:(x,y)=>mix([110,114,120],[170,174,180],vn(x,y*20,64,100)),h:(x,y)=>vn(x,y*20,64,100)},
 {k:'copper',n:'نحاس',t:2,ro:.35,me:.9,bp:.3,col:(x,y)=>mix([150,78,48],[220,130,90],vn(x,y*10,32,101)*.7+fbm(x,y,102)*.3),h:(x,y)=>vn(x,y*10,32,101)},
 {k:'chrome',n:'كروم',t:1,ro:.05,me:1,bp:0,col:()=>[220,224,230],h:null},
 {k:'rust',n:'صدأ',t:1.5,ro:.9,me:.3,bp:1.6,col:(x,y)=>{const f=fbm(x,y,103,5,4);return f>.55?mix([120,56,24],[170,86,36],f):mix([70,70,72],[110,108,106],f*1.5)},h:(x,y)=>fbm(x,y,103,5,4)},
 {k:'diamond',n:'ألمنيوم مضلع',t:2,ro:.4,me:.8,bp:1.5,col:(x,y)=>{const u=(x%32)/32,v=(y%32)/32,d=Math.abs(u-.5)+Math.abs(v-.5),r=((Math.floor(x/32)+Math.floor(y/32))%2);const on=(r?Math.abs(u-.5)*2+0*v:Math.abs(v-.5)*2)<.5&&d<.5;return on?[200,204,210]:[150,154,160]},h:(x,y)=>{const u=(x%32)/32,v=(y%32)/32;const r=((Math.floor(x/32)+Math.floor(y/32))%2);return(r?Math.abs(u-.5):Math.abs(v-.5))<.2?1:.3}},
 // --- أرضيات وحوائط
 {k:'plaster',n:'بياض',t:1.5,ro:.95,me:0,bp:.5,col:(x,y)=>mix([226,222,214],[242,238,230],fbm(x,y,110,4,4)),h:(x,y)=>fbm(x,y,110,4,8)},
 {k:'wallpaper',n:'ورق حيطان',t:1.5,ro:.9,me:0,bp:.3,col:(x,y)=>{const u=x%64,v=y%64,d=Math.hypot(u-32,v-32);return d<9?[200,160,90]:Math.abs(u-32)<2?[226,214,190]:[210,198,172]},h:(x,y)=>{const d=Math.hypot(x%64-32,y%64-32);return d<9?1:.5}},
 {k:'checker',n:'شطرنج',t:2,ro:.25,me:0,bp:0,col:(x,y)=>((Math.floor(x/64)+Math.floor(y/64))%2)?[28,28,30]:[238,238,236],h:null},
 {k:'hex',n:'بلاط سداسي',t:2,ro:.3,me:0,bp:1,col:(x,y)=>{const hx=x/32,hy=y/(32*.866),r=Math.floor(hy),o=(r%2)*.5,q=hx+o,fx=q-Math.floor(q),fy=hy-r;const e=Math.min(fx,1-fx,fy*1.2,(1-fy)*1.2);return e<.07?[150,150,146]:mix([205,210,214],[228,232,236],rnd(Math.floor(q),r,9))},h:(x,y)=>1},
 {k:'asphalt',n:'أسفلت',t:2,ro:.95,me:0,bp:1.6,col:(x,y)=>mix([40,40,42],[78,78,80],vn(x,y,128,111)*.6+fbm(x,y,112,3,8)*.4),h:(x,y)=>vn(x,y,128,111)},
 {k:'grass',n:'عشب',t:2,ro:1,me:0,bp:1.2,col:(x,y)=>mix([40,86,34],[96,150,60],vn(x*.5,y*6,64,113)*.6+fbm(x,y,114,3,8)*.4),h:(x,y)=>vn(x*.5,y*6,64,113)},
 {k:'sand',n:'رمل',t:2,ro:1,me:0,bp:.8,col:(x,y)=>mix([200,176,128],[230,208,160],vn(x,y,128,115)*.5+fbm(x,y,116,3,6)*.5),h:(x,y)=>fbm(x,y,116,3,6)},
 {k:'cork',n:'فلين',t:2,ro:.95,me:0,bp:1.4,col:(x,y)=>mix([150,108,64],[196,150,98],vn(x,y,64,117)),h:(x,y)=>vn(x,y,64,117)},
 {k:'carbon',n:'كربون',t:3,ro:.3,me:.3,bp:.6,col:(x,y)=>{const a=((Math.floor(x/8)+Math.floor(y/8))%2);return a?mix([22,22,24],[50,50,54],(y%8)/8):mix([22,22,24],[50,50,54],(x%8)/8)},h:(x,y)=>((Math.floor(x/8)+Math.floor(y/8))%2)?(y%8)/8:(x%8)/8},
 {k:'cardboard',n:'كرتون',t:2,ro:.95,me:0,bp:.8,col:(x,y)=>mix([158,120,78],[190,150,100],vn(x,y*.3,32,118)*.6+vn(x,y,128,119)*.4),h:(x,y)=>.5+.5*Math.sin(x*.5)},
 {k:'snow',n:'تلج',t:2,ro:.9,me:0,bp:.6,col:(x,y)=>mix([226,232,242],[250,252,255],fbm(x,y,120,3,6)),h:(x,y)=>fbm(x,y,120,3,6)}
];
const CAT={wood:'خشب',marble:'حجر',brick:'أرضيات/حوائط',tiles:'أرضيات/حوائط',concrete:'حجر',brushed:'معدن',gold:'معدن',leather:'قماش',fabric:'قماش',stone:'حجر',rubber:'أخرى',plastic:'أخرى',glass:'أخرى',oak:'خشب',walnut:'خشب',pine:'خشب',parquet:'خشب',planks:'خشب',denim:'قماش',velvet:'قماش',carpet:'قماش',linen:'قماش',knit:'قماش',stripes:'قماش',granite:'حجر',sandstone:'حجر',slate:'حجر',cobble:'حجر',terrazzo:'حجر',steel:'معدن',copper:'معدن',chrome:'معدن',rust:'معدن',diamond:'معدن',plaster:'أرضيات/حوائط',wallpaper:'أرضيات/حوائط',checker:'أرضيات/حوائط',hex:'أرضيات/حوائط',asphalt:'أرضيات/حوائط',grass:'أرضيات/حوائط',sand:'أرضيات/حوائط',cork:'أخرى',carbon:'أخرى',cardboard:'أخرى',snow:'أخرى'};
G.forEach(g=>g.cat=CAT[g.k]||'أخرى');
const CATS=['الكل','خشب','قماش','حجر','معدن','أرضيات/حوائط','أخرى'];let catSel='الكل';
const cache={};
function tex(g){if(cache[g.k])return cache[g.k];const c=paint(g.col);const h=g.h?paint((x,y)=>{const v=Math.max(0,Math.min(1,g.h(x,y)))*255;return[v,v,v]}):null;return cache[g.k]={c,h}}
function mkT(cv,srgb){const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;if(srgb&&THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;return t}
function meshesOf(o){const a=[];o.traverse(m=>{if(m.isMesh&&!m.userData.shadow&&!m.userData.marker&&m.geometry&&m.geometry.attributes.position)a.push(m)});return a}
function ok(o){return o&&!o.userData.light&&!o.userData.ch&&!o.userData.glb}
function boxUV(g){if(g.attributes.uv)return;const p=g.attributes.position,n=g.attributes.normal,uv=new Float32Array(p.count*2);
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),nx=n?Math.abs(n.getX(i)):0,ny=n?Math.abs(n.getY(i)):1,nz=n?Math.abs(n.getZ(i)):0;
  if(ny>=nx&&ny>=nz){uv[i*2]=x;uv[i*2+1]=z}else if(nx>=nz){uv[i*2]=z;uv[i*2+1]=y}else{uv[i*2]=x;uv[i*2+1]=y}}
 g.setAttribute('uv',new THREE.BufferAttribute(uv,2))}
function apply(o){const mt=o.userData.mt;if(!ok(o))return;
 /* a mesh that carries per-face materials has m.material as an array (md-fm.js sets mats[0]=base,
    mats[1..]=one clone per pushed face). The object's own material belongs to the base entry, so
    resolve that instead of returning: skipping the array left every face frozen after the first
    per-face material was pushed. */
 meshesOf(o).forEach(m=>{if(m.userData.s||m.userData.shadow)return;
  /* the app's own selection overlay (outline, tint, glow) and the shadow catcher are not material
     targets: painting them hands a bumpMap to a MeshBasicMaterial (three throws on the missing
     uniform) and a map to the outline, which makes the solid-mode grey swap two-pass it every frame */
  const mat=Array.isArray(m.material)?(m.userData._fmbase||m.material[0]):m.material;if(!mat)return;
  if(!m.userData._o)m.userData._o={color:mat.color.getHex(),map:mat.map,bump:mat.bumpMap,bs:mat.bumpScale,ro:mat.roughness,me:mat.metalness,tr:mat.transparent,op:mat.opacity};
  let ev=0;try{ev=S.environment?1:0}catch(e){}const sig=JSON.stringify(mt)+(m.geometry.uuid)+ev;if(m.userData._ms===sig)return;
  const g=G.find(x=>x.k===mt.k);if(!g)return;boxUV(m.geometry);
  const T=tex(g);
  if(m.userData._mk!==mt.k||!m.userData._tm){m.userData._tm=T.c?mkT(T.c,true):null;m.userData._tb=T.h?mkT(T.h,false):null;m.userData._mk=mt.k}
  [m.userData._tm,m.userData._tb].forEach(t=>{if(t){t.repeat.set(mt.t,mt.t);t.center.set(.5,.5);t.rotation=mt.r*Math.PI/180;t.needsUpdate=true}});
  mat.map=m.userData._tm;
  /* a MeshBasicMaterial part (the object's shell, its selection tint, its outline ribbon) has no
     bump/roughness/metalness slot. Handing it a bumpMap makes the renderer write a uniform the
     program never declares - three throws inside refreshMaterialUniforms and the frame dies. */
  if('bumpMap' in mat){mat.bumpMap=m.userData._tb;mat.bumpScale=mt.b*2}
  if('roughness' in mat)mat.roughness=mt.ro;
  let env=false;try{env=!!S.environment}catch(e){}
  if('metalness' in mat)mat.metalness=env?mt.me:mt.me*.2;
  mat.color.set(mt.c||'#ffffff');if(g.op){mat.transparent=true;mat.opacity=g.op}else{mat.transparent=m.userData._o.tr;mat.opacity=m.userData._o.op}
  mat.needsUpdate=true;m.userData._ms=sig});
 try{if(window.healUVsOf)window.healUVsOf(o)}catch(e){} // a legacy face gets its mapping back once the object has a texture
}
function reset(o){delete o.userData.mt;meshesOf(o).forEach(m=>{const s=m.userData._o,mat=Array.isArray(m.material)?(m.userData._fmbase||m.material[0]):m.material;if(s&&mat){mat.color.setHex(s.color);mat.map=s.map;if('bumpMap' in mat){mat.bumpMap=s.bump;mat.bumpScale=s.bs}if('roughness' in mat)mat.roughness=s.ro;if('metalness' in mat)mat.metalness=s.me;mat.transparent=s.tr;mat.opacity=s.op;mat.needsUpdate=true}delete m.userData._ms;delete m.userData._tm;delete m.userData._tb;delete m.userData._mk})}
setInterval(()=>{try{items.forEach(o=>{if(o.userData.mt)apply(o)})}catch(e){}},500);
// panel
const pd=document.createElement('div');pd.id='mtp';
pd.style.cssText='display:none;position:fixed;top:120px;right:8px;z-index:7;background:#161b24ee;border:1px solid #2a3550;border-radius:10px;padding:8px;flex-direction:column;gap:5px;color:#dde;font-size:13px;width:225px;max-height:70vh;overflow-y:auto';
document.body.appendChild(pd);
// scrolling the grid paints the swatches that come into view, so the whole set is never built at once
pd.addEventListener('scroll',function(){clearTimeout(pd._swT);pd._swT=setTimeout(paintInView,60)},{passive:true});
let dr=null,cur=null;
const sw={};
// 45 thumbnails used to be painted on the main thread the moment the panel opened: each one called
// tex(g), which paints a full 256x256 procedural texture to fill a 44x44 box. On a phone that is
// seconds of frozen UI before he has even chosen anything. Paint them when they come into view.
function paintSwatch(q){
 if(!q||q.dataset.painted)return;
 const g=G.find(x=>x.k===q.dataset.k);if(!g)return;
 q.dataset.painted='1';
 try{const x=q.getContext('2d');x.clearRect(0,0,44,44);x.drawImage(swOf(g),0,0)}catch(e){}
 window.__swPainted=(window.__swPainted|0)+1;   // the step strip watches this to refresh its copies
}
// A couple of thumbnails per tick, never all of them at once: the strip that shows them copies the
// pixels out of these canvases, so they do have to be painted - just not in one blocking burst.
function paintInView(){
 try{
  const p=pd;if(!p)return;
  var left=2;
  p.querySelectorAll('canvas[data-k]').forEach(function(q){
   if(left<=0||q.dataset.painted)return;
   left--;
   paintSwatch(q);
  });
  if(p.querySelector('canvas[data-k]:not([data-painted])'))setTimeout(paintInView,16);
 }catch(e){}
}
let swTick=0;
function lazySwatches(){
 clearTimeout(swTick);
 swTick=setTimeout(paintInView,0);
}
const swOf=g=>{if(!sw[g.k]){const c=document.createElement('canvas');c.width=c.height=44;c.getContext('2d').drawImage(tex(g).c,0,0,44,44);sw[g.k]=c}return sw[g.k]};
function cfg(){const o=sel;if(!ok(o))return null;return o.userData.mt}
function setMt(p){const o=sel;if(!ok(o))return;const g=p.k?G.find(x=>x.k===p.k):null;
 if(g&&(!o.userData.mt||o.userData.mt.k!==p.k)){o.userData.mt={k:g.k,t:g.t,r:0,b:g.bp,ro:g.ro,me:g.me,c:'#ffffff'}}
 else if(o.userData.mt)Object.assign(o.userData.mt,p);apply(o);render()}
function render(){pd.innerHTML='';
 const h=document.createElement('div');h.textContent='⠿ اسحب من هنا';h.style.cssText='background:#2a3550;border-radius:6px;text-align:center;padding:6px;font-size:11px;color:#9ab;touch-action:none;cursor:grab';
 h.onpointerdown=e=>{const r=pd.getBoundingClientRect();dr={dx:e.clientX-r.left,dy:e.clientY-r.top};h.setPointerCapture&&h.setPointerCapture(e.pointerId)};
 h.onpointermove=e=>{if(!dr)return;pd.style.left=Math.max(0,e.clientX-dr.dx)+'px';pd.style.top=Math.max(0,e.clientY-dr.dy)+'px'};h.onpointerup=()=>{dr=null};pd.appendChild(h);
 const t=document.createElement('div');t.style.cssText='display:flex;justify-content:space-between;align-items:center';t.innerHTML='<b>🎨 الخامات</b>';const x=document.createElement('button');x.textContent='×';x.className='px';x.onclick=()=>pd.style.display='none';t.appendChild(x);pd.appendChild(t);
 if(!ok(sel)){const d=document.createElement('div');d.style.cssText='color:#9ab;font-size:12px';d.textContent='اختار مجسم الأول (مش شخصية ولا إضاءة).';pd.appendChild(d);return}
 {const hb=document.createElement('button');hb.textContent='صلّح الخامة';hb.style.cssText='background:#2f6b4f;font-size:12px;padding:6px;border-radius:8px';
  hb.onclick=()=>{let n=0;try{n=window.healUVsOf?window.healUVsOf(sel,true):0}catch(e){n=-1}
   try{if(window.rsToast)window.rsToast(n>0?('اتصلح '+n+' وش'):(n===0?'مفيش حاجة محتاجة تصليح':'مش قادر أصلح الخامة'))}catch(e){}
   try{apply(sel)}catch(e){}};
  pd.appendChild(hb)}
 const c=cfg();
 const gr=document.createElement('div');gr.style.cssText='display:grid;grid-template-columns:repeat(4,1fr);gap:4px';
 const cb=document.createElement('div');cb.style.cssText='display:flex;flex-wrap:wrap;gap:3px';CATS.forEach(n=>{const b=document.createElement('button');b.textContent=n;b.style.cssText='font-size:11px;padding:3px 6px;'+(n===catSel?'background:#3d7bff':'');b.onclick=()=>{catSel=n;render()};cb.appendChild(b)});pd.appendChild(cb);
 G.filter(g=>catSel==='الكل'||g.cat===catSel).forEach(g=>{const b=document.createElement('button');b.style.cssText='padding:2px;display:flex;flex-direction:column;align-items:center;font-size:10px;'+(c&&c.k===g.k?'outline:2px solid #3d7bff':'');b.append((()=>{const q=document.createElement('canvas');q.width=q.height=44;q.style.cssText='display:block;width:44px;height:44px';q.dataset.k=g.k;const x=q.getContext('2d');x.fillStyle='#232a36';x.fillRect(0,0,44,44);return q})(),g.n);b.onclick=()=>setMt({k:g.k});gr.appendChild(b)});pd.appendChild(gr);lazySwatches(gr);
 if(!c)return;
 const sl=(lab,key,mn,mx,st)=>{const r=document.createElement('div');r.style.cssText='display:flex;align-items:center;gap:4px;justify-content:space-between';const l=document.createElement('span');l.textContent=lab;const i=document.createElement('input');i.type='range';i.min=mn;i.max=mx;i.step=st;i.value=c[key];i.style.width='130px';i.oninput=()=>{c[key]=+i.value;apply(sel)};r.append(l,i);pd.appendChild(r)};
 sl('تكرار','t',.25,8,.05);sl('دوران','r',0,360,1);sl('بروز','b',0,3,.05);sl('خشونة','ro',0,1,.01);sl('معدنية','me',0,1,.01);
 const r=document.createElement('div');r.style.cssText='display:flex;align-items:center;gap:6px;justify-content:space-between';const l=document.createElement('span');l.textContent='لون';const ci=document.createElement('input');ci.type='color';ci.value=c.c;ci.oninput=()=>{c.c=ci.value;apply(sel)};r.append(l,ci);pd.appendChild(r);
 const rb=document.createElement('button');rb.textContent='↩ رجوع للخامة الأصلية';rb.onclick=()=>{reset(sel);render()};pd.appendChild(rb)}
const b=document.createElement('button');b.id='mtopen';b.textContent='🎨 خامات';const dl=$('del');dl.parentNode.insertBefore(b,dl);
const actP=()=>{if(pd.style.display==='flex')pd.style.display='none';else{render();pd.style.display='flex';lazySwatches()}};
if(window.kkAct)window.kkAct['#mtopen']=actP;b.onclick=actP;
const _s=select;select=function(o){_s(o);if(pd.style.display==='flex')render()};
// save / load
const _js=JSON.stringify;JSON.stringify=function(v,...a){if(v&&typeof v==='object'&&Array.isArray(v.items)&&v.kf!==undefined&&v.W!==undefined&&!v.MT){try{v.MT=items.filter(o=>!o.userData.glb).map(o=>o.userData.mt||0)}catch(e){}}return _js.call(this,v,...a)};
const _lr=window.loadRoom;window.loadRoom=function(d){_lr(d);if(d&&d.MT){let k=0;d.items.forEach((it,i)=>{if(it.pk||it.ck)return;const o=items[k++];const m=d.MT[i];if(o&&m&&ok(o))o.userData.mt=m});items.forEach(o=>{if(o.userData.mt)apply(o)});setTimeout(()=>{try{items.forEach(o=>{if(o.userData.mt&&window.healUVsOf)window.healUVsOf(o)})}catch(e){}},700)}};
window.mtG=G;window.mtCache=cache;window.mtBump=k=>{const g=G.find(x=>x.k===k);return g?tex(g).h:null};window.mtCanvas=k=>{const g=G.find(x=>x.k===k);return g?tex(g).c:null};window.mtApply=apply;window.mtSet=setMt;window.mtKinds=G.map(g=>g.k);
})();
;(function(){const s=document.createElement("script");s.src="models-data/md-lit.js";document.body.appendChild(s)})();
