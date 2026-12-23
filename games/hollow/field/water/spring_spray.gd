extends Node2D
## One baked stream from the inlet through impact. The pool, surface
## foam, wind and airborne spray still react to the field clock.
const IMPACT := Vector2(3141,960)
const EXTENT := Vector2(224,144)
const BOUNDS := Rect2(IMPACT-EXTENT,2.*EXTENT)
const GRAVITY := 610.
const Cascade := preload("res://field/water/cascade.gd")
const FALLS := preload("res://field/water/cascade.png")
const STREAMS := 76
const FOAM := 96
const PUFFS := 62
const SPRAY := Color(.79,.98,1.)
const CREST := Color(.98,1.,.98)

var clock := -1.
const SURFACE := preload("res://field/water/spring.png")
const TOP_LEFT := Vector2(2900,780)
const PARTICLES := preload("res://field/water/spring_particles.gdshader")
enum Layer { POOL, CRESTS, WHITEWATER, GLINTS, INK }
var groups: Array[ShaderMaterial] = []
var water_clock := -1.
var surface := SURFACE.get_image()
var flow := preload("res://field/water/spring_flow.gd").new(surface,IMPACT-TOP_LEFT)
const CELLS := preload("res://field/water/basin_cells.png")
const FILL_DURATION := 9.1
var bed := Sprite2D.new()
var rise := ShaderMaterial.new()
var fill_start := -1.
var filled := false
var falls := Sprite2D.new()
var streams := SubViewport.new()
var ink := Node2D.new()
var water: ShaderMaterial
var seeds := PackedVector4Array()
var density := SubViewport.new()
var cloud := Node2D.new()
var kernel := GradientTexture2D.new()
var light: ShaderMaterial

func setup(material_pass: ShaderMaterial,ground: ShaderMaterial) -> void:
    water = ground
    light = material_pass
    position = IMPACT
    z_index = -1
    hide()
    var random := RandomNumberGenerator.new()
    random.seed = 6341
    for i in STREAMS+FOAM+PUFFS:
        seeds.append(Vector4(random.randf(),random.randf(),random.randf(),random.randf()))

    for i in FOAM:
        var seed := seeds[STREAMS+i]
        flow.add_foam(IMPACT-TOP_LEFT+Vector2((seed.x-.5)*56.,3.+seed.y*12.),seed)

    # One nearest-filtered atlas at native resolution. Its translucent
    # trailing foam overlaps the moving pool below the whitewater.
    streams.size = surface.get_size()
    streams.disable_3d = true
    streams.transparent_bg = true
    streams.render_target_update_mode = SubViewport.UPDATE_DISABLED
    add_child(streams)
    emit_group(Layer.POOL,73,57,random)
    emit_group(Layer.CRESTS,34,8,random)
    emit_group(Layer.WHITEWATER,28,7,random)
    emit_group(Layer.GLINTS,48,14,random)
    falls.texture = FALLS
    falls.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
    falls.centered = false
    falls.hframes = Cascade.COLUMNS
    falls.vframes = floori(float(Cascade.IMPACT.size())/Cascade.COLUMNS)
    falls.position = Cascade.ORIGIN
    streams.add_child(falls)
    streams.add_child(ink)
    ink.z_index = 1
    ink.material = particle_material(Layer.INK)
    ink.position = IMPACT-TOP_LEFT
    ink.draw.connect(draw_streams)

    # The last layer covers the moving water with dry stones until the
    # advancing front reaches their individual native simulation cells.
    bed.texture = preload("res://field/water/basin_bed.png")
    bed.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
    bed.centered = false
    bed.z_index = 2
    rise.shader = preload("res://field/water/basin.gdshader")
    rise.set_shader_parameter("basin_cells",CELLS)
    rise.set_shader_parameter("basin_depth",preload("res://field/water/basin_depth.png"))
    rise.set_shader_parameter("basin_wash",preload("res://field/water/basin_wash.png"))
    # The waterfall is free to move across the cliff after the lip. Leave
    # rock behind it so that even deep gaps in the curtain reveal stone.
    var cliff := Sprite2D.new()
    cliff.texture = bed.texture
    cliff.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
    cliff.centered = false
    cliff.z_index = -1
    streams.add_child(cliff)
    bed.material = rise
    streams.add_child(bed)

    # Deposit expanding parcels into a small transparent density map. The
    # existing lighting pass illuminates the accumulated mist only once.
    density.size = Vector2i(EXTENT)
    density.disable_3d = true
    density.transparent_bg = true
    density.render_target_update_mode = SubViewport.UPDATE_DISABLED
    add_child(density)
    density.add_child(cloud)
    cloud.draw.connect(draw_mist)
    kernel.width = 48
    kernel.height = 48
    kernel.fill = GradientTexture2D.FILL_RADIAL
    kernel.fill_from = Vector2(.5,.5)
    kernel.fill_to = Vector2(1.,.5)
    kernel.gradient = Gradient.new()
    kernel.gradient.offsets = PackedFloat32Array([0.,.4,1.])
    kernel.gradient.colors = PackedColorArray([Color.WHITE,Color(1,1,1,.58),Color(1,1,1,0)])
    light.set_shader_parameter("spray_bounds",Vector4(BOUNDS.position.x,BOUNDS.position.y,BOUNDS.size.x,BOUNDS.size.y))
    light.set_shader_parameter("spray_density",density.get_texture())

