extends SceneTree
## Run against the same native resources and autoloads as the Android game.
const Field := preload("res://field/hollow.tscn")
const Route := preload("res://field/route.gd")
const Dialogue := preload("res://field/dialogue/conversations.gd")
var failures := 0

func _initialize() -> void:
    run.call_deferred()

func check(ok: bool, what: String) -> void:
    if not ok:
        push_error(what)
        failures+=1

func voices(role: int) -> void:
    var game := Field.instantiate()
    root.add_child(game)
    game.set_process(false)
    game.choose_hero(role)
    var j: Route.Journey = game.route.journey
    check(j.learning.mana()==0 and j.learning.entries(j.facts).is_empty(),"No innate training or mana")
    for id in ["sword","sneaking","tracking","fungi","parry","magic_sense","mana_control","hunting"]:
        check(j.learning.score(id,j.facts)==0 and j.learning.rank(id,j.facts)=="Untrained","Powerless at the start of "+id)
    var record: Dictionary = j.quests.rescue.steps.filter(func(s): return s.id=="screening").front()
    for remembers in [false,true]:
        if remembers: j.facts.storm_lamp = true
        var line: String = j.Life.outcome(j,record).note
        check(j.friend in line and j.hero not in line and "trace" in line,"One trace belonging to "+j.friend)
    j.facts.erase("storm_lamp")
    for scene in ["meet","baskets","hedge","stile","reeds","first_return","wake","lookout","crows","seeds","lookout_pips","recognise","supper","answer","again"]:
        var lines := Dialogue.lines(j,scene)
        check(not lines.is_empty(),j.hero+" missing "+scene)
        var speaker := j.friend if scene in ["meet","baskets","hedge","supper"] else j.hero
        check(lines[0][0]==speaker.to_lower(),"First speaker in "+scene)
        for line in lines:
            check(line[0] in game.hud.FACES and not "<NOT FOUND>" in line[1],"Resolved speaker and text")
        if scene=="stile": check(j.friend in lines[0][1],"Name the missing friend")
    game.interact()
    check(game.hud.speaker==j.friend.to_lower(),"Friend opens the conversation")
    var time := j.day.minutes
    game.advance_field(4.6)
    check(game.hud.speaker==j.hero.to_lower() and j.day.minutes>time,"Reply without freezing time")
    game.route.arrive(j.sites.baskets,2)
    game.interact()
    var tap := InputEventScreenTouch.new()
    tap.pressed = true
    var size: Vector2 = game.hud.get_viewport_rect().size
    tap.position = Vector2(size.x/2,size.y-65)
    game.hud.pointer(tap)
    check("baskets" in j.facts and game.hud.speaker==j.hero.to_lower(),"Tap through the crow exchange")
    j.facts.wear_amulet = true
    game.wake()
    j = game.route.journey
    check(Dialogue.waking(j)=="wake" and "baskets" not in j.facts,"No premature sentry knowledge")
    j.facts.sentry = true
    game.wake()
    j = game.route.journey
    check("crow" in game.hud.message and game.hud.speaker==j.hero.to_lower(),"Remember the orchard on waking")
    check("sentry" not in j.facts and "rescued" not in j.facts,"World events are reset")
    var other := Route.Journey.new(role)
    other.learning.memory.sentry = true
    check(Dialogue.waking(other)=="lookout","No reference to missed dialogue")
    game.choose_hero(1-role)
    check(Dialogue.waking(game.route.journey)=="wake","New game clears memories")
    game.free()

