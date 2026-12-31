extends RefCounted
## One local journey. Write only the older generation, so an interrupted
## write never touches the last good one. No scene nodes or objects on disk.
const Route := preload("res://field/route.gd")
const Story := preload("res://field/story/interlude.gd")
const VERSION := 1
const MAX_BYTES := 2097152
const SKILLS := ["loops","memory","sword","fungi","drills"]
const BODY := ["hp","minutes","ending"]
const TURN := ["health","incoming","age","span","tier","swinging","power","landed",
    "stamina","flash","hurt","counter","result","feedback","linger","time","finish","strikes","guarding"]
var path: String
var generation := 0
var beat := ""
var companion := Vector2.INF
var upper := false
var facing := 3
var trail: Array[Vector3] = []
var message := ""
var incompatible := false

func _init(prefix := "user://hollow") -> void:
    path = prefix

func slot(number: int) -> String:
    return path+"-%d.sav"%(number%2)

static func checksum(data: PackedByteArray) -> PackedByteArray:
    var context := HashingContext.new()
    context.start(HashingContext.HASH_SHA256)
    context.update(data)
    return context.finish()

static func collect(source: RefCounted, keys: Array) -> Dictionary:
    var result := {}
    for key in keys: result[key] = source.get(key)
    return result

static func apply(target: RefCounted, keys: Array, values: Dictionary) -> bool:
    for key in keys:
        if typeof(target.get(key))!=typeof(values.get(key)): return false
        target.set(key,values[key])
    return true

func store_game(r: Route, scene: String, partner: Vector2, deck: bool, direction: int, steps: Array[Vector3]) -> bool:
    if incompatible: return false
    var j := r.journey
    var fight := {}
    if r.duel:
        fight = collect(r.duel,TURN)
        fight.foe = r.duel.foe
    var snapshot := {
        "version":VERSION,"generation":generation+1,"player":j.player,
        "skills":collect(j.learning,SKILLS),"body":collect(j.day,BODY),
        "clasp":j.clasp,"facts":j.facts,"visited":j.visited,"tracked":j.tracked,
        "exchanges":j.exchanges,"logbook":j.logbook,"area":j.area,
        "town_layout":3,"forest_layout":2,"vale_scale":Route.Vale.SCALE,"point":r.point,"heading":r.heading,"upper":r.upper,
        "partner":partner if r.has_partner() else Vector2.INF,"deck":deck,
        "facing":direction,"trail":steps if r.has_partner() else [],
        "scene":scene,"action":r.action,"elapsed":r.action_time,
        "approach":r.approach,"pending":r.pending.get("id",""),
        "cast":r.gate!=null and r.gate.magic,"fight":fight
    }
    var payload := var_to_bytes(snapshot)
    if payload.is_empty() or payload.size()+32>MAX_BYTES: return false
    var file := FileAccess.open(slot(generation+1),FileAccess.WRITE)
    if not file: return false
    var ok := file.store_buffer(checksum(payload)) and file.store_buffer(payload)
    file.flush()
    ok = ok and file.get_error()==OK and file.get_length()==payload.size()+32
    file.close()
    if ok: generation+=1
    return ok

func read_slot(filename: String) -> Dictionary:
    var file := FileAccess.open(filename,FileAccess.READ)
    if not file or file.get_length()<=32 or file.get_length()>MAX_BYTES: return {}
    var digest := file.get_buffer(32)
    var payload := file.get_buffer(file.get_length()-32)
    file.close()
    if payload.is_empty() or checksum(payload)!=digest: return {}
    var result: Variant = bytes_to_var(payload)
    if result is not Dictionary or result.get("generation") is not int: return {}
    return result

func load_game(r: Route) -> bool:
    var candidates := []
    var damaged := false
    for n in 2:
        if not FileAccess.file_exists(slot(n)): continue
        var data := read_slot(slot(n))
        if data.is_empty(): damaged = true
        else: candidates.append(data)
    candidates.sort_custom(func(a,b): return a.generation>b.generation)
    for data in candidates:
        if data.get("version")!=VERSION:
            message = "This save needs a different game version."
            generation = data.generation
            incompatible = true
            return false
        if restore(r,data):
            generation = data.generation
            if damaged: message = "Recovered the previous autosave."
            return true
        damaged = true
    if damaged: message = "Could not read the autosave."
    return false

