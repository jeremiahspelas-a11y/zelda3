"""Four direction RGBA frame atlas -> reference-constrained volume + colored surface.
No game data embedded in source. Input directions and frame stride are arguments."""
import argparse,json,collections,hashlib
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt,gaussian_filter,label
p=argparse.ArgumentParser()
p.add_argument('sheet',type=Path);p.add_argument('out',type=Path)
p.add_argument('--size',type=int,default=40);p.add_argument('--column',type=int,default=0)
p.add_argument('--rows',nargs=4,default=['north','south','west','east'])
p.add_argument('--profile-convention',choices=('sprite-facing','camera-side'),default='sprite-facing',
 help='sprite-facing: east-facing artwork belongs at camera west, and vice versa')
a=p.parse_args();a.out.mkdir(parents=True,exist_ok=True)
D=a.size; up=3; sc=16
sheet=Image.open(a.sheet).convert('RGBA')
source_of={r:r for r in a.rows}
if a.profile_convention=='sprite-facing': source_of.update(east='west',west='east')
raw={r:np.array(sheet.crop((a.column*D,j*D,(a.column+1)*D,(j+1)*D))) for j,r in enumerate(a.rows)}
imgs={camera:raw[facing] for camera,facing in source_of.items()}
assert set(imgs)=={'north','south','west','east'}
masks={r:v[:,:,3]>127 for r,v in imgs.items()}
assert all(m.any() and not m.all() for m in masks.values())
# Subpixel domain: Z up, front faces -Y. Opposite views are mirrored into common coordinates.
xs=np.arange(9*up,31*up); ys=xs.copy(); zs=np.arange(5*up,33*up)
u=np.arange(D*up)
sdf={}; nearest={}
for r,m in masks.items():
  enlarged=np.repeat(np.repeat(m,up,0),up,1)
  sdf[r]=(distance_transform_edt(enlarged)-distance_transform_edt(~enlarged))/up
  nearest[r]=distance_transform_edt(~m,return_distances=False,return_indices=True)
def project(x,y):
  return {'south':x,'north':D*up-1-x,'east':y,'west':D*up-1-y}
def sample(r,u):
  return sdf[r][zs[:,None,None],u[None,:,:]]
x,y=np.meshgrid(xs,ys,indexing='ij')
v=project(x,y)
def field(lax,rounding,skip=None):
  axes=[]
  for names in (('south','north'),('east','west')):
    s=[sample(r,v[r]) for r in names if r!=skip]
    b=s[0] if len(s)==1 else .68*np.maximum(*s)+.32*np.minimum(*s)
    axes.append(b)
  g=np.minimum(*axes)-rounding*np.maximum(0,1-np.abs(axes[0]-axes[1]))
  solid=gaussian_filter(g,sigma=.84)>=lax
  labels,n=label(solid)
  hist=np.bincount(labels.ravel());hist[0]=0
  return labels==(hist.argmax())
def projected(o,r):
  result=np.zeros((D*up,D*up),bool)
  if r in ('south','north'):
    result[np.ix_(zs,xs)]=o.any(2)
  else:
    result[np.ix_(zs,ys)]=o.any(1)
  if r in ('north','west'):result=result[:,::-1]
  return result.reshape(D,up,D,up).mean(axis=(1,3))>=.36
def score(o,r):
  m=masks[r];k=projected(o,r)
  return float((m&k).sum()/(m|k).sum())
runs=[]
for threshold in [-.36,-.18,0,.16,.32,.48]:
 for roundness in [0,.34,.68]:
   o=field(threshold,roundness)
   ss={r:score(o,r) for r in masks}
   runs.append((np.mean(list(ss.values())),threshold,roundness,ss,o))
