extends SceneTree
## Capture reproducible views in play order for art review.
const MAP := preload("res://field/hollow.tscn")
const VIEWS := [
    ["camp",1910,1755,3],["fork",1550,1328,7],["oak",1934,1314,0],
    ["high",2444,1360,2],["low",2501,1457,0],["spring",3105,1133,7],
    ["thorns",1576,829,0],["bridge",898,1140,6],["gate",450,990,0],
    ["court",1144,423,0],["chest",1496,486,1],["return",1116,692,4],
    ["camp_bend",1710,1617,1],["landing",1289,1148,6],["ridge",1728,2042,4],["south",2348,1896,6],
]
func _initialize() -> void:
    take.call_deferred()

func save_view(dir: String, name: String) -> bool:
    for i in 4:
        await RenderingServer.frame_post_draw
    var frame := root.get_texture().get_image()
    return frame.save_png(dir.path_join(name+".png"))==OK

func take() -> void:
    var args := OS.get_cmdline_user_args()
    if args.is_empty() or not args[0].is_absolute_path() or DisplayServer.get_name()=="headless":
        quit(1)
        return
    var dir := args[0]
    if DirAccess.make_dir_recursive_absolute(dir)!=OK or not DirAccess.get_files_at(dir).is_empty():
        quit(1)
        return
    var scene := MAP.instantiate()
    scene.start_at_camp = true
    root.add_child(scene)
    scene.demo = true
    for v in VIEWS:
        scene.route.arrive(Vector2(v[1],v[2]),v[3])
        scene.route.upper = v[0] == "high"
        if v[0]=="fork": scene.route.discoveries.pack = true
        if v[0]=="thorns": scene.route.discoveries.spring = true
        if v[0]=="court": scene.route.discoveries.thorns = true
        if not scene.route.can_stand(scene.route.point,scene.route.upper):
            push_error("Unwalkable view "+v[0])
            quit(1)
            return
        if v[0] in ["bridge","high","south","low","fork"]:
            scene.route.motion.choose("Run")
            for _tick in 20:
                scene.route.motion.advance()
        scene.elapsed = 2.1
        scene.refresh()
        if not await save_view(dir,v[0]):
            quit(1)
            return
        if v[0] in ["camp","chest"]:
            scene.interact()
            for step in 36:
                if scene.route.performing():
                    break
                scene.route.tick(1.0/30,Vector2.ZERO,false)
            if not scene.route.performing():
                push_error("Could not approach "+v[0])
                quit(1)
                return
            for step in (24 if v[0]=="camp" else 38):
                scene.route.tick(1.0/30,Vector2.ZERO,false)
            scene.refresh()
            if not await save_view(dir,"search" if v[0]=="camp" else "chest_open"):
                quit(1)
                return
    # Render the designer overview at native world resolution, including
    # the two freestanding bridges and tree layers. Exclude the UI and hero.
    scene.overview = true
    scene.hud.hide()
    scene.avatar.hide()
    root.content_scale_aspect = Window.CONTENT_SCALE_ASPECT_KEEP
    root.content_scale_size = Vector2i(scene.Route.SIZE)
    scene.route.arrive(scene.Route.SIZE * 0.5, 0)
    scene.refresh()
    scene.camera.position = scene.Route.SIZE * 0.5
    for tick in 5:
        await RenderingServer.frame_post_draw
    var map := root.get_texture().get_image()
    if map.get_size()!=Vector2i(scene.Route.SIZE):
        push_error("Use a 16:9 capture window")
        quit(1)
        return
    map.resize(1280,768,Image.INTERPOLATE_LANCZOS)
    quit(0 if map.save_png(dir.path_join("overview.png"))==OK else 1)
