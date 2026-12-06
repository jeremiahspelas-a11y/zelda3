"""Measured front profile of one Castle West oak; inferred elevations kept separate."""
import numpy as np

def radial_oak_profile(art, trees, footprints):
    x, z, family, variant, i, px, pz = trees['27'][0]
    assert (x,z,family)==(87,-10.25,'oak')
    fit=footprints[i]
    # Coordinates read in the one native tree stamp. Each front tip must belong
    # to the existing registered bark mask, not a canopy edge or adjacent tile.
    cx, cz=32,61
    seen={(x,j) for j,l,r in fit[0] for x in range(l,r)}
    tips=[(10,70),(32,79),(53,70)]
    assert all(t in seen for t in tips)
    q=art[pz:pz+80,px:px+64]
    greens=[[41,90,49],[41,107,66]]
    leaf=np.any(np.stack([np.all(q==tone,axis=2) for tone in greens]),axis=0)
    # The overhead sprite gives outline radii, not vertical sections. Assign
    # a reviewed height to each source row; the camera pass will calibrate this fit.
    samples=[(50,1.83,.28),(45,2.02,.52),(39,2.28,.34),(34,2.51,.54),(28,2.77,.27),
             (22,3.01,.51),(16,3.25,.42),(11,3.47,.53),(6,3.64,.51),(3,3.75,.60)]
    crown=[[1.69,2,.27]]
    for row,h,tone in samples:
        xs=np.where(leaf[row])[0]
        assert len(xs)>0,(row,px,pz)
        crown.append([h,(int(xs[-1])-int(xs[0])+1)*.5,tone])
    crown.append([3.80,.3,.64])
    return dict(screen=27,placement=[x,z],base=[px+cx,pz+cz],tips=[[u-cx,v-cz] for u,v in tips],
                bark=fit[2],leaf=greens,crown=crown)
