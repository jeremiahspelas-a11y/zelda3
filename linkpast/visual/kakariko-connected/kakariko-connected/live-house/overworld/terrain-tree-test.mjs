import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const path='kakariko-reference/private-site/dist/connected-village/';
const dir='kakariko-connected/live-house/';
const html=fs.readFileSync(path+'index.html','utf8');
const data=fs.readFileSync(path+'world/light-field.bin');
const meta=JSON.parse(html.match(/const WIDE_LIGHT=(.*);/)[1]);
const files=['underlay/sanctuary.js','overworld/field.js','overworld/tree-fit.js'];
const {w,atlasRootRelief,sampledLeafColor,treeRootMap,drawTreeRootMap,fittedTreeBole}=vm.runInNewContext(
 files.map(f=>fs.readFileSync(dir+f,'utf8')).join('\n')+'\n({w:makeWideLight(meta,data),atlasRootRelief,sampledLeafColor,treeRootMap,drawTreeRootMap,fittedTreeBole})',{data,meta});
const trees=Object.values(meta.trees).flat();
const indexed=trees.filter(t=>meta.footprints[t[4]]?.[0].length);
assert(indexed.length>=180 && indexed.length<trees.length);
const palettes=trees.filter(t=>meta.footprints[t[4]]?.[1].length);
assert(palettes.length>=300);
const red=palettes.find(t=>t[2]==='oak'&&meta.footprints[t[4]][1][0][0]>meta.footprints[t[4]][1][0][1]+20);
assert(red,'same oak mesh uses a red native palette');
const sample=opts=>sampledLeafColor(opts,[.21,.32,.25]);
assert(sample(meta.footprints[red[4]][1])[0]>sample(meta.footprints[red[4]][1])[1]);
for(const [x,z,f,variant,index,px,pz] of indexed){
 const fit=meta.footprints[index],span=f==='oak'?64:32,maxRow=f==='oak'?80:32;
 assert.equal(px/16-32+(f==='oak'?2:1),x);
 assert.equal(pz/16-128+(f==='oak'?2.75:1.75),z);
 const [runs,palette,rgb,bounds]=fit;
 assert(runs.every(([j,l,r])=>j>=0&&j<maxRow&&l>=0&&l<r&&r<=span));
 let area=0;
 atlasRootRelief(fit,px,pz,w.height,(verts,n,c,m)=>{
  assert(verts.flat().every(Number.isFinite));assert.equal(m,5);
  const [a,b,d,e]=verts;
  if(n[1]===1)area+=(e[0]-a[0])*(b[2]-a[2]);
 });
 assert(Math.abs(area-runs.reduce((n,[j,l,r])=>n+(r-l)/256,0))<1e-9);
}
// Castle West uses the same cached outline twice. Count every projected source
// pixel, check all outside rim vertices, and keep the upper tree unchanged.
const west=meta.trees[27];
assert.equal(west.length,2);
assert.equal(west[0][4],west[1][4]);
const exact=meta.footprints[west[0][4]], root=treeRootMap(exact);
assert.equal(root,treeRootMap(exact),'instances must reuse the same outline');
assert(root.unresolved>0);
assert.equal(root.faces.length+root.unresolved,exact[0].reduce((n,[j,l,r])=>n+r-l,0));
for(const [x,z,f,variant,index,px,pz] of west){
 const X=px/16-32,Z=pz/16-128;
 let count=0,side=0;
 drawTreeRootMap(root,X,Z,w.height,(q,n,c,m)=>{
  assert(q.flat().every(Number.isFinite));assert.equal(m,5);
  assert(Math.abs(Math.hypot(...n)-1)<1e-9);
  if(n[1]===0){
   side++;
   assert(q.slice(2).every(([x,y,z])=>Math.abs(y-w.height(x,z)-.009)<1e-8));
  }else{count++;assert(n[1]>0);}
 });
 assert.equal(count,root.faces.length);assert(side>40);
 const [u,v]=root.join;
 assert(root.h(u,v)>.60&&root.has(u,v));
 const y=w.height(x,z)-.06;
 const p=fittedTreeBole(root,X,Z,w.height,x,z,y,1,.05,1);
 assert(root.has(Math.floor((p[0]-X)*16),Math.floor((p[2]-Z)*16)));
 const axis=fittedTreeBole(root,X,Z,w.height,x,z,y,0,.9,0);
 assert.deepEqual([axis[0],axis[2]],[X+u/16,Z+v/16],'visible bole stays centered between root flares');
 assert.deepEqual(Array.from(fittedTreeBole(root,X,Z,w.height,x,z,y,.3,1.9,.4)),[x+.3,y+1.9,z+.4]);
}
assert(w.canStand(87,-7.75,.29)&&html.includes("start==='castle-roots'"));
assert.match(html,/s.id===27&&family==='oak'.*treeRootMap/);
let approved=0, seamFloors=0;
for(const id of [27,28,35,36]){
 const s=w.segments[id];let n=0;
 w.mesh(s,(q,norm,c,m)=>{
  if(m!==45||norm[1]!==1)return;
  const x=q.reduce((t,v)=>t+v[0],0)/4,z=q.reduce((t,v)=>t+v[2],0)/4;
  const i=Math.floor((x+32)*2),j=Math.floor((z+128)*2);
  if(w.feature(i,j)===3){assert(w.solid(w.at(x,z)));n++;}
 });
 assert(n>50);approved+=n;
}
// Use the same center-out safe walkable sampling the atlas does (native floor).
const missing=[];
for(const s of w.segments){
 let start=false;
 for(let i=0;i<=80&&!start;i++)for(let j=0;j<=80&&!start;j++){
  if(w.canStand(s.ox+1+i*.375,s.oz+1+j*.375,.32))start=true;
 }
 if(!start)missing.push(s.id);
}
assert.equal(missing.length,0,JSON.stringify(missing));
assert(html.includes('Inspect selected screen in 3D')&&html.includes("mapUI.visit.hidden=!pick||mapMode!=='light'"));
console.log({preciseVisibleRootFits:indexed.length,sourceCanopyPalettes:palettes.length,hiddenOrUnverified:trees.length-indexed.length,castleWallCells:approved,atlasNativeStarts:64});
