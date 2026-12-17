extends Control

const Bridge = preload("res://bridge.gd")
const Maps = preload("res://map_workspace.gd")
const Fields = preload("res://fields.gd")
const CastPreview = preload("res://cast_preview.gd")
const JOURNAL := "src/content/journal-authoring.json"
const BALANCE := "src/content/balance.json"
const FRAMEWORK := "src/content/framework.json"
const BELLHOLLOW := "src/ui/maps/bellhollow.tmj"
const HOLLOW := "src/ui/maps/locationMapLayout.json"
const PLAN := "tools/godot/plans.json"
const THEME := "src/content/ui-theme.json"
const CAST := "src/ui/art/cast.json"
const MENU_URL := "http://127.0.0.1:4829"

var bridge := Bridge.new()
var catalog: Dictionary = {}
var mode := "Maps"
var revision := ""
var doc := ""
var selected_id := ""
var selected_group := ""
var selected_item := ""
var draft: Dictionary = {}
var journal_defaults: Array = []
var dirty := false
var saving := false
var preview_pid := -1
var deck: VBoxContainer
var filter: LineEdit
var list: ItemList
var collection_picker: OptionButton
var asset_scope := ""
var message: Label
var headline: Label
var save_button: Button
var tab_buttons: Dictionary = {}
var pending_action := Callable()
var confirmation: ConfirmationDialog
var detail_popup: AcceptDialog
var file_dialog: FileDialog
var import_destination := "village"
var skin_sample: VBoxContainer
var skin_panel: PanelContainer

func _ready() -> void:
	get_tree().auto_accept_quit = false
	build_theme()
	build_layout()
	load_catalog()
	render_list()
	open_document(BELLHOLLOW)

func build_theme() -> void:
	var design := Theme.new()
	design.default_font_size = 15
	var colors := {
		"font_color": Color("#e3eae5"),
		"font_hover_color": Color("#f5e0aa"),
		"font_pressed_color": Color("#f4d497"),
		"font_disabled_color": Color("#7b908d"),
	}
	for key in colors:
		for widget in ["Button", "OptionButton", "CheckButton", "Label", "Tree", "ItemList"]:
			design.set_color(key, widget, colors[key])
	for state in ["normal", "hover", "pressed", "disabled", "focus"]:
		var panel := StyleBoxFlat.new()
		panel.bg_color = {
			"normal": Color("#203234"), "hover": Color("#304649"), "pressed": Color("#425552"),
			"disabled": Color("#182527"), "focus": Color.TRANSPARENT,
		}[state]
		panel.border_color = Color("#af9460") if state == "focus" else Color("#314648")
		panel.set_border_width_all(1)
		panel.set_corner_radius_all(6)
		panel.content_margin_left = 11
		panel.content_margin_right = 11
		panel.content_margin_top = 7
		panel.content_margin_bottom = 7
		design.set_stylebox(state, "Button", panel)
		design.set_stylebox(state, "OptionButton", panel)
	theme = design

