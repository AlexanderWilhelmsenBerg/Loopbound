"""Kestrel and Wren. Hand-plotted cross sections from the turns.png drawings.

Coordinates are source pixels measured from the foot origins in stands.py.
X is right in the front view, Y goes towards the back, Z rises from the sole.
No previous meshes, image materials, projection shaders or camera drivers.
"""
from pathlib import Path
from math import pi, sin, cos, copysign, exp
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
    # A broad near-flat brow leaves room for the eye whites at 1x.
    m.loft(h,skin,[(x,y,z,a*1.10,b) for x,y,z,a,b in rows],.71,36)
    m.oval("Neck",skin,(0,0,286 if w else 261),(21,21,39))
    z=336 if w else 300
    for s in (-1,1):
        m.oval(h,skin,(s*49,-15,z-6),(10,12,12))
        m.oval(h,"cf6954",(s*53,-21,z-6),(5,6,7))
    m.finish()
    m.start("Eyes, brows and expression")
    # Eyelids and inlaid irises stand proud of the curved face.
    for s in (-1,1):
        x=s*(21 if w else 20)
        y=-67.5 if w else -65.5
        # Tall iris, squared upper lid and a separate tapered brow. Leave a
        # vertical strip of ivory on the outer edge, even at small scales.
        m.oval(h,"fff1d4",(x+s*4,y,z),(10,4,14.6),.42)
        m.oval(h,"28132b",(x,y-2,z+1),(7.1,4.4,14.8),.43)
        m.oval(h,"653046",(x,y-6.1,z-9),(5.6,1.3,5),.56)
        m.oval(h,"fff7da",(x-2,y-6.6,z+7),(2.4,1,2.7))
        m.sweep(h,INK,[(s*12,y-3,z+12,1.2),(s*20,y-3,z+16,3.2),
                       (s*28,y-2,z+15,3.4),(s*36,y+1,z+(19 if w else 12),.55)])
        m.sweep(h,"432035",[(s*11,y+.5,z+23,1.4),(s*20,y+.8,z+26,3.4),
                            (s*29,y+2.5,z+25,3.1),(s*36,y+4,z+21,1.2)])
        if w:
            for a,b,r in [(21,16,1.35),(27,13,1.7),(32,16,1.15)]:
                m.oval(h,"da7253",(s*a,-66+(a/30)**2*5.6,z-b),(r,1.45,r),n=10,steps=6)
    m.oval(h,skin,(0,-66.1 if w else -64.1,z-10),(3.0,3.2,3.0))
    y=-65.1 if w else -62.3
    m.sweep(h,"9c463f",[(-7,y,z-21,.52),(0,y-1,z-23,1.15),(7,y,z-20,.48)])
    m.finish()

