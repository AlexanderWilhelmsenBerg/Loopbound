extends Node2D
## Modal expedition on the field's canvas. The parent owns input, autosaves,
## suspension and the one live clock, just as it does for training.
signal changed
const Trip := preload("res://field/east/expedition.gd")
const Motion := preload("res://motion.gd")
const TITLE := preload("res://field/type/Almendra-Bold.ttf")
const PROSE := preload("res://field/type/CrimsonText-SemiBold.ttf")
const GOLD := Color("ffda90")
const MINT := Color("96e3cc")
const PALE := Color("fff5d6")
const INK := Color("121b30f6")
const MAP := Rect2(0,0,90,40)
var trip := Trip.new()
var art := preload("res://field/east/ward_art.gd").new()
var t := 0.
var touch := false
var stick := Vector2.ZERO
var finger := -1
var plan := false
var selected := 0
var trail := PackedVector2Array()
var breadcrumbs := PackedVector2Array()
var friend := Vector2.ZERO
var heading := 4
var distance := 0.
var follow_distance := 0.
var pose := 42
var partner_pose := 42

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

func release_stick() -> void:
    stick=Vector2.ZERO
    finger=-1

func gather() -> void:
    trail.clear()
    selected=0
    plan=false
    release_stick()
    breadcrumbs.clear()
    for v in [Vector2.LEFT,Vector2.RIGHT,Vector2.DOWN,Vector2.UP]:
        friend=trip.at+v*38
        if trip.clear(friend) and trip.clear(trip.at+v*19): break
    for i in 10: breadcrumbs.append(friend.lerp(trip.at,i*.1))
    heading=trip.facing
    pose=42
    partner_pose=42
    queue_redraw()

func guide(key: Variant) -> void:
    if key is int and key==trip.ward:
        plan=false
    elif trip.points.has(key):
        trail=trip.path(key)
        plan=false
    queue_redraw()

func tick(dt: float) -> void:
    t+=dt
    pose=42
    partner_pose=42
    queue_redraw()
    if plan or not trip.paper.is_empty(): return
    var input := Input.get_vector("ui_left","ui_right","ui_up","ui_down")
    input+=Vector2(float(Input.is_key_pressed(KEY_D))-float(Input.is_key_pressed(KEY_A)),
        float(Input.is_key_pressed(KEY_S))-float(Input.is_key_pressed(KEY_W)))
    if stick.length()>.16: input=stick
    if input.length()>.16: trail.clear()
    var running := not trail.is_empty() or stick.length()>.74 or Input.is_key_pressed(KEY_SHIFT) or Input.is_action_pressed("field_run")
    var remaining := minf(dt,.2)*(138. if running else 86.)
    while remaining>.01:
        var step := minf(remaining,3.)
        if not trail.is_empty():
            input=trail[0]-trip.at
            if input.length()<.1:
                trail.remove_at(0)
                if trail.is_empty(): break
                continue
            step=minf(step,input.length())
        if input.length()<.01: break
        var before := trip.at
        var move := input.normalized()*step
        if trip.clear(before+move): trip.at+=move
        elif not trail.is_empty():
            trail.clear()
            break
        elif not is_zero_approx(move.x) and trip.clear(before+Vector2(move.x,0)): trip.at.x+=move.x
        elif trip.clear(before+Vector2(0,move.y)): trip.at.y+=move.y
        if trip.at.is_equal_approx(before): break
        remaining-=step
        trip.facing=roundi((input.angle()+PI*.5)*4/PI+8)%8
        distance+=before.distance_to(trip.at)
        pose=(24+int(distance/2.5)%18) if running else int(distance/1.1)%24
        if breadcrumbs.is_empty() or breadcrumbs[-1].distance_to(trip.at)>3:
            breadcrumbs.append(trip.at)
        if breadcrumbs.size()>10:
            var next := breadcrumbs[0]
            breadcrumbs.remove_at(0)
            if next.distance_to(trip.at)<20:
                var side := Vector2.from_angle(trip.facing*PI/4.)
                for gap in [side,-side]:
                    var offset: Vector2=trip.at+gap*26
                    if trip.clear(offset):
                        next=offset
                        break
            var delta := next-friend
            if delta.length()>1:
                heading=roundi((delta.angle()+PI*.5)*4/PI+8)%8
                follow_distance+=delta.length()
                partner_pose=int(follow_distance/1.1)%24
            friend=next
        trip.record()

func map_button() -> Rect2:
    return Rect2(get_viewport_rect().size.x-104,11,MAP.size.x,MAP.size.y)

func title_area() -> Vector2:
    return (get_viewport_rect().size*.5-Vector2(290,166)).round()

func map_cell(i: int) -> Rect2:
    return Rect2(title_area()+Vector2(16+i%3*183,46+floori(i/3.)*55),Vector2(180,52))

func option(i: int) -> Rect2:
    var size := get_viewport_rect().size
    return Rect2(roundf(size.x*.5)-277+244*i,size.y-59,238 if i<2 else 66,40)

func direct(i: int) -> Rect2:
    return Rect2(title_area()+Vector2(16+i*138,276),Vector2(135,40))

func toggle() -> void:
    plan=not plan
    trail.clear()
    release_stick()
    queue_redraw()

