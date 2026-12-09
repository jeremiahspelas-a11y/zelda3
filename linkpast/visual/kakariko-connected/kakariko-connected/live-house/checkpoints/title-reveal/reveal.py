#!/usr/bin/env python3
"""Finish the opening with separate shoreline, sword, and title layers.
The old opening is a verified input, not overwritten by this renderer."""
import argparse,math,subprocess
from pathlib import Path
import numpy as np
from PIL import Image
A=argparse.ArgumentParser()
A.add_argument('art',type=Path)
A.add_argument('layers',type=Path)
A.add_argument('--still-only',action='store_true')
A.add_argument('--qa-frames',type=Path,help='Write a local five-beat verification strip')
a=A.parse_args()
W,H=1920,1080;FPS=30;LENGTH=312
LOGO_X,LOGO_Y=1032,530
LOGO_W=1110
STRIKE=4.18
out=a.art/'reveal'
out.mkdir(exist_ok=True)
f=lambda name:Image.open(a.layers/name)
resampling=Image.Resampling.LANCZOS
def rgb(name):return f(name).convert('RGB')
def rgba(name):return f(name).convert('RGBA')
def fit_cover(im,box):
 w,h=box;iw,ih=im.size;s=max(w/iw,h/ih);n=im.resize((round(iw*s),round(ih*s)),resampling)
 x=(n.width-w)//2;y=(n.height-h)//2;return n.crop((x,y,x+w,y+h))
base=Image.open(a.art/'03-triforce-assembled-1920x1080.png').convert('RGB')
assert base.size==(W,H)

cut=base.crop((751,285,1167,676))
# Soft gold edges from the existing frame transfer unchanged while the
# stage is black; later they sit behind the title rather than repainting it.
goldmask=Image.fromarray(np.clip((np.asarray(cut)[:,:,0].astype(float)-4)*1.11,0,255).astype('u1'))
tri=cut.convert('RGBA');tri.putalpha(goldmask)
credit=base.crop((628,870,1292,947))
credit_alpha=credit.convert('L').point(lambda v:max(0,min(255,round((v-2)*1.11))))
credits=credit.convert('RGBA');credits.putalpha(credit_alpha)
plate=fit_cover(rgb('land.png'),(1992,1120))
logo=rgba('logo.png')
roi=logo.getchannel('A').point(lambda v:255 if v>22 else 0).getbbox()
assert roi and roi[2]-roi[0]<logo.width and roi[3]-roi[1]<logo.height,'Need isolated film title'
logo=logo.crop(roi)
logo=logo.resize((LOGO_W,round(LOGO_W*logo.height/logo.width)),resampling)
# In the private cartridge OAM capture the sword is the isolated component
# from (56,38) to (87,166), axis x=71.5. BG1 spans x=50..224.
# Register to the left portion of the Z, then compensate 2 source pixels
# toward its outer edge for the wider painted bevel at this scale.
SW=187; SH=749
SWORD_AXIS_X=LOGO_X-LOGO_W/2+LOGO_W*(71.5-50-2)/174
SWORD_TOP=89
sword=rgba('sword.png')
sword=sword.crop(sword.getbbox())
sword=sword.resize((SW,SH),resampling)
lx,ly=np.meshgrid(np.linspace(-1,1,W),np.linspace(-1,1,H))
grade=np.maximum(.57,1.-.20*(lx**2*1.10+ly**2*.62))
del lx,ly
tint=np.array([.92,.95,1.],dtype=np.float32)
glow=Image.new('RGBA',(136,136))
gy,gx=np.indices((136,136)); d=np.hypot(gx-68,gy-68)
ag=np.uint8(np.exp(-d*d/510)*154)
glow.paste((255,227,149,0),(0,0,136,136))
glow.putalpha(Image.fromarray(ag))
def clamp(t):return max(0.,min(1.,t))
def ease(t):
 p=clamp(t)
 return p*p*p*(p*(6*p-15)+10)
def alpha(obj,s):
 if s>=.999:return obj.getchannel('A')
 return obj.getchannel('A').point(lambda v:round(v*clamp(s)))
def place(im,obj,xy,s=1):
 im.paste(obj,(round(xy[0]),round(xy[1])),alpha(obj,s))
