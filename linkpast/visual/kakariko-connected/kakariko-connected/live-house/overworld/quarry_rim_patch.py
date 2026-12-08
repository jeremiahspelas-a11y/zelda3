"""Round the registered quarry's existing dirt lip, welding its original water.

Apply after the quarry and underlay are installed. Uses the collision/grade
stations for the horizontal crest; the short radius runs only into the basin.
Neither the water level, original atlas nor any movement/grid bytes are edited.
"""
import json
import math
from pathlib import Path

MARK='/* Quarry rounded rim v1 · authoritative crest */'
RADIUS=.18
STEPS=5

def record(s,token):
    pos=s.index(token)+len(token)
    value,count=json.JSONDecoder().raw_decode(s[pos:])
    return pos,value,count

def fit_rim(rows, elevation, floor):
    """Return packed cliff and water vertices/indices for the existing parts."""
    west=[];east=[]
    for z,w,wy,e,ey in rows:
        available=max(0.,e-w)
        # Take zero width at the two joins, and keep a vertical exposure even
        # when the crest is unusually close to the surface near Smithy.
        wr=min(RADIUS,available*.235,max(0.,wy-elevation-.04)*.50)
        er=min(RADIUS,available*.235,max(0.,ey-elevation-.04)*.50)
        west.append((w,wy,z,wr,+1))
        east.append((e,ey,z,er,-1))
    ring=west+east[-2:0:-1]  # one genuinely shared vertex at either end
    cv=[];cf=[];cache={}
    def vertex(x,y,z):
        key=tuple(round(a,7) for a in (x,y,z))
        if key not in cache:
            cache[key]=len(cv);cv.append(key)
        return cache[key]
    def face(a,b,c):
        if a!=b and b!=c and c!=a:
            cf.append((a,b,c))
    sections=[]
    for x,y,z,r,sign in ring:
        profile=[]
        for i in range(STEPS+1):
            t=math.pi*i/(2*STEPS)
            profile.append(vertex(x+sign*r*math.sin(t),y-r*(1-math.cos(t)),z))
        profile.append(vertex(x+sign*r,floor,z))
        sections.append(profile)
    for a,b in zip(sections,sections[1:]+sections[:1]):
        for i in range(len(a)-1):
            face(a[i],b[i],a[i+1]);face(a[i+1],b[i],b[i+1])
    wv=[(round(x+sign*r,7),elevation,z)
        for pair in zip(west,east) for x,y,z,r,sign in pair]
    wf=[]
    for j in range(len(rows)-1):
        a=j*2
        if wv[a]!=wv[a+1]:wf.append((a,a+2,a+1))
        if wv[a+2]!=wv[a+3]:wf.append((a+1,a+2,a+3))
    return cv,cf,wv,wf

def apply(s):
    if MARK in s:return s
    _,rows,_=record(s,'const QUARRY=')
    i,_,n=record(s,'const QUARRY_RENDER=')
    s=s[:i]+json.dumps(rows,separators=(',',':'))+s[i+n:]
    i,d,n=record(s,'const data=')
    cliff=next(p for p in d['parts'] if p[0]=='east bank vertical cliff')
    water=next(p for p in d['parts'] if p[0]=='east lake')
    y=water[1][0][1];floor=min(p[1] for p in cliff[1])
    cliff[1],cliff[2],water[1],water[2]=fit_rim(rows,y,floor)
    s=s[:i]+json.dumps(d,separators=(',',':'))+s[i+n:]
    a=' const cache=new Map();\n  function vertex(x,z,bankSide,stairSide,eastSide){'
    b=MARK+'''
  const cache=new Map();
  function vertex(x,z,bankSide,stairSide,eastSide){'''
    assert s.count(a)==1
    s=s.replace(a,b,1)
    old='   const packed=[x,Y,z,1,1,1,mat,...normal];'
    new='''   // The exact terrain crest meets the horizontal tangent of the rounded lip.
   if(R&&Math.abs(x-R[0])<1e-7) {Y=R[1];normal=[0,1,0];}
   const packed=[x,Y,z,1,1,1,mat,...normal];'''
    assert s.count(old)==1
    return s.replace(old,new,1)

if __name__=='__main__':
    import sys
    p=Path(sys.argv[1]);original=p.read_text();fixed=apply(original)
    if original!=fixed:p.write_text(fixed)
