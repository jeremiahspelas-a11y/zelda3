from pathlib import Path
import json
import re
import struct
import subprocess
import sys
from starter_gear_patch import actor,apply,HERE
from extract_starter_gear import gear

dist,rom,upstream=sys.argv[1:]
d=Path(dist)
ah=actor((d/'young/actor.js').read_text())
ih=apply((d/'index.html').read_text())
assert actor(ah)==ah
assert apply(ih)==ih
assert 'touchActor?.guardPlanted&&cameraMode' in ih
assert "rollingUntil>performance.now()||touchActor.guard(true)===false" in ih
assert "get actionPace(){return this.guardPlanted?0:movingSwordPace" in ah
assert 'get(GEAR_FILES' not in ah
subprocess.run(['node','--input-type=module','--check'],input=ah,text=True,check=True)
subprocess.run(['node','-e',"""const vm=require('node:vm'),fs=require('node:fs'); const data=fs.readFileSync(0,'utf8');
for(const m of data.matchAll(/<script(?: type="([^"]*)")?[^>]*>([\\s\\S]*?)<\\/script>/g)){
 if(m[1]==='importmap')continue;new vm.Script(m[2]);
}"""],input=ih,text=True,check=True)
ref=gear(rom,upstream)
with (d/'young/oot-22deba2f42229ddd.glb').open('rb') as f:
    f.seek(12);size=struct.unpack('<I',f.read(4))[0];f.read(4)
    skin=json.loads(f.read(size))
    labels=[m['name'] for m in skin['materials']]
    assert len([label for label in labels if re.match('^f3dlite_material[._]03[89]$',label)])==2
assert ref['shield']['palette'][2]==[131,131,246] and ref['sword']['palette'][1]==[255,255,74]
code="import * as T from "+repr((d/'young/vendor/three.module.min.js').resolve().as_uri())+";\n"
code+="const STARTER_PIXELS="+json.dumps(ref)+";\n"
code+="import {makeShieldSurfaces} from "+repr((HERE/'shield-surfaces.js').as_uri())+";\n"
code+=(HERE/'starter-gear.js').read_text().split('\n',2)[2]
code+="""
import assert from 'node:assert/strict';
const bones=['LeftHandLimb','RightHandLimb','BackLimb'].map(name=>{const b=new T.Bone();b.name=name;b.updateMatrixWorld(true);return b;});
const p=[],s=mountStarterGear(T,p,bones);
assert.ok(s.shieldTriangles>200&&s.shieldTriangles<850);
assert.ok(s.swordTriangles>30&&s.swordTriangles<120);
for(const part of p){
 assert.ok(part.p.array.every(Number.isFinite)&&part.n.array.every(Number.isFinite));
 const expect=part.gear==='shield-hand'?'RightHandLimb':part.gear==='sword-hand'?'LeftHandLimb':'BackLimb';
 assert.equal(part.bone.name,expect);
}
assert.equal(showStarterGear('shield-back',false,false),true);
assert.equal(showStarterGear('shield-back',true,true),false);
assert.equal(showStarterGear('shield-hand',false,true),true);
assert.equal(showStarterGear('legacy-gear',false,false),false);
console.log(s,'native shield face and mounts verified');
"""
subprocess.run(['node','--input-type=module'],input=code,text=True,check=True)
print('Actor/index syntax, actual ROM palettes, suppressed originals, and stationary guard hooks passed.')
