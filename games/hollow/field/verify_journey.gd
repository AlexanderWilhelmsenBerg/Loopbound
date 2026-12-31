extends SceneTree
## Check the production adventure independently of the camp-only art fixtures.
const Route := preload("res://field/route.gd")
const FieldGame := preload("res://field/hollow.gd")
const Field := preload("res://field/hollow.tscn")
var errors := 0
var count := 0
var stands := {}

func _initialize() -> void:
    run.call_deferred()

func check(ok: bool, label: String) -> void:
    if not ok:
        errors += 1
        push_error(label)

# Sample the connected ground from each arrival point, including cross-paths.
# Keep one legally reachable position for each interaction in the playthrough.
func survey(r: Route, start: Vector2, markers: Array) -> void:
    var j := r.journey
    var remaining := markers.duplicate()
    var queue: Array[Vector2] = [start]
    var seen := {start:true}
    var at := 0
    check(r.can_stand(start,false),"Invalid spawn in "+j.area)
    while at<queue.size() and not remaining.is_empty():
        var p := queue[at]
        at+=1
        for site in remaining.duplicate():
            var reach: float = Route.SITES[site][1] if site in Route.SITES else 21.0
            if p.distance_to(j.sites[site])<=reach:
                remaining.erase(site)
                stands[site] = p
        for step in [Vector2.LEFT,Vector2.RIGHT,Vector2.UP,Vector2.DOWN]:
            var q: Vector2 = p+step*10
            if q in seen: continue
            seen[q] = true
            if r.can_stand(q,false) and r.can_stand((q+p)*.5,false):
                queue.append(q)
    check(remaining.is_empty(),"Unreachable in %s from %s: %s" % [j.area,start,remaining])

# Check the wagon and both wheels through the switchback, plus the two
# narrow walks. A connected mask alone doesn't rule out a steep shortcut.
func check_forest_grade(r: Route, roads: Array) -> void:
    var j := r.journey
    check(j.heights!=null and j.heights.get_size()==Vector2i(540,360),"Load the Forest Path survey")
    check(j.elevation_at(j.sites.village)-j.elevation_at(j.sites.cart)>60.,"Pass above Wagon Bend")
    check(j.elevation_at(j.sites.patrol)-j.elevation_at(Vector2(360,313)*3)>24.,"Road above the foot of the bank")
    for p in [Vector2(311,279),Vector2(269,292),Vector2(142,353),Vector2(519,103),Vector2(633,363)]:
        check(not r.can_stand(p*3,false),"Solid bank, revetment, wagon or ravine at "+str(p))
    for i in roads.size():
        var line: Array = roads[i]
        var profile := PackedFloat32Array()
        for k in range(1,line.size()-2,2):
            var a := Vector2(line[k],line[k+1])*3
            var b := Vector2(line[k+2],line[k+3])*3
            var side := a.direction_to(b).orthogonal()*6.
            var length := ceili(a.distance_to(b))
            for n in length:
                var p := a.lerp(b,float(n)/length)
                check(r.can_stand(p,false),"Clear walking line at "+str(p))
                if i<2:
                    check(r.can_stand(p+side,false) and r.can_stand(p-side,false),"Cart clearance at "+str(p))
                profile.append(j.elevation_at(p))
                if profile.size()>24:
                    check(absf(profile[-1]-profile[-25])<=(7. if i<2 else 9.),"Abrupt slope near "+str(p))

