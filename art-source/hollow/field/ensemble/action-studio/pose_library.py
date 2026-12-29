"""Blender 4.5. Create the two-lead motion library and project its bone guides.
blender -b Humanoid.blend --python pose_library.py -- Bellhollow.blend OUTPUT
For a hand-edited studio file use -- OUTPUT instead (projection only).
"""
from math import sin, cos, pi, tau, radians
from pathlib import Path
import sys
import json
import bpy
from mathutils import Vector, Matrix, Euler

ARGS = sys.argv[sys.argv.index('--') + 1:]
OUT = Path(ARGS[-1])
OUT.mkdir(parents=True, exist_ok=True)
SCENE = bpy.context.scene
NAMES = ['Sneak', 'Write', 'ManaControl', 'Glyphs', 'Evocation', 'Life',
         'Magitek', 'ManaFusion', 'Transmutation']
SIDES = [(1, '.L'), (-1, '.R')]
SAMPLES = 16
V = Vector


def ease(x):
    x = max(0., min(1., x))
    return x*x*(3-2*x)


def elbow(origin, target, pole, l1, l2):
    # Two-link IK with a pole in character space. Stop short of a
    # straight limb to avoid flipping through the singularity.
    delta = V(target)-origin
    reach = min(l1+l2-.01, max(abs(l1-l2)+.01, delta.length))
    axis = delta.normalized()
    normal = (pole-axis*pole.dot(axis)).normalized()
    u = (l1*l1 + reach*reach - l2*l2)/(2*reach)
    return origin+u*axis+(l1*l1-u*u)**.5*normal, origin+axis*reach


def pose(arm, name, frame):
    bones = arm.pose.bones
    for b in bones:
        b.matrix_basis = Matrix.Identity(4)
    # Work in 32-unit sprite coordinates, then key local rotations.
    # Set in parent order so each segment inherits its parent's roll.
    cache = {}

    def joint(key, end=None, tilt=None, shift=None):
        b = bones[key]
        parent = b.parent
        rest = b.bone.matrix_local
        world = cache[parent.name] @ parent.bone.matrix_local.inverted() @ rest if parent else rest.copy()
        if shift is not None:
            world.translation += V(shift)/32
            b.location = (rest.to_3x3().inverted() @ V(shift))/32
        R = world.to_3x3()
        if end is not None:
            v = R.inverted() @ (V(end)-world.translation*32)
            q = V((0,1,0)).rotation_difference(v.normalized())
        else:
            q = Euler(tilt or (0,0,0)).to_quaternion()
        b.rotation_mode = 'QUATERNION'
        b.rotation_quaternion = q
        cache[key] = world @ q.to_matrix().to_4x4()
        return world.translation*32 + cache[key].to_3x3().col[1]*b.length*32

    def start(key):
        b=bones[key]
        return (cache[b.parent.name] @ b.parent.bone.matrix_local.inverted() @ b.bone.matrix_local).translation*32

    def pair(prefix, side, target, pole):
        upper, lower = 'Upper'+prefix+side, 'Lower'+prefix+side
        a = start(upper)
        bend, wrist = elbow(a, target, V(pole), bones[upper].length*32, bones[lower].length*32)
        joint(upper,bend)
        return joint(lower,wrist)

    t = (frame % SAMPLES)/SAMPLES
    p = tau*t
    breath, wave = sin(p), cos(p)
    sneak, sit = name=='Sneak', name=='ManaControl'
    throw = name=='Evocation'
    charge = ease(t/.33) - ease((t-.34)/.15) if throw else 0.
    strike = ease((t-.32)/.14) - ease((t-.60)/.30) if throw else 0.
    lean = {'Sneak':.53, 'Write':.19, 'Glyphs':.10, 'Magitek':.14}.get(name,.02)
    lean += .18*strike-.15*charge
    z = -6.0-.80*cos(2*p) if sneak else (-12.6 if sit else -1.35)
    z += .65*breath if not sneak else 0
    joint('Root',shift=(.85*breath if sneak else 0,0,z))
    joint('Hips')
    joint('Spine',tilt=(lean*.73,0,.07*breath if sneak else 0))
    joint('Chest',tilt=(lean*.27,0,-.26*strike+.22*charge))
    joint('Neck',tilt=(.19 if name=='Write' else -.6*lean,0,0))
    joint('Head',tilt=(.04*breath,0,.14*wave if name=='Glyphs' else 0))
    joint('Crest',tilt=(.10*sin(p-.7),.04*wave,.085*breath))
    for s,side in SIDES:
        joint('Shoulder'+side)
        shoulder = start('UpperArm'+side)
        if sneak:
            hand = (s*3, -4+s*8.5*wave, -7+3*s*wave)
        elif name=='Write':
            hand = (-s*3,-10,-5) if s==1 else (6+2.6*sin(2*p),-10,-4+1.2*cos(4*p))
        elif sit:
            hand = (-s*5.4,-8,-6+breath)
        elif name=='Glyphs':
            hand = (s*4,-4,-10) if s==1 else (5+5.8*sin(p),-10,1+5.4*cos(2*p))
        elif throw:
            hand = (s*5,-3+5*strike,-8) if s==1 else (3+3*strike,-6-7*strike+3*charge,-4+3*strike+4*charge)
        elif name=='Life':
            hand = (s*(9+1.6*breath),-4,-3+3*breath)
        elif name=='Magitek':
            hand = (s*-2,-9,-4+3.5*s*sin(2*p))
        elif name=='ManaFusion':
            hand = (s*(-2+4.2*wave),-9,-3+3.6*s*breath)
        else:
            hand = (s*(.5+2.5*breath),-9,-3+4*s*wave)
        wrist = pair('Arm',side,shoulder+V(hand),(s*.42,.68,-1))
        joint('Hand'+side, wrist+V((s*.6,-2.,-1.6 if sneak else .4)))
        foot = (s*3.5,0,3.5)
        if sneak:
            foot = (s*3.6,-s*8.1*wave,3.9+4.6*max(0.,-s*breath)**2)
        elif sit:
            foot = (-s*4,-8,3.8)
        elif throw:
            foot = (s*4.6,2*s,3.5)
        elif name=='Life':
            foot = (s*2.8,2*s,4.2+.7*s*wave)
        ankle = pair('Leg',side,foot,(s*1.8,-.42,0) if sit else (s*.07,-1,.04))
        joint('Foot'+side,ankle+V((0,-3.2,-2.9 if name=='Life' else -2.)))
        joint('Toes'+side)
    for prefix,count in [('Scarf',6),('Fold',4)]:
        for i in range(count):
            pitch = -.8 if i==0 else .092*sin(p-i*.79)
            joint(prefix+str(i),tilt=(pitch,0,.43 if i==0 else .054*cos(p-.6*i)))
    for b in bones:
        # Unwrap quaternion signs between adjacent samples in the action.
        if b.name in previous and b.rotation_quaternion.dot(previous[b.name]) < 0:
            b.rotation_quaternion.negate()
        previous[b.name] = b.rotation_quaternion.copy()
        b.keyframe_insert(data_path='rotation_quaternion',frame=frame,group=b.name)
    bones['Root'].keyframe_insert(data_path='location',frame=frame,group='Root')


