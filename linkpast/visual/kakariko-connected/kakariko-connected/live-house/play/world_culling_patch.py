"""Partition the resident Light World renderer into conservative draw ranges."""
from pathlib import Path
here=Path(__file__).resolve().parent

def apply(s):
    if 'function buildCullMesh(' in s:return s
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:107],s.count(a))
        s=s.replace(a,b,1)
    one('function worldView(origin,b,halfX,halfY,perspective,far){',
        (here/'world-culling.js').read_text()+'\nfunction worldView(origin,b,halfX,halfY,perspective,far){')
    one(' return {origin,planes:perspective?[',' return {origin,b,halfX,halfY,perspective,far,planes:perspective?[')
    one('kind=(mat>19.5&&mat<22.5)?0.:mat;', 'kind=mat>=64.?mat-64.:(mat>19.5&&mat<22.5)?0.:mat;')
    for target in ('extra.flowers[s.id]','a.flowers'):
        one(f'drawMeadowFlowers({target},wideLight.height,put);',
            f'drawMeadowFlowers({target},wideLight.height,cullDecor(put));')
    one("""    gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,packWorldMesh(v),gl.STATIC_DRAW);
    wideBuffers.set(s.id,[b,v.length/10,groundCount,worldMeshBounds(v)]);""",
        """    const {bytes,count,box,groups}=buildCullMesh(v,groundCount,s.ox,s.oz);
    gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,bytes,gl.STATIC_DRAW);
    wideBuffers.set(s.id,[b,count,groundCount,box,groups]);""")
    a=s.index(' function drawWideLight(')
    b=s.index(' function ensureMountain(',a)
    s=s[:a]+''' function drawWideLight(gl,program,attr,restore,frame,debugBaseline){
  if(!wideLight)return;
  const view=frame.view,u=gl.getUniformLocation(program,'wideGroundUnderlay');
  const edgeLoc=gl.getUniformLocation(program,'wideSpriteEdges');
  const cornerLoc=gl.getUniformLocation(program,'wideSpriteCorners');
  const tileLoc=gl.getUniformLocation(program,'wideSpriteTile');
  const legacyView=stitchedAtlas?null:flightChunkWindow(cameraMode,eye,walker,tx,tz);
  const candidates=[];
  for(const s of wideLight.segments){
   if(WIDE_LIGHT.legacy.includes(s.id))continue;
   if(legacyView){const {x,z,pad}=legacyView;if(x<s.ox-pad||x>s.ox+32+pad||z<s.oz-pad||z>s.oz+32+pad)continue;}
   const record=ensureWideMesh(gl,s),box=record[3];
   if(!worldBoxVisible(box,view)){frame.frustumChunks++;continue;}
   candidates.push({s,record,d:box&&view?worldNearBox(box,view):0});
  }
  if(!debugBaseline)candidates.sort((a,b)=>a.d-b.d);
  if(!debugBaseline&&view?.perspective&&view.origin[1]<24){
   const walls=[];
   for(const {record} of candidates){
    for(const g of record[4]){
     if(g.occluder&&worldBoxVisible(g.box,view))walls.push(g.occluder);
     if(walls.length>=48)break;
    }
    if(walls.length>=48)break;
   }
   frame.depth=createWorldDepth(view,walls);
  }
  for(const {s,record:[b,,,box,groups]} of candidates){
   gl.bindBuffer(gl.ARRAY_BUFFER,b);
   bindWorldMesh(gl,attr);
   const castleBase=castleRaster&&WIDE_LIGHT.castleFootprints.screens.includes(s.id);
   if(atlasOn||(autoTerrain&&underlayPolicy.fallback(s.id))||castleBase){
    if(!atlasOn){
     gl.uniform2f(tileLoc,s.ox,s.oz);
     gl.uniform4f(edgeLoc,...(castleBase?[0,0,0,0]:underlayPolicy.edges(s.id)));
     gl.uniform4f(cornerLoc,...(castleBase?[0,0,0,0]:underlayPolicy.corners(s.id)));
    }
    gl.uniform1f(u,1);cullDrawRuns(gl,groups,frame,0,debugBaseline);gl.uniform1f(u,0);
    cullDrawRuns(gl,groups,frame,1,debugBaseline);
   }else cullDrawRuns(gl,groups,frame,null,debugBaseline);
  }
  drawMountain(gl,attr,false,view);
  restore();
 }
'''+s[b:]
    one(' function renderOutdoor(gl,program,attr,restore,view){',''' const cullMode=new URLSearchParams(location.search).get('cull');
 let cullStatAt=-Infinity, cullStatEl=null;
 function renderOutdoor(gl,program,attr,restore,view,frame=cullingFrame(view,0,0),now=0){''')
    one('  drawWideLight(gl,program,attr,restore,view);','''  const debugBaseline=cullMode==='baseline';
  drawWideLight(gl,program,attr,restore,frame,debugBaseline);''')
    one('   drawChunk(gl,program,attr,restore,s,wideLight?view:null);\n  }\n }',
        '''   drawChunk(gl,program,attr,restore,s,wideLight?view:null,frame,debugBaseline);
  }
  if(now-cullStatAt>=220){
   cullStatAt=now;
   const {view:unused,depth:ignore,...counters}=frame;
   window.lightWorldCulling={...counters,mode:debugBaseline?'sector only':'layered',wideResident:wideBuffers.size,legacyResident:areaScenes.filter(s=>chunks.has(s.base.image)).length};
   if(cullMode==='stats'){
    if(!cullStatEl){cullStatEl=document.createElement('output');cullStatEl.id='world-culling-stats';document.body.append(cullStatEl);}
    cullStatEl.textContent=frame.drawCalls+' draws · '+Math.round(frame.vertices/1000)+'k vertices · '+(frame.frustumChunks+frame.frustumBins+frame.objectCull)+' offscreen · '+frame.occludedBins+' hidden · '+frame.microBins+' subpixel';
   }
  }
 }''')
    one('const b=gl.createBuffer(),verts=geom(s);gl.bindBuffer(gl.ARRAY_BUFFER,b);const packed=s.type==="area";gl.bufferData(gl.ARRAY_BUFFER,packed?packWorldMesh(verts):verts,gl.STATIC_DRAW);chunks.set(s.base.image,[b,verts.length/10,worldMeshBounds(verts),packed]);if(packed)geometry.delete(s.base.image);',
        '''const b=gl.createBuffer(),verts=geom(s);gl.bindBuffer(gl.ARRAY_BUFFER,b);
   const packed=s.type==="area",p=packed?buildCullMesh(verts,0,s.ox,s.oz):null;
   gl.bufferData(gl.ARRAY_BUFFER,p?.bytes??verts,gl.STATIC_DRAW);
   chunks.set(s.base.image,[b,verts.length/10,p?.box??worldMeshBounds(verts),packed,p?.groups]);
   if(packed)geometry.delete(s.base.image);''')
    one('function drawChunk(gl,program,attr,restore,s,view=null){','function drawChunk(gl,program,attr,restore,s,view=null,frame=null,baseline=false){')
    one('  const [buf,count,box,packed]=ensureChunk(gl,s);\n  if(!worldBoxVisible(box,view))return;',
        '  const [buf,count,box,packed,groups]=ensureChunk(gl,s);\n  if(!worldBoxVisible(box,view)){if(frame)frame.frustumChunks++;return;}')
    one('  gl.drawArrays(gl.TRIANGLES,0,count);restore();\n }\n return {moveFly',
        '''  if(frame&&groups)cullDrawRuns(gl,groups,frame,null,baseline||!view);
  else gl.drawArrays(gl.TRIANGLES,0,count);
  restore();
 }
 return {moveFly''') 
    one('ranges.push({id,first,count:arr.length/10-first});',
        '''const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const point of v)for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],point[j]);hi[j]=Math.max(hi[j],point[j]);}
 ranges.push({id,first,count:arr.length/10-first,box:v.length?[lo,hi]:null});''')
    one('function drawVisible(){let first=0,count=0;for(const r of ranges){if(!visible(r.id)||terrainOmit.has(r.id)){if(count)gl.drawArrays(gl.TRIANGLES,first,count);first=r.first+r.count;count=0;}else count+=r.count;}if(count)gl.drawArrays(gl.TRIANGLES,first,count);}',
        '''const cullCoarseOnly=new URLSearchParams(location.search).get('cull')==='baseline';
function drawVisible(frame=null){
 let first=0,count=0;
 const drawRun=()=>{if(count){gl.drawArrays(gl.TRIANGLES,first,count);if(frame){frame.drawCalls++;frame.vertices+=count;}}};
 for(const r of ranges){
  if(!visible(r.id)||terrainOmit.has(r.id)){drawRun();first=r.first+r.count;count=0;}
  else if(!cullCoarseOnly&&frame?.view&&!worldBoxVisible(r.box,frame.view)){frame.objectCull++;drawRun();first=r.first+r.count;count=0;}
  else count+=r.count;
 }
 drawRun();
}''')
    one('if(!cottageCutaway){drawVisible();if(!interior)conn.renderOutdoor(gl,p,attr,bindMain,staticView);}',
        '''if(!cottageCutaway){const frame=cullingFrame(staticView,cv.width,cv.height);
 drawVisible(frame);if(!interior)conn.renderOutdoor(gl,p,attr,bindMain,staticView,frame,now);}''')
    one('</title>','''</title><style>#world-culling-stats{position:fixed;left:8px;top:10px;z-index:60;font:11px system-ui;color:#fbf6de;background:#16241ee8;padding:5px 8px;border-radius:4px;pointer-events:none}</style>''')
    return s
