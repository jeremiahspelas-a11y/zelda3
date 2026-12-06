"""Additive release contract for the private remake; nothing here publishes."""
import argparse
import copy
import hashlib
import json
from pathlib import Path
import struct
import re

from PIL import Image

HERE=Path(__file__).resolve().parent
WORLD=HERE.parents[1]/'kakariko-reference/private-site/dist/connected-village'
ACTOR='oot-22deba2f42229ddd.glb'

def digest(data):
    return hashlib.sha256(data).hexdigest()

def read(p):
    return json.loads(p.read_text())

def require(condition,message):
    if not condition:
        raise ValueError(message)

def snapshot(app):
    w=app/'world'
    region=read(w/'kakariko-combined.json')
    trees=read(w/'native-forest.json')
    light=read(w/'overworld-light.json')
    dark=read(w/'overworld-dark.json')
    map_png=Image.open(w/region['image']).convert('RGB')
    light_png=Image.open(w/light['full']).convert('RGB')
    size=tuple(q*region['pixelsPerUnit'] for q in region['size'])
    require(map_png.size==size,'Combined atlas dimensions do not match registration')
    result={'version':1,'registration':{'origin':region['origin'],'pxPerUnit':region['pixelsPerUnit']},
            'screens':{},'trails':{},'treeAnchors':{},'actor':{},'worldCount':{'light':len(light['screens']),'dark':len(dark['screens'])}}
    link=app/'young'/ACTOR
    data=link.read_bytes()
    require(data[:4]==b'glTF','canonical character is not a GLB')
    json_size,typ=struct.unpack_from('<II',data,12)
    require(typ==0x4e4f534a,'canonical character missing scene metadata')
    model=json.loads(data[20:20+json_size])
    result['actor']={'file':ACTOR,'sha256':digest(data),'joints':len(model['skins'][0]['joints']),
                     'clips':len(model['animations']),'gear':{p.name:digest(p.read_bytes()) for p in (app/'young').glob('oot-*.glb') if p.name!=ACTOR}}
    require(set(result['actor']['gear'])=={'oot-f9c057360cab4ee3.glb','oot-446601280b83acb7.glb'},'unexpected production equipment files')
    html=(app/'index.html').read_text()
    shape=re.search(r'const LINK_PROFILE=Object.freeze\(\{([a-zA-Z\d.,:]+)\}\);',html)
    require(shape is not None,'canonical character dimensions could not be verified')
    profile={k:float(v) for k,v in (part.split(':') for part in shape[1].split(','))}
    require(set(profile)=={'scale','height','walkHeight','halfWidth','headRadius'},'incomplete character profile')
    result['actor']['profile']=profile
    for screen in region['screens']:
        i=screen['id']
        x,z,h,w=screen['rect']
        ox,oz=screen['origin']
        px=region['pixelsPerUnit']
        require((x,z)==((ox-region['origin'][0])*px,(oz-region['origin'][1])*px),f'Screen {i}: coordinate drift')
        rgb=map_png.crop((x,z,x+h,z+w)).tobytes()
        f=light['screens'][i]
        require(rgb==light_png.crop((f['x'],f['y'],f['x']+h,f['y']+w)).tobytes(),f'Screen {i}: regional and original world pixels disagree')
        checksum=digest(rgb)
        require(checksum==region['checks'][str(i)],f'Screen {i}: reference fingerprint mismatch')
        require(f['playable']==(screen['status']=='playable'),f'Screen {i}: misleading coverage status')
        if screen['status']=='playable':
            result['screens'][str(i)]={'origin':screen['origin'],'cropSha256':checksum}
    require({str(f['id']) for f in light['screens'] if f['playable']}==set(result['screens']),'Full world advertises a playable screen missing from the connected region')
    require(not any(f['playable'] for f in dark['screens']),'Dark World now needs its own playable-state gate before release')
    for g in region['trails']:
        key=g['id'];a,b=g['a'],g['b']
        require(key not in result['trails'] and str(a) in result['screens'] and str(b) in result['screens'],f'Trail {key}: duplicate or missing endpoint')
        result['trails'][key]={k:g[k] for k in ('a','b','d','window','seam')}
    for i,x,z,kind,*_ in trees['trees']:
        key=f'{i}:{x:g}:{z:g}'
        require(key not in result['treeAnchors'] and str(i) in result['screens'],f'Tree {key}: duplicate or outside playable map')
        result['treeAnchors'][key]=kind
    return result

def verify(base,candidate):
    for k in ('version','registration','actor','worldCount'):
        require(base[k]==candidate[k],f'{k} changed: document and approve a deliberate migration first')
    for group in ('screens','trails','treeAnchors'):
        removed_or_changed=[k for k,v in base[group].items() if k not in candidate[group] or candidate[group][k]!=v]
        require(not removed_or_changed,f'{group} moved, was removed, or was changed: {removed_or_changed[:8]}')

def self_check(base,current):
    # Confirm the release guard rejects regressions, not only the current good input.
    def rejected(mutate):
        d=copy.deepcopy(current);mutate(d)
        try:verify(base,d)
        except ValueError:return
        raise AssertionError('regression guard accepted an unapproved change')
    rejected(lambda x:x['actor']['profile'].update(height=99))
    rejected(lambda x:x['screens'][next(iter(base['screens']))].update(origin=[99,99]))
    rejected(lambda x:x['trails'][next(iter(base['trails']))].update(seam=[0,0]))
    rejected(lambda x:x['treeAnchors'].pop(next(iter(base['treeAnchors']))))

def board(app, s):
    public={'playableLight':len(s['screens']),'atlasLight':s['worldCount']['light'],'atlasDark':s['worldCount']['dark'],
            'trails':len(s['trails']),'trees':len(s['treeAnchors']),
            'clips':s['actor']['clips'],'joints':s['actor']['joints']}
    path=app/'production'
    path.mkdir(exist_ok=True)
    template=(HERE/'production.html').read_text()
    (path/'index.html').write_text(template.replace('__REPORT__',json.dumps(public,separators=(',',':'))))

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--app',type=Path,default=WORLD)
    p.add_argument('--snapshot',type=Path,help='Write a candidate lock to a new file, not an implicit promotion.')
    p.add_argument('--board',action='store_true',help='Refresh the private production page after the full suite.')
    a=p.parse_args()
    current=snapshot(a.app)
    if a.snapshot:
        with a.snapshot.open('x') as dst:json.dump(current,dst,indent=2,sort_keys=True);dst.write('\n')
    else:
        base=read(HERE/'production-baseline.json')
        verify(base,current);self_check(base,current)
        if a.board:board(a.app,current)
        print('Production contract passed:',len(current['screens']),'screens,',len(current['trails']),'trails,',len(current['treeAnchors']),'tree anchors; one pinned actor. Four negative tests passed.')
