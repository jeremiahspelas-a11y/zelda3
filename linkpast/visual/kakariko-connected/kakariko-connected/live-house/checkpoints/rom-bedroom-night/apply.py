"""Apply the cartridge bedroom grade inside the renderer, scoped to its room."""
from pathlib import Path
import shutil,sys
here=Path(__file__).resolve().parent
dist=Path(sys.argv[1] if len(sys.argv)>1 else 'dist')
game=dist/'connected-village'
shutil.copyfile(here/'grade.js',game/'rom-bedroom-grade.js')

p=game/'index.html';s=p.read_text()

def change(old,new):
 global s
 assert s.count(old)==1,old[:150]
 s=s.replace(old,new,1)

if 'uniform vec4 bedroomRoom' not in s:
 change('body.link-opening-rain>canvas{filter:brightness(var(--opening-light,.51)) saturate(.68) sepia(.07) hue-rotate(9deg)}',
 '''body.link-opening-night[data-bedroom-tone]>canvas#cv{filter:none}
body.link-opening-rain>canvas{filter:brightness(var(--opening-light,.51)) saturate(.68) sepia(.07) hue-rotate(9deg)}''')
 change('<script src="/title-art/files/handoff.js?v=bed-iris1"></script>',
        '<script src="./rom-bedroom-grade.js?v=rom-blue2"></script><script src="/title-art/files/handoff.js?v=bed-iris1"></script>')
 change(' let filmLens=null,openingStormBeat=null,organicOpeningWeather=null;',
 ''' let filmLens=null,openingStormBeat=null,organicOpeningWeather=null,bedroomGrade=null;
 function setBedroomGrade(stage,prop=0,flash=0){
  if(!stage||!openingRoom||!window.ZeldaBedroomGrade){
   bedroomGrade=null;delete document.body.dataset.bedroomTone;return;
  }
  const current=window.ZeldaBedroomGrade.profile(stage,prop,flash);
  const r=openingRoom;
  bedroomGrade={...current,rect:[r.x0-.04,r.x1+.04,r.back-.04,r.front+.015]};
  document.body.dataset.bedroomTone=current.phase;
 }''')
 change("  const indoor=!!shellInside()||indoors()&&!stillOutsideInShaft(),rainOn=!indoor&&!homeOpening.active;",
 """  const shell=shellInside(),inBedroom=shell?.model.id==='link-home';
  const indoor=!!shell||indoors()&&!stillOutsideInShaft(),rainOn=!indoor&&!homeOpening.active;""")
 change("""   openingPose=null;document.body.style.setProperty('--opening-light',rainOn?(.56+(openingStormBeat?.strength??0)*.23).toFixed(3):'.74');return false;""",
 """   openingPose=null;setBedroomGrade(inBedroom?'play':null,1);
   document.body.style.setProperty('--opening-light',rainOn?(.56+(openingStormBeat?.strength??0)*.23).toFixed(3):'.74');return false;""")
 change("""  document.body.style.setProperty('--opening-light',(.68+.13*pose.prop+indoorFlash).toFixed(3));""",
 """  setBedroomGrade(stage,pose.prop,indoorFlash);
  document.body.style.setProperty('--opening-light',(.68+.13*pose.prop+indoorFlash).toFixed(3));""")
 change("    stormAudioState,stormVisual:", "    bedroomGrade:()=>bedroomGrade,stormAudioState,stormVisual:")
 change('uniform vec2 openingPorchGrade;',
 '''uniform vec2 openingPorchGrade;
uniform vec4 bedroomRoom,bedroomRed,bedroomGreen,bedroomBlue;
uniform float bedroomLight;
vec3 shadeBedroom(vec3 resolved){
 if(bedroomLight<=0.||world.x<bedroomRoom.x||world.x>bedroomRoom.y||
   world.z<bedroomRoom.z||world.z>bedroomRoom.w)return resolved;
 vec4 paint=vec4(resolved,1.);
 return clamp(vec3(dot(paint,bedroomRed),dot(paint,bedroomGreen),dot(paint,bedroomBlue))*bedroomLight,0.,1.);
}''')
 change('void main(){if(portalDrawMode>.5){gl_FragColor=portalDrawMode',
        'void renderRoomLighting(){if(portalDrawMode>.5){gl_FragColor=portalDrawMode')
 change(' gl_FragColor=vec4(resolved,1.);}`));gl.linkProgram(p);',
 ''' gl_FragColor=vec4(resolved,1.);}
void main(){renderRoomLighting();gl_FragColor.rgb=shadeBedroom(gl_FragColor.rgb);}
`));gl.linkProgram(p);'''.replace('\\`','`'))
 change("gl.uniform4fv(gl.getUniformLocation(p,'openingLampPoint'),openingLampFrame.flame);",
 """const bedroom=conn.bedroomGrade();
gl.uniform1f(gl.getUniformLocation(p,'bedroomLight'),bedroom?.flash??0);
if(bedroom){
 gl.uniform4fv(gl.getUniformLocation(p,'bedroomRoom'),bedroom.rect);
 for(const [name,i] of [['bedroomRed',0],['bedroomGreen',5],['bedroomBlue',10]]){
  const a=bedroom.values;
  gl.uniform4f(gl.getUniformLocation(p,name),a[i],a[i+1],a[i+2],a[i+4]);
 }
}
gl.uniform4fv(gl.getUniformLocation(p,'openingLampPoint'),openingLampFrame.flame);""")
 p.write_text(s)
