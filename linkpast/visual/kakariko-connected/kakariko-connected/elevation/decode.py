"""Independently decode the retail overworld behavior bytes; no ROM data is published here."""
import argparse,hashlib,sys,io,re,json
from pathlib import Path

def compiler(source,rom):
    assert hashlib.sha1(rom.read_bytes()).hexdigest()=='6d4f10a8b10e10dbe624cb23cf03b88bb8252973', 'Wrong retail version'
    sys.path.insert(0,str(source/'assets'))
    import util,extract_resources
    R=util.load_rom(str(rom));s=io.StringIO();extract_resources.print_map32_to_map16(s)
    map16=[list(map(int,re.findall(r'\d+',l)[1:])) for l in s.getvalue().splitlines()]
    map8=R.get_words(0x8f8000,3752*4);attr=R.get_bytes(0x8e9459,512)
    def read(id, *, words=False, blocks=False):
        if blocks and words: raise ValueError("choose one tile size")
        hi=util.decomp(R.get_24(0x82f94d+3*id),R.get_byte,True)
        lo=util.decomp(R.get_24(0x82fb2d+3*id),R.get_byte,True)
        assert len(hi)>=256 and len(lo)>=256
        tiles=[0]*(1024 if blocks else 4096) if blocks or words else bytearray(4096)
        for m,(h,l) in enumerate(zip(hi[:256],lo[:256])):
            for k,j in enumerate(map16[(h<<8)+l]):
                if blocks:
                    tiles[(2*(m//16)+k//2)*32+2*(m%16)+k%2]=j
                    continue
                for q,w in enumerate(map8[4*j:4*j+4]):
                    x=4*(m%16)+2*(k%2)+q%2;y=4*(m//16)+2*(k//2)+q//2
                    tiles[y*64+x]=w if words else attr[w&511]
        return tiles
    return read

STAIR={0x22,*range(0x30,0x38)}
CLASSES={'stairs':STAIR,'ledgeNorth':{0x28},'ledgeSouth':{0x29},'ledgeSide':{0x2a,0x2b},
    'ledgeDiagNorth':{0x2c,0x2e},'ledgeDiagSouth':{0x2d,0x2f},'diagonalCollision':{*range(0x10,0x14),*range(0x18,0x1c)},
    'deepWater':{8},'shallowWater':{9},'pit':{0x20,*range(0xb0,0xbe)}}
def components(tiles,types):
    rest={(k%64,k//64) for k,v in enumerate(tiles) if v in types}
    groups=[]
    while rest:
        first=min(rest,key=lambda xy:(xy[1],xy[0]));rest.remove(first);q=[first]
        for x,z in q:
            for p in [(x-1,z),(x+1,z),(x,z-1),(x,z+1)]:
                if p in rest:rest.remove(p);q.append(p)
        x,z=zip(*q);groups.append({'cells':len(q),'box':[min(x)/2,min(z)/2,(max(x)+1)/2,(max(z)+1)/2]})
    return groups

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('rom',type=Path);p.add_argument('existing',type=Path);p.add_argument('output',type=Path);a=p.parse_args()
    read=compiler(a.source.resolve(),a.rom.resolve());world=json.loads(a.existing.read_text());report={}
    for id in [16,17,24,25,26,32,33,34,40,41]:
        g=read(id)
        if str(id) in world['areas']:assert bytes(g).hex()==world['areas'][str(id)]['grid'],id
        report[id]={'gridSha256':hashlib.sha256(g).hexdigest(),'classes':{k:components(g,v) for k,v in CLASSES.items()}}
        if id==34:report[id]['tileGrid']=bytes(g).hex()
    a.output.write_text(json.dumps(report,indent=2)+'\n')
    for i in report:print(i,{k:sum(g['cells'] for g in groups) for k,groups in report[i]['classes'].items() if groups})
