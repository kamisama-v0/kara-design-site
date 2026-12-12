"""From Ground Up — the Veranda pavilion. Rebuild from the project root with:
blender -b --factory-startup --python-exit-code 1 -P models/build_ground_up.py

A six-part maquette drawn in metres, front +Z in glTF. Every direct stage child
has its construction hinge at its own base; thin items are batched by operation.
"""
from pathlib import Path
import math, random, sys, struct, json
import bpy
from mathutils import Vector

BASE=Path(__file__).resolve().parents[1]
OUT=BASE/'public/art/ground-up'
OUT.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
rng=random.Random(173)
def gl(v): return (v[0],-v[2],v[1])
groups={}
for n in ('Site','Foundation','Frame','Envelope','Roof','Finish'):
    e=bpy.data.objects.new(n,None);S.collection.objects.link(e);groups[n]=e
def sr(c):
    u=c/255
    return u/12.92 if u<=.04045 else ((u+.055)/1.055)**2.4
def color(h): return tuple(sr(int(h[i:i+2],16)) for i in (0,2,4))+(1,)
def mat(n,h,r=.77,m=0,a=1,em=0):
    g=bpy.data.materials.new(n);g.use_nodes=True;c=color(h);g.diffuse_color=(*c[:3],a)
    sh=g.node_tree.nodes.get('Principled BSDF')
    for name,val in [('Base Color',c),('Roughness',r),('Metallic',m),('Alpha',a)]:
        sh.inputs[name].default_value=val
    if em:
        sh.inputs['Emission Color'].default_value=c;sh.inputs['Emission Strength'].default_value=em
    if a<1:
        try:g.surface_render_method='BLENDED'
        except: pass
        g.show_transparent_back=False
    return g
stone=mat('Travertine | chalk honed','D5CEBA')
edge=mat('Cut edge | pale limestone','E7E2D3')
con=mat('Structure | fairface concrete','B4AB96')
skin=mat('Plaster | bone limewash','E5DECF')
dark=mat('Joinery | umber bronze','51483E',.39,.25)
seam=mat('Gaskets | charcoal','383632')
base=mat('Maquette | clay edge','A6957E')
sand=mat('Court | decomposed granite','CDC3A8')
survey=mat('Survey | pale chalk','F4EEDF')
survey2=mat('Survey | chalk register','93846B')
lawn=mat('Groundcover | grey thyme','889077')
leaf=[mat('Tamarind | leaf %02d'%i,h) for i,h in enumerate(('737C60','848F6B','909879','68745A','A1A887'))]
bark=mat('Tree | aged bark','82735F')
wood=[mat('Teak | %02d'%i,h,.62) for i,h in enumerate(('977457','A48160','AA8865','917056','AF906C'))]
glass=mat('Glazing | warm neutral','B6C9C4',.19,.10,.18)
water=mat('Water | shallow reflection','89A29C',.15,.28)
metal=mat('Roof | standing seam zinc','928F81',.56,.18)
rock=mat('Rocks | grey limestone','B7B29C')
cloth=mat('Seating | natural flax','D7C6AB')
lamp=mat('Glow_lantern_warm','FFD091',.42,0,1,2.8)
class Builder:
    def __init__(self): self.v=[];self.f=[];self.m=[]
    def face(self,idx,material): self.f.append(idx);self.m.append(material)
    def box(self,x0,x1,y0,y1,z0,z1,m):
        k=len(self.v);self.v.extend([(x,y,z) for x,y,z in ((x0,y0,z0),(x1,y0,z0),(x1,y0,z1),(x0,y0,z1),(x0,y1,z0),(x1,y1,z0),(x1,y1,z1),(x0,y1,z1))])
        for f in ((0,1,2,3),(7,6,5,4),(0,4,5,1),(2,6,7,3),(0,3,7,4),(1,5,6,2)):self.face(tuple(k+i for i in f),m)
    def rod(self,a,b,r1,r2,m,n=7):
        av,bv=Vector(a),Vector(b);axis=(bv-av).normalized()
        u=axis.cross(Vector((0,1,0)) if abs(axis.y)<.97 else Vector((1,0,0))).normalized()
        v=axis.cross(u);start=len(self.v)
        for p,r in ((av,r1),(bv,r2)):
            for i in range(n):
                t=i*2*math.pi/n;self.v.append(tuple(p+r*(math.cos(t)*u+math.sin(t)*v)))
        self.face(tuple(start+i for i in reversed(range(n))),m);self.face(tuple(start+n+i for i in range(n)),m)
        for i in range(n): self.face((start+i,start+(i+1)%n,start+n+(i+1)%n,start+n+i),m)
    def bake(self,g,n,bev=0):
        if not self.v:return None
        xyz=list(zip(*self.v));pivot=((min(xyz[0])+max(xyz[0]))/2,min(xyz[1]),(min(xyz[2])+max(xyz[2]))/2)
        vv=[gl(tuple(p[i]-pivot[i] for i in range(3))) for p in self.v]
        mesh=bpy.data.meshes.new(n);mesh.from_pydata(vv,[],self.f);mesh.update()
        o=bpy.data.objects.new(n,mesh);S.collection.objects.link(o);o.location=gl(pivot);o.parent=groups[g]
        palette=list(dict.fromkeys(self.m))
        for m in palette:mesh.materials.append(m)
        for f,m in zip(mesh.polygons,self.m):f.material_index=palette.index(m)
        if bev:
            b=o.modifiers.new('Eased arris','BEVEL');b.width=bev;b.segments=1;b.harden_normals=True
            w=o.modifiers.new('Planar faces','WEIGHTED_NORMAL');w.keep_sharp=True
        return o
