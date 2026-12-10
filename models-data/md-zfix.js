// 🧱 ترتيب الطبقات: أي بانل بيفتح يطلع فوق اللي قبله + قفل بلمسة بره البانل
(function(){
if(window.__kkZfix)return;window.__kkZfix=1;
let Z=9000,n=0;
const seen=new WeakMap();
const st=document.createElement('style');st.id='kk-zfix-css';st.textContent='';document.head.appendChild(st);
function isPanel(el){
  try{
    if(!el||el.nodeType!==1||!el.style)return false;
    if(el.id==='tlbar'||el.id==='top'||el.id==='bot')return false;
    const cs=getComputedStyle(el);
    if(cs.position!=='fixed'&&cs.position!=='absolute')return false;
    if(cs.display==='none'||cs.visibility==='hidden')return false;
    if(el.offsetWidth<60||el.offsetHeight<50)return false;
    if(!el.hasAttribute('data-kkz')&&(parseInt(cs.zIndex,10)||0)>=9000)return false;
    return !!(el.querySelector('button')||/ku-card/.test(el.className||''));
  }catch(e){return false}
}
function stamp(el){
  const k=++n;
  el.setAttribute('data-kkz',String(k));
  try{st.sheet.insertRule('body [data-kkz="'+k+'"]{z-index:'+(++Z)+'!important}',st.sheet.cssRules.length)}catch(e){}
}
function tick(){
  const kids=document.body.children;
  for(let i=0;i<kids.length;i++){
    const el=kids[i];
    if(!el||el.nodeType!==1||!el.style)continue;
    const vis=el.offsetWidth>0&&el.offsetHeight>0&&getComputedStyle(el).display!=='none';
    const was=seen.get(el)||0;
    if(vis&&!was){if(isPanel(el))stamp(el);seen.set(el,1)}
    else if(!vis&&was)seen.set(el,0);
  }
}
setInterval(tick,350);setTimeout(tick,500);setTimeout(tick,1500);
// لمسة بره البانل تقفله (للبانلز المعلّمة بـ data-kk-out="1")
document.addEventListener('pointerdown',function(e){
  let open=[];
  try{
    open=[...document.body.children].filter(el=>el&&el.nodeType===1&&el.dataset&&el.dataset.kkOut==='1'&&el.offsetWidth>0&&getComputedStyle(el).display!=='none');
  }catch(x){return}
  if(!open.length)return;
  const t=e.target;
  for(const p of open){if(p.contains(/** @type {Node} */(t)))return}
  let a=t;while(a&&a!==document.body){if(a.tagName==='BUTTON')return;a=a.parentElement}
  open.forEach(p=>{const x=[...p.querySelectorAll('button')].find(b=>b.textContent.trim()==='×');if(x)x.click();else p.style.display='none'});
},true);
})();
