extends SceneTree
## Use real controls and the running scene. No disk or orchard save fixtures.
const Preview := preload("res://field/practice_preview.gd")
const Route := Preview.Route
const Signs := preload("res://field/practice/signs.gd")
const Spear := preload("res://field/practice/spear.gd")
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
    check(r.duel.health==9 and j.learning.sword==0 and r.duel.strikes==1,"Slow first wind-up")
    check(is_equal_approx(j.day.minutes,start+9.86),"Pay seven minutes once at commitment")
    scene._process(1.68)
    check(r.duel.blade_frame() in [8,9] and not r.duel.power and j.learning.sword==0,"Plain cut, no credit on the backswing")
    scene._process(.11)
    check(r.duel.health==8 and j.learning.sword==1 and r.duel.blade_frame()==10,"Credit on the contact frame")
    scene._process(2.)
    check(j.day.hp==4,"Automatic exchange hurts a novice")
    scene._process(7.95)
    check(j.day.hp==0 and not j.day.ending.is_empty() and "path_open" not in j.facts,"Defeat")
    key(KEY_E)
    j = r.journey
    check(r.in_hollow() and j.bound() and j.current("rescue").id=="hide" and j.day.hp==6 and j.day.minutes==0.,"Fresh body at the clasp")
    check(j.learning.sword==2 and j.tracking()==1 and j.learning.loops==1 and not r.duel,"Memory survives defeat")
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
        var d := Route.Duel.new(Route.Duel.SENTRY)
        j.day.bind_amulet()
        var parried := false
        var impacts := 0
        var spent := 0.
        var aligned := true
        while d.result=="" and j.day.hp>0 and spent<15.:
            j.day.spend(dt)
            spent+=dt
            var rest := dt
            while rest>0. and j.day.hp>0:
                var delta := minf(rest,1./60.)
                var hp := j.day.hp
                var health := d.health
                d.step(delta,j)
                if d.health<health:
                    aligned = aligned and d.blade_frame()==10 and not d.power
                    if d.counter>0.: parried = Spear.pose(d)==29
                if hp>j.day.hp:
                    impacts+=1
                    aligned = aligned and Spear.pose(d)==12
                rest-=delta
        var label := "%d marks, %d FPS"%[attempt*2,fps]
        check(aligned and d.health==[6,5,1,0,0][attempt],"Contacts and sentry health at "+label)
        check(j.day.minutes<previous,"Quicker route at "+label)
        previous = j.day.minutes
        check(j.learning.sword==mini(8,2*attempt+2),"Bounded practice at "+label)
        if attempt<3:
            check(impacts==3 and j.day.hp==0 and spent>12.,"Three lethal thrusts at "+label)
        else:
            check(d.result=="victory" and j.day.hp==6 and (parried if attempt==3 else spent<3.),"Trained win at "+label)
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
    check(r.duel.health==3 and j.learning.sword==11 and r.duel.power,"Automatic Power Slash")
    scene._process(1.9)
    check(not r.duel and j.area=="forest_path" and "path_open" in j.facts,"Power Slash takes gate")
    check(j.logbook[0].note==r.pass_step().crossing.fight_note,"Log the correct method")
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
    scene._process(8.)
    check("boar" in j.facts and r.near()!="boar" and j.learning.sword==4,"One boar per loop")

func fieldwork() -> void:
    Preview.setup(scene,4,false)
    var j := r.journey
    var learn := j.learning
    var start := j.day.minutes
    for i in 3:
        key(KEY_E)
        key(KEY_E)
    check(learn.sword==4 and j.day.minutes==start+60,"Two camp drills")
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
    scene.refresh()
    check(scene.stage.scenery.kit.mycology==2,"The same field props gain colour")
    r.interact(2)
    check(learn.fungi==3 and j.day.hp==4,"Risky taste costs health")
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
    r.interact(0)
    check(j.learning.sword==0 and not j.day.ending.is_empty(),"No last-second lesson")
    Preview.setup(scene,4,false)
    j = r.journey
    r.arrive(j.sites.watch,0)
    check(scene.hud.time_label("watch")=="~10.8 min","Show both the live search and the fee in the estimate")
    j.day.minutes = j.day.LIMIT-6.
    r.interact()
    check(r.action=="watch" and r.price("watch")==8,"Known cost before reading the prints")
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
    check(j.learning.score("magic_sense",j.facts)==2 and j.day.minutes==start+3. and "spring" not in j.facts,"Focus without filling the flasks")
    check(Route.Amulet.use(r,"focus",true)=="" and j.day.minutes==start+3.,"No duplicate practice")
    r.travel("wizard_tower_inner")
    r.arrive(j.sites.vane,0)
    scene.refresh()
    check(Route.Amulet.contact(r)=="" and Route.Amulet.use(r,"vane",true)=="","No early Vane reveal")
    j.facts.authorization = true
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
    check(j.learning.score("magic_sense",j.facts)==2 and "amulet_witch" not in j.facts and "amulet_vane" in j.learning.memory,"Remember the lesson, reset the witch")
    r.travel("witch_clearing")
    r.arrive(j.sites.witch,0)
    j.day.minutes = j.day.LIMIT-1.
    check(Route.Amulet.use(r,"witch",false)=="" and j.day.ending!="" and "amulet_witch" not in j.facts,"Deadline before lesson")

func run() -> void:
    root.add_child(scene)
    scene.set_process(false)
    novice()
    gate_progression(0,30)
    gate_progression(1,120)
    trained()
    fieldwork()
    for role in 2: amulet(role)
    print("Skill and clock checks: ",checks,", failures: ",errors)
    quit(1 if errors else 0)
