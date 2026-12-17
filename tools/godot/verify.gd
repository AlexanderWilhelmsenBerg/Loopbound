extends SceneTree

func _initialize() -> void:
	call_deferred("run")

func require(value: bool, what: String) -> bool:
	if not value:
		push_error("Authoring check failed · " + what)
		quit(1)
	return value

func screenshot(label_text: String) -> void:
	var args := OS.get_cmdline_user_args()
	if args.size() != 2 or args[0] != "--capture":
		return
	await process_frame
	await RenderingServer.frame_post_draw
	var target := args[1].path_join(label_text + ".png")
	root.get_texture().get_image().save_png(target)

func run() -> void:
	var ui = load("res://workspace.tscn").instantiate()
	root.add_child(ui)
	await process_frame
	if not require(ui.doc == ui.BELLHOLLOW and not ui.catalog.get("records", []).is_empty(), "Bellhollow and content open on startup"):
		return
	await screenshot("bellhollow")
	var map = ui.deck.get_child(0)
	var layer: Dictionary = ui.draft.layers.filter(func(item): return item.name == "points-of-interest")[0]
	var index: int = ui.draft.layers.find(layer)
	map.select_layer(index)
	var point: Dictionary = layer.objects[0]
	var before := Vector2(point.x, point.y)
	map.on_press(before, MOUSE_BUTTON_LEFT)
	map.on_move(before + Vector2(18, 17))
	map.on_release(before + Vector2(18, 17))
	if not require(ui.dirty and int(point.x) == int(before.x + 18), "dragging a map point updates its real Tiled record"):
		return
	map.undo_change()
	if not require(int(ui.draft.layers[index].objects[0].x) == int(before.x), "undo restores the marker"):
		return
	var prop := "src/ui/art/village/grain-sack.png"
	if not require(map.prepare_art(prop) and map.tool.selected == 4, "map staging prepares the artwork tool"):
		return
	var furnishings: Dictionary = map.active_layer()
	var objects_before: int = furnishings.objects.size()
	map.on_press(map.canvas.minimum + Vector2(140, 140), MOUSE_BUTTON_LEFT)
	if not require(furnishings.name == "furnishings" and furnishings.objects.size() == objects_before + 1,
			"staged artwork is placed on a visible furnishings layer"):
		return
	var valid_map: Dictionary = ui.bridge.request({"command": "checkEdit", "path": ui.BELLHOLLOW,
		"revision": ui.revision, "value": ui.draft})
	if not require(valid_map.get("ok", false), "placed artwork validates in the map: " + valid_map.get("error", "")):
		return
	map.undo_change()
	ui.dirty = false
	ui.open_document(ui.PLAN)
	map = ui.deck.get_child(0)
	var count: int = ui.draft.marks.size()
	map.plan_kind.select(1)
	map.on_press(Vector2(110, 140), MOUSE_BUTTON_LEFT)
	map.on_press(Vector2(220, 180), MOUSE_BUTTON_LEFT)
	map.finish_plan_mark()
	if not require(ui.draft.marks.size() == count + 1, "planning path is separate from the Tiled map"):
		return
	ui.dirty = false
	ui.open_document("src/ui/maps/areaLayouts.json")
	if not require(ui.draft.has("forest_path") and ui.draft.has("creek_ford"), "local map layouts load in the inspector"):
		return
	ui.switch_mode("Quests")
	if not require(ui.draft.quests.size() > 5, "runtime Journal definitions are available"):
		return
	var rescue: Array = ui.draft.quests.filter(func(item): return item.id == "rescue")
	if not require(rescue.size() == 1 and rescue[0].has("story") and rescue[0].has("sources"), "authored story and item sources are visible in the resolved quest"):
		return
	await screenshot("journal")
	ui.add_quest()
	if not require(ui.dirty and not ui.selected_id.is_empty(), "quest draft can create an objective"):
		return
	ui.dirty = false
	ui.switch_mode("Dialogue")
	if not require(ui.selected_group == "dialogues", "dialogue records are indexed"):
		return
	await screenshot("dialogue")
	ui.switch_mode("Balance")
	if not require(ui.draft.has("timeScale"), "balance file opens"):
		return
	ui.switch_mode("Characters")
	if not require(ui.draft.has("sentry"), "shared cast recipes load"):
		return
	await screenshot("characters")
	ui.switch_mode("Interface")
	if not require(ui.draft.has("fonts") and is_instance_valid(ui.skin_sample), "menu assets and fonts have a preview"):
		return
	await screenshot("interface")
	ui.switch_mode("Assets")
	if not require(ui.list.item_count > 30, "asset library lists repository sprites"):
		return
	if ui.collection_picker.item_count > 2:
		ui.collection_picker.select(2)
		ui.collection_picker.item_selected.emit(2)
		var pack: String = ui.collection_picker.get_item_metadata(2)
		var piece := -1
		for i in ui.list.item_count:
			var path: String = ui.list.get_item_metadata(i).path
			if not require(path.begins_with(pack + "/"), "collection filter scopes the asset list"):
				return
			if piece < 0 and ui.can_place_asset(path):
				piece = i
		if not require(piece >= 0, "asset collections contain placeable PNGs"):
			return
		ui.list.select(piece)
		ui.select_entry(piece)
		await screenshot("asset-library")
	ui.switch_mode("Sources")
	if not require(ui.list.item_count > 5, "source links are available"):
		return
	print("Godot authoring smoke passed")
	quit()
