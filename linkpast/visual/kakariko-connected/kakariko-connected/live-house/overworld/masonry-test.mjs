import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
const d='kakariko-reference/private-site/dist/connected-village/',p='kakariko-connected/live-house/';
const html=fs.readFileSync(d+'index.html','utf8'),meta=JSON.parse(html.match(/const WIDE_LIGHT=(.*);/)[1]);
assert(html.indexOf("if(kind>44.5&&kind<45.5)")<html.indexOf("else if(kind>33.5){t=1.;}"),"masonry material must precede generic untextured override");
const b=fs.readFileSync(d+'world/light-field.bin');
const prior=execFileSync('git',['-C','kakariko-reference/private-site','show','420f9ab75660f240f1afa91dba490663a6231edd:dist/connected-village/world/light-field.bin'],{maxBuffer:8*1024*1024});
assert.deepEqual(b,prior,'wall art must leave all terrain, props, water, and original collision bytes unchanged');
const {f,drawCastleMasonry}=vm.runInNewContext(
 ['underlay/sanctuary.js','overworld/field.js','overworld/masonry.js'].map(n=>fs.readFileSync(p+n,'utf8')).join('\n')+
 '\n({f:makeWideLight(meta,b),drawCastleMasonry})',{meta,b});
const m=meta.masonry,atlas=JSON.parse(fs.readFileSync(d+'world/overworld-light.json','utf8'));
assert.deepEqual(m.screens,atlas.screens.filter(a=>a.owner===m.owner).map(s=>s.id));
assert(m.gate.x0<96&&m.gate.x1>96);
assert(m.gate.z>=7.5&&m.gate.z<9);
assert.equal(m.corbels.length,4);
for(const [x,z] of m.corbels)assert(f.solid(f.at(x,z))&&f.castleWallTop(x,z)!==null);
const pos={x:m.gate.x,z:14.75,y:f.height(m.gate.x,14.75)};
assert(f.canStand(pos.x,pos.z,.32));
let q=pos;for(let i=0;i<260;i++){q=f.step(q,0,-.05);if(q.reason)break;}
assert(q.reason&&q.z<10&&q.z>8,'static native grille must not become a shortcut');
assert(f.height(m.lower.x,m.lower.z)<.4);
let caps=0,faces=0,seams=0;
for(const s of f.segments){
 const arch=(p,n,c,k)=>{
  const x=p.reduce((n,v)=>n+v[0],0)/4,z=p.reduce((n,v)=>n+v[2],0)/4;
  assert(m.screens.includes(f.idAt(x,z)));
  assert(p.flat().every(Number.isFinite)&&c.every(v=>v>0&&v<=1));
  if(p.some(a=>a[0]<96)&&p.some(a=>a[0]>96))seams++;
  faces++;
 };
 drawCastleMasonry(s,m,f,arch);
 f.mesh(s,()=>{},(q,n,c,k)=>{
  if(k!==45)return;
  assert(m.screens.includes(s.id));
  if(n[1]===1){
   const x=q.reduce((a,v)=>a+v[0],0)/4,z=q.reduce((a,v)=>a+v[2],0)/4;
   assert(f.solid(f.at(x,z)),JSON.stringify({x,z}));
   assert.equal(f.castleWallTop(x,z),q[0][1]);caps++;
  }
 });
}
for(let j=192;j<320;j++)for(let i=192;i<320;i++){
 if(f.feature(i,j)===8)assert.equal(f.height(-31.75+i/2,-127.75+j/2),meta.terrace.height);
}
const bridgeRailCells=meta.bridge?meta.bridge.rails.reduce((a,[x,y])=>a+(y-x)*2,0)*(meta.bridge.run[1]-meta.bridge.run[0])*2:0;
assert(caps===3089-bridgeRailCells&&faces>145&&seams>=5);
console.log({nativeMasonryCaps:caps,frontAndLowerDoorFaces:faces,centerlineSpanningComponents:seams,gateStopsAt:q.z});
