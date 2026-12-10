// 🎬 تايم لاين الأنيميشن: شريط تحت فيه مفاتيح الكاميرا والمجسمات والمصابيح (md-ak + KF)، رأس تشغيل بتسحبه، وبداية/نهاية للمشهد
(function(){
const TL={s:0,e:null,loop:0,playing:0,fps:30,sel:null};window.tlState=TL;window.tlHooks=window.tlHooks||[];
const NS=document.createElement('div');NS.id='tlbar';NS.dir='ltr';
NS.style.cssText='display:none;position:fixed;left:0;right:0;bottom:0;z-index:12;background:#10151df2;border-top:1px solid #2a3550;color:#dde;font-size:12px;padding:4px 6px 6px;touch-action:none;user-select:none;-webkit-user-select:none';
document.body.appendChild(NS);
const tg=document.createElement('button');tg.textContent='🎬 تايم لاين';tg.style.cssText='position:fixed;right:6px;bottom:100px;z-index:11;padding:8px 10px';document.body.appendChild(tg);
const LBL=46,EASEK='io';
const T=()=>{try{return kfT}catch(e){return 0}};
const setT=t=>{t=Math.max(0,t);try{kfSetT(t)}catch(e){}};
const keyMax=()=>{let m=0;try{m=Math.max(m,kfDur())}catch(e){}items.forEach(o=>{const a=o.userData.ak;if(a&&a.length)m=Math.max(m,a[a.length-1].t)});(window.tlExtra||[]).forEach(f=>{try{m=Math.max(m,f())}catch(e){}});return m};
const END=()=>TL.e!=null?TL.e:Math.max(5,keyMax());
const RNG=()=>Math.max(10,Math.ceil(Math.max(END(),keyMax())*1.15));
function rows(){const r=[{id:'cam',lab:'🎥',keys:KF,cam:1}];const seen=new Set();
 const add=o=>{if(!o||seen.has(o))return;const a=o.userData.ak;if(a&&a.length&&r.length<5){seen.add(o);r.push({id:o.id,lab:o.userData.light?'💡':(o.userData.ch?'🧍':'◆'),keys:a,obj:o,cam:0})}};
 add(sel);items.forEach(add);return r}
let W=300,RG=10,P=null,els={};
const x2t=x=>Math.round(((x-LBL)/Math.max(50,W-LBL)*RG)*10)/10,t2x=t=>LBL+t/RG*(W-LBL);
function mk(tag,css,txt){const e=document.createElement(tag);if(css)e.style.cssText=css;if(txt!=null)e.textContent=txt;return e}
function btn(t,f,bg){const b=mk('button','min-height:34px;padding:2px 8px;flex:none'+(bg?';background:'+bg:''),t);b.onclick=f;return b}
function build(){NS.innerHTML='';W=NS.clientWidth||innerWidth;RG=RNG();const E=END();
 const top=mk('div','display:flex;gap:4px;align-items:center;flex-wrap:wrap;margin-bottom:3px');
 top.append(btn('⏮',()=>{TL.playing=0;setT(TL.s);build()}),btn(TL.playing?'⏸':'▶',()=>{if(TL.playing)TL.playing=0;else{if(T()<TL.s||T()>=END())setT(TL.s);TL.playing=1}build()},TL.playing?'#2b6a3a':''),btn(TL.loop?'🔁✓':'🔁',()=>{TL.loop=TL.loop?0:1;build()},TL.loop?'#2b4a6a':''),
  btn('＋🎥',()=>{addCam()}),btn('＋◆',()=>{addObj()}),btn('🗑',()=>{delKey()}),btn('⇤ بداية',()=>{TL.s=Math.min(T(),END()-.1);build()}),btn('⇥ نهاية',()=>{TL.e=Math.max(T(),TL.s+.1);build()}),btn('📈',()=>{window.spApi&&spApi.open()}),btn('🎞⬇ فيديو',()=>{exportRange()},'#6a2b4a'),btn('×',()=>{close()}));
 els.time=mk('span','margin-left:auto;color:#8fd;font-size:12px;white-space:nowrap');top.appendChild(els.time);NS.appendChild(top);
 const box=mk('div','position:relative;max-height:120px;overflow-y:auto;overflow-x:hidden');NS.appendChild(box);
 // مسطرة
 const ru=mk('div','position:relative;height:22px;background:#1b2230;border-radius:4px;margin-left:'+0+'px;cursor:pointer');box.appendChild(ru);
 const step=RG>40?10:RG>20?5:1;for(let t=0;t<=RG;t+=step){ru.appendChild(mk('div','position:absolute;left:'+t2x(t)+'px;top:0;height:22px;border-left:1px solid #3a4560;padding-left:2px;font-size:10px;color:#9ab',t+'s'))}
 ru.appendChild(mk('div','position:absolute;left:'+LBL+'px;width:'+Math.max(0,t2x(TL.s)-LBL)+'px;top:0;height:22px;background:#0006'));
 ru.appendChild(mk('div','position:absolute;left:'+t2x(E)+'px;right:0;top:0;height:22px;background:#0006'));
 const hs=mk('div','position:absolute;left:'+(t2x(TL.s)-6)+'px;top:0;width:12px;height:22px;background:#2ea64a;border-radius:3px;text-align:center;font-size:9px;line-height:22px;color:#fff','▶');
 const he=mk('div','position:absolute;left:'+(t2x(E)-6)+'px;top:0;width:12px;height:22px;background:#d04040;border-radius:3px;text-align:center;font-size:9px;line-height:22px;color:#fff','■');
 ru.append(hs,he);
 ru.onpointerdown=e=>{if(e.target===hs||e.target===he)return;P={k:'scrub'};ru.setPointerCapture(e.pointerId);TL.playing=0;scrub(e)};
 ru.onpointermove=e=>{if(P&&P.k==='scrub')scrub(e)};ru.onpointerup=ru.onpointercancel=()=>{P=null};
 const bound=(h,k)=>{h.onpointerdown=e=>{e.stopPropagation();P={k};h.setPointerCapture(e.pointerId)};h.onpointermove=e=>{if(!P||P.k!==k)return;const t=Math.max(0,x2t(e.clientX-NS.getBoundingClientRect().left));if(k==='s')TL.s=Math.min(t,END()-.1);else TL.e=Math.max(t,TL.s+.1);h.style.left=(t2x(k==='s'?TL.s:TL.e)-6)+'px';tick()};h.onpointerup=h.onpointercancel=()=>{P=null;build()}};bound(hs,'s');bound(he,'e');
 // صفوف
 const rs=rows();rs.forEach(rw=>{const row=mk('div','position:relative;height:26px;margin-top:2px;background:#161c28;border-radius:4px');
  row.appendChild(mk('div','position:absolute;left:2px;top:3px;width:'+(LBL-6)+'px;font-size:15px;text-align:center',rw.lab));
  rw.keys.forEach((k,i)=>{const on=TL.sel&&TL.sel.k===k;const d=mk('div','position:absolute;left:'+(t2x(k.t)-9)+'px;top:3px;width:18px;height:20px;line-height:20px;text-align:center;font-size:17px;color:'+(on?'#ffd23a':'#6cf')+';cursor:grab;touch-action:none',on?'◆':'◇');
   d.onpointerdown=e=>{e.stopPropagation();TL.sel={k,rw};P={k:'key',key:k,rw,moved:0};d.setPointerCapture(e.pointerId);if(rw.obj&&sel!==rw.obj)try{/** @type {any} */(select).apply(null,[rw.obj])}catch(_){}build2()};
   d.onpointermove=e=>{if(!P||P.key!==k)return;const t=Math.max(0,x2t(e.clientX-NS.getBoundingClientRect().left));if(t!==k.t){k.t=t;P.moved=1;d.style.left=(t2x(t)-9)+'px';setT(t);tick()}};
   d.onpointerup=d.onpointercancel=()=>{if(P&&P.moved){rw.keys.sort((a,b)=>a.t-b.t);if(rw.cam)try{kfRender()}catch(_){}}P=null;build()};
   row.appendChild(d)});box.appendChild(row)});
 // رأس التشغيل
 els.ph=mk('div','position:absolute;top:0;bottom:0;width:2px;background:#ff4d4d;pointer-events:none;z-index:2');box.appendChild(els.ph);
 els.box=box;tick()}
function build2(){}
function scrub(e){const t=x2t(e.clientX-NS.getBoundingClientRect().left);setT(Math.max(0,t));tick()}
function tick(){if(!els.ph)return;const t=T();els.ph.style.left=t2x(t)+'px';const fr=Math.round(t*TL.fps);els.time.textContent=t.toFixed(2)+'s · ف'+fr+' | '+TL.s.toFixed(1)+'→'+END().toFixed(1)+'s'}
function addCam(){const t=Math.round(T()*10)/10;const k={p:cam.position.toArray(),q:cam.quaternion.toArray(),f:cam.fov,t,e:EASEK};const i=KF.findIndex(x=>Math.abs(x.t-t)<.05);if(i>=0)KF[i]=k;else{KF.push(k);KF.sort((a,b)=>a.t-b.t)}try{kfRender()}catch(e){}TL.sel={k,rw:{cam:1,keys:KF}};build()}
function addObj(){if(!sel){alert('اختار مجسم أو مصباح أو شخصية الأول');return}const t=Math.round(T()*10)/10;try{akTest.addKey(sel,t)}catch(e){}build()}
function delKey(){const s=TL.sel;if(!s)return;const a=s.rw.keys,i=a.indexOf(s.k);if(i>=0){a.splice(i,1);if(s.rw.cam)try{kfRender()}catch(e){}else if(!a.length&&s.rw.obj)delete s.rw.obj.userData.ak}TL.sel=null;build()}
function open(){NS.style.display='block';tg.style.display='none';build()}
function close(){TL.playing=0;NS.style.display='none';tg.style.display=''}
tg.onclick=open;window.tlOpen=open;
// حلقة: تشغيل + هوكس (المسار وغيره) + تحريك رأس التشغيل
let last=performance.now();
(function lp(){requestAnimationFrame(lp);const n=performance.now(),dt=Math.min(.25,(n-last)/1000);last=n;
 if(TL.playing){let t=T()+dt;const E=END();if(t>=E){if(TL.loop)t=TL.s;else{t=E;TL.playing=0;if(NS.style.display!=='none')build()}}setT(t)}
 let on=false;try{on=kfOn}catch(e){}if(on)window.tlHooks.forEach(h=>{try{h(T())}catch(e){}});
 if(NS.style.display!=='none'&&!P)tick()})();
addEventListener('resize',()=>{if(NS.style.display!=='none')build()});
// حفظ/تحميل
const _js=JSON.stringify;JSON.stringify=function(v,...a){if(v&&typeof v==='object'&&Array.isArray(v.items)&&v.W!==undefined&&v.TL===undefined&&!window.__opsCap){try{v.TL={s:TL.s,e:TL.e,l:TL.loop}}catch(e){}}return _js.call(this,v,...a)};
const _lr=window.loadRoom;window.loadRoom=function(d){const r=_lr(d);if(d&&d.TL&&!window.__opsClone){TL.s=d.TL.s||0;TL.e=d.TL.e;TL.loop=d.TL.l?1:0}return r};

// ---- تصدير الفيديو للمدى (بداية→نهاية) بوقت حقيقي ثابت ----
let xb=0;window.tlExporting=()=>xb;
async function exportRange(){if(xb)return;const $=id=>document.getElementById(id);
 if(!window.MediaRecorder||!$('c').captureStream){alert('المتصفح ده مش بيدعم التسجيل');return}
 const E=END(),S0=TL.s,D=E-S0;if(D<.2){alert('المدى قصير: حدد بداية ونهاية');return}
 const mime=(['video/mp4;codecs=avc1.42E01E','video/mp4','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(m=>MediaRecorder.isTypeSupported(m)))||'';
 const fps=+($('xfps')&&$('xfps').value)||30,th=+($('xres')&&$('xres').value)||720;xb=1;TL.playing=0;
 const bps=Math.max(4e5,Math.min(th>=720?5e6:2.5e6,150*1048576*8/D));
 const ow=innerWidth,oh=innerHeight,opr=R.getPixelRatio(),pr=Math.min(2,th/Math.min(ow,oh));
 R.setPixelRatio(pr);size();if(window.comp){comp.setPixelRatio(pr);comp.setSize(ow,oh)}
 const st=$('c').captureStream(fps),chunks=[];const rec=new MediaRecorder(st,Object.assign({videoBitsPerSecond:bps},mime?{mimeType:mime}:{}));
 rec.ondataavailable=e=>e.data&&e.data.size&&chunks.push(e.data);const done=new Promise(r=>rec.onstop=r);
 const say=t=>{if(els.time)els.time.textContent=t};
 setT(S0);await new Promise(r=>setTimeout(r,300));rec.start(500);const t0=performance.now();let fr=0;
 await new Promise(res=>{(function f(){const el=(performance.now()-t0)/1000;fr++;if(el>=D){setT(E);res();return}setT(S0+el);say('🔴 بيسجّل '+el.toFixed(1)+' / '+D.toFixed(1)+' ث');requestAnimationFrame(f)})()});
 await new Promise(r=>setTimeout(r,150));rec.stop();await done;
 const wall=(performance.now()-t0)/1000;R.setPixelRatio(opr);size();if(window.comp){comp.setPixelRatio(opr);comp.setSize(ow,oh)}
 const blob=new Blob(chunks,{type:(mime||'video/webm').split(';')[0]});window.__exp=blob;const ext=blob.type.includes('mp4')?'mp4':'webm';
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='room-timeline.'+ext;a.click();
 window.tlExpInfo={range:[S0,E],D,wall,size:blob.size,ext,fps,frames:fr,render:+(fr/wall).toFixed(1)};xb=0;say('خلص: '+(blob.size/1048576).toFixed(1)+' MB · '+ext+' · '+D.toFixed(1)+' ث ('+fps+' fps)');return window.tlExpInfo}
window.tlExport=exportRange;
window.tlApi={build,addCam,addObj,delKey,open,close,END,RNG,rows};
})();
;(function(){const s=document.createElement("script");s.src="models-data/md-pa.js";document.body.appendChild(s)})();