def hair(m):
    w=m.wren
    shadow,low,mid,bright=(("311628","652339","9c392b","df642e") if w else
                           ("29132b","502238","903b33","c75532"))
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
            if .13<u<.4 and .18<t<.64 and abs(u-.295)<strength*.16: return light
            if .075<u<.18: return shadow
            if .18<=u<.46: return tone
            return low if tone!=low else shadow
        m.sweep(lift,pigment,path,normal,steps=5,n=16,e=.73)

    # Inclined, overlapping sweeps. Hide the narrow roots in the crown.
    for s in (-1,1):
        for j in range(3):
            z=dz+302+25*j+3*s
            lock([(s*28,-13,z+31,3,3),(s*(56+3*j),-1,z+14,19,13),
                  (s*58,30,z-7,21,15),(s*(48-3*j),58,z-12+j*4,14,12),
                  (s*(39-2*j),69+j*3,z-6+j*6,9,8),(s*33,64+j*3,z+1+j*8,1,1)],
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
    if not w:
        # The crown breaks into three ranks of swept, ridged points.
        # Keep air between their tips in the pure side and rear views.
        for s in (-1,1):
            for j in range(3):
                z=289+j*29+3*s
                lock([(36*s,12,z+39,5,5),(59*s,17,z+12,17,11),
                      ((75+3*j)*s,31,z+6,13,11),((87+2*j)*s,41,z+11,9,7),
                      ((94+j)*s,46,z+26,2,2)],low if j==0 else mid,mid if j==0 else bright,(s,.45,0))
        for j in range(3):
            z=293+j*31
            lock([(28,31,z+37,6,5),(18,64,z+27,16,13),(1,78,z+6,19,13),
                  (-30,83,z-4,17,13),(-57,74,z+2,12,10),(-86,64,z+24,2,2)],
                  low if not j else mid,mid if not j else bright,(0,1,.35))
            lock([(18,47,z+29,3,3),(24,74,z+12,13,11),(37,77,z-3,12,9),
                  (63,70,z-2,9,7),(82,53,z+14,2,2)],low if not j else mid,bright,(0,1,.3))
        lock([(3,-3,378,16,9),(-17,6,399,15,12),(-42,25,409,11,8),
              (-69,42,405,1.7,1.8)],mid,bright,(0,-.4,1))
    m.finish()
    m.start("Swept fringe")
    if not w:
        lock([(28,-15,363,9,9),(14,-32,390,26,22),(-21,-21,396,22,17),
              (-54,-6,385,17,13),(-78,0,397,1,1)])
        lock([(26,-33,365,9,8),(42,-10,389,16,13),(39,4,410,10,10),(28,3,419,1,1)])
        lock([(25,3,385,15,10),(6,14,400,22,16),(-10,38,412,12,12),(-30,46,414,1,1)],mid,bright,(0,0,1))
        lock([(18,-35,372,11,8),(42,-38,359,21,16),(69,-27,356,16,13),
              (83,-18,363,10,9),(91,-12,387,2,2)])
        lock([(20,-36,350,10,12),(43,-45,337,21,15),(60,-33,322,14,11),(79,-22,324,1,1)],low,mid)
        lock([(5,-37,371,8,7),(-25,-41,366,25,18),(-59,-26,349,20,14),
              (-86,-17,348,11,9),(-99,-11,366,2,2)])
        lock([(13,-33,370,7,7),(-10,-53,355,21,15),(-35,-55,328,18,13),
              (-59,-42,315,12,10),(-88,-24,321,1,1)],low,mid)
        lock([(33,-34,352,13,8),(20,-52,367,17,16),(1,-61,360,17,14),
              (-20,-66,334,14,11),(-48,-63,315,8,7),(-61,-51,311,1,1)])
        lock([(32,-25,363,8,5),(10,-46,384,16,13),(-14,-58,377,18,15),
              (-38,-62,357,14,12),(-65,-48,355,1,1)],mid,bright,strength=.88)
        lock([(29,-37,360,6,7),(19,-59,371,13,11),(0,-73,355,13,10),
              (-27,-76,332,12,10),(-45,-72,324,9,7),(-71,-57,330,1.8,1.8)],
             mid,bright,strength=.9)
        lock([(30,-32,356,6,6),(42,-50,361,12,10),(62,-52,340,13,9),
              (81,-44,339,9,6),(92,-31,352,1.7,1.8)],low,mid)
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
    # Clearance for the eyebrows. The parting opens over the eyes while
    # the tips still frame the ears. Pull the ends up into distinct hooks.
    combed=[]
    for x,y,z in m.verts:
        brow=mix(y,-15,-57)*mix(z,388+dz,340+dz)
        temple=mix(abs(x),30,45)*mix(z,345+dz,310+dz)
        flare=mix(abs(x),65,91)
        combed.append((x*(1+temple*.13+flare*.05), y+temple*8,
                       z+brow*(14 if w else 17)+flare*7))
    m.verts=combed
    if not w:
        lock([(13,-20,370,6,6),(31,-42,386,12,11),(43,-38,404,9,8),
              (38,-35,422,7,5),(28,-36,427,1.5,1.5)],mid,bright)
        lock([(-19,0,388,10,10),(-40,-6,399,12,10),
              (-64,6,401,8,9),(-85,11,414,1,2)],mid,bright)
    if w:
        lock([(13,-40,397,9,8),(0,-50,426,13,10),(-21,-38,446,11,10),
              (-46,-29,446,7,6),(-58,-25,434,1.5,1)],mid,bright)
        lock([(-20,-43,379,6,6),(-50,-47,391,13,11),
              (-78,-38,376,11,9),(-98,-27,392,1.8,2)],low,mid)
    else:
        # Separate flyaways cast distinct silhouettes above the hair mass
        # even after the field camera compresses a lock to two pixels.
        lock([(3,-49,357,6,6),(24,-54,380,14,12),(41,-48,404,11,9),
              (39,-47,424,8,6),(25,-43,436,2,2)],mid,bright)
        lock([(-8,-6,381,8,6),(-29,-7,406,14,11),(-55,-4,414,9,8),
              (-81,1,411,2,2)],mid,bright)
        for s in (-1,1):
            lock([(44*s,-37,350,8,7),(73*s,-39,351,13,10),
                  (94*s,-27,361,10,8),(100*s,-21,380,7,6),
                  (99*s,-16,391,2.2,2.2)],mid,bright)
            lock([(44*s,-3,341,9,8),(72*s,36,344,12,10),
                  (85*s,65,350,10,9),(81*s,92,365,8,7),(77*s,104,375,1.9,2)],mid,bright,(s,.4,0))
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
        t=mix(z,368,212)*.91
        return {"Head":1-t,"Crest":t}
    # Interleaved, offset diagonal lobes. The crossing face, outer ridge
    # and recessed valley each carry their own colour around the plait.
    def knot(u,t):
        if t<.19 or t>.8: return "34132c"
        if .15<u<.32: return "c45531" if t<.49 else "903334"
        return "88302d" if u<.46 else "522137"
    for j in range(7):
        sign=(-1)**j
        x=66+5*j
        y=72+5*j
        z=373-j*25
        r=22-.8*j
        for side in (-1,1):
            k=sign*side
            m.sweep(sway,knot,[(x-13*k,y+6*side,z+20,r*.47,r*.44),
                     (x-11*k,y+10*side,z+8,r,r*.93),
                     (x+5*k,y+11*side,z-7,r*.93,r*.90),
                     (x+18*k,y+4*side,z-17,r*.40,r*.43)],(0,side,0),e=.75)
        if j<6:
            m.sweep(sway,"48182c",[(x-19*sign,y+17,z+7,3.5),
                    (x-9*sign,y+31,z-3,3.7),(x+7*sign,y+30,z-16,2)])
    m.oval(sway,"542438",(97,104,202),(20,19,10))
    m.oval(sway,"ffbf52",(97,104,202),(21,20,6))
    m.sweep(sway,"a34227",[(97,104,195,14,14),(99,108,184,16,14),
                            (99,118,172,11,10),(89,122,165,2,2)])
    m.finish()
    m.start("Daisy and silk")
    for j in (-1,1):
        m.sweep(h,MILK,[(64,-25,398,6,4),(82,-14,385,11,6),
                 (95+9*j,1,365,12,6),(98+16*j,14,331+17*j,10,5)],(.4,-1,0),e=.56)
    for j in range(6):
        a=2*pi*j/6
        m.oval(h,"fff2cb",(62+18*cos(a),-50+7*cos(a),397+18*sin(a)),(12,13,13))
    m.oval(h,"e89023",(65,-62,397),(10,9,10))
    m.oval(h,SUN,(66,-71,400),(5,3,4))
    # Pearl band and blossom at the tie, visible from behind.
    m.sweep(h,MILK,[(23,69,412,5),(39,84,404,8),(62,88,397,8),
                     (85,77,390,8),(91,58,387,5)],(0,1,0))
    for j in range(5):
        a=2*pi*j/5
        m.oval(h,"ffebbf",(39+14*cos(a),88,407+14*sin(a)),(10,8,11))
    m.oval(h,"ffab41",(39,96,407),(9,7,9))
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
        # Deep welt, folded cuff, ochre lining and brass stud.
        rings(lo,"35172e",[(45,38,0,25,25),(50,38,0,28,30),(54,38,0,28,30)],.72)
        rings(lo,"f3a846",[(69,37,0,30,31),(76,37,0,30,31)],.72)
        m.oval(shoe,"c0612b",(44*s,-38,21),(17,10,6),.61)
        m.oval(shoe,GOLD,(s*59,-27,28),(5,6,6),.68)
        # Pull the shins in under the hips and trim the toe volume.
        if not w:
            m.verts=[(x*.95-s*2.*mix(z,142,60),y,.94*z+6*mix(z,0,110)) for x,y,z in m.verts]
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
        m.oval(hand,BOOT,(s*71,-8,136+dz),(16,18,14),.7)
        m.oval(fore,BUCKLE,(s*69,-5,148+dz),(20,20,16),.72)
        m.oval(fore,GOLD,(s*72,-25,148+dz),(6,3,6))
        m.oval(hand,skin,(s*62,-22,133+dz),(7,9,9),.83)
        if w:
            m.oval(hand,BOOT,(s*70,-10,130+dz),(15,17,14),.76)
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
        # Fitted linen under the open mantle. A continuous curved front
        # gives the bodice a dart on each side above the cinched waist.
        panels=[]
        for z,width,depth,fullness in [(185,43,36,0),(207,40,34,1),
                (218,42,35,8),(231,48,37,20),(243,50,37,29),
                (251,51,36,24),(264,49,34,16),(276,41,31,6),(282,29,24,1)]:
            row=[]
            for j in range(48):
                a=2*pi*j/48
                x=width*cos(a)
                dart=.80+.21*exp(-((abs(x)-18)/13)**2)
                row.append((x,depth*sin(a)-fullness*max(0,-sin(a))*dart,z))
            panels.append(row)
        m.solid(panels,cloth,"144256")
        for s in (-1,1):
            m.sweep(cloth,"116576",[(s*24,-30,208,4,2),(s*24,-38,220,6,3),
                    (s*23,-53,236,9,4),(s*18,-59,246,10,4),(s*20,-48,260,7,4)])
        m.sweep(cloth,GOLD,[(0,-42,216,2),(0,-53,231,3),(0,-58,243,2.5),(0,-53,257,2)])
        def drape(x,y,z):
            t=mix(186-z,0,70)*.32
            l=mix(x,-11,11)
            return {hip:1-t,"UpperLeg.L":t*l,"UpperLeg.R":t*(1-l)}
        m.loft(drape,SEA,[(0,0,z,a,b) for z,a,b in [(109,68,54),(130,66,53),(156,57,44),
                     (188,43,35),(204,40,33)]],.94,60,.062)
        m.loft(drape,GOLD,[(0,0,106,68,54),(0,0,108,70,56),(0,0,118,69,56),
                  (0,0,119,68,55)],.94,60,.062)
        for j in range(12):
            a=j*pi/6
            def pleat(tone,offset,radius):
                t=a+offset
                m.sweep(drape,tone,[(sin(t)*r,-cos(t)*d,z,b*radius,2)
                    for z,r,d,b in [(119,72,59,4.2),(154,61,49,4.5),(195,45,37,1.8)]],
                    (sin(t),-cos(t),0))
            pleat("122c42",0,1)
            pleat("49aba0",.16,.86)
    else:
        m.loft(cloth,"135369",[(0,0,140,54,41),(0,0,148,51,40),(0,0,164,38,32),
                   (0,0,198,42,35),(0,0,227,48,35),(0,0,240,42,30),(0,0,252,24,24)])
        m.loft(cloth,"df8b33",[(0,0,136,53,40),(0,0,139,55,42),(0,0,145,53,41)])
        m.sweep(cloth,MILK,[(0,-41,139,9,3),(0,-33,168,10,4),
                               (0,-35,212,13,4),(0,-29,242,14,5)])
        for s in (-1,1):
            m.sweep(cloth,"1a6876",[(s*25,-35,138,14,7),(s*21,-30,155,11,6),
                    (s*21,-30,211,12,7),(s*25,-23,237,13,7)])
            m.sweep(cloth,GOLD,[(s*14,-41,138,4,2),(s*26,-39,141,4,2),(s*38,-33,148,4,2)])
        for z in (199,222):
            m.oval(chest,GOLD,(-22,-38,z),(5.6,4,6))
    waist=202 if w else 165
    m.loft(hip,BOOT,[(0,0,waist+h,a,b) for h,a,b in [(-12,42,36),(-10,45,40),(9,45,40),(11,42,36)]],.84)
    m.loft(hip,"8a3925",[(0,0,waist-5,45.4,40.6),(0,0,waist+6,45.4,40.6)],.84)
    m.oval(hip,GOLD,(6,-42,waist),(19,7,15),.35)
    m.oval(hip,BOOT,(6,-49,waist),(10,4,7),.33)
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
        m.sweep(cloth,BUCKLE,[(-49,-49,177,10,4),(-16,-50,216,11,4),
                (7,-65,238,11,5),(24,-62,251,11,4),(39,-33,268,10,5)],e=.57)
        m.sweep(cloth,"dd8935",[(-49,-53,177,6,3),(-16,-55,216,6,3),
                (7,-74,238,6,3),(24,-69,251,6,3),(39,-36,268,6,3)],e=.57)
    else:
        m.oval(chest,GOLD,(23,-42,218),(6,3,6))
    m.finish()

def mantle(m):
    h="Chest"
    if m.wren:
        m.start("Shoulder mantle and brooch")
        # Cut the mantle away from the centre front. The two wings lift
        # over the bust and fall to a gold-edged point at the back.
        def cape(hem):
            rings=[]
            for level in ([0,4,12,13] if hem else [6,17,32,46,58]):
                ring=[]
                for j in range(64):
                    a=j*pi/32
                    edges=max(0.,-sin(a))**5
                    point=max(0.,sin(a))**7
                    opening=edges*(1-level/61)
                    radius=1.025 if hem else 1.
                    x=radius*(86-58*(level/60)**1.65)*cos(a)
                    y=radius*(49-21*(level/60)**1.7+11*opening)*sin(a)
                    z=224+level+41*opening-23*point*(1-level/61)
                    ring.append((x,y,z))
                rings.append(ring)
            m.solid(rings,h,GOLD if hem else SEA)
        cape(False)
        cape(True)
        for s in (-1,1):
            m.sweep(h,"409e9c",[(s*5,51,222,3,2),(s*20,48,239,4,2),
                      (s*6,48,256,4,2),(0,46,257,2,2)],(0,1,0))
            m.sweep(h,DARK,[(s*23,49,226,3),(s*38,45,245,4),
                      (s*60,35,238,3),(s*76,25,240,2)],(0,1,0))
        m.loft(h,MILK,[(0,0,266,37,38),(0,0,278,48,42),(0,0,289,43,39),
                      (0,0,295,36,32)],.89)
        for s in (-1,1):
            m.sweep(h,MILK,[(s*2,-41,266,7,6),(s*18,-38,272,11,8),
                            (s*33,-25,281,11,9),(s*38,2,289,7,7)])
            m.sweep(h,GOLD,[(s*6,-61,266,4,3),(s*26,-55,252,6,4),
                             (s*51,-41,237,6,4),(s*74,-28,230,5,4)])
        m.sweep(h,"854025",[(34,13,279,6,4),(24,34,271,8,4),(0,49,241,8,4),(-14,48,224,8,4),(-28,37,209,8,4),(-42,18,193,8,4)])
        m.oval(h,BUCKLE,(17,-57,263),(19,10,18))
        m.oval(h,GOLD,(17,-64,263),(15,8,15))
        m.oval(h,SUN,(15,-70,267),(7,4,7))
        # Two travelling folds use the same animated chains as the scarf.
        for k,(key,n) in enumerate([("Scarf",6),("Fold",4)]):
            def silk(x,y,z):
                q=mix(262-z,0,75+9*k)*(n-1)
                return {key+str(index):max(0.,1-abs(q-index)) for index in range(n)}
            side=1-2*k
            path=[(side*27,26,262,11,7),(side*35,42,243,23,7),
                  (side*32,53,224,24,7),(side*23,68,197-7*k,17,6),
                  (side*13,81,178-7*k,2,2)]
            m.sweep(silk,SEA,path,(0,1,0),e=.76)
            m.sweep(silk,"53b8a8",[(x,y+6,z,r*.27,3) for x,y,z,r,d in path],(0,1,0))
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
