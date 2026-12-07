"""Share the fitted, working door and its threshold among verified cottages."""
from pathlib import Path
HERE=Path(__file__).resolve().parent

def apply(s):
    if 'function cottageDoorRegistry(' in s:
        return s
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:110],s.count(a))
        s=s.replace(a,b,1)
    one('function linkHomeDoorMesh(room,m,h,turn,v,start,end){',
        (HERE/'cottage_door_rollout.js').read_text()+'\nfunction linkHomeDoorMesh(room,m,h,turn,v,start,end){')
    one(' const sx=1.26,sy=1.26,sz=.94, angle=',
        " const sx=1.26*(room.half/.59),sy=room.model.form==='canvas'?1.025:room.model.form==='coven'?1.195:1.26,sz=.94, angle=")
    a=s.index("  if(p.id!=='link-home')jamb(F,y+.025,hw,1.46,trim,dark);")
    b=s.index("  if(p.form!=='coven'&&(!linkHomeHollowShell||!cut)){",a)
    s=s[:a]+'''  const fittedDoor=COTTAGE_ROM.some(d=>d.id===p.id);
  if(!fittedDoor){
   jamb(F,y+.025,hw,1.46,trim,dark);
   if(p.form==='plank'||p.form==='estate'){
    block(x-hw-.045,x-hw+.015,y+.045,y+1.42,F-.80,F-.015,wood,5);
    block(x-hw-.071,x-hw-.043,y+.85,y+.926,F-.71,F-.62,metal,45);
   }
  }
'''+s[b:]
    one("   if(p.model.id==='link-home'&&homeDoor){\n    if(clearDoor&&(q.z-p.door)*(z-p.door)<=0&&!homeDoor.passable(now()))",
        """   const state=homeDoor?.doorFor?.(p.model.id)??(p.model.id==='link-home'?homeDoor:null);
   if(state){
    if(clearDoor&&(q.z-p.door)*(z-p.door)<=0&&!state.passable(now()))""")
    one("    if(isInside&&linkHomeFloorBlocked(p,x,z,radius))", "    if(isInside&&p.model.id==='link-home'&&linkHomeFloorBlocked(p,x,z,radius))")
    one(' const linkHomeDoor=makeLinkHomeDoor();',' const linkHomeDoor=cottageDoorRegistry(makeLinkHomeDoor());')
    one("  const p=findLinkHome();if(!p)return null;\n  const dx=walker.x-p.x,dz=walker.z-p.door;",
        """  const p=exteriorCottages()?.limits.find(p=>Math.abs(walker.x-p.x)<.83&&walker.z>p.door-.57&&walker.z<p.door+1.40);
  if(!p)return null;
  const door=linkHomeDoor.doorFor?.(p.model.id)??linkHomeDoor;
  const dx=walker.x-p.x,dz=walker.z-p.door;""")
    for a,b in [('if(linkHomeDoor.moving(performance.now()))','if(door.moving(performance.now()))'),
                ('if(linkHomeDoor.target()&&Math.abs(dz)<.23)','if(door.target()&&(Math.abs(dz)<.23||dz<0&&dx<.10))'),
                ("return {label:linkHomeDoor.target()?'Close door':'Open door'","return {label:door.target()?'Close door':'Open door'"),
                ('linkHomeDoor.toggle(performance.now());dirty=true;refresh();return true;','door.toggle(performance.now());dirty=true;refresh();return true;')]:
        one(a,b)
    one('  const home=findLinkHome();\n  if(home&&Math.hypot(walker.x-home.x,walker.z-home.door)<22){\n   if(!linkHomeLoad&&!linkHomeLoadError)warmLinkHome();',
        '''  const home=findLinkHome(),cottageDoors=exteriorCottages()?.limits??[];
  if(cottageDoors.some(p=>Math.hypot(walker.x-p.x,walker.z-p.door)<25)&&!linkHomeLoad&&!linkHomeLoadError)warmLinkHome();
  if(home&&Math.hypot(walker.x-home.x,walker.z-home.door)<22){''')
    one('   drawLinkHomeDoor(gl,attr,restore,home);\n  }','''  }
  for(const door of cottageDoors)if(worldBoxVisible([[door.x-1.25,door.y-.18,door.door-1.2],
    [door.x+1.25,door.y+2.1,door.front+.16]],view))drawLinkHomeDoor(gl,attr,restore,door);''')
    one(' let linkHomeGL=null,linkFloorGL=null,', ' let linkHomeGL=new Map(),linkFloorGL=null,')
    one('  if(!linkHomeGL||linkHomeGL.gl!==gl){',
        '  const id=p.model.id;\n  if(linkHomeGL.get(id)?.gl!==gl){')
    one('   linkHomeGL={gl,a,b,leaf:new Float32Array((m.p.length-m.movingStart)/3*10),angle:-1};',
        '''   const sill=gl.createBuffer(),trim=cottageDoorSill(p);
   gl.bindBuffer(gl.ARRAY_BUFFER,sill);gl.bufferData(gl.ARRAY_BUFFER,trim,gl.STATIC_DRAW);
   linkHomeGL.set(id,{gl,a,b,sill,trim:trim.length/10,leaf:new Float32Array((m.p.length-m.movingStart)/3*10),angle:-1});''')
    one('  const t=performance.now(),angle=linkHomeDoor.state(t),q=linkHomeGL;',
        '  const door=linkHomeDoor.doorFor(id),t=performance.now(),angle=door.state(t),q=linkHomeGL.get(id);')
    one('if(linkHomeDoor.moving(t))dirty=true;', 'if(door.moving(t))dirty=true;')
    one('  linkHomeDrawBuffer(gl,attr,q.a,m.movingStart/3);','  linkHomeDrawBuffer(gl,attr,q.sill,q.trim);\n  linkHomeDrawBuffer(gl,attr,q.a,m.movingStart/3);')
    one("if(shell&&shell.model.id!=='link-home'){drawCottageRoom(gl,attr,restore,shell);return true;}",
        "if(shell&&shell.model.id!=='link-home'){drawCottageRoom(gl,attr,restore,shell);drawLinkHomeDoor(gl,attr,restore,shell);return true;}")
    return s

if __name__=='__main__':
    import sys
    p=Path(sys.argv[1]);p.write_text(apply(p.read_text()))
