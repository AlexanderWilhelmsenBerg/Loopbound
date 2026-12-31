extends SceneTree
## Use real controls and the running scene. No disk or orchard save fixtures.
const Preview := preload("res://field/practice_preview.gd")
const Route := Preview.Route
const Signs := preload("res://field/practice/signs.gd")
const Spear := preload("res://field/practice/spear.gd")
const Lessons := Route.Lessons
const Hunt := Route.Hunt
const Drills := preload("res://field/practice/drills.gd")
var scene := Preview.Field.instantiate()
var r: Route = scene.route
var errors := 0
var checks := 0

func _initialize() -> void:
    run.call_deferred()

func check(ok: bool, what: String) -> void:
    checks+=1
    if not ok:
        push_error(what)
        errors+=1

func key(code: Key) -> void:
    var event := InputEventKey.new()
    event.keycode = code
    event.pressed = true
    scene._unhandled_input(event)

func button(code: JoyButton) -> void:
    var event := InputEventJoypadButton.new()
    event.button_index = code
    event.pressed = true
    scene._unhandled_input(event)

func tap(pos: Vector2) -> void:
    var event := InputEventScreenTouch.new()
    event.pressed = true
    event.position = pos
    scene._unhandled_input(event)

func novice() -> void:
    Preview.setup(scene,0,false)
    var j := r.journey
    var start := j.day.minutes
    scene._process(2.)
    check(j.day.minutes==start+2. and scene.hud.choosing,"Thinking costs time")
    tap(scene.hud.method_box(2).get_center())
    check(r.duel!=null and r.action=="fight","Tap Fight")
    for k in [KEY_J,KEY_R,KEY_ESCAPE,KEY_E]: key(k)
    check(not scene.hud.journal and r.duel.strikes==0,"Fight proceeds without commands")
    scene._process(.86)
    check(r.duel.health==13 and j.learning.points("sword",{})==0 and j.learning.familiarity()==0 and r.duel.strikes==1,"Slow first wind-up")
    check(is_equal_approx(j.day.minutes,start+9.86),"Pay seven minutes once at commitment")
    scene._process(1.68)
    check(r.duel.blade_frame() in [8,9] and not r.duel.power and j.learning.points("sword",{})==0 and j.learning.familiarity()==0,"Plain cut, no credit on the backswing")
    scene._process(.11)
    check(r.duel.health==12 and j.learning.points("sword",j.facts)==1 and j.learning.familiarity()==10 and r.duel.blade_frame()==10,"Credit on the contact frame")
    scene._process(2.)
    check(j.day.hp==4,"Automatic exchange hurts a novice")
    scene._process(7.95)
    check(j.day.hp==0 and not j.day.ending.is_empty() and "path_open" not in j.facts,"Defeat")
    key(KEY_E)
    j = r.journey
    check(r.in_hollow() and j.bound() and j.current("rescue").id=="hide" and j.day.hp==6 and j.day.minutes==0.,"Fresh body at the clasp")
    check(j.learning.points("sword",j.facts)==2 and j.learning.familiarity()==20 and j.tracking()==1 and j.learning.loops==1 and not r.duel,"Memory survives defeat")
    for n in 2:
        j.day.minutes = j.day.LIMIT-.1
        scene._process(.2)
        button(JOY_BUTTON_A)
        j = r.journey
    check(j.learning.loops==j.day.REVEAL,"Three resets unlock the line")
    scene._process(1.)
    check(j.day.minutes==1.,"Even standing still advances time")
    key(KEY_K)
    scene._process(720.)
    check(scene.hud.journal and scene.hud.book.tab==3 and scene.hud.book.items==["sword","tracking"],"Open earned skills")
    check(j.day.minutes==721. and scene.lighting.sky.night>.9,"Moon while reading")
    key(KEY_ESCAPE)
    r.travel(j.HOLLOW)
    r.arrive(Route.STANCES.pack,0)
    j.day.minutes = j.day.LIMIT-1.
    key(KEY_J)
    key(KEY_RIGHT)
    key(KEY_UP)
    key(KEY_ENTER)
    scene._process(.01)
    check(not scene.hud.book.visible and not j.day.ending.is_empty() and r.in_hollow(),"Travel cannot cover expiry or overspend")

func gate_progression(role: int, fps: int) -> void:
    var j := Route.Journey.new(role)
    var dt := 1./fps
    var previous := INF
    for attempt in 5:
        # Compare the fifth encounter without a random riposte from
        # the fourth encounter's victory. Defence tests rematches.
        if attempt==4:
            check("won_sentry" in j.learning.memory and Lessons.parry(j.learning.memory)==1,"A first win teaches Parry")
            j.learning.memory.erase("won_sentry")
        var d := Route.Duel.new(Route.Duel.SENTRY)
        j.day.bind_amulet()
        var parried := false
        var impacts := 0
        var spent := 0.
        var aligned := true
        var heard := []
        var previous_line := ""
        var shortest := INF
        var started := 0.
        while d.result=="" and j.day.hp>0 and spent<15.:
            j.day.spend(dt)
            spent+=dt
            var rest := dt
            while rest>0. and j.day.hp>0:
                var delta := minf(rest,1./60.)
                var hp := j.day.hp
                var health := d.health
                d.step(delta,j)
                var line := d.sentry_line()
                if line!=previous_line:
                    if previous_line!="": shortest=minf(shortest,d.time-started)
                    if line!="":
                        check(line in Lessons.book.sentry,"Spoken line has dialogue")
                        if line in ["kid","reach","back"]:
                            check(d.health<d.maximum,"The sentry sees the cut before reacting")
                        heard.append(line)
                        started=d.time
                    previous_line=line
                if d.health<health:
                    aligned = aligned and d.blade_frame()==10 and not d.power
                    if d.counter>0.: parried = Spear.pose(d)==29
                if hp>j.day.hp:
                    impacts+=1
                    aligned = aligned and Spear.pose(d)==12
                rest-=delta
        var label := "%d familiarity, %d FPS"%[attempt*20,fps]
        var expected := [["orders"],["grip"],["guard","reach"],["kid","back"],["kid"]]
        check(heard==expected[attempt] and shortest>=2.25,"Readable, earned dialogue at "+label)
        check(d.sentry_line()=="","Speech ends before the result at "+label)
        check(aligned and d.health==[10,9,5,0,0][attempt],"Contacts and sentry health at "+label)
        check(j.day.minutes<previous,"Quicker route at "+label)
        previous = j.day.minutes
        check(j.learning.points("sword",{})==2*(attempt+1) and j.learning.familiarity()==20*(attempt+1),"Bounded practice at "+label)
        var other := Route.Duel.new(Route.Duel.BANDIT)
        var away := Route.Journey.new(role)
        away.learning = j.learning
        other.begin_swing(away)
        check(other.sentry_line()=="" and other.tier==0 and other.span==4.5,"Familiarity does not transfer to the bandits")
        if attempt==4:
            j.learning.remember_sentry()
            check(j.learning.familiarity()==100 and j.learning.blade_tier()==0,"Capped familiarity leaves other fights untrained")
        if attempt<3:
            check(impacts==3 and j.day.hp==0 and spent>12.,"Three lethal thrusts at "+label)
        else:
            check(d.result=="victory" and not parried and (j.day.hp==2 if attempt==3 else spent<5.),"Win before learning that foe’s parry at "+label)
        var next := Route.Journey.new(role)
        next.learning = j.learning
        j = next

