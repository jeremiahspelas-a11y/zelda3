import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const html=fs.readFileSync('kakariko-reference/private-site/dist/connected-village/index.html','utf8');
const src=fs.readFileSync(new URL('./rules.js',import.meta.url),'utf8');
const create=vm.runInNewContext(src+';createSparring');
const enemy={x:3,y:0,z:-4.11},p={x:3,y:0,z:-3},yaw=Math.PI;
const a=create(enemy);
assert.ok(a.queue(1000));assert.equal(a.queue(1010),false);a.tick(1120,p,yaw,false);assert.equal(a.status(1120).hits,0);
a.tick(1132,p,yaw,false);assert.equal(a.status(1132).hits,1);assert.equal(a.status(1132).telegraph,true);
a.tick(1982,p,yaw,true);assert.equal(a.status(1982).blocks,1);assert.equal(a.status(1982).hearts,3);
assert.ok(a.queue(2100));a.tick(2232,p,0,false);assert.equal(a.status(2232).hits,1);assert.match(a.status(2232).result,/missed/);
assert.ok(a.queue(2400));a.tick(2532,{...p,z:-2.25},yaw,false);assert.equal(a.status(2532).hits,1);
assert.ok(a.queue(2600));a.tick(2732,{...p,y:1},yaw,false);assert.equal(a.status(2732).hits,1);
assert.ok(a.queue(2800));a.tick(2932,p,yaw,false);assert.equal(a.status(2932).hits,2);
assert.ok(a.queue(3000));a.tick(3132,p,yaw,false);assert.equal(a.status(3132).hits,3);assert.equal(a.status(3132).done,false);
a.tick(3232,p,yaw,false);a.tick(4082,p,yaw,true);assert.equal(a.status(4082).blocks,2);assert.equal(a.status(4082).done,true);
const b=create(enemy);b.tick(1000,p,yaw,false);b.tick(1850,p,0,true);assert.equal(b.status(1850).hearts,2);
b.tick(3100,p,yaw,false);b.tick(3950,{...p,z:-1},yaw,false);assert.equal(b.status(3950).result,'Counter dodged');
b.tick(5200,p,yaw,false);b.suspend();b.tick(6050,p,yaw,false);assert.equal(b.status(6050).hearts,2);
assert.doesNotMatch(html,/place==='practice'\?startPractice\(\)/,'legacy play links must not spawn a drill');
assert.doesNotMatch(html,/id='explore-help'/,'no start-of-game movement tutorial');
if(html.includes('function startPractice')){
 const t=JSON.parse(fs.readFileSync('kakariko-reference/verify-data.json','utf8')), ledge=JSON.parse(html.match(/const sourceLedges=(.*?);\n/)[1]), r=new RegExp(html.match(/const terrainOverlay=\/(.*?)\//)[1]);
 const c=vm.createContext({sourceLedges:ledge,parts:t.parts.map(p=>[p[0],p[1],r.test(p[0])?[]:p[2],p[3]]),performance:{now:()=>1000}});
 const s=vm.runInContext(html.slice(html.indexOf('function buildWalkWorld('),html.indexOf('const walkWorld='))+'\nconst w=buildWalkWorld(parts,new Set());w.step(w.at(3,-3),0,-1.11);',c);
 assert.ok(!s.reason&&!s.drop&&Math.abs(s.z+4.11)<.001);
}
console.log('Sparring reach, vertical offset, turn-away miss, hit window, guard facing, dodge, pause cancellation, and completion verified.');
