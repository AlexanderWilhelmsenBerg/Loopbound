extends SceneTree
## The field itself is the preview. This external script and the author notes
## stay out of the APK. No main scene means no autosave manager or title flow.
const Field := preload("res://field/hollow.tscn")
const Streets := preload("res://field/residents/streets.gd")
const TOWN := Streets.TOWN
const SOURCE := "res://../../art-source/hollow/field/"
const FILE := "bellhollow-street.json"
const STOPS := {"South Gate":[1188,2944],"Well Market":[1110,2333],"Bell Court":[1160,2075],
    "The loft":[1183,1989],"Northfields":[972,1004],"Mill Quay":[545,3195],"Copper Bell":[2050,2070],
    "Quay stair":[602,2963],"Swallow Lane":[2601,2388],"High Lane":[2054,602],
    "Wheat stair":[907,1058],"Upper farm":[732,610],"Barnyard":[557,471]}
const LOCKED := ["grain","fruit"] # Blender art pins
const GOLD := Color("ffd684")
const TEAL := Color("7ce1c4")
const INK := Color("112126")
var source := ProjectSettings.globalize_path(SOURCE).simplify_path()+"/"
var life: Dictionary
var street: Dictionary
var saved: Dictionary
var preview := SubViewport.new()
var game
var j
var map := Control.new()
var atlas: Texture2D
var blocked: Texture2D
var clock := HSlider.new()
var time_label := Label.new()
var status := Label.new()
var notes := RichTextLabel.new()
var household := OptionButton.new()
var fixture := OptionButton.new()
var record := OptionButton.new()
var jump := OptionButton.new()
var layers := {}
var centre := Vector2(1180,2450)
var zoom := .58
var mode := "Camera"
var changes := []
var active := "nell"
var selected := "cart"
var pin := Vector2(1110,2333)
var view := Vector2(640,360)
var overlay := ColorRect.new()

func _initialize() -> void:
    start.call_deferred()

func read_json(name: String) -> Dictionary:
    return JSON.parse_string(FileAccess.get_file_as_string(source+name))

func start() -> void:
    var args := OS.get_cmdline_user_args()
    life = read_json("bellhollow-life.json")
    street = read_json(FILE)
    saved = street.duplicate(true)
    if "--move" in args:
        for cmd in args.slice(args.find("--move")+1):
            var parts := cmd.split(",")
            if parts.size()!=3 or not parts[1].is_valid_int() or not parts[2].is_valid_int() or not shift(parts[0],Vector2(parts[1].to_int(),parts[2].to_int())):
                printerr("Invalid or pinned placement ",cmd)
                release_ui()
                quit(1)
                return
        var ok := save_plan()
        print(status.text)
        release_ui()
        quit(0 if ok else 1)
        return
    game = Field.instantiate()
    preview.size = Vector2i(view)
    preview.own_world_3d = true
    preview.gui_disable_input = true
    preview.render_target_update_mode = SubViewport.UPDATE_ALWAYS
    root.add_child(preview)
    preview.add_child(game)
    game.process_mode = Node.PROCESS_MODE_DISABLED
    game.choose_hero(0)
    game.route.travel(TOWN)
    j = game.route.journey
    j.day.bind_amulet()
    j.facts["scroll_manaControl_visit"] = true
    game.hud.hide()
    game.refresh()
    if "--check" in args:
        var ok := verify()
        release_ui()
        print("Bellhollow workshop checked" if ok else "Invalid Bellhollow workshop data")
        quit(0 if ok else 1)
        return
    root.title = "Loopbound    /    Bellhollow workshop"
    root.content_scale_size = Vector2i(1424,884)
    root.content_scale_mode = Window.CONTENT_SCALE_MODE_CANVAS_ITEMS
    root.content_scale_aspect = Window.CONTENT_SCALE_ASPECT_KEEP
    var overview := ProjectSettings.globalize_path("res://../../art-previews/hollow/field/bellhollow-overview.png").simplify_path()
    atlas = ImageTexture.create_from_image(Image.load_from_file(overview))
    blocked = j.terrain_mask
    build_ui()
    select_stop(1)
    if "--capture" in args:
        var dest := args[args.find("--capture")+1]
        for i in [1,0,2,3,5]:
            select_stop(i)
            if i==0: record.select(1)
            if i==2: record.select(2)
            if i==3:
                select_house(household_id("orren"))
                visit("work")
                layers.Routes.button_pressed=true
                layers.Sills.button_pressed=true
            if i==5: layers.Collision.button_pressed=true
            refresh()
            for tick in 6: await RenderingServer.frame_post_draw
            root.get_texture().get_image().save_png(dest+"/editor-"+str(i)+".png")
        quit()

