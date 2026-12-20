// ready-room v2 shell: canvas full screen, thin top bar, 7-tab bottom bar, ONE bottom sheet (3 heights).
// Moves the existing panels into the sheet (no tool logic is touched, nodes are moved not cloned).
window.kkV2=1;
(function(){
if(window.rsShell)return;
const K=window.kuApi;if(!K)return;
const $=(t,id,p,h)=>{const e=document.createElement(t);if(id)e.id=id;if(h!=null)e.innerHTML=h;if(p)p.appendChild(e);return e};
const S=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>';
const IC={
 room:S('<path d="M3.5 9.5 12 4l8.5 5.5V20h-17z"/><path d="M9.5 20v-6h5v6"/>'),
 furn:S('<rect x="5" y="11" width="14" height="6" rx="1.5"/><path d="M7 11V7.5A1.5 1.5 0 0 1 8.5 6h7A1.5 1.5 0 0 1 17 7.5V11M7 17v2.5M17 17v2.5"/>'),
 char:S('<circle cx="12" cy="7" r="3"/><path d="M6 20c0-3.6 2.7-6 6-6s6 2.4 6 6"/>'),
 light:S('<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1.1 2h5c.1-.8.5-1.5 1.1-2A6 6 0 0 0 12 3z"/>'),
 cam:S('<rect x="3" y="7" width="13" height="10" rx="2"/><path d="m16 11 5-3v8l-5-3"/>'),
 mat:S('<circle cx="12" cy="12" r="8"/><path d="M12 4v16M4 12h16" opacity=".5"/><circle cx="12" cy="12" r="3"/>'),
 edit:S('<path d="M4 20h4L19 9a2.1 2.1 0 0 0-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>'),
 back:S('<path d="m9 6 6 6-6 6"/>'),undo:S('<path d="M9 7 4 12l5 5"/><path d="M4 12h9a6 6 0 0 1 6 6"/>'),redo:S('<path d="m15 7 5 5-5 5"/><path d="M20 12h-9a6 6 0 0 0-6 6"/>'),
 more:S('<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>'),
 plus:S('<path d="M12 5v14M5 12h14"/>'),pen:S('<path d="M4 20h4L19 9a2.1 2.1 0 0 0-4-4L4 16z"/>'),ok:S('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
 up:S('<path d="m6 14 6-6 6 6"/>'),down:S('<path d="m6 10 6 6 6-6"/>')};
/* أوامر التحريك اللي الجيزمو بيعملها بنفسه (لف/تكبير/تصغير) والحذف اللي في الضغط الطويل،
   و«رجوع للأصل» اللي كان بيرد «مفيش أصل محفوظ» لأن مفيش مجسم بيتحفظ له أصل، و«لون» اللي مكانه
   وضع الخامات: كلهم اتشالوا من واجهة التحرير، وتبويب «التعديل» نفسه خرج من الشريط السفلي.
   القايمة فضلت بس عشان بحث «كل الأدوات» يلاقيها. */
const EDIT=[['لف شمال','#rl'],['لف يمين','#rr'],['كبّر','#sp'],['صغّر','#sm'],['لون','#col'],['رجوع للأصل','#orevert'],['حذف','#del']];
IC.mesh=S('<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12 4 7.5M12 12l8-4.5M12 12v9"/>');
IC.look=S('<circle cx="12" cy="12" r="4"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/>');
IC.anim=S('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 9.5h18M3 14.5h18M8 5v14M16 5v14"/>');
IC.layers=S('<path d="m12 4 9 5-9 5-9-5z"/><path d="m3 14 9 5 9-5"/>');
IC.exp=S('<path d="M12 15V4M8 8l4-4 4 4"/><path d="M5 14v5h14v-5"/>');IC.all=S('<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>');
IC.quality=S('<path d="m12 3 2.2 5.6 5.8.5-4.4 3.9 1.4 5.8L12 15.7 7 18.8l1.4-5.8L4 9.1l5.8-.5z"/>');
const MODES=[
 {k:'create',n:'إنشاء',i:IC.plus,pat:/إضافة|مجسم|عربي|شخصية|GLB|طبقات/,tools:[
  {k:'add',n:'إضافة',i:IC.furn,items:[['مستوى','شكل:s:مستوى'],['دايرة','شكل:s:دايرة'],['مكعب','شكل:s:مكعب'],['كورة','شكل:s:كورة'],['كورة أيقو','شكل:s:كورة أيقو'],['أسطوانة','شكل:s:أسطوانة'],['مخروط','شكل:s:مخروط'],['منشور','شكل:s:منشور'],['طارة','شكل:s:طارة'],['شبكة مسطحة','شكل:s:شبكة مسطحة'],['مكعب شبكة','شكل:q:box'],['واقعي','🏺 واقعي'],['عربيات','🚗 عربيات'],['استيراد GLB','#glb'],['مصابيح','#lkopen']]},
  {k:'char',n:'الشخصيات',i:IC.char,items:[['شخصيات جاهزة','#thumbs'],['شخصية','#cadd'],['ركّب في عربية','🚘 ركّب في عربية'],['قماش','🧣 قماش'],['غطّي المحدد','🎯*']]},
  {k:'layers',n:'الطبقات',i:IC.layers,items:[['طبقات','#lyopen'],['أدوات','🧰 أدوات']]}]},
 {k:'model',n:'نمذجة',i:IC.mesh,pat:/Extrude|Bevel|Inset|مودلينج|الفيسات|فيس/,tools:[
  {k:'mdl',n:'مودلينج',i:IC.mesh,items:[['مودلينج+','🔷 مودلينج+'],['حلقة ضلوع','#loopcut'],['إنسِت منطقة','#inset'],['إنسِت فردي','#inseteach'],['دمج النقط القريبة','#merge'],['لحم نقط T','#weld'],['مسح أوجه','#delfaces'],['حل الأوجه','#dissolve'],['ناعم','#shsmooth'],['حاد','#shflat'],['أوتو سموث','#shauto'],['نعّم للمحدد','#shsmoothsel'],['سبديفيجن','#subdup'],['تقليل ساب','#subddown'],['صف نسخ','#array']]},
  {k:'faces',n:'الفيسات',i:IC.layers,items:[['تعديل الشبكة','#edopen'],['محرر الفيسات','#qdopen'],['خامة فيس','🧱 خامة فيس']]}]},
 {k:'look',n:'خامات',i:IC.look,pat:/خامة|خامات|إضاءة|لمب|بيئة|ظلال|سماء|ضباب/,tools:[
  {k:'room',n:'الغرفة',i:IC.room,room:true,items:[['إضافة غرفة','#roomadd'],['مسح الغرفة','#roomdel'],['وش خارجي','#xout'],['صور الوجوه','#bf'],['منظور داخلي','#bv'],['حرّر الغرفة','#redit']]},
  {k:'mat',n:'الخامات',i:IC.mat,items:[['خامات','#mtopen'],['لون','#col']]},
  {k:'light',n:'الإضاءة',i:IC.light,items:[['إضاءة','#bli'],['بيئة','#enopen'],['نجوم','⭐ نجوم*']]},
  {k:'qual',n:'الجودة',i:IC.quality,items:[['جودة','#bq'],['أداء','⚙ أداء']]}]},
 {k:'anim',n:'أنيميشن',i:IC.anim,pat:/تايم|لقطة|مسار|حركة|تصدير|كاميرا|فيديو/,tools:[
  {k:'motion',n:'الحركة',i:IC.anim,items:[['حركة','🎞 حركة'],['مسار','🛤 مسار'],['سرعة','📈 سرعة'],['كسر','💥 كسر'],['خط الزمن','~تايم لاين']]},
  {k:'cam',n:'الكاميرا',i:IC.cam,view:true,items:[['كاميرا','#bcam'],['كاميرا حرة','🎥 كاميرا حرة']]},
  {k:'out',n:'التصدير',i:IC.exp,items:[['صورة','#shot'],['فيديو','#bvid'],['GLB','📦 GLB'],['OBJ','📦 OBJ'],['STL','📦 STL'],['GLTF','📦 GLTF'],['PLY','📦 PLY'],['USDZ','📦 USDZ'],['حفظ ملف','#bs']]}]}];
const ALLT={k:'all',n:'كل الأدوات',i:IC.all,all:true,items:[]};
const EXPORT=[['صورة','#shot'],['فيديو','#bvid'],['GLB','📦 GLB'],['OBJ','📦 OBJ'],['STL','📦 STL'],['GLTF','📦 GLTF'],['PLY','📦 PLY'],['USDZ','📦 USDZ'],['حفظ ملف','#bs']];
const css=$('style','rs-css',document.head);
css.textContent=`
#lkp,#kp,#lp,#cp{top:calc(184px + env(safe-area-inset-top))!important;left:8px!important;right:8px!important;width:auto!important;max-width:340px!important;max-height:56vh!important;z-index:75!important;opacity:1!important;pointer-events:auto!important}
html,body{background:#050506!important}
#top,#bot,#ku-top,#ku-sel,#ku-dock,#ku-tabs,#ku-rail,#ku-grid,#ku-sheet,#kk-tlg,#ver{display:none!important}
body>.panel:not(#rs),body>.ku-card{opacity:0!important;pointer-events:none!important}
#rs,#rs *{box-sizing:border-box;font-family:system-ui,-apple-system,sans-serif}
#rs{direction:inherit;color:#e9e9ec}
#rs button{background:transparent;color:#e9e9ec;border:1px solid rgba(255,255,255,.14);border-radius:8px;font-size:13px;min-height:40px;padding:0 10px}
#rs button:active{background:rgba(255,255,255,.1)}
#rs svg{width:22px;height:22px;display:block}
#rs-top{position:fixed;top:0;left:0;right:0;height:48px;padding:6px 8px;padding-top:calc(6px + env(safe-area-inset-top));display:flex;align-items:center;gap:6px;z-index:80;background:linear-gradient(#050506e6,#050506a0);border-bottom:1px solid rgba(255,255,255,.08);height:calc(48px + env(safe-area-inset-top))}
#rs-top button.i{width:44px;height:44px;min-height:44px;flex:0 0 44px;padding:0;display:flex;align-items:center;justify-content:center;border-color:transparent}
#rs-name{flex:1;text-align:center;font-size:14px;letter-spacing:.2px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:#d8d8dc}
#rs-top button.ex{border-color:#e9e9ec;min-height:34px;font-size:12px;padding:0 12px}
.rs-pop{position:fixed;top:calc(52px + env(safe-area-inset-top));z-index:90;background:#0d0d0f;border:1px solid rgba(255,255,255,.14);border-radius:12px;padding:6px;display:none;flex-direction:column;gap:4px;min-width:170px;max-width:92vw;max-height:70vh;overflow:auto}
.rs-pop.show{display:flex}
#rs-pop-ex{left:8px}#rs-pop-more{right:8px}
.rs-pop>button{text-align:right;border-color:transparent!important}
#rs-pop-more #kksvbar{position:static!important;display:flex!important;flex-wrap:wrap;gap:4px;max-width:none!important;width:auto!important;opacity:1!important;pointer-events:auto!important;background:transparent!important;border:0!important;padding:4px!important;transform:none!important;max-height:none!important}
#rs-pop-more a{color:#8a8a92;font-size:12px;padding:8px;text-align:right}
#rs-modes{position:fixed;left:0;right:0;top:calc(48px + env(safe-area-inset-top));height:44px;display:flex;align-items:stretch;z-index:79;background:#050506d9;border-bottom:1px solid rgba(255,255,255,.08)}
#rs-modes button{flex:1;border:0!important;border-radius:0!important;min-height:44px;display:flex;align-items:center;justify-content:center;gap:5px;font-size:11px;color:#8a8a92!important;padding:0 4px}
#rs-modes button svg{width:18px;height:18px}#rs-modes button span{white-space:nowrap}
#rs-modes button.on{background:transparent!important;color:#fff!important;border:0!important;box-shadow:inset 0 -2px 0 #fff}
#rs-modes button.all{flex:none;width:46px;border-inline-end:1px solid rgba(255,255,255,.1)!important}
#rs-sug{position:fixed;top:calc(96px + env(safe-area-inset-top));left:12px;right:12px;display:none;align-items:center;justify-content:space-between;gap:8px;background:#0d0d0f;border:1px solid rgba(255,255,255,.2);border-radius:12px;padding:8px 12px;z-index:85;font-size:12.5px}
#rs-sug.show{display:flex}#rs-sug button{min-height:32px!important;font-size:12px}
#rs-srch{grid-column:1/-1;width:100%;margin-bottom:8px;background:#141416;color:#e9e9ec;border:1px solid rgba(255,255,255,.14);border-radius:8px;padding:10px;font-size:14px}
#rs-grid h4{grid-column:1/-1;margin:6px 0 0;font-size:11px;font-weight:500;color:#8a8a92}
#rs-tabs{position:fixed;left:0;right:0;bottom:0;height:calc(58px + env(safe-area-inset-bottom));padding-bottom:env(safe-area-inset-bottom);display:flex;z-index:80;background:#050506;border-top:1px solid rgba(255,255,255,.1)}
#rs-tabs button{flex:1;border:0!important;border-radius:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-size:10px;padding:0;min-height:58px;color:#8a8a92!important}
#rs-tabs button.on{color:#fff!important;box-shadow:inset 0 2px 0 #fff}
#rs-sheet{position:fixed;left:0;right:0;bottom:calc(58px + env(safe-area-inset-bottom));height:44px;z-index:70;background:#0b0b0d;border-top:1px solid rgba(255,255,255,.14);border-radius:16px 16px 0 0;display:flex;flex-direction:column;transition:height .22s ease;touch-action:none}
#rs-sheet.drag{transition:none}
#rs-grab{flex:none;height:44px;display:flex;align-items:center;justify-content:space-between;padding:0 14px;position:relative;cursor:grab}
#rs-grab:before{content:"";position:absolute;top:7px;left:50%;width:38px;height:4px;margin-left:-19px;border-radius:2px;background:rgba(255,255,255,.28)}
#rs-title{font-size:13px;color:#cfcfd4;padding-top:6px}
#rs-chev{width:32px;min-height:30px!important;padding:0!important;border:0!important;margin-top:6px}
#rs-body{flex:1;overflow:auto;padding:4px 12px 14px;touch-action:pan-y;-webkit-overflow-scrolling:touch}
#rs-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:10px}
#rs-grid button{min-height:42px;font-size:12.5px;line-height:1.2}
#rs-grid button.on{background:#e9e9ec!important;color:#050506!important;border-color:#e9e9ec}
#rs-extra>*{margin-bottom:10px}
#rs-roombox{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}#rs-extra label{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:6px 0;font-size:12.5px;color:#a8a8b0;border-bottom:1px solid rgba(255,255,255,.07)}
#rs-extra input,#rs-extra select{background:#141416;color:#e9e9ec;border:1px solid rgba(255,255,255,.14);border-radius:8px;padding:8px;font-size:14px;width:90px;min-height:38px}
#rs-live>*{position:static!important;display:none!important;width:auto!important;max-width:none!important;max-height:none!important;overflow:visible!important;opacity:1!important;pointer-events:auto!important;margin:0 0 10px!important;transform:none!important;background:#111114!important;border:1px solid rgba(255,255,255,.1)!important;border-radius:12px!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;z-index:auto!important;inset:auto!important}
#rs #rs-live>*:not(.rs-cur){display:none!important}
#rs #rs-live>.rs-cur{display:flex!important;flex-direction:column;max-height:100%!important;overflow:auto!important;-webkit-overflow-scrolling:touch;touch-action:pan-y}
#rs-live .ku-h{display:none!important}
#rs-live button,#rs-live select,#rs-view button,#rs-extra button{background:transparent!important;color:#e9e9ec!important;border:1px solid rgba(255,255,255,.16)!important;border-radius:8px!important;box-shadow:none!important;background-image:none!important}
#rs-live button.on,#rs-view button.on,#rs-live button.ac{background:#e9e9ec!important;color:#050506!important;border-color:#e9e9ec!important}
#rs-live select,#rs-live input:not([type=range]):not([type=checkbox]){background:#141416!important;color:#e9e9ec!important;border:1px solid rgba(255,255,255,.16)!important;border-radius:8px!important}
#rs-live input[type=range],#rs-extra input[type=range]{accent-color:#e9e9ec}
#rs-live button{min-height:38px}
#rs-tabs button.on{background:transparent!important;color:#fff!important;border:0!important}
#rs-top button,#rs-sheet button{background-image:none}
#rs-live input[type=range]{width:100%;min-height:30px}
#rs-live #tlbar{bottom:auto!important}
#rs-view{display:none;margin-bottom:10px}#rs-pop-more button,#rs-pop-ex button{background:transparent!important}
#rs-view #vwbar{position:static!important;display:flex!important;background:transparent!important;border:0!important;padding:0!important;gap:6px;flex-wrap:wrap}
#rs-view #vwbar button{flex:1;min-height:40px;font-size:13px!important;border-radius:8px!important}
#rs-fab{flex:none;margin-inline-start:auto;margin-inline-end:6px;height:32px;min-width:32px;margin-top:8px;padding:0 12px!important;border-radius:16px!important;background:#0e2a30!important;color:#7fe3f5!important;border:1px solid #35c7e8!important;font-size:12.5px;font-weight:600;display:flex;align-items:center;gap:5px;box-shadow:none}
#rs-fab svg{width:16px;height:16px}
#rs-srch,#rs-sheet input[type=search]{color:#f4f4f6!important;-webkit-text-fill-color:#f4f4f6!important;opacity:1!important;font-size:15px!important;background:#16161a!important;border:1px solid rgba(255,255,255,.28)!important}
#rs-srch::placeholder{color:#a9a9b3!important;-webkit-text-fill-color:#a9a9b3!important;opacity:1}
#kksvtoast{top:auto!important;bottom:calc(150px + env(safe-area-inset-bottom))!important;z-index:2147482000!important}
#ku-set{z-index:95!important}
/* ===== v2.1 visual language ===== */
html,body{background:#0B0C0E!important}
/* The neutral palette sits on :root, not on #rs. md-ui moves #rs-modes out of #rs into #ui-scale
   (UI_CHROME), and everything that left #rs lost the palette with it: the active tab fell back to the
   accent pair on :root and drew accent text on an accent fill, and the "all tools" button drew on
   nothing at all. One palette on :root reaches every node wherever the shell puts it.
   The accent is deliberately NOT declared here: :root owns --ac and derives --ac2 from it as a tint
   (md-skin), so an on-state is always a wash of the same colour as its text, never a solid block of it. */
:root{--ln:rgba(255,255,255,.08);--s1:#0B0C0E;--s2:#141518;--s3:#1b1c21;--tx:#e8e9ec;--mu:#8b8d96}
#rs button{border-radius:16px;border:1px solid var(--ln);background:var(--s3);color:var(--tx);min-height:44px;font-size:12.5px;font-weight:400;transition:background .15s,transform .12s,border-color .15s,color .15s;-webkit-tap-highlight-color:transparent}
#rs button:hover{background:#23242a}
#rs button:active{transform:scale(.96);background:#2a2b32}
#rs-top{background:rgba(11,12,14,.78);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-bottom:1px solid var(--ln)}
#rs-top button.i{background:transparent;border-color:transparent;width:44px;height:44px;min-height:44px;flex:0 0 44px;border-radius:14px;color:var(--mu)}
#rs-top button.i:active{background:var(--s3);color:var(--tx)}
#rs-top button.ex{position:relative;flex:0 0 auto;background:var(--ac2)!important;border:1px solid color-mix(in srgb,var(--ac) 45%,transparent)!important;color:var(--ac)!important;border-radius:16px;min-height:36px;padding:0 12px;font-weight:600}
/* the export pill keeps its 36 px look but not its 36 px finger: the hit area is a 44 px box around it */
#rs-top button.ex:after{content:'';position:absolute;left:50%;top:50%;width:44px;height:44px;transform:translate(-50%,-50%)}
#rs-name{color:var(--tx);font-weight:500;font-size:14px}
#rs-modes{background:rgba(11,12,14,.78);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-bottom:1px solid var(--ln);padding:4px 8px;gap:4px;height:calc(52px)}
#rs-modes button{border-radius:14px!important;min-height:44px;background:transparent!important;color:var(--mu)!important;box-shadow:none!important;border:0!important;font-size:11.5px}
#rs-modes button.on{background:var(--ac2)!important;color:var(--ac)!important;box-shadow:none!important}
#rs-modes button.all{width:44px;border-inline-end:0!important;background:var(--s3)!important;color:var(--tx)!important}
#rs-modes button.all.on{background:var(--ac2)!important;color:var(--ac)!important}
#rs-sheet{background:var(--s2);border:1px solid var(--ln);border-bottom:0;border-radius:24px 24px 0 0;box-shadow:0 -10px 40px rgba(0,0,0,.55),0 -2px 10px rgba(0,0,0,.4);transition:height .42s cubic-bezier(.34,1.3,.5,1);touch-action:auto}
#rs-grab{touch-action:none}
#rs-body,#rs-body *{touch-action:pan-y!important}
#rs-body input[type=range]{touch-action:pan-x!important}
#rs-sheet.drag{transition:none}
#rs-grab:before{background:rgba(255,255,255,.22);width:36px;margin-left:-18px;top:8px}
#rs-title{font-size:12px;color:var(--mu);letter-spacing:.6px}
#rs-chev{background:transparent!important;border:0!important;color:var(--mu)}
#rs-fab{background:var(--ac)!important;color:#04141a!important;border:0!important;border-radius:18px!important;height:36px;min-height:36px!important;padding:0 16px!important;font-weight:600;box-shadow:none}
#rs-fab:active{transform:scale(.94)}
#rs-toast{position:fixed;left:8px;right:8px;width:fit-content;max-width:calc(100% - 16px);margin:0 auto;transform:translateY(10px);bottom:calc(150px + env(safe-area-inset-bottom));background:rgba(20,21,24,.96);border:1px solid rgba(76,201,240,.4);color:#e8e9ec;padding:10px 16px;border-radius:16px;font-size:12.5px;z-index:120;opacity:0;pointer-events:none;transition:opacity .2s,transform .2s;box-shadow:0 10px 30px rgba(0,0,0,.5)}#rs-toast.show{opacity:1;transform:translateY(0)}
#rs-body{scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.25) transparent}
#rs-body::-webkit-scrollbar{width:4px}#rs-body::-webkit-scrollbar-thumb{background:rgba(255,255,255,.25);border-radius:2px}
#rs-sheet[data-s="0"]:after{display:none}
#rs-sheet:after{content:'';position:absolute;left:0;right:0;bottom:0;height:34px;background:linear-gradient(transparent,#141518);pointer-events:none;border-radius:0}
#rs-body.sw{animation:rsfade .26s ease both}
@keyframes rsfade{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
#rs-body{padding:6px 16px calc(34px + env(safe-area-inset-bottom))}
#rs-grid{gap:10px;margin-bottom:14px}
#rs-grid h4{font-size:10.5px;font-weight:500;letter-spacing:1.4px;text-transform:uppercase;color:var(--mu);margin:8px 2px 0}
#rs-grid button{min-height:68px;flex-direction:column;display:flex;align-items:center;justify-content:center;gap:6px;padding:10px 6px;border-radius:18px;font-size:11.5px;color:#c9cad0;background:var(--s3)}
#rs-grid button svg{width:22px;height:22px;color:var(--mu);transition:color .15s}
#rs-grid button:active svg{color:var(--ac)}
#rs-grid button.on{background:var(--ac2)!important;color:var(--ac)!important;border-color:color-mix(in srgb,var(--ac) 45%,transparent)}
#rs-tabs{background:rgba(11,12,14,.9);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-top:1px solid var(--ln);padding:6px 6px 0;gap:4px}
#rs-tabs button{border-radius:16px!important;background:transparent!important;border:0!important;color:var(--mu)!important;font-size:10.5px;min-height:50px;box-shadow:none!important}
#rs-tabs button.on{background:var(--ac2)!important;color:var(--ac)!important;box-shadow:none!important}
#rs-tabs button:active{transform:scale(.94)}
#rs-srch,#rs-sheet input[type=search]{border-radius:16px!important;min-height:46px;padding:0 16px!important;background:var(--s3)!important;border:1px solid var(--ln)!important}
#rs-live>*{background:var(--s3)!important;border:1px solid var(--ln)!important;border-radius:20px!important;padding:14px!important}
#rs-live button,#rs-live select,#rs-view button,#rs-extra button{background:#202127!important;border:1px solid var(--ln)!important;border-radius:14px!important;min-height:44px;color:var(--tx)!important}
#rs-live button:active,#rs-view button:active{background:#2b2c34!important}
#rs-live button.on,#rs-view button.on,#rs-live button.ac{background:var(--ac2)!important;color:var(--ac)!important;border-color:color-mix(in srgb,var(--ac) 45%,transparent)!important}
#rs-live select,#rs-live input:not([type=range]):not([type=checkbox]),#rs-extra input,#rs-extra select{background:var(--s1)!important;border:1px solid var(--ln)!important;border-radius:14px!important;min-height:44px}
#rs-live input[type=range],#rs-extra input[type=range]{accent-color:var(--ac)}
.rs-pop{background:var(--s2);border:1px solid var(--ln);border-radius:20px;padding:8px;box-shadow:0 14px 40px rgba(0,0,0,.6);animation:rsfade .2s ease both}
.rs-pop>button{background:transparent!important;border-radius:14px!important}
#rs-sug{background:var(--s2);border:1px solid rgba(76,201,240,.35);border-radius:18px;box-shadow:0 10px 30px rgba(0,0,0,.55);padding:8px 12px}
#rs-sug button{border-radius:14px;min-height:36px!important;background:var(--ac2)!important;color:var(--ac)!important;border-color:color-mix(in srgb,var(--ac) 35%,transparent)!important}
#rs-extra label{border-bottom:1px solid var(--ln);color:#a6a8b0}

`;

/* font: IBM Plex Sans Arabic, self-hosted */
(()=>{const k='plex',fam='IBM Plex Sans Arabic',ws=['400','600','700'],per=true;
 const UR={arabic:'U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0897-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC',latin:'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'};
 let c='';(per?ws:['400']).forEach(w=>['arabic','latin'].forEach(sc=>{c+=`@font-face{font-family:'${fam}';font-style:normal;font-weight:${per?w:ws[0]};font-display:swap;src:url(fonts/${k}-${sc}-${per?w:'400'}.woff2) format('woff2');unicode-range:${UR[sc]}}\n`}));
 c+=`#rs,#rs *,#rs-live *{font-family:'${fam}',system-ui,sans-serif!important;letter-spacing:0!important}#rs{line-height:1.6;font-weight:400}#rs button{font-size:12px;line-height:1.5}#rs-grid button{font-size:11px}#rs-tabs button{font-size:10px}#rs-modes button{font-size:11px}#rs-fab,#rs-top button.ex{font-weight:600}#rs-name{font-weight:600;font-size:13.5px}#rs-grid h4{letter-spacing:0!important;text-transform:none;font-size:10.5px}#rs-live{font-size:12.5px}\n`;
 const st=document.createElement('style');st.id='rs-font';st.textContent=c;document.head.appendChild(st);
 const l=document.createElement('link');l.rel='preload';l.as='font';l.type='font/woff2';l.crossOrigin='';l.href=`fonts/${k}-arabic-${per?'400':'400'}.woff2`;document.head.appendChild(l);window.rsFont=k})();
const R=$('div','rs',document.body);
const top=$('div','rs-top',R);
const bBack=$('button',null,top,IC.back);bBack.className='i';bBack.title='رجوع';bBack.onclick=()=>{try{location.href='./'}catch(e){}};
const nm=$('div','rs-name',top);nm.textContent=(document.title||'الغرفة').split('·')[0].trim();
const bUndo=$('button',null,top,IC.undo);bUndo.className='i';const bRedo=$('button',null,top,IC.redo);bRedo.className='i';
const bMore=$('button',null,top,IC.more);bMore.className='i';const bEx=$('button',null,top,'تصدير');bEx.className='ex';
bUndo.onclick=()=>{popClose();const b=K.find('↶');b&&b.click()};bRedo.onclick=()=>{popClose();const b=K.find('↷');b&&b.click()};
const popEx=$('div','rs-pop-ex',R);popEx.className='rs-pop';const popMore=$('div','rs-pop-more',R);popMore.className='rs-pop';
function popClose(){popEx.classList.remove('show');popMore.classList.remove('show')}
bEx.onclick=()=>{const w=popEx.classList.contains('show');popClose();if(!w)popEx.classList.add('show')};
bMore.onclick=()=>{const w=popMore.classList.contains('show');popClose();if(!w)popMore.classList.add('show')};
EXPORT.forEach(t=>{const b=$('button',null,popEx,t[0]);b.onclick=()=>{popClose();runT(t[1])}});
const bOpen=$('button',null,popMore,'فتح ملف');bOpen.onclick=()=>{popClose();runT('#bl')};
const bSet=$('button',null,popMore,'الإعدادات واللغة');bSet.onclick=()=>{popClose();if(window.kuApi&&kuApi.openSet)return kuApi.openSet();const g=document.querySelector('#ku-top>button');g&&g.click()};
const sheet=$('div','rs-sheet',R);const grab=$('div','rs-grab',sheet);const title=$('div','rs-title',grab);const chev=$('button','rs-chev',grab,IC.up);
const fab=$('button','rs-fab',grab);grab.insertBefore(fab,chev);
const body=$('div','rs-body',sheet);const grid=$('div','rs-grid',body);const extra=$('div','rs-extra',body);const roomBox=$('div','rs-roombox',extra);roomBox.style.display='none';const vw=$('div','rs-view',body);const live=$('div','rs-live',body);
const tabs=$('div','rs-tabs',R);const modesEl=$('div','rs-modes',R);const sug=$('div','rs-sug',R);
let cur=null,state=0,curMode=null,toolIdx={},stM={};try{const m=JSON.parse(localStorage.getItem('rs_modes')||'{}');toolIdx=m.t||{};stM=m.s||{}}catch(e){}
const saveM=()=>{try{localStorage.setItem('rs_modes',JSON.stringify({t:toolIdx,s:stM,m:curMode&&curMode.k}))}catch(e){}};
const H=()=>{const mx=Math.round(innerHeight*.27),c=44+body.scrollHeight-(body.clientHeight>0&&state===0?0:0);return [44,Math.max(150,Math.min(mx,44+(body.firstElementChild?body.scrollHeight:60)+6)),innerHeight-58-96-8]};
let aoT=0;function autoOpen(){setTimeout(()=>{const t=cur;if(!t||t.all||t.room||t.edit||!t.items||t.items.length!==1||state<1||Date.now()-aoT<900||live.querySelector('.rs-cur'))return;aoT=Date.now();const b=grid.querySelector('button');if(b){b.click();setTimeout(()=>{if(state===1)setState(1)},250)}},120)}
function setState(s,anim){state=Math.max(0,Math.min(2,s));let hh=H()[state];// in edit mode the bar sits on top of the sheet, so the sheet gives it the room the bar actually
 // needs: the old fixed 278 left the bevel row (now two lines) clipped off the top of the screen
 if(window.__edOn&&state>0){const be=document.getElementById('ed-bar');const bh=be?Math.max(211,be.scrollHeight||0):211;hh=Math.min(hh,innerHeight-bh-72)}try{document.documentElement.style.setProperty('--rsH',(58+hh+8)+'px')}catch(_){}sheet.dataset.s=state;if(state>0)autoOpen();sheet.classList.remove('drag');sheet.style.height=hh+'px';chev.innerHTML=state>0?IC.down:IC.up}
function closeCards(){[...live.children].forEach(e=>{const open=e.classList.contains('rs-cur')||e.classList.contains('show')||e.style.display!=='none';if(!open)return;const x=e.querySelector('.ku-h button');if(x)try{x.click()}catch(_){}e.classList.remove('show');e.style.display='none';e.classList.remove('rs-cur');if(typeof seen!=='undefined')seen.delete(e)})}
function hideCards(){[...live.children].forEach(e=>e.classList.remove('rs-cur'))}
let want=0;
function runT(target){want=Date.now();K.close();closeCards();const A=window.kkAct&&window.kkAct[target];if(A){try{A();return}catch(e){console.error('rs: act failed '+target,e)}}const b=K.find(target);if(b)b.click();else{console.error('rs: missing '+target);try{toast('مش لاقي الأداة دي: '+target)}catch(e){console.log('rs: missing '+target)}}}
const LBL=['🏺 واقعي','🚗 عربيات','🚘 ركّب في عربية','🧣 قماش','🎯*','🧰 أدوات','🔷 مودلينج+','🧱 خامة فيس','⭐ نجوم*','⚙ أداء','🎞 حركة','🛤 مسار','📈 سرعة','💥 كسر','~تايم لاين','🎥 كاميرا حرة','📦 GLB','📦 OBJ','📦 STL','📦 GLTF','📦 PLY','📦 USDZ'];
function wireLbl(){LBL.forEach(l=>{const A=window.kkAct;if(!A||A[l])return;const b=K.find(l);if(b&&typeof b.onclick==='function')A[l]=function(){return b.onclick.apply(b,arguments)}})}
wireLbl();setTimeout(wireLbl,0);setTimeout(wireLbl,1200);window.addEventListener('load',wireLbl);
function toolBtn(t,i,mode){const b=$('button',null,tabs,t.i+'<span>'+t.n+'</span>');b.onclick=()=>{popClose();if(cur===t&&state>0){setState(0);return}toolIdx[mode.k]=i;renderTab(t);setState(Math.max(state,1));saveM()}}
const IL=[[/قياس/,'<rect x="3" y="8.5" width="18" height="7" rx="2"/><path d="M7 8.5v3M11 8.5v2M15 8.5v3M19 8.5v2"/>'],[/شخصية|ركّب/,'<circle cx="12" cy="8" r="3.2"/><path d="M5.5 20c.6-3.8 3.2-6 6.5-6s5.9 2.2 6.5 6"/>'],[/إضافة|مجسم|\+/,'<path d="M12 5v14M5 12h14"/>'],[/واقعي/,'<path d="M7 4h10l-1 5a4 4 0 0 1-8 0zM12 13v7M9 20h6"/>'],[/عربي/,'<path d="M4 15v-3l2-4h12l2 4v3zM7 18v-3M17 18v-3"/><circle cx="8" cy="13" r=".6"/><circle cx="16" cy="13" r=".6"/>'],[/استيراد/,'<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19h14"/>'],[/مصابيح|إضاءة|توهج/,'<path d="M9.5 17.5h5M10.5 20.5h3M12 3.5a5.5 5.5 0 0 0-3.3 9.9c.5.4.8 1 .9 1.6h4.8c.1-.6.4-1.2.9-1.6A5.5 5.5 0 0 0 12 3.5z"/>'],[/قماش/,'<path d="M4 7c3-2 5 2 8 0s5 2 8 0v10c-3 2-5-2-8 0s-5-2-8 0z"/>'],[/غطّي/,'<rect x="5" y="5" width="14" height="14" rx="4"/><path d="M9 12l2 2 4-4"/>'],[/طبقات/,'<path d="M12 4 4 8.5 12 13l8-4.5zM4 12.5l8 4.5 8-4.5M4 16.5l8 4.5 8-4.5"/>'],[/أدوات/,'<circle cx="12" cy="12" r="3"/><path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3"/>'],[/لف/,'<path d="M19 8a7.5 7.5 0 1 0 1.5 5M19 3.5V8h-4.5"/>'],[/كبّر/,'<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.2-4.2M11 8.5v5M8.5 11h5"/>'],[/صغّر/,'<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.2-4.2M8.5 11h5"/>'],[/لون|خامة|خامات/,'<path d="M12 3.5c4.5 4.5 6.5 7.2 6.5 10a6.5 6.5 0 0 1-13 0c0-2.8 2-5.5 6.5-10z"/>'],[/رجوع|أصل/,'<path d="M4.6 10.4A7.6 7.6 0 1 1 6.3 17.2"/><path d="M4.2 5.4v5h5"/>'],[/حذف/,'<path d="M5 7h14M9.5 7V4.5h5V7M7 7l.8 12.5h8.4L17 7"/>'],[/مودلينج|فيس|الفيسات/,'<path d="M12 3.5 19.5 8v8L12 20.5 4.5 16V8zM12 12 4.5 8M12 12l7.5-4M12 12v8.5"/>'],[/مكعب شبكة/,'<path d="M12 3.5 19.5 8v8L12 20.5 4.5 16V8zM12 12 4.5 8M12 12l7.5-4M12 12v8.5M8 6.2v8.6M16 6.2v8.6"/>'],[/شبكة|مستوى/,'<rect x="3.5" y="5" width="17" height="14" rx="1.5"/><path d="M3.5 10h17M3.5 14h17M9 5v14M15 5v14"/>'],[/دايرة/,'<circle cx="12" cy="12" r="8"/>'],[/أيقو/,'<path d="M12 4 20 8.5v7L12 20 4 15.5v-7z"/><path d="M4 8.5 12 13l8-4.5M12 13v7"/>'],[/مخروط/,'<path d="M12 4 20 19H4z"/><ellipse cx="12" cy="19" rx="8" ry="2"/>'],[/طارة/,'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>'],[/مكعب/,'<path d="M12 3.5 19.5 8v8L12 20.5 4.5 16V8zM12 12 4.5 8M12 12l7.5-4M12 12v8.5"/>'],[/كورة/,'<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c3 2.5 3 13.5 0 16M12 4c-3 2.5-3 13.5 0 16"/>'],[/أسطوانة/,'<ellipse cx="12" cy="6.5" rx="6" ry="2.5"/><path d="M6 6.5v11c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5v-11"/>'],[/منشور/,'<path d="M12 4 20 19H4z"/><path d="M12 4v15" opacity=".5"/>'],[/صور|وجوه/,'<rect x="4" y="5.5" width="16" height="13" rx="3.5"/><circle cx="9" cy="10.5" r="1.5"/><path d="M5 17l5-4.5 3 3 2-2 4 3.5"/>'],[/منظور|غرفة|الغرفة/,'<path d="M3.5 9.5 12 4l8.5 5.5V20h-17z"/><path d="M9.5 20v-6h5v6"/>'],[/بيئة|نجوم|سماء/,'<path d="M12 4.5l1.6 4.4 4.4 1.6-4.4 1.6L12 16.5l-1.6-4.4L6 10.5l4.4-1.6z"/>'],[/جودة|أداء/,'<path d="M5 17a7 7 0 1 1 14 0M12 17l3.5-5"/>'],[/^حركة$/,'<rect x="4" y="5" width="16" height="14" rx="3.5"/><path d="M10.5 9.5v5l4-2.5z"/>'],[/مسار/,'<circle cx="6" cy="17.5" r="2"/><circle cx="18" cy="6.5" r="2"/><path d="M8 17.5c6 0 2-11 8-11"/>'],[/سرعة/,'<path d="M5 17a7 7 0 1 1 14 0"/><path d="M12 17l3-4.5"/>'],[/كسر/,'<path d="M12 3.5v5M12 15.5v5M3.5 12h5M15.5 12h5M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3"/>'],[/تايم|الزمن/,'<path d="M4 7h9M4 12h14M4 17h7"/><circle cx="16" cy="7" r="1.6"/><circle cx="9" cy="17" r="1.6"/>'],[/GLB$/,'<path d="M12 3.5 19 7.5v9l-7 4-7-4v-9z"/><path d="M5 7.5l7 4 7-4M12 11.5v9"/>'],[/حركة|سرعة|مسار|تايم|كسر/,'<path d="M4 12h3l2.5-6 4 12 2.5-6h4"/>'],[/كاميرا/,'<rect x="3.5" y="7" width="12" height="10" rx="3"/><path d="M15.5 11l5-3v8l-5-3"/>'],[/صورة/,'<rect x="4" y="6" width="16" height="12" rx="3.5"/><circle cx="12" cy="12" r="2.8"/>'],[/فيديو/,'<rect x="3.5" y="6.5" width="17" height="11" rx="3.5"/><path d="M10.5 9.8v4.4l3.6-2.2z"/>'],[/حفظ|ملف|فتح/,'<path d="M6 3.5h8l4 4V20.5H6zM14 3.5v4h4"/>'],[/الإعدادات/,'<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.5M12 18v2.5M3.5 12H6M18 12h2.5M6 6l1.8 1.8M16.2 16.2 18 18M18 6l-1.8 1.8M7.8 16.2 6 18"/>']];
const iconOf=l=>{const m=IL.find(x=>x[0].test(l));return S(m?m[1]:'<rect x="5" y="5" width="14" height="14" rx="5"/>')};
const REQSEL=new Set(['كسر','قماش','غطّي المحدد','محرر الفيسات','لف شمال','لف يمين','كبّر','صغّر','لون','حذف']);
let toastT=0;function toast(m){window.rsToast=toast;let t=document.getElementById('rs-toast');if(!t){t=$('div','rs-toast',R)}t.textContent=m;t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('show'),2600)}
window.alert=m=>toast(String(m));
const XOBLOCK=new Set(['مجسم جديد','واقعي','عربيات','استيراد GLB','مصابيح','شخصية','ركّب في عربية','قماش','غطّي المحدد','طبقات','أدوات']);
function itemBtn(p,l,tg,mk){const b=$('button',null,p,iconOf(l)+'<span>'+l+'</span>');b.onclick=()=>{if(tg.indexOf('شكل:')===0){const c=document.getElementById('cat'),a=document.getElementById('add');if(!c||!a){toast('مش لاقي قايمة الأشكال');return}if(window.getOutside&&window.getOutside()){toast('الوش الخارجي مفتوح — اقفله الأول عشان تضيف حاجات جوه');return}if(window.botApi)window.botApi.set(tg.slice(4));else c.value=tg.slice(4);const A=window.kkAct&&window.kkAct['#add'];if(A)A();else a.click();setState(0);return}if(REQSEL.has(l)&&!selected()){toast('اختار مجسم من المشهد الأول');return}
 if(window.getOutside&&window.getOutside()&&XOBLOCK.has(l)){toast('الوش الخارجي مفتوح — اقفله الأول عشان تضيف حاجات جوه');return}runT(tg);if(state<1)setState(1);if(mk&&curMode&&mk!==curMode.k)suggest(mk)};return b}
const HIDD={};
function showOnly(panel){['rs-grid','rs-extra','rs-view'].forEach(i=>{const x=document.getElementById(i);if(!x)return;
 if(panel){if(HIDD[i]===undefined)HIDD[i]=x.style.display;x.style.display='none'}
 else if(HIDD[i]!==undefined){x.style.display=HIDD[i];delete HIDD[i]}})}
function renderTab(t){cur=t;title.textContent=t.n;try{if(window.openPanel)window.openPanel(null);[...live.children].forEach(c=>c.classList.remove('rs-cur'));showOnly(false)}catch(_){}grid.innerHTML='';grid.classList.remove('dense');body.classList.remove('sw');void body.offsetWidth;body.classList.add('sw');
 if(t.all){const q=$('input','rs-srch',grid);q.placeholder='ابحث عن أداة';q.type='search';const box=$('div',null,grid);box.style.cssText='display:contents';
  const draw=f=>{[...grid.children].forEach(c=>{if(c!==q)c.remove()});
   MODES.forEach(m=>{const all=[];m.tools.forEach(tt=>{if(tt.edit){if(m.k==='create')EDIT.forEach(x=>all.push(x));return}tt.items.forEach(x=>all.push(x))});const its=all.filter(x=>!f||x[0].includes(f));if(!its.length)return;$('h4',null,grid,m.n);its.forEach(([l,tg])=>itemBtn(grid,l,tg,m.k))});
   if(!f||'فتح ملف'.includes(f)){$('h4',null,grid,'ملف');itemBtn(grid,'فتح ملف','#bl');const s=$('button',null,grid,iconOf('الإعدادات')+'<span>الإعدادات</span>');s.onclick=()=>{const g=document.querySelector('#ku-top>button');g&&g.click()}}};
  q.oninput=()=>draw(q.value.trim());draw('')}
 else{if(curMode)$('h4',null,grid,curMode.n+' · '+t.n);const items=t.items;
  const hasRoom=!!(window.getRoom&&window.getRoom());
  const its=t.room?(hasRoom?items.filter(x=>x[1]!=='#roomadd'):items.filter(x=>x[1]==='#roomadd')):items;
  its.forEach(([l,tg])=>itemBtn(grid,l,tg));
  {const bs=[...grid.querySelectorAll('button')];const dn=!!t.edit&&bs.length>6;grid.classList.toggle('dense',dn);
   if(dn)bs.forEach((b,i)=>b.classList.toggle('w2',i>=4))}}
 roomBox.style.display=t.room?'grid':'none';vw.style.display=t.view?'block':'none';
 [...tabs.children].forEach((b,i)=>b.classList.toggle('on',curMode&&curMode.tools[i]===t));hideCards();
 autoOpen()}
function setMode(m,keep){if(curMode===m&&keep)return;if(curMode)stM[curMode.k]=state;curMode=m;tabs.innerHTML='';m.tools.forEach((t,i)=>toolBtn(t,i,m));
 [...modesEl.children].forEach(b=>b.classList.toggle('on',b.dataset.k===m.k));
 const i=Math.min(toolIdx[m.k]||0,m.tools.length-1);renderTab(m.tools[i]);setState(stM[m.k]!=null?stM[m.k]:0);saveM();sug.classList.remove('show')}
const allB=$('button',null,modesEl,IC.all);allB.className='all';allB.title='كل الأدوات';allB.onclick=()=>{popClose();if(cur===ALLT&&state>0){setState(0);return}cur=ALLT;[...modesEl.children].forEach(b=>b.classList.remove('on'));allB.classList.add('on');renderTab(ALLT);setState(2)};
MODES.forEach(m=>{const b=$('button',null,modesEl,m.i+'<span>'+m.n+'</span>');b.dataset.k=m.k;b.onclick=()=>{popClose();allB.classList.remove('on');setMode(m,false)}});
let sugT=0;
/* eslint-disable no-unreachable -- suggest() is switched off on purpose: it returns before doing
   anything, and the body below is what it used to do. */
function suggest(k){return;const m=MODES.find(x=>x.k===k);if(!m||(curMode&&curMode.k===k))return;sug.innerHTML='<span>اقتراح: وضع '+m.n+'</span>';const go=$('button',null,sug,'روح');go.onclick=()=>{setMode(m,false)};const no=$('button',null,sug,'✕');no.onclick=()=>sug.classList.remove('show');sug.classList.add('show');clearTimeout(sugT);sugT=setTimeout(()=>sug.classList.remove('show'),7000)}
/* eslint-enable no-unreachable */
// room inputs are moved into #ku-room by md-ui a bit later: retry until they are in the room tab
(function room(){const r=document.getElementById('ku-room');if(r&&r.children.length){[...r.children].forEach(c=>roomBox.appendChild(c))}setTimeout(room,800)})();
// sheet drag (3 snap heights)
let dy=0,sy=0,sh=0,moved=0,pid=null,t0=0;
grab.onpointerdown=e=>{if(e.target.closest('#rs-fab'))return;pid=e.pointerId;sy=e.clientY;sh=sheet.getBoundingClientRect().height;moved=0;t0=Date.now();sheet.classList.add('drag');grab.setPointerCapture(pid)};
grab.onpointermove=e=>{if(pid==null)return;const d=sy-e.clientY;if(Math.abs(d)>4)moved=1;const h=H();sheet.style.height=Math.max(h[0],Math.min(h[2],sh+d))+'px'};
grab.onpointerup=e=>{if(pid==null)return;pid=null;sheet.classList.remove('drag');const h=H(),now=sheet.getBoundingClientRect().height;if(!moved){setState(state?0:1);return}
 const v=(sy-e.clientY)/Math.max(1,Date.now()-t0);let best=0,bd=1e9;h.forEach((x,i)=>{const d=Math.abs(x-now-v*120);if(d<bd){bd=d;best=i}});setState(best)};
chev.onclick=e=>{e.stopPropagation();setState(state?0:1)};
// primary action: changes with the phase
function selected(){try{return typeof sel!=='undefined'&&sel&&sel.parent?sel:null}catch(e){return null}}
let phase='';
let fabKey='';
function fabInfo(){const mk=curMode?curMode.k:'create',tk=cur?cur.k:'';
 if(phase==='done')return {l:'تم',i:IC.ok,a:()=>setState(0)};
 if(tk==='meas')return {l:'قياس جديد',i:IC.plus,a:()=>{const m=window.measApi;if(m){m.begin&&m.begin()}setState(0)}};
 if(mk==='look')return {l:phase==='edit'?'ظبّط الخامة':'ظبّط الخامة',i:IC.mat,a:()=>{const t=curMode.tools.find(x=>x.k==='mat');renderTab(t);setState(1);runT('#mtopen')}};
 if(mk==='anim')return tk==='out'?{l:'تصدير',i:IC.exp,a:()=>{popClose();popEx.classList.add('show')}}:{l:'معاينة',i:IC.cam,a:()=>{setState(1);runT('🎞 حركة')}};
 return {l:mk==='model'?'مجسم جديد':'عنصر جديد',i:IC.plus,a:()=>{setMode(MODES[0],false);renderTab(MODES[0].tools[0]);setState(1)}}}
function setFab(p){if(p)phase=p;const f=fabInfo(),k=phase+f.l;if(k===fabKey)return;fabKey=k;fab.innerHTML=f.i+'<span>'+f.l+'</span>';fabAct=f.a}
let fabAct=()=>{};
fab.onclick=e=>{e.stopPropagation();fabAct()};
// adoption of floating panels into the sheet
const SKIP=new Set(['rs','ku','top','bot','kksvtoast','kksvbar','vwbar','kk-tlg','ku-set','scanov','rs-vm','rs-prog','lkp','xout','xo-chip','edopen','ed-bar','ed-cnt']);
const seen=new WeakSet();
function adopt(){
 const v=document.getElementById('vwbar');if(v&&v.parentElement!==vw)vw.appendChild(v);
 const cand=[];[...document.body.children].forEach(e=>cand.push(e));
 const tl=document.getElementById('tlbar');if(tl&&tl.parentElement!==live)cand.push(tl);
 cand.forEach(e=>{if(!e.tagName||e.parentElement===live||SKIP.has(e.id)||e.closest('#rs'))return;if(['CANVAS','SCRIPT','STYLE','BUTTON','VIDEO','A','LINK'].includes(e.tagName))return;
  const cs=getComputedStyle(e);if(cs.display==='none'||(cs.position!=='fixed'&&e.id!=='tlbar'))return;
  const r=e.getBoundingClientRect();if(r.width>innerWidth*.95&&r.height>innerHeight*.8)return;if(!e.querySelector('button,input,select')&&e.id!=='tlbar')return;
  live.appendChild(e);[...e.children].slice(0,3).forEach(c=>{if(/اسحب من هنا/.test(c.textContent||'')&&(c.textContent||'').length<30)c.style.display='none'})});
 // newly visible card => swap content, open sheet
 [...live.children].forEach(e=>{const vis=e.classList.contains('panel')?e.classList.contains('show'):(e.classList.contains('show')||e.style.display!=='none');
  if(vis&&!e.classList.contains('rs-cur')&&(!seen.has(e)||(Date.now()-want<1800&&![...live.children].some(o=>o.classList.contains('rs-cur')))||![...live.children].some(o=>o!==e&&o.classList.contains('rs-cur')&&(o.classList.contains('show')||o.style.display!=='none')))){seen.add(e);[...live.children].forEach(o=>{if(o!==e)o.classList.remove('rs-cur')});e.classList.add('rs-cur');showOnly(true);if(state<1)setState(1);try{const need=e.scrollHeight||0;if(need&&state<2&&need+40>H()[1])setState(2)}catch(_){}const tx=(e.innerText||'').slice(0,400);const mm=MODES.find(m=>m.pat&&m.pat.test(tx)&&(!curMode||m.k!==curMode.k)&&m.k!=='create');if(mm)suggest(mm.k)}
  if(!vis){seen.delete(e);e.classList.remove('rs-cur')}});
 if(![...live.children].some(o=>o.classList.contains('rs-cur')))showOnly(false);
}

// run adopt before paint when a legacy panel is shown or added (no flash of the old floating panel)
(()=>{let busy=0;let mo;const run=()=>{if(busy)return;busy=1;try{adopt()}catch(e){}try{mo.takeRecords()}catch(e){}busy=0};
 mo=new MutationObserver(ms=>{let hit=0;for(const m of ms){const t=m.target;if(t===document.body){if(m.addedNodes.length)hit=1;continue}if(t.id&&t.id.indexOf('rs')===0)continue;if(t.parentElement===document.body||(t.parentElement&&t.parentElement.id==='rs-live')){if(t.id==='tlbar'||t.querySelector&&t.querySelector('button,input,select'))hit=1}}if(hit)run()});
 const watch=e=>{if(e.nodeType===1&&e.id!=='rs')mo.observe(e,{attributes:true,attributeFilter:['style','class']})};
 [...document.body.children].forEach(watch);
 new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(n=>{watch(n);}))).observe(document.body,{childList:true});
 mo.observe(document.body,{childList:true});
 const live2=document.getElementById('rs-live');if(live2)[...live2.children].forEach(watch),new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(watch))).observe(live2,{childList:true});
})();
let lastSel=null;
setInterval(()=>{try{adopt()}catch(e){}
 const s=selected();const live1=[...live.children].some(c=>c.classList.contains('rs-cur'));
 setFab(state===2&&live1?'done':s?'edit':'add');fab.style.display=(cur===ALLT&&state>0)?'none':'flex';
 
 // credits link
 const a=document.querySelector('body>a[href="credits.html"]');if(a&&a.parentElement!==popMore){a.style.cssText='';popMore.appendChild(a)}
 const kb=document.getElementById('kksvbar');if(kb&&kb.parentElement!==popMore)popMore.insertBefore(kb,popMore.firstChild);
},250);
(()=>{let k='create';try{k=JSON.parse(localStorage.getItem('rs_modes')||'{}').m||'create'}catch(e){}setMode(MODES.find(x=>x.k===k)||MODES[0],false)})();setFab('add');
addEventListener('resize',()=>setState(state));
// touching the scene collapses the sheet (drag the handle up to get height back)
{const cv=document.getElementById('c');if(cv)cv.addEventListener('pointerdown',()=>{if(state>0)setState(0)},{passive:true})}
// plain transparency instead of blur (v2 only)
{const st=document.createElement('style');st.textContent=`*,*::before,*::after{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}:root{--glass:rgba(14,15,18,.6)}#rs-top,#rs-modes{background:rgba(11,12,14,.78)!important}#rs-tabs{background:#0b0c0e!important}#rs-sheet{background:rgba(16,17,20,.76)!important;overflow:hidden}#rs-sheet:after{background:linear-gradient(transparent,rgba(16,17,20,.6))!important}#rs-tabs button:not(.on),#rs-modes button:not(.on):not(.all),#rs-top button:not(.on){color:#dcdee4!important}#rs-grid button:not(.on),#rs-title,#rs-grid h4,#rs-sheet h4,#rs-sheet label{color:#e6e8ec!important}#rs-live>*{background:rgba(30,31,37,.42)!important}#rs-grid button{background:rgba(255,255,255,.07)!important}#rs-live button,#rs-view button,#rs-extra button{background:rgba(255,255,255,.1)!important}#rs-tabs button,#rs-modes button{background:rgba(255,255,255,.05)}#rs-live .qxgrab{display:none!important}#rs-top,#rs-modes,#rs-tabs,#rs-sheet,#rs-live{text-shadow:0 1px 3px rgba(0,0,0,.75)}#rs-grid.dense{grid-template-columns:repeat(12,1fr);gap:6px;margin-bottom:8px}#rs-grid.dense button{grid-column:span 3;min-height:46px;flex-direction:row;gap:5px;padding:6px 6px;border-radius:14px;font-size:11px;white-space:nowrap}#rs-grid.dense button.w2{grid-column:span 4}#rs-grid.dense button svg{width:17px;height:17px;flex:0 0 17px}`;document.head.appendChild(st)}
/* A control that has been used goes away and the model comes back. The operation says when it landed
   (md-edit calls this from its history commit), and only a press that started on a control counts - a
   drag on the mesh itself must not close anything. Edit mode is left alone: the mesh stays editable. */
