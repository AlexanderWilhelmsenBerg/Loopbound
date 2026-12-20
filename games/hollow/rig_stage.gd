extends SubViewport
## One shared model and clip, rendered in a 4 × 2 orthographic contact sheet.

const MODEL := preload("res://kestrel.glb")
const INK := preload("res://cloth.gdshader")
const DIRECTIONS := ["N", "NE", "E", "SE", "S", "SW", "W", "NW"]
const CELL := 64
const POSES := 24
var players: Array[AnimationPlayer] = []
var duration: float

func _ready() -> void:
    size = Vector2i(4, 2) * CELL
    transparent_bg = true
    own_world_3d = true
    render_target_update_mode = UPDATE_ALWAYS
    var camera := Camera3D.new()
    camera.projection = Camera3D.PROJECTION_ORTHOGONAL
    camera.size = 4.0
    camera.rotation.x = deg_to_rad(-22.0)
    camera.position = camera.basis.z * 10.0
    add_child(camera)
    var material := ShaderMaterial.new()
    material.shader = INK
    for i in DIRECTIONS.size():
        var actor := MODEL.instantiate() as Node3D
        add_child(actor)
        actor.name = DIRECTIONS[i]
        # Each origin projects to pixel (32, 56), independent of facing.
        actor.position = camera.basis.x * ((i % 4) * 2.0 - 3.0)
        actor.position += camera.basis.y * (0.25 if i < 4 else -1.75)
        actor.rotation.y = PI - i * PI / 4.0
        for part: MeshInstance3D in actor.find_children("*", "MeshInstance3D"):
            part.material_override = material
        var player: AnimationPlayer = actor.get_node("AnimationPlayer")
        player.callback_mode_process = AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
        player.play("Walk")
        players.append(player)
    duration = players[0].get_animation("Walk").length
    set_pose(0)

func set_pose(index: int) -> void:
    for player in players:
        player.seek(duration * posmod(index, POSES) / POSES, true)

static func region(i: int) -> Rect2:
    return Rect2((i % 4) * CELL, floori(i / 4.0) * CELL, CELL, CELL)
