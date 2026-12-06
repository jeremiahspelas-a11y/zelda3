"""Use the original Kakariko tree asset everywhere the same native canopy appears."""
from pathlib import Path
import json
from environment.native_trees import native_tree_inventory
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

def reuse_trees(s,out):
    # Apply the existing semantic ground material in the two north screens;
    # the original sprite image stays available as a reference, not baked into terrain.
    source=Path(__file__).resolve().parents[1]/'data'
    for id in (16,17):
        im=np.asarray(Image.open(source/f'a{id}.png').convert('RGB')).astype(np.int16)
        r,g,b=np.moveaxis(im,-1,0)
        earth=(r>=105)&(g>=90)&(r-g>=10)&(r-g<48)&(b<110)&(r-b>35)
        # Only retain broad ground patches, not the small amber highlights on sprites.
        def soft(m,s):return gaussian_filter(m.astype('float32'),s,mode='nearest')
        ground=np.zeros_like(im,dtype=np.uint8)
        ground[...,0]=np.uint8(255*np.clip((soft(earth,10)-.64)*2.9,0,1))
        Image.fromarray(ground).resize((256,256),Image.Resampling.LANCZOS).save(out.parent/'world'/f'a{id}-material.png',optimize=True)
    key="(s.id===34||s.id===40||s.id===41)"
    # Only material selection and ground vertex tags are widened, not height,
    # old collision blockers, doorway fitting, or the building kit.
    geometry="if(s.type==='area'&&"+key+"){"
    texture="const mask=s.type==='area'&&"+key+"&&!MAZE_PIXELS;"
    for marker in (geometry,texture):
        assert s.count(marker)==1
        s=s.replace(marker,marker.replace(key,"(s.id===16||s.id===17||s.id===34||s.id===40||s.id===41)"),1)
    base="  if(connArea<35.){"
    assert s.count(base)==1
    s=s.replace(base, """  if(connArea<18.){
    // Same color and world-space grain as the village. Keep the approaches
    // grass at the edge; wide source earth patches blend into it inward.
    float wear=noise(uv*1.8),meadow=noise(uv*.43);
    vec3 turf=mix(vec3(.30,.40,.21),vec3(.39,.49,.25),meadow);
    turf*=.87+.23*wear+.12*filteredNoise(uv*9.)+.07*filteredNoise(uv*34.);
    turf=mix(turf,vec3(.36,.35,.22),.17*smoothstep(.54,.82,wear));
    col=mix(turf,col,dirt*smoothstep(.08,2.,connRect.y+32.-world.z));
  }else if(connArea<35.){""",1)

    # Reuse the Maze/Annex low shrub on the green northern collision markers.
    # Keep visual roots at the old block locations and never change the grid.
    marker="    const y=areaHeight(s,x+.25,z+.25);"
    assert s.count(marker)==1
    s=s.replace(marker, """    if((s.id===16||s.id===17)&&(k===2||k===3)&&(ix+iz)%4===0){
     environmentKit(s,null,v,put,box).lowShrub(x+.225,z+.23);
     continue;
    }
"""+marker,1)

    start=s.index('   // Native canopy pattern')
    end=s.index('   annexArchitecture',start)
    s=s[:start]+'   drawSharedTrees(s,v);\n'+s[end:]
    # Declare the shared kit at script scope and rebuild only the tree meshes
    # before the normal, static shadow and trunk collision buffers are built.
    # Preserve non-forest part IDs; replace legacy trees from one atlas raster.
    after=" // V32: split actual sill boxes"
    module=Path(__file__).with_name('environment')/'village-trees.js'
    art=module.read_text()
    start=art.index(' let treeAssets,treeLayouts;')
    at=s.index(' function geom(s){')
    s=s[:at]+art[start:]+'\n'+s[at:]
    assert s.count(after)==1
    s=s.replace(after,art[:start]+"""
 let treeArtStatus,liveVillageTrees;
 const NATIVE_FOREST="""+json.dumps(native_tree_inventory(out.parent/'world'),separators=(',',':'))+""";
 const atlasForestDimensions=forestDimensions(NATIVE_FOREST);
 window.treeArtStatus=()=>({...treeArtStatus,spacing:auditTreeSpacing()});
"""+after,1)
    # Keep per-vertex palette modulation on the solid/sculpted tree's lobes.
    a="let roofCaps=0;for(const [id,[name,v,f,c]] of data.parts.entries())"
    b="...renderColor.map(x=>x/255)"
    assert s.count(a)==s.count(b)==1
    s=s.replace(a,"let roofCaps=0;for(const [id,[name,v,f,c,treeColors,treeMaterials]] of data.parts.entries())",1)
    s=s.replace(b,"...(treeColors?.[i]??renderColor).map(x=>x/255)",1)
    a=":material(name,c),...vn);}}ranges.push"
    assert s.count(a)==1
    s=s.replace(a,":treeMaterials?.[i]??material(name,c),...vn);}}ranges.push",1)
    a="x=(Math.min(...vx)+Math.max(...vx))/2,z=(Math.min(...vz)+Math.max(...vz))/2;let r=0;"
    assert s.count(a)==1
    s=s.replace(a,"x=p[6]?.[0]??(Math.min(...vx)+Math.max(...vx))/2,z=p[6]?.[2]??(Math.min(...vz)+Math.max(...vz))/2;let r=0;",1)
    key="p[0]!=='trunk'||q[0]!=='tree canopy'"
    s=s.replace(key,key+"||!p[2].length||!q[2].length",1)
    return s
