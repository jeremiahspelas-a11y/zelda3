"""Direct the existing room-260 intro without touching the gameplay state machine."""
from pathlib import Path

def apply(s):
    module=Path(__file__).with_name('cinematic_opening.js').read_text()
    if 'function orientOpeningShot(' in s:
        # Upgrade an already-installed private checkpoint without replaying
        # earlier one-shot opening/card state patches.
        i=s.index('// Pose-independent coverage in the same 3D room.')
        j=s.index('function makeStormOpening(reference,layout){',i)
        s=s[:i]+module+s[j:]
        if 'const filmCut=storyRoute&&homeOpening?.active' not in s:
            s=s.replace("const cut=linkHomeRoofCut(home,walker,eye,shellInside()?.model.id==='link-home',linkHomeDoor.state(now),cameraMode,roofCutaway&&cameraMode==='third');", "const filmCut=storyRoute&&homeOpening?.active&&eye.y>home.y+1.97;\n   const cut=filmCut?'south':linkHomeRoofCut(home,walker,eye,shellInside()?.model.id==='link-home',linkHomeDoor.state(now),cameraMode,roofCutaway&&cameraMode==='third');",1)
        return s
    def one(a,b):
        nonlocal s
        assert s.count(a)==1, (a,s.count(a))
        s=s.replace(a,b,1)
    one('function makeStormOpening(reference,layout){',
        Path(__file__).with_name('cinematic_opening.js').read_text()+'function makeStormOpening(reference,layout){')
    one(' let stormPath=null,stormStart=', ' let filmLens=null;\n let stormPath=null,stormStart=')
    one("""   clearCameraInput();updateGroundCamera();dirty=true;refresh();return true;
  }
  // Same follow camera as ordinary play. Only the visible actor's anchor is
  // offset toward the bed; the collision capsule stays at the release spot.
  if(stage==='getup')pitch=-.82+(activeFollow().pitch+.82)*openingSmooth(elapsed/925);
  updateGroundCamera();
  document.body.style.setProperty('--opening-light',(.57+.14*pose.prop).toFixed(3));""",
        """   filmLens=null;yaw=1.22;pitch=activeFollow().pitch;
   clearCameraInput();updateGroundCamera();dirty=true;refresh();return true;
  }
  const spot=uncleSpot??linkHomeUncleSpot(openingRoom,linkHomePlan(openingRoom));
  if(spot){
   const reduce=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false;
   let shot=orientOpeningShot(openingShot(openingRoom,openingLayout,spot,stage,elapsed,stormStart?t-stormStart:0,pose,stormPath,reduce));
   if(stage==='getup'&&!reduce){
    yaw=1.22;pitch=activeFollow().pitch;
    updateGroundCamera();
    shot=blendOpeningFilm(shot,{eye,yaw,pitch:roofPitch??pitch,lens:1/Math.tan(Math.PI/6)},
      openingSmooth((elapsed-275)/655));
   }
   ({eye,yaw,pitch,lens:filmLens}=shot);roofPitch=null;
  }
  document.body.style.setProperty('--opening-light',(.68+.13*pose.prop).toFixed(3));""")
    one('    stormAudioState,openingPress,',
        '    stormAudioState,openingPress,filmLens:()=>homeOpening?.active?filmLens:null,')
    one('f=1/Math.tan(conn.tableau()===\'wide\'?Math.PI/4.2:Math.PI/6);',
        "f=conn.filmLens()??1/Math.tan(conn.tableau()==='wide'?Math.PI/4.2:Math.PI/6);")
    one("const cut=linkHomeRoofCut(home,walker,eye,shellInside()?.model.id==='link-home',linkHomeDoor.state(now),cameraMode,roofCutaway&&cameraMode==='third');", "const filmCut=storyRoute&&homeOpening?.active&&eye.y>home.y+1.97;\n   const cut=filmCut?'south':linkHomeRoofCut(home,walker,eye,shellInside()?.model.id==='link-home',linkHomeDoor.state(now),cameraMode,roofCutaway&&cameraMode==='third');")
    # The authored shot owns the view, but only during the intro.
    one("cv.addEventListener('pointerdown',e=>{if(cameraMode!=='map')",
        "cv.addEventListener('pointerdown',e=>{if(conn.openingActive())return;if(cameraMode!=='map')")
    return s

if __name__=='__main__':
    import sys
    p=Path(sys.argv[1]);p.write_text(apply(p.read_text()))
