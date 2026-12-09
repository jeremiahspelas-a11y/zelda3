"""Stage trajectory/controller changes without changing native clips or pickup latch."""
from pathlib import Path
HERE=Path(__file__).parent
def edit(s,a,b):
 if s.count(a)!=1:raise ValueError((a[:120],s.count(a)))
 return s.replace(a,b,1)
def apply(s):
 if 'function heldThrowStart' in s:return s
 s=edit(s,"./young/actor.js?motion=continuous-pickup1","./young/actor.js?motion=prop-throw-arc1")
 s=edit(s,'function dungeonThrowStep(', (HERE/'flight.js').read_text()+'\nfunction dungeonThrowStep(')
 s=edit(s,"  const dx=Math.sin(linkYaw),dz=Math.cos(linkYaw);\n  dungeonCue('dungeon.pot.throw');dungeonFlight={x,z,y,dx,dz,t:0,px:x,pz:z,py:y,scale,last:dungeonNow()};",
  "  const aim=dungeonPendingPot?.heading??linkYaw;\n  dungeonCue('dungeon.pot.throw');dungeonFlight={...heldThrowStart({x,y,z},aim,'pot',dungeonNow()),scale};")
 s=edit(s,"dungeonPendingPot={mode:'throw'};dirty=true;return true;", "dungeonPendingPot={mode:'throw',heading:linkYaw};dirty=true;return true;")
 s=edit(s,"if(event==='prop.throw'&&a?.mode==='throw'){dungeonPendingPot=null;releaseDungeonPot(profile);}","if(event==='prop.throw'&&a?.mode==='throw'){releaseDungeonPot(profile);dungeonPendingPot=null;}")
 s=edit(s,"    const f=dungeonFlight,n=dungeonThrowStep(f,Math.max(0,Math.min(.05,(now-f.last)*.001)),indoorPotFits,indoorPotFloor);\n    if(n.done){breakDungeonPotAt(n.px,indoorPotFloor(n.px,n.pz),n.pz,now,n.py);dungeonFlight=null;}\n    else{dungeonFlight={...n,last:now};mesh.pottery({x:n.px,y:n.py,z:n.pz},f.scale??.80);}",
 """    const f=dungeonFlight,n=heldThrowAdvance(f,now,(_q,x,z)=>indoorPotFits(x,z),indoorPotFloor);
    if(n.done){if(n.hit!=='out')breakDungeonPotAt(n.px,n.ground,n.pz,now,n.py);dungeonFlight=null;}
    else{dungeonFlight=n;mesh.pottery({x:n.px,y:n.py,z:n.pz},f.scale??.80);}
""".rstrip())
 s=edit(s,"propPending={mode:'throw',o:propHeld};","propPending={mode:'throw',o:propHeld,heading:linkYaw};")
 start=s.index("   const o=propHeld,p=carriedAt(propHeld,profile);")
 end=s.index("   dungeonCue('dungeon.pot.throw');msg('Thrown');", start)
 s=s[:start]+"""   const o=propHeld,p=carriedAt(propHeld,profile),aim=propPending.heading??linkYaw;
   propHeld=null;propPending=null;touchActor?.setCarrying(false);
   propFlight={...heldThrowStart(p,aim,o.kind,now),o};
"""+s[end:]
 s=edit(s,' function addPropBreak(o,yaw,now,duration,landed=false){',""" function throwTerrain(x,z){
  if(wideLight?.isWide(x,z))return wideLight.height(x,z);
  const a=areaAt(x,z);return a?areaHeight(a,x,z):walkWorld.height(x,z);
 }
 function flyingOutdoorClear(q,x,z,y){
  const g=throwTerrain(q.px,q.pz),h=throwTerrain(x,z);
  if(!Number.isFinite(g)||!Number.isFinite(h))return false;
  if(h>y+.08&&h-g>.20)return false;
  const step=walkWide({x:q.px,y:g,z:q.pz},x-q.px,z-q.pz);
  return !!step.drop||!step.reason;
 }
 function addPropBreak(o,yaw,now,duration,landed=false){""")
 s=edit(s,"   const {o,from,to,start,until,arc,yaw}=propFlight,t=Math.max(0,Math.min(1,(now-start)/(until-start)));\n   const p=flightPosition(from,to,t,arc);\n   if(t<1){",
 """   const f=heldThrowAdvance(propFlight,now,flyingOutdoorClear,throwTerrain);
   const {o,heading}=f,p={x:f.px,y:f.py,z:f.pz};
   if(!f.done){
    propFlight=f;dirty=true;""")
 s=edit(s,"const spin=t*(o.kind==='bush'?3.1:o.kind==='stone'?2.0:1.4)","const spin=f.age*(o.kind==='bush'?5.4:o.kind==='stone'?3.6:2.8)")
 s=edit(s,"   if(t===1){addPropBreak({...o,...to,v:null},yaw,now,345,true);propFlight=null;}",
  "   if(f.done){if(f.hit!=='out')addPropBreak({...o,x:p.x,y:f.ground,z:p.z,impactY:p.y,v:null},heading,now,345,true);propFlight=null;dirty=true;}")
 return s
def actor(s):
 if 'function propThrowDrawBack(' in s:return s
 a=" const guardChain=['raise'"
 i=s.index(a)
 s=s[:i]+""" // Add a visible preparation to the existing OoT throw. At release the
 // source clip owns both hands again, so launch and carry use the same socket.
 function propThrowDrawBack(t){return t<.073?Math.sin(Math.PI*.5*Math.max(0,t)/.073):Math.max(0,1-(t-.073)/(.130/.74-.073))**2;}
"""+s[i:]
 s=edit(s,"key==='land'?2.65:1;","key==='land'?2.65:key==='propThrow'?.74:1;")
 # Measured on native model: .130 s is forward hand extension. The old
 # .30 s clip marker fired while the arms were already back in recovery.
 s=edit(s,"key==='propThrow'?{at:.30,event:'prop.throw'}","key==='propThrow'?{at:.130/.74,event:'prop.throw'}")
 s=edit(s,'   floor=Infinity;\n   const edgeRoll=',"""   if(carrying&&liveMode==='propThrow'&&shot&&pickupTarget&&marker?.event!=='prop.throw'){
    const pull=propThrowDrawBack(shot.time);
    if(pull>.005){
     hands[0].getWorldPosition(holdL);hands[1].getWorldPosition(holdR);
     gripAt.copy(holdL).add(holdR).multiplyScalar(.5);
     const rear=.24*pull/S,lift=.095*pull/S;
     gripAt.z-=rear;gripAt.y+=lift;
     armPickup.fit(gripAt,pickupTarget.spread/S,Math.min(.94,pull*1.16));
    }
   }
   floor=Infinity;
   const edgeRoll=""")
 return s
if __name__=='__main__':
 import sys
 h,a=map(Path,sys.argv[1:3]);H,A=apply(h.read_text()),actor(a.read_text())
 h.write_text(H);a.write_text(A)
