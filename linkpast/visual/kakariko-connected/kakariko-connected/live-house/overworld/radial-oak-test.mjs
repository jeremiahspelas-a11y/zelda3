import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const d='kakariko-reference/private-site/dist/connected-village/';
const html=fs.readFileSync(d+'index.html','utf8');
const meta=JSON.parse(html.match(/const WIDE_LIGHT=(.*);/)[1]);
const p=meta.radialOak;
assert.equal(p.screen,27);
assert.deepEqual(p.placement,[87,-10.25]);
assert.equal(p.tips.length,3);
assert.match(html,/radial\.instances\.find/);
assert.equal(p.instances.length,4);
assert.deepEqual(p.instances.map(t=>t.screen),[27,27,28,28]);
assert.notDeepEqual(p.instances[0].base,p.instances[1].base);
const root=vm.runInNewContext(fs.readFileSync('kakariko-connected/live-house/environment/radial-oak.js','utf8')+'\nradialOakStudy;');
const wood=[],leaf=[];
root(p,0,0,0,()=>0,(q,n,c,m)=>{
 for(const [i,v] of q.entries()){
  assert(v.every(Number.isFinite)&&c[i].every(Number.isFinite));
  assert(Math.abs(Math.hypot(...n[i])-1)<1e-6);
 }
 (m===5?wood:leaf).push(...q);
},"v1");
const rim=wood.filter(v=>Math.abs(v[1]+.024)<1e-6 && Math.hypot(v[0],v[2])>.01);
const radii=new Map(rim.map(([x,y,z])=>[Math.round((Math.atan2(z,x)+Math.PI*2)/(Math.PI*2)*72)%72,Math.hypot(x,z)]));
assert.equal(radii.size,72);
for(const [u,v] of p.tips) for(const s of [-1,1]){
 const angle=Math.atan2(s*v,u),i=(72+Math.round(angle/(Math.PI*2)*72))%72;
 assert(Math.abs(radii.get(i)-Math.hypot(u,v)/16)<.08);
}
assert([...radii.values()].filter(r=>r<.35).length>15,'actual valleys between roots; no solid skirt');
const stem=wood.filter(v=>Math.abs(v[1]-.796)<1e-6);
assert(stem.length>=72&&stem.every(([x,y,z])=>Math.abs(Math.hypot(x,z)-.37)<1e-6),'roots blend back into one lathed trunk');
for(const [h,r] of p.crown)assert(leaf.filter(v=>v[1]===h&&Math.hypot(v[0],v[2])>.001).every(([x,y,z])=>Math.abs(Math.hypot(x,z)-r/16)<1e-9));
console.log('Radial oak: three native front roots and three mirrored rear roots, separated valleys, continuous stem, and concentric crown profile verified.');

const updated={wood:[],leaf:[],green:[]};
root(p,0,0,0,()=>0,(q,n,c,m)=>{
 for(const [i,v] of q.entries()){
  assert(v.every(Number.isFinite)&&c[i].every(Number.isFinite));
  assert(Math.abs(Math.hypot(...n[i])-1)<1e-6);
 }
 updated[m===5?'wood':'leaf'].push(...q);
 if(m===8)updated.green.push(...c.map(v=>v[1]));
},'swell');
const radius=(pts,h)=>Math.max(...pts.filter(p=>Math.abs(p[1]-h+.024)<1e-7).map(([x,y,z])=>Math.hypot(x,z)));
assert.equal(radius(updated.wood,0),radius(wood,0),'exact same root spread');
assert(radius(updated.wood,.86)<.35,'pinch above the roots');
assert(radius(updated.wood,1.36)>radius(wood,1.47)*1.75,'noticeably wider middle');
assert(radius(updated.wood,1.94)<.35,'taper below the crown');
const top=Math.max(...updated.leaf.map(p=>p[1]));
const span=Math.max(...updated.leaf.map(([x,y,z])=>Math.hypot(x,z)));
assert(top>3.7&&top<3.85&&span>1.85&&span<1.94,'hold the measured outline envelope');
assert(Math.max(...updated.green)-Math.min(...updated.green)>.18,'visible dark rim and bright nested tiers');
console.log('Revised oak: base radius unchanged, distinct pinch, 1.03-unit mid-bulge and upper taper. Three darker/brighter crown shoulders under the original outline envelope.');

