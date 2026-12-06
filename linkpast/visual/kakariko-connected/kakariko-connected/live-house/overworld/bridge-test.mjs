import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
const d='kakariko-reference/private-site/dist/connected-village/',p='kakariko-connected/live-house/';
const html=fs.readFileSync(d+'index.html','utf8'),meta=JSON.parse(html.match(/const WIDE_LIGHT=(.*);/)[1]);
const b=fs.readFileSync(d+'world/light-field.bin');
const prior=execFileSync('git',['-C','kakariko-reference/private-site','show','1a8497f862966da82967c4f2febe8268df5d6d25:dist/connected-village/world/light-field.bin'],{maxBuffer:8*1024*1024});
assert.deepEqual(b,prior,'No original collision, water level or terrain fields may change.');
const {f,drawBridgeKit}=vm.runInNewContext(
 ['underlay/sanctuary.js','overworld/field.js','environment/bridge-kit.js'].map(n=>fs.readFileSync(p+n,'utf8')).join('\n')+
 '\n({f:makeWideLight(meta,b),drawBridgeKit})',{meta,b});
const plan=meta.bridge,{deck:[west,east],run:[start,end],capHeight,rails,channel:[q0,q1]}=plan;
assert.deepEqual(plan.screens,[35,36]);
assert.deepEqual(rails,[[92,93],[99,100]]);
assert(capHeight>.3&&capHeight<.55);
assert.equal(f.bridgeRole(96,17),'deck');
assert.equal(f.bridgeRole(92.5,17),'parapet');
assert.equal(f.bridgeRole(92.5,25),'');
const waterLeft=91.75,waterRight=100.25;
let clearance=Infinity;
for(let z=q0+.25;z<q1;z+=.5){
 const left=f.waterAt(Math.floor((waterLeft+32)*2),Math.floor((z+128)*2));
 const right=f.waterAt(Math.floor((waterRight+32)*2),Math.floor((z+128)*2));
 assert(left<0&&right<0&&left===right&&f.deep(f.at(waterLeft,z))&&f.deep(f.at(waterRight,z)));
 for(const x of [92,100]){
  clearance=Math.min(clearance,f.height(x,z)-plan.deckDepth-left);
 }
}
assert(clearance>.04,"Clearance "+clearance);
for(const [z0,z1] of [[end+.8,start-.8],[start-.8,end+.8]]){
 const x=96,z=z0,next={x,z,y:f.height(x,z)},count=Math.ceil(Math.abs(z1-z0)/.05);
 let q=next;
 for(let i=0;i<count;i++){q=f.step(q,0,(z1-z0)/count);assert.equal(q.reason,'');}
 assert(Math.abs(q.z-z1)<1e-6);
}
for(let z=start+.25;z<end;z+=.5){
 assert.equal(f.castleWallTop(92.5,z),null);assert.equal(f.castleWallTop(99.5,z),null);
 assert(f.step({x:west+.25,z,y:f.height(west+.25,z)},-.75,0).reason);
 assert(f.step({x:east-.25,z,y:f.height(east-.25,z)},.75,0).reason);
}
let faces=0,underside=0,highest=-Infinity,ghostTallFaces=0;
drawBridgeKit(plan,f.height,(q,n,c,m)=>{
 assert(q.flat().every(Number.isFinite)&&m===45);
 faces++;if(n[1]===-1)underside++;
 for(const [x,y,z] of q){
  assert(x>=92&&x<=100&&z>=start&&z<=end);
  highest=Math.max(highest,y-f.height(x,z));
 }
});
assert(faces>250&&underside===7&&Math.abs(highest-capHeight)<1e-7);
for(const id of [35,36])f.mesh(f.segments[id],()=>{},(q,n,c,m)=>{
 const x=q.reduce((a,b)=>a+b[0],0)/4,z=q.reduce((a,b)=>a+b[2],0)/4;
 if(f.bridgeRole(x,z)!=='parapet')return;
 if(q.some(v=>v[1]>f.height(x,z)+.55))ghostTallFaces++;
});
assert.equal(ghostTallFaces,0);
const cut=[];
for(const id of [35,36]){
 const s=f.segments[id];let count=0;
 drawBridgeKit(plan,f.height,(q,n,c,m)=>{
  assert(q.every(([x,y,z])=>x>=s.ox&&x<=s.ox+32&&z>=s.oz&&z<=s.oz+32));
  if(n[1]===-1)for(const [x,y,z] of q)if(x===96)cut.push([id,y,z]);
  count++;
 },s);
 assert(count>100);
}
assert.deepEqual([...new Set(cut.filter(v=>v[0]===35).map(v=>v.slice(1).join(',')))].sort(),
 [...new Set(cut.filter(v=>v[0]===36).map(v=>v.slice(1).join(',')))].sort());
const flat=()=>0, rotated=[];
drawBridgeKit({...plan,axis:'x'},flat,(q,n,c,m)=>rotated.push([q,n]));
assert.equal(rotated.length,faces);
assert(rotated.every(([p])=>p.every(([x,y,z])=>x>=start&&x<=end&&z>=92&&z<=100)));
console.log({bridgeWidth:east-west,bridgeLength:end-start,parapet:capHeight,moatClearance:clearance,faces,bothDirections:true,rotation:true});
