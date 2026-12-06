"""Stitch original wet regions and fit adjoining land, keeping the gameplay graph intact."""
from pathlib import Path
import json,numpy as np
from scipy.ndimage import distance_transform_edt
from functools import lru_cache
here=Path(__file__).resolve().parent

def water_data():
    ev=json.loads((here.parent/'atlas'/'water-evidence.json').read_text())
    body=np.concatenate([np.fromiter(map(int,ev['bodies'][str(id)]),dtype=np.uint8).reshape(64,64) for id in [18,26]],axis=0)
    corners=np.zeros((129,65),np.uint8)
    for j in (0,1):
        for i in (0,1):
            touched=corners[j:j+128,i:i+64]
            assert not ((touched!=0)&(body!=0)&(touched!=body)).any()
            np.maximum(touched,body,out=touched)
    distance,idx=distance_transform_edt(corners==0,return_indices=True)
    nearest=corners[tuple(idx)]
    surface=np.array([0.,*ev['surfaces'][1:]])[nearest]
    # Match the original rock skirt and spread the larger lake drop back into
    # its own bank. Dry terraces and unrelated ponds retain separate levels.
    span=np.choose(nearest,[2.0,1.38,1.38,2.8,2.0])
    u=np.clip(distance*.5/span,0,1);u=u*u*(3-2*u)
    h=surface-.26+(2.20513-surface+.26)*u
    ev['heights']=np.round(h*1000).astype(int).ravel().tolist()
    return ev

def stitch_surfaces(s):
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:110],s.count(a))
        s=s.replace(a,b,1)
    # Allow smooth vertex tint on the existing water lattice: no new primitives.
    one("v.push(...q[i],...col,k,...n);", "v.push(...q[i],...(typeof col==='function'?col(i):col),k,...n);")
    # Preserve the original kind-6 lake SFX shading everywhere except the Smithy.
    one("t=.94+.09*noise(world.xz*6.0);}", "t=.94+.09*noise(world.xz*6.0);\n"+(here/'environment'/'smithy-water.glsl').read_text()+"}")
    d=water_data()
    one('const EAST_IDS=new Set([18,26]), EAST_WATER_Y=1.46;',
        'const EAST_IDS=new Set([18,26]);\nconst HYDRO='+json.dumps(d,separators=(',',':'))+';')
    start=s.index(' function eastHeight(')
    end=s.index('   if(s.id!==18)return;',start)
    s=s[:start]+(here/'environment'/'shoreline.js').read_text()+'\n function eastDetails(s,v,put,box){\n   if(!EAST_IDS.has(s.id))return;\n   drawDrainage(s,put);\n'+s[end:]
    one(' function smithyHeight(x,z,bankSide,stairSide,landOnly){',' function smithyLocalHeight(x,z,bankSide,stairSide,landOnly){')
    one(' let heldSmithyLedge=null;', ''' function smithyHeight(x,z){
  if(z===0)return eastHeight(x,0);
  const X=Math.floor((x-32)*2),Z=Math.floor(z*2),id=basinAt(34,X,Z);
  let y=smithyLocalHeight(x,z);
  if(id===3||id===4)y=HYDRO.surfaces[id]-.40;
  // The Woods and the Smithy share all 65 north edge vertices. Blend in
  // the first four units only; stairs, ravine and the original drop stay put.
  const north=1-smooth(z/4.2);
  y+=(eastHeight(x,0)-y)*north;
  if(Math.abs((x-32)*2-X)<1e-6&&Math.abs(z*2-Z)<1e-6){
   for(const i of [X-1,X])for(const j of [Z-1,Z]){
    const wet=basinAt(34,i,j);
    if(wet)y=Math.min(y,HYDRO.surfaces[wet]-.16);
   }
  }
  return y;
 }
 let heldSmithyLedge=null;''')
    start=s.index('  // Actual 8×8 water cells')
    end=s.index('  const [l,t,u,w]=',start)
    s=s[:start]+'  drawDrainage(s,put);\n'+s[end:]
    one('return 1.16*(1-smooth((x+4.8)/4.5)*(1-smooth((Math.abs(z-61)-1.10)/1.5)));',"""const base=1.16*(1-smooth((x+4.8)/4.5)*(1-smooth((Math.abs(z-61)-1.10)/1.5)));
   if(x>-2.6&&z<33.25){
    const seam=(1-smooth(-x/2.6));
    return base+(annexHeight(0,z)-base)*seam;
   }
   return base;""")
    # Use one terrain join weight for the new shore on both sides of the map border.
    one('  float ramp=(1.-smoothstep', '''  if(connArea==26.||connArea==34.){
    float join=1.-smoothstep(.03,1.38,abs(world.z));
    vec3 riparian=mix(vec3(.30,.40,.21),vec3(.39,.49,.25),noise(uv*.43));
    riparian*=.87+.23*noise(uv*1.8)+.12*filteredNoise(uv*9.)+.07*filteredNoise(uv*34.);
    col=mix(col,riparian,join);
  }
  float ramp=(1.-smoothstep''')
    one(' function openTrail(id){',""" function shoreView(){
  const s=getScene('area',26),p=find(s,39.20,-13.85,1.5);
  if(!p)return false;
  if(!set(s,p,Math.PI/2))return false;
  setCameraMode('fly');
  yaw=Math.PI/2;pitch=-.52;eye={x:46,y:9.8,z:-13.85};
  $('cameraHint').textContent='West Woods shoreline · fly to inspect both banks';
  dirty=true;return true;
 }
 function openTrail(id){""")
    one('openTrail,openAtlas,openFullAtlas','openTrail,shoreView,openAtlas,openFullAtlas')
    one("const requestedTrail = new URLSearchParams(location.search).get('trail');","""const requestedTrail = new URLSearchParams(location.search).get('trail');
if(new URLSearchParams(location.search).get('shore')==='woods'&&gl)requestAnimationFrame(()=>conn.shoreView());""")
    # The atlas opens from the same route and can opt straight into seam mode.
    one("let mapMode='light',mapZoom=1,mapLinks=false", "let mapMode='light',mapZoom=1,mapHydro=new URLSearchParams(location.search).get('water')==='1',mapLinks=false")
    one("  const local=button(controls", """  const hydro=button(controls,'Water & banks',()=>{
   mapHydro=!mapHydro;hydro.setAttribute('aria-pressed',String(mapHydro));makeMapMarks();
  });
  const local=button(controls""")
    one("plus,gates,local,status","plus,gates,hydro,local,status")
    one("  if(pick){", """  if(mapHydro){
   for(const [a,b,x1,y1,x2,y2,k] of m.surfaceSeams?.spans??[]){
    element('line',{x1,y1,x2,y2,stroke:k===3?'#4ff2ff':'#ffa56b','stroke-opacity':k===3?1:.77,'stroke-width':k===3?17:9,'stroke-linecap':'round'});
   }
  }
  if(pick){""")
    one("  }else status.textContent=mapOptions[mapMode]", """  }else if(mapHydro&&m.surfaceSeams)status.textContent=mapOptions[mapMode]+' · '+m.surfaceSeams.bridgedSeams+' screen joins with continuous water · cyan: connected water · amber: bank';
  else status.textContent=mapOptions[mapMode]""")
    one("  mapUI.gates.setAttribute", "  mapUI.hydro.setAttribute('aria-pressed',String(mapHydro));\n  mapUI.gates.setAttribute")
    return s
