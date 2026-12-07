import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {approvedBushMesh} from './approved-bush.mjs';

const repo='kakariko-reference/private-site',rel='dist/connected-village/';
const app=fs.readFileSync(repo+'/'+rel+'index.html','utf8');
const wide=JSON.parse(app.match(/const WIDE_LIGHT=(.*);/)[1]);
const forest=JSON.parse(app.match(/const NATIVE_FOREST=(.*);/)[1]);
const props=JSON.parse(app.match(/const ROM_PROP=(.*);/)[1]);
const prefix='kakariko-connected/live-house/';
const box=[...props.sources.bush];
const stamp=JSON.parse(execFileSync('python',['-c',
 'from PIL import Image; import sys,json;x,z,w=map(int,sys.argv[2:]); print(json.dumps(list(Image.open(sys.argv[1]).convert("RGB").crop((x,z,x+w,z+w)).get_flattened_data())))',
 repo+'/'+rel+'world/overworld-light.png',...box],{encoding:'utf8'}));
const greens=[...new Map(stamp.filter(([r,g,b])=>g>r+35&&g>b+35).map(x=>[String(x),x])).values()].sort((a,b)=>a[1]-b[1]);
const mesh=approvedBushMesh(stamp,greens,8,'game'),high=approvedBushMesh(stamp,greens);
assert.deepEqual(mesh,props.models.bush,'the game catalog is built from the shared studio bush recipe');
assert(mesh.f.length<.16*high.f.length&&mesh.f.length<1150,'budget for repeated bush instances');
assert(mesh.c.every(c=>greens.some(k=>String(k)===String(c))));
assert(Math.max(...mesh.p.map(v=>v[1]))>.80&&Math.max(...mesh.p.map(v=>Math.abs(v[0])))<=.501);
assert.notDeepEqual(props.models.dryBush.c,mesh.c,'dry bushes keep their native variant');
const oakCount=forest.trees.filter(t=>t[3]==='oak').length+
  Object.values(wide.trees).flat().filter(t=>t[2]==='oak').length;
assert(oakCount>=700);
const ctx=vm.createContext({wide});
const names=['environment/radial-oak.js','environment/approved-oak.js','environment/village-trees.js','overworld/tree-fit.js'];
const {geometry,variant,fit,spokes}=vm.runInContext(names.map(n=>fs.readFileSync(prefix+n,'utf8')).join('\n')+
 '\n({geometry:promotedOakGeometry,variant:approvedOakVariant,fit:approvedOakFit,spokes:evenOakRootProfile})',ctx);
const profile=wide.radialOak;
assert.deepEqual(profile.barkPalette,[[99,82,49],[140,115,66],[173,148,99]]);
const model=variant(profile,1);
assert.equal(model,variant(profile,1),'reuse the indexed asset for matching world seeds');
assert.notDeepEqual(model[0].p,variant(profile,2)[0].p,'visible asymmetry is seeded, not random per load');
const n=model.reduce((v,m)=>v+m.f.length,0);
assert(n<1600);
const rays=spokes(profile.tips,1);
const wood=model[0].p;
for(const {a,r} of rays){
 const err=Math.min(...wood.filter(v=>v[1]<.05).map(([x,y,z])=>Math.hypot(x-r*Math.cos(a),z-r*Math.sin(a))));
 assert(err<.025,'all eight low-poly feet follow the original root sweep');
}
const t={x:20,z:30,y:1.3,radius:1.7,height:3.5,variant:1,crowns:[]};
const fitted=fit(profile,t,(x,z)=>1.3+.17*(x-20));
assert(fitted.flatMap(m=>m.p).every(v=>v.every(Number.isFinite)));
assert(fitted[0].p.some(v=>v[0]<19&&v[1]<1.3),'root ends follow local ground');
const flat=()=>1.3;
const maxRoot=m=>Math.max(...m[0].p.filter(p=>p[1]<1.35).map(([x,,z])=>Math.hypot(x-20,z-30)));
const unwidened=fit(profile,{...t,rootRadius:0},flat),wideRoot=fit(profile,{...t,rootSolid:()=>true},flat);
assert(maxRoot(wideRoot)>maxRoot(unwidened)*1.12,'existing root spokes radiate farther at base');
const routeSafe=fit(profile,{...t,rootSolid:()=>false},flat);
assert.equal(maxRoot(routeSafe),maxRoot(unwidened),'no added root reaches the protected walk corridor');
const cherry=fit(profile,{...t,family:'cherry',rootRadius:0},flat);
assert.deepEqual(JSON.stringify(cherry[1].p),JSON.stringify(unwidened[1].p),'pink uses same approved canopy topology and shape before scaling');
assert(cherry[1].c.every(c=>c[0]>c[1])&&unwidened[1].c.every(c=>c[1]>c[0]));
const faces=[];
geometry(profile,0,0,0,()=>0,(q,n,c,m)=>faces.push([q,n,c,m]),3);
const vertices=m=>new Set(faces.filter(f=>f[3]===m).flatMap(f=>f[0].map(String)));
// Hash the pre-existing shell, excluding the new underside wood tubes:
 // exact positions, winding, normals and order must match the approved art.
