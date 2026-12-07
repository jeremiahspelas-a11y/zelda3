import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const here='kakariko-connected/live-house/';
const release='kakariko-reference/private-site/dist/connected-village/';
const html=fs.readFileSync(release+'index.html','utf8'),meta=JSON.parse(html.match(/const WIDE_LIGHT=(.*);/)[1]);
const b=fs.readFileSync(release+'world/light-field.bin');
const {field, policy}=vm.runInNewContext(
 ['underlay/sanctuary.js','overworld/field.js','underlay/terrain-policy.js'].map(n=>fs.readFileSync(here+n,'utf8')).join('\n')
 +'\n({field:makeWideLight(meta,b),policy:terrainUnderlayPolicy(meta)})',{meta,b});
assert(!policy.fallback(28),'Castle pocket is authored 3D, not auto raster');
assert(meta.bridge.screens.every(i=>!policy.fallback(i)));
const seen={grass:0,mint:0,other:0};
for(const i of [...meta.bridge.screens,28])field.mesh(field.segments[i],(q,n,c,k)=>{
 const [x,y,z]=q.reduce((a,b)=>a.map((v,j)=>v+b[j]/4),[0,0,0]);
 if(n[1]<.6)return;
 if(x>105&&x<115&&z>-23&&z<-11&&(k===1||k===0&&c[1]>c[0]+.065&&c[1]>c[2]+.095&&c[1]<.62))seen.grass++;
 if(x>93.3&&x<98.7&&z>14.3&&z<23.7){
  if(k===2)seen.mint++;
  else seen.other++;
 }
});
assert.ok(seen.grass>80&&seen.mint>150,JSON.stringify(seen));
const art=fs.readFileSync(here+'underlay/castle-ground.glsl','utf8');
assert.match(art,/if\(!referenceMode&&N\.y>\.60\)/);
assert.match(art,/coord\/vec2\(\.33,\.27\)/);
assert.match(html,/referenceMode\?1\.:min/);
const ref=html.indexOf('if(blend>.999){gl_FragColor=vec4(sprite,1.);return;}');
const end=html.indexOf('vec3 albedo=clamp(col*t,0.,1.)');
assert.ok(ref>0&&end>ref);
console.log('Castle ground footprint and exact Sprites early return:',seen);
