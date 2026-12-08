import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { registerHooks } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Script,runInNewContext } from 'node:vm';
const dir=resolve(process.argv[2]||'dist/connected-village')+'/';
const html=readFileSync(dir+'index.html','utf8');
const js=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(s=>s.includes('function shieldContact'));
new Script(js);
const cut=(a,b)=>js.slice(js.indexOf(a),js.indexOf(b,js.indexOf(a)));
const rules=runInNewContext(cut("const SHIELD_BLOCKED='shield-blocked';","// Every enemy group shares the same HUD and cooldown.")+'\n({shieldContact,SHIELD_BLOCKED})');
const p={x:0,y:0,z:0};
for(const phase of ['guarding','impact']){
 assert.equal(rules.shieldContact(p,0,{x:0,y:0,z:.74},phase),'block');
 assert.equal(rules.shieldContact(p,Math.PI/2,{x:.55,y:0,z:0},phase),'block');
 assert.equal(rules.shieldContact(p,0,{x:.6,y:0,z:.05},phase),'flanked');
 assert.equal(rules.shieldContact(p,0,{x:0,y:0,z:-.7},phase),'flanked');
 assert.equal(rules.shieldContact(p,0,{x:0,y:.5,z:.55},phase),'hit');
 assert.equal(rules.shieldContact({...p,drop:true},0,{x:0,y:0,z:.55},phase),'hit');
}
for(const phase of ['raise','lower','recover','off',undefined])
 assert.equal(rules.shieldContact(p,0,{x:0,y:0,z:.74},phase),'hit');
assert.match(js,/if\(Number.isFinite\(hp\)\)dungeonCue\('player.hurt'\)/);
assert.match(js,/if\(shield==='block'\)\{shieldImpact\(now\);return SHIELD_BLOCKED;\}/);
assert.match(js,/if\(walker.drop\|\|touchActor\?\.guardPlanted\|\|rollingUntil/);
assert.match(js,/if\(e.code==='KeyC'&&guardKey\)\{guardKey=false;releaseGuardIfIdle\(\);\}/);

// Actual fixed-step Knife and Soldier logic: a shield block is not hurt,
// is not repeated per frame, and does not create global flank invulnerability.
const selectSource=js.slice(js.indexOf('const KNIFE_DIR'),js.indexOf('function makeKnifeTargeting'));
const knife=runInNewContext(selectSource+'\nmakeKnifeEncounter;');
const floor=(x,z)=>({x,y:0,z});
const room={ox:0,oz:0};
const k=knife(room,(_,z)=>z,floor,()=>.1,[[8,8]]);
const kMob=k.mobs[0];
Object.assign(kMob,{x:0,y:0,z:.61,phase:'idle',frames:100,head:0});
let attempted=0,hurt=0;
k.tick(1,p,()=>{throw Error('initialization');},()=>{});
for(let i=1;i<20;i++)k.tick(i*17,p,()=>{attempted++;return 'shield-blocked';},()=>{hurt++;});
assert.equal(attempted,1);assert.equal(hurt,0);assert.equal(k.verdict,'blocked');
for(let i=20;i<=28;i++)k.tick(i*17,p,()=>20,()=>{hurt++;});
assert.equal(hurt,1);assert.equal(k.verdict,'hurt');

const {makeCastleSoldiers}=await import(pathToFileURL(dir+'castle-soldier/engine.mjs'));
const army=makeCastleSoldiers([
 {ready:true,variant:'green-soldier',x:0,y:0,z:.56,dir:3,index:0},
 {ready:true,variant:'green-soldier',x:0,y:0,z:-.56,dir:2,index:1}
],{floor,random:()=>.3});
assert.equal(army.mobs.length,2);
const events=[];
for(let i=0;i<12;i++)army.tick(i*17,p,{active:true,damage:(_,m)=>{events.push(Math.sign(m.z));return m.z>0?'shield-blocked':20;}});
assert.deepEqual(events,[1,-1]);
console.log('Shield angles, off-floor/airborne rejection, fixed-step contact cadence and valid simultaneous flank hit verified.');

// Genuine GLB with actual clip samplers and skinned vertex buffers. Only
// texture decode and GL submission are doubled; no synthetic animation fixture.
const url=pathToFileURL(dir);
const three=new URL('young/vendor/three.module.min.js',url).href;
registerHooks({resolve:(s,c,next)=>s==='three'?{url:three,shortCircuit:true}:next(s,c)});
const net=globalThis.fetch;
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:64,height:64});
globalThis.ProgressEvent=class{constructor(type,p){Object.assign(this,p);this.type=type;}};
globalThis.fetch=async(input,...extra)=>{
 const file=new URL(input?.url??input);
 if(file.protocol!=='file:')return net(input,...extra);
 const b=await readFile(file);return new Response(b,{headers:{'Content-Length':String(b.length)}});
};
const {importYoungLink}=await import(new URL('young/actor.js',url));
let mesh;
const gl=new Proxy({getAttribLocation:()=>0,createTexture:()=>({}),bufferData(_t,values){mesh=values.slice();}},{get:(t,p)=>t[p]??(()=>{})});
const model=await importYoungLink(gl,{},[],()=>{},1.55);
assert.equal(model.stats.bones,21);
let t=1;const cues=[];
function draw(n=1){
 let f;for(let i=0;i<n;i++){
  f=model.draw(t+=.02,{x:0,y:0,z:0,yaw:0,moving:false,running:false,drop:false,onEvent:e=>cues.push(e)});
  assert(mesh?.every(Number.isFinite));assert.equal(f.floor,0);
 }
 return f;
}
assert.equal(draw().shieldPlacement,'back');
assert.equal(model.guard(true),true);assert.equal(model.guardReady,false);
assert.match(draw().clip,/normal_defense_free$/);
assert.match(draw(14).clip,/normal_defense_wait_free$/);assert.equal(model.guardReady,true);
const ready=model.shieldPoint;
assert(ready?.y>.25&&ready.y<1.60);
assert.equal(model.block(),true);assert.match(draw().clip,/normal_defense_hit$/);
assert.equal(model.guardPhase,'impact');assert.equal(model.guard(false),true);
assert.equal(model.guardPhase,'recover');assert.equal(model.guardReady,false);
assert.match(draw(2).clip,/normal_defense_hit$/);
draw(15);assert.equal(model.guardPhase,'lower');assert.match(draw().clip,/normal_defense_end_free$/);
assert.equal(draw(15).shieldPlacement,'back');assert.equal(model.guardPlanted,false);
assert(model.action('draw'));draw(90);
assert.equal(model.swordDrawn,true);
assert(model.guard(true));assert.match(draw().clip,/fighter_defense_long$/);
assert.match(draw(14).clip,/fighter_defense_long_wait$/);assert(model.block());
assert.match(draw().clip,/fighter_defense_long_hit$/);
assert(draw().shieldPlacement==='hand'&&model.shieldPoint?.y>.25);
assert.match(draw(32).clip,/fighter_defense_long_wait$/);
model.hurt();assert.equal(model.guard(true),false);
assert.match(draw().clip,/fighter_damage_run$/);
assert.deepEqual(cues.filter(x=>x==='shield.raise'||x==='shield.lower'),['shield.raise','shield.lower','shield.raise']);
console.log('Actual Young Link rig: guard raise/hold/impact/lower, drawn and stowed sword, shield sockets, and hurt transitions verified.');

