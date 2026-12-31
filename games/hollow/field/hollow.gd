extends Node2D
## The Hollow, an independent exploration scene. Positions remain fractional
## until the final viewport projection. All scene art uses the same pixel grid.

const Route := preload("res://field/route.gd")
const Crossing := preload("res://field/crossing.gd")
const Props := preload("res://field/workshop/objects.gd")
const HUD := preload("res://field/field_hud.gd")
const Motion := preload("res://motion.gd")
const KESTREL := preload("res://kestrel-walk.png")
const ACTIONS := preload("res://field/actions.png")
const CROWN := preload("res://field/crown.png")
const GROUND := preload("res://field/ground.png")
const TREE_SHADER := preload("res://field/tree.gdshader")
const FieldLight := preload("res://field/field_light.gd")
const Architecture := preload("res://field/architecture.gd")
var guard_turn := preload("res://field/guard_turn.gd").sheet()
const BellView := preload("res://field/bell_view.gd")
var tilt_village := true
var slope: BellView
var village: Architecture
var stage: Architecture
const VILLAGERS := preload("res://field/residents/villagers.png")
const NEIGHBOURS := preload("res://field/residents/neighbours.png")
const NEIGHBOUR_ROW := {"serah":0,"maren":1,"poll":2,"sema":3,"bess":4,"orren":5,
    "patient":6,"yew":6,"miller":7,"quarryman":8,"watchkeeper":9,"toren":10,"witch":11}
const Livelihood := preload("res://field/residents/livelihood.gd")
const RESIDENTS := ["nell","tavi","ada","ivo","rue","garran"]
var street_walks: Texture2D
const PEOPLE_SHEET := preload("res://field/places/people.png")
const WREN := preload("res://field/places/wren.png")
const WREN_PRONE := preload("res://field/places/wren-prone.png")
const PEOPLE := {"maren":0,"poll":1,"sema":2,"serah":3,"bess":4,"orren":5,"patient":6,
    "witch":7,"miller":8,"quarryman":9,"ferry":10,"watchkeeper":11,"yew":12,
    "lookout_hand":15,"teamster":16,"captain":17}
# Ambient actors use heel coordinates, with no quest offer or lead marker.
const ROADFOLK := preload("res://field/residents/roadfolk.png")
const Patrol := preload("res://field/residents/patrol.gd")
const CAST := {"witch":0,"sema":1,"baker":2,"florist":3,"urchin":4,"fisher":5,"carter":6,
    "laundress":7,"watchman":8,"stablehand":9,"gleaner":10,"student":11,"brewer":12,
    "armsman":13,"paymaster":14,"trapper":15,"sawbones":16,"porter":17,"bowyer":18,
    "east_spear":19,"lookout_hand":20}
const WORKERS := {"cook":18,"east_shield":21}
const WALK_ROW := 22
var patrol: Patrol
const OVERHANG := preload("res://field/overhang.gdshader")
var between := Node2D.new()
var front_rank := Node2D.new()
const Verge := preload("res://field/vale_edge.gd")
var verge := Verge.new()
var workers := {}
var active_area := ""
var start_at_camp := false
var follower := Vector2.ZERO
var wren_motion := Motion.new()
var wren_heading := 3
# The trestle and ravine share XY. Breadcrumb Z records the selected floor.
var wren_path: Array[Vector3] = []
var wren_upper := false
var partner := Node2D.new()
var last_leader := Vector2.ZERO
var wren_clock := 0.0
var wren_joined := false
const OCCLUSION := preload("res://field/foreground.gdshader")
var crowd := Node2D.new()
var foregrounds := {}
var land := preload("res://field/landform.gd").new()
var lighting := FieldLight.new()
var spray := preload("res://field/water/spring_spray.gd").new()
const Details := preload("res://field/field_details.gd")
var wildwood := preload("res://field/wildwood.gd").new()
var birds := preload("res://field/woodland.gd").new()
var route := Route.new()
const Signs := preload("res://field/practice/signs.gd")
var combat := preload("res://field/practice/combat_art.gd").new()
var deck := Crossing.new()
var rail := Crossing.new()
var avatar := Node2D.new()
var hud := HUD.new()
var woods := preload("res://field/greenroads/view.gd").new()
var city := preload("res://field/east/city.gd").new()
var exercises := preload("res://field/practice/exercises.gd").new()
const Story := preload("res://field/story/interlude.gd")
const Pendant := preload("res://field/story/pendant.gd")
const Actor := preload("res://action_studio/actor.gd")
var story := Story.new()
const Autosave := preload("res://field/autosave.gd")
var saves: Autosave
const Soundscape := preload("res://field/soundscape.gd")
var sound := Soundscape.new()
var playing := false
var suspended := false
var unfocused := false
var since_save := 0.
var waking := 0.
var performance := preload("res://field/field_actions.gd").new()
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
    add_child(sound)
    land.z_index = -2
    add_child(land)
    verge.z_index=-1
    add_child(verge)
    add_child(lighting)
    add_child(spray)
    spray.setup(lighting.material_pass,land.paint)
    hud.book.spring = spray.streams.get_texture()
    birds.z_index = 8
    add_child(birds)
    rail.front = true
    add_child(deck)
    add_child(avatar)
    avatar.draw.connect(draw_actor)
    add_child(partner)
    partner.draw.connect(draw_partner)
    performance.lighting = lighting
    performance.z_index = 3
    add_child(performance)
    add_child(rail)
    for surface in [between,front_rank,deck,rail]:
        var top := ShaderMaterial.new()
        top.shader = OVERHANG
        surface.material = top
    front_rank.z_index = 6
    add_child(between)
    between.draw.connect(roadside.bind(between,true))
    add_child(front_rank)
    front_rank.draw.connect(roadside.bind(front_rank,true))
    add_child(crowd)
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
    combat.setup(route,lighting)
    add_child(combat)
    add_child(camera)
    var layer := CanvasLayer.new()
    layer.layer = 2
    add_child(layer)
    layer.add_child(hud)
    layer.add_child(exercises)
    exercises.setup(self)
    exercises.closed.connect(func(note: String):
        show_note(note)
        refresh()
        checkpoint())
    hud.book.train.connect(func(id: String): exercises.open("course",id))
    layer.add_child(city)
    city.hide()
    city.changed.connect(func():
        if route.journey.day.ending!="": end_loop()
        elif not city.trip.visiting:
            city.close()
            resume_field()
        checkpoint())
    city.timber_road.connect(enter_woods)
    layer.add_child(woods)
    woods.hide()
    woods.changed.connect(func():
        if route.journey.day.ending!="": end_loop()
        elif not woods.trip.visiting:
            woods.close()
            if Route.East.ENTRY in route.journey.facts:
                city.show()
                city.queue_redraw()
            else: resume_field()
        checkpoint())
    layer.add_child(story)
    story.hide()
    story.picked.connect(start_new_game)
    story.closed.connect(resume_field)
    story.continued.connect(continue_game)
    route.party_step = allow_footstep
    hud.action.connect(interact)
    hud.passage.connect(start_pass)
    hud.written.connect(func(): performance.writing = 2.0)
    hud.book.attempted.connect(show_note)
    hud.book.amulet_used.connect(use_amulet)
    hud.route = route
    hud.touch = DisplayServer.is_touchscreen_available() or "--touch" in OS.get_cmdline_user_args()
    # Test tools and checkpoint scenes instantiate the field as a child.
    if get_tree().current_scene==self and not start_at_camp:
        start_story()
        if OS.has_feature("bellhollow_preview") or "--bellhollow-preview" in OS.get_cmdline_user_args():
            var visit := preload("res://field/hill_walk.gd").new()
            visit.field = self
            layer.add_child(visit)
    refresh()

