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
    DIAL["Overlay"]=0.
    DIAL.id_properties_ui("Overlay").update(min=0.,max=1.,description="0 = skinned models, 0.5 = trace, 1 = painted colours in front")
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
    # Physical, stationary lighting for any intermediate rotation.
    for loc,energy,tint,size in [((-3,-4,5),460,(1,.84,.71),4),
                                  ((3,-2,3),235,(.72,.82,1),4),
                                  ((1,2,4),440,(1,.76,.57),3)]:
        lamp=bpy.data.lights.new("Softbox","AREA")
        lamp.energy=energy*.50
        lamp.color=tint
        lamp.shape="DISK"
        lamp.size=size
        obj=link("Softbox",lamp)
        obj.location=loc
        obj.rotation_euler=(Vector((0,0,1))-obj.location).to_track_quat('-Z','Y').to_euler()
    S.frame_set(43)
    bpy.context.view_layer.update()


def look(h,p):
    DIAL["Heading"]=h
    DIAL.update_tag()
    S.frame_set(p)
    bpy.context.view_layer.update()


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

def prepare(guides=True):
    isolate()
    return [reference(i) for i in range(2)] if guides else []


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
            space.shading.light='STUDIO'
            space.shading.show_specular_highlight=False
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
