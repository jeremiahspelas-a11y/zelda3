"""Fit source rooms to three existing Kakariko envelopes. Never write the baseline."""
from pathlib import Path
from PIL import Image
import json,math,shutil,heapq
here=Path(__file__).resolve().parent
root=here.parent.parent
dest=root/'kakariko-reference/private-site/dist/house-fit'
dest.mkdir(exist_ok=True)
data=json.loads((root/'kakariko-reference/verify-data.json').read_text())
rom=json.loads((here.parent/'data/world.json').read_text())
parts={x[0]:x[1] for x in data['parts']}
ports={x['id']:x for x in rom['portals']}
out={}
def shell(name):
 v=parts[name+' walls']; x,y,z=zip(*v)
 return dict(x0=min(x),z0=min(z),x1=max(x),z1=max(z),y0=min(y),height=max(y)-min(y),ref=name)
def dc(name):
 x,y,z=zip(*parts[name+' door'])
 return (min(x)+max(x))/2
def rect(x,z,a,b):return [round(t,4) for t in (x,z,a,b)]
def make(key,title,buildings,rooms,doors,tests,note):
 def mid(box):return [(box[0]+box[2])/2,(box[1]+box[3])/2]
 # Room geometry and trim use actual building AABBs from V32; interior fit changes only this annex route.
 boundaries=[r['rect'] for r in rooms]
 anchors=[]
 for label,i,at,side,room in doors:
  assert side in ('N','S','E','W')
  p=ports[i]; anchors.append(dict(title=label,id=i,source=p['sourceTile'],spawn=p['spawn'],room=room,at=at,side=side))
 for i,r in enumerate(rooms):
  r['name']=r['name'];r['color']=r.get('color','#b18b60');r['mid']=mid(r['rect'])
  num=r['source']; b=r['crop']
  source=Image.open(here.parent/'data'/f'r{num}.png');source.crop(b).save(dest/f'{key}-{i}.png',optimize=True)
  r['sourceImage']=f'{key}-{i}.png'
  # Original object coordinates, clipped to source crop to avoid unused quadrants.
  # Furniture proxies fit with small clearance; underlay is redrawn, so there are no duplicated sprite props.
  items=[]
  for o in rom['rooms'][str(num)]['objects']:
   n=o['n'];x,z=o['x']*8,o['y']*8
   match=next((k for k in ['Bed','Table / Rock','Barrel','Bookshelf','Chest','Pot','Chair'] if k in n),None)
   if not match or not (b[0]+12<x<b[2]-12 and b[1]+12<z<b[3]-12):continue
   X,Z,G,H=r['rect']; sx=(G-X)/(b[2]-b[0]);sz=(H-Z)/(b[3]-b[1])
   a,d,h,c={'Bed':(27,29,.40,'#9e5b50'),'Table / Rock':(27,22,.52,'#8e5832'),'Barrel':(11,11,.36,'#936741'),'Bookshelf':(21,9,.76,'#5a3b1c'),'Chest':(19,14,.40,'#c7893d'),'Pot':(9,9,.28,'#917167'),'Chair':(9,9,.31,'#775034')}[match]
   u,v=X+(x-b[0])*sx,Z+(z-b[1])*sz
   rr=rect(u,v,min(u+a*sx,G-.13),min(v+d*sz,H-.13))
   if rr[2]-rr[0]>.05 and rr[3]-rr[1]>.05:items.append(dict(rect=rr,h=h,color=c,kind=match))
  r['items']=items
 out[key]=dict(join=(tests[0]['points'][3][1] if key=='elder' else tests[1]['points'][1][1] if key=='sweeper' else None),title=title,shells=buildings,rooms=rooms,doors=anchors,tests=tests,note=note)
def room(name,s,r,crop,color='#a47e58'):
 return dict(name=name,source=s,rect=r,crop=crop,color=color)
def within(s,a,b=None,c=None,d=None):
 return rect(a if a is not None else s['x0']+.13,b if b is not None else s['z0']+.13,c if c is not None else s['x1']-.13,d if d is not None else s['z1']-.13)
