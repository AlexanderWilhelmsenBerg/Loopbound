"""Kestrel and Wren. Hand-plotted cross sections from the turns.png drawings.

Coordinates are source pixels measured from the foot origins in stands.py.
X is right in the front view, Y goes towards the back, Z rises from the sole.
No previous meshes, image materials, projection shaders or camera drivers.
"""
from pathlib import Path
from math import pi, sin, cos, copysign
from functools import lru_cache
import runpy

import bpy
from mathutils import Vector, Matrix
import numpy as np

REFERENCE=runpy.run_path(str(Path(__file__).with_name("stands.py")))["REGISTRATION"]
INK="2a1429"
SKIN="ffb27b"
GOLD="f5ae41"
SUN="ffdc7b"
MILK="ffe8ba"
SEA="16747c"
DARK="17364a"
BOOT="683032"
LEATHER="a64d2a"
BUCKLE="733126"
LIGHT="d47839"


def mix(x,a,b):
    return min(1.,max(0.,(x-a)/(b-a)))


def spow(x,e):
    return copysign(abs(x)**e,x)


@lru_cache(None)
def rgb(paint):
    return tuple(v/255 for v in bytes.fromhex(paint))+(1.,)


def sample(points,steps):
    # Catmull-Rom interpolates the plotted points and widths exactly.
    p=np.asarray(points,float)
    for j in range(len(p)-1):
        a,b,c,d=p[[max(0,j-1),j,j+1,min(j+2,len(p)-1)]]
        for k in range(steps):
            t=k/steps
            yield b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
    yield p[-1]


def contact(arm):
    # Evaluate the contact in parent order from the shared action. New
    # inactive scenes may retain a stale dependency-graph pose on append.
    act=bpy.data.actions["WalkStart"]
    curves=act.layers[0].strips[0].channelbags[0].fcurves
    for bone in arm.pose.bones:
        bone.matrix_basis=Matrix.Identity(4)
    for curve in curves:
        arm.path_resolve(curve.data_path)[curve.array_index]=curve.evaluate(0)
    pose={}
    transforms={}
    for b in arm.pose.bones:
        rest=b.bone.matrix_local
        p=b.parent
        world=(pose[p.name]@p.bone.matrix_local.inverted()@rest if p else rest)@b.matrix_basis
        pose[b.name]=world
        transforms[b.name]=np.array(world@rest.inverted())[:3]
    return transforms


