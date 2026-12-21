"""Build the eight Bellhollow skins on the original Humanoid rig in Blender 4.5.
Run in background with Kestrel.blend open and an absolute output folder after --.
"""
import math
import sys
from functools import lru_cache
from pathlib import Path

import bpy
from mathutils import Vector, Euler, Matrix

OUT = Path(sys.argv[sys.argv.index("--") + 1])
OUT.mkdir(parents=True, exist_ok=True)
BASE = bpy.data.objects["Humanoid"]
assert len(BASE.data.bones) == 36
NAMES = ["Kestrel", "Wren", "Nell", "Tavi", "Ada", "Ivo", "Rue", "Garran"]
BLUE, TEAL, MINT = "203954", "19616b", "378b8b"
GOLD, CREAM, WHITE = "f9b448", "ffdaa0", "fff0cc"
INK, SHOE, STRAP, TAN = "281630", "542532", "85402a", "bc6231"
RED, PLUM, VIOLET = "e83535", "752952", "553964"
# Hair shadow, main colour, sunlit locks, skin, coat, sleeve, trousers, build.
LOOKS = [
    ("452137","8b362a","c05c32","ee945e",TEAL,TEAL,"e6b678",1.0),
    ("702335","b84626","ea7030","ffad79","185366",CREAM,"43263c",.93),
    ("9a4f20","e49228","ffd463","db8551","805934","5e7733","573d34",1.04),
    ("502034","853333","c55130","bb6944","245185",CREAM,"644038",.91),
    ("311a31","4f2b41","764357","f3a370",PLUM,WHITE,PLUM,1.22),
    ("20192c","302034","4b3641","a95b39","413044","ffdcaa","514155",1.30),
    ("201632","382238","543449","f79a6b",VIOLET,CREAM,"443457",.94),
    ("69565b","b39883","dbbc98","de8557","2d4180","efe0c0","453845",1.1)
]
TAU = math.tau
sin, cos = math.sin, math.cos


@lru_cache(None)
def pigment(hexcode):
    c = [n / 255 for n in bytes.fromhex(hexcode)]
    return tuple(n/12.92 if n < .04045 else ((n+.055)/1.055)**2.4 for n in c) + (1,)


def vertex_material():
    mat = bpy.data.materials.new("Bellhollow • painted linen")
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .92
    shader.inputs["Specular IOR Level"].default_value = .12
    colors = mat.node_tree.nodes.new("ShaderNodeVertexColor")
    colors.layer_name = "Palette"
    mat.node_tree.links.new(colors.outputs[0], shader.inputs["Base Color"])
    return mat


PAINT = vertex_material()


