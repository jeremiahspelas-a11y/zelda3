import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const [site,oldFile]=process.argv.slice(2);
const bytes=new Uint8Array(fs.readFileSync(site+'/world/light-field.bin'));
function models(path){
 const s=fs.readFileSync(path,'utf8');
 const assets=s.slice(s.indexOf('const WIDE_LIGHT='),s.indexOf('const conn=(()=>{'));
 return vm.runInNewContext(assets+
 'const w=makeWideLight(WIDE_LIGHT,bytes),room=makeCottageShells(SPRITE_BUILDINGS,COTTAGE_ROM,w.height).limits.find(p=>p.model.id==="link-home");'+
 '({room,plan:linkHomePlan(room),model:linkHomeFurniture(room),floor:linkHomeFloor(room),blocked:linkHomeFloorBlocked})',{bytes});
}
function bounds({v},p){
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(let i=p.start*10;i<(p.start+p.count)*10;i+=10){
  for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],v[i+j]);hi[j]=Math.max(hi[j],v[i+j]);}
  assert(Math.abs(1-Math.hypot(...v.subarray(i+7,i+10)))<2e-6);
 }
 return {lo,hi,size:hi.map((a,i)=>a-lo[i])};
}
const q=models(site+'/index.html'),{room,plan,model}=q;
assert(plan.unitZ>plan.unitX,'Room transforms account for depth squeeze in the painted plate');
assert(Math.abs(room.x-(plan.L+90*plan.unitX))<1e-8,'The door stays on the sprite center');
assert(!q.blocked(room,room.x,room.door-.12,.145));
for(const p of plan.sources){
 assert(p.l>=plan.L&&p.r<=plan.R&&p.n>=plan.N&&p.f<=plan.F);
 assert(q.blocked(room,(p.l+p.r)/2,(p.n+p.contactEnd)/2,.145),p.kind);
}
const b=bounds(model,model.parts.find(p=>p.kind==='bed'));
assert(b.size[2]>1.10,'Bed accommodates the 1.087-unit avatar');
for(const p of model.parts){
 const {lo,hi}=bounds(model,p);
 if(p.kind==='hearth'&&hi[1]>room.y+3.5){
  assert(lo[2]<room.back&&hi[1]<room.y+4.0,p.kind);
  continue;
 }
 assert(lo[0]>=plan.L-.01&&hi[0]<=plan.R+.01&&lo[2]>=plan.N-.01&&hi[2]<=plan.F+.01,p.kind);
 assert(hi[1]<=room.y+1.84,p.kind);
}
if(oldFile){
 const a=models(oldFile);
 assert.deepEqual(Array.from(q.floor.v),Array.from(a.floor.v),'Do not stretch the floor or threshold a second time');
 assert.equal(room.door,a.room.door);
 assert.equal(room.y,a.room.y);
 for(const p of model.parts.filter(p=>p.kind!=='wall-trim')){
  const orig=a.model.parts.find(x=>x.start===p.start);
  const m=bounds(model,p),o=bounds(a.model,orig);
  for(const i of [0,1,2])assert(m.size[i]>o.size[i],p.kind);
  if(p.kind==='bed')console.log({bedBefore:o.size.map(x=>+x.toFixed(3)),bedAfter:m.size.map(x=>+x.toFixed(3))});
 }
}
console.log({xStretch:224/180,depthStretch:176/128,sameFloorAndDoor:true});
