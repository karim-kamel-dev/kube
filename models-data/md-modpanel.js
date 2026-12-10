// ===== لوحة المعدّلات: تربط محرك الموديفايرز (md-mods) بواجهة التطبيق =====
// محرك md-mods كان محمّل ومحدش بيستخدمه. اللوحة دي هي الواجهة بتاعته: لكل مجسم قائمة معدّلات
// بالترتيب اللي بتتطبق بيه، وكل واحد بإعداداته. الترتيب مهم: مرايا قبل مصفوفة غير مصفوفة قبل مرايا.
//
// التسميات: المعدّلات اللي المحرك بيعرفها فعلًا بس (mirror, array, bevel, subd, solid) - مفيش حاجة
// مخترعة. subd بيمشي على md-ccsurf.js (Catmull-Clark) وبيحترم الـcreases اللي على الجسم.
(function(){
"use strict";
if(window.__kkModPanel)return;window.__kkModPanel=1;
const M=()=>window.Mods;
// الجرد اللي اللوحة بتعرضه: النوع، الاسم بالعربي، وإعداداته
const TYPES=[
 {t:'mirror',name:'مرايا',params:[{k:'axis',lab:'المحور',kind:'pick',opts:['X','Y','Z'],def:'X'},{k:'clip',lab:'قص',kind:'bool',def:true},{k:'merge',lab:'دمج',kind:'num',min:0,max:.05,step:.001,def:.001}]},
 {t:'array',name:'مصفوفة',params:[{k:'count',lab:'العدد',kind:'num',min:1,max:20,step:1,def:3},{k:'dx',lab:'أفقي',kind:'num',min:-3,max:3,step:.05,def:.5},{k:'dy',lab:'رأسي',kind:'num',min:-3,max:3,step:.05,def:0},{k:'dz',lab:'عمقي',kind:'num',min:-3,max:3,step:.05,def:0}]},
 {t:'bevel',name:'شطف',params:[{k:'w',lab:'العرض',kind:'num',min:.005,max:.4,step:.005,def:.05},{k:'seg',lab:'القطع',kind:'num',min:1,max:8,step:1,def:2},{k:'limit',lab:'الزاوية',kind:'num',min:0,max:180,step:5,def:30}]},
 {t:'subd',name:'تنعيم',params:[{k:'level',lab:'المستوى',kind:'num',min:1,max:3,step:1,def:2}]},
 {t:'solid',name:'تسميك',params:[{k:'thick',lab:'السماكة',kind:'num',min:.01,max:.5,step:.01,def:.08},{k:'offset',lab:'الإزاحة',kind:'num',min:-1,max:1,step:.05,def:0}]},
];
const byType=t=>TYPES.find(x=>x.t===t);
// المجسم اللي المعدّل بيتطبق عليه: أول mesh حقيقي في الجسم (نفس اللي ms() في المحرك بيشتغل عليه)
function target(o){
 if(!o)return null;
 if(o.isMesh&&o.geometry)return o;
 let m=null;
 try{o.traverse(x=>{if(!m&&x.isMesh&&!x.userData.shadow&&x.geometry)m=x})}catch(e){}
 return m;
}
// الاختيار في الصفحة متعرّف بـ let في سكربت الصفحة، فبيتشاف بالاسم مش على window
function curSel(){try{return (typeof sel!=='undefined')?sel:null}catch(e){return null}}

const pd=document.createElement('div');
pd.id='modp';
pd.style.cssText='display:none;position:fixed;bottom:190px;right:8px;z-index:6;background:#161b24ee;border:1px solid #2a3550;border-radius:10px;padding:8px;flex-direction:column;gap:5px;color:#dde;font-size:13px;width:212px;max-height:calc(100vh - 200px);overflow-y:auto;touch-action:pan-y';
pd.innerHTML='<div style="display:flex;align-items:center;justify-content:space-between;gap:6px">'
  +'<b>المعدّلات</b><button id="modx" class="px">×</button></div>'
  +'<div id="modadd" style="display:flex;flex-wrap:wrap;gap:3px"></div>'
  +'<div id="modlist" style="display:flex;flex-direction:column;gap:4px"></div>'
  +'<div id="modempty" style="font-size:11px;color:#9ab">اختار مجسم الأول</div>';
document.body.appendChild(pd);

function row(html){const d=document.createElement('div');d.style.cssText='display:flex;gap:3px;align-items:center;flex-wrap:wrap';d.innerHTML=html;return d}
function btn(label,on,title){
 const b=document.createElement('button');b.textContent=label;if(title)b.title=title;
 b.style.cssText='padding:3px 6px;border-radius:6px;border:1px solid #2a3550;background:#1d2534;color:#dde;font-size:12px';
 b.onclick=on;return b;
}
function apply(){
 const o=target(curSel());if(!o||!M())return;
 try{M().evaluate(o)}catch(e){try{console.warn('[kube] معدّل فشل:',e&&e.message)}catch(_){}}
 try{if(window.paint)window.paint()}catch(e){}
}
function paint(){
 const o=target(curSel());
 pd.style.display=(o&&M())?'flex':'none';
 if(!o||!M())return;
 const mods=(()=>{try{return M().list(o)||[]}catch(e){return[]}})();
 const list=document.getElementById('modlist');list.innerHTML='';
 document.getElementById('modempty').style.display=mods.length?'none':'';
 mods.forEach((m,i)=>{
  const def=byType(m.type||m.t)||{name:(m.type||m.t),params:[]};
  const p=m.p||m;
  const box=document.createElement('div');
  box.style.cssText='border:1px solid #2a3550;border-radius:8px;padding:5px;display:flex;flex-direction:column;gap:3px;background:#131924';
  const head=row('');
  head.appendChild(btn(String(i+1)+'. '+def.name,()=>{}));
  head.appendChild(btn('▲',()=>{try{if(M().move(o,i,i-1))paint()}catch(e){}},'طلع'));
  head.appendChild(btn('▼',()=>{try{if(M().move(o,i,i+1))paint()}catch(e){}},'نزّل'));
  head.appendChild(btn('×',()=>{try{M().removeAt(o,i);apply();paint()}catch(e){}},'امسح'));
  box.appendChild(head);
  def.params.forEach(pr=>{
   const r=row('');
   const lab=document.createElement('span');lab.textContent=pr.lab||pr.k;lab.style.cssText='font-size:11px;color:#9ab;min-width:34px';r.appendChild(lab);
   if(pr.kind==='bool'){
    const b=btn(p[pr.k]?'شغال':'مقفول',()=>{p[pr.k]=!p[pr.k];apply();paint()});r.appendChild(b);
   }else if(pr.kind==='pick'){
    pr.opts.forEach(op=>{const b=btn(op,()=>{p[pr.k]=op;apply();paint()});if(p[pr.k]===op)b.style.outline='2px solid #3d7bff';r.appendChild(b)});
   }else{
    const inp=document.createElement('input');inp.type='range';inp.min=pr.min;inp.max=pr.max;inp.step=pr.step;
    inp.value=(p[pr.k]!==undefined?p[pr.k]:pr.def);inp.style.cssText='width:96px';
    const val=document.createElement('span');val.textContent=String(inp.value);val.style.cssText='font-size:11px;color:#dde;min-width:30px;text-align:center';
    inp.oninput=()=>{p[pr.k]=+inp.value;val.textContent=String(inp.value);apply()};
    r.appendChild(inp);r.appendChild(val);
   }
   box.appendChild(r);
  });
  list.appendChild(box);
 });
}
// أزرار الإضافة: المعدّلات اللي المحرك بيعرفها
const addBox=document.getElementById('modadd');
TYPES.forEach(def=>{
 addBox.appendChild(btn('+ '+def.name,()=>{
  const o=target(curSel());if(!o||!M())return;
  try{const p={};def.params.forEach(pr=>{if(pr.def!==undefined)p[pr.k]=pr.def});M().add(o,def.t,p);apply();paint()}catch(e){try{console.warn('[kube] إضافة معدّل فشلت:',e&&e.message)}catch(_){}}
 }));
});
document.getElementById('modx').onclick=()=>{pd.style.display='none'};
// زرار الفتح جانب بقية بانلات المجسم
const ob=document.createElement('button');ob.id='modopen';ob.textContent='المعدّلات';ob.style.display='none';
const dl=document.getElementById('del');
if(dl&&dl.parentNode)dl.parentNode.insertBefore(ob,dl);else document.body.appendChild(ob);
const act=()=>{paint();if(pd.style.display==='none'){pd.style.display='flex';paint()}};
ob.onclick=act;
if(window.kkAct)window.kkAct['#modopen']=act;
// اللوحة بتظهر مع اختيار جسم، وبتتحدث مع تغيير الاختيار
const _sel=window.select;
window.select=function(o){const r=_sel?_sel.apply(this,arguments):null;
 try{ob.style.display=target(o)?'':'none';if(pd.style.display!=='none')paint()}catch(e){}
 return r};
setTimeout(()=>{try{ob.style.display=target(curSel())?'':'none'}catch(e){}},1500);
window.modApi={open:act,paint,types:()=>TYPES.map(t=>t.t),cur:()=>{const o=target(curSel());return o?{name:(curSel()&&curSel().userData&&curSel().userData.name)||'',verts:o.geometry.attributes.position.count}:null}};
})();
