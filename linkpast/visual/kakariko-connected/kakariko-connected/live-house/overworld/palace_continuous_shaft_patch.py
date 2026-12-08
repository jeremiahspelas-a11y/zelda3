"""Join the existing native room and overworld cut at a real vertical shaft."""
from pathlib import Path
import sys
H=Path(__file__).parent
def once(s,a,b):
    if s.count(a)!=1:raise ValueError(f'expected 1, got {s.count(a)}: {a[:110]}')
    return s.replace(a,b,1)
def between(s,a,b,replacement):
    start=s.index(a);end=s.index(b,start+len(a));return s[:start]+replacement+s[end:]
def apply(s):
    if 'const PALACE_SHAFT_DEPTH=' in s:return s
    s=between(s,'function palaceShaftMesh(', 'function palacePostsAt(', (H/'palace-continuous-shaft.js').read_text()+'\n')
    s=once(s,'''    palaceShaftMesh(i,j,floor,put);continue;''','''    continue; // The opening is the exact 2×2 terrain cut; its walls are drawn with the cellar socket.''')
    s=between(s,' function palaceShaftReady(p){',' let tableau=null,',''' let palaceShaftFrame=null,shaftRecovery=null,shaftRoomCache=null,lastShaftTrace=null;
 function palaceShaftReady(p){
  return isPalaceShaftOpen()&&Math.abs(p.x-PALACE_HOLE.x)<=.365&&Math.abs(p.z-PALACE_HOLE.z)<=.365&&
   Math.abs(p.y-wideLight.height(PALACE_HOLE.x,PALACE_HOLE.z))<.35;
 }
 function cellarSocket(){
  if(!wideLight)return null;
  if(shaftRoomCache)return shaftRoomCache;
  const room=getScene('room',85,PALACE_HOLE.portal);
  const socket=palaceShaftSocket(room,PALACE_HOLE,wideLight.height,castleCellar85.roofHeight,castleCellar85.floorAt);
  return shaftRoomCache={room,socket,buffers:null};
 }
 function startPalaceDescent(next){
  if(walker.drop||indoors()||!palaceShaftReady(next))return false;
  const {room,socket}=cellarSocket(),p=socket.local(next);
  const landing=free(room,p.x,p.z,.12);
  if(!landing||!socket.inside(p.x,p.z,.125))return false;
  // Rebase every point, including the camera, by the same translation.
  // No scene fade, portal landing offset, facing reset or new actor.
  const fall=liveShaftFall(p,landing.y,socket.local(eye),pitch,yaw,cameraMode==='fps');
  if(!fall)return false;
  leavePropArea();resetDungeonObjects();scene=room;trailWalk=null;nativeHouse.stopAssist();
  lastEnter=performance.now();shaftRecovery=null;palaceShaftFrame=socket;
  walker={...p,drop:fall};eye=fall.eye;roofPitch=null;
  lastShaftTrace={entry:socket.outdoor(p),phase:'fall',samples:0,fade:false};
  linkMoving=false;rollingUntil=0;touchActor?.cancelAction();
  dungeonCue('entrance.pit.fall');sceneBadge.textContent=title(room);
  dirty=true;refresh();return true;
 }
 function tickPalaceDescent(f,dt){
  const q=liveShaftTick(f,dt),socket=palaceShaftFrame;
  walker={...q.point,drop:q.flight};
  const shot=liveShaftView(q.flight??{...f,age:f.duration},walker,socket);
  ({eye,pitch,yaw}=shot);roofPitch=null;
  lastShaftTrace.samples++;
  if(q.done){
   lastShaftTrace={...lastShaftTrace,phase:'landed',landing:socket.outdoor(q.point)};
   shaftRecovery={at:performance.now(),eye:shot.eye,pitch:shot.pitch,endPitch:f.first?f.pitch:-.46};
   palaceShaftFrame=null;dungeonCue('entrance.pit.land');touchActor?.land();
   $('status').textContent='Hyrule Castle · Secret Cellar (B1)';
   $('cameraHint').textContent='Secret Cellar · left stick moves · drag to orbit';
   refresh();
  }
  dirty=true;return true;
 }
 function palaceShaftView(now){
  const r=shaftRecovery;
  if(!r)return false;
  if(scene?.id!==85||cameraMode==='map'||cameraMode==='fly'){shaftRecovery=null;return false;}
  const t=shaftEase((now-r.at)/340),p=walker,b=basis(yaw,r.endPitch);
  const to=cameraMode==='fps'?{x:p.x,y:p.y+.966,z:p.z}:
   capVaultCamera(followEye(p,p.y,b.back,activeFollow(),0,outdoorCam,b.right),p,2.28);
  eye=Object.fromEntries(['x','y','z'].map(k=>[k,r.eye[k]+(to[k]-r.eye[k])*t]));
  pitch=r.pitch+(r.endPitch-r.pitch)*t;roofPitch=null;
  dirty=true;if(t>=1)shaftRecovery=null;
  // Let movement continue as soon as Link lands; only the camera is settling.
  return true;
 }
 function aboveShaftSky(){
  return !!palaceShaftFrame&&eye.y>=palaceShaftFrame.top(eye.x,eye.z)-.14;
 }
 function stillOutsideInShaft(){
  const f=palaceShaftFrame;
  return !!f&&walker.y+1.12>=f.top(walker.x,walker.z);
 }
 function drawPalaceShaftAssembly(gl,program,attr,restore,view,w,h){
  if(!wideLight||!view.perspective||cameraMode==='fly')return;
  const inCellar=scene?.id===85,open=isPalaceShaftOpen();
  if(!inCellar&&(indoors()||!open||Math.hypot(view.origin[0]-PALACE_HOLE.x,view.origin[2]-PALACE_HOLE.z)>10))return;
  const record=cellarSocket(),{room,socket}=record;
  const {origin}=view,{x,y,z}=inCellar?{x:origin[0],y:origin[1],z:origin[2]}:socket.local({x:origin[0],y:origin[1],z:origin[2]});
  const target=gl.getUniformLocation(program,'target'),weather=gl.getUniformLocation(program,'weather');
  const shadow=gl.getUniformLocation(program,'shadowEnabled');
  if(!record.buffers){
   const upload=emit=>{
    const b=gl.createBuffer(),data=[];
    emit((q,n,c,k)=>{for(const i of [0,1,2,0,2,3])data.push(...q[i],...c,k,...n);});
    gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
    return {b,n:data.length/10};
   };
   record.buffers={wall:upload(socket.shell),cap:upload(socket.cap)};
  }
  const draw=b=>{linkHomeDrawBuffer(gl,attr,b.b,b.n);restore();};
  try{
   gl.uniform3f(target,x,y,z);gl.uniform1f(weather,0);gl.uniform1f(shadow,0);
   if(!inCellar){
    drawChunk(gl,program,attr,restore,room);
    drawCastleCellarCeiling(gl,attr,restore,room);
   }
   draw(record.buffers.wall);
   if(inCellar&&!open)draw(record.buffers.cap);
   if(inCellar&&open&&(palaceShaftFrame||socket.inside(x,z,.035)&&y>2.35)){
    const world=socket.outdoor({x,y,z}),newView={...view,origin:[world.x,world.y,world.z]};
    gl.uniform3fv(target,newView.origin);gl.uniform1f(weather,weatherPreset);
    const cutoff=gl.getUniformLocation(program,'palaceCut');
    gl.uniform1f(cutoff,socket.outdoor({x:0,y:3.85,z:0}).y);
    try{drawWideLight(gl,program,attr,restore,cullingFrame(newView,w,h),true);}
    finally{gl.uniform1f(cutoff,0);}
   }
  }finally{
   restore();gl.uniform3fv(target,origin);gl.uniform1f(weather,inCellar?0:weatherPreset);
   gl.uniform1f(shadow,sm&&shadowsOn?1:0);
  }
 }

''')
    s=once(s,"  const f=walker.drop;if(!f?.duration)return false;\n  if(f.palace)","  const f=walker.drop;if(!f?.duration){if(shaftRecovery)palaceShaftView(performance.now());return false;}\n  if(f.palace)")
    # No timer-driven jump on landing; apply follow interpolation after user motion.
    s=once(s,"function updateGroundCamera(){\n if(cameraMode", "function updateGroundCamera(){\n if(conn.shaftCameraRecovery())return;\n if(cameraMode")
    s=once(s,"  const room=indoors()?scene:null;\n  return {active:!!stormStart","  const room=indoors()&&!stillOutsideInShaft()?scene:null;\n  return {active:!!stormStart")
    s=once(s,"  const indoor=!!shellInside()||indoors(),rainOn=","  const indoor=!!shellInside()||indoors()&&!stillOutsideInShaft(),rainOn=")
    s=once(s,"function emitCeiling(s,put){","function emitCeiling(s,put,linked=false){")
    s=once(s,"    if(!hatch&&architectural(s,i+dx,j+dz))continue;","    if(hatch&&linked||!hatch&&architectural(s,i+dx,j+dz))continue;")
    s=once(s,"floorAt,pots,emit,emitCeiling,showCeiling};","floorAt,pots,emit,emitCeiling,showCeiling,roofHeight};")
    s=once(s,"verts.push(...q[i],...col,k,...n);});\n   gl.bindBuffer(gl.ARRAY_BUFFER,buf);","verts.push(...q[i],...col,k,...n);},true);\n   gl.bindBuffer(gl.ARRAY_BUFFER,buf);")
    s=once(s,"startPalaceDescent,filmLens:","startPalaceDescent,drawPalaceShaftAssembly,aboveShaftSky,shaftCameraRecovery:()=>palaceShaftView(performance.now()),shaftTrace:()=>lastShaftTrace,filmLens:")
    s=once(s,"window.connectedVillage=conn.debug;","window.connectedVillage=conn.debug;window.palaceShaftTrace=conn.shaftTrace;")
    s=once(s,"shadowEnabled,sunWarm,materialDetail,sourceTime,portalDrawMode;","shadowEnabled,sunWarm,materialDetail,sourceTime,portalDrawMode,palaceCut;")
    s=once(s," if(abs(portalClip.x)", " if(palaceCut!=0.&&world.y<palaceCut)discard;\n if(abs(portalClip.x)")
    s=once(s,"bindMain();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,sm?sm.tex:null);", "bindMain();gl.uniform1f(gl.getUniformLocation(p,'palaceCut'),0);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,sm?sm.tex:null);")
    s=once(s,"if(!conn.indoors()&&!cottageCutaway&&!walker.tunnel)drawSky","if((!conn.indoors()||conn.aboveShaftSky())&&!cottageCutaway&&!walker.tunnel)drawSky")
    s=once(s,"}conn.drawCastleFrontPortal(gl,p,attr,bindMain,staticView", "}conn.drawPalaceShaftAssembly(gl,p,attr,bindMain,staticView,cv.width,cv.height);conn.drawCastleFrontPortal(gl,p,attr,bindMain,staticView")
    return s
if __name__=='__main__':
 p=Path(sys.argv[1]);p.write_text(apply(p.read_text()))
