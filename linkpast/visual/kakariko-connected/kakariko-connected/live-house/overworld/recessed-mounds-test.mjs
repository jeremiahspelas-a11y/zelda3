import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const site=process.argv[2],src=fs.readFileSync(site+'/index.html','utf8'),prev=fs.readFileSync(process.argv[3],'utf8');
if(src.includes('const LAYERED_CLIFF_COURSES=')){
 execFileSync(process.execPath,[fileURLToPath(new URL('./layered-cliffs-test.mjs',import.meta.url)),site],{stdio:'inherit'});
 process.exit(0);
}
const bytes=new Uint8Array(fs.readFileSync(site+'/world/light-field.bin'));
function read(t,select='world'){
 return vm.runInNewContext(t.slice(t.indexOf('const WIDE_LIGHT='),t.indexOf('const conn=(()=>{'))+
 '\nconst world=makeWideLight(WIDE_LIGHT,bytes);'+select,{bytes});}
const [w,courses,extras]=read(src,'[world,CLIFF_FACE_COURSES,EXTRA_RECESSED_MOUNDS]'),old=read(prev);
assert(courses.slice(1,-1).every(row=>row[1]<0));
assert.equal(courses[0][1],0);assert.equal(courses.at(-1)[1],0);
assert.equal(w.height(108,49.5),old.height(108,49.5),'Keep Link on the same plateau');
const [x,z]=[152.5,85.5],island=extras.find(o=>o.water!=null);
assert.equal(w.height(x,z)-old.height(x,z),island.rise);
const inside=([x,y,z])=>x>146&&x<159&&z>80&&z<91;
const wet=[],wall=[],collar=[];
w.mesh(w.segments[53],(q,n,c,k)=>{if(q.every(inside)){if(k===6||k===6.25)wet.push(q);if(k===52)collar.push(q);}},
 (q,n,c,k)=>{if(k===53&&q.every(inside))wall.push(q);});
assert(wall.length>300&&wet.length>80&&collar.length>100);
const n=courses.length-1,rim=new Set(collar.flat().map(p=>p.map(v=>Math.round(v*1e5)).join(',')));
let joins=0;
for(let i=0;i<wall.length;i+=n){
 const toe=wall[i],lip=wall[i+n-1],mid=wall[i+3];
 assert(toe.every((p,k)=>k===1||k===2||Math.abs(p[1]-(island.water-.045))<1e-6),'Base of new cliff must be submerged, not floating');
 const A=toe[0],B=toe[3],out=[B[2]-A[2],-(B[0]-A[0])],d=Math.hypot(...out);
 assert(d>0);
 const displacement=((mid[0][0]-A[0])*out[0]+(mid[0][2]-A[2])*out[1])/d;
 assert(displacement<-.085&&displacement>-.18,'Real inset, not a painted shadow');
 for(const p of [lip[1],lip[2]])if(rim.has(p.map(v=>Math.round(v*1e5)).join(',')))joins++;
}
assert(joins/(wall.length/n*2)>.97);
for(const q of wet)for(const p of q)assert(Math.abs(p[1]-island.water)<1e-6);
for(let j=0;j<30;j++)for(let i=0;i<26;i++){
 const x=146.25+i*.5,z=79.25+j*.5;
 assert.equal(w.at(x,z),old.at(x,z));assert.equal(w.canStand(x,z),old.canStand(x,z));
}
const desert=extras.find(o=>o.id==='western-desert-knoll');
assert(Math.abs(w.height(31.1,111.2)-old.height(31.1,111.2)-desert.rise)<1e-6);
for(const [x,z] of [[24,102],[33,101],[42,116],[27,121]]){
 assert.equal(w.height(x,z),old.height(x,z),'Leave the higher shelf and surrounding paths alone');
 assert.equal(w.canStand(x,z),old.canStand(x,z));
}
let dryFaces=0;
for(const id of [...new Set(desert.points.map(([x,z])=>w.idAt(desert.x+x/16,desert.z+z/16)))])
 w.mesh(w.segments[id],()=>{},(q,n,c,k)=>{
  if(k===53&&q[0][0]>19&&q[0][0]<41&&q[0][2]>103&&q[0][2]<121)dryFaces++;
 });
assert(dryFaces>450);
console.log({island:wall.length/n,waterLevel:island.water,sealedLip:joins,desertPanels:dryFaces,inwardFace:true,sourceCollisionUnchanged:true});
