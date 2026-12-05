"""Preview-only one-skin rig and low-overhead native skin palette from ROM walk phase cues."""
import bpy,math,sys,json,struct,bmesh
from pathlib import Path
from mathutils import Matrix,Vector
f,g,dst=map(lambda p:Path(p).resolve(),sys.argv[sys.argv.index('--')+1:][:3])
gait=json.loads(g.read_text());dst.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(f))
sc=bpy.context.scene;obj=next(o for o in sc.objects if o.type=='MESH')
oldcount=len(obj.data.vertices);assert len([o for o in sc.objects if o.type=='MESH'])==1
# The ROM has no real-world height. Use 1.42 without the cap, about 1.50 to its tip,
# and give the boots/legs a little more length while keeping broad sprite proportions.
def ss(v,a,b):
 t=max(0,min(1,(v-a)/(b-a)));return t*t*(3-2*t)
for v in obj.data.vertices:
 x,y,z=v.co
 head=ss(z,.62,.80);leg=1-ss(z,.14,.48)
 v.co=(x*(.98-.074*head),y*(.95-.048*head),z*1.045+.13*ss(z,0,.55)+.018*math.sin(min(1,z/.58)*math.pi)*leg)
obj.data.update()
h=max(v.co.z for v in obj.data.vertices)
scale=1.50/h
for v in obj.data.vertices:v.co*=scale
arm=bpy.data.armatures.new('Link Preview Skeleton')
rig=bpy.data.objects.new('Link Preview Skeleton',arm);sc.collection.objects.link(rig)
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);bpy.context.view_layer.objects.active=rig
bpy.ops.object.mode_set(mode='EDIT')
defs={}
def bone(n,a,b,parent=None,deform=True):
 q=arm.edit_bones.new(n);q.head=a;q.tail=b;q.use_deform=deform
 if parent:q.parent=arm.edit_bones[parent]
 defs[n]=(Vector(a),Vector(b))
bone('root',(0,0,0),(0,0,.24),deform=True)
bone('pelvis',(0,0,.49),(0,0,.62),'root')
bone('chest',(0,0,.61),(0,0,.76),'pelvis')
bone('head',(0,0,.75),(0,0,1.34),'chest')
for side,j in [('L',1),('R',-1)]:
 bone('thigh.'+side,(j*.163,0,.47),(j*.16,-.014,.26),'pelvis')
 bone('shin.'+side,(j*.16,-.014,.26),(j*.16,-.035,.07),'thigh.'+side)
 bone('arm.'+side,(j*.31,0,.68),(j*.39,0,.49),'chest')
 bone('forearm.'+side,(j*.39,0,.49),(j*.39,0,.32),'arm.'+side)
bpy.ops.object.mode_set(mode='OBJECT')
vgs={n:obj.vertex_groups.new(name=n) for n in defs}
for v in obj.data.vertices:
 x,y,z=v.co;ax=abs(x);side='L' if x>=0 else 'R'
 head=ss(z,.68,.89)
 arm_w=ss(ax,.23,.365)*ss(z,.22,.40)*(1-ss(z,.68,.78))*(1-head)
 leg_w=(1-ss(z,.32,.48))*(1-arm_w)*(1-head)
 rest=max(0,1-head-arm_w-leg_w)
 shin=1-ss(z,.235,.32);fore=1-ss(z,.448,.56);chest=ss(z,.48,.72)
 w={'head':head,'chest':rest*chest,'pelvis':rest*(1-chest),'thigh.'+side:leg_w*(1-shin),'shin.'+side:leg_w*shin,'arm.'+side:arm_w*(1-fore),'forearm.'+side:arm_w*fore}
 vtotal=sum(w.values())
 for n,k in w.items():
   if k>.00001:vgs[n].add([v.index],k/vtotal,'REPLACE')
