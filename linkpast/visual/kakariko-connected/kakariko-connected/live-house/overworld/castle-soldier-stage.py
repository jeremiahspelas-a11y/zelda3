"""Prepare only the two castle soldier renderer adapters (private GLBs stay in Studio)."""
from pathlib import Path
import runpy
HERE=Path(__file__).parent
def stage(dist):
    dist=Path(dist)
    common=(dist/'connected-village/castle-knife-guard/knife-guard-actor.js').read_text()
    if 'function makeKnifeMotionDirector()' not in common:
        common=runpy.run_path(str(HERE/'knife-guard-motion.py'))['patch_actor'](common)
    common=common.replace("hurt:['Alert',1], defeat", "hurt:['Alert',1], parry:['Combat_Stance',1], defeat").replace(
        "hurt:.08,defeat", "hurt:.08,parry:.08,defeat").replace(
        "mode==='hurt'?-Math.sin", "(mode==='hurt'||mode==='parry')?-Math.sin")
    out=dist/'connected-village/castle-soldier'
    out.mkdir(exist_ok=True)
    # Each variant retains its own three-mixer state and texture atlas. Lazy
    # construction avoids fetching Blue when its physical wing is not loaded.
    common=common.replace("importPalaceGuard(gl,program,attr,restore)", "importSoldier(gl,program,attr,restore,variant)").replace(
        "'../../castle-guard-studio/knife-guard.glb'", "'../../castle-guard-studio/'+variant+'.glb'").replace(
        'buildStudioGear("knife-guard")','buildStudioGear(variant)')
    (out/'actor.mjs').write_text(common+"""
export function importCastleSoldier(gl,p,attr,restore,onReady=()=>{}){
 const actors=new Map(),pending=new Set();let error=null;
 return {
  preload(variant){
   if(!['green-soldier','blue-soldier'].includes(variant)||actors.has(variant)||pending.has(variant))return;
   pending.add(variant);
   void importSoldier(gl,p,attr,restore,variant).then(a=>{actors.set(variant,a);onReady(variant);})
    .catch(e=>{error=e;console.warn('Castle soldier rig could not load',e);});
  },
  ready(variant){return actors.has(variant);},
  get error(){return error;},
  draw(time,mob){
   this.preload(mob.variant);
   const a=actors.get(mob.variant);if(!a)return false;
   a.draw(time,mob);return true;
  },
 };
}
""")
    (out/'engine.mjs').write_text((HERE/'castle-soldier-engine.mjs').read_text())
    return out

if __name__=='__main__':
    import argparse
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('dist',type=Path)
    print(stage(p.parse_args().dist))
