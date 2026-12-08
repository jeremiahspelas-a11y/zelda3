"""Compact native room 85 and install separately rendered stone vault."""
from pathlib import Path
import re

def apply(source):
    module=Path(__file__).with_name('castle-cellar-room.js').read_text()
    pattern=r'(?m)^// Hyrule Castle Secret Cellar\. ROM room 0x55;.*?^\}\)\(\);\n'
    source,n=re.subn(pattern, lambda _:module,source,count=1,flags=re.S)
    if n!=1:
        raise SystemExit('room85 base module not installed')
    if 'function drawCastleCellarCeiling(' in source:
        return source
    ceiling_hook=""" let castleCellarRoofBuffer=null;
 function drawCastleCellarCeiling(gl,attr,restore,s){
  if(castleCellarRoofBuffer?.gl!==gl){
   const verts=[],buf=gl.createBuffer();
   castleCellar85.emitCeiling(s,(q,n,col,k)=>{for(const i of [0,1,2,0,2,3])verts.push(...q[i],...col,k,...n);});
   gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);
   castleCellarRoofBuffer={gl,buf,count:verts.length/10};
  }
  const a=castleCellarRoofBuffer;
  gl.bindBuffer(gl.ARRAY_BUFFER,a.buf);
  for(const [loc,off,size] of attr)if(loc>=0){
   gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,40,off);
  }
  gl.drawArrays(gl.TRIANGLES,0,a.count);restore();
 }
"""
    edits=[
     ("  if(!grids.has(base.image))grids.set(base.image,new Uint8Array(base.grid.match(/../g).map(s=>parseInt(s,16))));",
     """  if(!grids.has(base.image)){
   const native=new Uint8Array(base.grid.match(/../g).map(s=>parseInt(s,16)));
   grids.set(base.image,type==='room'&&id===85?castleCellar85.compactGrid(native):native);
  }"""),
     ("find(s,x,z+inward*.85,3);doorCache.set('in'+p.id,q);",
      "find(s,x,s.id===85?castleCellar85.projectZ(s.oz,z+inward*.85):z+inward*.85,3);doorCache.set('in'+p.id,q);"),
     (" function render(gl,program,attr,restore){",ceiling_hook+" function render(gl,program,attr,restore){"),
     ("  drawChunk(gl,program,attr,restore,scene);return true;",
     """  drawChunk(gl,program,attr,restore,scene);
  if(scene.id===85&&castleCellar85.showCeiling(scene,eye))drawCastleCellarCeiling(gl,attr,restore,scene);
  return true;"""),
    ]
    for old,new in edits:
        if source.count(old)!=1:
            raise SystemExit(f'expected exactly one anchor: {old}')
        source=source.replace(old,new,1)
    return source
