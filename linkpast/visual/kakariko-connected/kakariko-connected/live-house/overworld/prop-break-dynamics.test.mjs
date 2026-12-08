import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const here=path.dirname(fileURLToPath(import.meta.url));
const game=process.argv[2]??'site-recovery/.sites-checkout/dist/connected-village/index.html';
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'prop-burst-'));
try{
 const output=path.join(tmp,'test.html');
 execFileSync('python',[path.join(here,'prop-break-dynamics.py'),game,'--out',output]);
 const html=fs.readFileSync(output,'utf8');
 execFileSync('python',[path.join(here,'prop-break-dynamics.py'),output]);
 assert.equal(fs.readFileSync(output,'utf8'),html);
 for(const [i,[,code]] of [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script\s*>/g)].entries()){
  if(code.trimStart().startsWith('{'))continue;
  const file=path.join(tmp,i+'.mjs');
  fs.writeFileSync(file,code);execFileSync(process.execPath,['--check',file]);
 }
 const slice=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
 const effects=slice('const PROP_BURST_STEP=','const conn=(()=>{');
 const outdoor=slice(' function addPropBreak(', ' function cancelProp(');
 const indoor=slice(' function propShardNormal(', ' function removeDungeonPot(');
 const cues=[],props=[],shards=[];
 const floor=(x,z)=>x>8.43||z<-.8?null:2+.12*(x-8);
 const setup=`
 let dirty=false, linkYaw=.21, propPieces=props, dungeonShards=shards;
 const dungeonCue=e=>cues.push(e), indoorPotFits=(x,z)=>floor(x,z)!==null,indoorPotFloor=floor;
 const wideLight={isWide:()=>true,canStand:indoorPotFits,height:floor};
 `;
 const api=vm.runInNewContext(setup+effects+outdoor+indoor+
  '\n({addPropBreak,breakDungeonPotAt,propBurstCreate,propBurstRead,drawPropBurst,propBurstLimit})',{props,shards,cues,floor});
 api.addPropBreak({kind:'bush',x:8,y:2,z:0},.21,100,470);
 assert.equal(props[0].fx.particles.length,10);assert.equal(cues.length,0,'cut handles original cue elsewhere');
 api.addPropBreak({kind:'bush',x:8,y:2,z:0},.21,100,470,true);
 assert.equal(cues[0],'bush.break');
 api.breakDungeonPotAt(8,2,0,100,3.10);
 assert.equal(cues[1],'dungeon.pot.shatter');
 const leaves=props[0].fx, clay=shards[0].fx;
 assert.equal(clay.particles.length,8);
 assert.equal(api.propBurstRead(clay.particles[0],0)[1].toFixed(2),'3.10','a wall impact starts at the prior live pot height');
 for(const fx of [leaves, clay]){
  const second=api.propBurstCreate({kind:fx.leaf?'bush':'pot',x:8,y:2,z:0,impactY:fx.leaf?null:3.10},.21,100,floor,!fx.leaf);
  let settled=0;
  for(const [i,p] of fx.particles.entries()){
   assert.deepEqual(p.frames,second.particles[i].frames,'seeded simulation is deterministic');
   const a=api.propBurstRead(p,.2),b=api.propBurstRead(p,.4),c=api.propBurstRead(p,1.18),d=api.propBurstRead(p,1.27);
   assert(Math.max(Math.abs(a[3]-b[3]),Math.abs(a[5]-b[5]))>.02,'fragment changes attitude in flight');
   assert(Math.max(a[1],b[1])>2.1);
   if(Math.hypot(c[0]-d[0],c[1]-d[1],c[2]-d[2])<.015)settled++;
   for(let n=0;n<p.frames.length;n+=6){
    const [x,y,z]=p.frames.subarray(n,n+3);
    assert(Number.isFinite(y)&&x<=8.431&&z>=-.801&&y>=floor(Math.min(x,8.43),Math.max(z,-.8))-.00001);
   }
  }
  assert(settled>=fx.particles.length-1,'almost all fragments settle before fade');
  const geometry=[];api.drawPropBurst(fx,100+1170,(...args)=>geometry.push(args));
  assert.equal(geometry.length,fx.particles.length*(fx.leaf?8:16));
  assert(geometry.flat(2).every(Number.isFinite));
  if(!fx.leaf){
   const plate=geometry.slice(0,16);
   const ys=plate.flatMap(t=>t.slice(0,3).map(v=>v[1]));
   assert(Math.max(...ys)-Math.min(...ys)>.01,'settled pots still have true thickness');
  }
  api.drawPropBurst(fx,fx.until+1,()=>assert.fail('exhausted burst must emit no geometry'));
 }
 for(let i=0;i<20;i++)api.addPropBreak({kind:i%2?'stone':'bush',x:8,y:2,z:0},.2,150,470);
 assert(props.reduce((n,o)=>n+(o.fx?.particles.length??6),0)<=64);
 assert.match(html,/spawnOriginalDrop\(o,now\);addPropBreak\(o,linkYaw,now,470\)/);
 assert.match(html,/dungeonPotsGone\.add\(potKey\(p\)\);redrawDungeon\(scene\)/);
 assert.match(html,/dungeonDrops.push\(\{\.\.\.p,at,id\}\)/);
 console.log('Game module + effect hooks: verified deterministic ground-following flutter/tumbling, clay thickness, live wall-impact height, hard budgets, original rewards and cue routing.');
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
