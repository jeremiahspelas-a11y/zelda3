import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const site=process.argv[2],s=fs.readFileSync(site+'/index.html','utf8'),bytes=new Uint8Array(fs.readFileSync(site+'/world/light-field.bin'));
const cut=(a,b)=>{const l=s.indexOf(a),r=s.indexOf(b,l);assert(l>=0&&r>l);return s.slice(l,r)};
for(const m of s.matchAll(/<script(?: type="([^"]*)")?[^>]*>([\s\S]*?)<\/script>/g))if(m[1]!=='importmap')new vm.Script(m[2]);
const c=vm.runInNewContext(cut('const ROM_PROP=','const APPROVED_OAK_PROFILE=')+
 cut('const WIDE_LIGHT=','const conn=(()=>{')+`
const w=makeWideLight(WIDE_LIGHT,bytes,()=>null,'radial',ROM_PROP);
const posts=palacePostsAt(w.height,w.canStand);
const reg=ROM_PROP.screens[28].find(r=>isPalaceBush({rec:r}));
({w,posts,reg,hole:PALACE_HOLE,db:CASTLE_ROOM_DATA,
 block:(p,dx,dz)=>palacePostBlock(posts,p,dx,dz),
 frame:palaceDropFrame,mesh:palaceShaftMesh})
`,{bytes,URLSearchParams,location:{search:''}});
assert.equal(c.posts.flatMap(p=>p.guards).length,10);
assert(c.posts.every(p=>p.ready&&p.guards.every(g=>c.w.canStand(g.x,g.z,.13))));
for(const post of c.posts.filter(p=>p.guards.length===2)){
 assert(post.barrier,'Each paired post spans its local walkable corridor');
 const [[x0,z0],[x1,z1]]=post.barrier;
 const span=Math.hypot(x1-x0,z1-z0),normal=[(z1-z0)/span,(x0-x1)/span];
 const axis=[(x1-x0)/span,(z1-z0)/span],y=post.guards[0].y;
 const distance=({x,z})=>(x-x0)*axis[0]+(z-z0)*axis[1];
 assert(Math.abs(distance(post.guards[0])+distance(post.guards[1])-span)<1e-8,'Even guard spacing');
 for(let t=.15;t<span-.14;t+=.10){
  for(const n of [-1,1]){
   const [u,v]=normal.map(x=>x*n),p={x:x0+axis[0]*t-u*.81,y,z:z0+axis[1]*t-v*.81};
   assert.equal(c.block(p,u*.15,v*.15)?.id,post.id,'No side or middle gap at '+post.id);
   assert.equal(c.block(p,-u*.15,-v*.15),null,'Retreat stays open');
  }
 }
}
assert.equal(c.hole.portal.room,85);
assert.equal(c.hole.portal.id,125);
assert.deepEqual(Array.from(c.hole.portal.spawn),[415,150]);
const south=c.posts.find(p=>p.id==='estate-south'),z=south.guards[0].z,p={x:110.5,z:z-.84,y:0};
assert.equal(c.block(p,0,.16)?.id,'estate-south');
assert.equal(c.block(p,0,-.16),null);
assert.equal(c.block({...p,x:114},0,.2),null);
assert(c.w.canClearProp(c.reg));
assert(!c.w.canStand(c.hole.x,c.hole.z,.16));
assert(c.w.clearProp(c.reg));assert(c.w.propRemoved(c.reg));
assert(c.w.canStand(c.hole.x,c.hole.z,.16),'The revealed trigger is reachable');
const q=[120.5,-20.25];
assert(c.w.canStand(...q,.17));
const step=c.w.step({x:q[0],z:q[1],y:c.w.height(...q)},0,-1.25);
assert.equal(step.reason,'');
assert(Math.hypot(step.x-c.hole.x,step.z-c.hole.z)<.48);
let f={x:step.x,z:step.z,y:0,age:0,duration:.43},r;
for(let i=0;i<28;i++){r=c.frame(f,1/60);f=r.flight;}
assert(r.done&&Math.abs(r.y+1.37)<1e-8);
const sceneGrid=Buffer.from(c.db.rooms[85].grid,'hex');
const roomHard=k=>k===undefined||[1,2,3,4,8,11,32,38,39,67,70].includes(k)||(k>=80&&k<=95)||(k>=108&&k<=121)||(k>=176&&k<=189);
const valid=(x,y)=>x>=0&&x<64&&y>=0&&y<64&&!roomHard(sceneGrid[y*64+x]);
const at=(xy)=>[(xy[0]+8)>>3,(xy[1]+13)>>3];
const [x0,z0]=at(c.hole.portal.spawn);
assert(valid(x0,z0));
const normal=c.db.portals.find(p=>p.id===50);
const exit=[Math.floor((normal.spawn[0]+8)/8),Math.floor((normal.spawn[1]+13)/8)-2];
const todo=[[x0,z0]],seen=new Set([todo[0].join(',')]);let hit=false;
while(todo.length){const [x,z]=todo.shift();if(Math.hypot(x-exit[0],z-exit[1])<=2){hit=true;break;}
 for(const [nx,nz] of [[x-1,z],[x+1,z],[x,z-1],[x,z+1]])if(valid(nx,nz)&&!seen.has(nx+','+nz)){seen.add(nx+','+nz);todo.push([nx,nz]);}
}
assert(hit,'Room collision connects native landing to separate exit');
assert.match(s,/!isPalaceBush\(o\)&&specialRomReveal/);
assert.match(s,/next\.palaceShaft&&conn\.startPalaceDescent/);
assert.match(s,/s\.portal\.id===PALACE_HOLE\.portal\.id\)return CASTLE_ROOM_DATA\.portals\.filter\(p=>p\.id===50\)/);
assert.match(s,/palaceShaftCell\(i,j\)&&removedNativePropCells\.has/);
console.log({guards:c.posts.flatMap(p=>p.guards).length,posts:c.posts.length,cutAndLiftGates:true,drop:c.hole.portal.id,room:c.hole.portal.room,walkOut:normal.id,roomPath:hit});
if(process.env.PALACE_ROUTE==='1'){
 const start=[108.25,49.75],target=[120.25,-20.75],q=[start],closed=new Set([start.join(',')]),prev=new Map();
 let end=null;
 for(let i=0;i<q.length&&!end;i++){
  const [x,z]=q[i];if(Math.hypot(x-target[0],z-target[1])<.58){end=q[i];break}
  for(const [dx,dz] of [[.5,0],[-.5,0],[0,.5],[0,-.5]]){
   const X=x+dx,Z=z+dz,hash=X+','+Z,p={x,z,y:c.w.height(x,z)};
   if(X<87||X>131||Z< -25||Z>63||closed.has(hash)||c.block(p,dx,dz)||!c.w.canStand(X,Z,.17))continue;
   const t=c.w.step(p,dx,dz);
   if(t.reason||t.drop||Math.hypot(t.x-X,t.z-Z)>.01)continue;
   closed.add(hash);q.push([X,Z]);prev.set(hash,q[i]);
  }
 }
 if(!end)console.log({explored:q.length,west:Math.min(...q.map(v=>v[0])),east:Math.max(...q.map(v=>v[0])),north:Math.min(...q.map(v=>v[1]))});
 assert(end,'A walkable route to the bush survives the guard posts');
 const path=[];while(end){path.push(end);end=prev.get(end.join(','))}
 console.log('Verified original house-to-bush route:',path.length,'half-unit steps',path.filter((p,i)=>i%32===0));
}
