"""Find reusable masonry by full native SNES tile stamp, then validate its footprint."""
from collections import Counter
import numpy as np

# screen, tile column, tile row, columns, rows. All counts are regression guards.
SAMPLES = {
    'pillar': (45,26,18,4,6,29),
    'mask': (38,12,6,4,4,13),
    'arch': (38,13,39,12,7,2),
    'grave': (20,8,20,4,4,14),
}

def compile_ornaments(art,tiles,words):
    records=[]
    owned=set()
    for family,(screen,x,z,width,depth,expected) in SAMPLES.items():
        u=screen%8*64+x
        v=screen//8*64+z
        stamp=words[v:v+depth,u:u+width]
        native=tiles[v:v+depth,u:u+width]
        assert stamp.shape==(depth,width)
        found=0
        for j,i in np.argwhere(words==stamp[0,0]):
            i,j=int(i),int(j)
            if not np.array_equal(stamp,words[j:j+depth,i:i+width]):
                continue
            hit=tiles[j:j+depth,i:i+width]
            assert np.array_equal(hit,native),(family,i,j,hit.tolist())
            found+=1
            region=j//64*8+i//64
            assert i//64==(i+width-1)//64 and j//64==(j+depth-1)//64
            if family=='arch':
                # Only the two physical piers may cover ROM obstacle proxies.
                # The center has native walkable and flower squares.
                required=hit[3:,[0,3,8,11]]
                assert np.isin(required,[1,2]).all() and np.isin(hit[:,4:8],[0,0x48]).all()
                footprint=(3,depth,(0,1,2,3,8,9,10,11))
                feet=[[i+2,j+5],[i+10,j+5]]
            elif family=='pillar':
                assert (hit[0]==0).all() and np.isin(hit[1:],[1,2]).all()
                footprint=(1,depth,range(width))
                feet=[[i+2,j+3.5]]
            elif family=='grave':
                # The last row is painted footpath/shadow, not a blocker.
                assert np.isin(hit[:2],[1,2]).all() and (hit[-1]==0).all()
                footprint=(0,3,range(width))
                feet=[[i+2,j+1.5]]
            else:
                assert (hit[-1]==2).all() and np.isin(hit[1:],[1,2]).all()
                footprint=(1,depth,range(width))
                feet=[[i+2,j+2.5]]
            for dz in range(footprint[0],footprint[1]):
                for dx in footprint[2]:
                    assert (j+dz)*512+i+dx not in owned
                    owned.add((j+dz)*512+i+dx)
            # Capture the local sprite stone palette, not a screen-wide average.
            px,pz=i*8,j*8
            crop=art[pz+8:pz+depth*8-3,px+4:px+width*8-4]
            stone=crop.reshape(-1,3)
            color_family=(stone[:,0]>=stone[:,1])&(stone[:,1]>88) if family=='grave' else (stone[:,1]>=stone[:,0])&(stone[:,1]>80)
            valid=stone[(stone[:,0]>=67)&color_family]
            assert len(valid)>24
            tone=np.rint(np.quantile(valid,.55,axis=0)).astype(int).tolist()
            # Only flatten an old sprite copy surrounded by the same dry,
            # uniform ground swatch. Leave flowers, shorelines, stairs and
            # heterogeneous stamp edges visible in the underlying reference.
            fill=None
            if family=='pillar' and i>0 and j>0 and j+depth<512 and i+width<512:
                rim=np.concatenate((art[pz-2:pz,px:px+width*8].reshape(-1,3),
                                    art[pz+depth*8:pz+depth*8+2,px:px+width*8].reshape(-1,3),
                                    art[pz:pz+depth*8,px-2:px].reshape(-1,3),
                                    art[pz:pz+depth*8,px+width*8:px+width*8+2].reshape(-1,3)))
                col,n=Counter(map(tuple,rim.tolist())).most_common(1)[0]
                dry=tiles[j-1:j+depth+1,i-1:i+width+1]
                if n/len(rim)>.58 and col[1]>=col[0]+16 and col[1]>=col[2]+12 and not np.isin(dry,[8,9,10,0x28,0x29,0x2a,0x2b,0x2c,0x2d,0x2e,0x2f]).any():
                    fill=list(col)
            records.append(dict(family=family,screen=region,rect=[px,pz,width*8,depth*8],
                                feet=[[x*8,z*8] for x,z in feet],tone=tone,fill=fill))
        assert found==expected,(family,found)
    return {'records':records,'cells':sorted(owned)}
