import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const site=process.argv[2],src=fs.readFileSync(site+'/index.html','utf8'), prior=fs.readFileSync(process.argv[3],'utf8');
if(src.includes('const LAYERED_CLIFF_COURSES=')){
 execFileSync(process.execPath,[fileURLToPath(new URL('./layered-cliffs-test.mjs',import.meta.url)),site],{stdio:'inherit'});
 process.exit(0);
}
const bytes=new Uint8Array(fs.readFileSync(site+'/world/light-field.bin'));
const make=html=>vm.runInNewContext(html.slice(html.indexOf('const WIDE_LIGHT='),html.indexOf('const conn=(()=>{'))+'\nmakeWideLight(WIDE_LIGHT,bytes)',{bytes});
const world=make(src),old=make(prior);
const house=world.height(108,49.5),road=world.height(102,56.5),top=world.height(100,62);
console.log({house,road,top,oldTop:old.height(100,62)});
assert(top>road+2.25&&top>house+1.30);
assert(Math.abs(house-old.height(108,49.5))<.0001,'Do not change the house shelf');
assert(Math.abs(road-old.height(102,56.5))<.065,'Road unchanged apart from the eased run-in');
assert(world.height(100,65)>road+2.25,'Mesa must continue through the screenshot seam at z=64');
assert(world.height(89,62)>road+2.25,'Mesa must continue through the screenshot seam at x=96');
assert(world.height(103,75)<road+.21,'Grass in the ruins below the mesa must stay down');
const near=[103,56.8],fail=world.step({x:near[0],y:world.height(...near),z:near[1]},0,5);
assert(fail.reason&&fail.y<road+.25,'Steep face must not turn into an uphill route');
let p={x:108,z:49.5,y:house};
for(const [x,z] of [[108,51.25],[101.5,51.25],[101.5,56.70],[112.9,56.70]]){
 const n=Math.ceil(Math.hypot(x-p.x,z-p.z)/.05),dx=(x-p.x)/n,dz=(z-p.z)/n;
 for(let i=0;i<n;i++){p=world.step(p,dx,dz);assert(!p.reason,JSON.stringify(p));}
}
const walls=[],floors=[],owned=new Set(),rounded=src.includes('const LINK_HILL_CLIFF=');
for(const id of [43,44,51,52]){
 const screen=world.segments[id];
 world.mesh(screen,(q,n,c,m)=>{if(m===52)floors.push(...q);},(q,n,c,m)=>{
  if(m!==(rounded?53:11))return;walls.push(q);owned.add(id);
  assert(Math.abs(n[1])<(rounded?.55:1e-7));
  assert(Math.abs(q[0][0]-q[1][0])+Math.abs(q[0][2]-q[1][2])+Math.abs(q[2][0]-q[3][0])+Math.abs(q[2][2]-q[3][2])<(rounded?.30:1e-7),'No shelf, tilt or overhang');
 });
}
const key=p=>p.map(a=>Math.round(a*1e5)).join(',');
const floorSet=new Set(floors.map(key)),atTop=walls.filter((_,i)=>i%(rounded?7:3)===(rounded?6:2));
const welded=atTop.filter(q=>floorSet.has(key(q[1]))&&floorSet.has(key(q[2]))).length;
assert(walls.length>420&&owned.size===4&&welded>=atTop.length*.98,{faces:walls.length,owned:owned.size,welded,total:atTop.length});
for(let z=54.25;z<94;z+=.5)for(let x=74.25;x<110;x+=.5)assert.equal(world.canStand(x,z),old.canStand(x,z),'Native collision mask');
console.log({wallPanels:walls.length,sharedRim:welded,coveredScreens:[...owned],originalRoadStillWalkable:true});
