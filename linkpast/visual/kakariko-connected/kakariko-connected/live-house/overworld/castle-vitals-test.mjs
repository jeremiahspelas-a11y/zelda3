import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const filename=process.argv[2];
const raw=filename?fs.readFileSync(filename,'utf8'):fs.readFileSync(new URL('./castle-vitals.js',import.meta.url),'utf8');
const stage=filename?raw.slice(raw.indexOf('// Life is stored in the original eighth-heart units'),raw.indexOf('// Every enemy group shares',raw.indexOf('// Life is stored in the original eighth-heart units'))):raw;
const api=vm.runInNewContext(stage+'\n;({makeCastleVitals,maxLifeUnits,applyCastleHeartPickup})');
const hp=api.makeCastleVitals(),start={rupees:60,fighterKit:true,chests:{85:true}};
assert.equal(hp.hp,24);assert.equal(hp.max,24);hp.sync(start);
assert.equal(hp.damage(1000,4),20);assert.equal(hp.damage(1000,4),null,'one player cooldown across groups');
assert.equal(hp.damage(1960,4),null);
assert.equal(hp.damage(1967,4),16);
hp.sync({...start,maxLife8:40,life8:32});assert.equal(hp.max,40);
assert.deepEqual(Array.from(hp.segments()),[8,8,8,8,0]);
assert.equal(api.applyCastleHeartPickup({maxLife8:40,life8:24},8),32,'pickup heals above previous three-heart cap');
assert.equal(api.applyCastleHeartPickup({maxLife8:40,life8:39},56),40);
assert.equal(hp.damage(3000,80),0);assert(hp.defeated);
const save=hp.floorSave(start);assert.equal(save.life8,4);assert.equal(save.maxLife8,40);assert(save.fighterKit);assert.equal(save.rupees,60);
hp.sync(save);assert.equal(hp.hp,0,'writing a resumable checkpoint cannot revive a defeated live player');
assert.equal(hp.damage(30000,4),null);assert.equal(hp.retry(30100),40);assert.equal(hp.damage(30101,4),null);
assert.equal(hp.damage(31300,4),36);assert.equal(hp.refilled(start).life8,40);
assert.equal(api.maxLifeUnits({maxLife8:177}),160);
if(filename){
 for(const m of raw.matchAll(/<script(?: type="([^"]*)")?[^>]*>([\s\S]*?)<\/script>/g))if(m[1]!=='importmap')new vm.Script(m[2]);
 assert(raw.includes('castleVitals.sync(d)')&&raw.includes('knifeHallRoster')&&raw.includes('const allies=knifeAllMobs()'));
}
console.log('Shared half-heart health, cross-guard cooldown, continued saves, expanded hearts, native healing, defeat and inventory-safe retry all verified.');
