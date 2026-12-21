extends Node2D
## The Hollow, an independent exploration scene. Positions remain fractional
## until the final viewport projection. All scene art uses the same pixel grid.

const Route := preload("res://field/route.gd")
const Crossing := preload("res://field/crossing.gd")
const HUD := preload("res://field/field_hud.gd")
const Motion := preload("res://motion.gd")
const KESTREL := preload("res://kestrel-walk.png")
const ACTIONS := preload("res://field/actions.png")
const SENTRY := preload("res://field/sentry.webp")
const CROWN := preload("res://field/crown.png")
const GROUND := preload("res://field/ground.png")
const TREE_SHADER := preload("res://field/tree.gdshader")
const CANOPY := preload("res://field/canopy.gdshader")
const FieldLight := preload("res://field/field_light.gd")
var lighting := FieldLight.new()
var route := Route.new()
var brush := ShaderMaterial.new()
var deck := Crossing.new()
var rail := Crossing.new()
var avatar := Node2D.new()
var hud := HUD.new()
var camera := Camera2D.new()
var elapsed := 0.0
var still := false
var demo := false
var overview := false
var branches: Array[Sprite2D] = []

func _ready() -> void:
    get_window().content_scale_size = Vector2i(640,360)
    get_window().content_scale_mode = Window.CONTENT_SCALE_MODE_VIEWPORT
    get_window().content_scale_aspect = Window.CONTENT_SCALE_ASPECT_EXPAND
    texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
    var land := Sprite2D.new()
    land.texture = GROUND
    land.centered = false
    brush.shader = CANOPY
    brush.set_shader_parameter("surfaces",Route.MASK)
    land.material = brush
    land.show_behind_parent = true
    add_child(land)
    add_child(lighting)
    rail.front = true
    add_child(deck)
    add_child(avatar)
    avatar.draw.connect(draw_actor)
    add_child(rail)
    for i in Route.TREES.size():
        var tree := Sprite2D.new()
        tree.texture = CROWN
        tree.region_enabled = true
        var cell := Vector2i(i % Route.Forest.COLUMNS, floori(float(i) / Route.Forest.COLUMNS))
        tree.region_rect = Rect2i(cell * Route.Forest.CELL, Route.Forest.CELL)
        tree.centered = false
        tree.offset = -Vector2(Route.Forest.PIVOT)
        tree.position = Route.TREES[i]
        var leaves := ShaderMaterial.new()
        leaves.shader = TREE_SHADER
        tree.material = leaves
        add_child(tree)
        branches.append(tree)
    add_child(camera)
    var layer := CanvasLayer.new()
    layer.layer = 2
    add_child(layer)
    layer.add_child(hud)
    hud.action.connect(interact)
    hud.route = route
    hud.touch = DisplayServer.is_touchscreen_available() or "--touch" in OS.get_cmdline_user_args()
    refresh()

func refresh() -> void:
    var p := route.projected().round()
    var extent := get_viewport_rect().size * 0.5
    var focus := (p-Vector2(0,30)).clamp(extent, Route.SIZE-extent).round()
    camera.position = focus
    lighting.update_light(elapsed,Rect2((focus-extent).floor(),extent*2),overview)
    brush.set_shader_parameter("clock",elapsed)
    avatar.position = p
    # A second traversable plane runs behind the bridge. Only the deck,
    # not the upper rails, falls behind the actor on the high route.
    var below := not route.upper and absf(p.x-2500)<106 and absf(p.y-1384)<86
    deck.z_index = 4 if below else 1
    deck.modulate.a = 0.50 if below and absf(p.y-1384)<47 else 1.0
    rail.z_index = 5
    rail.modulate.a = deck.modulate.a
    avatar.z_index = 3
    for tree in branches:
        var root := tree.position
        tree.z_index = 6 if root.y > p.y else 2
        var leaves := tree.material as ShaderMaterial
        var behind := root.y > p.y and not overview
        leaves.set_shader_parameter("actor",p-root if behind else Vector2(800,800))
        var shift := clampf((root.x-focus.x)*.011,-3,3)
        leaves.set_shader_parameter("parallax",0.0 if overview else shift)
    avatar.queue_redraw()
    hud.queue_redraw()
    queue_redraw()

