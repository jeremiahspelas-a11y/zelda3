"""Render verified Castle endpoint rooms privately from the native graphics.

These are the original room layouts and tile behavior. The browser's normal
room system draws that layout; no enemies, chests or story gates are added.
"""
from functools import lru_cache
from pathlib import Path
import struct
import subprocess
import yaml
from PIL import Image

def compile_castle_rooms(root, world):
    source=root/'kak-source'
    outside=yaml.safe_load((source/'assets/overworld/overworld-27.yaml').read_text())
    jobs=[(50,85,28),(4,97,27)]
    compiled=source/'zelda3_assets.dat'
    renderer=root/'kakariko-connected/rooms'
    rooms, by_id, blocks={}, {}, []
    for entry,room,screen in jobs:
        a=yaml.safe_load((source/f'assets/dungeon/dungeon-{room}.yaml').read_text())
        e,=[t for t in a['Entrances'] if t['entrance_index']==entry]
        o,=[t for t in outside['Entrances'] if t['entrance_id']==entry]
        x, z=64+o['x']+.5,-32+o['y']+.5
        assert screen==27+(o['x']//32)+8*(o['y']//32)
        assert any(t['room']==room for t in outside['Exits'])
        assert e['floor']==(-1 if room==85 else 0)
        rooms[room]={'id':room,'image':f'r{room}.png',
                     'objects':[], 'layout':a['Header']['layout']}
        by_id[entry]={'id':entry,'area':screen,'room':room,'name':e['name'],
                      'pretty':e['name'],'castleEntry':True,'hole':False,
                      'wx':x,'wz':z,'spawn':e['player_xy'],'floor':e['floor']}
        blocks.append(f"{room}:{e['blockset']}")
    raw=subprocess.check_output([str(renderer),str(compiled),*blocks])
    assert len(raw)==90624*len(jobs)
    def rgb(w):
        return tuple((n<<3)|(n>>2) for n in ((w>>s)&31 for s in (0,5,10)))
    for seq,(_,room,_) in enumerate(jobs):
        b=raw[seq*90624:(seq+1)*90624]
        bg2,bg1=struct.unpack('<4096H',b[:8192]),struct.unpack('<4096H',b[8192:16384])
        atr=b[16384:20480]
        vram=struct.unpack('<32768H',b[24576:90112])
        pal=struct.unpack('<256H',b[90112:])
        @lru_cache(None)
        def pixels(w):
            addr=8192+(w&1023)*16
            vals=[]
            for y in range(8):
                m=7-y if w&32768 else y
                lo,hi=vram[(addr+m)%32768],vram[(addr+m+8)%32768]
                for x in range(8):
                    n=x if w&16384 else 7-x
                    a=((lo>>n)&1)|(((lo>>(8+n))&1)<<1)|(((hi>>n)&1)<<2)|(((hi>>(8+n))&1)<<3)
                    vals.append(rgb(pal[((w>>10)&7)*16+a]) if a else None)
            return vals
        @lru_cache(None)
        def blend(a,b):
            img=Image.new('RGB',(8,8));u,v=pixels(a),pixels(b)
            if a&8192 and not b&8192:u,v=v,u
            img.putdata([c or d or (24,20,23) for d,c in zip(u,v)])
            return img
        img=Image.new('RGB',(512,512))
        for k,(a,b) in enumerate(zip(bg2,bg1)):
            img.paste(blend(a,b),(k%64*8,k//64*8))
        img.save(world/f'r{room}.png',optimize=True)
        rooms[room]['grid']=atr.hex()
    # Southern alcove of #97. These are planar pixel measurements, not an
    # inferred vanilla 3D elevation. Fit its width 16px/unit inside the shell.
    art=Image.open(world/'r97.png').convert('RGB')
    blue=art.getpixel((205,401))
    assert all(28<=v<=132 for v in blue) and blue[2]>blue[0]
    for x in (184,255,327):
        c=art.getpixel((x,400))
        assert c[2]>c[0], (x,c)
    return {'portals':list(by_id.values()),'rooms':rooms,
            'vestibule':{'room':97,'pixelSpan':[184,328],'pixelsZ':[328,440],'blue':blue}}
