"""Create the floor-only swatch from an unobstructed patch of the native room."""
from pathlib import Path
import argparse
from PIL import Image
FLOOR_COLORS={(107,74,49),(123,90,66),(140,107,82)}

def extract(source,dest):
    with Image.open(source) as original:
        assert original.size==(224,176)
        tile=original.convert('RGB').crop((96,80,128,112))
    assert {c for _,c in tile.getcolors()}==FLOOR_COLORS
    floor=Image.new('RGB',(224,176))
    for y in range(0,176,32):
        for x in range(0,224,32):floor.paste(tile,(x,y))
    floor.save(dest,optimize=True)

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('source',type=Path);p.add_argument('dest',type=Path)
    a=p.parse_args();extract(a.source,a.dest)
