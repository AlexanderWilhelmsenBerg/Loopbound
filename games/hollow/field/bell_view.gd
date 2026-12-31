extends RefCounted
## Both 3D passes use this lens. Plan positions stay in field coordinates,
## including on the stairs. Only the final drawing of a 2D anchor is projected.
const Journey := preload("res://field/journey.gd")
const PITCH := deg_to_rad(38.)
const RANGE := 750.
var strength := 1.
var sine := sin(PITCH)
var cosine := cos(PITCH)
# Joinery is already posed for a 40 degree isometric view. Keep some roof
# visible as the ground tilts away. Front sills are pivots in world space.
const PROP_TILT := PITCH-deg_to_rad(11.)
const POST := Vector3(0,.78,-.56)
var map: Journey
var center := Vector2.ZERO
var datum := 0.
var sky_offset := 0.

func _init(journey: Journey) -> void:
    map = journey

func margin(half: Vector2,feet: Vector2) -> Vector2:
    # Reduce the extra frustum margin at the last walkable tiles. Otherwise
    # the near bank can carry the player off the bottom of the display.
    var edge := feet.min(map.extent-feet)
    var taper := maxf(250.,half.y*1.35)
    strength = minf(smoothstep(55.,250.,edge.x),smoothstep(55.,taper,edge.y))
    # Ease into the level Vale atlas as the road crosses the map seam.
    if Journey.Vale.unlocked(map):
        var gate := Journey.Vale.closest_exit(map.area,feet)
        if Journey.Vale.accessible(map,gate):
            strength = minf(strength,smoothstep(95.,420.,feet.distance_to(Journey.Vale.landing(gate))))
    # Forest Path is only three screens deep. Keep the painted trunks upright
    # and leave room for all three connections to the valley.
    if map.area=="forest_path": strength *= .54
    sine = sin(strength*PITCH)
    cosine = cos(strength*PITCH)
    return (half*(Vector2.ONE+Vector2(.31,.68)*strength)).ceil().min(map.extent*.5)

func frame(bounds: Rect2,feet: Vector2) -> void:
    center = bounds.get_center()
    datum = map.elevation_at(feet)
    # The extra side margin protects the far corners of the frustum.
    # Keep the sky arc on the same reach of water at the quay.
    var half := bounds.size.x*.5
    sky_offset = clampf(feet.x,half,map.extent.x-half)-center.x

func bind(paint: ShaderMaterial) -> void:
    paint.set_shader_parameter("hill_lens",Vector4(sine,cosine,RANGE,datum))
    paint.set_shader_parameter("village_relief",map.height_texture)

func aim(lens: Camera3D, span: float) -> void:
    lens.rotation.x = -PI/2+strength*PITCH
    lens.position = Vector3(center.x,datum+cosine*RANGE,center.y+sine*RANGE)
    lens.set_perspective(rad_to_deg(2*atan(span*.5/RANGE)),10.,RANGE+900.)

func project(p: Vector2) -> Vector2:
    return at_height(p,map.elevation_at(p))

func at_height(p: Vector2,h: float) -> Vector2:
    var d := p-center
    var rise := h-datum
    var scale := RANGE/maxf(10.,RANGE-sine*d.y-cosine*rise)
    return center+Vector2(d.x,cosine*d.y-sine*rise)*scale
