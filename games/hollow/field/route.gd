extends RefCounted
## Coordinates on the field are the point between Kestrel's heels. On the
## trestle the same plan position has two independently connected floors.

const Duel := preload("res://field/practice/duel.gd")
const Watch := preload("res://field/residents/camp_watch.gd")
const Sense := preload("res://field/awareness.gd")
var watch: Watch
const Lessons := preload("res://field/practice/lessons.gd")
const Teachers := preload("res://field/dialogue/teachers.gd")
const Hunt := preload("res://field/practice/hunt.gd")
const BOAR := Vector2(1794,1940)
# Walkable approach to the root bed. The specimen art lives in woodland.gd.
const PATCH := Vector2(1665,1630)
const Grove := preload("res://field/woodland.gd")
const FOREST_REACH := 46.
const CAMP_REACH := 47.
const BANK_REACH := 49.
const SITE_REACH := 49.
const Journey := preload("res://field/journey.gd")
const Amulet := preload("res://field/story/amulet.gd")
const Gate := preload("res://field/west_gate.gd")
const Day := preload("res://field/practice/day.gd")
const RITUAL := {"search_hollow":Day.SEARCH.search_hollow[1],"wear_amulet":2.85}
const SEARCH_TIME := Day.SEARCH.pack[1]
const Motion := preload("res://motion.gd")
const MASK := preload("res://field/surfaces.png")
const SIZE := Vector2(3840, 2304)
const SPAWN := Vector2(1910, 1755)
const Forest := preload("res://field/forest.gd")
const TREES := Forest.ROOTS
# Safe heel bounds leave room for the boots inside both sets of posts.
# Keep the high deck independent of the ravine floor at the same XY.
const RAIL_MARGIN := 8
const HIGH_RAILS := Vector2i(1335,1384)
const DECK := Rect2(2250, HIGH_RAILS.x+RAIL_MARGIN, 462, HIGH_RAILS.y-HIGH_RAILS.x-RAIL_MARGIN*2+1)
const SOUTH_RAILS := Vector2i(1874,1918)
const SOUTH_POSTS := [2254,2324,2403,2474]
const HEIGHT := 68.0
const COURT_EDGE := 747.0
const STANCES := {"pack": Vector2(1967,1739), "chest": Vector2(1502,486)}
const SITES := {
    "pack": [Vector2(1966,1715), 82.0, "Search the pack"],
    "spring": [Vector2(3104,1118), 52.0, "Fill both flasks"],
    "oak": [Vector2(1930,1262), 54.0, "Listen at the oak"],
    "thorns": [Vector2(1568,794), 52.0, "Inspect the thorns"],
    "watch": [Vector2(1157,1140), 60.0, "Read the boot prints"],
    "sentry": [Gate.POST, 62.0, "Observe the sentry"],
    "altar": [Vector2(1144,320), 62.0, "Study the ember"],
    "chest": [Vector2(1523,467), 57.0, "Open the chest"],
    "return": [Vector2(1098,718), 50.0, "Return through the thorns"],
    "lookout": [Vector2(1728,2084), 52.0, "Look across the gorge"]
}
const FEET := [Vector2.ZERO, Vector2(-9,0), Vector2(9,0), Vector2(0,5), Vector2(0,-5),
    Vector2(-6,-4), Vector2(6,-4), Vector2(-6,4), Vector2(6,4)]

const Clearings := preload("res://field/workshop/clearings.gd")
var clearings := Clearings.new()
var mask: Image = MASK.get_image()
var motion := Motion.new()
var point := SPAWN
var upper := false
var heading := 3
var heading_vector := Vector2.ZERO
var journey := Journey.new()
var discoveries: Dictionary:
    get: return journey.facts
    set(value): journey.facts = value
var accumulator := 0.0
var blocked := false
var party_step: Callable
var action := ""
var pending: Dictionary = {}
var duel: Duel
var gate: Gate
var action_time := 0.0
var approach := PackedVector2Array()
var distance_run := 0.0

func _init() -> void:
    motion.choose(Motion.IDLE)

func in_hollow() -> bool:
    return journey.area==Journey.HOLLOW

func has_partner() -> bool:
    if journey.area==Journey.Vale.ID: return "rescued" in discoveries
    if journey.area=="orchard_row":
        return "walk_with_wren" in discoveries and "raid" not in discoveries
    return "rescued" in discoveries and journey.area in [Journey.HOLLOW,"forest_path","wizard_tower_inner","village_bellhollow"]

func travel(area: String) -> void:
    arrive(journey.enter(area),0)
    watch = Watch.new(journey,point) if area==Watch.CAMP and journey.bound() else null