def boxes(g,n,*geo,bev=0):
    b=Builder()
    for row in geo:b.box(*row)
    return b.bake(g,n,bev)
def box(g,n,x0,x1,y0,y1,z0,z1,m,bev=.007):return boxes(g,n,(x0,x1,y0,y1,z0,z1,m),bev=bev)
def marks(g,n,lines,y,thick,material):
    b=Builder()
    for x,z,X,Z in lines:b.rod((x,y,z),(X,y,Z),thick,thick,material,4)
    return b.bake(g,n)
A='Site'
box(A,'Site stock',-6.2,6.2,-.29,-.038,-4.5,4.5,base,.065)
box(A,'Ground plane',-6.18,6.18,-.048,-.003,-4.48,4.48,sand,.038)
# This linework is both the construction datum and the first view of the house.
outer=[(-4.45,-2.63),(4.26,-2.63),(4.26,.95),(-1.4,.95),(-1.4,2.04),(-4.45,2.04)]
outline=[(*a,*b) for a,b in zip(outer,outer[1:]+outer[:1])]
detail=[(-4.3,-1.06,-.55,-1.06),(-1.4,-2.63,-1.4,1.9),(-.55,-2.63,-.55,-1.06),(2.28,-2.6,2.28,-1.4),(-1.41,2.03,4.45,2.03),(4.45,2.03,4.45,-2.62)]
marks(A,'Setting out | outer walls',outline,.014,.024,survey);marks(A,'Setting out | rooms',detail,.015,.014,survey)
ticks=[]
for x,z in ((-5.25,-3.36),(5.22,-3.36),(-5.25,3.36),(5.22,3.36)):
    ticks.extend([(x-.16,z,x+.16,z),(x,z-.16,x,z+.16)])
# Scale engraved into the front lip of the board rather than a floating HUD.
for k in range(11):
    x=-5.5+k*.20;ticks.append((x,4.02,x,4.02+(.13 if k%5==0 else .065)))
ticks += [(-5.5,4.02,-3.5,4.02)]
marks(A,'Survey pins and scale',ticks,.011,.010,survey2)
A='Foundation'
b=Builder()
for x in (-4.26,-1.43,1.50,4.03):
    for z in (-2.48,.72):b.box(x-.27,x+.27,.018,.16,z-.28,z+.28,con)
