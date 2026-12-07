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
    # Reconstruct the crown as a low broad shell: use the source outline for
    # widths, a dark turn-under, and three leafy shoulders from the bright rings.
    span=lambda row: (int(np.where(leaf[row])[0][-1])-int(np.where(leaf[row])[0][0])+1)*.5
    bands=[]
    for row in (19,20,21):
        lane=np.all(q[row,:32]==greens[1],axis=1)
        edges=np.where(np.diff(np.r_[False,lane,False]))[0]
        assert len(edges)>=6
        bands.append(sorted([32-(a+b)/2 for a,b in zip(edges[::2],edges[1::2])],reverse=True)[:3])
    broad,mid,inner=np.median(np.array(bands),axis=0)
    layered=[[1.76,.5,.06,.80],[1.80,span(54)*.55,.05,.80],
             [1.89,span(51)*.92,.07,.78],[2.00,span(46),.10,.55],
             [2.15,span(40),.19,.36],[2.31,span(33),.34,.16],
             [2.49,span(27),.20,.08],[2.60,span(23),.07,0],
             [2.72,min(span(24),broad+5.7),.21,0],[2.83,broad+3.7,.56,0],
             [2.88,broad+2.0,.84,0],[2.94,broad+.9,.76,0],
             [2.98,broad-.2,.13,0],[3.09,broad-2.6,.10,0],
             [3.19,mid+4.3,.43,0],[3.23,mid+2.2,.90,0],
             [3.30,mid+1.1,.75,0],[3.33,mid-.2,.21,0],
             [3.44,mid-2.6,.18,0],[3.52,inner+3.1,.65,0],
             [3.56,inner+1.9,.88,0],[3.63,inner+.5,.70,0],
             [3.68,inner-.6,.22,0],[3.73,max(1.,inner-2.2),.24,0],[3.741,.32,.39,0]]
    assert all(0<r<=span(27)+.01 for _,r,_,_ in layered)
    assert all(layered[j][0]<layered[j+1][0] for j in range(len(layered)-1))
    # Measure all the contiguous dark rim directly adjoining the leafy mask.
    ink=np.all(q==[41,41,41],axis=2)
    full=[]
    for j in range(13,44):
        ix=np.where(leaf[j])[0]
        a,b=int(ix[0]),int(ix[-1])
        while a>0 and ink[j,a-1]:a-=1
        while b<63 and ink[j,b+1]:b+=1
        full.append(b-a+1)
    width=float(np.quantile(full,.75))
    # The silhouette includes the dark edge. The concave underside is an
    # authored interpretation; its order rises back from the rim to the dome.
    # Each ring is [world elevation, sprite-pixel radius, green band, dark edge].
    half=width*.5
    shell=[[2.77,.45,.07,.58],[2.76,4.6,.07,.63],[2.72,8.4,.11,.69],
           [2.61,13.9,.13,.63],[2.50,18.8,.12,.73],[2.38,22.7,.12,.80],
           [2.26,26.4,.09,.86],[2.14,half-1.4,.08,.88],[2.16,half-.35,.08,.85],
           [2.23,half,.13,.74],[2.36,half-.1,.19,.55],[2.52,half-.55,.18,.32],
           [2.67,half-1.45,.20,.10]]
    fitted=[[h+.025, min(half-.55,r),tone,rim] for h,r,tone,rim in layered if h>=2.72]
    shell.extend(fitted)
    assert shell[0][0]-shell[7][0]>.58
    placements=[dict(screen=27, anchor=[X,Z], base=[PX+cx,PZ+cz])
                for X,Z,f,_,k,PX,PZ in trees['27'] if f=='oak' and k==i]
    assert len(placements)==2
    # Only colors inside the registered root-and-trunk footprint count.
    bark_palette=sorted({tuple(map(int,q[j,u])) for u,j in seen
                         if (lambda r,g,b: r>g>b)(*q[j,u])})
    assert bark_palette==[(99,82,49),(140,115,66),(173,148,99)]
    return dict(screen=27,placement=[x,z],base=[px+cx,pz+cz],instances=placements,tips=[[u-cx,v-cz] for u,v in tips],
                bark=fit[2],barkPalette=bark_palette,leaf=greens,crown=crown,layeredCrown=layered,umbrellaCrown=shell,canopyWidthPx=width,groundRuns=[[j-cz,l-cx,r-cx] for j,l,r in fit[0]])
