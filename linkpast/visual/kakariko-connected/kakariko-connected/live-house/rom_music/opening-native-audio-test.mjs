import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import vm from 'node:vm';

const {make,weather,hasRain}=vm.runInNewContext(fs.readFileSync(new URL('opening-native-ambience.js',import.meta.url),'utf8')+
 '\n({make:makeRomStorm,weather:nativeOpeningWeather,hasRain:nativeOpeningHasRain});');
const tick=()=>new Promise(r=>setImmediate(r));
function stub(){
 const audio=[],loads=[];
 const param=()=>({value:1,cancelAndHoldAtTime(){},linearRampToValueAtTime(){}});
 const ctx={state:'running',currentTime:0,destination:{},
  createGain:()=>({gain:param(),connect(){},disconnect(){}}),
  async decodeAudioData(bytes){return {name:bytes};},
  createBufferSource(){return {start(t){this.started=t;audio.push(this);},stop(t){this.stopped=t;},connect(){},disconnect(){}};}};
 const storm=make(ctx,async f=>{loads.push(f);return f;});
 return {ctx,storm,audio,loads};
}

test('sound uses indoor 03 vs outdoor 01, continuing within a location',async()=>{
 const {ctx,storm,audio,loads}=stub();await storm.preload();
 storm.update({active:true,inside:true,enabled:true});await tick();
 assert.equal(audio.length,1);assert.equal(audio[0].buffer.name,'opening-indoor-rain.opus');assert.ok(audio[0].loop);
 storm.update({active:true,inside:true,enabled:true});await tick();assert.equal(audio.length,1);
 ctx.currentTime=2;storm.update({active:true,inside:false,enabled:true});await tick();
 assert.equal(audio.length,2);assert.equal(audio[1].buffer.name,'opening-rain.opus');
 assert.ok(audio[0].stopped>audio[1].started);
 assert.ok(!loads.includes('opening-door.opus'));
});

test('native flash frames and thunder wrap every 256 frames without extra weather doubling',()=>{
 for(const n of [36,292,548]){
  assert.equal(weather(n).strikeAge,0);assert.equal(weather(n+12).strikeAge,12);
  assert.ok(weather(n).flash);assert.ok(!weather(n+8).flash);
 }
 assert.ok(weather(3).flash&&weather(88).flash);
 assert.equal(weather(3).cycle,-1);
});

test('glyph replaces earlier glyph on native-port channel; message waits 27 frames',async()=>{
 const {ctx,storm,audio}=stub();await storm.preload();storm.update({active:true,inside:true,enabled:true});await tick();
 ctx.currentTime=1;storm.play('glyph');await tick();
 ctx.currentTime=1.05;storm.play('glyph');await tick();
 assert.equal(audio[1].stopped,1.05);
 storm.play('message',27/60);await tick();
 assert.equal(audio.at(-1).buffer.name,'opening-message.opus');assert.equal(audio.at(-1).started,1.5);
 storm.update({active:true,inside:true,enabled:false});storm.play('glyph');await tick();
 assert.equal(audio.length,4);
});

test('basement rooms and native room exceptions stop the indoor rain during the opening',()=>{
 assert.equal(hasRain(null),true);
 assert.equal(hasRain({id:85,portal:{floor:-1}}),false);
 assert.equal(hasRain({id:97,portal:{floor:0}}),true);
 assert.equal(hasRain({id:2}),false);
 assert.equal(hasRain({id:18}),false);
});
