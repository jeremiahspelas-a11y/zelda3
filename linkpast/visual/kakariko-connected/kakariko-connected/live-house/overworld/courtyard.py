"""Match one screen's prop families to source footprints before emitting visuals."""
import numpy as np
from .rom_objects import SMALL,LARGE

def compile_courtyard(read,tiles,words,material):
    n=27
    j,i=divmod(n,8)
    X,Z=i*512,j*512
    blocks=np.array(read(n,blocks=True)).reshape(32,32)
    w=words[j*64:(j+1)*64,i*64:(i+1)*64]&0x3ff
    t=tiles[j*64:(j+1)*64,i*64:(i+1)*64]
    m=material[j*64:(j+1)*64,i*64:(i+1)*64]
    records=[]
    def add(kind,x,z,h,px,pz,cells):
        records.append(dict(kind=kind,atlas=[X+x,Z+z,h],foot=[X+px,Z+pz],cells=cells))
        for a,b in cells:
            assert m[b,a] not in (3,4,6) and int(t[b,a]) in (1,2,3,0x27,0x50,0x55)
            m[b,a]=7
    plants={v:k for v,(k,_) in SMALL.items() if k=='Bush'}
    stone=next(key for key,(family,_) in LARGE.items() if family=='Large light boulder')
    for z,x in np.argwhere(np.isin(blocks,[*plants,stone[0],0x4bd])).tolist():
        raw=int(blocks[z,x])
        width=2 if raw==stone[0] else 1
        if width==2:assert tuple(blocks[z:z+2,x:x+2].ravel())==stone
        cells=[[a,b] for b in range(z*2,(z+width)*2) for a in range(x*2,(x+width)*2) if t[b,a] in (2,0x50,0x55)]
        cells=sorted(cells)
        assert cells,(x,z)
        a,b=x*16,z*16
        if raw in plants:add('bush',a,b,16,a+8,b+10,cells)
        elif raw==0x4bd:add('gold',a,b,16,a+8,b+13,cells)
        else:add('boulder',a,b,32,a+16,b+19,cells)
    def post_pair(a,b):
        return (int(a),int(b)) in ((0x188,0x198),(0x18a,0x19a))
    posts=set()
    for z,x in np.ndindex((63,64)):
        if not post_pair(w[z,x],w[z+1,x]) or not (t[z,x]==t[z+1,x]==0x27):continue
        a,b=x*8,z*8
        posts.add((x,z))
        add('post',a,b,8,a+4,b+13,[[x,z],[x,z+1]])
    rails=[]
    for x,z in sorted(posts):
        if int(w[z,x+1])!=0x189 or int(w[z+1,x+1])!=0x199:continue
        if (x+2,z) not in posts:
            # The second visible rail disappears behind a tree crown; preserve
            # this boundary until its far-end post shape can be confirmed.
            continue
        for zz in (z,z+1):
            assert t[zz,x+1]==0x27
            m[zz,x+1]=7
        rails.append([[X+x*8+4,Z+z*8+13],[X+(x+2)*8+4,Z+z*8+13]])
    return {'screen':n,'props':records,'rails':rails}
