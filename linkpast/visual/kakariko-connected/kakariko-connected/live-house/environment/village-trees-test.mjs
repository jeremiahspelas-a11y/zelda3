import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read=p=>fs.readFileSync(new URL(p,import.meta.url),'utf8');
const base=read('../baseline.html');
const raw=base.slice(base.indexOf('const data=')+11,base.indexOf(';const material='));
const module=read('./village-trees.js');
const walk=base.slice(base.indexOf('function buildWalkWorld('),base.indexOf('const walkWorld='));
const ctx=vm.createContext({});
const result=vm.runInContext(`
 ${module}
 ${walk}
 const before=JSON.parse(${JSON.stringify(raw)});
 const scene=JSON.parse(${JSON.stringify(raw)});
 const initial=villageTreeParts(before.parts);
 const stats=updateVillageTrees(scene.parts);
 const trees=villageTreeParts(scene.parts);
 const oldWorld=buildWalkWorld(before.parts,new Set()),world=buildWalkWorld(scene.parts,new Set());
 ({initial,trees,before,scene,stats,greenKit:villageTreeAsset(),
   checkOpen:world.at(3,-3),previouslyOpen:oldWorld.at(3,-3),
   hitTrees:trees.map(t=>world.hit(t.X,t.Z,t.Y))});
`,ctx);
const {initial,trees,before,scene,stats,hitTrees,greenKit}=result;
assert.deepEqual(JSON.stringify(result.checkOpen),JSON.stringify(result.previouslyOpen));
assert.equal(stats.pink,13);assert.equal(stats.green,55);
assert.equal(trees.length,initial.length);
assert.deepEqual(scene.parts.map(p=>p[0]),before.parts.map(p=>p[0]));
const width=(vertices,axis)=>Math.max(...vertices.map(p=>p[axis]))-Math.min(...vertices.map(p=>p[axis]));
const watertight=(faces)=>{
 const edges=new Map();
 for(const [a,b,c] of faces)for(const [u,v] of [[a,b],[b,c],[c,a]]){
  const key=[Math.min(u,v),Math.max(u,v)].join();
  const count=edges.get(key)??[0,0]; count[u<v?0:1]++; edges.set(key,count);
 }
 assert([...edges.values()].every(([a,b])=>a===1&&b===1));
};
let minGap=Infinity, maxCherryTrunk=0, minGreenFlare=Infinity, minCherryGrowth=Infinity;
for(let i=0;i<trees.length;i++){
 const a=trees[i],old=initial[i];
 assert.equal(a.X,old.X);assert.equal(a.Z,old.Z);assert.equal(a.Y,old.Y);
 assert.equal(hitTrees[i],'trunk');
 watertight(a.a[2]);watertight(a.b[2]);
 assert(a.a[1].every(p=>p.every(Number.isFinite))); assert(a.b[1].every(p=>p.every(Number.isFinite)));
 const relativeTrunk=width(a.a[1],0)/width(a.b[1],0);
 if(a.pink){
  assert(a.height/old.height>1.50);assert(a.radius/old.radius>=1.035);
  minCherryGrowth=Math.min(minCherryGrowth,a.radius/old.radius);
  maxCherryTrunk=Math.max(maxCherryTrunk,relativeTrunk);
  assert(a.b[5].includes(5)); // exposed branch wood, not an untextured leaf impostor
 }else{
  assert(a.radius/old.radius<1.03);
  minGreenFlare=Math.min(minGreenFlare,relativeTrunk);
 }
 for(const b of trees.slice(i+1))minGap=Math.min(minGap,Math.hypot(a.X-b.X,a.Z-b.Z)-a.radius-b.radius);
}
assert(maxCherryTrunk<minGreenFlare);
assert(minGap>.095, `Crown gap ${minGap}`);
assert(greenKit.mesh.length<1250, 'shared forest tree should stay below 417 triangles');
assert(greenKit.mesh.every(([p,c,m,n])=>c.every(Number.isFinite)&&Math.abs(Math.hypot(...n)-1)<.00001));
console.log(`Tree sculpt verified: ${stats.green} green, ${stats.pink} flowering; ${(minGap).toFixed(3)} minimum crown gap; cherry crown radius +${Math.round((minCherryGrowth-1)*100)}% or more`);
