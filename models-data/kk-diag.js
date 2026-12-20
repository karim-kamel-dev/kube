/* kk-diag: one small button in the corner, and a report he can paste into WhatsApp.

   Why it exists: most of what goes wrong for him is not a crash. A face that stays put, a
   material that does not change, a tool that does nothing - the app throws nothing, so a
   plain window.onerror collector would stay empty. So there are two inputs:
     1. errors that throw by themselves: window 'error' (script errors and failed resources),
        'unhandledrejection', and anything the app logs through console.error before swallowing it;
     2. the button: he taps it when something looks wrong, and the report carries the last
        taps he made, the environment, the tool, the selection and the numbers at that moment.
        A tap on a control that is supposed to change the scene, after which the scene, the
        selection and the material are all identical, is logged as «مفيش تغيير» - that is the bug
        class he actually hits, and the one a crash-only reporter never sees. Swallowed throws are
        caught too: the app's tool paths try/catch and hand the error to console.warn, so a warn
        that carries an Error is recorded as «مكتوم».
        What he types is kept: every note he adds stays in a list, one under the other, until he
        clears it - his words, first report: «المفروض يبقى في زرار يحفظ الاخطاء البكتبها عشان يترتبو
        تحت بعض». The list and the errors survive a reload.
   Nothing is uploaded. The text stays on the phone until he pastes it.

   Rules this file keeps:
   - it is not allowed to break the app: every hook is wrapped, nothing throws outward;
   - it adds no panel over the model: one 34 px button, and the report opens as a sheet that
     stops above the tab bar. Four values in one row, the same shape as #kk-box;
   - it stays out of the way of the app's own panels: #kk-box lives at left:8 top:140 and the
     FPS pill at left:62 top:8, so the button sits on the right edge below the tool row. */