func release_ui() -> void:
    for control in [preview,map,clock,time_label,status,notes,household,fixture,record,jump,overlay]:
        if not control.is_inside_tree(): control.free()

func bounds_of(row: Array) -> Rect2:
    var at := foot(row)
    match row[0]:
        "road-cart": return Rect2(at-Vector2(41,15),Vector2(82,30))
        "rope-frame": return Rect2(at-Vector2(23,10),Vector2(46,20))
        _: return Rect2(at-Vector2(41,25),Vector2(82,32))

func serves(row: Array, at: Vector2) -> bool:
    if not str(row[0]).begins_with("booth-"): return true
    var delta := vec(Streets.schedules[row[3]].market)-at
    return absf(delta.x)<=46 and delta.y>=14 and delta.y<=48

func shift(id: String, point: Vector2) -> bool:
    if not street.has(id) or id in LOCKED: return false
    var at := point.round()
    if not Rect2(52,48,3352,3504).has_point(at) or not serves(street[id],at): return false
    var box := bounds_of(street[id])
    box.position += at-foot(street[id])
    for other in street:
        if other==id: continue
        if box.grow(5).intersects(bounds_of(street[other])): return false
    changes.append([id,street[id].duplicate()])
    street[id][1] = at.x
    street[id][2] = at.y
    return true

func save_plan() -> bool:
    if saved!=read_json(FILE):
        status.text = "The file changed on disk. Reopen before writing."
        return false
    var rows := PackedStringArray()
    for id in street:
        rows.append("  "+JSON.stringify(id)+": "+JSON.stringify(street[id]))
    var path := source+FILE
    var file := FileAccess.open(path+".tmp",FileAccess.WRITE)
    if file:
        file.store_string("{\n"+",\n".join(rows)+"\n}\n")
        file.close()
        if read_json(FILE+".tmp")==street and DirAccess.rename_absolute(path+".tmp",path)==OK:
            saved = street.duplicate(true)
            status.text = "Plan saved. Rebuild and audit the field before play."
            return true
    status.text = "Write failed. The original plan is unchanged."
    return false

func verify() -> bool:
    if life.history.size()<3 or life.economy.is_empty() or life.households.size()!=Streets.schedules.size(): return false
    for id in Streets.schedules:
        for k in ["name","trade","house","ties","evidence"]:
            if str(life.households.get(id,{}).get(k,"")).strip_edges()=="": return false
        if not Streets.trips.has(id): return false
    for key in street:
        var item: Array = street[key]
        if item.size()!=4 or not item[3] in life.households or not game.stage.scenery.props.has(item+[key]):
            printerr("Rebuild missing street fixture ",key)
            return false
        if Streets.open(j.ground,foot(item)) or not serves(item,foot(item)):
            printerr("Collision or vendor position ",key)
            return false
    if shift("grain",Vector2.ZERO) or shift("fish",foot(street.cloth)): return false
    for stop in STOPS.values():
        if not game.route.can_stand(vec(stop),false):
            printerr("Blocked camera stop ",stop)
            return false
    # Exercise the same clock and effect flags used after Continue.
    for test in [[12,{}, "open","worn"],[12,{"scroll_manaControl_visit":true},"wet","worn"],
            [12,{"bell_done":true,"mill_done":true},"dry","repaired"],
            [21,{},"closed","worn"],[7,{},"open","worn"]]:
        var stage = game.stage.scenery
        stage.trade(test[0]*60.,test[1])
        for i in stage.street:
            var name: String = stage.street[i]
            if name in ["grain","bread"] and stage.street_state[i]!=test[2]: return false
            if name in ["guide","cart"] and stage.street_state[i]!=test[3]: return false
            if test[0]==21 and str(stage.props[i][0]).begins_with("booth-") and stage.street_state[i]!="closed": return false
            if stage.street_mesh(i).get_surface_count()==0: return false
    return true

