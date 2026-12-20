extends SceneTree
## Render the clothed body and record the snapped Head joint for the Aseprite cels.
## Run on a display driver with --script res://paint_source.gd -- <new directory>.

const Motion := preload("res://motion.gd")
const Sheet := preload("res://pixel_sheet.gd")
const Stage := preload("res://rig_stage.gd")

func _initialize() -> void:
    prepare.call_deferred()

func prepare() -> void:
    var args := OS.get_cmdline_user_args()
    if DisplayServer.get_name() == "headless" or args.size() != 1 or not args[0].is_absolute_path():
        push_error("Use a display driver and an absolute folder path")
        quit(1)
        return
    var folder := args[0]
    if DirAccess.make_dir_recursive_absolute(folder) != OK or not DirAccess.get_files_at(folder).is_empty():
        push_error("Choose a new or empty working directory")
        quit(1)
        return
    var sheet := Sheet.new()
    root.add_child(sheet)
    var stage := sheet.stage
    var anchors := FileAccess.open(folder.path_join("head.csv"), FileAccess.WRITE)
    if not anchors:
        quit(1)
        return
    var cell := Stage.CELL
    var atlas := Image.create(cell * Motion.COLUMNS, cell * Stage.DIRECTIONS.size() * ceili(float(Stage.POSES) / Motion.COLUMNS), false, Image.FORMAT_RGBA8)
    for layer in ["rig", "body"]:
        if layer == "body":
            for mesh: MeshInstance3D in stage.find_children("*", "MeshInstance3D", true, false):
                if str(mesh.name).left(2).to_int() <= 1:
                    mesh.hide()
        for frame in Stage.POSES:
            sheet.set_pose(frame)
            for _wait in 3:
                await RenderingServer.frame_post_draw
            var pixels := sheet.get_texture().get_image()
            for row in Stage.DIRECTIONS.size():
                var rect := Rect2i(Stage.region(row))
                if not pixels.get_region(rect).get_used_rect().has_area():
                    push_error("Empty capture at %s %d" % [Stage.DIRECTIONS[row], frame])
                    quit(1)
                    return
                atlas.blit_rect(pixels, rect, Motion.cell(frame, row) * cell)
                if layer == "rig":
                    var rig := stage.armatures[row]
                    var joint := rig.to_global(rig.get_bone_global_pose(stage.head_index).origin)
                    var origin := Vector2i((stage.camera.unproject_position(joint) / 3.0).round()) - rect.position
                    var hair := rig.get_bone_pose_position(rig.find_bone("Crest")).y * 32.0
                    var name := Motion.clip_at(frame)
                    anchors.store_line("%d,%d,%d,%d,%.4f,%s,%d,%d" % [
                        row, frame, origin.x, origin.y, hair, name,
                        frame - Motion.offset(name), Motion.CLIPS[name]])
        if atlas.save_png(folder.path_join(layer + ".png")) != OK:
            quit(1)
            return
    anchors.close()
    quit(0)
