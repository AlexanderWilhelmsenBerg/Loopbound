"""Orthographic drawing stands for turns.png, Blender 4.5 LTS."""
from pathlib import Path
import bpy
from mathutils import Matrix, Vector
import numpy as np

# Source pixels. Origin is centered between the heels. The third drawing
# is a rear three-quarter view, not the second profile.
REGISTRATION=(
    dict(name="Kestrel",foot=456,front=277,side=600,rear=1282,scale=252,top=420),
    dict(name="Wren",foot=978,front=264,side=599,rear=1276,scale=274,top=459),
)
VIEWS=(("Front","front",(0,-1,0)),("Left","side",(-1,0,0)),
       ("Back","rear",(0,1,0)),("Right","side",(1,0,0)))


def axes(normal):
    up=Vector((0,0,1))
    n=Vector(normal)
    return Matrix((up.cross(n),up,n)).transposed().to_quaternion()


def stand(scene,i):
    info=REGISTRATION[i]
    name=info["name"]
    views=bpy.data.collections.new(name+" | 01   Registered drawings")
    scene.collection.children.link(views)
    sheet=bpy.data.images.load(str(Path(__file__).with_name("turns.png")),check_existing=False)
    assert tuple(sheet.size)==(1536,1024)
    buf=np.empty(1024*1536*4,'f')
    sheet.pixels.foreach_get(buf)
    pixels=buf.reshape(1024,1536,4)[::-1]
    for direction,column,normal in VIEWS:
        x,y=info[column],info["foot"]
        # A 328 x 490 rectangle around each common baseline. Take the
        # source RGB values directly, including the original background.
        left=172 if column!="rear" else 148
        raw=np.pad(pixels[max(0,y-472):y+18,x-left:x-left+328],((max(0,472-y),0),(0,0),(0,0)),mode='edge')
        assert raw.shape==(490,328,4)
        if direction=="Right":
            raw=raw[:,::-1]
            left=328-left
        label=name+" | "+direction+(" (mirrored)" if direction=="Right" else "")
        image=bpy.data.images.new(label,328,490,alpha=True)
        image.pixels.foreach_set(raw[::-1].copy().ravel())
        image.pack()
        board=bpy.data.objects.new(label,None)
        views.objects.link(board)
        board.empty_display_type='IMAGE'
        board.data=image
        board.empty_display_size=490/info["scale"]
        board.empty_image_offset=(-left/328,-18/490)
        board.empty_image_depth='BACK'
        board.empty_image_side='FRONT'
        board.show_empty_image_orthographic=True
        board.show_empty_image_perspective=False
        board.show_empty_image_only_axis_aligned=True
        board.use_empty_image_alpha=True
        board.color=(1,1,1,.76)
        board.location=-Vector(normal)*.94
        board.rotation_mode='QUATERNION'
        board.rotation_quaternion=axes(normal)
        board.hide_select=True
        board['Heel X']=x
        board['Heel Y']=y
        board['Pixels per unit']=info["scale"]
        board['Mirror source']=direction=="Right"
    bpy.data.images.remove(sheet)
    return views

def trace_edge(image,ob,collection):
    # Editable single-colour poly splines on the reference plane. The blue
    # paper on this particular turnaround is distinct from the ink border.
    raw=np.empty(490*328*4,'f')
    image.pixels.foreach_get(raw)
    color=raw.reshape(490,328,4)[:,:,:3]
    mask=np.linalg.norm(color-np.median(color[:,:5],axis=(0,1)),axis=2)>.18
    edges={}
    for delta,p,q in [((-1,0),(0,0),(1,0)),((0,1),(1,0),(1,1)),
                      ((1,0),(1,1),(0,1)),((0,-1),(0,1),(0,0))]:
        adj=np.roll(mask,(-delta[0],-delta[1]),axis=(0,1))
        for y,x in np.transpose(np.where(mask&~adj)):
            edges.setdefault((x+p[0],y+p[1]),[]).append((x+q[0],y+q[1]))
    curve=bpy.data.curves.new("Contour | "+ob.name,"CURVE")
    curve.dimensions="3D"
    scale=ob["Pixels per unit"]
    ox,oy=ob.empty_image_offset
    while edges:
        first=next(iter(edges))
        p=first
        path=[]
        while p in edges:
            path.append(p)
            q=edges[p].pop()
            if not edges[p]: del edges[p]
            p=q
            if p==first: break
        if len(path)<100: continue
        spline=curve.splines.new("POLY")
        spline.points.add(len(path)-1)
        for point,(x,y) in zip(spline.points,path):
            point.co=((x+328*ox)/scale,(y+490*oy)/scale,0,1)
        spline.use_cyclic_u=True
    ink=bpy.data.objects.new(curve.name,curve)
    collection.objects.link(ink)
    ink.rotation_mode="QUATERNION"
    ink.rotation_quaternion=ob.rotation_quaternion
    ink.location=ob.location
    ink.show_in_front=True
    ink.hide_render=True
    assert len(curve.splines)>0,ob.name