func crouched() -> bool:
    return watch!=null and watch.state.quiet and action==""

func toggle_steps() -> void:
    if not watch or action!="": return
    watch.state.quiet=not watch.state.quiet
    watch.sound(journey,point,false)

func alarm(reason: String) -> void:
    if not watch or reason=="" or duel or journey.day.ending!="": return
    journey.facts.erase(Lessons.SESSION)
    battle(Duel.BANDIT)
    duel.say(reason+"   ·   Alarm!")
    duel.linger=1.65
    # Reading a familiar opening buys a little time, even on a lost loop.
    var m := journey.learning.memory
    var encounters := clampi(int(m.get("bandit_reads",0)),0,4)
    duel.incoming+=encounters*.14
    m.bandit_reads=mini(4,encounters+1)

func combat_center() -> Vector2:
    if duel.foe==Duel.BANDIT: return watch.fight_stage(point)
    return BOAR if duel.foe==Duel.BOAR else Vector2(450,947)

const Vale := Journey.Vale
# These are brief crossings of the drawn approach, not permanent unlocks.
# The sign is still usable by touch or button. Walking through it keeps the gait.
var boundary_beat := ""

func revisit(area: String) -> bool:
    if area==Vale.ID and not Vale.unlocked(journey) and not Vale.pursuit(journey): return false
    if not action.is_empty() or duel or area==journey.area: return false
    if area not in journey.visited and not (area==Journey.Vale.ID and can_walk_out()):
        return false
    if area==Journey.Vale.ID and journey.area in Journey.Vale.plan.gates:
        take_road()
        return true
    if not journey.day.spend(journey.day.price("revisit")): return false
    travel(area)
    return true

func take_road() -> void:
    var start := Vale.gate(Vale.closest_exit(journey.area,point))
    travel(Journey.Vale.ID)
    arrive(start,0)

func can_walk_out() -> bool:
    return journey.area in Vale.plan.gates and (Vale.unlocked(journey) or (journey.area=="orchard_row" and Vale.pursuit(journey)))

func walk_exit(id: String) -> bool:
    return id=="road/"+journey.back_area() and (journey.area==Vale.ID or (can_walk_out() and Vale.unlocked(journey)))

func first_trip(step: Dictionary) -> bool:
    return step.get("id","") in Journey.Vale.EXPEDITIONS and step.to not in journey.visited \
        and can_walk_out()

func retrace() -> bool:
    var destination := journey.back_area()
    if destination.is_empty(): return false
    var via: String = journey.areas[journey.area].get("return_via","")
    if not revisit(destination): return false
    if destination==Journey.Vale.ID: return true
    # Leave through the same gate in town or on the forest road. The
    # guarded camp and sentry crossing use their safe arrival points.
    if via!="" and not watch and not in_hollow() and can_stand(journey.sites[via],false):
        arrive(journey.sites[via],0)
    return true

func search_duration() -> float:
    return Day.duration(pending.get("id",action)) if performing() else 0.

func search_progress() -> float:
    var duration := search_duration()
    return clampf(action_time/duration,0,1) if duration>0. else 0.0

func tracking() -> int:
    return journey.tracking()

static func in_court(p: Vector2) -> bool:
    return p.x<2000 and p.y<COURT_EDGE

# Include the radius of a boot at the ends of the ropes. Keep the same
# envelope for movement, companions and recovering saves on an old rail.
static func bridge_lane(p: Vector2, deck: bool) -> Vector2:
    if deck or (absf(p.y-1360)<34 and (absf(p.x-DECK.position.x)<16 or absf(p.x-DECK.end.x)<16)):
        if p.y<DECK.position.y or p.y>=DECK.end.y:
            p.y=clampf(p.y,DECK.position.y,DECK.end.y-1.)
    elif p.x>=668 and p.x<=1140 and absf(p.y-1138)<42:
        # The two large mooring timbers project further into the path.
        var pier := absf(p.x-716)<24 or absf(p.x-1092)<24
        p.y=clampf(p.y,1120,1141 if pier else 1149)
    elif p.x>=SOUTH_POSTS[0]-16 and p.x<=SOUTH_POSTS[-1]+16 and absf(p.y-1896)<36:
        p.y=clampf(p.y,SOUTH_RAILS.x+RAIL_MARGIN,SOUTH_RAILS.y-RAIL_MARGIN)
    return p

