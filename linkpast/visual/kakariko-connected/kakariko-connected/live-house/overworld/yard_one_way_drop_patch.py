from pathlib import Path
HERE=Path(__file__).resolve().parent

def apply(s):
    if 'function yardEdgeTakeoff(' in s:return s
    def one(a,b):
        nonlocal s
        assert s.count(a)==1,(a[:170],s.count(a))
        s=s.replace(a,b,1)
    one('function edgeTakeoff(from,to,m,dt,walk){',
        (HERE/'yard-drop-motion.js').read_text()+'''\nfunction edgeTakeoff(from,to,m,dt,walk){
 if(to.drop?.yard)return yardEdgeTakeoff(from,to,m,dt,walk);''')
    one('function edgeTick(f,dt){','function edgeTick(f,dt){\n if(f.yard)return yardEdgeTick(f,dt);')
    one(' return {hit,ownsTerrain};',
        ''' function dropPlan(p,x,z){
  if(!bounds(p.x,p.z,.25)||!inside(p.x,p.z)||!hit(x,z,.16))return null;
  const dx=x-p.x,dz=z-p.z,v=Math.hypot(dx,dz);
  if(v<1e-7)return null;
  const u=dx/v,w=dz/v;
  const cross=(a,b,c,d)=>a*d-b*c;
  function first(edges,min,max){
   let found=null;
   for(const e of edges){
    if(p.x<e.lo[0]-max||p.x>e.hi[0]+max||p.z<e.lo[1]-max||p.z>e.hi[1]+max)continue;
    const tx=e.b[0]-e.a[0],tz=e.b[1]-e.a[1],D=cross(u,w,tx,tz);
    if(Math.abs(D)<1e-9)continue;
    if(u*e.n[0]+w*e.n[1]<.52)continue;
    const ax=e.a[0]-p.x,az=e.a[1]-p.z,d=cross(ax,az,tx,tz)/D,h=cross(ax,az,u,w)/D;
    if(d<min||d>max||h<0||h>1||found&&d>=found.d)continue;
    found={d,x:p.x+u*d,z:p.z+w*d};
   }
   return found;
  }
  const edge=first(crest,.002,.34);
  if(!edge||lift(edge.x,edge.z)<.50)return null;
  const toe=first(foot,edge.d-.015,edge.d+.60);
  if(!toe)return null;
  return {crest:{x:edge.x,z:edge.z},x:toe.x+u*.25,z:toe.z+w*.25,dx:u,dz:w};
 }
 return {hit,ownsTerrain,dropPlan};''')
    one('  hillOwnsTerrain:(x,z)=>models[0].contact.ownsTerrain(x,z),',
        '  hillOwnsTerrain:(x,z)=>models[0].contact.ownsTerrain(x,z),\n  hillDropPlan:(p,x,z)=>models[0].contact.dropPlan(p,x,z),')
    one(' function step(p,dx,dz){\n  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.055));let q=p;',
        ''' let hillDropIntent=null;
 function maybeDropYard(p,x,z){
  if(ledgeRockSolid(x,z,.16))return null;
  const plan=southMesa.hillDropPlan(p,x,z);
  if(!plan||!canStand(plan.x,plan.z,.19)||deep(at(plan.x,plan.z))||shallow(at(plan.x,plan.z)))return null;
  const h=height(plan.x,plan.z);
  if(!Number.isFinite(h)||p.y-h<.48||p.y-h>1.25)return null;
  const now=globalThis.performance?.now()??0;
  const recent=hillDropIntent&&now-hillDropIntent.last<100&&
    Math.hypot(plan.crest.x-hillDropIntent.x,plan.crest.z-hillDropIntent.z)<.20;
  if(!recent)hillDropIntent={x:plan.crest.x,z:plan.crest.z,since:now,last:now};
  else hillDropIntent.last=now;
  if(now-hillDropIntent.since<140)return {...p,reason:'Hold toward the edge to drop'};
  hillDropIntent=null;
  return {x:plan.x,z:plan.z,y:h,reason:'',drop:{yard:plan,fromY:p.y,t0:now}};
 }
 function step(p,dx,dz){
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.055));let q=p;''')
    one("   if(!canStand(x,z))return {...q,reason:southMesa.hillHit(x,z,.16)?'Hill edge':",
        "   if(!canStand(x,z))return maybeDropYard(q,x,z)??{...q,reason:southMesa.hillHit(x,z,.16)?'Hill edge':")
    return s

if __name__=='__main__':
    import sys
    p=Path(sys.argv[1]);before=p.read_text();after=apply(before)
    if before!=after:p.write_text(after)
