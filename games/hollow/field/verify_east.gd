extends SceneTree
## Exercise the real field entry, modal map, lesson, hearing and autosave paths.
const Field := preload("res://field/hollow.gd")
const City := preload("res://field/east/city.gd")
const Trip := City.Trip
var prefix := "user://aether-test-%d-%d"%[OS.get_process_id(),Time.get_ticks_usec()]
var failed := 0
var checks := 0
var game: Field

func _initialize() -> void:
    run.call_deferred()

func check(ok: bool,reason: String) -> void:
    checks+=1
    if not ok:
        failed+=1
        push_error(reason)

func start(role: int) -> void:
    if is_instance_valid(game): game.free()
    game=Field.new()
    root.add_child(game)
    game.set_process(false)
    game.playing=true
    game.hud.touch=true
    game.route.journey=Trip.Journey.new(role)
    var j := game.route.journey
    j.restore_binding(Trip.Journey.new(role))
    game.route.travel("wizard_tower_inner")
    game.route.arrive(j.spot("vane")+Vector2.DOWN*14,0)
    game.refresh()
    check(game.route.near()!=Trip.ENTRY,"Road locked before rescue")
    j.facts.rescued=true
    check(game.route.near()==Trip.ENTRY,"Road available after rescue")
    game.interact()
    check(game.city.visible and not game.hud.visible and j.day.minutes==Trip.PRICE,"Cross the ridge")
    tap(Vector2(282,318))

func tap(p: Vector2) -> void:
    var event := InputEventScreenTouch.new()
    event.position=p
    event.pressed=true
    game._unhandled_input(event)
    event.pressed=false
    game._unhandled_input(event)

func walk(key: Variant) -> bool:
    var c := game.city
    var trip := c.trip
    var where := str(trip.ward)+" from "+str(trip.at)+" to "+str(key)
    c.guide(key)
    for i in 1600:
        if c.trail.is_empty(): break
        c.tick(.035)
    var ok: bool=is_same(trip.near(),key) and trip.clear(trip.at)
    check(ok,"Walk "+where+" stopped at "+str(trip.at))
    return ok

func paths() -> void:
    var town := game.city
    var trip := town.trip
    var crossed := 0
    tap(town.map_button().get_center())
    check(town.plan,"Open ward guide by touch")
    tap(town.map_cell(4).get_center())
    check(not town.plan and not town.trail.is_empty(),"Tap adjacent ward to walk")
    for id in 9:
        trip.arrive(id,Vector2.ZERO,0)
        town.gather()
        check(trip.clear(trip.at),"Valid central approach "+str(id))
        if walk("local"):
            town.act()
            check(trip.paper.get("body")==Trip.witnesses[id].line,"Local history "+str(id))
            town.act()
        var signs := trip.points.keys()
        for k in signs:
            if k is not int and k!="return": continue
            trip.arrive(id,Vector2.ZERO,0)
            town.gather()
            check(trip.clear(trip.points[k]),"Blocked sign "+str([id,k]))
            if not walk("master") or not walk("field") or not walk(k): continue
            if k is String: continue
            var start_time := trip.j.day.minutes
            town.act()
            check(trip.ward==k and trip.clear(trip.at),"Valid arrival "+str([id,k]))
            check(trip.j.day.minutes==start_time+Trip.CROSSING,"Street crossing fee")
            if not walk("master") or not walk(id): continue
            town.act()
            check(trip.ward==id and trip.clear(trip.at),"Return "+str([k,id]))
            crossed+=1
    check(crossed==24,"All 24 directed exits, counted "+str(crossed))
    # Include the first crossing and a real touch interaction.
    trip.arrive(3,Vector2(231,501),2)
    town.gather()
    tap(town.map_button().get_center())
    tap(town.direct(1).get_center())
    for n in 90: town.tick(.05)
    tap(town.get_viewport_rect().size-Vector2(57,60))
    check(trip.seen() and trip.paper.get("who")=="Grain manifest","Reach the manifest from customs")
    town.act()

func district(id: int) -> void:
    game.city.trip.arrive(id,Vector2.ZERO,0)
    game.city.gather()

