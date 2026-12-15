extends RefCounted

const PLAYER_ART := "src/ui/art/player/"
var bridge
var manifest: Dictionary
var recipes: Dictionary

func _init(source) -> void:
	bridge = source
	manifest = bridge.read_json(PLAYER_ART + "clips.json")
	recipes = bridge.read_json("src/ui/art/cast.json")

func draw_layers(target: CanvasItem, look: Dictionary, box: Rect2, frame: int, tint := Color.WHITE) -> void:
	if look.is_empty() or manifest.is_empty():
		return
	var cell := int(manifest.size)
	var outfit: int = manifest.outfits.find(look.outfit) * int(manifest.rows)
	layer(target, "clothes", outfit, cell, frame, box, tint)
	layer(target, "cast", part_row("coat", look.coat), cell, frame, box, tint)
	layer(target, "cast", part_row("head", look.head), cell, frame, box, tint)
	layer(target, "cast", part_row("hat", look.hat), cell, frame, box, tint)
	layer(target, "sleeves", outfit, cell, frame, box, tint)
	var tone: String = manifest.cast.complexions.get(look.head, "")
	layer(target, "hands", manifest.cast.skinTones.find(tone), cell, frame, box, tint)
	layer(target, "cast", part_row("prop", look.prop), cell, frame, box, tint)

func layer(target: CanvasItem, sheet: String, part: int, cell: int, frame: int, box: Rect2, tint: Color) -> void:
	if part < 0:
		return
	var texture: Texture2D = bridge.get_texture(PLAYER_ART + sheet + ".png")
	if texture:
		target.draw_texture_rect_region(texture, box, Rect2(Vector2(cell * frame, part * cell), Vector2(cell, cell)), tint)

func part_row(group: String, key: String) -> int:
	var row := 0
	for kind in manifest.cast.parts:
		for name in manifest.cast.parts[kind]:
			if kind == group and name == key:
				return row
			row += 1
	return -1
