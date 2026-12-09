from pathlib import Path
import sys
here=Path(__file__).resolve().parent
site=Path(sys.argv[1] if len(sys.argv)>1 else 'dist/connected-village')
def edit(a,b):
 global s
 assert s.count(a)==1,(s.count(a),a[:140])
 s=s.replace(a,b,1)
def span(a,b,new=''):
 global s
 i=s.index(a);j=s.index(b,i+len(a));s=s[:i]+new+s[j:]
html=site/'index.html';s=html.read_text()
span('const openingWestMs=','// Pose-independent coverage')
span('function openingStageCamera(', 'function makeStormOpening(', (here/'direction.js').read_text()+'\n')
edit('openingWestMs+openingSouthMs','OPENING_DEPARTURE_MS')
edit('  toggle(t){from=state(t);to=1-to;at=t;return to;},','  toggle(t){from=state(t);to=1-to;at=t;return to;},\n  stage(angle,t){from=to=Math.max(0,Math.min(1,angle));at=t;},')
edit('let openingStaging=null,openingFigure=null,manualFilmAt=', 'let openingStaging=null,openingFigure=null,filmLatch=false,manualFilmAt=')
edit('    if(linkHomeDoor.target())linkHomeDoor.toggle(t);\n    stormPath=null;', '    linkHomeDoor.stage(0,t);filmLatch=false;\n    stormPath=null;')
edit('return {active:!!stormStart&&nativeOpeningHasRain(room),inside:!!shellInside()||!!room};',
'''const openIntoStorm=homeOpening?.active&&linkHomeDoor.state(performance.now())>.62;
  return {active:!!stormStart&&nativeOpeningHasRain(room),inside:(!!shellInside()&&!openIntoStorm)||!!room};''')
edit('''  organicOpeningWeather??=globalThis.LightWorldStorm?.makeStormTimeline?.();
  openingStormBeat=organicOpeningWeather?.(clock,outside,!!gentlerStorm?.matches)
   ??globalThis.LightWorldStorm?.stormBeat(clock,outside,!!gentlerStorm?.matches)??null;''',
'''  const porch=!!stormStart&&homeOpening.active&&linkHomeDoor.state(t)>.036?openingRoom.front+.018:null;
  organicOpeningWeather??=globalThis.LightWorldStorm?.makeStormTimeline?.();
  openingStormBeat=organicOpeningWeather?.(clock,outside||porch!==null,!!gentlerStorm?.matches)
   ??globalThis.LightWorldStorm?.stormBeat(clock,outside||porch!==null,!!gentlerStorm?.matches)??null;
  if(openingStormBeat&&porch!==null)openingStormBeat.porch=porch;''')
span('   stormPath=stormUnclePath(geared,openingRoom,elapsed);','  }else{\n   const prep=', '''   stormPath=stormUnclePath(geared,openingRoom,elapsed,linkHomeStudio?.h,wideLight?.height);
   openingFigure=stormPath;
   linkHomeDoor.stage(stormPath.leaf,t);
   if(elapsed>=openingUnlatchAt&&!filmLatch){filmLatch=true;dungeonCue('cottage.door');}
''')
edit("  if(stage==='ready'&&linkHomeDoor.target()){linkHomeDoor.toggle(t);}", "  if(stage==='ready'&&filmLatch)linkHomeDoor.stage(1,t);")
edit("'?stage=grounded-opening1'","'?stage=continuous-opening1'") if "'?stage=grounded-opening1'" in s else edit('?stage=grounded-opening1','?stage=continuous-opening1')
edit('<script src="./opening-storm.js"></script>','<script src="./opening-storm.js?doorsill=1"></script>')
edit('uniform vec4 openingLampPoint,openingTorchPoint;', 'uniform vec4 openingLampPoint,openingTorchPoint;\nuniform vec2 openingPorchGrade;')
edit('gl_FragColor=vec4(mix(clamp(lit,0.,1.),spriteTint.rgb,spriteTint.a),1.);',
'''vec3 resolved=mix(clamp(lit,0.,1.),spriteTint.rgb,spriteTint.a);
 float porchShade=openingPorchGrade.y*smoothstep(openingPorchGrade.x,openingPorchGrade.x+.16,world.z);
 resolved=mix(resolved,resolved*vec3(.36,.48,.67),porchShade);
 gl_FragColor=vec4(resolved,1.);''')
