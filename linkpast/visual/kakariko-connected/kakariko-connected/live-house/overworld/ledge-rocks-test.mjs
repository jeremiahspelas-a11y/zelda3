import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const site=process.argv[2],src=fs.readFileSync(site+'/index.html','utf8');
const bytes=new Uint8Array(fs.readFileSync(site+'/world/light-field.bin'));
const anchor=src.indexOf('function romPropForArea');
const proto=src.slice(src.indexOf('const ROM_PROP='),src.indexOf('\n}',anchor)+2);
const world=src.slice(src.indexOf('const WIDE_LIGHT='),src.indexOf('const conn=(()=>{'));
const {w,records,at,original}=vm.runInNewContext(proto+'\n'+world+
 '\n({w:makeWideLight(WIDE_LIGHT,bytes,()=>null,null,ROM_PROP),records:ROM_PROP.screens[44],at:romPropPosition,original:ROM_PROP.models.small})',
 {bytes,URLSearchParams,location:{search:''}});
const stones=records.filter(p=>p[0]==='small');
assert.equal(stones.length,5);
for(const r of stones){
 const [x,z]=at(r),p=w.propPoint(r);
 assert.equal(p.x,x);
 assert(Math.abs(p.z-(z+p.aim)*.5)<1e-6,JSON.stringify({r,z,p}));
 assert(p.z-z>.6&&p.lip-p.z>.46);
 assert(Math.abs(p.y-w.height(x,p.z))<.04,'Rock sits flush on top of the ledge');
 assert.equal(w.staticSolid(x,z),false,'No invisible collision left at the previous position');
 assert.equal(w.staticSolid(p.x,p.z),true,'Collider moved with the rock');
 assert.equal(w.canClearProp(r),true);
 assert([.96,1.06,1.16,1.26].some(d=>w.canStand(x,p.z-d,.16)),'There is a reachable side to lift from');
 assert.equal(w.clearProp(r),true);
 assert.equal(w.staticSolid(p.x,p.z),false,'Lifting clears the moved collider');
 w.restoreProp(r);assert.equal(w.staticSolid(p.x,p.z),true,'Returning the rock restores its collider');
 const pos=p.model.p;
 assert.notEqual(p.model,original);
 const R=i=>Math.max(...pos.slice(i*20,i*20+20).map(([x,y,z])=>Math.hypot(x,z)));
 for(let i=1;i<6;i++)assert(R(i)<R(i-1),'No bulging back out above the foot');
 assert(pos.slice(0,20).every(p=>p[1]===0)&&pos[120][1]===0,'Coplanar sealed bottom');
 assert(pos[121][1]>.2&&R(5)<R(0)*.4);
 assert.equal(p.model.f,original.f,'Original closed triangulation and source paint retained');
 console.log(x,z,'→',p.z.toFixed(2),'ledge',p.lip.toFixed(2));
}
const bush=records.find(r=>r[0]==='bush');
assert.deepEqual([w.propPoint(bush).x,w.propPoint(bush).z],Array.from(at(bush)));
console.log('Five halfway placements with relocated liftable colliders and flat trapezoidal profiles.');
