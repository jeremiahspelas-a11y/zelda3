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
// Tile order: frame elevation, right return, left return, crown, door elevation.
const woodAtlas=new T.Texture();
let requestedWood=false;
function loadWood(){
 if(requestedWood)return;requestedWood=true;
 const image=new Image();
 image.onload=()=>{woodAtlas.image=image;woodAtlas.needsUpdate=true;woodAtlas.minFilter=T.LinearMipmapLinearFilter;woodAtlas.magFilter=T.LinearFilter;woodAtlas.anisotropy=Math.min(4,r.capabilities?.getMaxAnisotropy()??1);draw();};
 image.src='./door-wood-atlas.png?v=crown-wrap';
}
const woodMaterial=new T.ShaderMaterial({
 name:'Kakariko door realistic wood',vertexColors:true,side:T.DoubleSide,uniforms:{art:{value:woodAtlas},slab:{value:new T.Vector2()}},
 vertexShader:`
 attribute float region;
 attribute vec3 finishPosition;
 attribute vec3 trimWrap;
 varying vec3 contour;
 varying vec3 paint,p,n,nv,k,f,view;
 varying float part;
 uniform vec2 slab;
 void main(){
  paint=color;p=finishPosition;n=normal;nv=normalMatrix*normal;part=region;contour=trimWrap;
  k=(viewMatrix*vec4(-.48,.69,.64,0.)).xyz;f=(viewMatrix*vec4(.69,.49,-.48,0.)).xyz;
  vec3 pos=position;
  if(region>2.5&&region<3.5){
   // Rebuild the painted recess as shading, not the old stepped tile relief.
   pos.z=n.z>0.?slab.x:slab.y;
   n=vec3(0.,0.,n.z>0.?1.:-1.);nv=normalMatrix*n;
  }
  vec4 mv=modelViewMatrix*vec4(pos,1.);view=-mv.xyz;gl_Position=projectionMatrix*mv;
 }`,
 fragmentShader:`
 uniform sampler2D art;
 varying vec3 contour;
 varying vec3 paint,p,n,nv,k,f,view;
 varying float part;
 float sat(float x){return clamp(x,0.,1.);}
 vec3 sampleArt(float tile,vec2 xy){
  vec2 uv=(clamp(xy,0.,1.)* .96+.02);
  return pow(texture2D(art,vec2((tile+uv.x)/5.,1.-uv.y)).rgb,vec3(2.2));
 }
 float wood(vec2 q){
  vec2 knot=q-vec2(.15,.85);
  float d=length(knot*vec2(3.2,1.));
  float offset=.014*sin(q.y*5.+q.x*4.)+.009*sin(q.y*12.-q.x*9.)
     +.055*exp(-7.*d)*sin(atan(knot.y,knot.x)*2.);
  float bands=(q.x+offset)*35.+.24*sin(q.y*23.+q.x*18.);
  float strands=sin(6.283185*bands);
  float pores=sin(6.283185*(bands*2.7+.1*sin(q.y*80.)));
  float fade=1.-smoothstep(.22,.75,fwidth(bands));
  float growth=sin(bands*.77+.51*sin(q.x*22.+q.y*3.));
  return .46*growth+fade*(.37*strands+.17*pores);
 }
 void main(){
  vec3 N=normalize(nv)*(gl_FrontFacing?1.:-1.);
  vec3 a=abs(normalize(n));
  vec2 face=vec2((p.x+.92)/1.84,(1.67-p.y)/1.75);
  vec2 side=vec2((p.z+.19)/.39,(1.67-p.y)/1.75);
  vec2 cap=vec2((p.x+.92)/1.84,(.20-p.z)/.39);
  vec3 base=paint;
  if(part>.5&&part<3.5){
   if(part>1.5)base=mix(paint,sampleArt(4.,face),smoothstep(.5,.93,a.z));
   else{
    vec3 w=pow(a,vec3(7.));w/=max(.0001,w.x+w.y+w.z);
    vec3 coat=sampleArt(0.,face)*w.z+sampleArt(n.x>0.?1.:2.,side)*w.x+sampleArt(3.,cap)*w.y;
    base=mix(coat,paint,.055*(1.-smoothstep(.9,1.,a.z)));
    float ink=(1.-smoothstep(.021,.043,max(paint.r,max(paint.g,paint.b))))*(1.-max(a.x,max(a.y,a.z)));
    base=mix(base,paint,ink*1.55);
    if(contour.z>.5){
     // Every cross-section reads the same continuous spot on both faces.
     // No separate projection on the crown or shoulder can shift the bands.
     vec2 along=vec2((contour.x+.92)/1.84,(1.67-contour.y)/1.75);
     base=mix(sampleArt(0.,along),paint,ink*1.55);
    }
   }
  }
  vec2 q=vec2(mix(p.x,p.z,a.x),mix(p.y,p.z,a.y));
  if(contour.z>.5)q=contour.xy;
  float g=wood(q);
  float dressed=step(5.5,part)*(1.-step(8.5,part)),glazed=step(6.5,part)*(1.-step(7.5,part));
  if(dressed>.5)g=.28*sin(p.x*91.+p.y*59.+sin(p.y*15.))+.21*sin(p.z*44.-p.x*36.+p.y*48.);
  float hardware=max(1.-step(.5,part),step(8.5,part)*(1.-step(9.5,part))+step(10.5,part)*(1.-step(11.5,part)));
  float dark=1.-smoothstep(.026,.12,max(base.r,max(base.g,base.b)));
  base*=1.+g*mix(.26,.085,dressed)*(1.-hardware)*(1.-dark*.60);
  vec3 K=normalize(k), F=normalize(f), H=normalize(K+normalize(view));
  float diffuse=max(0.,dot(N,K))*.76+max(0.,dot(N,F))*.26;
  float micro=sat(dot(N,H)+g*.044*(1.-hardware));
  float gloss=pow(micro,mix(23.,52.,hardware)+g*5.)*mix(.060,.20,max(hardware,dark*.42));
  if(part>4.5)gloss=pow(micro,mix(mix(23.,15.,dressed),62.,max(hardware,glazed))+g*5.)*mix(mix(.060,.028,dressed),.24,max(hardware,glazed));
  if(part>9.5&&part<10.5){
   // Painted green field: opaque pigment, tighter satin reflection, no wood striping.
   float fleck=sin(p.x*114.+p.y*51.)*sin(p.y*139.-p.x*24.);
   base=paint*(1.+.065*fleck);
   gloss=pow(sat(dot(N,H)),36.)*.084;
  }
  if(part>11.5&&part<12.5){
   float wave=.55*sin(p.x*14.+p.z*5.)+.45*sin(p.x*5.-p.z*17.);
   base=paint*(1.+.17*wave);
   gloss=pow(sat(dot(N,H)+wave*.045),32.)*.16;
  }
  if(part>12.5){
   // Pores and low-frequency runoff break up large flat faces. The
   // sprite's stone tones remain the base; moss is mostly near the foot.
   float mottled=.5+.25*sin(p.x*9.+p.z*5.+sin(p.y*11.))+.21*sin(p.z*14.-p.y*7.+p.x*4.);
   float pores=sin(p.x*124.+p.z*69.)*sin(p.y*154.-p.x*97.+p.z*22.);
   float speck=smoothstep(.35,.94,pores)*(1.-smoothstep(.2,.8,fwidth(pores)));
   float damp=smoothstep(.55,1.,mottled)*(1.-smoothstep(.15,.92,p.y))*.33;
   base=paint*(.91+.16*mottled-.11*speck);
   base=mix(base,base*vec3(.67,.96,.61),damp);
   gloss=pow(micro,17.)*.022;
  }
  vec3 lit=base*(.53+diffuse)+vec3(1.,.89,.71)*gloss;
  gl_FragColor=vec4(lit,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`
});
let cel=true,realistic=true;
const hasCel=()=>active==='door'&&version==='trial';
const thresholdFinish=()=>Boolean(data[active].onlyStudy)&&(version==='trial'||Boolean(data[active].hasBefore));
const rearViews=()=>active==='door'||Boolean(data[active].onlyStudy);
const sliding=()=>data[active]?.hinge?.motion==='slide';
function setFinish(enabled,redraw=true){
 cel=enabled;
 $('doorFinish').textContent=cel?(realistic?'Realistic finish: on':'Cel finish: on'):'Original lighting';
 $('doorFinish').setAttribute('aria-pressed',String(cel));
 if(redraw)draw();
}
const cams=['sprite','front','side','top','orbit','inside','backtop','understory'];
let active='bush',version='trial',mode='sprite',yaw=0,pitch=0,mesh=null,cache=new Map(),opacity=0,token=0;
const requests=new Map();
let doorAngle=0,doorOpen=false,swingToken=0;
const showHinge=()=>version==='trial'&&Boolean(data[active]?.hinge);
function swing(open,animate=true){
 if(!showHinge())return;
 const run=++swingToken,from=doorAngle,target=open?(sliding()?1:data[active].hinge.degrees*Math.PI/180):0;
 doorOpen=open;$('swingDoor').textContent=sliding()?(open?'Close sluice':'Open sluice'):(open?'Close door':'Open door');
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
const cutawayView=()=>active==='watergate'&&version==='trial'&&mode==='inside';
function look(name){
 mode=name;
 const p=data[active].angle*Math.PI/180;
 [yaw,pitch]=({sprite:[0,p],front:[0,.04],side:[Math.PI/2,.06],top:[0,1.566],orbit:[active==='watergate'&&version==='trial'?-.65:.62,.49],inside:[Math.PI-.44,.11],backtop:[Math.PI-.33,.61],understory:[.71,-.28]})[name];
 if(cutawayView()){yaw=.34;pitch=.90;}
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
  const pose=cams.includes(mode)?mode:'sprite';
  $('proof').src='./'+active+'-'+version+(hasCel()&&cel?(realistic?'-wood':'-cel'):thresholdFinish()?'-wood':'')+(showHinge()&&doorOpen?'-open':'')+'-'+pose+'.png';return;
 }
 const w=cv.clientWidth||320,h=cv.clientHeight||w;
 r.setSize(w,h,false);
 const cut=cutawayView()&&mesh?.userData.cutaway,midZ=cut?.focus??0;
 const m=cut?2.35:Math.max(x1-x0,H,z1-z0,1)*.72,ratio=w/h;
 camera.left=-m*Math.max(1,ratio);camera.right=-camera.left;
 camera.top=m*Math.max(1,1/ratio);camera.bottom=-camera.top;
 camera.updateProjectionMatrix();
 const focus=cut?-.11*Y():H*.39,s=Math.cos(pitch)*16;
 camera.position.set(Math.sin(yaw)*s,focus+Math.sin(pitch)*16,midZ+Math.cos(yaw)*s);camera.lookAt(0,focus,midZ);
 if(mesh){
  if(mesh.userData.cutaway)mesh.geometry=cut?cut.geometry:mesh.userData.fullExterior;
  mesh.scale.set(1,Y(),1);
  if(hasCel()&&cel&&realistic){
   loadWood();
   woodMaterial.uniforms.slab.value.set(data.door.hinge.leafFace-data.door.hinge.z,data.door.hinge.leafBack-data.door.hinge.z);
  }
  const finish=hasCel()&&cel?(realistic?(woodAtlas.image?woodMaterial:material):celMaterial):thresholdFinish()?woodMaterial:material;
  if(mesh.material!==finish)mesh.traverse(o=>{if(o.isMesh)o.material=finish;});
  if(mesh.userData.pivot)mesh.userData.pivot.rotation.y=-doorAngle;
  for(const part of mesh.userData.parts??[]){
   if(sliding())part.node.position.x=part.x+part.sign*a.hinge.distance*doorAngle;
   else part.node.rotation.y=-doorAngle*part.sign;
  }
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
 $('base').hidden=!!a.onlyStudy&&!a.hasBefore;$('base').textContent=a.hasBefore?'Previous proportions':'Existing mesh';
 $('inside').hidden=!rearViews();$('inside').textContent=id==='watergate'&&version==='trial'?'Interior stairs (cutaway)':'Inside / back';$('backtop').hidden=!rearViews();$('understory').hidden=id!=='tree';$('depthDiagram').hidden=id!=='door';
 $('doorFinish').hidden=!hasCel();setFinish(cel,false);
 ++swingToken;doorOpen=false;doorAngle=0;
 $('doorControls').hidden=!showHinge();$('swingDoor').textContent=sliding()?'Open sluice':'Open door';$('swingDoor').setAttribute('aria-pressed','false');
 $('source').src='./'+(a.sourceImage??id+'.png');$('origin').textContent=a.ref;
 $('traceProof').hidden=!a.traceProof;if(a.traceProof)$('traceProof').href='./'+a.traceProof;
 $('railProof').hidden=!a.railProof;if(a.railProof)$('railProof').href='./'+a.railProof;
 $('seamProof').hidden=!a.seamProof;if(a.seamProof)$('seamProof').href='./'+a.seamProof;
 $('roofProof').hidden=!a.roofProof;if(a.roofProof)$('roofProof').href='./'+a.roofProof;
 $('weatherProof').hidden=!a.weatherProof;if(a.weatherProof)$('weatherProof').href='./'+a.weatherProof;
 $('lengthProof').hidden=!a.lengthProof;if(a.lengthProof)$('lengthProof').href='./'+a.lengthProof;
 $('detailProof').hidden=!a.detailProof;if(a.detailProof)$('detailProof').href='./'+a.detailProof;
 $('fitProof').hidden=!a.fitProof;if(a.fitProof)$('fitProof').href='./'+a.fitProof;
 $('nativeEvidenceRow').hidden=!a.evidence&&!a.fitProof;$('nativeEvidence').hidden=!a.evidence;if(a.evidence)$('nativeEvidence').href='./'+a.evidence;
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
   const c=(version==='trial'||a.hasBefore)&&a.palette?m.c.map(linear):m.c;
   const geo=(start,end)=>{
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(m.p.slice(start,end),3));
    g.setAttribute('normal',new T.Float32BufferAttribute(m.n.slice(start,end),3));
    g.setAttribute('color',new T.Float32BufferAttribute(c.slice(start,end),3));
    if(id==='door'&&version==='trial'){
     const uv=new Float32Array(end-start);
     for(let i=0;i<(m.wrap?.length??0);i+=3){
      const j=m.wrap[i]*3;
      if(j>=start&&j<end)uv.set([m.wrap[i+1],m.wrap[i+2],1],j-start);
     }
     g.setAttribute('trimWrap',new T.Float32BufferAttribute(uv,3));
     g.setAttribute('finishPosition',new T.Float32BufferAttribute(m.p.slice(start,end),3));
     g.setAttribute('region',new T.Float32BufferAttribute(Array.from({length:(end-start)/3},(_,i)=>{
      const j=start+i*3;
      return j<m.frameWoodEnd?1:j>=m.movingStart&&j<m.panelFaceEnd?3:j>=m.movingStart&&j<m.panelWoodEnd?2:0;
     }),1));
    }
    if(Array.isArray(m.surfaces)){
     g.setAttribute('finishPosition',new T.Float32BufferAttribute(m.p.slice(start,end),3));
     g.setAttribute('trimWrap',new T.Float32BufferAttribute(new Float32Array(end-start),3));
     g.setAttribute('region',new T.Float32BufferAttribute(m.surfaces.slice(start/3,end/3),1));
    }
    g.computeBoundingSphere();return g;
   };
   if(showHinge()&&m.parts){
    cache.set(hash,{fixed:geo(0,m.parts[0].start),parts:m.parts.map(o=>{
     const geometry=geo(o.start,o.end);geometry.translate(-o.x,0,-o.z);return {...o,geometry};
    })});
   }else if(showHinge()&&m.movingStart){
    const fixed=geo(0,m.movingStart),leaf=geo(m.movingStart,m.p.length);
    leaf.translate(-a.hinge.x,0,-a.hinge.z);
    cache.set(hash,{fixed,leaf});
   }else cache.set(hash,{fixed:geo(0,m.p.length),cutaway:m.interior?{focus:m.interior.focus,geometry:geo(m.interior.start,m.interior.end)}:null});
  }
  const {fixed,leaf,parts,cutaway}=cache.get(hash);
  mesh=new T.Mesh(fixed,material);
  if(cutaway){mesh.userData.cutaway=cutaway;mesh.userData.fullExterior=fixed;}
  if(leaf){
   const pivot=new T.Group();pivot.position.set(a.hinge.x,0,a.hinge.z);
   pivot.add(new T.Mesh(leaf,material));mesh.add(pivot);mesh.userData.pivot=pivot;
  }
  if(parts)mesh.userData.parts=parts.map(p=>{
   const node=new T.Group();node.position.set(p.x,0,p.z);node.add(new T.Mesh(p.geometry,material));mesh.add(node);
   return {node,sign:p.sign,x:p.x};
  });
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
 yaw+=(e.clientX-drag[0])*.014;pitch=Math.min(1.567,Math.max(active==='tree'?-.40:-.14,pitch+(e.clientY-drag[1])*.014));
 drag=[e.clientX,e.clientY];if(!cutawayView()){mode='drag';for(const c of cams)$(c).setAttribute('aria-pressed','false');}draw();
};
cv.onpointerup=cv.onpointercancel=()=>{drag=null;};
sprite.onload=draw;window.addEventListener('resize',draw);
const query=new URLSearchParams(location.search),requested=query.get('asset'),v=query.get('view');
cel=query.get('finish')!=='classic';realistic=query.get('finish')!=='cel';
await show(Object.hasOwn(data,requested)?requested:'bush','trial');
if(cams.includes(v)&&(v!=='understory'||active==='tree')&&(!['inside','backtop'].includes(v)||rearViews()))look(v);
if(query.has('overlay')){opacity=Math.min(1,Math.max(0,Number(query.get('overlay'))/100||0));$('opacity').value=opacity*100;draw();}
if(query.get('open')==='1')swing(true,false);
