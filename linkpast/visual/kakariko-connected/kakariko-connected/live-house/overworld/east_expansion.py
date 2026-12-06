"""Two adjacent Light World screens, assembled from original registered terrain."""
import numpy as np

def compile_east_expansion(atlas, art, tiles, words, water):
    def take(screen):
        a=atlas['screens'][screen]
        assert a['id']==screen and a['owner']==screen
        i,j=a['x']//8,a['y']//8
        return i,j,tiles[j:j+64,i:i+64],words[j:j+64,i:i+64]
    i,j,k,w=take(29)
    # The Map8 plank track is dry, not river. Locate the repeated plank and
    # matching vertical end grain before fitting the wooden structure.
    planks=(w==0x13b)
    r,c=np.where(planks)
    assert (r.min(),r.max(),c.min(),c.max(),len(r))==(24,28,29,44,80)
    l,h,a,b=28,46,22,31
    assert (k[23:29,l:h]==0).all()
    assert (k[22,l:h]==2).all() and (k[29:31,l:h]==2).all()
    assert w[22,l]==0x100 and w[22,h-1]==0x4100 and w[29,l]==0x110
    palette=art[(j+24)*8:(j+29)*8,(i+29)*8:(i+45)*8]
    assert ((palette[:,:,0]>palette[:,:,1])&(palette[:,:,1]>palette[:,:,2])).mean()>.8
    # Extend the identical native water level underneath the deck only.
    western,eastern=33,41
    assert k[21,western]==8 and k[21,eastern-1]==8 and (k[35,western:eastern]==8).all()
    water_level=water[j+35,i+western:i+eastern]
    assert np.all(water_level==water[j+21,i+western]) and water_level[0]>0
    X=lambda u:(i+u)/2-32
    Z=lambda v:(j+v)/2-128
    bridge=dict(screen=29,x=[X(l),X(h)],z=[Z(a),Z(b)],
        rails=[[Z(22),Z(23)],[Z(29),Z(31)]],water=[X(western),X(eastern),float(water_level[0])*.02-1],
        banks=[X(l),X(h)],anchor=[X(l)-.8,Z(26)],
        railCells=[(j+v)*512+i+u for v in (22,29,30) for u in range(l,h)],
        channelCells=[(j+v)*512+i+u for v in range(a,b) for u in range(western,eastern)])
    i,j,k,w=take(37)
    # Every mound is the same six-by-six stone-and-dirt tile stamp. Include
    # the non-solid corners in the identity, but do not change collision.
    k0=k[8:14,16:22]
    w0=w[8:14,16:22]
    motifs=[];mound_cells=[]
    for v in range(59):
        for u in range(59):
            if not (np.array_equal(w[v:v+6,u:u+6],w0) and np.array_equal(k[v:v+6,u:u+6],k0)):continue
            motifs.append([X(u+3),Z(v+3),u*73+v*29])
            mound_cells.extend((j+v+int(dz))*512+i+u+int(dx) for dz,dx in np.argwhere(k0!=0))
    assert len(motifs)==19 and len(set(mound_cells))==19*32
    return dict(bridge=bridge,mounds=dict(screen=37,items=motifs,cells=mound_cells,anchor=[X(24),Z(16)]))
