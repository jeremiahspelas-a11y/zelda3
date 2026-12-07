"""Render review images from the same private triangle buffers as the viewer."""
from pathlib import Path
import math,json,os,sys
import numpy as np
from PIL import Image,ImageDraw,ImageFont

out=Path(sys.argv[1])
source_image=Image.open(sys.argv[2]).convert('RGB')
study=json.loads((out/'studio.json').read_text())
texture=np.asarray(Image.open(out/'door-wood-atlas.png'))/255.
def woodshade(P,N,face,paint,region,contour,tilt,yaw):
 sat=lambda x:np.clip(x,0,1)
 def smooth(lo,hi,x):
  t=sat((x-lo)/(hi-lo));return t*t*(3-2*t)
 a=np.abs(N)
 x,y,z=P.T
 u=(x+.92)/1.84;v=(1.67-y)/1.75
 def sample(tile,u,v):
  S=texture.shape[0]
  u=(sat(u)*.96+.02)*S-.5;v=(sat(v)*.96+.02)*S-.5
  iu=u.astype('int32')+np.asarray(tile,dtype='int32')*S;iv=v.astype('int32')
  du=(u%1)[:,None];dv=(v%1)[:,None]
  return ((texture[iv,iu]*(1-du)+texture[iv,iu+1]*du)*(1-dv)+(texture[iv+1,iu]*(1-du)+texture[iv+1,iu+1]*du)*dv)**2.2
 w=a**7;w/=np.maximum(.0001,w.sum(axis=1))[:,None]
 coat=(sample(0,u,v)*w[:,2,None]+sample(np.where(N[:,0]>0,1,2),(z+.19)/.39,v)*w[:,0,None]+sample(3,u,(.20-z)/.39)*w[:,1,None])
 paint=np.where(paint<=.04045,paint/12.92,((paint+.055)/1.055)**2.4)
 ink=(1-smooth(.021,.043,paint.max(axis=1)))*(1-a.max(axis=1))*1.55
 strength=.055*(1-smooth(.9,1,a[:,2]))
 frame=(coat*(1-strength[:,None])+paint*strength[:,None])*(1-ink[:,None])+paint*ink[:,None]
 wrapped=contour[:,2]>.5
 wrapPaint=sample(0,(contour[:,0]+.92)/1.84,(1.67-contour[:,1])/1.75)
 frame[wrapped]=wrapPaint[wrapped]*(1-ink[wrapped,None])+paint[wrapped]*ink[wrapped,None]
 w=smooth(.5,.93,a[:,2])[:,None];leaf=paint*(1-w)+sample(4,u,v)*w
 base=np.where((region==1)[:,None],frame,np.where((region==2)[:,None],leaf,paint))
 X=x*(1-a[:,0])+z*a[:,0];Y=y*(1-a[:,1])+z*a[:,1]
 X[wrapped]=contour[wrapped,0];Y[wrapped]=contour[wrapped,1]
 kx=X-.15;ky=Y-.85
 offset=.014*np.sin(Y*5+X*4)+.009*np.sin(Y*12-X*9)+.055*np.exp(-7*np.hypot(kx*3.2,ky))*np.sin(np.arctan2(ky,kx)*2)
 b=(X+offset)*35+.24*np.sin(Y*23+X*18)
 grain=.46*np.sin(b*.77+.51*np.sin(X*22+Y*3))+.30*np.sin(6.283185*b)+.13*np.sin(6.283185*(b*2.7+.1*np.sin(Y*80)))
 metal=(region==0)|(region==9)|(region==11)
 dressed=(region>=6)&(region<9);glazed=region==7
 grain[dressed]=(.28*np.sin(x*91+y*59+np.sin(y*15))+.21*np.sin(z*44-x*36+y*48))[dressed]
 dark=1-smooth(.026,.12,base.max(axis=1))
 base*=1+(grain*np.where(dressed,.085,.26)*(~metal)*(1-dark*.60))[:,None]
 norm=lambda x:x/np.linalg.norm(x)
 K=norm(np.array([-.48,.69,.64]));F=norm(np.array([.69,.49,-.48]))
 E=np.array([math.cos(tilt)*math.sin(yaw),math.sin(tilt),math.cos(tilt)*math.cos(yaw)])
 face=face*np.where(face@E>=0,1.,-1.)[:,None]
 H=norm(K+E)
 diffuse=sat(face@K)*.76+sat(face@F)*.26
 micro=sat(face@H+grain*.044*(~metal))
 gloss=micro**(23+29*metal+grain*5)*(.060+.14*np.maximum(metal,dark*.42))
 newer=region>=5
 gloss[newer]=(micro**(np.where(metal|glazed,62,np.where(dressed,15,23))+grain*5)*np.where(metal|glazed,.24,np.where(dressed,.028,.060)))[newer]
 painted=region==10
 base[painted]=(paint*(1+.065*np.sin(x*114+y*51)*np.sin(y*139-x*24))[:,None])[painted]
 gloss[painted]=(sat(face@H)**36*.084)[painted]
 watery=region==12
 wave=.55*np.sin(x*14+z*5)+.45*np.sin(x*5-z*17)
 base[watery]=(paint*(1+.17*wave)[:,None])[watery]
 gloss[watery]=(sat(face@H+wave*.045)**32*.16)[watery]
 worn=region==13
 mottled=.5+.25*np.sin(x*9+z*5+np.sin(y*11))+.21*np.sin(z*14-y*7+x*4)
 pores=np.sin(x*124+z*69)*np.sin(y*154-x*97+z*22)
 speck=smooth(.35,.94,pores)*.75
 damp=smooth(.55,1,mottled)*(1-smooth(.15,.92,y))*.33
 base[worn]=(paint*(.91+.16*mottled-.11*speck)[:,None]*(1+damp[:,None]*(np.array([.67,.96,.61])-1)))[worn]
 gloss[worn]=(micro**17*.022)[worn]
 lit=base*(.53+diffuse)[:,None]+np.array([1.,.89,.71])*gloss[:,None]
 return np.where(lit<=.0031308,lit*12.92,1.055*np.maximum(lit,0)**(1/2.4)-.055)*255

