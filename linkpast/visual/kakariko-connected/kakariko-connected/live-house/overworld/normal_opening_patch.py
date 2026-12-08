"""Run the opening as a room script inside the normal 3D camera and controls."""
from pathlib import Path
HERE=Path(__file__).resolve().parent

def apply(s):
    if 'function openingPress(now)' in s:return s
    def one(a,b):
        nonlocal s
        if s.count(a)!=1:raise ValueError((s.count(a),a[:150]))
        s=s.replace(a,b,1)
    one("  read(ms){\n   frames=", "  read(ms,finishPage=false){\n   frames=")
    one("i<tokens.length&&nextTick<=frames&&fuse", "i<tokens.length&&(finishPage||nextTick<=frames)&&fuse")
    one(" let stage='begin',at=0,text=null,sample=null;", " let stage='begin',at=0,text=null,sample=null;")
    one("    if(!sample?.done)return null;",
        """    if(!sample?.done){
     sample=text.read(now-at,true);return 'reveal';
    }""")
    one("  if(stage==='begin')label='Begin';","  if(stage==='begin')label='';")
    one("    if(sample.waiting||sample.done)label='Continue';","    label='Continue';")
    one("   if(stage==='ready')label='Get out of bed';","   if(stage==='ready')label='Continue';")
    one("if(stage==='wake'&&t>=16*4*1000/60)", "if(stage==='wake'&&t>=(reference.nativeFrames?.wakeFrames??65)*1000/60)")
    one("stage==='wake'?openingSmooth(t/(16*4*1000/60)):1;",
        "stage==='wake'?openingSmooth(t/((reference.nativeFrames?.wakeFrames??65)*1000/60)):1;")
    one("let stormPath=null,stormStart=0,thunderFrame=-1,textChirpAt=-Infinity;",
        """let stormPath=null,stormStart=0,thunderFrame=-1,textChirpAt=-Infinity,openingPressAt=-Infinity;
 function openingPress(now){
  if(!homeOpening?.active||!openingRevealed||now-openingPressAt<95)return false;
  const action=homeOpening.advance(now);
  if(!action)return false;
  openingPressAt=now;if(action==='text')stormCue('message');dirty=true;
  return true;
 }""")
    one("""   button.onclick=()=>{
    if(!ocarinaActor||!uncleDrawn)return;
    const now=performance.now(),action=homeOpening?.advance(now);
    if(action==='begin'){stormStart=now;stormCue('start');}
    if(action==='text')stormCue('message');
    if(action)dirty=true;
   };""","""   button.onclick=()=>openingPress(performance.now());""")
    one("panel.setAttribute('aria-label','Beginning of the journey');","panel.setAttribute('aria-label','Dialogue');")
    one("if(!layout||!set(null,layout.floor,Math.PI))throw Error('No clear dismount path');",
        "if(!layout||!set(null,layout.floor,1.22))throw Error('No clear dismount path');\n   pitch=-.82;updateGroundCamera();")
    one("""  const plan=linkHomePlan(openingRoom),spot=uncleSpot??linkHomeUncleSpot(openingRoom,plan);
  const cam=stage==='departure'?{eye:{x:plan.L+1.28,y:openingRoom.y+1.56,z:plan.N+.57},
      target:[stormPath.x,stormPath.y+.92,Math.min(stormPath.z,openingRoom.front+.21)]}:
    linkTableauCamera(openingLayout,plan,spot,['wake','getup'].includes(stage)?'link':'wide');
  eye=cam.eye;const [x,y,z]=cam.target,dx=eye.x-x,dz=eye.z-z;
  yaw=Math.atan2(dx,dz);pitch=Math.atan2(y-eye.y,Math.hypot(dx,dz));roofPitch=null;""",
        """  // Same follow camera as ordinary play. Only the visible actor's anchor is
  // offset toward the bed; the collision capsule stays at the release spot.
  if(stage==='getup')pitch=-.82+(activeFollow().pitch+.82)*openingSmooth(elapsed/925);
  updateGroundCamera();""")
    one("""   const b=basis(yaw,pitch), y=visualHeight(walker);
   const release=conn.active()?0:nativeHouse.cameraRelease(walker);
   eye=conn.cottageFollow(followEye(walker,y,b.back,activeFollow(),release,conn.outdoorCam,b.right),walker,yaw,pitch);""",
        """   const actor=conn.openingCameraAnchor(walker),b=basis(yaw,pitch),y=visualHeight(actor);
   const release=conn.active()?0:nativeHouse.cameraRelease(actor);
   eye=conn.cottageFollow(followEye(actor,y,b.back,activeFollow(),release,conn.outdoorCam,b.right),actor,yaw,pitch);""")
    one("    stormAudioState,storyWide:()=>homeOpening?.active&&!['wake','getup'].includes(homeOpening.stage),",
        """    stormAudioState,openingPress,
    openingCameraAnchor:walker=>homeOpening?.active&&openingPose?
      {...walker,x:walker.x+(openingPose.x-walker.x)*.38,z:openingPose.z}:walker,""")
    one("f=1/Math.tan(conn.tableau()==='wide'||conn.storyWide()?Math.PI/4.2:Math.PI/6)",
        "f=1/Math.tan(conn.tableau()==='wide'?Math.PI/4.2:Math.PI/6)")
    one("  openingRevealed=true;window.romWorldFinish?.(true);",
        """  openingRevealed=true;
  stormStart=performance.now();homeOpening.advance(stormStart);updateLinkOpening(stormStart);
  window.romWorldFinish?.(true);stormCue('start');""")
    one("window.addEventListener('keydown',e=>{if(cameraMode==='map'||conn.referenceOpen())return;const k=e.key.toLowerCase();",
        """window.addEventListener('keydown',e=>{
 if(conn.openingActive()){
  if(!e.repeat&&['Enter',' ','a','A','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)&&conn.openingPress(performance.now()))e.preventDefault();
  return;
 }
 if(cameraMode==='map'||conn.referenceOpen())return;const k=e.key.toLowerCase();""")
    one("   emitSpriteBuilding(p.model,wideLight.height,(q,n,c,k)=>{\n    for",
        """   emitSpriteBuilding(p.model,wideLight.height,(q,n,c,k)=>{
    if(k===61)return; // No exposed rafters, regardless of the room camera.
    for""")
    one(" function unlock(e){\n  if(!e.isTrusted||e.repeat||e.button>0)return;",
        """ function unlock(e){
  if(!e.isTrusted||e.repeat||e.button>0)return;""")
    one(" async function audioReady(){"," async function audioReady(tryResume=true){")
    one("  if(audio.state!=='running')await audio.resume();","  if(tryResume&&audio.state!=='running')await audio.resume();")
    one("   void audioReady().then(()=>storm?.update({...conn.stormAudioState(),enabled:fxEnabled})).catch(()=>{});",
        """   // Try immediately but don't tie startup or Continue to autoplay permission.
   void audioReady(false).then(async ok=>{
    if(!ok)return;
    if(audio.state!=='running')await audio.resume();
    storm?.update({...conn.stormAudioState(),enabled:fxEnabled});
    if(armed&&!player?.status().enabled)void start();
   }).catch(()=>{});""")
    one(" try{armed=localStorage.getItem('kakariko-rom-music')!=='muted';fxEnabled=localStorage.getItem('kakariko-rom-fx')!=='muted';}catch{}",
        """ try{armed=localStorage.getItem('kakariko-rom-music')!=='muted';fxEnabled=localStorage.getItem('kakariko-rom-fx')!=='muted';}catch{}
 if(document.documentElement.dataset.romOpening){armed=true;fxEnabled=true;}""")
    one("Opening Link’s house…","Loading…")
    one("if(!gl&&requestedPlay==='light-world')window.romWorldFinish?.(false);",
        """if(!gl&&requestedPlay==='light-world'){
 const fail=document.querySelector('#rom-world-loading .retry');
 if(fail?.firstChild)fail.firstChild.textContent='This browser couldn’t start 3D graphics. Open in Chrome and ';
 window.romWorldFinish?.(false);
}""")
    one("return {...start,x:start.x+(home.x-start.x)*t,yaw:-Math.PI/2,moving:true,walkTime:d*.001,walkMix:openingSmooth(d/230),door:'stay'};",
        "return {...start,x:start.x+(home.x-start.x)*t,yaw:start.yaw+(-Math.PI/2-start.yaw)*openingSmooth(d/205),moving:true,walkTime:d*.001,walkMix:openingSmooth(d/230),door:'stay'};")
    one("return {...start,x:home.x,z,yaw:0,moving:t<1,walkTime:d*.001,walkMix:1,door:",
        "return {...start,x:home.x,z,yaw:-Math.PI/2*(1-openingSmooth((d-openingWestMs)/195)),moving:t<1,walkTime:d*.001,walkMix:1,door:")
    one("    const hop=stage==='getup'?Math.sin(Math.PI*openingSmooth((t-420)/480))*.13:0;",
        """    const hop=stage==='getup'?Math.sin(Math.PI*openingSmooth((t-420)/480))*.13:0;
    const authored=stage==='getup'&&t>350;
    const standProgress=authored?.34+.55*openingSmooth((t-350)/555):0;
    const kneelBlend=authored?openingSmooth((t-350)/215):0;""")
    one("tilt:(-Math.PI*.50+.16*a)*(1-up),x:base.x", 
        "tilt:(-Math.PI*.50+.16*a)*(1-up)*(1-.88*kneelBlend),clip:authored?'gPlayerAnim_clink_demo_standup':null,clipProgress:standProgress,x:base.x")
    one("young/actor.js?motion=4","young/actor.js?motion=5")
    return s

