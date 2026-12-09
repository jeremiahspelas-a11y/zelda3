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


const aim=runInNewContext(cut('const guardBound=',"const SHIELD_BLOCKED='shield-blocked';")+'\nguardControls');
const neutral={yaw:0,pitch:0};
const initial={x:0,z:0,cameraYaw:Math.PI,bodyYaw:0,locked:false,phase:'guarding',dt:1/60};
function hold(desire,n=55) {let prev=neutral;for(let i=0;i<n;i++)prev=aim(prev,{...initial,...desire});return prev;}
assert.equal(hold({}).pace,0);
const side=hold({x:-1});assert(side.yaw>.68);assert.equal(side.pace,0);
assert(hold({z:-1}).pitch<-.33);
assert(hold({z:1}).pitch>.57);
assert(hold({x:1,locked:true}).pace>1);assert.equal(hold({x:1,locked:true}).yaw,0);
assert(hold({z:1,locked:true}).pace<hold({z:-1,locked:true}).pace);
assert.equal(hold({x:1,locked:true,phase:'impact'}).pace,0);
assert.equal(hold({x:1,locked:true,phase:'raise'}).pace,0);
assert.equal(hold({x:1,locked:true,phase:'lower'}).pace,0);
assert.equal(hold({z:.1,locked:true}).pace,0);
assert.equal(rules.shieldContact(p,side.yaw,{x:.6,y:0,z:.05},'guarding'),'block');
assert.equal(rules.shieldContact(p,side.yaw,{x:0,y:0,z:-.6},'guarding'),'flanked');
assert.match(js,/const guard=conn.guardDrive/);
assert.match(js,/guard===null\?conn.rollStep/);
assert.match(js,/guard===0\|\|!/);
assert.match(js,/linkYaw\+guardAim.yaw/);
console.log('Free stick aim and locked guard steps use different inputs and match the block direction.');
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
const {makeCastleDuels,DUEL_STYLE,duelDodgeInput,makeDodge,dodgeMotion,dodgeProtected,dodgeLift,duelGuardParry,duelWalk}=await import(new URL('duel-rules.mjs',url));
let mesh;
const gl=new Proxy({getAttribLocation:()=>0,createTexture:()=>({}),bufferData(_t,values){mesh=values.slice();}},{get:(t,p)=>t[p]??(()=>{})});
const model=await importYoungLink(gl,{},[],()=>{},1.55);
assert.equal(model.stats.bones,21);
let t=1;const cues=[];
function draw(n=1,opts={}){
 let f;for(let i=0;i<n;i++){
  f=model.draw(t+=.02,{x:0,y:0,z:0,yaw:0,moving:false,running:false,drop:false,onEvent:e=>cues.push(e),...opts});
  assert(mesh?.every(Number.isFinite));assert.equal(f.floor,0);
 }
 return f;
}
assert.equal(draw().shieldPlacement,'back');
assert.equal(model.guard(true),true);assert.equal(model.guardReady,false);
assert.match(draw().clip,/normal_defense_free$/);
assert.match(draw(14).clip,/normal_defense_wait$/);assert.equal(model.guardReady,true);
const ready=model.shieldPoint;
assert(ready.z>.26 && model.shieldFacing.z>.86,'Shield is forward with blade sheathed');
assert(ready?.y>.25&&ready.y<1.60);
assert.equal(model.block(),true);assert.match(draw().clip,/normal_defense_hit$/);
assert.equal(model.guardPhase,'impact');assert.equal(model.guard(false),true);
assert.equal(model.guardPhase,'recover');assert.equal(model.guardReady,false);
assert.match(draw(2).clip,/normal_defense_hit$/);
draw(15);assert.equal(model.guardPhase,'lower');assert.match(draw().clip,/normal_defense_end_free$/);
assert.equal(draw(15).shieldPlacement,'back');assert.equal(model.guardPlanted,false);
assert(model.action('draw'));draw(90);
assert.equal(model.swordDrawn,true);
assert(model.guard(true));assert.match(draw().clip,/normal_defense$/);
assert.match(draw(14).clip,/normal_defense_wait$/);
assert(model.shieldPoint.z>.25 && model.shieldFacing.z>.86,'Shield is forward with blade drawn');
assert(model.block());
assert.match(draw().clip,/normal_defense_hit$/);
assert(draw().shieldPlacement==='hand'&&model.shieldPoint?.y>.25);
assert.match(draw(32).clip,/normal_defense_wait$/);
const center={...model.shieldFacing};
draw(9,{guardAim:{yaw:.59,pitch:-.24,locked:false}});
assert(model.shieldFacing.x>center.x+.4,'Aimed rig physically turns its shield');
assert(model.shieldFacing.y>center.y+.13,'Shield physically tilts up');
assert(model.shieldFacing.z>.54,'Shield still presents its face when aiming');
draw(9,{guardAim:{yaw:-.59,pitch:.24,locked:false}});
assert(model.shieldFacing.x<center.x-.4 && model.shieldFacing.y<center.y-.13);
const locked=draw(11,{guardAim:{yaw:0,pitch:0,locked:true}});
assert.match(locked.clip,/anchor_waitR_defense_wait$/);
assert(model.shieldFacing.z>.67 && model.shieldPoint.z>.23);
let stepX=0;
const before=mesh.slice();
for(let i=0;i<30;i++)draw(1,{x:stepX+=.022,moving:true,guardAim:{yaw:0,pitch:0,locked:true}});
const walk=mesh;
assert(walk.some((v,i)=>i%12===1&&Math.abs(v-before[i])>.05),'Leg pose changes with actual accepted strafe distance');
assert(model.shieldFacing.z>.69);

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
 castleDodge:null,allowed:()=>true,storyGearReady:()=>true,touchActor:{guard(v){pressed.push(v);return true;}},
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
  walker:p,linkYaw:0,guardAim:{yaw:0},touchActor:{guardPhase:'guarding',hurt(){plays.push('hurt');}},
  shieldImpact:()=>plays.push('clash'),
  castleVitals:{damage:(time,amount)=>{spend.push([time,amount]);return 20;}},lightSave:{get:()=>({error:'test store off'})},
  castleDodge:null,knifeRecoil:null,shieldFeedback:null,rollingUntil:0,dirty:false,dungeonPendingPot:null,
  cancelGuardInputs(){},cancelSwordInput(){},cancelProp(){},msg(){},knifeHudSync(){}
});
assert.equal(scripted(4,{x:0,y:0,z:.59},250),'shield-blocked');assert.deepEqual(spend,[]);
assert.equal(scripted(4,{x:0,y:0,z:-.59},251),20);assert.deepEqual(spend,[[251,4]]);
assert.deepEqual(plays,['clash','hurt']);
console.log('Actual Castle damage adapter preserves hearts for a front block and deducts half a heart for a rear strike.');