# One draw call per group. Custom data stores the starting position or
# birth phase plus two random values. Stagger adjacent lanes independently.
func emit_group(kind: Layer,cols: int,rows: int,random: RandomNumberGenerator) -> void:
    var batch := MultiMeshInstance2D.new()
    var particles := MultiMesh.new()
    var quad := QuadMesh.new()
    quad.size = Vector2(2,2)
    particles.mesh = quad
    particles.transform_format = MultiMesh.TRANSFORM_2D
    particles.use_custom_data = true
    particles.instance_count = cols*rows
    particles.custom_aabb = AABB(Vector3.ZERO,Vector3(streams.size.x,streams.size.y,1))
    var offsets := PackedInt32Array()
    for i in particles.instance_count:
        offsets.append(i)
    for i in particles.instance_count:
        var pick := random.randi_range(i,particles.instance_count-1)
        var n := offsets[pick]
        offsets[pick] = offsets[i]
        var x := n%cols
        var y := floori(float(n)/cols)
        var u := (x+random.randf())/cols
        var v := (y+.5+.43*sin(x*17.))/rows
        match kind:
            Layer.POOL:
                u = (31.+(x+.2+.6*random.randf())*4.)/streams.size.x
                v = (154.+(y+.2+.6*random.randf())*3.)/streams.size.y
            Layer.WHITEWATER, Layer.GLINTS: v = (y+random.randf())/rows
        particles.set_instance_transform_2d(i,Transform2D.IDENTITY)
        particles.set_instance_custom_data(i,Color(u,v,random.randf(),random.randf()))
    var mat := particle_material(kind)
    groups.append(mat)
    batch.z_index = 0 if kind==Layer.POOL else 1
    batch.material = mat
    batch.multimesh = particles
    streams.add_child(batch)

func particle_material(kind: Layer) -> ShaderMaterial:
    var mat := ShaderMaterial.new()
    mat.shader = PARTICLES
    mat.set_shader_parameter("kind",kind)
    mat.set_shader_parameter("boundary",SURFACE)
    mat.set_shader_parameter("currents",flow.texture)
    mat.set_shader_parameter("basin_cells",CELLS)
    mat.set_shader_parameter("grid",flow.BOX)
    return mat

# A prompt on the south bank can be reached while the pool is still dry.
# Keep the action immediate and schedule only its visible contact with water.
func flask_time(t: float) -> float:
    if filled: return t
    if fill_start<0. or t<fill_start: fill_start = t
    return maxf(t,fill_start+7.)

func update_spring(t: float,view: Rect2,hollow: bool,field: bool,rings: PackedVector4Array) -> void:
    var nearby := hollow and view.grow(12.).intersects(Rect2(TOP_LEFT,Vector2(streams.size)))
    # Once per field scene, starting when the player can see the basin.
    # An overview never consumes the reveal on approach.
    if not filled and field and nearby and view.intersects(Rect2(IMPACT-Vector2(28,0),Vector2(56,96))):
        if fill_start<0. or t<fill_start: fill_start = t
    var age := maxf(0.,t-fill_start) if fill_start>=0. else 0.
    if age>=FILL_DURATION: filled = true
    if filled: age = FILL_DURATION
    var active := field and nearby and age>=2.
    var changed := active!=visible
    if changed:
        visible = active
        light.set_shader_parameter("spray_active",active)
    if not nearby:
        water_clock = -1.
        flow.tick = -1
        return
    if water_clock==t and not changed: return
    rise.set_shader_parameter("seconds",age)
    rise.set_shader_parameter("wash_frame",fposmod(t,8.)*15.)
    water.set_shader_parameter("spring_age",age)
    if water_clock<0.:
        water.set_shader_parameter("spring_mask",SURFACE)
        water.set_shader_parameter("stream_ink",streams.get_texture())
        water.set_shader_parameter("spring_flow",flow.texture)
        water.set_shader_parameter("flow_rect",flow.BOX)
    flow.advance(t,rings,TOP_LEFT)
    water_clock = t
    clock = t
    falls.frame = posmod(floori(t*Cascade.FPS+.00001),Cascade.IMPACT.size())
    for mat in groups:
        mat.set_shader_parameter("clock",t)
    streams.render_target_update_mode = SubViewport.UPDATE_ONCE
    ink.queue_redraw()
    if active:
        density.render_target_update_mode = SubViewport.UPDATE_ONCE
        cloud.queue_redraw()
        queue_redraw()