func build_layout() -> void:
	var outer := MarginContainer.new()
	add_child(outer)
	outer.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	for side in ["left", "right", "top", "bottom"]:
		outer.add_theme_constant_override("margin_" + side, 16)
	var shell := VBoxContainer.new()
	shell.add_theme_constant_override("separation", 12)
	outer.add_child(shell)
	var top := HBoxContainer.new()
	shell.add_child(top)
	var brand := Label.new()
	brand.text = "Loopbound"
	brand.add_theme_font_size_override("font_size", 30)
	brand.add_theme_color_override("font_color", Color("#f3ca88"))
	top.add_child(brand)
	var authoring := Label.new()
	authoring.text = "  Authoring workspace"
	authoring.modulate = Color("#9cb4b1")
	authoring.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	top.add_child(authoring)
	button(top, "Playtest", func(): open_preview("/"))
	button(top, "Content Studio", func(): open_preview("/?studio=1"))
	button(top, "Cast Workshop", func(): open_preview("/scripts/cast-workshop.html"))
	button(top, "Check project", verify_repository)
	var tabs := HBoxContainer.new()
	shell.add_child(tabs)
	for name in ["Maps", "Quests", "Dialogue", "Balance", "Characters", "Interface", "Assets", "Sources"]:
		var item := button(tabs, name, func(): choose_mode(name))
		item.toggle_mode = true
		item.button_pressed = name == mode
		tab_buttons[name] = item
	var body := HSplitContainer.new()
	body.size_flags_vertical = Control.SIZE_EXPAND_FILL
	body.split_offset = 254
	shell.add_child(body)
	var side := VBoxContainer.new()
	side.custom_minimum_size.x = 254
	body.add_child(side)
	filter = LineEdit.new()
	filter.placeholder_text = "Search this workspace"
	filter.text_changed.connect(func(_text): render_list())
	side.add_child(filter)
	collection_picker = OptionButton.new()
	collection_picker.clip_text = true
	collection_picker.hide()
	collection_picker.item_selected.connect(func(index):
		asset_scope = collection_picker.get_item_metadata(index)
		selected_item = ""
		render_list()
		render_assets()
	)
	side.add_child(collection_picker)
	list = ItemList.new()
	list.size_flags_vertical = Control.SIZE_EXPAND_FILL
	list.item_selected.connect(select_entry)
	side.add_child(list)
	button(side, "Reload file", reload_file)
	var right := VBoxContainer.new()
	right.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	right.add_theme_constant_override("separation", 8)
	body.add_child(right)
	var heading_row := HBoxContainer.new()
	right.add_child(heading_row)
	headline = Label.new()
	headline.add_theme_font_size_override("font_size", 21)
	headline.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	headline.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	heading_row.add_child(headline)
	save_button = button(heading_row, "Save and validate  Ctrl+S", save_file)
	save_button.disabled = true
	deck = VBoxContainer.new()
	deck.size_flags_vertical = Control.SIZE_EXPAND_FILL
	deck.add_theme_constant_override("separation", 8)
	right.add_child(deck)
	message = Label.new()
	message.text = bridge.root
	message.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	shell.add_child(message)
	confirmation = ConfirmationDialog.new()
	confirmation.title = "Discard unsaved changes?"
	confirmation.dialog_text = "Save your edits first if you want to keep them."
	confirmation.ok_button_text = "Discard"
	confirmation.confirmed.connect(func():
		dirty = false
		if pending_action.is_valid():
			pending_action.call()
	)
	confirmation.canceled.connect(render_list)
	add_child(confirmation)
	detail_popup = AcceptDialog.new()
	detail_popup.title = "Authoring check"
	add_child(detail_popup)
	file_dialog = FileDialog.new()
	file_dialog.access = FileDialog.ACCESS_FILESYSTEM
	file_dialog.file_mode = FileDialog.FILE_MODE_OPEN_FILES
	file_dialog.files_selected.connect(import_assets)
	add_child(file_dialog)

func button(parent: Node, caption: String, action: Callable) -> Button:
	var item := Button.new()
	item.text = caption
	item.pressed.connect(action)
	parent.add_child(item)
	return item

func add_label(parent: Node, caption: String, text_size := 15) -> Label:
	var item := Label.new()
	item.text = caption
	item.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	item.add_theme_font_size_override("font_size", text_size)
	parent.add_child(item)
	return item

func _unhandled_key_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo and event.ctrl_pressed and event.keycode == KEY_S:
		save_file()
		get_viewport().set_input_as_handled()

func _notification(what: int) -> void:
	if what == NOTIFICATION_WM_CLOSE_REQUEST:
		if dirty:
			confirm_change(func(): get_tree().quit())
		else:
			get_tree().quit()

func _exit_tree() -> void:
	if preview_pid > 0 and OS.is_process_running(preview_pid):
		OS.kill(preview_pid)

func load_catalog() -> void:
	var result := bridge.request({"command": "catalog"})
	if result.get("ok", false):
		catalog = result
		refresh_collections()
	else:
		fail(result.get("error", "Could not list the repository."))

func refresh_collections() -> void:
	collection_picker.clear()
	collection_picker.add_item("All assets")
	collection_picker.set_item_metadata(0, "")
	collection_picker.add_item("Game art")
	collection_picker.set_item_metadata(1, "src/ui/art")
	var selected := 1 if asset_scope == "src/ui/art" else 0
	for collection in catalog.get("assetCollections", []):
		var label_text := "%s (%d)" % [String(collection.name).replace("-", " ").capitalize(), int(collection.count)]
		collection_picker.add_item(label_text)
		var index := collection_picker.item_count - 1
		collection_picker.set_item_metadata(index, collection.path)
		if asset_scope == collection.path:
			selected = index
	collection_picker.select(selected)
	asset_scope = collection_picker.get_item_metadata(selected)

