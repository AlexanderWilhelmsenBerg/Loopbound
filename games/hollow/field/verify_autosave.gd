extends SceneTree
## Use only disposable files. A new scene is created for each relaunch.
const Field := preload("res://field/hollow.tscn")
const Game := preload("res://field/hollow.gd")
const Route := Game.Route
const Save := Game.Autosave
const Spear := preload("res://field/practice/spear.gd")
var prefix := "user://autosave-test-%d-%d"%[OS.get_process_id(),Time.get_ticks_usec()]
var game: Game
var errors := 0
var checks := 0

func _initialize() -> void:
    run.call_deferred()

func check(ok: bool, description: String) -> void:
    checks+=1
    if not ok:
        push_error(description)
        errors+=1

func key(code: Key) -> void:
    var event := InputEventKey.new()
    event.keycode = code
    event.pressed = true
    game._unhandled_input(event)

func tap(point: Vector2) -> void:
    var event := InputEventScreenTouch.new()
    event.position = point
    event.pressed = true
    game._unhandled_input(event)

func launch() -> void:
    if is_instance_valid(game): game.free()
    game = Field.instantiate()
    root.add_child(game)
    game.set_process(false)
    game.start_story(Save.new(prefix))
    check(game.story.scene=="title" and not game.playing,"Title before play")

func resume() -> void:
    launch()
    check(game.story.selected==1 and game.story.summary.name=="Wren","Continue offered for saved hero")
    key(KEY_ENTER)
    check(game.playing and game.route.journey.player==1,"Continue Wren")

func title_and_party() -> void:
    launch()
    tap(game.story.option(1).get_center())
    check(game.story.scene=="title" and game.saves.generation==0,"Continue disabled on first launch")
    key(KEY_E)
    key(KEY_RIGHT)
    key(KEY_E)
    check(game.playing and game.saves.generation>0,"Save on hero choice")
    game._process(1.)
    key(KEY_ENTER)
    resume()
    check(game.story.page==1 and not game.hud.visible and game.route.journey.day.minutes==0.,"Continue on the second narrator page")
    game._process(.5)
    var pad := InputEventJoypadButton.new()
    pad.button_index = JOY_BUTTON_A
    pad.pressed = true
    game._unhandled_input(pad)
    check(game.story.page==2,"Read with the controller")
    game._process(.5)
    pad.button_index = JOY_BUTTON_B
    game._unhandled_input(pad)
    resume()
    check(game.hud.visible and not game.story.visible,"Continue after the intro starts in the orchard")
    key(KEY_E)
    game._process(6.1)
    var disk := Route.new()
    check(Save.new(prefix).load_game(disk) and disk.has_partner() and disk.journey.day.minutes>6.,"Periodic save without exiting")
    game.route.move(Vector2(17.,0))
    game.update_wren(1./30.)
    var trail := game.wren_path.duplicate()
    var other := game.follower
    game.refresh()
    var at := game.route.point
    game.notification(Node.NOTIFICATION_APPLICATION_PAUSED)
    var saved_time := game.route.journey.day.minutes
    game._process(450.)
    check(game.route.journey.day.minutes==saved_time,"Background time does not count")
    check(Save.new(prefix).load_game(disk) and disk.point==at,"Suspend flushes position before exit")
    game.notification(Node.NOTIFICATION_APPLICATION_RESUMED)
    game.notification(Node.NOTIFICATION_APPLICATION_FOCUS_OUT)
    game._process(50.)
    check(game.route.journey.day.minutes==saved_time,"Inactive window holds the loop")
    game.notification(Node.NOTIFICATION_APPLICATION_FOCUS_IN)
    launch()
    var version := game.saves.generation
    game._process(400.)
    tap(game.story.option(0).get_center())
    check(game.story.scene=="replace" and game.story.selected==0,"Protect the save by default")
    key(KEY_ENTER)
    tap(game.story.option(0).get_center())
    tap(game.story.option(1).get_center())
    key(KEY_ESCAPE)
    check(game.story.scene=="title" and game.saves.generation==version,"Cancelling hero selection keeps the save")
    tap(game.story.option(1).get_center())
    check(game.route.journey.day.minutes==saved_time and game.route.point==at,"Resume at the exact minute and position")
    check(game.route.has_partner() and game.follower==other,"Restore the party")
    check(not trail.is_empty() and game.wren_path==trail,"Keep the companion path between floors")
    for site in ["baskets","hedge","raid"]:
        game.route.arrive(game.route.journey.sites[site],0)
        key(KEY_E)
        if site=="hedge":
            for i in 10: game._process(.05)
            resume()
            check(game.route.action=="hedge" and "search_hedgerow" not in game.route.discoveries,"Resume partial clue")
            for i in 60:
                if game.route.action.is_empty(): break
                game._process(.05)
    resume()
    check("baskets" in game.route.discoveries,"The optional crow exchange survives Continue")
    check(game.story.scene=="raid" and game.story.tile==1 and "Kestrel" in game.story.line,"Resume the correct kidnapping")
    game._process(.5)
    key(KEY_E)
    check(not game.story.visible and not game.route.has_partner(),"Resume the chase")

