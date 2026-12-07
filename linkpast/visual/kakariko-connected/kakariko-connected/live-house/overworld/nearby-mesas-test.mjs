import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const site=process.argv[2],source=fs.readFileSync(site+'/index.html','utf8'),prior=fs.readFileSync(process.argv[3],'utf8');
if(source.includes('const LAYERED_CLIFF_COURSES=')){
 execFileSync(process.execPath,[fileURLToPath(new URL('./layered-cliffs-test.mjs',import.meta.url)),site],{stdio:'inherit'});
 process.exit(0);
}
const bytes=new Uint8Array(fs.readFileSync(site+'/world/light-field.bin'));
function parse(s,extra='wide'){
 return vm.runInNewContext(s.slice(s.indexOf('const WIDE_LIGHT='),s.indexOf('const conn=(()=>{'))+
 '\nconst wide=makeWideLight(WIDE_LIGHT,bytes);'+extra,{bytes});
}
const [w,specs]=parse(source,'[wide,NEARBY_MESAS]'),old=parse(prior);
const samples=[[[125.5,64],[126.9,96.5]],[[63,120]]];
let unique=0;const rounded=source.includes('const LINK_HILL_CLIFF=');
for(const [id,s] of specs.entries()){
 for(const [x,z] of samples[id])assert(Math.abs(w.height(x,z)-old.height(x,z)-s.rise)<1e-6,JSON.stringify({s:s.id,x,z,h:w.height(x,z),base:old.height(x,z)}));
 const rim=s.points.map(([x,z])=>[s.x+x/16,s.z+z/16]);
 let matched=0,lines=0;
 for(let i=0;i<rim.length;i++){
  const [x,z]=rim[i],[X,Z]=rim[(i+1)%rim.length];
  const n=Math.max(1,Math.ceil(Math.hypot(X-x,Z-z)*2));
  for(let j=0;j<n;j++){
   const t=(j+.5)/n,px=x+(X-x)*t,pz=z+(Z-z)*t;
   let hit=false;
   for(let a=-1;a<=1;a+=.25)for(let b=-1;b<=1;b+=.25){
    const k=w.at(px+a,pz+b);
    if([1,2,3].includes(k)||k>=0x10&&k<=0x1b||k>=0x28&&k<=0x2f)hit=true;
   }
   lines++;matched+=Number(hit);
  }
 }
 assert(matched/lines>.9,`Contour not close to original cliff cells: ${matched}/${lines}`);
 const cells=[...new Set(rim.map(([x,z])=>w.idAt(x,z)))];
 let wallFaces=0;
 for(const i of cells)
  w.mesh(w.segments[i],()=>{},(q,n,c,m)=>{
   if(m!==(rounded?53:11))return;
   const x=q[0][0],z=q[0][2];
   if(Math.min(...rim.map(t=>Math.hypot(t[0]-x,t[1]-z)))>2.5)return;
   assert(Math.abs(n[1])<(rounded?.55:1e-6));
   assert(Math.hypot(q[0][0]-q[1][0],q[0][2]-q[1][2])<(rounded?.11:1e-6));
   wallFaces++;
  });
 assert(wallFaces>150);
 console.log({landform:s.id,wallFaces,nearNativeCliff:`${matched}/${lines}`,screens:cells});unique+=wallFaces;
}
for(const [x,z] of [[110.75,63],[110.75,68],[122,55],[109,53],[134,86],[60,113]]){
 assert.equal(w.canStand(x,z),old.canStand(x,z));
 assert(Math.abs(w.height(x,z)-old.height(x,z))<1e-6,'No lift on the shared green passage, yard, road, or outside each formation.');
}
assert(unique>350);
console.log('Raised the neighboring crown and knoll, preserving the corridor between formations.');
