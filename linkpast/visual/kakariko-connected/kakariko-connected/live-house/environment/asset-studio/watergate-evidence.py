"""Render native Watergate evidence without publishing the ROM or room data."""
import argparse
from functools import lru_cache
from pathlib import Path
import hashlib
import json
import re
import struct
import subprocess
import sys
from PIL import Image, ImageDraw, ImageFont
import yaml


def render(source, rom, atlas, room_tool, out):
    assert hashlib.sha1(rom.read_bytes()).hexdigest() == "6d4f10a8b10e10dbe624cb23cf03b88bb8252973"
    room = yaml.safe_load((source/"assets/dungeon/dungeon-267.yaml").read_text())
    area = yaml.safe_load((source/"assets/overworld/overworld-59.yaml").read_text())
    entry, = [x for x in area["Entrances"] if x["entrance_id"] == 78]
    spawn, = [x for x in room["Entrances"] if x["entrance_index"] == 78]
    gate, = [x for x in room["Layer3"] if x["n"] == "137-Water Gate Large"]
    assert room["Header"]["tag1"]=="Water gate" and spawn["house_exit_door"]==["none"] and not area["Exits"]
    assert any(s[3]=="04-PullSwitch" for s in room["Sprites"])
    native=(source/"src/dungeon.c").read_text()
    steps=[int(x,16) for x in re.search(r"kWatergateSrcs1\[\]\s*=\s*\{([^}]+)\}",native)[1].replace(" ","").split(",")]
    overworld=(source/"src/overworld.c").read_text()
    event=re.search(r"case 59: case 123:(.*?)\bbreak;",overworld,re.S)[1]
    changes=[(int(x),int(y),int(n,16)) for x,y,n in re.findall(r"dst\[XY\((\d+), (\d+)\)\] = (0x[0-9a-f]+);",event)]
    assert changes and "save_ow_event_info[0x3b] |= 32;" in native
    # Exterior after the event, using exactly the same screen packs and palette.
    sys.path.insert(0,str(source/"assets"))
    import tables
    import util
    R=util.load_rom(str(rom))
    gfx=(source/"src/load_gfx.c").read_text()
    def table(key):
        return [int(n,0) for n in re.findall(r"-?0x[\da-f]+|-?\d+",re.search(r"\b"+key+r"\[[^=]+?=\s*\{(.*?)\};",re.sub(r"//[^\n]*","",gfx),re.S)[1],re.I)]
    main=table("kMainTilesets")[256:264]
    theme=area["Header"]["gfx"]
    aux=table("kAuxTilesets")[4*theme:4*theme+4]
    def pack(i):
        b=util.decomp(tables.kCompBgPtrs[i],R.get_byte,False)
        return [b[j:j+24] for j in range(0,len(b),24)]
    packs=main[:3]+[aux[j] or main[j+3] for j in range(4)]+main[7:]
    bg=[(b,i in (0,3,4,5)) for i,k in enumerate(packs) for b in pack(k)[:64]]
    animated=pack(0x5a)[:32]
    pal=[0]*128
    def put(addr,index,count):
        for j in range(count):
            pal[index+16*j:index+16*j+7]=R.get_words(addr+14*j,7)
    put(0x9be6c8,33,5)
    i=area["Header"]["palette"]
    a,b,c=table("kOwBgPalInfo")[3*i:3*i+3]
    put(0x9be86c+42*a,41,3);put(0x9be86c+42*b,89,3);put(0x9be604+14*c,113,1)
    rgb=lambda w:tuple((n<<3)|(n>>2) for n in ((w>>s)&31 for s in (0,5,10)))
    @lru_cache(None)
    def tile(w):
        n,q=w&511,(w>>10)&7
        raw,hi=bg[n] if not 448<=n<480 else (animated[n-448],False)
        values=[]
        for y in range(8):
            y=7-y if w&0x8000 else y
            for x in range(8):
                x=x if w&0x4000 else 7-x
                z=sum(((raw[i]>>x)&1)<<k for k,i in enumerate((y*2,y*2+1,16+y)))
                values.append(rgb(pal[q*16+z+(8 if hi else 0)] if z else 0x2669))
        im=Image.new("RGB",(8,8));im.putdata(values);return im
    words=R.get_words(0x8f8000,3752*4)
    exterior=Image.open(atlas).convert("RGB").crop((1536,3584,2048,4096))
    after=exterior.copy()
    for x,y,i in changes:
        for q,w in enumerate(words[4*i:4*i+4]):
            after.paste(tile(w),(16*x+8*(q%2),16*y+8*(q//2)))
    # Geometry anchor is the north end of the foot of the steps.
    entrance=[1536+16*entry["x"],3584+16*entry["y"]]
    shell_box=(352,176,420,250)
    assert exterior.crop(shell_box).tobytes()==after.crop(shell_box).tobytes(),"The visible portal stamp stays fixed."
    # Read the actual room's 4bpp graphics and the gate's own tile updates.
    compiled=source/"zelda3_assets.dat"
    dump=subprocess.check_output([str(room_tool),str(compiled),f"267:{spawn['blockset']}"])
    assert len(dump)==90624
    bg2,bg1=struct.unpack("<4096H",dump[:8192]),struct.unpack("<4096H",dump[8192:16384])
    vram=struct.unpack("<32768H",dump[24576:90112]);room_pal=struct.unpack("<256H",dump[90112:])
    h=(source/"src/assets.h").read_text()
    count=int(re.search(r"kNumberOfAssets = (\d+)",h)[1])
    tile_index=int(re.search(r"#define kPredefinedTileData\s+.*g_asset_ptrs\[(\d+)\]",h)[1])
    b=compiled.read_bytes()
    sizes=struct.unpack_from(f"<{count}I",b,88)
    start=88+count*4+struct.unpack_from("<I",b,84)[0]
    for size in sizes[:tile_index]:
        start=(start+3)//4*4+size
    start=(start+3)//4*4
    @lru_cache(None)
    def pixels(w):
        base=8192+(w&1023)*16;data=[]
        for yy in range(8):
            y=7-yy if w&32768 else yy
            lo,hi=vram[(base+y)%32768],vram[(base+y+8)%32768]
            for xx in range(8):
                x=xx if w&16384 else 7-xx
                u=((lo>>x)&1)|(((lo>>(8+x))&1)<<1)|(((hi>>x)&1)<<2)|(((hi>>(8+x))&1)<<3)
                data.append(None if not u else rgb(room_pal[((w>>10)&7)*16+u]))
        return data
    def frame(changes):
        img=Image.new("RGB",(96,48))
        for y in range(gate["y"]-1,gate["y"]+5):
            for x in range(gate["x"]-1,gate["x"]+11):
                k=y*64+x;a,c=changes.get(k,bg2[k]),bg1[k];u,v=pixels(a),pixels(c)
                if a&8192 and not c&8192:u,v=v,u
                tile=Image.new("RGB",(8,8));tile.putdata([b or a or (24,20,23) for a,b in zip(u,v)])
                img.paste(tile,(8*(x-gate["x"]+1),8*(y-gate["y"]+1)))
        return img
    indoor=[frame({})]
    for step in steps:
        gatewords=struct.unpack_from("<40H",b,start+step)
        indoor.append(frame({(gate["y"]+y)*64+gate["x"]+x:gatewords[x*4+y] for x in range(10) for y in range(4)}))
    assert len({i.tobytes() for i in indoor})==5
    out.mkdir(parents=True,exist_ok=True)
    evidence=Image.new("RGB",(560,465),"#17251f");d=ImageDraw.Draw(evidence);f=ImageFont.truetype("DejaVuSans.ttf",17)
    for i,(title,im) in enumerate(zip(("Exterior before","Exterior after"),(exterior,after))):
        tile=im.crop((301,159,440,292)).resize((264,253),Image.Resampling.NEAREST)
        evidence.paste(tile,(10+280*i,28));d.text((10+280*i,5),title,font=f,fill="#f2e9d0")
    d.text((10,299),"Inside room 267: the moving sluice",font=f,fill="#f2e9d0")
    for i,im in enumerate(indoor):
        evidence.paste(im.resize((104,52),Image.Resampling.NEAREST),(10+i*110,337))
        d.text((10+i*110,399),["Closed","1","2","3","Open"][i],font=f,fill="#f2e9d0")
    evidence.save(out/"watergate-native-states.png",optimize=True)
    indoor[0].save(out/"watergate-sluice-sprite.png",optimize=True)
    (out/"watergate-reference.json").write_text(json.dumps(dict(area=59,entrance=78,room=267,entryTile=entrance,
        exteriorFixed=True,exteriorOverlayCells=len(changes),interiorGateTile=[gate["x"],gate["y"]],indoorFrames=len(indoor)),indent=2)+"\n")
    print("Verified: fixed exterior portal, outdoor event overlay, five indoor sluice states.")


if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    for k in ("source","rom","atlas","room-tool","out"):
        p.add_argument("--"+k,type=Path,required=True)
    a=p.parse_args()
    render(*(getattr(a,k).resolve() for k in ("source","rom","atlas","room_tool","out")))