func choose_mode(name: String) -> void:
	if mode == name:
		tab_buttons[name].button_pressed = true
		return
	if dirty:
		tab_buttons[name].button_pressed = false
		confirm_change(func(): switch_mode(name))
	else:
		switch_mode(name)

func switch_mode(name: String) -> void:
	mode = name
	collection_picker.visible = mode == "Assets"
	filter.placeholder_text = "Search assets by name or folder" if mode == "Assets" else "Search this workspace"
	for key in tab_buttons:
		tab_buttons[key].button_pressed = key == mode
	selected_item = ""
	doc = ""
	draft = {}
	filter.clear()
	render_list()
	match mode:
		"Maps": open_document(BELLHOLLOW)
		"Quests": open_document(JOURNAL, "rescue", "quests")
		"Balance": open_document(BALANCE)
		"Characters": open_document(CAST, "maren")
		"Interface": open_document(THEME)
		"Assets": render_assets()
		"Sources": render_source("")
		"Dialogue":
			for record in catalog.get("records", []):
				if record.group == "dialogues":
					open_document(record.path, record.id, record.group)
					return

func entry(label_text: String, path: String, id := "", group := "") -> void:
	var query := filter.text.strip_edges().to_lower()
	if not query.is_empty() and not (label_text + " " + path + " " + id).to_lower().contains(query):
		return
	list.add_item(label_text)
	var index := list.item_count - 1
	list.set_item_metadata(index, {"path": path, "id": id, "group": group})
	list.set_item_tooltip(index, path + ("   " + id if not id.is_empty() else ""))
	if (doc == path and selected_id == id) or selected_item == path:
		list.select(index)

func render_list() -> void:
	list.clear()
	match mode:
		"Maps":
			entry("Bellhollow · tiles and places", BELLHOLLOW)
			entry("Hollow · map markers", HOLLOW)
			entry("World routes · region positions", FRAMEWORK)
			entry("Bellhollow · planning overlay", PLAN)
			entry("Hollow · survey polygons", "src/ui/maps/hollowSurveyAreas.json")
			entry("Act I · local maps", "src/ui/maps/areaLayouts.json")
		"Balance":
			entry("Global balance and loop clocks", BALANCE)
			entry("Mastery groups and practice rates", FRAMEWORK)
		"Quests":
			entry("Journal quests and objectives", JOURNAL)
			for record in catalog.get("records", []):
				if record.group in ["actions", "storyEvents", "journalTopics", "regions"]:
					entry("%s · %s" % [{"actions": "Action", "storyEvents": "Event", "journalTopics": "Clue", "regions": "Region"}[record.group], record.name], record.path, record.id, record.group)
			for item in catalog.get("documents", []):
				if item.section == "Quests":
					entry("Pack · " + String(item.path).get_file(), item.path)
		"Dialogue":
			for record in catalog.get("records", []):
				if record.group == "dialogues":
					entry(record.id.trim_prefix("dlg_").replace("_", " ").capitalize(), record.path, record.id, record.group)
		"Characters":
			var recipes: Dictionary = draft if doc == CAST else {}
			for key in recipes:
				entry(key.replace("_", " ").capitalize(), CAST, key, "cast")
		"Interface": entry("Menu art, palette and type", THEME)
		"Assets":
			for asset in catalog.get("assets", []):
				if asset_scope.is_empty() or String(asset).begins_with(asset_scope + "/"):
					entry(String(asset).get_file(), asset)
		"Sources":
			for path in catalog.get("sources", []):
				entry(String(path).get_file(), path)

func select_entry(index: int) -> void:
	var item: Dictionary = list.get_item_metadata(index)
	if mode == "Assets":
		selected_item = item.path
		render_assets()
	elif mode == "Sources":
		selected_item = item.path
		render_source(item.path)
	elif doc != item.path and dirty:
		confirm_change(func(): open_document(item.path, item.id, item.group))
	else:
		open_document(item.path, item.id, item.group)

func confirm_change(action: Callable) -> void:
	pending_action = action
	confirmation.popup_centered()