edit("gl.uniform4fv(gl.getUniformLocation(p,'openingTorchPoint'),openingLampFrame.torch);",
'''gl.uniform4fv(gl.getUniformLocation(p,'openingTorchPoint'),openingLampFrame.torch);
gl.uniform2f(gl.getUniformLocation(p,'openingPorchGrade'),stormFrame?.porch??0,stormFrame?.porch!=null?.92-(stormFrame.strength??0)*.31:0);''')
edit('beat:stormFrame,reduced:conn.stormReduced(),viewWidth:w});','beat:stormFrame,porch:stormFrame.porch,reduced:conn.stormReduced(),viewWidth:w});')
html.write_text(s)
actor=site/'uncle-equipment/uncle_actor.js';s=actor.read_text()
edit('  const baseY=hipFloor+(sitY-hipFloor)*seated;', '''  const crouch=clamp(stage.crouch);
  const baseY=hipFloor+(sitY-hipFloor)*seated-.343*crouch;''')
edit('if(seated>0||stage.feet&&stage.seatPlant>0){','if(seated>0||crouch>0||stage.feet&&stage.seatPlant>0){')
edit('    ankle.y=foot.y+(hipFloor-baseY)/S;','    ankle.y=foot.y+(hipFloor-baseY)/S;\n    ankle.z+=.07*crouch;')
edit('''   const id=side==='Left'?'sword':'shield',mark=stage[id],held=!mark||!!mark.taken;''','''   const id=side==='Left'?'sword':'shield',mark=stage[id],held=!mark||!!mark.taken;
   // His shield stays strapped to the forearm. The free right hand can
   // reach the lower latch while the sword remains in the left grip.
   if(side==='Left'&&crouch>0){
    aim('LeftArm','LeftForeArm',[.28,-.96,.02],crouch*.84);
    aim('LeftForeArm','LeftHand',[.02,-.88,.26],crouch*.82);
   }''')
edit('''  return {hip,baseY};''','''  if(crouch>0){
   const spine=bone('Spine'), tilt=new T.Quaternion().setFromAxisAngle(worldVector([1,0,0]),.38*crouch);
   orient('Spine',tilt.multiply(spine.getWorldQuaternion(new T.Quaternion())));
  }
  if(stage.latch){
   const {weight}=stage.latch, hand=point('RightHand'),target=worldToRig(stage.latch);
   // Leave the wrist just behind the iron; the fingers meet the latch.
   target.z-=.028/S;
   limb('RightArm','RightForeArm','RightHand',hand.lerp(target,clamp(weight)),worldVector([-.67,-.75,-.34]));
  }
  return {hip,baseY};''')
actor.write_text(s)
rain=site/'opening-storm.js';s=rain.read_text()
s=s.replace('varying float tip;', 'varying float tip;\n varying mediump float splashZ;\n uniform mediump vec2 porchClip;')
edit('  float box=34.;','  float box=mix(34.,15.,porchClip.x);')
edit('  tip=e;', '  tip=e;splashZ=eye.z+d.z;')
edit('  float a=fade*smoothstep(0.,.40,tip);',
'''  float a=fade*smoothstep(0.,.40,tip)*mix(1.,smoothstep(porchClip.y,porchClip.y+.18,splashZ),porchClip.x);''')
edit("'flash','amount'].map","'flash','amount','porchClip'].map")
edit('beat,reduced,viewWidth})','beat,porch,reduced,viewWidth})')
edit('    gl.uniform2f(u.lens,fx,fy);','    gl.uniform2f(u.lens,fx,fy);\n    gl.uniform2f(u.porchClip,Number.isFinite(porch)?1:0,porch??0);')
rain.write_text(s)
