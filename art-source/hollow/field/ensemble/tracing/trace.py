"""Trace the two existing field sheets onto their skinned Blender doubles.
Blender 4.5 LTS, --background Bellhollow.blend --python trace.py -- ROOT OUTPUT.
The background plates and original atlases are packed. No on-load Python.
"""
import bpy
from mathutils import Vector, Matrix
from pathlib import Path
from math import sin, cos, pi, radians
import sys
import numpy as np
import time
start=time.perf_counter()

ARGV=sys.argv[sys.argv.index("--")+1:]
ROOT,OUT=map(Path,ARGV[:2])
OUT.mkdir(parents=True, exist_ok=True)
NAMES=("Kestrel","Wren")
CLIPS={"Walk":24,"Run":18,"WalkStart":12,"WalkStopL":15,"WalkStopR":15,
       "RunStart":12,"RunStopL":18,"RunStopR":18}
STARTS=np.cumsum([1]+list(CLIPS.values())[:-1])
DIRS=("N","NE","E","SE","S","SW","W","NW")
SOURCES=("kestrel-walk.png","field/places/wren.png")
TILT=radians(22)
FRAME=Matrix.Rotation(pi/2-TILT,3,'X')
UP=FRAME.col[1]
LOOK=FRAME.col[2]
S=bpy.context.scene
OBJECTS=bpy.data.objects
BASIS=Matrix.Identity(4)
ARMS=[OBJECTS[name+" • Humanoid"] for name in NAMES]


def link(name,data=None):
    ob=OBJECTS.new(name,data)
    S.collection.objects.link(ob)
    return ob


def drive(target, prop, expression, variables="", index=-1):
    curve=target.driver_add(prop,index)
    drv=curve.driver
    for key in variables:
        variable=drv.variables.new()
        variable.name=key
        dest=variable.targets[0]
        dest.id_type='OBJECT'
        dest.id=DIAL
        dest.data_path='["'+{"h":"Heading","a":"Overlay"}[key]+'"]'
    drv.expression=expression
    return drv


