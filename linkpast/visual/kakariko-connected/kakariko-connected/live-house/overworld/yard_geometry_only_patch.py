"""Discard the old terrain collision layer for the replaced yard shapes."""
from pathlib import Path

def apply(s):
    if 'const geometryOwnsYardTerrain=' in s:return s
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:160],s.count(a))
        s=s.replace(a,b,1)
    one(''' function projected(x,z){
  if(!bounds(x,z,1.43))return false;
  return !!closest(foot,x,z,1.24)||!!closest(crest,x,z,1.06);
 }
 return {hit,projected};''',''' function ownsTerrain(x,z){
  if(!bounds(x,z,1.74))return false;
  return !!closest(foot,x,z,1.70)||!!closest(crest,x,z,1.48)||
    (!inside(x,z)&&outer(x,z));
 }
 return {hit,ownsTerrain};''')
    one('hillProjected:(x,z)=>models[0].contact.projected(x,z),',
        'hillOwnsTerrain:(x,z)=>models[0].contact.ownsTerrain(x,z),')
    one(''' let ledgeRocks=null;
 const getLedgeRocks=()=>ledgeRocks??=fitLinkLedgeRocks(propCatalog,propCellProof,southMesa.hillContains,height);''',''' let ledgeRocks=null;
 const yardRockRemoved=new Set();
 // The prop catalog identifies the rendered objects and their sprite anchors.
 // Neither their bodies nor the lifted/returned state read the tile map.
 function yardObjectCells(rec){
  if(!isLinkLedgeRock(rec)||!propCatalog?.screens[44]?.includes(rec))return null;
  const [,u,v,w]=rec,keys=[];
  for(let j=v/8;j<(v+w)/8;j++)for(let i=u/8;i<(u+w)/8;i++)keys.push(j*N+i);
  return keys;
 }
 const getLedgeRocks=()=>ledgeRocks??=fitLinkLedgeRocks(propCatalog,yardObjectCells,southMesa.hillContains,height);
 const isYardRock=rec=>isLinkLedgeRock(rec)&&getLedgeRocks().records.has(rec);
 const canPickWorldProp=rec=>isYardRock(rec)?!yardRockRemoved.has(rec):canClearProp(rec);
 const worldPropRemoved=rec=>isYardRock(rec)?yardRockRemoved.has(rec):propRemoved(rec);
 const removeWorldProp=rec=>{
  if(!isYardRock(rec))return clearProp(rec);
  if(yardRockRemoved.has(rec))return false;
  yardRockRemoved.add(rec);return true;
 };
 const restoreWorldProp=rec=>isYardRock(rec)?yardRockRemoved.delete(rec):restoreProp(rec);''')
    one('!propRemoved(rec)&&ledgeRockDisc(p.poly,x-p.x,z-p.z,r)',
        '!yardRockRemoved.has(rec)&&ledgeRockDisc(p.poly,x-p.x,z-p.z,r)')
    a=s.index(' // Part of the old cliff projection lies under the re-sited feet.')
    b=s.index(' const eastPocketEntrance=',a)
    s=s[:a]+s[b:]
    a=s.index(' // Replace only projected ground/face flags in the immediate yard collar.')
    b=s.index(' function staticSolid(x,z){',a)
    s=s[:a]+''' // Terrain ownership comes from the rendered hill, not tile values.
 // Do not call the generic collision atlas fallback for owned terrain.
 // Unrelated existing objects (house, trees, fence, shrubs) keep their
 // old verified footprints; they cannot substitute for a rock or the cliff.
 const yardRockTerrain=(x,z)=>{
  if(x<102||x>114||z<51||z>56)return false;
  for(const p of getLedgeRocks().records.values())if(Math.abs(x-p.x)<.65&&Math.abs(z-p.z)<.65&&
    ledgeRockDisc(p.poly,x-p.x,z-p.z,.15))return true;
  return false;
 };
 const geometryOwnsYardTerrain=(x,z)=>southMesa.hillOwnsTerrain(x,z)||yardRockTerrain(x,z);
 const unrelatedYardObject=(i,j,k,x,z)=>{
  if(k===0x27||k===0x26||k===0x46||k===0x43)return solid(k);
  if(k>=0x50&&k<=0x5f)return !removedNativePropCells.has(j*N+i);
  if(feature(i,j)===5||feature(i,j)===7)return solid(k);
  if(x>=104.55&&x<=111.1&&z>=42.25&&z<=49.10)return solid(k);
  return false;
 };
'''+s[b:]
    one('''  if(ledgeRockSolid(x,z)||southMesa.hillHit(x,z,0))return true;
  if(ledgeRockProjection(x,z,k)||replaceYardProjection(i,j,k))return false;
  if((x>=102&&x<=114&&z>=51&&z<=56&&getLedgeRocks().sourceCells.has(j*N+i))||clearedCellar.has(j*N+i)||removedNativePropCells.has(j*N+i)||castleFront?.allows(x,z))return false;''',
        '''  if(ledgeRockSolid(x,z)||southMesa.hillHit(x,z,0))return true;
  if(x>=102&&x<=114&&z>=51&&z<=56&&getLedgeRocks().sourceCells.has(j*N+i))return false;
  if(yardRockTerrain(x,z))return false;
  if(southMesa.hillOwnsTerrain(x,z))return unrelatedYardObject(i,j,k,x,z);
  if(clearedCellar.has(j*N+i)||removedNativePropCells.has(j*N+i)||castleFront?.allows(x,z))return false;''')
    one(' const staticBlocked=(x,z)=>deep(at(x,z))||staticSolid(x,z);',
        ' const staticBlocked=(x,z)=>(!geometryOwnsYardTerrain(x,z)&&deep(at(x,z)))||staticSolid(x,z);')
    one('y-q.y)>(stairs(k)?.34:.24)', 'y-q.y)>(!geometryOwnsYardTerrain(x,z)&&stairs(k)?.34:.24)')
    one('cellarBushRemoved,canClearProp,clearProp,restoreProp,propRemoved,propPoint,staticSolid',
        'cellarBushRemoved,canClearProp:canPickWorldProp,clearProp:removeWorldProp,restoreProp:restoreWorldProp,propRemoved:worldPropRemoved,propPoint,staticSolid')
    return s

if __name__=='__main__':
    import sys
    path=Path(sys.argv[1])
    before=path.read_text()
    after=apply(before)
    if before!=after:path.write_text(after)
