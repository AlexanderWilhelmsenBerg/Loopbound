extends Node2D
## The Hollow, an independent exploration scene. Positions remain fractional
## until the final viewport projection. All scene art uses the same pixel grid.

const Route := preload("res://field/route.gd")
const Crossing := preload("res://field/crossing.gd")
const HUD := preload("res://field/field_hud.gd")
const Motion := preload("res://motion.gd")
const KESTREL := preload("res://kestrel-walk.png")
const ACTIONS := preload("res://field/actions.png")
const CROWN := preload("res://field/crown.png")
const GROUND := preload("res://field/ground.png")
const TREE_SHADER := preload("res://field/tree.gdshader")
const FieldLight := preload("res://field/field_light.gd")
const Architecture := preload("res://field/architecture.gd")
var village: Architecture
var stage: Architecture
const VILLAGERS := preload("res://field/residents/villagers.png")
const RESIDENTS := ["nell","tavi","ada","ivo","rue","garran"]
const PEOPLE_SHEET := preload("res://field/places/people.png")
const WREN := preload("res://field/places/wren.png")
const WREN_PRONE := preload("res://field/places/wren-prone.png")
const PEOPLE := {"maren":0,"poll":1,"sema":2,"serah":3,"bess":4,"orren":5,"patient":6,
    "witch":7,"miller":8,"quarryman":9,"ferry":10,"watchkeeper":11,"yew":12,
    "lookout_hand":15,"teamster":16,"captain":17}
# Ambient actors use heel coordinates, with no quest offer or lead marker.
const WORKERS := {"cook":18,"bowyer":19,"east_spear":20,"east_shield":21}
var workers := {}
var active_area := ""
var start_at_camp := false
var follower := Vector2.ZERO
var wren_motion := Motion.new()
var wren_heading := 3
var wren_path: Array[Vector2] = []
var last_leader := Vector2.ZERO
var wren_clock := 0.0
var wren_joined := false
var cover := Sprite2D.new()
var foregrounds := {}
var land := preload("res://field/landform.gd").new()
var lighting := FieldLight.new()
var birds := preload("res://field/woodland.gd").new()
var route := Route.new()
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
    if not start_at_camp:
        route.travel("orchard_row")
    land.z_index = -2
    add_child(land)
    add_child(lighting)
    birds.z_index = 8
    add_child(birds)
    rail.front = true
    add_child(deck)
    add_child(avatar)
    avatar.draw.connect(draw_actor)
    add_child(rail)
    add_cover(cover,4)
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
    hud.book.attempted.connect(show_note)
    hud.route = route
    hud.touch = DisplayServer.is_touchscreen_available() or "--touch" in OS.get_cmdline_user_args()
    refresh()

func add_cover(patch: Sprite2D, order: int) -> void:
    patch.material = ShaderMaterial.new()
    patch.material.shader = preload("res://field/foreground.gdshader")
    patch.region_enabled = true
    patch.z_index = order
    add_child(patch)

func place_cover(patch: Sprite2D, heels: Vector2) -> void:
    patch.position = heels.round()-Vector2(0,26)
    patch.region_rect = Rect2(heels.round()-Vector2(33,59),Vector2(66,66))
    patch.material.set_shader_parameter("heels",roundf(heels.y))
    patch.material.set_shader_parameter("behind_roof",stage!=null and stage.behind(heels))

func visible_person(site: String) -> bool:
    var facts := route.discoveries
    if site=="wren": return "raid" not in facts
    if site=="patient": return "transport" in facts
    if site=="yew": return "bram" in facts and "transport" not in facts
    return true

func person_position(site: String) -> Vector2:
    if site in workers: return workers[site]
    if site=="wren":
        return follower if "walk_with_wren" in route.discoveries else route.journey.sites.wren
    return route.journey.sites[site]-Vector2(0,21)