def draw(m,tilt,yaw,Sx=240,cel=False,wood=False,registration=None):
 W=H=Sx
 p=np.array(m['p']).reshape(-1,3)
 C=np.array(m['c']).reshape(-1,3)
 if cel:C=np.where(C<=.04045,C/12.92,((C+.055)/1.055)**2.4)
 n=np.array(m['n']).reshape(-1,3)
 x,y,z=p.T
 h=max(y)-min(y)
 y=y-h*.39
 xx=x*np.cos(yaw)-z*np.sin(yaw)
 zz=x*np.sin(yaw)+z*np.cos(yaw)
 s=W/(max(np.ptp(x),np.ptp(y),np.ptp(z),1)*1.44)
 Q=np.column_stack((W/2+xx*s,H/2+(zz*np.sin(tilt)-y*np.cos(tilt))*s,y*np.sin(tilt)+zz*np.cos(tilt)))
 if registration:
  scale,ox,oy=registration
  Q=np.column_stack((ox+xx*scale,oy+(zz*np.sin(tilt)-(y+h*.39)*np.cos(tilt))*scale,Q[:,2]))
 im=np.empty((H,W,3),np.uint8);im[:]=[27,48,40]
 if cel:
  eye=np.array([math.cos(tilt)*math.sin(yaw),math.sin(tilt),math.cos(tilt)*math.cos(yaw)])
  n=n*np.where(n@eye>=0,1.,-1.)[:,None]
  K=np.array([-.47,.74,.48]);F=np.array([.67,.52,-.52])
  L=np.maximum(n@(K/np.linalg.norm(K)),.72*(n@(F/np.linalg.norm(F))))
  S=.48+.18*(L>=.22)+.22*(L>=.43)+.24*(L>=.73)
  C=C*S[:,None]
 else:
  L=np.clip(n@np.array([-.35,.84,.42]),0,1)
  C=C*np.expand_dims(.68+.44*L,1)*255
 depth=np.full((H,W),-100.)
 if wood:
  hit=np.full((H,W),-1);loc=np.zeros((H,W,3));uHit=np.zeros((H,W,3))
  anchors=np.zeros_like(p);w=np.asarray(m.get('wrap',[])).reshape(-1,3)
  anchors[w[:,0].astype(int),:2]=w[:,1:];anchors[w[:,0].astype(int),2]=1.
 if cel or wood:
  grain_pos=np.asarray(m.get('grainP',p)).reshape(-1,3)
  grain_norm=np.asarray(m.get('grainN',n)).reshape(-1,3)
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
  if wood:
   if not ok.any():continue
   old[ok]=z[ok]
   hit[r][ok]=i
   B0=np.stack([f,g,b],axis=-1)
   loc[r][ok]=(B0[ok]@grain_pos[i:i+3])
   uHit[r][ok]=B0[ok]@anchors[i:i+3]
   continue
  old[ok]=z[ok]
  vals=f[...,None]*C[i]+g[...,None]*C[i+1]+b[...,None]*C[i+2]
  if cel:
   pts=grain_pos[i:i+3]
   gn=grain_norm[i:i+3]
   P0=f[...,None]*pts[0]+g[...,None]*pts[1]+b[...,None]*pts[2]
   U=P0[...,0]*(1-abs(gn[0,0]))+P0[...,2]*abs(gn[0,0]);Y0=P0[...,1]
   w=41*U+.22*np.sin(9*Y0+10*U)+.15*np.sin(27*Y0-3*U)
   grain=np.clip((np.sin(6.283185*w)-.70)/.29,0,1)
   gate=np.clip((np.max(vals,axis=-1)-.022)/.045,0,1)
   fleck=.70+.30*np.sin(13*Y0+17*U)
   vals*=1-(.115*grain*gate*fleck)[...,None]
   vals=np.where(vals<=.0031308,12.92*vals,1.055*np.maximum(vals,0)**(1/2.4)-.055)*255
  im[r][ok]=np.clip(vals[ok],0,255).astype(np.uint8)
 if wood:
  visible=hit>=0;i=hit[visible]
  j=i*3
  region=np.asarray(m['surfaces'])[i] if 'surfaces' in m else np.where(j<m['frameWoodEnd'],1,np.where((j>=m['movingStart'])&(j<m['panelWoodEnd']),2,0))
  im[visible]=np.clip(woodshade(loc[visible],grain_norm[i],n[i],np.asarray(m['c']).reshape(-1,3)[i],region,uHit[visible],tilt,yaw),0,255).astype(np.uint8)
 return Image.fromarray(im)