E=shell('north hall');S=shell('SW cottage');A=shell('SW annex');T=shell('south hall');I=shell('east lower cottage')
em=round((E['x0']+E['x1'])/2,3); ez=round((E['z0']+E['z1'])/2+.10,3);ex=[6.5,10.5]
sweep_x=round(dc('SW cottage'),3); sweep_seam=S['x1']; sweep_join=7.91
tavern_x=round(dc('south hall'),3); split=round(T['z0']+2.63,3)
def path(label,way,rooms):return dict(title=label,points=way,rooms=rooms)
make('elder',"Elder’s house",[E],[
 room('West room',242,within(E,None,None,em,E['z1']),[272,288,496,504]),
 room('East room',243,within(E,em,None,None,E['z1']),[16,288,240,504],'#aa895f')],
 [('West front door',13,[ex[0],E['z1']],'S',0),('East front door',14,[ex[1],E['z1']],'S',1)],
 [path('West door → east door',[[ex[0],E['z1']+.85],[ex[0],E['z1']],[ex[0],ez],[em,ez],[ex[1],ez],[ex[1],E['z1']],[ex[1],E['z1']+.85]],[0,1])],
 "Two room records, one house. The adjoining doorway is supported by the original opposite-facing side doors. The front slots are placed from the ROM x coordinates on the existing hall façade; the exact wall thickness and internal seam depth are inferred.")
make('sweeper',"Sweeper Lady’s house",[S,A],[
 room('Main room',264,within(S,None,None,sweep_seam,S['z1']),[16,288,240,504]),
 room('Hidden annex',264,within(A,sweep_seam,None,None,None),[284,330,490,492],'#806b54')],
 [('Front door',75,[sweep_x,S['z1']],'S',0)],
 [path('Front door → main room',[[sweep_x,S['z1']+.85],[sweep_x,S['z1']],[sweep_x,8.85]],[0]),
 path('Through the secret wall',[[sweep_x,8.85],[sweep_seam,sweep_join],[-3.27,8.68]],[0,1])],
 "The current cottage and its existing east annex are separate envelopes. The wall opening is shown as a conditional route, not an alternate exterior door. The annex fit is an interpretation of the source room, not proof of its original 3D dimensions.")
make('tavern',"Kakariko tavern",[T],[
 room('Public bar',259,within(T,None,split,None,T['z1']),[16,184,240,504]),
 room('Rear chest room',259,within(T,None,T['z0'],None,split),[16,24,240,174],'#9b7858')],
 [('South front door',66,[tavern_x,T['z1']],'S',0),('North rear door',67,[tavern_x,T['z0']],'N',1)],
 [path('South door → public bar',[[tavern_x,T['z1']+.85],[tavern_x,T['z1']],[tavern_x,T['z1']-2.0]],[0]),
 path('North door → rear room',[[tavern_x,T['z0']-.85],[tavern_x,T['z0']],[tavern_x,T['z0']+1.15]],[1])],
 "The two doors keep the ROM north–south relationship. The rear opening is proposed on the current shell; the working tavern still doesn’t have that architectural opening. A solid partition prevents an invented public route to the chest.")
make('inn',"Kakariko inn",[I],[
 room('Lodging',259,within(I,None,None,None,I['z1']),[272,288,496,504])],
 [('Lodging door',68,[round(dc('east lower cottage'),3),I['z1']],'S',0)],
 [path('Lodging door → aisle',[[dc('east lower cottage'),I['z1']+.8],[dc('east lower cottage'),I['z1']],[dc('east lower cottage'),I['z1']-2.6]],[0])],
 "Uses the same SNES room record as the tavern, but this entrance belongs to a separate shell in the village build. The sheet’s side-by-side packing is not a physical corridor.")
def blocked(x,z,room):
 return any(l-.12<x<u+.12 and t-.12<z<v+.12 for l,t,u,v in (o['rect'] for o in room['items']))
