from pathlib import Path
import json
from .compile import build_field

def install_overworld(s,out):
    here=Path(__file__).resolve().parent
    meta=build_field(here.parents[2],out.parent/'world')
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:96],s.count(a))
        s=s.replace(a,b,1)
    a=s.index('else if(kind<7.5&&kind>6.5){')
    end=s.rfind('}',0,a)
    assert end>0
    s=s[:end]+(here/'waterfall.glsl').read_text()+s[end:]
    one("if(kind>33.5){t=1.;}", (here/'masonry.glsl').read_text()+"else if(kind>33.5){t=1.;}")
    one('const conn=(()=>{','const WIDE_LIGHT='+json.dumps(meta,separators=(',',':'))+';\n'+(here/'rose-hedges.js').read_text()+(here/'orange-caps.js').read_text()+(here/'east-pocket.js').read_text()+(here/'castle-vestibule.js').read_text()+(here/'castle-upper.js').read_text()+(here/'castle-exterior.js').read_text()+(here/'castle-wall-trace.js').read_text()+(here/'waterfall.js').read_text()+(here/'field.js').read_text()+(here/'oak-collision.js').read_text()+(here/'east-expansion.js').read_text()+(here/'cave.js').read_text()+(here/'tree-fit.js').read_text()+(here/'courtyard.js').read_text()+(here/'terrace.js').read_text()+(here/'masonry.js').read_text()+(here.parent/'environment'/'bridge-kit.js').read_text()+(here.parent/'environment'/'meadow-flowers.js').read_text()+(here.parent/'environment'/'bush-kit.js').read_text()+(here.parent/'environment'/'sprite-bush.js').read_text()+(here.parent/'environment'/'radial-oak.js').read_text()+'\nconst conn=(()=>{')
    one(' /* Outdoor tiles share one world transform;', (here/'in-scene.js').read_text()+'\n /* Outdoor tiles share one world transform;')
    one('if(!indoors())return outdoorStep(p,dx,dz);', 'if(!indoors())return walkWide(p,dx,dz);')
    one(' function outdoorCam(x,z,y){\n  if(indoors())return cam(x,z,y);',
        ' function outdoorCam(x,z,y){\n  if(indoors())return cam(x,z,y);const full=fullWorldCamera(x,z,y);if(full!==null)return full;')
    one('function renderOutdoor(gl,program,attr,restore){', 'function renderOutdoor(gl,program,attr,restore){\n  drawWideLight(gl,attr,restore);')
    one("  if(!indoors())return false;\n  drawChunk", "  if(walker.tunnel){drawMountain(gl,attr,true);restore();return true;}\n  if(!indoors())return false;\n  drawChunk")
    one("if(!conn.indoors()&&!cottageCutaway)drawSky", "if(!conn.indoors()&&!cottageCutaway&&!walker.tunnel)drawSky")
    one('function readyExplore(place){', "function readyExplore(place){\n  if(place==='light-world')return openWideLight();")
    one("['Western Well',()=>readyExplore('well')],", "['Wider Light World (terrain preview)',()=>readyExplore('light-world')],['Western Well',()=>readyExplore('well')],")
    one("const owner=(x,z)=>areaAt(x,z)?.id??", "const owner=(x,z)=>areaAt(x,z)?.id??(wideLight?.isWide(x,z)?wideLight.idAt(x,z):null)??")
    one('syncArea();syncPixels', '''syncArea();
    if(!scene&&wideLight?.isWide(walker.x,walker.z)){
     const name=walker.tunnel?'Death Mountain Express · Passage preview':WIDE_LIGHT.names[wideLight.idAt(walker.x,walker.z)]+' · Terrain preview';
     if(sceneBadge.textContent!==name)sceneBadge.textContent=name;
    }
    syncPixels''')
    one("return {tickAir,startWell", "return {wideWorld:()=>wideLight&&({area:wideLight.idAt(walker.x,walker.z),x:walker.x,y:walker.y,z:walker.z,coverage:64}),tickAir,startWell")
    one("window.westernWell=conn.wellDebug;", "window.westernWell=conn.wellDebug;window.lightWorldTerrain=conn.wideWorld;")
    one("const local=button(controls,", """const collision=button(controls,'Collision',()=>{
     mapCollision=!mapCollision;collision.setAttribute('aria-pressed',String(mapCollision));makeMapMarks();
    },'Show native collision on the Light World map');
    const local=button(controls,""")
    one("const port=make(globalMap,'div','wide-port');", """const visit=make(status,'a','wide-visit','Inspect selected screen in 3D');
  visit.hidden=true;
  const mapStatus=make(status,'span','wide-status-text');
  const port=make(globalMap,'div','wide-port');""")
    one("  if(pick){\n   element('rect'", """  mapUI.visit.hidden=!pick||mapMode!=='light';
  if(pick&&mapMode==='light')mapUI.visit.href='?play=light-world&screen='+pick.id+'&overlay=1';
  if(pick){
   element('rect'""")
    one("mapMode=world;mapZoom=1;mapUI.pick=null;","mapMode=world;mapZoom=1;mapUI.pick=null;mapUI.visit.hidden=true;")
    s=s.replace("</style>"," .wide-visit:not([hidden]){display:inline-block;color:#fce19c;font-weight:650;margin-right:.8rem;padding:.5rem 0;}\n</style>",1)
    one("mapLinks=false,mapToken=", "mapLinks=false,mapCollision=false,mapToken=")
    one('mapUI={light,dark,minus,fit,plus,gates,hydro,local,', 'mapUI={light,dark,minus,fit,plus,gates,hydro,collision,local,')
    one('collision,local,status,port,plate,img,svg,foot,pick:null','collision,local,status:mapStatus,visit,port,plate,img,svg,foot,pick:null')
    one("  if(mapMode==='light')for(const r of", """  mapUI.collision.hidden=mapMode!=='light';
  mapUI.collision.setAttribute('aria-pressed',String(mapCollision&&mapMode==='light'));
  if(mapMode==='light'&&mapCollision)element('image',{href:dataRoot+'light-collision-overview.png',x:0,y:0,width:4096,height:4096,'pointer-events':'none'});
  if(mapMode==='light')for(const r of""")
    one("'map reference only')+(pick.paletteDonor", "mapMode==='light'?'terrain preview available':'map reference only')+(pick.paletteDonor")
    one("if(atlasHint==='world'||atlasHint==='dark')", "if(atlasHint==='world-collision')requestAnimationFrame(()=>{conn.openFullAtlas('light');document.querySelector('#full-overworld button[aria-label=\"Show native collision on the Light World map\"]').click();});\nif(atlasHint==='world'||atlasHint==='dark')")
    return s
