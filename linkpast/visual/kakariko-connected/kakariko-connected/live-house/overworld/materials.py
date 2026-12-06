"""Extract only demonstrable surface cues from the registered atlas."""
import numpy as np

def surfaces(art,tiles):
    r,g,b=np.moveaxis(art.astype(np.int16),-1,0)
    share=lambda m:m.reshape(512,8,512,8).mean(axis=(1,3))
    masks=np.zeros_like(tiles)
    wet=np.isin(tiles,[8,9,10])
    base=np.isin(tiles,[0,0x22,0x30,0x31,0x32,0x33,0x34,0x35,0x36,0x37])
    # Use high thresholds: dappled forest floor is not a trail and canopy is not ground.
    dirt=share((r>=107)&(g>=90)&(r-g>=10)&(r-g<=41)&(g>b+21)&(b<151))
    grass=share((g>r+28)&(g>b+26)&(g>=132)&(g<223))
    masks[base&(grass>.52)]=1
    masks[base&(dirt>.63)]=2
    castle=np.zeros_like(base);castle[192:320,192:320]=True
    wall_votes=np.zeros((4096,4096),bool)
    for color in ((255,255,247),(231,214,198),(165,156,123),(123,115,90),(57,49,41)):
        wall_votes|=np.all(art==color,axis=2)
    masks[castle & np.isin(tiles,[1,2,3]) & (share(wall_votes)>.39)]=3
    masonry=np.isin(art[:,:,0],(82,123,181))&(g>=132)&(g<=239)&(b>=115)&(b<=189)&(b>r)
    masks[castle&base&(share(masonry)>.60)]=4
    hedges=(r>130)&(r>g+27)&(r>b+9)&(b>=90)&(g>=77)
    masks[castle & np.isin(tiles,[1,2,3,0x27]) & (masks==0)&(share(hedges)>.62)]=6
    assert not np.any(masks[wet])
    return masks
