from pathlib import Path
import sys
H=Path(__file__).parent
def apply(s):
 if 'function palaceLiftBrake(' in s:return s
 def one(a,b):
  nonlocal s
  if s.count(a)!=1:raise ValueError((s.count(a),a[:120]))
  s=s.replace(a,b,1)
 one('const shaftEase=t=>',(H/'palace-shaft-lifecycle.js').read_text()+'\nconst shaftEase=t=>')
 one("const palaceBushRecord=romPropRecords", "const shaftLiftBrake=palaceLiftBrake();\n const palaceBushRecord=romPropRecords")
 one("""    dungeonCue('secret.revealed');
    if(openingPlaythrough){""", """    dungeonCue('secret.revealed');
    // A held joystick cannot turn the lift marker into a descent.
    shaftLiftBrake.arm(performance.now());trailWalk=null;rollingUntil=0;
    if(openingPlaythrough){""")
 one(""" function palaceShaftReady(p){
  if(!isPalaceShaftOpen()""",""" function updateShaftLiftBrake(now){
  const movement=Math.hypot(joy.x,joy.z)>.16||['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].some(k=>cameraKeys.has(k));
  shaftLiftBrake.step(now,movement);
 }
 function palaceShaftReady(p){
  if(shaftLiftBrake.blocked||!isPalaceShaftOpen()""")
 one("""  if(!indoors()){
   if(palaceChapter()&&palaceGuardActor""","""  if(!indoors()){
   if(shaftLiftBrake.blocked)return {...p,reason:''};
   if(palaceChapter()&&palaceGuardActor""")
 one("conn.syncExplore();if(conn.lookOnly())", "conn.syncExplore();conn.updateShaftLiftBrake(now);if(conn.lookOnly())")
 one("startPalaceDescent,drawPalaceShaftAssembly", "startPalaceDescent,updateShaftLiftBrake,drawPalaceShaftAssembly")
 # A subpass runs outside the main renderer's lexical scope. Restore the
 # program's actual pre-pass uniform even when an upload/draw fails.
 a="   gl.uniform1f(shadow,sm&&shadowsOn?1:0);"
 one(a,"   gl.uniform1f(shadow,shadowBefore??0);")
 one("const shadow=gl.getUniformLocation(program,'shadowEnabled');\n  if(!record.buffers)","const shadow=gl.getUniformLocation(program,'shadowEnabled');\n  const shadowBefore=shadow==null?0:gl.getUniform(program,shadow);\n  if(!record.buffers)")
 one("const weather=gl.getUniformLocation(program,'weather');\n  const newView=thresholdView", "const weather=gl.getUniformLocation(program,'weather'),shadowBefore=shadow==null?0:gl.getUniform(program,shadow);\n  const newView=thresholdView")
 one("gl.uniform1f(weather,isIn?0:weatherPreset);gl.uniform1f(shadow,sm&&shadowsOn?1:0);","gl.uniform1f(weather,isIn?0:weatherPreset);gl.uniform1f(shadow,shadowBefore??0);")
 # Limit rendering through a one-meter window to the adjacent terrain.
 one("function drawWideLight(gl,program,attr,restore,frame,debugBaseline){","function drawWideLight(gl,program,attr,restore,frame,debugBaseline,sectors=null){")
 one("  for(const s of wideLight.segments){\n   if(WIDE_LIGHT.legacy.includes(s.id))continue;","  for(const s of wideLight.segments){\n   if(sectors&&!sectors.has(s.id)||WIDE_LIGHT.legacy.includes(s.id))continue;")
 one(" function drawPalaceShaftAssembly(gl,program,attr,restore,view,w,h,sky){"," const shaftSkySectors=new Set([PALACE_HOLE.screen,27]);\n function drawPalaceShaftAssembly(gl,program,attr,restore,view,w,h,sky){")
 one("try{drawWideLight(gl,program,attr,restore,cullingFrame(newView,w,h),true);}","try{drawWideLight(gl,program,attr,restore,cullingFrame(newView,w,h),true,y<skyFloor-.08?shaftSkySectors:null);}")
 return s
if __name__=='__main__':
 p=Path(sys.argv[1]);p.write_text(apply(p.read_text()))