func act(n := 0) -> void:
    var old := trip.ward
    release_stick()
    trail.clear()
    if not trip.paper.is_empty(): trip.answer(n)
    else: trip.interact(trip.near())
    if trip.ward!=old: gather()
    selected=0
    queue_redraw()
    changed.emit()

func handle(e: InputEvent) -> void:
    if e.device==InputEvent.DEVICE_ID_EMULATION: return
    var size := get_viewport_rect().size
    if e is InputEventScreenDrag or e is InputEventMouseMotion:
        if finger>=0 and (e is InputEventMouseMotion or e.index==finger):
            stick=((e.position-Vector2(70,size.y-69))/41.).limit_length()
        return
    if e is InputEventScreenTouch or e is InputEventMouseButton:
        if e is InputEventMouseButton and e.button_index!=MOUSE_BUTTON_LEFT: return
        var id: int=e.index if e is InputEventScreenTouch else 0
        if not e.pressed:
            if id==finger: release_stick()
            return
        var p: Vector2=e.position
        if not trip.paper.is_empty():
            if trip.paper.choices.is_empty(): act()
            else:
                for i in 3:
                    if option(i).has_point(p): act(i)
        elif plan:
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
        elif map_button().has_point(p): toggle()
        elif p.distance_to(Vector2(70,size.y-69))<68:
            finger=id
            stick=((p-Vector2(70,size.y-69))/41.).limit_length()
        elif p.y>=size.y-104: act(selected)
        else:
            var point := p+origin()
            for k in trip.points:
                if point.distance_to(trip.points[k]-Vector2(0,25))<44:
                    if is_same(trip.near(),k): act()
                    else: guide(k)
                    return
        return
    var key := int(KEY_NONE)
    if e is InputEventKey and e.pressed and not e.echo: key=e.keycode
    elif e is InputEventJoypadButton and e.pressed:
        key={JOY_BUTTON_Y:KEY_M,JOY_BUTTON_A:KEY_E,JOY_BUTTON_B:KEY_ESCAPE,JOY_BUTTON_DPAD_LEFT:KEY_LEFT,JOY_BUTTON_DPAD_RIGHT:KEY_RIGHT}.get(e.button_index,KEY_NONE)
    else: return
    if not trip.paper.is_empty():
        if key==KEY_ESCAPE: act(-1)
        elif key in [KEY_1,KEY_2]: act(key-KEY_1)
        elif key in [KEY_LEFT,KEY_RIGHT] and not trip.paper.choices.is_empty():
            selected=1-selected
            queue_redraw()
        elif key in [KEY_ENTER,KEY_SPACE,KEY_E]: act(selected)
    elif key in [KEY_M,KEY_J] or (plan and key==KEY_ESCAPE): toggle()
    elif plan:
        if key in [KEY_1,KEY_2,KEY_3]: guide(["master","field","local"][key-KEY_1])
        elif key in [KEY_SPACE,KEY_ENTER,KEY_E]: toggle()
    elif key in [KEY_ENTER,KEY_SPACE,KEY_E]: act()

func origin() -> Vector2:
    var size := get_viewport_rect().size
    return (trip.at-size*Vector2(.5,.684)).clamp(Vector2.ZERO,(Trip.SIZE-size).max(Vector2.ZERO)).round()

func frame(r: Rect2,chosen := false) -> void:
    draw_rect(r,Color("254450fa") if chosen else INK)
    draw_rect(r.grow(-1),GOLD if chosen else Color("977c58"),false)
    if r.size.y>100: draw_rect(r.grow(-4),Color("75624c"),false)

func caption(p: Vector2,words: String,w: int,points := 13,tint := PALE,face: Font = null) -> void:
    draw_string(ThemeDB.fallback_font if not face else face,p,words,HORIZONTAL_ALIGNMENT_CENTER,w,points,tint)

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

func dialogue(size: Vector2) -> void:
    var p := Vector2(floorf(size.x*.5)-290,size.y-181)
    var paper := trip.paper
    frame(Rect2(p,Vector2(580,172)))
    draw_string(TITLE,p+Vector2(17,27),paper.who,HORIZONTAL_ALIGNMENT_LEFT,547,20,GOLD)
    draw_multiline_string(PROSE,p+Vector2(17,51),paper.body,HORIZONTAL_ALIGNMENT_LEFT,547,17,4,PALE)
    if paper.choices.is_empty():
        caption(p+Vector2(0,152),"Continue   ›" if touch else "E    Continue   ›",580,13,MINT)
    else:
        for i in 3:
            var r := option(i)
            frame(r,i==selected)
            caption(r.position+Vector2(0,25),paper.choices[i] if i<2 else "Back",int(r.size.x),13,GOLD if i==selected else PALE)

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
    if touch:
        var p := Vector2(70,size.y-69)
        draw_circle(p,51,Color("10162e91"))
        draw_arc(p,49,0,TAU,40,PALE,2.)
        draw_circle(p+stick*30,15,Color("ffdb8dcf"))
        draw_circle(size-Vector2(57,60),36,INK)
        draw_arc(size-Vector2(57,60),34,0,TAU,40,GOLD,2.)
        caption(size-Vector2(91,52),"A",68,26,PALE,TITLE)