def isolate():
    global DIAL
    keep=set(ARMS)
    for arm in ARMS:
        keep.update(arm.children)
    for ob in list(S.objects):
        if ob not in keep:
            OBJECTS.remove(ob,do_unlink=True)
    for text in list(bpy.data.texts):
        bpy.data.texts.remove(text)
    for action in list(bpy.data.actions):
        if action.name not in CLIPS and action.name not in ("Kestrel_Idle","Wren_Idle"):
            bpy.data.actions.remove(action)
        else:
            action.use_fake_user=True
    for arm in ARMS:
        arm.animation_data_clear()
        for bone in arm.pose.bones:
            bone.matrix_basis=BASIS
        arm.show_in_front=True
        arm.data.display_type="STICK"
    bpy.data.orphans_purge(do_recursive=True)
    DIAL=link("00   •   VIEW    |    Heading  0–7    •    Overlay  0–1")
    DIAL.empty_display_size=.04
    DIAL.show_name=False
    DIAL.location=(0,0,-.48)
    DIAL["Heading"]=3
    DIAL.id_properties_ui("Heading").update(min=0,max=7,description="0 N · 1 NE · 2 E · 3 SE · 4 S · 5 SW · 6 W · 7 NW")
    DIAL["Overlay"]=.48
    DIAL.id_properties_ui("Overlay").update(min=0.,max=1.,description="0 = skinned models, 0.48 = trace, 1 = painted colours in front")
    S.frame_start=1
    S.frame_end=132
    S.render.fps=30
    S.render.fps_base=1.
    S.timeline_markers.clear()
    for name,start in zip(CLIPS,STARTS):
        S.timeline_markers.new(name,frame=int(start))
    for i,arm in enumerate(ARMS):
        arm.location=(2*i-1,0,0)
        arm.rotation_mode="XYZ"
        drive(arm,'rotation_euler','pi-h*pi/4','h',2)
        # Stance alignment comes from the original actions with no closing
        # sample duplicated on entry to the next clip.
        track=arm.animation_data_create().nla_tracks.new()
        track.name="Field poses • select strip and Tab to edit"
        for name,start in zip(CLIPS,STARTS):
            act=bpy.data.actions[name]
            assert act.frame_range[:]==(0,CLIPS[name])
            strip=track.strips.new(name,int(start),act)
            strip.action_frame_end=CLIPS[name]-1
            strip.frame_end=int(start)+CLIPS[name]-1
            strip.name=name
            strip.extrapolation='NOTHING'
            strip.use_auto_blend=False
            strip.blend_type='REPLACE'
            strip.select=False
        turn=link(NAMES[i]+" • Portrait angle")
        turn.empty_display_size=.035
        turn.location=(2*i-1,0,-.52)
        # Match the head cheats in Godot's rig_stage.gd without altering
        # the neck or changing the underlying body action.
        drive(turn,'rotation_euler','(-12 if h==2 else 12 if h==6 else -4 if h==3 else 4 if h==5 else 0)*pi/180','h',2)
        lock=arm.pose.bones["Head"].constraints.new("COPY_ROTATION")
        lock.name="Field profile • yaw"
        lock.target=turn
        lock.mix_mode="BEFORE"
        lock.owner_space='WORLD'
        lock.target_space='WORLD'
    S.render.engine="BLENDER_EEVEE_NEXT"
    S.eevee.taa_render_samples=8
    S.eevee.taa_samples=8
    S.render.film_transparent=True
    S.view_settings.view_transform="Standard"
    S.render.resolution_x=1280
    S.render.resolution_y=640
    S.render.resolution_percentage=100
    S.render.image_settings.file_format='PNG'
    S.render.image_settings.color_mode='RGBA'
    cam=bpy.data.cameras.new("Field • 32 pixels per unit")
    cam.type="ORTHO"
    cam.ortho_scale=4.
    cam.passepartout_alpha=1
    cam.show_background_images=True
    S.camera=link("Camera • 22°",cam)
    S.camera.rotation_euler=FRAME.to_euler()
    S.camera.location=LOOK*8+UP*.75
    S.world=bpy.data.worlds.new('Studio')
    S.world.color=(.016,.029,.046)
    S.world.use_nodes=True
    background=S.world.node_tree.nodes.get('Background')
    background.inputs['Color'].default_value=(.016,.029,.046,1)
    background.inputs['Strength'].default_value=1.
    S.frame_set(43)
    bpy.context.view_layer.update()


def look(h,p):
    DIAL["Heading"]=h
    DIAL.update_tag()
    S.frame_set(p)
    bpy.context.view_layer.update()


def cloth():
    # Graphic three-value lighting on the actual vertex-painted surfaces.
    mat=bpy.data.materials.new("Field pigment • key and cool shadow")
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    wires=mat.node_tree.links
    nodes.clear()
    def node(typ,x,y):
        n=nodes.new(typ)
        n.location=(x,y)
        return n
    rgb=node('ShaderNodeVertexColor',-220,100)
    rgb.layer_name="Palette"
    geo=node("ShaderNodeNewGeometry",-600,-160)
    dot=node("ShaderNodeVectorMath",-392,-136)
    dot.operation='DOT_PRODUCT'
    dot.inputs[1].default_value=(-.5,-.48,.72)
    wires.new(geo.outputs["Normal"],dot.inputs[0])
    ramp=node("ShaderNodeValToRGB",-176,-160)
    ramp.color_ramp.interpolation='CONSTANT'
    a,b=ramp.color_ramp.elements
    a.position=0
    a.color=(.56,.46,.65,1)
    b.position=.61
    b.color=(1.2,1.1,1.,1)
    ramp.color_ramp.elements.new(.14).color=(.94,.88,.93,1)
    wires.new(dot.outputs['Value'],ramp.inputs[0])
    mix=node("ShaderNodeMixRGB",142,98)
    mix.blend_type="MULTIPLY"
    mix.inputs[0].default_value=1
    wires.new(rgb.outputs[0],mix.inputs[1])
    wires.new(ramp.outputs[0],mix.inputs[2])
    em=node('ShaderNodeEmission',354,94)
    wires.new(mix.outputs[0],em.inputs[0])
    wires.new(em.outputs[0],node('ShaderNodeOutputMaterial',555,94).inputs[0])
    for arm in ARMS:
        for ob in arm.children:
            ob.data.materials[0]=mat