func trained() -> void:
    Preview.setup(scene,0,true)
    var j := r.journey
    key(KEY_RIGHT)
    key(KEY_RIGHT)
    key(KEY_E)
    scene._process(1.04)
    check(r.duel.health==7 and j.learning.points("sword",j.facts)==84 and r.duel.power,"Automatic Power Slash")
    check(r.duel.sentry_line()=="kid","Trained before meeting the sentry")
    scene._process(4.4)
    check(not r.duel and j.area=="forest_path" and "path_open" in j.facts,"Power Slash takes gate")
    check(j.logbook[0].note==r.pass_step().crossing.fight_note,"Log the correct method")
    check("weak_bow" in j.facts and "hunting" in j.learning.entries(j.facts),"Claim the sentry’s bow and reveal Hunting")
    r.revisit(j.HOLLOW)
    r.arrive(Route.Gate.STAND,0)
    check(not r.choice(r.near()) and r.near()=="pass","Defeated guard stays gone")
    r.interact(2)
    check(not r.duel,"No defeated enemy replay")
    r.interact()
    check(j.area=="forest_path","Road remains usable")
    Preview.setup(scene,1,false)
    j = r.journey
    check(r.near()=="boar" and r.can_stand(Route.BOAR,false),"Boar on accessible ground")
    key(KEY_E)
    button(JOY_BUTTON_A)
    scene._process(1.4)
    key(KEY_ESCAPE)
    check(r.duel and j.learning.sword==1 and j.exchanges.boar==1,"No retreat farming")
    check(r.duel.sentry_line()=="","No guard speaks on the ridge")
    scene._process(8.)
    check("boar" in j.facts and r.near()!="boar" and j.learning.sword==2,"One boar per loop")

func fieldwork() -> void:
    Preview.setup(scene,4,false)
    var j := r.journey
    var learn := j.learning
    var start := j.day.minutes
    for i in 2:
        key(KEY_E)
        key(KEY_E)
        check(scene.exercises.visible and scene.exercises.mode=="course","Camp opens Measure")
        key(KEY_E)
        for n in 3:
            scene.exercises.elapsed = PI*.5/(2.55+n*.31)
            scene.exercises.cooldown = 0.
            key(KEY_E)
        key(KEY_E)
    check(learn.sword==2 and j.day.minutes==start+90+68 and Lessons.minutes(j,"sword")==45,"Camp drills become faster with earned skill")
    check("reed_gap" not in j.offers() and not j.revealed("reed_gap"),"No ghost trail")
    check(not r.can_stand(Vector2(2750,940),false),"Unopened tree line stops the boots")
    for site in ["spring","watch","reed_gap","hoof","chalk_gap"]:
        r.arrive(j.sites[site],0)
        r.interact()
        for n in 50:
            if r.action.is_empty(): break
            r.tick(.1,Vector2.ZERO,false)
    check(j.tracking()==4 and j.revealed("chalk_gap"),"Both learned routes")
    check(r.can_stand(Vector2(2750,940),false),"Walk beneath the parted branches")
    r.arrive(Vector2(1668,1641),0)
    check(r.near()=="camp_caps","A save at the old junction still reaches the patch")
    r.arrive(Route.PATCH,0)
    check(r.near()=="camp_caps" and r.can_stand(r.point,false),"Camp specimens")
    scene.refresh()
    check(scene.stage.scenery.kit.mycology==0,"Unfamiliar field caps grey")
    r.interact(0)
    r.interact(0)
    check(learn.fungi==1,"Identical inspection gives no new insight")
    r.interact(1)
    check(learn.fungi==1,"Multiple methods share one loop allowance")
    r.rewind()
    j = r.journey
    r.arrive(Route.PATCH,0)
    r.interact(1)
    scene.refresh()
    check(scene.stage.scenery.kit.mycology==2,"The same field props gain colour")
    r.rewind()
    j = r.journey
    r.arrive(Route.PATCH,0)
    r.interact(2)
    check(learn.fungi==3 and j.day.hp==4,"Risky taste costs health")
    r.rewind()
    j = r.journey
    j.day.hp = 4
    r.arrive(j.sites.birch,0)
    r.interact(0)
    check(learn.fungi==4 and "birch" not in j.facts,"Recognition without quest credit")
    r.interact(2)
    check(j.day.hp==6 and "bank_caps_taste" in j.facts,"Known cap restores health")
    key(KEY_J)
    scene._process(.01)
    tap(scene.hud.book.position+Vector2(322,8))
    tap(scene.hud.book.position+Vector2(144,163))
    check(scene.hud.book.tab==3 and scene.hud.book.index==2,"Touch selects Mycology")
    key(KEY_ESCAPE)
    scene.wake()
    j = r.journey
    check(j.learning.fungi==4 and j.revealed("reed_gap") and j.revealed("chalk_gap") and j.bound() and "pack" not in j.facts,"Map memory independent of inventory")
    r.travel(j.HOLLOW)
    r.arrive(Route.PATCH,0)
    r.interact(0)
    check(j.learning.fungi==4 and j.current("rescue").id=="hide","No story shortcut")
    Preview.setup(scene,4,false)
    j = r.journey
    j.day.minutes = j.day.LIMIT-2.
    key(KEY_E)
    key(KEY_E)
    key(KEY_E)
    check(j.learning.sword==0 and not j.day.ending.is_empty(),"No last-second lesson")
    Preview.setup(scene,4,false)
    j = r.journey
    r.arrive(j.sites.watch,0)
    check(scene.hud.time_label("watch")=="~14.8 min","Show both the live search and the fee in the estimate")
    j.day.minutes = j.day.LIMIT-6.
    r.interact()
    check(r.action=="watch" and r.price("watch")==12,"Known cost before reading the prints")
    for i in 32: scene._process(.1)
    check(not j.day.ending.is_empty() and "watch" not in j.facts and "watch" not in j.learning.memory,
        "The deadline cancels a search before it gives a clue")
    Preview.setup(scene,2,false)
    j = r.journey
    j.day.hp = 2
    r.interact(2)
    check(j.day.hp==0 and j.learning.fungi==1,"Even a fatal taste leaves a lesson")
    scene.wake()
    check(r.journey.learning.fungi==1 and r.journey.day.hp==6,"Remember the bitter cap")

