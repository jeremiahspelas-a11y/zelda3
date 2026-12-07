"""Recover the structures' ground contact from the lower edge, not sprite tops."""
import numpy as np


def compile_castle_footprints(art, atlas, masonry, terrace, east, radial, bridge):
    origin=atlas['screens'][27]
    u,v=origin['x'],origin['y']
    pixels=art[v:v+1024,u:u+1024]
    to_world=lambda x,z: [64+x/16,-32+z/16]
    outline=(57,49,41)
    plinths=[]
    for x in (376,440,584,648):
        row=287
        on=np.all(pixels[row,x-19:x+20]==outline,axis=1)
        strip=np.flatnonzero(on)+x-19
        assert strip.tolist()==list(range(x-16,x+16))
        assert not np.any(np.all(pixels[row+1,x-8:x+8]==outline,axis=1))
        front=to_world(x,row+1)
        center=[front[0],front[1]-.53]  # same 3D ellipse, front now meets the toe
        plinths.append({'front':front,'width':len(strip)/16,'axis':center,'row':row+1})
    cobalt=(33,107,123)
    upper=[]
    for door, px in zip(terrace['landings'],(304,720,512)):
        x,z=door['foot']
        j=8*int(np.ceil((z+32-.75)*2))
        assert tuple(pixels[j,px])==cobalt and tuple(pixels[j-1,px])!=cobalt
        a,b=px,px
        while tuple(pixels[j,a-1])==cobalt:a-=1
        while tuple(pixels[j,b])==cobalt:b+=1
        assert b-a==48 and (a+b)/2==px
        upper.append({'id':door['id'],'front':to_world((a+b)/2,j),'mouth':[a,b,j]})
    posts=east['fence']['nativeFeet']
    assert len(posts)==5 and len({z for _,z in posts})==1
    oaks=[]
    for inst in radial['instances']:
        a,b=inst['base']
        foot=[a/16-32,b/16-128]
        assert foot[0]==inst['anchor'][0] and foot[1]-inst['anchor'][1]==17/16
        oaks.append(foot)
    assert masonry['lower']['foot']==-13 and bridge['screens']==[35,36]
    assert masonry['screens']==[27,28,35,36]
    # Found wall-to-ground contacts on both sides of the west/east raised
    # walks. The 8 px dark base course, unlike the 24 px projected top,
    # is the cross-section to use for physical wall thickness.
    wall_sections=[]
    left=((192,1),(272,-1))
    for j in (192,336,512):
        for bound,direction in left:
            for flip in (False,True):
                x=1024-bound if flip else bound
                dx=-direction if flip else direction
                first=x if dx>0 else x-1
                c=[tuple(pixels[j,first+n*dx]) for n in range(8)]
                assert c[0]==outline and all(t in ((57,49,41),(123,115,90),(165,156,123)) for t in c)
                assert tuple(pixels[j,first-dx]) not in c
                wall_sections.append([*to_world(x,j),dx])
    return {'wallOutline':{'measured':wall_sections,'widthPixels':8,'thickness':.5},'screens':masonry['screens'],'origin':[64,-32],'plinths':plinths,'upper':upper,
            'frontStairs':{'center':masonry['lower']['x'],'toe':masonry['lower']['foot']},
            'fenceFeet':[[96+x/16,-32+z/16] for x,z in posts],
            'oakFeet':oaks,'bridge':bridge['deck']}
