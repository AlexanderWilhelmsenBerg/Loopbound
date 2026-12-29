extends Node2D
## Run this scene directly. No world state, input bindings or save data needed.
const Actor := preload("res://action_studio/actor.gd")
const Spell := Actor.Spell
const BRIDGE := preload("res://field/ground.png")
const DISPLAY := preload("res://field/type/Almendra-Bold.ttf")
const TEXT := preload("res://field/type/CrimsonText-SemiBold.ttf")
const GOLD := Color("ffcf75")
const PAPER := Color("fff2ce")
const MINT := Color("9edcca")
const DARK := Color("0d202e")
const OCEAN := Color("1b3845")
const PEOPLE := ["Kestrel", "Wren"]
const DIRECTIONS := ["North", "Northeast", "East", "Southeast", "South", "Southwest", "West", "Northwest"]
const OPTIONS := ["Follow action", "None", "ManaControl", "Glyphs", "Evocation", "Life", "Magitek", "ManaFusion", "Transmutation"]
var leads: Array[Actor] = []
var panel := Control.new()
var motion := OptionButton.new()
var effect := OptionButton.new()
var heading := OptionButton.new()
var kind := OptionButton.new()
var pause := Button.new()
var settings: Array[HSlider] = []
var time := 0.0
var playing := true

func _ready() -> void:
    texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
    for i in 2:
        var actor := Actor.new()
        actor.person = i
        actor.playing = false
        actor.position = Vector2(256 + i * 512, 309)
        actor.scale = Vector2.ONE * 3
        add_child(actor)
        leads.append(actor)
    controls()
    choose("ManaControl", 4)

static func title(key: String) -> String:
    return key.replace("ManaControl", "Mana Control").replace("ManaFusion", "Mana Fusion")

func caption(word: String, x: int, y: int, font: Font, height: int, tint: Color) -> void:
    var w := font.get_string_size(word, HORIZONTAL_ALIGNMENT_LEFT, -1, height).x
    var p := Vector2(x - roundf(w/2), y)
    draw_string_outline(font, p + Vector2(0, 2), word, HORIZONTAL_ALIGNMENT_LEFT, -1, height, 6, DARK)
    draw_string(font, p, word, HORIZONTAL_ALIGNMENT_LEFT, -1, height, tint)

func gem(x: int, y: int, r: int, color: Color) -> void:
    draw_colored_polygon(PackedVector2Array([Vector2(x-r,y), Vector2(x,y-r), Vector2(x+r,y), Vector2(x,y+r)]), color)

func _draw() -> void:
    draw_rect(Rect2(0, 0, 1024, 640), DARK)
    draw_texture_rect_region(BRIDGE, Rect2(0, 0, 1026, 432), Rect2(733, 1043, 342, 144), Color("94a3b3"))
    for i in 102:
        draw_rect(Rect2(0, i, 1024, 1), Color(DARK, 0.92 * (1 - i/102.0)))
        draw_rect(Rect2(0, 431-i, 1024, 1), Color(DARK, minf(1, 1.45 - i/68.0)))
    var label := title(leads[0].pose)
    var fx := active_school()
    if fx != "None":
        if fx != leads[0].pose:
            label += "  ·  " + title(fx)
        if Spell.TYPES[fx].size() > 1:
            label += "  ·  " + kind.get_item_text(kind.selected)
    caption(label, 512, 53, DISPLAY, 47, PAPER)
    caption(DIRECTIONS[leads[0].heading], 512, 84, TEXT, 24, MINT)
    for s in [-1, 1]:
        var x := roundi(leads[0 if s == -1 else 1].position.x)
        caption(PEOPLE[0 if s == -1 else 1], x, 398, DISPLAY, 37, PAPER)
        for j in [-1, 1]:
            draw_line(Vector2(x+j*80, 386), Vector2(x+j*165, 386), GOLD, 1.4)
            gem(x+j*80, 386, 4, GOLD)
            gem(x+j*165, 386, 2, GOLD)
    draw_line(Vector2(27, 426), Vector2(997, 426), Color("537471"), 1)
    gem(512, 426, 8, GOLD)
    gem(512, 426, 5, DARK)
    gem(512, 426, 2, PAPER)
    if panel.visible:
        for i in 4:
            caption(["Action", "Spell layer", "Variant", "Direction"][i], 135 + i*235 if i < 3 else 778, 457, TEXT, 22, GOLD)
        for i in 3:
            var value := settings[i].value
            var unit := "%d°" % value if i == 0 else "%d%%" % value
            caption(["Hue", "Aura size", "Intensity"][i] + "   " + unit, 167+i*307, 552, TEXT, 23, MINT)
        caption("Left / Right   ·   Turn       Up / Down   ·   Change action       Space   ·   Pause       R   ·   Reset spell", 512, 624, TEXT, 19, PAPER)

func skin(bg: Color, line_color: Color) -> StyleBoxFlat:
    var box := StyleBoxFlat.new()
    box.bg_color = bg
    box.border_color = line_color
    box.set_border_width_all(2)
    box.set_corner_radius_all(7)
    box.content_margin_left = 13
    box.content_margin_right = 13
    return box

