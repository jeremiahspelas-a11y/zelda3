import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
const repo='kakariko-reference/private-site';
const dir='dist/connected-village/';
const html=fs.readFileSync(repo+'/'+dir+'index.html','utf8');
const meta=JSON.parse(html.match(/const WIDE_LIGHT=(.*);/)[1]);
const p=vm.runInNewContext(fs.readFileSync('kakariko-connected/live-house/underlay/terrain-policy.js','utf8')+'\nterrainUnderlayPolicy(meta)',{meta});
const ids=Array.from({length:64},(_,i)=>i);
const fallback=ids.filter(p.fallback), authored=ids.filter(id=>!p.fallback(id));
assert(authored.length>20&&fallback.length>35);
for(const id of [...meta.legacy,19,27,28,29,35,36,37,45])assert(p.authored.has(id));
assert(p.fallback(0)&&p.fallback(63)&&!p.fallback(64));
const atlas=fs.readFileSync(repo+'/'+dir+'world/overworld-light.png');
assert.deepEqual([atlas.readUInt32BE(16),atlas.readUInt32BE(20)],[4096,4096]);
const metaAtlas=JSON.parse(fs.readFileSync(repo+'/'+dir+'world/overworld-light.json','utf8'));
assert.equal(metaAtlas.screens.length,64);
for(const s of metaAtlas.screens)assert.deepEqual([s.x,s.y],[s.id%8*512,Math.floor(s.id/8)*512]);
function fade(id,x,z) {
 const e=[x,32-x,z,32-z], ds=[Math.hypot(x,z),Math.hypot(32-x,z),Math.hypot(x,32-z),Math.hypot(32-x,32-z)];
 const t=Math.min(1,...p.edges(id).map((a,i)=>a?e[i]/1.5:1),...p.corners(id).map((a,i)=>a?ds[i]/1.5:1));
 return t*t*(3-2*t);
}
function uv(id,x,z){return [(id%8*32+x)/256,(Math.floor(id/8)*32+z)/256];}
let seams=0, blends=0;
for(const a of ids)for(const [b,axis] of [[a%8===7?64:a+1,0],[a+8,1]]){
 if(b>=64)continue;
 seams++;
 for(const t of [0,.25,1,2,16,30,31,31.75,32]){
  const xy=axis?[t,32]:[32,t], zw=axis?[t,0]:[0,t];
  assert.deepEqual(uv(a,...xy),uv(b,...zw));
  if(p.fallback(a)&&p.fallback(b))assert.equal(fade(a,...xy),fade(b,...zw),'no alpha seam '+a+'-'+b);
  if(p.fallback(a)!==p.fallback(b)){
   assert.equal(p.fallback(a)?fade(a,...xy):fade(b,...zw),0);
   blends++;
  }
 }
}
assert.equal(seams,112);assert(blends>0);
assert.match(html,/atlasOn\|\|\(autoTerrain&&underlayPolicy\.fallback\(s\.id\)\)/);
assert.match(html,/gl\.drawArrays\(gl\.TRIANGLES,0,groundCount\);gl\.uniform1f\(u,0\)/);
assert.match(html,/allowed&&\(atlasOn\|\|!!wideLight&&autoTerrain\)/);
assert.match(html,/Terrain: Sprites.*Terrain: Auto.*Terrain: 3D/);
const before=execFileSync('git',['-C',repo,'show','384f5e7:'+dir+'world/light-field.bin'],{maxBuffer:4*1024*1024});
assert.deepEqual(fs.readFileSync(repo+'/'+dir+'world/light-field.bin'),before);
console.log({seams,authored:authored.length,spriteFallback:fallback.length,collisionAndHeightInputsUnchanged:true});
