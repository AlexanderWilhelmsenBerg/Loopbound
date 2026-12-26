extends RefCounted
## The field keeps its portrait HUD, touch controls and moving clock.
## Dialogic owns the authored labels, characters, lines and substitutions.
const ORCHARD := "res://field/dialogue/Orchard.dtl"
static var exchanges := {}

static func index_orchard() -> void:
    if not exchanges.is_empty(): return
    var timeline: DialogicTimeline = load(ORCHARD)
    timeline.process()
    var key := ""
    for event in timeline.events:
        if event is DialogicLabelEvent:
            key = event.name
            assert(not exchanges.has(key), "Duplicate orchard label "+key)
            exchanges[key] = []
        elif event is DialogicTextEvent:
            assert(key!="" and event.character!=null, "Orchard lines need a label and speaker")
            exchanges[key].append(event)
        else:
            push_error("Unsupported field dialogue event: "+event.event_node_as_text)

static func lines(j: RefCounted, scene: String) -> Array:
    index_orchard()
    var key: String = j.hero+"_"+scene
    var vars = Engine.get_main_loop().root.get_node("Dialogic").VAR
    vars.set_variable("captive",j.friend)
    var result := []
    for event in exchanges[key]:
        var spoken: String = vars.parse_variables(event.get_property_translated("text"))
        result.append([event.character.display_name.to_lower(),spoken])
    return result

static func waking(j: RefCounted) -> String:
    if "sentry" not in j.learning.memory: return "wake"
    return "crows" if "baskets" in j.learning.memory else "lookout"
