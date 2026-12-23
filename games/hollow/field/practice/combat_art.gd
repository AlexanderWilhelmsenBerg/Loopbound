extends Node2D
## Pixel choreography in the actual clearing. Positions are heel anchors.
## Contact, recoil and the sword trail use the simulation's impact frame.
const Route := preload("res://field/route.gd")
const Duel := Route.Duel
const Signs := preload("res://field/practice/signs.gd")
const HERO := preload("res://kestrel-walk.png")
const INK := Color("22152b")
const GOLD := Color("ffbf54")
const LIGHT := Color("fff8cb")
const STEEL := Color("9ccee2")
var route: Route
var lighting: Node2D
var enemy: Texture2D

func setup(r: Route, light: Node2D, turn: Texture2D) -> void:
    route = r
    lighting = light
    enemy = turn
    z_index = 7

func stroke(a: Vector2, b: Vector2, width: int, color: Color) -> void:
    draw_line(a.round(),b.round(),color,width,false)

func shadow(foot: Vector2, sheet: Texture2D, src: Rect2, pivot: Vector2) -> void:
    draw_set_transform(foot,0,Vector2(1,.28))
    draw_circle(Vector2.ZERO,16,Color("180e28a1"))
    draw_set_transform(Vector2.ZERO)
    lighting.cast_shadows(self,foot,foot,sheet,src,pivot)

func burst(p: Vector2, left: float, color: Color) -> void:
    if left<=0.: return
    for i in 10:
        var ray := Vector2.from_angle(TAU*i/10.+.23)
        var l := (1.-left)*(18+i%3*5)
        stroke(p+ray*l,p+ray*(l+11*left),2 if i%2 else 1,LIGHT if i%3 else color)

func sword(hand: Vector2, angle: float, arc: float, power: bool) -> void:
    var axis := Vector2.from_angle(angle)
    var normal := axis.orthogonal()
    var edge := hand+axis*5
    var tip := hand+axis*35
    if arc>0:
        var length := 1.9 if power else 1.4
        for n in 22:
            var t := n/22.
            var a := Vector2.from_angle(angle-length*t)
            var b := Vector2.from_angle(angle-length*(t+1./22))
            var ink := GOLD if power else STEEL
            ink.a = (1.-t)*arc*.83
            var r := 35.-t*6.
            stroke(hand+a*r,hand+b*r,roundi(7.-t*6),ink)
            stroke(hand+a*(r+4),hand+b*(r+4),1,Color(1,1,.91,ink.a))
    stroke(hand-axis*7,tip,5,INK)
    stroke(edge,tip-axis*2,3,GOLD if power else STEEL)
    stroke(edge+normal,tip,1,LIGHT)
    stroke(edge-normal*7,edge+normal*7,4,INK)
    stroke(edge-normal*6,edge+normal*6,2,GOLD)
    draw_circle((hand-axis*6).round(),2,GOLD)
    draw_circle(hand.round(),3,INK)
    draw_circle(hand.round(),2,Color("bf7042"))

