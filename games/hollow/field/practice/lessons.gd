extends RefCounted
## Field knowledge and training persist in learning.memory. A paid exercise
## or a hunt in progress lives in current facts and vanishes on rewind.
static var book: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://field/practice/lessons.json"))
const MOUTH := Vector2(1750,1840)
const MARKET := Vector2(1074,2395)
const FORKS := 8
const STEP := 4
const READ := 2
const STUDY := 5
const SESSION := "field_exercise"
const HUNT := "hazel_trail"
const DIRECTIONS := ["Left","Middle","Right"]

static func trail_limit(m: Dictionary) -> int:
    return 72 if "toren_master" in m else (24 if "toren" in m else 6)

static func valid_session(j: RefCounted, action: String) -> bool:
    var f: Dictionary = j.facts
    if HUNT not in f and SESSION not in f: return true
    if not j.bound() or (HUNT in f and SESSION in f): return false
    if HUNT in f:
        var h = f[HUNT]
        return h is Dictionary and action==("fight" if h.get("phase")=="melee" else "") and j.area==j.HOLLOW and ready(j) \
            and h.get("animal") in range(book.animals.size()) and h.get("fork") in range(FORKS+1) \
            and h.get("last") in range(4) and h.get("hint") is String
    var s = f[SESSION]
    return action=="" and s is Dictionary and s.get("id") in book.courses and s.get("round") in range(3) \
        and s.get("seed") is int and s.get("hits") in range(s.round+1)

static func trail_xp(m: Dictionary) -> int:
    return int(m.get("trail_xp",0))

static func trail_ranks(m: Dictionary) -> int:
    return clampi(floori(trail_xp(m)/9.),0,8)

static func add_trail(j: RefCounted, amount: int) -> int:
    var m: Dictionary = j.learning.memory
    var old := trail_xp(m)
    m.trail_xp = old+j.credit("tracking",mini(amount,trail_limit(m)-old))
    return int(m.trail_xp)-old

static func read_cart(j: RefCounted, id: String) -> void:
    var m: Dictionary = j.learning.memory
    if j.tracking()==0: return
    var key := "trail_"+id
    var earned := int(m.get(key,0))
    var gain := add_trail(j,2-earned)
    m[key] = earned+gain
    if gain>0: j.learning.report("Tracking   +%d trail marks"%gain)

static func ready(j: RefCounted) -> bool:
    var m: Dictionary = j.learning.memory
    return j.bound() and "toren" in m and j.tracking()>=2 and wins(m,"tracking")>0

static func talk(j: RefCounted) -> String:
    var m: Dictionary = j.learning.memory
    var key := "toren"
    var reply: String = book.toren.intro
    if "toren" in m:
        reply = book.toren.ready if ready(j) else book.toren.locked
        if "quarry_seen" in m and "toren_master" not in m:
            key = "toren_master"
            reply = book.toren["return"]
        else: return reply
    if not j.day.spend(STUDY): return ""
    m[key] = true
    j.witness(key,"Toren’s lesson",reply)
    j.learning.report("Focus improved" if key=="toren_master" else "Focus learned")
    return reply

static func parry_limit(m: Dictionary) -> int:
    if "slash" in m: return 24
    return 16 if "show_form" in m else 6

static func parry(m: Dictionary) -> int:
    return clampi(int(m.get("parry",0)),0,parry_limit(m))

static func chance(points: int) -> float:
    if points<=6: return .125*maxi(0,points)/6.
    return lerpf(.125,.49,clampf((points-6)/18.,0.,1.))

static func veteran(m: Dictionary) -> bool:
    return "won_sentry" in m or "won_boar" in m or "won_fox" in m or "won_bandit" in m

static func quiet_limit(m: Dictionary) -> int:
    return 12 if "quiet_steps" in m else 4

static func quiet(m: Dictionary) -> int:
    return clampi(int(m.get("sneaking",0)),0,quiet_limit(m))

