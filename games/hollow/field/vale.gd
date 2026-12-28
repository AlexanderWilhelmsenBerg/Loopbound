extends RefCounted
## Regional ground uses the same field clock, protagonist and quest book.
const ID := "alder_vale"
const SCALE := 12
const RELIEF := "res://field/places/alder_vale-relief.png"
const ART := "res://field/places/alder_vale.png"
const MASK := "res://field/places/alder_vale-ground.png"
static var plan: Dictionary = survey()

static func survey() -> Dictionary:
    var data: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://field/vale.json"))
    data.districts = []
    for region in ["west","north","south"]:
        var reach: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://field/"+region+"_reaches.json"))
        data.gossip.merge(reach.stops)
        data.districts.append_array(reach.districts)
    data.mouths = data.gates.duplicate()
    for key in data.secondary:
        data.mouths[key] = data.secondary[key].slice(1)
    return data

static func field(key: String) -> String:
    return plan.secondary[key][0] if key in plan.secondary else key

static func landing(key: String) -> Vector2:
    return at(plan.landings[key])/SCALE

static func origin(area: String) -> Vector2:
    return at(plan.footprints[area])

static func seam(key: String) -> Vector2:
    return origin(field(key))+landing(key)

static func inward(key: String) -> Vector2:
    return gate(key).direction_to(seam(key))

static func pursuit(j: RefCounted) -> bool:
    return "drop" in j.facts and "enter_hollow" not in j.facts and not j.bound()

static func unlocked(j: RefCounted) -> bool:
    return j.bound() and "path_open" in j.facts and "patrol" in j.facts

static func accessible(j: RefCounted, key: String) -> bool:
    if pursuit(j): return key in ["orchard_row","amulet_hollow"]
    return unlocked(j) and visible(j,field(key))

static func closest_exit(area: String, p: Vector2) -> String:
    var nearest := area
    for key in plan.secondary:
        if field(key)==area and p.distance_squared_to(landing(key))<p.distance_squared_to(landing(nearest)):
            nearest=key
    return nearest
# Only the current objective can grant an arrival. The road to the tower
# must actually be found inside the camp and the inner lock has no bypass.
const EXPEDITIONS := ["enter_hollow","town","infiltrate","tower","scroll_life_visit","scroll_evocation_visit",
    "scroll_manaControl_visit","scroll_magitek_visit","scroll_transmutation_visit","scroll_manaFusion_visit"]
const HIDDEN := {"bandit_camp":"quiet_steps","wizard_tower_outer":"delivery_trail",
    "charcoal_ring":"scroll_manaFusion_lead","witch_clearing":"scroll_life_lead"}

static func at(pos: Array) -> Vector2:
    return Vector2(pos[0],pos[1])*SCALE

static func gate(area: String) -> Vector2:
    return at(plan.mouths.get(area,plan.gates.forest_path))

static func visible(j: RefCounted, area: String) -> bool:
    if pursuit(j): return area in ["orchard_row","amulet_hollow"]
    return area in j.visited or (area in plan.gates and (area not in HIDDEN or HIDDEN[area] in j.facts))

static func destination(j: RefCounted, step: Dictionary) -> String:
    var area: String = j.regions[step.site]
    if step.get("id","") in EXPEDITIONS and visible(j,step.to): area = step.to
    if area=="wizard_tower_inner": area="wizard_tower_outer"
    return area

static func offers(j: RefCounted) -> Dictionary:
    var result := {}
    for area in plan.gates:
        if area=="forest_path" or not visible(j,area): continue
        var offer := {"verb":"Enter "+j.areas[area].name,"minutes":0,"gate":area}
        result["vale_"+area] = offer
    for id in j.quests:
        if not j.available(id): continue
        var step: Dictionary = j.current(id)
        if step.get("id","") not in EXPEDITIONS or not j.has_all(step.get("needs",[])): continue
        var key: String = "vale_"+step.to
        if key not in result: continue
        result[key].arrival = step
        result[key].minutes = step.get("minutes",j.day.price("revisit"))
    if unlocked(j):
        for key in plan.secondary:
            var dest := field(key)
            if "vale_"+dest in result:
                result["vale_"+key]=result["vale_"+dest].duplicate()
            elif dest=="forest_path":
                result["vale_"+key]={"verb":"Enter Forest Path","minutes":0,"gate":dest}
        for key in plan.gossip:
            if key not in j.facts: result[key] = plan.gossip[key]
    return result

static func district(p: Vector2) -> String:
    var a := p/SCALE
    for zone in plan.districts:
        if a.distance_to(Vector2(zone[1],zone[2]))<zone[3]: return zone[0]
    for name in plan.bridges:
        if a.distance_to(at(plan.bridges[name][1])/SCALE)<46.: return name
    if a.x>1660 and a.y<850 and a.y>650: return "Birch Landing"
    if a.x<650 and a.y<488: return "Wheelend"
    if a.x>1310 and a.y<437: return "Slate Rise"
    if a.x>1570 and a.y<=650: return "East Road"
    if a.x>1060 and a.y<671: return "Bellhollow"
    if a.y<550: return "Northfields"
    if a.x<520: return "Fruit Lane"
    if a.x<725: return "Spring Wood"
    return "Southwood" if a.x<1420 else "East Fells"