func skills() -> void:
    var j := Route.Journey.new()
    var training := Route.Lessons.book
    var camp: Dictionary = j.areas[Route.Watch.CAMP]
    check("scout" in camp.watch and camp.watch.size()>=6,"A perimeter patrol and five sentries")
    for id in camp.watch:
        var rule: Dictionary = camp.watch[id]
        check(rule.range>=88 and rule.range<=240,"Guard sight distance "+id)
        if id=="scout": continue
        check(id in camp.workers and not rule.directions.is_empty(),"Guard post and rotation "+id)
        for facing in rule.directions: check(facing==int(facing) and int(facing) in range(8),"Eight-way facing for "+id)
    check(training.forks.size()==Route.Lessons.FORKS and training.animals.size()==3,"One sign for every fork and three quarry cards")
    var ids := []
    var routes := []
    for animal in training.animals:
        check(animal.has_all(["id","name","sign","note","path"]) and animal.id not in ids,"Unique quarry with a journal entry")
        check(animal.path.size()==Route.Lessons.FORKS and animal.path not in routes,"Every quarry takes its own complete trail")
        for exit in animal.path: check(exit==0 or exit==1 or exit==2,"Trail leads to a visible exit")
        ids.append(animal.id)
        routes.append(animal.path)
    for id in ["sword","tracking","magic_sense","mana_control","parry","sneaking"]:
        var course: Dictionary = training.courses[id]
        check(course.has_all(["name","fee","guide"]) and course.fee>0 and (id in ["tracking","sneaking"] or course.has("action")),"Playable training for "+id)
    var stone := Route.Amulet.book
    for site in stone.contacts:
        var entry: Dictionary = stone.contacts[site]
        check(j.regions.has(site) and entry.price>0 and entry.has_all(["prompt","title"]),"Amulet conversation at "+site)
        check(entry.has("note") or entry.has_all(["ending","last"]),"Conversation outcome at "+site)
    for site in stone.readings:
        check(j.regions.has(site) and stone.readings[site].has_all(["title","note"]),"Pulse at "+site)
    var limits := {"sword":12,"tracking":12,"fungi":4,"magic_sense":4,"mana_control":4,"parry":24,"hunting":12,"sneaking":12}
    var l := j.learning
    for id in limits:
        var cap: int = training.per_loop.get(id,0)
        check(cap>0 and cap*4<=(72 if id=="tracking" else limits[id]),"Multi-loop practice limit for "+id)
        var skill := l.skill(id)
        check(not skill.get_entity_name().is_empty() and l.limit(id)==limits[id],"Skill and gameplay cap agree: "+id)
        check(skill.get_integer("practised") in range(1,l.limit(id)),"Valid milestone")
        for property in ["training","mastered"]:
            check(not skill.get_string(property).is_empty(),"Missing journal advice")
        for i in (4 if id=="sword" else 5):
            check(not skill.get_string("stage_%d"%i).is_empty(),"Missing journal stage")
    check(l.definitions.size()==limits.size(),"One entity per skill")
    l.sword=6
    check(l.rank("sword",{})=="Practised" and Route.Journey.new().learning.sword==0,"Shared definitions, independent progress")

func valid_order(steps: Array) -> bool:
    var pending := {}
    for step in steps: pending[step.id] = true
    var seen := {}
    for step in steps:
        if step.has("trial") and step.trial.clue not in seen: return false
        for required in step.get("needs",[]):
            if required in pending: return false
        pending.erase(step.id)
        seen[step.id] = true
    return true

func graph_progression() -> void:
    # Run the actual Questify manager with disposable instances, independently
    # of the field's projection, including every discovery condition.
    var later := {"id":"study"}
    check(not valid_order([{"id":"test","trial":{"clue":"study"}},later]),"Reject trial before its clue")
    check(not valid_order([{"id":"test","needs":["study"]},later]),"Reject a blocked prerequisite")
    var manager = root.get_node("Questify")
    var j := Route.Journey.new()
    var query := func(kind, key, value, requester):
        requester.set_completed(kind=="discovery" and j.facts.get(key,false)==value)
    manager.condition_query_requested.connect(query)
    var count := 0
    for id in j.quests:
        var graph = load(j.QuestBook.ROOT+id+".tres").instantiate()
        check(valid_order(j.quests[id].steps),"Prerequisites must precede their steps in the graph: "+id)
        manager.start_quest(graph)
        check(graph.name==j.quests[id].title,"Name for "+id)
        for step in j.quests[id].steps:
            manager.update_quests()
            var active: Array = graph.get_active_objectives()
            check(active.size()==1 and active[0].description==step.goal,"One active objective for "+step.id)
            check(j.current(id)==step,"Journey matches Questify for "+step.id)
            j.facts[step.id] = true
            count+=1
        manager.update_quests()
        check(graph.completed and j.current(id).is_empty(),"Complete "+id)
        manager.clear()
        for node in graph.nodes: node.set_graph(null)
    manager.condition_query_requested.disconnect(query)
    print("Questify graphs: ",j.quests.size(),", objectives: ",count)

