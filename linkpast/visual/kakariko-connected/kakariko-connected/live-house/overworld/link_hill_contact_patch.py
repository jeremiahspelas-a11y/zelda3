from pathlib import Path
HERE=Path(__file__).resolve().parent

def apply(s):
    if 'function makeYardContact(' in s:return s
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:150],s.count(a))
        s=s.replace(a,b,1)
    one('const LAYERED_CLIFF_COURSES=',(HERE/'link-hill-contact.js').read_text()+'\nconst LAYERED_CLIFF_COURSES=')
    one(' const inside=(x,z)=>contains(crest,x,z);',''' const inside=(x,z)=>contains(crest,x,z);
 const contact=s.sheer?makeYardContact(foot,crest,inRange,inside,(x,z)=>contains(foot,x,z),liftAt):null;''')
    one(' return {inside,grade,face,emit,wall,intersects};',
        ' return {inside,grade,face,emit,wall,intersects,contact};')
    one('  hillContains:(x,z)=>models[0].inside(x,z),','''  hillContains:(x,z)=>models[0].inside(x,z),
  hillHit:(x,z,r)=>models[0].contact.hit(x,z,r),
  hillProjected:(x,z)=>models[0].contact.projected(x,z),''')
    one(' const ledgeRockSolid=(x,z)=>{\n  if(x<102||x>114||z<51||z>56)return false;',
        ' const ledgeRockSolid=(x,z,r=0)=>{\n  if(x<102-r||x>114+r||z<51-r||z>56+r)return false;')
    one('if(Math.abs(x-p.x)<=.47&&Math.abs(z-p.z)<=.47&&\n    !propRemoved(rec)&&ledgeRockHit(p.poly,x-p.x,z-p.z))return true;',
        '''if(Math.abs(x-p.x)<=.47+r&&Math.abs(z-p.z)<=.47+r&&
    !propRemoved(rec)&&ledgeRockDisc(p.poly,x-p.x,z-p.z,r))return true;''')
    one(' function staticSolid(x,z){',''' // Replace only projected ground/face flags in the immediate yard collar.
 // Props, house stamps, trees, water, fences and every other screen retain
 // their native collision. Keep the original source bytes for comparison.
 const replaceYardProjection=(i,j,k)=>{
  if(!(k===1||k===2||k>=0x10&&k<=0x13||k>=0x18&&k<=0x1b||k>=0x28&&k<=0x2f))return false;
  const x=X+(i+.5)*.5,z=Z+(j+.5)*.5;
  if(x<84||x>117||z<37||z>58)return false;
  const f=feature(i,j);
  if(f===3||f===5||f===6||f===7||f===8)return false;
  if(x>=104.55&&x<=111.1&&z>=42.25&&z<=49.10)return false;
  return southMesa.hillProjected(x,z);
 };
 function staticSolid(x,z){''')
    one('  if(ledgeRockSolid(x,z))return true;\n  if(ledgeRockProjection(x,z,k))return false;',
        '  if(ledgeRockSolid(x,z)||southMesa.hillHit(x,z,0))return true;\n  if(ledgeRockProjection(x,z,k)||replaceYardProjection(i,j,k))return false;')
    one(' function canStand(x,z,r=.16){\n  return !eastPocket',
        ' function canStand(x,z,r=.16){\n  return !southMesa.hillHit(x,z,r)&&!ledgeRockSolid(x,z,r)&&!eastPocket')
    one("if(!canStand(x,z))return {...q,reason:deep(k)?'Deep water · swimming not wired':oakHit",
        "if(!canStand(x,z))return {...q,reason:southMesa.hillHit(x,z,.16)?'Hill edge':ledgeRockSolid(x,z,.16)?'Rock':deep(k)?'Deep water · swimming not wired':oakHit")
    return s

if __name__=='__main__':
    import sys
    p=Path(sys.argv[1])
    before=p.read_text()
    result=apply(before)
    if result!=before:p.write_text(result)