// Directly compare one second of real fixed-step gameplay with source subpixels.
const remote={x:35,y:0,z:0};const noop=()=>{};
for(const [quick,raw] of [[false,12],[true,18]]){
 const encounter=knife(room,(_,z)=>z,floor,()=>.1,[[8,8]]);
 const mob=encounter.mobs[0];Object.assign(mob,{phase:'walk',quick,dir:0,frames:100});
 const start=mob.x;encounter.tick(0,remote,noop,noop);
 for(let i=1;i<=60;i++)encounter.tick(i*1000/60,remote,noop,noop);
 assert(Math.abs((mob.x-start)-raw/256*60)<1e-6);
}
for(const [phase,raw] of [['patrol',8],['chase',16]]){
 const a=makeCastleSoldiers([{ready:true,id:0x42,x:0,y:0,z:0,dir:0,index:0}],{floor,random:()=>.1});
 const m=a.mobs[0];Object.assign(m,{phase,dir:0,timer:250,cry:true});
 a.tick(0,remote,{});
 for(let i=1;i<=60;i++)a.tick(i*1000/60,remote,{});
 assert(Math.abs(m.x-raw/256*60)<1e-6);
}
for(const asset of ['castle-knife-guard/knife-guard-actor.js','castle-soldier/actor.mjs']){
 const {makeKnifeMotionDirector}=await import(new URL(asset,url));
 const getPose=makeKnifeMotionDirector({Walking:1.2,Running:.88});
 const g=(t,x,z,mode)=>getPose(t,{index:0,x,z,motion:mode});
 g(1,0,0,'patrol');
 const a=g(1.05,.08,0,'patrol').clips[0].time;
 const b=g(1.1,.08,0,'patrol').clips[0].time;
 assert.equal(a,b);assert(a>.06&&a<.08);
 g(1.15,.08,0,'rush');
 const c=g(1.23,.31,0,'rush').clips.find(x=>x.name==='Running').time;
 assert(c>.09&&c<.12);
}
console.log('Native one-second patrol/charge speeds preserved; both motion directors stop advancing gait when blocked.');