func forest_path() -> void:
    var r := Route.new()
    var j := r.journey
    r.travel("forest_path")
    var area: Dictionary = j.areas[j.area]
    check_forest_grade(r,area.roads)
    # Check the two through roads against the finished paint. Sample a
    # neighbourhood so a pebble, shadow or patch of grass cannot fail it.
    var image: Image = load("res://field/places/forest_path.webp").get_image()
    if image.is_compressed(): image.decompress()
    for road in area.roads.slice(0,2):
        for i in range(1,road.size()-2,2):
            var a := Vector2(road[i],road[i+1])
            var b := Vector2(road[i+2],road[i+3])
            for n in 4:
                var at := Vector2i(a.lerp(b,n*.25)*Vector2(image.get_size())/Vector2(720,480))
                var dirt := 0
                for y in range(-5,6):
                    for x in range(-5,6):
                        var color := image.get_pixelv(at+Vector2i(x,y))
                        if color.r>.58 and color.r>1.10*color.g and color.g>1.17*color.b: dirt+=1
                check(dirt>=60,"Dirt road interrupted at "+str(at))
    for name in area.tracks:
        var points: Array = area.tracks[name]
        for i in range(0,points.size()-2,2):
            var a := Vector2(points[i],points[i+1])*3
            var b := Vector2(points[i+2],points[i+3])*3
            for n in 10: check(r.can_stand(a.lerp(b,n*.1),false),"Follow "+name+" near "+str(a))
    for rock in [Vector2(328,153),Vector2(406,270),Vector2(444,319),Vector2(356,49),Vector2(398,31)]:
        check(not r.can_stand(rock*3,false),"No climbing rock at "+str(rock))
    for role in 2:
        r.journey = Route.Journey.new(role)
        j = r.journey
        r.travel("forest_path")
        j.learning.memory.old_stile = true
        check("cart" not in j.offers() and "yew" not in j.offers(),"No quest markers before Bess")
        j.witness("bess_lead","Bess","")
        j.tracked = "traveler"
        check(j.target().site=="cart" and "yew" not in j.offers(true) and "yew" in j.offers(),"Trace ruts first or explore")
        for site in ["cart","yew"]:
            r.arrive(j.sites[site],0)
            check(r.near()==site and j.target().site==site,"Follow the courier trail to "+site)
            r.interact()
            for n in 200:
                if r.action.is_empty(): break
                r.tick(.05,Vector2.ZERO,false)
        check("bram" in j.facts and Route.Lessons.trail_xp(j.learning.memory)==4,"Learn from both trails")
        r.interact()
        check("bound_wound" not in j.facts,"Still need the dressing")
        j.facts.dressing=true
        r.interact()
        for n in 200:
            if r.action.is_empty(): break
            r.tick(.05,Vector2.ZERO,false)
        check("bound_wound" in j.facts,"Tend the wound at the yew")

func hidden_paths() -> void:
    var r := Route.new()
    var j := r.journey
    j.day.bind_amulet()
    j.clasp = Route.SPAWN
    r.travel("forest_path")
    var entry := r.point
    var glade := Vector2(350,198)*45./32.
    var cut := Vector2(968,387)*45./32.
    check(not r.can_stand(glade,false) and not r.can_stand(cut,false),"Neither secret trail starts open")
    check("deer_slot" not in j.offers() and "kiln_cut" not in j.offers(),"Low Tracking does not expose the paths")
    j.learning.memory.merge({"pack":true,"spring":true})
    check("deer_slot" in j.offers() and "deer_slot" not in j.offers(true) and "kiln_top" not in j.offers(),"Unmarked hoofprints at Tracking 2")
    r.arrive(j.sites.deer_slot,0)
    var then := j.day.minutes
    check(r.near()=="deer_slot" and not r.interact().is_empty(),"Read the deer trail on foot")
    check(j.day.minutes==then+5 and r.can_stand(glade,false) and not r.can_stand(cut,false),"Five minutes open just the birches")
    r.arrive(entry,0)
    check_floor(r)
    j.learning.memory.watch = true
    check("kiln_top" in j.offers() and "kiln_cut" in j.offers() and "kiln_top" not in j.offers(true),"Discover the cut from either side at Tracking 3")
    r.arrive(j.sites.kiln_top,0)
    check(r.near()=="kiln_top" and not r.interact().is_empty(),"Find the upper opening")
    check(j.day.minutes==then+12 and r.can_stand(cut,false) and "kiln_top" not in j.offers() and "kiln_cut" not in j.offers(),"Pay for the shortcut once")
    for path in j.areas[j.area].hidden_paths.values():
        var line: Array = path.line
        for i in range(0,line.size()-2,2):
            var a := Vector2(line[i],line[i+1])*3.
            var b := Vector2(line[i+2],line[i+3])*3.
            for n in 10: check(r.can_stand(a.lerp(b,n*.1),false),"Trail sign on open ground "+str(a))
    r.arrive(entry,0)
    check_floor(r)
    r.rewind()
    r.travel("forest_path")
    check(r.can_stand(glade,false) and r.can_stand(cut,false) and "deer_slot" not in r.journey.offers(),"Learned routes survive a rewind")

    var other := Route.new()
    other.journey.learning.memory.merge({"pack":true,"spring":true,"watch":true})
    other.travel("forest_path")
    other.arrive(other.journey.sites.kiln_cut,0)
    check(other.near()=="kiln_cut" and not other.interact().is_empty(),"Read charcoal from below")
    check(not other.can_stand(glade,false) and other.can_stand(cut,false),"The cut alone grants no access to the birch grove")
    other.arrive(entry,0)
    check_floor(other)

