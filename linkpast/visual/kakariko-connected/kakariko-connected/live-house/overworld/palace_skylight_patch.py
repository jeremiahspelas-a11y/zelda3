"""Round the existing live cellar shaft and show the actual exterior sky through it."""
from pathlib import Path
import sys
HERE=Path(__file__).parent
def one(s,a,b):
    if s.count(a)!=1:raise ValueError((s.count(a),a[:150]))
    return s.replace(a,b,1)
def apply(s):
    if 'const PALACE_APERTURE_SIDES=' in s:return s
    s=one(s,'const shaftEase=t=>',(HERE/'palace-skylight-profile.js').read_text()+'\nconst shaftEase=t=>')
    s=one(s,"const shot=liveShaftView(q.flight??{...f,age:f.duration},walker,socket);","const shot=palaceCinemaView(q.flight??{...f,age:f.duration},walker,socket);")
    s=one(s,"const socket=palaceShaftSocket(room,PALACE_HOLE,wideLight.height,castleCellar85.roofHeight,castleCellar85.floorAt);","const socket=palaceRoundedSocket(room,PALACE_HOLE,wideLight.height,castleCellar85.roofHeight,castleCellar85.floorAt);")
    s=one(s,'''  return isPalaceShaftOpen()&&Math.abs(p.x-PALACE_HOLE.x)<=.365&&Math.abs(p.z-PALACE_HOLE.z)<=.365&&
   Math.abs(p.y-wideLight.height(PALACE_HOLE.x,PALACE_HOLE.z))<.35;''','''  if(!isPalaceShaftOpen()||Math.hypot(p.x-PALACE_HOLE.x,p.z-PALACE_HOLE.z)>.49)return false;
  const {socket}=cellarSocket(),q=socket.local(p);
  // Don't drop through the rounded corners. The same radius is checked at landing.
  return socket.inside(q.x,q.z,.103)&&Math.abs(p.y-wideLight.height(PALACE_HOLE.x,PALACE_HOLE.z))<.35;''')
    s=one(s,"free(room,p.x,p.z,.12);\n  if(!landing||!socket.inside(p.x,p.z,.125))","free(room,p.x,p.z,.103);\n  if(!landing||!socket.inside(p.x,p.z,.103))")
    s=one(s,"function drawPalaceShaftAssembly(gl,program,attr,restore,view,w,h){","function drawPalaceShaftAssembly(gl,program,attr,restore,view,w,h,sky){")
    s=one(s,"record.buffers={wall:upload(socket.shell),cap:upload(socket.cap)};","record.buffers={wall:upload(socket.shell),cap:upload(socket.cap),mask:upload(socket.aperture)};")
    s=one(s,'''   if(inCellar&&open&&(palaceShaftFrame||socket.inside(x,z,.035)&&y>2.35)){
    const world=socket.outdoor({x,y,z}),newView={...view,origin:[world.x,world.y,world.z]};
    gl.uniform3fv(target,newView.origin);gl.uniform1f(weather,weatherPreset);
    const cutoff=gl.getUniformLocation(program,'palaceCut');
    gl.uniform1f(cutoff,socket.outdoor({x:0,y:3.85,z:0}).y);
    try{drawWideLight(gl,program,attr,restore,cullingFrame(newView,w,h),true);}
    finally{gl.uniform1f(cutoff,0);}
   }''','''   if(inCellar&&open){
    const world=socket.outdoor({x,y,z}),skyFloor=socket.top(socket.center.x,socket.center.z);
    const newView={...view,origin:[world.x,world.y,world.z]};
    const exterior=()=>{
     gl.uniform3fv(target,newView.origin);gl.uniform1f(weather,weatherPreset);
     const cutoff=gl.getUniformLocation(program,'palaceCut');
     gl.uniform1f(cutoff,socket.outdoor({x:0,y:skyFloor-.14,z:0}).y);
     try{drawWideLight(gl,program,attr,restore,cullingFrame(newView,w,h),true);}
     finally{gl.uniform1f(cutoff,0);}
    };
    if(y>=skyFloor-.08&&palaceShaftFrame)exterior();
    else if(y<skyFloor+.03&&worldBoxVisible(socket.mouthBox,view)&&gl.getContextAttributes()?.stencil){
     // Keep the vault and throat in the main depth buffer. The sky shades
     // just the open pixels that have a direct ray through both real meshes.
     const mode=gl.getUniformLocation(program,'portalDrawMode');
     gl.enable(gl.STENCIL_TEST);gl.stencilMask(255);gl.clearStencil(0);gl.clear(gl.STENCIL_BUFFER_BIT);
     try{
      gl.stencilFunc(gl.ALWAYS,1,255);gl.stencilOp(gl.KEEP,gl.KEEP,gl.REPLACE);
      gl.colorMask(false,false,false,false);gl.depthMask(false);gl.depthFunc(gl.LEQUAL);
      gl.uniform1f(mode,1);draw(record.buffers.mask);gl.uniform1f(mode,0);
      gl.stencilMask(0);gl.stencilFunc(gl.EQUAL,1,255);gl.stencilOp(gl.KEEP,gl.KEEP,gl.KEEP);
      gl.colorMask(true,true,true,true);sky(world);
      gl.depthMask(true);gl.depthFunc(gl.LESS);exterior();
     }finally{
      gl.uniform1f(mode,0);gl.depthFunc(gl.LESS);gl.colorMask(true,true,true,true);gl.depthMask(true);gl.stencilMask(255);gl.disable(gl.STENCIL_TEST);
     }
    }
   }''')
    s=one(s,"function drawSky(sun,top,fog,w,h,clock){","function drawSky(sun,top,fog,w,h,clock,skyEye=eye){")
    s=one(s,"back:b.back,sun,eye:[eye.x,eye.y,eye.z],top,fog","back:b.back,sun,eye:[skyEye.x,skyEye.y,skyEye.z],top,fog")
    s=one(s,"conn.drawPalaceShaftAssembly(gl,p,attr,bindMain,staticView,cv.width,cv.height);","conn.drawPalaceShaftAssembly(gl,p,attr,bindMain,staticView,cv.width,cv.height,e=>drawSky(sun,skyTop,fog,w,h,clock,e));")
    s=one(s,"   if(isPalaceBush(o))dungeonCue('secret.revealed');",'''   if(isPalaceBush(o)){
    dungeonCue('secret.revealed');
    if(openingPlaythrough){
     const save=lightSave.get();
     if(!save.error)try{writeAdventure({...save.data,palaceBushCleared:true});}catch{}
    }
   }''')
    s=one(s,"mountainPassage=makeMountainPassage(WIDE_LIGHT.cave,wideLight.height);return wideLight;",'''mountainPassage=makeMountainPassage(WIDE_LIGHT.cave,wideLight.height);
    const progress=lightSave.get().data;
    if(openingPlaythrough&&palaceBushRecord&&(progress.palaceBushCleared||progress.fighterKit))
     wideLight.clearProp(palaceBushRecord);
    return wideLight;''')
    # Straight vertical view from below. The general drag control remains.
    s=one(s," function canInspectLinkHome(){",''' const lookShaftButton=document.createElement('button');
 lookShaftButton.id='look-up-shaft';lookShaftButton.textContent='Look up';lookShaftButton.hidden=true;lookShaftButton.type='button';
 $('fpsControls').append(lookShaftButton);
 lookShaftButton.onclick=()=>{
  const record=cellarSocket();if(!record||scene?.id!==85||walker.drop||!isPalaceShaftOpen())return;
  if(Math.hypot(walker.x-record.socket.center.x,walker.z-record.socket.center.z)>.85)return;
  setCameraMode('fps',true);({yaw,pitch}=palaceLookAt(walker,record.socket));updateGroundCamera();dirty=true;refresh();
 };
 function canInspectLinkHome(){''')
    s=one(s,"  syncLinkHomeWalkthrough();\n  const inCastle=",'''  syncLinkHomeWalkthrough();
  const a=scene?.id===85&&isPalaceShaftOpen()&&!walker.drop?cellarSocket()?.socket.center:null;
  lookShaftButton.hidden=!a||Math.hypot(walker.x-a.x,walker.z-a.z)>.85||cameraMode==='map'||cameraMode==='fly';
  const inCastle=''')
    s=one(s,'<title>', '''<style>#fpsControls #look-up-shaft{position:absolute;pointer-events:auto;right:12px;top:calc(198px + env(safe-area-inset-top));min-height:42px;background:#25302d;color:#f5e5bd;border:1px solid #b3bc9a;border-radius:8px;padding:7px 11px;z-index:4}#look-up-shaft[hidden]{display:none!important}</style><title>''')
    return s
if __name__=='__main__':
 p=Path(sys.argv[1]);p.write_text(apply(p.read_text()))
