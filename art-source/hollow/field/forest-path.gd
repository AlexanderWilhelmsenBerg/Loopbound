extends SceneTree
## Capture at identical survey points in the field. Pass an empty absolute directory after --.
const Field := preload("res://field/hollow.tscn")
const STOPS := {
    "layby": Vector2(112,174), "alder": Vector2(121,86),
    "bend": Vector2(166,112), "bank": Vector2(214,96),
    "yew": Vector2(268,140), "pass": Vector2(232,65),
    "east": Vector2(292,66), "fork": Vector2(146,125)
}

func _initialize() -> void:
    run.call_deferred()

func run() -> void:
    var folder := OS.get_cmdline_user_args()[0]
    if not folder.is_absolute_path() or DirAccess.make_dir_recursive_absolute(folder)!=OK or not DirAccess.get_files_at(folder).is_empty():
        push_error("Choose an empty absolute output folder.")
        quit(1)
        return
    var field = Field.instantiate()
    field.demo = true
    root.add_child(field)
    field.hud.hide()
    var r = field.route
    var j = r.journey
    j.day.bind_amulet()
    j.facts.path_open = true
    j.visited.assign(["orchard_row",j.HOLLOW,"forest_path"])
    r.travel("forest_path")
    field.elapsed = 26.
    j.day.minutes = 104.
    if "--walk" in OS.get_cmdline_user_args():
        j.facts.wear_amulet = true
        j.facts.patrol = true
        j.learning.memory.old_stile = true
        j.witness("bess_lead","Bess","")
        j.witness("charcoal_sign","Cart","")
        j.tracked = "traveler"
        var success: bool = await walk(field,folder)
        field.free()
        quit(0 if success else 1)
        return
    for name in STOPS:
        var spot: Vector2 = STOPS[name]*3
        if not r.can_stand(spot,false):
            push_error("Blocked "+name)
            quit(1)
            return
        r.arrive(spot,6 if name in ["layby","alder"] else 2)
        field.refresh()
        for i in 6: await RenderingServer.frame_post_draw
        root.get_texture().get_image().save_png(folder.path_join(name+".png"))
    field.free()
    quit()

# Approach with the same eight stick headings as the game. Release before
# the yew to allow for the last step. The marks come from the live quest.
const PATH := [
    Vector2(110,172),Vector2(117,172),Vector2(122,167),Vector2(122,158),
    Vector2(116,152),Vector2(116,141),Vector2(126,131),Vector2(135,131),
    Vector2(141,125),Vector2(151,125),Vector2(155,129),Vector2(173,129),
    Vector2(203,99),Vector2(212,99),Vector2(215,96),Vector2(247,96),
    Vector2(253,90),Vector2(278,90),Vector2(284,96),Vector2(284,112),
    Vector2(270,126),Vector2(270,135)
]

func walk(field,folder: String) -> bool:
    var r = field.route
    var render := DisplayServer.get_name()!="headless"
    var file: FileAccess
    r.arrive(PATH[0]*3,6)
    if render:
        file = FileAccess.open(folder.path_join("walk.rgb"),FileAccess.WRITE)
        field.refresh()
        for i in 6: await RenderingServer.frame_post_draw
    var frame := 0
    var leg := 0
    var finish := 0
    while frame<900:
        var stick := Vector2.ZERO
        if leg==0:
            if frame>=24: leg+=1
        elif leg<PATH.size():
            stick = PATH[leg-1].direction_to(PATH[leg])
            if (PATH[leg]*3-r.point).dot(stick)<=.55:
                leg+=1
                if leg==PATH.size():
                    stick = Vector2.ZERO
                    finish = frame+60
                else:
                    stick = PATH[leg-1].direction_to(PATH[leg])
        var before: Vector2 = r.point
        r.tick(1./30.,stick,false)
        if stick!=Vector2.ZERO and (r.point-before).dot(stick)<.1:
            push_error("Blocked at "+str(before))
            return false
        field.elapsed+=1./30.
        r.journey.day.minutes=field.elapsed*4.
        if render:
            field.refresh()
            await RenderingServer.frame_post_draw
            var view := root.get_texture().get_image()
            view.convert(Image.FORMAT_RGB8)
            if view.get_size()!=Vector2i(640,360) or not file.store_buffer(view.get_data()):
                push_error("Expected 640x360 output and a writable directory")
                return false
        frame+=1
        if frame==finish:
            print("Tracking walk ",frame," frames, end ",r.point," at ",r.near())
            return r.near()=="yew"
    return false
