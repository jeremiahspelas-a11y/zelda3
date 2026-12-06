"""One connected native Castle terrace; scope by ROM ownership, not render seams."""
import numpy as np
from scipy.ndimage import label
import yaml

def compile_terrace(art,tiles,material,atlas,source):
    owner=27
    screens=[s['id'] for s in atlas['screens'] if s['owner']==owner]
    assert screens==[27,28,35,36]
    ij=27%8*64,27//8*64
    i,j=ij
    q=art[j*8:j*8+1024,i*8:i*8+1024]
    characteristic=np.all(q==[33,107,123],axis=2)
    fraction=characteristic.reshape(128,8,128,8).mean((1,3))
    parts,n=label(fraction>.42)
    a=np.bincount(parts.ravel());a[0]=0
    mask=parts==np.argmax(a)
    tiles_view=tiles[j:j+128,i:i+128];material_view=material[j:j+128,i:i+128]
    # The isolated same-color patch at the *lower* main door must not rise.
    assert mask.sum()==1236 and (material_view[mask]==0).all() and (tiles_view[mask]==0).all()
    assert not mask[35,63]
    def read(group,k):return yaml.safe_load((source/'assets'/group/f'{group}-{k}.yaml').read_text())
    outdoor=read('overworld',owner);landings=[]
    for entry,room in ((3,96),(5,98),(36,224)):
        door,=[a for a in outdoor['Entrances'] if a['entrance_id']==entry]
        native,=[a for a in read('dungeon',room)['Entrances'] if a['entrance_index']==entry]
        x=door['x']*2+1;z=door['y']*2
        candidates=[v for v in range(z,z+11) if mask[v,x]]
        assert candidates,door
        foot=[(i+x+.5)/2-32,(j+candidates[0]+1.4)/2-128]
        landings.append(dict(id=entry,room=room,label=native['name'],foot=foot))
    assert np.count_nonzero(mask[63,:64]&mask[64,:64])>=2
    assert np.count_nonzero(mask[63,64:]&mask[64,64:])>=2
    assert np.count_nonzero(mask[:,63]&mask[:,64])>=4
    material_view[mask]=8
    return dict(owner=owner,screens=screens,landings=landings,cells=int(mask.sum()),height=1.92)
