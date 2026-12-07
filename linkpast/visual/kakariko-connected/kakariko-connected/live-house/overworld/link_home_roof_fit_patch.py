"""Automatically reveal the fitted roof in the walk camera."""
from pathlib import Path
HERE=Path(__file__).resolve().parent

def apply(s):
    art=(HERE/'link_home_roof.js').read_text()
    if 'const cut=linkHomeRoofCut(home,walker,eye,' in s:
        return s
    if 'function linkHomeRoofCamera(' not in s:
        a=s.index('// The inside is offset from the actual curved hip')
        b=s.index('function emitSpriteBuilding(',a)
        s=s[:a]+art+'\n'+s[b:]
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:110],s.count(a))
        s=s.replace(a,b,1)
    a=s.index(' let roofView=null;')
    b=s.index(' const linkHomeDoor=makeLinkHomeDoor();',a)
    s=s[:a]+''' let roofCutaway=false,roofPitch=null;
 const roofButton=document.createElement('button');roofButton.id='link-roof-view';
 roofButton.type='button';roofButton.hidden=true;roofButton.textContent='Cutaway';
 $('fpsControls').append(roofButton);
 roofButton.onclick=()=>{
  if(shellInside()?.model.id!=='link-home')return;
  roofCutaway=!roofCutaway;updateGroundCamera();dirty=true;refresh();
 };
 function refreshLinkRoof(){
  const visible=shellInside()?.model.id==='link-home';
  if(!visible)roofCutaway=false;
  roofButton.hidden=!visible;
  const label=roofCutaway?'Show roof':'Cutaway';
  if(roofButton.textContent!==label)roofButton.textContent=label;
  roofButton.setAttribute('aria-pressed',roofCutaway?'true':'false');
 }
 function cottageFollow(outdoor,p,yaw,pitch){
  roofPitch=null;
  const home=findLinkHome();
  if(!home||!linkHomeDoor.passable(performance.now())&&shellInside()?.model.id!=='link-home')return outdoor;
  const fit=linkHomeRoofCamera(home,p,outdoor,pitch,yaw,!roofCutaway);
  if(fit.blend>0)roofPitch=fit.pitch;
  return fit.eye;
 }
'''+s[b:]
    one("     $('cameraHint').textContent=roofView?'Drag to look around · Back to cutaway to return':\n      shell.model.id==='link-home'?'Roof view looks up · walk through the door to leave':'Walk back through the door to go outside';",
        "     $('cameraHint').textContent=shell.model.id==='link-home'?'Drag to look up · Cutaway opens the room':'Walk back through the door to go outside';")
    one("   const cut=cameraMode==='fps'&&shellInside()?.model.id==='link-home'?null:\n    linkHomeCutaway(home,walker,eye,shellInside()?.model.id==='link-home',linkHomeDoor.state(now),cameraMode);",
        "   const cut=linkHomeRoofCut(home,walker,eye,shellInside()?.model.id==='link-home',linkHomeDoor.state(now),cameraMode,roofCutaway);")
    one('   eye=followEye(walker,y,b.back,activeFollow(),release,conn.outdoorCam,b.right);',
        '   eye=conn.cottageFollow(followEye(walker,y,b.back,activeFollow(),release,conn.outdoorCam,b.right),walker,yaw,pitch);')
    one('const b=basis(yaw,pitch),f=1/Math.tan(Math.PI/6);',
        'const b=basis(yaw,conn.roofDrawPitch(pitch)),f=1/Math.tan(Math.PI/6);')
    one('return {moveFly,shellInside,wideWorld:',
        "return {moveFly,shellInside,cottageFollow,roofDrawPitch:p=>cameraMode==='third'?(roofPitch??p):p,wideWorld:")
    one('if(kind>59.5&&kind<60.5){','if(kind>59.5&&kind<61.5){')
    return s

if __name__=='__main__':
    import sys
    p=Path(sys.argv[1]);p.write_text(apply(p.read_text()))
