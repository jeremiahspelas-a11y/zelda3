import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
const d='kakariko-reference/private-site/dist/connected-village/',p='kakariko-connected/live-house/';
const html=fs.readFileSync(d+'index.html','utf8'),meta=JSON.parse(html.match(/const WIDE_LIGHT=(.*);/)[1]);
const bytes=fs.readFileSync(d+'world/light-field.bin');
const previous=execFileSync('git',['-C','kakariko-reference/private-site','show','314540782d9c20ac1428efc3d106c8b7f62336a3:dist/connected-village/world/light-field.bin'],{maxBuffer:8*1024*1024});
assert.deepEqual(bytes,previous,'No original terrain, wall, collision, or water data changed');
const {field,environmentKit}=vm.runInNewContext(
 ['underlay/sanctuary.js','overworld/field.js','environment/kit.js'].map(n=>fs.readFileSync(p+n,'utf8')).join('\n')+
 '\n({field:makeWideLight(meta,bytes),environmentKit})',{meta,bytes,areaHeight:(s,x,z)=>0});
const fence=meta.moatFence, bridge=meta.bridge;
assert.equal(fence.kit,'kakariko-wood-fence');
assert.deepEqual(fence.counts,[86,85]);
const [a,b]=bridge.deck;
let terminal=0;
for(const q of fence.marks){
 const pts=q.rail??[q.post];terminal+=!!q.terminal;
 for(const [u,v] of pts){
  const x=u/16-32,z=v/16-128;
  assert(x<=a||x>=b);
  const inset=q.rail?Math.sign((q.rail[0][0]+q.rail[1][0])*.5-u)*.005:0;
  const k=field.at(x+inset,z);
  assert.equal(k,0x27,JSON.stringify({q,x,z,k}));
 }
 if(q.rail){
  const [x1,x2]=q.rail.map(([u])=>u/16-32);
  assert(x1<=a&&x2<=a||x1>=b&&x2>=b,'No fence may cross the bridge');
  assert.equal(q.rail[0][1],q.rail[1][1]);
 }
}
assert.equal(terminal,4);
let emitted=0;
for(const s of field.segments){
 const t=fence.chunks[s.id];if(!t)continue;
 const obj=[],put=(q,n,c,m)=>{assert.equal(m,5);assert(q.flat().every(Number.isFinite));emitted++;};
 environmentKit(s,t,obj,put,null,field.height).fence();
 assert(obj.length>0);
}
assert(emitted>=1600);
for(const row of fence.cells){
 const i=row%512,j=row>>9;
 assert(field.solid(field.at(i*.5-31.75,j*.5-127.75)));
}
const K={ox:0,oz:32},fixture={posts:[[144,144],[160,144]],rails:[[[144,144],[160,144]]]};
function mesh(override){const t=[];environmentKit(K,fixture,t,(...g)=>t.push(g),null,override).fence();return t;}
assert.deepEqual(mesh(null),mesh(()=>0));
for(const z of bridge.run){
 const x=96,p={x,z:z-.2,y:field.height(x,z-.2)};
 assert(!field.step(p,0,.4).reason,'Bridge entrance must remain open through both fence lines');
}
assert.match(html,/environmentKit\(s,WIDE_LIGHT.moatFence.chunks\[s.id\],v,put,null,wideLight.height\).fence/);
console.log({posts:fence.counts[0],railSpans:fence.counts[1],partialSpans:terminal,emitted,reusesKakariko:true,bridgeOpen:true});