board=Image.new('RGB',(792,936),'#17251f');d=ImageDraw.Draw(board)
font=ImageFont.truetype('DejaVuSans.ttf',18)
for x,t in [(15,'Sprite only'),(214,'Existing model'),(414,'New studio study'),(612,'Study from side')]:d.text((x,12),t,fill='#fff3d7',font=font)
for count,(id,obj) in enumerate(study.items()):
 if os.getenv('STUDIO_PROOF_ONLY') and id not in os.environ['STUDIO_PROOF_ONLY'].split(','):continue
 obj.update(json.loads((out/f'{id}-geometry.json').read_text()))
 sprite=Image.open(out/obj['sourceImage']).convert('RGB') if obj.get('sourceImage') else source_image.crop(obj['crop'])
 sprite.save(out/f'{id}.png',optimize=True)
 boxes={'sprite':(math.radians(obj['angle']),0),'front':(.04,0),'side':(.06,math.pi/2),'top':(1.566,0),'orbit':(.49,.62)}
 if id=='tree':boxes.update(understory=(-.28,.71))
 if id=='door' or obj.get('onlyStudy'):boxes.update(inside=(.11,math.pi-.44),backtop=(.61,math.pi-.33))
 for version in ('base','trial'):
  if version not in obj:continue
  for tag,view in boxes.items():
   m=obj[version]
   section=m.get('interior') if tag=='inside' and id=='watergate' else None
   if section:
    a,b=section['start'],section['end']
    cut=dict(m,p=m['p'][a:b],n=m['n'][a:b],c=m['c'][a:b],surfaces=m['surfaces'][a//3:b//3])
    for suffix in ('','-wood'):
     draw(cut,.90,.34,Sx=560,wood=True).save(out/f'{id}-{version}{suffix}-{tag}.png',optimize=True)
    continue
   if id=='watergate' and version=='trial' and tag=='orbit':view=(.49,-.65)
   render=draw(m,*view)
   render.save(out/f'{id}-{version}-{tag}.png',optimize=True)
   if obj.get('onlyStudy') and (version=='trial' or obj.get('hasBefore')):
    m=obj[version]
    draw(m,*view,Sx=560,wood=True).save(out/f'{id}-{version}-wood-{tag}.png',optimize=True)
    if 'parts' not in m:continue
    p=np.asarray(m['p']).reshape(-1,3).copy();n=np.asarray(m['n']).reshape(-1,3).copy()
    for h in m['parts']:
     a,b=h['start']//3,h['end']//3
     if obj['hinge'].get('motion')=='slide':
      p[a:b,0]+=h['sign']*obj['hinge']['distance'];continue
     t=math.radians(obj['hinge']['degrees']*h['sign']);co=math.cos(t);si=math.sin(t)
     X=p[a:b,0].copy()-h['x'];Z=p[a:b,2].copy()-h['z']
     p[a:b,0]=h['x']+X*co-Z*si;p[a:b,2]=h['z']+X*si+Z*co
     X=n[a:b,0].copy();Z=n[a:b,2].copy()
     n[a:b,0]=X*co-Z*si;n[a:b,2]=X*si+Z*co
    draw(dict(m,p=p.ravel(),n=n.ravel(),grainP=m['p'],grainN=m['n']),*view,Sx=560,wood=True).save(out/f'{id}-trial-wood-open-{tag}.png',optimize=True)
   if version=='trial' and id=='door':
    draw(obj[version],*view,cel=True).save(out/f'{id}-trial-cel-{tag}.png',optimize=True)
    m=obj[version]; h=obj['hinge']; first=m['movingStart']//3
    wp=np.asarray(m['p']).reshape(-1,3).copy()
    wn=np.asarray(m['n']).reshape(-1,3).copy()
    end=m['panelFaceEnd']//3; half=(end+first)//2
    wp[first:half,2]=h['leafFace'];wp[half:end,2]=h['leafBack']
    wn[first:half]=[0,0,1];wn[half:end]=[0,0,-1]
    wood=dict(m,p=wp.ravel(),n=wn.ravel(),grainP=wp.ravel(),grainN=wn.ravel())
    draw(wood,*view,Sx=620,wood=True).save(out/f'{id}-{version}-wood-{tag}.png',optimize=True)
    p=np.array(m['p']).reshape(-1,3).copy(); n=np.array(m['n']).reshape(-1,3).copy()
    X=p[first:,0].copy()-h['x']; Z=p[first:,2].copy()-h['z']
    angle=math.radians(h['degrees']); c=math.cos(angle);s=math.sin(angle)
    p[first:,0]=h['x']+X*c-Z*s;p[first:,2]=h['z']+X*s+Z*c
    nx=n[first:,0].copy();nz=n[first:,2].copy()
    n[first:,0]=nx*c-nz*s;n[first:,2]=nx*s+nz*c
    posed=dict(m,p=p.ravel(),n=n.ravel(),c=m['c'],grainP=m['p'],grainN=m['n'])
    draw(posed,*view).save(out/f'{id}-trial-open-{tag}.png',optimize=True)
    draw(posed,*view,cel=True).save(out/f'{id}-trial-cel-open-{tag}.png',optimize=True)
    p=wp.copy();n=wn.copy();X=wp[first:,0]-h['x'];Z=wp[first:,2]-h['z']
    p[first:,0]=h['x']+X*c-Z*s;p[first:,2]=h['z']+X*s+Z*c
    nx=wn[first:,0];nz=wn[first:,2]
    n[first:,0]=nx*c-nz*s;n[first:,2]=nx*s+nz*c
    wood=dict(wood,p=p.ravel(),n=n.ravel())
    draw(wood,*view,Sx=620,wood=True).save(out/f'{id}-trial-wood-open-{tag}.png',optimize=True)
 if count<4:
  y=46+count*222
  factor=int(min(172/sprite.width,172/sprite.height)) or 1
  src=sprite.resize((sprite.width*factor,sprite.height*factor),Image.Resampling.NEAREST)
  board.paste(src,(15+(175-src.width)//2,y+(181-src.height)//2))
  for x,v,p in [(205,'base','sprite'),(402,'trial','sprite'),(599,'trial','side')]:
   f=Image.open(out/f'{id}-{v}-{p}.png')
   board.paste(f.resize((181,181),Image.Resampling.LANCZOS),(x,y))
  d.text((18,y+186),obj['name'],fill='#e4eedf',font=font)
if not os.getenv('STUDIO_PROOF_ONLY'):board.save(out/'boards.png',optimize=True)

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

# Curated door-family reference cards, from the same private overworld.
for name,box in {
 'palace':(1814,1568,1866,1600),
 'watergate':(1884,3758,1939,3833),
 'hera':(2269,88,2323,143),
 'eastern':(3902,1548,3957,1609),
 'desert':(266,3212,326,3294),
 'mountain':(1796,909,1865,972),
}.items():
 source_image.crop(box).save(out/f'reference-{name}.png',optimize=True)


if (out/'watergate-geometry.json').exists():
 models=json.loads((out/'watergate-geometry.json').read_text())
 source=Image.open(out/'watergate.png').convert('RGB')
 k=3; canvas=max(390,source.height*k+32)
 left=(canvas-source.width*k)//2; top=(canvas-source.height*k)//2
 origin=study['watergate']['at']
 reg=(48,left+origin[0]*k,top+origin[1]*k)
 tilt=math.radians(study['watergate']['angle'])
 photos=[draw(models[v],tilt,0,Sx=canvas,wood=True,registration=reg) for v in ('base','trial')]
 plate=Image.new('RGB',(canvas,canvas),'#1b3028')
 plate.paste(source.resize((source.width*k,source.height*k),Image.Resampling.NEAREST),(left,top))
 over=photos[1].copy(); crop=(left,top,left+source.width*k,top+source.height*k)
 over.paste(Image.blend(photos[1].crop(crop),plate.crop(crop),.38),(left,top))
 sheet=Image.new('RGB',(canvas*2,2*(canvas+29)+14),'#17251f'); d=ImageDraw.Draw(sheet)
 for i,(label,img) in enumerate(zip(('Original sprite','Previous proportions','Fitted 3D model','Model with original overlaid'),(plate,photos[0],photos[1],over))):
  X=(i%2)*canvas;Y=(i//2)*(canvas+29)
  d.text((X+15,Y+7),label,font=font,fill='#fff3d7')
  sheet.paste(img,(X,Y+29))
 sheet.save(out/'watergate-proportion-check.png',optimize=True)


if (out/'watergate-geometry.json').exists():
 current=json.loads((out/'watergate-geometry.json').read_text())['trial']
 cutoff=current.get('detailStart')
 if cutoff:
  previous=dict(current)
  for key in ('p','n','c'):previous[key]=previous[key][:cutoff]
  previous['surfaces']=previous['surfaces'][:cutoff//3]
  sheet=Image.new('RGB',(790,440),'#17251f');note=ImageDraw.Draw(sheet)
  for i,(label,model) in enumerate([('Before · fitted stone',previous),('After · dark joints and contours',current)]):
   X=i*395;note.text((X+12,10),label,font=font,fill='#fff3d7')
   sheet.paste(draw(model,.52,.57,Sx=395,wood=True),(X,36))
  sheet.save(out/'watergate-detail-check.png',optimize=True)


if (out/'watergate-geometry.json').exists():
 model=json.loads((out/'watergate-geometry.json').read_text())
 if model['trial'].get('fit',{}).get('approachEndRow')==3903.5:
  ruler=Image.new('RGB',(820,445),'#17251f'); note=ImageDraw.Draw(ruler)
  for i,(v,label) in enumerate((('base','Previous, cropped at the approach'),('trial','Full causeway and south stairs'))):
   X=i*410;note.text((X+13,12),label,font=font,fill='#fff3d7')
   # A shared camera and scale make the extension, and unchanged arch, apparent.
   picture=draw(model[v],.26,.98,Sx=410,wood=True,registration=(38,205,223))
   ruler.paste(picture,(X,35))
  ruler.save(out/'watergate-length-check.png',optimize=True)


plain=out/'watergate-comparison.tmp.json'
if plain.exists():
 current=json.loads((out/'watergate-geometry.json').read_text())['trial']
 compared=json.loads(plain.read_text())
 former,flat=compared['unweathered'],compared['flat']
 board=Image.new('RGB',(840,460),'#17251f');d=ImageDraw.Draw(board)
 for i,(name,mesh) in enumerate((('Earlier stone finish',former),('Rounded and weathered',flat))):
  x=i*420;d.text((x+14,12),name,font=font,fill='#fff3d7')
  board.paste(draw(mesh,.38,.61,Sx=420,wood=True),(x,36))
 board.save(out/'watergate-weather-check.png',optimize=True)


if plain.exists():
 board=Image.new('RGB',(880,474),'#17251f');d=ImageDraw.Draw(board)
 for i,(name,mesh) in enumerate((('Before: low rim around the carved panel',compared['beforeCrown']),('After: raised rim, same panel height',current))):
  x=i*440;d.text((x+14,12),name,font=font,fill='#fff3d7')
  picture=draw(mesh,.56,.44,Sx=440,wood=True,registration=(73,151,343))
  board.paste(picture,(x,32))
 board.save(out/'watergate-roof-check.png',optimize=True)


if plain.exists() and 'looseRoof' in compared:
 sheet=Image.new('RGB',(880,474),'#17251f'); d=ImageDraw.Draw(sheet)
 for i,(name,mesh) in enumerate((('Before: open joint',compared['looseRoof']),('After: roof seats into the wall',current))):
  x=i*440;d.text((x+14,12),name,font=font,fill='#fff3d7')
  picture=draw(mesh,.26,1.24,Sx=440,wood=True,registration=(62,113,325))
  sheet.paste(picture,(x,32))
 sheet.save(out/'watergate-roof-seam.png',optimize=True)


if plain.exists() and current.get('sourceTrace',{}).get('lowerBands'):
 im=Image.new('RGB',(1050,645),'#17251f');d=ImageDraw.Draw(im)
 crop=Image.open(out/'watergate.png').convert('RGB')
 # Zoom in enough to see each riser. Left and middle use the sprite camera;
 # right is lower and off-center to make their physical rise legible.
 cut=(14,115,82,150); scale=4; x0,y0=32,76
 im.paste(crop.crop(cut).resize((272,140),Image.Resampling.NEAREST),(x0,y0))
 fit=current['fit'];native=fit['origin'];angle=math.radians(fit['angle'])
 reg=(fit['ppu']*scale, x0+(native[0]-1872-cut[0])*scale, y0+(native[1]-3758-cut[1])*scale)
 near=draw(current,angle,0,Sx=350,wood=True,registration=reg)
 im.paste(near,(350,0))
 yaw,pitch,S=.39,.36,105
 target=np.mean([x['z1'] for x in current['stairs']['lower']])
 oblique=draw(current,pitch,yaw,Sx=350,wood=True,registration=(
    S,175+target*math.sin(yaw)*S,190-target*math.cos(yaw)*math.sin(pitch)*S))
 im.paste(oblique,(700,0))
 for i,title in enumerate(('Original sprite: lower approach','3D: same angle and scale','3D: pillars and level rails')):
  d.rectangle((i*350,0,i*350+349,40),'#17251f')
  d.text((i*350+14,12),title,font=font,fill='#fff3d7')
 for i,b in enumerate(current['sourceTrace']['lowerBands']):
  y=y0+(b['row']+1-3758-cut[1])*scale
  d.line(((x0+192,y),(x0+208,y)),fill='#ffd88f',width=2)
  d.text((x0+211,y-7),str(4-i),font=font,fill='#ffe4a8')
  d.line(((350+x0+192,y),(350+x0+208,y)),fill='#ffd88f',width=2)
  d.text((350+x0+211,y-7),str(4-i),font=font,fill='#ffe4a8')
 m=current['stairs']['masonry']
 if m:
  d.line((14,335,1034,335),fill='#496257',width=1)
  d.text((16,352),'Center cut through the actual mesh',font=font,fill='#fff3d7')
  # Intersect each closed component with x=0; screen uses true equal
  # horizontal and vertical scale rather than an illustrative redraw.
  def section(part,fill):
   points=set()
   for v in np.asarray(current['p'][part['start']:part['end']]).reshape(-1,3,3):
    for j,a in enumerate(v):
     b=v[(j+1)%3]
     if a[0]*b[0]<0:
      _,y,z=a+(b-a)*(-a[0]/(b[0]-a[0]))
      points.add((round(z,8),round(y,8)))
   # Every masonry component is convex.
   q=sorted(points)
   def cross(o,a,b):return (a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0])
   def hull(order):
    h=[]
    for x in order:
     while len(h)>1 and cross(h[-2],h[-1],x)<=1e-9:h.pop()
     h.append(x)
    return h[:-1]
   shape=hull(q)+hull(reversed(q))
   scale=218;Z=m['footing']['z0']
   d.polygon([(56+(z-Z)*scale,460-y*scale) for z,y in shape],fill=fill)
  section(m['footing'],'#5a7770')
  section(m['apron'],'#8fa991')
  for c in reversed(m['courses']):
   for key,col in [('core','#749a83'),('bedding','#485e56'),('tread','#bbe3b6')]:
    section(c[key],col)
  sy=460-m['ground']*218
  d.line((56,sy,405,sy),fill='#a3b39b',width=1)
  for i,(caption,color) in enumerate((('Stone tread','#bbe3b6'),('Full mortar bed','#485e56'),('Setback masonry course','#749a83'),('Buried footing','#5a7770'),('Ground-level runout','#8fa991'))):
   y=410+i*30;d.rectangle((510,y,528,y+14),fill=color)
   d.text((542,y-2),caption,font=font,fill='#fff3d7')
 d.text((16,604),'Four equal rises. Top tread meets the landing flush; each course bears on the one below.',font=font,fill='#fff3d7')
 im.save(out/'watergate-stairs-rail.png',optimize=True)


if plain.exists() and current.get('sourceTrace'):
 source=Image.open(out/'watergate.png').convert('RGB');k=3;size=505
 px,py=1872,3758;left,top=105,34
 pic=source.resize((source.width*k,source.height*k),Image.Resampling.NEAREST)
 reg=(16*k,left+(1919.5-px)*k,top+(3838.5-py)*k)
 angle=math.radians(current['fit']['angle'])
 model=draw(current,angle,0,Sx=size,wood=True,registration=reg)
 board=Image.new('RGB',(size*3,size+72),'#17251f');d=ImageDraw.Draw(board)
 board.paste(pic,(left,top))
 board.paste(model,(size,0))
 board.paste(Image.blend(model.crop((left,top,left+pic.width,top+pic.height)),pic,.35),
             (2*size+left,top))
 for i,title in enumerate(('Original: measured features','Rebuilt geometry: same view and scale','Sprite overlay: same origin')):
  d.text((i*size+14,7),title,font=font,fill='#fff3d7')
 trace=current['sourceTrace']
 def p(x,y):return left+(x-px)*k,top+(y-py)*k
 colors=['#ffcd76','#f69199','#85e0fc']
 for row,x0,x1 in trace['mouth']:d.line((p(x0,row),p(x1,row)),fill=colors[1],width=1)
 for side in trace['rims']:
  for row in trace['railBands']:d.line((p(side[0],row),p(side[1],row)),fill=colors[0],width=2)
 for x0,x1,y in trace['rosettes']:d.line((p(x0,y),p(x1,y)),fill=colors[2],width=2)
 d.text((14,size+15),'Gold: 15 px coping bands    Pink: 16 px crown, 22 px mouth    Blue: 10 px reliefs',font=font,fill='#fff3d7')
 d.text((14,size+41),'Depth and invisible rear geometry are inferred. The sprite is a reference, not a texture wrapped around the model.',font=font,fill='#bbd0bd')
 board.save(out/'watergate-sprite-trace.png',optimize=True)
