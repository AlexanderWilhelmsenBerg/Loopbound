extends SceneTree
## Non-persistent integration checks in the actual playable field.
## With a display driver, pass a directory after -- to record these checks.
const Preview := preload("res://field/gate_preview.gd")
const Field := preload("res://field/hollow.tscn")
const Route := preload("res://field/route.gd")
const Gate := Route.Gate
const Guard := preload("res://field/guard_turn.gd")
const Spear := preload("res://field/practice/spear.gd")
const DT := 1.0/30
var game := Field.instantiate()
var errors := 0
var folder := ""
var frame := 0
var movie := false

func _initialize() -> void:
    run.call_deferred()

func check(ok: bool, description: String) -> void:
    if not ok:
        errors += 1
        push_error(description)

func key(code: Key) -> void:
    var event := InputEventKey.new()
    event.keycode = code
    event.pressed = true
    game._unhandled_input(event)

func button(code: JoyButton) -> void:
    var event := InputEventJoypadButton.new()
    event.button_index = code
    event.pressed = true
    game._unhandled_input(event)

func tap(pos: Vector2) -> void:
    var event := InputEventScreenTouch.new()
    event.position = pos
    event.pressed = true
    game._unhandled_input(event)

func record(label := "") -> void:
    if folder=="" or (label=="" and not movie): return
    await RenderingServer.frame_post_draw
    var path := folder + "/" + (("%04d"%frame) if movie else label) + ".png"
    check(root.get_texture().get_image().save_png(path)==OK,path)
    frame += 1

func advance(n: int, label := "") -> void:
    for i in n:
        game._process(DT)
        await record(label if i==n-1 else "")

func passage(pair: bool, cast: bool) -> void:
    Preview.prepare(game,pair)
    var r: Route = game.route
    var j := r.journey
    var screen = game.hud
    var leads: Array = game.performance.leads
    check(r.can_stand(r.point,false) and r.has_partner()==pair,"Party at the gate")
    if not pair:
        check(r.near()=="sentry","Observation before passage")
        key(KEY_E)
        for n in 100:
            if r.action.is_empty(): break
            game._process(DT)
        check(r.near()=="pass" and "sentry" in j.facts,"Observe the sentry")
        key(KEY_E)
        key(KEY_RIGHT)
        key(KEY_E)
        check(screen.choosing and r.action=="" and "path_open" not in j.facts,"Locked spell")
        key(KEY_ESCAPE)
        check(not screen.choosing,"Back out of the choice")
        if cast: j.facts.altar = true
    if pair and cast:
        await journal()
    var entries := j.logbook.size()
    var place := r.point
    if pair:
        button(JOY_BUTTON_A)
        button(JOY_BUTTON_DPAD_RIGHT)
        button(JOY_BUTTON_B)
        check(not screen.choosing and r.action=="","Controller cancel")
        tap(game.get_viewport_rect().size-Vector2(48,50))
    else:
        key(KEY_E)
    check(screen.choosing,"Show crossing choices")
    if cast: key(KEY_RIGHT)
    await advance(24,"choice-"+str(pair))
    check(r.point==place,"No movement in selection")
    if pair: tap(screen.method_box(int(cast)).get_center())
    else: key(KEY_E)
    check(r.gate!=null and r.action=="pass" and not screen.choosing,"Commit crossing")
    if not r.gate: return
    var touch := InputEventScreenTouch.new()
    touch.position = Vector2(90,261)
    touch.pressed = true
    game._unhandled_input(touch)
    check(screen.finger==-1,"Ignore stick during the approach")
    if not cast and folder=="":
        for n in 600: game._process(DT)
        check(r.manual_gate() and r.gate.steps.at==Gate.STAND and not r.duel,"Both can wait through two complete patrol cycles")
        if not r.gate: return
    var crossed := false
    var saw_cast := false
    var saw_flare := false
    var seen := {}
    var moved := false
    for i in 230:
        check(not r.revisit("orchard_row") and r.interact()=="","No interruptions")
        check(("path_open" in j.facts)==pair and j.logbook.size()==entries,"No early credit")
        if not cast and r.manual_gate() and fposmod(r.action_time,Gate.CYCLE)>=2.9 and r.gate.east(r.action_time) and not moved:
            check(r.gate.steps.at==Gate.STAND,"A distracted sentry cannot move the player")
            touch.position=Vector2(59,game.get_viewport_rect().size.y-89)
            touch.pressed=true
            game.hud.touch=true
            game._unhandled_input(touch)
            check(screen.stick.y<-.7,"Hold the stick to sneak through")
            moved=true
        game._process(DT)
        if not r.gate: break
        if not r.performing(): continue
        var t := r.action_time
        var label := ""
        for who in (2 if pair else 1):
            var lead = leads[who]
            check(lead.visible,"Visible actor")
            if lead.pose=="Evocation":
                check(cast and lead.spells.size()==1 and lead.spells[0].target+lead.position==Gate.BRAZIER,"Aimed cast")
                if who==int(pair): saw_cast = true
            elif (cast and t>r.gate.crossing_time(who)) or (not cast and moved):
                check(lead.pose=="Sneak" and lead.spells.is_empty(),"Sneak after cast")
                if who==int(pair) and lead.position.y<Gate.POST.y-20: crossed = true
                check(lead.position.distance_to(r.gate.guard(t))>18,"Clear the guard")
                if lead.position.y<940: check(lead.position.x>=428 and lead.position.x<=469,"Inside the doorway")
        if not pair: check(not leads[1].visible,"No Wren during the raid")
        if game.lighting.flash>0.6: saw_flare = true
        if i==12:
            touch.pressed = false
            game._unhandled_input(touch)
            key(KEY_J)
        check(not screen.journal,"Do not interrupt the crossing")
        for mark in [0.3,0.93,1.33,2.0,2.8,3.4,4.4,5.1]:
            if t>=mark and not seen.has(mark):
                seen[mark] = true
                label = ("duo-" if pair else "solo-")+str(mark)
        await record(label)
    check(crossed and saw_cast==cast and saw_flare==cast,"Complete choreography")
    check(j.area=="forest_path" and "path_open" in j.facts and r.action=="","Forest arrival")
    check("weak_bow" not in j.facts,"Bypassing the sentry leaves the bow with him")
    check(j.logbook.size()==entries+int(not pair),"One entry per discovery")
    check(screen.finger==-1 and screen.stick.is_zero_approx(),"No retained touch after crossing")
    check(r.has_partner()==pair and game.camera.zoom==Vector2.ONE,"Restore view and party")
    await advance(22,"arrival-"+str(pair))

