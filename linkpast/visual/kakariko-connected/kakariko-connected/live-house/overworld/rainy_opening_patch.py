"""Install the rainy, playable ROM opening after the staged room patch."""
import re
from pathlib import Path
HERE=Path(__file__).resolve().parent

def apply(s):
    if 'function makeStormOpening(' in s:return s
    def one(a,b):
        nonlocal s
        if s.count(a)!=1: raise ValueError((s.count(a),a[:155]))
        s=s.replace(a,b,1)
    s,n=re.subn(r"play==='world-atlas'\?'world-atlas':'home-play'", "play==='world-atlas'?'world-atlas':'prologue'",s)
    assert n==2
    one("const directHouse=tableauRoute||launchPolicy.start==='home-play';",
        """const storyRoute=launchPolicy.start==='prologue';
 const directHouse=storyRoute||tableauRoute||launchPolicy.start==='home-play';""")
    one(" if(launch.start==='home-play'||launch.start==='home-stage')html.dataset.romHouse='1';",
        " if(['home-play','home-stage','prologue'].includes(launch.start))html.dataset.romHouse='1';")
    one("const conn=(()=>{",(HERE/'rainy_opening.js').read_text().strip()+"\n\nconst conn=(()=>{")
    one(" const launchPolicy=romWorldLaunch", " const launchPolicy=romWorldLaunch") # Assert expected scope.
    i=s.index(' function prepareLinkOpening(');j=s.index(' function renderOpeningQuilt(',i)
    s=s[:i]+""" let stormPath=null,stormStart=0,thunderFrame=-1,textChirpAt=-Infinity;
 function stormCue(name){document.dispatchEvent(new CustomEvent('rom-storm-cue',{detail:name}));}
 function prepareLinkOpening(w,home){
  fetch('./world/link-home-story-reference.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json();}).then(ref=>{
   if(ref.house_room!==260||!ref.messages?.['1f']||!ref.messages?.['0d'])throw Error('Unexpected native opening data');
   const layout=linkOpeningLayout(home,linkHomePlan(home));
   if(!layout||!set(null,layout.floor,Math.PI))throw Error('No clear dismount path');
   openingRoom=home;openingLayout=layout;homeOpening=makeStormOpening(ref,layout);openingRain=true;warmLinkHome();
   openingPose=sleepingLinkPose(layout,0);document.body.classList.add('link-opening-active','link-opening-night');
   const panel=document.createElement('section');panel.id='link-opening';panel.setAttribute('aria-label','Beginning of the journey');
   const box=document.createElement('div');box.className='rom-story-copy';
   const speaker=document.createElement('strong'),line=document.createElement('p');line.style.whiteSpace='pre-line';
   box.append(speaker,line);
   const button=document.createElement('button');button.type='button';panel.append(box,button);document.body.append(panel);
   button.onclick=()=>{
    if(!ocarinaActor||!uncleDrawn)return;
    const now=performance.now(),action=homeOpening?.advance(now);
    if(action==='begin'){stormStart=now;stormCue('start');}
    if(action==='text')stormCue('message');
    if(action)dirty=true;
   };
   openingCard={panel,box,speaker,line,button};dirty=true;refresh();
  }).catch(e=>{console.warn('Prologue unavailable',e);window.romWorldFinish?.(false);});
 }
 function stormAudioState(){
  return {active:!!stormStart,inside:!!shellInside()||indoors(),door:linkHomeDoor.state(performance.now())};
 }
 function updateLinkOpening(t){
  if(tableauTick(t))return true;
  if(!homeOpening)return false;
  const indoor=!!shellInside()||indoors(),rainOn=!indoor&&!homeOpening.active;
  document.body.classList.toggle('link-opening-rain',rainOn);
  // Native weather triggers a thunder event at frame 36 of the 256-frame counter.
  const clock=stormStart?Math.floor((t-stormStart)*.06):0;
  const phase=clock%256,turn=Math.floor(clock/256),flash=stormStart&&rainOn&&turn%2===0&&(phase>=34&&phase<=39);
  document.body.classList.toggle('link-opening-flash',!!flash);
  if(stormStart&&rainOn&&phase>=36&&phase<=52&&turn%2===0&&turn!==thunderFrame){thunderFrame=turn;stormCue('thunder');}
  if(!homeOpening.active){
   openingPose=null;document.body.style.setProperty('--opening-light',rainOn?'.51':'.74');return false;
  }
  const {pose,stage,speaker,body,label,elapsed}=homeOpening.frame(t);
  openingPose=pose;
  if(stage==='departure'){
   stormPath=stormUnclePath(uncleSpot??linkHomeUncleSpot(openingRoom,linkHomePlan(openingRoom)),openingRoom,elapsed);
   if(stormPath.door==='open'&&!linkHomeDoor.target()){linkHomeDoor.toggle(t);stormCue('door');}
   if(stormPath.door==='close'&&linkHomeDoor.target()){linkHomeDoor.toggle(t);stormCue('door');}
  }
  if(stage==='ready'&&linkHomeDoor.target()){linkHomeDoor.toggle(t);stormCue('door');}
  if(stage==='play'){
   document.body.classList.remove('link-opening-active');openingCard.panel.hidden=true;
   clearCameraInput();updateGroundCamera();dirty=true;refresh();return true;
  }
  const plan=linkHomePlan(openingRoom),spot=uncleSpot??linkHomeUncleSpot(openingRoom,plan);
  const cam=stage==='departure'?{eye:{x:plan.L+1.28,y:openingRoom.y+1.56,z:plan.N+.57},
      target:[stormPath.x,stormPath.y+.92,Math.min(stormPath.z,openingRoom.front+.21)]}:
    linkTableauCamera(openingLayout,plan,spot,['wake','getup'].includes(stage)?'link':'wide');
  eye=cam.eye;const [x,y,z]=cam.target,dx=eye.x-x,dz=eye.z-z;
  yaw=Math.atan2(dx,dz);pitch=Math.atan2(y-eye.y,Math.hypot(dx,dz));roofPitch=null;
  document.body.style.setProperty('--opening-light',(.57+.14*pose.prop).toFixed(3));
  const c=openingCard;
  c.box.hidden=!speaker;c.button.hidden=!label;
  if(c.speaker.textContent!==speaker)c.speaker.textContent=speaker;
  if(c.line.textContent!==body){
   c.line.textContent=body;
   if(speaker&&body.trim()&&t-textChirpAt>64){textChirpAt=t;stormCue('glyph');}
  }
  if(c.button.textContent!==label)c.button.textContent=label;
  return true;
 }
 function revealLinkOpening(){
  if(openingRevealed||!openingFrameDrawn||!homeOpening?.active||!openingPose||!uncleDrawn||
   shellInside()?.model.id!=='link-home'||!linkHomeStudio||!readyAtlases.has('link-home-floorboards.png'))return;
  openingRevealed=true;window.romWorldFinish?.(true);
 }
"""+s[j:]
    one("  if(tableau&&(!openingFrameDrawn||!uncleDrawn))return;",
        "  if((tableau||storyRoute)&&(!openingFrameDrawn||!uncleDrawn))return;")
    s=s.replace("if(tableau)window.romWorldFinish?.(false);","if(tableau||storyRoute)window.romWorldFinish?.(false);")
    one("uncle_actor.js?stage=1","uncle_actor.js?stage=3")
    one("    if(uncleActor){uncleActor.draw(now*.001,uncleSpot);uncleDrawn=true;}",
        """    if(uncleActor&&(!storyRoute||['begin','zelda','wake','uncle','departure'].includes(homeOpening?.stage))){
     const running=homeOpening?.stage==='departure',at=running?(stormPath??uncleSpot):uncleSpot;
     uncleActor.draw(now*.001,at);uncleDrawn=true;
    }""")
    one("openingMusic:()=>openingRain?(homeOpening?.active?homeOpening.cue:3):null,",
        """openingMusic:()=>openingRain?(homeOpening?.active?homeOpening.cue:3):null,
    stormAudioState,storyWide:()=>homeOpening?.active&&!['wake','getup'].includes(homeOpening.stage),""")
    one("f=1/Math.tan(conn.tableau()==='wide'?Math.PI/4.2:Math.PI/6)","f=1/Math.tan(conn.tableau()==='wide'||conn.storyWide()?Math.PI/4.2:Math.PI/6)")
    one("wooden?5:0,X/l","wooden?5.25:0,X/l")
    one("else if(kind<5.5&&kind>4.5){",
        """else if(kind>5.20&&kind<5.30){
 // The original frame's painted bands remain geometry colors. Use continuous
 // low-contrast fibers rather than painting a grid or repeating pixel marks.
 vec2 L=n.x>n.z?world.zy:world.xy;
 float bend=filteredNoise(L*vec2(1.8,1.05));
 float growth=filteredNoise(vec2(L.x*13.5+bend*1.6,L.y*1.7));
 float fibers=filteredNoise(vec2(L.x*44.+bend*2.4,L.y*2.3));
 t=.94+.08*growth+.041*fibers;surfaceGloss=.035;
}
else if(kind<5.5&&kind>4.5){""")
    one(""" vec2 board=world.xz*vec2(5.,23.);
 float grain=filteredNoise(board+vec2(0.,world.y*1.9));
 float pores=filteredNoise(board*1.9);
 float seams=.045*smoothstep(.42,.49,abs(fract(world.z*7.5)-.5));
 vec3 bounce=vec3(.99,.87,.72);
 gl_FragColor=vec4(vcolor*bounce*(.73+.20*grain+.09*pores-seams),1.);return;""",
        """ bool timber=kind>=60.5;
 // Rafters and roof boards use the cottage's warm wood palette. Use the
 // beam's long local direction, with larger pores that won't shimmer.
 vec2 board=vec2(world.x+world.z*.54,world.y-world.z*.37);
 float flow=filteredNoise(board*vec2(1.8,2.1));
 float grain=filteredNoise(vec2(board.x*2.8,board.y*16.+flow*2.0));
 float pores=filteredNoise(vec2(board.x*6.4,board.y*43.+flow*3.1));
 vec3 timberHue=mix(vcolor,vcolor*vec3(1.11,1.09,1.04),timber?.8:.30);
 vec3 bounce=vec3(.85,.74,.61)+linkHouseBounce(world,N)*.87;
 gl_FragColor=vec4(clamp(timberHue*bounce*(.88+.11*grain+.045*pores),0.,1.),1.);return;""")
    one("body.link-opening-night>canvas{filter:brightness(var(--opening-light,.66)) saturate(.86)}",
        """body.link-opening-night>canvas{filter:brightness(var(--opening-light,.66)) saturate(.85)}
body.link-opening-rain>canvas{filter:brightness(var(--opening-light,.51)) saturate(.68) sepia(.07) hue-rotate(9deg)}
body.link-opening-rain.link-opening-flash>canvas{filter:brightness(.80) saturate(.64)}
@media(prefers-reduced-motion:reduce){body.link-opening-rain.link-opening-flash>canvas{filter:brightness(var(--opening-light,.51)) saturate(.68)}}
#link-opening .rom-story-copy[hidden],#link-opening button[hidden]{display:none!important}""")
    one(" const cueById=new Map(SNES_MUSIC.tracks.map(t=>[t.id,t]));",
        " const cueById=new Map(SNES_MUSIC.tracks.map(t=>[t.id,t]));")
    one(" let player=null,effects=null,audio=null,fxEnabled=", " let player=null,effects=null,storm=null,audio=null,fxEnabled=")
    one("void effects.preload();}","void effects.preload();storm=makeRomStorm(audio,bytes);void storm.preload();}")
    one(" document.addEventListener('link-action-cue',e=>effects?.play(e.detail));",
        """ document.addEventListener('link-action-cue',e=>effects?.play(e.detail));
 document.addEventListener('rom-storm-cue',e=>{
  if(e.detail==='start'){
   void audioReady().then(()=>storm?.update({...conn.stormAudioState(),enabled:fxEnabled})).catch(()=>{});
  }else storm?.play(e.detail);
 });""")
    one(" const timer=setInterval(()=>markCue(),200);",
        " const timer=setInterval(()=>{markCue();storm?.update({...conn.stormAudioState(),enabled:fxEnabled});},150);")
    mark=" const cueById=new Map(SNES_MUSIC.tracks.map(t=>[t.id,t]));"
    # makeRomStorm declaration at top-level just before the audio IIFE.
    i=s.index('const GAME_EFFECTS=')
    s=s[:i]+(HERE.parent/'rom_music/storm.js').read_text().strip()+"\n"+s[i:]
    return s