func reload_file() -> void:
	if doc.is_empty():
		load_catalog()
		render_list()
		return
	var reload := func():
		var path := doc
		doc = ""
		open_document(path, selected_id, selected_group)
	if dirty:
		confirm_change(reload)
	else:
		reload.call()

func open_document(path: String, id := "", group := "") -> void:
	if path != doc:
		var answer := bridge.request({"command": "get", "path": path})
		if not answer.get("ok", false):
			fail(answer.get("error", "Cannot open the document."))
			return
		doc = path
		revision = answer.revision
		draft = answer.value
		journal_defaults = answer.get("defaults", [])
		dirty = false
	selected_id = id
	selected_group = group
	render_list()
	render_document()
	status(doc if not dirty else "Unsaved changes · " + doc)

func clear_deck() -> void:
	for child in deck.get_children():
		deck.remove_child(child)
		child.queue_free()

func render_document() -> void:
	clear_deck()
	headline.text = doc.get_file() if selected_id.is_empty() else selected_id
	save_button.disabled = not dirty
	if mode == "Maps" and doc in [BELLHOLLOW, HOLLOW, FRAMEWORK, PLAN]:
		var map_view = Maps.new()
		deck.add_child(map_view)
		var kind: String = {BELLHOLLOW: "tiled", HOLLOW: "hollow", FRAMEWORK: "routes", PLAN: "plan"}[doc]
		var extra := {"assets": catalog.get("assets", []), "records": catalog.get("records", []), "routeAtlas": catalog.get("routeAtlas", {})}
		if kind == "plan":
			var base := bridge.request({"command": "get", "path": BELLHOLLOW})
			if not base.get("ok", false):
				fail(base.get("error", "Cannot open the planning backdrop."))
				return
			extra.backdrop = base.value
		map_view.setup(bridge, draft, kind, extra)
		map_view.edited.connect(mark_dirty)
		map_view.notice.connect(status)
	elif doc == THEME:
		render_skin()
	elif doc == CAST:
		render_cast()
	else:
		render_fields()

func render_fields() -> void:
	var active_record: Variant = draft
	var index := -1
	if not selected_id.is_empty():
		var records: Array = draft.get(selected_group, [])
		for i in records.size():
			if records[i].id == selected_id:
				index = i
				active_record = records[i]
				break
	var toolbar := HBoxContainer.new()
	deck.add_child(toolbar)
	if doc == JOURNAL:
		var quests := OptionButton.new()
		quests.add_item("Entire Journal")
		for quest in draft.quests:
			quests.add_item(quest.title)
			quests.set_item_metadata(quests.item_count - 1, quest.id)
		quests.select(index + 1)
		quests.item_selected.connect(func(i): open_document(doc, str(quests.get_item_metadata(i)) if i > 0 else "", "quests" if i > 0 else ""))
		toolbar.add_child(quests)
		button(toolbar, "Add quest", add_quest)
		if index >= 0:
			for original in journal_defaults:
				if original.id == selected_id:
					button(toolbar, "Restore default quest", func():
						draft.quests[index] = original.duplicate(true)
						mark_dirty()
						render_document()
					)
					break
			button(toolbar, "Add objective", func():
				draft.quests[index].steps.append({"text": "Describe the next step", "hint": "Give a direction the player has learned.", "status": "active"})
				mark_dirty()
				render_document()
			)
			var story_tools := HBoxContainer.new()
			deck.add_child(story_tools)
			button(story_tools, "Add story note", func():
				var quest: Dictionary = draft.quests[index]
				if not quest.has("story"):
					quest.story = []
				quest.story.append({"text": "Write what the protagonist has learned.", "when": []})
				mark_dirty()
				render_document()
			)
			button(story_tools, "Add item source", func():
				var quest: Dictionary = draft.quests[index]
				if not quest.has("sources"):
					quest.sources = []
				quest.sources.append({"resourceId": "", "text": "Describe where to get the item.", "when": []})
				mark_dirty()
				render_document()
			)
	if selected_group == "dialogues" and index >= 0:
		button(toolbar, "Add line", func():
			draft.dialogues[index].lines.append({"speaker": "narration", "text": "Write the next line."})
			mark_dirty()
			render_document()
		)
		button(toolbar, "New dialogue", add_dialogue)
	if selected_group == "actions" and active_record is Dictionary:
		var methods: Array = active_record.get("methods", [])
		var days: Array[String] = []
		for method in methods:
			days.append("%s · %.1f in-game min" % [method.get("label", method.get("id", "")), float(method.get("baseTimeCostSec", 0)) / 60.0])
		if not days.is_empty():
			add_label(deck, "Base durations before bonuses    " + "   |   ".join(days))
	if doc == BALANCE:
		add_label(deck, "Loop length %.1f in-game hours · Base speed %.1f game seconds per real second" %
			[float(draft.get("doomClockTotalSec", 0)) / 3600.0, float(draft.get("timeScale", 1))])
	var tree = Fields.new()
	deck.add_child(tree)
	tree.setup(active_record, catalog.get("records", []), catalog.get("vocabulary", {}))
	tree.notice.connect(status)
	tree.edited.connect(func(value):
		if not value is Dictionary:
			fail("The selected record must remain an object.")
			return
		if index >= 0:
			draft[selected_group][index] = value
		else:
			draft = value
		mark_dirty()
	)

