@abstract
extends Node2D
## Modal expedition on the field's canvas. The parent owns input, autosaves,
## suspension and the one live clock, just as it does for training.
signal changed
const Motion := preload("res://motion.gd")
const TITLE := preload("res://field/type/Almendra-Bold.ttf")
const PROSE := preload("res://field/type/CrimsonText-SemiBold.ttf")
const GOLD := Color("ffda90")
const MINT := Color("96e3cc")
const PALE := Color("fff5d6")
const INK := Color("121b30f6")
const MAP := Rect2(0,0,90,40)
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

@abstract func model() -> RefCounted
@abstract func origin() -> Vector2
@abstract func map_tap(at: Vector2) -> void
@abstract func map_key(code: int) -> void

func speed(running: bool) -> float:
    return 138. if running else 86.

func release_stick() -> void:
    stick=Vector2.ZERO
    finger=-1

func gather() -> void:
    var route := model()
    trail.clear()
    selected=0
    plan=false
    release_stick()
    breadcrumbs.clear()
    for v in [Vector2.LEFT,Vector2.RIGHT,Vector2.DOWN,Vector2.UP]:
        friend=route.at+v*38
        if route.clear(friend) and route.clear(route.at+v*19): break
    for i in 10: breadcrumbs.append(friend.lerp(route.at,i*.1))
    heading=route.facing
    pose=42
    partner_pose=42
    queue_redraw()

func guide(key: Variant) -> void:
    var route := model()
    if key is int and key==route.ward:
        plan=false
    elif route.points.has(key):
        trail=route.path(key)
        plan=false
    queue_redraw()

func tick(dt: float) -> void:
    var route := model()
    t+=dt
    pose=42
    partner_pose=42
    queue_redraw()
    if plan or not route.paper.is_empty(): return
    var input := Input.get_vector("ui_left","ui_right","ui_up","ui_down")
    input+=Vector2(float(Input.is_key_pressed(KEY_D))-float(Input.is_key_pressed(KEY_A)),
        float(Input.is_key_pressed(KEY_S))-float(Input.is_key_pressed(KEY_W)))
    if stick.length()>.16: input=stick
    if input.length()>.16: trail.clear()
    var running := not trail.is_empty() or stick.length()>.74 or Input.is_key_pressed(KEY_SHIFT) or Input.is_action_pressed("field_run")
    var remaining := minf(dt,.2)*speed(running)
    while remaining>.01:
        var step := minf(remaining,3.)
        if not trail.is_empty():
            input=trail[0]-route.at
            if input.length()<.1:
                trail.remove_at(0)
                if trail.is_empty(): break
                continue
            step=minf(step,input.length())
        if input.length()<.01: break
        var before: Vector2= route.at
        var move := input.normalized()*step
        if route.clear(before+move): route.at+=move
        elif not trail.is_empty():
            trail.clear()
            break
        elif not is_zero_approx(move.x) and route.clear(before+Vector2(move.x,0)): route.at.x+=move.x
        elif route.clear(before+Vector2(0,move.y)): route.at.y+=move.y
        if route.at.is_equal_approx(before): break
        remaining-=step
        route.facing=roundi((input.angle()+PI*.5)*4/PI+8)%8
        distance+=before.distance_to(route.at)
        pose=(24+int(distance/2.5)%18) if running else int(distance/1.1)%24
        if breadcrumbs.is_empty() or breadcrumbs[-1].distance_to(route.at)>3:
            breadcrumbs.append(route.at)
        if breadcrumbs.size()>10:
            var next := breadcrumbs[0]
            breadcrumbs.remove_at(0)
            if next.distance_to(route.at)<20:
                var side := Vector2.from_angle(route.facing*PI/4.)
                for gap in [side,-side]:
                    var offset: Vector2=route.at+gap*26
                    if route.clear(offset):
                        next=offset
                        break
            var delta := next-friend
            if delta.length()>1:
                heading=roundi((delta.angle()+PI*.5)*4/PI+8)%8
                follow_distance+=delta.length()
                partner_pose=int(follow_distance/1.1)%24
            friend=next
        route.record()

func map_button() -> Rect2:
    return Rect2(get_viewport_rect().size.x-104,11,MAP.size.x,MAP.size.y)

