extends SubViewport
## One shared model and motion library, rendered in a 4 × 2 orthographic contact sheet.

const MODEL := preload("res://kestrel.glb")
const INK := preload("res://cloth.gdshader")
const DIRECTIONS := ["N", "NE", "E", "SE", "S", "SW", "W", "NW"]
const CELL := 64
const Motion := preload("res://motion.gd")
const POSES := Motion.POSES
var players: Array[AnimationPlayer] = []
var heads: Array[ShaderMaterial] = []
var armatures: Array[Skeleton3D] = []
var camera := Camera3D.new()
var head_index: int
var view_turns: Array[Quaternion] = []

func _ready() -> void:
    size = Vector2i(4, 2) * CELL
    transparent_bg = true
    own_world_3d = true
    render_target_update_mode = UPDATE_ALWAYS
    camera.projection = Camera3D.PROJECTION_ORTHOGONAL
    camera.size = 4.0
    camera.rotation.x = deg_to_rad(-22.0)
    camera.position = camera.basis.z * 10.0
    add_child(camera)
    var costume: Dictionary = {}
    for part_id in range(2, 6):
        var material := ShaderMaterial.new()
        material.shader = INK
        material.set_shader_parameter("part_id", part_id)
        costume[part_id] = material
    for i in DIRECTIONS.size():
        var actor := MODEL.instantiate() as Node3D
        add_child(actor)
        actor.name = DIRECTIONS[i]
        # Each origin projects to pixel (32, 56), independent of facing.
        actor.position = camera.basis.x * ((i % 4) * 2.0 - 3.0)
        actor.position += camera.basis.y * (0.25 if i < 4 else -1.75)
        actor.rotation.y = PI - i * PI / 4.0
        var skeleton: Skeleton3D = actor.get_node("Humanoid/Skeleton3D")
        armatures.append(skeleton)
        # Cheat the profile toward the camera, as in a drawn sprite.
        var turn := 0.0
        if i == 2 or i == 6:
            turn = -31.5 if i == 2 else 31.5
        elif i == 3 or i == 5:
            turn = -16.0 if i == 3 else 16.0
        view_turns.append(Quaternion(Vector3.UP, deg_to_rad(turn)))
        var head := ShaderMaterial.new()
        head.shader = INK
        head.set_shader_parameter("part_id", 1)
        heads.append(head)
        for part: MeshInstance3D in actor.find_children("*", "MeshInstance3D"):
            # Model groups 00–01 form the head. Groups 02–05 are the
            # neckerchief, tunic, legs and arms, in that order.
            var part_id := str(part.name).left(2).to_int()
            part.material_override = head if part_id <= 1 else costume[part_id]
        var player: AnimationPlayer = actor.get_node("AnimationPlayer")
        player.callback_mode_process = AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
        player.play("Walk")
        players.append(player)
    head_index = armatures[0].find_bone("Head")
    set_pose(0)

func set_pose(index: int) -> void:
    var clip := Motion.clip_at(index)
    var time := float(index - Motion.offset(clip)) / Motion.FPS
    for i in players.size():
        var player := players[i]
        if player.current_animation != clip:
            player.play(clip)
        player.seek(time, true)
        # Snap the head as a whole. A fractional translation can otherwise
        # change the expression when a two-pixel iris crosses a sample point.
        var rig := armatures[i]
        var transform := rig.get_bone_global_pose(head_index)
        transform.basis = Basis(view_turns[i]) * transform.basis
        rig.set_bone_global_pose(head_index, transform)
        var pivot := rig.to_global(transform.origin)
        var view := camera.to_local(pivot) * (CELL / 2.0)
        var pixel := Vector2(view.x, view.y)
        heads[i].set_shader_parameter("snap_offset", (pixel.round() - pixel) / (CELL / 2.0))

static func region(i: int) -> Rect2:
    return Rect2((i % 4) * CELL, floori(i / 4.0) * CELL, CELL, CELL)
