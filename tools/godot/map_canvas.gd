extends Control

signal pressed_at(world_point: Vector2, button: int)
signal moved_at(world_point: Vector2)
signal released_at(world_point: Vector2)

const Layers = preload("res://cast_layers.gd")
const PIN := Color("#f0bc76")
const LAND := Color("#293632")
var bridge
var mode := "tiled"
var data: Dictionary = {}
var routes: Array = []
var plan: Array = []
var pending: Array[Vector2] = []
var selected_layer := -1
var selected_object := -1
var selected_key := ""
var grid := false
var scale_factor := 0.7
var origin := Vector2(20, 20)
var panning := false
var held := false
var minimum := Vector2.ZERO
var limit := Vector2(1152, 768)
var cast_layers
var tile_art: Dictionary = {}

func _ready() -> void:
	clip_contents = true
	texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	focus_mode = Control.FOCUS_ALL

func set_map(next: Dictionary, next_mode: String, route_list: Array = [], route_atlas: Dictionary = {}) -> void:
	data = next
	mode = next_mode
	routes = route_list
	plan.clear()
	pending.clear()
	selected_layer = -1
	selected_object = -1
	selected_key = ""
	limit = Vector2(data.get("width", 36) * 32, data.get("height", 24) * 32) if mode == "tiled" else Vector2(1152, 768)
	minimum = Vector2.ZERO
	if mode == "routes" and not route_atlas.is_empty():
		minimum = Vector2(route_atlas.x, route_atlas.y)
		limit = minimum + Vector2(route_atlas.width, route_atlas.height)
	if mode == "tiled":
		cast_layers = Layers.new(bridge)
	index_tiles()
	call_deferred("fit")

func fit() -> void:
	if size.x < 4 or size.y < 4:
		return
	var extent := limit - minimum
	scale_factor = clampf(minf((size.x - 28) / extent.x, (size.y - 28) / extent.y), 0.1, 6.0)
	origin = (size - extent * scale_factor) * 0.5 - minimum * scale_factor
	queue_redraw()

func zoom_at(factor: float, pos: Vector2) -> void:
	var local_point := (pos - origin) / scale_factor
	scale_factor = clampf(scale_factor * factor, 0.1, 6.0)
	origin = pos - local_point * scale_factor
	queue_redraw()

func index_tiles() -> void:
	tile_art.clear()
	for atlas in data.get("tilesets", []):
		if atlas.has("image") and int(atlas.get("columns", 0)) > 0:
			var texture: Texture2D = map_texture(atlas.image)
			var tile := Vector2(atlas.get("tilewidth", 32), atlas.get("tileheight", 32))
			for i in int(atlas.get("tilecount", 0)):
				var pos := Vector2(i % int(atlas.columns), floori(float(i) / atlas.columns)) * tile
				tile_art[int(atlas.firstgid) + i] = [texture, Rect2(pos, tile)]
		for item in atlas.get("tiles", []):
			if not item.has("image"):
				continue
			var texture: Texture2D = map_texture(item.image)
			tile_art[int(atlas.firstgid) + int(item.id)] = [texture, Rect2(Vector2.ZERO, Vector2(item.imagewidth, item.imageheight))]
	queue_redraw()

func map_texture(path: String) -> Texture2D:
	return bridge.get_texture(("src/ui/maps/" + path).simplify_path())

func layer_offset(layer: Dictionary) -> Vector2:
	return Vector2(layer.get("offsetx", 0), layer.get("offsety", 0))

func item_at(world_point: Vector2, layer: Dictionary) -> int:
	var objects: Array = layer.get("objects", [])
	var local_point := world_point - layer_offset(layer)
	for index in range(objects.size() - 1, -1, -1):
		var item: Dictionary = objects[index]
		var here := Vector2(item.x, item.y)
		if item.get("point", false):
			if here.distance_to(local_point) < maxf(11, 7 / scale_factor):
				return index
		else:
			var relative_point := (local_point - here).rotated(-deg_to_rad(item.get("rotation", 0)))
			if Rect2(Vector2.ZERO, Vector2(item.width, item.height)).has_point(relative_point):
				return index
	return -1

func _draw() -> void:
	draw_rect(Rect2(Vector2.ZERO, size), Color("#101719"))
	draw_set_transform(origin, 0, Vector2.ONE * scale_factor)
	draw_rect(Rect2(minimum, limit - minimum), LAND)
	if mode == "tiled":
		_draw_tiled()
	elif mode == "hollow":
		for name in ["hollow.png", "hollow-paths.png", "hollow-forest.png", "hollow-landmarks.png"]:
			var texture: Texture2D = bridge.get_texture("src/ui/art/" + name)
			if texture:
				draw_texture(texture, Vector2.ZERO)
		_draw_keys()
	else:
		_draw_routes()
	if grid:
		for x in range(ceili(minimum.x / 32) * 32, int(limit.x) + 1, 32):
			draw_line(Vector2(x, minimum.y), Vector2(x, limit.y), Color(1, 1, 1, 0.18), 1 / scale_factor)
		for y in range(ceili(minimum.y / 32) * 32, int(limit.y) + 1, 32):
			draw_line(Vector2(minimum.x, y), Vector2(limit.x, y), Color(1, 1, 1, 0.18), 1 / scale_factor)
	for mark in plan:
		var points := PackedVector2Array()
		for entry in mark.points:
			points.append(Vector2(entry.x, entry.y))
		draw_mark(points, mark.kind, mark.label)
	draw_mark(PackedVector2Array(pending), "path", "")
	draw_set_transform(Vector2.ZERO)

