from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,struct
out=Path('dist'); old=Path('../link-rom-fit'); pose=['front','left','back','right','angle']; cams=['south','east','north','west','orbit']
fit={}
font=lambda n:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',n)
p=Image.new('RGB',(1000,470),'#192426');dr=ImageDraw.Draw(p)
dr.text((24,16),'Link: same mesh, sculpted surface',font=font(26),fill='#f7eccc')
dr.text((24,56),'ROM fit above / continuous sculpt below',font=font(17),fill='#bbd1c7')
for j,(pose,c) in enumerate(zip(pose,cams)):
 coords=(20+j*195,90)
 for i,path in enumerate([old/'dist'/f'blender-{c}.png',out/f'sculpt-{pose}.png']):
  im=Image.open(path).convert('RGBA');x,y=coords[0],coords[1]+i*174
  dr.rounded_rectangle((x,y,x+181,y+166),9,fill='#26363a')
  im=im.resize((157,157),Image.Resampling.LANCZOS);p.paste(im,(x+12,y+4),im)
 if pose!='angle':
  a=np.array(Image.open(old/'build'/f'input-{c}.png').convert('RGBA').getchannel('A'))>=128
  b=np.array(Image.open(out/f'sculpt-{pose}.png').convert('RGBA').getchannel('A').resize((40,40),Image.Resampling.BOX))>=128
  fit[pose]=round(float((a&b).sum()/(a|b).sum()),4)
 dr.text((coords[0]+12,438),pose.title(),font=font(17),fill='#f0daa3')
p.save(out/'sculpt-comparison.png')
a=json.loads((out/'mesh-audit.json').read_text());a['silhouette_iou_against_rom_inputs']=fit;a['silhouette_mean']=round(np.mean(list(fit.values())),4)
b=(out/'Link-Single-Mesh-Sculpt.glb').read_bytes();doc=json.loads(b[20:20+struct.unpack_from('<I',b,12)[0]])
assert len(doc['meshes'])==1;prim=doc['meshes'][0]['primitives'];assert len(prim)==1 and 'COLOR_0'in prim[0]['attributes']
assert a['mesh_objects']==a['connected_components']==1 and a['non_manifold_edges']==0 and a['rom_color_attribute_preserved']
assert a['silhouette_mean']>.82
(out/'mesh-audit.json').write_text(json.dumps(a,indent=2))
print(a)