func start_story(storage := Autosave.new()) -> void:
    saves = storage
    playing = false
    hud.hide()
    var detail := {}
    if saves.load_game(route):
        var j := route.journey
        detail = {"name":j.hero,"loop":"Loop %d"%(j.learning.loops+1),"place":hud.location()}
    story.opening(detail,route.journey.player,saves.message)

func continue_game() -> void:
    playing = true
    refresh()
    if route.has_partner() and saves.companion.is_finite() and route.can_stand(saves.companion,saves.upper):
        follower = saves.companion
        wren_upper = saves.upper
        wren_heading = saves.facing
        wren_joined = true
        last_leader = route.point
        wren_path.assign(saves.trail)
    if route.journey.day.ending!="":
        end_loop()
    elif Story.opening_page(saves.beat)>=0:
        story.display(saves.beat,route.journey.player)
        refresh()
    elif saves.beat!="":
        story.display(saves.beat,route.journey.player,route.journey.logbook.front().note)
    else:
        resume_field()
        if Route.East.ENTRY in route.journey.facts: enter_city()
        if Route.Trail.ENTRY in route.journey.facts: enter_woods()
        elif not city.visible: exercises.resume()

func enter_woods() -> void:
    if woods.open(route.journey,hud.touch):
        city.hide()
        hud.hide()
        hud.stick=Vector2.ZERO
        hud.finger=-1
    elif route.journey.day.ending!="": end_loop()
    checkpoint()

func enter_city() -> void:
    if city.open(route.journey,hud.touch):
        hud.hide()
        hud.stick=Vector2.ZERO
        hud.finger=-1
    elif route.journey.day.ending!="": end_loop()
    checkpoint()

func checkpoint() -> void:
    if not playing or not saves: return
    since_save = 0.
    var beat := story.scene if story.visible else ""
    hud.save_failed = not saves.store_game(route,beat,follower,wren_upper,wren_heading,wren_path)
    hud.queue_redraw()

func _notification(what: int) -> void:
    match what:
        NOTIFICATION_APPLICATION_PAUSED: suspended = true
        NOTIFICATION_APPLICATION_RESUMED: suspended = false
        NOTIFICATION_APPLICATION_FOCUS_OUT: unfocused = true
        NOTIFICATION_APPLICATION_FOCUS_IN: unfocused = false
        NOTIFICATION_WM_CLOSE_REQUEST: checkpoint()
        _: return
    sound.pause_audio(suspended or unfocused)
    if what in [NOTIFICATION_APPLICATION_PAUSED,NOTIFICATION_APPLICATION_FOCUS_OUT]:
        hud.finger = -1
        hud.stick = Vector2.ZERO
        woods.release_stick()
        city.release_stick()
        checkpoint()

func _exit_tree() -> void:
    checkpoint()

func start_new_game(role: int) -> void:
    story.display(Story.prologue[0].id,role)
    choose_hero(role)

func choose_hero(role: int) -> void:
    exercises.hide()
    # The title requires confirmation before it offers a replacement hero.
    if saves: saves.incompatible = false
    playing = true
    route.journey = Route.Journey.new(role)
    route.travel("orchard_row")
    active_area = ""
    if story.page>=0:
        hud.hide()
        refresh()
    else:
        resume_field()

func resume_field() -> void:
    hud.show()
    hud.timeout = 0.
    hud.finger = -1
    hud.stick = Vector2.ZERO
    refresh()

func dress_actor(actor: Node2D,controlled := false) -> void:
    actor.material = null
    if not stage: return
    var ink := ShaderMaterial.new()
    ink.shader = OCCLUSION
    ink.set_shader_parameter("contacts",stage.order_view.get_texture())
    ink.set_shader_parameter("controlled",controlled)
    ink.set_shader_parameter("painted_props",route.journey.ground!=null)
    if route.journey.ground:
        ink.set_shader_parameter("surfaces",route.journey.terrain_mask)
    actor.material = ink

func anchor(at: Vector2) -> Vector2:
    return slope.project(at) if slope else at

func actor_depth(actor: Node2D,heel: Vector2) -> void:
    var ink := actor.material as ShaderMaterial
    if not ink: return
    ink.set_shader_parameter("heels",roundf(heel.y))
    ink.set_shader_parameter("field_center",lighting.bounds.get_center())
    ink.set_shader_parameter("field_span",lighting.bounds.size)
    if slope: slope.bind(ink)

func visible_person(site: String) -> bool:
    var facts := route.discoveries
    if village and site in workers and site in route.journey.streets.poses:
        # Ambient workers go inside at the end of their shift. Quest
        # neighbours remain available at their own doors.
        return route.journey.streets.poses[site].stop!="home"
    if site=="wren": return "raid" not in facts
    if site=="toren": return route.journey.bound()
    if site=="patient": return "transport" in facts
    if site=="yew": return "bram" in facts and "transport" not in facts
    return true

func person_position(site: String) -> Vector2:
    if village and site in route.journey.Streets.trips: return route.journey.spot(site)
    if site in workers: return workers[site]
    if site=="wren":
        return follower if "walk_with_wren" in route.discoveries else route.journey.sites.wren
    # Bank and doorway clearances vary. Keep the prompt on the walking lane.
    var j := route.journey
    var offsets: Dictionary = j.areas[j.area].get("actor_offsets",{})
    var delta: Array = offsets.get(site,[0,-21])
    return j.sites[site]+Vector2(delta[0],delta[1])

# Large maps have a shoe mask plus the front edge of each painted object.
# Instantiate just the current map. The Hollow keeps its native dual surfaces.
func show_area() -> void:
    var key := route.journey.area
    var home := route.in_hollow()
    if key!=active_area: wildwood.spooked.clear()
    active_area = key
    slope = BellView.new(route.journey) if tilted() else null
    street_walks = load("res://field/residents/walks.png") if key==Route.Journey.Streets.TOWN else null
    performance.writing = 0.0
    if stage:
        stage.queue_free()
        stage = null
        village = null
    if route.journey.ground!=null or key in birds.VERGES:
        stage = Architecture.new()
        stage.z_index = -1
        add_child(stage)
        stage.setup(route.journey.terrain_mask,key,slope)
        if key=="village_bellhollow": village = stage
    workers.clear()
    for worker in route.journey.areas[key].get("workers",{}):
        workers[worker] = route.journey.location(key,route.journey.areas[key].workers[worker])
    patrol = null
    if route.watch:
        patrol=route.watch.patrol
        workers.scout=route.watch.posts.scout.at
    elif route.journey.areas[key].has("circuit"):
        patrol = Patrol.new(route.journey.areas[key].circuit,elapsed)
        workers.scout = patrol.position(elapsed)
    lighting.lanterns.clear()
    if stage: lighting.lanterns = stage.scenery.lamps.duplicate()
    lighting.in_hollow = home
    lighting.district = key
    var hillside := village!=null or key=="forest_path"
    lighting.material_pass.set_shader_parameter("village_relief",route.journey.height_texture if hillside else null)
    lighting.material_pass.set_shader_parameter("hillside",hillside)
    # Changing maps can happen after queue_redraw but before the render tick.
    # Detach the old cast before a draw callback can read the next town.
    for node in crowd.get_children():
        crowd.remove_child(node)
        node.queue_free()
    foregrounds.clear()
    dress_actor(avatar,true)
    dress_actor(partner)
    for i in 2:
        var actor := avatar if i==0 else partner
        var lead = performance.leads[i]
        lead.body.material = actor.material
        lead.shadow.material = actor.material
    deck.visible = home
    rail.visible = home
    for tree in branches:
        tree.visible = home
    var ext := ".png" if key in ["wizard_tower_inner",Route.Journey.Vale.ID] else ".webp"
    var art: Texture2D = GROUND if home else load("res://field/places/"+key+ext)
    land.enter(key,art,Route.MASK if home else route.journey.terrain_mask,Route.SIZE if home else route.journey.extent,
        route.journey.height_texture,route.mask if home else route.journey.ground)
    for site in route.journey.areas[key].sites.keys()+workers.keys():
        if site=="wren":
            foregrounds[site] = partner
            continue
        if site!="toren" and site not in PEOPLE and site not in RESIDENTS and site not in workers: continue
        var actor := Node2D.new()
        dress_actor(actor)
        actor.draw.connect(draw_person.bind(site,actor))
        crowd.add_child(actor)
        foregrounds[site] = actor
    wren_motion = Motion.new()
    wren_motion.choose(Motion.IDLE)
    wren_path.clear()
    wren_upper = false
    wren_clock = 0.
    wren_joined = false
    wren_heading = 3
    last_leader = route.point
    follower = route.journey.sites.wren if key=="orchard_row" else route.point+Vector2(33,9)
    if route.has_partner() and key!="orchard_row":
        place_follower()

