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

static func channel(index: int) -> float:
    return [-.25*PI,.55*PI,-.85*PI][index]

static func phase(state: Dictionary, t: float) -> float:
    if state.id=="mana_control":
        var angle: float = -PI*.5+t*(1.7+.25*state.round)
        return wrapf(angle-channel(state.round),-PI,PI)
    return wave(t,state.round)

static func target(state: Dictionary) -> int:
    if state.id=="sneaking": return posmod(hash([state.seed,state.round]),3)
    return posmod(int(state.seed)+state.round*2,3)

static func good(state: Dictionary, t: float, choice: int) -> bool:
    if state.id=="sneaking": return choice==target(state) and planted(wave(t,state.round))
    if state.id=="tracking": return choice==target(state)
    return absf(phase(state,t))<=.33

static func planted(phase: float) -> bool:
    return absf(phase)<=.58

const GROUND := ["Moss","Flat stone","Loose gravel","Dry twigs"]

static func surface(state: Dictionary, lane: int) -> int:
    var variant := posmod(state.round+int(state.seed),2)
    var distance := posmod(lane-target(state),3)
    return variant if distance==0 else 2+posmod(distance+variant,2)

static func foothold(c: Node2D, p: Vector2, kind: int) -> void:
    c.draw_circle(p+Vector2(0,3),52,DARK)
    c.draw_circle(p,51,Color("d8aa61"))
    c.draw_circle(p,48,Color("503d32"))
    c.draw_circle(p,45,Color("786044"))
    var rng := RandomNumberGenerator.new()
    rng.seed=91+kind
    for k in 47:
        var spot := p+(Vector2.from_angle(k*2.4)*sqrt(rng.randf())*36.).round()
        var tint := Color("619235") if kind==0 else Color("887765")
        if kind==2: tint=Color("b9aaa0")
        var w := rng.randi_range(6,10) if kind==0 else rng.randi_range(2,6)
        tint=tint.darkened(rng.randf()*.32)
        c.draw_circle(spot+Vector2(0,2),w+1,tint.darkened(.58))
        c.draw_circle(spot,w,tint)
        c.draw_rect(Rect2(spot-Vector2(w*.5,w*.65),Vector2(w,2)),tint.lightened(.38))
    if kind==1:
        for layer in 3:
            var pts := PackedVector2Array()
            for v in [Vector2(-38,-8),Vector2(-23,-26),Vector2(20,-29),Vector2(37,-8),Vector2(32,15),Vector2(-6,23),Vector2(-31,17)]:
                pts.append(p+v+Vector2(0,[10,0,3][layer]))
            c.draw_colored_polygon(pts,[Color("424351"),Color("cecebd"),Color("828797")][layer])
        for k in 3: c.draw_rect(Rect2(p+Vector2(-23+k*9,-9-k*3),Vector2(17,3)),Color("b3bfbd"))
    if kind==3:
        for width in [7,4,1]:
            for pair in [[-28,23,26,-31],[-13,6,-18,-21],[-34,-12,29,19],[17,12,31,-3]]:
                c.draw_line(p+Vector2(pair[0],pair[1]),p+Vector2(pair[2],pair[3]),[Color("fbd377"),Color("af4d27"),DARK][width/3],width)

static func footwork(c: Node2D, state: Dictionary, role: int, left: float, lane: int, phase: float) -> void:
    for i in 3:
        var p := Vector2(265+132*i,162)
        foothold(c,p,surface(state,i))
        if left>0. and i==lane:
            var silent := i==target(state) and planted(phase)
            c.draw_arc(p,54.+(.82-left)*(9 if silent else 48),0.,TAU,36,MINT if silent else GOLD,3)
    var u := smoothstep(.82,.3,left) if left>0. else 0.
    var foot := Vector2(101,209).lerp(Vector2(265+132*lane,184),u).round()
    Glade.shade(c,foot,24)
    c.draw_texture_rect_region(Glade.Actor.ACTIONS[role],Rect2(foot-Vector2(48,84),Vector2(96,96)),Rect2(64*int(u*15.),128,64,64))
    # The sole slides through the safe portion of the stride. Its centre
    # and the two white ticks use exactly the same scale as the test.
    c.panel(Rect2(19,232,165,51))
    c.draw_rect(Rect2(65,242,72,30),Color("275457"))
    for x in [65,137]: c.draw_rect(Rect2(x-1,238,2,38),PAPER)
    var toe := Vector2(101+roundf(phase*62.),244)
    var ink := MINT if planted(phase) else GOLD
    for side in [-1,1]:
        c.draw_rect(Rect2(toe+Vector2(5*side-3,4*side+4),Vector2(7,11)),ink)
        c.draw_rect(Rect2(toe+Vector2(5*side-2,4*side+17),Vector2(5,5)),ink)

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

static func wheel(c: Node2D, role: int, t: float, offset: float, index: int) -> void:
    var p := Vector2(320,160)
    var gate := channel(index)
    var angle := gate+offset
    var blue := Color("53caff")
    c.draw_circle(p,89,DARK)
    for radius in [64,85]:
        c.draw_arc(p,radius,0,TAU,72,Color("596985"),2)
    for i in 12:
        var axis := Vector2.from_angle(angle+TAU*i/12.)
        c.draw_line(p+axis*45,p+axis*63,Color("465271"),3)
    c.draw_arc(p,75,gate-.33,gate+.33,16,Color("86602b"),18)
    for side in [-1,1]:
        var axis := Vector2.from_angle(gate+side*.33)
        c.draw_line(p+axis*61,p+axis*90,GOLD,4)
    for i in range(12,-1,-1):
        var at := (p+Vector2.from_angle(angle-.045*i)*75).round()
        c.draw_circle(at,8.-.5*i,blue.darkened(.06*i))
        if i==0: c.draw_circle(at,4,PAPER)
    Glade.hero(c,role,p+Vector2(0,24+roundf(sin(t*2)*3)),4,false,t)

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
