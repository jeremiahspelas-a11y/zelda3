"""Dress the physically connected starter house without a second scene."""
from pathlib import Path
HERE=Path(__file__).resolve().parent

def apply(s):
    art=(HERE/'link_home_furniture_finish.js').read_text()+'\n'+(HERE/'link_home_furnishings.js').read_text()
    collision='''
function linkHomeFloorBlocked(room,x,z,r){
 return linkHomePlan(room).sources.some(p=>
     x+r>p.l&&x-r<p.r&&z+r>p.n&&z-r<p.contactEnd);
}
'''
    if 'const LINK_HOME_FURNISHINGS=' in s:
        begin="// Link's House (room 260): DD-Table" if 'function linkHomeFinishFurniture(' in s else '// Hand-traced from the lit native room.'
        a=s.index(begin)
        b=s.index('function makeCottageShells(',a)
        return s[:a]+art+collision+s[b:]
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:115],s.count(a))
        s=s.replace(a,b,1)
    a=s.index('const LINK_HOME_TABLE_FEET=')
    b=s.index('function makeCottageShells(',a)
    s=s[:a]+art+collision+s[b:]
    one(" const image='r260-link-home.png',rect=", " const image='link-home-floorboards.png',rect=")
    one("ensureAreaTexture(gl,'r260-link-home.png',false,true);", "ensureAreaTexture(gl,'link-home-floorboards.png',false,true);")
    one('    for(const building of SPRITE_BUILDINGS)if(building.screen===s.id)emitSpriteBuilding(building,wideLight.height,put);',
        '''    for(const building of SPRITE_BUILDINGS)
     if(building.screen===s.id&&building.id!=='link-home')emitSpriteBuilding(building,wideLight.height,put);''')
    one('  if(home&&worldBoxVisible([[home.x-1.2,home.y-.1,home.door-1.3],[home.x+1.2,home.y+2.3,home.door+.3]],view)){\n   drawLinkHomeDoor(gl,attr,restore,home);\n  }',
        '''  if(home&&worldBoxVisible([[home.x0-.3,home.y-.3,home.back-.3],[home.x1+.3,home.y+4,home.front+.35]],view)){
   if(shellInside()?.model.id==='link-home')drawCottageRoom(gl,attr,restore,home);
   else drawLinkHomeExterior(gl,attr,restore,home);
   drawLinkHomeFloor(gl,program,attr,restore,home);
   drawLinkHomeFurnishings(gl,attr,restore,home);
   drawLinkHomeDoor(gl,attr,restore,home);
  }''')
    one(' let linkHomeGL=null,linkFloorGL=null;', ''' let linkHomeGL=null,linkFloorGL=null,linkFurnitureGL=null,linkExteriorGL=null;
 function drawLinkHomeFurnishings(gl,attr,restore,p){
  if(!linkFurnitureGL||linkFurnitureGL.gl!==gl){
   const {v}=linkHomeFurniture(p),b=gl.createBuffer();
   gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW);
   linkFurnitureGL={gl,b,count:v.length/10};
  }
  linkHomeDrawBuffer(gl,attr,linkFurnitureGL.b,linkFurnitureGL.count);restore();
 }
 function drawLinkHomeExterior(gl,attr,restore,p){
  if(!linkExteriorGL||linkExteriorGL.gl!==gl){
   const v=[],b=gl.createBuffer();
   emitSpriteBuilding(p.model,wideLight.height,(q,n,c,k)=>{
    for(const i of [0,1,2,0,2,3])v.push(...q[i],...c,k,...n);
   });
   gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);
   linkExteriorGL={gl,b,count:v.length/10};
  }
  linkHomeDrawBuffer(gl,attr,linkExteriorGL.b,linkExteriorGL.count);restore();
 }''')
    one("  if(shell){drawCottageRoom(gl,attr,restore,shell);if(shell.model.id==='link-home'){drawLinkHomeFloor(gl,program,attr,restore,shell);drawLinkHomeDoor(gl,attr,restore,shell);}return true;}",
        "  if(shell&&shell.model.id!=='link-home'){drawCottageRoom(gl,attr,restore,shell);return true;}")
    one("cottageCutaway=!!conn.shellInside()||", "cottageCutaway=(!!conn.shellInside()&&conn.shellInside().model.id!=='link-home')||")
    one("  gl.uniform1f(gl.getUniformLocation(program,'shadowEnabled'),0);\n  linkHomeDrawBuffer(gl,attr,q.buf,q.v.length/10);restore();",
        '  linkHomeDrawBuffer(gl,attr,q.buf,q.v.length/10);restore();')
    one("if(kind>57.5&&kind<58.5){",'''if(kind>58.5&&kind<59.5){
 gl_FragColor=vec4(vcolor,1.);return;
}
if(kind>57.5&&kind<58.5){''')
    return s

if __name__=='__main__':
    import sys
    path=Path(sys.argv[1])
    src=path.read_text()
    path.write_text(apply(src))