func place_follower() -> void:
    wren_path.clear()
    follower = route.point
    wren_upper = route.upper
    last_leader = route.point
    for offset in [Vector2(-28,18),Vector2(38,0),Vector2(28,-19),Vector2(-32,0),
            Vector2(0,-34),Vector2(0,34),Vector2(0,-21),Vector2(0,21)]:
        var other: Vector2 = route.point+offset
        var clear := Route.DECK.has_point(other) if route.upper else not route.segment(route.point,other).is_empty()
        if clear:
            follower = other
            break

func companion(at: Vector2, texture: Texture2D, src: Rect2, pivot: Vector2, canvas: Node2D = self) -> void:
    var feet := anchor(at).round()
    canvas.draw_set_transform(feet,0,Vector2(1,.33))
    canvas.draw_circle(Vector2.ZERO,14,Color("17132796"))
    canvas.draw_set_transform(Vector2.ZERO)
    lighting.cast_shadows(canvas,feet,feet,texture,src,pivot)
    canvas.draw_texture_rect_region(texture,Rect2(feet-pivot,src.size),src)

func projected_follower() -> Vector2:
    return follower + Vector2.DOWN*Route.sag(follower.x) if wren_upper else follower

func draw_partner() -> void:
    draw_wren(projected_follower(),partner)

func draw_wren(at: Vector2, canvas: Node2D = self) -> void:
    if performance.leads[1].visible: return
    var cell := Motion.cell(wren_motion.pose(),wren_heading)
    companion(at,Actor.FIELD[1-route.journey.player],Rect2(Vector2(cell)*64,Vector2(64,64)),Vector2(32,56),canvas)

# Both pairs of boots must fit on the same floor. When the leader turns
# around, let the companion yield sideways in small, collision-tested steps.
func close_feet(a: Vector2, b: Vector2) -> bool:
    return ((a-b)/Vector2(22,15)).length_squared()<1.

func allow_footstep(to: Vector2, deck_top: bool) -> bool:
    if route.journey.area!=active_area: return true
    if not route.has_partner():
        return active_area!="orchard_row" or "raid" in route.discoveries or not close_feet(to,route.journey.sites.wren)
    if deck_top!=wren_upper or not close_feet(to,follower): return true
    var away := to.direction_to(follower)
    var side := route.point.direction_to(to).orthogonal()
    if side.dot(away)<0.: side = -side
    for vector in [away+side*1.18,away-side*1.18,away]:
        var p: Vector2 = follower+vector.normalized()*2.6
        if close_feet(to,p) or not route.can_stand(p,wren_upper): continue
        if route.next_floor(follower,wren_upper,p)!=wren_upper: continue
        if not route.can_stand((p+follower)*.5,wren_upper): continue
        wren_heading = posmod(roundi((p-follower).angle()/(PI/4))+2,8)
        follower = p
        wren_path.clear()
        return true
    return false

func update_wren(dt: float) -> void:
    if not route.has_partner() or (route.gate and route.performing()):
        last_leader = route.point
        return
    if not wren_joined:
        wren_joined = true
        if active_area=="wizard_tower_inner":
            follower = Vector2(683,457)
        last_leader = route.point
    # Follow the leader's actual footfalls around obstacles instead of taking a
    # straight line through the inside of a corner. Trim idle trail points.
    var moving := route.point.distance_to(last_leader)
    if moving>110:
        place_follower()
    elif moving>.05:
        # Passing the companion should turn them toward the new trail,
        # without retracing the first few steps back to the meeting point.
        if not wren_path.is_empty() and route.upper==wren_upper:
            var first := Vector2(wren_path[0].x,wren_path[0].y)
            if follower.distance_to(route.point)<follower.distance_to(first) \
                    and (route.upper or not route.segment(follower,route.point).is_empty()):
                wren_path.clear()
        wren_path.append(Vector3(route.point.x,route.point.y,1 if route.upper else 0))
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
        var sample := wren_path[0]
        var to := Vector2(sample.x,sample.y)
        var step := minf(distance,follower.distance_to(to))
        var next := follower.move_toward(to,step)
        if wren_upper==route.upper and close_feet(route.point,next):
            wren_path.clear()
            break
        if wren_upper==(sample.z>0.) and not route.can_stand(next,wren_upper):
            wren_path.clear()
            break
        follower = next
        distance -= step
        if follower.is_equal_approx(to):
            wren_upper = sample.z>0
            wren_path.pop_front()
    var delta := follower-before
    var gait := Motion.IDLE
    if delta.length()>.01:
        gait = "Run" if route.motion.request=="Run" else "Walk"
        wren_heading = posmod(roundi(delta.angle()/(PI/4))+2,8)
    elif route.motion.request==Motion.IDLE and route.point.distance_to(follower)>4:
        wren_heading = posmod(roundi((route.point-follower).angle()/(PI/4))+2,8)
    if wren_motion.request!=gait: wren_motion.choose_field(gait)
    wren_motion.advance_field()

func resident(at: Vector2,row: int,sheet: Texture2D = PEOPLE_SHEET,canvas: Node2D = self) -> void:
    # Match the Aseprite holds. Keep the blink brief and offset between neighbours.
    var phase := fposmod(elapsed+row*.27,2.)
    var frame := mini(3,int(phase/.38)) if phase<1.52 else (4 if phase<1.62 else 5)
    companion(at,sheet,Rect2(frame*64,row*64,64,64),Vector2(32,56),canvas)

const ValeScenery := preload("res://field/vale_scenery.gd")

func roadside(canvas: Node2D, front: bool) -> void:
    var key := route.journey.area
    if key!=Route.Journey.Vale.ID and key not in verge.panels: return
    var first := route.point.y
    var last := first
    if partner.visible:
        var other := projected_follower()
        first = minf(first,other.y)
        last = maxf(last,other.y)
    if canvas==between and first==last: return
    var offset := Vector2.ZERO if key==Route.Journey.Vale.ID else Route.Journey.Vale.origin(key)
    var view := Rect2(lighting.bounds.position+offset,lighting.bounds.size)
    var threshold := Vector2(route.point.x,last if canvas==front_rank else first)+offset
    canvas.draw_set_transform(-offset)
    ValeScenery.paint(canvas,view,threshold,front,elapsed,offset,last+offset.y if canvas==between else INF)
    canvas.draw_set_transform(Vector2.ZERO)

