from pathlib import Path
import sys
base=Path(sys.argv[1] if len(sys.argv)>1 else 'dist/connected-village')
here=Path(__file__).resolve().parent
def patch(s,a,b):
 n=s.count(a);assert n==1,(a,n)
 return s.replace(a,b)
rules=base/'duel-rules.mjs'
old=rules.read_text()
s=old
s=patch(s,'export function makeCastleDuels(){','''// Each guard commits to a visible shield raise. There is an opening before
// it seats, and after it lowers; attacking suppresses defense until recovery.
export function updateGuardWard(m,now,p,threat){
 const facing=(a,b)=>Math.cos(yawDelta(a.yaw,face(a,b)));
 const invalid=!m.duelAware||m.duel||m.stun||!m.hp;
 if(invalid){m.wardStart=null;m.shieldBrace=0;return;}
 if(m.wardStart==null&&threat&&!m.parry&&!m.duelParry&&distance(m,p)<1.65&&facing(m,p)>.70&&now>=(m.wardAgain??0)
   &&m.footwork?.phase!=='warn'&&m.tacticsReady!==false){
  m.wardStart=now;m.wardAgain=now+(m.variant?1550:1830);
 }
 if(m.wardStart==null){m.shieldBrace=0;return;}
 const age=now-m.wardStart,end=m.variant?665:545;
 if(age>=end){m.wardStart=null;m.shieldBrace=0;return;}
 const x=clamp(Math.min(age/155,(end-age)/145),0,1);
 m.shieldBrace=x*x*(3-2*x);
}
export function makeCastleDuels(){''')
s=patch(s,'for(const m of mobs){m.duelAware=visible(m)&&distance(m,p)<2.15;}','''for(const m of mobs){
    // Guard recoil is not a loss of awareness, otherwise a sound parry
    // would instantly drop the very shield that was just hit.
    m.duelAware=m.hp>0&&!m.stun&&Math.abs(p.y-m.y)<.43&&distance(m,p)<2.15&&ops.clear(m,p);
    updateGuardWard(m,elapsed,p,ops.shieldThreat===true);
   }''')
s=patch(s,'m.duelAware&&m.tacticsReady!==false&&elapsed>=','m.duelAware&&!m.parry&&!m.duelParry&&m.shieldBrace<.1&&m.wardStart==null&&m.tacticsReady!==false&&elapsed>=')
s=patch(s,'if(!m.duelAware||m.tacticsParry===false||m.duel||m.parry||m.stun||profile.radial||profile.key===\'jumpCut\')return false;',"""if(!m.duelAware||(m.shieldBrace??0)<.80||m.duel||m.parry||m.duelParry||m.stun||
   Math.abs(m.y-p.y)>=.43||profile.radial||profile.key==='jumpCut')return false;""")
