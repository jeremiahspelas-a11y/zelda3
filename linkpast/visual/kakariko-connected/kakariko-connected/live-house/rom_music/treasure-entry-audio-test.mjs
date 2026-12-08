import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
const html=fs.readFileSync(process.argv[2],'utf8');
const section=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const keyNames=['dungeon.treasure.receipt','dungeon.treasure.heartpiece','entrance.pit.fall','entrance.pit.land'];
test('manifest contains distinct correct native port commands; original rupee is still wired',()=>{
 const m=JSON.parse(html.match(/const TREASURE_ENTRY_EFFECTS=(.*?);/)[1]);
 assert.deepEqual(Object.keys(m),keyNames);
 assert.deepEqual(Object.values(m).map(v=>[v.apuPort,v.command]),[[3,15],[3,45],[3,31],[2,33]]);
 assert.equal(new Set(Object.values(m).map(v=>v.pcmSha256)).size,4);
 const old=JSON.parse(html.match(/const GAME_EFFECTS=(.*?);/)[1]);
 assert.deepEqual([old['dungeon.rupee.pickup'].apuPort,old['dungeon.rupee.pickup'].command],[3,10]);
 assert.match(html,/dungeonCue\(p.id===0xda\?'dungeon.rupee.pickup':'dungeon.magic.pickup'\)/);
});
test('real chest action emits exactly native lid + delayed receipt; heart piece overwrites same port, repeated chest is silent',()=>{
 const emitted=[];let next;
 const c=vm.createContext({dungeonLock:()=>false,dungeonHeld:null,propHeld:null,dungeonLoot:{claim:()=>next},
  redrawDungeon(){},dungeonNow:()=>0,treasureReceipt:null,dirty:false,scene:null,
  clearCameraInput(){},touchActor:null,linkMoving:false,msg(){},refresh(){},syncExplore(){},
  dungeonCue:(...a)=>emitted.push(a)});
 const open=vm.runInContext(section(' function takeDungeonChest(c){',' const potKey=')+'\ntakeDungeonChest',c);
 next={ok:true,received:0x12,label:'Lamp',amount:1};assert.equal(open({room:260,index:0}),true);
 assert.deepEqual(emitted.splice(0),[['dungeon.chest'],['dungeon.treasure.receipt',16/60]]);
 next={ok:true,received:0x17,label:'Piece of Heart',amount:1};assert.equal(open({room:47,index:0}),true);
 assert.deepEqual(emitted.splice(0),[['dungeon.treasure.heartpiece']]);
 next={ok:false,reason:'Opened'};assert.equal(open({room:47,index:0}),false);assert.equal(emitted.length,0);
});
test('actual WebAudio source timing and mute behavior',async()=>{
 const make=vm.runInNewContext(section('function makeRomEffects(','\n(()=>{')+'\nmakeRomEffects');
 const at=[];const ctx={state:'running',currentTime:10,destination:{},createGain:()=>({gain:{value:1},connect(){}}),
  async decodeAudioData(){return {};},createBufferSource:()=>({connect(){},start:t=>at.push(t)})};
 const player=make(ctx,{'dungeon.treasure.receipt':{file:'test'}},async()=>new ArrayBuffer(12));
 await player.preload();assert.ok(player.play('dungeon.treasure.receipt',16/60));
 player.setEnabled(false);assert.equal(player.play('dungeon.treasure.receipt'),false);
 assert.deepEqual(at,[10+16/60]);
});
test('pit cue occurs at each committed transition, not ordinary ledge descent',()=>{
 // Check the assembled hook sites, which are separately exercised by the map flight tests.
 const well=section(' function startWell(m,dt){',' function auto(m)');
 assert.match(well,/if\(!flight\)return false;\s*dungeonCue\('entrance.pit.fall'\)/);
 assert.match(html,/if\(!f.edge\)dungeonCue\('entrance.pit.land'\)/);
 assert.match(html,/if\(!landing\)return false;\s*dungeonCue\('entrance.pit.fall'\)/);
 assert.match(html,/if\(set\(s,f.landing,Math.PI\/2\)\)dungeonCue\('entrance.pit.land'\)/);
 assert.match(html,/if\(!f.approach\)dungeonCue\('entrance.pit.fall'\)/);
 assert.match(html,/approach=false;dungeonCue\('entrance.pit.fall'\)/);
});
