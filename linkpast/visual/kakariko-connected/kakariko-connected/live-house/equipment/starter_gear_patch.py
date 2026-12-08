"""Apply this to latest private actor and index (do not copy original sprite bytes to GitHub)."""
from pathlib import Path
import re
import shutil
import sys

HERE=Path(__file__).resolve().parent

def one(s,a,b):
    if s.count(a)!=1: raise ValueError((a,s.count(a)))
    return s.replace(a,b,1)

def actor(s):
    if 'mountStarterGear' in s:return s
    for a,b in [
     ("import {GEAR_FILES,mountOriginalGear,showGear} from './original-gear.js';","import {mountStarterGear,showStarterGear} from './starter-gear.js';"),
     ("const [source,sword,shield]=await Promise.all([get('oot-22deba2f42229ddd.glb'),get(GEAR_FILES.sword),get(GEAR_FILES.shield)]);","const source=await get('oot-22deba2f42229ddd.glb');"),
     ("gear:/^f3dlite_material[._]039$/.test(m.name)?'sword-hilt':undefined","gear:/^f3dlite_material[._]03[89]$/.test(m.name)?'legacy-gear':undefined"),
     (""" const gearStats=mountOriginalGear(T,parts,skinned[0].skeleton.bones,{sword:sword.scene,shield:shield.scene},region);
 if(parts.filter(p=>p.gear==='sword-hilt').length!==1)throw Error('Original sheathed sword hilt missing');""",
      """ if(parts.filter(p=>p.gear==='legacy-gear').length!==2)throw Error('Original Ocarina hilt/scabbard meshes missing');
 const gearStats=mountStarterGear(T,parts,skinned[0].skeleton.bones);"""),
     ("get actionPace(){return movingSwordPace(mode,sequence?.entries[0]);}", """get guardPlanted(){return held||['raise','block','lower'].includes(mode);},
  get actionPace(){return this.guardPlanted?0:movingSwordPace(mode,sequence?.entries[0]);}"""),
     ("""   if(on&&carrying||on===held)return;held=on;override='';if(on)charging=false;
   if(!carrying&&!['draw','stow','roll','propLift','propThrow'].includes(mode))begin(on?'raise':'lower');""",
      """   if(on===held)return true;
   if(on&&(carrying||['draw','stow','roll','land','jumpCut','spinCut','propLift','propThrow'].includes(mode)))return false;
   held=on;override='';if(on)charging=false;
   begin(on?'raise':'lower');return true;"""),
     ("if(drop){charging=false;sequence=null;mode='';}","if(drop){held=false;charging=false;sequence=null;mode='';}"),
     ("showGear(a.gear,swordActive,shieldActive)","showStarterGear(a.gear,swordActive,shieldActive)"),
    ]:
        s=one(s,a,b)
    return s

def apply(s):
    if "motion=starter1" in s:return s
    s,n=re.subn(r"young/actor\.js\?motion=\d+","young/actor.js?motion=starter1",s)
    if n!=1:raise ValueError(('actor tag',n))
    for a,b in [
     ("const swordHeadingHeld=()=>swordFocused()||touchActor?.swordBusy||!!swordJump;","const swordHeadingHeld=()=>swordFocused()||touchActor?.swordBusy||touchActor?.guardPlanted||!!swordJump;"),
     ("conn.swordUpdate(now);conn.tickPractice(now);if(conn.tickAir(dt))return;const has=", "conn.swordUpdate(now);conn.tickPractice(now);if(conn.tickAir(dt))return;if(touchActor?.guardPlanted&&cameraMode==='third'){nativeHouse.stopAssist();conn.stopTrail();linkMoving=false;linkMotionTime=0;return;}const has="),
     ("keyboardGuardUntil=performance.now()+650;touchActor.guard(true);training?.rules.cancelSwing();", "if(walker.drop||dungeonCarrying()||swordJump||rollingUntil>performance.now()||touchActor.guard(true)===false)return;keyboardGuardUntil=performance.now()+650;training?.rules.cancelSwing();"),
     ("if(guardPointer!==null||!allowed()||!touchActor||walker.drop)return;","if(guardPointer!==null||!allowed()||!touchActor||walker.drop||dungeonCarrying()||swordJump||rollingUntil>performance.now()||touchActor.guard(true)===false)return;"),
     ("touchActor.guard(true);training?.rules.cancelSwing();dirty=true;rBtn.setAttribute","training?.rules.cancelSwing();dirty=true;rBtn.setAttribute"),
     ("Hold R to guard and tap Z to center the camera.", "Hold R to plant your feet and block from the front. Tap Z to center the camera."),
    ]:
        s=one(s,a,b)
    return s

def install(private_game, rom, upstream):
    from extract_starter_gear import gear
    import json
    dir=Path(private_game)
    y=dir/'young'
    i=dir/'index.html'
    a=y/'actor.js'
    ih=apply(i.read_text())
    ah=actor(a.read_text())
    pixels=gear(rom,upstream)
    for name in ('starter-gear.js','shield-surfaces.js'):
        shutil.copyfile(HERE/name,y/name)
    (y/'starter-pixels.js').write_text('export const STARTER_PIXELS='+json.dumps(pixels,separators=(',',':'))+';\n')
    a.write_text(ah)
    i.write_text(ih)

if __name__=='__main__':
    install(*sys.argv[1:])
