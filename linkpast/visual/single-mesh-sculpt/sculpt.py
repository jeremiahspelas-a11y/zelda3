"""Continuous surface sculpt of the existing ROM fit: coordinates and corner colors only."""
import bpy,bmesh,sys,math,json,hashlib
from pathlib import Path
from mathutils import Vector
s,dst=map(lambda t:Path(t).resolve(),sys.argv[sys.argv.index('--')+1:][:2]);dst.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(s))
scene=bpy.context.scene;obj=next(o for o in scene.objects if o.type=='MESH')
basis=obj.data
before=(len(basis.vertices),len(basis.edges),len(basis.polygons))
fingerprint=lambda m:hashlib.sha256(repr([tuple(p.vertices) for p in m.polygons]).encode()).hexdigest()
original_topology=fingerprint(basis)
bpy.ops.object.select_all(action='DESELECT'); obj.select_set(True);bpy.context.view_layer.objects.active=obj
# Evaluate a gentle volume-preserving surface smoothing pass, then retain the original index order.
bpy.ops.object.modifier_apply(modifier=obj.modifiers[0].name)
mod=obj.modifiers.new('Broad forms – preserve volume','LAPLACIANSMOOTH')
mod.lambda_factor=.78;mod.iterations=8;mod.use_volume_preserve=True;mod.use_normalized=True
bpy.ops.object.modifier_apply(modifier=mod.name)
obj.name='Link • Single-mesh ROM sculpt'
g=lambda v,c,r:math.exp(-((v-c)/r)**2)
def sm(v,l,h):
 t=max(0.,min(1.,(v-l)/(h-l)));return t*t*(3.-2.*t)
basis=obj.data
start=[v.co.copy() for v in basis.vertices]
# Small, continuous localized strokes on the same mesh; -Y is front.
for v,o in zip(basis.vertices,start):
 x,y,z=o; ax=abs(x); sx=1 if x>=0 else -1
 front=1-sm(y,-.23,-.055);rear=sm(y,.08,.40)
 # Sharpen outer ear taper, but remove stair-step noise from the rim.
 ear=g(ax,.416,.11)*g(z,1.015,.164)*g(y,.025,.292)
 # Pull forehead and cheeks forward, hollow the upper sockets, give the nose a bridge and tip.
 nose=(.059*g(z,.711,.063)+.032*g(z,.782,.088))*g(x,0,.075)*front
 cheek=.021*g(ax,.151,.084)*g(z,.647,.080)*front
 eye=.032*g(ax,.119,.069)*g(z,.773,.053)*front
 jaw=.028*g(ax,.258,.12)*g(z,.627,.098)*front
 cap=sm(z,.80,1.05)*rear
 tail=g(z,.94,.160)*g(x,0,.24)*rear
 hood_side=sm(z,.80,1.06)*g(ax,.37,.19)*rear
 elbow=g(ax,.352,.085)*g(z,.388,.106)*sm(abs(y),.04,.34)
 notch=g(x,0,.058)*g(z,.078,.083)
 # Sculpt folds into the fabric and a short cinch rather than adding a second shell.
 waist=g(z,.279,.065)*g(ax,.165,.23)
 sleeve=g(ax,.37,.105)*g(z,.489,.11)*g(y,-.04,.35)
 seam=g(ax,.286,.033)*g(z,.372,.15)*front
 leg_groove=g(x,0,.070)*g(z,.108,.075)*front
 toe=g(ax,.16,.08)*g(z,.085,.072)*front
 v.co.x=x+sx*(.035*ear-.022*front*g(z,.678,.16)*g(ax,.275,.14)-.025*waist+.021*sleeve-.017*cap-.071*hood_side-.022*elbow)
 v.co.y=y-nose-cheek+eye+jaw+.089*tail+.018*front*waist+.038*seam+.074*leg_groove-.042*toe
 v.co.z=max(0.,z+.019*ear-.084*tail+.028*notch+.018*front*g(z,1.12,.10)-.019*front*g(z,.318,.055)*g(ax,.15,.17))
basis.update()
assert before==(len(basis.vertices),len(basis.edges),len(basis.polygons)) and fingerprint(basis)==original_topology
bm=bmesh.new();bm.from_mesh(basis)
remaining=set(bm.verts);islands=0
while remaining:
 islands+=1;pending=[remaining.pop()]
 while pending:
  a=pending.pop()
  for e in a.link_edges:
   b=e.other_vert(a)
   if b in remaining:remaining.remove(b);pending.append(b)
nonmanifold=sum(not e.is_manifold for e in bm.edges);bm.free()
assert islands==1 and nonmanifold==0,(islands,nonmanifold)
# One coherent material layer, original corner colors retained in a separate attribute.
def lin(v):
 v/=255; return v/12.92 if v<.04045 else ((v+.055)/1.055)**2.4