func can_stand(p: Vector2, deck: bool) -> bool:
    if not in_hollow():
        return not deck and journey.on_path(p)
    if p.x < 10 or p.x >= SIZE.x-10 or p.y < 6 or p.y >= SIZE.y-6:
        return false
    if p.x < 1128 and p.y > 850 and not discoveries.has("pack"):
        return false
    if in_court(p) and not discoveries.has("thorns"):
        return false
    # The base shoe mask extends under the overhanging trees. Only the
    # discovered trail paints that shaded lip as open road.
    if p.y<992 and p.y>904 and p.x>2640 and p.x<2900:
        var verge := 992.-clampf((p.x-2752.)*.34,0.,22.)
        if p.y<verge and not journey.revealed("reed_gap"): return false
    if deck:
        return DECK.has_point(p)
    if bridge_lane(p,false)!=p:
        return false
    for tree in TREES:
        if absf(p.x-tree.x)<30 and absf(p.y-tree.y)<13:
            return false
    for offset in FEET:
        var boot: Vector2 = (p + offset).round()
        if mask.get_pixelv(Vector2i(boot)).r<.5 and not clearings.walkable(journey,boot):
            return false
    return true

func next_floor(from: Vector2, deck: bool, to: Vector2) -> bool:
    if not in_hollow() or not DECK.has_point(to):
        return false
    return deck or from.x < DECK.position.x or from.x >= DECK.end.x

func try_step(delta: Vector2) -> bool:
    if delta.is_zero_approx():
        return false
    var to := point + delta
    var destination := next_floor(point, upper, to)
    if upper and not destination and to.x >= DECK.position.x and to.x < DECK.end.x:
        return false
    if not can_stand(to, destination):
        return false
    if party_step.is_valid() and not party_step.call(to,destination): return false
    upper = destination
    point = to
    return true

func move(delta: Vector2) -> bool:
    var moved := false
    var steps := maxi(1, ceili(delta.length()/1.5))
    var v := delta / steps
    for i in steps:
        if try_step(v) or try_step(Vector2(v.x,0)) or try_step(Vector2(0,v.y)):
            moved = true
    return moved

static func sag(x: float) -> float:
    return roundf(9 * sin(PI * (x - DECK.position.x) / DECK.size.x))

func projected() -> Vector2:
    return point + Vector2.DOWN * sag(point.x) if upper else point

func elevation() -> float:
    if not in_hollow(): return journey.elevation_at(point)
    if upper:
        return HEIGHT - sag(point.x)
    if in_court(point) and point.y < 640:
        return 84 * clampf((480 - point.y)/119,0,1)
    if point.x < 656:
        return 64 * clampf((1112 - point.y)/96,0,1)
    if point.x >= 2250 and point.x <= 2712:
        return 0
    var bank := clampf((point.x - 1990)/235,0,1) if point.x < 2250 else clampf((2950 - point.x)/220,0,1)
    return bank * HEIGHT * clampf(1 - (absf(point.y-1360)-50)/150,0,1)

func stride() -> float:
    var clip := motion.clip
    if clip in ["WalkStart","Walk","Run"]:
        return Motion.pace(clip=="Run")
    if clip == Motion.IDLE:
        return 0
    if clip=="RunStart":
        var next := motion.next_field_frame()
        return Motion.reach(true,next)-Motion.reach(true,motion.frame)
    var running := clip.begins_with("Run")
    var f := 11 - motion.frame
    return Motion.reach(running,f+1) - Motion.reach(running,f)

# Use the same boot clearance as free movement when stepping up to a prop.
# Only build a local detour if the bedroll or rocks block the direct line.
func segment(a: Vector2, b: Vector2) -> PackedVector2Array:
    var samples := PackedVector2Array()
    var steps := maxi(1,ceili(a.distance_to(b)/1.25))
    for i in range(1,steps+1):
        var p := a.lerp(b,float(i)/steps)
        if not can_stand(p,false):
            return PackedVector2Array()
        samples.append(p)
    return samples

func approach_path(goal: Vector2) -> PackedVector2Array:
    var direct := segment(point,goal)
    if not direct.is_empty():
        return direct
    var grid := AStarGrid2D.new()
    grid.cell_size = Vector2(3,3)
    grid.offset = goal
    # Enclose both prompt radii and allow room on either side of the roll.
    grid.region = Rect2i(-32,-38,65,62)
    grid.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES
    grid.update()
    var start := Vector2i.ZERO
    var nearest := 8.0
    for y in range(grid.region.position.y,grid.region.end.y):
        for x in range(grid.region.position.x,grid.region.end.x):
            var cell := Vector2i(x,y)
            var spot := grid.get_point_position(cell)
            if not can_stand(spot,false) or not can_stand(spot+Vector2(1,1),false) \
                    or not can_stand(spot-Vector2(1,1),false):
                grid.set_point_solid(cell)
            elif point.distance_to(spot)<nearest and not segment(point,spot).is_empty():
                start = cell
                nearest = point.distance_to(spot)
    if nearest==8.0:
        return PackedVector2Array()
    var cells := grid.get_point_path(start,Vector2i.ZERO)
    var trail := PackedVector2Array()
    var from := point
    var next := 0
    while next<cells.size():
        var i := cells.size()-1
        var leg := segment(from,cells[i])
        while i>next and leg.is_empty():
            i -= 1
            leg = segment(from,cells[i])
        if leg.is_empty():
            return PackedVector2Array()
        from = cells[i]
        trail.append_array(leg)
        next = i+1
    return trail

