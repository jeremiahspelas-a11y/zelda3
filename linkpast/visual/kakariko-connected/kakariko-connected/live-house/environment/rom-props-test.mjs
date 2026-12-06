import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
const d='kakariko-reference/private-site/dist/connected-village/',r='kakariko-connected/live-house/';
const app=fs.readFileSync(d+'index.html','utf8');
const data=JSON.parse(app.match(/const ROM_PROP=(.*);/)[1]),wide=JSON.parse(app.match(/const WIDE_LIGHT=(.*);/)[1]),legacy=JSON.parse(app.match(/const CONNECTED_WORLD=(.*);/)[1]);
const bytes=fs.readFileSync(d+'world/light-field.bin');
assert.deepEqual(bytes,execFileSync('git',['-C','kakariko-reference/private-site','show','5d369424601d6b32c1664a0d1538d9ad9b316b23:dist/connected-village/world/light-field.bin'],{maxBuffer:8*1024*1024}));
const mode={classic:[],fitted:[]};
const tools=vm.runInNewContext(['environment/rom-props.js','underlay/sanctuary.js','overworld/field.js','collision/placement.js','environment/smithy.js','environment/smithy-props.js'].map(p=>fs.readFileSync(r+p,'utf8')).join('\n')+
 '\n({romPropRecords,romPropPosition,romPropForArea,romPropDraw,romPropNormalsFor,makeWideLight,alignNativeBushes,smithyPropLayout})',
 {ROM_PROP:data,ROM_PROP_MODE:true,SMITHY_MODULE:JSON.parse(app.match(/const SMITHY_MODULE=(.*);/)[1])});
const fromHex=x=>Buffer.from(x,'hex');
const area=(id,s)=>({id,ox:s.origin[0],oz:s.origin[1],grid:fromHex(s.grid)});
const seen=new Set();let placed=0,bushes=0,local=0,full=0,smithy=0;
const observed={};
for(const [id,L] of Object.entries(data.screens))for(const rec of L){
 const [name,u,v,w,code]=rec;
 for(let j=v/8;j<(v+w)/8;j++)for(let i=u/8;i<(u+w)/8;i++){
  const key=j*512+i;assert(!seen.has(key));seen.add(key);assert.equal(bytes[key],code);
 }
 const [x,z]=tools.romPropPosition(rec);assert(x>-32&&z>-128);
 const s=legacy.areas[id];
 if(s)assert(tools.romPropForArea(data,area(+id,s),rec));
 if(+id===34)smithy++;else if(s)local++;else if(wide.legacy.includes(+id))bushes++;else full++;
 placed++;observed[name]=(observed[name]??0)+1;
}
assert.equal(placed,951);assert.equal(bushes,169);assert.equal(local,195);assert.equal(full,546);assert.equal(smithy,41);
assert.deepEqual(observed,data.counts);
const smith=area(34,legacy.areas[34]),layout=tools.smithyPropLayout(smith.grid);
const pile=data.screens[34].find(q=>q[0]==='pile');
const [cx,cz]=tools.romPropPosition(pile);
assert.equal(layout.boulders.filter(({x,z})=>Math.abs(x+smith.ox-cx)<1&&Math.abs(z+smith.oz-cz)<1).length,4);
const t=[[0,-.001,0],[.5,0,0],[0,0,.5]],original=[['cuttable bush 1',t,[[0,1,2]],[41,123,57]]];
const aligned=tools.alignNativeBushes(original,[[0,2,3,false],[0,4,5,true]],()=>1);
assert.deepEqual(Array.from(aligned.owners),[0,1]);
assert(original.every(p=>p[7]==='us-rom-bush'&&p[2]===data.models.bush.f));
assert(original[0][4]===data.models.bush.c);assert.equal(original[1][6].join(','),'4,1,5');
for(const [name,m] of Object.entries(data.models)){
 const edges=new Map();let volume=0;
 for(const [p,q,r] of m.f){
  const a=m.p[p],b=m.p[q],c=m.p[r];
  volume+=(a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6;
  for(const [u,v] of [[p,q],[q,r],[r,p]]){
   const k=[Math.min(u,v),Math.max(u,v)].join(',');
   const q=edges.get(k)??[];q.push(u<v?1:-1);edges.set(k,q);
  }
 }
 assert(volume>0&&[...edges.values()].every(q=>q.length===2&&q[0]===-q[1]),name);
 const out=[];tools.romPropDraw(m,0,0,0,out);
 assert(out.length===m.f.length*30&&out.every(Number.isFinite));
}
const old=tools.makeWideLight(wide,bytes),newF=tools.makeWideLight(wide,bytes,()=>null,null,data);
for(const [id,L] of Object.entries(data.screens))if(!wide.legacy.includes(+id))for(const rec of L){
 const [x,z]=tools.romPropPosition(rec);
 assert(!old.canStand(x,z)&&!newF.canStand(x,z));assert(old.height(x,z)===newF.height(x,z));
}
const m0=[],m1=[];
const put=a=>(q,n,c,k)=>{if(k===11)a.push(q);};
old.mesh(old.segments[0],put(m0));newF.mesh(newF.segments[0],put(m1));
assert(m1.length<m0.length,'only generic collision walls are visually suppressed');
assert.match(app,/props'\)!=='classic'/);
assert.match(app,/romPropDraw\(ROM_PROP.models\[kind\],x,wideLight.height/);
console.log({total:placed,wide:full,coreCuttable:bushes,legacy:local+smithy,shapes:Object.keys(data.models).length,unchangedNativeCollision:true});
