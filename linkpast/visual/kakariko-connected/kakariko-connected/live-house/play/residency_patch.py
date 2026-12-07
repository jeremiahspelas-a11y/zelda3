"""Warm every outdoor sector before showing the ROM world, without drawing offscreen meshes."""
from pathlib import Path
here=Path(__file__).resolve().parent

def apply(s):
 def one(a,b):
  nonlocal s
  assert s.count(a)==1,(a[:100],s.count(a))
  s=s.replace(a,b,1)
 one('const conn=(()=>{', (here/'world-residency.js').read_text()+'\nconst conn=(()=>{')
 a=s.index(' function drawWideLight(')
 b=s.index(' function drawMountain(',a)
 w=s[a:b]
 init=w[w.index('   if(!wideBuffers.has(s.id)){')+len('   if(!wideBuffers.has(s.id)){\n'):w.index('   const [b,count,groundCount]')]
 init=init[:init.rindex('   }')]
 init=init.replace('new Float32Array(v)','packWorldMesh(v)').replace('[b,v.length/10,groundCount]','[b,v.length/10,groundCount,worldMeshBounds(v)]')
 begin=w[:w.index('  const {x,z,pad}')]
 begin=begin.replace('attr,restore){','attr,restore,view){')
 body=w[w.index('   const [b,count,groundCount]'):w.index('  for(const [id,[b]]')]
 body=body.replace('const [b,count,groundCount]=wideBuffers.get(s.id);','''const [b,count,groundCount,box]=ensureWideMesh(gl,s);
   if(!worldBoxVisible(box,view))continue;''')
 body=body.replace('for(const [loc,off,size] of attr){if(loc>=0)gl.enableVertexAttribArray(loc),gl.vertexAttribPointer(loc,size,gl.FLOAT,false,40,off);}','bindWorldMesh(gl,attr);')
 s=s[:a]+''' function ensureWideMesh(gl,s){
  if(!wideBuffers.has(s.id)){
'''+init+'''  }
  return wideBuffers.get(s.id);
 }
'''+begin+'''  const legacyView=stitchedAtlas?null:flightChunkWindow(cameraMode,eye,walker,tx,tz);
  for(const s of wideLight.segments){
   if(WIDE_LIGHT.legacy.includes(s.id))continue;
   if(legacyView){const {x,z,pad}=legacyView;if(x<s.ox-pad||x>s.ox+32+pad||z<s.oz-pad||z>s.oz+32+pad)continue;}
'''+body+'''  drawMountain(gl,attr,false,view);
  restore();
 }
'''+s[b:]
 one(' function drawMountain(gl,attr,inside){\n  if(!mountainPassage)return;',
     ' function ensureMountain(gl,inside){\n  if(!mountainPassage)return null;')
 one('   buffer=[b,v.length/10];if(inside)caveBuffer=buffer;else caveMouthBuffer=buffer;\n  }',
     '''   buffer=[b,v.length/10,worldMeshBounds(v)];if(inside)caveBuffer=buffer;else caveMouthBuffer=buffer;
  }
  return buffer;
 }
 function drawMountain(gl,attr,inside,view=null){
  const buffer=ensureMountain(gl,inside);
  if(!buffer||!worldBoxVisible(buffer[2],view))return;''')
 one(' function renderOutdoor(gl,program,attr,restore){\n  drawWideLight(gl,program,attr,restore);',
     ' function renderOutdoor(gl,program,attr,restore,view){\n  drawWideLight(gl,program,attr,restore,view);')
 one('\n   if(x<s.ox-pad||x>s.ox+32+pad||z<s.oz-pad||z>s.oz+32+pad)continue;',
     '\n   if(!(wideLight&&stitchedAtlas)&&(x<s.ox-pad||x>s.ox+32+pad||z<s.oz-pad||z>s.oz+32+pad))continue;')
 one('drawChunk(gl,program,attr,restore,s);','drawChunk(gl,program,attr,restore,s,wideLight?view:null);')
 a=s.index(' function drawChunk(')
 b=s.index(' return {moveFly,wideWorld:',a)
 w=s[a:b]
 i=w.index('  const mask=')
 j=w.index('  gl.activeTexture(gl.TEXTURE5);')
 k=w.index('  if(!chunks.has(')
 l=w.index('  const [buf,count]')
 s=s[:a]+''' function chunkTexture(gl,s){
'''+w[i:j]+'''  return {image,atlasRegion};
 }
 function ensureChunk(gl,s){
'''+w[k:l].replace('gl.bufferData(gl.ARRAY_BUFFER,verts,gl.STATIC_DRAW);chunks.set(s.base.image,[b,verts.length/10]);','const packed=s.type==="area";gl.bufferData(gl.ARRAY_BUFFER,packed?packWorldMesh(verts):verts,gl.STATIC_DRAW);chunks.set(s.base.image,[b,verts.length/10,worldMeshBounds(verts),packed]);if(packed)geometry.delete(s.base.image);')+'''  return chunks.get(s.base.image);
 }
'''+w[:i].replace('restore,s){','restore,s,view=null){')+'''  const [buf,count,box,packed]=ensureChunk(gl,s);
  if(!worldBoxVisible(box,view))return;
  const {image,atlasRegion}=chunkTexture(gl,s);
'''+w[j:k]+'''  gl.bindBuffer(gl.ARRAY_BUFFER,buf);
'''+w[w.index('  for(const [loc,off,size]',l):].replace('  for(const [loc,off,size]', '  if(packed)bindWorldMesh(gl,attr);else for(const [loc,off,size]',1)+s[b:]
 one(' function ensureAreaTexture(gl,image,mask,atlasRegion){', ''' const worldTextures=new Set();
 let worldWarm=null,worldWarmError=false;
 function prewarmWorld(gl){
  if(!wideLight||worldWarm)return;
  const wide=wideLight.segments.filter(s=>!WIDE_LIGHT.legacy.includes(s.id));
  const work=[...wide.map(s=>()=>ensureWideMesh(gl,s)),
   ...areaScenes.map(s=>()=>{ensureChunk(gl,s);worldTextures.add(chunkTexture(gl,s).image);}),
   ()=>ensureMountain(gl,false)];
  let cursor=0;
  worldWarm=new Promise(resolve=>{
   function batch(){
    try{
     const start=performance.now();
     do {work[cursor++]();}while(cursor<work.length&&performance.now()-start<12);
     const progress=document.querySelector('#rom-world-loading .wait');
     if(progress&&cursor<work.length)progress.textContent='Preparing the whole Light World… '+Math.floor(100*cursor/work.length)+'%';
     if(cursor<work.length){requestAnimationFrame(batch);return;}
     if(progress)progress.textContent='Finishing the map textures…';
     dirty=true;resolve(true);
    }catch(e){worldWarmError=true;window.romWorldFinish?.(false);console.error(e);resolve(false);}
   }
   requestAnimationFrame(batch);
  });
 }
 function worldIsResident(){
  return !!wideLight&&wideBuffers.size===64-WIDE_LIGHT.legacy.length&&areaScenes.every(s=>chunks.has(s.base.image))
   &&!!caveMouthBuffer&&[...worldTextures].every(x=>readyAtlases.has(x))&&!worldWarmError;
 }
 function ensureAreaTexture(gl,image,mask,atlasRegion){''')
 one('if(atlasRegion)readyAtlases.add(image);dirty=true;};img.src',
     '''readyAtlases.add(image);dirty=true;};img.onerror=()=>{if(worldTextures.has(image))window.romWorldFinish?.(false);};img.src''')
 one("if(wideLight&&stitchedAtlas&&cameraMode!=='map')window.romWorldFinish?.(true);",
     "if(allowed&&stitchedAtlas&&worldIsResident()&&cameraMode!=='map')window.romWorldFinish?.(true);")
 one("if(global&&ready&&stitchedAtlas&&cameraMode!=='map')window.romWorldFinish?.(true);",
     "if(global&&ready&&stitchedAtlas&&worldIsResident()&&cameraMode!=='map')window.romWorldFinish?.(true);")
 one(' function renderOutdoor(gl,program,attr,restore,view){\n  drawWideLight',
     ''' function renderOutdoor(gl,program,attr,restore,view){
  if(wideLight&&stitchedAtlas){prewarmWorld(gl);if(!worldIsResident())return;}
  drawWideLight''')
 one("  for(const s of wideLight.segments){\n   if(WIDE_LIGHT.legacy.includes(s.id))continue;",
     '  for(const s of wideLight.segments){\n   if(WIDE_LIGHT.legacy.includes(s.id))continue;')
 # A gameplay-driven mesh edit is not a streaming miss. Replace that exact mesh immediately.
 one('wideBuffers.delete(screen);}', 'wideBuffers.delete(screen);if(gl&&stitchedAtlas)ensureWideMesh(gl,wideLight.segments[screen]);}')
 one('},referenceOpen,syncExplore,','},prewarmWorld,worldIsResident,referenceOpen,syncExplore,')
 one('depth*1.000667-.12004', 'depth*(worldFar+.06)/(worldFar-.06)-.12*worldFar/(worldFar-.06)')
 one('uniform float perspective;uniform vec2 lens;', 'uniform float perspective;uniform vec2 lens;uniform float worldFar;')
 one("gl.uniform1f(gl.getUniformLocation(p,'perspective'),cameraMode==='map'?0:1);",
     """const wideCamera=!!conn.wideWorld()&&!interior&&!conn.indoors()&&!walker.tunnel;
 const worldFar=wideCamera?420:180;
 gl.uniform1f(gl.getUniformLocation(p,'worldFar'),worldFar);
 let staticView;
 gl.uniform1f(gl.getUniformLocation(p,'perspective'),cameraMode==='map'?0:1);""")
 one("uni('target',[tx,0,tz]);}else{const b=basis",
     "uni('target',[tx,0,tz]);staticView=worldView([tx,0,tz],{right:[c,0,-s],up:[-s*se,ce,-c*se],back:[s*ce,se,c*ce]},hx,hy,false,worldFar);}else{const b=basis")
 one("uni('target',[eye.x,eye.y,eye.z]);gl.uniform2f(gl.getUniformLocation(p,'lens'),f/Math.max(1,aspect),f*Math.min(1,aspect));}",
     "uni('target',[eye.x,eye.y,eye.z]);const fx=f/Math.max(1,aspect),fy=f*Math.min(1,aspect);gl.uniform2f(gl.getUniformLocation(p,'lens'),fx,fy);staticView=worldView([eye.x,eye.y,eye.z],b,1/fx,1/fy,true,worldFar);}")
 one('conn.renderOutdoor(gl,p,attr,bindMain);', 'conn.renderOutdoor(gl,p,attr,bindMain,staticView);')
 one('romWorldFinish(false),20000);','romWorldFinish(false),90000);')
 one('Opening the original Light World…','Preparing the whole Light World…')
 return s
