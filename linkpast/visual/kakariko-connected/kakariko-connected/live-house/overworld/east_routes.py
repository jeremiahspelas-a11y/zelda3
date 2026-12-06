"""Register additional Light World detail against original art and collision."""
import numpy as np
from scipy.ndimage import label

# Source windows are (screen, start post, end post, step). Diagonal and
# foreshortened runs use exact native post pairs, not a color heuristic.
RUNS=(
    (28,(55,8),(55,26),(0,2)), (28,(51,28),(51,62),(0,2)),
    (36,(51,0),(51,14),(0,2)), (36,(52,23),(48,27),(-2,2)),
    (29,(8,0),(8,6),(0,2)), (21,(8,58),(8,62),(0,2)),
    (44,(14,22),(14,26),(0,2)), (44,(14,26),(8,32),(-1,1)),
)
HORIZONTAL=(
    (20,54,58,68), # continues into South Bend
    (28,8,42,45),(28,8,53,55),(28,26,53,55),(28,28,49,53),
    (28,34,20,23),(28,40,49,51),
    (36,16,54,57),(36,22,54,57),
    (44,32,6,8),
)
def compile_east_routes(atlas,art,tiles,words,water,east,moat):
    legacy={20:20,21:21,28:27,29:29,36:27,44:44,45:45,46:46}
    assert all(atlas['screens'][i]['owner']==o for i,o in legacy.items())
    origin=lambda s:(s%8*64,s//8*64)
    def xy(s,x,z):
        a,b=origin(s)
        return (a+x,b+z)
    def sid(p):return p[0]//64+8*(p[1]//64)
    def slot(p):return '%s'%sid(p)
    def local(p,s):
        x,z=origin(int(s));return [(p[0]-x)*8,(p[1]-z)*8]
    def pair(p,kind):
        i,j=p
        return (int(words[j,i]),int(words[j+1,i])) in kind and tiles[j,i]==tiles[j+1,i]==0x27
    posts=set(); rails=set(); owned=set()
    postsig={(0x188,0x198),(0x18a,0x19a)}
    railsig={(0x189,0x199)}
    def connect(p,q):
        rails.add(tuple(sorted((p,q))))
    for s,a,b,d in RUNS:
        points=[xy(s,*a)]
        while points[-1]!=xy(s,*b):
            assert len(points)<64
            p=points[-1]; points.append((p[0]+d[0],p[1]+d[1]))
        assert all(pair(p,postsig) for p in points),(s,points)
        # Saddles between diagonal posts must still be original blockers.
        for p,q in zip(points,points[1:]):
            if p[0]!=q[0]:
                assert all(tiles[j,i]==0x27 for i,j in (p,q))
            connect(p,q)
        posts.update(points)
    connect(xy(28,51,62),xy(36,51,0))
    for s,z,a,b in HORIZONTAL:
        for u in range(a,b+1):
            p=xy(s,u,z)
            if pair(p,postsig): posts.add(p)
            if not pair(p,railsig):continue
            l,r=xy(s,u-1,z),xy(s,u+1,z)
            L,R=pair(l,postsig),pair(r,postsig)
            if not (L or R):continue
            lp=l if L else (p[0]-.5,p[1]); rp=r if R else (p[0]+.5,p[1])
            connect(lp,rp);owned.add(p)
            if L:posts.add(l)
            if R:posts.add(r)
    owned|=posts
    chunks={}
    def get(p):return chunks.setdefault(p,{'posts':[],'rails':[]})
    for p in sorted(posts):
        s=slot(p); get(s)['posts'].append(local(p,s))
    for p,q in sorted(rails):
        m=((p[0]+q[0])*.5,(p[1]+q[1])*.5)
        s=str(int(sid(m))); get(s)['rails'].append([local(p,s),local(q,s)])
    cells=sorted({(j+r)*512+i for i,j in owned for r in (0,1)}-set(moat['cells']))
    assert all(tiles[c//512,c%512]==0x27 for c in cells)

    # Pale rails and repeated mint cobbles: this is the north-south stone
    # crossing, not another copy of the timber bridge in the prior screen.
    x,z=origin(45); k=tiles[z:z+64,x:x+64]; w=words[z:z+64,x:x+64]
    assert (k[25:45,30:40]==0).all()
    assert (k[25:46,28:30]==2).all() and (k[25:46,40:42]==2).all()
    assert (w[26:43,28]==0x114).all() and (w[26:43,40]==0x114).all()
    assert (w[25:45,30]==0x11e).all()
    rgb=art[(z+25)*8:(z+45)*8,(x+30)*8:(x+40)*8]
    assert ((rgb[:,:,1]>rgb[:,:,0])&(rgb[:,:,1]>rgb[:,:,2])).mean()>.65
    band=water[z+33:z+40,x+np.array([27,42])]
    assert np.all(band==band[0,0]) and band[0,0]>0
    X=lambda i:(x+i)*.5-32
    Z=lambda j:(z+j)*.5-128
    stone=dict(screen=45,axis='z',run=[Z(25),Z(46)],deck=[X(30),X(40)],
               rails=[[X(28),X(30)],[X(40),X(42)]],channel=[Z(33),Z(42)],
               capHeight=.46,blockLength=.5,deckDepth=.087,lift=.31,anchor=[X(35),Z(43)],
               water=float(band[0,0])*.02-1,
               railCells=[(z+j)*512+x+i for j in range(25,46) for i in (28,29,40,41)],
               deckCells=[(z+j)*512+x+i for j in range(25,45) for i in range(30,40)],
               channelCells=[(z+j)*512+x+i for j in range(33,42) for i in range(28,42)
                             if j<40 or i<40])
    # Six masonry pillars are one repeated artwork stamp. Trace the base
    # from its exact blocked cells rather than the visible upper lip.
    stamp=w[18:24,26:30].copy()
    assert stamp.tolist()==[[0x17f,0x16f,0x416f,0x417f],[0x105,0x155,0x4155,0x4105],
                             [0x115,0x165,0x4165,0x4115],[0x125,0x175,0x4175,0x4125],
                             [0x116,0x117,0x4117,0x4116],[0x126,0x127,0x4127,0x4126]]
    pillars=[]
    pillar_cells=[]
    for v,u in np.argwhere(w==stamp[0,0]):
        u,v=int(u),int(v)
        if not np.array_equal(stamp,w[v:v+6,u:u+4]):continue
        assert (k[v,u:u+4]==0).all() and np.isin(k[v+1:v+6,u:u+4],[1,2]).all()
        pillars.append([X(u+2),Z(v+3.5)])
        pillar_cells.extend((z+v+j)*512+x+u+i for i in range(4) for j in range(1,6))
    assert len(pillars)==6 and len(set(pillar_cells))==120
    flowers={}
    for s,c in ((44,20),(45,17),(46,50)):
        i,j=origin(s)
        flower=(words[j:j+64,i:i+64]==0x1db)&(tiles[j:j+64,i:i+64]==0x48)
        assert int(flower.sum())==c
        flowers[str(s)]=[[8*(i+int(u))+4,8*(j+int(v))+4] for v,u in np.argwhere(flower)]
    # Join known passages under the bridges before deriving the water mask,
    # so a shared river gets one tint even where it crosses a chunk border.
    wet=np.isin(tiles,[8,9,10])
    wet.ravel()[east['bridge']['channelCells']]=True
    wet.ravel()[stone['channelCells']]=True
    components,_=label(wet)
    ids=np.unique(components.ravel()[east['bridge']['channelCells']+stone['channelCells']])
    assert len(ids)==2 and np.all(ids>0)
    chosen=np.isin(components,ids)
    water_runs=[]
    for j,row in enumerate(chosen):
        cuts=np.flatnonzero(np.diff(np.r_[False,row,False]))
        water_runs.extend([j,int(a),int(b)] for a,b in zip(cuts[::2],cuts[1::2]))
    return dict(fences=dict(chunks=chunks,cells=cells,counts=[len(posts),len(rails)]),
                stone=stone,pillars=dict(screen=45,items=pillars,cells=pillar_cells),flowers=flowers,waterRuns=water_runs)
