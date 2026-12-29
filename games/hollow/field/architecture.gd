extends Node2D
## A perspective window onto the houses, registered to the painted ground.
## Depth is measured from the sill towards the overhead camera.
const Town := preload("res://field/bellhollow.gd")
const DISTANCE := 660.
const TOWN_DISTANCE := 1520.
var distance := DISTANCE
var scenery := preload("res://field/scenery.gd").new()
var view := SubViewport.new()
var lens := Camera3D.new()
var houses: Node3D
var paint := ShaderMaterial.new()
var plate := Sprite2D.new()
var footprints: Array[AABB] = []
var shadow_points: Array[PackedVector3Array] = []
var forge: MeshInstance3D
var hearth := Vector2.ZERO
var sun := Vector2.ZERO
var opacity := 0.
var bounds := Rect2()

func setup(mask: Texture2D,area := "village_bellhollow") -> void:
    view.transparent_bg = true
    view.own_world_3d = true
    view.render_target_update_mode = SubViewport.UPDATE_ALWAYS
    view.handle_input_locally = false
    add_child(view)
    lens.rotation.x = -PI/2
    view.add_child(lens)
    plate.centered = false
    plate.texture = view.get_texture()
    plate.material = ShaderMaterial.new()
    plate.material.shader = preload("res://field/ink.gdshader")
    add_child(plate)
    if area!=Town.KEY:
        scenery.setup(view,area,mask)
        return
    view.add_child(scenery.root)
    distance = TOWN_DISTANCE
    plate.material = null
    plate.scale = Vector2(2,2)
    for light in Town.roofs.lamps: scenery.lamps.append(Town.world(light))
    houses = Node3D.new()
    view.add_child(houses)
    paint.shader = preload("res://field/bell_house.gdshader")
    paint.set_shader_parameter("atlas",load(Town.ART))
    for data in Town.roofs.houses:
        var house := Town.building(data)
        houses.add_child(house)
        if data[0]=="smithy": forge = house
        house.material_override = paint
        footprints.append(house.transform * house.get_aabb())
        var corners := {}
        for v: Vector3 in house.mesh.surface_get_arrays(0)[Mesh.ARRAY_VERTEX]:
            corners[(house.transform * v).round()] = true
        shadow_points.append(PackedVector3Array(corners.keys()))

func follow(focus: Vector2, size: Vector2, t := 0., night := 0.) -> void:
    if Vector2i(size/plate.scale)!=view.size:
        view.size = Vector2i(size/plate.scale)
        lens.set_perspective(rad_to_deg(2*atan(size.y*.5/distance)),10.,distance+400.)
    bounds = Rect2((focus-size*.5).floor(),size)
    var center := bounds.get_center()
    lens.position = Vector3(center.x,distance,center.y)
    plate.position = bounds.position
    if not houses:
        scenery.follow(bounds,t,sun,night)
        return
    paint.set_shader_parameter("cast",sun)
    paint.set_shader_parameter("night",night)
    hearth = Town.world([689,759])

func cast_shadows(direction: Vector2, strength: float) -> void:
    sun = direction
    opacity = strength
    queue_redraw()

# Reapply only the portion of the roof over an actor's cell, at the same
# opacity as the existing tree cover. The viewport supplies the exact outline.
func behind(feet: Vector2) -> bool:
    if not houses: return scenery.behind(feet)
    for box in footprints:
        if feet.x>=box.position.x and feet.x<=box.end.x and feet.y<box.end.z and feet.y>=box.position.z:
            return true
    return false

func _draw() -> void:
    if opacity<=.001: return
    if not houses: scenery.shadows(self,bounds,sun,opacity)
    # Project the actual ridges, gables and chimney caps onto the street.
    for i in footprints.size():
        var box := footprints[i]
        var corner := Vector2(box.position.x,box.position.z)
        var size := Vector2(box.size.x,box.size.z)
        if not bounds.grow(box.size.y).intersects(Rect2(corner,size)): continue
        var points := PackedVector2Array()
        for p in shadow_points[i]:
            points.append(Vector2(p.x,p.z)+sun*p.y)
        var outline := Geometry2D.convex_hull(points)
        outline.resize(outline.size()-1) # The hull repeats the first vertex.
        draw_colored_polygon(outline,Color(.075,.07,.16,opacity*.63))
