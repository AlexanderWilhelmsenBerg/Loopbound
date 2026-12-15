extends HSplitContainer

signal edited(value: Variant)
signal notice(message: String)

var document: Variant
var tree: Tree
var value_text: TextEdit
var heading: Label
var raw_toggle: CheckButton
var add_key: LineEdit
var references: OptionButton
var ids: Array = []
var vocabulary: Dictionary = {}
var force_raw := false
var path: Array = []
var resolving := false

func setup(value: Variant, records: Array, types: Dictionary) -> void:
	document = value
	ids = records
	vocabulary = types
	size_flags_vertical = Control.SIZE_EXPAND_FILL
	tree = Tree.new()
	tree.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	tree.custom_minimum_size = Vector2(320, 300)
	tree.columns = 2
	tree.column_titles_visible = true
	tree.set_column_title(0, "Field")
	tree.set_column_title(1, "Value")
	tree.set_column_expand_ratio(0, 2)
	tree.set_column_expand_ratio(1, 3)
	tree.item_selected.connect(choose)
	add_child(tree)
	var right := VBoxContainer.new()
	right.custom_minimum_size.x = 248
	right.add_theme_constant_override("separation", 8)
	add_child(right)
	heading = Label.new()
	heading.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	right.add_child(heading)
	raw_toggle = CheckButton.new()
	raw_toggle.text = "Edit as JSON"
	raw_toggle.toggled.connect(func(on): force_raw = on; show_value())
	right.add_child(raw_toggle)
	value_text = CodeEdit.new()
	value_text.wrap_mode = TextEdit.LINE_WRAPPING_BOUNDARY
	value_text.size_flags_vertical = Control.SIZE_EXPAND_FILL
	value_text.custom_minimum_size.y = 144
	right.add_child(value_text)
	make_button(right, "Apply field", apply_value)
	references = OptionButton.new()
	references.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	references.item_selected.connect(func(i):
		if i > 0:
			var picked: String = references.get_item_metadata(i)
			value_text.text = JSON.stringify(picked) if uses_json() else picked
	)
	right.add_child(references)
	add_key = LineEdit.new()
	add_key.placeholder_text = "Field name for a new child"
	right.add_child(add_key)
	make_button(right, "Add child using value above", add_child_field)
	var row := HBoxContainer.new()
	right.add_child(row)
	make_button(row, "Up", func(): move_row(-1))
	make_button(row, "Down", func(): move_row(1))
	make_button(row, "Remove field", remove_value)
	rebuild()

func make_button(parent: Node, caption: String, action: Callable) -> void:
	var button := Button.new()
	button.text = caption
	button.pressed.connect(action)
	parent.add_child(button)

func at(pieces: Array) -> Variant:
	var result = document
	for element in pieces:
		result = result[element]
	return result

func add_item(parent: TreeItem, key: String, pieces: Array, value: Variant) -> TreeItem:
	var item := tree.create_item(parent)
	item.set_text(0, key)
	item.set_metadata(0, pieces)
	if value is Dictionary or value is Array:
		var size_text := "%d fields" % value.size() if value is Dictionary else "%d items" % value.size()
		if value is Dictionary:
			for id in ["id", "speaker", "type"]:
				if value.has(id):
					size_text = str(value[id])
					break
		item.set_text(1, size_text)
		var keys: Array = value.keys() if value is Dictionary else range(value.size())
		for child_key in keys:
			var chain := pieces.duplicate()
			chain.append(child_key)
			add_item(item, str(child_key), chain, value[child_key])
		item.collapsed = pieces.size() >= 1 and not (pieces.size() == 1 and key in ["lines", "steps"])
	else:
		var brief := str(value) if value != null else "null"
		item.set_text(1, brief.replace("\n", " ").left(120))
		item.set_tooltip_text(1, brief)
	return item

