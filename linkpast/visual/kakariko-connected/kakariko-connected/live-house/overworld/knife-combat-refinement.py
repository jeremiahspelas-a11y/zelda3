"""Refine the room $55 gameplay in the latest connected game. Source only."""
import argparse
from pathlib import Path
HERE=Path(__file__).parent

def apply(s):
 if 'function knifeSweep(' in s:return s
 a=s.index('// Verified US ROM: $55, sprite $4B')
 b=s.index('\nconst conn=(()=>{',a)
 # The encounter module was inserted before other independent room helpers.
 # Replace its exact boundary, not any subsequent feature module.
 closing='\n };\n}'
 end=s.index(closing,s.index('function makeKnifeTargeting(',a))+len(closing)
 if not a<end<=b:raise ValueError('Could not delimit the encounter module')
 s=s[:a]+(HERE/'knife-guard-encounter.js').read_text()+s[end:]
 def one(a,b):
  nonlocal s
  if s.count(a)!=1:raise ValueError((s.count(a),a[:125]))
  s=s.replace(a,b,1)
 one(" const knifeTargeting=makeKnifeTargeting();",""" const knifeTargeting=makeKnifeTargeting();
 let knifeLife=24,knifeRecoil=null,knifeCameraAt=null;
 const knifeHud=document.createElement('aside');knifeHud.id='knife-fight-hud';knifeHud.hidden=true;
 const knifeHearts=document.createElement('span'),knifeRetry=document.createElement('button');
 knifeRetry.type='button';knifeRetry.textContent='Retry fight';knifeRetry.hidden=true;
 knifeHud.append(knifeHearts,knifeRetry);document.body.append(knifeHud);
 function knifeHudSync(){
  const show=scene?.id===85&&!walker.drop&&cameraMode==='third'&&!passageTalk?.open;
  knifeHud.hidden=!show;
  if(!show)return;
  const hp=knifeState?.loss?0:knifeLife,fill=Math.floor(hp/8),half=hp%8>=4?1:0;
  const label='♥'.repeat(fill)+(half?'◐':'')+'♡'.repeat(3-fill-half);
  setLabel(knifeHearts,label);
  knifeHearts.setAttribute('aria-label',(hp/8)+' of 3 hearts');
  knifeRetry.hidden=!knifeState?.loss;
 }
 knifeRetry.onclick=()=>{
  if(!knifeState?.loss||scene?.id!==85)return;
  const p=(storyGearReady()?free(scene,-1.30,-7.55,.20):null)??doorInside(scene,PALACE_HOLE.portal);
  if(!p)return;
  const saved=lightSave.get();
  if(saved.error)return;
  try{writeAdventure({...saved.data,life8:24});}catch{msg('Could not reset hearts');return;}
  knifeRoom=null;knifeRecoil=null;knifeLife=24;knifeTargeting.clear();
  if(set(scene,p,Math.PI/2)){knifeActive();knifeHudSync();msg('Ready · try the fight again');}
 };""")
 one("""  if(!knifeTargeting.target)return;
  const mark=knifeTargeting.tick(now,knifeTargets());""","""  if(!knifeTargeting.target){knifeCameraAt=null;return;}
  const dt=knifeCameraAt===null?16.667:Math.min(50,Math.max(0,now-knifeCameraAt));knifeCameraAt=now;
  const mark=knifeTargeting.tick(now,knifeTargets());""")
 one("yaw+=Math.atan2(Math.sin(desire-yaw),Math.cos(desire-yaw))*.15;","yaw+=Math.atan2(Math.sin(desire-yaw),Math.cos(desire-yaw))*(1-Math.exp(-dt/103));")
 one("knifeRoom=null;knifeState=null;return false;}","knifeRoom=null;knifeState=null;knifeRecoil=null;knifeHud.hidden=true;return false;}")
 one("   knifeRoom=scene;\n   knifeState=makeKnifeEncounter","   knifeRoom=scene;knifeRecoil=null;const life=lightSave.get().data.life8;knifeLife=Number.isFinite(life)?knifeBound(life,4,24):24;\n   knifeState=makeKnifeEncounter")
 a=s.index(' function knifeDamage(amount){')
 b=s.index(' function knifeContact(event,profile){',a)
 s=s[:a]+""" function knifeDamage(amount,m){
  const data=lightSave.get();
  if(data.error)return null;
  knifeLife=Math.max(0,knifeLife-amount);
  // Keep the journey recoverable if Android discards the page during defeat.
  try{writeAdventure({...data.data,life8:Math.max(4,knifeLife)});}catch{}
  const dx=walker.x-m.x,dz=walker.z-m.z,d=Math.hypot(dx,dz);
  knifeRecoil={start:performance.now(),progress:0,x:d>.003?dx/d:-Math.sin(linkYaw),z:d>.003?dz/d:-Math.cos(linkYaw)};
  stopGuard();rollingUntil=0;keyboardGuardUntil=0;cancelSwordInput();cancelProp();dungeonPendingPot=null;touchActor?.hurt?.();
  dirty=true;msg(knifeLife?'Knife Guard hit Link':'Link is down · tap Retry fight');knifeHudSync();
  return knifeLife;
 }
 function knifeUpdate(now){
  if(!knifeActive())return false;
  if(document.hidden||!knifeActor||!knifeState.loss&&!allowed()||walker.drop||passageTalk?.open||padMenu.open){
   knifeState.pause();knifeCameraAt=null;knifeHudSync();return false;
  }
  knifeAim(now);if(!knifeState.loss)knifeState.tick(now,walker,knifeDamage,dungeonCue);
  knifeHudSync();dirty=true;
  if(knifeRecoil){
   const t=knifeBound((now-knifeRecoil.start)/185,0,1),ease=t*(2-t);
   const d=.28*Math.max(0,ease-knifeRecoil.progress);
   knifeRecoil.progress=ease;
   const q=free(scene,walker.x+knifeRecoil.x*d,walker.z+knifeRecoil.z*d,.16);
   if(q&&Math.abs(q.y-walker.y)<.16&&!knifeState.bodyMove(walker,q)){
    walker=q;updateGroundCamera();
   }
   linkMoving=false;if(t>=1)knifeRecoil=null;return true;
  }
  return knifeState.loss;
 }
 function pauseKnife(){
  knifeState?.pause();knifeCameraAt=null;
  if(knifeHud&&!knifeHud.hidden&&cameraMode!=='third')knifeHud.hidden=true;
 }
"""+s[b:]
 one(" const allowed=()=>cameraMode==='third'"," const allowed=()=>!knifeState?.loss&&cameraMode==='third'")
 # Allow the retry button to appear independently of normal input lock.
 one("if(conn.lookOnly())return;if(cameraMode==='map'||conn.referenceOpen())return;conn.swordUpdate(now);conn.tickPractice(now);conn.knifeUpdate(now);if(conn.tickAir(dt))return;",
     "if(conn.lookOnly()||cameraMode==='map'||conn.referenceOpen()){conn.pauseKnife();return;}if(conn.tickAir(dt))return;if(conn.knifeUpdate(now))return;conn.swordUpdate(now);conn.tickPractice(now);")
 one("tickPractice,knifeUpdate,drawKnifeGuardEncounter","tickPractice,knifeUpdate,pauseKnife,drawKnifeGuardEncounter")
 one("if(!a)return {...q,reason:'wall, obstacle or edge'};q=a;}","if(!a)return {...q,reason:'wall, obstacle or edge'};if(scene.id===85&&knifeState?.bodyMove(q,a))return {...q,reason:'Guard'};q=a;}")
 one("<title>","<style>#knife-fight-hud{position:fixed;z-index:12;left:12px;top:calc(53px + env(safe-area-inset-top));display:flex;align-items:center;gap:9px;color:#ff927a;background:#211f24d9;border-radius:9px;padding:3px 7px;font-size:19px;box-shadow:0 1px 3px #0008;pointer-events:none}#knife-fight-hud button{pointer-events:auto;min-height:43px;padding:4px 10px}#knife-fight-hud[hidden],#knife-fight-hud [hidden]{display:none!important}</style><title>")
 if "young/actor.js?motion=palace-sword-edge1" not in s:raise ValueError('Unexpected Link actor version')
 return s.replace("young/actor.js?motion=palace-sword-edge1","young/actor.js?motion=cellar-reaction2",1)

def actor(s):
 if ' normalHurt:' in s:return s
 def one(a,b):
  nonlocal s
  if s.count(a)!=1:raise ValueError((a[:90],s.count(a)))
  s=s.replace(a,b,1)
 one(" roll:[oot+'normal_landing_roll_free'],"," normalHurt:[oot+'normal_damage_run_free'],armedHurt:[oot+'fighter_damage_run'],\n roll:[oot+'normal_landing_roll_free'],")
 one("  block(){if(held","  hurt(){held=false;charging=false;override='';return begin(grip.drawn?'armedHurt':'normalHurt');},\n  block(){if(held")
 one("if(drop||mode==='roll'||mode==='land')","if(drop||mode==='roll'||mode==='land'||mode.endsWith('Hurt'))")
 one("  get actionPace(){return this.guardPlanted?0:","  get actionPace(){return this.guardPlanted||mode.endsWith('Hurt')?0:")
 return s

if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('index',type=Path);p.add_argument('--actor',type=Path);a=p.parse_args()
 a.index.write_text(apply(a.index.read_text()))
 if a.actor:a.actor.write_text(actor(a.actor.read_text()))
