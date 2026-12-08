"""Render original SNES room tiles to full, uncropped 512px maps from an owned ROM asset pack."""
import argparse
from functools import lru_cache
from pathlib import Path
import struct
import subprocess
from tempfile import TemporaryDirectory
from PIL import Image

HERE=Path(__file__).resolve().parent
UNITS='dungeon load_gfx zelda_rtl misc util nmi player sprite sprite_main overworld spc_player'.split()
# The original entrances select these blocksets: 03, 05, 01, 76.
ROOM_BLOCKSET={96:4,98:4,260:3,265:3,97:4}
def render_room(raw):
    assert len(raw)==90624
    layers=struct.unpack('<8192H',raw[:16384])
    vram=struct.unpack('<32768H',raw[24576:90112])
    colors=[tuple((v<<3)|(v>>2) for v in ((w>>i)&31 for i in (0,5,10)))
            for w in struct.unpack('<256H',raw[90112:])]
    @lru_cache(None)
    def pixels(word):
        addr=8192+(word&1023)*16
        result=[]
        for y in range(8):
            row=7-y if word&32768 else y
            lo,hi=vram[(addr+row)%32768],vram[(addr+row+8)%32768]
            for x in range(8):
                bit=x if word&16384 else 7-x
                val=((lo>>bit)&1)|(((lo>>(8+bit))&1)<<1)|(((hi>>bit)&1)<<2)|(((hi>>(8+bit))&1)<<3)
                result.append(colors[((word>>10)&7)*16+val] if val else None)
        return result
    @lru_cache(None)
    def tile(a,b):
        if a&8192 and not b&8192:a,b=b,a
        img=Image.new('RGB',(8,8))
        img.putdata([q or p or (24,20,23) for p,q in zip(pixels(a),pixels(b))])
        return img
    out=Image.new('RGB',(512,512))
    for k,(a,b) in enumerate(zip(layers[:4096],layers[4096:])):
        out.paste(tile(a,b),(k%64*8,k//64*8))
    return out

def capture(root,assets,output):
    output.mkdir(parents=True,exist_ok=True)
    with TemporaryDirectory() as work:
        dump=Path(work)/'roomdump'
        c=['gcc','-ffunction-sections','-fdata-sections','-O1','-I',str(root)]
        subprocess.run([*c,str(HERE/'link_home_roomdump.c'),
                        *(str(root/'src'/(n+'.c')) for n in UNITS),
                        '-Wl,--gc-sections','-lm','-o',str(dump)],check=True)
        for room,bk in ROOM_BLOCKSET.items():
            raster=render_room(subprocess.check_output([str(dump),str(assets),str(room),str(bk)]))
            filename=output/f'r{room}.png'
            if room==97:
                # Existing verified native renderer output must agree pixel for pixel.
                assert Image.open(filename).convert('RGB').tobytes()==raster.tobytes()
            else:
                raster.save(filename,optimize=True)
            print(f'{filename.name}: {raster.width}x{raster.height} native pixels')

if __name__=='__main__':
    cli=argparse.ArgumentParser()
    for n in ('engine','assets','output'):cli.add_argument(n,type=Path)
    a=cli.parse_args();capture(a.engine.resolve(),a.assets.resolve(),a.output.resolve())