const cap=[], bark=[], underside=[],pixels=[];
root(p,0,0,0,()=>0,(q,n,c,m)=>{
 for(const [i,v] of q.entries()){
  assert(v.every(Number.isFinite)&&c[i].every(Number.isFinite));
  assert(Math.abs(Math.hypot(...n[i])-1)<1e-6);
 }
 (m===8?cap:bark).push(...q);
 if(m===5&&n.every(v=>v[1]===1)&&q.every(v=>v[1]>=.003&&v[1]<=.018))pixels.push([Math.round(q[0][0]*16),Math.round(q[0][2]*16)]);
 if(m===8)for(let i=0;i<4;i++)if(n[i][1]<-.40)underside.push(q[i]);
});
const maxCap=Math.max(...cap.map(([x,y,z])=>Math.hypot(x,z)));
assert(Math.abs(maxCap*32-p.canopyWidthPx)<1.25,'rim diameter follows the sprite including the dark outline');
const center=underside.filter(([x,y,z])=>Math.hypot(x,z)<.5);
const outer=underside.filter(([x,y,z])=>Math.hypot(x,z)>1.5);
assert(Math.min(...center.map(v=>v[1]))-Math.max(...outer.map(v=>v[1]))>.28,'concave underside, not a lower dome');
const tips=bark.filter(([x,y,z])=>Math.abs(y+.024)<1e-6&&Math.hypot(x,z)>.90);
assert(tips.length>0&&tips.every(v=>v[2]>0),'only the three documented forward root groups protrude');
for(const [u,v] of p.tips){
 const r=Math.hypot(u,v)/16, phi=Math.atan2(v,u);
 assert(tips.some(([x,y,z])=>Math.abs(Math.atan2(z,x)-phi)<.065&&Math.abs(Math.hypot(x,z)-r)<.08));
}
const mask=new Set(p.groundRuns.flatMap(([z,l,r])=>Array.from({length:r-l},(_,i)=>(l+i)+","+z)));
assert(bark.filter(([x,y,z])=>Math.abs(y+.024)<1e-6).every(([x,y,z])=>
 Math.hypot(x,z)<.001||mask.has(Math.floor(x*16)+","+Math.floor(z*16))), 'ground rim does not extend past the source bark');
const connected=[[0,0]],seen=new Set(['0,0']);
for(let i=0;i<connected.length;i++){
 const [u,v]=connected[i];
 for(const [x,z] of [[u+1,v],[u-1,v],[u,v+1],[u,v-1]]){
  const k=x+','+z;if(mask.has(k)&&!seen.has(k)){seen.add(k);connected.push([x,z]);}
 }
}
assert.deepEqual(new Set(pixels.map(p=>p.join(','))),seen,'exact one-to-one ground pixel trace');
assert.equal(pixels.length,seen.size);
assert(bark.filter(([x,y,z])=>y>2.22&&y<2.52&&Math.hypot(x,z)>1).length>=3*100,'three tapered branches extend beneath the canopy');
console.log('Umbrella oak: three source root tip groups, registered rim diameter, raised concave underside and visible branches verified.');

