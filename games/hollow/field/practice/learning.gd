extends RefCounted
## One instance per play session. No inventory, current HP, clock or quest
## completion lives here. Re-reading a sign cannot teach it twice.
const NAMES := {"sword":"Swordsmanship","tracking":"Tracking","fungi":"Mycology"}
const LIMITS := {"sword":12,"tracking":4,"fungi":4}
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
    if sword>0 or knows("pack",facts) or "show_form" in memory: result.append("sword")
    if tracking(facts)>0: result.append("tracking")
    if fungi>0: result.append("fungi")
    return result

func report(line: String) -> void:
    change = line
    notice = 3.2

func score(id: String, facts: Dictionary) -> int:
    if id=="tracking": return tracking(facts)
    if id=="fungi": return fungi
    return sword

func add_sword(amount: int) -> bool:
    var next := mini(12 if "slash" in memory else 8,sword+amount)
    if next<=sword: return false
    sword = next
    report("Swordsmanship   %d / 12"%sword)
    return true

func examine(id: String) -> void:
    if id in memory: return
    memory[id] = true
    if fungi<4:
        fungi+=1
        report("Mycology   %d / 4"%fungi)

func witness(id: String, facts: Dictionary) -> void:
    if id in memory: return
    if id in CAPS:
        examine(id)
    elif id in SIGNS:
        var before := tracking(facts)
        memory[id] = true
        if tracking(facts)>before: report("Tracking   %d / 4"%tracking(facts))
    elif id in WOODS or id in ["show_form","shift","slash"]:
        memory[id] = true
        if id=="shift": add_sword(4)
        if id=="slash": report("Power Slash learned")

func blade_tier() -> int:
    return 2 if sword>=8 else (1 if sword>=4 else 0)

func rank(id: String, facts: Dictionary) -> String:
    if score(id,facts)>=LIMITS[id]: return "Intermediate"
    if score(id,facts)*2>=LIMITS[id]: return "Practised"
    return "Beginner"
