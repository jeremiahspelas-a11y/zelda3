import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const D=process.argv[2],s=fs.readFileSync(D+'/index.html','utf8'),b=new Uint8Array(fs.readFileSync(D+'/world/light-field.bin'));
const a=s.indexOf('const WIDE_LIGHT='),u=s.indexOf('const conn=(()=>{',a);
const g=vm.runInNewContext(s.slice(a,u)+`({w:makeWideLight(WIDE_LIGHT,b),fit:MOAT_BANK_FIT,bridge:WIDE_LIGHT.bridge,stone:WIDE_LIGHT.eastRoutes.stone})`,{b});
const coord=(x,z)=>[Math.floor((x+32)*2),Math.floor((z+128)*2)], key=(i,j)=>j*512+i;
const {w,fit}=g,m=w.moat;
assert(m&&fit.level===-.78&&m.wet.size>10000);
const water=(x,z)=>w.waterAt(...coord(x,z));
const registered=(x,z)=>m.waterAt(...coord(x,z));
for(const [x,z] of [[64,-25],[64,-1],[85,15.75],[85,18],[110,22.75],[96,-35.75],[136,-6],[107,20]]) {
 assert(registered(x,z),[x,z].join(','));assert.equal(water(x,z),fit.level);
 assert(!w.canStand(x,z));
}
for(const [x,z] of [[85,15.4],[85,23.62]])assert.equal(m.bankHit(x,z),true,'Dirt lip at the top of the projected bank');
for(const [x,z] of [[85,14.95],[85,24.1],[96,16.75]])assert.equal(m.bankHit(x,z),false,'No accidental barrier away from the registered rim');
assert(!registered(64,-13),'Original dry western passage stays dry');
assert(!registered(96,-31.75),'No flooding the masonry');
assert.equal(w.feature(...coord(85,-25)),8,'Blue rampart is still the dry deck');
for(const [x,za,zb] of [[96,13.3,24.3],[145.5,44.9,54.5]]){
 let p={x,z:za,y:w.height(x,za)};
 for(let z=za;z<zb;z+=.04){p=w.step(p,0,.04);assert(!p.reason,JSON.stringify(p));}
}
for(let z=fit.bridgeSpan[0]+.25;z<fit.bridgeSpan[1];z+=.5){
 assert(m.underAt(...coord(96,z)));assert.equal(water(96,z),fit.level);
 assert(w.height(96,z)>fit.level+.45);
}
let fluid=0,bank=0,ridge=0,atSeam=0;
for(const seg of w.segments){
 if(![27,28,35,36,37,29].includes(seg.id))continue;
 const put=(v,n,c,k)=>{
  if(k===195){fluid++;assert(v.every(p=>p[1]===fit.level));if(v.some(p=>p[0]===96||p[2]===0))atSeam++;}
  if(k===196){
   bank++;if(n[1]===0&&v.some(p=>p[1]===fit.level)){
    assert(v.every(p=>p[0]===v[0][0])||v.every(p=>p[2]===v[0][2]),'The wall drops straight down, not out into the water');
   }else if(n[1]!==0)ridge++;
  }
 };
 w.mesh(seg,put,put);
}
assert(fluid>4000&&bank>2000&&ridge>300&&atSeam>15,[fluid,bank,ridge,atSeam]);
assert.match(s,/drawBridgeKit\(\{\.\.\.WIDE_LIGHT\.bridge,channel:MOAT_BANK_FIT\.bridgeSpan\}/);
console.log({waterCells:m.wet.size,fluid,bank,ridge,atSeam,bridgesOpen:true});
