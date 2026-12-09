from pathlib import Path
import sys
here=Path(__file__).resolve().parent
f=Path(sys.argv[1] if len(sys.argv)>1 else 'dist/connected-village/index.html')
s=f.read_text()
def edit(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:100])
    s=s.replace(a,b,1)
edit('#link-opening .rom-story-copy[hidden],#link-opening button[hidden]{display:none!important}',
'''#link-opening .rom-story-copy[hidden],#link-opening button[hidden]{display:none!important}
#link-opening .opening-buttons{display:flex;align-items:center;gap:8px;justify-content:space-between}
#link-opening .opening-rewind{opacity:.83;background:transparent;border-color:#aa977185}
#link-opening:has(.rom-story-copy[hidden]):has(.opening-continue[hidden]){background:#141b22b0;border-color:#92755428;box-shadow:none;width:auto;left:auto;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));transform:none;padding:1px}
#link-opening:has(.rom-story-copy[hidden]):has(.opening-continue[hidden]) .opening-rewind{min-height:40px;background:#182226b5}''')
edit("function makeStormOpening(reference,layout){",(here/'opening-stage.js').read_text()+"\nfunction makeStormOpening(reference,layout){")
edit("""  get cue(){return ['begin','zelda','wake'].includes(stage)?0:3;},
  advance(now){
   if(stage==='begin'){stage='zelda';start('1f',now);return 'begin';}""",
"""  get cue(){return ['begin','establish','zelda','wake','prepare'].includes(stage)?0:3;},
  rewind(now){stage='establish';at=now;text=null;sample=null;},
  advance(now){
   if(stage==='begin'){this.rewind(now);return 'begin';}""")
edit("""   if(stage==='wake'&&t>=(reference.nativeFrames?.wakeFrames??65)*1000/60){stage='uncle';start('0d',now);t=0;}""",
"""   if(stage==='establish'&&t>=ESTABLISH_MS){stage='zelda';start('1f',now);t=0;}
   if(stage==='wake'&&t>=(reference.nativeFrames?.wakeFrames??65)*1000/60){stage='prepare';at=now;t=0;}
   if(stage==='prepare'&&t>=PREP_MS){stage='uncle';start('0d',now);t=0;}""")
edit("if(['wake','uncle','departure','ready','getup'].includes(stage)){",
     "if(['wake','prepare','uncle','departure','ready','getup'].includes(stage)){")
edit("""  return {...start,x:start.x+(home.x-start.x)*t,yaw:start.yaw+(-Math.PI/2-start.yaw)*openingSmooth(d/205),moving:true,walkTime:d*.001,walkMix:openingSmooth(d/230),door:'stay'};""",
"""  const heading=Math.sign(home.x-start.x)*Math.PI/2;
  const turn=Math.atan2(Math.sin(heading-start.yaw),Math.cos(heading-start.yaw));
  return {...start,x:start.x+(home.x-start.x)*t,yaw:start.yaw+turn*openingSmooth(d/205),moving:true,walkTime:d*.001,walkMix:openingSmooth(d/230),door:'stay'};""")
edit("yaw:-Math.PI/2*(1-openingSmooth((d-openingWestMs)/195))",
     "yaw:Math.sign(home.x-start.x)*Math.PI/2*(1-openingSmooth((d-openingWestMs)/195))")
edit("   const stool=kind==='stool',h=stool?.36:.67;", """   const stool=kind==='stool',startChair=placement===sources.find(p=>p.kind==='stool'),h=startChair?.294:stool?.36:.67;
   if(startChair){
    // Orient the existing north stool footprint as a backed chair, facing west.
    const {l,r,n,f}=placement,depth=f-n;
    tableLegs(l,r,n,f,y+h,.058);
    for(let j=0;j<3;j++)block(l,r,n+j*depth/3,n+(j+1)*depth/3-.005,y+h-.057,y+h,
      j===1?mapGold:shade(light,.93),5,.018);
    for(const z of [n+.010,f-.064])block(r-.07,r,z,z+.054,y+.205,y+.720,dark,5,.011);
    for(const H of [.445,.575,.673])block(r-.059,r-.012,n+.045,f-.04,y+H,y+H+.055,oak,5,.009);
    continue;
   }""")
# The trace above bypasses the normal parts record; add the chair span to keep collision/mesh render metadata coherent.
edit("    continue;\n   }\n   tableLegs(l,r,n,f,y+h,stool?.07:.095);",
     "    parts.push({kind:'stool',start,count:v.length/10-start});continue;\n   }\n   tableLegs(l,r,n,f,y+h,stool?.07:.095);")