class Skin:
    """One named editable mesh per costume group. Rings can span joints."""
    def __init__(self, arm):
        self.arm = arm
        self.vertices, self.faces, self.colors, self.weights = [], [], [], {}

    def ring(self, verts, col, bones):
        start = len(self.vertices)
        self.vertices.extend(verts)
        self.colors.extend([pigment(col)]*len(verts))
        if isinstance(bones, str):
            bones = {bones: 1.0}
        for offset,vertex in enumerate(verts):
            influences = bones(*vertex) if callable(bones) else bones
            for bone, weight in influences.items():
                assert bone in self.arm.data.bones
                if weight > 0:
                    self.weights.setdefault((bone, weight), []).append(start+offset)
        return start

    def close(self, rings, n):
        self.faces.append(tuple(range(rings[0]+n-1, rings[0]-1, -1)))
        for a,b in zip(rings, rings[1:]):
            for i in range(n):
                j = (i+1)%n
                self.faces.append((a+i, a+j, b+j, b+i))
        self.faces.append(tuple(range(rings[-1], rings[-1]+n)))

    def loft(self, bone, col, rows, n=16):
        rings = []
        for row in rows:
            z,w,d,x,y = row[:5]
            pts = [(x+w*cos(i*TAU/n), y+d*sin(i*TAU/n), z) for i in range(n)]
            rings.append(self.ring(pts, row[5] if len(row)>5 else col, row[6] if len(row)>6 else bone))
        self.close(rings,n)

    def oval(self, bone, col, centre, size, n=12):
        x,y,z = centre
        w,d,h = size
        self.loft(bone,col,[(z+h*sin(t),w*cos(t),d*cos(t),x,y)
                           for t in (-1.42,-1.05,-.58,0,.58,1.05,1.42)],n)

    def block(self,bone,col,c,size):
        x,y,z=c
        w,d,h=[v*.5 for v in size]
        rings=[self.ring([(x+a*w,y+b*d,z+k*h) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]],col,bone)
               for k in [-1,1]]
        self.close(rings,4)

    def tube(self,bone,col,path,n=9):
        # Parallel transport the radial axis along the strand to avoid twisting.
        points = [Vector(p[:3]) for p in path]
        rings = []
        u = None
        for i,(p,values) in enumerate(zip(points,path)):
            direction = (points[min(i+1,len(path)-1)]-points[max(0,i-1)]).normalized()
            if u is None:
                u = direction.orthogonal().normalized()
            u = (u-direction*direction.dot(u)).normalized()
            v = direction.cross(u)
            verts=[p+(cos(TAU*j/n)*u+sin(TAU*j/n)*v)*values[3] for j in range(n)]
            rings.append(self.ring(verts,values[4] if len(values)>4 else col,
                                   values[5] if len(values)>5 else bone))
        self.close(rings,n)

    def finish(self,name):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.vertices,[],self.faces)
        mesh.update()
        assert not mesh.validate(), name
        colors = mesh.color_attributes.new(name="Palette", type="FLOAT_COLOR", domain="POINT")
        colors.data.foreach_set("color", [c for p in self.colors for c in p])
        mesh.color_attributes.active_color = colors
        mesh.materials.append(PAINT)
        ob = bpy.data.objects.new(name,mesh)
        bpy.context.scene.collection.objects.link(ob)
        ob.parent = self.arm
        for (bone,weight),indices in self.weights.items():
            vg = ob.vertex_groups.get(bone) or ob.vertex_groups.new(name=bone)
            vg.add(indices,weight,"REPLACE")
        ob.modifiers.new("Shared motion", "ARMATURE").object = self.arm
        return ob


def boots(arm,i):
    m = Skin(arm)
    pants = LOOKS[i][6]
    for s,side in ((1,".L"),(-1,".R")):
        x = .106*s
        thigh,shin,foot = "UpperLeg"+side,"LowerLeg"+side,"Foot"+side
        m.loft(shin,pants,[(.195,.067,.064,x,0),(.285,.079,.085,x,0),
             (.376,.089,.093,x,0,pants,{thigh:.54,shin:.46}),(.47,.104,.111,x,0,pants,thigh),
             (.655,.095,.11,x,0,pants,thigh)],12)
        leather = TAN if i==3 else STRAP
        m.loft(shin,leather,[(.075,.082,.09,x,.006,SHOE),(.202,.081,.08,x,.006),
             (.24,.097,.095,x,0,TAN),(.302,.10,.099,x,0,TAN),(.31,.091,.093,x,0,SHOE)],12)
        m.loft(foot,leather,[(.002,.087,.143,x,-.067,INK),(.035,.095,.15,x,-.067,SHOE),
             (.085,.092,.151,x,-.067),(.123,.079,.12,x,-.038),(.149,.072,.076,x,-.001)],12)
        m.block(foot,TAN,(x,-.126,.119),(.145,.032,.03))
    return m.finish(NAMES[i]+" • Boots and gaiters")


def drape(x,y,z):
    # Bind the waist to the pelvis and let the lower pleats follow each
    # thigh. Blend across the centre seam, including the apron and patches.
    thigh=min(.84,max(0.,(.66-z)*3.5))
    left=max(0.,min(1.,.5+4.3*x))
    return {"Hips":1-thigh,"UpperLeg.L":left*thigh,"UpperLeg.R":(1-left)*thigh}


