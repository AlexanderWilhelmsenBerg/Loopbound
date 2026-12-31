extends SceneTree
## Run with godot --headless --path games/hollow --script res://field/verify_field.gd
const Route := preload("res://field/route.gd")
const Field := preload("res://field/hollow.tscn")
const VIEWS := preload("res://field/capture.gd").VIEWS
var errors := 0

func _initialize() -> void:
    run.call_deferred()

func check(ok: bool, label: String) -> void:
    if not ok:
        errors += 1
        push_error(label)

# Offline flood of the ground floor. Probe at shoe scale and check the
# intervening steps along every new edge with the runtime movement code.
func reachable(r: Route, start: Vector2, targets: Array) -> void:
    var remaining := targets.duplicate()
    var queue: Array[Vector2] = [start]
    var seen := {start: true}
    var at := 0
    while at < queue.size() and not remaining.is_empty():
        var p := queue[at]
        at += 1
        r.point = p
        var site := r.near()
        if not site.is_empty():
            remaining.erase(site)
        for step in [Vector2.LEFT,Vector2.RIGHT,Vector2.UP,Vector2.DOWN]:
            var q: Vector2 = p + step * 8
            if seen.has(q):
                continue
            if not r.can_stand(q,false):
                seen[q] = true
                continue
            r.point = p
            r.upper = false
            if r.move(q-p) and not r.upper and r.point.distance_to(q)<0.1:
                queue.append(q)
                seen[q] = true
    check(remaining.is_empty(),"Unreachable from %s: %s" % [start,remaining])
    print("Flooded ",at," shoe positions from ",start," to ",targets)

func complete_action(r: Route, site: String) -> String:
    check(r.action==site and not r.discoveries.has(site),"Begin "+site+" before awarding it")
    var reached := false
    var note := ""
    for i in 200:
        if r.action.is_empty():
            break
        check(r.interact().is_empty(),"Ignore repeat action while busy")
        note = r.tick(1.0/30,Vector2.DOWN,true)
        check(r.can_stand(r.point,false),"Clear footing while approaching "+site)
        if r.performing():
            check(r.point==Route.STANCES[site] and r.heading==(0 if site=="pack" else 1),"Face "+site)
            check(not r.discoveries.has(site), "Wait for the animation before discovery")
            reached = true
    check(reached and r.action.is_empty() and site in r.discoveries,"Complete "+site)
    return note

func prop_actions() -> void:
    var r := Route.new()
    for start in [Route.SPAWN,Vector2(1894,1683),Vector2(1974,1693),Vector2(2044,1713),Route.STANCES.pack]:
        r.discoveries.clear()
        r.arrive(start,7)
        check(r.can_stand(start,false) and r.near()=="pack","Approach the pack from "+str(start))
        r.interact()
        check(complete_action(r,"pack").contains("Wren") and r.tracking()==1,"Clue after search")
        r.interact()
        check(r.action.is_empty() and r.tracking()==1,"No duplicate clue")
    r.discoveries.spring = true
    r.arrive(Vector2(1576,829),0)
    r.interact()
    r.arrive(Vector2(1496,486),1)
    check(r.verb(r.near())=="Open the chest","Closed chest prompt")
    r.interact()
    check(complete_action(r,"chest").contains("take a copper wrist guard"),"Chest find")
    r.arrive(Vector2(1116,692),0)
    r.interact()
    r.interact()
    r.arrive(Vector2(1496,486),1)
    check(r.verb(r.near())=="Inspect the open chest" and r.interact().contains("Only dry moss")
        and r.action.is_empty(),"Leaving the court does not refill the chest")
    check(not Route.new().discoveries.has("chest"),"Fresh visit starts with a closed chest")

