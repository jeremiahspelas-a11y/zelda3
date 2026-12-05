"""Create a private Kakariko visual reference from a verified ALTTP USA ROM."""
import json,re,sys,hashlib,io
from pathlib import Path
from functools import lru_cache
from collections import Counter
from PIL import Image,ImageOps
import yaml
source,rom,out=map(lambda p:Path(p).resolve(),sys.argv[1:4])
assert hashlib.sha1(rom.read_bytes()).hexdigest()=="6d4f10a8b10e10dbe624cb23cf03b88bb8252973"
out.mkdir(parents=True,exist_ok=True)
sys.path.insert(0,str(source/'assets'))
import util, tables, extract_resources, sprite_sheets
R=util.load_rom(str(rom))
gfx=(source/'src/load_gfx.c').read_text()
def arr(name):
    s=re.search(r'\b'+name+r'\[[^=]+?=\s*\{(.*?)\};',gfx,re.S)[1]
    return [int(x,0) for x in re.findall(r'-?0x[\da-f]+|-?\d+',re.sub(r'//[^\n]*','',s),re.I)]
raw_area=yaml.safe_load((source/'assets/overworld/overworld-24.yaml').read_text())
theme=raw_area['Header']['gfx']
mt=arr('kMainTilesets')[32*8:33*8];at=arr('kAuxTilesets')[theme*4:theme*4+4]
packs=mt[:3]+[at[i] or mt[i+3] for i in range(4)]+mt[7:]
s=io.StringIO();extract_resources.print_map32_to_map16(s)
map16=[list(map(int,re.findall(r'\d+',line)[1:])) for line in s.getvalue().splitlines()]
map8=R.get_words(0x8f8000,3752*4)
grid=[[0]*64 for _ in range(64)]
quadrants={}
for q,area in enumerate((24,25,32,33)):
    hi=util.decomp(R.get_24(0x82F94D+3*area),R.get_byte,True)
    lo=util.decomp(R.get_24(0x82FB2D+3*area),R.get_byte,True)
    assert len(hi)==len(lo)==256
    quadrants[str(area)]=[(h<<8)|l for h,l in zip(hi,lo)]
    for i,n in enumerate(quadrants[str(area)]):
        x=(q%2)*32+(i%16)*2;y=(q//2)*32+(i//16)*2
        a,b,c,d=map16[n];grid[y][x]=a;grid[y][x+1]=b;grid[y+1][x]=c;grid[y+1][x+1]=d
words=[[0]*128 for _ in range(128)]
for y,row in enumerate(grid):
    for x,n in enumerate(row):
        a,b,c,d=map8[n*4:n*4+4]
        words[2*y][2*x]=a; words[2*y][2*x+1]=b; words[2*y+1][2*x]=c; words[2*y+1][2*x+1]=d
pal=[0]*128
def setpal(addr,index,count):
    for j in range(count):pal[index+16*j:index+16*j+7]=R.get_words(addr+14*j,7)
setpal(0x9be6c8,33,5)
p=raw_area['Header']['palette']; a,b,c=arr('kOwBgPalInfo')[3*p:3*p+3]
setpal(0x9be86c+a*42,41,3);setpal(0x9be86c+b*42,89,3);setpal(0x9be604+c*14,113,1)
def rgb(w):
    return tuple((n<<3)|(n>>2) for n in [(w>>(i*5))&31 for i in range(3)])
@lru_cache(None)
def pack(k):
    v=util.decomp(tables.kCompBgPtrs[k],R.get_byte,False);return [v[i:i+24] for i in range(0,len(v),24)]
bg=[(d,i in (0,3,4,5)) for i,k in enumerate(packs) for d in pack(k)[:64]]
assert len(bg)==512
anim=pack(0x5a)[:64]+pack(0x5b)[:32]
assert len(anim)==96
@lru_cache(None)
def tile(word,phase):
    n=word&1023; p=(word>>10)&7
    assert n<512
    raw,hi=bg[n] if not 448<=n<480 else (anim[phase*32+n-448],False)
    im=Image.new('RGB',(8,8))
    pix=[]
    for y in range(8):
        for x in range(8):
            xx=x if word&0x4000 else 7-x
            yy=7-y if word&0x8000 else y
            z=sum(((raw[i]>>xx)&1)<<k for k,i in enumerate([yy*2,yy*2+1,16+yy]))
            pix.append(rgb(pal[p*16+z+(8 if hi else 0)] if z else 0x2669))
    im.putdata(pix);return im
frames=[]
g=Image.new('RGB',(1024,1024))
for y,line in enumerate(words):
    for x,w in enumerate(line):g.paste(tile(w,0),(8*x,8*y))
frames.append(g)
animated=[]
for y,line in enumerate(words):
    for x,w in enumerate(line):
        if 448<=w&1023<480 and (tile(w,0).tobytes()!=tile(w,1).tobytes() or tile(w,0).tobytes()!=tile(w,2).tobytes()):
            animated.append((x,y,w))
for f in (1,2):
    g=frames[0].copy()
    for x,y,w in animated:g.paste(tile(w,f),(8*x,8*y))
    frames.append(g)
for i,im in enumerate(frames):im.save(out/f'village-{i}.png',optimize=True)
frames[0].save(out/'Kakariko-original-map.png',optimize=True)
Image.open(source/'assets/linksprite.png').save(out/'Link-tile-atlas.png',optimize=True)
meta={'layout_px':[1024,1024],'quadrants':[24,25,32,33],'entrances':raw_area['Entrances'],'holes':raw_area['Holes'],'actors':{k.split('.')[-1]:v['sprites'] for k,v in raw_area.items() if k.startswith('Sprites.')},'animation':{'frameCount':3,'framesPerChange':9,'nominalRefreshHz':60,'changedMapCells':len(animated)},'source':'US-ROM; background base layers; actors separately; no emulator screenshot assertion','tile16':grid,'tile32':quadrants}
(out/'reference.json').write_text(json.dumps(meta,separators=(',',':')))
print('1024x1024; 4 quadrants; %d entrances; %d hole cells; %d changing cells; actor counts %s'%(len(meta['entrances']),len(meta['holes']),len(animated),{k:len(v) for k,v in meta['actors'].items()}))
