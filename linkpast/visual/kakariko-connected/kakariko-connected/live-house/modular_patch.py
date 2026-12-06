"""Install the first authored environment module without changing the connection graph."""
from pathlib import Path
from environment.extract import compile_map

def install(s, out):
 here=Path(__file__).resolve().parent
 def one(a,b):
  nonlocal s
  assert s.count(a)==1,(a[:140],s.count(a))
  s=s.replace(a,b,1)
 data=compile_map(here.parent/'data',out.parent/'world')
 one('/* One scene loader;', 'const MAZE_MODULE='+data+';\nconst MAZE_PIXELS=new URLSearchParams(location.search).get("ground")==="pixels";\n/* One scene loader;')
 one(' function geom(s){', (here/'environment/kit.js').read_text()+'\n function geom(s){')
 one('    put([[x,y(x,z),z],[x,y(x,z+.5),z+.5],[x+.5,y(x+.5,z+.5),z+.5],[x+.5,y(x+.5,z),z]],[0,1,0],[1,1,1],29);','''    const p=y(x,z),nx=2*(p-y(x+.5,z)),nz=2*(p-y(x,z+.5)),d=Math.hypot(nx,1,nz);
    put([[x,p,z],[x,y(x,z+.5),z+.5],[x+.5,y(x+.5,z+.5),z+.5],[x+.5,y(x+.5,z),z]],[nx/d,1/d,nz/d],[1,1,1],MAZE_PIXELS?29:32);''')
 # Remove the collision-tile geometry stand-ins in the authored module.
 one("const y=areaHeight(s,x+.25,z+.25);\n    if(s.id===40", "if(s.id===MAZE_MODULE.id)continue;\n    const y=areaHeight(s,x+.25,z+.25);\n    if(s.id===40")
 one("   // Native canopy", """   const kit=s.id===MAZE_MODULE.id?environmentKit(s,MAZE_MODULE,v,put,box):null;
   if(kit){kit.fence();kit.stump();kit.shrub();MAZE_MODULE.terraces.forEach(kit.terrace);}
   // Native canopy""")
 one("    if(!hard(tile(s,x,z-.35),false))continue;\n    box(x-.20", """    if(!hard(tile(s,x,z-.35),false))continue;
    if(kit){kit.tree(x,z,i*17+j*23,.91+f*.12);continue;}
    box(x-.20""")
 one("else if(kind>28.5){vec3 original=", (here/'environment/material.glsl').read_text()+"\nelse if(kind>28.5){vec3 original=")
 one("  if(!imageCache.has(s.base.image)){\n   const t=gl.createTexture(),img=new Image(); imageCache.set(s.base.image,t);","""  const mask=s.type==='area'&&s.id===MAZE_MODULE.id&&!MAZE_PIXELS;
  const image=mask?'a40-material.png':s.base.image;
  if(!imageCache.has(image)){
   const t=gl.createTexture(),img=new Image(); imageCache.set(image,t);""")
 one("new Uint8Array([80,67,58,255])","new Uint8Array(mask?[89,0,0,255]:[80,67,58,255])")
 one("gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.generateMipmap(gl.TEXTURE_2D);gl.activeTexture(gl.TEXTURE0);dirty=true;};img.src=dataRoot+s.base.image;","gl.TEXTURE_MAG_FILTER,mask?gl.LINEAR:gl.NEAREST);gl.generateMipmap(gl.TEXTURE_2D);gl.activeTexture(gl.TEXTURE0);dirty=true;};img.src=dataRoot+image;")
 one("imageCache.get(s.base.image));gl.uniform1i(texLoc,5)","imageCache.get(image));gl.uniform1i(texLoc,5)")
 return s