func _process(dt: float) -> void:
    if demo:
        return
    if not still:
        elapsed += dt
    if not hud.journal:
        var direction := Input.get_vector("ui_left","ui_right","ui_up","ui_down")
        direction += Vector2(float(Input.is_key_pressed(KEY_D))-float(Input.is_key_pressed(KEY_A)),
            float(Input.is_key_pressed(KEY_S))-float(Input.is_key_pressed(KEY_W)))
        if hud.stick.length()>.18:
            direction = hud.stick
        var running := Input.is_key_pressed(KEY_SHIFT) or hud.stick.length()>.75 or Input.is_action_pressed("field_run")
        hud.timeout = maxf(0,hud.timeout-dt)
        show_note(route.tick(dt,direction.limit_length(),running))
    refresh()

func interact() -> void:
    if hud.journal:
        hud.journal = false
        return
    show_note(route.interact())
    if not route.action.is_empty():
        hud.timeout = 0
    refresh()

func show_note(note: String) -> void:
    if not note.is_empty():
        hud.message = note
        hud.timeout = 4.5

func _unhandled_input(event: InputEvent) -> void:
    if demo:
        return
    if event is InputEventKey and event.pressed and not event.echo:
        match event.keycode:
            KEY_E, KEY_ENTER, KEY_SPACE: interact()
            KEY_J, KEY_M: hud.toggle_journal()
            KEY_ESCAPE:
                hud.journal = false
                hud.timeout = 0
            KEY_F: still = not still
    if event is InputEventJoypadButton and event.pressed:
        if event.button_index == JOY_BUTTON_A: interact()
        if event.button_index == JOY_BUTTON_Y: hud.toggle_journal()
    if event is InputEventScreenTouch or event is InputEventScreenDrag or event is InputEventMouseButton or event is InputEventMouseMotion:
        hud.pointer(event)

func draw_actor() -> void:
    var pose := route.sprite_pose()
    var region := Rect2(Motion.cell(pose,route.heading)*64,Vector2(64,64))
    var texture := KESTREL
    if route.performing():
        texture = ACTIONS
        var frame := floori(route.action_time*15)
        region = action_region(mini(35,frame) if route.action=="pack" else 54+mini(8,frame))
    var shade := Color("26152a57")
    var size := 12 if route.motion.clip == "Run" and route.motion.frame%9>6 else 15
    for j in range(-5,6):
        var wide := roundi(size*sqrt(1-j*j/30.0))
        avatar.draw_rect(Rect2(-wide,j+1,wide*2,1),shade)
    lighting.cast_shadows(avatar,Vector2.ZERO,avatar.position,texture,region,Vector2(32,56))
    avatar.draw_texture_rect_region(texture,Rect2(-32,-56,64,64),region)

func flame(p: Vector2, scale_px: float) -> void:
    var frame := floorf(elapsed*14)
    for k in 4:
        var base := p+Vector2(roundf(sin(k*3.4+1)*6),0)
        var height := int((16+7*sin(frame*.65+k*3.7)+k)*scale_px)
        for h in height:
            var t := float(h)/height
            var width := maxi(1,roundi(4*(1-t)*scale_px))
            var x := roundf(t*4*sin(t*4-frame*.52+k))
            var ink := Color("f56421") if t>.68 else Color("ffb329") if t>.3 else Color("fff4a4")
            draw_rect(Rect2(base+Vector2(x-width,-h),Vector2(2*width,1)),ink)
    for j in 8:
        var phase := fposmod(elapsed*.72+j*.213,1.0)
        var offset := Vector2(13*sin(j*7.+phase*5.)+phase*12,-55*phase-4)
        draw_rect(Rect2((p+offset).round(),Vector2(1,2)),Color(1,.67,.21,1-phase))

func glint(p: Vector2) -> void:
    var s := roundi(4+sin(elapsed*4)*1.4)
    var a := p + Vector2(0,roundf(sin(elapsed*2)*3))
    for i in range(-s,s+1):
        var w := s-absi(i)
        draw_rect(Rect2(a+Vector2(-w-1,i),Vector2(2*w+3,1)),Color("3a2334"))
        draw_rect(Rect2(a+Vector2(-w,i),Vector2(2*w+1,1)),Color("ffe395"))
        if w>1:
            draw_rect(Rect2(a+Vector2(-w+1,i),Vector2(2*w-1,1)),Color("fffde3"))