(function(){
 if(window.__kkDiag)return; window.__kkDiag=1;

 var ERR_CAP=25;      // errors the report carries
 var TRAIL_CAP=14;    // taps the report carries
 var NOTE_CAP=20;     // notes he wrote, kept one under the other
 var LOG_KEY='kk_diag_log_v1', NOTE_KEY='kk_diag_notes_v1', BUILD_KEY='kk_diag_build_v1';

 /* ---------- the report in English ----------
   The report body goes into a textarea, so the page translator never touches it (it walks text
   nodes, not field values). Every label this file prints therefore goes through T() first:
   an exact table of what this panel says, Arabic kept as the key so the Arabic UI is unchanged.
   Values the user typed or the browser reported are never passed through it. */
 var EN={"ملاحظاتي (": "My notes (", "امسح الملاحظة": "Delete note", "كونسول": "console", "مكتوم": "swallowed", "الحدث: msg=": "Event: msg=", " · سطر=": " · line=", " · عمود=": " · column=", "موجود": "present", "مفيش": "none", "سكربتات من أصل تاني (": "cross-origin scripts (", "(بدون src)": "(no src)", "فريمات (": "frames (", "اتحمّل قبلها بـ4 ث (": "loaded in the 4s before (", "مورد": "resource", "مش وصل: ": "failed: ", "خطأ": "error", "رفض": "rejected", "promise اترفض": "promise rejected", "أداة ": "tool ", "الكانفس": "canvas", "وضع ": "mode ", "تحرير ": "edit ", "مفتوح": "open", "مقفول": "closed", "صندوق ": "box ", "شيت ": "sheet ", "بانل ": "panel ", "مفيش تغيير": "no change", "مفيش تغيير · ": "no change · ", "قبل: ": "before: ", "\\nبعد: ": "\\nafter: ", "مجسمات ": "objects ", "مثلثات ": "triangles ", "مجسم": "object", "تقرير kube": "kube report", "الملفات: ": "Files: ", "الجهاز: ": "Device: ", "الرسم: ": "Renderer: ", "الحالة: ": "State: ", " · أداة ": " · tool ", " · تحديد ": " · selection ", " · تعديل ": " · edit ", "الشبكة: ": "Network: ", "أونلاين": "online", "متصل": "connected", "مفصول": "offline", "— التوبولوجي: رؤوس مش تابعة لوش ": "— topology: points on no face ", " · رؤوس مش على أي ضلع ": " · points on no edge ", " · رؤوس مكررة ": " · duplicate points ", "— ملاحظاتي (": "— my notes (", " + اللي في الخانة": " + what is in the field", ") (لسه مش محفوظة) · ": " (not saved yet) · ", "— تفاصيل مخفية (": "— hidden details (", " من ": " of ", "المتصفح شال ملف وسطر ": "The browser dropped the file and line of ", " خطأ من دول، لأن الخطأ طالع من سكربت من أصل تاني": " of these errors, because the error comes from a cross-origin script", "من غير crossorigin، فالتقرير شايف إن في خطأ ومش شايف هو فين.": "without crossorigin, so the report sees an error but not where it is.", "غالبًا ده سبب واحد مش ": "It is probably one cause, not ", " مشاكل. تحت كل خطأ منهم في سطر بالسكربتات": " problems. Under each of them are the scripts", "اللي الصفحة حمّلتها وملفات اتحمّلت في نفس الثانية - دي اللي بتدل على المصدر.": "the page loaded and the files that loaded in the same second - that points at the source.", "ولو الصفحة دي مش آخر إصدار (شوف سطر الملفات فوق)، افتح اللينك تاني بـ ?x=1": "If this page is not the latest build (see the Files line above), open the link again with ?x=1", "قبل ما تبعت التقرير، عشان جيت هَب بيخلي المتصفح يستعمل نسخة قديمة ١٠ دقايق.": "before sending the report, because GitHub makes the browser keep an old copy for 10 minutes.", "— أخطاء الجلسة (": "— this session errors (", "— من تحميلات قبل كده (": "— from earlier loads (", ") · مش عن النسخة اللي شغالة دلوقتي:": ") · not about the build running now:", "— لمسات مفيش بعدها تغيير (": "— taps with no change after (", "— آخر رسايل الكونسول (": "— last console messages (", "— آخر اللمسات (": "— last taps (", "أخطاء ": "errors ", "لمسات ": "taps ", "اتنسخ ✓": "Copied ✓", "دوس مطوّل على النص واختار نسخ": "Long-press the text and choose Copy", "تقرير عن مشكلة": "Report a problem", "تقرير": "Report", "اقفل": "Close", "اكتب اللي غلط، وبعدين أضف": "Type what's wrong, then add", "أضف": "Add", "امسح الكل": "Remove All", "انسخ التقرير": "Copy report", "شارك": "Share", "مسح": "Clear", "فتح التقرير": "Open report", "اتمسح": "Cleared", "المشاركة مش متاحة": "Sharing is not available", "اكتب حاجة الأول": "Type something first", "اتمسحت الملاحظات": "Notes cleared", "اختبار": "test"};
 function T(s){try{var c=window.kuT&&kuT.cur&&kuT.cur();if(c==='ar')return s;var k=EN[String(s)];return k==null?s:k}catch(e){return s}}
 var bootT=Date.now();   // everything before this belongs to an earlier load, not to this session
 var errs=[], trail=[], notes=[];
 var btn=null, badge=null, panel=null, ta=null, noteIn=null, vals=[], msgEl=null, shareBtn=null;
 var notesBox=null, notesHd=null;

 function pad(n){return n<10?'0'+n:''+n}
 function hhmmss(t){var d=new Date(t||Date.now());return pad(d.getHours())+':'+pad(d.getMinutes())+':'+pad(d.getSeconds())}
 function ymd(d){d=d||new Date();return d.getFullYear()+'/'+pad(d.getMonth()+1)+'/'+pad(d.getDate())}

 /* ---------- the log ---------- */
 function store(){try{localStorage.setItem(LOG_KEY,JSON.stringify(errs))}catch(e){}}
 function buildId(){try{return (window.KKV||'?')+'|'+(stamps()||'')}catch(e){return '?'}}
 function restore(){
  try{
   // an error kept from another build says nothing about this one, and a badge that carries it
   // reads as "errors now" when it is a running total. Drop the log when the build changed.
   var cur=buildId();
   if(localStorage.getItem(BUILD_KEY)!==cur){
    localStorage.removeItem(LOG_KEY);
    try{localStorage.setItem(BUILD_KEY,cur)}catch(e){}
    errs=[];
    return;
   }
   var a=JSON.parse(localStorage.getItem(LOG_KEY)||'[]');
   if(a&&a.length)errs=a.slice(-ERR_CAP);
  }catch(e){}
 }
 function storeNotes(){try{localStorage.setItem(NOTE_KEY,JSON.stringify(notes))}catch(e){}}
 function restoreNotes(){
  try{
   var a=JSON.parse(localStorage.getItem(NOTE_KEY)||'[]');
   if(a&&a.length)notes=a.slice(-NOTE_CAP);
  }catch(e){}
 }
 // the note in the field becomes a line in the list; an empty field adds nothing
 function addNote(){
  try{
   var v=((noteIn&&noteIn.value)||'').trim().replace(/\s+/g,' ');
   if(!v)return false;
   notes.push({t:Date.now(),m:v.slice(0,240)});
   while(notes.length>NOTE_CAP)notes.shift();
   noteIn.value='';storeNotes();paintNotes();render();
   return true;
  }catch(e){return false}
 }
 function paintNotes(){
  if(!notesBox)return;
  if(!notes.length){notesBox.style.display='none';return}
  notesBox.style.display='block';
  if(notesHd)notesHd.textContent=T('ملاحظاتي (')+notes.length+')';
  var nb=notesBox.querySelector('.nb');
  if(!nb)return;
  nb.innerHTML='';
  notes.forEach(function(n,i){
   var row=document.createElement('div');row.className='ni';
   var t=document.createElement('i');t.textContent=hhmmss(n.t);
   var sp=document.createElement('span');sp.textContent=n.m;
   var x=document.createElement('button');x.type='button';x.textContent='×';
   x.setAttribute('aria-label',T('امسح الملاحظة'));
   x.addEventListener('click',function(ev){
    ev.preventDefault();ev.stopPropagation();
    notes.splice(i,1);storeNotes();paintNotes();render();
   });
   row.appendChild(t);row.appendChild(sp);row.appendChild(x);
   nb.appendChild(row);
  });
 }
 function badgePaint(){
  if(!badge)return;
  var n=0;
  for(var i=0;i<errs.length;i++)if(errs[i].k!=='كونسول'&&errs[i].t>=bootT)n++;
  badge.textContent=n>99?'99+':String(n);
  badge.style.display=n?'block':'none';
 }
 function push(k,m,s,l,c,st,d){
  try{
   var e={t:Date.now(),k:k,m:String(m==null?'':m).slice(0,400),s:String(s||''),l:l|0,c:c|0,st:String(st||'').slice(0,700),d:String(d||'').slice(0,700),n:1};
   // the same message twice in four seconds is one line with a counter, not two lines
   for(var i=errs.length-1;i>=0;i--){
    var p=errs[i];
    // no store() on this path: a console.error inside a loop would rewrite localStorage every frame
    if(p.k===e.k&&p.m===e.m&&p.s===e.s&&e.t-p.t<4000){p.n++;p.t=e.t;badgePaint();if(isOpen())render();return}
   }
   errs.push(e);
   while(errs.length>ERR_CAP)errs.shift();
   store();badgePaint();
   if(isOpen())render();
  }catch(x){}
 }


 /* ---------- the sink every converted catch reports through ----------
   One global, no second list: a swallowed throw lands in the same report the button already
   opens, under the same «مكتوم» heading, with the place it came from. Bounded (ERR_CAP) and
   it can never throw outward - a reporting path that throws would be the bug it reports. */
 window.__kkErr=function(where,err,extra){
  try{
   if(!where)where='?';
   var m=(err&&(err.message||err.reason))||String(err==null?'':err);
   var s=(err&&err.stack)?String(err.stack).split('\n').slice(0,3).join(' | '):'';
   push('مكتوم','['+where+'] '+m,s,0,0,'',extra==null?'':String(extra));
  }catch(x){}
 };
 /* anything the page reported before this file loaded is adopted, not lost */
 try{if(window.__kkErrQ&&window.__kkErrQ.length){for(var qi=0;qi<window.__kkErrQ.length;qi++)window.__kkErr(window.__kkErrQ[qi][0],window.__kkErrQ[qi][1]);window.__kkErrQ=[]}}catch(qe){}
 /* ---------- what to say about an error the browser refused to describe ----------
   A cross-origin throw without CORS arrives as "Script error." with no file, no line and no stack.
   The message stays empty, but the world around the event is readable: which cross-origin scripts
   the page actually loaded, whether there is a frame on the page, and what started downloading in
   the seconds just before it. That is enough to name a culprit instead of guessing. */
 function maskedReport(ev){
  var out=[];
  try{
   out.push(T('الحدث: msg=')+JSON.stringify(String(ev.message||''))+' · file='+JSON.stringify(String(ev.filename||''))+T(' · سطر=')+(ev.lineno|0)+T(' · عمود=')+(ev.colno|0)+' · error='+(ev.error?T('موجود'):T('مفيش')));
  }catch(e){}
  try{
   var cs=[];
   performance.getEntriesByType('resource').forEach(function(r){
    if(r.initiatorType!=='script'&&r.initiatorType!=='link')return;
    if(r.name.indexOf(location.origin)===0)return;
    cs.push(r.initiatorType+':'+r.name.slice(0,120));
   });
   out.push(T('سكربتات من أصل تاني (')+cs.length+'): '+(cs.length?cs.join(' , '):T('مفيش')));
  }catch(e){}
  try{
   var fr=[];
   document.querySelectorAll('iframe,frame').forEach(function(f){fr.push((f.src||T('(بدون src)')).slice(0,120))});
   out.push(T('فريمات (')+fr.length+'): '+(fr.length?fr.join(' , '):T('مفيش')));
  }catch(e){}
  try{
   var now=performance.now(),recent=[];
   performance.getEntriesByType('resource').forEach(function(r){
    if(now-r.startTime>4000)return;
    recent.push(r.initiatorType+':'+r.name.slice(0,90)+' @'+(Math.round(r.startTime))+'ms');
   });
   out.push(T('اتحمّل قبلها بـ4 ث (')+recent.length+'): '+(recent.length?recent.slice(-6).join(' , '):T('مفيش')));
  }catch(e){}
  return out.join('\n');
 }

 /* ---------- hooks, installed before the app's own scripts run ---------- */
 try{
  window.addEventListener('error',function(ev){
   try{
    var t=ev.target;
    if(t&&t!==window&&t.nodeType===1&&(t.src||t.href)){push('مورد',T('مش وصل: ')+(t.src||t.href),'','','','');return}
    var er=ev.error||null;
    var msg=(er&&er.message)||ev.message||T('خطأ');
    var file=ev.filename||(er&&er.fileName)||'';
    var line=ev.lineno||0;
    // the browser masks a cross-origin throw: keep the raw event and the surroundings instead
    var masked=(/^Script error\.?$/i.test(String(msg))||(!er&&!file&&!line));
    push('خطأ',msg,file,line,ev.colno||0,(er&&er.stack)||'',masked?maskedReport(ev):'');
   }catch(x){}
  },true);
 }catch(e){}
 try{
  window.addEventListener('unhandledrejection',function(ev){
   try{
    var r=ev.reason, m;
    if(r&&r.message)m=r.message;
    else if(typeof r==='string')m=r;
    else{try{m=JSON.stringify(r)}catch(e2){m=String(r)}}
    push('رفض',m||T('promise اترفض'),(r&&r.fileName)||'',0,0,(r&&r.stack)||'');
   }catch(x){}
  });
 }catch(e){}
 try{
  var CE=console.error;
  console.error=function(){
   try{
    var a=[].slice.call(arguments).map(function(v){
     if(v instanceof Error)return v.message;
     if(typeof v==='string')return v;
     try{return JSON.stringify(v)}catch(e2){return String(v)}
    }).join(' ');
    push('كونسول',a,'',0,0,'');
   }catch(x){}
   try{return CE.apply(console,arguments)}catch(x){}
  };
 }catch(e){}

 // the app's own tool paths are wrapped in try/catch and hand the throw to console.warn
 // ('[kk-toolstrip]', label, e), so a warn carrying an Error is an error that never reached the window
 try{
  var CW=console.warn;
  console.warn=function(){
   try{
    var args=[].slice.call(arguments),er=null,txt=[];
    for(var i=0;i<args.length;i++){
     var v=args[i];
     if(v instanceof Error){if(!er)er=v;txt.push(v.message)}
     else if(typeof v==='string')txt.push(v);
     else{try{txt.push(JSON.stringify(v))}catch(e2){txt.push(String(v))}}
    }
    if(er)push('مكتوم',txt.join(' ').slice(0,300),'',0,0,er.stack||'');
   }catch(x){}
   try{return CW.apply(console,arguments)}catch(x){}
  };
 }catch(e){}

 /* ---------- the trail of taps ---------- */
 // one short name for the control: its aria-label or title, else the first text node of it,
 // never the whole subtree glued together (a button with an icon and a close glyph inside it
 // used to read «الإعدادات✕التنبيها»)
 function ownText(el){
  try{
   var a=el.getAttribute&&(el.getAttribute('aria-label')||el.getAttribute('title'));
   if(a&&a.replace(/\s+/g,' ').trim())return a.replace(/\s+/g,' ').trim().slice(0,24);
   for(var i=0;i<el.childNodes.length;i++){
    var n=el.childNodes[i];
    if(n.nodeType===3){
     var v=n.textContent.replace(/\s+/g,' ').trim();
     if(v)return v.slice(0,24);
    }
   }
   for(var j=0;j<el.children.length;j++){
    var ch=el.children[j];
    if(!ch.children.length){
     var w=(ch.textContent||'').replace(/\s+/g,' ').trim();
     if(w)return w.slice(0,24);
    }
   }
   return '';
  }catch(e){return ''}
 }
 function labelOf(el){
  try{
   if(!el||el.nodeType!==1)return '';
   var c=(el.closest&&el.closest('[id],button,[role=button],[data-tool]'))||el;
   var bits=[];
   if(c.id)bits.push('#'+c.id);
   else{
    var host=c.closest&&c.closest('[id]');
    if(host&&host.id)bits.push('#'+host.id);
   }
   if(c.dataset&&c.dataset.tool)bits.push(T('أداة ')+c.dataset.tool);
   // name the thing he actually touched; the container only supplies the #id
   var tx=ownText(el);
   if(!tx||el===c)tx=ownText(c);
   if(tx)bits.push(tx);
   if(c.id==='c'&&!tx)bits=[T('الكانفس')];
   return bits.join(' · ').slice(0,64);
  }catch(e){return ''}
 }
 try{
  document.addEventListener('pointerdown',function(ev){
   try{
    var el=ev.target;
    if(el&&el.closest&&el.closest('#kk-dg,#kk-dg-btn'))return;
    var lb=labelOf(el);
    if(!lb)return;
    var now=Date.now(), last=trail[trail.length-1];
    // hammering one control is one line with a count, not ten identical ones
    if(last&&last.l===lb&&now-last.t<2000){last.n=(last.n||1)+1;last.t=now}
    else{trail.push({t:now,l:lb,n:1});while(trail.length>TRAIL_CAP)trail.shift()}
   }catch(x){}
  },true);
 }catch(e){}

 /* ---------- a control that was supposed to change something and did not ----------
   The signature is everything a modelling action can move: the renderer's counts, the selected
   object's geometry, transform, material and child count, how many objects sit beside it, and the
   app's own tool/mode/edit/box/sheet state. If every one of those is identical after the tap, the
   tap changed nothing - that claim is only made on an exact match, never on a guess. */
 function hashStr(s){
  var h=2166136261;
  for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=(h*16777619)>>>0}
  return h.toString(16);
 }
 function sig(){
  var o={};
  try{
   var r=window.__kubeRender&&__kubeRender.renderer;
   if(r&&r.info){o.tri=r.info.render.triangles|0;o.geo=r.info.memory.geometries|0;o.calls=r.info.render.calls|0}
  }catch(e){}
  try{
   var s=window.sel;
   if(s&&s.parent){
    o.sel=String(s.uuid||s.id||'').slice(0,6);
    o.xf=[s.position.x,s.position.y,s.position.z,s.rotation.x,s.rotation.y,s.rotation.z,s.scale.x,s.scale.y,s.scale.z]
     .map(function(v){return (+v).toFixed(2)}).join(',');
    o.kids=s.children?s.children.length:0;
    o.scene=s.parent.children?s.parent.children.length:0;
    var v=0,f=0,mat='';
    s.traverse(function(m){
     if(!m.isMesh)return;
     var g=m.geometry;
     if(g&&g.attributes&&g.attributes.position)v+=g.attributes.position.count;
     if(g&&g.index)f+=g.index.count/3;
     else if(g&&g.attributes&&g.attributes.position)f+=g.attributes.position.count/3;
     var mm=m.material;
     if(Array.isArray(mm))mm.forEach(function(x){if(x)mat+=x.uuid+'|'+(x.color?x.color.getHex():'')+'|'+(x.map?String(x.map.uuid):'')+';'});
     else if(mm)mat+=mm.uuid+'|'+(mm.color?mm.color.getHex():'')+'|'+(mm.map?String(mm.map.uuid):'')+';';
    });
    o.v=v;o.f=Math.round(f);o.mat=hashStr(mat);
   }
  }catch(e){}
  try{
   o.tool=(window.kkToolstrip&&kkToolstrip.current&&kkToolstrip.current())||'-';
   o.mode=(window.edApi&&edApi.mode&&edApi.mode())||'-';
   o.ed=window.__edOn?1:0;
   var bx=document.getElementById('kk-box');
   o.box=bx&&getComputedStyle(bx).display!=='none'?1:0;
   var sh=document.getElementById('rs-sheet');
   o.sheet=sh&&getComputedStyle(sh).display!=='none'?(sh.getAttribute('data-s')||'1'):'0';
   // which panels are open. A tap that opens the materials sheet, the settings sheet or the grid is
   // doing something, even when nothing in the scene moves - without this, every one of them reads
   // as a dead control and the detector cries wolf on correct taps.
   var open=[];
   ['mtp','ku-set','ku-grid','kk-dg','lp','itp','rs-grid'].forEach(function(id){
    var e=document.getElementById(id);
    if(e&&getComputedStyle(e).display!=='none')open.push(id);
   });
   o.pan=open.join('+')||'-';
  }catch(e){}
  return o;
 }
 function sigLine(o){
  var p=[];
  if(o.tri!==undefined)p.push('tri '+o.tri);
  if(o.geo!==undefined)p.push('geo '+o.geo);
  if(o.sel)p.push('sel '+o.sel);
  if(o.xf)p.push('xf '+o.xf);
  if(o.v!==undefined)p.push('v '+o.v+'/f '+o.f);
  if(o.mat)p.push('mat '+o.mat);
  if(o.scene!==undefined)p.push('scene '+o.scene);
  p.push(T('أداة ')+(o.tool||'-'));
  p.push(T('وضع ')+(o.mode||'-'));
  p.push(T('تحرير ')+(o.ed?T('مفتوح'):T('مقفول')));
  p.push(T('صندوق ')+(o.box?T('مفتوح'):T('مقفول')));
  p.push(T('شيت ')+(o.sheet||'-'));
  p.push(T('بانل ')+(o.pan||'-'));
  return p.join(' · ');
 }
 // controls that are meant to be no-ops, or that only move the interface: never checked
 var NOOP=/^(قفل|إغلاق|رجوع|إلغاء|تم|موافق|حفظ|فتح|مسح|مسح الكل|التالي|السابق|عرض|إخفاء|إظهار)$/;
 function shouldChange(el){
  try{
   if(!el||el.nodeType!==1||!el.closest)return false;
   if(el.closest('#kk-dg,#kk-dg-btn,#rs-modes,#rs-tabs,#rs-top,#ku-top,#rs-nav,#kk-box,#kk-load'))return false;
   // a tab he is already on changes nothing, and that is correct: tapping «خامات» while the
   // materials grid is open must not be reported as a dead control
   if(el.id==='rs-grid'||el.id==='rs-sheet'||el.getAttribute('role')==='tab')return false;
   if(el.parentElement&&el.parentElement.id==='rs-grid'&&!el.getAttribute('data-sw')&&!el.querySelector('canvas,img'))return false;
   var c=el.closest('button,[role=button],[data-tool],canvas');
   if(!c)return false;
   if(c.closest('#kk-strip')){
    var t=c.closest('[data-tool]');
    return !!(t&&t.dataset.tool!=='free');       // the free-grab tile is a toggle, not an action
   }
   if(c.closest('[data-tool]'))return true;
   if(c.closest('#mtp,#kk-chips,#ks-chips')){
    var tx=(c.textContent||'').trim();
    return !NOOP.test(tx);
   }
   return false;
  }catch(e){return false}
 }
 var pendTap=null;
 try{
  document.addEventListener('pointerdown',function(ev){
   try{
    if(pendTap)return;
    if(!shouldChange(ev.target))return;
    pendTap={x:ev.clientX,y:ev.clientY,label:labelOf(ev.target),sig:sig()};
   }catch(e){}
  },true);
  document.addEventListener('pointerup',function(ev){
   try{
    var p=pendTap;pendTap=null;
    if(!p)return;
    if(Math.abs(ev.clientX-p.x)>14||Math.abs(ev.clientY-p.y)>14)return;  // a drag on a control is not a tap
    setTimeout(function(){
     try{
      var a=sigLine(p.sig),b=sigLine(sig());
      if(a===b)push('مفيش تغيير',T('مفيش تغيير · ')+p.label,'','','','',T('قبل: ')+a+T('\nبعد: ')+b);
     }catch(e){}
    },420);
   }catch(e){}
  },true);
 }catch(e){}

 /* ---------- what the report says about the moment ---------- */
 function ua(){
  try{
   var u=navigator.userAgent||'';
   var m=u.match(/Android\s+([\d.]+)/);
   var d=u.match(/;\s*([^;)]+?)\s+Build/);
   var b=u.match(/(Chrome\/[\d.]+)/);
   return [(m?'Android '+m[1]:''),(d?d[1]:''),(b?b[1]:''),innerWidth+'×'+innerHeight,'DPR '+devicePixelRatio].filter(Boolean).join(' · ');
  }catch(e){return ''}
 }
 var glCache=null;
 function gl(){
  if(glCache!==null)return glCache;
  glCache='';
  try{
   var c=document.createElement('canvas');
   var g=c.getContext('webgl')||c.getContext('experimental-webgl');
   if(g){
    var x=g.getExtension('WEBGL_debug_renderer_info');
    glCache=String((x?g.getParameter(x.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER))||'')
     .replace(/^ANGLE\s*\(/,'').replace(/\)\s*$/,'').slice(0,80);
    var lc=g.getExtension('WEBGL_lose_context');if(lc)lc.loseContext();
   }
  }catch(e){}
  return glCache;
 }
 // which build of each add-on is actually loaded: KKV does not move between publishes, these do
 function stamps(){
  var want=['kk-steps','kk-toolstrip','kk-diag'], out=[];
  try{
   var ss=document.querySelectorAll('script[src]');
   for(var w=0;w<want.length;w++){
    for(var i=0;i<ss.length;i++){
     var src=ss[i].getAttribute('src')||'';
     if(src.indexOf('/'+want[w]+'.js')<0)continue;
     var v='-',q=src.indexOf('?v=');
     if(q>0){v=src.slice(q+3);var amp=v.indexOf('&');if(amp>0)v=v.slice(0,amp)}
     out.push(want[w]+'@'+v);
     break;
    }
   }
  }catch(e){}
  return out.join(' · ');
 }
 function envName(){
  try{var b=document.querySelector('#rs-modes button[data-k].on');return b?(b.textContent||'').trim().slice(0,20):''}catch(e){return ''}
 }
 function fpsNow(){try{return Math.round((window.smallApi&&smallApi.fps&&smallApi.fps.fps)||0)}catch(e){return 0}}
 // the app keeps its scene in a closure, so the count comes from whatever it does expose:
 // the items array when there is one, the renderer's triangle count otherwise
 function sceneStat(){
  try{if(window.items&&items.length)return T('مجسمات ')+items.length}catch(e){}
  try{if(window.scene&&scene.children)return T('مجسمات ')+scene.children.length}catch(e){}
  try{
   var r=window.__kubeRender&&__kubeRender.renderer;
   if(r&&r.info&&r.info.render)return T('مثلثات ')+r.info.render.triangles;
  }catch(e){}
  return ''
 }
 function toolNow(){try{return (window.kkToolstrip&&kkToolstrip.current&&kkToolstrip.current())||''}catch(e){return ''}}
 function selNow(){try{var s=window.sel;if(s&&s.parent)return (s.name||s.type||T('مجسم'))}catch(e){}return ''}

 function report(){
  var now=new Date(), L=[];
  var real=[], con=[], nch=[];
  errs.forEach(function(e){(e.k==='كونسول'?con:(e.k==='مفيش تغيير'?nch:real)).push(e)});
  // this load's errors first: the log can carry lines from an earlier load of the same build, and
  // those are not what he is reporting
  var older=real.filter(function(e){return e.t<bootT});
  real=real.filter(function(e){return e.t>=bootT});
  nch=nch.filter(function(e){return e.t>=bootT});
  L.push(T('تقرير kube'));
  L.push(ymd(now)+' · '+hhmmss(now.getTime())+' · '+(window.KKV||'')+' · ready-room-v2.html');
  var st=stamps();
  if(st)L.push(T('الملفات: ')+st);
  L.push(T('الجهاز: ')+(ua()||'—'));
  L.push(T('الرسم: ')+(gl()||'—'));
  L.push(T('الحالة: ')+(envName()||'—')+
   (toolNow()?T(' · أداة ')+toolNow():'')+
   T(' · تحديد ')+(selNow()||'—')+
   (sceneStat()?' · '+sceneStat():'')+
   ' · FPS '+fpsNow()+
   T(' · تعديل ')+(window.__edOn?T('مفتوح'):T('مقفول')));
  L.push(T('الشبكة: ')+(navigator.onLine?T('أونلاين'):T('مفصول')));
  // the editor's own audit, and the three counts nothing else asks for: a point no face owns, a point
  // on no edge of the body, and two points on one 1e-4 spot. A body passes open/nonmanifold with all
  // three - symmetrize on a cube came out as V16 for a 12 point shape, four of the sixteen on no edge -
  // so a non-zero count here is the only place that shows up.
  try{
   var tp=(window.edApi&&edApi.topo)?edApi.topo():null;
   if(tp&&(tp.orphanVerts||tp.looseVerts||tp.dupVerts)){
    L.push(T('— التوبولوجي: رؤوس مش تابعة لوش ')+(tp.orphanVerts||0)+
     T(' · رؤوس مش على أي ضلع ')+(tp.looseVerts||0)+T(' · رؤوس مكررة ')+(tp.dupVerts||0));
   }
  }catch(e){}
  var pending=((noteIn&&noteIn.value)||'').trim().replace(/\s+/g,' ');
  L.push('');
  L.push(T('— ملاحظاتي (')+notes.length+(pending?T(' + اللي في الخانة'):'')+'):');
  if(!notes.length&&!pending)L.push(T('مفيش'));
  notes.forEach(function(n,i){L.push((i+1)+') '+hhmmss(n.t)+' · '+n.m)});
  if(pending)L.push((notes.length+1)+T(') (لسه مش محفوظة) · ')+pending);
  L.push('');
  var masked=real.filter(function(e){return /^Script error\.?$/i.test(String(e.m))}).length;
  if(masked){
   L.push(T('— تفاصيل مخفية (')+masked+T(' من ')+real.length+'):');
   L.push(T('المتصفح شال ملف وسطر ')+masked+T(' خطأ من دول، لأن الخطأ طالع من سكربت من أصل تاني'));
   L.push(T('من غير crossorigin، فالتقرير شايف إن في خطأ ومش شايف هو فين.'));
   L.push(T('غالبًا ده سبب واحد مش ')+masked+T(' مشاكل. تحت كل خطأ منهم في سطر بالسكربتات'));
   L.push(T('اللي الصفحة حمّلتها وملفات اتحمّلت في نفس الثانية - دي اللي بتدل على المصدر.'));
   L.push(T('ولو الصفحة دي مش آخر إصدار (شوف سطر الملفات فوق)، افتح اللينك تاني بـ ?x=1'));
   L.push(T('قبل ما تبعت التقرير، عشان جيت هَب بيخلي المتصفح يستعمل نسخة قديمة ١٠ دقايق.'));
   L.push('');
  }
  L.push(T('— أخطاء الجلسة (')+real.length+'):');
  if(!real.length)L.push(T('مفيش'));
  var shownMasked=0;
  real.forEach(function(e,i){
   L.push((i+1)+') '+hhmmss(e.t)+(e.n>1?' ×'+e.n:'')+' · '+T(e.k)+' · '+e.m);
   // nine masked errors are one problem: describe the surroundings once, not nine times
   var isMasked=/^Script error\.?$/i.test(String(e.m));
   if(isMasked&&shownMasked++)return;
   if(e.s)L.push('   '+e.s+(e.l?':'+e.l+(e.c?':'+e.c:''):''));
   if(e.st){
    e.st.split('\n').slice(1,4).map(function(x){return x.trim()}).filter(Boolean).forEach(function(f){L.push('   '+f.slice(0,110))});
   }
   if(e.d)(e.d||'').split('\n').forEach(function(x){if(x)L.push('   '+x.slice(0,180))});
  });
  if(older.length){
   L.push('');
   L.push(T('— من تحميلات قبل كده (')+older.length+T(') · مش عن النسخة اللي شغالة دلوقتي:'));
   older.slice(-6).forEach(function(e){L.push(hhmmss(e.t)+' · '+T(e.k)+' · '+String(e.m).slice(0,90))});
  }
  L.push('');
  L.push(T('— لمسات مفيش بعدها تغيير (')+nch.length+'):');
  if(!nch.length)L.push(T('مفيش'));
  nch.forEach(function(e,i){
   L.push((i+1)+') '+hhmmss(e.t)+(e.n>1?' ×'+e.n:'')+' · '+e.m);
   (e.d||'').split('\n').forEach(function(x){if(x)L.push('   '+x.slice(0,150))});
  });
  if(con.length){
   L.push('');
   L.push(T('— آخر رسايل الكونسول (')+con.length+'):');
   con.slice(-4).forEach(function(e){L.push(hhmmss(e.t)+' · '+e.m.slice(0,140))});
  }
  L.push('');
  L.push(T('— آخر اللمسات (')+trail.length+'):');
  if(!trail.length)L.push(T('مفيش'));
  trail.forEach(function(x){L.push(hhmmss(x.t)+(x.n>1?' ×'+x.n:'')+' · '+x.l)});
  var out=L.join('\n');
  return out.length>6000?out.slice(0,6000)+'\n…':out;
 }

 /* ---------- the button and the sheet ---------- */
 var CSS=[
  '#kk-dg-btn{position:fixed;right:8px;top:172px;width:34px;height:34px;border-radius:50%;z-index:88;',
  '  display:flex;align-items:center;justify-content:center;padding:0;margin:0;',
  '  background:rgba(20,22,28,.62);border:1px solid rgba(255,255,255,.16);color:#aeb6c2;',
  '  -webkit-tap-highlight-color:transparent;box-shadow:0 2px 10px rgba(0,0,0,.35)}',
  '#kk-dg-btn svg{width:17px;height:17px;display:block}',
  '#kk-dg-btn:active{transform:scale(.94)}',
  '#kk-dg-btn .bdg{position:absolute;top:-4px;left:-4px;min-width:15px;height:15px;border-radius:8px;',
  '  background:#e5534b;color:#fff;font:700 9px/15px system-ui,sans-serif;text-align:center;padding:0 3px;display:none}',
  '#kk-dg{position:fixed;left:8px;right:8px;bottom:calc(58px + env(safe-area-inset-bottom));z-index:89;',
  '  background:#15181d;border:1px solid rgba(255,255,255,.18);border-radius:14px;',
  '  box-shadow:0 10px 30px rgba(0,0,0,.6);padding:8px;direction:rtl;display:none;box-sizing:border-box}',
  '#kk-dg .hd{display:flex;align-items:center;justify-content:space-between;font:700 11px system-ui,sans-serif;color:#e9edf2;margin-bottom:6px}',
  '#kk-dg .hd .mg{font:600 9.5px system-ui,sans-serif;color:#7fd4a0;flex:1 1 auto;text-align:center}',
  '#kk-dg .hd .x{width:22px;height:22px;border-radius:7px;border:1px solid rgba(255,255,255,.14);',
  '  background:rgba(255,255,255,.06);color:#aeb6c2;font:700 13px/1 system-ui,sans-serif;padding:0;min-height:0}',
  '#kk-dg .row{display:flex;gap:5px;margin-bottom:6px}',
  '#kk-dg .val{flex:1 1 0;height:20px;border-radius:6px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.10);',
  '  font:600 9.5px/20px system-ui,sans-serif;color:#9aa4b2;text-align:center;white-space:nowrap;overflow:hidden}',
  '#kk-dg .nrow{display:flex;gap:5px;margin-bottom:6px}',
  '#kk-dg .nrow input{flex:1 1 auto;min-width:0;height:30px;border-radius:8px;background:rgba(255,255,255,.07);',
  '  border:1px solid rgba(255,255,255,.14);color:#e9edf2;font:600 11px system-ui,sans-serif;padding:0 8px;box-sizing:border-box;direction:rtl}',
  '#kk-dg .nrow input::placeholder{color:#7d8794;font-weight:500}',
  '#kk-dg .nrow button{flex:0 0 46px;height:30px;border-radius:8px;background:rgba(76,201,240,.18);',
  '  border:1px solid rgba(76,201,240,.55);color:#bfe8ff;font:700 11px system-ui,sans-serif;padding:0;min-height:0}',
  '#kk-dg .nlist{display:none;margin-bottom:6px;border:1px solid rgba(255,255,255,.10);border-radius:8px;',
  '  background:rgba(255,255,255,.04);padding:4px 6px}',
  '#kk-dg .nlist .nh{display:flex;align-items:center;justify-content:space-between;font:600 9.5px system-ui,sans-serif;color:#8f9aa8;margin-bottom:3px}',
  '#kk-dg .nlist .nh b{color:#c8ced7;font-weight:700}',
  '#kk-dg .nlist .nh button{background:none;border:0;color:#8f9aa8;font:600 9.5px system-ui,sans-serif;padding:0;min-height:0}',
  '#kk-dg .nlist .nb{max-height:52px;overflow:auto}',
  '#kk-dg .nlist .ni{display:flex;align-items:flex-start;gap:4px;font:600 10px/1.45 system-ui,sans-serif;color:#dfe5ec;padding:1px 0}',
  '#kk-dg .nlist .ni i{color:#7d8794;font-style:normal;flex:0 0 auto}',
  '#kk-dg .nlist .ni span{flex:1 1 auto;word-break:break-word}',
  '#kk-dg .nlist .ni button{flex:0 0 14px;background:none;border:0;color:#7d8794;font:700 12px/1 system-ui,sans-serif;padding:0;min-height:0}',
  '#kk-dg .rep{width:100%;height:88px;border-radius:8px;background:#0c0e11;border:1px solid rgba(255,255,255,.12);',
  '  color:#cfd6df;font:10px/1.45 ui-monospace,SFMono-Regular,Menlo,monospace;padding:6px;box-sizing:border-box;unicode-bidi:plaintext;',
  '  resize:none;direction:ltr;text-align:left;white-space:pre;overflow:auto}',
  '#kk-dg .btns{display:flex;gap:6px;margin-top:6px}',
  '#kk-dg .btns button{height:32px;border-radius:9px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.07);',
  '  color:#e9edf2;font:700 11px system-ui,sans-serif;flex:1 1 0;padding:0;min-height:0}',
  '#kk-dg .btns button.pri{background:#4CC9F0;border-color:#4CC9F0;color:#04121a}',
  '#kk-dg .btns button.sm{flex:0 0 52px;color:#8f9aa8}'
 ].join('\n');

 function mk(tag,css,cls){var e=document.createElement(tag);if(css)e.style.cssText=css;if(cls)e.className=cls;return e}
 function isOpen(){return !!(panel&&panel.style.display==='block')}

 function render(){
  if(!panel)return;
  if(ta)ta.value=report();
  // the chip counts real errors only: a tap that changed nothing is not an error, and a chip
  // reading «أخطاء 1» over a report that says «مفيش» would teach him to distrust the count
  var real=0;errs.forEach(function(e){if(e.k!=='كونسول'&&e.k!=='مفيش تغيير'&&e.t>=bootT)real++});
  if(vals[0])vals[0].textContent=window.KKV||'—';
  if(vals[1])vals[1].textContent=T('أخطاء ')+real;
  if(vals[2])vals[2].textContent=T('لمسات ')+trail.length;
  if(vals[3])vals[3].textContent=envName()||'—';
 }
 // the report is text in a textarea, so the page translator cannot redo it: rebuild it on a language change
 try{window.addEventListener('kk-lang',function(){try{if(isOpen())render()}catch(e){}})}catch(e){}
 function say(t){if(!msgEl)return;msgEl.textContent=t;clearTimeout(say._h);say._h=setTimeout(function(){if(msgEl)msgEl.textContent=''},2200)}

 function copyText(){
  addNote();              // whatever he typed but did not add goes into the list, not into the bin
  var t=ta?ta.value:'';
  try{
   if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(t).then(function(){say(T('اتنسخ ✓'))},function(){selectCopy()});
    return;
   }
  }catch(e){}
  selectCopy();
 }
 function selectCopy(){
  try{
   ta.focus();ta.select();
   if(ta.setSelectionRange)ta.setSelectionRange(0,ta.value.length);
   var ok=false;try{ok=document.execCommand('copy')}catch(e){}
   say(ok?T('اتنسخ ✓'):T('دوس مطوّل على النص واختار نسخ'));
  }catch(e){say(T('دوس مطوّل على النص واختار نسخ'))}
 }

 function buildUI(){
  if(btn)return;
  var st=document.createElement('style');st.id='kk-dg-css';st.textContent=CSS;document.head.appendChild(st);

  btn=document.createElement('button');
  btn.id='kk-dg-btn';btn.type='button';btn.title=T('تقرير عن مشكلة');
  btn.setAttribute('aria-label',T('تقرير عن مشكلة'));
  btn.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">'+
   '<path d="M12 5.6v8.2"/><circle cx="12" cy="18" r="1.15" fill="currentColor" stroke="none"/></svg>'+
   '<span class="bdg"></span>';
  badge=btn.querySelector('.bdg');
  // appended to <html>, not <body>: the app moves unknown body children into its live panel,
  // which restyles them (measured: #kk-dg ended up inside #rs-live, position static).
  // #kk-strip and #kk-box are mounted the same way.
  document.documentElement.appendChild(btn);

  panel=document.createElement('div');panel.id='kk-dg';
  var hd=mk('div','','hd');
  var ttl=mk('span');ttl.textContent=T('تقرير');
  msgEl=mk('span','','mg');
  var x=mk('button','','x');x.type='button';x.textContent='×';x.setAttribute('aria-label',T('اقفل'));
  hd.appendChild(ttl);hd.appendChild(msgEl);hd.appendChild(x);
  panel.appendChild(hd);

  var row=mk('div','','row');
  vals=[0,1,2,3].map(function(){var v=mk('span','','val');row.appendChild(v);return v});
  panel.appendChild(row);

  var nrow=mk('div','','nrow');
  noteIn=document.createElement('input');
  noteIn.type='text';noteIn.placeholder=T('اكتب اللي غلط، وبعدين أضف');
  noteIn.setAttribute('autocomplete','off');
  var addBtn=mk('button','');addBtn.type='button';addBtn.textContent=T('أضف');
  nrow.appendChild(noteIn);nrow.appendChild(addBtn);
  panel.appendChild(nrow);

  notesBox=mk('div','','nlist');
  var nh=mk('div','','nh');
  notesHd=mk('b');
  var clearNotes=mk('button','');clearNotes.type='button';clearNotes.textContent=T('امسح الكل');
  nh.appendChild(notesHd);nh.appendChild(clearNotes);
  var nb=mk('div','','nb');
  notesBox.appendChild(nh);notesBox.appendChild(nb);
  panel.appendChild(notesBox);

  ta=document.createElement('textarea');
  ta.className='rep';ta.readOnly=true;ta.spellcheck=false;
  panel.appendChild(ta);

  var btns=mk('div','','btns');
  var cp=mk('button','','pri');cp.type='button';cp.textContent=T('انسخ التقرير');
  shareBtn=mk('button','');shareBtn.type='button';shareBtn.textContent=T('شارك');
  var cl=mk('button','','sm');cl.type='button';cl.textContent=T('مسح');
  btns.appendChild(cp);btns.appendChild(shareBtn);btns.appendChild(cl);
  panel.appendChild(btns);
  document.documentElement.appendChild(panel);

  if(!(navigator.share))shareBtn.style.display='none';

  // the modelling strip is 56 px tall and sits at bottom:58; the sheet stops above it instead of
  // covering the tools (the app's own sheet moves the same way in that environment)
  function placeSheet(){
   var off=58;
   try{
    var s=document.getElementById('kk-strip');
    if(s&&getComputedStyle(s).display!=='none'&&s.getBoundingClientRect().height>0)off=120;
   }catch(e){}
   panel.style.bottom='calc('+off+'px + env(safe-area-inset-bottom))';
  }
  function open(){
   render();paintNotes();placeSheet();panel.style.display='block';
   trail.push({t:Date.now(),l:T('فتح التقرير')});while(trail.length>TRAIL_CAP)trail.shift();
  }
  function close(){addNote();panel.style.display='none'}
  btn.addEventListener('click',function(ev){
   ev.preventDefault();ev.stopPropagation();
   if(isOpen())close();else open();
  });
  x.addEventListener('click',function(ev){ev.preventDefault();ev.stopPropagation();close()});
  cp.addEventListener('click',function(ev){ev.preventDefault();ev.stopPropagation();copyText()});
  cl.addEventListener('click',function(ev){
   ev.preventDefault();ev.stopPropagation();
   errs=[];store();badgePaint();render();say(T('اتمسح'));
  });
  shareBtn.addEventListener('click',function(ev){
   ev.preventDefault();ev.stopPropagation();
   addNote();
   try{navigator.share({text:ta.value}).catch(function(){})}catch(e){say(T('المشاركة مش متاحة'))}
  });
  // the report follows what is in the field, so the text in the box is always the text he would copy
  noteIn.addEventListener('input',function(){render()});
  addBtn.addEventListener('click',function(ev){
   ev.preventDefault();ev.stopPropagation();
   if(!addNote())say(T('اكتب حاجة الأول'));
  });
  noteIn.addEventListener('keydown',function(ev){
   if(ev.key==='Enter'){ev.preventDefault();addNote()}
  });
  clearNotes.addEventListener('click',function(ev){
   ev.preventDefault();ev.stopPropagation();
   notes=[];storeNotes();paintNotes();render();say(T('اتمسحت الملاحظات'));
  });
  // a tap inside the sheet is not a scene tap: the app must not orbit, select or drag under it
  ['pointerdown','pointermove','pointerup','click','touchstart','touchend'].forEach(function(ev){
   panel.addEventListener(ev,function(e){e.stopPropagation()},false);
   btn.addEventListener(ev,function(e){e.stopPropagation()},false);
  });
  paintNotes();
  badgePaint();
 }

 function boot(){
  try{
   restore();restoreNotes();
   buildUI();
  }catch(e){}
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});
 else boot();

 // what the tests and the shell use; nothing in the app calls it
 window.kkDiag={
  report:function(){return report()},
  errors:function(){return errs.slice()},
  trail:function(){return trail.slice()},
  open:function(){if(!isOpen())btn&&btn.click();return isOpen()},
  close:function(){if(isOpen())btn&&btn.click();return isOpen()},
  clear:function(){errs=[];store();badgePaint();render()},
  add:function(k,m){push(k||T('خطأ'),m||T('اختبار'),'',0,0,'')},
  gl:function(){return gl()},
  rects:function(){
   try{
    var b=btn.getBoundingClientRect(),p=panel.getBoundingClientRect();
    return {btn:{x:b.x,y:b.y,w:b.width,h:b.height},panel:{x:p.x,y:p.y,w:p.width,h:p.height,shown:isOpen()}};
   }catch(e){return null}
  }
 };
})();
