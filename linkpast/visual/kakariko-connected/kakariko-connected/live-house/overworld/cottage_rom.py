"""Read the four cottage door/room bindings directly from an owner-supplied US ROM."""
import argparse
from pathlib import Path
import hashlib
import json

ANCHORS={'lumberjack':(2,107),'coven':(22,76),'link-home':(44,1),'lake-cottage':(53,101)}

def extract(path):
    rom=path.read_bytes()
    if len(rom)==1049088: rom=rom[512:]
    assert hashlib.sha1(rom).hexdigest()=='6d4f10a8b10e10dbe624cb23cf03b88bb8252973'
    def at(a):
        return rom[((a >> 16) & 127) * 32768 + (a & 32767)]
    def word(a):
        return at(a)+256*at(a+1)
    binds=[]
    for model,(screen,entry) in ANCHORS.items():
        i,=[i for i in range(129) if word(0x9BB96F+2*i)==screen and at(0x9BBB73+i)==entry]
        pos=word(0x9BBA71+i*2)
        room=word(0x82C813+2*entry)
        if room>319: # allow only actual bounded indoor room IDs
            raise ValueError((model,room))
        orientation=at(0x82D510+entry)
        assert orientation==1 and at(0x82D406+entry)==0
        spawn=[word(0x82D063+2*entry)-((room&15)<<9),word(0x82CF59+2*entry)-((room&0x1f0)<<5)]
        binds.append(dict(id=model,screen=screen,entry=entry,room=room,doorTile=[(pos>>1)&63,(pos>>7)&63],spawn=spawn,orientation='south'))
    return binds

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('rom',type=Path)
    p.add_argument('--verify',type=Path)
    args=p.parse_args()
    found=extract(args.rom)
    if args.verify:
        assert found==json.loads(args.verify.read_text())
        print(f'{len(found)} verified native cottage door and room bindings')
    else:
        print(json.dumps(found,indent=2))