class Study:
    def __init__(self,arm,i):
        self.arm=arm
        self.info=REFERENCE[i]
        self.wren=bool(i)
        self.unit=self.info["scale"]
        self.objects=[]
        self.material=bpy.data.materials.new(self.info["name"]+" | dyed cloth and enamel")
        self.material.use_nodes=True
        nodes=self.material.node_tree.nodes
        bsdf=nodes["Principled BSDF"]
        bsdf.inputs["Roughness"].default_value=.8
        bsdf.inputs["Specular IOR Level"].default_value=.15
        color=nodes.new("ShaderNodeVertexColor")
        color.layer_name="Palette"
        self.material.node_tree.links.new(color.outputs[0],bsdf.inputs[0])
        self.transforms=contact(arm)

    def start(self,label):
        self.label=self.info["name"]+" | "+label
        self.verts,self.faces,self.dyes,self.weights=[],[],[],[]

    def solid(self,rings,bone,paint):
        n=len(rings[0])
        first=len(self.verts)
        for k,ring in enumerate(rings):
            start=len(self.verts)
            for j,p in enumerate(ring):
                self.verts.append(tuple(p))
                self.weights.append({bone:1.} if isinstance(bone,str) else bone(*p))
                dye=paint(j/n,k/(len(rings)-1)) if callable(paint) else paint
                self.dyes.append(rgb(dye))
            if k:
                for j in range(n):
                    a,b=start+j,start+(j+1)%n
                    self.faces.append((a-n,b-n,b,a))
        self.faces.extend([tuple(range(first+n-1,first-1,-1)),tuple(range(start,start+n))])

    def loft(self,bone,paint,rows,e=.91,n=24,pleats=0):
        # Each row fixes both limits in the front and side elevations.
        rings=[]
        for x,y,z,w,d in rows:
            ring=[]
            for j in range(n):
                ang=2*pi*j/n
                r=1+pleats*cos(ang*12)
                ring.append((x+w*spow(cos(ang),e)*r,y+d*spow(sin(ang),e)*r,z))
            rings.append(ring)
        self.solid(rings,bone,paint)

    def oval(self,bone,paint,p,size,e=.93,n=16,steps=10):
        x,y,z=p
        w,d,h=size
        angles=np.linspace(-1.5,1.5,steps)
        self.loft(bone,paint,[(x,y,z+h*spow(sin(t),e),w*cos(t)**e,d*cos(t)**e)
                              for t in angles],e,n)

    def sweep(self,bone,paint,path,normal=(0,-1,0),steps=4,n=12,e=.95):
        pts=list(sample(path,steps))
        rings=[]
        last=None
        for k,row in enumerate(pts):
            direction=Vector(pts[min(k+1,len(pts)-1)][:3]-pts[max(0,k-1)][:3]).normalized()
            if normal is None:  # diagonal sash follows the shoulder over the back
                across=Vector((.74,0,-.67))
                a=across-direction*direction.dot(across)
            else:
                a=Vector(normal).cross(direction)
            if a.length<.08:
                a=last if last is not None else direction.orthogonal()
            a=a.normalized()
            if last is not None and a.dot(last)<0: a=-a
            last=a
            b=direction.cross(a).normalized()
            p=Vector(row[:3])
            w,d=max(.16,row[3]),max(.16,row[-1])
            rings.append([p+a*(w*spow(cos(2*pi*j/n),e))+b*(d*spow(sin(2*pi*j/n),e))
                          for j in range(n)])
        self.solid(rings,bone,paint)

    def finish(self):
        # Sculpt in the gathered stance, solve each weighted vertex back
        # into the untouched Humanoid bind pose. Blender and GLB share it.
        pos=np.array(self.verts)/self.unit
        weights={}
        for j,links in enumerate(self.weights):
            assert abs(sum(links.values())-1)<.00001
            for name,value in links.items():
                if name not in weights: weights[name]=np.zeros(len(pos))
                weights[name][j]=value
        deform=sum(w[:,None,None]*self.transforms[b] for b,w in weights.items())
        rest=np.linalg.solve(deform[:,:,:3],(pos-deform[:,:,3])[...,None])[...,0]
        mesh=bpy.data.meshes.new(self.label)
        mesh.from_pydata(rest.tolist(),[],self.faces)
        assert not mesh.validate(),self.label
        mesh.update()
        mesh.polygons.foreach_set("use_smooth",np.ones(len(mesh.polygons),bool))
        palette=mesh.color_attributes.new(name="Palette",type="BYTE_COLOR",domain="POINT")
        palette.data.foreach_set("color_srgb",np.array(self.dyes,"f").ravel())
        mesh.materials.append(self.material)
        ob=bpy.data.objects.new(self.label,mesh)
        bpy.context.scene.collection.objects.link(ob)
        ob.parent=self.arm
        ob.modifiers.new("Humanoid","ARMATURE").object=self.arm
        for key,values in weights.items():
            group=ob.vertex_groups.new(name=key)
            for j in np.flatnonzero(values>0):
                group.add([int(j)],float(values[j]),"REPLACE")
        self.objects.append(ob)


