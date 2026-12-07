"""Trace existing door artwork into padded, smoothly filtered local-space paint charts."""
import json,sys
from pathlib import Path
import numpy as np
from scipy.ndimage import distance_transform_edt,gaussian_filter
from PIL import Image,ImageDraw,ImageFilter

def atlas(m,S=512):
    p=np.asarray(m['p']).reshape(-1,3,3)
    n=np.asarray(m['n']).reshape(-1,3,3)[:,0]
    c=np.asarray(m['c']).reshape(-1,3,3)[:,0]
    frame=(0,m['frameWoodEnd']//9)
    front=(0,m['trimFaceEnd']//9//2)
    door=(m['movingStart']//9,m['panelWoodEnd']//9)
    x,y,z=p.transpose(2,0,1)
    elevation=((x+.92)/1.84,(1.67-y)/1.75)
    side=((z+.19)/.39,(1.67-y)/1.75)
    top=((x+.92)/1.84,(.20-z)/.39)
    charts=((front,elevation,z,2,1),(frame,side,x,0,1),
            (frame,side,-x,0,-1),(frame,top,y,1,1),(door,elevation,z,2,1))
    result=Image.new('RGB',(S*5,S))
    for tile,((lo,hi),(u,v),depth,axis,sign) in enumerate(charts):
        coords=np.stack((u,v),axis=-1)*(.96*S)+.02*S
        im=Image.new('RGBA',(S,S));d=ImageDraw.Draw(im)
        order=sorted((i for i in range(lo,hi) if n[i,axis]*sign>.16),key=lambda i:depth[i].mean())
        for i in order:
            d.polygon([tuple(pt) for pt in coords[i]],fill=(*np.rint(c[i]*255).astype(int),255))
        px=np.array(im);mask=px[:,:,3]==0
        ix=distance_transform_edt(mask,return_distances=False,return_indices=True)
        rgb=Image.fromarray(px[ix[0],ix[1],:3])
        # Round the stair steps without erasing the original dark heart,
        # alternating timber motif, or colored latch; broaden transition only.
        traced=np.asarray(rgb)
        rgb=rgb.filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.GaussianBlur(4.4))
        rgb=rgb.filter(ImageFilter.UnsharpMask(radius=5,percent=115,threshold=1))
        if tile==4:
            # Preserve an actual readable contour for the heart and latch.
            # Smooth the signed edge, not the iron color into the timber.
            dark=traced.max(axis=2)<80
            sd=gaussian_filter(distance_transform_edt(dark)-distance_transform_edt(~dark),2.9)
            w=np.clip((sd+1.2)/2.4,0,1)[...,None]
            nonmetal=distance_transform_edt(dark,return_distances=False,return_indices=True)
            clean=traced[nonmetal[0],nonmetal[1]]
            clean=np.asarray(Image.fromarray(clean).filter(ImageFilter.GaussianBlur(2.0)))
            near=np.clip((sd+12)/5,0,1)[...,None]
            fixed=(1-w)*clean+w*np.array([41,49,41])
            rgb=Image.fromarray(np.uint8(np.rint(fixed*near+np.asarray(rgb)*(1-near))))
        result.paste(rgb,(tile*S,0))
    return result

if __name__=='__main__':
    p=Path(sys.argv[1]);m=json.loads((p/'door-geometry.json').read_text())['trial']
    atlas(m).save(p/'door-wood-atlas.png',optimize=True)