func walk_start() -> void:
    var r := Route.new()
    for heading in 8:
        var direction := Vector2.UP.rotated(heading*PI/4)
        r.arrive(Route.SPAWN,heading)
        for tick in 6:
            r.tick(1./30,direction,false)
            if tick==0:
                check((r.point-Route.SPAWN).dot(direction)>.95,"Visible first step in heading "+str(heading))
        check(r.motion.clip=="Walk" and r.motion.frame==0 and absf(r.point.distance_to(Route.SPAWN)-6.5)<.02,
            "Reach first heel strike in 200 ms in heading "+str(heading))
    r.arrive(Route.SPAWN,2)
    for tick in 12: r.tick(1./60,Vector2.RIGHT,false)
    for tick in 24: r.tick(1./60,Vector2.ZERO,false)
    var before := r.point
    for tick in 2: r.tick(1./60,Vector2.LEFT,false)
    check(before.x-r.point.x>.95 and r.motion.clip=="WalkStart","Walk again during stationary recovery")
    for contact in [0,12]:
        for pause in [1,5,7]:
            r.arrive(Route.SPAWN,6)
            for tick in 6+contact: r.tick(1./30,Vector2.LEFT,false)
            var heel := r.point.x-6.5
            for tick in pause: r.tick(1./30,Vector2.ZERO,false)
            check(r.motion.clip==("WalkStopL" if contact==0 else "WalkStopR"),"Stop on the leading heel")
            r.tick(1./30,Vector2.LEFT,false)
            var offset: float = (r.motion.frame-contact)*13./12.
            check(r.motion.clip=="Walk" and absf(r.point.x-6.5+offset-heel)<.55,
                "Keep the planted foot in place after %d braking ticks"%pause)

