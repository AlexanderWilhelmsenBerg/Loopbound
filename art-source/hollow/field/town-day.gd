extends SceneTree
## Each cut uses real positions from the street graph at the indicated
## time. Keep the field clock and animation advancing at player speed.
const Field := preload("res://field/hollow.tscn")
const CLIPS := [
    ["old_mill","Old Mill","The jam on the fourth turn",[550,421],126,615],
    ["old_mill","Old Mill","One wheel, running free",[550,421],101,625],
    ["village_bellhollow","Northfields","Gathering ears of wheat",[700,880],90,475],
    ["village_bellhollow","Well Market","Bread, flowers and fresh fish",[1179,2401],143,543],
    ["village_bellhollow","The stables","Tavi and the stable hand",[1724,3070],98,585],
    ["village_bellhollow","Mill Quay","Mending a net beside Ivo",[463,3140],110,616],
    ["village_bellhollow","The archive","The student and Sema",[1720,2077],96,675],
    ["village_bellhollow","Well Market","The midday crowd",[1162,2436],103,744],
    ["village_bellhollow","Swallow Lane","Mending by the washing line",[2832,2389],92,800],
    ["village_bellhollow","The barracks","A salute for Garran",[1990,1744],105,1005],
    ["village_bellhollow","The Copper Bell","The evening shift",[2080,2070],130,1110]
]

const SUPPER := [
    ["village_bellhollow","The Copper Bell","Before the supper rush",[2050,2070],66,844],
    ["village_bellhollow","The Copper Bell","The first tables fill",[2050,2070],90,1136],
    ["village_bellhollow","The Copper Bell","Eleven places for supper",[2050,2070],150,1164],
    ["village_bellhollow","East wall","Above the orchard lane",[2776,1796],69,860],
    ["village_bellhollow","South wall","The turn above the river",[2680,2705],72,620],
    ["village_bellhollow","South gate","The road to the quay",[1188,2982],63,665]
]

func _initialize() -> void:
    run.call_deferred()

func run() -> void:
    var folder := OS.get_cmdline_user_args()[0]
    if not folder.is_absolute_path() or DirAccess.make_dir_recursive_absolute(folder)!=OK or not DirAccess.get_files_at(folder).is_empty():
        push_error("Choose a new capture directory")
        quit(1)
        return
    var record := not OS.get_cmdline_user_args().has("--stills")
    var file: FileAccess
    if record:
        file=FileAccess.open(folder.path_join("tour.rgb"),FileAccess.WRITE)
        if file==null:
            quit(1)
            return
    var scene = Field.instantiate()
    root.add_child(scene)
    scene.set_process(false)
    scene.hud.hide()
    var r = scene.route
    var j = r.journey
    j.day.bind_amulet()
    j.facts.merge({"wear_amulet":true,"path_open":true,"scroll_manaControl_visit":true,"pack":true})
    var supper := OS.get_cmdline_user_args().has("--supper")
    var clips := SUPPER if supper else CLIPS
    for i in clips.size():
        var shot: Array = clips[i]
        if shot[0]!=j.area: r.travel(shot[0])
        if i==1 and not supper: j.facts.merge({"scroll_manaControl_trial":true,"mill_done":true})
        scene.elapsed=6.48 if i<2 and not supper else 35.+i
        j.day.minutes=fposmod(shot[5]-j.day.START,j.day.DAY)
        var at := Vector2(shot[3][0],shot[3][1])
        if not r.can_stand(at,false):
            push_error("Check footing in "+shot[1])
            quit(1)
            return
        r.arrive(at,6)
        scene.refresh()
        for n in 5: await RenderingServer.frame_post_draw
        for tick in shot[4]:
            if record or tick==41:
                scene.refresh()
                await RenderingServer.frame_post_draw
                var image := root.get_texture().get_image()
                if tick==41: image.save_png(folder.path_join(str(i)+".png"))
                image.convert(Image.FORMAT_RGB8)
                if image.get_size()!=Vector2i(640,360) or (record and not file.store_buffer(image.get_data())):
                    push_error("Check capture size and free space")
                    quit(1)
                    return
            scene.elapsed+=1./30.
            j.day.spend(1./30.)
        print(shot[1],"  ",shot[2])
    scene.free()
    quit()