# Sample all open ground at one map unit, not just the two quest pins.
# A disconnected shelf can trap a save even when both objectives pass.
func check_floor(r: Route) -> void:
    var j := r.journey
    var open := {}
    for y in int(j.extent.y/3):
        for x in int(j.extent.x/3):
            var pos := Vector2i(x,y)
            if r.can_stand(Vector2(pos)*3,false): open[pos] = true
    var total := open.size()
    var queue: Array[Vector2i] = [Vector2i((r.point/3).round())]
    open.erase(queue[0])
    var at := 0
    while at<queue.size():
        var pos := queue[at]
        for dir in [Vector2i.UP,Vector2i.DOWN,Vector2i.LEFT,Vector2i.RIGHT]:
            if open.erase(pos+dir): queue.append(pos+dir)
        at+=1
    print("Open ground ",j.area," ",total," samples, isolated ",open.size())
    check(open.is_empty(),"Disconnected ground in "+j.area+str(open.keys().slice(0,3)))
    for site in j.areas[j.area].sites:
        var path := j.guide.grid.get_id_path(j.guide.nearest(r.point),j.guide.nearest(j.sites[site]))
        check(not path.is_empty(),"Guide to "+site)
    if j.area=="forest_path": check(total>=63000,"Keep the expanded forest explorable")
    if j.area=="ridge_beacon":
        var lip := Vector2(642.5,112.5)
        var bearing := j.guide.update(lip,j.sites.beacon)
        check(r.can_stand(lip,false) and j.guide.leg.size()>1 and j.guide.clear_step(lip,lip.direction_to(bearing)),"Guide around the Beacon lip")
    if j.area!="slate_quarry": return
    check(total>=18000,"Keep the work yard and upper quarry open")
    for rock in [Vector2(73,113),Vector2(166,103),Vector2(191,165),Vector2(218,157),Vector2(290,119),Vector2(178,79)]:
        check(not r.can_stand(rock*3,false),"Solid quarry pile, marker, scale, bench or cliff at "+str(rock))
    # Check the actual movement collision along the compass route both ways.
    var grid := j.guide.grid
    var start := r.point
    for shelf in [Vector2(275,153),Vector2(61,65),Vector2(213,40),Vector2(272,60),Vector2(300,22)]:
        var leg := grid.get_point_path(j.guide.nearest(start),j.guide.nearest(shelf*3))
        check(not leg.is_empty(),"Guide to upper quarry "+str(shelf))
        for direction in 2:
            for p in leg:
                r.move(p-r.point)
                if r.point.distance_to(p)>1.:
                    check(false,"Blocked quarry turn at "+str(p))
                    r.arrive(start,0)
                    return
            leg.reverse()
        check(r.point.distance_to(start)<12.,"Walk back from "+str(shelf))
    r.arrive(start,0)

func maps() -> void:
    var r := Route.new()
    var j := r.journey
    for area in j.areas:
        r.travel(area)
        if j.floor_mask and area!=j.Vale.ID: check_floor(r)
        if area in ["witch_clearing","wizard_tower_outer"]:
            var key: String = j.areas[area].hidden_paths.keys()[0]
            j.learning.memory[key] = true
            j.refresh_paths()
            check_floor(r)
            j.learning.memory.erase(key)
            j.refresh_paths()
        if not r.in_hollow():
            var source: String = "res://field/places/"+area+(".png" if area in ["wizard_tower_inner",j.Vale.ID] else ".webp")
            check(ResourceLoader.exists(source),"Missing terrain "+area)
            if area=="orchard_row":
                for id in ["follow_bandits","old_stile","briar","creek","read_creek_trail","oak_path","drop"]:
                    r.discoveries[id] = true
            survey(r,r.point,j.areas[area].sites.keys())
    r.travel(j.HOLLOW)
    survey(r,r.point,["pack","moss","cover","spring"])
    r.discoveries.pack = true
    survey(r,r.point,["pass","sentry","thorns","birch","seep","spring_bank","watch","reed_gap","chalk_gap"])
    for id in ["spring","watch","reed_gap","hoof","chalk_gap"]: r.discoveries[id] = true
    survey(r,r.point,["willow","waterline","hoof"])
    r.discoveries.thorns = true
    survey(r,Vector2(1116,692),["rune","stone","slate"])

func visit(r: Route, site: String) -> void:
    var area: String = r.journey.regions[site]
    if r.journey.area!=area:
        check(r.revisit(area),"Cannot return to "+area+" for "+site)
    r.arrive(r.journey.spot(site) if r.journey.area==r.journey.Streets.TOWN else stands.get(site,r.journey.sites[site]),0)
    check(r.can_stand(r.point,false) and r.near()==site,"Expected %s, got %s at %s" % [site,r.near(),r.point])

