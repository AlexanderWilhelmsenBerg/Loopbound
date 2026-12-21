extends SceneTree
## Standalone art review entry point, outside the game export. Reconstruct
## the journal up to the camp, leaving every investigation there unplayed.
const Route := preload("res://field/route.gd")

func _initialize() -> void:
    start.call_deferred()

func start() -> void:
    var field := preload("res://field/hollow.tscn").instantiate()
    root.add_child(field)
    var route: Route = field.route
    var journey := route.journey
    for quest in ["orchard","rescue"]:
        for step in journey.quests[quest].steps:
            if step.id=="orders": break
            var area: String = journey.regions[step.site]
            if journey.area!=area: route.travel(area)
            journey.complete(step)
            if step.has("to"): route.travel(step.to)
    assert(journey.area=="bandit_camp" and journey.target().site=="tent")
    assert("captain" in journey.offers() and not "delivery" in journey.offers())
    field.refresh()
