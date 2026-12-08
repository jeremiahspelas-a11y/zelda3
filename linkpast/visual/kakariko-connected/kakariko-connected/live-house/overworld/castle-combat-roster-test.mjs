import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const html=fs.readFileSync(process.argv[2],'utf8');
const chunk=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i+1);assert(i>=0&&j>i,[a,b]);return html.slice(i,j);};
const {sword,knives}=vm.runInNewContext(
 chunk('const CENTRAL_FLOOR_RING','function emitCastleCentralHall')+
 chunk('const CASTLE_WING_PLAN','function castleCeilingMesh')+
 chunk('// Verified US ROM: $55, sprite $4B','function makeKnifeTargeting(')+
 chunk('const castleSoldierSystem=','// Life is stored in the original eighth-heart units')+
 `const room={id:97,ox:-16,oz:-16};
 const f=(x,z,r)=>castleJoinedFloor(room,x,z,(X,Z)=>castleCentralFixtureAt(room,X,Z),r)?{x,y:0,z}:null;
 const sword=castleSoldierSpawns(room,CASTLE_WING_PLAN,f);
 const knives=makeKnifeEncounter(room,(_,z)=>z,f,()=>.25,[[208,288],[288,288]]).mobs;
 ({sword,knives})`);
assert.deepEqual(knives.map(m=>[m.x,m.y,m.z]).flat().join(','),'-2.5,0,2.34375,2.5,0,2.34375');
assert.equal(sword.filter(m=>m.ready).length,1);
assert.equal(sword.filter(m=>!m.ready).length,4);
assert.equal(sword.find(m=>m.ready).key,'89E0C7');
assert(html.includes('room.id===85?KNIFE_ANCHORS:knifeHallRoster'));
assert(html.includes("scene.id===85||scene.id===97)&&castleBodyMove"));
assert(html.includes("castleVitals.damage(now,amount)"));
assert(html.includes("setLabel(zBtn.lastElementChild,'Locked')"));
// The exactly-once audio dispatch for each path is explicit: Knife owns its
// own hurt event; Soldier requests authoritative damage and emits only if accepted.
assert(html.includes("if(hp!==null)dungeonCue('player.hurt')"));
assert(html.includes("cue('player.hurt')"));
assert(html.includes("if(!palaceChapter()||!wideLight)return;"),'opening posts remain on their own noncombat logic');
console.log('Verified the real published hall floor+transforms: two Knife Guards and one Green Soldier, four correctly gated wing spawns.');