func finish(r: Route, id: String, until := "") -> bool:
    var j := r.journey
    check(j.available(id),"Unavailable quest "+id)
    for step in j.quests[id].steps:
        if step.id in j.facts: continue
        if step.id==until: return true
        check(j.current(id)==step,"Unexpected quest order for "+step.id)
        visit(r,step.site)
        if errors: return false
        var price := r.price(step.site)
        var start := j.day.minutes
        var note := r.interact()
        if j.area==j.Vale.ID and step.has("to"):
            check(step.id not in j.facts and j.day.minutes==start and price==0,"Charge at arrival, never on the signpost")
            r.arrive(j.Vale.gate(step.to),0)
            check(r.near()=="vale_"+step.to,"Reach "+step.to)
            var cost := r.price(r.near())
            note = r.interact()
            check(j.day.minutes==start+cost and cost>0,"Charge once at "+step.to)
        if step.has("trial"):
            var answer := int(step.trial.answer)
            check(note.is_empty() and not r.trial().is_empty(),"A method must be selected")
            check(r.interact(1-answer)==step.trial.lesson and step.id not in j.facts,"Wrong choice teaches a clue")
            note = r.interact(answer)
        if step.id=="path_open":
            check(note=="" and r.action=="","The west gate needs a choice")
            note = r.interact(0)
        var searching: bool = step.id in Route.Day.SEARCH and step.id!="pack"
        if searching:
            check(r.search_duration()>0. and price>1 and j.day.minutes==start,"Wait before charging "+step.id)
        if step.has("pose") or step.id=="path_open" or searching:
            var area := j.area
            check(not r.action.is_empty() and note.is_empty(),"Action before reward for "+step.id)
            for i in 400:
                check(j.area==area and not step.id in j.facts,"No early resolution for "+step.id)
                var direction := Vector2.UP if r.manual_gate() and r.action_time>=2.9 else Vector2.ZERO
                note = r.tick(.025,direction,false)
                if r.action.is_empty(): break
        if step.id=="pack":
            check(r.search_progress()==0 and not r.revisit("orchard_row"),"No progress or travel during approach")
            for i in 150:
                if r.performing(): break
                r.tick(1./60.,Vector2.ZERO,false)
            for i in roundi(Route.SEARCH_TIME/.05): r.tick(.025,Vector2.ZERO,false)
            check(is_equal_approx(r.search_progress(),.5) and not j.facts.has("pack"),"Halfway through search")
            for i in 100:
                note = r.tick(.025,Vector2.ZERO,false)
                if r.action.is_empty(): break
            check(r.search_progress()==0 and r.action.is_empty(),"End of search")
        if step.id in Route.Day.SEARCH:
            check(is_equal_approx(j.day.minutes,start+price),"Charge the displayed price once for "+step.id)
        check(not note.is_empty() and step.id in j.facts and j.known(id),"No result for "+step.id+" "+note)
        if step.has("to"):
            check(j.area==step.to and r.can_stand(r.point,false),"Arrival after "+step.id)
            check(j.back_area()!="" and r.near()=="road/"+j.back_area(),"Return immediately after "+step.id)
        if errors: return false
        count+=1
    check(j.current(id).is_empty(),"Unfinished "+id)
    return true

func wait_search(field: FieldGame) -> void:
    for n in 110:
        if field.route.action.is_empty(): break
        field._process(.05)

func finish_pursuit(field: FieldGame) -> void:
    var r := field.route
    var j := r.journey
    check(j.area==j.Vale.ID and not j.bound() and j.target().site=="vale_amulet_hollow","The chase crosses the forest")
    var trail := j.visible_marks("drop")
    check(trail.size()>150 and trail.front().origin.distance_to(j.Vale.gate("orchard_row"))<48 and trail.back().origin.distance_to(j.Vale.gate("amulet_hollow"))<70,"Hooves lead from the orchard past the locked sentry road")
    for mark in trail:
        check(j.on_path(mark.origin),"The chase stays on dry ground")
    check("vale_village_bellhollow" not in j.offers() and not r.revisit("bandit_camp"),"No pursuit bypass")
    r.arrive(j.Vale.gate("amulet_hollow"),0)
    field.interact()