def clear_between(a,b,room):
 return all(not blocked(a[0]+(b[0]-a[0])*i/50,a[1]+(b[1]-a[1])*i/50,room) for i in range(51))
def routed(a,b,room):
 if clear_between(a,b,room):return [a,b]
 x0,z0,x1,z1=room['rect'];step=.125
 def toxy(ij):return (x0+ij[0]*step,z0+ij[1]*step)
 cells={(i,j) for i in range(1,math.floor((x1-x0)/step)) for j in range(1,math.floor((z1-z0)/step)) if not blocked(*toxy((i,j)),room)}
 def closest(p):return min((i for i in cells if clear_between(p,toxy(i),room)),key=lambda i:math.dist(p,toxy(i)))
 A,B=closest(a),closest(b)
 heap=[(0,0,A)];dist={A:0};parent={}
 while heap:
  _,g,p=heapq.heappop(heap)
  if p==B:break
  if g!=dist[p]:continue
  for i,j in [(1,0),(-1,0),(0,1),(0,-1),(1,1),(-1,1),(1,-1),(-1,-1)]:
   q=p[0]+i,p[1]+j;ng=g+(1.4142 if i and j else 1)
   if q not in cells or ng>=dist.get(q,1e9) or not clear_between(toxy(p),toxy(q),room):continue
   dist[q]=ng;parent[q]=p;heapq.heappush(heap,(ng+math.dist(q,B),ng,q))
 assert B==A or B in parent,room['name']
 trail=[B]
 while trail[-1]!=A:trail.append(parent[trail[-1]])
 raw=[a,*[toxy(i) for i in reversed(trail)],b];short=[a];i=0
 while i<len(raw)-1:
  j=len(raw)-1
  while j>i+1 and not clear_between(raw[i],raw[j],room):j-=1
  short.append(raw[j]);i=j
 return short
for k,b in out.items():
 for t in b['tests']:
  points=t['points'];rr=t['rooms'];fixed=[points[0]]
  for a,p in zip(points,points[1:]):
   mid=[(a[i]+p[i])*.5 for i in (0,1)]
   r=next((b['rooms'][i] for i in rr if b['rooms'][i]['rect'][0]<=mid[0]<=b['rooms'][i]['rect'][2] and b['rooms'][i]['rect'][1]<=mid[1]<=b['rooms'][i]['rect'][3]),None)
   if r is not None:
    if blocked(*p,r):
     raise ValueError((k,t['title'],p,r['name']))
    path=routed(a,p,r)
    assert all(clear_between(u,v,r) for u,v in zip(path,path[1:])),t['title']
    fixed.extend(path[1:])
   else:fixed.append(p)
  t['points']=[[round(n,4) for n in p] for p in fixed]
# Fit guides use current facade, and show world-map source door markers separately.
for k,b in out.items():
 ss=b['shells']
 for d in b['doors']:
  rr=b['rooms'][d['room']]['rect']; x,z=d['at']
  assert rr[0]<=x<=rr[2] and abs(z-(rr[1] if d['side']=='N' else rr[3]))<.001,(k,d)
 for r in b['rooms']:
  x,z,u,v=r['rect']
  assert any(s['x0']-.001<=x and s['z0']-.001<=z and u<=s['x1']+.001 and v<=s['z1']+.001 for s in ss),(k,r['name'])
 a,bx,*rest=b['rooms']+[None]
 if bx:
  X,Z,U,V=a['rect'];x,z,u,v=bx['rect']
  assert min(U,u)-max(X,x)<.001 or min(V,v)-max(Z,z)<.001,k
 assert all(all(math.isfinite(t) for t in xy) for p in b['tests'] for xy in p['points'])
(outf:=dest/'fit-data.js').write_text('const HOUSE_FIT='+json.dumps(out,separators=(',',':'))+';\n')
for f in ('index.html','fit.js','style.css'):shutil.copy2(here/f,dest/f)
print('4 shell fits, 6 facade anchors, 6 walkthrough paths, no overlapping room floors')
