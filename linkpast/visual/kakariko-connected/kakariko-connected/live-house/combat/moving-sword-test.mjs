import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const dir=process.argv[2];if(!dir)throw Error('Pass deployed connected-village directory');
const T=await import(pathToFileURL(path.resolve(dir,'young/vendor/three.module.min.js')));
const source=fs.readFileSync(new URL('./moving-sword.js',import.meta.url),'utf8');
const {movingSwordPace,movingSwordLayer,swordGaitWeights}=new Function(source+'\nreturn {movingSwordPace,movingSwordLayer,swordGaitWeights}')();
const glb=fs.readFileSync(path.resolve(dir,'young/oot-22deba2f42229ddd.glb'));
const size=glb.readUInt32LE(12),json=JSON.parse(glb.subarray(20,20+size)),bin=glb.subarray(28+size);
function floats(id){
 const a=json.accessors[id],v=json.bufferViews[a.bufferView],len=a.type==='VEC4'?4:1;
 assert.equal(a.componentType,5126);const arr=[];
 for(let i=0;i<a.count;i++)for(let j=0;j<len;j++)arr.push(bin.readFloatLE((v.byteOffset??0)+(a.byteOffset??0)+i*(v.byteStride??4*len)+j*4));
 return arr;
}
const names=new Map(),gaits=['normal_walk','anchor_back_walk','fighter_side_walkL_long','fighter_side_walkR_long'];
const legs=json.nodes.filter(n=>/(?:Thigh|Shin|Foot)Limb$/.test(n.name));
const bones=legs.concat(json.nodes.filter(n=>/HandLimb$/.test(n.name))).map(n=>{const b=new T.Bone();b.name=n.name;return b});
for(const name of gaits){
 const a=json.animations.find(a=>a.name==='gPlayerAnim_link_'+name);assert.ok(a);
 const t=a.channels.filter(c=>c.target.path==='rotation'&&legs.includes(json.nodes[c.target.node])).map(c=>{
  const s=a.samplers[c.sampler];return new T.QuaternionKeyframeTrack(json.nodes[c.target.node].name+'.quaternion',floats(s.input),floats(s.output));
 });
 assert.equal(t.length,6);
 names.set(name,new T.AnimationClip(name,-1,t));
}
assert.equal(movingSwordPace('overhead',{time:.06,recovery:false}),.64);
assert.equal(movingSwordPace('overhead',{time:.18,recovery:true}),1);
assert.equal(movingSwordPace('propLift',{time:.06}),0);
assert.equal(movingSwordPace('spinCut',{time:.06}),0);
assert.equal(movingSwordPace('jumpCut',{time:.06}),1);
assert.deepEqual(swordGaitWeights(-1,0,0),[0,0,1,0]);
assert.deepEqual(swordGaitWeights(1,-1,0),[0,.5,0,.5]);
const l=movingSwordLayer(T,bones,names,gaits);
const pump=(x,z,params={})=>{l.restore();l.update({x,z,yaw:0,dt:.033,moving:true,active:true,disabled:false,...params})};
const initial=bones.map(b=>b.quaternion.clone());
pump(1,1);pump(1,1.04);pump(1,1.08);
assert.ok(bones.slice(0,6).some((b,i)=>b.quaternion.angleTo(initial[i])>.01));
assert.ok(bones.slice(6).every((b,i)=>b.quaternion.equals(initial[6+i])));
l.restore();assert.ok(bones.every((b,i)=>b.quaternion.equals(initial[i])));
for(let i=0;i<8;i++)pump(1,1.08,{moving:false});
assert.ok(bones.every((b,i)=>b.quaternion.equals(initial[i])));
pump(1,1.14);pump(1,1.24);pump(1,1.3,{disabled:true});
assert.ok(bones.every((b,i)=>b.quaternion.equals(initial[i])));
console.log('Four real GLB gait tracks, collision-stop decay, upper-body untouched, and special-action gates verified.');
