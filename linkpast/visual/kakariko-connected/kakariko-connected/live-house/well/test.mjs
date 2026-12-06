import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html=fs.readFileSync('kakariko-reference/private-site/dist/connected-village/index.html','utf8');
const facts=JSON.parse(html.match(/const WEST_WELL=(.*);/)[1]);
const script=fs.readFileSync('kakariko-connected/live-house/well/state.js','utf8')+'\n'+fs.readFileSync('kakariko-connected/live-house/well/room.js','utf8');
const storage=new Map();
const store={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
const c=vm.createContext({facts,store});
const m=vm.runInContext(script+'\nmakeWesternWell(facts)',c);
const save=vm.runInContext('makeLightSave(store)',c);
assert.equal(facts.room,47);assert.equal(facts.pixelsPerUnit,16);
assert.deepEqual(facts.chests.map(c=>c.item),[0x17,0x36,0x36,0x36,0x28]);
assert.equal(save.get().data.rupees,0);
const spawn=m.at(-9.44,9.375),exit=m.at(8,12.78);
assert(spawn&&exit);
function route(p,goal){
 const key=p=>[Math.round(p.x*1000),Math.round(p.z*1000)].join(',');
 const todo=[{...p,traces:[]}],seen=new Set([key(p)]);
 for(const t of todo){
  if(goal(t))return t;
  for(const [dx,dz] of [[.25,0],[-.25,0],[0,.25],[0,-.25]]){
   const q=m.step(t,dx,dz,0);if(q.reason||seen.has(key(q)))continue;
   seen.add(key(q));todo.push({...q,traces:[...t.traces,q]});
  }
 }
 throw Error('No natural route; reached '+seen.size+' points');
}
const chest=route(spawn,p=>m.nearChest(p)?.index===1);
assert.equal(m.nearChest(chest).x,-5.5);
const reward=save.grant(m.nearChest(chest));
assert.equal(reward.amount,20);assert.equal(reward.rupees,20);assert.equal(save.grant(facts.chests[1]).ok,false);
const ret=route(chest,p=>Math.hypot(p.x-exit.x,p.z-exit.z)<.68);
assert(ret.traces.some(q=>q.drop));assert(ret.traces.some(q=>m.cell(q.x,q.z)===3));assert(ret.traces.some(q=>m.cell(q.x,q.z)===4));assert(Math.abs(ret.y-exit.y)<.02);
assert(m.step({...m.at(-6.75,9.35)},-.9,0).reason);
assert.equal(save.grant(facts.chests[0]).ok,false);
const reloaded=vm.runInNewContext(script+'\nmakeLightSave(store)',{store});
assert.equal(reloaded.get().data.rupees,20);assert(reloaded.open(facts.chests[1]));
assert.equal(reloaded.grant(facts.chests[1]).ok,false);
const denied=vm.runInNewContext(script+'\nmakeLightSave(store)',{store:{getItem:()=>null,setItem(){throw Error('quota')}}});
assert.equal(denied.grant(facts.chests[1]).ok,false);assert.equal(denied.get().data.rupees,0);
assert(html.includes("if(s.id===47)return portals.filter(p=>p.id===57)"));
assert(html.includes("if(place==='well')"));
console.log('Native Well: walked drop-in → original 20-rupee chest → one-way ledge → shallow pool → physical stairs → exit; save survives a fresh JS context and rejects double collection.');
