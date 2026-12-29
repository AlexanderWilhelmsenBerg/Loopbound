extends SceneTree
## Offline study only. Pass an existing output folder after -- to save frames.
const Field := preload("res://field/hollow.tscn")
const FPS := 30.
const FRAMES := 420
var g=Field.instantiate()
var output := OS.get_cmdline_user_args()[0]
var preview := "stills" in OS.get_cmdline_user_args()

func _initialize() -> void:
    run.call_deferred()

func pose(frame: int) -> void:
    var sec := frame/FPS
    var t: float = sec
    g.spray.study_seconds=minf(t,g.spray.FILL_DURATION)
    var solar := 4.+sec
    g.elapsed=t
    g.hud.visible=false
    g.route.journey.day.minutes=solar
    g.refresh()
    var center:=Vector2(3112,955)
    var view:=Rect2(center-Vector2(320,180),Vector2(640,360))
    g.camera.position=center
    g.lighting.update_light(t,view,false,solar/4.)
    g.land.follow(view,t,g.lighting.sky)
    g.birds.update(g.active_area,t,view,g.lighting.cast,g.lighting.sky.night)
    g.camera.force_update_scroll()

func run() -> void:
    root.add_child(g)
    g.spray.rise.set_shader_parameter("basin_depth",load("res://field/water/basin_depth.png"))
    g.set_process(false)
    root.content_scale_aspect=Window.CONTENT_SCALE_ASPECT_KEEP
    var j=g.route.journey
    for step in j.quests.orchard.steps: j.complete(step)
    g.route.travel(j.HOLLOW)
    for step in j.quests.rescue.steps:
        j.complete(step)
        if step.id=="pack": break
    j.clasp=j.sites.moss
    g.route.arrive(Vector2(3104,1118),0)
    pose(0)
    for i in 4: await RenderingServer.frame_post_draw
    for frame in FRAMES:
        if preview and frame not in [0,29,40,54,68,85,108,135,170,210,300,390]: continue
        pose(frame)
        await RenderingServer.frame_post_draw
        var image:=root.get_texture().get_image()
        if image.save_png(output.path_join("%04d.png"%frame))!=OK:
            quit(2)
            return
    g.free()
    quit()
