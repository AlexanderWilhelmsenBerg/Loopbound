"""Reopen Four-Views.blend. Verify the register and render elevations."""
from pathlib import Path
import bpy
import bmesh
import numpy as np
import sys
from mathutils import Vector

out=Path(sys.argv[sys.argv.index("--")+1])
out.mkdir(exist_ok=True,parents=True)
assert sorted(bpy.data.scenes.keys())==["Kestrel","Wren"]
assert len(bpy.data.armatures)==2
assert len(bpy.data.images)>=8
assert len(bpy.data.texts)==0
directions=("Front","Left","Back","Right")
normals=((0,-1,0),(-1,0,0),(0,1,0),(1,0,0))


def pixels(im):
    assert tuple(im.size)==(328,490)
    buf=np.empty(328*490*4,"f")
    im.pixels.foreach_get(buf)
    return buf.reshape(490,328,4)


def capture(scene,label):
    scene.render.filepath=str(out/(label+".png"))
    bpy.ops.render.render(write_still=True)
    frame=bpy.data.images.load(scene.render.filepath,check_existing=False)
    data=pixels(frame)
    bpy.data.images.remove(frame)
    return data


for scene in bpy.data.scenes:
    name=scene.name
    bpy.context.window.scene=scene
    scene.frame_set(0)
    arm=next(o for o in scene.objects if o.type=="ARMATURE")
    assert len(arm.data.bones)==36
    assert arm.animation_data.action.name==("WalkStart" if name=="Kestrel" else "Wren | Hold satchel")
    assert len(arm.children)==(11 if name=="Kestrel" else 12)
    for obj in arm.children:
        assert len(obj.modifiers)==1 and obj.modifiers[0].object==arm
        assert not obj.data.uv_layers and not obj.data.shape_keys
        assert not obj.animation_data
        assert not obj.data.materials[0].node_tree.animation_data
        assert not any(n.type=="TEX_IMAGE" for n in obj.data.materials[0].node_tree.nodes)
        bm=bmesh.new()
        bm.from_mesh(obj.data)
        assert all(e.is_contiguous for e in bm.edges)
        assert all(v.is_manifold for v in bm.verts)
        bm.free()
    boards=[o for o in scene.objects if o.type=="EMPTY"]
    contours=[o for o in scene.objects if o.type=="CURVE"]
    assert len(boards)==len(contours)==4
    scene.render.resolution_percentage=50
    scene.render.film_transparent=True
    scene.render.image_settings.color_mode="RGBA"
    scene.render.engine="BLENDER_WORKBENCH"
    scene.display.shading.light="STUDIO"
    scene.display.shading.color_type="VERTEX"
    scene.display.shading.show_specular_highlight=False
    scene.display.shading.show_cavity=True
    scene.display.shading.cavity_type='WORLD'
    scores=[]
    for j,(direction,axis) in enumerate(zip(directions,normals)):
        label=name+" | "+direction
        board=next(o for o in boards if o.name.startswith(label))
        assert board.data.packed_file and board.show_empty_image_only_axis_aligned
        assert board.empty_image_side=="FRONT"
        normal=Vector(axis)
        assert (board.location+normal*.94).length<1e-5
        assert (board.rotation_quaternion@Vector((0,0,1))-normal).length<1e-5
        assert board["Mirror source"]==(j==3)
        scale=board["Pixels per unit"]
        camera=scene.objects[label+" camera"]
        scene.camera=camera
        assert camera.data.type=="ORTHO"
        assert abs(camera.data.ortho_scale*scale-490)<1e-4
        bpy.context.view_layer.update()
        assert camera.parent is None
        co=camera.matrix_basis.inverted()@Vector()
        assert abs(co.x*scale+164+board.empty_image_offset[0]*328)<.001
        assert abs(co.y*scale+227)<.001
        raw=pixels(board.data)
        if j==1: side=raw
        if j==3: assert np.array_equal(side[:,::-1],raw)
        # Keep both the packed source drawing and a fully opaque model
        # render on disk for review. Empty objects never draw in F12.
        path=out/(name+"-drawing-"+str(j)+".png")
        board.data.save(filepath=str(path))
        art=raw[:,:,:3]
        truth=np.linalg.norm(art-np.median(art[:,:5],axis=(0,1)),axis=2)>.18
        img=capture(scene,name+"-form-"+str(j))
        form=img[:,:,3]>.5
        iou=(truth&form).sum()/(truth|form).sum()
        scores.append(iou)
        print(name,direction,"overlap",round(iou,3),"sole",np.where(form)[0].min(),flush=True)
        assert abs(int(np.where(form)[0].min())-18)<=2
    # Catch lost pose registration, swapped plates or both legs in stride.
    assert min(scores)>.73 and np.mean(scores)>(.80 if name=="Kestrel" else .75),scores
    print(name,"mean",round(np.mean(scores),3),flush=True)
print("PASS | registered orthographic stands, mesh topology and eight elevations")