# Interactions.aseprite uses the same 64-pixel cells as the walking atlas.
static func action_region(frame: int) -> Rect2:
    return Rect2((frame%9)*64,floori(frame/9.0)*64,64,64)

func draw_props() -> void:
    var t := route.action_time
    var searching := route.performing() and route.action=="pack"
    var opening := route.performing() and route.action=="chest"
    if searching:
        var flap := mini(5,floori(minf(t-.06,2.30-t)*16))
        if flap>=0:
            draw_texture_rect_region(ACTIONS,Rect2(1943,1656,64,64),action_region(36+flap))
    if (opening and t>=4./15) or "chest" in route.discoveries:
        var lid := mini(9,floori(t*15)-4) if opening else 9
        draw_texture_rect_region(ACTIONS,Rect2(1495,417,64,64),action_region(42+lid))
    if not (searching or opening):
        return
    var rise := t-(1.87 if searching else .74)
    if rise<0:
        return
    var anchor := Vector2(1974,1678) if searching else Vector2(1527,449)
    var item := anchor-Vector2(0,roundf(35*ease(minf(1,rise/.52),.32)))
    var icon := 53 if searching else 52
    draw_texture_rect_region(ACTIONS,Rect2(item-Vector2(32,30),Vector2(64,64)),action_region(icon))
    for j in 5:
        var phase := fposmod(rise*1.6+j*.31,1.0)
        var spark := item+Vector2.from_angle(j*TAU/5.+rise*.52)*(12+phase*8)
        var w := roundi(2*sin(phase*PI))
        draw_rect(Rect2(spark.round()-Vector2(w,0),Vector2(2*w+1,1)),Color("ffcd63"))
        draw_rect(Rect2(spark.round()-Vector2(0,w),Vector2(1,2*w+1)),Color("fff6c0"))

func _draw() -> void:
    draw_props()
    var p := route.point
    if overview or p.distance_to(FieldLight.CAMP)<490:
        flame(FieldLight.CAMP,1.12)
    if overview or (p.x<895 and p.y>726):
        flame(FieldLight.WEST,.77)
        flame(FieldLight.EAST,.77)
        draw_set_transform(Vector2(450,951),0,Vector2(1,.28))
        draw_circle(Vector2.ZERO,15.,Color("10112499"))
        draw_set_transform(Vector2.ZERO)
        var sentry := Vector2(450,951)
        var crop := Rect2(146,52,268,626)
        lighting.cast_shadows(self,sentry,sentry,SENTRY,crop,Vector2(14,62),Vector2(27,62))
        draw_texture_rect_region(SENTRY,Rect2(436,889,27,62),crop)
    if overview:
        return
    for site in Route.SITES:
        if site==route.action or (site in route.discoveries and site not in ["return","thorns"]):
            continue
        if site in ["return","altar","chest"] and p.y>=Route.COURT_EDGE:
            continue
        if site=="thorns" and (p.y<Route.COURT_EDGE or route.tracking()<2):
            continue
        var spot: Vector2 = Route.SITES[site][0]
        if p.distance_to(spot)<255:
            glint(spot-Vector2(0,67 if site=="sentry" else 42))
    if route.tracking()==2 and p.y>750:
        for i in 7:
            var pos := Vector2(1570+5*i+4*(i%2),815+9*i)
            draw_rect(Rect2(pos,Vector2(3,5)),Color("85492a"))
            draw_rect(Rect2(pos+Vector2(1,-2),Vector2(3,1)),Color("ffce66"))
    # Screen-space density is constant while motes belong to the world.
    var center := camera.position
    for k in 58:
        var offset := Vector2(fposmod(71*k+elapsed*7+17*sin(k),922.),fposmod(k*127-elapsed*6,534.))
        var q := (offset + ((center-offset)/Vector2(922,534)).round()*Vector2(922,534)).round()
        draw_rect(Rect2(q,Vector2(2,1)),Color(1,.92,.54,.34+.30*sin(k+elapsed*1.7)))
