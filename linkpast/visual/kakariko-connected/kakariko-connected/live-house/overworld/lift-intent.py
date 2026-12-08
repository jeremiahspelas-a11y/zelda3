"""Prefer the liftable Link aims at; preserve existing resource/throw/hand code."""
import argparse
from pathlib import Path

def apply(s):
    if 'function chooseLiftIntent(' in s:
        return s
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:110],s.count(a))
        s=s.replace(a,b,1)
    one('const conn=(()=>{',Path(__file__).with_suffix('.js').read_text()+'\nconst conn=(()=>{')
    one('function hit(x,z,y){for(const p of localBlocks(x,z)){if(removed.has(p.i))continue;',
        'function hit(x,z,y,ignorePart=null){for(const p of localBlocks(x,z)){if(p.i===ignorePart||removed.has(p.i))continue;')
    one(""" function nearDungeonPot(range=.89){
  return indoorPots(syncIndoorObjects()).filter(p=>!dungeonPotsGone.has(potKey(p))&&dungeonPotReach(walker,p,linkYaw,range))
   .sort((a,b)=>Math.hypot(a.x-walker.x,a.z-walker.z)-Math.hypot(b.x-walker.x,b.z-walker.z))[0]??null;
 }""",""" function potLiftIntent(range=.98){
  const clear=(p,ux,uz,d)=>{
   const target=potKey(p);
   const outside=()=>null;
   const h=dungeonContext===260?findLinkHome():null;
   const test=h?(x,z)=>{
    if(x<=h.x0+.245||x>=h.x1-.245||z<=h.back+.255||z>=h.door-.045||
      linkHomeFloorBlocked(h,x,z,.018,(o,i)=>housePotRemoved(o,i)||o.kind==='pot'&&target==='37:'+(41+2*i)))return null;
    return h.y;
   }:scene?(x,z)=>free(scene,x,z,.015)?.y??null:outside;
   // Original cellar/well props are included in their collision tiles;
   // sample to the body edge, not inside the target tile.
   const edge=h?.model?.id==='link-home'?.065:(p.radius??.26)*1.41+.03;
   return liftContactPath(walker,ux,uz,d,edge,test);
  };
  return {range,level:.30,clear};
 }
 function confirmPotLift(p,range=.98){
  if(!p||!dungeonContext||indoorObjectRoom()!==dungeonContext||dungeonPotsGone.has(potKey(p)))return null;
  return liftIntent(walker,linkYaw,p,potLiftIntent(range));
 }
 function nearDungeonPot(range=.98){
  const props=indoorPots(syncIndoorObjects()).filter(p=>!dungeonPotsGone.has(potKey(p)));
  return chooseLiftIntent(walker,linkYaw,props,potLiftIntent(range))?.prop??null;
 }
 function faceLift(aim){
  if(!aim)return false;
  // Rotate the actor only; never move the feet, camera, or actual object.
  linkYaw=aim.heading;dirty=true;return true;
 }""")
    one(" function liftDungeonPot(p){\n  if(dungeonPendingPot||dungeonHeld||dungeonFlight)return false;",
        " function liftDungeonPot(p){\n  if(dungeonPendingPot||dungeonHeld||dungeonFlight)return false;\n  const aim=confirmPotLift(p);if(!aim)return false;")
    one("""   if(!touchActor.action('propLift'))return false;
   dungeonPendingPot={mode:'lift',p};""","""   if(!touchActor.action('propLift'))return false;
   faceLift(aim);dungeonPendingPot={mode:'lift',p};""")
    one("   if(dungeonPotReach(walker,a.p,linkYaw,1.02)&&touchActor?.action('propLift'))dungeonPendingPot={mode:'lift',p:a.p};",
        "   const aim=confirmPotLift(a.p,1.02);\n   if(aim&&touchActor?.action('propLift')){faceLift(aim);dungeonPendingPot={mode:'lift',p:a.p};}")
    one("   if(dungeonPotReach(walker,a.p,linkYaw,1.05))removeDungeonPot(a.p,true);",
        "   if(confirmPotLift(a.p,1.04))removeDungeonPot(a.p,true);")
    one(" function nearbyProp(mode){\n  if(!propOutdoors())return null;initProps();",
        """ function outdoorLiftIntent(range=1.27){
  return {range,level:.31,clear:(o,ux,uz,d)=>{
   // ROM liftables reserve square sprite-footprint cells; don't test through those cells.
   const edge=o.rec?(o.rec[3]/32)/Math.max(Math.abs(ux),Math.abs(uz))+.028:o.lesson?(o.kind==='boulder'?.60:.49):.07;
   const probe=(x,z)=>{
    if(wideLight?.isWide(x,z))return wideLight.canStand(x,z,.015)?wideLight.height(x,z):null;
    const area=areaAt(x,z);if(area)return free(area,x,z,.015)?.y??null;
    const y=walkWorld.height(x,z);
    return y===null||walkWorld.hit(x,z,y,o.i??null)?null:y;
   };
   return liftContactPath(walker,ux,uz,d,edge,probe);
  }};
 }
 function confirmOutdoorLift(o,range=1.27){
  if(!o||!propOutdoors()||o.gone||removed.has(o.i)||o.rec&&!wideLight?.canClearProp(o.rec))return null;
  return liftIntent(walker,linkYaw,o,outdoorLiftIntent(range));
 }
 function nearbyProp(mode){
  if(!propOutdoors())return null;initProps();
  if(mode==='lift'){
   const candidates=(propInVillage()?[...nativeProps,...propSample]:propWide()).filter(o=>!o.gone&&!removed.has(o.i));
   return chooseLiftIntent(walker,linkYaw,candidates,outdoorLiftIntent())?.prop??null;
  }""")
    one(" function interactProp(){", " function interactProp(selected=null){")
    one("  const o=nearbyProp('lift');if(!o)return false;", "  const o=selected??nearbyProp('lift'),aim=confirmOutdoorLift(o);if(!aim)return false;")
    one("""  if(!touchActor.action('propLift'))return false;
  propPending={mode:'lift',o};return true;""","""  if(!touchActor.action('propLift'))return false;
  faceLift(aim);propPending={mode:'lift',o};return true;""")
    one("   if(propOutdoors()&&propFacing(walker,linkYaw,o)&&touchActor?.action('propLift'))propPending={mode:'lift',o};",
        "   const aim=confirmOutdoorLift(o,1.31);\n   if(aim&&touchActor?.action('propLift')){faceLift(aim);propPending={mode:'lift',o};}")
    one("   const {o}=propPending;propPending=null;if(!propOutdoors()||!propFacing(walker,linkYaw,o)||!eraseProp(o))return;",
        "   const {o}=propPending;propPending=null;if(!confirmOutdoorLift(o,1.32)||!eraseProp(o))return;")
    one("  if(lift)candidates.push({d:Math.hypot(lift.x-walker.x,lift.z-walker.z),label:lift.kind==='bush'?'Lift bush':lift.kind==='stone'?'Lift light stone':'Lift heavy stone',call:interactProp});",
        "  if(lift)candidates.push({d:Math.hypot(lift.x-walker.x,lift.z-walker.z),label:lift.kind==='bush'?'Lift bush':lift.kind==='stone'?'Lift light stone':'Lift heavy stone',call:()=>interactProp(lift)});")
    one("const swordHeadingHeld=()=>swordFocused()",
        "const swordHeadingHeld=()=>propPending?.mode==='lift'||dungeonPendingPot?.mode==='lift'||swordFocused()")
    return s

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('index',type=Path)
    p.add_argument('--out',type=Path)
    a=p.parse_args()
    (a.out or a.index).write_text(apply(a.index.read_text()))
