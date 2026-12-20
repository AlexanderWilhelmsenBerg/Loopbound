extends SceneTree
## Run from the project folder with godot --headless --script verify.gd.

const Stage := preload("res://rig_stage.gd")
const Sheet := preload("res://pixel_sheet.gd")
var failures := 0

func _initialize() -> void:
    check_study.call_deferred()

func check(condition: bool, message: String) -> void:
    if not condition:
        push_error(message)
        failures += 1

func check_study() -> void:
    var demo := preload("res://study.tscn").instantiate()
    root.add_child(demo)
    demo.playing = false
    check(demo.sheet == null and demo.board.painted, "Start on the finished Aseprite art")
    var pixels: Image = demo.PAINT.get_image()
    check(pixels.get_size() == Vector2i(Stage.POSES, Stage.DIRECTIONS.size()) * Stage.CELL, "Unexpected walk sheet dimensions")
    for row in Stage.DIRECTIONS.size():
        var distinct := {}
        for frame in Stage.POSES:
            demo.set_pose(frame)
            var area := Rect2i(demo.sprite_rect(row))
            check(area.position == Vector2i(frame, row) * Stage.CELL, "Incorrect paint cell")
            var cell := pixels.get_region(area)
            var bounds := cell.get_used_rect()
            check(bounds.has_area() and Rect2i(1, 1, Stage.CELL - 2, Stage.CELL - 2).encloses(bounds),
                "Missing or clipped paint on %d/%d" % [row, frame])
            distinct[hash(cell.get_data())] = true
        check(distinct.size() == Stage.POSES, "Repeated painted poses on " + Stage.DIRECTIONS[row])
    demo.select(5)
    demo.set_pose(12)
    var key := InputEventKey.new()
    key.pressed = true
    key.keycode = KEY_R
    demo._unhandled_input(key)
    check(demo.sheet != null and demo.sprite_rect(5) == Stage.region(5), "R should show the live rig")
    var tap := InputEventMouseButton.new()
    tap.button_index = MOUSE_BUTTON_LEFT
    tap.pressed = true
    tap.position = demo.to_global(demo.board.SWITCH.get_center())
    demo._unhandled_input(tap)
    check(demo.sheet == null and demo.pose == 12 and demo.board.detail == 5 and not demo.playing,
        "Compare should preserve the heading and paused pose")
    demo.queue_free()
    var sheet := Sheet.new()
    root.add_child(sheet)
    var stage := sheet.stage
    check(stage.players.size() == 8, "Expected eight views")
    check(is_equal_approx(stage.duration, demo.CYCLE), "Expected a 0.8 s walk")
    var clip := stage.players[0].get_animation("Walk")
    for i in Stage.DIRECTIONS.size():
        var actor: Node3D = stage.get_node(Stage.DIRECTIONS[i])
        var a := TAU * i / 8.0
        var forward := Vector3(sin(a), 0, -cos(a))
        check(actor.basis.z.is_equal_approx(forward), "Incorrect facing " + actor.name)
        check(stage.players[i].get_animation("Walk") == clip, "Walk should be shared")
    # Replaying or stepping to an arbitrary pose should reproduce the
    # authored head turn without accumulating rotations between seeks.
    stage.set_pose(7)
    var head_poses: Array[Transform3D] = []
    for rig in stage.armatures:
        head_poses.append(rig.get_bone_global_pose(stage.head_index))
    for frame in [15, 5, 0, 7, 7]:
        stage.set_pose(frame)
    for i in stage.armatures.size():
        var rig := stage.armatures[i]
        var head := rig.get_bone_global_pose(stage.head_index)
        check(head.is_equal_approx(head_poses[i]), "Head turn drift on " + Stage.DIRECTIONS[i])
        var projected := stage.camera.to_local(rig.to_global(head.origin))
        var shift: Vector2 = stage.heads[i].get_shader_parameter("snap_offset")
        var pixel := (Vector2(projected.x, projected.y) + shift) * (Stage.CELL / 2.0)
        check(pixel.is_equal_approx(pixel.round()), "Subpixel head on " + Stage.DIRECTIONS[i])
    var skeleton: Skeleton3D = stage.get_node("S/Humanoid/Skeleton3D")
    for socket in ["Grip.L", "Grip.R", "BackSlot"]:
        check(skeleton.find_bone(socket) >= 0, "Missing attachment " + socket)
    var first: Array[Transform3D] = []
    var max_error := 0.0
    for frame in Stage.POSES + 1:
        # Read the actual closing key as well as the 24 displayed samples.
        stage.players[4].seek(stage.duration * frame / Stage.POSES, true)
        skeleton.force_update_all_bone_transforms()
        if frame == 0:
            for i in skeleton.get_bone_count():
                first.append(skeleton.get_bone_global_pose(i))
        if frame == Stage.POSES:
            for i in skeleton.get_bone_count():
                var end := skeleton.get_bone_global_pose(i)
                check(end.origin.distance_to(first[i].origin) < 0.002, "Seam on " + skeleton.get_bone_name(i))
                check(end.basis.x.distance_to(first[i].basis.x) < 0.01 and end.basis.y.distance_to(first[i].basis.y) < 0.01, "Rotation seam on " + skeleton.get_bone_name(i))
        # At 32 pixels per unit, the planted foot travels exactly 13 pixels
        # back across each half cycle. Advancing the body cancels that motion.
        var left := frame < 12
        var bone := skeleton.find_bone("Foot.L" if left else "Foot.R")
        var actual := skeleton.get_bone_global_pose(bone).origin * 32
        var expected := Vector3(3.14 if left else -3.14, 3.5, 6.5 - (frame % 12) * 13.0 / 12.0)
        if frame < Stage.POSES:
            max_error = maxf(max_error, actual.distance_to(expected))
    check(max_error < 0.25, "Ground contact drift exceeds a quarter pixel")
    print("Walk: %d headings, %d bones, %.3f px max plant error, %d failures" % [stage.players.size(), first.size(), max_error, failures])
    quit(1 if failures else 0)
