extends HSplitContainer

signal edited
signal notice(message: String)

const Canvas = preload("res://map_canvas.gd")
const POINT_LAYERS := ["points-of-interest", "residents", "player", "lights", "effects"]
var bridge
var data: Dictionary
var kind: String
var canvas
var layer_list: OptionButton
var tool: OptionButton
var brush: SpinBox
var well: TextureRect
var prop_list: OptionButton
var inspector: CodeEdit
var plan_label: LineEdit
var plan_kind: OptionButton
var vectors: Array[Vector2] = []
var selection := -1
var pin_key := ""
var dragging := false
var drag_delta := Vector2.ZERO
var last_cell := Vector2i(-1, -1)
var history: Array[Dictionary] = []
var redo_history: Array[Dictionary] = []
var last_snapshot: Dictionary = {}
var busy := false

func setup(source, document: Dictionary, mode_name: String, extra: Dictionary) -> void:
	bridge = source
	data = document
	kind = mode_name
	size_flags_vertical = Control.SIZE_EXPAND_FILL
	var area := VBoxContainer.new()
	area.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	add_child(area)
	var bar := HBoxContainer.new()
	area.add_child(bar)
	make_button(bar, "Fit", func(): canvas.fit())
	make_button(bar, "−", func(): canvas.zoom_at(1 / 1.2, canvas.size / 2))
	make_button(bar, "+", func(): canvas.zoom_at(1.2, canvas.size / 2))
	var use_grid := CheckButton.new()
	use_grid.text = "Grid"
	bar.add_child(use_grid)
	use_grid.toggled.connect(func(on): canvas.grid = on; canvas.queue_redraw())
	make_button(bar, "Undo", undo_change)
	make_button(bar, "Redo", redo_change)
	var hint := Label.new()
	hint.text = "Wheel to zoom · Middle mouse or Space to pan"
	hint.modulate = Color("#a9bfc0")
	bar.add_child(hint)
	canvas = Canvas.new()
	canvas.bridge = bridge
	canvas.size_flags_vertical = Control.SIZE_EXPAND_FILL
	canvas.custom_minimum_size = Vector2(510, 410)
	area.add_child(canvas)
	canvas.pressed_at.connect(on_press)
	canvas.moved_at.connect(on_move)
	canvas.released_at.connect(on_release)
	canvas.set_map(extra.get("backdrop", data), "tiled" if kind == "plan" else kind, extra.get("records", []), extra.get("routeAtlas", {}))
	var scroll := ScrollContainer.new()
	scroll.custom_minimum_size.x = 294
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	add_child(scroll)
	var controls := VBoxContainer.new()
	controls.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	controls.add_theme_constant_override("separation", 8)
	scroll.add_child(controls)
	match kind:
		"tiled": tiled_controls(controls, extra.get("assets", []))
		"plan": plan_controls(controls)
		"routes": route_controls(controls, extra.get("records", []))
		_: add_label(controls, "Drag an existing point to move the Hollow marker.")
	if kind != "plan":
		add_label(controls, "Selected properties")
		inspector = CodeEdit.new()
		inspector.custom_minimum_size = Vector2(270, 290)
		inspector.wrap_mode = TextEdit.LINE_WRAPPING_BOUNDARY
		controls.add_child(inspector)
		make_button(controls, "Apply properties", apply_properties)
		if kind == "tiled":
			make_button(controls, "Duplicate selected object", duplicate_object)
			make_button(controls, "Remove selected object", remove_object)
	if kind == "tiled":
		refresh_layers()
	last_snapshot = data.duplicate(true)

func add_label(parent: Node, title: String) -> Label:
	var label := Label.new()
	label.text = title
	label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	parent.add_child(label)
	return label

func make_button(parent: Node, title: String, action: Callable) -> Button:
	var button := Button.new()
	button.text = title
	button.pressed.connect(action)
	parent.add_child(button)
	return button

