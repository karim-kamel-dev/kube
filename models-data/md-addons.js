// 🧩 الإضافات: كل حاجة ضفناها فوق أدوات البرنامج الرئيسية، في لوحة واحدة، كل واحدة تتفتح وتتقفل لوحدها. محلي
(function(){
"use strict";
if(window.__addons)return;window.__addons=1;
const $=id=>document.getElementById(id);
const LS='kk_addons';
let st={};try{st=JSON.parse(localStorage.getItem(LS)||'{}')}catch(e){st={}}
const ADD=[
 {id:'cine',n:'🎞️ سينما',d:'عمق ميدان + ألوان وفينييت وحبيبات وتسريب ضوء',btn:'cinopen'},
 {id:'dec', n:'🪧 نص ولوجو',d:'نص أو صورة ملزوقة على حيطة أو سطح بالمنظور',btn:'decopen'},
 {id:'out', n:'🗂 أوتلاينر',d:'شجرة المشهد: طبقات وأجسام، إظهار وقفل وسحب',btn:'lyopen'},
 {id:'fx',  n:'💥 مؤثرات',d:'كسر إزاز، رصاص ودم، ثقب أسود، خبطة العربية، طيران الشخصية',btn:'hitopen'},
 {id:'wx',  n:'🌦 طقس',d:'مطر وثلج وهوا',btn:'wxopen'},
 {id:'fol', n:'🎬 كاميرا تتبع',d:'كاميرا بتتبع العربية: خلف/جانب/أمام/فوق',btn:'folopen'}
];
const on=id=>st[id]!==0;
function paint(){
 let s=$('kk-addon-css');
 if(!s){s=document.createElement('style');s.id='kk-addon-css';(document.head||document.body).appendChild(s)}
 s.textContent=ADD.map(a=>'#'+a.btn+'{display:none!important}').join('\n');
 try{window.__cineOff=on('cine')?0:1}catch(e){}
}
function clearScene(id){
 try{
  if(id==='wx'&&window.wxApi&&wxApi.WX){const W=wxApi.WX;
   if(W.rain)W.rain.on=0;if(W.snow)W.snow.on=0;if(W.wind)W.wind.k=0;
   if(W.props)Object.keys(W.props).forEach(k=>W.props[k]=0);
   if(wxApi.paused!==undefined)wxApi.paused=true;
  }
  if(id==='fx'){try{window.fxRestore&&window.fxRestore()}catch(e){}try{window.fxKill&&window.fxKill()}catch(e){}
   try{if(window.hitApi&&hitApi.H){hitApi.H.emit&&(hitApi.H.emit.length=0)}}catch(e){}
  }
  if(id==='dec'&&window.decApi&&decApi.root)decApi.root.visible=false;
  if(id==='fol'&&window.folState)folState.on=0;
  if(id==='out'&&document.getElementById('lyp'))document.getElementById('lyp').style.display='none';
 }catch(e){}
}
function restoreScene(id){
 try{
  if(id==='wx'&&window.wxApi){if(wxApi.paused!==undefined)wxApi.paused=false}
  if(id==='dec'&&window.decApi&&decApi.root)decApi.root.visible=true;
 }catch(e){}
}
function save(){try{localStorage.setItem(LS,JSON.stringify(st))}catch(e){}}
paint();

const pd=document.createElement('div');pd.id='addp';
pd.style.cssText='display:none;position:fixed;top:100px;right:6px;z-index:10;background:#12161ef2;border:1px solid #2a3550;border-radius:12px;padding:8px;flex-direction:column;gap:6px;color:#dde;font-size:13px;width:min(330px,93vw);max-height:72vh;overflow-y:auto';
document.body.appendChild(pd);
function row(){const d=document.createElement('div');d.style.cssText='display:flex;gap:6px;align-items:center;background:#182031;border-radius:8px;padding:6px';return d}
function btn(t,css){const b=document.createElement('button');b.type='button';b.textContent=t;b.style.cssText='background:#1e2532;color:#dde;border:1px solid #2a3550;border-radius:6px;font-size:12px;padding:4px 7px;'+(css||'');return b}
function render(){
 pd.innerHTML='';
 const hd=document.createElement('div');hd.style.cssText='display:flex;justify-content:space-between;align-items:center';
 const t=document.createElement('b');t.textContent='🧩 الإضافات';hd.appendChild(t);
 const x=btn('×','padding:1px 8px');x.onclick=()=>{pd.style.display='none'};hd.appendChild(x);pd.appendChild(hd);
 const hint=document.createElement('div');hint.textContent='الإضافات منفصلة عن الأدوات الرئيسية: الأدوات الرئيسية في الشريط تحت، ودي إضافاتنا بتتفتح من هنا.';
 hint.style.cssText='font-size:11px;color:#9ab;line-height:1.35';pd.appendChild(hint);
 ADD.forEach(a=>{
  const r=row();
  const box=document.createElement('div');box.style.cssText='flex:1;min-width:0';
  const nm=document.createElement('div');nm.textContent=a.n;nm.style.cssText='font-size:13px;color:#eef';
  const ds=document.createElement('div');ds.textContent=a.d;ds.style.cssText='font-size:11px;color:#9ab;line-height:1.3';
  box.append(nm,ds);r.appendChild(box);
  const sw=btn(on(a.id)?'شغال':'مقفول');
  sw.style.cssText+='min-width:62px;'+(on(a.id)?'background:#1f5c33;border-color:#2f8a4e;':'background:#2a2230;border-color:#4a3355;');
  const cl=btn('🧹 نضّف');cl.style.cssText+='min-width:52px;font-size:11px;background:#3a2f1e;border-color:#6b5527';
  cl.onclick=()=>{clearScene(a.id);cl.textContent='✓ تم';setTimeout(()=>{cl.textContent='🧹 نضّف'},900)};
  r.appendChild(cl);
  sw.onclick=()=>setOn(a.id,!on(a.id));
  r.appendChild(sw);
  const op=btn('افتح');op.onclick=()=>{const b=$(a.btn);if(b&&b.click){b.click();pd.style.display='none'}else{alert('الإضافة دي مش محمّلة')}};
  r.appendChild(op);
  pd.appendChild(r);
 });
 const note=document.createElement('div');
 note.textContent='كل إضافة ليها مفتاح: لو قفلتها بتوقف وبتنضّف اللي هي عملته في المشهد. وزر 🧹 نضّف بينضّف المشهد من غير ما تقفل الإضافة. الاختيار بيتحفظ على الجهاز.';
 note.style.cssText='font-size:11px;color:#6b7a90;line-height:1.3';pd.appendChild(note);
}
const dl=$('del'),ob=document.createElement('button');ob.id='addopen';ob.textContent='🧩 إضافات';
(dl?dl.parentNode:document.body).insertBefore(ob,dl);
ob.onclick=()=>{if(pd.style.display==='flex'){pd.style.display='none'}else{render();pd.style.display='flex'}};
function setOn(id,v){const was=on(id);st[id]=v?1:0;save();paint();
 if(was&&!v)clearScene(id);else if(!was&&v)restoreScene(id);render()}
window.addonApi={list:ADD,state:st,isOn:on,toggle:id=>setOn(id,!on(id)),set:setOn,open:()=>{render();pd.style.display='flex'}};
})();