func label(parent: Control, text: String, size := 16, col := Color.WHITE) -> Label:
    var l := Label.new()
    l.text = text
    l.add_theme_font_size_override("font_size",size)
    l.modulate = col
    parent.add_child(l)
    return l

func row(parent: Control) -> HBoxContainer:
    var box := HBoxContainer.new()
    box.add_theme_constant_override("separation",10)
    parent.add_child(box)
    return box

func button(parent: Control, title: String, action: Callable, toggle := false, pressed := false) -> Button:
    var b := Button.new()
    b.text = title
    b.toggle_mode = toggle
    b.button_pressed = pressed
    if toggle: b.toggled.connect(action)
    else: b.pressed.connect(action)
    parent.add_child(b)
    return b

func options(parent: Control, values: Array, action: Callable, menu := OptionButton.new()) -> OptionButton:
    menu.allow_reselect = true
    for v in values: menu.add_item(v)
    menu.item_selected.connect(action)
    parent.add_child(menu)
    return menu

func build_ui() -> void:
    overlay.color = INK
    root.add_child(overlay)
    overlay.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
    var panel := VBoxContainer.new()
    overlay.add_child(panel)
    panel.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT,Control.PRESET_MODE_MINSIZE,20)
    panel.add_theme_constant_override("separation",10)
    var bar := row(panel)
    label(bar,"BELLHOLLOW",24,GOLD)
    label(bar,"   Field workshop     /     ",16,TEAL)
    options(bar,STOPS.keys(),select_stop,jump)
    jump.select(1)
    button(bar,"Entire map",func(): centre=j.extent*.5; zoom=.182; map.queue_redraw())
    button(bar,"−",func(): magnify(.75,map.size*.5))
    button(bar,"+",func(): magnify(1.3333,map.size*.5))
    label(bar,"    Show",15,TEAL)
    for layer in ["Roads","Sills","Collision","Routes","People","Plan"]:
        layers[layer] = button(bar,layer,func(_v): map.queue_redraw(),true,layer in ["People","Plan"])
    var columns := row(panel)
    columns.size_flags_vertical = Control.SIZE_EXPAND_FILL
    var left := VBoxContainer.new()
    left.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    columns.add_child(left)
    map.clip_contents = true
    map.size_flags_vertical = Control.SIZE_EXPAND_FILL
    left.add_child(map)
    map.draw.connect(draw_map)
    map.gui_input.connect(map_input)
    var actions := row(left)
    options(actions,["Camera","Move fixture"],func(i): mode=["Camera","Move fixture"][i])
    options(actions,street.keys(),select_fixture,fixture)
    button(actions,"Undo",undo)
    button(actions,"Save plan",func(): save_plan())
    actions.add_child(status)
    status.add_theme_font_size_override("font_size",13)
    label(left,"Left click to place   ·   Right drag to pan   ·   Wheel to zoom   ·   Gold frame shows the game camera",14,TEAL)
    var right := VBoxContainer.new()
    right.custom_minimum_size.x = 640
    right.add_theme_constant_override("separation",8)
    columns.add_child(right)
    var t := row(right)
    label(t,"FIELD   /   640 × 360",15,GOLD)
    t.add_child(time_label)
    time_label.custom_minimum_size.x = 52
    clock.min_value = 0
    clock.max_value = 1439
    clock.step = 1
    clock.value = 735
    clock.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    t.add_child(clock)
    clock.value_changed.connect(func(_v): refresh())
    button(t,"Bell fixed",func(on): fact("bell_done",on),true)
    button(t,"Mill fixed",func(on): fact("mill_done",on),true)
    var frame := TextureRect.new()
    frame.texture = preview.get_texture()
    frame.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
    right.add_child(frame)
    var choose := row(right)
    options(choose,["Households","History","Economy"],func(_i): refresh(),record)
    var names := []
    for id in life.households: names.append(life.households[id].name)
    options(choose,names,select_house,household)
    for stop in ["home","work","market","inn","now"]:
        button(choose,stop.capitalize(),visit.bind(stop))
    notes.size_flags_vertical = Control.SIZE_EXPAND_FILL
    notes.bbcode_enabled = true
    notes.add_theme_constant_override("line_separation",4)
    right.add_child(notes)
    label(right,"The preview uses the last baked field. Unsaved positions appear on the plan.",14,TEAL)
