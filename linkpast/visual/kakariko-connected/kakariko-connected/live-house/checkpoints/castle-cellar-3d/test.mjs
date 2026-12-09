import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const dir=new URL('./',import.meta.url);
const index=process.argv[2]??new URL('../../dist/connected-village/index.html',dir);
const html=fs.readFileSync(index,'utf8');
const src=fs.readFileSync(new URL('room85.js',dir),'utf8');
const literal=(key)=>html.match(new RegExp('const '+key+'=(.*?);\\n'))[1];
const castle=JSON.parse(literal('CASTLE_ROOM_DATA')),secret=vm.runInNewContext(html.slice(html.indexOf('const PALACE_HOLE='),html.indexOf('\nfunction ',html.indexOf('const PALACE_HOLE=')))+'\nPALACE_HOLE');
const bytes=Buffer.from(castle.rooms[85].grid,'hex');
const mod=vm.runInNewContext(src+'\ncastleCellar85');
const s={type:'room',id:85,ox:-16,oz:-16,grid:mod.compactGrid(Uint8Array.from(bytes))};
assert.equal(secret.portal.room,85);
assert.deepEqual(Array.from(secret.portal.spawn),[415,150]);
const forcedReturn=castle.portals.find(p=>p.id===50);
assert.deepEqual(forcedReturn.spawn,[120,472]);
const foot=mod.footprint(s);
assert.equal(foot.reduce((a,b)=>a+b),594);
const section=(start,end)=>{
 const a=html.indexOf(start),b=html.indexOf(end,a);
 assert(a>=0&&b>a);
 return html.slice(a,b);
};
const lamp=html.includes('const OPENING_LAMP_COST=')?section('const OPENING_LAMP_COST=','const DUNGEON_RECEIPT_MS='):'';
const native=lamp+section(' const tile=(s,x,z)=>',' function getScene(')+section(' function free(s,x,z,r=', ' function exitsFor(')+section(' function doorInside(s,p){',' const currentOutside=');
assert.equal(Array.from(s.grid).filter(k=>k===0x84).length,4);
assert.equal(s.grid[24*64+15],0x84);
assert.equal(s.grid[25*64+16],0x84);
assert(!Array.from(s.grid.slice(26*64,27*64)).includes(0x84));
const nativeBound=vm.runInNewContext(`
 const blocked = ${html.match(/blocked=(new Set\(\[1,2,3,8,11,32[^;]+?\]\)),portals=/)[1]};
 const doorCache=new Map(), smithyPropHit=()=>false,eastBlocked=()=>false,
 smithyProjectedFace=()=>false,smithyPropMasksTile=()=>false,quarryFoot=()=>false;
 const castleCellar85=module,dungeonPotWalkOverride=()=>false;
 ${native.replace("return {x,y:s.type==='area'?areaHeight(s,x,z):0,z};",
   "return {x,y:s.type==='area'?areaHeight(s,x,z):s.id===85?castleCellar85.floorAt(s,x,z):0,z};")
   .replace("find(s,x,z+inward*.85,3);doorCache.set('in'+p.id,q);","find(s,x,s.id===85?castleCellar85.projectZ(s.oz,z+inward*.85):z+inward*.85,3);doorCache.set('in'+p.id,q);")}
 ({doorInside,free,hard})
`,{module:mod});
const entry=nativeBound.doorInside(s,secret.portal),exit=nativeBound.doorInside(s,forcedReturn);
assert.deepEqual([entry.x,entry.z,entry.y],[10.4375,-5.8125,0]);
assert.deepEqual([exit.x,exit.y,+exit.z.toFixed(4)],[-8,.48,5.4625]);
assert(findReach(entry,exit,nativeBound.free));
const potReach=[];
for(const o of mod.pots(s)){
 const {x,z}=o, i=Math.floor((x-s.ox)*2),j=Math.floor((z-s.oz)*2);
 assert(!mod.belongs(s,i,j)&&mod.architectural(s,i,j),'pot blocks feet but retains floor');
 assert(!nativeBound.free(s,x,z),'player should not walk through ceramic prop');
 // Within arm's reach, standing on the same floor rather than behind masonry.
 const contact=(x,z)=>Math.hypot(x-o.x,z-o.z)<=.72&&Math.abs(mod.floorAt(s,x,z)-mod.floorAt(s,o.x,o.z))<.03&&
  [.05,.22,.40,.60].every(t=>mod.architectural(s,Math.floor((x+(o.x-x)*t-s.ox)*2),Math.floor((z+(o.z-z)*t-s.oz)*2)));
 const goal={x,z};
 const a=findReach(entry,goal,nativeBound.free,contact),b=findReach(exit,goal,nativeBound.free,contact);
 assert(a&&b,'both native routes must reach pot '+o.source);
 potReach.push({native:o.source,position:[x,z],fromDrop:a,fromSouth:b});
}
function findReach(a,b,free,contact=(x,z)=>Math.hypot(x-b.x,z-b.z)<.75){
 // Use the live player radius and marching spacing, not a one-cell flood around corners.
 const STEP=.05, seen=new Set(), queue=[[0,0]];
 const bound=(x,z)=>z>-10&&z<16&&x<15&&x>-13;
 for(let q=0;q<queue.length;q++){
  const [u,v]=queue[q],x=a.x+u*STEP,z=a.z+v*STEP;
  if(contact(x,z))return [x,z].map(n=>+n.toFixed(3));
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const U=u+dx,V=v+dz,key=U+','+V,X=a.x+U*STEP,Z=a.z+V*STEP;
   if(!seen.has(key)&&bound(X,Z)&&free(s,X,Z)){seen.add(key);queue.push([U,V]);}
  }
 }
 return false;
}
let quads=0, backFacing=0;const materialCounts=new Map();
const stones=[];
const put=(pq,n,col,k=0)=>{
 if(k===193)stones.push({pq,n});
 assert(pq.flat().every(Number.isFinite)&&n.every(Number.isFinite)&&col.every(Number.isFinite));
 materialCounts.set(k,(materialCounts.get(k)||0)+1);
 const a=pq[0],b=pq[1],p=pq[2],u=b.map((k,i)=>k-a[i]),v=p.map((k,i)=>k-a[i]);
 const cp=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
 if(cp.reduce((t,x,i)=>t+x*n[i],0)<-1e-7)backFacing++;
 quads++;
};
// The shared box primitive is separately verified in the game. Count parts and verify their extents.
let boxes=0;
mod.emit(s,[],put,(x,z,w,d,h,c,y)=>{assert([x,z,w,d,h,...c,y].every(Number.isFinite));assert(w>0&&d>0&&h>0);boxes++;});
assert(backFacing===0,`${backFacing} quads had wrong face winding`);
assert(quads>1400&&quads<3000&&boxes>150,[quads,boxes]);
assert(stones.length>120,'Foundation backing must cover the native chamber perimeter');
for(const {pq,n} of stones){
 const ys=pq.map(p=>p[1]);
 assert(Math.min(...ys)<.45&&Math.max(...ys)>2.75,'A masonry face must bridge every course without a hole');
 assert(Math.abs(n[1])<.001&&Math.hypot(n[0],n[2])===1);
}
assert.match(html,/kind=mat>=192\.&&mat<197\.\?mat-128\./);
assert.match(html,/cell\.x\+=\.5\*mod\(row,2\.\)/);
assert.equal((html.match(/Continuous opaque coursed ashlar/g)||[]).length,1);
const at=(u,v)=>mod.floorAt(s,s.ox+u*.5,mod.projectZ(s.oz,s.oz+v*.5));
assert.deepEqual([at(16,53),at(16,54),at(16,55),at(16,58)],[0,.24,.48,.48]);
assert.deepEqual([at(48,46),at(48,47),at(48,48),at(48,49)],[.39,.39,.195,0]);
let roofQuads=0,lowest=Infinity,under=0,shaftLiners=0;
mod.emitCeiling(s,(q,n,c,k)=>{
 roofQuads++;
 assert(q.flat().every(Number.isFinite)&&n.every(Number.isFinite));
 const center=q.reduce((acc,p)=>acc.map((x,i)=>x+p[i]/4),[0,0,0]);
 if(Math.abs(n[1])>.25){
  lowest=Math.min(lowest,...q.map(p=>p[1]-mod.floorAt(s,p[0],p[2])));
  assert(!(center[0]>10&&center[0]<11&&center[2]>-6.5&&center[2]<-5.5),'skylight is obstructed');
 }
 if(n[1]<-.25)under++;
 if(Math.abs(n[1])<.25&&q.some(p=>p[1]>3.55)&&center[0]>=10&&center[0]<=11&&center[2]>=-6.5&&center[2]<=-5.5)shaftLiners++;
});
const architectureCount=mod.footprint(s,true).reduce((a,b)=>a+b);
assert(roofQuads>1300&&under===architectureCount-4&&lowest>=2.60&&shaftLiners===8,[roofQuads,under,lowest,shaftLiners]);
// No vertical wall panels can arise inside authored chest/pot footprints or
// for the short plinth blocks: verify mesh itself rather than only rule flags.
const objectZones=[...mod.pots(s).map(p=>[p.x-.55,p.z-.55,p.x+.55,p.z+.55]),[8, -2, 9, -1]];
mod.emit(s,[],(p,n)=>{
 if(Math.abs(n[1])>.4||Math.max(...p.map(a=>a[1]))<1.25)return;
 const x=p.reduce((v,a)=>v+a[0]/4,0),z=p.reduce((v,a)=>v+a[2]/4,0);
 assert(!objectZones.some(([a,b,c,d])=>x>=a&&x<=c&&z>=b&&z<=d),'fixture generated a wall');
},()=>{});
assert(mod.showCeiling(s,{x:entry.x,y:1.68,z:entry.z}));
assert(!mod.showCeiling(s,{x:entry.x,y:4.20,z:entry.z}));
console.log(JSON.stringify({sourceRoom:85,newMeshQuads:quads,detailBoxes:boxes,materials:[...materialCounts],walkableTiles:594,thresholdCells:4,architectureCount,potReach,roofQuads,roofLowestClearance:lowest,roofShaftWalls:shaftLiners,entry,exit,liveCapsulePath:true},null,2));
