"""Audit the Light World's native backgrounds without changing gameplay.

Only the compiler and rules are source; do not commit generated rows or artwork.
"""
from collections import Counter
import argparse,json,sys
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
import yaml
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'elevation'))
from decode import compiler

SMALL={
  0x036:('Bush',0x50),0x72a:('Dry bush',0x51),
  0x20f:('Light liftable rock',0x52),0x239:('Dark liftable rock',0x53),0x101:('Signpost',0x54),
}
LARGE={
  (0x36d,0x36e,0x374,0x375):('Large light boulder',0x55),
  (0x23b,0x23c,0x23d,0x23e):('Large dark boulder',0x56),
  (0x226,0x227,0x228,0x229):('Rock pile',0x57),
}
POST_POINTS=((0,4),(1,3),(2,3),(3,4),(5,5),(5,8),(2,9),(4,11),(2,13),(5,12))

def fence_audit(art,words,behavior):
    """Candidate posts/rails from original maze art + two matching native words."""
    a=np.asarray(art).astype(np.int16)
    y0,x0=2560+144,144
    coords=np.indices((511,512))*8
    Y,X=coords
    agree=np.zeros(X.shape,np.uint8)
    for dx,dz in POST_POINTS:
        agree+=np.all(np.abs(a[Y+dz,X+dx]-a[y0+dz,x0+dx])<=8,axis=2)
    matches=agree>=9
    k=words&0xc3ff
    upper=k[:-1];lower=k[1:]
    certified={(int(upper[y,x]),int(lower[y,x])) for y,x in np.argwhere(matches) if 336<=y<369 and 16<=x<63}
    anchor={(int(x)*8,int(y)*8) for y,x in np.argwhere(matches) if (int(upper[y,x]),int(lower[y,x])) in certified}
    rails=[]
    for x,y in sorted(anchor,key=lambda p:(p[1],p[0])):
        for axis,(dx,dz) in zip(('east','south'),((16,0),(0,16))):
            if (x+dx,y+dz) not in anchor:continue
            strip=a[y+4:y+9,x+8:x+15] if dx else a[y+10:y+17,x+1:x+6]
            r,g,b=np.moveaxis(strip,-1,0)
            if ((r>68)&(r>g+9)&(r>b+32)).mean()<=.48:continue
            # Compare to the original blocked cells, but never infer an absent rail
            # from collision. Keep route variants and gaps explicit.
            j=(y+6)//8 if dx else (y+13)//8
            i=(x+11)//8 if dx else (x+3)//8
            rails.append({'from':[x,y],'to':[x+dx,y+dz],'axis':axis,'collisionAtCenter':int(behavior[j,i])})
    return [{'px':[x,y],'groundPx':[x+4,y+13],
             'collision':behavior[y//8:y//8+2,x//8].tolist()} for x,y in sorted(anchor)],rails

def run(root,out):
    rom,=root.glob('.rom-verify.*/input/Zelda_Extracted_From_Upload.sfc')
    world=root/'kakariko-reference/private-site/dist/connected-village/world'
    atlas=json.loads((world/'overworld-light.json').read_text());art=Image.open(world/atlas['full']).convert('RGB')
    assert art.size==(4096,4096)
    source=root/'kak-source'
    read=compiler(source,rom)
    blocks=np.empty((256,256),np.uint16);behavior=np.empty((512,512),np.uint8);words=np.empty_like(behavior,dtype=np.uint16)
    for s in atlas['screens']:
        i=s['id'];y,x=divmod(i,8)
        assert (s['x'],s['y'])==(x*512,y*512)
        blocks[y*32:(y+1)*32,x*32:(x+1)*32]=np.array(read(i,blocks=True)).reshape(32,32)
        sl=np.s_[y*64:(y+1)*64,x*64:(x+1)*64]
        behavior[sl]=np.frombuffer(read(i),np.uint8).reshape(64,64)
        words[sl]=np.array(read(i,words=True)).reshape(64,64)
    assert behavior.tobytes()==(world/'light-field.bin').read_bytes()[:512*512]
    items=[];seen=np.zeros_like(behavior,bool)
    for key,(family,attr) in [*(( (v,),spec) for v,spec in SMALL.items()),*LARGE.items()]:
        width=1 if len(key)==1 else 2
        for z,x in np.argwhere(blocks==key[0]).tolist():
            if tuple(map(int,blocks[z:z+width,x:x+width].ravel()))!=key:continue
            sl=np.s_[z*2:(z+width)*2,x*2:(x+width)*2]
            assert np.all(behavior[sl]==attr) and not seen[sl].any(),(family,x,z)
            seen[sl]=True
            items.append(dict(family=family,screen=z//32*8+x//32,atlasRect=[x*16,z*16,width*16,width*16],
                nativeCellCenter=[x+width/2-32,z+width/2-128],nativeBehavior=attr))
    assert np.array_equal(seen,np.isin(behavior,np.arange(0x50,0x58)))
    assert len(items)==970 and len({tuple(i['atlasRect']) for i in items})==970
    posts,rails=fence_audit(art,words,behavior)
    assert len(posts)>=70 and len(rails)>=32, (len(posts),len(rails))
    ownerfiles=sorted(p for p in (source/'assets/overworld').glob('overworld-*.yaml') if int(p.stem.split('-')[-1])<64)
    owners=[yaml.safe_load(p.read_text()) for p in ownerfiles]
    summary=dict(Counter(v['family'] for v in items))
    out.mkdir(exist_ok=True,parents=True)
    (out/'audit.json').write_text(json.dumps(dict(counts=summary,items=items,knownPostKitCandidates=posts,knownRailCandidates=rails),separators=(',',':')))
    panel=Image.new('RGB',(720,600),(22,36,30));d=ImageDraw.Draw(panel)
    from PIL import ImageFont
    font=ImageFont.truetype('DejaVuSans.ttf',22);label=ImageFont.truetype('DejaVuSans.ttf',17)
    small=ImageFont.truetype('DejaVuSans.ttf',14)
    d.text((18,12),'Light World · original ROM objects',font=font,fill='#f8f0d6')
    d.text((18,44),'Verified against original tile behavior on all 64 screens.',font=small,fill='#d4e3cb')
    for n,(family,num) in enumerate(summary.items()):
        item=next(a for a in items if a['family']==family);x,z,w,h=item['atlasRect']
        X=20+n%3*230;Y=76+n//3*147
        panel.paste(art.crop((x,z,x+w,z+h)).resize((88,88),Image.Resampling.NEAREST),(X,Y))
        d.text((X,Y+91),family,fill='#f6ead0',font=label)
        d.text((X,Y+113),str(num)+' placements',fill='#b8ccaf',font=small)
    panel.paste(art.crop((136,2690,176,2728)).resize((88,88),Image.Resampling.NEAREST),(480,370))
    d.text((480,461),'Wood post and rail',fill='#f6ead0',font=label)
    d.text((480,483),'One confirmed visual style',fill='#b8ccaf',font=small)
    d.text((20,534),'Railings: posts and connectors must match separately.',font=label,fill='#f6ead0')
    d.text((20,562),f'{len(posts)} candidate posts · {len(rails)} visible connectors from one fence kit.',font=small,fill='#b8ccaf')
    panel.save(out/'light-world-props.png')
    print(json.dumps(dict(counts=summary,nativeObjects=len(items),postCandidates=len(posts),railCandidates=len(rails),
        ownerRegions=len(owners),nativeEntrances=sum(len(v['Entrances']) for v in owners),
        secretRecords=sum(len(v['Items']) for v in owners))))
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--root',type=Path,default=Path.cwd());p.add_argument('--out',type=Path,required=True)
    a=p.parse_args();run(a.root.resolve(),a.out)
