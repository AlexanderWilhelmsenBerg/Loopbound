extends SceneTree
## Reuse the incremental game's layered idle poses. Layer order matches src/ui/cast.ts.
const KEYS := ["maren","poll","sema","serah","bess_orm","orren_pike","bram","witch","miller","assayer","ferryman","watchkeeper","toren"]
func _initialize() -> void:
    var args := OS.get_cmdline_user_args()
    var root_dir := args[0]
    var looks: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(root_dir+"/cast.json"))
    var parts: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(root_dir+"/player/clips.json"))
    var strips: Array[String] = []
    for slot in ["head","hat","coat","prop"]:
        for item in parts.cast.parts[slot]:
            strips.append(slot+"/"+item)
    var layers := {}
    for key in ["clothes","sleeves","hands","cast"]:
        var img := Image.load_from_file(root_dir+"/player/"+key+".png")
        img.convert(Image.FORMAT_RGBA8)
        layers[key] = img
    var result := Image.create_empty(384,KEYS.size()*64,false,Image.FORMAT_RGBA8)
    for row in KEYS.size():
        var recipe: Dictionary = looks[KEYS[row]]
        for slot in ["clothes","coat","head","hat","sleeves","hands","prop"]:
            var src: String = slot
            var y: int
            if slot in ["clothes","sleeves"]:
                y = parts.outfits.find(recipe.outfit)*int(parts.rows)
            elif slot=="hands":
                y = parts.cast.skinTones.find(parts.cast.complexions[recipe.head])
            else:
                if recipe[slot].is_empty(): continue
                src = "cast"
                y = strips.find(slot+"/"+recipe[slot])
            assert(y>=0)
            result.blend_rect(layers[src],Rect2i(0,y*64,384,64),Vector2i(0,row*64))
    if result.save_png(args[1])!=OK:
        quit(1)
        return
    # Same layered moss outfit as the orchard companion in playerAnimation.ts.
    layers.wren = Image.load_from_file(root_dir+"/player/wren.png")
    var wren := Image.create_empty(512,192,false,Image.FORMAT_RGBA8)
    var row := 0
    for key in ["idle","walk","run"]:
        var clip: Dictionary = parts.clips[key]
        for i in clip.times.size():
            var index: int = int(clip.start)+i
            for layer in ["clothes","wren","sleeves"]:
                var outfit: int = 0 if layer=="wren" else parts.outfits.find("moss")*int(parts.rows)
                var rect := Rect2i((index%16)*64,(floori(index/16.)+outfit)*64,64,64)
                wren.blend_rect(layers[layer],rect,Vector2i(i*64,row*64))
        row+=1
    quit(wren.save_png(args[1].get_base_dir()+"/wren.png"))
