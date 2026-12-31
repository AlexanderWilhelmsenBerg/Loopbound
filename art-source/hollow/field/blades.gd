extends SceneTree
## godot --headless --path games/hollow --script ../../art-source/hollow/field/blades.gd
## Use the east-facing field cels for both leads. Keep the original hand and
## sword keys so the nine cut frames and saved swings keep their hit timing.
const Motion := preload("res://motion.gd")
const FIELD := ["res://kestrel-walk.png","res://field/places/wren.png"]
const TOP := [0,1,2,4,5,3,0,11,12,13,25,26,28,29,1,42]
const LEAN := [-8,-8,-8,-8,-8,-8,-8,-10,-10,-8,-4,-4,-5,-6,-8,-8]
const PLANT := [0,0,0,0,0,0,1,1,1,3,6,6,5,3,1,0]
const RISE := [0,0,-1,-1,-1,0,0,0,0,-1,0,0,1,0,0,0]

func profile(atlas: Image, pose: int) -> Image:
    return atlas.get_region(Rect2i(Motion.cell(pose,2)*64,Vector2i(64,64)))

# Ground the back boot and widen the stance on the cut. Split at the
# breeches to avoid stretching the boot or scaling the pixel linework.
func plant(frame: Image, stride: Image, n: int) -> void:
    if n==15:
        frame.blend_rect(stride,Rect2i(0,38,64,26),Vector2i(-8,38))
        return
    for y in range(38,58):
        var spread := roundi(PLANT[n]*smoothstep(44,50,y))
        var split := 33
        frame.blend_rect(stride,Rect2i(0,y,split,1),Vector2i(-7-spread,y+int(y>=50)))
        frame.blend_rect(stride,Rect2i(split,y,31,1),Vector2i(split-7+spread,y))
    frame.blend_rect(stride,Rect2i(0,49,33,1),Vector2i(-7-PLANT[n],50))

func sleeve_colors(layer: Image, role: int) -> void:
    var swatches := {"281c21":"21152b","45917d":"398ca0","153438":"112d4f","24605a":"14617b",
        "f8deb1":"f8ba68","ffe0ad":"ffc688","ffc08f":"f79d68","c27654":"a64a38"}
    if role==1:
        swatches["45917d"]="66cbba"
        swatches["24605a"]="1e8891"
    for x in 64:
        for y in 64:
            var original := layer.get_pixel(x,y)
            if original.a==0.: continue
            var key := original.to_html(false)
            if key in swatches: layer.set_pixel(x,y,Color(swatches[key]))

func _initialize() -> void:
    var source := ProjectSettings.globalize_path("res://../../src/ui/art/player/")
    if OS.get_cmdline_user_args().size(): source = OS.get_cmdline_user_args()[0]+"/"
    var data = JSON.parse_string(FileAccess.get_file_as_string(source+"clips.json"))
    var sheet := Image.create(16*64,128,false,Image.FORMAT_RGBA8)
    var images := {}
    for id in ["sword","sleeves"]:
        images[id] = Image.load_from_file(source+id+".png")
    for role in 2:
        var atlas := Image.load_from_file(ProjectSettings.globalize_path(FIELD[role]))
        var outfit: int = data.outfits.find("pine")
        var n := 0
        for clip in ["armed","sword","victory"]:
            for i in data.clips[clip].times.size():
                var slot: int = int(data.clips[clip].start)+i
                var frame := Image.create(64,64,false,Image.FORMAT_RGBA8)
                var stride := profile(atlas,12 if n<15 else 42)
                plant(frame,stride,n)
                var head := profile(atlas,TOP[n])
                var offset := Vector2i(LEAN[n],RISE[n])
                # Preserve the cheek, braid and flying scarf. Retire the
                # walk's foreground fist below the shoulder before arming.
                var chin := 31 if n in [10,11,12,13] else 28
                frame.blend_rect(head,Rect2i(0,0,64,chin),offset)
                frame.blend_rect(head,Rect2i(0,chin,39,35-chin),offset+Vector2i(0,chin))
                frame.blend_rect(head,Rect2i(0,35,37,6),offset+Vector2i(0,35))
                for pair in [["sword",0],["sleeves",outfit]]:
                    var cell := Vector2i(slot%16,slot/16+7*pair[1])
                    var detail: Image = images[pair[0]].get_region(Rect2i(cell*64,Vector2i(64,64)))
                    if pair[0]=="sleeves": sleeve_colors(detail,role)
                    frame.blend_rect(detail,Rect2i(0,0,64,64),Vector2i(2 if n<7 else 0,2 if n<15 else 0))
                assert(frame.get_used_rect().end.x<64 and frame.get_used_rect().end.y<64)
                sheet.blit_rect(frame,Rect2i(0,0,64,64),Vector2i(n*64,role*64))
                n+=1
    quit(sheet.save_png("res://field/story/blades.png"))