func trail_search() -> void:
    for site in ["gate","stile"]:
        game.route.arrive(game.route.journey.sites[site],1)
        key(KEY_E)
    game._process(.1)
    resume()
    check(game.route.action=="stile" and game.route.journey.visible_marks("old_stile").is_empty(),"Resume an unfinished search without tracks")
    for n in 45: game._process(.05)
    resume()
    var j := game.route.journey
    check(j.tracking()==1 and not j.visible_marks("old_stile").is_empty(),"Continue with the discovered trail")
    check(j.visible_marks("briar").is_empty() and j.tracking_tip(j.sites.stile)=="","No repeated lesson or future tracks")
    j.learning.memory.erase("old_stile")
    check(j.tracking()==1,"Older saves can infer the lesson from the finished quest step")

func field_music() -> WeakRef:
    launch()
    game.route.travel(Route.Journey.HOLLOW)
    game.story.hide()
    game.playing = true
    game.checkpoint()
    launch()
    check(game.route.in_hollow(),"The saved game opens in the Hollow")
    game._process(.25)
    check(not game.sound.hollow.playing,"Title stays silent even with the Hollow loaded")
    key(KEY_ENTER)
    game._process(.25)
    if not ResourceLoader.exists(Game.Soundscape.HOLLOW_THEME):
        check(not game.sound.hollow.playing,"No local music is a valid installation")
        return null
    check(game.sound.hollow.playing and game.sound.hollow.stream.loop,"Hollow music loops in play")
    var track := game.sound.hollow.get_stream_playback()
    game.refresh()
    game._process(.05)
    check(track==game.sound.hollow.get_stream_playback(),"Refreshing the field keeps the same playback")
    game.notification(Node.NOTIFICATION_APPLICATION_FOCUS_OUT)
    game.notification(Node.NOTIFICATION_APPLICATION_PAUSED)
    game.notification(Node.NOTIFICATION_APPLICATION_RESUMED)
    check(game.sound.hollow.stream_paused,"Still paused until the application regains focus")
    game.notification(Node.NOTIFICATION_APPLICATION_FOCUS_IN)
    check(not game.sound.hollow.stream_paused and track==game.sound.hollow.get_stream_playback(),"Resume without restarting")
    game.route.travel("orchard_row")
    game._process(.2)
    check(game.sound.hollow.playing and game.sound.hollow.volume_linear<Game.Soundscape.LEVEL,"Fade out on departure")
    game._process(1.)
    check(not game.sound.hollow.playing,"Music stops outside the Hollow")
    return weakref(track)

func binding_and_combat() -> void:
    var j := game.route.journey
    for step in j.quests.rescue.steps:
        if step.id=="search_hollow": break
        if step.id not in j.facts: j.complete(step)
    game.route.travel(j.HOLLOW)
    var oak: Vector2 = j.sites.moss+Vector2(8,24)
    game.route.arrive(oak,4)
    game.refresh()
    for beat in ["search_hollow","wear_amulet"]:
        key(KEY_E)
        for n in 7: game._process(.05)
        resume()
        check(game.route.ritual()==beat and is_equal_approx(game.route.action_time,.35),"Gesture resumes without reward")
        for n in 70:
            if game.route.action=="": break
            game._process(.05)
    j = game.route.journey
    check(j.bound() and j.clasp==oak and j.day.minutes==0.,"Binding happened once")
    game.route.arrive(j.sites.cover,0)
    key(KEY_E)
    game.route.arrive(Route.STANCES.pack,0)
    key(KEY_E)
    for n in 30: game._process(.05)
    resume()
    check(game.route.action=="pack" and "pack" not in game.route.discoveries,"Keep unfinished search")
    for n in 65: game._process(.05)
    j = game.route.journey
    j.learning.examine("camp_caps_inspect",j)
    j.credit("magic_sense",1)
    j.learning.drills = 1
    game.route.arrive(Vector2(2444,1360),2)
    game.route.upper = true
    var count := j.logbook.size()
    resume()
    j = game.route.journey
    check(game.route.upper and game.route.can_stand(game.route.point,true),"Continue on the high deck")
    check(j.learning.fungi==1 and j.learning.drills==1 and j.tracking()==1 and j.logbook.size()==count,"Skills, memory and journal")
    check(j.practice_left("fungi")==0 and j.practice_left("magic_sense")==0,"Continue keeps the per-skill allowances")
    game.route.arrive(Route.Gate.STAND,0)
    key(KEY_E)
    game._process(.1)
    resume()
    j = game.route.journey
    check(game.route.action=="sentry" and "sentry" not in j.facts,"Resume observation before the gate unlocks")
    var before_watch := j.day.minutes
    for i in 60:
        if game.route.action.is_empty(): break
        game._process(.05)
    check("sentry" in j.facts and absf(j.day.minutes-before_watch-17.9)<.06,"Finish the watch exactly once")
    key(KEY_E)
    tap(game.hud.method_box(2).get_center())
    game._process(2.1)
    resume()
    j = game.route.journey
    check(game.route.duel.span==4.5 and not game.route.duel.landed and j.learning.points("sword",{})==0 and j.learning.familiarity()==0,"Resume before the first cut lands")
    check(game.route.duel.sentry_line()=="orders","Resume the opening on the combat clock")
    game._process(5.26)
    var before := game.route.duel
    var time := j.day.minutes
    resume()
    j = game.route.journey
    var after := game.route.duel
    check(after and j.day.hp==2 and after.health==before.health and after.time==before.time and after.landed==before.landed,"Resume combat between blows")
    check(after.sentry_line()=="","Continue does not replay a finished line")
    check(j.exchanges.sentry==2 and j.learning.points("sword",{})==2 and j.learning.familiarity()==20 and j.day.minutes==time,"No practice or time duplication")
    check(j.blade_remaining()==0 and not j.train_blade(),"Continue keeps the shared sword allowance")
    game._process(6.)
    resume()
    check(game.route.journey.day.hp==0 and game.route.journey.day.ending!="","Death survives exit")
    key(KEY_E)
    check("I died" in game.hud.message and game.hud.speaker=="wren","Wren questions the first return")
    game.hud.next_reply()
    check("crow" in game.hud.message and game.hud.speaker=="wren","Wren recalls the lookout after dying")
    resume()
    j = game.route.journey
    check(game.hud.Conversations.waking(j)=="crows" and "baskets" not in j.facts and "sentry" not in j.facts,
        "Dialogue memory survives Continue without completing the new encounter")
    check(j.learning.loops==1 and j.learning.points("sword",{})==2 and j.learning.familiarity()==20 and j.learning.fungi==1 and j.day.hp==6,"Waking carries practice exactly once")
    check(j.blade_remaining()==2,"Waking renews the allowance")
    check(j.day.anchored and game.route.point==oak and "pack" not in j.facts and j.current("rescue").id=="hide","Bound instead of orchard")
    for step in j.quests.rescue.steps:
        if step.id=="path_open": break
        if step.id not in j.facts: j.complete(step)
    game.route.arrive(Route.Gate.STAND,0)
    key(KEY_E)
    key(KEY_E)
    game._process(.04)
    resume()
    check(game.route.gate and game.route.pending.id=="path_open","Gate crossing resumed")
    for n in 40: game._process(.075)
    check(game.route.manual_gate() and game.route.gate.steps.at==Route.Gate.STAND,"Continue does not walk through the sentry")
    game.hud.stick=Vector2.UP
    for n in 21: game._process(.075)
    var halfway: Vector2=game.route.gate.steps.at
    game.checkpoint()
    resume()
    check(game.route.gate and game.route.gate.steps.at==halfway and halfway.y<Route.Gate.POST.y,"Continue on the far side of the sentry")
    game.hud.stick=Vector2.UP
    for n in 65: game._process(.075)
    check(game.route.journey.area=="forest_path","Crossing reaches the forest")
    resume()
    check(game.route.journey.area=="forest_path" and game.route.journey.visited.has(j.HOLLOW),"Visits and destination restored")
    game.route.arrive(Vector2(312,159)*3,0)
    check(not game.route.can_stand(game.route.point,false),"Former bend is off the new road")
    resume()
    check(game.route.can_stand(game.route.point,false) and game.route.point.distance_to(Vector2(312,159)*3)<32.,"Resume on the adjacent road after a repaint")

