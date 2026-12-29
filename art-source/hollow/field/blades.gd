extends SceneTree
## Run with --path games/hollow --script ../../art-source/hollow/field/blades.gd
## Assemble the same foreground sleeve, weapon and amulet as playerAnimation.
func _initialize() -> void:
    var source := ProjectSettings.globalize_path("res://../../src/ui/art/player/")
    if OS.get_cmdline_user_args().size(): source = OS.get_cmdline_user_args()[0]+"/"
    var data = JSON.parse_string(FileAccess.get_file_as_string(source+"clips.json"))
    var sheet := Image.create(16*64,128,false,Image.FORMAT_RGBA8)
    var images := {}
    for id in ["clothes","kestrel","wren","amulet","sword","sleeves"]:
        images[id] = Image.load_from_file(source+id+".png")
    for role in 2:
        var head := "kestrel" if role==0 else "wren"
        var outfit: int = data.outfits.find("pine" if role==0 else "moss")
        var n := 0
        for clip in ["armed","sword","victory"]:
            for i in data.clips[clip].times.size():
                var slot: int = int(data.clips[clip].start)+i
                for pair in [["clothes",outfit],[head,0],["amulet",0],["sword",0],["sleeves",outfit]]:
                    var cell := Vector2i(slot%16,slot/16+7*pair[1])
                    sheet.blend_rect(images[pair[0]],Rect2i(cell*64,Vector2i(64,64)),Vector2i(n*64,role*64))
                n+=1
    quit(sheet.save_png("res://field/story/blades.png"))
