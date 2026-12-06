from pathlib import Path
import json
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

def make_smithy(src,out,evidence):
    d=json.loads(Path(__file__).with_name('smithy.json').read_text())
    e=evidence['34'];d['stairs']=[g['box'] for g in e['classes']['stairs']];d['ledgeBands']=e['classes']['ledgeSouth']
    d['deepWaterCells']=sum(g['cells'] for g in e['classes']['deepWater'])
    d['pits']=e['classes']['pit'];d.update(posts=[],rails=[],shrubs=[])
    assert d['stairs']==[[13.5,12,14.5,15]]
    assert d['cliff']['toe']==d['stairs'][0][3] and d['pits'][0]['box'][1]-d['cliff']['toe']==.5
    a=np.asarray(Image.open(src/'a34.png').convert('RGB')).astype(np.int16)
    r,g,b=np.moveaxis(a,-1,0)
    dirt=(r>=102)&(g>=89)&(r-g>=9)&(r-g<47)&(b<112)&(r-b>34)
    rock=(r>=62)&(r<=151)&(g>=49)&(g<=117)&(r-g>14)&(r-b>23)
    leaf=(g>1.37*r)&(g>=78)&(g<=128)&(r<61)
    x,z,u,v=d['shop']['bbox']
    dirt[int(z*16):int((v+1)*16),int(x*16):int(u*16)]=False
    rock[int(z*16):int((v+1)*16),int(x*16):int(u*16)]=False
    def soft(a,s):return gaussian_filter(a.astype('float32'),s,mode='nearest')
    rgb=np.stack([soft(dirt,4.8),soft(rock,4.7),soft(leaf,3.8)],axis=-1)
    # Smithy props now follow decoded unit stamps, not pigment sampling.
    # Collapse the projected face width out of the upper grouping, while
    # keeping the source position for comparison and native mask ownership.
    native=d['shop']
    shift=d['cliff']['toe']-d['cliff']['projectedCrest']
    assert shift==2.5
    d['upperProjection']={'shift':shift,'postCenter':d['cliff']['toe']-.22,
        'houseMask':[11,4.5,17,9],'benchMask':[16,9,18,10],
        'bushZone':[18,8,22,10.5]}
    d['sourceShop']=native
    L,T,R,B=native['bbox']
    d['shop']={**native,'bbox':[L,T+shift,R,B+shift],'front':native['front']+shift,
        'door':[native['door'][0],native['door'][1]+shift]}
    assert d['stairs'][0][1]-d['shop']['front']>=.40
    Image.fromarray(np.uint8(np.clip(rgb*255,0,255))).resize((256,256),Image.Resampling.LANCZOS).save(out/'a34-material.png',optimize=True)
    return json.dumps(d,separators=(',',':'))
