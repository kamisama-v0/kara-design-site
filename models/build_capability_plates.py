"""Rebuild the Kara capabilities miniatures in Blender 4.2+.
From project root: blender -b --factory-startup --python-exit-code 1 -P models/build_capability_plates.py
The rendered PNG sources go to .qa; use models/encode_capability_plates.mjs for web output.
"""
from pathlib import Path
import math, sys
import bpy
from mathutils import Vector

ROOT=Path(__file__).resolve().parents[1]
QA=ROOT/".qa"
QA.mkdir(exist_ok=True)

def linear(x):return x/12.92 if x<.04045 else ((x+.055)/1.055)**2.4
def rgb(h):return tuple(linear(int(h[i:i+2],16)/255) for i in (0,2,4))
def mat(name,h,metal=0,rough=.45,glow=0):
    m=bpy.data.materials.new(name);m.diffuse_color=(*rgb(h),1);m.use_nodes=True
    p=m.node_tree.nodes.get("Principled BSDF");p.inputs["Base Color"].default_value=m.diffuse_color
    p.inputs["Metallic"].default_value=metal;p.inputs["Roughness"].default_value=rough
    if glow:
        p.inputs["Emission Color"].default_value=m.diffuse_color;p.inputs["Emission Strength"].default_value=glow 
    return m

def finish(o,name,m,bevel):
    o.name=name;o.data.materials.append(m)
    if bevel:
        b=o.modifiers.new("Machined bevel","BEVEL");b.width=bevel;b.segments=3
        w=o.modifiers.new("Face weighted normals","WEIGHTED_NORMAL");w.keep_sharp=True
    return o

def box(n,p,d,m,b=.03,rz=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=p)
    o=bpy.context.object;o.dimensions=d
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.rotation_euler.z=rz
    return finish(o,n,m,b)

def cyl(n,p,r,h,m,b=.01):
    bpy.ops.mesh.primitive_cylinder_add(vertices=28,radius=r,depth=h,location=p)
    return finish(bpy.context.object,n,m,b)

def rod(n,a,b,r,m):
    a,b=Vector(a),Vector(b);delta=b-a
    o=cyl(n,(a+b)/2,r,delta.length,m,.004)
    o.rotation_euler=delta.to_track_quat("Z","Y").to_euler()
    return o

def trace(n,points,r,m):
    c=bpy.data.curves.new(n,"CURVE");c.dimensions="3D";c.bevel_depth=r;c.bevel_resolution=2
    s=c.splines.new("POLY");s.points.add(len(points)-1)
    for p,q in zip(s.points,points):p.co=(*q,1)
    o=bpy.data.objects.new(n,c);bpy.context.collection.objects.link(o);o.data.materials.append(m)
    return o

def face(n,poly,ys,m,bevel=.035):
    v=[(x,y,z) for y in ys for (x,z) in poly]; l=len(poly)
    f=[tuple(range(l)),tuple(reversed(range(l,2*l)))]+[(i,i+l,(i+1)%l+l,(i+1)%l) for i in range(l)]
    me=bpy.data.meshes.new(n);me.from_pydata(v,[],f);me.update()
    o=bpy.data.objects.new(n,me);bpy.context.collection.objects.link(o);bpy.context.view_layer.objects.active=o;o.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT");bpy.ops.mesh.select_all(action="SELECT");bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode="OBJECT");o.select_set(False)
    return finish(o,n,m,bevel)

def screw(n,x,y,z):
    cyl(n,(x,y,z),.033,.018,steel,.003)
    box("Slot",(x,y,z+.01),(.032,.007,.003),black,.001)

def panel(n,x,y,z,w,h,m,outline=steel if "steel" in globals() else None):
    box(n,(x,y,z),(w,.105,h),m,.052)
    box(n+" frame",(x,y-.053,z),(w*.945,.018,h*.925),steel,.037)
    box(n+" screen",(x,y-.066,z),(w*.91,.02,h*.88),screen,.03)

