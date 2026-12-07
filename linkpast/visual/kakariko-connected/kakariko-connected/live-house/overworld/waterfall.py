"""Survey the first staged Zora cascade from the registered 8px terrain grid."""
import numpy as np
from scipy.ndimage import label
def compile_waterfall(tiles,water,art):
    j=110
    hi=tiles[j,460:466]
    outlet=tiles[115,461:465]
    assert (hi==0x29).all() and (outlet==8).all()
    # Upper and lower surfaces already differ as disconnected native wet
    # components. The painted face itself is solid, not navigable water.
    wet=np.isin(tiles,[8,9,10]);comp,_=label(wet)
    top=comp[109,462];toe=comp[115,462]
    assert 0<top!=toe and toe>0 and not wet[111:115,461:465].any()
    iy,ix=np.where(comp==toe)
    assert len(iy)==84 and (min(iy),max(iy),min(ix),max(ix))==(115,129,454,473)
    assert (tiles[iy,ix]==8).all() and (water[iy,ix]==water[109,462]).all()
    # Blue cascading ribbons and a bright lip are present across the central
    # 8px cells. Use the actual atlas as a class confirmation, not a height map.
    px=art[111*8:116*8,461*8:465*8].astype(np.int16)
    blue=(px[:,:,2]>px[:,:,0]+24)&(px[:,:,2]>px[:,:,1])
    assert blue.mean()>.75
    upper=float(water[109,462])*.02-1
    # Levels below are authored metric reconstruction, not values read from ROM.
    toe_y=round(upper-.68,3)
    runs=[]
    for row in range(int(min(iy)),int(max(iy))+1):
        cols=sorted(int(k) for k in ix[iy==row]);start,last=cols[0],cols[0]
        for k in cols[1:]:
            if k==last+1:last=k
            else:runs.append([row,start,last+1]);start,last=k,k
        runs.append([row,start,last+1])
    return {'screens':[15,23], 'sourceCrest':[110,460,466], 'sourceToe':[115,461,465],
       'projection':[[110,460,466],[111,460,466],[112,461,465],[113,461,465],[114,461,465]],
       'lowerRuns':runs,'upperY':round(upper,3),'toeY':toe_y,'lowerY':round(toe_y-.12,3)}
