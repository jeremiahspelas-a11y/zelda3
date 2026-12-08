"""Private build-time extraction: NTSC US chest records and placed pot secrets."""
import hashlib,json,sys
from pathlib import Path
SHA='6d4f10a8b10e10dbe624cb23cf03b88bb8252973'
def extract(path):
    b=Path(path).read_bytes()
    if len(b)%0x8000==512:b=b[512:]
    if hashlib.sha1(b).hexdigest()!=SHA:raise ValueError('Expected the original US SNES ROM')
    def read(addr,n=1):
        i=((addr>>16)&0x7f)*0x8000+(addr&0x7fff)
        return int.from_bytes(b[i:i+n],'little')
    rooms={}
    for i in range(168):
        a=0x81e96e+i*3
        r=read(a,2);item=read(a+2)
        rows=rooms.setdefault(str(r&0x7fff),[])
        rows.append({'index':len(rows),'item':item,'bigKey':bool(r&0x8000),'mask':256<<len(rows)})
    secrets={}
    for room in (47,85,260):
        pots={};p=0x810000|read(0x81db69+room*2,2)
        for j in range(64):
            t=read(p,2)
            if t==0xffff:break
            if t%2:raise ValueError('Misaligned secret')
            x,z=t//2%64,t//128
            pots[f'{x}:{z}']=read(p+2);p+=3
        secrets[str(room)]=pots
    fmt={'romSha1':SHA,'chests':rooms,'potSecrets':secrets}
    assert [x['item'] for x in rooms['47']]==[23,54,54,54,40]
    assert [rooms[str(r)][0]['item'] for r in (85,260)]==[18,18]
    assert not rooms.get('97') and secrets['85']=={'51:49':12,'51:51':12}
    return fmt
if __name__=='__main__':print(json.dumps(extract(sys.argv[1]),separators=(',',':')))