# Keep the hand-finished quest faces. Offset the two boots independently
# in the contact and passing poses and lift the coat on the passing beat.
func neighbour_stride(at: Vector2,row: int,pose: Dictionary,canvas: Node2D) -> void:
    var beat: float = pose.frame*PI*.25
    var lift := roundf(2.*absf(sin(beat)))
    var feet := anchor(at).round()
    var src := Rect2((int(pose.frame/2.)%4)*64,row*64,64,64)
    var pivot := Vector2(32,56+lift)
    lighting.cast_shadows(canvas,feet,feet,NEIGHBOURS,src,pivot)
    canvas.draw_set_transform(feet,0.,Vector2(1,.33))
    canvas.draw_circle(Vector2.ZERO,14,Color("17132796"))
    canvas.draw_set_transform(feet,0.,Vector2.ONE)
    for side in [0,1]:
        var step: float = cos(beat)*(1.-2.*side)
        var boot := src.position+Vector2(32*side,47)
        var heel := Vector2(32*side-32+roundf(step*2.),-9.-roundf(maxf(step,0.)*3.)-lift)
        canvas.draw_texture_rect_region(NEIGHBOURS,Rect2(heel,Vector2(32,17)),Rect2(boot,Vector2(32,17)))
    canvas.draw_texture_rect_region(NEIGHBOURS,Rect2(-pivot,Vector2(64,48)),Rect2(src.position,Vector2(64,48)))
    canvas.draw_set_transform(Vector2.ZERO)

func dining(at: Vector2,pose: Dictionary) -> bool:
    return pose.stop=="inn" and stage!=null and at in stage.scenery.seats

func sit_down(id: String,at: Vector2,canvas: Node2D) -> void:
    var centre: Vector2 = stage.scenery.seats[at]
    var worker := id in workers
    var sheet := ROADFOLK if worker else (NEIGHBOURS if id in NEIGHBOUR_ROW else VILLAGERS)
    var row: int = CAST[id] if worker else (NEIGHBOUR_ROW[id] if id in NEIGHBOUR_ROW else RESIDENTS.find(id))
    var beat := Livelihood.beat(id,"inn",elapsed)
    var idle := fposmod(elapsed+.47*row,3.)
    var frame := 4 if idle<.12 else (int(idle*2.)%4)
    if worker: frame = 6+maxi(0,beat)
    var cell := Rect2(frame*64,row*64,64,64)
    var feet := anchor(at).round()
    # Bend the legs under the seat. Keep the painted head and coat at
    # native resolution and use each neighbour's own boots for the shins.
    var side := 1 if at.x<centre.x else -1
    var dip := 1 if beat in [1,4] else 0
    var pivot := Vector2(32,49-dip)
    lighting.cast_shadows(canvas,feet,feet,sheet,cell,pivot,Vector2(64,56))
    canvas.draw_set_transform(feet,0,Vector2(side,1))
    var rear := at.y<centre.y-12
    if not rear:
        canvas.draw_texture_rect_region(sheet,Rect2(-27,-12,64,13),Rect2(cell.position+Vector2(0,44),Vector2(64,15)))
    var crop := Vector2(64,36 if rear else 41)
    canvas.draw_texture_rect_region(sheet,Rect2(-pivot,crop),Rect2(cell.position,crop))
    canvas.draw_set_transform(Vector2.ZERO)
    var task := Livelihood.duty(id,"inn",0,route.journey.facts)
    Livelihood.supper(canvas,feet,id,side,task,elapsed)

func at_work(id: String, at: Vector2, pose: Dictionary, canvas: Node2D) -> bool:
    if dining(at,pose):
        sit_down(id,at,canvas)
        return true
    var frame := Livelihood.beat(id,pose.stop,elapsed)
    if frame<0:
        if id not in workers or pose.stop not in ["work","market"]: return false
        # Rest the tool in both hands between bursts of work.
        frame=0
    var j := route.journey
    var task := Livelihood.duty(id,pose.stop,floori(j.day.phase()*24.),j.facts)
    if id in workers:
        companion(at,ROADFOLK,Rect2((6+frame)*64,CAST[id]*64,64,64),Vector2(32,56),canvas)
    else:
        var sheet := NEIGHBOURS if id in NEIGHBOUR_ROW else VILLAGERS
        var row: int = NEIGHBOUR_ROW[id] if id in NEIGHBOUR_ROW else RESIDENTS.find(id)
        companion(at,sheet,Rect2(frame*64,row*64,64,64),Vector2(32,56),canvas)
    Livelihood.draw(canvas,anchor(at).round(),id,task,frame,id in workers)
    return true

# Keep each coat, face and handheld prop on one canvas with a common foot row.
func update_people(p: Vector2,bounds: Rect2) -> void:
    var book := route.journey
    if village: book.streets.update(book.day)
    var visible_sites: Array = []
    var other := projected_follower().y if partner.visible else p.y
    for id in foregrounds:
        if id=="wren": continue
        var actor: Node2D = foregrounds[id]
        var at := person_position(id)
        actor.visible = visible_person(id) and (overview or bounds.grow(220 if slope else 90).has_point(at))
        actor_depth(actor,at)
        if not actor.visible: continue
        # A resident may stand between the two party members.
        if at.y<=minf(p.y,other): actor.z_index = 0
        elif at.y>maxf(p.y,other): actor.z_index = 6
        else: actor.z_index = 4 if at.y>p.y else 2
        visible_sites.append(id)
        actor.queue_redraw()
    visible_sites.sort_custom(func(a,b): return person_position(a).y<person_position(b).y)
    for i in visible_sites.size():
        var node: Node2D = foregrounds[visible_sites[i]]
        if node.get_index()!=i: crowd.move_child(node,i)

func draw_person(site: String,canvas: Node2D) -> void:
    var book := route.journey
    if book.area!=active_area: return
    var at := person_position(site)
    if village and site in book.streets.poses and book.streets.poses[site].heading>=0:
        var pose: Dictionary = book.streets.poses[site]
        if site in NEIGHBOUR_ROW:
            neighbour_stride(at,NEIGHBOUR_ROW[site],pose,canvas)
            return
        # Six neighbours, then the Bellhollow rows from the roadfolk sheet.
        var index: int = RESIDENTS.find(site) if site in RESIDENTS else RESIDENTS.size()+CAST[site]-CAST.baker
        var cell := Vector2((index%4)*8+pose.frame,floori(index/4.)*8+pose.heading)
        companion(at,street_walks,Rect2(cell*64,Vector2(64,64)),Vector2(32,56),canvas)
    elif village and site in book.streets.poses and at_work(site,at,book.streets.poses[site],canvas):
        return
    elif site in NEIGHBOUR_ROW:
        resident(at,NEIGHBOUR_ROW[site],NEIGHBOURS,canvas)
    elif route.watch and site in route.watch.posts:
        if route.duel: return
        var guard: Dictionary = route.watch.posts[site]
        var pose := patrol.frame if site=="scout" else 0
        companion(at,ROADFOLK,Rect2(pose*64,(WALK_ROW+guard.heading)*64,64,64),Vector2(32,56),canvas)
    elif site=="scout":
        var rect := Rect2(patrol.frame*64,(WALK_ROW+patrol.heading)*64,64,64)
        companion(at,ROADFOLK,rect,Vector2(32,56),canvas)
    elif site in CAST:
        resident(at,CAST[site],ROADFOLK,canvas)
    elif site in RESIDENTS:
        resident(at,RESIDENTS.find(site),VILLAGERS,canvas)
    else:
        resident(at,WORKERS[site] if site in workers else PEOPLE[site],PEOPLE_SHEET,canvas)

