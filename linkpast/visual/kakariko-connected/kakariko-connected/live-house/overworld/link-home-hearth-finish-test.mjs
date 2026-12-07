import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const [site,before]=process.argv.slice(2),bytes=new Uint8Array(fs.readFileSync(site+'/world/light-field.bin'));
function sample(path){
 const html=fs.readFileSync(path,'utf8'),start=html.indexOf('const WIDE_LIGHT=');
 return vm.runInNewContext(html.slice(start,html.indexOf('const conn=(()=>{',start))+
  'const w=makeWideLight(WIDE_LIGHT,bytes),r=makeCottageShells(SPRITE_BUILDINGS,COTTAGE_ROM,w.height).limits.find(p=>p.model.id==="link-home");'+
  '({r,plan:linkHomePlan(r),m:linkHomeFurniture(r),h:linkHomeHearth(r),blocked:linkHomeFloorBlocked})',{bytes});
}
function envelope(data,range,which=null){
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(let i=range[0]*10;i<range[1]*10;i+=10){
  if(which!==null&&which!==data[i+6])continue;
  for(let n=0;n<3;n++){min[n]=Math.min(min[n],data[i+n]);max[n]=Math.max(max[n],data[i+n]);}
 }
 return {min,max,span:max.map((x,i)=>x-min[i])};
}
const d=sample(site+'/index.html'),{r,m,h}=d,part=kind=>m.parts.find(x=>x.kind===kind);
const hearth=part('hearth'),fire=envelope(m.v,hearth.fire,59),pot=envelope(m.v,hearth.pot),hardware=envelope(m.v,hearth.hardware);
assert(pot.min[1]-fire.max[1]>.05,'Visible gap between the suspended pot and flames');
assert(hardware.max[1]>=h.lintel-.05,'Suspension is anchored under lintel');
assert(hardware.min[1]<pot.max[1]&&hardware.max[1]>pot.max[1],'Bail joins pot and chain');
assert(pot.max[2]<h.inner,'Pot remains within the recess');
assert(m.v.some((v,i)=>i%10===2&&v>h.inner+.07&&m.v[i-1]>h.lintel+.25&&m.v[i-2]>h.l&&m.v[i-2]<h.r),
 'Interior rose masonry breast remains visible above the mantel');
const bed=part('bed'),wide=envelope(m.v,[bed.start,bed.start+bed.count]);
assert(wide.span[0]>1.32&&wide.span[2]>wide.span[0]);
assert(!d.blocked(r,r.x,r.door-.13,.145),'Keep the doorway clear');
if(before){
 const old=sample(before),pb=old.m.parts.find(p=>p.kind==='bed'),s=envelope(old.m.v,[pb.start,pb.start+pb.count]);
 assert(wide.span[0]/s.span[0]>1.36);
 console.log({bedWidthFrom:s.span[0].toFixed(2),bedWidthTo:wide.span[0].toFixed(2),bedLength:wide.span[2].toFixed(2)});
}
console.log({recessedPot:true,airGap:(pot.min[1]-fire.max[1]).toFixed(3),veneerVisible:true});
