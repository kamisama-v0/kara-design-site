"""Build the original Kara K object from its machined sheet profiles.
Blender 4.2+ CLI: blender -b --factory-startup --python-exit-code 1 -P models/build_kara_k.py
The x, y profile coordinates below denote horizontal and vertical axes in glTF; +z faces the viewer.
Exports only the sculpture; the presentation stage stays inside the editable blend scene.
"""
from pathlib import Path
import bpy, math, os, struct, zlib, sys
import numpy as np
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
QA = ROOT / ".qa"; QA.mkdir(exist_ok=True)
ART = ROOT / "public" / "art"
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
model=bpy.data.collections.new("K / fabricated study"); scene.collection.children.link(model)
studio=bpy.data.collections.new("Studio / excluded from GLB"); scene.collection.children.link(studio)
def glpt(x,y,z): return (x,-z,y)

def srgb(v): return ((v+.055)/1.055)**2.4 if v>.04045 else v/12.92
def col(hexval): return tuple(srgb(int(hexval[i:i+2],16)/255) for i in (0,2,4))+(1,)
def material(name, base, metal, rough):
    m=bpy.data.materials.new(name); m.diffuse_color=col(base); m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=col(base)
    p.inputs['Metallic'].default_value=metal; p.inputs['Roughness'].default_value=rough
    return m
dark=material("01 / graphite, brushed", "574F49",.58,.46)
shear=material("02 / milled arris", "847E72",.73,.37)
core=material("03 / gunmetal web", "393937",.52,.47)
lime=material("04 / sulphur enamel", "B6DA26",.18,.32)
limerim=material("05 / anodised lip", "C7E155",.35,.33)
feet=material("06 / graphite insert", "494A41",.55,.45)
# One seamless tile with a brushed grain, intermittent polishing marks, and a little mill scale.
# Deterministic and fully embedded; raw RGB values are authored in sRGB.
N=256; rng=np.random.default_rng(40); yy,xx=np.mgrid[:N,:N]
low=np.zeros((N,N))
for i in range(11):
    k,l=rng.integers(-4,5,size=2); low+=np.cos(2*math.pi*(k*xx+l*yy)/N+rng.uniform(0,6.28))*.8
