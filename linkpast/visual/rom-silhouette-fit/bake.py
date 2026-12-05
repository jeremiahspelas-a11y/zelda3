"""Blender-native construction, packed original camera references, glTF and matched renders."""
import bpy,bmesh,sys,json,math
from mathutils import Vector
from pathlib import Path
bld,dst=[Path(x).resolve() for x in sys.argv[sys.argv.index('--')+1:][:2]]
dst.mkdir(parents=True,exist_ok=True)
m=json.loads((bld/'mesh.json').read_text()); info=m['metrics']
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=8;scene.cycles.use_denoising=False
scene.render.resolution_x=240;scene.render.resolution_y=240;scene.render.resolution_percentage=100
scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
scene.view_settings.view_transform='Standard'
world=bpy.data.worlds.new('Neutral studio');scene.world=world;world.use_nodes=True
world.node_tree.nodes['Background'].inputs['Color'].default_value=(.65,.74,.84,1)
world.node_tree.nodes['Background'].inputs['Strength'].default_value=.73
mesh=bpy.data.meshes.new('Four-view volume boundary');mesh.from_pydata(m['verts'],[],m['faces']);mesh.validate();mesh.update()
obj=bpy.data.objects.new('Link • ROM silhouette reconstruction (idle)',mesh);scene.collection.objects.link(obj)
obj['provenance']='Source RGBA: decoded USA ROM sprites, idle; camera and depth inferred. No armature or animation.'
obj['front_axis']='Blender -Y / exported glTF +Z';obj['source_facing_by_camera']=json.dumps(info['source_facing_by_camera'])
obj['score_before_blender']=info['fit_mean_iou']
def linear(v):
 v=v/255
 return v/12.92 if v<.04045 else ((v+.055)/1.055)**2.4
mat=bpy.data.materials.new('ROM face palette');mat.use_nodes=True
mat.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.91
obj.data.materials.append(mat)
vcol=mesh.color_attributes.new(name='SpritePalette',type='FLOAT_COLOR',domain='CORNER')
for p,c in zip(mesh.polygons,m['colors']):
 p.use_smooth=True
 v=tuple(map(linear,c))+(1,)
 for i in p.loop_indices:vcol.data[i].color=v
node=mat.node_tree.nodes.new('ShaderNodeVertexColor');node.layer_name='SpritePalette'
bs=mat.node_tree.nodes['Principled BSDF']
mat.node_tree.links.new(node.outputs['Color'],bs.inputs['Base Color'])
mat.node_tree.links.new(node.outputs['Color'],bs.inputs['Emission Color']);bs.inputs['Emission Strength'].default_value=.24
smooth=obj.modifiers.new('Soften voxel steps • editable','SMOOTH');smooth.factor=.87;smooth.iterations=4
for n,pos,power,size in [('Key',(2,-3,4),95,3),('Fill',(-3,-1,2),35,2.2),('Rim',(0,3,3),80,2.5)]:
 l=bpy.data.lights.new(n,'AREA');l.energy=power;l.shape='DISK';l.size=size
 o=bpy.data.objects.new(n,l);scene.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector((0,0,.76))-o.location).to_track_quat('-Z','Y').to_euler()
def cam(name,orient,target,span,ref=None):
 d=bpy.data.cameras.new(name);o=bpy.data.objects.new(name,d);scene.collection.objects.link(o)
 d.type='ORTHO';d.ortho_scale=span;o.location=Vector(target)+Vector(orient)
 o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
 if ref:
  i=bpy.data.images.load(str(ref));i.pack()
  d.show_background_images=True;a=d.background_images.new();a.image=i;a.alpha=.45;a.display_depth='BACK'
 return o
cams={}
for r,v in {'north':(0,5,0),'south':(0,-5,0),'west':(-5,0,0),'east':(5,0,0)}.items():
 cams[r]=cam({'south':'Front — face','north':'Back — cap','east':'Profile — faces left','west':'Profile — faces right'}[r],v,(0,0,info['target_z']),info['view_span'],bld/f'input-{r}.png')
cams['orbit']=cam('Three-quarter review',(3,-6,2.1),(0,0,.65),1.72)
scene.camera=cams['orbit']
bpy.ops.object.select_all(action='DESELECT');obj.select_set(True);bpy.context.view_layer.objects.active=obj
bm=bmesh.new();bm.from_mesh(mesh);info['nonmanifold_edges']=sum(not e.is_manifold for e in bm.edges);bm.free()
# Set the saved editor to a clean perspective preview looking directly at the asset.
for a in bpy.context.screen.areas:
 if a.type=='VIEW_3D':
  v=a.spaces.active.region_3d;v.view_distance=2.55;v.view_location=(0,0,.64)
  v.view_rotation=cams['orbit'].rotation_euler.to_quaternion()
obj['open_boundary_or_nonmanifold_edges']=info['nonmanifold_edges']
scene.render.filepath='//Link-review.png'
bpy.ops.wm.save_as_mainfile(filepath=str(dst/'Link-ROM-Idle-Fit.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(dst/'Link-ROM-Idle-Fit.glb'),export_format='GLB',use_selection=True,export_apply=True)
for r,c in cams.items():
 scene.camera=c;scene.render.filepath=str(dst/f'blender-{r}.png')
 bpy.ops.render.render(write_still=True)
(dst/'metrics.json').write_text(json.dumps(info,indent=2))