func recovery() -> void:
    var s := game.saves
    game.checkpoint()
    game.free()
    var bad := FileAccess.open(s.slot(s.generation),FileAccess.WRITE)
    bad.store_8(1)
    bad.close()
    launch()
    check(game.saves.message!="" and game.saves.generation==s.generation-1,"Torn write falls back to previous generation")
    key(KEY_ENTER)
    check(game.playing and game.route.journey.area=="forest_path","Recovery is playable")
    launch()
    key(KEY_LEFT)
    key(KEY_ENTER)
    key(KEY_RIGHT)
    key(KEY_ENTER)
    key(KEY_ENTER)
    launch()
    check(game.story.summary.name=="Kestrel" and game.route.journey.learning.loops==0 and game.route.journey.facts.is_empty(),"Confirmed New Game starts clean")
    key(KEY_ENTER)
    game._process(1.)
    check(game.story.page==0 and game.story.selected==0,"Kestrel sees the same shared promise")
    tap(game.story.SKIP.get_center())
    check(not game.story.visible and game.hud.visible,"Skip the whole prologue by touch")
    game.free()
    for n in 2:
        var file := FileAccess.open(s.slot(n),FileAccess.WRITE)
        file.store_buffer(PackedByteArray([1,2,3]))
        file.close()
    launch()
    check(game.story.summary.is_empty() and game.story.warning!="","No invalid Continue when both copies are bad")
    game.free()
    # A newer game must not be silently overwritten or make a new run unsavable.
    var payload := var_to_bytes({"version":Save.VERSION+1,"generation":21})
    var newer := FileAccess.open(s.slot(21),FileAccess.WRITE)
    newer.store_buffer(Save.checksum(payload))
    newer.store_buffer(payload)
    newer.close()
    launch()
    key(KEY_ENTER)
    check(game.story.scene=="replace" and game.saves.incompatible,"Require confirmation for an incompatible slot")
    key(KEY_ESCAPE)
    check(s.read_slot(s.slot(21)).generation==21,"Cancel keeps the newer save intact")
    key(KEY_ENTER)
    key(KEY_RIGHT)
    key(KEY_ENTER)
    key(KEY_ENTER)
    check(not game.saves.incompatible and game.saves.generation==22,"Save a confirmed replacement")
    launch()
    check(game.story.summary.name=="Kestrel" and game.story.selected==1,"Replacement supports Continue")
    game.free()
    for n in 2: DirAccess.remove_absolute(s.slot(n))

