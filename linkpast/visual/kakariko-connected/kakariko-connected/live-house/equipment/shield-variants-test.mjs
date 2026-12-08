import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
const base=pathToFileURL(process.argv[2]+'/'), t=new URL('connected-village/young/vendor/three.module.min.js',base).href;
registerHooks({resolve:(s,c,next)=>s==='three'?{url:t,shortCircuit:true}:next(s,c)});
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:64,height:64});
globalThis.ProgressEvent=class {constructor(type,p){Object.assign(this,p);this.type=type;}};
const native=fetch;globalThis.fetch=async(input,...args)=>{const u=new URL(input?.url??input);if(u.protocol!=='file:')return native(input,...args);const b=await fs.readFile(u);return new Response(b,{headers:{'Content-Length':String(b.length)}})};
const T=await import(t), {GLTFLoader}=await import(new URL('connected-village/young/vendor/GLTFLoader.js',base)), {rigSentinel,buildStudioGear}=await import(new URL('castle-guard-studio/studio-actor.js',base));
const {makeShieldSurfaces,buildSoldierShield,SOLDIER_FIT}=await import(new URL('connected-village/young/shield-surfaces.js',base));
const {STARTER_PIXELS}=await import(new URL('connected-village/young/starter-pixels.js',base));
const {mountStarterGear}=await import(new URL('connected-village/young/starter-gear.js',base));
const {importYoungLink}=await import(new URL('connected-village/young/actor.js',base));
const loader=new GLTFLoader(),v=new T.Vector3(),f=SOLDIER_FIT;
for(const kind of ['soldier','fighter']){
 const parts=makeShieldSurfaces(T,kind,STARTER_PIXELS.shield.palette),total=parts.reduce((s,m)=>s+m.geometry.index.count/3,0);
 assert(total>200&&total<1200);
 for(const {geometry:g} of parts)assert(g.attributes.position.array.every(Number.isFinite)&&g.attributes.normal.array.every(Number.isFinite));
 assert.equal(parts.filter(m=>m.name.match(/inset|emblem/)).length,1);
}
let frames=0,clearanceSamples=0,soldierVertices,referenceBlade;
const roster=JSON.parse(await fs.readFile(new URL('castle-guard-studio/variants.json',base),'utf8'));
assert(Object.values(roster).every(v=>v.height===1.92&&v.shield===true));
for(const id of ['green-soldier','blue-soldier','knife-guard']){
 const asset=await loader.loadAsync(new URL('castle-guard-studio/'+id+'.glb',base).href);
 const gear=buildStudioGear(id),{shield,sword}=gear;
 const blade=new T.Box3().setFromObject(sword,true);
 if(id==='green-soldier')referenceBlade=blade.max.y;
 if(id==='knife-guard')assert(blade.max.y/referenceBlade>.47&&blade.max.y/referenceBlade<.54);
 const rig=rigSentinel(asset,()=>gear);
 assert.equal(asset.animations.length,12);
 const socket=rig.root.getObjectByName('mixamorigLeftForeArm'),hand=rig.root.getObjectByName('mixamorigLeftHand');
 assert.equal(shield.children.filter(o=>o.name.includes('leather loop')).length,2);
 const vertexData=rig.skin[0].geometry.attributes.position.array;
 if(!soldierVertices)soldierVertices=vertexData;
 else assert.deepEqual(vertexData,soldierVertices,'Variants share full-size geometry without narrowing or scaling');
 assert.deepEqual(rig.root.scale.toArray(),[1,1,1]);
 assert.equal(shield.parent,socket);
 const m=rig.skin[0],p=m.geometry.attributes,joints=new Set(m.skeleton.bones.flatMap((o,i)=>/Left(?:ForeArm|Hand)$/.test(o.name)?[i]:[]));
 const armor=Array.from({length:p.position.count},(_,i)=>i).filter(i=>[0,1,2,3].reduce((w,k)=>
  w+(joints.has(p.skinIndex.array[i*4+k])?p.skinWeight.array[i*4+k]:0),0)>=.4);
 const inv=new T.Matrix4();
 for(const clip of asset.animations)for(let i=0;i<36;i++){
  rig.pose(clip.duration*i/36,false,clip.name);
  const a=shield.worldToLocal(socket.getWorldPosition(new T.Vector3())), b=shield.worldToLocal(hand.getWorldPosition(new T.Vector3()));
  assert(Math.abs(a.y)<1e-6&&Math.abs(b.y)<1e-6);
  assert(Math.abs(a.z-f.centerZ)<1e-6&&Math.abs(b.z-f.centerZ)<1e-6);
  assert(a.x>f.loopX+f.halfWidth&&b.x<-(f.loopX+f.halfWidth),'both openings lie between elbow and wrist');
  if(clip.name==='Combat_Stance')assert(shield.localToWorld(v.set(0,1,0)).y-shield.localToWorld(new T.Vector3()).y>.26,'crest faces up in default stance');
  inv.copy(shield.matrixWorld).invert();
  for(const j of armor){
   v.fromBufferAttribute(p.position,j);m.applyBoneTransform(j,v).applyMatrix4(m.matrixWorld).applyMatrix4(inv);
   if(Math.abs(Math.abs(v.x)-f.loopX)>f.halfWidth)continue;
   const insideBack=.008-f.depth*Math.sqrt(Math.max(0,1-(v.y/f.height)**2))+.008;
   assert(Math.abs(v.y)<f.height&&v.z>=insideBack-.002&&v.z<.002,'sampled plating fits inside loop clearance');
   clearanceSamples++;
  }
  frames++;
 }
}
const bones=['LeftHandLimb','RightHandLimb','BackLimb'].map(name=>{const b=new T.Bone();b.name=name;b.updateMatrixWorld(true);return b;});
const parts=[],stats=mountStarterGear(T,parts,bones);assert(stats.shieldTriangles>200&&stats.shieldTriangles<1200);
const held=parts.filter(p=>p.gear==='shield-hand'),back=parts.filter(p=>p.gear==='shield-back');
assert.deepEqual(held.map(p=>p.color),back.map(p=>p.color));assert(held.every(p=>p.bone===bones[1]));assert(back.every(p=>p.bone===bones[2]));
const normals=new T.Vector3(),va=new T.Vector3(),vb=new T.Vector3(),vc=new T.Vector3();
for(const m of [...held,...back]){
 const indices=m.index.array;
 for(let i=0;i<indices.length;i+=3){
  va.fromBufferAttribute(m.p,indices[i]);vb.fromBufferAttribute(m.p,indices[i+1]);vc.fromBufferAttribute(m.p,indices[i+2]);normals.fromBufferAttribute(m.n,indices[i]);
  assert(vb.sub(va).cross(vc.sub(va)).dot(normals)>=-1e-6,'mount preserves facing after mirror');
 }
}
let draws=0;
const gl=new Proxy({getAttribLocation:()=>0,createTexture:()=>({}),getUniformLocation:()=>1,createBuffer:()=>1,
 drawArrays(_type,_first,count){draws+=count;}},{get:(o,k)=>o[k]??(()=>{})});
const link=await importYoungLink(gl,{},[],()=>{},1.55);
const position={x:0,y:0,z:0,yaw:0,moving:false,running:false,drop:false};
link.draw(.1,{...position,hasGear:false});const unarmed=draws;draws=0;
const rest=link.draw(.2,{...position,hasGear:true});assert.equal(rest.shieldPlacement,'back');assert(draws>unarmed+stats.shieldTriangles*3);
link.guard(true);draws=0;
const guard=link.draw(.3,{...position,hasGear:true});assert.equal(guard.shieldPlacement,'hand');assert(draws>unarmed+stats.shieldTriangles*3);
assert(clearanceSamples>1e4);
console.log({frames,clearanceSamples,linkShieldTriangles:stats.shieldTriangles,unarmedVertices:unarmed,armedVertices:draws,guard:guard.shieldPlacement});