const mesh=seed=>{const out=[];root(p,0,0,0,()=>0,(q,n,c,m)=>out.push([q,n,c,m]),'knots',seed);return out;};
const seeds=p.instances.map(({base:[px,pz]})=>{
 const cx=p.base[0]-1872,cz=p.base[1]-1840;
 return (Math.imul(px-cx,73856093)^Math.imul(pz-cz,19349663))>>>0;
});
const A=mesh(seeds[0]), B=mesh(seeds[1]);
assert.notEqual(seeds[0],seeds[1]);
assert.deepEqual(A,mesh(seeds[0]),'deterministic seed');
assert.notDeepEqual(A,B,'real geometry and shading variation');
const layer=(m,v)=>m.filter(([q,n,c,k])=>k===5&&q.every(v)).map(([q])=>q);
assert.deepEqual(layer(A,p=>p[1]>=.003&&p[1]<=.018).slice(0,seen.size),layer(B,p=>p[1]>=.003&&p[1]<=.018).slice(0,seen.size),'exact source mask not subject to seed');
const ring=(m)=>m.filter(([q,n,c,k])=>k===5).flatMap(([q])=>q.filter(p=>Math.abs(p[1]+.024)<1e-8));
assert.deepEqual(ring(A),ring(B),'seed must not slide root tips');
for(const build of [A,B]){
 const leaf=build.filter(([q,n,c,k])=>k===8).flatMap(([q])=>q);
 assert(Math.max(...leaf.map(([x,y,z])=>Math.hypot(x,z)))<p.canopyWidthPx/32+.14,'canopy noise is within a few pixels');
 for(const [q,n,c,m] of build)for(let i=0;i<4;i++)assert(q[i].every(Number.isFinite)&&Math.abs(Math.hypot(...n[i])-1)<1e-6);
}
const crownVerts=m=>m.filter(([q,n,c,k])=>k===8).map(([q])=>q);
assert.notDeepEqual(crownVerts(A),crownVerts(B),'asymmetry changes the canopy’s 3D geometry');
console.log('Both registered placements use one profile: coherent visible seed variation with byte-identical local ground pad and root tips.');

const taper=[];
root(p,0,0,0,()=>0,(q,n,c,k)=>{taper.push([q,n,c,k]);},'taper',seeds[0]);
const taperedBark=taper.filter(v=>v[3]===5).flatMap(([q])=>q);
const avgRadius=h=>{
 const pts=taperedBark.filter(v=>Math.abs(v[1]-h+.024)<1e-8);
 assert(pts.length>=72);
 return pts.reduce((sum,[x,y,z])=>sum+Math.hypot(x,z),0)/pts.length;
};
assert(avgRadius(.50)>.94,'broad lower trunk');
assert(avgRadius(.83)/avgRadius(.50)<1.08,'no hourglass or abrupt swelling');
assert(avgRadius(1.35)<avgRadius(.83));
assert(avgRadius(1.72)<avgRadius(1.35));
assert(avgRadius(2.11)<avgRadius(1.72));
const rimTaper=taperedBark.filter(v=>Math.abs(v[1]+.024)<1e-8&&Math.hypot(v[0],v[2])>.001);
const byAngle=new Map(rimTaper.map(([x,y,z])=>[Math.round((Math.atan2(z,x)+Math.PI*2)/(Math.PI*2)*72)%72,Math.hypot(x,z)]));
assert.equal(byAngle.size,72);
let peaks=0;
for(let j=0;j<72;j++){
 const curr=byAngle.get(j);
 if(curr>.60&&curr>byAngle.get((j+71)%72)&&curr>byAngle.get((j+1)%72))peaks++;
}
assert.equal(peaks,8,'three source roots plus five inferred rear roots');
const frontKey=q=>q.filter(v=>v[2]>1e-6).map(v=>v.map(k=>k.toFixed(8)).join(','));
const oldRim=ring(A);
assert.deepEqual(new Set(frontKey(oldRim)),new Set(frontKey(rimTaper)),'front root tips and rim stay registered');
const field=vm.runInNewContext(['underlay/sanctuary.js','overworld/field.js'].map(f=>fs.readFileSync('kakariko-connected/live-house/'+f,'utf8')).join('\n')+'\nmakeWideLight(meta,bytes)',{meta,bytes:fs.readFileSync(d+'world/light-field.bin')});
for(const {[0]:pX,[1]:pZ} of p.instances.map(o=>o.base)){
 const x0=pX/16-32,z0=pZ/16-128;
 for(const [x,y,z] of rimTaper)if(z<-.10)assert(field.solid(field.at(x0+x,z0+z)),'inferred rear roots remain inside native blocked ground');
}
console.log('Broad upward taper with only a slight swell; eight root groups; exact front rim and safe modeled rear roots.');

