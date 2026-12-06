"""Stitch original Light World BG screens without warping, decorative sprites, or fake tiles."""
from pathlib import Path
import io,sys,json,re,hashlib,yaml
from PIL import Image
from functools import lru_cache
here=Path(__file__).resolve().parent
source,rom,out=map(lambda x:Path(x).resolve(),sys.argv[1:4]);out.mkdir(parents=True,exist_ok=True)
base=(here/'../../kakariko-reference/extract.py').read_text()
exec(base[:base.index('raw_area=')])
exec(base[base.index('s=io.StringIO()'):base.index('grid=')])
exec(base[base.index('def rgb('):base.index('bg=[(')])
owattr=R.get_bytes(0x8e9459,512)
AREA=[16,17,18,24,25,26,32,33,34,40,41,42]
OWNER={25:24,32:24,33:24}
atlas=Image.new('RGB',(1536,2048));records=[];hashes={};decoded={}
for ordinal,i in enumerate(AREA):
 owner=OWNER.get(i,i); d=yaml.safe_load((source/f'assets/overworld/overworld-{owner}.yaml').read_text())['Header']
 # Original Light World main tile theme, with the area's native auxiliary graphics and palette.
 p,theme=d['palette'],d['gfx']
 mt=arr('kMainTilesets')[32*8:33*8];at=arr('kAuxTilesets')[theme*4:theme*4+4]
 packs=mt[:3]+[at[j] or mt[j+3] for j in range(4)]+mt[7:]
 pal=[0]*128
 exec(base[base.index('def setpal('):base.index('p=raw_area')],globals())
 a,b,c=arr('kOwBgPalInfo')[3*p:3*p+3]
 # North Pond retains the prior auxiliary bank in the native engine. This
 # fixed reference initializes it as seen when approaching from screen 17.
 paletteInherited=min(a,b,c)<0
 if paletteInherited:
    assert i in [18,26],(i,p)
    a,b,c=[v if v>=0 else [0,8,7][j] for j,v in enumerate([a,b,c])]
 setpal(0x9be86c+a*42,41,3);setpal(0x9be86c+b*42,89,3);setpal(0x9be604+c*14,113,1)
 exec(base[base.index('bg=[('):base.index('frames=[]')],globals())
 im=Image.new('RGB',(512,512));grid=bytearray(4096)
 h=util.decomp(R.get_24(0x82F94D+3*i),R.get_byte,True);l=util.decomp(R.get_24(0x82FB2D+3*i),R.get_byte,True)
 assert len(h)==len(l)==256
 for m,(x,y) in enumerate(zip(h,l)):
  for k,j in enumerate(map16[(x<<8)+y]):
   for q,w in enumerate(map8[4*j:4*j+4]):
    X=4*(m%16)+2*(k%2)+q%2;Y=4*(m//16)+2*(k//2)+q//2
    im.paste(tile(w,0),(8*X,8*Y));grid[64*Y+X]=owattr[w&511]
 ox,z=(i%8)*32-32,(i//8-2)*32-64
 px,pz=(ox+32)*16,(z+64)*16
 atlas.paste(im,(px,pz))
 name=d['name'].split(' : ')[-1] if owner!=24 else 'Kakariko Village'
 records.append(dict(id=i,origin=[ox,z],rect=[px,pz,512,512],name=name,paletteInherited=paletteInherited,status='context' if i in [18,26,42] else 'playable'))
 hashes[i]=hashlib.sha256(im.tobytes()).hexdigest();decoded[i]=grid
 if i in [16,17,34,40,41]:
    prior=Image.open(here.parent/'data'/f'a{i}.png').convert('RGB')
    assert prior.tobytes()==im.tobytes(),('neighbor differs',i)
 if i in [24,25,32,33]:
    prior=Image.open(here.parent.parent/'kakariko-reference/private/Kakariko-original-map.png').convert('RGB')
    x=(i%8)*512;z=(i//8-3)*512
    assert prior.crop((x,z,x+512,z+512)).tobytes()==im.tobytes(),('village quarter differs',i,prior.size)
world=json.loads((here.parent/'data/world.json').read_text())
# Map coordinates of bridge/edge matches. Verify the exact native collision strip on each side.
tracks=[]
bad={1,2,3,8,11,0x20,0x26,0x27,0x43,0x46,*range(0x28,0x30),*range(0x50,0x60),*range(0xb0,0xbe)}
for a,b,d,runs in world['routes']:
 for j,(lo,hi) in enumerate(runs):
  reg=next(row for row in records if row['id']==a)
  X,Z=reg['origin'];k=(lo+hi)/4
  x,z=(X+k,Z+(0 if d=='n' else 32)) if d in 'ns' else (X+(0 if d=='w' else 32),Z+k)
  for t in range(3):
   for col in range(lo,hi):
    ia,ib={'n':(64*t+col,64*(63-t)+col),'s':(64*(63-t)+col,64*t+col),'e':(col*64+63-t,col*64+t),'w':(col*64+t,col*64+63-t)}[d]
    assert decoded[a][ia] not in bad and decoded[b][ib] not in bad,(a,b,col,t)
  tracks.append(dict(id=f'{a}-{b}-{j}',seam=[x,z],window=[lo,hi],a=a,b=b,d=d))
atlas.save(out/'kakariko-combined.png',optimize=True)
config={'image':'kakariko-combined.png','origin':[-32,-64],'size':[96,128],'pixelsPerUnit':16,'screens':records,'trails':tracks,'checks':hashes}
out.joinpath('kakariko-combined.json').write_text(json.dumps(config,separators=(',',':')))
print('ROM atlas:',atlas.size,'screens',len(AREA),'validated native trail strips',len(tracks))
