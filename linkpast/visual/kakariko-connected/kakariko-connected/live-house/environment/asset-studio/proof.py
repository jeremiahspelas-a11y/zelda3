"""Render review images from the same private triangle buffers as the viewer."""
from pathlib import Path
import math,json,sys
import numpy as np
from PIL import Image,ImageDraw,ImageFont

out=Path(sys.argv[1])
a=Image.open(sys.argv[2]).convert('RGB')
study=json.loads((out/'studio.json').read_text())
def draw(m,tilt,yaw,Sx=240):
 W=H=Sx
 p=np.array(m['p']).reshape(-1,3)
 C=np.array(m['c']).reshape(-1,3)
 n=np.array(m['n']).reshape(-1,3)
 x,y,z=p.T
 h=max(y)-min(y)
 y=y-h*.39
 xx=x*np.cos(yaw)-z*np.sin(yaw)
 zz=x*np.sin(yaw)+z*np.cos(yaw)
 s=W/(max(np.ptp(x),np.ptp(y),np.ptp(z),1)*1.44)
 Q=np.column_stack((W/2+xx*s,H/2+(zz*np.sin(tilt)-y*np.cos(tilt))*s,y*np.sin(tilt)+zz*np.cos(tilt)))
 im=np.empty((H,W,3),np.uint8);im[:]=[27,48,40]
 L=np.clip(n@np.array([-.35,.84,.42]),0,1)
 C=C*np.expand_dims(.68+.44*L,1)*255
 depth=np.full((H,W),-100.)
 for i in range(0,len(Q),3):
  q=Q[i:i+3];A,B,C0=q
  lo=np.maximum(0,np.floor(q[:,:2].min(axis=0)).astype(int))
  hi=np.minimum([W,H],np.ceil(q[:,:2].max(axis=0)).astype(int))
  if min(hi-lo)<=0:continue
  ax,ay,_=A-C0;bx,by,_=B-C0
  d=ax*by-ay*bx
  if abs(d)<1e-8:continue
  X,Y=np.meshgrid(np.arange(lo[0],hi[0])+.5-C0[0],np.arange(lo[1],hi[1])+.5-C0[1])
  f=(X*by-Y*bx)/d;g=(Y*ax-X*ay)/d;b=1-f-g
  z=f*A[2]+g*B[2]+b*C0[2];r=np.s_[lo[1]:hi[1],lo[0]:hi[0]]
  old=depth[r];ok=(f>=0)&(g>=0)&(b>=0)&(z>old)
  old[ok]=z[ok]
  vals=f[...,None]*C[i]+g[...,None]*C[i+1]+b[...,None]*C[i+2]
  im[r][ok]=np.clip(vals[ok],0,255).astype(np.uint8)
 return Image.fromarray(im)
board=Image.new('RGB',(792,936),'#17251f');d=ImageDraw.Draw(board)
font=ImageFont.truetype('DejaVuSans.ttf',18)
for x,t in [(15,'Sprite only'),(214,'Existing model'),(414,'New studio study'),(612,'Study from side')]:d.text((x,12),t,fill='#fff3d7',font=font)
for count,(id,obj) in enumerate(study.items()):
 obj.update(json.loads((out/f'{id}-geometry.json').read_text()))
 sprite=a.crop(obj['crop'])
 sprite.save(out/f'{id}.png',optimize=True)
 boxes={'sprite':(math.radians(obj['angle']),0),'front':(.04,0),'side':(.06,math.pi/2),'top':(1.566,0),'orbit':(.49,.62)}
 if id=='door':boxes['inside']=(.11,math.pi-.44)
 for version in ('base','trial'):
  if version not in obj:continue
  for tag,view in boxes.items():
   render=draw(obj[version],*view)
   render.save(out/f'{id}-{version}-{tag}.png',optimize=True)
   if version=='trial' and 'hinge' in obj:
    m=obj[version]; h=obj['hinge']; first=m['movingStart']//3
    p=np.array(m['p']).reshape(-1,3).copy(); n=np.array(m['n']).reshape(-1,3).copy()
    X=p[first:,0].copy()-h['x']; Z=p[first:,2].copy()-h['z']
    angle=math.radians(h['degrees']); c=math.cos(angle);s=math.sin(angle)
    p[first:,0]=h['x']+X*c-Z*s;p[first:,2]=h['z']+X*s+Z*c
    nx=n[first:,0].copy();nz=n[first:,2].copy()
    n[first:,0]=nx*c-nz*s;n[first:,2]=nx*s+nz*c
    draw(dict(p=p.ravel(),n=n.ravel(),c=m['c']),*view).save(out/f'{id}-trial-open-{tag}.png',optimize=True)
 if count<4:
  y=46+count*222
  factor=int(min(172/sprite.width,172/sprite.height)) or 1
  src=sprite.resize((sprite.width*factor,sprite.height*factor),Image.Resampling.NEAREST)
  board.paste(src,(15+(175-src.width)//2,y+(181-src.height)//2))
  for x,v,p in [(205,'base','sprite'),(402,'trial','sprite'),(599,'trial','side')]:
   f=Image.open(out/f'{id}-{v}-{p}.png')
   board.paste(f.resize((181,181),Image.Resampling.LANCZOS),(x,y))
  d.text((18,y+186),obj['name'],fill='#e4eedf',font=font)
board.save(out/'boards.png',optimize=True)

# Isolate the door in one review sheet: compare the source, the matching
# tilt, the turned frame, and the side in a phone-readable 2x2 layout.
tiles=[('Original sprite','door.png'),('Sprite angle','door-trial-sprite.png'),
       ('3/4 view','door-trial-orbit.png'),('Side view','door-trial-side.png')]
if (out/'door-trial-side.png').exists():
    proof=Image.new('RGB',(600,640),'#17251f')
    grid=ImageDraw.Draw(proof)
    for q,(title,name) in enumerate(tiles):
        x=(q%2)*300;y=(q//2)*320
        grid.text((x+25,y+17),title,fill='#fff3d7',font=font)
        m=Image.open(out/name)
        m.thumbnail((260,260))
        if q==0:
            lod=min(260//m.width,260//m.height)
            m=m.resize((m.width*lod,m.height*lod),Image.Resampling.NEAREST)
        proof.paste(m,(x+150-m.width//2,y+168-m.height//2))
    proof.save(out/'door-sprite-angle-review.png',optimize=True)
