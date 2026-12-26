"""Optional two-lead sample. Run on Lead-Trace.blend with -- OUTPUT."""
from pathlib import Path
import sys
import bpy
out=Path(sys.argv[sys.argv.index('--')+1])
out.mkdir(exist_ok=True,parents=True)
S=bpy.context.scene
dial=next(o for o in S.objects if "Heading" in o)
S.render.image_settings.file_format='PNG'
S.render.resolution_percentage=100
S.eevee.taa_render_samples=4
S.render.dither_intensity=0.
S.render.film_transparent=False


def sample(name,h,pose,amount):
    dial["Heading"]=h
    dial["Overlay"]=amount
    dial.update_tag()
    S.frame_set(pose)
    S.render.filepath=str(out/(name+".png"))
    bpy.ops.render.render(write_still=True)


# Use full quality for the two field stills.
S.eevee.taa_render_samples=32
sample("registration",3,43,.49)
sample("models",3,43,0.)

# The file on disk keeps its field controls. In memory remove both
# rotation drivers, both reference planes and all camera overlays.
from math import radians,pi
from mathutils import Vector, Euler
for obj in list(S.objects):
    if obj.name.endswith("render reference"):
        bpy.data.objects.remove(obj,do_unlink=True)
S.camera.data.show_background_images=False
S.camera.data.ortho_scale=2.88
S.render.resolution_x=1440
S.render.resolution_y=1000
S.camera.rotation_euler=Euler((radians(83),0,0))
S.camera.location=S.camera.rotation_euler.to_matrix().col[2]*7+Vector((0,0,.83))
arms=sorted([ob for ob in S.objects if ob.type=="ARMATURE"],key=lambda ob:ob.name)
for i,arm in enumerate(arms):
    arm.driver_remove('rotation_euler',2)
    arm.location.x=.64*(2*i-1)
    arm.rotation_euler.z=radians(24 if not i else -28)
for obj in S.objects:
    if obj.type=="LIGHT":
        obj.data.use_shadow=False
        obj.data.energy*=.82
sample("sculpt",4,43,0.)
S.render.engine="BLENDER_WORKBENCH"
S.world.color=(.047,.082,.111)
S.display.shading.light='STUDIO'
S.display.shading.color_type='SINGLE'
S.display.shading.single_color=(.69,.62,.53)
S.display.shading.show_cavity=True
S.display.shading.cavity_type='WORLD'
S.display.shading.show_specular_highlight=False
sample("relief",4,43,0.)
if "--movie" in sys.argv:
    (out/"frames").mkdir(exist_ok=True)
    S.display.shading.color_type="VERTEX"
    S.render.resolution_percentage=80
    S.display.render_aa='8'
    # A full turn in one fixed pose, then the same geometry in motion.
    poses=[43]*144+list(range(43,55))+list(range(1,25))*2+list(range(55,70))
    poses+=list(range(85,97))+list(range(25,43))*2+list(range(25,34))+list(range(115,133))
    for j,p in enumerate(poses):
        for i,arm in enumerate(arms):
            arm.rotation_euler.z=radians(24 if not i else -28)+2*pi*min(j/144,1)
        sample("frames/%04d"%j,4,p,0.)
