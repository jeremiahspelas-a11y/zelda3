"""Install only the missing native sword soldier cues; reuse same-port guard captures."""
from pathlib import Path
import json, shutil, re

ROM='6d4f10a8b10e10dbe624cb23cf03b88bb8252973'
CUES={
    'enemy.soldier.parry':('castle-soldier-parry.opus',2,0x05),
    'enemy.soldier.charge':('castle-soldier-charge.opus',3,0x04),
}
ALIASES={'enemy.soldier.hit':('enemy.knife.hit',3,0x1c),
         'enemy.soldier.death':('enemy.knife.death',3,0x09)}

def validated(cues):
    return {k:(v['file'],v['apuPort'],v['command']) for k,v in cues.items()}==CUES

def install(site,source):
    src=Path(source)
    mf=src/'castle-soldier-effects.json'
    data=json.loads(mf.read_text())
    assert data['romSha1']==ROM and validated(data['cues'])
    root=Path(site)/'rom-audio';root.mkdir(parents=True,exist_ok=True)
    for f,_,_ in CUES.values():
        assert (src/f).read_bytes().startswith(b'OggS')
        shutil.copyfile(src/f,root/f)
    shutil.copyfile(mf,root/mf.name)
    return data['cues']

def apply(s,cues):
    if 'const CASTLE_SOLDIER_FX=' in s:return s
    assert validated(cues)
    m=re.search(r'const KNIFE_ENCOUNTER_FX=(.*?);',s)
    assert m is not None
    knife=json.loads(m[1]);all_cues=dict(cues)
    for name,(reused,port,command) in ALIASES.items():
        old=knife[reused]
        assert (old['apuPort'],old['command'])==(port,command)
        all_cues[name]=old
    anchor='const GAME_EFFECTS='
    assert s.count(anchor)==1
    s=s.replace(anchor,'const CASTLE_SOLDIER_FX='+json.dumps(all_cues,separators=(',',':'))+';\n'+anchor,1)
    anchor='...KNIFE_ENCOUNTER_FX,'
    assert s.count(anchor)==1
    return s.replace(anchor,anchor+'...CASTLE_SOLDIER_FX,',1)