func tiled_controls(parent: Control, art: Array) -> void:
	add_label(parent, "Layer")
	layer_list = OptionButton.new()
	parent.add_child(layer_list)
	layer_list.item_selected.connect(select_layer)
	make_button(parent, "Toggle selected layer visibility", toggle_layer)
	var layers := HBoxContainer.new()
	parent.add_child(layers)
	make_button(layers, "Raise layer", func(): move_layer(1))
	make_button(layers, "Lower layer", func(): move_layer(-1))
	make_button(parent, "Add object layer", add_layer)
	make_button(parent, "Add tile layer", add_tile_layer)
	add_label(parent, "Tool")
	tool = OptionButton.new()
	for name in ["Select and move", "Paint tiles", "Erase tiles", "Place point", "Place artwork"]:
		tool.add_item(name)
	parent.add_child(tool)
	add_label(parent, "Tile brush")
	brush = SpinBox.new()
	brush.min_value = 0
	brush.max_value = 1000000
	brush.value_changed.connect(func(_value): refresh_brush())
	parent.add_child(brush)
	well = TextureRect.new()
	well.custom_minimum_size = Vector2(0, 56)
	well.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	well.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	well.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	parent.add_child(well)
	make_button(parent, "Choose tile from atlas", open_atlas)
	add_label(parent, "Right-click a cell to pick its tile.")
	add_label(parent, "Artwork to place")
	prop_list = OptionButton.new()
	prop_list.clip_text = true
	prop_list.add_item("Choose a PNG")
	for path in art:
		if String(path).begins_with("src/ui/art/village/") and String(path).ends_with(".png"):
			prop_list.add_item(String(path).get_file())
			prop_list.set_item_metadata(prop_list.item_count - 1, path)
	parent.add_child(prop_list)
	make_button(parent, "Open Bellhollow in Tiled", func(): bridge.open_source("src/ui/maps/bellhollow.tmj"))

func open_atlas() -> void:
	var atlas := current_atlas()
	if atlas.is_empty():
		notice.emit("Select a tile layer to browse its atlas.")
		return
	var image: Texture2D = canvas.map_texture(atlas.image)
	if not image:
		return
	var popup := AcceptDialog.new()
	popup.title = String(atlas.name) + " atlas"
	var picture := TextureRect.new()
	picture.texture = image
	picture.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	picture.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	var zoom := minf(2.0, 940.0 / image.get_width())
	picture.custom_minimum_size = image.get_size() * zoom
	picture.gui_input.connect(func(event):
		if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
			var cell: Vector2 = (event.position / zoom / 32).floor()
			brush.value = int(atlas.firstgid + cell.y * atlas.columns + cell.x)
			tool.select(1)
			popup.hide()
	)
	popup.add_child(picture)
	popup.popup_hide.connect(popup.queue_free)
	add_child(popup)
	popup.popup_centered(picture.custom_minimum_size + Vector2(20, 80))

func prepare_art(path: String) -> bool:
	var art_index := -1
	for i in range(1, prop_list.item_count):
		if prop_list.get_item_metadata(i) == path:
			art_index = i
			break
	if art_index < 0:
		return false
	var art_layer := -1
	for i in data.layers.size():
		var layer: Dictionary = data.layers[i]
		if layer.type == "objectgroup" and layer.get("visible", true) and layer.name not in POINT_LAYERS:
			if art_layer < 0 or layer.name == "furnishings":
				art_layer = i
	if art_layer < 0:
		return false
	layer_list.select(art_layer)
	select_layer(art_layer)
	prop_list.select(art_index)
	tool.select(4)
	return true

func current_atlas() -> Dictionary:
	var layer := active_layer()
	for prop in layer.get("properties", []):
		if prop.name != "atlas":
			continue
		for atlas in data.get("tilesets", []):
			if atlas.name == prop.value:
				return atlas
	return {}

