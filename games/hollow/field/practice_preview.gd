extends Node
## Separate, disposable checkpoints. The orchard game never loads this scene.
const Field := preload("res://field/hollow.tscn")
const Gate := preload("res://field/gate_preview.gd")
const Route := preload("res://field/route.gd")
var game := Field.instantiate()
var spot := 0
var trained := false

func _ready() -> void:
    add_child(game)
    setup(game,spot,trained)

static func setup(scene: Node2D, site: int, skilled: bool) -> void:
    var r: Route = scene.route
    r.journey = Route.Journey.new()
    r.arrive(Route.SPAWN,0)
    scene.end_loop()
    Gate.prepare(scene,false)
    var j := r.journey
    if skilled:
        j.learning.sword = 10
        j.learning.fungi = 4
        j.learning.loops = 3
        for fact in ["spring","watch","reed_gap","hoof","slash"]:
            j.learning.memory[fact] = true
    j.learning.notice = 0
    j.day.minutes = 0.
    match site:
        0: j.complete(j.current("rescue")) # The preview starts after observing the sentry.
        1: r.arrive(Route.BOAR+Vector2(26,18),6)
        2: r.arrive(j.sites.birch+Vector2(14,14),7)
        3: r.arrive(j.sites.reed_gap+Vector2(22,23),7)
        4: r.arrive(Route.STANCES.pack,0)
    scene.refresh()
    if site==0: scene.interact()

func _input(event: InputEvent) -> void:
    if not event is InputEventKey or not event.pressed or event.echo: return
    if event.keycode>=KEY_F1 and event.keycode<=KEY_F5:
        spot = event.keycode-KEY_F1
    elif event.keycode==KEY_T:
        trained = not trained
    elif event.keycode==KEY_N:
        game.route.journey.day.spend(180.)
        game.refresh()
        return
    else: return
    setup(game,spot,trained)