func vec(a: Array) -> Vector2: return Vector2(a[0],a[1])
func foot(a: Array) -> Vector2: return Vector2(a[1],a[2])
func screen(p: Vector2) -> Vector2: return map.size*.5+(p-centre)*zoom
func world(p: Vector2) -> Vector2: return centre+(p-map.size*.5)/zoom
func household_id(id: String) -> int: return life.households.keys().find(id)

func fact(key: String, on: bool) -> void:
    if on: j.facts[key]=true
    else: j.facts.erase(key)
    refresh()

func select_stop(i: int) -> void:
    jump.select(i)
    pin = vec(STOPS.values()[i])
    centre = pin-Vector2(0,30)
    zoom = .74
    refresh()

func visit(stop: String) -> void:
    var routine: Dictionary = Streets.schedules[active]
    var p: Vector2
    match stop:
        "work": p = Streets.work(j.areas[TOWN],active)
        "now": p = j.streets.poses[active].at
        _: p = vec(routine[stop])
    pin = p
    for offset in [Vector2(38,26),Vector2(-38,26),Vector2(0,44),Vector2(40,0)]:
        if game.route.can_stand(p+offset,false):
            pin = p+offset
            break
    centre = p
    refresh()

func select_house(i: int) -> void:
    household.select(i)
    record.select(0)
    active = life.households.keys()[i]
    refresh()

func select_fixture(i: int) -> void:
    selected = street.keys()[i]
    centre = foot(street[selected])
    select_house(household_id(street[selected][3]))
    status.text = "Pinned artwork" if selected in LOCKED else str(centre)

func undo() -> void:
    if changes.is_empty(): return
    var last: Array = changes.pop_back()
    street[last[0]] = last[1]
    status.text = "Undid move · "+str(last[0])
    map.queue_redraw()

func magnify(mult: float, anchor: Vector2) -> void:
    var p := world(anchor)
    zoom = clampf(zoom*mult,.14,2.)
    centre += p-world(anchor)
    map.queue_redraw()

func map_input(e: InputEvent) -> void:
    if e is InputEventMouseMotion and e.button_mask & MOUSE_BUTTON_MASK_RIGHT:
        centre = (centre-e.relative/zoom).clamp(Vector2.ZERO,j.extent)
        map.queue_redraw()
    if not e is InputEventMouseButton or not e.pressed: return
    match e.button_index:
        MOUSE_BUTTON_WHEEL_UP: magnify(1.2,e.position)
        MOUSE_BUTTON_WHEEL_DOWN: magnify(1./1.2,e.position)
        MOUSE_BUTTON_LEFT:
            var p := world(e.position).round()
            if mode=="Camera":
                if not game.route.can_stand(p,false):
                    status.text = "Pick a clear approach."
                    return
                pin = p
                status.text = str(pin)
                refresh()
            elif shift(selected,p):
                status.text = "Draft · "+str(p)
                map.queue_redraw()
            else: status.text = "Check pins, overlap and seller distance."

func refresh() -> void:
    var minutes := int(clock.value)
    time_label.text = "%02d:%02d   ↑ %d" % [floori(minutes/60.),minutes%60,roundi(j.elevation_at(pin))]
    time_label.tooltip_text = "Height in field units above Mill Brook"
    j.day.minutes = fposmod(minutes-j.day.START,j.day.DAY)
    j.streets.update(j.day)
    game.elapsed = 28.
    game.route.arrive(pin,2)
    game.refresh()
    game.camera.force_update_scroll()
    map.queue_redraw()
    var d: Dictionary = life.households[active]
    var text := ""
    if record.selected==0:
        var place: String = j.streets.poses[active].stop
        if place=="": place = "walking"
        if active in ["patient","toren"]: place += "  ·  story dependent"
        text = "[color=#ffda91][font_size=22]%s[/font_size]     /     %s[/color]    ·    %s\n" % [d.name,d.trade,place]
        text += "\n"+d.house+"\n\n"+d.ties+"\n\n[color=#83e3c8]On the street[/color]   "+d.evidence
        var calls := PackedStringArray()
        for a in Streets.schedules[active].depart:
            calls.append("%02d:%02d %s"%[floori(a[0]/100.),int(a[0])%100,a[1]])
        text += "\n\n[color=#83e3c8]Departures[/color]   "+"   /   ".join(calls)
    else:
        for note in life["history" if record.selected==1 else "economy"]:
            text += "[color=#ffda91][b]"+note.title+"[/b][/color]    "+note.text+"\n\n"
    notes.text = text

