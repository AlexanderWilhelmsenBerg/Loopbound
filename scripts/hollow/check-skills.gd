extends SceneTree
## Check the release compressor, including punctuation and multibyte text.
func _initialize() -> void:
    var packed := FileAccess.open_compressed(OS.get_cmdline_user_args()[0], FileAccess.READ)
    var original := FileAccess.get_file_as_string("res://data.pandora")
    if not packed or original.is_empty() or packed.get_as_text()!=original:
        push_error("The exported skill database differs from the authored source")
        quit(1)
        return
    print("Verified compressed skill database")
    quit(0)
