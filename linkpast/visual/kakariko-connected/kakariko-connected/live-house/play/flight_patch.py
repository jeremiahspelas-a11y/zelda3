"""Use one full-world camera on keyboard and touch, without moving Link."""
from pathlib import Path
here=Path(__file__).resolve().parent

def apply(s):
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:120],s.count(a))
        s=s.replace(a,b,1)
    one(" function fullWorldCamera(x,z,y){", (here/'world-flight.js').read_text()+"""
 function moveFly(dx,dz,dy){eye=moveAtlasEye(eye,dx,dz,dy,wideLight?WIDE_LIGHT:null);}
 function fullWorldCamera(x,z,y){""")
    one("  const x=cameraMode==='map'?tx:walker.x,z=cameraMode==='map'?tz:walker.z;\n  const pad=cameraMode==='map'?73:10,seen=new Set();",
        "  const {x,z,pad}=flightChunkWindow(cameraMode,eye,walker,tx,tz),seen=new Set();")
    one("if(cameraMode==='fly'){eye.x=clamp(eye.x+m.dx,-100,100);eye.z=clamp(eye.z+m.dz,-100,100);eye.y=clamp(eye.y+up*speed*dt,-5,75);}",
        "if(cameraMode==='fly'){conn.moveFly(m.dx,m.dz,up*speed*dt);}")
    one("if(cameraMode==='fly'){eye.x=clamp(eye.x+dx,-100,100);eye.z=clamp(eye.z+dz,-100,100);}",
        "if(cameraMode==='fly'){moveFly(dx,dz,0);}")
    one(" function toggleExploreMotion(){"," let flyReturn=null;\n function toggleExploreMotion(){")
    one("const heading=yaw;setCameraMode('third');yaw=heading;updateGroundCamera();",
        "const heading=flyReturn?.yaw??yaw,elevation=flyReturn?.pitch;setCameraMode('third');yaw=heading;if(elevation!=null)pitch=elevation;updateGroundCamera();flyReturn=null;")
    one("setCameraMode('fly');eye.y+=2.5;",
        "flyReturn={yaw,pitch};setCameraMode('fly');moveFly(0,0,3.5);pitch=-.23;")
    one("return {wideWorld:","return {moveFly,wideWorld:")
    one('html[data-rom-main] #explore-actions button[aria-label="Switch between walking and flying"],\n','')
    one("const label=flying?'Walk':'Fly';","const label=flying?'Back to Link':'Fly';")
    one("travelToggle.hidden=indoors()||!!nativeHouse.inside(walker);","travelToggle.hidden=indoors()||!!nativeHouse.inside(walker)||!!walker.tunnel;")
    return s