func new_id(prefix: String, items: Array) -> String:
	var used: Dictionary = {}
	for item in items:
		used[item.id] = true
	var counter := 1
	while used.has(prefix + str(counter)):
		counter += 1
	return prefix + str(counter)

func add_quest() -> void:
	var id := new_id("quest_", draft.quests)
	draft.quests.append({"id": id, "title": "New quest", "introduced": [{"type": "flag", "flag": "wore_amulet_once", "equals": true}],
		"steps": [{"text": "Describe the first objective.", "hint": "Give a direction the player has learned.", "status": "active"}]})
	mark_dirty()
	open_document(doc, id, "quests")

func add_dialogue() -> void:
	var id := new_id("dlg_new_", draft.dialogues)
	draft.dialogues.append({"id": id, "pausesSim": true, "lines": [{"speaker": "narration", "text": "Write the opening line."}]})
	mark_dirty()
	open_document(doc, id, "dialogues")

func render_cast() -> void:
	var combo := OptionButton.new()
	for key in draft:
		combo.add_item(key.replace("_", " ").capitalize())
		combo.set_item_metadata(combo.item_count - 1, key)
	if not draft.has(selected_id):
		selected_id = draft.keys()[0]
	combo.select(draft.keys().find(selected_id))
	combo.item_selected.connect(func(i): open_document(CAST, combo.get_item_metadata(i), "cast"))
	deck.add_child(combo)
	var actor: Dictionary = draft[selected_id]
	var file := FileAccess.open(bridge.root.path_join("src/ui/art/player/clips.json"), FileAccess.READ)
	var atlas: Dictionary = JSON.parse_string(file.get_as_text())
	var stage := HBoxContainer.new()
	stage.size_flags_vertical = Control.SIZE_EXPAND_FILL
	deck.add_child(stage)
	var pose = CastPreview.new()
	pose.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	stage.add_child(pose)
	pose.setup(bridge, actor)
	var controls := VBoxContainer.new()
	controls.custom_minimum_size.x = 258
	stage.add_child(controls)
	for slot in ["head", "hat", "outfit", "coat", "prop"]:
		add_label(controls, {"head": "Head", "hat": "Headwear", "outfit": "Outfit", "coat": "Outer layer", "prop": "Equipment"}[slot])
		var choices: Array = atlas.outfits if slot == "outfit" else atlas.cast.parts[slot].duplicate()
		if slot in ["hat", "coat", "prop"]:
			choices.push_front("")
		var dropdown := OptionButton.new()
		for choice in choices:
			dropdown.add_item("None" if choice.is_empty() else String(choice).capitalize())
		dropdown.select(choices.find(actor[slot]))
		dropdown.item_selected.connect(func(i):
			actor[slot] = choices[i]
			pose.queue_redraw()
			mark_dirty()
		)
		controls.add_child(dropdown)
	var play := CheckButton.new()
	play.text = "Play idle"
	play.button_pressed = true
	play.toggled.connect(pose.set_playing)
	controls.add_child(play)
	var name_field := LineEdit.new()
	name_field.placeholder_text = "New character ID"
	controls.add_child(name_field)
	button(controls, "Copy as a new character", func():
		var key := name_field.text.strip_edges().to_lower().replace(" ", "_")
		var allowed := RegEx.new()
		allowed.compile("^[a-z][a-z0-9_]*$")
		if not allowed.search(key) or draft.has(key):
			status("Enter a new ID using lowercase letters, numbers and underscores.")
			return
		draft[key] = actor.duplicate(true)
		mark_dirty()
		open_document(CAST, key, "cast")
	)

