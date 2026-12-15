extends Control

const Layers = preload("res://cast_layers.gd")
var composer
var look: Dictionary = {}
var elapsed := 0.0
var frame := 0
var playing := true

func _ready() -> void:
	texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	custom_minimum_size = Vector2(290, 250)

func _process(delta: float) -> void:
	if not is_visible_in_tree() or not composer or composer.manifest.is_empty() or not playing:
		return
	var times: Array = composer.manifest.clips.idle.times
	elapsed += delta * 1000.0
	if elapsed >= float(times[frame]):
		elapsed -= float(times[frame])
		frame = (frame + 1) % times.size()
		queue_redraw()

func setup(source, actor: Dictionary) -> void:
	composer = Layers.new(source)
	look = actor
	queue_redraw()

func set_playing(on: bool) -> void:
	playing = on

func _draw() -> void:
	draw_rect(Rect2(Vector2.ZERO, size), Color("#465b54"))
	if not composer or composer.manifest.is_empty():
		return
	var cell := int(composer.manifest.size)
	var cover := floorf(minf(size.x, size.y) / cell) * cell
	var target := Rect2((size - Vector2.ONE * cover) / 2, Vector2.ONE * cover)
	composer.draw_layers(self, look, target, frame)
