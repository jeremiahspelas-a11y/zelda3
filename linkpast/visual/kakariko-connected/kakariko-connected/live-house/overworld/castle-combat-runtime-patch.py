"""Unify health and live guards only on supported castle floors."""
import argparse,re
from pathlib import Path
HERE=Path(__file__).parent

def apply(s,solver):
 if 'function makeCastleVitals()' in s:return s
 def one(a,b):
  nonlocal s
  if s.count(a)!=1:raise ValueError((s.count(a),a[:125]))
  s=s.replace(a,b,1)
 # Wrap module-private names so 3D level scripts cannot collide.
 engine=re.sub(r'^export (const|function) ',r'\1 ',solver,flags=re.M)
 solver='const castleSoldierSystem=(()=>{\n'+engine+'''
return {castleSoldierSpawns,makeCastleSoldiers,castleSoldierMotion};
})();
const {castleSoldierSpawns,makeCastleSoldiers,castleSoldierMotion}=castleSoldierSystem;'''
 one('const conn=(()=>{','\n'+solver+'\n'+(HERE/'castle-vitals.js').read_text()+'\n// Every enemy group shares the same HUD and cooldown.\nconst conn=(()=>{')
 a=s.index(' const knifeTargeting=makeKnifeTargeting();');b=s.index(' function drawDungeonObjects(',a)
 s=s[:a]+(HERE/'castle-combat-runtime.js').read_text()+s[b:]
 one('function makeKnifeEncounter(s,projectZ,free,random=Math.random){\n const mobs=KNIFE_ANCHORS.map','function makeKnifeEncounter(s,projectZ,free,random=Math.random,roster=KNIFE_ANCHORS){\n const mobs=roster.map')
 one(' const writeAdventure=d=>globalThis.localStorage.setItem(adventureKey,JSON.stringify(d));',
     ' const castleVitals=makeCastleVitals();\n const writeAdventure=d=>{globalThis.localStorage.setItem(adventureKey,JSON.stringify(d));castleVitals.sync(d);};')
 one("let wellNotice='';","castleVitals.sync(lightSave.get().data);\n let wellNotice='';")
 one('const allowed=()=>!knifeState?.loss','const allowed=()=>!castleVitals.defeated')
 one('if(scene.id===85&&knifeState?.bodyMove(q,a))','if((scene.id===85||scene.id===97)&&castleBodyMove(q,a))')
 one("locked?'Locked':scene?.id===85?'Target':'Center'","locked?'Locked':[85,97].includes(scene?.id)?'Target':'Center'")
 one("  const hearts=Number.isInteger(s.life8)?s.life8:24;\n  next.life8=Math.min(24,hearts+(id===227?56:8));",
     "  next.life8=applyCastleHeartPickup(s,id===227?56:8);")
 one(' function refresh(){if(!worldReady)return;\n refreshLinkRoof();',' function refresh(){if(!worldReady)return;\n knifeHudSync();refreshLinkRoof();')
 one('  for(const a of anchors)if(a.ready){','  for(const a of anchors)if(a.ready&&a.name.startsWith(\'73-\')){')
 one('<title>', '''<style>.castle-hearts{display:flex;flex-wrap:wrap;align-items:center;gap:2px;width:max-content;max-width:min(53vw,235px)}.castle-hearts i{position:relative;font:normal 22px/.96 system-ui;width:22px;height:22px;text-align:center;color:#6a3839;text-shadow:0 1px 1px #000}.castle-hearts i:before,.castle-hearts i:after{content:'♥';position:absolute;inset:0}.castle-hearts i:after{color:#ff7662;clip-path:inset(0 var(--health-cap) 0 0);text-shadow:0 1px 1px #5d1008}#knife-fight-hud button{background:#592924;color:#fff4da;border:1px solid #faa37a;border-radius:6px}</style><title>''')
 return s

if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('index',type=Path);p.add_argument('solver',type=Path)
 a=p.parse_args();a.index.write_text(apply(a.index.read_text(),a.solver.read_text()))
