extends SubViewport
## The output is a transparent, pixel-aligned texture. Use region() to pick a view.

const Stage := preload("res://rig_stage.gd")
var stage := Stage.new()

func _ready() -> void:
    size = Vector2i(4, 2) * Stage.CELL
    transparent_bg = true
    disable_3d = true
    render_target_update_mode = UPDATE_ALWAYS
    add_child(stage)
    stage.size = size * 3
    var layer := TextureRect.new()
    layer.texture = stage.get_texture()
    layer.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
    layer.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
    layer.size = size
    var material := ShaderMaterial.new()
    material.shader = preload("res://resolve.gdshader")
    layer.material = material
    add_child(layer)

func set_pose(index: int) -> void:
    stage.set_pose(index)
