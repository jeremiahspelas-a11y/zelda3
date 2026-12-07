import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const r='kakariko-connected/live-house/',b='kakariko-reference/private-site/dist/connected-village/world/';
const read=n=>fs.readFileSync(r+n,'utf8');
const {kit,owns,mesh}=vm.runInNewContext(read('overworld/link-yard-fence.js')+'\n'+read('environment/kit.js')+`
 const v=[],s={id:44,ox:96,oz:32};environmentKit(s,LINK_YARD_FENCE,v,(q,n,c,m)=>{
 for(const i of [0,1,2,0,2,3])v.push(...q[i],...c,m,...n);
 },null,(x,z)=>.5+x*.02).fence();
 ({kit:LINK_YARD_FENCE,owns:linkYardFenceOwns,mesh:v});`);
const rom=fs.readFileSync(b+'light-field.bin');
assert.equal(kit.posts.length,10);assert.equal(kit.rails.length,1);
const proof=JSON.parse(execFileSync('python',['-c',`
from PIL import Image
import json,sys
im=Image.open(sys.argv[1]).convert('RGB')
posts=json.loads(sys.argv[2]);colors=set(tuple(a) for a in json.loads(sys.argv[3]))
print(json.dumps([sum(px in colors for px in im.crop((2048+x,2560+z,2056+x,2576+z)).getdata()) for x,z in posts]))
`,b+'overworld-light.png',JSON.stringify(kit.posts),JSON.stringify(kit.postStyle.palette)],{encoding:'utf8'}));
assert(proof.every(n=>n>57),'every emitted post is confirmed by 58+ original timber pixels');
for(const [px,pz] of [...kit.posts,[56,256]])for(let j=0;j<2;j++){
 const u=256+px/8,w=320+pz/8+j,k=rom[w*512+u];
 assert.equal(k,0x27);assert(owns(u,w,k));assert(!owns(u,w,0x50));
}
for(const [px,pz] of kit.posts){
 const x=96+(px+4)/16,z=32+(pz+13)/16;
 assert(mesh.some((v,i)=>i%10===0&&Math.hypot(v-x,mesh[i+2]-z)<.19&&Math.abs(mesh[i+1]-(.5+x*.02))<.008));
}
assert(!owns(278,352,0x27),'house threshold and surrounding props not taken over');
console.log('Screen 44: ten original 0x27 stakes and one evidenced rail reuse the approved round timber kit; collision untouched.');
