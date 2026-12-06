"""Identify town and forest trees from native BG tile words across screen borders."""
from collections import Counter
from pathlib import Path
import hashlib
from itertools import combinations
import math
import json

import numpy as np
from PIL import Image
from collision.compile import CORE, compiler

def native_tree_inventory(world):
    atlas = json.loads((world/'kakariko-combined.json').read_text())
    art = np.asarray(Image.open(world/atlas['image']).convert('RGB'))
    root = Path(__file__).resolve().parents[3]
    rom, = root.glob('.rom-verify.*/input/Zelda_Extracted_From_Upload.sfc')
    read = compiler(root/'kak-source', rom)
    H,W=art.shape[:2]
    words=np.full((H//8,W//8),65535,np.uint16)
    flags=np.full(words.shape,255,np.uint8)
    owner=np.full(words.shape,-1,np.int16)
    for screen in atlas['screens']:
        x,z,_,_=screen['rect'];i=screen['id']
        assert hashlib.sha256(art[z:z+512,x:x+512].tobytes()).hexdigest()==atlas['checks'][str(i)]
        sl=np.s_[z//8:z//8+64,x//8:x//8+64]
        words[sl]=np.array(read(i,words=True)).reshape(64,64)
        flags[sl]=np.frombuffer(read(i),np.uint8).reshape(64,64)
        owner[sl]=i
    # Keep pattern and flip/priority bits, but ignore palette. A row under an
    # overlapping canopy can use a different top-edge tile without moving the tree.
    m=0xc3ff
    w=words&m
    big=w[80:90,44:52]
    small=w[108:112,86:90]
    motifs=[('oak',big,(4,5.5),10),('small',small,(2,3.5),16)]
    found=[]
    matched_cells=set()
    voted_cells={}
    voted_canopy={}
    loose=set()
    for label,stamp,(dx,dz),minimum in motifs:
        points={}
        for j,i in np.ndindex(stamp.shape):
            k=int(stamp[j,i])
            if k==(0x08aa&m):continue
            assert k not in points,(label,k)
            points[k]=(j,i)
            if label=='oak' and j==0:
                cap={0x3c:0x13,0x3d:0x14,0x3e:0x15}.get(k&511)
                if cap is not None:points[(k&~511)|cap]=(j,i)
        votes={}
        for raw,(dj,di) in points.items():
            for j,i in np.argwhere(w==raw):
                j,i=int(j),int(i)
                votes.setdefault((j-dj,i-di),[]).append((j,i))
        for (j,i),seen in sorted(votes.items()):
            if len(seen)<minimum:
                loose.add((label,j,i,len(seen)));continue
            cx,cz=i+dx,j+dz
            if not (0<=cx<words.shape[1] and 0<=cz<words.shape[0]):
                loose.add((label,j,i,len(seen)));continue
            area=int(owner[int(cz),int(cx)])
            if area<0:
                loose.add((label,j,i,len(seen)));continue
            if label=='small':
                pix=art[j*8+4:j*8+20,i*8+8:i*8+24]
                c=pix[:,:,0].astype(np.int16)-pix[:,:,1].astype(np.int16)
                assert abs(float(c.mean()))>32,(j,i)
                kind='cherry' if c.mean()>0 else 'sapling'
            else:kind=label
            # Only cells of the matched sprite that also block in the ROM
            # belong to this collision mask. Empty decorative fringe stays open.
            cells=[(Y,X) for Y,X in seen if flags[Y,X] in (1,2,3,0x27)]
            assert len(cells)>=3,(j,i,kind,len(cells))
            found.append([area,cx*.5-32,cz*.5-64,kind,len(seen),i*8,j*8])
            voted_cells[(cx,cz)]=cells
            if kind=='oak':voted_canopy[(cx,cz)]=[(Y,X) for Y,X in seen if Y-j<=5]
    # The left or right overhang of a dense alternate topper can also vote
    # half a tile off. A real neighboring trunk has a separate canopy center.
    picked=[]
    for r in sorted(found,key=lambda q:(-q[4],q[6],q[5])):
        if any((r[1]-q[1])**2+(r[2]-q[2])**2<1 for q in picked):
            continue
        picked.append(r)
        matched_cells.update(voted_cells[((r[1]+32)*2,(r[2]+64)*2)])
    found=sorted(picked,key=lambda r:(r[0],r[2],r[1]))
    assert len(voted_cells)-len(found)>=7
    count=Counter(r[3] for r in found)
    assert Counter(r[3] for r in found if r[0]!=50)=={'oak':381,'cherry':13,'sapling':2},count
    leaf=np.zeros(words.shape,np.uint8)
    for _,x,z,kind,*_ in found:
        if kind=='oak':
            for Y,X in voted_canopy[((x+32)*2,(z+64)*2)]:leaf[Y,X]=1
    joins=[]
    for (i,a),(j,b) in combinations(enumerate(found),2):
        if a[3]!='oak' or b[3]!='oak':continue
        if not 2.5<=math.dist(a[1:3],b[1:3])<=3.45:continue
        # Sample the top foliage between centers rather than the roots.
        # No join over an opening or between the isolated clearing trees.
        hits=0
        for p in np.linspace(.12,.88,9):
            x=(a[1]+32)*(1-p)+(b[1]+32)*p
            z=(a[2]+64-1)*(1-p)+(b[2]+64-1)*p
            X,Y=int(x*2),int(z*2)
            if 0<=Y<leaf.shape[0] and 0<=X<leaf.shape[1] and leaf[Y,X]:hits+=1
        if hits>=8:joins.append([i,j])
    assert len(set((r[1],r[2]) for r in found))==len(found)
    core=sorted((x*.5-32,z*.5-64) for z,x in matched_cells if owner[z,x] in CORE)
    config={'trees':found,'canopyLinks':joins,'coreCells':core,'types':dict(count),'counts':dict(sorted(Counter(r[0] for r in found).items())),
            'markerOrigin':atlas['origin'],'markerSize':[W,H],'markerScale':atlas['pixelsPerUnit'],
            'skippedOutsideOrUnconfirmed':len(loose)}
    (world/'native-forest.json').write_text(json.dumps(config,separators=(',',':')))
    panel=world.parent/'forest-map'
    panel.mkdir(exist_ok=True)
    source=Path(__file__).with_name('forest-map.html').read_text()
    (panel/'index.html').write_text(source.replace('__FOREST__',json.dumps({k:v for k,v in config.items() if k!='coreCells'},separators=(',',':'))).replace('__REGIONS__',json.dumps(atlas['screens'],separators=(',',':'))))
    print('Native forest:',dict(count),'by screen:',config['counts'],'core footprint cells:',len(core),'canopy joins:',len(joins))
    return config