const capped=[];
root(p,0,0,0,()=>0,(q,n,c,k)=>capped.push([q,n,c,k]),'join',seeds[0]);
const woodCap=capped.filter(q=>q[3]===5).slice(0,-180); // exclude the three visible branches
const edges=new Map(), vertices=new Set();
const key=v=>v.map(x=>Math.round(x*1e8)).join(':');
let faces=0;
for(const [Q,n] of woodCap){
 assert(n.every(v=>Math.abs(Math.hypot(...v)-1)<1e-6));
 for(const tri of [[0,1,2],[0,2,3]]){
  const q=tri.map(i=>key(Q[i]));
  if(new Set(q).size!==3)continue;
  faces++;
  for(const a of q)vertices.add(a);
  for(let j=0;j<3;j++){
   const k=[q[j],q[(j+1)%3]].sort().join('|');
   edges.set(k,(edges.get(k)??0)+1);
  }
 }
}
assert([...edges.values()].every(n=>n===2),JSON.stringify(Object.fromEntries([1,2,3,4].map(n=>[n,[...edges.values()].filter(x=>x===n).length]))));
assert.equal(vertices.size-edges.size+faces,2,'one closed root-and-trunk mesh');
const front=woodCap.filter(([q,n])=>q.every(v=>v[1]===-.023&&v[2]>=0)).map(([q])=>{
 const x=Math.round(Math.min(...q.map(v=>v[0]))*16),z=Math.round(Math.min(...q.map(v=>v[2]))*16);
 return x+','+z;
});
assert.deepEqual(new Set(front),new Set([...seen].filter(k=>Number(k.split(',')[1])>=0)),'exact observed front ground raster');
const capV=capped.filter(q=>q[3]===8).flatMap(([q])=>q);
assert(Math.max(...capV.map(v=>v[1]))>4.29,'taller rounded crown');
assert(Math.max(...capV.map(([x,y,z])=>Math.hypot(x,z)))<p.canopyWidthPx/32+.17,'known crown envelope');
assert(capV.filter(([x,y,z])=>y>=4.30).every(([x,y,z])=>Math.hypot(x,z)<.22),'rounded tip closes safely');
console.log('One closed root-and-trunk mesh with exact front trace, molded rear roots, and a raised rounded canopy tip.');
const rearPixels=woodCap.filter(([q,n])=>q.every(v=>v[1]===-.023&&v[2]<=0)).map(([q])=>[
 q.reduce((t,v)=>t+v[0],0)/4,q.reduce((t,v)=>t+v[2],0)/4
]);
assert(rearPixels.length>100);
for(const {base:[px,pz]} of p.instances)for(const [u,v] of rearPixels)
 assert(field.solid(field.at(px/16-32+u,pz/16-128+v)),'fused rear roots do not take native walkable space');
for(const [a,r] of [[3.39,.85],[4.02,.94],[4.68,.94],[5.35,.9],[5.98,.82]]){
 const slender=rearPixels.filter(([x,z])=>Math.abs(Math.atan2(Math.sin(Math.atan2(z,x)-a),Math.cos(Math.atan2(z,x)-a)))<.13);
 assert(Math.max(...slender.map(([x,z])=>Math.hypot(x,z)))>r-.07,'each of the five modeled rear directions has a root crest');
}

