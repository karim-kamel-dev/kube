(function(){
if(window.kuT)return;
const LANGS=[['ar','العربية'],['en','English'],['es','Español'],['it','Italiano'],['de','Deutsch'],['fr','Français'],['zh','简体中文'],['ja','日本語'],['ko','한국어']];
const D=window.__kuD;
const LS='kk_lang',CODES=LANGS.map(x=>x[0]);
const BCP={ar:'ar',en:'en',es:'es',it:'it',de:'de',fr:'fr',zh:'zh-Hans',ja:'ja',ko:'ko'};
function detect(list){
 list=list||(navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||'en']);
 for(const raw of list){
  const p=String(raw).toLowerCase().replace(/_/g,'-').split('-'),b=p[0];
  if(b==='zh'){ // Simplified only: zh, zh-cn, zh-sg, zh-hans*. Traditional (hant/tw/hk/mo) is not offered.
   const r=p.slice(1);
   if(r.includes('hant')||r.includes('tw')||r.includes('hk')||r.includes('mo'))continue;
   return 'zh'}
  if(CODES.includes(b))return b}
 return 'ar'}
let cur=null;try{cur=localStorage.getItem(LS)}catch(e){}
let chosen=CODES.includes(cur);if(!chosen)cur='ar'; // Arabic is the default; the menu still switches
const AR=/[\u0600-\u06FF]/;
const esc=s=>s.replace(/[.*+?^${}()|[\]\\\/]/g,'\\$&');
const rx={};
function rxFor(l){if(rx[l])return rx[l];const d=D[l];const ks=Object.keys(d).sort((a,b)=>b.length-a.length);
 rx[l]=new RegExp('(?<![\\u0600-\\u06FF])(?:'+ks.map(esc).join('|')+')(?![\\u0600-\\u06FF])','g');return rx[l]}
// supplementary entries: XR = english -> target (for text that is english in the source)
// XA = arabic -> target (for arabic source strings the main dictionaries miss)
const XR={
 ar:{"exposure":"تعريض","Device":"الجهاز","60 fps (لو Device يقدر)":"60 إطار/ث (لو الجهاز يقدر)","min ":"أقل ","worst frame":"أسوأ فريم","CPU":"معالج"},
 en:{"60 fps (لو Device يقدر)":"60 fps (if the device can)","Turn شمال":"Turn left","👥 Woman 56 أ":"👥 Woman 56 A","👥 Woman 56 ب":"👥 Woman 56 B"},
 es:{"exposure":"exposición"},it:{"exposure":"esposizione"},de:{"exposure":"Belichtung"},fr:{"exposure":"exposition"},zh:{"exposure":"曝光"},ja:{"exposure":"露出"},ko:{"exposure":"노출"}
};
const XA={en:{"شيل القماش":"Remove cloth","المكونات":"Components","حقوق وتراخيص":"Credits & licences","Turn شمال":"Turn left","👥 Woman 56 أ":"👥 Woman 56 A","👥 Woman 56 ب":"👥 Woman 56 B"},
 es:{"شيل القماش":"Quitar tela","المكونات":"Componentes","حقوق وتراخيص":"Créditos y licencias"},
 it:{"شيل القماش":"Rimuovi stoffa","المكونات":"Componenti","حقوق وتراخيص":"Crediti e licenze"},
 de:{"شيل القماش":"Stoff entfernen","المكونات":"Komponenten","حقوق وتراخيص":"Danksagungen und Lizenzen"},
 fr:{"شيل القماش":"Retirer le tissu","المكونات":"Composants","حقوق وتراخيص":"Crédits et licences"},
 zh:{"شيل القماش":"移除布料","المكونات":"组件","حقوق وتراخيص":"致谢与许可"},
 ja:{"شيل القماش":"布を外す","المكونات":"コンポーネント","حقوق وتراخيص":"クレジットとライセンス"},
 ko:{"شيل القماش":"천 제거","المكونات":"구성 요소","حقوق وتراخيص":"크레딧 및 라이선스"}};
for(const l in XA){D[l]=Object.assign({},D[l]||{},XA[l]);if(rx[l])delete rx[l]}
const RV={},RX={};
function revFor(l){
 if(RV[l])return RV[l];
 const r={},en=D['en']||{},tgt=D[l]||{};
 for(const ar in en){const e=en[ar];if(!e||!e.trim())continue;const t=(l==='ar')?ar:tgt[ar];
  if(t&&t!==e&&!AR.test(e))r[e.trim()]=t}
 const X=XR[l]||{};for(const k in X)r[k]=X[k];
 RV[l]=r;return r}
function rxRev(l){if(RX[l])return RX[l];const r=revFor(l),ks=Object.keys(r).sort((a,b)=>b.length-a.length);
 RX[l]=new RegExp('(?<![A-Za-z0-9])(?:'+ks.map(esc).join('|')+')(?![A-Za-z0-9])','g');return RX[l]}
function tr(s,l){l=l||cur;if(!s)return s;let o=s;
 if(l!=='ar'&&D[l]&&AR.test(o))o=o.replace(rxFor(l),m=>D[l][m]!=null?D[l][m]:m);
 const r=revFor(l);if(/[A-Za-z]{2,}/.test(o)&&Object.keys(r).length)o=o.replace(rxRev(l),m=>r[m]!=null?r[m]:m);
 return o}
const TO=new WeakMap(),LAST=new WeakMap(),AO=new WeakMap();
const ATT=['placeholder','title','aria-label'];
function doText(n){
 if(n.parentNode&&n.parentNode.closest&&n.parentNode.closest('[data-no-tr]'))return;
 const p=n.parentNode;if(p&&(p.tagName==='SCRIPT'||p.tagName==='STYLE'))return;
 const d=n.data,known=LAST.get(n);
 if(p&&p.tagName==='OPTION'&&!p.hasAttribute('value')&&AR.test(d)&&known===undefined)p.setAttribute('value',d);
 if(known!==undefined&&d===known)return; // our own write
 if(!AR.test(d)){if(TO.has(n)&&d!==known){TO.delete(n);LAST.delete(n)}return}
 TO.set(n,d);const t=tr(d);LAST.set(n,t);if(t!==d)n.data=t}
function doEl(e){if(e.nodeType!==1)return;for(const a of ATT){const v=e.getAttribute(a);if(v==null)continue;let o=AO.get(e);if(!o){o={};AO.set(e,o)}
  if(o[a]&&o[a].t===v)continue;if(!AR.test(v))continue;const t=tr(v);o[a]={o:v,t};if(t!==v)e.setAttribute(a,t)}}
function walk(root){if(!root)return;if(root.nodeType===3){doText(root);return}if(root.nodeType!==1)return;doEl(root);
 const w=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode())){if(n.nodeType===3)doText(n);else doEl(n)}}
