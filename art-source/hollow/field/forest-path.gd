extends SceneTree
## Capture at identical survey points in the field. Pass an empty absolute directory after --.
const Field := preload("res://field/hollow.tscn")
const STOPS := {
    "layby": Vector2(350,764),
    "alder": Vector2(262,534),
    "bend": Vector2(764,419),
    "bank": Vector2(782,664),
    "yew": Vector2(1183,604),
    "pass": Vector2(800,224),
    "east": Vector2(1226,261),
    "fern": Vector2(397,934),
    "stool": Vector2(1309,218),
    "deer": Vector2(564,341),
    "kiln": Vector2(855,462),
    "slot": Vector2(564,341),
    "glade": Vector2(350,198),
    "hearth": Vector2(975,389),
    "fox": Vector2(864,648),
    "night": Vector2(1017,564)
}
const SCALE := 45./32.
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
    var hidden := "--hidden" in OS.get_cmdline_user_args()
    var cut := "--cut" in OS.get_cmdline_user_args()
    if cut or hidden or "--walk" in OS.get_cmdline_user_args():
        j.facts.wear_amulet = true
        j.facts.patrol = true
        j.learning.memory.old_stile = true
        j.witness("bess_lead","Bess","")
        j.witness("charcoal_sign","Cart","")
        j.tracked = "traveler"
        if hidden or cut: j.learning.memory.merge({"pack":true,"spring":true})
        if cut: j.learning.memory.watch = true
        var points := CUT if cut else (HOOFPRINTS if hidden else PATH)
        var site := "kiln_cut" if cut else ("deer_slot" if hidden else "")
        var destination := "cut_stool" if cut else ("windfall_caps" if hidden else "yew")
        var success: bool = await walk(field,folder,points,site,destination)
        field.free()
        quit(0 if success else 1)
        return
    j.learning.memory.merge({"pack":true,"spring":true,"watch":true})
    for name in STOPS:
        if name=="slot":
            j.witness("deer_slot","Tracks","")
            j.witness("kiln_cut","Charcoal","")
        if name=="night": field.elapsed = 179.
        var spot: Vector2 = STOPS[name]*SCALE
        if not r.can_stand(spot,false):
            push_error("Blocked "+name)
            field.free()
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
    Vector2(350,764),Vector2(392,764),Vector2(430,748),Vector2(461,720),Vector2(470,700),Vector2(469,676),
    Vector2(504,676),Vector2(558,688),Vector2(623,684),Vector2(682,689),Vector2(753,668),Vector2(825,650),
    Vector2(886,633),Vector2(948,595),Vector2(1027,576),Vector2(1064,551),Vector2(1100,532),
    Vector2(1143,524),Vector2(1180,541),Vector2(1168,570),Vector2(1176,594)
]
const HOOFPRINTS := [
    Vector2(647,342),Vector2(605,341),Vector2(580,345),Vector2(560,338),Vector2(548,331),
    Vector2(507,320),Vector2(475,308),Vector2(431,298),Vector2(397,301),Vector2(377,295),
    Vector2(367,282),Vector2(352,261),Vector2(326,245),Vector2(340,222),Vector2(357,200),
    Vector2(380,172)
]
const CUT := [
    Vector2(790,483),Vector2(817,476),Vector2(843,469),Vector2(861,463),
    Vector2(884,450),Vector2(892,431),Vector2(919,405),Vector2(945,394),Vector2(990,386),
    Vector2(1014,367),Vector2(1039,337),Vector2(1048,312),Vector2(1037,290),Vector2(1017,267),
    Vector2(1006,229),Vector2(1048,251),Vector2(1091,255),Vector2(1132,249),Vector2(1161,251),
    Vector2(1191,252),Vector2(1238,262),Vector2(1268,260),Vector2(1284,241)
]

func walk(field,folder: String,points: Array,site: String,destination: String) -> bool:
    var hidden := not site.is_empty()
    var pause_until := 0
    var r = field.route
    var render := DisplayServer.get_name()!="headless"
    var file: FileAccess
    r.arrive(points[0]*SCALE,6)
    if render:
        file = FileAccess.open(folder.path_join("walk.rgb"),FileAccess.WRITE)
        field.refresh()
        for i in 6: await RenderingServer.frame_post_draw
    var frame := 0
    var leg := 0
    var finish := 0
    while frame<1600:
        var stick := Vector2.ZERO
        if leg==0:
            if frame>=24: leg+=1
        elif hidden and leg==4 and frame>=pause_until and site not in r.journey.learning.memory:
            if pause_until==0:
                pause_until=frame+26
            elif r.near()!=site or r.interact().is_empty():
                push_error("Missed the prints at "+str(r.point))
                return false
            else:
                pause_until=frame+24
        elif leg<points.size() and frame>=pause_until:
            stick = r.point.direction_to(points[leg]*SCALE)
            if r.point.distance_to(points[leg]*SCALE)<5.:
                leg+=1
                if hidden and leg==4:
                    stick = Vector2.ZERO
                elif leg==points.size():
                    stick = Vector2.ZERO
                    finish = frame+60
                else:
                    stick = r.point.direction_to(points[leg]*SCALE)
        var before: Vector2 = r.point
        r.tick(1./30.,stick,not hidden or site=="kiln_cut")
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
            return r.near()==destination
    return false