def clothes(arm,i):
    m = Skin(arm)
    _,_,_,skin,coat,sleeve,_,size = LOOKS[i]
    w = .206*size
    hip,chest="Hips","Chest"
    m.loft(hip,coat,[(.525,w*1.15,.163,0,0),(.595,w*1.08,.155,0,0),
        (.735,w*.91,.15,0,0,coat,"Spine"),(.91,w*1.09,.172,0,0,coat,chest),
        (1.015,w,.14,0,0,coat,chest),(1.064,.09,.081,0,0,skin,"Neck")])
    m.loft(hip,SHOE,[(.655,w*1.04,.171,0,0),(.718,w,.165,0,0,STRAP)])
    m.block(hip,GOLD,(0,-.168,.69),(.096,.03,.075))
    m.block(hip,SHOE,(0,-.188,.69),(.055,.018,.04))
    if i in [0,1,7]:
        m.tube(chest,STRAP,[(-w*.75,-.096,.69,.033),(-.07,-.167,.78,.034),
            (.074,-.171,.928,.034),(.17,-.082,1.02,.036)])
        m.block(chest,GOLD,(.079,-.206,.933),(.056,.018,.05))
    if i in [0,1,2,7]:
        a = -w
        m.block(hip,STRAP,(a,-.145,.602),(.163,.102,.166))
        m.block(hip,TAN,(a,-.201,.637),(.177,.03,.084))
        m.oval(hip,GOLD,(a,-.224,.615),(.021,.012,.021),8)
    if i in [1,2,4,6,7]:
        end = [.4,.42,.29,.4,.245,.4,.33,.43][i]
        broad = .278 if i in [1,7] else .372
        skirt = {1:TEAL,2:"a56032",4:PLUM,6:VIOLET,7:"34498c"}[i]
        trim = {1:GOLD,2:SHOE,4:"562143",6:"925385",7:GOLD}[i]
        m.loft(drape,skirt,[(end,broad,.265,0,0,trim),(end+.031,broad,.265,0,0,trim),
            (end+.038,broad,.264,0,0),(.61,w*1.15,.179,0,0),(.675,w,.158,0,0)])
        if i in [2,4]:
            m.loft(drape,CREAM,[(end+.046,.20,.037,0,-.236),
                (end+.069,.21,.037,0,-.232,WHITE),(.64,.134,.026,0,-.17,WHITE)])
        if i==6:
            for j,c in enumerate(["804565","a87178","485785","72567d"]):
                x=(j-1.5)*.127
                m.block(drape,c,(x,-.253+x*x,.414),(.117,.026,.086))
    if i in [1,2,7]:
        color = {1:MINT,2:"b67730",7:"3958a8"}[i]
        m.loft(chest,color,[(.852,.335,.229,0,0,GOLD),(.88,.335,.23,0,0,GOLD),
            (.885,.332,.23,0,0),(.992,.27,.19,0,0),(1.057,.115,.124,0,0)])
        m.oval(chest,GOLD,(0,-.203,.96),(.048,.027,.048))
    neck = [RED,WHITE,"c18440",CREAM,CREAM,CREAM,RED,"394484"][i]
    m.oval(chest,neck,(0,0,1.031),(.24,.19,.092))
    if i in [0,6]:
        # Thin twin ribbons, including the shared ring where two bones meet.
        for part,number,step,side in (("Scarf",6,.103,-1),("Fold",4,.097,1)):
            sections=[]
            for k in range(number+1):
                y=.164+k*step
                x=-.094+side*k*.021
                z=1.038-.017*k+side*.035
                half=.049+.008*k
                if k==number:
                    half*=.67
                weights={part+str(min(k,number-1)):1.}
                if 0<k<number:
                    weights={part+str(k-1):.5,part+str(k):.5}
                sections.append(m.ring([(x+(.015*cos(TAU*j/8)),y,z-half*sin(TAU*j/8))
                    for j in range(8)],RED if k<number else "bc273d",weights))
            m.close(sections,8)
    if i==0:
        for side in [-1,1]:
            m.tube(chest,GOLD,[(side*.038,-.173,.722,.008),(side*.056,-.175,.805,.009),
                (side*.055,-.175,.932,.01),(side*.12,-.149,.996,.012)])
        m.loft(hip,BLUE,[(.506,.241,.166,0,0,GOLD),(.521,.242,.166,0,0,GOLD),
            (.529,.24,.166,0,0,TEAL),(.551,.237,.164,0,0,TEAL)])
    if i in [1,7]:
        for s in [-1,1]:
            for j in range(3):
                x=s*(.12+j*.059)
                y=-.226+.99*x*x
                m.tube(chest,GOLD,[(x-s*.018,y-.005,.914,.006),(x,y,.896,.009),
                    (x+s*.016,y+.013,.92,.005)])
            m.oval(chest,GOLD,(s*.047,-.207,.965),(.035,.02,.035))
    if i in [3,4,5,6]:
        for s in [-1,1]:
            m.tube(chest,CREAM,[(s*.16,-.128,1.012,.047),(s*.096,-.166,.965,.05),
                (s*.043,-.184,.892 if i in [3,5] else .938,.012)])
        for j in range(3):
            m.oval(chest,GOLD if i!=4 else TAN,(0,-.175,.77+.059*j),(.019,.013,.018),8)
    if i in [4,6]:
        for j in range(2):
            x=.228+.06*j
            m.tube(hip,GOLD,[(x+.04*cos(k*TAU/16),-.211,.64+.044*sin(k*TAU/16),.012)
                for k in range(17)])
            m.tube(hip,GOLD,[(x,-.211,.6,.013),(x-.007,-.24,.488+.048*j,.011),
                (x+.028,-.24,.49+.048*j,.011)])
    if i==5:
        for k in range(5):
            m.block(hip,CREAM if k%2 else RED,(-.19-.033*k,-.13,.68-.042*k),(.125,.095,.048))
    for s,side in ((1,".L"),(-1,".R")):
        a,b,c = "UpperArm"+side,"LowerArm"+side,"Hand"+side
        r=.091*size
        m.tube(a,sleeve,[(.20*s,0,.993,r*.74),(.246*s,0,.94,r*1.12),(.29*s,0,.835,r)])
        m.oval(a,GOLD if i==0 else CREAM,(.299*s,0,.83),(r*1.1,r*1.08,.067))
        m.tube(b,skin,[(.307*s,0,.81,r*.87),(.334*s,-.006,.75,r*.83),(.382*s,-.017,.61,r*.6)])
        if i in [0,7]:
            m.tube(b,STRAP,[(.34*s,-.007,.761,.082),(.366*s,-.012,.70,.08),(.39*s,-.018,.616,.069,SHOE)])
        m.oval(c,skin,(.394*s,-.025,.559),(.074,.071,.087))
        m.oval(c,skin,(.363*s,-.077,.58),(.038,.031,.037),8)
    return m.finish(NAMES[i]+" • Tailoring")