# Integral of a breeze with two gust periods. Mist follows with a short lag,
# while heavy drops have very little time to pick up horizontal momentum.
static func wind(t: float) -> float:
    return 6.*t-49.*cos(.77*t)+6.*sin(1.72*t)

func plume(seed: Vector4,age: float) -> Vector2:
    var phase := seed.z*TAU
    var response := .18+.3*seed.w
    var now := clock-response
    var drag := (wind(now)-wind(now-age))*(1.-exp(-age/response))
    var x := (seed.x-.5)*(41.+age*17.)+drag*(.72+.43*seed.y)
    var y := (seed.y-.5)*13.-(11.+seed.w*15.)*age
    return Vector2(x+6.*sin(phase+age*2.),y+5.*sin(phase+age*2.5))

func draw_mist() -> void:
    for i in PUFFS:
        var seed := seeds[STREAMS+FOAM+i]
        var life := 2.4+1.8*seed.z
        var u := fposmod(clock/life+seed.y,1.)
        var p := (EXTENT+plume(seed,u*life))*.5
        var r := (6.+u*(19.+seed.w*13.))*Vector2(1.52,.66)
        var alpha := .245*smoothstep(0.,.14,u)*(1.-smoothstep(.26,1.,u))
        cloud.draw_texture_rect(kernel,Rect2(p-r,2.*r),false,Color(1,1,1,alpha))

func wet(p: Vector2) -> bool:
    return surface.get_pixelv(Vector2i(IMPACT-TOP_LEFT+p.round())).r>.3

func rebound(seed: Vector4) -> void:
    var lift := 57.+seed.z*139.
    var airtime := 2.*lift/GRAVITY
    var age := fposmod(clock+seed.w*2.,.49+airtime)
    if age>=airtime: return
    var x := 31.*(seed.x-.5)
    var z := (seed.y-.5)*9.
    var speed_x := (seed.x-.5)*138.+(seed.w-.5)*110.
    var base := Vector2(x+speed_x*age,z+age*(6.+seed.y*24.))
    var height := age*(lift-.5*GRAVITY*age)
    var drop := base-Vector2(0,height)
    var a := 1.-smoothstep(.85,1.,age/airtime)
    var tip := Vector2(speed_x,GRAVITY*age-lift)*.012
    draw_line(drop.round(),(drop+tip).round(),Color(SPRAY,.88*a),1.)
    draw_rect(Rect2(drop.round(),Vector2.ONE),Color(CREST,a))
    if age<.095:
        draw_rect(Rect2(Vector2(x,z).round(),Vector2(4,2)),Color(CREST,.84))

func floating_foam(i: int) -> void:
    var seed := seeds[STREAMS+i]
    var u := flow.age(i)
    var p := flow.foam[i]+TOP_LEFT-IMPACT
    if not wet(p): return
    var drift := flow.drift(flow.foam[i])
    var direction := drift.normalized()
    var a := smoothstep(0.,.06,u)*(1.-smoothstep(.42,1.,u))
    var tail := -drift*(.58+seed.y*1.15)+Vector2(seed.x*2.-1.,0.)
    if not wet(p+tail): return
    ink.draw_line(p.round()+Vector2.DOWN,(p+tail).round()+Vector2.DOWN,Color(.11,.52,.64,.65*a),1.)
    ink.draw_line(p.round(),(p+tail).round(),Color(CREST,.81*a),1.)
    if seed.x>.28:
        ink.draw_rect(Rect2((p+Vector2(1,-1)).round(),Vector2(2,1)),Color(SPRAY,.79*a))
    if seed.z>.48:
        var flake := p+tail*1.5+direction*2.
        if wet(flake): ink.draw_rect(Rect2(flake.round(),Vector2.ONE),Color(CREST,.84*a))

func draw_streams() -> void:
    for i in FOAM: floating_foam(i)

func _draw() -> void:
    for i in STREAMS: rebound(seeds[i])
    for i in PUFFS:
        var seed := seeds[STREAMS+FOAM+i]
        var u := fposmod(clock/(1.1+seed.z*1.3)+seed.y,1.)
        var p := plume(seed,u*2.8)
        draw_rect(Rect2(p.round(),Vector2.ONE),Color(SPRAY,.62*(1.-u)))
