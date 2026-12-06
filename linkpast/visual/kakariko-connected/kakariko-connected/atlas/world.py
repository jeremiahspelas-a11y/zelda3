"""Reconstruct both retail 8×8 Light/Dark World background atlases and their map topology."""
from pathlib import Path
import io,sys,json,re,hashlib,yaml
from functools import lru_cache
from PIL import Image
here=Path(__file__).resolve().parent
source,rom,out=map(lambda x:Path(x).resolve(),sys.argv[1:4]);out.mkdir(parents=True,exist_ok=True)
base=(here/'../../kakariko-reference/extract.py').read_text()
exec(base[:base.index('raw_area=')])
exec(base[base.index('s=io.StringIO()'):base.index('grid=')])
exec(base[base.index('def rgb('):base.index('bg=[(')])
attr=R.get_bytes(0x8e9459,512)
main,aux,paltable=map(arr,('kMainTilesets','kAuxTilesets','kOwBgPalInfo'))
ow=(source/'src/overworld.c').read_text()
def native(name):
 text=re.search(r'\b'+name+r'\[[^=]+?=\s*\{(.*?)\};',ow,re.S)[1]
 return [int(x,0) for x in re.findall(r'0x[0-9a-f]+|\d+',text,re.I)]
baseX,baseY=native('kOverworld_OffsetBaseX'),native('kOverworld_OffsetBaseY')
headers={}
owner={}
for file in (source/'assets/overworld').glob('overworld-*.yaml'):
 i=int(file.stem.rsplit('-',1)[-1])
 if i>=128:continue
 d=yaml.safe_load(file.read_text());headers[i]=d
 for k in ([i,i+1,i+8,i+9] if d['Header']['size']=='big' else [i]):
  assert k not in owner
  owner[k]=i
 assert baseX[i%64]==(i%8)*512 and baseY[i%64]==(i%64//8)*512
assert set(owner)==set(range(128))
pal_groups=lambda id:paltable[headers[owner[id]]['Header']['palette']*3:headers[owner[id]]['Header']['palette']*3+3]
def retained(id):
 trip=pal_groups(id)
 if min(trip)>=0:return trip,None
 side=id&64;h=owner[id]
 if h in (18,26):donor=17
 else:
  cells=[i for i in range(side,side+64) if owner[i]==h];adj=set()
  for i in cells:
   n=i%64
   adj.update(j for j in [i-8 if n>=8 else -1,i+8 if n<56 else -1,i-1 if n%8 else -1,i+1 if n%8<7 else -1] if j>=0 and owner[j]!=h)
  options=[i for i in adj if all(v>=0 for v in pal_groups(i))]
  donor=min(options or [i for i in range(side,side+64) if all(v>=0 for v in pal_groups(i))],
            key=lambda i:(abs((i%64)//8-(id%64)//8)+abs(i%8-id%8),i))
 return [v if v>=0 else pal_groups(donor)[j] for j,v in enumerate(trip)],donor

def frame(id,trip):
 h=owner[id];d=headers[h]['Header'];dark=bool(id&64)
 mountain=(h&63) in (3,5,7)
 phasepack=0x58 if mountain else 0x5a
 vt=33 if dark else 32;mt=main[vt*8:vt*8+8];at=aux[d['gfx']*4:d['gfx']*4+4]
 packs=mt[:3]+[at[j] or mt[j+3] for j in range(4)]+mt[7:]
 bg=[(raw,i in (0,3,4,5)) for i,k in enumerate(packs) for raw in pack(k)[:64]]
 assert len(bg)==512
 anim=pack(phasepack)[:32]
 pal=[0]*128
 mode=(2 if mountain else 0)+int(dark)
 def setpal(addr,index,count):
  for j in range(count):pal[index+16*j:index+16*j+7]=R.get_words(addr+14*j,7)
 setpal(0x9be6c8+70*mode,33,5)
 a,b,c=trip
 setpal(0x9be86c+a*42,41,3);setpal(0x9be86c+b*42,89,3);setpal(0x9be604+c*14,113,1)
 backdrop=0x2a32 if dark else 0x2669
 @lru_cache(None)
 def render(w):
  n=w&0x1ff; p=(w>>10)&7
  raw,hi=bg[n] if not 448<=n<480 else (anim[n-448],False)
  im=Image.new('RGB',(8,8));pixels=[]
  for y in range(8):
   yy=7-y if w&0x8000 else y
   for x in range(8):
    xx=x if w&0x4000 else 7-x
    z=sum(((raw[j]>>xx)&1)<<bit for bit,j in enumerate((yy*2,yy*2+1,16+yy)))
    pixels.append(rgb(pal[p*16+z+(8 if hi else 0)] if z else backdrop))
  im.putdata(pixels)
  return im
 # Native tile decoder applies the horizontal and vertical storage flips independently.
 # Compare the Light World crop to the prior reference to guard orientation.
 im=Image.new('RGB',(512,512));grid=bytearray(4096)
 H=util.decomp(R.get_24(0x82F94D+3*id),R.get_byte,True);L=util.decomp(R.get_24(0x82FB2D+3*id),R.get_byte,True)
 # Turtle Rock's stream ends with two extra high bytes. The retail
 # quadrant routine copies exactly 256 bytes from each stream.
 assert len(H)>=256 and len(L)>=256,(id,len(H),len(L))
 H,L=H[:256],L[:256]
 for m,(a,b) in enumerate(zip(H,L)):
  for k,j in enumerate(map16[(a<<8)+b]):
   for q,w in enumerate(map8[4*j:4*j+4]):
    X=4*(m%16)+2*(k%2)+q%2;Y=4*(m//16)+2*(k//2)+q//2
    im.paste(render(w),(8*X,8*Y));grid[64*Y+X]=attr[w&511]
 return im,grid

bad={1,2,3,8,11,0x20,0x26,0x27,0x43,0x46,*range(0x10,0x14),*range(0x18,0x1c),*range(0x28,0x30),*range(0x50,0x60),*range(0xb0,0xbe)}
reference=json.loads((out/'kakariko-combined.json').read_text())
refimg=Image.open(out/reference['image']).convert('RGB');refs={s['id']:s for s in reference['screens']}
ct=0
for side,name in [(0,'light'),(64,'dark')]:
 im=Image.new('RGB',(4096,4096));screens=[];grids={};verified=0;edges=[];warp=[]
 for n in range(64):
  i=side+n;xx,yy=(n%8)*512,(n//8)*512
  trip,donor=retained(i);tilemap,grid=frame(i,trip);im.paste(tilemap,(xx,yy));grids[i]=grid
  if i in refs:
   x,y,_,_=refs[i]['rect'];pr=refimg.crop((x,y,x+512,y+512))
   assert pr.tobytes()==tilemap.tobytes(),('regional crop mismatch',i)
   verified+=1
  d=headers[owner[i]]['Header']
  screens.append(dict(id=i,owner=owner[i],name=d['name'].split(' : ')[-1].removesuffix(' NW'),x=xx,y=yy,
                      paletteDonor=donor,playable=(i in refs and refs[i]['status']=='playable')))
 for n in range(64):
  a=side+n;x=(n%8)*512;y=(n//8)*512
  for direction,b in ([('e',a+1)] if n%8<7 else [])+([('s',a+8)] if n//8<7 else []):
   ga,gb=grids[a],grids[b];ok=[]
   for q in range(64):
    ok.append(all((ga[q*64+63-t] not in bad and gb[q*64+t] not in bad) if direction=='e' else
                  (ga[(63-t)*64+q] not in bad and gb[t*64+q] not in bad) for t in range(3)))
   t=0
   while t<64:
    if not ok[t]:t+=1;continue
    first=t
    while t<64 and ok[t]:t+=1
    if t-first>=3:
     flags='internal' if owner[a]==owner[b] else 'border'
     p=[x+512,y+first*8,x+512,y+t*8] if direction=='e' else [x+first*8,y+512,x+t*8,y+512]
     v=[a,b,*p,flags]
     edges.append(v)
 for id,d in headers.items():
  if id&64!=side:continue
  x,y=id%8*512,id%64//8*512
  for q in d.get('Travel',[]):
   dest=[x+q['xy'][0],y+q['xy'][1]]
   if 'whirlpool_src_area' in q:
    a=q['whirlpool_src_area'];warp.append({'area':id,'sourceArea':a,'xy':dest,'kind':'whirlpool-arrival'})
   elif 'bird_travel_id' in q:
    warp.append({'area':id,'xy':dest,'kind':'flute-arrival','index':q['bird_travel_id']})
 for a in edges:
  assert 0<=min(a[2:6])<=max(a[2:6])<=4096
 full=f'overworld-{name}.png';small=f'overworld-{name}-overview.png'
 im.save(out/full,compress_level=5)
 im.resize((2048,2048),Image.Resampling.NEAREST).save(out/small,compress_level=6)
 manifest={'world':name,'tileSize':512,'size':4096,'full':full,'overview':small,'screens':screens,'edges':edges,'travel':warp,'matchedKakarikoCrops':verified}
 (out/f'overworld-{name}.json').write_text(json.dumps(manifest,separators=(',',':')))
 print(name,len(screens),'screens',verified,'matched regional crops',len(edges),'geometric openings',len(warp),'native endpoints',out.joinpath(full).stat().st_size)