func amulet(role: int) -> void:
    scene.choose_hero(role)
    var j := r.journey
    var book = scene.hud.book
    key(KEY_J)
    check(book.tab_count()==4 and Route.Amulet.pages(r).is_empty(),"Keep the amulet hidden before the clasp")
    check(j.learning.mana()==0 and "mana_control" not in j.learning.entries(j.facts),"Zero mana and no control before the witch")
    key(KEY_ESCAPE)
    r.travel(j.HOLLOW)
    r.arrive(j.sites.moss,4)
    j.day.bind_amulet()
    j.facts.wear_amulet = true
    j.clasp = r.point
    var oak := r.point
    scene.refresh()
    key(KEY_J)
    tap(book.position+Vector2(403,10))
    check(book.tab==4 and book.items[0].title=="The amulet" and book.items.size()==3,"Touch opens the new entry")
    tap(book.position+Vector2(133,164))
    tap(book.position+book.BUTTON.get_center())
    check(book.confirming and j.day.hp==6 and j.day.minutes==0.,"Consider is free")
    key(KEY_ESCAPE)
    key(KEY_J)
    key(KEY_LEFT)
    key(KEY_DOWN)
    key(KEY_DOWN)
    check(not book.confirming and book.items[book.index].action=="remove","Reopening clears consent")
    key(KEY_E)
    key(KEY_E)
    check(j.day.hp==0 and j.day.ending!="" and not book.visible,"Unclasping ends the body")
    var stopped := j.day.minutes
    scene._process(.75)
    check(scene.hud.death_age>.7 and j.day.minutes==stopped,"Death plays without spending the next loop")
    tap(Vector2(55,293))
    check(r.journey==j and j.day.hp==0,"Movement touches cannot skip death")
    if role==0: button(JOY_BUTTON_A)
    else: tap(scene.hud.UI.skip_box(scene.get_viewport_rect().size).get_center())
    j = r.journey
    check(j.learning.loops==1 and j.bound() and r.point==oak and j.day.hp==6,"The stone restores its bearer")
    check("?" in scene.hud.message and scene.hud.speaker==j.hero.to_lower(),"A question on first return for "+j.hero)
    check(Route.Amulet.pages(r).back().note==Route.Amulet.book.removed,"Remember the cost of removing it")
    check(Route.Amulet.use(r,"witch",true)=="" and j.learning.score("magic_sense",j.facts)==0,"No lesson at a distance")
    for npc in ["maren","sema","witch"]:
        r.travel(j.regions[npc])
        r.arrive(j.sites[npc],0)
        scene.refresh()
        var before := j.day.minutes
        key(KEY_J)
        key(KEY_LEFT)
        key(KEY_DOWN)
        check(book.items[book.index].action==npc,"Ask the person beside me")
        key(KEY_E)
        check("amulet_"+npc in j.facts and j.day.minutes==before+Route.Amulet.book.contacts[npc].price,"One paid conversation with "+npc)
        check(Route.Amulet.use(r,npc,true)=="","No repeated charge")
    check("magic_sense" in j.learning.entries(j.facts) and "scroll_life_study" not in j.facts,"Independent lesson")
    check(j.learning.mana()==1 and "mana_control" in j.learning.entries(j.facts),"The witch reveals one borrowed point")
    r.travel(j.HOLLOW)
    r.arrive(j.sites.spring,0)
    scene.refresh()
    var start := j.day.minutes
    check(Route.Amulet.signal_site(r)=="spring","Sense Cold Spring")
    key(KEY_J)
    key(KEY_LEFT)
    key(KEY_DOWN)
    key(KEY_DOWN)
    key(KEY_E)
    check(j.learning.score("magic_sense",j.facts)==1 and "pulse_spring" in j.learning.memory and j.day.minutes==start+3. and "spring" not in j.facts,"Focus without filling the flasks")
    check(Route.Amulet.use(r,"focus",true)=="" and j.day.minutes==start+3.,"No duplicate practice")
    r.travel("wizard_tower_inner")
    r.arrive(j.sites.vane,0)
    scene.refresh()
    check(Route.Amulet.contact(r)=="" and Route.Amulet.use(r,"vane",true)=="","No early Vane reveal")
    check(j.offers().get("records",{}).get("key","")!="missing_silver","Keep Vane’s loss list behind the signed order")
    j.facts.authorization = true
    r.arrive(j.sites.records,0)
    check(j.offers().get("records",{}).get("key","")=="missing_silver","The clerk’s list is optional evidence")
    var reading := j.day.minutes
    r.interact()
    check("missing_silver" in j.facts and j.day.minutes==reading+2. and j.day.hp==6,"Read about the theft without surrendering the amulet")
    r.arrive(j.sites.vane,0)
    check(Route.Amulet.use(r,"vane",false)=="" and j.day.hp==6,"The proof and the amulet are separate choices")
    j.facts.rescued = true
    check(Route.Amulet.contact(r)=="","No taking after rescue")
    j.facts.erase("rescued")
    key(KEY_J)
    key(KEY_LEFT)
    key(KEY_DOWN)
    key(KEY_E)
    check(book.confirming and j.day.hp==6,"Vane needs confirmation")
    key(KEY_E)
    check(j.day.hp==0 and "Vane" in j.day.ending,"Vane takes the amulet")
    key(KEY_E)
    j = r.journey
    check(j.learning.loops==2 and r.point==oak and "?" not in scene.hud.message,"First-return question only once")
    check(j.learning.score("magic_sense",j.facts)==1 and "pulse_spring" in j.learning.memory and "amulet_witch" not in j.facts and "amulet_vane" in j.learning.memory,"Remember the lesson, reset the witch")
    r.travel("witch_clearing")
    r.arrive(j.sites.witch,0)
    j.day.minutes = j.day.LIMIT-1.
    check(Route.Amulet.use(r,"witch",false)=="" and j.day.ending!="" and "amulet_witch" not in j.facts,"Deadline before lesson")