func performing() -> bool:
    return not action.is_empty() and approach.is_empty()

func rewind() -> void:
    var previous := journey
    journey = Journey.new(previous.player)
    journey.learning = previous.learning
    journey.learning.notice=0.
    if previous.bound():
        journey.learning.loops+=1
        journey.restore_binding(previous)
        travel(Journey.HOLLOW)
        arrive(journey.clasp,4)
    else:
        travel("orchard_row")

func ritual() -> String:
    var beat: String = pending.get("id","")
    return beat if beat in RITUAL else ""

func field_battle() -> bool:
    return duel!=null and Lessons.HUNT not in journey.facts

func battle(foe: String) -> void:
    arrive(point,heading)
    duel = Duel.new(foe)
    action = "fight"

func exchange(dt: float) -> String:
    while dt>0 and journey.day.ending.is_empty():
        var step := minf(dt,1./60)
        duel.step(step,journey)
        dt-=step
    if duel.result.is_empty() or not journey.day.ending.is_empty(): return ""
    if duel.foe==Duel.BANDIT:
        if duel.finish>=1.85:
            journey.day.wound(journey.day.hp,Lessons.book.alarm.surrounded)
        return ""
    if duel.finish<.8: return ""
    var encounter := duel
    arrive(point,heading)
    if journey.facts.get(Lessons.HUNT,{}).get("phase")=="melee":
        Hunt.finish(journey,"sword")
        return ""
    if encounter.foe==Duel.BOAR:
        var note := "The boar bolts into the trees. The ridge is quiet."
        journey.witness("boar","Clear the ridge",note)
        return note
    var step := pass_step().duplicate()
    step.note = step.crossing.fight_note
    var note := complete_step(step)
    if journey.day.ending.is_empty():
        discoveries.sentry_defeated = true
        discoveries.weak_bow = true
        journey.learning.memory.found_bow = true
    return note

func manual_gate() -> bool:
    return gate!=null and not gate.magic and performing()

func tick_action(dt: float, input := Vector2.ZERO) -> String:
    if not approach.is_empty():
        # Follow the exact samples checked above, even at low frame rates.
        accumulator += dt
        while accumulator>=1.0/60 and not approach.is_empty():
            accumulator -= 1.0/60
            var to := approach[-1]
            heading = posmod(roundi((to-point).angle()/(PI/4))+2,8)
            distance_run += point.distance_to(to)
            point = to
            approach.resize(approach.size()-1)
        if approach.is_empty():
            accumulator = 0.0
            heading = 1 if action=="chest" else 0
        return ""
    if manual_gate():
        # Subdivide long frames at the bridge turn and test every footfall.
        var remaining := dt
        while remaining>0.:
            var slice := minf(remaining,1./60.)
            action_time+=slice
            remaining-=slice
            var result := gate.sneak(journey,action_time,slice,input)
            if result=="": continue
            if result!="clear":
                discoveries.erase(Gate.STEPS)
                battle(Duel.SENTRY)
                duel.say(result+"   ·   The sentry turns!")
                duel.linger=1.6
                return ""
            break
        if gate.steps.at.y>Gate.EXIT.y: return ""
    else: action_time += dt
    if gate:
        if gate.magic and action_time < gate.duration(): return ""
        var replay: bool = pending.id in discoveries
        var note: String = pending.crossing.return_note if replay else pending.note
        if not journey.day.spend(journey.day.price(pending.id)): return ""
        if not replay:
            journey.complete(pending)
        if not gate.magic:
            discoveries.erase(Gate.STEPS)
            var m := journey.learning.memory
            if not replay and Lessons.quiet(m)<Lessons.quiet_limit(m):
                Lessons.teach_steps(journey,1)
                journey.learning.progress("sneaking",journey.facts)
        travel(pending.to)
        return note
    var duration := search_duration()
    if duration>0. and action_time<duration: return ""
    if not pending.is_empty():
        if duration==0. and action_time < RITUAL.get(pending.id,Gate.CAST_TIME): return ""
        var step := pending
        action = ""
        pending = {}
        return complete_step(step)
    if action=="chest" and action_time<1.65:
        return ""
    var finished := action
    action = ""
    if finished not in SITES:
        var offer: Dictionary = journey.offers().get(finished,{})
        return observe(finished,offer) if not offer.is_empty() else ""
    return resolve(finished)