# Z, left edge, right edge, nose-side edge, rear edge. These are the
# interior face contours under the bangs. Jaw width is independent of depth.
CHIN=(
    [(264,-9,9,-49,-20),(268,-24,24,-57,-8),(277,-37,37,-62,8),
     (292,-46,46,-65,26),(309,-50,50,-65,39),(328,-51,51,-61,46),
     (343,-48,48,-54,46),(359,-39,39,-44,40),(371,-20,20,-26,27)],
    [(298,-8,8,-48,-26),(302,-24,24,-58,-11),(311,-36,36,-64,5),
     (326,-44,44,-67,24),(343,-49,49,-67,40),(361,-49,49,-63,43),
     (378,-44,44,-56,44),(397,-31,31,-43,32),(405,-10,10,-19,18)]
)


def face(m):
    w=m.wren
    h="Head"
    skin="ffb988" if w else SKIN
    m.start("Cheeks and jaw")
    rows=[((l+r)/2,(a+b)/2,z,(r-l)/2,(b-a)/2) for z,l,r,a,b in CHIN[w]]
    m.loft(h,skin,rows,.80,36)
    m.oval("Neck",skin,(0,0,286 if w else 261),(21,21,39))
    z=339 if w else 301
    for s in (-1,1):
        m.oval(h,skin,(s*49,-15,z-6),(10,12,12))
        m.oval(h,"cf6954",(s*53,-21,z-6),(5,6,7))
    m.finish()
    m.start("Eyes, brows and expression")
    # Eyelids and inlaid irises stand proud of the curved face.
    for s in (-1,1):
        x=s*20
        y=-64.4 if w else -62.2
        m.oval(h,"fff1d4",(x+s*2,y+.65,z),(8.8,3,11.3),.62)
        m.oval(h,INK,(x,y-1.5,z+.4),(6.7,3.2,12.7),.61)
        m.oval(h,"994326" if w else "753628",(x,y-4.45,z-5.5),(4,.8,4),.82)
        m.oval(h,"fff7da",(x-1.9,y-4.8,z+5),(2.2,1.1,2.55))
        m.sweep(h,INK,[(s*13,y-2,z+10,.9),(s*20,y-1.5,z+13,2.6),
                       (s*27,y+.3,z+12,2.1),(s*33,y+3,z+(15 if w else 9),.35)])
        m.sweep(h,"522333",[(s*12,y+3,z+21,.8),(s*21,y+4,z+24,2.5),
                            (s*31,y+8,z+22,.55)])
        if w:
            for a,b,r in [(21,16,1.35),(27,13,1.7),(32,16,1.15)]:
                m.oval(h,"da7253",(s*a,-66+(a/30)**2*5.6,z-b),(r,1.45,r),n=10,steps=6)
    m.oval(h,skin,(0,-66.1 if w else -64.1,z-10),(3.0,3.2,3.0))
    y=-65.1 if w else -62.3
    m.sweep(h,"9c463f",[(-7,y,z-21,.52),(0,y-1,z-23,1.15),(7,y,z-20,.48)])
    m.finish()