func press(index: int) -> void:
    var e = scene.exercises
    tap(e.position+e.buttons()[index][0].get_center())

func training() -> void:
    Preview.setup(scene,4,false)
    var j := r.journey
    var e = scene.exercises
    var m := j.learning.memory
    var book = scene.hud.book
    check(not Lessons.eligible(j,"magic_sense") and not Lessons.eligible(j,"parry"),"No lesson without the witch or a victory")
    m.amulet_witch=true
    m.won_boar=true
    check(not Lessons.eligible(j,"sneaking"),"Footwork waits for a clue")
    j.witness("patrol","Patrol","")
    check(Lessons.eligible(j,"sneaking") and Lessons.quiet_limit(m)==4,"The patrol unlocks novice footwork")
    j.witness("quiet_steps","Serah","")
    check(Lessons.quiet_limit(m)==12 and Lessons.quiet(m)==1,"Serah teaches once and opens advanced practice")
    for id in ["sword","tracking","magic_sense","parry","sneaking"]:
        for n in (2 if id in ["sword","magic_sense","sneaking"] else 3):
            key(KEY_K)
            var row: int = book.items.find(id)
            if row>=book.ROWS: tap(book.position+Vector2(239,265))
            tap(book.position+Vector2(105,97+33*(row%book.ROWS)))
            tap(book.position+book.BUTTON.get_center())
            check(e.visible and e.mode=="course" and e.course==id,"Open "+id+" on touch")
            if not e.visible: return
            var before := j.day.minutes
            var fee := Lessons.minutes(j,id)
            check(("%d min"%fee) in e.buttons()[0][1],"Show actual training cost before paying "+id)
            press(1)
            if n<2:
                check(e.mode=="course" and j.day.minutes==before,"No free auto lesson")
                press(0)
                check(e.mode=="drill" and Lessons.SESSION in j.facts,"Paid practice")
                if id!="tracking":
                    press(3 if id=="sneaking" else 1)
                    check(e.slow,"Slower tempo available")
                for k in 3:
                    var state: Dictionary = j.facts[Lessons.SESSION]
                    var hit := Drills.target(state) if id in ["tracking","sneaking"] else 0
                    e.tick(e.cooldown+PI*.5/(2.55+k*.31)/(.43 if e.slow else 1.))
                    if id=="sneaking":
                        check(not Drills.good(state,0.,hit) and not Drills.good(state,e.elapsed,(hit+1)%3),"Timing and surface both matter")
                        tap(e.position+Vector2(265+132*hit,162))
                    else: press(hit)
                    if k==0:
                        press(hit)
                        check(state.round==1,"No extra hit during recovery")
                check(Lessons.wins(m,id)==n+1,"Manual mastery "+id)
            check(e.mode=="result" and j.day.minutes==before+fee,"One price "+id)
            press(0)
    check(not Lessons.begin(j,"sword",true) and not j.train_blade(),"No more marks this loop through Auto or combat")
    check(j.learning.sword==2 and Lessons.trail_xp(m)==6 and Lessons.parry(m)==3 and Route.Amulet.sense(m)==2,"Manual and automatic practice teach real skills")
    check(Lessons.quiet(m)==2,"Manual and automatic practice teach quieter steps")
    check(not Lessons.begin(j,"tracking",true),"Training cap before Toren")
    check(j.tracking()==1 and not Lessons.ready(j),"No drill can discover the wet print")
    r.travel("village_bellhollow")
    r.arrive(r.journey.spot("toren"),0)
    check(r.can_stand(r.point,false) and r.near()=="toren","Meet Toren at the market")
    key(KEY_E)
    check("toren" in m and not Lessons.ready(j),"The teacher alone cannot reveal the entrance")
    r.travel(j.HOLLOW)
    r.arrive(Lessons.MOUTH,0)
    check(r.near()!="hazel","Hidden until rank two")
    m.spring=true
    check(r.near()=="hazel" and r.can_stand(r.point,false),"Hidden trail on reachable ground")
    var old := Lessons.trail_xp(m)
    for n in 2:
        key(KEY_E)
        press(0)
        press(3)
        check("Maybe middle" in j.facts[Lessons.HUNT].hint if n==0 else "middle" not in j.facts[Lessons.HUNT].hint,"A faint clue can mislead once")
        press(1)
        check(not e.visible and r.near()=="hazel" and Lessons.HUNT not in j.facts,"Lost trail returns to the Hollow")
        check(Lessons.trail_xp(m)==old+1,"One mark per distinct mistake")
    for animal in 3:
        key(KEY_E)
        press(animal)
        var trail: Dictionary = Lessons.book.animals[animal]
        for n in Lessons.FORKS:
            e.tick(.6)
            var s: Dictionary = j.facts[Lessons.HUNT]
            var cost := j.day.minutes
            press(3)
            press(3)
            check(s.fork==n and j.day.minutes==cost+Lessons.READ,"Study fork once")
            press(trail.path[n])
            check(s.fork==n+1 and j.day.minutes==cost+Lessons.READ+Lessons.STEP,"Take fork "+str(n))
            check(e.visible_trail().fork==n,"Leave through the chosen path before changing scenery")
            if n==0 and animal==0: check(Lessons.trail_xp(m)==old+4,"Three marks for finding the trail")
        check("sighting_"+trail.id in j.facts and "seen_"+trail.id in m,"Right quarry at the clearing")
        e.tick(.6)
        press(0)
        e.tick(1.4)
        check(e.glade_point.x==347.,"Walk up to the animal")
        press(1)
        if animal==0:
            check(Lessons.trail_xp(m)==12,"Stop at this loop’s allowance")
            # A second animal can be sighted before returning to town.
            Lessons.begin_hunt(j,1)
            for direction in Lessons.book.animals[1].path:
                Lessons.choose_path(j,direction)
            check("seen_hare" in m and Lessons.trail_xp(m)==12,"Remember the animal even when no more marks can be earned")
            j.facts.erase(Lessons.HUNT)
            r.travel("village_bellhollow")
            r.arrive(r.journey.spot("toren"),0)
            key(KEY_E)
            check("toren_master" in m and Lessons.trail_limit(m)==72,"Toren’s second lesson")
            r.travel(j.HOLLOW)
            r.arrive(Lessons.MOUTH,0)
    check(Lessons.trail_xp(m)==12 and not Lessons.begin(j,"tracking",true),"Toren opens the next tier without refreshing this loop")
    key(KEY_E)
    press(1)
    j.day.minutes = j.day.LIMIT-1.
    press(2)
    check(j.day.ending!="" and not e.visible,"Deadline interrupts the trail")
    scene.wake()
    check(Lessons.HUNT not in r.journey.facts and Lessons.ready(r.journey),"Only lessons follow the reset")

