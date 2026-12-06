"""Generate material weights and native prop anchors; never modify source pixels or collision."""
from pathlib import Path
import json
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

def compile_map(folder, output):
    data=json.loads(Path(__file__).with_name('maze.json').read_text())
    image=np.asarray(Image.open(folder/'a40.png').convert('RGB'))
    rgb=image.astype(float)
    r,g,b=np.moveaxis(rgb,-1,0)
    # Separate broad ground families from ink, plants and architecture. Ink remains transparent
    # to the semantic masks, so black sprite outlines never become fake seams across the ground.
    soil=(r>=103)&(g>=90)&(r-g>=6)&(b<109)&(r-b>34)&(r-b>g-b+7)
    stone=(r>=65)&(r<=125)&(g>=50)&(g<=103)&(r-g>11)&(r-b>21)
    leaf=(g>1.37*r)&(g>=78)&(g<=128)&(r<61)
    def soft(a,s): return gaussian_filter(a.astype('float32'),s,mode='nearest')
    weights=np.stack([soft(soil,5.3),soft(stone,4.1),soft(leaf,4.0)],axis=-1)
    yy,xx=np.meshgrid(np.arange(512)/16,np.arange(512)/16,indexing='ij')
    # Keep the earth tread physically aligned with the wide V32 trail at its north connection.
    gate=np.clip(1-np.abs(xx-2.75)/1.65,0,1)*np.clip((1.6-yy)/1.35,0,1)
    weights[...,0]=np.maximum(weights[...,0],gate*.95)
    weights[...,1]*=1-gate*.8
    # Smoothing a material field is allowed; the raster and the collision grid are left untouched.
    output.mkdir(parents=True,exist_ok=True)
    Image.fromarray(np.uint8(np.clip(weights*255,0,255))).resize((256,256),Image.Resampling.LANCZOS).save(output/'a40-material.png',optimize=True)
    # Posts matched by a signature over the wood cap and shaded shaft. A literal stride of 16
    # on the source grid keeps anchor coordinates stable on repeat builds.
    signature=[(0,4),(1,3),(2,3),(3,4),(5,5),(5,8),(2,9),(4,11),(2,13),(5,12)]
    template=np.array([image[144+y,144+x] for x,y in signature])
    posts=[]
    for y in range(128,385,8):
        for x in range(128,512-8,8):
            q=np.array([image[y+j,x+i] for i,j in signature])
            if np.all(np.abs(q.astype(float)-template)<=8,axis=1).sum()>=9:
                posts.append([x,y])
    post_set={tuple(p) for p in posts}
    rails=[]
    for x,y in posts:
        for dx,dz in [(16,0),(0,16)]:
            if (x+dx,y+dz) not in post_set:continue
            if dx:
                strip=image[y+4:y+9,x+8:x+15].astype(float)
            else:
                strip=image[y+10:y+17,x+1:x+6].astype(float)
            rr,gg,bb=np.moveaxis(strip,-1,0)
            wood=(rr>68)&(rr>gg+9)&(rr>bb+32)
            if wood.mean()>.48:rails.append([[x,y],[x+dx,y+dz]])
    # Low bramble clusters are based on the original greens, away from the treeline.
    shrub=[]
    for z in range(8*16,385,8):
        for x in range(8*16,26*16,8):
            a=image[z:z+8,x:x+8].astype(int); R,G,B=np.moveaxis(a,-1,0)
            cover=((R<=49)&(G>=78)&(G<=128)&(B<61)&(G>1.7*R)).mean()
            if cover>.49:shrub.append([(x+4)/16,(z+4)/16])
    # Original stump sprites in this particular region (visual ground-contact anchors).
    data.update(posts=posts,rails=rails,shrubs=shrub,stumps=[[10.87,11.58],[5.89,19.95]])
    assert 50<len(posts)<180,(len(posts),len(rails))
    assert len(rails)>22,(len(posts),len(rails))
    return json.dumps(data,separators=(',',':'))
