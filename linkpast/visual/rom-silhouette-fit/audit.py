from pathlib import Path
import json
from PIL import Image,ImageDraw,ImageFont
import numpy as np
dst=Path('dist'); src=Path('build')
m=json.loads((dst/'metrics.json').read_text());m['blender_render_iou']={}
s=Image.new('RGB',(920,520),'#1a2528');p=ImageDraw.Draw(s)
fb='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
f=lambda z:ImageFont.truetype(fb,z)
p.text((24,20),'Link · ROM sprites to Blender',font=f(25),fill='#f6ebcc')
p.text((25,61),'ROM idle frames above / same four Blender views below',font=f(15),fill='#c0d5d1')
for j,r in enumerate(('south','east','north','west')):
  img=Image.open(src/f'input-{r}.png').convert('RGBA')
  rec=Image.open(dst/f'blender-{r}.png').convert('RGBA')
  a=np.array(img.getchannel('A'))>127
  b=np.array(rec.getchannel('A').resize((40,40),Image.Resampling.BOX))>=128
  i=float((a&b).sum()/(a|b).sum());m['blender_render_iou'][r]=round(i,4)
  for y,z in [(104,img.resize((160,160),Image.Resampling.NEAREST)),(280,rec.resize((160,160),Image.Resampling.LANCZOS))]:
   x=26+j*223
   p.rounded_rectangle((x,y,x+201,y+161),8,fill='#223438')
   s.paste(z,(x+20,y),z)
  p.text((41+j*223,459),f'{dict(south="Front",east="Faces left",north="Back",west="Faces right")[r]} · {i:.0%}',font=f(16),fill='#e9d59e')
p.text((25,497),'Outline agreement checks the fit, not inferred depth or unseen anatomy.',font=f(15),fill='#c0d5d1')
s.save(dst/'comparison.png')
m['blender_render_mean_iou']=round(float(np.mean(list(m['blender_render_iou'].values()))),4)
(dst/'metrics.json').write_text(json.dumps(m,indent=2))
print(json.dumps(m,indent=2))