s=patch(s,'return d<=1.7&&(d<.01||Math.cos(yawDelta(m.yaw,face(m,p)))>=.60);','return d>.05&&d<=1.60&&Math.cos(yawDelta(m.yaw,face(m,p)))>=.64;')
h=base/'index.html'
html=patch(h.read_text(),old.replace('export ',''),s.replace('export ',''))
html=patch(html,"    path:(m,kind)=>m.variant?soldierActor?.blade(m.variant,kind):knifeActor?.attackPath,","    shieldThreat:touchActor?.swordDrawn===true,\n    path:(m,kind)=>m.variant?soldierActor?.blade(m.variant,kind):knifeActor?.attackPath,")
html=patch(html,'knifeParries++;m.duelParry=12;dungeonCue(\'enemy.soldier.parry\');guardWeaponTink();return true;',"""knifeParries++;m.duelParry=12;dungeonGuardCue('shield.block',m);guardWeaponTink();return true;""")
html=patch(html,"cb.cue?.('enemy.soldier.parry');cb.parry?.(m,tip);","if(cb.staged&&cb.blockCue)cb.blockCue(m);else cb.cue?.('enemy.soldier.parry');cb.parry?.(m,tip);")
html=patch(html,"{cue:dungeonCue,parry:guardWeaponTink,staged:true,defend}","{cue:dungeonCue,blockCue:m=>dungeonGuardCue('shield.block',m),parry:guardWeaponTink,staged:true,defend}")
html=patch(html,'The guard parried · circle or wait for the opening','Shield blocked · circle or strike after the guard lowers it')
html=patch(html,"padded('R','R: Hold shield; use the stick to aim, or strafe with Z lock','oot-r','Shield'","padded('Block','Hold to block. Use the stick to aim, or strafe with Z lock. Keyboard: C.','oot-r','Hold'")
html=patch(html,"phase==='guarding'?(swordFocused()?'Strafe':'Aim'):'Shield'","phase==='guarding'?(swordFocused()?'Strafe':'Aim'):'Hold'")
html=patch(html,'right:59px;bottom:105px;background:#344748ed','right:59px;bottom:105px;background:#344748ed;font-size:13px;min-width:58px')
html=html.replace('Hold R','Hold Block')
html=patch(html,"rBtn.setAttribute('aria-pressed','false');","rBtn.setAttribute('aria-pressed','false');\n rBtn.title='Block: hold to raise the shield';")
html=html.replace('castle-footwork1','castle-ward1')
engine=base/'castle-soldier/engine.mjs'
engineCode=patch(engine.read_text(),"cb.cue?.('enemy.soldier.parry');cb.parry?.(m,tip);","if(cb.staged&&cb.blockCue)cb.blockCue(m);else cb.cue?.('enemy.soldier.parry');cb.parry?.(m,tip);")
mods={}
for actor,is_knife in [('castle-soldier/actor.mjs',False),('castle-knife-guard/knife-guard-actor.js',True)]:
 p=base/actor
 a=p.read_text()
 a=patch(a,"import {makeGuardGait} from '../guard-gait.mjs';","import {makeGuardGait} from '../guard-gait.mjs';\nimport {fitGuardWard} from '../guard-ward.mjs';")
 a=patch(a," const forearm=fitted?bone('LeftForeArm'):null;", """ const forearm=fitted?bone('LeftForeArm'):null;
 const leftUpper=fitted?bone('LeftArm'):null;
 const restUpper=new T.Quaternion(),restFore=new T.Quaternion();
 let wardFitted=false;""")
 op=' function pose(t,watching,studioClip,'+('_technique' if is_knife else 'technique')+',feet){'
 a=patch(a,op,op.replace('feet','feet,ward=0')+'''
  if(wardFitted){leftUpper.quaternion.copy(restUpper);forearm.quaternion.copy(restFore);wardFitted=false;}''')
 start='  if(fitted){\n   const elbow='
 a=patch(a,start,'''  if(fitted){
   if(ward>.001){
    restUpper.copy(leftUpper.quaternion);restFore.copy(forearm.quaternion);wardFitted=true;
    fitGuardWard(T,root,hip,leftUpper,forearm,left,ward,gaitScale);
   }
   const elbow=''')
 a=patch(a,'n.set(-.68,0,-.73).applyQuaternion(forearm.getWorldQuaternion(armQ));','''n.set(-.68,0,-.73).applyQuaternion(forearm.getWorldQuaternion(armQ));
   if(ward>.001)n.lerp(c.set(0,0,1),ward).normalize();''')
 key='   const poseKey=spot.index??0;'
 a=patch(a,key,key+"\n   const wardKey=Math.round(12*(spot.shieldBrace??0)),ward=wardKey/12;")
 a=patch(a,'poseKey,motionPlan.mode,','poseKey,motionPlan.mode,wardKey,')
 token='sample.mode!==motionPlan.mode'
 a=patch(a,token,token+'||sample.wardKey!==wardKey')
 call='rig.pose(tick/20,false,motionPlan.clips,'+('null' if is_knife else 'motionPlan.technique')+',motionPlan.feet);'
 a=patch(a,call,call.replace('motionPlan.feet','motionPlan.feet,ward'))
 a=patch(a,'sample={tick,bottom,buffers,mode:motionPlan.mode','sample={tick,bottom,buffers,wardKey,mode:motionPlan.mode')
 mods[p]=a
for p,value in [(rules,s),(h,html),(engine,engineCode),(base/'guard-ward.mjs',(here/'guard-ward.mjs').read_text()),*mods.items()]:
 p.write_text(value)
