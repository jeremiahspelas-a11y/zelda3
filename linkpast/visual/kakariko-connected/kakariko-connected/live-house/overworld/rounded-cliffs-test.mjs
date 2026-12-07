import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const site=process.argv[2],src=fs.readFileSync(site+'/index.html','utf8');
if(src.includes('const LAYERED_CLIFF_COURSES=')){
 execFileSync(process.execPath,[fileURLToPath(new URL('./layered-cliffs-test.mjs',import.meta.url)),site],{stdio:'inherit'});
 process.exit(0);
}
const bytes=new Uint8Array(fs.readFileSync(site+'/world/light-field.bin'));
const {w,hill,geo,build}=vm.runInNewContext(src.slice(src.indexOf('const WIDE_LIGHT='),src.indexOf('const conn=(()=>{'))+
  '\n({w:makeWideLight(WIDE_LIGHT,bytes),hill:LINK_HILL_CLIFF,geo:CLIFF_FACE_COURSES,build:makeLinkSouthMesa})',{bytes});

const home=w.height(108,49.5),road=w.height(106,56.5);
assert(home>road+.75);
assert(w.height(106,55.75)-w.height(106,56.25)>.86,'House shelf must stop with a real drop, not a ramp');
assert(w.height(100,62)-road>2.25,'The south mesa remains well above the road');
let p={x:108,z:49.5,y:home};
for(const [x,z] of [[108,51.25],[101.5,51.25],[101.5,56.7],[112.9,56.7],[101.5,56.7],[101.5,51.25],[108,51.25]]){
 const n=Math.ceil(Math.hypot(x-p.x,z-p.z)/.05),dx=(x-p.x)/n,dz=(z-p.z)/n;
 for(let k=0;k<n;k++){p=w.step(p,dx,dz);assert(!p.reason,JSON.stringify(p));}
}
const model=build(()=>0,hill);
assert(model.inside(106,54));
assert(!model.inside(101.5,54));
const key=a=>a.map(x=>Math.round(x*1e5)).join(',');
let panels=0,lines=0,welded=0,upper=0;
let toe;
const floors=new Set(),rims=[];
for(const id of [43,44,45,51,52,53,58,59,60,61]){
 let qIndex=0;
 w.mesh(w.segments[id],(q,n,c,m)=>{if(m===52)for(const p of q)floors.add(key(p));},(q,n,c,m)=>{
  if(m!==53&&m!==54)return;
  panels++;const k=qIndex++%(geo.length-1),d=Math.hypot(q[0][0]-q[1][0],q[0][2]-q[1][2]);
  assert(d<=.096,'Thin bevel, no protruding shelf');
  assert(Math.abs(Math.hypot(...n)-1)<1e-6);
  if(k===0)toe=q[0];
  if(k===3){assert(c[0]<.4);lines++;}
  if(k===6){assert.equal(key([q[1][0],0,q[1][2]]),key([toe[0],0,toe[2]]));rims.push(q[1],q[2]);upper+=2;}
 });
}
for(const p of rims)if(floors.has(key(p)))welded++;
assert(panels>3500&&lines*7===panels);
assert(welded/upper>.97,JSON.stringify({welded,upper}));
console.log({panels,continuousCourseSegments:lines,welded,upper,startingElevationAboveRoad:home-road,bothWays:true});
