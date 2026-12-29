extends SceneTree
## Render the placement example from the current game, without loading a save.
const FIELD := preload("res://field/hollow.tscn")
const Grove := preload("res://field/woodland.gd")
const INK := Color("12212a")
const MINT := Color("aef3c4")
const GOLD := Color("ffe39f")

func _initialize() -> void:
    capture.call_deferred()

func capture() -> void:
    var field := FIELD.instantiate()
    field.start_at_camp = true
    field.demo = true
    root.add_child(field)
    field.set_process(false)
    field.hud.hide()
    field.route.journey.learning.fungi = 3
    field.route.discoveries.pack = true
    field.route.travel("amulet_hollow")
    # Face the study point from a little farther east so the trunk stays visible.
    field.route.arrive(field.route.PATCH + Vector2(35,0), 7)
    if not field.route.can_stand(field.route.point, false) or field.route.near() != "camp_caps":
        push_error("Check the camp approach")
        quit(1)
        return
    field.elapsed = 15.0
    field.refresh()
    for frame in 5:
        await RenderingServer.frame_post_draw
    var layer := CanvasLayer.new()
    root.add_child(layer)
    var key := Node2D.new()
    layer.add_child(key)
    key.draw.connect(annotate.bind(key, field))
    await RenderingServer.frame_post_draw
    var image := root.get_texture().get_image()
    var path := OS.get_cmdline_user_args()[0].path_join("camp.png")
    quit(0 if image.get_size() == Vector2i(640,360) and image.save_png(path) == OK else 1)

func callout(c: Node2D, title: String, at: Vector2, corner: Vector2, tint: Color) -> void:
    var font := ThemeDB.fallback_font
    var box := Rect2(corner, Vector2(ceilf(font.get_string_size(title,HORIZONTAL_ALIGNMENT_LEFT,-1,15).x)+24,30))
    var elbow := Vector2(box.get_center().x,at.y)
    if absf(elbow.x-at.x) < 16:
        elbow = Vector2(at.x,box.get_center().y)
    var line := PackedVector2Array([at,elbow,box.get_center()])
    c.draw_polyline(line,INK,3)
    c.draw_polyline(line,tint,1)
    c.draw_circle(at,4,INK)
    c.draw_circle(at,2,tint)
    c.draw_rect(box,INK)
    c.draw_rect(Rect2(corner,Vector2(3,30)),tint)
    c.draw_string(font,corner+Vector2(13,20),title,HORIZONTAL_ALIGNMENT_LEFT,-1,15,tint)

func annotate(c: Node2D, field: Node) -> void:
    var origin: Vector2 = Vector2(320,180)-field.camera.position
    var roads: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://field/roads.json"))
    for name in ["Camp north","Camp green"]:
        var road: Array = roads[name]
        for i in range(1,road.size()-1):
            var a := origin+Vector2(road[i][0],road[i][1])
            var b := origin+Vector2(road[i+1][0],road[i+1][1])
            c.draw_dashed_line(a,b,INK,3,6)
            c.draw_dashed_line(a,b,GOLD,1,6)
    var bed := Rect2(origin+Grove.CAMP_BED-Vector2(23,9),Vector2(47,19))
    c.draw_rect(bed,INK,false,3)
    c.draw_rect(bed,MINT,false,1)
    callout(c,"Moss bed",bed.position+Vector2(0,9),Vector2(86,71),MINT)
    callout(c,"Tree root",origin+Vector2(Grove.CAMP[0],Grove.CAMP[1]),Vector2(241,29),MINT)
    callout(c,"Study point",origin+field.route.PATCH,Vector2(111,263),GOLD)
    var turn: Array = roads["Camp north"][5]
    callout(c,"Clear path",origin+Vector2(turn[0],turn[1]),Vector2(488,190),GOLD)
