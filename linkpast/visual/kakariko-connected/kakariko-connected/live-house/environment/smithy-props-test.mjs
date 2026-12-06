import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const here='./kakariko-connected/live-house/environment/';
const html=fs.readFileSync('kakariko-reference/private-site/dist/connected-village/index.html','utf8');
const module=JSON.parse(html.match(/const SMITHY_MODULE=(.*);/)[1]);
const scene=fs.readFileSync(here+'kit.js','utf8')+'\n'+fs.readFileSync(here+'smithy.js','utf8')+'\n'+fs.readFileSync(here+'smithy-props.js','utf8');
const area=JSON.parse(fs.readFileSync('./kakariko-connected/data/world.json','utf8')).areas[34];
const result=vm.runInNewContext(`
 ${scene}
 const s={id:34,type:'area',ox:32,oz:0,grid:new Uint8Array(src.match(/../g).map(a=>parseInt(a,16)))};
 const a=smithyPropLayout(s.grid);
 const areaHeight=(_,x,z)=>z<15?1.16:0;
 const v=[],record=(p,n,c,m)=>{for(const i of [0,1,2,0,2,3])v.push(...p[i],...c,m,...n);};
 const box=(x,z,w,d,h,c,y)=>record([[x,y,z],[x,y+h,z],[x+w,y+h,z+d],[x+w,y,z+d]],[0,1,0],c,0);

 smithyProps(s,v,record,box);
 const local=(x,z,r,y)=>smithyPropHit(s,32+x,z,r,y);
 const orphan=new Uint8Array(4096);orphan[0]=0x50;orphan[2]=0x57;
 const mask=(x,z,k)=>smithyPropMasksTile(s,32+x,z,k);
 ({a,v,centers:a.bushes.concat(a.boulders).map(({x,z})=>local(x,z)),
   path:[local(14,11.85,.16),local(14,13,.16),local(14,15.1,.16),local(16.99,15.2,.16),
    local(19.05,17.7,.16),local(12.75,20,.16),local(8,19.5,.16)],
   porchFence:local(16.25,14.78,.16),
   colliders:a.posts.map(([x,z])=>local(x,z,0)),
   rendered:a.posts.map(([x,z])=>v.some((X,i)=>i%10===0&&v[i+6]===5&&
    Math.hypot(X-(32+x),v[i+2]-z)<.128&&Math.abs(v[i+1]-areaHeight(s,32+x,z))<.012)),
   rock:local(20.5,16.5,.16),bush:local(16.5,16.5,.16),
   under:local(16.25,14.78,0,.25),over:local(16.25,14.78,0,2.1),
   checks:[smithyPropMasksTile({...s,grid:orphan},32.25,.25,0x50),smithyPropMasksTile({...s,grid:orphan},33.25,.25,0x57),mask(16.5,16.5,0x50),mask(20.5,16.5,0x57),mask(16.25,11.25,0x27),
    mask(3.75,1.75,0x27),mask(5.75,13.75,0x27),mask(7.75,8.75,0x27),
    smithyPropMasksTile({...s,id:25},48.5,16.5,0x50),mask(18.5,15.75,0x20)]});`,
 {src:area.grid,SMITHY_MODULE:module});
const {a,v}=result;
assert.equal(a.bushes.length,40);assert.equal(a.boulders.length,4);
assert.equal(a.furniture.length,3);assert(a.posts.length>=58);
assert(result.centers.every(Boolean));assert(result.colliders.every(Boolean));assert(result.rendered.every(Boolean));assert(result.porchFence&&result.rock&&result.bush);
assert.equal(a.shop.rect[3],module.shop.front);
assert(a.posts.filter(([x,z])=>x>=15.64&&x<=18.25&&z===module.upperProjection.postCenter).length===7);
assert(a.bushes.some(b=>b.z-b.source[1]===module.upperProjection.shift));
assert(result.path.every(q=>!q), `Route blocked: ${result.path}`);
assert(!result.under&&!result.over);
assert.equal(JSON.stringify(result.checks),JSON.stringify([false,false,true,true,true,false,false,false,false,false]));
assert(v.length>1000&&v.length%10===0&&v.every(Number.isFinite));
console.log(`Verified Smithy prop fit: ${a.bushes.length} bush stamps, ${a.boulders.length} boulders, ${a.posts.length} posts; tested routes remain clear`);
