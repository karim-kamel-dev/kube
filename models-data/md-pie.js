// v2 only: long-press on any object in the scene opens a round menu around the finger (مسح / تعديل / نسخ / خصائص).
// A short tap still selects, a drag still orbits: the menu only fires after a real hold with no movement.
(function(){
if(window.pieApi||typeof THREE==='undefined'||typeof cam==='undefined'||typeof furn==='undefined')return;
const HOLD=520,MOVE=10,RING=74,SZ=54;
const ITEMS=[
 {k:'del',n:'مسح',c:'#ff6b6b',ic:'<path d="M5 7h14M9.5 7V4.5h5V7M7 7l.8 12.5h8.4L17 7"/>'},
 {k:'edit',n:'تعديل',c:'#7cc7ff',ic:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14.5 5.5l4 4"/>'},
 {k:'dup',n:'نسخ',c:'#9ee07c',ic:'<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'},
 {k:'props',n:'خصائص',c:'#ffd479',ic:'<circle cx="12" cy="12" r="8.5"/><path d="M12 11v6M12 7.6v.2"/>'}];
const root=document.createElement('div');root.id='rs-pie';
const st=document.createElement('style');
st.textContent='#rs-pie{position:fixed;z-index:200;display:none;touch-action:none;-webkit-user-select:none;user-select:none}#rs-pie .ring{position:absolute;left:0;top:0;width:'+(RING*2)+'px;height:'+(RING*2)+'px;margin:'+(-RING)+'px 0 0 '+(-RING)+'px;border-radius:50%;background:rgba(9,10,12,.72);box-shadow:0 8px 30px rgba(0,0,0,.55);transform:scale(.7);opacity:0;transition:transform .13s ease,opacity .13s ease}#rs-pie.on .ring{transform:scale(1);opacity:1}#rs-pie .hub{position:absolute;left:0;top:0;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;background:#e9e9ec;box-shadow:0 0 0 6px rgba(233,233,236,.16)}#rs-pie .it{position:absolute;left:0;top:0;width:'+SZ+'px;height:'+SZ+'px;margin:'+(-SZ/2)+'px 0 0 '+(-SZ/2)+'px;border-radius:50%;background:rgba(26,27,32,.95);border:1px solid rgba(255,255,255,.16);color:#e6e8ec;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;font:600 10.5px "IBM Plex Sans Arabic",sans-serif;transition:transform .1s,background .1s,border-color .1s}#rs-pie .it svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}#rs-pie .it.hot{transform:scale(1.14);border-color:#fff}#rs-pie .it.hot.del{background:#7a2b2b}#rs-pie .it.hot.edit{background:#234a66}#rs-pie .it.hot.dup{background:#2d5a2a}#rs-pie .it.hot.props{background:#6b5320}';
document.head.appendChild(st);document.body.appendChild(root);
ITEMS.forEach((it,i)=>{const b=document.createElement('div');b.className='it '+it.k;b.dataset.k=it.k;
 const a=(-90+i*90)*Math.PI/180;b.style.transform='translate('+Math.round(Math.cos(a)*RING)+'px,'+Math.round(Math.sin(a)*RING)+'px)';
 b.innerHTML='<svg viewBox="0 0 24 24">'+it.ic+'</svg><span>'+it.n+'</span>';root.appendChild(b)});
const ring=document.createElement('div');ring.className='ring';root.insertBefore(ring,root.firstChild);
const hub=document.createElement('div');hub.className='hub';root.appendChild(hub);
let press=null,timer=null,open=null;
const curSel=()=>{try{return (typeof sel!=='undefined'&&sel&&sel.parent)?sel:null}catch(e){return null}};
function pick(e){try{ray.setFromCamera(ndc(e),cam);const h=ray.intersectObjects(furn.children,true)[0];if(!h)return null;
 let o=h.object;while(o&&o.parent!==furn)o=o.parent;return (o&&o.parent===furn)?o:null}catch(err){return null}}
function close(){root.classList.remove('on');root.style.display='none';open=null}
function fire(){root.style.display='block';root.style.left=open.x+'px';root.style.top=open.y+'px';requestAnimationFrame(()=>root.classList.add('on'));
 try{navigator.vibrate&&navigator.vibrate(12)}catch(e){}}
function hotAt(dx,dy){const d=Math.hypot(dx,dy);if(d<26)return null;
 let a=Math.atan2(dy,dx)*180/Math.PI;if(a<0)a+=360;let best=null,bd=1e9;
 ITEMS.forEach((it,i)=>{const ia=((-90+i*90)%360+360)%360;let df=Math.abs(a-ia);if(df>180)df=360-df;if(df<bd){bd=df;best=it}});
 return bd<50?best:null}
function paint(dx,dy){const h=hotAt(dx,dy);[...root.querySelectorAll('.it')].forEach(b=>b.classList.toggle('hot',!!h&&b.dataset.k===h.k));return h}
function doIt(k,o){
 if(!o)return;
 try{if(k==='del'){
   try{furn.remove(o)}catch(e){}
   try{items=items.filter(i=>i!==o)}catch(e){}
   try{select(null)}catch(e){}
   try{draw()}catch(e){}
 }else if(k==='dup'){
   const c=o.clone(true);c.position.copy(o.position);c.position.x+=.35;c.position.z+=.35;
   try{c.userData=JSON.parse(JSON.stringify(o.userData))}catch(e){c.userData={name:'نسخة'}}
   c.traverse(n=>{if(n.isLight&&n.parent&&n.parent!==c){}});
   furn.add(c);items.push(c);
   try{const pl=c.children.find(x=>x.isLight);if(pl){c.userData.pl=pl;c.userData.light=true}}catch(e){}
   try{select(c)}catch(e){}
 }else if(k==='edit'){
   try{select(o)}catch(e){}
   try{if(window.itApi&&itApi.open){itApi.open();return}}catch(e){}
   try{const t=document.getElementById('itopen');if(t)t.click()}catch(e){}
 }else if(k==='props'){
   try{select(o)}catch(e){}
   if(o.userData&&o.userData.light){try{const b=document.getElementById('lkopen');if(b)b.click();return}catch(e){}}
   try{if(window.itApi&&itApi.open){itApi.open();return}}catch(e){}
   try{const t=document.getElementById('itopen');if(t)t.click()}catch(e){}
 }
 }catch(e){}
 try{if(typeof draw==='function')draw()}catch(e){}
}
function down(e){
 if(window.__edOn)return;
 if(e.target&&e.target.closest&&e.target.closest('#rs-vm,#rs-nav,#rs-pie,#rs-sheet,#rs-tabs,#rs-top,#rs-modes,#ed-bar'))return;
 press={x:e.clientX,y:e.clientY,id:e.pointerId,t:performance.now()};
 clearTimeout(timer);
 timer=setTimeout(()=>{
  if(!press)return;
  const o=pick({clientX:press.x,clientY:press.y});if(!o){press=null;return}
  try{select(o)}catch(err){}
  const pid=press.id;
  open={x:press.x,y:press.y,o};
  fire();
  // stop the page's own drag so sliding to an item does not orbit the camera
  try{window.__pieSynth=1;const c=document.getElementById('c');c&&c.dispatchEvent(new PointerEvent('pointerup',{pointerId:pid,bubbles:true}))}catch(err){}finally{window.__pieSynth=0}
  press=null;
 },HOLD);
}
function move(e){
 if(open){const h=paint(e.clientX-open.x,e.clientY-open.y);open.hot=h;e.stopPropagation();return}
 if(!press||e.pointerId!==press.id)return;
 if(Math.hypot(e.clientX-press.x,e.clientY-press.y)>MOVE){clearTimeout(timer);press=null}
}
function up(e){
 if(window.__pieSynth)return;
 clearTimeout(timer);
 if(open){
  const k=(open.hot&&open.hot.k)||null;const o=open.o;close();press=null;
  if(k)doIt(k,o);
  e.stopPropagation();return;
 }
 press=null;
}
window.addEventListener('pointerdown',down,true);
window.addEventListener('pointermove',move,true);
window.addEventListener('pointerup',up,true);
window.addEventListener('pointercancel',up,true);
window.pieApi={open:(x,y)=>{const o=curSel();if(!o)return false;open={x,y,o};fire();return true},close,items:()=>ITEMS.map(i=>i.k)};
})();