def web():
    panel("Rear browser",-.29,.36,1.11,2.76,1.72,graphite)
    panel("Front browser",.17,-.18,1.17,2.64,1.72,graphite)
    box("Browser toolbar",(.17,-.267,1.84),(2.38,.025,.15),steel,.015)
    for i in range(3):
        o=cyl("Toolbar fastener",(-.88+i*.11,-.293,1.84),.027,.015,lime if i==0 else black,.004)
        o.rotation_euler.x=math.pi/2
    box("Address track",(.42,-.284,1.84),(.83,.018,.052),black,.015)
    box("Navigation rail",(-.75,-.277,1.16),(.29,.024,1.04),graphite,.02)
    for i in range(5):box("Nav item",(-.75,-.296,1.54-i*.157),(.143,.017,.043),lime if i==1 else steel,.009)
    box("Feature module",(.08,-.283,1.36),(1.11,.032,.63),lime,.034)
    for i in range(4):box("Raised chart",(-.27+i*.235,-.312,1.26+i*.04),(.13,.037,.15+i*.08),black,.012)
    for i in range(3):box("Secondary tile",(.87,-.293,1.61-i*.237),(.32,.038,.17),graphite,.014)
    for i in range(2):box("Content line",(.02,-.29,.89-i*.12),(1.13-i*.2,.022,.047),steel,.01)
    box("Browser footing",(.02,.03,.235),(1.49,.78,.16),black,.037)

def mobile():
    panel("Secondary handset",-.44,.31,1.20,1.15,2.07,steel)
    panel("Main handset",.24,-.27,1.38,1.34,2.41,graphite)
    box("Camera notch",(.24,-.355,2.38),(.26,.025,.075),black,.028)
    box("Product tile",(.24,-.352,1.84),(1.05,.022,.63),lime,.036)
    o=cyl("Ring display",(.24,-.378,1.84),.204,.025,black,.007);o.rotation_euler.x=math.pi/2
    o=cyl("Ring display center",(.24,-.403,1.84),.151,.025,lime,.009);o.rotation_euler.x=math.pi/2
    for i in range(3):
        box("List row",(.24,-.357,1.31-i*.252),(1.05,.025,.177),graphite,.022)
        box("List detail",(.18,-.378,1.31-i*.252),(.49,.015,.024),steel,.006)
        box("List dot",(-.165,-.38,1.31-i*.252),(.083,.018,.081),lime if i==0 else black,.015)
    box("Side rocker",(.92,-.265,1.93),(.035,.06,.29),steel,.015)
    box("Gesture bar",(.24,-.358,.43),(.36,.022,.026),steel,.009)
    box("Handset support",(-.05,-.02,.13),(1.78,.85,.105),black,.03)

def apis():
    for j,(x,y,z) in enumerate([(-1.14,-.1,.57),(0,.27,.77),(1.12,.08,.57)]):
        box("Service housing",(x,y,z),(.90,.85,.79),graphite,.056)
        box("Module control plate",(x,y-.43,z),(.80,.044,.66),steel,.036)
        box("Panel inset",(x,y-.46,z),(.73,.025,.56),black,.028)
        box("Status bar",(x,y-.485,z+.11),(.415,.026,.07),lime if j==1 else steel,.014)
        for k in range(4):box("Vent",(x-.22+k*.147,y-.487,z-.13),(.085,.024,.085),steel,.012)
        for k in range(4):box("Cooling fin",(x-.27+k*.18,y,z+.42),(.067,.63,.064),steel,.011)
        for dx in (-.28,.28):screw("Cap screw",x+dx,y+.313,z+.40)
    trace("Lime request bus",[(-1.14,-.27,1.00),(-1.14,-.27,1.31),(-1.14,-.04,1.49),(-.96,.20,1.56),(0,.2,1.56),(0,.20,1.22)],.045,lime)
    trace("Lime response bus",[(0,.49,1.22),(0,.49,1.61),(.16,.49,1.76),(.90,.49,1.76),(1.12,.49,1.58),(1.12,.49,1.02)],.045,lime)
    for x,y,z in [(-1.14,-.27,1),(0,.2,1.22),(0,.49,1.22),(1.12,.49,1.02)]:
        cyl("Bus junction",(x,y,z),.105,.072,steel,.015)