func defence() -> void:
    var j := Route.Journey.new()
    var m := j.learning.memory
    var d := Route.Duel.new("sentry")
    for n in 30:
        if n%4==0: j.exchanges.clear()
        Lessons.teach_parry(j)
    check(Lessons.parry(m)==6 and d.parry_chance(j)==0.,"No auto parry before a win")
    m.won_boar=true
    check(Route.Duel.new("boar").parry_chance(j)==.125 and d.parry_chance(j)==0.,"Victory applies only to the matching foe")
    m.show_form=true
    for n in 30:
        if n%4==0: j.exchanges.clear()
        Lessons.teach_parry(j)
    check(Lessons.parry(m)==16,"First watch lesson cap")
    m.slash=true
    for n in 30:
        if n%4==0: j.exchanges.clear()
        Lessons.teach_parry(j)
    check(Lessons.parry(m)==24 and is_equal_approx(Lessons.chance(24),.49),"Grandmaster ceiling")
    for n in 24: check(Lessons.chance(n+1)>Lessons.chance(n),"Rising odds")
    d.time=1.4
    d.incoming=.01
    d.guarding=true
    d.step(.016,j)
    check(j.day.hp==4,"Legacy guard cannot parry an unbeaten foe")
    m.won_sentry=true
    d.incoming=.01
    d.guarding=true
    d.step(.016,j)
    check(j.day.hp==4 and d.counter>0. and Spear.pose(d)==29,"A successful parry deflects and counters")

func clearing(i: int, bow: bool, role := 0) -> Dictionary:
    Preview.setup(scene,4,false)
    var j := r.journey
    j.player=role
    j.clasp=Route.SPAWN
    j.learning.memory.merge({"spring":true,"toren":true,"passed_tracking":1})
    if bow: j.facts.weak_bow=true
    r.arrive(Lessons.MOUTH,0)
    check(Lessons.begin_hunt(j,i),"Choose a quarry")
    for turn in Lessons.book.animals[i].path: Lessons.choose_path(j,turn)
    scene.exercises.resume()
    return j.facts[Lessons.HUNT]

func drag_sight(to: Vector2) -> void:
    var e = scene.exercises
    var s: Dictionary = r.journey.facts[Lessons.HUNT]
    var drag := InputEventScreenDrag.new()
    drag.relative = to-Hunt.dot(s,r.journey.learning.memory)
    tap(e.position+Vector2(117,152))
    scene._unhandled_input(drag)
    check(Hunt.dot(s,r.journey.learning.memory).distance_to(to)<1.5,"Thumb drag moves the displayed sight")

