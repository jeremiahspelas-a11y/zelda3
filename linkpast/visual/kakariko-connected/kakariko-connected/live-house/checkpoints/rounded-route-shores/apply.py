"""Inject the route shore corner fit into the assembled private shell."""
from pathlib import Path
import sys
HERE=Path(__file__).resolve().parent
MARK='/* Rounded route shores v1 */'

def apply(s):
    if MARK in s:return s
    def one(old,new):
        nonlocal s
        assert s.count(old)==1,(old[:80],s.count(old))
        s=s.replace(old,new,1)
    one('function makeMoatBank(plan,origin,bridge,stone,channelWater){',
        MARK+'\n'+(HERE/'shore.js').read_text()+'\nfunction makeMoatBank(plan,origin,bridge,stone,channelWater){')
    one(' const width=.23;\n function bankHit', ' const baseWidth=.23;let fitted={width:baseWidth,cells:new Map()};\n function bankHit')
    one('reach=Math.ceil((width+r)*2);','reach=Math.ceil((fitted.width+r)*2);')
    one('if(e.lip&&d2(x,z,e)<=((width+r)**2))return true;',
        'if(e.lip&&d2(x,z,e)<=(((e.width??baseWidth)+r)**2))return true;')
    one('''    if(lip){
     const place=key(u,v);
     if(!bins.has(place))bins.set(place,[]);
     bins.get(place).push(e);
    }
   }
  }
 }
 const level=plan.level,cap=.29;''','''   }
  }
  fitted=fitRoundRouteShore(edges,X,Z,allowLip,under);
  for(const [id,es] of edges)for(const e of es){
   if(!e.lip)continue;
   const u=Math.floor(((e[0][0]+e[1][0])*.5-X)*2),v=Math.floor(((e[0][1]+e[1][1])*.5-Z)*2),slot=key(u,v);
   if(!bins.has(slot))bins.set(slot,[]);
   bins.get(slot).push(e);
  }
 }
 const level=plan.level,cap=.29;''')
    one('''   const shape=[[0,0],[.018,.13],[.055,.235],[.105,cap],[.161,.222],[.208,.105],[width,0]];
   const p=(q,h,[off,y])=>[q[0]+n[0]*off,h+y,q[1]+n[1]*off];''','''   const width=e.width??baseWidth,kWidth=width/baseWidth;
   const shape=[[0,0],[.018,.13],[.055,.235],[.105,cap],[.161,.222],[.208,.105],[baseWidth,0]];
   const p=(q,h,[off,y])=>{
    const Q=(q===A?e.n0:e.n1)??n;
    return [q[0]+Q[0]*off*kWidth,h+y,q[1]+Q[1]*off*kWidth];
   };''')
    one('''   for(const [q,h,sign] of [[A,ha,-1],[B,hb,1]]){
    const normal=[(n[1]) * sign,0,-n[0]*sign];''','''   for(const [q,h,sign] of [[A,ha,-1],[B,hb,1]]){
    if(e.noCaps||(sign<0?e.skipStart:e.skipEnd))continue;
    const normal=[(n[1]) * sign,0,-n[0]*sign];''')
    one(''' function surface(i,j,put){
  const x=X+i*.5,z=Z+j*.5;
  const corner=(i,j)=>{''',''' function surface(i,j,put){
  const x=X+i*.5,z=Z+j*.5,r=fitted.cells.get(key(i,j));
  if(r){
   // Triangulate the water and fill the cut corner with earth. The new
   // wall, earth and flat water literally share their x/z sample positions.
   const D=[x+.25,level,z+.25],p=([a,b])=>[a,level,b];
   for(const [k,A] of r.polygon.entries()){
    const B=r.polygon[(k+1)%r.polygon.length];
    put([D,p(A),p(B),p(B)],[0,1,0],[.148,.354,.483],195);
   }
   for(const c of r.fits.values())for(let k=1;k<c.pts.length;k++){
    const [a,b]=[c.pts[k-1],c.pts[k]],A=[a[0],c.yy[k-1],a[1]],B=[b[0],c.yy[k],b[1]],P=[c.P[0],c.yp,c.P[1]];
    put([P,B,A,A],[0,1,0],[.47,.394,.275],196);
   }
   return;
  }
  const corner=(i,j)=>{''')
    one('return {register,waterAt,projectedAt,fits,underAt,bankHit,bank,surface,level,wet,under,edges};',
        'return {register,waterAt,projectedAt,fits,underAt,bankHit,bank,surface,level,wet,under,edges,roundAudit:()=>({width:fitted.width,cells:fitted.cells})};')
    return s

if __name__=='__main__':
    p=Path(sys.argv[1]);s=p.read_text();out=apply(s)
    if out!=s:p.write_text(out)