edit(" const trimStart=v.length/10;", """ const trimStart=v.length/10;
 // A real set of shallow wooden pegs at the same gear sockets used by Uncle.
 const railX=R-.025,wallZ=N+.49;
 block(railX-.035,railX+.013,wallZ-.27,wallZ+.63,y+.805,y+.967,shade(dark,.84),5,.009);
 for(const [Z,H] of [[wallZ-.10,.874],[wallZ+.45,.854]]){
  block(railX-.103,railX,Z-.026,Z+.026,y+H-.023,y+H+.032,oak,5,.010);
  block(railX-.108,railX-.085,Z-.027,Z+.027,y+H+.01,y+H+.061,light,5,.005);
 }""")
edit(""" const adventureKey=openingPlaythrough?OPENING_SAVE_KEY:LIGHT_SAVE_KEY;
 const castleVitals=makeCastleVitals();
 const writeAdventure=d=>{globalThis.localStorage.setItem(adventureKey,JSON.stringify(d));castleVitals.sync(d);};
 const lightSave=makeLightSave({getItem:()=>globalThis.localStorage?.getItem(adventureKey)??null,setItem:(_,v)=>globalThis.localStorage.setItem(adventureKey,v)});""",
""" const adventureKey=openingPlaythrough?OPENING_SAVE_KEY:LIGHT_SAVE_KEY;
 const openingReplay=openingQuery.get('replay')==='1'&&romWorldLaunch(openingQuery).start==='prologue';
 let replaySave=null;
 const storage={
  getItem:()=>openingReplay?replaySave:globalThis.localStorage?.getItem(adventureKey)??null,
  setItem:(_,v)=>{if(openingReplay)replaySave=v;else globalThis.localStorage.setItem(adventureKey,v);}
 };
 const castleVitals=makeCastleVitals();
 const writeAdventure=d=>{storage.setItem(adventureKey,JSON.stringify(d));castleVitals.sync(d);};
 const lightSave=makeLightSave(storage);""")
edit("import('./uncle-equipment/uncle_actor.js?stage=4')","import('./uncle-equipment/uncle_actor.js?stage=wall-gear1')")
edit(" let introRainAt=0,rainAudibleAt=0,stormPath=null,", " let openingStaging=null,openingFigure=null,manualFilmAt=0;\n let introRainAt=0,rainAudibleAt=0,stormPath=null,")
edit("   openingRoom=home;openingLayout=layout;homeOpening=makeStormOpening(ref,layout);openingRain=true;warmLinkHome();",
"""   openingRoom=home;openingLayout=layout;openingStaging=linkHomeStage(home,linkHomePlan(home),layout);
   if(!openingStaging)throw Error('Opening chair placement unavailable');
   openingFigure=openingStagePose(openingStaging,home);homeOpening=makeStormOpening(ref,layout);openingRain=true;warmLinkHome();""")
edit("""   const button=document.createElement('button');button.type='button';panel.append(box,button);document.body.append(panel);
   button.onclick=()=>openingPress(performance.now());
   openingCard={panel,box,speaker,line,button};dirty=true;refresh();""",
"""   const buttons=document.createElement('div');buttons.className='opening-buttons';
   const button=document.createElement('button');button.type='button';button.className='opening-continue';
   const rewind=document.createElement('button');rewind.type='button';rewind.className='opening-rewind';
   rewind.textContent='Replay shot';rewind.setAttribute('aria-label','Replay opening from the overhead shot');rewind.hidden=true;
   buttons.append(button,rewind);panel.append(box,buttons);document.body.append(panel);
   button.onclick=e=>{
    if(homeOpening.stage==='begin'){
     // Keep resume inside the real pointer/keyboard event for Android.
     globalThis.startOpeningAudio?.(e);
     if(!manualFilmAt)manualFilmAt=performance.now();dirty=true;return;
    }
    openingPress(performance.now());
   };
   rewind.onclick=()=>{
    const t=performance.now();
    if(!homeOpening.active||homeOpening.stage==='begin')return;
    homeOpening.rewind(t);openingPressAt=t;
    if(linkHomeDoor.target())linkHomeDoor.toggle(t);
    stormPath=null;lastOpeningSoundStage='';stormCue('music-state');dirty=true;
   };
   openingCard={panel,box,speaker,line,button,rewind};dirty=true;refresh();""")