def hair(m):
    w=m.wren
    shadow,low,mid,bright=(("4b2031","87302a","b94927","e87536") if w else
                           ("36182b","602538","8d3829","c2582e"))
    def lift(x,y,z):
        t=mix(z,367 if w else 327,447 if w else 409)*.67
        return {"Head":1-t,"Crest":t}
    # A thin dark base follows the nape. Separate overlapping tufts
    # cover it, each with a tapered root, crest and point in both views.
    m.start("Nape and crown")
    dz=39 if w else 0
    m.loft(lift,shadow,[(0,y,z+dz,r,d) for y,z,r,d in [
        (27,270,20,18),(24,278,45,36),(20,299,60,53),
        (17,330,66,60),(12,355,68,64),(7,371,59,58),
        (7,386,43,46),(4,397,20,24),(4,399,6,8)]],.94,32)

    def lock(path,tone=mid,light=bright,normal=(0,-1,0),strength=.52):
        def pigment(u,t):
            if .13<u<.40 and .18<t<.61 and abs(u-.295)<strength*.17: return light
            if .02<u<.49: return tone
            return low if tone!=low else shadow
        m.sweep(lift,pigment,path,normal,steps=5,n=16,e=.87)

    # Inclined, overlapping sweeps. Hide the narrow roots in the crown.
    for s in (-1,1):
        for j in range(3):
            z=dz+302+25*j+3*s
            lock([(s*28,-13,z+31,3,3),(s*(56+3*j),-1,z+14,19,13),
                  (s*58,30,z-7,21,15),(s*(48-3*j),58,z-12+j*4,14,12),
                  (s*(37-2*j),82+j*5,z-6+j*6,6,6),(s*35,88+j*4,z+3+j*8,.55,.6)],
                 low if j==0 else mid,mid if j==0 else bright,(s,0,0))
    for j in range(4):
        z=dz+292+24*j
        lock([(37,27,z+25,4,4),(31,52,z+16,18,16),
              (7,69,z-5,20,15),(-30+j*4,69,z-12+j*4,17,13),
              (-56-j*3,53,z-6+j*6,9,8),(-72-j*3,38,z+9+j*6,1,1)],
             low if j<1 else mid,mid if j<1 else bright,(0,1,0))
    for j in range(3):
        z=dz+310+24*j
        lock([(-6,24,z+28,2,2),(32,55,z+4,19,17),
              (54,38,z-10,16,12),(70+4*j,23,z-5,9,9),
              (75+4*j,12,z+11,1,1)],mid,bright,(0,1,0))
    lock([(-37,17,dz+351,3,3),(-34,32,dz+387,21,18),(6,41,dz+387,27,22),
          (38,55,dz+373,24,19),(74,55,dz+390,1,1)],mid,bright,(0,.66,.75))
    m.finish()
    m.start("Swept fringe")
    if not w:
        lock([(28,-15,363,9,9),(14,-32,390,26,22),(-21,-21,396,22,17),
              (-54,-6,385,17,13),(-78,0,397,1,1)])
        lock([(26,-33,365,9,8),(42,-10,389,16,13),(39,4,410,10,10),(28,3,419,1,1)])
        lock([(25,3,385,15,10),(6,14,400,22,16),(-10,38,412,12,12),(-30,46,414,1,1)],mid,bright,(0,0,1))
        lock([(18,-35,372,11,8),(42,-38,359,21,16),(69,-27,356,16,13),
              (82,-18,363,10,9),(85,-10,383,1,1)])
        lock([(20,-36,350,10,12),(43,-45,337,21,15),(60,-33,322,14,11),(79,-22,324,1,1)],low,mid)
        lock([(5,-37,371,8,7),(-25,-41,366,25,18),(-59,-26,349,20,14),
              (-83,-10,351,12,9),(-96,0,363,1,1)])
        lock([(13,-33,370,7,7),(-10,-53,355,21,15),(-35,-55,328,18,13),
              (-59,-42,315,12,10),(-88,-24,321,1,1)],low,mid)
        lock([(33,-34,352,13,8),(20,-52,367,17,16),(1,-61,360,17,14),
              (-20,-66,334,14,11),(-48,-63,315,8,7),(-61,-51,311,1,1)])
        lock([(32,-25,363,8,5),(10,-46,384,16,13),(-14,-58,377,18,15),
              (-38,-62,357,14,12),(-65,-48,355,1,1)],mid,bright,strength=.88)
        for s in (-1,1):
            lock([(s*41,-25,346,6,5),(s*48,-40,321,12,13),
                  (s*42,-43,302,8,7),(s*44,-37,287,1,1)],low,mid)
    else:
        lock([(-8,-12,387,3,4),(-14,-16,430,17,14),(-36,7,447,13,11),(-59,8,443,1,1)])
        lock([(-11,-30,387,8,7),(-39,-33,398,18,14),(-66,-22,389,15,11),(-88,-3,404,1,1)])
        lock([(0,-39,387,12,11),(-26,-44,404,21,17),(-48,-57,379,20,16),
              (-74,-54,355,16,12),(-89,-42,341,9,7),(-92,-37,322,1,1)],mid,bright,strength=.84)
        lock([(3,-44,386,12,10),(15,-56,396,20,14),(33,-64,375,19,16),
              (54,-63,360,14,13),(74,-47,367,1,1)])
        lock([(-6,-24,405,7,7),(12,-35,425,23,18),(40,-24,421,24,14),(62,1,403,1,1)])
        for s in (-1,1):
            lock([(s*45,-32,383,11,10),(s*55,-40,359,15,14),
                  (s*50,-46,338,11,10),(s*55,-48,320,7,7),
                  (s*(61 if s>0 else 70),-38,301,1,1)],low,mid)
            lock([(s*44,-41,389,11,11),(s*39,-57,368,10,8),
                  (s*43,-59,350,6,6),(s*43,-56,331,1,1)])
    m.finish()
    if w: braid(m)