func render_skin() -> void:
	var row := HSplitContainer.new()
	row.size_flags_vertical = Control.SIZE_EXPAND_FILL
	deck.add_child(row)
	var scroll := ScrollContainer.new()
	scroll.custom_minimum_size.x = 334
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	row.add_child(scroll)
	var form := VBoxContainer.new()
	form.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scroll.add_child(form)
	button(form, "Import a menu image or font", func(): choose_import("menu"))
	for group in ["fonts", "images", "navigation"]:
		add_label(form, group.capitalize(), 18)
		for key in draft[group]:
			add_label(form, String(key).capitalize())
			var targets := OptionButton.new()
			targets.clip_text = true
			targets.add_item("Use default")
			targets.set_item_metadata(0, "")
			for path in catalog.get("assets", []):
				if not String(path).begins_with("src/ui/art/menu/"):
					continue
				var ext := String(path).get_extension().to_lower()
				if (group == "fonts") != (ext in ["ttf", "otf", "woff", "woff2"]):
					continue
				var name := String(path).trim_prefix("src/ui/art/menu/")
				targets.add_item(name)
				targets.set_item_metadata(targets.item_count - 1, name)
				if name == draft[group][key]:
					targets.select(targets.item_count - 1)
			targets.item_selected.connect(func(index):
				draft[group][key] = targets.get_item_metadata(index)
				mark_dirty()
				refresh_skin_sample()
			)
			form.add_child(targets)
	add_label(form, "Palette", 18)
	for key in draft.palette:
		var line := HBoxContainer.new()
		form.add_child(line)
		var name_label := add_label(line, String(key).replace("-", " ").capitalize())
		name_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var color := ColorPickerButton.new()
		color.color = Color.html(draft.palette[key])
		color.edit_alpha = false
		color.custom_minimum_size = Vector2(100, 29)
		color.color_changed.connect(func(value):
			draft.palette[key] = "#" + value.to_html(false)
			mark_dirty()
			refresh_skin_sample()
		)
		line.add_child(color)
	skin_panel = PanelContainer.new()
	skin_panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	row.add_child(skin_panel)
	skin_sample = VBoxContainer.new()
	skin_sample.alignment = BoxContainer.ALIGNMENT_CENTER
	skin_panel.add_child(skin_sample)
	refresh_skin_sample()

