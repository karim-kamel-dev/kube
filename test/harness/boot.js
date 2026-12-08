const p=require('/tmp/pt/node_modules/puppeteer-core');
const R=require('/tmp/pt/readers.js');
const w=ms=>new Promise(r=>setTimeout(r,ms));
async function open(port){
 const b=await p.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader']});
 const pg=await b.newPage();await pg.setViewport({width:420,height:900,deviceScaleFactor:1});
 pg.on('pageerror',e=>console.log('PAGEERR',e.message.slice(0,200)));
 await pg.goto('http://127.0.0.1:'+port+'/ready-room-v2.html',{waitUntil:'domcontentloaded'});
 await pg.waitForFunction(()=>typeof edApi!=='undefined',{timeout:20000}).catch(()=>{});
 await w(2500);
 await pg.evaluate(()=>{window.alert=m=>{window.__alert=String(m)}});
 await pg.evaluate(R.face);await pg.evaluate(R.cage);
 return {b,pg};
}
async function mkCube(pg,mode){
 await pg.evaluate(()=>{window.addShape('مكعب')});await w(500);
 await pg.evaluate(()=>{window.__car=items[items.length-1]});
 await pg.evaluate(()=>{const bs=[...document.querySelectorAll('button,div')].filter(e=>e.textContent.trim()==='تم'&&e.offsetParent);if(bs.length)bs[bs.length-1].click()});await w(300);
 await pg.evaluate((m)=>{const o=window.__car;o.updateMatrixWorld(true);edApi.enter(o);edApi.setMode(m||'e')},mode||'e');
 await w(200);
}
async function drop(pg){
 await pg.evaluate(()=>{try{edApi.exit()}catch(e){};const o=window.__car;try{select(null)}catch(e){};o.parent&&o.parent.remove(o);const i=items.indexOf(o);if(i>=0)items.splice(i,1)});await w(200);
}
module.exports={open,mkCube,drop,w};
