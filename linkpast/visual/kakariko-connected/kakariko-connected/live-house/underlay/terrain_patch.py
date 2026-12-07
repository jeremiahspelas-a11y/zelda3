"""Default to a registered native sprite floor where topography is provisional."""
from pathlib import Path
here=Path(__file__).resolve().parent

def apply(s):
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:110],s.count(a))
        s=s.replace(a,b,1)
    one("const conn=(()=>{", (here/'terrain-policy.js').read_text()+"\nconst conn=(()=>{")
    one("let atlasOn=new URLSearchParams(location.search).get('overlay')==='1';const readyAtlases=new Set();",
        """const overlayQuery=new URLSearchParams(location.search).get('overlay');
 const underlayPolicy=terrainUnderlayPolicy(WIDE_LIGHT);
 let castleRaster=overlayQuery===null&&(new URLSearchParams(location.search).get('start')??'').startsWith('castle-footprints');
 const stitchedAtlas=(new URLSearchParams(location.search).get('start')??'')==='world-atlas';
 let atlasOn=overlayQuery==='1'||(overlayQuery===null&&stitchedAtlas), autoTerrain=overlayQuery!=='0'&&!atlasOn;
 const readyAtlases=new Set();""")
    one("function changeAtlas(on){atlasOn=on;atlasOff.hidden=!on;dirty=true;}",
        """function changeAtlas(on,automatic=false){atlasOn=on;autoTerrain=automatic;atlasOff.hidden=!on;dirty=true;}
 function cycleTerrain(){
  if(castleRaster){castleRaster=false;changeAtlas(false);return;}
  if(!wideLight){changeAtlas(!atlasOn);return;}
  if(atlasOn)changeAtlas(false);
  else if(autoTerrain)changeAtlas(true);
  else changeAtlas(false,true);
 }""")
    one("btn('Sprite underlay','Show or hide the registered sprite underlay',()=>{changeAtlas(!atlasOn);syncExplore(true);});",
        "btn('Terrain: Auto','Cycle terrain: Auto, Sprites, 3D',()=>{cycleTerrain();syncExplore(true);});")
    one("  const tilesLabel=atlasOn?'Sprite underlay: on':'Sprite underlay';",
        "  const tilesLabel=wideLight?(atlasOn?'Terrain: Sprites':castleRaster?'Terrain: Castle Sprites':autoTerrain?'Terrain: Auto':'Terrain: 3D'):(atlasOn?'Sprite underlay: on':'Sprite underlay');")
    one("const on=allowed&&atlasOn;",
        "const on=allowed&&(atlasOn||!!wideLight&&autoTerrain);")
    one("gl.uniform1f(state,readyAtlases.has(image)?1:0);",
        "gl.uniform1f(state,readyAtlases.has(image)?(atlasOn?1:2):0);")
    one("wideLight.mesh(s,put,(...args)=>props.push(args));",
        "wideLight.mesh(s,put,(...args)=>props.push(args),stitchedAtlas&&underlayPolicy.fallback(s.id));")
    # Read both controls once per main-program draw, not once per chunk.
    one("function drawWideLight(gl,program,attr,restore){\n  if(!wideLight)return;",
        """function drawWideLight(gl,program,attr,restore){
  if(!wideLight)return;
  const u=gl.getUniformLocation(program,'wideGroundUnderlay');
  const edgeLoc=gl.getUniformLocation(program,'wideSpriteEdges');
  const cornerLoc=gl.getUniformLocation(program,'wideSpriteCorners');
  const tileLoc=gl.getUniformLocation(program,'wideSpriteTile');""")
    one("""if(atlasOn){
    const u=gl.getUniformLocation(program,'wideGroundUnderlay');
    gl.uniform1f(u,1);gl.drawArrays(gl.TRIANGLES,0,groundCount);gl.uniform1f(u,0);""",
        """const castleBase=castleRaster&&WIDE_LIGHT.castleFootprints.screens.includes(s.id);
   if(atlasOn||(autoTerrain&&underlayPolicy.fallback(s.id))||castleBase){
    if(!atlasOn){
     gl.uniform2f(tileLoc,s.ox,s.oz);
     gl.uniform4f(edgeLoc,...(castleBase?[0,0,0,0]:underlayPolicy.edges(s.id)));
     gl.uniform4f(cornerLoc,...(castleBase?[0,0,0,0]:underlayPolicy.corners(s.id)));
    }
    gl.uniform1f(u,1);gl.drawArrays(gl.TRIANGLES,0,groundCount);gl.uniform1f(u,0);""")
    one("uniform float worldAtlasOn,wideGroundUnderlay;",
        """uniform float worldAtlasOn,wideGroundUnderlay;
uniform vec2 wideSpriteTile;
uniform vec4 wideSpriteEdges,wideSpriteCorners;""")
    one("""if(worldAtlasOn>.5&&N.y>.43&&(wideGroundUnderlay>.5||(kind>14.5&&kind<15.5)||(kind>31.5&&kind<32.5)||(kind>33.5&&kind<34.5))){
 vec2 src=(world.xz-worldAtlasRect.xy)/worldAtlasRect.zw;
 if(src.x>=0.&&src.y>=0.&&src.x<=1.&&src.y<=1.){gl_FragColor=vec4(texture2D(worldAtlas,src).rgb,1.);return;}
}""",
        """vec4 spriteTint=vec4(0.);
bool referenceMode=worldAtlasOn>.5&&worldAtlasOn<1.5;
if(N.y>.43&&(referenceMode&&(wideGroundUnderlay>.5||(kind>14.5&&kind<15.5)||(kind>31.5&&kind<32.5)||(kind>33.5&&kind<34.5))||
   worldAtlasOn>1.5&&wideGroundUnderlay>.5)){
 vec2 src=(world.xz-worldAtlasRect.xy)/worldAtlasRect.zw;
 if(src.x>=0.&&src.y>=0.&&src.x<=1.&&src.y<=1.){
  vec3 sprite=texture2D(worldAtlas,src).rgb;
  vec2 t=world.xz-wideSpriteTile;
  vec4 fade=mix(vec4(1.),smoothstep(vec4(0.),vec4(1.50),vec4(t.x,32.-t.x,t.y,32.-t.y)),wideSpriteEdges);
  vec4 diagonal=vec4(length(t),length(vec2(32.-t.x,t.y)),
                    length(vec2(t.x,32.-t.y)),length(vec2(32.)-t));
  fade=min(fade,mix(vec4(1.),smoothstep(vec4(0.),vec4(1.50),diagonal),wideSpriteCorners));
  float blend=referenceMode?1.:min(min(fade.x,fade.y),min(fade.z,fade.w));
  if(blend>.999){gl_FragColor=vec4(sprite,1.);return;}
  spriteTint=vec4(sprite,blend);
 }
}""")
    one("vec3 albedo=clamp(col*t,0.,1.);",
        (here/'castle-ground.glsl').read_text()+"\nvec3 albedo=clamp(col*t,0.,1.);")
    one("gl_FragColor=vec4(clamp(lit,0.,1.),1.);", "gl_FragColor=vec4(mix(clamp(lit,0.,1.),spriteTint.rgb,spriteTint.a),1.);")
    one("mapUI.visit.href='?play=light-world&screen='+pick.id+'&overlay=1';",
        "mapUI.visit.href='?play=light-world&screen='+pick.id+(atlasOn?'&overlay=1':autoTerrain?'':'&overlay=0');")
    one("coverage:64}),tickAir", "coverage:64,terrain:atlasOn?'sprites':castleRaster?'castle-sprites':autoTerrain?'auto':'3d',spriteFallback:64-underlayPolicy.authored.size}),tickAir")
    return s