b.bake(A,'01 Pads')
box(A,'02 Main plinth',-4.52,4.29,.14,.29,-2.73,2.14,con,.018)
box(A,'03 Level floor',-4.46,4.26,.29,.346,-2.68,2.1,stone,.014)
box(A,'04 Veranda step low',.48,2.42,.012,.132,2.36,2.84,con,.018)
box(A,'05 Veranda step upper',.41,2.5,.132,.242,2.08,2.54,stone,.013)
box(A,'06 Approach landing',.59,2.33,.008,.031,2.89,3.16,rock)
A='Frame'
for i,x in enumerate((-4.26,-1.43,1.5,4.03)):
    for j,z in enumerate((-2.48,.72)):
        # The west pair are set deeper behind the long timber screen.
        h=3.025 if i else 3.208
        box(A,'Column_%d%d'%(i,j),x-.075,x+.075,.346,h,z-.075,z+.075,dark,.009)
for j,z in enumerate((-2.48,.72)):
    box(A,'Beam_main_%d'%j,-4.38,4.15,2.86,3.04,z-.083,z+.083,dark,.006)
for j,x in enumerate((-4.26,-1.43,1.5,4.03)):
    box(A,'Beam_transverse_%d'%j,x-.073,x+.073,2.89,3.045,-2.59,.83,dark,.005)
for j in range(4):
    b=Builder()
    for k in range(4):
        x=-4.26+(j*4+k+.5)*.523
        b.box(x-.032,x+.032,3.009,3.082,-2.74,1.41,wood[k])
    b.bake(A,'Joist_%d'%j)
A='Envelope'
box(A,'Wall_01 west',-4.45,-4.29,.346,3.185,-2.63,2.02,skin)
box(A,'Wall_02 back',-4.42,4.24,.346,2.87,-2.63,-2.46,skin)
box(A,'Wall_03 bedroom return',-1.59,-1.40,.346,3.17,-2.47,-.20,skin)
box(A,'Wall_04 entrance return',-1.59,-1.40,.346,3.17,.74,1.94,skin)
box(A,'Wall_05 west front pier',-4.45,-3.80,.346,3.185,1.86,2.035,skin)
box(A,'Wall_06 west front latch',-1.68,-1.4,.346,3.185,1.86,2.035,skin)
box(A,'Wall_07 screen lintel',-3.81,-1.675,2.79,3.182,1.86,2.035,skin)
box(A,'Wall_08 screen sill',-3.81,-1.675,.346,.498,1.86,2.035,edge)
box(A,'Wall_09 east hearth mass',4.068,4.25,.346,2.877,-2.55,-1.85,skin)
box(A,'Wall_10 east return knee',4.068,4.25,.346,.68,-1.85,.75,skin)
box(A,'Wall_11 bedroom inner',-4.30,-1.57,.346,2.75,-1.14,-1.01,stone)
# A hand-set louvred shutter reads as an open screen, not a timber coloured wall.
for j in range(3):
    b=Builder()
    for k in range(5):
        x=-3.77+(j*5+k)*.137
        b.box(x,x+.063,.504,2.785,1.83,1.99,wood[(k+j)%5])
    b.bake(A,'Screen_west_%02d'%j, .004)
def window(g,n,x0,x1,z0,z1,y0,y1,alongX=True):
    b=Builder(); gg=Builder();t=.025
    if alongX:
        z=(z0+z1)*.5
        b.box(x0,x1,y0,y0+.043,z-.033,z+.033,dark);b.box(x0,x1,y1-.043,y1,z-.033,z+.033,dark)
        for xx in (x0,x1-.042):b.box(xx,xx+.042,y0+.043,y1-.043,z-.032,z+.032,dark)
        gg.box(x0+.043,x1-.043,y0+.044,y1-.044,z-.006,z+.006,glass)
    else:
        x=(x0+x1)*.5
        b.box(x-.033,x+.033,y0,y0+.043,z0,z1,dark);b.box(x-.033,x+.033,y1-.043,y1,z0,z1,dark)
        for zz in (z0,z1-.042):b.box(x-.032,x+.032,y0+.043,y1-.043,zz,zz+.042,dark)
        gg.box(x-.006,x+.006,y0+.044,y1-.044,z0+.043,z1-.043,glass)
    b.bake(g,'Fitting_mullion_'+n);gg.bake(g,'Glass_'+n)