def reference(index):
    # Pixel-exact nearest neighbour sample from the original packed PNG.
    image=bpy.data.images.load(str(ROOT/"games/hollow"/SOURCES[index]),check_existing=False)
    assert tuple(image.size)==(1408,3072)
    image.pack()
    image.name=NAMES[index]+" • field sheet"
    mat=bpy.data.materials.new(NAMES[index]+" • tracing paper")
    mat.use_nodes=True
    mat.surface_render_method="BLENDED"
    mat.use_transparency_overlap=False
    nodes,wires=mat.node_tree.nodes,mat.node_tree.links
    nodes.clear()
    def node(typ,x,y):
        n=nodes.new(typ)
        n.location=(x,y)
        return n
    uv=node("ShaderNodeTexCoord",-870,0)
    shift=node("ShaderNodeVectorMath",-620,0)
    shift.operation='MULTIPLY_ADD'
    shift.inputs[1].default_value=(1/22,1/48,1)
    drive(shift.inputs[2],"default_value","((floor(frame)-1)%22)/22","",0)
    drive(shift.inputs[2],"default_value","(47-8*floor((floor(frame)-1)/22)-h)/48","h",1)
    wires.new(uv.outputs['UV'],shift.inputs[0])
    tex=node("ShaderNodeTexImage",-390,0)
    tex.image=image
    tex.interpolation='Closest'
    wires.new(shift.outputs[0],tex.inputs[0])
    bright=node("ShaderNodeEmission",-46,0)
    wires.new(tex.outputs["Color"],bright.inputs[0])
    alpha=node("ShaderNodeMath",-46,-160)
    alpha.operation='MULTIPLY'
    wires.new(tex.outputs["Alpha"],alpha.inputs[0])
    drive(alpha.inputs[1],"default_value","a","a")
    clear=node("ShaderNodeBsdfTransparent",-46,135)
    mix=node("ShaderNodeMixShader",180,50)
    wires.new(alpha.outputs[0],mix.inputs[0])
    wires.new(clear.outputs[0],mix.inputs[1])
    wires.new(bright.outputs[0],mix.inputs[2])
    wires.new(mix.outputs[0],node("ShaderNodeOutputMaterial",394,50).inputs[0])
    mesh=bpy.data.meshes.new(NAMES[index]+" • film gate")
    mesh.from_pydata([(-1,-1,0),(1,-1,0),(1,1,0),(-1,1,0)],[],[(0,1,2,3)])
    mesh.update()
    layer=mesh.uv_layers.new()
    for element,pt in zip(layer.data,[(0,0),(1,0),(1,1),(0,1)]):
        element.uv=pt
    mesh.materials.append(mat)
    ob=link(NAMES[index]+" • render reference",mesh)
    ob.rotation_euler=FRAME.to_euler()
    ob.location=LOOK*2+UP*.75+Vector((2*index-1,0,0))
    ob.visible_shadow=False
    ob.hide_select=True
    # The solid camera view uses its own foreground plates.
    ob.hide_viewport=True
    return image

def tools():
    # Import the original builder's mesh utilities, without running build()
    # or rebuilding any member of the supporting cast.
    import runpy
    original=ARMS[0].name
    ARMS[0].name="Humanoid"
    try:
        return runpy.run_path(str(ROOT/"art-source/hollow/field/ensemble/sculpt.py"))
    finally:
        ARMS[0].name=original


def sections(mesh):
    # Transform each connected island as a coherent garment detail.
    parents=list(range(len(mesh.vertices)))
    def root(i):
        while i!=parents[i]:
            parents[i]=parents[parents[i]]
            i=parents[i]
        return i
    for e in mesh.edges:
        i,j=e.vertices
        parents[root(i)]=root(j)
    islands={}
    for v in mesh.vertices:
        islands.setdefault(root(v.index),[]).append(v)
    for vs in islands.values():
        yield vs,sum((v.co for v in vs),Vector())/len(vs)


