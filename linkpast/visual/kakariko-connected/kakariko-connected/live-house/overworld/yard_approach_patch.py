"""Let the whole real Link's House plateau own its terrain approach."""
from pathlib import Path

def apply(s):
    if '/* Full plateau owns the ledge approach. */' in s:return s
    old=''' function ownsTerrain(x,z){
  if(!bounds(x,z,1.74))return false;
  return !!closest(foot,x,z,1.70)||!!closest(crest,x,z,1.48)||
    (!inside(x,z)&&outer(x,z));
 }'''
    new=''' function ownsTerrain(x,z){
  /* Full plateau owns the ledge approach. */
  if(!bounds(x,z,1.74))return false;
  // The erased projection extends well onto the shelf. Do not let a
  // strip of the ROM collision field reappear outside a thin rim collar.
  // Beyond the base a local buffer still ends before the next landform.
  return outer(x,z)||!!closest(foot,x,z,1.70);
 }'''
    assert s.count(old)==1
    s=s.replace(old,new,1)
    prev="""  const near=closest(upper?crest:foot,x,z,r+1e-6);
  return !!near&&lift(near[1],near[2])>.23;"""
    edge="""  // At a notch corner the nearest segment may be the ramp; do not
  // let that hide neighboring raised segments within the player's radius.
  for(const e of upper?crest:foot){
   if(x<e.lo[0]-r||x>e.hi[0]+r||z<e.lo[1]-r||z>e.hi[1]+r)continue;
   const near=yardSegmentDist2(x,z,e.a,e.b);
   if(near[0]<=r*r&&lift(near[1],near[2])>.23)return true;
  }
  return false;"""
    assert s.count(prev)==1
    return s.replace(prev,edge,1)

if __name__=='__main__':
    import sys
    path=Path(sys.argv[1]);before=path.read_text();after=apply(before)
    if before!=after:path.write_text(after)
