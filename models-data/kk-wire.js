/* kk-wire: زرار ظاهر لكل حاجة كانت مبنية في الكود وملهاش مدخل في الواجهة.
   كل سطر هنا بيضيف عنصر في قايمة الشل (window.rsShell.MODES) أو بيدّي kkAct دالة صغيرة،
   وكل عنصر في الآخر بيضغط زرار موجود بالفعل في التطبيق. مفيش أداة اتكتبت من جديد ومفيش
   بانل اتغيّر شكله: الشل بيلقط البانل أول ما يبان ويحوّله كارت زي باقي الأدوات. */
(function(){
 if(window.__kkWire)return; window.__kkWire=1;

 var S=function(d){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>'};

 /* أيقونات الخانات: md-shell بيرسم أيقونة من اسم العنصر، والأسماء اللي هنا مش في قايمته
   فبتطلع مربع رمادي. الخريطة دي بتحط الأيقونة الصح بعد كل رسم للشبكة. */
 var GI={
  'الإضافات':      S('<path d="M12 3.6 13.9 8.6l5.4.4-4.1 3.5 1.3 5.2L12 14.8l-4.5 2.9 1.3-5.2L4.7 9l5.4-.4z"/>'),
  'سينما':         S('<rect x="3.2" y="6" width="17.6" height="12" rx="3"/><path d="M3.2 10h17.6M8 6v4M16 6v4"/>'),
  'مؤثرات':        S('<path d="M12 3.5v4M12 16.5v4M3.5 12h4M16.5 12h4M6 6l2.8 2.8M15.2 15.2 18 18M18 6l-2.8 2.8M8.8 15.2 6 18"/>'),
  'طقس':           S('<path d="M7 15.5a3.5 3.5 0 0 1 .4-7 5 5 0 0 1 9.5 1.2A3 3 0 0 1 17 15.5z"/><path d="M8.5 18.5v1.5M12 18.5v2M15.5 18.5v1.5"/>'),
  'نص/لوجو':       S('<path d="M4 6.5h16"/><path d="M9.5 6.5v12M6.5 18.5h6"/>'),
  'المعدّلات':      S('<path d="M12 3.2 19.5 7v9L12 20.8 4.5 16V7z"/><path d="M12 12 4.5 7.6M12 12l7.5-4.4M12 12v8.8"/><path d="M8 5.1v9M16 5.1v9"/>'),
  'إضاءة الرندر':   S('<circle cx="12" cy="12" r="3.6"/><path d="M12 3.2v2.4M12 18.4v2.4M3.2 12h2.4M18.4 12h2.4M5.8 5.8l1.7 1.7M16.5 16.5l1.7 1.7M18.2 5.8l-1.7 1.7M7.5 16.5l-1.7 1.7"/>'),
  'كاميرا تتبع':    S('<rect x="3.2" y="7" width="12" height="10" rx="3"/><path d="M15.2 11l5-3v8l-5-3"/><circle cx="9" cy="12" r="2.2"/>'),
  'حركة الكاميرا':  S('<rect x="3.2" y="7" width="12" height="10" rx="3"/><path d="M15.2 11l5-3v8l-5-3"/><path d="M7 15c1.6-2.4 3.4-2.4 5 0"/>'),
  'تعديل الشخصية':  S('<circle cx="12" cy="8" r="3.2"/><path d="M5.5 20c.6-3.8 3.2-6 6.5-6s5.9 2.2 6.5 6"/><path d="M18.6 4.6 20.4 6.4 17.6 9.2l-2.4.6.6-2.4z"/>')
 };
 var giObs=null;
 function paintIcons(){
  try{
   var g=document.getElementById('rs-grid');if(!g)return;
   [].forEach.call(g.querySelectorAll('button'),function(b){
    var sp=b.querySelector('span');if(!sp)return;
    var l=(sp.textContent||'').trim();if(!GI[l])return;
    var cur=b.firstElementChild;
    if(cur&&cur.tagName==='svg'&&cur.dataset.kw)return;
    b.innerHTML=GI[l].replace('<svg ','<svg data-kw="1" ')+'<span>'+l+'</span>';
   });
  }catch(e){}
 }
 function watchIcons(){
  if(giObs)return;
  var g=document.getElementById('rs-grid');if(!g)return;
  giObs=new MutationObserver(function(){paintIcons()});
  giObs.observe(g,{childList:true});
  paintIcons();
 }

 function mode(k){var M=window.rsShell&&window.rsShell.MODES;if(!M)return null;return M.find(function(m){return m.k===k})||null}
 function tool(mk,tk){var m=mode(mk);if(!m)return null;return (m.tools||[]).find(function(t){return t.k===tk})||null}
 function addItem(mk,tk,label,target,at){
  var t=tool(mk,tk);if(!t||!t.items)return false;
  if(t.items.some(function(x){return x[1]===target}))return false;
  if(typeof at==='number')t.items.splice(at,0,[label,target]);
  else t.items.push([label,target]);
  return true;
 }

 /* ---- 1) بانل الشخصيات (#cp): باروكات، هدوم، مفاصل، مسح الوش، الأنيميشن، باب العربية ---- */
 /* الزرار اللي بيفتحه (#bchar) موجود في #top المخفي من زمان، فالبانل كله كان مقفول. */
 /* مكانه تاني عنصر: الشريط بيبان منه أربع-خمس عناصر بس على 360، وأخره كان هيخلي الزرار محتاج سحب */
 addItem('create','char','تعديل الشخصية','#bchar',1);

 /* ---- 2) الإضافات (#addp): مفتاح واحد بيفتح سينما/مؤثرات/طقس/نص/تتبع ---- */
 addItem('create','add','الإضافات','#addopen');
 /* وكل واحدة كمان جنب اللي من نوعها، عشان تبقى في مكانها الطبيعي مش مدفونة في قايمة تانية */
 addItem('look','light','طقس','#wxopen');
 addItem('look','mat','نص/لوجو','#decopen');
 addItem('anim','motion','مؤثرات','#hitopen');
 addItem('anim','cam','سينما','#cinopen');
 addItem('anim','cam','كاميرا تتبع','#folopen');
 addItem('anim','cam','حركة الكاميرا','#cmvopen');

 /* ---- 3) لوحة المعدّلات (#modp): مكدس موديفايرز زي بليندر ---- */
 addItem('model','mdl','المعدّلات','#modopen');

 /* ---- 4) إضاءة الرندر / HDRI (rr-panel): البانل موجود ومفيش أي زرار بينادي عليه.
    البانل بيظهر في وضع «رندر» بس (md-render يشترط viewApi.get()==='render')، فالزرار بيحوّل
    الرؤية لرندر الأول ويقول للمستخدم إنه عمل كده، بدل ما يدوس ومفيش حاجة تبان. ---- */
 try{(window.kkAct=window.kkAct||{})['#rrpanel']=function(){
  if(!window.rrApi)return false;
  var r=false;try{r=window.viewApi&&viewApi.get()==='render'}catch(e){}
  if(r){try{window.rrApi.open()}catch(e){}return true}
  try{if(window.viewApi)viewApi.set('render')}catch(e){}
  try{window.rsShell&&window.rsShell.toast&&window.rsShell.toast('الرؤية بقت «رندر» — إضاءة الرندر بتظهر فيه بس')}catch(e){}
  setTimeout(function(){try{window.rrApi.open(true)}catch(e){}},80);
  return true;
 }}catch(e){}
 addItem('look','qual','إضاءة الرندر','#rrpanel');

 /* ---- 5) الأوتلاينر القديم (#olp): نسخة قديمة من الطبقات، بتتشال مش بتتوصل ---- */
 function dropOld(){
  ['olp','olopen','olfromly','clkill'].forEach(function(id){
   var e=document.getElementById(id);if(e&&e.parentNode)e.parentNode.removeChild(e);
  });
 }
 /* md-outl بيبني اللوحة بتاعته بعد الشل (مش مع الباندل)، فالمراقب ده بيشيلها أول ما تظهر */
 function watchOld(){
  var gone=['olp','olopen','olfromly','clkill'];
  var mo=new MutationObserver(function(ms){
   ms.forEach(function(m){[].forEach.call(m.addedNodes||[],function(n){
    if(n.nodeType===1&&gone.indexOf(n.id)>=0&&n.parentNode)n.parentNode.removeChild(n);
   })});
  });
  mo.observe(document.body,{childList:true});
  setTimeout(dropOld,600);setTimeout(dropOld,2000);
 }

 /* الشل رسم الشبكة قبل ما الملف ده يشتغل، فبعد الإضافة بنعيد رسم الوضع الحالي */
 function repaint(){
  try{
   var key='create';
   try{key=(JSON.parse(localStorage.getItem('rs_modes')||'{}').m)||'create'}catch(e){}
   var m=mode(key)||(window.rsShell.MODES[0]);
   if(window.rsShell&&window.rsShell.setMode)window.rsShell.setMode(m,false);
  }catch(e){}
 }

 function boot(){
  if(!window.rsShell||!window.rsShell.MODES)return false;
  dropOld();watchOld();
  repaint();
  watchIcons();
  setTimeout(paintIcons,300);
  setTimeout(paintIcons,1500);
  return true;
 }
 if(!boot()){
  var n=0,iv=setInterval(function(){
   n++;if(boot()||n>40)clearInterval(iv);
  },150);
 }
})();
