import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const s=fs.readFileSync(process.argv[2],'utf8');
const native=JSON.parse(s.match(/const SECRET_REVEAL_FX=(.*?);/)[1]);
assert.deepEqual([native['secret.revealed'].apuPort,native['secret.revealed'].command],[3,27]);
assert.match(s,/makeRomEffects\(audio,\{\.\.\.SECRET_REVEAL_FX,\.\.\.GAME_EFFECTS,/);
assert.match(s,/dungeonCue\('dungeon.chest'\)/);
assert.match(s,/dungeonCue\('dungeon.treasure.receipt',16\/60\)/);
assert.match(s,/dungeonCue\('dungeon.treasure.heartpiece'\)/);
const pick=(start,end)=>s.slice(s.indexOf(start),s.indexOf(end,s.indexOf(start)));
const events=[], removedCells=new Set(), others=new Set();
const context=vm.createContext({
 wideLight:{clearProp(rec){if(removedCells.has(rec[1]))return false;removedCells.add(rec[1]);return true;}},
 isPalaceBush:o=>o.rec[1]===42, dungeonCue:cue=>events.push(cue), invalidatePropOwner(){},removed:others,
});
const erase=vm.runInContext(pick(' function eraseProp(o,',' function propCue(')+'\neraseProp',context);
const raw=pick(' function propCue(',' function addPropBreak(');
assert.match(raw,/!eraseProp\(o,owners\)/); // actual sword branch shares the erase commit
assert.match(raw,/!eraseProp\(o\)\)return/); // actual lift branch shares it too
for(const mode of ['lift','cut']){
 removedCells.clear();events.length=0;
 const queue=mode==='cut'?new Set():null;
 assert.equal(erase({rec:['bush',42],screen:28},queue),true);
 assert.equal(erase({rec:['bush',42],screen:28},queue),false);
 assert.equal(erase({rec:['bush',43],screen:28},queue),true);
 assert.equal(erase({i:2},queue),true);
 assert.deepEqual(events,['secret.revealed']);
}
console.log('Native port/command, shared lift/cut transition, one chime per reveal, unrelated bushes and chest audio unchanged');