for i in range(4):
    x=-1.40+i*1.399
    window(A,'sliding_%02d'%i,x,x+1.402,.64,.70,.35,2.864)
for i in range(2):window(A,'east_%02d'%i,4.10,4.16,-1.85+i*1.277,-.573+i*1.277,.68,2.865,False)
# Dining bench, low cabinet and linen in the interior are part of the enclosing fitout.
b=Builder();b.box(.1,2.8,.35,1.105,-2.44,-1.92,wood[1]);b.box(.06,2.84,1.098,1.145,-2.47,-1.9,edge)
for x in (.64,1.45,2.18):b.box(x,x+.012,.39,1.08,-1.925,-1.916,seam)
b.bake(A,'Fitting_kitchen line',.009)
b=Builder();b.box(-.80,.77,.40,.61,-1.53,-.85,wood[2]);b.box(-.77,.74,.592,.766,-1.50,-.86,cloth)
b.box(-.8,.77,.69,1.07,-1.55,-1.38,cloth);b.bake(A,'Fitting_settee',.024)
b=Builder();b.rod((2.6,.35,-.56),(2.6,.98,-.56),.14,.11,dark,12);b.rod((2.6,.972,-.56),(2.6,1.029,-.56),.53,.53,wood[1],24);b.bake(A,'Fitting_dining table')
A='Roof'
# Two independent overlapping roofs: a deep plaster-clad sleeping volume and a
# slender metal-edged living-room canopy reveal the asymmetry in the silhouette.
box(A,'Deck_01 long canopy',-1.87,4.88,3.075,3.181,-3.02,1.55,con,.015)
box(A,'Deck_02 west eave',-4.74,-1.22,3.185,3.43,-2.91,2.35,skin,.014)
for j in range(3):
    b=Builder()
    for k in range(10):
        x=-1.85+(j*10+k)*.224
        b.box(x,x+.219,3.043,3.078,-2.99,1.535,wood[(k+j)%5])
    b.bake(A,'Soffit_teak %02d'%j)
box(A,'Cap_west zinc field',-4.66,-1.30,3.429,3.45,-2.83,2.27,metal,.005)
# Inverted upstand: visible white fascia and a tight dark reveal beneath the edge.
def trim(name,x0,x1,z0,z1,h,m):
    b=Builder();w=.073
    for p in ((x0,x1,h,h+.083,z0,z0+w,m),(x0,x1,h,h+.083,z1-w,z1,m),(x0,x0+w,h,h+.083,z0+w,z1-w,m),(x1-w,x1,h,h+.083,z0+w,z1-w,m)):b.box(*p)
    b.bake('Roof',name,.009)
trim('Edge_main folded trim',-1.87,4.88,-3.02,1.55,3.18,edge)
trim('Edge_west folded trim',-4.75,-1.21,-2.92,2.36,3.429,edge)
box(A,'Cap_main zinc field',-1.80,4.81,3.18,3.20,-2.94,1.48,metal,.005)
b=Builder()
for i in range(12):
    x=-1.7+i*.567
    b.box(x,x+.016,3.20,3.222,-2.94,1.475,metal)
for i in range(6):
    x=-4.5+i*.54
    b.box(x,x+.014,3.449,3.474,-2.82,2.26,metal)
b.bake(A,'Cap_single-lock roof seams')
# Narrow raised rooflight above back wall.
b=Builder();b.box(.21,2.25,3.20,3.31,-2.45,-1.97,dark);b.box(.255,2.205,3.31,3.326,-2.405,-2.015,water);b.bake(A,'Cap_strip skylight',.008)
A='Finish'
b=Builder()
for i in range(12):
    z=.78+i*.11
    b.box(-1.37,4.25,.345,.369,z,z+.105,wood[(i*3)%5])
b.bake(A,'Veranda teak boards',.004)
# Exterior reading bench at the edge, plus a pair of bronze reading lights.
b=Builder()
for x in (-.80,.08):b.box(x,x+.075,.37,.66,1.085,1.37,dark)
for j in range(3):b.box(-1.02,.40,.65,.724,1.05+j*.128,1.17+j*.128,wood[j+1])
b.bake(A,'Veranda bench',.007)
b=Builder()
for i,x in enumerate((-3.56,-2.48)):
    b.rod((x,2.14,2.005),(x,2.14,2.11),.097,.097,dark,12)
    b.rod((x,2.14,2.108),(x,2.14,2.116),.073,.073,lamp,12)
