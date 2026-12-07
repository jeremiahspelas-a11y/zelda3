"""Sprite and native collision registration for Hyrule Castle's east cellar entry."""
import numpy as np
import yaml


def compile_east_pocket(read, source):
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
    # The rerouted rear fence faces actually abut this pair of masonry toes.
    # Extend both timber ends 1/32 unit into the real walls to avoid daylight.
    assert flags[34:36,18:20].tolist() == [[2,0x48]]*2
    assert flags[34:36,30].tolist() == [2,2]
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
    # geometry follows their rear edge, stopping at the native trimmed route.
    # Its posts at 108.375/109.625 allow a 1-unit clear passage after cutting.
    return dict(screen=screen, area=area, x=[108,110], z=[-20,-17],
                floorX=[108.5,109.5], lip=-17, back=-18.5, treadCount=6,
                entrance=dict(id=50,room=85,floor=-1,x=109,z=-18.30,face='north'),
                fence=dict(wallEnds=[147.5,236.5],posts=[[u,259] for u in (160,168,184,194,214,224,232)],
                           rails=[[[a,259],[b,259]] for a,b in ((147.5,160),(160,168),(168,184),(184,194),(214,224),(224,232),(232,236.5))]),
                cells=[(192+j)*512+256+i for j in range(24,30) for i in range(24,28)],
                fenceCells=[(192+j)*512+256+i for j in (34,35) for i in (20,21,22,23,28,29)])