func journal() -> void:
    var r: Route = game.route
    var screen = game.hud
    var actors: Array = game.performance.leads
    var here := r.point
    var second: Vector2 = game.follower
    key(KEY_J)
    key(KEY_RIGHT)
    key(KEY_RIGHT)
    await advance(38,"notes")
    check(screen.journal and screen.book.tab==2 and screen.book.writers[1].visible,"Two writing poses in Notes")
    check(r.point==here and game.follower==second,"Notes pause field movement")
    key(KEY_ESCAPE)
    await advance(18,"writing")
    check(actors[0].visible and actors[1].visible and actors[0].pose=="Write" and actors[1].pose=="Write","Write together")
    await advance(45,"idle")
    check(not actors[0].visible and not actors[1].visible,"Rejoin normal locomotion")
    button(JOY_BUTTON_Y)
    button(JOY_BUTTON_B)
    game.hud.stick = Vector2.RIGHT
    game._process(DT)
    check(game.performance.writing==0,"Movement breaks out of writing")
    game.hud.stick = Vector2.ZERO

func floors() -> void:
    game.hud.timeout = 0
    var r: Route = game.route
    r.travel("amulet_hollow")
    game.refresh()
    for above in [true,false]:
        r.arrive(Vector2(2210,1360) if above else Vector2(2500,1465),2 if above else 0)
        game.place_follower()
        for i in (145 if above else 58):
            r.move(Vector2(2,0) if above else Vector2(0,-2))
            game.update_wren(DT)
            game.update_wren(DT)
        game.refresh()
        check(game.partner.visible and game.wren_upper==above,"Remember Wren's floor")
        check((game.partner.z_index>game.deck.z_index)==above,"Respect the deck")
        check((game.projected_follower().y>game.follower.y)==above,"Match sag to the upper deck")
        await record("bridge-"+str(above))
    for site in ["thorns","return"]:
        r.arrive(Route.SITES[site][0],0)
        game.last_leader = r.point
        game.interact()
        check(r.point.distance_to(game.follower)>18 and r.can_stand(game.follower,false),
            "Companion clears the exit at "+site)

func authoring() -> void:
    var j: Route.Journey = game.route.journey
    var library = game.performance.leads[0]
    var facts := {}
    for quest in j.quests.values():
        for step in quest.steps:
            facts[step.id] = true
            if not step.has("pose"): continue
            check(step.pose in library.EXTRA,"Field pose "+step.id)
            var options: Array = library.Spell.TYPES.get(step.pose,["None"])
            check(step.get("variant",0)>=0 and step.get("variant",0)<options.size(),"Variant "+step.id)
    for area in j.areas.values():
        if area.has("fire"):
            check(area.fire.lit_by in facts and area.fire.at.size()==2,"Map fire references an objective")
    for fact in game.route.pass_step().crossing.sources:
        check(fact in facts or fact in Route.SITES,"Known Evocation source "+fact)

