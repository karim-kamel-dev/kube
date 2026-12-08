// v2 only: شبكة أرضية زي بلندر — خطوط رفيعة، خطوط رئيسية أتخن، محور X أحمر ومحور Z أزرق،
// بتمتد مع الكاميرا وتخف بالمسافة بدل ما تخلص بحرف. دي عرض شغل، مش هندسة: مش قابلة للتحديد.
(function(){
if(window.gridApi||typeof THREE==='undefined'||typeof S==='undefined')return;
const R0=420;                                   // half-size of the quad (world units)
const geo=new THREE.PlaneGeometry(R0*2,R0*2,1,1);
const mat=new THREE.ShaderMaterial({
 transparent:true,depthWrite:false,depthTest:true,
 uniforms:{
  uCam:{value:new THREE.Vector3()},
  uMinor:{value:new THREE.Color(0x6e747f)},
  uMajor:{value:new THREE.Color(0x9aa1ad)},
  uAxX:{value:new THREE.Color(0xc45b5b)},
  uAxZ:{value:new THREE.Color(0x5b7fc4)},
  uOpacity:{value:1}
 },
 vertexShader:'varying vec3 vW;void main(){vec4 wp=modelMatrix*vec4(position,1.0);vW=wp.xyz;gl_Position=projectionMatrix*viewMatrix*wp;}',
 fragmentShader:[
  'varying vec3 vW;uniform vec3 uCam;uniform vec3 uMinor;uniform vec3 uMajor;uniform vec3 uAxX;uniform vec3 uAxZ;uniform float uOpacity;',
  'float line(vec2 p,float st,float w){vec2 q=p/st;vec2 g=abs(fract(q-0.5)-0.5)/max(fwidth(q),vec2(1e-6));float l=min(g.x,g.y);return 1.0-min(l/w,1.0);}',
  'void main(){',
  ' vec2 p=vW.xz;float d=length(p-uCam.xz);',
  ' float fine=line(p,1.0,1.0);',
  ' float major=line(p,10.0,1.25);',
  ' float fineFade=1.0-smoothstep(10.0,38.0,d);',      // fine lines step out as you pull back
  ' float majorFade=1.0-smoothstep(120.0,330.0,d);',
  ' float ax=1.0-min(abs(p.y)/max(fwidth(p.y),1e-6),1.0);',
  ' float az=1.0-min(abs(p.x)/max(fwidth(p.x),1e-6),1.0);',
  ' float fade=1.0-smoothstep(330.0,410.0,d);',
  ' vec3 col=uMinor;float a=fine*fineFade*0.55;',
  ' float am=major*majorFade*0.85;if(am>a){col=uMajor;a=am;}',
  ' if(ax>0.001){col=mix(col,uAxX,ax);a=max(a,ax*majorFade);}',
  ' if(az>0.001){col=mix(col,uAxZ,az);a=max(a,az*majorFade);}',
  ' a*=fade*uOpacity;if(a<=0.002)discard;',
  ' gl_FragColor=vec4(col,a);}'
 ].join('\n')
});
const grid=new THREE.Mesh(geo,mat);
grid.rotation.x=-Math.PI/2;
grid.position.y=0.004;
grid.renderOrder=-1;
grid.frustumCulled=false;
grid.raycast=()=>{};
grid.userData.gridFloor=1;
S.add(grid);
// follow the camera; hide in render mode (and in PNG export) the way Blender hides overlays
function modeNow(){try{const b=document.querySelector('#rs-vm button[data-k].on');return b?b.dataset.k:''}catch(e){return ''}}
let _lastDist=-1;
function tick(){
 const m=modeNow();
 const show=m!=='render'&&!window.__vmExport;
 grid.visible=show;
 if(!show)return;
 const cx=Math.round(cam.position.x/50)*50,cz=Math.round(cam.position.z/50)*50;
 grid.position.x=cx;grid.position.z=cz;
 mat.uniforms.uCam.value.set(cam.position.x,0,cam.position.z);
 try{if(typeof applyLight==='function'&&typeof tgt!=='undefined'&&tgt&&typeof sun!=='undefined'){
  const c=sun.target.position,rr=sun.shadow.camera.right||10;
  const drift=Math.hypot(c.x-tgt.x,c.z-tgt.z)>Math.max(2,rr*.25);
  let zoom=false;try{zoom=_lastDist<0||Math.abs(dist-_lastDist)>Math.max(2,_lastDist*.3)}catch(e){}
  if(drift||zoom){applyLight();try{_lastDist=dist}catch(e){}}}}catch(e){}
}
const od=window.draw;
if(typeof od==='function')window.draw=function(){tick();return od.apply(this,arguments)};
window.gridApi={show:v=>{grid.visible=!!v},mesh:grid,setOpacity:v=>{mat.uniforms.uOpacity.value=v}};
})();
