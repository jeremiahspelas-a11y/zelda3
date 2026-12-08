import fs from 'node:fs'; import vm from 'node:vm'; import assert from 'node:assert/strict';
const D=process.argv[2],s=fs.readFileSync(D+'/index.html','utf8'),before=fs.readFileSync(process.argv[3],'utf8');
const bytes=new Uint8Array(fs.readFileSync(D+'/world/light-field.bin'));
const run=(h,fn)=>{const i=h.indexOf('const WIDE_LIGHT='),e=h.indexOf('const conn=(()=>{',i);return vm.runInNewContext(h.slice(i,e)+fn,{bytes})};
const base='const w=makeWideLight(WIDE_LIGHT,bytes);';
const a=run(before,base+'w'),w=run(s,base+'w');
let tested=0,legacyExcluded=0,removed=0,wetQuads=0,waterRegions=0;
for(const seg of w.segments){
 if(a.legacy(seg.ox+.25,seg.oz+.25)){legacyExcluded++;continue;}
 const box=[seg.ox,seg.oz];
 function digest(world,diff){
  let nearProxyCandidates=0,fluid=0;
  const put=(v,n,c,k)=>{
   if([6,6.25,195].includes(k))fluid++;
   const h=v[1][1]-v[0][1];
   if(k===11&&[.45,.65].some(t=>Math.abs(h-t)<1e-6)&&Math.abs(h-v[2][1]+v[3][1])<1e-6&&Math.abs(n[1])<.01)nearProxyCandidates++;
  };
  world.mesh(world.segments[seg.id],put,put);
  return {nearProxyCandidates,fluid};
 }
 const beforeCount=digest(a),afterCount=digest(w);removed+=beforeCount.nearProxyCandidates-afterCount.nearProxyCandidates;
 if(afterCount.fluid)waterRegions++;
 wetQuads+=afterCount.fluid;
 // Compare the traversable capsules above and around EVERY shard. Changes on
 // the new upper castle are deliberate and excluded from this side-by-side.
 for(let j=.25;j<32;j+=.50)for(let i=.25;i<32;i+=.50){
  const x=box[0]+i,z=box[1]+j;
  if([27,28].includes(seg.id)&&z<-24)continue;
  if(w.shoreProxyHidden((x+32)*2-.5,(z+128)*2-.5)){
   assert.equal(w.canStand(x,z),a.canStand(x,z),'Shore visuals must not change collision '+x+','+z);
   tested++;
  }
 }
}
assert(removed>0&&tested>10000&&waterRegions>15,JSON.stringify({removed,tested,waterRegions}));
const details=run(s,base+`
 const c=fitCastleUpperSpriteRoof(castleExteriorPlan(WIDE_LIGHT,w),WIDE_LIGHT);
 const core={id:97,ox:-16,oz:-16};
 const placements=castleActorAnchors(core,null,(r,x,z,t)=>castleJoinedFloor(r,x,z,(u,v)=>castleCentralFixtureAt(r,u,v),t));
 ({c,doors:w.castleUpper.doors.map(d=>[w.canStand(d.x,d.z-.16),w.canStand(d.x,d.z+.6),w.height(d.x,d.z-.16),w.height(d.x,d.z+.6)]),
   front:w.castleFrontEntrance(96,-15.6)&&!w.castleVestibule,placements})
`);
assert.equal(details.c.filter(x=>x.id.startsWith('native-crown-')).length,6);
assert(details.doors.every(a=>a[0]&&a[1]&&a[2]===a[3]));
assert(details.front);
assert.equal(details.placements.filter(x=>x.ready&&x.room===97).length,3);
assert.equal(details.placements.filter(x=>x.room!==97&&x.ready).length,0);
assert.match(s,/get\('placements'\)==='1'/);
for(const m of s.matchAll(/<script(?: type="([^"]*)")?[^>]*>([\s\S]*?)<\/script>/g))if(m[1]!=='importmap')new vm.Script(m[2]);
console.log({legacyExcluded,removed,tested,waterRegions,wetQuads,registeredUpperDoors:3,activeMainPortal:true,supportedHallPlacements:3});