func find(pieces: Array, item: TreeItem) -> TreeItem:
	if item.get_metadata(0) == pieces:
		return item
	for child in item.get_children():
		var found := find(pieces, child)
		if found:
			return found
	return null

func rebuild() -> void:
	resolving = true
	tree.clear()
	var top := add_item(null, "Record", [], document)
	var current := find(path, top)
	if not current:
		path = []
		current = top
	var parent := current.get_parent()
	while parent:
		parent.collapsed = false
		parent = parent.get_parent()
	current.select(0)
	tree.scroll_to_item(current)
	resolving = false
	show_value()

func choose() -> void:
	if not resolving and tree.get_selected():
		path = tree.get_selected().get_metadata(0)
		show_value()

func show_value() -> void:
	var current = at(path)
	heading.text = "Record" if path.is_empty() else ".".join(path.map(func(key): return str(key)))
	value_text.text = JSON.stringify(current, "  ", false) if uses_json() else current
	references.clear()
	var key := "" if path.is_empty() else str(path[-1])
	var choices: Array = []
	var expected := ""
	match key:
		"action", "actionId", "runningAction": expected = "actions"
		"topicId": expected = "journalTopics"
		"dialogueId": expected = "dialogues"
		"speaker", "npcId": expected = "npcs"
		"region", "regionId", "toRegionId": expected = "regions"
		"resourceId": expected = "resources"
		"skillId": expected = "skills"
		"witnessed": expected = "storyEvents"
		"status": choices = ["active", "waiting", "nextLoop", "done", "learned"]
		"type":
			if path.has("trigger"):
				choices = vocabulary.get("triggers", [])
			elif path.has("effects"):
				choices = vocabulary.get("effects", [])
			else:
				choices = vocabulary.get("conditions", [])
	if not expected.is_empty():
		for entry in ids:
			if entry.group == expected:
				choices.append(entry.id)
	references.visible = not choices.is_empty()
	if references.visible:
		references.add_item("Choose an existing value")
		for choice in choices:
			references.add_item(choice)
			references.set_item_metadata(references.item_count - 1, choice)

func uses_json() -> bool:
	return force_raw or not at(path) is String

func parse_value(use_json: bool) -> Dictionary:
	if not use_json:
		return {"ok": true, "value": value_text.text}
	var parser := JSON.new()
	var code := parser.parse(value_text.text)
	if code != OK:
		notice.emit("JSON line %d · %s" % [parser.get_error_line(), parser.get_error_message()])
		return {"ok": false}
	return {"ok": true, "value": parser.data}

func apply_value() -> void:
	var result := parse_value(uses_json())
	if not result.ok:
		return
	if path.is_empty():
		document = result.value
	else:
		var parent = at(path.slice(0, -1))
		parent[path[-1]] = result.value
	sync()

func add_child_field() -> void:
	var parent = at(path)
	if not parent is Array and not parent is Dictionary:
		notice.emit("Select a list or object before adding a child.")
		return
	var result := parse_value(true)
	if not result.ok:
		return
	if parent is Array:
		parent.append(result.value)
		path.append(parent.size() - 1)
	else:
		var key := add_key.text.strip_edges()
		if key.is_empty() or parent.has(key):
			notice.emit("Use a new field name.")
			return
		parent[key] = result.value
		path.append(key)
	sync()

func move_row(delta: int) -> void:
	if path.is_empty():
		return
	var parent = at(path.slice(0, -1))
	if not parent is Array:
		return
	var index := int(path[-1])
	var destination := index + delta
	if destination < 0 or destination >= parent.size():
		return
	var entry = parent.pop_at(index)
	parent.insert(destination, entry)
	path[-1] = destination
	sync()

func remove_value() -> void:
	if path.is_empty():
		return
	var parent = at(path.slice(0, -1))
	if parent is Array:
		parent.remove_at(int(path.pop_back()))
	else:
		parent.erase(path.pop_back())
	sync()

func sync() -> void:
	rebuild()
	edited.emit(document)
