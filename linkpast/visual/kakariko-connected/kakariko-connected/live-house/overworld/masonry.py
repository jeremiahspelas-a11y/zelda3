"""Fit visible Hyrule Castle architecture to sprite source and native wall behavior."""
import numpy as np
import yaml

def compile_masonry(art,tiles,material,atlas,source):
    region=[s['id'] for s in atlas['screens'] if s['owner']==27]
    assert region==[27,28,35,36]
    u,v=atlas['screens'][27]['x'],atlas['screens'][27]['y']
    shade=art[v:v+1024,u:u+1024]
    # The red grille bounds are from the original sprite palette, not a centered guess.
    gate=np.all(shade[592:688,448:576]==[140,57,57],axis=2)
    y,x=np.nonzero(gate)
    assert 376<=len(x)<=450
    lo,hi=int(x.min())+448,int(x.max())+449
    front=int(y.max())+593
    x0,x1=64+lo/16,64+hi/16
    z=-32+front/16
    # Confirm the original static gate blocks the center while its approach is open.
    i,j=int((96+32)*2),int((z+128)*2)
    assert tiles[j,i] in (1,2,0x43) and tiles[j+2,i] in (0,0x48)
    doors=yaml.safe_load((source/'assets/overworld/overworld-27.yaml').read_text())['Entrances']
    main,=[d for d in doors if d['entrance_id']==4]
    assert [main['x'],main['y']]==[31,15]
    # The original lower threshold is NOT the raised teal walkway.
    lowerX=96;lowerZ=-14.95
    assert material[int((lowerZ+128)*2),int((lowerX+32)*2)]!=8
    corbels=[]
    for x in (376,440,584,648):
        crop=shade[224:288,x-11:x+12].astype(int)
        R,G,B=np.moveaxis(crop,-1,0)
        assert np.count_nonzero((G>R+30)&(G>B+30)&(R<110))==110
        i0=(u+x)//8
        assert all(tiles[j0,i0] in (1,2) for j0 in range((v+224)//8,(v+288)//8))
        corbels.append([64+x/16,-32+279/16])
    return dict(corbels=corbels,owner=27,screens=region,gate=dict(x0=x0,x1=x1,x=(x0+x1)/2,z=z),
                lower=dict(id=4,x=lowerX,z=lowerZ))