g=low+rng.normal(0,2.5,(N,N))
for i in range(155):
    x,y=rng.integers(0,N,size=2); dx=int(rng.integers(4,45)); dy=int(dx*rng.uniform(.64,1.08))
    v=float(rng.uniform(3,20))
    for n in range(dx):
        g[(y+n*dy//dx)%N,(x+n)%N]+=v*math.sin(math.pi*(n+.5)/dx)
rgb=np.clip(np.array([77,77,73])[None,None,:]+g[:,:,None],0,255).astype('uint8')
def png_chunk(t,data):return struct.pack(">I",len(data))+t+data+struct.pack(">I",zlib.crc32(t+data)&0xffffffff)
tile=QA/"kara-k-graphite.png"
tile.write_bytes(b"\x89PNG\r\n\x1a\n"+png_chunk(b"IHDR",struct.pack(">2I5B",N,N,8,2,0,0,0))+png_chunk(b"IDAT",zlib.compress(b"".join(b"\0"+row.tobytes() for row in rgb),9))+png_chunk(b"IEND",b""))
image=bpy.data.images.load(str(tile));image.name="Graphite / brushed grain";image.pack()
node=dark.node_tree.nodes.new("ShaderNodeTexImage");node.image=image
dark.node_tree.links.new(node.outputs["Color"],dark.node_tree.nodes.get("Principled BSDF").inputs["Base Color"])
# Independent solids. Bevels and weighted normals remain editable in the .blend.
def plate(name,poly,back,front,base=dark,edge=shear,bevel=.008):
    assert back<front and len(poly)>=3
    if sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(poly,poly[1:]+poly[:1]))<0: poly=poly[::-1]
    n=len(poly); verts=[glpt(x,y,z) for z in (back,front) for x,y in poly]
    faces=[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    mesh=bpy.data.meshes.new(name); mesh.from_pydata(verts,[],faces); mesh.update()
    obj=bpy.data.objects.new(name,mesh);model.objects.link(obj);mesh.materials.append(base);mesh.materials.append(edge)
    uv=mesh.uv_layers.new(name="Brushed stock")
    for face in mesh.polygons:
        nx,ny,nz=face.normal
        for i in face.loop_indices:
            x,y,z=verts[mesh.loops[i].vertex_index]
            uv.data[i].uv=((x if abs(nx)<.6 else -y)*1.9+.31,(z if abs(nz)<.6 else -y)*1.9+.17)
    b=obj.modifiers.new("Machined edge radius", "BEVEL"); b.width=bevel;b.segments=2;b.material=1;b.harden_normals=True;b.limit_method='ANGLE'
    w=obj.modifiers.new("Keep sheet faces flat","WEIGHTED_NORMAL");w.weight=60;w.keep_sharp=True
    return obj
def rect(n,x0,x1,y0,y1,z0,z1,mat=dark,bevel=.006):
    return plate(n,[(x0,y0),(x1,y0),(x1,y1),(x0,y1)],z0,z1,mat,shear,bevel)
# Upright: three proud ribs and a shortened return retain negative space from both sides.
for i,x in enumerate([-1.16,-.986,-.801,-.624]):
    height=2.60 if i<3 else 2.56
    rect("A%02d | upright fin"%(i+1),x,x+.035,0,height,-.279,.286 if i!=3 else .135,bevel=.0055)
rect("A05 | rear web",-1.14,-.592,0,2.587,-.292,-.241,core,.006)
rect("A06 | staggered front return",-.988,-.785,0,1.265,.249,.287)
rect("A07 | lower channel foot",-1.125,-.612,0,.046,-.241,.248,core,.005)
rect("A08 | upper rail bridge",-1.125,-.610,2.566,2.592,-.263,-.131,core,.0035)
rect("A09 | joint shelf",-.826,-.266,1.231,1.281,-.258,.295,dark,.006)
rect("A10 | joint shim",-.822,-.272,1.279,1.293,-.255,.199,core,.003)
# Rising branch is assembled from slotted front, rear and intermediate profiles with a chamfer at the cut ends.
plate("B01 | upper face / notched", [(-.760,1.295),(-.265,1.295),(.751,2.516),(.680,2.516),(.695,2.561),(.309,2.563),(-.777,1.381),(-.636,1.375),(-.636,1.326),(-.761,1.326)],.188,.277)
plate("B02 | upper back rail",[(-.518,1.125),(-.101,1.164),(1.173,2.570),(.530,2.600),(-.577,1.356)],-.282,-.223,core,shear,.007)
plate("B03 | upper lamella",[(-.512,1.232),(-.392,1.173),(.971,2.548),(.689,2.569)],-.093,-.055,feet,shear,.0045)
plate("B04 | upper crown spacer",[(.567,2.474),(.726,2.474),(.794,2.553),(.636,2.553)],-.235,.198,core,shear,.004)
plate("B05 | sulphur slip / exposed tongue",[(-.700,.798),(-.495,.872),(-.242,1.181),(-.196,1.195),(.627,2.092),(.723,2.122),(.749,2.212),(.908,2.439),(.974,2.558),(.824,2.529),(.641,2.451)],.116,.166,lime,limerim,.0075)
# Lower stroke and returned toes at the free end keep the orthographic 'K' from reading as a solid slab.
plate("C01 | lower face / kerf",[(-.484,1.129),(.426,0),(.801,0),(.801,.279),(-.231,1.381),(-.231,1.080),(-.273,1.080),(-.273,1.345)],.185,.280)
plate("C02 | lower back rail",[(-.276,1.393),(.858,0),(1.105,0),(-.010,1.487)],-.283,-.224,core,shear,.007)
plate("C03 | lower lamella",[(-.196,1.324),(.821,.044),(.887,.047),(-.107,1.356)],-.082,-.042,feet,shear,.005)
rect("C04 | returned toe",.783,.821,0,.435,-.224,.284,feet,.0045)
rect("C05 | toe cap",.815,.850,0,.392,-.045,.253,core,.004)
rect("C06 | joint dowel",-.350,-.245,1.146,1.243,-.238,.195,core,.005)
# Save the sculpture as an independent GLB, retaining member names and PBR material slots.
bpy.ops.object.select_all(action='DESELECT')
for o in model.objects:o.select_set(True)
bpy.context.view_layer.objects.active=model.objects[0]
bpy.ops.export_scene.gltf(filepath=str(ART/"kara-k.glb"),export_format='GLB',use_selection=True,export_apply=True,
    export_cameras=False,export_lights=False,export_texcoords=True,export_normals=True,export_yup=True)
# Native editable scene has an independent optional studio rig, excluded from export.
def move_to_studio(o):
    for c in list(o.users_collection):c.objects.unlink(o)
    studio.objects.link(o)
def point(obj,pt):obj.rotation_euler=(Vector(pt)-obj.location).to_track_quat('-Z','Y').to_euler()
target=(0,0,1.30)
cam_data=bpy.data.cameras.new('Portrait / 66mm');cam=bpy.data.objects.new('Studio camera',cam_data);studio.objects.link(cam)
cam.location=(2.05,-5.88,2.18);point(cam,target);cam_data.type='ORTHO';cam_data.ortho_scale=3.26;scene.camera=cam
def area(n,loc,power,size,color,short=None):
    l=bpy.data.lights.new(n,'AREA');l.energy=power;l.color=color;l.shape='RECTANGLE';l.size=size;l.size_y=short or size
    o=bpy.data.objects.new(n,l);studio.objects.link(o);o.location=loc;point(o,target)
area("Softbox / key",(-3.8,-4.5,5.8),620,4.4,(1,.97,.89),2.1)
area("Strip / rim",(2.7,2.0,4.1),820,4.0,(.85,.92,1),.72)
area("Card / front",(4.0,-3.1,2.1),230,2.7,(.92,.98,1),2.0)
area("Card / top",(-.8,2.3,4.8),420,2.6,(1,.98,.95))
world=bpy.data.worlds.new('Graphite studio');scene.world=world;world.use_nodes=True
world.node_tree.nodes.get('Background').inputs[0].default_value=(.16,.18,.18,1)
world.node_tree.nodes.get('Background').inputs[1].default_value=.35
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.002));floor=bpy.context.active_object;floor.name='Studio sweep (not exported)';move_to_studio(floor)
floor.data.materials.append(material("Studio sweep", "252625",.05,.83))
scene.render.engine="CYCLES";scene.cycles.samples=10;scene.cycles.use_denoising=True
scene.render.resolution_x=520;scene.render.resolution_y=520;scene.render.resolution_percentage=100
scene.view_settings.view_transform="AgX"
bpy.ops.object.select_all(action='DESELECT')
# Save with model framed in the native editing viewport as well as the render camera.
for screen in bpy.data.screens:
    for a in screen.areas:
        if a.type=='VIEW_3D':
            space=a.spaces.active;space.region_3d.view_location=target;space.region_3d.view_distance=4.8
            space.region_3d.view_rotation=cam.rotation_euler.to_quaternion();space.clip_end=300
scene.render.filepath="//../.qa/kara-k-front.png"
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/"models"/"kara-k.blend"),compress=True)
# Export a quick proof of the actual 3D construction from two distinct angles.
scene.render.filepath=str(QA/"kara-k-front.png");bpy.ops.render.render(write_still=True)
cam.location=(-4.55,-3.75,2.84);point(cam,target)
scene.render.filepath=str(QA/"kara-k-oblique.png");bpy.ops.render.render(write_still=True)
print("ASSET_READY",ART/"kara-k.glb",(ART/"kara-k.glb").stat().st_size)
