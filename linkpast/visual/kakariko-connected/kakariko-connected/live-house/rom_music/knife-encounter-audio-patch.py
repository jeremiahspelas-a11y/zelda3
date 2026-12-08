"""Install three original ROM effects without changing the encounter or other cues."""
from pathlib import Path
import json, shutil

EXPECTED={
    'enemy.knife.hit':('knife-encounter-hit.opus',3,0x1c),
    'enemy.knife.death':('knife-encounter-death.opus',3,0x09),
    'player.hurt':('knife-encounter-player-hurt.opus',2,0x26),
}

def install(site,source):
    src=Path(source)
    manifest=src/'knife-encounter-effects.json'
    data=json.loads(manifest.read_text())
    assert data['romSha1']=='6d4f10a8b10e10dbe624cb23cf03b88bb8252973'
    assert {k:(v['file'],v['apuPort'],v['command']) for k,v in data['cues'].items()}==EXPECTED
    root=Path(site)/'rom-audio'
    root.mkdir(parents=True,exist_ok=True)
    for f,_,_ in EXPECTED.values():
        assert (src/f).read_bytes().startswith(b'OggS')
        shutil.copyfile(src/f,root/f)
    shutil.copyfile(manifest,root/manifest.name)
    return data['cues']

def apply(s,cues):
    if 'const KNIFE_ENCOUNTER_FX=' in s:return s
    assert {k:(v['file'],v['apuPort'],v['command']) for k,v in cues.items()}==EXPECTED
    anchor='const GAME_EFFECTS='
    assert s.count(anchor)==1
    s=s.replace(anchor,'const KNIFE_ENCOUNTER_FX='+json.dumps(cues,separators=(',',':'))+';\n'+anchor,1)
    anchor='...GAME_EFFECTS,'
    assert s.count(anchor)==1
    return s.replace(anchor,anchor+'...KNIFE_ENCOUNTER_FX,',1)
