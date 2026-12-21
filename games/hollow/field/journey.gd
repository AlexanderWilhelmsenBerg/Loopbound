extends RefCounted
## Quest objectives are projections of witnessed actions. Completing a later
## step early (such as filling the flasks) never introduces a new quest.
const HOLLOW := "amulet_hollow"
const MAP_SIZE := Vector2(1080,720)
static var areas: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://field/areas.json"))
static var quests: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://field/quests.json"))

var area := HOLLOW
var visited: Array[String] = []
var facts := {}
var tracked := "orchard"
var logbook: Array[Dictionary] = []
var sites := {}
var regions := {}
var paths: Array[Vector4] = []
var radii: Array[float] = []

func _init() -> void:
    for key in areas:
        for site in areas[key].sites:
            sites[site] = location(key,areas[key].sites[site])
            regions[site] = key

static func location(key: String, pos: Array) -> Vector2:
    return Vector2(pos[0],pos[1]) * (1 if key==HOLLOW else 3)

func enter(key: String) -> Vector2:
    area = key
    if not key in visited:
        visited.append(key)
    paths.clear()
    radii.clear()
    for road in areas[key].roads:
        for i in range(1,road.size()-2,2):
            paths.append(Vector4(road[i],road[i+1],road[i+2],road[i+3])*3)
            radii.append(road[0]*3.0)
    return location(key,areas[key].spawn)

func on_path(p: Vector2) -> bool:
    # Widths already include the heel margin. Constrain the feet, leaving
    # room for the rest of the sprite to extend over a bank or foliage.
    for i in paths.size():
        var line := paths[i]
        var foot := Geometry2D.get_closest_point_to_segment(p,Vector2(line.x,line.y),Vector2(line.z,line.w))
        if foot.distance_squared_to(p)<=radii[i]*radii[i]:
            return true
    return false

func has_all(ids: Array) -> bool:
    for id in ids:
        if not facts.has(id):
            return false
    return true

func current(id: String) -> Dictionary:
    for step in quests[id].steps:
        if not facts.has(step.id):
            return step
    return {}

func available(id: String) -> bool:
    return has_all(quests[id].get("requires",[]))

func known(id: String) -> bool:
    if not available(id):
        return false
    return id in ["orchard","rescue","traveler","hollow_glyph_words"] or quests[id].steps[0].id in facts

func entries() -> Array[String]:
    var active: Array[String] = []
    var done: Array[String] = []
    for id in quests:
        if known(id):
            if current(id).is_empty():
                done.append(id)
            else:
                active.append(id)
    active.append_array(done)
    return active

func following() -> String:
    if known(tracked) and not current(tracked).is_empty():
        return tracked
    for id in entries():
        if not current(id).is_empty():
            return id
    return ""

func target() -> Dictionary:
    var id := following()
    return current(id) if id!="" else {}

func instruction(step: Dictionary) -> String:
    if step.is_empty():
        return "Explore the roads you have found."
    if not has_all(step.get("needs",[])):
        return step.blocked
    return step.goal

func aim_area(step: Dictionary) -> String:
    return regions[step.site] if not step.is_empty() else area

func offers() -> Dictionary:
    var result := {}
    if visited.is_empty():
        return result
    for id in quests:
        if not available(id):
            continue
        var step := current(id)
        if step.is_empty() or aim_area(step)!=area:
            continue
        # First meetings have to be discovered in person. A prerequisite
        # can bring a second speaker to the same desk as a later objective.
        if result.has(step.site):
            var ready := has_all(step.get("needs",[]))
            var previous_ready := has_all(result[step.site].get("needs",[]))
            if (previous_ready and not ready) or (previous_ready==ready and id!=following()):
                continue
        result[step.site] = step
    return result

func witness(id: String, heading: String, note: String) -> void:
    if not facts.has(id):
        logbook.push_front({"id":id,"title":heading,"note":note,"place":areas[area].name})
    facts[id] = true

func complete(step: Dictionary) -> void:
    witness(step.id,step.verb,step.note)
    for id in quests:
        if quests[id].steps[0].id==step.id and not current(id).is_empty():
            tracked = id
    if step.id=="raid":
        tracked = "rescue"
    elif step.id=="glyph_foundation":
        tracked = "hollow_glyph_words"
    elif step.id=="release" and current("rescue").get("id")=="counterstroke":
        tracked = "rescue"
