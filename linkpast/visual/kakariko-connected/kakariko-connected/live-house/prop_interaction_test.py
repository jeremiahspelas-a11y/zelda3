"""Validate both postcompile passes and the source-backed lift-tier/dead reckoning gates."""
from pathlib import Path
import json
import struct
import subprocess
import sys
from prop_interaction_patch import apply, apply_actor, HERE

base = Path(sys.argv[1])
html = apply((base/'index.html').read_text())
actor = apply_actor((base/'young/actor.js').read_text())
assert apply(html) == html and apply_actor(actor) == actor
js = (HERE/'prop_interaction.js').read_text().split(' const nativeProps=[];', 1)[0]
js += """
import assert from 'node:assert/strict';
assert.equal(propAction('bush',0,'lift'),true);
assert.equal(propAction('bush',0,'cut'),true);
assert.equal(propAction('stone',0,'lift'),false);
assert.equal(propAction('stone',1,'lift'),true);
assert.equal(propAction('stone',2,'cut'),false);
assert.equal(propAction('boulder',1,'lift'),false);
assert.equal(propAction('boulder',2,'lift'),true);
assert.equal(propAction('not-a-prop',2,'lift'),false);
assert.equal(propAction('bush',NaN,'lift'),false);
const p={x:0,y:0,z:0};
assert.equal(propFacing(p,0,{x:0,y:0,z:1}),true);
assert.equal(propFacing(p,0,{x:0,y:0,z:-1}),false);
assert.equal(propFacing(p,0,{x:0,y:1,z:1}),false);
assert.equal(propFacing(p,0,{x:0,y:0,z:1.41}),false);
assert.equal(propFacing(p,0,{x:0,y:0,z:1.41},1.47),true);
"""
subprocess.run(['node','--input-type=module'],input=js,text=True,check=True)
subprocess.run(['node','--input-type=module','--check'],input=actor,text=True,check=True)
subprocess.run(['node','-e',"""const vm=require('node:vm'),fs=require('node:fs'); const data=fs.readFileSync(0,'utf8');
for(const m of data.matchAll(/<script(?: type="([^"]*)")?[^>]*>([\\s\\S]*?)<\\/script>/g)){
 if(m[1]==='importmap')continue;new vm.Script(m[2]);
}"""],input=html,text=True,check=True)
with open(base/'young'/'oot-22deba2f42229ddd.glb','rb') as f:
    f.seek(12)
    size = struct.unpack('<I', f.read(4))[0]
    f.read(4)
    gltf = json.loads(f.read(size))
names = {a['name'] for a in gltf['animations']}
assert {'gPlayerAnim_link_normal_'+s for s in ('carryB_free','carryB_wait','throw_free','walk_free','run_free')} <= names
assert sum(n['name'].endswith('HandLimb') for n in gltf['nodes'] if 'name' in n) == 2
assert len(gltf['animations']) == 573
wide_rule = html[html.index(' const removedNativePropCells=new Set();'):html.index(' const cellarBushRemoved=(x,z)=>')]
rom_catalog = html.split('const ROM_PROP=', 1)[1].split(';\nconst ROM_PROP_MODE=', 1)[0]
wide_info = html.split('const WIDE_LIGHT=', 1)[1].split(';\n', 1)[0]
private_cells = (base/'world/light-field.bin').read_bytes()[:512**2]
head = 'const propCatalog='+json.dumps({'screens':json.loads(rom_catalog)['screens']})+';\n'
head += 'const old=new Set('+json.dumps(json.loads(wide_info)['legacy'])+');\n'
head += 'const bytes=Uint8Array.from(Buffer.from('+repr(private_cells.hex())+', "hex"));\n'
head += """import assert from 'node:assert/strict';
const N=512,cell=(i,j)=>bytes[j*N+i];
const eastPocket=null,vestCell=()=>false,ramparts=null,roses=null;
const cellarBush={cells:[]};
"""
proof = """
let tested=0;
for(const screen of Object.keys(propCatalog.screens)){
 if(old.has(+screen))continue;
 for(const rec of propCatalog.screens[screen]){
  const [kind,u,v,w,k]=rec;if(kind==='pile')continue;
  if(!canClearProp(rec))continue;const original=Buffer.from(bytes);
  const keys=propCellProof(rec);assert.equal(keys.length,(w/8)**2);
  assert.equal(canClearProp([...rec]),false); // identity/certification gate
  assert.equal(clearProp(rec),true);assert.equal(clearProp(rec),false);
  assert.equal(propRemoved(rec),true);
  assert.equal(removedNativePropCells.size,keys.length);
  for(let key of keys)assert.equal(bytes[key],k);
  restoreProp(rec);assert.equal(propRemoved(rec),false);
  assert.equal(Buffer.compare(original,Buffer.from(bytes)),0);
  tested++;
 }
}
assert.ok(tested>100,'Wide-world audited sample unexpectedly small');
console.log('Exact certified prop-cell overlays verified against the compiled private ROM field:',tested);
"""
subprocess.run(['node','--input-type=module'],input=head+wide_rule+proof,text=True,check=True)
print('Both postcompile transforms are idempotent and syntax-valid; strength, range, facing, source clips and hand joints passed.')