func enter_field(key: String, walking: bool) -> String:
    var area := Vale.field(key)
    if not Vale.accessible(journey,key): return ""
    var offer: Dictionary = journey.offers().get("vale_"+key,{})
    var note := ""
    if offer.has("arrival"):
        boundary_beat = offer.arrival.id
        note = complete_step(offer.arrival)
        if journey.area==Vale.ID: return ""
    else: travel(area)
    # Story scenes retain their authored blocking and companion positions.
    if (walking or key in Vale.plan.secondary) and boundary_beat!="enter_hollow" and can_stand(Vale.landing(key),false):
        arrive(Vale.landing(key),heading)
    return note

# Long approach lanes sometimes turn a few degrees between the eight
# headings. Ease toward the centre while pushing along the lane. Every
# step still goes through move() and can be cancelled by turning aside.
func lane_direction(direction: Vector2) -> Vector2:
    if journey.area!=Vale.ID: return direction
    for key in Vale.plan.mouths:
        var start := Vale.gate(key)
        if point.distance_squared_to(start)>600.*600.: continue
        var end := Vale.seam(key)
        var axis := start.direction_to(end)
        var along := (point-start).dot(axis)
        var side := (point-start).dot(axis.orthogonal())
        if along< -18. or along>start.distance_to(end) or absf(side)>54.: continue
        var push := axis.dot(direction)
        if absf(push)<.9 or not Vale.accessible(journey,key): continue
        if push<0. and along<24.: continue
        return (axis*signf(push)-axis.orthogonal()*clampf(side/42.,-.85,.85)).normalized()
    return direction

func walk_boundary(input: Vector2) -> String:
    if input.length_squared()<.05 or upper or not journey.day.ending.is_empty(): return ""
    var outside := journey.area==Vale.ID
    if not outside and not can_walk_out(): return ""
    for key in Vale.plan.mouths:
        if not outside and Vale.field(key)!=journey.area: continue
        var target := Vale.seam(key) if outside else Vale.landing(key)
        var reach := 12. if outside and not blocked else 30.
        if point.distance_squared_to(target)>reach*reach: continue
        var inward := Vale.inward(key)
        if input.normalized().dot(inward)*(1 if outside else -1)<.52: continue
        if not Vale.accessible(journey,key): continue
        var gait := motion
        var facing := heading
        var note := ""
        if outside:
            note=enter_field(key,true)
            if journey.area==Vale.ID: return ""
        else:
            travel(Vale.ID)
            arrive(Vale.seam(key)-inward*9.,facing)
        if boundary_beat!="enter_hollow":
            heading=facing
            heading_vector=Vector2.UP.rotated(heading*PI/4)
            motion=gait
        return note
    return ""

func tick(dt: float, input: Vector2, run: bool) -> String:
    boundary_beat=""
    if not journey.day.ending.is_empty(): return ""
    if duel: return exchange(dt)
    if watch:
        alarm(watch.advance(journey,point,dt))
        if duel: return ""
        if watch.state.quiet: run=false
    if not action.is_empty():
        return tick_action(minf(dt,0.1),input)
    var desired := Motion.IDLE
    if input.length() > 0.22:
        heading = posmod(roundi(input.angle() / (PI/4))+2, 8)
        heading_vector = Vector2.UP.rotated(heading*PI/4)
        desired = "Run" if run else "Walk"
    var launch := motion.clip==Motion.IDLE and desired!=Motion.IDLE
    if motion.request != desired:
        motion.choose_field(desired)
    accumulator += minf(dt,0.1)
    # Start on the first rendered input frame, even on a 120 Hz phone.
    # Keep subsequent steps on the regular 30 Hz clock.
    if launch and dt>0.:
        accumulator = maxf(accumulator,1.0 / Motion.FPS)
    while accumulator >= 1.0 / Motion.FPS:
        accumulator -= 1.0 / Motion.FPS
        var travel := stride()
        if crouched(): travel*=.76+.02*Lessons.quiet(journey.learning.memory)
        if travel > 0.0001:
            # The charge for an uphill step includes the vertical rise.
            var old_height := elevation()
            var before := point
            var was_upper := upper
            var step := lane_direction(heading_vector) * travel
            var moved := move(step)
            var rise := absf(elevation()-old_height)
            if moved and rise > 0.1 and not upper and not was_upper:
                point = before
                upper = was_upper
                moved = move(step * travel / sqrt(travel*travel+rise*rise))
            blocked = not moved
            if desired!=Motion.IDLE:
                var area_before := journey.area
                var transition := walk_boundary(input)
                if journey.area!=area_before: return transition
            if watch and moved:
                alarm(watch.check(journey,point,before.distance_to(point),run))
                if duel: return ""
        # A planted stop has stationary recovery frames. Never freeze
        # these when input resumes after running into a solid object.
        if not blocked or desired == Motion.IDLE or motion.clip.contains("Stop"):
            motion.advance_field()
        elif motion.clip == Motion.IDLE:
            blocked = false
    return ""

