import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const dir='kakariko-connected/live-house/',d='kakariko-reference/private-site/dist/connected-village/';
const html=fs.readFileSync(d+'index.html','utf8'),meta=JSON.parse(html.match(/const WIDE_LIGHT=(.*);/)[1]);
const bytes=fs.readFileSync(d+'world/light-field.bin');
assert(/castleOakMode=new URLSearchParams\(location.search\).get\('roots'\)\?\?'radial'/.test(html));
assert(/makeWideLight\(WIDE_LIGHT,new Uint8Array\(b\),legacyGround,castleOakMode(?:,[^;]*?)?\)/.test(html));
assert(/const radialMode=castleOakMode;/.test(html));
assert(/if\(!indoors\(\)\)return walkWide\(p,dx,dz\)/.test(html));
assert(/edge\?wideLight.step\(q,u,v\)/.test(html));
const {old,world,place,spokes,draw}=vm.runInNewContext(
 ['underlay/sanctuary.js','overworld/field.js','overworld/oak-collision.js','environment/radial-oak.js'].map(f=>fs.readFileSync(dir+f,'utf8')).join('\n')+
 "\n({old:makeWideLight(meta,bytes),world:makeWideLight(meta,bytes,()=>null,'radial'),place:castleOakPlacement,spokes:evenOakRootProfile,draw:radialOakStudy})",{meta,bytes});
const profile=meta.radialOak,N=512,P=N*N,original=new Set(profile.instances.flatMap(t=>t.oldCells));
assert.equal(original.size,192,'four non-overlapping, exact 48-cell masks');
for(let i=0;i<P;i++){
 const x=(i%N)*.5-31.75,z=Math.floor(i/N)*.5-127.75;
 if(original.has(i)){
  assert.equal(bytes[P*5+i],5);
  assert(old.staticSolid(x,z)&&!world.staticSolid(x,z),'disabled only the old oak stamp obstacles');
 }else assert.equal(world.staticSolid(x,z),old.staticSolid(x,z),'every other cell, including castle, water banks, and bushes, is untouched');
}
for(const oak of profile.instances){
 const {x,z,seed}=place(oak);
 assert(world.oakHit(x,z)&&!world.canStand(x,z),'trunk is solid');
 const outlines=[];
 draw(profile,x,world.height(x,z),z,world.height,(q,n,c,k)=>{
  if(k===5)outlines.push(q.map(v=>[v[0]-x,v[2]-z]));
 },'even',seed);
 let newlyShielded=0,reopened=0;
 for(const [a,r] of spokes(profile.tips,seed).map(p=>[p.a,p.r])){
  const u=Math.cos(a),v=Math.sin(a),pt=d=>[x+d*u,z+d*v];
  assert(world.oakHit(...pt(r-.022)),'actual sculpted tips collide');
  // Independent ray/triangle-edge scan of the real rendered model catches
  // raised bulges that extend a few cm farther than the bottom ring.
  let reach=r;
  for(const q of outlines)for(let i=0;i<4;i++){
   const [A,B]=q[i],[C,D]=q[(i+1)%4],S=-A*v+B*u,T=-C*v+D*u;
   if(S*T>0||Math.abs(T-S)<1e-10)continue;
   const t=-S/(T-S);
   reach=Math.max(reach,(A+(C-A)*t)*u+(B+(D-B)*t)*v);
  }
  assert(world.oakHit(...pt(reach-.016)),'visible swell blocks');
  assert(!world.oakHit(...pt(reach+.025)),'no invisible wall immediately outside visible wood');
  assert(world.oakHit(...pt(reach+.11),.16),'Link radius catches edge without center clipping');
  assert(!world.oakHit(...pt(reach+.255),.16),'Link radius still fits outside');
  if(!old.staticSolid(...pt(r-.04))&&!world.canStand(...pt(r-.04),0))newlyShielded++;
 }
 for(let v=-2;v<=2;v+=.1)for(let u=-1.9;u<=1.9;u+=.1){
  if(!old.canStand(x+u,z+v)&&world.canStand(x+u,z+v))reopened++;
 }
 assert(newlyShielded>=1,'root that used to clip Link now blocks');
 assert(reopened>=120,'legacy invisible edges open up around each oak');
 // Diagonal run (A-roll shares the same swept path).
 const diag=spokes(profile.tips,seed)[0],d=(diag.r+.5)*Math.SQRT1_2;
 const start={x:x+d,z:z+d,y:world.height(x+d,z+d)};
 assert(world.canStand(start.x,start.z),'approach starts on clear ground');
 const stop=world.step(start,-4,-4);
 assert.equal(stop.reason,'Oak trunk or roots','forward motion stops at roots, not old grid');
 const radius=Math.hypot(stop.x-x,stop.z-z);
 assert(radius>diag.r+.09&&radius<diag.r+.36&&world.canStand(stop.x,stop.z)&&!world.canStand(stop.x-.040,stop.z-.040),'swept stop at visible root plus Link radius');
 const retreat=world.step(stop,.28,.28);
 assert(!retreat.reason&&retreat.z>stop.z+.27,'not stuck against the root');
 const clear={x:x-1.65,z:z-1.85,y:world.height(x-1.65,z-1.85)};
 assert(!old.canStand(x,clear.z),'old invisible rear edge was blocked');
 assert(world.canStand(clear.x,clear.z),'old empty rear edge is now walkable');
 const along=world.step(clear,3.3,0);
 assert(!along.reason&&along.x>x+1.64,'clear route across the previously obstructed rear');
}
console.log('All four oaks: eight colliding root tips, Link-radius clearance, swept motion, and old box removal; other native blockers unchanged.');
