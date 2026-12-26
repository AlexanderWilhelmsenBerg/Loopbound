extends RefCounted
## The patch uses the same pixel grid in the terrain shader, shoe tests and journal.
const Journey := preload("res://field/journey.gd")
var bounds := {}
var art := {}
var surfaces := {}
var masks := {}

func _init() -> void:
    for gate in Journey.areas[Journey.HOLLOW].trails:
        var trail: Dictionary = Journey.areas[Journey.HOLLOW].trails[gate]
        bounds[gate] = Rect2(trail.origin[0],trail.origin[1],trail.size[0],trail.size[1])

func prepare(gate: String) -> void:
    if gate in art: return
    var stem: String = "res://field/workshop/"+Journey.areas[Journey.HOLLOW].trails[gate].patch
    art[gate] = load(stem+".png")
    surfaces[gate] = load(stem+"-mask.png")
    masks[gate] = surfaces[gate].get_image()

func walkable(j: Journey, p: Vector2) -> bool:
    for gate in bounds:
        var box: Rect2 = bounds[gate]
        if not box.has_point(p) or not j.revealed(gate): continue
        prepare(gate)
        return masks[gate].get_pixelv(Vector2i(p-box.position)).r>.5
    return false

func place(j: Journey, p: Vector2) -> String:
    for gate in bounds:
        if bounds[gate].has_point(p) and j.revealed(gate) and p.distance_to(j.sites[gate])>63 and walkable(j,p.round()):
            return Journey.areas[Journey.HOLLOW].trails[gate].name
    return ""

func bind_ground(j: Journey, material: ShaderMaterial) -> void:
    for gate in bounds:
        var key: String = Journey.areas[Journey.HOLLOW].trails[gate].patch
        var box: Rect2 = bounds[gate]
        var open := j.revealed(gate)
        var rect := Vector4(box.position.x,box.position.y,box.size.x,box.size.y) if open else Vector4.ZERO
        if material.get_shader_parameter(key+"_box")==rect: continue
        material.set_shader_parameter(key+"_box",rect)
        if open:
            prepare(gate)
            material.set_shader_parameter(key+"_art",art[gate])
            material.set_shader_parameter(key+"_mask",surfaces[gate])

func draw_map(canvas: CanvasItem, j: Journey, world: Rect2, frame: Rect2) -> void:
    for gate in bounds:
        var rect := world.intersection(bounds[gate])
        if not rect.has_area() or not j.revealed(gate): continue
        prepare(gate)
        var scale := frame.size/world.size
        var dst := Rect2(frame.position+(rect.position-world.position)*scale,rect.size*scale)
        canvas.draw_texture_rect_region(art[gate],dst,Rect2(rect.position-bounds[gate].position,rect.size))

# A single connected grid covers both approaches and the old river fork.
# Ignore the upper deck, which has its own floor over the same XY.
const EAST := Rect2i(2450,300,1390,1650)
var compass := preload("res://field/guide.gd").new()
var opened: Array = []
const LOW_ROAD := Vector2(2465,1896)

func bearing(route: RefCounted, destination: Vector2) -> Vector2:
    var p: Vector2 = route.point
    var j: Journey = route.journey
    if route.upper:
        return Vector2(2740 if destination.x>=2712 else 2210,1360)
    if not EAST.has_point(Vector2i(p)): return destination
    var visible := bounds.keys().filter(j.revealed)
    var to := destination
    if not EAST.has_point(Vector2i(to)):
        if visible.is_empty(): return destination
        # Keep guiding beyond the thicket and through the south fork.
        if p.distance_to(LOW_ROAD)<28: return Vector2(2310,1896)
        to = LOW_ROAD
    if visible!=opened or not compass.footing.is_valid():
        opened = visible
        compass.build_region(EAST,route.can_stand.bind(false))
    return compass.update(p,to)
