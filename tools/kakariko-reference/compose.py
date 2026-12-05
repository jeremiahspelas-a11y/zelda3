from PIL import Image,ImageOps
from pathlib import Path
import json
p=Path('private'); f=json.loads(Path('link-body-frame-map.json').read_text())
im=Image.open(p/'Link-tile-atlas.png').convert('RGBA'); palette=Image.open(p/'Link-tile-atlas.png')
im.putalpha(palette.point(lambda x:0 if x==0 else 255,'L'))
a=Image.new('RGBA',(9*40,4*40)); out={}
for i,row in enumerate(f['frames']):
    canvas=Image.new('RGBA',(40,40))
    for l in row['layers']:
        pix=Image.new('RGBA',(16,16))
        for j,t in enumerate(l['tiles']):
            x,y=(t%16)*8,(t//16)*8
            pix.paste(im.crop((x,y,x+8,y+8)),(j%2*8,j//2*8))
        if l['flipX']:pix=ImageOps.mirror(pix)
        if l['flipY']:pix=ImageOps.flip(pix)
        canvas.alpha_composite(pix,(l['x'],l['y']))
    assert canvas.getbbox() is not None
    a.paste(canvas,((i%9)*40,(i//9)*40))
    out.setdefault(row['direction'],[]).append(row['duration_ticks'])
a.save(p/'Link-body-frames.png')
(p/'link-timing.json').write_text(json.dumps(out))
print('36 composed Link body frames, no equipment overlay; four 8-step walks plus idle')
