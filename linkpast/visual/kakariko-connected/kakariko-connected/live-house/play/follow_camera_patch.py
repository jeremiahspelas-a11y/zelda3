"""Apply one follow-camera profile at launch, door exit and Z-recenter."""
from pathlib import Path

def apply(s):
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:110],s.count(a))
        s=s.replace(a,b,1)
    one("function updateGroundCamera(){", (Path(__file__).parent/'follow-camera.js').read_text()+"""
const classicFollow=new URLSearchParams(location.search).get('camera')==='classic';
function activeFollow(){return followPreset(conn.indoors(),classicFollow);}
function updateGroundCamera(){""")
    start=s.index("   const boom=3.25;let radius=boom;")
    end=s.index("\n }else if(cameraMode==='fps')eye=",start)
    s=s[:start]+"   eye=followEye(walker,y,b.back,activeFollow(),release,conn.outdoorCam,b.right);"+s[end:]
    one("pitch=mode==='third'?-.31:0;updateGroundCamera();", "pitch=mode==='third'?activeFollow().pitch:0;updateGroundCamera();")
    one("yaw=linkYaw-Math.PI;pitch=-.31;updateGroundCamera();", "yaw=linkYaw-Math.PI;pitch=activeFollow().pitch;updateGroundCamera();")
    one("pitch=s?.type==='room'?-.46:-.31;", "pitch=s?.type==='room'?-.46:activeFollow().pitch;")
    one("yaw=0;linkYaw=Math.PI;pitch=-.31;updateGroundCamera();", "yaw=0;linkYaw=Math.PI;pitch=activeFollow().pitch;updateGroundCamera();")
    one("   if(start==='castle-foliage'){", """   if(start==='castle-south-gate'){
    for(const [x,z] of [[95.75,5.35],[96,5.15],[95.5,4.75]])
     if(w.canStand(x,z,.23)&&set(null,{x,z,y:w.height(x,z)},Math.PI))return;
   }
   if(start==='castle-east-review'){
    for(const [x,z] of [[106.3,-13.8],[106.25,-13.4],[107.8,-13.8]])
     if(w.canStand(x,z,.23)&&set(null,{x,z,y:w.height(x,z)},-Math.PI/4))return;
   }
   if(start==='castle-hedges'){
    for(const [x,z] of [[89.25,-12.75],[89.0,-13.0],[88.75,-13.25]])
     if(w.canStand(x,z,.29)&&set(null,{x,z,y:w.height(x,z)},-3*Math.PI/4))return;
   }
   if(start==='castle-foliage'){""")
    return s
