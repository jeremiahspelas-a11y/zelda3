"""Ground the usable house/well/cellar fixtures on their rendered floor."""
from pathlib import Path
def apply(s):
 if 'includeFixtureFloor=false' in s:return s
 def one(a,b):
  nonlocal s
  assert s.count(a)==1,(a[:140],s.count(a))
  s=s.replace(a,b,1)
 one(' const floor=(i,j)=>{',' const floor=(i,j,includeFixtureFloor=false)=>{')
 one('  const a=upper[j*64+i],b=lower[j*64+i];','''  const a=upper[j*64+i],b=lower[j*64+i];
  if(includeFixtureFloor&&(a>=0x58&&a<=0x5c||a>=0x70&&a<=0x77))return 1;''')
 one('  const k=m.floor(i,j),x=s.ox+i*.5,z=s.oz+j*.5;','  const k=m.floor(i,j,true),x=s.ox+i*.5,z=s.oz+j*.5;')
 one('   const n=m.floor(i+dx,j+dz);','   const n=m.floor(i+dx,j+dz,true);')
 one('''   const prop=(n===0&&m.upper[(j+dz)*64+i+dx]>=0x58&&m.upper[(j+dz)*64+i+dx]<=0x77);
   if(prop){
    floorFace(x+dx*.5,z+dz*.5,x+dx*.5+.5,z+dz*.5+.5,y,y,y,y,stone,14);
    continue;
   }
''','')
 one('m.rim-.03);\n  box(x-.39','m.rim);\n  box(x-.39')
 one(" const pots=s=>[49,51].map(j=>({source:[51,j],x:s.ox+52*CELL,z:projectZ(s.oz,s.oz+(j+1)*CELL),radius:.33}));",
  """ const pots=s=>[49,51].map(j=>{
  const x=s.ox+52*CELL,z=projectZ(s.oz,s.oz+(j+1)*CELL);
  // The stone faces under the native pot pads emit at datum - .026.
  return {source:[51,j],x,z,y:floorAt(s,x,z)-.026,radius:.33};
 });""")
 one("return [{room:85,index:0,x,y:.39,z:z+.46,front:z+.81,width:.88,depth:.70}];",
     "return [{room:85,index:0,x,y:castleCellar85.floorAt(scene,x,z+.46),z:z+.46,front:z+.81,width:.88,depth:.70}];")
 one("z:(p.n+p.f)*.5,y:h.y,source:[37,43+i*2]","z:(p.n+p.f)*.5,y:h.y+.002,source:[37,43+i*2]")
 one("dungeonDrops.push({...p,at,id,y:indoorPotFloor(p.x,p.z)})","dungeonDrops.push({...p,at,id})")
 one("breakDungeonPotAt(p.x,indoorPotFloor(p.x,p.z),p.z,at);","breakDungeonPotAt(p.x,p.y,p.z,at);")
 one("if(c&&!dungeonLoot.open(47,c.index)&&Math.cos(linkYaw)<-.57)\n      return {label:'Open chest',call:()=>takeDungeonChest({...c,room:47,y:westWell.rim,front:c.z+.29,width:.78,depth:.55})};",
     """const chest=c?{...c,room:47,y:westWell.rim,front:c.z+.29,width:.78,depth:.55}:null;
     if(chest&&!dungeonLoot.open(47,chest.index)&&dungeonChestReach(walker,chest,linkYaw))
      return {label:'Open chest',call:()=>takeDungeonChest(chest)};""")
 # Reject interactions from a wrong elevation/open pit on every chest.
 one("function dungeonChestReach(w,c,heading){","function dungeonChestReach(w,c,heading){\n if(w.drop||!Number.isFinite(c.y))return false;")
 return s
if __name__=='__main__':
 import sys
 p=Path(sys.argv[1]);p.write_text(apply(p.read_text()))
