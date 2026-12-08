import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const site=process.argv[2],html=fs.readFileSync(site+'/index.html','utf8');
const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i+1);assert(i>=0&&j>i);return html.slice(i,j)};
const core=vm.runInNewContext(cut('const CASTLE_ROOM_DATA=',';\n')+
 '\n'+cut('const CENTRAL_FLOOR_RING=','const conn=(()=>{')+`
 const s={id:97,type:'room',ox:-16,oz:-16,grid:CASTLE_ROOM_DATA.rooms[97].grid.match(/../g).map(x=>parseInt(x,16))};
 const p=CASTLE_ROOM_DATA.portals.find(p=>p.id===4);
 const quads=[];emitCastleCentralHall(s,(q,n,c,k)=>quads.push({q,n,c,k}));
 const hard=k=>[1,2,3,4,8,11,32,38,39,67,70].includes(k)||(k>=80&&k<=95)||(k>=108&&k<=121)||(k>=176&&k<=189)||k===undefined;
 function point(x,z,r=.16){return [[0,0],[r,0],[-r,0],[0,r],[0,-r]].every(([u,v])=>{
  const X=x+u,Z=z+v;return centralHallFloor(s,X,Z)&&!hard(s.grid[Math.floor((Z+16)*2)*64+Math.floor((X+16)*2)]);
 });}
 ({s,p,point,quads,fixtures:CENTRAL_HALL_FIXTURES})`);
assert.equal(core.p.room,97);
assert.equal(core.quads.filter(a=>a.k===64).length,8);
assert(core.quads.every(({q,n,c})=>q.flat().concat(n,c).every(Number.isFinite)));
assert(core.quads.some(({q})=>q.some(p=>p[1]>2.6)));
assert.equal(core.fixtures.plinths.length,6);assert.equal(core.fixtures.statues.length,2);
for(let i=0;i<3;i++)assert.equal(core.fixtures.plinths[i]+core.fixtures.plinths[5-i],512);
const origin=[0,13],q=[origin],seen=new Set([origin.join(',')]);assert(core.point(...origin),'Native main-door spawn is on the fitted floor');
for(let i=0;i<q.length;i++){const [x,z]=q[i];for(const [dx,dz] of [[.25,0],[-.25,0],[0,.25],[0,-.25]]){
 const a=[x+dx,z+dz],k=a.join(',');if(!seen.has(k)&&core.point(...a)){seen.add(k);q.push(a);}
}}
for(const a of [[0,0],[-10,1],[10,1],[0,-7.75],[0,15.5]])assert(seen.has(a.join(',')),'Main hall and return must connect: '+a);
for(const a of [[-12,0],[12,0],[0,-9]])assert(!core.point(...a),'Unbuilt wings stay closed: '+a);
assert.match(html,/if\(s.type==='room'&&s.id===97\)\{\s*emitCastleCentralHall/);
assert.match(html,/start==='castle-cellar-3d'\|\|start==='castle-central-3d'/);
console.log('Room 97: native spawn, central hall, side recesses, north alcove and return share one connected 3D floor.',q.length,'walkable samples.');