func controls() -> void:
    var field := Field.instantiate()
    field.start_at_camp = true
    root.add_child(field)
    field.set_process(false)
    var r: Route = field.route
    var walk: Image = field.KESTREL.get_image()
    var work: Image = field.ACTIONS.get_image()
    for frame in [0,35,54,62]:
        var cell: Vector2i = field.Motion.cell(r.motion.pose(),0 if frame<36 else 1)
        var idle := walk.get_region(Rect2i(cell*64,Vector2i(64,64)))
        var contact := work.get_region(Rect2i(field.action_region(frame)))
        check(contact.get_data()==idle.get_data(),"Seamless interaction contact "+str(frame))
    check(field.branches.size()==Route.TREES.size(),"One sprite per tree")
    for i in field.branches.size():
        var tree: Sprite2D = field.branches[i]
        check(tree.position==Route.TREES[i],"Art and collision anchor agree")
        check(tree.offset==-Vector2(Route.Forest.PIVOT),"No camera shift at the roots")
        check(tree.is_pixel_opaque(Vector2(0,-13)),"Trunk covers its collision base")
    check(r.near()=="pack" and r.tracking()==0, "Spawn by the pack")
    var key := InputEventKey.new()
    key.pressed = true
    key.keycode = KEY_E
    field._unhandled_input(key)
    check(r.tracking()==0 and r.action=="pack" and field.hud.timeout==0,"E starts the search")
    for i in 44:
        field._process(1.0/30)
    var paused := r.action_time
    check(r.performing() and paused>0 and r.tracking()==0,"Kestrel rummages before finding the clue")
    key.keycode = KEY_J
    field._unhandled_input(key)
    Input.action_press("ui_left")
    for i in 20:
        field._process(1.0/30)
    check(field.hud.journal and r.action_time==paused and r.point==Route.STANCES.pack,"Journal pauses search")
    field._unhandled_input(key)
    Input.action_release("ui_left")
    for i in 130:
        field._process(1.0/30)
    check(r.tracking()==1 and field.hud.timeout>0 and field.hud.message.contains("Wren"),"Result after searching")
    check(field.hud.speaker=="kestrel","Kestrel narrates the finished search")
    r.arrive(Route.SPAWN,3)
    Input.action_press("ui_left")
    for i in 30: # First heel strike followed by one complete stride.
        field._process(1.0/30)
    Input.action_release("ui_left")
    for i in 28:
        field._process(1.0/30)
    check(absf(Route.SPAWN.x-r.point.x-39)<0.2 and r.motion.clip=="Idle","Walk, plant and settle")
    var tap := InputEventScreenTouch.new()
    tap.pressed = true
    tap.index = 3
    tap.position = Vector2(64,220)
    field._unhandled_input(tap)
    var drag := InputEventScreenDrag.new()
    drag.index = 3
    drag.position = Vector2(82,220)
    field._unhandled_input(drag)
    var from_touch := r.point
    field._process(1.0/30)
    check(r.point.x-from_touch.x>.95 and r.motion.clip=="WalkStart","Short stick drag walks on the first tick")
    drag.position = Vector2(106,220)
    field._unhandled_input(drag)
    for i in 20:
        field._process(1.0/30)
    check(r.motion.clip=="Run" and r.heading==2 and r.point.x-from_touch.x>40,
        "Pushing the stick farther picks up speed without stopping")
    tap.pressed = false
    field._unhandled_input(tap)
    for i in 28:
        field._process(1.0/30)
    check(field.hud.stick==Vector2.ZERO and r.motion.clip=="Idle","Touch release stops")
    field.hud.touch = true
    r.arrive(Route.SPAWN,6)
    var pad_y: float = field.get_viewport_rect().size.y-58
    for dx in [19.,34.]:
        r.arrive(Route.SPAWN,6)
        tap.pressed = true
        tap.position = Vector2(59.-dx,pad_y)
        field._unhandled_input(tap)
        field._process(1./120)
        check(Route.SPAWN.x-r.point.x>1.,"Touch the visible ring on the first 120 Hz frame without dragging")
        for i in 3: field._process(1./30)
        if dx>30: check(r.motion.clip=="Run" and absf(Route.SPAWN.x-r.point.x-7.5)<.02,"Full push launches promptly")
        tap.pressed = false
        field._unhandled_input(tap)
    r.discoveries.thorns = true
    r.arrive(Vector2(1487,494),1)
    tap.position = field.get_viewport_rect().size-Vector2(48,50)
    tap.pressed = true
    field._unhandled_input(tap)
    check(r.action=="chest" and field.hud.timeout==0,"Touch A starts chest animation")
    for i in 74:
        field._process(1.0/30)
    check("chest" in r.discoveries and field.hud.message.contains("wrist guard"),"Touch opens the chest")
    var button := InputEventMouseButton.new()
    button.pressed = true
    button.button_index = MOUSE_BUTTON_LEFT
    button.position = field.get_viewport_rect().size - Vector2(31,0)
    button.position.y = 31
    field._unhandled_input(button)
    check(field.hud.journal,"Touch layout still accepts a physical mouse")
    button.device = InputEvent.DEVICE_ID_EMULATION
    field._unhandled_input(button)
    check(field.hud.journal,"Ignore mouse events duplicated from touch")
    field.hud.toggle_journal()
    r.arrive(Vector2(2500,1465),0)
    for i in 116:
        r.tick(1.0/30, Vector2.UP, true)
        check(not r.upper, "Bank cannot mount the middle of the deck")
    check(r.point.y<1210,"Run under the bridge")
    r.arrive(Vector2(1910,1755),0)
    for i in 50:
        r.tick(1.0/30, Vector2(1,-1).normalized(), true)
    check(r.point.y>1732 and r.blocked,"Run into the pack")
    r.arrive(Vector2(2210,1360),2)
    var pad := InputEventJoypadButton.new()
    pad.device = 1
    pad.button_index = JOY_BUTTON_X
    pad.pressed = true
    Input.parse_input_event(pad)
    Input.flush_buffered_events()
    Input.action_press("ui_right")
    for i in 32:
        field._process(1.0/30)
    check(r.motion.clip=="Run" and r.upper,"A second controller can run onto the deck")
    Input.action_release("ui_right")
    pad = pad.duplicate()
    pad.pressed = false
    Input.parse_input_event(pad)
    Input.flush_buffered_events()
    field.free()

# A flood can pass even when a painted lane is broken, by using the other
# side of a loop. Walk every authored segment in both directions with the
# same footprint and step subdivision as player motion.
func roads() -> void:
    var data: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://field/roads.json"))
    var r := Route.new()
    r.discoveries = {"pack":true, "thorns":true}
    var walked := 0
    for label in data:
        var points: Array = data[label].slice(1)
        for reverse in [false,true]:
            if reverse:
                points.reverse()
            r.arrive(Vector2(points[0][0],points[0][1]),0)
            check(r.can_stand(r.point,false),"%s starts on solid ground" % label)
            for j in range(1,points.size()):
                var to := Vector2(points[j][0],points[j][1])
                var start := r.point
                var count := ceili(start.distance_to(to)/2)
                for k in range(1,count+1):
                    var expected := start.lerp(to,float(k)/count)
                    r.move(expected-r.point)
                    if r.point.distance_to(expected)>0.1 or r.upper:
                        check(false,"%s blocked near %s from %s" % [label,expected,start])
                        break
                walked += 1
    print("Followed ",data.size()," roads, ",walked," segments including return travel")

