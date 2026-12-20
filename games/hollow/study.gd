extends Node2D
## Play the same Blender action on all eight headings. Tap a view to inspect it.

const Sheet := preload("res://pixel_sheet.gd")
const Board := preload("res://board.gd")
const Stage := preload("res://rig_stage.gd")
const PAINT := preload("res://kestrel-walk.png")
const CYCLE := Stage.POSES / 30.0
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
    set_pose(0)
    var args := OS.get_cmdline_user_args()
    if args.size() == 2 and args[0] in ["--capture", "--capture-rig"]:
        if args[0] == "--capture-rig":
            toggle_paint()
        exporting = true
        capture.call_deferred(args[1])

func _process(delta: float) -> void:
    if exporting or not playing:
        return
    elapsed = fposmod(elapsed + delta, CYCLE)
    set_pose(floori(elapsed * Stage.POSES / CYCLE))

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
    return Rect2(Vector2(pose, heading) * Stage.CELL, Vector2.ONE * Stage.CELL)

func atlas_texture() -> Texture2D:
    return sheet.get_texture() if sheet else PAINT

func select(i: int) -> void:
    board.detail = i
    board.queue_redraw()
    queue_redraw()

func _unhandled_input(event: InputEvent) -> void:
    if exporting:
        return
    if event is InputEventKey and event.pressed and not event.echo:
        match event.keycode:
            KEY_SPACE:
                playing = not playing
            KEY_R:
                toggle_paint()
            KEY_ESCAPE:
                select(-1)
            KEY_LEFT, KEY_RIGHT:
                var current := maxi(0, board.detail) if event.keycode == KEY_LEFT else board.detail
                select(posmod(current + (1 if event.keycode == KEY_RIGHT else -1), 8))
            KEY_PERIOD, KEY_COMMA:
                playing = false
                set_pose(pose + (1 if event.keycode == KEY_PERIOD else -1))
                elapsed = pose * CYCLE / Stage.POSES
            _:
                if event.keycode >= KEY_1 and event.keycode <= KEY_8:
                    select(event.keycode - KEY_1)
    if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
        var p := to_local(event.position)
        if Board.SWITCH.has_point(p):
            toggle_paint()
        elif p.y >= 32:
            select(-1 if board.detail >= 0 else clampi(floori(p.x/128.0),0,3) + (4 if p.y>=176 else 0))

func _draw() -> void:
    var atlas := atlas_texture()
    for i in Stage.POSES:
        var color := Board.GOLD if i == pose else Color("41676a")
        draw_rect(Rect2(352+i*6, 12, 4, 7), color)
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
    var atlas := Image.create(Stage.CELL * Stage.POSES, Stage.CELL * 8, false, Image.FORMAT_RGBA8)
    var pixels := PAINT.get_image()
    pixels.convert(Image.FORMAT_RGBA8)
    for frame in Stage.POSES:
        set_pose(frame)
        # Sync the skeleton, world, resolve pass and display before reading pixels.
        for _wait in 3:
            await RenderingServer.frame_post_draw
        if sheet:
            pixels = sheet.get_texture().get_image()
        if pixels.get_used_rect().size == Vector2i.ZERO:
            push_error("No visible actor in capture")
            get_tree().quit(1)
            return
        var screen := get_viewport().get_texture().get_image()
        if screen.save_png(folder.path_join("walk%02d.png" % frame)) != OK:
            get_tree().quit(1)
            return
        for i in 8:
            var region := Rect2i(sprite_rect(i))
            var bounds := pixels.get_region(region).get_used_rect()
            var safe := Rect2i(1, 1, Stage.CELL - 2, Stage.CELL - 2)
            if not bounds.has_area() or not safe.encloses(bounds):
                push_error("Empty or clipped sprite on %s pose %d" % [Stage.DIRECTIONS[i], frame])
                get_tree().quit(1)
                return
            atlas.blit_rect(pixels,region,Vector2i(frame,i)*Stage.CELL)
    var result := atlas.save_png(folder.path_join("kestrel.png"))
    get_tree().quit(0 if result == OK else 1)