func moved_furniture() -> void:
    var r := Route.new()
    r.travel("bandit_camp")
    var old := Vector2(1073,821)
    r.arrive(old,2)
    r.journey.day.minutes = 97.
    r.journey.learning.fungi = 3
    check(not r.can_stand(old,false),"The moved bench covers a former standing place")
    var save := Save.new(prefix+"-furniture")
    check(save.store_game(r,"",Vector2.INF,false,0,[]),"Save an older district position")
    var resumed := Route.new()
    check(save.load_game(resumed) and resumed.journey.area=="bandit_camp","Continue at camp")
    check(resumed.can_stand(resumed.point,false) and resumed.point.distance_to(old)<50.,"Step clear of the bench")
    check(resumed.journey.day.minutes==97. and resumed.journey.learning.fungi==3,"Keep the clock and recognition")
    DirAccess.remove_absolute(save.slot(save.generation))

func quarry_return() -> void:
    var store := Save.new(prefix+"-quarry")
    for role in 2:
        var r := Route.new()
        r.journey = Route.Journey.new(role)
        r.travel("village_bellhollow")
        r.travel("slate_quarry")
        r.journey.clasp = Route.SPAWN
        r.journey.day.bind_amulet()
        r.discoveries = {"wear_amulet":true,"scroll_transmutation_lead":true,"scroll_transmutation_visit":true}
        # Build 41 allowed boots on top of the scale. A newer save can
        # deliberately be off the old path, high up on the west shelf.
        var feet := Vector2(441,313)*1.5 if role==0 else Vector2(150,138)*1.5
        r.arrive(feet,0)
        check(r.can_stand(feet,false)==(role==1),"Fixture on the scale or on a clear ledge")
        var resumed := Route.new()
        check(store.store_game(r,"",Vector2.INF,false,0,[]) and store.load_game(resumed),"Continue in the quarry")
        check(resumed.can_stand(resumed.point,false) and resumed.point.distance_to(feet)<45,"Keep valid feet or step off the furniture")
        if role==1: check(resumed.point==feet,"Keep the exact off-road position")
        check(resumed.retrace() and resumed.journey.area=="village_bellhollow" and resumed.point==r.journey.sites.quarry_road,"Restore return road from visited places")
        check(resumed.near()=="road/slate_quarry" and not resumed.revisit("old_mill"),"Open road back, unknown areas hidden")
        resumed.rewind()
        check(not resumed.revisit("slate_quarry"),"Rewind closes later roads")
    for i in 2: DirAccess.remove_absolute(store.slot(store.generation-i))

func village_memory() -> void:
    var store := Save.new(prefix+"-village")
    var r := Route.new()
    r.travel("forest_path")
    r.journey.clasp = Route.SPAWN
    r.journey.day.bind_amulet()
    r.discoveries = {"wear_amulet":true,"bess_lead":true,"charcoal_sign":true}
    for pair in [["patrol",Vector2(225,82)*3],["yew",Vector2(261,138)*3],["cart",Vector2(330,516)]]:
        r.point = pair[1]
        var walker := Route.new()
        check(store.store_game(r,"",Vector2.INF,false,0,[]),"Store the original Forest Path")
        var previous := store.read_slot(store.slot(store.generation))
        previous.erase("forest_layout")
        check(store.restore(walker,previous)
            and walker.can_stand(walker.point,false) and walker.point==walker.journey.sites[pair[0]]
            and walker.journey.day.minutes==r.journey.day.minutes and walker.discoveries==r.discoveries,
            "Restore a Forest Path walk beside "+str(pair[0]))
    r.journey.learning.memory.merge({"pack":true,"spring":true})
    r.arrive(r.journey.sites.deer_slot,0)
    r.interact()
    r.arrive(Vector2(350,198)*45./32.,0)
    var wood := Route.new()
    check(store.store_game(r,"",Vector2.INF,false,0,[]) and store.load_game(wood) and wood.point==r.point
        and wood.can_stand(wood.point,false) and wood.journey.day.minutes==r.journey.day.minutes
        and "deer_slot" in wood.journey.learning.memory,"Continue inside the learned glade")
    r.journey.day.minutes = 0
    var spot: Vector2 = r.journey.sites.yew
    var feet := spot+Vector2(22,-15)
    r.arrive(feet,0)
    r.interact()
    r.tick(.1,Vector2.ZERO,false)
    var pending := Route.new()
    check(r.action=="yew" and store.store_game(r,"",Vector2.INF,false,0,[]),"Save during the search for Bram")
    check(store.load_game(pending) and pending.point==feet and pending.action_time==r.action_time,"Preserve legal feet during the search")
    r.point = Vector2(88,184)*3
    check(store.store_game(r,"",Vector2.INF,false,0,[]) and store.load_game(pending) and pending.point==spot and pending.action=="yew","Resume an old search beside the moved yew")
    r.discoveries = {"wear_amulet":true,"bell_done":true,"bram":true,"bess_lead":true,"bound_wound":true}
    r.arrive(r.journey.sites.yew,0)
    r.interact()
    check(store.store_game(r,"",Vector2.INF,false,0,[]),"Save today's bell and Bram")
    var resumed := Route.new()
    check(store.load_game(resumed) and resumed.journey.day.minutes==10 and "road_signal" in resumed.discoveries,"Continue the actual cart trip")
    resumed.rewind()
    check(store.store_game(resumed,"",Vector2.INF,false,0,[]),"Save after the reset")
    check(store.load_game(r) and "road_signal" in r.journey.learning.memory and "bell_done" not in r.discoveries and "transport" not in r.discoveries,"Continue with knowledge only")
    r.travel("wizard_tower_inner")
    for step in r.journey.quests.rescue.steps:
        if step.id=="screening": break
        r.discoveries[step.id] = true
    r.discoveries.storm_lamp = true
    r.arrive(r.journey.sites.records,0)
    r.interact()
    for i in 10: r.tick(.1,Vector2.ZERO,false)
    check(r.action=="records" and "storm lamp" in r.pending.note,"Search the record after hearing Orren's account")
    check(store.store_game(r,"",Vector2.INF,false,0,[]) and store.load_game(resumed),"Resume during the tower search")
    var result := ""
    for i in 22:
        if resumed.action.is_empty(): break
        result = resumed.tick(.1,Vector2.ZERO,false)
    check("storm lamp" in result and resumed.journey.logbook.front().note==result,"The record keeps the same meaning after Continue")
    check("survey_seen" in resumed.journey.learning.memory,"Remember reading the survey")
    resumed.journey.learning.memory.erase("survey_seen")
    var old := Route.new()
    check(store.store_game(resumed,"",Vector2.INF,false,0,[]) and store.load_game(old),"Load an older tower record")
    old.rewind()
    check("survey_seen" in old.journey.learning.memory and "screening" not in old.discoveries,"The page survives, the objective resets")
    for i in 2: DirAccess.remove_absolute(store.slot(i))