func village() -> void:
    var r := Route.new()
    for moment in Route.Journey.Life.book.moments:
        if moment.has("scene"):
            for hero in Route.Journey.HEROES:
                Dialogue.index_orchard()
                check(Dialogue.exchanges.has(hero+"_"+moment.scene),"Missing encounter for "+hero+" at "+moment.site)
    r.travel("village_bellhollow")
    var j := r.journey
    j.facts.ivo = true
    j.facts.scroll_magitek_lead = true
    for repaired in [false,true]:
        if repaired: j.facts.relay_done = true
        j.day.minutes = 570.
        check(j.spot("ivo").distance_to(j.sites.tavern)<160. and "ivo" not in j.offers(),"No river errands at supper")
        j.day.minutes = 480.
        check(j.offers().ivo.key==("one_hammer" if repaired else "high_water"),"Ivo knows the tide at the quay")
    j.facts.erase("scroll_magitek_lead")
    j.facts.erase("relay_done")
    r.arrive(j.sites.ivo,0)
    for hour in [22,23,0,1,2,23]:
        j.day.minutes = fposmod(hour*60.-j.day.START,j.day.DAY)
        var active: bool = hour in [23,0,1]
        check((r.near()=="ivo")==active,"Night unloading at "+str(hour))
        check((j.Life.nearby(j,r.point)!="")==active,"Visible before asking at "+str(hour))
    var start := j.day.minutes
    check("axle" in r.interact() and j.day.minutes==start+3 and r.near()=="","One conversation per loop")
    check("night_delivery" in j.facts and "orders" not in j.facts,"No route discovery through rumours")
    j.facts.ada = true
    j.facts.scroll_manaControl_visit = true
    r.arrive(j.sites.ada,0)
    check("porridge" in r.interact().to_lower(),"Wet grain affects the inn")
    j.facts.mill_done = true
    check("loaf" in r.interact() and "short_loaf" in j.facts,"Dry grain changes the same visit")
    r.arrive(j.spot("orren"),0)
    check("storm_lamp" not in j.facts and j.offers().orren.id=="bell_lead","The storm story needs evidence")
    j.facts.repair = true
    j.facts.tavern = true
    check(j.offers().orren.id=="bell_lead","Quest priority over local stories")
    j.facts.bell_lead = true
    check("charcoal" in r.interact() and "bell_done" not in j.facts,"A locked repair is still locked")
    j.facts.charcoal_done = true
    r.interact()
    check("Vane" in r.interact() and "storm_lamp" in j.facts,"The mason and plaque lead to Orren")
    check("screening" not in j.facts,"Reputation does not expose the ritual")
    j.facts.tavi = true
    j.facts.read_creek_trail = true
    j.day.minutes = 400.
    r.arrive(j.spot("tavi"),0)
    check(r.near()=="","Seeing a bank alone cannot identify the shoe")
    j.facts.old_stile = true
    check("nick" in r.interact(),"A tracker's conversation")

