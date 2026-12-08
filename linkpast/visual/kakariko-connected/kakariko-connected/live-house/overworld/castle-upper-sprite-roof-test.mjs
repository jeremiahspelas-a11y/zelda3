import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const runtime=vm.createContext({});
for(const file of ['castle-upper.js','castle-upper-sprite-roof.js'])vm.runInContext(fs.readFileSync(new URL(file,import.meta.url),'utf8'),runtime);
const meta={
 terrace:{height:1.92,landings:[{id:3,foot:[83, -27.25]},{id:5,foot:[109,-27.25]},{id:36,foot:[96,-24.25]}]},
 castleFootprints:{upper:[{id:3,front:[83,-28],mouth:[280,328,64]},{id:5,front:[109,-28],mouth:[696,744,64]},{id:36,front:[96,-25],mouth:[488,536,112]}]}
};
const prior=[{id:'rear-keep'},{id:'tower-crest'},{id:'tower-bridge',bounds:[90.90,101.1,-31.79,-27.57]}];
const next=runtime.fitCastleUpperSpriteRoof(prior,meta);
assert.equal(next.length,9);
assert.notEqual(next,prior);
for(const door of meta.castleFootprints.upper){
 const y=4.67,crown=next.find(p=>p.id==='native-crown-'+door.id);
 assert.equal(crown.base,y);
 assert.equal(crown.bounds[3],door.front[1]);
 assert.ok(door.front[0]>crown.bounds[0]&&door.front[0]<crown.bounds[1]);
 const u=runtime.makeCastleUpper(meta.terrace,meta.castleFootprints);
 assert.equal(u.blocked(door.front[0],door.front[1]-.09),false);
 assert.ok(u.blocked(door.front[0]+1.12,door.front[1]-.09));
}
assert.equal(prior[2].bounds[3],-27.57);
const shift=structuredClone(meta);shift.castleFootprints.upper[1].mouth[2]++;
assert.equal(runtime.fitCastleUpperSpriteRoof(prior,shift),prior);
assert.equal(runtime.fitCastleUpperSpriteRoof(prior.slice(1),meta).length,2);
console.log('sprite roof: three registered actual open mouths with supported exterior courses, unchanged movement');