func sprite_pose() -> int:
    if not approach.is_empty():
        return Motion.offset("Run")+int(distance_run/2.5)%Motion.CLIPS.Run
    return Motion.offset("WalkStart") if blocked else motion.pose()

# The standalone camp fixture has no journey. In the adventure these two
# props also belong to the chase and must wait for their story beats.
func site_available(id: String) -> bool:
    if journey.visited.is_empty() or id not in ["pack","sentry"] or id in discoveries:
        return true
    return journey.available("rescue") and journey.current("rescue").get("site")==id

const Trail := preload("res://field/greenroads/trail.gd")
const East := preload("res://field/east/expedition.gd")

func near() -> String:
    if East.available(journey) and point.distance_to(journey.spot("vane"))<SITE_REACH: return East.ENTRY
    var closest := ""
    var reach := SITE_REACH
    for id in journey.offers():
        if id in SITES:
            continue
        var dist := point.distance_to(journey.spot(id))
        if dist<reach:
            closest = id
            reach = dist
    if journey.area=="village_bellhollow" and journey.bound() and point.distance_to(journey.spot("toren"))<44.:
        if closest=="" or point.distance_to(journey.spot("toren"))<reach: return "toren"
    if closest.is_empty() and journey.area in Grove.STUDY:
        for id in Grove.STUDY[journey.area]:
            if id in Grove.NEEDS and not journey.learning.knows(Grove.NEEDS[id],discoveries): continue
            if point.distance_to(Grove.forest_bed(id,journey.area))<FOREST_REACH: return id
    if not closest.is_empty(): return closest
    for area in journey.roads_home:
        if point.distance_to(journey.roads_home[area])<SITE_REACH: return "road/"+area
    if journey.area=="forest_path" and journey.bound() and point.distance_to(Trail.GATE)<SITE_REACH: return Trail.ENTRY
    if not in_hollow(): return Teachers.nearby(journey,point)
    if Lessons.ready(journey) and point.distance_to(Lessons.MOUTH)<44.: return "hazel"
    if not journey.visited.is_empty():
        if point.distance_to(PATCH)<CAMP_REACH: return "camp_caps"
        if point.distance_to(journey.sites.birch)<BANK_REACH: return "bank_caps"
        if "pack" in discoveries and "boar" not in discoveries and point.distance_to(BOAR)<55: return "boar"
    if "sentry" in discoveries and (point.distance_to(journey.sites["pass"])<49 \
            or point.distance_to(Gate.POST)<=SITES.sentry[1]) \
            and ("path_open" in discoveries or "pass" in journey.offers()):
        return "pass"
    for id in SITES:
        if point.distance_to(SITES[id][0]) <= SITES[id][1] and site_available(id):
            return id
    return ""

func verb(id: String) -> String:
    if id==Trail.ENTRY: return "Enter Alderwood"
    if id==East.ENTRY: return "Act II   ·   Road to Aether Gate"
    if id.begins_with(Teachers.PREFIX): return "Talk to "+Teachers.book.people[id.trim_prefix(Teachers.PREFIX)].name
    if not id.begins_with("road/") and first_trip(journey.offers().get(id,{})): return "Walk to "+journey.areas[journey.offers()[id].to].name
    if id.begins_with("road/"):
        var to := id.trim_prefix("road/")
        if walk_exit(id): return "Enter Forest Path" if journey.area==Journey.Vale.ID else "Walk into Alder Vale"
        return ("Back to " if to==journey.back_area() else "Travel to ")+journey.areas[to].name
    if id=="toren": return "Talk to Toren"
    if id=="hazel": return "Follow the animal tracks"
    if id=="pass": return "Take the forest road" if "sentry_defeated" in discoveries else pass_step().verb
    if id=="boar": return "Face the wild boar"
    if id=="pack" and id in discoveries: return "Practise at camp"
    if id.ends_with("_caps"):
        return "Study the mushrooms" if journey.learning.fungi<3 else "Compare the two caps"
    if id not in SITES:
        return journey.offers()[id].verb
    if id == "thorns" and tracking() >= 2:
        return "Slip beneath the vines"
    if id=="chest" and id in discoveries:
        return "Inspect the open chest"
    if discoveries.has(id):
        return "Examine" if id != "return" else "Return through the thorns"
    return SITES[id][2]