func walking_neighbour() -> void:
    var store := Save.new(prefix+"-street")
    var r := Route.new()
    r.travel("village_bellhollow")
    r.journey.day.bind_amulet()
    r.journey.clasp = Route.SPAWN
    r.discoveries = {"wear_amulet":true}
    r.journey.day.minutes = 1450.25
    var at := r.journey.spot("nell")
    r.arrive(at,2)
    check(r.near()=="nell" and r.journey.streets.poses.nell.heading>=0,"Meet Nell on the second morning")
    check(store.store_game(r,"",Vector2.INF,false,0,[]),"Save mid-stride")
    var resumed := Route.new()
    check(store.load_game(resumed) and resumed.journey.spot("nell")==at and resumed.near()=="nell","Continue mid-stride")
    resumed.journey.day.spend(1.)
    check(resumed.journey.spot("nell").distance_to(at)>30,"Nell carries on walking")
    var old := store.read_slot(store.slot(store.generation))
    # Layout 3 predates the wagon bay. A player who saved on grass here
    # should step aside locally, keeping the same clock and knowledge.
    var bay_save := old.duplicate(true)
    var placements: Array = preload("res://field/scenery.gd").plan.fields.village_bellhollow
    var cart: Array = placements.filter(func(row): return row[0]=="road-cart")
    check(cart.size()==1,"The market road has one waiting cart")
    if cart.size()!=1: return
    bay_save.point = Vector2(cart[0][1],cart[0][2])
    var by_cart := Route.new()
    check(store.restore(by_cart,bay_save) and by_cart.point!=bay_save.point and
        by_cart.point.distance_to(bay_save.point)<64 and by_cart.can_stand(by_cart.point,false),
        "Continue beside the new cart")
    check(by_cart.journey.day.minutes==1450.25 and by_cart.journey.facts==resumed.journey.facts,
        "Shifting off the wagon spends no time and grants no facts")
    for item in placements:
        if item[0] not in ["fish-rail","hollyhock","stook","reed-basket","net"]: continue
        bay_save.point = Vector2(item[1],item[2])
        var walk := Route.new()
        check(store.restore(walk,bay_save) and walk.can_stand(walk.point,false)
            and walk.point.distance_to(bay_save.point)<64 and walk.journey.day.minutes==1450.25
            and walk.journey.facts==resumed.journey.facts,"Safe return beside "+str(item))
    for p in [Vector2(1013,1987),Vector2(1367,2023),Vector2(1366,2199),Vector2(1236,2199)]:
        bay_save.point = p
        var local := Route.new()
        check(store.restore(local,bay_save) and not local.can_stand(p,false)
            and local.can_stand(local.point,false) and local.point.distance_to(p)<50.
            and local.journey.day.minutes==1450.25 and local.journey.facts==resumed.journey.facts,
            "Continue beside Bell Court masonry or a moved counter at "+str(p))
    old.town_layout=2
    old.point=Vector2(7168,3570)
    old.trail=[Vector3(1058,2345,0)]
    var shifted := Route.new()
    check(store.restore(shifted,old) and shifted.can_stand(shifted.point,false),"Old Bellhollow resumes safely")
    check(store.trail.is_empty() and shifted.journey.spot("nell")==at and shifted.journey.day.minutes==1450.25,"Regroup while retaining village time")
    resumed.rewind()
    resumed.travel("village_bellhollow")
    check(resumed.journey.spot("nell")==resumed.journey.sites.nell-Vector2(0,21),"Reset returns Nell to the field")
    DirAccess.remove_absolute(store.slot(store.generation))

