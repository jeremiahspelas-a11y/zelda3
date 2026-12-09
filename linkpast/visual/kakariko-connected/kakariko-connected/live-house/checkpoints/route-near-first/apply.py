from pathlib import Path
import sys
p=Path(sys.argv[1] if len(sys.argv)>1 else "dist/connected-village")
if p.is_dir():p=p/'index.html'
s=p.read_text()
def replace(a,b):
 global s
 assert s.count(a)==1,(s.count(a),a[:100])
 s=s.replace(a,b,1)
replace("function flightChunkWindow(mode,eye,walker,tx,tz){",Path(__file__).with_name('route-stream.js').read_text()+"\nfunction flightChunkWindow(mode,eye,walker,tx,tz){")
replace("""   const record=ensureWideMesh(gl,s),box=record[3];
   if(!worldBoxVisible(box,view)){frame.frustumChunks++;continue;}
   candidates.push({s,record,d:box&&view?worldNearBox(box,view):0});""","""   const record=wideBuffers.get(s.id),box=record?.[3]??routeSectorBox(s);
   if(!worldBoxVisible(box,view)){frame.frustumChunks++;continue;}
   if(!record){
    // In physical door/shaft views the exact local sectors, including the
    // bush cutout, must be ready before a stencil samples the outdoors.
    if(sectors){candidates.push({s,record:ensureWideMesh(gl,s),d:view?worldNearBox(box,view):0});continue;}
    renderRouteBackdrop(gl,s,attr,frame,restore);
    continue;
   }
   candidates.push({s,record,d:box&&view?worldNearBox(box,view):0});""")
replace("""  if(!debugBaseline)candidates.sort((a,b)=>a.d-b.d);
  if(!debugBaseline&&view?.perspective&&view.origin[1]<24){""","""  if(!indoors()||!routeFocus)prewarmWorld(gl,view);
  if(!debugBaseline)candidates.sort((a,b)=>a.d-b.d);
  if(!debugBaseline&&view?.perspective&&view.origin[1]<24){""")
replace("  const legacyView=stitchedAtlas?null:flightChunkWindow(cameraMode,eye,walker,tx,tz);\n","")
replace("   if(legacyView){const {x,z,pad}=legacyView;if(x<s.ox-pad||x>s.ox+32+pad||z<s.oz-pad||z>s.oz+32+pad)continue;}\n","")
replace("  if(wideLight&&stitchedAtlas){prewarmWorld(gl);if(!worldIsResident())return;}","  if(wideLight)prewarmWorld(gl,view);")
replace("""   if(!(wideLight&&stitchedAtlas)&&(x<s.ox-pad||x>s.ox+32+pad||z<s.oz-pad||z>s.oz+32+pad))continue;
   drawChunk(gl,program,attr,restore,s,wideLight?view:null,frame,debugBaseline);""","""   if(wideLight&&!chunks.has(s.base.image)){
    if(worldBoxVisible(routeSectorBox(s),view))renderRouteBackdrop(gl,s,attr,frame,restore);
    continue;
   }
   if(!wideLight&&(x<s.ox-pad||x>s.ox+32+pad||z<s.oz-pad||z>s.oz+32+pad))continue;
   drawChunk(gl,program,attr,restore,s,wideLight?view:null,frame,debugBaseline);""")
replace("  if(gl&&stitchedAtlas&&wideLight?.segments[id])ensureWideMesh(gl,wideLight.segments[id]);","  if(gl&&wideLight?.segments[id]&&(stitchedAtlas||wideLight.idAt(walker.x,walker.z)===id))ensureWideMesh(gl,wideLight.segments[id]);")
a=s.index(" const worldTextures=new Set();")
b=s.index(" function ensureAreaTexture(gl,image,mask,atlasRegion){",a)
s=s[:a]+""" const worldTextures=new Set(),routeBackdrops=new Map();
 let routeFocus=null,routeBusy=false,routeWarmError=false;
 function renderRouteBackdrop(gl,s,attr,frame,restore){
  let entry=routeBackdrops.get(s.id);
  if(!entry){
   const v=routeBackdropVerts(wideLight,s),b=gl.createBuffer();
   gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);
   entry=[b,v.length/10];routeBackdrops.set(s.id,entry);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,entry[0]);
  for(const [loc,off,size] of attr)if(loc>=0){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,40,off);}
  gl.drawArrays(gl.TRIANGLES,0,entry[1]);frame.drawCalls++;frame.vertices+=entry[1];
  frame.backdropSectors=(frame.backdropSectors??0)+1;restore();
 }
 function prewarmWorld(gl,view=null){
  if(!wideLight||routeWarmError||wideBuffers.size===64-WIDE_LIGHT.legacy.length&&areaScenes.every(s=>chunks.has(s.base.image)))return;
  const eyeAt=view?.origin;
  const where=indoors()&&eyeAt?{x:eyeAt[0],z:eyeAt[2]}:cameraMode==='map'?{x:tx,z:tz}:cameraMode==='fly'?{x:eye.x,z:eye.z}:walker;
  routeFocus={where,view};
  if(routeBusy)return;
  routeBusy=true;
  function batch(){
   try{
    const {where,view}=routeFocus;
    const work=[...wideLight.segments.filter(s=>!WIDE_LIGHT.legacy.includes(s.id)&&!wideBuffers.has(s.id)),...areaScenes.filter(s=>!chunks.has(s.base.image))];
    if(!work.length){routeBusy=false;return;}
    work.sort((a,b)=>routeLoadScore(a,where,view,worldBoxVisible)-routeLoadScore(b,where,view,worldBoxVisible)||a.id-b.id);
    const s=work[0];
    if(s.type==='wide')ensureWideMesh(gl,s);
    else {ensureChunk(gl,s);worldTextures.add(chunkTexture(gl,s).image);}
    const proxy=routeBackdrops.get(s.id);if(proxy){gl.deleteBuffer(proxy[0]);routeBackdrops.delete(s.id);}
    dirty=true;requestAnimationFrame(batch);
   }catch(e){routeBusy=false;routeWarmError=true;window.romWorldFinish?.(false);console.error(e);}
  }
  requestAnimationFrame(batch);
 }
 function worldIsResident(){
  if(!wideLight||!routeFocus||routeWarmError)return false;
  const {where}=routeFocus;
  return wideLight.segments.filter(s=>!WIDE_LIGHT.legacy.includes(s.id)&&routeSectorRange(s,where)<.01).every(s=>wideBuffers.has(s.id))
   &&areaScenes.filter(s=>routeSectorRange(s,where)<.01).every(s=>chunks.has(s.base.image));
 }
""" +s[b:]
# A detailed spawn sector is present before the opening starts. Further sectors
# build independently; none of those delay the house, roof, dialogue or rain.
replace("   shellInside()?.model.id!=='link-home'||!linkHomeStudio||!readyAtlases.has('link-home-floorboards.png'))return;","   shellInside()?.model.id!=='link-home'||!linkHomeStudio||!readyAtlases.has('link-home-floorboards.png')||!worldIsResident())return;")
replace("  if(linkHomeStudio&&readyAtlases.has('link-home-floorboards.png'))window.romWorldFinish?.(true);","  if(linkHomeStudio&&readyAtlases.has('link-home-floorboards.png')&&(!wideLight||worldIsResident()))window.romWorldFinish?.(true);")
p.write_text(s)
