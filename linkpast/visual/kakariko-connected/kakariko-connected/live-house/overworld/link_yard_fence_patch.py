"""Dress one proven native fence, preserving every ground and behavior sample."""
from pathlib import Path

def install(s):
    here=Path(__file__).resolve().parent
    anchor='function makeWideLight(meta,bytes,legacyGround=()=>null,oakMode=null,propCatalog=null,vestibuleData=null){'
    a='const fence=moatFenceCells.has(key)||routeFences.has(key)||eastPocket?.fenceOwns(i,j);'
    b='if(WIDE_LIGHT.moatFence.chunks[s.id])environmentKit(s,WIDE_LIGHT.moatFence.chunks[s.id],v,put,null,wideLight.height).fence();'
    for old,new in (
      (anchor,(here/'link-yard-fence.js').read_text()+'\n'+anchor),
      (a,a[:-1]+'||linkYardFenceOwns(i,j,k);'),
      (b,b+'\n    if(s.id===44)environmentKit(s,LINK_YARD_FENCE,v,put,null,wideLight.height).fence();')):
        assert s.count(old)==1,(old,s.count(old))
        s=s.replace(old,new,1)
    return s
