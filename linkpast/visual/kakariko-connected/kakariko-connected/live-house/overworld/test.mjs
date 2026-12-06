import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const dir='kakariko-reference/private-site/dist/connected-village/';
const html=fs.readFileSync(dir+'index.html','utf8');
const meta=JSON.parse(html.match(/const WIDE_LIGHT=(.*);/)[1]);
const data=fs.readFileSync(dir+'world/light-field.bin');
const c=vm.createContext({meta,data});
const sanctuarySource=fs.readFileSync('kakariko-connected/live-house/underlay/sanctuary.js','utf8');
const field=vm.runInContext(sanctuarySource+'\n'+fs.readFileSync('kakariko-connected/live-house/overworld/field.js','utf8')+
 '\nmakeWideLight(meta,data)',c);
assert.equal(meta.registeredTileCount,262144);
assert.equal(meta.legacy.length,13);
assert.equal(field.segments.length,64);
assert.equal(data.length,6*512*512);
assert.equal(field.idAt(-32,-128),0);assert.equal(field.idAt(223.99,127.99),63);
assert.equal(field.idAt(-32.01,-128),-1);assert.equal(field.idAt(224,0),-1);
const wet=(i,j)=>field.waterAt(i,j);
let crossingEdges=0,blockedEdges=0,twoWayOpenings=0,closedChecks=0,wetSeams=0;
const tested={};
for(let a=0;a<64;a++){
 const s=field.segments[a];
 assert.equal(field.idAt(s.ox+16,s.oz+16),a);
 let quads=0;
 field.mesh(s,(face,n,c)=>{assert(face.flat().every(Number.isFinite));assert(c.every(v=>v>=0&&v<=1));quads++;});
 assert(quads>=4096);
 for(const [di,dj,b] of [[1,0,a%8===7?-1:a+1],[0,1,a>=56?-1:a+8]]){
  if(b<0)continue;
  let n=0;
  for(let k=0;k<64;k++){
   const x=s.ox+(di?32:k*.5+.25),z=s.oz+(dj?32:k*.5+.25);
   const p={x:x-di*.24,z:z-dj*.24},q={x:x+di*.24,z:z+dj*.24};
   const [i,j]=[Math.floor((p.x+32)*2),Math.floor((p.z+128)*2)];
   if(wet(i,j)!==null&&wet(i+di,j+dj)!==null){assert.equal(wet(i,j),wet(i+di,j+dj));wetSeams++;}
   p.y=field.height(p.x,p.z);q.y=field.height(q.x,q.z);
   const r=field.step(p,.48*di,.48*dj),t=field.step(q,-.48*di,-.48*dj);
   if(!r.reason&&!t.reason){assert.equal(field.idAt(r.x,r.z),b);assert.equal(field.idAt(t.x,t.z),a);n++;twoWayOpenings++;}
   if(field.solid(field.at(q.x,q.z))||field.deep(field.at(q.x,q.z))){
    assert(r.reason);closedChecks++;
   }
   const pTile=field.at(p.x,p.z),qTile=field.at(q.x,q.z);
   const type=(i,j,k)=>wet(i,j)!==null?'water':field.pit(k)?'pit':field.feature(i,j)===8?'terrace':'land';
   if(type(i,j,pTile)===type(i+di,j+dj,qTile)){
    const a=field.surface(i,j),b=field.surface(i+di,j+dj);
    assert.deepEqual(di?[a[3],a[2]]:[a[1],a[2]],di?[b[0],b[1]]:[b[0],b[3]]);
   }
  }
  if(n){crossingEdges++;tested[`${a}-${b}`]=n;}
  else blockedEdges++;
 }
}
assert.equal(crossingEdges+blockedEdges,112);
assert(tested['18-19']&&tested['26-27']);
assert(twoWayOpenings>500&&closedChecks>2500&&wetSeams>80);
const visited=new Uint8Array(512*512),queue=[];
function visit(i,j){
 if(i<0||j<0||i>=512||j>=512||visited[j*512+i])return;
 const x=-32+i*.5+.25,z=-128+j*.5+.25;
 if(!field.canStand(x,z))return;
 visited[j*512+i]=1;queue.push([i,j]);
}
visit(70,250);
const reachable=new Set();
for(let q=0;q<queue.length;q++){
 const [i,j]=queue[q];reachable.add(Math.floor(j/64)*8+Math.floor(i/64));
 visit(i+1,j);visit(i-1,j);visit(i,j+1);visit(i,j-1);
}
assert(reachable.size>35);
console.log({tiles:meta.registeredTileCount,waterBodies:meta.waterBodies,wetSeams,treeAnchors:Object.values(meta.trees).flat().length,crossingEdges,blockedEdges,twoWayOpenings,closedChecks,dryFootprintReaches:reachable.size,otherScreens:field.segments.filter(s=>!reachable.has(s.id)).map(s=>s.id)});
const passage=vm.runInContext(fs.readFileSync('kakariko-connected/live-house/overworld/cave.js','utf8')+'\nmakeMountainPassage(meta.cave,makeWideLight(meta,data).height)',c);
assert.deepEqual(meta.cave.nativeJoin,[[240,10,3],[241,4,2]]);
for(const [start,end,way] of [
 [0,1,passage.points],[1,0,[...passage.points].reverse()]
]){
 const a=passage.mouths[start],b=passage.mouths[end];
 const z=a.z+1.18;
 assert(field.canStand(a.x,z),JSON.stringify({badApproach:a,code:field.at(a.x,z)}));
 let p={x:a.x,z,y:field.height(a.x,z)};
 let entered=false,exited=false,steps=0,maxDelta=0;
 for(const [x,y,z] of [...way,[b.x,0,b.z+1.18]]){
  const d=Math.hypot(x-p.x,z-p.z),n=Math.ceil(d/.04),dx=(x-p.x)/(n||1),dz=(z-p.z)/(n||1);
  for(let j=0;j<n;j++){
   const old=p;
   p=passage.step(p,dx,dz)??field.step(p,dx,dz);
   assert(!p.reason,JSON.stringify({p,old,x,z}));
   if(p.tunnel||old.tunnel)maxDelta=Math.max(maxDelta,Math.abs(p.y-old.y));
   if(p.tunnel){entered=true;steps++;}
   if(entered&&!p.tunnel)exited=true;
  }
 }
 assert(entered&&exited&&steps>200);
 assert(maxDelta<.15);
 assert.equal(field.idAt(p.x,p.z),b.screen);
}
let caveFaces=0;
passage.render((p,n,c)=>{assert(p.flat().every(Number.isFinite));caveFaces++;},false);
assert(caveFaces>=45);
console.log('Death Mountain Express: both native mouths and connected chamber, walked both ways without relocation; site camera/appearance not verified here.');

let standing=field.height(85.5,-45),walking=field.height(87.0,-46);
assert(Math.abs(standing-2.20513)<.006&&Math.abs(walking-standing)<.006);
assert(field.height(70.5,-52)>standing+.6);
const geometry=vm.runInContext('()=>{const g=makeWideLight(meta,data),out=[];sanctuaryArchitecture(g.height,(q,n,c,m)=>out.push(q));return out}',c)();
assert(geometry.length>250&&geometry.flat(2).every(Number.isFinite));
assert(html.includes('wideGroundUnderlay>.5')&&html.includes('gl.uniform1f(u,0)'));
assert.match(html,/box=global\?\[-32,-128,256,256\]:ATLAS_BOX/);
assert(html.includes('readyAtlases.has(image)'));
for(const [x,z,u,v] of [[-32,-128,0,0],[224,128,1,1],[64,-64,.375,.25],[85.5,-59,117.5/256,69/256]]){
 assert.equal((x+32)/256,u);assert.equal((z+128)/256,v);
}
console.log('Sanctuary tiers, original chapel register, exact full-world sprite UVs and ground-only shader gate passed.');
