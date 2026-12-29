extends Node
## Optional, in-memory checkpoint. Only the preview scene and tests load it.
const Route := preload("res://field/route.gd")
const Field := preload("res://field/hollow.tscn")

func _ready() -> void:
    var game := Field.instantiate()
    add_child(game)
    game.elapsed = 9.0
    prepare(game,true)
    game.interact()

static func prepare(game: Node2D, pair: bool) -> void:
    var r: Route = game.route
    var j := r.journey
    j.facts.clear()
    j.logbook.clear()
    j.tracked = "rescue"
    for step in j.quests.orchard.steps:
        j.complete(step)
    r.travel(j.HOLLOW)
    for step in j.quests.rescue.steps:
        if step.id=="sentry" and not pair: break
        if j.area!=j.regions[step.site]: r.travel(j.regions[step.site])
        j.complete(step)
    if pair:
        for fact in ["beacon_done","spring","thorns","release","mill_done","slate_done","fusion_done"]:
            j.facts[fact] = true
        r.travel(j.HOLLOW)
    r.arrive(Route.Gate.STAND,0)
    game.hud.timeout = 0
    game.refresh()
    game._process(1./30.)
