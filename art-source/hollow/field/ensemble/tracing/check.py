"""Headless authoring check. Run on the reopened Lead-Trace.blend."""
import bpy, bmesh, time, sys
import numpy as np

scene=bpy.context.scene
dial=next(o for o in scene.objects if "Heading" in o)
arms=[a for a in scene.objects if a.type=='ARMATURE']
assert sorted(a.name.split()[0] for a in arms)==["Kestrel","Wren"]
assert len(bpy.data.armatures)==2
assert dial["Overlay"]==0
assert len([o for o in scene.objects if o.type=="MESH"])==2+sum(len(a.children) for a in arms)
assert len(bpy.data.texts)==0
assert (scene.frame_start,scene.frame_end)==(1,132)
assert len(scene.camera.data.background_images)==1056
assert len([im for im in bpy.data.images if im.name.startswith("Guide ")])==1056
assert scene.camera.data.show_background_images
assert scene.camera.data.type=='ORTHO' and scene.camera.data.ortho_scale==4
actions=["Walk","Run","WalkStart","WalkStopL","WalkStopR","RunStart","RunStopL","RunStopR"]
for a in arms:
    assert len(a.data.bones)==36
    assert len(a.children)==(11 if a.name.startswith("Kestrel") else 12)
    for child in a.children:
        assert child.modifiers[0].object==a
        mesh=child.data
        topology=bmesh.new()
        topology.from_mesh(mesh)
        assert all(v.is_manifold for v in topology.verts),child.name
        assert all(e.is_contiguous for e in topology.edges),child.name
        topology.free()
        assert not mesh.uv_layers and mesh.color_attributes["Palette"].domain=="POINT"
        assert all(n.type!="TEX_IMAGE" for n in mesh.materials[0].node_tree.nodes)
        assert len(child.modifiers)==1 and not mesh.shape_keys
        assert all(abs(sum(g.weight for g in v.groups)-1)<.00001 for v in child.data.vertices)
    strips=a.animation_data.nla_tracks[0].strips
    assert [s.action.name for s in strips]==actions
    for p in range(1,133):
        assert len([s for s in strips if s.frame_start<=p<=s.frame_end])==1
    print(a.name,len(a.children),"weighted parts")
assert set(bpy.data.actions.keys())==set(actions+["Kestrel_Idle","Wren_Idle"])


def pixels(im):
    assert im.packed_file is not None,im.name
    data=np.empty(im.size[1]*im.size[0]*4,'f')
    im.pixels.foreach_get(data)
    return (data.reshape(im.size[1],im.size[0],4)[::-1]*255).round().astype(np.uint8)


def point(h,p):
    scene.frame_set(p)
    group=scene.camera.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    guides=[g for g in group.background_images if g.show_background_image]
    assert len(guides)==1,(h,p,len(guides))
    fg=guides[0]
    assert fg.image.name=="Guide %s %03d"%(headings[h],p)
    assert abs(fg.alpha-dial["Overlay"])<.0001
    assert fg.display_depth=='FRONT'
    pair=pixels(fg.image)
    y=((p-1)//22*8+h)*64
    x=(p-1)%22*64
    for i,sheet in enumerate(sheets):
        image=sheet[y:y+64,x:x+64]
        assert np.array_equal(image,pair[::2,i*128:(i+1)*128:2]),(h,p,i)
    for arm in arms:
        assert abs(arm.rotation_euler.z-np.pi*(1-h/4))<.0001
        strip=next(s for s in arm.animation_data.nla_tracks[0].strips if s.frame_start<=p<=s.frame_end)
        t=p-strip.frame_start
        if h==0:
            for curve in strip.action.layers[0].strips[0].channelbags[0].fcurves:
                actual=arm.path_resolve(curve.data_path)[curve.array_index]
                assert abs(actual-curve.evaluate(t))<.0001,(arm.name,strip.name,t,curve.data_path,actual,curve.evaluate(t))
    for i,person in enumerate(["Kestrel","Wren"]):
        mat=bpy.data.materials[person+" • tracing paper"]
        shift=next(n for n in mat.node_tree.nodes if n.type=='VECT_MATH')
        u,v,_=shift.inputs[2].default_value
        assert abs(u-x/1408)<1e-5 and abs(v-(1-(y+64)/3072))<1e-5,(u,v,h,p,x,y)
        a=next(n for n in mat.node_tree.nodes if n.type=='MATH').inputs[1].default_value
        assert abs(a-dial["Overlay"])<.0001

headings=["N","NE","E","SE","S","SW","W","NW"]
sheets=[pixels(bpy.data.images[key+" • field sheet"]) for key in ["Kestrel","Wren"]]
# Render gates are intentionally hidden in solid view. Enable evaluation
# of their shader dependencies for this headless, unsaved verification.
for ob in scene.objects:
    if ob.name.endswith("render reference"):
        assert ob.hide_viewport and not ob.hide_render
        ob.hide_viewport=False
bpy.context.view_layer.update()
t=time.perf_counter()
for h in range(8):
    dial["Heading"]=h
    dial["Overlay"]=(h+1)/8
    dial.update_tag()
    for p in range(1,133): point(h,p)
    print("Verified",headings[h],round(time.perf_counter()-t,2),flush=True)
print("PASS • 2112 packed cels, 1056 render and foreground pairs, 2 weighted 36-bone rigs.")

if "--silhouettes" in sys.argv:
    # A separate, opt-in EEVEE test. Every render excludes the reference.
    # Use the exact contact, stride, passing, run, launch and brake plates.
    from tempfile import TemporaryDirectory
    dial["Overlay"]=0.
    scene.render.resolution_x=384
    scene.render.resolution_y=192
    scene.render.image_settings.color_mode="RGBA"
    scene.render.film_transparent=True
    scene.render.dither_intensity=0.
    scene.eevee.taa_render_samples=4
    for ob in scene.objects:
        if ob.name.endswith("render reference"): ob.hide_render=True
    def areas(mask):
        return mask.reshape(192,2,192).sum(axis=(0,2))
    scores=[]
    with TemporaryDirectory() as folder:
        scene.render.filepath=folder+"/pose.png"
        for h,heading in enumerate(headings):
            dial["Heading"]=h
            dial.update_tag()
            for p in (43,1,7,25,90,101):
                scene.frame_set(p)
                bpy.ops.render.render(write_still=True)
                render=bpy.data.images.load(scene.render.filepath,check_existing=False)
                rgba=np.empty(192*384*4,"f")
                render.pixels.foreach_get(rgba)
                bpy.data.images.remove(render)
                mask=rgba.reshape(192,384,4)[::-1,:,3]>.5
                plate=pixels(bpy.data.images["Guide %s %03d"%(heading,p)])
                target=(plate[::2,::2,3]>127).repeat(3,0).repeat(3,1)
                scores.append(areas(mask&target)/areas(mask|target))
    mean=np.mean(scores,axis=0)
    print("Mean silhouette IoU, Kestrel and Wren",mean)
    # This comparison uses the moving, pitched field sheet, not turns.png.
    # The primary front, rear and side silhouette test is check-stands.py.
    assert mean[0]>.70 and mean[1]>.66 and min(np.array(scores).ravel())>.53,mean
