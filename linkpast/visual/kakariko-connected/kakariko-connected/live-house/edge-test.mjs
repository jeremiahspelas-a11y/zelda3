import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const root='kakariko-reference/private-site/dist/connected-village/', html=fs.readFileSync(root+'index.html','utf8');
const built=JSON.parse(html.slice(html.indexOf('const data=')+11).split(';const material=')[0]).parts;
const builtCliff=built.find(p=>p[0]==='east bank vertical cliff'),builtLake=built.find(p=>p[0]==='east lake');
const terrain=JSON.parse(fs.readFileSync('kakariko-reference/verify-data.json','utf8'));
const ledge=JSON.parse(html.match(/const sourceLedges=(.*?);\n/)[1]);const overlay=new RegExp(html.match(/const terrainOverlay=\/(.*?)\//)[1]);
class El{style={};addEventListener(){};children=[];classList={remove(){},add(){}};append(...args){this.children.push(...args)};insertBefore(){};replaceChildren(){this.children=[]};setAttribute(){};showModal(){this.open=true};close(){this.open=false}}
const els=new Map(); const $=id=>{if(!els.has(id))els.set(id,new El());return els.get(id)};
let stepClock=1500;
const c=vm.createContext({gl:null,builtCliff,builtLake,data:terrain,URLSearchParams,location:{search:""},sourceLedges:ledge,parts:terrain.parts.map(p=>[p[0],p[1],overlay.test(p[0])?[]:p[2],p[3]]),console,setInterval:()=>0,clearInterval:()=>{},performance:{now:()=>stepClock},tick:(ms)=>{stepClock+=ms;},document:{createElement:()=>new El(),body:new El(),getElementById:$},window:{addEventListener(){}},$});
const src=html.slice(html.indexOf('const CONNECTED_WORLD='),html.indexOf('function markerVertices'));
const setup=[
 'const walkWorld=buildWalkWorld(parts,new Set());',
 "let walker={x:3,y:0,z:-3}, cameraMode='map', yaw=0, pitch=0, linkYaw=0, linkMoving=false,linkMotionTime=0,dirty;",
 'function setCameraMode(m){cameraMode=m;} function clearCameraInput(){} function updateGroundCamera(){}',
 'const btnThird=new (document.body.constructor)();'
].join('\n');
const checks=`
const results=[];
const [romX,romZ]=conn.romPixel(32,19.5);
if(romX!==1024||romZ!==2360)throw Error('HUD map registration drift');
const [layouts,treeAssets]=conn.inspectTrees(), oldTrees=inspectVillage(data.parts), occupied=[...layouts.values()].flat();
if(layouts.size!==7||occupied.length<100||!oldTrees.length)throw Error('Missing connected scenery');
for(const a of occupied){
 const scene=conn.getScene('area',a.id);
 if(Math.abs(a.y-conn.areaHeight(scene,a.x,a.z))>1e-8)throw Error('Floating tree '+JSON.stringify(a));
 for(const b of occupied)if(a!==b&&Math.hypot(a.x-b.x,a.z-b.z)-a.radius-b.radius<.0999)throw Error('Shared tree overlap');
 for(const b of oldTrees)if(Math.hypot(a.x-b.X,a.z-b.Z)-a.radius-b.radius<.0999)throw Error('Village tree overlap at a join');
}
const prototype=oldTrees.find(a=>a.b[3][1]>a.b[3][0]);
if(treeAssets.mesh.length!==3*(prototype.a[2].length+prototype.b[2].length)||
   treeAssets.mesh.at(-1)[1].some((v,i)=>v!==prototype.b[3][i]/255))throw Error('Original tree mesh or palette replaced');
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
const ledgeX=47.26,ledgeStart=12.455,high={x:ledgeX,z:ledgeStart,y:h(ledgeX,ledgeStart)};
let land,hold=0;
for(let i=0;i<26;i++){
 const q=conn.walk(high,0,.06);if(q.drop){land=q;break;}
 if(!q.reason.includes('Hold'))throw Error('No holding behavior '+JSON.stringify(q));
 hold++;tick(16.7);
}
if(!land||hold<18||land.y>=high.y-.42||land.z<15)throw Error('Smithy hop validation '+JSON.stringify({hold,land}));
const air=conn.walk(land,0,.07);if(air.z!==land.z)throw Error('Control during drop');
tick(333);
let reverse=conn.walk({...land,drop:null},0,-.65);
if(!reverse.reason||reverse.z<14.81||reverse.drop)throw Error('Reverse ledge climb allowed');
for(const [id,b] of [[100,SMITHY_MODULE.shop],[17,SMITHY_MODULE.cave]]){
 const p=CONNECTED_WORLD.portals.find(x=>x.id===id),q=conn.doorOutside(p);
 if(!q||Math.abs(q.x-(ss.ox+b.door[0]))>.46||q.z<=b.door[1])throw Error('Smithy portal fit '+JSON.stringify(q));
}
const water=[];for(let i=0;i<smithMesh.length;i+=10)if(smithMesh[i+6]===6)water.push(smithMesh[i+1]);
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
let welded=0;
for(const [i,p] of builtCliff[1].entries()){
 if(i%2===1)continue;
 const toe=builtCliff[1][i+1];
 if(p[0]!==toe[0]||p[2]!==toe[2]||Math.abs(toe[1]+2.635)>1e-6)throw Error('Quarry wall is not a vertical drop');
}
if(builtCliff[2].length!==builtCliff[1].length||
   builtLake[1].some(p=>p[1]!==-2.375)||builtLake[1].length!==2*QUARRY.length)throw Error('Continuous ring or flat lake failed');
for(const district of [w26,ss]){
 const m=conn.mesh(district);
 const rim=QUARRY.filter(p=>p[0]>=district.oz&&p[0]<=district.oz+32);
 const used=[];
 for(let j=0;j<m.length;j+=10)if(m[j+6]===32){
  const p=m.slice(j,j+3);
  const z=p[2];
  const r=QUARRY.findIndex(row=>row[0]>z);
  if(r>0){
   const a=QUARRY[r-1],b=QUARRY[r],u=(z-a[0])/(b[0]-a[0]);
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
for(const id of [16,17,34,40,41]){
 const mesh=conn.mesh(conn.getScene('area',id));
 if(mesh.length<1000||mesh.some(x=>!Number.isFinite(x)))throw Error('Invalid exterior mesh '+id);
 if(!mesh.some((x,i)=>i%10===1&&x>1.4))throw Error('Missing vertical landmarks '+id);
}
for(const p of CONNECTED_WORLD.portals.filter(p=>p.id!==126&&p.id!==75)){
 if(!conn.doorOutside(p)||!conn.enter(p))throw Error('unplaced '+p.name);
 const s=conn.getScene('room',p.room,p);if(!conn.exitsFor(s).length)throw Error('no escape '+p.name);
 if(!conn.leave(conn.exitsFor(s)[0]))throw Error('cannot return '+p.name);
}
for(const t of conn.tracks){
 const a=ATLAS.trails.find(o=>o.id===t.r.id);
 if(!a||a.seam[t.cross==='x'?0:1]!==t.edge||Math.abs(t.center-a.seam[t.along==='x'?0:1])>.001)
  throw Error('Playable gate does not line up with the atlas: '+t.r.id);
}
window.results=results;
`;
vm.runInContext(html.slice(html.indexOf('function buildWalkWorld('),html.indexOf('const walkWorld='))+setup+src.replace('render,renderOutdoor,', 'romPixel,inspectTrees:()=>[sharedTreeLayout(),treeAssets],tracks,owner,trailStart,armTrail,mesh:geom,areaHeight,enter,leave,doorOutside,getScene,exitsFor,set,render,renderOutdoor,')+'\n'+html.slice(html.indexOf(' function villageTreeParts('),html.indexOf(' function villageTreeAsset(')).replace('villageTreeParts','inspectVillage')+checks,c);
assert.equal(c.window.results.length,22);
console.log('Verified eleven two-way connected trails, no camera reset, continuous height, blocked off-path crossing, and existing room doors.');console.log(c.window.results);

for(const id of [34,40,41]){const mask=fs.readFileSync(root+'world/a'+id+'-material.png');assert.equal(mask.readUInt32BE(16),256);assert.equal(mask.readUInt32BE(20),256);}
console.log('Maze kit material/geometry checks',c.window.kit);
console.log('Annex alignments verified',c.window.annex);
console.log('ROM elevation mechanics in play',c.window.smithy);

const atlasMeta=JSON.parse(fs.readFileSync(root+'world/kakariko-combined.json','utf8'));
const atlasPng=fs.readFileSync(root+'world/kakariko-combined.png');
assert.equal(atlasPng.readUInt32BE(16),1536);assert.equal(atlasPng.readUInt32BE(20),2048);
assert.equal(atlasMeta.screens.length,12);assert.equal(atlasMeta.trails.length,11);
assert.match(html,/worldAtlasOn>.5/);assert.match(html,/if\(!atlasRegion\)gl.generateMipmap/);
console.log('Single atlas aligns all eleven dynamic gameplay crossings.');

console.log('Original village tree anchors by neighboring screen',c.window.treeReuse);

console.log('Northern Pond and West Woods',c.window.eastAudit);

console.log('Bank cut and color use the same Kakariko kit; ROM dry and wet joins pass.');

console.log('Shared 3D points along the old/new cliff returns:',c.window.lakeWelds);