const oldCap=[];
root(p,0,0,0,()=>0,(q,n,c,k)=>oldCap.push([q,n,c,k]),'cap',seeds[0]);
assert.deepEqual(capped.filter(q=>q[3]===8),oldCap.filter(q=>q[3]===8),'canopy untouched by trunk smoothing');
// The joined branch shank surrounds the full collar without the old inward
// waist. Allow the three original sprite roots to remain unchanged below.
const collar=woodCap.flatMap(([q])=>q).filter(([x,y,z])=>y>.34&&y<.39&&Math.hypot(x,z)>.95);
assert(collar.length>64,'sculpted wood around the full circumference');
assert(collar.some(p=>p[0]<-.8)&&collar.some(p=>p[0]>.8)&&collar.some(p=>p[2]<-.8)&&collar.some(p=>p[2]>.8));
console.log('New collar carries the trunk skin around the roots without changing the canopy.');

const polished=[];
root(p,0,0,0,()=>0,(q,n,c,k)=>polished.push([q,n,c,k]),'smooth',seeds[0]);
const roundedWood=polished.filter(q=>q[3]===5).slice(0,-180);
assert.equal(roundedWood.length,woodCap.length);
const smoothEdges=new Map();let subpixel=0;
for(let i=0;i<roundedWood.length;i++){
 const q=roundedWood[i][0], prev=woodCap[i][0];
 for(let k=0;k<4;k++){
  const d=Math.hypot(q[k][0]-prev[k][0],q[k][2]-prev[k][2]);
  assert(d<=.72/16+1e-7,'subpixel silhouette change only');
  if(d>1e-7)subpixel++;
 }
 for(const t of [[0,1,2],[0,2,3]]){
  const P=t.map(k=>key(q[k]));if(new Set(P).size!==3)continue;
  for(let j=0;j<3;j++){const e=[P[j],P[(j+1)%3]].sort().join('|');smoothEdges.set(e,(smoothEdges.get(e)??0)+1);}
 }
}
assert(subpixel>150,'soften actual visible contour, not just paint');
assert([...smoothEdges.values()].every(n=>n===2),'closed after smoothing');
assert.deepEqual(polished.filter(q=>q[3]===8),capped.filter(q=>q[3]===8),'canopy remains identical');
console.log('Oak roots: corners softened by less than one source pixel, topology remains closed and the crown is unchanged.');

const external=[];
root(p,0,0,0,()=>0,(q,n,c,k)=>external.push([q,n,c,k]),'outer',seeds[0]);
const finalEdges=new Map(), finalVerts=new Set();let finalFaces=0;
for(const [q,n] of external){
 assert(n.every(a=>Math.abs(Math.hypot(...a)-1)<1e-6));
 for(const t of [[0,1,2],[0,2,3]]){
  const a=t.map(i=>key(q[i]));if(new Set(a).size!==3)continue;
  finalFaces++;
  a.forEach(k=>finalVerts.add(k));
  for(let j=0;j<3;j++){const e=[a[j],a[(j+1)%3]].sort().join('|');finalEdges.set(e,(finalEdges.get(e)??0)+1);}
 }
}
assert([...finalEdges.values()].every(n=>n===2),JSON.stringify([...finalEdges.entries()].filter(e=>e[1]!==2).slice(0,12)));
assert.equal(finalVerts.size-finalEdges.size+finalFaces,2,'one closed shell, no separate internal mesh islands');
assert(external.length<polished.length,'fewer faces after the branches and overlapping caps are removed');
const contact=m=>m.filter(([q,n,c,k])=>k===5&&q.every(v=>v[1]===-.023));
const matchedFront=m=>contact(m).filter(([q])=>q.every(v=>v[2]>=0));
assert.deepEqual(matchedFront(external),matchedFront(polished),'same observed front root contact');
const rearPins=contact(external).map(([q])=>[q.reduce((t,v)=>t+v[0],0)/4,q.reduce((t,v)=>t+v[2],0)/4]).filter(v=>v[1]<0);
for(const {base:[px,pz]} of p.instances)for(const [x,z] of rearPins)
 assert(field.solid(field.at(px/16-32+x,pz/16-128+z)),'longer modeled rear roots stay inside native blockers');
