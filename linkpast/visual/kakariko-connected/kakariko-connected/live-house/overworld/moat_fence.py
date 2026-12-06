"""Find the Kakariko east-west wood-fence tiles on the two Castle moat banks."""
import numpy as np

POST={(0x188,0x198),(0x18a,0x19a)}
RAIL=(0x189,0x199)
PIVOT=(4,13)

def compile_moat_fence(words,tiles,atlas,read,bridge):
    source=np.array(read(40,words=True),dtype=np.uint16).reshape(64,64)&0x3ff
    # The tile pairs really are the Kakariko kit's known post and crossing rail.
    assert tuple(source[18:20,18]) in POST and tuple(source[18:20,19])==RAIL
    zbase=int((bridge['run'][0]+128)*2)
    zlimit=int((bridge['run'][1]+128)*2)
    start=atlas['screens'][35]['x']//8
    end=start+128
    assert atlas['screens'][35]['owner']==atlas['screens'][36]['owner']==27
    local=words&0x3ff
    chunks={str(id):dict(posts=[],rails=[]) for id in (35,36)}
    marks=[];hide=set()
    def slot(i,j):
        id=i//64+8*(j//64)
        assert id in (35,36)
        return chunks[str(id)],[i*8-(id%8)*512,j*8-(id//8)*512]
    for j in (zbase,zlimit):
        both=lambda i: tiles[j,i]==tiles[j+1,i]==0x27
        posts={i for i in range(start,end) if both(i) and tuple(local[j:j+2,i]) in POST}
        rails={i for i in range(start,end) if both(i) and tuple(local[j:j+2,i])==RAIL}
        for i in sorted(posts):
            module,q=slot(i,j);module['posts'].append(q)
            marks.append({'post':[i*8+PIVOT[0],j*8+PIVOT[1]]})
            hide.update([(i,j),(i,j+1)])
        for i in sorted(rails):
            l,r=i-1 in posts,i+1 in posts
            if not (l or r):continue
            module,q=slot(i,j)
            # If the endpoint is a bridge cheek or another material, show only
            # the exact native terminal span, never connect to a guessed post.
            left,right=q[0]-(8 if l else 4),q[0]+(8 if r else 4)
            module['rails'].append([[left,q[1]],[right,q[1]]])
            offset=i*8-q[0]
            marks.append({'rail':[[left+offset+PIVOT[0],j*8+PIVOT[1]],[right+offset+PIVOT[0],j*8+PIVOT[1]]],'terminal':not (l and r)})
            hide.update([(i,j),(i,j+1)])
    n=len([a for a in marks if 'post' in a]);m=len(marks)-n
    assert n>=80 and m>=80
    return dict(owner=27,kit='kakariko-wood-fence',banks=[zbase,zlimit],chunks=chunks,marks=marks,
                cells=sorted(j*512+i for i,j in hide),counts=[n,m])
