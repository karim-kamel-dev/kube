// ===== المرحلة 3: الطبقات تفتح بانل العنصر + قفل بانل «المكونات» و«التوهج» القديمين =====
// كل وظيفة كانت في البانلين موجودة في مكانها الجديد: التوهج وضوء الفيديو جوه بانل العنصر،
// والقايمة/الإخفاء/الحذف في بانل الطبقات، والقماش والنصوص هنا تحت في الطبقات.
(function(){
if(window.it3)return;
"use strict";
const $=id=>document.getElementById(id);

/* 1) البانلز القديمة تتقفل نهائياً (وظايفها اتنقلت) */
try{const st=document.createElement('style');st.id='kk-it3-css';
 st.textContent='#ltp,#olp,#ltopen,#olopen,#olfromly,#clkill{display:none!important}body.it3-lp-hide #lp{display:none!important}';
 document.head.appendChild(st)}catch(e){}

/* 2) نشيل تايلاتها من الجريد */
function dropTiles(){
 try{
  if(!window.kuApi||!kuApi.G)return false;
  const bad=['#ltopen','#olopen','#olfromly','#clkill'];
  kuApi.G.forEach(g=>{if(g&&g[3])g[3]=g[3].filter(t=>bad.indexOf(t[2])<0)});
  return true}catch(e){return false}
}
if(!dropTiles()){let n=0;const iv=setInterval(()=>{if(dropTiles()||++n>20)clearInterval(iv)},800)}

/* 4) القماش والنصوص: مكانهم الجديد تحت في بانل الطبقات */
function buildBox(){
 const ly=$('lyp');if(!ly)return;
 if($('it3box'))return;
 const box=document.createElement('div');box.id='it3box';
 box.style.cssText='display:flex;flex-direction:column;gap:4px;margin-top:6px;border-top:1px solid rgba(255,255,255,.08);padding-top:6px';
 const t=document.createElement('div');t.textContent='🧵 القماش والنصوص';t.style.cssText='font-size:11px;color:#8fa3b8';
 box.appendChild(t);
 const cb=document.createElement('button');cb.textContent='🧣 شيل القماش';
 cb.onclick=function(){try{window.fxKill&&fxKill();render()}catch(e){}refresh()};
 box.appendChild(cb);
 try{
  const DS=window.decApi&&decApi.DS;
  if(DS&&DS.list&&DS.list.length){
   DS.list.forEach(function(d,i){
    if(!d.placed)return;
    const r=document.createElement('div');r.style.cssText='display:flex;gap:4px;align-items:center';
    const n=document.createElement('span');
    n.textContent=(d.kind==='text'?'🪧 ':'🖼 ')+String(d.text||'').slice(0,14);
    n.style.cssText='flex:1;font-size:11px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis';
    const dl=document.createElement('button');dl.textContent='🗑';
    dl.onclick=function(){try{decApi.del(i);render()}catch(e){};refresh()};
    r.append(n,dl);box.appendChild(r)})}
 }catch(e){}
 ly.appendChild(box);
}
function refresh(){const b=$('it3box');if(b)b.remove();buildBox()}
setInterval(function(){const ly=$('lyp');if(ly&&ly.style.display!=='none'&&!$('it3box'))buildBox()},900);

/* 5) بانل إضاءة المشهد (#lp): مايطلعش لوحده مع اختيار لمبة، وبيفتح من زرار «إضاءة» بس */
(function(){
 let allow=0;
 document.body.classList.add('it3-lp-hide');
 document.addEventListener('click',function(e){
  try{
   const t=e.target;if(!t||!t.closest)return;
   if(t.id==='bli'||t.closest('#bli')){
    allow=Date.now()+2000;
    document.body.classList.remove('it3-lp-hide');
    setTimeout(function(){const lp=document.getElementById('lp');if(!lp)return;
     lp.style.display='flex';document.body.classList.remove('it3-lp-hide')},80);
   }
  }catch(x){}
 },true);
 setInterval(function(){
  try{
   const lp=document.getElementById('lp');if(!lp)return;
   const lyp=document.getElementById('lyp');
   if(lyp&&lyp.style.display==='flex'&&lp.style.display!=='none'){document.body.classList.add('it3-lp-hide');return}
   if(Date.now()<allow)return;
   if(lp.style.display==='none')document.body.classList.add('it3-lp-hide');
  }catch(e){}
 },500);
})();

window.it3={refresh};
})();
