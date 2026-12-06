"""Read the original north-south Castle bridge as deck, parapets, and moat."""
import numpy as np

def compile_castle_bridge(art,tiles,material,atlas):
    # Anchor the search to the south bridge on the Castle owner's original map.
    native=next(s for s in atlas['screens'] if s['id']==27)
    i=(native['x']+512)//8
    row=(native['y']+800)//8
    assert tiles[row,i]==0
    lo=i
    while tiles[row,lo-1]==0:lo-=1
    hi=i+1
    while tiles[row,hi]==0:hi+=1
    assert hi-lo==12
    edges=[(lo-2,lo),(hi,hi+2)]
    def same(j):
        return (tiles[j,lo:hi]==0).all() and all((tiles[j,a:b]==2).all() and (material[j,a:b]==3).all() for a,b in edges)
    assert same(row)
    a,b=row,row+1
    while same(a-1):a-=1
    while same(b):b+=1
    assert (a,b)==(284,304)
    wet=[k for k in range(a,b) if tiles[k,lo-3]==8 and tiles[k,hi+2]==8]
    assert wet==list(range(293,300))
    # Confirm the two stone stripes and the differently colored center against actual pixels.
    for u,v in edges:
        q=art[a*8:b*8,u*8:v*8]
        rgb=np.any([np.all(q==c,axis=2) for c in [[165,156,123],[231,214,198],[123,115,90]]],axis=0)
        assert rgb.mean()>.51
    q=art[a*8:b*8,lo*8:hi*8]
    assert np.all(q==[123,189,148],axis=2).mean()>.47
    screens=sorted({j//64*8+k//64 for j in range(a,b) for k in range(lo-2,hi+2)})
    assert screens==[35,36] and all(atlas['screens'][s]['owner']==27 for s in screens)
    return dict(owner=27,screens=screens,axis='z',run=[a*.5-128,b*.5-128],deck=[lo*.5-32,hi*.5-32],
        rails=[[u*.5-32,v*.5-32] for u,v in edges],channel=[wet[0]*.5-128,(wet[-1]+1)*.5-128],
        capHeight=.46,blockLength=.5,deckDepth=.063)
