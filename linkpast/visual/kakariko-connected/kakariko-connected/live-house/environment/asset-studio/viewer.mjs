import * as T from '../young/vendor/three.module.min.js';
const $=id=>document.getElementById(id), data=await fetch('./studio.json').then(r=>{
 if(!r.ok)throw Error('The asset data did not load');
 return r.json();
}).catch(e=>{$('status').textContent=e.message;throw e;});
const cv=$('view'), sprite=$('source'), ghost=$('ghost'), g=ghost.getContext('2d'), S=new T.Scene();
S.background=new T.Color('#1b3028');
const camera=new T.OrthographicCamera(-1,1,1,-1,.01,240);
const hemi=new T.HemisphereLight(0xfff4d8,0x9eaca0,2.05),key=new T.DirectionalLight(0xfff9e0,1.0);
key.position.set(-3,8,4);S.add(hemi,key);
const grid=new T.GridHelper(20,40,'#668372','#395b4a');grid.position.y=-.047;S.add(grid);
const axis=new T.Mesh(new T.RingGeometry(.048,.079,32),new T.MeshBasicMaterial({color:'#edc67a',side:T.DoubleSide}));
axis.rotation.x=-Math.PI/2;axis.position.y=.004;S.add(axis);
let r=null;
try{r=new T.WebGLRenderer({canvas:cv,antialias:true});r.setPixelRatio(Math.min(window.devicePixelRatio,1.6));}
catch{
 cv.hidden=true;$('proof').hidden=false;$('sizing').hidden=true;$('overlay').hidden=true;
 $('status').textContent='WebGL did not start. The reference and rendered views still work.';
}
const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.84,side:T.DoubleSide});
// The studio's door gets adjustable toon lighting without changing its
// source colors, mesh, or hinge. The grain stays in each part's space.
const celMaterial=new T.ShaderMaterial({name:'Kakariko door cel finish',vertexColors:true,side:T.DoubleSide,
 vertexShader:`
 varying vec3 paintBase,pLocal,nLocal,nView,keyView,fillView;
 void main(){
  paintBase=color;pLocal=position;nLocal=normal;nView=normalMatrix*normal;
  keyView=(viewMatrix*vec4(-.47,.74,.48,0.)).xyz;
  fillView=(viewMatrix*vec4(.67,.52,-.52,0.)).xyz;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
 fragmentShader:`
 varying vec3 paintBase,pLocal,nLocal,nView,keyView,fillView;
 void main(){
  vec3 n=normalize(nView)*(gl_FrontFacing?1.:-1.);
  float light=max(dot(n,normalize(keyView)),.72*dot(n,normalize(fillView)));
  float tone=.48+.18*step(.22,light)+.22*step(.43,light)+.24*step(.73,light);
  float u=mix(pLocal.x,pLocal.z,abs(normalize(nLocal).x));
  float grainUV=41.*u+.22*sin(9.*pLocal.y+10.*u)+.15*sin(27.*pLocal.y-3.*u);
  float grain=smoothstep(.70,.99,sin(6.283185*grainUV));
  float fading=1.-smoothstep(.28,.68,fwidth(grainUV));
  float inkMask=smoothstep(.038,.085,max(paintBase.r,max(paintBase.g,paintBase.b)));
  float fleck=.70+.30*sin(13.*pLocal.y+17.*u);
  vec3 lit=paintBase*tone*(1.-.17*inkMask*grain*fading*fleck);
  gl_FragColor=vec4(lit,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`
});
let cel=true;
const hasCel=()=>active==='door'&&version==='trial';
function setFinish(enabled,redraw=true){
 cel=enabled;
 $('doorFinish').textContent=cel?'Cel finish: on':'Cel finish: off';
 $('doorFinish').setAttribute('aria-pressed',String(cel));
 if(redraw)draw();
}
const cams=['sprite','front','side','top','orbit','inside'];
let active='bush',version='trial',mode='sprite',yaw=0,pitch=0,mesh=null,cache=new Map(),opacity=0,token=0;
const requests=new Map();
let doorAngle=0,doorOpen=false,swingToken=0;
const showHinge=()=>version==='trial'&&Boolean(data[active]?.hinge);
function swing(open,animate=true){
 if(!showHinge())return;
 const run=++swingToken,from=doorAngle,target=open?data[active].hinge.degrees*Math.PI/180:0;
 doorOpen=open;$('swingDoor').textContent=open?'Close door':'Open door';
 $('swingDoor').setAttribute('aria-pressed',String(open));
 if(window.requestAnimationFrame&&animate&&r&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
  let start;
  function step(t){
   if(run!==swingToken)return;
   start??=t;const u=Math.min(1,(t-start)/420);
   doorAngle=from+(target-from)*(u*u*(3-2*u));draw();
   if(u<1)window.requestAnimationFrame(step);
  }
  window.requestAnimationFrame(step);
 }else{doorAngle=target;draw();}
}
function dims(a){return version==='trial'&&a.hasTrial?a.trialDim:a.dim;}
function load(id){
 if(!requests.has(id))requests.set(id,fetch('./'+id+'-geometry.json').then(r=>{if(!r.ok)throw Error('Asset unavailable');return r.json();}).catch(e=>{requests.delete(id);throw e;}));
 return requests.get(id);
}
function Y(){return Number($('height').value)/100;}
function look(name){
 mode=name;
 const p=data[active].angle*Math.PI/180;
 [yaw,pitch]=({sprite:[0,p],front:[0,.04],side:[Math.PI/2,.06],top:[0,1.566],orbit:[.62,.49],inside:[Math.PI-.44,.11]})[name];
 for(const k of cams)$(k).setAttribute('aria-pressed',String(k===name));
 $('side').disabled=false;
 draw();
}
function overlay(){
 const on=mode==='sprite'&&!doorOpen&&opacity>0&&sprite.complete&&sprite.naturalWidth>0;
 ghost.hidden=!on;
 if(!on)return;
 const w=ghost.clientWidth,h=ghost.clientHeight,d=window.devicePixelRatio||1;
 ghost.width=Math.round(w*d);ghost.height=Math.round(h*d);
 g.setTransform(d,0,0,d,0,0);g.imageSmoothingEnabled=false;g.globalAlpha=opacity;
 // Source contact is pinned to the same projected origin as the ground
 // mark; raw art is never a texture on the model. Use uniform pixel scale.
 const ground=new T.Vector3(0,0,0).project(camera);
 const sx=(ground.x*.5+.5)*w,sy=(.5-ground.y*.5)*h;
 const [u,v]=data[active].at,k=w/(camera.right-camera.left)/16;
 g.drawImage(sprite,sx-u*k,sy-v*k,sprite.naturalWidth*k,sprite.naturalHeight*k);
}
function draw(){
 const a=data[active],[[x0,x1],[y0,y1],[z0,z1]]=dims(a),H=(y1-y0)*Y();
 $('factor').value=$('height').value+'%';$('opacityValue').value=Math.round(opacity*100)+'%';
 $('measure').textContent=H.toFixed(2)+' units tall · '+(x1-x0).toFixed(2)+' wide · '+(z1-z0).toFixed(2)+' deep';
 if(!r){
  const pose=mode==='side'||mode==='front'||mode==='top'||mode==='orbit'||mode==='inside'?mode:'sprite';
  $('proof').src='./'+active+'-'+version+(hasCel()&&cel?'-cel':'')+(showHinge()&&doorOpen?'-open':'')+'-'+pose+'.png';return;
 }
 const w=cv.clientWidth||320,h=cv.clientHeight||w;
 r.setSize(w,h,false);
 const m=Math.max(x1-x0,H,z1-z0,1)*.72,ratio=w/h;
 camera.left=-m*Math.max(1,ratio);camera.right=-camera.left;
 camera.top=m*Math.max(1,1/ratio);camera.bottom=-camera.top;
 camera.updateProjectionMatrix();
 const focus=H*.39,s=Math.cos(pitch)*16;
 camera.position.set(Math.sin(yaw)*s,focus+Math.sin(pitch)*16,Math.cos(yaw)*s);camera.lookAt(0,focus,0);
 if(mesh){
  mesh.scale.set(1,Y(),1);
  const finish=hasCel()&&cel?celMaterial:material;
  if(mesh.material!==finish)mesh.traverse(o=>{if(o.isMesh)o.material=finish;});
  if(mesh.userData.pivot)mesh.userData.pivot.rotation.y=-doorAngle;
 }
 r.render(S,camera);overlay();
}
function remember(key){try{return localStorage.getItem('kakariko-asset-notes:'+key)||'';}catch{return '';}}
async function show(id,v,keep=false){
 const run=++token;
 active=id;
 const a=data[id];
 version=v==='trial'&&a.hasTrial?'trial':'base';
 $('trial').disabled=!a.hasTrial;
 $('inside').hidden=id!=='door';
 $('doorFinish').hidden=!hasCel();setFinish(cel,false);
 ++swingToken;doorOpen=false;doorAngle=0;
 $('doorControls').hidden=!showHinge();$('swingDoor').textContent='Open door';$('swingDoor').setAttribute('aria-pressed','false');
 $('source').src='./'+id+'.png';$('origin').textContent=a.ref;
 $('note').textContent=a.note;$('notes').value=remember(id);
 $(version).setAttribute('aria-pressed','true');$(version==='trial'?'base':'trial').setAttribute('aria-pressed','false');
 for(const b of document.querySelectorAll('[data-asset]'))b.setAttribute('aria-pressed',String(b.dataset.asset===id));
 if(!keep){$('height').max=id==='bush'?200:150;$('height').value=100;look('sprite');}
 if(r){
  if(mesh){S.remove(mesh);mesh=null;}
  const hash=id+'-'+version;
  if(!cache.has(hash)){
   $('status').textContent='Loading '+a.name.toLowerCase()+'…';draw();
   let parts;
   try{parts=await load(id);}catch(e){
    if(run!==token)return;
    $('status').textContent='The interactive mesh did not load. See the comparison sheet below.';return;
   }
   if(run!==token)return;
   const m=parts[version];
   // Sampled palettes are sRGB paint. Three.js expects linear vertex color.
   const linear=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4;
   const c=version==='trial'&&a.palette?m.c.map(linear):m.c;
   const geo=(start,end)=>{
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(m.p.slice(start,end),3));
    g.setAttribute('normal',new T.Float32BufferAttribute(m.n.slice(start,end),3));
    g.setAttribute('color',new T.Float32BufferAttribute(c.slice(start,end),3));
    g.computeBoundingSphere();return g;
   };
   if(showHinge()&&m.movingStart){
    const fixed=geo(0,m.movingStart),leaf=geo(m.movingStart,m.p.length);
    leaf.translate(-a.hinge.x,0,-a.hinge.z);
    cache.set(hash,{fixed,leaf});
   }else cache.set(hash,{fixed:geo(0,m.p.length)});
  }
  const {fixed,leaf}=cache.get(hash);
  mesh=new T.Mesh(fixed,material);
  if(leaf){
   const pivot=new T.Group();pivot.position.set(a.hinge.x,0,a.hinge.z);
   pivot.add(new T.Mesh(leaf,material));mesh.add(pivot);mesh.userData.pivot=pivot;
  }
  S.add(mesh);$('status').textContent='';
 }
 draw();
}
for(const [id,a] of Object.entries(data)){
 const b=document.createElement('button');b.dataset.asset=id;b.textContent=a.name;b.onclick=()=>show(id,'trial');$('assets').append(b);
}
for(const c of cams)$(c).onclick=()=>look(c);
$('trial').onclick=()=>show(active,'trial',true);$('base').onclick=()=>show(active,'base',true);
$('swingDoor').onclick=()=>swing(!doorOpen);
$('doorFinish').onclick=()=>setFinish(!cel);
$('height').oninput=draw;$('opacity').oninput=()=>{opacity=Number($('opacity').value)/100;draw();};
$('reset').onclick=()=>{$('height').value=100;$('opacity').value=0;opacity=0;look('sprite');};
$('notes').oninput=()=>{try{localStorage.setItem('kakariko-asset-notes:'+active,$('notes').value);}catch{}};
let drag=null;
cv.onpointerdown=e=>{drag=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId);};
cv.onpointermove=e=>{
 if(!drag)return;
 yaw+=(e.clientX-drag[0])*.014;pitch=Math.min(1.567,Math.max(-.14,pitch+(e.clientY-drag[1])*.014));
 drag=[e.clientX,e.clientY];mode='drag';for(const c of cams)$(c).setAttribute('aria-pressed','false');draw();
};
cv.onpointerup=cv.onpointercancel=()=>{drag=null;};
sprite.onload=draw;window.addEventListener('resize',draw);
const query=new URLSearchParams(location.search),requested=query.get('asset'),v=query.get('view');
cel=query.get('finish')!=='classic';
await show(Object.hasOwn(data,requested)?requested:'bush','trial');
if(cams.includes(v)&&(v!=='inside'||active==='door'))look(v);
if(query.get('open')==='1')swing(true,false);
