extends SceneTree
## Run from the project folder with godot --headless --script verify.gd.

const Stage := preload("res://rig_stage.gd")
const Motion := preload("res://motion.gd")
const Sheet := preload("res://pixel_sheet.gd")
var failures := 0

func _initialize() -> void:
    check_study.call_deferred()

func check(condition: bool, message: String) -> void:
    if not condition:
        push_error(message)
        failures += 1

func check_study() -> void:
    check_transitions()
    var demo := preload("res://study.tscn").instantiate()
    root.add_child(demo)
    demo.playing = false
    check(demo.sheet == null and demo.board.painted, "Start on the finished Aseprite art")
    var pixels: Image = demo.PAINT.get_image()
    check(pixels.get_size() == Vector2i(Motion.COLUMNS, ceili(float(Stage.POSES) / Motion.COLUMNS) * Stage.DIRECTIONS.size()) * Stage.CELL, "Unexpected walk sheet dimensions")
    for row in Stage.DIRECTIONS.size():
        var distinct := {"Walk": {}, "Run": {}}
        for frame in Stage.POSES:
            demo.set_pose(frame)
            var area := Rect2i(demo.sprite_rect(row))
            check(area.position == Motion.cell(frame, row) * Stage.CELL, "Incorrect paint cell")
            var cell := pixels.get_region(area)
            var bounds := cell.get_used_rect()
            check(bounds.has_area() and Rect2i(1, 1, Stage.CELL - 2, Stage.CELL - 2).encloses(bounds),
                "Missing or clipped paint on %d/%d" % [row, frame])
            var name := Motion.clip_at(frame)
            if distinct.has(name):
                distinct[name][hash(cell.get_data())] = true
        for name in distinct:
            check(distinct[name].size() == Motion.CLIPS[name], "Repeated " + name + " on " + Stage.DIRECTIONS[row])
        # The stop replaces the exact contact frame. Switching clips must not
        # change the image, including any loose locks or scarf highlights.
        for gait in ["Walk", "Run"]:
            for side in ["L", "R"]:
                var stop := Motion.offset(gait + "Stop" + side)
                var contact := Motion.offset(gait) + (0 if side == "L" else int(Motion.CLIPS[gait] / 2.0))
                var a := Rect2i(Motion.cell(stop, row) * Stage.CELL, Vector2i.ONE * Stage.CELL)
                var b := Rect2i(Motion.cell(contact, row) * Stage.CELL, Vector2i.ONE * Stage.CELL)
                check(pixels.get_region(a).get_data() == pixels.get_region(b).get_data(),
                    "Paint discontinuity on %s %s %s" % [Stage.DIRECTIONS[row], gait, side])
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
    tap.position = demo.to_global(demo.board.control(2).get_center())
    demo._unhandled_input(tap)
    check(demo.motion.clip == "RunStart" and demo.playing, "Run button starts from gathered feet")
    demo._process(0.5)
    check(demo.motion.clip == "Run", "Run start must lead into running")
    tap.position = demo.to_global(demo.board.control(3).get_center())
    demo._unhandled_input(tap)
    demo._process(1.0)
    check(demo.motion.clip == "Idle", "Stop should finish the stride")
    key.keycode = KEY_W
    demo._unhandled_input(key)
    demo._process(0.6)
    check(demo.motion.clip == "Walk", "W should start walking")
    key.pressed = false
    demo._unhandled_input(key)
    demo._process(1.0)
    check(demo.motion.clip == "Idle", "Releasing W should stop walking")
    demo.queue_free()
    var sheet := Sheet.new()
    root.add_child(sheet)
    var stage := sheet.stage
    check(stage.players.size() == 8, "Expected eight views")
    for name in Motion.CLIPS:
        var clip := stage.players[0].get_animation(name)
        check(clip != null and is_equal_approx(clip.length, float(Motion.CLIPS[name]) / Motion.FPS), "Duration " + name)
        for player in stage.players:
            check(player.get_animation(name) == clip, "Shared clip " + name)
    for i in Stage.DIRECTIONS.size():
        var actor: Node3D = stage.get_node(Stage.DIRECTIONS[i])
        var a := TAU * i / 8.0
        var forward := Vector3(sin(a), 0, -cos(a))
        check(actor.basis.z.is_equal_approx(forward), "Incorrect facing " + actor.name)
    # Replaying or stepping to an arbitrary pose should reproduce the
    # authored head turn without accumulating rotations between seeks.
    stage.set_pose(7)
    var head_poses: Array[Transform3D] = []
    for rig in stage.armatures:
        head_poses.append(rig.get_bone_global_pose(stage.head_index))
    for frame in [15, 98, 44, 25, 5, 0, 7, 7]:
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
    for gait in ["Walk", "Run"]:
        check_gait(stage.players[4], skeleton, gait)
    print("Motion: %d headings, %d bones, %d painted cels, %d failures" % [
        stage.players.size(), skeleton.get_bone_count(), Stage.POSES * 8, failures])
    quit(1 if failures else 0)

