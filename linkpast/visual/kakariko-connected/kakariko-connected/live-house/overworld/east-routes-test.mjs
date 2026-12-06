import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
const d='kakariko-reference/private-site/dist/connected-village/',p='kakariko-connected/live-house/';
const html=fs.readFileSync(d+'index.html','utf8'), meta=JSON.parse(html.match(/const WIDE_LIGHT=(.*);/)[1]);
const bytes=fs.readFileSync(d+'world/light-field.bin');
const prior=execFileSync('git',['-C','kakariko-reference/private-site','show','86b288c88e23c85d827c3d09c1799b8c4b0f8dfc:dist/connected-village/world/light-field.bin'],{maxBuffer:8*1024*1024});
assert.deepEqual(bytes,prior,'Native collision, elevations, palette fields and water levels are preserved.');
const {f,drawBridgeKit,drawRuinPillars,environmentKit}=vm.runInNewContext(
 ['underlay/sanctuary.js','overworld/field.js','environment/bridge-kit.js','overworld/east-expansion.js','environment/kit.js'].map(n=>fs.readFileSync(p+n,'utf8')).join('\n')+
 '\n({f:makeWideLight(meta,bytes),drawBridgeKit,drawRuinPillars,environmentKit})',{meta,bytes});
const {fences,stone,flowers,waterRuns}=meta.eastRoutes;
let posts=0,rails=0,crossings=0,faces=0;
const testPosts=new Set();
for(const [id,q] of Object.entries(fences.chunks)){
 const screen=f.segments[id],toWorld=([x,z])=>[screen.ox+(x+4)/16,screen.oz+(z+13)/16];
 for(const local of q.posts){
  const [x,z]=toWorld(local); posts++;
  assert.equal(f.at(x,z),0x27);
  assert(f.staticSolid(x,z));
  const key=x+','+z;assert(!testPosts.has(key));testPosts.add(key);
 }
 for(const [a,b] of q.rails){
  rails++;const [x,z]=toWorld(a),[u,v]=toWorld(b);
  const first=f.idAt(x,z),last=f.idAt(u,v);
  if(first!==last)crossings++;
  let dry=0;
  for(let i=1;i<24;i++){
   const t=i/24,px=x+(u-x)*t,pz=z+(v-z)*t;
   if(f.canStand(px,pz,.16))dry++;
  }
  assert(dry<=3,'Rail must follow native blockers: '+JSON.stringify({id,a,b,dry}));
 }
 const buf=[];
 environmentKit(screen,q,buf,(a,n,c,m)=>{
  assert.equal(m,5);assert(a.flat().every(Number.isFinite));faces++;
 },null,f.height).fence();
}
assert.deepEqual([posts,rails],Array.from(fences.counts));
assert(posts>65&&rails>45&&crossings>=2&&faces>1000);
assert(fences.cells.every(c=>bytes[c]===0x27));
const [l,r]=stone.deck,[a,b]=stone.run,mid=(l+r)*.5;
for(const dir of [1,-1]){
 let q={x:mid,z:dir>0?a-.32:b+.32};q.y=f.height(q.x,q.z);
 for(let i=0;i<Math.floor((b-a+.64)/.05);i++){
  q=f.step(q,0,.05*dir);
  assert.equal(q.reason,'','Bridge centerline must stay walkable: '+JSON.stringify({q,dir}));
 }
 assert(Math.abs(q.z-(dir>0?b+.32:a-.32))<.06);
}
for(let z=a+.4;z<b-.4;z+=.5){
 for(const [x,dx] of [[l+.22,-.4],[r-.22,.4]]){
  assert.equal(f.bridgeRole(x+dx,z),'parapet');
  assert(f.step({x,z,y:f.height(x,z)},dx,0).reason);
 }
}
let underside=0,cap=0;
drawBridgeKit(stone,f.height,(q,n,c,m)=>{
 assert(q.flat().every(Number.isFinite)&&m===45);
 if(n[1]===-1){
  underside++;
  for(const [x,y,z] of q)assert(y>stone.water+.08,JSON.stringify({x,y,z}));
 }
 if(n[1]===1)cap++;
},f.segments[45]);
assert(underside>8&&cap>25);
for(const [s,q] of Object.entries(flowers)){
 for(const [u,v] of q)assert.equal(f.at(u/16-32,v/16-128),0x48);
}
assert.deepEqual(Object.values(flowers).map(q=>q.length),[20,17,50]);
const pillars=meta.eastRoutes.pillars;
assert(pillars.items.length===6&&pillars.cells.length===120&&pillars.cells.every(c=>[1,2].includes(bytes[c])));
let pillarFaces=0;
drawRuinPillars(pillars,f.height,(q,n,c,m)=>{
 assert(q.flat().every(Number.isFinite)&&n.every(Number.isFinite)&&m===45);
 pillarFaces++;
});
assert.equal(pillarFaces,576);
const corners=new Map();let newWater=0,wall=0,joined=0;
const tested=new Set([20,21,28,29,36,37,44,45,46]);
for(const s of f.segments.filter(s=>tested.has(s.id))){
 const put=(q,n,c,m)=>{
  if(m===6.25){
   newWater++;
   assert.equal(typeof c,'function');
   q.forEach(([x,y,z],i)=>{
    const key=[x,y,z].join(),previous=corners.get(key),next=JSON.stringify(c(i));
    if(previous){assert.equal(previous.tint,next);if(previous.id!==s.id)joined++;}
    else corners.set(key,{id:s.id,tint:next});
   });
  }
  if(m===11&&c?.[0]===.31){wall++;assert(n[1]===0&&q[0][0]===q[1][0]&&q[0][2]===q[1][2]);}
 };
 put.vertexTint=true;
 f.mesh(s,put,()=>{});
}
assert(newWater>800&&wall>50&&joined>15);
assert(waterRuns.length>100);
assert.match(html,/drawBridgeKit\(extra.stone,wideLight.height,put,s\)/);
assert.match(html,/start==='eastern-stone-bridge'/);
assert.match(html,/put.vertexTint=true/);
console.log({posts,rails,crossings,faces,stoneBothDirections:true,flowers:87,newWater,plumbFaces:wall,waterSeamChecks:joined});
