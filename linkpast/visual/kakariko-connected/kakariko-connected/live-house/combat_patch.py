"""Attach same-world sword & guard practice to the existing Android/desktop play mode."""
from pathlib import Path
here=Path(__file__).resolve().parent/'combat'

def patch(s,out=None):
 def one(a,b):
  nonlocal s
  assert s.count(a)==1,(a[:140],s.count(a))
  s=s.replace(a,b,1)
 one('let touchActor=null;', (here/'rules.js').read_text()+'\nlet touchActor=null;')
 one("if(cameraMode==='map'||conn.referenceOpen())return;const has=", "if(cameraMode==='map'||conn.referenceOpen())return;conn.tickPractice(now);const has=")
 one("if(!ocarinaActor)loadYoungLink();else{", "conn.renderPractice(gl,p,attr,bindMain,now);if(!ocarinaActor)loadYoungLink();else{")
 one('readyExplore,rollStep,cancelPad,lookOnly:', 'readyExplore,rollStep,cancelPad,tickPractice,renderPractice,linkEvent,lookOnly:')
 one(" function walk(p,dx,dz){", " function walk(p,dx,dz){\n  if(trainingVisible()){const t=training.target,d=Math.hypot(p.x-t.x,p.z-t.z);if(Math.hypot(p.x+dx-t.x,p.z+dz-t.z)<.40&&Math.hypot(p.x+dx-t.x,p.z+dz-t.z)<d)return {...p,reason:'Practice target'};}")
 one("const ok=place==='lake'?", "const ok=place==='practice'?startPractice():place==='lake'?")
 one("const allowed=()=>handset&&cameraMode==='third'&&!referenceOpen();", "const allowed=()=>handset&&cameraMode==='third'&&!referenceOpen();\n"+(here/'in-scene.js').read_text())
 one("  if(hide)return;\n  if(looking", "  if(keyboardGuardUntil&&performance.now()>=keyboardGuardUntil){keyboardGuardUntil=0;if(guardPointer===null)touchActor?.guard(false);}\n  if(!trainingVisible())trainingHud.hidden=true;\n  if(hide)return;\n  if(looking")
 one("rollingUntil=0,rollYaw=0,guardPointer=null", "rollingUntil=0,rollYaw=0,keyboardGuardUntil=0,guardPointer=null")
 one("rollingUntil=0;stopGuard();touchActor?.cancelAction();dirty=true;", "rollingUntil=0;keyboardGuardUntil=0;stopGuard();touchActor?.cancelAction();training?.rules.suspend();dirty=true;")
 one(" const help=document.createElement('p');help.textContent='Left stick: tip to walk, push to run. Drag the scene to look. A: use the nearby door or trail, or roll while moving. Z: center behind Link. C↑: look around without moving. B and R play the sword and guard poses; combat, enemy lock-on and C-button items are not in this build.';", " const help=document.createElement('p');help.textContent='Move with the stick, drag to look. B draws, then swings. With the sword out, stop and tap A to put it away. Doors and trails take priority; A still rolls while moving. Hold R to guard. Practice against a training dummy. Z centers the camera and C↑ looks around; enemy lock-on and item slots are not in this build.';")
 one("padMenu.append(ph,help,btn('Resume','Resume game',()=>padMenu.close()),", "padMenu.append(ph,help,btn('Resume','Resume game',()=>padMenu.close()),btn('Sparring yard','Start or restart sword and shield practice',()=>{padMenu.close();startPractice();}),btn('End drill','End sword and shield practice',()=>{padMenu.close();exitPractice();}),")
 one("'R: Hold guard pose'", "'R: Hold shield'")
 one("touchActor.action('guard',true);dirty=true;msg('Guard pose · no damage blocking');","keyboardGuardUntil=performance.now()+650;touchActor.guard(true);training?.rules.cancelSwing();dirty=true;msg('Shield raised');")
 one("touchActor.guard(true);dirty=true;rBtn.setAttribute('aria-pressed','true');msg('Guard held · pose only');","touchActor.guard(true);training?.rules.cancelSwing();dirty=true;rBtn.setAttribute('aria-pressed','true');msg('Shield held');")
 one("'B: Sword swing preview'","'B: Swing sword'")
 one("if(!allowed()||!touchActor||walker.drop||rollingUntil>performance.now())return;\n  touchActor.action('swing',true);dirty=true;msg('Sword swing · no combat damage');","if(!allowed()||!touchActor||walker.drop||rollingUntil>performance.now()||guardPointer!==null)return;\n  const drawn=touchActor.swordDrawn;if(touchActor.action('swing')){dirty=true;msg(drawn?'Sword swing':'Drawing sword');}")
 one("  setLabel(aCaption,focusLabel?'Use':moving?'Roll':'Action');", "  const stow=touchActor?.canStow;\n  setLabel(aCaption,focusLabel?'Use':moving?'Roll':stow?'Put Away':'Action');\n  setLabel(bCaption,touchActor?.swordDrawn?'Swing':'Draw');\n  bBtn.setAttribute('aria-label',touchActor?.swordDrawn?'B: Swing sword':'B: Draw sword');")
 one("focusLabel?'A: '+focusLabel:'A: Action or roll'", "focusLabel?'A: '+focusLabel:moving?'A: Roll':stow?'A: Put Away':'A: Action'")
 one("const [bBtn]=padded(", "const [bBtn,bCaption]=padded(")
 one("if(!touchActor||!linkMoving&&Math.hypot(joy.x,joy.z)<=.2){msg('Move and tap A to roll');return;}", "if(!touchActor||!linkMoving&&Math.hypot(joy.x,joy.z)<=.2){if(touchActor?.canStow&&touchActor.action('stow')){dirty=true;msg('Putting sword away');}else msg('Move and tap A to roll');return;}")
 one(" function rollStep(now,dt){", " function linkEvent(event){\n  if(event==='sword.contact'&&trainingVisible())training.rules.queue(performance.now(),0);\n  document.dispatchEvent(new CustomEvent('link-action-cue',{detail:event}));\n }\n function rollStep(now,dt){")
 one("<style>#inside,#secret",'''<style>
 #oot-sparring{position:absolute;top:57px;left:50%;transform:translateX(-50%);pointer-events:none;max-width:min(62vw,360px);width:max-content;z-index:4;text-align:center;padding:.3rem .5rem;border-radius:.45rem;background:#261d13ec;color:#fff3c7;font-size:.75rem}
 .oot-touch:has(#oot-sparring:not([hidden])) #explore-help{display:none}
 </style><style>#inside,#secret''')
 one("Movement, ledge drops and camera controls are playable. Other clips can be previewed in Young Link animations; that does not enable combat or gear.", "Movement, ledge drops and camera controls are playable. Open Start → Sparring yard to try the sword and shield; this is a training drill, not the full Ocarina combat system.")
 return s