def sculpt_lead(lib,i,arm):
    # The front and rear traces set the volume of the head and boots.
    # Profile traces set cheek depth, hair pitch and how far the toes project.
    pigment=lib["pigment"]
    colors={"8b362a":"873533","c05c32":"c05332","452137":"481c32",
            "b84626":"a33b2b","ea7030":"d86132","702335":"672135",
            "19616b":"155367","ee945e":"f8a269","ffad79":"ffad77",
            "e6b678":"ffe1b2","e83535":"ec3845","85402a":"713637"}
    replacements={tuple(round(f,4) for f in pigment(k)):pigment(v) for k,v in colors.items()}
    for ob in list(arm.children):
        mesh=ob.data
        attr=mesh.color_attributes["Palette"]
        for c in attr.data:
            match=replacements.get(tuple(round(f,4) for f in c.color))
            if match: c.color=match
        if ob.name.endswith("Hair and headwear"):
            remove=[]
            for vs,center in sections(mesh):
                x,y,z=center
                is_braid=(i==1 and (x>.28 or (y<-.215 and x>.17 and z>1.4) or (x>.14 and y>.12 and z>1.53)))
                if is_braid or (i==0 and z>1.647):
                    remove.extend(v.index for v in vs)
                    continue
                for v in vs:
                    x,y,z=v.co
                    v.co=(1.025*x,y*1.11-.084,1.19+(z-1.19)*.90)
            if remove:
                import bmesh
                bm=bmesh.new()
                bm.from_mesh(mesh)
                bm.verts.ensure_lookup_table()
                bmesh.ops.delete(bm,geom=[bm.verts[j] for j in remove],context='VERTS')
                bm.to_mesh(mesh)
                bm.free()
        elif ob.name.endswith("Face"):
            for vs,c in sections(mesh):
                for v in vs:
                    x,y,z=v.co
                    if abs(c.x)>.095 and c.y<-.20 and 1.215<c.z<1.287:
                        z=1.252+(z-1.241)*1.09
                    if c.z>1.29 and c.y<-.15:
                        z+=.02*(1.-min(1.,abs(x)/.16))
                    v.co=(x*1.05,y*1.055-.076,z)
        elif ob.name.endswith("Boots and gaiters"):
            for vs,c in sections(mesh):
                for v in vs:
                    x,y,z=v.co
                    sx=.106 if x>0 else -.106
                    v.co.x=sx+(x-sx)*(1.175 if z<.32 else 1.09)
                    v.co.y=y*1.08
        elif ob.name.endswith("Tailoring"):
            for vs,c in sections(mesh):
                for v in vs:
                    x,y,z=v.co
                    if i and z<.675 and abs(x)<.29 and c.z<.61 and c.y>-.05:
                        v.co.z=z+max(0,.67-z)*.265
                    if abs(c.x)>.24 and c.z<.96 and c.y<.1:
                        v.co.x=c.x+(x-c.x)*1.14
                        v.co.y=c.y+(y-c.y)*1.25
                    if c.z>1.01 and abs(c.x)<.02:
                        v.co.x=x*1.11
            if not i:
                # Bring the two tails into the same asymmetric wind fan.
                for v in mesh.vertices:
                    if any(ob.vertex_groups[g.group].name.startswith(("Scarf","Fold")) for g in v.groups):
                        v.co.x=-.094+(v.co.x+.094)*.39
                        v.co.y=.181+(v.co.y-.181)*.93
    mesh=lib["Skin"](arm)
    gold,leather,dark="f0ad51","9c4930","402037"
    emerald="156275"
    for sign,side in [(1,".L"),(-1,".R")]:
        shin="LowerLeg"+side
        x=.106*sign
        mesh.loft(shin,leather,[(.115,.106,.107,x,0,dark),(.141,.109,.107,x,0),
            (.166,.108,.107,x,0),(.173,.105,.105,x,0,dark)],12)
        mesh.block(shin,gold,(x,-.105,.15),(.064,.019,.041))
        mesh.loft(shin,dark,[(.223,.116,.111,x,0),(.245,.116,.111,x,0),
            (.253,.117,.112,x,0,gold),(.271,.116,.111,x,0,gold)],12)
        # Keep cuffs visibly separate from the wrist and elbow.
        fore="LowerArm"+side
        mesh.tube(fore,"482336",[(sign*.36,-.014,.699,.091),
            (sign*.384,-.018,.628,.09),(sign*.395,-.021,.597,.085,leather)])
        mesh.tube(fore,gold,[(sign*.361,-.014,.71,.092),(sign*.368,-.018,.681,.093)])
        if i==1:
            mesh.tube("UpperArm"+side,emerald,[(.194*sign,0,.972,.078),
                (.243*sign,0,.935,.117),(.298*sign,0,.843,.119)])
    mesh.finish(NAMES[i]+" • Boot bands and bracers")
    hair=lib["Skin"](arm)
    base,shine,shade=("8c352c","c46237","562033") if not i else ("ac402b","eb7535","6c2535")
    if not i:
        # The swept crown peaks to one side. The separate clumps stay
        # attached to the original crest bounce channel.
        hair.tube("Crest",base,[(-.133,-.102,1.498,.106),(-.064,-.127,1.594,.079),
            (.09,-.12,1.629,.065,shine),(.198,-.089,1.597,.041),(.228,-.102,1.691,.004)])
        hair.tube("Head",base,[(.198,-.108,1.458,.09),(.308,-.123,1.488,.066,shine),
            (.398,-.114,1.556,.006)])
        for j in range(3):
            hair.tube("Head",shade if j==0 else base,[(0,.14,1.245+j*.09,.118),
                (-.183,.204,1.186+j*.10,.097),(-.306,.207,1.232+j*.10,.055,base),
                (-.378,.221,1.299+j*.10,.004)])
    else:
        for x in [-.175,.175]:
            hair.tube("Head",base,[(x,-.197,1.509,.097),(x*.64,-.302,1.464,.066,shine),
                (x*.51,-.298,1.371,.04),(x*.72,-.288,1.297,.002)])
    hair.finish(NAMES[i]+" • Traced locks")
    if not i: return
    # In the horizontal and three-quarter drawings the visible flower
    # trades sides. A keyed fold keeps this detail on the near temple.
    braid=lib["Skin"](arm)
    h="Head"
    braid.oval(h,base,(.153,.102,1.491),(.172,.194,.166))
    for j in range(7):
        x=.224+.026*sin(j*2.74)+.009*j
        y=.204+.018*j
        z=1.448-j*.083
        braid.oval(h if j<2 else "Crest",shade if j%2 else base,
            (x,y,z),(.103-.003*j,.097,.099-.003*j))
        braid.tube(h if j<2 else "Crest",base,[(x-.06,y+.04,z+.072,.026),
            (x,y+.085,z+.029,.042,shine),(x+.061,y+.038,z,.024)])
    braid.oval("Crest","ffdfa3",(.279,.32,.948),(.083,.078,.039))
    braid.tube("Crest",base,[(.279,.32,.94,.06),(.312,.344,.852,.077),(.268,.35,.781,.004)])
    for k in range(5):
        a=2*pi*k/5
        braid.oval(h,"fff1c7",(.251+.071*cos(a),-.264,1.483+.068*sin(a)),(.054,.047,.053),10)
    braid.oval(h,gold,(.251,-.307,1.483),(.042,.026,.043))
    for j in range(2):
        braid.tube(h,"ffebc0",[(.276,-.253,1.462,.031),(.336,-.062,1.438,.036),
            (.386+j*.041,.069,1.278+j*.085,.023)])
    plait=braid.finish("Wren • Braid, flower and ribbon")
    plait.shape_key_add(name="Basis")
    key=plait.shape_key_add(name="Near temple")
    # Flip the placement of each lock without flipping its normals.
    for vs,c in sections(plait.data):
        for v in vs:
            key.data[v.index].co.x-=2*c.x
    drive(key,"value","1 if h==2 or h==3 or h==7 else 0","h")
    # Her windblown travelling cape shares the rig's scarf chain.
    cape=lib["Skin"](arm)
    rings=[]
    for j in range(7):
        w=.104-.007*j
        y=.146+.099*j
        x=-.078-.011*j
        z=.976-.011*j
        rings.append(cape.ring([(x+.018*cos(n*pi/4),y,z-w*sin(n*pi/4)) for n in range(8)],
            "216577" if j<6 else "123953","Scarf"+str(min(5,j))))
    cape.close(rings,8)
    cape.finish("Wren • Travelling cape")