def iot():
    box("Sensor instrument base",(0,0,.13),(2.99,1.80,.18),graphite,.09)
    box("Printed circuit assembly",(0,0,.30),(2.70,1.48,.15),green,.063)
    for x in (-1.18,1.18):
        for y in (-.57,.57):screw("PCB corner screw",x,y,.38)
    box("Microcontroller",(-.32,.10,.46),(.80,.73,.16),black,.04)
    box("Controller heat spreader",(-.32,.10,.552),(.66,.59,.042),steel,.02)
    box("Lime status mark",(-.52,-.08,.577),(.167,.039,.008),lime,.006)
    for i in range(7):
        y=-.165+i*.084
        for x in (-.74,.102):box("Chip leg",(x,y,.405),(.17,.038,.061),steel,.006)
        x=-.56+i*.084
        for y in (-.29,.49):box("Chip leg",(x,y,.403),(.039,.14,.055),steel,.006)
    for i in range(6):
        box("Pin socket",(-.91+i*.156,-.53,.408),(.06,.11,.06),steel,.006)
    for i in range(3):
        y=-.22+i*.165
        trace("Signal trace",[(.20,y,.380),(.45,y,.38),(.62,y+.13,.38),(1.0,y+.13,.38)],.018,lime)
        cyl("Via",(1.0,y+.13,.395),.039,.029,steel,.005)
    cyl("Sensor bezel",(.79,-.27,.46),.227,.19,graphite)
    cyl("Optical sensor",(.79,-.27,.568),.135,.032,lime)
    rod("Antenna post",(.93,.36,.36),(.93,.36,1.17),.053,steel)
    for i in range(3):
        rad=.20+i*.157
        trace("Radio arc",[(.93+rad*math.cos(a),.36,1.19+rad*math.sin(a)) for a in [math.radians(28+j*6.2) for j in range(21)]],.024,lime)

def bots():
    bubble=[(-1.27,.69),(-.67,.69),(-.67,.39),(-.29,.69),(1.27,.69),(1.27,1.96),(-1.27,1.96)]
    small=[(-.94,1.15),(.65,1.15),(.92,.87),(.92,1.15),(1.10,1.15),(1.10,2.14),(-.94,2.14)]
    face("Response message",small,(.14,.29),steel,.075)
    face("Foreground chat module",bubble,(-.27,-.04),graphite,.09)
    line=[(-1.08,.85),(-.52,.85),(-.50,.71),(-.31,.85),(1.08,.85),(1.08,1.79),(-1.08,1.79)]
    face("Conversation inset",line,(-.288,-.270),black,.045)
    for i in range(3):
        o=cyl("Typing indicator",(-.41+i*.408,-.316,1.33),.106,.065,lime if i<2 else steel,.013);o.rotation_euler.x=math.pi/2
    box("Automation footer channel",(0,-.02,.14),(2.72,.96,.15),graphite,.06)
    for i in range(3):
        x=-.81+i*.81
        box("Action module",(x,-.34,.293),(.39,.44,.19),steel,.032)
        box("Action status",(x,-.34,.39),(.20,.12,.029),lime if i!=1 else black,.025)
    trace("Routing conduit",[(-.81,.0,.275),(-.81,.25,.39),(0,.25,.39),(0,.02,.74),(.81,.02,.74),(.81,-.09,.39)],.035,lime)