# Use actual eight-way run input through each junction, including over
# and under the same crossing. Only the thorn interaction changes maps.
func follow(r: Route, path: Array, label: String, backwards := false) -> bool:
    var points := path.slice(1)
    if backwards:
        points.reverse()
    var bridge := false
    for pair in points:
        var target := Vector2(pair[0],pair[1])
        for frame in 400:
            if r.point.distance_to(target)<3.0:
                break
            r.tick(1.0/30,(target-r.point).normalized(),true)
            bridge = bridge or r.upper
        if r.point.distance_to(target)>=3.0:
            check(false,"Run stalled on %s at %s going to %s" % [label,r.point,target])
            return false
    check(bridge==(label=="High road east"), "Correct floor during "+label)
    return true

func circuit() -> void:
    var routes: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://field/roads.json"))
    var r := Route.new()
    r.interact()
    complete_action(r,"pack")
    if not follow(r,routes["Camp green"],"Camp green"):
        return
    for label in ["Camp north","High road west","High road east"]:
        if not follow(r,routes[label],label):
            return
    check(r.near()=="spring","Run up to the spring")
    r.interact()
    for label in ["Spring north","South crossing","Camp east"]:
        if not follow(r,routes[label],label,true):
            return
    # Camp east joins Camp north at its fifth waypoint. Stay on the trail
    # instead of cutting back through the rocks to the start of the loop.
    if not follow(r,routes["Camp north"].slice(4),"Camp north"):
        return
    var fork: Array = routes["Western fork"].slice(0,5)
    if not follow(r,fork,"Western fork") or not follow(r,routes["Thorn trail"],"Thorn trail"):
        return
    r.interact()
    check(r.near()=="return","Take the hidden passage")
    if not follow(r,routes["Court entrance"],"Court entrance",true):
        return
    for label in ["Court stairs","Court chest"]:
        if not follow(r,routes[label],label):
            return
        check(r.near()==("altar" if label=="Court stairs" else "chest"),label+" ends at its landmark")
        if label=="Court chest":
            r.interact()
            complete_action(r,"chest")
        if not follow(r,routes[label],label,true):
            return
    if not follow(r,routes["Court entrance"],"Court entrance"):
        return
    r.interact()
    if not follow(r,routes["Thorn trail"],"Thorn trail",true):
        return
    if not follow(r,routes["Western fork"].slice(3),"Western fork"):
        return
    for label in ["Rope bridge","Watch steps"]:
        if not follow(r,routes[label],label):
            return
    check(r.near()=="sentry","Finish at the sentry")
    print("Ran camp, bridge, spring, riverbank, court and watch in one session")

func bridge_edges(r: Route) -> void:
    # Walk against every near post, including the wide tie-offs. The ravine
    # shares the trestle's plan position and must stay open underneath.
    for x in [683,716,739,803,874,949,1024,1070,1092,1124]:
        r.arrive(Vector2(x,1138),4)
        r.move(Vector2.DOWN*60)
        check(r.point.y<1150 and r.can_stand(r.point,false),"Inside the west ropes at %d"%x)
        r.move(Vector2.UP*60)
        check(r.point.y>=1120,"Inside the far west rail at %d"%x)
    for x in Route.SOUTH_POSTS:
        r.arrive(Vector2(x,1896),4)
        r.move(Vector2.DOWN*60)
        check(r.point.y<=1910 and r.can_stand(r.point,false),"South bridge near post at %d"%x)
        r.move(Vector2.UP*60)
        check(r.point.y>=1882,"South bridge far post at %d"%x)
    for p in [Vector2(803,1159),Vector2(2474,1917),Vector2(2500,1381)]:
        var top: bool = p.y==1381
        var recovered := Route.bridge_lane(p,top)
        check(not r.can_stand(p,top) and r.can_stand(recovered,top),"Recover old rail save at %s"%p)
    check(Route.bridge_lane(Vector2(2500,1381),false)==Vector2(2500,1381),"Retain the floor beneath the high rail")

