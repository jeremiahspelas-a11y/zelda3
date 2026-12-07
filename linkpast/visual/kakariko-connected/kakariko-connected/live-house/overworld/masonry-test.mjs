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
const {f,drawCastleMasonry,makeCastleRamparts,makeCastleFront,castleSouthThroat}=vm.runInNewContext(
 ['underlay/sanctuary.js','overworld/field.js','overworld/masonry.js'].map(n=>fs.readFileSync(p+n,'utf8')).join('\n')+
 '\n({f:makeWideLight(meta,b),drawCastleMasonry,makeCastleRamparts,makeCastleFront,castleSouthThroat})',{meta,b});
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
assert(f.height(m.lower.x,m.lower.z)<meta.terrace.height-.90,'central approach remains below upper ramparts');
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
assert(caps===3089-bridgeRailCells-replaced-12&&faces>145&&seams>=5,JSON.stringify({caps,replaced,bridgeRailCells,faces,seams}));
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
const frontPlan=m.lower,front=makeCastleFront(frontPlan),base=f.height(96,-12.985);
assert.deepEqual([frontPlan.id,frontPlan.room,frontPlan.plane,frontPlan.floor,...frontPlan.spawn],[4,97,1,0,248,448]);
assert.equal(frontPlan.treads,4);
let carved=0;
for(let j=220;j<238;j++)for(let i=246;i<267;i++)if(front.carve(i,j)){
 const [x,z]=xy(j*512+i);
 assert.equal(f.at(x,z),2,'wall source remains in native reference');
 assert(!f.staticSolid(x,z)&&!f.castleStoneAt(i,j),'render and movement share the cut');
 carved++;
}
assert.equal(carved,12);
for(let i=0;i<4;i++){
 const z=-13.125-i*.25;
 assert.equal(f.at(96,z),0x22);
 assert(Math.abs(f.height(96,z)-base-(i+1)*frontPlan.rise)<1e-7);
}
for(const dz of [-2.20,2.20]){
 const x=96+dz;
 assert(f.staticSolid(x,-15.60),'flanking wall and paired supports are not carved');
}
assert(!f.canStand(96,-16.25),'unbuilt room is not torn open');
const foot={x:96,z:-12.10,y:f.height(96,-12.10)};
const landing=f.step(foot,0,-3.55);
assert(!landing.reason&&landing.z<-15.60&&landing.z>-15.80,'Link climbs the approach and walks beneath the open arch');
const rearStop=f.step(landing,0,-2);
assert(rearStop.reason&&rearStop.z>-16&&rearStop.z<-15.60,'real entrance recess ends safely, not a made-up room');
const treads=[];
const roundHits=new Map(m.corbels.map(([x])=>[x,0]));
for(const s of f.segments){
 drawCastleMasonry(s,m,f,(q,n,c,k)=>{
   if(k===46&&n[1]===1&&q[0][0]===94.5&&q[2][0]===97.5)treads.push(q[0][1]);
   if(k===46&&Math.abs(n[0])>.25&&Math.abs(n[2])>.25){
    const cx=q.reduce((a,v)=>a+v[0],0)/4,cz=q.reduce((a,v)=>a+v[2],0)/4;
    for(const [x,z] of frontPlan.pillars)if(Math.abs(cx-x)<.8&&Math.abs(cz-z)<.6)roundHits.set(x,roundHits.get(x)+1);
   }
 });
}
assert.equal(new Set(treads).size,4,'all four tread tops are emitted at distinct heights');
assert([...roundHits.values()].every(c=>c>=60),'four rounded columns at the exact source emblem locations');
for(const [x,z] of frontPlan.pillars){
 assert(front.hitColumn(x,z+.45)&&f.staticSolid(x,z+.45),'exposed curved front of pillar is solid');
 assert(!front.hitColumn(x,z+.63),'column collider follows the exposed curve');
}
const gatehouse=[],roof=[],pillars=new Map(frontPlan.pillars.map(([x])=>[x,{min:Infinity,max:-Infinity}]));
for(const s of f.segments.filter(w=>w.id===27||w.id===28)){
 drawCastleMasonry(s,m,f,(q,n,c,k)=>{
   const cx=q.reduce((a,v)=>a+v[0],0)/4,cz=q.reduce((a,v)=>a+v[2],0)/4;
   if(k===48)gatehouse.push(...q);
   if(k===46&&n[1]===1&&Math.abs(cx-96)<.03&&cz<-14.75&&cz>-15.85&&c[0]>.85)
    roof.push(...q);
   for(const [x,z] of frontPlan.pillars)if(Math.abs(cx-x)<.75&&Math.abs(cz-z)<.5){
    assert(k===46&&c[0]>c[1]&&c[1]>c[2],'full-height columns have only limestone; no green marks');
    const p=pillars.get(x);for(const v of q){p.min=Math.min(p.min,v[1]);p.max=Math.max(p.max,v[1]);}
   }
 });
}
assert(gatehouse.length>220,'portcullis bars, teeth, guides and ties were emitted');
const centerBars=gatehouse.filter(([x])=>Math.abs(x-96)<1.35),level=f.height(96,-15.3);
assert(Math.max(...centerBars.map(p=>p[2]))-Math.min(...centerBars.map(p=>p[2]))<.12,'grille occupies one plane in the middle of the gatehouse');
assert(centerBars.every(p=>p[2]<-15.2&&p[2]>-15.5&&p[1]-level>=1.78),'raised grille clears Link and does not block entry');
assert(roof.length>0&&Math.max(...roof.map(p=>p[1]))>level+2.45,'light cap projects over the full-depth gatehouse');
assert([...pillars.values()].every(r=>r.max-r.min>=2.53),'all four pillars rise from the foot to their cap');
assert(f.castleFrontEntrance(96,-15.30),'existing Castle Central entry remains available under raised grille');
// South bridge gate is a separate native closed portal, not room 97.
const south=m.gate,near={x:south.x,z:5.4,y:f.height(south.x,5.4)};
const northStop=f.step(near,0,8);
assert(northStop.reason&&northStop.z>7.15&&northStop.z<7.52,'gate remains locked from the castle yard');
const throat=[];
for(let j=266;j<277;j++)for(let i=245;i<269;i++)if(castleSouthThroat(south,i,j)){
 const [x,z]=xy(j*512+i);
 assert(f.staticSolid(x,z)&&!f.castleStoneAt(i,j),'visual throat leaves the native closed behavior intact');
 throat.push([x,z]);
}
assert.equal(throat.length,24);
const srails=[],sroof=[],sfaces=new Set();
drawCastleMasonry(f.segments[35],m,f,(q,n,c,k)=>{
  const x=q.reduce((t,v)=>t+v[0],0)/4,z=q.reduce((t,v)=>t+v[2],0)/4;
  if(k===48&&Math.abs(x-south.x)<1.68)srails.push(...q);
  if(k===46&&n[1]===1&&Math.abs(x-south.x)<.04&&c[0]>.93)sroof.push(...q);
  if(k===46&&Math.abs(n[2])===1&&Math.abs(x-south.x)<1.8)sfaces.add(n[2]);
  assert(k===2||!(c[1]>c[0]*1.07&&c[1]>c[2]*1.07),'no green in the south coping, face or iron');
});
assert(srails.length>200&&srails.every(v=>v[2]>8.13&&v[2]<8.30),'locked iron fits in one centered plane');
assert(sfaces.has(-1)&&sfaces.has(1),'both distinct stone arch faces emitted');
assert(Math.max(...sroof.map(v=>v[2]))-Math.min(...sroof.map(v=>v[2]))>2.45,'light coping covers the entire deep passage');
const Lsafe=south.x0+.03,Rsafe=south.x1-.03;
for(const i of [35,36])f.mesh(f.segments[i],(q,n,c,k)=>{
 const x=q.reduce((t,v)=>t+v[0],0)/4,z=q.reduce((t,v)=>t+v[2],0)/4;
 assert(!(k===11&&n[1]===0&&x>Lsafe&&x< Rsafe&&z>=7.49&&z<=9.01),'no generic black slab beneath gate');
});
console.log({nativeMasonryCaps:caps,frontAndLowerDoorFaces:faces,centerlineSpanningComponents:seams,outerRampartEdges:ramp.rimEdgeCount,roundedRailCapPieces:railCaps,pavingFaces,centralCarvedCells:carved,landingAt:landing.z,southGateStops:[q.z,northStop.z]});
