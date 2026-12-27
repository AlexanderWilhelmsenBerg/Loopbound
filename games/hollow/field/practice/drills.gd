extends RefCounted
## The same samples drive the visible target and the touch decision.
const Glade := preload("res://field/practice/glade.gd")
const Blades := preload("res://field/story/blades.png")
const Spear := preload("res://field/practice/spear.gd")
const Signs := preload("res://field/practice/signs.gd")
const GOLD := Color("ffda78")
const MINT := Color("98f8cd")
const PAPER := Color("fbe4b9")
const DARK := Color("11192c")

static func wave(seconds: float, round_index: int) -> float:
    return cos(seconds*(2.55+round_index*.31))

static func target(state: Dictionary) -> int:
    return posmod(int(state.seed)+state.round*2,3)

static func good(state: Dictionary, t: float, choice: int) -> bool:
    if state.id=="tracking": return choice==target(state)
    return absf(wave(t,state.round))<=.33

static func shoe(c: Node2D, p: Vector2, kind: int, angle: float) -> void:
    var rows := Signs.SHOE.duplicate()
    match kind:
        0:
            for y in [4,5]: rows[y] = "ddh        "
        1:
            for y in [4,5]: rows[y] = "        udd"
        2:
            rows[0] = "   d   d   "
            rows[1] = "  dd   dd  "
            rows[2] = " ddd   udd "
    var tex := Signs.sprite("hoof"+str(kind),rows,Signs.SOIL)
    c.draw_set_transform(p,angle,Vector2(5,5))
    c.draw_texture(tex,Vector2(-5,-5))
    c.draw_set_transform(Vector2.ZERO)

static func prints(c: Node2D, state: Dictionary) -> void:
    var type: int = (state.seed/3+state.round)%3
    for i in 4:
        var p := Vector2(97,172) if i==3 else Vector2(265+i*132,172)
        c.draw_circle(p,48,DARK)
        c.draw_circle(p,46,GOLD if i==3 else Color("e0b877"))
        c.draw_circle(p,42,Color("c59961"))
        for k in 16:
            c.draw_circle(p+Vector2.from_angle(k*1.71)*36,1,Color("885133"))
        var kind: int = type if i==3 else posmod(type+i-target(state),3)
        shoe(c,p,kind,0. if i==3 else (i-1)*.20+state.round*.12)

static func draw_blade(c: Node2D, role: int, t: float, offset: float, parry: bool, swing: float, hit: bool) -> void:
    var foot := Vector2(222,245)
    var pos := Vector2(344.+offset*78.,173.)
    var frame := int(t*5)%6
    if swing>=0.:
        frame = 6+mini(8,int(swing*17.))
        foot.x+=roundf(sin(clampf(swing*6.,0.,PI))*15.)
    Glade.shade(c,foot,43.)
    if parry:
        var pose := 29 if hit and swing>=0. else clampi(roundi(9.-offset*3.),7,12)
        var stance: Array = Spear.POSES[pose]
        var tip: float = stance[4]-52.*cos(deg_to_rad(stance[6]))
        var at := Vector2(roundf(pos.x-tip*2.),239.)
        Glade.shade(c,at,36.)
        c.draw_texture_rect_region(Spear.sheet(),Rect2(at-Vector2(Spear.PIVOT)*2,Vector2(Spear.SIZE)*2),Spear.source(pose))
    else:
        var post := Vector2(344,89)
        pos.y+=roundf(14.*(1.-offset*offset))
        Glade.shade(c,Vector2(pos.x,245),24.)
        c.draw_line(post,pos,DARK,5)
        c.draw_line(post,pos,Color("d5a063"),2)
        c.draw_rect(Rect2(258,84,187,9),DARK)
        c.draw_rect(Rect2(260,85,183,5),Color("8c4932"))
        c.draw_rect(Rect2(260,85,183,2),Color("d7904d"))
        pos = pos.round()
        for y in range(-26,27,3):
            var w := 9+roundi(10.*sin(PI*(y+26.)/54.))
            c.draw_rect(Rect2(pos+Vector2(-w-2,y),Vector2(w*2+4,4)),DARK)
            c.draw_rect(Rect2(pos+Vector2(-w,y),Vector2(w*2,3)),Color("b76532"))
            c.draw_rect(Rect2(pos+Vector2(-w,y),Vector2(w*1.5,3)),Color("e8a34e"))
            c.draw_rect(Rect2(pos+Vector2(-w+2,y),Vector2(5,3)),Color("ffe39a"))
        for y in [-17,12]: c.draw_rect(Rect2(pos+Vector2(-19,y),Vector2(38,5)),Color("713c32"))
        c.draw_circle(pos,9,Color("9f362b"))
        c.draw_circle(pos,4,PAPER)
    c.draw_texture_rect_region(Blades,Rect2(foot-Vector2(78,171),Vector2(192,192)),Rect2(frame*64,role*64,64,64))
    if hit and swing>=0.:
        for i in 12:
            var v := Vector2.from_angle(i*TAU/12.)
            c.draw_line(pos+v*13,pos+v*(19+swing*46),GOLD,2)
    # A projection onto the ground keeps the decision readable even where
    # a character obscures the moving tip or the sack.
    c.draw_rect(Rect2(255,245,178,14),DARK)
    c.draw_rect(Rect2(318,247,52,10),Color("34705b"))
    for x in [318,370]:
        c.draw_rect(Rect2(x-2,239,5,24),DARK)
        c.draw_rect(Rect2(x-1,240,2,20),GOLD)
    c.draw_circle(Vector2(pos.x,252),7,DARK)
    c.draw_circle(Vector2(pos.x,252),5,MINT if absf(offset)<=.33 else PAPER)

static func pulse(c: Node2D, role: int, t: float, offset: float) -> void:
    var p := Vector2(320,169)
    for i in 8:
        c.draw_circle(p,104-i*9,Color(.02,.09,.17,.16))
    for i in 2:
        var size := 20.+fposmod(2.8*t+i*.5,1.)*71.
        c.draw_arc(p,size,0,TAU,64,Color("96aed362"),1.)
    c.draw_arc(p,65,0,TAU,76,GOLD,3.)
    var radius := 65.+offset*34.
    c.draw_arc(p,radius,0,TAU,80,MINT,4.)
    for i in 8:
        var v := Vector2.from_angle(i*TAU/8.+t*.5)
        c.draw_circle((p+v*radius).round(),3,MINT)
    Glade.hero(c,role,p+Vector2(0,22+roundf(offset*3)),4,false,t)
    for side in [-1,1]:
        var prev := Vector2.ZERO
        for k in 96:
            var u := k*.19+t*5.
            var v := p+Vector2(side*(110+k),sin(u)*12.+cos(u*2.)*6.)
            if k: c.draw_line(prev,v,MINT,2)
            prev=v
