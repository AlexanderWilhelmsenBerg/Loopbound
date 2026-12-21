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


sample("registration",3,43,.49)
sample("models",3,43,0.)
if "--movie" in sys.argv:
    (out/"frames").mkdir(exist_ok=True)
    # Gathered feet, walk left contact, brake on the left and gather.
    walk=list(range(43,55))+list(range(1,25))*2+list(range(55,70))
    # Run to a right-foot stop. Closing contact samples are already present
    # as the first frame of the next clip.
    run=list(range(85,97))+list(range(25,43))*2+list(range(25,34))+list(range(115,133))
    i=0
    # Hold each walk view for a complete cycle. All motion footage is
    # rendered from the skinned figures alone with guide opacity zero.
    views=[(h,range(1,25)) for h in (3,2,1,0,7,6,5,4)]
    for h,poses in views+[(5,walk),(2,run)]:
        for p in poses:
            sample("frames/%04d"%i,h,p,0.)
            i+=1
