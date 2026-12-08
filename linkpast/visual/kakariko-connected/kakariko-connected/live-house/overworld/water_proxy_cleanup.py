"""Remove collision-only 3D debug geometry where native shoreline art already owns the edge."""
from pathlib import Path

def apply(s):
 if 'function shoreProxyCell(' in s:return s
 def one(a,b):
  nonlocal s
  assert s.count(a)==1,(a[:140],s.count(a))
  s=s.replace(a,b,1)
 i=s.index('function makeWideLight(')
 s=s[:i]+'''// Bits from the native collision palette. Drawing and blocking are
// independent: these raw tile stubs never define the actual bank geometry.
function shoreProxyCell(i,j,water){
 for(let dz=-3;dz<=3;dz++)for(let dx=-3;dx<=3;dx++){
  if(dx*dx+dz*dz>10)continue;
  if(water(i+dx,j+dz))return true;
 }
 return false;
}
'''+s[i:]
 one(' function mesh(s,put,detail=put,plateOnly=false){',''' // Build lazily as chunks are rendered; every neighbor lookup uses the
 // full 512-square world, including across render-chunk edges.
 const shoreVisualCache=new Uint8Array(P);
 function shoreProxyHidden(i,j){
  const key=j*N+i;
  if(shoreVisualCache[key])return shoreVisualCache[key]===2;
  const hidden=shoreProxyCell(i,j,(u,v)=>u>=0&&u<N&&v>=0&&v<N&&
    (deep(cell(u,v))||shallow(cell(u,v))||moat.waterAt(u,v)||moat.underAt(u,v)||routeWet.has(v*N+u)));
  shoreVisualCache[key]=hidden?2:1;
  return hidden;
 }
 function mesh(s,put,detail=put,plateOnly=false){''')
 one('&&!castleFront?.carve(i,j)&&solid(k)&&!pit(k)&&dry(f)&&(!detailed||ledge)){',
     '&&!castleFront?.carve(i,j)&&solid(k)&&!pit(k)&&dry(f)&&(!detailed||ledge)&&!shoreProxyHidden(i,j)){')
 one('return {moat,castleLower,','return {moat,shoreProxyHidden,castleLower,')
 one("    if((s.id===16||s.id===17)&&(k===2||k===3)&&(ix+iz)%4===0){",'''    const shore=shoreProxyCell(ix,iz,(a,b)=>{
     const t=tile(s,s.ox+(a+.5)/2,s.oz+(b+.5)/2);
     if([8,9,10].includes(t))return true;
     return (s.id===26||s.id===34)&&quarryInterior(s.ox+(a+.5)/2,s.oz+(b+.5)/2);
    });
    if(shore&&!(s.id===40&&k===1))continue;
    if((s.id===16||s.id===17)&&(k===2||k===3)&&(ix+iz)%4===0){''')
 one("   if(moatWet&&!moatUnder){", "   if((moatWet&&!moatUnder)||(moatUnder&&deep(cell(i,j)))){")
 return s
if __name__=='__main__':
 import sys
 p=Path(sys.argv[1]);p.write_text(apply(p.read_text()))