func kestrel(d: Duel, feet: Vector2) -> void:
    var tier := d.tier
    var power := d.move==Duel.POWER
    var attacking := d.move in [Duel.CUT,Duel.POWER]
    var guard := d.move==Duel.GUARD
    var drive := 0.
    var pull := 0.
    var arc := 0.
    var angle := -.90+.05*sin(d.time*4)
    var extension := 0.
    if attacking:
        var offset := d.age-d.impact
        var wind := minf(.19,d.impact*.62)
        pull = smoothstep(0.,d.impact-wind,d.age)*(1.-smoothstep(-wind,0.,offset))
        drive = smoothstep(-wind,0.,offset)*(1.-smoothstep(.05,d.span-d.impact,offset))
        var sweep := smoothstep(0.,.135,offset)
        var overshoot := 1.32-tier*.30
        angle = lerpf(-.9,lerpf(-.18,overshoot,sweep),clampf(drive*1.6,0.,1.))
        if offset<0: angle = lerpf(-.90,-2.22,pull)+smoothstep(-wind,0.,offset)*.72
        extension = drive*5
        arc = smoothstep(-wind,-.02,offset)*(1.-smoothstep(.07,.23,offset))
    if guard:
        angle = -1.34
        extension = 5.
    if d.counter>0.:
        drive = sin(d.counter/.34*PI)
        angle = lerpf(-1.34,0.,drive)
        arc = drive
    var recoil := sin(PI*d.hurt/.32)
    # Leave space between the two bodies even when a charge meets a cut.
    var advance := 34.-arrival(d)*(30. if d.foe==Duel.BOAR else 8.)
    feet += Vector2(roundf(drive*advance-pull*6-recoil*6),0)
    var idx := roundi(2.-drive*2+pull*3)
    var src := Rect2(idx*64,128,64,64)
    shadow(feet,HERO,src,Vector2(32,56))
    var lean := Vector2(roundf(drive*(5-tier)-pull*2-recoil*3),roundf(drive*3+float(guard)*2+sin(d.time*4)*.7))
    var anchor := feet-Vector2(32,56)
    # Plant the boots independently of the torso's follow-through.
    draw_texture_rect_region(HERO,Rect2(anchor+Vector2(0,38),Vector2(64,26)),Rect2(src.position+Vector2(0,38),Vector2(64,26)))
    var body := anchor+lean
    draw_texture_rect_region(HERO,Rect2(body,Vector2(64,39)),Rect2(src.position,Vector2(64,39)))
    var shoulder := body+Vector2(32,30)
    var grip := shoulder+Vector2(14+extension-4*pull,3-pull*17-drive*6-float(guard)*5)
    var elbow := shoulder.lerp(grip,.42)+Vector2(-3,7)
    stroke(shoulder,elbow,9,INK)
    stroke(shoulder,elbow,6,Color("14607a"))
    stroke(shoulder,elbow,3,Color("3c97a1"))
    stroke(elbow,grip,7,INK)
    stroke(elbow,grip,4,Color("874337"))
    stroke(elbow.lerp(grip,.15),elbow.lerp(grip,.32),4,GOLD)
    sword(grip,angle,arc,power)
    burst(feet+Vector2(7,-23),d.hurt/.32,Color("ff5436"))
    burst(feet+Vector2(19,-24),d.counter/.34,STEEL)

func arrival(d: Duel) -> float:
    var ago := d.interval-d.incoming
    if ago<.37 and d.time>.38: return 1.-smoothstep(.04,.37,ago)
    return smoothstep(.20,0.,d.incoming)

func opponent(d: Duel, feet: Vector2) -> void:
    var prep := smoothstep(.85,.12,d.incoming)*(1.-smoothstep(.23,0.,d.incoming))
    var attack := arrival(d)
    var kick := sin(PI*d.flash/.24)
    var boar := d.foe==Duel.BOAR
    feet.x+=roundf(8*prep+kick*6-attack*(49 if boar else 26))
    if boar:
        var tex := Signs.boar()
        shadow(feet,tex,Rect2(Vector2.ZERO,tex.get_size()),Vector2(19,22))
        var h := 31+roundf(sin(d.time*6)*1.1-3*prep)
        draw_texture_rect(tex,Rect2(feet.x-27,feet.y-h,54,h),false)
    else:
        var frame := int(d.time*12.)%8 if attack>.01 or prep>.01 else 0
        var src := Rect2(frame*64+21,0,43,64)
        shadow(feet,enemy,src,Vector2(11,56))
        draw_texture_rect_region(enemy,Rect2(feet-Vector2(11,56),src.size),src)
        var arm := feet+Vector2(-7,-22)
        var hand := arm+Vector2(-7-attack*5,2-5*prep)
        var axis := Vector2.from_angle(lerpf(-1.92,-3.12,maxf(attack,prep)))
        var tip := hand+axis*34
        var butt := hand-axis*18
        stroke(butt,tip,4,INK)
        stroke(butt,tip,2,Color("aa6241"))
        stroke(hand+axis*26,tip,6,INK)
        stroke(hand+axis*26,tip+axis*3,3,STEEL)
        stroke(hand+axis*27,tip+axis*5,1,LIGHT)
        stroke(arm,hand,7,INK)
        stroke(arm,hand,4,GOLD)
        if prep>.5: burst(tip,.98,GOLD)
    burst(feet+Vector2(-9,-22),d.flash/.24,GOLD)

func _draw() -> void:
    var d := route.duel
    if not d: return
    var stage := (Route.BOAR if d.foe==Duel.BOAR else Vector2(450,947))
    opponent(d,stage+Vector2(43,0))
    kestrel(d,stage+Vector2(-43,2))
