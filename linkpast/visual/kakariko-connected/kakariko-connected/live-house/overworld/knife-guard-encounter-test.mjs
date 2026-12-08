import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(process.argv[2], 'utf8');
function data(name){const a=html.indexOf('const '+name+'=')+('const '+name+'=').length;return JSON.parse(html.slice(a,html.indexOf(';\n',a)));}
const room=data('CONNECTED_WORLD').rooms[85]??data('CASTLE_ROOM_DATA').rooms[85];
const ctx=vm.createContext({});
vm.runInContext(fs.readFileSync(new URL('./castle-cellar-room.js',import.meta.url),'utf8')
 +fs.readFileSync(new URL('./knife-guard-encounter.js',import.meta.url),'utf8')
 +'\nthis.api={castleCellar85,makeKnifeEncounter,makeKnifeTargeting};',ctx);
const {castleCellar85:cellar,makeKnifeEncounter,makeKnifeTargeting}=ctx.api;
const s={ox:-16,oz:-16,grid:cellar.compactGrid(new Uint8Array(Buffer.from(room.grid,'hex')))};
const hard=k=>k===undefined||[1,2,3,4,8,11,32,38,39,67,70].includes(k)||k>=80&&k<=95||k>=108&&k<=121||k>=176&&k<=189;
const free=(x,z,r=.16)=>{
 for(const [dx,dz] of [[0,0],[r,0],[-r,0],[0,r],[0,-r]]){
  const i=Math.floor((x+dx+16)*2),j=Math.floor((z+dz+16)*2);
  if(i<0||i>=64||j<0||j>=64||hard(s.grid[j*64+i]))return null;
 }
 return {x,z,y:cellar.floorAt(s,x,z)};
};
const e=makeKnifeEncounter(s,cellar.projectZ,free,()=>.35);
const [a,b]=e.mobs;
assert.ok(a&&b,'both native ROM spawns exist without nudges on the actual published room floor');
assert.deepEqual([a.x,a.y,a.z,b.x,b.y,b.z],[4.5,0,-2.65625,-2.5,0,-1.65625]);
const t=makeKnifeTargeting();
assert.equal(t.tap(100,[a,b]),true);
assert.equal(t.target,a);
t.tap(220,[a,b]);assert.equal(t.target,b);
t.tap(900,[a,b]);assert.equal(t.tick(1000,[a,b]),b);
assert.equal(t.tick(1221,[a,b]),null);
t.tap(2000,[a,b]);assert.equal(t.tick(2001,[b]),null);
const events=[],cue=n=>events.push(n);let life=24;
const damage=n=>life-=n;
e.tick(100,a,damage,cue);e.tick(120,a,damage,cue);e.tick(180,a,damage,cue);
assert.equal(life,20);assert.deepEqual(events,['player.hurt']);
assert.equal(e.strike({...a,z:a.z-.3},0,{key:'overhead'},()=>false,cue),0);
assert.equal(e.verdict,'miss');
const hits=(p,_,m)=>Math.hypot(p.x-m.x,p.z-m.z)<1.44;
assert.equal(e.strike({...a,z:a.z-.3},0,{key:'overhead'},hits,cue),1);
assert.equal(a.hp,2);assert.equal(e.strike({...a,z:a.z-.3},0,{key:'overhead'},hits,cue),0);
assert.equal(e.strike({...b,z:b.z-.3},0,{key:'spinCut'},hits,cue),1);
assert.equal(b.hp,0);assert.equal(e.verdict,'hit');
assert.deepEqual(events,['player.hurt','enemy.knife.hit','enemy.knife.hit','enemy.knife.death']);
console.log('native room collision + both spawns, exact contact damage cooldown, hit/miss/death event, touch lock/cycle/unlock/removed-target pass');
