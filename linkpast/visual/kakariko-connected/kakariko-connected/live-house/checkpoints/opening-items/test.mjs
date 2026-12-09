import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const index=process.argv[2]??new URL('../../dist/connected-village/index.html',import.meta.url);
const html=fs.readFileSync(index,'utf8');
const span=(a,b)=>{
 const i=html.indexOf(a),j=html.indexOf(b,i);
 assert(i>=0&&j>i,[a,b]);return html.slice(i,j);
};
const conn=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].find(s=>s[1].includes('const OPENING_LAMP_COST'));
new vm.Script(conn[1]);
const fact=JSON.parse(html.match(/const ROM_DUNGEON_OBJECTS=(.*?);\n/)[1]);
const grid=Uint8Array.from(Buffer.from(html.match(/const CASTLE_ROOM_DATA=(.*?);\n/)[1]&&JSON.parse(html.match(/const CASTLE_ROOM_DATA=(.*?);\n/)[1]).rooms[85].grid,'hex'));
const logic=span('const OPENING_LAMP_COST=','const DUNGEON_RECEIPT_MS=')+
 span('function makeLightSave(store){','function makeWesternWell')+
 span('const DUNGEON_RECEIPT_MS=','function dungeonChestReach(');
const api=vm.runInNewContext('const LIGHT_SAVE_KEY="test";'+logic+';({openingLampEquipped,spendOpeningLamp,openingCellarTorch,openingTorchReach,makeLightSave,makeDungeonTreasureStore,emitOpeningLampFlame,OPENING_TORCH_MS})');
let value=null, fail=false;
const store={getItem:()=>value,setItem:(_,v)=>{if(fail)throw Error('store full');value=v;}};
const save=api.makeLightSave(store),commit=data=>store.setItem('test',JSON.stringify(data));
const chest=api.makeDungeonTreasureStore(save.get,commit,fact);
assert.equal(api.openingLampEquipped(save.get().data),false);
assert.equal(fact.chests[260][0].item,18);
assert.equal(fact.chests[85][0].item,18);
fail=true;assert.equal(chest.claim(260,0).ok,false);assert.equal(chest.open(260,0),false);fail=false;
assert.equal(chest.claim(260,0).received,18);
assert.equal(chest.open(260,0),true);assert.equal(chest.claim(260,0).ok,false);
assert.equal(api.openingLampEquipped(save.get().data),true);
assert.equal(api.spendOpeningLamp(save.get().data).ok,false);
assert.equal(chest.claim(85,0).received,53);
assert.equal(save.get().data.rupees,5);
value=null;
assert.equal(chest.claim(85,0).received,18,'skip-house route can collect Lamp from cellar');
assert.equal(chest.collect(85,[51,49]).label,'Small magic');
assert.equal(save.get().data.magic,16);
const spent=api.spendOpeningLamp(save.get().data);
assert(spent.ok);assert.equal(spent.next.magic,12);
commit(spent.next);
assert.equal(api.spendOpeningLamp({...save.get().data,activeItem:null}).ok,false);
assert.equal(api.spendOpeningLamp({...save.get().data,magic:4}).next.magic,0);
assert.equal(api.spendOpeningLamp({...save.get().data,magic:3}).ok,false);

const M=vm.runInNewContext(span('const castleCellar85=(()=>{','\n})();')+'\n})();\ncastleCellar85');
const scene={ox:-16,oz:-16,type:'room',id:85,grid:M.compactGrid(grid)};
const t=api.openingCellarTorch(scene,M);
assert.equal(t.x,4.5);assert.equal(t.z,.5);assert.equal(api.OPENING_TORCH_MS,12800);
const T=(x,z)=>scene.grid[Math.floor((z+16)*2)*64+Math.floor((x+16)*2)];
assert.equal(T(t.x,t.z),0xc0,'exact cartridge torch stamp');
const {free}=vm.runInNewContext(logic+`
 const LIGHT_SAVE_KEY='test',castleCellar85=M;
 const blocked=${html.match(/blocked=(new Set\(\[1,2,3,8,11,32[^;]+?\]\)),portals=/)[1]};
 const smithyPropHit=()=>false,eastBlocked=()=>false,smithyProjectedFace=()=>false,smithyPropMasksTile=()=>false,quarryFoot=()=>false,dungeonPotWalkOverride=()=>false;
 ${span(' const tile=(s,x,z)=>',' function getScene(')}
 ${span(' function free(s,x,z,r=',' function exitsFor(')}
 ({free})
`,{M});
assert.equal(free(scene,t.x,t.z),null,'physical standing torch core blocks walking in the native footprint');
const approach=free(scene,t.x+.55,t.z);
assert(approach,'torch has a real footing approach on the east');
assert.equal(api.openingTorchReach(approach,-Math.PI/2,t,(x,z)=>!!free(scene,x,z,0)),true);
assert.equal(api.openingTorchReach(approach,Math.PI/2,t,(x,z)=>!!free(scene,x,z,0)),false);
let rendered=0;
api.emitOpeningLampFlame((verts,norm,color,mat)=>{assert.equal(mat,63.5);assert(verts.flat().every(Number.isFinite));rendered++},t,50);
assert.equal(rendered,8);
assert.match(html,/if\(chest\)return \{label:'Open chest',call:\(\)=>takeDungeonChest\(chest\)\}/);
assert.match(html,/if\(r.received===0x17\)dungeonCue\('dungeon.treasure.heartpiece'\)/);
assert.match(html,/btn\('Equip Lamp'/);
assert.match(html,/yItemBtn.hidden=looking\|\|!openingLampEquipped/);
assert.match(html,/if\(compactPlay\)bindPlayTap\(yItemBtn\)/);
assert.match(html,/"item.lamp":\{"file":"lamp-flame.opus","apuPort":2,"command":42/);
assert.match(html,/openingWarmth\(openingTorchPoint,world,N\)/);
console.log('Passed original home and cellar chest rewards, duplicate substitution, atomic failure, Y equipment/mobile input, native $C0 torch stamp, physical approach/facing, magic pickup/spend, flame source timing and integrated JavaScript syntax.');