static func teach_steps(j: RefCounted, amount: int) -> void:
    var m: Dictionary = j.learning.memory
    m.sneaking = quiet(m)+j.credit("sneaking",mini(amount,quiet_limit(m)-quiet(m)))

static func teach_parry(j: RefCounted) -> void:
    var m: Dictionary = j.learning.memory
    if parry(m)<parry_limit(m): m.parry = parry(m)+j.credit("parry",1)

static func wins(m: Dictionary, id: String) -> int:
    return int(m.get("passed_"+id,0))

static func eligible(j: RefCounted, id: String) -> bool:
    if id not in book.courses or not j.bound() or j.day.ending!="": return false
    if id=="parry": return veteran(j.learning.memory)
    if id=="mana_control": return j.learning.mana()>0 and j.learning.score(id,j.facts)>0
    return id in j.learning.entries(j.facts)

static func at_limit(j: RefCounted, id: String) -> bool:
    if j.practice_left(id)==0: return true
    var l = j.learning
    var m: Dictionary = l.memory
    match id:
        "sword": return j.blade_remaining()==0
        "tracking": return trail_xp(m)>=trail_limit(m)
        "parry": return parry(m)>=parry_limit(m)
        "sneaking": return quiet(m)>=quiet_limit(m)
        "magic_sense","mana_control": return l.score(id,j.facts)>=l.limit(id)
    return true

static func advice(j: RefCounted, id: String) -> String:
    var m: Dictionary = j.learning.memory
    if j.learning.score(id,j.facts)>=j.learning.limit(id): return "I’ve mastered this lesson."
    if j.practice_left(id)==0: return "I can improve this skill again next loop."
    match id:
        "mana_control": return "The wheel and this exercise share one rank per loop."
        "magic_sense": return "Listen here or study a new current. One rank per loop."
        "sneaking":
            if "quiet_steps" not in m: return "Ask Serah about footwork at Bellhollow’s watch yard."
            if "toren" in m: return "Focus reveals sight lines. Keep your steps outside earshot."
            return "Crouch for quieter steps. The watch can still see you."
        "sword":
            if j.learning.sword>=8 and "slash" not in m: return "Learn Power Slash from Serah to train past eight marks."
            return "One mark per lesson or hit. %d left this loop."%j.blade_remaining()
        "tracking":
            if "toren" not in m: return "Find Toren at Bellhollow’s market board."
            if "toren_master" not in m and "quarry_seen" in m: return "Return to Toren for the advanced lesson."
            if ready(j): return "Nine trail marks give a rank. Every two ranks shorten Focus rest."
            return "Pass this drill to open the hazel trail." if j.tracking()>=2 else "Read the camp and spring prints and pass this drill."
        "parry":
            if "show_form" not in m: return "Show Serah your form to pass Intermediate."
            if "slash" not in m: return "Finish Serah’s course to unlock Grandmaster."
            return "You can only parry a foe you have beaten."
        _: return "The witch taught you to listen. Try a new current."

static func minutes(j: RefCounted, id: String) -> int:
    # Repeating the exercise is slow until the first two earned marks.
    var rank: int = j.learning.score(id,j.facts)
    return ceili(book.courses[id].fee*(1.+.5*maxi(0,2-rank)))

static func begin(j: RefCounted, id: String, auto_run: bool) -> bool:
    if not eligible(j,id) or SESSION in j.facts or HUNT in j.facts: return false
    var m: Dictionary = j.learning.memory
    if auto_run and (wins(m,id)<2 or at_limit(j,id)): return false
    if not j.day.spend(minutes(j,id)): return false
    j.facts[SESSION] = {"id":id,"round":0,"hits":0,"seed":randi_range(0,10000)}
    return true

