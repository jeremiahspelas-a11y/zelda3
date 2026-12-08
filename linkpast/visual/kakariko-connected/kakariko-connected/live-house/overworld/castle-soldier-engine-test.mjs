import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {castleSoldierSpawns,makeCastleSoldiers,castleSoldierWeapon,castleSoldierMotion,castleSoldierLine} from './castle-soldier-engine.mjs';
const scene={id:97,ox:-16,oz:-16};
const html=process.argv[2]&&fs.readFileSync(process.argv[2],'utf8');
if(html){
 const part=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
 const {wings,free}=vm.runInNewContext(part('const CENTRAL_FLOOR_RING','function emitCastleCentralHall')+
  part('const CASTLE_WING_PLAN','function castleCeilingMesh')+
  '({wings:CASTLE_WING_PLAN, free:(s,x,z,r)=>castleJoinedFloor(s,x,z,(X,Z)=>castleCentralFixtureAt(s,X,Z),r)})');
 const spawns=castleSoldierSpawns(scene,wings,(x,z,r)=>free(scene,x,z,r)?{x,y:0,z}:null);
 assert.deepEqual(spawns.filter(s=>s.ready).map(s=>[s.id,s.x,s.y,s.z]),[[0x42,-3.5,0,-1.65625]]);
 assert.equal(spawns.filter(o=>o.plane==='lower'&&!o.ready).length,2);
 assert.deepEqual(spawns.filter(o=>o.id===0x41).map(o=>[o.x,o.z,o.ready]),[[-19.5,-7.65625,false],[19.5,-7.65625,false]]);
}
const p=(x,z,y=0)=>({x,z,y}),floor=(x,z)=>Math.abs(x)<32&&Math.abs(z)<32?p(x,z):null;
const setup=(type=0x42,subtype=1,space=floor)=>makeCastleSoldiers(
 [{id:type,subtype,key:'test',index:100,room:97,...p(0,0),ready:true}],{floor:space,random:()=>.51});
const engine=setup(),m=engine.mobs[0],blue=setup(0x41).mobs[0];
assert.equal(m.hp,4);assert.equal(blue.hp,6);
assert.equal(engine.bodyMove(p(1,0),p(-1,0)).reason,'soldier');
assert.equal(engine.bodyMove(p(0,.1),p(0,1)).z,1);
assert.equal(engine.bodyMove(p(1,0,2),p(-1,0,2)).x,-1);

const ticks=(e,start,frames,player,cb={})=>{for(let i=0;i<frames;i++)e.tick(start+i*17,player,cb);};
const signal=[],cb={cue:k=>signal.push(k)};
ticks(engine,1,150,p(4,0),cb);
assert.equal(m.phase,'chase','east-facing native vision probe found Link');
assert.equal(signal.filter(c=>c==='enemy.soldier.charge').length,1);
assert.equal(castleSoldierMotion(m),'rush');
const blockedFloor=(x,z)=>(x>.9&&x<1.2)?null:floor(x,z);
const blocked=setup(0x42,1,blockedFloor);
assert.equal(castleSoldierLine(p(0,0),p(3,0),blockedFloor),false);
ticks(blocked,1,170,p(3,0));
assert.notEqual(blocked.mobs[0].phase,'chase');
assert.equal(blocked.mobs[0].x<.95,true);

const guard=setup(),o=guard.mobs[0],weapon=castleSoldierWeapon(o);const evt=[];
const cb2={cue:k=>evt.push(k),parry:()=>evt.push('parry callback')};
const swing={key:'slashRight'};
assert.ok(Math.hypot(o.x-weapon.x,o.z-weapon.z)>.18);
const close=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)<1e-6;
assert.deepEqual(guard.strike(p(0,-1),0,swing,(_,__,target)=>close(target,weapon),cb2),{hits:0,parries:1,defeats:0});
assert.equal(o.hp,4);assert.deepEqual(evt,['enemy.soldier.parry','parry callback']);
const body=setup(),b=body.mobs[0];
assert.deepEqual(body.strike(p(0,1),0,swing,(_,__,target)=>target===b,cb2),{hits:1,parries:0,defeats:0});
assert.equal(b.hp,2);
const golden=setup(0x41),g=golden.mobs[0];
assert.deepEqual(golden.strike(p(0,1),0,{key:'spinCut'},()=>true,cb2),{hits:1,parries:0,defeats:0});
assert.equal(g.hp,2);
ticks(golden,2,17,p(0,1));
assert.deepEqual(golden.strike(p(0,1),0,{key:'spinCut'},()=>true,cb2),{hits:1,parries:0,defeats:1});
assert.equal(castleSoldierMotion(g),'defeat');
assert.equal(golden.bodyMove(p(1,0),p(-1,0)).x,-1);
let life=24;
ticks(setup(),5,14,p(0,0),{damage(n){assert.equal(n,4);return life-=n;}});
assert.equal(life,20);
const bodyMotion=setup(),s=bodyMotion.mobs[0];
Object.assign(s,{phase:'chase',timer:255,vx:16/256,vz:0});
ticks(bodyMotion,1,70,p(.96,0),{damage:()=>20});
assert.ok(s.x<=.96-.53,'guard cannot cross through Link while damage is cooling down');
const escape=setup(),o2=escape.mobs[0];
Object.assign(o2,{phase:'patrol',timer:200,dir:1});
ticks(escape,1,12,p(.45,0),{damage:()=>null});
assert.ok(o2.x<-.1,'an overlapping guard can still move away');
console.log('Verified room97 collision/plane gates; Green/Blue ROM HP; directional probes blocked by walls; sword vs weapon, body hits and spin; chase cue, half-heart contact and solid bodies.');
