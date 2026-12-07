"""Verify and privately render the four native Castle placements and opening frames."""
from functools import lru_cache
from pathlib import Path
import argparse
import hashlib
import json
import re
import sys

from PIL import Image, ImageDraw, ImageFont, ImageChops
import yaml


def table(text, key):
    plain = re.sub(r"//[^\n]*", "", text)
    values = re.search(r"\b" + key + r"\[[^=]+?=\s*\{(.*?)\};", plain, re.S)[1]
    return [int(v, 0) for v in re.findall(r"-?0x[\da-f]+|-?\d+", values, re.I)]


def build(source, rom, atlas, out):
    assert hashlib.sha1(rom.read_bytes()).hexdigest() == "6d4f10a8b10e10dbe624cb23cf03b88bb8252973"
    sys.path.insert(0, str(source / "assets"))
    import tables
    import util
    R = util.load_rom(str(rom))
    area = yaml.safe_load((source / "assets" / "overworld" / "overworld-27.yaml").read_text())
    entries = {e["entrance_id"]: e for e in area["Entrances"]}
    exits = {e["room"]: e["door"] for e in area["Exits"] if e.get("door", [None])[0] == "palace"}
    expected = [(3, 96, "West"), (4, 97, "Central"), (5, 98, "East"), (36, 224, "Tower")]
    assert len(exits) == len(expected)
    world = Image.open(atlas).convert("RGB")
    stamps = []
    placements = []
    for entry, room, label in expected:
        e = entries[entry]
        assert exits[room][1:] == [e["x"], e["y"]]
        x, y = 1536 + 16 * e["x"], 1536 + 16 * e["y"]
        stamps.append(world.crop((x-10, y, x+42, y+32)))
        placements.append(dict(entrance=entry, room=room, name=label, spriteAnchor=[x+16, y+32], facing="south"))
    assert len({s.tobytes() for s in stamps}) == 1, "One identical trim and door stamp"
    gfx = (source / "src/load_gfx.c").read_text()
    main = table(gfx, "kMainTilesets")[256:264]
    theme = area["Header"]["gfx"]
    aux = table(gfx, "kAuxTilesets")[4*theme:4*theme+4]
    packs = main[:3] + [aux[j] or main[j+3] for j in range(4)] + main[7:]
    @lru_cache(None)
    def pack(k):
        data = util.decomp(tables.kCompBgPtrs[k], R.get_byte, False)
        return [data[i:i+24] for i in range(0,len(data),24)]
    bg = [(tile, i in (0,3,4,5)) for i,k in enumerate(packs) for tile in pack(k)[:64]]
    bg_anim = pack(0x5a)[:32]
    pal = [0] * 128
    def setpal(addr,index,count):
        for j in range(count):
            pal[index+16*j:index+16*j+7] = R.get_words(addr+14*j,7)
    p = area["Header"]["palette"]
    a,b,c = table(gfx,"kOwBgPalInfo")[3*p:3*p+3]
    setpal(0x9be6c8,33,5)
    setpal(0x9be86c+42*a,41,3)
    setpal(0x9be86c+42*b,89,3)
    setpal(0x9be604+14*c,113,1)
    @lru_cache(None)
    def tile(w):
        n, q = w & 0x1ff, (w>>10) & 7
        raw, hi = bg[n] if not 448 <= n < 480 else (bg_anim[n-448],False)
        im=Image.new("RGB",(8,8))
        colors=[]
        for y in range(8):
            yy=y if w&0x8000 else 7-y
            for x in range(8):
                xx=x if w&0x4000 else 7-x
                v=sum(((raw[j]>>xx)&1)<<bit for bit,j in enumerate((yy*2,yy*2+1,16+yy)))
                value=pal[q*16+v+(8 if hi else 0)] if v else 0x2669
                colors.append(tuple((a<<3)|(a>>2) for a in ((value>>s)&31 for s in (0,5,10))))
        im.putdata(colors)
        return im
    words=R.get_words(0x8f8000,3752*4)
    frames=[stamps[0].crop((10,0,42,32))]
    anim=table((source/"src/overworld.c").read_text(),"kDoorAnimTiles")
    for step in (12,16):
        img=Image.new("RGB",(32,32))
        for p,id in enumerate(anim[step:step+4]):
            for q,w in enumerate(words[id*4:id*4+4]):
                img.paste(tile(w),(16*(p%2)+8*(q%2),16*(p//2)+8*(q//2)))
        frames.append(img)
    assert frames[0].getpixel((8,21)) != frames[2].getpixel((8,21))
    diff = ImageChops.difference(frames[1], frames[2])
    assert diff.crop((0,8,9,28)).getbbox() and diff.crop((23,8,32,28)).getbbox()
    out.mkdir(exist_ok=True,parents=True)
    board=Image.new("RGB",(528,205),"#17251f"); draw=ImageDraw.Draw(board)
    font=ImageFont.truetype("DejaVuSans.ttf",15)
    for i,(name,im) in enumerate(zip(("Original closed","Side remnants","Original open"),frames)):
        board.paste(im.resize((160,160),Image.Resampling.NEAREST),(i*176+8,8))
        draw.text((i*176+8,177),name,font=font,fill="#fff6d8")
    board.save(out/"palace-native-opening.png",optimize=True)
    (out/"palace-instances.json").write_text(json.dumps({"area":27,"placements":placements},indent=2)+"\n")
    print("Verified: four identical exterior stamps and two original Castle opening tile updates.")

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    for name in ("source","rom","atlas","out"):
        p.add_argument("--"+name,type=Path,required=True)
    q=p.parse_args()
    build(q.source.resolve(),q.rom.resolve(),q.atlas.resolve(),q.out.resolve())
