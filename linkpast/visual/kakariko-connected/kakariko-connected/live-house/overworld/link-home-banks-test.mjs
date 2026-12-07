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
const previous=fs.readFileSync(process.argv[3],'utf8');
const bytes=new Uint8Array(fs.readFileSync(site+'/world/light-field.bin'));
function make(html){
 const start=html.indexOf('const WIDE_LIGHT='),end=html.indexOf('const conn=(()=>{',start);
 return vm.runInNewContext(html.slice(start,end)+'\nmakeWideLight(WIDE_LIGHT,bytes)',{bytes});
}
const world=make(src),before=make(previous);
function point(x,z){return {x,y:world.height(x,z),z};}
assert(world.height(108,49.5)-before.height(108,49.5)>.88);
assert(Math.abs(world.height(109,56.75)-before.height(109,56.75))<.01);
if(!src.includes('const LINK_SOUTH_MESA='))assert(world.height(101,62.5)<before.height(101,62.5)-.55);
let p=point(108,49.5);
for(const [x,z] of [[108,51.25],[101.50,51.25],[101.50,56.70],[113.10,56.70]]){
 const n=Math.ceil(Math.hypot(x-p.x,z-p.z)/.05),dx=(x-p.x)/n,dz=(z-p.z)/n;
 for(let i=0;i<n;i++){
  p=world.step(p,dx,dz);
  assert(!p.reason,'Original road through its real gap must still be walkable: '+JSON.stringify(p));
 }
}
for(const [dx,dz,where] of [[-1,0,[113,52]],[0,-1,[109,57]],[1,0,[111.3,51.8]]]){
 const start=point(...where),b=world.step(start,dx*3,dz*3),old=before.step({...start,y:before.height(...where)},dx*3,dz*3);
 assert.equal(b.reason,old.reason);
 assert(Math.hypot(b.x-old.x,b.z-old.z)<1e-5,'Native boundary changed');
}
if(src.includes('const LINK_HILL_CLIFF=')){
 assert(world.height(106,55.75)-world.height(106,56.25)>.86);
 console.log('Cliff revision keeps the original walk route and makes the yard edge vertical.');
 process.exit(0);
}
let bankCount=0,steep=0;
world.mesh(world.segments[44],(q,n,c,k)=>{
 if(k!==51)return;
 bankCount++;
 assert(q.flat().every(Number.isFinite)&&Math.abs(Math.hypot(...n)-1)<1e-6);
 steep+=Number(n[1]<.90);
 for(const [x,y,z] of q)assert(Math.abs(y-world.vertex(Math.round((x+32)*2),Math.round((z+128)*2)))<1e-6);
});
assert(bankCount>120&&steep>35,'Existing bank strips need visibly sloped, stitched ground');
if(!src.includes('const LINK_SOUTH_MESA='))for(let v=0;v<=32;v+=.5)for(const [x,z] of [[96,32+v],[128,32+v],[96+v,32],[96+v,64]])assert.equal(world.height(x,z),before.height(x,z));
for(let z=32.25;z<64;z+=.5)for(let x=96.25;x<128;x+=.5)assert.equal(world.canStand(x,z),before.canStand(x,z));
console.log({bankCount,steep,routeEnd:p,collision:'native 64x64 grid unchanged; no changed screen-edge heights'});
