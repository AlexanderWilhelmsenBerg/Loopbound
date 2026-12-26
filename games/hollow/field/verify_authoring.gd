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
    for scene in ["meet","baskets","hedge","stile","reeds","wake","lookout","crows"]:
        var lines := Dialogue.lines(j,scene)
        check(not lines.is_empty(),j.hero+" missing "+scene)
        var speaker := j.friend if scene in ["meet","baskets","hedge"] else j.hero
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
    var limits := {"sword":12,"tracking":4,"fungi":4}
    var l := j.learning
    for id in limits:
        var skill := l.skill(id)
        check(not skill.get_entity_name().is_empty() and l.limit(id)==limits[id],"Skill and gameplay cap agree: "+id)
        check(skill.get_integer("practised") in range(1,l.limit(id)),"Valid milestone")
        for property in ["training","mastered"]:
            check(not skill.get_string(property).is_empty(),"Missing journal advice")
        for i in (4 if id=="sword" else 5):
            check(not skill.get_string("stage_%d"%i).is_empty(),"Missing journal stage")
    check(l.definitions.size()==limits.size(),"One entity per skill")
    l.add_sword(6)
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

func run() -> void:
    graph_progression()
    skills()
    for role in 2: voices(role)
    print("Authoring checks, failures: ",failures)
    quit(1 if failures else 0)
