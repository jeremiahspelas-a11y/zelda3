"""Share the registered whole-world sprite underlay and Sanctuary spatial review."""
from pathlib import Path
here=Path(__file__).resolve().parent

def apply(s,out):
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:110],s.count(a))
        s=s.replace(a,b,1)
    one("function makeWideLight(meta,bytes,legacyGround=()=>null,oakMode=null,propCatalog=null,vestibuleData=null){",(here/'sanctuary.js').read_text()+"\nfunction makeWideLight(meta,bytes,legacyGround=()=>null,oakMode=null,propCatalog=null,vestibuleData=null){")
    one("let atlasOn=new URLSearchParams(location.search).get('overlay')==='1',atlasReady=false;", "let atlasOn=new URLSearchParams(location.search).get('overlay')==='1';const readyAtlases=new Set();")
    one("if(atlasRegion)atlasReady=true;", "if(atlasRegion)readyAtlases.add(image);")
    one("const tex=ensureAreaTexture(gl,ATLAS.image,false,true);", """const global=!!wideLight,box=global?[-32,-128,256,256]:ATLAS_BOX;
  const image=global?(gl.getParameter(gl.MAX_TEXTURE_SIZE)>=4096?'overworld-light.png':'overworld-light-overview.png'):ATLAS.image;
  const tex=ensureAreaTexture(gl,image,false,true);""")
    one("gl.uniform4f(gl.getUniformLocation(program,'worldAtlasRect'),...ATLAS_BOX);\n  gl.uniform1f(state,atlasReady?1:0);", "gl.uniform4f(gl.getUniformLocation(program,'worldAtlasRect'),...box);\n  gl.uniform1f(state,readyAtlases.has(image)?1:0);")
    one("uniform float worldAtlasOn;", "uniform float worldAtlasOn,wideGroundUnderlay;")
    one("worldAtlasOn>.5&&N.y>.43&&((kind>14.5", "worldAtlasOn>.5&&N.y>.43&&(wideGroundUnderlay>.5||(kind>14.5")
    one("conn.bindAtlasOverlay(gl,p,!cottageCutaway&&!interior&&!conn.indoors());", "conn.bindAtlasOverlay(gl,p,!cottageCutaway&&!interior&&!walker.tunnel&&!conn.indoors());")
    one("drawWideLight(gl,attr,restore);","drawWideLight(gl,program,attr,restore);")
    one("function drawWideLight(gl,attr,restore){","function drawWideLight(gl,program,attr,restore){")
    one("wideLight.mesh(s,put);", """const props=[];
    wideLight.mesh(s,put,(...args)=>props.push(args));
    const groundCount=v.length/10;
    for(const args of props)put(...args);
    if(s.id===WIDE_LIGHT.eastExpansion.bridge.screen)drawEastWoodBridge(WIDE_LIGHT.eastExpansion.bridge,wideLight.height,put);
    if(s.id===WIDE_LIGHT.eastExpansion.mounds.screen)drawMoundlands(WIDE_LIGHT.eastExpansion.mounds,wideLight.height,put);
    const extra=WIDE_LIGHT.eastRoutes;
    const routeFence=withoutEastPocketFence(extra.fences.chunks[s.id],s.id,WIDE_LIGHT.eastPocket);
    if(routeFence)environmentKit(s,routeFence,v,put,null,wideLight.height).fence();
    if(extra.flowers[s.id])drawMeadowFlowers(extra.flowers[s.id],wideLight.height,put);
    if(s.id===extra.stone.screen){
     drawBridgeKit(extra.stone,wideLight.height,put,s);
     drawRuinPillars(extra.pillars,wideLight.height,put);
    }
    if(s.id===WIDE_LIGHT.eastPocket?.screen)environmentKit(s,WIDE_LIGHT.eastPocket.fence,v,put,null,wideLight.height).fence();
    if(WIDE_LIGHT.moatFence.chunks[s.id])environmentKit(s,WIDE_LIGHT.moatFence.chunks[s.id],v,put,null,wideLight.height).fence();
    if(WIDE_LIGHT.bridge.screens.includes(s.id))drawBridgeKit(WIDE_LIGHT.bridge,wideLight.height,put,s);
    if(WIDE_LIGHT.masonry.screens.includes(s.id))drawCastleMasonry(s,WIDE_LIGHT.masonry,wideLight,put);
    if(WIDE_LIGHT.terrace.screens.includes(s.id))castleTerraceFace(s,WIDE_LIGHT.terrace,put);
    if(s.id===WIDE_LIGHT.courtyard.screen){
     const a=WIDE_LIGHT.annotations,c=WIDE_LIGHT.courtyard;
     const bushes=villageBushKit(data.parts);
     const study=new URLSearchParams(location.search).get('bush')==='sprite'?nativeBushStudy(a.bushStudy):null;
     drawCourtyardProps(c,wideLight.height,put,a.reuseFence,(i,x,y,z)=>{
      if(study)study.place(x,y,z,put);
      else bushes.place(i,x,y,z,v);
     });
     if(a.reuseFence){
      const local=([x,z])=>[x-(s.ox+32)*16-4,z-(s.oz+128)*16-13];
      const fence={posts:c.props.filter(p=>p.kind==='post').map(p=>local(p.foot)),rails:c.rails.map(pair=>pair.map(local))};
      environmentKit(s,fence,v,put,null,wideLight.height).fence();
     }
     drawMeadowFlowers(a.flowers,wideLight.height,put);
    }
    if(s.id===WIDE_LIGHT.eastGarden.screen){
     const bush=villageBushKit(data.parts);
     WIDE_LIGHT.eastGarden.bushes.forEach(([u,w],i)=>{
      const x=u/16-32,z=w/16-128;
      if(!wideLight.cellarBushRemoved(x,z))bush.place(i,x,wideLight.height(x,z),z,v);
     });
    }
    if(s.id===19){sanctuaryArchitecture(wideLight.height,put);sanctuaryFoliage(wideLight,put);}""")
    one(' function drawWideLight(gl,program,attr,restore){',""" let wideOakCenters;
 function wideOakRadius(x,z,anchorX=x,anchorZ=z){
  wideOakCenters??=[...Object.values(WIDE_LIGHT.trees).flat().map(([x,z])=>[x,z]),
      ...NATIVE_FOREST.trees.map(([,x,z])=>[x,z])];
  let limit=Infinity;
  for(const [u,v] of wideOakCenters){
   if(u===anchorX&&v===anchorZ)continue;
   const dx=u-x,dz=v-z,d=dx*dx+dz*dz;
   if(d>.003&&d<9)limit=Math.min(limit,(Math.sqrt(d)-.08)*.5);
  }
  return limit;
 }
 function drawWideLight(gl,program,attr,restore){""")
    one("wideBuffers.set(s.id,[b,v.length/10]);","wideBuffers.set(s.id,[b,v.length/10,groundCount]);")
    one("const [b,count]=wideBuffers.get(s.id);","const [b,count,groundCount]=wideBuffers.get(s.id);")
    a=s.index(" function drawWideLight(");b=s.index(" function drawMountain(",a)
    chunk=s[a:b]
    chunk=chunk.replace("gl.drawArrays(gl.TRIANGLES,0,count);", """if(atlasOn){
    const u=gl.getUniformLocation(program,'wideGroundUnderlay');
    gl.uniform1f(u,1);gl.drawArrays(gl.TRIANGLES,0,groundCount);gl.uniform1f(u,0);
    if(count>groundCount)gl.drawArrays(gl.TRIANGLES,groundCount,count-groundCount);
   }else gl.drawArrays(gl.TRIANGLES,0,count);""")
    s=s[:a]+chunk+s[b:]
    one("btn('ROM tiles','Show or hide the original sprites on the terrain'", "btn('Sprite underlay','Show or hide the registered sprite underlay'")
    one("tilesToggle.setAttribute('aria-pressed',String(atlasOn));", """tilesToggle.setAttribute('aria-pressed',String(atlasOn));
  tilesToggle.hidden=indoors()||!!walker.tunnel||!!nativeHouse.inside(walker);
  const tilesLabel=atlasOn?'Sprite underlay: on':'Sprite underlay';
  if(tilesToggle.textContent!==tilesLabel)tilesToggle.textContent=tilesLabel;""")
    one("if(start==='sanctuary'){", """if(start==='sanctuary-yard'){
    for(let z=-48;z<=-42;z+=.25)if(w.canStand(85.50,z)&&set(null,{x:85.50,z,y:w.height(85.50,z)},0))return;
   }
   if(start==='sanctuary'){""")
    one("scale=family==='oak'?1.38:.72","scale=family==='oak'?3.18:1.34")
    one("if(fit?.[0].length)atlasRootRelief(fit,px,pz,wideLight.height,put);", """const X=px/16-32,Z=pz/16-128;
     const radial=WIDE_LIGHT.radialOak;
     const radialMode=castleOakMode;
     const registered=radial.instances.find(t=>t.screen===s.id&&x===t.anchor[0]&&z===t.anchor[1]);
     const primary=x===radial.placement[0]&&z===radial.placement[1];
     if(registered&&(['radial','radial-writhe','radial-outer','radial-smooth','radial-join','radial-cap','radial-taper','radial-knots'].includes(radialMode)||primary&&['radial-umbrella','radial-swell','radial-v1'].includes(radialMode))){
      const {x:bx,z:bz,seed}=castleOakPlacement(registered);
      const render=(q,n,col,k)=>{
       for(const i of [0,1,2,0,2,3])vtx(...q[i],col[i],k,...n[i]);
      };
      if(radialMode==='radial'){
       promotedOakGeometry(radial,bx,wideLight.height(bx,bz),bz,wideLight.height,render,seed);
       continue;
      }
      radialOakStudy(radial,bx,wideLight.height(bx,bz),bz,wideLight.height,(q,n,col,k)=>{
       for(const i of [0,1,2,0,2,3])vtx(...q[i],col[i],k,...n[i]);
      },radialMode==='radial-v1'?'v1':radialMode==='radial-swell'?'swell':radialMode==='radial-umbrella'?'umbrella':radialMode==='radial-knots'?'knots':radialMode==='radial-taper'?'taper':radialMode==='radial-cap'?'cap':radialMode==='radial-join'?'join':radialMode==='radial-smooth'?'smooth':radialMode==='radial-outer'?'outer':radialMode==='radial-writhe'?'writhe':'even',seed);
      continue;
     }
     if(family==='oak'&&radialMode==='radial'){
      const rootSolid=(X,Z)=>[1,2,3,0x27].includes(wideLight.at(X,Z))&&!wideLight.canStand(X,Z,0);
      const stem=nativeTreeStem({x,z,family},rootSolid,wideLight.height);
      const t={...stem,y:wideLight.height(stem.x,stem.z),variant,family,radius:1.65+(variant%5)*.035,
       height:3.49+(variant%7)*.10,crowns:[],
       rootRadius:wideOakRadius(stem.x,stem.z,x,z),rootSolid};
      appendApprovedOak(APPROVED_OAK_PROFILE,t,wideLight.height,v,fit);
      continue;
     }
     const rootMap=s.id===27&&family==='oak'&&fit?.[0].length?treeRootMap(fit):null;
     if(rootMap)drawTreeRootMap(rootMap,X,Z,wideLight.height,put);
     else if(fit?.[0].length)atlasRootRelief(fit,px,pz,wideLight.height,put);""")
    one("vtx(x+scale*(u*c-w*d),y+vy*h,z+scale*(u*d+w*c),col,mat,nx*c-nz*d,ny,nx*d+nz*c);",
        """{
       const rr=fit&&mat===5&&vy<.28?(fit[0].length?.51:0.64)+1.10*vy:1;
       const lift=fit?.[0].length&&mat===5?Math.max(vy,.014):vy;
       const dx=scale*(u*c-w*d),dz=scale*(u*d+w*c);
       const P=rootMap&&mat===5?fittedTreeBole(rootMap,X,Z,wideLight.height,x,z,y,dx*rr,lift*h,dz*rr)
         :[x+rr*dx,y+lift*h,z+rr*dz];
       vtx(...P,mat===8?sampledLeafColor(fit?.[1],col):fit?.[2].length?col.map((c,i)=>c*.63+(fit[2][i]/255)*.37):col,mat,nx*c-nz*d,ny,nx*d+nz*c);
      }""")
    proof=out.parent/'sanctuary-elevation'/'index.html'
    proof.parent.mkdir(exist_ok=True)
    proof.write_text((here/'review.html').read_text())
    return s
