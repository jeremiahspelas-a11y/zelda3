from pathlib import Path
from landmarks import landmarks
def stitch(s, atlas=None):
 here=Path(__file__).resolve().parent
 def one(a,b):
  nonlocal s
  assert s.count(a)==1,(a[:132],s.count(a))
  s=s.replace(a,b,1)
 one('/* One scene loader;', 'const OUTDOOR_FORMS='+landmarks(here.parent/'data',atlas)+';\n/* One scene loader;')
 one(' function section(h,actions)',(here/'outdoor.js').read_text()+'\n function section(h,actions)')
 one("  return {x,y:0,z};","  return {x,y:s.type==='area'?areaHeight(s,x,z):0,z};")
 # Camera and route state use the same world coordinates on both sides.
 one('const h=conn.active()?null:walkWorld.height(x,z);\n     if(conn.active()?conn.cam(x,z,cy-.50):(h!==null&&cy<h+.18)||walkWorld.hit(x,z,cy-.50))','if(conn.outdoorCam(x,z,cy-.50))')
 one("const houseAssist=(cameraMode==='third'&&!conn.active())?nativeHouse.assistStep(walker,dt):null;", "if(x||z)conn.stopTrail();const houseAssist=cameraMode==='third'?(conn.trailAssist(walker,dt)||(!conn.active()?nativeHouse.assistStep(walker,dt):null)):null;")
 one("walker=next;updateGroundCamera();", "walker=next;if(next.reason)conn.stopTrail();updateGroundCamera();")
 one("if(conn.auto(m))return;let next=conn.walk(walker,m.dx,m.dz);","let next=conn.walk(walker,m.dx,m.dz);")
 one('if(!scene)return nativeHouse.step(p,dx,dz,walkWorld.step);','if(!indoors())return outdoorStep(p,dx,dz);')
 one('syncPixels(!scene&&nativeHouse.inside(walker));focus=select();','syncArea();syncPixels(!scene&&nativeHouse.inside(walker));focus=select();')
 one("label:'Continue · '+(names[to]??names[0]),call:()=>cross(r,from)","label:'Follow trail · '+(names[to]??names[0]),call:()=>armTrail(r,from)")
 one("scene=s;walker={...p};yaw=heading;","scene=s;trailWalk=null;nativeHouse.stopAssist();walker={...p};yaw=heading;")
 one("function reset(){zoom=1;", "function reset(){zoom=1;") # keep original map reset intact
 one("reset:()=>{scene=null;nativeHouse.stopAssist();", "reset:()=>{scene=null;trailWalk=null;nativeHouse.stopAssist();")
 one("Walk to a doorway or trail and tap the prompt. The shortcuts below place Link at a starting spot without changing the original map.", "Walk straight across trails without stopping. These shortcuts put Link at a doorway or just before a map edge.")
 one("outsideRoutes().map(({to,loc})", "outsideRoutes().map(({r,from,to,loc})")
 one("()=>set(scene,loc.p,{n:0,s:Math.PI,e:-Math.PI/2,w:Math.PI/2}[loc.side])", "()=>{const q=trailStart(tracks.find(t=>t.r===r),loc.s?.id??(from===r.a?r.a:r.b));return set(q.s,q.p,q.heading);}")
 one("window.playableCottage=()=>", """const requestedTrail = new URLSearchParams(location.search).get('trail');
if(requestedTrail&&gl)requestAnimationFrame(()=>conn.openTrail(requestedTrail));
window.playableCottage=()=>""")
 one("return {render,active:", "return {render,renderOutdoor,outdoorCam,trailAssist,stopTrail:()=>{trailWalk=null;},openTrail,active:")
 one("  const ret=new Float32Array(v);geometry.set", (here/'landmarks.js').read_text()+'\n  const ret=new Float32Array(v);geometry.set')
 one("flat(s.ox,s.oz,s.ox+32,s.oz+32,-.021,[1,1,1],29);", """if(s.type==='area'&&s.id===40){
   // Use real sloped walk geometry, not a graphic pasted on a flat floor.
   for(let j=0;j<64;j++)for(let i=0;i<64;i++){
    const x=s.ox+i*.5,z=s.oz+j*.5,y=(a,b)=>areaHeight(s,a,b)-.022;
    put([[x,y(x,z),z],[x,y(x,z+.5),z+.5],[x+.5,y(x+.5,z+.5),z+.5],[x+.5,y(x+.5,z),z]],[0,1,0],[1,1,1],29);
   }
  }else flat(s.ox,s.oz,s.ox+32,s.oz+32,s.type==='area'?areaHeight(s,s.ox,s.oz)-.021:-.021,[1,1,1],29);""")
 one("if((ix+iz)%4===0)box(x+.06,z+.06,.33,.34,k===38?1.0:.52,k===38?[.43,.37,.25]:[.23,.33,.19]);", """const y=areaHeight(s,x+.25,z+.25);
    if(s.id===40&&k===1&&[1,-1,64,-64].some(d=>!hard(s.grid[iz*64+ix+d],false))){
     const j=(Math.sin(ix*12.8+iz*5.3)+1)*.5;
     // Rooted clipped foliage with varied rounded tops rather than a row of identical cubes.
     const X=x+.25,Z=z+.25,Y=y+.48+j*.17,rx=.232,rz=.237,col=[.20+j*.038,.34+j*.055,.157+j*.029];
     const shape=(a,yy,f)=>[X+Math.cos(a)*rx*f,yy,Z+Math.sin(a)*rz*f];
     for(let i=0;i<8;i++){
      const a=(i+.5)*Math.PI/4,b=(i+1.5)*Math.PI/4,T=(a+b)/2;
      put([shape(a,y,.95),shape(a,Y,1.26),shape(b,Y,1.26),shape(b,y,.95)],[Math.cos(T),0,Math.sin(T)],col,0);
      put([shape(a,Y,1.26),shape(a,Y+.17,.49),shape(b,Y+.17,.49),shape(b,Y,1.26)],[Math.cos(T)*.66,.74,Math.sin(T)*.66],col,0);
     }
     for(let i=1;i<7;i++)for(const j of [0,i,i+1])v.push(...shape((j+.5)*Math.PI/4,Y+.17,.49),...col,0,0,1,0);
    }
    else if(k!==1&&(ix+iz)%4===0)box(x+.06,z+.06,.33,.34,k===38?1.0:.52,k===38?[.43,.37,.25]:[.23,.33,.19],y);""")
 # Upload static buffers once, draw nearby chunks alongside V32 rather than dispatching a scene switch.
 one(" let buf=null,texLoc=null,rectLoc=null;", """ const chunks=new Map();let texLoc=null,rectLoc=null;
 function renderOutdoor(gl,program,attr,restore){
  for(const s of areaScenes){
   const pad=cameraMode==='map'?58:10;
   const x=cameraMode==='map'?tx:walker.x,z=cameraMode==='map'?tz:walker.z;
   if(x<s.ox-pad||x>s.ox+32+pad||z<s.oz-pad||z>s.oz+32+pad)continue;
   drawChunk(gl,program,attr,restore,s);
  }
 }""")
 one("  if(!scene)return false;\n  const s=scene;\n  if(!buf){buf=gl.createBuffer();texLoc=gl.getUniformLocation(program,'connSampler');rectLoc=gl.getUniformLocation(program,'connRect');}","""  if(!indoors())return false;
  drawChunk(gl,program,attr,restore,scene);return true;
 }
 function drawChunk(gl,program,attr,restore,s){
  if(!texLoc){texLoc=gl.getUniformLocation(program,'connSampler');rectLoc=gl.getUniformLocation(program,'connRect');}""")
 one("gl.uniform1f(gl.getUniformLocation(program,'shadowEnabled'),0);\n  gl.bindBuffer(gl.ARRAY_BUFFER,buf);const verts=geom(s);\n  if(buf.image!==s.base.image){gl.bufferData(gl.ARRAY_BUFFER,verts,gl.STATIC_DRAW);buf.image=s.base.image;}","""if(s.type==='room')gl.uniform1f(gl.getUniformLocation(program,'shadowEnabled'),0);
  if(!chunks.has(s.base.image)){
   const b=gl.createBuffer(),verts=geom(s);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,verts,gl.STATIC_DRAW);chunks.set(s.base.image,[b,verts.length/10]);
  }
  const [buf,count]=chunks.get(s.base.image);gl.bindBuffer(gl.ARRAY_BUFFER,buf);""")
 one("gl.drawArrays(gl.TRIANGLES,0,verts.length/10);restore();return true;","gl.drawArrays(gl.TRIANGLES,0,count);restore();")
 one("if(!cottageCutaway)drawVisible();if(!interior)nativeHouse.render(gl,p,attr,bindMain,cottageCutaway,yaw);","if(!cottageCutaway){drawVisible();if(!interior)conn.renderOutdoor(gl,p,attr,bindMain);}if(!interior)nativeHouse.render(gl,p,attr,bindMain,cottageCutaway,yaw);")
 return s
