"""Generate the bright Link's House comparison/play floor from a private asset pack."""
import argparse
from pathlib import Path
from functools import lru_cache
import struct
import subprocess
from tempfile import TemporaryDirectory
from PIL import Image

HERE=Path(__file__).resolve().parent
UNITS='dungeon load_gfx zelda_rtl misc util nmi player sprite sprite_main overworld spc_player'.split()

def capture(root, assets, output):
    with TemporaryDirectory() as work:
        dump=Path(work)/'roomdump'
        c=['gcc','-ffunction-sections','-fdata-sections','-O1','-I',str(root)]
        subprocess.run([*c,str(HERE/'link_home_roomdump.c'),
                        *(str(root/'src'/(n+'.c')) for n in UNITS),
                        '-Wl,--gc-sections','-lm','-o',str(dump)],check=True)
        raw=subprocess.check_output([str(dump),str(assets),'260','3'])
    assert len(raw)==90624,'Unexpected native room read'
    layers=struct.unpack('<8192H',raw[:16384])
    vram=struct.unpack('<32768H',raw[24576:90112])
    colors=[tuple((v<<3)|(v>>2) for v in [(w>>i)&31 for i in (0,5,10)])
            for w in struct.unpack('<256H',raw[90112:])]
    @lru_cache(None)
    def pixels(word):
        address=8192+(word&1023)*16
        result=[]
        for y in range(8):
            row=7-y if word&32768 else y
            lo,hi=vram[address+row],vram[address+row+8]
            for x in range(8):
                bit=x if word&16384 else 7-x
                val=sum(((w>>bit)&1)<<i for i,w in enumerate((lo,lo>>8,hi,hi>>8)))
                result.append(colors[((word>>10)&7)*16+val] if val else None)
        return result
    pic=Image.new('RGB',(224,176))
    for j in range(22):
        for i in range(28):
            k=(40+j)*64+34+i
            a,b=layers[k],layers[4096+k]
            if a&8192 and not b&8192:a,b=b,a
            tile=Image.new('RGB',(8,8))
            tile.putdata([q or p or (24,20,23) for p,q in zip(pixels(a),pixels(b))])
            pic.paste(tile,(i*8,j*8))
    output.parent.mkdir(parents=True,exist_ok=True)
    pic.save(output,optimize=True)

if __name__=='__main__':
    p=argparse.ArgumentParser()
    for k in ('engine','assets','output'):p.add_argument(k,type=Path)
    a=p.parse_args();capture(a.engine.resolve(),a.assets.resolve(),a.output.resolve())