def model_pass():
    lib=tools()
    for i,arm in enumerate(ARMS):
        sculpt_lead(lib,i,arm)



def prepare():
    isolate()
    model_pass()
    cloth()
    return [reference(i) for i in range(2)]


def field_pixels(image):
    buf=np.empty(3072*1408*4,dtype=np.float32)
    image.pixels.foreach_get(buf)
    rows=buf.reshape(3072,1408,4)[::-1]
    return np.rint(rows*255).astype(np.uint8)


def cell(sheet,h,p):
    y=((p-1)//22*8+h)*64
    x=(p-1)%22*64
    return sheet[y:y+64,x:x+64]


def plates(images):
    # A camera foreground is visible while sculpting in Solid mode. It
    # vanishes when the artist orbits out of camera view. Make paired
    # packed plates from the exact atlas bytes, never from a model render.
    sheets=list(map(field_pixels,images))
    cam=S.camera.data
    for h,code in enumerate(DIRS):
        for p in range(1,133):
            pair=np.concatenate([cell(s,h,p) for s in sheets],axis=1)
            # Supersample by integer replication for the filtered viewport.
            rgba=pair[::-1].repeat(2,0).repeat(2,1)
            image=bpy.data.images.new("Guide %s %03d"%(code,p),256,128,alpha=True)
            image.pixels.foreach_set((rgba.astype('f')/255).ravel())
            image.pack()
            fg=cam.background_images.new()
            fg.image=image
            fg.display_depth="FRONT"
            fg.frame_method="FIT"
            fg.show_expanded=False
            drive(fg,"show_background_image","h==%d and floor(frame)==%d"%(h,p),"h")
            drive(fg,"alpha","a","a")
        print("Packed",code,round(time.perf_counter()-start,1),flush=True)


def settings():
    # Neutral solid shading shows the painted material with the foreground
    # on top. The camera also has its own accurate render-only pixel planes.
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=="PROPERTIES":
                area.spaces.active.context="OBJECT"
            if area.type!='VIEW_3D': continue
            space=area.spaces.active
            space.shading.type='SOLID'
            space.shading.color_type='VERTEX'
            space.shading.light='FLAT'
            space.shading.show_object_outline=False
            space.overlay.show_overlays=True
            space.overlay.show_floor=False
            space.overlay.show_axis_x=False
            space.overlay.show_axis_y=False
            space.overlay.show_outline_selected=False
            space.overlay.show_relationship_lines=False
            space.overlay.show_extras=False
            space.overlay.show_cursor=False
            space.overlay.show_bones=True
            space.shading.background_type="WORLD"
            space.camera=S.camera
            view=space.region_3d
            view.view_rotation=FRAME.to_quaternion()
            view.view_location=UP*.75
            view.view_distance=3.6
            view.view_perspective="CAMERA"
            view.view_camera_zoom=20
    bpy.ops.object.select_all(action='DESELECT')
    for arm in ARMS: arm.hide_set(True)
    DIAL.select_set(True)
    bpy.context.view_layer.objects.active=DIAL
    S.render.film_transparent=False
    S.render.filepath="//Trace-"
    look(3,43)
    S.render.resolution_percentage=100
    S.render.use_stamp=False
    S.render.image_settings.color_mode='RGB'
    bpy.context.preferences.filepaths.save_version=0


def verify_camera():
    for h in range(8):
        for p in (1,43,45):
            look(h,p)
            cam=S.camera.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
            visible=[g for g in cam.background_images if g.show_background_image]
            assert len(visible)==1,(h,p,len(visible))
            assert visible[0].image.name=="Guide %s %03d"%(DIRS[h],p)
            assert abs(visible[0].alpha-DIAL["Overlay"])<.001
    print("Correct camera sample",flush=True)

if __name__=="__main__":
    images=prepare()
    plates(images)
    settings()
    verify_camera()
    look(3,43)
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT/"Lead-Trace.blend"),compress=True)
