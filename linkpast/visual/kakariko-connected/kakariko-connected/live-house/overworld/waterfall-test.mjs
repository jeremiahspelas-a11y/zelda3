import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
const p='kakariko-connected/live-house/';
const meta=JSON.parse(execFileSync('python',['-c',`
from pathlib import Path
from PIL import Image
import numpy as np,json
from overworld.waterfall import compile_waterfall
d=Path('../../kakariko-reference/private-site/dist/connected-village/world')
b=np.frombuffer((d/'light-field.bin').read_bytes(),dtype=np.uint8).reshape(6,512,512)
print(json.dumps(compile_waterfall(b[0],b[4],np.asarray(Image.open(d/'overworld-light.png').convert('RGB')))))
`],{cwd:p,encoding:'utf8'}));
const fit=vm.runInNewContext(fs.readFileSync(p+'overworld/waterfall.js','utf8')+'\nmakeZoraDrop(meta,-32,-128)',{meta});
assert.equal(meta.upperY,3.08); assert.equal(Math.round((meta.toeY-meta.lowerY)*100),12);
assert.equal(fit.override(462,109),null);
assert.equal(fit.override(462,115),2.28);
assert.equal(fit.override(456,127),fit.override(456,128),'stream keeps level at screen boundary');
assert.equal(fit.override(462,130),null);
let low=0;
const B=fs.readFileSync('kakariko-reference/private-site/dist/connected-village/world/light-field.bin');
for(let j=0;j<512;j++)for(let i=0;i<512;i++){
 const y=fit.override(i,j);
 if(y===null)continue;
 assert.equal(B[j*512+i],8);low++;
}
assert.equal(low,84);
const geo=[],put=(q,n,c,k)=>geo.push({q,n,k});
fit.render(23,put);assert.equal(geo.length,0);
fit.render(15,put);assert.equal(geo.length,4);
const cliff=geo.filter(f=>f.k===11);
assert.ok(cliff.every(({q,n})=>n.join()==='0,0,1'&&q.every(v=>v[2]===-70.5)));
assert.equal(Math.max(...cliff.flatMap(({q})=>q.map(v=>v[1]))),meta.upperY);
assert.ok(Math.min(...cliff.flatMap(({q})=>q.map(v=>v[1])))<meta.lowerY);
assert.equal(fit.replaceCell(462,115,put),false);
assert.equal(fit.replaceCell(462,114,put),true);
assert.equal(geo.at(-1).q[1][2],-70.5);
console.log('Native cascade crest and toe verified; bank walls vertical; 84 deep cells; same-body seam unchanged.');
