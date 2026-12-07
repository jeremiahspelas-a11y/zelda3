import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const path=new URL('./sword-catalog.js',import.meta.url);
const script=fs.readFileSync(path,'utf8');
const {catalog,intent,chain,profile,hit,hold}=vm.runInNewContext(script+
 '\n({catalog:SWORD_CATALOG,intent:swordIntent,chain:swordChain,profile:swordHitSpec,hit:swordArcHits,hold:SWORD_CHARGE_MS})');
assert.equal(Object.keys(catalog).length,10);
assert.equal(new Set(Object.values(catalog).map(row=>row[0])).size,10);
assert.equal(hold,800);
assert.equal(intent(0,0,0,false).key,'slashRight');
assert.equal(intent(0,0,0,true).key,'overhead');
assert.equal(intent(0,1,0,false).key,'overhead');
assert.equal(intent(0,1,0,true).key,'thrust');
assert.equal(intent(-1,0,0,false).key,'slashLeft');
assert.equal(intent(1,0,0,false).key,'slashRight');
assert.equal(intent(0,1,Math.PI/2,true).key,'slashLeft');
assert.equal(chain(intent(0,0,0,false),'slashRight',300),'slashLeft');
assert.equal(chain(intent(0,0,0,false),'slashLeft',400),'leftFinish');
assert.equal(chain(intent(0,1,0,true),'thrust',400),'thrustFinish');
assert.equal(chain(intent(0,0,0,false),'slashRight',900),'slashRight');
const p={x:0,y:0,z:0};
assert(hit(p,0,{x:0,y:0,z:1.6},profile('thrust')));
assert(!hit(p,0,{x:1.0,y:0,z:.6},profile('thrust')));
assert(hit(p,0,{x:1.0,y:0,z:.6},profile('slashRight')));
assert(!hit(p,0,{x:0,y:0,z:-1},profile('slashRight')));
assert(hit(p,0,{x:0,y:0,z:-1},profile('spinCut')));
assert(!hit(p,0,{x:0,y:1,z:-1},profile('spinCut')));
const input=fs.readFileSync(new URL('./sword-input.js',import.meta.url),'utf8');
const state={now:1000,actions:[],guardPointer:null,walker:{x:0,y:0,z:0},yaw:Math.PI,linkYaw:0,joy:{x:0,z:0},
 cameraKeys:new Set(),allowed:()=>true,rollingUntil:0,propPending:null,propHeld:null,
 performance:{now:()=>state.now},dirty:false,cameraMotion:(x,z,a)=>({dx:x*Math.cos(a)+z*Math.sin(a),dz:-x*Math.sin(a)+z*Math.cos(a)}),msg(){},
 touchActor:{swordDrawn:true,swordBusy:false,action(k){if(this.swordBusy)return false;this.swordBusy=true;state.actions.push(k);return 1;},
  chargeSword(){if(this.swordBusy)return false;this.swordBusy=true;state.actions.push('charge');return true;},
  finishCharge(on){this.swordBusy=false;state.actions.push(on?'spin':'abort');return 1;}}};
const fake=vm.runInNewContext(script+input+ '\n({down:swordDown,up:swordRelease,tick:swordUpdate,cancel:cancelSwordInput})',state);
fake.down();state.now+=100;fake.up(true);assert.deepEqual(state.actions,['slashRight']);
fake.down();fake.up(true);assert.deepEqual(state.actions,['slashRight']);
state.now+=130;state.touchActor.swordBusy=false;fake.tick(state.now);assert.deepEqual(state.actions,['slashRight','slashLeft']);
state.now+=1100;state.touchActor.swordBusy=false;fake.down();
state.now+=600;state.touchActor.swordBusy=false;fake.tick(state.now);
state.now+=799;fake.up(true);assert.deepEqual(state.actions.slice(-3),['slashRight','charge','abort']);
state.now+=1000;fake.down();state.now+=600;state.touchActor.swordBusy=false;fake.tick(state.now);
state.now+=800;fake.up(true);assert.deepEqual(state.actions.slice(-3),['slashRight','charge','spin']);
const html=fs.readFileSync(process.argv[2]??'kakariko-reference/private-site/dist/connected-village/index.html','utf8');
for(const m of html.matchAll(/<script(?: type="([^"]*)")?[^>]*>([\s\S]*?)<\/script>/g)){
 if(m[1]!=='importmap')new vm.Script(m[2]);
}
assert(html.includes("swordRelease(type==='pointerup')")&&html.includes("function linkEvent(event,profile=null)"));
assert(html.includes('for(const id of owners)invalidatePropOwner(id)'));
console.log('10 distinct sword choices, direction and focus, queued follow-ups, 48-tick charge, release/cancel and blade contact coverage passed.');
