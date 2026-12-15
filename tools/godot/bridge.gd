extends RefCounted

var root := ProjectSettings.globalize_path("res://../../").simplify_path()
var node_bin := OS.get_environment("LOOPBOUND_NODE")
var textures: Dictionary = {}

func _init() -> void:
	if node_bin.is_empty():
		node_bin = "node.exe" if OS.get_name() == "Windows" else "node"

func request(data: Dictionary) -> Dictionary:
	var temp := ProjectSettings.globalize_path("user://author-%d-%d.json" % [OS.get_process_id(), Time.get_ticks_usec()])
	var file := FileAccess.open(temp, FileAccess.WRITE)
	if not file:
		return {"ok": false, "error": "Cannot create the editor request file."}
	file.store_string(JSON.stringify(data, "", false, true))
	file.close()
	var output: Array = []
	var code := OS.execute(node_bin, PackedStringArray([root.path_join("scripts/authoring.mjs"), "request", temp]), output)
	DirAccess.remove_absolute(temp)
	if not output.is_empty():
		var lines := String(output[0]).strip_edges().split("\n")
		var result = JSON.parse_string(lines[-1])
		if result is Dictionary:
			return result
	return {"ok": false, "error": "The authoring bridge did not answer (exit %d). Check Node.js and run npm ci in Loopbound." % code}

func read_json(path: String) -> Dictionary:
	var file := FileAccess.open(root.path_join(path), FileAccess.READ)
	var value = JSON.parse_string(file.get_as_text()) if file else null
	return value if value is Dictionary else {}

func get_texture(path: String) -> Texture2D:
	if path.is_empty():
		return null
	if not textures.has(path):
		var image := Image.new()
		if image.load(root.path_join(path).simplify_path()) == OK:
			textures[path] = ImageTexture.create_from_image(image)
	return textures.get(path)

func open_source(path: String) -> void:
	OS.shell_open(root.path_join(path))