func draw_mark(points: PackedVector2Array, kind: String, label_text: String) -> void:
	if points.is_empty():
		return
	var ink := Color("#a8e5e4")
	if points.size() > 1:
		if kind == "boundary":
			points.append(points[0])
		draw_polyline(points, ink, 2 / scale_factor, true)
	for point in points:
		draw_circle(point, 4 / scale_factor, ink)
	if not label_text.is_empty():
		draw_label(points[0] + Vector2(7, -7) / scale_factor, label_text, ink)

func draw_label(point: Vector2, label_text: String, color := PIN) -> void:
	var font := ThemeDB.fallback_font
	var font_size := maxi(11, roundi(13 / scale_factor))
	var width := font.get_string_size(label_text, HORIZONTAL_ALIGNMENT_LEFT, -1, font_size).x
	draw_rect(Rect2(point - Vector2(3, font_size), Vector2(width + 6, font_size + 5)), Color("#10191ce8"))
	draw_string(font, point, label_text, HORIZONTAL_ALIGNMENT_LEFT, -1, font_size, color)

func _draw_tiled() -> void:
	var layers: Array = data.get("layers", [])
	for index in layers.size():
		var layer: Dictionary = layers[index]
		if not layer.get("visible", true):
			continue
		var tint := Color(1, 1, 1, layer.get("opacity", 1))
		var offset := layer_offset(layer)
		match layer.type:
			"tilelayer":
				var width := int(layer.width)
				for i in layer.data.size():
					var cell := Vector2(i % width, floori(float(i) / width)) * 32 + offset
					draw_tile(int(layer.data[i]), Rect2(cell, Vector2(32, 32)), tint)
			"imagelayer":
				var texture := map_texture(layer.image)
				if texture:
					draw_texture(texture, offset, tint)
			"objectgroup":
				var objects: Array = layer.get("objects", [])
				for item_index in objects.size():
					var item: Dictionary = objects[item_index]
					if not item.get("visible", true):
						continue
					var point := Vector2(item.x, item.y) + offset
					var selected := index == selected_layer and item_index == selected_object
					if item.get("point", false):
						if layer.name == "residents" and cast_layers:
							draw_resident(item, point)
						if index == selected_layer or layer.name in ["points-of-interest", "player"]:
							_draw_pin(point, str(item.name), selected)
					elif item.has("gid"):
						draw_set_transform(origin + point * scale_factor, deg_to_rad(item.get("rotation", 0)), Vector2.ONE * scale_factor)
						var box := Rect2(Vector2.ZERO, Vector2(item.width, item.height))
						draw_tile(int(item.gid), box, tint)
						if selected:
							draw_rect(box, PIN, false, 2 / scale_factor)
						draw_set_transform(origin, 0, Vector2.ONE * scale_factor)

func draw_resident(item: Dictionary, point: Vector2) -> void:
	var actor := ""
	var facing := 1.0
	for property in item.get("properties", []):
		if property.name == "actor":
			actor = property.value
		elif property.name == "facing" and property.value == "left":
			facing = -1.0
	draw_set_transform(origin + point * scale_factor, 0, Vector2(facing, 1) * scale_factor * 0.58)
	cast_layers.draw_layers(self, cast_layers.recipes.get(actor, {}), Rect2(-24, -57, 64, 64), 0, Color.WHITE)
	draw_set_transform(origin, 0, Vector2.ONE * scale_factor)

func draw_tile(gid: int, box: Rect2, tint: Color) -> void:
	var art = tile_art.get(gid)
	if art and art[0]:
		draw_texture_rect_region(art[0], box, art[1], tint)

func _draw_pin(point: Vector2, label_text: String, selected: bool) -> void:
	draw_circle(point, (6 if selected else 4) / scale_factor, PIN if selected else Color("#d8c4a0"))
	if not label_text.is_empty():
		draw_label(point + Vector2(8, 2) / scale_factor, label_text)

func key_points() -> Dictionary:
	return data.get("hollow", {}) if mode == "hollow" else data.get("mapPositions", {})

func _draw_keys() -> void:
	for key in key_points():
		var point: Dictionary = key_points()[key]
		_draw_pin(Vector2(point.x, point.y), key.replace("_", " "), key == selected_key)

func _draw_routes() -> void:
	var positions := key_points()
	for record in routes:
		if not positions.has(record.id):
			continue
		var here: Dictionary = positions[record.id]
		for edge in record.get("edges", []):
			if positions.has(edge):
				var there: Dictionary = positions[edge]
				draw_line(Vector2(here.x, here.y), Vector2(there.x, there.y), Color("#85a6a8"), 2 / scale_factor, true)
	_draw_keys()

func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouseButton:
		if event.button_index == MOUSE_BUTTON_WHEEL_UP and event.pressed:
			zoom_at(1.13, event.position)
			accept_event()
		elif event.button_index == MOUSE_BUTTON_WHEEL_DOWN and event.pressed:
			zoom_at(1 / 1.13, event.position)
			accept_event()
		elif event.button_index == MOUSE_BUTTON_MIDDLE or (event.button_index == MOUSE_BUTTON_LEFT and Input.is_key_pressed(KEY_SPACE)) or panning:
			panning = event.pressed
			accept_event()
		elif event.button_index in [MOUSE_BUTTON_LEFT, MOUSE_BUTTON_RIGHT]:
			var world_point: Vector2 = (event.position - origin) / scale_factor
			if event.pressed:
				held = event.button_index == MOUSE_BUTTON_LEFT
				pressed_at.emit(world_point, event.button_index)
			else:
				held = false
				released_at.emit(world_point)
			accept_event()
	elif event is InputEventMouseMotion:
		if panning:
			origin += event.relative
			queue_redraw()
		elif held and event.button_mask & MOUSE_BUTTON_MASK_LEFT:
			moved_at.emit((event.position - origin) / scale_factor)
