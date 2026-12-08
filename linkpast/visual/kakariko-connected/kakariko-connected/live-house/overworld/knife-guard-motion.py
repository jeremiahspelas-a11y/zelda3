"""Post-stage Knife Guard rendering only. Does not change encounter physics or assets."""
from pathlib import Path
SRC = Path(__file__).with_suffix('.mjs')
MARKER = 'function makeKnifeMotionDirector()'
def replace(s,a,b):
    if s.count(a)!=1:
        raise ValueError((a[:120],s.count(a)))
    return s.replace(a,b,1)
def patch_html(s):
    if 'motion:knifeMotion(m)' in s:
        return s
    s=replace(s, "import('./castle-knife-guard/knife-guard-actor.js')", "import('./castle-knife-guard/knife-guard-actor.js?motion=1')")
    return replace(s, """   if(!m||!m.hp&&(!m.death||(m.death&4)))continue;
   const clip=m.hp&&m.phase==='walk'&&!m.stun?'Walking':'Idle';
   knifeActor.draw(m.age/60,{...m,clip});knifeDrawn++;""", """   if(!m||!m.hp&&!m.death)continue;
   // Native contact/recoil timers determine the look, never attack playback.
   knifeActor.draw(now*.001,{...m,motion:knifeMotion(m)});knifeDrawn++;""")
def patch_actor(s):
    if MARKER in s:
        return s
    s=replace(s,"if(studioClip){","""if(Array.isArray(studioClip)){
   // One shared rig is sampled for two guards: explicitly set every used clip's
   // local time and weight each time instead of cross-fading shared actions.
   const weights=new Map(studioClip.map(p=>[p.name,p]));
   for(const anim of asset.animations){
    const prior=mix.existingAction(anim),p=weights.get(anim.name);
    if(!p){if(prior)prior.enabled=false;continue;}
    const act=prior??mix.clipAction(anim);
    act.enabled=true;act.paused=true;act.time=p.time%anim.duration;
    act.setEffectiveWeight(p.weight).play();
   }
   mix.update(0);
  }else if(studioClip){""")
    s=replace(s," mix.setTime(t);root.updateMatrixWorld(true);"," if(!Array.isArray(studioClip))mix.setTime(t);root.updateMatrixWorld(true);")
    s=replace(s," const poses=new Map();",""" const motion=makeKnifeMotionDirector();
 const poses=new Map();""")
    s=replace(s,"""   const tick=Math.floor(time*15);
   const poseKey=spot.clip??'Idle';""","""   const tick=Math.floor(time*20);
   const motionPlan=motion(tick/20,spot);
   const poseKey=spot.index??0;""")
    s=replace(s,"""    if(sample?.tick!==tick){
     rig.pose(tick/15,false,poseKey);""","""    if(sample?.tick!==tick||sample.mode!==motionPlan.mode){
     rig.pose(tick/20,false,motionPlan.clips);
     const root=rig.hip.getWorldPosition(new T.Vector3());
     const tilt=new T.Euler(-motionPlan.lean,0,motionPlan.fall,'ZXY');""")
    s=replace(s,"""       src[j]=position.x-rig.center.x;src[j+1]=position.y;src[j+2]=position.z-rig.center.z;
       src[j+3]=normal.x;src[j+4]=normal.y;src[j+5]=normal.z;""","""       // NPC position comes from floor/ROM motion, not from clip root travel.
       position.x-=root.x;position.z-=root.z;
       position.applyEuler(tilt);normal.applyEuler(tilt);
       src[j]=position.x;src[j+1]=position.y;src[j+2]=position.z;
       src[j+3]=normal.x;src[j+4]=normal.y;src[j+5]=normal.z;""")
    s=replace(s,"sample={tick,bottom,buffers};","sample={tick,bottom,buffers,mode:motionPlan.mode};")
    s=replace(s,"[tick,poseKey,spot.x,spot.y,spot.z,spot.yaw]","[tick,poseKey,motionPlan.mode,spot.x,spot.y,spot.z,spot.yaw]")
    return SRC.read_text()+"\n"+s
if __name__=='__main__':
    import argparse
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('html',type=Path)
    p.add_argument('actor',type=Path)
    a=p.parse_args()
    html=patch_html(a.html.read_text());actor=patch_actor(a.actor.read_text())
    a.html.write_text(html);a.actor.write_text(actor)
