"""Register visible bark and foliage to the ROM atlas; do not infer hidden roots."""
from collections import Counter
from scipy.ndimage import binary_dilation
import numpy as np

def bark_pixels(q):
    r,g,b=np.moveaxis(q.astype(np.int16),-1,0)
    return (r>=82)&(r<200)&(r-g>=12)&(r-g<=32)&(g-b>=21)&(g-b<=59)

def trace_region(art, words, stamp, i, j, family):
    h,w=stamp.shape
    q=art[j*8:(j+h)*8,i*8:(i+w)*8]
    native=(words[j:j+h,i:i+w]==stamp)&(stamp!=(0x08aa&0xc3ff))
    verified=np.repeat(np.repeat(native,8,axis=0),8,axis=1)
    bark=bark_pixels(q)&verified
    # Include nearby visible ink only; green ground and adjacent sprite tiles are excluded.
    gray=np.all(q==[41,41,41],axis=2)
    solid=bark|(binary_dilation(bark,iterations=2)&gray&verified)
    # Row runs with sub-pixel/world exact extents. The relief has terrain-conforming bottoms.
    runs=[]
    for row in range(solid.shape[0]):
        starts=np.flatnonzero(np.diff(np.r_[False,solid[row],False]))
        for a,b in zip(starts[::2],starts[1::2]):runs.append([row,int(a),int(b)])
    r,g,b=np.moveaxis(q.astype(np.int16),-1,0)
    red=(r>g+27)&(r>b+17)
    green=(g>r+28)&(g<146)&(b>r)
    # Some full-size oaks share geometry but use the Sanctuary mahogany palette.
    leaf=verified & (red|green)
    leaf[int(h*8*.57):]=False
    reds,greens=np.count_nonzero(leaf&red),np.count_nonzero(leaf&green)
    if reds or greens:
        leaf&=red if reds>greens else green
    palette=[list(c) for c,n in Counter(map(tuple,q[leaf].tolist())).most_common(2)]
    if len(palette)<2:palette=[]
    if np.count_nonzero(bark)<30:
        # Another canopy often hides the entire trunk. Keep the crown samples,
        # and never present an inferred hidden outline as exact.
        return [[],palette,[],[]] if palette else None
    with_ink=np.argwhere(solid)
    upper=solid.any(axis=1).nonzero()[0]
    row_colors=np.median(q[bark],axis=0).astype(int).tolist()
    return [runs, palette, row_colors,
            [int(with_ink[:,1].min()),int(upper.min()),int(with_ink[:,1].max()+1),int(upper.max()+1)]]