func refresh_brush() -> void:
	if not well:
		return
	var tile = canvas.tile_art.get(int(brush.value))
	if not tile or not tile[0]:
		well.texture = null
		return
	var preview := AtlasTexture.new()
	preview.atlas = tile[0]
	preview.region = tile[1]
	well.texture = preview

func plan_controls(parent: Control) -> void:
	add_label(parent, "Bellhollow planning overlay")
	add_label(parent, "Mark a landmark, trace a path or outline an area. These marks stay in the design workspace.")
	plan_label = LineEdit.new()
	plan_label.placeholder_text = "Name this mark"
	parent.add_child(plan_label)
	plan_kind = OptionButton.new()
	for name in ["Waypoint", "Path", "Boundary"]:
		plan_kind.add_item(name)
	parent.add_child(plan_kind)
	make_button(parent, "Finish mark", finish_plan_mark)
	make_button(parent, "Discard unfinished mark", func(): vectors.clear(); canvas.pending.clear(); canvas.queue_redraw())
	make_button(parent, "Remove last mark", func():
		if not data.marks.is_empty():
			data.marks.pop_back()
			remember()
	)
	canvas.plan = data.marks

func finish_plan_mark() -> void:
	var kind_name: String = ["waypoint", "path", "boundary"][plan_kind.selected]
	var minimum := 1 if kind_name == "waypoint" else (2 if kind_name == "path" else 3)
	if vectors.size() < minimum:
		notice.emit("Place at least %d point(s) on the map." % minimum)
		return
	var points: Array = []
	for point in vectors:
		points.append({"x": snappedf(point.x, 1), "y": snappedf(point.y, 1)})
	data.marks.append({"label": plan_label.text if not plan_label.text.is_empty() else kind_name.capitalize(), "kind": kind_name, "points": points})
	vectors.clear()
	canvas.pending.clear()
	remember()

func route_controls(parent: Control, records: Array) -> void:
	add_label(parent, "Drag a region to move its Routes pin. Routes and travel costs remain in the region’s content.")
	var unplaced := OptionButton.new()
	unplaced.add_item("Add an unplaced region")
	for record in records:
		if record.group == "regions" and not data.mapPositions.has(record.id):
			unplaced.add_item(record.name)
			unplaced.set_item_metadata(unplaced.item_count - 1, record.id)
	parent.add_child(unplaced)
	make_button(parent, "Place at map centre", func():
		if unplaced.selected <= 0:
			return
		var id: String = unplaced.get_item_metadata(unplaced.selected)
		data.mapPositions[id] = {"x": 576, "y": 384}
		unplaced.remove_item(unplaced.selected)
		unplaced.select(0)
		pin_key = id
		canvas.selected_key = id
		remember()
		show_selection()
	)

func refresh_layers(keep := 0) -> void:
	layer_list.clear()
	for layer in data.layers:
		layer_list.add_item(str(layer.name) + ("" if layer.get("visible", true) else "  ·  hidden"))
	var index := clampi(keep, 0, data.layers.size() - 1)
	layer_list.select(index)
	select_layer(index)

func select_layer(index: int) -> void:
	canvas.selected_layer = index
	selection = -1
	canvas.selected_object = -1
	canvas.queue_redraw()
	var atlas := current_atlas()
	brush.value = atlas.get("firstgid", 0)
	tool.select(1 if active_layer().get("type") == "tilelayer" else 0)
	show_selection()

func toggle_layer() -> void:
	var index: int = canvas.selected_layer
	var layer := active_layer()
	layer.visible = not layer.get("visible", true)
	remember()
	refresh_layers(index)

func add_layer() -> void:
	var count: int = data.get("nextlayerid", data.layers.size() + 1)
	data.layers.insert(maxi(0, int(canvas.selected_layer) + 1), {
		"id": count, "name": "art-" + str(count), "type": "objectgroup", "visible": true,
		"opacity": 1, "draworder": "index", "x": 0, "y": 0, "objects": [],
	})
	data.nextlayerid = count + 1
	remember()
	refresh_layers(int(canvas.selected_layer) + 1)

