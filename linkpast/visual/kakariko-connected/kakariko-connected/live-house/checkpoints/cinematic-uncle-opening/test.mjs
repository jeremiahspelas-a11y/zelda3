import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const site=process.argv[2]??'dist/connected-village',
 html=readFileSync(site+'/index.html','utf8'),bytes=new Uint8Array(readFileSync(site+'/world/light-field.bin'));
const ref=JSON.parse(readFileSync(site+'/world/link-home-story-reference.json','utf8'));
function cut(a,b){const i=html.indexOf(a),j=html.indexOf(b,i+a.length);assert(i>=0&&j>i,a);return html.slice(i,j);}
for(const m of html.matchAll(/<script(?: type="([^"]*)")?[^>]*>([\s\S]*?)<\/script>/g))if(m[1]!=='importmap')new vm.Script(m[2]);
const g=vm.runInNewContext(cut('const ROM_PROP=','const APPROVED_OAK_PROFILE=')+cut('const WIDE_LIGHT=','const conn=(()=>{')+`
 const world=makeWideLight(WIDE_LIGHT,bytes,()=>null,'radial',ROM_PROP);
 const home=makeCottageShells(SPRITE_BUILDINGS,COTTAGE_ROM,world.height).limits.find(p=>p.model.id==='link-home');
 const plan=linkHomePlan(home),layout=linkOpeningLayout(home,plan),marks=linkHomeStage(home,plan,layout);
 const opening=makeStormOpening(ref,layout);
 ({home,plan,layout,marks,opening,openingStagePose,stormUnclePath,openingStageCamera,orientOpeningShot,linkHomeFloorBlocked,linkHomeFurniture,PREP_MS,ESTABLISH_MS,times:typeof openingGearTimes==='undefined'?{rise:860,sword:2940,shield:3940}:openingGearTimes})
 `,{bytes,ref,URLSearchParams,location:{search:''}});
const {home,plan,layout,marks,opening,PREP_MS,ESTABLISH_MS,times}=g;
const pose=t=>g.openingStagePose(marks,home,t);
assert.equal(pose(0).stage.seated,1);assert(!pose(0).stage.sword.taken&&!pose(0).stage.shield.taken);
assert.equal(pose(times.rise).stage.seated,0);
assert(!pose(times.sword-1).stage.sword.taken&&pose(times.sword).stage.sword.taken&&pose(times.sword).stage.sword.reach===1);
assert(!pose(times.shield-1).stage.shield.taken&&pose(times.shield).stage.shield.taken&&pose(times.shield).stage.shield.reach===1);
assert.equal(pose(PREP_MS).x,marks.talk.x);
assert.equal(pose(PREP_MS).z,marks.talk.z);
assert(pose(PREP_MS).stage.sword.taken&&pose(PREP_MS).stage.shield.taken);
const start=g.openingStageCamera(marks,home,layout,'begin',0,0,null,pose(0),false);
const end=g.openingStageCamera(marks,home,layout,'establish',ESTABLISH_MS,ESTABLISH_MS,null,pose(0),false);
assert(start.eye[1]-end.eye[1]>.6&&Math.hypot(start.eye[0]-end.eye[0],start.eye[2]-end.eye[2])>.4);
for(let t=times.rise>860?1510:1260;t<=PREP_MS;t+=13){
 const a=pose(t);
 assert(!g.linkHomeFloorBlocked(home,a.x,a.z,.105),'Uncle must walk around the original furniture: '+[t,a.x,a.z]);
}
// Roof limits use the same curved hip profile as the occupied house; not
// a flat, imaginary height. None of the lens marks see through plaster.
function roofAt(x,z){
 const w=home.x1-home.x0,d=home.front-home.back;
 const u=Math.max(0,Math.min(1,(x-home.x0)/(w*.17),(home.x1-x)/(w*.17),(z-home.back)/(d*.26),(home.front-z)/(d*.26)));
 const g=i=>.83*i/9+.17*(i/9)**2;let i=0;while(i<8&&g(i+1)<u)i++;
 const r=j=>1.53*Math.sin(j/9*Math.PI*.48);
 return home.y+1.90+r(i)+(r(i+1)-r(i))*(u-g(i))/(g(i+1)-g(i));
}
const camera=(stage,t,a)=>g.openingStageCamera(marks,home,layout,stage,t,t,null,a,false);
let checked=0;
for(const [stage,time] of [['begin',1],['establish',ESTABLISH_MS],['zelda',1200],['wake',1200],['prepare',PREP_MS],['uncle',1000],['departure',4800],['ready',300],['getup',740]]){
 for(let t=0;t<time;t+=61){
  const a=stage==='departure'?g.stormUnclePath(pose(PREP_MS),home,t):pose(t);
  const s=camera(stage,t,a),[x,y,z]=s.eye;
  assert(x>plan.L&&x<plan.R&&z>plan.N&&z<plan.F&&y<roofAt(x,z)-.045,'camera below roof: '+[stage,t,x,y,z,roofAt(x,z)]);
  assert(Object.values(g.orientOpeningShot(s).eye).every(Number.isFinite));checked++;
 }
}
let t=10;assert.equal(opening.stage,'begin');opening.advance(t);
assert.equal(opening.frame(t+ESTABLISH_MS-1).speaker,'');
assert.equal(opening.frame(t+ESTABLISH_MS).speaker,'Zelda'); t+=ESTABLISH_MS;
let seen=[];
for(let n=0;n<260&&opening.active;n++){
 const f=opening.frame(t+=125);
 if(seen.at(-1)!==f.stage)seen.push(f.stage);
 if(f.label)opening.advance(t);
}
assert(!opening.active);
for(const key of ['zelda','wake','prepare','uncle','departure','ready','getup','play'])assert(seen.includes(key),seen);
assert(seen.indexOf('prepare')<seen.indexOf('uncle'));
opening.rewind(t);assert.equal(opening.stage,'establish');
assert.equal(opening.frame(t+100).speaker,'');
const furniture=g.linkHomeFurniture(home);
assert(furniture.parts.some(p=>p.kind==='stool'&&p.count>90),'actual backed chair emitted');
assert.match(html,/globalThis.startOpeningAudio\?\.\(e\);/);
assert.match(html,/rainAudibleAt&&t-rainAudibleAt>=650/);
assert.match(html,/manualFilmAt&&t-manualFilmAt>=1450/);
assert.match(html,/if\(openingReplay\)replaySave=v;else globalThis.localStorage/);
console.log({cameraSamples:checked,overheadToOblique:true,stagedWallGear:true,clearPrepRoute:true,seen,rewind:true,isolatedReplay:true});