for(const [game,limit,sha] of [
 [true,672,'2930639d3e10ccd429499b1167fe8908c1215bee65aaf7e47e1bca169a1fdee9'],
 [false,7416,'1b3a49fcf2e29d7914c04a0e606570a693d656303088816ab9f3204366831d75']
]){
 const out=[];
 geometry(profile,0,0,0,()=>0,(q,n,c,m)=>out.push([q,n,c,m]),3,game);
 const shell=out.slice(0,limit).map(([q,n,c,m])=>[q,n,m]);
 const hash=createHash('sha256').update(JSON.stringify(shell,(_,v)=>typeof v==='number'?Math.round(v*1e6):v)).digest('hex');
 assert.equal(hash,sha,'original oak shell and eight roots have identical geometry');
 const branches=out.slice(limit);
 assert(branches.length>=(game?148:321)&&branches.every(([q,n,c,m])=>m===5),'real wood faces added inside silhouette');
 assert(branches.flatMap(f=>f[0]).every(p=>p[1]>1.72&&p[1]<2.75&&Math.hypot(p[0],p[2])<2));
 assert(branches.every(([q,n])=>{
  const u=q[1].map((p,i)=>p-q[0][i]),v=q[2].map((p,i)=>p-q[0][i]);
  const a=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  return a.reduce((t,c,i)=>t+c*n[0][i],0)>0;
 }),'underside branch winding faces outward');
}
const bark=vertices(5),cap=vertices(8);
assert([...bark].filter(v=>cap.has(v)).length>=72,'new crown remains welded to the existing trunk loop');
assert(app.includes('appendApprovedOak(APPROVED_OAK_PROFILE,t,wideLight.height,v,fit)'));
assert(app.includes('appendApprovedOak(APPROVED_OAK_PROFILE,t,(x,z)=>areaHeight(s,x,z),v)'));
assert(app.includes('approvedOakFit(APPROVED_OAK_PROFILE,t,ground).entries()'));
assert(app.includes("if(family==='oak'&&radialMode==='radial')"));
assert(app.includes('romPropDraw(ROM_PROP.models.bush,x,y,z,v,.53+.11*k)'));
const before=execFileSync('git',['-C',repo,'show','4d3afed:'+rel+'world/light-field.bin'],{maxBuffer:4*1024*1024});
assert.deepEqual(fs.readFileSync(repo+'/'+rel+'world/light-field.bin'),before);
console.log({oakCount,oakTriangles:n,bushes:props.counts.bush,studioBushTriangles:high.f.length,worldBushTriangles:mesh.f.length,nativeTerrainAndCollisionUnchanged:true});
