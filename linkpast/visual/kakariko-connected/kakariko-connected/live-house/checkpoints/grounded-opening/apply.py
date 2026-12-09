from pathlib import Path
import sys
here=Path(__file__).resolve().parent
site=Path(sys.argv[1] if len(sys.argv)>1 else 'dist/connected-village')
html=site/'index.html'
s=html.read_text()
def edit(a,b):
    global s
    assert s.count(a)==1, (s.count(a),a[:120])
    s=s.replace(a,b,1)
a=s.index('/* House marks are registered to the existing room,')
b=s.index('function makeStormOpening',a)
s=s[:a]+(here/'stage.js').read_text()+'\n'+s[b:]
edit(''' const railX=R-.025,wallZ=N+.49;
 block(railX-.035,railX+.013,wallZ-.27,wallZ+.63,y+.805,y+.967,shade(dark,.84),5,.009);
 for(const [Z,H] of [[wallZ-.10,.874],[wallZ+.45,.854]]){''',''' const {railX,wallZ,sword,shield}=linkHomeRack(p,{R,N});
 block(railX-.035,railX+.013,wallZ-.27,wallZ+.63,y+.805,y+.967,shade(dark,.84),5,.009);
 for(const {z:Z,y:markY} of [sword,shield]){
  const H=markY-y;''')
edit('   openingFigure=openingStagePose(marks,openingRoom,prep);',
'''   openingFigure=stage==='begin'||stage==='establish'?openingChairPose(marks,openingRoom,stage==='begin'?0:elapsed)
    :openingStagePose(marks,openingRoom,prep);''')
edit('?stage=wall-gear1','?stage=grounded-opening1')
html.write_text(s)
actor=site/'uncle-equipment/uncle_actor.js'
s=actor.read_text()
edit('staged.baseY+S*src[a+1]', 'staged.baseY+S*(src[a+1]-rootPos.y)')
edit(' const upper=new T.Vector3(0,1,0);',''' // Calibrate the ankle heights independently against each shoe, not the root.
 const restAnkle=Object.fromEntries(['Left','Right'].map(side=>[side,bone(side+'Foot').getWorldPosition(new T.Vector3()).y]));
 const upper=new T.Vector3(0,1,0);''')
edit('''    const q=bone(f).getWorldQuaternion(new T.Quaternion());''','''    const fixed=stage.feet?.[side],plant=clamp(stage.seatPlant);
    if(fixed&&plant)ankle.lerp(worldToRig({...fixed,y:fixed.y+.009+S*Math.max(.04,restAnkle[side]-floor)}),plant);
    const q=bone(f).getWorldQuaternion(new T.Quaternion());''')
# When leaving the chair, fade out the actual planted ankle target into
# the first walk cycle. Keep legacy no-stage/stand paths intact.
edit('   if(seated>0){\n    const f=side+', '   if(seated>0||stage.feet&&stage.seatPlant>0){\n    const f=side+')
actor.write_text(s)
