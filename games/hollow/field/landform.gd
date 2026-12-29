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
const FORD := Rect2(2055,932,260,115)
const WATERLINE := Vector2(3105,1066)
var rivers := preload("res://field/water/waterways.gd").new()
var render_scale := 1.
var region := false
var span := Vector2.ZERO
var mirror := Vector4.ZERO
var rings := PackedVector4Array()
var next_ring := 0
var last_step := [Vector2.INF,Vector2.INF]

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

func enter(key: String,art: Texture2D,mask: Texture2D,extent: Vector2,heights: Texture2D = null,ground: Image = null) -> void:
    var native := mask!=null
    paint.shader = preload("res://field/canopy.gdshader") if native else preload("res://field/trail.gdshader")
    region = key=="alder_vale"
    span = Vector2.ZERO
    render_scale = .5 if key=="village_bellhollow" else 1.
    scale = Vector2.ONE/render_scale
    if key=="village_bellhollow": paint.shader=preload("res://field/bellhollow.gdshader")
    paint.set_shader_parameter("terrain",art)
    paint.set_shader_parameter("size_px",extent)
    paint.set_shader_parameter("bellhollow",key=="village_bellhollow")
    paint.set_shader_parameter("sculpted",heights!=null)
    paint.set_shader_parameter("relief",heights)
    var lift: float = {"amulet_hollow":1.4,"village_bellhollow":.34,"bandit_camp":.63,
        "slate_quarry":1.5,"ridge_beacon":1.6,"wizard_tower_inner":0.}.get(key,1.)
    paint.set_shader_parameter("rise",lift)
    paint.set_shader_parameter("hollow",key=="amulet_hollow")
    last_step.fill(Vector2.INF)
    rings.resize(4)
    rings.fill(Vector4.ZERO)
    next_ring = 0
    paint.set_shader_parameter("rings",rings)
    if native and ground==null: ground = mask.get_image()
    rivers.enter(key,paint,ground,extent)
    if native:
        paint.set_shader_parameter("surfaces",mask)
        if key=="amulet_hollow":
            paint.set_shader_parameter("mere_flow",preload("res://field/water/mere.png"))
            paint.set_shader_parameter("cut_flow",preload("res://field/water/cut.png"))
    else:
        paint.set_shader_parameter("vale",key=="alder_vale")
        if key=="alder_vale":
            paint.set_shader_parameter("banks",load("res://field/places/alder_vale-ground.png"))
        paint.set_shader_parameter("ford",key in rivers.TRAILS)
        paint.set_shader_parameter("woods",key!="wizard_tower_inner")

func ripple(at: Vector2,t: float,strength: float) -> void:
    rings[next_ring] = Vector4(at.x,at.y,t,strength)
    next_ring = (next_ring+1)%rings.size()
    paint.set_shader_parameter("rings",rings)

# Walkable stones are dry. Place each disturbance at the nearest wet edge
# of the ford, and space steps by distance so standing still stays quiet.
func ford_step(actor: int,at: Vector2,ground: Image,t: float) -> void:
    if not FORD.has_point(at):
        last_step[actor] = at
        return
    var moved := at.distance_to(last_step[actor])
    if moved<17.: return
    last_step[actor] = at
    if moved>60.: return
    for reach in [6,12,18,24,30,36]:
        for offset in [Vector2.DOWN,Vector2.UP,Vector2.LEFT,Vector2.RIGHT,
                Vector2(.7,.7),Vector2(-.7,.7),Vector2(.7,-.7),Vector2(-.7,-.7)]:
            var p: Vector2 = at+offset*reach
            if ground.get_pixelv(Vector2i(p)).g>.7:
                ripple(p,t,.85)
                return

func follow(bounds: Rect2,t: float,sky: RefCounted) -> void:
    if bounds.size!=span:
        span=bounds.size
        # The approach changes the lens, never the render target allocation.
        if region:
            view.size = Vector2i(get_viewport_rect().size)
            scale = bounds.size/Vector2(view.size)
        else:
            view.size = Vector2i(bounds.size*render_scale)
        lens.set_perspective(rad_to_deg(2*atan(bounds.size.y*.5/RANGE)),10.,RANGE+190.)
        grid.size = ((bounds.size+Vector2(132,132))/STEP).ceil()*STEP
        grid.subdivide_width = roundi(grid.size.x/STEP)-1
        grid.subdivide_depth = roundi(grid.size.y/STEP)-1
    var p := bounds.get_center()
    position = bounds.position
    lens.position = Vector3(p.x,RANGE,p.y)
    tile.position = Vector3(snappedf(p.x,STEP),0,snappedf(p.y,STEP))
    paint.set_shader_parameter("clock",t)
    rivers.follow(paint,bounds,t,rings)
    mirror = rivers.mirror(sky)
    paint.set_shader_parameter("shine",mirror)
    if paint.get_shader_parameter("hollow")==true:
        paint.set_shader_parameter("spring_center",sky.spring_center)
    paint.set_shader_parameter("direction",sky.direction)