func hunting() -> void:
    var e = scene.exercises
    check(Hunt.drift(.42,{}).length()>Hunt.drift(.42,{"hunting":12}).length()*10,"Unsteady novice and steady experienced hunter")
    for i in 3:
        var s := clearing(i,false,i%2)
        var j := r.journey
        var beast := Hunt.animal(s)
        j.learning.memory.won_sentry=true
        press(3)
        check(not s.has("phase") and not Hunt.start(r,false),"Remembered victory cannot supply a physical bow")
        press(2)
        key(KEY_ESCAPE)
        check(e.visible and r.duel and r.duel.foe==beast.id,"Sword attack commits to the correct animal")
        for frame in 600:
            scene._process(1./30.)
            if s.phase=="result": break
        check(s.get("reason")=="sword" and not r.duel and j.learning.sword>0 and Hunt.taken(j,i),"Win with Swordsmanship")
        check(Hunt.mark(j.learning.memory)==0 and "boar" not in j.facts,"Sword victory keeps the ridge encounter independent")
        e.tick(.85)
        press(0)
        check(not Lessons.begin_hunt(j,i),"One animal of that species per loop")
        s=clearing(i,true,1-i%2)
        j=r.journey
        press(3)
        press(1)
        check(s.phase=="stalk","Cannot draw in the open")
        for n in i+1:
            press(0)
            press(0)
            e.tick(.61)
            check(s.cover==n+1,"One step per press")
        press(1)
        check(s.phase=="aim" and Hunt.RANGE[s.cover]==27-i*6,"Shoot from a different hide")
        e.tick(.62)
        var time := Hunt.flight(s)
        var drop := .5*9.81*time*time*18.
        drag_sight(Hunt.CENTRE-Vector2.DOWN*drop)
        var sight := Hunt.dot(s,j.learning.memory)
        var cost := j.day.minutes
        press(0)
        key(KEY_ESCAPE)
        check(e.visible and s.phase=="flight" and s.shot==sight and j.day.minutes==cost+1,"Lock the red dot at release, no cancellation")
        check(Hunt.arrow(s,time).distance_to(sight+Vector2.DOWN*drop)<.01,"Flight matches gravity at the indicated range")
        e.tick(time*.5)
        check(s.phase=="flight" and not Hunt.taken(j,i),"No credit before impact")
        e.tick(time*.52)
        check(s.reason=="hit" and Hunt.taken(j,i) and Hunt.mark(j.learning.memory)==3 and j.learning.sword==0,"Compensated arrow strikes the animal")
        check("won_"+beast.id not in j.learning.memory,"A shot never teaches automatic parrying")
        e.tick(.9)
        press(0)
        r.rewind()
        check("weak_bow" not in r.discoveries and not Hunt.taken(r.journey,i) and Hunt.mark(r.journey.learning.memory)==3,"Hunting survives rewind, equipment and prey reset")
    for wait in [2.44,3.1]:
        var s := clearing(0,true)
        press(3)
        e.tick(wait)
        press(0)
        e.tick(1.)
        check(s.get("reason")=="seen" and s.credit==1 and not Hunt.taken(r.journey,0),"Moving into or during a watch spooks the quarry")
        press(0)
    var state := clearing(1,true)
    press(3)
    press(0)
    e.tick(.68)
    press(1)
    drag_sight(Hunt.CENTRE)
    press(0)
    e.tick(1.)
    check(state.reason=="miss" and state.credit==1 and not Hunt.taken(r.journey,1),"A long, flat shot falls short")
    e.tick(1.)
    press(0)
    state=clearing(2,false)
    r.journey.day.hp=1
    press(2)
    scene._process(2.)
    check(r.journey.day.hp==0 and not scene.combat.visible and not e.visible and not r.field_battle(),"A fatal fox attack never shows the gate duel")
    scene.wake()
    state=clearing(2,true)
    press(3)
    press(0)
    e.tick(.61)
    press(1)
    press(0)
    r.journey.day.minutes=r.journey.day.LIMIT-.05
    scene._process(.1)
    check(not e.visible and not Hunt.taken(r.journey,2) and Hunt.mark(r.journey.learning.memory)==0,"Catastrophe interrupts an arrow in flight")
    scene.wake()

func crossing() -> void:
    # Walk the tightest squeeze beside the wagon at beginner speed.
    # A mistimed crossing is dangerous even with master footwork.
    Preview.setup(scene,4,false)
    var j := r.journey
    j.witness("quiet_steps","Serah","")
    r.travel(Route.Watch.CAMP)
    r.arrive(Vector2(1904,784),2)
    r.watch.advance(j,r.point,6.)
    for goal in [Vector2(1936,784),Vector2(2036,684),Vector2(2104,684),Vector2(2160,628)]:
        for frame in 240:
            if r.point.distance_to(goal)<1. or r.duel: break
            r.tick(1./30.,r.point.direction_to(goal),true)
        check(not r.duel and r.point.distance_to(goal)<1.,"The east gate has a playable gap at "+str(goal))
        if r.duel: return
    check(Lessons.quiet(j.learning.memory)>1 and Lessons.quiet(j.learning.memory)<=3,"Passes teach once per guard")

func watch() -> void:
    for role in 2:
        Preview.setup(scene,4,false)
        var j := r.journey
        j.player=role
        var m := j.learning.memory
        m.quiet_steps=true
        r.travel(Route.Watch.CAMP)
        scene.refresh()
        var w := r.watch
        check(r.crouched() and w!=null,"Crouch on arrival")
        for stage in w.stages:
            var clear := true
            for x in range(-100,101,5):
                for y in range(-36,17,4):
                    if not r.can_stand(stage+Vector2(x,y),false): clear=false
            check(clear,"Fight and reinforcements stand on clear ground at "+str(stage))
        tap(scene.hud.steps_button().get_center())
        check(not r.crouched(),"Stand on touch")
        var behind := Vector2(384,1080)
        check(w.check(j,behind,1.,false)=="Heard","Walking behind a guard can still make noise")
        key(KEY_C)
        check(r.crouched() and w.check(j,behind,1.,false)=="","Crouch behind the scout")
        var earned := Lessons.quiet(m)
        w.check(j,behind,1.,false)
        check(earned==1 and Lessons.quiet(m)==earned,"No repeated marks for one watchman")
        button(JOY_BUTTON_X)
        check(not r.crouched(),"Controller toggles stance")
        key(KEY_C)
        m.sneaking=12
        w.sound(j,behind,false)
        check(w.radius<30.,"Practice reduces the audible radius")
        var mark := Vector2(384,980)
        check(w.sees(w.posts.scout,mark) and r.can_stand(mark,false),"The visible fan covers the road")
        var cover := Vector2(1980,672)
        var origin := Vector2(1980,716)
        var far_side := Vector2(1980,644)
        var test_fan := {"cone":w.cone(origin,0,120)}
        check(r.can_stand(origin,false) and r.can_stand(far_side,false) and not r.can_stand(cover,false)
            and not w.sees(test_fan,far_side),"The wagon breaks the sight line")
        r.arrive(mark,0)
        if role==1:
            j.learning.sword=12
            m.slash=true
            m.bandit_reads=4
            key(KEY_K)
        scene._process(.02)
        check(r.duel!=null and r.duel.foe==Route.Duel.BANDIT and not scene.hud.journal,"Standing in sight triggers an alarm even in the book")
        if not r.duel: continue
        r.tick(4.65,Vector2.ZERO,false)
        if role==0:
            check(j.day.ending==Lessons.book.alarm.caught and m.bandit_reads==1 and "won_bandit" not in m,"Two strikes defeat a beginner")
        else:
            check(r.duel.result=="victory" and j.day.hp>0 and m.won_bandit,"A trained veteran can defeat one guard")
            r.tick(2.,Vector2.ZERO,false)
            check(j.day.ending==Lessons.book.alarm.surrounded and "orders" not in j.facts and "rescued" not in j.facts,"The alarm still ends the attempt")
        r.rewind()
        check(r.watch==null and Route.Watch.STATE not in r.discoveries and Lessons.quiet(r.journey.learning.memory)==12,"Rewind clears only the camp state")

