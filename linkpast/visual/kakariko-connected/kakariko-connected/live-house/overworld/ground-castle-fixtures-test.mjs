import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const f=fs.readFileSync(process.argv[2],'utf8');
const pick=(a,b)=>{const i=f.indexOf(a),j=f.indexOf(b,i+1);assert(i>=0&&j>i);return f.slice(i,j)};
const text=pick('const WEST_WELL=',';\n')+';\n'+pick('function makeWesternWell(','function emitWesternWell(')+
 pick('function dungeonChestReach(','function dungeonPotReach(')+
 pick('// Hyrule Castle Secret Cellar. ROM room 0x55;',' function geom(s){');
const g=vm.runInNewContext(text+`
 const m=makeWesternWell(WEST_WELL),s={id:85,ox:-16,oz:-16};
 const pots=castleCellar85.pots(s), chest=castleCellar85.floorAt(s,8.5,-1.54);
 ({m,s,pots,chest,dungeonChestReach})
`);
assert.equal(g.pots.length,2);assert(g.pots.every(p=>Number.isFinite(p.y)&&p.y===-.026));assert.equal(g.chest,.39);
const {m,dungeonChestReach}=g;
for(const {x,z} of [...m.facts.chests,...m.facts.pots.map(([x,z])=>({x,z}))]){
 const i=Math.floor((x+16)*2),j=Math.floor((z+16)*2);
 assert.equal(m.floor(i,j,true),1);assert.equal(m.floor(i,j),0);
}
for(const c of m.facts.chests){
 const chest={...c,y:m.rim,front:c.z+.29,width:.78};let n=0;
 for(let dx=-.5;dx<=.5;dx+=.05)for(let dz=.36;dz<=1.02;dz+=.05){
  const q=m.at(c.x+dx,c.z+dz);
  if(q&&dungeonChestReach(q,chest,Math.PI))n++;
 }
 assert(n>0);assert(!dungeonChestReach({x:c.x,z:c.z+.55,y:-1.04},chest,Math.PI));
 assert(!dungeonChestReach({x:c.x,z:c.z+.55,y:m.rim,drop:{}},chest,Math.PI));
}
console.log('Both cellar pots have exact floor contacts. All five well chests have a supported base and valid front-side approaches.');