mod=obj.modifiers.new('One skin, one skeleton','ARMATURE');mod.object=rig
obj.parent=rig;obj.name='Link – one connected preview skin';obj['art_scale']='1.50 m to the cap tip, selected scene scale. No canonical height claim.'
obj['art_scale_body']='About 1.42 m without cap for staging, not canonical.'
obj['animation_provenance']='ROM east-facing boot spacing/phase durations constrain motion; limbs and rotations are interpreted.'
sc.render.fps=60
names=list(defs); rig.animation_data_create()
C=Matrix(((1,0,0,0),(0,0,1,0),(0,-1,0,0),(0,0,0,1)))
def pose(angles=None,hop=False):
 for n in names:
  b=rig.pose.bones[n];b.rotation_mode='XYZ';b.rotation_euler=(0,0,0);b.location=(0,0,0)
 if angles:
  i,a,b=angles
  for side,j in [('L',1),('R',-1)]:
   swing=a*j
   rig.pose.bones['thigh.'+side].rotation_euler.x=.73*swing
   rig.pose.bones['shin.'+side].rotation_euler.x=-.36*max(0,-swing)-.09*b
   rig.pose.bones['arm.'+side].rotation_euler.x=-.54*swing
   rig.pose.bones['forearm.'+side].rotation_euler.x=-.18-.12*max(0,swing)
  rig.pose.bones['chest'].rotation_euler.z=.041*a
  rig.pose.bones['root'].location.z=.012*b
 if hop:
  for side in ['L','R']:
   rig.pose.bones['thigh.'+side].rotation_euler.x=.27
   rig.pose.bones['shin.'+side].rotation_euler.x=-.44
   rig.pose.bones['arm.'+side].rotation_euler.x=-.24
 bpy.context.view_layer.update()
 def skin(n):
  b=rig.pose.bones[n]
  return C@b.matrix@b.bone.matrix_local.inverted()@C.inverted()
 return {n:[round(skin(n)[i][j],7) for j in range(4) for i in range(4)] for n in names}
idle=pose();drop=pose(hop=True)
walk=[];m=max(g['bootWidth'] for g in gait); n=min(g['bootWidth'] for g in gait)
angles=[]
for i,g in enumerate(gait):
 a=(.48+.52*(g['bootWidth']-n)/max(1,m-n))*math.sin((i+.12)*math.tau/8)
 b=(g['footBottom']-min(t['footBottom'] for t in gait))
 angles.append((i,a,b));walk.append(pose((i,a,b)))
clip=bpy.data.actions.new('Walk · ROM profile timing');rig.animation_data.action=clip
frame=1
for idx,(i,t) in enumerate(zip(angles,gait)):
 sc.frame_set(frame);pose(i)
 for n in names:
  b=rig.pose.bones[n];b.keyframe_insert('rotation_euler',frame=frame);b.keyframe_insert('location',frame=frame)
 frame+=t['originalTicks']
sc.frame_set(frame);pose(angles[0])
for n in names:
 b=rig.pose.bones[n];b.keyframe_insert('rotation_euler',frame=frame);b.keyframe_insert('location',frame=frame)
sc.frame_start=1;sc.frame_end=frame
sc.frame_set(1);bpy.ops.object.select_all(action='DESELECT');obj.select_set(True);rig.select_set(True);bpy.context.view_layer.objects.active=obj
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(dst/'Link-Kakariko-Preview.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(dst/'Link-Kakariko-Preview.glb'),export_format='GLB',use_selection=True,export_animations=True)
raw=(dst/'Link-Kakariko-Preview.glb').read_bytes();doc=json.loads(raw[20:20+struct.unpack_from('<I',raw,12)[0]])
dnames=[doc['nodes'][i]['name'] for i in doc['skins'][0]['joints']]
assert len(dnames)<=16 and len(dnames)>4
assert oldcount==len(obj.data.vertices) and doc.get('animations')
flatten=lambda p:[x for n in dnames for x in p[n]]
(dst/'link-poses.json').write_text(json.dumps({'height':1.5,'modelOnlyScale':True,'names':dnames,'idle':flatten(idle),'drop':flatten(drop),'walk':[flatten(p) for p in walk],'frames':gait},separators=(',',':')))
print('PASS: one weighted Blender mesh, %d bones, %s; glTF joint order %s'%(len(dnames),doc['animations'][0]['name'],dnames))
