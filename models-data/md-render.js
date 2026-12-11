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
function damp(on){
  try{
    if(on){
      hemi.intensity=LS.hemi*0.05;
      fillL.intensity=0;
      fillL.visible=false;
      sun.intensity=LS.sun*0.5;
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
  return true;
}
function setEnv(on){
  if(!on){window.__hdrTex=null;try{if(typeof applyQ==='function')applyQ();else S.environment=null}catch(e){}applied=false;return false}
  if(!cur)load(LIST[0].id);
  return applyEnv();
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
    R.shadowMap.type=THREE.PCFShadowMap;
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

/* ---------- اللوحة: في وضع «رندر» بس ---------- */
var st=document.createElement('style');
st.id='rr-style';
st.textContent=[
'#rr-panel{position:fixed;left:8px;right:8px;bottom:calc(76px + env(safe-area-inset-bottom));z-index:9999;display:none;flex-direction:column;gap:6px;padding:9px;border-radius:14px;background:#0e0f12!important;border:1px solid rgba(255,255,255,.12);box-shadow:0 8px 24px rgba(0,0,0,.5);direction:rtl;font-family:"IBM Plex Sans Arabic",sans-serif;color:#e7e8ee}',
'#rr-panel.show{display:flex}',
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
panel.innerHTML='<div class="rr-h"><b>إضاءة الرندر</b><i id="rr-src" style="font-style:normal;opacity:.6">HDRI</i></div>'+
 '<div id="rr-row1"></div>'+
 '<label class="rr-sl"><span>شدة البيئة</span><input id="rr-int" type="range" min="0" max="3" step="0.05" value="1"><b class="rr-v" id="rr-int-v">1.00</b></label>'+
 '<label class="rr-sl"><span>التعريض</span><input id="rr-exp" type="range" min="0.2" max="3" step="0.05" value="0.9"><b class="rr-v" id="rr-exp-v">0.90</b></label>'+
 '<label class="rr-sl"><span>نعومة الشمس</span><input id="rr-soft" type="range" min="1" max="10" step="0.5" value="4"><b class="rr-v" id="rr-soft-v">4.0</b></label>'+
 '<div id="rr-tone"></div>';
document.body.appendChild(panel);
/* inline, so no stylesheet of the app can put it back in the flow or under a chip */
panel.style.cssText='position:fixed;left:8px;right:8px;bottom:calc(76px + env(safe-area-inset-bottom));z-index:9999;display:none;flex-direction:column;gap:6px;padding:9px;border-radius:14px;background:#0e0f12;border:1px solid rgba(255,255,255,.12);box-shadow:0 8px 24px rgba(0,0,0,.6);direction:rtl;font-family:"IBM Plex Sans Arabic",sans-serif;color:#e7e8ee';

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
var toneBox=panel.querySelector('#rr-tone');
TONES.forEach(function(t){
  if(THREE[t[0]+'ToneMapping']===undefined)return;
  var b=document.createElement('button');b.textContent=t[1];b.dataset.k=t[0];
  b.onclick=function(){setTone(t[0]);markTone()};
  toneBox.appendChild(b);
});
function markTone(){[].forEach.call(toneBox.children,function(b){b.classList.toggle('on',b.dataset.k===TONE)})}
markTone();

/* اللوحة تظهر في «رندر» بس */
function sync(){
  dbg.sync++;
  var m='';
  try{m=window.viewApi?viewApi.get():''}catch(e){}
  var want=m==='render';

  panel.classList.toggle('show',want);
  panel.style.display=want?'flex':'none';

  if(!want&&damped)damp(false);
  if(!want)restoreSoft();

  if(want){
    /* مساحة فوق جوه اللوحة بقدر ارتفاع الشريحة العايمة، فمحتواها يبدأ تحتها */
    if(!padSet){
      try{
        var xf=document.getElementById('kk-xf');
        var h=xf?Math.round(xf.getBoundingClientRect().height):0;
        if(h>0){pad=h+12;padSet=true}
      }catch(e){}
    }
    /* التطبيق بيحط على اللوحة قواعد inline بـ!important، فبنكتب ours بنفس الأولوية وبعدها */
    try{
      panel.style.setProperty('position','fixed','important');
      panel.style.setProperty('left','8px','important');
      panel.style.setProperty('right','8px','important');
      panel.style.setProperty('bottom','calc(76px + env(safe-area-inset-bottom))','important');
      panel.style.setProperty('z-index','2147483000','important');
      panel.style.setProperty('padding-top',(pad||64)+'px','important');
      panel.style.setProperty('background','#0e0f12','important');
      panel.style.setProperty('display','flex','important');
    }catch(e){}
    if(applied)damp(true);
    if(applied)setSoft(SOFT);
    if(!applied)load(LIST[0].id).then(markRow);
    markRow();markTone();
    try{var R=getR();if(R&&Math.abs(R.toneMappingExposure-EXPO)>.01)R.toneMappingExposure=EXPO}catch(e){}
  }
}
setInterval(sync,500);
sync();

window.hdrApi={
  load:load, setEnv:setEnv, setIntensity:setIntensity, setExposure:setExposure, setTone:setTone, setSoft:setSoft,
  list:LIST, parse:parseHDR,
  get state(){var R=getR();return {cur:cur&&cur.id,applied:applied,intensity:INT,exposure:EXPO,tone:TONE,err:lastErr,soft:SOFT,shadowType:(function(){try{return R&&R.shadowMap.type}catch(e){return null}})(),
    pr:R?R.getPixelRatio():null,rExposure:R?R.toneMappingExposure:null,toneMap:R?R.toneMapping:null,
    env:(function(){try{return !!S.environment}catch(e){return 'noS'}})(),want:wantOn(),dbg:dbg}}
};
window.rrApi=window.hdrApi;
})();