func run() -> void:
    roads()
    circuit()
    var r := Route.new()
    check(r.mask.get_size()==Vector2i(Route.SIZE), "Collision mask matches world")
    check(r.can_stand(Route.SPAWN,false),"Spawn on grass")
    for root_pos in Route.TREES:
        check(not r.can_stand(root_pos,false),"Solid tree base at %s" % root_pos)
    for p in [Vector2(1987,1774),Vector2(1849,1714),Vector2(1950,1716),
            Vector2(2200,1450),Vector2(2360,1510),Vector2(1568,744),Vector2(-1,5)]:
        check(not r.can_stand(p,false), "Solid scenery at %s" % p)
    check(r.can_stand(Vector2(3045,1342),false),"No ghost trunk on the eastern trail")
    check(r.can_stand(Vector2(1712,1785),false),"Old camp root is clear")
    r.arrive(Vector2(1429,1420),4)
    r.move(Vector2.DOWN*66)
    check(r.point.y>1485,"The path beside the switchback stays open")
    r.arrive(Vector2(1160,1133),6)
    r.move(Vector2.LEFT*400)
    check(r.point.x>=1128 and r.near()=="watch","West closed until pack")
    r.arrive(Vector2(1576,829),0)
    check(r.interact().contains("0 / 2") and not r.can_stand(Vector2(1116,692),false),"Thorns locked")
    r.arrive(Route.SPAWN,3)
    r.interact()
    complete_action(r,"pack")
    r.interact()
    check(r.tracking()==1,"No duplicate credit")
    r.arrive(Vector2(1160,1133),6)
    r.move(Vector2.LEFT*512)
    check(r.point.x<661,"Rope bridge opens")
    bridge_edges(r)
    r.arrive(Vector2(2210,1360),2)
    r.move(Vector2.RIGHT*290)
    check(r.upper and r.elevation()>55 and absf(r.point.x-2500)<1,"Upper deck west ramp")
    r.move(Vector2.UP*100)
    check(r.upper and r.point.y>=1343,"Far rail")
    r.move(Vector2.DOWN*130)
    check(r.upper and r.point.y<1377,"Near rail")
    r.move(Vector2.UP*21)
    r.move(Vector2.RIGHT*260)
    check(not r.upper and r.point.x>2744,"Exit east ramp")
    r.move(Vector2.LEFT*549)
    check(not r.upper and r.point.x<2230,"Return west")
    r.arrive(Vector2(2206,1896),2)
    r.move(Vector2.RIGHT*278)
    check(not r.upper and r.point.x>2470,"Low crossing")
    reachable(r, Route.SPAWN, ["pack","oak","spring","watch","sentry","thorns","lookout"])
    r.arrive(Vector2(1576,829),0)
    check(r.interact().contains("1 / 2") and not r.discoveries.has("thorns"), "One clue is insufficient")
    r.arrive(Vector2(2940,1213),1)
    r.move(Vector2(76,-76))
    check(r.point.distance_to(Vector2(3016,1137))<1,"Repainted spring bend stays clear")
    r.move(Vector2.RIGHT*75)
    check(r.near()=="spring","Approach the spring from the high road")
    r.arrive(Vector2(3105,1257),0)
    r.move(Vector2.UP*124)
    check(r.near()=="spring","Walk up the middle of the southern spring path")
    r.interact()
    check(r.tracking()==2 and not r.can_stand(Vector2(1116,692),false),"Find second print before entering")
    r.arrive(Vector2(1576,829),0)
    r.interact()
    check(r.near()=="return" and r.can_stand(r.point,false),"Enter hidden path")
    var entry := r.point
    r.interact()
    check(r.near()=="thorns" and r.can_stand(r.point,false),"Exit to trail")
    reachable(r,entry,["return","altar","chest"])
    for v in VIEWS:
        check(r.can_stand(Vector2(v[1],v[2]),v[0]=="high"),"Invalid camera stop: "+str(v[0]))
    prop_actions()
    walk_start()
    controls()
    print("Hollow checks complete. Failures: ",errors)
    quit(1 if errors else 0)