func refresh_skin_sample() -> void:
	if not is_instance_valid(skin_sample):
		return
	for child in skin_sample.get_children():
		skin_sample.remove_child(child)
		child.queue_free()
	var surface := StyleBoxFlat.new()
	surface.bg_color = Color.html(draft.palette.bg)
	surface.set_corner_radius_all(8)
	surface.content_margin_left = 24
	surface.content_margin_right = 24
	skin_panel.add_theme_stylebox_override("panel", surface)
	var backdrop: Texture2D = bridge.get_texture("src/ui/art/menu/" + draft.images.menuBackground) if draft.images.menuBackground else null
	if backdrop:
		var art := TextureRect.new()
		art.texture = backdrop
		art.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		art.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		art.custom_minimum_size.y = 150
		skin_sample.add_child(art)
	var logo: Texture2D = bridge.get_texture("src/ui/art/menu/" + draft.images.titleLogo) if draft.images.titleLogo else null
	if logo:
		var image := TextureRect.new()
		image.texture = logo
		image.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		image.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		image.custom_minimum_size.y = 112
		skin_sample.add_child(image)
	else:
		var title := add_label(skin_sample, "LOOPBOUND", 34)
		title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		title.add_theme_color_override("font_color", Color.html(draft.palette.accent))
		use_preview_font(title, draft.fonts.heading)
	var body := add_label(skin_sample, "The Hollow\nYou remember the path beneath the roots.", 18)
	body.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	body.add_theme_color_override("font_color", Color.html(draft.palette.text))
	use_preview_font(body, draft.fonts.body)
	var menu := PanelContainer.new()
	skin_sample.add_child(menu)
	var texture := bridge.get_texture("src/ui/art/menu/" + draft.images.panelTexture) if draft.images.panelTexture else null
	var panel_style: StyleBox
	if texture:
		var art_panel := StyleBoxTexture.new()
		art_panel.texture = texture
		art_panel.axis_stretch_horizontal = StyleBoxTexture.AXIS_STRETCH_MODE_TILE
		art_panel.axis_stretch_vertical = StyleBoxTexture.AXIS_STRETCH_MODE_TILE
		panel_style = art_panel
	else:
		var plain_panel := StyleBoxFlat.new()
		plain_panel.bg_color = Color.html(draft.palette["bg-raise"])
		plain_panel.border_color = Color.html(draft.palette.border)
		plain_panel.set_border_width_all(1)
		plain_panel.set_corner_radius_all(6)
		panel_style = plain_panel
	panel_style.content_margin_top = 8
	panel_style.content_margin_bottom = 8
	menu.add_theme_stylebox_override("panel", panel_style)
	var tabs := HBoxContainer.new()
	tabs.alignment = BoxContainer.ALIGNMENT_CENTER
	menu.add_child(tabs)
	for key in draft.navigation:
		var item := Button.new()
		item.text = key.capitalize()
		if not String(draft.navigation[key]).is_empty():
			item.icon = bridge.get_texture("src/ui/art/menu/" + draft.navigation[key])
			item.add_theme_constant_override("icon_max_width", 22)
		tabs.add_child(item)

func use_preview_font(label: Label, path: String) -> void:
	if path.get_extension().to_lower() not in ["ttf", "otf", "woff", "woff2"]:
		return
	var font := FontFile.new()
	if font.load_dynamic_font(bridge.root.path_join("src/ui/art/menu/" + path)) == OK:
		label.add_theme_font_override("font", font)

func render_assets() -> void:
	clear_deck()
	headline.text = "Asset library"
	save_button.disabled = true
	var controls := HBoxContainer.new()
	deck.add_child(controls)
	button(controls, "Import village PNG", func(): choose_import("village"))
	button(controls, "Import menu asset", func(): choose_import("menu"))
	if selected_item.is_empty():
		add_label(deck, "Choose a collection, then select an asset to preview or place on the map.")
		return
	add_label(deck, selected_item)
	button(controls, "Open file", func(): bridge.open_source(selected_item))
	if can_place_asset(selected_item):
		button(controls, "Place in Bellhollow", func(): place_library_art(selected_item))
	var picture := TextureRect.new()
	picture.texture = bridge.get_texture(selected_item)
	picture.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	picture.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	picture.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	picture.size_flags_vertical = Control.SIZE_EXPAND_FILL
	deck.add_child(picture)
	if picture.texture:
		add_label(deck, "%d × %d px" % [picture.texture.get_width(), picture.texture.get_height()])
	elif selected_item.get_extension().to_lower() in ["ttf", "otf", "woff", "woff2"]:
		var sample := add_label(picture, "Loopbound · The Hollow\nABCDEFGHIJKLM\n0123456789", 32)
		var path := selected_item.trim_prefix("src/ui/art/menu/")
		use_preview_font(sample, path)
	else:
		add_label(deck, "Open this asset in its associated viewer.")

func can_place_asset(path: String) -> bool:
	if path.get_extension().to_lower() != "png":
		return false
	if path.begins_with("src/ui/art/village/"):
		return true
	for collection in catalog.get("assetCollections", []):
		var prefix := String(collection.path) + "/"
		if path.begins_with(prefix):
			var parts := path.trim_prefix(prefix).split("/")
			return parts.size() == 2 and parts[0] != "atlases"
	return false

func place_library_art(path: String) -> void:
	var staged := path
	if not staged.begins_with("src/ui/art/village/"):
		var result := bridge.request({"command": "stageLibraryAsset", "path": path})
		if not result.get("ok", false):
			fail(result.get("error", "Could not add the map artwork."))
			return
		staged = result.path
		load_catalog()
	switch_mode("Maps")
	if doc == BELLHOLLOW and deck.get_child_count() > 0 and deck.get_child(0).prepare_art(staged):
		status("Click on Bellhollow to place " + staged.get_file() + ".")
	else:
		fail("Choose a visible artwork layer before placing this image.")