func draw_trail() -> void:
    var book := route.journey
    var data := book.facts
    Signs.pursuit(self,book,lighting.bounds.grow(10))
    if book.area=="forest_path":
        var window := lighting.bounds.grow(120 if slope else 20)
        Signs.cart_trail(self,book,window)
    if book.area=="wizard_tower_inner":
        resident(Vector2(724,384),13)
        if "rescued" not in data:
            var slab := Vector2(540,361)
            if book.player==0:
                draw_texture(WREN_PRONE,slab-WREN_PRONE.get_size()*.5)
            else:
                draw_set_transform(slab,-PI*.5)
                var cell := Motion.cell(0,4)
                draw_texture_rect_region(KESTREL,Rect2(-32,-32,64,64),Rect2(Vector2(cell)*64,Vector2(64,64)))
                draw_set_transform(Vector2.ZERO)
    if village: preload("res://field/yard.gd").visit(self,village,elapsed,lighting.sky.night)
    if lighting.fire!=Vector2.INF:
        flame(lighting.fire,1.24)
    if book.area=="bandit_camp":
        flame(Vector2(1200,858),1.28)
        for x in [1531,1712]:
            flame(Vector2(x,404),.76)
    if village:
        flame(village.hearth,.64)
        village.smoke(self,elapsed,lighting.sky.night)

func draw_leads() -> void:
    var book := route.journey
    for area in book.roads_home:
        var gate: Vector2 = book.roads_home[area]
        if not lighting.bounds.grow(60).has_point(gate) or not book.open_trail(gate): continue
        # Keep the road sign above a hero standing directly on the exit.
        var center := anchor(gate).round()-Vector2(0,61)
        var edge := Color("211626")
        var brass := Color("f4ce79")
        draw_circle(center,13,edge)
        draw_circle(center,11,brass)
        draw_circle(center,9,Color("19454b"))
        var side := -1 if area==book.back_area() else 1
        draw_rect(Rect2(center-Vector2(5,1),Vector2(11,3)),brass)
        for n in 4:
            for y in [-1,1]:
                draw_rect(Rect2(center+Vector2((4-n)*side-1,n*y-1),Vector2(3,3)),brass)
        draw_colored_polygon(PackedVector2Array([center+Vector2(-4,12),center+Vector2(4,12),center+Vector2(0,17)]),brass)
    for site in route.journey.offers(true):
        if site in Route.SITES: continue
        var p := route.journey.spot(site)
        if not route.journey.open_trail(p): continue
        if route.in_hollow() and Route.in_court(p) and not Route.in_court(route.point):
            continue
        var height := 65 if site in ["vane","wren"] or site in RESIDENTS else (82 if site in PEOPLE else 35)
        glint(anchor(p)-Vector2(0,height))

func tilted() -> bool:
    return tilt_village and not overview and route.journey.area in ["village_bellhollow","forest_path"]

func refresh() -> void:
    if route.journey.area!=active_area or tilted()!=(slope!=null):
        show_area()
    var p := route.projected().round()
    var crossing := route.gate!=null and route.performing()
    var zoom := 2.0 if crossing else 1.0
    if story.page>=0: zoom = 2.
    if route.field_battle(): zoom = 2.65
    var beat := route.ritual()
    if beat!="":
        var progress := route.action_time/float(Route.RITUAL[beat])
        zoom = 1.+1.85*smoothstep(0.,.18,progress)*(1.-smoothstep(.83,1.,progress))
    elif waking>0.:
        zoom = 1.+1.45*smoothstep(0.,1.4,waking)
    camera.zoom = Vector2.ONE*zoom
    var extent := get_viewport_rect().size * 0.5 / zoom
    performance.update(route,projected_follower(),route.has_partner())
    var size := Route.SIZE if route.in_hollow() else route.journey.extent
    var edge := extent.min(size*.5)
    if slope: edge = slope.margin(extent,p)
    var focus := (p-Vector2(0,30)).clamp(edge, size-edge).round()
    if not overview and active_area in Route.Journey.Vale.plan.footprints:
        if Route.Journey.Vale.unlocked(route.journey) or Route.Journey.Vale.pursuit(route.journey):
            focus=Verge.framing(route.journey,(p-Vector2(0,30)).round(),edge)
    if story.page>=0: focus = p-Vector2(16,19)
    if crossing:
        var progress := smoothstep(route.gate.crossing_time(0),route.gate.duration(),route.action_time)
        if route.manual_gate():
            progress=clampf((Route.Gate.STAND.y-route.gate.steps.at.y)/145.,0.,1.)
        focus = Vector2(450,roundf(929 - 52*progress))
        if route.manual_gate(): focus.y+=roundf(14.*(1.-progress))
    if route.field_battle():
        focus = route.combat_center()-Vector2(0,21)
    combat.visible = route.field_battle()
    combat.queue_redraw()
    avatar.visible = not combat.visible
    camera.position = focus
    var bounds := Rect2((focus-extent).floor(),extent*2)
    if slope:
        slope.frame(bounds,p)
        for lead in performance.leads:
            if lead.visible: lead.position = anchor(lead.position).round()
    lighting.fire = route.fire_position()
    lighting.zoom = zoom
    lighting.flash = route.gate.flare(route.action_time) if crossing else 0.0
    var solar := elapsed if demo or start_at_camp else route.journey.day.minutes/4.
    lighting.material_pass.set_shader_parameter("traveller",anchor(p)-Vector2(0,22))
    var goal := route.journey.target()
    var marker := Vector2(-9000,-9000)
    if not goal.is_empty() and route.journey.aim_area(goal)==active_area:
        marker = anchor(route.journey.spot(goal.site))-Vector2(0,30)
    lighting.material_pass.set_shader_parameter("marker",marker)
    lighting.update_light(elapsed,bounds,overview,solar,slope)
    if stage:
        if village:
            var day := route.journey.day
            stage.scenery.trade(day.START+day.minutes,route.journey.facts)
        stage.scenery.recognise_caps(route.journey.learning.fungi)
        stage.cast_shadows(lighting.cast,lighting.sun_strength)
        stage.follow(focus,extent*2,elapsed,lighting.sky.night)
        if village: lighting.hearth = village.hearth
    if route.watch:
        workers.scout=route.watch.posts.scout.at
    elif patrol:
        workers.scout = patrol.position(elapsed)
    front_rank.queue_redraw()
    actor_depth(avatar,p)
    if route.in_hollow():
        route.clearings.bind_ground(route.journey,land.paint)
    land.follow(lighting.bounds,elapsed,lighting.sky,slope)
    verge.follow(route.journey,lighting.bounds,overview,elapsed)
    var reflection := Vector2(land.mirror.x,land.mirror.y)
    lighting.material_pass.set_shader_parameter("water_center",slope.at_height(reflection,0.) if slope else reflection)
    spray.update_spring(elapsed,lighting.bounds,route.in_hollow(),not overview and zoom==1.,land.rings)
    birds.update(active_area,elapsed,lighting.bounds,lighting.cast,lighting.sky.night)
    avatar.position = anchor(p).round()
    # A second traversable plane runs behind the bridge. Only the deck,
    # not the upper rails, falls behind the actor on the high route.
    var below := not route.upper and absf(p.x-2500)<106 and absf(p.y-1384)<86
    var second := projected_follower()
    actor_depth(partner,second)
    var waiting := active_area=="orchard_row" and "raid" not in route.discoveries
    partner.visible = not combat.visible and (waiting or route.has_partner())
    lighting.material_pass.set_shader_parameter("partner",anchor(second)-Vector2(0,22) if partner.visible else Vector2(-9000,-9000))
    var beneath := partner.visible and not wren_upper and absf(second.x-2500)<106 and absf(second.y-1384)<86
    deck.z_index = 1
    rail.z_index = 5
    avatar.z_index = 0 if below else 3
    partner.z_index = 0 if beneath else 3
    if partner.visible and below==beneath:
        # Parent nodes inherit the same floor. Break depth ties by the heels.
        if (p.y<second.y)!=(avatar.get_index()<partner.get_index()):
            move_child(avatar,partner.get_index())
        if p.y<second.y and not beneath: partner.z_index = 5
        if p.y>=second.y and not below: partner.z_index = 2
    update_people(p,bounds)
    performance.leads[0].z_index = avatar.z_index-performance.z_index
    performance.leads[1].z_index = partner.z_index-performance.z_index
    partner.queue_redraw()
    var cel := player_cell()
    var body: Sprite2D = performance.leads[0].body
    var corner := avatar.position-Vector2(32,56)
    if performance.leads[0].visible:
        cel = [body.texture,body.region_rect]
        corner = body.global_position
    var behind_companion := partner.visible and second.y>p.y
    between.z_index = 4 if behind_companion else 2
    between.queue_redraw()
    shade_lead(between.material,cel,corner,bounds,behind_companion)
    shade_lead(front_rank.material,cel,corner,bounds,true)
    shade_lead(deck.material,cel,corner,bounds,below)
    shade_lead(rail.material,cel,corner,bounds,below or route.upper)
    for tree in branches:
        if not tree.visible: continue
        var root := tree.position
        # A trunk between the two walkers must hide only the one north of it.
        if root.y>p.y:
            tree.z_index = 4 if partner.visible and root.y<=second.y else 6
        else:
            tree.z_index = 2 if partner.visible and root.y>second.y else 0
        var leaves := tree.material as ShaderMaterial
        leaves.set_shader_parameter("clock",elapsed)
        shade_lead(leaves,cel,corner,bounds,root.y>p.y and absf(root.x-p.x)<200. and root.y-p.y<300.)
        var shift := clampf((root.x-focus.x)*.033,-8,8)
        leaves.set_shader_parameter("parallax",0.0 if overview else shift)
    avatar.queue_redraw()
    hud.queue_redraw()
    queue_redraw()