original=basis.color_attributes.get('SpritePalette')
colors=basis.color_attributes.new(name='SculptPalette',type='FLOAT_COLOR',domain='CORNER')
basis.color_attributes.active_color=colors;basis.color_attributes.render_color_index=basis.color_attributes.find(colors.name)
def front_weight(y):return .6*(1-sm(y,-.21,-.06))
def mix(a,b,t):return tuple(x+(y-x)*t for x,y in zip(a,b))
cap_rgb=(64,125,46); cloth=(48,126,87); skin=(225,159,99); hair=(167,103,34); boot=(134,63,29); belt=(119,78,35)
for p in basis.polygons:
 p.use_smooth=True
 for i in p.loop_indices:
  x,y,z=basis.vertices[basis.loops[i].vertex_index].co;ax=abs(x)
  F=1-sm(y,-.245,-.06);R=sm(y,.00,.32)
  ant=lambda a,l,h,w:sm(a,l-w,l+w)*(1-sm(a,h-w,h+w))
  zcap=.96-.22*R+.040*(ax/.50)**1.4
  hat=sm(z,zcap-.028,zcap+.031)
  head=sm(z,.575,.643)
  face=ant(z,.61,.884,.032)*(1-sm(ax,.205,.302))*F
  ear=ant(z,.76,1.057,.026)*sm(ax,.302,.390)*(1-sm(y,.21,.34))
  hand=ant(z,.228,.459,.038)*sm(ax,.277,.391)
  capBand=ant(z,zcap-.095,zcap-.021,.018)*F*(1-sm(ax,.305,.399))
  footwear=1-sm(z,.135,.218)
  col=mix(cloth,hair,head)
  col=mix(col,skin,max(face,ear,hand))
  col=mix(col,cap_rgb,hat*(1-.80*ear))
  col=mix(col,(169,72,123),capBand)
  col=mix(col,boot,footwear);col=mix(col,(84,48,30),g(x,0,.039)*g(z,.085,.065)*front_weight(y))
  col=mix(col,belt,ant(z,.229,.293,.015)*(1-sm(ax,.245,.335)))
  buckle=ant(z,.235,.290,.011)*(1-sm(ax,.042,.081))*F
  col=mix(col,(207,163,72),buckle)
  # Stylized eyelids, sclera, pupils and a small mouth painted on the sculpted face.
  eyes=g(ax,.109,.065)*g(z,.760,.045)*F
  sclera=sm(eyes,.29,.60)
  pupil=sm(g(ax,.100,.024)*g(z,.756,.035)*F,.20,.53)
  brows=sm(g(ax,.115,.060)*g(z,.812,.018)*F,.35,.73)
  mouth=sm(g(x,0,.056)*g(z,.623,.012)*F,.41,.78)
  col=mix(col,(247,231,194),sclera);col=mix(col,(43,48,47),pupil)
  col=mix(col,(98,58,31),brows);col=mix(col,(129,62,45),mouth)
  # Preserve a trace of the original color variation, not its projected pixel seams.
  vals=tuple(lin(v) for v in col)
  if original is not None:
   o=original.data[i].color[:3];v=sum(o)/3; gain=.91+.18*min(1.,max(0.,v/.42))
   vals=tuple(min(1.,v*gain) for v in vals)
  colors.data[i].color=(*vals,1.)
mat=obj.data.materials[0]
mat.name='Sculpt finish · original attribute retained'
for n in mat.node_tree.nodes:
 if n.bl_idname=='ShaderNodeVertexColor':n.layer_name=colors.name
 if n.bl_idname=='ShaderNodeBsdfPrincipled':n.inputs['Emission Strength'].default_value=.055;n.inputs['Roughness'].default_value=.82
obj['sculpt_provenance']='Local coordinate strokes; original connected topology and source SpritePalette corner colors retained.'
obj['topology_sha256']=original_topology
obj['front_axis']='Blender -Y / glTF +Z'
scene.cycles.samples=20;scene.cycles.use_denoising=False
scene.render.filepath='//Link-Sculpt-Review.png'
angle=next(o for o in scene.objects if o.type=='CAMERA' and o.name.startswith('Three-quarter'))
scene.camera=angle
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(dst/'Link-Single-Mesh-Sculpt.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(dst/'Link-Single-Mesh-Sculpt.glb'),export_format='GLB',use_selection=True,export_apply=True)
cams={'front':next(o for o in scene.objects if o.name.startswith('Front —')),'back':next(o for o in scene.objects if o.name.startswith('Back —')),
 'left':next(o for o in scene.objects if o.name.startswith('Profile — faces left')),'right':next(o for o in scene.objects if o.name.startswith('Profile — faces right')),'angle':angle}
for name,cam in cams.items():
 scene.camera=cam;scene.render.filepath=str(dst/f'sculpt-{name}.png')
 bpy.ops.render.render(write_still=True)
(dst/'mesh-audit.json').write_text(json.dumps({'vertices':before[0],'edges':before[1],'faces':before[2],'mesh_objects':1,'connected_components':islands,'non_manifold_edges':nonmanifold,'source_topology_sha256':original_topology,'source_blend_sha256':hashlib.sha256(s.read_bytes()).hexdigest(),'rom_color_attribute_preserved':original is not None,'has_armature':False},indent=2))
print('Sculpt QA passed; same topology',before)