func choose_import(destination: String) -> void:
	import_destination = destination
	file_dialog.clear_filters()
	if destination == "village":
		file_dialog.add_filter("*.png", "PNG artwork")
	else:
		file_dialog.add_filter("*.png, *.webp, *.jpg, *.jpeg", "Menu artwork")
		file_dialog.add_filter("*.ttf, *.otf, *.woff, *.woff2", "Fonts")
	file_dialog.popup_centered_ratio(0.73)

func import_assets(sources: PackedStringArray) -> void:
	var errors: Array[String] = []
	var imported := 0
	for source in sources:
		var answer := bridge.request({"command": "import", "source": source, "target": import_destination})
		if not answer.get("ok", false):
			errors.append(source.get_file() + " · " + answer.get("error", "Import failed."))
		else:
			selected_item = answer.path
			imported += 1
	load_catalog()
	render_list()
	if mode == "Assets":
		render_assets()
	elif mode == "Interface":
		render_document()
	status("Imported %d asset(s)." % imported)
	if not errors.is_empty():
		fail("Imported %d asset(s).\n" % imported + "\n".join(errors))

func render_source(path: String) -> void:
	clear_deck()
	source_title(path)
	if path.is_empty():
		add_label(deck, "Select a source file to inspect generated content, rendering or tooling. Open it in your normal code editor to make source changes.")
		return
	button(deck, "Open in system editor", func(): bridge.open_source(path))
	var view := CodeEdit.new()
	view.editable = false
	view.draw_line_numbers = true
	view.size_flags_vertical = Control.SIZE_EXPAND_FILL
	var file := FileAccess.open(bridge.root.path_join(path), FileAccess.READ)
	if file:
		view.text = file.get_as_text()
	deck.add_child(view)

func source_title(path: String) -> void:
	headline.text = "Code and linked tools" if path.is_empty() else path
	save_button.disabled = true

func mark_dirty() -> void:
	dirty = true
	save_button.disabled = saving
	status("Unsaved changes · " + doc)

func save_file() -> void:
	if saving or not dirty or doc.is_empty():
		return
	saving = true
	save_button.disabled = true
	status("Validating " + doc)
	await get_tree().process_frame
	var answer := bridge.request({"command": "save", "path": doc, "revision": revision, "value": draft})
	saving = false
	if not answer.get("ok", false):
		save_button.disabled = false
		fail(answer.get("error", "Save failed."))
		return
	revision = answer.revision
	dirty = false
	save_button.disabled = true
	status(answer.get("message", "Saved") + " · " + doc)
	if mode in ["Quests", "Dialogue"]:
		load_catalog()
		render_list()

func verify_repository() -> void:
	status("Checking repository files")
	await get_tree().process_frame
	var answer := bridge.request({"command": "check"})
	if answer.get("ok", false):
		status(answer.message)
	else:
		fail(answer.get("error", "Validation failed."))

func status(text: String) -> void:
	message.text = text.replace("\n", "  ")
	message.tooltip_text = text

func fail(text: String) -> void:
	status(text)
	detail_popup.dialog_text = text.left(2200)
	detail_popup.popup_centered(Vector2i(580, 160))

func open_preview(path: String) -> void:
	if preview_pid < 0 or not OS.is_process_running(preview_pid):
		var vite: String = bridge.root.path_join("node_modules/vite/bin/vite.js")
		if not FileAccess.file_exists(vite):
			fail("Run npm ci in Loopbound to enable its browser tools.")
			return
		preview_pid = OS.create_process(bridge.node_bin, PackedStringArray([vite, bridge.root, "--host",
			"127.0.0.1", "--port", "4829", "--strictPort"]))
	var probe := HTTPRequest.new()
	add_child(probe)
	for _attempt in 16:
		if probe.request(MENU_URL + "/") == OK:
			var response: Array = await probe.request_completed
			if int(response[1]) == 200:
				probe.queue_free()
				OS.shell_open(MENU_URL + path)
				status("Opened the browser preview on its own save origin.")
				return
		await get_tree().create_timer(0.2).timeout
	probe.queue_free()
	fail("The local preview could not start on port 4829.")