def point(o,pt):o.rotation_euler=(Vector(pt)-o.location).to_track_quat("-Z","Y").to_euler()
def area(n,xyz,watts,siz,col,target,sy=None):
    l=bpy.data.lights.new(n,"AREA");l.energy=watts;l.color=col;l.shape="RECTANGLE";l.size=siz;l.size_y=sy or siz
    o=bpy.data.objects.new(n,l);bpy.context.collection.objects.link(o);o.location=xyz;point(o,target)

SETUPS=[
 ("web",web,(.80,-6.1,2.96),(0,0,1.10),4.10),
 ("mobile",mobile,(2.8,-6.3,3.12),(0,0,1.28),4.36),
 ("api",apis,(2.34,-6.6,4.18),(0,0,.92),4.14),
 ("iot",iot,(2.46,-5.46,4.92),(0,0,.65),4.10),
 ("bots",bots,(-1.55,-5.8,3.50),(0,0,1.07),4.15),
]
requested=set(sys.argv[sys.argv.index("--")+1:]) if "--" in sys.argv else set()
for key,make,eye,target,width in SETUPS:
    if requested and key not in requested:continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    graphite=mat("Machined graphite","4e504b",.72,.34)
    steel=mat("Beveled nickel","9a9c91",.76,.32)
    black=mat("Carbon ceramic","222622",.31,.47)
    screen=mat("Smoked glass","1b2620",.18,.24)
    green=mat("Deep mineral solder mask","28705b",.47,.37)
    lime=mat("Sulphur enamel","c4ef53",.29,.30,.15)
    ground=mat("Charcoal paper","262822",.04,.82)
    gn=graphite.node_tree.nodes;gl=graphite.node_tree.links
    tex=gn.new("ShaderNodeTexNoise");tex.inputs["Scale"].default_value=140
    bump=gn.new("ShaderNodeBump");bump.inputs["Strength"].default_value=.14;bump.inputs["Distance"].default_value=.024
    gl.new(tex.outputs["Fac"],bump.inputs["Height"]);gl.new(bump.outputs[0],gn.get("Principled BSDF").inputs["Normal"])
    box("Milled display plinth",(0,0,.01),(3.55,2.05,.10),black,.038)
    for x in (-1.60,1.60):box("Plinth datum",(x,-1.026,.015),(.106,.014,.017),lime,.004)
    make()
    bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.043));floor=bpy.context.object;floor.name="Studio sweep";floor.data.materials.append(ground)
    camd=bpy.data.cameras.new("Editorial material camera");cam=bpy.data.objects.new(camd.name,camd);bpy.context.collection.objects.link(cam)
    cam.location=eye;point(cam,target);camd.type="ORTHO";camd.ortho_scale=width;scene.camera=cam
    area("Warm softbox",(-4,-4,6),770,4.0,(1,.94,.78),target,2.6)
    area("Neutral rim",(3,2.4,4.9),1040,4.0,(.86,.94,1),target,.85)
    area("Broad card",(4,-4,3),275,3.25,(.88,.97,1),target)
    area("Top specular",(-1,3.4,5.1),380,4,(1,.96,.84),target)
    world=bpy.data.worlds.new("Subdued studio bounce");world.use_nodes=True;scene.world=world
    world.node_tree.nodes.get("Background").inputs[0].default_value=(.20,.21,.188,1)
    world.node_tree.nodes.get("Background").inputs[1].default_value=.29
    scene.render.engine="CYCLES";scene.cycles.samples=14;scene.cycles.use_denoising=True
    scene.cycles.max_bounces=4
    scene.render.threads_mode="FIXED";scene.render.threads=8
    scene.render.resolution_x=960;scene.render.resolution_y=720;scene.render.resolution_percentage=100
    scene.view_settings.view_transform="AgX"
    scene.render.image_settings.file_format="PNG";scene.render.image_settings.color_mode="RGB"
    scene.render.filepath=str(QA/("cap-"+key+".png"))
    bpy.ops.render.render(write_still=True)
    print("CAPABILITY_READY",key,flush=True)
