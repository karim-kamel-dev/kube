// 🎨 المرحلة 1 من الواجهة الجديدة (Clean Glass HUD): ألوان موحدة + شريط علوي نحيف + تابات سفلية بأيقونات خطية. تغيير شكل بس، مفيش وظيفة اتغيرت. محلي
(function(){
if(document.getElementById('kk-skin'))return;
const ICON={
 add:'<svg viewBox="0 0 24 24"><path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z"/><path d="M12 12v9M4 7.5 12 12l8-4.5"/></svg>',
 edit:'<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9a2.1 2.1 0 0 0-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/></svg>',
 anim:'<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 9h18M3 15h18M8 5v14M16 5v14"/></svg>',
 more:'<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
 undo:'<svg viewBox="0 0 24 24"><path d="M9 7 4 12l5 5"/><path d="M4 12h10a6 6 0 0 1 0 12h-2" transform="translate(0 -5)"/></svg>',
 redo:'<svg viewBox="0 0 24 24"><path d="m15 7 5 5-5 5"/><path d="M20 12H10a6 6 0 0 0 0 12h2" transform="translate(0 -5)"/></svg>',
 gear:'<svg viewBox="0 0 24 24"><path d="M4 7h8M18 7h2M4 12h2M12 12h8M4 17h8M18 17h2"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="15" cy="17" r="2"/></svg>',
 rec:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.2" fill="currentColor" stroke="none"/></svg>'};
const st=document.createElement('style');st.id='kk-skin';
st.textContent=`
:root{--bg:#12151A;--card:#1B2028;--raised:#242B36;--glass:rgba(18,21,26,.82);--line:rgba(255,255,255,.08);--tx:#F1F5F9;--tx2:#94A3B8;--accent:#38BDF8;--amber:#F59E0B;--play:#22C55E;--danger:#EF4444;
 --ac:#38BDF8;--ac2:color-mix(in srgb,var(--ac) 18%,transparent);--acbg:#38BDF8;--sat:env(safe-area-inset-top,0px);--sab:env(safe-area-inset-bottom,0px)}
body{background:var(--bg);color:var(--tx);font-variant-numeric:tabular-nums}
input,select,textarea,.panel,#ku{font-variant-numeric:tabular-nums}
button,select,input{background:var(--card);color:var(--tx);border:1px solid var(--line);border-radius:10px}
button:hover,select:hover{background:var(--raised)}
button.on{background:var(--accent)!important;color:#06121D!important;border-color:transparent}
.panel{background:var(--glass)!important;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);border:1px solid var(--line);border-radius:12px;color:var(--tx)}
input[type=range]{accent-color:var(--accent);border:0;background:transparent}
.px{background:var(--danger)!important;border:0}
/* ---- ku shell ---- */
#ku button{background:var(--card);color:var(--tx);border:1px solid var(--line);border-radius:10px}
#ku button:hover{background:var(--raised)}
#ku .on,#ku button.ac{background:var(--accent)!important;color:#06121D!important;border-color:transparent}
#ku-top{top:calc(6px + var(--sat));left:6px;right:6px;height:44px;gap:6px;padding:0 4px;background:var(--glass);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);border:1px solid var(--line);border-radius:12px;pointer-events:auto}
#ku-top>button{order:0;background:transparent!important;border:0!important;width:38px;height:36px;display:flex;align-items:center;justify-content:center;color:var(--tx);padding:0;border-radius:9px}
#ku-top>button:active{background:var(--raised)!important}
#ku-top>button svg,#ku-dock button svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;display:block}
#ku-top>.kk-undo{order:1}#ku-top>.kk-redo{order:2}#ku-pill{order:3}#ku-top>.kk-rec{order:4;color:var(--danger)}#ku-top>.kk-set{order:5}
#ku-pill{flex:1;background:transparent;border:0;border-radius:0;padding:0 4px;font-size:13px;font-weight:600;color:var(--tx);display:flex;align-items:center;justify-content:center;gap:7px;overflow:hidden;white-space:nowrap}
#ku-pill small{font-size:10px;font-weight:500;color:var(--tx2);background:var(--card);border:1px solid var(--line);border-radius:6px;padding:1px 6px}
#ku-sel{top:calc(56px + var(--sat));background:var(--glass);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);border:1px solid var(--line);border-bottom:2px solid var(--accent);border-radius:12px}
#ku-sel b{color:var(--tx)}
#ku-dock{left:6px;right:6px;bottom:calc(6px + var(--sab));height:58px;background:var(--glass);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);border:1px solid var(--line);border-radius:14px;padding:4px;gap:2px}
#ku #ku-dock button{background:transparent!important;border:0;color:var(--tx2);gap:3px;font-size:11px;position:relative;border-radius:10px}
#ku #ku-dock button.on,#ku #ku-dock button.cur{background:transparent!important;color:var(--accent)!important}
#ku #ku-dock button.on::after,#ku #ku-dock button.cur::after{content:"";position:absolute;top:0;left:30%;right:30%;height:2px;border-radius:2px;background:var(--accent)}
#ku-tabs{background:var(--glass);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);border:1px solid var(--line)}
#ku-rail{background:var(--glass);border:1px solid var(--line)}
#ku-grid,#ku-sheet,#ku-room{background:var(--glass)!important;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);border:1px solid var(--line);border-radius:12px}
.ku-mA #ku-grid,.ku-mA #ku-sheet{bottom:calc(72px + var(--sab))}.ku-mA #ku-room{bottom:calc(72px + var(--sab))}
#ku-grid h4,#ku-sheet h4,#ku-set h3{color:var(--tx2)}
.ku-card{background:var(--glass)!important;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);border:1px solid var(--line);border-bottom:2px solid var(--accent)!important;border-radius:12px!important;color:var(--tx)}
.ku-h{background:var(--card);color:var(--tx2);border-radius:8px}
#ku-set{background:rgba(18,21,26,.96);border:1px solid var(--line);color:var(--tx);border-radius:14px;top:calc(58px + var(--sat))}
.ku-sws span.on{border-color:var(--tx)}
#tlbar{background:var(--glass)!important;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);border-top:1px solid var(--line)}
`;
document.head.appendChild(st);
function mark(){
 const top=document.getElementById('ku-top');if(!top)return false;const dock=document.getElementById('ku-dock');if(!dock)return false;
 const bt=[...top.querySelectorAll(':scope>button')];
 if(bt.length&&!top.dataset.sk){top.dataset.sk='1';
  const gear=bt.find(b=>/⚙/.test(b.textContent)),un=bt.find(b=>/↶/.test(b.textContent)),re=bt.find(b=>/↷/.test(b.textContent));
  if(gear){gear.classList.add('kk-set');gear.innerHTML=ICON.gear;gear.title='الإعدادات';gear.dataset.noTr=1}
  if(un){un.classList.add('kk-undo');un.innerHTML=ICON.undo;un.title='تراجع'}
  if(re){re.classList.add('kk-redo');re.innerHTML=ICON.redo;re.title='إعادة'}
  const rec=document.createElement('button');rec.className='kk-rec';rec.innerHTML=ICON.rec;rec.title='تسجيل الفيديو';
  rec.onclick=()=>{const b=document.getElementById('bcam');if(b)b.click()};top.appendChild(rec)}
 const pill=document.getElementById('ku-pill');
 if(pill&&!pill.dataset.sk){pill.dataset.sk='1';pill.textContent='kube';const v=document.createElement('small');v.dataset.noTr='1';const m=(document.getElementById('ver')||{}).textContent||'';v.textContent=(m.match(/v\d+/)||[''])[0];pill.appendChild(v)}
 const ic=[ICON.add,ICON.edit,ICON.anim,ICON.more];
 [...dock.querySelectorAll(':scope>button')].forEach((b,i)=>{const e=b.querySelector('i');if(e&&ic[i]&&!e.dataset.sk){e.dataset.sk='1';e.innerHTML=ic[i]}});
 return true}
mark();
const mo=new MutationObserver(()=>{mo.disconnect();mark();attach()});
function attach(){const d=document.getElementById('ku-dock');if(d)mo.observe(d,{childList:true});const t=document.getElementById('ku-top');if(t)mo.observe(t,{childList:true})}
attach();
// لو md-ui لسه ما اتحملش
const iv=setInterval(()=>{if(mark()){attach();clearInterval(iv)}},300);setTimeout(()=>clearInterval(iv),15000);
window.skinApi={mark};
})();

;(function(){var s=document.createElement("script");s.src="models-data/md-xform.js";document.body.appendChild(s)})();
