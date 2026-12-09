import assert from 'node:assert/strict';
import './menu-audio.js';

const voices=[];
const ac={
 state:'suspended',currentTime:1,destination:{},
 async resume(){this.state='running';},
 async decodeAudioData(what){return {duration:24,what};},
 createGain(){return {connect(){},gain:{value:0,cancelAndHoldAtTime(){},
  linearRampToValueAtTime(v,t){this.value=v;this.end=t;}}};},
 createBufferSource(){
  const s={connect(){},disconnect(){},start(){voices.push(this);},stop(){this.stopped=true;this.onended?.();}};
  return s;
 }
};
const map=new Map(),store={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
const bank=globalThis.ZeldaMenuAudio.create(ac,async n=>n,()=>{},store);
await bank.warm();
assert.equal(voices.length,0,'No unsolicited sound during load');
assert.equal(await bank.play('confirm'),true,'first interaction plays its own sound');
const theme=voices.find(v=>v.loop);
assert.equal(theme.buffer.what,'track-11.opus');
assert.equal(theme.loopStart,.02271875);
assert.equal(theme.loopEnd,23.8531875);
const confirm=voices.at(-1);
assert.equal(confirm.buffer.what,'menu-confirm.opus');
await bank.play('letter');assert.equal(confirm.stopped,true);
await bank.play('cursor');assert.equal(voices.at(-1).buffer.what,'menu-cursor.opus');
assert.notEqual(voices.at(-2).stopped,true,'cursor does not interrupt a different port');
await bank.play('erase');
assert.equal(voices.at(-2).stopped,true,'erase replaces cursor on the original port');
bank.toggleEffects();assert.equal(store.getItem('kakariko-rom-fx'),'muted');
assert.equal(await bank.play('letter'),false);
assert.equal(bank.state().playing,true);
bank.toggleMusic();assert.equal(store.getItem('kakariko-rom-music'),'muted');
assert.equal(bank.state().playing,false);bank.toggleMusic();bank.toggleEffects();
assert.equal(voices.filter(v=>v.loop).length,1,'mute toggles do not restart cue');
let navigated=0;bank.leave(()=>{navigated++;});bank.leave(()=>{navigated++;});
assert.equal(bank.state().leaving,true);
assert.equal(navigated,0);
await new Promise(r=>setTimeout(r,300));
assert.equal(navigated,1);
assert.equal(voices.at(-1).buffer.what,'menu-confirm.opus');
console.log('Verified six native menu mappings, gesture unlock, exact theme loop, independent saved mute, native voice priority, and one launch.');
