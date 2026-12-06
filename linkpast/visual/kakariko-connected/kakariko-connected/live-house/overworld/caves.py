"""Prove the native cave endpoints and retain their registry for spatial reconstruction."""
import yaml
def cave_sources(source):
    def data(group,id):
        return yaml.safe_load((source/'assets'/group/f'{group}-{id}.yaml').read_text())
    mouths=[]
    for area,entry,room in [(10,6,240),(3,7,241)]:
        outdoor=data('overworld',area);inside=data('dungeon',room)
        e,=[r for r in outdoor['Entrances'] if r['entrance_id']==entry]
        door,=[r for r in outdoor['Exits'] if r['room']==room]
        src,=[r for r in inside['Entrances'] if r['entrance_index']==entry]
        ox,oz=area%8*32-32,area//8*32-128
        screen=area+(e['x']//32)+8*(e['y']//32)
        mouths.append(dict(area=area,screen=screen,entry=entry,room=room,x=ox+e['x']+.75,z=oz+e['y']+.5,
                           sourceTile=[e['x'],e['y']],approach=door['xy'],plane=src['plane']))
    assert {'type':2,'pos':10,'dir':3} in data('dungeon',240)['Layer3.doors']
    assert {'type':2,'pos':4,'dir':2} in data('dungeon',241)['Layer3.doors']
    return {'id':'death-mountain-express','mouths':mouths,'nativeJoin':[[240,10,3],[241,4,2]]}