func controls() -> void:
    var field := Field.instantiate()
    root.add_child(field)
    field.set_process(false)
    var r: Route = field.route
    check(r.near()=="wren" and r.journey.entries()==["orchard"],"Wren and first visible quest")
    var touch := InputEventScreenTouch.new()
    touch.pressed = true
    var viewport: Vector2 = field.get_viewport_rect().size
    touch.position = viewport-Vector2(48,50)
    field._unhandled_input(touch)
    check("walk_with_wren" in r.discoveries,"Touch A to meet Wren")
    touch.position = Vector2(viewport.x-31,31)
    field._unhandled_input(touch)
    var book = field.hud.book
    check(field.hud.journal and book.tab==0,"Touch journal")
    touch.position = book.position+Vector2(236,16)
    field._unhandled_input(touch)
    check(book.tab==2 and book.items.size()==1,"Touch Notes")
    touch.position = book.position+Vector2(146,16)
    field._unhandled_input(touch)
    check(book.tab==1 and book.items==["orchard_row"],"No undiscovered places")
    var key := InputEventKey.new()
    key.pressed = true
    key.keycode = KEY_ESCAPE
    field._unhandled_input(key)
    check(not field.hud.journal,"Close journal")
    r.arrive(stands.hedge,0)
    field.interact()
    wait_search(field)
    r.arrive(stands.raid,0)
    field.interact()
    check(field.story.visible and field.story.scene=="raid" and not field.partner.visible,"The abduction interrupts exploration")
    field._process(.4)
    key.keycode = KEY_ENTER
    field._unhandled_input(key)
    r.arrive(stands.gate,0)
    field.interact()
    check(r.journey.area=="orchard_row" and r.point.distance_to(stands.gate)<1,"The gate does not cut to another map")
    for site in ["stile","lane","ford","reeds","to_oak","chain","to_hollow"]:
        r.arrive(stands[site],0)
        field._process(.05)
        if site in ["stile","reeds"]:
            check(field.hud.topic=="Tracking" and field.hud.speaker=="kestrel","Kestrel teaches Tracking on arrival")
        field.interact()
        wait_search(field)
        if site=="to_hollow": finish_pursuit(field)
        if site in ["chain","to_hollow"]:
            var beat := "drop" if site=="chain" else "enter_hollow"
            check(field.story.visible and field.story.scene==beat and not field.hud.visible,"See "+beat)
            field._process(.4)
            field._unhandled_input(touch)
            check(field.hud.visible and not field.story.visible,"Continue after "+beat)
    check(r.in_hollow(),"Enter the Hollow after the chase")
    field.hud.toggle_journal()
    key.keycode = KEY_RIGHT
    field._unhandled_input(key)
    key.keycode = KEY_UP
    field._unhandled_input(key)
    key.keycode = KEY_E
    field._unhandled_input(key)
    check(not field.hud.journal and r.journey.area=="orchard_row" and "raid" in r.discoveries,"Keyboard revisit retains discoveries")
    # Run both the failed and the successful branch through the actual menu.
    var q: Dictionary = r.journey.quests.scroll_life
    r.discoveries.dressing = true
    for i in 4:
        r.journey.complete(q.steps[i])
    r.travel("witch_clearing")
    r.arrive(stands.hare,0)
    field.interact()
    check(field.hud.journal and book.items.size()==2 and not book.trial.is_empty(),"Present both methods")
    field._unhandled_input(key)
    check(not field.hud.journal and field.hud.message==q.steps[4].trial.lesson,"Wrong method explains failure")
    field.interact()
    touch.position = book.position+Vector2(159,130)
    field._unhandled_input(touch)
    touch.position = book.position+book.BUTTON.get_center()
    field._unhandled_input(touch)
    check(not field.hud.journal and "scroll_life_trial" in r.discoveries,"Retry by touch")
    # Places selects the current page. The home road is immediately usable
    # even when the player has more visited areas than fit on one page.
    for area in r.journey.areas:
        if area!="slate_quarry" and area not in r.journey.visited: r.journey.visited.append(area)
    r.travel("slate_quarry")
    r.arrive(r.journey.sites.bench,0)
    field.refresh()
    touch.position = Vector2(viewport.x-31,31)
    field._unhandled_input(touch)
    touch.position = book.position+Vector2(146,16)
    field._unhandled_input(touch)
    check(book.tab==1 and book.index>=book.ROWS and book.items[book.index]=="slate_quarry","Current quarry on a later Places page")
    touch.position = book.position+book.BUTTON.get_center()
    field._unhandled_input(touch)
    check(not field.hud.journal and r.journey.area=="village_bellhollow" and r.near()=="road/slate_quarry","Touch return to the quarry road")
    touch.position = viewport-Vector2(48,50)
    field._unhandled_input(touch)
    check(r.journey.area=="slate_quarry","Repeat the outward journey without restarting the quest")
    field._unhandled_input(touch)
    check(r.journey.area=="village_bellhollow","Touch A at the mine entrance")
    field.free()

func shared_speakers() -> void:
    var r := Route.new()
    r.travel("village_bellhollow")
    r.discoveries = {"quiet_steps":true,"show_form":true,"scroll_evocation_lead":true,
        "scroll_evocation_visit":true,"scroll_evocation_study":true}
    visit(r,"watchkeeper")
    r.journey.tracked = "serah_sword_course"
    check(r.verb(r.near())=="Take a watch shift","Follow Serah’s training")
    r.journey.tracked = "scroll_evocation"
    check(r.verb(r.near())=="Collect spare fireglass","Follow the beacon at the same speaker")
    r.interact()
    check("scroll_evocation_material" in r.discoveries and "shift" not in r.discoveries,"Followed objective goes first")