func move_layer(delta: int) -> void:
	var index: int = canvas.selected_layer
	var next := index + delta
	if index < 0 or next < 0 or next >= data.layers.size():
		return
	var moved = data.layers.pop_at(index)
	data.layers.insert(next, moved)
	remember()
	refresh_layers(next)

func add_tile_layer() -> void:
	var atlas := current_atlas()
	if atlas.is_empty():
		for existing in data.tilesets:
			if existing.name == "Loopbound Modular Village":
				atlas = existing
				break
	if atlas.is_empty():
		notice.emit("This map has no tile atlas.")
		return
	var id := int(data.nextlayerid)
	var cells: Array = []
	cells.resize(int(data.width * data.height))
	cells.fill(0)
	var index := maxi(0, int(canvas.selected_layer) + 1)
	data.layers.insert(index, {"id": id, "name": "tiles-" + str(id), "type": "tilelayer",
		"visible": true, "opacity": 1, "x": 0, "y": 0, "width": data.width, "height": data.height,
		"data": cells, "properties": [point_prop("atlas", atlas.name)]})
	data.nextlayerid = id + 1
	remember()
	refresh_layers(index)

func active_layer() -> Dictionary:
	return data.layers[canvas.selected_layer] if canvas.selected_layer >= 0 else {}

func on_press(point: Vector2, button: int) -> void:
	if point.x < canvas.minimum.x or point.y < canvas.minimum.y or point.x >= canvas.limit.x or point.y >= canvas.limit.y:
		return
	if kind == "plan" and button == MOUSE_BUTTON_LEFT:
		vectors.append(point)
		canvas.pending = vectors.duplicate()
		canvas.queue_redraw()
		if plan_kind.selected == 0:
			finish_plan_mark()
		return
	if kind != "tiled":
		pin_key = ""
		var closest := 15.0 / float(canvas.scale_factor)
		var points: Dictionary = canvas.key_points()
		for key in points:
			var distance := Vector2(points[key].x, points[key].y).distance_to(point)
			if distance < closest:
				closest = distance
				pin_key = key
		dragging = button == MOUSE_BUTTON_LEFT and not pin_key.is_empty()
		canvas.selected_key = pin_key
		show_selection()
		canvas.queue_redraw()
		return
	var layer := active_layer()
	if layer.is_empty():
		return
	if layer.type == "tilelayer":
		if button == MOUSE_BUTTON_RIGHT:
			var cell := Vector2i(((point - canvas.layer_offset(layer)) / 32).floor())
			if cell.x < 0 or cell.y < 0 or cell.x >= int(layer.width) or cell.y >= int(layer.height):
				return
			brush.value = layer.data[cell.y * int(layer.width) + cell.x]
			tool.select(1)
			return
		last_cell = Vector2i(-1, -1)
		paint(point)
	elif layer.type == "objectgroup":
		if tool.selected == 3:
			place_point(point, layer)
		elif tool.selected == 4:
			place_art(point, layer)
		else:
			selection = canvas.item_at(point, layer)
			dragging = selection >= 0 and button == MOUSE_BUTTON_LEFT
			if dragging:
				var picked: Dictionary = layer.objects[selection]
				drag_delta = Vector2(picked.x, picked.y) + canvas.layer_offset(layer) - point
			canvas.selected_object = selection
			show_selection()
			canvas.queue_redraw()

func on_move(point: Vector2) -> void:
	if kind == "plan":
		return
	if kind in ["hollow", "routes"] and dragging:
		var entry: Dictionary = canvas.key_points()[pin_key]
		entry.x = roundi(clampf(point.x, canvas.minimum.x, canvas.limit.x))
		entry.y = roundi(clampf(point.y, canvas.minimum.y, canvas.limit.y))
		canvas.queue_redraw()
	elif kind == "tiled":
		var layer := active_layer()
		if layer.get("type") == "tilelayer":
			paint(point)
		elif dragging and selection >= 0:
			var item: Dictionary = layer.objects[selection]
			var local: Vector2 = point + drag_delta - canvas.layer_offset(layer)
			item.x = roundi(local.x)
			item.y = roundi(local.y)
			canvas.queue_redraw()

