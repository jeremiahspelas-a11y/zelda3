"""Bring the hash-verified existing rig into the playable map without replacing its terrain."""
from pathlib import Path
import shutil,hashlib,re
root=Path(__file__).resolve().parents[2]/'young-link-import'

def young_link(s,out):
 src=root/'source'/'oot-22deba2f42229ddd.glb'
 dest=out.parent/'young'
 assert hashlib.sha256(src.read_bytes()).hexdigest()=='b61c061e59fb4cb0836c098e0b8569a44b2c43664b142e5a293220341272923c'
 dest.mkdir(exist_ok=True)
 shutil.copyfile(src,dest/src.name)
 # Unchanged original equipment geometry and textures; never staged to public GitHub.
 gear={
  'oot-446601280b83acb7.glb':'dfc778009a9a923c0890163c006e6c087c4d5d5741d40eb477fe1b68ca57e423',
  'oot-f9c057360cab4ee3.glb':'ef570087b636f672c13609f718bfc9741eac9697ad6e6c59da2b6da85dbf459f',
 }
 for file,checksum in gear.items():
  asset=root/'gear-source'/file
  assert hashlib.sha256(asset.read_bytes()).hexdigest()==checksum
  shutil.copyfile(asset,dest/file)
 for module in ('actor.js','equipment.js','original-gear.js'):
  shutil.copyfile(root/'web'/module,dest/module)
 def one(a,b):
  nonlocal s
  assert s.count(a)==1,(a[:130],s.count(a))
  s=s.replace(a,b,1)
 # The old actor no longer has a loader, fallback, shader, or payload in this game.
 for name in ('Link-Kakariko-Preview.glb','Link-Kakariko-Preview.blend','link-poses.json'):
  (out.parent/name).unlink(missing_ok=True)
 # Preserve old play links, not their retired actor downloads.
 retired=out.parent.parent/'play-link'
 retired.mkdir(exist_ok=True)
 for name in ('Link-Kakariko-Preview.glb','Link-Kakariko-Preview.blend','link-poses.json'):
  (retired/name).unlink(missing_ok=True)
 (retired/'index.html').write_text('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Play Kakariko</title><meta http-equiv="refresh" content="0;url=../connected-village/?play=village"><body><a href="../connected-village/?play=village">Play Kakariko as Young Link</a></body></html>\n')
 vend=out.parent.parent/'link-sculpt'
 for rel in ('vendor/three.module.min.js','vendor/three.core.min.js','vendor/GLTFLoader.js','vendor/LICENSE','utils/BufferGeometryUtils.js'):
  local=dest/rel
  local.parent.mkdir(exist_ok=True)
  shutil.copyfile(vend/rel,local)
 one('<style>#inside,#secret','<script type="importmap">{"imports":{"three":"./young/vendor/three.module.min.js"}}</script><style>#inside,#secret')
 a=s.index('uniform float linkSkin;')
 b=s.index(' if(mat>19.5',a)
 s=s[:a]+'attribute vec2 ootUv;varying vec2 vOotUv;varying vec3 vcolor;\nvoid main(){vec3 p=pos,N=norm;\n'+s[b:]
 a=s.index('// Read the pinned glTF vertex attributes')
 b=s.index('const norm3=',a)
 s=s[:a]+(root/'web'/'menu.js').read_text()+'\n'+s[b:]
 s,n=re.subn(r"statCard.innerHTML='[^']*';", "statCard.innerHTML='<h2>Young Link · Ocarina of Time</h2><p>The N64 character and its original animation library. Link is scaled to about 0.95 m to the cap tip for this village, against a 2.08 m house doorway.</p><p>Movement, ledge drops and camera controls are playable. Other clips can be previewed in Young Link animations; that does not enable combat or gear.</p><form method=dialog><button>Close</button></form>';",s)
 assert n==1
 one('vcolor=color;world=p;normal=N;', 'vOotUv=ootUv;vcolor=color;world=p;normal=N;')
 one('varying vec3 vcolor;varying vec3 world;varying vec3 normal;varying float kind;', 'uniform sampler2D ootTex;uniform float ootMapOn,ootAlpha;varying vec2 vOotUv;varying vec3 vcolor;varying vec3 world;varying vec3 normal;varying float kind;')
 one('vec3 col=vcolor;float surfaceGloss=-1.;','vec3 col=vcolor;if(ootMapOn>.5){vec4 raw=texture2D(ootTex,vOotUv);if(raw.a<ootAlpha)discard;col*=raw.rgb;}float surfaceGloss=-1.;')
 one("if(cameraMode==='third'&&!interior&&linkGameState.asset)drawRiggedLink(clock);",
 """if(cameraMode==='third'&&!interior){
  if(!ocarinaActor)loadYoungLink();else{
  const info=ocarinaActor.draw(clock,{x:walker.x,y:visualHeight(walker),z:walker.z,yaw:linkYaw,moving:linkMoving,running:fastMode||cameraKeys.has('shift')||Math.hypot(joy.x,joy.z)>.84,drop:!!walker.drop,onEvent:conn.linkEvent});
  ocarinaReadout.textContent=info.clip.replace('gPlayerAnim_link_','').replaceAll('_',' ');
 }}""")
 one("if(!interior&&now-lastSourceFrame>(zoom>2?50:150))", "if(!interior&&now-lastSourceFrame>(ocarinaActor&&cameraMode==='third'?33:zoom>2?50:150))")
 return s