func valley() -> void:
    var r := Route.new()
    var j := r.journey
    r.travel("forest_path")
    j.facts.wear_amulet = true
    j.day.bind_amulet()
    j.facts.path_open = true
    check(not r.revisit(j.Vale.ID),"Follow the patrol before free exploration")
    j.facts.patrol = true
    for exit in ["forest_path","forest_north","forest_east"]:
        var center := j.Vale.landing(exit)-Vector2(0,30)
        check(FieldGame.Verge.framing(j,center,Vector2(320,180))==center,"Face the correct opening at "+exit)
    var meadow := FieldGame.Verge.framing(j,Vector2(1750,740),Vector2(320,180))
    check(meadow.x+320<j.extent.x-50,"Stay inside the trees on the way to the yew")
    check(r.revisit(j.Vale.ID),"An existing save can walk out without a previous visit")
    var origin := r.point
    var guide := j.guide
    var stops: Array = j.Vale.plan.mouths.values()
    for item in j.Vale.plan.gossip.values(): stops.append(item.at)
    for span in j.Vale.plan.bridges.values(): stops.append(span[1])
    for pos in stops:
        var dest := j.Vale.at(pos)
        var path := guide.grid.get_point_path(guide.nearest(origin),guide.nearest(dest))
        check(not path.is_empty(),"Valley guide to "+str(pos))
        if path.is_empty(): continue
        path.append(dest)
        for turn in 2:
            for foot in path:
                r.move(foot-r.point)
                if r.point.distance_to(foot)>1.:
                    check(false,"Blocked near "+str(foot/j.Vale.SCALE)+" travelling to "+str(pos))
                    return
            path.reverse()
    for obstacle in [[1200,712],[478,400],[550,378],[214,582],[1201,516],[715,842],[700,12]]:
        check(not r.can_stand(j.Vale.at(obstacle),false),"Solid river, race, house or ridge "+str(obstacle))
    for hidden in j.Vale.HIDDEN:
        r.arrive(j.Vale.gate(hidden),0)
        check(r.near()=="" and r.interact()=="" and j.area==j.Vale.ID,"No bypass into "+hidden)
    r.arrive(j.Vale.gate("old_mill"),0)
    r.interact()
    check(j.area=="old_mill" and j.back_area()==j.Vale.ID and "town" not in j.facts,"Optional visit before town")
    check(r.retrace() and r.point==j.Vale.gate("old_mill"),"Return to the loading yard")
    print("Walked out and back to ",stops.size()," sites and spans")
    for step in j.quests.orchard.steps+j.quests.rescue.steps:
        if step.id=="town": break
        j.facts[step.id]=true
    for flag in j.Vale.HIDDEN.values(): j.facts[flag]=true
    for key in j.Vale.plan.mouths:
        if j.area!=j.Vale.ID: r.travel(j.Vale.ID)
        var area := j.Vale.field(key)
        var start := j.Vale.gate(key)
        r.arrive(start,0)
        for frame in 340:
            r.tick(1./30.,r.point.direction_to(j.Vale.seam(key)),true)
            if j.area!=j.Vale.ID: break
        check(j.area==area,"Walk into "+key+" from "+str((r.point-j.Vale.seam(key)).round()))
        if j.area!=area: continue
        check(r.can_stand(r.point,false) and r.point==j.Vale.landing(key),"Live landing at "+key+" "+str(r.point))
        for frame in 40:
            r.tick(1./30.,-j.Vale.inward(key),true)
            if j.area==j.Vale.ID: break
        check(j.area==j.Vale.ID and r.can_stand(r.point,false),"Turn around at "+key)
        if j.area!=j.Vale.ID: continue
        for frame in 340:
            if r.point.distance_to(start)<10.: break
            r.tick(1./30.,r.point.direction_to(start),true)
        check(j.area==j.Vale.ID and r.point.distance_to(start)<10.,"Walk back to "+key)
    r.arrive(j.Vale.gate("forest_path")+Vector2(0,-42),0)
    for frame in 96:
        r.tick(1./30.,Vector2.RIGHT,true)
        if j.area!=j.Vale.ID: break
    check(j.area=="forest_path","Enter slightly off centre using one held direction")
    print("Walked both ways through ",j.Vale.plan.mouths.size()," boundaries")

