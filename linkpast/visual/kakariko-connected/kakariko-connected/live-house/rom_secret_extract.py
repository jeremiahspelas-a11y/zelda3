"""Read secret placements, original drop tables and the RNG routine from an approved US ROM."""
import argparse
import hashlib
import json
from pathlib import Path

def extract(p):
    rom=p.read_bytes()
    if len(rom)==1049088:rom=rom[512:]
    assert hashlib.sha1(rom).hexdigest()=='6d4f10a8b10e10dbe624cb23cf03b88bb8252973'
    def b(a):return rom[((a>>16)&127)*32768+(a&32767)]
    def w(a):return b(a)+256*b(a+1)
    def seq(a,n):return [b(a+i) for i in range(n)]
    heads=seq(0x82A5EC,64)
    anchors={}
    for screen in sorted(set(heads)):
        ea=0x9B0000|w(0x9BC2F9+screen*2)
        assert 0x9B8000<=ea<=0x9BFFFF
        ox,oz=(screen%8)*32,(screen//8)*32
        for _ in range(512):
            a=w(ea)
            if a==65535:break
            pos,code=(a&0x7fff)//2,b(ea+2)
            col,row=pos%64,pos//64
            assert (a&1)==0 and row<64
            slot=(ox+col)+(oz+row)*256
            assert slot not in anchors or anchors[slot]==code
            anchors[slot]=code
            ea+=3
        else: raise ValueError('Unterminated ROM secret table')
    rng=seq(0x8DBA71,15)
    assert rng==[0xad,0x37,0x21,0xad,0x3c,0x21,0x65,0x1a,0x6d,0xa1,0x0f,0x8d,0xa1,0x0f,0x6b]
    assert seq(0x86826c,2)==[0x29,8] and seq(0x86827d,5)==[0x29,3,0x18,0x69,19]
    return dict(rng=rng,noneMask=b(0x86826d),rollMask=b(0x86827e),rollFirst=b(0x868281),
                sprites=seq(0x8681f4,22),hop=seq(0x86824c,22),
                entries=[[i,k] for i,k in sorted(anchors.items())])

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('rom',type=Path)
    args=p.parse_args()
    print(json.dumps(extract(args.rom),separators=(',',':')))
