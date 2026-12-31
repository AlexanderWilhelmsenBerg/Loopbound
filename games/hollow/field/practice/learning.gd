extends RefCounted
## One instance per play session. No inventory, current HP, clock or quest
## completion lives here. Re-reading a sign cannot teach it twice.
# Only immutable definitions are shared. All earned progress is per save.
static var definitions := {}
const Amulet := preload("res://field/story/amulet.gd")
const Lessons := preload("res://field/practice/lessons.gd")
const Hunt := preload("res://field/practice/hunt.gd")
const SIGNS := ["old_stile","pack","spring","watch","hoof"]
const WOODS := ["reed_gap","chalk_gap","thorns"]
const CAPS := ["birch","test_cap","inkcap"]
var loops := 0
var memory := {}
var sword := 0
var fungi := 0
var drills := 0
var change := ""
var notice := 0.0

func skill(id: String) -> Resource:
    if definitions.is_empty():
        var db = Engine.get_main_loop().root.get_node("Pandora")
        for entry in db.get_all_entities(db.get_category(PandoraCategories.SKILLS)):
            var key: String = entry.get_string("key")
            assert(not key.is_empty() and not definitions.has(key),"Duplicate or missing skill key")
            definitions[key] = entry
    return definitions[id]

func limit(id: String) -> int:
    return skill(id).get_integer("limit")

# Preserve the authored milestones and old save counters. A point is one
# hundredth of the whole skill, even before a master lifts a practice cap.
func threshold(id: String, milestone: int) -> int:
    return floori(100. * milestone / limit(id))

func points(id: String, facts: Dictionary) -> int:
    var value := threshold(id,score(id,facts))
    if id=="tracking":
        var marks := tracking(facts)*9+Lessons.trail_xp(memory)
        value = floori(100. * marks / (limit(id)*9))
    if id=="sword": value+=int(memory.get("blade_progress",0))
    return clampi(value,0,100)

func summary(id: String, facts: Dictionary) -> String:
    return "%s   %d / 100"%[skill(id).get_entity_name(),points(id,facts)]

func progress(id: String, facts: Dictionary) -> void:
    report(summary(id,facts))

func familiarity() -> int:
    return int(memory.get("sentry_familiarity",0))

func remember_sentry() -> void:
    memory.sentry_familiarity = mini(100,familiarity()+10)

func gate_form() -> int:
    # Knowing this particular spear lets a novice anticipate the opening.
    # A trained fighter can combine anticipation and general technique.
    var reads := floori(familiarity()/10.)
    return maxi(sword,reads)+floori(mini(sword,reads)*.5)

func blade_cap() -> int:
    return limit("sword") if "slash" in memory else 8

func study_blade(contact: bool) -> void:
    var cap := threshold("sword",blade_cap())
    var value := points("sword",{})
    var step := threshold("sword",sword+1)-threshold("sword",sword)
    value = mini(cap,value+(1 if contact else step))
    while value>=threshold("sword",sword+1): sword+=1
    memory.blade_progress = value-threshold("sword",sword)

func valid_progress() -> bool:
    var known = memory.get("sentry_familiarity",0)
    var rest = memory.get("blade_progress",0)
    if known is not int or known<0 or known>100 or rest is not int or rest<0: return false
    if rest==0: return true
    return sword<blade_cap() and rest<threshold("sword",sword+1)-threshold("sword",sword)

func knows(id: String, facts: Dictionary) -> bool:
    return id in memory or id in facts

func hollow_prints(facts: Dictionary) -> int:
    return int(knows("pack",facts))+int(knows("spring",facts))

func tracking(facts: Dictionary) -> int:
    var prints := hollow_prints(facts)
    # The orchard teaches the first rank. The Hollow still requires both
    # local prints, even if the player learned to read tracks on the chase.
    if prints==0: return int(knows("old_stile",facts))
    if prints<2 or not knows("watch",facts): return prints
    return 3+int(knows("hoof",facts) and knows("reed_gap",facts))

func entries(facts: Dictionary) -> Array:
    var result := []
    if points("sword",facts)>0 or familiarity()>0 or knows("pack",facts) or "show_form" in memory: result.append("sword")
    if tracking(facts)>0: result.append("tracking")
    if knows("patrol",facts) or knows("quiet_steps",facts) or Lessons.quiet(memory)>0: result.append("sneaking")
    if fungi>0: result.append("fungi")
    if Amulet.sense(memory)>0:
        result.append("magic_sense")
        result.append("mana_control")
    if Lessons.veteran(memory): result.append("parry")
    if "quarry_seen" in memory or "found_bow" in memory: result.append("hunting")
    return result

func report(line: String) -> void:
    change = line
    notice = 3.2

func score(id: String, facts: Dictionary) -> int:
    if id=="tracking": return tracking(facts)+Lessons.trail_ranks(memory)
    if id=="sneaking": return Lessons.quiet(memory)
    if id=="fungi": return fungi
    if id=="magic_sense": return Amulet.sense(memory)
    if id=="mana_control": return int(memory.get("mana_control",0))
    if id=="parry": return Lessons.parry(memory)
    if id=="hunting": return Hunt.mark(memory)
    return sword

func mana() -> int:
    if Amulet.sense(memory)==0: return 0
    # The first borrowed spark is all the stone can supply without training.
    var control := int(memory.get("mana_control",0))
    return 1 if control==0 else 2+2*control

func study_circuit(j: RefCounted) -> void:
    var rank := int(memory.get("mana_control",0))
    if rank>=limit("mana_control") or j.credit("mana_control",1)==0: return
    memory.mana_control = rank+1
    if mana()>0: progress("mana_control",j.facts)

func examine(id: String, j: RefCounted) -> void:
    # A specimen seen after the limit can still teach on a later visit.
    if id in memory or fungi>=limit("fungi") or j.credit("fungi",1)==0: return
    memory[id] = true
    fungi+=1
    progress("fungi",j.facts)

func witness(id: String, j: RefCounted) -> void:
    var facts: Dictionary = j.facts
    if id in memory: return
    if id in CAPS:
        examine(id,j)
    elif id in SIGNS:
        var before := tracking(facts)
        memory[id] = true
        if tracking(facts)>before: progress("tracking",facts)
    elif id in WOODS or id in ["show_form","shift","slash","patrol","quiet_steps"]:
        memory[id] = true
        if id=="quiet_steps":
            Lessons.teach_steps(j,1)
            progress("sneaking",facts)
        if id=="slash": report("Power Slash learned")

func blade_tier(at_gate := false) -> int:
    var form := gate_form() if at_gate else sword
    return 2 if form>=8 else (1 if form>=4 else 0)

func rank(id: String, facts: Dictionary) -> String:
    if points(id,facts)==0: return "Untrained"
    if id=="parry":
        var points := Lessons.parry(memory)
        if points>=24: return "Grandmaster"
        if points>=16: return "Master"
        if points>=6: return "Intermediate"
        return "Beginner"
    if score(id,facts)>=limit(id): return "Intermediate"
    if score(id,facts)>=skill(id).get_integer("practised"): return "Practised"
    return "Beginner"
