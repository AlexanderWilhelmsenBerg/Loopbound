extends SceneTree
## Export our source pieces for the offline brush, then pack the painted fields.
## Run twice in an empty scratch directory, with districts.mjs between passes.
func _initialize() -> void:
    var args = OS.get_cmdline_user_args()
    var dir: String = args[0]
    var art: String = args[1]+"/src/ui/art/"
    var out: String = args[1]+"/games/hollow/field/places/"
    var sizes := {}
    if args[2]=="sources":
        for source in [art+"village",art+"locations",args[1]+"/art-source/hollow/field/stockade"]:
            for file in DirAccess.get_files_at(source):
                if file.ends_with(".png"):
                    var piece := Image.load_from_file(source+"/"+file)
                    save_pixels(dir,file.get_basename(),piece.get_region(piece.get_used_rect()),sizes)
        var wood := Image.load_from_file(out+"../crown.png")
        for i in 9:
            var tree := wood.get_region(Rect2i(i%3*224,floori(i/3.)*208,224,208))
            save_pixels(dir,"crown"+str(i),tree,sizes)
        var f := FileAccess.open(dir+"/sizes.json",FileAccess.WRITE)
        f.store_string(JSON.stringify(sizes))
    else:
        var layouts: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://field/areas.json"))
        for key in layouts:
            if not layouts[key].has("size"): continue
            var dims: Array = layouts[key].size
            var full := Image.create_from_data(dims[0],dims[1],false,Image.FORMAT_RGBA8,FileAccess.get_file_as_bytes(dir+"/"+key+".rgba"))
            full.convert(Image.FORMAT_RGB8)
            assert(full.save_webp(out+key+".webp",false)==OK)
            var depth := Image.create_from_data(dims[0],dims[1],false,Image.FORMAT_RGBA8,FileAccess.get_file_as_bytes(dir+"/"+key+".mask"))
            depth.convert(Image.FORMAT_RGB8)
            assert(depth.save_png(out+key+"-mask.png")==OK)
            full.resize(618,372,Image.INTERPOLATE_LANCZOS)
            assert(full.save_webp(out+key+"-map.webp",false)==OK)
        print("Finished three districts")
    quit()

func save_pixels(dir: String, key: String, source: Image, sizes: Dictionary) -> void:
    source.convert(Image.FORMAT_RGBA8)
    sizes[key]=[source.get_width(),source.get_height()]
    var f := FileAccess.open(dir+"/"+key+".asset",FileAccess.WRITE)
    f.store_buffer(source.get_data())