func title_area() -> Vector2:
    return (get_viewport_rect().size*.5-Vector2(290,166)).round()

func option(i: int) -> Rect2:
    var size := get_viewport_rect().size
    return Rect2(roundf(size.x*.5)-277+244*i,size.y-59,238 if i<2 else 66,40)

func toggle() -> void:
    plan=not plan
    trail.clear()
    release_stick()
    queue_redraw()

func act(n := 0) -> void:
    var route := model()
    var old: int=route.ward
    var start: Vector2=route.at
    release_stick()
    trail.clear()
    if not route.paper.is_empty(): route.answer(n)
    else: route.interact(route.near())
    if route.ward!=old or start.distance_to(route.at)>80: gather()
    selected=0
    queue_redraw()
    changed.emit()

func handle(e: InputEvent) -> void:
    var route := model()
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
        if not route.paper.is_empty():
            if route.paper.choices.is_empty(): act()
            else:
                for i in 3:
                    if option(i).has_point(p): act(i)
        elif plan:
            map_tap(p)
        elif map_button().has_point(p): toggle()
        elif p.distance_to(Vector2(70,size.y-69))<68:
            finger=id
            stick=((p-Vector2(70,size.y-69))/41.).limit_length()
        elif p.y>=size.y-104: act(selected)
        else:
            var point := p+origin()
            for k in route.points:
                if point.distance_to(route.points[k]-Vector2(0,25))<44:
                    if is_same(route.near(),k): act()
                    else: guide(k)
                    return
        return
    var key := int(KEY_NONE)
    if e is InputEventKey and e.pressed and not e.echo: key=e.keycode
    elif e is InputEventJoypadButton and e.pressed:
        key={JOY_BUTTON_Y:KEY_M,JOY_BUTTON_A:KEY_E,JOY_BUTTON_B:KEY_ESCAPE,JOY_BUTTON_X:KEY_R,
            JOY_BUTTON_DPAD_UP:KEY_UP,JOY_BUTTON_DPAD_DOWN:KEY_DOWN,
            JOY_BUTTON_DPAD_LEFT:KEY_LEFT,JOY_BUTTON_DPAD_RIGHT:KEY_RIGHT}.get(e.button_index,KEY_NONE)
    else: return
    if not route.paper.is_empty():
        if key==KEY_ESCAPE: act(-1)
        elif key in [KEY_1,KEY_2]: act(key-KEY_1)
        elif key in [KEY_LEFT,KEY_RIGHT] and not route.paper.choices.is_empty():
            selected=1-selected
            queue_redraw()
        elif key in [KEY_ENTER,KEY_SPACE,KEY_E]: act(selected)
    elif key in [KEY_M,KEY_J] or (plan and key==KEY_ESCAPE): toggle()
    elif plan:
        map_key(key)
    elif key in [KEY_ENTER,KEY_SPACE,KEY_E]: act()

func frame(r: Rect2,chosen := false) -> void:
    draw_rect(r,Color("254450fa") if chosen else INK)
    draw_rect(r.grow(-1),GOLD if chosen else Color("977c58"),false)
    if r.size.y>100: draw_rect(r.grow(-4),Color("75624c"),false)

func caption(p: Vector2,words: String,w: int,points := 13,tint := PALE,face: Font = null) -> void:
    draw_string(ThemeDB.fallback_font if not face else face,p,words,HORIZONTAL_ALIGNMENT_CENTER,w,points,tint)

func dialogue(size: Vector2) -> void:
    var route := model()
    var p := Vector2(floorf(size.x*.5)-290,size.y-181)
    var paper: Dictionary= route.paper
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

func controls(size: Vector2) -> void:
    var p := Vector2(70,size.y-69)
    draw_circle(p,51,Color("10162e91"))
    draw_arc(p,49,0,TAU,40,PALE,2.)
    draw_circle(p+stick*30,15,Color("ffdb8dcf"))
    draw_circle(size-Vector2(57,60),36,INK)
    draw_arc(size-Vector2(57,60),34,0,TAU,40,GOLD,2.)
    caption(size-Vector2(91,52),"A",68,26,PALE,TITLE)
