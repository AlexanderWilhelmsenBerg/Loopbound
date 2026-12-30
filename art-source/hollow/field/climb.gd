extends SceneTree
## A continuous controller walk for comparing the cameras. Render with
## --fixed-fps 30 --resolution 640x360 --disable-vsync --script ... -- <empty folder>
## Use --steps or --cart to replay the tested Bell Court routes. Remain
## at the destination after arrival while the village clock continues.
## The raw 640x360 RGB24 frames go straight to ffmpeg without a lossy intermediate.
const Controller := preload("res://field/hollow.gd")
const PATH := [
    Vector2(300,3100),Vector2(572,3100),Vector2(602,3070),Vector2(602,2860),
    Vector2(642,2820),Vector2(642,2750),Vector2(700,2692),Vector2(700,2570),
    Vector2(740,2530),Vector2(1120,2530),Vector2(1120,2160),Vector2(1160,2120),
    Vector2(1160,1989),Vector2(1112,1941),Vector2(1112,1850),Vector2(1062,1800),
    Vector2(865,1800),Vector2(822,1757),Vector2(822,1668),Vector2(858,1632),
    Vector2(765,1539),Vector2(765,1405),Vector2(907,1263),Vector2(907,1030),
    Vector2(867,990),Vector2(745,990),Vector2(683,928),Vector2(683,759),
    Vector2(732,710),Vector2(732,600),Vector2(784,548),Vector2(784,497),Vector2(550,497)]
const DT := 1./30.

func _initialize() -> void:
    record.call_deferred()

func record() -> void:
    var args := OS.get_cmdline_user_args()
    if args.is_empty() or not args[0].is_absolute_path() or DirAccess.make_dir_recursive_absolute(args[0])!=OK or not DirAccess.get_files_at(args[0]).is_empty():
        push_error("Choose an empty output folder")
        quit(1)
        return
    var field: Controller = preload("res://field/hollow.tscn").instantiate()
    field.demo = true
    field.tilt_village = "--level" not in args
    root.add_child(field)
    field.hud.hide()
    root.content_scale_aspect = Window.CONTENT_SCALE_ASPECT_KEEP
    var r := field.route
    r.journey.day.bind_amulet()
    r.travel("village_bellhollow")
    var path: Array = PATH
    var through := 0
    for way in ["steps","cart","west"]:
        if "--"+way in args:
            path = preload("res://field/verify_districts.gd").COURT[way]
            through = 660 if way!="west" else 960
    r.arrive(path[0],0 if through else 2)
    field.elapsed = 7. if through else 18.
    r.journey.day.minutes = field.elapsed*4.
    field.refresh()
    var trace := FileAccess.open(args[0].path_join("trace.csv"),FileAccess.WRITE)
    var render := DisplayServer.get_name()!="headless"
    var movie: FileAccess
    if render:
        movie = FileAccess.open(args[0].path_join("walk.rgb"),FileAccess.WRITE)
        for warmup in 4: await RenderingServer.frame_post_draw
    var frame := 0
    for leg in range(1,path.size()+1):
        var waiting := leg==path.size()
        var goal: Vector2 = path.back() if waiting else path[leg]
        var direction: Vector2 = Vector2.ZERO if waiting else path[leg-1].direction_to(goal)
        while (frame<through if waiting else (goal-r.point).dot(direction)>.5):
            var prior := r.point
            r.tick(DT,direction,false)
            if (not waiting and (r.point-prior).dot(direction)<.1) or r.journey.area!="village_bellhollow":
                push_error("Route interrupted at %s"%prior)
                quit(1)
                return
            field.update_wren(DT)
            field.elapsed += DT
            r.journey.day.minutes = field.elapsed*4.
            r.journey.streets.update(r.journey.day)
            trace.store_line("%d,%.4f,%.4f,%.3f"%[frame,r.point.x,r.point.y,r.journey.elevation_at(r.point)])
            if render:
                field.refresh()
                await RenderingServer.frame_post_draw
                var view := root.get_texture().get_image()
                view.convert(Image.FORMAT_RGB8)
                if view.get_size()!=Vector2i(640,360) or not movie.store_buffer(view.get_data()):
                    push_error("Could not record native field")
                    quit(1)
                    return
            frame += 1
        if not waiting: print("Frame ",frame," at ",r.point)
    print("Climb complete at 30 fps")
    quit()