const rootDirs=[[3.39,1.21],[4.02,1.24],[4.68,1.30],[5.35,1.23],[5.98,1.15]];
for(const [a,r] of rootDirs){
 const crest=rearPins.filter(([x,z])=>Math.abs(Math.atan2(Math.sin(Math.atan2(z,x)-a),Math.cos(Math.atan2(z,x)-a)))<.105);
 assert(Math.max(...crest.map(([x,z])=>Math.hypot(x,z)))>=r-.05,'full rear root reach at each of five radial directions');
}
console.log('Oak exterior: one closed shell, no interior branch geometry, three exact front roots and five extended rear roots within native collision.');

const sculpt=vm.runInNewContext(fs.readFileSync('kakariko-connected/live-house/environment/radial-oak.js','utf8')+'\nsculptOakRootProfile;');
const frontDirs=p.tips.map(([x,z])=>[Math.atan2(z,x),Math.hypot(x,z)/16]);
const profile=sculpt([...frontDirs,...rootDirs],seeds[0]);
assert.equal(profile.length,8);
assert.equal(new Set(profile.map(r=>r.swell.toFixed(3))).size,8,'eight different swell centers');
assert(profile.some(r=>r.off(.5)<-.10)&&profile.some(r=>r.off(.5)>.10),'both directions of curl');
assert(profile.every(r=>r.off(0)===0&&r.off(1)===0&&r.radius(r.swell)>.24&&r.rise>.13));
const curved=[];
root(p,0,0,0,()=>0,(q,n,c,k)=>curved.push([q,n,c,k]),'writhe',seeds[0]);
const carvedEdges=new Map(),carvedVerts=new Set();let carvedFaces=0;
for(const [q,n] of curved){
 assert(n.every(a=>Math.abs(Math.hypot(...a)-1)<1e-6));
 for(const t of [[0,1,2],[0,2,3]]){
  const a=t.map(i=>key(q[i]));if(new Set(a).size!==3)continue;
  carvedFaces++;
  a.forEach(k=>carvedVerts.add(k));
  for(let j=0;j<3;j++){const e=[a[j],a[(j+1)%3]].sort().join('|');carvedEdges.set(e,(carvedEdges.get(e)??0)+1);}
 }
}
assert([...carvedEdges.values()].every(n=>n===2),JSON.stringify([...carvedEdges.entries()].filter(e=>e[1]!==2).slice(0,12)));
assert.equal(carvedVerts.size-carvedEdges.size+carvedFaces,2,'no split or internal surfaces');
assert.deepEqual(curved.filter(q=>q[3]===8),external.filter(q=>q[3]===8),'existing canopy not altered');
const rootBefore=contact(external).filter(([q])=>q.every(v=>v[2]>.12)).map(a=>a[0]);
const rootAfter=contact(curved).filter(([q])=>q.every(v=>v[2]>.12)).map(a=>a[0]);
assert.deepEqual(rootAfter,rootBefore,'front ground anchors and geometry unchanged');
const curvedRear=contact(curved).map(([q])=>[q.reduce((t,v)=>t+v[0],0)/4,q.reduce((t,v)=>t+v[2],0)/4]).filter(v=>v[1]<0);
for(const {base:[px,pz]} of p.instances)for(const [x,z] of curvedRear)
 assert(field.solid(field.at(px/16-32+x,pz/16-128+z)),'curved rear root remains within native blocked ground');