def play(arm, action):
    arm.animation_data_create()
    arm.animation_data.action=action
    if action.slots:
        arm.animation_data.action_slot=action.slots[0]


def build():
    arm=bpy.data.objects['Humanoid']
    for a in bpy.data.actions:
        a.use_fake_user=True
    for name in NAMES:
        previous.clear()
        action=bpy.data.actions.new(name)
        action.use_fake_user=True
        play(arm,action)
        for frame in range(SAMPLES+1):
            pose(arm,name,frame)
        action.slots[0].name_display='Humanoid'
        for curve in action.layers[0].strips[0].channelbags[0].fcurves:
            for key in curve.keyframe_points:
                key.interpolation='LINEAR'
    # The visible meshes reference the same skeleton and actions. Bind
    # them to the two instances and remove the unused appended idle clips.
    with bpy.data.libraries.load(ARGS[0],link=False) as (src,dst):
        dst.objects=[key for key in src.objects if key.startswith(('Kestrel |','Wren |'))]
    for n,who in enumerate(('Kestrel','Wren')):
        instance=arm if n==0 else arm.copy()
        if n:
            SCENE.collection.objects.link(instance)
        instance.name=who+' motion'
        instance.location.x=1.0 if n else -1.0
        instance.show_in_front=False
        instance.data.display_type='STICK'
        instance.hide_set(True)
        play(instance,bpy.data.actions['Glyphs'])
        for ob in dst.objects:
            if ob.name.startswith(who+' |') and ob.type=='MESH':
                ob.parent=instance
                ob.modifiers[0].object=instance
                SCENE.collection.objects.link(ob)
        assert len(instance.children)==(11 if not n else 12)
    SCENE.render.fps=12
    SCENE.frame_start=0
    SCENE.frame_end=15
    SCENE.frame_set(0)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active
                space.overlay.show_overlays=False
                space.shading.type='SOLID'
                space.shading.color_type='VERTEX'
                view=space.region_3d
                view.view_rotation=Euler((radians(75),0,radians(15))).to_quaternion()
                view.view_location=(0,0,.8)
                view.view_distance=4.2
                view.view_perspective='ORTHO'
    bpy.data.orphans_purge(do_recursive=True)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'Action-Library.blend'),compress=True)


def project(arm):
    # Screen-space projections remain separate from the 2D paint.
    result={}
    for key in ['Walk','Run']+NAMES:
        action=bpy.data.actions[key]
        play(arm,action)
        count={'Walk':24,'Run':18}.get(key,SAMPLES)
        result[key]=[]
        assert tuple(action.frame_range)==(0.,float(count)), key
        for f in range(count+1):
            SCENE.frame_set(f)
            bones=arm.pose.bones
            points={'head':bones['Head'].head,'chest':bones['Chest'].head,
                    'hips':bones['Hips'].head,'crest':bones['Crest'].tail,
                    'tail':bones['Scarf5'].tail}
            for s,side in SIDES:
                for label,joint in [('shoulder','UpperArm'),('elbow','LowerArm'),('hand','Hand'),
                                    ('knee','LowerLeg'),('boot','Foot')]:
                    b=bones[joint+side]
                    points[label+side[-1]]=b.head.lerp(b.tail,.48) if label=='hand' else b.head
            projected=[]
            for h in range(8):
                def pixel(v):
                    x,y,z=v*32
                    theta=pi-h*pi/4
                    C,S=cos(theta),sin(theta)
                    # Keep the quill and casting hand on the near side,
                    # matching the mirrored hand-drawn field portraits.
                    if h>4 and key not in ['Walk','Run']:
                        x=-x
                    depth=x*S+y*C
                    return [round(32+x*C-y*S,2),round(56-z*cos(radians(22))-depth*sin(radians(22)),2),round(depth,2)]
                projected.append({label:pixel(v) for label,v in points.items()})
            if f<count:
                result[key].append(projected)
            elif key in NAMES:
                assert projected==result[key][0],key
    (OUT/'joints.json').write_text(json.dumps(result,separators=(',',':'))+'\n')
    print('Checked 11 actions, 8 headings and',sum(len(a)*8 for a in result.values()),'projections')


previous={}
if len(ARGS)==2:
    build()
project(bpy.data.objects['Kestrel motion'])
