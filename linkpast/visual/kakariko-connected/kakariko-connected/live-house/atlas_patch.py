"""Use a single retail atlas and coordinate transform throughout the connected village."""
from pathlib import Path

def register_atlas(s,out):
 here=Path(__file__).resolve().parents[1]/'atlas'
 def one(a,b):
  nonlocal s
  assert s.count(a)==1,(a[:162],s.count(a))
  s=s.replace(a,b,1)
 cfg=(out.parent/'world/kakariko-combined.json').read_text()
 one('const MAZE_PIXELS=', 'const ATLAS='+cfg+';\nconst MAZE_PIXELS=')
 one('<style>#inside,#secret','<style>'+(here/'panel.css').read_text()+'</style><style>#inside,#secret')
 one(" const display=document.createElement('button');", (here/'panel.js').read_text()+"\n const display=document.createElement('button');")
 one("document.body.append(dialog,fade);","document.body.append(dialog,fade,spriteAtlas);")
 one("['Back to village square',()=>set(null,walkWorld.at(3,-3),0)],['Close map',()=>{}]", "['Combined sprite map',openAtlas],['Back to village square',()=>set(null,walkWorld.at(3,-3),0)],['Close map',()=>{}]")
 one("bar.insertBefore(sceneBadge,display.nextSibling);","bar.insertBefore(sceneBadge,display.nextSibling);bar.insertBefore(atlasOff,sceneBadge.nextSibling);")
 # Use the combined atlas coordinates for the shared gate, checked against previous straight-line placement.
 one("const edge=a.point(0,0)[dx?0:1],zero=a.point(0,0)[dx?1:0];","""const match=ATLAS.trails.find(t=>t.id===r.id);
  if(!match)throw Error('Missing atlas trail '+r.id);
  const edge=match.seam[dx?0:1],zero=match.seam[dx?1:0]-(r.range[0]+r.range[1])/4;""")
 one("const image=mask?'a'+s.id+'-material.png':s.base.image;","""const atlasRegion=s.type==='area'&&!mask;
  const image=atlasRegion?ATLAS.image:mask?'a'+s.id+'-material.png':s.base.image;""")
 one("gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,mask?gl.LINEAR:gl.NEAREST);gl.generateMipmap(gl.TEXTURE_2D);","gl.TEXTURE_MIN_FILTER,atlasRegion?gl.NEAREST:gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,mask?gl.LINEAR:gl.NEAREST);if(!atlasRegion)gl.generateMipmap(gl.TEXTURE_2D);")
 one("gl.uniform4f(rectLoc,s.ox,s.oz,32,32);","gl.uniform4f(rectLoc,...(atlasRegion?ATLAS_BOX:[s.ox,s.oz,32,32]));")
 # Share the atlas GPU upload with all outdoor crops and the live comparison.
 a=s.index('  if(!imageCache.has(image)){',s.index(' function drawChunk('))
 b=s.index('  gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,imageCache.get(image));',a)
 init=s[a:b].replace('dirty=true;};img.src', 'if(atlasRegion)atlasReady=true;dirty=true;};img.src')
 helper=""" function ensureAreaTexture(gl,image,mask,atlasRegion){
"""+init+"""  return imageCache.get(image);
 }
 function bindAtlasOverlay(gl,program,allowed){
  const on=allowed&&atlasOn;
  const state=gl.getUniformLocation(program,'worldAtlasOn');
  if(!on){gl.uniform1f(state,0);return;}
  const tex=ensureAreaTexture(gl,ATLAS.image,false,true);
  gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.uniform1i(gl.getUniformLocation(program,'worldAtlas'),6);
  gl.uniform4f(gl.getUniformLocation(program,'worldAtlasRect'),...ATLAS_BOX);
  gl.uniform1f(state,atlasReady?1:0);
  gl.activeTexture(gl.TEXTURE0);
 }
"""
 s=s[:a]+"  ensureAreaTexture(gl,image,mask,atlasRegion);\n"+s[b:]
 one(" function drawChunk(gl,program,attr,restore,s){",helper+" function drawChunk(gl,program,attr,restore,s){")
 one("uniform sampler2D shadowMap;", "uniform float worldAtlasOn;uniform vec4 worldAtlasRect;uniform sampler2D worldAtlas;uniform sampler2D shadowMap;")
 one("float surfaceGloss=-1.;\nif(kind>", """float surfaceGloss=-1.;
if(worldAtlasOn>.5&&N.y>.43&&((kind>14.5&&kind<15.5)||(kind>31.5&&kind<32.5)||(kind>33.5&&kind<34.5))){
 vec2 src=(world.xz-worldAtlasRect.xy)/worldAtlasRect.zw;
 if(src.x>=0.&&src.y>=0.&&src.x<=1.&&src.y<=1.){gl_FragColor=vec4(texture2D(worldAtlas,src).rgb,1.);return;}
}
if(kind>33.5){t=1.;}
else if(kind>""")
 one("terrainBase.test(name)||(terrainRetain.has(id)&&vn[1]>.45))?15:cap", "terrainBase.test(name)||(terrainRetain.has(id)&&vn[1]>.45))?15:(name==='SW source terrace'&&vn[1]>.45)?34:cap")
 one("if(!conn.render(gl,p,attr,bindMain)){if(!cottageCutaway){drawVisible();if(!interior)conn.renderOutdoor(gl,p,attr,bindMain);}if(!interior)nativeHouse.render", "conn.bindAtlasOverlay(gl,p,!cottageCutaway&&!interior&&!conn.indoors());if(!conn.render(gl,p,attr,bindMain)){if(!cottageCutaway){drawVisible();if(!interior)conn.renderOutdoor(gl,p,attr,bindMain);}conn.bindAtlasOverlay(gl,p,false);if(!interior)nativeHouse.render")
 one("openTrail,smithyProof,","openTrail,openAtlas,bindAtlasOverlay,smithyProof,")
 one("const smithyHint = new URLSearchParams(location.search).get('smithy');","""const atlasHint=new URLSearchParams(location.search).get('atlas');
if(atlasHint==='1')requestAnimationFrame(()=>conn.openAtlas());
const smithyHint = new URLSearchParams(location.search).get('smithy');""")
 return s