func play() -> void:
    var r := Route.new()
    r.travel("orchard_row")
    check(not r.revisit("amulet_hollow") and not r.revisit("wizard_tower_inner"),"No skips")
    if not finish(r,"orchard") or not finish(r,"rescue","search_hollow"): return
    for beat in ["search_hollow","wear_amulet","hide"]:
        r.arrive(Route.SPAWN,0)
        check(not r.site_available("pack") and r.near()=="" and r.interact()=="" and r.action=="","No pack before "+beat)
        check(not r.site_available("sentry") and not r.can_stand(Vector2(479,1003),false),"No sentry shortcut")
        var step := r.journey.current("rescue")
        visit(r,step.site)
        var note := r.interact()
        if beat in Route.RITUAL:
            check(note=="" and r.ritual()==beat and not r.journey.bound(),"Hold reward until "+beat)
            for n in 140:
                note = r.tick(.025,Vector2.ZERO,false)
                if r.action.is_empty(): break
        check(step.id==beat and note==step.note,"Chase order at "+beat)
        count += 1
    if not finish(r,"rescue","counterstroke"): return
    check(r.journey.visited.slice(0,3)==["orchard_row","alder_vale","amulet_hollow"],"Chase order")
    check(not r.journey.known("hollow_glyph_words") and not r.journey.known("traveler"),"No leaked leads")
    for id in ["sema","hollow_glyph_words","charcoal","bell","maren","traveler","serah_sword_course","scroll_life"]:
        if not finish(r,id): return
    if not finish(r,"rescue","witness"): return
    visit(r,"anchor")
    check(not r.interact().is_empty() and "witness" not in r.discoveries,"Cannot end the ritual without proof")
    for site in ["watch","reed_gap","hoof","chalk_gap"]:
        visit(r,site)
        var note := r.interact()
        for i in 60:
            if r.action.is_empty(): break
            note = r.tick(.1,Vector2.ZERO,false)
        check(not note.is_empty() and site in r.discoveries,"Track "+site)
    for id in ["scroll_evocation","scroll_manaControl","scroll_magitek","scroll_transmutation","scroll_manaFusion","rescue"]:
        if not finish(r,id): return
    var j := r.journey
    check(j.target().is_empty() and j.entries().size()==15 and j.visited.size()==j.areas.size(),"Finish all quests and visits")
    check(count+4==j.logbook.size() and "rescued" in j.facts,"Each discovery logged just once")
    var before := j.logbook.size()
    for area in j.areas:
        r.travel(area)
        var parent := j.back_area()
        check(parent in j.visited and parent!=area and parent in j.roads_home,"Known way back from "+area)
        if parent not in j.roads_home: continue
        var gate: Vector2 = j.roads_home[parent]
        check(r.can_stand(gate,false),"Exit on open ground in "+area)
        r.arrive(gate,0)
        var fee := j.day.price("revisit")
        var start := j.day.minutes
        var walking: bool = area==j.Vale.ID or area in j.Vale.plan.gates
        check(r.near()=="road/"+parent and r.price(r.near())==(0 if walking else fee),"Exit offered in "+area)
        r.interact()
        if area in j.Vale.plan.gates:
            check(j.area==j.Vale.ID and r.point==j.Vale.gate(area),"Matching road from "+area)
            check(j.day.minutes==start,"No transit charge on foot")
            r.interact()
            check(j.area==area and r.retrace(),"Walk back in, then take the journal road from "+area)
        check(j.area==parent and r.can_stand(r.point,false),"Return from "+area+" to "+parent)
        check(j.day.minutes==start+(0 if area==j.Vale.ID else fee) and j.logbook.size()==before,"No repeat reward from "+area)
    print("Return roads tested: ",j.areas.size())