func _process(dt: float) -> void:
    if suspended or (unfocused and playing) or demo: return
    var action := route.action
    var area := route.journey.area
    var day := route.journey.day
    var hp := day.hp
    var ended := day.ending!=""
    var duel := route.duel
    var trail: Dictionary = route.journey.facts.get(Route.Lessons.HUNT,{})
    var arrow: bool = trail.get("phase")=="flight"
    advance_field(dt)
    sound.tick(route,playing,dt,duel,arrow)
    if not playing or ended: return
    since_save+=dt
    if area!=route.journey.area or action!=route.action or day.hp!=hp or day.ending!="" or since_save>=(1. if route.duel else 6.):
        checkpoint()

func advance_field(dt: float) -> void:
    var j := route.journey
    if story.visible:
        story.age+=dt
        story.queue_redraw()
        if story.in_menu() or story.page>=0: return
        if not j.day.spend(dt): end_loop()
        return
    waking = maxf(0.,waking-dt)
    if not j.day.ending.is_empty():
        if hud.journal or hud.choosing: end_loop()
        hud.death_age+=dt
        hud.queue_redraw()
        return
    if not j.day.spend(dt):
        end_loop()
        return
    Route.Sense.tick(j,dt)
    j.learning.notice = maxf(0.,j.learning.notice-dt)
    if not still:
        elapsed += dt
    if woods.visible:
        woods.tick(dt)
        return
    if city.visible:
        city.tick(dt)
        return
    # The camp stays dangerous while reading, writing or practising.
    if route.watch and not route.duel and (hud.journal or hud.choosing or exercises.visible):
        route.alarm(route.watch.advance(j,route.point,dt))
        if route.duel:
            stop_for_alarm()
            refresh()
            return
    if exercises.visible:
        exercises.tick(dt)
        return
    if not hud.journal and not hud.choosing:
        var direction := Input.get_vector("ui_left","ui_right","ui_up","ui_down")
        direction += Vector2(float(Input.is_key_pressed(KEY_D))-float(Input.is_key_pressed(KEY_A)),
            float(Input.is_key_pressed(KEY_S))-float(Input.is_key_pressed(KEY_W)))
        if hud.stick.length()>.18:
            direction = hud.stick
        var running := Input.is_key_pressed(KEY_SHIFT) or hud.stick.length()>.75 or Input.is_action_pressed("field_run")
        hud.tick_message(dt)
        if performance.writing>0.0:
            if direction.length()<=0.22:
                performance.writing = maxf(0.0,performance.writing-dt)
                if route.watch:
                    route.alarm(route.watch.advance(j,route.point,dt))
                    if route.duel: stop_for_alarm()
                refresh()
                return
            performance.writing = 0.0
        var pending := route.action
        var beat: String = route.pending.get("id","")
        var result := route.tick(dt,direction.limit_length(),running)
        if route.boundary_beat!="": beat=route.boundary_beat
        if pending=="pass" and route.gate==null:
            hud.stick=Vector2.ZERO
            hud.finger=-1
        if route.duel and route.duel.foe==Route.Duel.BANDIT and pending!="fight":
            stop_for_alarm()
        if not present_story(beat,result):
            show_note(result,pending)
            if result.is_empty() and route.action.is_empty():
                var tip := j.tracking_tip(route.point)
                if not tip.is_empty():
                    hud.converse(tip,"Tracking")
        update_wren(dt)
        if j.area=="orchard_row" and active_area==j.area and not still:
            land.ford_step(0,route.point,j.ground,elapsed)
            if route.has_partner(): land.ford_step(1,follower,j.ground,elapsed)
    if not j.day.ending.is_empty(): end_loop()
    else: refresh()

func stop_for_alarm() -> void:
    exercises.hide()
    hud.journal=false
    hud.book.hide()
    hud.choosing=false
    hud.stick=Vector2.ZERO
    hud.finger=-1
    hud.timeout=0.
    hud.show()
    performance.writing=0.

func end_loop() -> void:
    woods.close()
    city.close()
    exercises.hide()
    story.hide()
    hud.show()
    hud.journal = false
    hud.book.hide()
    hud.choosing = false
    hud.stick = Vector2.ZERO
    hud.finger = -1
    hud.timeout = 0
    hud.death_age = 0.
    performance.writing = 0.
    refresh()

func wake() -> void:
    route.rewind()
    elapsed = 0.
    active_area = ""
    end_loop()
    if route.journey.bound():
        waking = 1.5
        hud.return_to_oak()
        refresh()

func use_amulet(id: String, confirmed: bool) -> void:
    var lines := Route.Teachers.replies(route.journey,id,"amulet_"+id)
    var note := Route.Amulet.use(route,id,confirmed)
    if route.journey.day.ending!="":
        end_loop()
        return
    hud.toggle_journal()
    if not hud.discuss(lines,note,id): show_note(note,id)
    refresh()

func start_pass(method: int) -> void:
    if route.near()=="pack" and method in [0,2]:
        exercises.open("course","sword" if method==0 else "tracking")
        return
    show_note(route.interact(method),"pass")
    refresh()

