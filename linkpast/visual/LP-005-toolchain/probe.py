"""LP-005: original two-joint geometry used only to probe the toolchain."""
import sys
from pathlib import Path
import bpy, math
from mathutils import Vector

out = Path(sys.argv[sys.argv.index("--")+1]).resolve()
out.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
arm = bpy.data.armatures.new("ProbeRig")
rig = bpy.data.objects.new("ProbeRig",arm)
bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
rig.select_set(True)
bpy.ops.object.mode_set(mode="EDIT")
a=arm.edit_bones.new("root")
a.head=(0,0,0)
a.tail=(0,0,.85)
b=arm.edit_bones.new("hinge")
b.head=a.tail
b.tail=(0,0,1.65)
b.parent=a
b.use_connect=True
bpy.ops.object.mode_set(mode="OBJECT")
mesh = bpy.data.meshes.new("WeightedProbe")
slices = [(0,.28),(.55,.25),(.85,.25),(1.15,.23),(1.66,.18)]
verts=[(x*w,y*w,z) for z,w in slices for x,y in [(-1,-1),(1,-1),(1,1),(-1,1)]]
faces=[(3,2,1,0),(16,17,18,19)]
for j in range(4):
    for i in range(4):
        k=(i+1)%4;n=j*4
        faces.append((n+i,n+k,n+k+4,n+i+4))
mesh.from_pydata(verts,[],faces);mesh.update()
o=bpy.data.objects.new("WeightedProbe",mesh)
bpy.context.collection.objects.link(o)
o.parent=rig
mod=o.modifiers.new("Weights","ARMATURE")
mod.object=rig
root=o.vertex_groups.new(name="root")
hinge=o.vertex_groups.new(name="hinge")
for j,p in enumerate((0,.1,.5,.9,1)):
    inds=list(range(4*j,4*j+4))
    if p<1: root.add(inds,1-p,"REPLACE")
    if p>0: hinge.add(inds,p,"REPLACE")
for name,color in [("Teal",(.09,.48,.48,1)),("Linen",(.75,.51,.20,1))]:
    mat=bpy.data.materials.new(name)
    mat.diffuse_color=color
    mat.use_nodes=True
    mat.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value=color
    o.data.materials.append(mat)
for p in mesh.polygons: p.material_index=0 if p.center.z<.85 else 1
b=rig.pose.bones["hinge"]
b.rotation_mode="XYZ"
sc=bpy.context.scene
sc.frame_start=1;sc.frame_end=49;sc.render.fps=24
for f,angle in [(1,0),(13,.57),(25,0),(37,-.57),(49,0)]:
    b.rotation_euler[0]=angle
    b.keyframe_insert(data_path="rotation_euler", frame=f)
rig.animation_data.action.name="Probe Bend"
sc.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(out/"probe.blend"))
bpy.ops.export_scene.gltf(filepath=str(out/"probe.glb"),export_format="GLB",export_animations=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(out/"probe.glb"))
rig=next(x for x in bpy.context.scene.objects if x.type=="ARMATURE")
obj=next(x for x in bpy.context.scene.objects if x.type=="MESH")
sc=bpy.context.scene
sc.frame_set(1)
a=obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.vertices[-1].co.copy()
sc.frame_set(13)
b=obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.vertices[-1].co.copy()
assert len(rig.data.bones)==2 and len(obj.vertex_groups)==2 and len(bpy.data.actions)>=1
assert (a-b).length>.1,(a,b)
print("LP-005 OK: rig, skinning, animation, GLB reimport, deformation delta",round((a-b).length,4))
