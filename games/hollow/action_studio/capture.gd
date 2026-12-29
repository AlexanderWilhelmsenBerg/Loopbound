extends SceneTree
## Offline Godot recording. Pass a destination folder and stills, film or turns.
const Studio := preload("res://action_studio/studio.gd")
const FPS := 30
const ACTIONS := [
    ["Walk", 3, 0, 3], ["Run", 2, 0, 4], ["Sneak", 5, 0, 2], ["Write", 3, 0, 2],
    ["ManaControl", 4, 0, 2], ["Glyphs", 3, 0, 2], ["Glyphs", 5, 1, 1], ["Glyphs", 2, 2, 1],
    ["Glyphs", 3, 3, 1], ["Evocation", 2, 0, 2], ["Evocation", 5, 1, 2], ["Evocation", 3, 2, 1],
    ["Evocation", 2, 3, 1], ["Evocation", 5, 4, 1], ["Evocation", 6, 5, 1], ["Evocation", 3, 6, 1],
    ["Life", 4, 0, 2], ["Magitek", 3, 0, 2], ["ManaFusion", 5, 0, 2], ["Transmutation", 3, 0, 2]
]
var studio := Studio.new()
var number := 0
var folder: String

func _initialize() -> void:
    record.call_deferred()

func screenshot(path: String, full := false) -> void:
    await RenderingServer.frame_post_draw
    var pic := root.get_texture().get_image()
    if not full:
        pic = pic.get_region(Rect2i(0, 0, 1024, 432))
    if pic.save_png(path) != OK:
        push_error(path)
        quit(1)

func frame(t: float) -> void:
    studio.seek(t)
    await screenshot(folder + "/%04d.png" % number)
    number += 1

func record() -> void:
    var args := OS.get_cmdline_user_args()
    folder = args[0] + "/" + args[1]
    DirAccess.make_dir_recursive_absolute(folder)
    root.content_scale_mode = Window.CONTENT_SCALE_MODE_DISABLED
    root.size = Vector2i(1024, 640)
    root.add_child(studio)
    studio.playing = false
    await process_frame
    await process_frame
    if args[1] == "stills":
        studio.seek(0.28)
        await screenshot(args[0] + "/studio.png", true)
    studio.panel.hide()
    if args[1] == "turns":
        for action in Studio.Actor.POSES:
            for d in 8:
                studio.choose(action, d)
                for f in roundi(FPS * studio.leads[0].duration()):
                    await frame(float(f) / FPS)
    else:
        for entry in ACTIONS:
            studio.choose(entry[0], entry[1], entry[2])
            var duration := studio.leads[0].duration()
            if args[1] == "stills":
                var t := 0.71 if entry[0] in ["Glyphs", "Evocation"] else 0.21
                studio.seek(duration * t)
                await screenshot(folder + "/%s%d.png" % [entry[0],entry[2]])
            else:
                for f in roundi(FPS * duration * entry[3]):
                    await frame(float(f) / FPS)
        # Reuse the body clock while changing only the spell settings.
        if args[1] == "film":
            studio.choose("Write", 3)
            studio.set_fx("Glyphs", 2)
            for f in 80:
                await frame(float(f) / FPS)
            studio.choose("Life", 4)
            studio.set_fx("ManaControl")
            for f in 100:
                studio.settings[0].value = 87.0 * f / 99.0
                studio.settings[1].value = 70.0 + f
                studio.settings[2].value = 40.0 + f * 0.6
                await frame(float(f) / FPS)
    print("Saved ", number if number else ACTIONS.size(), " samples in ", folder)
    quit()
