import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const site=process.argv[2],src=fs.readFileSync(site+'/index.html','utf8');
const prev=fs.readFileSync(process.argv[3],'utf8');
const bytes=new Uint8Array(fs.readFileSync(site+'/world/light-field.bin'));
function read(html,extended=false){
 const anchor=html.indexOf('function romPropForArea');
 const props=html.slice(html.indexOf('const ROM_PROP='),html.indexOf('\n}',anchor)+2);
 const raw=html.slice(html.indexOf('const WIDE_LIGHT='),html.indexOf('const conn=(()=>{'));
 const body=extended?raw.replace('return {inside,grade,face,emit,wall,intersects,contact};',
  'return {inside,grade,face,emit,wall,intersects,contact,upper:U,lower:P};'):raw;
 return vm.runInNewContext(props+'\n'+body+'\nconst w=makeWideLight(WIDE_LIGHT,bytes,()=>null,null,ROM_PROP);'+
 (extended?'({w,model:makeLinkSouthMesa(()=>0,LINK_HILL_CLIFF),records:ROM_PROP.screens[44],disc:ledgeRockDisc,hit:ledgeRockHit})':'w'),
 {bytes,URLSearchParams,location:{search:''}});
}
const {w,model,records,disc,hit}=read(src,true),old=read(prev);
const stones=records.filter(r=>r[0]==='small');
assert.equal(stones.length,5);
const x=107.1;
function start(x,z){return {x,z,y:w.height(x,z)};}
function rim(shape,x){return Math.max(...shape.flatMap(([u,v],i)=>{
 const [a,b]=shape[(i+1)%shape.length];
 return (x>=Math.min(u,a)&&x<Math.max(u,a))?[v+(b-v)*(x-u)/(a-u)]:[];
}));}
const top=rim(model.upper,x),bottom=rim(model.lower,x);
const fromAbove=w.step(start(x,54.65),0,2.2);
const fromBelow=w.step(start(x,56.9),0,-2.0);
assert(['Hill edge','Hold toward the edge to drop'].includes(fromAbove.reason));
assert.equal(fromBelow.reason,'Hill edge');
assert(top-fromAbove.z>=.135&&top-fromAbove.z<=.23,JSON.stringify({top,fromAbove}));
assert(fromBelow.z-bottom>=.135&&fromBelow.z-bottom<=.23,JSON.stringify({bottom,fromBelow}));
assert(model.inside(x,fromAbove.z));
assert(!model.inside(x,fromBelow.z));
const previous=w.height(x,54.7);
assert.equal(previous,old.height(x,54.7),'No terrain geometry changes');
const p=stones[0],s=w.propPoint(p);
assert(w.clearProp(p));
let diagonal=null;
for(let u=-.56;u<.56&&!diagonal;u+=.01)for(let v=-.56;v<.56&&!diagonal;v+=.01){
 if(disc(s.poly,u,v,.16)&&![[0,0],[.16,0],[-.16,0],[0,.16],[0,-.16]].some(([a,b])=>hit(s.poly,u+a,v+b))&&
 w.canStand(s.x+u,s.z+v,.16)){
  diagonal=[s.x+u,s.z+v];
 }
}
assert(diagonal,'Circle catches an actual diagonal miss from cardinal samples');
w.restoreProp(p);
assert(!w.canStand(...diagonal,.16));
assert(w.clearProp(p));
assert(w.canStand(...diagonal,.16),'Same corner is empty after the rock is lifted');
w.restoreProp(p);
assert(!w.canStand(...diagonal,.16));
for(const r of stones)assert(!w.canStand(w.propPoint(r).x,w.propPoint(r).z));
let same=0,changed=0;
for(let zz=-127.75;zz<127;zz+=1)for(let xx=-31.75;xx<223;xx+=1){
 const a=w.canStand(xx,zz),b=old.canStand(xx,zz);
 if(a!==b){changed++;assert(xx>=83&&xx<=118&&zz>=37&&zz<=58,'Contact change escaped Link’s hill');}
 else same++;
}
assert(changed>12&&changed<240);
console.log({top,bottom,stopAbove:fromAbove.z,stopBelow:fromBelow.z,diagonal,changedLocalSamples:changed,unchangedSamples:same});
