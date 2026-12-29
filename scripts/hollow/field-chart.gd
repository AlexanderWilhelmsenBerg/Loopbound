extends SceneTree
## Cartographer's full survey. Include undiscovered fields only in the
## author preview. The journal and compass keep their normal quest filters.
const Vale := preload("res://field/vale.gd")
const Verge := preload("res://field/vale_edge.gd")
const Dressing := preload("res://field/vale_scenery.gd")

func _initialize() -> void:
    capture.call_deferred()

func capture() -> void:
    var out := OS.get_cmdline_user_args()[0]
    var chart := SubViewport.new()
    chart.size=Vector2i(Vale.plan.extent[0],Vale.plan.extent[1])
    chart.disable_3d=true
    chart.render_target_update_mode=SubViewport.UPDATE_ALWAYS
    root.add_child(chart)
    var map := Verge.new()
    map.scale=Vector2.ONE/Vale.SCALE
    chart.add_child(map)
    var world := Rect2(Vector2.ZERO,Vale.at(Vale.plan.extent))
    var ground: Texture2D = load(Vale.ART)
    map.draw.connect(func(): map.draw_texture_rect(ground,world,false))
    for area in Vale.plan.footprints: map.create_panel(area,false)
    var trees := Node2D.new()
    map.add_child(trees)
    trees.draw.connect(func(): Dressing.paint(trees,world,world.end,false,0.))
    for frame in 3: await RenderingServer.frame_post_draw
    var picture := chart.get_texture().get_image()
    picture.convert(Image.FORMAT_RGB8)
    var error := picture.save_png(out+"/fields.png")
    picture.resize(900,591,Image.INTERPOLATE_LANCZOS)
    picture.save_png(out+"/fields-small.png")
    chart.free()
    quit(error)
