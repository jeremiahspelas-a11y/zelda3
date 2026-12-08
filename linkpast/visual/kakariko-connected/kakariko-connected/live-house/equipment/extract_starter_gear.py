"""Extract type-1 ALttP gear references privately. Never put generated output in GitHub."""
from pathlib import Path
import json
import sys

def gear(rom_path, upstream):
    sys.path.insert(0, str(Path(upstream).resolve()/'assets'))
    import util
    import tables
    rom = util.LoadedRom(str(Path(rom_path).resolve()))
    pack = b''.join(bytes(util.decomp(tables.kCompSpritePtrs[t], rom.get_byte, False))
                    for t in (0x5e, 0x5f))
    def tile(offset, number):
        a = pack[offset+number*24:offset+number*24+24]
        assert len(a) == 24
        return [[sum(((a[p]>>x)&1)<<k for k,p in enumerate((2*y,2*y+1,16+y)))
                 for x in range(7,-1,-1)] for y in range(8)]
    def rgb(word):
        return [(word>>shift&31)*255//31 for shift in (0,5,10)]
    # DecompressShieldGraphics: first two front-face tiles from each bank.
    face = [l+r for offset in (0x660,0x7e0)
            for l,r in zip(tile(offset,0),tile(offset,1))]
    assert sum(bool(v) for row in face for v in row) == 62
    assert set(v for row in face for v in row) == {0,4,5,6,7}
    assert all(row == row[::-1] for row in face)
    return {'shield': {'pixels': face, 'palette': [rgb(v) for v in rom.get_words(0x9bd648,4)]},
            'sword': {'palette': [rgb(v) for v in rom.get_words(0x9bd630,3)],
                      'tiles': [tile(offset,0) for offset in (0,0x180)]}}

if __name__ == '__main__':
    rom, upstream, output = sys.argv[1:]
    print('Verified USA ROM starter gear: type-1 sword and shield')
    Path(output).write_text('export const STARTER_PIXELS='+json.dumps(gear(rom,upstream),separators=(',',':'))+';\n')
