import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';

const root='kakariko-connected/live-house/', site='kakariko-reference/private-site', rel='dist/connected-village/';
const html=fs.readFileSync(site+'/'+rel+'index.html','utf8');
const meta=JSON.parse(html.match(/const WIDE_LIGHT=(.*);/)[1]);
const native=JSON.parse(html.match(/const CASTLE_ROOM_DATA=(.*);/)[1]);
const bytes=fs.readFileSync(site+'/'+rel+'world/light-field.bin');
const src=['underlay/sanctuary.js','overworld/field.js','overworld/masonry.js','overworld/east-pocket.js','overworld/rose-hedges.js','overworld/orange-caps.js'].map(n=>fs.readFileSync(root+n,'utf8')).join('\n');
const f=vm.runInNewContext(src+'\nmakeWideLight(meta,bytes)',{meta,bytes});
const make=(x,z)=>({x,z,y:f.height(x,z)});
const down=(s,limit,stop)=>{let p=s; const y=new Set([p.y]);
 for(let i=0;i<limit&&!stop(p);i++){
  const q=f.step(p,0,-.035);
  if(q.reason)return {p,heightSteps:y.size,reason:q.reason};
  p=q;y.add(p.y);
 }
 return {p,heightSteps:y.size,reason:''};
};
// Probe both side runs and the original southern duplicate track. Only
// the new beam (and the two separate original bushes) blocks the approach.
for(const x of [105.75,106.75,107.5,110.75]){
 assert(!f.canStand(x,-14.15625,.16),'wall-to-wall timber is physically solid');
}
assert(f.at(106.75,-14.95)===0x27&&!f.staticSolid(106.75,-14.95),
       'old sprite fence proxy is not an invisible second obstacle');
const south=make(109.23,-13.35);
assert(f.canStand(south.x,south.z,.23)&&f.cellarBushNear(south.x,south.z));
assert(down(south,90,()=>false).reason,'cellar bush blocks while intact');
assert(!f.clearCellarBush(80,0),'remote clearing forbidden');
assert(f.clearCellarBush(south.x,south.z));
assert(f.cellarBushRemoved(109.5,-14.5)&&!f.cellarBushRemoved(108.5,-14.5));
assert(!f.clearCellarBush(south.x,south.z),'same bush cannot be cleared twice');
for(let z=-13.70;z>-15.25;z-=.03)assert(f.canStand(109.23,z,.23),'larger review capsule can clear the cuttable opening');
const toward=down(south,160,p=>!!f.eastPocketEntrance(p.x,p.z));
assert(!toward.reason&&f.eastPocketEntrance(toward.p.x,toward.p.z),'actual room threshold reachable on foot');
assert(toward.p.y<south.y-.82&&toward.heightSteps>=6);
let reverse=toward.p;
for(let n=0;n<145;n++){const p=f.step(reverse,0,.036);if(p.reason)break;reverse=p;}
assert(reverse.z>south.z-.12,'can climb the same steps back out');
const front=down(make(96,-12.1),100,p=>f.castleFrontEntrance(p.x,p.z));
assert(!front.reason&&f.castleFrontEntrance(front.p.x,front.p.z),'four-step route into main portal');
assert(front.heightSteps>=5&&front.p.y>.4);
assert.deepEqual(native.portals.map(p=>[p.id,p.room,p.floor]).sort((a,b)=>a[0]-b[0]),[[4,97,0],[50,85,-1]]);
const solid=new Set([1,2,3,8,11,32,38,39,67,70,4,...Array.from({length:16},(_,i)=>80+i),...Array.from({length:14},(_,i)=>176+i),...Array.from({length:14},(_,i)=>108+i)]);
for(const p of native.portals){
 const room=native.rooms[p.room],data=Buffer.from(room.grid,'hex');
 assert.equal(data.length,4096);
 const box=fs.readFileSync(site+'/'+rel+'world/'+room.image);
 assert.equal(box.readUInt32BE(16),512);
 assert.equal(box.readUInt32BE(20),512);
 const [x,z]=[(p.spawn[0]+8)/16,(p.spawn[1]+13)/16-.85];
 let pass=false;
 for(let j=Math.floor(z*2)-4;j<=Math.floor(z*2)+4;j++)for(let i=Math.floor(x*2)-4;i<=Math.floor(x*2)+4;i++)
  if(i>=0&&j>=0&&i<64&&j<64&&!solid.has(data[j*64+i]))pass=true;
 assert(pass,'native spawn retains walkable floor near entry');
}
assert(html.includes('Enter \'+p.pretty')||html.includes("label:'Enter '+p.pretty"));
assert(html.includes('p.area&&!p.castleEntry'));
const prior=execFileSync('git',['-C',site,'show','9f58cc8:'+rel+'world/light-field.bin'],{maxBuffer:4*1024*1024});
assert(bytes.equals(prior),'no byte of the original collision field was modified');
console.log({clearRightBushOnly:true,eastCellar:85,mainHall:97,stepsDown:toward.p.y-south.y,continuousStairReturn:true,rooms512:true});