func schools() -> void:
    var r: Route = game.route
    var j := r.journey
    for id in ["hollow_glyph_words","scroll_life","scroll_evocation","scroll_manaControl",
            "scroll_magitek","scroll_transmutation","scroll_manaFusion"]:
        j.facts.clear()
        j.logbook.clear()
        var quest: Dictionary = j.quests[id]
        var step: Dictionary = quest.steps[-1]
        for fact in quest.get("requires",[]): j.facts[fact] = true
        for entry in quest.steps:
            if entry.id!=step.id: j.facts[entry.id] = true
        j.tracked = id
        r.travel(j.regions[step.site])
        r.arrive(j.sites[step.site],2)
        game.refresh()
        check(r.near()==step.site,"Available final step "+id)
        key(KEY_E)
        await advance(12,step.pose)
        var lead = game.performance.leads[0]
        check(lead.visible and lead.pose==step.pose and lead.spells.size()==1,"Cast "+id)
        check(step.id not in j.facts and not r.revisit("orchard_row"),"Unfinished "+id)
        key(KEY_J)
        var t := r.action_time
        game._process(DT)
        check(r.action_time==t,"Journal pauses "+id)
        key(KEY_ESCAPE)
        if step.id=="beacon_done":
            check(not r.can_stand(Vector2(777,169),false),"Bench excluded from approach")
            check(lead.spells[0].target + lead.position==r.fire_position(true),"Aim for the lamp")
            check(game.lighting.fire==Vector2.INF,"Dark until impact")
        await advance(18,step.pose+"-flight")
        await advance(13,step.pose+"-end")
        if step.id=="beacon_done":
            check(game.lighting.fire!=Vector2.INF,"Beacon catches fire")
            r.travel("forest_path")
            game.refresh()
            check(game.lighting.fire==Vector2.INF,"Leave fire at the ridge")
            r.travel("ridge_beacon")
            game.refresh()
            check(game.lighting.fire!=Vector2.INF,"Still burning on return")
        check(not lead.visible and step.id in j.facts and j.logbook.size()==1,"Resolve once "+id)

func watchman() -> void:
    var blades: Image = game.combat.HERO.get_image()
    for role in 2:
        var cuts := {}
        for i in range(6,15):
            var frame := blades.get_region(Rect2i(i*64,role*64,64,64))
            var bounds := frame.get_used_rect()
            check(bounds.size.y>42 and bounds.end.y<64 and bounds.end.x<64,"Complete sword cel")
            check(not cuts.has(frame.get_data()),"Nine distinct sword poses")
            cuts[frame.get_data()] = true
            if i==10: check(bounds.end.x>=59,"Blade reaches the sentry on contact")
        # The armed pose must still have the field hero's eyes and hair.
        var actor: Image = game.Actor.FIELD[role].get_image()
        var face := actor.get_region(Rect2i(25,2*64+7,20,18))
        # Different import settings can bleed RGB into transparent pixels.
        var visible_match := true
        for x in 20:
            for y in 18:
                var a := face.get_pixel(x,y)
                var b := blades.get_pixel(17+x,role*64+7+y)
                if (a.a>0. or b.a>0.) and a!=b: visible_match=false
        check(visible_match,"Hero identity across the cut")
    var gate: Image = game.guard_turn.get_image()
    for stride in [0.,.2,.45,.7,1.]:
        var west := gate.get_region(Rect2i(Guard.source(stride,false,.6)))
        var east := gate.get_region(Rect2i(Guard.source(stride,true,.6)))
        east.flip_x()
        check(west.get_used_rect().size.y>44 and west.get_data()==east.get_data(),"Sentry faces the sight cone")
    check(Guard.source(0.,false,0.)!=Guard.source(0.,false,2.85),"Blink while guarding")
    check(Guard.source(1.,true,0.)!=Guard.source(.5,true,0.),"Stop marching when the sentry arrives")
    var atlas: Image = game.combat.enemy.get_image()
    var frames := {}
    for index in [0,7,10,12,17,21,24,26,29]:
        var cel := atlas.get_region(Rect2i(Spear.source(index)))
        var bounds := cel.get_used_rect()
        check(bounds.size.y>15 and Rect2i(Vector2i.ONE,Spear.SIZE-Vector2i(2,2)).encloses(bounds),
            "Sentry pose %d stays inside its frame"%index)
        var pixels := cel.get_data()
        check(not frames.has(pixels),"Distinct watch, windup, thrust, recovery, hit, fall and deflection")
        frames[pixels] = true
        if index==12:
            # Feet start 98 pixels apart. At contact the tip must reach
            # the hero's sleeve, without passing through the torso.
            var contact := 98-Spear.stride(index)+bounds.position.x-Spear.PIVOT.x
            check(contact>=0 and contact<=8,"Spear touches the hero on the damage frame")

func run() -> void:
    var args := OS.get_cmdline_user_args()
    if args.size()>0:
        folder = args[0]
        movie = args.size()>1 and args[1]=="movie"
        DirAccess.make_dir_recursive_absolute(folder)
    root.add_child(game)
    game.set_process(false)
    game.elapsed = 9.0
    game.hud.touch = false
    await process_frame
    await process_frame
    authoring()
    watchman()
    await passage(false,false)
    await passage(true,true)
    if folder=="":
        await passage(false,true)
        await passage(true,false)
    if not movie:
        await floors()
        await schools()
    print("West gate and journal failures: ",errors,". Frames: ",frame)
    quit(int(errors>0))