# Large maps have a shoe mask plus the front edge of each painted object.
# Instantiate just the current map. The Hollow keeps its native dual surfaces.
func show_area() -> void:
    var key := route.journey.area
    var home := route.in_hollow()
    active_area = key
    if stage:
        cover.material.set_shader_parameter("buildings",null)
        stage.queue_free()
        stage = null
        village = null
    if route.journey.ground!=null or key in birds.VERGES:
        stage = Architecture.new()
        stage.z_index = -1
        add_child(stage)
        stage.setup(route.journey.terrain_mask,key)
        if key=="village_bellhollow": village = stage
        cover.material.set_shader_parameter("buildings",stage.plate.texture)
    workers.clear()
    for worker in route.journey.areas[key].get("workers",{}):
        workers[worker] = route.journey.location(key,route.journey.areas[key].workers[worker])
    lighting.lanterns.clear()
    if stage: lighting.lanterns = stage.scenery.lamps.duplicate()
    lighting.in_hollow = home
    lighting.district = key
    cover.visible = stage!=null
    cover.material.set_shader_parameter("painted_props",route.journey.ground!=null)
    cover.texture = null
    for patch in foregrounds.values():
        patch.queue_free()
    foregrounds.clear()
    cover.material.set_shader_parameter("surfaces",route.journey.terrain_mask)
    deck.visible = home
    rail.visible = home
    for tree in branches:
        tree.visible = home
    var ext := ".png" if key=="wizard_tower_inner" else ".webp"
    var art: Texture2D = GROUND if home else load("res://field/places/"+key+ext)
    land.enter(key,art,Route.MASK if home else route.journey.terrain_mask,Route.SIZE if home else route.journey.extent,route.journey.height_texture)
    if cover.visible:
        cover.texture = art
        for site in route.journey.areas[key].sites.keys()+workers.keys():
            if site!="wren" and site not in PEOPLE and site not in RESIDENTS and site not in workers: continue
            var patch := Sprite2D.new()
            add_cover(patch,1)
            patch.texture = art
            patch.material.set_shader_parameter("painted_props",route.journey.ground!=null)
            patch.material.set_shader_parameter("surfaces",route.journey.terrain_mask)
            if stage: patch.material.set_shader_parameter("buildings",stage.plate.texture)
            foregrounds[site] = patch
    wren_motion = Motion.new()
    wren_motion.choose(Motion.IDLE)
    wren_path.clear()
    wren_clock = 0.
    wren_joined = false
    wren_heading = 3
    last_leader = route.point
    follower = route.journey.sites.wren if key=="orchard_row" else route.point+Vector2(33,9)

func companion(at: Vector2, texture: Texture2D, src: Rect2, pivot: Vector2) -> void:
    var feet := at.round()
    draw_set_transform(feet,0,Vector2(1,.33))
    draw_circle(Vector2.ZERO,14,Color("17132796"))
    draw_set_transform(Vector2.ZERO)
    lighting.cast_shadows(self,feet,feet,texture,src,pivot)
    draw_texture_rect_region(texture,Rect2(feet-pivot,src.size),src)

func draw_wren(at: Vector2) -> void:
    var cell := Motion.cell(wren_motion.pose(),wren_heading)
    companion(at,WREN,Rect2(Vector2(cell)*64,Vector2(64,64)),Vector2(32,56))

func update_wren(dt: float) -> void:
    var facts := route.discoveries
    var together := (active_area=="orchard_row" and "walk_with_wren" in facts and "raid" not in facts) \
        or (active_area=="wizard_tower_inner" and "rescued" in facts)
    if not together:
        last_leader = route.point
        return
    if not wren_joined:
        wren_joined = true
        if active_area=="wizard_tower_inner":
            follower = Vector2(683,457)
        last_leader = route.point
    # Follow Kestrel's actual footfalls around obstacles instead of taking a
    # straight line through the inside of a corner. Trim idle trail points.
    var moving := route.point.distance_to(last_leader)
    if moving>110:
        follower = route.point
        wren_path.clear()
    elif moving>.05:
        # Passing Wren at the start should turn her toward the new trail,
        # without retracing the first few steps back to the meeting point.
        if not wren_path.is_empty() and follower.distance_to(route.point)<follower.distance_to(wren_path[0]):
            wren_path.clear()
        wren_path.append(route.point)
    last_leader = route.point
    # The leader advances at 30 Hz. Advance the companion on the same
    # clock even when display frames arrive at 60 or 120 Hz.
    wren_clock += minf(dt,.1)
    while wren_clock>=1./Motion.FPS:
        wren_clock -= 1./Motion.FPS
        step_wren()

func step_wren() -> void:
    var distance := 2.7 if route.motion.request=="Run" else 1.28
    var before := follower
    while not wren_path.is_empty() and distance>0:
        if follower.distance_to(route.point)<40 and wren_path.size()<28: break
        var to := wren_path[0]
        var step := minf(distance,follower.distance_to(to))
        follower = follower.move_toward(to,step)
        distance -= step
        if follower.is_equal_approx(to): wren_path.pop_front()
    var delta := follower-before
    var gait := Motion.IDLE
    if delta.length()>.01:
        gait = "Run" if route.motion.request=="Run" else "Walk"
        wren_heading = posmod(roundi(delta.angle()/(PI/4))+2,8)
    elif route.motion.request==Motion.IDLE and route.point.distance_to(follower)>4:
        wren_heading = posmod(roundi((route.point-follower).angle()/(PI/4))+2,8)
    if wren_motion.request!=gait: wren_motion.choose(gait)
    wren_motion.advance()

func resident(at: Vector2,row: int,sheet: Texture2D = PEOPLE_SHEET) -> void:
    # Match the Aseprite holds. Keep the blink brief and offset between neighbours.
    var phase := fposmod(elapsed+row*.27,2.)
    var frame := mini(3,int(phase/.38)) if phase<1.52 else (4 if phase<1.62 else 5)
    companion(at,sheet,Rect2(frame*64,row*64,64,64),Vector2(32,56))