if __name__=='__main__':
    import sys
    p=Path(sys.argv[1]);p.write_text(apply(p.read_text()))


def update_native_frames(output):
    """Probe the stock C engine's exact state-timing events and record them."""
    import json,subprocess,tempfile
    path=Path(output)
    engine=next(a for a in HERE.parents if (a/'src/player.c').is_file())
    with tempfile.TemporaryDirectory() as work:
        exe=Path(work)/'startup-probe'
        subprocess.run(['cc','-O0','-ffunction-sections','-fdata-sections','-I',str(engine),
            str(HERE/'native-opening-probe.c'),str(engine/'src/player.c'),str(engine/'src/sprite_main.c'),
            '-Wl,--gc-sections','-lm','-o',str(exe)],check=True)
        frames=json.loads(subprocess.check_output([str(exe)],text=True))
    d=json.loads(path.read_text())
    assert frames['messageIds']==[0x1f,0x0d] and frames['uncleLegFrames']==[v['frames'] for v in d['uncle_departure']['steps']]
    d['nativeFrames']=frames
    path.write_text(json.dumps(d,indent=2,ensure_ascii=False)+'\n')


def apply_actor(s):
    if 'const storyClip=storyPose?.clip' in s:return s
    a="   const wanted=override||(drop?clips.drop:"
    b="   const storyClip=storyPose?.clip&&names.get(storyPose.clip);\n   const wanted=storyClip?.name||override||(drop?clips.drop:"
    assert s.count(a)==1
    s=s.replace(a,b,1)
    a="   swordGait.restore();\n   mix.update(marker?.event==='prop.throw'?marker.dt:dt);"
    b="   swordGait.restore();\n   if(storyClip&&active)active.time=Math.min(storyClip.duration-.002,storyClip.duration*storyPose.clipProgress);\n   mix.update(marker?.event==='prop.throw'?marker.dt:dt);"
    assert s.count(a)==1
    return s.replace(a,b,1)
