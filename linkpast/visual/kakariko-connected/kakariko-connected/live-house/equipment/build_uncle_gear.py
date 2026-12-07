"""Build separate rig-ready game props: blender -b -P build_uncle_gear.py -- output-dir."""
import math
from pathlib import Path
import sys
import bpy
import bmesh

output = Path(sys.argv[sys.argv.index('--')+1])
output.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)

def material(name, color, metal, roughness):
    m=bpy.data.materials.new(name)
    m.diffuse_color=(*color,1)
    m.use_nodes=True
    s=m.node_tree.nodes.get('Principled BSDF')
    for key,value in [('Base Color',m.diffuse_color),('Metallic',metal),('Roughness',roughness)]:
        s.inputs[key].default_value=value
    return m

steel=material('Steel face',(.38,.44,.52),.67,.30)
edge=material('Polished silver bevel',(.67,.74,.81),.72,.25)
guard=material('Steel-blue fittings',(.19,.29,.39),.63,.32)
hide=material('Warm brown leather',(.16,.066,.026),0,.66)
wrap=material('Leather seams',(.25,.115,.056),0,.58)
blue=material('Plain royal blue',(.016,.052,.34),.13,.48)
wood=material('Dark wood backing',(.17,.081,.039),0,.66)
brass=material('Strap fasteners',(.45,.36,.20),.55,.39)

def root(name):
    o=bpy.data.objects.new(name,None)
    bpy.context.collection.objects.link(o)
    return o

def loft(name,rings,mats,bands,parent,caps=(0,0),smooth=False):
    n=len(rings[0])
    faces=[tuple(range(n))[::-1]]
    indices=[caps[0]]
    for j in range(len(rings)-1):
        for i in range(n):
            k=(i+1)%n
            faces.append((j*n+i,j*n+k,(j+1)*n+k,(j+1)*n+i))
            v=bands[j]
            indices.append(v if isinstance(v,int) else v[i])
    faces.append(tuple(range((len(rings)-1)*n,len(rings)*n)))
    indices.append(caps[1])
    data=bpy.data.meshes.new(name)
    data.from_pydata([v for ring in rings for v in ring],[],faces)
    for m in mats: data.materials.append(m)
    for f,i in zip(data.polygons,indices):
        f.material_index=i
        f.use_smooth=smooth
    bm=bmesh.new();bm.from_mesh(data)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    if any(not e.is_manifold for e in bm.edges):
        raise ValueError('Open mesh: '+name)
    bm.to_mesh(data);bm.free();data.update()
    o=bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(o)
    o.parent=parent
    return o

def lathe(name,profile,mats,bands,parent,cx=0,cy=0,n=16):
    return loft(name,[[(cx+rx*math.cos(math.tau*i/n),cy+ry*math.sin(math.tau*i/n),z) for i in range(n)]
                      for z,rx,ry in profile],mats,bands,parent)

sword=root('SwordGrip')
rings=[[(w,0,z),(.65*w,-.53*d,z),(0,-d,z),(-.65*w,-.53*d,z),
        (-w,0,z),(-.65*w,.53*d,z),(0,d,z),(.65*w,.53*d,z)]
       for z,w,d in [(.085,.056,.013),(.143,.070,.018),(.505,.066,.014),(.612,.041,.009),(.700,.002,.001)]]
loft('Faceted blade',rings,[steel,edge],[[1,0,0,1,1,0,0,1]]*4,sword)
lathe('Oval bevel guard',[(.066,.081,.036),(.071,.118,.045),(.082,.126,.049),
                          (.103,.126,.049),(.114,.109,.043)],[guard,edge],[0,1,0,1],sword)
lathe('Leather grip',[(-.095,.025,.020),(-.083,.028,.023),(-.034,.026,.023),
                      (.028,.028,.023),(.066,.030,.024)],[hide],[0,0,0,0],sword)
for i in range(6):
    z=-.077+i*.025
    lathe(f'Wrap seam {i+1}',[(z,.027,.023),(z+.003,.029,.024),(z+.009,.027,.023)],[wrap],[0,0],sword)
lathe('Pommel',[(-.160,.013,.014),(-.150,.032,.025),(-.126,.038,.030),
                (-.104,.035,.029),(-.089,.019,.020)],[guard,edge],[0,1,1,0],sword)

shield=root('ShieldForearm')
half=[(0,.367),(.092,.318),(.180,.263),(.230,.227),(.242,.207),(.240,.136),(.227,.026),
      (.201,-.083),(.163,-.184),(.113,-.272),(.052,-.342),(0,-.391)]
rim=half+[(-x,z) for x,z in half[-2:0:-1]]
def row(s,y,bow=0):
    return [(x*s,y-bow*(1-(x/.244)**2),z*s) for x,z in rim]
loft('Curved shield and beveled rim',
     [row(.94,-.032),row(1,-.055,.012),row(1,-.079,.027),row(.97,-.103,.036),
      row(.86,-.100,.042),row(.84,-.092,.042),row(.58,-.116,.024),row(.24,-.139,.010)],
     [wood,guard,edge,steel,blue],[0,1,3,2,1,4,4],shield,(0,4),True)
for k,x in enumerate((-.091,.091),1):
    rings=[]
    for i in range(13):
        t=i/12; z=-.108+.216*t;y=-.032+.107*math.sin(math.pi*t)**.82
        rings.append([(x-.032,y-.008,z),(x+.032,y-.008,z),
                      (x+.032,y+.008,z),(x-.032,y+.008,z)])
    loft(f'Leather forearm arch {k}',rings,[hide],[0]*12,shield,smooth=True)
    for sign in (-1,1):
        z=sign*.105
        lathe(f'Strap button {k} {sign}',[(z-.007,.018,.01),(z+.006,.018,.01)],
              [brass],[0],shield,x,-.022,12)

for prop,name in [(sword,'uncle-sword'),(shield,'uncle-shield')]:
    bpy.ops.object.select_all(action='DESELECT')
    prop.select_set(True)
    for child in prop.children: child.select_set(True)
    bpy.context.view_layer.objects.active=prop
    bpy.ops.export_scene.gltf(filepath=str(output/(name+'.glb')),export_format='GLB',
                              use_selection=True,export_yup=True)
bpy.ops.wm.save_as_mainfile(filepath=str(output/'uncle-equipment.blend'))
