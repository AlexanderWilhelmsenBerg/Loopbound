extends Node2D
## Pixel choreography in the actual clearing. Positions are heel anchors.
## Contact, recoil and the sword trail use the simulation's impact frame.
const Route := preload("res://field/route.gd")
const Duel := Route.Duel
const Signs := preload("res://field/practice/signs.gd")
const HERO := preload("res://field/story/blades.png")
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

func fighter(d: Duel, feet: Vector2) -> void:
    var body := d.blade_frame()
    var drive := 0.
    var progress := 0.
    if d.swinging:
        progress = d.age/d.span
        drive = smoothstep(.26,.495,progress)*(1.-smoothstep(.6,.96,progress))
        drive-=.1*sin(PI*clampf(progress/.32,0.,1.))
    if d.counter>0.:
        drive = sin(PI*d.counter/.36)
        body = 6+clampi(roundi((1.-d.counter/.36)*8),0,8)
    if d.finish>0.:
        drive*=1.-smoothstep(.06,.32,d.finish)
        body=10+mini(5,int(d.finish*15))
    var approach := 46.-arrival(d)*(37. if d.foe==Duel.BOAR else 19.)
    feet.x+=roundf(approach*drive-sin(PI*d.hurt/.32)*6)
    var src := Rect2(body*64,route.journey.player*64,64,64)
    var pivot := Vector2(26,57)
    shadow(feet,HERO,src,pivot)
    if d.power and d.swinging and body in [9,10,11,12]:
        for k in 3:
            draw_arc(feet+Vector2(10,-35),25+k*2,-1.33,.62,16,Color(1,.75,.25,.85-k*.19),2)
    draw_texture_rect_region(HERO,Rect2(feet-pivot,src.size),src)
    if d.guarding:
        stroke(feet+Vector2(11,-20),feet+Vector2(15,-44),3,STEEL)
        stroke(feet+Vector2(11,-20),feet+Vector2(15,-44),1,LIGHT)
    burst(feet+Vector2(7,-23),d.hurt/.32,Color("ff5436"))
    burst(feet+Vector2(19,-24),d.counter/.36,STEEL)

func arrival(d: Duel) -> float:
    var ago := d.interval-d.incoming
    if ago<.37 and d.time>.38: return 1.-smoothstep(.04,.37,ago)
    return smoothstep(.20,0.,d.incoming)

func opponent(d: Duel, feet: Vector2) -> void:
    var prep := smoothstep(.85,.12,d.incoming)*(1.-smoothstep(.23,0.,d.incoming))
    var attack := arrival(d)
    var kick := sin(PI*d.flash/.24)
    var boar := d.foe==Duel.BOAR
    feet.x+=roundf(smoothstep(0.,.55,d.finish)*53.)
    if d.finish>.55: return
    feet.x+=roundf(8*prep+kick*6-attack*(61 if boar else 38))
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
    opponent(d,stage+Vector2(49,0))
    fighter(d,stage+Vector2(-49,2))
