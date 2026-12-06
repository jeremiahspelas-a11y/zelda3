"""Recover the Well's native two collision layers and ordered chest table privately."""
from pathlib import Path
import hashlib
import json
import subprocess
import sys

HERE=Path(__file__).resolve().parent

def compile_well(root, room):
    rom,=root.glob('.rom-verify.*/input/Zelda_Extracted_From_Upload.sfc')
    assert hashlib.sha1(rom.read_bytes()).hexdigest()=='6d4f10a8b10e10dbe624cb23cf03b88bb8252973'
    sys.path.insert(0,str(root/'kak-source/assets'))
    import util
    rom=util.load_rom(str(rom))
    rows=[rom.get_byte(0x81e96e+i+2) for i in range(0,504,3)
          if rom.get_word(0x81e96e+i)==47]
    assert rows==[0x17,0x36,0x36,0x36,0x28],rows
    block=subprocess.check_output([str(HERE.parents[1]/'rooms'),str(root/'kak-source/zelda3_assets.dat'),'47:6'],stderr=subprocess.DEVNULL)
    assert len(block)==90624
    a,b=block[16384:20480],block[20480:24576]
    assert a.hex()==room['grid'],'the two-plane dump did not match the registered room'
    native=[o for o in room['objects'] if o['n']=='F99-Chest']
    assert len(native)==5
    chests=[]
    for i,(obj,item) in enumerate(zip(native,rows)):
        x,z=obj['x'],obj['y']
        assert all(a[(z+j)*64+x+k]==0x58+i for j in (0,1) for k in (0,1)), (x,z)
        chests.append({'index':i,'nativeTile':[x,z],'item':item,'x':x*.5-15.5,'z':z*.5-15.5})
    return {'room':47,'pixelsPerUnit':16,'upper':a.hex(),'lower':b.hex(),'chests':chests,
        'pots':[[o['x']*.5-15.5,o['y']*.5-15.5] for o in room['objects'] if o['n']=='FAF-Pot']}
