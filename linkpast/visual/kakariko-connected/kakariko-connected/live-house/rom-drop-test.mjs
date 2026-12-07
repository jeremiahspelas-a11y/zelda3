import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(process.argv[2]??'kakariko-reference/private-site/dist/connected-village/index.html','utf8');
const script=html.slice(html.indexOf('const ROM_DROP_SPEC='),html.indexOf('const romDrops=makeRomDropRules'));
const {spec,rules,emulate,clock}=vm.runInNewContext(script+'\n({spec:ROM_DROP_SPEC,rules:makeRomDropRules(ROM_DROP_SPEC),emulate:romDropRng(ROM_DROP_SPEC.rng),clock:romDropClock})');
assert.equal(spec.entries.length,147);
assert.equal(rules.at(2208,2624),1,'native rupee bush at Link’s House');
assert.equal(rules.at(2080,2864),4,'random native bush on the estate');
assert.equal(rules.at(2272,2880),5,'native bomb under small stone');
assert.equal(rules.at(2464,2896),6,'native heart bush on the estate');
assert.equal(rules.at(-1,0),0);
const h=clock(33.29);
assert.equal(h.length,2);
let state=0,C=0;
for(let k=0;k<700;k++){
 const frame=k*37&255,dot=k*79&255,tmp=dot+frame+C,j=(tmp&255)+state+(tmp>>8);
 C=j>>8;state=j&255;
 assert.equal(emulate(frame,dot),state);
}
const randomSite=()=>make();
function make(){return vm.runInNewContext(script+'\nmakeRomDropRules(ROM_DROP_SPEC)');}
const outcomes=new Set(),fixed=new Set();
for(let i=0;i<3500;i++){
 const a=randomSite().reveal(2080,2864,i*.137);
 outcomes.add(a?.sprite??0);
 const b=randomSite().reveal(2272,2880,i*.22);
 fixed.add(b?.sprite??0);
 if(outcomes.size===4&&fixed.size===2)break;
}
assert.deepEqual([...outcomes].sort((a,b)=>a-b),[0,216,217,227],'four original outcomes: nothing, heart, green rupee, fairy');
assert.deepEqual([...fixed].sort((a,b)=>a-b),[0,220],'bombs are not rerolled into other collectible types');
const special=spec.entries.find(e=>e[1]>=128)[0];
assert.equal(rules.reveal((special%256)*16,Math.floor(special/256)*16,0),null);
assert(html.includes('spawnOriginalDrop(o,now);propHeld=o;')&&(html.includes('spawnOriginalDrop(o,now);propPieces=')||html.includes('spawnOriginalDrop(o,now);addPropBreak(o,linkYaw,now,')));
assert(html.includes('ensureWideMesh(gl,wideLight.segments[id])'),'a lifted native prop may not shut off resident outdoor draw');
console.log('Direct ROM opcode execution, 147 anchored secrets, all four random outcomes, fixed drops, special-route guard and same-chunk rebuild passed.');
