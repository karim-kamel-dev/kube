// ✨ إضاءة البيئة في وضع «رندر»: HDRI حقيقي (Radiance .hdr) بدل تدرّج 8-bit.
// - قارئ RGBE مكتوب هنا، مفيش أي مكتبة خارجية ولا import.
// - PMREM مرة واحدة عند التحميل، وبعدها الصورة بس هي اللي تتغير.
// - كل حاجة هنا بتظهر وتشتغل في وضع «رندر» بس. «ملوّن» و«رمادي» زي ما هما.
(function(){
"use strict";
if(window.__rr)return;window.__rr=1;

var BASE='models-data/hdri/';
var LIST=[
  {id:'studio_small_09',n:'استوديو صغير',int:0.55},
  {id:'brown_photostudio_02',n:'استوديو بني',int:0.55},
  {id:'empty_warehouse_01',n:'مخزن فاضي',int:0.62},
  {id:'venice_sunset',n:'غروب',int:0.8}
];
var cur=null, envTex=null, pmrem=null, applied=false, loading=null, lastErr='';
var dbg={sync:0,loads:0,rej:0,apply:0};

function getR(){
  try{if(typeof renderer!=='undefined'&&renderer)return renderer}catch(e){}
  try{if(typeof R!=='undefined'&&R)return R}catch(e){}
  return null;
}

/* ---------- قارئ Radiance RGBE ---------- */
function parseHDR(buf){
  var b=new Uint8Array(buf), p=0;
  function readLine(){
    var s='';
    while(p<b.length){var c=b[p++];if(c===10)break;s+=String.fromCharCode(c)}
    return s;
  }
  var head=readLine();
  if(head.slice(0,2)!=='#?')throw new Error('مش ملف HDR');
  var line;
  while((line=readLine())!==''){
    if(line.indexOf('FORMAT=')===0&&line!=='FORMAT=32-bit_rle_rgbe')throw new Error('صيغة HDR مش مدعومة');
  }
  var res=/-Y\s+(\d+)\s+\+X\s+(\d+)/.exec(readLine());
  if(!res)throw new Error('سطر المقاس مش مفهوم');
  var h=+res[1], w=+res[2];
  var out=new Uint8Array(w*h*4), rgbe=new Uint8Array(w*4);
  for(var y=0;y<h;y++){
    if(p+4>b.length)break;
    var newRLE=(b[p]===2&&b[p+1]===2&&(((b[p+2]<<8)|b[p+3])===w)&&w>=8&&w<32768);
    if(newRLE){
      p+=4;
      for(var ch=0;ch<4;ch++){
        var x=0;
        while(x<w){
          var cnt=b[p++];
          if(cnt>128){
            cnt-=128;var v=b[p++];
            for(var i=0;i<cnt;i++)rgbe[ch*w+x+i]=v;
          }else{
            for(var i2=0;i2<cnt;i2++)rgbe[ch*w+x+i2]=b[p++];
          }
          x+=cnt;
        }
      }
    }else{
      for(var xf=0;xf<w;xf++){rgbe[xf*4]=b[p++];rgbe[xf*4+1]=b[p++];rgbe[xf*4+2]=b[p++];rgbe[xf*4+3]=b[p++]}
    }
    for(var x2=0;x2<w;x2++){
      var o=(y*w+x2)*4;
      out[o]=rgbe[x2];out[o+1]=rgbe[w+x2];out[o+2]=rgbe[2*w+x2];out[o+3]=rgbe[3*w+x2];
    }
  }
  return {data:out,w:w,h:h};
}
function toFloat(img){
  var n=img.w*img.h, d=img.data, f=new Float32Array(n*4);
  for(var i=0;i<n;i++){
    var e=d[i*4+3];
    if(e){var s=Math.pow(2,e-128)/255;f[i*4]=d[i*4]*s;f[i*4+1]=d[i*4+1]*s;f[i*4+2]=d[i*4+2]*s;f[i*4+3]=1}
    else f[i*4+3]=1;
  }
  return f;
}

/* ---------- التدرّج القديم كخطة بديلة ---------- */
function skyCanvas(){
  var c=document.createElement('canvas');c.width=512;c.height=256;
  var g=c.getContext('2d');
  var grd=g.createLinearGradient(0,0,0,256);
  grd.addColorStop(0,'#cfe3ff');grd.addColorStop(0.45,'#eef4ff');grd.addColorStop(0.52,'#f7f1e6');grd.addColorStop(1,'#8d7f6d');
  g.fillStyle=grd;g.fillRect(0,0,512,256);
  var sun=g.createRadialGradient(150,70,4,150,70,60);
  sun.addColorStop(0,'rgba(255,246,220,1)');sun.addColorStop(0.35,'rgba(255,240,205,0.65)');sun.addColorStop(1,'rgba(255,240,205,0)');
  g.fillStyle=sun;g.beginPath();g.arc(150,70,60,0,6.29);g.fill();
  var s2=g.createRadialGradient(390,90,4,390,90,45);
  s2.addColorStop(0,'rgba(220,235,255,0.7)');s2.addColorStop(1,'rgba(220,235,255,0)');
  g.fillStyle=s2;g.beginPath();g.arc(390,90,45,0,6.29);g.fill();
  return c;
}
function buildFallback(){
  var R=getR();if(!R)return null;
  try{
    var tex=new THREE.CanvasTexture(skyCanvas());
    tex.mapping=THREE.EquirectangularReflectionMapping;
    tex.colorSpace=THREE.SRGBColorSpace;
    pmrem=pmrem||new THREE.PMREMGenerator(R);
    pmrem.compileEquirectangularShader();
    var t=pmrem.fromEquirectangular(tex).texture;
    tex.dispose();
    return t;
  }catch(e){lastErr='fallback: '+e.message;return null}
}

/* ---------- تحميل HDRI ---------- */
function load(id){
  dbg.loads++;
  var R=getR();if(!R){dbg.rej++;lastErr='no renderer';return Promise.reject(new Error('مفيش رندرر'))}
  if(cur&&cur.id===id&&envTex)return Promise.resolve(envTex);
  if(loading)return loading;
  var item=LIST.filter(function(o){return o.id===id})[0]||LIST[0];
  var T0=performance.now(),T1=0,T2=0;
  loading=fetch(BASE+item.id+'.hdr',{cache:'force-cache'})
    .then(function(r){if(!r.ok)throw new Error('HDR '+r.status);return r.arrayBuffer()})
    .then(function(buf){
      T1=performance.now();
      var img=parseHDR(buf);
      var f=toFloat(img);
      var tex=new THREE.DataTexture(f,img.w,img.h,THREE.RGBAFormat,THREE.FloatType);
      tex.mapping=THREE.EquirectangularReflectionMapping;
      if(THREE.LinearSRGBColorSpace)tex.colorSpace=THREE.LinearSRGBColorSpace;
      tex.minFilter=THREE.LinearFilter;tex.magFilter=THREE.LinearFilter;
      tex.generateMipmaps=false;tex.needsUpdate=true;
      T2=performance.now();
      pmrem=pmrem||new THREE.PMREMGenerator(R);
      pmrem.compileEquirectangularShader();
      var pm=pmrem.fromEquirectangular(tex);
      dbg.timing={fetch:Math.round(T1-T0),parse:Math.round(T2-T1),pmrem:Math.round(performance.now()-T2),total:Math.round(performance.now()-T0),w:img.w,h:img.h};
      if(envTex&&envTex.dispose)try{envTex.dispose()}catch(e){}
      envTex=pm.texture;tex.dispose();
      cur=item;lastErr='';
      if(item.int!=null){INT=item.int;window.__envInt=INT;var s1=panel.querySelector('#rr-int');if(s1){s1.value=INT;panel.querySelector('#rr-int-v').textContent=INT.toFixed(2)}}
      if(applied||wantOn())applyEnv();
      poke();
      return envTex;
    })
    .catch(function(e){lastErr='hdr: '+e.message;return null})
    .then(function(t){loading=null;return t});
  return loading;
}

/* البيئة بتحل محل الإضاءة المحيطة، مش تتضاف عليها: hemi والمالئة بينزلوا لصفر تقريبًا، والشمس تفضل للنور والظل */
var damped=false, padSet=false, pad=0;
/* نسبة من إضاءة الـhemi القديمة بتفضل شغالة مع البيئة، وإلا الأسطح الأفقية بتسود */
var HEMI=0.15, SUNK=0.65;
function damp(on){
  try{
    if(on){
      hemi.intensity=Math.max(LS.hemi*0.05,HEMI);
      fillL.intensity=0;
      fillL.visible=false;
      sun.intensity=LS.sun*SUNK;
      damped=true;
    }else{
      fillL.visible=true;
      damped=false;
      try{applyLight()}catch(e){}
    }
  }catch(e){}
}
function applyEnv(){
  dbg.apply++;
  if(!envTex){envTex=buildFallback();if(!envTex)return false}
  window.__hdrTex=envTex;
  try{if(typeof applyQ==='function')applyQ();else S.environment=envTex}catch(e){try{S.environment=envTex}catch(e2){return false}}
  try{S.environmentIntensity=1}catch(e){}
  applied=true;
  setIntensity(INT);
  setTimeout(cleanDraw,60);
  return true;
}
function setEnv(on){
  if(!on){window.__hdrTex=null;try{if(typeof applyQ==='function')applyQ();else S.environment=null}catch(e){}applied=false;return false}
  if(!cur)load(LIST[0].id);
  return applyEnv();
}
/* رندر نظيف للشاشة بعد تطبيق البيئة: باسات PMREM بتسيب آخر صورة مركّبة على الشاشة،
   فبنرسم المشهد مرة على الهدف الافتراضي بعد ما كل حاجة تخلص. */
function cleanDraw(){
  try{
    var R=getR();if(!R)return false;
    R.setRenderTarget(null);
    var c=null;try{if(typeof cam!=='undefined'&&cam)c=cam}catch(e){}
    if(!c)return false;
    R.render(S,c);
    return true;
  }catch(e){return false}
}
function dump(){
  try{
    var R=getR(),c=null;try{if(typeof cam!=='undefined'&&cam)c=cam}catch(e){}
    if(!R||!c)return null;
    var out=[];
    S.traverse(function(o){
      if(!o.isMesh)return;
      var b=new THREE.Box3().setFromObject(o);
      var pts=[[b.min.x,b.min.y,b.min.z],[b.max.x,b.min.y,b.min.z],[b.min.x,b.max.y,b.min.z],[b.max.x,b.max.y,b.max.z],[b.min.x,b.max.y,b.max.z],[b.max.x,b.min.y,b.max.z],[b.min.x,b.min.y,b.max.z],[b.max.x,b.max.y,b.min.z]];
      var mnx=1e9,mxx=-1e9,mny=1e9,mxy=-1e9;
      pts.forEach(function(q){
        var v=new THREE.Vector3(q[0],q[1],q[2]).project(c);
        var x=(v.x*0.5+0.5)*innerWidth, y=(-v.y*0.5+0.5)*innerHeight;
        mnx=Math.min(mnx,x);mxx=Math.max(mxx,x);mny=Math.min(mny,y);mxy=Math.max(mxy,y);
      });
      out.push({n:o.name||o.type,sc:o.scale.toArray().map(function(v){return +v.toFixed(2)}),pos:o.position.toArray().map(function(v){return +v.toFixed(2)}),
        box:[mnx,mxx,mny,mxy].map(function(v){return Math.round(v)})});
    });
    return out;
  }catch(e){return {err:e.message}}
}
function wantOn(){try{return !!(window.viewApi&&viewApi.get()==='render')}catch(e){return false}}
function poke(){try{if(window.viewApi&&viewApi.poke)viewApi.poke()}catch(e){}}

/* ---------- الشدة والتعريض وtone mapping ---------- */
var INT=1, EXPO=0.9, TONE='ACESFilmic';
function setIntensity(v){
  INT=Math.max(0,Math.min(3,+v||0));
  window.__envInt=INT;
  try{S.traverse(function(o){if(o.material)[].concat(o.material).forEach(function(m){if(m&&m.envMapIntensity!==undefined)m.envMapIntensity=INT})})}catch(e){}
  poke();
}
function setExposure(v){EXPO=Math.max(0.2,Math.min(3,+v||1));var R=getR();if(R)R.toneMappingExposure=EXPO;poke()}
var TONES=[['ACESFilmic','ACES'],['AgX','AgX'],['Cineon','سينيون'],['Reinhard','رينهارد'],['Linear','خطي'],['Neutral','محايد']];
/* نعومة الظل: PCF بـradius متغيّر (نفس عدد الـtaps، فالتكلفة زي ما هي)، وخريطة 1024 بدل 2048 */
var SOFT=4, prevShadow=null;
function setSoft(v){
  SOFT=Math.max(1,Math.min(10,+v||4));
  try{
    var R=getR();
    if(!prevShadow)prevShadow={type:R.shadowMap.type,radius:sun.shadow.radius,size:sun.shadow.mapSize.x};
    R.shadowMap.type=(THREE.PCFSoftShadowMap!==undefined)?THREE.PCFSoftShadowMap:THREE.PCFShadowMap;
    sun.shadow.radius=SOFT;
    if(sun.shadow.mapSize.x!==1024){sun.shadow.mapSize.set(1024,1024);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}
    sun.shadow.needsUpdate=true;
  }catch(e){}
  poke();
}
function restoreSoft(){
  try{
    var R=getR();
    if(prevShadow){R.shadowMap.type=prevShadow.type;sun.shadow.radius=prevShadow.radius;
      if(sun.shadow.mapSize.x!==prevShadow.size){sun.shadow.mapSize.set(prevShadow.size,prevShadow.size);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}
      sun.shadow.needsUpdate=true;prevShadow=null}
  }catch(e){}
}
function setTone(name){
  var R=getR();if(!R)return;
  var k=name+'ToneMapping';
  if(THREE[k]===undefined)return;
  R.toneMapping=THREE[k];TONE=name;
  try{S.traverse(function(o){if(o.material)[].concat(o.material).forEach(function(m){if(m)m.needsUpdate=true})})}catch(e){}
  poke();
}

/* ---------- المرحلة 2: ظل التلامس وتفاوت الخشونة ---------- */
/* ظل تلامس مرسوم: مستطيل بتدرّج دائري تحت حدود المشهد، بيدّي الإحساس إن الجسم قاعد على سطح.
   مش SSAO ولا GTAO: ده تظليل مرسوم، تكلفته صفر تقريبًا على الموبايل. */
var CONTACT=0.55, ROUGH=0.35, blob=null, blobTex=null, roughTex=null;

function blobTexture(){
  if(blobTex)return blobTex;
  var c=document.createElement('canvas');c.width=c.height=256;
  var g=c.getContext('2d');
  var rad=g.createRadialGradient(128,128,4,128,128,126);
  rad.addColorStop(0,'rgba(0,0,0,0.92)');
  rad.addColorStop(0.35,'rgba(0,0,0,0.52)');
  rad.addColorStop(0.7,'rgba(0,0,0,0.15)');
  rad.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=rad;g.fillRect(0,0,256,256);
  blobTex=new THREE.CanvasTexture(c);
  return blobTex;
}
function ensureBlob(){
  if(blob)return blob;
  var m=new THREE.MeshBasicMaterial({map:blobTexture(),transparent:true,opacity:CONTACT,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
  blob=new THREE.Mesh(new THREE.PlaneGeometry(1,1),m);
  blob.rotation.x=-Math.PI/2;
  blob.renderOrder=-1;
  blob.name='__rrContact';
  blob.userData.rrSkip=true;
  try{S.add(blob)}catch(e){}
  return blob;
}
function boxOf(o){
  var b=new THREE.Box3();
  try{o.geometry.computeBoundingBox();b.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)}catch(e){return null}
  return b.isEmpty()?null:b;
}
function sceneBox(){
  var box=new THREE.Box3(),any=false;
  try{
    var sel=null;
    try{if(window.SEL&&window.SEL.isObject3D)sel=window.SEL}catch(e){}
    if(sel){
      var sb=boxOf(sel);
      if(sb){box.union(sb);any=true}
    }
    if(!any)S.traverse(function(o){
      if(!o.isMesh||o===blob)return;
      if(o.userData&&o.userData.rrSkip)return;
      if(o.visible===false)return;
      var b=boxOf(o);if(b){box.union(b);any=true}
    });
  }catch(e){}
  return any?box:null;
}
function updateBlob(){
  if(!applied){if(blob)blob.visible=false;return null}
  var b=ensureBlob();if(!b)return null;
  var box=sceneBox();
  if(!box){b.visible=false;return null}
  var size=new THREE.Vector3(),ctr=new THREE.Vector3();
  box.getSize(size);box.getCenter(ctr);
  var r=Math.max(size.x,size.z)*0.72;
  if(!isFinite(r)||r<=0)r=0.5;
  b.visible=CONTACT>0.001;
  b.position.set(ctr.x,box.min.y+Math.max(0.002,size.y*0.004),ctr.z);
  b.scale.set(r*2.2,r*2.2,1);
  b.material.opacity=CONTACT;
  return b;
}
function setContact(v){
  CONTACT=Math.max(0,Math.min(1,+v||0));
  if(blob){blob.material.opacity=CONTACT;blob.visible=CONTACT>0.001}
  updateBlob();poke();
}

/* خشونة متغيّرة: خريطة ضوضاء مولّدة هنا + فرق بسيط بين المواد، فالسطح ميبقاش لامع بالتساوي */
function noiseTexture(){
  if(roughTex)return roughTex;
  var N=256,C=16,gw=Math.ceil(N/C)+1,G=[],seed=20261211;
  function rnd(){seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff}
  for(var i=0;i<gw*gw;i++)G.push(rnd());
  var c=document.createElement('canvas');c.width=c.height=N;
  var g=c.getContext('2d'),img=g.createImageData(N,N);
  for(var y=0;y<N;y++)for(var x=0;x<N;x++){
    var fx=x/C,fy=y/C,ix=Math.floor(fx),iy=Math.floor(fy),tx=fx-ix,ty=fy-iy;
    tx=tx*tx*(3-2*tx);ty=ty*ty*(3-2*ty);
    var a=G[iy*gw+ix],b=G[iy*gw+ix+1],cc=G[(iy+1)*gw+ix],d=G[(iy+1)*gw+ix+1];
    var v=(a*(1-tx)+b*tx)*(1-ty)+(cc*(1-tx)+d*tx)*ty;
    var o=(y*N+x)*4,val=Math.round(128+v*127);
    img.data[o]=img.data[o+1]=img.data[o+2]=val;img.data[o+3]=255;
  }
  g.putImageData(img,0,0);
  roughTex=new THREE.CanvasTexture(c);
  roughTex.wrapS=roughTex.wrapT=THREE.RepeatWrapping;
  roughTex.repeat.set(4,4);
  if(THREE.NoColorSpace!==undefined)roughTex.colorSpace=THREE.NoColorSpace;
  return roughTex;
}
function roughMats(){
  var out=[];
  try{S.traverse(function(o){
    if(!o.isMesh||o===blob)return;
    if(o.userData&&o.userData.rrSkip)return;
    var hasUV=!!(o.geometry&&o.geometry.attributes&&o.geometry.attributes.uv);
    [].concat(o.material||[]).forEach(function(m){
      if(m&&m.isMeshStandardMaterial&&hasUV&&out.indexOf(m)<0)out.push(m);
    });
  })}catch(e){}
  return out;
}
function applyRough(){
  if(!applied)return restoreRough();
  var list=roughMats(),tex=ROUGH>0.001?noiseTexture():null;
  list.forEach(function(m,i){
    if(!m.userData.rrRough)m.userData.rrRough={rough:m.roughness,map:m.roughnessMap||null};
    var base=m.userData.rrRough.rough;
    if(tex){
      if(!m.roughnessMap)m.roughnessMap=tex;
      var j=(((i*37)%11)/11-0.5)*2; /* -1..1 ثابت لكل مادة */
      m.roughness=Math.max(0.04,Math.min(1,base*(1+ROUGH*j*0.35)));
    }else{
      m.roughness=base;
      if(m.userData.rrRough.map===null)m.roughnessMap=null;
    }
    m.needsUpdate=true;
  });
}
function restoreRough(){
  try{S.traverse(function(o){
    if(!o.isMesh)return;
    [].concat(o.material||[]).forEach(function(m){
      var s=m&&m.userData&&m.userData.rrRough;
      if(!s)return;
      m.roughness=s.rough;m.roughnessMap=s.map;m.needsUpdate=true;
      delete m.userData.rrRough;
    });
  })}catch(e){}
}
function setRough(v){
  ROUGH=Math.max(0,Math.min(1,+v||0));
  applyRough();roughDone=ROUGH;poke();
}

/* ---------- اللوحة: في وضع «رندر» بس ---------- */
var st=document.createElement('style');
st.id='rr-style';
st.textContent=[
'#rr-panel{position:fixed;left:8px;right:8px;bottom:calc(76px + env(safe-area-inset-bottom));z-index:9999;display:none;flex-direction:column;gap:6px;padding:9px;border-radius:14px;background:#0e0f12!important;border:1px solid rgba(255,255,255,.12);box-shadow:0 8px 24px rgba(0,0,0,.5);direction:rtl;font-family:"IBM Plex Sans Arabic",sans-serif;color:#e7e8ee}',
'#rr-panel.show{display:flex}',
'#rr-panel.collapsed{padding-top:0!important;padding-bottom:4px!important;gap:0}',
'#rr-panel.collapsed>*:not(#rr-head){display:none!important}',
'#rr-head{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:34px;cursor:pointer}',
'#rr-head b{font-size:12px;font-weight:600}',
'#rr-head .rr-sum{font-size:11px;opacity:.6;margin-inline-start:6px}',
'#rr-head .rr-chev{font-style:normal;opacity:.7;font-size:12px;transition:transform .15s}',
'#rr-panel:not(.collapsed) #rr-head .rr-chev{transform:rotate(180deg)}',
'#rr-panel .rr-h{display:flex;align-items:center;justify-content:space-between;font-size:11px;opacity:.75}',
'#rr-row1{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none}',
'#rr-row1::-webkit-scrollbar{display:none}',
'#rr-row1 button{flex:none;min-height:30px;padding:0 10px;border:0;border-radius:9px;background:rgba(255,255,255,.07);color:#dcdee4;font:500 12px "IBM Plex Sans Arabic",sans-serif;white-space:nowrap}',
'#rr-row1 button.on{background:#e9e9ec;color:#050506}',
'#rr-panel .rr-sl{display:flex;align-items:center;gap:8px;font-size:11px}',
'#rr-panel .rr-sl span{flex:none;min-width:64px;opacity:.85}',
'#rr-panel input[type=range]{flex:1;accent-color:#e9e9ec;height:22px}',
'#rr-panel .rr-v{flex:none;min-width:34px;text-align:left;font-variant-numeric:tabular-nums;opacity:.9}',
'#rr-tone{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none}',
'#rr-tone::-webkit-scrollbar{display:none}',
'#rr-tone button{flex:none;min-height:26px;padding:0 9px;border:0;border-radius:8px;background:rgba(255,255,255,.07);color:#dcdee4;font:500 11px "IBM Plex Sans Arabic",sans-serif}',
'#rr-tone button.on{background:#e9e9ec;color:#050506}'
].join('');
document.head.appendChild(st);

var panel=document.createElement('div');panel.id='rr-panel';
panel.innerHTML='<div id="rr-gap" style="height:0;flex:none;pointer-events:none"></div>'+
 '<div class="rr-h" id="rr-head"><b>إضاءة الرندر<i class="rr-sum" id="rr-sum"></i></b><i id="rr-src" style="font-style:normal;opacity:.6">HDRI</i><i class="rr-chev">▾</i></div>'+
 '<div id="rr-row1"></div>'+
 '<label class="rr-sl"><span>شدة البيئة</span><input id="rr-int" type="range" min="0" max="3" step="0.05" value="1"><b class="rr-v" id="rr-int-v">1.00</b></label>'+
 '<label class="rr-sl"><span>التعريض</span><input id="rr-exp" type="range" min="0.2" max="3" step="0.05" value="0.9"><b class="rr-v" id="rr-exp-v">0.90</b></label>'+
 '<label class="rr-sl"><span>نعومة الشمس</span><input id="rr-soft" type="range" min="1" max="10" step="0.5" value="4"><b class="rr-v" id="rr-soft-v">4.0</b></label>'+
 '<label class="rr-sl"><span>ظل التلامس</span><input id="rr-con" type="range" min="0" max="1" step="0.05" value="0.55"><b class="rr-v" id="rr-con-v">0.55</b></label>'+
 '<label class="rr-sl"><span>تفاوت الخشونة</span><input id="rr-rough" type="range" min="0" max="1" step="0.05" value="0.35"><b class="rr-v" id="rr-rough-v">0.35</b></label>'+
 '<div id="rr-tone"></div>';
document.body.appendChild(panel);
/* inline, so no stylesheet of the app can put it back in the flow or under a chip */
panel.style.cssText='position:fixed;left:8px;right:8px;bottom:calc(76px + env(safe-area-inset-bottom));z-index:9999;display:none;flex-direction:column;gap:6px;padding:9px;border-radius:14px;background:#0e0f12;border:1px solid rgba(255,255,255,.12);box-shadow:0 8px 24px rgba(0,0,0,.6);direction:rtl;font-family:"IBM Plex Sans Arabic",sans-serif;color:#e7e8ee';

/* الشريط المضغوط: صف واحد رفيع، وبالضغط يتفتح كامل. مفتوح افتراضيًا في أول مرة بس */
var OPEN=false;
(function(){
  var h=panel.querySelector('#rr-head');
  if(!h)return;
  h.addEventListener('pointerup',function(e){e.stopPropagation();e.preventDefault();OPEN=!OPEN;sync()},{capture:true});
})();
var row1=panel.querySelector('#rr-row1');
LIST.forEach(function(o){
  var b=document.createElement('button');b.textContent=o.n;b.dataset.id=o.id;
  b.onclick=function(){load(o.id).then(function(t){if(t)markRow()})};
  row1.appendChild(b);
});
var bNo=document.createElement('button');bNo.textContent='بدون';bNo.dataset.id='none';
bNo.onclick=function(){setEnv(false);markRow()};
row1.appendChild(bNo);
function markRow(){
  [].forEach.call(row1.children,function(b){
    var on=(b.dataset.id==='none')?!applied:(cur&&cur.id===b.dataset.id&&applied);
    b.classList.toggle('on',!!on);
  });
  var src=panel.querySelector('#rr-src');
  if(src)src.textContent=applied?((cur&&cur.n)||'تدرّج'):'مقفول';
}
panel.querySelector('#rr-int').oninput=function(){setIntensity(this.value);panel.querySelector('#rr-int-v').textContent=(+this.value).toFixed(2)};
panel.querySelector('#rr-soft').oninput=function(){setSoft(this.value);panel.querySelector('#rr-soft-v').textContent=(+this.value).toFixed(1)};
panel.querySelector('#rr-exp').oninput=function(){setExposure(this.value);panel.querySelector('#rr-exp-v').textContent=(+this.value).toFixed(2)};
panel.querySelector('#rr-con').oninput=function(){setContact(this.value);panel.querySelector('#rr-con-v').textContent=(+this.value).toFixed(2)};
panel.querySelector('#rr-rough').oninput=function(){setRough(this.value);panel.querySelector('#rr-rough-v').textContent=(+this.value).toFixed(2)};
var toneBox=panel.querySelector('#rr-tone');
TONES.forEach(function(t){
  if(THREE[t[0]+'ToneMapping']===undefined)return;
  var b=document.createElement('button');b.textContent=t[1];b.dataset.k=t[0];
  b.onclick=function(){setTone(t[0]);markTone()};
  toneBox.appendChild(b);
});
function markTone(){[].forEach.call(toneBox.children,function(b){b.classList.toggle('on',b.dataset.k===TONE)})}
markTone();

/* المساحة اللي فوق محتوى اللوحة: بتتحسب من تقاطع أي عنصر عايم مع أعلى اللوحة، مش رقم ثابت */
var gapAt=0, softDone=-1, roughDone=-1, gapEl=panel.querySelector('#rr-gap');
function setGap(){
  var h=0;
  try{
    var pr=panel.getBoundingClientRect();
    [].forEach.call(document.body.children,function(el){
      if(el===panel)return;
      var cs=getComputedStyle(el);
      if(cs.position!=='fixed'||cs.display==='none'||cs.visibility==='hidden')return;
      var r=el.getBoundingClientRect();
      if(r.height<8||r.width<8||r.height>170)return;
      var over=Math.min(pr.bottom,r.bottom)-Math.max(pr.top,r.top);
      if(over>0)h=Math.max(h,Math.round(over));
    });
  }catch(e){}
  if(gapEl)gapEl.style.height=h+'px';
  return h;
}

/* المساحة اللي الكانفس بيسيبها للوحة: وهو مفتوحة الكانفس بيقف عند أعلى اللوحة والمجسم بيفضل كامل
   قدامه، ولما تتقفل بيرجع لطوله. نفس المسار اللي وضع التعديل بيستخدمه: window.edInset + size()،
   فالإسقاط والكاميرا بيتظبطوا مع الارتفاع الجديد من غير أي حساب تاني من عندنا. */
var insetMine=0;
function setInset(){
  var want=null;
  try{
    var shown=(panel.style.display!=='none')&&!panel.classList.contains('collapsed');
    if(shown){
      var r=panel.getBoundingClientRect();
      want=(r.height>4&&r.top>0)?Math.max(0,Math.min(Math.round(innerHeight-r.top),Math.round(innerHeight-200))):0;
    }
  }catch(e){want=null}
  if(want===null){
    if(insetMine){insetMine=0;try{window.edInset=0;if(typeof size==='function')size();if(typeof draw==='function')draw()}catch(e){}}
    return;
  }
  if(!insetMine||Math.abs((window.edInset|0)-want)>2){
    insetMine=1;window.edInset=want;
    try{if(typeof size==='function')size();if(typeof draw==='function')draw()}catch(e){}
  }
}

/* اللوحة تظهر في «رندر» بس */
function sync(){
  dbg.sync++;
  var m='';
  try{m=window.viewApi?viewApi.get():''}catch(e){}
  var want=m==='render';

  var hide=!!window.__rrHidePanel;
  panel.classList.toggle('collapsed',!OPEN);
  try{var sm=panel.querySelector('#rr-sum');if(sm)sm.textContent=(applied?'شدة '+INT.toFixed(2):'مقفول');}catch(e){}
  panel.classList.toggle('show',want&&!hide);
  panel.style.display=(want&&!hide)?'flex':'none';

  if(!want&&damped)damp(false);
  if(!want)restoreSoft();

  hookRender();
  if(want){
    /* المساحة فوق جوه اللوحة = مقدار تقاطع أي عنصر عايم من التطبيق مع أعلى اللوحة، وصفر لو مفيش */
    if(!gapAt||Date.now()-gapAt>2000){gapAt=Date.now();setGap()}
    /* التطبيق بيحط قواعد inline بـ!important على عناصر غريبة، فبنكتب ours بنفس الأولوية وبعدها */
    try{
      panel.style.setProperty('position','fixed','important');
      panel.style.setProperty('left','0','important');
      panel.style.setProperty('right','0','important');
      panel.style.setProperty('bottom','calc(76px + env(safe-area-inset-bottom))','important');
      panel.style.setProperty('margin','0 auto','important');
      panel.style.setProperty('width','calc(100vw - 16px)','important');
      panel.style.setProperty('max-width','calc(100vw - 16px)','important');
      panel.style.setProperty('box-sizing','border-box','important');
      panel.style.setProperty('max-height','calc(100dvh - 190px)','important');
      panel.style.setProperty('overflow-y','auto','important');
      panel.style.setProperty('overflow-x','hidden','important');
      panel.style.setProperty('z-index','2147483000','important');
      panel.style.setProperty('background','#0e0f12','important');
      panel.style.setProperty('display',window.__rrHidePanel?'none':'flex','important');
    }catch(e){}
    if(applied)damp(true);
    if(applied&&softDone!==SOFT){setSoft(SOFT);softDone=SOFT}
    if(!applied)load(LIST[0].id).then(function(){markRow();updateBlob()});
    if(applied){updateBlob();if(roughDone!==ROUGH){applyRough();roughDone=ROUGH}}
    markRow();markTone();
    try{var R=getR();if(R&&Math.abs(R.toneMappingExposure-EXPO)>.01)R.toneMappingExposure=EXPO}catch(e){}
  }else{
    if(blob)blob.visible=false;
    restoreRough();roughDone=-1;
  }
  setInset();
}
setInterval(sync,500);
/* في وضع «رندر» الإطار نفسه بياخد وقت طويل، فالـsetInterval بيتأخر أو يقف. بنشغّل sync من الـrAF كمان
   (بفاصل 400ms) وبننده عليه فورًا لما الوضع يتغيّر، فاللوحة تظهر حتى لو التايمرز واقفة. */
var lastSync=0;
function tick(ts){try{if(!lastSync||ts-lastSync>400){lastSync=ts;sync()}}catch(e){}requestAnimationFrame(tick)}
try{requestAnimationFrame(tick)}catch(e){}
try{
  if(window.viewApi&&!viewApi.__rrHook){
    var __set=viewApi.set;
    viewApi.set=function(){var r=__set.apply(this,arguments);setTimeout(sync,0);return r};
    viewApi.__rrHook=1;
  }
}catch(e){}
sync();

/* تشخيص: بنمسك الكاميرا من جوه السكوب اللي فيه الريندرر (مش متاحة من بره) */
var camRef=null;
function hookRender(){
  try{
    var R=getR();if(!R||R.__rrCam)return;
    var o=R.render.bind(R);
    window.__rrCalls=window.__rrCalls||[];window.__rrCams=window.__rrCams||[];
    R.render=function(s,c){try{if(window.__rrCalls.length<60){window.__rrCalls.push({t:c.type,n:(s&&s.children)?s.children.length:-1,main:(function(){try{return s===S}catch(e){return null}})(),fov:(c.fov==null?null:+c.fov.toFixed(1)),asp:(c.aspect==null?null:+c.aspect.toFixed(3)),pm:(c.projectionMatrix?c.projectionMatrix.elements.slice(0,4).map(function(n){return +n.toFixed(3)}):null),vp:(function(){try{return R.getViewport(new THREE.Vector4()).toArray().map(Math.round)}catch(e){return null}})(),rt:(function(){try{return R.getRenderTarget()?1:0}catch(e){return null}})(),lr:(c.left==null?null:[+c.left.toFixed(2),+c.right.toFixed(2),+c.top.toFixed(2),+c.bottom.toFixed(2)]),iscam:(c.isPerspectiveCamera?'persp':(c.isOrthographicCamera?'ortho':'other')),same:(function(){try{return c===cam}catch(e){return null}})()})}}catch(e){}camRef=c;return o(s,c)};
    R.__rrCam=1;
  }catch(e){}
}
function camInfo(){
  try{
    var R=getR(),c=camRef;if(!R||!c)return null;
    var vp=R.getViewport(new THREE.Vector4()),sz=R.getSize(new THREE.Vector2());
    var list=(window.__rrCams||[]).map(function(k){return {t:k.type,fov:(k.fov==null?null:+k.fov.toFixed(1)),zoom:(k.zoom==null?null:+k.zoom.toFixed(2)),pos:k.position.toArray().map(function(n){return +n.toFixed(2)}),l:(k.left==null?null:+k.left.toFixed(0)),r:(k.right==null?null:+k.right.toFixed(0)),tp:(k.top==null?null:+k.top.toFixed(0)),bt:(k.bottom==null?null:+k.bottom.toFixed(0)),asp:(k.aspect==null?null:+k.aspect.toFixed(3))}});
    return {cams:list,pos:c.position.toArray().map(function(n){return +n.toFixed(2)}),fov:(c.fov==null?null:+c.fov.toFixed(1)),aspect:(c.aspect==null?null:+c.aspect.toFixed(3)),zoom:+(c.zoom||1).toFixed(2),type:c.type,
      vp:vp.toArray().map(Math.round),size:sz.toArray().map(Math.round),pr:R.getPixelRatio(),
      canvas:[R.domElement.width,R.domElement.height,R.domElement.clientWidth,R.domElement.clientHeight]};
  }catch(e){return {err:e.message}}
}

window.hdrApi={
  open:function(v){OPEN=(v==null)?!OPEN:!!v;sync();return OPEN},setInset:setInset,cam:camInfo,redraw:cleanDraw,dump:dump,setHemi:function(v){HEMI=Math.max(0,Math.min(2,+v||0));if(damped)damp(true);poke()},setSun:function(v){SUNK=Math.max(0,Math.min(3,+v||0));if(damped)damp(true);poke()},get lights(){return {hemi:HEMI,sun:SUNK}},
  load:load, setEnv:setEnv, setIntensity:setIntensity, setExposure:setExposure, setTone:setTone, setSoft:setSoft,
  setContact:setContact, setRough:setRough, blob:function(){return blob},
  list:LIST, parse:parseHDR,
  get state(){var R=getR();return {cur:cur&&cur.id,applied:applied,intensity:INT,exposure:EXPO,tone:TONE,err:lastErr,soft:SOFT,shadowType:(function(){try{return R&&R.shadowMap.type}catch(e){return null}})(),
    pr:R?R.getPixelRatio():null,rExposure:R?R.toneMappingExposure:null,toneMap:R?R.toneMapping:null,
    contact:CONTACT,rough:ROUGH,blob:!!(blob&&blob.visible),inset:(window.edInset|0),gap:(function(){try{return panel.querySelector('#rr-gap').style.height}catch(e){return null}})(),
    env:(function(){try{return !!S.environment}catch(e){return 'noS'}})(),want:wantOn(),dbg:dbg}}
};
window.rrApi=window.hdrApi;
})();