func amulet_memory() -> void:
    var store := Save.new(prefix+"-amulet")
    var r := Route.new()
    r.travel("witch_clearing")
    r.journey.clasp = Route.SPAWN
    r.journey.day.bind_amulet()
    r.discoveries.wear_amulet = true
    r.arrive(r.journey.sites.witch,0)
    Route.Amulet.use(r,"witch",false)
    # A prior build recorded the wheel in current facts alone.
    r.journey.facts.mill_done=true
    Route.Amulet.use(r,"remove",true)
    var resumed := Route.new()
    check(store.store_game(r,"",Vector2.INF,false,0,[]) and store.load_game(resumed),"Continue after unfastening")
    check(resumed.journey.day.hp==0 and resumed.journey.day.ending==Route.Amulet.book.remove.ending,"No escaping a confirmed removal")
    check(resumed.journey.learning.mana()==4,"Repair the current circuit on an older save")
    resumed.rewind()
    check(resumed.journey.learning.mana()==4 and "mill_done" not in resumed.journey.facts,"Keep capacity but reset the wheel")
    check(resumed.journey.learning.score("magic_sense",{})==1 and "amulet_remove" in resumed.journey.learning.memory,"Retained focus after Continue")
    check(resumed.point==Route.SPAWN and resumed.journey.day.hp==6 and resumed.journey.day.minutes==0.,"Clasp restored once")
    DirAccess.remove_absolute(store.slot(store.generation))

func previous_swing() -> void:
    # Build 33 could save a novice in the middle of a 1.72 second cut.
    var store := Save.new(prefix+"-swing")
    var r := Route.new()
    r.travel(r.journey.HOLLOW)
    r.arrive(Route.Gate.STAND,0)
    r.journey.day.bind_amulet()
    r.journey.clasp = Route.SPAWN
    r.discoveries.wear_amulet = true
    r.battle(Route.Duel.SENTRY)
    r.duel.time = 1.1
    r.duel.strikes = 1
    r.duel.swinging = true
    r.duel.age = .7
    r.duel.health = 9 # Pre-update sentry already in flight
    r.duel.span = 1.72
    r.duel.incoming = 2.15
    var resumed := Route.new()
    var ok := store.store_game(r,"",Vector2.INF,false,0,[]) and store.load_game(resumed)
    check(ok and resumed.duel.span==1.72,"Keep the old attack in flight")
    var snapshot := store.read_slot(store.slot(store.generation))
    snapshot.skills.sword=6
    var veteran := Route.new()
    check(store.restore(veteran,snapshot) and veteran.journey.learning.points("sword",{})==50
        and veteran.journey.learning.familiarity()==0,"Old blade ranks keep their value without invented encounters")
    snapshot.skills.memory.sentry_familiarity=101
    check(not store.restore(Route.new(),snapshot),"Reject familiarity beyond mastery")
    snapshot.skills.memory.sentry_familiarity=20
    snapshot.skills.memory.blade_progress=2
    check(store.restore(veteran,snapshot) and veteran.journey.learning.points("sword",{})==52
        and veteran.journey.learning.familiarity()==20,"Keep partial training between milestones")
    if ok:
        resumed.exchange(.18)
        check(resumed.duel.health==8 and resumed.journey.day.minutes==0. and resumed.journey.learning.points("sword",{})==1 and resumed.journey.learning.familiarity()==10,
            "An old cut lands without paying again")
        resumed.exchange(.9)
        check(resumed.duel.strikes==2 and resumed.journey.day.minutes==1. and resumed.duel.health==8,
            "Finish the legacy fight with its original cut price")
        resumed.exchange(1.10)
        check(resumed.journey.day.hp==4 and Spear.pose(resumed.duel)==12,
            "Show a legacy 2.85-second thrust even before the new four-second interval")
    DirAccess.remove_absolute(store.slot(store.generation))

func field_lessons() -> void:
    var store := Save.new(prefix+"-trail")
    var r := Route.new()
    r.travel(r.journey.HOLLOW)
    r.arrive(Route.Lessons.MOUTH,0)
    r.journey.clasp = Route.SPAWN
    r.journey.day.bind_amulet()
    r.discoveries.wear_amulet = true
    var m := r.journey.learning.memory
    m.toren = true
    m.pack = true
    m.spring = true
    m.passed_tracking = 1
    r.journey.facts.sentry_defeated = true
    check(Route.Lessons.begin(r.journey,"tracking",false),"Begin a paid lesson")
    var session: Dictionary = r.journey.facts[Route.Lessons.SESSION]
    session.round = 1
    session.hits = 1
    var resumed := Route.new()
    var ok := store.store_game(r,"",Vector2.INF,false,0,[]) and store.load_game(resumed)
    check(ok and resumed.journey.facts.get(Route.Lessons.SESSION)==session and resumed.journey.day.minutes==18.,"Keep the paid round, score and pattern")
    if not ok: return
    var j := resumed.journey
    check("won_sentry" in j.learning.memory and "won_boar" not in j.learning.memory,"A legacy victory counts only for that opponent")
    check("weak_bow" in j.facts and "found_bow" in j.learning.memory,"Upgrade an existing sentry victory to include the bow")
    j.facts.erase(Route.Lessons.SESSION)
    check(Route.Lessons.begin_hunt(j,2),"Follow the fox")
    Route.Lessons.choose_path(j,1)
    var hint := Route.Lessons.read_tracks(j)
    var after := Route.new()
    ok = store.store_game(resumed,"",Vector2.INF,false,0,[]) and store.load_game(after)
    check(ok and after.journey.facts.get(Route.Lessons.HUNT)==j.facts[Route.Lessons.HUNT],"Continue at the second fork")
    if ok:
        var restored := after.journey
        check(hint!="" and Route.Lessons.read_tracks(restored)==hint and restored.day.minutes==24.,"Reading a restored sign is free")
        after.rewind()
        check(Route.Lessons.HUNT not in after.journey.facts and Route.Lessons.trail_xp(after.journey.learning.memory)==3,"Rewind keeps the route learned, not the current fork")
    for i in 2: DirAccess.remove_absolute(store.slot(store.generation-i))