def portrait(arm,i):
    m=Skin(arm)
    dark,hair,lit,skin=LOOKS[i][:4]
    bone="Head"
    # Taper the cheeks into the chin. Eyes and brows sit just above this arc.
    m.loft(bone,skin,[(1.055,.088,.107,0,-.055),(1.105,.181,.175,0,-.044),
        (1.195,.266,.229,0,-.03),(1.30,.281,.252,0,-.012),
        (1.43,.265,.25,0,.003),(1.56,.176,.157,0,0)],24)
    for side in [-1,1]:
        x=.114*side
        m.oval(bone,skin,(side*.266,0,1.218),(.058,.045,.078))
        m.oval(bone,"c16c4b",(side*.271,-.038,1.22),(.03,.014,.039),8)
        if i in [1,4,6]:
            m.oval(bone,GOLD,(side*.28,-.025,1.151),(.021,.02,.034),8)
        if i==2 and side==-1:
            m.tube(bone,dark,[(x-.05,-.221,1.229,.009),(x,-.251,1.252,.014),(x+.049,-.253,1.231,.009)])
        elif i==5:
            m.tube(bone,INK,[(x-.05,-.239,1.256,.013),(x,-.25,1.275,.016),(x+.05,-.23,1.256,.014)])
        else:
            m.oval(bone,INK,(x,-.243,1.241),(.032,.023,.059))
            m.oval(bone,WHITE,(x-.007,-.265,1.269),(.011,.008,.013),8)
            if i in [1,4,6]:
                m.tube(bone,INK,[(x,-.258,1.282,.012),(x+side*.049,-.226,1.299,.005)])
            m.tube(bone,dark,[(side*.063,-.266,1.322-(.022 if i==7 else 0),.013),
                (side*.124,-.249,1.34,.017),(side*.177,-.211,1.33,.008)])
        if i in [0,1,2]:
            for k in range(3 if i==0 else 0):
                m.oval(bone,"ca6843",(side*(.137+k*.018),-.231+k*.012,1.19+(k%2)*.013),
                       (.007,.008,.007),6)
    m.oval(bone,skin,(0,-.251,1.191),(.034,.034,.027))
    mouth="873634"
    m.tube(bone,mouth,[(-.06,-.235,1.15,.007),(0,-.242,1.14,.009),
                        (.055,-.235,1.144 if i in [3,7] else 1.159,.006)])
    if i==5:
        m.oval(bone,dark,(0,-.06,1.121),(.241,.217,.145),16)
        m.loft(bone,WHITE,[(1.101,.044,.012,0,-.279),(1.115,.083,.013,0,-.277),
            (1.15,.117,.012,0,-.275),(1.153,.064,.009,0,-.276)])
        m.oval(bone,skin,(0,-.266,1.197),(.05,.04,.039))
    if i==3:
        m.oval(bone,INK,(0,-.241,1.148),(.028,.012,.034))
    if i==7:
        for side in [-1,1]:
            m.tube(bone,lit,[(0,-.273,1.17,.03),(.066*side,-.268,1.165,.043),
                (.124*side,-.233,1.132,.025),(.169*side,-.196,1.139,.004)])
    return m.finish(NAMES[i]+" • Face")


