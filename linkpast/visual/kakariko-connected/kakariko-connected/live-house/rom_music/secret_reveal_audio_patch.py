"""Install the original covered-entrance chime on a successful palace bush removal."""
from pathlib import Path
import json, shutil

KEY='secret.revealed'

def install(site,source):
    src=Path(source)
    manifest=src/'secret-reveal-effect.json'
    data=json.loads(manifest.read_text())
    assert data['romSha1']=='6d4f10a8b10e10dbe624cb23cf03b88bb8252973'
    assert set(data['cues'])=={'secret-revealed'}
    cue=data['cues']['secret-revealed']
    assert (cue['file'],cue['apuPort'],cue['command'])==('secret-revealed.opus',3,0x1b)
    assert (src/cue['file']).read_bytes().startswith(b'OggS')
    root=Path(site)/'rom-audio'
    root.mkdir(parents=True,exist_ok=True)
    shutil.copyfile(src/cue['file'],root/cue['file'])
    shutil.copyfile(manifest,root/manifest.name)
    return {KEY:cue}

def apply(s,cues):
    if 'const SECRET_REVEAL_FX=' in s:return s
    assert set(cues)=={KEY}
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:140],s.count(a))
        s=s.replace(a,b,1)
    one('const NATIVE_THRESHOLD_EFFECTS=',
        'const SECRET_REVEAL_FX='+json.dumps(cues,separators=(',',':'))+';\nconst NATIVE_THRESHOLD_EFFECTS=')
    one('makeRomEffects(audio,{...GAME_EFFECTS,','makeRomEffects(audio,{...SECRET_REVEAL_FX,...GAME_EFFECTS,')
    one('if(!wideLight.clearProp(o.rec))return false;\n   if(queuedOwners)',
        "if(!wideLight.clearProp(o.rec))return false;\n   if(isPalaceBush(o))dungeonCue('secret.revealed');\n   if(queuedOwners)")
    return s