func save_hunt(store: Save, r: Route, phase: String) -> Route:
    var resumed := Route.new()
    var ok := store.store_game(r,"",Vector2.INF,false,0,[]) and store.load_game(resumed)
    check(ok and resumed.journey.facts[Route.Lessons.HUNT].get("phase","")==phase and resumed.journey.day.minutes==r.journey.day.minutes,"Resume without charging again at "+phase)
    return resumed if ok else r

func glade_hunt() -> void:
    var store := Save.new(prefix+"-hunt")
    var r := Route.new()
    r.travel(r.journey.HOLLOW)
    r.arrive(Route.Lessons.MOUTH,0)
    r.journey.clasp = Route.SPAWN
    r.journey.day.bind_amulet()
    r.discoveries.wear_amulet = true
    r.discoveries.path_open = true
    r.journey.learning.memory.merge({"toren":true,"spring":true,"pack":true,"passed_tracking":1})
    var hunt := Route.Lessons.HUNT
    Route.Sense.use(r.journey)
    Route.Sense.tick(r.journey,1.5)
    Route.Lessons.begin_hunt(r.journey,2)
    r.discoveries[hunt].fork=8
    r=save_hunt(store,r,"")
    check(Route.Sense.clock(r.journey)==Vector2(1.5,12),"Preserve an active glimpse on Continue")
    Route.Sense.tick(r.journey,4.)
    check(not Route.Hunt.start(r,false),"An open gate without victory supplies no bow")
    r.discoveries.weak_bow=true
    Route.Hunt.start(r,false)
    Route.Hunt.move(r.journey)
    Route.Hunt.tick(r,.25)
    r=save_hunt(store,r,"stalk")
    check(Route.Sense.clock(r.journey)==Vector2(0,9.5) and not Route.Sense.use(r.journey),"Continue does not reset Focus cooldown")
    Route.Hunt.tick(r,.4)
    Route.Hunt.draw_bow(r.journey)
    Route.Hunt.tick(r,.62)
    var s: Dictionary=r.discoveries[hunt]
    s.aim=Vector2(320,116)-Route.Hunt.drift(s.age,r.journey.learning.memory)
    r=save_hunt(store,r,"aim")
    Route.Hunt.loose(r.journey)
    Route.Hunt.tick(r,.45)
    r=save_hunt(store,r,"flight")
    check(r.discoveries[hunt].shot==Vector2(320,116) and not Route.Hunt.taken(r.journey,2),"Arrow remains in flight at saved aim")
    Route.Hunt.tick(r,.5)
    r=save_hunt(store,r,"result")
    Route.Hunt.tick(r,1.)
    check(Route.Hunt.taken(r.journey,2) and r.journey.learning.memory.hunting==3 and r.journey.day.minutes==2.,"Collect one hit and one reward")
    r.discoveries.erase(hunt)
    Route.Lessons.begin_hunt(r.journey,1)
    r.discoveries[hunt].fork=8
    Route.Hunt.start(r,true)
    Route.Hunt.tick(r,.52)
    r=save_hunt(store,r,"melee")
    check(r.duel and r.duel.foe=="hare" and r.duel.swinging,"Continue the same sword attack")
    Route.Hunt.tick(r,2.)
    check(Route.Hunt.taken(r.journey,1) and not r.duel and r.journey.area==r.journey.HOLLOW,"A resumed glade win stays out of the west gate")
    for i in 2: DirAccess.remove_absolute(store.slot(store.generation-i))

func camp_watch() -> void:
    var store := Save.new(prefix+"-watch")
    var r := Route.new()
    r.journey.clasp=Route.SPAWN
    r.journey.day.bind_amulet()
    r.discoveries.wear_amulet=true
    r.discoveries.quiet_steps=true
    r.travel(Route.Watch.CAMP)
    # Before this feature the lesson had no separate skill entry.
    r.discoveries.erase(Route.Watch.STATE)
    r.arrive(Vector2(384,980),0)
    var prior := Route.new()
    var ok := store.store_game(r,"",Vector2.INF,false,0,[]) and store.load_game(prior)
    check(ok and prior.watch!=null and Route.Lessons.eligible(prior.journey,"sneaking"),"Rebuild the watch and lesson from an older camp save")
    if not ok: return
    check(prior.point==r.point and prior.watch.advance(prior.journey,prior.point,3.)=="","Avoid an immediate alarm when continuing an old save inside the new patrol")
    r.arrive(Vector2(1906,782),2)
    r.start_task("manifest")
    r.action_time=.5
    var reading := Route.new()
    ok=store.store_game(r,"",Vector2.INF,false,0,[]) and store.load_game(reading)
    check(ok and reading.action=="manifest" and reading.point==r.point,"Keep the older wagon search in place")
    if ok:
        for step in 26: reading.tick(.1,Vector2.ZERO,false)
        check("manifest" in reading.discoveries and not reading.duel,"Finish the old search without an immediate alarm")
    prior.toggle_steps()
    prior.watch.advance(prior.journey,prior.point,2.31)
    prior.watch.state.passed.armsman=true
    var next := Route.new()
    ok=store.store_game(prior,"",Vector2.INF,false,0,[]) and store.load_game(next)
    check(ok and next.watch.state==prior.watch.state and next.watch.posts.scout.at==prior.watch.posts.scout.at,"Continue keeps watch phase, stance and credited posts")
    if not ok: return
    next.alarm("Heard")
    next.exchange(.83)
    var fight := Route.new()
    ok=store.store_game(next,"",Vector2.INF,false,0,[]) and store.load_game(fight)
    check(ok and fight.duel and fight.duel.foe==Route.Duel.BANDIT and fight.duel.incoming==next.duel.incoming and fight.journey.learning.memory.bandit_reads==1,"Continue the same alarm without teaching it twice")
    for i in 2: DirAccess.remove_absolute(store.slot(store.generation-i))

