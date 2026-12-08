"""Opaque castle ashlar finish. Preserve all authored floors and collisions."""
from pathlib import Path
HERE=Path(__file__).resolve().parent
def apply(s):
    # Update the renderer on checkpoints that already have the central and
    # adjacent room volumes. Keep all room links and limits identical.
    if 'Continuous opaque coursed ashlar' in s:
        return s
    for fn,start,end in [
        ('castle-central-room.js','// ROM room 97, from the inside edge','// Shared-plane fit for the two reciprocal side doors'),
        ('castle-joined-shell.js','// Shared-plane fit for the two reciprocal side doors','const conn=(()=>{'),
    ]:
        a=s.index(start);b=s.index(end,a)
        s=s[:a]+(HERE/fn).read_text()+'\n'+s[b:]
    # The engine reserves 64..127 as a packed surface flag. Use a new
    # encoded band exclusively for this castle finish, retaining that old flag.
    old='kind=mat>=64.?mat-64.:'
    assert s.count(old)==1
    s=s.replace(old,'kind=mat>=192.&&mat<195.?mat-128.:mat>=64.?mat-64.:',1)
    key='if(kind>63.5&&kind<64.5){'
    assert s.count(key)==1
    return s.replace(key,(HERE/'castle-running-bond.glsl').read_text()+key,1)

if __name__=='__main__':
    import sys
    p=Path(sys.argv[1]);p.write_text(apply(p.read_text()))
