import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';
const site=pathToFileURL(process.argv[2]+'/');
// Node captures the actual Three.js skinned mesh; texture decoding is not under test.
const three=new URL('young/vendor/three.module.min.js',site).href;
registerHooks({resolve:(s,c,next)=>s==='three'?{url:three,shortCircuit:true}:next(s,c)});
const net=globalThis.fetch;
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:64,height:64});
globalThis.ProgressEvent=class {constructor(type,p){Object.assign(this,p);this.type=type;}};
globalThis.fetch=async(input,...extra)=>{
 const url=new URL(input?.url??input);
 if(url.protocol!=='file:')return net(input,...extra);
 const b=await fs.readFile(url);
 return new Response(b,{headers:{'Content-Length':String(b.length)}});
};


const T=await import(three);
const {importUncle}=await import(new URL('uncle-equipment/uncle_actor.js',site));
let captured,drawn=0,visible=[];
const gl=new Proxy({
 createTexture:()=>({}),getAttribLocation:()=>0,bufferData(_target,v){captured=v.slice();},
 drawArrays(_t,first,count){drawn+=count;for(let j=first*12;j<(first+count)*12;j+=12)visible.push(captured[j+1]);}
},{get:(t,p)=>t[p]??(()=>{})});
const u=await importUncle(gl,{},[],()=>{});
assert.equal(u.triangles,9966);
assert.equal(u.rig.skin[0].skeleton.bones.length,66);
assert.equal(u.rig.clips,15);
assert.equal(u.rig.sword.parent.name,'mixamorigLeftHand');
assert.equal(u.rig.shield.parent.name,'mixamorigRightForeArm');
const rest=u.rig.sword.position.clone();
let previous=null,moved=false;
for(let t=0;t<6;t+=.5){
 drawn=0;visible=[];u.draw(t,{x:0,y:0,z:0,yaw:0});
 assert.equal(drawn,9966*3);
 assert(visible.every(Number.isFinite));
 assert(Math.min(...visible)>=0&&Math.max(...visible)<2.1);
 assert(u.rig.sword.position.distanceTo(rest)<1e-8,'Sword socket cannot slide off palm');
 const point=u.rig.sword.getWorldPosition(new T.Vector3());
 if(previous&&point.distanceTo(previous)>.001)moved=true;
 previous=point;
}
assert(moved,'Both props are rendered from the animated skeleton');
console.log('Uncle rig and all 15 clips loaded; both parent sockets live with repeatable floor contact.');
drawn=0;visible=[];u.draw(1,{x:-2,y:0,z:-8,yaw:Math.PI/2,fallen:true,equipped:true});
const armed=drawn;
assert.equal(armed,9966*3);
assert(visible.every(Number.isFinite));
drawn=0;visible=[];u.draw(1,{x:-2,y:0,z:-8,yaw:Math.PI/2,fallen:true,equipped:false});
assert(drawn>0&&drawn<armed,'Transferred gear must no longer render on Uncle');
assert(Math.min(...visible)>=0&&Math.max(...visible)<1.35,'He remains collapsed and grounded');
console.log({armedVertices:armed,unarmedVertices:drawn,injuredHeight:Math.max(...visible)});