func senses() -> void:
    Preview.setup(scene,4,false)
    var j := r.journey
    var m := j.learning.memory
    var eye := Route.Sense.button(scene.get_viewport_rect().size).get_center()
    key(KEY_Q)
    check(not Route.Sense.active(j) and Route.Sense.STATE not in j.facts,"No overlay before Toren")
    r.travel("village_bellhollow")
    r.arrive(r.journey.spot("toren"),0)
    key(KEY_E)
    check(Route.Sense.learned(j) and not Route.Sense.active(j),"Learn at the market without starting the clock")
    tap(eye)
    check(Route.Sense.active(j) and Route.Sense.clock(j)==Vector2(3,12),"Short first glimpse")
    scene._process(2.)
    key(KEY_Q)
    check(Route.Sense.clock(j)==Vector2(1,12),"Cannot refresh an active glimpse")
    scene._process(2.)
    tap(eye)
    check(not Route.Sense.active(j) and Route.Sense.clock(j)==Vector2(0,11),"Cooldown consumes only time after the glimpse")
    scene._process(11.)
    button(JOY_BUTTON_RIGHT_SHOULDER)
    check(Route.Sense.active(j),"Controller can reactivate after rest")
    r.rewind()
    j=r.journey
    check(Route.Sense.learned(j) and Route.Sense.clock(j)==Vector2.ZERO,"Remember Toren, clear the current pulse")
    m.quarry_seen=true
    r.travel("village_bellhollow")
    r.arrive(r.journey.spot("toren"),0)
    key(KEY_E)
    key(KEY_Q)
    check(Route.Sense.clock(j)==Vector2(5,9),"Advanced lesson lasts longer and recharges faster")
    r.travel(j.HOLLOW)
    r.arrive(j.sites.spring,0)
    check(Route.Amulet.signal_site(r)=="","Focus cannot grant magic")
    m.amulet_witch=true
    check(Route.Amulet.signal_site(r)=="spring" and "pulse_spring" not in m,"A magic trace does not complete the reading")

func gate_alarm() -> void:
    for focused in [false,true]:
        Preview.setup(scene,0,false)
        var j := r.journey
        j.player=int(focused)
        if focused: j.learning.memory.toren=true
        tap(scene.hud.method_box(0).get_center())
        scene._process(.05)
        key(KEY_Q)
        check(Route.Sense.active(j)==focused,"The sentry can be studied after Toren")
        scene.hud.stick=Vector2.UP
        for n in 25:
            scene._process(1./30.)
            if r.duel: break
        check(r.duel and r.duel.foe==Route.Duel.SENTRY and r.duel.feedback.begins_with("Heard"),"Rushing the sentry starts the existing duel")
        check("path_open" not in j.facts and Route.Gate.STEPS not in j.facts and "weak_bow" not in j.facts,"An alarm cannot grant the passage or bow")
    Preview.setup(scene,0,false)
    var j := r.journey
    j.learning.memory.quiet_steps=true
    j.learning.memory.sneaking=12
    key(KEY_E)
    scene._process(.04)
    scene.hud.stick=Vector2.LEFT
    for n in 15: scene._process(1./30.)
    scene.hud.stick=Vector2.UP
    for n in 25:
        scene._process(1./30.)
        if r.duel: break
    check(r.duel and r.duel.feedback.begins_with("Spotted"),"An unseen cone catches even a master on his blind approach")

func wary_quarry() -> void:
    var e=scene.exercises
    for species in 3:
        var s := clearing(species,true,species%2)
        var j := r.journey
        var m := j.learning.memory
        press(3)
        tap(e.position+e.EYE.get_center())
        check(Route.Sense.active(j) and s.cover==0 and s.move==0.,"Touch glimpse does not move the hunter")
        tap(e.position+Hunt.STOPS[1])
        e.tick(.6)
        check(s.cover==1 and Lessons.quiet(m)==1,"Reach a hide, practise Sneaking")
        e.tick(2.6)
        check(s.phase=="stalk" and Hunt.attention(s,m)<0.,"Brush conceals a stationary hunter")
        e.tick(1.7)
        key(KEY_C)
        press(0)
        e.tick(.4)
        check(s.get("reason")=="heard" and not Hunt.taken(j,species),"An exposed footfall can spook feeding quarry")
        e.tick(.8)
        press(0)
        s=clearing(species,false)
        press(0)
        e.tick(3.1)
        check(s.get("reason")=="seen" and not Hunt.taken(r.journey,species),"An exposed observer is visible without a bow")
        e.tick(.8)
        press(0)

func skill_loops() -> void:
    var j := Route.Journey.new()
    j.learning.memory.passed_sword = 2
    j.learning.memory.pack = true
    for lap in 6:
        j.facts.wear_amulet = true
        j.day.bind_amulet()
        j.witness("mill_done","Circuit","")
        j.witness("mill_done","Circuit","")
        if lap==0:
            check(j.learning.mana()==0,"Studying the wheel alone reveals no mana")
            j.learning.memory.amulet_witch=true
        check(j.learning.mana()==mini(10,4+lap*2),"One circuit per loop to ten MP")
        j.witness("shift","Shift","")
        j.witness("slash","Lesson","")
        check(Lessons.begin(j,"sword",true),"One Auto lesson after a shift")
        Lessons.finish(j,true)
        var before := j.day.minutes
        check(not Lessons.begin(j,"sword",true) and before==j.day.minutes,"A capped Auto lesson costs nothing")
        var guard := Route.Duel.new("sentry")
        for tick in 900:
            if guard.result!="" or j.day.hp==0: break
            guard.step(1./60.,j)
        if lap<2: check(j.day.hp==0,"Even Serah’s lesson cannot skip early defeats")
        if lap==2: check(guard.result=="victory","A trained hero can win on the third loop")
        check(j.learning.sword==2*(lap+1),"Watch, Auto and combat share two marks")
        check(j.learning.familiarity()==mini(100,(lap+1)*20),"Even a fully trained life can teach this foe")
        var next := Route.Journey.new()
        next.learning = j.learning
        j = next

