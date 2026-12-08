// الإضاءة غير المباشرة (GI): off / خفيف (ambient بيتحسب مرة) / كامل (ارتداد واحد بأضواء افتراضية)
(function(){
const LMx=window.LM||(window.LM={});if(LMx.gi===undefined)LMx.gi=0;if(LMx.gq===undefined)LMx.gq=0;
const gh=new THREE.HemisphereLight(0xffffff,0x888888,0);gh.visible=false;S.add(gh);
let vpl=[],sig='',tmr=0,stat={n:0,mode:'off'};
const rc=new THREE.Raycaster();
const col=i=>{const m=faceMesh[i]&&faceMesh[i].material;const c=m&&(Array.isArray(m)?m[0]:m).color;return c?c.clone():new THREE.Color(.7,.7,.7)};
const avg=a=>{const c=new THREE.Color(0,0,0);a.forEach(x=>c.add(x));return c.multiplyScalar(1/a.length)};
const act=()=>items.filter(o=>o.userData.light&&o.userData.pl&&o.userData.pl.visible);
function total(){let t=0;act().forEach(o=>{const p=o.userData.pl;t+=p.intensity*(p.isSpotLight?.6:1)});return t}
function tier(){const i=window.lmInfo?lmInfo().tier:'mid';return i}
function clearV(){vpl.forEach(l=>{S.remove(l);l.dispose&&l.dispose()});vpl=[]}
function ambient(k){const w=avg([col(0),col(1),col(2),col(3)]),f=col(4),c=col(5);
 const sky=w.clone().lerp(c,.5),gr=f;const L=Math.min(1.4,total()*k);
 gh.color.copy(sky);gh.groundColor.copy(gr);gh.intensity=L;gh.visible=L>0.001}
function vpls(max){clearV();const roomObjs=faceMesh.filter(Boolean);if(!roomObjs.length)return;
 const dirs=[[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]];
 const ls=act().slice(0,Math.ceil(max/3));let n=0;
 ls.forEach(o=>{const p=o.userData.pl,wp=new THREE.Vector3();o.getWorldPosition(wp);const lc=p.color.clone();
  const dd=p.isSpotLight?[[0,-1,0]]:dirs;
  dd.forEach(d=>{if(n>=max)return;rc.set(wp,new THREE.Vector3(...d));const h=rc.intersectObjects(roomObjs,false)[0];if(!h)return;
   const m=h.object.material,c=(Array.isArray(m)?m[0]:m).color.clone().multiply(lc);
   const l=new THREE.PointLight(c.getHex(),0,7,1.6);
   const nrm=h.face?h.face.normal.clone().transformDirection(h.object.matrixWorld):new THREE.Vector3(0,1,0);
   if(nrm.dot(new THREE.Vector3(...d))>0)nrm.negate();
   l.position.copy(h.point).addScaledVector(nrm,.25);l.intensity=p.intensity*.22*(d[1]===-1?1:.7)*(c.r+c.g+c.b)/3*2;
   S.add(l);vpl.push(l);n++})});stat.n=vpl.length}
function signature(){return act().map(o=>{const p=o.userData.pl;return [o.position.x.toFixed(2),o.position.y.toFixed(2),o.position.z.toFixed(2),o.rotation.y.toFixed(2),p.intensity.toFixed(2),p.color.getHexString()].join(',')}).join('|')+'|'+[0,1,2,3,4,5].map(i=>col(i).getHexString()).join('')}
function apply(force){const m=LMx.gi?(LMx.gq===1?1:LMx.gq===2?2:(tier()==='strong'?2:1)):0;
 if(!m){gh.visible=false;gh.intensity=0;clearV();stat.mode='off';clearInterval(tmr);tmr=0;return}
 if(m===1){clearV();stat.mode='light';ambient(.32);stat.n=0;clearInterval(tmr);tmr=0;return}
 stat.mode='full';ambient(.18);const s=signature();if(force||s!==sig){sig=s;vpls(tier()==='strong'?12:6);vpl.forEach(l=>l.visible=true)}
 if(!tmr)tmr=setInterval(()=>{if(signature()!==sig)apply()},600)}
// light mode: ما بيتحدثش لوحده، بس لما المستخدم يدوس تحديث أو يغير الوضع
window.giApply=apply;window.giInfo=()=>({...stat,gi:LMx.gi,gq:LMx.gq});
const old=window.lmPanel.add;
window.lmPanel.add=function(pd,h){if(old)old(pd,h);const {B,row,lab}=h;
 pd.appendChild(lab('الإضاءة غير المباشرة (GI): الضوء بيرتد من الأرض والحيطان ويلوّن الغرفة'));
 const sb=B(LMx.gi?'✅ GI شغال':'⬜ GI مقفول',()=>{LMx.gi=LMx.gi?0:1;apply(1);window.lmBuild()});pd.appendChild(row(sb));
 const qn={0:'تلقائي',1:'خفيف',2:'كامل'};
 pd.appendChild(row(...[0,1,2].map(k=>{const b=B(qn[k],()=>{LMx.gq=k;apply(1);window.lmBuild()});b.style.background=LMx.gq===k?'#2b6a3a':'';return b}),B('↻ تحديث',()=>apply(1))));
 pd.appendChild(lab('خفيف: لون ambient بيتحسب مرة من ألوان الأرض والحيطان ومجموع الإضاءة، بدون أي حساب كل فريم، وما بيتأثرش بمكان المصباح. كامل: كل مصباح بيطلّع أضواء ارتداد صغيرة (حد 12 قوي / 6 غير كده) في مكان ما بيصطدم بالأرض والحيطان، وبتتحدث لما تحرك المصباح. مفيش ظل للارتداد ولا ارتداد تاني.'))};
window.lmOnLoad=(function(p){return function(){if(p)p();apply(1)}})(window.lmOnLoad);
})();
;(function(){const s=document.createElement("script");s.src="models-data/md-sv.js";document.body.appendChild(s)})();
