"""Apply the established Kakariko construction kit to registered map evidence."""
from pathlib import Path
import hashlib,json
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt,gaussian_filter

def bank_pass(world,base,old):
    manifest=json.loads((world/'kakariko-combined.json').read_text())
    atlas=Image.open(world/manifest['image']).convert('RGB')
    full=Image.open(world/'overworld-light.png').convert('RGB')
    crop={}
    for k in (18,26,34):
        r=next(r for r in manifest['screens'] if r['id']==k)
        x,z,w,h=r['rect']
        im=atlas.crop((x,z,x+w,z+h))
        assert hashlib.sha256(im.tobytes()).hexdigest()==manifest['checks'][str(k)],('Unregistered bank footprint',k)
        lx,lz=(k%8)*512,(k//8)*512
        assert im.tobytes()==full.crop((lx,lz,lx+512,lz+512)).tobytes(),('Whole-map placement drift',k)
        crop[k]=np.asarray(im,dtype=np.int16)
    # One continuous east bank stencil. Requiring ROM water + original rock ink
    # keeps ordinary grass, unrelated rocks/stumps, and openings out of the wall.
    pixels=np.concatenate([crop[k] for k in (18,26,34)],axis=0)
    water=np.concatenate([np.fromiter(map(int,old['bodies'][str(k)]),np.uint8).reshape(64,64) for k in (18,26,34)],axis=0)
    original=water!=0
    near=distance_transform_edt(~original)
    prox=np.repeat(np.repeat(near,8,axis=0),8,axis=1)
    r,g,b=np.moveaxis(pixels,-1,0)
    rock=(r>=73)&(r<=151)&(r-g>=16)&(g-b>=10)&(b<83)
    rock=rock&(prox>=.85)&(prox<=5.6)
    evidence=gaussian_filter(rock.astype(np.float32),2.65)
    # The ROM ladder is a discontinuity in the bank, not a wall module.
    evidence[93:145,175:210]=0
    # Skip native track rectangles, guarded even if a later map palette changes.
    protected=np.zeros_like(evidence,dtype=bool)
    for t in manifest['trails']:
        x,z=t['seam'];localx=int(round((x-32)*16));localz=int(round((z+64)*16))
        half=4*(t['window'][1]-t['window'][0])+3
        if t['d'] in 'ew':
            xmin,xmax,zmin,zmax=localx-28,localx+28,localz-half,localz+half
        else:
            xmin,xmax,zmin,zmax=localx-half,localx+half,localz-28,localz+28
        if xmax>0 and xmin<512 and zmax>0 and zmin<1536:
            protected[max(0,zmin):min(1536,zmax),max(0,xmin):min(512,xmax)]=True
    evidence[protected]=0
    assert not evidence[protected].any()
    for j,k in enumerate((18,26,34)):
        # Keep the existing soil/leaf material layers and place the authored
        # Kakariko rock skin only on approved bank ink.
        imin=world/f'a{k}-material.png'
        a=np.array(Image.open(imin).convert('RGB'))
        edge=Image.fromarray(np.uint8(np.clip(evidence[j*512:(j+1)*512]*255,0,255))).resize((256,256),Image.Resampling.BILINEAR)
        a[:,:,1]=np.array(edge) if k!=34 else np.maximum(a[:,:,1],np.asarray(edge))
        Image.fromarray(a).save(imin,optimize=True)
    # Use the painted wall coverage to steepen the existing support itself, not
    # create a second surface. Deck levels and fixed wet boundary corners stay put.
    sample=np.pad(gaussian_filter(evidence[:1024],11),((0,1),(0,1)),mode='edge')[::8,::8]
    h=np.asarray(old['heights'],dtype=float).reshape(129,65)*.001
    touched=np.zeros((129,65),np.uint8)
    for a in (0,1):
        for b in (0,1):np.maximum(touched[a:a+128,b:b+64],water[:128],out=touched[a:a+128,b:b+64])
    dist,idx=distance_transform_edt(touched==0,return_indices=True)
    key=touched[tuple(idx)]
    floor=np.asarray([0,*old['surfaces'][1:]])[key]-.26
    # The approved rocky belt has a squat shoulder and steep face, derived
    # from the village's near-vertical cliff, with a smooth grass return.
    blend=np.clip(sample*1.7,0,.87)
    span=np.choose(key,[2.0,1.06,1.06,1.74,1.45])
    t=np.clip((dist*.5-.06)/span,0,1);t=t*t*(3-2*t)
    bank=floor+(2.20513-floor)*t
    h+=(bank-h)*blend
    assert np.all(np.round(h[touched>0]*1000)==np.round(floor[touched>0]*1000))
    old['heights']=np.round(h*1000).astype(int).ravel().tolist()
    # Extract existing material rather than author an imitation.
    scene=json.JSONDecoder().raw_decode(base.split('const data=',1)[1])[0]
    bank=next(p for p in scene['parts'] if p[0]=='east bank vertical cliff')
    assert len(bank[2])>0
    old['style']={'bank':bank[3], 'shorePixels':[int(np.count_nonzero(evidence[j*512:(j+1)*512]>.32)) for j in range(3)]}
    assert all(v>200 for v in old['style']['shorePixels'])
    return old