func draw_trail() -> void:
    var book := route.journey
    var data := book.facts
    if book.area=="orchard_row" and not "raid" in data:
        draw_wren(person_position("wren"))
    if book.area=="wizard_tower_inner":
        resident(Vector2(724,384),13)
        if "rescued" in data:
            draw_wren(follower)
        else:
            draw_texture(WREN_PRONE,Vector2(540,361)-WREN_PRONE.get_size()*.5)
    for site in PEOPLE:
        if book.regions[site]!=book.area: continue
        if visible_person(site): resident(person_position(site),PEOPLE[site])
    for worker in workers:
        resident(workers[worker],WORKERS[worker])
    if book.area=="bandit_camp":
        flame(Vector2(1200,858),1.28)
        for x in [1531,1712]:
            flame(Vector2(x,404),.76)
    if village:
        for row in RESIDENTS.size():
            resident(person_position(RESIDENTS[row]),row,VILLAGERS)
        flame(village.hearth,.64)

func draw_leads() -> void:
    for site in route.journey.offers():
        if site in Route.SITES or not route.journey.open_trail(route.journey.sites[site]): continue
        var p: Vector2 = route.journey.sites[site]
        if route.in_hollow() and p.y<Route.COURT_EDGE and route.point.y>=Route.COURT_EDGE:
            continue
        var height := 65 if site in ["vane","wren"] else (82 if site in PEOPLE or site in RESIDENTS else 35)
        glint(p-Vector2(0,height))

func refresh() -> void:
    if route.journey.area!=active_area:
        show_area()
    var p := route.projected().round()
    var extent := get_viewport_rect().size * 0.5
    var size := Route.SIZE if route.in_hollow() else route.journey.extent
    var edge := extent.min(size*.5)
    var focus := (p-Vector2(0,30)).clamp(edge, size-edge).round()
    camera.position = focus
    lighting.update_light(elapsed,Rect2((focus-extent).floor(),extent*2),overview)
    if stage:
        stage.cast_shadows(lighting.cast,lighting.sun_strength)
        stage.follow(focus,extent*2,elapsed,lighting.sky.night)
        if village: lighting.hearth = village.hearth
    if cover.visible:
        place_cover(cover,p)
        for site in foregrounds:
            var patch: Sprite2D = foregrounds[site]
            patch.visible = visible_person(site)
            if patch.visible: place_cover(patch,person_position(site))
    land.follow(lighting.bounds,elapsed,lighting.sky)
    birds.update(active_area,elapsed,lighting.bounds,lighting.cast,lighting.sky.night)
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
        leaves.set_shader_parameter("clock",elapsed)
        var behind := root.y > p.y and not overview
        leaves.set_shader_parameter("actor",p-root if behind else Vector2(800,800))
        var shift := clampf((root.x-focus.x)*.033,-8,8)
        leaves.set_shader_parameter("parallax",0.0 if overview else shift)
    avatar.queue_redraw()
    hud.queue_redraw()
    queue_redraw()

func _process(dt: float) -> void:
    if demo:
        return
    if not still and not hud.journal:
        elapsed += dt
    if not hud.journal:
        var direction := Input.get_vector("ui_left","ui_right","ui_up","ui_down")
        direction += Vector2(float(Input.is_key_pressed(KEY_D))-float(Input.is_key_pressed(KEY_A)),
            float(Input.is_key_pressed(KEY_S))-float(Input.is_key_pressed(KEY_W)))
        if hud.stick.length()>.18:
            direction = hud.stick
        var running := Input.is_key_pressed(KEY_SHIFT) or hud.stick.length()>.75 or Input.is_action_pressed("field_run")
        hud.timeout = maxf(0,hud.timeout-dt)
        var pending := route.action
        show_note(route.tick(dt,direction.limit_length(),running),pending)
        update_wren(dt)
    refresh()

func interact() -> void:
    if hud.journal:
        hud.confirm()
        return
    var choice := route.trial()
    if not choice.is_empty():
        hud.toggle_journal()
        hud.book.open_trial(choice)
        refresh()
        return
    # A successful encounter can remove the offer or change areas immediately.
    var site := route.near()
    var note := route.interact()
    show_note(note,site)
    if not route.action.is_empty():
        hud.timeout = 0
    refresh()

func show_note(note: String, site := "") -> void:
    if not note.is_empty():
        hud.speaker = "wren" if site in ["baskets","hedge"] else site
        if site in ["pack","chest","oak","watch","spring","thorns"]:
            hud.speaker = "kestrel"
        hud.message = note
        hud.timeout = 4.5

func _unhandled_input(event: InputEvent) -> void:
    if demo:
        return
    if hud.journal and hud.handle_book(event):
        refresh()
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
    if not overview:
        draw_leads()
    if not route.in_hollow():
        draw_trail()
        return
    draw_props()
    var p := route.point
    if overview or p.distance_to(FieldLight.CAMP)<490:
        flame(FieldLight.CAMP,1.12)
    if overview or (p.x<895 and p.y>726):
        flame(FieldLight.WEST,.77)
        flame(FieldLight.EAST,.77)
        resident(Vector2(450,951),14)
    if overview:
        return
    for site in Route.SITES:
        if not route.site_available(site): continue
        if (site=="oak" and "moss" in route.journey.offers()) or (site=="altar" and "rune" in route.journey.offers()):
            continue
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