avg,t,rd,ss,solid=max(runs,key=lambda r:r[0])
heldout={r:round(score(field(t,rd,skip=r),r),4) for r in masks}
xyz=np.argwhere(solid)
# Emit only external quads, with shared vertices and per-face source color. No billboards.
face_sides=[(0,-1,[(0,0,0),(0,0,1),(0,1,1),(0,1,0)],'west'),
 (0,1,[(1,0,0),(1,1,0),(1,1,1),(1,0,1)],'east'),
 (1,-1,[(0,0,0),(1,0,0),(1,0,1),(0,0,1)],'south'),
 (1,1,[(0,1,0),(0,1,1),(1,1,1),(1,1,0)],'north'),
 (2,-1,[(0,0,0),(0,1,0),(1,1,0),(1,0,0)],None),
 (2,1,[(0,0,1),(1,0,1),(1,1,1),(0,1,1)],None)]
# array index order is [image row, x, y]; model local Z reverses row.
occ={(int(j),int(k),int(len(zs)-1-i)) for i,j,k in xyz}
zz=np.min([c[2] for c in occ])
verts=[];faces=[];colors=[]; idmap={}
def id_(q):
 if q not in idmap:
   idmap[q]=len(verts)
   verts.append([(q[0]+xs[0]-D*up/2)/(up*sc),(q[1]+ys[0]-D*up/2)/(up*sc),(q[2]-zz)/(up*sc)])
 return idmap[q]
cap=raw['north'][7:22,:,:3]
ok=(cap[:,:,1].astype(int)>cap[:,:,0].astype(int)+22)&(cap[:,:,1].astype(int)>cap[:,:,2].astype(int)+28)&(raw['north'][7:22,:,3]>127)
caprank=np.empty((0,3))
if ok.any():
 capcolors,count=np.unique(cap[ok],axis=0,return_counts=True)
 caprank=capcolors[np.argsort(count)[::-1][:3]].astype(float)
def paint(dir,i,j,k,upward=False):
 xx=xs[j]//up;yy=ys[k]//up;py=int(zs[len(zs)-1-i]//up)
 cols={'south':xx,'north':D-1-xx,'east':yy,'west':D-1-yy}
 if not dir:
   # Upward faces prefer visible cap/hair colors from the nearest cardinal reference.
   dir='south' if yy<D//2 else 'north'
 u=int(cols[dir])
 if upward and py <= 18:
   # The ROM has no overhead view. Infer the cap crown from sampled green cloth,
   # never smear the front headband across the top or down the back.
   if len(caprank):
    shade=min(1.,abs(xx-D/2)/8)
    return np.round(caprank[0]*(1-.12*shade)+caprank[-1]*(.12*shade)).astype(int).tolist()
 if not masks[dir][py,u]:
   py,u=(int(q) for q in nearest[dir][:,py,u])
 return imgs[dir][py,u,:3].tolist()
for q in sorted(occ):
 for axis,k,quad,d in face_sides:
   n=list(q);n[axis]+=k
   if tuple(n) in occ:continue
   faces.append([id_(tuple(q[j]+v[j] for j in range(3))) for v in quad])
   colors.append(paint(d,q[2],q[0],q[1],axis==2 and k==1))
for r,im in imgs.items():Image.fromarray(im).save(a.out/f'input-{r}.png')
yoff=(zs[-1]+1)-(len(zs)-zz)
# To align reference top/bottom with Blender check cameras in the same pixel frame:
ground_image_row=(zs[-1]+1-zz)/up
metrics={'method':'four silhouettes, softened opposite-view consensus; camera/depth inferred',
 'frame':a.column,'source_facing_by_camera':source_of,'voxel_count':len(occ),'verts':len(verts),'quads':len(faces),'fit_mean_iou':round(float(avg),4),
 'fit_iou':{k:round(v,4) for k,v in ss.items()},'leave_one_out_iou':heldout,
 'ground_image_row':ground_image_row,'target_z':(ground_image_row-D/2)/sc,'view_span':D/sc,
 'sheet_sha256':hashlib.sha256(a.sheet.read_bytes()).hexdigest(),'threshold':t,'roundness':rd}
(a.out/'mesh.json').write_text(json.dumps({'verts':verts,'faces':faces,'colors':colors,'metrics':metrics},separators=(',',':')))
(a.out/'metrics.json').write_text(json.dumps(metrics,indent=2))
print(json.dumps(metrics,indent=2))
