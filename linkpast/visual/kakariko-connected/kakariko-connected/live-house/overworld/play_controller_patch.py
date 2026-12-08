"""Consolidate context actions and scouting in the existing game controller."""
from pathlib import Path

def apply(s):
    if 'function canScout()' in s:
        return s

    def one(a,b):
        nonlocal s
        assert s.count(a)==1, (a,s.count(a))
        s=s.replace(a,b,1)

    one(""" const travelToggle=btn('Fly','Switch between walking and flying',toggleExploreMotion);""",
        """ const travelToggle=btn('Fly','Fly to scout the world',toggleExploreMotion);
 const scoutMode=document.createElement('div');scoutMode.id='scout-mode';scoutMode.hidden=true;
 scoutMode.textContent='Fly mode';mobileHUD.append(scoutMode);""")
    one("""  travelToggle.hidden=indoors()||!!nativeHouse.inside(walker)||!!walker.tunnel||!!shellInside();
  const flying=cameraMode==='fly';
  const label=flying?'Back to Link':'Fly';
  if(travelToggle.textContent!==label)travelToggle.textContent=label;""",
        """  const flying=cameraMode==='fly';
  const hidden=!flying&&!canScout();
  if(travelToggle.hidden!==hidden)travelToggle.hidden=hidden;
  if(scoutMode.hidden===flying)scoutMode.hidden=!flying;
  const label=flying?'Back to Link':'Fly';
  if(travelToggle.textContent!==label){
   travelToggle.textContent=label;
   travelToggle.setAttribute('aria-label',flying?'Leave Fly mode and return to Link':'Fly to scout the world');
  }
  document.body.classList.toggle('scouting',flying);""")
    one(""" let flyReturn=null;
 function toggleExploreMotion(){
  if(indoors()||nativeHouse.inside(walker)||shellInside())return false;""",
        """ let flyReturn=null;
 function canScout(){
  return !!gl&&worldReady&&cameraMode==='third'&&!walker.drop&&!walker.tunnel&&
   !homeOpening?.active&&!tableau&&!indoors()&&!nativeHouse.inside(walker)&&!shellInside();
 }
 function toggleExploreMotion(){
  if(referenceOpen()||(cameraMode!=='fly'&&!canScout()))return false;""")
    one("""   flyReturn={yaw,pitch};setCameraMode('fly');moveFly(0,0,3.5);pitch=-.23;
   $('cameraHint').textContent='Flying · tap Walk to return to Link';""",
        """   flyReturn={yaw,pitch};setCameraMode('fly');
   eye={x:walker.x,y:visualHeight(walker)+4.7,z:walker.z};
   pitch=-.28;
   $('cameraHint').textContent='Flying · tap Back to Link to resume';""")
    one("""  refresh();dirty=true;syncExplore(true);return true;
 }
 function readyExplore(place){""",
        """  refresh();dirty=true;syncExplore(true);return true;
 }
 window.addEventListener('keydown',e=>{
  if(e.code!=='KeyF'||e.repeat||e.ctrlKey||e.metaKey||e.altKey||
    /^(INPUT|BUTTON|SELECT|TEXTAREA)$/.test(e.target?.tagName??''))return;
  if(toggleExploreMotion())e.preventDefault();
 });
 function readyExplore(place){""")
    one("""ph.textContent='Paused · Touch controls';""","""ph.textContent='Paused';""")
    one(""" const allowed=()=>cameraMode==='third'&&!referenceOpen();""",
        """ if(directHouse){
  help.textContent='A changes with what Link faces: open a door, lift a bush, or throw what he’s carrying. Move and tap A to roll. B draws or swings the sword. Hold R to guard and tap Z to center the camera.';
  const resume=padMenu.querySelector('button');
  const scout=btn('Fly','Fly to scout the world',()=>{padMenu.close();toggleExploreMotion();});
  resume.after(scout);
  for(const b of [...padMenu.querySelectorAll('button')].slice(2))b.remove();
  padMenu.addEventListener('game-pause',()=>{scout.hidden=!canScout();});
 }
 const allowed=()=>cameraMode==='third'&&!homeOpening?.active&&!tableau&&!referenceOpen();""")
    # Travel/pause browser events run only after the existing initialization has completed.
    one("""  if(pad.hidden||referenceOpen())return;clearCameraInput();padMenu.showModal();""",
        """  pauseGame();""")
    one(""" const [startBtn]=padded('Start'""",""" function pauseGame(){
  if(!allowed()||pad.hidden)return false;
  clearCameraInput();padMenu.dispatchEvent(new Event('game-pause'));padMenu.showModal();return true;
 }
 const [startBtn]=padded('Start'""")
    one("""  const focusLabel=focus?.label;
  const stow=touchActor?.canStow;
  setLabel(aCaption,focusLabel==='Throw'?'Throw':focusLabel?.startsWith('Lift')?'Lift':focusLabel?'Use':swordFocused()&&touchActor?.swordDrawn?'Jump cut':moving?'Roll':stow?'Put Away':'Action');""",
        """  const focusLabel=focus?.label;
  const caption=controllerAction(focusLabel,moving,touchActor?.canStow,swordFocused()&&touchActor?.swordDrawn);
  setLabel(aCaption,caption);""")
    one("""  aBtn.setAttribute('aria-label',focusLabel?'A: '+focusLabel:moving?'A: Roll':stow?'A: Put Away':'A: Action');""",
        """  const actionName='A: '+(focusLabel||caption);
  if(aBtn.getAttribute('aria-label')!==actionName)aBtn.setAttribute('aria-label',actionName);""")
    one(""" function syncPad(){""",""" function controllerAction(label,moving,stow,jump){
  if(label){
   if(label==='Throw')return 'Throw';
   if(label.startsWith('Lift'))return 'Lift';
   if(label==='Close door')return 'Close';
   if(label.startsWith('Open')||label.startsWith('Enter')||label==='Walk through the front door')return 'Open';
   if(label.startsWith('Drop'))return 'Drop';
   if(label.startsWith('Exit'))return 'Exit';
   return 'Use';
  }
  return jump?'Jump cut':moving?'Roll':stow?'Put Away':'Action';
 }
 function syncPad(){""")
    one("""  if(focus){const name=focus.label;if(name==='Throw'||name.startsWith('Lift')){interactProp();return;}if(act()){msg(name);return;}}
  if(walker.drop||rollingUntil>performance.now())return;""",
        """  if(walker.drop||rollingUntil>performance.now()||propPending)return;
  // Read the current pose and position, not the prior frame's prompt.
  const current=select();
  if(current){
   current.call();
   return; // A targeted press never falls through to an accidental roll.
  }""")
    one(""" function select(){
  if(propOutdoors()&&propHeld)""",""" function select(){
  if(cameraMode==='fly'||walker.drop)return null;
  if(propOutdoors()&&propHeld)""")
    one("""playBtn.hidden=cameraMode==='map'||!focus;escapeBtn.hidden=!indoors()||scene?.id===47||cameraMode==='map';}""",
        """playBtn.hidden=cameraMode==='map'||cameraMode==='fly'||!focus||
     (handset&&cameraMode==='third');
    escapeBtn.hidden=!indoors()||scene?.id===47||cameraMode==='map';}""")
    one("""  if(Math.abs(dx)>.8||dz<-.56||dz>1.39)return null;""",
        """  if(Math.abs(dx)>.8||dz<-.56||dz>1.39)return null;
  const distance=Math.hypot(dx,dz);
  if(distance>.30&&(-dx*Math.sin(linkYaw)-dz*Math.cos(linkYaw))/distance<.34)return null;""")
    one("""</style><style>#combined-sprite-map .atlas-frame""",
        """</style><style>
#scout-mode{position:absolute;left:50%;top:calc(9px + env(safe-area-inset-top));transform:translateX(-50%);padding:6px 10px;border-radius:8px;background:#172c23ed;color:#fff2cf;z-index:4;pointer-events:none}
.oot-touch.scouting #flightButtons{bottom:calc(32px + env(safe-area-inset-bottom));right:calc(12px + env(safe-area-inset-right))}
.oot-touch.scouting #flightButtons button{min-width:56px;min-height:48px;touch-action:none}
html[data-rom-main].scouting #bar,.scouting #conn-action{display:none!important}
html[data-rom-main] #explore-actions button:first-child{border-radius:20px;padding-inline:14px}
@media(max-height:460px){.oot-touch #explore-actions{top:calc(46px + env(safe-area-inset-top))}}
</style><style>#combined-sprite-map .atlas-frame""")
    return s

if __name__=='__main__':
    import sys
    p=Path(sys.argv[1]);p.write_text(apply(p.read_text()))
