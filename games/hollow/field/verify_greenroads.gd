extends SceneTree
## Test real controller/touch input, the two entries, all paths, both rulings
## and a nested save. Use private save slots and leave player saves alone.
const Field := preload("res://field/hollow.gd")
const Trail := Field.Route.Trail
const Journey := Field.Route.Journey
var prefix := "user://greenroads-test-%d-%d"%[OS.get_process_id(),Time.get_ticks_usec()]
var checks := 0
var failures := 0
var game: Field

func _initialize() -> void:
    run.call_deferred()

func check(ok: bool,why: String) -> void:
    checks+=1
    if not ok:
        failures+=1
        push_error(why)

func button(which: JoyButton) -> void:
    var e:=InputEventJoypadButton.new()
    e.button_index=which
    e.pressed=true
    game._unhandled_input(e)

func tap(p: Vector2) -> void:
    var e:=InputEventScreenTouch.new()
    e.position=p
    e.pressed=true
    game._unhandled_input(e)
    e.pressed=false
    game._unhandled_input(e)

func start(role: int) -> void:
    if is_instance_valid(game): game.free()
    game=Field.new()
    root.add_child(game)
    game.set_process(false)
    game.playing=true
    game.hud.touch=true
    game.route.journey=Journey.new(role)
    var j:=game.route.journey
    check(not Trail.allowed(j) and Trail.valid(j),"Legacy save and unbound player")
    j.restore_binding(Journey.new(role))
    if role==0:
        game.route.travel("forest_path")
        game.route.arrive(Trail.GATE+Vector2(19,12),0)
        game.refresh()
        check(game.route.near()==Trail.ENTRY,"Forest Path sign")
        game.interact()
    else:
        j.facts.rescued=true
        game.route.travel("wizard_tower_inner")
        game.route.arrive(j.spot("vane")+Vector2.DOWN*14,0)
        game.refresh()
        game.interact()
        game.city.act()
        game.city.trip.at=game.city.trip.points.timber+Vector2.DOWN*28
        game.city.trip.record()
        check(is_same(game.city.trip.near(),"timber"),"West Gate sign")
        game.city.act()
    var t:=game.woods.trip
    check(t.visiting and game.woods.visible and not game.city.visible and not game.hud.visible,"One active field")
    check(t.ward==role*4 and t.paper.has("body"),"First arrival")
    game.woods.act()

func approach(key: String) -> void:
    var t:=game.woods.trip
    t.at=t.landing(key)
    t.record()
    check(is_same(t.near(),key) and t.clear(t.at),"Stop "+key)

func use(key: String) -> void:
    approach(key)
    game.woods.act()

func input() -> void:
    var c:=game.woods
    var t:=c.trip
    tap(c.map_button().get_center())
    tap(c.row(1).get_center())
    tap(c.command(1).get_center())
    check(c.plan and t.paper.is_empty() and c.index==1,"Cannot retrace unseen cabin")
    tap(c.command(0).get_center())
    check(not c.plan and not c.trail.is_empty(),"Guide to cabin")
    for i in 2000:
        if c.trail.is_empty(): break
        c.tick(.15)
    check(is_same(t.near(),"cabin"),"Reach cabin with guide")
    button(JOY_BUTTON_A)
    check(t.paper.get("body")==t.here.people[0].line,"Meet bowyer")
    button(JOY_BUTTON_B)
    button(JOY_BUTTON_Y)
    button(JOY_BUTTON_DPAD_DOWN)
    check(c.choices[c.index]=="farm","Controller next stop")
    button(JOY_BUTTON_DPAD_UP)
    button(JOY_BUTTON_DPAD_UP)
    button(JOY_BUTTON_X)
    check(t.paper.get("action")=="retrace","Controller retrace")
    var before:=t.j.day.minutes
    var price:=t.retrace_price("home")
    button(JOY_BUTTON_A)
    check(is_same(t.near(),"home") and t.j.day.minutes==before+price,"Pay exactly the quoted cost")

