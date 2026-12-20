extends Node2D
## The Hollow, an independent exploration scene. Positions remain fractional
## until the final viewport projection. All scene art uses the same pixel grid.

const Route := preload("res://field/route.gd")
const Crossing := preload("res://field/crossing.gd")
const HUD := preload("res://field/field_hud.gd")
const Motion := preload("res://motion.gd")
const KESTREL := preload("res://kestrel-walk.png")
const SENTRY := preload("res://field/sentry.webp")
const CROWN := preload("res://field/crown.png")
const GROUND := preload("res://field/ground.png")
const LIGHT := preload("res://field/canopy.gdshader")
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
    brush.shader = LIGHT
    brush.set_shader_parameter("surfaces",Route.MASK)
    land.material = brush
    land.show_behind_parent = true
    add_child(land)
    rail.front = true
    add_child(deck)
    add_child(avatar)
    avatar.draw.connect(draw_actor)
    add_child(rail)
    for anchor in Route.TREES:
        var tree := Sprite2D.new()
        tree.texture = CROWN
        tree.region_enabled = true
        var variant := 2 if anchor.y < 610 else branches.size() % 2
        tree.region_rect = Rect2(variant*206,0,202,171)
        tree.offset = Vector2(0,-76)
        tree.position = anchor
        tree.flip_h = branches.size()%3 == 0
        add_child(tree)
        branches.append(tree)
    add_child(camera)
    var layer := CanvasLayer.new()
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
    brush.set_shader_parameter("focus",focus)
    brush.set_shader_parameter("clock",elapsed)
    brush.set_shader_parameter("still",still)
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
        tree.modulate.a = 0.43 if tree.z_index == 6 and absf(root.x-p.x)<85 and root.y-p.y<173 else 1.0
        # Slight displacement of high crowns against the fixed roots.
        tree.offset.x = clampf(roundf((root.x-focus.x)*.018),-7,7)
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
        var running := Input.is_key_pressed(KEY_SHIFT) or hud.stick.length()>.75 or Input.is_joy_button_pressed(0,JOY_BUTTON_X)
        route.tick(dt,direction.limit_length(),running)
    hud.timeout = maxf(0,hud.timeout-dt)
    refresh()

func interact() -> void:
    if hud.journal:
        hud.journal = false
        return
    var note := route.interact()
    if not note.is_empty():
        hud.message = note
        hud.timeout = 4.5
    refresh()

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
    var shade := Color("26152a57")
    var size := 12 if route.motion.clip == "Run" and route.motion.frame%9>6 else 15
    for j in range(-5,6):
        var wide := roundi(size*sqrt(1-j*j/30.0))
        avatar.draw_rect(Rect2(-wide,j+1,wide*2,1),shade)
    # Project a short, cool cast shadow away from the canopy opening.
    avatar.draw_set_transform_matrix(Transform2D(Vector2(1,0),Vector2(-.41,-.29),Vector2.ZERO))
    avatar.draw_texture_rect_region(KESTREL,Rect2(-32,-56,64,64),region,Color("17182d55"))
    avatar.draw_set_transform_matrix(Transform2D.IDENTITY)
    var heat := clampf(1.0-route.point.distance_to(Vector2(1850,1710))/120,0,1)
    var tint := Color.WHITE.lerp(Color(1.21,1.04,.83),heat)
    avatar.draw_texture_rect_region(KESTREL,Rect2(-32,-56,64,64),region,tint)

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

func _draw() -> void:
    var p := route.point
    for tree in branches:
        if overview or p.distance_to(tree.position)<520:
            for i in range(3):
                var center := tree.position + Vector2(7+i*3,-i*3)
                draw_set_transform(center,0,Vector2(1,.29))
                draw_circle(Vector2.ZERO,55.0-i*7,Color("12253932"))
            draw_set_transform(Vector2.ZERO)
    if overview or p.distance_to(Vector2(1850,1710))<490:
        flame(Vector2(1850,1711),1.12)
    if overview or (p.x<895 and p.y>726):
        flame(Vector2(359,915),.77)
        flame(Vector2(542,915),.77)
        draw_set_transform(Vector2(450,951),0,Vector2(1,.28))
        draw_circle(Vector2.ZERO,15.,Color("10112499"))
        draw_set_transform(Vector2.ZERO)
        draw_texture_rect_region(SENTRY,Rect2(436,889,27,62),Rect2(146,52,268,626))
    if overview:
        return
    for site in Route.SITES:
        if site in route.discoveries and site not in ["return","thorns"]:
            continue
        if site in ["return","altar","chest"] and p.y>=740:
            continue
        if site=="thorns" and (p.y<740 or route.tracking()<2):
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
