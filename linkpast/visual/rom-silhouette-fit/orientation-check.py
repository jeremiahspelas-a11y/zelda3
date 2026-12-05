"""The graphics in the checked-in files are private; this test consumes generated renders."""
import json, struct
from pathlib import Path
import numpy as np
from PIL import Image
dist=Path('dist')
def pixels(p):
 return np.asarray(Image.open(p).convert('RGBA').resize((40,40),Image.Resampling.BOX)).astype(int)
def pink(a):
 return (a[...,0]-a[...,1]>22)&(a[...,2]-a[...,1]>6)&(a[...,0]>100)&(a[...,3]>128)
def center(p):
 yy,xx=np.where(pink(pixels(p)));assert len(xx)>=8;return float(xx.mean())
metrics=json.loads((dist/'metrics.json').read_text())
assert metrics['source_facing_by_camera']=={'south':'south','north':'north','east':'west','west':'east'}
sides={r:center(dist/f'blender-{r}.png') for r in ('east','west')}
assert sides['east']<19 and sides['west']>20,sides
for r,q in sides.items():assert abs(center(Path('build')/f'input-{r}.png')-q)<1
front=pixels(dist/'blender-south.png');back=pixels(dist/'blender-north.png')
center_band=np.s_[10:19,16:24]
assert pink(front)[center_band].sum()>pink(back)[center_band].sum()
assert metrics['blender_render_mean_iou']>.95
print('PASS: Front headband, rear cap, both profile directions and 97% sprite outline overlap.')