window.__edOpDone=function(){
 try{if(window.edApi&&edApi.leaveTool){edApi.leaveTool();return}}catch(e){}
 const be=document.getElementById('ed-bar');if(be)be.style.display='none';
 try{setState(0)}catch(e){}
};
window.rsShell={setState,renderTab,MODES,setMode,live,suggest,toast};window.rsToast=toast;
{const m=document.createElement('script');m.src='models-data/md-meas.js?v='+(window.KKV||Date.now());document.body.appendChild(m)}
{const m=document.createElement('script');m.src='models-data/md-cache.js?v='+(window.KKV||Date.now());document.body.appendChild(m)}
{const m=document.createElement('script');m.src='models-data/md-vmode.js?v='+(window.KKV||Date.now());document.body.appendChild(m)}
{const m=document.createElement('script');m.src='models-data/md-nav.js?v='+(window.KKV||Date.now());document.body.appendChild(m)}
{const m=document.createElement('script');m.src='models-data/md-pie.js?v='+(window.KKV||Date.now());document.body.appendChild(m)}
{const m=document.createElement('script');m.src='models-data/md-gizmo.js?v='+(window.KKV||Date.now());document.body.appendChild(m)}
{const m=document.createElement('script');m.src='models-data/md-edit.js?v='+(window.KKV||Date.now());document.body.appendChild(m)}
// the tool library window reads its mode list and its runner from here, and both live in this file's
// scope: published under the names it asks for, from inside it. Appending them after the closing
// brace left them outside the closure, where the try/catch swallowed the ReferenceError and the
// window got undefined - measured, window.kkModes was undefined until this moved inside.
try{window.kkModes=MODES;window.kkRunT=runT}catch(e){}
})();