func survey() -> void:
    var t:=game.woods.trip
    var count:=0
    var exits:=0
    for id in 6:
        t.load_sheet(id)
        t.at=t.landing(t.points.keys()[0])
        if id<5:
            check(t.bounds.x*t.bounds.y==20*Field.Route.SIZE.x*Field.Route.SIZE.y,"Twenty Hollows "+str(id))
            check(t.sheet.area>.8*t.bounds.x*t.bounds.y,"Walkable forest "+str(id))
            check(not t.shown("cache"),"Cargo begins hidden")
            if "tunnel" in t.points:
                check(not t.shown("tunnel"),"Tunnel begins hidden")
                t.j.learning.memory.trail_xp=45
                check(t.shown("tunnel") and t.shown("cache"),"Trained reader")
                t.j.learning.memory.erase("trail_xp")
            use("worker")
            check(t.shown("cache") and ("tunnel" not in t.points or t.shown("tunnel")),"Worker directions")
            game.woods.act()
            for k in Trail.RUINS:
                var before:=t.j.day.minutes
                use(k)
                check(t.ward==id and t.paper.get("who")==t.title(k) and t.j.day.minutes==before+Trail.SEARCH,"Inspect "+k)
                game.woods.act()
                if t.ward!=id: return
                use(k)
                check(t.j.day.minutes==before+Trail.SEARCH,"Reread for free")
                game.woods.act()
        for k in t.points.keys():
            var route:=t.path(k)
            check(not route.is_empty() and route[-1]==t.landing(k),"Connected "+str(id)+"/"+k)
            for p in route:
                if not t.clear(p):
                    check(false,"Blocked guide "+k)
                    break
            count+=1
            if k not in Trail.EXITS and k!="tunnel": continue
            var before:=t.j.day.minutes
            use(k)
            if t.paper.has("body"): game.woods.act()
            var expected:=Trail.DUNGEON if k=="tunnel" else int(k.substr(2))
            var back:="tunnel" if id==Trail.DUNGEON else "to"+str(id)
            check(t.ward==expected and is_same(t.near(),back) and t.j.day.minutes==before+Trail.TRANSIT,"Cross "+str(id)+"/"+k)
            game.woods.act()
            if t.paper.has("body"): game.woods.act()
            check(t.ward==id and is_same(t.near(),k),"Return "+k)
            exits+=1
    check(count==59 and exits==18,"All signs and stations")

func resume() -> void:
    var t:=game.woods.trip
    var j:=t.j
    var old:=t.at
    var minutes:=j.day.minutes
    var map:=t.ward
    j.facts[Trail.ENTRY].map=78
    check(not Trail.valid(j),"Reject corrupt sheet")
    t.record()
    game.saves=Field.Autosave.new(prefix)
    game.checkpoint()
    game.free()
    game=Field.new()
    root.add_child(game)
    game.set_process(false)
    game.start_story(Field.Autosave.new(prefix))
    check(game.story.summary.get("name")==j.hero,"Continue from forest")
    game.story.hide()
    game.continue_game()
    t=game.woods.trip
    check(game.woods.visible and t.ward==map and t.at==old,"Reopen at same place")
    check(t.j.day.minutes==minutes and t.j.facts[Trail.CASE]==j.facts[Trail.CASE],"No extra fare or lost evidence")
    game.saves=null

func casework(role: int) -> void:
    var c:=game.woods
    var t:=c.trip
    for id in [0,4]:
        t.arrive(id,"home")
        t.paper={}
        use("cache")
        c.act()
    check(t.found()==2,"Evidence from two distinct woods")
    use("tunnel")
    t.paper={}
    use("s3")
    check(t.paper.choices.is_empty(),"Cannot decide without the book")
    c.act()
    for k in ["s2","s0","s1"]:
        use(k)
        c.act()
    resume()
    t=game.woods.trip
    c=game.woods
    use("s3")
    var before:=t.j.day.minutes
    check(t.paper.choices.size()==2,"Bench unlocked")
    tap(c.option(role).get_center())
    var verdict:="expose" if role==0 else "share"
    check(t.j.facts.get(Trail.RESULT)==verdict and t.j.day.minutes==before+Trail.REPORT,"One verdict")
    c.act()
    use("to1")
    check(t.ward==1,"Exit at opposite end")
    for id in 5:
        t.arrive(id,"farm")
        t.paper={}
        for k in Trail.PEOPLE:
            use(k)
            check(t.paper.get("body")==t.here.people[Trail.PEOPLE.find(k)][verdict],"Resident response "+k)
            c.act()
    var j:=t.j
    use("home")
    c.act(0)
    check(not c.visible and Trail.ENTRY not in j.facts,"Forest exit")
    if role==0:
        check(game.hud.visible and not game.city.visible and j.area=="forest_path","No rescue bypass")
        game.interact()
    else:
        check(game.city.visible and not game.hud.visible and game.city.trip.ward==Trail.East.WEST,"Return to West Gate")
        game.city.act()
    check(c.visible and t.paper.is_empty(),"Familiar entry")
    j.day.minutes=2879.9
    game.advance_field(.2)
    check(not c.visible and not j.day.ending.is_empty(),"Same deadline")
    game.wake()
    j=game.route.journey
    check(Trail.ENTRY not in j.facts and Trail.CASE not in j.facts and Trail.RESULT not in j.facts,"Rewind evidence and ruling")
    check("0/cache" in j.learning.memory[Trail.MEMORY],"Retain learned route")

func run() -> void:
    for role in 2:
        start(role)
        if role==0:
            input()
            survey()
        casework(role)
    game.free()
    for n in 2:
        var slot:=Field.Autosave.new(prefix).slot(n)
        if FileAccess.file_exists(slot): DirAccess.remove_absolute(slot)
    print("Greenroads checks: ",checks,", failures: ",failures)
    quit(1 if failures else 0)
