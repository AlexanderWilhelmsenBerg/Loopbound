extends Node2D
## Neighbouring exteriors are visible at their own size. Only keep the
## boundaries touching the camera. The live scene takes over at the lane.
const Vale := preload("res://field/vale.gd")
const EDGE := preload("res://field/vale_edge.gdshader")
const LARGE := ["amulet_hollow","orchard_row","bandit_camp","village_bellhollow"]
var panels := {}
var current := ""

static func footprint(area: String) -> Rect2:
    var rect: Array = Vale.plan.footprints[area]
    return Rect2(Vale.at(rect),Vale.at(rect.slice(2)))

static func art_path(area: String) -> String:
    return "res://field/places/"+area+("-edge.webp" if area in LARGE else ".webp")

static func framing(j: RefCounted, center: Vector2, edge: Vector2) -> Vector2:
    if j.area==Vale.ID or j.area not in Vale.plan.footprints: return center
    var frame := footprint(j.area)
    var half := edge.min(frame.size*.5)
    if j.area=="forest_path":
        # The three entrances are closer than a screen apart. Ease toward the
        # nearest opening only on the approach. Keep the canopy in frame when
        # walking parallel to a road on the other side of the exposed bank.
        var feet := center+Vector2(0,30)
        var gate := Vale.closest_exit(j.area,feet)
        var inset := (half+Vector2(58,38)).min(frame.size*.5)
        var distance := feet.distance_to(Vale.landing(gate))
        return center.lerp(center.clamp(inset,frame.size-inset),smoothstep(56.,240.,distance)).round()
    var limit := center.clamp(half,frame.size-half)
    for key in Vale.plan.mouths:
        if Vale.field(key)!=j.area or not Vale.accessible(j,key): continue
        var dist := (center+Vector2(0,30)).distance_to(Vale.landing(key))
        if dist<420.: return center.lerp(limit,smoothstep(95.,420.,dist)).round()
    return limit

func create_panel(area: String, inside: bool) -> Sprite2D:
    var panel := Sprite2D.new()
    var frame := footprint(area)
    panel.texture = load(Vale.ART if inside else art_path(area))
    panel.centered = false
    panel.position = Vector2.ZERO if inside else frame.position
    panel.scale = frame.size/panel.texture.get_size()
    var material_edge := ShaderMaterial.new()
    material_edge.shader=EDGE
    material_edge.set_shader_parameter("inside",inside)
    material_edge.set_shader_parameter("span",frame.size)
    if inside:
        var full := Vale.at(Vale.plan.extent)
        material_edge.set_shader_parameter("outside_ground",panel.texture)
        panel.position=-frame.position
        panel.scale=full/panel.texture.get_size()
        material_edge.set_shader_parameter("atlas_rect",Vector4(frame.position.x/full.x,frame.position.y/full.y,frame.size.x/full.x,frame.size.y/full.y))
    var cuts := PackedVector4Array()
    for key in Vale.plan.mouths:
        if Vale.field(key)!=area: continue
        var a := Vale.landing(key)
        var b := Vale.gate(key)-frame.position
        cuts.append(Vector4(a.x,a.y,b.x,b.y))
    cuts.resize(3)
    material_edge.set_shader_parameter("lanes",cuts)
    panel.material = material_edge
    add_child(panel)
    return panel

func follow(j: RefCounted, view: Rect2, overview: bool, seconds: float) -> void:
    if j.area!=current:
        for panel in panels.values(): panel.queue_free()
        panels.clear()
        current=j.area
    if overview: return
    if current in panels: panels[current].material.set_shader_parameter("seconds",seconds)
    if current==Vale.ID:
        for area in Vale.plan.footprints:
            var frame := footprint(area)
            if not Vale.visible(j,area): continue
            if frame.intersects(view.grow(96)):
                if area not in panels: panels[area]=create_panel(area,false)
            elif area in panels and not frame.intersects(view.grow(360)):
                panels[area].queue_free()
                panels.erase(area)
    elif current in Vale.plan.footprints and (Vale.unlocked(j) or Vale.pursuit(j)):
        for key in Vale.plan.mouths:
            if Vale.field(key)!=current or not view.grow(430).has_point(Vale.landing(key)): continue
            if current not in panels: panels[current]=create_panel(current,true)
            return