def apply_guardian(s):
    s=s.replace("const swordPose=new T.Quaternion().setFromUnitVectors(worldVector([0,1,0]),direction);",
      """const swordPose=new T.Quaternion().setFromUnitVectors(worldVector([0,1,0]),direction)
  .multiply(new T.Quaternion().setFromAxisAngle(worldVector([0,1,0]),Math.PI*.5));""")
    s=s.replace("mix.clipAction(clip).play();",
      """const idle=mix.clipAction(clip).play(),walk=mix.clipAction(asset.animations.find(x=>x.name==='Walking'));
 walk.play();""")
    s=s.replace(" function pose(t){\n  mix.setTime(t%clip.duration);",
      """ function pose(t,moving=false,weight=1,walkTime=t){
  const blend=moving?weight:0;
  idle.setEffectiveWeight(1-blend);walk.setEffectiveWeight(blend);
  idle.time=t%clip.duration;walk.time=walkTime%walk.getClip().duration;mix.update(0);""")
    s=s.replace("rig.pose(Math.floor(time*15)/15);","rig.pose(Math.floor(time*15)/15,!!spot.moving,spot.walkMix??1,spot.walkTime??time);")
    return s

if __name__=='__main__':
    import sys
    p=Path(sys.argv[1]);p.write_text(apply(p.read_text()))
    if len(sys.argv)>2:
        p=Path(sys.argv[2]);p.write_text(apply_guardian(p.read_text()))

def install_assets(site,rom):
    """Prepare the original script and audio only in the private output tree."""
    import json,subprocess,sys
    from overworld.link_home_opening_reference import extract
    site,rom=Path(site),Path(rom).resolve()
    engine=next(p for p in HERE.parents if (p/'assets/text_compression.py').is_file())
    data=extract(engine,rom)
    (site/'world/link-home-story-reference.json').write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n')
    audio=site/'rom-audio'
    if not all((audio/f'opening-{k}.opus').is_file() for k in ('rain','thunder','message','glyph','door')):
        subprocess.run([sys.executable,str(HERE.parent/'rom_music/extract-storm.py'),str(rom),str(engine),str(audio)],check=True)
    guardian=site/'uncle-equipment'
    guardian.mkdir(exist_ok=True)
    (guardian/'uncle_actor.js').write_text(apply_guardian((HERE.parent/'equipment/uncle_actor.js').read_text()))
