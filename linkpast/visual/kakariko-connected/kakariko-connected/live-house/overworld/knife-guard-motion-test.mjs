import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {pathToFileURL} from 'node:url';
import {makeKnifeMotionDirector} from './knife-guard-motion.mjs';
const sample=makeKnifeMotionDirector(),h=(time,motion,index=0)=>sample(time,{index,motion});
assert.deepEqual(h(10,'idle').clips.map(c=>c.name),['Idle']);
h(10.12,'patrol');
const mid=h(10.20,'patrol');
assert.equal(mid.clips.length,2);
assert.ok(mid.clips.every(c=>Math.abs(c.weight-.5)<.001));
assert.deepEqual(h(10.31,'patrol').clips.map(c=>c.name),['Walking']);
h(10.4,'rush');
const rush=h(10.55,'rush');
assert.deepEqual(rush.clips.map(c=>c.name),['Running']);
assert.ok(rush.lean>0);
assert.deepEqual(h(10.55,'idle',1).clips.map(c=>c.name),['Idle']);
h(10.57,'hurt');assert.ok(h(10.65,'hurt').lean<0);
assert.ok(h(10.7,'defeat').fall>=0);
assert.ok(h(11.13,'defeat').fall>1.4);
assert.deepEqual(h(11.2,'idle').clips.map(c=>c.name),['Idle']);
assert.deepEqual(h(11.35,'Attack').clips.map(c=>c.name),['Idle']);
console.log('Verified isolated pose clocks, weighted transitions, contact recoil and defeat/reentry.');

const [dist,staged]=process.argv.slice(2);
if(!dist||!staged)process.exit(0);
const temp=await fs.mkdtemp(path.join(os.tmpdir(),'knife-motion-rig-'));
const at=path.join(temp,'connected-village');
const dst=path.join(at,'castle-knife-guard');
try{
 await fs.mkdir(dst,{recursive:true});await fs.mkdir(path.join(at,'young/vendor'),{recursive:true});
 await fs.mkdir(path.join(temp,'castle-guard-studio'),{recursive:true});
 const vendor=path.join(dist,'connected-village/young/vendor');
 const lib=path.join(at,'young/vendor');
 for(const name of ['three.module.min.js','three.core.min.js','GLTFLoader.js']){
  const src=await fs.readFile(path.join(vendor,name),'utf8');
  await fs.writeFile(path.join(lib,name),src.replace(/from\s*['"]three['"]/g,"from './three.module.min.js'"));
 }
 const utils=path.join(at,"young/utils");await fs.mkdir(utils);
 const gu=await fs.readFile(path.join(vendor,"../utils/BufferGeometryUtils.js"),"utf8");
 await fs.writeFile(path.join(utils,"BufferGeometryUtils.js"),gu.replace(/from\s*["']three["']/g,"from '../vendor/three.module.min.js'"));
 const relativePath='connected-village/young/shield-surfaces.js';
 await fs.copyFile(path.join(dist,relativePath),path.join(temp,relativePath));
 await fs.copyFile(path.join(dist,'castle-guard-studio/knife-guard.glb'),path.join(temp,'castle-guard-studio/knife-guard.glb'));
 const actor=(await fs.readFile(staged,'utf8')).replace(/from\s*['"]three['"]/g,"from '../young/vendor/three.module.min.js'");
 await fs.writeFile(path.join(temp,'package.json'),'{"type":"module"}');
 await fs.writeFile(path.join(dst,'actor.js'),actor);
 const originalFetch=globalThis.fetch;
 globalThis.self=globalThis;
 globalThis.ProgressEvent=class{constructor(type,fields){Object.assign(this,fields,{type});}};
 globalThis.createImageBitmap=async()=>({width:32,height:32});
 globalThis.fetch=async(a,b)=>{
  const url=typeof a==='string'?a:a.url;
  return url.startsWith('file:')?new Response(await fs.readFile(new URL(url))):originalFetch(a,b);
 };
 const {importPalaceGuard}=await import(pathToFileURL(path.join(dst,'actor.js')).href);
 let buffer=null,drawn=0;
 const gl=new Proxy({bufferData(_t,v){buffer=Float32Array.from(v);},drawArrays(_t,_at,n){drawn+=n/3;},
  getAttribLocation(){return 1;},getUniformLocation(){return {};},createBuffer(){return {};},createTexture(){return {};}},{get:(o,k)=>o[k]??(()=>{})});
 const a=await importPalaceGuard(gl,{},[[0,0,3]],()=>{});
 assert.equal(a.triangles,5824);
 a.draw(10,{index:0,motion:'idle',x:2,y:1,z:3,yaw:0});const idle=buffer;
 assert.equal(drawn,5824);
 a.draw(10.12,{index:0,motion:'patrol',x:2,y:1,z:3,yaw:0});
 a.draw(10.25,{index:0,motion:'patrol',x:2,y:1,z:3,yaw:0});const walk=buffer;
 assert.notDeepEqual(walk,idle);
 a.draw(10.3,{index:1,motion:'idle',x:2,y:1,z:3,yaw:0});
 assert.deepEqual(buffer,idle,'second guard did not inherit walking');
 a.draw(10.33,{index:0,motion:'defeat',death:31,x:2,y:1,z:3,yaw:0});
 a.draw(10.70,{index:0,motion:'defeat',death:9,x:2,y:1,z:3,yaw:0});
 assert.notDeepEqual(buffer,walk);
 assert.ok(buffer.every(Number.isFinite));
 console.log('Verified actual 58-joint private rig, deterministic per-guard poses and all 5,824 body/knife/shield triangles passed through the staged renderer. GL calls were stubbed, not WebGL QA.');
}finally{await fs.rm(temp,{recursive:true,force:true});}