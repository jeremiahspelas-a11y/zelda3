"""Apply ROM-measured mechanic footprints to the live overworld; inferred heights stay explicit."""
from pathlib import Path
import json
from environment.smithy import make_smithy

def install_smithy(s,out):
 here=Path(__file__).resolve().parent
 def one(a,b):
  nonlocal s
  assert s.count(a)==1,(a[:160],s.count(a))
  s=s.replace(a,b,1)
 e=json.loads((here.parent/'elevation/evidence.json').read_text())
 data=make_smithy(here.parent/'data',out.parent/'world',e)
 one("const ANNEX_MODULE=","const SMITHY_MODULE="+data+";\nconst SMITHY_BITS=new Uint8Array(CONNECTED_WORLD.areas[34].grid.match(/../g).map(x=>parseInt(x,16)));\nconst ANNEX_MODULE=")
 # Use the independently decoded ROM staircase rectangles instead of hand approximations.
 current=json.loads(s.split('const ANNEX_MODULE=',1)[1].split(';\nconst MAZE_MODULE=',1)[0])
 current['stairs']=[[(x+u)/2,z,u-x,w-z] for [x,z,u,w] in (q['box'] for q in e['41']['classes']['stairs'])]
 one("const ANNEX_MODULE="+s.split('const ANNEX_MODULE=',1)[1].split(';\nconst MAZE_MODULE=',1)[0], "const ANNEX_MODULE="+json.dumps(current,separators=(',',':')))
 one("function areaHeight(s,x,z){\n  if(s.id===41)","function areaHeight(s,x,z){\n  if(s.id===34)return smithyHeight(x,z);\n  if(s.id===41)")
 one("const conn=(()=>{","const conn=(()=>{\n"+(here/'environment/smithy-props.js').read_text())
 one(" function annexHeight(x,z){",(here/'environment/smithy.js').read_text()+'\n function annexHeight(x,z){')
 one(" function outdoorStep(p,dx,dz){"," function outdoorStep(p,dx,dz){\n  if(p.drop&&performance.now()-p.drop.t0<320)return {...p,reason:''};")
 one("if(s){\n    const next=free(s,x,z);","""if(s){
    if(s.id===34){
     if(smithyPropHit(s,x,z,.16,q.y+.06))return {...q,reason:'Bush, rock or fence'};
     const mouth=smithyPortalStep(s,q,x,z);
     if(mouth){if(mouth.smithyPortal)return mouth;q=mouth;continue;}
     const q2=smithyTransition(s,q,x,z,dx,dz);
     if(q2){if(q2.reason||q2.drop)return q2;q=q2;continue;}
     if([0x28,0x29,0x2a,0x2b,0x2c,0x2d,0x2e,0x2f].includes(tile(s,x,z))&&!smithyProjectedFace(s,x,z,tile(s,x,z)))return {...q,reason:'Ledge · use the stairs'};
    }
    const next=free(s,x,z);""")
 one("if(s.type==='area'&&(s.id===40||s.id===41)){","if(s.type==='area'&&(s.id===34||s.id===40||s.id===41)){")
 one("if(s.id===MAZE_MODULE.id||s.id===ANNEX_MODULE.id)continue;","if(s.id===34||s.id===MAZE_MODULE.id||s.id===ANNEX_MODULE.id)continue;")
 one("const author=s.id===40?MAZE_MODULE:s.id===41?ANNEX_MODULE:null;","const author=s.id===34?SMITHY_MODULE:s.id===40?MAZE_MODULE:s.id===41?ANNEX_MODULE:null;")
 one("annexArchitecture(s,v,put,box);","annexArchitecture(s,v,put,box);smithyRavine(s,v,put,box);smithyProps(s,v,put,box);")
 one("(s.id===40||s.id===41?[]:OUTDOOR_FORMS","(s.id===34||s.id===40||s.id===41?[]:OUTDOOR_FORMS")
 one("if(s.id!==40&&s.id!==41)return;","if(s.id!==34&&s.id!==40&&s.id!==41)return;")
 one("const houses=s.id===40?[ANNEX_MODULE.mazeBuilding]:ANNEX_MODULE.buildings;","const houses=s.id===34?[SMITHY_MODULE.shop]:s.id===40?[ANNEX_MODULE.mazeBuilding]:ANNEX_MODULE.buildings;")
 one("   if(g.sign==='book' || g.sign==='game'){","""   if(g.sign==='smithy'){
    box(door-.28,w+.032,.56,.08,.30,beam,base+1.52);
    const ore=rgb('#b9a78d'),y=base+1.63;
    box(door-.194,w+.108,.385,.033,.052,ore,y);
    box(door-.045,w+.108,.10,.033,.095,ore,y-.075);
    box(x+.78,m-.63,.48,.46,.75,stone,peak-.41);
    box(x+.734,m-.676,.574,.552,.108,shade(stone,.78),peak+.31);
   }
   if(g.sign==='book' || g.sign==='game'){""")
 one("const mask=s.type==='area'&&(s.id===40||s.id===41)&&!MAZE_PIXELS;","const mask=s.type==='area'&&(s.id===34||s.id===40||s.id===41)&&!MAZE_PIXELS;")
 one("const fitted=s&&(s.id===40||s.id===41)?[...ANNEX_MODULE.buildings,ANNEX_MODULE.mazeBuilding].find(b=>b.id===p.id):null;","""if(s?.id===34&&p.id===17){
   const X=s.ox+SMITHY_MODULE.cave.door[0],Z=s.oz+smithyFaceZ()+.62;
   const q={x:X,z:Z,y:0};doorCache.set('out'+p.id,q);return q;
  }
const fitted=s&&(s.id===34||s.id===40||s.id===41)?[...ANNEX_MODULE.buildings,ANNEX_MODULE.mazeBuilding,SMITHY_MODULE.shop,SMITHY_MODULE.cave].find(b=>b.id===p.id):null;""")
 # At the Smithy's west gate, use the village's world-space green and worn ground palette.
 one("  float ramp=(1.-smoothstep","""  if(connArea<35.){
    float wear=noise(uv*1.8),meadow=noise(uv*.43);
    vec3 turf=mix(vec3(.30,.40,.21),vec3(.39,.49,.25),meadow);
    turf*=.87+.23*wear+.12*filteredNoise(uv*9.)+.07*filteredNoise(uv*34.);
    turf=mix(turf,vec3(.36,.35,.22),.17*smoothstep(.54,.82,wear));
    float u=world.x-connRect.x,v=world.z-connRect.y;
    float extendedTurf=smoothstep(10.5,12.,u)*(1.-smoothstep(21.,22.5,u))*smoothstep(12.05,12.60,v);
    if(world.y>.52&&v<15.01)col=mix(col,turf,extendedTurf);
    col=mix(col,turf,1.-smoothstep(.025,1.75,world.x-connRect.x));
  }
  float ramp=(1.-smoothstep""")
 one("if(s)return !laneAt(x,z)&&hard(tile(s,x,z),false)&&y<areaHeight(s,x,z)+1.22;", """if(s){
   const k=tile(s,x,z);
   if(smithyPropHit(s,x,z,0,y))return true;
   if(s.id===34&&smithyFaceRun(x-s.ox)){
    const edge=s.oz+smithyToeAt(x-s.ox),d=z-edge, [mouthX]=SMITHY_MODULE.cave.door;
    if(Math.abs(d)<.12&&y<smithyLocalHeight(x,edge,true)-.02&&y>.025&&
       !(Math.abs(x-s.ox-mouthX)<.48&&y<.97))return true;
    if(smithyProjectedFace(s,x,z,k))return false;
   }
   if(s.id===34&&z>=0&&z<21.35&&Math.abs(x-s.ox-smithyEastAt(z)[0])<.09&&y>HYDRO.surfaces[4]-.11&&y<smithyLocalHeight(x,z,z<12,false,true)-.02)return true;
   return !smithyProjectedFace(s,x,z,k)&&!smithyPropMasksTile(s,x,z,k)&&!laneAt(x,z)&&hard(k,false)&&y<areaHeight(s,x,z)+1.22;
  }""")
 one(" function section(h,actions)", """ function smithyProof(kind){
  const s=getScene('area',34);
  if(kind==='shop'){
   const [u,v]=SMITHY_MODULE.shop.door,x=s.ox+u,z=s.oz+v+.36;
   return set(s,{x,z,y:areaHeight(s,x,z)},0);
  }
  if(kind==='creek'){
   const x=s.ox+29.15,z=s.oz+17.7,p=free(s,x,z,.16);
   if(p)return set(s,p,-Math.PI/2);
  }
  const x=kind==='ledge'?51.7:kind==='diagonal'?54.1:kind==='toe'?52.25:kind==='cave'?48.99:kind==='well'||kind==='drop'?51:46;
  const z=kind==='ledge'||kind==='drop'?14.68:kind==='diagonal'?15.1:kind==='toe'?15.43:kind==='cave'?smithyFaceZ()+.62:kind==='well'?17.42:15.17;
  return set(s,{x,z,y:areaHeight(s,x,z)},kind==='ledge'||kind==='drop'?Math.PI:0);
 }
 function section(h,actions)""")
 one("  const mapNote=document.createElement('p');", """  if(scene?.type==='area'&&scene.id===34)section('Smithy elevation',[['Smithy door',()=>smithyProof('shop')],['Creek bank',()=>smithyProof('creek')],['Foot of the stairs',()=>smithyProof('stairs')],['Top of the south ledge',()=>smithyProof('ledge')],['Foot of the dirt cliff',()=>smithyProof('toe')],['Cave approach',()=>smithyProof('cave')],['Open well shaft',()=>smithyProof('well')],['Walk off toward the well',()=>smithyProof('drop')]]);
  const mapNote=document.createElement('p');""")
 one("openTrail,active:","openTrail,smithyProof,releaseElevationInput:()=>{heldSmithyLedge=null;},active:")
 one("if(!x&&!z&&!houseAssist&&!(up&&cameraMode==='fly')){","if(!x&&!z&&!houseAssist&&!(up&&cameraMode==='fly')){conn.releaseElevationInput();")
 one("const requestedTrail = new URLSearchParams(location.search).get('trail');","""const smithyHint = new URLSearchParams(location.search).get('smithy');
if((['shop','stairs','ledge','toe','diagonal','creek','cave','well','drop'].includes(smithyHint))&&gl)requestAnimationFrame(()=>conn.smithyProof(smithyHint));
const requestedTrail = new URLSearchParams(location.search).get('trail');""")
 one("Village · Maze · South Annex refined. Smithy, Fortune Teller and Lost Woods remain earlier blockouts.","Village · Maze · South Annex · Smithy refined. Fortune Teller and Lost Woods remain earlier blockouts.")
 return s
