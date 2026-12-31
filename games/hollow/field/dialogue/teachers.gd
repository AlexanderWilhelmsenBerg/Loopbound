extends RefCounted
## Read the demonstration before any lesson pays out. A teacher can see
## present technique, but only this day's work counts toward a local task.
static var book: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://field/dialogue/teachers.json"))
const PREFIX := "lesson/"

static func nearby(j: RefCounted, heel: Vector2) -> String:
    if not j.bound() or j.area not in ["village_bellhollow","witch_clearing"]: return ""
    var distance := 44.
    var choice := ""
    for who in book.people:
        # Toren already has a dedicated offer including the Focus fees.
        if who=="toren" or j.regions[who]!=j.area: continue
        var gap := heel.distance_to(j.spot(who))
        if gap<distance:
            distance = gap
            choice = PREFIX+who
    return choice

static func reaction(j: RefCounted, subject: String) -> String:
    var topic: Dictionary = book.topics[subject]
    var level := 0
    if topic.has("stages"):
        for i in topic.stages.size():
            if topic.stages[i] in j.facts: level = i+1
    else:
        var skill: String = topic.get("skill",subject)
        level = j.learning.score(skill,j.facts)
        if level==0 and topic.has("first_point") and j.learning.points(skill,j.facts)>0:
            return topic.first_point
    return topic.lines[clampi(level,0,topic.lines.size()-1)]

static func replies(j: RefCounted, site: String, step := "") -> Array:
    var who := site.trim_prefix(PREFIX)
    if who not in book.people: return []
    var topics: Array = book.people[who].topics
    if not site.begins_with(PREFIX) and who!="toren":
        if step not in book.lessons: return []
        topics = [book.lessons[step]]
    var lines := []
    for subject in topics:
        if subject in ["parry","hunting"] and subject not in j.learning.entries(j.facts): continue
        if subject=="magic_sense" and step!="amulet_witch" and j.learning.mana()==0: continue
        if subject=="glyphs" and step=="" and "glyph_foundation" not in j.facts: continue
        if subject=="watch" and step=="" and "shift" not in j.facts: continue
        lines.append([who,reaction(j,subject),book.topics[subject].title])
    return lines
