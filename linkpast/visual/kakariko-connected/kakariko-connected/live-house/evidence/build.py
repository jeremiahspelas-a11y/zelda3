"""Build a private area evidence ledger from the same art and collision as gameplay."""
from pathlib import Path
from collections import Counter
import argparse,json,re,yaml
import numpy as np
from PIL import Image

HERE=Path(__file__).resolve().parent
WIKI="https://zeldawiki.wiki/wiki/"
GENERAL=WIKI+"Locations_in_A_Link_to_the_Past"
# Chapter-level reading leads. Project screen names are not canonical Zelda names.
CHAPTERS={
 'Lost Woods':('Lost_Woods',[0,1,8,9,16]),
 'Death Mountain':('Death_Mountain',[3,4,5,6,10,11,12,13,14]),
 'Kakariko':('Kakariko_Village',[17,24,25,32,33,40,41]),
 'Sanctuary':('Sanctuary',[19]),
 'Graveyard':('Hyrulian_Cemetery',[20]),
 'Hyrule Castle':('Hyrule_Castle',[27,28,29,35,36]),
 'Eastern Palace':('Eastern_Palace',[30,31,38,39,45,46,47]),
 'Haunted Grove':('Haunted_Grove',[42,50]),
 'Link’s House':("Link%27s_House",[43,44]),
 'Desert':('Desert_of_Mystery',[48,49,56,57]),
 'Lake Hylia':('Lake_Hylia',[53,54,61,62])
}

def build(root):
    base=root/'kakariko-reference/private-site/dist/connected-village';world=base/'world'
    atlas=json.loads((world/'overworld-light.json').read_text())
    attrs=np.frombuffer((world/'light-field.bin').read_bytes()[:512**2],np.uint8).reshape(512,512)
    img=Image.open(world/'overworld-light.png').convert('RGB')
    assert len(atlas['screens'])==64 and img.size==(4096,4096)
    pfx=root/'kak-source/assets'
    def src(group,i):return yaml.safe_load((pfx/group/f'{group}-{i}.yaml').read_text())
    castle=src('overworld',27)
    endpoints=[]
    for entry,room in ((3,96),(4,97),(5,98),(36,224),(50,85)):
        a,=[s for s in castle['Entrances'] if s['entrance_id']==entry]
        r,=[s for s in src('dungeon',room)['Entrances'] if s['entrance_index']==entry]
        endpoints.append(dict(entry=entry,room=room,local=[a['x'],a['y']],label=r['name'],plane=r['plane']))
    hole,=[a for a in castle['Holes'] if a['entrance_id']==125]
    assert [hole['x'],hole['y']]==[56,10] and any(r['entrance_index']==125 for r in src('dungeon',85)['Entrances'])
    assert any(r[-1]=='40-ElectricBarrier' for r in castle['Sprites.Beginning']['sprites'])
    assert any(r[-1]=='40-ElectricBarrier' for r in castle['Sprites.FirstPart']['sprites'])
    assert not any(r[-1]=='40-ElectricBarrier' for r in castle['Sprites.SecondPart']['sprites'])
    teal=(np.asarray(img.crop((1536,1536,2560,2048)))==[33,107,123]).all(axis=2)
    behavior=attrs[192:256,192:320].repeat(8,0).repeat(8,1)
    assert teal.sum()==61408 and (behavior[teal]==0).all()
    assert {x['label'] for x in endpoints}>={'Hyrule Castle West','Hyrule Castle East'}
    well=src('dungeon',47)
    assert {a['entrance_index'] for a in well['Entrances']}=={57,128}
    sanctuary=src('overworld',19)
    assert any(a['entrance_id']==2 for a in sanctuary['Entrances']) and any(a['room']==18 for a in sanctuary['Exits'])
    chapters={i:(label,WIKI+ref) for label,(ref,ids) in CHAPTERS.items() for i in ids}
    screens=[]
    for q in atlas['screens']:
        i=q['id'];r,c=divmod(i,8)
        assert (q['x'],q['y'])==(512*c,512*r)
        t=attrs[r*64:(r+1)*64,c*64:(c+1)*64]
        classes={'Water':[8,9,10],'Directional ledges':list(range(0x28,0x30)), 'Stair cues':[0x22,*range(0x30,0x38)],'Bush or rock or sign':list(range(0x50,0x58))}
        record={k:int(np.count_nonzero(np.isin(t,values))) for k,values in classes.items()}
        chapter,ref=chapters.get(i,('Light World index',GENERAL))
        screens.append(dict(id=i,name=q['name'],chapter=chapter,ref=ref,traits=record))
    out=base/'area-evidence'
    out.mkdir(exist_ok=True)
    bundle=json.loads(re.search(r'const WIDE_LIGHT=(.*);',(base/'index.html').read_text()).group(1))
    fence=bundle.get('moatFence')
    fence_marks=fence['marks'] if fence else []
    route=bundle['eastRoutes']
    for key,spec in route['fences']['chunks'].items():
        i=int(key)
        world=lambda p:[i%8*512+p[0]+4,i//8*512+p[1]+13]
        fence_marks.extend({'post':world(p)} for p in spec['posts'])
        fence_marks.extend({'rail':[world(p) for p in pair]} for pair in spec['rails'])
    payload=dict(fenceScreens=sorted(set([35,36]+list(map(int,route['fences']['chunks'])))),routeFlowers=route['flowers'],fenceMarks=fence_marks,annotations=bundle.get('annotations'),eastGarden=bundle.get('eastGarden'),screens=screens,castle=endpoints,opening=[56,10,125,85],tealPixels=int(teal.sum()))
    (out/'index.html').write_text((HERE/'review.html').read_text().replace('__EVIDENCE__',json.dumps(payload,separators=(',',':')).replace('<','\\u003c')))
    print('64 registered evidence records; 5 Castle doors and early-game barrier; matched dry terrace pixels, Well and Sanctuary links.')
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--root',type=Path,default=Path.cwd());a=p.parse_args();build(a.root.resolve())
