extends Node2D
## Optional playtest visit. Built only into the side-by-side Hillside menu.
## Normal campaigns use the usual title buttons. The visit never has a save.
const Story := preload("res://field/story/interlude.gd")
const TOWN := "village_bellhollow"
const STOPS := {
    "Mill Quay":Vector2(493,3101), "Quay steps":Vector2(602,2982),
    "Swallow Lane":Vector2(2601,2392), "High Lane":Vector2(2054,602),
    "Northfields":Vector2(907,1108), "Upper farm":Vector2(732,630),
    "Barnyard":Vector2(557,471), "Well Market":Vector2(1110,2333)
}
var field
var active := false
var stop := 0
var finger := -1
var axis := Vector2.ZERO
var offer := false

func pad() -> Vector2:
    return Vector2(66,get_viewport_rect().size.y-64)

func button(i: int) -> Rect2:
    var size := get_viewport_rect().size
    match i:
        0: return Rect2(size.x-164,9,154,40)
        1: return Rect2(size.x-115,9,105,39)
        2: return Rect2(size.x-154,size.y-58,144,47)
        3: return Rect2(10,9,112,39)
    return Rect2()

func badge(i: int,text: String) -> void:
    var rect := button(i)
    draw_rect(rect,Color("10182bea"))
    draw_rect(rect.grow(-2),Story.GOLD,false)
    draw_string(Story.TITLE,rect.position+Vector2(0,rect.size.y*.5+6),text,
        HORIZONTAL_ALIGNMENT_CENTER,rect.size.x,17,Story.PAPER)

func _draw() -> void:
    if not active:
        if offer: badge(0,"Visit Bellhollow")
        return
    badge(1,"Title")
    badge(2,"Next district  ›")
    badge(3,"Change light")
    var p := pad()
    draw_circle(p,43,Color("122332a8"))
    draw_arc(p,42,0,TAU,48,Story.GOLD,1.5)
    draw_circle(p+axis*29.,14,Color("ffeececc"))
    # Identify each arrival without covering the field for the whole walk.
    if caption>0:
        var mid := get_viewport_rect().size.x*.5
        draw_rect(Rect2(mid-89,13,178,31),Color("10182be6"))
        draw_string(Story.TITLE,Vector2(mid-89,35),STOPS.keys()[stop],HORIZONTAL_ALIGNMENT_CENTER,178,19,Story.PAPER)

var caption := 0.
func arrive() -> void:
    if field.route.journey.area!=TOWN: field.route.travel(TOWN)
    field.route.arrive(STOPS.values()[stop],0)
    axis = Vector2.ZERO
    finger = -1
    caption = 2.3
    field.refresh()

func start() -> void:
    active = true
    # Never adopt the route whose Continue summary is on screen.
    field.saves = null
    field.story.hide()
    field.demo = true
    field.route.journey = preload("res://field/journey.gd").new(0)
    field.route.journey.day.bind_amulet()
    field.elapsed = 21.
    arrive()

func _process(dt: float) -> void:
    if not active:
        var visible_now: bool = field.story.visible and field.story.scene=="title"
        if visible_now!=offer:
            offer = visible_now
            queue_redraw()
        return
    if field.suspended or field.unfocused:
        finger = -1
        axis = Vector2.ZERO
        return
    var move := axis
    if finger<0: move=Input.get_vector("ui_left","ui_right","ui_up","ui_down")
    field.elapsed = fposmod(field.elapsed+dt,360.)
    var j = field.route.journey
    j.day.minutes = field.elapsed*4.
    j.streets.update(j.day)
    field.route.tick(dt,move,move.length()>.93)
    if j.area!=TOWN: arrive()
    field.refresh()
    caption = maxf(0.,caption-dt)
    queue_redraw()

func _input(event: InputEvent) -> void:
    if event.device==InputEvent.DEVICE_ID_EMULATION: return
    var tap := event is InputEventScreenTouch or event is InputEventMouseButton
    var drag := event is InputEventScreenDrag or event is InputEventMouseMotion
    if not tap and not drag: return
    var pos: Vector2 = event.position
    if not active:
        if offer and tap and event.pressed and button(0).has_point(pos):
            get_viewport().set_input_as_handled()
            start()
        return
    get_viewport().set_input_as_handled()
    var id: int = event.index if event is InputEventScreenTouch or event is InputEventScreenDrag else 0
    if tap and event.pressed:
        if button(1).has_point(pos):
            get_tree().reload_current_scene.call_deferred()
        elif button(2).has_point(pos):
            stop = (stop+1)%STOPS.size()
            arrive()
        elif button(3).has_point(pos):
            field.elapsed = fposmod(field.elapsed+90.,360.)
        elif pos.distance_to(pad())<70: finger=id
    if finger==id:
        if tap and not event.pressed:
            finger = -1
            axis = Vector2.ZERO
        else: axis=((pos-pad())/36.).limit_length()
