extends SceneTree
## Exercise the field's actual selector, HUD queue, clock and memory boundary.
const Preview := preload("res://field/practice_preview.gd")
const Route := Preview.Route
const Teachers := Route.Teachers
var field := Preview.Field.instantiate()
var route: Route = field.route
var checks := 0
var errors := 0

func _initialize() -> void:
    run.call_deferred()

func check(ok: bool, label: String) -> void:
    checks += 1
    if ok: return
    errors += 1
    push_error(label)

func set_skill(j: RefCounted, skill: String, level: int) -> void:
    var m: Dictionary = j.learning.memory
    match skill:
        "sword": j.learning.sword = level
        "fungi": j.learning.fungi = level
        "tracking":
            if level>0: m.pack = true
            if level>1: m.spring = true
            if level>2: m.watch = true
            if level>3: m.merge({"hoof":true,"reed_gap":true})
            m.trail_xp = maxi(0,level-4)*9
        "magic_sense":
            if level>0: m.amulet_witch = true
            m.sense_rank = level
        _: m[skill] = level

func coverage(role: int) -> void:
    var j := Route.Journey.new(role)
    j.learning.memory.merge({"slash":true,"quiet_steps":true,"won_boar":true,"quarry_seen":true,"toren_master":true})
    var corpus := {}
    for who in Teachers.book.people:
        var subjects: Array = Teachers.book.people[who].topics
        for subject in subjects:
            var topic: Dictionary = Teachers.book.topics[subject]
            var skill: String = topic.get("skill",subject)
            var limit: int = topic.stages.size() if topic.has("stages") else j.learning.limit(skill)
            check(topic.lines.size()==limit+1,"Full milestone range "+subject)
            if topic.has("first_point"):
                var fractional := Route.Journey.new(role)
                if skill=="tracking": fractional.learning.memory.trail_xp=2
                else: fractional.learning.memory.blade_progress=1
                check(Teachers.reaction(fractional,subject)==topic.first_point,"First partial mark "+subject)
            for n in limit+1:
                if topic.has("stages"):
                    if n>0: j.facts[topic.stages[n-1]]=true
                else: set_skill(j,skill,n)
                var response := Teachers.reaction(j,subject)
                check(response!="" and response==topic.lines[n] and response not in corpus,"Unique reaction %s %s"%[subject,n])
                corpus[response] = true
                var width := 331 if who in field.hud.FACES else 411
                var extent: Vector2 = field.hud.PROSE.get_multiline_string_size(response,HORIZONTAL_ALIGNMENT_LEFT,width,14)
                check(extent.y<=58.,"Fits the dialogue panel "+response)
    for step in Teachers.book.lessons:
        var site := "witch" if step=="amulet_witch" else ""
        for quest in j.quests.values():
            for item in quest.steps:
                if item.id==step: site=item.site
        check(site in Teachers.book.people and Teachers.book.lessons[step] in Teachers.book.people[site].topics,"Real speaker at "+step)

