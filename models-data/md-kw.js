// karim realistic character wiring (Rocketbox male-adult-04, MIT) + 62 retargeted clips
let KRMCLIPS=null;
function karimClips(ok,fail){if(KRMCLIPS)return ok(KRMCLIPS);loadGz('krmr','a2',2).then(b=>{KRMCLIPS=JSON.parse(new TextDecoder().decode(b)).map(c=>THREE.AnimationClip.parse(c));ok(KRMCLIPS)}).catch(()=>{$('cinfo').textContent='ملفات md-a2 ناقصة';fail&&fail()})}
function addKarim(o={}){return new Promise(res=>{$('cinfo').textContent='بيحمّل كريم…';karimClips(()=>loadGz('krmc','k0',10).then(buf=>addCharacterFromGLB(buf,'كريم',{...o,key:'k:rb04',x:o.x!=null?o.x:((CHARS.length%3)-1)*.6,z:o.z!=null?o.z:.4}).then(G=>{G.userData.pid='karim';const c=G.userData.ch;c.clips=KRMCLIPS;charPlay(G,'Idle');charUI();$('cinfo').textContent='🧍 كريم ✔';res(G)}).catch(e=>{$('cinfo').textContent='فشل: '+e;res(null)})).catch(()=>{$('cinfo').textContent='ملفات md-k0 ناقصة';res(null)}),()=>res(null))})}
window.addKarim=addKarim;