func wren_story() -> void:
    var field := Field.instantiate() as FieldGame
    root.add_child(field)
    field.set_process(false)
    var r := field.route
    field.start_story(FieldGame.Autosave.new("user://journey-test-%s"%OS.get_process_id()))
    check(field.story.visible and field.story.scene=="title","Begin at the title")
    var new_game := InputEventScreenTouch.new()
    new_game.pressed = true
    new_game.position = field.story.option(0).get_center()
    field._unhandled_input(new_game)
    check(field.story.scene=="choose","New Game opens hero selection")
    field._process(3.)
    check(r.journey.day.minutes==0.,"Choose before the clock starts")
    var tap := InputEventScreenTouch.new()
    tap.pressed = true
    tap.position = field.story.card(1).get_center()
    field._unhandled_input(tap)
    var j := r.journey
    field._unhandled_input(tap)
    check(field.story.page==0 and not field.hud.visible,"Protect the first page from a second tap")
    for i in FieldGame.Story.prologue.size():
        field._process(4.)
        check(field.story.page==i and field.story.line==FieldGame.Story.prologue[i].text,"Read the orchard introduction")
        field._unhandled_input(tap)
    check(j.day.minutes==0. and j.facts.is_empty() and field.hud.visible,"The opening costs no time and reveals no quests")
    check(not field.story.visible and j.hero=="Wren" and j.friend=="Kestrel","Choose Wren by touch")
    check(j.quests.rescue.title=="Find Kestrel" and r.verb("wren")=="Walk with Kestrel","Role-specific goals")
    field._process(j.day.LIMIT+3.)
    check(j.day.ending=="" and j.day.minutes==3. and j.learning.loops==0,"Live sky without pre-binding timeouts")
    check("his hands" in j.cast_text(j.areas.bandit_camp.observations.teamster.note),"The teamster remembers Kestrel")
    var start := r.point
    var other := field.follower
    r.move(other-start)
    check(not field.close_feet(r.point,other),"Cannot stand on a waiting companion")
    r.arrive(start,0)
    field.interact()
    field._process(.05)
    check(r.has_partner() and field.hud.speaker=="kestrel" and "reddest" in field.hud.message,"Kestrel joins")
    check(field.performance.leads[0].person==1 and field.performance.leads[1].person==0,"Swap action sprites too")
    var direction := start.direction_to(other)
    for n in 33:
        r.move(direction*1.45)
        field.update_wren(1./30.)
        check(not field.close_feet(r.point,field.follower),"Yield space on approach")
    check(r.point.distance_to(start)>35. and other.distance_to(field.follower)>6.,"Pass without trapping the player")
    for sign in [-1,1]:
        field.follower = r.point+Vector2(0,sign*23)
        field.refresh()
        check((field.partner.z_index>field.avatar.z_index)==(sign==1),"Sort both sprites by feet")
    for site in ["hedge","raid","gate","stile","lane","ford","reeds","to_oak","chain","to_hollow"]:
        r.arrive(stands[site],0)
        field._process(.05)
        if site in ["stile","reeds"]:
            check(field.hud.topic=="Tracking" and field.hud.speaker=="wren","Wren teaches Tracking on arrival")
            if site=="stile": check("Kestrel" in field.hud.message,"Name the captive, not the speaker")
        field.interact()
        wait_search(field)
        if site in ["stile","reeds"]:
            check(field.hud.speaker=="wren" and field.hud.topic=="" and "horseshoe" in field.hud.message,"Wren reads the horseshoes")
        if site=="to_hollow": finish_pursuit(field)
        if site=="raid":
            check(field.story.visible and field.story.tile==1 and "Kestrel" in field.story.line,"Alternate abduction")
            field._unhandled_input(tap)
            check(field.story.visible,"Opening tap never skips the painting")
        if field.story.visible:
            field._process(.4)
            field._unhandled_input(tap)
    var clasp: Vector2 = j.sites.moss+Vector2(8,24)
    r.arrive(clasp,0)
    check(r.in_hollow() and r.can_stand(clasp,false),"Stand by the tree")
    for beat in ["search_hollow","wear_amulet"]:
        field.interact()
        field._process(.1)
        check(not j.bound() and r.ritual()==beat and r.point==clasp,"No early binding")
        for i in 85:
            field._process(.05)
            if r.action.is_empty(): break
    check(j.clasp==clasp and j.bound() and j.day.minutes==0.,"The last gesture commits the anchor")
    for site in ["cover","pack","sentry"]:
        visit(r,site)
        field.interact()
        for i in 180:
            if r.action.is_empty(): break
            field._process(.05)
        check(r.action.is_empty(),"Complete before travelling on from "+site)
        if site=="pack": check("Kestrel" in field.hud.message,"Follow the right sleeve")
    r.arrive(Route.Gate.STAND,0)
    field.interact()
    tap.position = field.hud.method_box(2).get_center()
    field._unhandled_input(tap)
    field._process(12.6)
    check(j.day.hp==0 and not j.day.ending.is_empty(),"Wren fights automatically")
    field._unhandled_input(tap)
    check(r.journey==j and j.day.hp==0,"A lingering tap on Fight cannot dismiss the death animation")
    field._process(2.4)
    field._unhandled_input(tap)
    j = r.journey
    check(r.point==clasp and r.in_hollow() and j.bound() and j.hero=="Wren" and j.day.hp==6,"Reset at the exact clasp position")
    check(not r.has_partner() and j.current("rescue").id=="hide" and "pack" not in j.facts and "sentry" not in j.facts,"Resume the hunt without the pack")
    check(j.logbook.front().id=="wear_amulet" and j.learning.points("sword",{})==2 and j.learning.familiarity()==20,"Prelude and practice preserved")
    check(Route.Journey.new().quests.rescue.title=="Find Wren","Role choice stays session-local")
    var path := field.saves.path
    field.free()
    for i in 2: DirAccess.remove_absolute(path+"-%d.sav"%i)

func run() -> void:
    forest_path()
    hidden_paths()
    maps()
    controls()
    shared_speakers()
    valley()
    if not errors: play()
    if not errors: await wren_story()
    # Allow the audio mixer to release the last combat stream.
    await create_timer(.2).timeout
    print("Adventure checks: ",count," steps, ",errors," failures")
    quit(1 if errors else 0)
