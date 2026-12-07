import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const site=process.argv[2], before=process.argv[3];
const bytes=new Uint8Array(fs.readFileSync(site+'/world/light-field.bin'));
function read(src){
 const code=src.slice(src.indexOf('const WIDE_LIGHT='),src.indexOf('const conn=(()=>{'))
 const {model,wide,profile}=vm.runInNewContext(code+
   '\n({model:makeLinkSouthMesa(()=>0, LINK_HILL_CLIFF),wide:makeWideLight(WIDE_LIGHT,bytes),profile:typeof YARD_SPRITE_STRATA==="undefined"?null:YARD_SPRITE_STRATA})',{bytes});
 return {model,wide,profile};
}
const revised=read(fs.readFileSync(site+'/index.html','utf8'));
const old=before&&read(fs.readFileSync(before,'utf8'));
const {model,wide,profile}=revised;
assert(profile.length>10);
for(let i=1;i<profile.length;i++)
 assert(profile[i][0]>profile[i-1][0]&&profile[i][1]>profile[i-1][1], 'Profiles must rise and recede');
let groups=0;
model.wall(wide.segments[44],(q,n,c,mat)=>{
 assert(mat===54&&q.flat().every(Number.isFinite));
 assert(q[1][1]>=q[0][1]-1e-9&&q[2][1]>=q[3][1]-1e-9);
 groups++;
});
assert(groups>1000);
if(old){
 let points=0;
 for(let j=0;j<=440;j++)for(let i=0;i<=660;i++){
  const x=84+i*.05,z=37+j*.05;
  assert.equal(model.inside(x,z),old.model.inside(x,z));
  // Collision uses the unchanged crest/toe. Cover lower and upper ground.
  assert.equal(model.grade(x,z,0),old.model.grade(x,z,0));
  if(j%4===0&&i%4===0&&z>53&&z<57)
    assert.equal(model.contact.hit(x,z,.19),old.model.contact.hit(x,z,.19));
  points++;
 }
 console.log({unchangedTerrainSamples:points});
}
console.log({visibleCliffPanels:groups,wellDefinedInwardProfile:true});
