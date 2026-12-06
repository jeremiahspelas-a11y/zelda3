from pathlib import Path
def add_world(s):
 p=Path(__file__).resolve().parents[1]/'atlas'
 def one(a,b):
  nonlocal s
  assert s.count(a)==1,(a[:120],s.count(a))
  s=s.replace(a,b,1)
 one('<style>#combined-sprite-map','<style>'+(p/'full_atlas.css').read_text()+'</style><style>#combined-sprite-map')
 one(" const display=document.createElement('button');",(p/'full_atlas.js').read_text()+"\n const display=document.createElement('button');")
 one('document.body.append(dialog,fade,spriteAtlas);','document.body.append(dialog,fade,spriteAtlas,globalMap);')
 one("  H(controls,'button','','Overlay on terrain','atlas-preview').type='button';","  H(controls,'button','','Overlay on terrain','atlas-preview').type='button';\n  H(controls,'button','','Full overworld','atlas-world').type='button';")
 one("  spriteAtlas.querySelector('#atlas-close').onclick=()=>spriteAtlas.close();","  spriteAtlas.querySelector('#atlas-close').onclick=()=>spriteAtlas.close();\n  spriteAtlas.querySelector('#atlas-world').onclick=()=>{spriteAtlas.close();openFullAtlas();};")
 one("['Combined sprite map',openAtlas],['Back","['Combined sprite map',openAtlas],['Full overworld',()=>openFullAtlas()],['Back")
 one("openTrail,openAtlas,bindAtlasOverlay","openTrail,openAtlas,openFullAtlas,bindAtlasOverlay")
 one("if(atlasHint==='1')requestAnimationFrame(()=>conn.openAtlas());","if(atlasHint==='1')requestAnimationFrame(()=>conn.openAtlas());\nif(atlasHint==='world'||atlasHint==='dark')requestAnimationFrame(()=>conn.openFullAtlas(atlasHint==='dark'?'dark':'light'));")
 return s
