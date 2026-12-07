"""Audit the deployed-shape atlas and ensure the geometry stays welded."""
import hashlib
import json
from pathlib import Path
import sys
import numpy as np
from PIL import Image

site=Path(sys.argv[1])
previous=Path(sys.argv[2]).read_text()
text=(site/'index.html').read_text()
def read(token,html=text):
    i=html.index(f'const {token}=')+len(token)+7
    return json.JSONDecoder().raw_decode(html[i:])[0]

assert read('data')==read('data',previous)
assert read('WIDE_LIGHT')==read('WIDE_LIGHT',previous)
assert read('HYDRO')==read('HYDRO',previous)
assert hashlib.sha256((site/'world/light-field.bin').read_bytes()).hexdigest()=='f99d4e1dff5994f4965d160ec84d2a4c9cbe4f4dfa80bf3d1c584e51f1380abd'
source=site/'world/overworld-light.png'
assert hashlib.sha256(source.read_bytes()).hexdigest()=='8499017cf6c664ac8f750fe2b15cd019b589d0883ab154f9dbd267e6f0e9d331'
parts={p[0]:p[1:] for p in read('data')['parts'] if p[0] in ['east bank vertical cliff','east lake']}
wall=np.asarray(parts['east bank vertical cliff'][0])
lake=np.asarray(parts['east lake'][0])
assert np.all(wall[::2,::2]==wall[1::2,::2])
assert set(map(tuple,wall[::2,::2]))==set(map(tuple,lake[:,::2]))
assert np.all(wall[1::2,1]<lake[0,1])
A=np.asarray(Image.open(source).convert('RGB'))
B=np.asarray(Image.open(site/'world/overworld-light-quarry-ground.png').convert('RGB'))
delta=np.any(A!=B,axis=2)
y,x=np.where(delta)
r=np.asarray(read('QUARRY_RENDER'))
z=(y+.5)/16-128
left,right=[np.interp(z,r[:,0],r[:,i]) for i in [1,3]]
x=(x+.5)/16-32
assert len(y)>800 and np.all((x<=left)|(x>=right)|(z<r[0,0])|(z>r[-1,0]))
d=np.full_like(x,np.inf)
for i in (1,3):
    for a,b in zip(r,r[1:]):
        dx,dz=b[i]-a[i],b[0]-a[0]
        u,v=x-a[i],z-a[0]
        t=np.clip((u*dx+v*dz)/(dx*dx+dz*dz),0,1)
        d=np.minimum(d,(u-t*dx)**2+(v-t*dz)**2)
assert np.max(d)<2.45**2
assert z.min()>r[0,0]-2.5 and z.max()<r[-1,0]+2.5
after=B[delta].astype(int)
before=A[delta].astype(int)
assert np.all((after[:,1]-after[:,0])>(before[:,1]-before[:,0]))
assert np.mean(after[:,1]>after[:,0])>.84
small=[np.asarray(Image.open(site/'world'/f'overworld-light{k}-overview.png').convert('RGB')) for k in ['', '-quarry-ground']]
assert 0<np.any(small[0]!=small[1],axis=2).sum()<len(y)
assert "overlayQuery==='1'?'overworld-light':'overworld-light-quarry-ground'" in text
print(f'{len(y)} projected dirt pixels lifted from the quarry; both cliff faces still meet the original water mesh.')
