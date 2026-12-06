"""Castle East register. Detect exact native props first, then decide what to render."""
import numpy as np
from .botany import KIT_STATUS

def east_garden(atlas, read, tiles, words, material, trees, radial):
    s=atlas['screens'][28]
    assert (s['id'],s['owner'])==(28,27)
    px,pz=s['x'],s['y'];i,j=px//8,pz//8
    flags=tiles[j:j+64,i:i+64]
    block=np.asarray(read(28,blocks=True)).reshape(32,32)
    mat=material[j:j+64,i:i+64]
    notes=[]
    def marker(kind,u,v,asset=None,placement=None,note=''):
        asset0,place0=KIT_STATUS.get(kind,('Review marker','Leave unchanged until matched'))
        notes.append(dict(kind=kind,at=[u,v],native=int(flags[int(v//8),int(u//8)]),
                          asset=asset or asset0,placement=placement or place0,note=note))
    bushes=[];bush_cells=[]
    for z,x in np.argwhere(block==0x036).tolist():
        mask=np.s_[z*2:z*2+2,x*2:x*2+2]
        assert np.all(flags[mask]==0x50)
        assert not np.any(np.isin(mat[mask],[3,4,6,8])), (x,z)
        u,v=x*16+8,z*16+10
        marker('bush',u,v,note='All four original collision cells are retained; this pass adds the visual only.')
        bushes.append([px+u,pz+v])
        # Suppress the generic collision block, not the collision itself.
        bush_cells.extend((j+z*2+dv)*512+i+x*2+du for dv in range(2) for du in range(2))
    assert len(bushes)==66
    oak=[]
    # Exact same bark and palette footprint as the verified West source, not
    # just similar-looking art. The common asset keeps deterministic variants.
    sample=next(p for p in trees['27'] if p[0:2]==radial['placement'])
    for x,z,f,_,fit,X,Z in trees['28']:
        assert f=='oak' and fit==sample[4]
        base=[X+32,Z+61]
        u,v=base[0]-px,base[1]-pz
        assert (x,z)==(X/16-30,Z/16-125.25)
        marker('tree',u,v,'Castle shared oak','Exact West profile; seeded variation at the original root base',
               'Both source footprints match, including the three visible ground root groups. Rear roots are modeled.')
        oak.append(dict(screen=28,anchor=[x,z],base=base))
    assert len(oak)==2
    # Do not infer a new prop from visual resemblance. West flower stamp 0x1db
    # is absent. The shown cyan motifs and east boundary fence need their own pass.
    assert not np.any(words[j:j+64,i:i+64]==0x1db)
    for u,v,n in [(354,143,'Pale ground pattern'),(427,419,'East boundary fence'),(378,485,'East ground ornament')]:
        marker('review',u,v,n,note='Visual mark only; no new mesh or interaction in this pass.')
    layers={}
    for tag,val in [('stone',3),('terrace',8),('hedge',6),('path',4),('water',None)]:
        m=(mat==val) if val is not None else np.isin(flags,[8,9,10])
        layers[tag]=[[int(a)*8,z*8,(int(b)-int(a))*8,8]
                     for z,row in enumerate(m)
                     for cuts in [np.flatnonzero(np.diff(np.r_[False,row,False]))]
                     for a,b in zip(cuts[::2],cuts[1::2])]
    return dict(screen=28,owner=27,bushes=bushes,bushCells=bush_cells,oak=oak,notes=notes,layers=layers)