func on_release(_point: Vector2) -> void:
	if dragging:
		dragging = false
		show_selection()
	remember()

func paint(point: Vector2) -> void:
	if tool.selected not in [1, 2]:
		return
	var layer := active_layer()
	var cell := Vector2i(((point - canvas.layer_offset(layer)) / 32).floor())
	if cell.x < 0 or cell.y < 0 or cell.x >= int(layer.width) or cell.y >= int(layer.height) or cell == last_cell:
		return
	var gid := 0 if tool.selected == 2 else int(brush.value)
	var atlas := current_atlas()
	if gid > 0 and (atlas.is_empty() or gid < int(atlas.firstgid) or gid >= int(atlas.firstgid + atlas.tilecount)):
		notice.emit("That tile belongs to a different atlas.")
		return
	last_cell = cell
	layer.data[cell.y * int(layer.width) + cell.x] = gid
	canvas.queue_redraw()

func next_id() -> int:
	var id := int(data.get("nextobjectid", 1))
	data.nextobjectid = id + 1
	return id

func point_prop(name: String, value: Variant, type := "string") -> Dictionary:
	return {"name": name, "type": type, "value": value}

func place_point(point: Vector2, layer: Dictionary) -> void:
	if layer.name == "player":
		notice.emit("Move the existing entrance point. Bellhollow needs exactly one.")
		return
	var id := next_id()
	var entries: Array = []
	match layer.name:
		"points-of-interest": entries = [point_prop("stopId", "stop_" + str(id)), point_prop("actions", "")]
		"residents": entries = [point_prop("actor", "neighbor")]
		"lights": entries = [point_prop("radius", 48, "int")]
		"effects": entries = [point_prop("effect", "smoke")]
	var local: Vector2 = point - canvas.layer_offset(layer)
	var item := {"id": id, "name": "Point " + str(id), "type": "", "point": true, "x": roundi(local.x),
		"y": roundi(local.y), "width": 0, "height": 0, "rotation": 0, "visible": true, "properties": entries}
	add_item(layer, item)

func place_art(point: Vector2, layer: Dictionary) -> void:
	if prop_list.selected <= 0:
		notice.emit("Choose artwork before placing it.")
		return
	if layer.name in POINT_LAYERS:
		notice.emit("Choose an artwork layer for sprites.")
		return
	var path: String = prop_list.get_item_metadata(prop_list.selected)
	var texture: Texture2D = bridge.get_texture(path)
	if not texture:
		return
	var tiled_path := path.replace("src/ui/", "../")
	var gid := 0
	var next_gid := 1
	for atlas in data.tilesets:
		next_gid = maxi(next_gid, int(atlas.firstgid + atlas.get("tilecount", 0)))
		for item in atlas.get("tiles", []):
			next_gid = maxi(next_gid, int(atlas.firstgid + item.id + 1))
			if item.get("image", "") == tiled_path:
				gid = int(atlas.firstgid + item.id)
	if gid == 0:
		gid = next_gid
		data.tilesets.append({"name": path.get_file(), "firstgid": gid, "columns": 0, "tilecount": 1, "objectalignment": "topleft",
			"tilewidth": texture.get_width(), "tileheight": texture.get_height(), "tiles": [{
				"id": 0, "image": tiled_path, "imagewidth": texture.get_width(), "imageheight": texture.get_height(),
			}]})
		canvas.index_tiles()
	var local: Vector2 = point - canvas.layer_offset(layer)
	add_item(layer, {"id": next_id(), "name": path.get_file().get_basename(), "type": "", "gid": gid,
		"x": roundi(local.x), "y": roundi(local.y), "width": texture.get_width(), "height": texture.get_height(),
		"rotation": 0, "visible": true})

