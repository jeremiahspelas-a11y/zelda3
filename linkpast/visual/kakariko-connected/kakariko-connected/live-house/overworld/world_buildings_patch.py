"""Register modeled exterior footprints against the ROM atlas. Do not edit terrain."""
import json
from pathlib import Path

def apply(s):
    here=Path(__file__).resolve().parent
    plan=json.loads((here/'building-footprints.json').read_text())
    modeled=json.dumps(plan['places'],separators=(',',':'))
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:110],s.count(a))
        s=s.replace(a,b,1)
    preview=(here/'world-buildings.js').read_text()
    one('const conn=(()=>{','const SPRITE_BUILDINGS='+modeled+';\n'+preview+'\nconst conn=(()=>{')
    one('    const groundCount=v.length/10;',
        '    const groundCount=v.length/10;\n    for(const building of SPRITE_BUILDINGS)if(building.screen===s.id)emitSpriteBuilding(building,wideLight.height,put);')
    # The original reference image, height field, and collision cells are unchanged.
    # For the main playtest replace only the flattened copy of the four lawn buildings.
    grass=[]
    for p in plan['places']:
        if 'erase' not in p:continue
        u,z,a,b=p['erase']
        ox=p['screen']%8*32-32;oz=p['screen']//8*32-128
        x0,x1=ox+u/16,ox+a/16
        z0,z1=oz+z/16,oz+b/16
        color=','.join(f'{v/255:.6f}' for v in p['ground'])
        grass.append(f' if(p.x>={x0:.5f}&&p.x<{x1:.5f}&&p.y>={z0:.5f}&&p.y<{z1:.5f})return vec3({color});')
    one('uniform float worldAtlasOn,wideGroundUnderlay;',
        'uniform float worldAtlasOn,wideGroundUnderlay,worldBuildingGround;')
    # Register four small bounds in GLSL rather than upload or change the ROM texture.
    fn='''vec3 clearFlatBuilding(vec2 p,vec3 original){
 if(worldBuildingGround<.5)return original;
'''+'\n'.join(grass)+'\n return original;\n}\n'
    # Place before fragment main: sky and shadow programs do not use this function.
    a=s.index('uniform float worldAtlasOn,wideGroundUnderlay,worldBuildingGround;')
    b=s.index('void main()',a)
    s=s[:b]+fn+s[b:]
    one('vec3 sprite=texture2D(worldAtlas,src).rgb;',
        'vec3 sprite=clearFlatBuilding(world.xz,texture2D(worldAtlas,src).rgb);')
    one("const state=gl.getUniformLocation(program,'worldAtlasOn');",
        """const state=gl.getUniformLocation(program,'worldAtlasOn');
  gl.uniform1f(gl.getUniformLocation(program,'worldBuildingGround'),allowed&&wideLight&&stitchedAtlas&&overlayQuery!=='1'?1:0);""")
    return s