func valley_continue() -> void:
    var store := Save.new(prefix+"-vale")
    var r := Route.new()
    var j := r.journey
    r.travel(j.HOLLOW)
    j.clasp = Route.SPAWN
    j.day.bind_amulet()
    r.discoveries = {"wear_amulet":true,"path_open":true,"patrol":true}
    r.travel("forest_path")
    check(r.revisit(j.Vale.ID),"Unlock regional travel for old saves")
    r.arrive(j.Vale.at([1164,712]),0)
    var resumed := Route.new()
    check(store.store_game(r,"",Vector2.INF,false,0,[]) and store.load_game(resumed),"Continue on Market bridge")
    check(resumed.journey.area==j.Vale.ID and resumed.point==r.point and resumed.can_stand(r.point,false),"Keep the precise crossing")
    resumed.rewind()
    check(resumed.in_hollow() and not resumed.revisit(j.Vale.ID),"No sentry shortcut after a reset")
    var old := store.read_slot(store.slot(store.generation))
    old.erase("vale_scale")
    old.point=Vector2(1164,712)*4.
    old.facts.rescued=true
    old.partner=old.point+Vector2(0,32)
    old.trail=[Vector3(old.partner.x,old.partner.y,0.)]
    var prior := Route.new()
    check(store.restore(prior,old) and prior.point==r.point,"Old survey scale keeps the bridge")
    check(store.companion==Vector2.INF and store.trail.is_empty(),"Regroup on the new bridge instead of following stale samples")
    old.point=Vector2(3388,2156)
    old.partner=Vector2(3360,2172)
    old.trail=[Vector3(3360.,2172.,0.)]
    var together := Route.new()
    check(store.restore(together,old) and together.has_partner() and together.point==old.point*3. and together.can_stand(old.partner,false) and store.companion==Vector2.INF and store.trail.is_empty(),"Regroup even when the stale companion position is walkable")
    old.point=Vector2(1201,516)*4.
    var shifted := Route.new()
    check(store.restore(shifted,old) and shifted.point==j.Vale.gate("village_bellhollow") and "town" not in shifted.journey.facts,"Move covered road to approach without granting an arrival")
    var live := Field.instantiate() as Game
    root.add_child(live)
    live.set_process(false)
    live.start_story(store)
    live.story.decide()
    live.route.arrive(j.Vale.seam("forest_path")-Vector2(9,0),0)
    live.since_save=0.
    live.hud.stick=Vector2.RIGHT
    for frame in 8:
        live._process(1./30.)
        if live.route.journey.area=="forest_path": break
    var latest := Route.new()
    check(store.load_game(latest) and latest.journey.area=="forest_path","Save on foot crossing before the next timer")
    live.free()
    for i in 2:
        if FileAccess.file_exists(store.slot(i)): DirAccess.remove_absolute(store.slot(i))

func remembered_work_paths() -> void:
    var store := Save.new(prefix+"-field-trails")
    for row in [["witch_clearing","rush_gap",Vector2(123,57)],["wizard_tower_outer","pail_top",Vector2(270,181)]]:
        var r := Route.new()
        r.travel(row[0])
        var j := r.journey
        j.clasp = Route.SPAWN
        j.day.bind_amulet()
        j.facts.wear_amulet = true
        j.learning.memory.merge({"pack":true,"spring":true,"watch":true})
        r.arrive(j.sites[row[1]],0)
        check(r.near()==row[1] and not r.interact().is_empty(),"Discover "+row[1])
        r.arrive(row[2]*3,0)
        var resumed := Route.new()
        check(store.store_game(r,"",Vector2.INF,false,0,[]) and store.load_game(resumed)
            and resumed.point==r.point and resumed.can_stand(resumed.point,false),"Continue on "+row[1])
        resumed.rewind()
        resumed.travel(row[0])
        check(resumed.can_stand(r.point,false) and row[1] not in resumed.journey.offers(),"Remember "+row[1])
    for i in 2:
        if FileAccess.file_exists(store.slot(i)): DirAccess.remove_absolute(store.slot(i))

func run() -> void:
    remembered_work_paths()
    valley_continue()
    quarry_return()
    camp_watch()
    glade_hunt()
    field_lessons()
    previous_swing()
    amulet_memory()
    walking_neighbour()
    village_memory()
    moved_furniture()
    title_and_party()
    if not errors: trail_search()
    if not errors: binding_and_combat()
    recovery()
    var playback := field_music()
    game.free()
    # The audio thread releases a stopped stream on a later mixer update.
    if playback:
        var deadline := Time.get_ticks_msec()+2000
        while playback.get_ref() and Time.get_ticks_msec()<deadline:
            await process_frame
        check(not playback.get_ref(),"Release the soundtrack after leaving the field")
    for n in 2:
        var slot := Save.new(prefix).slot(n)
        if FileAccess.file_exists(slot): DirAccess.remove_absolute(slot)
    print("Autosave checks: ",checks,", failures: ",errors)
    quit(1 if errors else 0)