for(const [a,r] of rootDirs){
 const crest=curvedRear.filter(([x,z])=>Math.abs(Math.atan2(Math.sin(Math.atan2(z,x)-a),Math.cos(Math.atan2(z,x)-a)))<.105);
 assert(Math.max(...crest.map(([x,z])=>Math.hypot(x,z)))>=r-.10,`still reaches rear toe ${a}: ${Math.max(...crest.map(([x,z])=>Math.hypot(x,z)))} vs ${r}`);
}
console.log('Eight distinct curved roots with bulbous middle lobes, exact front contact, and a single closed exterior.');
for(const [i,{base:[px,pz]}] of p.instances.entries()){
 if(i===0)continue;
 const seed=(Math.imul(px-32,73856093)^Math.imul(pz-61,19349663))>>>0;
 const edges=new Map(), verts=new Set();let count=0;
 root(p,0,0,0,()=>0,(q,n,c,k)=>{
  if(k===5&&q.every(v=>v[1]===-.023)){
   const [x,z]=[0,2].map(j=>q.reduce((a,p)=>a+p[j],0)*.25);
   if(z<0)assert(field.solid(field.at(px/16-32+x,pz/16-128+z)),`rear collision at instance ${i}`);
  }
  for(const t of [[0,1,2],[0,2,3]]){
   const a=t.map(j=>key(q[j]));if(new Set(a).size!==3)continue;
   count++;a.forEach(k=>verts.add(k));
   for(let j=0;j<3;j++){const e=[a[j],a[(j+1)%3]].sort().join('|');edges.set(e,(edges.get(e)??0)+1);}
  }
 },'writhe',seed);
 assert([...edges.values()].every(v=>v===2)&&verts.size-edges.size+count===2,`single outside shell for instance ${i}`);
}

const equal=vm.runInNewContext(fs.readFileSync('kakariko-connected/live-house/environment/radial-oak.js','utf8')+'\nevenOakRootProfile;');
for(const [i,{base:[px,pz]}] of p.instances.entries()){
 const seed=(Math.imul(px-32,73856093)^Math.imul(pz-61,19349663))>>>0;
 const spokes=equal(p.tips,seed);
 const edges=new Map(),verts=new Set(), rim=new Map();let count=0;
 root(p,0,0,0,()=>0,(q,n,c,k)=>{
  assert(n.every(a=>Math.abs(Math.hypot(...a)-1)<1e-6));
  if(k===5)for(const [x,y,z] of q)if(Math.abs(y+.023)<1e-8&&Math.hypot(x,z)>.05){
   const a=Math.atan2(z,x), j=(Math.round(a/Math.PI*36)+72)%72;
   rim.set(j,Math.hypot(x,z));
   assert(Math.hypot(x,z)<=Math.max(...p.tips.map(([u,v])=>Math.hypot(u,v)/16))+1e-8,"toes stay within traced maximum spread");
  }
  for(const t of [[0,1,2],[0,2,3]]){
   const a=t.map(j=>key(q[j]));if(new Set(a).size!==3)continue;
   count++;a.forEach(k=>verts.add(k));
   for(let j=0;j<3;j++){
    const u=a[j],v=a[(j+1)%3], e=[u,v].sort().join('|');
    const [occ,dir]=edges.get(e)??[0,0];edges.set(e,[occ+1,dir+(u<v?1:-1)]);
   }
  }
 },'even',seed);
 assert([...edges.values()].every(([n,d])=>n===2&&d===0)&&verts.size-edges.size+count===2,'single sealed, consistently oriented exterior');
 assert.equal(rim.size,72);
 const peaks=[...rim.keys()].filter(j=>rim.get(j)-rim.get((j+71)%72)>1e-6&&rim.get(j)-rim.get((j+1)%72)>1e-6).sort((a,b)=>a-b);
 assert.equal(peaks.length,8,'eight modeled tips rather than only eight parameter records');
 assert(peaks.every((j,i)=>(peaks[(i+1)%8]-j+72)%72===9),'exact 45-degree spacing measured on bottom geometry');
 for(const {a,r} of spokes){
  const j=(Math.round(a/Math.PI*36)+72)%72;
  assert(Math.abs(rim.get(j)-r)<1e-8&&rim.get(j)-rim.get((j+4)%72)>.35,'broad, separated roots match template lengths');
 }
}
console.log('Even oak: eight actual toe peaks at 45 degrees, deterministic sculpt variation, trace envelope, one closed oriented exterior on all four trees.');
