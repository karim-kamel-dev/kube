// tiny static server for the app
const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=process.argv[3]||'/tmp/kk-capture';
const PORT=+(process.argv[2]||9097);
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.svg':'image/svg+xml','.woff2':'font/woff2'};
http.createServer((req,res)=>{
 let p=decodeURIComponent(req.url.split('?')[0]);
 if(p==='/')p='/ready-room-v2.html';
 const f=path.join(ROOT,p);
 if(!f.startsWith(ROOT)){res.writeHead(403);res.end('no');return}
 fs.readFile(f,(e,b)=>{
  if(e){res.writeHead(404);res.end('404 '+p);return}
  res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});
  res.end(b);
 });
}).listen(PORT,()=>console.log('srv on '+PORT+' root '+ROOT));