func check_transitions() -> void:
    var auto := Motion.new()
    var seen := {}
    for tick in Motion.DEMO_FRAMES:
        seen[auto.clip] = true
        auto.advance()
    check(auto.clip == "Idle" and auto.frame == 0 and auto.next_gait == "Walk" and seen.size() == 7,
        "Automatic walk/run demonstration must close")
    auto.back()
    check(auto.clip == "RunStopL" and auto.frame == 17, "Reverse step across transition")
    for gait in ["Walk", "Run"]:
        var length: int = Motion.CLIPS[gait]
        for release in range(-12, length):
            var m := Motion.new()
            m.choose(gait)
            for i in 12 + release:
                m.advance()
            m.choose("Idle")
            for i in 13:
                if "Stop" in m.clip:
                    break
                m.advance()
            var left: bool = release <= 0 or release * 2 > length
            check(m.clip == gait + ("StopL" if left else "StopR") and m.frame == 0,
                "Stop on next contact at %s %d" % [gait, release])
            for i in 20:
                m.advance()
            check(m.clip == "Idle" and m.pose() == Motion.offset("WalkStart"), "Stop must settle")

func sample(player: AnimationPlayer, rig: Skeleton3D, name: String, frame: int) -> Dictionary:
    if player.current_animation != name:
        player.play(name)
    player.seek(float(frame) / Motion.FPS, true)
    rig.force_update_all_bone_transforms()
    var pose := {}
    for i in rig.get_bone_count():
        pose[rig.get_bone_name(i)] = rig.get_bone_global_pose(i)
    return pose

func joint(pose: Dictionary, name: String) -> Vector3:
    return pose[name].origin * 32

func same_pose(a: Dictionary, b: Dictionary, label: String) -> void:
    for name in a:
        check(a[name].origin.distance_to(b[name].origin) < 0.002 and
            a[name].basis.x.distance_to(b[name].basis.x) < 0.01 and
            a[name].basis.y.distance_to(b[name].basis.y) < 0.01, "Seam at " + label + " on " + name)

func check_gait(player: AnimationPlayer, rig: Skeleton3D, gait: String) -> void:
    var run := gait == "Run"
    var half := 9 if run else 12
    var lead := 7.5 if run else 6.5
    var speed := 2.5 if run else 13.0 / 12.0
    var power := 4 if run else 2
    var max_error := 0.0
    var idle := sample(player, rig, "WalkStart", 0)
    same_pose(idle, sample(player, rig, gait + "Start", 0), gait + " gathered")
    var first := sample(player, rig, gait, 0)
    same_pose(first, sample(player, rig, gait, half * 2), gait + " loop")
    same_pose(first, sample(player, rig, gait + "Start", 12), gait + " launch")
    var scarf := []
    var hair := []
    for frame in half * 2:
        var pose := sample(player, rig, gait, frame)
        var local := frame % half
        if not run or local <= 6:
            var foot := joint(pose, "Foot.L" if frame < half else "Foot.R")
            var expected := Vector3(3.14 if frame < half else -3.14, 3.5, lead - local * speed)
            max_error = maxf(max_error, foot.distance_to(expected))
        scarf.append((pose["Scarf0"].affine_inverse() * pose["Scarf5"].origin).z)
        hair.append(joint(pose, "Crest").distance_to(joint(pose, "Head")))
        if run:
            check(joint(pose, "Head").z > 1 and joint(pose, "Head").z < 4, "Slight lean during run")
    check(scarf.max() - scarf.min() > 0.1 and hair.max() - hair.min() > 1.5,
        gait + " secondary motion missing")
    for frame in 12:
        var pose := sample(player, rig, gait + "Start", frame)
        if not run or frame <= 7:
            var target := Vector3(-3.14, 3.5, -lead * pow(frame / 12.0, power))
            max_error = maxf(max_error, joint(pose, "Foot.R").distance_to(target))
        if frame == 6:
            check(joint(pose, "Foot.L").z > 4 and joint(pose, "Foot.L").y > 6, "First step")
            if run:
                check(joint(pose, "Head").z > 6, "Run launch lean")
    for side in ["L", "R"]:
        var stop: String = gait + "Stop" + side
        var contact := sample(player, rig, gait, 0 if side == "L" else half)
        same_pose(contact, sample(player, rig, stop, 0), stop + " contact")
        same_pose(idle, sample(player, rig, stop, Motion.CLIPS[stop]), stop + " settle")
        for frame in Motion.CLIPS[stop]:
            var pose := sample(player, rig, stop, frame)
            var front := joint(pose, "Foot." + side)
            var rear := joint(pose, "Foot.R" if side == "L" else "Foot.L")
            var expected := Vector3(3.14 if side == "L" else -3.14, 3.5,
                lead * pow(maxf(0, 1 - frame / 12.0), power))
            max_error = maxf(max_error, front.distance_to(expected))
            check(rear.z <= front.z + 0.05, "Trailing foot crossed the planted foot")
            if frame >= 12:
                check(absf(rear.z) < 0.05 and absf(rear.y - 3.5) < 0.05, "Boots must gather")
            if run and frame == 6:
                check(joint(pose, "Head").z < joint(pose, "Hips").z - 1.5, "Brake lean")
    print("%s maximum planted foot error %.3f px" % [gait, max_error])
    check(max_error < 0.25, gait + " ground contact drift exceeds a quarter pixel")