func draw_map() -> void:
    var dest := Rect2(screen(Vector2.ZERO),Vector2(j.extent)*zoom)
    map.draw_texture_rect(atlas,dest,false)
    if layers.Collision.button_pressed:
        if not map.has_node("Mask"):
            var mask := TextureRect.new()
            mask.name="Mask"
            mask.mouse_filter=Control.MOUSE_FILTER_IGNORE
            mask.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
            mask.texture=blocked
            mask.texture_filter=CanvasItem.TEXTURE_FILTER_NEAREST
            var mat := ShaderMaterial.new()
            mat.shader=Shader.new()
            mat.shader.code="shader_type canvas_item; void fragment(){COLOR=vec4(0.97,0.14,0.22,step(texture(TEXTURE,UV).r,0.5)*0.46);}"
            mask.material=mat
            map.add_child(mask)
        var layer := map.get_node("Mask") as TextureRect
        layer.position=dest.position
        layer.size=dest.size
        layer.show()
    elif map.has_node("Mask"): map.get_node("Mask").hide()
    if layers.Roads.button_pressed:
        for r in j.areas[TOWN].roads:
            var path := PackedVector2Array()
            for i in range(1,r.size()-1,2): path.append(screen(Vector2(r[i],r[i+1])))
            map.draw_polyline(path,Color(1,.92,.7,.8),2)
    if layers.Sills.button_pressed:
        for box in game.stage.footprints:
            var rect := Rect2(screen(Vector2(box.position.x,box.position.z*.64)),Vector2(box.size.x,box.size.z*.64)*zoom)
            map.draw_rect(rect,Color(.98,.79,.51,.7),false,1.6)
        for house in game.stage.houses.get_children():
            var p := screen(Vector2(house.position.x,house.position.z))
            var width := Vector2(16*zoom,0)
            map.draw_line(p-width,p+width,GOLD,4)
            map.draw_line(p,p+Vector2(0,50*zoom),TEAL,2)
    if layers.Routes.button_pressed:
        for trip in Streets.trips[active]:
            var path := PackedVector2Array()
            for v in trip.path: path.append(screen(v))
            if path.size()>1: map.draw_polyline(path,TEAL,2)
    if layers.People.button_pressed:
        for id in j.streets.poses:
            if not game.visible_person(id): continue
            var p := screen(j.streets.poses[id].at)
            map.draw_circle(p,5,INK)
            map.draw_circle(p,3.5,GOLD if id==active else TEAL)
    var frame := Rect2(screen(game.camera.position-view*.5),view*zoom)
    map.draw_rect(frame,INK,false,5)
    map.draw_rect(frame,GOLD,false,2.5)
    if layers.Plan.button_pressed:
        for key in street:
            var box := bounds_of(street[key])
            var mark := Rect2(screen(box.position),box.size*zoom)
            map.draw_rect(mark,GOLD if selected==key else Color.WHITE,false,2.)
            if zoom>.44:
                var w := ThemeDB.fallback_font.get_string_size(key,HORIZONTAL_ALIGNMENT_LEFT,-1,14).x
                map.draw_rect(Rect2(mark.position-Vector2(0,21),Vector2(w+10,21)),INK)
                map.draw_string(ThemeDB.fallback_font,mark.position+Vector2(5,-6),key,HORIZONTAL_ALIGNMENT_LEFT,-1,14,GOLD)
    map.draw_arc(screen(pin),7,0,TAU,20,Color.WHITE,2)
