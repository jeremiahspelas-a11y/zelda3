"""Use one measured water plane at the moat and its connected channels, with a physical rounded cap."""
from pathlib import Path
import json
ROOT=Path(__file__).resolve().parent
def apply(s,fit):
 if 'const MOAT_BANK_FIT=' in s:return s
 def one(a,b):
  nonlocal s
  assert s.count(a)==1,(a[:125],s.count(a))
  s=s.replace(a,b,1)
 one('function makeWideLight(', 'const MOAT_BANK_FIT='+json.dumps(fit,separators=(',',':'))+';\n'+(ROOT/'moat-bank.js').read_text()+'\nfunction makeWideLight(')
 one(' const {origin:[X,Z]}=meta,terraceHeight=',' const {origin:[X,Z]}=meta,moat=makeMoatBank(MOAT_BANK_FIT,meta.origin,meta.bridge,stone,eastChannel),terraceHeight=')
 one(' const waterAt=(i,j)=>{const fit=waterDrop?.override(i,j);if(fit!=null)return fit;',' const waterAt=(i,j)=>{const fit=waterDrop?.override(i,j);if(fit!=null)return fit;if(moat.waterAt(i,j)||moat.underAt(i,j))return moat.level;')
 # Grade function and renderer remain the same for original cells, bridge
 # tops use their own deck height. Only the bank projection uses the new bed.
 one(' const staticBlocked=(x,z)=>(!geometryOwnsYardTerrain(x,z)&&deep(at(x,z)))||staticSolid(x,z);',''' const staticBlocked=(x,z)=>(!geometryOwnsYardTerrain(x,z)&&deep(at(x,z)))||staticSolid(x,z)||moat.projectedAt(...grid(x,z));
 moat.register({
  crest:(x,z)=>vertex(Math.round((x-X)*2),Math.round((z-Z)*2)),
  continueWater:(i,j)=>deep(cell(i,j))||shallow(cell(i,j)),
  allowLip:(i,j)=>!solid(cell(i,j))&&feature(i,j)<2&&!moatFenceCells.has(j*N+i)&&
    !bridgeRole(X+(i+.5)*.5,Z+(j+.5)*.5)&&!deckAt(i,j)
 });''')
 one('return !southMesa.hillHit(x,z,r)&&!ledgeRockSolid','return !moat.bankHit(x,z,r)&&!southMesa.hillHit(x,z,r)&&!ledgeRockSolid')
 one("reason:southMesa.hillHit(x,z,.16)?'Hill edge'", "reason:moat.bankHit(x,z,.16)?'Dirt bank':southMesa.hillHit(x,z,.16)?'Hill edge'")
 one('const k=cell(i,j),c=color(i,j,k),wet=deep(k)||shallow(k),floor=surface(i,j);','''const moatWet=moat.fits(i,j)&&moat.waterAt(i,j),moatUnder=moat.underAt(i,j);
   if(moatWet||moatUnder){moat.surface(i,j,put);moat.bank(i,j,detail);}
   if(moatWet&&!moatUnder){
    if(deep(cell(i,j)))southMesa.islandCap(i,j,put);
    continue;
   }
   const k=cell(i,j),c=color(i,j,k),wet=deep(k)||shallow(k),floor=surface(i,j);''')
 one('if(styled&&(wet||eastWater||underStone)){','if(!moatUnder&&styled&&(wet||eastWater||underStone)){')
 one('if(!styled&&eastWater)put(floor.map','if(!moatUnder&&!styled&&eastWater)put(floor.map')
 one('else if((!wet||!styled)&&!eastWater)put(floor,','else if((!wet||!styled)&&(!eastWater||moatUnder))put(floor,')
 one('if(wet&&!(deep(f)||shallow(f))||pit(k)&&!pit(f)){',
     'if(wet&&!moatUnder&&!(deep(f)||shallow(f)||moat.waterAt(i+ix,j+jz)||moat.underAt(i+ix,j+jz))||pit(k)&&!pit(f)){')
 one('if(!plateOnly&&!vestCell(i+ix,j+jz)&&!mesaFace&&!castle', 'if(!plateOnly&&!moat.waterAt(i+ix,j+jz)&&!moat.underAt(i+ix,j+jz)&&!vestCell(i+ix,j+jz)&&!mesaFace&&!castle')
 one('return {castleLower,castleFeet,castleWallTrace,','return {moat,castleLower,castleFeet,castleWallTrace,')
 # Lengthen the existing bridge's real slab sides and underside across its
 # extended wet span. The rail run and walking geometry stay unchanged.
 one('return meta.bridge;\n }\n function bridgeRole', 'return {...meta.bridge,channel:MOAT_BANK_FIT.bridgeSpan};\n }\n function bridgeRole')
 one('drawBridgeKit(WIDE_LIGHT.bridge,wideLight.height,put,s)', 'drawBridgeKit({...WIDE_LIGHT.bridge,channel:MOAT_BANK_FIT.bridgeSpan},wideLight.height,put,s)')
 one('kind=mat>=192.&&mat<195.?mat-128.', 'kind=mat>=192.&&mat<197.?mat-128.')
 one('vec3 N=normalize(normal+vec3(.00001));bool roofCap', 'bool moatPaint=kind>66.5&&kind<68.5;vec3 N=normalize(normal+vec3(.00001));bool roofCap')
 # Reuse a live detailed water material / stratified bank material. The
 # encoded kind cannot be reassigned directly (it is a varying).
 ins='void main(){if(portalDrawMode>.5)'
 i=s.index(ins)
 fragment=s[i:]
 import re
 fragment=re.sub(r'\bkind\b','kind0',fragment)
 fragment=fragment.replace('bool moatPaint=kind0>','bool moatPaint=kind>').replace('&&kind0<68.5;','&&kind<68.5;float kind0=moatPaint?(kind<67.5?6.25:11.):kind;')
 a='if((!(homeBank||mesaCollar||mesaTop)||referenceMode&&worldBuildingGround<.5)&&N.y>.43'
 assert fragment.count(a)==1
 fragment=fragment.replace(a,'if((!moatPaint||referenceMode)&&(!(homeBank||mesaCollar||mesaTop)||referenceMode&&worldBuildingGround<.5)&&N.y>.43')
 # Limit replacement to the one main fragment shader.
 stop=s.index('`',i)
 # The first closing template delimiter is after the fragment program.
 s=s[:i]+fragment[:fragment.index('`')]+s[stop:]
 return s
if __name__=='__main__':
 import sys
 p=Path(sys.argv[1]);p.write_text(apply(p.read_text(),json.loads(Path(sys.argv[2]).read_text())))