func add_item(layer: Dictionary, item: Dictionary) -> void:
	if not layer.has("objects"):
		layer.objects = []
	layer.objects.append(item)
	selection = layer.objects.size() - 1
	canvas.selected_object = selection
	remember()
	show_selection()

func duplicate_object() -> void:
	if selection < 0:
		return
	var layer := active_layer()
	if layer.name == "player":
		return
	var item: Dictionary = layer.objects[selection].duplicate(true)
	item.id = next_id()
	item.name += " copy"
	item.x += 16
	item.y += 16
	for property in item.get("properties", []):
		if property.name == "stopId":
			property.value += "_" + str(item.id)
	add_item(layer, item)

func remove_object() -> void:
	if selection < 0 or active_layer().name == "player":
		return
	active_layer().objects.remove_at(selection)
	selection = -1
	canvas.selected_object = -1
	remember()
	show_selection()

func show_selection() -> void:
	if not inspector:
		return
	if kind == "tiled":
		var layer := active_layer()
		var item = layer.get("objects", [])[selection] if selection >= 0 else null
		if not item and not layer.is_empty():
			item = {}
			for key in ["name", "opacity", "visible", "offsetx", "offsety", "properties"]:
				if layer.has(key):
					item[key] = layer[key]
		inspector.text = JSON.stringify(item, "  ", false) if item else ""
	else:
		inspector.text = JSON.stringify(canvas.key_points()[pin_key], "  ", false) if not pin_key.is_empty() else ""

func apply_properties() -> void:
	var parsed = JSON.parse_string(inspector.text)
	if not parsed is Dictionary:
		notice.emit("Selected properties need a JSON object.")
		return
	if kind == "tiled":
		if selection >= 0:
			var old: Dictionary = active_layer().objects[selection]
			if typeof(parsed.get("x")) not in [TYPE_FLOAT, TYPE_INT] or typeof(parsed.get("y")) not in [TYPE_FLOAT, TYPE_INT]:
				notice.emit("Map objects need numeric x and y coordinates.")
				return
			if old.has("gid") and (float(parsed.get("width", 0)) <= 0 or float(parsed.get("height", 0)) <= 0):
				notice.emit("Artwork needs positive dimensions.")
				return
			for key in ["id", "gid", "point"]:
				if old.has(key):
					parsed[key] = old[key]
			active_layer().objects[selection] = parsed
		else:
			for key in ["name", "opacity", "visible", "offsetx", "offsety", "properties"]:
				if parsed.has(key):
					active_layer()[key] = parsed[key]
			refresh_layers(canvas.selected_layer)
	elif not pin_key.is_empty():
		canvas.key_points()[pin_key] = parsed
	remember()

func remember() -> void:
	if data != last_snapshot:
		history.append(last_snapshot)
		if history.size() > 40:
			history.pop_front()
		redo_history.clear()
		last_snapshot = data.duplicate(true)
		edited.emit()
	canvas.queue_redraw()

func restore_snapshot(snapshot: Dictionary) -> void:
	data.clear()
	data.merge(snapshot.duplicate(true))
	last_snapshot = data.duplicate(true)
	if kind == "tiled":
		canvas.index_tiles()
		refresh_layers(canvas.selected_layer)
	elif kind == "plan":
		canvas.plan = data.marks
	else:
		if not canvas.key_points().has(pin_key):
			pin_key = ""
			canvas.selected_key = ""
		show_selection()
	canvas.queue_redraw()
	edited.emit()

func undo_change() -> void:
	if not history.is_empty():
		redo_history.append(last_snapshot)
		restore_snapshot(history.pop_back())

func redo_change() -> void:
	if not redo_history.is_empty():
		history.append(last_snapshot)
		restore_snapshot(redo_history.pop_back())