func button(widget: Button, x: int, width: int) -> void:
    widget.position = Vector2(x, 468)
    widget.size = Vector2(width, 48)
    widget.focus_mode = Control.FOCUS_NONE
    widget.add_theme_font_override("font", TEXT)
    widget.add_theme_font_size_override("font_size", 23)
    for state in ["normal", "hover", "pressed", "disabled"]:
        var active: bool = state in ["hover", "pressed"]
        widget.add_theme_stylebox_override(state, skin(Color("285263") if active else OCEAN, GOLD if active else Color("457073")))
        widget.add_theme_color_override("font_" + state + "_color" if state != "normal" else "font_color", PAPER if state != "disabled" else MINT)
    panel.add_child(widget)

func menu(widget: OptionButton, x: int, width: int, entries: Array, callback: Callable) -> void:
    for item in entries:
        widget.add_item(title(item))
    widget.fit_to_longest_item = false
    button(widget, x, width)
    var popup := widget.get_popup()
    popup.add_theme_font_override("font", TEXT)
    popup.add_theme_font_size_override("font_size", 23)
    popup.add_theme_stylebox_override("panel", skin(DARK, GOLD))
    popup.add_theme_color_override("font_color", PAPER)
    popup.add_theme_constant_override("v_separation", 9)
    widget.item_selected.connect(callback)

func controls() -> void:
    panel.size = Vector2(1024, 640)
    add_child(panel)
    menu(motion, 24, 222, Actor.POSES, func(i): pick_motion(Actor.POSES[i]))
    menu(effect, 259, 222, OPTIONS, func(i): set_fx(OPTIONS[i]))
    menu(kind, 494, 222, [], func(i): change_variant(i))
    menu(heading, 729, 98, Actor.VIEWS, func(i): turn(i))
    button(pause, 842, 158)
    pause.text = "Pause"
    pause.pressed.connect(toggle)
    for i in 3:
        var slider := HSlider.new()
        slider.position = Vector2(46 + i*307, 564)
        slider.size = Vector2(245, 32)
        slider.min_value = [-180, 50, 0][i]
        slider.max_value = [180, 180, 100][i]
        slider.step = 1
        slider.focus_mode = Control.FOCUS_NONE
        slider.add_theme_stylebox_override("slider", skin(OCEAN, Color("487371")))
        slider.add_theme_stylebox_override("grabber_area", skin(MINT, MINT))
        panel.add_child(slider)
        settings.append(slider)
        slider.value_changed.connect(func(_v): tune())
    reset()

func reset() -> void:
    for i in 3:
        settings[i].set_value_no_signal([0, 100, 100][i])
    if effect.selected >= 0:
        tune()

func tune() -> void:
    for actor in leads:
        for spell: Spell in actor.spells:
            spell.hue_degrees = settings[0].value
            spell.aura_scale = settings[1].value / 100
            spell.intensity = settings[2].value / 100
    seek(time)
    queue_redraw()

func choose(key: String, direction: int, variant := 0) -> void:
    motion.select(Actor.POSES.find(key))
    time = 0.0
    for actor in leads:
        actor.pose = key
    turn(direction)
    set_fx("Follow action", variant)

func pick_motion(key: String) -> void:
    var chosen: String = OPTIONS[effect.selected]
    var index := kind.selected
    choose(key, heading.selected)
    if chosen != "Follow action":
        set_fx(chosen, index)

func active_school() -> String:
    var chosen: String = OPTIONS[effect.selected]
    if chosen == "Follow action":
        return leads[0].pose if leads[0].pose in Spell.TYPES else "None"
    return chosen

func frame_cast() -> void:
    # Allow room for a full east/west shot and the outer glow at 180%.
    var casting := active_school() == "Evocation"
    for i in 2:
        var actor := leads[i]
        var side := -1 if i == 0 else 1
        var distance := 256
        if casting:
            if actor.heading in [2, 6]:
                distance = 176
            elif actor.heading in [1, 3, 5, 7]:
                distance = 215
        actor.position.x = 512 + side * distance

func turn(direction: int) -> void:
    heading.select(direction)
    for actor in leads:
        actor.heading = direction
    frame_cast()
    seek(time)
    queue_redraw()

func set_fx(selection: String, variant := 0) -> void:
    effect.select(OPTIONS.find(selection))
    var key := active_school()
    frame_cast()
    kind.clear()
    for item in Spell.TYPES.get(key, ["None"]):
        kind.add_item(item)
    kind.disabled = kind.item_count < 2
    kind.select(variant)
    for actor in leads:
        actor.clear_spells()
        if key != "None":
            actor.add_spell(key, variant)
    tune()

func change_variant(index: int) -> void:
    kind.select(index)
    for actor in leads:
        actor.spells[0].variant = index
    seek(time)
    queue_redraw()

func toggle() -> void:
    playing = not playing
    pause.text = "Pause" if playing else "Play"

func _unhandled_key_input(event: InputEvent) -> void:
    if not event.is_pressed() or event.is_echo():
        return
    match event.keycode:
        KEY_SPACE: toggle()
        KEY_R: reset()
        KEY_LEFT: turn(posmod(heading.selected - 1, 8))
        KEY_RIGHT: turn(posmod(heading.selected + 1, 8))
        KEY_UP, KEY_DOWN:
            var step := 1 if event.keycode == KEY_DOWN else -1
            pick_motion(Actor.POSES[posmod(motion.selected + step, Actor.POSES.size())])

func _process(delta: float) -> void:
    if playing:
        seek(time + delta)

func seek(t: float) -> void:
    time = t
    for actor in leads:
        actor.seek(t)