func journey_home(role: int, clear: bool) -> void:
    var game := Field.instantiate()
    root.add_child(game)
    game.set_process(false)
    game.choose_hero(role)
    var r: Route = game.route
    var j := r.journey
    j.day.bind_amulet()
    j.clasp = Route.SPAWN
    j.facts = {"wear_amulet":true,"bess_lead":true,"bram":true,"dressing":true}
    if clear: j.facts.bell_done = true
    r.travel("forest_path")
    r.arrive(j.sites.yew,0)
    game.refresh()
    game.interact()
    check("bound_wound" in j.facts and ("cap" in game.hud.message)==clear,"Hint on binding the wound")
    j.tracked = "traveler"
    check(j.target().verb==r.verb("yew"),"The compass agrees with the offered route")
    var fee := 10 if clear else 20
    check(game.hud.time_label("yew")=="%d min"%fee,"Show the actual cart cost")
    var before := j.day.minutes
    game.interact()
    var outcome := "road_signal" if clear else "wagon_delay"
    check(j.day.minutes==before+fee and j.area=="village_bellhollow" and outcome in j.facts,"Bram reaches Maren on either road")
    check(game.hud.topic=="transport" and game.hud.message==j.logbook.front().note,"Travel strip and journal agree")
    j.facts.bell_done = true
    check(("road_signal" in j.facts)==clear,"Late repairs cannot change history")
    r.travel("bandit_camp")
    j.facts.cookfire = true
    r.arrive(j.sites.cookfire,0)
    game.refresh()
    game.interact()
    check("four_seeds" in j.facts and "orders" not in j.facts and game.hud.speaker==j.hero.to_lower(),"Look under the bowl without opening the road")
    check("pips" in game.hud.message and "crow" not in game.hud.message,"No basket knowledge required")
    r.travel("village_bellhollow")
    j.facts.ada = true
    r.arrive(j.spot("ada"),0)
    game.refresh()
    check(not r.has_partner() and r.near()=="","No early reunion")
    j.facts.rescued = true
    game.place_follower()
    game.interact()
    check(r.has_partner() and "extra_place" in j.facts and game.hud.topic=="Copper Bell" and "pips" in game.hud.message,"Share the discovery over supper")
    game.wake()
    j = r.journey
    check(not r.has_partner() and "bell_done" not in j.facts and outcome in j.learning.memory,"The village resets, the signal is remembered")
    check("four_seeds" in j.learning.memory and "extra_place" in j.learning.memory,"Separate memories for the clue and the reunion")
    r.travel("village_bellhollow")
    r.arrive(j.spot("orren"),0)
    check(("cap" in r.interact())==clear,"Ask about the route actually experienced")
    check("bell_done" not in j.facts,"Knowledge cannot mend today's bell")
    check("pips" in Dialogue.lines(j,"seeds")[0][1],"The returning hero knows where to look")
    check(Dialogue.lines(j,"supper").size()>=2,"Return to the table")
    j.learning.memory.erase("four_seeds")
    j.facts.four_seeds = true
    check("pips" in Dialogue.lines(j,"supper")[0][1],"A first clue takes priority over a previous supper")
    j.learning.memory.baskets = true
    j.learning.memory.four_seeds = true
    check("crows" in Dialogue.lines(j,"seeds")[0][1],"Connect a remembered basket story to the clue")
    game.free()

func roads() -> void:
    var j := Route.Journey.new()
    for id in j.areas:
        var area: Dictionary = j.areas[id]
        if id==j.Vale.ID:
            check(j.Vale.plan.gates.size()==j.areas.size()-2,"One gate per exterior")
            for stop in j.Vale.plan.gates:
                check(stop in j.areas and stop!="wizard_tower_inner","Exterior field "+stop)
            continue
        if id!="orchard_row":
            var via: String = area.get("return_via","")
            var linked := false
            for quest in j.quests.values():
                for step in quest.steps:
                    if step.site==via and step.get("to")==id: linked = true
            check(linked and j.regions.get(via)!=id,"Return road matches an outward journey to "+id)
        if area.has("size") or id==j.HOLLOW: continue
        check(not area.get("walkable",[]).is_empty(),"Missing open ground in "+id)
        var outlines: Array = area.walkable+area.solids
        for key in area.get("hidden_paths",{}):
            var trail: Dictionary = area.hidden_paths[key]
            outlines.append_array(trail.walk)
            check(trail.rank>0 and not trail.walk.is_empty(),"Tracking discovery for "+key)
            check(trail.line.size()>=4 and trail.line.size()%2==0,"Trail line for "+key)
            check(not trail.mouths.is_empty() and trail.screen.size()==2*trail.mouths.size(),"One screen per entrance for "+key)
            for mouth in trail.mouths:
                check(area.sites.has(mouth) and area.get("observations",{}).has(mouth) and area.observations[mouth].get("key",mouth)==key,"Entrance to "+key)
        for row in outlines:
            var points := PackedVector2Array()
            check(row.size()>=6 and row.size()%2==0,"Coordinate pairs in "+id)
            for i in range(0,row.size()-1,2):
                var p := Vector2(row[i],row[i+1])
                check(p==p.clamp(Vector2.ZERO,j.painted_extent(id)/3.),"Outline within "+id)
                points.append(p)
            check(not Geometry2D.triangulate_polygon(points).is_empty(),"Invalid outline in "+id+" at "+str(points[0]))

func run() -> void:
    roads()
    graph_progression()
    skills()
    village()
    for role in 2:
        voices(role)
        for repaired in [false,true]: journey_home(role,repaired)
    print("Authoring checks, failures: ",failures)
    quit(1 if failures else 0)
