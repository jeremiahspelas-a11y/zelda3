"""Deproject the painted quarry wall from horizontal terrain, not from the source atlas."""
import json
from pathlib import Path
import numpy as np
from PIL import Image

MARK = '/* ROM quarry: lifted cliff face */'
SOURCE = 'overworld-light'
DERIVED = 'overworld-light-quarry-ground'

def turf_ceiling(source, rim):
    """Use exact wall stations. Never alter water-side pixels or other screens."""
    rgb=np.asarray(source.convert('RGB'))
    h,w=rgb.shape[:2]
    if (w,h)!=(4096,4096):
        raise ValueError('Expected the registered 4096 square ROM atlas')
    rows=np.asarray(rim)
    x0=int((rows[:,1].min()+32-1.1)*16)
    x1=int((rows[:,3].max()+32+2.8)*16)+1
    z0=int((rows[0,0]+128-2.8)*16)
    z1=int((rows[-1,0]+128+2.8)*16)+1
    x,z=np.meshgrid((np.arange(x0,x1)+.5)/16-32,
                    (np.arange(z0,z1)+.5)/16-128)
    west,east=[np.interp(z,rows[:,0],rows[:,idx]) for idx in (1,3)]
    dry=(z<rows[0,0])|(z>rows[-1,0])|(x<=west)|(x>=east)
    blend=np.zeros_like(x)
    # Measure to the actual segments in plan: the band continues around
    # diagonals and both tips rather than ending on a sprite scan line.
    for idx,width in [(1,.85),(3,2.45)]:
        distance=np.full_like(x,np.inf)
        for u,v in zip(rows,rows[1:]):
            dx,dz=v[idx]-u[idx],v[0]-u[0]
            a,b=x-u[idx],z-u[0]
            t=np.clip((a*dx+b*dz)/(dx*dx+dz*dz),0,1)
            distance=np.minimum(distance,(a-dx*t)**2+(b-dz*t)**2)
        weight=np.clip((width-np.sqrt(distance))/.65,0,1)
        blend=np.maximum(blend,weight*weight*(3-2*weight))
    pixels=rgb[z0:z1,x0:x1].astype(float)
    r,g,b=np.moveaxis(pixels,2,0)
    brown=(r>=65)&(r<=177)&(r-g>=10)&(g-b>=11)
    # The dark stroke bounding the face belongs to the lifted wall too.
    # Don't erase unrelated tree/fence silhouettes without adjacent dirt.
    nearby=np.zeros_like(brown)
    for i in (-1,0,1):
        for j in (-1,0,1):
            if i or j:
                nearby|=np.roll(np.roll(brown,i,axis=0),j,axis=1)
    outline=(r==g)&(g==b)&(r<=49)&nearby
    affected=(brown|outline)&dry&(blend>0)
    # Preserve sprite-era texture and tones: old highlights become
    # brighter grass, recesses become darker grass, not a solid band.
    t=np.clip((g-57)/66,0,1)
    grass=np.array([49,115,49])+t[:,:,None]*np.array([25,41,25])
    result=rgb.copy()
    result[z0:z1,x0:x1][affected]=np.rint(
        pixels+(grass-pixels)*blend[:,:,None])[affected].astype(np.uint8)
    return result

def apply(s, world: Path):
    start=s.index('const QUARRY_RENDER=')+len('const QUARRY_RENDER=')
    rim,_=json.JSONDecoder().raw_decode(s[start:])
    src=Image.open(world/f'{SOURCE}.png')
    changed=turf_ceiling(src,rim)
    b=np.asarray(src.convert('RGB'))
    ii,jj=np.where(np.any(b!=changed,axis=2))
    assert len(ii)>800 and min(jj)>=928 and max(jj)<1150, 'Quarry footprint mismatch'
    # Keep the original atlas and original minimap. Only the shader chooses
    # this display copy; explicit unmodified sprite view remains available.
    for suffix in ('','-overview'):
        out=world/f'{DERIVED}{suffix}.png'
        if suffix:
            small=Image.open(world/f'{SOURCE}{suffix}.png').convert('RGB')
            q=np.asarray(small).copy()
            # Exact original overview outside the edited tile footprints.
            w,h=small.size
            patch=np.asarray(Image.fromarray(changed).resize((w,h),Image.Resampling.BOX))
            y,x=(ii*h)//b.shape[0],(jj*w)//b.shape[1]
            q[y,x]=patch[y,x]
        else:
            q=changed
        img=Image.fromarray(q)
        if not out.exists() or not np.array_equal(np.asarray(Image.open(out).convert('RGB')),q):
            img.save(out,optimize=True)
    if MARK in s:
        return s
    old="const image=global?(gl.getParameter(gl.MAX_TEXTURE_SIZE)>=4096?'overworld-light.png':'overworld-light-overview.png'):ATLAS.image;"
    new=f"""{MARK}
  const base=overlayQuery==='1'?'{SOURCE}':'{DERIVED}';
  const image=global?base+(gl.getParameter(gl.MAX_TEXTURE_SIZE)>=4096?'.png':'-overview.png'):ATLAS.image;"""
    assert s.count(old)==1
    return s.replace(old,new,1)

if __name__=='__main__':
    import sys
    html=Path(sys.argv[1])
    was=html.read_text()
    after=apply(was,html.parent/'world')
    if after!=was:
        html.write_text(after)