def braid(m):
    # Same side for every camera. The bun, flower and ribbons wrap from
    # the temple onto the back, and the plait descends behind her cape.
    h="Head"
    m.start("Bun and plait")
    m.oval(h,"812a28",(53,41,416),(41,41,40))
    for j in range(5):
        a=2*pi*j/5
        x,y=cos(a),sin(a)
        m.sweep(h,"ae4027" if j%2 else "9a3229",
                [(53,41,449,6,5),(53+24*x,41+24*y,444,15,13),
                 (53+35*x,41+35*y,420,16,12),(53+26*x,41+26*y,392,11,10),
                 (56,46,378,4,4)],(x,y,0))
    def sway(x,y,z):
        t=mix(z,368,181)*.63
        return {"Head":1-t,"Crest":t}
    for j in range(7):
        sign=(-1)**j
        x=62+5*j
        y=64+3*j
        z=370-j*26
        m.sweep(sway,"873128",[(x-3,y+6,z+24,13-j,14-j),
                (x+7*sign,y+10,z+7,18-j,17-j),(x-10*sign,y+6,z-7,15-j,14-j),
                (x-6*sign,y+2,z-22,8,7)],(0,1,0))
        m.sweep(sway,"ac4126" if j%2 else "88302a",
                [(x-14*sign,y,z+24,9,9),(x-10*sign,y,z+9,20-j,19-j),
                 (x+6*sign,y,z-6,19-j,18-j),(x+14*sign,y,z-16,9,10)],(0,-1,0))
    m.oval(sway,"df8c2e",(91,89,198),(13,14,7))
    m.sweep(sway,"a34227",[(91,89,196,11,11),(96,92,181,12,12),(85,96,166,1,1)])
    m.finish()
    m.start("Daisy and silk")
    for j in (-1,1):
        m.sweep(h,MILK,[(64,-15,398,6,4),(82,-3,385,10,5),
                 (95+9*j,13,365,12,5),(98+16*j,20,331+17*j,10,4)],(.4,-1,0),e=.56)
    for j in range(6):
        a=2*pi*j/6
        m.oval(h,"fff2cb",(61+15*cos(a),-40+7*cos(a),399+16*sin(a)),(10,9,11))
    m.oval(h,"e89023",(65,-49,399),(10,9,10))
    m.oval(h,SUN,(66,-56,402),(5,3,4))
    m.finish()

