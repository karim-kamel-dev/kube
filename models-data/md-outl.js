// قايمة كل المكونات (outliner): اختيار / اخفاء / مسح لكل عنصر + القماش
(function(){"use strict";
const $=id=>document.getElementById(id);
const pd=document.createElement('div');pd.id='olp';
pd.style.cssText='display:none;position:fixed;top:120px;right:10px;z-index:8;background:#161b24f2;border:1px solid #2a3550;border-radius:10px;padding:8px;flex-direction:column;gap:4px;color:#dde;font-size:13px;width:240px;max-height:65vh;overflow-y:auto';
document.body.appendChild(pd);let dr=null,sig='';
const FXs=()=>window.fxCloth_?window.fxCloth_():null;
function rows(){return items.map((o,i)=>({o,i}))}
function render(){pd.innerHTML='';
 const h=document.createElement('div');h.textContent='⠿ اسحب من هنا';h.style.cssText='background:#2a3550;border-radius:6px;text-align:center;padding:6px;font-size:11px;color:#9ab;touch-action:none;cursor:grab';
 h.onpointerdown=e=>{const r=pd.getBoundingClientRect();dr={dx:e.clientX-r.left,dy:e.clientY-r.top};h.setPointerCapture&&h.setPointerCapture(e.pointerId)};
 h.onpointermove=e=>{if(!dr)return;pd.style.left=Math.max(0,e.clientX-dr.dx)+'px';pd.style.top=Math.max(0,e.clientY-dr.dy)+'px';pd.style.right='auto'};
 h.onpointerup=()=>{dr=null};pd.appendChild(h);
 const t=document.createElement('div');t.style.cssText='display:flex;justify-content:space-between;align-items:center';t.innerHTML='<b>📋 المكونات</b>';
// لمبة: نخفي المجسم بس والضوء يفضل شغال
if(!window.kuLampVis)window.kuLampVis=function(o,shown){
  if(!o)return false;
  const u=o.userData||{},isL=!!(u.pl||u.light);
  if(!isL){o.visible=shown;return false}
  u.hideMesh=!shown;o.visible=true;
  o.traverse(c=>{if(c!==o&&(c.isMesh||c.isPoints||c.isLine))c.visible=shown});
  o.traverse(c=>{if(c.isLight)c.visible=true});
  return true;
};
 const x=document.createElement('button');x.textContent='×';x.className='px';x.onclick=()=>{pd.style.display='none'};t.appendChild(x);pd.appendChild(t);
 const F=FXs();
 if(F&&F.cloth){const r=document.createElement('div');r.style.cssText='display:flex;gap:3px;align-items:center;background:#2b4a6a;border-radius:6px;padding:3px';
  const n=document.createElement('span');n.textContent='🧣 القماش';n.style.flex='1';
  const k=document.createElement('button');k.textContent='❌ شيل القماش';k.onclick=()=>{window.fxKill&&window.fxKill();render()};r.append(n,k);pd.appendChild(r)}
 const sec=(t)=>{const d=document.createElement('div');d.textContent=t;d.style.cssText='font-size:12px;color:#9cf;margin-top:4px;border-bottom:1px solid #2a3550';pd.appendChild(d)};
 try{if(typeof faceMesh!=='undefined'&&faceMesh.length){sec('🏠 الغرفة (حيطان وأرضية)');const r=document.createElement('div');r.style.cssText='display:flex;gap:3px;align-items:center;padding:2px';const n=document.createElement('span');n.textContent='حيطان، أرضية، سقف';n.style.cssText='flex:1;font-size:11px;color:#bcd';const ob=document.createElement('button');ob.textContent='🏠 افتح الغرفة';ob.onclick=()=>{pd.style.display='none';const g=window.kuApi&&kuApi.G&&kuApi.G.find(x=>x[0]==='room');const bt=[...document.querySelectorAll('#ku button, body button')].find(b=>/^الغرفة$|^Room$/.test((b.textContent||'').replace(/[^\p{L}]/gu,'')));if(g&&kuApi.showGrid)kuApi.showGrid(g,null)};r.append(n,ob);pd.appendChild(r)}}catch(e){}
 try{const DS=window.decApi&&decApi.DS;if(DS&&DS.list.some(d=>d.placed)){sec('🪧 نصوص ولوجوهات');DS.list.forEach((d,i)=>{if(!d.placed)return;const r=document.createElement('div');r.style.cssText='display:flex;gap:3px;align-items:center;padding:2px';const n=document.createElement('span');n.textContent=d.kind==='text'?('🪧 '+String(d.text||'').slice(0,14)):'🖼 لوجو';n.style.cssText='flex:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis';n.dataset.noTr='1';const ey=document.createElement('button');ey.textContent=d.mesh&&d.mesh.visible?'👁':'🚫';ey.onclick=()=>{if(d.mesh)d.mesh.visible=!d.mesh.visible;render()};const dl=document.createElement('button');dl.textContent='🗑';dl.onclick=()=>{decApi.del(i);render()};r.append(n,ey,dl);pd.appendChild(r)})}}catch(e){}
 if(!items.length){const e=document.createElement('div');e.textContent='مفيش مكونات';e.style.color='#9ab';pd.appendChild(e)}
 const cat=o=>o.userData.light?'💡 لمبات':(o.userData.car?'🚗 عربيات':(o.userData.ch||o.userData.pid!==undefined?'🧍 شخصيات':'📦 حاجات تانية'));
 let lastC='';[...rows()].sort((p,q)=>{const a=cat(p.o),b=cat(q.o);return a<b?-1:a>b?1:p.i-q.i}).forEach(({o,i})=>{const c=cat(o);if(c!==lastC){lastC=c;sec(c)}const r=document.createElement('div');r.style.cssText='display:flex;gap:3px;align-items:center;padding:2px;border-radius:6px;'+(o===sel?'background:#2b4a8a':'');
  const nm=document.createElement('button');nm.textContent=(o.userData.name||('عنصر '+(i+1)));nm.style.cssText='flex:1;text-align:right;overflow:hidden;white-space:nowrap;text-overflow:ellipsis';
  nm.onclick=()=>{select(o);if(sel!==o&&o.userData.ly!==undefined)nm.title='الطبقة مقفولة';render()};
  const isLamp=!!(o.userData&&(o.userData.pl||o.userData.light));
  const hid=isLamp?!!o.userData.hideMesh:!o.visible;
  const ey=document.createElement('button');ey.textContent=hid?'🚫':'👁';
  if(isLamp)ey.title='يخفي اللمبة من المشهد والنور يفضل شغال';
  ey.onclick=()=>{const show=hid;const handled=window.kuLampVis&&window.kuLampVis(o,show);if(!handled)o.visible=show;if(!show&&sel===o)select(null);render()};
  const dl=document.createElement('button');dl.textContent='🗑';dl.onclick=()=>{select(o);if(sel===o){$('del').click()}render()};
  if(isLamp){const lb=document.createElement('button');lb.textContent=o.userData.loff?'🌚':'💡';lb.title='نور اللمبة: اقفله ومع الإخفاء يبقى إخفاء كلي';
   lb.onclick=()=>{o.userData.loff=o.userData.loff?0:1;window.kuLampVis&&window.kuLampVis(o,!o.userData.hideMesh);render()};r.append(nm,ey,lb,dl)}else r.append(nm,ey,dl);pd.appendChild(r)});
 const hint=document.createElement('div');hint.style.cssText='font-size:11px;color:#9ab';hint.textContent='كل حاجة في المشهد هنا، حتى المخفي. 🚫 يعني مخفي (دوس 👁 يرجّعه).';pd.appendChild(hint)}
setInterval(()=>{if(pd.style.display!=='flex')return;const F=FXs();const s=(window.decApi?decApi.DS.list.map(d=>d.id+(d.placed?1:0)+(d.mesh&&d.mesh.visible?1:0)).join(','):'')+items.map(o=>o.uuid+(o.visible?1:0)+(o.userData.hideMesh?1:0)+(o.userData.loff?1:0)+(o===sel?'s':'')+(o.userData.name||'')).join('|')+(F&&F.cloth?'c':'');if(s!==sig){sig=s;render()}},400);
const b=document.createElement('button');b.id='olopen';b.textContent='📋 المكونات';b.style.display='none';const dl=$('del');dl.parentNode.insertBefore(b,dl);
b.onclick=()=>{if(pd.style.display==='flex')pd.style.display='none';else{sig='';render();pd.style.display='flex'}};
// زرار شيل القماش ظاهر جنب زرار القماش لما يكون فيه قماش
const kb=document.createElement('button');kb.id='clkill';kb.textContent='❌ شيل القماش';kb.style.display='none';kb.style.background='#7a3b2b';b.parentNode.insertBefore(kb,b);
kb.onclick=()=>{window.fxKill&&window.fxKill()};
setInterval(()=>{const F=FXs();kb.style.display=F&&F.cloth?'':'none'},300);
window.olRender=render;
setInterval(()=>{const L=$('lyp');if(!L||L.style.display==='none'||L.querySelector('#olfromly'))return;const b=document.createElement('button');b.id='olfromly';b.textContent='📋 شوف كل المكونات';b.onclick=()=>{sig='';render();pd.style.display='flex'};const h=[...L.children].pop();L.insertBefore(b,h)},400);
const D={en:{'📋 المكونات':'📋 Components','⠿ اسحب من هنا':'⠿ drag here','🧣 القماش':'🧣 Cloth','❌ شيل القماش':'❌ Remove cloth','مفيش مكونات':'No components','كل حاجة في المشهد هنا، حتى المخفي. 🚫 يعني مخفي (دوس 👁 يرجّعه).':'Everything in the scene is here, even hidden items. 🚫 = hidden (tap 👁 to show).'},
es:{'📋 المكونات':'📋 Componentes','🧣 القماش':'🧣 Tela','❌ شيل القماش':'❌ Quitar tela','مفيش مكونات':'Sin componentes','كل حاجة في المشهد هنا، حتى المخفي. 🚫 يعني مخفي (دوس 👁 يرجّعه).':'Todo lo de la escena está aquí, incluso lo oculto. 🚫 = oculto (toca 👁 para mostrar).'},
de:{'📋 المكونات':'📋 Komponenten','🧣 القماش':'🧣 Stoff','❌ شيل القماش':'❌ Stoff entfernen','مفيش مكونات':'Keine Komponenten','كل حاجة في المشهد هنا، حتى المخفي. 🚫 يعني مخفي (دوس 👁 يرجّعه).':'Alles in der Szene ist hier, auch Verstecktes. 🚫 = versteckt (👁 zum Anzeigen).'},
fr:{'📋 المكونات':'📋 Composants','🧣 القماش':'🧣 Tissu','❌ شيل القماش':'❌ Retirer le tissu','مفيش مكونات':'Aucun composant','كل حاجة في المشهد هنا، حتى المخفي. 🚫 يعني مخفي (دوس 👁 يرجّعه).':'Tout de la scène est ici, même caché. 🚫 = caché (touchez 👁 pour afficher).'},
it:{'📋 المكونات':'📋 Componenti','🧣 القماش':'🧣 Tessuto','❌ شيل القماش':'❌ Rimuovi tessuto','مفيش مكونات':'Nessun componente','كل حاجة في المشهد هنا، حتى المخفي. 🚫 يعني مخفي (دوس 👁 يرجّعه).':'Tutto della scena è qui, anche i nascosti. 🚫 = nascosto (tocca 👁 per mostrare).'},
zh:{'📋 المكونات':'📋 组件','🧣 القماش':'🧣 布','❌ شيل القماش':'❌ 移除布','مفيش مكونات':'没有组件','كل حاجة في المشهد هنا، حتى المخفي. 🚫 يعني مخفي (دوس 👁 يرجّعه).':'场景中的所有物体都在这里,包括隐藏的。🚫=隐藏(点👁显示)。'},
ja:{'📋 المكونات':'📋 コンポーネント','🧣 القماش':'🧣 布','❌ شيل القماش':'❌ 布を外す','مفيش مكونات':'コンポーネントなし','كل حاجة في المشهد هنا، حتى المخفي. 🚫 يعني مخفي (دوس 👁 يرجّعه).':'シーンの全てがここにあります(非表示も)。🚫=非表示(👁で表示)。'},
ko:{'📋 المكونات':'📋 구성요소','🧣 القماش':'🧣 천','❌ شيل القماش':'❌ 천 제거','مفيش مكونات':'구성요소 없음','كل حاجة في المشهد هنا، حتى المخفي. 🚫 يعني مخفي (دوس 👁 يرجّعه).':'장면의 모든 것이 여기 있습니다(숨김 포함). 🚫=숨김(👁로 표시).'}};
function go(){if(window.kuT&&kuT.add)kuT.add(D);else setTimeout(go,300)}go();

const D2={"en": {"🪧 نصوص ولوجوهات": "🪧 Texts and logos", "🖼 لوجو": "🖼 Logo", "🏠 افتح الغرفة": "🏠 Open Room", "🏠 الغرفة (حيطان وأرضية)": "🏠 Room (walls and floor)", "💡 لمبات": "💡 Lights", "🚗 عربيات": "🚗 Cars", "🧍 شخصيات": "🧍 Characters", "📦 حاجات تانية": "📦 Other things", "📋 شوف كل المكونات": "📋 See all components"}, "es": {"🪧 نصوص ولوجوهات": "🪧 Textos y logos", "🖼 لوجو": "🖼 Logo", "🏠 افتح الغرفة": "🏠 Abrir habitación", "🏠 الغرفة (حيطان وأرضية)": "🏠 Habitación (paredes y suelo)", "💡 لمبات": "💡 Luces", "🚗 عربيات": "🚗 Coches", "🧍 شخصيات": "🧍 Personajes", "📦 حاجات تانية": "📦 Otras cosas", "📋 شوف كل المكونات": "📋 Ver todos los componentes"}, "de": {"🪧 نصوص ولوجوهات": "🪧 Texte und Logos", "🖼 لوجو": "🖼 Logo", "🏠 افتح الغرفة": "🏠 Raum öffnen", "🏠 الغرفة (حيطان وأرضية)": "🏠 Raum (Wände und Boden)", "💡 لمبات": "💡 Lichter", "🚗 عربيات": "🚗 Autos", "🧍 شخصيات": "🧍 Figuren", "📦 حاجات تانية": "📦 Sonstiges", "📋 شوف كل المكونات": "📋 Alle Komponenten ansehen"}, "fr": {"🪧 نصوص ولوجوهات": "🪧 Textes et logos", "🖼 لوجو": "🖼 Logo", "🏠 افتح الغرفة": "🏠 Ouvrir la pièce", "🏠 الغرفة (حيطان وأرضية)": "🏠 Pièce (murs et sol)", "💡 لمبات": "💡 Lumières", "🚗 عربيات": "🚗 Voitures", "🧍 شخصيات": "🧍 Personnages", "📦 حاجات تانية": "📦 Autres objets", "📋 شوف كل المكونات": "📋 Voir tous les composants"}, "it": {"🪧 نصوص ولوجوهات": "🪧 Testi e loghi", "🖼 لوجو": "🖼 Logo", "🏠 افتح الغرفة": "🏠 Apri stanza", "🏠 الغرفة (حيطان وأرضية)": "🏠 Stanza (pareti e pavimento)", "💡 لمبات": "💡 Luci", "🚗 عربيات": "🚗 Auto", "🧍 شخصيات": "🧍 Personaggi", "📦 حاجات تانية": "📦 Altre cose", "📋 شوف كل المكونات": "📋 Vedi tutti i componenti"}, "zh": {"🪧 نصوص ولوجوهات": "🪧 文字和标志", "🖼 لوجو": "🖼 标志", "🏠 افتح الغرفة": "🏠 打开房间", "🏠 الغرفة (حيطان وأرضية)": "🏠 房间(墙和地板)", "💡 لمبات": "💡 灯", "🚗 عربيات": "🚗 汽车", "🧍 شخصيات": "🧍 角色", "📦 حاجات تانية": "📦 其他物品", "📋 شوف كل المكونات": "📋 查看所有组件"}, "ja": {"🪧 نصوص ولوجوهات": "🪧 テキストとロゴ", "🖼 لوجو": "🖼 ロゴ", "🏠 افتح الغرفة": "🏠 部屋を開く", "🏠 الغرفة (حيطان وأرضية)": "🏠 部屋(壁と床)", "💡 لمبات": "💡 ライト", "🚗 عربيات": "🚗 車", "🧍 شخصيات": "🧍 キャラクター", "📦 حاجات تانية": "📦 その他", "📋 شوف كل المكونات": "📋 全コンポーネントを見る"}, "ko": {"🪧 نصوص ولوجوهات": "🪧 텍스트와 로고", "🖼 لوجو": "🖼 로고", "🏠 افتح الغرفة": "🏠 방 열기", "🏠 الغرفة (حيطان وأرضية)": "🏠 방(벽과 바닥)", "💡 لمبات": "💡 조명", "🚗 عربيات": "🚗 자동차", "🧍 شخصيات": "🧍 캐릭터", "📦 حاجات تانية": "📦 기타", "📋 شوف كل المكونات": "📋 모든 구성요소 보기"}};function go2(){if(window.kuT&&kuT.add)kuT.add(D2);else setTimeout(go2,300)}go2();
})();
;(function(){const s=document.createElement("script");s.src="models-data/md-rig.js";document.body.appendChild(s)})();