func interact() -> void:
    if hud.journal:
        hud.confirm()
        return
    if not route.action.is_empty() or hud.choosing: return
    performance.writing = 0.0
    if hud.advancing(route.near()):
        hud.next_reply()
        return
    if route.near()==Route.Trail.ENTRY:
        enter_woods()
        return
    if route.near()==Route.East.ENTRY:
        enter_city()
        return
    if route.near()=="hazel":
        exercises.open("quarry")
        return
    if route.choice(route.near()):
        hud.offer_pass()
        refresh()
        return
    var choice := route.trial()
    if not choice.is_empty():
        hud.toggle_journal()
        hud.book.open_trial(choice)
        refresh()
        return
    # A successful encounter can remove the offer or change areas immediately.
    var site := route.near()
    var offer: Dictionary = route.journey.offers().get(site,{})
    var step: String = offer.get("id","")
    var lines := Route.Teachers.replies(route.journey,site,step) if route.journey.has_all(offer.get("needs",[])) else []
    var note := route.interact()
    if offer.has("arrival"): step=offer.arrival.id
    if site=="spring" and not note.is_empty():
        land.ripple(land.WATERLINE,elapsed,1.45)
    if present_story(step,note):
        refresh()
        return
    if route.has_partner() and active_area==route.journey.area and route.point.distance_to(last_leader)>110:
        place_follower()
    if offer.has("scene") and offer.key in route.discoveries and not note.is_empty():
        hud.converse(offer.scene,"Copper Bell" if offer.scene=="supper" else "The cookfire")
    elif not hud.discuss(lines,note,site):
        show_note(note,site)
        if step=="transport" and step in route.discoveries and not note.is_empty():
            hud.topic = step
            hud.timeout = 5.5
        if step in ["transport","bell_done"] and step in route.discoveries and "bell_done" in route.discoveries:
            HUD.Handcart.ring(self)
    if not route.action.is_empty():
        hud.timeout = 0
    refresh()

func present_story(beat: String, note: String) -> bool:
    if note.is_empty() or beat not in Story.TILES or beat not in route.discoveries: return false
    hud.hide()
    hud.finger = -1
    hud.stick = Vector2.ZERO
    story.display(beat,route.journey.player,note)
    return true

func show_note(note: String, site := "") -> void:
    if not note.is_empty():
        if route.journey.area=="orchard_row" and site in ["wren","baskets","hedge"]:
            hud.converse("meet" if site=="wren" else site)
            return
        hud.replies.clear()
        hud.topic = ""
        hud.speaker = site
        if site in ["stile","reeds","pack","chest","oak","watch","spring","thorns"]:
            hud.speaker = route.journey.hero.to_lower()
        hud.message = note
        hud.timeout = 4.5

func _unhandled_input(event: InputEvent) -> void:
    if suspended or (unfocused and playing) or demo: return
    if woods.visible:
        woods.handle(event)
        return
    if city.visible:
        city.handle(event)
        return
    # Exercises also save partial rounds that change neither facts.size()
    # nor the clock. Let the activity own that checkpoint, once per tap.
    if exercises.visible:
        exercises.handle(event)
        return
    var j := route.journey
    var count := j.facts.size()
    var area := j.area
    var minutes := j.day.minutes
    var track := j.tracked
    var beat := story.scene
    var action := route.action
    handle_input(event)
    # Observe results after journal, choice and touch signals have run.
    if playing and (j!=route.journey or count!=j.facts.size() or area!=j.area or minutes!=j.day.minutes \
            or track!=j.tracked or beat!=story.scene or action!=route.action):
        checkpoint()

func handle_input(event: InputEvent) -> void:
    if story.visible:
        story.handle(event)
        return
    if not route.journey.day.ending.is_empty():
        if event is InputEventKey and event.pressed and not event.echo and event.keycode in [KEY_E,KEY_SPACE,KEY_ENTER]:
            wake()
        elif event is InputEventJoypadButton and event.pressed and event.button_index==JOY_BUTTON_A:
            wake()
        elif (event is InputEventScreenTouch or event is InputEventMouseButton) and event.pressed and event.device!=InputEvent.DEVICE_ID_EMULATION:
            if event is InputEventMouseButton and event.button_index!=MOUSE_BUTTON_LEFT: return
            if route.journey.bound() and hud.death_age<Pendant.RETURN_TIME:
                if not HUD.UI.skip_box(get_viewport_rect().size).has_point(event.position): return
            wake()
        return
    if route.duel or route.ritual()!="": return
    if hud.choosing:
        hud.pass_input(event)
        return
    if not hud.journal and (route.action=="" or route.manual_gate()) and Route.Sense.pressed(event,Route.Sense.button(get_viewport_rect().size)):
        if Route.Sense.use(route.journey):
            refresh()
            checkpoint()
        return
    if route.gate:
        if route.manual_gate():
            if hud.steps_input(event):
                route.gate.steps.quiet=not route.gate.steps.quiet
                checkpoint()
            elif event is InputEventScreenTouch or event is InputEventScreenDrag or event is InputEventMouseButton or event is InputEventMouseMotion:
                if event is InputEventScreenDrag or event is InputEventMouseMotion or not event.pressed or (event.position.x<get_viewport_rect().size.x*.56 and event.position.y>60):
                    hud.pointer(event)
        return
    if hud.journal and hud.handle_book(event):
        refresh()
        return
    if route.watch and route.action=="" and hud.steps_input(event):
        route.toggle_steps()
        refresh()
        checkpoint()
        return
    if event is InputEventKey and event.pressed and not event.echo:
        match event.keycode:
            KEY_E, KEY_ENTER, KEY_SPACE: interact()
            KEY_K:
                hud.toggle_journal()
                hud.book.change_tab(3)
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

func shade_lead(ink: ShaderMaterial,cel: Array,corner: Vector2,bounds: Rect2,over: bool) -> void:
    var active := over and not overview and not combat.visible
    ink.set_shader_parameter("reveal",active)
    if active:
        ink.set_shader_parameter("lead_page",cel[0])
        ink.set_shader_parameter("lead_cell",cel[1].position)
        ink.set_shader_parameter("lead_span",bounds.size)
        ink.set_shader_parameter("lead_origin",bounds.position-corner)

func player_cell() -> Array:
    var pose := route.sprite_pose()
    var region := Rect2(Motion.cell(pose,route.heading)*64,Vector2(64,64))
    var role := route.journey.player
    var texture: Texture2D = Actor.FIELD[role]
    var beat := route.ritual()
    var progress := 0.
    if beat!="":
        progress=route.action_time/float(Route.RITUAL[beat])
        texture = Pendant.CLASP
        region = Rect2(64*Pendant.pose(beat=="wear_amulet",progress),64*role,64,64)
    elif route.crouched():
        texture = Actor.ACTIONS[role]
        var frame := int(route.watch.stride/2.8)%16 if route.watch.stepping else 0
        region = Rect2(frame*64,route.heading*64,64,64)
    elif route.performing() and role==1:
        region = Rect2(Vector2(Motion.cell(0,route.heading))*64,Vector2(64,64))
    elif route.performing():
        texture = ACTIONS
        var frame := floori(route.action_time*15)
        if route.action=="pack":
            # Loop the alternating hands between the bend and the recovery.
            var left := ceili((Route.SEARCH_TIME-route.action_time)*15.)
            if left<=9: frame = 36-left
            elif frame>=9: frame = 9+(frame-9)%18
            region = action_region(mini(35,frame))
        else:
            region = action_region(54+mini(8,frame))
    return [texture,region]

