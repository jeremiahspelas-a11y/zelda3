import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const site=process.argv[2],s=fs.readFileSync(site+'/index.html','utf8');
const bytes=new Uint8Array(fs.readFileSync(site+'/world/light-field.bin'));
const proto=s.slice(s.indexOf('const ROM_PROP='),s.indexOf('\n}',s.indexOf('function romPropForArea'))+2);
const field=s.slice(s.indexOf('const WIDE_LIGHT='),s.indexOf('const conn=(()=>{'))
 .replace('propPoint,staticSolid,height,at','propPoint,staticSolid,geometryOwnsYardTerrain,height,at');
const script=proto+'\n'+field+'\n({w:makeWideLight(WIDE_LIGHT,bytes,()=>null,null,ROM_PROP),rocks:ROM_PROP.screens[44].filter(isLinkLedgeRock)})';
const build=bytes=>vm.runInNewContext(script,{bytes,URLSearchParams,location:{search:''}});
const native=build(bytes),zero=bytes.slice(),solid=bytes.slice();
const I=(x,z)=>Math.floor((z+128)*2)*512+Math.floor((x+32)*2);
const c=k=>[0,1,2,3,0x10,0x11,0x12,0x13,0x18,0x19,0x1a,0x1b,0x28,0x29,0x2a,0x2b,0x2c,0x2d,0x2e,0x2f].includes(k);
const probes=[];
for(let z=50.25;z<57.75;z+=.5)for(let x=102.25;x<114.75;x+=.5){
 const i=I(x,z);
 if(!native.w.geometryOwnsYardTerrain(x,z)||!c(bytes[i]))continue;
 zero[i]=0;solid[i]=0x29;probes.push([x,z]);
}
assert(probes.length>100);
for(const [,u,v,w] of native.rocks)
 for(let j=v/8;j<(v+w)/8;j++)for(let i=u/8;i<(u+w)/8;i++){
  assert.equal(bytes[j*512+i],82);
  zero[j*512+i]=0;solid[j*512+i]=1; // Completely erase the original rock stamp.
 }
const alternate=[build(zero),build(solid)];
let checks=0;
for(const {w,rocks} of alternate){
 for(const [x,z] of probes){
  assert.equal(w.staticSolid(x,z),native.w.staticSolid(x,z),JSON.stringify({x,z,paint:w.at(x,z)}));checks++;
 }
 const p={x:107.1,z:54.65,y:w.height(107.1,54.65)};
 const edge=w.step(p,0,2.2),expected=native.w.step(p,0,2.2);
 assert(['Hill edge','Hold toward the edge to drop'].includes(edge.reason));assert(Math.abs(edge.z-expected.z)<1e-7);
 for(const [i,rec] of rocks.entries()){
  const p=w.propPoint(rec),q=native.w.propPoint(native.rocks[i]);
  assert.equal(p.x,q.x);assert.equal(p.z,q.z);
  assert.equal(w.staticSolid(p.x,p.z),true);
  assert(w.canClearProp(rec)&&w.clearProp(rec)&&w.propRemoved(rec));
  assert.equal(w.staticSolid(p.x,p.z),false);
  w.restoreProp(rec);assert.equal(w.staticSolid(p.x,p.z),true);
 }
 const fence=[103.25,47.25];
 assert.equal(w.staticSolid(...fence),native.w.staticSolid(...fence));
}
console.log({modifiedRawTerrainProbes:probes.length,comparedPoints:checks,rockStampsErased:5,
 result:'visible geometry, not old collision tiles, stops Link; lift and restore work without the original stamps'});
