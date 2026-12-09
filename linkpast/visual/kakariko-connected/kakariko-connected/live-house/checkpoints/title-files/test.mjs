import vm from 'node:vm';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const d=process.argv[2]??'dist';
const html=readFileSync(d+'/connected-village/index.html','utf8');
const js=readFileSync(d+'/title-art/files/slots.js','utf8');
const menu=readFileSync(d+'/title-art/files/index.html','utf8');
const viewer=readFileSync(d+'/title-art/reveal/index.html','utf8');
const zone=vm.createContext({URLSearchParams});vm.runInContext(js,zone);
const kit=zone.ZeldaPlayerFiles;
assert.equal(kit.key('kakariko.opening.v1','1'),'kakariko.opening.v1.slot.1');
assert.equal(kit.key('kakariko.opening.v1','../../'),'kakariko.opening.v1');
assert.equal(kit.number('01'),null);
assert.equal(kit.number('4'),null);
const db=new Map([['kakariko.opening.v1','legacy']]);
const store={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
assert(kit.read(store,'1').empty);
assert.equal(kit.register(store,'2','abcdefg').kind,'name');
assert.equal(kit.register(store,'2','<h2>').kind,'name');
assert(kit.register(store,1,'Hero').ok);
assert(kit.register(store,2,'Zelda').ok);
assert.equal(kit.register(store,'1','Bad').kind,'occupied');
assert.equal(kit.read(store,'1').name,'Hero');
assert.equal(kit.read(store,'2').name,'Zelda');
assert(kit.read(store,3).empty);
assert.equal(kit.register({getItem:()=>null,setItem(){throw Error('DENY')}},3,'Ready').kind,'storage');
function take(start,end){
 const a=html.indexOf(start),b=html.indexOf(end,a+start.length);
 assert(a>=0&&b>a);return html.slice(a,b);
}
const boot=take('const titleFileQuery=','\n</script>');
const adapter=take(' const openingQuery=new URLSearchParams(location.search);',' const castleVitals=makeCastleVitals();');
const romText=take('function romTextPlayback(tokens,waits){','// Pose-independent coverage');
function go(slot,ext=''){
 const routed=[];
 const e={
  globalThis:null,localStorage:store,URLSearchParams,
  window:{},document:{documentElement:{dataset:{}}},
  location:{search:'?play=light-world&start=prologue'+(slot===null?'':'&slot='+slot)+ext,replace:v=>routed.push(v)},
  setTimeout(){},clearTimeout(){},
 };
 const c=vm.createContext(e);
 c.globalThis=c;
 vm.runInContext(js+boot+'\nconst OPENING_SAVE_KEY="kakariko.opening.v1",LIGHT_SAVE_KEY="kakariko.light-world.v1";'+adapter+romText+
 '\nthis.tapped={storage,adventureKey,selectedPlayerFile,readName:()=>romTextPlayback([{command:"Name"}],[]).read(999).text}',c);
 return {...c.tapped,routed};
}
const one=go('1'),two=go('2'),legacy=go(null);
assert.equal(one.readName(),'Hero');assert.equal(two.readName(),'Zelda');assert.equal(legacy.readName(),'Link');
one.storage.setItem('ignored',JSON.stringify({v:1,world:'light',lamp:true}));
assert.equal(kit.describe(store,1).lamp,true);
assert.equal(two.storage.getItem('ignored'),null);
assert.equal(legacy.storage.getItem('ignored'),'legacy');
two.storage.setItem('ignored',JSON.stringify({v:1,world:'light',fighterKit:true}));
assert.equal(kit.describe(store,2).gear,true);
assert(!kit.describe(store,1).gear);
const bad=go('3');
assert.deepEqual(bad.routed,['/title-art/files/?notice=choose']);
assert.equal(bad.storage.getItem('ignored'),null);
assert.throws(()=>bad.storage.setItem('ignored','x'));
const falseSlot=go('x');
assert.equal(falseSlot.routed.length,1);assert.throws(()=>falseSlot.storage.setItem('ignored','x'));
const replay=go('1','&replay=1');
assert.equal(replay.storage.getItem('ignored'),null);
replay.storage.setItem('ignored','replay');
assert.equal(replay.storage.getItem('ignored'),'replay');
assert.equal(kit.describe(store,1).lamp,true);
assert.equal(db.get('kakariko.opening.v1'),'legacy');
for(const m of html.matchAll(/<script(?: type="([^"]*)")?[^>]*>([\s\S]*?)<\/script>/g))if(m[1]!=='importmap')new vm.Script(m[2]);
assert.equal(kit.gamePath('1'),'/connected-village/?play=light-world&start=prologue&slot=1');
assert.match(menu,/track-11\.opus/);assert.match(viewer,/id="start-game"[^>]*href="\/title-art\/files\/"/);
assert.match(viewer,/title-opening\.mp4\?v=gold2/);
console.log('Three registrations, actual title/game storage adapter, named dialogue, independent saves, invalid-slot protection, prior save and replay verified.');
