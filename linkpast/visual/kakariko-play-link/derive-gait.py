"""Use the ROM profile's boot pixels and frame durations to constrain a 3D walk."""
import json
from pathlib import Path
from PIL import Image
p=Path('../kakariko-reference/private');im=Image.open(p/'Link-body-frames.png').convert('RGBA')
ticks=json.loads((p/'link-timing.json').read_text())['east'][1:]
v=[]
for i in range(1,9):
 # Profile boot hue from the ROM: red/orange pixels at the lowest 5 occupied rows.
 m=im.crop((i*40,3*40,(i+1)*40,4*40));b=m.getbbox();low=b[3]
 candidates=[(x,y) for y in range(low-5,low) for x in range(40) if (lambda c:c[3]>127 and c[0]>120 and c[0]>c[1]*1.45 and c[0]>c[2]*1.55)(m.getpixel((x,y)))]
 v.append({'frame':i,'bootWidth':max((x for x,y in candidates),default=20)-min((x for x,y in candidates),default=20)+1,
           'footBottom':low,'originalTicks':ticks[i-1]})
assert len(set(x['bootWidth'] for x in v))>1
Path('rom-gait.json').write_text(json.dumps(v,indent=2))
print(v)
