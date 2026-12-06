"""Advance the registered region using existing RGB crops and independent ROM behaviors."""
from pathlib import Path
import hashlib, json, sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, distance_transform_edt

CHUNKS={18:'Northern Pond',26:'West Woods'}
PAIRS=[(17,18,'e'),(18,26,'s')]
BLOCKED={1,2,3,8,9,11,0x20,0x26,0x27,0x43,0x46,*range(16,20),*range(24,28),*range(40,48),*range(80,96),*range(176,190)}

def extract(source,rom,out):
    sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
    from elevation.decode import compiler
    reader=compiler(source,rom)
    full=json.loads((out/'overworld-light.json').read_text())
    regional=json.loads((out/'kakariko-combined.json').read_text())
    grids={i:reader(i) for i in [17,*CHUNKS]}
    areas={}; trails=[]; routes=[]
    for id,name in CHUNKS.items():
        tile=next(t for t in regional['screens'] if t['id']==id)
        areas[str(id)]={'id':id,'name':name,'origin':tile['origin'],'image':f'a{id}.png','grid':grids[id].hex()}
    for a,b,d in PAIRS:
        runs=[]
        for A,B,x,y,u,v,_ in full['edges']:
            if (a,b)!=(A,B):continue
            row=full['screens'][a]
            lo,hi=[(k-row['y' if d=='e' else 'x'])//8 for k in ((y,v) if d=='e' else (x,u))]
            for k in range(lo,hi):
                for depth in range(3):
                    i,j=(k*64+63-depth,k*64+depth) if d=='e' else ((63-depth)*64+k,depth*64+k)
                    assert grids[a][i] not in BLOCKED and grids[b][j] not in BLOCKED, (a,b,k,depth)
            runs.append([lo,hi])
            trails.append(dict(id=f'{a}-{b}-{len(runs)-1}',a=a,b=b,d=d,window=[lo,hi],seam=[(x+u)/32-32,(y+v)/32-128]))
        assert runs,(a,b)
        routes.append([a,b,d,runs])
    def walk(id,start):
        q=[start]; seen=set(q)
        assert grids[id][start[1]*64+start[0]] not in BLOCKED
        for x,y in q:
            for i,j in [(x+1,y),(x-1,y),(x,y+1),(x,y-1)]:
                if 0<=i<64 and 0<=j<64 and (i,j) not in seen and grids[id][j*64+i] not in BLOCKED:
                    q.append((i,j));seen.add((i,j))
        return seen
    old=walk(17,(40,60));pond=walk(18,(1,15));woods=walk(26,(21,1))
    for a,b,d,runs in routes:
        for lo,hi in runs:
            k=(lo+hi)//2
            if d=='e': assert (62,k) in old and (1,k) in pond
            else: assert (k,62) in pond and (k,1) in woods
    return dict(areas=areas,routes=routes,trails=trails,reachableCells={'17':len(old),'18':len(pond),'26':len(woods)})

def install_source(out, evidence):
    """Build terrain from the atlas crops, not a separately aligned image."""
    mfile=out/'kakariko-combined.json';world=out/'overworld-light.json'
    region=json.loads(mfile.read_text());full=json.loads(world.read_text())
    atlas=Image.open(out/region['image']).convert('RGB')
    config={}
    grids={i:np.frombuffer(bytes.fromhex(evidence['areas'][str(i)]['grid']),dtype=np.uint8).reshape(64,64) for i in CHUNKS}
    wet=np.vstack([grids[i]==8 for i in CHUNKS])
    # One 64×128 field. Smoothed at corners with the same equation on both sides.
    # Native water is a footprint, not a height value; this is an inferred basin.
    field=distance_transform_edt(~wet)*.5
    depths=(2.20513-1.43*np.clip(1-field/1.18,0,1))
    for i in CHUNKS:
        s=next(s for s in region['screens'] if s['id']==i)
        x,y,w,h=s['rect'];im=atlas.crop((x,y,x+w,y+h));s.update(status='playable',name=CHUNKS[i])
        assert hashlib.sha256(im.tobytes()).hexdigest()==region['checks'][str(i)]
        full['screens'][i].update(playable=True,name=CHUNKS[i])
        im.save(out/f'a{i}.png',optimize=True)
        R,G,B=np.moveaxis(np.asarray(im).astype(np.int16),-1,0)
        soil=(R==140)&(G==123)&(B==74)
        rock=(R>72)&(R<150)&(R-G>17)&(G-B>10)
        green=(G>R+32)&(G>B+26)&(R<65)
        support=np.repeat(np.repeat(np.clip(1.-field[(i==26)*64:(i==26)*64+64]/2.4,0,1),8,0),8,1)
        tidy=lambda q,n:gaussian_filter(q.astype('float32'),n,mode='nearest')
        mask=np.stack([tidy(soil& (support<.42),4.1),tidy(rock*support,4.8),tidy(green,5.0)],axis=-1)
        Image.fromarray(np.uint8(np.clip(mask*255,0,255))).resize((256,256),Image.Resampling.LANCZOS).save(out/f'a{i}-material.png',optimize=True)
        # Original shrub pixels, distinct from tree silhouettes. Filter to
        # compact foliage clusters and place only on native blocking ground.
        shrubs=[]
        for j in range(2,62,2):
            for k in range(2,62,2):
                if grids[i][j,k] not in (0x50,0x52,0x54) or green[j*8:j*8+8,k*8:k*8+8].mean()<.32:continue
                if not any((u-k/2)**2+(v-j/2)**2<.62**2 for u,v in shrubs):shrubs.append([k/2+.25,j/2+.25])
        config[str(i)]={'posts':[],'rails':[],'terraces':[],'shrubs':shrubs,'stumps':[] if i==18 else [[19,11.26],[14,23.11],[5,27.11],[26,27.11]]}
    existing=[t for t in region['trails'] if t['id'] not in {u['id'] for u in evidence['trails']}]
    region['trails']=existing+evidence['trails']
    for p,v in [(mfile,region),(world,full)]:p.write_text(json.dumps(v,separators=(',',':')))
    return dict(kit=config,h=np.round(depths*1000).astype(int).ravel().tolist())

if __name__=='__main__':
    source,rom,world=map(lambda s:Path(s).resolve(),sys.argv[1:])
    data=extract(source,rom,world)
    Path(__file__).with_name('east-evidence.json').write_text(json.dumps(data,separators=(',',':')))
    print([(t['id'],t['seam'],t['window']) for t in data['trails']],data['reachableCells'])
