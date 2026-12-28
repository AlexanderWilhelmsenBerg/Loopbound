extends RefCounted
## Regional ground uses the same field clock, protagonist and quest book.
const ID := "alder_vale"
const SCALE := 4
const RELIEF := "res://field/places/alder_vale-relief.png"
const ART := "res://field/places/alder_vale.png"
const MASK := "res://field/places/alder_vale-ground.png"
static var plan: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://field/vale.json"))
# Only the current objective can grant an arrival. The road to the tower
# must actually be found inside the camp and the inner lock has no bypass.
const EXPEDITIONS := ["town","infiltrate","tower","scroll_life_visit","scroll_evocation_visit",
    "scroll_manaControl_visit","scroll_magitek_visit","scroll_transmutation_visit","scroll_manaFusion_visit"]
const HIDDEN := {"bandit_camp":"quiet_steps","wizard_tower_outer":"delivery_trail",
    "charcoal_ring":"scroll_manaFusion_lead","witch_clearing":"scroll_life_lead"}

static func at(pos: Array) -> Vector2:
    return Vector2(pos[0],pos[1])*SCALE

static func gate(area: String) -> Vector2:
    return at(plan.gates.get(area,plan.gates.forest_path))

static func visible(j: RefCounted, area: String) -> bool:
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
    for key in plan.gossip:
        if key not in j.facts: result[key] = plan.gossip[key]
    return result

static func district(p: Vector2) -> String:
    var a := p/SCALE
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