func vote(choice: int) -> void:
    var c := game.city
    var trip := c.trip
    district(4)
    if not walk("master"): return
    c.act()
    check(trip.paper.get("choices",[]).is_empty(),"No motion without evidence")
    c.act()
    for where in [3,6,7,4]:
        district(where)
        if not walk("field"): return
        c.act()
        check(trip.seen(),"Record evidence "+str(where))
        c.act()
    if not walk("master"): return
    c.act()
    check(trip.paper.get("action")=="vote","Both claims before the hearing")
    var start_time := trip.j.day.minutes
    tap(c.option(choice).get_center())
    var verdict := "ward" if choice==0 else "grain"
    check(trip.j.facts.get("passage_17")==verdict and trip.j.day.minutes==start_time+Trip.HEARING,"Public vote "+verdict)
    c.act()
    c.act()
    check(trip.paper.get("action")=="","The vote is final for today")
    c.act()
    for where in [4,6,7]:
        district(where)
        if walk("local"):
            c.act()
            check(trip.paper.get("body")==Trip.witnesses[where][verdict],"Local consequences of "+verdict)
            c.act()

func schools() -> void:
    var c := game.city
    var trip := c.trip
    for id in [2,0,1,5,6,7,8]:
        district(id)
        if not walk("master"): return
        var course := trip.school
        for stage in [0,2]:
            c.act()
            var trial: Array=course.first if stage==0 else course.last
            var when := trip.j.day.minutes
            c.act(1-int(trial[3]))
            check(trip.level(course)==stage and trip.j.day.minutes==when+Trip.EXERCISE,"Wrong answer costs time")
            c.act()
            c.act()
            tap(c.option(int(trial[3])).get_center())
            check(trip.level(course)==stage+1 and trip.paper.get("body")==trial[5],"Learn "+course.id)
            c.act()
            if stage==0:
                c.act()
                check(trip.paper.get("body")==course.field,"First practice "+course.id)
                c.act()
                if not walk("field"): return
                c.act()
                check(trip.level(course)==2 and course.observation in trip.paper.get("body",""),"Fieldwork after vote "+course.id)
                c.act()
                if not walk("master"): return
        c.act()
        check(trip.paper.get("body")==course.complete,"Complete "+course.id)
        c.act()
    check(trip.finished()==7 and not trip.j.learning.memory.has("deep_survey"),"Seven studies before the survey")
    district(2)
    if not walk("master"): return
    c.act()
    c.act()
    check("deep_survey" in trip.j.learning.memory,"First archive reading")
    c.act()

func persistence(role: int) -> void:
    var c := game.city
    var j := game.route.journey
    var loc := c.trip.at
    game.saves=Field.Autosave.new(prefix)
    game.checkpoint()
    var saved := j.day.minutes
    game.free()
    game=Field.new()
    root.add_child(game)
    game.set_process(false)
    game.start_story(Field.Autosave.new(prefix))
    check(game.story.summary.get("name")==j.hero,"Title can restore city")
    game.story.hide()
    game.continue_game()
    c=game.city
    check(c.visible and c.trip.at==loc and c.trip.ward==2,"Reopen in Scriptoria Hill")
    if not c.visible: return
    check(c.trip.j.player==role and c.trip.finished()==7 and c.trip.j.day.minutes==saved,"Study and time preserved")
    check(c.trip.j.facts.passage_17==j.facts.passage_17,"Verdict preserved")
    game.saves=null
    district(3)
    if not walk("return"): return
    c.act()
    c.act(0)
    check(not c.visible and game.hud.visible and game.route.near()==Trip.ENTRY,"Return to the tower")
    game.interact()
    game.route.journey.day.minutes=2879.9
    game.advance_field(.2)
    check(not c.visible and not game.route.journey.day.ending.is_empty(),"One deadline, including city dialogue")
    game.wake()
    j=game.route.journey
    check(Trip.ENTRY not in j.facts and "passage_17" not in j.facts and not Trip.available(j),"Rewind clears travel and political decisions")
    check(j.learning.memory.get(Trip.COURSES,{}).size()==7 and j.learning.memory.get("deep_survey",false),"Knowledge carries")

func run() -> void:
    for role in 2:
        start(role)
        if role==0: paths()
        vote(role)
        schools()
        persistence(role)
    game.free()
    for n in 2:
        var slot := Field.Autosave.new(prefix).slot(n)
        if FileAccess.file_exists(slot): DirAccess.remove_absolute(slot)
    print("Aether Gate checks: ",checks,", failures: ",failed)
    quit(1 if failed else 0)