func in_field(role: int) -> void:
    route.journey = Route.Journey.new(role)
    field.end_loop()
    Preview.Gate.prepare(field,false)
    var j := route.journey
    check(j.friend in j.quests.rescue.steps.filter(func(s): return s.id=="orders")[0].note,"Cast the pursuit for "+j.hero)
    var hud = field.hud
    var m := j.learning.memory
    for beat in j.quests.rescue.steps:
        if beat.id=="quiet_steps": break
        j.facts[beat.id] = true
    route.travel("village_bellhollow")
    route.arrive(j.spot("serah"),0)
    var cost := route.price("serah")
    var start := j.day.minutes
    field.interact()
    check("quiet_steps" in m and m.sneaking==1 and j.day.minutes==start+cost,"Serah charges and teaches once")
    check(hud.speaker=="serah" and hud.message==Teachers.book.topics.sneaking.lines[0],"Serah sees the pre-lesson stance")
    var tap := InputEventScreenTouch.new()
    tap.pressed = true
    tap.position = field.get_viewport_rect().size-Vector2(48,50)
    field._unhandled_input(tap)
    check("Test the ground" in hud.message and "show_form" not in j.facts,"Advance without buying the next lesson")
    j.learning.sword = 8
    route.arrive(j.spot("serah"),0)
    field.interact()
    check("show_form" in j.facts and hud.message==Teachers.book.topics.sword.lines[8],"React to the demonstrated guard")
    hud.next_reply()
    route.arrive(j.spot("serah"),0)
    var log_size := j.logbook.size()
    start = j.day.minutes
    check(route.near()=="lesson/serah" and route.price(route.near())==0,"Free review between lessons")
    field.interact()
    check(hud.replies.size()==1 and j.day.minutes==start and j.logbook.size()==log_size,"Only known disciplines, no awards")
    hud.next_reply()
    m.won_boar = true
    m.parry = 16
    field.interact()
    check(hud.replies.size()==2 and hud.replies.back()[1]==Teachers.book.topics.parry.lines[16],"Serah notices a master parry")
    route.arrive(j.spot("toren"),0)
    start = j.day.minutes
    field.interact()
    check("toren" in m and hud.speaker=="toren" and j.day.minutes==start+Route.Lessons.STUDY,"Toren's first lesson")
    check(hud.replies.size()==1 and hud.replies[0][1]==Route.Lessons.book.toren.intro,"Keep the Focus instructions and hide Hunting")
    hud.next_reply()
    m.quarry_seen = true
    m.hunting = 5
    route.arrive(j.spot("toren"),0)
    field.interact()
    check("toren_master" in m and hud.replies.size()==2 and hud.replies[0][1]==Teachers.book.topics.hunting.lines[5],"Toren recognises the stalk")
    hud.next_reply()
    hud.next_reply()
    start = j.day.minutes
    route.arrive(j.spot("toren"),0)
    field.interact()
    check(j.day.minutes==start and route.price("toren")==0,"No repeat Focus charge")
    for beat in j.quests.rescue.steps:
        if beat.id=="counterstroke": break
        j.facts[beat.id] = true
    for beat in j.quests.sema.steps: j.facts[beat.id] = true
    route.arrive(j.spot("sema"),0)
    start = j.day.minutes
    field.interact()
    check(hud.message==j.current("rescue").blocked and hud.replies.is_empty() and j.day.minutes==start,"Keep blocked quest guidance")
    j.facts.release=true
    field.interact()
    check(hud.message==Teachers.book.topics.glyphs.lines[2] and "counterstroke" in j.facts,"Sema reacts to the actual rubbing")
    route.travel("witch_clearing")
    route.arrive(j.spot("witch"),0)
    check(Teachers.replies(j,"lesson/witch").size()==1,"Do not reveal Magic Sense early")
    hud.toggle_journal()
    start = j.day.minutes
    field.use_amulet("witch",false)
    check(hud.speaker=="witch" and hud.message==Teachers.book.topics.magic_sense.lines[0] and j.learning.mana()==1,"First amulet lesson")
    check(j.day.minutes==start+Route.Amulet.book.contacts.witch.price and hud.replies.size()==1,"Retain the full explanation and fee")
    m.sense_rank=4
    j.facts.dressing=true
    route.rewind()
    var fresh := route.journey
    check(fresh.learning.mana()==1 and Teachers.reaction(fresh,"magic_sense")==Teachers.book.topics.magic_sense.lines[4],"Technique survives a reset")
    check(Teachers.reaction(fresh,"dressing")==Teachers.book.topics.dressing.lines[0],"Maren does not remember the dressing")
    fresh.learning.memory.erase("sense_rank")
    fresh.learning.memory.focus_drills = 2
    check(Teachers.reaction(fresh,"magic_sense")==Teachers.book.topics.magic_sense.lines[3],"Old saves with derived Sense")
    fresh.day.minutes = fresh.day.LIMIT-1.
    fresh.learning.memory.erase("toren_master")
    route.travel("village_bellhollow")
    route.arrive(fresh.spot("toren"),0)
    hud.replies.clear()
    field.interact()
    check(fresh.day.ending!="" and hud.replies.is_empty() and "toren_master" not in fresh.learning.memory,"No lesson if time runs out")

func free_talks(role: int) -> void:
    var r := Route.new()
    r.journey = Route.Journey.new(role)
    var j := r.journey
    for quest in j.quests.values():
        for item in quest.steps: j.facts[item.id] = true
    j.learning.memory.merge({"toren":true,"toren_master":true,"won_boar":true,"quarry_seen":true})
    for who in Teachers.book.people:
        r.travel(j.regions[who])
        r.arrive(j.spot(who),0)
        var site := r.near()
        check(site==("toren" if who=="toren" else "lesson/"+who),"Reach "+who+" at their current scheduled spot, got "+site)
        if site.is_empty(): continue
        var before := j.day.minutes
        check(r.price(site)==0 and "Talk to" in r.verb(site) and not r.interact().is_empty() and j.day.minutes==before,"Free review with "+who)

func run() -> void:
    root.add_child(field)
    field.set_process(false)
    for role in 2:
        coverage(role)
        in_field(role)
        free_talks(role)
    field.free()
    print("Teacher checks: ",checks,", failures: ",errors)
    quit(1 if errors else 0)
