@tool
extends EditorPlugin
## CI needs the original export hooks without constructing editor panels.
const PandoraTools := preload("res://addons/pandora/plugin.gd")
const DialogicExport := preload("res://addons/dialogic/export_plugin.gd")
var database := PandoraTools.PandoraExportPlugin.new()
var dialogue := DialogicExport.new()

func _enter_tree() -> void:
    PandoraSettings.initialize()
    add_export_plugin(database)
    add_export_plugin(dialogue)

func _exit_tree() -> void:
    remove_export_plugin(dialogue)
    remove_export_plugin(database)
