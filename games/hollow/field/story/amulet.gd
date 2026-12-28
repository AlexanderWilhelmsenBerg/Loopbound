extends RefCounted
## This page shares the existing witness log and per-save memory. A topic
## never competes with the normal quest offer at a person's feet.
static var book: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://field/story/amulet.json"))
const LESSON := "amulet_witch"
const Sense := preload("res://field/awareness.gd")
const PREFIX := "pulse_"
const FOCUS_TIME := 3

static func sense(memory: Dictionary) -> int:
    if LESSON not in memory: return 0
    if "sense_rank" in memory: return int(memory.sense_rank)
    # Older saves derived rank directly from every reading and drill.
    var n := 1+clampi(int(memory.get("focus_drills",0)),0,3)
    for site in book.readings:
        if PREFIX+site in memory: n+=1
    return mini(4,n)

static func practise(j: RefCounted) -> void:
    var m: Dictionary = j.learning.memory
    var rank := sense(m)
    if rank==0: return
    m.sense_rank=rank+j.credit("magic_sense",mini(1,4-rank))

static func eligible(j: RefCounted, site: String, rule: Dictionary) -> bool:
    return j.regions[site]==j.area and (not rule.has("need") or rule.need in j.facts) \
        and rule.get("unless","") not in j.facts and j.open_trail(j.sites[site])

static func contact(r: RefCounted) -> String:
    var j = r.journey
    if not j.bound(): return ""
    for id in book.contacts:
        if eligible(j,id,book.contacts[id]) and r.point.distance_to(j.spot(id))<52.: return id
    return ""

static func signal_site(r: RefCounted) -> String:
    var j = r.journey
    if not j.bound() or LESSON not in j.learning.memory: return ""
    var radius := 76.+sense(j.learning.memory)*42.
    var nearest := ""
    for id in book.readings:
        if not eligible(j,id,book.readings[id]): continue
        var distance: float = r.point.distance_to(j.sites[id])
        if distance<radius:
            nearest = id
            radius = distance
    return nearest

static func pages(r: RefCounted) -> Array:
    var j = r.journey
    if not j.bound(): return []
    var memory: Dictionary = j.learning.memory
    var history: String = book.returned if j.learning.loops>0 else book.worn
    if "amulet_sema" in memory: history = "The patient stone. "+history
    var entries := [{"title":"The amulet","note":history,"label":"MY NOTES"}]
    var who := contact(r)
    if who!="":
        var talk: Dictionary = book.contacts[who]
        var known: bool = "amulet_"+who in j.facts
        var words: String = talk.prompt
        if known:
            for record in j.logbook:
                if record.id=="amulet_"+who:
                    words = record.note
                    break
        entries.append({"title":talk.title,"label":"A CONVERSATION","note":words,
            "action":"" if known else who,"price":talk.price,"danger":talk.has("ending")})
    else:
        var help: String = book.help
        if LESSON in memory:
            help = "I can listen through the stone now. I can still ask about its history when I stand near someone."
            if Sense.learned(j):
                help = "With Focus I see a green diamond above the closest current I can feel. I can listen to it through the stone."
        elif "amulet_maren" in memory: help = "Maren heard two pulses. She told me to seek the woman in the clearing."
        entries.append({"title":"Seek help","note":help,"label":"A QUESTION"})
    if LESSON in memory:
        var site := signal_site(r)
        var felt := PREFIX+site in memory
        var note := "Wait for green ripples near a current, then open this page. Try the water at Cold Spring."
        if site!="":
            note = book.readings[site].note if felt else "Something answers the stone. Hold it still and listen for the beat between heartbeats."
        entries.append({"title":"Magic Sense","note":note,"label":"THE STONE AS A FOCUS",
            "action":"focus" if site!="" and not felt else "","price":FOCUS_TIME})
    if "amulet_vane" in memory: entries.append({"title":"Vane’s grasp","note":book.taken,"label":"I REMEMBER"})
    if "screening" in j.facts or "survey_seen" in memory:
        entries.append({"title":"The empty line","note":book.survey,"label":"VANE’S SURVEY"})
    var warning: String = book.removed if "amulet_remove" in memory else book.remove.prompt
    entries.append({"title":book.remove.title,"note":warning,"label":"THE CLASP",
        "action":"remove","danger":true,"price":book.remove.price})
    return entries

static func use(r: RefCounted, id: String, confirmed: bool) -> String:
    var j = r.journey
    if not j.bound() or j.day.ending!="" or r.action!="" or id=="": return ""
    var memory: Dictionary = j.learning.memory
    if id=="focus":
        var site := signal_site(r)
        var key := PREFIX+site
        if site=="" or key in memory or not j.day.spend(FOCUS_TIME): return ""
        # Snapshot the old rank before recording the new discovery.
        practise(j)
        memory[key] = true
        var reading: Dictionary = book.readings[site]
        j.witness(key,reading.title,reading.note)
        j.learning.progress("magic_sense",sense(memory))
        return reading.note
    if id!="remove" and id!=contact(r): return ""
    var choice: Dictionary = book.remove if id=="remove" else book.contacts[id]
    var key := "amulet_"+id
    if key in j.facts or (choice.has("ending") and not confirmed): return ""
    if not j.day.spend(choice.price): return ""
    if choice.has("ending"):
        memory[key] = true
        j.facts[key] = true
        j.day.wound(j.day.hp,choice.ending)
        return ""
    var repeat_lesson := id=="witch" and key in memory
    var words: String = choice.again if repeat_lesson else choice.note
    memory[key] = true
    j.witness(key,choice.title,words)
    if id=="witch" and not repeat_lesson:
        memory.sense_rank=1
        j.credit("magic_sense",1)
        j.learning.progress("magic_sense",1)
    return words
