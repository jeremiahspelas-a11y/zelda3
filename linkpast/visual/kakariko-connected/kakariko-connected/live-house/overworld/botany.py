"""One-screen Castle annotation: read before choosing or creating any mesh."""
from collections import Counter
import numpy as np

KIT_STATUS={
 'bush':('Kakariko village bush','reuse exact village mesh, colour and shader at the marked base'),
 'boulder':('Castle pale rock','keep already fitted mesh'),
 'gold':('Castle gold marker','keep already fitted mesh; no interaction inferred'),
 'tree':('Kakariko oak','existing tree; canopy and ground anchor separate'),
 'post':('Kakariko wood fence','reuse same post mesh; prior Castle-only post is a variant'),
 'rail':('Kakariko wood fence','reuse same verified connector; no new links'),
 'flower':('Low meadow flower','new small non-colliding module; no exact authored mesh found'),
 'stone':('Castle masonry','protect native blocked/wall locations'),
 'terrace':('Castle raised deck','protect dry walking surface'),
 'water':('Moat water','protect separate water plane'),
 'hedge':('Castle pink hedge','keep existing native border'),
 'path':('Castle paved lane','no decoration may become collision')
}

def bush_study(art, courtyard):
    # A single original 16px Map16 bush. These annotated peaks identify four
    # leaf clusters; exact measured base/collision are independent of them.
    source=next(p for p in courtyard['props'] if p['kind']=='bush')
    x,z,size=source['atlas']
    palette=[[74,156,74],[41,41,41],[41,123,57]]
    rgb=art[z:z+size,x:x+size]
    inverse={tuple(c):str(i) for i,c in enumerate(palette)}
    assert size==16 and set(map(tuple,rgb.reshape(-1,3)))==set(inverse)
    rows=[''.join(inverse[tuple(c)] for c in row) for row in rgb]
    assert sum(c!='0' for row in rows for c in row)==210
    return dict(size=size,rows=rows,palette=palette,ground=0,baseY=source['foot'][1]-z,
                lobes=[[4.0,4.2],[11.6,4.2],[4.3,10],[11.2,10],[8,12.5]], atlas=source['atlas'])

def annotate_west_castle(atlas,art,tiles,words,material,courtyard,trees,wall):
    s=atlas['screens'][27];assert s['id']==27==s['owner']
    px,pz=s['x'],s['y'];i,j=px//8,pz//8
    cs=tiles[j:j+64,i:i+64];ws=words[j:j+64,i:i+64];mat=material[j:j+64,i:i+64]
    crop=art[pz:pz+512,px:px+512]
    notes=[]
    def base(role,where,note=''):
        asset,fit=KIT_STATUS[role]
        x,z=np.clip(np.floor(np.array(where)/8),0,63).astype(int)
        notes.append(dict(kind=role,at=where,native=int(cs[z,x]),asset=asset,placement=fit,note=note))
    flowers=[]
    for z,x in np.argwhere(ws==0x1db).tolist():
        proof=crop[z*8:(z+1)*8,x*8:(x+1)*8].astype(np.int16)
        assert int(cs[z,x])==0x48 and np.count_nonzero((proof[:,:,0]>157)&(proof[:,:,1]>204)&(proof[:,:,2]>155))>=2
        base('flower',[x*8+4,z*8+7],'Decorative; passable native ground, unlike a liftable bush.')
        flowers.append([s['x']+x*8+4,s['y']+z*8+7])
    assert len(flowers)==17
    for x,z,_,_,_,_,_ in trees.get('27',[]):
        base('tree',[(x+32)*16-px,(z+128)*16-pz])
    for a in courtyard['props']:
        x,z=a['foot'];base(a['kind'],[x-px,z-pz])
    for a,b in courtyard['rails']:
        x,z=a;y,w=b
        base('rail',[(x+y)/2-px,(z+w)/2-pz])
        notes[-1]['edge']=[[x-px,z-pz],[y-px,w-pz]]
    # Record larger surfaces separately as source-grid runs, not prop pivots.
    layers={}
    for tag,val in [('stone',3),('terrace',8),('hedge',6),('path',4),('water',None)]:
        m=(mat==val) if val is not None else np.isin(cs,[8,9,10])
        runs=[]
        for z,row in enumerate(m):
            cuts=np.flatnonzero(np.diff(np.r_[False,row,False]))
            runs.extend([[int(a)*8,z*8,(int(b)-int(a))*8,8] for a,b in zip(cuts[::2],cuts[1::2])])
        layers[tag]=runs
    return dict(screen=27,owner=27,notes=notes,layers=layers,counts=dict(Counter(a['kind'] for a in notes)),
        flowers=flowers,bushStudy=bush_study(art,courtyard),reuseFence=True,fenceAudit={
         'preferred':'kakariko-wood-fence','alreadyMatched':['Kakariko hill maze','Castle moat banks'],
         'thisPass':['Castle west courtyard'],
         'queued':['Baked Kakariko village fence posts and rails: audit by original footprint before replacement.',
                   'Other wooden fence runs: verify style one area at a time. Do not replace stone parapets or the iron grille.']})
