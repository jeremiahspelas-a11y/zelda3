import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const root='kakariko-reference/private-site/dist/connected-village/';
const html=fs.readFileSync(root+'index.html','utf8');
const atlas=JSON.parse(html.match(/const ATLAS=(.*);/)[1]);
const evidence=JSON.parse(fs.readFileSync(root+'world/native-collision.json'));
const terrain=JSON.parse(html.split('const data=')[1].split(';const material=')[0]);
const sourceLedges=JSON.parse(html.match(/const sourceLedges=(.*?);\n/)[1]);
const tx=new RegExp(html.match(/const terrainOverlay=\/(.*?)\//)[1]);
const trees=fs.readFileSync('kakariko-connected/live-house/environment/village-trees.js','utf8').split(' let treeAssets,treeLayouts;')[0];
const NATIVE_FOREST=JSON.parse(html.match(/const NATIVE_FOREST=(.*);/)[1]);
const actorFootprint=html.slice(html.indexOf('function alignNativeBushes'),html.indexOf('let walkMode='));
const parts=terrain.parts;
const c=vm.createContext({data:{parts},sourceLedges,terrainOmit:new Set(parts.flatMap((p,i)=>tx.test(p[0])?[i]:[])),removed:new Set(),performance:{now:()=>1700},window:{},gl:true,NATIVE_FOREST,brush:[],listBrush:()=>[]});
vm.runInContext(trees+'\nlet treeArtStatus,liveVillageTrees; const atlasForestDimensions=forestDimensions(NATIVE_FOREST);\n'+actorFootprint+'\nthis.result={walkWorld, partData:data.parts, removed, treeArtStatus};',c);
const {walkWorld:w,partData,removed}=c.result;
const audit=c.window.nativeBushAudit;
const stat=c.result.treeArtStatus;
assert.equal(stat.total,416);assert.equal(stat.core,84);
assert.deepEqual(Array.from(stat.missing),[], 'every tree anchor has usable terrain support');
const nativeCore=NATIVE_FOREST.trees.filter(t=>[24,25,32,33].includes(t[0]));
const partsAt=partData.filter(p=>p[7]==='native-forest-render'&&p[0]==='trunk');
assert.equal(partsAt.length,nativeCore.length);
for(const [n,t] of nativeCore.entries()){
 assert.equal(partsAt[n][6][0],t[1]);assert.equal(partsAt[n][6][2],t[2]);
 assert.ok(partsAt[n][1].length>0);
}
const dataByArea=new Map(Object.entries(evidence.regions).map(([i,s])=>[Number(i),Buffer.from(s,'hex')]));
const treeBlocks=w.blocks.filter(p=>p.n==='tree');
for(const block of treeBlocks)
 for(let x=block.b[0][0];x<block.b[1][0];x+=.5){
  const z=block.b[0][2],s=atlas.screens.find(t=>x>=t.origin[0]&&z>=t.origin[1]&&x<t.origin[0]+32&&z<t.origin[1]+32);
  const col=Math.round(2*(x-s.origin[0])),row=Math.round(2*(z-s.origin[1]));
  assert.ok([1,2,3,0x27].includes(dataByArea.get(s.id)[row*64+col]));
 }
assert.ok(treeBlocks.length>200 && treeBlocks.length<1200,treeBlocks.length);
assert.ok([-8,-7.85,-8.15].some(x=>w.at(x,-18.2)),'close-up starts on clear ground');
console.log('Tree fit and native blockers:',JSON.stringify(stat));

assert.deepEqual(Array.from(audit.unfitted),[],'all retail bush centers have a 3D terrain surface');
assert.equal(audit.owners.length,169);
assert.equal(new Set(audit.owners).size,169);
const other=[];
for(const i of audit.owners){
 const [label,v,,, , ,[x,y,z]]=partData[i];
 const s=atlas.screens.find(t=>[24,25,32,33].includes(t.id)&&x>=t.origin[0]&&z>=t.origin[1]&&x<t.origin[0]+32&&z<t.origin[1]+32);
 const col=Math.floor(2*(x-s.origin[0]-.5)),row=Math.floor(2*(z-s.origin[1]-.5));
 const g=Buffer.from(evidence.regions[s.id],'hex');
 for(const ij of [0,1,64,65]) assert.equal(g[row*64+col+ij],0x50);
 assert.equal(y,w.height(x,z));assert.ok(v.every(p=>Math.max(Math.abs(p[0]-x),Math.abs(p[2]-z))<=.471));
 assert.ok(w.blocks.some(p=>p.i===i&&p.n===label&&p.b[0][0]===x-.5),'the native collider is present');
 removed.add(i);if(w.hit(x,z,y))other.push([x,z,w.hit(x,z,y)]);
 removed.delete(i);
}
const fixedTips=[[20,-24,-10],[21,-15,-9],[11,16,-4]];
for(const [number,x,z] of fixedTips){
 const hedge=partData.find(p=>p[0]==='hedge continuous '+number);
 assert(Math.min(...hedge[1].map(p=>p[2]))===z,'visual end moves to native hedge cap');
 for(const b of [z-1.5,z-.5]){
  const i=audit.owners.find(i=>partData[i][6][0]===x+.5&&partData[i][6][2]===b);
  const y=w.height(x+.5,b);
  assert(i!==undefined&&w.hit(x+.5,b,y)===partData[i][0],'only source bush occupies the middle opening');
  const start=w.at(x-.3,b);assert(start);
  assert.equal(w.step(start,1.6,0).reason,partData[i][0],'the intact bush, not a false hedge, blocks the lane');
  removed.add(i);assert.equal(w.hit(x+.5,b,y),null,'cutting the actual bush opens the gap');
  const crossed=w.step(start,1.6,0);
  assert(!crossed.reason&&Math.abs(crossed.x-x-1.3)<1e-7,'Link walks through after cutting in every registered lane');
  removed.delete(i);
 }
 assert.equal(w.hit(x+.5,z+.45,w.height(x+.5,z+.45)),hedge[0], 'adjoining permanent hedge remains solid');
}
assert.equal(other.length,6,'track only the three unverified corner overlaps for a separate pass');
assert.ok(other.every(p=>p[2].startsWith('hedge continuous')));
let checked=0;
for(const i of audit.owners){
 const [x,y,z]=partData[i][6];
 if(w.hit(x,z,y)!==partData[i][0])continue;
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const start=w.at(x+dx*.8,z+dz*.8);
  if(!start||Math.abs(start.y-y)>.12)continue;
  const blocked=w.step(start,-dx*.8,-dz*.8);
  if(blocked.reason!==partData[i][0])continue;
  removed.add(i);
  const crossed=w.step(start,-dx*.8,-dz*.8);
  removed.delete(i);
  if(!crossed.reason&&Math.hypot(crossed.x-x,crossed.z-z)<.001){checked++;break;}
 }
}
assert.ok(checked>50,checked);
console.log('169 matched bush anchors and colliders. Walk/cut/walk confirmed at '+checked+' approach locations; 3 native hedge interruptions repaired and remaining corners flagged.');
