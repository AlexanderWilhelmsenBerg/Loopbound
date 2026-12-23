extends SceneTree
## Requires a display driver. Sample still poses, so a moving actor, flame
## sprite or flowing water cannot satisfy the illumination checks.
const MAP := preload("res://field/hollow.tscn")
var scene
var errors := 0

func _initialize() -> void:
    run.call_deferred()

func check(ok: bool, label: String) -> void:
    if not ok:
        errors += 1
        push_error(label)

func sample(t: float) -> Image:
    scene.elapsed = t
    scene.refresh()
    for i in 3:
        await RenderingServer.frame_post_draw
    return root.get_texture().get_image()

func difference(a: Image, b: Image, area: Rect2i) -> float:
    var total := 0.0
    for x in range(area.position.x,area.end.x):
        for y in range(area.position.y,area.end.y):
            var d := a.get_pixel(x,y)-b.get_pixel(x,y)
            total += absf(d.r)+absf(d.g)+absf(d.b)
    return total*255.0/(3*area.get_area())

func run() -> void:
    if DisplayServer.get_name()=="headless":
        push_error("Run this test with the Compatibility renderer and a display driver.")
        quit(1)
        return
    scene = MAP.instantiate()
    scene.start_at_camp = true
    root.add_child(scene)
    scene.set_process(false)
    root.content_scale_aspect = Window.CONTENT_SCALE_ASPECT_KEEP
    var first := await sample(2.1)
    var second := await sample(7.8)
    check(first.get_size()==Vector2i(640,360),"Native camera size")
    for pair in [["dirt",Rect2i(202,38,60,22)],["crown",Rect2i(60,95,80,30)],
            ["Kestrel",Rect2i(313,165,12,34)]]:
        var change := difference(first,second,pair[1])
        print(pair[0]," average channel change ",snappedf(change,.1))
        check(change>2.0, "Expected sunlight on "+pair[0])
    check(difference(first,second,Rect2i(604,23,13,13))<1.5,"HUD excluded from light pass")

    scene.lighting.material_pass.set_shader_parameter("mist",0.)
    var clear := await sample(7.8)
    check(difference(clear,second,Rect2i(28,127,168,96))>1.0,"Hollow mist reaches the treeline")
    check(difference(clear,second,Rect2i(306,154,28,64))<.05,"Keep the hero clear")
    check(difference(clear,second,Rect2i(16,16,163,75))<.05,"Mist stays below the HUD")
    scene.lighting.material_pass.set_shader_parameter("mist",1.)
    var freeze := InputEventKey.new()
    freeze.keycode = KEY_F
    freeze.pressed = true
    scene._unhandled_input(freeze)
    scene._process(.5)
    var frozen := await sample(scene.elapsed)
    check(scene.elapsed==7.8 and frozen.get_data()==second.get_data(),"Still scenery holds the displayed frame")
    scene._unhandled_input(freeze)
    scene._process(.5)
    check(scene.elapsed>7.8, "Unfreeze resumes the same clock")

    scene.route.arrive(Vector2(2444,1360),2)
    scene.route.upper = true
    var high := await sample(2.1)
    var dim := await sample(7.8)
    check(difference(high,dim,Rect2i(150,172,112,40))>3,"Moving sunlight on the high deck")
    # Isolate each local light without changing time, water or actor poses.
    for i in scene.lighting.SOURCES.size():
        var pos: Vector2 = scene.lighting.SOURCES[i]
        scene.route.arrive(pos+Vector2(55,42),0)
        var lit := await sample(2.1)
        var lamps: PackedVector4Array = scene.lighting.lights.duplicate()
        lamps[i].w = 0
        scene.lighting.material_pass.set_shader_parameter("sources",lamps)
        for tick in 3:
            await RenderingServer.frame_post_draw
        var dark := root.get_texture().get_image()
        var delta := difference(lit,dark,Rect2i(281,136,30,34))
        print("Local light ",i," average channel change ",snappedf(delta,.1))
        check(delta>4.0,"Local light reaches surrounding terrain")
    print("Lighting failures: ",errors)
    quit(1 if errors else 0)
