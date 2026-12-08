"""Give existing bush and pot break events bounded, grounded 3D fragments."""
import argparse
from pathlib import Path

def apply(s):
    if 'const PROP_BURST_STEP=' in s:
        return s
    def one(a,b):
        nonlocal s
        assert s.count(a)==1, (a[:105],s.count(a))
        s=s.replace(a,b,1)
    one('const conn=(()=>{',Path(__file__).with_suffix('.js').read_text()+'\nconst conn=(()=>{')
    one("  dungeonShards.push({x,y,z,at:now});dungeonCue('dungeon.pot.shatter');dirty=true;",
        """  const floor=(X,Z)=>indoorPotFits(X,Z)?indoorPotFloor(X,Z):null;
  const fx=propBurstCreate({kind:'pot',x,y,z,impactY},linkYaw,now,floor,true);
  dungeonShards.push({fx});propBurstLimit(dungeonShards);
  dungeonCue('dungeon.pot.shatter');dirty=true;""")
    begin='   dungeonShards=dungeonShards.filter(o=>now-o.at<550);'
    next_='   for(let i=dungeonDrops.length-1;i>=0;i--){'
    old=s[s.index(begin):s.index(next_,s.index(begin))]
    one(old,"""   const movingShards=dungeonShards.length;
   dungeonShards=dungeonShards.filter(o=>now<o.fx.until);
   for(const o of dungeonShards)drawPropBurst(o.fx,now,(a,b,c,col)=>put([a,b,c,c],propShardNormal(a,b,c),col,0));
   if(movingShards)dirty=true;
""")
    one(' function breakDungeonPotAt(x,y,z,now){',
        """ function propShardNormal(a,b,c){
  const u=b.map((v,i)=>v-a[i]),w=c.map((v,i)=>v-a[i]);
  const n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=Math.hypot(...n)||1;
  return n.map(v=>v/l);
 }
 function breakDungeonPotAt(x,y,z,now,impactY=null){""")
    one('breakDungeonPotAt(n.px,indoorPotFloor(n.px,n.pz),n.pz,now);',
        'breakDungeonPotAt(n.px,indoorPotFloor(n.px,n.pz),n.pz,now,n.py);')
    # The renderer's shared quad callback would emit a redundant degenerate triangle.
    one('   for(const o of dungeonShards)drawPropBurst(o.fx,now,(a,b,c,col)=>put([a,b,c,c],propShardNormal(a,b,c),col,0));',
        '   for(const o of dungeonShards)drawPropBurst(o.fx,now,(a,b,c,col)=>{const n=propShardNormal(a,b,c);for(const p of [a,b,c])out.push(...p,...col,0,...n);});')
    one('  propPieces.push({...o,yaw,start:now,until:now+duration});',
        """  if(o.kind==='bush'){
   const floor=(x,z)=>{
    if(wideLight?.isWide(x,z))return wideLight.canStand(x,z,.075)?wideLight.height(x,z):null;
    const area=areaAt(x,z);
    if(area)return free(area,x,z,.075)?.y??null;
    return walkWorld.at(x,z)?.y??null;
   };
   const fx=propBurstCreate(o,yaw,now,floor,landed);
   propPieces.push({kind:o.kind,until:fx.until,fx});
  }else propPieces.push({...o,yaw,start:now,until:now+duration});
  propBurstLimit(propPieces);""")
    one('  for(const o of propPieces){\n   const t=',
        '  for(const o of propPieces){\n   if(o.fx){drawPropBurst(o.fx,now,put);continue;}\n   const t=')
    # A burst is often the only animation on screen; mark frame work until cleanup.
    one('  propPieces=propPieces.filter(o=>now<o.until);',
        '  if(propPieces.length)dirty=true;\n  propPieces=propPieces.filter(o=>now<o.until);')
    return s

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('index',type=Path)
    p.add_argument('--out',type=Path)
    a=p.parse_args()
    (a.out or a.index).write_text(apply(a.index.read_text()))