def frame(t):
 if t<=.12:return base.copy()
 # A join-time crossfade transfers the exact source still to the independent
 # layers. At t=0 nothing is redrawn and all colors/positions are unchanged.
 bridge=ease((t-.10)/.74)
 land=ease((t-4.36)/2.00)
 canvas=Image.new('RGB',(W,H))
 if land>.001:
  pad=36
  x=pad+round(23*ease((t-4.45)/5.9));y=20-round(7*ease((t-4.38)/5.8))
  q=np.asarray(plate.crop((x,y,x+W,y+H)))
  tex=q.copy()
  # Only the water moves. Displacement fades in as it leaves the far shore
  # and leaves the castle masonry at the right edge stationary.
  r0,r1,c1=657,1031,1480
  for yy in range(r0,r1,2):
   amp=(yy-r0)/(r1-r0)
   shift=math.sin(yy*.040-t*2.23)*amp*3.4+math.sin(yy*.023+t*1.40)*amp*1.58
   sh=round(shift*ease((t-4.54)/.68))
   if sh:
    tex[yy:yy+2,11:c1]=q[yy:yy+2,11+sh:c1+sh]
  fx=(.97+.018*math.sin(t*1.72))*land
  reveal=np.clip((land*1.34-.16*np.abs(np.arange(H)-590)/500),0,1.)[:,None,None]
  xray=np.clip(tex.astype(np.float32)*(grade*fx)[:,:,None]*tint[None,None,:]*reveal,0,255)
  canvas=Image.fromarray(xray.astype('u1'))
 place(canvas,tri,(751,285),1-.34*land)
 # Silhouette and motion of the hilt and full blade are separate from letters
 # and not a flattened crop or scrolling of the art.
 drop=clamp((t-3.22)/(STRIKE-3.22))
 sy=SWORD_TOP-932*(1-drop**2.12)
 if t>=STRIKE:
  after=t-STRIKE
  sy+=7.6*math.sin(after*29)*math.exp(-14*after)
 sx=SWORD_AXIS_X-SW/2
 if sy+sword.height>0:
  place(canvas,sword,(sx,sy))
  # The centerline is fixed; the blade sits behind the Z stroke as in BG1.
 # The lettering is fully visible before the blade falls.
 f=ease((t-.40)/1.53)
 if f>0:
  logo_stage=logo
  if f<.999:
   k=.956+.044*f
   logo_stage=logo.resize((int(logo.width*k),int(logo.height*k)),resampling)
  x=(LOGO_X-logo_stage.width*.5);y=(LOGO_Y-logo_stage.height*.5+9*(1-f))
  place(canvas,logo_stage,(x,y),f)
 # A small glint on the exposed guard, not a full-screen flash.
 gleam=ease((t-(STRIKE-.045))/.090)*(1-ease((t-(STRIKE+.066))/.35))
 if gleam>0:place(canvas,glow,(SWORD_AXIS_X-68,sy+179-68),gleam*.54)
 # Preserve the approved copyright, at the exact same registration as old
 # frame 3. A soft black gradient keeps it legible wherever waves pass below.
 if land>0:
  tiles=Image.new('L',(1,H))
  for y in range(826,H):tiles.putpixel((0,y),round(188*ease((y-826)/225)*land))
  shade=tiles.resize((W,H))
  canvas.paste((0,0,0),(0,0,W,H),shade)
 place(canvas,credits,(628,870),.99)
 if bridge<1:return Image.blend(base,canvas,bridge)
 return canvas
if a.qa_frames:
 sheet=Image.new('RGB',(1920,216))
 for j,t in enumerate([0.0,2.4,3.8,4.21,8.4]):
  sheet.paste(frame(t).resize((384,216),resampling),(j*384,0))
 sheet.save(a.qa_frames)
frame(4.36).resize((640,360),resampling).save(out/'sword-strike.jpg',quality=90,optimize=True)
frame(8.4).save(a.art/'04-title-reveal-1920x1080.png',optimize=True)
if a.still_only:raise SystemExit
tail=a.layers/'tail.mp4'
with subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),
 '-i','-','-an','-c:v','libx264','-threads','3','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',tail],stdin=subprocess.PIPE) as proc:
 for fnum in range(LENGTH):proc.stdin.write(frame(fnum/FPS).tobytes())
 proc.stdin.close()
 assert proc.wait()==0
print(f'New title tail: {LENGTH} frames, {LENGTH/FPS:.2f} seconds, opening anchor preserved.')