def limbs(m):
    w=m.wren
    for s,side in ((-1,".R"),(1,".L")):
        m.start("Breeches and boot"+side)
        hi,lo,shoe="UpperLeg"+side,"LowerLeg"+side,"Foot"+side
        def pants(x,y,z):
            t=mix(z,84,121)
            tuck=mix(z,110,163)*.74 if w else mix(z,104,148)*.90
            return {hi:t-tuck,lo:1-t,"Hips":tuck}
        x=s*(37 if w else 36)
        def rings(key,ink,rows,e=.86):
            m.loft(key,ink,[(s*cx,y,z,a,b) for z,cx,y,a,b in rows],e)
        if w:
            rings(pants,"482339",[(48,38,0,17,18),(80,37,0,19,21),
                 (102,34,-4,19,20),(119,30,-2,17,18),(139,26,0,12,13),(159,22,0,7,8)])
        else:
            rings(pants,"f4cd93",[(70,36,0,19,21),(83,36,0,22,25),
                 (90,37,-2,24,26),(96,37,-4,22,23),(107,33,-6,26,27),
                 (121,30,-3,24,26),(135,26,0,19,22),(145,23,0,12,15)])
            rings(pants,"d49761",[(76,36,0,19,20),(79,36,0,22,24),(88,36,-2,22,24)])
        # Heel, instep, toe box and welt have different side depths.
        rings(lo,BOOT,[(18,39,1,22,22),(34,39,1,21,22),(52,38,1,23,24),
                       (67,37,0,24,27),(74,37,0,24,26)])
        rings(lo,LEATHER,[(49,38,0,25,26),(52,38,0,28,30),(69,37,0,29,30),
                          (78,37,0,29,29),(80,37,0,25,26)],.69)
        rings(lo,"cf6b30",[(71,37,0,29.4,30.4),(76,37,0,29.4,30.4),(78,37,0,29,30)],.7)
        rings(shoe,"351a2b",[(0,42,-10,25,32),(2,42,-10,28,35),
                             (8,42,-10,28,36),(10,42,-10,27,35)],.68)
        rings(shoe,"883633",[(8,42,-10,27,34),(13,42,-10,28,35),(23,42,-9,27,34),
                            (31,41,-4,24,28),(38,39,0,21,22)],.71)
        m.oval(shoe,"a8452a",(43*s,-28,18),(25,18,13),.72)
        m.oval(lo,LEATHER,(39*s,-21,41),(21,4,5),.71)
        m.oval(lo,GOLD,(57*s,-15,41),(5,4,5),.68)
        m.finish()

        m.start("Sleeve and hand"+side)
        upper,fore,hand="UpperArm"+side,"LowerArm"+side,"Hand"+side
        def elbow(x,y,z):
            t=mix(z,180 if w else 173,215 if w else 200)
            return {upper:t,fore:1-t}
        skin="ffb988" if w else SKIN
        dz=19 if w else 0
        def sleeve(key,col,rows):
            m.loft(key,col,[(s*cx,y,z+dz,a,b) for z,cx,y,a,b in rows],.91,16)
        sleeve(upper,SEA if w else "155b6f",[(195,56,0,18,22),(200,56,0,23,26),
             (218,52,0,22,26),(230,48,0,22,23),(239,42,0,17,17),(242,39,0,8,10)])
        sleeve(upper,GOLD,[(192,57,0,21,23),(194,57,0,23,24),(204,56,0,24,27),(206,56,0,22,26)])
        sleeve(elbow,skin,[(134,69,-6,12,12),(155,67,-3,14,15),
                            (182,62,0,15,16),(203,56,0,16,16)])
        if not w:
            sleeve(fore,BOOT,[(132,69,-8,16,18),(150,68,-4,18,19),(171,65,0,19,19)])
            sleeve(fore,LEATHER,[(157,67,-2,21,21),(160,67,-2,22,22),(172,65,0,20,22),(175,65,0,18,19)])
            sleeve(fore,"aa4a2d",[(140,69,-6,19,20),(147,69,-5,20,21)])
            m.oval(fore,GOLD,(s*81,-18,144),(4,4,4))
        else:
            sleeve(fore,BUCKLE,[(157,67,-2,16,18),(169,66,0,18,18)])
            sleeve(fore,GOLD,[(160,67,-2,17,18.5),(164,67,-2,17,18.5)])
        # Fingers sit within the open cuff, with a separate raised thumb.
        m.oval(hand,skin,(s*70,-10,129+dz),(14,17,14),.75)
        if not w:
            m.oval(hand,BOOT,(s*71,-8,136),(16,18,14),.7)
        m.oval(hand,skin,(s*62,-22,133+dz),(7,9,9),.83)
        for j in range(3):
            m.oval(hand,skin,(s*(65+5*j),-22,125+dz),(4,5,6),.82,n=10,steps=6)
        m.finish()


