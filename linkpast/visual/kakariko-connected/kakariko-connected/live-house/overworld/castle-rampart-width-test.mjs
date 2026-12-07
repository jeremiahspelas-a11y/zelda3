import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const p='kakariko-connected/live-house/',d='kakariko-reference/private-site/dist/connected-village/';
const html=fs.readFileSync(d+'index.html','utf8');
const meta=JSON.parse(html.match(/^const WIDE_LIGHT=(.*);$/m)[1]);
const plan=process.argv[2]?JSON.parse(fs.readFileSync(process.argv[2],'utf8')):meta.ramparts;
const make=vm.runInNewContext(fs.readFileSync(p+'overworld/masonry.js','utf8')+'\nmakeCastleRamparts');
const stock={...plan,profile:null,edgeFaces:null};
const height=meta.terrace.height;
const before=make(stock,height),after=make(plan,height);
assert.equal(plan.edgeFaces.length,361);
assert.deepEqual({...plan.profile,traces:undefined},{basePixels:8,crownPixels:12,traces:undefined,footWidth:.25,crownWidth:.375});
assert.equal(plan.profile.traces.length,4);
assert.deepEqual(plan.rails,meta.ramparts.rails);
function crossSection(kit,z){
 const span=[];
 const id=z<0?27:35;
 kit.draw({id},(points,n)=>{
  if(n[1]<.99||points.some(v=>v[0]<75.4||v[0]>76.75)||
    points.some(v=>Math.abs(v[1]-height-plan.capHeight)>1e-7))return;
  for(let j=0;j<points.length;j++){
   const a=points[j],b=points[(j+1)%points.length];
   if(a[2]!==b[2]&&(a[2]-z)*(b[2]-z)<=0)
    span.push(a[0]+(b[0]-a[0])*(z-a[2])/(b[2]-a[2]));
  }
 });
 assert.equal(span.length,2);
 return [Math.min(...span),Math.max(...span)];
}
const n0=crossSection(before,.625),n1=crossSection(after,.625);
assert(Math.abs(n1[1]-n0[1])<1e-8,'paving-side crown line does not move inward');
assert(Math.abs(n1[1]-n1[0]-.375)<1e-8,'the clear roof-edge band carries measured crown width');
assert(n1[0]<n0[0]-.18,'all added coping projects to exterior');
function profile(kit){
 const levels=new Map();
 kit.draw({id:35},(q,n)=>{
  for(const [x,y,z] of q)if(x>=75.4&&x<=76.75&&z===.5){
   const k=levels.get(y)??[];k.push(x);levels.set(y,k);
  }
 });
 return [...levels.entries()].map(([y,x])=>[y,Math.min(...x),Math.max(...x)]).sort((a,b)=>a[0]-b[0]);
}
const profileBefore=profile(before),profileAfter=profile(after);
assert.deepEqual(profileBefore[0],profileAfter[0],'raw wall-to-rail contact footprint exact');
assert(profileAfter.length>=7,'separate toe, side, under-crown and crown bevel rings');
for(const [i,j] of plan.rails.map(k=>[k%1024,k>>10])){
 const x=i*.25-31.875,z=j*.25-127.875;
 for(const r of [0,.16,.25])for(const [u,v] of [[0,0],[.18,0],[-.18,.13],[0,-.19]])
  assert.equal(after.hitRail(x+u,z+v,r),before.hitRail(x+u,z+v,r),'collision shape never depends on sculpt profile');
}
console.log({sourceCopingRatio:'8:12',base:.25,beforeCrown:n0[1]-n0[0],afterCrown:n1[1]-n1[0],addedOutside:n0[0]-n1[0],old:profileBefore,new:profileAfter});