func arrive(p: Vector2, direction: int) -> void:
    action = ""
    duel = null
    gate = null
    pending = {}
    approach.clear()
    action_time = 0.0
    distance_run = 0.0
    point = p
    heading = direction
    accumulator = 0
    heading_vector = Vector2.ZERO
    upper = false
    motion = Motion.new()
    motion.choose(Motion.IDLE)
    blocked = false

func trial() -> Dictionary:
    if not action.is_empty(): return {}
    return journey.offers().get(near(),{}).get("trial",{})

func pass_step() -> Dictionary:
    for step in journey.quests.rescue.steps:
        if step.site=="pass": return step
    return {}

# The same map anchor guides the projectile, flame and local light.
func fire_position(aim := false) -> Vector2:
    var fire: Dictionary = Journey.areas[journey.area].get("fire",{})
    if not fire.is_empty():
        var casting: bool = pending.get("id")==fire.lit_by
        if (casting and (aim or action_time>=1.20)) or (not aim and fire.lit_by in discoveries):
            return Journey.location(journey.area,fire.at)
    return Vector2.INF

func can_cast() -> bool:
    for mark in pass_step().crossing.sources:
        if mark in discoveries: return true
    return false

func begin_pass(answer: int) -> String:
    if answer not in [0,1,2] or not in_hollow() or "sentry" not in discoveries \
            or near()!="pass" or not action.is_empty():
        return ""
    if "sentry_defeated" in discoveries: return ""
    if answer==2:
        battle(Duel.SENTRY)
        return ""
    if answer==1 and not can_cast():
        return pass_step().crossing.hint
    var path := approach_path(Gate.STAND)
    if path.is_empty():
        return "I need a little room on the road."
    arrive(point,heading)
    action = "pass"
    gate = Gate.new(answer==1,"rescued" in discoveries)
    gate.prepare(journey)
    pending = pass_step().duplicate()
    if gate.magic:
        pending.note = pending.crossing.cast_note
    path.reverse()
    approach = path
    return ""

func complete_step(step: Dictionary) -> String:
    if not journey.day.spend(step_price(step,step.site)): return ""
    journey.complete(step)
    if step.id=="wear_amulet":
        journey.clasp = point
    if step.has("to"):
        travel(step.to)
    return step.note

func price(site: String) -> int:
    if site==Trail.ENTRY: return Trail.ENTRY_TIME
    if site==East.ENTRY: return East.PRICE
    if site.begins_with(Teachers.PREFIX): return 0
    if first_trip(journey.offers().get(site,{})): return 0
    if site.begins_with("road/"): return 0 if walk_exit(site) else journey.day.price("revisit")
    if site=="toren":
        var m := journey.learning.memory
        return Lessons.STUDY if "toren" not in m or ("quarry_seen" in m and "toren_master" not in m) else 0
    if site=="hazel": return 0
    if site=="pass": return journey.day.price("path_open")
    return step_price(journey.offers().get(site,{}),site)

func step_price(step: Dictionary, site: String) -> int:
    if step.has("minutes"): return int(step.minutes)
    if step.has("to"): return journey.day.price("revisit")
    var id: String = step.get("id",site)
    if id in ["birch","inkcap"] and journey.learning.fungi>=3: return 1
    return journey.day.price(id)

func choice(site: String) -> bool:
    if site=="pass": return "sentry_defeated" not in discoveries
    return site.ends_with("_caps") or site=="boar" or (site=="pack" and site in discoveries)

func study(site: String, answer: int) -> String:
    var skill := journey.learning
    var day := journey.day
    if answer<0 or answer>2: return ""
    if site=="pack":
        if answer==1: return journey.cast_text(field_note("pack"))
        return "Use Skills to practise Swordplay or Tracking."
    if site=="boar":
        if answer==0: battle(Duel.BOAR)
        return ""
    var kind: String = ["inspect","ink","taste"][answer]
    var key := site+"_"+kind
    if key in discoveries: return "I’ve already tried that here."
    if not day.spend(day.price(kind)): return ""
    var note := ""
    if answer==0:
        note = "Two kinds grow together. One cap dips in the middle."
    elif answer==1:
        note = "Only the ribbed cap leaves a dark stroke on the page."
    elif skill.fungi==4:
        day.hp = mini(day.MAX_HP,day.hp+2)
        note = "I recognise the dimpled cap. A little strength returns."
    else:
        skill.examine(key,journey)
        day.wound(2,"The bitter cap ended this loop")
        note = "My tongue stings. I sketch the cap while I can."
    if day.ending.is_empty():
        skill.examine(key,journey)
        journey.witness(key,["Compare caps","Ink test","Taste a cap"][answer],note)
    return note

