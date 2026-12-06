"""Private ROM-derived playtest data. Provide authentic USA ROM and compiled assets."""
from pathlib import Path
import re,sys,yaml,json,struct,subprocess
from PIL import Image
from collections import Counter
from functools import lru_cache
here=Path(__file__).resolve().parent
source,rom,out=map(lambda x:Path(x).resolve(),sys.argv[1:4]);out.mkdir(parents=True,exist_ok=True)
# Reuse the proven retail map and SNES graphics decoding primitives.
base=(here/'../kakariko-reference/extract.py').read_text()
start=base[:base.index('raw_area=')]
exec(start)
exec(base[base.index('s=io.StringIO()'):base.index('grid=')])
exec(base[base.index('def rgb('):base.index('bg=[(')])
owattr=R.get_bytes(0x8e9459,512)
blocked={1,2,3,8,11,0x20,0x26,0x27,0x43,0x46,*range(0x50,0x60),*range(0xb0,0xbe)}
def maparea(i,theme,p):
 global pal,bg,anim,packs
 mt=arr('kMainTilesets')[32*8:33*8];at=arr('kAuxTilesets')[theme*4:theme*4+4]
 packs=mt[:3]+[at[j] or mt[j+3] for j in range(4)]+mt[7:]
 pal=[0]*128
 exec(base[base.index('def setpal('):base.index('p=raw_area')],globals())
 a,b,c=arr('kOwBgPalInfo')[3*p:3*p+3]
 setpal(0x9be86c+a*42,41,3);setpal(0x9be86c+b*42,89,3);setpal(0x9be604+c*14,113,1)
 exec(base[base.index('bg=[('):base.index('frames=[]')],globals())
 im=Image.new('RGB',(512,512));grid=[0]*4096
 h=util.decomp(R.get_24(0x82F94D+3*i),R.get_byte,True);l=util.decomp(R.get_24(0x82FB2D+3*i),R.get_byte,True)
 for m,(x,y) in enumerate(zip(h,l)):
  for k,j in enumerate(map16[(x<<8)+y]):
   for q,w in enumerate(map8[4*j:4*j+4]):
    X=4*(m%16)+2*(k%2)+q%2;Y=4*(m//16)+2*(k//2)+q//2
    im.paste(tile(w,0),(8*X,8*Y));grid[64*Y+X]=owattr[w&511]
 return im,grid
load=lambda i:yaml.safe_load((source/f'assets/overworld/overworld-{i}.yaml').read_text())
layout={16:(0,-1),17:(1,-1),26:(2,0),34:(2,1),40:(0,2),41:(1,2)}
village={24:(0,0),25:(1,0),32:(0,1),33:(1,1)}
info={'areas':{},'rooms':{},'portals':[],'routes':[]}
grids={}
for i,(x,z) in (layout|village).items():
 d=load(i if i in layout else 24); p=d['Header'];im,g=maparea(i,p['gfx'],p['palette']);grids[i]=g
 if i in layout:
  name=p['name'].split(' : ')[-1]
  im.save(out/f'a{i}.png',optimize=True)
  info['areas'][i]={'id':i,'name':name,'grid':bytes(g).hex(),'origin':[x*32-32,z*32-32],'image':f'a{i}.png'}
def opens(a,b,d):
 # Three walkable subtiles at each side of the same edge, free of ledge hazards.
 def ok(k,t):
  ix,iy={'n':(k,t),'s':(k,63-t),'e':(63-t,k),'w':(t,k)}[d]
  jx,jy={'n':(k,63-t),'s':(k,t),'e':(t,k),'w':(63-t,k)}[d]
  return (a[iy*64+ix] not in blocked|set(range(40,48)) and b[jy*64+jx] not in blocked|set(range(40,48)))
 runs=[];s=None
 for k in range(65):
  if k<64 and all(ok(k,t) for t in range(3)):
   if s is None:s=k
  elif s is not None:
   if k-s>=3:runs.append([s,k])
   s=None
 return runs
for a,b,d in [(24,16,'n'),(25,17,'n'),(25,26,'e'),(33,34,'e'),(32,40,'s'),(33,41,'s'),(16,17,'e'),(26,34,'s'),(40,41,'e')]:
 rr=opens(grids[a],grids[b],d)
 print('seam',a,b,d,rr)
 if rr:info['routes'].append([a,b,d,rr])
outmap={}
for a in (24,*layout):
 d=load(a);x,z=(layout|village)[a];ox=x*32-32;oz=z*32-32
 for e in d.get('Entrances',[])+d.get('Holes',[]):
  i=e['entrance_id'];row=outmap.setdefault(i,{'id':i,'area':0 if a==24 else a,'sourceTile':[e['x'],e['y']],'wx':ox+e['x']+.5,'wz':oz+e['y']+.5,'hole':e in d.get('Holes',[])})
 for e in d.get('Exits',[]):
  if not isinstance(e,dict) or e.get('index',-9)-1 not in outmap:continue
  row=outmap[e['index']-1]
  if e.get('door',[0])[0]=='wooden':row['facade']=e['door'][1:]
people={}
for file in (source/'assets/dungeon').glob('dungeon-*.yaml'):
 d=yaml.safe_load(file.read_text());id=int(file.stem.split('-')[1])
 for e in d.get('Entrances',[]):
  r=outmap.get(e['entrance_index'])
  if not r:continue
  r.update(room=id,name=e['name'],spawn=e['player_xy'],blockset=e.get('blockset',0),quadrants=e.get('quadrants',[]))
  info['portals'].append(r)
  people[id]=d
print('portals',[(p['area'],p['id'],p['room'],p['name']) for p in info['portals']])
out.joinpath('world.json').write_text(json.dumps(info,separators=(',',':')))
for r in info['portals']:
 r.setdefault('pretty',r['name'].replace("Kakariko's Lame Shop","Kakariko Shop").replace("SickBoy","Sick Kid").replace("Chez Smithies","Blacksmith's House").replace("Snitch House 1","East Guarded House").replace("Snitch House 2","West Guarded House"))
unique={p['room']:p['blockset'] for p in info['portals']}
blob=subprocess.check_output([str(here/'rooms'),str(source/'zelda3_assets.dat'),*[f'{n}:{b}' for n,b in unique.items()]])
chunk=90624
assert len(blob)==len(unique)*chunk,(len(blob),len(unique)*chunk)
for index,id in enumerate(unique):
 b=blob[chunk*index:chunk*(index+1)]
 bg2,bg1=struct.unpack('<4096H',b[:8192]),struct.unpack('<4096H',b[8192:16384])
 atr=list(b[16384:20480]);vram=struct.unpack('<32768H',b[24576:90112]);pal=struct.unpack('<256H',b[90112:])
 @lru_cache(None)
 def pixels(w):
  base=8192+(w&1023)*16
  data=[]
  for yy in range(8):
   y=7-yy if w&32768 else yy
   lo,hi=vram[(base+y)%32768],vram[(base+y+8)%32768]
   for xx in range(8):
    x=xx if w&16384 else 7-xx
    u=((lo>>x)&1)|(((lo>>(8+x))&1)<<1)|(((hi>>x)&1)<<2)|(((hi>>(8+x))&1)<<3)
    data.append(None if not u else rgb(pal[((w>>10)&7)*16+u]))
  return data
 @lru_cache(None)
 def composed(a,b):
  p=Image.new('RGB',(8,8));x,y=pixels(a),pixels(b)
  if a&8192 and not b&8192:x,y=y,x
  p.putdata([v or u or (24,20,23) for u,v in zip(x,y)]);return p
 im=Image.new('RGB',(512,512))
 for k,(a,b) in enumerate(zip(bg2,bg1)):im.paste(composed(a,b),(k%64*8,k//64*8))
 im.save(out/f'r{id}.png',optimize=True)
 objects=[o for i in (1,2,3) for o in people[id].get('Layer'+str(i),[]) if 'x' in o]
 info['rooms'][id]={'id':id,'grid':bytes(atr).hex(),'image':f'r{id}.png','objects':objects,'layout':people[id]['Header']['layout']}
 print('room',id,Counter(atr).most_common(6))
for p in info['portals']:
 if not len(p['quadrants']):print('no quadrants',p)
out.joinpath('world.json').write_text(json.dumps(info,separators=(',',':')))