// Verify pointer and keyboard hold coexist; cancelling a view releases both.
// Evaluate the same controller functions with a lightweight actor/UI double.
const controls=cut(" let rollingUntil=0,rollStart=0,"," function cancelPad()");
const pressed=[],released=[];
const ctl=runInNewContext(controls+`
 ({press:turnGuardOn,pointer:(v)=>guardPointer=v,key:(v)=>guardKey=v,
   stop:stopGuard,idle:releaseGuardIfIdle,cancel:cancelGuardInputs,
   inputs:()=>[guardPointer,guardKey,keyboardGuardUntil]})
`,{
 allowed:()=>true,storyGearReady:()=>true,touchActor:{guard(v){pressed.push(v);return true;}},
 walker:{},dungeonCarrying:()=>false,dungeonPendingPot:null,propPending:null,swordJump:null,
 performance:{now:()=>2000},cancelSwordInput:()=>released.push('sword'),
 training:null,dirty:false,shieldFx:null,shieldFeedback:null
});
assert.equal(ctl.press(),true);ctl.pointer(12);ctl.key(true);ctl.stop();
assert.deepEqual(pressed,[true]);
ctl.key(false);ctl.idle();assert.deepEqual(pressed,[true,false]);
assert.equal(ctl.press(),true);ctl.pointer(9);ctl.key(true);ctl.cancel();
assert.deepEqual(Array.from(ctl.inputs()),[null,false,0]);assert.deepEqual(pressed,[true,false,true,false]);
assert.equal(released.length,2);
const hints=html.match(/"shield\.block":\{"file":"([^"]+)"/);
assert(hints);assert.equal(readFileSync(dir+'rom-audio/'+hints[1]).subarray(0,4).toString(),'OggS');
console.log('Hold/release arbitration and the original local shield sound verified.');
const spend=[],plays=[];
const scripted=runInNewContext(cut(' function knifeDamage(',' function guardWeaponTink(')+'\nknifeDamage',{
  shieldContact:rules.shieldContact,SHIELD_BLOCKED:rules.SHIELD_BLOCKED,
  walker:p,linkYaw:0,touchActor:{guardPhase:'guarding',hurt(){plays.push('hurt');}},
  shieldImpact:()=>plays.push('clash'),
  castleVitals:{damage:(time,amount)=>{spend.push([time,amount]);return 20;}},lightSave:{get:()=>({error:'test store off'})},
  knifeRecoil:null,shieldFeedback:null,rollingUntil:0,dirty:false,dungeonPendingPot:null,
  cancelGuardInputs(){},cancelSwordInput(){},cancelProp(){},msg(){},knifeHudSync(){}
});
assert.equal(scripted(4,{x:0,y:0,z:.59},250),'shield-blocked');assert.deepEqual(spend,[]);
assert.equal(scripted(4,{x:0,y:0,z:-.59},251),20);assert.deepEqual(spend,[[251,4]]);
assert.deepEqual(plays,['clash','hurt']);
console.log('Actual Castle damage adapter preserves hearts for a front block and deducts half a heart for a rear strike.');
