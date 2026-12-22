extends Sprite2D
## A camera-sized window on a world-aligned height field. Retain the original
## plan coordinates for pathfinding and for the two storeys of the trestle.
const RANGE := 2340.
const STEP := 12.
var view := SubViewport.new()
var lens := Camera3D.new()
var tile := MeshInstance3D.new()
var grid := PlaneMesh.new()
var paint := ShaderMaterial.new()

func _ready() -> void:
    centered = false
    view.own_world_3d = true
    view.handle_input_locally = false
    view.render_target_update_mode = SubViewport.UPDATE_ALWAYS
    add_child(view)
    view.add_child(lens)
    lens.rotation.x = -PI/2
    view.add_child(tile)
    tile.mesh = grid
    tile.extra_cull_margin = 110
    tile.material_override = paint
    texture = view.get_texture()

func enter(key: String,art: Texture2D,mask: Texture2D,extent: Vector2,heights: Texture2D = null) -> void:
    var native := mask!=null
    paint.shader = preload("res://field/canopy.gdshader") if native else preload("res://field/trail.gdshader")
    paint.set_shader_parameter("terrain",art)
    paint.set_shader_parameter("size_px",extent)
    paint.set_shader_parameter("bellhollow",key=="village_bellhollow")
    paint.set_shader_parameter("sculpted",heights!=null)
    paint.set_shader_parameter("relief",heights)
    var lift: float = {"amulet_hollow":1.4,"village_bellhollow":.34,"bandit_camp":.63,
        "slate_quarry":1.5,"ridge_beacon":1.6,"wizard_tower_inner":0.}.get(key,1.)
    paint.set_shader_parameter("rise",lift)
    paint.set_shader_parameter("hollow",key=="amulet_hollow")
    if native:
        paint.set_shader_parameter("surfaces",mask)
    else:
        paint.set_shader_parameter("ford",key in ["bell_relay","old_mill","witch_clearing"])
        paint.set_shader_parameter("woods",key!="wizard_tower_inner")

func follow(bounds: Rect2,t: float,sky: RefCounted) -> void:
    if Vector2i(bounds.size)!=view.size:
        view.size = Vector2i(bounds.size)
        lens.set_perspective(rad_to_deg(2*atan(bounds.size.y*.5/RANGE)),10.,RANGE+190.)
        grid.size = ((bounds.size+Vector2(132,132))/STEP).ceil()*STEP
        grid.subdivide_width = roundi(grid.size.x/STEP)-1
        grid.subdivide_depth = roundi(grid.size.y/STEP)-1
    var p := bounds.get_center()
    position = bounds.position
    lens.position = Vector3(p.x,RANGE,p.y)
    tile.position = Vector3(snappedf(p.x,STEP),0,snappedf(p.y,STEP))
    paint.set_shader_parameter("clock",t)
    paint.set_shader_parameter("shine",sky.reflection)
    paint.set_shader_parameter("direction",sky.direction)