func long_practice() -> void:
    Preview.setup(scene,4,false)
    var m := r.journey.learning.memory
    for key_name in ["quiet_steps","slash","toren_master","toren","won_boar","spring","watch","hoof","reed_gap"]:
        m[key_name] = true
    check(Route.Amulet.sense({"amulet_witch":true,"pulse_spring":true,"focus_drills":1})==3,"Keep older amulet readings")
    for lap in range(1,7):
        var j := r.journey
        check(j.bound() and j.exchanges.is_empty(),"Fresh allowances after real rewind")
        if lap==1:
            check(not Lessons.eligible(j,"mana_control"),"No channel before the witch")
            r.travel(j.regions.witch)
            r.arrive(j.sites.witch,0)
            Route.Amulet.use(r,"witch",true)
            check(j.learning.mana()==1 and not Lessons.eligible(j,"mana_control"),"Find the mill before practising")
            j.witness("mill_done","Circuit","")
        if lap in [2,3]:
            scene.refresh()
            var e = scene.exercises
            e.open("course","mana_control")
            var fee := Lessons.minutes(j,"mana_control")
            var before := j.day.minutes
            press(0)
            check(e.mode=="drill","Control practice with touch")
            if e.mode!="drill": return
            for k in 3:
                var state: Dictionary = j.facts[Lessons.SESSION]
                check(not Drills.good(state,0.,0),"Missing the arc gives no credit")
                e.tick(e.cooldown+fposmod(Drills.channel(k)+PI*.5,TAU)/(1.7+.25*k))
                press(0)
            check(e.mode=="result" and e.hint=="3 / 3" and j.day.minutes==before+fee,"Release on all three arcs for one fee")
            press(0)
        if lap==4:
            check(Lessons.begin(j,"mana_control",true),"Two manual lessons unlock Auto")
            Lessons.finish(j,true)
        j.witness("mill_done","Circuit","")
        for repeat in 14:
            Route.Amulet.practise(j)
            j.learning.study_circuit(j)
            Lessons.teach_steps(j,2)
            Lessons.teach_parry(j)
            Lessons.add_trail(j,3)
            j.train_blade()
            j.learning.examine("specimen_%d"%repeat,j)
        for species in Lessons.book.animals.size():
            j.facts[Lessons.HUNT] = {"animal":species,"cover":1}
            Hunt.finish(j,"hit")
            j.facts.erase(Lessons.HUNT)
        var before_auto := j.day.minutes
        check(not Lessons.begin(j,"mana_control",true) and before_auto==j.day.minutes,"No charge for capped Auto")
        check(Lessons.trail_xp(m)==12*lap and Route.Sense.duration(j).y==9-floori(lap*12/18.),"Trail practice makes Focus recover faster")
        var expected := {"sword":lap*2,"tracking":4+floori(lap*12/9.),"sneaking":lap*2,"hunting":mini(12,lap*3),
            "fungi":mini(4,lap),"mana_control":mini(4,lap),"magic_sense":mini(4,lap),"parry":lap*4}
        for id in expected:
            check(j.learning.score(id,j.facts)==expected[id],"Loop %d · %s within budget"%[lap,id])
            var points := j.learning.points(id,j.facts)
            check(points>0 and points<=100 and (points==100)==(expected[id]==j.learning.limit(id)),"Hundred-point scale for "+id)
            if lap==6: check(expected[id]==j.learning.limit(id),"Reach full "+id)
        r.rewind()

func blade_limits() -> void:
    var j := Route.Journey.new()
    j.learning.sword=7
    j.learning.memory.blade_progress=7
    var guard := Route.Duel.new(Route.Duel.SENTRY)
    guard.hit(j,1,"Cut")
    guard.hit(j,1,"Cut")
    guard.hit(j,1,"Cut")
    check(j.learning.points("sword",{})==66 and j.learning.familiarity()==20,"Serah limits general technique alone")
    j.learning.memory.slash=true
    check(j.train_blade() and j.learning.points("sword",{})==75 and j.learning.valid_progress(),"Finish a partial rank before the master's lesson")
    check(j.learning.familiarity()==20 and not j.train_blade(),"A drill cannot teach an opponent")
    j.learning.sword=11
    j.learning.memory.blade_progress=8
    j.exchanges.clear()
    check(j.train_blade() and j.learning.points("sword",{})==100 and j.learning.valid_progress(),"Last drill stops exactly at 100")
    check(Route.Journey.new().learning.familiarity()==0,"New Game starts with no prior encounters")

func run() -> void:
    root.add_child(scene)
    blade_limits()
    scene.set_process(false)
    skill_loops()
    novice()
    gate_progression(0,30)
    gate_progression(1,120)
    trained()
    fieldwork()
    for role in 2: amulet(role)
    training()
    defence()
    hunting()
    crossing()
    watch()
    senses()
    gate_alarm()
    wary_quarry()
    long_practice()
    var theme: String = scene.Soundscape.HOLLOW_THEME
    scene.free()
    # The optional Hollow stream is loaded at runtime. The mixer can
    # hold it for several updates after the last combat crossfade.
    var deadline := Time.get_ticks_msec()+2000
    while ResourceLoader.has_cached(theme) and Time.get_ticks_msec()<deadline:
        await process_frame
    check(not ResourceLoader.has_cached(theme),"Mixer released the Hollow music after the final duel")
    print("Skill and clock checks: ",checks,", failures: ",errors)
    quit(1 if errors else 0)