def lights(scene):
    scene.world=bpy.data.worlds.new("Slate blue")
    scene.world.color=(.055,.101,.135)
    scene.view_settings.view_transform="Standard"
    scene.render.engine="BLENDER_EEVEE_NEXT"
    scene.eevee.taa_render_samples=32
    scene.render.resolution_percentage=100
    scene.render.resolution_x=656
    scene.render.resolution_y=980
    scene.render.image_settings.file_format="PNG"
    scene.render.dither_intensity=0
    for loc,power,color in [((-2,-4,5),240,(1,.86,.74)),((3,-2,3),112,(.77,.88,1)),
                            ((0,3,5),225,(1,.84,.65)),((-4,1,1),64,(.9,.85,1))]:
        data=bpy.data.lights.new("Softbox","AREA")
        data.energy=power
        data.color=color
        data.size=4.
        data.use_shadow=False
        obj=bpy.data.objects.new("Softbox",data)
        scene.collection.objects.link(obj)
        obj.location=loc
        obj.rotation_euler=(Vector((0,0,1))-obj.location).to_track_quat('-Z','Y').to_euler()
        obj.hide_set(True)


def create(rig,i,forms):
    context=bpy.context
    info=REGISTRATION[i]
    name=info["name"]
    scene=context.scene if i==0 else bpy.data.scenes.new(name)
    scene.name=name
    context.window.scene=scene
    views=stand(scene,i)
    ink=bpy.data.collections.new(name+" | 02   Traced edges")
    scene.collection.children.link(ink)
    ink.hide_viewport=True
    cameras=bpy.data.collections.new(name+" | 03   Orthographic cameras")
    scene.collection.children.link(cameras)
    for board,(direction,_,normal) in zip(views.objects,VIEWS):
        trace_edge(board.data,board,ink)
        cam=bpy.data.cameras.new("Lens | "+direction)
        cam.type="ORTHO"
        cam.ortho_scale=490/info["scale"]
        cam.passepartout_alpha=1.
        obj=bpy.data.objects.new(name+" | "+direction+" camera",cam)
        cameras.objects.link(obj)
        obj.rotation_mode='QUATERNION'
        obj.rotation_quaternion=axes(normal)
        dx=(164+board.empty_image_offset[0]*328)/info["scale"]
        obj.location=Vector(normal)*6+obj.rotation_quaternion@Vector((dx,227/info["scale"],0))
        obj.hide_set(True)
        if direction=="Front": scene.camera=obj
    arm=rig.copy()
    arm.data=rig.data.copy()
    arm.animation_data_clear()
    arm.name=name+" | Humanoid"
    scene.collection.objects.link(arm)
    forms["build"](arm,i)
    arm.animation_data_create()
    a=bpy.data.actions["WalkStart"]
    arm.animation_data.action=a
    arm.animation_data.action_slot=a.slots[0]
    if i==1:
        # The drawn right hand holds the strap. Keep that bend in a
        # separate fitting pose, never in a shared action or a GLB clip.
        arm.animation_data_clear()
        forms["contact"](arm)
        context.view_layer.update()
        elbow=arm.pose.bones["LowerArm.R"]
        start=Vector((7,-12,-64))
        target=Vector((38,-57,-23))
        change=start.rotation_difference(target).to_matrix()
        orientation=elbow.matrix.to_3x3()
        elbow.matrix_basis=elbow.matrix_basis@(orientation.inverted()@change@orientation).to_4x4()
        pose=bpy.data.actions.new("Wren | Hold satchel")
        arm.animation_data_create()
        arm.animation_data.action=pose
        for bone in arm.pose.bones:
            for prop in ("location","rotation_quaternion","scale"):
                bone.keyframe_insert(data_path=prop,frame=0,group=bone.name)
    arm.data.display_type='STICK'
    arm.show_in_front=True
    arm.hide_set(True)
    scene.frame_start=0
    scene.frame_end=12
    scene.frame_set(0)
    scene.render.fps=30
    lights(scene)
    scene["Drawing"]="Front 1   |   Back Ctrl 1   |   Sides 3 and Ctrl 3   |   X-ray Alt Z"
    return scene


def make(base,out):
    import runpy
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with bpy.data.libraries.load(str(base),link=False) as (src,dst):
        dst.objects=["Humanoid"]
        dst.actions=[key for key in src.actions if key.startswith(("Walk","Run"))]
    rig=dst.objects[0]
    for action in dst.actions: action.use_fake_user=True
    forms=runpy.run_path(str(Path(__file__).with_name("profiles.py")))
    scenes=[create(rig,i,forms) for i in range(2)]
    bpy.context.window.scene=scenes[0]
    bpy.data.objects.remove(rig,do_unlink=True)
    bpy.data.orphans_purge(do_recursive=True)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type!="VIEW_3D": continue
            space=area.spaces.active
            space.shading.type="SOLID"
            space.shading.light="STUDIO"
            space.shading.color_type="VERTEX"
            space.shading.show_specular_highlight=False
            space.shading.show_xray=False
            space.shading.xray_alpha=.38
            space.overlay.show_overlays=True
            space.overlay.show_floor=False
            space.overlay.show_ortho_grid=False
            space.overlay.show_cursor=False
            space.overlay.show_axis_x=False
            space.overlay.show_axis_y=False
            space.overlay.show_axis_z=False
            space.overlay.show_relationship_lines=False
            v=space.region_3d
            v.view_location=(0,0,.84)
            v.view_rotation=axes((0,-1,0))
            v.view_distance=2.7
            v.view_perspective="ORTHO"
    bpy.ops.wm.save_as_mainfile(filepath=str(out/"Four-Views.blend"),compress=True)


if __name__=="__main__":
    import sys
    base,out=map(Path,sys.argv[sys.argv.index("--")+1:][:2])
    out.mkdir(exist_ok=True,parents=True)
    make(base,out)
