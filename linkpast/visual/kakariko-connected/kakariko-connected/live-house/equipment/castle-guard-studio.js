import * as T from 'three';
import {GLTFLoader} from '../connected-village/young/vendor/GLTFLoader.js';
import {rigSentinel} from './studio-actor.js';
const $=id=>document.getElementById(id),vbox=$('view'),stat=$('status'),clips=$('clip'),out=$('export'),ref=$('reference');
const display={'green-soldier':'Green Soldier','blue-soldier':'Blue Soldier','knife-guard':'Knife Guard'};
const colors={'green-soldier':0x8cde31,'blue-soldier':0xb594ff,'knife-guard':0x8cde31};
const gl=new T.WebGLRenderer({antialias:true,alpha:false});
gl.setPixelRatio(Math.min(devicePixelRatio||1,1.5));gl.setClearColor(0x223443);
const canvas=gl.domElement;canvas.setAttribute('aria-label','Drag to orbit the mounted guard model');vbox.append(canvas);
const scene=new T.Scene(),stage=new T.Group(),camera=new T.PerspectiveCamera(32,1,.06,25),loader=new GLTFLoader();
scene.add(stage,new T.HemisphereLight(0xf1f8ff,0xa5abb8,2.55));
for(const [c,intensity,xyz] of [[0xffecd7,2.1,[3,5,4]],[0xd1e1ff,2.3,[-3,4,-3]]]){
 const l=new T.DirectionalLight(c,intensity);l.position.set(...xyz);scene.add(l);
}
const ring=new T.Mesh(new T.CylinderGeometry(.63,.68,.07,32),new T.MeshStandardMaterial({color:0x485362}));
ring.position.y=-.038;scene.add(ring);
let chosen=null, current=null, stamp=0, yaw=0,pitch=.08,last=0,time=0,paused=false,drag=null;
function gear(variant){
 const small=variant==='knife-guard',sword=new T.Group(),shield=new T.Group();
 sword.name=small?'Short dagger':'Soldier sword';shield.name=small?'No shield':'Compact soldier shield';
 const colors3=[0xf6f7fa,colors[variant],0xe9a456,0x60362a,0xffffff];
 const add=(root,geometry,color,pos,rot)=>{
  const m=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.54,metalness:.08}));
  m.position.set(...pos);if(rot)m.rotation.set(...rot);root.add(m);return m;
 };
 const q=(w,d,y)=>[[-w,y,0],[0,y,d],[w,y,0],[0,y,-d]];
 const length=small?.257:.540,baseY=small?.056:.085,r0=q(small?.051:.061,.023,baseY),r1=q(small?.044:.05,.016,length),tip=[0,length+(small?.079:.124),0],tris=[[],[]];
 for(let i=0;i<4;i++){const n=(i+1)%4;tris[i%2].push(...r0[i],...r0[n],...r1[n],...r0[i],...r1[n],...r1[i],...r1[i],...r1[n],...tip);}
 tris[0].push(...r0[0],...r0[2],...r0[1],...r0[0],...r0[3],...r0[2]);
 for(let i=0;i<2;i++){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(tris[i],3));g.computeVertexNormals();add(sword,g,colors3[i],[0,0,0]);}
 add(sword,new T.CylinderGeometry(.024,.022,small?.10:.144,8),colors3[3],[0,-.023,0]);
 add(sword,new T.BoxGeometry(small?.09:.152,.036,.045),colors3[2],[0,baseY-.013,0]);
 add(sword,new T.IcosahedronGeometry(.031,0),colors3[2],[0,small?-.086:-.104,0]);
 if(!small){
  const points=[[0,.277],[.145,.239],[.181,.151],[.159,-.132],[.101,-.217],[0,-.258],[-.101,-.217],[-.159,-.132],[-.181,.151],[-.145,.239]];
  const rows=[[.98,.018],[1,.044],[.86,.068],[.80,.064]];
  const xyz=(r,i)=>[points[i][0]*rows[r][0],points[i][1]*rows[r][0],rows[r][1]];
  const face=[],edge=[],wood=[];
  for(let i=0;i<points.length;i++){
   const j=(i+1)%points.length;
   for(let r=0;r<3;r++){const verts=r===0?wood:edge;verts.push(...xyz(r,j),...xyz(r,i),...xyz(r+1,i),...xyz(r,j),...xyz(r+1,i),...xyz(r+1,j));}
   face.push(0,0,.091,...xyz(3,j),...xyz(3,i));
   wood.push(0,0,.018,...xyz(0,i),...xyz(0,j));
  }
  for(const [points,color] of [[face,0xf6e9db],[edge,0xd3834f],[wood,0x794329]]){
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.computeVertexNormals();add(shield,g,color,[0,0,0]).material.side=T.DoubleSide;
  }
  add(shield,new T.IcosahedronGeometry(.050,1).scale(1,1,.38),0xfff2de,[0,.12,.093]);
  for(const y of [-.087,.076])add(shield,new T.BoxGeometry(.133,.024,.031),0x56352b,[0,y,.015]);
 }
 return {sword,shield};
}
const manifest=await fetch('./variants.json').then(r=>r.json());
function release(rig){
 rig?.root.traverse(o=>{if(o.isMesh){o.geometry?.dispose();for(const m of [].concat(o.material??[])){for(const k of ['map','normalMap','roughnessMap','metalnessMap'])m[k]?.dispose();m.dispose();}}});
}
async function choose(which){
 if(chosen===which)return;chosen=which;const id=++stamp;stat.textContent='Loading '+display[which]+'…';out.hidden=true;
 for(const b of document.querySelectorAll('[data-variant]'))b.setAttribute('aria-pressed',String(which===b.dataset.variant));
 try{
   const file=which+'.glb',src=await loader.loadAsync(file);
   const r=rigSentinel(src,()=>gear(which));if(id!==stamp){release(r);return;}
   if(current){stage.remove(current.root);release(current);}
   current=r;
   const box=new T.Box3().setFromObject(r.skin[0],true),height=manifest[which].height;
   const scale=height/(box.max.y-box.min.y);
   r.root.scale.multiplyScalar(scale);r.root.position.y-=box.min.y*scale;stage.add(r.root);
   const opts=src.animations.map(a=>{const o=document.createElement('option');o.value=a.name;o.textContent=a.name.replaceAll('_',' ');return o;});
   clips.replaceChildren(...opts);clips.value='Idle';time=0;
   ref.src='../castle-enemy-refs/'+which+'.png';ref.alt='Original '+display[which]+' four-facing sprite reference';
   out.href=file;out.hidden=false;stat.textContent=display[which]+' · '+manifest[which].id+' · 58 joints · '+(manifest[which].shield?'Sword + shield':'Short dagger, no shield');
   document.documentElement.dataset.ready=which;document.documentElement.dataset.clips=String(src.animations.length);
 }catch(err){if(id===stamp){chosen=null;stat.textContent='Could not load '+display[which]+'. Tap the model name to retry.';}console.error(err);}
}
for(const b of document.querySelectorAll('[data-variant]'))b.onclick=()=>choose(b.dataset.variant);
for(const b of document.querySelectorAll('[data-angle]'))b.onclick=()=>{yaw=Number(b.dataset.angle);pitch=.065;};
clips.onchange=()=>{time=0;};
$('pause').onclick=e=>{paused=!paused;e.target.setAttribute('aria-pressed',String(paused));e.target.textContent=paused?'Play':'Pause';};
canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);};
canvas.onpointermove=e=>{if(!drag)return;yaw-=(e.clientX-drag[0])*.011;pitch=Math.max(-.80,Math.min(.95,pitch+(e.clientY-drag[1])*.009));drag=[e.clientX,e.clientY];};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>{drag=null;};
function frame(ms){
 requestAnimationFrame(frame);const dt=Math.min(.05,(ms-last)*.001);last=ms;if(!paused)time+=dt;
 const w=canvas.clientWidth,h=canvas.clientHeight;
 if(!w||!h)return;
 if(canvas.width!==Math.floor(w*gl.getPixelRatio())||canvas.height!==Math.floor(h*gl.getPixelRatio()))gl.setSize(w,h,false);
 const fit=1.01, r=Math.max(4.0, 3.10/(w/h));
 camera.aspect=w/h;camera.position.set(r*Math.sin(yaw)*Math.cos(pitch),fit+r*Math.sin(pitch),r*Math.cos(yaw)*Math.cos(pitch));camera.lookAt(0,fit,0);camera.updateProjectionMatrix();
 current?.pose(time,false,clips.value);gl.render(scene,camera);
}
requestAnimationFrame(frame);
await choose('green-soldier');
