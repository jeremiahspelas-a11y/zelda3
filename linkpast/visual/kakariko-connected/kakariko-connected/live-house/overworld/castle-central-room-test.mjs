import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const site=process.argv[2],html=fs.readFileSync(site+'/index.html','utf8');
const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i+1);assert(i>=0&&j>i);return html.slice(i,j)};
const core=vm.runInNewContext(cut('const CASTLE_ROOM_DATA=',';\n')+
 '\n'+cut('const CENTRAL_FLOOR_RING=','const conn=(()=>{')+`
 const s={id:97,type:'room',ox:-16,oz:-16,grid:CASTLE_ROOM_DATA.rooms[97].grid.match(/../g).map(x=>parseInt(x,16))};
 const p=CASTLE_ROOM_DATA.portals.find(p=>p.id===4);
 const quads=[],roof=[];
 const put=(q,n,c,k)=>quads.push({q,n,c,k});
 emitCastleCentralHall(s,put);emitCastleWings(s,put);
 const ceiling=(q,n,c,k)=>roof.push({q,n,c,k});
 castleCeilingMesh(s,CENTRAL_FLOOR_RING,ceiling);
 for(const w of CASTLE_WING_PLAN)castleCeilingMesh(s,w.ring,ceiling,w.dx);
 function point(x,z,r=.16){return castleJoinedFloor(s,x,z,(x,z)=>castleCentralFixtureAt(s,x,z),r);}
 const wing=(x,z)=>castleWingAt(s,x,z)?.id??97;
 const nearDoor=(x,z)=>castleSharedDoorAt(s,x,z,.16);
 ({s,p,point,quads,roof,wing,nearDoor,fixtures:CENTRAL_HALL_FIXTURES,plans:CASTLE_WING_PLAN})`);
assert.equal(core.p.room,97);
assert(core.quads.filter(a=>a.k===192).length>90);
assert(core.quads.every(({q,n,c})=>q.flat().concat(n,c).every(Number.isFinite)));
assert(core.quads.some(({q})=>q.some(p=>p[1]>2.6)));
assert.equal(core.fixtures.plinths.length,6);assert.equal(core.fixtures.statues.length,2);
for(let i=0;i<3;i++)assert.equal(core.fixtures.plinths[i]+core.fixtures.plinths[5-i],512);
const origin=[0,13],q=[origin],seen=new Set([origin.join(',')]);assert(core.point(...origin),'Native main-door spawn is on the fitted floor');
for(let i=0;i<q.length;i++){const [x,z]=q[i];for(const [dx,dz] of [[.25,0],[-.25,0],[0,.25],[0,-.25]]){
 const a=[x+dx,z+dz],k=a.join(',');if(!seen.has(k)&&core.point(...a)){seen.add(k);q.push(a);}
}}
for(const a of [[0,0],[-10,1],[10,1],[0,-7.75],[0,15.5]])assert(seen.has(a.join(',')),'Main hall and return must connect: '+a);

const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function hit(from,to,quads){
 const dir=sub(to,from);
 for(const {q} of quads)for(const [i,j,k] of [[0,1,2],[0,2,3]]){
  const a=q[i],e=sub(q[j],a),f=sub(q[k],a),p=cross(dir,f),d=dot(e,p);
  if(Math.abs(d)<1e-8)continue;
  const t=sub(from,a),u=dot(t,p)/d,r=cross(t,e),v=dot(dir,r)/d,h=dot(f,r)/d;
  if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001&&h>0&&h<1)return true;
 }
 return false;
}
for(const [x,id] of [[-11.5,96],[11.5,98]]){
 const dir=Math.sign(x);
 for(let step=-12;step<=12;step++){
  const X=x+step*.05;
  assert(core.point(X,.5),'A real capsule can continuously walk through the shared doorway: '+[X,.5]);
 }
 assert.equal(core.wing(x+dir*.40,.5),id);
 assert.equal(core.wing(x-dir*.40,.5),97);
 assert(core.nearDoor(x,.5));
 for(const y of [.22,.66,1.35])assert(!hit([x-.6,y,.5],[x+.6,y,.5],core.quads),'No mesh intersects the doorway below its head');
 assert(hit([x-.6,1.3,1.75],[x+.6,1.3,1.75],core.quads),'There is a solid wall immediately next to the opening');
 assert(!core.point(x,-.75)&&!core.point(x,1.65),'Visible shared wall remains solid next to the opening');
}
for(const a of [[-15,-1],[14,.5],[3,-2],[0,15.5]])assert(seen.has(a.join(',')),'Hall connects through the walls to each wing and the original return: '+a);
assert(!core.point(0,-9),'Throne level is separate and not yet traversable');
const y=core.roof.reduce((min,r)=>Math.min(min,...r.q.map(p=>p[1])),Infinity);
assert(core.roof.length<12000,'separately cached ceiling vertex budget');
for(const [x,z] of [[-15,0],[0,0],[15,0]])assert(hit([x,2,z],[x,4.5,z],core.roof),'Real roof over each room');
assert(y>=2.60&&core.roof.some(r=>r.n[1]<-.5)&&core.roof.some(r=>r.n[1]>.5));
for(const room of core.plans)assert(core.roof.some(r=>Math.sign(r.q[0][0])===Math.sign(room.dx)&&Math.abs(r.q[0][0])>12));
for(const x of core.fixtures.plinths){
 const u=(x-256)/16,v=(240-256)/16;
 assert(!core.point(u,v),'Only the modeled plinth itself blocks movement');
 assert(core.point(u,v+.66),'Stand next to each plinth without an invisible wall');
}
assert.match(html,/drawCastleJoinedRoof\(gl,attr,restore,scene\)/);
assert.match(html,/if\(s.type==='room'&&s.id===97\)\{\s*emitCastleCentralHall/);
assert.match(html,/start==='castle-cellar-3d'\|\|start==='castle-central-3d'/);
console.log('Room 96–98: two direct doorway crossings, matching fixture colliders, solid side walls, and vaulted roofs.',q.length,'walkable samples.');
