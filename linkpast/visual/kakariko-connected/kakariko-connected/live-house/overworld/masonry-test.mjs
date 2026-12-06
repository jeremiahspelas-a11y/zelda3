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
const ramp=meta.ramparts,supports=new Set(ramp?.supports??[]),micro=new Set(ramp?.rails??[]),pinholes=new Set(ramp?.pinholes??[]);
const stock=vm.runInNewContext(['underlay/sanctuary.js','overworld/field.js'].map(n=>fs.readFileSync(p+n,'utf8')).join('\n')+
 '\nmakeWideLight(meta,b)',{meta:{...meta,ramparts:null},b});
const P=512*512;
const xy=key=>[key%512*.5-31.75,Math.floor(key/512)*.5-127.75];
let caps=0,faces=0,seams=0,railCaps=0;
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
   const [i,j]=[Math.floor((x+32)*2),Math.floor((z+128)*2)];
   const [i4,j4]=[Math.floor((x+32)*4),Math.floor((z+128)*4)];
   assert(f.staticSolid(x,z)||pinholes.has(j*512+i),JSON.stringify({x,z}));
   if(micro.has(j4*1024+i4)&&q[0][1]>meta.terrace.height){
    assert.equal(f.castleWallTop(x,z),q[0][1]);railCaps++;
   }else{
    assert.equal(f.wallLevel(i,j),q[0][1]);caps++;
   }
  }
 });
}
for(let j=192;j<320;j++)for(let i=192;i<320;i++){
 if(f.feature(i,j)===8)assert.equal(f.height(-31.75+i/2,-127.75+j/2),meta.terrace.height);
}
const bridgeRailCells=meta.bridge?meta.bridge.rails.reduce((a,[x,y])=>a+(y-x)*2,0)*(meta.bridge.run[1]-meta.bridge.run[0])*2:0;
const fittedExtra=[...supports,...pinholes].filter(k=>!stock.castleStoneAt(k%512,k>>9)).length;
assert(caps===3089-bridgeRailCells+fittedExtra&&faces>145&&seams>=5,JSON.stringify({caps,fittedExtra,bridgeRailCells,faces,seams}));
assert(ramp&&ramp.edgeCount===420&&supports.size===1871&&pinholes.size===46&&micro.size===842&&railCaps===micro.size);
assert.equal(ramp.capHeight,meta.bridge.capHeight,'terrace railing height matches bridge kit');
assert.deepEqual(ramp.screens,m.screens);
const top=meta.terrace.height+meta.bridge.capHeight;
const at=(i,j)=>j*512+i;
for(const k of supports){
 const [x,z]=xy(k);assert(f.staticSolid(x,z));
 assert([1,2,3,0x42].includes(b[k])&&[3,0].includes(b[5*P+k]));
 assert.equal(f.waterAt(k%512,k>>9),null);
 assert.equal(f.wallLevel(k%512,k>>9),meta.terrace.height);
}
for(const k of pinholes){
 const [x,z]=xy(k);assert.equal(b[k],0);assert(!f.staticSolid(x,z),'visual pinhole infill must not alter movement');
 assert.equal(f.wallLevel(k%512,k>>9),meta.terrace.height);
}
for(const k of micro){
 const i=k%1024,j=k>>10,x=i*.25-31.875,z=j*.25-127.875;
 assert(supports.has(at(i>>1,j>>1)));
 assert.equal(f.castleWallTop(x,z),top);
}
const start={x:78.6,z:.75,y:meta.terrace.height};
assert(f.canStand(start.x,start.z));
const forward=f.step(start,0,-10);
assert(!forward.reason&&forward.z<-9,'original cobalt walk stays continuous and navigable across the render seam');
const side=f.step(start,.9,0);
assert(side.reason&&side.x<78.85,'short stone rail blocks at the visible edge');
for(const c of m.corbels)assert(f.castleWallTop(...c)>meta.terrace.height,'central support architecture stays tall');
console.log({nativeMasonryCaps:caps,frontAndLowerDoorFaces:faces,centerlineSpanningComponents:seams,sourceRampartEdges:ramp.edgeCount,lowRailCapPieces:railCaps,gateStopsAt:q.z});
