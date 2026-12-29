extends RefCounted
## A condition reads the field at interaction time. No village timer, reward
## counter or NPC position needs to be replayed when a saved area is entered.
static var book: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://field/local_life.json"))
static var districts := {}

static func matches(j: RefCounted, rule: Dictionary) -> bool:
    if rule.has("stops"):
        if j.area!=j.Streets.TOWN or rule.site not in j.Streets.trips: return false
        j.streets.update(j.day)
        if j.streets.poses[rule.site].stop not in rule.stops: return false
    if rule.has("hours"):
        var hour := floori(j.day.phase()*24.)
        var start: int = rule.hours[0]
        var end: int = rule.hours[1]
        if start<end:
            if hour<start or hour>=end: return false
        elif hour<start and hour>=end: return false
    if rule.has("need") and not j.has_all(rule.need): return false
    if rule.has("unless"):
        for key in rule.unless:
            if key in j.facts: return false
    if rule.has("remember") and rule.remember not in j.learning.memory: return false
    if rule.has("tracking") and j.tracking()<rule.tracking: return false
    if rule.has("fungi") and j.learning.fungi<rule.fungi: return false
    return true

static func outcome(j: RefCounted, step: Dictionary) -> Dictionary:
    if step.id not in book.outcomes: return step
    for branch in book.outcomes[step.id]:
        if matches(j,branch):
            var resolved := step.duplicate()
            if branch.has("note"): resolved.note = j.cast_text(branch.note)
            if branch.has("minutes"): resolved.minutes = branch.minutes
            if branch.has("verb"): resolved.verb = branch.verb
            if branch.has("signal"): resolved.signal_id = branch.signal
            return resolved
    return step

static func opportunities(j: RefCounted, offers: Dictionary) -> void:
    if districts.is_empty():
        for moment in book.moments:
            var region: String = j.regions[moment.site]
            if region not in districts: districts[region] = []
            districts[region].append(moment)
    if j.area not in districts: return
    # Keep quest actions and the original introduction at each site first.
    for moment in districts[j.area]:
        if moment.site in offers or moment.key in j.facts: continue
        if matches(j,moment): offers[moment.site] = moment

# Street life continues without the player. Within earshot, show a short
# cue even when a resident has a more pressing introduction or errand.
static func nearby(j: RefCounted, point: Vector2) -> String:
    var nearest := 144.*144.
    var cue := ""
    for moment in districts.get(j.area,[]):
        if not moment.has("cue"): continue
        var distance := point.distance_squared_to(j.spot(moment.site))
        if distance>=nearest or not matches(j,moment): continue
        nearest = distance
        cue = moment.cue
    return cue