const [dagger,soldier]=await Promise.all([
 (await import(new URL('castle-knife-guard/knife-guard-actor.js',url))).importPalaceGuard(gl,{},[],()=>{}),
 (await import(new URL('castle-soldier/actor.mjs',url))).importSoldier(gl,{},[],()=>{},'green-soldier'),
]);
for(const a of [dagger,soldier]){
 assert.equal(a.attackPath.length,13);
 assert(a.attackPath.flat().every(Number.isFinite));
 assert(Math.hypot(...a.attackPath[3].map((x,i)=>x-a.attackPath[9][i]))>.25);
 a.draw(1,{x:0,y:0,z:0,yaw:0,index:0,motion:'stance',duel:{time:.45}});
 a.draw(1.12,{x:0,y:0,z:0,yaw:0,index:0,motion:'stance',duel:{time:1.064}});
 assert(mesh.every(Number.isFinite));
}
function encounter(a,variant,act,options={}){
 const d=makeCastleDuels(),m={x:0,y:0,z:0,yaw:0,index:1,hp:4,variant};
 const secondary={...m,x:.6,z:.3,index:2};
 const style=DUEL_STYLE[variant?'sword':'knife'],marks=[],hits=[];
 for(let t=0;t<=style.wind+style.active+style.rest+150;t+=10){
  const player=act(t,style);
  const before=d.current;
  d.step(t,player,options.crowd?[m,secondary]:[m],{
   clear:(_,q)=>q.wall!==true&&(!options.wallFrom||t<options.wallFrom),
   path:()=>a.attackPath,notice:(e,actor)=>marks.push([t,e,actor.index]),
   hit:(_,at)=>{hits.push(at);return options.result?.(at,style)??20;},
  });
  if(before===m&&d.current===m)assert(!secondary.duel,'One guard attacks at a time');
 }
 return {d,m,marks,hits};
}
for(const [a,variant,reach] of [[dagger,undefined,.67],[soldier,'green-soldier',.87]]){
 const wait=()=>({x:0,y:0,z:reach});
 const result=encounter(a,variant,wait,{crowd:true});
 assert.equal(result.hits.length,1,JSON.stringify(result.marks));
 assert(result.hits[0]>=DUEL_STYLE[variant?'sword':'knife'].wind);
 assert.equal(result.marks[0][1],'tell');
 assert(result.marks.some(e=>e[1]==='hit'));
 const miss=encounter(a,variant,(t,s)=>({x:t<s.wind*.8?0:1.6,y:0,z:reach}));
 assert.equal(miss.hits.length,0);assert(miss.marks.some(e=>e[1]==='miss'));
 assert.equal(encounter(a,variant,wait,{wallFrom:320}).hits.length,0);
 assert.equal(encounter(a,variant,(t,s)=>({...wait(),y:t>=s.wind?.85:0})).hits.length,0);
 const dodge=encounter(a,variant,wait,{result:(t,s)=>dodgeProtected(makeDodge('dodgeRight',s.wind-55,0,520),t)?'dodge':20});
 assert(dodge.marks.some(e=>e[1]==='dodged'));
 const early=encounter(a,variant,wait,{result:(t,s)=>dodgeProtected(makeDodge('dodgeRight',s.wind-260,0,520),t)?'dodge':20});
 assert(early.marks.some(e=>e[1]==='hit'));
 const late=encounter(a,variant,wait,{result:(t,s)=>dodgeProtected(makeDodge('dodgeRight',s.wind+130,0,520),t)?'dodge':20});
 assert(late.marks.some(e=>e[1]==='hit'));
 const guard=encounter(a,variant,wait,{result:()=>'shield-blocked'});
 assert(guard.marks.some(e=>e[1]==='blocked'));assert.equal(guard.hits.length,1);
}
assert.equal(duelDodgeInput(-1,0,0),'dodgeLeft');
assert.equal(duelDodgeInput(1,0,0),'dodgeRight');
assert.equal(duelDodgeInput(0,-1,0),'dodgeBack');
assert.equal(duelDodgeInput(0,1,0),null);
assert.equal(duelDodgeInput(.1,.1,0),null);
const dodge=makeDodge('dodgeLeft',1000,0,520);
let traveled=0;
for(let t=1000;t<1500;t+=17)traveled+=dodgeMotion(dodge,t).dx;
assert(Math.abs(traveled+1.22)<1e-8);assert.equal(dodgeLift(dodge,1120),.22);
const ward={x:0,y:0,z:0,yaw:0,duelAware:true,shieldBrace:1}, inFront={x:0,y:0,z:1};
assert(duelGuardParry(ward,inFront,{key:'slashRight'}));
assert(!duelGuardParry({...ward,shieldBrace:0},inFront,{key:'slashRight'}));
assert(!duelGuardParry(ward,{x:0,y:0,z:-1},{key:'slashRight'}));
assert(!duelGuardParry({...ward,duel:{stage:'recover'}},inFront,{key:'slashRight'}));
assert(!duelGuardParry(ward,inFront,{key:'jumpCut'}));
for(const [key,regex] of [['dodgeLeft',/Lside_jump$/],['dodgeRight',/Rside_jump$/],['dodgeBack',/backturn_jump$/]]){
 model.cancelAction();
 assert(model.action(key)>.47);
 assert.match(draw().clip,regex);
 assert.match(draw(key==='dodgeBack'?31:15).clip,/_jump_end$/);
 draw(30);
}
assert.match(js,/knifeState.tick\(now,walker,null,dungeonCue,true(?:,dungeonGuardCue)?\)/);
assert.match(js,/staged:true\}\)/);
assert.match(js,/rollStep\(now,dt\)/);
assert.match(js,/rol.+houseAssist\|\|cameraMotion/);
assert.match(js,/if\(evasion\)\{startCastleDodge\(evasion\);return;\}/);
assert.match(js,/guard-feedback/);
assert.match(js,/function drawKnifeGuardEncounter/);
assert.match(js,/let next=m.dodge\?duelWalk\(conn.walk/);
const stopped=duelWalk((q,dx,dz)=>q.x+dx>=.31?{...q,reason:'wall'}:{x:q.x+dx,z:q.z+dz},{x:0,z:0},1.22,0);
assert(stopped.reason==='wall'&&stopped.x<.31);
assert.match(js,/if\(dodgeProtected\(castleDodge,at\)\)/);
console.log('Genuine rig blade paths, 1 attack at a time, telegraph and recovery, short successful dodge window, early/late failures, geometry/LOS whiffs, counter windows, and all three Ocarina evade clips passed.');
