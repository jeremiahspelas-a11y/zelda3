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
const {f,drawCastleMasonry,makeCastleRamparts}=vm.runInNewContext(
 ['underlay/sanctuary.js','overworld/field.js','overworld/masonry.js'].map(n=>fs.readFileSync(p+n,'utf8')).join('\n')+
 '\n({f:makeWideLight(meta,b),drawCastleMasonry,makeCastleRamparts})',{meta,b});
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
const ramp=meta.ramparts,supports=new Set(ramp.supports),micro=new Set(ramp.rails),pinholes=new Set(ramp.pinholes);
const stock=vm.runInNewContext(['underlay/sanctuary.js','overworld/field.js'].map(n=>fs.readFileSync(p+n,'utf8')).join('\n')+
 '\nmakeWideLight(meta,b)',{meta:{...meta,ramparts:null},b});
const kit=makeCastleRamparts(ramp,meta.terrace.height);
const P=512*512,at=(i,j)=>j*512+i,xy=key=>[key%512*.5-31.75,Math.floor(key/512)*.5-127.75];
const paving=new Set([...supports,...pinholes]);
const top=meta.terrace.height+meta.bridge.capHeight;
let caps=0,faces=0,seams=0,railCaps=0,pavingFaces=0,bevelFaces=0;
for(const s of f.segments){
 const arch=(p,n,c,k)=>{
  const x=p.reduce((n,v)=>n+v[0],0)/4,z=p.reduce((n,v)=>n+v[2],0)/4;
  assert(m.screens.includes(f.idAt(x,z)));
  assert(p.flat().every(Number.isFinite)&&c.every(v=>v>0&&v<=1));
  if(p.some(a=>a[0]<96)&&p.some(a=>a[0]>96))seams++;
  faces++;
 };
 drawCastleMasonry(s,m,f,arch);
 {
  const inspect=(q,n,c,k)=>{
   if(![45,46,47].includes(k))return;
   assert(m.screens.includes(s.id));
   const x=q.reduce((a,v)=>a+v[0],0)/4,z=q.reduce((a,v)=>a+v[2],0)/4;
   const [i,j]=[Math.floor((x+32)*2),Math.floor((z+128)*2)];
   if(k===45&&n[1]===1){
    assert(!paving.has(at(i,j))&&f.staticSolid(x,z),JSON.stringify({x,z}));
    assert.equal(f.wallLevel(i,j),q[0][1]);caps++;
   }else if(k===46){
    assert(q.every(v=>v[1]>=meta.terrace.height&&v[1]<=top));
    if(n[1]===1){ assert.equal(f.castleWallTop(x,z),top);railCaps++; }
    if(n[1]>0&&n[1]<1)bevelFaces++;
   }else if(k===47){
    assert((paving.has(at(i,j))||f.feature(i,j)===8)&&f.waterAt(i,j)===null,
     'cobalt tiles use dry material once per raised cell');
    assert(q.every(v=>v[1]===meta.terrace.height));pavingFaces++;
   }
  };
  f.mesh(s,inspect,inspect);
 }
}
for(let j=192;j<320;j++)for(let i=192;i<320;i++){
 if(f.feature(i,j)===8)assert.equal(f.height(-31.75+i/2,-127.75+j/2),meta.terrace.height);
}
const bridgeRailCells=meta.bridge?meta.bridge.rails.reduce((a,[x,y])=>a+(y-x)*2,0)*(meta.bridge.run[1]-meta.bridge.run[0])*2:0;
const replaced=[...paving].filter(k=>stock.castleStoneAt(k%512,k>>9)).length;
assert(caps===3089-bridgeRailCells-replaced&&faces>145&&seams>=5,JSON.stringify({caps,replaced,bridgeRailCells,faces,seams}));
assert(ramp.edgeCount===420&&ramp.rimEdgeCount===361&&supports.size===1871&&pinholes.size===60&&micro.size===710&&railCaps===micro.size);
assert.equal(pavingFaces,meta.terrace.cells+paving.size);
assert(bevelFaces>1000,'rail must include actual softened edge geometry');
assert.equal(ramp.capHeight,meta.bridge.capHeight,'terrace railing height matches bridge kit');
assert.deepEqual(ramp.screens,m.screens);
let reopened=0,newRim=0;
for(const k of paving){
 const [x,z]=xy(k),i=k%512,j=k>>9;
 assert.equal(f.height(x,z),meta.terrace.height);
 assert.equal(f.waterAt(i,j),null);
 assert(pinholes.has(k)?[0,0x44].includes(b[k]):[1,2,3,0x42].includes(b[k])&&[0,3].includes(b[5*P+k]));
 if(!f.staticSolid(x,z)&&stock.staticSolid(x,z))reopened++;
 assert(ramp.screens.includes(f.idAt(x,z)),'outside the native Castle owner');
}
for(const k of micro){
 const i=k%1024,j=k>>10,x=i*.25-31.875,z=j*.25-127.875;
 assert(paving.has(at(i>>1,j>>1)));
 assert.equal(f.castleWallTop(x,z),top);
 assert(!f.canStand(x,z),'rail footprint is solid regardless of old tile');
 if([[1,0],[-1,0],[0,1],[0,-1]].some(([u,v])=>{
   const p=at((i+u)>>1,(j+v)>>1);
   return !paving.has(p)&&b[5*P+p]!==8;
 }))newRim++;
}
assert(reopened>1400&&newRim>=650,'old interior trim walked over; new rail mostly sits on the true rim');
const start={x:78.6,z:.75,y:meta.terrace.height};
assert(f.canStand(start.x,start.z));
const forward=f.step(start,0,-10);
assert(!forward.reason&&forward.z<-9,'original cobalt walk stays continuous and navigable across the render seam');
const side=f.step(start,.9,0);
assert(!side.reason&&side.x>79.49&&f.height(side.x,side.z)===meta.terrace.height,'old interior stone strip is now walkable cobalt paving');
const edge=f.step(start,-4,0);
assert(edge.reason&&edge.x>76.25&&edge.x<76.8,'only the actual outer parapet stops the player');
assert(kit.hitRail(edge.x-.08,edge.z,.16),'capsule clips the actual lip from outside its center point');
for(const c of m.corbels)assert(f.castleWallTop(...c)>meta.terrace.height,'central support architecture stays tall');
for(const l of meta.terrace.landings)assert(f.canStand(...l.foot,.18)&&f.height(...l.foot)===meta.terrace.height,'upper portal approach remains open');
console.log({nativeMasonryCaps:caps,frontAndLowerDoorFaces:faces,centerlineSpanningComponents:seams,outerRampartEdges:ramp.rimEdgeCount,roundedRailCapPieces:railCaps,pavingFaces,gateStopsAt:q.z});
