import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const folder=process.argv[2],html=fs.readFileSync(folder+'/index.html','utf8');
const part=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i+1);assert(i>=0&&j>i);return html.slice(i,j)};
for(const a of html.matchAll(/<script(?: type="([^"]*)")?[^>]*>([\s\S]*?)<\/script>/g))if(a[1]!=='importmap')new vm.Script(a[2]);
const cfg=JSON.parse(html.match(/^const ROM_DUNGEON_OBJECTS=(.*);$/m)[1]);
assert.equal(Object.values(cfg.chests).reduce((n,r)=>n+r.length,0),168);
assert.equal(cfg.chests[97],undefined);
assert.deepEqual(cfg.potSecrets[85],{'51:49':12,'51:51':12});
assert.equal(Object.values(cfg.potSecrets[47]).filter(x=>x===7).length,4);
assert.deepEqual(Object.values(cfg.potSecrets[260]),[11,11,11]);
const g=vm.runInNewContext(part('const ROM_DUNGEON_OBJECTS=','const conn=(()=>{')+part('const LIGHT_SAVE_KEY=','function makeWesternWell(')+
 `({store:makeDungeonTreasureStore, rev:ROM_DUNGEON_OBJECTS, save:makeLightSave, mesh:dungeonObjMesh,
 reach:dungeonChestReach, potReach:dungeonPotReach, motion:dungeonThrowStep, key:LIGHT_SAVE_KEY})`);
function saved(){
 let record=null,fail=false;
 const r=g.save({getItem:()=>record,setItem:(_,d)=>record=d});
 const get=(bad=false)=>g.store(r.get,p=>{if(fail||bad)throw Error('write failed');record=JSON.stringify(p)},g.rev);
 return {get,r};
}
for(const order of [[260,85],[85,260]]){
 const a=saved(),db=a.get();
 assert.deepEqual([db.claim(order[0],0).received,db.claim(order[1],0).received],[18,53]);
 assert.equal(a.r.get().data.lamp,true);assert.equal(a.r.get().data.rupees,5);
 const reload=a.get();
 for(const room of order){assert(reload.open(room,0));assert(!reload.claim(room,0).ok);assert.equal(a.r.get().data.dungeonRoomBits[room],16);}
 assert(!reload.claim(97,0).ok);
 assert(reload.magic(85,[51,49]));assert(reload.magic(85,[51,51]));assert.equal(a.r.get().data.magic,32);
 assert(!reload.magic(85,[52,51]));for(let i=0;i<10;i++)reload.magic(85,[51,49]);assert.equal(a.r.get().data.magic,128);
}
const potSave=saved(),potDb=potSave.get();
assert.equal(potDb.collect(47,[14,18]).code,7);assert.equal(potSave.r.get().data.rupees,5);
assert.equal(potDb.collect(260,[37,43]).code,11);assert(!potDb.collect(260,[38,43]));
const f=saved();
assert(!f.get(true).claim(85,0).ok);assert(!f.get().open(85,0)&&!f.r.get().data.lamp);
for(const [i,item] of [23,54,54,54,40].entries())assert.equal(f.get().claim(47,i).received,item);
assert.deepEqual([f.r.get().data.heartPieces,f.r.get().data.rupees,f.r.get().data.bombs],[1,60,3]);
const c={x:8.5,y:.39,z:-1.54,front:-1.19,width:.88,depth:.70};
assert(g.reach({x:8.5,y:.39,z:-.79},c,Math.PI));
assert(!g.reach({x:8.5,y:.39,z:-.79},c,0));
assert(!g.reach({x:8.5,y:0,z:-.79},c,Math.PI));
assert(g.potReach({x:9.3,y:0,z:1},{x:10,y:0,z:1},Math.PI/2));
let max=0;
const preview=g.mesh((q,n)=>{assert(q.flat().every(Number.isFinite));assert(n.every(Number.isFinite));for(const p of q)max=Math.max(max,p[1]);});
preview.chest(c,0);const closeMax=max;max=0;preview.chest(c,1);assert(max>closeMax+.20);
const throw1={x:0,z:0,y:1.28,t:0,px:0,pz:0,dx:0,dz:1};
assert(g.motion(throw1,.04,()=>true,()=>0).pz>0);
const hit=g.motion(throw1,.04,()=>false,()=>0);assert(hit.done&&hit.pz===0,'A pot shatters on its near side at a wall');
const fx=JSON.parse(html.match(/^const GAME_EFFECTS=(.*);$/m)[1]);
for(const [name,port,cmd] of [['dungeon.chest',3,14],['dungeon.magic.pickup',3,11],['dungeon.pot.lift',2,29],['dungeon.pot.shatter',2,31],['dungeon.pot.throw',3,19],['dungeon.rupee.pickup',3,10]]){
 assert.equal(fx[name].apuPort,port);assert.equal(fx[name].command,cmd);
 assert.equal(fs.readFileSync(folder+'/rom-audio/'+fx[name].file).subarray(0,4).toString(),'OggS');
}
assert.match(html,/const treasure=dungeonObjectAction\(\);if\(treasure\)return treasure/);
assert.match(html,/dungeonActionCue\(event,profile\);propCue\(event,profile\)/);
assert.match(html,/dungeonPotWalkOverride\(s,x\+dx,z\+dz,k\)/);
assert.match(html,/drawDungeonObjects\(gl,attr,bindMain,now\)/);
console.log('Verified ROM treasure data, Lamp in either order, saves, Well items, angle and level, pot collision, and all six sound cues.');
// Exercise the exact gameplay adapters using the real room grid and an in-memory
// browser save, including pose events and collision invalidation.
const model=part('// Hyrule Castle Secret Cellar. ROM room 0x55;',' function geom(s){');
const extra=vm.runInNewContext(part('const ROM_DUNGEON_OBJECTS=','const conn=(()=>{')+
 part('const LIGHT_SAVE_KEY=','function makeWesternWell(')+model+
 `let text=null,now=300,xmode='third',dirty=false,touchActor=null,propHeld=null,gl=null,linkMoving=false,linkYaw=Math.PI;
 const cameraMode='third',events=[],localStorage={getItem:()=>text,setItem:(_,d)=>text=d};
 const lightSave=makeLightSave(localStorage),chunks=new Map(),geometry=new Map();
 const writeAdventure=d=>localStorage.setItem(LIGHT_SAVE_KEY,JSON.stringify(d));
 const scene={id:85,type:'room',ox:-16,oz:-16,base:{image:'r85'}},walker={x:8.5,y:.39,z:-.79};
 const performance={now:()=>now},document={dispatchEvent(e){events.push(e.detail);}};
 class CustomEvent{constructor(type,x){this.detail=x.detail;}}
 const msg=()=>{},refresh=()=>{},syncExplore=()=>{},clearCameraInput=()=>{},shellInside=()=>null,findLinkHome=()=>null;
 const free=(scene,x,z)=>({x,y:0,z});
 `+part(' const dungeonLoot=makeDungeonTreasureStore(','/* Area 34 authored prop overlay')+
 `({get:lightSave.get,events,walker,scene,action:dungeonObjectAction,reset:resetDungeonObjects,
  potOverride:dungeonPotWalkOverride,remove:removeDungeonPot,
  time:t=>now=t,pose:y=>linkYaw=y,fly:()=>dungeonFlight,drop:()=>dungeonDrops,
  cue:dungeonActionCue,actor:t=>touchActor=t})`,{URLSearchParams,location:{search:''}});
assert.equal(extra.action().label,'Open chest');
assert(extra.action().call());assert.equal(extra.get().data.lamp,true);
assert(extra.events.includes('dungeon.chest'));
if(html.includes('const TREASURE_ENTRY_EFFECTS=')){
 assert.equal(extra.events.at(-1).name,'dungeon.treasure.receipt');
 assert.equal(extra.events.at(-1).delay,16/60);
}
assert.equal(extra.action().label,'Found Lamp');
extra.time(1400);assert.equal(extra.action(),null);
Object.assign(extra.walker,{x:9.30,y:0,z:1});extra.pose(Math.PI/2);
assert(!extra.potOverride(extra.scene,9.8,.8,0x70));
const accepted=[];extra.actor({swordDrawn:false,action:a=>{accepted.push(a);return true;},setCarrying(){}});
assert.equal(extra.action().label,'Lift pot');assert(extra.action().call());assert.deepEqual(accepted,['propLift']);
assert.equal(extra.drop().length,0);extra.cue('prop.lift');
assert(extra.potOverride(extra.scene,9.8,.8,0x70));assert.equal(extra.drop().length,1);assert.equal(extra.drop()[0].id,0xdf);
assert.equal(extra.action().label,'Throw pot');assert(extra.action().call());assert.equal(accepted.at(-1),'propThrow');
extra.cue('prop.throw');assert(extra.fly());assert(extra.events.includes('dungeon.pot.throw'));
extra.reset();assert(!extra.potOverride(extra.scene,9.8,.8,0x70));assert.equal(extra.drop().length,0);
assert.equal(extra.get().data.lamp,true,'Room reset restores pots, not collected chest loot');
console.log('Live A/lift/throw callbacks, native magic spawn, one-tile footprint release, and room reset passed.');
