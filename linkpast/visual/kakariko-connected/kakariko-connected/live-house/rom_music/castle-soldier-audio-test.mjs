import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(process.argv[2],'utf8'),audioDir=process.argv[3];
const decode=name=>JSON.parse(html.match(new RegExp('const '+name+'=(.*?);'))[1]);
const m=decode('CASTLE_SOLDIER_FX'),knife=decode('KNIFE_ENCOUNTER_FX');
assert.deepEqual(Object.entries(m).map(([k,v])=>[k,v.apuPort,v.command]),[
 ['enemy.soldier.parry',2,5],['enemy.soldier.charge',3,4],['enemy.soldier.hit',3,28],['enemy.soldier.death',3,9],
]);
assert.deepEqual(m['enemy.soldier.hit'],knife['enemy.knife.hit']);
assert.deepEqual(m['enemy.soldier.death'],knife['enemy.knife.death']);
assert.deepEqual([knife['player.hurt'].apuPort,knife['player.hurt'].command],[2,38]);
assert.ok(!('enemy.soldier.swing' in m)&&!('enemy.soldier.block' in m));
assert.match(html,/makeRomEffects\(audio,\{[^}]*\.\.\.KNIFE_ENCOUNTER_FX,\.\.\.CASTLE_SOLDIER_FX/);
for(const key of ['enemy.soldier.parry','enemy.soldier.charge']){
 const {file,seconds}=m[key];assert.ok(seconds>.06&&seconds<2);
 assert.equal(fs.readFileSync(audioDir+'/'+file).subarray(0,4).toString(),'OggS');
}
const a=html.indexOf('function makeRomEffects('),b=html.indexOf('\n(()=>{',a);
const make=vm.runInNewContext(html.slice(a,b)+'\nmakeRomEffects');
const played=[],ctx={state:'running',currentTime:5,destination:{},createGain:()=>({gain:{value:1},connect(){}}),
 async decodeAudioData(name){return name;},createBufferSource:()=>({connect(){},start(){played.push(this.buffer);}})};
const fx=make(ctx,{...knife,...m},async name=>name);
await fx.preload();for(const k of [...Object.keys(m),'player.hurt'])assert.ok(fx.play(k));
assert.deepEqual(played,[...Object.values(m).map(v=>v.file),knife['player.hurt'].file]);
fx.setEnabled(false);assert.equal(fx.play('enemy.soldier.parry'),false);
console.log('Native soldier cue IDs, alias equivalence, registered bus, no invented swing/shield block, and mute passed.');