function revert(){ // re-apply for current language from originals
 const w=document.createTreeWalker(document.body,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);let n;
 while((n=w.nextNode())){if(n.nodeType===3){if(TO.has(n)){const o=TO.get(n),t=tr(o);LAST.set(n,t);if(n.data!==t)n.data=t}}
  else{const o=AO.get(n);if(o)for(const a in o){const t=tr(o[a].o);o[a].t=t;n.setAttribute(a,t)}}}}
const mo=new MutationObserver(ms=>{for(const m of ms){if(m.type==='characterData')doText(m.target);else if(m.type==='attributes'){const o=AO.get(m.target);const v=m.target.getAttribute(m.attributeName);if(!(o&&o[m.attributeName]&&o[m.attributeName].t===v))doEl(m.target)}else m.addedNodes.forEach(walk)}});
function apply(){const h=document.documentElement;h.lang=BCP[cur];h.dir=cur==='ar'?'rtl':'ltr';
 document.body.dataset.lang=cur;document.body.style.fontFamily=(cur==='zh'?'system-ui,"Noto Sans SC","PingFang SC","Microsoft YaHei","Noto Sans CJK SC","Droid Sans Fallback",sans-serif':cur==='ja'?'system-ui,"Noto Sans JP","Hiragino Sans","Yu Gothic","Noto Sans CJK JP","Droid Sans Fallback",sans-serif':cur==='ko'?'system-ui,"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic","Noto Sans CJK KR","Droid Sans Fallback",sans-serif':'');
 revert();window.dispatchEvent(new Event('kk-lang'))}
function set(l){if(!CODES.includes(l))return;cur=l;chosen=true;try{localStorage.setItem(LS,l)}catch(e){}apply()}
['alert','confirm','prompt'].forEach(k=>{const o=window[k];window[k]=function(m,...r){return o.call(window,typeof m==='string'?tr(m):m,...r)}});
const t0=document.title;
window.kuT={LANGS,cur:()=>cur,set,tr,detect,chosen:()=>chosen,
 add(o){for(const l in o){if(!D[l])continue;for(const k in o[l])if(D[l][k]==null)D[l][k]=o[l][k];delete rx[l]}revert()},
 orig(el){let s='';const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode()))s+=TO.has(n)?TO.get(n):n.data;return s}};
function start(){document.documentElement.dir=cur==='ar'?'rtl':'ltr';mo.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATT});walk(document.body);apply();try{document.title=tr(t0)}catch(e){}}
if(document.body)start();else addEventListener('DOMContentLoaded',start);
})();
;(function(){var s=document.createElement("script");s.src="models-data/md-wx.js";document.body.appendChild(s)})();
