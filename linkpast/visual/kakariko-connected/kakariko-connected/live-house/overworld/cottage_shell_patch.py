"""Install south-facing cottage thresholds and same-scene cutaway rooms."""
import json
from pathlib import Path

def apply(s):
    if 'const COTTAGE_ROM=' in s:return s
    h=Path(__file__).resolve().parent
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:115],s.count(a))
        s=s.replace(a,b,1)
    one('const conn=(()=>{','const COTTAGE_ROM='+json.dumps(json.loads((h/'cottage-rom.json').read_text()),separators=(',',':'))+';\n'+(h/'cottage-shells.js').read_text()+'\nconst conn=(()=>{')
    one(' function walkWide(p,dx,dz){',''' let cottageShells=null;
 function exteriorCottages(){
  if(!wideLight)return null;
  return cottageShells??=makeCottageShells(SPRITE_BUILDINGS,COTTAGE_ROM,wideLight.height);
 }
 function shellInside(){
  if(cameraMode==='fly'||cameraMode==='map'||indoors())return null;
  return exteriorCottages()?.inside(walker)??null;
 }
 function walkWide(p,dx,dz){
  const shells=exteriorCottages();
  return shells?shells.move(p,dx,dz,ordinaryWide):ordinaryWide(p,dx,dz);
 }
 function ordinaryWide(p,dx,dz){''')
    # Enable the doorway on all four fitted house families while leaving
    # separate temple, castle and dungeon elevations alone.
    one("const open=p.form==='canvas'||p.form==='coven',skin=", "const skin=")
    one("  if(open){\n   block(L,x-hw", "  {\n   block(L,x-hw")
    one("  }else block(L,R,y+.17,y+body,B,F,skin,m);", "  }")
    one('  block(x-half,x+half,base,base+height,doorZ-.016,doorZ+.014,fill,5);',
        '  if(fill!==dark)block(x-half,x+half,base,base+height,doorZ-.016,doorZ+.014,fill,5);')
    one("  jamb(F,y+.025,hw,open?1.46:1.72,trim,open?dark:wood);",
        """  jamb(F,y+.025,hw,1.46,trim,dark);
  if(p.form==='plank'||p.form==='estate'){
   // Open, hinged wooden leaf rests inside against the jamb, not over the lane.
   block(x-hw-.045,x-hw+.015,y+.045,y+1.42,F-.80,F-.015,wood,5);
   block(x-hw-.071,x-hw-.043,y+.85,y+.926,F-.71,F-.62,metal,45);
  }""")
    one('  block(L,R,bottom,y+.19,B,F,shade(stone,.92),45);','''  block(L,x-hw,bottom,y+.19,B,F,shade(stone,.92),45);
  block(x+hw,R,bottom,y+.19,B,F,shade(stone,.92),45);
  block(x-hw,x+hw,bottom,y+.044,B,F,shade(stone,.92),45);''')
    one("   if(start==='zora-waterfall'){", '''   if(start?.startsWith('cottage-')){
    const c=exteriorCottages()?.limits.find(p=>'cottage-'+p.model.id===start);
    if(c){
     const z=c.front+.648;
     if(w.canStand(c.x,z,.145)&&set(null,{x:c.x,z,y:w.height(c.x,z)},0))return;
    }
   }
   if(start==='zora-waterfall'){''')
    one('  if(indoors()||nativeHouse.inside(walker))return false;', '  if(indoors()||nativeHouse.inside(walker)||shellInside())return false;')
    one("    if(!scene&&wideLight?.isWide(walker.x,walker.z)){",'''    if(shellInside()){
     const shell=shellInside();
     const name=({'link-home':'Link’s house',lumberjack:'Lumberjack house',coven:'Potion shop','lake-cottage':'Fortune teller’s cottage'})[shell.model.id];
     sceneBadge.textContent=name;
     $('cameraHint').textContent='Walk back through the door to go outside';
    }else if(!scene&&wideLight?.isWide(walker.x,walker.z)){''')
    one(' function fullWorldCamera(x,z,y){',' function fullWorldCamera(x,z,y){\n  if(shellInside())return false;')
    one('  travelToggle.hidden=indoors()||!!nativeHouse.inside(walker)||!!walker.tunnel;',
        '  travelToggle.hidden=indoors()||!!nativeHouse.inside(walker)||!!walker.tunnel||!!shellInside();')
    one(' function render(gl,program,attr,restore){',''' const cottageBuffers=new Map();
 function drawCottageRoom(gl,attr,restore,room){
  const key=room.model.id;
  if(!cottageBuffers.has(key)){
   const b=gl.createBuffer(),mesh=cottageRoomMesh(room);
   gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,mesh.v,gl.STATIC_DRAW);
   cottageBuffers.set(key,{b,...mesh,v:undefined});
  }
  const mesh=cottageBuffers.get(key),skip=cottageCutWall(mesh,[eye.x,eye.y,eye.z]);
  gl.bindBuffer(gl.ARRAY_BUFFER,mesh.b);
  for(const [loc,off,size] of attr)if(loc>=0){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,40,off);}
  for(const a of mesh.slices)if(a.side!==skip)gl.drawArrays(gl.TRIANGLES,a.start,a.count);
  restore();
 }
 function render(gl,program,attr,restore){
  const shell=shellInside();
  if(shell){drawCottageRoom(gl,attr,restore,shell);return true;}''')
    one('return {moveFly,wideWorld:', 'return {moveFly,shellInside,wideWorld:')
    one("const now=performance.now(),clock=now*.001,cottageCutaway=!conn.active()&&cameraMode!=='map'&&cameraMode!=='fly'&&!!nativeHouse.inside(walker);",
        "const now=performance.now(),clock=now*.001,cottageCutaway=!!conn.shellInside()||!conn.active()&&cameraMode!=='map'&&cameraMode!=='fly'&&!!nativeHouse.inside(walker);")
    return s