edit("""  // Give the first decoded rain loop a head start. If Android requires a
  // gesture, don't block the game; its first tap unlocks the same loop.
  if(homeOpening.stage==='begin'&&openingRevealed&&
     (rainAudibleAt?t-rainAudibleAt>=580:t-introRainAt>=1100))homeOpening.advance(t);
  const {pose,stage,speaker,body,label,glyph,elapsed}=homeOpening.frame(t);""",
"""  // Let rain play alone before the first shot. If autoplay is denied,
  // the first tap starts sound and the shot, not a line of dialogue.
  const audioStatus=globalThis.openingAudioStatus?.();
  if(homeOpening.stage==='begin'&&openingRevealed&&(
    rainAudibleAt&&t-rainAudibleAt>=650 ||
    audioStatus?.effectsEnabled===false&&t-introRainAt>=650 ||
    manualFilmAt&&t-manualFilmAt>=1450))homeOpening.advance(t);
  const {pose,stage,speaker,body,label,glyph,elapsed}=homeOpening.frame(t);""")
edit("""  if(stage==='departure'){
   stormPath=stormUnclePath(uncleSpot??linkHomeUncleSpot(openingRoom,linkHomePlan(openingRoom)),openingRoom,elapsed);
   if(stormPath.door==='open'&&!linkHomeDoor.target()){linkHomeDoor.toggle(t);}
   if(stormPath.door==='close'&&linkHomeDoor.target()){linkHomeDoor.toggle(t);}
  }""",
"""  const marks=openingStaging;
  if(stage==='departure'){
   const geared=openingStagePose(marks,openingRoom,PREP_MS);
   stormPath=stormUnclePath(geared,openingRoom,elapsed);
   openingFigure=stormPath;
   if(stormPath.door==='open'&&!linkHomeDoor.target()){linkHomeDoor.toggle(t);dungeonCue('cottage.door');}
   if(stormPath.door==='close'&&linkHomeDoor.target()){linkHomeDoor.toggle(t);}
  }else{
   const prep=stage==='prepare'?elapsed:stage==='uncle'?PREP_MS:0;
   openingFigure=openingStagePose(marks,openingRoom,prep);
  }""")
edit("""  const spot=uncleSpot??linkHomeUncleSpot(openingRoom,linkHomePlan(openingRoom));
  if(spot){
   const reduce=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false;
   let shot=orientOpeningShot(openingShot(openingRoom,openingLayout,spot,stage,elapsed,stormStart?t-stormStart:0,pose,stormPath,reduce));""",
"""  if(marks){
   const reduce=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false;
   let shot=orientOpeningShot(openingStageCamera(marks,openingRoom,openingLayout,stage,elapsed,stormStart?t-stormStart:0,pose,openingFigure,reduce));""")
edit("""  c.box.hidden=!speaker;c.button.hidden=!label;
  if(c.speaker.textContent!==speaker)c.speaker.textContent=speaker;
  if(c.line.textContent!==body)c.line.textContent=body;
  if(stage!==lastOpeningSoundStage){lastOpeningSoundStage=stage;if(stage==='uncle')stormCue('music-state');}
  if(glyph)stormCue('glyph');
  if(c.button.textContent!==label)c.button.textContent=label;""",
"""  const startLabel=stage==='begin'&&openingRevealed&&!rainAudibleAt&&!manualFilmAt&&t-introRainAt>850?'Start opening':'';
  const primary=label||startLabel;
  c.box.hidden=!speaker;c.button.hidden=!primary;c.rewind.hidden=stage==='begin';
  c.panel.hidden=!(primary||speaker||stage!=='begin');
  if(c.speaker.textContent!==speaker)c.speaker.textContent=speaker;
  if(c.line.textContent!==body)c.line.textContent=body;
  if(stage!==lastOpeningSoundStage){lastOpeningSoundStage=stage;if(stage==='uncle')stormCue('music-state');}
  if(glyph)stormCue('glyph');
  if(c.button.textContent!==primary)c.button.textContent=primary;""")
edit("""    if(uncleActor&&(!storyRoute||['begin','zelda','wake','uncle','departure'].includes(homeOpening?.stage))){
     const running=homeOpening?.stage==='departure',at=running?(stormPath??uncleSpot):uncleSpot;
     uncleActor.draw(now*.001,at);uncleDrawn=true;
    }""",
"""    if(uncleActor&&(!storyRoute||['begin','establish','zelda','wake','prepare','uncle','departure'].includes(homeOpening?.stage))){
     const at=storyRoute?openingFigure:uncleSpot;
     if(at){uncleActor.draw(now*.001,at);uncleDrawn=true;}
    }""")
f.write_text(s)
