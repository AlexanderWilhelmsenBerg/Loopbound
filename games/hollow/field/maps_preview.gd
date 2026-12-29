extends Node
## Optional scene for walking the new routes without replaying the pursuit.
const Field := preload("res://field/hollow.tscn")
const Route := preload("res://field/route.gd")

func _ready() -> void:
    var field := Field.instantiate()
    add_child(field)
    prepare(field.route)
    field.elapsed = 12.
    field.refresh()

static func prepare(r: Route) -> void:
    var j := r.journey
    for area in ["village_bellhollow","bandit_camp","old_mill","slate_quarry",j.HOLLOW]:
        r.travel(area)
    j.facts = {"pack":true,"spring":true,"rescued":true,"watch":true,"raid":true}
    for id in ["orchard","rescue"]:
        for step in j.quests[id].steps: j.facts[step.id] = true
    for id in ["scroll_transmutation","scroll_manaControl"]:
        for i in 3: j.complete(j.quests[id].steps[i])
    j.tracked = "scroll_manaControl"
    r.arrive(j.sites.reed_gap,0)
