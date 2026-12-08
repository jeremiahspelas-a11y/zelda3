import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const base=process.argv[2]?pathToFileURL(resolve(process.argv[2],'young')+'/'):new URL('../../dist/connected-village/young/',import.meta.url);
const three=new URL('vendor/three.module.min.js',base).href;
registerHooks({resolve:(s,c,next)=>s==='three'?{url:three,shortCircuit:true}:next(s,c)});
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:16,height:16});
globalThis.ProgressEvent=class {constructor(kind,p){Object.assign(this,p);}};
const get=globalThis.fetch;
globalThis.fetch=async(src,opts)=>{
 const u=new URL(src?.url??src);
 if(u.protocol!=='file:')return get(src,opts);
 const f=await fs.readFile(u);
 return new Response(f,{headers:{'Content-Length':String(f.length)}});
};
const T=await import(three),{GLTFLoader}=await import(new URL('vendor/GLTFLoader.js',base));
const {prepareSwordEdge,bladeRoll,rotateSwordVertex,BLADE_SOCKET}=await import(new URL('sword-edge.js',base));
const src=await new GLTFLoader().loadAsync(new URL('oot-22deba2f42229ddd.glb',base).href);
let bones;src.scene.traverse(n=>{if(n.isSkinnedMesh)bones=n.skeleton.bones;});
const names=new Map(src.animations.map(c=>[c.name,c]));
const prefix='gPlayerAnim_link_',keys=['fighter_normal_kiru','fighter_Lside_kiru','fighter_Rside_kiru','fighter_pierce_kiru','fighter_Lpower_jump_kiru','fighter_Lpower_jump_kiru_hit','fighter_rolling_kiru'];
const clips=keys.map(a=>prefix+a);
const before=bones.map(b=>[...b.position,...b.quaternion,...b.scale]);
const profiles=prepareSwordEdge(T,src.scene,bones,names,clips);
assert.deepEqual(bones.map(b=>[...b.position,...b.quaternion,...b.scale]),before,'restored artist skeleton');
const hand=bones.find(b=>b.name.includes('LeftHand')),origin=bones.find(b=>b.name.includes('RootLimb'));
const mix=new T.AnimationMixer(src.scene);
for(const [n,k] of clips.entries()){
 const clip=names.get(k),p=profiles.get(k);
 if(n===3){assert(!p&&bladeRoll(profiles,k,.1)===0,'thrust is edge-independent');continue;}
 assert(p&&p.roll.every(Number.isFinite)&&Math.abs(p.roll[0])<1e-7&&Math.abs(p.roll.at(-1))<1e-7);
 const a=mix.clipAction(clip).setLoop(T.LoopOnce,1).play();
 const tip=new T.Vector3(),root=new T.Vector3(),v=new T.Vector3(),Q=new T.Quaternion();
 const sample=t=>{a.time=Math.max(0,Math.min(clip.duration-.00001,t));mix.update(0);src.scene.updateMatrixWorld(true);
  return tip.set(1.8,BLADE_SOCKET.y,BLADE_SOCKET.z).applyMatrix4(hand.matrixWorld).sub(origin.getWorldPosition(root)).clone();};
 let native=0,fitted=0,cap=0,delta=0,weight=0;
 for(let i=5;i<45;i++){
  const t=clip.duration*i/50,d=.011;
  const lo=sample(t-d),hi=sample(t+d);sample(t);
  v.subVectors(hi,lo).applyQuaternion(hand.getWorldQuaternion(Q).invert());
  const speed=Math.hypot(v.y,v.z);
  if(speed<.005)continue;
  const roll=bladeRoll(profiles,k,t),s=Math.sin(roll),c=Math.cos(roll);
  native+=Math.abs(v.y);fitted+=Math.abs(v.y*c+v.z*s);weight+=speed;
  cap=Math.max(cap,Math.abs(roll));delta=Math.max(delta,Math.abs(roll-bladeRoll(profiles,k,t-.010)));
 }
 a.stop();mix.uncacheAction(clip);
 assert(weight>0);
 assert(delta<.163,'blade roll must remain continuous at render speeds');
 console.log(keys[n],JSON.stringify({native:+(native/weight).toFixed(3),fitted:+(fitted/weight).toFixed(3),maxRoll:+cap.toFixed(3),max10ms:+delta.toFixed(3)}));
 if(n<=2)assert(fitted>=native*.995,'edge alignment declined relative to original');
}
for(const a of [0,Math.PI*.25,Math.PI*.5,-.7]){
 const h=new T.Vector3(.45,BLADE_SOCKET.y,BLADE_SOCKET.z),edge=h.clone().add(new T.Vector3(0,.14,0));
 assert(rotateSwordVertex(h,Math.sin(a),Math.cos(a)).distanceTo(h)<1e-8);
 const b=rotateSwordVertex(edge,Math.sin(a),Math.cos(a));
 assert(Math.abs(h.distanceTo(b)-.14)<1e-7&&Math.abs(b.x-h.x)<1e-9);
}
const {advanceShot}=await import(new URL('equipment.js',base));
const marker={time:0,duration:.33,mark:{at:.1,event:'sword.contact'}};
const events=[];
advanceShot(marker,.04,e=>events.push(e));assert.deepEqual(events,[]);
advanceShot(marker,.061,e=>events.push(e));advanceShot(marker,.10,e=>events.push(e));
assert.deepEqual(events,['sword.contact'],'one contact at the existing gameplay crossing');
