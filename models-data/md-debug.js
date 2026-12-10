// Diagnostics that cost nothing until they are asked for: ?dbg=1 on the page URL.
//
// Nothing here loads on a normal open. With the flag, this file fetches the three tools on the first tap
// that needs each one (vendor/spector.js 1.19 MB, vendor/eruda.js 474 KB, vendor/webgl-lint.js 150 KB),
// so even a debug session pays only for what it uses. The page payload is measured in tools/size-report.mjs
// and does not move: this file is a few KB and it is not on the startup chain.
//
// The three answers it gives, on a phone, without a cable:
//   التقاط   one frame of the canvas through Spector: draw calls, programs, textures, commands
//   الكونسول  Eruda: the real console, over the app, so a runtime error can be read on the device
//   الحالة    the GL context as it stands: version, renderer, getError, and what is uploaded
//
// webgl-lint is different: it has to wrap getContext before the app makes its context, so the page's
// head loads it (a three line conditional) and this file only reports whether it is in.
(function(){
'use strict';
if(!/[?&]dbg=1(&|$)/.test(location.search))return;
if(window.__kkDiagPanel)return;
window.__kkDiagPanel=1;

const ACC='#C9A0F0';
const css=`
#kk-dbg{position:fixed;left:8px;bottom:calc(var(--rsH,122px) + env(safe-area-inset-bottom) + 6px);z-index:9400;
 font:500 12px/1.35 system-ui,-apple-system,'Segoe UI',sans-serif;direction:rtl;display:none;width:min(320px,calc(100vw - 16px));
 border-radius:14px;background:rgba(10,11,13,.94);border:1px solid rgba(255,255,255,.13);
 box-shadow:0 6px 22px rgba(0,0,0,.45);color:#DCE4EE;overflow:hidden}
#kk-dbg.on{display:block}
#kk-dbg .hd{display:flex;align-items:center;gap:6px;padding:8px 10px;border-bottom:1px solid rgba(255,255,255,.08);color:${ACC};font-weight:600}
#kk-dbg .rw{display:flex;gap:6px;padding:8px 10px;flex-wrap:wrap}
#kk-dbg button{flex:1 1 auto;min-width:84px;padding:8px 10px;border-radius:10px;background:rgba(201,160,240,.14);
 border:1px solid rgba(201,160,240,.5);color:${ACC};font:600 12px system-ui,-apple-system,sans-serif;cursor:pointer}
#kk-dbg button:active{background:rgba(201,160,240,.3)}
#kk-dbg pre{margin:0;padding:0 10px 10px;white-space:pre-wrap;word-break:break-word;font:400 11px/1.5 ui-monospace,Menlo,monospace;color:#B9C4D2;max-height:38vh;overflow:auto}
#kk-dbgFab{position:fixed;left:8px;bottom:calc(var(--rsH,122px) + env(safe-area-inset-bottom) + 6px);z-index:9399;
 width:44px;height:44px;border-radius:50%;display:flex;align-items:center;justify-content:center;
 background:rgba(201,160,240,.18);border:2px solid ${ACC};color:${ACC};font:600 10px system-ui,sans-serif;touch-action:none}
#kk-dbgFab.hide{display:none}`;

const box=document.createElement('div');
box.id='kk-dbg';
box.innerHTML='<div class="hd">تشخيص</div><div class="rw">'+
 '<button id="kk-dbgCap">التقاط</button><button id="kk-dbgCon">الكونسول</button><button id="kk-dbgSt">الحالة</button>'+
 '</div><pre id="kk-dbgOut">جاهز</pre>';
const fab=document.createElement('div');
fab.id='kk-dbgFab';fab.textContent='أدوات';

const st=document.createElement('style');st.textContent=css;
// the app builds its own UI by rewriting the document after it starts, which takes anything already
// appended with it: so this mounts, and then keeps putting itself back for the first ten seconds, until
// the app has settled. After that it is a fixed node like any other.
function mount(){
  if(document.getElementById('kk-dbgFab')&&document.getElementById('kk-dbg'))return;
 const host=document.body||document.documentElement;
 if(!document.getElementById('kk-dbgSt')){try{document.head.appendChild(st)}catch(e){}}
 host.appendChild(fab);host.appendChild(box);
 fab.onclick=()=>{box.classList.toggle('on');fab.classList.toggle('hide',box.classList.contains('on'))};
 box.querySelector('.hd').onclick=()=>{box.classList.remove('on');fab.classList.remove('hide')};
 document.getElementById('kk-dbgCap').onclick=cap;
 document.getElementById('kk-dbgCon').onclick=console_;
 document.getElementById('kk-dbgSt').onclick=state;
}
mount();
let tries=0;const beat=setInterval(()=>{mount();if(++tries>20)clearInterval(beat)},500);
document.addEventListener('DOMContentLoaded',mount);

const out=t=>{const el=document.getElementById('kk-dbgOut');if(el)el.textContent=t};
const add=t=>{const el=document.getElementById('kk-dbgOut');if(el)el.textContent+='\n'+t};

// one loader for all three, so a second tap on the same button is free and a failed fetch is visible
const got={};
function grab(src){
 if(got[src])return got[src];
 got[src]=new Promise((res,rej)=>{
  const s=document.createElement('script');s.src=src;s.async=true;
  s.onload=()=>res(1);s.onerror=()=>rej(new Error('لم يصل '+src));
  document.head.appendChild(s);
 }).catch(e=>{got[src]=null;throw e});
 return got[src];
}
const canvas=()=>document.getElementById('c');

async function cap(){
 out('أحمّل Spector…');
 try{await grab('vendor/spector.js?v=0.9.33')}catch(e){return out(String(e.message||e))}
 try{
  const NS=window.SPECTOR||window.Spector||window.spector;
  const C=typeof NS==='function'?NS:(NS&&(NS.Spector||NS.default));
  if(!C)return out('Spector وصل ولا يعرّف نفسه');
  const sp=new C({showZeroes:false,keepAlive:false});
  const cv=canvas();if(!cv)return out('لا توجد لوحة رسم');
  let res=null;
  sp.onCapture.add(r=>{res=r});
  sp.captureCanvas(cv);
  for(let i=0;i<40&&!res;i++)await new Promise(r=>setTimeout(r,50));
  if(!res)return out('التقط الطلب ولا رجع إطار');
  const cmds=res.commands||[];
  const draw=cmds.filter(c=>/draw/i.test(c.name||'')).length;
  // only what the capture actually carries: a zero printed for a field that was never read is a lie
  let t='إطار واحد\nأوامر: '+cmds.length+'\nرسم: '+draw;
  if(Array.isArray(res.programs))t+='\nبرامج: '+res.programs.length;
  if(Array.isArray(res.textures))t+='\nنسيج: '+res.textures.length;
  if(res.captureTime)t+='\nوقت: '+Math.round(res.captureTime)+' ms';
  out(t);
 }catch(e){out('فشل الالتقاط: '+String((e&&e.message)||e))}
}

async function console_(){
 out('أحمّل Eruda…');
 try{await grab('vendor/eruda.js?v=3.4.1')}catch(e){return out(String(e.message||e))}
 try{
  if(!window.eruda)return out('Eruda وصل ولا يعرّف نفسه');
  window.eruda.init({useShadowDom:true,defaults:{displaySize:0.4}});
  window.eruda.show();
  out('الكونسول مفتوح.\nاسحب من الشريط السفلي للتبديل.');
 }catch(e){out('فشل الكونسول: '+String((e&&e.message)||e))}
}

function state(){
 const cv=canvas();if(!cv)return out('لا توجد لوحة رسم');
 const gl=cv.getContext('webgl2')||cv.getContext('webgl');
 if(!gl)return out('لا يوجد سياق WebGL');
 let rend='?';try{const d=gl.getExtension('WEBGL_debug_renderer_info');rend=d?gl.getParameter(d.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)}catch(e){}
 const err=gl.getError();
 const px=[cv.width,cv.height];
 out('سياق: '+(gl instanceof WebGL2RenderingContext?'WebGL2':'WebGL1')+
  '\nرسم: '+px[0]+'x'+px[1]+
  '\nمعالج: '+rend+
  '\ngetError: '+(err===0?'0 (سليم)':String(err))+
  '\nwebgl-lint: '+(document.querySelector('script[src*="webgl-lint"]')?'محمّل':'غير محمّل'));
}
document.documentElement.setAttribute('data-kk-dbg','1');
})();
