"""Connect the ROM's exterior entrance 04 and room 97 at their floor-contact planes."""
from pathlib import Path
ROOT=Path(__file__).resolve().parent
def apply(s):
 if 'function castleFrontConnector(' in s:return s
 def one(a,b):
  nonlocal s
  assert s.count(a)==1,(a[:130],s.count(a))
  s=s.replace(a,b,1)
 one('const conn=(()=>{',(ROOT/'castle-front-connector.js').read_text()+'\nconst conn=(()=>{')
 one("premultipliedAlpha:false}); const ref=", "premultipliedAlpha:false,stencil:true}); const ref=")
 one("  if(!field.castleVestibule)box(L,y-.005,rear,R-L,spring+.45,.023,[.11,.087,.065],45);", """  if(!field.castleVestibule){
   // Rear stone jambs meet the ROM's 16px-wide southern arch. This remains
   // open beneath the raised lattice, not a solid dark placeholder.
   const Z=back+.032;
   box(L,y,Z,x-.50-L,2.13,.13,jamb,46);box(x+.50,y,Z,R-x-.50,2.13,.13,jamb,46);
   for(let i=0;i<12;i++){
    const l=i/12-.5,r=(i+1)/12-.5,h=(castleExitShape(l)+castleExitShape(r))*.5;
    box(x+l,y+h,Z,r-l,2.24-h,.13,wall,46);
   }
  }""")
 one("if(next.palaceShaft&&conn.startPalaceDescent(next))return;if(next.smithyPortal", "if(next.castleCross&&conn.crossCastleFront(next))return;if(next.palaceShaft&&conn.startPalaceDescent(next))return;if(next.smithyPortal")
 one("if(next.palaceShaft&&conn.startPalaceDescent(next))return;if(next.drop", "if(next.castleCross&&conn.crossCastleFront(next))return;if(next.palaceShaft&&conn.startPalaceDescent(next))return;if(next.drop")
 one(" function walk(p,dx,dz){", """ function activeCastleFront(){
  if(!wideLight||wideLight.castleVestibule||!gl?.getContextAttributes()?.stencil)return null;
  return castleFrontConnector(wideLight.castleLower,wideLight.height);
 }
 function crossCastleFront(next){
  const inside=indoors(),room=inside?null:getScene('room',97,CASTLE_ROOM_DATA.portals.find(p=>p.id===4));
  if(!inside&&!room)return false;
  resetDungeonObjects();if(room)leavePropArea();
  const {castleCross,...q}=next;
  moveLinkDraft(walker,{x:walker.x+castleCross[0],y:walker.y,z:walker.z+castleCross[1]},.016);
  walker=q;scene=room;lastEnter=performance.now();trailWalk=null;
  updateGroundCamera();dirty=true;refresh();return true;
 }
 function walk(p,dx,dz){
  const castle=(!indoors()||scene.id===97)&&!p.drop&&activeCastleFront();
  if(castle){
   const q=castleThresholdStep(castle,indoors(),p,dx,dz);
   if(q)return q.blocked?{...p,reason:'Stone door jamb'}:q.local?{x:q.x,y:q.y,z:q.z,reason:''}:{...q,castleCross:[dx,dz]};
  }""")
 one("function enter(p){if(p.id===128)", """function enter(p){if(p.id===4&&activeCastleFront()){
  $('cameraHint').textContent='Walk through the open arch';return false;
 }if(p.id===128)""")
 one("    for(const p of exitsFor(scene)){const q=doorInside(scene,p);", """    for(const p of exitsFor(scene)){if(p.id===4&&activeCastleFront())continue;const q=doorInside(scene,p);""")
 one("    if(at&&!(p.id===4&&wideLight.castleVestibule))", "    if(at&&!(p.id===4&&(wideLight.castleVestibule||activeCastleFront())))")
 one("  if(indoors()&&[85,97].includes(scene.id)&&castleRoofMode!=='cut')return capVaultCamera(outdoor,p,2.28);", """  const castle=(!indoors()||scene.id===97)&&activeCastleFront();
  if(castle)outdoor=castleThresholdEye(castle,indoors(),outdoor,p);
  if(indoors()&&[85,97].includes(scene.id)&&castleRoofMode!=='cut')return capVaultCamera(outdoor,p,2.28);""")
 one(" function render(gl,program,attr,restore){", """ const thresholdBuffers=new Map();
 function drawCastleFrontPortal(gl,program,attr,restore,view,w,h){
  const link=(!indoors()||scene.id===97)&&activeCastleFront();
  if(!link||!view.perspective||cameraMode==='fly')return;
  const isIn=indoors(),a=isIn?link.inside:link.outside,b=isIn?link.outside:link.inside;
  const [x,y,z]=view.origin,d=isIn?-1:1;
  if((z-a.z)*d<=.035||Math.hypot(x-a.x,z-a.z)>12.5||
     !worldBoxVisible([[a.x-.51,a.y,a.z-.025],[a.x+.51,a.y+2.06,a.z+.025]],view))return;
  const room=isIn?scene:getScene('room',97,CASTLE_ROOM_DATA.portals.find(p=>p.id===4));
  if(!room)return;
  let mask=thresholdBuffers.get(isIn);
  if(!mask){
   const data=castleThresholdMesh(a),buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);mask={buffer,n:data.length/10};thresholdBuffers.set(isIn,mask);
  }
  const mode=gl.getUniformLocation(program,'portalDrawMode'),clip=gl.getUniformLocation(program,'portalClip');
  const camera=gl.getUniformLocation(program,'target'),shadow=gl.getUniformLocation(program,'shadowEnabled');
  const weather=gl.getUniformLocation(program,'weather');
  const newView=thresholdView(view,a,b),env=isIn?weatherPreset:0;
  gl.enable(gl.STENCIL_TEST);gl.stencilMask(255);gl.clearStencil(0);gl.clear(gl.STENCIL_BUFFER_BIT);
  try{
   // Mark only the doorway pixels that win the normal foreground depth test.
   gl.stencilFunc(gl.ALWAYS,1,255);
   gl.stencilOp(gl.KEEP,gl.KEEP,gl.REPLACE);
   gl.colorMask(false,false,false,false);gl.depthMask(false);gl.depthFunc(gl.LEQUAL);
   gl.uniform1f(mode,1);linkHomeDrawBuffer(gl,attr,mask.buffer,mask.n);restore();
   // Clear only the stamped pixels to far depth and a far-side base colour.
   gl.stencilMask(0);gl.stencilFunc(gl.EQUAL,1,255);gl.stencilOp(gl.KEEP,gl.KEEP,gl.KEEP);
   gl.colorMask(true,true,true,true);gl.depthMask(true);gl.depthFunc(gl.ALWAYS);
   gl.uniform1f(mode,isIn?3:2);linkHomeDrawBuffer(gl,attr,mask.buffer,mask.n);restore();
   gl.depthFunc(gl.LESS);
   gl.uniform1f(mode,0);gl.uniform3fv(camera,newView.origin);
   gl.uniform2f(clip,-d,b.z);gl.uniform1f(shadow,0);gl.uniform1f(weather,env);
   if(isIn){
    const frame=cullingFrame(newView,w,h);
    // Always use this scene's existing terrain, not a screenshot of it.
    drawWideLight(gl,program,attr,restore,frame,true);
   }else{
    drawChunk(gl,program,attr,restore,room);drawCastleJoinedRoof(gl,attr,restore,room);
   }
  }finally{
   restore();
   gl.uniform3fv(camera,view.origin);gl.uniform2f(clip,0,0);gl.uniform1f(mode,0);
   gl.uniform1f(weather,isIn?0:weatherPreset);gl.uniform1f(shadow,sm&&shadowsOn?1:0);
   gl.depthFunc(gl.LESS);gl.colorMask(true,true,true,true);gl.depthMask(true);
   gl.stencilMask(255);gl.disable(gl.STENCIL_TEST);
  }
 }
 function render(gl,program,attr,restore){""")
 # Sign is +1 for the far side outdoors (z >= plane); -1 for interior.
 one("gl.uniform2f(clip,-d,b.z);", "gl.uniform2f(clip,-d,b.z);")
 one("worldFar;uniform float sourceTime;attribute vec2 ootUv;", "worldFar;uniform float sourceTime;uniform float portalDrawMode;attribute vec2 ootUv;")
 one("}vOotUv=ootUv;vcolor=color;world=p;", "}if(portalDrawMode>1.5)gl_Position.z=.99999*gl_Position.w;vOotUv=ootUv;vcolor=color;world=p;")
 one("uniform float shadowExtent,shadowTexel,shadowEnabled,sunWarm,materialDetail,sourceTime;", "uniform float shadowExtent,shadowTexel,shadowEnabled,sunWarm,materialDetail,sourceTime,portalDrawMode;uniform vec2 portalClip;")
 one("void main(){vec3 N=normalize(normal+", """void main(){if(portalDrawMode>.5){gl_FragColor=portalDrawMode>2.5?vec4(.19,.27,.31,1.):vec4(.084,.067,.049,1.);return;}
 if(abs(portalClip.x)>.5&&(world.z-portalClip.y)*portalClip.x<-.009)discard;
 vec3 N=normalize(normal+""")
 one("render,renderOutdoor,outdoorCam", "render,renderOutdoor,drawCastleFrontPortal,crossCastleFront,outdoorCam")
 one(";}conn.drawDungeonObjects(gl,attr,bindMain,now);", ";}conn.drawCastleFrontPortal(gl,p,attr,bindMain,staticView,cv.width,cv.height);conn.drawDungeonObjects(gl,attr,bindMain,now);")
 return s
if __name__=='__main__':
 import sys
 p=Path(sys.argv[1]);p.write_text(apply(p.read_text()))
