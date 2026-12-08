import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const site=process.argv[2], html=fs.readFileSync(site+'/index.html','utf8');
for(const m of html.matchAll(/<script(?: type="([^"]*)")?[^>]*>([\s\S]*?)<\/script>/g))
 if(m[1]!=='importmap')new vm.Script(m[2]);
const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);assert(i>=0&&j>i);return html.slice(i,j)};
const pressed=[];
const state={gl:{},worldReady:true,cameraMode:'third',walker:{x:108,y:1,z:50},eye:{x:0,y:0,z:0},
 yaw:.7,pitch:-.12,homeOpening:{active:true},tableau:null,room:true,indoors:()=>false,nativeHouse:{inside:()=>false},dirty:false,
 visualHeight:p=>p.y,referenceOpen:()=>false,refresh:()=>{},syncExplore:()=>{},updateGroundCamera:()=>{},
 window:{addEventListener:()=>{}},$:()=>({}),performance:{now:()=>1234}};
Object.assign(state,{shellInside:()=>state.room,setCameraMode:m=>{state.cameraMode=m;state.pitch=0}});
vm.runInNewContext(cut(' let flyReturn=null;', ' function readyExplore(place)')+
 cut(' function controllerAction(', ' function syncPad()'),state);
assert(!state.toggleExploreMotion(),'No free camera during intro');
state.homeOpening.active=false;
assert(!state.toggleExploreMotion(),'No free camera in the room');
state.room=false;
state.walker.drop={};assert(!state.toggleExploreMotion(),'No camera swap when airborne');delete state.walker.drop;
assert(state.toggleExploreMotion());
assert.equal(state.cameraMode,'fly');
assert.deepEqual({...state.eye},{x:108,y:5.7,z:50});
state.eye={x:7,y:12,z:22}; state.yaw=4;
assert(state.toggleExploreMotion());
assert.equal(state.cameraMode,'third');assert.deepEqual(state.walker,{x:108,y:1,z:50});
assert.equal(state.yaw,.7);assert.equal(state.pitch,-.12);
for(const [label,wanted] of [['Open door','Open'],['Close door','Close'],['Lift bush','Lift'],['Throw','Throw'],['Drop into Well','Drop']])
 assert.equal(state.controllerAction(label,true,false,false),wanted);
assert.equal(state.controllerAction('',true,false,false),'Roll');
const input={allowed:()=>true,walker:{},rollingUntil:0,propPending:null,focus:{label:'stale'},
 touchActor:{action:v=>{pressed.push(v);return .6}},linkMoving:true,joy:{x:0,z:0},linkYaw:0,rollYaw:0,rollStart:0,dirty:false,
 swordJumpAttack:()=>false,select:()=>null,performance:{now:()=>400},msg:()=>{}};
vm.runInNewContext('this.press=()=>{'+cut(" const [aBtn,aCaption]=padded('A','A: Action or roll','oot-a','Action',()=>{","\n });\n function linkEvent(")
 .split('()=>{')[1]+'}',input);
for(const label of ['Open door','Lift bush','Throw']){
 input.select=()=>({label,call:()=>{pressed.push(label);return false}});
 input.press();
}
assert.deepEqual(pressed,['Open door','Lift bush','Throw'],'Same A path handles fresh focus without rolling even when the action is busy');
input.select=()=>null;input.press();assert.equal(pressed.at(-1),'roll');
input.rollingUntil=0;input.propPending={};input.press();assert.equal(pressed.length,4,'Held taps cannot restart a pending lift');
const bytes=new Uint8Array(fs.readFileSync(site+'/world/light-field.bin'));
const world=vm.runInNewContext([
 cut('const ROM_PROP=','const ROM_PROP_MODE='),
 cut('function romPropRecords(', 'const APPROVED_OAK_PROFILE='),
 cut('const WIDE_LIGHT=','const conn=(()=>{'),
 cut(' function findLinkHome(){',' function shellInside(){'),
 'const wideLight=makeWideLight(WIDE_LIGHT,bytes,()=>null,null,ROM_PROP),linkHomeDoor=makeLinkHomeDoor();let cottageShells=null;',
 '({world:wideLight,field:WIDE_LIGHT,records:ROM_PROP,room:findLinkHome()})'
].filter(Boolean).join('\n'),{bytes});
const {room,world:map,records}=world;
const all=Object.values(records.screens).flat();
const nearby=all.filter(r=>r[0]==='bush'&&map.canClearProp(r))
 .map(r=>({r,...map.propPoint(r)})).filter(o=>Math.hypot(o.x-room.x,o.z-room.front)<14);
let reachable=0, example;
for(const o of nearby){
 for(let a=0;a<8;a++){
  const h=a*Math.PI/4,x=o.x-.95*Math.sin(h),z=o.z-.95*Math.cos(h),y=map.height(x,z);
  if(map.canStand(x,z)&&Math.abs(y-o.y)<.65){
   reachable++;example??={rec:o.r,walker:{x,y,z},yaw:h};break;
  }
 }
}
assert(reachable>0,'At least one certified ROM bush is reachable on foot near the house');
const ran=[];
const prop={wideLight:map,walker:example.walker,linkYaw:example.yaw,dirty:false,
 propHeld:null,propPending:null,propFlight:null,propLevel:0,walkerAnchor:example.walker,
 performance:{now:()=>400},refresh:()=>{},msg:()=>{},
 specialRomReveal:()=>false,isPalaceBush:()=>false,spawnOriginalDrop:()=>ran.push('drop'),propOutdoors:()=>true,
 nearbyProp:()=>({...map.propPoint(example.rec),rec:example.rec,kind:'bush'}),
 walkWide:(q,dx,dz)=>map.step(q,dx,dz),wideBuffers:new Map(),gl:null,
 touchActor:{action:id=>{ran.push(id);return true},setCarrying:v=>ran.push(v)}};
vm.runInNewContext(
 cut('const propTiers=', 'const ROM_DROP_SPEC=')+
 cut(' function interactProp(', ' function addPropBreak('),prop);
assert(prop.interactProp());
assert.equal(map.propRemoved(example.rec),false,'Keep collision until hands make contact');
prop.propCue('prop.lift');
assert.equal(map.propRemoved(example.rec),true,'Remove that original bush and its exact collision at pickup');
assert.equal(prop.propHeld.rec,example.rec);
assert(prop.interactProp());
prop.propCue('prop.throw');
assert.equal(prop.propHeld,null);
assert.equal(prop.propFlight.o.rec,example.rec);
assert.deepEqual(ran,['propLift','drop',true,'propThrow',false]);
assert.match(html,/A targeted press never falls through/);
assert.match(html,/current\.call\(\)/);
assert.match(html,/\(handset&&cameraMode==='third'\)/);
console.log({introGates:true,choice:['open','lift','throw','roll'],flyReturnsToLink:true,reachableNearbyBushes:reachable});
