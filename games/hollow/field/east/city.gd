extends "res://field/expedition_view.gd"

signal timber_road
const Trip := preload("res://field/east/expedition.gd")
var trip := Trip.new()
var art := preload("res://field/east/ward_art.gd").new()

func act(n := 0) -> void:
    if trip.paper.is_empty() and is_same(trip.near(),"timber"):
        release_stick()
        trail.clear()
        timber_road.emit()
        return
    super.act(n)

func model() -> RefCounted:
    return trip

func map_tap(p: Vector2) -> void:
    for i in 9:
        if map_cell(i).has_point(p):
            guide(i)
            return
    for i in 4:
        if direct(i).has_point(p):
            if i==3: toggle()
            else: guide(["master","field","local"][i])
            return
    if not Rect2(title_area(),Vector2(580,332)).has_point(p): toggle()

func map_key(key: int) -> void:
    if key in [KEY_1,KEY_2,KEY_3]: guide(["master","field","local"][key-KEY_1])
    elif key in [KEY_SPACE,KEY_ENTER,KEY_E]: toggle()

func open(j,using_touch: bool) -> bool:
    if not trip.begin(j): return false
    texture_filter=TEXTURE_FILTER_NEAREST
    touch=using_touch
    show()
    gather()
    return true

func close() -> void:
    trip.visiting=false
    trip.j=null
    art.tile=null
    art.current=-1
    hide()
    release_stick()
    trail.clear()
    plan=false

func map_cell(i: int) -> Rect2:
    return Rect2(title_area()+Vector2(16+i%3*183,46+floori(i/3.)*55),Vector2(180,52))

func direct(i: int) -> Rect2:
    return Rect2(title_area()+Vector2(16+i*138,276),Vector2(135,40))

func origin() -> Vector2:
    var size := get_viewport_rect().size
    return (trip.at-size*Vector2(.5,.684)).clamp(Vector2.ZERO,(Trip.SIZE-size).max(Vector2.ZERO)).round()

func map_page() -> void:
    var start := title_area()
    draw_rect(Rect2(Vector2.ZERO,get_viewport_rect().size),Color("0d10287f"))
    frame(Rect2(start,Vector2(580,332)))
    caption(start+Vector2(0,29),"Aether Gate     ·     "+str(trip.finished())+" / 7 schools",580,23,GOLD,TITLE)
    for i in 9:
        var r := map_cell(i)
        var district: Dictionary=Trip.wards[i]
        var plate := int(district.plate)
        var current := i==trip.ward
        frame(r,current)
        var ink := PALE if i in trip.points else (GOLD if current else Color("a9b1ba"))
        var foot := "Weighhouse" if plate==8 else "Council"
        if plate<7:
            var s: Dictionary=Trip.schools[plate]
            foot=s.skill+"   "+str(trip.level(s))+"/3"
        caption(r.position+Vector2(0,21),("• " if current else "")+district.name,180,16,ink,TITLE)
        caption(r.position+Vector2(0,40),foot,180,12,ink)
    caption(start+Vector2(0,231),"Passage 17   ·   "+trip.civic(),580,13,MINT)
    var clue := "Tap a neighbouring district to walk to its sign. Use the west exit to return."
    if trip.finished()==7: clue="The first survey is copied." if "deep_survey" in trip.j.learning.memory else "Take your seven signs to Edda Rell on Scriptoria Hill."
    elif not trip.school.is_empty():
        clue=trip.school.school+"   ·   "+Trip.WORK[trip.level(trip.school)]+"   ·   Tap a neighbour to walk"
    caption(start+Vector2(0,255),clue,580,12,PALE)
    for i in 4:
        var r := direct(i)
        frame(r)
        var what: String=[trip.person(),trip.field_name(),"Local voices","Close"][i]
        caption(r.position+Vector2(0,25),("" if touch or i==3 else str(i+1)+"  ")+what,135,12,GOLD)

func _draw() -> void:
    if not trip.visiting: return
    var size := get_viewport_rect().size
    draw_rect(Rect2(Vector2.ZERO,size),INK)
    art.draw(self,trip,origin(),size,t,pose,friend,heading,partner_pose)
    if plan:
        map_page()
        return
    var j := trip.j
    var timed := j.learning.loops>=j.day.REVEAL or j.day.LIMIT-j.day.minutes<=60.
    frame(Rect2(12,11,185,55 if timed else 40))
    caption(Vector2(12,36),trip.here.name,185,20,GOLD,TITLE)
    if timed:
        var remaining := ceili(j.day.LIMIT-j.day.minutes)
        caption(Vector2(12,56),"%dh %02dm left"%[floori(remaining/60.),remaining%60],185,12,MINT)
    if not trip.paper.is_empty():
        dialogue(size)
        return
    frame(map_button())
    caption(map_button().position+Vector2(0,25),"Map" if touch else "M   Map",90,14,GOLD)
    var key: Variant=trip.near()
    if key!=null or not trail.is_empty():
        var x := floorf(size.x*.5)
        frame(Rect2(x-163,size.y-52,326,36))
        var words := "Walking   ·   Move to stop"
        if key!=null: words=("A    " if touch else "E    ")+trip.label(key)
        caption(Vector2(x-163,size.y-29),words,326,13,GOLD)
    if touch: controls(size)
