"""Decode snapshots produced by capture.c, keeping the runtime composite separate."""
import argparse, json, struct
from pathlib import Path
import numpy as np
from PIL import Image

def decode(base, out):
 data=base.with_suffix('.bin').read_bytes()
 mode,bright,obj=data[:3]
 o1,o2=struct.unpack_from('<2H',data,4)
 regs=np.frombuffer(data,dtype='<u2',count=24,offset=8).reshape(4,6)
 cg=np.frombuffer(data,dtype='<u2',count=256,offset=56)
 oa=np.frombuffer(data,dtype='<u2',count=256,offset=568)
 hi=data[1080:1112]
 v=np.frombuffer(data,dtype='<u2',count=32768,offset=1112)
 rgb=np.array([[(int(c)>>s&31)*255//31 for s in (0,5,10)] for c in cg],np.uint8)
 rgba=np.column_stack([rgb,np.full(256,255,np.uint8)])
 out.mkdir(parents=True,exist_ok=True)
 (out/"video-state.bin").write_bytes(data)
 def image(a,name): Image.fromarray(a).save(out/(name+'.png'), optimize=True);return name+'.png'
 Image.open(base.with_suffix('.ppm')).save(out/'frame.png',optimize=True)
 # Decode all referenced tiles and their palette banks/flips from hardware tilemap words.
 dep=[[2,2,2,2],[4,4,2,0],[4,4,0,0],[8,4,0,0],[8,2,0,0],[4,2,0,0],[4,0,0,0],[0,0,0,0]][mode]
 cache={}
 def tile(addr,d):
  key=addr,d
  if key not in cache:
   p=np.zeros((8,8),np.uint8)
   for b in range(d):
    rows=v[(addr+8*(b//2)+np.arange(8))&32767]
    p|=(((rows[:,None]>>(np.arange(7,-1,-1)+(8 if b%2 else 0))) & 1)<<b).astype(np.uint8)
   cache[key]=p
  return cache[key]
 def draw(p,pal):
  q=rgba[(p.astype(np.int32)+pal)&255].copy()
  q[:,:,3]=np.where(p,255,0)
  return q
 result=[['Composite (as rendered)','frame.png']]
 for i,(m,a,h,s,shape,enabled) in enumerate(regs):
  d=dep[i]
  if mode==7 or not enabled or not d: continue
  w=64 if shape&1 else 32; hh=64 if shape&2 else 32
  k=2 if shape&4 else 1
  buf=np.zeros((hh*k*8,w*k*8,4),np.uint8)
  for ty in range(hh):
   for tx in range(w):
    t=int(v[(m+(ty%32)*32+tx%32+(tx//32)*1024+(ty//32)*(2048 if w==64 else 1024))&32767]); ident=t&1023
    xflip=bool(t&16384);yflip=bool(t&32768)
    col=((t>>10)&7)*(1<<d)+(i*32 if mode==0 else 0)
    for y in range(k):
     for x in range(k):
      t0=(ident+(k-1-x if xflip else x)+16*(k-1-y if yflip else y))&1023
      p=tile(int(a)+t0*d*4,d)
      if xflip:p=p[:,::-1]
      if yflip:p=p[::-1]
      yy=(ty*k+y)*8;xx=(tx*k+x)*8
      buf[yy:yy+8,xx:xx+8]=draw(p,col)
  result.append([f'BG{i+1} full tilemap',image(buf,f'bg{i+1}')])
 if mode==7:
  tex=(v[:16384].reshape(256,8,8)>>8).astype('u1')
  p=tex[(v[:16384].reshape(128,128)&255)].transpose(0,2,1,3).reshape(1024,1024)
  result.append(['Mode 7 flat source map',image(draw(p,0),'mode7')])
  result.append(['Mode 7 character atlas',image(draw(tex.reshape(16,16,8,8).transpose(0,2,1,3).reshape(128,128),0),'mode7-tiles')])
 # Decode both 128×128 character banks under the 8 actual sprite palettes.
 atlas=np.zeros((512,512,4),np.uint8)
 for bank,a in enumerate((o1,o2)):
  for p in range(8):
   for idx in range(256):
    y=(bank*2+p//4)*128+(idx//16)*8;x=(p%4)*128+(idx%16)*8
    atlas[y:y+8,x:x+8]=draw(tile(a+16*idx,4),128+16*p)
 result.append(['OBJ tiles by palette',image(atlas,'obj-atlas')])
 # Visualize where the OAM actually placed sprites (no background or effects).
 ob=np.zeros((224,256,4),np.uint8); objects=[]
 dims=[((8,8),(16,16)),((8,8),(32,32)),((8,8),(64,64)),((16,16),(32,32)),((16,16),(64,64)),((32,32),(64,64)),((16,32),(32,64)),((16,32),(32,32))]
 for i in range(127,-1,-1):
  xy=int(oa[i*2]);ch=int(oa[i*2+1]);bits=(hi[i//4]>>(2*(i%4)))&3
  x=(xy&255)+(256 if bits&1 else 0);y=xy>>8
  if x>=256:x-=512
  if y>=224:y-=256
  w,hh=dims[obj&7][bits>>1]
  if x+w<=0 or x>=256 or y+hh<=0 or y>=224:continue
  base=o2 if ch&256 else o1
  chr=ch&255;pal=128+((ch>>9)&7)*16;xf=bool(ch&16384);yf=bool(ch&32768)
  objects.append(dict(slot=i,x=x,y=y,w=w,h=hh,tile=chr,bank=int(bool(ch&256)),palette=(ch>>9)&7,priority=(ch>>12)&3,flipX=xf,flipY=yf))
  for j in range(hh//8):
   for k in range(w//8):
    u=w//8-1-k if xf else k;q=hh//8-1-j if yf else j
    idx=((chr+16*q)&240)|((chr+u)&15)
    p=tile(base+16*idx,4)
    if xf:p=p[:,::-1]
    if yf:p=p[::-1]
    b=draw(p,pal)
    xx=x+k*8;yy=y+j*8
    xl,xr=max(xx,0),min(xx+8,256);yl,yr=max(yy,0),min(yy+8,224)
    if xl>=xr or yl>=yr:continue
    bb=b[yl-yy:yr-yy,xl-xx:xr-xx]
    a=ob[yl:yr,xl:xr];a[bb[:,:,3]!=0]=bb[bb[:,:,3]!=0]
 result.append(['OAM sprites in recorded positions',image(ob,'objects')])
 result.append(['CGRAM palette',image(np.repeat(np.repeat(rgb.reshape(16,16,3),16,0),16,1),'palette')])
 (out/'ppu.json').write_text(json.dumps(dict(mode=mode,brightness=bright,bg=regs.tolist(),oam=objects,tilemapFields=['mapWordAddress','characterWordAddress','scrollX','scrollY','shapeFlags','screenFlags']),indent=2))
 return result

def main():
 p=argparse.ArgumentParser()
 p.add_argument('index',type=Path);p.add_argument('out',type=Path)
 a=p.parse_args(); frames=json.loads(a.index.read_text())
 for f in frames:
  b=Path(f.pop('snapshot')); f['frame']=int(b.name.split('-')[0]);f['state']=b.name.split('-',1)[1]
  f['views']=decode(b,a.out/f['id'])
 (a.out/'frames.json').write_text(json.dumps(frames,indent=2))
if __name__=='__main__':main()
