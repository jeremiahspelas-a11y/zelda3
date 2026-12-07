"""Sprite and native collision registration for Hyrule Castle's east cellar entry."""
import numpy as np
import yaml


def compile_east_pocket(read, source, art):
    area, screen = 27, 28
    # 16 px blocks at the pocket, adjacent bushes and its partially occluded fence.
    blocks = np.asarray(read(screen, blocks=True)).reshape(32,32)
    assert blocks[12:15,12:14].tolist() == [[0x4e0,0x4e1],[0x4e3,0x4e4],[0x4e7,0x4e8]]
    assert blocks[17,10:15].tolist() == [0x334,0x10b,0x36,0x36,0x334]
    flags = np.asarray(read(screen)).reshape(64,64)
    assert flags[24:30,24:28].tolist() == [[2,2,2,2],[1,1,1,1],[1,1,1,1],
                                          [2,0,0,2],[2,0,0,2],[2,0,0,2]]
    assert flags[34:36,20:30].tolist() == [[0x27,0x27,0x27,0x27,
                                          0x50,0x50,0x50,0x50,0x27,0x27]]*2
    # At the grounded timber row, the two rails actually abut these masonry toes.
    # Extend both timber ends 1/32 unit into the real walls to avoid daylight.
    assert flags[34:36,18:20].tolist() == [[2,0x48]]*2
    assert flags[34:36,30].tolist() == [2,2]
    # At each same-sized stake stamp, read the lowest visible wood. The
    # row immediately below is the black outline, not another wood course.
    woods=np.array(((99,82,49),(140,115,74),(165,140,99)),np.uint8)
    original=(160,168,184,224,232)
    screen_x,screen_z=256*8,192*8
    feet=[]
    for u in original:
        crop=art[screen_z+272:screen_z+288,screen_x+u:screen_x+u+8]
        found=np.any(np.all(crop[:,:,None,:]==woods[None,None,:,:],axis=3),axis=2)
        ys,xs=np.nonzero(found)
        last=int(ys.max())
        wood_width=xs[ys==last]
        assert last==13 and wood_width.tolist()==[2,3,4,5]
        assert np.all(crop[last+1,wood_width]==[41,41,41])
        feet.append([u+(wood_width[0]+wood_width[-1]+1)/2,272+last+.5])
    assert all(v==285.5 for u,v in feet)
    foot_z=feet[0][1]-13  # inverse of the common kit's pivot offset
    wallEnds=(147.5,236.5)
    posts=(151.2,160,168,184,194,215,224,232)
    groups=((wallEnds[0],*posts[:5]),(*posts[5:],wallEnds[1]))
    spans=[[[u,foot_z],[v,foot_z]] for group in groups for u,v in zip(group,group[1:])]
    base=source/'assets'
    overworld=yaml.safe_load((base/'overworld'/f'overworld-{area}.yaml').read_text())
    outside, = (e for e in overworld['Entrances'] if e['entrance_id']==50)
    assert (outside['x'],outside['y']) == (44,13)
    exit, = (e for e in overworld['Exits'] if e['index']==51)
    assert exit['room']==85
    dungeon=yaml.safe_load((base/'dungeon'/'dungeon-85.yaml').read_text())
    endpoint, = (e for e in dungeon['Entrances'] if e['entrance_index']==50)
    assert endpoint['floor']==-1 and endpoint['name']=='Hyrule Castle Secret Cellar'
    assert any(e['entrance_index']==125 for e in dungeon['Entrances'])
    # Coordinates for the visible rectangle (not the warped sprite apex).
    # The foreground bushes keep their exact footprint/collision. New timber
    # follows the measured grounding, stopping at the native trimmed route.
    # Its terminal posts include two flanking the bush break and two by the masonry.
    return dict(screen=screen, area=area, x=[108,110], z=[-20,-17],
                floorX=[108.5,109.5], lip=-17, back=-18.5, treadCount=6,
                entrance=dict(id=50,room=85,floor=-1,x=109,z=-18.30,face='north'),
                fence=dict(wallEnds=list(wallEnds), posts=[[u,foot_z] for u in posts],
                           terminals=[151.2,194,215,232], nativeFeet=feet,
                           postStyle=dict(radius=.181,palette=woods.tolist()), rails=spans),
                cells=[(192+j)*512+256+i for j in range(24,30) for i in range(24,28)],
                fenceCells=[(192+j)*512+256+i for j in (34,35) for i in (20,21,22,23,28,29)])