static func finish(j: RefCounted, auto_run := false) -> String:
    var state: Dictionary = j.facts.get(SESSION,{})
    if state.is_empty() or j.day.ending!="": return ""
    var l = j.learning
    var m: Dictionary = l.memory
    var id: String = state.id
    if auto_run and wins(m,id)<2: return ""
    if not auto_run and state.round!=3: return ""
    j.facts.erase(SESSION)
    if not auto_run and state.hits<2: return "Try again. Two of three earns a lesson."
    var first := wins(m,id)==1
    m["passed_"+id] = mini(2,wins(m,id)+1)
    var message := ""
    if not at_limit(j,id):
        match id:
            "sword":
                l.drills+=1
                j.train_blade()
                message = "Swordsmanship   %d / 12"%l.sword
            "tracking":
                add_trail(j,2)
                message = "Tracking   %d / %d trail marks"%[trail_xp(m),trail_limit(m)]
            "magic_sense":
                l.Amulet.practise(j)
                message = "Magic Sense   %d / 4"%l.score(id,j.facts)
            "mana_control":
                l.study_circuit(j)
                message = "Mana Control   %d / 4   ·   %d MP"%[l.score(id,j.facts),l.mana()]
            "parry":
                teach_parry(j)
                message = "Parry   %.2f%% against known foes"%(chance(parry(m))*100.)
            "sneaking":
                teach_steps(j,2)
                message = "Sneaking   %d / %d"%[quiet(m),quiet_limit(m)]
    else: message = "Practice limit reached."
    return message+("   ·   Auto unlocked" if first else "")

static func begin_hunt(j: RefCounted, animal: int) -> bool:
    if animal<0 or animal>=book.animals.size() or not ready(j) or j.area!=j.HOLLOW: return false
    if "hunted_"+book.animals[animal].id in j.facts: return false
    if HUNT in j.facts or SESSION in j.facts or j.day.ending!="": return false
    j.facts[HUNT] = {"animal":animal,"fork":0,"hint":"","last":0}
    return true

static func track_key(state: Dictionary) -> String:
    return "hazel_%s_%d"%[book.animals[state.animal].id,state.fork]

static func read_tracks(j: RefCounted) -> String:
    var s: Dictionary = j.facts.get(HUNT,{})
    if s.is_empty() or s.fork>=FORKS or j.day.ending!="": return ""
    if s.hint!="": return s.hint
    if not j.day.spend(READ): return ""
    var m: Dictionary = j.learning.memory
    var key := track_key(s)
    var correct: int = book.animals[s.animal].path[s.fork]
    var skill: int = trail_xp(m)+3*(j.tracking()-2)
    if key in m:
        s.hint = "Remembered   ·   "+DIRECTIONS[correct]
    elif skill>=7+s.fork*3:
        s.hint = "Fresh tracks   ·   "+DIRECTIONS[correct]
    else:
        # An uncertain sign may be an older crossing. Once ruled out it
        # cannot mislead the same hunter twice at this particular fork.
        var guess: int = (correct+((s.fork*2+s.animal+1)%3))%3
        if key+"_"+str(guess) in m: guess = correct
        s.hint = "Faint tracks   ·   Maybe "+DIRECTIONS[guess].to_lower()+"?"
    return s.hint

static func choose_path(j: RefCounted, direction: int) -> String:
    var s: Dictionary = j.facts.get(HUNT,{})
    if s.is_empty() or s.fork>=FORKS or direction not in [0,1,2] or not j.day.spend(STEP): return ""
    var m: Dictionary = j.learning.memory
    var right: bool = direction==book.animals[s.animal].path[s.fork]
    var key := track_key(s)
    if not right: key+="_"+str(direction)
    # Presence remembers the exit. Its value is how much it has taught.
    # A discovery at the cap can still teach its remainder after Toren.
    var earned := int(m.get(key,0))
    s.last = add_trail(j,maxi(0,(3 if right else 1)-earned))
    m[key] = earned+s.last
    if not right:
        j.facts.erase(HUNT)
        return "The tracks double back to the Hollow.   +%d Tracking"%s.last
    s.fork+=1
    s.hint = ""
    if s.fork==FORKS:
        var animal: Dictionary = book.animals[s.animal]
        m.quarry_seen = true
        m["seen_"+animal.id] = true
        j.witness("sighting_"+animal.id,"Hazel Glade  ·  "+animal.name,animal.note)
    return ""
