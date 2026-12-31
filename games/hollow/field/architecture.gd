extends Node2D
## A perspective window onto the houses, registered to the painted ground.
## The overview uses a fixed distance to every sill. In the street view
## the lens, sill heights and projected sprites share the terrain frame.
const BellView := preload("res://field/bell_view.gd")
var slope: BellView
var pose := -1.
const DISTANCE := 660.0
const DEPTH := .64
const TILT := -acos(DEPTH)
const JOINERY := preload("res://field/joinery.gdshader")
var scenery := preload("res://field/scenery.gd").new()
var view := SubViewport.new()
var lens := Camera3D.new()
# The second camera shares the stage's meshes, animations and visibility.
# Only the two field shaders interpret its extra visibility bit.
var order_view := SubViewport.new()
var order_lens := Camera3D.new()
var houses: Node3D
var paint := ShaderMaterial.new()
var plate := Sprite2D.new()
var footprints: Array[AABB] = []
var shadow_points: Array[PackedVector3Array] = []
var brook := preload("res://field/mill_brook.gd").new()
var flues := PackedVector3Array()
var forge: MeshInstance3D
var hearth := Vector2.ZERO
var sun := Vector2.ZERO
var opacity := 0.
var bounds := Rect2()

func setup(mask: Texture2D,area := "village_bellhollow", camera: BellView = null) -> void:
    slope = camera
    scenery.slope = camera
    view.transparent_bg = true
    view.own_world_3d = true
    view.render_target_update_mode = SubViewport.UPDATE_ALWAYS
    view.handle_input_locally = false
    add_child(view)
    lens.rotation.x = -PI/2
    lens.cull_mask = 1
    view.add_child(lens)
    order_view.transparent_bg = true
    order_view.world_3d = view.find_world_3d()
    order_view.handle_input_locally = false
    order_view.render_target_update_mode = SubViewport.UPDATE_WHEN_VISIBLE
    add_child(order_view)
    order_lens.cull_mask = 3
    order_view.add_child(order_lens)
    plate.centered = false
    plate.texture = view.get_texture()
    plate.material = ShaderMaterial.new()
    plate.material.shader = preload("res://field/ink.gdshader")
    add_child(plate)
    scenery.setup(view,area,mask)
    if area!="village_bellhollow": return
    houses = load("res://field/places/bellhollow.glb").instantiate()
    view.add_child(houses)
    paint.shader = JOINERY
    paint.set_shader_parameter("surfaces",mask)
    paint.set_shader_parameter("field_size",mask.get_size())
    var material: StandardMaterial3D = houses.get_child(0).mesh.surface_get_material(0)
    paint.set_shader_parameter("atlas",material.albedo_texture)
    for house: MeshInstance3D in houses.get_children():
        if house.name.begins_with("poll-smithy"): forge = house
        house.material_override = paint
        footprints.append(house.transform * house.get_aabb())
        var corners := {}
        for v: Vector3 in house.mesh.surface_get_arrays(0)[Mesh.ARRAY_VERTEX]:
            var point := house.transform * v
            point.z *= DEPTH
            corners[point.round()] = true
        shadow_points.append(PackedVector3Array(corners.keys()))
        house.position.z *= DEPTH
        if slope:
            house.position.y = slope.map.elevation_at(Vector2(house.position.x,house.position.z))
    brook.setup(houses)
    pose_houses()

func pose_houses() -> void:
    pose = slope.strength if slope else 0.
    flues.clear()
    for house: MeshInstance3D in houses.get_children():
        house.rotation.x = TILT+BellView.PROP_TILT*pose
        for cap in scenery.plan.flues.get(house.name.get_slice("_",0),[]):
            flues.append(house.to_global(Vector3(cap[0],cap[1],cap[2])))
    if slope: brook.seat_wheel()

# Project the actual chimney openings after the lens moves. Individual fires
# burn at different rates, but share the wind coming up from Mill Quay.
func smoke(canvas: Node2D,t: float,night: float) -> void:
    for cap in flues:
        if not bounds.grow(210.).has_point(Vector2(cap.x,cap.z)): continue
        var origin := bounds.position+lens.unproject_position(cap)
        var phase := cap.x*.071+cap.z*.023
        var heat := .75+.25*sin(phase+t*.16)
        for i in 13:
            var age := fposmod(t*(.27+.04*cos(phase))+phase+i/13.,1.)
            var wind := 26.+12.*sin(t*.55+cap.x*.002-1.5*age)
            var drift := age*(wind*age+6.*sin(phase-11.*age+t*1.6))
            var p := (origin+Vector2(drift,-age*(52.+24.*heat))).round()
            var alpha := (.47-.12*night)*heat*pow(1.-age,1.45)
            var radius := roundf(2.+age*(6.+1.5*sin(phase+i)))
            canvas.draw_rect(Rect2(p-Vector2(radius,2),Vector2(2*radius,4)),Color(.74,.77,.84,alpha))
            canvas.draw_rect(Rect2(p-Vector2(radius-1,4),Vector2(2*radius-2,6)),Color(1.,.97,.88,alpha))

func follow(focus: Vector2, size: Vector2, t := 0., night := 0.) -> void:
    if Vector2i(size)!=view.size:
        view.size = Vector2i(size)
        lens.set_perspective(rad_to_deg(2*atan(size.y*.5/DISTANCE)),10.,DISTANCE+400.)
    bounds = Rect2((focus-size*.5).floor(),size)
    var center := bounds.get_center()
    if slope:
        slope.aim(lens,size.y)
        if houses:
            slope.bind(paint)
            if pose!=slope.strength: pose_houses()
    else: lens.position = Vector3(center.x,DISTANCE,center.y)
    order_view.size = view.size
    order_lens.transform = lens.transform
    order_lens.set_perspective(lens.fov,lens.near,lens.far)
    plate.position = bounds.position
    scenery.follow(bounds,t,sun,night)
    if not houses: return
    brook.follow(scenery,bounds,t)
    paint.set_shader_parameter("corner",bounds.position)
    paint.set_shader_parameter("cast",sun)
    paint.set_shader_parameter("night",night)
    # Local pixel in the smithy elevation, just inside the firebox.
    hearth = (bounds.position+lens.unproject_position(forge.to_global(Vector3(-2,22,0)))).round()

func cast_shadows(direction: Vector2, strength: float) -> void:
    sun = direction
    opacity = strength
    queue_redraw()

func _draw() -> void:
    if houses: brook.draw(self,bounds,slope)
    if opacity<=.001: return
    scenery.shadows(self,bounds,sun,opacity)
    # Project the actual ridges, gables and chimney caps onto the street.
    for i in footprints.size():
        var box := footprints[i]
        var corner := Vector2(box.position.x,box.position.z*DEPTH)
        var size := Vector2(box.size.x,box.size.z*DEPTH)
        if not bounds.grow(box.size.y).intersects(Rect2(corner,size)): continue
        var points := PackedVector2Array()
        for p in shadow_points[i]:
            var cast := Vector2(p.x,p.z)+sun*p.y
            points.append(slope.project(cast) if slope else cast)
        var outline := Geometry2D.convex_hull(points)
        outline.resize(outline.size()-1) # The hull repeats the first vertex.
        draw_colored_polygon(outline,Color(.075,.07,.16,opacity))