def cloth(x,y,z):
    if z<147:
        t=mix(147-z,0,27)*.72
        share=mix(x,-12,12)
        return {"Hips":1-t,"UpperLeg.L":t*share,"UpperLeg.R":t*(1-share)}
    c=mix(z,172,231)
    s=mix(z,147,185)
    return {"Chest":c,"Spine":s-c,"Hips":1-s}


def uniform(m):
    w=m.wren
    chest="Chest"
    hip="Hips"
    m.start("Pleated dress" if w else "Tunic and turnbacks")
    if w:
        m.loft(cloth,"146472",[(0,0,185,44,35),(0,0,208,42,32),
            (0,0,241,48,33),(0,0,264,49,32),(0,0,282,29,24)])
        def drape(x,y,z):
            t=mix(186-z,0,70)*.89
            l=mix(x,-11,11)
            return {hip:1-t,"UpperLeg.L":t*l,"UpperLeg.R":t*(1-l)}
        m.loft(drape,SEA,[(0,0,z,a,b) for z,a,b in [(118,63,53),(130,64,53),(156,55,44),
                     (188,43,35),(204,40,33)]],.94,60,.062)
        m.loft(drape,GOLD,[(0,0,116,63,52),(0,0,118,65,54),(0,0,129,65,54),
                  (0,0,131,64,53)],.94,60,.062)
        for a in (-.62,0,.62):
            m.sweep(drape,"154754",[(sin(a)*r,-cos(a)*d,z,b,1.7)
                for z,r,d,b in [(130,67,56,2.4),(155,59,47,3.1),(193,43,36,1.2)]])
    else:
        m.loft(cloth,"135369",[(0,0,128,54,41),(0,0,138,51,40),(0,0,164,38,32),
                   (0,0,198,42,35),(0,0,227,48,35),(0,0,240,42,30),(0,0,252,24,24)])
        m.loft(cloth,"df8b33",[(0,0,124,53,40),(0,0,127,55,42),(0,0,135,53,41)])
        m.sweep(cloth,MILK,[(0,-41,139,9,3),(0,-33,168,10,4),
                               (0,-35,212,13,4),(0,-29,242,14,5)])
        for s in (-1,1):
            m.sweep(cloth,"1a6876",[(s*25,-35,126,14,7),(s*21,-30,155,11,6),
                    (s*21,-30,211,12,7),(s*25,-23,237,13,7)])
            m.sweep(cloth,GOLD,[(s*14,-41,126,4,2),(s*26,-39,129,4,2),(s*38,-33,136,4,2)])
        for z in (199,222):
            m.oval(chest,GOLD,(-22,-38,z),(5.6,4,6))
    waist=202 if w else 165
    m.loft(hip,BOOT,[(0,0,waist+h,a,b) for h,a,b in [(-12,42,36),(-10,45,40),(9,45,40),(11,42,36)]],.84)
    m.loft(hip,"8a3925",[(0,0,waist-5,45.4,40.6),(0,0,waist+6,45.4,40.6)],.84)
    m.oval(hip,GOLD,(6,-41,waist),(16,6,13),.35)
    m.oval(hip,BOOT,(6,-46,waist),(10,3,7),.33)
    m.oval(hip,SUN,(13,-48,waist),(6,2,1.9))
    # A continuous diagonal baldric passes over the left shoulder.
    m.sweep(cloth,"863922",[(x,y,z+(32 if w else 0),width,4) for x,y,z,width in [
        (-41,-20,161,8),(-28,-39,179,8),(0,-43,196,8),(23,-38,216,8),
        (34,-25,235,8),(35,0,244,8),(29,28,236,8),(8,37,214,8),
        (-17,37,188,8),(-40,22,161,7)]],normal=None,e=.52)
    if w:
        m.sweep(hip,LEATHER,[(-9,-46,224,7,3),(-33,-44,199,7,4),(-50,-47,166,7,4)])
        m.oval(hip,BUCKLE,(-54,-41,152),(28,18,25),.51)
        m.oval(hip,LEATHER,(-54,-54,153),(27,9,23),.6)
        m.oval(hip,"c46932",(-54,-60,165),(26,9,12),.54)
        m.oval(hip,GOLD,(-54,-69,159),(6,3,7),.46)
    else:
        m.oval(chest,GOLD,(23,-42,218),(6,3,6))
    m.finish()

