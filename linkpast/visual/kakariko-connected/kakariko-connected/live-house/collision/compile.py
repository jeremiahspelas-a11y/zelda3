"""Join retail behavior tiles to the *same* registered pixels used by the village atlas."""
import hashlib
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / 'elevation'))
from decode import compiler

CORE = {24, 25, 32, 33}
# Only documented behaviors are colored. Transparent does not imply passable.
CLASSES = {
    'Solid': ({1, 2, 3, 0x26, 0x43, 0x46, 0x57}, (248, 94, 79, 115)),
    'Liftable': (set(range(0x50, 0x57)), (255, 218, 100, 162)),
    'Directional ledge': (set(range(0x28, 0x30)), (255, 135, 49, 185)),
    'Diagonal edge': ({*range(0x10, 0x14), *range(0x18, 0x1c)}, (231, 157, 242, 155)),
    'Stairs': ({0x22, *range(0x30, 0x38)}, (101, 231, 134, 165)),
    'Water / water ladder': ({8, 9, 10}, (72, 166, 255, 143)),
    'Pit': ({0x20, *range(0xb0, 0xbe)}, (186, 66, 246, 182)),
    'Hookshot surface': ({0x27}, (85, 232, 207, 123)),
}

def compile_collision(root, rom, world):
    atlas = json.loads((world / 'kakariko-combined.json').read_text())
    art = Image.open(world / atlas['image']).convert('RGB')
    assert atlas['pixelsPerUnit'] == 16 and art.size == tuple(v*16 for v in atlas['size'])
    read = compiler(root, rom)
    overlay = np.zeros((art.height//8, art.width//8, 4), dtype=np.uint8)
    lookup = np.zeros((256, 4), dtype=np.uint8)
    for codes, color in CLASSES.values():
        for code in codes:
            assert not lookup[code].any(), code
            lookup[code] = color
    bushes, regions, matches = [], {}, set()
    for screen in atlas['screens']:
        i = screen['id']
        x, z, w, h = screen['rect']
        ox, oz = screen['origin']
        assert (w, h) == (512, 512)
        assert ((ox-atlas['origin'][0])*16, (oz-atlas['origin'][1])*16) == (x, z)
        assert hashlib.sha256(art.crop((x, z, x+w, z+h)).tobytes()).hexdigest() == atlas['checks'][str(i)]
        g = np.frombuffer(read(i), np.uint8).reshape(64, 64)
        regions[i] = g.tobytes().hex()
        overlay[z//8:z//8+64, x//8:x//8+64] = lookup[g]
        if i not in CORE:
            continue
        count = 0
        for j in range(0, 64, 2):
            for k in range(0, 64, 2):
                block = g[j:j+2, k:k+2] == 0x50
                if not np.any(block):
                    continue
                assert np.all(block), (i,k,j)
                bx, bz = x+k*8, z+j*8
                matches.add(hashlib.sha256(art.crop((bx,bz,bx+16,bz+16)).tobytes()).hexdigest())
                bushes.append([ox+k/2+.5, oz+j/2+.5])
                count += 1
        assert count == {24:7,25:12,32:100,33:50}[i]
    assert matches == {'c5e28254c59f81026b35ea7dba18ea46f9fb68995dff49c9acdcd05346ae707b'}, matches
    Image.fromarray(overlay).resize(art.size, Image.Resampling.NEAREST).save(world / 'native-collision.png', optimize=True)
    (world / 'native-collision.json').write_text(json.dumps({'regions':regions,'legend':{label:[sorted(codes),color] for label,(codes,color) in CLASSES.items()}},separators=(',',':')))
    return bushes
