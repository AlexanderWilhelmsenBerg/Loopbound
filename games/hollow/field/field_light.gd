extends Node2D
## Ground shadows and a world-only light pass share one field clock.
const LIGHT := preload("res://field/field_light.gdshader")
const Route := preload("res://field/route.gd")
const TREES := preload("res://field/crown.png")
const CAMP := Vector2(1850,1711)
const WEST := Vector2(359,915)
const EAST := Vector2(542,915)
const ALTAR := Vector2(1144,290)
const SOURCES := [CAMP,WEST,EAST,ALTAR]
const RADII := [161.0,114.0,112.0,158.0]
const POWER := [1.34,1.1,1.08,1.22]

var material_pass := ShaderMaterial.new()
var lights := PackedVector4Array()
var zoom := 1.0
var fire := Vector2.INF
var flash := 0.0
var cast := Vector2.ZERO
var bounds := Rect2()
var sun_strength := 0.0
var sky := preload("res://field/sky.gd").new()
var lanterns: Array[Vector3] = []
var in_hollow := true
var district := ""
var hearth := Vector2(1770,2275)
const LAMPS := {
    "bandit_camp":[Vector4(1200,854,209,1.5),Vector4(1531,404,121,1.10),Vector4(1712,404,121,1.10)],
    "village_bellhollow":[Vector4(1770,2250,131,1.23),Vector4(1255,1919,95,.62)]
}

func _ready() -> void:
    var layer := CanvasLayer.new()
    layer.layer = 1
    add_child(layer)
    var overlay := ColorRect.new()
    overlay.mouse_filter = Control.MOUSE_FILTER_IGNORE
    overlay.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
    material_pass.shader = LIGHT
    material_pass.set_shader_parameter("canopy",preload("res://field/water/occlusion.png"))
    overlay.material = material_pass
    layer.add_child(overlay)
    lights.resize(SOURCES.size())

const BellView := preload("res://field/bell_view.gd")

func update_light(t: float, view: Rect2, overview: bool, sky_time := -1., slope: BellView = null) -> void:
    bounds = view
    sky.sample(t if sky_time<0 else sky_time,view,district=="wizard_tower_inner")
    if slope:
        sky.reflection.x += slope.sky_offset
        slope.bind(material_pass)
    else:
        material_pass.set_shader_parameter("hill_lens",Vector4.ZERO)
    cast = sky.shadow
    sun_strength = sky.strength*(.91+.09*cos(t*.53))
    material_pass.set_shader_parameter("sky",Vector3(sky.night,sky.dusk,cast.x))
    var street := PackedVector4Array()
    street.resize(8)
    if district=="wizard_tower_inner":
        var sconces := [Vector2(351,77),Vector2(729,77),Vector2(61,248),Vector2(1018,248),Vector2(96,547),Vector2(981,547)]
        for i in sconces.size():
            street[i]=Vector4(sconces[i].x,sconces[i].y,169.,1.05+.10*sin(t*5.3+i*7.))
    elif sky.night+sky.dusk>.01:
        var n := 0
        for source in lanterns:
            var lamp := Vector2(source.x,source.y)
            if not view.grow(92).has_point(lamp): continue
            var at := slope.project(lamp) if slope else lamp
            street[n] = Vector4(at.x,at.y,94.,source.z*(.55*sky.dusk+sky.night)*(.98+.06*sin(t*7.+lamp.x)))
            n+=1
            if n==street.size(): break
    material_pass.set_shader_parameter("street",street)
    var district_lights: Array = LAMPS.get(district,[])
    material_pass.set_shader_parameter("spring",in_hollow)
    if in_hollow: material_pass.set_shader_parameter("spring_center",sky.spring_center)
    material_pass.set_shader_parameter("exterior",district!="wizard_tower_inner")
    for i in SOURCES.size():
        if not in_hollow:
            var lamp: Vector4 = district_lights[i] if i<district_lights.size() else Vector4(0,0,1,0)
            if fire!=Vector2.INF and i==0:
                lamp = Vector4(fire.x,fire.y-12,156,1.45)
            if district=="village_bellhollow" and i==0:
                lamp.x = hearth.x
                lamp.y = hearth.y-7
            elif slope and lamp.w>0.:
                var at := slope.project(Vector2(lamp.x,lamp.y))
                lamp.x = at.x
                lamp.y = at.y
            lamp.w *= 1.+.14*sin(t*6.2+i)+.07*cos(t*11.4+i)
            lights[i] = lamp
            continue
        var source: Vector2 = SOURCES[i]
        var f := t + i*3.67
        var pulse := 1.0+.14*sin(f*6.2)+.083*sin(f*11.4)+.105*cos(f*3.9)
        if i == 1:
            pulse += 2.0*flash
        if i == 3:
            pulse = .95+.24*sin(t*2.25)
        lights[i] = Vector4(source.x,source.y-12,RADII[i],POWER[i]*pulse)
    material_pass.set_shader_parameter("clock",t)
    material_pass.set_shader_parameter("origin",view.position)
    material_pass.set_shader_parameter("world_step",1./zoom)
    material_pass.set_shader_parameter("sources",lights)
    material_pass.set_shader_parameter("overview",overview)
    queue_redraw()

func silhouette(target: Node2D, at: Vector2, texture: Texture2D, region: Rect2,
        pivot: Vector2, size: Vector2, direction: Vector2, opacity: float) -> void:
    target.draw_set_transform_matrix(Transform2D(Vector2(1,0),-direction,at))
    target.draw_texture_rect_region(texture,Rect2(-pivot,size),region,Color(.045,.073,.15,opacity))
    target.draw_set_transform_matrix(Transform2D.IDENTITY)

func cast_shadows(target: Node2D, at: Vector2, point: Vector2, texture: Texture2D,
        region: Rect2, pivot: Vector2, size := Vector2.ZERO) -> void:
    if size == Vector2.ZERO:
        size = region.size
    silhouette(target,at,texture,region,pivot,size,cast,sun_strength)
    for i in lights.size():
        var lamp := lights[i]
        if lamp.w==0: continue
        var away: Vector2 = point - Vector2(lamp.x,lamp.y+12)
        var reach := clampf(1.0-away.length()/lamp.z,0.,1.)
        if reach<=0.0:
            continue
        var length := (.34+.56*reach)*(.95+.05*lamp.w)
        var direction: Vector2 = away.normalized()*Vector2(1.,.68)*length
        silhouette(target,at,texture,region,pivot,size,direction,minf(.49,.49*reach*lamp.w))

func _draw() -> void:
    if not in_hollow: return
    # The projected silhouette comes from each actual Aseprite cel. The
    # translucent root contact painted into the tree stays in the sprite.
    for i in Route.TREES.size():
        var base: Vector2 = Route.TREES[i]
        if bounds.grow(255).has_point(base):
            var cell := Vector2i(i % Route.Forest.COLUMNS, floori(float(i)/Route.Forest.COLUMNS))
            var region := Rect2(cell*Route.Forest.CELL,Route.Forest.CELL)
            cast_shadows(self,base,base,TREES,region,Route.Forest.PIVOT)
    if bounds.intersects(Route.DECK.grow(105)):
        var polygon := PackedVector2Array()
        for side in [0,1]:
            for j in 23:
                var k: int = j if side==0 else 22-j
                var x := Route.DECK.position.x + k*21.
                var sag := Route.sag(x)
                var drop := Route.HEIGHT - sag
                var contact := Vector2(x,1331+sag+side*63)
                polygon.append((contact + Vector2(cast.x,cast.y+.47)*drop).round())
        draw_colored_polygon(polygon,Color(.039,.081,.16,sun_strength+.17))
