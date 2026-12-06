"""Fit Annex roofs from source silhouettes and keep appearance separate from region coordinates."""
from pathlib import Path
import json
import numpy as np
from PIL import Image
from scipy.ndimage import label, find_objects, gaussian_filter

def compile_annex(src, output):
    d=json.loads(Path(__file__).with_name('annex.json').read_text())
    def read(id): return np.asarray(Image.open(src/f'a{id}.png').convert('RGB')).astype(np.int16)
    def roofs(im):
        r,g,b=np.moveaxis(im,-1,0)
        marked=(r>95)&(r<185)&(g<95)&(np.abs(b-g)<4)&(r-g>35)
        ids,_=label(marked)
        boxes=[]
        for i,sl in enumerate(find_objects(ids)):
            if sl and sl[1].stop-sl[1].start>=80 and sl[0].stop-sl[0].start>=32 and (ids[sl]==i+1).sum()>180:
                boxes.append([sl[1].start/16,sl[0].start/16,sl[1].stop/16,sl[0].stop/16])
        outer=[]
        for q in sorted(boxes,key=lambda a:-(a[2]-a[0])*(a[3]-a[1])):
            if not any(a[0]<=q[0] and a[1]<=q[1] and q[2]<=a[2] and q[3]<=a[3] for a in outer):outer.append(q)
        return sorted(outer,key=lambda box:box[1])
    im=read(41)
    boxes=roofs(im);assert len(boxes)==3,boxes
    for b in d['buildings']:b['bbox']=boxes[b.pop('roofIndex')]
    d['mazeBuilding']['bbox']=roofs(read(40))[0]
    w,e=d['mazeBuilding']['bbox'],d['buildings'][-1]['bbox']
    assert w[2]==32 and e[0]==0 and w[1]==e[1] and w[3]==e[3],(w,e)
    r,g,b=np.moveaxis(im,-1,0)
    earth=(r>=107)&(g>=90)&(r-g>=6)&(r-g<57)&(b<107)&(r-b>34)
    rock=(r>=58)&(r<=125)&(g>=49)&(g<=103)&(r-g>11)&(r-b>22)
    leaf=(g>1.37*r)&(g>=78)&(g<=128)&(r<61)
    # Keep roof overhangs out of the ground classification entirely.
    for q in d['buildings']:
        x,z,u,v=q['bbox']
        earth[round(16*z):round(16*q['front']),round(16*x):round(16*u)]=False
        rock[round(16*z):round(16*q['front']),round(16*x):round(16*u)]=False
    def soft(a,s):return gaussian_filter(a.astype('float32'),s,mode='nearest')
    rgb=np.stack([soft(earth,5.4),soft(rock,4.4),soft(leaf,3.8)],axis=-1)
    Y,X=np.meshgrid(np.arange(512)/16,np.arange(512)/16,indexing='ij')
    # Preserve both threshold centerlines; the source maps are never warped to do it.
    n=np.clip((2.22-Y)/2.22,0,1)*np.clip(1-np.abs(X-23.5)/1.62,0,1)
    west=np.clip((1.95-X)/1.95,0,1)*np.clip(1-np.abs(Y-29.0)/1.48,0,1)
    rgb[...,0]=np.maximum(rgb[...,0],np.maximum(n,west)*.86);rgb[...,1]*=1-np.maximum(n,west)*.85
    Image.fromarray(np.uint8(np.clip(rgb*255,0,255))).resize((256,256),Image.Resampling.LANCZOS).save(output/'a41-material.png',optimize=True)
    d['posts']=[];d['rails']=[];d['shrubs']=[]
    for z in range(4*16,28*16,8):
        for x in range(0,512,8):
            cover=leaf[z:z+8,x:x+8].mean()
            if .58<cover<.94 and (x+z)%24==0:
                d['shrubs'].append([(x+4)/16,(z+4)/16])
    return json.dumps(d,separators=(',',':'))
