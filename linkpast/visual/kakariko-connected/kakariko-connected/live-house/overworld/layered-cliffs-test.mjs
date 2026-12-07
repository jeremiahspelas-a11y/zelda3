import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const site=process.argv[2],src=fs.readFileSync(site+'/index.html','utf8');
const bytes=new Uint8Array(fs.readFileSync(site+'/world/light-field.bin'));
const slice=src.slice(src.indexOf('const WIDE_LIGHT='),src.indexOf('const conn=(()=>{'));
const expose=slice.replace(/return \{inside,grade,face,emit,wall,intersects(,contact)?\};/,'return {inside,grade,face,emit,wall,intersects$1,lower:P,upper:U};');
const {w,make,courses,specs}=vm.runInNewContext(expose+
 '\n({w:makeWideLight(WIDE_LIGHT,bytes),make:makeLinkSouthMesa,courses:LAYERED_CLIFF_COURSES,specs:[LINK_HILL_CLIFF,LINK_SOUTH_MESA,...NEARBY_MESAS,...EXTRA_RECESSED_MOUNDS]})',{bytes});
assert.equal(specs.length,6);
for(let i=1;i<courses.length;i++)assert(courses[i][0]>courses[i-1][0]&&courses[i][1]>courses[i-1][1]);
assert(courses.slice(-3).some(([y,x],i,a)=>i&&y-a[i-1][0]<x-a[i-1][1]*1.0),
 'Last radial steps roll inward faster than their rise');
const area=p=>Math.abs(p.reduce((a,[x,z],i)=>{const [u,v]=p[(i+1)%p.length];return a+x*v-u*z;},0)*.5);
const side=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
function loops(p){
 for(let i=0;i<p.length;i++)for(let j=i+2;j<p.length;j++){
  if(i===0&&j===p.length-1)continue;
  const a=p[i],b=p[(i+1)%p.length],c=p[j],d=p[(j+1)%p.length];
  if(side(a,b,c)*side(a,b,d)<-1e-10&&side(c,d,a)*side(c,d,b)<-1e-10)return [i,j];
 }
 return null;
}
let rounded=0,maxInset=0;
for(const s of specs){
 const m=make(()=>0,s);
 assert.equal(loops(m.upper),null,s.id);
 assert(area(m.upper)<area(m.lower),s.id);
 for(let i=0;i<m.upper.length;i++){
  const a=m.upper[i],b=m.lower[i];maxInset=Math.max(maxInset,Math.hypot(a[0]-b[0],a[1]-b[1]));
 }
 for(const screen of w.segments){
  if(!m.intersects(screen))continue;
  m.wall(screen,(q,n,c,mat)=>{if(n[1]>.85&&c[0]>.68)rounded++;});
 }
}
assert(rounded>3000&&maxInset<.77);
const home=w.height(108,49.5);
assert(home>.93);
assert(w.height(106,55.5)-w.height(106,56.25)>.84,'The hill still has a proper drop');
let p={x:108,z:49.5,y:home};
for(const [x,z] of [[108,51.25],[101.50,51.25],[101.50,56.7],[112.90,56.7],
 [101.50,56.7],[101.50,51.25],[108,51.25]]){
 const n=Math.ceil(Math.hypot(x-p.x,z-p.z)/.05),dx=(x-p.x)/n,dz=(z-p.z)/n;
 for(let i=0;i<n;i++){p=w.step(p,dx,dz);assert(!p.reason,JSON.stringify(p));}
}
let caps=0,rock=0,grass=0;
for(const id of [43,44,45,51,52,53,56,57,58,59,60,61])w.mesh(w.segments[id],(q,n,c,k)=>{
 if(k===55||k===56){caps++;rock+=Number(k===55);grass+=Number(k===56);}
},()=>{});
assert(caps>2000&&rock>1000&&grass>100);
assert(src.includes('homeBank||mesaCollar||mesaTop')&&src.includes('else if(mesaTop)'));
assert.equal(w.waterAt(368,414),-.12);
console.log({modeledCliffs:specs.length,totalTopTriangles:caps,roundedShoulderPanels:rounded,maxInset,
  originalLakeLevel:w.waterAt(368,414),linkHouseRoute:'both ways, original gap'});