for x in (-.7,3.50):b.box(x,x+.52,3.03,3.044,1.205,1.224,lamp)
b.bake(A,'Light | veranda sconces')
# The garden is intentionally specific: a single multi-stem frangipani in a
# crescent of groundcover, reflected by an enclosed stone runnel along the east.
b=Builder()
for x,z,X,Z in ((4.69,-2.62,5.49,1.74),):
    b.box(x,X,.002,.121,z,Z,stone);b.box(x+.055,X-.055,.12,.128,z+.055,Z-.055,water)
b.bake(A,'Stone water runnel',.022)
for k in range(4):
    x=.81+.39*(k%2)
    z=3.23+.49*(k//2)
    box(A,'Garden_approach tile %d'%k,x,x+.35,.006,.04,z,z+.437,rock,.012)
def flatbed(points,name):
    b=Builder();b.v.extend([(x,.01,z) for x,z in points]);b.face(tuple(reversed(range(len(points)))),lawn);return b.bake(A,name)
flatbed([(-5.79,.82),(-4.63,.71),(-4.57,2.29),(-3.81,2.61),(-4.08,3.52),(-5.76,3.76)],'Garden groundcover west')
flatbed([(4.0,2.61),(5.45,1.95),(5.88,2.50),(5.81,3.74),(3.39,3.74),(3.28,3.32)],'Garden groundcover east')
def tree():
    b=Builder();leaves=Builder();clusters=[]
    def twig(a,bb,r,rr,dep):
        a,bb=Vector(a),Vector(bb);b.rod(a,bb,r,rr,bark,7 if dep>=2 else 5)
        if dep<1:
            clusters.append(bb);return
        axis=(bb-a).normalized();length=(bb-a).length
        az=rng.random()*2*math.pi
        for i in range(3 if dep in (2,1) else 2):
            az+=2.32+rng.uniform(-.42,.42)
            d=Vector((rng.uniform(.55,.9)*math.cos(az),rng.uniform(.23,.67),rng.uniform(.55,.9)*math.sin(az)))
            newDir=(axis*.33+d).normalized();end=bb+newDir*(length*rng.uniform(.59,.85))
            twig(bb,end,rr*.80,rr*.44,dep-1)
    root=Vector((-4.88,.015,2.66))
    for end in ((-.20,.78,-.09),(.29,.62,.02),(-.02,1.00,.17)):
        e=root+Vector(end);twig(root,e,.087,.059,3)
    for cl in clusters:
        for j in range(13):
            theta=rng.random()*2*math.pi;rad=rng.uniform(.025,.335)
            center=cl+Vector((math.cos(theta)*rad,rng.uniform(-.12,.105),math.sin(theta)*rad))
            t=theta+rng.uniform(-.59,.59);ll=rng.uniform(.10,.21);ww=ll*rng.uniform(.25,.39)
            d=Vector((math.cos(t)*ll,rng.uniform(-.015,.055),math.sin(t)*ll));w=Vector((-math.sin(t)*ww,-.013,math.cos(t)*ww))
            k=len(leaves.v); leaves.v.extend([tuple(center-d*.50),tuple(center+w),tuple(center+Vector((0,.017,0))),tuple(center-w),tuple(center+d*.67)])
            m=leaf[rng.randrange(len(leaf))]
            for f in ((0,2,1),(0,3,2),(1,2,4),(2,3,4)):leaves.face(tuple(k+i for i in f),m)
    b.bake(A,'Garden tree | trunk and branches');leaves.bake(A,'Garden tree | leaves')
tree()
# Flat yucca blades and low tussocks keep planting botanical at maquette scale.
b=Builder()
for x,z in ((4.42,3.24),(4.82,2.92),(5.25,3.29),(5.49,2.48),(-5.36,3.25),(-4.40,3.21),(-5.12,1.75)):
    for j in range(20):
        t=j*2.4+rng.random()*.7; length=rng.uniform(.2,.52);height=rng.uniform(.18,.44); width=rng.uniform(.024,.044)
        a=Vector((x,.018,z));d=Vector((math.cos(t)*length,height,math.sin(t)*length));w=Vector((-math.sin(t)*width,0,math.cos(t)*width))
        k=len(b.v); b.v.extend([tuple(a-w*.15),tuple(a+w*.15),tuple(a+d*.60+w),tuple(a+d*.59+Vector((0,.028,0))),tuple(a+d*.60-w),tuple(a+d)])
        m=leaf[j%5]
        for f in ((0,1,3),(1,2,3),(3,2,5),(3,5,4),(0,3,4)):b.face(tuple(k+i for i in f),m)
b.bake(A,'Garden groundcover | agave')
# Export before adding any lights, cameras or studio props.
bpy.ops.object.select_all(action='DESELECT')
for o in S.objects:o.select_set(True)
bpy.context.view_layer.objects.active=groups['Site']
bpy.ops.export_scene.gltf(filepath=str(OUT/'house.glb'),export_format='GLB',use_selection=True,export_apply=True,export_yup=True,export_cameras=False,export_lights=False,export_texcoords=False)
def aim(obj,p):obj.rotation_euler=(Vector(gl(p))-obj.location).to_track_quat('-Z','Y').to_euler()
def light(n,pos,target,power,size,co):
    d=bpy.data.lights.new(n,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=co
    o=bpy.data.objects.new(n,d);S.collection.objects.link(o);o.location=gl(pos);aim(o,target)
light('01 | Sun from veranda',(-5,10,7),(0,.1,0),1700,5,(1,.87,.71))
light('02 | Broad skylight',(6,8,-5),(0,1,0),1400,8,(.80,.89,1))
light('03 | White card',(4,4,8),(0,1,0),450,6,(1,.98,.93))
d=bpy.data.cameras.new('Axonometric');d.type='ORTHO';d.ortho_scale=17.4
cam=bpy.data.objects.new('Presentation camera',d);S.collection.objects.link(cam);cam.location=gl((12,8.4,15.6));aim(cam,(0,.80,.01));S.camera=cam
S.world=bpy.data.worlds.new('Overcast paper');S.world.use_nodes=True
bg=S.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.8,.78,.72,1);bg.inputs[1].default_value=.46
S.render.engine='CYCLES';S.cycles.samples=7;S.cycles.use_denoising=True
try:
    pref=bpy.context.preferences.addons['cycles'].preferences;pref.compute_device_type='OPTIX';pref.get_devices()
    if any(device.type=='OPTIX' for device in pref.devices):
        for device in pref.devices:device.use=device.type=='OPTIX'
        S.cycles.device='GPU'
except Exception as e:print('CPU fallback',e)
S.render.resolution_x=1080;S.render.resolution_y=720;S.render.resolution_percentage=100
S.render.film_transparent=True;S.render.image_settings.file_format='WEBP';S.render.image_settings.color_mode='RGBA';S.render.image_settings.quality=88;S.view_settings.view_transform='AgX'
bpy.context.preferences.filepaths.save_version=0
for sc in bpy.data.screens:
    for area in sc.areas:
        if area.type=='VIEW_3D':
            a=area.spaces.active;a.region_3d.view_location=gl((0,.85,0));a.region_3d.view_rotation=cam.rotation_euler.to_quaternion();a.region_3d.view_distance=16
bpy.ops.object.select_all(action='DESELECT')
S.render.filepath='//../public/art/ground-up/04-complete.webp'
bpy.ops.wm.save_as_mainfile(filepath=str(BASE/'models/ground-up.blend'),compress=True)
seq=list(groups)
for filename,k in [('04-complete',6),('01-site',1),('02-frame',3),('03-envelope',4)]:
    for i,g in enumerate(seq):
        for o in groups[g].children:o.hide_render=i>=k
    S.render.filepath=str(OUT/(filename+'.webp'));bpy.ops.render.render(write_still=True)
print('PAVILION_READY',[(p.name,p.stat().st_size) for p in OUT.iterdir()])
