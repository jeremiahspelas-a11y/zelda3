"""Full overworld physical seams from original adjacent ROM behavior cells."""
from pathlib import Path
import json,sys
import numpy as np
from scipy.ndimage import label
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from elevation.decode import compiler

def build(source,rom,dist):
    read=compiler(source,rom)
    heights=None
    for name,side in [('light',0),('dark',64)]:
        grid=np.concatenate([np.concatenate([np.frombuffer(read(side+y*8+x),np.uint8).reshape(64,64) for x in range(8)],1) for y in range(8)],0)
        wet=np.isin(grid,[8,9])
        basins,num=label(wet)
        sizes=np.bincount(basins.ravel())
        mfile=dist/f'overworld-{name}.json'
        m=json.loads(mfile.read_text()); spans=[]; joins=[]
        for n in range(64):
            X,Z=(n%8)*64,(n//8)*64
            for d,n2 in [('e',n+1)]*(n%8<7)+[('s',n+8)]*(n//8<7):
                if d=='e':
                    a=basins[Z:Z+64,X+63];b=basins[Z:Z+64,X+64]
                else:
                    a=basins[Z+63,X:X+64];b=basins[Z+64,X:X+64]
                mask=np.where(a!=0,1,0)+np.where(b!=0,2,0)
                assert (a[mask==3]==b[mask==3]).all()
                counts=np.bincount(mask,minlength=4)
                joins.append([side+n,side+n2,*map(int,counts)])
                lo=0
                while lo<64:
                    code=int(mask[lo])
                    body=int(a[lo] or b[lo])
                    hi=lo+1
                    while hi<64 and mask[hi]==code and (a[hi] or b[hi])==body:hi+=1
                    if code:
                        x,z,u,v=((X+64,Z+lo,X+64,Z+hi) if d=='e' else (X+lo,Z+64,X+hi,Z+64))
                        spans.append([side+n,side+n2,x*8,z*8,u*8,v*8,code,body])
                    lo=hi
        assert len(joins)==112
        m['surfaceSeams']={'joins':joins,'spans':spans,
           'wetRegions':int(num),'bridgedSeams':sum(j[-1]>0 for j in joins)}
        mfile.write_text(json.dumps(m,separators=(',',':')))
        print(name,'matched seams:',len(joins),'water continues:',m['surfaceSeams']['bridgedSeams'],'connected wet regions:',num)
        if side: continue
        # Join levels are authored, not in the ROM. All vertices for a wet region
        # use its existing representative surface, irrespective of physical chunk.
        def anchor(n,i,j):
            return int(basins[n//8*64+j,n%8*64+i])
        anchor_map=[(anchor(18,23,24),1),(anchor(18,62,63),2),(anchor(26,1,25),3),(anchor(26,63,61),4)]
        assert all(a for a,b in anchor_map) and len(dict(anchor_map))==4,anchor_map
        body={};keys=dict(anchor_map)
        for n in [18,25,26,33,34]:
            z,x=divmod(n,8);q=basins[z*64:(z+1)*64,x*64:(x+1)*64]
            assert set(q.ravel())<={0,*keys},(n,np.unique(q),keys)
            body[n]=''.join(str(keys.get(k,0)) for k in q.ravel())
        assert '3' in body[25] and '3' in body[33] and set(body[34])=={'0','3','4'}
        heights={'bodies':body,'surfaces':[None,1.46,1.46,-2.375,-.2]}
    (Path(__file__).with_name('water-evidence.json')).write_text(json.dumps(heights,separators=(',',':')))

if __name__=='__main__':
    build(*[Path(x).resolve() for x in sys.argv[1:]])
