import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const root='kakariko-reference/private-site/dist/connected-village/', html=fs.readFileSync(root+'index.html','utf8');
const built=JSON.parse(html.slice(html.indexOf('const data=')+11).split(';const material=')[0]).parts;
const bushPlans=JSON.parse(html.match(/alignNativeBushes\(data.parts,(\[\[.*?\]\]),preliminary.height\)/)[1]);
const builtCliff=built.find(p=>p[0]==='east bank vertical cliff'),builtLake=built.find(p=>p[0]==='east lake');
const terrain=JSON.parse(fs.readFileSync('kakariko-reference/verify-data.json','utf8'));
const ledge=JSON.parse(html.match(/const sourceLedges=(.*?);\n/)[1]);const overlay=new RegExp(html.match(/const terrainOverlay=\/(.*?)\//)[1]);
class El{style={};listeners={};addEventListener(e,f){(this.listeners[e]??=[]).push(f);}fire(e,props){for(const f of this.listeners[e]??[])f({preventDefault(){},...props});}setPointerCapture(){};children=[];classList={remove(){},add(){},toggle(){}};append(...args){this.children.push(...args)};insertBefore(){};replaceChildren(){this.children=[]};setAttribute(){};showModal(){this.open=true};close(){this.open=false}}
const els=new Map(); const $=id=>{if(!els.has(id))els.set(id,new El());return els.get(id)};
let stepClock=1500;
const saved=new Map();
const localStorage={getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)};
const wideBytes=fs.readFileSync(root+'world/light-field.bin');
const c=vm.createContext({assert,wideBytes,gl:null,Image:class{complete=false;},fetch:async()=>({ok:true,arrayBuffer:async()=>wideBytes.buffer.slice(wideBytes.byteOffset,wideBytes.byteOffset+wideBytes.length)}),localStorage,bushPlans,builtCliff,builtLake,data:{...terrain,parts:built},URLSearchParams,location:{search:""},sourceLedges:ledge,parts:terrain.parts.map(p=>[p[0],p[1],overlay.test(p[0])?[]:p[2],p[3]]),console,setInterval:()=>0,clearInterval:()=>{},performance:{now:()=>stepClock},tick:(ms)=>{stepClock+=ms;},document:{querySelector(){return null;},addEventListener(){},dispatchEvent(){},createElement:()=>new El(),body:new El(),getElementById:$},window:{addEventListener(){}},$});
const src=html.slice(html.indexOf('const CONNECTED_WORLD='),html.indexOf('function markerVertices'));
const art=html.slice(html.indexOf('/* ALttP tree kit:'),html.indexOf(' // V32: split actual sill boxes'));
const setup=[
 'treeArtStatus=fitAtlasForest(parts,NATIVE_FOREST,buildWalkWorld(parts,new Set()).height,atlasForestDimensions);liveVillageTrees=villageTreeParts(parts);const walkWorld=buildWalkWorld(parts,new Set());alignNativeBushes(data.parts,bushPlans,walkWorld.height);',
 "let joy={x:0,z:0},walker={x:3,y:0,z:-3}, cameraMode='map', yaw=0, pitch=0, eye={x:0,y:0,z:0}, linkYaw=0, linkMoving=false,linkMotionTime=0,dirty;",
 'function cameraMotion(x,z,y,dt,s){return {dx:x*dt*s,dz:z*dt*s};} function setCameraMode(m){cameraMode=m;} function clearCameraInput(){} function updateGroundCamera(){}',
 'const btnThird=new (document.body.constructor)();'
].join('\n');
const checks=`
const results=[];
const [romX,romZ]=conn.romPixel(32,19.5);
if(romX!==1024||romZ!==2360)throw Error('HUD map registration drift');
const [layouts,treeAssets]=conn.inspectTrees(), oldTrees=liveVillageTrees, occupied=[...layouts.values()].flat();
if(layouts.size!==9||occupied.length!==332||oldTrees.length!==84)throw Error('Missing connected scenery');
for(const a of occupied){
 const scene=conn.getScene('area',a.id);
 if(Math.abs(a.y-conn.areaHeight(scene,a.x,a.z))>1e-8)throw Error('Floating tree '+JSON.stringify(a));
 for(const b of occupied)if(a!==b&&Math.hypot(a.x-b.x,a.z-b.z)-a.radius-b.radius<.05)throw Error('Shared tree overlap');
 for(const b of atlasForestDimensions.filter(t=>[24,25,32,33].includes(t.id)))if(Math.hypot(a.x-b.x,a.z-b.z)-a.radius-b.radius<.05)throw Error('Village nominal tree spacing drift at a join');
}
if(treeAssets.size>48||treeAssets.size<16)throw Error('Missing shared mesh variants');
for(const a of treeAssets.values())if(!a.mesh.some(v=>v[2]===5)||!a.mesh.some(v=>v[2]===8)||!a.mesh.every(v=>v[0].every(Number.isFinite)))throw Error('Malformed tree family');
if(new Set(occupied.map(t=>t.height)).size!==occupied.length||new Set(occupied.map(t=>t.family+':'+t.variant)).size<17)throw Error('Tree variation failed');
let gapBefore=0,gapAfter=0;
for(const [i,j] of NATIVE_FOREST.canopyLinks){
 const a=atlasForestDimensions[i],b=atlasForestDimensions[j],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
 if(a.family!=='oak'||b.family!=='oak')throw Error('Non-oak canopy join');
 gapBefore+=Math.max(0,d-a.radius-b.radius);
 gapAfter+=Math.max(0,d-a.radius*canopyFit(a,dx,dz,.65)-b.radius*canopyFit(b,-dx,-dz,.65));
}
if(NATIVE_FOREST.canopyLinks.length<500||gapAfter>gapBefore*.35)throw Error('Canopy coverage '+JSON.stringify([gapBefore,gapAfter]));
if(atlasForestDimensions.filter(t=>t.crowns.length===0).some(t=>canopyFit(t,1,0,.65)!==1))throw Error('Disconnected trees grew across a clearing');
window.crownAudit={joins:NATIVE_FOREST.canopyLinks.length,gapBefore,gapAfter};
const positions=new Set([...occupied.map(t=>t.x+','+t.z),...oldTrees.map(t=>t.X+','+t.Z)]);
for(const [id,x,z] of NATIVE_FOREST.trees)if(!positions.has(x+','+z))throw Error('Missing original anchor '+[id,x,z]);
window.treeReuse=[...layouts].map(([id,t])=>[id,t.length]);

const ms=conn.getScene('area',40),mesh=conn.mesh(ms);let ground=0,rock=0,fol=0,wood=0,blockedTread=0;
for(let v=0;v<mesh.length;v+=10){
 const [x,y,z]=mesh.slice(v,v+3),m=mesh[v+6];
 ground+=m===32;rock+=m===11;fol+=m===33||m===8;wood+=m===5;
 if(z>=32&&z<33.6&&Math.abs(x+29.25)<.48&&y>1.23)blockedTread++;
}
if(ground!==64*64*6||rock<500||fol<500||wood<500||blockedTread)throw Error(JSON.stringify({ground,rock,fol,wood,blockedTread}));
if(MAZE_MODULE.posts.length!==70||MAZE_MODULE.rails.length!==29||MAZE_MODULE.terraces.length!==3)throw Error('Maze references changed');
window.kit={ground,rock,fol,wood,blockedTread};
const as=conn.getScene('area',41),ann=conn.mesh(as);
const a0=ANNEX_MODULE.mazeBuilding,a1=ANNEX_MODULE.buildings.at(-1);
if(a0.bbox[2]+ms.ox!==a1.bbox[0]+as.ox||a0.bbox[1]!==a1.bbox[1]||a0.floor+a0.height!==a1.floor+a1.height)throw Error('Angry Brothers ridge mismatch');
const ridgeY=a0.floor+a0.height+.57,ridgeZ=(a0.bbox[1]+a0.bbox[3])/2+ms.oz;
for(const m of [mesh,ann]){
 if(!m.some((x,j)=>j%10===0&&Math.abs(x)<1e-5&&Math.abs(m[j+1]-ridgeY)<1e-5&&Math.abs(m[j+2]-ridgeZ)<1e-5))throw Error('Joined roof ridge missing in emitted mesh');
}
let maxSeam=0;
for(let z=32;z<=64;z+=.0625)maxSeam=Math.max(maxSeam,Math.abs(conn.areaHeight(ms,0,z)-conn.areaHeight(as,0,z)));
const grove=conn.getScene('area',42),groveMesh=conn.mesh(grove);
if(groveMesh.some(v=>!Number.isFinite(v))||groveMesh.length<64*64*6*10)throw Error('Grove geometry missing');
for(let z=32;z<=64;z+=.125)if(Math.abs(conn.areaHeight(as,32,z)-conn.areaHeight(grove,32,z))>1e-8)throw Error('Grove western seam mismatch '+z);
const groveTrack=conn.tracks.find(t=>t.r.id==='41-42-0');
if(!groveTrack||groveTrack.center!==57)throw Error('Grove route is unregistered '+groveTrack?.center);
if(maxSeam>1e-8)throw Error('Terrain edge mismatched '+maxSeam);
for(const b of [...ANNEX_MODULE.buildings,a0]){
 const p=CONNECTED_WORLD.portals.find(p=>p.id===b.id),s=p.id===15?ms:as;
 const place=conn.doorOutside(p),front=s.oz+b.door[1],x=s.ox+b.door[0];
 if(!place||Math.abs(place.x-x)>.46||place.z<front+.12||place.z>front+1.85)throw Error('Entrance anchoring '+JSON.stringify({p:b.id,place,x,front}));
}
window.annex={maxSeam,ridgeY,ridgeZ,triangles:ann.length/30};
const ss=conn.getScene('area',34),smithMesh=conn.mesh(ss);
const stairs=SMITHY_MODULE.stairs[0],stX=ss.ox+(stairs[0]+stairs[2])/2;
const h=(x,z)=>conn.areaHeight(ss,x,z);
for(const dir of [-1,1]){
 let z=dir<0?15.17:11.83,p={x:stX,z,y:h(stX,z)},lo=p.y,hi=p.y;
 for(let i=0;i<67;i++){
  const t=conn.walk(p,0,dir*.05);
  if(t.reason||t.drop||Math.abs(t.y-p.y)>.075)throw Error('Smithy stair validation '+JSON.stringify({t,p}));
  p=t;lo=Math.min(lo,p.y);hi=Math.max(hi,p.y);
 }
 if(hi-lo<1)throw Error('No actual tier change on the stair');
}
const ledgeX=47.26,ledgeStart=14.955,high={x:ledgeX,z:ledgeStart,y:h(ledgeX,ledgeStart)};
let land,hold=0;
for(let i=0;i<26;i++){
 const q=conn.walk(high,0,.06);if(q.drop){land=q;break;}
 if(!q.reason.includes('Hold'))throw Error('No holding behavior '+JSON.stringify(q));
 hold++;tick(16.7);
}
if(!land||hold<18||land.y>=high.y-.42||land.z<15)throw Error('Smithy hop validation '+JSON.stringify({hold,land}));
const air=conn.walk(land,0,.07);if(air.z!==land.z)throw Error('Control during drop');
tick(333);
let reverse=conn.walk({...land,drop:null},0,-3.1);
if(!reverse.reason||Math.abs(reverse.z-15.16)>.002||reverse.drop)throw Error('Reverse ledge climb allowed');
for(const [id,b] of [[100,SMITHY_MODULE.shop],[17,SMITHY_MODULE.cave]]){
 const p=CONNECTED_WORLD.portals.find(x=>x.id===id),q=conn.doorOutside(p);
 if(!q||Math.abs(q.x-(ss.ox+b.door[0]))>.46||q.z<=b.door[1])throw Error('Smithy portal fit '+JSON.stringify(q));
}
// The two walks terminate at the same bank plane, not at the old
// several-tiles-deep projection of the face.
for(const x of [51.70,52.20,52.60]){
 const upper=conn.walk({x,z:14.64,y:h(x,14.64)},0,.65);
 assert.ok(upper.reason&&!upper.drop&&Math.abs(upper.z-14.988)<.002&&upper.y>1.14,'upper ground reaches the original bottom of the sprite face: '+JSON.stringify(upper));
 const lower=conn.walk({x:52.20,z:15.85,y:h(52.20,15.85)},0,-1.15);
 assert.ok(lower.reason&&!lower.drop&&Math.abs(lower.z-15.16)<.002&&Math.abs(lower.y)<.03,'lower ground meets the same toe: '+JSON.stringify(lower));
 const side=conn.walk(lower,.15,0);
 assert.ok(!side.reason&&side.x>lower.x+.14&&Math.abs(side.y)<.03,'sideways walking stays open at toe');
}
const fence=conn.walk({x:48.25,z:14.10,y:h(48.25,14.10)},0,.80);
assert.ok(fence.reason&&fence.z>14.38&&fence.z<14.62,'edge fence blocks at the relocated posts: '+JSON.stringify(fence));
const rockSeam=new Map(),round=v=>Math.round(v*100000);
for(let i=0;i<smithMesh.length;i+=10){
 const [x,y,z,,,,m]=smithMesh.slice(i,i+7);
 if(Math.abs(z-15)>1e-5||x<45.5||x>53)continue;
 const k=[round(x),round(y)].join(',');
 const present=rockSeam.get(k)??new Set();present.add(m);rockSeam.set(k,present);
}
for(const x of [45.5,46.5,50,50.5,51,51.5,52,52.5,53])for(const y of [-.022,1.138-conn.testSmithyRound(x-ss.ox)]){
 const set=rockSeam.get([round(x),round(y)].join(','));
 assert(set?.has(11)&&[...set].some(v=>v!==11),'rock and ground share the same vertex '+[x,y]);
}
// Test Link against the same fitted footprints used by drawing.
const layout=conn.testSmithyLayout(ss.grid);
assert.equal(layout.bushes.length,40);
assert.equal(layout.boulders.length,4);
assert.equal(layout.posts.length,64);
for(const {x,z,r} of [...layout.bushes,...layout.boulders]){
 const X=ss.ox+x,Z=ss.oz+z;
 assert(!conn.testFree(ss,X,Z),'fitted bush/boulder blocks Link at its visible center');
}
assert(!conn.testFree(ss,48.25,14.78),'upper fence blocks at a post contact');
const movedShop=SMITHY_MODULE.shop,sourceShop=SMITHY_MODULE.sourceShop;
assert.equal(movedShop.door[1]-sourceShop.door[1],2.5,'remove the depth projected by the cliff face');
const shopDoor=CONNECTED_WORLD.portals.find(p=>p.id===100),landing=conn.doorOutside(shopDoor);
assert.ok(landing.z>movedShop.front+.20&&landing.z<12.05&&landing.y>1.12);
assert(conn.testFree(ss,45,5.10),'abandoned house footprint no longer blocks');
assert(!conn.testFree(ss,45,8.72),'relocated house wall physically blocks');
assert(conn.smithyProof('shop')&&conn.enter(shopDoor)&&conn.indoors(),'relocated door still enters the original room');
assert(conn.leave(shopDoor)&&!conn.indoors()&&walker.z>movedShop.front,'return from shop exits at the new doorway');
const landingFromStairs=conn.walk({x:46,z:12.45,y:h(46,12.45)},0,-.59);
assert(!landingFromStairs.reason&&landingFromStairs.z<11.9,'unobstructed stair-to-porch approach');

assert(conn.testFree(ss,46,13)&&conn.testFree(ss,51,17.70),'stairs and well approach remain clear');
const shrub=layout.bushes.find(t=>t.x===16.5&&t.z===16.5),startX=47.64;
assert(conn.testFree(ss,startX,16.5));
const nudge=conn.walk({x:startX,z:16.5,y:h(startX,16.5)},1,0),expectedX=48.5-shrub.r-.16;
assert(nudge.reason&&nudge.x<=expectedX+1e-8&&nudge.x>expectedX-.056,'walk stops at modeled bush, not a remote native square: '+JSON.stringify(nudge));
// The lower traced diagonal, the underside edge and the upper seam
// share coordinates, not merely matching colors in projection.
const toeAt=conn.testSmithyToe;
for(const X of [10.50,22.50]){
 const x=ss.ox+X,toe=toeAt(X);
 assert(Math.abs(toe-toeAt(X+.31))>.2,'fixture must be on a real diagonal');
 assert(h(x,toe-.001)>1.14&&Math.abs(h(x,toe+.001))<.03,'vertical height step on diagonal');
 const land={x,z:toe+.9,y:h(x,toe+.9)},wall=conn.walk(land,0,-1.4);
 assert(wall.reason&&wall.z-toe>.20&&wall.z-toe<.30&&wall.y<.03,'Link reaches the diagonal wall without climbing: '+JSON.stringify(wall));
}
const faceVertices=new Set(),groundVertices=new Set();
let angledFaces=0;
const faceKey=([x,y,z])=>[x,y,z].map(v=>Math.round(v*1e4)).join(',');
for(let i=0;i<smithMesh.length;i+=30){
 const q=Array.from({length:3},(_,j)=>Array.from(smithMesh.slice(i+j*10,i+j*10+10)));
 if(q[0][6]===32)for(const p of q)groundVertices.add(faceKey(p));
 const angle=q.every(p=>(p[0]>41.1&&p[0]<43.9||p[0]>53.12&&p[0]<55.60)&&Math.abs(p[2]-toeAt(p[0]-ss.ox))<2e-5);
 if(!angle||q[0][6]!==11||Math.abs(q[0][7])<.2)continue;
 assert(q.every(p=>Math.abs(p[8])<1e-8),'angled in plan, plumb in mesh');
 assert(Math.max(...q.map(p=>p[1]))-Math.min(...q.map(p=>p[1]))>.97);
 angledFaces++;
 for(const p of q)faceVertices.add(faceKey(p));
}
assert(angledFaces>20&&faceVertices.size>24);
assert([...faceVertices].every(k=>groundVertices.has(k)),'both clipped terrain surfaces share every angled face vertex');
let outerSide=0,highBank=0,roundedNormals=0;
for(let i=0;i<smithMesh.length;i+=30){
 const q=Array.from({length:3},(_,j)=>Array.from(smithMesh.slice(i+10*j,i+10*j+10)));
 if(q[0][6]===11&&q[0][7]>.5&&q.every(p=>p[0]>59.45&&Math.abs(p[0]-ss.ox-conn.testSmithyEast(p[2])[0])<2e-5)){
  assert(q.every(p=>Math.abs(p[8])<1e-8),'the creek return stays vertical');
  outerSide++;
  if(q.every(p=>p[2]>.5&&p[2]<9.5)&&Math.max(...q.map(p=>p[1]))-Math.min(...q.map(p=>p[1]))>1.15)highBank++;
 }
 if(q[0][6]===32&&q.every(p=>p[0]>42&&p[0]<43&&p[2]<toeAt(p[0]-ss.ox)+.0001&&p[2]>toeAt(p[0]-ss.ox)-.18)){
  if(Math.max(...q.map(p=>p[1]))-Math.min(...q.map(p=>p[1]))>.008)roundedNormals++;
 }
}
assert(outerSide>35&&highBank>16,'continuous cliff around the creek turn');
assert(conn.smithyProof('creek')&&walker.x>60.8&&walker.z>17,'creek preview starts on clear dry ground');
assert(roundedNormals>0,'the top rolls into the edge');
const cave=SMITHY_MODULE.cave.door,caveX=ss.ox+cave[0],mouthAt=conn.doorOutside(CONNECTED_WORLD.portals.find(p=>p.id===17));
assert.ok(h(47.2,14.999)>.98&&h(47.2,15.001)<.10,'Smithy cliff still ramps down');
let caveStep={x:caveX,z:mouthAt.z,y:0};
for(let i=0;i<120&&!caveStep.smithyPortal;i++){
 caveStep=conn.walk(caveStep,0,-.04);
 if(caveStep.reason)throw Error('Cave opening blocked '+JSON.stringify(caveStep));
}
assert.equal(caveStep.smithyPortal,17,'Physical cave mouth failed to lead to native interior');
const [wellL,wellT,wellR,wellB]=SMITHY_MODULE.pits[0].box,wellX=ss.ox+(wellL+wellR)/2;
let wellStep={x:wellX,z:ss.oz+wellB+.14,y:0};
for(let i=0;i<35&&!wellStep.smithyPortal;i++)wellStep=conn.walk(wellStep,0,-.05);
assert.equal(wellStep.smithyPortal,126,'Physical well mouth failed to lead to native shaft');
conn.smithyProof('cave');
assert(conn.testFree(ss,walker.x,walker.z),'cave quick start is in front of the cave, outside the bushes');
assert.ok(conn.enterSmithyOpening(caveStep,{dx:0,dz:-.04},.02)&&conn.indoors(),'Cave did not load its original interior');
conn.smithyProof('well');
assert.ok(conn.enterSmithyOpening(wellStep,{dx:0,dz:-.04},.02)&&!conn.indoors(),'Well must fall before loading the interior');
const shaftZ=walker.z;
conn.tickAir(.10);
assert.ok(walker.y<-.10&&walker.z<shaftZ&&!conn.indoors(),'The well fall lost gravity or forward motion');
conn.tickAir(.25);
assert.ok(conn.indoors(),'Well fall did not load its original room');
conn.smithyProof('drop');
assert.ok(walker.y>1.14&&Math.abs(walker.x-wellX)<1e-7,'spawn aligned over the original shaft');
let drop=walker;
for(let i=0;i<35&&!drop.smithyPortal;i++){
 drop=conn.walk(drop,0,.046);
 assert(!drop.reason,'upper well approach: '+JSON.stringify(drop));
 if(!drop.smithyPortal)assert(drop.y>1.14,'full-height upper ground all the way to the drop');
}
assert.equal(drop.smithyPortal,126);
assert(drop.fromCliff&&drop.z>14.999&&drop.z<15.06&&Math.abs(drop.x-wellX)<1e-7);
const edgeBefore=drop.z;
assert(conn.enterSmithyOpening(drop,{dx:0,dz:.046},.02));
conn.tickAir(.12);
assert.ok(walker.y<1.02&&walker.y>.90&&walker.z>edgeBefore&&walker.z<wellT&&!conn.indoors(),'upper drop travels through the real gap in front of the shaft');
conn.tickAir(.29);
assert.ok(walker.y<-.5&&walker.z>wellT+.16&&!conn.indoors()&&!walker.drop.approach,'through the real shaft before transfer');
conn.tickAir(.11);
assert.ok(conn.indoors(),'physical upper drop reaches the original room');
// A small input steps off the same cliff, but doesn't teleport over
// the physical setback. Once landed, the original foot approach stays open.
conn.smithyProof('drop');
let creep=walker;
for(let i=0;i<30&&!creep.fromCliff;i++)creep=conn.walk(creep,0,.015);
assert(creep.fromCliff&&conn.enterSmithyOpening(creep,{dx:0,dz:.015},.02));
conn.tickAir(.32);
assert(!conn.indoors()&&!walker.drop&&Math.abs(walker.y)<.01&&walker.z>15.19&&walker.z<wellT-.12,'slow step lands before the rim');
for(let i=0;i<30&&!walker.smithyPortal;i++)walker=conn.walk(walker,0,.04);
assert.equal(walker.smithyPortal,126,'a slow step can still enter from the lower ground');
conn.smithyProof('stairs');
let dirtInWell=0,verticalCliff=0,extension=0,projectedSlope=0;
for(let i=0;i<smithMesh.length;i+=30){const a=Array.from({length:3},(_,j)=>Array.from(smithMesh.slice(i+10*j,i+10*j+10)));
 const [x,y,z]=[0,1,2].map(k=>a.reduce((n,p)=>n+p[k]/3,0));
 if(x>ss.ox+wellL+.02&&x<ss.ox+wellR-.02&&z>ss.oz+wellT+.02&&z<ss.oz+wellB-.02&&Math.abs(y)<.05)dirtInWell++;
 if(x>47&&x<53&&z>12.1&&z<14.9&&y>1.18&&(a[0][6]===11||a[0][6]===1))projectedSlope++;
 if(Math.abs(y-1.138)<.006&&z>15.001&&z<15.75&&x>wellX-.5&&x<wellX+.5&&a.every(p=>p[6]===32))extension++;
 if(a.every(p=>Math.abs(p[2]-(ss.oz+15))<1e-5&&p[9]>.99)&&Math.max(...a.map(p=>p[1]))-Math.min(...a.map(p=>p[1]))>.7)verticalCliff++;
}
assert.ok(verticalCliff>15&&!dirtInWell&&!extension&&!projectedSlope,{verticalCliff,dirtInWell,extension,projectedSlope});
const water=[];
for(let i=0;i<smithMesh.length;i+=10)if(smithMesh[i+6]===6){
 const [x,y,z]=smithMesh.slice(i,i+3);
 const trough=layout.furniture.some(({kind,box:[l,t,r,b]})=>kind==='trough'&&x>ss.ox+l&&x<ss.ox+r&&z>ss.oz+t&&z<ss.oz+b);
 if(!trough)water.push(y);
}
if(water.length!==6*(SMITHY_MODULE.deepWaterCells-HYDRO.bodies[34].split('3').length+1)||water.some(y=>Math.min(Math.abs(y+.20),Math.abs(y+2.375))>1e-4))throw Error('Missing or unlevel water surface');
if(ANNEX_MODULE.stairs[0][0]!==7||ANNEX_MODULE.stairs[1][0]!==23)throw Error('Annex stair bearings not ROM derived');
window.smithy={holdFrames:hold,yFall:high.y-land.y,stairs,waterCells:water.length/6};



const legacy=parts.find(p=>p[0]==='east bank vertical cliff');
if(JSON.stringify(legacy[3])!==JSON.stringify(HYDRO.style.bank)||HYDRO.style.shorePixels.length!==3||
 HYDRO.style.shorePixels.some(x=>x<=200))throw Error('Original Kakariko bank template missing or source stencil empty');
const eastAudit={};
for(const id of [18,26]){
 const s=conn.getScene('area',id),mesh=conn.mesh(s);
 let count=0,ground=0;
 for(let i=0;i<mesh.length;i+=10){
  if(mesh[i+6]===32)ground++;
  if(mesh[i+6]===6){count++;if(!HYDRO.surfaces.slice(1).some(y=>Math.abs(mesh[i+1]-y)<1e-5))throw Error('Nonlevel water surface');}
 }
 if((id===26?ground<64*64*6:ground!==64*64*6)||count!==6*[...HYDRO.bodies[id]].filter(k=>k!=='3'&&k!=='0').length)throw Error('Incomplete eastern terrain');
 const water=s.grid.findIndex((k,i)=>k===8&&i%64>5&&i%64<58);
 const x=s.ox+(water%64+.5)*.5,z=s.oz+(Math.floor(water/64)+.5)*.5;
 const p={x,z,y:conn.areaHeight(s,x,z)};
 if(conn.walk(p,.03,0).reason===''||p.y>HYDRO.surfaces[Number(HYDRO.bodies[id][water])])throw Error('Pond water needs physical depth and collision');
 eastAudit[id]={water:count/6,tree:layouts.get(id).length};
}
const p18=conn.getScene('area',18),w26=conn.getScene('area',26);
const samePoint=(p,q,tol=1e-5)=>Math.hypot(...p.map((x,i)=>x-q[i]))<tol;
const crest=parts.find(p=>p[0]==='east bank vertical cliff')[1].filter((_,i)=>i%2===0);
if(crest.some(a=>!builtCliff[1].some(p=>samePoint(p,a))))throw Error('Approved bank outline moved');
// Smoothing is a local render-only fit: keep both tips and the gameplay
// rim pinned, and remove the high-frequency east edge steps.
if(QUARRY_RENDER.length>QUARRY.length+25)throw Error('Quarry smoothing exceeded the station budget');
let shift=0,roughBefore=0,roughAfter=0;
const visual=QUARRY.map(([z,x,y,X,Y])=>{
 const i=QUARRY_RENDER.findIndex(r=>r[0]>=z);
 const b=QUARRY_RENDER[i],a=QUARRY_RENDER[Math.max(0,i-1)],g=b[0]===a[0]?0:(z-a[0])/(b[0]-a[0]);
 const V=a[3]+(b[3]-a[3])*g,H=a[4]+(b[4]-a[4])*g;
 if(Math.abs(X-V)>.181||Math.abs(H-Y)>1e-6)throw Error('Quarry polish moved a height or exceeded its visual tolerance');
 shift=Math.max(shift,Math.abs(X-V));
 return V;
});
if(shift<.025)throw Error('Quarry polish is not in scene');
for(let i=1;i<QUARRY.length-1;i++){
 if(QUARRY[i][0]<QUARRY[0][0]+2||QUARRY[i][0]>QUARRY.at(-1)[0]-2)continue;
 const [zp]=QUARRY[i-1],[z]=QUARRY[i],[zn]=QUARRY[i+1],a=(z-zp)/(zn-zp);
 roughBefore+=(QUARRY[i][3]-(QUARRY[i-1][3]*(1-a)+QUARRY[i+1][3]*a))**2;
 roughAfter+=(visual[i]-(visual[i-1]*(1-a)+visual[i+1]*a))**2;
}
if(roughAfter>=roughBefore*.84)throw Error('Quarry contour did not smooth out');
let welded=0;
for(const [i,p] of builtCliff[1].entries()){
 if(i%2===1)continue;
 const toe=builtCliff[1][i+1];
 if(p[0]!==toe[0]||p[2]!==toe[2]||Math.abs(toe[1]+2.635)>1e-6)throw Error('Quarry wall is not a vertical drop');
}
if(builtCliff[2].length!==builtCliff[1].length||
   builtLake[1].some(p=>p[1]!==-2.375)||builtLake[1].length!==2*QUARRY_RENDER.length)throw Error('Continuous ring or flat lake failed');
for(const district of [w26,ss]){
 const m=conn.mesh(district);
 const rim=QUARRY_RENDER.filter(p=>p[0]>=district.oz&&p[0]<=district.oz+32);
 const used=[];
 for(let j=0;j<m.length;j+=10)if(m[j+6]===32){
  const p=m.slice(j,j+3);
  const z=p[2];
  const r=QUARRY_RENDER.findIndex(row=>row[0]>z);
  if(r>0){
   const a=QUARRY_RENDER[r-1],b=QUARRY_RENDER[r],u=(z-a[0])/(b[0]-a[0]);
   if(p[0]<a[3]+(b[3]-a[3])*u-.00004)throw Error('Grass inside the quarry ' + JSON.stringify([...p]));
  }
  if(p[0]<40)used.push(p);
 }
 for(const [z,, ,x,y] of rim){
  if(!used.some(q=>samePoint(q,[x,y,z])))throw Error('Terrain does not meet the common quarry edge '+JSON.stringify([x,y,z]));
  welded++;
 }
}
if(welded<75)throw Error('Incomplete quarry terrain contact');
window.lakeWelds=welded;

for(let x=32;x<=64;x+=.5){
 const a=conn.areaHeight(w26,x,0),b=conn.areaHeight(ss,x,0);
 if(Math.abs(a-b)>1e-9)throw Error('Woods/Smithy land seam '+JSON.stringify({x,a,b}));
}
const checkSeam=(a,b,axis,fixed,zero,lo,hi,level)=>{
 const getEdge=(m)=>new Set(Array.from({length:m.length/10},(_,i)=>i*10).filter(i=>m[i+6]===6&&Math.abs(m[i+axis]-fixed)<.00001&&Math.abs(m[i+1]-level)<.00001).map(i=>m[i+2-axis]));
 for(const s of [a,b]){
  const points=getEdge(conn.mesh(s));
  for(let q=lo;q<=hi;q+=.5)if(!points.has(zero+q))throw Error('Water line does not continue '+s.id+' '+q);
 }
};
checkSeam(p18,w26,2,-32,32,30,32,1.46);
checkSeam(w26,ss,2,0,32,30.5,32,-.20);
for(let x=32;x<=64;x+=.5)if(Math.abs(conn.areaHeight(conn.getScene('area',18),x,-32)-conn.areaHeight(conn.getScene('area',26),x,-32))>1e-9)throw Error('Pond/Woods terrain seam');
// Verify the routes connect through their interiors under the actual movement
// function (including player radius), not merely at the four local seam strips.
for(const id of [17,18,26]){
 const s=conn.getScene('area',id);
 const exits=conn.tracks.filter(t=>t.r.a===id||t.r.b===id).map(t=>{
  const p=conn.trailStart(t,id).p;
  return [Math.floor((p.x-s.ox)*2),Math.floor((p.z-s.oz)*2)];
 });
 const queue=[exits[0]],seen=new Set(queue.map(q=>q.join(',')));
 for(const [i,j] of queue){
  const x=s.ox+i*.5+.25,z=s.oz+j*.5+.25,p={x,z,y:conn.areaHeight(s,x,z)};
  for(const [di,dj] of [[0,1],[1,0],[0,-1],[-1,0]]){
   const a=i+di,b=j+dj,key=[a,b].join(',');
   if(a<0||b<0||a>=64||b>=64||seen.has(key))continue;
   const next=conn.walk(p,di*.5,dj*.5);
   if(next.reason||Math.hypot(next.x-x-di*.5,next.z-z-dj*.5)>.001)continue;
   seen.add(key);queue.push([a,b]);
  }
 }
 if(exits.some(e=>!seen.has(e.join(','))))throw Error('Trailheads disconnected inside '+id+': '+JSON.stringify(exits));
}
window.eastAudit=eastAudit;

for(const t of conn.tracks){
 for(const [from,to] of [[t.r.a,t.r.b],[t.r.b,t.r.a]]){
  const spot=conn.trailStart(t,from),sign=from===t.r.a?t.sign:-t.sign;
  let q=spot.p, count=0,didCross=false,climb=0;
  conn.set(spot.s,q,spot.heading);
  const basis=[yaw,pitch,linkYaw],initial=q[t.cross],seen=[];
  for(let j=0;j<46;j++){
   const next=conn.walk(q,t.cross==='x'?sign*.05:0,t.cross==='z'?sign*.05:0);
   if(next.reason){seen.push(next.reason);break;}
   climb=Math.max(climb,Math.abs(next.y-q.y));
   q=next;walker=q;conn.refresh();
   if(conn.owner(q.x,q.z)===to)didCross=true;
   count++;if((q[t.cross]-t.edge)*sign>1.15)break;
  }
  if(!didCross||count<26||climb>.073||basis.some((v,i)=>v!==[yaw,pitch,linkYaw][i]))throw Error(JSON.stringify({t:t.r.id,from,to,count,climb,q,seen}));
  results.push([t.r.id,from,to,count,climb]);
  // The touch-sized trail button goes through this same gameplay path, not a shortcut.
  q=spot.p;conn.set(spot.s,q,spot.heading);walker=q;conn.refresh();
  if(!conn.armTrail(t.r,from))throw Error('Unable to set up the trail button');
  for(let i=0;i<100;i++){
   const m=conn.trailAssist(q,.025);if(!m)break;
   q=conn.walk(q,m.dx,m.dz);if(q.reason)throw Error(q.reason);
   walker=q;conn.refresh();
  }
  if(conn.owner(q.x,q.z)!==to)throw Error('Trail button missed '+t.r.id);
  const bad={...spot.p,[t.along]:t.hi+.28,[t.cross]:t.edge-sign*.04};
  const rejected=conn.walk(bad,t.cross==='x'?sign*.12:0,t.cross==='z'?sign*.12:0);
  if((rejected[t.cross]-t.edge)*sign>1e-5)throw Error('Out of lane '+t.r.id+' '+from);
 }
}
// Prove an end-to-end walking loop delegates to the continuous runtime,
 // not just two selectable start positions. No teleports in the route search.
const south=conn.getScene('area',50),north=conn.getScene('area',42);
for(let x=32;x<=64;x+=.125)if(Math.abs(conn.areaHeight(south,x,64)-conn.areaHeight(north,x,64))>1e-8)throw Error('Grove and Terrace edges disagree '+x);
const joins=conn.tracks.filter(t=>t.r.a===42&&t.r.b===50);
if(joins.length!==2)throw Error('Missing original archways');
const route=(scene,from,condition)=>{
 const queue=[from],seen=new Set([from.x+','+from.z]);
 for(const p of queue){
  if(condition(p))return {end:p,seen:seen.size};
  for(const [dx,dz] of [[.5,0],[-.5,0],[0,.5],[0,-.5]]){
   const x=p.x+dx,z=p.z+dz,key=x+','+z;
   if(seen.has(key)||conn.owner(x,z)!==scene.id)continue;
   const q=conn.walk(p,dx,dz);
   if(!q.reason&&!q.drop&&Math.hypot(q.x-x,q.z-z)<1e-6){seen.add(key);queue.push({x,z,y:q.y});}
  }
 }
 return {seen:seen.size,end:null};
};
const gridStart=(scene,x,z)=>{x=Math.floor(x*2)/2+.25;z=Math.floor(z*2)/2+.25;return {x,z,y:conn.areaHeight(scene,x,z)};};
const stage=gridStart(south,joins[0].center,64.75);
conn.set(south,stage,0);
const loop=route(south,stage,p=>Math.abs(p.x-joins[1].center)<.51&&p.z<65);
if(!loop.end)throw Error('Terrace route is not physically connected '+JSON.stringify(loop));
const returnGate=conn.walk(loop.end,0,-1.25);
if(returnGate.reason||conn.owner(returnGate.x,returnGate.z)!==42)throw Error('Cannot cross to Grove clearing '+JSON.stringify(returnGate));
const clearingStart=gridStart(north,returnGate.x,returnGate.z);
const clearing=route(north,clearingStart,p=>Math.abs(p.x-47.5)<1.6&&Math.abs(p.z-47)<1.6);
if(!clearing.end)throw Error('Grove clearing inaccessible '+JSON.stringify(clearing));
window.groveRoute={terraceNodes:loop.seen,groveNodes:clearing.seen,clearing:clearing.end};
for(const id of [16,17,34,40,41,50]){
 const mesh=conn.mesh(conn.getScene('area',id));
 if(mesh.length<1000||mesh.some(x=>!Number.isFinite(x)))throw Error('Invalid exterior mesh '+id);
 if(!mesh.some((x,i)=>i%10===1&&x>1.4))throw Error('Missing vertical landmarks '+id);
}
for(const p of CONNECTED_WORLD.portals.filter(p=>p.id!==126&&p.id!==75&&p.id!==128)){
 if(!conn.doorOutside(p)||!conn.enter(p))throw Error('unplaced '+p.name);
 const s=conn.getScene('room',p.room,p);if(!conn.exitsFor(s).length)throw Error('no escape '+p.name);
 if(!conn.leave(conn.exitsFor(s)[0]))throw Error('cannot return '+p.name);
}
for(const t of conn.tracks){
 const a=ATLAS.trails.find(o=>o.id===t.r.id);
 if(!a||a.seam[t.cross==='x'?0:1]!==t.edge||Math.abs(t.center-a.seam[t.along==='x'?0:1])>.001)
  throw Error('Playable gate does not line up with the atlas: '+t.r.id);
}
// Exercise the actual scene integration and input action, not only the model.
if(!conn.readyExplore('well'))throw Error('Well approach button stopped working');
const approach={...walker};
if(conn.action()||conn.wellDebug().inWell||walker.drop)throw Error('Well entrance must not teleport on A');
const trajectories=[];
for(const speed of [2.6,4.4]){
 conn.readyExplore('well');
 for(let i=0;i<60&&!walker.drop;i++){
  if(conn.startWell({dx:0,dz:speed/60},1/60))break;
  const q=conn.walk(walker,0,speed/60);
  if(q.reason||q.drop)throw Error('Well lip failed '+JSON.stringify(q));
  walker=q;tick(1000/60);
 }
 if(!walker.drop||conn.wellDebug().inWell)throw Error('No airborne exterior approach');
 const takeoff={...walker};let prior=walker.z,transfer=null;
 for(let i=0;i<90&&walker.drop;i++){
  if(conn.action())throw Error('Actions open during shaft fall');
  tick(1000/60);conn.tickAir(1/60);
  if(!transfer&&conn.wellDebug().inWell)transfer={...walker};
  if(!transfer&&walker.z<prior-1e-8)throw Error('Reversed the run');
  prior=walker.z;
 }
 if(!transfer||walker.drop||!conn.wellDebug().inWell||walker.y!==.06||Math.abs(walker.x+9.44)>.001)throw Error('Bad landing '+JSON.stringify({takeoff,transfer,walker}));
 trajectories.push({speed,takeoff:takeoff.z,transfer:transfer.z,end:walker.z});
}
if(!(trajectories[1].transfer>trajectories[0].transfer+.025))throw Error('Run and walk need distinct horizontal travel '+JSON.stringify(trajectories));

const wellId=CONNECTED_WORLD.portals.find(p=>p.id===128);
const well=conn.getScene('room',47,wellId);
const before=conn.mesh(well);
if(before.length<8000||!before.every(Number.isFinite))throw Error('Missing 3D cave geometry');
const steps=(goal)=>{
 const todo=[{...walker}],seen=new Set();
 for(const pos of todo){
  if(goal(pos)){walker=pos;conn.refresh();return true;}
  for(const [dx,dz] of [[.25,0],[-.25,0],[0,.25],[0,-.25]]){
   const n=conn.walk(pos,dx,dz);
   if(n.reason)continue;
   const key=[Math.round(n.x*1000),Math.round(n.z*1000)].join(',');
   if(seen.has(key))continue;
   seen.add(key);if(n.drop)tick(400);todo.push(n);
  }
 }
 return false;
};
const c1=WEST_WELL.chests[1];
if(!steps(p=>Math.abs(p.x-c1.x)<.42&&p.z-c1.z>.43&&p.z-c1.z<.9))throw Error('Cannot walk to the native shelf');
if(!conn.action()||conn.wellDebug().saved.data.rupees!==20)throw Error('Chest A action or native reward failed');
if(conn.action()||conn.wellDebug().saved.data.rupees!==20)throw Error('Same chest credited twice');
const after=conn.mesh(well);if(after===before||after.length===before.length)throw Error('Chest lid did not update its 3D state');
const exit=CONNECTED_WORLD.portals.find(x=>x.id===57);
if(!steps(p=>Math.hypot(p.x-8,p.z-12.78)<.70)||!conn.action()||conn.wellDebug().inWell)throw Error('Western Well exit failed');
const expected=conn.doorOutside(exit);
if(Math.hypot(walker.x-expected.x,walker.z-expected.z)>.001||Math.hypot(walker.x-approach.x,walker.z-approach.z)<2)throw Error('Exited at drop-in instead of the east entrance');
window.wellAudit={rupees:conn.wellDebug().saved.data.rupees,exit:{x:walker.x,z:walker.z},geometryVertices:after.length/10,trajectories};

conn.readyExplore('village');
const [A,B,R,C]=conn.testPad;
const input=[];
touchActor={action(k){input.push(k);return .62;},guard(on){input.push(on?'guard on':'guard off');},cancelAction(){}};
joy={x:0,z:-1};
A.fire('pointerdown',{button:0,pointerId:2,isPrimary:false,pointerType:'touch'});
if(!conn.rollStep(performance.now(),1/60)?.dz)throw Error('Second-finger A did not enter roll motion');
A.onclick({detail:1});
tick(650);if(conn.rollStep(performance.now(),1/60))throw Error('Roll did not end');
B.fire('pointerdown',{button:0,pointerId:2,isPrimary:false,pointerType:'touch'});B.onclick({detail:1});
R.fire('pointerdown',{button:0,pointerId:3,isPrimary:false,pointerType:'touch'});
R.fire('pointerup',{pointerId:3});C.onclick({detail:1});
if(input.join(',')!=='roll,swing,guard on,guard off'||cameraMode!=='fps')throw Error('Touch controls failed '+JSON.stringify(input));

conn.enableTestWorld(wideBytes);
const W=candidateCrossings();
if(W.length!==2)throw Error('Native playtest routes failed '+JSON.stringify(W));
function candidateCrossings(){
 const routes=[];
 for(const test of [{from:18,to:19,x:64,min:-55,max:-40},{from:26,to:27,x:64,min:-20,max:-1}]){
  const {from,to,x,min,max}=test,s=conn.getScene('area',from);
  for(let z=min;z<=max;z+=.25){
   const start={x:x-.67,y:conn.areaHeight(s,x-.67,z),z};
   let p=start;
   for(let i=0;i<28&&!p.reason;i++)p=conn.walk(p,.05,0);
   if(p.reason||conn.owner(p.x,p.z)!==to)continue;
   const dest=p;for(let i=0;i<28&&!p.reason;i++)p=conn.walk(p,-.05,0);
   if(p.reason||conn.owner(p.x,p.z)!==from||Math.abs(p.x-start.x)>.002)continue;
   routes.push({from,to,z,deltaY:dest.y-start.y});break;
  }
 }
 return routes;
}
for(let id=0;id<64;id++){
 if(!conn.testReviewScreen(id)||conn.wideWorld().area!==id)throw Error('No valid actual reviewer spawn in screen '+id);
}
if(conn.testReviewScreen(-1)||conn.testReviewScreen(64)||conn.testReviewScreen(1.1))throw Error('Invalid review district was accepted');
for(const p of CASTLE_ROOM_DATA.portals){
 const q=conn.doorOutside(p);
 if(!q)throw Error('Castle doorway has no registered exterior return '+p.id);
 const x=p.id===50?109.23:96,z=p.id===50?-18.31:-14.55;
 if(!conn.set(null,{x,z,y:q.y},0)||!conn.action()||!conn.indoors())throw Error('Native Castle room could not open from the real action at its threshold '+p.room);
 const sc=conn.getScene('room',p.room,p),vs=conn.mesh(sc);
 if(!vs.length||vs.some(v=>!Number.isFinite(v)))throw Error('Castle room has no valid mesh '+p.room);
 if(!conn.exitsFor(sc).includes(p)||!conn.leave(p)||conn.indoors())throw Error('Castle room exit did not return to its original door '+p.id);
 if(Math.hypot(walker.x-q.x,walker.z-q.z)>1e-8)throw Error('Castle door return anchor was lost');
}
// Enable the same registered world slice as the separate private preview.
conn.enableTestWorld(wideBytes,CASTLE_ROOM_DATA.vestibule);
if(!conn.set(null,{x:96,z:-12,y:0},0))throw Error('Missing vestibule approach');
const outside=conn.wideWorld(),originalYaw=yaw;
let q={...walker,y:0},lastY=q.y;
for(let i=0;i<149;i++){
 q=conn.walk(q,0,-.05);
 if(q.reason||conn.indoors()||Math.abs(lastY-q.y)>.145)throw Error('Entry hall seam rejected at '+JSON.stringify(q));
 if(i===54){walker=q;if(conn.action()||conn.indoors())throw Error("The old doorway action still loads a scene");}
 lastY=q.y;
}
if(q.z>=-19.35||q.y<.40)throw Error('Walk did not reach the modeled vestibule');
walker=q;
if(conn.action()||conn.indoors())throw Error('Vestibule still activates the legacy hall portal');
const end=conn.walk(q,0,-1.3);
if(!end.reason||end.z<-20.30)throw Error('Unbuilt far continuation is open');
for(let i=0;i<149;i++){
 q=conn.walk(q,0,.05);
 if(q.reason||conn.indoors()||Math.abs(lastY-q.y)>.145)throw Error('Return through the gate failed');
 lastY=q.y;
}
if(Math.hypot(q.x-outside.x,q.z-outside.z)>.002||yaw!==originalYaw)
 throw Error('Castle walk changed world space or camera heading');
console.log('Continuous Castle entry: 149 walking steps each way, no transition; capped future passage.');
conn.enableTestWorld(wideBytes,{...CASTLE_ROOM_DATA.vestibule,upper:true});
if(!conn.set(null,{x:82.75,z:-26.75,y:1.92},0))throw Error('Missing west upper approach');
let upstairs=walker;
for(const [x,z] of [[82.75,-31],[108.75,-31],[108.75,-26.75]]){
 for(let i=0;i<900;i++){
  const dx=x-upstairs.x,dz=z-upstairs.z,d=Math.hypot(dx,dz);
  if(d<1e-8)break;
  upstairs=conn.walk(upstairs,dx*Math.min(1,.046/d),dz*Math.min(1,.046/d));
  if(upstairs.reason||upstairs.y!==1.92||conn.indoors())throw Error('Upper Castle transition: '+JSON.stringify(upstairs));
 }
}
if(Math.hypot(upstairs.x-108.75,upstairs.z+26.75)>1e-7)throw Error('Upper door seam did not reach East terrace');
console.log('Upper Castle controller: west door, cross-chunk interior, east exterior, one floor and scene.');
// Execute the actual default startup path against the ROM field fetch, not
// an isolated manual spawn. Distinguish from the old default map overlook.
window.defaultBoot=()=>{
 conn.enableTestWorld(null);
 const S=romWorldLaunch(new URLSearchParams(location.search));
 conn.readyExplore(S.play);
};
window.auditConnectedWalk=tracks=>{
 const audit={};
 for(const [name,track] of Object.entries(tracks)){
  let p={...walker};const screens=new Set([conn.owner(p.x,p.z)]);
  for(const glyph of track){
   const [a,b]={N:[0,-.25],S:[0,.25],E:[.25,0],W:[-.25,0]}[glyph];
   const q=conn.walk(p,a,b);
   if(q.reason||q.drop||Math.hypot(q.x-p.x-a,q.z-p.z-b)>.002)
    throw Error(name+' route stopped at '+JSON.stringify([p,q,glyph]));
   p=q;screens.add(conn.owner(p.x,p.z));
  }
  audit[name]={length:track.length,to:[Math.round(p.x*4)/4,Math.round(p.z*4)/4],screens:[...screens]};
 }
 return audit;
};
window.getDefaultBoot=()=>({p:conn.wideWorld(),cameraMode,active:!conn.indoors()});
window.wideRoutes=W;
window.results=results;


`;
const follow=html.slice(html.indexOf('const FOLLOW_CLASSIC='),html.indexOf('function updateGroundCamera(){'));
vm.runInContext(fs.readFileSync('kakariko-connected/live-house/play/world-launch.js','utf8')+'\n'+fs.readFileSync('kakariko-connected/live-house/collision/placement.js','utf8')+art+follow+html.slice(html.indexOf('function buildWalkWorld('),html.indexOf('const walkWorld='))+setup+src.replace('render,renderOutdoor,', 'testSmithyToe:smithyToeAt,testSmithyRound:smithyRimRadius,testSmithyEast:smithyEastAt,testSmithyLayout:smithyPropLayout,testFree:free,testReviewScreen:id=>reviewLightScreen(wideLight,id),enableTestWorld:(bytes,vestibule)=>wideLight=bytes?makeWideLight(WIDE_LIGHT,bytes,legacyGround,null,null,vestibule):null,testPad:[aBtn,bBtn,rBtn,cBtn],action:act,romPixel,inspectTrees:()=>[sharedTreeLayout(),treeAssets],tracks,owner,trailStart,armTrail,mesh:geom,areaHeight,enter,leave,doorOutside,getScene,exitsFor,set,render,renderOutdoor,')+'\n'+checks,c);
assert.equal(c.window.results.length,28);
vm.runInContext(html.slice(html.indexOf('const ROM_PROP='),html.indexOf('const data=')),c);
c.window.defaultBoot();
await new Promise(r=>setImmediate(r));
const boot=c.window.getDefaultBoot();
assert.equal(boot.cameraMode,'third');
assert.equal(boot.p.area,44);
assert.equal(boot.p.x,108);
assert.equal(boot.p.z,49.5);
assert(boot.active&&boot.p.terrain==='sprites');
// Exercise the real outdoor resource builders and renderer with a recording WebGL sink.
const frames=[],images=[],areaUploads=[],samples=[];
let bound=null,id=0,deletes=0;
const gpu={
 createBuffer:()=>({id:id++}),bindBuffer:(_,b)=>{bound=b;},
 bufferData:(_,d)=>{areaUploads.push(d.byteLength);bound.bytes=d.byteLength;},
 deleteBuffer:()=>deletes++,drawArrays:(_,first,count)=>samples.push([bound.id,first,count]),
 createTexture:()=>({}),activeTexture(){},bindTexture(){},texImage2D(){},texParameteri(){},generateMipmap(){},
 getUniformLocation:(_,n)=>n,getParameter:()=>4096,uniform1i(){},uniform1f(){},uniform2f(){},uniform4f(){},
 enableVertexAttribArray(){},vertexAttribPointer(){},enable(){},disable(){},
};
c.requestAnimationFrame=f=>frames.push(f);
c.Image=class{set src(url){assert(fs.existsSync(root+url.split('/').at(-1))||fs.existsSync(root+'world/'+url.split('/').at(-1)),url);images.push(()=>this.onload());}};
c.authorGPU=gpu;
c.worldGate=[];
c.window.romWorldFinish=ok=>c.worldGate.push(ok);
vm.runInContext(`
 window.drawResident=(x,y,z,pitch,yaw)=>{
  cameraMode='fly';eye={x,y,z};
  const c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const b={right:[c,0,-s],up:[s*sp,cp,c*sp],back:[s*cp,-sp,c*cp]};
  conn.bindAtlasOverlay(authorGPU,0,true);
  conn.renderOutdoor(authorGPU,0,[[0,0,3],[1,12,3],[2,24,1],[3,28,3]],()=>{},worldView([x,y,z],b,.577,1.03,true,420));
 };
 window.isResident=conn.worldIsResident;
`,c);
c.window.drawResident(108,11,54,-.3,0);
assert(!c.window.isResident()&&!samples.length&&!c.worldGate.includes(true),'world must stay hidden until all scenery is ready');
const startedWarm=Date.now();
while(frames.length)frames.shift()();
const measuredWarmMs=Date.now()-startedWarm;
assert(!c.window.isResident()&&!c.worldGate.includes(true),'all legacy material textures must also finish');
while(images.length)images.shift()();
assert(c.window.isResident(),'every outdoor mesh and legacy texture must be resident');
const uploadsAtStart=areaUploads.length;
assert.equal(uploadsAtStart,61,'60 individual sectors plus the mountain mouth; four Kakariko sectors are in the main scene buffer');
const seenBuffers=new Set(),initialTests=[
 [108,11,54,-.3,0],[108,11,54,-.3,Math.PI],
 [96,90,0,-Math.PI/2,0],[-31,90,-127,-.85,-2.4],
 [223,90,127,-.9,.78],[159,45,-99,-.65,-1.2]
];
for(const view of initialTests){
 samples.length=0;c.window.drawResident(...view);
 assert(samples.length>0&&samples.length<240,'offscreen sectors must not all draw');
 for(const [buffer] of samples)seenBuffers.add(buffer);
}
assert(c.worldGate.includes(true));
assert(seenBuffers.size>=34,'views should see many different resident buffers; got '+seenBuffers.size);
assert.equal(areaUploads.length,uploadsAtStart,'turning or traversing must never upload more scenery');
assert.equal(deletes,0,'camera motion must never evict scenery');
const totalMeshBytes=areaUploads.reduce((a,b)=>a+b,0);
console.log('Outdoor residency:',{uploadsAtStart,totalMeshBytes,visibleAcrossViews:seenBuffers.size,measuredWarmMs});
const routes=JSON.parse(fs.readFileSync('kakariko-connected/live-house/evidence/whole-world-walks.json','utf8'));
const walked=c.window.auditConnectedWalk(routes);
assert.deepEqual(Array.from(walked.castle.to),[96.5,18]);
assert.deepEqual(Array.from(walked.woods.to),[62,-13]);
assert.deepEqual(Array.from(walked.kakariko.to),[1.5,-2.75]);
console.log('Continuous on-foot routes from the default start:',walked);
console.log('Plain/default entry: actual asynchronous startup reaches Link’s House on foot on the ROM atlas.');
console.log('Verified fourteen two-way connected trails, no camera reset, continuous height, blocked off-path crossing, and existing room doors.');console.log(c.window.results);

for(const id of [34,40,41]){const mask=fs.readFileSync(root+'world/a'+id+'-material.png');assert.equal(mask.readUInt32BE(16),256);assert.equal(mask.readUInt32BE(20),256);}
console.log('Maze kit material/geometry checks',c.window.kit);
console.log('Annex alignments verified',c.window.annex);
console.log('ROM elevation mechanics in play',c.window.smithy);

const atlasMeta=JSON.parse(fs.readFileSync(root+'world/kakariko-combined.json','utf8'));
const atlasPng=fs.readFileSync(root+'world/kakariko-combined.png');
assert.equal(atlasPng.readUInt32BE(16),1536);assert.equal(atlasPng.readUInt32BE(20),2560);
assert.equal(atlasMeta.screens.length,13);assert.equal(atlasMeta.trails.length,14);
assert.match(html,/worldAtlasOn>.5/);assert.match(html,/if\(!atlasRegion\)gl.generateMipmap/);
console.log('Single atlas aligns all fourteen dynamic gameplay crossings.');

console.log('Original village tree anchors by neighboring screen',c.window.treeReuse);

console.log('Northern Pond and West Woods',c.window.eastAudit);

console.log('Bank cut and color use the same Kakariko kit; ROM dry and wet joins pass.');

console.log('Shared 3D points along the old/new cliff returns:',c.window.lakeWelds);

console.log('Western Well playable route',c.window.wellAudit);
console.log('Continuous Grove loop',c.window.groveRoute);
console.log('Canopy bridge audit',c.window.crownAudit);

console.log('Wide Light World controller joins',c.window.wideRoutes);
