extends RefCounted
## Perception works continuously. Focus only reveals information.
const STATE := "keen_senses"
const FIRST := Vector2(3,12)
const ADVANCED := Vector2(5,9)
const HALF := PI*.19
const MINT := Color("a0fbdc")
const GOLD := Color("ffe3a4")
const INK := Color("10192ef7")
const RAYS := 36

static func learned(j: RefCounted) -> bool:
    return j.bound() and "toren" in j.learning.memory

static func valid(facts: Dictionary) -> bool:
    if STATE not in facts: return true
    var clock = facts[STATE]
    return clock is Vector2 and clock.is_finite() and clock.x>=0. and clock.y>=0. and clock.x<=ADVANCED.x and clock.y<=FIRST.y

static func duration(j: RefCounted) -> Vector2:
    var span := ADVANCED if "toren_master" in j.learning.memory else FIRST
    # Every two trail ranks shorten recovery. Keep active spans compatible
    # with saves partway through a Focus pulse.
    span.y-=floorf(j.Lessons.trail_ranks(j.learning.memory)/2.)
    return span

static func clock(j: RefCounted) -> Vector2:
    return j.facts.get(STATE,Vector2.ZERO)

static func active(j: RefCounted) -> bool:
    return learned(j) and clock(j).x>0.

static func use(j: RefCounted) -> bool:
    if not learned(j) or j.day.ending!="" or clock(j)!=Vector2.ZERO: return false
    j.facts[STATE]=duration(j)
    return true

static func tick(j: RefCounted, dt: float) -> void:
    if STATE not in j.facts: return
    var timer := clock(j)
    timer.y=maxf(0.,timer.y-maxf(0.,dt-timer.x))
    timer.x=maxf(0.,timer.x-dt)
    if timer==Vector2.ZERO: j.facts.erase(STATE)
    else: j.facts[STATE]=timer

static func noise(rank: int, quiet: bool, running: bool, gravel: bool) -> float:
    var reach := 33.-rank*1.5 if quiet else (116. if running else 77.)
    return reach+(12. if gravel else 0.)

static func fan(at: Vector2, angle: float, reach: float, spread := HALF) -> PackedVector2Array:
    var result := PackedVector2Array([at])
    for i in RAYS+1:
        result.append(at+Vector2.from_angle(angle+lerpf(-spread,spread,float(i)/RAYS))*reach)
    return result

static func sees(cone: PackedVector2Array, point: Vector2) -> bool:
    return Geometry2D.is_point_in_polygon(point,cone)

static func draw_fan(c: Node2D, cone: PackedVector2Array) -> void:
    c.draw_colored_polygon(cone,Color("f2602d60"))
    c.draw_polyline(cone,Color("ffe09bea"),1.75)
    c.draw_line(cone[-1],cone[0],Color("ffe09bea"),1.75)

static func ring(c: Node2D, point: Vector2, radius: float, quiet: bool, moving: bool) -> void:
    var ink := Color("a5fcdfd0") if quiet else Color("ffdb86d0")
    for i in 20:
        c.draw_arc(point,radius,i*TAU/20.,(i+.7)*TAU/20.,4,ink if moving else Color(ink,.42),1.5)

static func button(size: Vector2) -> Rect2:
    return Rect2(size-Vector2(134,213),Vector2(116,47))

static func pressed(e: InputEvent, rect: Rect2) -> bool:
    if e is InputEventKey: return e.pressed and not e.echo and e.keycode==KEY_Q
    if e is InputEventJoypadButton: return e.pressed and e.button_index==JOY_BUTTON_RIGHT_SHOULDER
    if e is InputEventScreenTouch or e is InputEventMouseButton:
        if e is InputEventMouseButton and e.button_index!=MOUSE_BUTTON_LEFT: return false
        return e.pressed and e.device!=InputEvent.DEVICE_ID_EMULATION and rect.has_point(e.position)
    return false

static func badge(c: Node2D, j: RefCounted, rect: Rect2, touch: bool) -> void:
    var t := clock(j)
    var on := t.x>0.
    var ink := MINT if on else (GOLD if t.y==0. else Color("abbbcf"))
    c.draw_rect(rect.grow(2),Color("0a1224"))
    c.draw_rect(rect,Color("154740") if on else INK)
    c.draw_rect(rect,ink,false,1.)
    var eye := rect.position+Vector2(16,15)
    for k in [-1,1]:
        c.draw_polyline(PackedVector2Array([eye-Vector2(10,0),eye+Vector2(-4,5*k),eye+Vector2(4,5*k),eye+Vector2(10,0)]),ink,1.5)
    c.draw_circle(eye,3,ink)
    var status := "Ready" if touch else "Q  /  RB"
    if on: status="Active  %ds"%ceili(t.x)
    elif t.y>0.: status="Rest  %ds"%ceili(t.y)
    c.draw_string(ThemeDB.fallback_font,rect.position+Vector2(28,20),"Focus",HORIZONTAL_ALIGNMENT_CENTER,86,12,ink)
    c.draw_string(ThemeDB.fallback_font,rect.position+Vector2(0,37),status,HORIZONTAL_ALIGNMENT_CENTER,116,12,ink)
    if on or t.y>0.:
        var span := duration(j)
        var fraction := t.x/span.x if on else maxf(0.,1.-t.y/span.y)
        c.draw_rect(Rect2(rect.position+Vector2(2,42),Vector2(112*fraction,2)),ink)

static func edges(c: Node2D, size: Vector2, origin := Vector2.ZERO) -> void:
    for i in 6:
        c.draw_rect(Rect2(origin,size).grow(-2.-i*4.),Color(.14,.71,.64,.36/(i+1.)),false,4.)

static func shimmer(c: Node2D, point: Vector2, t: float, arcane := false) -> void:
    var spin := t*2. + point.y*.5
    var ink := Color("bbffda") if arcane else Color("ffe094")
    var size := 8. + 2.*sin(spin)
    for n in 8:
        var dot := point+(Vector2.from_angle(spin*.3+n*TAU/8.)*Vector2(size,size*.66)).round()
        c.draw_rect(Rect2(dot-Vector2.ONE,Vector2(4,4)),Color("171b3480"))
        c.draw_rect(Rect2(dot,Vector2(2,2)),ink)
    if arcane:
        var top := point-Vector2(0,70+roundf(3.*sin(t*3.)))
        c.draw_dashed_line(point,top+Vector2(0,10),Color("90ffdcad"),1.5,4.)
        var shape := PackedVector2Array([top+Vector2(0,-9),top+Vector2(7,0),top+Vector2(0,9),top+Vector2(-7,0),top+Vector2(0,-9)])
        c.draw_polyline(shape,INK,4.)
        c.draw_polyline(shape,ink,2.)
        c.draw_circle(top,2,ink)