# A new district export can put a solid prop over a saved heel position.
# Prefer the nearest safe guide cell. Respect live story gates even though
# the navigation grid is built from the ungated walking mask.
static func resume_point(r: Route, saved: Vector2) -> Vector2:
    var j := r.journey
    if (not j.ground and not j.floor_mask) or r.can_stand(saved,false): return saved
    var grid := j.guide.grid
    var best := r.point # Arrival point if there is no clear ground nearby.
    var distance := INF
    var centre := Vector2i(saved/grid.cell_size)
    for y in range(-10,11):
        for x in range(-10,11):
            var cell := centre+Vector2i(x,y)
            if not grid.is_in_boundsv(cell) or grid.is_point_solid(cell): continue
            var p := grid.get_point_position(cell)
            var d := saved.distance_squared_to(p)
            if d<distance and r.can_stand(p,false):
                distance = d
                best = p
    return best

func restore(r: Route, data: Dictionary) -> bool:
    # Populate a fresh journey before attaching it to the live field. All
    # terrain, offers and animation resources come from current game content.
    if data.get("player") not in [0,1] or data.get("area") not in Route.Journey.areas: return false
    for key in ["facts","body","skills","exchanges","fight"]:
        if data.get(key) is not Dictionary: return false
    for key in ["clasp","point","partner"]:
        if data.get(key) is not Vector2: return false
    for key in ["scene","tracked","pending","action"]:
        if data.get(key) is not String: return false
    if data.get("visited") is not Array or data.get("logbook") is not Array: return false
    if data.get("heading") is not int or data.heading<0 or data.heading>7: return false
    if data.get("elapsed") is not float or data.get("approach") is not PackedVector2Array: return false
    if data.get("deck") is not bool or data.get("upper") is not bool or data.get("cast") is not bool: return false
    if data.get("trail",[]) is not Array or data.get("facing",3) is not int: return false
    for point in data.get("trail",[]):
        if point is not Vector3 or not point.is_finite(): return false
    var j := Route.Journey.new(data.player)
    if not apply(j.learning,SKILLS,data.skills) or not apply(j.day,BODY,data.body): return false
    if not j.learning.valid_progress(): return false
    if not data.point.is_finite() or not is_finite(j.day.minutes): return false
    if j.day.hp<0 or j.day.hp>j.day.MAX_HP or j.day.minutes<0. or j.day.minutes>j.day.LIMIT: return false
    if data.tracked not in j.quests or data.area not in data.visited: return false
    for area in data.visited:
        if area not in j.areas: return false
        j.visited.append(area)
    for record in data.logbook:
        if record is not Dictionary or not record.has_all(["id","note","title","place"]): return false
        j.logbook.append(record)
    j.facts = data.facts
    if not Route.Watch.valid(j.facts): return false
    if not Route.Sense.valid(j.facts) or not Route.Gate.valid(j,data.action,data.cast): return false
    for key in ["patrol","quiet_steps"]:
        if key in j.facts: j.learning.memory[key]=true
    if "screening" in j.facts: j.learning.memory.survey_seen = true
    if "sentry_defeated" in j.facts:
        j.facts.weak_bow = true
        j.learning.memory.found_bow = true
    # Pre-training saves can prove an actual victory in this loop. A
    # sneaked or magically opened gate alone never qualifies.
    for foe in ["boar","sentry"]:
        if ("sentry_defeated" if foe=="sentry" else "boar") in j.facts:
            j.learning.memory["won_"+foe] = true
    j.tracked = data.tracked
    j.exchanges = data.exchanges
    # Pre-allowance saves have individual encounter counts but no drill ledger.
    if "blade" not in j.exchanges:
        var earned := int("shift" in j.facts)
        for foe in ["sentry","bandit","boar","hare","fox"]:
            earned+=int(j.exchanges.get(foe,0))
        j.exchanges.blade = clampi(earned,0,Route.Lessons.book.per_loop.sword)
    for id in Route.Lessons.book.per_loop:
        var used = j.exchanges.get("blade" if id=="sword" else "practice_"+id,0)
        if used is not int or used<0 or used>Route.Lessons.book.per_loop[id]: return false
    if j.learning.memory.get("sense_rank",1) not in range(1,5): return false
    if "mill_done" in j.facts: j.exchanges.practice_mana_control=1
    if "mill_done" in j.facts and "mana_control" not in j.learning.memory:
        j.learning.memory.mana_control = 1
    if j.learning.memory.get("mana_control",0) not in range(5): return false
    j.clasp = data.clasp
    j.day.anchored = j.bound()
    if not Route.Lessons.valid_session(j,data.action) or not Route.Hunt.valid(j,data.fight): return false
    if j.bound() and not j.clasp.is_finite(): return false
    if Story.opening_page(data.scene)>=0:
        if data.area!="orchard_row" or not j.facts.is_empty() or not j.logbook.is_empty() or data.action!="": return false
    elif data.scene!="" and (data.scene not in Story.TILES or j.logbook.is_empty() or j.logbook.front().id!=data.scene): return false
    var pending := {}
    if data.pending!="":
        for quest in j.quests.values():
            for step in quest.steps:
                if step.id==data.pending: pending = j.Life.outcome(j,step).duplicate()
        if pending.is_empty() or pending.site!=data.action: return false
    elif data.action not in ["","fight","pack","chest"]:
        # An in-flight field observation has a site but no quest step.
        var site: String = data.action
        if site not in Route.Day.SEARCH or j.regions.get(site)!=data.area or site in j.facts: return false
        if site not in Route.SITES and site not in j.areas[data.area].get("observations",{}): return false
    var duel: Route.Duel
    if data.action=="fight":
        if data.area==Route.Watch.CAMP:
            if data.fight.get("foe")!=Route.Duel.BANDIT or not j.bound(): return false
        elif Route.Lessons.HUNT not in j.facts and data.fight.get("foe") not in [Route.Duel.SENTRY,Route.Duel.BOAR]: return false
        duel = Route.Duel.new(data.fight.foe)
        if not apply(duel,TURN,data.fight): return false
    # Check the nested city record before replacing the live route.
    j.area=data.area
    if not Route.East.valid(j) or not Route.Trail.valid(j): return false
    if (Route.East.ENTRY in j.facts or Route.Trail.ENTRY in j.facts) and (data.action!="" or data.scene!=""): return false
    r.journey = j
    var legacy_camp: bool = data.area==Route.Watch.CAMP and Route.Watch.STATE not in j.facts
    r.travel(data.area)
    var feet: Vector2 = data.point
    var old_town: bool = j.area==j.Streets.TOWN and data.get("town_layout",1)!=3
    var old_forest: bool = j.area=="forest_path" and data.get("forest_layout",1)!=2
    if old_town or old_forest:
        feet = r.point if pending.is_empty() else j.spot(pending.site)
    if old_forest and pending.is_empty():
        # Keep an explorer beside the same landmark on the enlarged survey.
        var former := {"cart":Vector2(330,516),"roots":Vector2(315,267),"alder":Vector2(357,258),
            "ridge":Vector2(498,300),"patrol":Vector2(672,198),"village":Vector2(789,30),
            "camp":Vector2(1044,153),"yew":Vector2(804,420),"ring":Vector2(873,198)}
        var best: float = data.point.distance_to(Vector2(114,609))
        for id in former:
            var distance: float = data.point.distance_to(former[id])
            if distance<best:
                feet = j.spot(id)
                best = distance
    if j.area==j.Vale.ID:
        var scale = data.get("vale_scale",4)
        if scale not in [4,j.Vale.SCALE]: return false
        feet *= float(j.Vale.SCALE)/scale
        # A new district can cover a former outdoor save. Resume at the
        # corresponding approach, without awarding a visit or a hidden clue.
        for area in j.Vale.plan.footprints:
            var rect: Array = j.Vale.plan.footprints[area]
            if Rect2(j.Vale.origin(area),j.Vale.at(rect.slice(2))).has_point(feet) and not j.on_path(feet):
                feet = j.Vale.gate(area)
                break
    var entry := resume_point(r,feet)
    if r.in_hollow(): entry = Route.bridge_lane(entry,data.upper)
    if j.floor_mask and not pending.is_empty() and entry.distance_to(j.sites[pending.site])>=Route.SITE_REACH:
        entry = j.sites[pending.site]
    var relocated := false
    if legacy_camp and r.watch:
        var safe := r.watch.legacy_entry(j,entry,r.point)
        relocated=safe!=entry
        entry=safe
    r.arrive(entry,data.heading)
    if r.watch: r.watch.sound(j,r.point,false)
    r.upper = data.upper
    r.action = data.action
    r.action_time = data.elapsed
    r.pending = pending
    r.approach = data.approach
    r.duel = duel
    # An unpaid search cannot be completed remotely at the west gate.
    if relocated and r.action!="": r.arrive(entry,data.heading)
    if r.action=="pass":
        r.gate = Route.Gate.new(data.cast,r.has_partner())
        r.gate.prepare(j)
        if data.cast: r.pending.note = r.pending.crossing.cast_note
    # Old follower samples refer to the previous boot mask. Rebuild the
    # party at the new entry rather than leading it through new scenery.
    var regroup: bool = old_town or old_forest or j.area==j.Vale.ID and (data.get("vale_scale",4)!=j.Vale.SCALE or entry!=data.point)
    if r.in_hollow() and entry!=data.point: regroup = true
    companion = Vector2.INF if regroup else data.partner
    upper = false if regroup else data.deck
    facing = clampi(data.get("facing",3),0,7)
    trail.assign([] if regroup else data.get("trail",[]))
    beat = data.scene
    return true
