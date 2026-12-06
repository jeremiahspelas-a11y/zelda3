"""Render-source parity and native Blender export for the private prop study."""
import bpy, bmesh, json, sys
from pathlib import Path
from mathutils import Vector
models,out=sys.argv[sys.argv.index('--')+1:]
d=json.loads(Path(models).read_text())
root=Path(out);root.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
mat=bpy.data.materials.new('ROM sampled palette')
mat.use_nodes=True
nodes=mat.node_tree.nodes
vc=nodes.new('ShaderNodeVertexColor');vc.layer_name='Color'
mat.node_tree.links.new(vc.outputs['Color'],nodes.get('Principled BSDF').inputs['Base Color'])
nodes.get('Principled BSDF').inputs['Roughness'].default_value=.83
def srgb(x):
 x=x/255
 return x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4
for i,(name,v) in enumerate(d['models'].items()):
 mesh=bpy.data.meshes.new(name)
 mesh.from_pydata([(x,-z,y) for x,y,z in v['p']],[],v['f']);mesh.update()
 bm=bmesh.new();bm.from_mesh(mesh)
 assert all(e.is_manifold and e.is_contiguous for e in bm.edges),name
 assert bm.calc_volume(signed=True)>0,name
 bm.free()
 ob=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(ob)
 ob.location=(i*2.65,0,0)
 ob['source_ground_pivot']='Same ROM stamped ground center as runtime'
 color=mesh.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
 for k,c in enumerate(v['c']):color.data[k].color=(*map(srgb,c),1)
 mesh.materials.append(mat)
 for f in mesh.polygons:f.use_smooth=True
 print(name,len(mesh.vertices),len(mesh.polygons),'closed outward normals')
bpy.ops.wm.save_as_mainfile(filepath=str(root/'sprite-props.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(root/'sprite-props.glb'),export_format='GLB')
