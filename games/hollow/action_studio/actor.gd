extends Node2D
## Coordinates are field pixels relative to the footprint. The body and each
## spell layer can be played, hidden and captured independently.
const Motion := preload("res://motion.gd")
const Spell := preload("res://action_studio/spell.gd")
const FIELD := [preload("res://kestrel-walk.png"), preload("res://field/places/wren.png")]
const ACTIONS := [preload("res://action_studio/kestrel.png"), preload("res://action_studio/wren.png")]
const HANDS := [preload("res://action_studio/kestrel-hands.json"), preload("res://action_studio/wren-hands.json")]
const EXTRA := ["Sneak", "Write", "ManaControl", "Glyphs", "Evocation", "Life", "Magitek", "ManaFusion", "Transmutation"]
const POSES := ["Walk", "Run"] + EXTRA
const VIEWS := ["N", "NE", "E", "SE", "S", "SW", "W", "NW"]
const PIVOT := Vector2(32, 56)

var person := 0
var heading := 3
var pose := "Walk"
var body := Sprite2D.new()
var shadow := Polygon2D.new()
var spells: Array = []
var seconds := 0.0
var playing := true
var frame := 0
var hand := Vector2.ZERO

func _ready() -> void:
    texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
    var ellipse := PackedVector2Array()
    for i in 32:
        ellipse.append((Vector2.from_angle(i * TAU / 32.0) * Vector2(16, 4)).round())
    shadow.polygon = ellipse
    shadow.color = Color("190f24a8")
    add_child(shadow)
    body.centered = false
    body.region_enabled = true
    add_child(body)
    seek(seconds)

func _process(delta: float) -> void:
    if playing:
        seek(seconds + delta)

func duration() -> float:
    return count() / rate()

func count() -> int:
    return Motion.CLIPS.get(pose, 16)

func rate() -> float:
    if pose in ["Walk", "Run"]:
        return Motion.FPS
    return 10.0 if pose == "Sneak" else 12.0

func socket(index: int) -> Vector2:
    var coords: Array = HANDS[person].data[pose][heading * count() + index]
    return Vector2(coords[0], coords[1]) - PIVOT

func add_spell(school: String, kind := 0) -> Spell:
    var spell := Spell.new()
    spell.school = school
    spell.variant = kind
    add_child(spell)
    # Ground wash and back arcs lie behind the untouched painted sprite.
    move_child(spell, body.get_index())
    spell.front.z_index = 1
    spells.append(spell)
    seek(seconds)
    return spell

func clear_spells() -> void:
    for spell: Spell in spells:
        spell.free()
    spells.clear()

func seek(time: float) -> void:
    seconds = time
    var progress := fposmod(seconds / duration(), 1.0)
    frame = floori(progress * count() + 0.00001) % count()
    var cell: Vector2i
    if pose in EXTRA:
        var slot := EXTRA.find(pose) * 16 + frame
        cell = Vector2i(slot % 24, floori(slot / 24.0) * 8 + heading)
        body.texture = ACTIONS[person]
    else:
        cell = Motion.cell(Motion.offset(pose) + frame, heading)
        body.texture = FIELD[person]
    body.region_rect = Rect2(Vector2(cell * 64), Vector2(64, 64))
    var lift := roundf(-7.0 + 2.5 * cos(progress * TAU)) if pose == "Life" else 0.0
    body.position = Vector2(0, lift) - PIVOT
    hand = socket(frame) + Vector2(0, lift)
    for spell: Spell in spells:
        # A projectile continues from its release pose as the hand recoils.
        var age := fposmod(seconds, Spell.CYCLE)
        var release := seconds - age + 7.0 / 12.0
        var release_frame := posmod(floori(release * rate() + 0.00001), count())
        var start := socket(release_frame)
        if pose == "Life":
            start.y += roundf(-7.0 + 2.5 * cos(release / duration() * TAU))
        spell.sample(age / Spell.CYCLE, heading, hand, start, lift)
