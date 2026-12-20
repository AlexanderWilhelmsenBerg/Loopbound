extends SceneTree
## Godot handles texture I/O for the offline Node terrain brush.
func _initialize() -> void:
    var args := OS.get_cmdline_user_args()
    var source := args[0]
    var cache := args[1]
    var dest := args[2]
    for name in ["hollow", "watch", "ruins"]:
        var image := Image.load_from_file(source.path_join(name + ".webp"))
        image.convert(Image.FORMAT_RGBA8)
        assert(image.get_size() == Vector2i(1536, 1024))
        var f := FileAccess.open(cache.path_join(name), FileAccess.WRITE)
        f.store_buffer(image.get_data())
        f.close()
    var output := []
    var status := OS.execute("node", [source.path_join("terrain.mjs"), cache], output, true)
    if status != 0:
        printerr(output)
        quit(1)
        return
    for piece in [["ground", 3840, 2304], ["surfaces", 3840, 2304], ["crown", 624, 224]]:
        var data := FileAccess.get_file_as_bytes(cache.path_join(piece[0]))
        var image := Image.create_from_data(piece[1], piece[2], false, Image.FORMAT_RGBA8, data)
        if image.save_png(dest.path_join(piece[0] + ".png")) != OK:
            quit(1)
            return
    quit()
