/* kk-diag: one small button in the corner, and a report he can paste into WhatsApp.

   Why it exists: most of what goes wrong for him is not a crash. A face that stays put, a
   material that does not change, a tool that does nothing - the app throws nothing, so a
   plain window.onerror collector would stay empty. So there are two inputs:
     1. errors that throw by themselves: window 'error' (script errors and failed resources),
        'unhandledrejection', and anything the app logs through console.error before swallowing it;
     2. the button: he taps it when something looks wrong, and the report carries the last
        taps he made, the environment, the tool, the selection and the numbers at that moment.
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
 var LOG_KEY='kk_diag_log_v1', NOTE_KEY='kk_diag_notes_v1';
 var errs=[], trail=[], notes=[];
 var btn=null, badge=null, panel=null, ta=null, noteIn=null, vals=[], msgEl=null, shareBtn=null;
 var notesBox=null, notesHd=null;

 function pad(n){return n<10?'0'+n:''+n}
 function hhmmss(t){var d=new Date(t||Date.now());return pad(d.getHours())+':'+pad(d.getMinutes())+':'+pad(d.getSeconds())}
 function ymd(d){d=d||new Date();return d.getFullYear()+'/'+pad(d.getMonth()+1)+'/'+pad(d.getDate())}

 /* ---------- the log ---------- */
 function store(){try{localStorage.setItem(LOG_KEY,JSON.stringify(errs))}catch(e){}}
 function restore(){
  try{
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
  if(notesHd)notesHd.textContent='ملاحظاتي ('+notes.length+')';
  var nb=notesBox.querySelector('.nb');
  if(!nb)return;
  nb.innerHTML='';
  notes.forEach(function(n,i){
   var row=document.createElement('div');row.className='ni';
   var t=document.createElement('i');t.textContent=hhmmss(n.t);
   var sp=document.createElement('span');sp.textContent=n.m;
   var x=document.createElement('button');x.type='button';x.textContent='×';
   x.setAttribute('aria-label','امسح الملاحظة');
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
  for(var i=0;i<errs.length;i++)if(errs[i].k!=='كونسول')n++;
  badge.textContent=n>99?'99+':String(n);
  badge.style.display=n?'block':'none';
 }
 function push(k,m,s,l,c,st){
  try{
   var e={t:Date.now(),k:k,m:String(m==null?'':m).slice(0,400),s:String(s||''),l:l|0,c:c|0,st:String(st||'').slice(0,700),n:1};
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

 /* ---------- hooks, installed before the app's own scripts run ---------- */
 try{
  window.addEventListener('error',function(ev){
   try{
    var t=ev.target;
    if(t&&t!==window&&t.nodeType===1&&(t.src||t.href)){push('مورد','مش وصل: '+(t.src||t.href),'','','','');return}
    var er=ev.error||null;
    push('خطأ',(er&&er.message)||ev.message||'خطأ',ev.filename||(er&&er.fileName)||'',ev.lineno||0,ev.colno||0,(er&&er.stack)||'');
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
    push('رفض',m||'promise اترفض',(r&&r.fileName)||'',0,0,(r&&r.stack)||'');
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

 /* ---------- the trail of taps ---------- */
 function labelOf(el){
  try{
   if(!el||el.nodeType!==1)return '';
   var c=(el.closest&&el.closest('[id],button,[data-tool]'))||el;
   var bits=[];
   if(c.id)bits.push('#'+c.id);
   else{
    var host=c.closest&&c.closest('[id]');
    if(host&&host.id)bits.push('#'+host.id);
   }
   if(c.dataset&&c.dataset.tool)bits.push('أداة '+c.dataset.tool);
   var tx=((c.textContent||'').trim().replace(/\s+/g,' ')).slice(0,20);
   if(tx)bits.push(tx);
   if(c.id==='c'&&!tx)bits=['الكانفس'];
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
    trail.push({t:Date.now(),l:lb});
    while(trail.length>TRAIL_CAP)trail.shift();
   }catch(x){}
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
  try{if(window.items&&items.length)return 'مجسمات '+items.length}catch(e){}
  try{if(window.scene&&scene.children)return 'مجسمات '+scene.children.length}catch(e){}
  try{
   var r=window.__kubeRender&&__kubeRender.renderer;
   if(r&&r.info&&r.info.render)return 'مثلثات '+r.info.render.triangles;
  }catch(e){}
  return ''
 }
 function toolNow(){try{return (window.kkToolstrip&&kkToolstrip.current&&kkToolstrip.current())||''}catch(e){return ''}}
 function selNow(){try{var s=window.sel;if(s&&s.parent)return (s.name||s.type||'مجسم')}catch(e){}return ''}

 function report(){
  var now=new Date(), L=[];
  var real=[], con=[];
  errs.forEach(function(e){(e.k==='كونسول'?con:real).push(e)});
  L.push('تقرير kube');
  L.push(ymd(now)+' · '+hhmmss(now.getTime())+' · '+(window.KKV||'')+' · ready-room-v2.html');
  var st=stamps();
  if(st)L.push('الملفات: '+st);
  L.push('الجهاز: '+(ua()||'—'));
  L.push('الرسم: '+(gl()||'—'));
  L.push('الحالة: '+(envName()||'—')+
   (toolNow()?' · أداة '+toolNow():'')+
   ' · تحديد '+(selNow()||'—')+
   (sceneStat()?' · '+sceneStat():'')+
   ' · FPS '+fpsNow()+
   ' · تعديل '+(window.__edOn?'مفتوح':'مقفول'));
  L.push('الشبكة: '+(navigator.onLine?'متصل':'مفصول'));
  var pending=((noteIn&&noteIn.value)||'').trim().replace(/\s+/g,' ');
  L.push('');
  L.push('— ملاحظاتي ('+notes.length+(pending?' + اللي في الخانة':'')+'):');
  if(!notes.length&&!pending)L.push('مفيش');
  notes.forEach(function(n,i){L.push((i+1)+') '+hhmmss(n.t)+' · '+n.m)});
  if(pending)L.push((notes.length+1)+') (لسه مش محفوظة) · '+pending);
  L.push('');
  L.push('— أخطاء ('+real.length+'):');
  if(!real.length)L.push('مفيش');
  real.forEach(function(e,i){
   L.push((i+1)+') '+hhmmss(e.t)+(e.n>1?' ×'+e.n:'')+' · '+e.k+' · '+e.m);
   if(e.s)L.push('   '+e.s+(e.l?':'+e.l+(e.c?':'+e.c:''):''));
   if(e.st){
    e.st.split('\n').slice(1,4).map(function(x){return x.trim()}).filter(Boolean).forEach(function(f){L.push('   '+f.slice(0,110))});
   }
  });
  if(con.length){
   L.push('');
   L.push('— آخر رسايل الكونسول ('+con.length+'):');
   con.slice(-4).forEach(function(e){L.push(hhmmss(e.t)+' · '+e.m.slice(0,140))});
  }
  L.push('');
  L.push('— آخر اللمسات ('+trail.length+'):');
  if(!trail.length)L.push('مفيش');
  trail.forEach(function(x){L.push(hhmmss(x.t)+' · '+x.l)});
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
  var real=0;errs.forEach(function(e){if(e.k!=='كونسول')real++});
  if(vals[0])vals[0].textContent=window.KKV||'—';
  if(vals[1])vals[1].textContent='أخطاء '+real;
  if(vals[2])vals[2].textContent='لمسات '+trail.length;
  if(vals[3])vals[3].textContent=envName()||'—';
 }
 function say(t){if(!msgEl)return;msgEl.textContent=t;clearTimeout(say._h);say._h=setTimeout(function(){if(msgEl)msgEl.textContent=''},2200)}

 function copyText(){
  addNote();              // whatever he typed but did not add goes into the list, not into the bin
  var t=ta?ta.value:'';
  try{
   if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(t).then(function(){say('اتنسخ ✓')},function(){selectCopy()});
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
   say(ok?'اتنسخ ✓':'دوس مطوّل على النص واختار نسخ');
  }catch(e){say('دوس مطوّل على النص واختار نسخ')}
 }

 function buildUI(){
  if(btn)return;
  var st=document.createElement('style');st.id='kk-dg-css';st.textContent=CSS;document.head.appendChild(st);

  btn=document.createElement('button');
  btn.id='kk-dg-btn';btn.type='button';btn.title='تقرير عن مشكلة';
  btn.setAttribute('aria-label','تقرير عن مشكلة');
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
  var ttl=mk('span');ttl.textContent='تقرير';
  msgEl=mk('span','','mg');
  var x=mk('button','','x');x.type='button';x.textContent='×';x.setAttribute('aria-label','قفل');
  hd.appendChild(ttl);hd.appendChild(msgEl);hd.appendChild(x);
  panel.appendChild(hd);

  var row=mk('div','','row');
  vals=[0,1,2,3].map(function(){var v=mk('span','','val');row.appendChild(v);return v});
  panel.appendChild(row);

  var nrow=mk('div','','nrow');
  noteIn=document.createElement('input');
  noteIn.type='text';noteIn.placeholder='اكتب اللي غلط، وبعدين أضف';
  noteIn.setAttribute('autocomplete','off');
  var addBtn=mk('button','');addBtn.type='button';addBtn.textContent='أضف';
  nrow.appendChild(noteIn);nrow.appendChild(addBtn);
  panel.appendChild(nrow);

  notesBox=mk('div','','nlist');
  var nh=mk('div','','nh');
  notesHd=mk('b');
  var clearNotes=mk('button','');clearNotes.type='button';clearNotes.textContent='امسح الكل';
  nh.appendChild(notesHd);nh.appendChild(clearNotes);
  var nb=mk('div','','nb');
  notesBox.appendChild(nh);notesBox.appendChild(nb);
  panel.appendChild(notesBox);

  ta=document.createElement('textarea');
  ta.className='rep';ta.readOnly=true;ta.spellcheck=false;
  panel.appendChild(ta);

  var btns=mk('div','','btns');
  var cp=mk('button','','pri');cp.type='button';cp.textContent='انسخ التقرير';
  shareBtn=mk('button','');shareBtn.type='button';shareBtn.textContent='شارك';
  var cl=mk('button','','sm');cl.type='button';cl.textContent='مسح';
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
   trail.push({t:Date.now(),l:'فتح التقرير'});while(trail.length>TRAIL_CAP)trail.shift();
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
   errs=[];store();badgePaint();render();say('اتمسح');
  });
  shareBtn.addEventListener('click',function(ev){
   ev.preventDefault();ev.stopPropagation();
   addNote();
   try{navigator.share({text:ta.value}).catch(function(){})}catch(e){say('المشاركة مش متاحة')}
  });
  // the report follows what is in the field, so the text in the box is always the text he would copy
  noteIn.addEventListener('input',function(){render()});
  addBtn.addEventListener('click',function(ev){
   ev.preventDefault();ev.stopPropagation();
   if(!addNote())say('اكتب حاجة الأول');
  });
  noteIn.addEventListener('keydown',function(ev){
   if(ev.key==='Enter'){ev.preventDefault();addNote()}
  });
  clearNotes.addEventListener('click',function(ev){
   ev.preventDefault();ev.stopPropagation();
   notes=[];storeNotes();paintNotes();render();say('اتمسحت الملاحظات');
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
  add:function(k,m){push(k||'خطأ',m||'اختبار','',0,0,'')},
  gl:function(){return gl()},
  rects:function(){
   try{
    var b=btn.getBoundingClientRect(),p=panel.getBoundingClientRect();
    return {btn:{x:b.x,y:b.y,w:b.width,h:b.height},panel:{x:p.x,y:p.y,w:p.width,h:p.height,shown:isOpen()}};
   }catch(e){return null}
  }
 };
})();
