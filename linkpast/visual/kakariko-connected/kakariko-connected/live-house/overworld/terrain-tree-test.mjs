import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const path='kakariko-reference/private-site/dist/connected-village/';
const dir='kakariko-connected/live-house/';
const html=fs.readFileSync(path+'index.html','utf8');
const data=fs.readFileSync(path+'world/light-field.bin');
const meta=JSON.parse(html.match(/const WIDE_LIGHT=(.*);/)[1]);
const files=['underlay/sanctuary.js','overworld/field.js','overworld/tree-fit.js'];
const {w,atlasRootRelief,sampledLeafColor}=vm.runInNewContext(
 files.map(f=>fs.readFileSync(dir+f,'utf8')).join('\n')+'\n({w:makeWideLight(meta,data),atlasRootRelief,sampledLeafColor})',{data,meta});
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