func draw_actor() -> void:
    if performance.leads[0].visible: return
    var cel := player_cell()
    var texture: Texture2D = cel[0]
    var region: Rect2 = cel[1]
    var beat := route.ritual()
    var shade := Color("26152a57")
    var size := 12 if route.motion.clip == "Run" and route.motion.frame%9>6 else 15
    for j in range(-5,6):
        var wide := roundi(size*sqrt(1-j*j/30.0))
        avatar.draw_rect(Rect2(-wide,j+1,wide*2,1),shade)
    lighting.cast_shadows(avatar,Vector2.ZERO,avatar.position,texture,region,Vector2(32,56))
    if beat=="" and route.journey.player==1 and route.performing():
        rummage(texture,region)
        return
    avatar.draw_texture_rect_region(texture,Rect2(-32,-56,64,64),region)
    if beat!="": Pendant.glimmer(avatar,beat=="wear_amulet",route.action_time/float(Route.RITUAL[beat]))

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

# Wren plants both boots, bends over the flap and reaches alternately.
# The latch needs one short reach to the right and releases with the lid.
func rummage(tex: Texture2D, src: Rect2) -> void:
    var t := route.action_time
    var pack := route.action=="pack"
    var end := Route.SEARCH_TIME if pack else .85
    var lean := smoothstep(0.,.25,t)*(1.-smoothstep(end-.3,end,t))
    var turn := sin(t*13.) if pack else 1.
    var dip := roundf((9.+absf(turn))*lean)
    var side := roundf((2. if pack else 4.)*turn*lean)
    var pivot := Vector2(-32,-56)
    avatar.draw_texture_rect_region(tex,Rect2(-32,-15,64,23),Rect2(src.position+Vector2(0,41),Vector2(64,23)))
    for arm in [-1,1]:
        if not pack and arm<0: continue
        var shoulder := Vector2(arm*7+side,-24+dip)
        var grip := Vector2(arm*10+side*2,-17-lean*(4.+arm*turn*6.)).round()
        avatar.draw_line(shoulder,grip,Color("211833"),7)
        avatar.draw_line(shoulder,grip,Color("196073"),5)
        avatar.draw_circle(grip,3,Color("251635"))
        avatar.draw_circle(grip,2,Color("edb16d"))
    avatar.draw_texture_rect_region(tex,Rect2(pivot+Vector2(side,dip),Vector2(64,41-dip)),
        Rect2(src.position,Vector2(64,41)))

func draw_props() -> void:
    var t := route.action_time
    var searching := route.performing() and route.action=="pack"
    var opening := route.performing() and route.action=="chest"
    if searching:
        var flap := mini(5,floori(minf(t-.06,Route.SEARCH_TIME-.45-t)*16))
        if flap>=0:
            draw_texture_rect_region(ACTIONS,Rect2(1943,1656,64,64),action_region(36+flap))
    if (opening and t>=4./15) or "chest" in route.discoveries:
        var lid := mini(9,floori(t*15)-4) if opening else 9
        draw_texture_rect_region(ACTIONS,Rect2(1495,417,64,64),action_region(42+lid))
    if not (searching or opening):
        return
    var rise := t-(Route.SEARCH_TIME-.88 if searching else .74)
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
    var focused := Route.Sense.active(route.journey)
    var source := Route.Amulet.signal_site(route)
    if source!="":
        var center: Vector2 = route.journey.spot(source)
        if focused: Route.Sense.shimmer(self,center,elapsed,true)
        for ring in 2:
            var phase := fposmod(elapsed*.74+ring*.5,1.)
            var radius := 6.+phase*18.
            var color := Color(.45,1.,.77,1.-phase)
            for i in 32:
                var p := Vector2.from_angle(i*TAU/32.)*Vector2(radius,radius*.5)
                draw_rect(Rect2(center+p.round(),Vector2(2,2)),color)
    roadside(self,false)
    if route.journey.area=="forest_path" and route.journey.bound():
        var sign:=Route.Trail.GATE+Vector2(0,-24)
        woods.art.signpost(self,sign,"Alderwood")
        glint(sign-Vector2(0,63))
    var window := lighting.bounds.grow(120 if slope else 32)
    if story.page<0 and not route.duel:
        wildwood.draw(self,route.journey,window,elapsed,lighting.sky.night)
        Details.draw(self,route.journey,window,elapsed,lighting.sky.night)
        Signs.study_beds(self,route.journey,window)
    Props.paint(self,route.journey,lighting,"amulet" if route.ritual()=="search_hollow" else "",slope)
    if story.page<0 and not overview and not route.gate and not route.duel and route.ritual()=="":
        draw_leads()
    if not route.in_hollow():
        if route.watch and not route.duel and not overview:
            route.watch.draw(self,route.point,lighting.bounds,focused)
            if focused:
                var scout := route.watch.patrol
                for i in range(1,8):
                    var time: float = route.watch.state.time-i*.37
                    if time<0.: break
                    var mark := scout.position(time,false)
                    if not lighting.bounds.has_point(mark): continue
                    var direction := mark.direction_to(scout.position(time+.03,false))
                    Signs.footprint(self,mark,direction.angle()+PI*.5)
                    Route.Sense.shimmer(self,mark,elapsed)
        draw_trail()
        return
    draw_props()
    if Route.Lessons.ready(route.journey):
        var opening := Route.Lessons.MOUTH
        for n in 5:
            var print_at := opening+Vector2(11*n,-8*n+4*(n%2))
            Signs.footprint(self,print_at,2.3,1.)
            if focused: Route.Sense.shimmer(self,print_at,elapsed)
        glint(opening-Vector2(0,22))
    if not route.duel:
        Signs.field(self,route,lighting.bounds.grow(42),elapsed)
    var p := route.point
    if overview or p.distance_to(FieldLight.CAMP)<490:
        flame(FieldLight.CAMP,1.12)
    if overview or (p.x<895 and p.y>726):
        flame(FieldLight.WEST,.77+lighting.flash*.86)
        flame(FieldLight.EAST,.77)
        if route.duel: return
        if "sentry_defeated" in route.discoveries: return
        var guarding := Route.Gate.POST
        if route.gate and route.performing():
            guarding = route.gate.guard(route.action_time)
        var stride := route.gate.guard_stride(route.action_time) if route.gate and route.performing() else 0.0
        var east := false
        if route.manual_gate():
            var gate := route.gate
            if focused: Route.Sense.draw_fan(self,gate.sight(route.action_time))
            Route.Sense.ring(self,gate.steps.at,gate.radius,gate.steps.quiet,gate.moving)
            east = gate.east(route.action_time)
        elif stride>0:
            east = not route.gate.magic
        var frame := preload("res://field/guard_turn.gd").source(stride,east,elapsed)
        companion(guarding,guard_turn,frame,Vector2(32,56))
    if overview or route.gate or route.duel or route.ritual()!="":
        return
    for site in Route.SITES:
        if not route.site_available(site): continue
        if (site=="oak" and "moss" in route.journey.offers()) or (site=="altar" and "rune" in route.journey.offers()):
            continue
        if site==route.action or (site in route.discoveries and site not in ["return","thorns"]):
            continue
        if site in ["return","altar","chest"] and not Route.in_court(p):
            continue
        if site=="thorns" and (Route.in_court(p) or route.tracking()<2):
            continue
        var spot: Vector2 = Route.SITES[site][0]
        if p.distance_to(spot)<255:
            glint(spot-Vector2(0,67 if site=="sentry" else 42))
    if route.tracking()>=2 and p.y>750:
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
