"""Private Light World field shared by all 64 overworld cells; no ROM data in source."""
from pathlib import Path
import json
import numpy as np
import yaml
from PIL import Image
from scipy.ndimage import gaussian_filter, label as component_labels
from collision.compile import compiler,CLASSES
from .caves import cave_sources
from .tree_fit import trace_region
from .materials import surfaces
from .courtyard import compile_courtyard
from .terrace import compile_terrace
from .masonry import compile_masonry, compile_castle_ramparts
from .bridge import compile_castle_bridge
from .moat_fence import compile_moat_fence
from .botany import annotate_west_castle

from .radial_oak import radial_oak_profile
from .east_garden import east_garden
from .east_expansion import compile_east_expansion
from .east_routes import compile_east_routes
from .rose_hedges import compile_rose_hedges
from .orange_caps import compile_orange_caps, compile_orange_shape
from .east_pocket import compile_east_pocket
from .castle_footprints import compile_castle_footprints
from .waterfall import compile_waterfall
from .ornament_registration import compile_ornaments

def build_field(root, world):
    ext=json.loads((world/'overworld-light.json').read_text())
    region=json.loads((world/'native-collision.json').read_text())['regions']
    rom,=root.glob('.rom-verify.*/input/Zelda_Extracted_From_Upload.sfc')
    read=compiler(root/'kak-source',rom)
    tiles=np.empty((512,512),np.uint8)
    words=np.empty_like(tiles,dtype=np.uint16)
    for n,s in enumerate(ext['screens']):
        x,z=n%8*64,n//8*64
        assert n==s['id'] and (x*8,z*8)==(s['x'],s['y'])
        g=bytes(read(n))
        if str(n) in region:assert g.hex()==region[str(n)],n
        tiles[z:z+64,x:x+64]=np.frombuffer(g,np.uint8).reshape(64,64)
        words[z:z+64,x:x+64]=np.array(read(n,words=True)).reshape(64,64)&0xc3ff
    art=np.asarray(Image.open(world/ext['full']).convert('RGB'))
    rgb=art.reshape(512,8,512,8,3).mean(axis=(1,3))
    tone=np.clip(gaussian_filter(rgb,(1.22,1.22,0)),0,255).astype(np.uint8)
    tree={}
    tree_cells=np.zeros_like(tiles,bool)
    footprints=[]
    indices={}
    blocked=np.isin(tiles,[1,2,3,0x27])
    # Same tile-word fingerprint already checked at Kakariko. Match across boundaries.
    for label,stamp,dx,dz,threshold in [('oak',words[208:218,44:52],4,5.5,23),
                                       ('small',words[236:240,86:90],2,3.5,16)]:
        votes={}
        for j,i in np.ndindex(stamp.shape):
            k=int(stamp[j,i])
            if k==(0x08aa&0xc3ff):continue
            for y,x in np.argwhere(words==k):
                p=(int(y)-j,int(x)-i)
                v=votes.setdefault(p,[0,0]);v[0]+=1;v[1]+=int(blocked[y,x])
        chosen=set()
        for (j,i),(hits,solid) in sorted(votes.items(),key=lambda a:(-a[1][0],a[0])):
            if hits<threshold or solid<3:continue
            if not (0<=i<512-stamp.shape[1] and 0<=j<512-stamp.shape[0]):continue
            if any((j+dj,i+di) in chosen for dj in range(-1,2) for di in range(-1,2)):continue
            chosen.add((j,i));u,v=i+dx,j+dz
            id=int(v//64)*8+int(u//64)
            if str(id) in region:continue
            rgb_mean=rgb[j:j+2,i:i+stamp.shape[1]].mean(axis=(0,1))
            kind=label if label=='oak' else ('cherry' if rgb_mean[0]>rgb_mean[1] else 'sapling')
            fit=trace_region(art,words,stamp,i,j,kind)
            index=-1
            if fit is not None:
                key=json.dumps(fit,separators=(',',':'))
                if key not in indices:
                    indices[key]=len(footprints)
                    footprints.append(fit)
                index=indices[key]
            H,W=stamp.shape
            # The authored stem is the visual obstacle at confirmed tree tiles;
            # a separate generic cliff around it made a dark box around each tree.
            t=np.s_[j:j+H,i:i+W]
            tree_cells[t]|=(words[t]==stamp)&(stamp!=(0x08aa&0xc3ff))&blocked[t]
            tree.setdefault(str(id),[]).append([u*.5-32,v*.5-128,kind,(i*73+j*131)%13,index,int(i)*8,int(j)*8])
    # Resolve water bodies globally so a level surface cannot break at a tile boundary.
    wet=np.isin(tiles,[8,9,10]);comp,n=component_labels(wet);water=np.zeros_like(tiles)
    jj,ii=np.mgrid[:512,:512]
    xx,zz=ii*.5-31.75,jj*.5-127.75
    smooth=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
    high=3.2*smooth((xx-39)/46)*smooth((-zz-36)/28)
    for i in range(1,n+1):
        mask=comp==i
        water[mask]=int(np.clip(round((np.quantile(high[mask],.12)+.89)*50),1,254))
    material=surfaces(art,tiles)
    material[tree_cells & (material==0)]=5
    courtyard=compile_courtyard(read,tiles,words,material)
    terrace=compile_terrace(art,tiles,material,ext,root/'kak-source')
    masonry=compile_masonry(art,tiles,material,ext,root/'kak-source')
    bridge=compile_castle_bridge(art,tiles,material,ext)
    ramparts=compile_castle_ramparts(art,tiles,material,ext,terrace,bridge)
    moat_fence=compile_moat_fence(words,tiles,ext,read,bridge)
    annotations=annotate_west_castle(ext,art,tiles,words,material,courtyard,tree,masonry)
    radial=radial_oak_profile(art,tree,footprints)
    east=east_garden(ext,read,tiles,words,material,tree,radial)
    radial['instances'].extend(east['oak'])
    # A blocker is owned by the oak only if that exact tile matches its source
    # stamp and survived all later material classification as fitted bark.
    stamp=words[208:218,44:52]
    for oak in radial['instances']:
        px,pz=oak['base']
        i,j=(px-32)//8,(pz-61)//8
        exact=(words[j:j+10,i:i+8]==stamp)&(stamp!=(0x08aa&0xc3ff))
        owned=exact & (material[j:j+10,i:i+8]==5) & blocked[j:j+10,i:i+8]
        oak['oldCells']=[(j+int(v))*512+i+int(u) for v,u in np.argwhere(owned)]
        assert len(oak['oldCells'])==48, oak
    east_expansion=compile_east_expansion(ext,art,tiles,words,water)
    routes=compile_east_routes(ext,art,tiles,words,water,east_expansion,moat_fence)
    path=world/'light-field.bin';path.write_bytes(tiles.tobytes()+tone.tobytes()+water.tobytes()+material.tobytes())
    overlay=np.zeros((512,512,4),np.uint8)
    for codes,c in CLASSES.values():overlay[np.isin(tiles,list(codes))]=c
    Image.fromarray(overlay).resize((2048,2048),Image.Resampling.NEAREST).save(world/'light-collision-overview.png',optimize=True)
    orange_caps=compile_orange_caps(read,tiles,material)
    east_pocket=compile_east_pocket(read,root/'kak-source',art)
    i,j=282,226  # (109,-15) lower-left registered tile of the right bush.
    assert (tiles[j:j+2,i:i+2]==0x50).all()
    east_pocket['accessBush']={'x':109.5,'z':-14.5,'cells':[v*512+u for v in (j,j+1) for u in (i,i+1)]}
    castle_feet=compile_castle_footprints(art,ext,masonry,terrace,east_pocket,radial,bridge)
    # Story starts indoors. For the overworld review use the source house exit,
    # projected from its ground-level wooden threshold, not an aerial spawn.
    home_screen=ext['screens'][44]
    home=yaml.safe_load((root/'kak-source/assets/overworld/overworld-44.yaml').read_text())
    entry,=[q for q in home['Entrances'] if q['entrance_id']==1]
    exit,=[q for q in home['Exits'] if q['index']==0 and q['room']==260]
    assert [entry['x'],entry['y']]==[11,15] and exit['door']==['wooden',11,16]
    start={'screen':44,'room':260,'entrance':1,'x':home_screen['x']/16-32+exit['door'][1]+1,
           'toe':home_screen['y']/16-128+exit['door'][2]+1}
    return {'ornaments':compile_ornaments(art,tiles,words),'waterfall':compile_waterfall(tiles,water,art),'atlasStart':start,'castleFootprints':castle_feet,'origin':[-32,-128],'size':256,'pixelsPerUnit':16,'tiles':512,
            'legacy':sorted(map(int,region)), 'names':[q['name'] for q in ext['screens']],
            'roseHedges':compile_rose_hedges(read,tiles,material),
            'orangeCaps':orange_caps,'orangeCapProfile':compile_orange_shape(art,orange_caps),
            'eastPocket':east_pocket,
            'eastRoutes':routes,'eastExpansion':east_expansion,'ramparts':ramparts,'radialOak':radial,'eastGarden':east,'courtyard':courtyard,'terrace':terrace,'masonry':masonry,'bridge':bridge,'moatFence':moat_fence,'annotations':annotations,'trees':tree,'footprints':footprints,'waterBodies':int(n),'cave':cave_sources(root/'kak-source'),'terrainOnly':True,'registeredTileCount':int(tiles.size)}
