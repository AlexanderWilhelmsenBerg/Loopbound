extends Node2D
## Play matching start, cycle and stop clips on all eight headings. Tap a view to inspect it.

const Sheet := preload("res://pixel_sheet.gd")
const Board := preload("res://board.gd")
const Stage := preload("res://rig_stage.gd")
const PAINT := preload("res://kestrel-walk.png")
const Motion := preload("res://motion.gd")
var motion := Motion.new()
var walk_held := false
var run_held := false
var sheet: Sheet
var board := Board.new()
var elapsed := 0.0
var pose := -1
var playing := true
var exporting := false

func _ready() -> void:
    scale = Vector2(2, 2)
    texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
    add_child(board)
    board.show_behind_parent = true
    show_motion()
    var args := OS.get_cmdline_user_args()
    if args.size() == 2 and args[0] in ["--capture", "--capture-rig"]:
        if args[0] == "--capture-rig":
            toggle_paint()
        exporting = true
        capture.call_deferred(args[1])

func _process(delta: float) -> void:
    if exporting or not playing:
        return
    elapsed += delta
    while elapsed >= 1.0 / Motion.FPS:
        elapsed -= 1.0 / Motion.FPS
        motion.advance()
        show_motion()

func show_motion() -> void:
    var phase := motion.clip.replace("Start", " start").replace("StopL", " stop").replace("StopR", " stop").to_upper()
    if board.phase != phase or board.command != motion.request:
        board.phase = phase
        board.command = motion.request
        board.queue_redraw()
    set_pose(motion.pose())

func choose(command: String) -> void:
    motion.choose(command)
    playing = true
    show_motion()

func set_pose(frame: int) -> void:
    if pose == frame:
        return
    pose = posmod(frame, Stage.POSES)
    if sheet:
        sheet.set_pose(pose)
    queue_redraw()

func toggle_paint() -> void:
    board.painted = not board.painted
    if board.painted:
        sheet.queue_free()
        sheet = null
    else:
        sheet = Sheet.new()
        add_child(sheet)
        sheet.set_pose(pose)
    board.queue_redraw()
    queue_redraw()

func sprite_rect(heading: int) -> Rect2:
    if sheet:
        return Stage.region(heading)
    return Rect2(Motion.cell(pose, heading) * Stage.CELL, Vector2.ONE * Stage.CELL)

func atlas_texture() -> Texture2D:
    return sheet.get_texture() if sheet else PAINT

func select(i: int) -> void:
    board.detail = i
    board.queue_redraw()
    queue_redraw()

func _unhandled_input(event: InputEvent) -> void:
    if exporting:
        return
    if event is InputEventKey and not event.echo and event.keycode in [KEY_W, KEY_SHIFT]:
        if event.keycode == KEY_W:
            walk_held = event.pressed
        else:
            run_held = event.pressed
        choose("Run" if run_held else "Walk" if walk_held else Motion.IDLE)
        return
    if event is InputEventKey and event.pressed and not event.echo:
        match event.keycode:
            KEY_SPACE:
                playing = not playing
            KEY_A:
                choose(Motion.AUTO)
            KEY_R:
                toggle_paint()
            KEY_ESCAPE:
                select(-1)
            KEY_LEFT, KEY_RIGHT:
                var current := maxi(0, board.detail) if event.keycode == KEY_LEFT else board.detail
                select(posmod(current + (1 if event.keycode == KEY_RIGHT else -1), 8))
            KEY_PERIOD, KEY_COMMA:
                playing = false
                elapsed = 0.0
                if event.keycode == KEY_PERIOD:
                    motion.advance()
                else:
                    motion.back()
                show_motion()
            _:
                if event.keycode >= KEY_1 and event.keycode <= KEY_8:
                    select(event.keycode - KEY_1)
    if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
        var p := to_local(event.position)
        for i in Board.COMMANDS.size():
            if Board.control(i).has_point(p):
                choose(Board.COMMANDS[i])
                return
        if Board.SWITCH.has_point(p):
            toggle_paint()
        elif p.y >= 32:
            select(-1 if board.detail >= 0 else clampi(floori(p.x/128.0),0,3) + (4 if p.y>=176 else 0))

func _draw() -> void:
    var atlas := atlas_texture()
    if board.detail == -1:
        for i in 8:
            var top_left := Board.foot(i) - Vector2i(64,112)
            draw_texture_rect_region(atlas, Rect2(top_left,Vector2(128,128)), sprite_rect(i))
    else:
        draw_texture_rect_region(atlas, Rect2(128,38,256,256), sprite_rect(board.detail))

## Run with -- --capture <empty directory>. Require a real rendering device.
func capture(folder: String) -> void:
    if DisplayServer.get_name() == "headless" or not folder.is_absolute_path():
        push_error("Capture requires a display driver and an absolute output path.")
        get_tree().quit(1)
        return
    if DirAccess.make_dir_recursive_absolute(folder) != OK or not DirAccess.get_files_at(folder).is_empty():
        push_error("Choose a new or empty capture directory.")
        get_tree().quit(1)
        return
    # Save every unique cel, including both leading-foot stops. The recorded
    # performance below uses only the subset visited by automatic playback.
    var pixels := PAINT.get_image()
    pixels.convert(Image.FORMAT_RGBA8)
    var atlas := Image.create(pixels.get_width(), pixels.get_height(), false, Image.FORMAT_RGBA8)
    for frame in Stage.POSES:
        set_pose(frame)
        if sheet:
            for _wait in 3:
                await RenderingServer.frame_post_draw
            pixels = sheet.get_texture().get_image()
        for i in 8:
            var region := Rect2i(sprite_rect(i))
            var bounds := pixels.get_region(region).get_used_rect()
            var safe := Rect2i(1, 1, Stage.CELL - 2, Stage.CELL - 2)
            if not bounds.has_area() or not safe.encloses(bounds):
                push_error("Empty or clipped sprite on %s pose %d" % [Stage.DIRECTIONS[i], frame])
                get_tree().quit(1)
                return
            atlas.blit_rect(pixels, region, Motion.cell(frame, i) * Stage.CELL)
    if atlas.save_png(folder.path_join("kestrel.png")) != OK:
        get_tree().quit(1)
        return
    for tick in Motion.DEMO_FRAMES:
        show_motion()
        for _wait in (3 if sheet else 1):
            await RenderingServer.frame_post_draw
        var screen := get_viewport().get_texture().get_image()
        if screen.save_png(folder.path_join("motion%03d.png" % tick)) != OK:
            get_tree().quit(1)
            return
        motion.advance()
    get_tree().quit()