def mantle(m):
    h="Chest"
    if m.wren:
        m.start("Shoulder mantle and brooch")
        m.loft(h,SEA,[(0,0,230,87,48),(0,0,240,86,47),(0,0,254,76,44),
            (0,0,271,56,39),(0,0,286,27,29)],.94,40)
        m.loft(h,GOLD,[(0,0,224,87,47),(0,0,227,90,49),(0,0,237,89,49),
            (0,0,239,87,48)],.92,40)
        m.loft(h,MILK,[(0,0,266,37,38),(0,0,278,48,42),(0,0,289,43,39),
                      (0,0,295,36,32)],.89)
        for s in (-1,1):
            m.sweep(h,MILK,[(s*2,-41,266,7,6),(s*18,-38,272,11,8),
                            (s*33,-25,281,11,9),(s*38,2,289,7,7)])
            m.sweep(h,GOLD,[(s*6,-44,265,4,3),(s*26,-47,246,6,4),
                             (s*51,-41,233,6,4),(s*74,-28,230,5,4)])
        m.sweep(h,"81422c",[(13,-45,257,8,4),(4,-51,239,8,4),(-11,-51,221,7,4)],e=.61)
        m.sweep(h,"854025",[(34,13,279,6,4),(24,34,271,8,4),(0,49,241,8,4),(-14,48,224,8,4),(-28,37,209,8,4),(-42,18,193,8,4)])
        m.oval(h,BUCKLE,(0,-46,264),(16,8,16))
        m.oval(h,GOLD,(0,-52,264),(13,7,13))
        m.oval(h,SUN,(-2,-58,267),(7,3,7))
        m.finish()
    else:
        m.start("Scarf and knot")
        m.loft(h,"ae1e2b",[(0,0,234,41,35),(0,0,240,55,42),(0,0,251,59,47),
               (0,0,266,57,44),(0,0,274,40,34)])
        m.sweep(h,"ea352e",[(-51,18,255,11,7),(-46,-18,263,13,8),
                (-23,-42,252,14,9),(8,-47,248,12,8),
                (39,-35,255,12,9),(55,-7,264,10,7)],(0,0,1))
        m.oval(h,"c82431",(-42,29,250),(23,21,20),.85)
        m.finish()
        m.start("Two scarf tails")
        for key,n,path,color in [
            ("Scarf",6,[(-37,27,247,8,5),(-62,46,246,13,6),
                (-88,73,258,17,6),(-119,107,259,17,5),(-140,128,243,15,4),
                (-143,142,222,4,2)],"dc2927"),
            ("Fold",4,[(-38,23,244,7,6),(-60,40,224,12,5),
                (-88,76,219,14,6),(-108,103,205,15,5),(-104,114,181,5,1)],"b52132")]:
            def scarf(x,y,z):
                q=mix((y-x)*.5,34,(path[-1][1]-path[-1][0])*.5-2)*(n-1)
                return {key+str(k):max(0.,1-abs(q-k)) for k in range(n)}
            m.sweep(scarf,color,path,(1,1,0),steps=6,e=.69)
        m.finish()

def build(arm,i):
    arm.animation_data_clear()
    study=Study(arm,i)
    face(study)
    hair(study)
    limbs(study)
    uniform(study)
    mantle(study)
    arm.animation_data_clear()
    for b in arm.pose.bones: b.matrix_basis=Matrix.Identity(4)
    return study.objects