def hair_and_hats(arm,i):
    m=Skin(arm)
    dark,hair,lit=LOOKS[i][:3]
    h="Head"
    if i in [5,7]:
        m.oval(h,dark,(0,.047,1.306),(.287,.226,.144),16)
    else:
        m.oval(h,dark,(0,.058,1.362),(.303,.264,.283),16)
        m.oval(h,hair,(0,0,1.467),(.311,.283,.206),16)
    for s in [-1,1]:
        m.tube(h,dark,[(.19*s,-.067,1.382,.053),(.24*s,-.119,1.331,.049),
            (.238*s,-.123,1.232,.014)])
    if i in [0,1,2,4,6]:
        # Locks fan across the brow in layered ribbons, with a crest that uses
        # the bounce channel rather than following the rigid skull.
        for j in range(4 if i in [0,1] else 3):
            x=.18-j*.079
            z=1.58-j*.024
            a=-.145-j*.037
            m.tube("Crest" if j==0 else h,hair,[(x,a,z,.102),(x-.085,a-.049,z+.012,.093),
                (x-.205,a-.058,z-.076,.072,lit if j%2==0 else hair),
                (x-.281,a-.034,z-.113,.04),(x-.365,a+.026,z-.085,.006)])
        m.tube(h,hair,[(.103,-.128,1.552,.114),(.245,-.17,1.482,.081,lit),
            (.29,-.176,1.402,.044),(.32,-.145,1.384,.006)])
        for s in [-1,1]:
            for k in range(3):
                m.tube(h,hair if k==2 else dark,[(.211*s,.082,1.376+k*.061,.106),
                    (.294*s,.091,1.333+k*.082,.068),(.379*s,.119,1.39+k*.083,.003)])
    if i==0:
        for s in [-1,1]:
            m.tube("Crest",hair,[(0,0,1.567,.11),(.094*s,-.014,1.671,.067),
                (.182*s,-.005,1.738,.032,lit),(.227*s,-.023,1.709,.004)])
    if i==3:
        # A vertical cowlick, flared sides and loose fringe for the stable hand.
        for j in range(6):
            s=(-1)**j
            x=s*(.024+.061*(j//2))
            m.tube("Crest",hair,[(x,-.047,1.548,.104),(x+s*.05,-.063,1.661,.096,lit),
                (x+s*.074,-.055,1.75-.041*j,.04),(x+s*.055,-.04,1.86-.046*j,.003)])
            m.tube(h,hair,[(x,-.156,1.565,.083),(x+s*.054,-.253,1.46,.067,lit),
                (x+s*.034,-.264,1.356-.037*sin(j),.006)])
        for s in [-1,1]:
            m.tube(h,hair,[(s*.234,.071,1.459,.102),(s*.321,.114,1.425,.065),
                (s*.421,.115,1.51,.003)])
    if i==1:
        m.oval(h,hair,(.233,.144,1.594),(.207,.21,.188))
        for j in range(7):
            m.oval(h if j<2 else "Crest",lit if j%2 else hair,
                (.35+.023*j+.038*sin(j*2.56),.182+.029*j,1.5-j*.103),
                (.106-.005*j,.103-.004*j,.105-.003*j))
        m.oval("Crest",WHITE,(.493,.382,.886),(.077,.077,.033))
        m.tube("Crest",hair,[(.493,.382,.88,.063),(.507,.407,.798,.072),(.461,.46,.71,.005)])
        for a in range(5):
            m.oval(h,WHITE,(.264+.076*cos(TAU*a/5),-.24,1.521+.074*sin(TAU*a/5)),(.061,.037,.062),10)
        m.oval(h,GOLD,(.264,-.28,1.521),(.043,.025,.043))
        for j in range(2):
            m.tube(h,CREAM,[(.296,-.218,1.505,.037),(.376,-.052,1.47,.035),
                (.386+j*.05,.075,1.31+j*.082,.025)])
    if i==2:
        for s in [-1,1]:
            for j in range(6):
                m.oval(h,hair if j%2 else lit,(s*(.265+.024*cos(j*3)),-.144-j*.018,1.284-j*.077),
                    (.069,.068,.073),10)
            m.oval(h,STRAP,(s*.254,-.23,.87),(.048,.043,.031))
    if i in [1,2,4,6]:
        for s in [-1,1]:
            m.tube(h,hair,[(s*.207,-.116,1.487,.076),(s*.295,-.147,1.414,.043,lit),
                (s*.335,-.123,1.312,.031),(s*.39,-.107,1.334,.003)])
    if i==4:
        m.oval(h,dark,(-.11,.16,1.61),(.25,.201,.217),16)
        m.tube(h,GOLD,[(-.338,.009,1.649,.027),(.11,.01,1.615,.015)])
        m.oval(h,GOLD,(-.358,.004,1.65),(.048,.042,.045))
    if i==5:
        m.loft(h,"3457ac",[(1.368,.316,.306,0,.003),(1.49,.333,.29,0,.013),
            (1.631,.269,.282,-.04,.04),(1.694,.114,.119,-.112,.081)],20)
        m.loft(h,"4673c2",[(1.35,.329,.306,0,.002),(1.44,.344,.312,0,.005)],24)
        for j in range(12):
            a=j*math.pi/12
            m.tube(h,"294c93",[(.33*cos(a),-.306*sin(a),1.354,.009),
                (.344*cos(a),-.312*sin(a),1.44,.009)])
    if i==6:
        m.oval(h,PLUM,(0,.129,1.421),(.387,.326,.34),16)
        m.tube(h,"963758",[(0,.23,1.549,.16),(-.25,.29,1.507,.122),(-.375,.328,1.37,.022)])
        for j in range(13):
            a=math.pi*j/12
            m.oval(h,dark,(.28*cos(a),-.125,1.291+.302*sin(a)),(.069,.081,.067),10)
            m.oval(h,PLUM,(.349*cos(a),-.062,1.30+.352*sin(a)),(.059,.085,.078),10)
    if i==7:
        m.loft(h,"71728a",[(1.327,.413,.354,0,0,"484052"),(1.36,.408,.351,0,0,"c7aaa0"),
            (1.435,.308,.285,0,0),(1.57,.26,.261,0,0),(1.665,.134,.14,0,0,"b2a2a1"),
            (1.69,.035,.03,0,0)],24)
        m.loft(h,"42445b",[(1.428,.314,.293,0,0),(1.47,.307,.286,0,0)])
        for j in range(-2,3):
            a=j*.46
            m.oval(h,GOLD,(.308*sin(a),-.292*cos(a),1.448),(.018,.018,.018),8)
    return m.finish(NAMES[i]+" • Hair and headwear")

def tools(arm,i):
    m=Skin(arm)
    if i==2:
        for x,y,z in [(-.39,-.077,.608),(-.433,-.079,.596),(-.409,-.083,.584)]:
            m.oval("Hand.R",GOLD,(x,y,z),(.017,.017,.024),8)
    elif i==3:
        m.oval("Hand.L",STRAP,(.421,-.047,.491),(.058,.118,.085))
        for j in range(6):
            m.block("Hand.L",CREAM,(.477,-.122+.03*j,.481),(.081,.026,.095))
    elif i==4:
        m.loft("Hand.L",STRAP,[(.612,.205,.205,.45,-.122),(.636,.215,.215,.45,-.122)])
        m.loft("Hand.L",WHITE,[(.632,.073,.073,.45,-.122),(.736,.134,.134,.45,-.122)])
        m.oval("Hand.L","db7226",(.45,-.122,.739),(.118,.118,.008))
    elif i==5:
        for k in range(2):
            m.tube("Hand.R",GOLD if k==0 else TAN,
                [(-.40+.098*cos(j*TAU/20),-.095-.035*k,.387+.186*sin(j*TAU/20),.023)
                 for j in range(21)])
    elif i==6:
        m.block("Hand.L",TEAL,(.422,-.084,.383),(.23,.052,.35))
        for j in [-1,1]:
            m.tube("Hand.L",GOLD,[(.416,-.121,.404,.024),(.434+j*.05,-.121,.45,.018),
                                (.426+j*.071,-.121,.49,.003)])
    elif i==7:
        m.block("Hand.L",SHOE,(.439,-.054,.583),(.175,.169,.281))
        m.block("Hand.L",CREAM,(.439,-.143,.583),(.137,.017,.226))
        m.block("Hand.L",TAN,(.439,-.154,.583),(.171,.021,.048))
        m.tube("Hand.R",GOLD,[(-.413,-.086,.552,.021),(-.555,-.086,.552,.022)])
        for z in [.529,.574]:
            m.oval("Hand.R",GOLD,(-.556,-.09,z),(.03,.024,.029))
    if m.vertices:
        return m.finish(NAMES[i]+" • Work tools")


def idle(arm,i):
    act=bpy.data.actions.new(NAMES[i]+"_Idle")
    arm.animation_data_create()
    arm.animation_data.action=act
    for frame in range(1,62,5):
        t=(frame-1)*TAU/60
        phase=sin(t)
        poses={"Chest":(.02*phase,0,0),"Head":(.025*phase,.046*sin(t+.8),.015*phase),
               "Crest":(.043*sin(t-.55),0,0),"LowerArm.L":(-.22+.055*phase,0,0),
               "LowerArm.R":(-.16-.036*phase,0,0)}
        if i==4:
            poses["UpperArm.L"]=(-.32,0,0)
            poses["LowerArm.L"]=(-1.01+.026*phase,0,0)
            poses["Hand.L"]=(1.33-.026*phase,0,0)
        if i in [2,3,5,6,7]:
            poses["LowerArm.R"]=(-.53-.1*phase,0,.18)
        if i==2:
            poses["LowerArm.R"]=(-1.55+.1*phase,.04,.12)
            poses["UpperArm.R"]=(-.47,0,-.28)
            poses["Head"]=(.06,.19,.1)
        if i==3:
            poses["Head"]=(-.175+.06*phase,-.24,-.06)
            poses["LowerArm.L"]=(-.38,0,-.44)
        if i==5:
            poses["LowerArm.R"]=(-1.11+.09*phase,0,.48)
            poses["LowerArm.L"]=(-.83,0,-.48)
        if i==6:
            poses["LowerArm.L"]=(-1.06+.07*phase,.08,.16)
        if i in [0,6]:
            for stem,n in (("Scarf",6),("Fold",4)):
                for k in range(n):
                    poses[stem+str(k)]=(-.69 if k==0 else .048*sin(t-.53*k),0,
                        .52 if k==0 else .062*sin(t-.6*k))
        for key,angles in poses.items():
            b=arm.pose.bones[key]
            b.rotation_mode="QUATERNION"
            b.rotation_quaternion=Euler(angles,"XYZ").to_quaternion()
            b.keyframe_insert(data_path="rotation_quaternion", frame=frame, group=key)
    return act


def carry_bowl(arm):
    # Forearm and wrist hold the tray level through the same locomotion
    # actions. Constrain only this armature and bake the result into glTF.
    for key,angle in (("UpperArm.L",-.32),("LowerArm.L",-1.01),("Hand.L",1.33)):
        limit=arm.pose.bones[key].constraints.new("LIMIT_ROTATION")
        limit.name="Serve porridge"
        limit.owner_space="LOCAL"
        for axis in "xyz":
            target=angle if axis=="x" else 0.
            setattr(limit,"use_limit_"+axis,True)
            setattr(limit,"min_"+axis,target)
            setattr(limit,"max_"+axis,target)


def build():
    for obj in list(bpy.context.scene.objects):
        if obj!=BASE:
            bpy.data.objects.remove(obj,do_unlink=True)
    # Export in isolation so other people's idle clips cannot leak into a skin.
    actors=[]
    for i,name in enumerate(NAMES):
        arm=BASE.copy()
        arm.data=BASE.data.copy()
        arm.animation_data_clear()
        arm.name=name+" • Humanoid"
        arm.data.name=name+" • 36 joints"
        bpy.context.scene.collection.objects.link(arm)
        for b in arm.pose.bones:
            b.matrix_basis=Matrix.Identity(4)
        parts=[boots(arm,i),clothes(arm,i),portrait(arm,i),hair_and_hats(arm,i),tools(arm,i)]
        if i==4:
            carry_bowl(arm)
        act=idle(arm,i)
        bpy.context.scene.frame_set(1)
        bpy.ops.object.select_all(action="DESELECT")
        for ob in [arm]+parts:
            if ob: ob.select_set(True)
        bpy.context.view_layer.objects.active=arm
        bpy.ops.export_scene.gltf(filepath=str(OUT/(name.lower()+".glb")),export_format="GLB",
            use_selection=True,export_animation_mode="ACTIONS",export_animations=True,
            export_skins=True,export_force_sampling=True,export_yup=True,export_apply=False)
        actors.append(arm)
        arm.animation_data_clear()
        bpy.data.actions.remove(act)
    bpy.data.objects.remove(BASE,do_unlink=True)
    for i,arm in enumerate(actors):
        idle(arm,i)
        # Matching the shared actions' slot lets the Action Editor bind a
        # different clip without asking for a new slot on each armature.
        arm.animation_data.action_slot.name_display="Humanoid"
        arm.location.x=(i-3.5)*1.36
        arm.show_in_front=True
        arm.data.display_type="STICK"
    bpy.context.scene.frame_set(1)
    bpy.ops.object.select_all(action="DESELECT")
    actors[0].select_set(True)
    bpy.context.view_layer.objects.active=actors[0]
    bpy.context.scene.frame_start=1
    bpy.context.scene.frame_end=60
    bpy.context.scene.render.fps=30
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active
                space.shading.type='SOLID'
                space.shading.color_type='VERTEX'
                space.overlay.show_overlays=False
                view=space.region_3d
                view.view_rotation=Euler((math.radians(83),0,0),'XYZ').to_quaternion()
                view.view_location=(0,0,.83)
                view.view_distance=10
                view.view_perspective='ORTHO'
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT/"Bellhollow.blend"),compress=True)


if __name__=="__main__":
    build()
