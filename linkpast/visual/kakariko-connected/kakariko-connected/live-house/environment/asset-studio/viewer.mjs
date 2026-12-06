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
const cams=['sprite','front','side','top','orbit'];
let active='bush',version='trial',mode='sprite',yaw=0,pitch=0,mesh=null,cache=new Map(),opacity=0,token=0;
const requests=new Map();
function dims(a){return version==='trial'&&a.hasTrial?a.trialDim:a.dim;}
function load(id){
 if(!requests.has(id))requests.set(id,fetch('./'+id+'-geometry.json').then(r=>{if(!r.ok)throw Error('Asset unavailable');return r.json();}).catch(e=>{requests.delete(id);throw e;}));
 return requests.get(id);
}
function Y(){return Number($('height').value)/100;}
function look(name){
 mode=name;
 const p=data[active].angle*Math.PI/180;
 [yaw,pitch]=({sprite:[0,p],front:[0,.04],side:[Math.PI/2,.06],top:[0,1.566],orbit:[.62,.49]})[name];
 for(const k of cams)$(k).setAttribute('aria-pressed',String(k===name));
 $('side').disabled=false;
 draw();
}
function overlay(){
 const on=mode==='sprite'&&opacity>0&&sprite.complete&&sprite.naturalWidth>0;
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
  const pose=mode==='side'||mode==='front'||mode==='top'||mode==='orbit'?mode:'sprite';
  $('proof').src='./'+active+'-'+version+'-'+pose+'.png';return;
 }
 const w=cv.clientWidth||320,h=cv.clientHeight||w;
 r.setSize(w,h,false);
 const m=Math.max(x1-x0,H,z1-z0,1)*.72,ratio=w/h;
 camera.left=-m*Math.max(1,ratio);camera.right=-camera.left;
 camera.top=m*Math.max(1,1/ratio);camera.bottom=-camera.top;
 camera.updateProjectionMatrix();
 const focus=H*.39,s=Math.cos(pitch)*16;
 camera.position.set(Math.sin(yaw)*s,focus+Math.sin(pitch)*16,Math.cos(yaw)*s);camera.lookAt(0,focus,0);
 if(mesh)mesh.scale.set(1,Y(),1);
 r.render(S,camera);overlay();
}
function remember(key){try{return localStorage.getItem('kakariko-asset-notes:'+key)||'';}catch{return '';}}
async function show(id,v,keep=false){
 const run=++token;
 active=id;
 const a=data[id];
 version=v==='trial'&&a.hasTrial?'trial':'base';
 $('trial').disabled=!a.hasTrial;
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
   const m=parts[version],geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(m.p,3));
   geo.setAttribute('normal',new T.Float32BufferAttribute(m.n,3));
   // Only this asset's new palette is stored as exact sRGB paint.
   const linear=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4;
   const c=id==='bush'&&version==='trial'&&a.palette?m.c.map(linear):m.c;
   geo.setAttribute('color',new T.Float32BufferAttribute(c,3));
   geo.computeBoundingSphere();cache.set(hash,geo);
  }
  mesh=new T.Mesh(cache.get(hash),material);S.add(mesh);$('status').textContent='';
 }
 draw();
}
for(const [id,a] of Object.entries(data)){
 const b=document.createElement('button');b.dataset.asset=id;b.textContent=a.name;b.onclick=()=>show(id,'trial');$('assets').append(b);
}
for(const c of cams)$(c).onclick=()=>look(c);
$('trial').onclick=()=>show(active,'trial',true);$('base').onclick=()=>show(active,'base',true);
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
const requested=new URLSearchParams(location.search).get('asset');
show(Object.hasOwn(data,requested)?requested:'bush','trial');