func observe(id: String, step: Dictionary) -> String:
    if not journey.day.spend(step_price(step,id)): return ""
    var note := journey.cast_text(step.note)
    journey.witness(step.get("key",id),step.verb,note)
    return note

func start_task(site: String, step := {}) -> String:
    # Keep the exact quest offer even at sites that serve more than one quest.
    motion = Motion.new()
    motion.choose(Motion.IDLE)
    blocked = false
    accumulator = 0.
    pending = step
    action = site
    action_time = 0.
    return ""

func interact(answer := -1) -> String:
    var id := near()
    if id.is_empty() or not action.is_empty() or not journey.day.ending.is_empty():
        return ""
    if id.begins_with("road/"):
        var to := id.trim_prefix("road/")
        if walk_exit(id):
            if journey.area==Journey.Vale.ID: return enter_field(to,false)
            else: take_road()
        elif to==journey.back_area(): retrace()
        else: revisit(to)
        return ""
    if id=="toren": return Lessons.talk(journey)
    if id.begins_with(Teachers.PREFIX): return Teachers.replies(journey,id)[0][1]
    if id=="hazel": return ""
    if id=="pass":
        if "sentry_defeated" in discoveries and answer==-1:
            if not journey.day.spend(journey.day.price("path_open")): return ""
            travel(pass_step().to)
            return pass_step().crossing.return_note
        return begin_pass(answer)
    if choice(id): return study(id,answer)
    if id not in SITES:
        var step: Dictionary = journey.offers()[id]
        if journey.area==Journey.Vale.ID and step.has("gate"):
            return enter_field(id.trim_prefix("vale_"),false)
        if not step.has("id"):
            return start_task(id) if id in Day.SEARCH and not step.has("key") else observe(id,step)
        if not journey.has_all(step.get("needs",[])):
            return step.blocked
        if first_trip(step):
            if step.id=="tower": discoveries.delivery_trail = true
            for quest in journey.quests:
                if journey.current(quest).get("id")==step.id: journey.tracked = quest
            take_road()
            return ""
        if step.has("trial"):
            if answer<0: return ""
            if answer!=step.trial.answer:
                journey.day.spend(price(id))
                return step.trial.lesson
        if step.has("pose") or step.id in RITUAL or step.id in Day.SEARCH:
            return start_task(id,step)
        return complete_step(step)
    if id=="chest" and id in discoveries:
        return "Only dry moss remains. I took the copper wrist guard."
    if id in STANCES and not discoveries.has(id):
        var path := approach_path(STANCES[id])
        if path.is_empty():
            return "I need to get closer to the front."
        arrive(point,heading)
        path.reverse()
        approach = path
        action = id
        return ""
    if id in Day.SEARCH and id not in discoveries and (id!="watch" or "pack" in discoveries):
        return start_task(id)
    return resolve(id)

func resolve(id: String) -> String:
    if id == "thorns" and tracking() < 2:
        return "The stems are woven tight. Hollow signs %d / 2. Look for marks at camp and Cold Spring." % tracking()
    if id == "watch" and not discoveries.has("pack"):
        return "Too many tracks. The pack by the campfire might tell me which boots to follow."
    if not journey.day.spend(price(id)): return ""
    var note := journey.cast_text(field_note(id))
    if not note.is_empty():
        journey.witness(id,SITES[id][2],note)
    return note

func field_note(id: String) -> String:
    match id:
        "pack":
            return "Wren’s torn sleeve and a short sword. Heavy boots went west. A bare heel turned east towards water."
        "spring":
            return "Both flasks are full. The same crooked toe left a mark in the mud. Bent stems lead northwest."
        "oak":
            return "A slow pulse in the wood. My amulet beats in time with it." if "wear_amulet" in discoveries else "The roots stir under my hand."
        "watch":
            return "The sentry looks away when the bridge creaks. The prints have reed seeds in the heels. Look west of Cold Spring."
        "sentry":
            return "The bridge creaks. He glances towards the falls. I can slip past when he turns."
        "thorns":
            arrive(Vector2(1116,692),0)
            return "A thread catches on the lowest thorn. I lift the vine and find a stone path."
        "return":
            arrive(Vector2(1572,832),4)
            return "Back on the trail. The oak lies to the southeast."
        "altar":
            return "A blue ember winds around my fingers. The torches at the gate flicker in my mind."
        "chest":
            return "I brush aside the dry moss and take a copper wrist guard."
        "lookout":
            return "Far below the ridge, two branches of the river wind into the mist."
    return ""
