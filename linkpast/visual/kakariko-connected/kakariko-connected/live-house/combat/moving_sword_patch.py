"""Apply after action_motion_patch; original contact timeline and input remain unchanged."""
from pathlib import Path
from combat.sword_variation_patch import modify
HERE=Path(__file__).resolve().parent

def actor(s):
    if 'function movingSwordPace(' in s:return s
    getter="""  get actionPace(){
   if(mode==='propLift'||mode==='propThrow')return 0;
   const a=sequence?.entries[0];
   if(!a||!SWORD_CATALOG[mode]||mode==='jumpCut')return 1;
   // Keep the base planted through the blade's contact; ease out through
   // the authored recovery instead of sliding at normal walk speed.
   const u=a.recovery?Math.min(1,a.time/.18):0;
   return u*u*(3-2*u);
  }"""
    return modify(s,[
      ("const oot='gPlayerAnim_link_';",(HERE/'moving-sword.js').read_text()+"\nconst oot='gPlayerAnim_link_';"),
      (" const origin=skinned[0].skeleton.bones.find(", """ const swordGait=movingSwordLayer(T,skinned[0].skeleton.bones,names,
  [ready.walk,oot+'anchor_back_walk',oot+'fighter_side_walkL_long',oot+'fighter_side_walkR_long']);
 const origin=skinned[0].skeleton.bones.find("""),
      (getter,"  get actionPace(){return movingSwordPace(mode,sequence?.entries[0]);}"),
      ("   mix.update(marker?.event==='prop.throw'?marker.dt:dt);root.updateMatrixWorld(true);", """   swordGait.restore();
   mix.update(marker?.event==='prop.throw'?marker.dt:dt);
   swordGait.update({x,z,yaw,dt:elapsed,moving,active:!override&&!!shot&&mobileCuts.has(liveMode),
    disabled:!!override||drop||carrying||held||['roll','land','jumpCut','spinCut','propLift','propThrow'].includes(liveMode)});
   root.updateMatrixWorld(true);"""),
    ])

def apply(s):
    if "actor.js?motion=2" in s:return s
    return modify(s,[("actor.js?motion=1","actor.js?motion=2")])

if __name__=='__main__':
    import sys
    root=Path(sys.argv[1])
    for file,patch in ((root/'index.html',apply),(root/'young/actor.js',actor)):
        old=file.read_text()
        result=patch(old)
        if result!=old:file.write_text(result)
